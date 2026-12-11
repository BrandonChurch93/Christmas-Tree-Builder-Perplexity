#!/usr/bin/env node
// npm run look -- --part <name> [--round N] [--label "words"] [--frame N | --time T] [--format preview] [--tier look]
// The look log: one quick still per call, numbered and logged, counted against limits.tuningLooksPerPartPerRound.
// npm run look -- --list prints the log.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { openCapture, savePng, root } from './lib/browser.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const cfg = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const dir = join(root, 'out', 'work', 'looks');
const logFile = join(dir, 'log.jsonl');
const log = existsSync(logFile) ? readFileSync(logFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];

if (process.argv.includes('--list')) {
  for (const e of log) console.log(`${e.at}  ${e.part} r${e.round} #${e.n}  ${e.label}  ${e.file}`);
  console.log(`${log.length} looks logged`);
  process.exit(0);
}

const part = arg('part', null);
if (!part) { console.error('look: --part is needed (for example --part needles)'); process.exit(1); }
const round = Number(arg('round', '0'));
const label = arg('label', 'look');
const format = arg('format', 'preview');
const tier = arg('tier', 'look');
const frame = arg('frame', null);
const time = Number(arg('time', '0'));
const n = log.filter((e) => e.part === part && e.round === round).length + 1;
const cap = cfg.limits.tuningLooksPerPartPerRound;
if (n > cap) console.warn(`look: this is look ${n} of ${part} in round ${round}; the cap is ${cap} a round. Log why, or start the next round.`);

const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const file = join(dir, part, `r${round}-${String(n).padStart(2, '0')}-${slug}.png`);
mkdirSync(join(dir, part), { recursive: true });
// The scene is named: the Phase 0 test scene unless --scene says another.
const page = await openCapture({ query: `format=${format}&scene=${encodeURIComponent(arg('scene', 'test'))}` });
try {
  const result = await page.page.evaluate(({ tier, frame, time }) => (frame === null ? window.__CTB.still({ tier, time }) : window.__CTB.frame(Number(frame), tier)), { tier, frame, time });
  await savePng(page.page, file);
  let commit = 'unknown';
  try { commit = execSync('git rev-parse --short HEAD', { cwd: root, encoding: 'utf8' }).trim(); } catch { /* not a repo */ }
  const at = new Date().toLocaleString('en-US', { timeZone: 'America/Boise', dateStyle: 'medium', timeStyle: 'short' }) + ' MT';
  appendFileSync(logFile, JSON.stringify({ at, part, round, n, label, format, tier, frame, time, ms: Math.round(result.ms), hash: result.hash, commit, file: file.slice(root.length + 1) }) + '\n');
  console.log(`look ${n} of ${part}, round ${round}: ${file.slice(root.length + 1)} (${Math.round(result.ms)} ms)`);
} finally {
  await page.close();
}
