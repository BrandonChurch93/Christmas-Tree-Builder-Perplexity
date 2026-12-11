#!/usr/bin/env node
// The six font files of the interface, fetched from Fontshare and checked.
// The licence lets the app serve them from its own site and forbids passing them on through a repository
// (public/fonts/LICENCE.md), so they are not kept in the repo. This puts them in public/fonts/ for a build.
// Each file is written as Fontshare serves it: nothing subset, nothing converted, no inner name changed.
// It does nothing when all six are there and match public/fonts/fonts.lock.json.
// It exits 1 with one plain line when a file cannot be fetched or does not match.
//   node tools/fonts.mjs
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'public', 'fonts');
const lock = JSON.parse(readFileSync(join(dir, 'fonts.lock.json'), 'utf8'));
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

const missing = lock.files.filter((f) => {
  const path = join(dir, f.file);
  return !existsSync(path) || sha(readFileSync(path)) !== f.sha256;
});
if (missing.length === 0) {
  console.log(`fonts: all ${lock.files.length} are in public/fonts and match`);
  process.exit(0);
}

for (const f of missing) {
  let bytes;
  try {
    const res = await fetch(f.url, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`the server answered ${res.status}`);
    bytes = Buffer.from(await res.arrayBuffer());
  } catch (err) {
    console.error(`fonts: ${f.file} could not be fetched from ${f.url}: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
  const got = sha(bytes);
  if (got !== f.sha256) {
    console.error(`fonts: ${f.file} from ${f.url} does not match its sha256 on record (${got} for ${f.sha256}); nothing was written for it`);
    process.exit(1);
  }
  writeFileSync(join(dir, f.file), bytes);
}
console.log(`fonts: fetched ${missing.length} of ${lock.files.length} into public/fonts, each matching its sha256`);
