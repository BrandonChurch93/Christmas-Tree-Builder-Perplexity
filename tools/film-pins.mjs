#!/usr/bin/env node
// npm run film:pins [-- --write] [--only 1943,1980] [--keep]
// The pins of the film: cut/pins.json holds, for a frame of the film, the picture's hash at one tier and with one set
// of look switches, and the head it was taken at. A hash is a pin only when that file holds it.
//
// Without --write every pin is retaken and compared: the tool says each one, and exits 1 when a picture differs from
// its pin or could not be taken. With --write the retaken hash and the head of the build drawn are written to the
// file (for --only frames, those rows alone); a row with an empty hash is a pin still to be taken.
//
// Each pin is one sitting of the browser by itself: `tools/still.mjs --scene blockout --frame N`, as a still of the
// film is always taken, under the machine's browser lock, which is let go between pins so that other jobs get their
// turn. CTB_BROWSER_LOCK names the lock file (/tmp/ctb-browser.lock when not set; set to nothing, no lock is taken),
// CTB_BROWSER_LOCK_WAIT the seconds to wait for it (1500). CTB_DIST and CTB_DIST_REVISION name a copy of the built
// site and the head it was built from, as for every drawing tool. The pictures go to out/work/pins/ and are removed
// when they agree, unless --keep.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { distRevision, root } from './lib/browser.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const write = process.argv.includes('--write');
const keep = process.argv.includes('--keep');
const only = arg('only', null)?.split(',').map(Number) ?? null;
const file = join(root, 'cut', 'pins.json');
const lock = process.env.CTB_BROWSER_LOCK ?? '/tmp/ctb-browser.lock';
const wait = process.env.CTB_BROWSER_LOCK_WAIT ?? '1500';
const outDir = join(root, 'out', 'work', 'pins');

const pins = JSON.parse(readFileSync(file, 'utf8'));
const problems = [];
for (const p of pins.pins) {
  if (!(Number.isInteger(p.frame) && p.frame >= 0)) problems.push(`a pin's frame is not a whole number: ${JSON.stringify(p)}`);
  if (typeof p.look !== 'string' || typeof p.tier !== 'string' || typeof p.hash !== 'string' || typeof p.head !== 'string') problems.push(`frame ${p.frame}: look, tier, hash and head are text`);
}
const key = (p) => `${p.frame}|${p.look}|${p.tier}`;
if (new Set(pins.pins.map(key)).size !== pins.pins.length) problems.push('a frame is pinned twice with the same look and tier');
if (problems.length) {
  for (const line of problems) console.error(`film:pins: ${line}`);
  process.exit(1);
}

/** One pin retaken: the picture's hash, or the reason it could not be taken. */
function take(p) {
  const name = `pin-f${p.frame}${p.look ? '-' + p.look.replace(/[^a-z0-9]+/gi, '-') : ''}-${p.tier}.png`;
  const out = join(outDir, name);
  const still = [process.execPath, join(root, 'tools', 'still.mjs'), '--scene', 'blockout', '--frame', String(p.frame), '--tier', p.tier, '--out', out, ...(p.look ? ['--look', p.look] : [])];
  const command = lock ? ['flock', '-o', '-w', wait, lock, ...still] : still;
  const run = spawnSync(command[0], command.slice(1), { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (run.status !== 0) return { out, error: `the still ended with ${run.status ?? run.signal}${lock && run.status === 1 && !run.stdout ? ' (the lock was not had in time, or the still failed)' : ''}: ${(run.stderr || '').trim().split('\n').slice(-2).join(' ')}` };
  try {
    const said = JSON.parse(run.stdout.slice(run.stdout.indexOf('{')));
    if (said.errors?.length) return { out, error: `the page said: ${said.errors.join('; ')}` };
    if (typeof said.hash !== 'string') return { out, error: 'the still gave no hash' };
    return { out, hash: said.hash };
  } catch (e) {
    return { out, error: `the still's record could not be read: ${e.message}` };
  }
}

mkdirSync(outDir, { recursive: true });
const built = distRevision();
const head = built.hash ?? '';
let differ = 0;
let failed = 0;
let taken = 0;
let same = 0;
for (const p of pins.pins) {
  if (only && !only.includes(p.frame)) continue;
  const got = take(p);
  const what = `frame ${p.frame}${p.look ? ', look ' + p.look : ''}, ${p.tier}`;
  if (got.error) {
    failed += 1;
    console.log(`FAIL  ${what}: ${got.error}`);
    continue;
  }
  taken += 1;
  if (write) {
    const before = p.hash;
    p.hash = got.hash;
    p.head = head;
    console.log(`PIN   ${what}: ${got.hash}${before && before !== got.hash ? ` (was ${before})` : before ? ' (as it was)' : ''}`);
    if (!keep) rmSync(got.out, { force: true });
  } else if (p.hash === '') {
    failed += 1;
    console.log(`FAIL  ${what}: not pinned yet (the picture is ${got.hash}); run with --write`);
  } else if (got.hash === p.hash) {
    same += 1;
    console.log(`SAME  ${what}: ${got.hash} (pinned at ${p.head || 'an unknown head'})`);
    if (!keep) rmSync(got.out, { force: true });
  } else {
    differ += 1;
    console.log(`DIFF  ${what}: the picture is ${got.hash}, the pin is ${p.hash} (pinned at ${p.head || 'an unknown head'}); kept at ${got.out}`);
  }
}
if (write) {
  if (failed === 0 && head === '') {
    console.error('film:pins: the head of the build drawn is unknown (CTB_DIST without CTB_DIST_REVISION); nothing written');
    process.exit(1);
  }
  if (failed === 0) writeFileSync(file, JSON.stringify(pins, null, 1) + '\n');
  console.log(failed === 0 ? `film:pins: ${taken} pins written at ${head}${built.changedSince ? ' (files the build reads have changed since that commit)' : ''}` : `film:pins: ${failed} could not be taken; nothing written`);
  process.exit(failed === 0 ? 0 : 1);
}
console.log(`film:pins: ${same} the same, ${differ} different, ${failed} not taken; the build drawn is ${head || 'of an unknown head'}`);
process.exit(differ === 0 && failed === 0 ? 0 : 1);
