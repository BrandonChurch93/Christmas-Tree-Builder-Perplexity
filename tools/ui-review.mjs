#!/usr/bin/env node
// node tools/ui-review.mjs [dist] [--want release|review]
// Tells from a built site whether it is a review build: whether the two review controls (Real units, Measure this
// device) are in it and whether it reads the address word list=whole (src/app/review.ts; the lead's decisions (273)
// B.4 and (284) point 4). It reads the scripts of the build and opens no browser. One line, then exit 0; with
// --want, exit 1 when the build is not the kind wanted, so a deploy can refuse a review build:
//   node tools/ui-review.mjs dist --want release
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildKind, buildWords } from './ui-review-lib.mjs';

const args = process.argv.slice(2);
const wantAt = args.indexOf('--want');
const want = wantAt < 0 ? null : args[wantAt + 1];
const dir = resolve(args.find((a, i) => !a.startsWith('--') && (wantAt < 0 || i !== wantAt + 1)) ?? 'dist');
if (want !== null && want !== 'release' && want !== 'review') {
  console.error('ui-review: --want takes release or review');
  process.exit(2);
}
const assets = join(dir, 'assets');
if (!existsSync(join(dir, 'index.html')) || !existsSync(assets)) {
  console.error(`ui-review: no built site at ${dir} (index.html and assets/ are looked for)`);
  process.exit(2);
}
// The scripts the page loads: those index.html names, and those a script of them names in turn. A folder a build
// was written into twice may still hold the scripts of the build before; they are not read.
const all = readdirSync(assets).filter((n) => n.endsWith('.js'));
const texts = new Map();
const read = (n) => texts.get(n) ?? texts.set(n, readFileSync(join(assets, n), 'utf8')).get(n);
const html = readFileSync(join(dir, 'index.html'), 'utf8');
const loaded = new Set(all.filter((n) => html.includes(n)));
for (let grew = true; grew; ) {
  grew = false;
  for (const n of [...loaded]) for (const m of all) if (!loaded.has(m) && read(n).includes(m)) grew = loaded.add(m) && true;
}
if (!loaded.size) {
  console.error(`ui-review: index.html of ${dir} names no script of its assets/`);
  process.exit(2);
}
const kind = buildKind([...loaded].map(read).join('\n'));
console.log(`${dir}: ${buildWords(kind)} (${loaded.size} of ${all.length} scripts in assets/ are loaded by the page and were read)`);
if (kind.kind === 'mixed') process.exit(1);
if (want !== null && kind.kind !== want) {
  console.log(`ui-review: a ${want} build was wanted`);
  process.exit(1);
}
