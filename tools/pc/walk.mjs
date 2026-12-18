#!/usr/bin/env node
// THE WHOLE FILM IN ONE RUN, APART FROM THE WINDOW IT WAS STARTED IN (decisions (1172) and (1175), Dec 17, 2026, on
// Brandon's word of 9:34 PM MST that day: he starts the render, walks away for hours, and comes back to a film; the
// PC's agent unblocks itself and nobody is asked on the way).
//
//   node tools/pc/walk.mjs [--focus N] [--home <folder>] [--pages N]     THE ONE COMMAND. It starts the run apart
//        from this window and returns at once. The same command while a run is alive only shows the status. The same
//        command after a stop, a crash or a restart of the PC takes the film up at the first missing frame.
//   node tools/pc/walk.mjs --status     the status file, printed          node tools/pc/walk.mjs --stop     ends the run
//   node tools/pc/walk.mjs --wait       waits until no run is alive or 9 minutes are up (--wait-min N), then prints the status
//   node tools/pc/walk.mjs --here       the run in this very window (when the start apart fails on this PC)
//
// WHAT IT DOES, in this order, each step by tools/pc/film.mjs --walk: awake (the PC's sleep on mains set to never),
// preflight, build (the kept site out of git first), check (14 trial frames), detail (7 close frames), look (the
// pinned frames by the card beside ours), pages (how many browsers at once), draw, join, proof, asleep (the sleep
// put back). No step waits for a person. A guard is a warning in <home>/warnings.txt; a pass that fails is drawn
// again, three times, then noted; a film with gaps is joined under a name that says INCOMPLETE.
// The one thing it does not pass by itself: a card that draws nothing, or pictures PLAINLY BROKEN under every set of
// the browser's words. Then the status says NEEDS HANDS with the stop's own text, and the one who runs it mends
// (anything of tools/pc and of the recorder may be changed) and gives the same command again.
//
// WHAT IT WRITES: <home>/STATUS.md (every half minute: the state, the frames, the EXPECTED FINISH AS A CLOCK TIME, the
// gaps, the warnings), <home>/report/logs/walk.txt, and everything tools/pc/film.mjs writes.
// THE CHANNEL: after each step and every hour the small report (the status, the logs, CHANGES.md, QUESTIONS.md, the
// proof sheets under 3 MB each) goes to the branch pc/render-dec18 as one commit, made beside the checkout without
// touching it; ANSWERS.md of the branch pc/answers-dec18 is fetched into <home>/report/ANSWERS.md. It NEVER waits for
// an answer, and when it cannot push it goes on and says so in the status. The user's home folder is written as ~.
// NOT RUN ON WINDOWS OR ON A CARD: the start apart from the window, the sleep setting and the push are UNKNOWN there.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The Node this tool wants, in one plain line where it is not met: which, and how to get it (decision (1278), 4).
if (Number(process.versions.node.split('.')[0]) < 20) { console.error(`THIS NODE IS v${process.versions.node}. The tool wants Node 20 or newer (it was built and run on 20.20.2). To get it, yours to do without asking anyone: winget install OpenJS.NodeJS.22 (or OpenJS.NodeJS.20; off Windows, from nodejs.org), then a new window and the same command.`); process.exit(1); }

const self = fileURLToPath(import.meta.url);
const repo = path.resolve(path.dirname(self), '..', '..');
const FILM = path.join(repo, 'tools', 'pc', 'film.mjs');
const WIN = process.platform === 'win32';
const argv = process.argv.slice(2);
const word = (name, fallback = null) => { const i = argv.indexOf(`--${name}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback; };
const OWN = ['--here', '--stop', '--status', '--again', '--wait'];
const rest = argv.filter((a, i) => !OWN.includes(a) && a !== '--wait-min' && argv[i - 1] !== '--wait-min');
// The tool remembers its home: a start writes the folder into a small file of the repository's own (not in git), and
// --status, --stop and --wait given without --home read that folder, not the default one. A start never reads it.
const MEMO = path.join(repo, 'out', 'work', 'pc-walk-home.txt');
const READS = ['--status', '--stop', '--wait'].some((a) => argv.includes(a));
const memo = (() => { try { const m = JSON.parse(fs.readFileSync(MEMO, 'utf8')); return m && typeof m.home === 'string' && m.home ? m : null; } catch { return null; } })();
const remembered = !word('home') && READS && memo ? memo.home : null;
const homeAsked = word('home') ?? remembered;
const home = path.resolve(homeAsked ?? path.join(os.homedir(), 'ctb-film'));
const remember = () => { try { fs.mkdirSync(path.dirname(MEMO), { recursive: true }); fs.writeFileSync(MEMO, `${JSON.stringify({ home, one: OWN_ONE })}\n`); } catch { /* the printed lines carry --home all the same */ } };
const size = word('size', '2160');
const rate = word('rate', '60');
const focus = Number(word('focus', '1'));
// THE DELIVERY IS ONE FILM (decision (1253), Dec 18, 2026): 3840 by 2160, 60 a second, 4,080 frames. Only that film
// ends "DONE: THE FILM IS WHOLE AND PROVEN". Any other size or rate that is whole and proven at its own size is said
// as what it is, in the last line, in STATUS.md and on the channel. Nothing is refused and no name or exit code
// changes: a trial stays the PC agent's own to draw. (The film tool takes every rate but 30 as 60.)
const SIZE_SAID = { 540: '960 by 540', 1080: '1920 by 1080', 2160: '3840 by 2160' };
const isDelivery = size === '2160' && rate !== '30';
const doneWord = () => (isDelivery ? 'DONE: THE FILM IS WHOLE AND PROVEN'
  : `DONE: A TRIAL IS WHOLE AND PROVEN AT ITS OWN SIZE: ${SIZE_SAID[size] || `size ${size}`}, ${rate === '30' ? '30 a second, 2,040 frames' : '60 a second, 4,080 frames'}. NOT THE DELIVERY, which is 3840 by 2160, 60 a second, 4,080 frames.${Number(size) < 1800 ? ' Drawn under 1,800 rows the needle study does not stand: a smaller copy is scaled from the 3840 by 2160 frames, never drawn.' : ''}`);
const W = path.join(home, size);
const report = path.join(home, 'report');
const runFile = path.join(home, 'run.json');
const statusFile = path.join(home, 'STATUS.md');
const logFile = path.join(report, 'logs', 'walk.txt');
const RENDER_BRANCH = word('render-branch', 'pc/render-dec18');
const ANSWERS_BRANCH = word('answers-branch', 'pc/answers-dec18');
const HOUR = Number(word('channel-every-s', '3600')) * 1000;
const PAUSE = Number(word('pause-s', '20')); // the seconds waited before a step that stopped is tried again
const REMOTE = word('channel-remote', 'origin'); // a rehearsal's word: another remote than origin for the two branches
const FRAMES = 4080;
// A word with a space (a user folder of two words) is printed in double quotes, so that the line can be copied whole.
const quoted = (w) => (/[\s&|<>^()]/.test(String(w)) ? `"${String(w)}"` : String(w));
const OWN_ONE = `node tools/pc/walk.mjs${rest.length ? ' ' + rest.map(quoted).join(' ') : ''}`;
// --status, --wait and --stop name the RUN'S OWN command, as its start wrote it down, not their own few words.
const ONE = READS && memo && typeof memo.one === 'string' && path.resolve(memo.home) === home ? memo.one : OWN_ONE;
// THE ROW TO TYPE (decision (1320) 5d): the same command with the tool's place in full, so that it is typed in any terminal
// from any folder (PowerShell and cmd alike). It is the LAST ROW of STATUS.md from its first writing on.
const ROW = ONE.replace('node tools/pc/walk.mjs', () => `node "${path.join(repo, 'tools', 'pc', 'walk.mjs')}"`);
const HOME_WORD = homeAsked ? ` --home ${quoted(homeAsked)}` : ''; // --status, --stop and --wait read the same folder as the run

const clock = () => new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
const local = (d = new Date()) => `${d.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} by this PC's clock`;
const readJson = (file, fallback = null) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } };
const tail = (file, lines) => { try { return fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).slice(-lines); } catch { return []; } };
function tilde(text) {
  const h = os.homedir();
  if (!h || h.length < 4) return String(text);
  const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let out = String(text);
  for (const f of [...new Set([h.split('\\').join('\\\\'), h, h.split('\\').join('/')])]) out = out.replace(new RegExp(esc(f), WIN ? 'gi' : 'g'), '~');
  return out;
}
const boot = () => Math.round((Date.now() - os.uptime() * 1000) / 60000); // the minute this PC started, to tell an old record from a live run
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
/** The run that is alive now, or null: its record names a living process, of this very start of the PC, that wrote within the last five minutes. */
function running() {
  const r = readJson(runFile);
  if (!r || !r.pid || !alive(r.pid)) return null;
  if (Math.abs((r.boot ?? 0) - boot()) > 3) return null;
  if (Date.now() - (r.beat ?? 0) > 5 * 60000) return null;
  return r;
}

// ---------------------------------------------------------------------------------------------------------------
// The words that end here: --status, --stop, and the start apart from this window.
// ---------------------------------------------------------------------------------------------------------------
if (remembered) console.log(`(no --home was given: this reads the home of the last start from this folder, ${home}; another one: --home <folder>)`);
if (argv.includes('--status')) {
  console.log(fs.existsSync(statusFile) ? fs.readFileSync(statusFile, 'utf8') : `no status is written yet at ${statusFile} (a run started with --home <folder> has its status in that folder: give the same --home here)`);
  process.exit(0);
}
// --wait: waits until no run is alive (it is done, it needs hands, it was stopped, it died) or until the minutes are
// up (--wait-min N; 9 without the word), then prints the status. It starts nothing and ends nothing.
if (argv.includes('--wait')) {
  const mins = Math.min(600, Math.max(0.01, Number(word('wait-min', '9')) || 9));
  const until = Date.now() + mins * 60000;
  const nap = new Int32Array(new SharedArrayBuffer(4));
  while (running() && Date.now() < until) Atomics.wait(nap, 0, 0, 2000);
  const r = running();
  console.log(fs.existsSync(statusFile) ? fs.readFileSync(statusFile, 'utf8') : `no status is written yet at ${statusFile} (a run started with --home <folder> has its status in that folder: give the same --home here)`);
  console.log(r
    ? `THE RUN IS ALIVE after ${mins} minutes of waiting (process ${r.pid}). Wait again with the same words. FRAMES SAVED standing still is no fault by itself: each frame may take its whole bound (36 minutes at a third try and in the sweep, or your --frame-min), and a --stop begins its tries anew. Never --stop before a frame's whole bound has run out. Only after that, with nothing new in the log the status names: read that log, mend, then --stop and the one command.`
    : `NO RUN IS ALIVE (no process, or none that wrote in the last five minutes). The status above says how it ended: DONE, NEEDS HANDS or STOPPED. If it says none of these the run died without a word, and the one command takes it up at the first missing frame: ${ONE}`);
  process.exit(0);
}
if (argv.includes('--stop')) {
  const r = running();
  if (!r) { console.log(`no run is alive at ${home} (a run started with another --home is ended with that same --home)`); } else {
    if (WIN) spawnSync('taskkill', ['/PID', String(r.pid), '/T', '/F'], { windowsHide: true });
    else { try { process.kill(-r.pid, 'SIGTERM'); } catch { try { process.kill(r.pid, 'SIGTERM'); } catch { /* gone */ } } }
    // THE WHOLE RUN, not its first process alone. Seen in the rehearsal at 5d1025eb (Dec 18): the step that was drawing
    // does not hear the signal while it waits in its child, the first process was gone, and the draw went on after
    // the stop. So where there are groups the GROUP is asked, and what is left of it after ten seconds is ended by force.
    const left = () => { if (WIN) return alive(r.pid); try { process.kill(-r.pid, 0); return true; } catch (e) { return e.code === 'EPERM' || alive(r.pid); } };
    for (let i = 0; i < 20 && left(); i += 1) spawnSync(process.execPath, ['-e', 'setTimeout(() => {}, 500)']);
    if (!WIN && left()) { try { process.kill(-r.pid, 'SIGKILL'); } catch { /* gone */ } for (let i = 0; i < 10 && left(); i += 1) spawnSync(process.execPath, ['-e', 'setTimeout(() => {}, 200)']); }
    console.log(`the run (process ${r.pid}) is ended. Nothing is lost: the same command goes on at the first missing frame: ${ONE}`);
  }
  fs.rmSync(runFile, { force: true });
  spawnSync(process.execPath, [FILM, 'asleep', '--home', home], { cwd: repo, stdio: 'inherit', windowsHide: true });
  try { fs.writeFileSync(statusFile, `# THE FILM ON THIS PC: STATUS\n\nSTATE: STOPPED by the word --stop, ${local()} (${clock()}).\n\nTHE ONE COMMAND takes it up at the first missing frame, typed in the repository's folder ${repo}: ${ONE}\n\nTHE SAME, to type in any terminal from any folder (the last row of this file):\n${ROW}\n`); } catch { /* no folder yet */ }
  process.exit(0);
}
if (!argv.includes('--here')) {
  fs.mkdirSync(path.join(report, 'logs'), { recursive: true });
  const r = running();
  if (r) {
    console.log(`A RUN IS ALIVE ALREADY (process ${r.pid}, started ${r.started}). Nothing is started twice. Its status:\n`);
    console.log(fs.existsSync(statusFile) ? fs.readFileSync(statusFile, 'utf8') : '(no status yet)');
    process.exit(0);
  }
  remember();
  const out = fs.openSync(logFile, 'a');
  const child = spawn(process.execPath, [self, ...rest, '--here'], { cwd: repo, detached: true, stdio: ['ignore', out, out], windowsHide: true });
  child.unref();
  // It is believed only when the run itself has written its record.
  let seen = null;
  for (let i = 0; i < 40 && !seen; i += 1) { spawnSync(process.execPath, ['-e', 'setTimeout(() => {}, 250)']); const now = readJson(runFile); if (now && now.pid === child.pid) seen = now; }
  if (!seen) {
    console.log(`THE RUN DID NOT START APART FROM THIS WINDOW (no record at ${runFile} after 10 s; its log: ${logFile}).`);
    console.log(`The way round: the run in a window of its own that stays open: ${ONE} --here`);
    process.exit(1);
  }
  console.log(`THE RUN IS STARTED apart from this window (process ${seen.pid}). STARTING IT IS NOT THE TASK: stay with it until the status says DONE or NEEDS HANDS.`);
  console.log(`  to wait and then read the status:       node tools/pc/walk.mjs --wait${HOME_WORD}     (until no run is alive or 9 minutes are up; then again)`);
  console.log(`  the status, written every half minute:  ${statusFile}     (or: node tools/pc/walk.mjs --status${HOME_WORD})`);
  console.log(`  the log:                                ${logFile}`);
  console.log(`  to end it:                              node tools/pc/walk.mjs --stop${HOME_WORD}`);
  console.log(`  after a stop, a crash or a restart:     the same command again; it goes on at the first missing frame`);
  process.exit(0);
}

// ---------------------------------------------------------------------------------------------------------------
// THE RUN ITSELF (--here).
// ---------------------------------------------------------------------------------------------------------------
fs.mkdirSync(path.join(report, 'logs'), { recursive: true });
fs.mkdirSync(path.join(report, 'notes'), { recursive: true });
remember();
const already = running();
if (already && already.pid !== process.pid) { console.log(`a run is alive already (process ${already.pid}): nothing is started twice`); process.exit(0); }
const started = clock();
const me = { state: 'STARTING', stage: 'start', since: clock(), notes: [], hands: null, pushed: 'not yet tried', answers: 'not yet fetched', done: [] };
const beat = () => fs.writeFileSync(runFile, JSON.stringify({ pid: process.pid, started, boot: boot(), beat: Date.now() }) + '\n');
beat();
const say = (text) => { const line = `[walk ${clock()}] ${text}`; console.log(line); };
const note = (text) => { me.notes.push(`${clock()}: ${text}`); if (me.notes.length > 40) me.notes.shift(); say(text); };
for (const [name, head] of [['CHANGES.md', '# CHANGES made on this PC\n\nOne entry a change: the file, what was changed, why, and what it did. Written by the PC\'s agent; carried to the branch by tools/pc/walk.mjs.\n'], ['QUESTIONS.md', '# QUESTIONS to the remote team\n\nOne entry a question, numbered Q1, Q2, ... with the clock. Nothing waits for an answer: go on by your own judgment and say what you chose. Answers come in ANSWERS.md beside this file.\n']]) {
  const f = path.join(report, name); if (!fs.existsSync(f)) fs.writeFileSync(f, head);
}

const state = (step) => { const s = readJson(path.join(report, 'state.json'), {}); return s[`${step}-${size}`] ?? s[step] ?? null; };
const head = () => spawnSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8', windowsHide: true }).stdout.trim();
function framesNow() {
  let even = 0; let odd = 0;
  try { for (const f of fs.readdirSync(path.join(W, 'frames'))) { const m = /^f(\d{5})\.png$/.exec(f); if (m) { if (Number(m[1]) % 2) odd += 1; else even += 1; } } } catch { /* no folder yet */ }
  return { even, odd };
}

let child = null;
/** One step of tools/pc/film.mjs, to its end; what it says goes to this run's log. */
function step(name, extra = []) {
  return new Promise((done) => {
    me.stage = name; me.since = clock();
    say(`the step ${name}${extra.length ? ' ' + extra.join(' ') : ''}`);
    child = spawn(process.execPath, [FILM, name, '--walk', ...rest, ...extra], { cwd: repo, stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true });
    child.on('error', (e) => { child = null; say(`the step ${name} could not start: ${e.message}`); done(1); });
    child.on('exit', (code, signal) => { child = null; say(`the step ${name} ended: ${signal || code}`); done(code ?? 1); });
  });
}
const pause = (s) => new Promise((r) => setTimeout(r, s * 1000));

// ---- THE STATUS FILE ----
function writeStatus() {
  const st = readJson(path.join(W, 'status.json'));
  const f = framesNow();
  const warnings = tail(path.join(home, 'warnings.txt'), 400);
  const each = FRAMES / 2;
  const L = [];
  L.push('# THE FILM ON THIS PC: STATUS', '');
  // A film with gaps: the list of gaps stands FIRST (decision (1175), 6c).
  if (st && st.missing && (me.done.includes('draw') || me.state !== 'RUNNING')) L.push(`GAPS: ${st.missing} FRAMES ARE MISSING after every try, and the film is joined under a name that says INCOMPLETE: ${(st.gaps || []).join('; ')}. The one command below draws the gaps alone and joins under the final name.`, '');
  L.push(`Written ${local()} (${clock()}) by tools/pc/walk.mjs, process ${process.pid}. It is written anew every half minute while the run is alive.`, '');
  // The agent's own version, as it wrote it at its first act (report/AGENT.txt; decision (1320) 5h). It names a result and stops nothing.
  try { const a = fs.readFileSync(path.join(report, 'AGENT.txt'), 'utf8').trim().split(/\r?\n/)[0].slice(0, 120); const v = /(\d+)\.(\d+)\.(\d+)/.exec(a); if (a) L.push(`THE AGENT ON THIS PC, by its own word (${path.join(report, 'AGENT.txt')}): ${a}${v && Number(v[1]) * 1e6 + Number(v[2]) * 1e3 + Number(v[3]) < 2001319 ? '. THE SETTING IS NOT IN FORCE: denyInsteadOfPrompting needs 2.1.319 or newer, so a question of the agent may stand unanswered until somebody is back' : ''}`, ''); } catch { /* none written */ }
  L.push(`STATE: ${me.state}${me.state === 'RUNNING' ? `, the step ${me.stage} since ${me.since}` : ''}`);
  if (me.hands) L.push('', `NEEDS HANDS: ${me.hands}`, '', `Mend what stands in the way (anything of tools/pc and of the recorder may be changed; write it into ${path.join(report, 'CHANGES.md')}), then THE ONE COMMAND again: ${ONE}`);
  L.push('', `EXPECTED FINISH: ${me.state.startsWith('DONE') ? `done, ${local()}` : st ? `${st.finishSaid}${st.finish ? '' : ''}` : 'NOT KNOWN YET: it is told after the first trial frames'}`);
  if (st && !me.state.startsWith('DONE')) L.push(`  from: ${st.basis} (reckoned ${st.written})`);
  // The pace of the first 30 frames of the draw, as tools/pc/film.mjs said it once (decision (1244) 1 (ii)): an ESTIMATE, for whoever reads the status.
  if (st?.pace) L.push(`  ${st.pace}`);
  // The same film drawn anew at the focus 1, 0.5 and 0, by the same seconds a drawing (decision (1264) 5): to read, before any restart for time.
  if (st?.otherFocus && !me.state.startsWith('DONE')) L.push(`  ${st.otherFocus}`);
  L.push('', `FRAMES SAVED at ${st ? st.size : size}: even ${f.even} of ${each}, odd ${f.odd} of ${each}`);
  // The bar: how much of the film lies drawn on the disk, for a man who comes back before the end (decision (1278), 5).
  { const all = rate === '30' ? FRAMES / 2 : FRAMES; const got = Math.min(all, f.even + f.odd); const cells = Math.floor(40 * got / all); L.push(`THE DRAW: [${'#'.repeat(cells)}${'.'.repeat(40 - cells)}] ${got} of ${all} frames, ${Math.floor(100 * got / all)} in 100. Every frame counted here is safe on the disk.`); }
  if (st) L.push(`browsers at once: ${st.browsers}; focus ${st.focus}; head ${st.head}`);
  if (st?.bound) L.push(`ENDED BY THE BOUND: ${st.bound}. Every such frame stands in ${path.join(W, 'log', 'frame-seconds.txt')}.`);
  if (st?.from) L.push(`drawn from: ${st.from}`);
  // The line TIME of the prompt: what the PC's agent wrote of it (report/TIME.txt), carried as it stands (decision (1264) 3d, 4).
  try { const t = fs.readFileSync(path.join(report, 'TIME.txt'), 'utf8').trim(); if (t) L.push('', `THE LINE TIME, as the agent on this PC wrote it (${path.join(report, 'TIME.txt')}): ${t.slice(0, 900)}`); } catch { /* none written */ }
  const pg = state('pages');
  if (pg?.rows) L.push(`the browsers' trial: ${pg.rows.map((r) => `${r.n}: ${r.wall} s${r.n > 1 ? (r.fine && !r.differ && r.files === 24 ? ', the same to the bit' : ', NOT counted') : ''}`).join('; ')}; chosen ${pg.chosen}`);
  else if (pg?.why) L.push(`browsers: ${pg.chosen} (${pg.why})`);
  if (st && (st.black?.length || st.broken)) L.push(`black frames kept: ${st.black.length}; frames moved to broken and drawn again: ${st.broken}`);
  L.push('', `STEPS DONE (in this run, or passed in a run before at this head and focus and not run again): ${me.done.join(', ') || 'none yet'}`);
  L.push(`THE CHANNEL: branch ${RENDER_BRANCH}: ${me.pushed}. ANSWERS (${ANSWERS_BRANCH}): ${me.answers}`);
  L.push('', `WARNINGS (${warnings.length}; each was passed and the run went on; the whole list: ${path.join(home, 'warnings.txt')}):`);
  for (const w of warnings.slice(-12)) L.push(`- ${w.slice(0, 420)}`);
  if (me.notes.length) { L.push('', 'THE RUN\'S OWN NOTES:'); for (const n of me.notes.slice(-12)) L.push(`- ${n.slice(0, 420)}`); }
  L.push('', 'THE LOG\'S LAST LINES:', '```', ...tail(logFile, 10).map((l) => l.slice(0, 300)), '```');
  L.push('', `THE ONE COMMAND (it starts nothing twice; after a stop, a crash or a restart of the PC it goes on at the first missing frame), typed in the repository's folder ${repo}: ${ONE}`);
  L.push('', 'THE SAME, to type in any terminal from any folder (the last row of this file):', ROW, '');
  const text = L.join('\n');
  try { fs.writeFileSync(statusFile, text); } catch { /* the next half minute */ }
  return text;
}

// ---- THE CHANNEL: one commit beside the checkout, made of the small report alone ----
const gitEnv = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', GIT_AUTHOR_NAME: 'the film on the PC', GIT_AUTHOR_EMAIL: 'ctb-pc@users.noreply.github.com', GIT_COMMITTER_NAME: 'the film on the PC', GIT_COMMITTER_EMAIL: 'ctb-pc@users.noreply.github.com' };
const git = (args, input = undefined, ms = 120000) => { const r = spawnSync('git', args, { cwd: repo, env: gitEnv, input, timeout: ms, maxBuffer: 64 * 1048576, windowsHide: true }); return { code: r.status ?? 1, out: String(r.stdout || '').trim(), err: String(r.stderr || r.error?.message || '').trim() }; };
const TEXT = /\.(md|txt|json|diff|log)$/i;
function collect() {
  const files = new Map();
  const add = (name, file, most = 3 * 1048576) => {
    try {
      const s = fs.statSync(file); if (!s.isFile()) return;
      if (TEXT.test(name)) { let t = fs.readFileSync(file, 'utf8'); if (t.length > 300000) t = `(the first of this file is left out: it is ${t.length} characters long)\n${t.slice(-300000)}`; files.set(name, Buffer.from(tilde(t), 'utf8')); }
      else if (s.size < most) files.set(name, fs.readFileSync(file));
    } catch { /* not there */ }
  };
  add('STATUS.md', statusFile);
  add('status.json', path.join(W, 'status.json'));
  add('warnings.txt', path.join(home, 'warnings.txt'));
  for (const n of ['state.json', 'REPORT.md', 'CHANGES.md', 'QUESTIONS.md', 'TIME.txt', `PROOF-${size}.md`, `GAPS-${size}.txt`, `build-differ.txt`, `build-differ-fetched.txt`]) add(n, path.join(report, n));
  for (const [dir, keep] of [['logs', /\.txt$/], ['notes', /\.(md|txt)$/], ['proof', /\.jpg$/], ['look', /-left-card-right\.jpg$/]]) {
    try { for (const f of fs.readdirSync(path.join(report, dir))) if (keep.test(f)) add(`${dir}/${f}`, path.join(report, dir, f)); } catch { /* no such folder yet */ }
  }
  // What was changed in the checkout on this PC: the names, and the lines of tools/ as a patch.
  const changed = git(['status', '--porcelain', '--untracked-files=no']).out;
  const patch = git(['diff', 'HEAD', '--', 'tools']).out;
  files.set('changed-on-the-pc.txt', Buffer.from(tilde(`head ${head()}\n\ngit status --porcelain --untracked-files=no:\n${changed || '(nothing)'}\n`), 'utf8'));
  if (patch) files.set('changed-on-the-pc.diff', Buffer.from(tilde(patch.length > 400000 ? `${patch.slice(0, 400000)}\n(cut at 400000 characters)\n` : patch), 'utf8'));
  return files;
}
function treeOf(files) {
  const root = {};
  for (const [name, data] of files) {
    const parts = name.split('/'); let at = root;
    for (const p of parts.slice(0, -1)) at = at[p] = at[p] || {};
    at[parts[parts.length - 1]] = data;
  }
  const make = (node) => {
    const lines = [];
    for (const [name, v] of Object.entries(node)) {
      if (Buffer.isBuffer(v)) { const b = git(['hash-object', '-w', '--no-filters', '--stdin'], v); if (b.code !== 0) throw new Error(`git hash-object: ${b.err}`); lines.push(`100644 blob ${b.out}\t${name}`); }
      else lines.push(`040000 tree ${make(v)}\t${name}`);
    }
    const t = git(['mktree'], lines.join('\n') + '\n'); if (t.code !== 0) throw new Error(`git mktree: ${t.err}`);
    return t.out;
  };
  return make(root);
}
let lastChannel = 0;
function channel(why) {
  lastChannel = Date.now();
  try {
    // The answers first: fetched, never waited for.
    const fa = git(['fetch', '-q', REMOTE, `+refs/heads/${ANSWERS_BRANCH}:refs/remotes/${REMOTE}/${ANSWERS_BRANCH}`], undefined, 90000);
    if (fa.code === 0) {
      const a = git(['show', `refs/remotes/${REMOTE}/${ANSWERS_BRANCH}:ANSWERS.md`]);
      const file = path.join(report, 'ANSWERS.md');
      const before = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : null;
      if (a.code === 0 && a.out !== before) {
        fs.writeFileSync(file, a.out + '\n');
        me.answers = `ANSWERS.md CHANGED at ${local()}: read ${file}`;
        note(`ANSWERS.md of ${ANSWERS_BRANCH} has changed: ${file}`);
        // The one line the tool itself reads: "TOOL pages=N" (the last one in the file rules, from the next pass on).
        const m = [...a.out.matchAll(/^TOOL pages=([1-6])\s*$/gm)].pop();
        if (m) { fs.writeFileSync(path.join(home, 'pages.txt'), `${m[1]}\n`); note(`ANSWERS.md says TOOL pages=${m[1]}: ${m[1]} browser(s) from the next pass on (${path.join(home, 'pages.txt')})`); }
      } else if (a.code === 0) me.answers = `fetched ${local()}; ${before === null ? 'ANSWERS.md is empty' : 'nothing new'}`;
      else me.answers = `fetched ${local()}; the branch holds no ANSWERS.md`;
    } else me.answers = `NOT FETCHED at ${local()} (${(fa.err.split('\n')[0] || 'no word').slice(0, 160)})`;
    writeStatus();
    const tree = treeOf(collect());
    git(['fetch', '-q', REMOTE, `+refs/heads/${RENDER_BRANCH}:refs/remotes/${REMOTE}/${RENDER_BRANCH}`], undefined, 90000);
    const remote = git(['rev-parse', '-q', '--verify', `refs/remotes/${REMOTE}/${RENDER_BRANCH}^{commit}`]);
    const mine = git(['rev-parse', '-q', '--verify', 'refs/ctb/pc-render^{commit}']);
    // On top of the branch as it lies remotely; where it is not there yet, on top of this PC's own last report.
    let parent = remote.code === 0 ? remote.out : mine.code === 0 ? mine.out : null;
    if (parent && mine.code === 0 && mine.out !== parent && git(['merge-base', '--is-ancestor', parent, mine.out]).code === 0) parent = mine.out;
    if (parent && git(['rev-parse', `${parent}^{tree}`]).out === tree) { if (remote.code === 0 && remote.out === parent) { me.pushed = `nothing new since the last push (${local()})`; return; } }
    const made = parent && git(['rev-parse', `${parent}^{tree}`]).out === tree ? { code: 0, out: parent } : git(['commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', `the film on the PC: ${why}, ${clock()}`]);
    if (made.code !== 0) throw new Error(`git commit-tree: ${made.err}`);
    git(['update-ref', 'refs/ctb/pc-render', made.out]);
    const pushed = git(['push', '-q', REMOTE, `${made.out}:refs/heads/${RENDER_BRANCH}`], undefined, 180000);
    me.pushed = pushed.code === 0 ? `pushed ${local()} (${why}; commit ${made.out.slice(0, 8)})` : `NOT PUSHED at ${local()} (${(pushed.err.split('\n').find((l) => l.trim()) || 'no word').slice(0, 200)}); the run goes on, and the report stays on this PC in ${report}`;
    say(`the channel: ${me.pushed}`);
  } catch (e) { me.pushed = `NOT PUSHED at ${local()} (${String(e.message || e).slice(0, 200)}); the run goes on`; say(`the channel: ${me.pushed}`); }
}

// ---- THE END OF THE RUN, in every way it can end ----
let ended = false;
async function end(stateWord, code, hands = null) {
  if (ended) return; ended = true;
  me.state = stateWord; me.hands = hands;
  if (hands) say(`NEEDS HANDS: ${hands}`);
  await step('asleep');
  me.stage = 'end';
  writeStatus();
  channel(stateWord);
  writeStatus();
  fs.rmSync(runFile, { force: true });
  say(`THE RUN ENDS: ${stateWord}`);
  process.exit(code);
}
const why = (name) => String(state(name)?.why || 'its log says why').slice(0, 2600);
const needsHands = (name) => end('NEEDS HANDS', 1, `the step ${name} stopped: ${why(name)} (its log: ${path.join(report, 'logs', `${name}-${size}.txt`)})`);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { if (child) try { child.kill(sig); } catch { /* gone */ } me.state = `STOPPED by ${sig}`; writeStatus(); fs.rmSync(runFile, { force: true }); process.exit(130); });

const timer = setInterval(() => { try { beat(); writeStatus(); if (Date.now() - lastChannel > HOUR) channel('the hour'); } catch (e) { say(`the half minute's writing failed: ${e.message}`); } }, 30000);
timer.unref?.();

/** A step that must pass: tried up to `tries` times; then the run needs hands. */
async function must(name, tries, extra = []) {
  for (let n = 1; n <= tries; n += 1) {
    if ((await step(name, extra)) === 0) { me.done.push(name); return; }
    if (n < tries) { note(`the step ${name} stopped (${why(name).slice(0, 200)}); it is tried again (${n + 1} of ${tries})`); await pause(PAUSE); }
  }
  await needsHands(name);
}
/** A step of the trial that passed at this very head and focus is not run again (the word --again runs every step). */
const passedHere = (name) => { const s = state(name); return !argv.includes('--again') && !!s?.ok && s.head === head() && (s.focus ?? 1) === focus && fs.existsSync(path.join(W, 'args.txt')); };

async function main() {
  me.state = 'RUNNING';
  say(`THE RUN BEGINS, ${local()}: ${ONE}; home ${home}; size ${size}, rate ${rate}, focus ${focus}; head ${head()}`);
  writeStatus();
  await step('clear'); // no run is alive (seen above): what a killed run left behind is ended
  await step('awake');
  await must('preflight', 2);
  // THE SITE: the kept site first (film.mjs does that in this run). A site that is not the list's sends the run to
  // the other way by itself, once; only when both ways differ does the run need hands.
  if ((await step('build')) === 0) me.done.push('build');
  else if (/IS NOT THE LIST'S/.test(why('build')) && !word('site')) {
    const other = /KEPT SITE/.test(why('build')) ? 'here' : 'remote';
    note(`the site is not the list's (${why('build').slice(0, 200)}); the other way is tried by itself: --site ${other}`);
    await must('build', 2, ['--site', other]);
  } else await must('build', 2);
  channel('the build');
  // THE CARD: the check finds the browser's words that draw; the look gate sets the card's pictures beside ours. A
  // PLAINLY BROKEN picture sends the check to the browser's next set of words, until none is left.
  if (passedHere('check') && passedHere('look')) { note('the check, the close frames and the look gate passed at this head and focus already: not run again (--again runs them)'); me.done.push('check', 'detail', 'look'); } else {
    const skip = [];
    for (let round = 1; ; round += 1) {
      await must('check', 2, skip.length ? ['--skip-words', skip.join('|')] : []);
      await step('status');
      if ((await step('detail')) === 0) me.done.push('detail'); else note(`the close frames stopped (${why('detail').slice(0, 200)}): the run goes on`);
      if ((await step('look')) === 0) { me.done.push('look'); break; }
      const l = state('look');
      const kept = (() => { try { return fs.readFileSync(path.join(W, 'args.txt'), 'utf8').trim(); } catch { return null; } })();
      if (l?.broken?.length && kept && !skip.includes(kept) && !word('words') && round < 4) { skip.push(kept); note(`THE LOOK GATE: the card's picture is plainly broken in ${l.broken.length} rows with the browser's words "${kept}"; the next set of words is tried`); continue; }
      await needsHands('look');
    }
  }
  await step('status');
  channel('the trial');
  if (passedHere('pages')) me.done.push('pages'); else if ((await step('pages')) === 0) me.done.push('pages'); else note(`the browsers' trial stopped (${why('pages').slice(0, 200)}): the draw goes with one browser`);
  await step('status');
  // THE DRAW: the same step again for as long as it brings new frames; three stops in a row with none end it.
  let idle = 0; let before = framesNow();
  for (;;) {
    const code = await step('draw');
    const now = framesNow();
    if (code === 0) { me.done.push('draw'); break; }
    idle = now.even + now.odd > before.even + before.odd ? 0 : idle + 1; before = now;
    note(`the draw stopped (${why('draw').slice(0, 240)}); ${idle ? `no new frame since the stop before (${idle} of 3)` : 'it brought new frames'}; it is taken up again`);
    if (idle >= 3) break;
    channel('the draw stopped and is taken up');
    await pause(PAUSE);
  }
  channel('the draw');
  await must('join', 2);
  if ((await step('proof')) === 0) me.done.push('proof');
  const st = readJson(path.join(W, 'status.json'));
  const whole = !!state('proof')?.ok;
  if (!me.done.includes('draw')) await end('NEEDS HANDS', 1, `the draw stopped three times in a row without a new frame: ${why('draw')}. What is drawn is joined under a name that says INCOMPLETE.`);
  // What the film was drawn FROM stands in the end line, always (decision (1259) 5): it names, it refuses nothing.
  await end(whole ? `${doneWord()} DRAWN FROM: ${st?.from || 'not named by the status'}.` : st?.missing ? `DONE BUT INCOMPLETE: ${st.missing} frames are missing; the same command draws the gaps alone and joins under the final name` : 'DONE, BUT THE PROOF IS NOT WHOLE: see the proof file', whole ? 0 : 2);
}
main().catch(async (e) => { say(`THE RUN ITSELF FAILED: ${e.stack || e}`); await end('NEEDS HANDS', 1, `tools/pc/walk.mjs itself failed: ${String(e.message || e).slice(0, 400)}. It is yours to mend; the steps can also be run in a window: node tools/pc/film.mjs film${rest.length ? ' ' + rest.join(' ') : ''}`); });
