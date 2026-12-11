#!/usr/bin/env node
// npm run budget [-- --formats preview,hd,uhd --cap 150] [--from-log out/work/phase0-run.log]
// Seconds per frame at each tier and format on this machine, on the heavy test scene, and what a whole film would take.
// Writes out/work/budget.json and out/work/budget.md after every format, so a stopped run keeps what it measured.
// A final-tier frame is drawn for real when it is predicted to take under --cap seconds; past that it is worked out
// from the measured cost per sample and marked as worked out.
// --from-log rebuilds the two files from the lines an earlier run printed, without measuring again.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import os from 'node:os';
import { openCapture, root } from './lib/browser.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const cfg = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const formats = arg('formats', 'preview,hd,uhd,square,tall').split(',');
const capSeconds = Number(arg('cap', '150'));
const tiers = cfg.tiers;
const frames = cfg.film.frames;
const rows = [];
let graphics = 'unknown';
let counts = null;
let smoothNote = '';

function write(done) {
  const hours = (s) => (s * frames) / 3600;
  const fmtH = (h) => (h < 1 ? `${Math.round(h * 60)} min` : `${h.toFixed(1)} h`);
  const at = new Date().toLocaleString('en-US', { timeZone: 'America/Boise', dateStyle: 'medium', timeStyle: 'short' }) + ' MT';
  const md = [
    `Render budget, measured ${at} on this workspace (${os.cpus().length} CPUs, ${(os.totalmem() / 2 ** 30).toFixed(1)} GB, graphics: ${graphics}).`,
    `Test scene: ${counts ? counts.triangles.toLocaleString('en-US') : '?'} triangles, ${counts ? counts.bulbs : '?'} bulbs, ${counts ? counts.ornaments : '?'} mirror ornaments, one shadowed light, post on. Film: ${frames} frames.`,
    '',
    `| Format | Size | Look (1 sample${smoothNote}) | Preview (${tiers.preview.samples}) | Final (${tiers.final.samples}) | Each extra sample | Whole film: look | preview | final |`,
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows.map((r) => `| ${r.format} | ${r.width}x${r.height} | ${r.lookS.toFixed(2)} s | ${r.previewS.toFixed(2)} s | ${r.finalS.toFixed(1)} s${r.finalMeasured ? '' : ' (worked out)'} | ${r.perSampleS.toFixed(2)} s | ${fmtH(hours(r.lookS))} | ${fmtH(hours(r.previewS))} | ${fmtH(hours(r.finalS))} |`),
    '',
    'Seconds are per frame. "Worked out" means the cost per sample was measured and multiplied, not drawn in full.' + (done ? '' : ' This run was stopped before every format was measured.'),
  ].join('\n');
  mkdirSync(join(root, 'out', 'work'), { recursive: true });
  writeFileSync(join(root, 'out', 'work', 'budget.json'), JSON.stringify({ at, graphics, counts, frames, tiers, complete: done, rows }, null, 1));
  writeFileSync(join(root, 'out', 'work', 'budget.md'), md + '\n');
  return md;
}

const fromLog = arg('from-log', null);
if (fromLog) {
  // Lines such as: "hd 1920x1080: look 20.10 s, preview 14.20 s, final 110.0 s (measured), 3.40 s a sample; took 200 s"
  const caps = existsSync(join(root, 'out', 'work', 'caps.json')) ? JSON.parse(readFileSync(join(root, 'out', 'work', 'caps.json'), 'utf8')) : null;
  graphics = caps?.graphics ?? 'unknown';
  counts = caps?.counts ?? null;
  smoothNote = arg('look-note', '');
  const re = /^(\w+) (\d+)x(\d+): look ([\d.]+) s, preview ([\d.]+) s, final ([\d.]+) s \((measured|worked out)\), ([\d.]+) s a sample/;
  for (const line of readFileSync(fromLog, 'utf8').split('\n')) {
    const m = re.exec(line);
    if (m) rows.push({ format: m[1], width: +m[2], height: +m[3], lookS: +m[4], previewS: +m[5], finalS: +m[6], finalMeasured: m[7] === 'measured', perSampleS: +m[8] });
  }
  if (!rows.length) { console.error(`budget: no budget lines in ${fromLog}`); process.exit(1); }
  console.log(write(formats.every((f) => rows.some((r) => r.format === f))));
  process.exit(0);
}

for (const format of formats) {
  const t0 = Date.now();
  const cap = await openCapture({ query: `scene=test&format=${format}` });
  try {
    const info = await cap.page.evaluate(() => window.__CTB.info());
    graphics = info.graphics;
    smoothNote = info.smoothOne ? ', 4x smoothed' : ', unsmoothed';
    counts = info.counts;
    const frame = (i, tier) => cap.page.evaluate(({ i, tier }) => window.__CTB.frame(i, tier), { i, tier });
    const still = (samples) => cap.page.evaluate((samples) => window.__CTB.still({ samples, time: 3 }), samples);
    await frame(100, 'look'); // warm up: shaders, buffers
    const look = await frame(101, 'look');
    const s2 = await still(2);
    const s6 = await still(6);
    const perSample = Math.max(1, (s6.ms - s2.ms) / 4);
    const fixed = Math.max(0, s2.ms - 2 * perSample);
    const preview = await frame(102, 'preview');
    const predictedFinal = fixed + tiers.final.samples * perSample;
    let final = null;
    if (predictedFinal / 1000 <= capSeconds) final = await frame(103, 'final');
    const row = {
      format, width: look.width, height: look.height,
      lookS: look.ms / 1000, previewS: preview.ms / 1000,
      finalS: (final ? final.ms : predictedFinal) / 1000, finalMeasured: !!final,
      perSampleS: perSample / 1000, fixedS: fixed / 1000,
      drawCalls: preview.drawCalls, trianglesDrawn: preview.trianglesDrawn, errors: cap.errors.length,
    };
    rows.push(row);
    console.log(`${format} ${row.width}x${row.height}: look ${row.lookS.toFixed(2)} s, preview ${row.previewS.toFixed(2)} s, final ${row.finalS.toFixed(1)} s (${row.finalMeasured ? 'measured' : 'worked out'}), ${row.perSampleS.toFixed(2)} s a sample; took ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  } finally {
    await cap.close();
  }
  write(false);
}


console.log('\n' + write(true));
