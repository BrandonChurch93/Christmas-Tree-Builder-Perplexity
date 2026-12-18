#!/usr/bin/env node
// tools/pc/rehearse.mjs: sets a REHEARSAL of the walk-away run up on a machine with NO CARD, and prints the one
// command. It draws no frame itself. (Film builder, Dec 17, 2026; asked by the lead in (1194) B3.)
//
// What stands in for what:
//   the PAGE  : tools/pc/rehearsal/index.html, a flat picture 960 by 540 that names its frame. It is NOT the film.
//   the CARD  : a copy of the recorder (tools/mac/render.mjs) with ONE change: a drawer in software is not refused.
//   the CHANNEL: a bare git folder on this machine, as the remote "rehearsal". Nothing goes to the real remote.
// It proves how the run BEHAVES (start, stop, kill, take up, join, proof). It proves nothing of the PICTURE.
//
//   node tools/pc/rehearse.mjs [--home <folder>]     (the folder of the rehearsal; default ~/ctb-rehearsal)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const at = process.argv.indexOf('--home');
const home = path.resolve(at > 0 && process.argv[at + 1] ? process.argv[at + 1] : path.join(os.homedir(), 'ctb-rehearsal'));
const stop = (text) => { console.error(`THE REHEARSAL IS NOT SET UP: ${text}`); process.exit(1); };

// The recorder's copy lies in the repository's folder (it must find node_modules), in out/work, which git ignores.
const work = path.join(repo, 'out', 'work', 'rehearsal');
fs.mkdirSync(path.join(work, 'site'), { recursive: true });
fs.copyFileSync(path.join(here, 'rehearsal', 'index.html'), path.join(work, 'site', 'index.html'));
const source = fs.readFileSync(path.join(repo, 'tools', 'mac', 'render.mjs'), 'utf8');
const refusal = /^([ \t]*)if \(!r\.webgl2 \|\| !r\.renderer \|\| SOFT\.test\(r\.renderer\)\) throw new Error\([^\n]*\n[ \t]*if \(!rec\.renderer\) rec\.renderer = r\.renderer;[ \t]*$/m;
if (!refusal.test(source)) stop('the recorder\'s two lines that refuse a software drawer are not found as they stood on Dec 17 (tools/mac/render.mjs, after "readRenderer"). Make the copy by hand: take the throw out and keep the line that sets rec.renderer.');
const copy = source.replace(refusal, (m, pad) => `${pad}// A REHEARSAL'S COPY: the one change is here. A drawer in software is NOT refused.\n${pad}if (!rec.renderer) rec.renderer = \`\${r.renderer || 'no webgl2'} (A REHEARSAL: software is not refused)\`;`);
fs.writeFileSync(path.join(work, 'render-rehearsal.mjs'), copy);

// The channel: a bare folder of this machine, so that no report of a rehearsal reaches the real remote.
const bare = `${home}-channel.git`;
const git = (args) => spawnSync('git', ['-c', 'gc.auto=0', ...args], { cwd: repo, encoding: 'utf8' });
if (!fs.existsSync(bare)) { const r = spawnSync('git', ['init', '-q', '--bare', bare], { encoding: 'utf8' }); if (r.status !== 0) stop(`git init --bare ${bare}: ${r.stderr}`); }
if (git(['remote', 'get-url', 'rehearsal']).status !== 0) { const r = git(['remote', 'add', 'rehearsal', bare]); if (r.status !== 0) stop(`git remote add rehearsal: ${r.stderr}`); } else git(['remote', 'set-url', 'rehearsal', bare]);

const one = `node tools/pc/walk.mjs --home "${home}" --size 540 --recorder out/work/rehearsal/render-rehearsal.mjs --dist out/work/rehearsal/site --least-gb 0.6 --pass look-broken --channel-remote rehearsal`;
console.log(`THE REHEARSAL IS SET UP (a stand-in page, a software browser, a channel on this machine: ${bare}).`);
console.log('It needs: node 20 or newer, git, ffmpeg with ffprobe, and npm ci with the browser (npx playwright install chromium).');
console.log('It proves how the run behaves. It proves nothing of the picture, of Windows or of a card.');
console.log('\nTHE ONE COMMAND of the rehearsal, in the repository\'s folder (about 5 minutes and 0.5 GB for 4,080 small frames):\n');
console.log(`  ${one}\n`);
console.log(`The state: ${path.join(home, 'STATUS.md')} (or the same command with --status). The film and its proof: ${path.join(home, '540', 'out')} and ${path.join(home, 'report', 'PROOF-540.md')}.`);
console.log('To end it: the same command with --stop. To clear it away: delete the folder, the channel folder beside it, and "git remote remove rehearsal".');
