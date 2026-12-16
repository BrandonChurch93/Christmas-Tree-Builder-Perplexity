#!/usr/bin/env node
// node tools/shot-part.mjs --shot S10 [--first 840] [--last 959] [--every 2] [--cap 300] [--look all] [--tier look] [--format preview] [--join] [--keep] [--dry]
// A PART OF A SHOT, drawn in holds of the browser lock (decision (678) 4 (a)).
//   --shot          the shot's name; --first and --last are frames of the film inside it (the whole shot without them)
//   --cap N         the seconds one hold of the lock may take, 300 without it. A hold opens the page, draws frames
//                   while the next still fits (reckoned by the dearest frame of that hold), closes the page and lets
//                   the lock go, so another browser job gets its turn between two holds. Where one frame is longer
//                   than the cap, one frame is one hold: the first frame of a hold is always drawn.
//   --every N       one frame in N, each held for N frames of the film ((678) 2, for a preview only: every picture is
//                   a frame the page draws, to the dot; the motion of that part steps)
//   --look all      the look switches the page is opened with, as tools/animatic.mjs takes them
//   --dry           no browser: says which frames stand whole on the disk and which are left
//   --join          when every frame of the WHOLE shot stands, joins them to out/work/<animatic folder>/
//                   animatic-<from>-<to>.mp4 with its record, the file tools/whole-film.mjs --kept cuts the film
//                   from, and removes the frames (unless --keep). Parts drawn with another --every join as they stand.
// A FRAME THAT STANDS WHOLE ON THE DISK IS NOT DRAWN AGAIN. The frames lie in out/work/<animatic folder>/parts/<shot>/,
// each a picture named by its film frame and a record written AFTER the picture: the record is the mark that the
// picture was finished. A frame counts only if its record is of this build, tier, format and look and its picture has
// the bytes the record says; any other is drawn again, and the tool says why.
// The lock: CTB_BROWSER_LOCK names it (/tmp/ctb-browser.lock when not set; set to nothing, none is taken),
// CTB_BROWSER_LOCK_WAIT the seconds to wait for it (1500), as tools/film-pins.mjs reads them.
// KNOWN: each hold begins in a new page. A frame drawn first in a page and the same frame drawn later in a run can
// differ by a step of 255 on some needles in the shots whose lamps twinkle, chase or fade (the far light, read
// Dec 16): where two holds meet in such a shot the join is not held by hash.
// CTB_SHOT_PART_TRY=<seconds a frame> is a desk try with no browser (see `hold`): it draws no picture of the film.
// The rules, with no browser in them: tools/lib/shot-parts.mjs (tests/shot-parts.test.ts).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { root } from './lib/load-ts.mjs';
import { animaticFolder, filmQuery } from './lib/film-look.mjs';
import { CAP_SECONDS, asRuns, coverage, frameName, holdWords, partFrames, partsFolder, runHold, standsWhole, wanted } from './lib/shot-parts.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const has = (name) => process.argv.includes(`--${name}`);
const fail = (words, code = 1) => { console.error(`shot-part: ${words}`); process.exit(code); };

const code = arg('shot', null);
if (!code) fail('--shot names the shot, for example --shot S10', 2);
const tier = arg('tier', 'look');
const format = arg('format', 'preview');
const look = arg('look', null);
const every = Number(arg('every', '1'));
const cap = Number(arg('cap', String(CAP_SECONDS)));
if (!(cap > 0)) fail('--cap is a number of seconds over 0', 2);
const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
if (!config.formats[format]) fail(`no format named ${format}; the config has ${Object.keys(config.formats).join(', ')}`, 2);

// A desk try (CTB_SHOT_PART_TRY, see `hold`) keeps its frames and its join apart from the film's.
const work = process.env.CTB_SHOT_PART_TRY ? join(root, 'out', 'work', 'shot-part-try') : join(root, 'out', 'work');
const folder = join(work, partsFolder(look, code));
const pictureOf = (frame) => join(folder, `${frameName(frame)}.png`);
const recordOf = (frame) => join(folder, `${frameName(frame)}.json`);
const readRecord = (frame) => { try { return JSON.parse(readFileSync(recordOf(frame), 'utf8')); } catch { return null; } };
const bytesOf = (frame) => { try { return statSync(pictureOf(frame)).size; } catch { return 0; } };

if (has('hold')) await hold();
else await run();

/** One hold, under the lock the run took for it: the page opened, frames drawn while they fit, the page closed. */
async function hold() {
  const began = Date.now();
  // A DESK TRY ONLY (CTB_SHOT_PART_TRY=<seconds a frame>): no browser and no waiting. The page is taken to open in
  // 13 s and each frame to cost the seconds named, on a clock the try moves itself; the picture is four grey dots.
  // Its frames and its join lie apart, in out/work/shot-part-try/, so that no try is ever taken for a frame of the film.
  const tried = process.env.CTB_SHOT_PART_TRY ? Number(process.env.CTB_SHOT_PART_TRY) : null;
  let clock = 0;
  const now = () => (tried === null ? (Date.now() - began) / 1000 : clock);
  const frames = String(arg('frames', '')).split(',').filter(Boolean).map((w) => { const [f, s] = w.split(':').map(Number); return { frame: f, stands: s }; });
  const { FILM_WINDOW, distRevision, openCapture, openFilm, saveFrame } = await import('./lib/browser.mjs');
  const want = wanted({ revision: distRevision().hash, tier, format, look });
  const size = config.formats[format];
  const filmShape = Math.abs(size.width / size.height - FILM_WINDOW.width / FILM_WINDOW.height) < 1e-6;
  mkdirSync(folder, { recursive: true });
  const DOT = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAAAAABX3VL4AAAADklEQVR4nGNoaGBoaAAABgYCASzBUNcAAAAASUVORK5CYII=', 'base64');
  const page = tried !== null
    ? { page: null, errors: [], close: async () => {} }
    : filmShape ? await openFilm({ format, size, query: filmQuery(look) }) : await openCapture({ query: `format=${format}&${filmQuery(look)}` });
  if (tried !== null) clock += 13;
  console.log(`  the page opened ${now().toFixed(0)} s into the hold`);
  let got;
  try {
    got = await runHold({
      frames, cap, now, began: 0,
      draw: async (q) => {
        const t = now();
        const res = tried !== null ? { hash: 'a desk try, no picture of the film', interface: false } : await page.page.evaluate(({ f, tier }) => window.__CTB.frame(f, tier), { f: q.frame, tier });
        // The picture under another name until it is whole, then its record: a hold cut here leaves no frame that counts.
        const part = join(folder, `${frameName(q.frame)}.part.png`);
        rmSync(recordOf(q.frame), { force: true });
        if (tried !== null) { writeFileSync(part, DOT); clock += tried; } else await saveFrame(page.page, part, res.interface === true);
        renameSync(part, pictureOf(q.frame));
        const record = { frame: q.frame, stands: q.stands, hash: res.hash, bytes: statSync(pictureOf(q.frame)).size, ...want, interface: res.interface === true, seconds: now() - t, at: new Date().toISOString() };
        writeFileSync(`${recordOf(q.frame)}.part`, `${JSON.stringify(record)}\n`);
        renameSync(`${recordOf(q.frame)}.part`, recordOf(q.frame));
        console.log(`  frame ${q.frame} drawn in ${(now() - t).toFixed(1)} s, ${now().toFixed(0)} s into the hold`);
      },
    });
    if (page.errors.length) throw new Error(page.errors.join('\n'));
  } finally {
    await page.close();
  }
  console.log(`  hold: ${got.drawn.length} frame(s) in ${now().toFixed(0)} s, ${got.left.length} left`);
}

/** The run: which frames are left, a hold after a hold until none is, and the join where it is asked. */
async function run() {
  const { withModules } = await import('./lib/load-ts.mjs');
  const { distRevision } = await import('./lib/browser.mjs');
  const { shots, fps } = await withModules(async (load) => {
    const { loadConfig } = await load('/src/core/config.ts');
    const { buildTimeline } = await load('/src/film/timeline.ts');
    const tl = buildTimeline(JSON.parse(readFileSync(join(root, config.film.shotsFile), 'utf8')), loadConfig());
    return { shots: tl.shots.map((s) => ({ code: s.code, from: s.startFrame, to: s.endFrame - 1 })), fps: tl.grid.fps };
  });
  const shot = shots.find((s) => s.code === code);
  if (!shot) fail(`no shot named ${code}; the film has ${shots.map((s) => s.code).join(', ')}`, 2);
  let frames;
  try {
    frames = partFrames({ shot, first: Number(arg('first', String(shot.from))), last: Number(arg('last', String(shot.to))), every });
  } catch (err) { fail(err.message, 2); }
  const revision = distRevision();
  const want = wanted({ revision: revision.hash, tier, format, look });
  if (!revision.hash) console.log(`shot-part: the build drawn is not known (${revision.said}): frames on the disk with no revision are taken for this build's`);
  const leftOf = () => frames.filter((q) => !standsWhole(readRecord(q.frame), bytesOf(q.frame), q, want).whole);
  const first = frames[0].frame, last = frames[frames.length - 1].frame + frames[frames.length - 1].stands - 1;
  let left = leftOf();
  const again = frames.filter((q) => left.includes(q) && (existsSync(recordOf(q.frame)) || bytesOf(q.frame) > 0));
  console.log(`shot-part: ${code} frames ${first} to ${last}${every > 1 ? `, one in ${every}` : ''}: ${frames.length} to draw, ${frames.length - left.length} stand whole on the disk, ${left.length} left; cap ${cap} s a hold`);
  for (const q of again) console.log(`  frame ${q.frame} is on the disk but does not count: ${standsWhole(readRecord(q.frame), bytesOf(q.frame), q, want).why}`);
  if (has('dry')) { if (left.length) console.log(`  left: ${asRuns(left.map((q) => q.frame))}`); return; }

  const lock = process.env.CTB_BROWSER_LOCK ?? '/tmp/ctb-browser.lock';
  const wait = process.env.CTB_BROWSER_LOCK_WAIT ?? '1500';
  const self = fileURLToPath(import.meta.url);
  const began = Date.now();
  let holds = 0;
  while (left.length) {
    const words = [self, ...holdWords({ shot: code, frames: left, every, cap, tier, format, look })];
    const t0 = Date.now();
    const r = lock ? spawnSync('flock', ['-w', wait, lock, 'node', ...words], { cwd: root, stdio: 'inherit' }) : spawnSync('node', words, { cwd: root, stdio: 'inherit' });
    holds += 1;
    const next = leftOf();
    const got = left.length - next.length;
    console.log(`shot-part: hold ${holds}: ${got} frame(s) in ${((Date.now() - t0) / 1000).toFixed(0)} s with the wait for the lock, ${next.length} left`);
    // A hold that drew nothing would be asked for ever: stop, and say so.
    if (got === 0) fail(`hold ${holds} drew no frame (exit ${r.status}); ${next.length} left: ${asRuns(next.map((q) => q.frame))}`);
    left = next;
  }
  console.log(`shot-part: ${code} frames ${first} to ${last} stand whole${holds ? `, ${holds} hold(s), ${((Date.now() - began) / 1000).toFixed(0)} s` : ', nothing drawn'}`);
  if (has('join')) join_(shot, fps, want, revision);
}

/** The whole shot joined from the frames that stand, as the file tools/whole-film.mjs --kept cuts the film from. */
function join_(shot, fps, want, revision) {
  const records = [];
  for (let f = shot.from; f <= shot.to; f += 1) {
    const r = readRecord(f);
    if (r && standsWhole(r, bytesOf(f), { frame: f, stands: r.stands }, want).whole) records.push(r);
  }
  const c = coverage(shot, records);
  if (!c.whole) fail(`${shot.code} is not whole, nothing joined: no picture stands for ${asRuns(c.missing)}`);
  const pad = (n) => String(n).padStart(4, '0');
  const dir = join(work, animaticFolder(look));
  mkdirSync(dir, { recursive: true });
  const name = `animatic-${pad(shot.from)}-${pad(shot.to)}`;
  const links = join(folder, 'join');
  rmSync(links, { recursive: true, force: true });
  mkdirSync(links, { recursive: true });
  c.pictures.forEach((p, i) => symlinkSync(pictureOf(p.picture), join(links, `${String(i).padStart(5, '0')}.png`)));
  const out = join(dir, `${name}.mp4`);
  // As tools/animatic.mjs joins: one picture stream and nothing else.
  const ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(links, '%05d.png'), '-an', '-r', String(fps), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out], { encoding: 'utf8' });
  rmSync(links, { recursive: true, force: true });
  if (ff.status !== 0) fail(`the frames are in ${folder}, but joining them failed: ${ff.error?.message ?? ff.stderr}`);
  const held = c.pictures.filter((p) => p.picture !== p.frame).map((p) => p.frame);
  const used = records.filter((r) => c.pictures.some((p) => p.picture === r.frame));
  const record = {
    at: new Date().toISOString(), revision, ...(look ? { look } : {}), interfaceFrames: used.filter((r) => r.interface).length,
    interface: 'what the page hands in, if anything', what: 'the film', out, from: shot.from, to: shot.to, every: 1,
    parts: 'drawn in holds by tools/shot-part.mjs', drawn: used.length,
    heldFrames: held.length ? `${held.length} frames show the picture of the frame before them (one drawn, held): ${asRuns(held)}` : 'none: every frame is its own picture',
    tier, format, fps, sound: 'none', seconds: used.reduce((s, r) => s + (r.seconds ?? 0), 0), frames: used.map((r) => ({ frame: r.frame, hash: r.hash, stands: r.stands })),
  };
  writeFileSync(join(dir, `${name}.json`), `${JSON.stringify(record, null, 1)}\n`);
  if (!has('keep')) rmSync(folder, { recursive: true, force: true });
  console.log(`shot-part: ${shot.code} joined, ${used.length} pictures for ${c.pictures.length} frames${held.length ? `, ${held.length} held` : ''}: ${out}`);
}
