#!/usr/bin/env node
// npm run animatic -- [--from 0] [--to 59] [--tier look] [--format preview] [--every 1] [--keep]
// The film as a silent animatic: each frame asked from the frame interface of the blockout, one by one, saved as a
// picture and joined into one file with no sound track (kit/05-ARCHITECTURE.md, Capture). Nothing here runs on a
// clock: frame N is frame N whenever it is asked, so a range drawn today joins a range drawn tomorrow.
//   --from, --to   the first and the last frame, both drawn; the whole film when neither is given
//   --every N      one frame in N, each held for N frames, for a quick look at a long range
//   --keep         keep the pictures of the frames beside the film
// Writes out/work/animatic/animatic-<from>-<to>.mp4 and a record beside it.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openCapture, savePng, root } from './lib/browser.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const { fps, frames: total } = config.film;
const from = Number(arg('from', '0'));
const to = Number(arg('to', String(total - 1)));
const every = Number(arg('every', '1'));
const tier = arg('tier', 'look');
const format = arg('format', 'preview');
const keep = process.argv.includes('--keep');
if (!(Number.isInteger(from) && Number.isInteger(to) && from >= 0 && to >= from && to < total)) {
  console.error(`animatic: --from and --to are whole frames from 0 to ${total - 1}, the first not after the last`);
  process.exit(1);
}
if (!(Number.isInteger(every) && every >= 1)) {
  console.error('animatic: --every is a whole number of frames, 1 or more');
  process.exit(1);
}
if (!config.formats[format]) {
  console.error(`animatic: no format named ${format}; the config has ${Object.keys(config.formats).join(', ')}`);
  process.exit(1);
}

const dir = join(root, 'out', 'work', 'animatic');
const name = `animatic-${String(from).padStart(4, '0')}-${String(to).padStart(4, '0')}${every > 1 ? `-every${every}` : ''}`;
const framesDir = join(dir, `${name}-frames`);
rmSync(framesDir, { recursive: true, force: true });
mkdirSync(framesDir, { recursive: true });

const began = Date.now();
const drawn = [];
const cap = await openCapture({ query: `format=${format}&scene=blockout` });
try {
  let n = 0;
  for (let f = from; f <= to; f += every) {
    const res = await cap.page.evaluate(({ f, tier }) => window.__CTB.frame(f, tier), { f, tier });
    await savePng(cap.page, join(framesDir, `${String(n).padStart(5, '0')}.png`));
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
  '-y', '-loglevel', 'error', '-framerate', `${fps}/${every}`, '-i', join(framesDir, '%05d.png'),
  '-an', '-r', String(fps), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out,
], { encoding: 'utf8' });
if (ff.status !== 0) {
  console.error(`animatic: the frames are in ${framesDir}, but joining them failed: ${ff.error?.message ?? ff.stderr}`);
  process.exit(1);
}
if (!keep) rmSync(framesDir, { recursive: true, force: true });
const record = { at: new Date().toISOString(), out, from, to, every, tier, format, fps, sound: 'none', seconds: (Date.now() - began) / 1000, frames: drawn };
writeFileSync(join(dir, `${name}.json`), `${JSON.stringify(record, null, 1)}\n`);
console.log(`animatic: ${drawn.length} frames (${from} to ${to}${every > 1 ? `, one in ${every}` : ''}) at ${config.formats[format].width} x ${config.formats[format].height}, ${tier} tier, no sound, in ${record.seconds.toFixed(0)} s: ${out}`);
