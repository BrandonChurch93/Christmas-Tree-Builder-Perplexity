#!/usr/bin/env node
// npm run film:check -- [--tier look] [--format preview] [--only S03,S04]
// The whole film drawn once as a check, not as a preview: one shot for each hold of the browser lock, so another
// browser job gets its turn between two shots. Each shot is drawn by tools/animatic.mjs to out/work/animatic/; the
// shots are then joined, with no sound, and one frame for each second of the film goes on a contact sheet at
// out/work/film/whole-film-sheet.jpg. A shot that fails is named and the rest is still drawn.
// Run `npm run build` first, or set CTB_DIST to a copy of dist/ so that a later build does not change the film half way.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { withModules, root } from './lib/load-ts.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const tier = arg('tier', 'look');
const format = arg('format', 'preview');
const only = arg('only', null)?.split(',') ?? null;
const LOCK = '/tmp/ctb-browser.lock';

const cfg = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const { shots, fps, frames } = await withModules(async (load) => {
  const { loadConfig } = await load('/src/core/config.ts');
  const { buildTimeline } = await load('/src/film/timeline.ts');
  const tl = buildTimeline(JSON.parse(readFileSync(join(root, cfg.film.shotsFile), 'utf8')), loadConfig());
  return { shots: tl.shots.map((s) => ({ code: s.code, from: s.startFrame, to: s.endFrame - 1 })), fps: tl.grid.fps, frames: tl.frames ?? tl.shots[tl.shots.length - 1].endFrame };
});

const pad = (n) => String(n).padStart(4, '0');
const dir = join(root, 'out', 'work', 'animatic');
const began = Date.now();
const done = [];
const failed = [];
for (const s of shots) {
  if (only && !only.includes(s.code)) continue;
  const t0 = Date.now();
  // One hold of the lock for one shot.
  const r = spawnSync('flock', ['-w', '1500', LOCK, 'node', join(root, 'tools', 'animatic.mjs'), '--from', String(s.from), '--to', String(s.to), '--tier', tier, '--format', format], { cwd: root, encoding: 'utf8' });
  const file = join(dir, `animatic-${pad(s.from)}-${pad(s.to)}.mp4`);
  const ok = r.status === 0 && existsSync(file);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${s.code} frames ${s.from} to ${s.to} in ${((Date.now() - t0) / 1000).toFixed(0)} s${ok ? '' : `: ${(r.stderr || r.stdout || '').trim().split('\n').slice(-2).join(' | ')}`}`);
  (ok ? done : failed).push({ ...s, file });
}

let out = null;
let sheet = null;
if (done.length) {
  const list = join(dir, 'whole-film.txt');
  writeFileSync(list, done.map((d) => `file '${d.file}'`).join('\n') + '\n');
  out = join(dir, only ? `whole-film-${only.join('-')}.mp4` : 'whole-film.mp4');
  const j = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-r', String(fps), out], { encoding: 'utf8' });
  if (j.status !== 0) { console.error(`joining the shots failed: ${j.stderr}`); out = null; }
  if (out && !only && !failed.length) {
    // One picture for each second of the film, in rows of ten, each with the number of its film frame.
    mkdirSync(join(root, 'out', 'work', 'film'), { recursive: true });
    sheet = join(root, 'out', 'work', 'film', 'whole-film-sheet.jpg');
    const rows = Math.ceil(Math.ceil(frames / fps) / 10);
    const vf = `select='not(mod(n\\,${fps}))',scale=384:216,drawtext=text='%{eif\\:n*${fps}\\:d}':x=6:y=6:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.6,tile=10x${rows}`;
    let k = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', vf, '-frames:v', '1', '-q:v', '3', sheet], { encoding: 'utf8' });
    if (k.status !== 0) {
      // Without a typeface for the numbers the sheet is made bare; the frame of a picture is its place times the rate.
      k = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', `select='not(mod(n\\,${fps}))',scale=384:216,tile=10x${rows}`, '-frames:v', '1', '-q:v', '3', sheet], { encoding: 'utf8' });
      if (k.status !== 0) { console.error(`the contact sheet failed: ${k.stderr}`); sheet = null; }
    }
  }
}
const record = { at: new Date().toISOString(), tier, format, fps, frames, shots: done.map((d) => d.code), failed: failed.map((d) => d.code), out, sheet, seconds: (Date.now() - began) / 1000, sound: 'none' };
writeFileSync(join(dir, 'whole-film.json'), JSON.stringify(record, null, 2) + '\n');
console.log(`film:check: ${done.length} shots drawn${failed.length ? `, ${failed.length} failed (${failed.map((d) => d.code).join(', ')})` : ''}, no sound, in ${record.seconds.toFixed(0)} s${out ? `: ${out}` : ''}${sheet ? `; sheet ${sheet}` : ''}`);
process.exit(failed.length ? 1 : 0);
