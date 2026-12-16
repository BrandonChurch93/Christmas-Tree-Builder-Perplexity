#!/usr/bin/env node
// node tools/shot-part.mjs --shot S10 [--first 840] [--last 959] [--every 2] [--cap 300] [--look all] [--tier look] [--format preview] [--join [--held N]] [--keep] [--rest 5] [--dry [--reckon 16]] [--no-lead] [--lead-fade] [--lead-any-tree]
// A PART OF A SHOT, drawn in holds of the browser lock (decision (678) 4 (a)).
//   --shot          the shot's name; --first and --last are frames of the film inside it (the whole shot without them)
//   --cap N         the seconds one hold of the lock may take, 300 without it. A hold opens the page, draws frames
//                   while the next still fits (reckoned by the dearest frame of that hold), closes the page and lets
//                   the lock go, so another browser job gets its turn between two holds. Where one frame is longer
//                   than the cap, one frame is one hold: the first frame of a hold is always drawn. A frame whose
//                   neighbours stand on the disk is reckoned by their seconds too, so a hold does not begin a dear
//                   frame at the end of a row of cheap ones and run over the cap (decision (748), point 4).
//   --rest N        the seconds the run waits between two holds with the lock let go, 5 without it: a job that came
//                   to the lock meanwhile is before this run's next hold.
//   --every N       one frame in N, each held for N frames of the film ((678) 2, for a preview only: every picture is
//                   a frame the page draws, to the dot; the motion of that part steps)
//   --look all      the look switches the page is opened with, as tools/animatic.mjs takes them
//   --dry           no browser: says which frames stand whole on the disk and which are left, and names each lead-in
//                   and its made-frame (the holds reckoned at --reckon seconds a frame, 16 without it)
//   --join          when every frame of the WHOLE shot stands, joins them to out/work/<animatic folder>/
//                   animatic-<from>-<to>.mp4 with its record, the file tools/whole-film.mjs --kept cuts the film
//                   from, and removes the frames (unless --keep).
//   --held N        with --join: a picture is held until the next frame that stands and no longer than N frames of
//                   the film, itself counted; a wider gap is missing and nothing is joined. Without it N is --every
//                   (1: every frame its own picture). The join's record says how many frames are held and which.
//                   (The word is not --hold: that one, with no number, is the run's own word to the hold it starts.)
// A FRAME THAT STANDS WHOLE ON THE DISK IS NOT DRAWN AGAIN. The frames lie in out/work/<animatic folder>/parts/<shot>/,
// each a picture named by its film frame and a record written AFTER the picture: the record is the mark that the
// picture was finished. A frame counts only if its record is of this build, tier, format and look and its picture has
// the bytes the record says; any other is drawn again, and the tool says why. What a frame was held for when it was
// drawn is no part of that: a frame drawn at --every 4 stands at --every 2 and at --every 1 and is not drawn again.
// The lock: CTB_BROWSER_LOCK names it (/tmp/ctb-browser.lock when not set; set to nothing, none is taken),
// CTB_BROWSER_LOCK_WAIT the seconds to wait for it (1500), as tools/film-pins.mjs reads them.
// THE LEAD-IN FRAME (decision (683) 2). Each hold begins in a new page. On the real fir the bulbs' far light is made
// in the frame where a strand comes, with each bulb's level of that frame, and only scaled after: so a frame of
// twinkle or chase drawn first in a page is not the frame of the run. A hold that begins inside twinkle or chase
// therefore first draws the MADE-FRAME, the frame of the shot where its strand came, and throws that picture away;
// it is a frame's cost more and is said in the hold's lines and in the frame's record (`leadIn`). The made-frames are
// reckoned from the film's own driver with no browser, and --dry names each of them.
//   --no-lead        the whole cure off: no lead-in anywhere
//   --lead-fade      a lead-in for fade as well. Without it fade takes none: fade lights every bulb alike, as the
//                    steady shots do, and there only the rounding of the far light's half floats differs
//   --lead-any-tree  a lead-in on every tree. Without it only where a far light stands: the real fir with the look's
//                    fir and lights on (?look=all); the bulbs of another tree are stand-ins with no far light
// THIN, said by --dry where it is so: where strands come back that stood before in the shot and went, and a hold skips
// the frames between. NOT PROVEN IN A PAGE as of this commit: that the frame after its lead-in is the frame of the run.
// CTB_SHOT_PART_TRY=<seconds a frame> is a desk try with no browser (see `hold`): it draws no picture of the film.
// The rules, with no browser in them: tools/lib/shot-parts.mjs (tests/shot-parts.test.ts).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { root } from './lib/load-ts.mjs';
import { animaticFolder, filmQuery } from './lib/film-look.mjs';
import { CAP_SECONDS, asRuns, coverage, frameName, holdWords, lampState, leadFor, leadRule, leadWords, madeFrames, nearCost, partFrames, partsFolder, readFactWord, reckonHolds, runHold, standsWhole, wanted } from './lib/shot-parts.mjs';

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
// The longest a picture is held at the join, itself counted; and the seconds between two holds (none in a desk try).
const holdMost = Number(arg('held', String(every)));
if (!(Number.isInteger(holdMost) && holdMost >= 1)) fail('--held is a whole number of frames, 1 or more', 2);
const rest = Number(arg('rest', process.env.CTB_SHOT_PART_TRY ? '0' : '5'));
if (!(rest >= 0)) fail('--rest is a number of seconds, 0 or more', 2);
const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const rule = leadRule(process.argv);
const leadSaid = leadWords(rule).join(' ');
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
  const words = String(arg('frames', '')).split(',').filter(Boolean).map(readFactWord);
  const frames = words.map((w) => w.q);
  const facts = new Map(words.map((w) => [w.q.frame, w.fact]));
  let led = null;
  const { FILM_WINDOW, distRevision, openCapture, openFilm, saveFrame } = await import('./lib/browser.mjs');
  const want = wanted({ revision: distRevision().hash, tier, format, look, lead: leadSaid });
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
      frames, cap, now, began: 0, rule,
      factOf: (q) => facts.get(q.frame),
      // What the frames that stand beside a frame cost: the frame is reckoned at least as dear ((748) 4).
      costOf: (q) => nearCost(q.frame, (f) => { const r = readRecord(f); return r && standsWhole(r, bytesOf(f), { frame: f }, want).whole && r.seconds > 0 ? r.seconds : null; }),
      // The lead-in: the made-frame drawn in this page and its picture thrown away (nothing is saved of it).
      lead: async (made, q) => {
        const t = now();
        if (tried !== null) clock += tried; else await page.page.evaluate(({ f, tier }) => window.__CTB.frame(f, tier), { f: made, tier });
        led = made;
        console.log(`  lead-in: frame ${made}, the made-frame of frame ${q.frame}, drawn in ${(now() - t).toFixed(1)} s and thrown away, ${now().toFixed(0)} s into the hold`);
      },
      draw: async (q) => {
        const t = now();
        const res = tried !== null ? { hash: 'a desk try, no picture of the film', interface: false } : await page.page.evaluate(({ f, tier }) => window.__CTB.frame(f, tier), { f: q.frame, tier });
        // The picture under another name until it is whole, then its record: a hold cut here leaves no frame that counts.
        const part = join(folder, `${frameName(q.frame)}.part.png`);
        rmSync(recordOf(q.frame), { force: true });
        if (tried !== null) { writeFileSync(part, DOT); clock += tried; } else await saveFrame(page.page, part, res.interface === true);
        renameSync(part, pictureOf(q.frame));
        const record = { frame: q.frame, stands: q.stands, hash: res.hash, bytes: statSync(pictureOf(q.frame)).size, ...want, interface: res.interface === true, ...(led !== null ? { leadIn: led } : {}), seconds: now() - t, at: new Date().toISOString() };
        writeFileSync(`${recordOf(q.frame)}.part`, `${JSON.stringify(record)}\n`);
        renameSync(`${recordOf(q.frame)}.part`, recordOf(q.frame));
        led = null;
        console.log(`  frame ${q.frame} drawn in ${(now() - t).toFixed(1)} s, ${now().toFixed(0)} s into the hold`);
      },
    });
    if (page.errors.length) throw new Error(page.errors.join('\n'));
  } finally {
    await page.close();
  }
  console.log(`  hold: ${got.drawn.length} frame(s)${got.leads.length ? ` and ${got.leads.length} lead-in(s)` : ''} in ${now().toFixed(0)} s, ${got.left.length} left`);
}

/** The run: which frames are left, a hold after a hold until none is, and the join where it is asked. */
async function run() {
  const { withModules } = await import('./lib/load-ts.mjs');
  const { distRevision } = await import('./lib/browser.mjs');
  const { shots, fps, states } = await withModules(async (load) => {
    const { loadConfig } = await load('/src/core/config.ts');
    const { buildTimeline } = await load('/src/film/timeline.ts');
    const { createFilmDriver } = await load('/src/scenes/filmDriver.ts');
    const { strandBulbs } = await load('/src/scenes/trees.ts');
    const whole = loadConfig();
    const tl = buildTimeline(JSON.parse(readFileSync(join(root, config.film.shotsFile), 'utf8')), whole);
    const s = tl.shots.find((x) => x.code === code);
    // What the film's driver says of the lamps at every frame of the shot (the lead-in's made-frames; no browser).
    const states = [];
    if (s) {
      const info = console.info;
      console.info = () => {};
      try {
        const driver = createFilmDriver(whole, tl);
        for (let f = s.startFrame; f < s.endFrame; f += 1) states.push(lampState(f, driver(f / tl.grid.fps), strandBulbs, { look, anyTree: rule.anyTree }));
      } finally { console.info = info; }
    }
    return { shots: tl.shots.map((x) => ({ code: x.code, from: x.startFrame, to: x.endFrame - 1 })), fps: tl.grid.fps, states };
  });
  const shot = shots.find((s) => s.code === code);
  if (!shot) fail(`no shot named ${code}; the film has ${shots.map((s) => s.code).join(', ')}`, 2);
  const { facts, returns, joined } = madeFrames(states);
  const factOf = (q) => facts.get(q.frame);
  let frames;
  try {
    frames = partFrames({ shot, first: Number(arg('first', String(shot.from))), last: Number(arg('last', String(shot.to))), every });
  } catch (err) { fail(err.message, 2); }
  const revision = distRevision();
  const want = wanted({ revision: revision.hash, tier, format, look, lead: leadSaid });
  if (!revision.hash) console.log(`shot-part: the build drawn is not known (${revision.said}): frames on the disk with no revision are taken for this build's`);
  const leftOf = () => frames.filter((q) => !standsWhole(readRecord(q.frame), bytesOf(q.frame), q, want).whole);
  const first = frames[0].frame, last = frames[frames.length - 1].frame + frames[frames.length - 1].stands - 1;
  let left = leftOf();
  const again = frames.filter((q) => left.includes(q) && (existsSync(recordOf(q.frame)) || bytesOf(q.frame) > 0));
  console.log(`shot-part: ${code} frames ${first} to ${last}${every > 1 ? `, one in ${every}` : ''}: ${frames.length} to draw, ${frames.length - left.length} stand whole on the disk, ${left.length} left; cap ${cap} s a hold`);
  for (const q of again) console.log(`  frame ${q.frame} is on the disk but does not count: ${standsWhole(readRecord(q.frame), bytesOf(q.frame), q, want).why}`);
  // THE LEAD-INS, said before anything is drawn: at which of the frames a hold that begins there draws a made-frame first.
  const needs = new Map();
  for (const q of frames) {
    const step = leadFor(null, factOf(q), rule);
    if (step.lead !== null) needs.set(step.lead, [...(needs.get(step.lead) ?? []), q.frame]);
  }
  if (rule.off) console.log('  lead-ins: none, the cure is off (--no-lead)');
  else if (needs.size === 0) console.log(`  lead-ins: none in these frames${rule.fade ? '' : ' (fade takes none without --lead-fade)'}${rule.anyTree ? '' : '; only strands with a far light count (the real fir under ?look=all)'}`);
  for (const [made, at] of needs) console.log(`  lead-in: a hold that begins at frame ${asRuns(at)} first draws the made-frame ${made} and throws it away`);
  const thin = [...needs.keys()].filter((m) => joined.includes(m));
  if (thin.length) console.log(`  THIN at made-frame ${thin.join(', ')}: a strand comes there to one that stays; a new page lays the two in another order than the run`);
  if (needs.size && returns.length) console.log(`  THIN: strands that stood before in this shot come back at frame ${returns.join(', ')}; a lead-in over that frame is not known to make the run's far light`);
  if (has('dry')) {
    if (left.length) {
      console.log(`  left: ${asRuns(left.map((q) => q.frame))}`);
      // The holds as a reckoning only: the real ones go by the clock. --reckon names the seconds a frame is taken to cost.
      const each = Number(arg('reckon', '16'));
      const plan = await reckonHolds({ frames: left, cap, factOf, rule, cost: () => each });
      console.log(`  reckoned at ${each} s a frame and 13 s a page: ${plan.length} hold(s), ${plan.reduce((n, h) => n + h.leads.length, 0)} lead-in(s)`);
      for (const h of plan) for (const l of h.leads) console.log(`    the hold from frame ${h.frames[0]}: lead-in ${l.made} before frame ${l.before}`);
    }
    return;
  }

  const lock = process.env.CTB_BROWSER_LOCK ?? '/tmp/ctb-browser.lock';
  const wait = process.env.CTB_BROWSER_LOCK_WAIT ?? '1500';
  const self = fileURLToPath(import.meta.url);
  const began = Date.now();
  let holds = 0;
  while (left.length) {
    const words = [self, ...holdWords({ shot: code, frames: left, every, cap, tier, format, look, factOf }), ...leadWords(rule)];
    const t0 = Date.now();
    const r = lock ? spawnSync('flock', ['-o', '-w', wait, lock, 'node', ...words], { cwd: root, stdio: 'inherit' }) : spawnSync('node', words, { cwd: root, stdio: 'inherit' });
    holds += 1;
    const next = leftOf();
    const got = left.length - next.length;
    console.log(`shot-part: hold ${holds}: ${got} frame(s) in ${((Date.now() - t0) / 1000).toFixed(0)} s with the wait for the lock, ${next.length} left`);
    // A hold that drew nothing would be asked for ever: stop, and say so.
    if (got === 0) fail(`hold ${holds} drew no frame (exit ${r.status}); ${next.length} left: ${asRuns(next.map((q) => q.frame))}`);
    left = next;
    // The lock is free here. The run rests before it asks again, so a job that waits there gets its turn first.
    if (left.length && rest > 0) spawnSync('sleep', [String(rest)]);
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
  const c = coverage(shot, records, holdMost);
  if (!c.whole) fail(`${shot.code} is not whole, nothing joined: no picture stands for ${asRuns(c.missing)}${holdMost > 1 ? ` (a picture held for ${holdMost} frames at most)` : ' (no frame held: --held N holds a picture for N frames)'}`);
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
  const held = c.held;
  const used = records.filter((r) => c.pictures.some((p) => p.picture === r.frame));
  const shows = (frame) => c.pictures.filter((p) => p.picture === frame).length;
  const record = {
    at: new Date().toISOString(), revision, ...(look ? { look } : {}), interfaceFrames: used.filter((r) => r.interface).length,
    interface: 'what the page hands in, if anything', what: 'the film', out, from: shot.from, to: shot.to, every: 1,
    parts: 'drawn in holds by tools/shot-part.mjs', drawn: used.length, held: held.length, hold: holdMost,
    heldFrames: held.length ? `${held.length} frames show the picture of the frame before them (one drawn, held): ${asRuns(held)}` : 'none: every frame is its own picture',
    leadIns: used.filter((r) => r.leadIn !== undefined).map((r) => ({ before: r.frame, made: r.leadIn })), leadRule: leadSaid || 'plain',
    tier, format, fps, sound: 'none', seconds: used.reduce((s, r) => s + (r.seconds ?? 0), 0), frames: used.map((r) => ({ frame: r.frame, hash: r.hash, stands: shows(r.frame) })),
  };
  writeFileSync(join(dir, `${name}.json`), `${JSON.stringify(record, null, 1)}\n`);
  if (!has('keep')) rmSync(folder, { recursive: true, force: true });
  console.log(`shot-part: ${shot.code} joined, ${used.length} pictures for ${c.pictures.length} frames${held.length ? `, ${held.length} held` : ''}: ${out}`);
}
