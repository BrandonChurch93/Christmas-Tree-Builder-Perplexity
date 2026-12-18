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
    // (1205) 5c: the start's words keep the reader at the run, and each line to copy carries the run's own --home.
    assert.match(first.out, /THE RUN IS STARTED apart from this window \(process \d+\)\. STARTING IT IS NOT THE TASK: stay with it until the status says DONE or NEEDS HANDS\./);
    assert.doesNotMatch(first.out, /may be closed/);
    for (const w of ['--wait', '--status', '--stop']) assert.ok(first.out.includes(`node tools/pc/walk.mjs ${w} --home ${s.home}`), `${w} without the home: ${first.out}`);
    // (1205) c: --status, --wait and --stop given WITHOUT --home read the home of the last start, not the default folder.
    const bare = (...w) => { const r = spawnSync(process.execPath, [path.join(s.repo, 'tools', 'pc', 'walk.mjs'), ...w], { cwd: s.repo, encoding: 'utf8', timeout: 60000 }); return `${r.stdout}${r.stderr}`; };
    const read = bare('--status');
    assert.ok(read.includes(`this reads the home of the last start from this folder, ${s.home}`), read);
    assert.match(read, /# THE FILM ON THIS PC: STATUS/);
    // The words that read the run name the run's own command, as its start wrote it, though they were given without its words.
    assert.match(bare('--wait', '--wait-min', '0.02'), new RegExp(`THE RUN IS ALIVE after 0\\.02 minutes of waiting \\(process ${Number(/process (\d+)/.exec(first.out)[1])}\\)`));
    const pid = Number(/process (\d+)/.exec(first.out)[1]);
    const second = s.walk();
    assert.equal(second.code, 0, second.out);
    assert.match(second.out, new RegExp(`A RUN IS ALIVE ALREADY \\(process ${pid},`));
    assert.match(s.walk('--status').out, /# THE FILM ON THIS PC: STATUS/);
    const stop = s.walk('--stop');
    assert.match(stop.out, new RegExp(`the run \\(process ${pid}\\) is ended\\. Nothing is lost`));
    assert.throws(() => process.kill(pid, 0));
    assert.ok(!fs.existsSync(path.join(s.home, 'run.json')));
    assert.ok(bare('--wait').includes(`the one command takes it up at the first missing frame: node tools/pc/walk.mjs --home ${s.home} --size 540 --pause-s 0`), 'a bare --wait names the run\'s own command');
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

// (1200) 4: the word that waits. It starts nothing and ends nothing; it comes back when no run is alive or the minutes are up.
test('--wait: with no run alive it comes back at once with the status and the one command; with a run alive it waits its minutes and says so', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ctb-wait-'));
  try {
    const wait = (...more) => spawnSync(process.execPath, [path.join(here, 'walk.mjs'), '--wait', '--home', home, ...more], { encoding: 'utf8', timeout: 60000 });
    fs.writeFileSync(path.join(home, 'STATUS.md'), '# THE FILM ON THIS PC: STATUS\n\nSTATE: NEEDS HANDS\n');
    let t = Date.now(); let r = wait('--wait-min', '5');
    assert.equal(r.status, 0); assert.ok(Date.now() - t < 20000, 'no run alive: it does not wait');
    assert.match(r.stdout, /STATE: NEEDS HANDS/); assert.match(r.stdout, /NO RUN IS ALIVE/);
    assert.match(r.stdout, /the one command takes it up at the first missing frame: node tools\/pc\/walk\.mjs --home \S+\s*$/, 'the one command is named without the waiting words');
    // A run that is alive: a record that names this very process, of this start of the machine, written just now.
    fs.writeFileSync(path.join(home, 'run.json'), JSON.stringify({ pid: process.pid, started: Date.now(), boot: Math.round((Date.now() - os.uptime() * 1000) / 60000), beat: Date.now() }));
    t = Date.now(); r = wait('--wait-min', '0.1');
    assert.equal(r.status, 0); assert.ok(Date.now() - t >= 5000, 'a run alive: it waits its minutes');
    assert.match(r.stdout, /THE RUN IS ALIVE after 0\.1 minutes of waiting/);
    assert.ok(fs.existsSync(path.join(home, 'run.json')), 'it ends nothing: the run\'s record stays');
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

// The line COMMIT of the prompt: not yet set, or the 40 letters of the pinned commit; it stands once.
test('a home of two words (a user folder with a space): the one command in the status, and the lines to copy at the start, keep it in quotes', { skip }, () => {
  const s = standIn({});
  try {
    const home = path.join(s.root, 'two words', 'film');
    const go = (...w) => { const r = spawnSync(process.execPath, [path.join(s.repo, 'tools', 'pc', 'walk.mjs'), '--home', home, '--size', '540', '--pause-s', '0', ...w], { cwd: s.repo, encoding: 'utf8', timeout: 120000 }); return { code: r.status, out: `${r.stdout}${r.stderr}` }; };
    const r = go('--here');
    assert.equal(r.code, 0, r.out);
    const status = fs.readFileSync(path.join(home, 'STATUS.md'), 'utf8');
    assert.match(status, /^STATE: DONE: THE FILM IS WHOLE AND PROVEN$/m);
    assert.ok(status.includes(`node tools/pc/walk.mjs --home "${home}" --size 540`), status.split('\n').filter((l) => /THE ONE COMMAND/.test(l)).join('\n'));
    const waited = go('--wait');
    assert.ok(waited.out.includes(`the one command takes it up at the first missing frame: node tools/pc/walk.mjs --home "${home}" --size 540`), waited.out.slice(-400));
  } finally { s.end(); }
});

test('PROMPT.md: the line COMMIT stands once and is NOT-YET-SET or 40 hex letters; the prompt keeps its reader at the run', () => {
  const text = fs.readFileSync(path.join(here, 'PROMPT.md'), 'utf8');
  const lines = text.split(/\r?\n/).filter((l) => /^- COMMIT:/.test(l));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^- COMMIT: (NOT-YET-SET|[0-9a-f]{40})$/);
  assert.match(text, /node tools\/pc\/walk\.mjs --wait/);
  assert.match(text, /STAY UNTIL THE END/);
  // (1205): a COMMIT not set sends the reader to the tip of main and never stops him; the clone is the first step; the
  // words to read the run take the run's --home; no line sends the reader away.
  assert.match(text, /NOT-YET-SET[^.]*tip of `main`/);
  assert.match(text, /git clone -c core\.autocrlf=false -c core\.longpaths=true/);
  assert.match(text, /the same `--home`/);
  assert.match(text, /warnings\.txt/);
  assert.doesNotMatch(text, /may be closed|whenever you like/);
});

// (1203) 5: the answers' branch as the lead made it on Dec 18: one commit with no parent, ANSWERS.md alone, 62 bytes.
test('an install that asks for a click: PROMPT.md tells its reader not to wait at it; FOR-BRANDON.md names four things and the three lines to try', () => {
  const prompt = fs.readFileSync(path.join(here, 'PROMPT.md'), 'utf8');
  const four = prompt.slice(prompt.indexOf('## 4. WHAT GOES WRONG ON WINDOWS'), prompt.indexOf('## 5. THE FOUR LIMITS'));
  assert.match(four, /asks? for a click[^]*Do not wait at it[^]*needs no click/, 'section 4 says it, in this order');
  const page = fs.readFileSync(path.join(here, 'FOR-BRANDON.md'), 'utf8');
  const part = page.slice(page.indexOf('## Four things only you can settle'), page.indexOf('## When you come back'));
  assert.equal((part.match(/^- /gm) || []).length, 4, 'four things, as the heading says');
  for (const line of ['`node -v`', '`git --version`', '`ffmpeg -version`', 'OpenJS.NodeJS.LTS', 'Git.Git', 'Gyan.FFmpeg']) assert.ok(part.includes(line), line);
  assert.ok(!/Neither is our advice/.test(page) && /lives apart from that session[^]*NOT RUN on Windows/.test(part), 'the draw apart from the session is said with what is not run');
});

test('the answers as the lead set them (no parent, two lines, no TOOL line): kept word for word, said CHANGED once and "nothing new" after, and no number of pages is written', { skip }, () => {
  const first = '# ANSWERS to the PC\nNo answer yet. Go on; never wait for one.\n';
  assert.equal(Buffer.byteLength(first), 62);
  const s = standIn({ draw: [{ frames: ALL }] }, first);
  try {
    const r = s.walk('--here');
    assert.equal(r.code, 0, r.out);
    assert.equal(fs.readFileSync(path.join(s.home, 'report', 'ANSWERS.md'), 'utf8'), first);
    assert.equal((r.out.match(/ANSWERS\.md of pc\/answers-dec18 has changed/g) || []).length, 1, 'an end of line alone is no change: it is said once');
    assert.match(s.status(), /ANSWERS \(pc\/answers-dec18\): fetched [^\n]*nothing new/);
    assert.ok(!fs.existsSync(path.join(s.home, 'pages.txt')), 'no TOOL line: the tool keeps its own number of pages');
  } finally { s.end(); }
});
