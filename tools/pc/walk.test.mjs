// THE ONE COMMAND (tools/pc/walk.mjs), tested without a card, a browser or a build.
//   node --test tools/pc/walk.test.mjs
// The stand-in: a small repository of its own in the temp folder, holding a copy of walk.mjs, a film.mjs that does
// what a plan tells it (ends with a code, leaves frames, writes its state) and a bare repository as the remote.
// What is tested is the run's own conduct: the order of the steps, what it does when a step stops, that nothing is
// started twice, the status file, and the channel. Not run on Windows (the start apart from the window is NOT RUN
// there by anyone yet).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const skip = process.platform === 'win32' ? 'not run on Windows' : false;

const FILM = `import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const ctl = CTL; const argv = process.argv.slice(2); const step = argv[0];
const word = (n, f) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : f; };
const home = word('home'); const size = word('size', '2160'); const W = path.join(home, size);
fs.appendFileSync(path.join(ctl, 'steps.txt'), argv.join(' ') + '\\n');
const planFile = path.join(ctl, 'plan.json'); const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
const list = plan[step] || []; const now = (list.length > 1 ? list.shift() : list[0]) || {};
fs.writeFileSync(planFile, JSON.stringify(plan));
fs.mkdirSync(path.join(W, 'frames'), { recursive: true }); fs.mkdirSync(path.join(home, 'report'), { recursive: true });
if (now.frames) for (let n = now.frames[0]; n < now.frames[1]; n += 1) fs.writeFileSync(path.join(W, 'frames', 'f' + String(n).padStart(5, '0') + '.png'), 'x');
if (now.ms) spawnSync(process.execPath, ['-e', 'setTimeout(() => {}, ' + now.ms + ')']);
const head = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
const stFile = path.join(home, 'report', 'state.json'); let st = {}; try { st = JSON.parse(fs.readFileSync(stFile, 'utf8')); } catch { /* the first */ }
st[step + '-' + size] = { ok: !now.code, head, why: now.why || null, ...(now.state || {}) };
fs.writeFileSync(stFile, JSON.stringify(st));
if (!now.code && (step === 'check' || step === 'look')) fs.writeFileSync(path.join(W, 'args.txt'), now.words || '--the-words-that-drew');
if (step === 'status' || now.status) fs.writeFileSync(path.join(W, 'status.json'), JSON.stringify({ size, finishSaid: 'Fri 3:10 PM by this PC\\'s clock', basis: 'a stand-in', written: 'now', missing: 0, gaps: [], browsers: 1, focus: 1, head, black: [], broken: 0, ...(now.status || {}) }));
process.exit(now.code || 0);
`;

function standIn(plan, answers = null) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ctb-walk-'));
  const repo = path.join(root, 'repo'); const home = path.join(root, 'home'); const ctl = path.join(root, 'ctl'); const remote = path.join(root, 'remote.git');
  fs.mkdirSync(path.join(repo, 'tools', 'pc'), { recursive: true }); fs.mkdirSync(ctl);
  fs.copyFileSync(path.join(here, 'walk.mjs'), path.join(repo, 'tools', 'pc', 'walk.mjs'));
  fs.writeFileSync(path.join(repo, 'tools', 'pc', 'film.mjs'), FILM.replace('CTL', JSON.stringify(ctl)));
  fs.writeFileSync(path.join(ctl, 'plan.json'), JSON.stringify(plan));
  const env = { ...process.env, GIT_AUTHOR_NAME: 'a', GIT_AUTHOR_EMAIL: 'a@b.c', GIT_COMMITTER_NAME: 'a', GIT_COMMITTER_EMAIL: 'a@b.c' };
  const git = (args, input) => { const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8', env, input }); assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`); return r.stdout.trim(); };
  git(['init', '-q']); git(['add', '-A']); git(['commit', '-q', '-m', 'the stand-in']);
  spawnSync('git', ['init', '-q', '--bare', remote]); git(['remote', 'add', 'origin', remote]);
  if (answers !== null) {
    const blob = git(['hash-object', '-w', '--stdin'], answers);
    const tree = git(['mktree'], `100644 blob ${blob}\tANSWERS.md\n`);
    git(['push', '-q', 'origin', `${git(['commit-tree', tree, '-m', 'answers'])}:refs/heads/pc/answers-dec18`]);
  }
  const walk = (...more) => { const r = spawnSync(process.execPath, [path.join(repo, 'tools', 'pc', 'walk.mjs'), '--home', home, '--size', '540', '--pause-s', '0', ...more], { cwd: repo, encoding: 'utf8', env, timeout: 120000 }); return { code: r.status, out: `${r.stdout}${r.stderr}` }; };
  const steps = () => (fs.existsSync(path.join(ctl, 'steps.txt')) ? fs.readFileSync(path.join(ctl, 'steps.txt'), 'utf8').split('\n').filter(Boolean) : []);
  const names = () => steps().map((l) => l.split(' ')[0]);
  const status = () => fs.readFileSync(path.join(home, 'STATUS.md'), 'utf8');
  const remoteGit = (...a) => spawnSync('git', a, { cwd: remote, encoding: 'utf8' });
  return { root, repo, home, ctl, walk, steps, names, status, remoteGit, plan: (p) => fs.writeFileSync(path.join(ctl, 'plan.json'), JSON.stringify(p)), end: () => fs.rmSync(root, { recursive: true, force: true }) };
}
const ALL = [0, 4080];

test('one run from the first step to the proven film: a draw that stops and brought frames is taken up by the same step; every step carries --walk; a second start runs no trial again', { skip }, () => {
  const s = standIn({ draw: [{ code: 1, frames: [0, 2000], why: 'the card was lost' }, { frames: ALL }] });
  try {
    const r = s.walk('--here');
    assert.equal(r.code, 0, r.out);
    assert.deepEqual(s.names(), ['clear', 'awake', 'preflight', 'build', 'check', 'status', 'detail', 'look', 'status', 'pages', 'status', 'draw', 'draw', 'join', 'proof', 'asleep']);
    for (const l of s.steps()) assert.match(l, / --walk /, l);
    assert.match(r.out, /the draw stopped \(the card was lost\); it brought new frames; it is taken up again/);
    assert.match(s.status(), /^STATE: DONE: THE FILM IS WHOLE AND PROVEN$/m);
    assert.match(s.status(), /FRAMES SAVED at 540: even 2040 of 2040, odd 2040 of 2040/);
    assert.ok(!fs.existsSync(path.join(s.home, 'run.json')), 'the record of the run is taken away at its end');
    // THE CHANNEL: the small report is on the branch of the remote; no frame and no film is.
    const files = s.remoteGit('ls-tree', '-r', '--name-only', 'pc/render-dec18').stdout.split('\n').filter(Boolean);
    assert.ok(files.includes('STATUS.md') && files.includes('CHANGES.md') && files.includes('QUESTIONS.md'), files.join(' '));
    assert.ok(!files.some((f) => /\.(png|mp4|mov)$/i.test(f)), files.join(' '));
    // The same command again: the trial passed at this head, so it is not run again; the draw finds its frames.
    fs.rmSync(path.join(s.ctl, 'steps.txt'));
    const again = s.walk('--here');
    assert.equal(again.code, 0, again.out);
    assert.deepEqual(s.names(), ['clear', 'awake', 'preflight', 'build', 'status', 'status', 'draw', 'join', 'proof', 'asleep']);
  } finally { s.end(); }
});

test('a draw that stops three times in a row without one new frame ends the run as NEEDS HANDS; what is drawn is still joined; nobody is asked', { skip }, () => {
  const s = standIn({ draw: [{ code: 1, frames: [0, 100], why: 'no browser opens' }, { code: 1, why: 'no browser opens' }], proof: [{ code: 1, why: 'frames are missing' }] });
  try {
    const r = s.walk('--here');
    assert.equal(r.code, 1, r.out);
    assert.deepEqual(s.names().slice(11), ['draw', 'draw', 'draw', 'draw', 'join', 'proof', 'asleep']);
    const st = s.status();
    assert.match(st, /^STATE: NEEDS HANDS$/m);
    assert.match(st, /NEEDS HANDS: the draw stopped three times in a row without a new frame: no browser opens\. What is drawn is joined under a name that says INCOMPLETE\./);
    assert.match(st, /Mend what stands in the way \(anything of tools\/pc and of the recorder may be changed/);
    assert.doesNotMatch(st, /ask|Brandon/i);
  } finally { s.end(); }
});

test('frames missing after every try (decision (1175), 6c): the run ends as DONE BUT INCOMPLETE with code 2, and the list of gaps stands first in the status file', { skip }, () => {
  const gaps = { missing: 3, gaps: ['1200 to 1202 (S07)'] };
  const s = standIn({ draw: [{ frames: [0, 4077], status: gaps }], status: [{ status: gaps }], proof: [{ code: 1, why: '3 frames are missing' }] });
  try {
    const r = s.walk('--here');
    assert.equal(r.code, 2, r.out);
    assert.ok(s.names().includes('join'));
    const lines = s.status().split('\n').filter(Boolean);
    assert.match(lines[1], /^GAPS: 3 FRAMES ARE MISSING after every try, and the film is joined under a name that says INCOMPLETE: 1200 to 1202 \(S07\)\. The one command below draws the gaps alone and joins under the final name\.$/);
    assert.match(s.status(), /^STATE: DONE BUT INCOMPLETE: 3 frames are missing; the same command draws the gaps alone and joins under the final name$/m);
  } finally { s.end(); }
});

test('a step that must pass is tried again, then the run needs hands and names the step and its log; the close frames and the browsers\' trial may stop and the run goes on', { skip }, () => {
  const s = standIn({ detail: [{ code: 1, why: 'a close frame is dim' }], pages: [{ code: 1, why: 'two browsers do not open' }], draw: [{ frames: ALL }] });
  try {
    const r = s.walk('--here');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /the close frames stopped \(a close frame is dim\): the run goes on/);
    assert.match(r.out, /the browsers' trial stopped \(two browsers do not open\): the draw goes with one browser/);
  } finally { s.end(); }
  // A site that is not the list's: the other way is taken by the run itself.
  const u = standIn({ build: [{ code: 1, why: "THE KEPT SITE TAKEN OUT OF GIT IS NOT THE LIST'S (2 names differ)" }, {}], draw: [{ frames: ALL }] });
  try {
    const r = u.walk('--here');
    assert.equal(r.code, 0, r.out);
    const builds = u.steps().filter((l) => l.startsWith('build '));
    assert.equal(builds.length, 2);
    assert.doesNotMatch(builds[0], /--site/); assert.match(builds[1], /--site here$/);
  } finally { u.end(); }
  const t = standIn({ build: [{ code: 1, why: 'npm ci failed' }] });
  try {
    const r = t.walk('--here');
    assert.equal(r.code, 1, r.out);
    assert.deepEqual(t.names(), ['clear', 'awake', 'preflight', 'build', 'build', 'build', 'asleep']);
    assert.match(t.status(), /NEEDS HANDS: the step build stopped: npm ci failed \(its log: .*build-540\.txt\)/);
  } finally { t.end(); }
});

test('the look gate that finds the card\'s picture plainly broken sends the check to the browser\'s next words; the answers\' one line TOOL pages=N is written for the next pass', { skip }, () => {
  const s = standIn({ look: [{ code: 1, why: 'plainly broken', state: { broken: ['f599'] } }, {}], draw: [{ frames: ALL }] }, '# ANSWERS\n\n## A1, to Q1 (10:30 AM)\nTake three.\n\nTOOL pages=3\n');
  try {
    const r = s.walk('--here');
    assert.equal(r.code, 0, r.out);
    const checks = s.steps().filter((l) => l.startsWith('check '));
    assert.equal(checks.length, 2);
    assert.doesNotMatch(checks[0], /--skip-words/);
    assert.match(checks[1], /--skip-words --the-words-that-drew$/);
    assert.equal(fs.readFileSync(path.join(s.home, 'pages.txt'), 'utf8'), '3\n');
    assert.match(fs.readFileSync(path.join(s.home, 'report', 'ANSWERS.md'), 'utf8'), /Take three\./);
  } finally { s.end(); }
});

test('the start apart from the window: the command comes back at once, a second one starts nothing twice, --status prints the status, --stop ends the run and the same command goes on', { skip }, async () => {
  const s = standIn({ draw: [{ code: 1, frames: [0, 500], ms: 8000, why: 'slow' }, { frames: ALL }] });
  try {
    const first = s.walk();
    assert.equal(first.code, 0, first.out);
    assert.match(first.out, /THE RUN IS STARTED apart from this window \(process \d+\)\. This window may be closed\./);
    const pid = Number(/process (\d+)/.exec(first.out)[1]);
    const second = s.walk();
    assert.equal(second.code, 0, second.out);
    assert.match(second.out, new RegExp(`A RUN IS ALIVE ALREADY \\(process ${pid},`));
    assert.match(s.walk('--status').out, /# THE FILM ON THIS PC: STATUS/);
    const stop = s.walk('--stop');
    assert.match(stop.out, new RegExp(`the run \\(process ${pid}\\) is ended\\. Nothing is lost`));
    assert.throws(() => process.kill(pid, 0));
    assert.ok(!fs.existsSync(path.join(s.home, 'run.json')));
    const third = s.walk('--here');
    assert.equal(third.code, 0, third.out);
    assert.match(s.status(), /^STATE: DONE: THE FILM IS WHOLE AND PROVEN$/m);
  } finally { s.end(); }
});

test('a remote that cannot be reached: nothing is pushed and nothing fetched, the status file says both, and the run goes on to the proven film', { skip }, () => {
  const s = standIn({ draw: [{ frames: ALL }] });
  try {
    assert.equal(spawnSync('git', ['remote', 'set-url', 'origin', path.join(s.root, 'gone.git')], { cwd: s.repo }).status, 0);
    const r = s.walk('--here');
    assert.equal(r.code, 0, r.out);
    const st = s.status();
    assert.match(st, /^STATE: DONE: THE FILM IS WHOLE AND PROVEN$/m);
    assert.match(st, /THE CHANNEL: branch pc\/render-dec18: NOT PUSHED at .*the run goes on, and the report stays on this PC in /);
    assert.match(st, /ANSWERS \(pc\/answers-dec18\): NOT FETCHED at /);
    assert.ok(fs.existsSync(path.join(s.home, 'report', 'CHANGES.md')));
  } finally { s.end(); }
});

test('no text of the two tools sends anyone to Brandon for a word, a go or a look', () => {
  for (const f of ['film.mjs', 'walk.mjs']) {
    const text = fs.readFileSync(path.join(here, f), 'utf8');
    for (const bad of [/brandon-said/i, /ask Brandon/i, /show (it|them) to Brandon/i, /Brandon'?s go\b/i, /Tell Brandon/i, /wait(s)? for Brandon/i]) assert.doesNotMatch(text, bad, `${f}: ${bad}`);
  }
});

// (1194) B1: the two stops that no word passes name the ways known and send nobody to a wait.
test('the disk under its floor: the stop names another drive, the run\'s own files and a lower floor, and waits for nobody', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ctb-disk-'));
  try {
    const r = spawnSync(process.execPath, [path.join(here, 'film.mjs'), 'preflight', '--walk', '--size', '540', '--home', tmp, '--least-gb', '99999999'], { encoding: 'utf8', timeout: 120000 });
    const out = `${r.stdout}\n${r.stderr}`;
    assert.notEqual(r.status, 0, 'a disk under the floor stops the step');
    assert.match(out, /under [\d.]+ GB free at /);
    for (const way of [/WAYS TO MEND IT/, /--home </, /needs no longer/, /--least-gb N/, /IF NONE SERVES/, /Nobody is asked and nobody is waited for/, /Nothing outside this folder and the repository's folder is deleted/]) assert.match(out, way, String(way));
    assert.doesNotMatch(out.slice(out.indexOf('WAYS TO MEND IT')), /Brandon/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('a card that draws under no words: the stop names other words, another browser, fewer pages, a restart and the driver', () => {
  const text = fs.readFileSync(path.join(here, 'film.mjs'), 'utf8');
  const ways = text.slice(text.indexOf('const cardWays = '), text.indexOf('const needGb = '));
  for (const way of [/--words "/, /channel: 'chrome' or channel: 'msedge'/, /--recorder </, /--pages 1/, /end every chrome and chromium process/, /driver/, /IF NONE SERVES/, /Nobody is asked and nobody is waited for/]) assert.match(ways, way, String(way));
  assert.doesNotMatch(ways, /Brandon/);
  assert.match(text, /NO DRAWING BY THE CARD under any of the sets of words tried[^\n]*\$\{cardWays\(\)\}/);
  assert.equal((text.match(/GB free[^\n]*\$\{diskWays\(\)\}/g) || []).length, 4, 'each of the four disk stops names the ways');
});
