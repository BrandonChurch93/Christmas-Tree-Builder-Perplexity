#!/usr/bin/env node
// npm run status. Gathers what a status needs and prints its skeleton in the form of kit/shared/status.md
// (kit/05-ARCHITECTURE.md, Status pictures): the newest pictures of out/status/ (as many as `limits.statusPictures`
// allows, each checked against `limits.statusPictureLongEdge`), the newest finished preview, the live address and the
// phase table from kit/PROGRESS.md, and the clock's lines as the last tick left them.
// It reads only. It never draws, never waits for a render, never ticks the clock, and writes only under out/work/.
// The words of the status (what landed, open items, a decision needed) are the lead's to write: they stay as blanks.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { root } from './lib/load-ts.mjs';

const cfg = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const [least, most] = cfg.limits.statusPictures;
const longEdge = cfg.limits.statusPictureLongEdge;
const PICTURE = /\.(jpe?g|png|webp)$/i;
const VIDEO = /\.(mp4|mov|webm)$/i;

/** The pictures of out/status/, newest first: by the number in the name ("Screenshot 38"), then by the file's time. */
function pictures() {
  const dir = join(root, 'out', 'status');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((n) => PICTURE.test(n))
    .map((name) => {
      const number = Number(name.match(/Screenshot (\d+)/i)?.[1] ?? NaN);
      const size = name.match(/(\d+)x(\d+)\.[a-z]+$/i);
      const edge = size ? Math.max(Number(size[1]), Number(size[2])) : null;
      return { name, file: join(dir, name), number, time: statSync(join(dir, name)).mtimeMs, edge };
    })
    .sort((a, b) => (Number.isNaN(a.number) || Number.isNaN(b.number) || a.number === b.number ? b.time - a.time : b.number - a.number));
}

/** Every finished preview under out/ (a film file with "Preview" in its name, outside out/work/), newest first. */
function previews() {
  const found = [];
  const walk = (dir, depth) => {
    if (depth > 4 || !existsSync(dir)) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const file = join(dir, e.name);
      if (e.isDirectory()) { if (!(depth === 0 && e.name === 'work')) walk(file, depth + 1); }
      else if (VIDEO.test(e.name) && /preview/i.test(e.name)) found.push({ name: e.name, file, time: statSync(file).mtimeMs, bytes: statSync(file).size });
    }
  };
  walk(join(root, 'out'), 0);
  return found.sort((a, b) => b.time - a.time);
}

/** A section of kit/PROGRESS.md by its heading, without the heading. */
function section(text, heading) {
  const lines = text.split('\n');
  const from = lines.findIndex((l) => l.trim() === `## ${heading}`);
  if (from < 0) return null;
  let to = lines.findIndex((l, i) => i > from && l.startsWith('## '));
  if (to < 0) to = lines.length;
  return lines.slice(from + 1, to).join('\n').trim();
}

const progressFile = join(root, 'kit', 'PROGRESS.md');
const progress = existsSync(progressFile) ? readFileSync(progressFile, 'utf8') : '';
const bullet = (label) => progress.split('\n').find((l) => l.startsWith(`- ${label}:`))?.slice(label.length + 3).trim() ?? null;
const live = bullet('Live address');
const liveUrl = live?.match(/https?:\/\/\S+/)?.[0] ?? null;
const phaseLine = bullet('Phase');
const phases = (section(progress, 'Phases') ?? '').split('\n').filter((l) => l.startsWith('|'));
const rows = phases.slice(2).map((l) => l.split('|').slice(1, -1).map((c) => c.trim())).filter((c) => c.length >= 4).map(([phase, summary, receives, status]) => ({ phase, summary, receives, status }));
const clock = (section(progress, 'Clock') ?? '').match(/```\n([\s\S]*?)\n```/)?.[1] ?? null;
const clockFile = join(root, 'kit', 'CLOCK.json');
const clockJson = existsSync(clockFile) ? JSON.parse(readFileSync(clockFile, 'utf8')) : null;

const all = pictures();
const chosen = all.slice(0, most);
const tooLarge = chosen.filter((p) => p.edge !== null && p.edge > longEdge);
const unknownSize = chosen.filter((p) => p.edge === null);
const preview = previews()[0] ?? null;
const current = rows.find((r) => /in progress/i.test(r.status)) ?? null;
const done = rows.filter((r) => /^done/i.test(r.status));
const remaining = rows.filter((r) => r !== current && !/^done/i.test(r.status));

const now = new Date();
const mt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Boise', hour: 'numeric', minute: '2-digit' }).format(now);
const lastStatus = clockJson?.lastStatusAt ? new Date(clockJson.lastStatusAt) : null;
const gap = lastStatus ? (now - lastStatus) / 60000 : null;

const problems = [];
if (chosen.length < least) problems.push(`out/status/ holds ${chosen.length} picture${chosen.length === 1 ? '' : 's'}; a status carries ${least} to ${most}`);
for (const p of tooLarge) problems.push(`"${p.name}" has a longest edge of ${p.edge} px; the limit is ${longEdge}`);
for (const p of unknownSize) problems.push(`"${p.name}" does not say its size in its name, so its longest edge is not checked`);
if (!preview) problems.push('no finished preview is under out/ yet (a film file with Preview in its name, outside out/work/)');
if (!liveUrl) problems.push('kit/PROGRESS.md has no "Live address" line with an address');
if (!rows.length) problems.push('kit/PROGRESS.md has no phase table under "Phases"');
if (!clock) problems.push('kit/PROGRESS.md has no clock lines under "Clock"; run `npm run clock`');
if (gap !== null && gap > cfg.limits.statusMaxGapMinutes) problems.push(`the last status was ${gap.toFixed(0)} minutes ago; the longest gap is ${cfg.limits.statusMaxGapMinutes}`);
if (gap !== null && gap < cfg.limits.statusMinGapMinutes) problems.push(`the last status was ${gap.toFixed(0)} minutes ago; the shortest gap is ${cfg.limits.statusMinGapMinutes}`);

const attached = [...chosen.map((p) => p.name), ...(preview ? [preview.name] : [])];
const text = [
  'Decision needed: <plain question or choice needed from Brandon, or "None">',
  '',
  `Status (${mt} MT): Phase ${current ? current.phase : '<X>'} ${current ? 'in progress' : '<complete or in progress>'}${current ? ` (${current.summary.split(':')[0]})` : ''}`,
  'What landed: <1 to 2 lines of MEASURED work completed since the last status>',
  `Attached: ${attached.length ? attached.join('; ') : '<nothing found>'}`,
  '',
  'Phases remaining:',
  ...remaining.map((r) => `- Phase ${r.phase} (${r.summary.split(':')[0]}): ${r.summary.split(':').slice(1).join(':').trim() || r.summary} | You receive: ${r.receives}`),
  '',
  'Open items: <short list with scores or blockers, or "None">',
  'Renders / ElevenLabs credits used: <MEASURED counts, or "0 credits (no budget set)">',
  `Links (optional): ${liveUrl ?? '<live address>'}`,
  '',
  'The clock, as its last tick left it:',
  clock ?? '<no clock lines found>',
].join('\n');

const outDir = join(root, 'out', 'work', 'status');
mkdirSync(outDir, { recursive: true });
const record = {
  at: now.toISOString(),
  pictures: chosen.map((p) => ({ file: relative(root, p.file), longEdge: p.edge })),
  picturesInAll: all.length,
  preview: preview ? { file: relative(root, preview.file), bytes: preview.bytes } : null,
  live: liveUrl,
  phase: phaseLine,
  phases: rows,
  done: done.map((r) => r.phase),
  clock,
  lastStatusAt: clockJson?.lastStatusAt ?? null,
  minutesSinceLastStatus: gap === null ? null : Math.round(gap),
  problems,
};
writeFileSync(join(outDir, 'status.json'), JSON.stringify(record, null, 2) + '\n');
writeFileSync(join(outDir, 'status.txt'), text + '\n');

console.log(text);
console.log('');
console.log('Files to attach:');
for (const p of chosen) console.log(`  ${relative(root, p.file)}${p.edge ? ` (longest edge ${p.edge} px)` : ''}`);
console.log(`  ${preview ? relative(root, preview.file) : 'no finished preview yet'}`);
console.log('');
for (const p of problems) console.log(`note  ${p}`);
console.log(`status: skeleton written to ${relative(root, join(outDir, 'status.txt'))} and status.json; ${chosen.length} of ${all.length} pictures, ${preview ? 'a preview' : 'no preview'}, ${problems.length} note${problems.length === 1 ? '' : 's'}. Nothing was drawn.`);
