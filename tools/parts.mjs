#!/usr/bin/env node
// npm run parts. The parts check (kit/03-METHOD.md; kit/05-ARCHITECTURE.md, Placeholders).
// Reads parts/PARTS.json and says whether the register is complete and true:
//   every row of the kit's table is a group, every part has a unit, a state, files that exist and a hash;
//   a stand-in is flagged by its own files and its hash is the hash of those files today;
//   a built or fallback part is flagged nowhere and its files are not what they were as a stand-in;
//   nothing that was ever committed to the register has been removed.
// It is green only when every part has at least a stand-in. Whether a picture still holds a stand-in is
// said by the picture itself: npm run still prints the stand-ins a frame holds.
//
//   npm run parts                    the check
//   npm run parts -- --write         write the hash of every stand-in's files into the register, then check
//   npm run parts -- --units look    also fail if a part of that unit is still a stand-in (or --units all)
//   npm run parts -- --list          print every part with its state
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { checkRegister, flagsIn, hashFiles, kitRows } from './lib/parts.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const REGISTER = 'parts/PARTS.json';
const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const valueOf = (flag) => (args.indexOf(flag) >= 0 ? args[args.indexOf(flag) + 1] : undefined);

const read = (f) => readFileSync(join(root, f), 'utf8');
const exists = (f) => existsSync(join(root, f)) && statSync(join(root, f)).isFile();
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });

if (!exists(REGISTER)) {
  console.error(`parts: ${REGISTER} does not exist`);
  process.exit(1);
}
const register = JSON.parse(read(REGISTER));

if (has('--write')) {
  let wrote = 0;
  for (const p of register.parts) {
    if (p.state !== 'stand-in') continue;
    const next = p.files.length && p.files.every(exists) ? hashFiles(p.files, read) : null;
    if (p.standInHash !== next) { p.standInHash = next; wrote += 1; }
  }
  writeFileSync(join(root, REGISTER), `${JSON.stringify(register, null, 1)}\n`);
  console.log(`parts: wrote ${wrote} stand-in hash${wrote === 1 ? '' : 'es'}`);
}

// Every source file that could flag a stand-in.
const SOURCE = /\.(ts|tsx|js|mjs|css|html|glsl|py)$/;
const flagged = new Map();
let files = [];
try {
  files = git('ls-files', '-co', '--exclude-standard', '-z', '--', 'src', 'pipeline', 'public', 'index.html').split('\0').filter(Boolean);
} catch {
  console.error('parts: git could not list the source files');
  process.exit(1);
}
for (const f of files) {
  if (!SOURCE.test(f) || !exists(f)) continue;
  const found = flagsIn(read(f));
  if (found.ids.length || found.unreadable) flagged.set(f, found);
}

// Every register committed before, oldest first, so nothing can be dropped unseen.
const earlier = [];
try {
  for (const hash of git('log', '--format=%H', '--', REGISTER).split('\n').filter(Boolean).reverse()) {
    try { earlier.push(JSON.parse(git('show', `${hash}:${REGISTER}`))); } catch { /* a commit that deleted or broke the file holds no parts */ }
  }
} catch { /* no history yet */ }

const config = JSON.parse(read('config/showcase.json'));
const unitsBuilt = (valueOf('--units') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const result = checkRegister(register, {
  exists,
  read,
  flagged,
  rows: kitRows(read('kit/03-METHOD.md')),
  units: config.units.map((u) => u.id),
  earlier,
  unitsBuilt,
});

if (has('--list')) {
  for (const g of register.groups) {
    console.log(`${g.name} (unit ${g.unit})`);
    for (const p of register.parts.filter((x) => x.group === g.id)) {
      console.log(`  ${p.state.padEnd(8)} ${p.id.padEnd(28)} ${p.files.length ? p.files.join(', ') : 'no stand-in yet'}`);
    }
  }
}
const c = result.counts;
const summary = `${c.parts} parts in ${c.groups} groups: ${c['stand-in']} stand-in (${c.missing} of them with no stand-in yet), ${c.built} built, ${c.fallback} fallback`;
for (const p of result.problems) console.error(`problem  ${p}`);
for (const m of result.missing) console.error(`no stand-in yet  ${m}`);
if (result.problems.length || result.missing.length) {
  console.error(`parts: NOT GREEN. ${summary}; ${result.problems.length} problem${result.problems.length === 1 ? '' : 's'}`);
  process.exit(1);
}
console.log(`parts: green. ${summary}${unitsBuilt.length ? `; no stand-in left in: ${unitsBuilt.join(', ')}` : ''}`);
