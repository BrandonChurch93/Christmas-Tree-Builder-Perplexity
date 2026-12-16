#!/usr/bin/env node
// The tree's light (the look word `lit`, decision (659), point 9): frames of the page's own first view, drawn in ONE
// sitting of the browser under the lock, each a page of its own.
//
// node tools/look-lit.mjs --dir DIR --frames NAME=VIEW:LOOK[:ADDRESS],... [--plan]   (--plan: the frames are told, none is drawn)
//   VIEW  nb      1440x900 at ratio 2, High, the classic design with the bead string off (the view the lit points
//                 are counted on: the beads' own glints are not lamps)
//         open    1440x900 at ratio 2, High, the classic design as the page opens (the bead string on)
//         medium  the same as open at Medium
//         phone   390x844 at ratio 1.25, Low, as the page opens
//         4k      3840x2160 at ratio 1, High, as the page opens
//         cool    as open with Cool White lamps; out: as open with the room's lights out; six: as open on the 6 ft fir
//         between as open, half way in; near: as open, at the nearest view (a frame of about 107 s: one a sitting)
//         hair    as open, the lens a hair nearer (0.004 of the way in): the next frame for what comes and goes
//         breath  as open, the lens a quarter of a hair nearer (0.001): a next frame that moves under one dot;
//                 low: as open at Low; lowbreath, mediumbreath, phonebreath: that level's or window's breath
//                 phonebreath2, phonebreath3: the phone two and three breaths in
//                 4kbreath: the 4K window's breath (0.00075, the desk's breath in dots)
//         4kstill2, 4kstill4  as 4k, a still of 2 and of 4 samples (every other view: one sample)
//         4kbetween  as 4k, half way in; 4knear: as 4k, at the nearest view
//         qhd     2560x1440 at ratio 1, High, as the page opens (a picture of 1,440 rows)
//   VIEW*2        the still is drawn twice on the one page and the second kept: a settling frame, for a word whose
//                 make reads the frame before (needlesfar's cap goes by the page's count)
//   VIEW@T/S/N    N frames on ONE page, the tree turned T, T+S, T+2S ... degrees: NAME-0.png to NAME-(N-1).png and
//                 one NAME.log. Each frame follows the one before as on the live page. With *2 the first is settled.
//   LOOK  the look words with a plus between them: all, all+lit
//   ADDRESS  more of the page's address, with a plus between its parts (a scratch build's trial numbers alone)
//
// Each frame writes NAME.png and NAME.log (the look, the design, the counts of the frame) into DIR. No frame is begun
// that would carry the sitting past 225 s, and the sitting ends itself at 236 s. A frame that stands is not drawn again.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const VIEWS = {
  nb: { window: [1440, 900], ratio: 2, level: 'high', design: { garland: null } },
  open: { window: [1440, 900], ratio: 2, level: 'high', design: {} },
  medium: { window: [1440, 900], ratio: 2, level: 'medium', design: {} },
  phone: { window: [390, 844], ratio: 1.25, level: 'low', design: {} },
  '4k': { window: [3840, 2160], ratio: 1, level: 'high', design: {} },
  // The states read before the word comes on (decision (662), point 2 (b)), each as the page opens but for one thing.
  cool: { window: [1440, 900], ratio: 2, level: 'high', design: { lightColour: 'cool' } },
  out: { window: [1440, 900], ratio: 2, level: 'high', design: {}, lightsOut: true },
  six: { window: [1440, 900], ratio: 2, level: 'high', design: { heightFt: 6 } },
  // The wood from near (decision (667), point 4): as open, half way in and at the nearest view.
  between: { window: [1440, 900], ratio: 2, level: 'high', design: {}, closer: 0.5 },
  near: { window: [1440, 900], ratio: 2, level: 'high', design: {}, closer: 1 },
  // The room's greens one hair of the lens on (decision (667), point 5): the same picture but for what crawls.
  hair: { window: [1440, 900], ratio: 2, level: 'high', design: {}, closer: 0.004 },
  // A finer next frame (decision (670), point 4): the hair shifts the mantel's greens 2 to 3 dots, which the rule of
  // the points gone reads as the move itself. A breath is a quarter of it, under one dot there. And the other levels.
  breath: { window: [1440, 900], ratio: 2, level: 'high', design: {}, closer: 0.001 },
  low: { window: [1440, 900], ratio: 2, level: 'low', design: {} },
  lowbreath: { window: [1440, 900], ratio: 2, level: 'low', design: {}, closer: 0.001 },
  mediumbreath: { window: [1440, 900], ratio: 2, level: 'medium', design: {}, closer: 0.001 },
  phonebreath: { window: [390, 844], ratio: 1.25, level: 'low', design: {}, closer: 0.001 },
  // Two breaths more on the phone: its greens are few dots, and one step is too few points to call.
  phonebreath2: { window: [390, 844], ratio: 1.25, level: 'low', design: {}, closer: 0.002 },
  phonebreath3: { window: [390, 844], ratio: 1.25, level: 'low', design: {}, closer: 0.003 },
  // The 4K window's breath (decision (682), point 3): 0.00075, the same share of a dot there as the desk's breath
  // is at 2880 dots across.
  '4kbreath': { window: [3840, 2160], ratio: 1, level: 'high', design: {}, closer: 0.00075 },
  // The 4K window as a still of more samples (decision (685), point 4): 2 is the count the live page begins a rest
  // with and 4 the most it asks (src/app/rest.ts). Every other view is a frame of one sample.
  '4kstill2': { window: [3840, 2160], ratio: 1, level: 'high', design: {}, samples: 2 },
  '4kstill4': { window: [3840, 2160], ratio: 1, level: 'high', design: {}, samples: 4 },
  // The wood at a 4K window (decision (670), point 3): as 4k, half way in.
  '4kbetween': { window: [3840, 2160], ratio: 1, level: 'high', design: {}, closer: 0.5 },
  // The fir from near at a 4K window (decision (727), point 5): as 4k, at the nearest view.
  '4knear': { window: [3840, 2160], ratio: 1, level: 'high', design: {}, closer: 1 },
  // A picture of 1,440 rows (decision (730), point 3 (d)).
  qhd: { window: [2560, 1440], ratio: 1, level: 'high', design: {} },
};
const LIMIT = 225;
const END = 236;
const FIRST_FRAME = 75;
const here = fileURLToPath(import.meta.url);
const root = resolve(here, '..', '..');
const dir = resolve(arg('dir', join(root, 'out', 'work', 'look', 'lit')));
const frames = String(arg('frames', '')).split(',').filter((f) => f.length > 0).map((f) => {
  // The name ends at the first equals sign: an address has its own.
  const cut = f.indexOf('=');
  const name = cut < 0 ? f : f.slice(0, cut);
  const [asked, look, address] = (cut < 0 ? '' : f.slice(cut + 1)).split(':');
  // VIEW*2: a settling frame first. VIEW@T/S/N: N frames on one page, the tree turned from T by S degrees a frame.
  const [, view, twice, turns] = /^([^*@]*)(\*2)?(?:@(.*))?$/.exec(asked ?? '') ?? [];
  const [from, step, count] = (turns ?? '').split('/').map(Number);
  const series = turns === undefined ? null : { from, step, count };
  return { name, view, settle: twice !== undefined, series, look: (look ?? 'all').split('+').join(','), address: address ? address.split('+').join('&') : '', png: join(dir, `${name}.png`), log: join(dir, `${name}.log`) };
});
if (!frames.length || frames.some((f) => !VIEWS[f.view] || (f.series && !(Number.isFinite(f.series.from) && Number.isFinite(f.series.step) && f.series.count >= 1)))) {
  console.error(`look-lit: --frames NAME=VIEW:LOOK[:ADDRESS],... with VIEW one of ${Object.keys(VIEWS).join(', ')}`);
  process.exit(1);
}

async function draw(f, openCapture, savePng) {
  const v = VIEWS[f.view];
  const cap = await openCapture({ query: `format=preview&scene=blockout&look=${encodeURIComponent(f.look)}${f.address ? '&' + f.address : ''}` });
  try {
    const win = { width: v.window[0], height: v.window[1], ratio: v.ratio };
    const still = (turn, set) => cap.page.evaluate(async ({ win, design, level, lightsOut, closer, samples, turn, set }) => {
      if (set) {
        window.__CTB.setFormat({ width: Math.round(win.width * win.ratio), height: Math.round(win.height * win.ratio) });
        window.__CTB.setWindow({ width: win.width, height: win.height });
        window.__CTB.setDiagnostic('final');
        window.__CTB.setTheme('classic');
        window.__CTB.setDesign({ ...window.__CTB.info().design, ...design });
        window.__CTB.setLevel(level);
      }
      window.__CTB.setView({ ...(window.__CTB.info().view ?? {}), lightsOut, turn, ...(closer === null ? {} : { closer }) });
      return window.__CTB.still({ tier: 'look', time: 0, ...(samples === null ? {} : { samples }) });
    }, { win, design: v.design, level: v.level, lightsOut: v.lightsOut === true, closer: v.closer ?? null, samples: v.samples ?? null, turn, set });
    const told = ({ drawCalls, trianglesDrawn, ms, hash }) => ({ drawCalls, trianglesDrawn, ms: Math.round(ms), hash });
    const turns = f.series ? Array.from({ length: f.series.count }, (_, k) => f.series.from + k * f.series.step) : [0];
    // The settling frame: the same still, not kept; what it counted is written beside the kept frame's.
    const settled = f.settle ? told(await still(turns[0], true)) : null;
    let result = null;
    const series = [];
    for (let k = 0; k < turns.length; k += 1) {
      result = await still(turns[k], k === 0 && !f.settle);
      const png = f.series ? join(dir, `${f.name}-${k}.png`) : f.png;
      await savePng(cap.page, png);
      if (f.series) {
        series.push({ turn: turns[k], out: png, ...told(result) });
        // Written as it goes: a sitting ended by the clock keeps what it drew.
        writeFileSync(`${f.log}.part`, JSON.stringify(series, null, 1) + '\n');
      }
    }
    if (f.series) writeFileSync(f.png, '');
    const counts = await cap.page.evaluate(() => { const i = window.__CTB.info(); return { design: i.design, standins: i.standins, counts: i.counts, shown: i.view, window: i.window, level: i.level }; });
    writeFileSync(f.log, JSON.stringify({ out: f.png, look: f.look, address: f.address, view: f.view, ...result, ...(settled ? { settled } : {}), ...(f.series ? { series } : {}), ...counts, errors: cap.errors }, null, 1) + '\n');
    return { level: counts.level, errors: cap.errors.length };
  } finally {
    await cap.close();
  }
}

async function sitting() {
  const { openCapture, savePng } = await import('./lib/browser.mjs');
  const began = Date.now();
  const at = () => (Date.now() - began) / 1000;
  const stop = setTimeout(() => {
    console.log(`look-lit: the sitting ended itself at ${END} s, a frame still drawing`);
    process.exit(3);
  }, END * 1000);
  let longest = 0;
  const left = [];
  let bad = 0;
  for (const f of frames) {
    if (existsSync(f.png) && existsSync(f.log)) {
      console.log(`${f.name}: stands already, not drawn again`);
      continue;
    }
    // A frame of the phone or of Medium is far shorter than the first: its own allowance.
    const allowance = f.view === 'phone' || f.view === 'medium' ? 40 : longest > 0 ? longest * 1.1 : FIRST_FRAME;
    if (at() + allowance > LIMIT) {
      left.push(f.name);
      continue;
    }
    const t0 = at();
    try {
      const r = await draw(f, openCapture, savePng);
      const took = at() - t0;
      if (f.view !== 'phone' && f.view !== 'medium') longest = Math.max(longest, took);
      if (r.level !== VIEWS[f.view].level) bad += 1;
      console.log(`${f.name}: drawn in ${took.toFixed(0)} s, at ${at().toFixed(0)} s; level ${r.level}${r.errors ? '; the page told ' + r.errors + ' errors' : ''}`);
    } catch (e) {
      bad += 1;
      console.log(`${f.name}: NOT drawn: ${String(e.message).split('\n')[0]}`);
    }
  }
  clearTimeout(stop);
  console.log(`look-lit: the sitting held ${at().toFixed(0)} s${left.length ? '; NOT BEGUN, for the clock: ' + left.join(', ') : ''}`);
  process.exit(bad ? 2 : left.length ? 4 : 0);
}

if (process.argv.includes('--sitting')) {
  await sitting();
} else {
  mkdirSync(dir, { recursive: true });
  for (const f of frames) console.log(`  ${f.name}: ${f.view}${f.settle ? ' | drawn twice, the second kept' : ''}${f.series ? ` | ${f.series.count} frames on one page, turned from ${f.series.from} by ${f.series.step} degrees` : ''} | look=${f.look}${f.address ? ' | ' + f.address : ''}`);
  if (process.argv.includes('--plan')) process.exit(0);
  const lock = process.env.CTB_BROWSER_LOCK ?? '/tmp/ctb-browser.lock';
  const own = [process.execPath, here, ...process.argv.slice(2), '--sitting'];
  const run = spawnSync('flock', ['-o', '-n', lock, ...own], { cwd: root, stdio: 'inherit' });
  if (run.status !== 0) console.log(`look-lit: the sitting ended with ${run.status ?? run.signal}${run.status === 4 ? ' (frames left for the clock)' : run.status === 1 ? ' (the lock was not free)' : ''}`);
  process.exit(run.status ?? 1);
}
