#!/usr/bin/env node
// Stop condition 1: the approved pictures exist and are unchanged.
// --write makes the manifest (only when the approved set is first pinned).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'references', 'approved');
const manifest = join(dir, 'MANIFEST.sha256');
const BLOCK = 'BLOCKED: the reference images are not approved.';

function walk(d) {
  return readdirSync(d).sort().flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : /\.(jpe?g|png|webp)$/i.test(n) ? [p] : [];
  });
}
const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');

if (process.argv.includes('--write')) {
  if (existsSync(manifest)) { console.error('The manifest already exists. Approved pictures are never re-pinned.'); process.exit(1); }
  const lines = walk(dir).map((p) => `${sha(p)}  ${relative(dir, p)}`);
  writeFileSync(manifest, lines.join('\n') + '\n');
  console.log(`pinned ${lines.length} pictures`);
  process.exit(0);
}

const problems = [];
if (!existsSync(manifest)) problems.push('MANIFEST.sha256 is missing');
else {
  const listed = new Map(readFileSync(manifest, 'utf8').trim().split('\n').map((l) => { const [h, ...r] = l.split('  '); return [r.join('  '), h]; }));
  for (const [rel, h] of listed) {
    const p = join(dir, rel);
    if (!existsSync(p)) problems.push(`missing: ${rel}`);
    else if (sha(p) !== h) problems.push(`changed: ${rel}`);
  }
  for (const p of walk(dir)) if (!listed.has(relative(dir, p))) problems.push(`not in the manifest: ${relative(dir, p)}`);
  const cfg = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
  for (const [k, v] of Object.entries(cfg.keys)) {
    if (!existsSync(join(root, v.file))) problems.push(`key ${k}: file missing (${v.file})`);
    else if (!listed.has(relative(dir, join(root, v.file)))) problems.push(`key ${k}: not pinned`);
  }
  if (!problems.length) console.log(`approved pictures: ${listed.size} pinned, ${Object.keys(cfg.keys).length} keys, all present and unchanged`);
}
if (problems.length) { for (const p of problems) console.error(p); console.error(BLOCK); process.exit(1); }
