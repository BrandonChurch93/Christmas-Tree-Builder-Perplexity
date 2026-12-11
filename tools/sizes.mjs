#!/usr/bin/env node
// No committed file over repo.maxFileMb. Checks tracked and staged files.
import { execSync } from 'node:child_process';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const cap = cfg.repo.maxFileMb * 1024 * 1024;
const list = (cmd) => execSync(cmd, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter(Boolean);
const files = [...new Set([...list('git ls-files -z'), ...list('git diff --cached --name-only -z'), ...list('git ls-files -z --others --exclude-standard')])];
let total = 0, worst = ['', 0];
const over = [];
for (const f of files) {
  const p = join(root, f);
  if (!existsSync(p)) continue;
  const s = statSync(p).size; total += s;
  if (s > worst[1]) worst = [f, s];
  if (s > cap) over.push(`${f}: ${(s / 1048576).toFixed(1)} MB`);
}
console.log(`${files.length} files, ${(total / 1048576).toFixed(1)} MB in all; largest ${worst[0]} at ${(worst[1] / 1048576).toFixed(1)} MB; cap ${cfg.repo.maxFileMb} MB`);
if (over.length) { console.error('over the cap:\n' + over.join('\n')); process.exit(1); }
