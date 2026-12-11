#!/usr/bin/env node
// npm run budget [-- --formats preview,hd,uhd --cap 150]
// Seconds per frame at each tier and format on this machine, on the heavy test scene, and what a whole film would take.
// Writes out/work/budget.json and out/work/budget.md. A final-tier frame is drawn for real when it is predicted to take
// under --cap seconds; past that it is worked out from the measured cost per sample and marked as worked out.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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

for (const format of formats) {
  const t0 = Date.now();
  const cap = await openCapture({ query: `format=${format}` });
  try {
    const info = await cap.page.evaluate(() => window.__CTB.info());
    graphics = info.graphics;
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
}

const hours = (s) => (s * frames) / 3600;
const fmtH = (h) => (h < 1 ? `${Math.round(h * 60)} min` : `${h.toFixed(1)} h`);
const at = new Date().toLocaleString('en-US', { timeZone: 'America/Boise', dateStyle: 'medium', timeStyle: 'short' }) + ' MT';
const md = [
  `Render budget, measured ${at} on this workspace (${os.cpus().length} CPUs, ${(os.totalmem() / 2 ** 30).toFixed(1)} GB, graphics: ${graphics}).`,
  `Test scene: ${counts ? counts.triangles.toLocaleString('en-US') : '?'} triangles, ${counts ? counts.bulbs : '?'} bulbs, ${counts ? counts.ornaments : '?'} mirror ornaments, one shadowed light, post on. Film: ${frames} frames.`,
  '',
  '| Format | Size | Look (1 sample) | Preview (' + tiers.preview.samples + ') | Final (' + tiers.final.samples + ') | Whole film: look | preview | final |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...rows.map((r) => `| ${r.format} | ${r.width}x${r.height} | ${r.lookS.toFixed(2)} s | ${r.previewS.toFixed(2)} s | ${r.finalS.toFixed(1)} s${r.finalMeasured ? '' : ' (worked out)'} | ${fmtH(hours(r.lookS))} | ${fmtH(hours(r.previewS))} | ${fmtH(hours(r.finalS))} |`),
  '',
  'Seconds are per frame. "Worked out" means the cost per sample was measured and multiplied, not drawn in full.',
].join('\n');
mkdirSync(join(root, 'out', 'work'), { recursive: true });
writeFileSync(join(root, 'out', 'work', 'budget.json'), JSON.stringify({ at, graphics, counts, frames, tiers, rows }, null, 1));
writeFileSync(join(root, 'out', 'work', 'budget.md'), md + '\n');
console.log('\n' + md);
