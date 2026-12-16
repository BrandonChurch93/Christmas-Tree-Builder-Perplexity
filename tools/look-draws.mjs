#!/usr/bin/env node
// The draw calls of the LIVE page at a view, read the judged way (decision (635), point 5 (d)): the page as a card
// holds it, a frame of ONE sample at rest, the page's own count, at the first view and then at the nearest.
//
// node tools/look-draws.mjs                High, 1920x1080 at the level's pixel ratio, look=all: closeness 0, then 1
//   [--level high|medium|low]   the page's own word for the level (high)
//   [--window 1920x1080]        the window, in the page's own measure (the judged budget's window)
//   [--ratio R]                 the window's pixel ratio (the level's pixelRatioMax of config/showcase.json)
//   [--views 0,1]               the views by how far in they are, from 0 (the first view) to 1 (the nearest)
//   [--frames 16]               the frames of one sample read at rest at each view
//   [--look all]                the look word of the address; two or more parted by | are read one after the
//                               other in the one sitting, each a page of its own with its share of the clock
//   [--design '#d=...']         a design's link put after the address (none: the design the page opens on)
//   [--dir DIR]                 where the record goes (out/work/look/draws): look-draws.json
//   [--plan]                    prints what would be read and stops: no browser
//   [--read FILE]               judges a record again and prints its lines: no browser
//
// WHY: a capture page takes a still, and a still takes each mirror picture of the ornaments whole, six faces in the
// one frame (src/world/ornaments/balls.ts, `whole`); the live page takes one face a frame. So a capture page's draw
// calls (tools/look-states.mjs, tools/still.mjs) stand over the live page's by five faces of every picture taken,
// and are not the number the budget judges. This tool reads that number at a view the budget's own reader
// (tools/measure-budget.mjs) does not move its lens to.
//
// HOW: the page is opened as the budget's reader opens it: mode=live with the page's own words level=LEVEL and
// budget=card, and the still held at one sample by the page's own entry window.__CTB_BUDGET.still(1). After the
// loader has gone the view is set by the page's own setView (closeness alone; turn, tilt and step stand), the first
// frame after it is passed over, and the next --frames frames of one sample are read from
// window.__CTB_BUDGET.report(). They are judged by the budget's own rule, judgedOf of src/app/budget.ts: the most
// draw calls of one frame and, where the page tells its faces, no less than the heaviest main picture and the one
// heaviest face together (the faces seen in the frames, and the most the page says one face of its whole pictures
// took). The design is the page's own unless --design names one: the budget judges the heaviest design, so a read
// of the page's own design is a read of the view, not the level's verdict.
//
// The sitting: one page, under the machine's browser lock (CTB_BROWSER_LOCK, /tmp/ctb-browser.lock when not set; set
// to nothing, no lock is taken; CTB_BROWSER_LOCK_WAIT the seconds to wait for it, 1500). The views share the clock:
// no view is begun past 225 seconds, a view stops reading at its share of what is left and keeps the frames it
// has, and at 236 seconds the sitting ends itself: a sitting stays under 4 minutes. The record is written after
// every view, so a sitting cut short keeps what it read. CTB_DIST names a copy of the built site.
//
// THE STOP LINE (decision (667), point 6): the look word of the address is one a release build closes on a live page.
// Each page is asked, as soon as it is open, whether it still stands at the look it was opened by; where it does not
// the tool stops with the line of tools/ui-review-lib.mjs (STOPPED: the page did not keep its word: look=...), exit
// 1, and no frame is read. A review build (VITE_CTB_REVIEW=1) keeps the word.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { keptWords } from './ui-review-lib.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const has = (name) => process.argv.includes(`--${name}`);

const LIMIT = 225; // seconds: no view is begun, and no frame waited for, past this
const END = 236; // seconds: the sitting ends itself here
const SKIP = 1; // frames passed over after a view is set, as the budget's reader passes over its first
const LOAD_MS = 150000; // the longest the page's load may take, as the budget's reader waits

const here = fileURLToPath(import.meta.url);
const root = resolve(here, '..', '..');
const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const level = String(arg('level', 'high'));
const [width, height] = String(arg('window', '1920x1080')).split('x').map(Number);
const views = String(arg('views', '0,1')).split(',').map(Number);
const frames = Number(arg('frames', 16));
const looks = String(arg('look', 'all')).split('|');
const look = looks[0];
const design = String(arg('design', ''));
const dir = resolve(arg('dir', join(root, 'out', 'work', 'look', 'draws')));
const file = join(dir, 'look-draws.json');
if (!config.levels[level] || !(width > 0 && height > 0) || !views.length || views.some((c) => !(c >= 0 && c <= 1)) || !(Number.isInteger(frames) && frames > 0) || (design && !design.startsWith('#'))) {
  console.error('look-draws: --level high|medium|low, --window WIDTHxHEIGHT, --views shares from 0 to 1, --frames a whole number, --design a link that begins with #');
  process.exit(2);
}
const limits = config.levels[level];
const ratio = Number(arg('ratio', limits.pixelRatioMax));
const queryOf = (words) => `level=${level}&budget=card&look=${encodeURIComponent(words)}${design}`;
const query = queryOf(look);
const nameOf = (c) => (c === 0 ? 'the first view' : c === 1 ? 'the nearest view' : `the view ${c} of the way in`);

/** The budget's own rule (src/app/budget.ts), so the two readers judge a frame alike. */
async function rule() {
  const { withModules } = await import('./lib/load-ts.mjs');
  return withModules(async (load) => (await load('/src/app/budget.ts')).judgedOf);
}

/** One view's line and verdict from its frames: judged again whenever the record is read. */
function judge(judgedOf, view) {
  const one = view.frames.filter((f) => (f.samples ?? 1) <= 1);
  const said = [view.faces?.shared, view.faces?.own].filter((v) => typeof v === 'number');
  const told = said.length ? Math.max(...said) : null;
  const judged = judgedOf(one, told);
  const whole = one.length >= view.framesWanted;
  return {
    judged,
    told,
    framesOfOneSample: one.length,
    leftOut: view.frames.length - one.length,
    whole,
    // A view is inside only when its frames are all read: a part of a hold is told and not judged.
    inside: judged && whole ? judged.drawCalls <= view.limits.maxDrawCalls && judged.triangles <= view.limits.maxTriangles : null,
  };
}

function lineOf(view, j) {
  const head = `look-draws: ${view.look ? `look=${view.look}: ` : ''}${nameOf(view.closer)} (closeness ${view.closer}${view.shown === view.closer ? '' : `, the page says ${view.shown}`}), ${view.level}`;
  if (!j.judged) return `${head}: NO FRAME of one sample was read in ${view.seconds} s`;
  const d = j.judged;
  const how = d.main === null ? 'the page tells no faces: the frames stand alone' : `the most of one frame ${d.mostDraws}; the heaviest main picture ${d.main} + the heaviest face ${d.face}`;
  const verdict = j.inside === null ? `NOT JUDGED: ${j.framesOfOneSample} of ${view.framesWanted} frames read` : j.inside ? 'inside' : 'OUTSIDE';
  return `${head}: draw calls ${d.drawCalls} of ${view.limits.maxDrawCalls} (${how}) | triangles ${d.triangles} of ${view.limits.maxTriangles} | passes ${d.passes} | faces told by the page: shared ${view.faces?.shared ?? 'not told'}, own ${view.faces?.own ?? 'not told'} | ${j.framesOfOneSample} frames of one sample in ${view.seconds} s${j.leftOut ? `, ${j.leftOut} of more samples left out` : ''} | ${verdict}`;
}

/** Prints a record's lines, judged by the rule as it stands; hands back whether every view is inside. */
async function tell(record) {
  const judgedOf = await rule();
  console.log(`look-draws: the live page as a card holds it, ?mode=live&${record.query} | ${record.window.join('x')} at ratio ${record.ratio} | ${record.graphics ?? 'graphics not told'}${record.software ? ' (software drawing)' : ''} | the design ${record.design || "the page's own"}: ${JSON.stringify(record.counts ?? null)}`);
  let ok = record.views.length > 0;
  for (const v of record.views) {
    const j = judge(judgedOf, v);
    console.log(lineOf(v, j));
    if (j.inside !== true) ok = false;
  }
  if (record.left?.length) console.log(`look-draws: NOT READ, for the clock: ${record.left.map(nameOf).join(', ')}`);
  if (record.errors?.length) console.log(`look-draws: the page said ${record.errors.length} errors: ${String(record.errors[0]).split('\n')[0]}`);
  return ok;
}

/** The kit's own opener, with the budget reader's longer wait for the page's load (tools/measure-budget.mjs, openLive). */
async function openLive(options) {
  const browser = await import('./lib/browser.mjs');
  const { chromium } = await import('playwright');
  const launch = chromium.launch;
  chromium.launch = async function patient(...args) {
    const made = await launch.apply(this, args);
    const newPage = made.newPage.bind(made);
    made.newPage = async (...page) => {
      const p = await newPage(...page);
      p.setDefaultNavigationTimeout(LOAD_MS);
      return p;
    };
    return made;
  };
  try {
    return await browser.openCapture(options);
  } finally {
    delete chromium.launch;
  }
}

/** The sitting itself: under the lock already. */
async function sitting() {
  const began = Date.now();
  const at = () => (Date.now() - began) / 1000;
  const record = { tool: 'look-draws 1', at: new Date().toISOString(), query, window: [width, height], ratio, level, look, design, framesWanted: frames, views: [], left: [], errors: [] };
  const keep = () => {
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, JSON.stringify(record, null, 1) + '\n');
  };
  const stop = setTimeout(() => {
    console.log(`look-draws: the sitting ended itself at ${END} s; what was read stands in ${file}`);
    keep();
    process.exit(3);
  }, END * 1000);
  for (let p = 0; p < looks.length; p += 1) {
  // This page's share of what is left of the clock.
  const pageUntil = at() + (LIMIT - at()) / (looks.length - p);
  if (at() >= LIMIT) {
    record.left.push(...views);
    continue;
  }
  const cap = await openLive({ query: queryOf(looks[p]), viewport: { width, height }, mode: 'live', ratio });
  try {
    // The page is opened by a look word, and a release build closes that word on a live page: it goes to its address
    // without it (src/app/doors.ts) and the tool would read a visitor's page and say nothing of it. Where the page
    // did not keep its word the tool stops with one line and reads nothing (./ui-review-lib.mjs; decision (667),
    // point 6). The level's word and the budget's stay open in every build.
    await keptWords(cap, { look: looks[p] });
    record.errors.push(...cap.errors);
    if (!(await cap.page.evaluate(() => !!window.__CTB_BUDGET))) throw new Error('the built page does not answer the word budget in its address; build it from this tree first');
    // The still is held at one sample from the opening on: every frame read is what the page draws when anything moves.
    if (!(await cap.page.evaluate(() => typeof window.__CTB_BUDGET.still === 'function' && window.__CTB_BUDGET.still(1) === 1))) throw new Error("the built page has no entry that sets the still's count (window.__CTB_BUDGET.still); build it from this tree first");
    await cap.page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: Math.max(1000, (pageUntil - at()) * 1000) });
    const opened = await cap.page.evaluate(() => { const i = window.__CTB.info(); return { graphics: i.graphics ?? null, software: i.software ?? null, counts: i.counts ?? null, level: i.level, lookSwitch: i.lookSwitch ?? null, standins: i.standins ?? null }; });
    Object.assign(record, opened, { openedSeconds: +at().toFixed(1) });
    const pageBegan = at();
    for (let k = 0; k < views.length; k += 1) {
      const closer = views[k];
      if (at() >= pageUntil) {
        record.left.push(closer);
        continue;
      }
      // This view's share of what is left of the clock.
      const until = at() + (pageUntil - at()) / (views.length - k);
      const t0 = at();
      const from = await cap.page.evaluate((c) => {
        const v = window.__CTB.info().view;
        if (v && v.closer !== c) window.__CTB.setView({ ...v, closer: c });
        return window.__CTB_BUDGET.report().frameCount;
      }, closer);
      let read = [];
      for (;;) {
        const r = await cap.page.evaluate(() => { const b = window.__CTB_BUDGET.report(); return { frameCount: b.frameCount, frames: b.frames }; });
        const got = r.frameCount - from - SKIP;
        read = got > 0 ? r.frames.slice(-Math.min(got, r.frames.length)) : [];
        if (read.filter((f) => (f.samples ?? 1) <= 1).length >= frames || at() >= until) break;
        await new Promise((go) => setTimeout(go, 100));
      }
      const info = await cap.page.evaluate(() => {
        const i = window.__CTB.info();
        return { shown: i.view?.closer ?? null, level: i.level, faces: i.ornaments ? { shared: i.ornaments.shared?.mostFace ?? null, own: i.ornaments.ownPicture?.mostFace ?? null } : null, pictures: i.ornaments ? { shared: i.ornaments.shared ?? null, own: i.ornaments.ownPicture ?? null, taken: i.ornaments.taken ?? null } : null };
      });
      record.views.push({ look: looks[p], opened: { counts: opened.counts, lookSwitch: opened.lookSwitch, seconds: +pageBegan.toFixed(1) }, closer, ...info, framesWanted: frames, limits: { maxDrawCalls: limits.maxDrawCalls, maxTriangles: limits.maxTriangles }, seconds: +(at() - t0).toFixed(1), frames: read });
      keep();
    }
  } finally {
    keep();
    await cap.close();
  }
  }
  clearTimeout(stop);
  console.log(`look-draws: the sitting held ${at().toFixed(0)} s; the record is ${file}`);
  const whole = record.views.length === views.length * looks.length && record.views.every((v) => v.frames.filter((f) => (f.samples ?? 1) <= 1).length >= frames && v.level === level);
  process.exit(whole ? 0 : 4);
}

if (has('sitting')) {
  await sitting();
} else if (arg('read', null)) {
  const ok = await tell(JSON.parse(readFileSync(resolve(arg('read')), 'utf8')));
  process.exit(ok ? 0 : 5);
} else {
  console.log(`look-draws: the live page as a card holds it, ?mode=live&${query} | ${width}x${height} at ratio ${ratio}, ${level} | limits: ${limits.maxDrawCalls} draw calls, ${limits.maxTriangles} triangles`);
  for (const c of views) console.log(`  ${nameOf(c)} (closeness ${c}): ${frames} frames of one sample at rest, the page's own count, judged by judgedOf of src/app/budget.ts`);
  console.log(`  one sitting, no view begun past ${LIMIT} s, ended at ${END} s; the record goes to ${file}`);
  if (has('plan')) process.exit(0);
  const lock = process.env.CTB_BROWSER_LOCK ?? '/tmp/ctb-browser.lock';
  const wait = process.env.CTB_BROWSER_LOCK_WAIT ?? '1500';
  const own = [process.execPath, here, ...process.argv.slice(2), '--sitting'];
  const command = lock ? ['flock', '-o', '-w', wait, lock, ...own] : own;
  const run = spawnSync(command[0], command.slice(1), { cwd: root, stdio: 'inherit' });
  if (run.status !== 0) console.log(`look-draws: the sitting ended with ${run.status ?? run.signal}${run.status === 4 ? ' (frames or views left for the clock)' : run.status === 1 ? ' (the lock was not had in time, or the tool failed)' : ''}`);
  let ok = false;
  try {
    ok = await tell(JSON.parse(readFileSync(file, 'utf8')));
  } catch (e) {
    console.log(`look-draws: no record to read: ${String(e.message).split('\n')[0]}`);
  }
  process.exit(run.status !== 0 ? (run.status ?? 1) : ok ? 0 : 5);
}
