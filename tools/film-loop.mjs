#!/usr/bin/env node
// npm run film:loop [-- --tier preview] [--format preview] [--run 60] [--theme scandi]
// The card's loop drawn whole, and its closing shown in pixels (kit/09-QA-GAUNTLET.md: "loops with no visible seam").
//
// The loop (src/film/loop.ts) is drawn frame by frame through the frame interface, `__CTB.loop`, in runs of --run
// frames. Each run is one sitting of the browser by itself, under the machine's browser lock, which is let go between
// runs so that other jobs get their turn (CTB_BROWSER_LOCK and CTB_BROWSER_LOCK_WAIT as for tools/film-pins.mjs).
// One more sitting, the closing, draws the last frame and then the two after it, which are the first two again.
//
// The loop closes when all of these hold; the tool says each and exits 1 when one does not:
//   1. every frame of the loop was drawn, each run on a fresh load;
//   2. the frame after the last is the first, pixel for pixel, and the one after that is the second: the pictures
//      drawn after the last frame in the closing sitting have the hashes of frames 0 and 1 of the first run;
//   3. the last frame drawn in the closing sitting is the last frame drawn in its run (a frame is the same picture
//      whatever was drawn before it);
//   4. the step over the seam, from the last frame to the first, changes the picture no more than the greatest step
//      between two neighbours inside the loop, and no less than the least: the seam is a step like any other.
// A step is measured as the mean difference of a colour channel between two frames, in levels of 255, and as the
// count of pixels that differ.
//
// Writes out/work/loop/loop-<format>.mp4 (silent, played twice over so the seam is seen in the middle), the frames
// beside it, and a record, loop-<format>.json.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FILM_WINDOW, distRevision, openCapture, openFilm, savePng, root } from './lib/browser.mjs';
import { decodePng } from './lib/pictures.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const tier = arg('tier', 'preview');
const format = arg('format', 'preview');
const theme = arg('theme', null);
const run = Number(arg('run', '60'));
const sitting = arg('sitting', null);
const lock = process.env.CTB_BROWSER_LOCK ?? '/tmp/ctb-browser.lock';
const wait = process.env.CTB_BROWSER_LOCK_WAIT ?? '1500';
const dir = join(root, 'out', 'work', 'loop');
const framesDir = join(dir, `loop-${format}-frames`);
const fail = (line) => {
  console.error(`film:loop: ${line}`);
  process.exit(1);
};
if (!config.formats[format]) fail(`no format named ${format}; the config has ${Object.keys(config.formats).join(', ')}`);
if (!config.tiers[tier]) fail(`no tier named ${tier}; the config has ${Object.keys(config.tiers).join(', ')}`);
if (!(Number.isInteger(run) && run >= 1)) fail('--run is a whole number of frames, 1 or more');

const pad = (n) => String(n).padStart(5, '0');

// One sitting of the browser: `--sitting a,b,name` draws the frames a to b in order on a fresh load and saves each as
// <name><frame>.png; its last line is the record of what it drew. A frame number past the loop's end wraps round.
if (sitting) {
  const [a, b, name] = sitting.split(',');
  const size = config.formats[format];
  const filmShape = Math.abs(size.width / size.height - FILM_WINDOW.width / FILM_WINDOW.height) < 1e-6;
  const cap = filmShape ? await openFilm({ format, size, query: 'scene=blockout' }) : await openCapture({ query: `format=${format}&scene=blockout` });
  const drawn = [];
  let loop = null;
  try {
    loop = await cap.page.evaluate(() => window.__CTB.film().loop);
    if (!loop) throw new Error('the config gives the card no loop: no whole number of bars fits `card.seconds`');
    if (theme) await cap.page.evaluate((t) => window.__CTB.setTheme(t), theme);
    for (let f = Number(a); f <= Number(b); f += 1) {
      const res = await cap.page.evaluate(({ f, tier }) => window.__CTB.loop(f, tier), { f, tier });
      await savePng(cap.page, join(framesDir, `${name}${pad(f)}.png`));
      drawn.push({ asked: f, frame: res.frame, turn: res.turn, hash: res.hash });
    }
    if (cap.errors.length) throw new Error(cap.errors.join('\n'));
  } finally {
    await cap.close();
  }
  console.log(JSON.stringify({ loop, drawn }));
  process.exit(0);
}

/** One sitting run as a process of its own under the lock; its record, or the reason there is none. */
function sit(a, b, name) {
  const own = [process.execPath, join(root, 'tools', 'film-loop.mjs'), '--sitting', `${a},${b},${name}`, '--tier', tier, '--format', format, ...(theme ? ['--theme', theme] : [])];
  const command = lock ? ['flock', '-o', '-w', wait, lock, ...own] : own;
  const began = Date.now();
  const done = spawnSync(command[0], command.slice(1), { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (done.status !== 0) fail(`the sitting of frames ${a} to ${b} ended with ${done.status ?? done.signal}: ${(done.stderr || '').trim().split('\n').slice(-2).join(' ') || 'the lock was not had in time'}`);
  const said = JSON.parse(done.stdout.trim().split('\n').pop());
  console.log(`film:loop: frames ${a} to ${b} drawn in ${((Date.now() - began) / 1000).toFixed(0)} s with the wait for the lock`);
  return said;
}

/** How far two frames are apart: the mean difference of a colour channel in levels of 255, and the pixels that differ. */
function step(a, b) {
  if (a.width !== b.width || a.height !== b.height) fail('two frames of the loop have different sizes');
  let sum = 0;
  let pixels = 0;
  for (let p = 0; p < a.width * a.height; p += 1) {
    let any = 0;
    for (let c = 0; c < 3; c += 1) {
      const d = Math.abs(a.data[p * 4 + c] - b.data[p * 4 + c]);
      sum += d;
      any |= d;
    }
    if (any) pixels += 1;
  }
  return { mean: sum / (a.width * a.height * 3), pixels };
}

const began = Date.now();
rmSync(framesDir, { recursive: true, force: true });
mkdirSync(framesDir, { recursive: true });

// The runs: the first tells the loop's length.
let loop = null;
const frames = [];
for (let a = 0; loop === null || a < loop.frames; a += run) {
  const b = loop ? Math.min(a + run, loop.frames) - 1 : run - 1;
  const said = sit(a, b, 'f');
  loop = said.loop;
  for (const d of said.drawn) if (d.asked < loop.frames) frames[d.asked] = d;
}
frames.length = loop.frames;
// The closing sitting: the last frame, then the two after it.
const closing = sit(loop.frames - 1, loop.frames + 1, 'closing-').drawn;

const lines = [];
const say = (ok, what, detail) => lines.push({ ok, what, detail });
const all = Array.from({ length: loop.frames }, (_, i) => frames[i]);
say(all.every((d, i) => d && d.frame === i), `every frame of the loop was drawn: ${loop.frames} frames, ${loop.seconds} s at ${loop.fps} a second, ${loop.bars} bars`, `runs of ${run} frames, each on a fresh load; the turn goes from ${all[0]?.turn} to ${all[loop.frames - 1]?.turn?.toFixed(3)} degrees`);
say(closing[1].frame === 0 && closing[1].hash === all[0].hash && closing[2].frame === 1 && closing[2].hash === all[1].hash,
  'the frame after the last is the first, pixel for pixel, and the one after that is the second',
  `after frame ${loop.frames - 1}: ${closing[1].hash} and ${closing[2].hash}; frames 0 and 1 of the first run: ${all[0].hash} and ${all[1].hash}`);
say(closing[0].hash === all[loop.frames - 1].hash, 'the last frame is the same picture first in a sitting as last in its run', `${closing[0].hash} and ${all[loop.frames - 1].hash}`);
const distinct = new Set(all.map((d) => d.hash)).size;

// The steps between neighbours, and the step over the seam.
let before = decodePng(readFileSync(join(framesDir, `f${pad(0)}.png`)));
const first = before;
const steps = [];
for (let i = 1; i < loop.frames; i += 1) {
  const now = decodePng(readFileSync(join(framesDir, `f${pad(i)}.png`)));
  steps.push(step(before, now));
  before = now;
}
const seam = step(before, first);
const means = steps.map((s) => s.mean);
const least = Math.min(...means);
const most = Math.max(...means);
const pixelsLeast = Math.min(...steps.map((s) => s.pixels));
const pixelsMost = Math.max(...steps.map((s) => s.pixels));
say(seam.mean <= most && seam.mean >= least,
  'the step over the seam is a step like any other: no greater than the greatest step inside the loop and no less than the least',
  `the seam changes a channel by ${seam.mean.toFixed(4)} levels on average and ${seam.pixels} pixels; the ${steps.length} steps inside change ${least.toFixed(4)} to ${most.toFixed(4)} levels and ${pixelsLeast} to ${pixelsMost} pixels`);
say(least > 0, 'the picture moves on every step: no two neighbours are the same picture', `${distinct} different pictures in ${loop.frames} frames`);

// The loop twice over as one silent file, so the seam is seen in the middle of it.
const out = join(dir, `loop-${format}.mp4`);
const list = join(framesDir, 'twice.txt');
writeFileSync(list, [0, 1].flatMap(() => all.map((_, i) => `file 'f${pad(i)}.png'\nduration ${1 / loop.fps}`)).join('\n') + '\n');
const ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-an', '-r', String(loop.fps), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out], { encoding: 'utf8' });
say(ff.status === 0, 'the loop is joined twice over into one file with no sound track', ff.status === 0 ? out : `joining failed: ${ff.error?.message ?? ff.stderr}`);

const ok = lines.every((l) => l.ok);
for (const l of lines) console.log(`${l.ok ? 'PASS' : 'FAIL'}  ${l.what}\n      ${l.detail}`);
const size = config.formats[format];
const record = {
  at: new Date().toISOString(), revision: distRevision(), what: 'the loop of the card, drawn whole, and its closing', tier, format, theme: theme ?? 'the first view',
  loop, run, sound: 'none', seconds: (Date.now() - began) / 1000, out, framesDir, lines, seam, steps: { least, most, pixelsLeast, pixelsMost }, closing, frames: all,
};
writeFileSync(join(dir, `loop-${format}.json`), `${JSON.stringify(record, null, 1)}\n`);
console.log(`film:loop: ${ok ? 'the loop closes' : 'the loop does not close'}; ${loop.frames} frames at ${size.width} x ${size.height}, ${tier} tier, no sound, in ${record.seconds.toFixed(0)} s`);
process.exit(ok ? 0 : 1);
