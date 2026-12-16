#!/usr/bin/env node
// A look word that is off, tried in one state of the page: the same frames drawn with the word off (look=all) and
// with it on (look=all,WORD), in ONE sitting of the browser, and then read by the kept rules (tools/look-rules.py).
//
// node tools/look-states.mjs --state cool      Cool White, High, 1440x900 at ratio 2
// node tools/look-states.mjs --state out       the room's lights out, High, 1440x900 at ratio 2
// node tools/look-states.mjs --state medium    Medium, 1440x900 at ratio 2
// node tools/look-states.mjs --state phone     the phone, 390x844: Low at ratio 1.25 (one turn) and High at ratio 2
// node tools/look-states.mjs --state far       the far views at ratio 1 (one turn each): 1440x900 High, 1280x720 High,
//                                              1920x1080 High, 1440x900 Low
// node tools/look-states.mjs --state 4k        the 4K window, 3840x2160 at ratio 1, High: a sitting of its own, since
//                                              its picture is the largest of all (two turns: the pair at turn 0, and
//                                              the pair a tenth of a degree on if the clock lets it be begun)
// node tools/look-states.mjs --state 4knear    the 4K window at the NEAREST view (closeness 1), High at ratio 1: a
//                                              sitting of its own, one pair at turn 0 (decision (630), point 5)
// node tools/look-states.mjs --state desknear  the NEAREST view at 1440x900 and ratio 2, High: one pair at turn 0. Drawn
//                                              before 4knear: its frame's seconds tell whether a 4K frame (1.6 times
//                                              the pixels) can end inside a sitting
// node tools/look-states.mjs --state desk      the first view as it stands, Warm White, High, 1440x900 at ratio 2
//   [--word nearlamp]     the word tried (nearlamp when not given)
//   [--words both|off|on] which of the two is drawn (both); with one alone the other's frames must stand in --dir
//   [--turns 0,1,2]       the tree's turns in tenths of a degree (0,1,2: three frames a tenth of a degree apart); a
//                         view that names its own turns keeps them. Three turns are two steps: the small points gone
//                         at the next frame are then a rough read (the runs of eleven frames that read 85.4 and 84.8 px
//                         a frame read 97.5 and 102.5 over their first two steps). For a longer run of one word, where
//                         the other's frames stand already: --words on --turns 0,1,2,3,4,5
//   [--drawn smoothoff|still2|still4]  how the frames of the word ON are drawn (decision (700), point 6): with the
//                         one-sample smoothing off (the address's smooth=off), or as a still of 2 or of 4 samples.
//                         The frames of the word off stay as ever: one sample, smoothed. Given with no --word, the
//                         two sides have the same words (look=all) and differ in the drawing alone: a resting
//                         page against a turning one, read by the same rules
//   [--dir DIR]           where the frames, their records and the list go (out/work/look/states)
//   [--plan]              prints the frames and stops: no browser
//   [--no-read]           draws and does not read
//
// The sitting: every frame is a page of its own, opened and drawn as tools/still.mjs draws a still (--scene blockout
// --theme classic --design ... --show ... --tier look --window ... --ratio ...), with the level set by name. The
// frames go off, on, off, on, so that a sitting cut short leaves whole pairs. No frame is begun that would carry the
// sitting past 225 seconds, and at 236 seconds the sitting ends itself: a sitting stays under 4 minutes. The frames
// not drawn are named, and the same line asks for them again (a frame that stands is not drawn twice).
//
// The whole sitting is taken under the machine's browser lock, as the film's tools take it: CTB_BROWSER_LOCK names the
// lock file (/tmp/ctb-browser.lock when not set; set to nothing, no lock is taken), CTB_BROWSER_LOCK_WAIT the seconds
// to wait for it (1500). CTB_DIST names a copy of the built site, as for every drawing tool. The reading is done
// after the lock is let go: python3 tools/look-rules.py state DIR STATE (and, for the sheet, sheet DIR STATE OUT.png).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const has = (name) => process.argv.includes(`--${name}`);

// The first view at 1440x900 and ratio 2: the fir's box there (the turn run's box), and the pale rule's own window.
const DESK = { window: [1440, 900], ratio: 2, level: 'high', box: [1480, 300, 2390, 1440], pale: true };
const WARM = '800 micro bulbs Warm White';
// A word off file known from 615b95de (sha256 of the picture at turn 0): the tool and the build are proven by it.
// Since decision (635) the words finecard and thinfrom stand under the word all: at 1,800 rows thinfrom moves the
// first view (192 shoots), so the known files of cool and out are of the list before it and are to be taken anew at
// the next sitting of those states; far's (900 rows) moves by no shoot.
const STATES = {
  cool: { says: 'Cool White', views: [{ id: '', ...DESK, design: { lightColour: 'cool' }, lightsOut: false, bulbs: '800 micro bulbs Cool White', known: 'dfa48b890fbcbb8c8646c88290bc2bc5bb1df1fd19796a69330166eba077f7d6' }] },
  out: { says: "the room's lights out", views: [{ id: '', ...DESK, design: {}, lightsOut: true, bulbs: `${WARM}, the room's lights out`, known: 'ca3eb90912041e11a505a61e14918a7fee8f93a021d451db46a7b0b307319c05' }] },
  medium: { says: 'Medium', views: [{ id: '', ...DESK, level: 'medium', design: {}, lightsOut: false, bulbs: `${WARM}, Medium` }] },
  phone: {
    says: 'the phone, 390x844',
    views: [
      { id: 'low', window: [390, 844], ratio: 1.25, level: 'low', box: [125, 130, 355, 440], design: {}, lightsOut: false, bulbs: `${WARM}, phone at Low`, turns: [0] },
      { id: 'high', window: [390, 844], ratio: 2, level: 'high', box: [200, 208, 568, 704], design: {}, lightsOut: false, bulbs: `${WARM}, phone at High` },
    ],
  },
  // No box is kept for this window: the rules find the fir's box from the word off picture and say so.
  '4k': { says: 'the 4K window, 3840x2160', views: [{ id: '', window: [3840, 2160], ratio: 1, level: 'high', box: null, design: {}, lightsOut: false, bulbs: `${WARM}, 4K window`, turns: [0, 1] }] },
  // The nearest view (the view's closeness 1) at the 4K window: never drawn before decision (630). One pair.
  '4knear': { says: 'the 4K window at the nearest view', views: [{ id: '', window: [3840, 2160], ratio: 1, level: 'high', box: null, design: {}, lightsOut: false, closer: 1, bulbs: `${WARM}, 4K window, the nearest view`, turns: [0] }] },
  // The nearest view at the desk's window: no box and no pale rule are kept for it (both are the first view's).
  desknear: { says: 'the nearest view, 1440x900 at ratio 2', views: [{ id: '', ...DESK, box: null, pale: false, design: {}, lightsOut: false, closer: 1, bulbs: `${WARM}, the nearest view`, turns: [0] }] },
  desk: { says: 'the first view as it stands', views: [{ id: '', ...DESK, design: {}, lightsOut: false, bulbs: WARM }] },
  far: {
    says: 'the far views, ratio 1',
    views: [
      { id: 'desk', window: [1440, 900], ratio: 1, level: 'high', box: [740, 150, 1195, 720], design: {}, lightsOut: false, bulbs: WARM, turns: [0], known: '9980ac9ff6cb8813cc301cdf46d4749114e84209036617cd277238f2c1b731c1' },
      { id: 'laptop', window: [1280, 720], ratio: 1, level: 'high', box: null, design: {}, lightsOut: false, bulbs: WARM, turns: [0] },
      { id: 'wide', window: [1920, 1080], ratio: 1, level: 'high', box: null, design: {}, lightsOut: false, bulbs: WARM, turns: [0] },
      { id: 'desklow', window: [1440, 900], ratio: 1, level: 'low', box: [740, 150, 1195, 720], design: {}, lightsOut: false, bulbs: `${WARM}, Low`, turns: [0] },
    ],
  },
};

const LIMIT = 225; // seconds: no frame is begun that would carry the sitting past this
const END = 236; // seconds: the sitting ends itself here
const FIRST_FRAME = 36; // seconds allowed for a frame before one has been timed

const stateName = arg('state', null);
const state = STATES[stateName];
if (!state) {
  console.error(`look-states: --state is one of ${Object.keys(STATES).join(', ')}`);
  process.exit(1);
}
const DRAWN = { smoothoff: { says: 'one sample, the smoothing off', query: '&smooth=off', samples: null }, still2: { says: 'a still of 2 samples', query: '', samples: 2 }, still4: { says: 'a still of 4 samples', query: '', samples: 4 } };
const drawnName = arg('drawn', null);
const drawn = drawnName === null ? null : DRAWN[drawnName];
if (drawn === undefined) {
  console.error(`look-states: --drawn is one of ${Object.keys(DRAWN).join(', ')}`);
  process.exit(1);
}
const word = arg('word', drawn ? null : 'nearlamp');
const which = arg('words', 'both');
if (!['both', 'off', 'on'].includes(which)) {
  console.error('look-states: --words is both, off or on');
  process.exit(1);
}
const turns = arg('turns', '0,1,2').split(',').map(Number);
if (!turns.length || !turns.every((k) => Number.isInteger(k))) {
  console.error('look-states: --turns are whole tenths of a degree, like 0,1,2');
  process.exit(1);
}
const here = fileURLToPath(import.meta.url);
const root = resolve(here, '..', '..');
const dir = resolve(arg('dir', join(root, 'out', 'work', 'look', 'states')));
const looks = { off: 'all', on: word === null ? 'all' : `all,${word}` };
/** What the list and the lines say of the two sides: the words, and how the word ON is drawn where that is told. */
const told = { word: word ?? `none (${drawn.says})`, looks: { off: looks.off, on: drawn ? `${looks.on}; ${drawn.says}` : looks.on } };

/** The frames of the state, in the order they are drawn: view by view, turn by turn, off then on. */
function frames() {
  const list = [];
  for (const v of state.views) {
    const stem = `${stateName}${v.id ? '-' + v.id : ''}`;
    for (const k of v.turns ?? turns) {
      for (const w of ['off', 'on']) {
        if (which !== 'both' && which !== w) continue;
        list.push({ stem, k, w, look: looks[w], drawn: w === 'on' ? drawn : null, view: v, png: join(dir, `${stem}-${w}-${k}.png`), log: join(dir, `${stem}-${w}-${k}.log`) });
      }
    }
  }
  return list;
}

/** The list the rules read: the state, the word, and for each view its frames' names, its box and its bulbs. */
function writeList() {
  mkdirSync(dir, { recursive: true });
  const list = {
    state: stateName,
    says: state.says,
    word: told.word,
    looks: told.looks,
    views: state.views.map((v) => ({
      stem: `${stateName}${v.id ? '-' + v.id : ''}`,
      window: v.window,
      ratio: v.ratio,
      level: v.level,
      box: v.box,
      pale: v.pale === true,
      bulbs: v.bulbs,
      turns: v.turns ?? turns,
      known: v.known ?? null,
    })),
  };
  writeFileSync(join(dir, `${stateName}.json`), JSON.stringify(list, null, 1) + '\n');
}

/** One frame: a page of its own, drawn as tools/still.mjs draws a still for a window, with the level set by name. */
async function draw(f, openCapture, savePng) {
  const v = f.view;
  const cap = await openCapture({ query: `format=preview&scene=blockout&look=${encodeURIComponent(f.look)}${f.drawn?.query ?? ''}` });
  try {
    const win = { width: v.window[0], height: v.window[1], ratio: v.ratio };
    const result = await cap.page.evaluate(async ({ win, design, show, level, samples }) => {
      window.__CTB.setFormat({ width: Math.round(win.width * win.ratio), height: Math.round(win.height * win.ratio) });
      window.__CTB.setWindow({ width: win.width, height: win.height });
      window.__CTB.setDiagnostic('final');
      window.__CTB.setTheme('classic');
      window.__CTB.setDesign({ ...window.__CTB.info().design, ...design });
      window.__CTB.setView({ ...(window.__CTB.info().view ?? {}), ...show });
      window.__CTB.setLevel(level);
      return window.__CTB.still({ tier: 'look', time: 0, ...(samples === null ? {} : { samples }) });
    }, { samples: f.drawn?.samples ?? null, win, design: v.design, show: { lightsOut: v.lightsOut, turn: f.k / 10, ...(v.closer === undefined ? {} : { closer: v.closer }) }, level: v.level });
    await savePng(cap.page, f.png);
    const counts = await cap.page.evaluate(() => { const i = window.__CTB.info(); return { standins: i.standins, counts: i.counts, shown: i.view, window: i.window, level: i.level }; });
    writeFileSync(f.log, JSON.stringify({ out: f.png, look: f.look, ...result, ...counts, errors: cap.errors }, null, 1) + '\n');
    return { level: counts.level, errors: cap.errors.length };
  } finally {
    await cap.close();
  }
}

/** The sitting itself: under the lock already. Draws what does not stand yet, by the clock. */
async function sitting() {
  const { openCapture, savePng } = await import('./lib/browser.mjs');
  const began = Date.now();
  const at = () => (Date.now() - began) / 1000;
  const stop = setTimeout(() => {
    console.log(`look-states: the sitting ended itself at ${END} s, a frame still drawing; ask again for what is not drawn`);
    process.exit(3);
  }, END * 1000);
  let longest = 0;
  const left = [];
  let bad = 0;
  for (const f of frames()) {
    const name = `${f.stem}-${f.w}-${f.k}`;
    if (existsSync(f.png) && existsSync(f.log)) {
      console.log(`${name}: stands already, not drawn again`);
      continue;
    }
    const allowance = longest > 0 ? longest * 1.25 : FIRST_FRAME;
    if (at() + allowance > LIMIT) {
      left.push(name);
      continue;
    }
    const t0 = at();
    try {
      const r = await draw(f, openCapture, savePng);
      const took = at() - t0;
      longest = Math.max(longest, took);
      if (r.level !== f.view.level) bad += 1;
      console.log(`${name}: drawn in ${took.toFixed(0)} s, at ${at().toFixed(0)} s; level ${r.level}${r.level !== f.view.level ? ' (NOT the level asked: ' + f.view.level + ')' : ''}${r.errors ? '; the page said ' + r.errors + ' errors (see the record)' : ''}`);
    } catch (e) {
      bad += 1;
      longest = Math.max(longest, at() - t0);
      console.log(`${name}: NOT drawn: ${String(e.message).split('\n')[0]}`);
    }
  }
  clearTimeout(stop);
  console.log(`look-states: the sitting held ${at().toFixed(0)} s${left.length ? '; NOT BEGUN, for the clock: ' + left.join(', ') + ' (the same line draws them in the next sitting)' : ''}`);
  process.exit(bad ? 2 : left.length ? 4 : 0);
}

if (has('sitting')) {
  await sitting();
} else {
  const plan = frames();
  console.log(`look-states: ${stateName} (${state.says}), the word ${told.word}: ${plan.length} frames to ${dir}`);
  for (const f of plan) console.log(`  ${f.stem}-${f.w}-${f.k}: look=${f.look}${f.drawn ? ' | ' + f.drawn.says : ''} | ${f.view.window.join('x')} at ratio ${f.view.ratio}, ${f.view.level} | ${f.view.bulbs} | turn ${f.k / 10} deg${existsSync(f.png) && existsSync(f.log) ? ' | stands already' : ''}`);
  if (has('plan')) process.exit(0);
  writeList();
  const lock = process.env.CTB_BROWSER_LOCK ?? '/tmp/ctb-browser.lock';
  const wait = process.env.CTB_BROWSER_LOCK_WAIT ?? '1500';
  const own = [process.execPath, here, ...process.argv.slice(2), '--sitting'];
  const command = lock ? ['flock', '-o', '-w', wait, lock, ...own] : own;
  const run = spawnSync(command[0], command.slice(1), { cwd: root, stdio: 'inherit' });
  if (run.status !== 0) console.log(`look-states: the sitting ended with ${run.status ?? run.signal}${run.status === 4 ? ' (frames left for the clock)' : run.status === 1 ? ' (the lock was not had in time, or the tool failed)' : ''}`);
  if (!has('no-read')) spawnSync('python3', [join(root, 'tools', 'look-rules.py'), 'state', dir, stateName], { cwd: root, stdio: 'inherit' });
  process.exit(run.status ?? 1);
}
