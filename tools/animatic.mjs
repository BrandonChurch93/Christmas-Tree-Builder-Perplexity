#!/usr/bin/env node
// npm run animatic -- [--from 0] [--to 59] [--tier look] [--format preview] [--look all] [--every 1] [--keep] [--fps 60] [--loop [--theme scandi]]
// The film as a silent animatic: each frame asked from the frame interface of the blockout, one by one, saved as a
// picture and joined into one file with no sound track (kit/05-ARCHITECTURE.md, Capture). Nothing here runs on a
// clock: frame N is frame N whenever it is asked, so a range drawn today joins a range drawn tomorrow.
//   --from, --to   the first and the last frame, both drawn; the whole film when neither is given
//   --every N      one frame in N, each held for N frames, for a quick look at a long range
//   --keep         keep the pictures of the frames beside the film
//   --stub         a plain box in the place of the interface in the interface shots, to try the capture route
//   --loop         the card's loop instead of the film: the tree of the first view (or of --theme) turning once
//                  before a still camera, to out/work/animatic/loop-<from>-<to>.mp4; the range is in loop frames
//   --look all     the look switches the page is opened with (fraser, a comma list, or all): the real units in place
//                  of the stand-ins; the file then lies in out/work/animatic-look-<look>/ (tools/lib/film-look.mjs)
//   --fps 60       the film at twice its grid of 30 (decision (772), point 3): the page is opened with fps=60, the
//                  frames run from 0 to 4079 (frame n falls in the grid's frame floor(n / 2)), and the file is named
//                  animatic-fps60-<from>-<to>.mp4 so that it never lies in the place of a file of the grid's rate.
//                  --shutter 360 beside it, for a proof: the shutter angle at that rate (the page's word shutter).
//                  Not with --loop. Without --fps nothing changes.
// Writes out/work/animatic/animatic-<from>-<to>.mp4 and a record beside it.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FILM_WINDOW, distRevision, installStubInterface, openCapture, openFilm, saveFrame, root } from './lib/browser.mjs';
import { animaticFolder, filmQuery } from './lib/film-look.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const { fps, frames: gridFrames } = config.film;
// --fps: a whole multiple of the grid's rate from 2 up (60 on the grid of 30); the grid's own rate, or none, is the film as it was.
const askedFps = arg('fps', null);
const askedShutter = arg('shutter', null);
const step = askedFps === null ? 1 : Number(askedFps) / fps;
if (!(Number.isInteger(step) && step >= 1) || (step > 1 && process.argv.includes('--loop'))) {
  console.error(`animatic: --fps is a whole multiple of the film's ${fps} (${fps * 2} for twice the grid), and not for --loop`);
  process.exit(1);
}
if (askedShutter !== null && !(step > 1 && Number(askedShutter) > 0 && Number(askedShutter) <= 360)) {
  console.error('animatic: --shutter is an angle over 0 and to 360, and only beside --fps');
  process.exit(1);
}
const rateWords = step > 1 ? `&fps=${fps * step}${askedShutter !== null ? `&shutter=${Number(askedShutter)}` : ''}` : '';
const rateTag = step > 1 ? `-fps${fps * step}${askedShutter !== null ? `-shutter${Number(askedShutter)}` : ''}` : '';
const total = gridFrames * step;
const from = Number(arg('from', '0'));
// The loop's length is the page's to say (the most whole bars of the film inside the card's seconds); it is asked below.
let last = total - 1;
let to = Number(arg('to', String(last)));
const every = Number(arg('every', '1'));
const tier = arg('tier', 'look');
const format = arg('format', 'preview');
const look = arg('look', null);
const keep = process.argv.includes('--keep');
// --loop draws the card's loop instead of the film: the tree turning once before a still camera (src/film/loop.ts).
const isLoop = process.argv.includes('--loop');
const stub = process.argv.includes('--stub');
const theme = arg('theme', null);
if (!(Number.isInteger(every) && every >= 1)) {
  console.error('animatic: --every is a whole number of frames, 1 or more');
  process.exit(1);
}
if (!config.formats[format]) {
  console.error(`animatic: no format named ${format}; the config has ${Object.keys(config.formats).join(', ')}`);
  process.exit(1);
}

const began = Date.now();
const drawn = [];
// The film's page is one window for every format, so the interface is laid out alike at each size; a format of
// another shape (the square and tall ones are for stills) is drawn in a window of its own size, with no interface.
const size = config.formats[format];
const filmShape = Math.abs(size.width / size.height - FILM_WINDOW.width / FILM_WINDOW.height) < 1e-6;
// The look switches the page is opened with (--look); without it the address is as it was (tools/lib/film-look.mjs).
// Without --fps the page is opened by the line it always was opened by; with it the rate's words follow the look's.
const openPlain = async () => (filmShape ? await openFilm({ format, size, query: filmQuery(look) }) : await openCapture({ query: `format=${format}&${filmQuery(look)}` }));
const openAtRate = async () => (filmShape ? await openFilm({ format, size, query: `${filmQuery(look)}${rateWords}` }) : await openCapture({ query: `format=${format}&${filmQuery(look)}${rateWords}` }));
const cap = step > 1 ? await openAtRate() : await openPlain();
let shownOn = 0;
let dir, name, framesDir, rate = fps * step;
try {
  // A page that does not know the word would draw the grid's frames under the names of the faster film's: it is asked first.
  if (step > 1) {
    const says = await cap.page.evaluate(() => { const i = window.__CTB.info(); return { fps: i.fps, frames: i.frames }; });
    if (says.fps !== fps * step || says.frames !== total) throw new Error(`the page says ${says.fps} frames a second and ${says.frames} frames, not ${fps * step} and ${total}: this build does not read fps=${fps * step}`);
  }
  if (isLoop) {
    const loop = await cap.page.evaluate(() => window.__CTB.film().loop);
    if (!loop) throw new Error('the config gives the card no loop: no whole number of bars fits `card.seconds`');
    last = loop.frames - 1;
    rate = loop.fps;
    if (arg('to', null) === null) to = last;
    if (theme) await cap.page.evaluate((t) => window.__CTB.setTheme(t), theme);
  }
  if (!(Number.isInteger(from) && Number.isInteger(to) && from >= 0 && to >= from && to <= last)) {
    throw new Error(`--from and --to are whole frames from 0 to ${last}, the first not after the last`);
  }
  dir = join(root, 'out', 'work', animaticFolder(look));
  name = `${isLoop ? 'loop' : 'animatic'}${rateTag}-${String(from).padStart(4, '0')}-${String(to).padStart(4, '0')}${every > 1 ? `-every${every}` : ''}`;
  framesDir = join(dir, `${name}-frames`);
  rmSync(framesDir, { recursive: true, force: true });
  mkdirSync(framesDir, { recursive: true });
  // --stub puts a plain box in the place of the interface, to try the route before the real interface hands itself in.
  if (stub && filmShape && !isLoop) await installStubInterface(cap.page);
  let n = 0;
  for (let f = from; f <= to; f += every) {
    const res = await cap.page.evaluate(({ f, tier, isLoop }) => (isLoop ? window.__CTB.loop(f, tier) : window.__CTB.frame(f, tier)), { f, tier, isLoop });
    // A frame with the interface over it is a picture of the page; a clean one comes from the canvas.
    await saveFrame(cap.page, join(framesDir, `${String(n).padStart(5, '0')}.png`), res.interface === true);
    if (res.interface === true) shownOn += 1;
    drawn.push({ frame: f, hash: res.hash });
    n += 1;
    if (n % 10 === 0) console.log(`animatic: frame ${f} drawn, ${n} so far, ${((Date.now() - began) / 1000).toFixed(0)} s`);
  }
  if (cap.errors.length) throw new Error(cap.errors.join('\n'));
} finally {
  await cap.close();
}

// One picture stream and nothing else: -an leaves the file without a sound track.
const out = join(dir, `${name}.mp4`);
const ff = spawnSync('ffmpeg', [
  '-y', '-loglevel', 'error', '-framerate', `${rate}/${every}`, '-i', join(framesDir, '%05d.png'),
  '-an', '-r', String(rate), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out,
], { encoding: 'utf8' });
if (ff.status !== 0) {
  console.error(`animatic: the frames are in ${framesDir}, but joining them failed: ${ff.error?.message ?? ff.stderr}`);
  process.exit(1);
}
if (!keep) rmSync(framesDir, { recursive: true, force: true });
const record = { at: new Date().toISOString(), revision: distRevision(), ...(look ? { look } : {}), interfaceFrames: shownOn, interface: stub ? 'a stand-in box' : 'what the page hands in, if anything', what: isLoop ? 'the loop of the card' : 'the film', out, from, to, every, tier, format, fps: rate, sound: 'none', seconds: (Date.now() - began) / 1000, frames: drawn };
writeFileSync(join(dir, `${name}.json`), `${JSON.stringify(record, null, 1)}\n`);
console.log(`animatic: ${isLoop ? 'the loop, ' : ''}${drawn.length} frames (${from} to ${to}${every > 1 ? `, one in ${every}` : ''}) at ${config.formats[format].width} x ${config.formats[format].height}, ${tier} tier, no sound, in ${record.seconds.toFixed(0)} s: ${out}`);
