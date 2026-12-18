#!/usr/bin/env node
// THE FILM DRAWN ON BRANDON'S PC (decisions (1027) and (1028) of Dec 17, 2026): one tool for every step, read with
// tools/pc/PC-RENDER.md. It runs with node, git and ffmpeg alone, the same file on Windows, Linux and a Mac.
//   node tools/pc/walk.mjs [--focus N]                      THE ONE COMMAND of the walk-away run (decision (1172)):
//        every step below in one run apart from the window, with a status file and the expected finish as a clock time
//   node tools/pc/film.mjs film [--focus N]                 the same steps in this very window
//   node tools/pc/film.mjs <step> --size .. --rate ..       one step by its name: awake preflight build check detail
//        look pages draw join proof asleep; ready: preflight to look; render: draw, join, asleep
//   node tools/pc/film.mjs status --size ..                 how many frames are saved, and the expected finish
//   --walk: no guard stops (each is a warning); --pass name[,name]: the guards named are warnings; --words "<words>":
//        the browser's added words; --pages N: browsers at once; --site remote|here; --software-pictures
//   node tools/pc/film.mjs sums --write <file> [--dist <folder> --commit <short hash>]   the list of the built
//        site's sums; looksums --from <folder> --write <file>: the list of the look's pictures (the remote team's)
// THE SIZE AND THE RATE: 3840 by 2160 at 60 a second are Brandon's words for this film, and stand without a word in
// the walk-away run; any other step names them (--size 1080|2160, --rate 60|30; 540 is a rehearsal's size alone).
// It draws by the lead's recorder, tools/mac/render.mjs, unedited (its sum is checked), one browser at a time, and
// ends no program but its own browser: each browser it opens carries the word --ctb-film-pass=p<number>p and is
// ended by that word alone. It edits no tracked file. All it writes lies under ~/ctb-film (or --home) and, for the
// look's software pictures, in the repo's own ignored folder out/work/pins; one more small file in node_modules
// keeps the sum of the package-lock.json it was made from.
// THE GUARDS (decision (1040), made anew by (1172)): none waits for a person. Each is a warning in the walk-away run
// or under its word --pass, else a stop that names that word. Frames lying here from another picture (another built
// site or focus) are moved aside whole, never deleted and never joined. Their test, without a card:
// node --test tools/pc/guards.test.mjs
// NOT RUN ON WINDOWS: UNKNOWN there until the PC's agent runs it. MEASURED on Linux: see PC-RENDER.md, section 7.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const WIN = process.platform === 'win32';
const argv = process.argv.slice(2);
const stepAsked = argv[0] || '';
const word = (name, fallback = null) => { const i = argv.indexOf(`--${name}`); return i > 0 && argv[i + 1] ? argv[i + 1] : fallback; };
// THE WALK-AWAY RUN (decisions (1172) and (1175), Dec 17, 2026, on Brandon's word of 9:34 PM MST that day: the PC's
// agent must be able to unblock itself, and nobody is asked on the way). NO STOP OF THIS TOOL WAITS FOR A PERSON.
// Every guard is one of two things:
//   soft(name, ...): a WARNING, written to the log and to <home>/warnings.txt, and the tool goes on, whenever the
//     run is the walk-away run (--walk, which tools/pc/walk.mjs gives) or the guard is named by --pass name[,name]
//     (--pass all: every one). Without either it is a stop that names that very word as its way round.
//   die(...): a stop where nothing can be drawn as things are (no ffmpeg, no browser that draws). Its text says
//     what is known; the one who runs this may mend, replace or go round anything of tools/pc or the recorder.
const WALK = argv.includes('--walk') || stepAsked === 'film'; // film: every step in this very window, as the walk-away run does them
const PASSED = new Set(String(word('pass', '') || '').split(',').map((t) => t.trim()).filter(Boolean));

// THE FILM'S WORDS: one line, set by the lead. Decision (832)'s: all, nearneedle, quietbud, twigbrown. At the
// fifty-eighth cut nearneedle alone stands outside the word all; the others are named beside it and change nothing.
// Decision (1103), point 2: farfresh beside them. With it the lamps' far light is made again on every film frame,
// so a frame is its own in any order and after any restart (without it the far light is made once a look and then
// only scaled: a frame begun in the middle of a look was not the frame of a run). It stands outside the word all.
const LOOK = 'all,nearneedle,quietbud,twigbrown,farfresh';
const FRAMES = 4080; // the film on the grid of 60 a second
// The film's spans on the grid of 60, in the film's order, the end not drawn; n near (the lens close), w wide.
const SPANS = 'n:0:240 w:240:720 n:720:840 w:840:960 n:960:1200 w:1200:1680 n:1680:1920 w:1920:2880 n:2880:3120 w:3120:3360 n:3360:3428 w:3428:3885 n:3885:4080'.split(' ').map((s) => s.split(':')).map(([kind, a, b]) => ({ kind, a: Number(a), b: Number(b) }));
// THE DRAW BY SHOTS (decision (1100)). A frame drawn alone is not always the frame of a run: in S14 a frame begun
// in the middle of the shot differs from the same frame of a run begun at the shot's first frame (measured Dec 17,
// 2026; the cause is not known). So the long draw goes by units, each one shot's even frames or its odd frames,
// each a fresh browser begun at its shot's first frame, and a unit's frames enter the frames folder only when the
// unit was drawn whole in one run. The shots are read from cut/shots.json.
// SHOTS_IN_STEPS_OF_1: shots drawn as ONE unit, even and odd frames together in steps of 1, by their codes as in
// cut/shots.json (as ['S14']). Set by the lead. Empty: every shot is an even unit and an odd unit.
// Under the draw by spans (decision (1117)) a shot named here is ONE pass in steps of 1 too, straight into the frames
// folder before any span; the spans then draw only what is not saved. Empty: the spans draw exactly as before.
const SHOTS_IN_STEPS_OF_1 = [];
// How often a unit is drawn before it is set aside, and the free disk under which nothing more is drawn.
const UNIT_TRIES = 3;
// THE BOUND OF ONE FRAME (decisions (1244), (1248) and (1249), Dec 18, 2026). The recorder gives one frame 4 minutes
// (its CTB_CALL_MS) and tried it again with the same bound, so a frame that needs longer on this card was never
// drawn. This tool gives the recorder the bound itself: 4 minutes at a pass's first try (3 tries of a frame and one
// more in a fresh browser, as the recorder always did), 12 at the second try, 36 at the third and in the sweep (ONE
// try of a frame at these, by the recorder's word CTB_FRAME_TRIES). A bound set by hand stands at every try:
// --frame-min N (minutes), or CTB_CALL_MS (milliseconds) in the environment. NOT RUN on a card.
const FRAME_MIN = [4, 12, 36];
const FRAME_MIN_BY_HAND = (() => { const n = word('frame-min') !== null ? Number(word('frame-min')) : process.env.CTB_CALL_MS ? Number(process.env.CTB_CALL_MS) / 60000 : NaN; return Number.isFinite(n) && n > 0 ? n : null; })();
const boundMin = (attempt = 1) => FRAME_MIN_BY_HAND ?? FRAME_MIN[Math.min(Math.max(attempt, 1), FRAME_MIN.length) - 1];
const boundsSaid = () => { const [a, b, c] = [1, 2, 3].map(boundMin); return `THE BOUND OF ONE FRAME${FRAME_MIN_BY_HAND ? ' (SET BY HAND, the same at every try)' : ''}: ${a} minutes at a pass's first try (3 tries and one more in a fresh browser), ${b} at the second and ${c} at the third and in the sweep (one try each). THE WORST CASE of one frame that never ends: ${4 * a} + ${b} + ${c} + ${c} = ${4 * a + b + c + c} minutes; the draw then goes on without it and the film is joined under a name that says INCOMPLETE. The bounds are yours to change: --frame-min N gives every try N minutes. Each frame's seconds, and each frame that did not end within its bound: ${path.join(W, 'log', 'frame-seconds.txt')}`; };
const LEAST_GB = Number(word('least-gb', 10)); // --least-gb N: the free disk kept, in GB (10)
// THE DRAW BY SPANS: the draw as it was before decision (1100), by the 13 spans above, left whole. Its risk: a
// draw begun again by it begins at the first missing frame, in the middle of a shot.
// WHICH DRAW STANDS WITHOUT A WORD: one word here, 'shots' or 'spans', set by the lead (decision (1103), point 4).
// Either way the other is one word on the command line: --by-spans or --by-shots.
// RULED in decision (1130), Dec 17, 2026: 'spans', and the list above EMPTY. Why: the real recorder has never run
// under the draw by shots, and the move of a unit's files on Windows is unread; by spans a frame goes straight into
// the frames folder. The draw by shots stays whole, one word away (--by-shots).
const DRAW_BY = 'spans';
if (DRAW_BY !== 'shots' && DRAW_BY !== 'spans') throw new Error(`DRAW_BY is ${DRAW_BY}: it is shots or spans`);
if (argv.includes('--by-spans') && argv.includes('--by-shots')) { console.error('STOPPED: --by-spans and --by-shots are both given: give one'); process.exit(1); }
const BY_SPANS = argv.includes('--by-spans') || (DRAW_BY === 'spans' && !argv.includes('--by-shots'));
// THE FOCUS (decision (1158), Dec 17, 2026): ONE number from 0 to 1 by the word --focus, for the shots whose focus blur
// the cut bounds (cut/shots.json, lens.blur: S01 and S06 at 0.0167; S04, S10, S15 and S16 at 0.03). 1, or no word:
// NOTHING is added, and every address is the one of the commit b6bc1780, character for character. Any other number:
// each pass of the final tier that lies in those shots gets the address's word blur= the shot's own bound times the
// number (0: no focus blur at all), which the page reads in place of the cut's (src/film/lens.ts,
// filmLensFromAddress). The app, its build, the list of sums and the pins are untouched; a shot with no bound in the
// cut (S19 and S21 blur by their own lens) gets no word. The check, the close frames and the frames of the long draw
// each keep the number they were drawn with, and the draw stops at another. Its test, without a card:
// node --test tools/pc/guards.test.mjs. NOT RUN with the real recorder on a card, on Windows or at 3840x2160.
const focusSaid = argv.includes('--focus') ? String(word('focus', '')) : null;
const FOCUS = focusSaid === null ? 1 : /^(?:1(?:\.0{1,3})?|0(?:\.\d{1,3})?)$/.test(focusSaid) ? Number(focusSaid) : NaN;
const focusFault = () => (Number.isNaN(FOCUS) ? `--focus takes ONE number from 0 to 1, with at most three places after the point: 1 (the focus blur of the close shots as it stands, the same as no word), 0.5 (half of it), 0 (none). It was given "${focusSaid}". Nothing is done.` : null);
// The trial: a name, the first frame, the first not drawn, the step, a T4 card's seconds a frame at 1920 by 1080.
const TRIAL = 'shot1:60:121:60:13.0 S06:1050:1141:90:13.0 L3:2924:2941:16:12.3 L4twinkle:3014:3017:2:42.4 S10:1830:1833:2:7.6 S21:4000:4003:2:16.7 wide:2664:2667:2:1.19'.split(' ').map((s) => s.split(':')).map(([name, a, b, c, card]) => ({ name, a: Number(a), b: Number(b), c: Number(c), card: Number(card) }));
const NAME = 'Christmas Tree Builder';
const RECORDER = path.resolve(word('recorder', path.join(repo, 'tools', 'mac', 'render.mjs'))); // --recorder <file>: another recorder (a mended copy, a rehearsal's)
const RECORDER_SUM = 'ffef789c717c4a65041e680276efea0c34b0cde3b1ac09384146c467816b52c1';
const SIZES = { 540: { format: 'preview', res: '960x540', mb: 0.05, said: 'A REHEARSAL\'S SIZE ALONE: no film of ours is this size' }, 1080: { format: 'hd', res: '1920x1080', mb: 3.8, said: 'MEASURED on a card\'s frames of Dec 16: 3.74 to 3.96 MB' }, 2160: { format: 'uhd', res: '3840x2160', mb: 15, said: 'an ESTIMATE, four times the pixels; the check measures it' } };
// The look gate's floors: a STATED guide, never measured on a graphics card.
const FLOOR_WHOLE = 30;
const FLOOR_SQUARE = 20;
// Under this as a whole a picture counts as PLAINLY BROKEN (a floor STATED by us, never measured on a card).
const FLOOR_BROKEN = 15;
const meanOf = (data) => { let t = 0; for (let i = 0; i < data.length; i += 1) t += data[i]; return data.length ? t / data.length : 0; };
// The browser's added words that are tried, in this order; the first that draws by the card is kept.
const TRIES = WIN ? ['--use-angle=d3d11', '--use-angle=gl', 'none'] : process.platform === 'darwin' ? ['--use-angle=metal', '--use-angle=gl', 'none'] : ['none', '--use-angle=vulkan'];

const sizeAsked = word('size') || (WALK ? '2160' : null);
const rateAsked = word('rate') || (WALK ? '60' : null);
const home = path.resolve(word('home', path.join(os.homedir(), 'ctb-film')));
// --home AS IT WAS READ. Two faults of the typing are known by their marks and stopped before a folder is made:
// a double quote inside it (PowerShell: a backslash before the closing quote ate the words after it), and a drive
// letter with no slash after it (Git Bash: an unquoted backslash was lost, D:\films became D:films).
const homeFault = () => {
  const given = word('home');
  if (given && given.includes('"')) return `--home was read as ${given}: a backslash stood before the closing quote and ate the words after it. Type the folder with forward slashes (D:/folder), or in double quotes with no backslash at its end.`;
  if (given && /^[A-Za-z]:[^\\/]/.test(given)) return `--home was read as ${given}: a backslash was lost on the way (in Git Bash an unquoted backslash is). Type the folder with forward slashes (D:/folder), or in double quotes with no backslash at its end.`;
  return null;
};
const report = path.join(home, 'report');
// THE WORD --own-picture (decision (1061), 4): rows of the look gate, each by the name the gate prints for it
// (f599-all-preview), with commas between. A row so named is set beside THIS PC'S OWN SOFTWARE PICTURE instead of
// the picture drawn remotely, under the same floors. It is another reference, never a skipped check, and there is
// no word for all rows. Whoever runs the tool may give it and writes down why. Without it nothing here acts.
const ownGiven = argv.includes('--own-picture');
const ownAsked = ownGiven ? String(word('own-picture', '')).split(',').map((t) => t.trim()).filter((t) => t && !t.startsWith('--')) : [];
const tagOf = (p) => `f${p.frame}${p.look ? '-' + p.look.replace(/[^a-z0-9]+/gi, '-') : ''}-${p.tier}`;
const ownFault = () => {
  if (!ownGiven) return null;
  if (!['look', 'ready'].includes(stepAsked)) return `--own-picture is read by the look gate alone (the steps look and ready); the step ${stepAsked} does not read it. Nothing is done.`;
  let tags = [];
  try { tags = JSON.parse(fs.readFileSync(path.join(repo, 'cut', 'pins.json'), 'utf8')).pins.map((p) => tagOf(p)); } catch { return '--own-picture: cut/pins.json could not be read, so no row can be named. Nothing is done.'; }
  if (!ownAsked.length) return `--own-picture names rows of the look gate, each by the name the gate prints, with commas between (as --own-picture ${tags[0] || 'f599-all-preview'}); it was given none. There is no word for all rows. Nothing is done.`;
  const strange = ownAsked.filter((t) => !tags.includes(t));
  if (strange.length) return `--own-picture names ${strange.join(', ')}: none of the ${tags.length} rows of the look gate (${tags.join(', ')}). Nothing is done.`;
  return null;
};
const S = SIZES[sizeAsked] || null;
const W = S ? path.join(home, sizeAsked) : null;
const MARK = `ctb-film-pass=p${process.pid}p`;
// THE SITE BY THE SECOND WAY (decision (1052)): --site remote. The build drawn remotely lies, file for file, in one
// commit of the branch named in tools/pc/site.json; that file names the commit by its 40 letters, never the
// branch's moving head. The files are taken out of git as they lie there and each is held against the list of sums.
const SITE_FILE = path.join(repo, 'tools', 'pc', 'site.json');
const siteAsked = word('site');
const FETCHED = 'FETCHED: THE REMOTE BUILD\'S OWN FILES';
const BUILT_HERE = 'BUILT ON THIS PC';

let logFile = null;
const clock = () => new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
const say = (...a) => { const line = a.join(' '); console.log(line); if (logFile) fs.appendFileSync(logFile, line + '\n'); };
class Stop extends Error {}
const die = (text, facts = null) => { const e = new Stop(text); e.facts = facts; throw e; }; // facts: what the step's record keeps beside the stop
/** A warning: said, and kept one line each in <home>/warnings.txt, which the status file shows. */
function warn(name, text) {
  say(`WARNING (${name}): ${text}`);
  try { fs.mkdirSync(home, { recursive: true }); fs.appendFileSync(path.join(home, 'warnings.txt'), `${clock()} | ${name} | ${tilde(String(text)).replace(/\s+/g, ' ').slice(0, 600)}\n`); } catch { /* the warning is in the log all the same */ }
}
/** A guard that never waits for a person: passed with a warning in the walk-away run or by its word; else a stop that names the word. */
function soft(name, text, facts = null) {
  if (WALK || PASSED.has(name) || PASSED.has('all')) { warn(name, `${text} PASSED ${WALK && !PASSED.has(name) ? 'by the walk-away run' : `by the word --pass ${name}`}: the tool goes on.`); return; }
  die(`${text} THE WAY ROUND, yours to take without asking anyone: the same command with --pass ${name} (it is logged as a warning and the tool goes on).`, facts);
}
/** A guard of THE PICTURE ITSELF (the pinned commit's built site): the walk-away run does not pass it by itself, and neither does --pass all. Its own word alone does, and the text says what that word gives up. */
function hard(name, text, facts = null) {
  if (PASSED.has(name)) { warn(name, `${text} PASSED by the word --pass ${name}: the tool goes on, and what it draws is NOT the pinned commit's picture.`); return; }
  die(`${text} This guard holds the picture itself, so the tool does not pass it by itself. WHAT YOU MAY DO, alone and without asking anyone, in this order: (1) the other way named above; the walk-away run has tried it by itself already. (2) See whether a newer kept site is named: git fetch origin, then read tools/pc/site.json of the commit you were given; fetch its one branch alone and shallow. (3) Read the file of the names that differ: where you can say why they differ (line endings, a counter, a file of this PC), mend that and run the build again; or take the sums anew from the site built here (node tools/pc/film.mjs sums --write tools/pc/dist-sums.json) and write into CHANGES.md which names differed and why. (4) Go on as it is: the same command with --pass ${name}. The film is then drawn from this site, and its report says it is not proven to be the pinned commit's picture.`, facts);
}
const sum = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const frameFile = (n) => path.join(W, 'frames', `f${String(n).padStart(5, '0')}.png`);
const freeGb = () => { fs.mkdirSync(home, { recursive: true }); const s = fs.statfsSync(home); return Math.floor((Number(s.bavail) * Number(s.bsize)) / 107374182.4) / 10; };
const framesOf = (rate) => (rate === 60 ? FRAMES : FRAMES / 2);
const FILMS_GB = sizeAsked === '540' ? 0.1 : 2;
// THE TWO STOPS THAT NO WORD PASSES (the disk under its floor; a card that draws under no set of words): each names
// the ways we know, and whoever runs this mends it by their own wits. No stop of these waits for a person.
const diskWays = () => `WAYS TO MEND IT, yours to choose (write the one taken into CHANGES.md): (1) another drive: the same command with --home <a folder on a drive with room>; what is drawn already (${S ? path.join(home, sizeAsked) : home}) may be moved there whole first, and the run goes on at the first missing frame; (2) the run's own files it needs no longer: ${S ? path.join(home, sizeAsked, 'check') : 'check'} and ${S ? path.join(home, sizeAsked, 'pages') : 'pages'} once the check, the look gate and the browsers' trial have passed (trial frames only), the folders broken and again beside them, and any folder aside-* of older frames; (3) a lower floor with --least-gb N, where what is still to draw fits (a frame is about ${S ? S.mb : '?'} MB). Nothing outside this folder and the repository's folder is deleted to make room. Then the same command. IF NONE SERVES: the run ends here; write into CHANGES.md what was tried and the one step that is left, in words read in a minute. Nobody is asked and nobody is waited for.`;
const cardWays = () => `WAYS TO MEND IT, yours to choose (write the one taken into CHANGES.md): (1) other words for the browser: --words "--use-angle=d3d11 --disable-gpu-watchdog", or any set of your own; (2) another installed browser: a copy of the recorder whose one line chromium.launch says channel: 'chrome' or channel: 'msedge', named with --recorder <the copy>; (3) fewer pages: --pages 1; (4) a restart of the browser: end every chrome and chromium process, then the same command; (5) the card's driver, Windows' graphics setting for the browser (high performance), and a remote-desktop session, which hides the card: leave it; (6) the recorder itself. Then the same command. IF NONE SERVES: the run ends here; write into CHANGES.md what was tried and the one step that is left, in words read in a minute. Nobody is asked and nobody is waited for.`;
const needGb = (rate) => Math.ceil(((framesOf(rate) * S.mb) / 1024 + LEAST_GB + FILMS_GB) * 10) / 10;

/** One program run to its end: its exit code and what it said. A .cmd of Windows (npm, npx) needs the shell. */
function run(cmd, args, opts = {}) {
  const shell = WIN && /^(npm|npx)$/.test(cmd);
  const how = { cwd: opts.cwd || repo, env: { ...process.env, ...(opts.env || {}) }, encoding: opts.raw ? 'buffer' : 'utf8', maxBuffer: 1024 * 1024 * 1024, shell, input: opts.input, windowsHide: true };
  // Under the shell the words go as one line (they hold no space and no sign of the shell's): Node warns, from
  // version 24 (DEP0190), when a list of words is given beside shell: true, and joins them by spaces just so.
  const r = shell ? spawnSync([cmd, ...args].join(' '), how) : spawnSync(cmd, args, how);
  const out = opts.raw ? r.stdout : `${r.stdout || ''}${r.stderr || ''}`;
  if (opts.log) fs.appendFileSync(opts.log, `\n$ ${cmd} ${args.join(' ')}\n${opts.raw ? '' : out}\nexit ${r.status ?? r.signal ?? r.error?.message}\n`);
  // STOPPED BY THE KEY: Ctrl+C reaches the child that is running, and this tool waits inside it, so the tool's own
  // signal is never heard while it works (MEASURED on Linux: the child ended, the tool went on to its next child).
  // So a child that was ended by the key ends the tool: SIGINT or SIGTERM where signals are, and on Windows the
  // exit code 0xC000013A, STATUS_CONTROL_C_EXIT, "the application terminated as a result of a CTRL+C".
  if (!ending && (r.signal === 'SIGINT' || r.signal === 'SIGTERM' || r.status === 0xC000013A)) stopped();
  return { code: r.status ?? 1, out, error: r.error ? String(r.error.message) : null };
}
const first = (text) => String(text || '').split(/\r?\n/).find((l) => l.trim()) || '';

const stateFile = path.join(report, 'state.json');
const readState = () => { try { return JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch { return {}; } };
// What a step has written into its record in THIS run: a stop after it keeps those facts beside the stop (the look
// gate's rows, the trial's table), where before the stop's record replaced them and the report showed none.
const keptNow = {};
function keep(step, facts) {
  keptNow[step] = facts;
  const s = readState();
  s[`${step}${S ? '-' + sizeAsked : ''}`] = { at: clock(), head: fullHead(), ...(FOCUS !== 1 ? { focus: FOCUS } : {}), ...facts };
  fs.mkdirSync(report, { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify(s, null, 1) + '\n');
}

/** Ctrl+C, or an end asked from outside: the browser of this run is ended, the frames saved stay, and it says how to go on. */
let ending = false;
function stopped() {
  if (ending) process.exit(130);
  ending = true;
  endBrowser();
  say(`STOPPED by the key, ${clock()}. Nothing is lost: the same command goes on where it left.`);
  sleepLeft();
  process.exit(130);
}
/** When the tool ends before its end and the PC's sleep was set to never by it: said, with the one command that puts it back. */
function sleepLeft() {
  const file = path.join(home, 'sleep-before.txt');
  if (fs.existsSync(file)) say(`THE PC'S SLEEP ON MAINS STAYS SET TO NEVER (its old value, ${fs.readFileSync(file, 'utf8').trim()} s, is kept in ${file}). The same command sets nothing twice. If the film is not to go on now, put it back: node tools/pc/film.mjs asleep`);
}

/** Ends the browsers of this run alone, by the word they carry; `all`: those of any run of this tool (a run that was killed leaves its own behind). */
function endBrowser(all = false) {
  const mark = all ? 'ctb-film-pass=p' : MARK;
  if (WIN) run('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*${mark}*' -and $_.Name -notlike 'powershell*' -and $_.Name -notlike 'pwsh*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`]);
  else run('pkill', ['-9', '-f', mark]);
}
/** The step clear: the browsers a killed run of this tool left behind are ended, by the tool's own word alone. Only for a moment when no run is alive (walk.mjs sees to that). */
function clear() { endBrowser(true); say('the browsers a killed run of this tool may have left behind are ended (those carrying the word --ctb-film-pass alone; no other program)'); }


/** The shots of the cut on the film's frames, each with the bound the cut puts on its focus blur (null: none); null when the cut could not be read so. */
function boundsOfCut() {
  try {
    const file = JSON.parse(fs.readFileSync(path.join(repo, 'cut', 'shots.json'), 'utf8'));
    const by = FRAMES / Number(file.frames);
    const shots = file.shots.map((x) => ({ code: String(x.code), a: Number(x.f0) * by, b: Number(x.f1) * by, blur: x.lens && x.lens.blur !== undefined ? Number(x.lens.blur) : null }));
    if (!shots.length || shots.some((x) => !Number.isInteger(x.a) || !Number.isInteger(x.b) || x.b <= x.a || (x.blur !== null && !(x.blur > 0 && x.blur <= 0.25)))) return null;
    return shots;
  } catch { return null; }
}
const boundAt = (blur, f) => Number((blur * f).toFixed(6));
/** What a pass of the film's own address gains by the FOCUS: nothing at 1 and nothing in shots with no bound; else the word blur. */
function focusWord(from, to) {
  if (FOCUS === 1) return '';
  const shots = boundsOfCut();
  if (!shots) die(`THE FOCUS ${FOCUS}: cut/shots.json could not be read with its shots and their bounds, so no pass can be given its focus. Yours to mend.`);
  const inPass = shots.filter((x) => x.a < to && x.b > from);
  const bounds = [...new Set(inPass.map((x) => x.blur))];
  if (bounds.every((b) => b === null)) return '';
  if (bounds.length !== 1) die(`THE FOCUS ${FOCUS}: the pass from ${from} to ${to} crosses shots whose focus blur has different bounds (${inPass.map((x) => `${x.code} ${x.blur ?? 'none'}`).join(', ')}), and a pass has one address. Yours to mend.`);
  return `&blur=${boundAt(bounds[0], FOCUS)}`;
}
/** One line: the focus in force and the bound each bounded shot is drawn with. */
function focusLine(f = FOCUS) {
  const shots = boundsOfCut();
  const each = shots ? shots.filter((x) => x.blur !== null).map((x) => `${x.code} ${boundAt(x.blur, f)}`).join(', ') : 'NOT READ (cut/shots.json could not be read)';
  return `focus ${f}${f === 1 ? ' (as the cut has it: no word is added to any address)' : f === 0 ? ' (NO focus blur in these shots)' : ` (the cut's bound times ${f}, by the address's word blur)`}; the most focus blur each of these shots is drawn with, a share of the frame's width: ${each}; every other shot as it was`;
}

/**
 * THE SECONDS OF EVERY FRAME (decision (1244) 1 (ii), (iii)): one line a frame in SIZE/log/frame-seconds.txt. A frame
 * that did not end within its bound is named in the log with its number, its shot and its bound. After the first 30
 * frames of the draw, ONE line: the mean, the slowest, and the hours the whole film takes at that pace, an ESTIMATE.
 * The tool waits inside a pass, so the line is written when the pass ends in which the thirtieth frame was drawn.
 */
let shotsRead;
const shotOfFrame = (n) => ((shotsRead ??= boundsOfCut() || []).find((x) => n >= x.a && n < x.b)?.code || 'shot not known');
function frameLog(label, record, more = {}) {
  const file = path.join(W, 'log', 'frame-seconds.txt');
  const min = boundMin(more.attempt || 1);
  const by = !more.query || /(^|&)fps=60(&|$)/.test(more.query) ? 1 : 2; // a frame of an address without fps=60 is counted on the grid of 30
  const shot = (n) => shotOfFrame(n * by);
  const rows = record?.rows || [];
  const secs = (x) => ((x.drawMs || 0) + (x.saveMs || 0)) / 1000;
  if (rows.length) fs.appendFileSync(file, rows.map((x) => `${clock()} | ${label} | frame ${x.n} | ${shot(x.n)} | draw ${((x.drawMs || 0) / 1000).toFixed(1)} s | save ${((x.saveMs || 0) / 1000).toFixed(1)} s | bound ${min} min\n`).join(''));
  const past = new Map();
  for (const e of record?.errors || []) { const m = /frame (\d+) did not end in \d+ ms/.exec(String(e)); if (m) past.set(Number(m[1]), (past.get(Number(m[1])) || 0) + 1); }
  for (const [n, times] of past) {
    const line = `FRAME ${n} (${shot(n)}) DID NOT END WITHIN ITS BOUND of ${min} minutes, ${times} time${times === 1 ? '' : 's'}, in the pass ${label}${rows.some((x) => x.n === n) ? '; a later try of the same pass drew it' : ''}. Slow or stuck is NOT KNOWN from this line alone: if a later try with a longer bound draws it, it was slow, and its seconds stand in ${file}.`;
    say(line); fs.appendFileSync(file, `${clock()} | ${label} | ${line}\n`);
    // For the status (decision (1282), 2): how often a frame of the draw was ended by its bound, and the newest.
    if (/^(even|odd|both|sweep)-/.test(label)) { const bf = path.join(W, 'bound.json'); let b = {}; try { b = JSON.parse(fs.readFileSync(bf, 'utf8')); } catch { /* the first */ } fs.writeFileSync(bf, JSON.stringify({ times: (b.times || 0) + times, frame: n * by, shot: shot(n), min, pass: label })); }
  }
  if (!/^(even|odd|both|sweep)-/.test(label) || !rows.length) return;
  const paceFile = path.join(W, 'pace.json');
  let p; try { p = JSON.parse(fs.readFileSync(paceFile, 'utf8')); } catch { p = { n: 0, sum: 0, slow: null, said: null }; }
  if (p.said) return;
  const pages = more.pages || 1;
  for (const x of rows) { p.n += 1; p.sum += secs(x) / pages; p.drawings = (p.drawings || 0) + (Number(x.samples) || 0); p.pages = pages; if (!p.slow || secs(x) > p.slow.s) p.slow = { n: x.n, s: secs(x), shot: shot(x.n) }; }
  fs.writeFileSync(paceFile, JSON.stringify(p) + '\n');
}
/**
 * THE PACE, said once, when the status is written after the pass in which the thirtieth frame of the draw was drawn:
 * the mean and the slowest frame as measured, and the finish BY THE DRAWINGS TO COME (decision (1259) 3). The mean
 * times the frames is NOT said: the film's first shots take 256 drawings a frame and the film's mean is 102, so it
 * would say about two and a half times too many hours.
 */
function paceSay(e, finishSaid) {
  const paceFile = path.join(W, 'pace.json');
  let p; try { p = JSON.parse(fs.readFileSync(paceFile, 'utf8')); } catch { return; }
  if (p.said || !(p.n >= 30)) return;
  const hours = e.frames === 0 || e.left > 0 ? `${(e.left / 3600).toFixed(1)} hours of drawing still to come` : 'the hours still to come NOT KNOWN YET';
  p.said = `THE PACE AFTER THE FIRST ${p.n} FRAMES OF THE DRAW, ${S.res}: the mean ${(p.sum / p.n).toFixed(1)} s a frame (draw and save${p.pages > 1 ? `, ${p.pages} browsers at once` : ''}), the slowest ${p.slow.s.toFixed(1)} s (frame ${p.slow.n}, ${p.slow.shot})${p.drawings > 0 ? `; ${p.drawings} drawings, ${(p.sum / p.drawings).toFixed(3)} s a drawing` : ''}. These are frames of the film's first shots, which are drawn the most times over: the mean times the film's frames would say far too much, and is not said. BY WHAT IS STILL TO DRAW: ${hours}; EXPECTED FINISH ${finishSaid}. An ESTIMATE. (Written ${clock()}.)`;
  say(p.said);
  fs.writeFileSync(paceFile, JSON.stringify(p) + '\n');
}

/** One pass of the recorder: what its record says. */
function pass(label, from, to, step, outDir, words, more = {}) {
  fs.mkdirSync(path.join(W, 'rec'), { recursive: true });
  fs.mkdirSync(path.join(W, 'log'), { recursive: true });
  const rec = path.join(W, 'rec', `${label}-${Date.now()}.json`);
  const env = { CTB_DIST: path.resolve(word('dist', path.join(repo, 'dist'))), // --dist <folder>: a rehearsal's word (another site than the one built)
     CTB_OUT: outDir, CTB_REC: rec, CTB_TIER: more.tier || 'final', CTB_QUERY: more.query || `format=${S.format}&scene=blockout&look=${LOOK}&fps=60${focusWord(from, to)}`, CTB_FROM: String(from), CTB_TO: String(to), CTB_STEP: String(step), CTB_PAGES: String(more.pages || 1), CTB_BLOCK: (more.pages || 1) > 1 ? '4' : '8', CTB_ARGS: `${words} --${MARK}`.trim(), CTB_LABEL: label, CTB_CALL_MS: String(Math.round(boundMin(more.attempt || 1) * 60000)), ...((more.attempt || 1) > 1 && !process.env.CTB_FRAME_TRIES ? { CTB_FRAME_TRIES: '1' } : {}), CTB_EXPECT_FRAMES: String(more.expect || FRAMES), DEBUG: 'pw:browser' };
  const r = run(process.execPath, [RECORDER], { env, log: path.join(W, 'log', `${label}.log`) });
  endBrowser();
  let record = null;
  try { record = JSON.parse(fs.readFileSync(rec, 'utf8')); } catch { /* no record */ }
  const rows = record?.rows || [];
  try { if (!more.tier && !more.query) holdCounts(label, rows); } catch { /* the finish then goes by what it has */ }
  try { frameLog(label, record, more); } catch (e) { say(`(the frames' seconds could not be written: ${String(e.message || e).slice(0, 200)}; the draw goes on)`); }
  const mean = (k) => (rows.length ? rows.reduce((a, x) => a + (x[k] || 0), 0) / rows.length / 1000 : 0);
  return { code: r.code, renderer: String(record?.renderer || 'none'), drawn: rows.length, draw: mean('drawMs'), save: mean('saveMs'), samples: rows.map((x) => (x.samples == null ? '?' : x.samples)).join(','), lost: record?.lostContexts || 0, reopened: record?.reopened || 0, errors: (record?.errors || []).length, firstError: String((record?.errors || [])[0] || (record ? '' : first(r.out))).slice(0, 260) };
}

function needSize() {
  if (!S) die('name the size: --size 1080 (1920 by 1080) or --size 2160 (3840 by 2160). Brandon\'s word for this film: 3840 by 2160.');
  for (const d of ['frames', 'rec', 'log', 'out', 'check']) fs.mkdirSync(path.join(W, d), { recursive: true });
}
function needRate() {
  if (rateAsked !== '60' && rateAsked !== '30') die('name the rate: --rate 60 or --rate 30. Brandon\'s word for this film: 60 a second.');
  return Number(rateAsked);
}

function preflight() {
  needSize();
  const rate = needRate();
  say(`=== PREFLIGHT, ${clock()} ===`);
  say(`machine: ${os.type()} ${os.release()} ${os.arch()}; ${os.cpus()[0]?.model || 'processor unknown'}, ${os.cpus().length} threads; memory ${Math.round(os.totalmem() / 1073741824)} GB`);
  if (WIN) {
    say('graphics (Windows\' own list):');
    say(run('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_VideoController | ForEach-Object { $_.Name + ' | driver ' + $_.DriverVersion }"]).out.trim() || '  not read');
    // Shown on the screen alone, never written to a log or the report: the repository is public.
    console.log('the eight programs with the most processor seconds so far (none is ended; another render here makes the check\'s seconds worth little; this list is written nowhere):');
    console.log(run('powershell', ['-NoProfile', '-Command', 'Get-Process | Sort-Object CPU -Descending | Select-Object -First 8 | ForEach-Object { "{0,10:N0} s  {1}" -f $_.CPU, $_.ProcessName }']).out.trim());
  } else {
    console.log('the eight busiest programs now (share of one core, name); none is ended; this list is written nowhere:');
    console.log(run('sh', ['-c', 'ps -Ao pcpu,comm | sort -rn | head -8']).out.trim());
  }
  say(`the film's folder: ${home}${word('home') ? ` (--home, given as ${word('home')})` : ' (ctb-film in the user\'s own folder; --home <folder> names another)'}`);
  const major = Number(process.versions.node.split('.')[0]);
  say(`node: v${process.versions.node}`);
  if (major < 20) die(`THIS NODE IS v${process.versions.node}. The tool wants Node 20 or newer (it was built and run on 20.20.2). To get it, yours to do without asking anyone: winget install OpenJS.NodeJS.22 (or OpenJS.NodeJS.20; off Windows, from nodejs.org), then a new window and the same command.`); // one plain line: which Node, and how to get it (decision (1278), 4)
  const git = run('git', ['--version']);
  if (git.code !== 0) die('git is not installed');
  // The fallback of PC-RENDER.md, section 6 (git sparse-checkout set --cone) is in Git's own page from 2.35.0 on.
  const gv = /(\d+)\.(\d+)/.exec(git.out); const gitOld = gv ? Number(gv[1]) < 2 || (Number(gv[1]) === 2 && Number(gv[2]) < 35) : false;
  if (gitOld) say(`THIS GIT IS OLDER THAN 2.35 (${first(git.out)}): the fallback of PC-RENDER.md, section 6 (a checkout without out/status) is not open with it; the first way, core.longpaths, is`);
  const head = run('git', ['rev-parse', 'HEAD']).out.trim();
  const all = run('git', ['status', '--porcelain', '--untracked-files=no']).out.split(/\r?\n/).filter(Boolean);
  // This tool alone may be mended on the PC, for a Windows fault (the prompt, tools/pc/PROMPT.md): that is said, not stopped.
  const mended = all.filter((l) => /^ M "?tools\/pc\/film\.mjs"?$/.test(l));
  const changed = all.filter((l) => !mended.includes(l));
  if (mended.length) say('tools/pc/film.mjs IS CHANGED ON THIS PC (yours to change): write into CHANGES.md which lines and why (report/NOTES.md)');
  const crlf = run('git', ['config', '--get', 'core.autocrlf']).out.trim() || 'not set';
  say(`${first(git.out)}; repo head: ${head}; tracked files changed: ${changed.length}; core.autocrlf: ${crlf}; core.longpaths: ${run('git', ['config', '--get', 'core.longpaths']).out.trim() || 'not set'}`);
  // A SPARSE CHECKOUT (the fallback of PC-RENDER.md, section 6, where the long names cannot be written): said in one
  // line, never a stop. This tool opens no file of out/status; the build's list and the recorder's sum judge the rest.
  if (run('git', ['config', '--get', 'core.sparseCheckout']).out.trim() === 'true') {
    const left = run('git', ['ls-files', '-t']).out.split(/\r?\n/).filter((l) => l.startsWith('S ')).map((l) => l.slice(2).replace(/^"/, ''));
    const other = left.filter((f) => !f.startsWith('out/status/'));
    say(`the checkout is sparse: ${left.length} tracked files are left out of the folder, ${left.length - other.length} of them in out/status, which no step needs${other.length ? `; ${other.length} LIE ELSEWHERE (the first: ${other[0]}): say so in your report` : ''}`);
  }
  // Windows allows 260 letters for a whole path and Git for Windows keeps longer ones off by default
  // (core.longpaths): the status pictures in out/ have longer names, and a clone without that word leaves them out.
  const gone = changed.filter((l) => /^.D /.test(l) || /^D. /.test(l));
  if (changed.length && !run('git', ['ls-files']).out.trim()) die('git knows no file in this folder (git ls-files prints nothing): the clone\'s checkout failed, on Windows most likely with the words Filename too long. Discard nothing here: clone anew into a second folder beside this one, as the prompt says in section 4 under The clone (git clone --no-checkout with the two -c words, the sparse line, git checkout of the commit), and give the one command there. If the checkout fails there too, it is yours to mend.');
  if (changed.length && gone.length === changed.length) die(`${changed.length} tracked files are missing from the folder (the first: ${changed[0].slice(3, 90)}). If they are the pictures in out/ with long names, Windows could not write them. Discard nothing here: clone anew into a second folder beside this one, as the prompt says in section 4 under The clone (git clone --no-checkout with the two -c words, the sparse line, git checkout of the commit), and give the one command there. If git status names a file there too, it is yours to mend.`);
  if (changed.length) soft('changed-files', `TRACKED FILES ARE CHANGED ON THIS PC (${changed.slice(0, 5).join('; ')}${changed.length > 5 ? `; ${changed.length} in all` : ''}). The picture is held by the built site's list of sums, not by this line; a change of the app's own source (src/, cut/) changes the picture and is not ours to pass.`);
  if (crlf === 'true') soft('autocrlf', 'THE CLONE CONVERTS LINE ENDINGS (core.autocrlf=true), so the site built here will not be the list\'s to the byte. The kept site (--site remote) is taken out of git byte for byte and does not mind: take that. To build here all the same, clone anew into a second folder with -c core.autocrlf=false, as the prompt gives the clone, and discard nothing in this one.');
  if (!fs.existsSync(RECORDER)) die(`the recorder is not at ${RECORDER}`);
  // The recorder is text: a clone that converts line ends (CRLF) holds the same file, so its sum is taken over LF ends (decision (1250), 4).
  const got = createHash('sha256').update(fs.readFileSync(RECORDER, 'utf8').replace(/\r\n/g, '\n')).digest('hex');
  say(`recorder sha256: ${got}`);
  if (got !== RECORDER_SUM) soft('recorder', `THE RECORDER IS NOT THE FILE OF THE PINNED COMMIT (its sum there is ${RECORDER_SUM}; this one is ${RECORDER}). A recorder mended on this PC is allowed; write what was changed and why into CHANGES.md.`);
  const ff = run('ffmpeg', ['-version']);
  if (ff.code !== 0) die(`ffmpeg is not on the PATH${WIN ? ' (winget install Gyan.FFmpeg, then open a new terminal)' : ''}`);
  say(`ffmpeg: ${first(ff.out)}`);
  if (!/libx264/.test(run('ffmpeg', ['-hide_banner', '-encoders']).out)) die('this ffmpeg has no libx264 encoder');
  if (run('ffprobe', ['-version']).code !== 0) die('ffprobe is not on the PATH');
  const gb = freeGb();
  const need = needGb(rate);
  say(`the size: ${S.res} (the address word format=${S.format}); the rate: ${rate} a second, ${framesOf(rate)} frames`);
  say(`free disk at ${home}: ${gb} GB. The plan: ${framesOf(rate)} frames of about ${S.mb} MB (${S.said}) = ${Math.round((framesOf(rate) * S.mb) / 1024)} GB, the films about ${FILMS_GB} GB, ${LEAST_GB} GB kept free: ${need} GB needed`);
  if (gb < need) die(`under ${need} GB free at ${home} (${gb} GB are free; the plan is the line above). ${diskWays()}`);
  say(`the film's words: format=${S.format}&scene=blockout&look=${LOOK}&fps=60`);
  // Brandon's other two words: taken and written down. This tool makes the silent picture alone (sound is off until
  // he approves take 1), so neither is used by a step here; the remote team reads them from the report.
  const prompt = word('prompt-file') ? fs.readFileSync(path.resolve(word('prompt-file')), 'utf8').trim() : word('prompt');
  const music = word('music');
  say(`the With Prompt text: ${prompt ? JSON.stringify(prompt.slice(0, 200)) : 'not given'}; the music: ${music ? `${music}${fs.existsSync(music) ? ` (${Math.round(fs.statSync(music).size / 1024)} KB, sha256 ${sum(music)})` : ' (NO SUCH FILE)'}` : 'not given'}; both are written down and used by no step: the picture made here is silent`);
  keep('preflight', { ok: true, head, freeGb: gb, needGb: need, rate, system: `${os.type()} ${os.release()} (${typeof os.version === 'function' ? os.version() : ''}) ${os.arch()}`, node: process.versions.node, ffmpeg: first(ff.out).slice(0, 60), prompt: prompt || null, music: music || null });
  say('=== PREFLIGHT PASSED ===');
}

function walk(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, base, out); else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out;
}
/**
 * The built site's sums, made free of the commit: the build writes its commit's short hash into the page and names its
 * scripts by their content, so both are taken out before a file is summed. Two builds of the same source then agree
 * whatever commit each was built at.
 * THE TWO COUNTERS are taken out as well (decision (1147), 6): config/showcase.json holds export.nextScreenshot and
 * export.nextPreview, which rise with every picture the lead keeps, and src/core/config.ts takes that file whole into
 * the built script. Each counter's number is summed as N, and its name stays: a build that differs in nothing but
 * those two numbers agrees with the list; any other number of that file still tells two builds apart.
 */
const COUNTERS = /\b(nextScreenshot|nextPreview)(\\?["']?\s*:\s*)\d+/g;
function distSums(dir, short) {
  const names = walk(dir);
  const plain = (t) => t.replace(/-[A-Za-z0-9_-]{8}\.(js|css)\b/g, '.$1');
  const out = {};
  for (const f of names) {
    let data = fs.readFileSync(path.join(dir, f));
    if (/\.(js|css|html)$/.test(f)) { let t = data.toString('latin1'); if (short) t = t.split(short).join('COMMIT'); data = Buffer.from(plain(t).replace(COUNTERS, '$1$2N'), 'latin1'); }
    out[plain(f)] = createHash('sha256').update(data).digest('hex');
  }
  return out;
}
const shortHead = () => run('git', ['rev-parse', '--short', 'HEAD']).out.trim();
const fullHead = () => run('git', ['rev-parse', 'HEAD']).out.trim();

// A commit made beside the clone (the report's, the site's) adds files of a folder that is not the checkout. In a
// sparse checkout git refuses to add a path outside its folders (MEASURED on Linux, git 2.53), so for that one
// command the sparse setting is put aside; the index is the commit's own and the checkout is not touched.
const PLAIN = ['-c', 'core.sparseCheckout=false', '-c', 'core.sparseCheckoutCone=false', '-c', 'index.sparse=false'];
/** tools/pc/site.json: the branch, the commit by its 40 letters, and the short hash that build carries in its pages. */
function readSite() {
  if (!fs.existsSync(SITE_FILE)) die('no fetched site is named at this commit (tools/pc/site.json is not there): the second way is not open. The site can be built on this PC instead: --site here.');
  let site = null;
  try { site = JSON.parse(fs.readFileSync(SITE_FILE, 'utf8')); } catch { /* judged below */ }
  if (!site || !/^[0-9a-f]{40}$/.test(site.commit || '') || !/^[\w./-]+$/.test(site.branch || '') || !/^[0-9a-f]{4,40}$/.test(site.built || '')) die('tools/pc/site.json does not name a branch, a commit of 40 letters and the build\'s short hash. Yours to mend; or build the site on this PC: --site here.');
  return site;
}
/** The second way: the remote build's files out of git into dist/, byte for byte (git cat-file converts nothing). */
function fetchSite() {
  const site = readSite();
  const has = () => run('git', ['cat-file', '-e', `${site.commit}^{commit}`]).code === 0;
  if (!has()) {
    // The one site branch alone, and shallow: a clone need not hold every older site (decision (1189), B 2).
    say(`git fetch origin ${site.branch} (that one branch alone, shallow)`);
    let f = run('git', ['fetch', '--depth', '1', 'origin', site.branch]);
    if (f.code !== 0 || !has()) { say('  the shallow fetch did not bring the commit: the branch is fetched whole'); f = run('git', ['fetch', 'origin', site.branch]); }
    if (f.code !== 0 || !has()) die(`the site's commit ${site.commit} is not in this clone and could not be fetched (git fetch origin ${site.branch}): ${first(f.out).slice(0, 200)}. The same command once more (the network); if it stops again, it is yours to mend; or build the site on this PC: --site here.`);
  }
  const names = run('git', ['ls-tree', '-r', '-z', '--name-only', site.commit, '--', 'dist']).out.split('\0').filter((n) => n.startsWith('dist/'));
  if (!names.length) die(`the commit ${site.commit} holds no file under dist/. Yours to mend; or build the site on this PC: --site here.`);
  const dist = path.join(repo, 'dist');
  fs.rmSync(dist, { recursive: true, force: true });
  let bytes = 0;
  for (const name of names) {
    const blob = run('git', ['cat-file', 'blob', `${site.commit}:${name}`], { raw: true });
    if (blob.code !== 0) { fs.rmSync(dist, { recursive: true, force: true }); die(`git could not read ${name} of the commit ${site.commit}. The same command once more (the network); if it stops again, it is yours to mend; or build the site on this PC: --site here.`); }
    const to = path.join(repo, ...name.split('/'));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, blob.out);
    bytes += blob.out.length;
  }
  say(`the site by the second way: ${names.length} files, ${(bytes / 1048576).toFixed(1)} MB, taken out of the commit ${site.commit} (branch ${site.branch}) into ${dist}; nothing is built here`);
  return site;
}

/**
 * THE REMOTE TEAM'S STEP, never the PC's: node tools/pc/film.mjs site [--push] [--built <short hash>].
 * The built site in dist/ must be the list's, file for file. It is committed beside the clone, by an index of its
 * own (no branch is made or checked out here), on top of the branch's last commit, and tools/pc/site.json is
 * written to name that commit. With --push the commit goes to the branch; without, the line to push it is printed.
 */
function makeSite() {
  const branch = word('branch', 'agent/film-pc-site');
  const built = word('built', shortHead());
  const listFile = path.join(repo, 'tools', 'pc', 'dist-sums.json');
  if (!fs.existsSync(path.join(repo, 'dist', 'index.html')) || !fs.existsSync(listFile)) die('the step site needs dist/ built here and tools/pc/dist-sums.json');
  const list = JSON.parse(fs.readFileSync(listFile, 'utf8'));
  const mine = distSums(path.join(repo, 'dist'), built);
  const differ = [...new Set([...Object.keys(list.files), ...Object.keys(mine)])].filter((n) => list.files[n] !== mine[n]);
  if (differ.length) die(`dist/ is not the list's (${differ.length} names differ, the first: ${differ.slice(0, 5).join(', ')}; the short hash taken out was ${built}): no commit is made`);
  const work = path.join(home, 'site');
  fs.rmSync(work, { recursive: true, force: true });
  fs.cpSync(path.join(repo, 'dist'), path.join(work, 'dist'), { recursive: true });
  const head = fullHead();
  fs.writeFileSync(path.join(work, 'SITE.json'), JSON.stringify({ said: 'the built site (the review build) as the remote team built it, for tools/pc/film.mjs --site remote; held against tools/pc/dist-sums.json file by file', builtAt: head, built, files: Object.keys(mine).length, list: list.commit }, null, 1) + '\n');
  const env = { GIT_INDEX_FILE: path.join(home, 'site.index'), GIT_WORK_TREE: work };
  fs.rmSync(env.GIT_INDEX_FILE, { force: true });
  const g = (args) => { const r = run('git', args, { env }); if (r.code !== 0) die(`git ${args[0]} failed: ${r.out.slice(0, 300)}`); return r.out.trim().split(/\r?\n/).pop(); };
  g([...PLAIN, 'add', '-A', '--force', '.']);
  const tree = g(['write-tree']);
  const parent = run('git', ['fetch', 'origin', branch]).code === 0 ? run('git', ['rev-parse', 'FETCH_HEAD']).out.trim() : null;
  const commit = g(['commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', `The site as built at ${head.slice(0, 8)}: ${Object.keys(mine).length} files, for the PC's second way`, '-m', 'Co-authored-by: Perplexity <noreply@perplexity.ai>']);
  fs.rmSync(work, { recursive: true, force: true }); fs.rmSync(env.GIT_INDEX_FILE, { force: true });
  fs.writeFileSync(SITE_FILE, JSON.stringify({ said: 'the commit that holds the built site of tools/pc/dist-sums.json, file for file, under dist/ (node tools/pc/film.mjs ready ... --site remote)', branch, commit, built, files: Object.keys(mine).length }, null, 1) + '\n');
  console.log(`the site's commit: ${commit}${parent ? ` (on top of ${parent.slice(0, 8)})` : ' (the first of its branch)'}; ${Object.keys(mine).length} files; tools/pc/site.json is written`);
  if (argv.includes('--push')) { const r = run('git', ['push', 'origin', `${commit}:refs/heads/${branch}`]); if (r.code !== 0) die(`git push failed: ${r.out.slice(0, 300)}`); console.log(`pushed to the branch ${branch}`); } else console.log(`to push it: git push origin ${commit}:refs/heads/${branch}`);
}

function build() {
  say(`=== BUILD, ${clock()} ===`);
  const log = path.join(report, 'logs', 'build-commands.txt');
  // GUARD c (decision (1040)): node_modules counts only when it was made from this very package-lock.json.
  // Its sum is kept inside node_modules, so it goes when node_modules goes.
  const lockNow = sum(path.join(repo, 'package-lock.json'));
  const lockMark = path.join(repo, 'node_modules', '.ctb-package-lock.sha256');
  let lockThen = null;
  try { lockThen = fs.readFileSync(lockMark, 'utf8').trim(); } catch { /* no record */ }
  if (lockThen === lockNow) say(`node_modules was made from this package-lock.json (sum ${lockNow.slice(0, 12)}): npm ci is not run again`);
  else {
    if (!fs.existsSync(path.join(repo, 'node_modules'))) say('npm ci');
    else if (!lockThen) say('node_modules is there, but no record says which package-lock.json it was made from: npm ci again');
    else say(`package-lock.json is not the one node_modules was made from (sum ${lockThen.slice(0, 12)} then, ${lockNow.slice(0, 12)} now): npm ci again`);
    if (run('npm', ['ci'], { log }).code !== 0) die(`npm ci failed: its whole text is in ${log}. Yours to mend (the network, a proxy, a locked file of an earlier run in node_modules: end the node and browser processes of this repository and run it again; npm install is allowed where npm ci will not go). The recorder needs the package playwright; the kept site needs no other package.`);
    fs.writeFileSync(lockMark, `${lockNow}\n`);
  }
  say('npx playwright install chromium');
  if (run('npx', ['playwright', 'install', 'chromium'], { log }).code !== 0) die(`the browser's install failed: its whole text is in ${log}. Yours to mend (the network; npx playwright install chromium by hand; any Chromium of the same kind the recorder can start).`);
  if (siteAsked && siteAsked !== 'remote' && siteAsked !== 'here') die(`--site knows two words, remote (the kept site out of git) and here (built on this PC); it was given ${siteAsked}`);
  // The walk-away run takes the kept site FIRST: it is our own build byte for byte, and no build of this PC can differ from it.
  let siteWay = siteAsked || (WALK ? 'remote' : 'here');
  const stateKey = `build${S ? '-' + sizeAsked : ''}`;
  const before = readState()[stateKey];
  // The names that differed when the site was built on this PC are kept through a later run by the second way.
  const hereDiffer = before?.way === BUILT_HERE && before.differ?.length ? before.differ : before?.hereDiffer || null;
  let short = shortHead(); let way = BUILT_HERE; let site = null;
  if (siteWay === 'remote') {
    try { site = fetchSite(); short = site.built; way = FETCHED; } catch (e) {
      if (!(e instanceof Stop) || siteAsked || !WALK) { if (e instanceof Stop) e.facts = { way: FETCHED, hereDiffer }; throw e; }
      warn('site-kept', `THE KEPT SITE COULD NOT BE TAKEN OUT OF GIT (${e.message}). The site is built on this PC instead and set beside the list of sums.`);
      siteWay = 'here';
    }
  }
  if (siteWay !== 'remote') {
    // THE REVIEW BUILD (the only kind that has drawn the film), by node itself. "npm run build" is
    // "node tools/fonts.mjs && node tools/build.mjs", and tools/build.mjs starts node_modules/.bin/tsc and .bin/vite
    // as programs: on Windows those are a shell script, a .cmd and a .ps1, which Node cannot start so (its page on
    // child_process, "Spawning .bat and .cmd files on Windows"). So the same three programs are run here with the same
    // words, each by this node. The list of sums below judges the result as before.
    const env = { VITE_CTB_REVIEW: '1', VITE_CTB_COMMIT: shortHead() };
    const parts = [
      ['the fonts', [path.join(repo, 'tools', 'fonts.mjs')]],
      ['the type check', [path.join(repo, 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit', '-p', 'tsconfig.json']],
      ['the site', [path.join(repo, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--logLevel', 'warn']],
    ];
    say('the review build (VITE_CTB_REVIEW=1), by node itself: tools/fonts.mjs, then tsc --noEmit, then vite build');
    for (const [name, args] of parts) if (run(process.execPath, args, { log, env }).code !== 0) die(`the build failed at ${name}: its whole text is in ${log}. Yours to mend; or take the kept site instead, which needs no build: the same command with --site remote.`);
  }
  if (!fs.existsSync(path.join(repo, 'dist', 'index.html'))) die('the build left no dist/index.html');
  const mine = distSums(path.join(repo, 'dist'), short);
  const listFile = path.resolve(word('list', path.join(repo, 'tools', 'pc', 'dist-sums.json')));
  let same = null; let differ = [];
  if (fs.existsSync(listFile)) {
    const list = JSON.parse(fs.readFileSync(listFile, 'utf8'));
    const names = [...new Set([...Object.keys(list.files), ...Object.keys(mine)])].sort();
    differ = names.filter((n) => list.files[n] !== mine[n]);
    same = differ.length === 0;
    say(`the built site beside the list of the build drawn remotely (${list.commit}): ${Object.keys(mine).length} files here, ${Object.keys(list.files).length} there, ${differ.length} differ`);
    if (!same) {
      say(`  the first that differ: ${differ.slice(0, 10).join(', ')}`);
      // Every name that differs, with both sums, for the remote team (names of the site's files alone).
      const file = path.join(report, `build-differ${site ? '-fetched' : ''}.txt`);
      fs.writeFileSync(file, `${clock()}, head ${fullHead()}, the site ${way}: ${differ.length} of ${names.length} names differ from the list of ${list.commit}\n${differ.map((n) => `${n}\n  here  ${mine[n] || 'not there'}\n  list  ${list.files[n] || 'not there'}`).join('\n')}\n`);
      say(`  all ${differ.length} of them, with both sums: ${file}`);
    }
  } else if (site) soft('site-list', 'NO LIST OF SUMS lies in tools/pc/dist-sums.json, so the kept site cannot be checked against it. It was taken out of the commit named in tools/pc/site.json byte for byte.');
  else say('no list of the remote build lies in tools/pc/dist-sums.json: the build is not compared (UNKNOWN whether it is the same)');
  // THE PICTURE'S KEY: one sum over the built site's own sums. Frames drawn from the same site are the same picture,
  // whatever HEAD says (a mend of tools/pc on this PC moves HEAD and not the picture).
  const key = createHash('sha256').update(Object.keys(mine).sort().map((n) => `${n} ${mine[n]}`).join('\n')).digest('hex').slice(0, 16);
  const facts = { files: Object.keys(mine).length, same, differ: differ.slice(0, 20), way, site: site ? site.commit : null, hereDiffer, key };
  if (same === false) hard('site', `${site ? 'THE KEPT SITE TAKEN OUT OF GIT' : 'THE SITE BUILT ON THIS PC'} IS NOT THE LIST'S (${differ.length} names differ; all of them with both sums: report/build-differ${site ? '-fetched' : ''}.txt). The film's picture is the pinned commit's build. ${site ? 'Another way: --site here builds it on this PC.' : 'Another way, which cannot differ: --site remote takes the kept site out of git byte for byte.'}`, facts);
  keep('build', { ok: true, ...facts });
  say(`THE SITE: ${way}${site ? ` (commit ${site.commit} of the branch ${site.branch})` : ''}${hereDiffer ? `. BUILT ON THIS PC IT DIFFERED: ${hereDiffer.slice(0, 10).join(', ')}` : ''}`);
  say('=== BUILD PASSED ===');
}

function check() {
  needSize();
  const rate = needRate();
  if (!fs.existsSync(path.join(repo, 'dist', 'index.html'))) die('no build at dist/: run the step build first');
  say(`=== THE CHECK AT ${S.res}, ${clock()}: 14 trial frames, no film ===`);
  say(focusLine());
  const dir = path.join(W, 'check');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  let kept = null; let firstPass = null;
  // --words "<words>": one set of the browser's added words of your own; --skip-words a|b: sets not tried again.
  const skipWords = String(word('skip-words', '') || '').split('|').filter(Boolean);
  const sets = word('words') ? [word('words')] : TRIES.filter((w) => !skipWords.includes(w));
  for (const words of sets) {
    say(`trying the browser's added words: ${words}`);
    const t = TRIAL[0];
    const out = pass('check-shot1', t.a, t.b, t.c, dir, words === 'none' ? '' : words);
    say(`  shot1: renderer ${out.renderer}; drawn ${out.drawn}; errors ${out.errors} ${out.firstError}`);
    if (out.drawn >= 1) { kept = words; firstPass = out; break; }
  }
  if (!kept) die(`NO DRAWING BY THE CARD under any of the sets of words tried (${sets.join(' | ') || 'none left to try'}). The lines above and ${path.join(W, 'log', 'check-shot1.log')} hold the browser's own word for what draws. WHAT IS KNOWN: the recorder refuses a software drawer (SwiftShader, llvmpipe, Microsoft Basic Render) on purpose, since a film drawn so takes days. ${cardWays()}`);
  fs.writeFileSync(path.join(W, 'args.txt'), kept + '\n');
  say(`WHAT DRAWS: ${firstPass.renderer}`);
  say(`the browser's added words kept for the draw: ${kept}`);
  const table = [];
  for (const t of TRIAL) {
    const out = t.name === 'shot1' ? firstPass : pass(`check-${t.name}`, t.a, t.b, t.c, dir, kept === 'none' ? '' : kept);
    table.push({ ...t, ...out });
  }
  say('');
  say(`SECONDS A FRAME, ${S.res}, final tier, one browser (each pair's first frame counted in):`);
  say('kind | frames | draw s a frame here | a T4 card\'s at 1920x1080 | save s | samples | lost contexts | reopened | errors');
  for (const r of table) say(`${r.name} | ${r.a}, ${r.a + r.c} | ${r.draw.toFixed(2)} | ${r.card} | ${r.save.toFixed(2)} | ${r.samples} | ${r.lost} | ${r.reopened} | ${r.errors} ${r.firstError}`);
  const t = Object.fromEntries(table.map((r) => [r.name, r.draw + r.save]));
  // S19's 68 frames by the lens blur by their own lens, with no bound of the cut, as S21 does: they are counted at
  // S21's seconds (at S10's they read low under a focus below 1, since S10 is bounded and S19 is not). The close
  // frame 3394 gives S19 its own seconds once it is drawn (the expected finish, below).
  const near = 240 * t.shot1 + (120 * (t.L3 + t.L4twinkle)) / 2 + 240 * t.S06 + 240 * t.S10 + 120 * t.L3 + 120 * t.L4twinkle + 68 * t.S21 + 195 * t.S21;
  const wide = 2737 * t.wide;
  const hours = (near + wide) / 3600;
  say(`ESTIMATE for the whole film at 60 a second, one browser: ${hours.toFixed(1)} hours (near frames ${(near / 3600).toFixed(1)}, wide frames ${(wide / 3600).toFixed(1)}); the even frames alone, a film at 30 a second: ${(hours / 2).toFixed(1)} hours. (By frames alike within a kind of shot. The EXPECTED FINISH of the status goes by the drawings each frame takes, and is the finer figure.)`);
  const short = table.filter((r) => r.drawn < 2).map((r) => r.name);
  if (short.length) say(`THE ESTIMATE IS NOT WHOLE: these kinds drew fewer than 2 frames: ${short.join(', ')}`);
  const files = fs.readdirSync(dir).filter((f) => /^f\d+\.png$/.test(f));
  const bytes = files.reduce((a, f) => a + fs.statSync(path.join(dir, f)).size, 0);
  const mb = files.length ? bytes / files.length / 1048576 : 0;
  say(`THE FRAMES AT ${S.res}, MEASURED on this trial: ${files.length} of 14 saved, ${mb.toFixed(1)} MB each by the mean; the ${framesOf(rate)} frames of the film by that: ${Math.round((mb * framesOf(rate)) / 1024)} GB. Free disk now: ${freeGb()} GB.`);
  // The trial frames for the report: small copies an eye can open; the frames themselves stay in the check's folder.
  const shown = path.join(report, `trial-${sizeAsked}`);
  fs.rmSync(shown, { recursive: true, force: true }); fs.mkdirSync(shown, { recursive: true });
  for (const f of files) run('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, f), '-q:v', '2', path.join(shown, f.replace('.png', '.jpg'))]);
  say(`the trial frames: ${dir}; copies to look at: ${shown}`);
  const ok = files.length === 14 && !short.length && table.every((r) => r.lost === 0 && r.errors === 0);
  const checkFacts = { renderer: firstPass.renderer, words: kept, rate, table: table.map((r) => ({ name: r.name, draw: Number(r.draw.toFixed(2)), save: Number(r.save.toFixed(2)), samples: r.samples, lost: r.lost, errors: r.errors })), filmGb: Math.round((mb * framesOf(rate)) / 1024), hours: Number(hours.toFixed(1)), frameMb: Number(mb.toFixed(1)), saved: files.length, lost: table.reduce((a, r) => a + r.lost, 0), errors: table.reduce((a, r) => a + r.errors, 0) };
  keep('check', { ok, ...checkFacts });
  if (!ok) {
    soft('check', `THE CHECK DID NOT PASS WHOLE (${files.length} of 14 frames${short.length ? `; fewer than 2 frames of ${short.join(', ')}` : ''}; lost contexts ${table.reduce((a, r) => a + r.lost, 0)}; errors ${table.reduce((a, r) => a + r.errors, 0)}). The card draws (${firstPass.renderer}); the long draw draws each pass up to three times and notes what stays missing.`);
    keep('check', { ok: true, whole: false, ...checkFacts });
  }
  say('=== THE CHECK PASSED. No film is drawn yet. ===');
}

// FINE DETAIL (decision (1027), point 4 (e); three more by decision (1099)): seven frames the trial does not hold, drawn whole at the size
// asked, to be looked at beside the trial's twelve close frames before a whole film is drawn. On the grid of 60:
// 780 (the near span 720 to 840), 1884 (into the gold ball, the closest glass), 2280 and 3394 (the near span 3360 to 3428);
// and 1198 (the red ball's cap at its closest), 2684 and 2850 (the lamps of the light show's second shot).
const DETAIL = [780, 1198, 1884, 2280, 2684, 2850, 3394];
function detail() {
  needSize();
  if (!fs.existsSync(path.join(W, 'args.txt'))) die('no check has passed at this size on this machine: run the step check first');
  const words = fs.readFileSync(path.join(W, 'args.txt'), 'utf8').trim();
  say(`=== FINE DETAIL AT ${S.res}, ${clock()}: ${DETAIL.length} close frames ===`);
  say(focusLine());
  const dir = path.join(W, 'check');
  const shown = path.join(report, `trial-${sizeAsked}`);
  fs.mkdirSync(shown, { recursive: true });
  const rows = [];
  for (const n of DETAIL) {
    const out = pass(`detail-${n}`, n, n + 1, 1, dir, words === 'none' ? '' : words);
    const file = path.join(dir, `f${String(n).padStart(5, '0')}.png`);
    const ok = out.drawn === 1 && fs.existsSync(file) && out.lost === 0 && out.errors === 0;
    if (ok) run('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-q:v', '2', path.join(shown, `f${String(n).padStart(5, '0')}.jpg`)]);
    rows.push({ n, ok, s: ok ? Number((out.draw + out.save).toFixed(2)) : null });
    say(`  frame ${n} of ${FRAMES} (${n / 2} of ${FRAMES / 2}): ${ok ? `drawn in ${out.draw.toFixed(1)} s, ${(fs.statSync(file).size / 1048576).toFixed(1)} MB` : `NOT DRAWN ${out.firstError}`}`);
  }
  const secs = Object.fromEntries(rows.filter((r) => r.ok).map((r) => [r.n, r.s]));
  keep('detail', { ok: rows.every((r) => r.ok), frames: DETAIL, secs });
  if (!rows.every((r) => r.ok)) {
    soft('detail', `CLOSE FRAMES NOT DRAWN: ${rows.filter((r) => !r.ok).map((r) => r.n).join(', ')} of ${DETAIL.join(', ')}. They are for the eye alone; the long draw draws each pass up to three times.`);
    keep('detail', { ok: true, whole: false, frames: DETAIL, secs });
  }
  say(`=== FINE DETAIL DRAWN: look at them in ${shown} (PC-RENDER.md, section 5) ===`);
}

/** A picture as raw red, green, blue bytes, with its width and height. */
function pixels(file, to = null) {
  const size = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]).out.trim().split(',').map(Number);
  const fit = to && (to.w !== size[0] || to.h !== size[1]);
  const raw = run('ffmpeg', ['-v', 'error', '-i', file, ...(fit ? ['-vf', `scale=${to.w}:${to.h}:flags=area`] : []), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { raw: true }).out;
  return { w: fit ? to.w : size[0], h: fit ? to.h : size[1], data: raw, was: `${size[0]}x${size[1]}`, fit };
}
const toJpg = (data, w, h, file) => run('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${h}`, '-i', '-', '-q:v', '2', file], { input: data, raw: true });
const db = (mse) => (mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse));

/** Two pictures of one size: the whole picture's dB, the worst square's dB and where it lies. */
function compare(a, b) {
  const { w, h } = a;
  const side = Math.max(16, Math.round(h / 4.5));
  const rowSum = new Float64Array((w + 1) * (h + 1)); // the summed squares up to a place, for any square at once
  let total = 0;
  for (let y = 0; y < h; y += 1) {
    let run = 0;
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 3;
      const d0 = a.data[i] - b.data[i]; const d1 = a.data[i + 1] - b.data[i + 1]; const d2 = a.data[i + 2] - b.data[i + 2];
      const e = d0 * d0 + d1 * d1 + d2 * d2;
      run += e; total += e;
      rowSum[(y + 1) * (w + 1) + x + 1] = rowSum[y * (w + 1) + x + 1] + run;
    }
  }
  let worst = -1; let at = [0, 0];
  for (let y = 0; y + side <= h; y += side / 2) for (let x = 0; x + side <= w; x += side / 2) {
    const Y = Math.floor(y); const X = Math.floor(x);
    const e = rowSum[(Y + side) * (w + 1) + X + side] - rowSum[Y * (w + 1) + X + side] - rowSum[(Y + side) * (w + 1) + X] + rowSum[Y * (w + 1) + X];
    if (e > worst) { worst = e; at = [X, Y]; }
  }
  return { whole: db(total / (w * h * 3)), square: db(worst / (side * side * 3)), at, side };
}

/**
 * Side by side (the reference left, this card right), where they differ eight times brighter, and the worst square
 * of each three times larger. own: '' for the picture drawn remotely (the names as they always were), 'own-' for
 * this PC's own software picture under the word --own-picture.
 */
function sideBySide(dir, tag, a, b, c, own) {
  const pair = Buffer.alloc(a.w * 2 * a.h * 3); const diff = Buffer.alloc(a.w * a.h * 3);
  for (let y = 0; y < a.h; y += 1) {
    a.data.copy(pair, y * a.w * 2 * 3, y * a.w * 3, (y + 1) * a.w * 3);
    b.data.copy(pair, (y * a.w * 2 + a.w) * 3, y * a.w * 3, (y + 1) * a.w * 3);
  }
  for (let i = 0; i < diff.length; i += 1) diff[i] = Math.min(255, Math.abs(a.data[i] - b.data[i]) * 8);
  const pairFile = path.join(dir, `${tag}-${own ? 'own' : 'remote'}-left-card-right.jpg`);
  toJpg(pair, a.w * 2, a.h, pairFile);
  toJpg(diff, a.w, a.h, path.join(dir, `${tag}-${own}difference-x8.jpg`));
  run('ffmpeg', ['-y', '-v', 'error', '-i', pairFile, '-vf', `crop=${c.side}:${c.side}:${c.at[0]}:${c.at[1]},scale=iw*3:ih*3:flags=neighbor`, path.join(dir, `${tag}-${own}worst-${own ? 'own' : 'remote'}.jpg`)]);
  run('ffmpeg', ['-y', '-v', 'error', '-i', pairFile, '-vf', `crop=${c.side}:${c.side}:${a.w + c.at[0]}:${c.at[1]},scale=iw*3:ih*3:flags=neighbor`, path.join(dir, `${tag}-${own}worst-card.jpg`)]);
}

function look() {
  needSize();
  if (!fs.existsSync(path.join(W, 'args.txt'))) die('no check has passed at this size on this machine: run the step check first');
  const words = fs.readFileSync(path.join(W, 'args.txt'), 'utf8').trim();
  say(`=== THE LOOK GATE, ${clock()}: the film's pinned frames drawn by this card, beside the same frames drawn remotely ===`);
  const pins = JSON.parse(fs.readFileSync(path.join(repo, 'cut', 'pins.json'), 'utf8')).pins;
  // 1. The frames drawn remotely (in software, at the commit the pins name): they come with the clone, in
  //    tools/pc/look (another folder by the word --look-from), each file checked by its sum against the list in git.
  const from = path.resolve(word('look-from', path.join(repo, 'tools', 'pc', 'look')));
  const listFile = path.join(repo, 'tools', 'pc', 'look', 'look-sums.json');
  const list = fs.existsSync(listFile) ? JSON.parse(fs.readFileSync(listFile, 'utf8')) : null;
  const remote = {};
  for (const p of pins) {
    const name = `pin-${tagOf(p)}.png`; const file = path.join(from, name);
    if (fs.existsSync(file) && list?.files?.[name] && sum(file) === list.files[name]) remote[name] = file;
  }
  const whole = Object.keys(remote).length === new Set(pins.map((p) => `pin-${tagOf(p)}.png`)).size;
  say(`the frames drawn remotely: ${Object.keys(remote).length} of ${new Set(pins.map((p) => tagOf(p))).size} lie in ${from} with the sums of tools/pc/look/look-sums.json${list ? ` (drawn at ${list.commit})` : ' (no list in git)'}`);
  // Decision (1071), 4: the own picture of a row named by --own-picture counts only if it was drawn in THIS run of
  // the gate. tools/film-pins.mjs --keep removes nothing when a still fails, so a picture of an earlier run (another
  // commit, the same clone) would stay. An older picture of a named row is removed here, before the software step;
  // one that cannot be removed (held open by a program) is known afterwards by its unchanged time and does not count.
  const olderOwn = {};
  for (const tag of ownAsked) {
    const f = path.join(repo, 'out', 'work', 'pins', `pin-${tag}.png`);
    if (!fs.existsSync(f)) continue;
    try { fs.rmSync(f, { force: true }); } catch { /* held: told by its time below */ }
    olderOwn[tag] = fs.existsSync(f) ? fs.statSync(f).mtimeMs : 'removed';
  }
  if (Object.keys(olderOwn).length) say(`the word --own-picture: ${Object.keys(olderOwn).length} older software picture(s) of the named rows lay in out/work/pins (${Object.entries(olderOwn).map(([t, v]) => `${t}: ${v === 'removed' ? 'removed' : 'COULD NOT BE REMOVED'}`).join('; ')}); a named row counts only by a picture drawn in this run`);
  // 2. The same frames in software on this PC, by the repo's own tool, unedited: each hash beside the pin.
  // THE SOFTWARE PICTURES OF THIS PC are drawn only when asked (--software-pictures, or a row named by --own-picture):
  // 18 pictures took 53 min 45 s on the remote machine (MEASURED), and they judge nothing the remote pictures do not.
  const softwareAsked = argv.includes('--software-pictures') || ownAsked.length > 0;
  let sw = { code: 0, out: '' };
  if (softwareAsked) {
    say(`in software here (tools/film-pins.mjs --keep; no lock is asked for): ${pins.length} pictures`);
    sw = run(process.execPath, [path.join(repo, 'tools', 'film-pins.mjs'), '--keep'], { env: { CTB_BROWSER_LOCK: '' }, log: path.join(report, 'logs', 'look-software.txt') });
  } else say('in software here: NOT DRAWN (about an hour, and they judge nothing the remote pictures do not; the word --software-pictures draws them)');
  const lines = sw.out.split(/\r?\n/).filter((l) => /^(PIN|SAME|DIFF|FAIL|MOVED)/.test(l.trim()));
  const asItWas = lines.filter((l) => /as it was|^SAME/.test(l)).length;
  for (const l of lines) say(`  ${l.trim().slice(0, 150)}`);
  // A row whose software line in this run is FAIL (decision (1072), 2): this PC's own picture of it could not be
  // drawn, whatever lies in out/work/pins. The tool names the row as "frame 599, look all, preview".
  const softFail = {};
  for (const p of pins) {
    const what = `FAIL frame ${p.frame}${p.look ? ', look ' + p.look : ''}, ${p.tier}:`;
    const line = lines.map((l) => l.trim().replace(/^FAIL\s+/, 'FAIL ')).find((l) => l.startsWith(what));
    if (line) softFail[tagOf(p)] = line.slice(0, 150);
  }
  say(`software here beside the pins: ${asItWas} of ${lines.length} lines say the same to the bit; the tool's exit code ${sw.code} (0: every pin as it was)`);
  if (!whole) {
    say('THE FRAMES DRAWN REMOTELY ARE NOT ALL HERE. The card is set beside this PC\'s own software pictures instead:');
    say('that is the same build drawn twice on one machine, NOT the gate the remote team asked for. Say so in your report.');
    if (softwareAsked && sw.code !== 0 && !lines.length) soft('look-software', 'no software picture could be taken on this PC either: its text is in report/logs/look-software.txt. The rows with no picture of ours to stand beside are not judged.');
  }
  // 3. By the card, by the recorder, the same frames at the same tier; 4. the two set side by side.
  const dir = path.join(report, 'look');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const rows = [];
  const lie = {}; // for a stop: where each row's pictures lie on this PC
  if (ownAsked.length) say(`THE WORD --own-picture WAS TYPED for ${ownAsked.length} of ${pins.length} rows (${ownAsked.join(', ')}): each is set beside this PC's own software picture, under the same floors`);
  for (const p of pins) {
    const tag = tagOf(p);
    const ownFile = path.join(repo, 'out', 'work', 'pins', `pin-${tag}.png`);
    const named = ownAsked.includes(tag);
    const refFile = named ? ownFile : remote[`pin-${tag}.png`] || ownFile;
    const cardDir = path.join(dir, `card-${tag}`);
    const out = pass(`look-${tag}`, p.frame, p.frame + 1, 1, cardDir, words === 'none' ? '' : words, { tier: p.tier, query: `format=preview&scene=blockout${p.look ? '&look=' + p.look : ''}`, expect: FRAMES / 2 });
    const cardFile = path.join(cardDir, `f${String(p.frame).padStart(5, '0')}.png`);
    lie[tag] = { card: cardFile, remote: remote[`pin-${tag}.png`] || null, own: ownFile };
    if (named && softFail[tag]) {
      const how = `the software step's own line in this run: ${softFail[tag]}`;
      rows.push({ tag, ok: false, word: true, why: `named by --own-picture, but this PC's own software picture was not drawn in this run (${how})` });
      say(`  ${tag}: NAMED BY --own-picture, BUT THIS PC'S OWN SOFTWARE PICTURE COULD NOT BE DRAWN (${how}). The row fails.`);
      continue;
    }
    const notAnew = named && typeof olderOwn[tag] === 'number' && fs.existsSync(ownFile) && fs.statSync(ownFile).mtimeMs === olderOwn[tag];
    if (named && out.drawn >= 1 && fs.existsSync(cardFile) && (!fs.existsSync(refFile) || notAnew)) {
      const how = notAnew ? `an older picture lies there that this run did not draw anew and could not remove: ${ownFile}; close any program that holds it open and run the step again` : `${ownFile} is not there`;
      rows.push({ tag, ok: false, word: true, why: `named by --own-picture, but this PC's own software picture was not drawn in this run (${how})` });
      say(`  ${tag}: NAMED BY --own-picture, BUT THIS PC'S OWN SOFTWARE PICTURE COULD NOT BE DRAWN (${how}). The row fails.`);
      continue;
    }
    if (notAnew) { rows.push({ tag, ok: false, word: true, why: 'not drawn by the card; its own software picture was not drawn in this run either' }); say(`  ${tag}: NOT DRAWN ${out.firstError}`); continue; }
    if (out.drawn < 1 || !fs.existsSync(cardFile)) { rows.push({ tag, ok: false, broken: true, why: `not drawn (${out.firstError || 'no picture'})` }); say(`  ${tag}: NOT DRAWN ${out.firstError}`); continue; }
    if (!fs.existsSync(refFile)) { rows.push({ tag, ok: false, why: 'no picture of ours lies here to stand beside the card\'s' }); say(`  ${tag}: NOT JUDGED: no picture of ours lies here to stand beside the card's (${cardFile})`); continue; }
    if (named) {
      // The same floors, another reference. Beside the remote picture too, for the record alone.
      const a = pixels(ownFile); const b = pixels(cardFile, a); const c = compare(a, b);
      let far = null;
      if (remote[`pin-${tag}.png`]) { const ra = pixels(remote[`pin-${tag}.png`]); const rb = pixels(cardFile, ra); far = compare(ra, rb); sideBySide(dir, tag, ra, rb, far, ''); }
      sideBySide(dir, tag, a, b, c, 'own-');
      const ok = c.whole >= FLOOR_WHOLE && c.square >= FLOOR_SQUARE;
      const farOk = far && far.whole >= FLOOR_WHOLE && far.square >= FLOOR_SQUARE;
      rows.push({ tag, ok, whole: Number(c.whole.toFixed(1)), square: Number(c.square.toFixed(1)), at: c.at, beside: 'this PC\'s software, BY THE WORD --own-picture', word: true, remoteWhole: far ? Number(far.whole.toFixed(1)) : null, remoteSquare: far ? Number(far.square.toFixed(1)) : null, ...(b.fit ? { fitted: `the card's picture was ${b.was}` } : {}) });
      say(`  ${tag}: BY THE WORD --own-picture, typed on this command. Beside the picture drawn remotely: ${far ? `whole ${far.whole.toFixed(1)} dB, worst square ${far.square.toFixed(1)} dB (${farOk ? 'over the floors' : 'UNDER A FLOOR'})` : 'no remote picture lies here'}. Beside this PC's own software picture: whole ${c.whole.toFixed(1)} dB, worst square of ${c.side} px ${c.square.toFixed(1)} dB at ${c.at.join(',')}: ${ok ? 'over the floors' : 'UNDER A FLOOR'}. Judged by this PC's own picture (renderer ${out.renderer})`);
      continue;
    }
    const a = pixels(refFile); const b = pixels(cardFile, a);
    const c = compare(a, b);
    sideBySide(dir, tag, a, b, c, '');
    const ok = c.whole >= FLOOR_WHOLE && c.square >= FLOOR_SQUARE;
    // PLAINLY BROKEN: the card's picture black where ours is not, or the two far apart as a whole.
    const ours = meanOf(a.data); const cards = meanOf(b.data);
    const broken = c.whole < FLOOR_BROKEN || (cards < 3 && ours > 10);
    rows.push({ tag, ok, ...(broken ? { broken: true, why: `plainly broken: whole ${c.whole.toFixed(1)} dB, the card's mean ${cards.toFixed(1)} of 255 beside ours ${ours.toFixed(1)}` } : {}), whole: Number(c.whole.toFixed(1)), square: Number(c.square.toFixed(1)), at: c.at, beside: remote[`pin-${tag}.png`] ? 'drawn remotely' : 'this PC\'s software', ...(b.fit ? { fitted: `the card's picture was ${b.was}` } : {}) });
    say(`  ${tag}: whole ${c.whole.toFixed(1)} dB, worst square of ${c.side} px ${c.square.toFixed(1)} dB at ${c.at.join(',')}: ${ok ? 'over the floors' : 'UNDER A FLOOR'}${b.fit ? ` (the card's picture, ${b.was}, was fitted to ${a.w}x${a.h})` : ''} (renderer ${out.renderer})`);
  }
  const bad = rows.filter((r) => !r.ok);
  say(`THE NUMBERS: ${rows.length - bad.length} of ${rows.length} frames at or over ${FLOOR_WHOLE} dB whole and ${FLOOR_SQUARE} dB in the worst square (floors STATED, never measured on a card)`);
  say(`the pictures for your own eye: ${dir}`);
  const brokenRows = rows.filter((r) => r.broken).map((r) => r.tag);
  const lookFacts = { remoteFrames: Object.keys(remote).length, softwareAsItWas: asItWas, softwareLines: lines.length, rows, ...(ownAsked.length ? { ownPicture: ownAsked } : {}) , broken: brokenRows };
  keep('look', { ok: bad.length === 0, ...lookFacts });
  if (bad.length) {
    // Decision (1061), 4e: where the pictures of each failing row lie, so that Brandon can open them.
    say('the rows that did not pass, and where their pictures lie on this PC:');
    for (const r of bad) {
      const l = lie[r.tag] || {};
      say(`  ${r.tag}: the card's picture: ${l.card && fs.existsSync(l.card) ? l.card : 'not drawn'}; the picture drawn remotely: ${l.remote || 'none lies here'}; this PC's own software picture: ${l.own && fs.existsSync(l.own) ? l.own : 'not there'}`);
    }
    // A PLAINLY BROKEN PICTURE is the one thing the walk-away run does not pass by itself: tools/pc/walk.mjs tries the
    // browser's other sets of words, and then says NEEDS HANDS. Its word passes it when your own eye says the pictures are right.
    if (brokenRows.length && !PASSED.has('look-broken') && !PASSED.has('all')) die(`THE CARD'S PICTURE IS PLAINLY BROKEN in ${brokenRows.length} of ${rows.length} rows (${brokenRows.join(', ')}): not drawn, black where ours is not, or under ${FLOOR_BROKEN} dB as a whole (a floor STATED by us, never measured on a card). Both pictures of each row lie in ${dir}. Look at them yourself. Yours to mend: another set of the browser's words (check --skip-words "<the set kept now>", or --words "<your own>"), the driver, the recorder. THE WAY ROUND, if your own eye says the card's pictures are right: the same command with --pass look-broken.`, { broken: brokenRows, ...(ownAsked.length ? { ownPicture: ownAsked } : {}) });
    soft('look', `THE LOOK'S NUMBERS: ${bad.length} of ${rows.length} rows are under a floor or were not judged (${bad.map((r) => r.tag).join(', ')}). The floors (${FLOOR_WHOLE} dB whole, ${FLOOR_SQUARE} dB in the worst square) are STATED by us and were never measured on a card. Both pictures of every row lie in ${dir}: look at them yourself; if the card's are plainly wrong, stop the run, mend, and start it again.`, ownAsked.length ? { ownPicture: ownAsked } : null);
    keep('look', { ok: true, whole: false, ...lookFacts });
    say('=== THE LOOK GATE IS PASSED WITH A WARNING. The pictures are yours to look at. ===');
    return;
  }
  if (ownAsked.length) say(`PASSED BY THE WORD --own-picture: ${ownAsked.length} rows (${ownAsked.join(', ')}) were judged beside this PC's own software picture, not the one drawn remotely. Say so in your report.`);
  say('=== THE LOOK\'S NUMBERS PASSED. Now your own eye: PC-RENDER.md, section 5. ===');
}

function count(parity) { let n = 0; for (let k = parity; k < FRAMES; k += 2) if (fs.existsSync(frameFile(k))) n += 1; return n; }
/** The head the frames of this size were begun at: a small file beside the frames folder (GUARD a, decision (1040)). */
const headFile = () => path.join(W, 'frames-head.txt');
const framesRecord = () => { try { return fs.readFileSync(headFile(), 'utf8').trim() || null; } catch { return null; } };
/** The head the frames were begun at, and the focus (1 when the record names none, as every record of before the focus). */
const framesFocus = () => { const m = /\sfocus=(\S+)/.exec(framesRecord() || ''); return m ? Number(m[1]) : 1; };
/** The key of the built site the frames were drawn from (the step build's), where the record names one. */
const framesKey = () => { const m = /\ssite=(\S+)/.exec(framesRecord() || ''); return m ? m[1] : null; };
const framesHead = () => { const r = framesRecord(); return r ? r.split(/\s+/)[0] : null; };
const framesLying = () => { try { return fs.readdirSync(path.join(W, 'frames')).filter((f) => /^f\d{5}\.png$/.test(f)).length; } catch { return 0; } };

/**
 * THE GUARDS OF THE LONG DRAW (decision (1040), part 2, a and b). They draw nothing and delete nothing.
 * b. the build, the check and the look gate must have passed AT THIS VERY HEAD; a pass at another head does not count.
 * a. frames already lying in this size's folder must have been begun at this very head; else nothing is drawn.
 */
function guards() {
  const head = fullHead();
  if (!/^[0-9a-f]{40}$/.test(head)) soft('head', 'git names no commit here (git rev-parse HEAD), so the frames cannot be tied to a commit; they are tied to the built site\'s sums alone.');
  const st = readState();
  const of = (step) => st[`${step}-${sizeAsked}`] ?? st[step];
  for (const [step, name] of [['build', 'the build'], ['check', 'the check'], ['look', 'the look gate']]) {
    const s = of(step);
    if (!s?.ok) { soft(`${step}-not-passed`, `${name.toUpperCase()} HAS NOT PASSED at this size on this machine (${s?.why ? `its stop: ${String(s.why).slice(0, 240)}` : 'it has not run'}).`); continue; }
    if (s.head !== head) soft(`${step}-head`, `${name.toUpperCase()} PASSED AT ANOTHER COMMIT (${s.head || 'no recorded head'}; HEAD here is ${head}). Where only tools/pc or the recorder changed since, the picture is the same; where src/ or cut/ changed, it is not.`);
  }
  for (const [step, name] of [['check', 'THE 14 TRIAL FRAMES OF THE CHECK'], ['detail', 'THE 7 CLOSE FRAMES']]) {
    const s = of(step);
    if (s && (s.focus ?? 1) !== FOCUS) soft('trial-focus', `${name} WERE DRAWN AT THE FOCUS ${s.focus ?? 1}, and this draw is asked at the focus ${FOCUS}. The draw's own number rules; those trial frames show another focus.`);
  }
  // THE FRAMES ALREADY LYING HERE belong to this draw when they were drawn from the same built site (the build's key)
  // at the same focus; where no key is recorded, when they were begun at this very head. Frames of another picture
  // are MOVED ASIDE WHOLE, never deleted and never joined: by the walk-away run itself, else by the word --pass old-frames.
  const key = of('build')?.key || null;
  const lying = framesLying(); const then = framesHead(); const thenKey = framesKey();
  const where = path.join(W, 'frames');
  const line = `${head}${FOCUS !== 1 ? ` focus=${FOCUS}` : ''}${key ? ` site=${key}` : ''}`;
  let why = null;
  if (lying && then && framesFocus() !== FOCUS) why = `begun at the focus ${framesFocus()}, and this draw is asked at the focus ${FOCUS}`;
  else if (lying && key && thenKey && thenKey !== key) why = `drawn from another built site (its key ${thenKey}; the site here has ${key})`;
  else if (lying && !then) why = `and no record says which commit drew them (${headFile()} is missing)`;
  else if (lying && !(key && thenKey) && then !== head) why = `begun at the commit ${then}, and HEAD here is ${head}`;
  if (why) {
    const text = `${lying} frames lie in ${where}, ${why}. Frames of two pictures are never joined into one film.`;
    if (!(WALK || PASSED.has('old-frames') || PASSED.has('all'))) die(`${text} THE WAY ROUND, yours to take without asking anyone: the same command with --pass old-frames MOVES THEM ASIDE WHOLE (into a folder beside them, named after their head; nothing is deleted) and draws anew. If you KNOW they are this very picture's and only the record was lost, write the record back instead: ${headFile()} holds one line, ${line}`);
    const aside = path.join(W, `aside-${(then || 'unknown').slice(0, 8)}-${Date.now()}`);
    fs.mkdirSync(aside, { recursive: true });
    for (const name of ['frames', 'out', 'frames-head.txt', 'passes.json', 'screen.json', 'status.json']) { const f = path.join(W, name); if (fs.existsSync(f)) fs.renameSync(f, path.join(aside, name)); }
    for (const d of ['frames', 'out']) fs.mkdirSync(path.join(W, d), { recursive: true });
    warn('old-frames', `${text} MOVED ASIDE WHOLE, with the films joined from them; nothing is deleted: ${aside}. The draw begins anew.`);
  } else if (lying && then && then !== head) warn('head-moved', `HEAD has moved since the frames were begun (${then} then, ${head} now) and the built site is the same to the byte (key ${key}): the ${lying} frames are this picture's, and the draw goes on.`);
  const kept = framesLying();
  if (!kept || (then && key && !thenKey && then === head && framesFocus() === FOCUS)) fs.writeFileSync(headFile(), `${line}\n`);
  say(`the guards: the frames' record in ${headFile()}: ${framesRecord()}${kept ? ` (${kept} frames lie there, of this same picture)` : ''}`);
}

function status() {
  needSize();
  const then = framesHead(); const head = fullHead();
  say(`the head recorded for the frames of this size: ${then || 'none (no long draw has begun here)'}${then && framesFocus() !== 1 ? ` (begun at the focus ${framesFocus()})` : ''}; HEAD here: ${head}${then ? (then === head ? '; the same' : '; NOT THE SAME: the long draw will stop') : ''}`);
  say(`frames saved at ${S.res}: even ${count(0)} of ${FRAMES / 2}, odd ${count(1)} of ${FRAMES / 2}, in ${path.join(W, 'frames')}; free disk ${freeGb()} GB`);
  const now = writeStatus();
  say(`EXPECTED FINISH: ${now.finishSaid} (${now.basis})`);
}

/** One silent film from a pattern of frames, by the recipe that made the card's films. */
function film(pattern, rate, frames, crf, target, extra) {
  fs.rmSync(target, { force: true });
  const tagged = ['-y', '-loglevel', 'error', '-framerate', String(rate), '-start_number', '0', '-i', pattern, '-frames:v', String(frames), '-an', '-r', String(rate), '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf), ...extra, '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709:range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-color_range', 'tv', '-movflags', '+faststart', target];
  say(`ffmpeg ${tagged.join(' ')}`);
  const r = run('ffmpeg', tagged);
  if (r.code !== 0) die(`ffmpeg could not make ${target}: ${r.out.slice(0, 600)}`);
  say(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_frames,pix_fmt,color_space,color_transfer,color_primaries,color_range:format=duration,size', '-of', 'compact', target]).out.trim());
  say(`sha256 ${sum(target)}  ${target}`);
}
const filmName = (what) => path.join(W, 'out', `${NAME} - Silent Picture ${what} - ${S.res}.mp4`);

function checkpoint() { // the even frames as a whole film at 30 a second
  if (fs.existsSync(filmName('30 fps'))) return;
  const even = path.join(W, 'even');
  fs.rmSync(even, { recursive: true, force: true }); fs.mkdirSync(even, { recursive: true });
  for (let k = 0; k < FRAMES / 2; k += 1) {
    const to = path.join(even, `f${String(k).padStart(5, '0')}.png`);
    try { fs.linkSync(frameFile(2 * k), to); } catch { fs.copyFileSync(frameFile(2 * k), to); } // a second name for the same file; a copy where the disk knows none
  }
  say(`THE EVEN FRAMES ARE WHOLE, ${clock()}: the film at 30 a second`);
  film(path.join(even, 'f%05d.png'), 30, FRAMES / 2, 18, filmName('30 fps'), []);
  fs.rmSync(even, { recursive: true, force: true });
}

function join() {
  needSize();
  const rate = needRate();
  const missing = missingFrames(rate);
  // A FILM WITH A FRAME MISSING NEVER GETS THE FINAL NAME (decision (1175), 6c). It is joined all the same, under a
  // name that says INCOMPLETE and the count, so that there is a film to come back to.
  if (missing.length) { joinIncomplete(missing, rate); return; }
  if (rate === 30) { checkpoint(); say(`=== THE FILM AT 30 A SECOND IS JOINED, ${clock()}: ${filmName('30 fps')} ===`); keep('join', { ok: true, rate }); writeStatus({ stage: 'join' }); return; }
  say(`THE JOIN, ${clock()}: ${FRAMES} frames at 60 a second, no sound`);
  film(path.join(W, 'frames', 'f%05d.png'), 60, FRAMES, 16, filmName('60 fps'), []);
  film(path.join(W, 'frames', 'f%05d.png'), 60, FRAMES, 20, filmName('60 fps Share'), ['-maxrate', S.res === '3840x2160' ? '45M' : '20M', '-bufsize', S.res === '3840x2160' ? '90M' : '40M']);
  say(`free disk: ${freeGb()} GB. The frames stay in ${path.join(W, 'frames')}: this tool deletes none.`);
  keep('join', { ok: true, rate });
  writeStatus({ stage: 'join' });
  say(`=== THE FILM IS JOINED, ${clock()}: ${path.join(W, 'out')} ===`);
}

// ---------------------------------------------------------------------------------------------------------------
// THE WALK-AWAY DRAW (decisions (1172) and (1175)): the passes' record, the expected finish as a clock time, the
// status file, the frames looked over, several browsers on one card, the film with gaps, the proof.
// ---------------------------------------------------------------------------------------------------------------
const pad5 = (k) => String(k).padStart(5, '0');
const passesFile = () => path.join(W, 'passes.json');
const readPasses = () => { try { return JSON.parse(fs.readFileSync(passesFile(), 'utf8')); } catch { return []; } };
function notePass(row) { const all = readPasses(); all.push(row); fs.writeFileSync(passesFile(), JSON.stringify(all) + '\n'); }
const rateNow = () => (rateAsked === '30' ? 30 : 60);
/** The frames of the film at this rate that are not saved. */
function missingFrames(rate = rateNow()) { const out = []; for (let k = 0; k < FRAMES; k += rate === 60 ? 1 : 2) if (!fs.existsSync(frameFile(k))) out.push(k); return out; }
/** A list of frame numbers as runs: 1201 to 1439 by 2 (120 frames). */
function runsOf(list) {
  const runs = [];
  for (const k of list) {
    const r = runs[runs.length - 1];
    if (r && (r.step === null ? k - r.b <= 2 : k - r.b === r.step)) { r.step = k - r.b; r.b = k; r.n += 1; } else runs.push({ a: k, b: k, step: null, n: 1 });
  }
  return runs.map((r) => (r.n === 1 ? `${r.a}` : `${r.a} to ${r.b}${r.step === 2 ? ' by 2' : ''} (${r.n} frames)`));
}

// HOW MANY BROWSERS DRAW AT ONCE. In this order: <home>/pages.txt (one number, written by hand or from ANSWERS.md;
// read before every pass, so it rules from the next pass on), the word --pages, the trial's own choice, 1.
function pagesChosen() {
  try { const f = Number(fs.readFileSync(path.join(home, 'pages.txt'), 'utf8').trim()); if (Number.isInteger(f) && f >= 1 && f <= 6) return f; } catch { /* no file */ }
  const w = Number(word('pages', 0));
  if (Number.isInteger(w) && w >= 1 && w <= 6) return w;
  const c = S ? readState()[`pages-${sizeAsked}`]?.chosen : null;
  return Number.isInteger(c) && c >= 1 ? c : 1;
}

// THE EXPECTED FINISH. Each of the 13 spans has its seconds a frame with ONE browser from the trial: the near spans
// by their own trial kind (S04 and S19 by their own close frames 780 and 3394 once those are drawn; before that S04
// by the lamps' mean and S19 by S21, which blurs by its own lens as S19 does), the wide spans by the wide pair. A span
// that has been drawn in part counts by its own passes' seconds; a span not yet begun by the trial's, corrected by
// what the passes of its kind (near, wide) have taken beside the trial. The joining is an ESTIMATE of ours.
const JOIN_S = { 540: 30, 1080: 420, 2160: 1500 };
// THE COUNTS (decisions (1259) 3, (1261) 3). A frame of the film is drawn many times over: 32 times in a wide shot, up
// to 256 in a shot whose focus blur takes lens points. tools/pc/counts.json holds that number for every frame at the
// focus 1, 0.5 and 0, reckoned by the page's own rule and held to it by tests/film-pc-counts.test.ts. The expected
// finish goes by the DRAWINGS to come, each at the seconds a drawing measured on this card, where the table knows the
// focus in use and every frame drawn so far took the table's count. Else it goes by frames alike within a span, and
// says that this is the cruder figure, and why. The table is read for the finish alone: it draws and refuses nothing.
let countsRead;
function countsFile() {
  if (countsRead === undefined) {
    countsRead = null;
    try {
      const t = JSON.parse(fs.readFileSync(path.join(repo, 'tools', 'pc', 'counts.json'), 'utf8'));
      if (t && t.counts && Object.values(t.counts).every((v) => Array.isArray(v) && v.length * 2 === FRAMES && v.every((c) => Number.isInteger(c) && c >= 1))) countsRead = t.counts;
    } catch { /* no table: the cruder figure */ }
  }
  return countsRead;
}
/** The table's counts at a focus number, one a frame of the grid of 30 a second, or null where it has none for that number. */
const countsAt = (focus) => countsFile()?.[String(focus)] || null;
const heldFile = () => path.join(W, 'counts-held.json');
const readHeld = () => { try { const h = JSON.parse(fs.readFileSync(heldFile(), 'utf8')); return { frames: Number(h.frames) || 0, drawings: Number(h.drawings) || 0, differ: Array.isArray(h.differ) ? h.differ : [] }; } catch { return { frames: 0, drawings: 0, differ: [] }; } };
/** Each drawn frame's own count, held against the table: the frames of a pass of the film's own address at the tier final. */
function holdCounts(label, rows) {
  const table = countsAt(FOCUS);
  if (!table || !rows.length) return;
  const h = readHeld();
  for (const x of rows) {
    if (x.samples == null) continue;
    h.frames += 1; h.drawings += Number(x.samples) || 0;
    const t = table[Math.floor(x.n / 2)];
    if (Number(x.samples) !== t && h.differ.length < 40) h.differ.push({ frame: x.n, drew: Number(x.samples), table: t ?? null, pass: label, focus: FOCUS });
  }
  fs.writeFileSync(heldFile(), JSON.stringify(h) + '\n');
}
/** The trial's seconds for each of the 13 spans: a FRAME's seconds, or with `per` (the table at the trial's focus) a DRAWING's. */
function trialSecs(per = null) {
  const st = readState(); const c = st[`check-${sizeAsked}`]; const d = st[`detail-${sizeAsked}`]?.secs || {};
  if (!c?.table) return null;
  const good = (v) => (Number.isFinite(v) && v > 0 ? v : null);
  const drawn = (frames) => (per ? frames.reduce((a, k) => a + per[Math.floor(k / 2)], 0) / frames.length : 1);
  const framesOfKind = Object.fromEntries(TRIAL.map((r) => { const f = []; for (let k = r.a; k < r.b; k += r.c) f.push(k); return [r.name, f]; }));
  const t = Object.fromEntries(c.table.filter((r) => framesOfKind[r.name]).map((r) => [r.name, ((r.draw || 0) + (r.save || 0)) / drawn(framesOfKind[r.name])]));
  const close = (n) => (good(d[n]) ? d[n] / drawn([n]) : null);
  const lamps = good(t.L3) && good(t.L4twinkle) ? (t.L3 + t.L4twinkle) / 2 : good(t.L3) || good(t.L4twinkle);
  const by = { 0: good(t.shot1), 720: close(780) ?? lamps, 960: good(t.S06), 1680: good(t.S10), 2880: lamps, 3360: close(3394) ?? good(t.S21), 3885: good(t.S21) };
  const near = Object.values(by).filter((v) => v); const nearMean = near.length ? near.reduce((a, v) => a + v, 0) / near.length : null;
  return SPANS.map((s) => (s.kind === 'n' ? by[s.a] ?? nearMean : good(t.wide)));
}
/**
 * What is still to draw, in seconds. `focus` and `anew`: the same reckoning for the whole film drawn anew at another
 * focus number, by the same seconds a drawing (decision (1264) 5); it is a figure to read, and it starts nothing.
 */
function expected(rate = rateNow(), focus = FOCUS, anew = false) {
  const passes = readPasses().filter((p) => p.frames >= 1 && p.wall > 0 && SPANS[p.span]);
  const st = readState(); const check = st[`check-${sizeAsked}`]; const trialFocus = check?.focus ?? 1;
  const held = readHeld(); const table = countsAt(focus);
  const why = !countsFile() ? 'the table of counts (tools/pc/counts.json) could not be read'
    : !table || !countsAt(FOCUS) ? `the table of counts knows the focus 1, 0.5 and 0, and this is ${!table ? focus : FOCUS}`
      : !countsAt(trialFocus) ? `the trial frames were drawn at the focus ${trialFocus}, which the table of counts does not know`
        : held.differ.length ? `${held.differ.length}${held.differ.length >= 40 ? ' or more' : ''} of the ${held.frames} frames drawn so far took another count than the table has (the first: frame ${held.differ[0].frame} drew ${held.differ[0].drew} times, the table has ${held.differ[0].table})`
          : passes.some((p) => !(p.drawings > 0)) ? 'a pass in the record has no count of its drawings' : null;
  const per = !why;
  const base = trialSecs(per ? countsAt(trialFocus) : null);
  const unit = (p) => (per ? p.drawings : p.frames);
  const speed = st[`pages-${sizeAsked}`]?.speedup || 1;
  const fac = {};
  for (const k of ['n', 'w']) {
    const rows = passes.filter((p) => SPANS[p.span].kind === k && base && base[p.span] > 0);
    const est = rows.reduce((a, p) => a + unit(p) * base[p.span], 0);
    if (est > 0 && rows.reduce((a, p) => a + p.frames, 0) >= 8) fac[k] = rows.reduce((a, p) => a + p.wall, 0) / est;
  }
  let left = 0; let unknown = 0; let frames = 0; let own = 0; let units = 0;
  for (const parity of rate === 60 ? [0, 1] : [0]) SPANS.forEach((s, i) => {
    let todo = 0; let u = 0;
    for (let k = (s.a - parity) % 2 !== 0 ? s.a + 1 : s.a; k < s.b; k += 2) if (anew || !fs.existsSync(frameFile(k))) { todo += 1; u += per ? table[Math.floor(k / 2)] : 1; }
    if (!todo) return;
    frames += todo; units += u;
    const mine = passes.filter((p) => p.span === i); const f = mine.reduce((a, p) => a + p.frames, 0); const fu = mine.reduce((a, p) => a + unit(p), 0);
    const sec = f >= 4 && fu > 0 ? mine.reduce((a, p) => a + p.wall, 0) / fu : base && base[i] > 0 ? base[i] * (fac[s.kind] ?? 1 / speed) : null;
    if (f >= 4 && fu > 0) own += u;
    if (sec === null) unknown += u; else left += u * sec;
  });
  const corrected = fac.n || fac.w ? ` corrected by the passes so far (near x${(fac.n ?? 1).toFixed(2)}, wide x${(fac.w ?? 1).toFixed(2)})` : speed !== 1 ? ` over the browsers' trial (x${speed.toFixed(2)})` : '';
  const trialRows = (check?.table || []).flatMap((r) => String(r.samples ?? '').split(',').map(Number).filter((v) => Number.isFinite(v) && v > 0));
  const behind = `${trialRows.length} trial frames (${trialRows.reduce((a, v) => a + v, 0)} drawings) and ${passes.reduce((a, p) => a + p.frames, 0)} frames of the draw (${passes.reduce((a, p) => a + (p.drawings || 0), 0)} drawings)`;
  const basis = !frames ? 'every frame is saved'
    : per ? `${frames} frames to draw, which are ${units} drawings (a frame is drawn 32 to 256 times over; the table tools/pc/counts.json at the focus ${focus}): ${own} of the drawings by their own span's measured seconds a drawing, ${units - own - unknown} by the trial's seconds a drawing${corrected}${unknown ? `, ${unknown} with no seconds known yet (NOT COUNTED)` : ''}. It rests on ${behind} drawn on this card, and it can still move: the seconds of one drawing differ from shot to shot`
      : `${frames} frames to draw: ${own} of them by their own span's measured passes, ${frames - own - unknown} by the trial's seconds${corrected}${unknown ? `, ${unknown} with no seconds known yet (NOT COUNTED)` : ''}. THE CRUDER FIGURE, by frames alike within a span and not by the drawings to come: ${why}`;
  return { left, unknown, frames, basis, units: per ? units : null, per, why };
}
const localClock = (d) => `${d.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} by this PC's clock (${d.toISOString().slice(0, 16).replace('T', ' ')} UTC)`;
/**
 * WHAT THE FILM IS DRAWN FROM, in one line (decision (1259) 5): the site, the recorder and the focus number, each
 * named the pinned one or not. It names a result. It refuses nothing: the agent on the PC stays free to draw from a
 * site or a recorder it had to mend, and the proof is whole where its own lines are true.
 */
function drawnFrom() {
  const st = readState(); const b = st[`build${S ? '-' + sizeAsked : ''}`] ?? st.build;
  const dist = word('dist');
  const site = dist ? `the site in ${path.resolve(dist)}, NOT THE PINNED ONE (given by the word --dist; no sum of it is taken here)`
    : !b?.key ? 'the site NOT KNOWN (no build is recorded on this PC)'
      : `the site of the sum ${b.key}, ${b.same === true ? 'PINNED (every file is the list\'s)' : b.same === false ? `NOT THE PINNED ONE (${(b.differ || []).length >= 20 ? '20 or more' : (b.differ || []).length} names differ from the list)` : 'NOT HELD AGAINST THE PINNED LIST (no list of sums was there)'}`;
  let rec = null; try { rec = createHash('sha256').update(fs.readFileSync(RECORDER, 'utf8').replace(/\r\n/g, '\n')).digest('hex'); } catch { /* not read */ }
  const recorder = !rec ? 'the recorder NOT READ' : `the recorder of the sum ${rec}, ${rec === RECORDER_SUM ? 'PINNED' : 'CHANGED'}`;
  return `${site}; ${recorder}; the focus ${FOCUS}, ${FOCUS === 1 ? 'THE CUT\'S' : 'BRANDON\'S NUMBER'}`;
}
/** The status of the draw at this size, as one small file beside the frames: <home>/<size>/status.json. */
function writeStatus(more = {}) {
  if (!S) return null;
  const rate = rateNow(); const e = expected(rate); const gaps = missingFrames(rate);
  const joined = fs.existsSync(filmName(rate === 60 ? '60 fps' : '30 fps')) && !gaps.length;
  const joinS = joined ? 0 : JOIN_S[sizeAsked] || 600;
  const known = e.frames === 0 || e.left > 0;
  const finish = known ? new Date(Date.now() + (e.left + joinS) * 1000) : null;
  const scr = readScreen();
  const data = {
    written: new Date().toISOString(), size: S.res, rate, head: fullHead(), focus: FOCUS, browsers: pagesChosen(),
    frames: { even: count(0), odd: count(1), ofEach: FRAMES / 2 }, missing: gaps.length, gaps: runsOf(gaps).slice(0, 60),
    secondsLeft: finish ? Math.round(e.left + joinS) : null, finish: finish ? finish.toISOString() : null, finishSaid: finish ? localClock(finish) : 'NOT KNOWN YET: no trial seconds and no pass measured',
    basis: `${e.basis}; the joining ${joinS} s (an ESTIMATE of ours)`, black: Object.keys(scr.black).map(Number), broken: scr.broken.length, ...more,
  };
  try { paceSay(e, data.finishSaid); } catch { /* the pace is a line to read */ }
  try { data.pace = JSON.parse(fs.readFileSync(path.join(W, 'pace.json'), 'utf8')).said || null; } catch { data.pace = null; }
  try { const b = JSON.parse(fs.readFileSync(path.join(W, 'bound.json'), 'utf8')); data.bound = `${b.times} time${b.times === 1 ? '' : 's'} a frame of the draw was ended by its bound; the newest: frame ${b.frame} (${b.shot}), bound ${b.min} minutes, in the pass ${b.pass}; ${fs.existsSync(frameFile(b.frame)) ? 'a later try drew it: it was slow, not stuck' : 'no try has drawn it yet'}`; } catch { data.bound = null; }
  data.drawingsLeft = e.units; data.cruder = e.why;
  try { data.from = drawnFrom(); } catch { data.from = null; }
  // THE SAME FILM AT ANOTHER FOCUS NUMBER, drawn anew from its first frame, by the same seconds a drawing (decision
  // (1264) 5): what a restart would buy, to read before one is made. Each is an ESTIMATE; no trial is counted in it.
  data.otherFocus = null;
  if (e.per && !joined) {
    const rows = [1, 0.5, 0].map((f) => { const x = expected(rate, f, true); return x.per && x.left > 0 && !x.unknown ? { focus: f, hours: (x.left / 3600).toFixed(1), drawings: x.units } : null; });
    if (rows.every(Boolean)) data.otherFocus = `THE WHOLE FILM DRAWN ANEW, by the same seconds a drawing, each an ESTIMATE of the drawing alone (the trial, which a restart runs again, is not in it): ${rows.map((r) => `at the focus ${r.focus}: ${r.hours} hours (${r.drawings} drawings)${r.focus === FOCUS ? ', the number in use' : ''}`).join('; ')}. The seconds a drawing are those of the focus ${FOCUS}; at another number they may differ.`;
  }
  fs.writeFileSync(path.join(W, 'status.json'), JSON.stringify(data, null, 1) + '\n');
  return data;
}

// THE FRAMES OF A PASS, LOOKED OVER. An empty file, or a PNG not written to its end, is moved to <size>/broken and
// drawn again. A frame much smaller than its neighbours is measured; a black one that the cut makes black
// (tools/pc/dark-frames.json, when the commit holds one) is right. Any other black frame is drawn ONCE more, alone:
// black again, it is the film's own frame and is kept; not black, the first drawing was a fault and the second
// takes its place. At most three are drawn again in a pass: when those three are black twice, the rest of that
// pass's black frames are taken as the film's own. Nothing is deleted.
const PNG_HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_END = Buffer.from([0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
function pngState(file) {
  let fd = null;
  try {
    fd = fs.openSync(file, 'r'); const size = fs.fstatSync(fd).size;
    if (size === 0) return 'empty';
    const a = Buffer.alloc(8); fs.readSync(fd, a, 0, 8, 0);
    if (!a.equals(PNG_HEAD)) return 'not a png';
    if (size < 57) return 'cut short';
    const b = Buffer.alloc(8); fs.readSync(fd, b, 0, 8, size - 8);
    return b.equals(PNG_END) ? 'whole' : 'cut short';
  } catch { return 'unread'; } finally { if (fd !== null) try { fs.closeSync(fd); } catch { /* closed */ } }
}
const lumaOf = (file) => { const r = run('ffmpeg', ['-v', 'error', '-i', file, '-vf', 'scale=64:36:flags=area,format=gray', '-f', 'rawvideo', '-'], { raw: true }); return r.code === 0 && r.out && r.out.length ? meanOf(r.out) : null; };
const BLACK_UNDER = 4; // of 255, the mean of the whole frame
const screenFile = () => path.join(W, 'screen.json');
const readScreen = () => { try { return JSON.parse(fs.readFileSync(screenFile(), 'utf8')); } catch { return { black: {}, broken: [], again: [] }; } };
/** The frames the cut itself makes black (tools/pc/dark-frames.json: ranges of first and last, and single frames). */
function darkList() {
  const out = new Set();
  try {
    const d = JSON.parse(fs.readFileSync(path.join(repo, 'tools', 'pc', 'dark-frames.json'), 'utf8'));
    for (const k of d.frames || []) out.add(Number(k));
    for (const [a, b] of d.ranges || []) for (let k = Number(a); k <= Number(b); k += 1) out.add(k);
  } catch { /* no list: a black frame is then drawn a second time alone, three a pass at most */ }
  return out;
}
/** A black frame that needs no eye: the cut makes it so, or a second drawing alone was black as well (it, or three others of its pass). */
const blackFine = (r) => /by the cut|black twice|were black again/.test(r?.why || '');
function screen(label, list, words) {
  const rec = readScreen(); const taken = []; const fine = []; let notPng = 0;
  const aside = (k, why) => {
    const dir = path.join(W, 'broken'); fs.mkdirSync(dir, { recursive: true });
    fs.renameSync(frameFile(k), path.join(dir, `f${pad5(k)}-${Date.now()}.png`));
    rec.broken.push({ k, why, pass: label, at: clock() });
  };
  for (const k of list) {
    const f = frameFile(k); if (!fs.existsSync(f)) continue;
    const state = pngState(f);
    if (state === 'not a png') { notPng += 1; continue; }
    if (state !== 'whole') { aside(k, state); taken.push(k); continue; }
    fine.push([k, fs.statSync(f).size]);
  }
  const sizes = fine.map((x) => x[1]).sort((a, b) => a - b); const median = sizes.length ? sizes[sizes.length >> 1] : 0;
  const floor = S.mb * 1048576 * 0.02; const dark = darkList();
  let again = 0; let twice = 0; const fresh = [];
  for (const [k, size] of fine) {
    // Only a frame far smaller than its pass's others is opened (a black frame packs to a small file): under six tenths of the median.
    if (!(size < 0.6 * median || size < floor) || rec.black[k]) continue;
    const y = lumaOf(frameFile(k));
    if (y === null || y >= BLACK_UNDER) continue;
    if (dark.has(k)) { rec.black[k] = { y: Number(y.toFixed(2)), why: 'black by the cut (tools/pc/dark-frames.json)' }; continue; }
    if (again >= 3) { rec.black[k] = { y: Number(y.toFixed(2)), why: twice === again ? 'black; three of this pass were drawn again and were black again, so this one was not' : 'black; NOT drawn again (three of this pass were already)' }; fresh.push(k); continue; }
    again += 1;
    const dir = path.join(W, 'again'); const g = path.join(dir, `f${pad5(k)}.png`);
    fs.rmSync(g, { force: true });
    const out = pass(`again-${k}`, k, k + 1, 1, dir, words, { pages: 1 });
    const y2 = out.drawn === 1 && pngState(g) === 'whole' ? lumaOf(g) : null;
    if (y2 !== null && y2 >= BLACK_UNDER) {
      aside(k, `black (mean ${y.toFixed(2)} of 255); drawn again alone it is not (${y2.toFixed(2)}): the second drawing took its place`);
      fs.renameSync(g, frameFile(k)); rec.again.push({ k, y: Number(y.toFixed(2)), y2: Number(y2.toFixed(2)), pass: label });
    } else { if (y2 !== null) twice += 1; rec.black[k] = { y: Number(y.toFixed(2)), why: y2 === null ? 'black; a second drawing alone failed' : 'black twice: the film\'s own frame' }; fresh.push(k); }
  }
  fs.writeFileSync(screenFile(), JSON.stringify(rec) + '\n');
  if (notPng) say(`  ${notPng} files of this pass do not begin as a PNG does: not looked over`);
  if (taken.length) warn('frames-broken', `${label}: ${taken.length} frames were empty or not written to their end (${runsOf(taken).slice(0, 8).join(', ')}); moved to ${path.join(W, 'broken')} and drawn again.`);
  if (fresh.length) warn('frames-black', `${label}: ${fresh.length} frames are black and no list of ours says the cut makes them so (${runsOf(fresh).slice(0, 8).join(', ')}); kept. ${twice ? `${twice} of them were drawn a second time alone and were black again. ` : ''}Look at one: if the film is not black there, the card's drawing is at fault.`);
  return taken;
}

// SEVERAL BROWSERS ON ONE CARD (decision (1175), 8): the same 24 frames (16 wide of S14 from its first frame, 8 near
// of S06) are drawn with 1, 2 and 3 browsers into a folder of their own. A number of browsers counts only when every
// frame is the same to the bit as with one, with no lost context, no error and no browser opened again; the fastest
// that counts is taken when it saves a tenth or more. NOT RUN on a card: UNKNOWN whether two browsers at 3840 by
// 2160 fit the card's memory; when they do not, the trial says so and the draw goes with one.
const PAGES_SETS = [['wide', 2640, 2672, 2], ['S06', 1050, 1066, 2]];
function pagesTrial() {
  needSize();
  if (!fs.existsSync(path.join(W, 'args.txt'))) die('no check has passed at this size on this machine: run the step check first (it finds the browser\'s words that draw by the card)');
  const words = fs.readFileSync(path.join(W, 'args.txt'), 'utf8').trim();
  const given = Number(word('pages', 0));
  if (Number.isInteger(given) && given >= 1 && given <= 6) { keep('pages', { ok: true, chosen: given, speedup: 1, why: 'named by the word --pages: no trial' }); say(`=== BROWSERS AT ONCE: ${given}, named by the word --pages; no trial ===`); return; }
  const c = readState()[`check-${sizeAsked}`];
  const t = c?.table ? Object.fromEntries(c.table.map((r) => [r.name, (r.draw || 0) + (r.save || 0)])) : null;
  const one = t && t.wide > 0 && t.S06 > 0 ? 16 * t.wide + 8 * t.S06 : null;
  const est = one === null ? null : one * (1 + 1 / 2 + 1 / 3) + 180;
  say(`=== SEVERAL BROWSERS ON ONE CARD: A TRIAL, ${clock()}: 24 frames drawn with 1, 2 and 3 browsers. ${est === null ? 'Its length is NOT KNOWN (the check kept no seconds)' : `It should take about ${Math.ceil(est / 60)} minutes (an ESTIMATE from the check's own seconds)`} ===`);
  if (est !== null && est > 30 * 60) { keep('pages', { ok: true, chosen: 1, speedup: 1, why: `the trial would take about ${Math.ceil(est / 60)} minutes: not run` }); warn('pages-trial', `the browsers' trial would take about ${Math.ceil(est / 60)} minutes, so it is not run: the draw goes with one browser. The word --pages 2 names another number without a trial.`); return; }
  const rows = []; let firstSums = null;
  for (const n of [1, 2, 3]) {
    const dir = path.join(W, 'pages', `p${n}`);
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const t0 = Date.now(); let fine = true; let note = '';
    for (const [name, a, b, step] of PAGES_SETS) {
      const out = pass(`pages${n}-${name}`, a, b, step, dir, words === 'none' ? '' : words, { pages: n });
      if (!(out.code === 0 && out.lost === 0 && out.errors === 0 && out.reopened === 0)) { fine = false; note = `${name}: code ${out.code}, lost ${out.lost}, reopened ${out.reopened}, errors ${out.errors} ${out.firstError}`.slice(0, 200); }
    }
    const wall = (Date.now() - t0) / 1000;
    const sums = Object.fromEntries(fs.readdirSync(dir).filter((f) => /^f\d+\.png$/.test(f)).sort().map((f) => [f, sum(path.join(dir, f))]));
    if (n === 1) firstSums = sums;
    const differ = Object.keys(firstSums).filter((f) => sums[f] !== firstSums[f]);
    const row = { n, wall: Number(wall.toFixed(1)), fine, files: Object.keys(sums).length, differ: differ.length, note };
    rows.push(row);
    say(`  ${n} browser${n > 1 ? 's' : ''}: ${row.wall} s for ${row.files} of 24 frames; ${fine ? 'no loss, no error' : `NOT CLEAN (${note})`}; ${n === 1 ? 'the measure' : differ.length ? `${differ.length} FRAMES DIFFER from one browser's (the first: ${differ.slice(0, 4).join(', ')})` : 'every frame the same to the bit as with one browser'}`);
    if (n === 1 && !(fine && row.files === 24)) break;
  }
  const counts = rows.filter((r) => r.fine && r.files === 24 && r.differ === 0);
  const base = rows[0]; let best = counts.find((r) => r.n === 1) || null;
  for (const r of counts) if (best && r.wall < best.wall) best = r;
  const chosen = best && base.fine && best.wall <= 0.9 * base.wall ? best.n : 1;
  const speedup = chosen > 1 ? base.wall / best.wall : 1;
  keep('pages', { ok: true, chosen, speedup: Number(speedup.toFixed(2)), rows });
  say(`=== BROWSERS AT ONCE FOR THE DRAW: ${chosen}${chosen > 1 ? ` (${base.wall} s with one, ${best.wall} s with ${chosen}: x${speedup.toFixed(2)}; every frame the same to the bit)` : ' (no greater number was both the same to the bit and a tenth faster)'}. A pass that fails with more than one is drawn again with one. ===`);
}

/** The film with gaps: never under the final name. The nearest drawn frame is held in each gap; the gaps are listed. */
function joinIncomplete(missing, rate) {
  const all = framesOf(rate); const stepF = rate === 60 ? 1 : 2;
  if (missing.length >= all) die('no frame is saved at this size: there is no film to join. Run the draw (the same command).');
  const held = path.join(W, 'held');
  fs.rmSync(held, { recursive: true, force: true }); fs.mkdirSync(held, { recursive: true });
  const gone = new Set(missing);
  for (let i = 0; i < all; i += 1) {
    const k = i * stepF; let src = k;
    if (gone.has(k)) { for (let d = stepF; ; d += stepF) { if (k - d >= 0 && !gone.has(k - d)) { src = k - d; break; } if (k + d < FRAMES && !gone.has(k + d)) { src = k + d; break; } } }
    const to = path.join(held, `f${pad5(i)}.png`);
    try { fs.linkSync(frameFile(src), to); } catch { fs.copyFileSync(frameFile(src), to); }
  }
  const target = path.join(W, 'out', `${NAME} - Silent Picture ${rate} fps - ${S.res} - INCOMPLETE ${missing.length} of ${all} frames missing.mp4`);
  say(`THE JOIN OF A FILM WITH GAPS, ${clock()}: ${missing.length} of ${all} frames are not saved; the nearest drawn frame is held in each gap. It does NOT get the final name.`);
  film(path.join(held, 'f%05d.png'), rate, all, rate === 60 ? 16 : 18, target, []);
  fs.rmSync(held, { recursive: true, force: true });
  const gaps = runsOf(missing);
  fs.writeFileSync(path.join(report, `GAPS-${sizeAsked}.txt`), `${clock()}: ${missing.length} of ${all} frames are missing from ${path.basename(target)}\n${gaps.join('\n')}\n`);
  keep('join', { ok: true, rate, incomplete: missing.length, film: path.basename(target) });
  warn('incomplete', `THE FILM IS JOINED WITH ${missing.length} OF ${all} FRAMES MISSING, under a name that says so: ${path.basename(target)}. The gaps: ${gaps.slice(0, 12).join('; ')}${gaps.length > 12 ? `; and ${gaps.length - 12} more runs (report/GAPS-${sizeAsked}.txt)` : ''}. The same one command draws the gaps alone and joins under the final name.`);
  writeStatus({ stage: 'join' });
}

// THE PROOF (decision (1172), B 2): the file, its size, rate, frame count and length as ffprobe reads them; no frame
// missing, none cut short; the black frames named; a sheet of twelve frames under 3 MB, and one of the trial frames.
const PROOF_FRAMES = [60, 780, 1050, 1320, 1884, 1900, 2280, 2664, 2940, 3394, 3700, 4000];
function sheetOf(files, target, cols) {
  const dir = path.join(report, 'proof', 'small');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  let n = 0;
  for (const f of files) { if (!fs.existsSync(f)) continue; if (run('ffmpeg', ['-y', '-v', 'error', '-i', f, '-vf', 'scale=640:360:flags=area', '-q:v', '4', path.join(dir, `s${String(n).padStart(2, '0')}.jpg`)]).code === 0) n += 1; }
  if (!n) return null;
  for (const q of ['4', '8', '14']) {
    run('ffmpeg', ['-y', '-v', 'error', '-framerate', '1', '-start_number', '0', '-i', path.join(dir, 's%02d.jpg'), '-vf', `tile=${cols}x${Math.ceil(n / cols)}`, '-frames:v', '1', '-q:v', q, target]);
    if (fs.existsSync(target) && fs.statSync(target).size < 3 * 1048576) break;
  }
  fs.rmSync(dir, { recursive: true, force: true });
  return fs.existsSync(target) ? { file: target, pictures: n, mb: Number((fs.statSync(target).size / 1048576).toFixed(2)) } : null;
}
function proof() {
  needSize(); const rate = needRate();
  say(`=== THE PROOF, ${clock()} ===`);
  const all = framesOf(rate); const missing = missingFrames(rate);
  const j = readState()[`join-${sizeAsked}`];
  const target = missing.length || j?.incomplete ? (j?.film ? path.join(W, 'out', j.film) : null) : filmName(rate === 60 ? '60 fps' : '30 fps');
  const [w, h] = S.res.split('x').map(Number);
  let got = null;
  if (target && fs.existsSync(target)) {
    try {
      const p = JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_frames,pix_fmt:format=duration,size', '-of', 'json', target]).out);
      const v = p.streams[0];
      got = { width: v.width, height: v.height, rate: v.r_frame_rate, frames: Number(v.nb_frames), seconds: Number(Number(p.format.duration).toFixed(3)), bytes: Number(p.format.size), codec: v.codec_name, pix: v.pix_fmt };
    } catch { got = null; }
  }
  const cut = []; let notPng = 0;
  for (let k = 0; k < FRAMES; k += rate === 60 ? 1 : 2) { if (!fs.existsSync(frameFile(k))) continue; const s = pngState(frameFile(k)); if (s === 'not a png') notPng += 1; else if (s !== 'whole') cut.push(k); }
  const scr = readScreen(); const black = Object.keys(scr.black).map(Number).sort((a, b) => a - b);
  const blackOurs = black.filter((k) => blackFine(scr.black[k])); const blackOther = black.filter((k) => !blackOurs.includes(k));
  // THE FILM ITSELF, every frame of it in one reading: a black frame the draw's own look never opened is named here.
  let unseen = null;
  if (target && fs.existsSync(target)) {
    const raw = run('ffmpeg', ['-v', 'error', '-i', target, '-vf', 'scale=64:36:flags=area,format=gray', '-f', 'rawvideo', '-'], { raw: true });
    if (raw.code === 0 && raw.out && raw.out.length >= 2304) {
      const dark = darkList(); unseen = []; const stepOf = rate === 60 ? 1 : 2;
      for (let i = 0; i * 2304 + 2304 <= raw.out.length; i += 1) { if (meanOf(raw.out.subarray(i * 2304, i * 2304 + 2304)) < BLACK_UNDER && !dark.has(i * stepOf) && !scr.black[i * stepOf]) unseen.push(i * stepOf); }
    }
  }
  fs.mkdirSync(path.join(report, 'proof'), { recursive: true });
  const filmSheet = sheetOf(PROOF_FRAMES.map((k) => frameFile(k)), path.join(report, 'proof', `film-sheet-${sizeAsked}.jpg`), 4);
  const trialDir = path.join(report, `trial-${sizeAsked}`);
  const trialSheet = fs.existsSync(trialDir) ? sheetOf(fs.readdirSync(trialDir).filter((f) => /\.jpg$/.test(f)).sort().map((f) => path.join(trialDir, f)), path.join(report, 'proof', `trial-sheet-${sizeAsked}.jpg`), 7) : null;
  const want = { width: w, height: h, rate: `${rate}/1`, frames: all, seconds: all / rate };
  const tests = [
    ['the film is there under its final name', !!got && !missing.length && !j?.incomplete, target ? path.basename(target) : 'no film is joined'],
    [`the picture is ${w} by ${h}`, !!got && got.width === w && got.height === h, got ? `${got.width} by ${got.height}` : 'not read'],
    [`the rate is ${rate} a second`, !!got && got.rate === want.rate, got ? got.rate : 'not read'],
    [`the film has ${all} frames`, !!got && got.frames === all, got ? String(got.frames) : 'not read'],
    [`the film is ${want.seconds} seconds long`, !!got && Math.abs(got.seconds - want.seconds) < 0.02, got ? `${got.seconds} s` : 'not read'],
    ['no frame is missing', missing.length === 0, missing.length ? `${missing.length} missing: ${runsOf(missing).slice(0, 10).join('; ')}` : `${all} of ${all} saved`],
    ['no frame is empty or cut short', cut.length === 0, cut.length ? runsOf(cut).slice(0, 10).join('; ') : `every frame is a PNG written to its end${notPng ? ` (${notPng} files do not begin as a PNG does: not judged)` : ''}`],
    ['no black frame is left unexplained', blackOther.length === 0 && unseen !== null && unseen.length === 0, `${black.filter((k) => /by the cut/.test(scr.black[k].why)).length} black frames of the draw are on the list of the cut's own (tools/pc/dark-frames.json); ${blackOurs.length - black.filter((k) => /by the cut/.test(scr.black[k].why)).length} more were black in a second drawing alone as well, so they are the film's own${blackOurs.length ? ` (all: ${runsOf(blackOurs).slice(0, 8).join('; ')})` : ''}; ${blackOther.length} black with no second drawing${blackOther.length ? ` (${runsOf(blackOther).slice(0, 10).join('; ')})` : ''}; the film itself read whole: ${unseen === null ? 'NOT READ' : `${unseen.length} black frames that are neither on the list nor in the draw's record${unseen.length ? ` (${runsOf(unseen).slice(0, 10).join('; ')}): look at one; if the film is not black there, move those frames out of ${path.join(W, 'frames')} and run the one command again` : ''}`}`],
    ['the sheet of twelve frames is made, under 3 MB', !!filmSheet && filmSheet.mb < 3, filmSheet ? `${filmSheet.pictures} frames, ${filmSheet.mb} MB` : 'not made'],
  ];
  const ok = tests.every((x) => x[1]);
  // The warnings passed on the way are named in the proof, so that no reader takes "every line true" for "nothing to look at".
  const warned = (() => { try { return fs.readFileSync(path.join(home, 'warnings.txt'), 'utf8').split(/\r?\n/).filter(Boolean); } catch { return []; } })();
  const toLook = new Set(warned.filter((l) => / \| frames-black \| /.test(l)).map((l) => l.replace(/^[^|]*\| /, ''))).size; // a warning written twice is one
  const lines = [`# THE PROOF OF THE FILM, ${clock()}`, '', ok ? `DONE: every line below is true.${toLook ? ` YET ${toLook} WARNING${toLook > 1 ? 'S' : ''} OF BLACK FRAMES ASK FOR YOUR EYE (the last line below): look before the film is called done.` : ''}` : `NOT DONE: ${tests.filter((x) => !x[1]).length} of ${tests.length} lines below are not true.`, '',
    ...tests.map(([name, yes, what]) => `- ${yes ? 'TRUE' : 'NOT TRUE'}: ${name}. ${what}`), '',
    `- the film: ${target || 'none'}${got ? `, ${(got.bytes / 1048576).toFixed(1)} MB, ${got.codec}, ${got.pix}` : ''}`,
    `- its sha256: ${target && fs.existsSync(target) ? sum(target) : 'none'}`,
    `- DRAWN FROM: ${drawnFrom()}`,
    `- head ${fullHead()}; focus ${FOCUS}; frames drawn again after a black first drawing: ${scr.again.length}; frames moved to broken and drawn again: ${scr.broken.length}`,
    `- the sheets: ${filmSheet ? path.basename(filmSheet.file) : 'none'} (frames ${PROOF_FRAMES.join(', ')} of ${FRAMES}), ${trialSheet ? `${path.basename(trialSheet.file)} (${trialSheet.pictures} trial frames, ${trialSheet.mb} MB)` : 'no trial sheet'}`,
    `- warnings passed on the way: ${warned.length} line${warned.length === 1 ? '' : 's'} in ${path.join(home, 'warnings.txt')}${toLook ? `; ${toLook} warning${toLook === 1 ? '' : 's'} among them of black frames that no list of the cut explains, with the words "Look at one": open such a frame; if the film should not be black there, the drawing is at fault and the film is not done` : '; none of them names an unexplained black frame'}`, ''];
  fs.writeFileSync(path.join(report, `PROOF-${sizeAsked}.md`), tilde(lines.join('\n')));
  for (const l of lines) if (l) say(l);
  keep('proof', { ok, rate, tests: tests.map(([name, yes, what]) => ({ name, yes, what: tilde(String(what)).slice(0, 300) })) });
  if (!ok) warn('proof', `THE PROOF IS NOT WHOLE: ${tests.filter((x) => !x[1]).map((x) => x[0]).join('; ')}. See ${path.join(report, `PROOF-${sizeAsked}.md`)}.`);
  writeStatus({ stage: 'proof', proof: ok });
  say(`=== THE PROOF: ${ok ? 'DONE, every line true' : 'NOT DONE'} ===`);
}

// THE PC KEPT AWAKE (Windows): the sleep on mains is read, kept in a file, set to never, and put back at the end.
const sleepFile = path.join(home, 'sleep-before.txt');
const sleepRead = () => { const m = /Current AC Power Setting Index:\s*0x([0-9a-f]+)/i.exec(run('powercfg', ['/query', 'SCHEME_CURRENT', 'SUB_SLEEP', 'STANDBYIDLE']).out); return m ? parseInt(m[1], 16) : null; };
function awake() {
  if (!WIN) { say('keeping awake: not Windows, nothing is changed here (a Mac: start the tool under caffeinate -is)'); return; }
  if (!fs.existsSync(sleepFile)) {
    const was = sleepRead();
    if (was === null) { say('keeping awake: the PC\'s sleep on mains could not be read, so it is NOT changed. See that the PC does not sleep (PC-RENDER.md, section 6).'); return; }
    fs.writeFileSync(sleepFile, `${was}\n`);
  }
  run('powercfg', ['/change', 'standby-timeout-ac', '0']);
  // Read back: the change is believed only when the PC itself says never (0).
  const now = sleepRead();
  if (now === 0) say(`keeping awake: the sleep on mains was ${fs.readFileSync(sleepFile, 'utf8').trim()} s (kept in ${sleepFile}); it is set to never until the film is joined`);
  else say(`KEEPING AWAKE: THE SLEEP ON MAINS COULD NOT BE SET TO NEVER (it reads ${now === null ? 'nothing' : `${now} s`} after the change; its old value is kept in ${sleepFile}). The draw goes on. See yourself that the PC does not sleep (PC-RENDER.md, section 6), and say so in your report.`);
}
function asleep() {
  if (!WIN || !fs.existsSync(sleepFile)) { say('the sleep on mains was not changed by this tool: nothing to put back'); return; }
  const old = fs.readFileSync(sleepFile, 'utf8').trim();
  run('powercfg', ['/setacvalueindex', 'SCHEME_CURRENT', 'SUB_SLEEP', 'STANDBYIDLE', old]);
  run('powercfg', ['/setactive', 'SCHEME_CURRENT']);
  const now = sleepRead();
  if (String(now) !== old) { say(`THE SLEEP ON MAINS COULD NOT BE PUT BACK to ${old} s (it reads ${now === null ? 'nothing' : `${now} s`}). Its old value stays in ${sleepFile}. Nothing waits on it; it is noted for whoever comes back to the PC: Settings, System, Power, the sleep when plugged in.`); return; }
  fs.rmSync(sleepFile, { force: true });
  say(`the sleep on mains is put back to ${old} s`);
}

/** The film's shots on the grid of 60, from cut/shots.json: each a code, its first frame and the first not its own. */
function shotsOfFilm() {
  let file;
  try { file = JSON.parse(fs.readFileSync(path.join(repo, 'cut', 'shots.json'), 'utf8')); } catch (e) { die(`cut/shots.json could not be read (${first(String(e))}), so the draw by shots has no shots. Yours to mend.`); }
  const by = FRAMES / Number(file.frames);
  const shots = (Array.isArray(file.shots) ? file.shots : []).map((x) => ({ code: String(x.code), a: Number(x.f0) * by, b: Number(x.f1) * by }));
  let at = 0;
  for (const x of shots) { if (!Number.isInteger(x.a) || !Number.isInteger(x.b) || x.a !== at || x.b <= x.a || x.a % 2 !== 0) die(`cut/shots.json: the shot ${x.code} (${x.a} to ${x.b} of ${FRAMES}) does not follow the shot before it at ${at}, so the shots do not cover the film once. Yours to mend.`); at = x.b; }
  if (!shots.length || at !== FRAMES) die(`cut/shots.json: its shots end at ${at}, not at ${FRAMES}. Yours to mend.`);
  const strange = SHOTS_IN_STEPS_OF_1.filter((c) => !shots.some((x) => x.code === c));
  if (strange.length) die(`the list of shots in steps of 1 names ${strange.join(', ')}: no shot of cut/shots.json. Yours to mend.`);
  return shots;
}
/**
 * The units of the draw, in their order: every even unit first (and with them the shots drawn in steps of 1), so
 * the film at 30 a second stands whole before any odd frame; then the odd units. At 30 a second: the even alone.
 * A unit: its label, its shot, the frames it gives the film (`want`), and how the recorder is asked for them.
 */
function unitsOf(rate, shots) {
  const seq = (a, b, step) => { const out = []; for (let k = a; k < b; k += step) out.push(k); return out; };
  const even = []; const odd = [];
  for (const x of shots) {
    if (rate === 60 && SHOTS_IN_STEPS_OF_1.includes(x.code)) { even.push({ label: `both-${x.code}`, kind: 'both', ...x, step: 1, want: seq(x.a, x.b, 1), stand: [], toss: [] }); continue; }
    even.push({ label: `even-${x.code}`, kind: 'even', ...x, step: 2, want: seq(x.a, x.b, 2), stand: [], toss: [] });
    // An odd unit: the recorder is asked for every frame of the shot in steps of 1, and an empty file stands in the
    // scratch folder for each even frame after the first (the recorder draws no frame whose file is there). So the
    // one browser draws the shot's first frame and then its odd frames in their order. The first frame is thrown away.
    odd.push({ label: `odd-${x.code}`, kind: 'odd', ...x, step: 1, want: seq(x.a + 1, x.b, 2), stand: seq(x.a + 2, x.b, 2), toss: [x.a] });
  }
  return rate === 60 ? [...even, ...odd] : even;
}
const unitWhole = (u) => u.want.every((k) => fs.existsSync(frameFile(k)));
function drawByShots(rate, words) {
  const units = unitsOf(rate, shotsOfFilm());
  const scratch = path.join(W, 'run');
  const inScratch = (k) => path.join(scratch, `f${String(k).padStart(5, '0')}.png`);
  say(`THE DRAW BY SHOTS: ${units.length} units (${units.filter((u) => u.kind === 'even').length} even${rate === 60 ? `, ${units.filter((u) => u.kind === 'odd').length} odd, ${units.filter((u) => u.kind === 'both').length} in steps of 1` : ''}), each a fresh browser begun at its shot's first frame; a unit's frames enter ${path.join(W, 'frames')} only when it was drawn whole in one run. The scratch folder: ${scratch}`);
  say(DRAW_BY === 'shots' && !argv.includes('--by-shots') ? 'It stands without a word (DRAW_BY in this tool).' : 'It was asked by the word --by-shots; without a word this tool draws by spans (ruled Dec 17, 2026). The draw by shots is NOT RUN with the real recorder; it is there to take, by your own choice, where the draw by spans stands in the way. Say in your report that the film was drawn by shots.');
  const aside = [];
  let told30 = false;
  const film30 = () => {
    if (told30) return;
    told30 = true;
    if (count(0) === FRAMES / 2) checkpoint();
    else say(`the film at 30 a second is NOT joined: ${FRAMES / 2 - count(0)} even frames are not saved`);
  };
  for (const u of units) {
    if (u.kind === 'odd') film30(); // every even unit has had its turn
    if (unitWhole(u)) { say(`${u.label} (${u.a} to ${u.b}): whole already`); continue; }
    let whole = false;
    for (let attempt = 1; attempt <= UNIT_TRIES && !whole; attempt += 1) {
      const gb = freeGb();
      if (gb < LEAST_GB) die(`under ${LEAST_GB} GB free (${gb}) at ${home}: nothing more is drawn; what is drawn stays. ${diskWays()}`);
      // The scratch folder is the tool's own and is emptied when a unit begins: what lies there is of a unit that did not end whole.
      fs.rmSync(scratch, { recursive: true, force: true }); fs.mkdirSync(scratch, { recursive: true });
      for (const k of u.stand) fs.writeFileSync(inScratch(k), '');
      const t0 = Date.now();
      const out = pass(u.label, u.a, u.b, u.step, scratch, words, { attempt });
      const seconds = (Date.now() - t0) / 1000;
      const asked = u.want.length + u.toss.length;
      const got = u.want.filter((k) => { try { return fs.statSync(inScratch(k)).size > 0; } catch { return false; } }).length;
      whole = out.lost === 0 && out.reopened === 0 && out.errors === 0 && out.drawn === asked && got === u.want.length;
      if (whole) {
        // Only now do the unit's frames enter the film's folder; a frame of the same number lying there gives way.
        for (const k of u.want) fs.renameSync(inScratch(k), frameFile(k));
        say(`${u.label} (${u.a} to ${u.b}): ${u.want.length} frames in ${seconds.toFixed(0)} s, ${(seconds / u.want.length).toFixed(2)} s a frame (draw ${out.draw.toFixed(2)} s, save ${out.save.toFixed(2)} s)${u.toss.length ? `; frame ${u.toss.join(', ')} drawn first and thrown away` : ''}; try ${attempt}; ended ${clock()}; free disk ${gb} GB | ${out.renderer}`);
      } else {
        say(`${u.label} (${u.a} to ${u.b}): NOT WHOLE at try ${attempt} of ${UNIT_TRIES}, after ${seconds.toFixed(0)} s: code ${out.code} | drawn ${out.drawn} of ${asked} | saved ${got} of ${u.want.length} | lost ${out.lost} | reopened ${out.reopened} | errors ${out.errors} ${out.firstError}. None of its frames is kept${attempt < UNIT_TRIES ? '; it is drawn again from its shot\'s first frame' : ''}.`);
      }
    }
    fs.rmSync(scratch, { recursive: true, force: true });
    if (!whole) { aside.push(u.label); say(`${u.label}: SET ASIDE after ${UNIT_TRIES} draws that were not whole. Its log: ${path.join(W, 'log', u.label + '.log')}. The draw goes on with the next unit.`); }
  }
  film30();
  status();
  if (aside.length) die(`${aside.length} UNITS WERE SET ASIDE AND ARE NOT DRAWN: ${aside.join(', ')}. What stands can be joined as it is, under a name that says INCOMPLETE (the step join). Run the same command once more: it draws only the units that do not stand whole, each from its shot's first frame. If they are set aside again, read their logs' last 40 lines: they are yours to mend.`);
  keep('draw', { ok: true, rate, way: 'by shots', units: units.length });
}

function draw() {
  needSize();
  const rate = needRate();
  const st = readState();
  // No stop for a check or a look gate that has not passed: guards() says each as a warning in the walk-away run, or stops
  // with the word that goes round it. With no words found by a check, the recorder's own words stand alone.
  const argsFile = path.join(W, 'args.txt');
  guards();
  if (!fs.existsSync(argsFile)) warn('words', `no check has found the browser's added words at this size (${argsFile} is missing): the draw goes with none added, the recorder's own alone.`);
  const words = fs.existsSync(argsFile) ? fs.readFileSync(argsFile, 'utf8').trim() : 'none';
  say(`=== THE DRAW AT ${S.res}, ${rate} a second, ${clock()}; head ${run('git', ['rev-parse', 'HEAD']).out.trim()}; words: look=${LOOK}; the browser's added words: ${words} ===`);
  const bu = st[`build-${sizeAsked}`] ?? st.build;
  say(`the site drawn from: ${bu?.way || 'not recorded'}${bu?.site ? ` (commit ${bu.site})` : ''}`);
  status();
  awake();
  say(focusLine());
  if (!BY_SPANS) { drawByShots(rate, words === 'none' ? '' : words); return; }
  say('THE DRAW BY SPANS (the old way: the word --by-spans, or DRAW_BY in this tool). A draw begun again by it begins at the first missing frame, in the middle of a shot, and two spans (3428, 3885) begin in the middle of a shot: a frame begun so may differ a little from the frame of a run. Write into CHANGES.md that the film was drawn by spans.');
  say(DRAW_BY === 'spans' && !argv.includes('--by-spans') ? 'It stands without a word (DRAW_BY in this tool, ruled Dec 17, 2026). The other way is the draw by shots, by the word --by-shots: NOT RUN with the real recorder; it is there to take, by your own choice, where the draw by spans stands in the way.' : 'It was asked by the word --by-spans.');
  say(boundsSaid());
  // A shot named in SHOTS_IN_STEPS_OF_1, at 60 a second: ONE pass from its first frame to its end in steps of 1, before
  // any span. A shot whose frames all stand is passed by; one that stands in part is cleared and drawn again whole.
  // The spans' loop below is as it was: it counts only frames not saved, and the recorder passes by a saved frame.
  if (rate === 60 && SHOTS_IN_STEPS_OF_1.length) {
    for (const x of shotsOfFilm().filter((y) => SHOTS_IN_STEPS_OF_1.includes(y.code))) {
      const label = `both-${x.code}`;
      const want = []; for (let k = x.a; k < x.b; k += 1) want.push(k);
      if (want.every((k) => fs.existsSync(frameFile(k)))) { say(`${label} (${x.a} to ${x.b}): whole already`); continue; }
      const gb = freeGb();
      if (gb < LEAST_GB) die(`under ${LEAST_GB} GB free (${gb}) at ${home}: nothing more is drawn; what is drawn stays. ${diskWays()}`);
      for (const k of want) fs.rmSync(frameFile(k), { force: true });
      say(`${label} (${x.a} to ${x.b}): ${want.length} frames in ONE pass in steps of 1, before any span; began ${clock()}, free disk ${gb} GB`);
      const out = pass(label, x.a, x.b, 1, path.join(W, 'frames'), words === 'none' ? '' : words);
      const got = want.filter((k) => fs.existsSync(frameFile(k))).length;
      say(`  code ${out.code} | ${out.renderer} | drawn ${out.drawn} | saved ${got} of ${want.length} | draw ${out.draw.toFixed(2)} s | save ${out.save.toFixed(2)} s | lost ${out.lost} | reopened ${out.reopened} | errors ${out.errors} ${out.firstError}`);
      if (!(out.lost === 0 && out.reopened === 0 && out.errors === 0 && got === want.length)) {
        for (const k of want) fs.rmSync(frameFile(k), { force: true });
        die(`${label} WAS NOT DRAWN WHOLE IN ONE PASS, so none of its frames is kept. Its log: ${path.join(W, 'log', label + '.log')}. Run the same command once more: it is drawn again from its shot's first frame. If it stops here again, read the log's last 40 lines: it is yours to mend.`);
      }
    }
  }
  const framesDir = path.join(W, 'frames');
  const added = words === 'none' ? '' : words;
  const startOf = (s, parity) => ((s.a - parity) % 2 !== 0 ? s.a + 1 : s.a);
  const todoOf = (s, parity) => { let n = 0; for (let k = startOf(s, parity); k < s.b; k += 2) if (!fs.existsSync(frameFile(k))) n += 1; return n; };
  // ONE PASS of a span's even or odd frames: drawn, looked over, measured, and the finish told anew.
  const drawOnce = (label, s, i, parity, pages, trySaid, attempt = 1) => {
    const gb = freeGb();
    if (gb < LEAST_GB) die(`under ${LEAST_GB} GB free (${gb}) at ${home}: nothing more is drawn, since a frame half written is worse than none; what is drawn stays. ${diskWays()}`);
    const before = todoOf(s, parity);
    const lacked = []; for (let k = startOf(s, parity); k < s.b; k += 2) if (!fs.existsSync(frameFile(k))) lacked.push(k);
    say(`${label} (${s.kind}, ${s.a} to ${s.b}): ${before} frames to draw, ${trySaid}, ${pages} browser${pages > 1 ? 's' : ''}, a frame's bound ${boundMin(attempt)} minutes; began ${clock()}, free disk ${gb} GB`);
    const t0 = Date.now();
    const out = pass(label, startOf(s, parity), s.b, 2, framesDir, added, { pages, attempt });
    const wall = (Date.now() - t0) / 1000;
    say(`  code ${out.code} | ${out.renderer} | drawn ${out.drawn} | draw ${out.draw.toFixed(2)} s | save ${out.save.toFixed(2)} s | lost ${out.lost} | reopened ${out.reopened} | errors ${out.errors} ${out.firstError}`);
    const list = []; for (let k = startOf(s, parity); k < s.b; k += 2) list.push(k);
    screen(label, list, added);
    const after = todoOf(s, parity);
    const counts = countsAt(FOCUS); const brought = lacked.filter((k) => fs.existsSync(frameFile(k)));
    if (before - after > 0) notePass({ label, span: i, parity, frames: before - after, ...(counts ? { drawings: brought.reduce((a, k) => a + counts[Math.floor(k / 2)], 0) } : {}), wall: Number(wall.toFixed(1)), pages, at: clock() });
    const now = writeStatus({ stage: 'draw', pass: label });
    say(`  ${before - after} frames in ${wall.toFixed(0)} s. EXPECTED FINISH: ${now.finishSaid} (${now.basis})`);
    return after;
  };
  writeStatus({ stage: 'draw' });
  for (const parity of rate === 60 ? [0, 1] : [0]) {
    const pname = parity ? 'odd' : 'even';
    SPANS.forEach((s, i) => {
      const label = `${pname}-${String(i + 1).padStart(2, '0')}`;
      let left = todoOf(s, parity);
      if (!left) { say(`${label} (${s.kind}, ${s.a} to ${s.b}): whole already`); return; }
      // A pass is drawn up to three times; the second and third with ONE browser, whatever the first had.
      for (let n = 1; left && n <= UNIT_TRIES; n += 1) left = drawOnce(label, s, i, parity, n === 1 ? pagesChosen() : 1, `try ${n} of ${UNIT_TRIES}`, n);
      if (left) warn('frames-missing', `${label}: ${left} frames are not saved after ${UNIT_TRIES} tries (its log: ${path.join(W, 'log', label + '.log')}). The draw goes on; the sweep at the end tries them once more.`);
    });
    if (parity === 0) {
      if (count(0) === FRAMES / 2) { try { checkpoint(); } catch (e) { if (!(e instanceof Stop)) throw e; warn('film-30', `the film at 30 a second could not be joined (${e.message}). The draw goes on.`); } }
      else say(`the even frames are not whole (${FRAMES / 2 - count(0)} missing): no film at 30 a second is joined at this point`);
    }
  }
  // ONE SWEEP over every frame still missing (decision (1175), 6b), each span's with one browser.
  if (missingFrames(rate).length) {
    say(`THE SWEEP, ${clock()}: ${missingFrames(rate).length} frames are still missing after their passes; each span's are tried once more, with one browser`);
    for (const parity of rate === 60 ? [0, 1] : [0]) SPANS.forEach((s, i) => { if (todoOf(s, parity)) drawOnce(`sweep-${parity ? 'odd' : 'even'}-${String(i + 1).padStart(2, '0')}`, s, i, parity, 1, 'the sweep', UNIT_TRIES); });
  }
  const still = missingFrames(rate);
  status();
  keep('draw', { ok: true, rate, missing: still.length, browsers: pagesChosen() });
  if (still.length) warn('frames-missing', `THE DRAW ENDED WITH ${still.length} OF ${framesOf(rate)} FRAMES MISSING: ${runsOf(still).slice(0, 12).join('; ')}. The film is joined under a name that says INCOMPLETE; the same one command draws the gaps alone and joins under the final name.`);
  else say(`=== THE DRAW IS WHOLE, ${clock()}: ${framesOf(rate)} of ${framesOf(rate)} frames ===`);
}

// HIS HOME FOLDER IS WRITTEN AS ~ in everything that may leave the PC: the repository is public.
function tilde(text) {
  const h = os.homedir();
  if (!h || h.length < 4) return text;
  const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const forms = [...new Set([h.split('\\').join('\\\\'), h, h.split('\\').join('/')])];
  let out = String(text);
  for (const f of forms) out = out.replace(new RegExp(esc(f), WIN ? 'gi' : 'g'), '~');
  return out;
}

/** THE BLOCK Brandon copies into the remote team's chat after ready: under 60 lines, no folder of his by its whole name. */
function block() {
  const st = readState();
  const of = (k) => st[`${k}-${sizeAsked}`] || st[k] || null;
  const pre = of('preflight'); const bu = of('build'); const ch = of('check'); const de = of('detail'); const lo = of('look');
  const mark = (x) => (x ? (x.ok ? 'passed' : `NOT PASSED (${String(x.why || '').slice(0, 90)})`) : 'not run');
  const rate = Number(rateAsked) || ch?.rate || pre?.rate || 60;
  const L = [];
  L.push('===== CTB PC READY REPORT: BEGIN (copy from this line) =====');
  L.push(`system: ${pre?.system || `${os.type()} ${os.release()} ${os.arch()}`}`);
  L.push(`node ${pre?.node || process.versions.node}; ${pre?.ffmpeg || 'ffmpeg not read'}`);
  const headNow = fullHead();
  const elsewhere = [['preflight', pre], ['build', bu], ['check', ch], ['detail', de], ['look', lo]].filter(([, x]) => x && x.head !== headNow).map(([k, x]) => `${k} (${String(x.head || 'no head').slice(0, 8)})`);
  L.push(`commit: ${headNow}; size ${S ? S.res : 'not named'}; rate ${rate} a second`);
  L.push(elsewhere.length ? `STEPS RECORDED AT ANOTHER COMMIT, which do not count: ${elsewhere.join(', ')}. Run ready again.` : 'every step below was run at this commit');
  L.push(`free disk: ${pre?.freeGb ?? '?'} GB at the start (needed ${pre?.needGb ?? '?'} GB), ${freeGb()} GB now`);
  L.push(`the site: ${bu?.way ? `${bu.way}${bu.site ? ` (commit ${bu.site})` : ''}` : 'not known'}${bu?.hereDiffer ? `. BUILT ON THIS PC IT DIFFERED, the first names: ${bu.hereDiffer.slice(0, 10).join(', ')}` : ''}`);
  L.push(`drawn by: ${ch?.renderer || 'not known'}`);
  L.push(`${focusLine(ch?.focus ?? 1)}${de && (de.focus ?? 1) !== (ch?.focus ?? 1) ? `. THE CLOSE FRAMES WERE DRAWN AT ANOTHER FOCUS, ${de.focus ?? 1}: run ready again` : ''}`);
  L.push(`the browser's added words that drew: ${ch?.words || 'not known'}`);
  L.push(`steps: preflight ${mark(pre)} | build ${mark(bu)}${bu?.files ? ` (${bu.files} files, ${bu.same === true ? '0 differ' : bu.same === false ? 'DIFFER' : 'not compared'})` : ''} | check ${mark(ch)} | detail ${mark(de)} | look ${mark(lo)}`);
  if (ch?.table) {
    L.push('seconds a frame at the final tier, draw + save (samples of its two frames):');
    for (const r of ch.table) L.push(`  ${r.name}: ${r.draw} + ${r.save} (${r.samples})${r.lost ? ` LOST CONTEXTS ${r.lost}` : ''}${r.errors ? ` ERRORS ${r.errors}` : ''}`);
    L.push(`the whole film at ${S ? S.res : '?'}, ${rate} a second, by those seconds: ${(rate === 60 ? ch.hours : ch.hours / 2).toFixed(1)} hours${rate === 60 ? ` (the even frames first: ${(ch.hours / 2).toFixed(1)})` : ''}`);
    L.push(`a frame on disk: ${ch.frameMb} MB (${ch.saved} of 14 trial frames saved); the film's ${framesOf(rate)} frames by it: ${Math.round((ch.frameMb * framesOf(rate)) / 1024)} GB`);
  }
  if (lo?.rows) {
    L.push(`the look gate, ${lo.rows.length} frames by this card beside the same drawn remotely (whole dB / worst square dB):`);
    for (const r of lo.rows) L.push(`  ${r.tag}: ${r.whole != null ? `${r.whole} / ${r.square} ${r.ok ? 'over the floors' : 'UNDER A FLOOR'}${r.beside === 'drawn remotely' ? '' : r.word ? ` (BESIDE THIS PC'S OWN SOFTWARE, BY THE WORD --own-picture; beside the remote picture ${r.remoteWhole != null ? `${r.remoteWhole} / ${r.remoteSquare}` : 'not measured'})` : ' (BESIDE THIS PC\'S OWN SOFTWARE)'}` : `NOT DRAWN ${String(r.why || '').slice(0, 80)}`}`);
    L.push(`software frames on this PC the same to the bit as the pins: ${lo.softwareAsItWas} of ${lo.softwareLines}`);
  }
  L.push(`the 21 frames at ${S ? S.res : 'the size asked'}: ${S ? path.join(W, 'check') : '?'}; the report: ${path.join(report, 'REPORT.md')}`);
  L.push('===== CTB PC READY REPORT: END =====');
  const text = tilde(L.join('\n'));
  fs.writeFileSync(path.join(report, `BLOCK${S ? '-' + sizeAsked : ''}.txt`), text + '\n');
  console.log('\n' + text + '\n');
}

// NOTHING LEAVES THE PC BY THIS TOOL. The small proofs go to the PC's own branch by tools/pc/walk.mjs (decision (1172), B 7 and 8).
function writeReport() {
  const st = readState();
  const notes = path.join(report, 'NOTES.md');
  const lines = ['# Christmas Tree Builder: the film on the PC, report', '', `Written ${clock()} by tools/pc/film.mjs on ${os.type()} ${os.release()}.`, '', '## Steps', ''];
  for (const [k, v] of Object.entries(st)) if (k.startsWith('build') && v.way) lines.push(`- THE SITE (${k}): ${v.way}${v.site ? `, commit ${v.site}` : ''}${v.hereDiffer ? `. BUILT ON THIS PC IT DIFFERED, the first names: ${v.hereDiffer.slice(0, 10).join(', ')}` : ''}`);
  for (const [k, v] of Object.entries(st)) lines.push(`- ${k}: ${v.ok ? 'passed' : 'NOT PASSED'}, ${v.at}; ${JSON.stringify(Object.fromEntries(Object.entries(v).filter(([n]) => !['ok', 'at', 'rows', 'differ'].includes(n))))}`);
  for (const [k, v] of Object.entries(st)) if (v.rows && v.rows.length && v.rows.every((r) => r.tag === undefined && r.n !== undefined)) { lines.push('', `## ${k}: the browsers' trial`, '', ...v.rows.map((r) => `- ${r.n} at once: ${r.wall} s${r.n > 1 ? (r.fine && !r.differ ? ', the same picture to the bit' : ', NOT counted (it failed or its picture differed)') : ''}`), `- chosen: ${v.chosen ?? 1}`); }
  for (const [k, v] of Object.entries(st)) if (v.rows && v.rows.some((r) => r.tag !== undefined)) { lines.push('', `## ${k}: the frames`, ''); for (const r of v.rows) lines.push(`- ${r.tag}: ${r.ok ? '' : 'UNDER A FLOOR OR NOT DRAWN '}${r.whole != null ? `whole ${r.whole} dB, worst square ${r.square} dB at ${r.at}` : r.why}${r.word && r.whole != null ? `; BESIDE THIS PC'S OWN SOFTWARE PICTURE BY THE WORD --own-picture, typed on the command; beside the picture drawn remotely: ${r.remoteWhole != null ? `whole ${r.remoteWhole} dB, worst square ${r.remoteSquare} dB` : 'not measured'}` : ''}`); }
  lines.push('', '## The agent\'s notes', '', fs.existsSync(notes) ? fs.readFileSync(notes, 'utf8') : '(none: report/NOTES.md is not written)', '');
  fs.writeFileSync(path.join(report, 'REPORT.md'), lines.join('\n'));
}

const STEPS = { clear, awake, preflight, build, check, detail, look, pages: pagesTrial, draw, join, proof, status, asleep, block };
const FILM_ORDER = ['preflight', 'build', 'check', 'detail', 'look', 'pages', 'draw', 'join', 'proof', 'asleep'];
const order = stepAsked === 'film' ? FILM_ORDER : stepAsked === 'ready' ? ['preflight', 'build', 'check', 'detail', 'look'] : stepAsked === 'render' ? ['draw', 'join', 'asleep'] : [stepAsked];
if (stepAsked === 'sums') {
  const target = word('write');
  if (!target) { console.log('usage: node tools/pc/film.mjs sums --write <file>'); process.exit(1); }
  const commit = word('commit', shortHead());
  const files = distSums(path.resolve(word('dist', path.join(repo, 'dist'))), commit);
  fs.writeFileSync(target, JSON.stringify({ commit, said: 'the sums of the built site (VITE_CTB_REVIEW=1 npm run build), the commit\'s short hash, the scripts\' hashed names and the numbers of the two counters (nextScreenshot, nextPreview) taken out', files }, null, 1) + '\n');
  console.log(`${Object.keys(files).length} files' sums written to ${target}`);
  process.exit(0);
}
if (stepAsked === 'site') {
  try { makeSite(); } catch (e) { console.log(e instanceof Stop ? `STOPPED: ${e.message}` : e.stack); process.exit(1); }
  process.exit(0);
}
if (stepAsked === 'looksums') {
  const from = word('from'); const target = word('write');
  if (!from || !target) { console.log('usage: node tools/pc/film.mjs looksums --from <folder> --write <file> [--commit <hash>]'); process.exit(1); }
  const files = Object.fromEntries(fs.readdirSync(from).filter((f) => /^pin-.*\.png$/.test(f)).sort().map((f) => [f, sum(path.join(from, f))]));
  fs.writeFileSync(target, JSON.stringify({ commit: word('commit', shortHead()), said: 'the film\'s pinned frames (cut/pins.json) drawn remotely in software, 960 by 540, by tools/film-pins.mjs --keep', files }, null, 1) + '\n');
  console.log(`${Object.keys(files).length} pictures' sums written to ${target}`);
  process.exit(0);
}
if (!order.every((s) => STEPS[s])) {
  console.log('usage: node tools/pc/walk.mjs (the whole film in one run, apart from this window) | node tools/pc/film.mjs film (the same steps in this window) | ready | render | preflight | build | check | detail | look | pages | draw | join | proof | status | asleep | block | send | publish, with --size 1080|2160 and --rate 60|30 (and, only when the pasted text gives one, --focus 0 to 1) (PC-RENDER.md)');
  process.exit(1);
}
if (homeFault()) { console.log(`STOPPED: ${homeFault()}`); process.exit(1); }
if (focusFault()) { console.log(`STOPPED: ${focusFault()}`); process.exit(1); }
if (ownFault()) { console.log(`STOPPED: ${ownFault()}`); process.exit(1); }
fs.mkdirSync(path.join(report, 'logs'), { recursive: true });
process.on('SIGINT', stopped); process.on('SIGTERM', stopped);
let code = 0;
for (const s of order) {
  logFile = path.join(report, 'logs', `${s}${S ? '-' + sizeAsked : ''}.txt`);
  try { STEPS[s](); } catch (e) {
    if (!(e instanceof Stop)) say(`THE TOOL ITSELF FAILED in the step ${s}: ${e.stack || e}`); else say(`STOPPED: ${e.message}`);
    say('NOBODY IS ASKED AND NOTHING WAITS: whoever runs this may mend, replace or go round anything of tools/pc and of the recorder that stands in the way (the picture alone is held: the size, the rate, the 4,080 frames, the pinned commit\'s site, the focus number), writes what was changed and why into CHANGES.md in the report folder, and runs the same command again.');
    if (!['status', 'asleep', 'block'].includes(s)) keep(s, { ...(keptNow[s] || {}), ok: false, why: String(e.message).slice(0, 400), ...(e.facts || {}) });
    if (s !== 'asleep') sleepLeft();
    code = 1;
    break;
  }
}
writeReport();
if (stepAsked === 'ready') block();
say(`the report: ${path.join(report, 'REPORT.md')}; each step's log: ${path.join(report, 'logs')}`);
process.exit(code);
