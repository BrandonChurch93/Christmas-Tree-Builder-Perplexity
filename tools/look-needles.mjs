#!/usr/bin/env node
// The study of real needles on a large picture (decision (644)): the fir at a window 3840 by 2160, High, at its own
// dots (ratio 1), the classic design with its 800 lamps, drawn as it rides and with one of the study's two words
// (lookSettings.fraser.thinStudy), at the first view and at one nearer view.
//
// node tools/look-needles.mjs --frames a          the first view as it rides (look=all)
// node tools/look-needles.mjs --frames b          the first view with thinall (every shoot that asks by cardBelowPx)
// node tools/look-needles.mjs --frames c          the first view with thinfront (the crown's front alone)
// node tools/look-needles.mjs --frames da,dc      the nearer view (--closer, 0.5) as it rides, and with thinfront
// node tools/look-needles.mjs --frames cn,dcn     the same two views with thinfront and the word nearlamp (decision (649), point 4)
//                                                 (db: the nearer view with thinall)
//   [--closer 0.5]        how far in the nearer view is, from 0 to 1
//   [--steps 0.07,0.08]   more stills with thinfront, each at its own way in: the frame kinds s0.07, s0.08
//   [--again 2]           how many times more the same still is drawn on the same page and timed (the frame's seconds)
//   [--window 3840x2160] [--ratio 1]
//   [--dir DIR]           where the pictures and their records go (out/work/look/needles)
//   [--plan]              prints the frames and stops: no browser
//
// Every frame is a page of its own, opened and drawn as tools/look-states.mjs draws one (a still of the capture
// page: scene blockout, theme classic, tier look, the level set by name). Its record keeps the page's own counts
// (draw calls and triangles of the still, a capture page's: each mirror picture whole) and the seconds of the same
// still drawn again on the same page: on a machine that draws by software those seconds are read as a ratio alone.
//
// The sitting is taken under the machine's browser lock (CTB_BROWSER_LOCK, /tmp/ctb-browser.lock when not set;
// CTB_BROWSER_LOCK_WAIT the seconds to wait, 1500). No frame is begun past 150 seconds, no still is drawn again
// past 200, and at 236 seconds the sitting ends itself: a sitting stays under 4 minutes. A frame that stands is
// not drawn twice. CTB_DIST names a copy of the built site.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const has = (name) => process.argv.includes(`--${name}`);
const BEGIN = 150;
const AGAIN = 200;
const END = 236;
const here = fileURLToPath(import.meta.url);
const root = resolve(here, '..', '..');
const dir = resolve(arg('dir', join(root, 'out', 'work', 'look', 'needles')));
const closer = Number(arg('closer', 0.5));
const again = Number(arg('again', 2));
const [width, height] = String(arg('window', '3840x2160')).split('x').map(Number);
const ratio = Number(arg('ratio', 1));
const KINDS = {
  a: { look: 'all', closer: 0, says: 'the first view as it rides' },
  b: { look: 'all,thinall', closer: 0, says: 'the first view, thinall' },
  c: { look: 'all,thinfront', closer: 0, says: 'the first view, thinfront' },
  da: { look: 'all', closer, says: `the view ${closer} of the way in, as it rides` },
  db: { look: 'all,thinall', closer, says: `the view ${closer} of the way in, thinall` },
  dc: { look: 'all,thinfront', closer, says: `the view ${closer} of the way in, thinfront` },
  cn: { look: 'all,thinfront,nearlamp', closer: 0, says: 'the first view, thinfront and nearlamp' },
  dcn: { look: 'all,thinfront,nearlamp', closer, says: `the view ${closer} of the way in, thinfront and nearlamp` },
};
// --steps 0.07,0.08: stills with thinfront at these ways in, to show the make's step across the opening (decision
// (649), point 3 (c)); each is the frame kind `s<way>`, asked for in --frames by that name.
for (const way of String(arg('steps', '')).split(',').filter(Boolean).map(Number)) {
  if (way >= 0 && way <= 1) KINDS[`s${way}`] = { look: 'all,thinfront', closer: way, says: `the view ${way} of the way in, thinfront` };
}
const names = String(arg('frames', 'a')).split(',');
if (!names.every((n) => n in KINDS) || !(width > 0 && height > 0 && ratio > 0 && closer >= 0 && closer <= 1 && again >= 0)) {
  console.error(`look-needles: --frames is a list of ${Object.keys(KINDS).join(', ')}; --window WIDTHxHEIGHT; --ratio R; --closer 0 to 1; --again N`);
  process.exit(1);
}
const frames = names.map((n) => ({ name: n, ...KINDS[n], png: join(dir, `${n}.png`), log: join(dir, `${n}.json`) }));

async function draw(f, at, openCapture, savePng) {
  const cap = await openCapture({ query: `format=preview&scene=blockout&look=${encodeURIComponent(f.look)}` });
  try {
    const opened = at();
    const result = await cap.page.evaluate(async ({ win, show }) => {
      window.__CTB.setFormat({ width: Math.round(win.width * win.ratio), height: Math.round(win.height * win.ratio) });
      window.__CTB.setWindow({ width: win.width, height: win.height });
      window.__CTB.setDiagnostic('final');
      window.__CTB.setTheme('classic');
      window.__CTB.setView({ ...(window.__CTB.info().view ?? {}), ...show });
      window.__CTB.setLevel('high');
      return window.__CTB.still({ tier: 'look', time: 0 });
    }, { win: { width, height, ratio }, show: { lightsOut: false, turn: 0, closer: f.closer } });
    const first = at() - opened;
    await savePng(cap.page, f.png);
    const told = await cap.page.evaluate(() => { const i = window.__CTB.info(); return { standins: i.standins, counts: i.counts, shown: i.view, window: i.window, level: i.level, design: i.design }; });
    const record = { out: f.png, look: f.look, says: f.says, ...result, ...told, firstStillSeconds: +first.toFixed(2), againSeconds: [], errors: cap.errors };
    writeFileSync(f.log, JSON.stringify(record, null, 1) + '\n');
    // The same still again on the same page: the lists are made and the pictures are loaded, so this is the frame.
    for (let k = 0; k < again && at() < AGAIN; k += 1) {
      const t0 = Date.now();
      await cap.page.evaluate(() => window.__CTB.still({ tier: 'look', time: 0 }));
      record.againSeconds.push(+((Date.now() - t0) / 1000).toFixed(2));
      writeFileSync(f.log, JSON.stringify(record, null, 1) + '\n');
    }
    return record;
  } finally {
    await cap.close();
  }
}

async function sitting() {
  const { openCapture, savePng } = await import('./lib/browser.mjs');
  const began = Date.now();
  const at = () => (Date.now() - began) / 1000;
  const stop = setTimeout(() => {
    console.log(`look-needles: the sitting ended itself at ${END} s; ask again for what is not drawn`);
    process.exit(3);
  }, END * 1000);
  let bad = 0;
  const left = [];
  for (const f of frames) {
    if (existsSync(f.png) && existsSync(f.log)) {
      console.log(`${f.name}: stands already, not drawn again`);
      continue;
    }
    if (at() > BEGIN) {
      left.push(f.name);
      continue;
    }
    const t0 = at();
    try {
      const r = await draw(f, at, openCapture, savePng);
      if (r.level !== 'high') bad += 1;
      console.log(`${f.name} (${f.says}; look=${f.look}): drawn in ${(at() - t0).toFixed(0)} s, at ${at().toFixed(0)} s; level ${r.level}; the still again ${r.againSeconds.join(', ') || 'not timed'} s${r.errors.length ? '; the page said ' + r.errors.length + ' errors' : ''}`);
    } catch (e) {
      bad += 1;
      console.log(`${f.name}: NOT drawn: ${String(e.message).split('\n')[0]}`);
    }
  }
  clearTimeout(stop);
  console.log(`look-needles: the sitting held ${at().toFixed(0)} s${left.length ? '; NOT BEGUN, for the clock: ' + left.join(', ') : ''}`);
  process.exit(bad ? 2 : left.length ? 4 : 0);
}

if (has('sitting')) {
  await sitting();
} else {
  console.log(`look-needles: ${frames.length} frames to ${dir}, ${width}x${height} at ratio ${ratio}, High, the classic design`);
  for (const f of frames) console.log(`  ${f.name}: look=${f.look} | ${f.says}${existsSync(f.png) && existsSync(f.log) ? ' | stands already' : ''}`);
  if (has('plan')) process.exit(0);
  mkdirSync(dir, { recursive: true });
  const lock = process.env.CTB_BROWSER_LOCK ?? '/tmp/ctb-browser.lock';
  const wait = process.env.CTB_BROWSER_LOCK_WAIT ?? '1500';
  const own = [process.execPath, here, ...process.argv.slice(2), '--sitting'];
  const command = lock ? ['flock', '-o', '-w', wait, lock, ...own] : own;
  const run = spawnSync(command[0], command.slice(1), { cwd: root, stdio: 'inherit' });
  process.exit(run.status ?? 1);
}
