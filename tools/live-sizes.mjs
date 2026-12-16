#!/usr/bin/env node
// npm run livesizes [-- --url <address of the deployed index.html>] [--only phone,laptop] [--no-lock]
// The line of Phase 2's gate that reads "the blockout plays from the deployed address at the five sizes"
// (kit/08-BUILD-ORDER.md), as a command. For each of the five sizes of the config it opens the deployed address fresh,
// as a visitor gets it (no query), waits for the first view, and prints one PASS or FAIL line for each of:
//   no page error and no failed request;
//   the layout the page reports is the one the layout rule gives for that window (src/ui/layout.ts);
//   the first design's counts are the config's (the default theme's row);
//   a press on a theme card changes the tree, the room and the counts to that theme's;
//   a click on a free hang point hangs one ornament;
//   the lights out switch goes on and off.
// One picture a size is kept under out/work/live/, and a record in out/work/live/sizes.json. Exit 0 only when every
// line passes. The flows are the ones marked live in FLOWS.md.
// The address is read as tools/livecheck.mjs reads it: --url, or out/work/live.json (internalUrl), looked for in this
// tree and then in the main tree of the repo. It carries a token: it is never printed and never written to a record.
// The browser lock: on a machine where browser jobs take turns each size waits for /tmp/ctb-browser.lock by itself and
// lets it go when it is done, so five sizes never hold it in one piece. Do not run this under that lock as well.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { root, withModules } from './lib/load-ts.mjs';
import { expectedAtSizes, inWords, showsTheme, withoutAddresses } from './lib/live-sizes.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const BROWSER_LOCK = '/tmp/ctb-browser.lock';
const outDir = join(root, 'out', 'work', 'live');
const FIRST_VIEW_MS = 240000;

/** The deployed address: --url, or out/work/live.json here, or in the main tree this worktree belongs to. */
function liveAddress() {
  // A size run as a process of its own is handed the address in its environment, where no list of processes shows it.
  const given = arg('url', null) ?? process.env.CTB_LIVE_URL ?? null;
  if (given) return given;
  const places = [join(root, 'out', 'work', 'live.json')];
  const common = spawnSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: root, encoding: 'utf8' });
  if (common.status === 0 && common.stdout.trim()) places.push(join(dirname(common.stdout.trim()), 'out', 'work', 'live.json'));
  for (const file of places) {
    if (!existsSync(file)) continue;
    const address = JSON.parse(readFileSync(file, 'utf8')).internalUrl;
    if (address) return address;
  }
  return null;
}

async function expected() {
  return withModules(async (load) => {
    const { loadConfig } = await load('/src/core/config.ts');
    const { pickLayout } = await load('/src/ui/layout.ts');
    const { themeDesign } = await load('/src/scenes/themes.ts');
    return expectedAtSizes(loadConfig(), { pickLayout, themeDesign });
  });
}

/** One size: the walk of a visitor, and its lines. Hands back the lines as [what, pass, said]. */
async function walk(address, want, size) {
  const lines = [];
  const line = (what, pass, said) => lines.push([what, !!pass, withoutAddresses(said)]);
  const browser = await chromium.launch({
    channel: 'chromium',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--hide-scrollbars'],
  });
  const faults = [];
  let seconds = null;
  try {
    const page = await (await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1 })).newPage();
    page.on('pageerror', (e) => faults.push(`page error: ${String(e)}`));
    page.on('console', (m) => { if (m.type() === 'error') faults.push(`console error: ${m.text()}`); });
    page.on('requestfailed', (r) => faults.push(`failed request: ${r.url()} (${r.failure()?.errorText ?? 'no reason given'})`));
    page.on('response', (r) => { if (r.status() >= 400) faults.push(`answer ${r.status()}: ${r.url()}`); });
    const began = Date.now();
    await page.goto(address, { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__CTB && !document.getElementById('loader') && !!document.getElementById('meta')?.textContent, null, { timeout: FIRST_VIEW_MS });
    seconds = (Date.now() - began) / 1000;
    const facts = () => page.evaluate(() => {
      const info = window.__CTB.info();
      const app = document.getElementById('app');
      const d = info.design;
      return {
        said: { species: d.species, heightFt: d.heightFt, room: d.room, ornaments: d.ornaments.length, lights: d.lights },
        layout: app?.dataset.layout ?? null,
        sheet: app?.dataset.size ?? null,
        remPx: parseFloat(document.documentElement.style.fontSize),
        window: [innerWidth, innerHeight],
        heading: document.getElementById('meta')?.textContent ?? '',
        counts: (document.getElementById('stats')?.textContent ?? '').match(/\d+/g)?.map(Number) ?? [],
        out: info.view.lightsOut === true,
      };
    });
    // The first view, as the visitor gets it.
    await page.waitForTimeout(2500);
    const f0 = await facts();
    await page.screenshot({ path: join(outDir, `${size.name}.png`) });
    line(
      'the layout the page reports is the one the layout rule gives for this window',
      f0.layout === size.layout && f0.sheet === size.sheet && Math.abs(f0.remPx - size.remPx) < 0.01 && f0.window[0] === size.width && f0.window[1] === size.height,
      `page ${f0.layout}${f0.sheet ? ' ' + f0.sheet : ''} at ${f0.remPx} px a rem in a window of ${f0.window.join(' by ')}; rule ${size.layout}${size.sheet ? ' ' + size.sheet : ''} at ${Math.round(size.remPx * 1000) / 1000} px a rem; first view after ${seconds.toFixed(1)} s`,
    );
    line(
      "the first design's counts are the config's",
      showsTheme(f0.said, want.first) && f0.counts.includes(want.first.ornaments) && f0.counts.includes(want.first.lights),
      `page ${inWords(f0.said)}, count line ${f0.counts.join(' and ')}, heading "${f0.heading}"; config (${want.first.name}) ${inWords(want.first)}`,
    );
    // A theme card.
    let f1 = f0;
    const card = page.locator(`#content [data-a="theme"][data-v="${want.pressed.id}"]`).first();
    try {
      await card.click({ timeout: 30000 });
      await page.waitForFunction((species) => window.__CTB.info().design.species === species, want.pressed.species, { timeout: 60000 }).catch(() => {});
      await page.waitForTimeout(3500);
      f1 = await facts();
      line(
        `a press on the ${want.pressed.name} card changes the tree, the room and the counts to that theme's`,
        showsTheme(f1.said, want.pressed) && f1.counts.includes(want.pressed.ornaments) && f1.counts.includes(want.pressed.lights) && f1.heading !== f0.heading,
        `page ${inWords(f1.said)}, count line ${f1.counts.join(' and ')}, heading "${f1.heading}"; config ${inWords(want.pressed)}`,
      );
    } catch (err) {
      line(`a press on the ${want.pressed.name} card changes the tree, the room and the counts to that theme's`, false, `the card could not be pressed: ${String(err).slice(0, 300)}`);
    }
    // One ornament, by a real click on a free hang point in sight, away from the ones that hang.
    try {
      await page.locator('button[data-a="step"][data-v="Ornaments"]:visible').first().click({ timeout: 30000 });
      await page.waitForTimeout(1500);
      const before = (await facts()).said.ornaments;
      const spot = await page.evaluate(() => {
        const taken = new Set(window.__CTB.info().design.ornaments.map((o) => o.at));
        const hung = [...taken].map((t) => window.__CTB.place(t)).filter(Boolean);
        for (let at = 0; at < 4000; at += 1) {
          if (taken.has(at)) continue;
          const p = window.__CTB.place(at);
          if (!p || window.__CTB.pick(p.x, p.y) !== at) continue;
          if (document.elementFromPoint(p.x, p.y)?.id !== 'view') continue;
          if (hung.some((q) => (q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y) < 34 * 34)) continue;
          return { at, x: p.x, y: p.y };
        }
        return null;
      });
      if (!spot) line('a click on a free hang point hangs one ornament', false, 'no free hang point in sight to click on');
      else {
        await page.mouse.click(spot.x, spot.y);
        await page.waitForFunction((n) => window.__CTB.info().design.ornaments.length !== n, before, { timeout: 30000 }).catch(() => {});
        const after = (await facts()).said.ornaments;
        line('a click on a free hang point hangs one ornament', after === before + 1, `${before} to ${after} ornaments, clicked hang point ${spot.at} at ${Math.round(spot.x)}, ${Math.round(spot.y)}`);
      }
    } catch (err) {
      line('a click on a free hang point hangs one ornament', false, `the Ornaments step could not be opened: ${String(err).slice(0, 300)}`);
    }
    // The lights out switch, on and off again.
    try {
      const flip = page.locator('[data-a="lightsOut"]:visible').first();
      const was = (await facts()).out;
      await flip.click({ timeout: 30000 });
      await page.waitForFunction((was) => window.__CTB.info().view.lightsOut === !was, was, { timeout: 30000 }).catch(() => {});
      const on = await page.evaluate(() => ({ out: window.__CTB.info().view.lightsOut, says: document.querySelector('[data-a="lightsOut"]')?.getAttribute('aria-checked') }));
      await page.waitForTimeout(1500);
      await flip.click({ timeout: 30000 });
      await page.waitForFunction((was) => window.__CTB.info().view.lightsOut === was, was, { timeout: 30000 }).catch(() => {});
      const off = await page.evaluate(() => ({ out: window.__CTB.info().view.lightsOut, says: document.querySelector('[data-a="lightsOut"]')?.getAttribute('aria-checked') }));
      line('the lights out switch goes on and off', was === false && on.out === true && on.says === 'true' && off.out === false && off.says === 'false', `lights out ${was}, then ${on.out} (the switch says ${on.says}), then ${off.out} (the switch says ${off.says})`);
    } catch (err) {
      line('the lights out switch goes on and off', false, `the switch could not be pressed: ${String(err).slice(0, 300)}`);
    }
  } catch (err) {
    line('the walk ran to its end', false, String(err).slice(0, 400));
  } finally {
    await browser.close();
  }
  // Counted last, so a fault raised by any step of the walk is in it.
  lines.unshift(['no page error and no failed request', faults.length === 0, faults.length ? `${faults.length}: ${faults.slice(0, 4).join(' | ').slice(0, 500)}` : 'none']);
  return { lines: lines.map(([what, pass, said]) => [what, pass, withoutAddresses(said)]), seconds };
}

const address = liveAddress();
if (!address) {
  console.error('livesizes: --url is needed, or out/work/live.json with an internalUrl');
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });
const want = await expected();
const asked = arg('only', null)?.split(',').map((s) => s.trim());
const sizes = want.sizes.filter((s) => !asked || asked.includes(s.name));
if (!sizes.length) {
  console.error(`livesizes: no such size. The five are ${want.sizes.map((s) => s.name).join(', ')}`);
  process.exit(2);
}
const one = arg('size', null);
if (one) {
  // One size, in a process of its own under the lock: its lines go out as one line of JSON.
  const result = await walk(address, want, want.sizes.find((s) => s.name === one));
  console.log(`RESULT ${JSON.stringify(result)}`);
  process.exit(0);
}
const lockable = !process.argv.includes('--no-lock') && existsSync(BROWSER_LOCK) && !spawnSync('flock', ['--version']).error;
const self = fileURLToPath(import.meta.url);
const record = { at: new Date().toISOString(), address: 'the deployed index.html (the address is not kept: it carries a token)', first: want.first, pressed: want.pressed, sizes: {} };
let passed = 0, total = 0;
for (const size of sizes) {
  const pass = ['--size', size.name];
  const how = { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, CTB_LIVE_URL: address } };
  const run = lockable ? spawnSync('flock', ['-o', '-w', '1500', BROWSER_LOCK, process.execPath, self, ...pass], how) : spawnSync(process.execPath, [self, ...pass], how);
  const told = run.stdout?.split('\n').find((l) => l.startsWith('RESULT '));
  const result = told ? JSON.parse(told.slice(7)) : { lines: [['the walk ran to its end', false, withoutAddresses(`${run.stderr || run.stdout || run.error || 'no word from it'}`).slice(0, 400)]], seconds: null };
  record.sizes[size.name] = { window: [size.width, size.height], picture: `out/work/live/${size.name}.png`, secondsToFirstView: result.seconds, lines: result.lines.map(([what, pass, said]) => ({ what, pass, said })) };
  for (const [what, ok, said] of result.lines) {
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${size.name} ${size.width} by ${size.height}: ${what} (${said})`);
    total += 1;
    if (ok) passed += 1;
  }
}
record.green = passed === total;
writeFileSync(join(outDir, 'sizes.json'), `${JSON.stringify(record, null, 1)}\n`);
console.log(`livesizes: ${passed === total ? 'green' : 'RED'}, ${passed} of ${total} lines pass at ${sizes.length} of the five sizes, from the deployed address; pictures and record in out/work/live/`);
process.exit(passed === total ? 0 : 1);
