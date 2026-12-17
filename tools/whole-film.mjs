#!/usr/bin/env node
// npm run film:check -- [--tier look] [--format preview] [--look all] [--only S03,S04] [--kept [--since 2026-12-11T21:00:00Z] [--kept-revision 7fa0fb3]] [--sheet]
// The whole film drawn once as a check, not as a preview: one shot for each hold of the browser lock, so another
// browser job gets its turn between two shots. Each shot is drawn by tools/animatic.mjs to out/work/animatic/; the
// shots are then joined, with no sound, and three pictures of each shot (a quarter, a half and three quarters of the
// way through, with the shot's name and the film frame) go on a contact sheet at out/work/film/whole-film-sheet.jpg.
// A picture that falls inside a flash says so. Each flash of the film is measured: how long its white sheet is drawn
// and how long it covers the picture. A shot that fails is named and the rest is still drawn.
// --kept cuts the whole film from the shots drawn now (those of --only; none without it) and the shots drawn before,
// each kept as its own file in out/work/animatic/: a shot whose picture has not changed is not drawn again. The record
// says of every shot whether it was drawn now or kept, and when the kept file was written; with --since a kept file
// older than that time is a failure, so a shot of an older build cannot slip in. Each shot's record carries the
// revision its build was made from (tools/animatic.mjs writes it); for a kept shot drawn before that was written,
// --kept-revision states it, and the record says that it is stated.
// HELD FRAMES: a shot joined from one frame in N (tools/shot-part.mjs --every N --join) shows each picture for N frames.
// The record carries each shot's held frames (drawnFrom[].held) and their sum, and the closing line says them, so a
// stepped film cannot pass for the whole one (decision (748), point 4).
// --look all (or fraser, or a comma list, as tools/still.mjs takes it) opens every shot's page with the look switches:
// the film with the real units. Its shots, the film cut of them and its sheet lie apart, in out/work/animatic-look-<look>/
// and out/work/film/whole-film-sheet-look-<look>.jpg, so that a kept shot of one film is never cut into the other.
// Without the option nothing changes (tools/lib/film-look.mjs).
// Run `npm run build` first, or set CTB_DIST to a copy of dist/ so that a later build does not change the film half way.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { withModules, root } from './lib/load-ts.mjs';
import { animaticFolder, animaticWords, sheetFile } from './lib/film-look.mjs';
import { heldLine, heldOf } from './lib/shot-parts.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const tier = arg('tier', 'look');
const format = arg('format', 'preview');
// The look switches every shot's page is opened with (tools/lib/film-look.mjs); without it nothing changes.
const look = arg('look', null);
const only = arg('only', null)?.split(',') ?? null;
// --sheet makes the sheet and the measures again from the film that is already drawn, with no browser.
const sheetOnly = process.argv.includes('--sheet');
// --kept takes every shot that is not drawn now from its kept file, and cuts the whole film from all of them.
const kept = process.argv.includes('--kept');
const since = arg('since', null);
const sinceMs = since ? Date.parse(since) : null;
const keptRevision = arg('kept-revision', null);
if (since && Number.isNaN(sinceMs)) { console.error(`--since takes a time such as 2026-12-11T21:00:00Z, not "${since}"`); process.exit(2); }
const LOCK = '/tmp/ctb-browser.lock';

const cfg = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
// The shots on the grid, and what the film's own rule says of the white sheet of a flash at every frame.
const { shots, fps, frames, sheetAt } = await withModules(async (load) => {
  const { loadConfig } = await load('/src/core/config.ts');
  const { buildTimeline } = await load('/src/film/timeline.ts');
  const { createFilmDriver } = await load('/src/scenes/filmDriver.ts');
  const config = loadConfig();
  const tl = buildTimeline(JSON.parse(readFileSync(join(root, cfg.film.shotsFile), 'utf8')), config);
  const total = tl.frames ?? tl.shots[tl.shots.length - 1].endFrame;
  const driver = createFilmDriver(config, tl);
  const sheetAt = [];
  for (let f = 0; f < total; f += 1) {
    const at = driver(f / tl.grid.fps);
    sheetAt.push(at.moment.dark > 0 ? 0 : Math.min(1, Math.max(0, at.look.flash)));
  }
  return { shots: tl.shots.map((s) => ({ code: s.code, name: s.name, from: s.startFrame, to: s.endFrame - 1 })), fps: tl.grid.fps, frames: total, sheetAt };
});

const pad = (n) => String(n).padStart(4, '0');
const dir = join(root, 'out', 'work', animaticFolder(look));
const began = Date.now();
const done = [];
const failed = [];
for (const s of shots) {
  const drawNow = only ? only.includes(s.code) : !kept;
  if (!drawNow && !kept) continue;
  const t0 = Date.now();
  if (!drawNow && !sheetOnly) {
    // A shot drawn before: its file must be there, and no older than --since when that is given.
    const file = join(dir, `animatic-${pad(s.from)}-${pad(s.to)}.mp4`);
    const written = existsSync(file) ? statSync(file).mtimeMs : null;
    const ok = written !== null && (sinceMs === null || written >= sinceMs);
    console.log(`${ok ? 'kept' : 'FAIL'} ${s.code} frames ${s.from} to ${s.to}${written === null ? ': no kept file' : `, drawn at ${new Date(written).toISOString()}${ok ? '' : `, before ${since}`}`}`);
    (ok ? done : failed).push({ ...s, file, keptFrom: written === null ? null : new Date(written).toISOString() });
    continue;
  }
  if (sheetOnly) { const before = join(dir, `animatic-${pad(s.from)}-${pad(s.to)}.mp4`); (existsSync(before) ? done : failed).push({ ...s, file: before }); continue; }
  // One hold of the lock for one shot.
  const r = spawnSync('flock', ['-o', '-w', '1500', LOCK, 'node', join(root, 'tools', 'animatic.mjs'), ...animaticWords({ from: s.from, to: s.to, tier, format, look })], { cwd: root, encoding: 'utf8' });
  const file = join(dir, `animatic-${pad(s.from)}-${pad(s.to)}.mp4`);
  const ok = r.status === 0 && existsSync(file);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${s.code} frames ${s.from} to ${s.to} in ${((Date.now() - t0) / 1000).toFixed(0)} s${ok ? '' : `: ${(r.stderr || r.stdout || '').trim().split('\n').slice(-2).join(' | ')}`}`);
  (ok ? done : failed).push({ ...s, file });
}

const CELL = { width: 384, height: 216 };
const SHOTS_A_ROW = 3;
const SHARES = [0.25, 0.5, 0.75];
const plain = (t) => t.replace(/[^A-Za-z0-9 .,-]/g, '');

/** The sheet: three pictures a shot (a quarter, a half and three quarters of the way through), each with the shot's name and its film frame. */
function makeSheet(film, file) {
  const work = join(root, 'out', 'work', 'film', 'sheet');
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  const picks = [];
  for (const s of done) for (const share of SHARES) picks.push({ ...s, frame: s.from + Math.round((s.to + 1 - s.from) * share) });
  const select = picks.map((p) => `eq(n\\,${p.frame})`).join('+');
  const x = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', film, '-vf', `select='${select}',scale=${CELL.width}:${CELL.height}`, '-fps_mode', 'passthrough', join(work, 'p%03d.png')], { encoding: 'utf8' });
  if (x.status !== 0) return { error: x.stderr };
  const inputs = picks.flatMap((_, i) => ['-i', join(work, `p${String(i + 1).padStart(3, '0')}.png`)]);
  const cols = SHOTS_A_ROW * SHARES.length;
  const rows = Math.ceil(picks.length / cols);
  const tile = `concat=n=${picks.length}:v=1:a=0,tile=${cols}x${rows}`;
  const labelled = picks.map((p, i) => `[${i}:v]drawtext=text='${plain(`${p.code} ${p.name}  ${p.frame}${sheetAt[p.frame] > 0 ? '  flash' : ''}`)}':x=6:y=6:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.65[v${i}]`).join(';') + ';' + picks.map((_, i) => `[v${i}]`).join('') + tile;
  let k = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', labelled, '-frames:v', '1', '-q:v', '3', file], { encoding: 'utf8' });
  let named = true;
  if (k.status !== 0) {
    // Without a typeface for the names the sheet is made bare; the list of its pictures is in the record.
    named = false;
    k = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', picks.map((_, i) => `[${i}:v]`).join('') + tile, '-frames:v', '1', '-q:v', '3', file], { encoding: 'utf8' });
    if (k.status !== 0) return { error: k.stderr };
  }
  return { pictures: picks.map((p) => ({ shot: p.code, name: p.name, frame: p.frame, flash: sheetAt[p.frame] })), columns: cols, rows, named };
}

/** How bright a picture counts as white, of 255, and the small picture each frame is measured on. */
const WHITE = 200;
const SMALL = { width: 96, height: 54 };

/**
 * Each flash of the film: by the rule, the frames its white sheet is drawn and those it hides more than half of what
 * is under it (opacity over one half); by the picture, the frames more than half of the pixels are white.
 */
function measureFlashes(film) {
  const g = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', film, '-vf', `scale=${SMALL.width}:${SMALL.height},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28 });
  const per = SMALL.width * SMALL.height;
  const drawn = g.status === 0 ? Math.floor(g.stdout.length / per) : 0;
  const white = (f) => {
    if (f >= drawn) return null;
    let n = 0;
    for (let i = f * per; i < (f + 1) * per; i += 1) if (g.stdout[i] >= WHITE) n += 1;
    return n / per;
  };
  const flashes = [];
  for (let f = 0; f < sheetAt.length; f += 1) {
    if (sheetAt[f] <= 0 || (f > 0 && sheetAt[f - 1] > 0)) continue;
    let end = f;
    while (end + 1 < sheetAt.length && sheetAt[end + 1] > 0) end += 1;
    let peak = 0, overHalf = 0, whiteFrames = 0, whitest = 0;
    for (let i = f; i <= end; i += 1) {
      peak = Math.max(peak, sheetAt[i]);
      if (sheetAt[i] > 0.5) overHalf += 1;
      const w = white(i);
      if (w !== null) { whitest = Math.max(whitest, w); if (w > 0.5) whiteFrames += 1; }
    }
    const shot = shots.find((s) => f >= s.from && f <= s.to);
    flashes.push({ shot: shot?.code ?? null, from: f, to: end, frames: end - f + 1, peakOpacity: Number(peak.toFixed(3)), framesOpacityOverHalf: overHalf, framesMoreThanHalfWhite: drawn ? whiteFrames : null, whitestShare: drawn ? Number(whitest.toFixed(3)) : null });
  }
  return flashes;
}

let out = null;
let sheet = null;
let pictures = null;
let flashes = null;
if (done.length) {
  const list = join(dir, 'whole-film.txt');
  out = join(dir, only && !kept ? `whole-film-${only.join('-')}.mp4` : 'whole-film.mp4');
  if (kept && failed.length) {
    // A whole film with a shot missing or out of date is not cut: it would pass for the film.
    console.error(`the whole film is not cut: ${failed.map((d) => d.code).join(', ')} must be drawn first`);
    out = null;
  } else if (!sheetOnly) {
    writeFileSync(list, done.map((d) => `file '${d.file}'`).join('\n') + '\n');
    const j = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-r', String(fps), out], { encoding: 'utf8' });
    if (j.status !== 0) { console.error(`joining the shots failed: ${j.stderr}`); out = null; }
  } else if (!existsSync(out)) { console.error(`no film at ${out}: draw it first, without --sheet`); out = null; }
  if (out && (!only || kept) && !failed.length) {
    mkdirSync(join(root, 'out', 'work', 'film'), { recursive: true });
    sheet = join(root, 'out', 'work', 'film', sheetFile(look));
    const made = makeSheet(out, sheet);
    if (made.error) { console.error(`the contact sheet failed: ${made.error}`); sheet = null; } else pictures = made;
    flashes = measureFlashes(out);
    for (const f of flashes) console.log(`flash ${f.shot} frames ${f.from} to ${f.to} (${f.frames}): sheet opacity at most ${f.peakOpacity}, over one half on ${f.framesOpacityOverHalf} frames; more than half of the picture white (${WHITE} of 255 or more) on ${f.framesMoreThanHalfWhite} frames, whitest ${f.whitestShare}`);
  }
}
// Which revision each shot was drawn from: its own record says, or --kept-revision for a kept shot whose record is older than that field.
const drawnFrom = done.map((d) => {
  let own = null;
  try { own = JSON.parse(readFileSync(d.file.replace(/\.mp4$/, '.json'), 'utf8')); } catch { /* no record beside the shot */ }
  const revision = own?.revision?.hash ? own.revision : (d.keptFrom && keptRevision ? { hash: keptRevision, said: 'stated on the command line (--kept-revision): the shot was drawn before its record carried the revision' } : { hash: null, said: own?.revision?.said ?? 'unknown' });
  return { shot: d.code, drawn: d.keptFrom ? 'before' : 'now', at: own?.at ?? d.keptFrom ?? null, revision: revision.hash, ...(revision.builtAt ? { builtAt: revision.builtAt } : {}), revisionSaid: revision.said, ...(revision.changedSince ? { changedSince: true } : {}), interfaceFrames: own?.interfaceFrames ?? null, interface: own?.interface ?? null, held: heldOf(own), heldFrames: own?.heldFrames ?? null };
});
// The held frames of the film: a film with a stepped shot in it says so in its record and in its closing line.
const heldSaid = heldLine(drawnFrom);
const record = { at: new Date().toISOString(), tier, format, ...(look ? { look } : {}), fps, frames, shots: done.map((d) => d.code), ...(kept ? { drawnNow: done.filter((d) => !d.keptFrom).map((d) => d.code), kept: done.filter((d) => d.keptFrom).map((d) => ({ shot: d.code, drawnAt: d.keptFrom })), since } : {}), drawnFrom, held: drawnFrom.reduce((n, d) => n + (d.held ?? 0), 0), heldSaid, failed: failed.map((d) => d.code), out, sheet, pictures, flashes, seconds: (Date.now() - began) / 1000, sound: 'none', ...(sheetOnly ? { sheetOnly: true } : {}) };
writeFileSync(join(dir, 'whole-film.json'), JSON.stringify(record, null, 2) + '\n');
console.log(`film:check: ${kept ? `${done.filter((d) => !d.keptFrom).length} shots drawn, ${done.filter((d) => d.keptFrom).length} kept` : `${done.length} shots drawn`}${failed.length ? `, ${failed.length} failed (${failed.map((d) => d.code).join(', ')})` : ''}, ${heldSaid}, no sound, in ${record.seconds.toFixed(0)} s${out ? `: ${out}` : ''}${sheet ? `; sheet ${sheet}` : ''}`);
process.exit(failed.length ? 1 : 0);
