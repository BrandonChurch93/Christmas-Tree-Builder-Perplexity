#!/usr/bin/env node
// npm run gate -- --phase N. Runs the machine lines of a phase's gate (kit/08-BUILD-ORDER.md) and prints
// pass or fail for each. Lines that need a person's evidence are listed, never marked passed by this script.
// --lock: on a machine where browser jobs take turns, each line that opens a browser waits for the browser lock by
// itself and lets it go when it is done, so the tests and the build do not hold it. Do not run the whole gate under
// that lock as well: the line would wait for its own caller.
// --live: the lines that need the deployed address are run as machine lines (phase 2: npm run livesizes, the blockout
// from the deployed address at the five sizes), and their lines by hand go away. Without it the gate needs no network.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './lib/load-ts.mjs';

const GATES = {
  0: { machine: [['refs'], ['check:config'], ['test'], ['build']], byHand: ['a push succeeded', 'kit/shared/ copied with its commit', 'workspace, tool and Blender records logged', 'budget logged', 'deployed or reason logged'] },
  1: { machine: [['measure', '--cut'], ['check:config']], byHand: [] },
  2: { machine: [['test'], ['build'], ['determinism'], ['parts'], ['measure', '--cut']], byHand: ['the blockout plays from the deployed address at the five sizes', 'the judged list is written'] },
  3: { machine: [['measure', '--budget']], byHand: ['comparison images committed for every look key', 'Look lock written', 'reading and faults in kit/FAULTS.md'] },
  5: { machine: [['test'], ['build'], ['hostcheck'], ['determinism'], ['parts', '--units', 'all'], ['measure', '--cut']], byHand: ['the visitor pass recorded at five sizes', 'freeze logged', 'the app opens from the deployed address'] },
};

const at = process.argv.indexOf('--phase');
const phase = at >= 0 ? Number(process.argv[at + 1]) : NaN;
const gate = GATES[phase];
if (!gate) {
  console.error(`gate: say --phase N. Phases with machine lines: ${Object.keys(GATES).join(', ')}. Phases 4, 6 and 7 are met by evidence in kit/PROGRESS.md.`);
  process.exit(2);
}
// With --live: the machine line that stands for a line by hand. It takes the browser lock by itself, a size at a time.
const LIVE = { 2: { machine: ['livesizes'], byHand: 'the blockout plays from the deployed address at the five sizes' } };
const live = process.argv.includes('--live') ? LIVE[phase] : undefined;
if (process.argv.includes('--live') && !live) {
  console.error(`gate: --live adds nothing to phase ${phase}. Phases with a line from the deployed address: ${Object.keys(LIVE).join(', ')}.`);
  process.exit(2);
}
if (live) {
  gate.machine = [...gate.machine, live.machine];
  gate.byHand = gate.byHand.filter((line) => line !== live.byHand);
}
const BROWSER_LINES = ['determinism', 'hostcheck'];
const BROWSER_LOCK = '/tmp/ctb-browser.lock';
const lock = process.argv.includes('--lock');
const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts;
const results = [];
for (const [name, ...args] of gate.machine) {
  const label = ['npm run', name, ...(args.length ? ['--', ...args] : [])].join(' ');
  if (!scripts[name]) {
    results.push({ line: label, ok: false, says: 'not built yet' });
    continue;
  }
  const npmArgs = ['run', '-s', name, ...(args.length ? ['--', ...args] : [])];
  const held = lock && BROWSER_LINES.includes(name);
  const run = spawnSync(held ? 'flock' : 'npm', held ? ['-o', '-w', '1500', BROWSER_LOCK, 'npm', ...npmArgs] : npmArgs, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const lines = `${run.stdout || ''}\n${run.stderr || ''}`.replace(/\u001b\[[0-9;]*m/g, '').split('\n').map((l) => l.trim()).filter(Boolean);
  const says = name === 'test' ? lines.filter((l) => /^Tests\s/.test(l)).pop() ?? lines.pop() ?? '' : lines.pop() ?? '';
  results.push({ line: label, ok: run.status === 0, says });
}
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'}  ${r.line}: ${r.says}`);
for (const line of gate.byHand) console.log(`by hand  ${line} (evidence goes in kit/PROGRESS.md; this script does not judge it)`);
const failed = results.filter((r) => !r.ok);
mkdirSync(join(root, 'out', 'work'), { recursive: true });
writeFileSync(join(root, 'out', 'work', `gate-phase-${phase}.json`), `${JSON.stringify({ at: new Date().toISOString(), phase, green: failed.length === 0, results, byHand: gate.byHand }, null, 1)}\n`);
if (failed.length) {
  console.error(`gate phase ${phase}: ${failed.length} of ${results.length} machine lines FAILED`);
  process.exit(1);
}
console.log(`gate phase ${phase}: ${results.length} of ${results.length} machine lines green${gate.byHand.length ? `; ${gate.byHand.length} lines need evidence by hand` : ''}`);
