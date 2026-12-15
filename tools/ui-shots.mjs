#!/usr/bin/env node
// npm run uishots. Pictures of the built interface at the five screen sizes, for the look check beside the approved
// pictures, and a measure of the touch target of every control on each.
// Run after npm run build, one browser job at a time:
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-shots.mjs [size ...] [--steps Themes,Lights,Photo] [--loader] [--no-pictures] [--families] [--frames]
// Sizes: desktop, laptop, tablet-landscape, tablet-portrait, phone (all five when none is named), or a window as 1356x848.
// --loader pictures the preloader held at a share (the page's ?loader= address) in place of the steps.
// --families: on the Ornaments step each family chip is pressed in turn and pictured (<size>-ornaments-<family>.jpg);
// where tiles of the family lie out of sight the row is scrolled on and pictured again (-2, -3), so every design is seen.
// --frames: in photo mode each of the three frames is pressed and pictured (<size>-photo-<frame>.jpg).
// Pictures and touch.json go to out/work/ui/, which is not kept in the repo.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openCapture as openPage, root } from './lib/browser.mjs';
import { openWhole } from './ui-review-lib.mjs';

// The live pages of this tool are asked for the whole catalogue (list=whole, read in a review build alone) and must
// hold it: a page that holds the release list stops the tool at once with a line that says so (./ui-review-lib.mjs).
const openCapture = openWhole(openPage);

const SIZES = {
  desktop: [1920, 1080],
  laptop: [1440, 900],
  'tablet-landscape': [1194, 834],
  'tablet-portrait': [834, 1194],
  phone: [390, 844],
};
const config = JSON.parse(await readFile(join(root, 'config', 'showcase.json'), 'utf8'));
const least = config.screens.minTouchPx;
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const value = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const names = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--steps');
// A window of any size may be named as 1356x848.
for (const n of names) if (/^\d+x\d+$/.test(n)) SIZES[n] = n.split('x').map(Number);
for (const n of names) if (!SIZES[n]) { console.error(`uishots: no size is called ${n}`); process.exit(1); }
const sizes = names.length ? names : Object.keys(SIZES);
const steps = (value('--steps') ?? [...config.catalogue.steps, 'Photo'].join(',')).split(',');
const out = join(root, 'out', 'work', 'ui');
await mkdir(out, { recursive: true });

/** In the page: how far a touch reaches each control from its middle, across and down, up to a little past the least size. */
function measureTouch(least) {
  const far = Math.ceil(least / 2) + 4;
  const rows = [];
  const app = document.getElementById('app');
  for (const el of app.querySelectorAll('button, input, [role="switch"], a[href]')) {
    if (el.disabled || !el.getClientRects().length) continue;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    // The page says which control a touch at a point presses (controlAt in src/ui/mount.ts, the rule its own click uses).
    const reach = (x, y) => {
      const t = app.controlAt ? app.controlAt(x, y) : document.elementFromPoint(x, y);
      return !!t && (t === el || el.contains(t));
    };
    // A control scrolled out of sight or under another is not measured here.
    if (!reach(cx, cy)) continue;
    let l = 0, rt = 0, u = 0, d = 0;
    while (l < far && reach(cx - l - 1, cy)) l++;
    while (rt < far && reach(cx + rt + 1, cy)) rt++;
    while (u < far && reach(cx, cy - u - 1)) u++;
    while (d < far && reach(cx, cy + d + 1)) d++;
    const name = (el.getAttribute('aria-label') || el.textContent || el.dataset.a || el.id || el.tagName).trim().slice(0, 28);
    const kind = [...el.classList].join('.') || el.tagName.toLowerCase();
    rows.push({ name, kind, a: el.dataset.a ?? '', drawn: [Math.round(r.width), Math.round(r.height)], hit: [Math.min(l, rt) * 2 + 1, Math.min(u, d) * 2 + 1], reach: [l + rt + 1, u + d + 1] });
  }
  return rows;
}

const report = [];
const touch = [];
const families = [];
for (const name of sizes) {
  const [width, height] = SIZES[name];
  if (flag('--loader')) {
    for (const share of name === 'desktop' ? [62, 100] : [62]) {
      const cap = await openCapture({ query: `scene=blockout&loader=${share}`, viewport: { width, height }, mode: 'live' });
      try {
        await cap.page.waitForFunction((s) => document.getElementById('pct')?.textContent === String(s), share, { timeout: 120000 });
        // The page's own fades crawl while the scene is drawn without a graphics card; the picture shows where they end.
        await cap.page.addStyleTag({ content: '#loader *{transition:none !important}' });
        await cap.page.waitForTimeout(900);
        await cap.page.screenshot({ path: join(out, `${name}-loader-${share}.jpg`), type: 'jpeg', quality: 82 });
        report.push({ name, loader: share, errors: cap.errors.slice(0, 3) });
      } finally {
        await cap.close();
      }
    }
    continue;
  }
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
  try {
    const page = cap.page;
    await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
    for (const step of steps) {
      if (step === 'Photo') await page.click('#hud-tr [data-a="photo"]');
      else await page.click(`#rail [data-a="step"][data-v="${step}"]`);
      // The pointer leaves the rail, so no neighbour of the step is pictured as hovered.
      await page.mouse.move(width / 2, 2);
      await page.waitForTimeout(600);
      if (!flag('--no-pictures')) await page.screenshot({ path: join(out, `${name}-${step.toLowerCase()}.jpg`), type: 'jpeg', quality: 82 });
      const facts = await page.evaluate(() => {
        const app = document.getElementById('app');
        return { layout: app.dataset.layout, sheet: app.dataset.size, state: app.dataset.state, rem: document.documentElement.style.fontSize, font: document.fonts.check('500 16px Satoshi') && document.fonts.check('300 16px Boska') };
      });
      const rows = await page.evaluate(measureTouch, least);
      const small = rows.filter((r) => r.reach[0] < least || r.reach[1] < least);
      const worst = small.reduce((w, r) => (!w || Math.min(...r.reach) < Math.min(...w.reach) ? r : w), null);
      touch.push({ size: name, step, controls: rows.length, under: small.length, rows: small });
      report.push({ name, step, ...facts, controls: rows.length, under: small.length, smallest: worst ? `${worst.reach[0]}x${worst.reach[1]} ${worst.kind} "${worst.name}"` : '' });
      if (step === 'Ornaments' && flag('--families')) {
        for (const family of config.catalogue.ornamentFamilies) {
          await page.click(`#content [data-a="family"][data-v="${family.id}"]`);
          await page.mouse.move(width / 2, 2);
          await page.waitForTimeout(700);
          const seen = new Set();
          for (let n = 1; n <= 4; n++) {
            // The designs whose whole picture is in sight now, and the first that is not.
            const now = await page.evaluate((id) => {
              const inSight = (t) => {
                const r = t.querySelector('.ph').getBoundingClientRect();
                const at = (x, y) => t.contains(document.elementFromPoint(x, y));
                return r.width > 0 && at(r.left + 3, r.top + 3) && at(r.right - 3, r.top + 3) && at(r.left + 3, r.bottom - 3) && at(r.right - 3, r.bottom - 3);
              };
              const tiles = [...document.querySelectorAll(`#content [data-family="${id}"] .tile`)];
              return { all: tiles.length, shown: tiles.filter(inSight).map((t) => t.dataset.v) };
            }, family.id);
            const fresh = now.shown.filter((v) => !seen.has(v));
            if (n > 1 && !fresh.length) break;
            for (const v of now.shown) seen.add(v);
            const file = `${name}-ornaments-${family.id}${n > 1 ? `-${n}` : ''}.jpg`;
            if (!flag('--no-pictures')) await page.screenshot({ path: join(out, file), type: 'jpeg', quality: 86 });
            families.push({ name, family: family.id, file, shown: now.shown });
            if (seen.size >= now.all) break;
            await page.evaluate(({ id, done }) => {
              const next = [...document.querySelectorAll(`#content [data-family="${id}"] .tile`)].find((t) => !done.includes(t.dataset.v));
              next?.scrollIntoView({ block: 'nearest', inline: 'start', behavior: 'instant' });
            }, { id: family.id, done: [...seen] });
            await page.waitForTimeout(500);
          }
          families.push({ name, family: family.id, missed: family.designs.filter((d) => !seen.has(d)) });
        }
      }
      if (step === 'Photo' && flag('--frames')) {
        for (const frame of config.catalogue.photoFrames) {
          await page.click(`#frames [data-a="frame"][data-v="${frame}"]`);
          await page.mouse.move(width / 2, 2);
          await page.waitForTimeout(900);
          if (!flag('--no-pictures')) await page.screenshot({ path: join(out, `${name}-photo-${frame.toLowerCase()}.jpg`), type: 'jpeg', quality: 82 });
        }
        await page.click(`#frames [data-a="frame"][data-v="${config.catalogue.photoFrames[0]}"]`);
      }
      if (step === 'Photo') await page.click('#btn-back');
    }
    if (cap.errors.length) report.push({ name, errors: cap.errors.slice(0, 5) });
  } finally {
    await cap.close();
  }
}
if (!flag('--loader')) await writeFile(join(out, 'touch.json'), JSON.stringify(touch, null, 1));
for (const r of report) {
  if (r.errors?.length) console.log(`${r.name}: page errors: ${r.errors.join(' | ')}`);
  if (r.loader !== undefined) console.log(`${r.name} preloader at ${r.loader}`);
  else if (r.step) console.log(`${r.name.padEnd(17)} ${r.step.padEnd(10)} ${String(r.layout).padEnd(8)} rem ${String(r.rem).padEnd(10)} fonts ${r.font ? 'in' : 'MISSING'}  controls ${String(r.controls).padStart(3)}  under ${least} px: ${String(r.under).padStart(2)}  ${r.smallest}`);
}
for (const f of families) {
  if (f.file) console.log(`${f.name.padEnd(17)} ${f.family.padEnd(9)} ${f.file}: ${f.shown.join(', ')}`);
  else if (f.missed.length) console.log(`${f.name.padEnd(17)} ${f.family.padEnd(9)} NOT PICTURED: ${f.missed.join(', ')}`);
}
const under = touch.reduce((a, t) => a + t.under, 0);
console.log(`uishots: ${report.filter((r) => r.step || r.loader !== undefined).length} screens in out/work/ui${flag('--loader') ? '' : `; ${under} touch targets under ${least} px (out/work/ui/touch.json)`}`);
