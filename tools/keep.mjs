#!/usr/bin/env node
// npm run keep -- --in out/work/stills/x.png --what "Plain description" [--long 1600] [--png]
// Copies a still into out/status/ under the house file name, "<Project> - Screenshot NN - <description> - <WxH>",
// scaled so its long edge is at most limits.statusPictureLongEdge, and moves export.nextScreenshot on by one.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const input = arg('in', null);
const what = arg('what', null);
if (!input || !what) { console.error('keep: --in <file> and --what "<plain description>" are needed'); process.exit(1); }
if (!existsSync(input)) { console.error(`keep: ${input} is missing`); process.exit(1); }
if (/[\u2014!]/.test(what) || /[\\/:*?"<>|]/.test(what)) { console.error('keep: the description cannot hold a long dash, an exclamation point or a path character'); process.exit(1); }

const cfgPath = join(root, 'config', 'showcase.json');
const cfgText = readFileSync(cfgPath, 'utf8');
const cfg = JSON.parse(cfgText);
const long = Number(arg('long', String(cfg.limits.statusPictureLongEdge)));
const asPng = process.argv.includes('--png');
const n = cfg.export.nextScreenshot;

const probe = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', input], { encoding: 'utf8' }).trim();
const [w0, h0] = probe.split(',').map(Number);
const k = Math.min(1, long / Math.max(w0, h0));
const even = (v) => Math.max(2, Math.round((v * k) / 2) * 2);
const w = k < 1 ? even(w0) : w0;
const h = k < 1 ? even(h0) : h0;

const dir = join(root, 'out', 'status');
mkdirSync(dir, { recursive: true });
const name = `${cfg.name} - Screenshot ${String(n).padStart(2, '0')} - ${what} - ${w}x${h}.${asPng ? 'png' : 'jpg'}`;
const out = join(dir, name);
if (existsSync(out)) { console.error(`keep: ${name} exists already`); process.exit(1); }
const args = ['-v', 'error', '-y', '-i', input, '-vf', `scale=${w}:${h}:flags=lanczos`, '-frames:v', '1'];
if (!asPng) args.push('-q:v', '2', '-pix_fmt', 'yuvj444p');
execFileSync('ffmpeg', [...args, out]);

const next = cfgText.replace(/("nextScreenshot":\s*)\d+/, `$1${n + 1}`);
if (next === cfgText) { console.error('keep: could not move export.nextScreenshot on'); process.exit(1); }
writeFileSync(cfgPath, next);
console.log(out);
