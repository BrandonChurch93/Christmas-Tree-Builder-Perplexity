#!/usr/bin/env node
// Decision (850), points 3 to 6, read in the page: the rest's make and the level meter (src/app/rest.ts, the loop of
// src/main.ts). Run after npm run build, one browser job at a time, under the lock:
//   flock -o /tmp/ctb-browser.lock node tools/ui-rest-make.mjs --meter
// THE CLOCK IS FED. The page's loop is called with times this tool makes up, as tools/ui-check.mjs --level does, so
// the reading does not hang on the speed of the machine that runs it: under software drawing a real frame takes
// longer than any frame the meter counts. A hand on the tree is a key sent to the picture before a frame (a key the
// page has no use for): a frame with it is a moving one. The window is 1440 by 900 CSS pixels, drawn at a quarter of
// a real pixel to a CSS pixel so that the frames come quickly.
// Six stretches, one after the other on one page:
//   1 probe   a hand on the tree, quick frames, until the meter has its first frames and names a level
//   2 rest    no hand, 30 seconds of frames of 190 ms (5.3 a second: under the meter's bar, inside the floor)
//   3 slow    a hand on the tree, frames slower than the bar, until the meter steps (the meter is alive)
//   4 rest2   no hand, frames of 120 ms, until the picture rests again
//   5 hand    one frame with a hand on the tree
//   6 over    no hand, frames of 400 ms (over the floor of 200 ms)
// Exit 0: every line holds. 1: one or more do not. 2: the page did not come to the end in the tool's time.
import { readFileSync } from 'node:fs';
import { openCapture as openPage } from './lib/browser.mjs';
import { openWhole } from './ui-review-lib.mjs';

const levels = JSON.parse(readFileSync('config/showcase.json', 'utf8')).levels;
// The live page is opened as every tool of the interface opens it: through the one way that names the list.
const openCapture = openWhole(openPage, { whole: !process.argv.includes('--release') });
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail: String(detail) });
const WAIT_MS = Number(process.env.UI_REST_MAKE_WAIT_MS ?? 200000);

const T0 = Date.now();
const el = () => ((Date.now() - T0) / 1000).toFixed(1);

async function meterPart() {
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width: 1440, height: 900 }, mode: 'live', ratio: 0.25 });
  let notes = null;
  console.log(`  the page stood open at ${el()} s`);
  try {
    await cap.page.addInitScript(({ probeFrames }) => {
      const real = window.requestAnimationFrame.bind(window);
      const F = (window.__FED = { phase: 'probe', now: 0, frames: 0, inPhase: 0, from: 0, notes: {}, marks: [], done: false, counted0: 0 });
      let last = -1;
      const meter = () => (typeof window.__CTB_METER === 'function' ? window.__CTB_METER() : null);
      const rest = () => window.__CTB_REST?.report?.() ?? null;
      const said = (r) => (r?.make ? `${r.make.level} ${r.make.sharp ? 'sharp' : 'own'} ${r.make.mark}` : 'none');
      const to = (phase) => {
        F.phase = phase;
        F.inPhase = 0;
        F.from = F.now;
        F.marks = [];
        F.counted0 = meter()?.counted ?? 0;
      };
      /** Reads the frame before and moves to the next stretch where this one is over. */
      const read = () => {
        const m = meter();
        const r = rest();
        if (!m || !r) return;
        const bar = m.bar;
        F.marks.push(said(r));
        F.inPhase += 1;
        const note = () => ({ level: m.level, sharp: m.sharp, stepped: m.stepped ? `${m.stepped.from.level} to ${m.stepped.to.level}` : null, counted: m.counted, countedIn: m.counted - F.counted0, frames: F.inPhase, marks: F.marks.slice(), closed: r.closed, drawn: r.drawn?.level ?? null, bar, fedMs: F.now - F.from });
        if (F.phase === 'probe' && m.level !== null) {
          F.notes.probe = note();
          to('rest');
        } else if (F.phase === 'rest' && F.now - F.from >= 30500) {
          F.notes.rest = note();
          to('slow');
        } else if (F.phase === 'slow' && (m.stepped || F.inPhase > 2 * probeFrames + 20)) {
          F.notes.slow = note();
          to('rest2');
        } else if (F.phase === 'rest2' && F.inPhase >= 10) {
          F.notes.rest2 = note();
          to('hand');
        } else if (F.phase === 'hand' && F.inPhase >= 1) {
          F.notes.hand = note();
          to('over');
        } else if (F.phase === 'over' && F.inPhase >= 26) {
          F.notes.over = note();
          F.phase = 'end';
          F.done = true;
        }
      };
      window.requestAnimationFrame = (fn) =>
        real((at) => {
          if (at !== last) {
            last = at;
            if (!F.done) read();
            const bar = meter()?.bar ?? 30;
            const hand = F.phase === 'probe' || F.phase === 'slow' || F.phase === 'hand';
            F.now += F.phase === 'rest' ? 190 : F.phase === 'slow' ? 1000 / (bar * 0.6) : F.phase === 'rest2' ? 120 : F.phase === 'over' ? 400 : 1000 / (bar * 1.5);
            F.frames += 1;
            if (hand) document.getElementById('view')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'F20' }));
          }
          fn(F.now);
        });
    }, { probeFrames: levels.probeFrames });
    await cap.page.reload({ waitUntil: 'load', timeout: 180000 });
    console.log(`  loaded anew with the fed clock at ${el()} s`);
    const until = T0 + WAIT_MS;
    let seen = '';
    while (Date.now() < until) {
      await cap.page.waitForTimeout(2000);
      const at = await cap.page.evaluate(() => (window.__FED ? { phase: window.__FED.phase, frames: window.__FED.frames, done: window.__FED.done } : null)).catch(() => null);
      if (at && at.phase !== seen) {
        seen = at.phase;
        console.log(`  stretch ${at.phase} from the page's frame ${at.frames}, at ${el()} s`);
      }
      if (at?.done) break;
    }
    notes = await cap.page.evaluate(() => window.__FED?.notes ?? null);
    if (cap.errors.length) check('no error on the page', false, String(cap.errors[0]).slice(0, 200));
  } finally {
    await cap.close().catch(() => {});
  }
  return notes;
}

/** The frames marked at rest: by the word rest or the word finest. */
const atRest = (m) => m.endsWith(' rest') || m.endsWith(' finest');
const count = (marks, word) => marks.filter((m) => (word === 'rest' ? atRest(m) : m.endsWith(word))).length;

if (process.argv.includes('--meter')) {
  const n = await meterPart();
  if (!n?.over) {
    console.log(`NOT FINISHED: the page came as far as [${Object.keys(n ?? {}).join(', ')}] in ${WAIT_MS / 1000} s`);
    process.exit(2);
  }
  const { probe, rest, slow, rest2, hand, over } = n;
  check('1 probe: with a hand on the tree and quick frames the meter names a level after its first frames, each a moving one', probe.level !== null && probe.counted === levels.probeFrames && count(probe.marks.slice(0, -1), 'rest') === 0, `level ${probe.level}, counted ${probe.counted}, frames marked rest before it ${count(probe.marks.slice(0, -1), 'rest')}`);
  check('2 rest: 30 seconds of resting frames of 190 ms (5.3 a second, the bar is ' + rest.bar + ') and the rung has not fallen', rest.level === probe.level && rest.sharp === probe.sharp && rest.stepped === null, `before ${probe.level}${probe.sharp ? ' sharp' : ''}, after ${rest.level}${rest.sharp ? ' sharp' : ''}; stepped ${rest.stepped ?? 'never'}; ${rest.frames} frames in ${(rest.fedMs / 1000).toFixed(1)} fed seconds`);
  check('2 rest: the meter counted only the half second of quiet before the rest', rest.countedIn <= Math.ceil(500 / 190) + 2, `counted ${rest.countedIn} of ${rest.frames} frames; ${count(rest.marks, 'rest')} of them marked rest`);
  check('2 rest: the frames were marked rest', count(rest.marks, 'rest') >= rest.frames - 6, `${count(rest.marks, 'rest')} of ${rest.frames}; the last ${rest.marks[rest.marks.length - 1]}`);
  check('3 slow: with a hand on the tree, frames slower than the bar step the page down one rung (the meter is alive)', slow.stepped !== null && slow.level !== probe.level, `stepped ${slow.stepped ?? 'never'} after ${slow.frames} frames, ${slow.countedIn} of them counted; none marked rest: ${count(slow.marks, 'rest') === 0}`);
  check('4 rest2: the picture rests again, at the level it moves on', atRest(rest2.marks[rest2.marks.length - 1]) && rest2.level === slow.level, `the last frame ${rest2.marks[rest2.marks.length - 1]}; the scene drawn at ${rest2.drawn}`);
  check('5 hand: the frame with a hand on the tree is the moving make at once', hand.marks.length === 1 && hand.marks[0].endsWith('move') && hand.marks[0].startsWith(slow.level), `the frame: ${hand.marks[0]}`);
  const overRest = count(over.marks, 'rest');
  check('6 over: resting frames of 400 ms are over the floor: each resting make is closed after 3 frames and the page rests in its moving frame', overRest >= 3 && overRest <= 9 && over.marks[over.marks.length - 1].endsWith('move') && over.closed.length >= 1, `${overRest} frames marked rest, then ${over.marks[over.marks.length - 1]}; closed [${over.closed.join(', ')}]`);
  check('6 over: none of them was counted, and the rung stands', over.countedIn <= Math.ceil(500 / 400) + 2 && over.level === slow.level, `counted ${over.countedIn} of ${over.frames}; level ${over.level}`);
  for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.detail ? `: ${r.detail}` : ''}`);
  const bad = results.filter((r) => !r.ok).length;
  console.log(`${results.length - bad} of ${results.length} lines hold. The clock was fed: no time here is a time of this machine or of a visitor's.`);
  process.exit(bad ? 1 : 0);
}
console.log('usage: node tools/ui-rest-make.mjs --meter');
process.exit(1);
