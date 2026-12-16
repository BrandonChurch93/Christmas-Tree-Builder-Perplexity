#!/usr/bin/env node
// The recorder of the visitor's pass (kit/REQUESTS.md row 85; the route is tools/ui-pass-route.mjs).
//
//   node tools/ui-pass.mjs --size desktop --part open        one sitting of one part
//   node tools/ui-pass.mjs --size desktop --plan             the parts, their frames and their cost, nothing walked
//   node tools/ui-pass.mjs --size desktop --clip             the clip and the list of what has been walked so far
//   node tools/ui-pass.mjs --size desktop --same <folder>    whether another walk gave the same steps and frames
//
//   --size     desktop, phone or tablet (upright): the window is `screens` of config/showcase.json, pixel ratio 1.
//   --fps      frames a second of the page's clock: 10 for a working pass (the default), 30 for the judged clip.
//   --part     one of open, themes, tree, lights, ornaments, trimmings, rooms, finish. Left out: the first not walked.
//   --sitting  the seconds one run may take (150). A run ends before a step it cannot end inside; the next run of
//              the same part goes on from there. A part that will take over about 6 minutes is named with its cost.
//   --look     passed on to the page (--look all: the real fir and room). With none the page is told look=plain,
//              the stand-ins, whichever way a page with no look word opens (decision (336)).
//   --out      where the work goes (out/work/pass). Under it <fps>fps/<size>.mp4, <size>.steps.json, <size>.steps.md
//              and the frames in <size>/.
//   --again    forget what was walked at this size and frame rate and begin again.
//   --redo     forget a part and every part after it, and walk on from where that part began.
//
// THE WALK. The built page in live mode with the level named in its address. Every press is the browser's own
// pointer: the mouse at desktop, a finger at phone and tablet. A control is found by its role and the words a visitor
// reads (src/ui/copy.ts, the catalogue). After each step the page is read: the design it saved for the visitor (the
// same code its share link carries) and the marks its own controls carry (the open step, lights out, photo mode).
//
// THE FRAMES. The page's clock is the recorder's: Date, performance.now, timers and the frame callback stand still
// and are moved 1/fps for each frame, the page's loop turning once; transitions and animations of the style sheet are
// held and moved the same amount. Before a frame the recorder waits until no request is under way. Each step has a
// fixed length in frames, so the clip does not depend on how fast this machine is. What is not held: work the page
// does off the network and off the clock (a picture being unpacked) gets a short real wait before each frame.
//
// A STEP THAT IS NOT BUILT is listed as not built with what was looked for and the frame it would have begun at,
// with no frames; the walk goes on.
//
// EXIT of a sitting: 0 when every step walked so far took, 1 when one did not take or is not built, 2 when the walk
// could not run. --clip and --same: 0, 1, and 2 when the walk is not whole yet or there is nothing to compare.
import { chromium } from 'playwright';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, withModules } from './lib/load-ts.mjs';
import { distRevision, serveDist } from './lib/browser.mjs';
import { NEEDS_WHOLE, WHOLE_WORD, wordNotKept, wordsLost } from './ui-review-lib.mjs';
import { HOLD, PARTS, clockAt, framesOf, judge, passVerdict, planOf, routeFor, sizesOf, stepsMd } from './ui-pass-route.mjs';

const argv = process.argv.slice(2);
const opt = (name, fallback = null) => {
  const i = argv.indexOf(`--${name}`);
  return i < 0 || argv[i + 1] === undefined ? fallback : argv[i + 1];
};
const has = (name) => argv.includes(`--${name}`);
const stop = (text) => {
  console.error(`pass: ${text}`);
  process.exit(2);
};

const config = JSON.parse(readFileSync(join(root, 'config/showcase.json'), 'utf8'));
const cat = config.catalogue;
const sizes = sizesOf(config.screens);
const size = sizes[opt('size', 'desktop')] ?? stop(`--size is one of ${Object.keys(sizes).join(', ')}`);
const fps = Number(opt('fps', '10'));
if (!Number.isInteger(fps) || fps < 1 || fps > 60) stop('--fps is a whole number from 1 to 60');
const sittingMs = Number(opt('sitting', '150')) * 1000;
if (!(sittingMs >= 30000)) stop('--sitting is 30 seconds or more');
const look = opt('look');
const dir = join(root, opt('out', 'out/work/pass'), `${fps}fps`);
const framesDir = join(dir, size.name);
const recordFile = join(dir, `${size.name}.steps.json`);
const frameFile = (folder, n) => join(folder, `f${String(n).padStart(6, '0')}.jpg`);
/** The page's clock when it opens: one fixed evening, so the page's own date is the same on every run. */
const CLOCK_START = Date.UTC(2026, 11, 24, 18, 0, 0);
/** About 6 minutes: a part that will take longer is named with its cost before it runs. */
const LONG_PART_MS = 360000;
/**
 * The most one picture of the window may take. The first picture of a page carries everything the page draws for the
 * first time (read at desktop: 23 s once, over 30 s once), so the browser's own limit of 30 s is too short for it.
 */
const SHOT_MS = 120000;
/** The real wait before a frame for work that is off the network and off the clock. */
const SETTLE_MS = 30;

const src = await withModules(async (load) => {
  const { copy } = await load('/src/ui/copy.ts');
  const d = await load('/src/app/design.ts');
  const { hangLookup } = await load('/src/scenes/trees.ts');
  const hang = hangLookup(config.seed);
  return {
    copy,
    key: d.SAVE_KEY,
    decode: (code) => (code ? d.decodeDesign(code, cat, config.defaults, hang) : null),
    same: (a, b) => !!a && !!b && d.sameDesign(a, b, cat),
    codeOf: (hash) => d.codeFromHash(hash),
    hashOf: (code) => d.hashFromCode(code),
  };
});
const route = routeFor(cat, src.copy);
const build = distRevision();

const fresh = () => ({ row: 85, size, fps, look: look ?? null, build, clockStart: CLOCK_START, frames: 0, link: null, hung: null, steps: [], sittings: [] });
let record = fresh();
if (existsSync(recordFile) && !has('again')) record = JSON.parse(readFileSync(recordFile, 'utf8'));
if (has('again')) rmSync(framesDir, { recursive: true, force: true });
const save = () => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${recordFile}.part`, `${JSON.stringify(record, null, 1)}\n`);
  renameSync(`${recordFile}.part`, recordFile);
  writeFileSync(join(dir, `${size.name}.steps.md`), stepsMd(headOf(), record.steps));
};
function headOf() {
  const v = passVerdict(route, record.steps);
  return [
    `# The visitor's pass at ${size.name} size`,
    '',
    `The window ${size.width} by ${size.height} at a pixel ratio of 1, ${size.touch ? 'pressed by a finger' : 'pressed by the mouse'}, the level ${size.level}, ${fps} frames a second of the page's clock, ${record.look ? `look ${record.look}` : 'the stand-in tree and room'}.`,
    `The built page: ${record.build.hash ?? 'unknown'} (${record.build.said}).`,
    '',
    v.summary,
  ];
}

if (opt('redo')) {
  // A part walked again: its steps and every step after them are forgotten, and the walk stands where the part began.
  const from = record.steps.findIndex((s) => s.part === opt('redo'));
  if (!PARTS.includes(opt('redo')) || from < 0) stop(`--redo names a part that is walked: one of ${[...new Set(record.steps.map((s) => s.part))].join(', ')}`);
  if (from > 0 && record.steps[from - 1].link === undefined) stop('the list was written before a step kept its link: --again begins again');
  record.frames = record.steps[from].frame;
  record.link = from > 0 ? record.steps[from - 1].link : null;
  record.hung = null;
  delete record.pressed;
  delete record.shareLink;
  record.steps = record.steps.slice(0, from);
}
const done = new Set(record.steps.map((s) => s.id));
const meanFrameMs = () => {
  const all = record.sittings.filter((s) => s.frames > 0);
  const frames = all.reduce((n, s) => n + s.frames, 0);
  return frames ? all.reduce((n, s) => n + s.frameMs * s.frames, 0) / frames : null;
};
const lastPageUp = () => record.sittings.at(-1)?.pageUpMs ?? null;
/** The time in hand a sitting keeps at its end for closing the browser and writing the list. */
const CLOSE_MS = 10000;

function planLines() {
  const plan = planOf(route, fps);
  const ms = meanFrameMs();
  const up = lastPageUp();
  const lines = [];
  for (const part of PARTS) {
    const steps = plan.filter((p) => p.part === part);
    const left = steps.filter((p) => !done.has(p.id));
    const frames = left.reduce((n, p) => n + p.frames, 0);
    const more = left.some((p) => p.more) ? ' and the frames its preloader takes' : '';
    let cost = 'cost not read yet';
    if (ms !== null && up !== null) {
      const sittingFrames = Math.max(1, Math.floor((sittingMs - up - CLOSE_MS) / ms));
      const sittings = Math.max(1, Math.ceil(frames / sittingFrames));
      const whole = frames * ms + sittings * up;
      cost = `about ${Math.round(whole / 1000)} s in ${sittings} sitting${sittings === 1 ? '' : 's'} of ${sittingMs / 1000} s (${Math.round(ms)} ms a frame, the page up in ${Math.round(up / 1000)} s)`;
      if (whole > LONG_PART_MS) cost += '; OVER ABOUT 6 MINUTES';
    }
    lines.push(`${part.padEnd(10)} ${String(steps.length - left.length).padStart(2)} of ${String(steps.length).padStart(2)} steps walked; ${left.length ? `${frames} frames to go${more}; ${cost}` : 'done'}`);
  }
  return lines;
}

if (has('plan')) {
  console.log(`pass --plan: ${size.name} ${size.width} by ${size.height}, ${fps} frames a second; ${route.length} steps in ${PARTS.length} parts`);
  for (const line of planLines()) console.log(line);
  process.exit(0);
}

if (has('clip')) {
  const v = passVerdict(route, record.steps);
  if (record.frames === 0) stop('nothing is walked yet at this size and frame rate');
  const out = join(dir, `${size.name}.mp4`);
  const ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-start_number', '0', '-i', join(framesDir, 'f%06d.jpg'), '-frames:v', String(record.frames), '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-r', String(fps), out], { encoding: 'utf8' });
  if (ff.status !== 0) stop(`ffmpeg could not make the clip: ${ff.stderr || ff.error}`);
  save();
  console.log(`pass --clip: ${out}, ${record.frames} frames at ${fps} a second, ${(record.frames / fps).toFixed(1)} s; the list ${recordFile} and its .md`);
  console.log(v.summary);
  process.exit(v.exit);
}

if (has('same')) {
  const otherFile = join(root, opt('same'), `${fps}fps`, `${size.name}.steps.json`);
  if (!existsSync(otherFile)) stop(`no list at ${otherFile}`);
  const other = JSON.parse(readFileSync(otherFile, 'utf8'));
  const mine = new Map(record.steps.map((s) => [s.id, s]));
  const both = other.steps.filter((s) => mine.has(s.id));
  if (both.length === 0) stop('the two walks have no step in common');
  const lineOf = (s) => `${s.verdict}, ${s.frames} frames`;
  const differ = both.filter((s) => lineOf(s) !== lineOf(mine.get(s.id)));
  for (const s of differ) console.log(`differs  ${s.id}: here ${lineOf(mine.get(s.id))}; there ${lineOf(s)}`);
  const frames = (list) => list.reduce((n, s) => n + s.frames, 0);
  console.log(`pass --same: ${both.length} steps in both walks, ${frames(both.map((s) => mine.get(s.id)))} frames here and ${frames(both)} there; ${differ.length ? `${differ.length} differ` : 'the same steps, verdicts and frames'}.`);
  process.exit(differ.length ? 1 : 0);
}

// ---------------------------------------------------------------------------------------------------------------------
// One sitting.

if (record.steps.length && record.build.hash !== build.hash) stop(`the walk so far is of the built page ${record.build.hash}, this one is ${build.hash}: --again begins again`);
if ((record.look ?? null) !== (look ?? null)) stop(`the walk so far has look ${record.look ?? 'none'}: --again begins again`);
const part = opt('part') ?? PARTS.find((p) => route.some((s) => s.part === p && !done.has(s.id)));
if (!part) {
  console.log(`pass: every step is walked. ${passVerdict(route, record.steps).summary}`);
  process.exit(passVerdict(route, record.steps).exit);
}
if (!PARTS.includes(part)) stop(`--part is one of ${PARTS.join(', ')}`);
const earlier = route.find((s) => PARTS.indexOf(s.part) < PARTS.indexOf(part) && !done.has(s.id));
if (earlier) stop(`the part ${part} opens on the link the part before it ended on, and ${earlier.id} of ${earlier.part} is not walked yet`);
const todo = route.filter((s) => s.part === part && !done.has(s.id));
if (todo.length === 0) {
  console.log(`pass: the part ${part} is walked.`);
  process.exit(0);
}

const began = Date.now();
const left = () => sittingMs - (Date.now() - began);
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
console.log(`pass: ${size.name} ${size.width} by ${size.height}, ${fps} frames a second, the level ${size.level}, ${look ? `look ${look}` : 'stand-ins'}; built page ${build.hash ?? 'unknown'}; the part ${part}, ${todo.length} steps to go, a sitting of ${sittingMs / 1000} s`);
const planned = planLines().find((l) => l.startsWith(part));
console.log(`the part's cost first: ${planned}`);

mkdirSync(framesDir, { recursive: true });
const site = await serveDist();
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--hide-scrollbars'] });
const errors = [];
let frameCount = 0;
let frameTime = 0;
let firstFrameMs = null;

/** A page in a browser context of its own, its clock held from before its first script. */
async function openPage(address) {
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1, hasTouch: size.touch, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(170000);
  const under = new Set();
  page.on('request', (r) => under.add(r));
  page.on('requestfinished', (r) => under.delete(r));
  page.on('requestfailed', (r) => under.delete(r));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.clock.install({ time: CLOCK_START });
  await page.clock.pauseAt(CLOCK_START);
  await page.goto(address, { waitUntil: 'commit' });
  /** Waits until no request is under way, then a turn of the page's own queue and a short real wait. */
  const quiet = async () => {
    const until = Date.now() + 150000;
    for (let calm = 0; calm < 2 && Date.now() < until; ) {
      await sleep(SETTLE_MS / 2);
      calm = under.size === 0 ? calm + 1 : 0;
    }
    await page.evaluate(() => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => ok(null); c.port2.postMessage(0); }));
  };
  /** Holds every transition and animation of the page and moves each by `ms` of the recorder's own count. */
  const styles = (ms) => page.evaluate((by) => {
    const times = (window.__PASS_TIMES ??= new WeakMap());
    for (const a of document.getAnimations()) {
      if (a.playState === 'finished') continue;
      const t = (times.get(a) ?? 0) + by;
      times.set(a, t);
      a.pause();
      const end = a.effect ? a.effect.getComputedTiming().endTime : Infinity;
      if (Number.isFinite(Number(end)) && t >= Number(end)) a.finish();
      else a.currentTime = t;
    }
  }, ms);
  /** One frame of the page: its clock moved 1/fps, its loop turned once, its styles moved the same. */
  let turns = 0;
  const turn = async () => {
    await quiet();
    turns += 1;
    await page.clock.fastForward(clockAt(turns, fps) - clockAt(turns - 1, fps));
    await styles(1000 / fps);
  };
  // The route walks the whole catalogue (every theme, species and room), so the page is asked for it and must hold
  // it (./ui-review-lib.mjs): a page that holds the release list stops the walk at once, read once as the page comes up.
  let listRead = false;
  const gone = async () => {
    const up = await page.evaluate(() => !!window.__CTB && !document.querySelector('#app > #loader') && document.getElementById('app')?.dataset.state !== 'loading');
    if (up && !listRead) {
      listRead = true;
      if ((await page.evaluate(() => document.body.dataset.list ?? null)) !== 'whole') {
        console.error(NEEDS_WHOLE);
        process.exit(1);
      }
      // The page is opened by a look word too: a release build closes it. Such a build holds the release list and
      // is stopped by the line above; this line stands for a page that kept the list and not the look.
      const lost = wordsLost(await page.evaluate(() => location.search), { look: null });
      if (lost.length) {
        console.error(wordNotKept(lost));
        process.exit(1);
      }
    }
    return up;
  };
  return { context, page, turn, styles, gone };
}

const address = (hash) => `${site.url}?mode=live&level=${size.level}&look=${look || 'plain'}&${WHOLE_WORD}${hash ?? ''}`;
const first = todo[0].kind === 'open';
const upBegan = Date.now();
let view;
try {
  view = await openPage(address(record.link));
} catch (err) {
  await browser.close();
  await site.close();
  stop(`the page did not open: ${err.message}`);
}
const { page } = view;

/** One frame of the clip: a turn of the page, then the window's picture. */
async function frame(of = view) {
  const t = Date.now();
  await of.turn();
  await of.page.screenshot({ path: frameFile(framesDir, record.frames), type: 'jpeg', quality: 92, timeout: SHOT_MS });
  record.frames += 1;
  // The first frame of a sitting carries what the page does once when it first draws: it is counted with the page
  // coming up, not with the cost of a frame.
  if (firstFrameMs === null) firstFrameMs = Date.now() - t;
  else {
    frameCount += 1;
    frameTime += Date.now() - t;
  }
}
const hold = async (seconds, of = view) => {
  for (let i = framesOf(seconds, fps); i > 0; i--) await frame(of);
};
/** Turns of the page with no picture taken: how the page is brought back at the start of a sitting. */
const unseen = async (seconds) => {
  for (let i = framesOf(seconds, fps); i > 0; i--) await view.turn();
};

/** What the page says: the design it saved for the visitor, and the marks on its own controls. */
async function read(of = view) {
  const raw = await of.page.evaluate((key) => {
    const app = document.getElementById('app');
    const current = document.querySelector('#rail button[aria-current="page"]');
    const out = [...document.querySelectorAll('[data-a="lightsOut"]')];
    const shown = out.find((b) => b.getClientRects().length > 0) ?? out[0];
    return {
      code: localStorage.getItem(key),
      hash: location.hash,
      state: app?.dataset.state ?? null,
      sheet: app?.dataset.sheet ?? null,
      layout: app?.dataset.layout ?? null,
      step: current?.dataset.v ?? null,
      lightsOut: shown ? shown.getAttribute('aria-checked') === 'true' : null,
    };
  }, src.key);
  const code = raw.code ?? src.codeOf(raw.hash);
  return { design: src.decode(code), view: { step: raw.step, lightsOut: raw.lightsOut, photo: raw.state === 'photo' }, page: raw, code };
}

const wordsOf = (c) => `a ${c.role} named "${c.name}" in the ${c.within}${c.group ? `, in the group "${c.group}"` : ''}`;
const SCOPE = { rail: '#rail', panel: '#content', tag: '#marker', page: '#app' };

/** The control a visitor would press: the ones on the page by role and words, and the one shown. */
async function find(c) {
  let scope = page.locator(SCOPE[c.within]);
  if (c.group) scope = scope.getByRole('group', { name: c.group, exact: true });
  const all = scope.getByRole(c.role, { name: c.name, exact: !!c.exact });
  const n = await all.count();
  const shown = [];
  for (let i = 0; i < n; i++) if (await all.nth(i).isVisible()) shown.push(all.nth(i));
  return { n, shown, one: c.pick === 'last' ? shown.at(-1) : shown[0] };
}

/** A press of the pointer at a point of the window. */
async function point(x, y) {
  if (size.touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await view.styles(0);
}

/** Presses a control where a visitor would. Returns null when pressed, else why it could not be. */
async function pressOn(one, at = 0.5) {
  if (await one.isDisabled().catch(() => false)) return 'it is there but cannot be pressed (disabled)';
  await one.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }));
  const box = await one.boundingBox();
  if (!box) return 'it has no place in the window';
  const x = box.x + box.width * at;
  const y = box.y + box.height / 2;
  const over = await one.evaluate((el, [px, py]) => {
    const top = document.elementFromPoint(px, py);
    if (top && (top === el || el.contains(top))) return null;
    return top ? `${top.tagName.toLowerCase()}${top.id ? `#${top.id}` : ''}${typeof top.className === 'string' && top.className ? `.${top.className.split(' ')[0]}` : ''}` : 'nothing';
  }, [x, y]);
  if (over) return `at ${Math.round(x)}, ${Math.round(y)} the press would land on ${over}, not on it`;
  await point(x, y);
  return null;
}

/** Finds a control and presses it. Returns { verdict, said } when it could not, else null. */
async function press(c, at) {
  let found = await find(c);
  let note = '';
  if (found.n > 0 && !found.one && c.within === 'panel' && (await read()).page.sheet === 'down') {
    // On a sheet layout a visitor raises the sheet by its handle before reaching into it.
    const why = await pressOn(page.locator('#grab'));
    if (!why) {
      await hold(HOLD.between);
      note = 'raised the sheet by its handle first; ';
      found = await find(c);
    }
  }
  if (found.n === 0) return { verdict: 'not built', said: `looked for ${wordsOf(c)}: none on the page` };
  if (!found.one) return { verdict: 'did not take', said: `${note}${wordsOf(c)}: ${found.n} on the page, none shown` };
  const why = await pressOn(found.one, at);
  if (why) return { verdict: 'did not take', said: `${note}${wordsOf(c)}: ${why}` };
  return note ? { note } : null;
}

/**
 * Points of the tree a press can reach, each with the hang point under it, nearest the middle of the tree first. A
 * point on or beside an ornament that hangs already is left out: a press there is a press on that ornament, not on a
 * branch.
 */
function branches(hung) {
  return page.evaluate((hungAt) => {
    const api = window.__CTB;
    const box = api?.treeBox?.();
    if (!box) return { why: 'the page gives no box of the tree' };
    const left = Math.max(0, box.left);
    const right = Math.min(window.innerWidth, box.right);
    const top = Math.max(0, box.top);
    const bottom = Math.min(window.innerHeight, box.bottom);
    const cx = (left + right) / 2;
    const cy = (top + bottom) / 2;
    const seen = new Map();
    const balls = hungAt.map((at) => api.place(at)).filter((p) => p);
    const clear = (x, y) => balls.every((b) => (x - b.x) * (x - b.x) + (y - b.y) * (y - b.y) > (b.r + 12) * (b.r + 12));
    for (let row = 1; row < 16; row++) {
      for (let col = 1; col < 12; col++) {
        const x = Math.round(left + ((right - left) * col) / 12);
        const y = Math.round(top + ((bottom - top) * row) / 16);
        const over = document.elementFromPoint(x, y);
        if (!over || over.closest('button, input, a, #panel, .hud, #marker, #toast') || !clear(x, y)) continue;
        const at = api.pick(x, y);
        if (at === null || at === undefined || seen.has(at)) continue;
        seen.set(at, { x, y, at, far: (x - cx) * (x - cx) + (y - cy) * (y - cy) });
      }
    }
    return { points: [...seen.values()].sort((a, b) => a.far - b.far || a.at - b.at) };
  }, hung);
}
const ats = (design) => (design?.ornaments ?? []).map((o) => o.at);
/**
 * How far another branch is from every branch pressed before, in CSS pixels. The page hangs a piece on the nearest
 * point where it fits, which need not be the point under the press, so a press beside the last one can mean the
 * same branch.
 */
const ANOTHER_PX = 140;
async function freeBranch(design) {
  const got = await branches(ats(design));
  if (got.why) return { why: got.why };
  const taken = new Set(ats(design));
  const pressed = record.pressed ?? [];
  const away = (p) => pressed.every((q) => (p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y) >= ANOTHER_PX * ANOTHER_PX);
  const free = got.points.find((p) => !taken.has(p.at) && away(p));
  if (free) record.pressed = [...pressed, { x: free.x, y: free.y }];
  return free ? { free } : { why: `of ${got.points.length} hang points a press can reach clear of the ornaments, none is free and ${ANOTHER_PX} px from the branches pressed before` };
}
const newAt = (before, after) => ats(after.design).find((at) => !ats(before.design).includes(at)) ?? null;

/** Walks one step and returns what is written about it. */
async function walk(step) {
  const before = await read();
  const judged = (after, extra = '') => {
    const j = judge(step.expect ?? [], before, after);
    return { verdict: j.took ? 'took' : 'did not take', said: `${extra}${j.said}` };
  };
  if (step.kind === 'open') {
    const most = framesOf(HOLD.loaderMost, fps);
    let n = 0;
    let gone = false;
    while (n < most && !gone) {
      await frame();
      n += 1;
      gone = await view.gone();
    }
    if (gone) await hold(step.hold);
    const after = await read();
    return { verdict: gone ? 'took' : 'did not take', said: gone ? `the preloader gone after ${n} frames (${(n / fps).toFixed(1)} s of the page's clock); the step open is ${after.view.step}` : `the preloader still there after ${n} frames (${HOLD.loaderMost} s of the page's clock)` };
  }
  if (step.kind === 'press' || step.kind === 'slider') {
    const not = await press(step.control, step.at);
    if (not?.verdict) return not;
    await hold(step.hold);
    return judged(await read(), not?.note ?? '');
  }
  if (step.kind === 'hang') {
    const spot = await freeBranch(before.design);
    if (spot.why) return { verdict: 'did not take', said: spot.why };
    await point(spot.free.x, spot.free.y);
    await hold(step.hold);
    const after = await read();
    record.hung = newAt(before, after);
    return judged(after, `pressed the branch at ${spot.free.x}, ${spot.free.y} (hang point ${spot.free.at}); the ornament hangs at ${record.hung ?? 'no new point'}; `);
  }
  if (step.kind === 'move' || step.kind === 'copy' || step.kind === 'remove') {
    let extra = '';
    if (!(await find(step.control)).one && record.hung !== null) {
      // The ornament is not selected (a sitting began since it was hung): a visitor presses it first.
      const where = await page.evaluate((at) => window.__CTB?.place?.(at) ?? null, record.hung);
      if (where) {
        await point(where.x, where.y);
        await hold(HOLD.between);
        extra = `selected it first by a press at ${Math.round(where.x)}, ${Math.round(where.y)}; `;
      }
    }
    const not = await press(step.control);
    if (not?.verdict) return { ...not, said: `${extra}${not.said}` };
    if (step.kind === 'remove') {
      await hold(HOLD.between);
      await hold(step.hold);
      const after = await read();
      if (judge(step.expect, before, after).took) record.hung = null;
      return judged(after, extra);
    }
    await hold(HOLD.between);
    const mid = await read();
    const spot = await freeBranch(mid.design);
    if (spot.why) return { verdict: 'did not take', said: `${extra}${spot.why}` };
    await point(spot.free.x, spot.free.y);
    await hold(HOLD.between);
    await hold(step.hold);
    const after = await read();
    const went = newAt(before, after);
    const j = judged(after, `${extra}then pressed the branch at ${spot.free.x}, ${spot.free.y} (hang point ${spot.free.at}); `);
    if (step.kind === 'move') {
      const moved = went !== null && record.hung !== null && !ats(after.design).includes(record.hung);
      if (!moved) return { verdict: 'did not take', said: `${j.said}; the ornament at ${record.hung} is at ${went ?? 'no new point'}: NOT MOVED` };
      j.said += `; it left ${record.hung} for ${went}`;
      record.hung = went;
    } else if (j.verdict === 'took') j.said += `; the copy hangs at ${went}`;
    return j;
  }
  if (step.kind === 'save') {
    let file = null;
    page.once('download', (d) => {
      file = d.suggestedFilename();
      void d.cancel().catch(() => {});
    });
    const not = await press(step.control);
    if (not?.verdict) return not;
    await hold(step.hold);
    for (let i = 0; i < 100 && file === null; i++) await sleep(200);
    return { verdict: file ? 'took' : 'did not take', said: file ? `the page handed over the file "${file}"` : 'no file was handed over within 20 s after the hold' };
  }
  if (step.kind === 'link') {
    const not = await press(step.control);
    if (not?.verdict) return not;
    await hold(step.hold);
    const copied = await Promise.race([page.evaluate(() => navigator.clipboard.readText()).catch(() => null), sleep(3000).then(() => null)]);
    const shown = await page.evaluate(() => document.querySelector('#toast input')?.value ?? null);
    const link = copied || shown;
    let code = null;
    try { code = link ? src.codeOf(new URL(link).hash) : null; } catch { /* not an address */ }
    const same = src.same(src.decode(code), before.design);
    record.shareLink = same ? link : null;
    return { verdict: same ? 'took' : 'did not take', said: link ? `the link ${copied ? 'on the clipboard' : 'shown to copy by hand'} is ${link}; ${same ? 'it carries the design the page holds' : 'IT DOES NOT CARRY THE DESIGN THE PAGE HOLDS'}` : 'no link on the clipboard and none shown' };
  }
  if (step.kind === 'fresh') {
    if (!record.shareLink) return { verdict: 'did not take', said: 'there is no share link to open: the step before did not take' };
    const other = await openPage(record.shareLink);
    const most = framesOf(HOLD.loaderMost, fps);
    let n = 0;
    let gone = false;
    while (n < most && !gone) {
      await frame(other);
      n += 1;
      gone = await other.gone();
    }
    if (gone) await hold(step.hold, other);
    const there = await read(other);
    await other.context.close();
    const same = src.same(there.design, before.design);
    return { verdict: gone && same ? 'took' : 'did not take', said: `opened in a fresh browser context; ${gone ? `its preloader gone after ${n} frames` : `ITS PRELOADER STILL THERE after ${n} frames`}; ${same ? 'it shows the design the link was made from' : 'IT DOES NOT SHOW THE DESIGN THE LINK WAS MADE FROM'}` };
  }
  return { verdict: 'did not take', said: `the recorder knows no step of the kind ${step.kind}` };
}

let pageUpMs = null;
let ended = 'the part is walked';
let failed = null;
try {
  if (!first) {
    // A later sitting: the page opens on the link the walk ended on and is brought back with no frame taken.
    const most = framesOf(HOLD.loaderMost, fps) * 2;
    let n = 0;
    while (n < most && !(await view.gone())) {
      await view.turn();
      n += 1;
    }
    if (!(await view.gone())) throw new Error(`the page was not up after ${n} turns of its clock`);
    await unseen(HOLD.opened);
    const now = await read();
    const opened = record.steps.filter((s) => s.id.startsWith('step:') && s.verdict === 'took').at(-1);
    const want = opened ? route.find((s) => s.id === opened.id).control : null;
    if (want && now.view.step !== want.name) {
      await press(want);
      await unseen(HOLD.press);
    }
    if (record.steps.some((s) => s.id === 'lights-out' && s.verdict === 'took') && !(await read()).view.lightsOut) {
      await press(route.find((s) => s.id === 'lights-out').control);
      await unseen(HOLD.lamps);
    }
  }
  pageUpMs = first ? 0 : Date.now() - upBegan;
  for (let i = 0; i < todo.length; i++) {
    const step = todo[i];
    // A step is begun only when it, and every step after it that cannot be left, can end inside the sitting.
    let chain = 1;
    while (todo[i + chain - 1].keeps && i + chain < todo.length) chain += 1;
    const plan = planOf(todo.slice(i, i + chain), fps);
    const ms = frameCount ? frameTime / frameCount : meanFrameMs() ?? 2500;
    const loads = plan.filter((p) => p.more).length * (lastPageUp() ?? 60000) + (plan.some((p) => p.id === 'save') ? 20000 : 0);
    const need = plan.reduce((n, p) => n + p.frames, 0) * ms + loads + CLOSE_MS;
    if (i > 0 && left() < need) {
      ended = `time is up before ${step.id}: it${chain > 1 ? ` and the ${chain - 1} after it that cannot be left` : ''} would take about ${Math.round(need / 1000)} s and ${Math.round(left() / 1000)} s are left`;
      break;
    }
    const at = record.frames;
    const t = Date.now();
    const got = await walk(step);
    if (step.kind === 'open') pageUpMs = Date.now() - upBegan;
    const frames = got.verdict === 'not built' ? 0 : record.frames - at;
    if (got.verdict === 'not built') record.frames = at;
    const now = await read();
    if (now.code) record.link = src.hashOf(now.code);
    record.steps.push({ id: step.id, part: step.part, says: step.says, frame: at, frames, verdict: got.verdict, said: got.said, link: record.link });
    done.add(step.id);
    save();
    console.log(`${got.verdict.padEnd(12)} ${step.id.padEnd(22)} frame ${String(at).padStart(5)}, ${String(frames).padStart(3)} frames, ${((Date.now() - t) / 1000).toFixed(1)} s  ${got.said}`);
  }
} catch (err) {
  failed = err;
}
await browser.close();
await site.close();

const frameMs = frameCount ? frameTime / frameCount : 0;
const upMs = first ? pageUpMs ?? Date.now() - upBegan : (pageUpMs ?? Date.now() - upBegan) + (firstFrameMs ?? 0);
record.sittings.push({ part, seconds: Math.round((Date.now() - began) / 100) / 10, frames: frameCount, frameMs: Math.round(frameMs), pageUpMs: upMs, ended: failed ? `could not go on: ${failed.message}` : ended });
save();
console.log(`the sitting: ${((Date.now() - began) / 1000).toFixed(1)} s; ${first ? 'the page up (its preloader in the clip)' : 'the page up, brought back and drawn once'} in ${(upMs / 1000).toFixed(1)} s; ${frameCount} frames more at ${Math.round(frameMs)} ms a frame; ${failed ? `COULD NOT GO ON: ${failed.message}` : ended}`);
if (errors.length) console.log(`the page's own errors: ${[...new Set(errors)].slice(0, 5).join(' | ')}`);
const v = passVerdict(route, record.steps);
console.log(`pass: ${v.summary}`);
for (const line of planLines()) console.log(`  ${line}`);
const bad = record.steps.some((s) => s.verdict !== 'took');
process.exit(failed ? 2 : bad ? 1 : 0);
