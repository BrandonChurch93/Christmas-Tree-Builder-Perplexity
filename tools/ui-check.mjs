#!/usr/bin/env node
// npm run uicheck. A walk through the controls of the built interface, as checks: one line for each, and exit 1
// when any fails. Run after npm run build, one browser job at a time:
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-check.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { openCapture as openPage } from './lib/browser.mjs';
import { keptWords, numberPastRoom, openWhole, pressSaid, steadyAt, steadyFailed, STEADY_DEG, STEADY_FRAMES } from './ui-review-lib.mjs';
import { withModules } from './lib/load-ts.mjs';

// The live pages of this tool are asked for the whole catalogue (list=whole, read in a review build alone) and must
// hold it: a page that holds the release list stops the tool at once with a line that says so (./ui-review-lib.mjs).
// `--release` alone opens its pages with no word, as a visitor meets them, and they must hold the release list.
const openCapture = openWhole(openPage, { whole: !process.argv.includes('--release') });

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail: String(detail) });
// A line that is told and not judged: it is printed in its place and is no part of the count.
const tell = (name, detail = '') => results.push({ name, ok: true, told: true, detail: String(detail) });

// node tools/ui-check.mjs --level runs only this: the quality levels seen in the page, in two readings.
// One, by the page's real frame times: the page runs as built, nothing is fed, and the line prints the frame rate
// measured by the browser's own clock and the level the page's probe chose from it. Two, by fed frame times: the
// page's loop is handed times set here and not by the machine (a probe's worth of quick frames, then slow ones under
// levels.stepDownBelowFps, then quick ones), which shows the step down in a visit; every line of it says "fed" and
// prints the real rate beside. The scene's code, the rule and the page's meter are as built in both. Read from the
// page: the level the scene reports and the size the picture is drawn at. `--level real` or `--level fed` runs one.
// `--level start` runs neither: it reads that a page opened at a level hands that level to its scene (levelStart).
// node tools/ui-check.mjs --labels runs only this. No name is cut: at each of the five sizes, on every step, every
// piece of text in the panel (or the sheet) and in the bars lies inside its own box, across and down.
const SIZES = { desktop: [1920, 1080], laptop: [1440, 900], 'tablet-landscape': [1194, 834], 'tablet-portrait': [834, 1194], phone: [390, 844] };
async function labels() {
  const steps = JSON.parse(readFileSync('config/showcase.json', 'utf8')).catalogue.steps;
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width: 1920, height: 1080 }, mode: 'live' });
  try {
    const page = cap.page;
    await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
    const cut = [];
    let read = 0;
    for (const [size, [width, height]] of Object.entries(SIZES)) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(400);
      for (const step of steps) {
        await page.click(`#rail [data-a="step"][data-v="${step}"]`);
        await page.mouse.move(width / 2, 2);
        await page.waitForTimeout(250);
        const found = await page.evaluate(() => {
          const out = [];
          let n = 0;
          for (const el of document.querySelectorAll('#panel *, #hud-tl *, #hud-tr *, #hud-bl *, #hud-br *')) {
            if (!el.getClientRects().length || el.closest('.vh') || el.closest('svg')) continue;
            if (![...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
            let box = el;
            while (getComputedStyle(box).display === 'inline' && box.parentElement) box = box.parentElement;
            if (getComputedStyle(box).visibility === 'hidden') continue;
            const range = document.createRange();
            range.selectNodeContents(el);
            const t = range.getBoundingClientRect();
            const b = box.getBoundingClientRect();
            n += 1;
            const across = box.scrollWidth > box.clientWidth + 1 || t.left < b.left - 1 || t.right > b.right + 1;
            const down = getComputedStyle(box).overflowY !== 'visible' && getComputedStyle(box).overflowY !== 'auto' && box.scrollHeight > box.clientHeight + 1;
            if (across || down) out.push(`"${el.textContent.trim().slice(0, 40)}" (${across ? 'across' : 'down'}: text ${Math.round(t.width)} wide in a box of ${Math.round(b.width)})`);
          }
          return { out, n };
        });
        read += found.n;
        for (const f of found.out) cut.push(`${size}, ${step}: ${f}`);
      }
    }
    check('no name is cut: every piece of text lies inside its box at the five sizes, on every step', cut.length === 0, cut.length ? `${cut.length} cut: ${cut.slice(0, 12).join('; ')}` : `${read} pieces of text read on ${steps.length} steps at ${Object.keys(SIZES).length} sizes`);
    check('the page of the label check raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } finally {
    await cap.close();
  }
}

// node tools/ui-check.mjs --level start: the level a page starts at is the scene's own from its first frame. The page is
// opened once for each level, by the page's word for it in the address (level=high, medium, low), at the laptop's
// 1440 by 900 drawn at a quarter of a real pixel to a CSS pixel. The page must say that level and the detail it asks,
// and the tree must have been told that detail. A page whose scene is never told the level it starts at says high.
async function levelStart() {
  const levels = JSON.parse(readFileSync('config/showcase.json', 'utf8')).levels;
  const share = (l) => Math.min(1, levels[l].maxTriangles / levels.high.maxTriangles);
  for (const level of ['high', 'medium', 'low']) {
    const name = `a page opened with level=${level} hands that level to the scene before its first frames`;
    let cap = null;
    try {
      cap = await openCapture({ query: `scene=blockout&level=${level}`, viewport: { width: 1440, height: 900 }, mode: 'live', ratio: 0.25 });
      await loaderGone(cap.page);
      const got = await cap.page.evaluate(() => {
        const info = window.__CTB.info();
        return { level: info.level, detail: info.levelAsk?.detail ?? null, tree: info.treeDetail ?? null };
      });
      const want = share(level);
      const ok = got.level === level && got.detail !== null && Math.abs(got.detail - want) < 1e-9 && got.tree !== null && Math.abs(got.tree - want) < 1e-9;
      check(name, ok, `the page says ${got.level}, asks a detail of ${got.detail === null ? 'nothing' : got.detail.toFixed(3)} and told the tree ${got.tree === null ? 'nothing' : got.tree.toFixed(3)}; ${level} asks ${want.toFixed(3)} (${levels[level].maxTriangles} of ${levels.high.maxTriangles} triangles)`);
      check(`the page opened with level=${level} raised no error`, cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
    } catch (err) {
      check(name, false, String(err).split('\n')[0]);
    } finally {
      await cap?.close();
    }
  }
}

async function levelStep() {
  const by = 'by fed frame times';
  const levels = JSON.parse(readFileSync('config/showcase.json', 'utf8')).levels;
  const n = levels.probeFrames;
  const quick = 1000 / (levels.stepDownBelowFps * 1.5);
  const slow = 1000 / (levels.stepDownBelowFps * 0.6);
  // The page has no entry of its own for the meter, so its clock is the one fed: the times the page's loop is called
  // with. Quick frames through the probe, then one slow stretch that ends inside the meter's next count of
  // `probeFrames` frames, then quick frames to the end.
  // Row 157, point 2: the meter counts no frame drawn while the preloader stands, a load is waited for or a cue
  // plays. So every frame number of this check is the meter's own count (window.__CTB_METER of the page), not the
  // page's: the slow stretch is fed while the meter counts its frames slowFrom to slowTo, whenever those are drawn.
  const slowFrom = n + 3;
  const slowTo = 2 * n + 1;
  const last = 4 * n + 12;
  // The window is the laptop's, 1440 by 900 CSS pixels; it is drawn at a quarter of a real pixel to a CSS pixel, so
  // that the software renderer of the check draws the frames inside one hold of the browser. The layout is the laptop's.
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width: 1440, height: 900 }, mode: 'live', ratio: 0.25 });
  try {
    await cap.page.addInitScript(({ quick, slow, slowFrom, slowTo }) => {
      const real = window.requestAnimationFrame.bind(window);
      const counted = () => (typeof window.__CTB_METER === 'function' ? window.__CTB_METER().counted : 0);
      let now = 0;
      let last = -1;
      let before = -1;
      // The real times of the frames, by the browser's own clock, are kept beside the fed ones and printed.
      const took = [0];
      window.__UICHECK_FRAMES = counted;
      // The real time each counted frame took, in milliseconds, by the browser's own clock; took[k] is the meter's frame k.
      window.__UICHECK_TOOK = () => took;
      window.requestAnimationFrame = (fn) =>
        real((at) => {
          const fresh = at !== last;
          if (fresh) {
            before = last;
            last = at;
            // The time fed now is the one the meter counts as its next frame, if it counts it.
            const next = counted() + 1;
            now += next >= slowFrom && next <= slowTo ? slow : quick;
            // Decision (850), point 4: the meter counts moving frames only, and a quiet page rests. So a hand is
            // kept on the tree: a key the page has no use for, sent to the picture before every frame.
            document.getElementById('view')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'F20' }));
          }
          const was = counted();
          fn(now);
          if (counted() > was) took[counted()] = before < 0 ? 0 : at - before;
        });
    }, { quick, slow, slowFrom, slowTo });
    await cap.page.reload({ waitUntil: 'load', timeout: 180000 });
    await cap.page.waitForFunction(() => window.__CTB && typeof window.__UICHECK_FRAMES === 'function' && window.__UICHECK_FRAMES() > 2, null, { timeout: 120000 });
    const read = () =>
      cap.page.evaluate(() => {
        const c = document.querySelector('canvas');
        const info = window.__CTB.info();
        return { frames: window.__UICHECK_FRAMES(), level: info.level, detail: info.levelAsk?.detail ?? null, ratio: info.levelAsk?.pixelRatio ?? info.levelAsk?.pixelRatioMax ?? null, width: c.width, height: c.height };
      });
    const seen = [await read()];
    const until = Date.now() + 160000;
    let end = seen[0];
    while (Date.now() < until) {
      await cap.page.waitForTimeout(100);
      end = await read();
      if (end.level !== seen[seen.length - 1].level) seen.push(end);
      if (end.frames > last) break;
    }
    const first = seen[0];
    const stepped = seen[1];
    const order = ['high', 'medium', 'low'];
    const share = (l) => Math.min(1, levels[l].maxTriangles / levels.high.maxTriangles);
    const say = (r) => `${r.level} (at most ${levels[r.level].maxTriangles} triangles, pixel ratio at most ${levels[r.level].pixelRatioMax}; the scene's ask of detail ${r.detail === null ? 'not read' : r.detail.toFixed(3)}; picture ${r.width} by ${r.height}) at frame ${r.frames}`;
    const took = await cap.page.evaluate(() => window.__UICHECK_TOOK());
    // Frames a second by the browser's own clock over a run of frames, by the middle frame time, as the rule reads it.
    const rate = (from, to) => {
      const ms = took.slice(from, to + 1).filter((v) => v > 0).sort((a, b) => a - b);
      return ms.length ? (1000 / ms[ms.length >> 1]).toFixed(1) : 'unknown';
    };
    const real = `by the browser's own clock the frames ran at ${rate(Math.ceil(n / 3), slowFrom - 1)} a second to frame ${slowFrom - 1}, at ${rate(slowFrom + 1, slowTo)} from frame ${slowFrom} to ${slowTo}, and at ${rate(slowTo + 2, end.frames)} after it to frame ${end.frames}`;
    const where = `at 1440 by 900 CSS pixels (${await cap.page.evaluate(() => document.getElementById('app')?.dataset.layout ?? 'no interface')} layout, drawn at a pixel ratio of 0.25)`;
    const how = `${where}; every frame number here is the meter's own count, which leaves out the frames of the preloader, of a load and of a cue; the frame times are fed to the page's loop by the check and are not the real ones (${real}); frames fed at ${(1000 / quick).toFixed(1)} a second to frame ${slowFrom - 1}, at ${(1000 / slow).toFixed(1)} from frame ${slowFrom} to ${slowTo}, under the ${levels.stepDownBelowFpsFine} of the config for a fine pointer, then at ${(1000 / quick).toFixed(1)} again`;
    check(
      `${by}: the quality level steps down once in a slow stretch of the visit, and not before it`,
      !!stepped && order.indexOf(stepped.level) === order.indexOf(first.level) + 1 && stepped.frames > n && first.frames <= n + 2,
      `${how}; ${say(first)}${stepped ? `, then ${say(stepped)}` : `, and no step in ${end.frames} frames`}`,
    );
    check(
      `${by}: one slow stretch is one step and not two`,
      seen.length === 2 && end.frames > last,
      `${seen.length - 1} change${seen.length === 2 ? '' : 's'} of level in ${end.frames} frames: ${seen.map((r) => `${r.level} at frame ${r.frames}`).join(', ')}`,
    );
    check(
      `${by}: the scene is told the new level, and its ask of the tree is the lighter detail`,
      !!stepped && stepped.detail !== null && Math.abs(stepped.detail - share(stepped.level)) < 1e-6 && stepped.detail < (first.detail ?? 2),
      stepped ? `the scene's own level reads ${stepped.level} after ${first.level}; detail asked ${first.detail} then ${stepped.detail} (the config's ${levels[stepped.level].maxTriangles} over ${levels.high.maxTriangles} triangles); the picture went from ${first.width} by ${first.height} to ${stepped.width} by ${stepped.height}` : 'no step was seen',
    );
    check(
      `${by}: fast frames after the step do not step the level back up in the same visit`,
      !!stepped && end.level === stepped.level && end.frames >= slowTo + 2 * n,
      stepped ? `${end.frames - slowTo} quick frames after the slow stretch, two counts of ${n} and more; the level reads ${end.level} at frame ${end.frames}, the picture ${end.width} by ${end.height}` : 'no step was seen',
    );
    check(`${by}: the page of the level check raised no error`, cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check(`${by}: the level check ran to its end`, false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}
// The reading by real times. The page is opened as a visitor's, nothing is fed and nothing is slowed: the wrapper
// around requestAnimationFrame only counts the frames and keeps the browser's own times, and hands them on untouched.
// Since decision (850), point 4, the meter counts moving frames only. So the reading has three parts: the probe on the
// page untouched; then the page left alone, where the count must stand still; then the page kept moving by the arrow
// keys' events, sent to the page's own key handler one a frame, where the count must pass its mark as before.
async function levelReal() {
  const by = 'by real frame times';
  const levels = JSON.parse(readFileSync('config/showcase.json', 'utf8')).levels;
  const n = levels.probeFrames;
  const order = ['high', 'medium', 'low'];
  const last = 2 * n + 24;
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width: 1440, height: 900 }, mode: 'live', ratio: 0.25 });
  try {
    await cap.page.addInitScript(() => {
      const real = window.requestAnimationFrame.bind(window);
      // Row 157, point 2: the frames are the meter's own count (window.__CTB_METER), which leaves out the frames of
      // the preloader, of a load and of a cue; took[k] is the browser's own time of the meter's frame k.
      const counted = () => (typeof window.__CTB_METER === 'function' ? window.__CTB_METER().counted : 0);
      let last = -1;
      let before = -1;
      const took = [0];
      window.__UICHECK_FRAMES = counted;
      window.__UICHECK_TOOK = () => took;
      // Decision (850), point 4: the meter counts moving frames only, so a page nobody moves stops counting half a
      // second after its probe has chosen. Once the tool has seen the count stand still and gives its word
      // (__UICHECK_MOVE), the view is turned one key's step in every frame, left then right, as a visitor's hand on
      // the arrow keys: the page stays near its first view and keeps moving. The probe is read on the page untouched.
      const chosen = () => typeof window.__CTB_METER === 'function' && window.__CTB_METER().level !== null;
      let turns = 0;
      window.__UICHECK_TURNS = () => turns;
      window.requestAnimationFrame = (fn) =>
        real((at) => {
          if (at !== last) {
            before = last;
            last = at;
            if (window.__UICHECK_MOVE === true && chosen()) {
              document.body.dispatchEvent(new KeyboardEvent('keydown', { key: turns % 2 ? 'ArrowRight' : 'ArrowLeft', bubbles: true, cancelable: true }));
              turns += 1;
            }
          }
          const was = counted();
          fn(at);
          if (counted() > was) took[counted()] = before < 0 ? 0 : at - before;
        });
    });
    await cap.page.reload({ waitUntil: 'load', timeout: 180000 });
    await cap.page.waitForFunction(() => window.__CTB && typeof window.__UICHECK_FRAMES === 'function' && window.__UICHECK_FRAMES() > 2, null, { timeout: 120000 });
    const read = () =>
      cap.page.evaluate(() => {
        const c = document.querySelector('canvas');
        const info = window.__CTB.info();
        const rest = window.__CTB_REST?.report?.() ?? null;
        return { frames: window.__UICHECK_FRAMES(), level: info.level, detail: info.levelAsk?.detail ?? null, width: c.width, height: c.height, chosen: window.__CTB_METER().level !== null, resting: rest ? rest.resting === true : null };
      });
    const seen = [await read()];
    const until = Date.now() + 150000;
    let end = seen[0];
    // The page nobody moves (decision (850), point 4): once the probe has chosen, the page is left alone until the
    // meter's count has stood still for STILL_MS with the page saying it rests, or STILL_WITHIN_MS have passed. Only
    // then is it kept moving, so that the count can pass its mark.
    const STILL_MS = 3000;
    const STILL_WITHIN_MS = 30000;
    let chosenAt = null;
    let stood = null;
    let still = null;
    while (Date.now() < until) {
      await cap.page.waitForTimeout(100);
      end = await read();
      if (end.level !== seen[seen.length - 1].level) seen.push(end);
      if (end.chosen && !still) {
        const now = Date.now();
        if (chosenAt === null) chosenAt = now;
        if (!stood || stood.frames !== end.frames) stood = { frames: end.frames, at: now };
        const held = now - stood.at;
        if ((held >= STILL_MS && end.resting === true) || now - chosenAt >= STILL_WITHIN_MS) {
          still = { frames: end.frames, held, after: now - chosenAt, resting: end.resting, ok: held >= STILL_MS && end.resting === true };
          await cap.page.evaluate(() => {
            window.__UICHECK_MOVE = true;
          });
        }
      }
      if (end.frames > last) break;
    }
    const turns = await cap.page.evaluate(() => window.__UICHECK_TURNS());
    const took = await cap.page.evaluate(() => window.__UICHECK_TOOK());
    // The rate as the page's rule reads it: by the middle frame time, frames longer than half a second not counted,
    // the first third of the probe left out (src/scenes/levels.ts).
    const rateOf = (from, to) => {
      const ms = took.slice(from, to + 1).filter((v) => v > 0 && v <= 500).sort((a, b) => a - b);
      if (!ms.length) return null;
      const mid = ms.length >> 1;
      return 1000 / (ms.length % 2 ? ms[mid] : (ms[mid - 1] + ms[mid]) / 2);
    };
    const probe = rateOf(Math.floor(n / 3) + 1, n);
    const long = took.filter((v) => v > 500).length;
    // What the config's rule gives for that rate: the probed level at or above the rate, else the best lighter level
    // that reaches it by the triangles it sheds, else the lightest.
    // The bar is the page's own: a fine pointer's here (row 157, (g)); the page says which it holds.
    const bar = await cap.page.evaluate(() => window.__CTB_METER().bar);
    let due = 'high';
    if (probe !== null && probe < bar) {
      due = order.slice(1).find((l) => probe * (levels.high.maxTriangles / levels[l].maxTriangles) >= bar) ?? order[order.length - 1];
    }
    const first = seen[0];
    const chose = seen.length > 1 ? seen[1] : first;
    const where = `at 1440 by 900 CSS pixels (${await cap.page.evaluate(() => document.getElementById('app')?.dataset.layout ?? 'no interface')} layout, drawn at a pixel ratio of 0.25); nothing is fed and nothing is slowed, the page's loop gets the browser's own frame times`;
    check(
      `${by}: the page's probe chooses the level the config's rule gives for the frame rate measured`,
      probe !== null && first.level === 'high' && chose.level === due && (due === 'high' ? seen.length === 1 : chose.frames > n - 2),
      `${where}; frame rate measured ${probe === null ? 'unknown' : probe.toFixed(1)} a second (the middle frame time of frames ${Math.floor(n / 3) + 1} to ${n}; ${long} of ${took.length - 1} frames took longer than half a second and are not counted by the page); the page steps down under ${bar} (the config's ${levels.stepDownBelowFpsFine} for a fine pointer, ${levels.stepDownBelowFps} for a coarse one); every frame number is the meter's own count; the page began the probe at ${first.level} (picture ${first.width} by ${first.height}) and the probe chose ${chose.level}${seen.length > 1 ? ` at frame ${chose.frames}` : ', with no change'} (the scene's ask of detail ${chose.detail === null ? 'not read' : chose.detail.toFixed(3)}; picture ${chose.width} by ${chose.height}); the rule gives ${due} for that rate`,
    );
    const down = seen.every((r, i) => i === 0 || order.indexOf(r.level) > order.indexOf(seen[i - 1].level));
    check(
      `${by}: on a page nobody moves the meter's count stands still once the probe has chosen (decision (850), point 4)`,
      !!still && still.ok,
      still
        ? `the count stood at frame ${still.frames} for ${(still.held / 1000).toFixed(1)} s and the page said ${still.resting === true ? 'it rested' : still.resting === false ? 'it did not rest' : 'nothing of its rest'}, ${(still.after / 1000).toFixed(1)} s after the probe chose; the bar: ${STILL_MS / 1000} s with no frame counted and the page at rest, within ${STILL_WITHIN_MS / 1000} s of the choice`
        : 'the probe had not chosen when the reading ended',
    );
    check(
      `${by}: after the probe the level only ever moves lighter in the visit, the page kept moving by the arrow keys`,
      down && end.frames > last,
      `${seen.map((r) => `${r.level} at frame ${r.frames}`).join(', ')}; ${end.level} at the end, frame ${end.frames}, the mark ${last}; frame rate after the probe ${(rateOf(n + 2, end.frames) ?? 0).toFixed(1)} a second; the meter counts moving frames only, so from frame ${still ? still.frames : 'none'} on the tool sent the page's own key handler one arrow key's event a frame, left then right (${turns} sent): the view turned a key's step and back, near the first view`,
    );
    check(`${by}: the page of the level check raised no error`, cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check(`${by}: the level check ran to its end`, false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}
// node tools/ui-check.mjs --handoff runs only this: the interface's side of the three hand-offs with the scene.
// Where the page has the call (__CTB.setFree, __CTB.playFilm, __CTB.treeBox) the real one is used and each line says
// so; where it has not, a stand-in of the same shape is put on the page first, and the line says "stand-in".
async function handoffSeen() {
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width: SIZES.phone[0], height: SIZES.phone[1] }, mode: 'live' });
  try {
    const page = cap.page;
    await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
    const real = await page.evaluate(() => {
      const c = window.__CTB;
      const real = { setFree: typeof c.setFree === 'function', playFilm: typeof c.playFilm === 'function' && typeof c.filmPlaying === 'function', treeBox: typeof c.treeBox === 'function' };
      window.__HAND = { free: [], film: [] };
      const setFree = c.setFree?.bind(c);
      c.setFree = (free, at) => {
        window.__HAND.free.push(free);
        return setFree ? setFree(free, at) : free;
      };
      if (!real.playFilm) {
        let run = null;
        c.playFilm = (frame) => {
          window.__HAND.film.push(frame);
          if (frame === null) return (run = null);
          const shots = c.film().shots;
          const i = Math.max(0, shots.findIndex((x, k) => frame >= x.startFrame && frame < (shots[k + 1]?.startFrame ?? Infinity)));
          return (run = { frame, shot: shots[i].code, from: frame, to: (shots[i + 1]?.startFrame ?? c.film().frames) - 1 });
        };
        c.filmPlaying = () => run;
      }
      return real;
    });
    const by = (k) => (real[k] ? 'the real call' : 'a stand-in');

    // 1. The free area as the sheet moves.
    const free = () =>
      page.evaluate(() => {
        const r = document.getElementById('grab').getBoundingClientRect();
        const info = window.__CTB.info();
        return { handle: r.top / innerHeight, handed: window.__HAND.free.slice(), held: info.free ?? null, at: { x: r.left + r.width / 2, y: r.top + r.height / 2 } };
      });
    const f0 = await free();
    await page.mouse.click(f0.at.x, f0.at.y);
    await page.waitForTimeout(1100);
    const f1 = await free();
    await page.mouse.click(f1.at.x, f1.at.y);
    await page.waitForTimeout(1100);
    const f2 = await free();
    const downHanded = f1.handed[f1.handed.length - 1] ?? null;
    const upHanded = f2.handed.length > f1.handed.length ? f2.handed[f2.handed.length - 1] : undefined;
    const got = real.setFree && !f1.handed.length ? f1.held : downHanded;
    const n3 = (v) => (typeof v === 'number' ? v.toFixed(3) : String(v));
    check(
      'the sheet lowered hands the scene a free area whose foot is the handle\'s top, and raised hands back the area at rest',
      !!got && Math.abs(got.bottom - f1.handle) < 0.004 && f1.handle > f0.handle + 0.2 && (real.setFree && !f1.handed.length ? JSON.stringify(f2.held) === JSON.stringify(f0.held) : upHanded === null),
      `by ${by('setFree')}${real.setFree && !f1.handed.length ? ' on the scene' : ''}; at 390 by 844 the handle's top at rest ${n3(f0.handle)} of the window's height, lowered ${n3(f1.handle)}; the area ${real.setFree && !f1.handed.length ? 'the scene holds' : 'handed'} lowered: ${JSON.stringify(got)}; raised: ${real.setFree && !f1.handed.length ? JSON.stringify(f2.held) : String(upHanded)}; before: ${JSON.stringify(f0.held)}`,
    );

    // 2. The name of the look in photo mode, placed by the tree's box.
    await page.click('#hud-tr [data-a="photo"]');
    await page.waitForTimeout(700);
    await page.click('#frames [data-a="frame"][data-v="Tall"]');
    await page.waitForTimeout(3200);
    const name = () =>
      page.evaluate(() => {
        const photo = document.getElementById('photo');
        const rs = ['#cap-b', '#cap-s'].map((id) => {
          const range = document.createRange();
          range.selectNodeContents(document.querySelector(id));
          return range.getBoundingClientRect();
        });
        const g = document.getElementById('guide')?.getBoundingClientRect();
        const n = (v) => Math.round(v * 10) / 10;
        return {
          where: photo.dataset.cap, by: photo.dataset.capBy ?? 'none',
          words: { left: n(Math.min(...rs.map((r) => r.left))), top: n(Math.min(...rs.map((r) => r.top))), right: n(Math.max(...rs.map((r) => r.right))), bottom: n(Math.max(...rs.map((r) => r.bottom))) },
          guide: g ? { left: n(g.left), top: n(g.top), right: n(g.right), bottom: n(g.bottom) } : null,
          box: window.__CTB.treeBox?.() ?? null,
        };
      });
    const own = await name();
    if (process.env.CTB_HAND_PICTURE) await page.screenshot({ path: process.env.CTB_HAND_PICTURE, type: 'jpeg', quality: 88 });
    // A box handed by the page decides: one clear of the foot place keeps the name at the foot, one over it sends it to the head.
    const withBox = async (box) => {
      await page.evaluate((b) => (window.__CTB.treeBox = () => b), box);
      await page.click('#frames [data-a="frame"][data-v="Square"]');
      await page.waitForTimeout(300);
      await page.click('#frames [data-a="frame"][data-v="Tall"]');
      await page.waitForTimeout(700);
      return name();
    };
    const clear = await withBox({ left: 150, top: 100, right: 300, bottom: 600 });
    const over = await withBox({ left: 0, top: 100, right: 390, bottom: 844 });
    const crosses = (a, b) => !!a && !!b && a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
    check(
      'the look\'s name in photo mode is placed by the tree\'s box: at the foot left when it clears the box, at the head when it would not',
      clear.where === 'foot' && clear.by === 'scene' && over.where === 'head' && over.by === 'scene' && (own.where === 'foot' || own.where === 'head') && (!own.box || !crosses(own.words, own.box)),
      `Tall at 390 by 844. By the page as it is (${real.treeBox ? 'the real treeBox' : 'no treeBox on the page, so the interface\'s own estimate'}): the name at the ${own.where}, by ${own.by}, words ${JSON.stringify(own.words)}, guide ${JSON.stringify(own.guide)}${own.box ? `, tree box ${JSON.stringify(own.box)}` : ''}. By a stand-in box clear of the foot place: ${clear.where}, by ${clear.by}, words ${JSON.stringify(clear.words)}. By a stand-in box over it: ${over.where}, by ${over.by}`,
    );
    await page.evaluate((had) => {
      if (!had) delete window.__CTB.treeBox;
    }, real.treeBox);
    await page.click('#btn-back');

    // 3. The review menu's press holds the page on a shot and gives the view back.
    await page.setViewportSize({ width: SIZES.laptop[0], height: SIZES.laptop[1] });
    await page.waitForTimeout(600);
    const viewOf = () => page.evaluate(() => JSON.stringify(window.__CTB.info().view ?? null));
    // The same view: every field equal, the turn inside the tree's own sway (4.1 degrees, as the touch check allows).
    const sameView = (a, b) => {
      const x = JSON.parse(a), y = JSON.parse(b);
      if (!x || !y) return a === b;
      const turn = Math.abs((((y.turn ?? 0) - (x.turn ?? 0) + 540) % 360) - 180);
      return turn <= 4.1 && JSON.stringify({ ...x, turn: 0 }) === JSON.stringify({ ...y, turn: 0 });
    };
    const before = await viewOf();
    await page.keyboard.press('`');
    await page.waitForTimeout(900);
    const menu = () =>
      page.evaluate(() => {
        const m = document.getElementById('menu');
        return {
          buttons: m.querySelectorAll('[data-a="filmShot"]').length, shots: window.__CTB.film().shots.length, on: m.querySelector('li.on')?.dataset.shot ?? null,
          foot: document.getElementById('menu-foot')?.textContent ?? '', end: !!m.querySelector('[data-a="filmEnd"]'), playing: window.__CTB.filmPlaying?.() ?? null, calls: window.__HAND.film.slice(),
          film: window.__CTB.info().filmFrame ?? null,
          // What of the interface is in sight: while the page is held on the film, only the menu's line and the way back.
          inSight: ['#panel', '#hud-tl', '#hud-tr', '#hud-bl', '#hud-br', '#hint', '#menu-head', '#menu-list'].filter((q) => {
            const el = document.querySelector(q);
            const r = el?.getBoundingClientRect();
            return !!el && r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden' && Number(getComputedStyle(el).opacity) > 0.05;
          }),
          back: (() => {
            const b = m.querySelector('[data-a="filmEnd"]');
            if (!b) return null;
            const r = b.getBoundingClientRect();
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top), takes: hit === b || b.contains(hit), inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
          })(),
        };
      });
    const m0 = await menu();
    const third = page.locator('#menu [data-a="filmShot"]').nth(2);
    const start = Number(await third.getAttribute('data-v'));
    const code = await third.evaluate((b) => b.closest('li').dataset.shot);
    await third.click();
    await page.waitForTimeout(700);
    const m1 = await menu();
    if (process.env.CTB_HAND_PICTURE) await page.screenshot({ path: process.env.CTB_HAND_PICTURE.replace(/\.jpg$/, '-menu.jpg'), type: 'jpeg', quality: 88 });
    await page.click('#menu [data-a="filmEnd"]');
    await page.waitForTimeout(700);
    const m2 = await menu();
    const after = await viewOf();
    check(
      'a press on a shot in the review menu holds the page on that shot with the interface stepped back, and "Back to my tree" gives the view and the interface back',
      m0.buttons === m0.shots && m0.shots > 2 && !m0.end && !!m1.playing && m1.playing.shot === code && m1.playing.from === start && m1.end && m1.inSight.length === 0 && !!m1.back && m1.back.takes && m1.back.inside && m1.back.h >= 44 && m2.inSight.includes('#panel') && m2.inSight.includes('#menu-list') && /\d/.test(m1.foot) && m2.playing === null && !m2.end && m2.on === null && sameView(before, after),
      `by ${by('playFilm')}; at 1440 by 900, ${m0.buttons} of ${m0.shots} shots are buttons; pressed the third, ${code} from frame ${start}: playing ${JSON.stringify(m1.playing)}, while it plays the interface in sight is ${m1.inSight.length ? m1.inSight.join(', ') : 'none of panel, top and foot buttons, hint or the menu\'s numbers and list'}, the line says "${m1.foot.trim().slice(0, 90)}" and "Back to my tree" is ${m1.back ? `${m1.back.w} by ${m1.back.h} px at ${m1.back.x}, ${m1.back.y}, ${m1.back.takes ? 'taking the press' : 'covered'}` : 'missing'}; after "Back to my tree": playing ${JSON.stringify(m2.playing)}, in sight again ${m2.inSight.join(', ')}, the menu says "${m2.foot.trim().slice(0, 60)}"; the visitor's view ${sameView(before, after) ? 'reads the same as before the press (the turn inside the tree\'s own sway)' : `differs: ${before.slice(0, 160)} then ${after.slice(0, 160)}`}`,
    );
    if (real.playFilm) {
      // The real call ends a shot by itself: the menu sees it and offers the shots again.
      const lastShot = page.locator('#menu [data-a="filmShot"]');
      const shots = await page.evaluate(() => window.__CTB.film().shots.map((x, k, all) => ({ code: x.code, startFrame: x.startFrame, frames: (all[k + 1]?.startFrame ?? window.__CTB.film().frames) - x.startFrame })));
      const short = shots.reduce((a, b) => (b.frames < a.frames ? b : a));
      await lastShot.nth(shots.indexOf(short)).click();
      const t0 = Date.now();
      let m3 = await menu();
      while (m3.playing && Date.now() - t0 < 40000) {
        await page.waitForTimeout(500);
        m3 = await menu();
      }
      await page.waitForTimeout(700);
      m3 = await menu();
      const ended = await viewOf();
      check(
        'a shot that reaches its last frame ends by itself, the menu offers the shots again and the view is the visitor\'s',
        m3.playing === null && !m3.end && sameView(before, ended),
        `the shortest shot, ${short.code} of ${short.frames} frames, ended ${((Date.now() - t0) / 1000).toFixed(1)} s after the press by the wall clock; the menu says "${m3.foot.trim().slice(0, 60)}"; the view ${sameView(before, ended) ? 'reads the same as before (the turn inside the tree\'s own sway)' : `differs: ${before.slice(0, 160)} then ${ended.slice(0, 160)}`}`,
      );
    }
    await page.keyboard.press('`');
    check('the page of the hand-off check raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('the hand-off check ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}
// node tools/ui-check.mjs --rests runs only this: where two things come to rest. At the desktop's size the hint at the
// foot stands under the trunk (the middle of the scene's box of the tree) and inside the part the panel leaves free;
// with no box from the scene it stands in the middle of that part. On the phone a tile newly chosen in a row that
// scrolls rests in the middle of the window, and a row scrolled by hand keeps its place when the step is drawn again
// for something else. Where the page has no __CTB.treeBox a stand-in box is handed in and the line says so.
async function rests() {
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width: 1920, height: 1080 }, mode: 'live', ratio: 0.25 });
  const page = cap.page;
  try {
    await page.waitForFunction(() => document.getElementById('app')?.dataset.state === 'themes', null, { timeout: 120000 });
    const frames = (n) => page.evaluate((k) => new Promise((done) => { const step = () => (k-- > 0 ? requestAnimationFrame(step) : done(null)); step(); }), n);
    const hint = () =>
      page.evaluate(() => {
        const h = document.getElementById('hint').getBoundingClientRect();
        const p = document.getElementById('panel').getBoundingClientRect();
        return { middle: h.left + h.width / 2, left: h.left, right: h.right, width: h.width, panel: p.right, free: (p.right + innerWidth) / 2, rem: parseFloat(getComputedStyle(document.documentElement).fontSize) };
      });
    const real = await page.evaluate(() => typeof window.__CTB.treeBox === 'function');
    // The page's own call is kept aside and put back at the end.
    const give = (box) =>
      page.evaluate((b) => {
        if (!('__UICHECK_BOX' in window)) window.__UICHECK_BOX = window.__CTB.treeBox;
        if (b === 'own') {
          if (window.__UICHECK_BOX) window.__CTB.treeBox = window.__UICHECK_BOX;
          else delete window.__CTB.treeBox;
        } else window.__CTB.treeBox = () => b;
      }, box);
    const own = real ? await page.evaluate(() => window.__CTB.treeBox()) : null;
    await frames(3);
    const asIs = await hint();
    // A box right of the middle of the free part, as the approved desktop pictures have the tree, then one under the panel.
    const right = { left: 1188, top: 60, right: 1488, bottom: 1000 };
    await give(right);
    await frames(3);
    const under = await hint();
    await give({ left: 100, top: 60, right: 400, bottom: 1000 });
    await frames(3);
    const kept = await hint();
    await give(null);
    await frames(3);
    const none = await hint();
    await give('own');
    await frames(3);
    // Where the rule puts the hint for a box's middle: there, or as near as leaves it whole in the free part.
    const due = (mid, h) => Math.max(h.panel + h.width / 2 + h.rem, Math.min(1920 - h.width / 2 - h.rem, mid));
    const n1 = (v) => v.toFixed(1);
    check(
      'the hint at the foot stands under the trunk where the scene gives a box of the tree, and in the middle of the free part where it gives none',
      Math.abs(under.middle - 1338) <= 1 && Math.abs(none.middle - none.free) <= 14 && (own ? Math.abs(asIs.middle - due((own.left + own.right) / 2, asIs)) <= 14 : Math.abs(asIs.middle - none.middle) <= 1),
      `at 1920 by 1080; the page as it is (${real ? `its own treeBox, middle x ${own ? n1((own.left + own.right) / 2) : 'null'}` : 'no treeBox on the page'}): the hint's middle at x ${n1(asIs.middle)}; by a stand-in box from x ${right.left} to ${right.right}: the hint's middle at ${n1(under.middle)} (the box's middle is 1338, where the approved desktop pictures have the trunk and the hint); with no box: ${n1(none.middle)}, the panel ends at ${n1(none.panel)} and the middle of the free part is ${n1(none.free)}`,
    );
    check(
      'a box of the tree under the panel leaves the hint whole inside the free part',
      kept.left >= kept.panel && kept.right <= 1920,
      `by a stand-in box from x 100 to 400: the hint from x ${n1(kept.left)} to ${n1(kept.right)}, the panel ends at ${n1(kept.panel)}`,
    );

    await page.setViewportSize({ width: SIZES.phone[0], height: SIZES.phone[1] });
    await page.waitForFunction(() => document.getElementById('app')?.dataset.layout === 'sheet', null, { timeout: 20000 });
    await page.click('#rail [data-a="step"][data-v="Room"]');
    await page.waitForTimeout(600);
    const row = () =>
      page.evaluate(() => {
        const r = [...document.querySelectorAll('#content .tiles')].find((t) => t.scrollWidth > t.clientWidth + 20);
        if (!r) return null;
        const tiles = [...r.querySelectorAll('.tile')];
        const on = tiles.findIndex((t) => t.classList.contains('on'));
        const b = on < 0 ? null : tiles[on].getBoundingClientRect();
        return { left: r.scrollLeft, most: r.scrollWidth - r.clientWidth, count: tiles.length, first: [...document.querySelectorAll('#content .tiles .tile')].indexOf(tiles[0]), on, name: on < 0 ? '' : (tiles[on].dataset.v ?? ''), middle: b ? b.left + b.width / 2 : null, width: b ? b.width : null };
      });
    const before = await row();
    // A tile that is neither the first nor the last of its row, and not the chosen one: its rest is not held by an end of the row.
    const pick = before && before.count > 2 ? [...Array(before.count - 2).keys()].map((i) => i + 1).find((i) => i !== before.on) : undefined;
    if (!before || pick === undefined) {
      check('on the phone a tile newly chosen in a row that scrolls rests in the middle of the window', false, `no row of three tiles or more that scrolls was found on the Room step (${JSON.stringify(before)})`);
    } else {
      // The press scrolls the tile whole into sight first, as a finger would have to, and then presses it.
      await page.locator('#content .tiles .tile').nth(before.first + pick).click();
      await page.waitForTimeout(600);
      const after = await row();
      check(
        'on the phone a tile newly chosen in a row that scrolls rests in the middle of the window',
        after.on === pick && Math.abs(after.middle - SIZES.phone[0] / 2) <= 1,
        `Room at ${SIZES.phone.join(' by ')}: tile ${pick + 1} of ${before.count} pressed ("${after.name}", ${n1(after.width)} px wide); before the press the row stood at ${n1(before.left)} of ${n1(before.most)} px with tile ${before.on + 1} chosen; after it at ${n1(after.left)}, the chosen tile's middle at x ${n1(after.middle)}, the window's middle is ${SIZES.phone[0] / 2}`,
      );
      // The row is moved by hand, then something else on the step is pressed: the row keeps its place.
      const moved = await page.evaluate(() => {
        const r = [...document.querySelectorAll('#content .tiles')].find((t) => t.scrollWidth > t.clientWidth + 20);
        r.scrollLeft = Math.max(0, r.scrollLeft - 60);
        return r.scrollLeft;
      });
      const sw = page.locator('#content [role="switch"]').first();
      const was = await sw.getAttribute('aria-checked');
      await sw.click();
      await page.waitForTimeout(500);
      const then = await row();
      const now = await page.locator('#content [role="switch"]').first().getAttribute('aria-checked');
      check(
        'a row moved by hand keeps its place when the step is drawn again for another press',
        now !== was && Math.abs(then.left - moved) <= 1 && then.on === pick,
        `the row moved to ${n1(moved)} px; the first switch of the step pressed (${was} then ${now}); the row then at ${n1(then.left)} px, tile ${then.on + 1} still chosen`,
      );
    }
    check('the page of the rest check raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('the rest check ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}
function finish() {
  for (const r of results) console.log(`${r.told ? 'told   ' : r.ok ? 'ok     ' : 'FAILED '} ${r.name}${r.detail ? `: ${r.detail}` : ''}`);
  const judged = results.filter((r) => !r.told);
  const failed = judged.filter((r) => !r.ok).length;
  console.log(`uicheck: ${judged.length - failed} of ${judged.length} checks hold`);
  process.exit(failed ? 1 : 0);
}
// node tools/ui-check.mjs --states runs only this: the states of the controls as the browser draws them, at the desktop
// size on the Ornaments step. For one control of each kind in sight the drawing is read at rest, with the pointer over
// it and with the button held down on it: the pointer and the press must each change what is drawn, the press must
// move no box (but the foot's button, which the approved page moves by 1 px), and with the pointer gone the control
// must be drawn as at rest again. A disabled button changes for neither. tests/ui-states.test.ts holds the rules as
// written; this holds them as drawn. Two pictures go to out/work/ui/states/.
async function states() {
  const KINDS = [
    ['a step of the rail', '#rail button[data-a="step"]:not(.on)'],
    ['a chip', '#panel .chip:not(.on)'],
    ['a tile', '#panel .tile:not(.on)'],
    ['a finish', '#panel .fin button:not(.on)'],
    ['a colour', '#panel .sw button:not(.on)'],
    ['a segment', '#panel .seg button:not(.on)'],
    ['a button of the foot', '#panel .btn.sec'],
    ['a round button', '#hud-tr button.ib[data-a="photo"]'],
    ['the lights out pill', '#hud-tr button.pill'],
  ];
  const [width, height] = SIZES.desktop;
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
  try {
    const page = cap.page;
    await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
    await page.click('#rail [data-a="step"][data-v="Ornaments"]');
    await page.mouse.move(width / 2, 2);
    await page.waitForTimeout(400);
    // The easing is switched off for the reading: on a machine that draws by software an easing the browser hands to
    // its compositor starts seconds late, and the reading would be of the state before. What is read is the rule.
    await page.addStyleTag({ content: '*,*::before,*::after{transition:none !important}' });
    // What is drawn is read in the page. A change of state eases in over some frames, and on a slow machine a frame
    // is long: a reading waits until the control is in the state asked for and what is drawn has stood still for two
    // frames, not for a set time.
    await page.evaluate(() => {
      const drawn = (node, pseudo) => {
        const c = getComputedStyle(node, pseudo);
        return [c.color, c.backgroundColor, c.borderTopColor, c.boxShadow, c.filter, c.opacity].join(' | ');
      };
      const find = (q) => [...document.querySelectorAll(q)].find((e) => e.getClientRects().length && !e.disabled) ?? document.querySelector(q);
      const all = (el) => {
        const inner = el.querySelector('.ph, .switch');
        return [drawn(el), drawn(el, '::after'), inner ? drawn(inner) : '', inner ? drawn(inner, '::after') : ''].join(' || ');
      };
      const frame = () => new Promise((done) => requestAnimationFrame(() => done()));
      window.__states = async (q, state) => {
        const el = find(q);
        if (!el) return null;
        const from = performance.now();
        const is = () => !state || (state.startsWith('!') ? !el.matches(state.slice(1)) : el.matches(state));
        while (!is() && performance.now() - from < 6000) await frame();
        const since = performance.now();
        let last = all(el);
        let same = 0;
        while ((same < 2 || performance.now() - since < 260) && performance.now() - since < 6000) {
          await frame();
          const now = all(el);
          same = now === last ? same + 1 : 0;
          last = now;
        }
        const b = el.getBoundingClientRect();
        return { drawn: last, is: is(), ms: Math.round(performance.now() - from), box: [b.left, b.top, b.width, b.height].map((n) => Math.round(n * 100) / 100), at: [b.left + b.width / 2, b.top + b.height / 2] };
      };
    });
    const read = (sel, state = '') => page.evaluate(([q, st]) => window.__states(q, st), [sel, state]);
    const dir = 'out/work/ui/states';
    mkdirSync(dir, { recursive: true });
    const panel = await page.evaluate(() => {
      const b = document.getElementById('panel').getBoundingClientRect();
      return { x: b.left, y: b.top, width: b.width, height: b.height };
    });
    for (const [name, sel] of KINDS) {
      const rest = await read(sel);
      if (!rest) {
        check(`drawn states, ${name}: one is in sight on Ornaments at the desktop size`, false, sel);
        continue;
      }
      await page.mouse.move(rest.at[0], rest.at[1]);
      const hover = await read(sel, ':hover');
      if (name === 'a colour') await page.screenshot({ path: `${dir}/hover.jpg`, type: 'jpeg', quality: 92, clip: panel });
      await page.mouse.down();
      const pressed = await read(sel, ':active');
      if (name === 'a tile') await page.screenshot({ path: `${dir}/pressed.jpg`, type: 'jpeg', quality: 92, clip: panel });
      // The button comes up off the control, so nothing is chosen and the page stays as it was.
      await page.mouse.move(width / 2, 2);
      await page.mouse.up();
      const after = await read(sel, '!:hover');
      check(`drawn states, ${name}: the page took the pointer and the press`, hover.is && pressed.is && after.is, `over it after ${hover.ms} ms, pressed after ${pressed.ms} ms, left after ${after.ms} ms`);
      const moves = name === 'a button of the foot';
      const still = rest.box.every((n, i) => Math.abs(n - pressed.box[i]) < 0.05);
      check(`drawn states, ${name}: the pointer over it changes what is drawn`, hover.drawn !== rest.drawn, hover.drawn === rest.drawn ? rest.drawn.slice(0, 120) : '');
      check(`drawn states, ${name}: the press changes what is drawn`, pressed.drawn !== rest.drawn && (pressed.drawn !== hover.drawn || !still), pressed.drawn === rest.drawn ? rest.drawn.slice(0, 120) : '');
      check(`drawn states, ${name}: the press moves no box${moves ? ' but its own by 1 px, as on the approved page' : ''}`, moves ? Math.abs(pressed.box[1] - rest.box[1]) <= 1.05 && pressed.box[2] === rest.box[2] : still, `${rest.box.join(', ')} at rest, ${pressed.box.join(', ')} pressed`);
      check(`drawn states, ${name}: with the pointer gone it is drawn as at rest`, after.drawn === rest.drawn && rest.box.every((n, i) => Math.abs(n - after.box[i]) < 0.05), after.drawn === rest.drawn ? '' : `${after.drawn.slice(0, 100)} against ${rest.drawn.slice(0, 100)}`);
    }
    // Redo has nothing to do on a page just opened: it is disabled, and neither the pointer nor a press lights it.
    const off = '#hud-tr button.ib[data-a="redo"]';
    const isOff = await page.evaluate((q) => document.querySelector(q)?.disabled === true, off);
    const rest = await read(off);
    await page.mouse.move(rest.at[0], rest.at[1]);
    const hover = await read(off, ':hover');
    await page.mouse.down();
    const pressed = await read(off);
    await page.mouse.move(width / 2, 2);
    await page.mouse.up();
    check('drawn states, a disabled button: Redo is disabled on a page just opened, and the pointer and the press change nothing', isOff && hover.drawn === rest.drawn && pressed.drawn === rest.drawn, `${isOff ? 'disabled' : 'not disabled'}; ${rest.drawn.slice(0, 80)}`);
    check('the page of the states check raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('the states check ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}
if (process.argv.includes('--states')) {
  await states();
  finish();
}

// kit/09-QA-GAUNTLET.md, The product, lines 10 and 11, each as its own line so none runs long:
//   node tools/ui-check.mjs --link     the share link opens the same design in a fresh browser, and a reload brings a
//                                      changed design back
//   node tools/ui-check.mjs --broken   a broken share code opens a design, not an error; and the full screen button
//   node tools/ui-check.mjs --press 1  every tile, chip, segment and switch of the first four steps pressed once
//   node tools/ui-check.mjs --press 2  the same on the last four steps
const loaderGone = (page, timeout = 120000) => page.waitForFunction(() => !document.getElementById('loader'), null, { timeout });
const titleLine = (page) => page.evaluate(() => document.getElementById('meta')?.textContent ?? '');
const hashOf = (link) => (link.includes('#') ? link.slice(link.indexOf('#')) : '');
/**
 * The link the page gives for its design: photo mode, the link button, then what the page hands to the clipboard or
 * shows in its notice. Both are recorded in the page as they happen, so a notice that stands for 3.2 s is not missed
 * when a frame of this machine takes longer than that.
 */
async function sharedLink(page) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => undefined);
  await page.evaluate(() => {
    window.__link = { given: '', notice: '' };
    const c = navigator.clipboard;
    if (c && !window.__linkWrite) {
      window.__linkWrite = c.writeText.bind(c);
      c.writeText = (text) => {
        window.__link.given = text;
        return window.__linkWrite(text);
      };
    }
    if (!window.__linkEye) {
      const toast = document.getElementById('toast');
      window.__linkEye = new MutationObserver(() => {
        if (toast.classList.contains('show')) window.__link.notice = toast.querySelector('input')?.value || toast.textContent || '';
      });
      window.__linkEye.observe(toast, { attributes: true, childList: true, subtree: true });
    }
  });
  await page.click('#hud-tr [data-a="photo"]');
  await page.click('#photo [data-a="share"]');
  await page.waitForFunction(() => window.__link.notice !== '', null, { timeout: 60000 });
  const got = await page.evaluate(() => window.__link);
  await page.click('#btn-back');
  return got.notice.includes('#d=') ? got.notice : got.given;
}
async function reopen(page, address) {
  const from = Date.now();
  await page.goto('about:blank');
  await page.goto(address, { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => !!window.__CTB, null, { timeout: 120000 });
  await page.evaluate(() => window.__CTB.ready);
  await loaderGone(page);
  return Date.now() - from;
}

const savedCode = (page) => page.evaluate(() => localStorage.getItem('christmas-tree-builder.design'));
const pressOther = async (page, step, action, nth = 0) => {
  await page.click(`#rail [data-a="step"][data-v="${step}"]`);
  await page.locator(`#content [data-a="${action}"][aria-pressed="false"]`).nth(nth).click();
};
// --link: a design made in one browser opens the same in a fresh one, which keeps no saved copy of it (two loads).
async function linkSeen() {
  const [width, height] = SIZES.laptop;
  let link = '';
  let line = '';
  const one = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
  try {
    const page = one.page;
    await loaderGone(page);
    const first = await titleLine(page);
    // A design that is not the one a visit opens on: another look, then another room.
    await page.locator('#content [data-a="theme"][aria-pressed="false"]').nth(1).click();
    await pressOther(page, 'Room', 'room');
    line = await titleLine(page);
    link = await sharedLink(page);
    check('share link: the first browser holds a design that is not the first one', line !== '' && line !== first, `${first} at first, ${line} after two presses`);
    check('share link: the link button gives an address that carries a design', /#d=.{8,}/.test(link), `${hashOf(link).length} letters after the address`);
    check('share link: the link carries the code of the design on the screen, which is the one saved', hashOf(link) === `#d=${await savedCode(page)}`, `${hashOf(link).slice(0, 20)} against the saved ${String(await savedCode(page)).slice(0, 17)}`);
    check('share link: the first page raised no error', one.errors.length === 0, one.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('share link: the first browser ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await one.close();
  }
  if (!hashOf(link)) return;
  const two = await openCapture({ query: `scene=blockout${hashOf(link)}`, viewport: { width, height }, mode: 'live' });
  try {
    const page = two.page;
    await loaderGone(page);
    const kept = await savedCode(page);
    const line2 = await titleLine(page);
    const link2 = await sharedLink(page);
    check('share link: opened in a fresh browser it shows the same design', hashOf(link2) === hashOf(link) && line2 === line, `${line2}; ${hashOf(link2) === hashOf(link) ? 'the same code' : `code ${hashOf(link2).slice(0, 24)} against ${hashOf(link).slice(0, 24)}`}`);
    check('share link: opening a link writes no saved copy in a browser that held none', kept === null && (await savedCode(page)) === null && page.url().includes('#d='), `saved: ${kept === null ? 'none' : String(kept).slice(0, 16)}; the address keeps its code: ${page.url().includes('#d=')}`);
    check('share link: the second page raised no error', two.errors.length === 0, two.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('share link: the fresh browser ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await two.close();
  }
}
// --link own: a visitor who has a tree of their own opens a link (three loads in one browser). The link's design is
// shown and the saved tree is untouched; at the first change the code leaves the address with no new entry in the
// history and the changed design is saved; a reload then gives the changed design; the link button gives its code.
async function linkOwnSeen() {
  const [width, height] = SIZES.laptop;
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
  try {
    const page = cap.page;
    await loaderGone(page);
    await page.locator('#content [data-a="theme"][aria-pressed="false"]').nth(1).click();
    const lineA = await titleLine(page);
    const linkA = await sharedLink(page);
    // The visitor's own tree is another one: a room changed after the link was taken.
    await pressOther(page, 'Room', 'room');
    const own = await savedCode(page);
    check('link over a saved tree: the visitor holds a saved tree that is not the one in the link', !!own && hashOf(linkA) !== `#d=${own}` && /#d=.{8,}/.test(linkA), `the link ${hashOf(linkA).slice(3, 19)}, saved ${String(own).slice(0, 16)}`);
    const address = page.url().split('#')[0] + hashOf(linkA);
    const ms1 = await reopen(page, address);
    const shown = await titleLine(page);
    const savedAfterOpen = await savedCode(page);
    check('link over a saved tree: the link\'s design is shown and the saved tree is untouched', shown === lineA && savedAfterOpen === own && page.url().includes(hashOf(linkA)), `${shown}; saved ${savedAfterOpen === own ? 'as it was' : 'CHANGED'}; opened in ${ms1} ms`);
    const linkShown = await sharedLink(page);
    check('link over a saved tree: the link button gives the code of the design on the screen, not the saved one', hashOf(linkShown) === hashOf(linkA) && (await savedCode(page)) === own, hashOf(linkShown).slice(0, 20));
    const entries = await page.evaluate(() => history.length);
    await pressOther(page, 'Themes', 'theme');
    const lineC = await titleLine(page);
    const after = await page.evaluate(() => ({ url: location.href, entries: history.length, saved: localStorage.getItem('christmas-tree-builder.design') }));
    check('link over a saved tree: the first change drops the code from the address and adds no entry to the history', !after.url.includes('#d=') && after.url.split('#')[0] === address.split('#')[0] && after.entries === entries, `${after.url.slice(after.url.indexOf('?'))}; entries ${entries} before, ${after.entries} after`);
    const linkC = await sharedLink(page);
    check('link over a saved tree: the changed design is saved and is the one the link button gives', !!after.saved && after.saved !== own && hashOf(linkC) === `#d=${after.saved}` && hashOf(linkC) !== hashOf(linkA), `saved ${String(after.saved).slice(0, 16)}, the link ${hashOf(linkC).slice(3, 19)}`);
    const ms2 = await reopen(page, page.url());
    const lineR = await titleLine(page);
    const savedR = await savedCode(page);
    check('reload: a tree that came by a link and was changed comes back changed', lineR === lineC && savedR === after.saved && !page.url().includes('#d='), `${lineC} before the reload, ${lineR} after; opened anew in ${ms2} ms`);
    check('link over a saved tree: the page raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('link over a saved tree: the walk ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}
if (process.argv.includes('--link')) {
  if (process.argv[process.argv.indexOf('--link') + 1] === 'own') await linkOwnSeen();
  else await linkSeen();
  finish();
}

async function brokenSeen() {
  // The full screen button stands in the wide layout only (the desktop size); a laptop's bar has no room for it.
  const [width, height] = SIZES.desktop;
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
  try {
    const page = cap.page;
    await loaderGone(page);
    // The full screen button: one press fills the screen and the button says so, a second gives the window back.
    const full = '#hud-tr [data-a="full"]';
    const fullNow = () => page.evaluate((q) => [document.fullscreenElement !== null, document.querySelector(q)?.getAttribute('aria-pressed') ?? ''].join(' '), full);
    const before = await fullNow();
    const shown = await page.evaluate((q) => {
      const b = document.querySelector(q)?.getBoundingClientRect();
      return !!b && b.width > 0 && b.height > 0;
    }, full);
    check('full screen: the button is shown at the desktop size', shown, `${width} by ${height}, layout ${await page.evaluate(() => document.getElementById('app').dataset.layout)}`);
    if (!shown) throw new Error('the full screen button is not on the page at this size');
    // The button takes its state from the browser's own notice of the change, which comes a frame after the change.
    await page.click(full);
    await page.waitForFunction((q) => document.fullscreenElement !== null && document.querySelector(q)?.getAttribute('aria-pressed') === 'true', full, { timeout: 15000 }).catch(() => undefined);
    const during = await fullNow();
    const inside = await page.evaluate(() => {
      const b = document.getElementById('panel').getBoundingClientRect();
      return b.left >= 0 && b.top >= 0 && b.right <= innerWidth + 0.5 && b.bottom <= innerHeight + 0.5;
    });
    await page.click(full);
    await page.waitForFunction((q) => document.fullscreenElement === null && document.querySelector(q)?.getAttribute('aria-pressed') === 'false', full, { timeout: 15000 }).catch(() => undefined);
    const after = await fullNow();
    check('full screen: one press fills the screen, the button says so and the panel stays inside; a second press gives the window back', before === 'false false' && during === 'true true' && inside && after === 'false false', `${before} before, ${during} in full screen, ${after} after; panel inside ${inside}`);

    const whole = hashOf(await sharedLink(page)).slice(3);
    const address = page.url().split('#')[0];
    const fresh = () => page.evaluate(() => localStorage.clear());
    // A code that is no code at all: the page opens on the tree a first visit opens on.
    await fresh();
    const ms1 = await reopen(page, `${address}#d=%%%not-a-code%%%`);
    await fresh();
    const none = hashOf(await sharedLink(page)).slice(3);
    check('broken share code: letters that are no code open the first tree, not an error', none === whole && cap.errors.length === 0, `${none === whole ? 'the same code as a first visit' : 'another design'}; opened in ${ms1} ms; ${cap.errors.length} errors`);
    // A code cut short among its ornaments: the page opens on what the code still holds, as the app's own reader gives it.
    const cut = whole.slice(0, Math.floor(whole.length * 0.6));
    const expected = await withModules(async (load) => {
      const { decodeDesign, encodeDesign } = await load('/src/app/design.ts');
      const { hangLookup } = await load('/src/scenes/trees.ts');
      const config = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
      const read = decodeDesign(cut, config.catalogue, config.defaults, hangLookup(config.seed));
      const all = decodeDesign(whole, config.catalogue, config.defaults, hangLookup(config.seed));
      return read ? { code: encodeDesign(read, config.catalogue), ornaments: read.ornaments.length, of: all ? all.ornaments.length : -1 } : null;
    });
    await fresh();
    const ms2 = await reopen(page, `${address}#d=${cut}`);
    const got = hashOf(await sharedLink(page)).slice(3);
    check('broken share code: a code cut short opens the tree it still holds, not an error', expected !== null && got === expected.code && cap.errors.length === 0, expected ? `${expected.ornaments} of ${expected.of} ornaments kept; ${got === expected.code ? 'the page holds the design the reader gives' : 'the page holds another design'}; opened in ${ms2} ms; ${cap.errors.length} errors` : 'the reader gave nothing for the cut code');
    check('the page of the broken code check raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('the broken code check ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}
if (process.argv.includes('--broken')) {
  await brokenSeen();
  finish();
}

async function pressSeen(half) {
  const [width, height] = SIZES.laptop;
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
  try {
    const page = cap.page;
    await loaderGone(page);
    const steps = await page.evaluate(() => [...document.querySelectorAll('#rail [data-a="step"]')].map((b) => b.dataset.v));
    const mine = half === '2' ? steps.slice(4) : half === '1' ? steps.slice(0, 4) : steps;
    for (const step of mine) {
      await page.evaluate((v) => document.querySelector(`#rail [data-a="step"][data-v="${v}"]`).click(), step);
      // Pressed by the page's own click, one after another, each control once, those a press brings up too. Not pressed:
      // the foot's buttons, which leave the step, and Start over, which asks first.
      const walk = await page.evaluate(async () => {
        const frame = () => new Promise((done) => requestAnimationFrame(() => done()));
        const skip = ['next', 'step', 'over', 'startOver', 'askYes', 'askNo', 'photo'];
        const key = (e) => `${e.dataset.a}=${e.dataset.v ?? ''}`;
        const all = () => [...document.querySelectorAll('#content button[data-a]')].filter((e) => !e.disabled && !skip.includes(e.dataset.a) && !e.closest('.acts'));
        const done = new Set();
        const bad = [];
        for (let n = 0; n < 400; n += 1) {
          const el = all().find((e) => !done.has(key(e)));
          if (!el) break;
          const k = key(el);
          done.add(k);
          const chosen = el.hasAttribute('aria-pressed') ? 'aria-pressed' : el.hasAttribute('aria-checked') ? 'aria-checked' : null;
          const was = chosen ? el.getAttribute(chosen) : null;
          el.click();
          await frame();
          const now = all().find((e) => key(e) === k);
          if (!chosen) continue;
          if (!now) bad.push(`${k}: gone after its own press`);
          else if (chosen === 'aria-checked' ? now.getAttribute(chosen) === was : was === 'false' && now.getAttribute(chosen) !== 'true') bad.push(`${k}: ${was} before, ${now.getAttribute(chosen)} after`);
        }
        return { pressed: done.size, bad, left: document.getElementById('content').children.length };
      });
      check(`every control of ${step} pressed once: each choice is the chosen one after its press, each switch turns`, walk.bad.length === 0 && walk.pressed > 0 && walk.left > 0, `${walk.pressed} pressed${walk.bad.length ? `; ${walk.bad.slice(0, 6).join('; ')}` : ''}`);
    }
    check('the page of the press walk raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('the press walk ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}
// node tools/ui-check.mjs --keys runs only this: an ornament hung, selected, moved and removed by keys alone
// (kit/09-QA-GAUNTLET.md, The product, line 12; the keys ruled Dec 12). The tree takes the focus; the arrows step the
// marker; Enter hangs; Enter on the hung one selects it; its Move button sends the focus back to the tree, the arrows
// carry it, Enter drops it; Delete removes it; Escape leaves the tree. Each step is read from the page: where the
// marker is, how many ornaments hang, what the polite live region says, where the focus is.
async function keysSeen(size = 'laptop') {
  const [width, height] = SIZES[size];
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
  try {
    const page = cap.page;
    await loaderGone(page);
    await page.click('#rail [data-a="step"][data-v="Ornaments"]');
    const now = () =>
      page.evaluate(() => {
        const c = document.getElementById('cursor');
        const b = c && !c.hidden ? c.getBoundingClientRect() : null;
        const f = document.activeElement;
        return {
          x: b ? Math.round(b.left + b.width / 2) : null,
          y: b ? Math.round(b.top + b.height / 2) : null,
          at: b ? Number(c.dataset.at) : null,
          ring: (() => {
            const m = document.getElementById('marker');
            const r = m && !m.hidden ? m.querySelector('.ring')?.getBoundingClientRect() : null;
            return r ? { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) } : null;
          })(),
          said: document.getElementById('say')?.textContent ?? '',
          count: parseInt(document.querySelector('#content .sec-h .sec-r')?.textContent ?? '', 10),
          focus: f ? `${f.tagName.toLowerCase()}${f.getAttribute('aria-label') ? ` "${f.getAttribute('aria-label').slice(0, 24)}"` : ''}` : '',
          selected: !document.getElementById('marker').hidden,
          live: document.getElementById('say')?.getAttribute('aria-live') ?? '',
          // The hint: its words, whether it is the keys', and whether it is drawn clear of the panel and the bars.
          hint: document.getElementById('hint-t')?.textContent ?? '',
          hintKeys: document.getElementById('hint')?.hasAttribute('data-keys') ?? false,
          hintSeen: (() => {
            const h = document.getElementById('hint');
            if (!h || getComputedStyle(h).display === 'none') return 'not drawn';
            const r = h.getBoundingClientRect();
            if (r.width < 8 || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) return `outside the window (${Math.round(r.left)} to ${Math.round(r.right)})`;
            const hit = [...document.querySelectorAll('#panel, .hud .pill')].find((e) => {
              const q = e.getBoundingClientRect();
              return q.width > 0 && r.right > q.left && r.left < q.right && r.bottom > q.top && r.top < q.bottom;
            });
            if (!hit) return `clear, ${Math.round(r.left)} to ${Math.round(r.right)} of ${innerWidth}`;
            const q = hit.getBoundingClientRect();
            return `over ${hit.id || hit.className}: the hint ${Math.round(r.left)} to ${Math.round(r.right)} across and ${Math.round(r.top)} to ${Math.round(r.bottom)} down, it ${Math.round(q.left)} to ${Math.round(q.right)} across and ${Math.round(q.top)} to ${Math.round(q.bottom)} down, of ${innerWidth} by ${innerHeight}`;
          })(),
        };
      });
    const press = async (key) => {
      await page.keyboard.press(key);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
      return now();
    };
    await page.evaluate(() => document.querySelector('canvas').focus());
    const start = await now();
    check('keys: the tree is one stop in the tab order with a name, and what is said goes to a polite live region', start.focus.startsWith('canvas "') && start.live === 'polite' && (await page.evaluate(() => document.querySelector('canvas').tabIndex === 0)), start.focus);
    const stop = await page.evaluate(() => {
      const c = document.querySelector('canvas');
      const d = document.getElementById(c.getAttribute('aria-describedby') ?? '');
      return { role: c.getAttribute('role'), name: c.getAttribute('aria-label'), words: d ? d.textContent : '', said: document.getElementById('say').textContent, seen: d ? getComputedStyle(d).display !== 'none' : false };
    });
    check('keys: the tree says what its keys do once, as its description at the focus, and the description itself is not drawn (the hint draws the keys in short)', stop.role === 'application' && /arrow keys/.test(stop.words) && /Shift/.test(stop.words) && !/arrow/.test(stop.name) && stop.said === '' && !stop.seen, `"${stop.name}", ${stop.role}: ${stop.words.slice(0, 60)}`);
    const a = await press('ArrowRight');
    check('keys: the first arrow puts a marker on the tree and says where it is', a.x !== null && a.said.length > 0, `at ${a.x}, ${a.y}: ${a.said}`);
    // Phase 4, item c: a seen hint for the keys. With a key pressed on the picture the hint is the keys'.
    const HINT = { hang: 'Arrow keys choose, Enter hangs', carry: 'Arrow keys carry it, Enter drops it', pointer: 'Click a branch to hang' };
    check('keys: after the first key on the picture the hint is the keys\', drawn clear of the panel and the bars', a.hintKeys && a.hint === HINT.hang && a.hintSeen.startsWith('clear'), `before any key "${start.hint}", ${start.hintSeen}; after the first arrow "${a.hint}", ${a.hintSeen}`);
    // The keyboard is never held on the tree. First of three states: the marker on a hang point.
    const out1 = await press('Tab');
    const in1 = await press('Shift+Tab');
    // The marker rides its hang point, and the tree under it sways when the page is left alone (src/app/easing.ts: 2
    // degrees to each side, once round in 24 s; a key stills it over half a second). A read just after a key may fall
    // while the sway goes out, so two reads of one hang point can differ by the sway's reach on the screen: MEASURED 6.9
    // px across at laptop size on the 40th batch's copy, none down. "Comes back to it" is the hang point's; the pixels
    // are told beside and held within that reach.
    const SWAY_PX = 8;
    check('keys: when Tab leaves the picture the hint is the pointer\'s again, and when Shift with Tab comes back it is the keys\' before any arrow is pressed', !out1.hintKeys && out1.hint === HINT.pointer && in1.hintKeys && in1.hint === HINT.hang, `away "${out1.hint}"; back "${in1.hint}"`);
    check('keys: with the marker on, Tab leaves the picture and the marker goes; Shift with Tab comes back to it', !out1.focus.startsWith('canvas') && out1.x === null && in1.focus.startsWith('canvas') && in1.at !== null && in1.at === a.at && Math.abs(in1.x - a.x) <= SWAY_PX && Math.abs(in1.y - a.y) <= SWAY_PX, `Tab went to ${out1.focus}; back on ${in1.focus} with the marker on hang point ${in1.at} (before: ${a.at}) at ${in1.x}, ${in1.y} (before: ${a.x}, ${a.y}; within ${SWAY_PX} px, the sway's reach)`);
    const b = await press('ArrowRight');
    check('keys: Right steps the marker to the right at about the same height', b.x !== null && a.x !== null && b.x > a.x && Math.abs(b.y - a.y) <= height * 0.06, `${a.x}, ${a.y} to ${b.x}, ${b.y}: ${b.said}`);
    const c = await press('ArrowUp');
    check('keys: Up steps the marker up', c.y !== null && c.y < b.y, `${b.x}, ${b.y} to ${c.x}, ${c.y}: ${c.said}`);
    // To an empty hang point, if the marker is on an ornament: up to twelve steps on.
    let at = c;
    for (let n = 0; n < 12 && !/Empty/.test(at.said); n += 1) at = await press(n % 2 ? 'ArrowUp' : 'ArrowLeft');
    const hung = await press('Enter');
    check('keys: Enter on an empty hang point hangs the chosen ornament there and says so', /Empty/.test(at.said) && hung.count === at.count + 1 && (hung.at === at.at ? /hung\.$/ : /hung on the nearest branch with room/).test(hung.said), `${at.count} on the tree, then ${hung.count}: ${hung.said} The marker stood on hang point ${at.at} at ${at.x}, ${at.y} and stands on ${hung.at} at ${hung.x}, ${hung.y}`);
    const sel = await press('Enter');
    // One picture: the marker on the hung ornament with its tag open.
    mkdirSync('out/work/ui/keys', { recursive: true });
    await page.waitForTimeout(600);
    await page.screenshot({ path: 'out/work/ui/keys/marker.jpg', type: 'jpeg', quality: 90 });
    const on = (p) => !!p.ring && p.x !== null && Math.abs(p.ring.x - p.x) <= 3 && Math.abs(p.ring.y - p.y) <= 3;
    check('keys: Enter on the hung ornament selects it, and the marker stands on the ornament', sel.selected && /selected/.test(sel.said) && on(sel), `${sel.said} Marker ${sel.x}, ${sel.y}; the ornament's ring ${sel.ring ? `${sel.ring.x}, ${sel.ring.y}` : 'not shown'}`);
    await page.keyboard.press('Tab');
    const tab = await now();
    check('keys: with an ornament selected, Tab leaves the picture: the tag\'s Move button is the next stop after the tree', /Move/.test(tab.focus) && !tab.focus.startsWith('canvas'), tab.focus);
    const move = await press('Enter');
    check('keys: Move sends the focus back to the tree and says how to carry', move.focus.startsWith('canvas') && /carry/.test(move.said), `${move.focus}: ${move.said}`);
    const carried = await press('ArrowLeft');
    const back = await press('Escape');
    check('keys: while an ornament is carried the hint says what the keys do with it, and after Escape what they do on a branch', move.hintKeys && move.hint === HINT.carry && carried.hint === HINT.carry && back.hintKeys && back.hint === HINT.hang, `on Move "${move.hint}"; carried "${carried.hint}"; put back "${back.hint}"`);
    check('keys: an arrow carries the ornament to the next free hang point, and Escape puts it back', carried.x !== null && carried.x < sel.x && carried.count === hung.count && /Put back/.test(back.said) && back.x === sel.x && back.count === hung.count, `carried from ${sel.x}, ${sel.y} to ${carried.x}, ${carried.y}; ${back.said} at ${back.x}, ${back.y}`);
    // Third state: an ornament carried. Tab leaves the picture, and the ornament is put back where it hung.
    await page.keyboard.press('Tab');
    await press('Enter');
    const held = await press('ArrowLeft');
    const out3 = await press('Tab');
    check('keys: with an ornament carried, Tab leaves the picture and the ornament is put back where it hung', held.x !== null && held.x < sel.x && !out3.focus.startsWith('canvas') && /Put back/.test(out3.said) && out3.selected && !!out3.ring && Math.abs(out3.ring.x - sel.x) <= 3 && Math.abs(out3.ring.y - sel.y) <= 3 && out3.count === hung.count, `carried to ${held.x}, ${held.y}; Tab went to ${out3.focus}; ${out3.said} The ring at ${out3.ring ? `${out3.ring.x}, ${out3.ring.y}` : 'not shown'}, where it hung ${sel.x}, ${sel.y}`);
    // Back to the picture by Shift with Tab, then to the tag's Move button by Tab, all by keys.
    let home = out3;
    for (let n = 0; n < 8 && !home.focus.startsWith('canvas'); n += 1) home = await press('Shift+Tab');
    check('keys: Shift with Tab comes back to the picture', home.focus.startsWith('canvas'), home.focus);
    await page.keyboard.press('Tab');
    await press('Enter');
    const again = await press('ArrowLeft');
    const dropped = await press('Enter');
    check('keys: carried again and dropped with Enter, it hangs at the new place and is the selected one', again.x !== null && dropped.x === again.x && dropped.count === hung.count && dropped.selected && /Dropped/.test(dropped.said) && on(dropped), `${dropped.said} at ${dropped.x}, ${dropped.y}; the ornament's ring ${dropped.ring ? `${dropped.ring.x}, ${dropped.ring.y}` : 'not shown'}`);
    const gone = await press('Delete');
    check('keys: Delete removes the selected ornament', gone.count === hung.count - 1 && !gone.selected && /Removed/.test(gone.said), `${gone.count} on the tree: ${gone.said}`);
    const left = await press('Escape');
    check('keys: Escape leaves the tree: the marker goes and the focus is on the open step of the rail', left.x === null && /Left the tree/.test(left.said) && left.focus.startsWith('button'), `${left.focus}: ${left.said}`);
    // A click of the mouse beside the tree gives the picture the focus too: the hint stays the pointer's until a key.
    const beside = await page.evaluate(() => {
      for (let y = 140; y < innerHeight - 200; y += 40) {
        for (let x = innerWidth - 40; x > innerWidth / 2; x -= 40) {
          if (document.elementFromPoint(x, y)?.id === 'view' && window.__CTB.pick(x, y) === null) return { x, y };
        }
      }
      return null;
    });
    if (beside) await page.mouse.click(beside.x, beside.y);
    await page.waitForTimeout(300);
    const byMouse = await now();
    const keyed = await press('ArrowRight');
    check('keys: a click of the mouse on the picture leaves the hint the pointer\'s though the picture has the focus, and the next key makes it the keys\'', !!beside && byMouse.focus.startsWith('canvas') && !byMouse.hintKeys && byMouse.hint === HINT.pointer && keyed.hintKeys && keyed.hint === HINT.hang, `${beside ? `clicked ${beside.x}, ${beside.y}` : 'no bare place beside the tree'}; focus on ${byMouse.focus}, "${byMouse.hint}"; after an arrow "${keyed.hint}"`);
    check('the page of the keys check raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('the keys check ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}
// node tools/ui-check.mjs --busy runs only this: the loading state of a card as it is drawn (kit/02-SUBJECT.md, The
// app: a change that needs loading shows progress on the control). The review address holds one card as loading at a
// share; a tile shows a gold line along the foot of its picture as wide as the share, a chip a fill as wide as the
// share. A third load cannot be measured (busy=room:cabin:unmeasured, as the scene tells a room's wait): no share is
// set, a piece one third of the tile wide travels along its foot at one pass in --load-pass, and it stands in the
// middle third where nothing may move, with reduced motion and under the film's class.
// --busy laptop or --busy phone: three loads each; --busy laptop measured: the two with a share; --busy laptop
// unmeasured: the third alone. The pictures of the whole window go to out/work/ui/busy/.
async function busySeen(size, only = '') {
  const [width, height] = SIZES[size];
  const dir = 'out/work/ui/busy';
  mkdirSync(dir, { recursive: true });
  const loads = [['tile', 'Tree', 'species', 'noble', 40], ['chip', 'Ornaments', 'family', 'vintage', 60], ['tile', 'Room', 'room', 'cabin', 'unmeasured']];
  for (const [kind, step, action, value, percent] of loads.filter((l) => only === '' || (l[4] === 'unmeasured') === (only === 'unmeasured'))) {
    const cap = await openCapture({ query: `scene=blockout&busy=${action}:${value}:${percent}`, viewport: { width, height }, mode: 'live' });
    try {
      const page = cap.page;
      await loaderGone(page);
      // What a reader hears at the start of the load, before any step is opened: the card's name, once.
      const heard = await page.evaluate(() => ({ said: document.getElementById('say')?.textContent ?? '', live: document.getElementById('say')?.getAttribute('aria-live') ?? '', step: document.getElementById('app').dataset.state }));
      await page.click(`#rail [data-a="step"][data-v="${step}"]`);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
      const got = await page.evaluate(
        ([a, v]) => {
          const el = document.querySelector(`#content [data-a="${a}"][data-v="${v}"]`);
          if (!el) return null;
          el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          const ph = el.querySelector('.ph');
          const line = ph ? getComputedStyle(ph, '::before') : null;
          const cs = getComputedStyle(el);
          const others = [...document.querySelectorAll(`#content [data-a="${a}"]`)].filter((x) => x !== el);
          const b = el.getBoundingClientRect();
          const mid = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
          return {
            name: ((el.querySelector('.nm, .cp b') ?? el).textContent ?? '').trim(),
            busy: el.classList.contains('busy'),
            aria: el.getAttribute('aria-busy'),
            load: el.style.getPropertyValue('--load'),
            word: el.dataset.load ?? '',
            cursor: cs.cursor,
            line: line && ph ? { w: parseFloat(line.width), h: parseFloat(line.height), of: ph.getBoundingClientRect().width, colour: line.backgroundColor } : null,
            fill: cs.backgroundImage,
            others: others.filter((x) => x.classList.contains('busy') || x.hasAttribute('aria-busy')).length,
            disabled: el.disabled === true,
            seen: !!mid && (mid === el || el.contains(mid)) && b.left >= 0 && b.right <= innerWidth + 0.5 && b.bottom <= innerHeight + 0.5,
            layout: document.getElementById('app').dataset.layout,
          };
        },
        [action, value],
      );
      if (percent === 'unmeasured') {
        await busyUnmeasured(page, size, [width, height], action, value, got, heard, step, dir);
        check(`the page of the loading card with no measure at the ${size} size raised no error`, cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
        continue;
      }
      const share = percent / 100;
      const drawn = !got ? false : kind === 'tile' ? !!got.line && Math.abs(got.line.w / got.line.of - share) < 0.02 && got.line.h >= 2 : new RegExp(`${percent}%`).test(got.fill) && /gradient/.test(got.fill);
      check(
        `loading, a ${kind} at the ${size} size: the card is in sight, marked as loading at ${percent} per cent, its progress drawn that wide; no other card is marked`,
        !!got && got.seen && got.busy && got.aria === 'true' && Math.abs(Number(got.load) - share) < 0.001 && got.cursor === 'progress' && drawn && got.others === 0 && !got.disabled,
        got ? `${width} by ${height}, layout ${got.layout}; in sight ${got.seen}; --load ${got.load}, aria-busy ${got.aria}, cursor ${got.cursor}; ${kind === 'tile' ? (got.line ? `line ${got.line.w.toFixed(1)} of ${got.line.of.toFixed(1)} px, ${got.line.h} px high, ${got.line.colour}` : 'no line') : got.fill.slice(0, 90)}; ${got.others} others marked` : 'the card is not on the page',
      );
      check(
        `loading, a ${kind} at the ${size} size: the page says the card's name once at the start, in its polite live region, with another step open`,
        /^Loading \S/.test(heard.said) && heard.live === 'polite' && heard.step !== step.toLowerCase() && !!got && got.name.length > 0 && heard.said === `Loading ${got.name}`,
        `said "${heard.said}" (${heard.live}) with the step ${heard.step} open; the card is drawn as "${got ? got.name : ''}"`,
      );
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
      // The pointer that pressed the step is taken off the controls: left where it pressed, it draws whatever the bar
      // scrolled under it as hovered (Garland, in the first phone picture), which no phone would show.
      await page.mouse.move(Math.round(width / 2), 4);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
      await page.screenshot({ path: `${dir}/${size}-${kind}.jpg`, type: 'jpeg', quality: 92 });
      check(`the page of the loading ${kind} at the ${size} size raised no error`, cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
    } catch (err) {
      check(`loading, a ${kind} at the ${size} size: the check ran to its end`, false, String(err).split('\n')[0]);
    } finally {
      await cap.close();
    }
  }
}
// The third load of --busy: a card whose load cannot be measured. Read three times: as it runs (the piece is one
// third wide, its loop runs evenly and without end at the pace the sheet names, and it is somewhere else a few frames
// later), with reduced motion, and under the film's class (in both the loop is off and the piece stands in the middle
// third, the card still marked). A frame of this machine can take over a second, so the waits are counted in frames.
async function busyUnmeasured(page, size, [width, height], action, value, got, heard, step, dir) {
  const frames = (n) => page.evaluate((k) => new Promise((done) => { const go = (i) => (i <= 0 ? done() : requestAnimationFrame(() => go(i - 1))); go(k); }), n);
  const read = () =>
    page.evaluate(
      ([a, v]) => {
        const el = document.querySelector(`#content [data-a="${a}"][data-v="${v}"]`);
        const ph = el?.querySelector('.ph');
        if (!el || !ph) return null;
        const c = getComputedStyle(ph, '::before');
        const of = ph.getBoundingClientRect().width;
        const run = document.getAnimations().filter((x) => x.animationName === 'load-pass');
        return {
          w: parseFloat(c.width) / of,
          left: parseFloat(c.left) / of,
          h: parseFloat(c.height),
          colour: c.backgroundColor,
          name: c.animationName,
          time: c.animationDuration,
          pace: c.animationTimingFunction,
          count: c.animationIterationCount,
          x: c.transform === 'none' ? null : new DOMMatrix(c.transform).m41 / of,
          running: run.filter((x) => x.playState === 'running').length,
          pass: getComputedStyle(document.documentElement).getPropertyValue('--load-pass').trim(),
          dim: getComputedStyle(ph.querySelector('.art, img, svg') ?? ph).opacity,
          busy: el.classList.contains('busy'),
          aria: el.getAttribute('aria-busy'),
          word: el.dataset.load ?? '',
          load: el.style.getPropertyValue('--load'),
        };
      },
      [action, value],
    );
  const third = (n) => Math.abs(n - 1 / 3) < 0.02;
  const pct = (n) => (n === null ? 'none' : `${(n * 100).toFixed(1)} per cent`);
  const marked = (r) => !!r && r.busy && r.aria === 'true' && r.word === 'unmeasured' && r.load === '';
  const a = await read();
  await frames(3);
  const b = await read();
  check(
    `loading with no measure, a tile at the ${size} size: the card is in sight and marked as loading with no share; no other card is marked`,
    !!got && got.seen && got.busy && got.aria === 'true' && got.word === 'unmeasured' && got.load === '' && got.cursor === 'progress' && got.others === 0 && !got.disabled && marked(a),
    got ? `${width} by ${height}, layout ${got.layout}; in sight ${got.seen}; data-load "${got.word}", --load "${got.load}", aria-busy ${got.aria}, cursor ${got.cursor}; picture at ${a ? a.dim : '?'}; ${got.others} others marked` : 'the card is not on the page',
  );
  check(
    `loading with no measure, a tile at the ${size} size: a gold piece one third of the tile wide travels along its foot, evenly and without end, one pass in the sheet's --load-pass, and is elsewhere three frames later`,
    !!a && !!b && third(a.w) && a.h >= 2 && a.name === 'load-pass' && a.pass !== '' && a.time === a.pass && a.pace === 'linear' && a.count === 'infinite' && a.running === 1 && b.running === 1 && a.x !== null && b.x !== null && Math.abs(a.x - b.x) > 0.005,
    a && b ? `piece ${pct(a.w)} of the tile wide, ${a.h} px high, ${a.colour}; ${a.name} ${a.time} ${a.pace} ${a.count} (--load-pass ${a.pass}), ${a.running} running; moved by ${pct(a.x)} of the tile, then by ${pct(b.x)}` : 'not read',
  );
  check(
    `loading with no measure, a tile at the ${size} size: the page says the card's name once at the start, in its polite live region, with another step open`,
    !!got && got.name.length > 0 && heard.said === `Loading ${got.name}` && heard.live === 'polite' && heard.step !== step.toLowerCase(),
    `said "${heard.said}" (${heard.live}) with the step ${heard.step} open; the card is drawn as "${got ? got.name : ''}"`,
  );
  await page.mouse.move(Math.round(width / 2), 4);
  await frames(2);
  await page.screenshot({ path: `${dir}/${size}-unmeasured.jpg`, type: 'jpeg', quality: 92 });
  // Standing: the loop is off, nothing is moved, the piece is the middle third, and the card is still marked.
  const stands = (r, s) => marked(r) && marked(s) && r.name === 'none' && r.x === null && s.x === null && r.running === 0 && s.running === 0 && third(r.w) && third(r.left) && r.h >= 2 && r.left === s.left;
  const told = (r) => (r ? `animation ${r.name}, ${r.running} running, moved by ${pct(r.x)}; the piece from ${pct(r.left)} to ${pct(r.left + r.w)} of the tile, ${r.h} px high; aria-busy ${r.aria}, data-load "${r.word}"` : 'not read');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await frames(2);
  const c = await read();
  await frames(3);
  const d = await read();
  check(`loading with no measure, a tile at the ${size} size: with reduced motion the loop is off and the piece stands in the middle third, the card still marked as loading, the same three frames later`, stands(c, d), told(c));
  await page.screenshot({ path: `${dir}/${size}-unmeasured-standing.jpg`, type: 'jpeg', quality: 92 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await frames(2);
  const back = await read();
  await page.evaluate(() => document.getElementById('app').classList.add('film'));
  await frames(2);
  const e = await read();
  await frames(3);
  const f = await read();
  await page.evaluate(() => document.getElementById('app').classList.remove('film'));
  check(
    `loading with no measure, a tile at the ${size} size: under the film's class the loop is off and the piece stands in the middle third, as with reduced motion; it ran again between the two`,
    stands(e, f) && !!back && back.name === 'load-pass' && back.running === 1 && !!c && !!e && c.left === e.left && c.w === e.w,
    `${told(e)}; between the two: ${back ? `${back.name}, ${back.running} running` : 'not read'}`,
  );
}
// node tools/ui-check.mjs --carry pointer (or touch) runs only this. A carried ornament is put back when the focus
// leaves the tree (src/ui/mount.ts, a focusin on the whole app). That rule must not undo a move made with the pointer
// or a finger, where the picture takes the focus at the press that places the ornament. Three readings, at the laptop
// size by the mouse or at the phone size by touch:
//   Move, then a press on a branch: the ornament hangs there and nothing is said to be put back;
//   Move, then a press on a panel button: by the pointer Move lifts nothing, so the ornament stays hung, and Move
//     still waits until Escape;
//   carried by the arrow keys, then a press on a panel button: it is put back where it hung and the page says so.
// Where a press takes the ornament hung on `at`: its hang point's place when the scene picks it there, and when a
// neighbour's ball lies over that place (a full tree seen closer), the nearest place on the ornament itself that
// the scene picks as it. A visitor presses the ornament where it shows. The carry check and the touch walk both
// press by this (decisions (337) and (348)).
const pressWhere = (page, at) =>
  page.evaluate((a) => {
    const p = window.__CTB.place(a);
    if (!p) return null;
    const mine = (x, y) => window.__CTB.pick(x, y) === a && document.elementFromPoint(x, y)?.id === 'view';
    if (mine(p.x, p.y)) return { x: p.x, y: p.y, by: 0 };
    for (let r = 4; r <= 48; r += 4) {
      for (const [dx, dy] of [[0, r], [-r / 2, r], [r / 2, r], [-r, 0], [r, 0], [0, -r]]) {
        if (mine(p.x + dx, p.y + dy)) return { x: p.x + dx, y: p.y + dy, by: r };
      }
    }
    return { x: p.x, y: p.y, by: -1 };
  }, at);

// THE SWAY (decision (399)): before a place is read to be pressed, the view rests on the turn the walk asked. Waited
// on the page's own frames, not on the wall: the turn is read at each frame until it reads the asked turn on two
// frames in a row (steadyAt, run in the page by its own text). Past STEADY_FRAMES the walk stops, loudly.
const steadyTurn = async (page, asked, doing) => {
  const got = await page.evaluate(
    `(() => { const at = ${steadyAt.toString()}; return new Promise((done) => { const turns = []; const step = () => { turns.push(window.__CTB.info().view.turn); const n = at(turns, ${Number(asked)}, ${STEADY_DEG}); if (n > 0 || turns.length >= ${STEADY_FRAMES}) done({ at: n, frames: turns.length, read: turns[turns.length - 1] }); else requestAnimationFrame(step); }; requestAnimationFrame(step); }); })()`,
  );
  if (!(got.at > 0)) throw new Error(steadyFailed(asked, got.read, got.frames, doing));
  return got;
};

async function carrySeen(how) {
  const byTouch = how === 'touch';
  const [width, height] = byTouch ? SIZES.phone : SIZES.laptop;
  const name = byTouch ? 'carry, by touch at the phone size' : 'carry, by the pointer at the laptop size';
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
  let context = null;
  const errors = byTouch ? [] : cap.errors;
  try {
    let page = cap.page;
    if (byTouch) {
      const address = page.url();
      const browser = page.context().browser();
      await page.close();
      context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
      page = await context.newPage();
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(address, { waitUntil: 'load', timeout: 180000 });
      await page.waitForFunction(() => !!window.__CTB, null, { timeout: 180000 });
      await page.evaluate(() => window.__CTB.ready);
    }
    await loaderGone(page);
    const settle = async (ms = 350) => {
      await page.waitForTimeout(ms);
      await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok(0)))));
    };
    const press = async (p) => {
      if (byTouch) await page.touchscreen.tap(p.x, p.y);
      else await page.mouse.click(p.x, p.y);
      await settle();
    };
    const pressOn = async (selector) => {
      const b = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }, selector);
      if (!b) throw new Error(`no ${selector} on the page`);
      await settle(150);
      const again = await page.evaluate((sel) => {
        const r = document.querySelector(sel).getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }, selector);
      await press(again);
    };
    const ats = () => page.evaluate(() => window.__CTB.info().design.ornaments.map((o) => o.at));
    const placeOf = (at) => page.evaluate((a) => window.__CTB.place(a), at);
    // An ornament is pressed where the scene picks it (pressWhere, above); where each press went is kept for the
    // lines' details.
    const where = new Map();
    const bodyOf = async (at) => {
      const got = await pressWhere(page, at);
      where.set(at, pressSaid(at, got));
      if (process.env.CTB_TOUCH_TRACE && got) console.error(`${name}: ${pressSaid(at, got)}`);
      return got;
    };
    const freeSpots = (want, apart) =>
      page.evaluate(
        ([n, far]) => {
          const taken = [...new Set(window.__CTB.info().design.ornaments.map((o) => o.at))].map((t) => window.__CTB.place(t)).filter(Boolean);
          const out = [];
          for (let at = 0; at < 4000 && out.length < n; at++) {
            const p = window.__CTB.place(at);
            if (!p || window.__CTB.pick(p.x, p.y) !== at) continue;
            if (document.elementFromPoint(p.x, p.y)?.id !== 'view') continue;
            if (out.some((q) => (q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y) < far * far)) continue;
            if (taken.some((q) => (q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y) < 32 * 32)) continue;
            out.push({ at, x: p.x, y: p.y });
          }
          return out;
        },
        [want, apart],
      );
    // The first of the points that lies bare on the picture now (no tag, no button over it).
    const bare = (points) => page.evaluate((ps) => ps.find((p) => document.elementFromPoint(p.x, p.y)?.id === 'view') ?? null, points);
    const now = () =>
      page.evaluate(() => {
        const m = document.getElementById('marker');
        const r = m && !m.hidden ? m.querySelector('.ring')?.getBoundingClientRect() : null;
        const c = document.getElementById('cursor');
        const f = document.activeElement;
        return {
          said: document.getElementById('say')?.textContent ?? '',
          move: m.querySelector('[data-a="sel-move"]')?.getAttribute('aria-pressed') ?? '',
          selected: window.__CTB.info().view.selected,
          ring: r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null,
          cursorAt: c && !c.hidden ? Number(c.dataset.at) : null,
          focus: f ? `${f.tagName.toLowerCase()}${f.getAttribute('aria-label') ? ` "${f.getAttribute('aria-label').slice(0, 24)}"` : f.dataset?.a ? ` ${f.dataset.a} ${f.dataset.v ?? ''}` : ''}` : '',
        };
      });
    const key = async (k) => {
      await page.keyboard.press(k);
      await settle(200);
      return now();
    };
    const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

    await pressOn('#rail [data-a="step"][data-v="Ornaments"]');
    await settle(600);
    const d0 = await ats();
    // Decision (337): by touch at the phone size a full tree shows few free places at rest, and a visitor reaches one
    // by the page's own gestures. What lies free at rest is told, not judged; the check then comes closer by the pinch
    // (two fingers from 70 to 110 px apart, once, as the touch walk does) and must find its 3 or more there.
    const rest = await freeSpots(6, byTouch ? 30 : 90);
    let closer = '';
    if (byTouch) {
      const cdp = await context.newCDPSession(page);
      const room = await page.evaluate(() => {
        const ys = [];
        for (let at = 0; at < 4000; at++) {
          const p = window.__CTB.place(at);
          if (p) ys.push(p.y);
        }
        return { x: innerWidth / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, closer: window.__CTB.info().view.closer };
      });
      const two = (d) => [{ x: Math.round(room.x - d / 2), y: Math.round(room.y), id: 0 }, { x: Math.round(room.x + d / 2), y: Math.round(room.y), id: 1 }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: two(70) });
      for (let i = 1; i <= 6; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: two(70 + (40 * i) / 6) });
        await page.waitForTimeout(24);
      }
      await page.waitForTimeout(120);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await settle(900);
      closer = `; closer by the pinch (two fingers from 70 to 110 px apart, closer ${room.closer.toFixed(3)} to ${(await page.evaluate(() => window.__CTB.info().view.closer)).toFixed(3)})`;
    }
    const spots = byTouch ? await freeSpots(6, 30) : rest;
    tell(`${name}: free hang points in sight`, `at rest ${rest.length} of the 6 asked for${closer}${byTouch ? `: ${spots.length}` : ''}; ${d0.length} ornaments hang`);
    if (spots.length < 3) throw new Error(`only ${spots.length} free hang points in sight${byTouch ? ' at the closer view' : ''} (${rest.length} at rest; ${d0.length} ornaments hang)`);
    await press(spots[0]);
    const d1 = await ats();
    const hung = d1.find((x) => !d0.includes(x));
    if (hung === undefined) throw new Error('the first press hung nothing');

    // 1. Move, then a press on a branch.
    await press(await bodyOf(hung));
    await settle(500);
    await pressOn('#marker [data-a="sel-move"]');
    const armed1 = await now();
    const to = await bare(spots.slice(1));
    if (!to) throw new Error('no free hang point lies bare beside the tag');
    await press(to);
    const d2 = await ats();
    const moved = d2.find((x) => !d1.includes(x));
    const after1 = await now();
    check(
      `${name}: Move, then a press on a branch, places the ornament; the picture taking the focus does not put it back`,
      armed1.move === 'true' && armed1.selected === hung && d2.length === d1.length && moved !== undefined && !d2.includes(hung) && !/Put back/.test(after1.said),
      `${where.get(hung)}; Move pressed (aria-pressed ${armed1.move}); pressed hang point ${to.at}; the ornament left ${hung} and hangs on ${moved}; ${d1.length} then ${d2.length} ornaments; focus on ${after1.focus}; said "${after1.said}"`,
    );
    if (moved === undefined) throw new Error('the ornament did not move, so the next two readings cannot be made');

    // 2. Move, then a press on a panel button: the ornament has not left its place, so there is nothing to put back.
    const chip = '#content [data-a="family"]:not(.on)';
    await press(await bodyOf(moved));
    await settle(500);
    await pressOn('#marker [data-a="sel-move"]');
    const armed2 = await now();
    await pressOn(chip);
    const d3 = await ats();
    const after2 = await now();
    const freed = await key('Escape');
    check(
      `${name}: Move, then a press on a panel button, leaves the ornament where it hangs (Move lifts nothing until a branch is pressed); Move still waits, and Escape lets it go`,
      armed2.move === 'true' && same(d3, d2) && d3.includes(moved) && !/Put back/.test(after2.said) && freed.move === 'false' && same(await ats(), d2),
      `${where.get(moved)}; Move pressed (${armed2.move}); pressed ${after2.focus}; the design is ${same(d3, d2) ? 'the same' : 'changed'}, the ornament on ${moved}; Move after the press ${after2.move}, selected ${after2.selected}; said "${after2.said}"; after Escape Move ${freed.move}`,
    );

    // 3. Carried by the arrow keys, then a press on a panel button: put back, and said.
    if ((await now()).selected !== moved) {
      await press(await bodyOf(moved));
      await settle(500);
    }
    const home = await placeOf(moved);
    await page.evaluate(() => document.querySelector('canvas').focus());
    const on = await key('ArrowRight');
    await page.evaluate(() => document.querySelector('#marker [data-a="sel-move"]').focus());
    const carrying = await key('Enter');
    let held = carrying;
    for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
      if (held.cursorAt !== null && held.cursorAt !== moved) break;
      held = await key(k);
    }
    const shown = await page.evaluate(() => window.__CTB.info().design.ornaments.length);
    await pressOn(chip);
    const d4 = await ats();
    const after3 = await now();
    const off = after3.ring ? Math.sqrt((after3.ring.x - home.x) * (after3.ring.x - home.x) + (after3.ring.y - home.y) * (after3.ring.y - home.y)) : NaN;
    check(
      `${name}: carried by the arrow keys, then a press on a panel button: the ornament is put back where it hung and the page says so`,
      on.cursorAt === moved && carrying.focus.startsWith('canvas') && held.cursorAt !== null && held.cursorAt !== moved && same(d4, d2) && /Put back/.test(after3.said) && after3.selected === moved && off < 4 && after3.move === 'false',
      `marker on ${on.cursorAt}; Move by keys, focus on ${carrying.focus}, said "${carrying.said}"; carried to hang point ${held.cursorAt}; pressed ${after3.focus}; said "${after3.said}"; the design is ${same(d4, d2) ? 'the same' : 'changed'} (${shown} ornaments), selected ${after3.selected}, the ring ${Number.isFinite(off) ? `${off.toFixed(1)} px from where it hung` : 'not shown'}, Move ${after3.move}`,
    );

    // 4. Move waits through a control that changes neither the design nor the step (the lights switch), and lets go at
    // one that changes the design (a colour for the selected ornament) and at one that changes the step. Said each time.
    const more = () =>
      page.evaluate(() => ({
        hint: document.getElementById('hint-t')?.textContent ?? '',
        step: window.__CTB.info().view.step,
        colours: window.__CTB.info().design.ornaments.map((o) => `${o.at}:${o.colour}`).join(' '),
      }));
    if ((await now()).selected !== moved) {
      await press(await bodyOf(moved));
      await settle(500);
    }
    await pressOn('#marker [data-a="sel-move"]');
    const armed4 = { ...(await now()), ...(await more()) };
    await pressOn('#hud-tr [data-a="lightsOut"]');
    const dark = await now();
    await pressOn('#hud-tr [data-a="lightsOut"]');
    await page.evaluate(() => (document.getElementById('say').textContent = ''));
    await pressOn('#content [data-a="brush-colour"]:not(.on)');
    const d5 = await ats();
    const tinted = { ...(await now()), ...(await more()) };
    check(
      `${name}: Move waits through the lights switch, and a colour picked for the selected ornament lets it go: the ornament stays where it hangs in its new colour, the hint is the step's again and the page says so`,
      armed4.move === 'true' && dark.move === 'true' && same(d5, d2) && tinted.colours !== armed4.colours && tinted.move === 'false' && tinted.selected === moved && tinted.hint !== armed4.hint && tinted.said === 'Move is off.',
      `Move pressed (${armed4.move}), hint "${armed4.hint}"; after the lights switch Move ${dark.move}; pressed ${tinted.focus}; the colours ${tinted.colours !== armed4.colours ? 'changed' : 'did not change'}, ${d5.length} ornaments, the ornament on ${moved}; Move ${tinted.move}, hint "${tinted.hint}", said "${tinted.said}"`,
    );
    await pressOn('#marker [data-a="sel-move"]');
    const armed5 = await now();
    await page.evaluate(() => (document.getElementById('say').textContent = ''));
    await pressOn('#rail [data-a="step"]:not([data-v="Ornaments"])');
    await settle(500);
    const stepped = { ...(await now()), ...(await more()) };
    const spot = await bare((await freeSpots(6, byTouch ? 30 : 90)).filter((p) => p.at !== moved));
    if (spot) await press(spot);
    const d6 = await ats();
    check(
      `${name}: Move, then another step opened, lets Move go and the page says so; a press on a branch after that moves nothing`,
      armed5.move === 'true' && stepped.step !== 'Ornaments' && stepped.move === 'false' && stepped.said === 'Move is off.' && !!spot && same(d6, d2) && d6.includes(moved),
      `Move pressed (${armed5.move}); opened ${stepped.step}; Move ${stepped.move}, said "${stepped.said}"; pressed hang point ${spot ? spot.at : 'none'}: ${d6.length} ornaments, the ornament ${d6.includes(moved) ? `still on ${moved}` : `gone from ${moved}`}`,
    );
    check(`${name}: the page raised no error`, errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (err) {
    check(`${name}: the check ran to its end`, false, String(err).split('\n')[0]);
  } finally {
    if (context) await context.close();
    await cap.close();
  }
}
// node tools/ui-check.mjs --notice runs only this (Phase 4, item b). The short notice ("Link copied") stands 3.2 s
// counted from the frame that drew it. Read three ways on the built page, by the page's own clock: with the page's
// frames held back for 4.5 s after the press, as on a machine where one frame takes longer than the notice stands
// (the notice must still be there, and stand its whole time once frames come again); with frames as they come; and
// with a second notice asked for while the first stands. A press here is the button's own click in the page: the
// browser's driver waits on frames before it presses, and the frames are what is held.
async function noticeSeen() {
  const name = 'the notice';
  const [width, height] = SIZES.laptop;
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
  try {
    const page = cap.page;
    await loaderGone(page);
    await page.click('#hud-tr [data-a="photo"]');
    await page.waitForTimeout(600);
    await page.evaluate(() => {
      // The clipboard takes the link: the notice is the plain one.
      if (navigator.clipboard) navigator.clipboard.writeText = () => Promise.resolve();
      const real = window.requestAnimationFrame.bind(window);
      const drop = window.cancelAnimationFrame.bind(window);
      const held = new Map();
      let n = 1e9;
      window.__frames = { hold: false, held };
      window.requestAnimationFrame = (run) => {
        if (!window.__frames.hold) return real(run);
        n += 1;
        held.set(n, run);
        return n;
      };
      window.cancelAnimationFrame = (id) => {
        if (!held.delete(id)) drop(id);
      };
      window.__frames.release = () => {
        window.__frames.hold = false;
        const due = [...held.values()];
        held.clear();
        for (const run of due) real(run);
      };
      // When each frame of the page began, by the browser's own clock: read whether the page's calls are held or not.
      window.__frameAt = [];
      const tick = (t) => {
        window.__frameAt.push(t);
        real(tick);
      };
      real(tick);
      const toast = document.getElementById('toast');
      window.__notice = [];
      let shown = false;
      new MutationObserver(() => {
        const now = toast.classList.contains('show');
        if (now !== shown || now) window.__notice.push({ at: performance.now(), shown: now, words: toast.textContent ?? '' });
        shown = now;
      }).observe(toast, { attributes: true, childList: true });
    });
    const ask = () => page.evaluate(() => (document.querySelector('#photo [data-a="share"]').click(), performance.now()));
    const log = () => page.evaluate(() => window.__notice.slice());
    const gone = (after) => page.waitForFunction((t) => window.__notice.some((e) => !e.shown && e.at > t), after, { timeout: 30000, polling: 100 });
    const lastGone = (list) => [...list].reverse().find((e) => !e.shown);
    const STANDS = 3200;
    // How long the notice stood after the second frame that began after a moment (the frame by which it had been
    // drawn), and the longest wait between two frames from that moment to its going. Its time counts in a call of
    // that frame, which comes after the scene's own drawing, and ends in a wait that a long frame can hold back: so it
    // stands its 3.2 s and at most two such frames and a little over.
    const stoodFrom = async (t0, went) => {
      if (!went) return { ok: false, says: 'not gone in 30 s' };
      const frames = (await page.evaluate(() => window.__frameAt.slice())).filter((t) => t > t0 && t <= went.at + 1);
      if (frames.length < 2) return { ok: false, says: `only ${frames.length} frames began before it went` };
      let gap = frames[0] - t0;
      for (let i = 1; i < frames.length; i++) gap = Math.max(gap, frames[i] - frames[i - 1]);
      gap = Math.max(gap, went.at - frames[frames.length - 1]);
      const over = went.at - frames[1];
      return {
        ok: over >= STANDS && over <= STANDS + 2 * gap + 300,
        says: `it stood ${Math.round(over)} ms after the frame that had drawn it (the second frame, ${Math.round(frames[1] - t0)} ms on; the longest frame ${Math.round(gap)} ms; ${frames.length} frames in all)`,
      };
    };

    // 1. A frame longer than the notice stands.
    await page.evaluate(() => (window.__frames.hold = true));
    const asked1 = await ask();
    await page.waitForTimeout(4500);
    const mid = await page.evaluate(() => ({ at: performance.now(), shown: document.getElementById('toast').classList.contains('show'), words: document.getElementById('toast').textContent ?? '', held: window.__frames.held.size }));
    const released = await page.evaluate(() => (window.__frames.release(), performance.now()));
    await gone(released).catch(() => undefined);
    const log1 = await log();
    const went1 = lastGone(log1);
    const stood1 = went1 ? went1.at - released : NaN;
    const from1 = await stoodFrom(released, went1);
    check(
      `${name}: with no frame drawn for 4.5 s after the press it is still on the page, and once frames come again it stands its 3.2 s and goes`,
      mid.shown && mid.words === 'Link copied' && !log1.some((e) => !e.shown && e.at < released) && stood1 >= STANDS && from1.ok,
      `${Math.round(mid.at - asked1)} ms after the press with frames held (${mid.held} frame calls waiting): ${mid.shown ? 'shown' : 'not shown'}, "${mid.words}"; ${Number.isFinite(stood1) ? `gone ${Math.round(stood1)} ms after the frames came again` : 'not gone 30 s after the frames came again'}; ${from1.says}`,
    );

    // 2. Frames as they come.
    const asked2 = await ask();
    await gone(asked2).catch(() => undefined);
    const log2 = (await log()).filter((e) => e.at >= asked2);
    const went2 = lastGone(log2);
    const stood2 = went2 ? went2.at - asked2 : NaN;
    const from2 = await stoodFrom(asked2, went2);
    check(
      `${name}: with frames as they come it stands 3.2 s after the frame that drew it, and at most two frames and a little over more`,
      stood2 >= STANDS && from2.ok && log2.filter((e) => !e.shown).length === 1,
      `${Number.isFinite(stood2) ? `gone ${Math.round(stood2)} ms after the press` : 'not gone in 30 s'}; ${from2.says}`,
    );

    // 3. A second notice while the first stands: one going, 3.2 s after the second.
    const asked3 = await ask();
    await page.waitForTimeout(1500);
    const asked4 = await ask();
    await gone(asked4).catch(() => undefined);
    await page.waitForTimeout(600);
    const log3 = (await log()).filter((e) => e.at >= asked3);
    const goings = log3.filter((e) => !e.shown);
    const stood3 = goings.length ? goings[goings.length - 1].at - asked4 : NaN;
    const from3 = await stoodFrom(asked4, goings[goings.length - 1]);
    check(
      `${name}: asked for again while it stands, it goes once, 3.2 s after the second press`,
      goings.length === 1 && stood3 >= STANDS && from3.ok && asked4 - asked3 >= 1400,
      `the second press ${Math.round(asked4 - asked3)} ms after the first; ${goings.length} going${goings.length === 1 ? '' : 's'}; ${Number.isFinite(stood3) ? `gone ${Math.round(stood3)} ms after the second press` : 'not gone in 30 s'}; ${from3.says}`,
    );
    check(`${name}: the page raised no error`, cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check(`${name}: the check ran to its end`, false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}
// node tools/ui-check.mjs --hover runs only this (Phase 4, item d). A phone browser can keep the control last tapped
// drawn as under the pointer until the next tap. Read on the built page in a context with a touch screen, where the
// browser says no pointer can hover: after a tap an icon button and the two foot buttons are drawn as at rest. The
// size is the wide tablet's: a phone and an upright tablet do not draw the two foot buttons at all. And by
// the mouse at the laptop size the same three are still drawn lighter under the pointer. `--hover mouse` and
// `--hover touch` run one half each, so that a line ends inside its time on a machine where a frame takes a second.
// A tap on a foot button draws the step again, so the button read after it is a new one and the tap alone cannot
// show a rule that draws the pointer on a touch screen. The touch half therefore also holds each of the three as
// under the pointer by the browser's own switch (CSS.forcePseudoState, no press, nothing drawn again) and reads it
// drawn as at rest. Seen red on a build before 9d88368 and green after.
async function hoverSeen(only = '') {
  const name = 'the pointer over a control';
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width: SIZES.laptop[0], height: SIZES.laptop[1] }, mode: 'live' });
  let context = null;
  const errors = [...cap.errors];
  try {
    const CONTROLS = [
      ['an icon button (undo)', '[data-a="undo"]'],
      ['the quiet foot button', '#content .btn.sec'],
      ['the gold foot button', '#content .btn.pri'],
    ];
    // What the rules for the pointer change on these three: the fill and the line.
    const drawn = (page, selector) =>
      page.evaluate((sel) => {
        const el = [...document.querySelectorAll(sel)].find((e) => e.getBoundingClientRect().width > 0);
        if (!el) return null;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return { look: `${cs.backgroundColor} ${cs.borderTopColor}`, over: el.matches(':hover'), off: el.disabled === true, x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }, selector);
    // The browser hands a move or a tap to the page with a frame, and a frame here can take over a second: the wait is
    // counted in the page's own frames, not in time. The 0.16 s the buttons take to change colour is switched off, so
    // that what is read is where the colour ends.
    const still = (page) => page.addStyleTag({ content: '*,*::before,*::after{transition:none !important}' });
    const wait = (page, n = 3) =>
      page.evaluate((frames) => new Promise((done) => { let left = frames; const f = () => (left-- > 0 ? requestAnimationFrame(f) : done()); f(); }), n);

    // 1. By the mouse: the pointer over a control is still drawn.
    let page = cap.page;
    await loaderGone(page);
    await still(page);
    // The second step: every step after the first has the two foot buttons.
    const second = (p) =>
      p.evaluate(() => {
        const r = document.querySelectorAll('#rail [data-a="step"]')[1].getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
    const byMouse = [];
    const canHover = await page.evaluate(() => matchMedia('(hover:hover)').matches);
    if (only !== 'touch') {
      const at2 = await second(page);
      await page.mouse.click(at2.x, at2.y);
      await wait(page);
      // Two changes, so undo has something to take back and stays in use after one press.
      for (let i = 0; i < 2; i++) {
        await page.click('#content .btn.sec');
        await wait(page);
      }
    }
    for (const [what, selector] of only === 'touch' ? [] : CONTROLS) {
      await page.mouse.move(2, 2);
      await wait(page);
      const rest = await drawn(page, selector);
      if (!rest) throw new Error(`no ${selector} on the page at the laptop size`);
      await page.mouse.move(rest.x, rest.y);
      await wait(page);
      const over = await drawn(page, selector);
      byMouse.push({ what, rest: rest.look, over: over.look, held: over.over });
    }
    await page.mouse.move(2, 2);
    if (only !== 'touch')
      check(
        `${name}: by the mouse at the laptop size, where the browser says the pointer can hover, an icon button and the two foot buttons are drawn lighter under it`,
        canHover && byMouse.every((b) => b.held && b.over !== b.rest),
        `(hover:hover) ${canHover}; ${byMouse.map((b) => `${b.what}: at rest ${b.rest}, under the pointer ${b.over}${b.held ? '' : ' (the browser holds no pointer over it)'}`).join('; ')}`,
      );
    if (only === 'mouse') {
      check(`${name}: the page raised no error`, errors.length === 0 && cap.errors.length === 0, [...errors, ...cap.errors].slice(0, 3).join(' | '));
      return;
    }

    // 2. By touch: after a tap the control is drawn as at rest.
    const address = page.url();
    const browser = page.context().browser();
    await page.close();
    context = await browser.newContext({ viewport: { width: SIZES['tablet-landscape'][0], height: SIZES['tablet-landscape'][1] }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(address, { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__CTB, null, { timeout: 180000 });
    await page.evaluate(() => window.__CTB.ready);
    await loaderGone(page);
    await still(page);
    const tap = async (selector) => {
      await page.evaluate((sel) => [...document.querySelectorAll(sel)].find((e) => e.getBoundingClientRect().width > 0)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }), selector);
      await wait(page, 1);
      const at = await drawn(page, selector);
      if (!at) throw new Error(`no ${selector} on the page at the wide tablet's size`);
      await page.touchscreen.tap(at.x, at.y);
      await wait(page);
      return at;
    };
    const says = await page.evaluate(() => ({ hover: matchMedia('(hover:hover)').matches, none: matchMedia('(hover:none)').matches, coarse: matchMedia('(pointer:coarse)').matches }));
    const byTouch = [];
    const at2t = await second(page);
    await page.touchscreen.tap(at2t.x, at2t.y);
    await wait(page);
    // The rest of each is read before a finger has come near it. The quiet button twice first, as above.
    const rests = {};
    for (const [what, selector] of CONTROLS) rests[what] = (await drawn(page, selector))?.look ?? '';
    for (let i = 0; i < 2; i++) await tap('#content .btn.sec');
    // Held as under the pointer by the browser's switch, each in turn, with no press: the same element is read at
    // rest, held, and let go. `held`: the browser itself says the pointer is over it, so the switch took.
    const forced = [];
    const cdp = await context.newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    await cdp.send('DOM.getDocument');
    for (const [what, selector] of CONTROLS) {
      const rest = await drawn(page, selector);
      const { result } = await cdp.send('Runtime.evaluate', { expression: `[...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.getBoundingClientRect().width > 0)` });
      if (!rest || !result.objectId) throw new Error(`no ${selector} on the page at the wide tablet's size`);
      const { nodeId } = await cdp.send('DOM.requestNode', { objectId: result.objectId });
      await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['hover'] });
      await wait(page, 2);
      const over = await drawn(page, selector);
      await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
      await wait(page, 2);
      const let_ = await drawn(page, selector);
      forced.push({ what, rest: rest.look, over: over?.look ?? 'gone', held: !!over?.over, off: rest.off, after: let_?.look ?? 'gone', free: !let_?.over });
    }
    await cdp.detach();
    check(
      `${name}: by touch at the wide tablet's size, held as under the pointer by the browser's own switch with no press, an icon button and the two foot buttons are drawn as at rest`,
      !says.hover && forced.length === CONTROLS.length && forced.every((b) => b.held && !b.off && b.over === b.rest && b.after === b.rest && b.free),
      `(hover:hover) ${says.hover}; ${forced.map((b) => `${b.what}: at rest ${b.rest}, held ${b.over}${b.held ? '' : ' (the switch did not take: the browser holds no pointer over it)'}${b.off ? ' (not in use)' : ''}${b.free ? '' : ', still held after'}`).join('; ')}`,
    );
    for (const [what, selector] of CONTROLS) {
      // The gold button opens the next step: it is read last, and the one read is the button that stands there after.
      await tap(selector);
      const after = await drawn(page, selector);
      byTouch.push({ what, rest: rests[what], after: after?.look ?? 'gone', held: !!after?.over, off: !!after?.off });
    }
    check(
      `${name}: by touch at the wide tablet's size, where the browser says no pointer can hover, an icon button and the two foot buttons are drawn as at rest after a tap`,
      !says.hover && says.none && byTouch.every((b) => b.rest !== '' && b.after === b.rest && !b.off),
      `(hover:hover) ${says.hover}, (hover:none) ${says.none}, (pointer:coarse) ${says.coarse}; ${byTouch.map((b) => `${b.what}: at rest ${b.rest}, after the tap ${b.after}${b.held ? ', and the browser still holds the pointer over it' : ', the browser holds no pointer over it'}`).join('; ')}`,
    );
    check(`${name}: the page raised no error`, errors.length === 0 && cap.errors.length === 0, [...errors, ...cap.errors].slice(0, 3).join(' | '));
  } catch (err) {
    check(`${name}: the check ran to its end`, false, String(err).split('\n')[0]);
  } finally {
    if (context) await context.close();
    await cap.close();
  }
}
// node tools/ui-check.mjs --stood [size ...] runs only this: the preloader that stands in index.html before the script
// is in, and its hand over to the interface. The page's script is held back at the door; the standing preloader is
// measured (every piece and every bulb, to a hundredth of a px) and each of its nodes is marked; the script is let in;
// once the interface is mounted round it the same pieces are measured again and the marks are looked for. The page is
// opened with ?loader=0, so it is held at 0 after the hand over as it stood before it. Every frame the page draws
// from its first on is written down by the page itself, for the title's width and for a frame without a preloader.
// Last, a page the interface is not mounted on (mode=capture) is opened the same way: no preloader stands there.
const STOOD_APART_PX = 0.05;
// How long the standing preloader is waited for with the script held at the door. It is in the page's own bytes, so it is
// there at the first paint or not at all; a short wait keeps a red reading inside one hold of the browser.
const STOOD_WAIT_MS = 6000;
// How long each face is held back in this check, so that the frames before the faces are in can be read.
const STOOD_FACE_HOLD_MS = 500;
async function stoodSeen(names) {
  const n2 = (v) => v.toFixed(2);
  const { chromium } = await import('playwright');
  const { serveDist } = await import('./lib/browser.mjs');
  const site = await serveDist();
  const browser = await chromium.launch({
    channel: 'chromium',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--hide-scrollbars'],
  });
  const open = async (width, height, query) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    let letIn;
    const door = new Promise((ok) => { letIn = ok; });
    await page.route(/\/assets\/index-[^/]+\.js$/, async (route) => { await door; await route.continue(); });
    // The faces are held a while, so frames are drawn before they are in: the ground and the strand, and no word.
    await page.route(/\.woff2$/, async (route) => { await new Promise((ok) => setTimeout(ok, STOOD_FACE_HOLD_MS)); await route.continue(); });
    await page.addInitScript(() => {
      const frames = [];
      window.__STOOD = frames;
      const box = (el) => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 100) / 100).join(' '); };
      const tick = () => {
        const l = document.getElementById('loader');
        const h1 = l?.querySelector('h1');
        const strand = l?.querySelector('#strand');
        frames.push({
          loader: !!l && getComputedStyle(l).display !== 'none',
          mounted: !!document.querySelector('#app > #panel'),
          title: h1 && getComputedStyle(h1).visibility === 'visible' ? box(h1) : null,
          // Every piece that holds a word: its size where it is drawn, null where it is not.
          words: l ? Object.fromEntries(['.ov', 'h1', '.pct', '.st', '.tip'].map((sel) => { const el = l.querySelector(sel); return [sel, el && getComputedStyle(el).visibility === 'visible' ? `${box(el).split(' ').slice(2).join(' by ')} "${el.textContent}"` : null]; })) : null,
          four: ["300 1em 'Boska'", "300 1em 'Satoshi'", "500 1em 'Satoshi'", "400 1em 'Satoshi'"].every((face) => document.fonts.check(face)),
          strand: strand ? box(strand) : null,
          pct: l?.querySelector('#pct')?.textContent ?? null,
        });
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.goto(`${site.url}?${query}`, { waitUntil: 'commit' });
    return { page, errors, letIn };
  };
  const frames = (page, n) => page.evaluate((count) => new Promise((ok) => { const step = (k) => (k ? requestAnimationFrame(() => step(k - 1)) : ok()); step(count); }), n);
  // Run in the page: every piece of the preloader with its box, its type and its mark.
  const read = (mark) => {
    const loader = document.getElementById('loader');
    if (!loader) return null;
    const named = ['#loader', '.bg', '.veil', '.ld', '.ov', 'h1', '#strand', '#strand > svg', '#strand > svg path', '.star', '.pct', '#pct', '.pct small', '#status', '.tip'];
    const pieces = [];
    const take = (name, el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (mark) el.__stood = name;
      pieces.push({ name, box: [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 100) / 100), type: `${cs.fontFamily.split(',')[0]} ${cs.fontWeight} ${Math.round(parseFloat(cs.fontSize) * 100) / 100}px ${cs.color}`, marked: el.__stood === name });
    };
    for (const sel of named) { const el = sel === '#loader' ? loader : loader.querySelector(sel); if (el) take(sel, el); }
    [...loader.querySelectorAll('.bulb')].forEach((el, i) => take(`bulb ${i + 1}`, el));
    [...loader.querySelectorAll('.bulb i')].forEach((el, i) => take(`glass ${i + 1}`, el));
    const app = document.getElementById('app');
    return {
      pieces,
      shown: getComputedStyle(loader).display,
      mounted: !!document.querySelector('#app > #panel'),
      layout: `${app?.dataset.layout ?? ''} ${app?.dataset.size ?? ''}`.trim(),
      rem: document.documentElement.style.fontSize,
      pct: loader.querySelector('#pct')?.textContent ?? null,
      status: loader.querySelector('#status')?.textContent ?? null,
      lit: loader.querySelectorAll('.bulb.on, .star.on').length,
      bulbs: loader.querySelectorAll('.bulb').length,
      title: getComputedStyle(loader.querySelector('h1')).visibility,
      faces: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replace(/['"]/g, '')} ${f.weight}`).sort().join(', '),
      loaders: document.querySelectorAll('#loader').length,
      apps: document.querySelectorAll('#app').length,
      kept: document.querySelectorAll('template').length,
    };
  };
  try {
    for (const name of names) {
      const [width, height] = SIZES[name];
      const at = `${name} ${width} by ${height}`;
      const { page, errors, letIn } = await open(width, height, 'loader=0&look=plain');
      let before = null;
      try {
        await page.waitForFunction(() => { const l = document.getElementById('loader'); return !!l && getComputedStyle(l).display !== 'none' && !document.getElementById('app').dataset.title && !document.getElementById('app').dataset.words; }, null, { timeout: STOOD_WAIT_MS });
        await page.evaluate(() => document.fonts.ready);
        await frames(page, 3);
        before = await page.evaluate(read, true);
      } catch (err) {
        before = null;
      }
      const stands = !!before && !before.mounted && before.shown === 'grid' && before.pct === '0' && before.lit === 0 && before.title === 'visible' && before.pieces[0].box.join(' ') === `0 0 ${width} ${height}`;
      check(
        `${name}: before the script is in the preloader stands, whole, at 0 with its first line and no bulb lit`,
        stands,
        before
          ? `${at}: the script held at the door; layout ${before.layout}, one rem ${before.rem}; the preloader ${before.pieces[0].box.slice(2).join(' by ')} px, "${before.pct}", "${before.status}", ${before.lit} of ${before.bulbs} bulbs and the star lit; the title ${before.title} in ${before.pieces.find((p) => p.name === 'h1').type}; faces in: ${before.faces}`
          : `${at}: with the script held at the door no preloader was in sight within ${STOOD_WAIT_MS / 1000} s`,
      );
      letIn();
      let after = null;
      try {
        await page.waitForFunction(() => !!document.querySelector('#app > #panel') && document.getElementById('pct')?.textContent === '0', null, { timeout: 120000 });
        await page.evaluate(() => document.fonts.ready);
        await frames(page, 3);
        after = await page.evaluate(read, false);
      } catch (err) {
        after = null;
      }
      const lost = after && before ? after.pieces.filter((p) => !p.marked).map((p) => p.name) : [];
      check(
        `${name}: the interface is mounted round the very nodes that stood: one preloader, none made again`,
        !!before && !!after && after.mounted && lost.length === 0 && after.pieces.length === before.pieces.length && after.loaders === 1 && after.apps === 1 && after.kept === 0,
        after && before
          ? `${at}: ${after.pieces.length - lost.length} of ${before.pieces.length} marked pieces are the same nodes after the hand over${lost.length ? ` (not the same: ${lost.slice(0, 6).join(', ')})` : ''}; ${after.loaders} preloader, ${after.apps} #app, ${after.kept} strand kept aside`
          : `${at}: ${before ? 'the interface was not mounted within 120 s' : 'nothing stood to take over'}`,
      );
      let far = 0;
      let farAt = '';
      const typed = [];
      if (before && after) {
        for (const b of before.pieces) {
          const a = after.pieces.find((p) => p.name === b.name);
          if (!a) continue;
          for (let i = 0; i < 4; i += 1) { const gap = Math.abs(a.box[i] - b.box[i]); if (gap > far) { far = gap; farAt = `${b.name} (${b.box.join(' ')} to ${a.box.join(' ')})`; } }
          if (a.type !== b.type) typed.push(`${b.name}: ${b.type} to ${a.type}`);
        }
      }
      check(
        `${name}: nothing of the preloader moves or changes size or type at the hand over`,
        !!before && !!after && far <= STOOD_APART_PX && typed.length === 0 && after.pct === before.pct && after.status === before.status && after.lit === before.lit && after.layout === before.layout && after.rem === before.rem,
        before && after
          ? `${at}: ${before.pieces.length} pieces measured before and after; farthest apart ${n2(far)} px${farAt ? ` at ${farAt}` : ''}, limit ${STOOD_APART_PX}; ${typed.length} changes of type${typed.length ? ` (${typed.slice(0, 3).join('; ')})` : ''}; after: "${after.pct}", "${after.status}", layout ${after.layout}, one rem ${after.rem}`
          : `${at}: not measured`,
      );
      const drawn = await page.evaluate(() => window.__STOOD);
      const from = drawn.findIndex((f) => f.loader);
      const seen = from < 0 ? [] : drawn.slice(from);
      const without = seen.filter((f) => !f.loader).length;
      const strands = [...new Set(seen.map((f) => f.strand))];
      // The words: none drawn before the four faces are in, all five first drawn in one frame, each at one size after.
      const WORDS = ['.ov', 'h1', '.pct', '.st', '.tip'];
      const worded = seen.filter((f) => f.words && WORDS.some((w) => f.words[w]));
      const bare = seen.filter((f) => f.loader && f.words && WORDS.every((w) => !f.words[w])).length;
      const early = worded.filter((f) => !f.four).length;
      const part = worded.filter((f) => WORDS.some((w) => !f.words[w])).length;
      // One size for one text: the number and the line change their words once the interface is mounted, and with them their width.
      const sizes = WORDS.map((w) => [...new Set(worded.map((f) => f.words[w]).filter(Boolean))]);
      const textOf = (v) => v.slice(v.indexOf('"'));
      const moved = WORDS.filter((w, i) => sizes[i].length === 0 || new Set(sizes[i].map(textOf)).size !== sizes[i].length);
      check(
        `${name}: in every drawn frame from the first the preloader is there; the ground and the strand are drawn first, then every word in one frame, none before its four faces are in, and no word (while its text is the same) or the strand changes size after`,
        from >= 0 && without === 0 && strands.length === 1 && seen.some((f) => f.mounted) && bare > 0 && worded.length > 0 && early === 0 && part === 0 && moved.length === 0,
        `${at}: ${seen.length} frames drawn from the first with a preloader (${seen.filter((f) => !f.mounted).length} before the interface was mounted, ${seen.filter((f) => f.mounted).length} after); ${without} without a preloader; faces held ${STOOD_FACE_HOLD_MS} ms: ${bare} frames with the ground and the strand and no word, ${worded.length} with words; ${early} with a word and the four faces not in; ${part} with some words and not all; sizes ${WORDS.map((w, i) => `${w} ${sizes[i].join(' and ') || 'never'}`).join(', ')}; the strand at ${strands.length} box${strands.length === 1 ? '' : 'es'}`,
      );
      check(`${name}: no page error`, errors.length === 0, `${at}: ${errors.length} errors${errors.length ? `: ${errors.slice(0, 2).join(' | ').slice(0, 200)}` : ''}`);
      await page.close();
    }
    // A page the interface is not mounted on has no preloader, before the script or after it.
    {
      const [width, height] = SIZES.laptop;
      const { page, letIn } = await open(width, height, 'mode=capture');
      await page.waitForFunction(() => document.readyState !== 'loading', null, { timeout: 20000 });
      await frames(page, 3);
      const before = await page.evaluate(() => ({ app: document.querySelectorAll('#app').length, loader: document.querySelectorAll('#loader').length, kept: document.querySelectorAll('template').length, rem: document.documentElement.style.fontSize }));
      letIn();
      await page.waitForFunction(() => !!window.__CTB, null, { timeout: 120000 });
      await page.evaluate(() => window.__CTB.ready);
      const after = await page.evaluate(() => ({ app: document.querySelectorAll('#app').length, loader: document.querySelectorAll('#loader').length }));
      const drawn = await page.evaluate(() => window.__STOOD);
      check(
        'a page the interface is not mounted on (mode=capture) has no preloader in any frame',
        before.app === 0 && before.loader === 0 && before.kept === 0 && before.rem === '' && after.loader === 0 && drawn.every((f) => !f.loader),
        `laptop ${width} by ${height}: with the script held at the door ${before.app} #app, ${before.loader} preloader, ${before.kept} strand kept aside, the root's type size "${before.rem}"; once the page is ready ${after.app} #app, ${after.loader} preloader; ${drawn.filter((f) => f.loader).length} of ${drawn.length} drawn frames with a preloader`,
      );
      await page.close();
    }
  } finally {
    await browser.close();
    await site.close();
  }
}

if (process.argv.includes('--stood')) {
  const asked = process.argv.slice(process.argv.indexOf('--stood') + 1).filter((a) => a in SIZES);
  await stoodSeen(asked.length ? asked : Object.keys(SIZES));
  finish();
}

// The preloader under a slowed line (row E of the lead's ruling of 12:47 PM MT, Dec 12, 2026). The marks are named
// here and ruled by the lead. The line's speed is the one the first reading was taken at: 1.6 Mbit a second down.
const SLOW_LINE = { down: 200000, up: 93750, latency: 150 };
// The preloader is in a made frame no later than this after the browser's first paint: the first thing seen is it.
const SLOW_STAND_MS = 100;
// Text files go over the line gzipped in the packed case, as the host sends them. The faces are packed already.
const SLOW_PACKED = new Set(['.html', '.js', '.css', '.json', '.svg']);
// On the address of the real room each light sheet is held this long before it is let on to the line, so the light
// comes after the faces and the first frames: a page that does not wait for it shows a number past its mark.
const SLOW_LIGHT_HOLD_MS = 8000;
// How long one case is watched for its preloader to go. A sitting on a loaded machine reached 100 at 34.09 s where
// the others took near 22 s (MEASURED by the lead, Dec 13, 2026), so the watch is long and the time taken is printed:
// a slow sitting shows as a number and not as a red line.
const SLOW_WATCH_MS = 120000;

async function slowSeen(names, cases, room = false) {
  const { chromium } = await import('playwright');
  const { dist } = await import('./lib/browser.mjs');
  const { createServer } = await import('node:http');
  const { gzipSync } = await import('node:zlib');
  const { readFile, stat } = await import('node:fs/promises');
  const { join, normalize, extname, sep } = await import('node:path');
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
  const serve = async (packed, sent) => {
    const server = createServer(async (req, res) => {
      try {
        const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        let file = normalize(join(dist, path));
        if (file !== dist && !file.startsWith(dist + sep)) { res.writeHead(403).end(); return; }
        if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
        const raw = await readFile(file);
        const pack = packed && SLOW_PACKED.has(extname(file));
        const body = pack ? gzipSync(raw, { level: 6 }) : raw;
        sent.push({ name: file.slice(file.lastIndexOf(sep) + 1), raw: raw.length, line: body.length });
        res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store', 'content-length': body.length, ...(pack ? { 'content-encoding': 'gzip' } : {}) });
        res.end(body);
      } catch {
        res.writeHead(404).end('not found');
      }
    });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    return { url: `http://127.0.0.1:${server.address().port}/`, close: () => new Promise((ok) => server.close(ok)) };
  };
  // The six lines and the last word, read from the interface's own copy.
  const copyText = readFileSync('src/ui/copy.ts', 'utf8');
  const stages = [...copyText.matchAll(/\{ from: (\d+), text: '([^']+)' \}/g)].map((m) => ({ from: Number(m[1]), text: m[2] }));
  const readyWord = /ready: '([^']+)'/.exec(copyText)?.[1] ?? '';
  const lineOf = (n) => (n >= 100 ? readyWord : stages.reduce((text, s) => (n >= s.from ? s.text : text), stages[0]?.text ?? ''));
  // The marks and the time of one bulb, read from the page's own source (src/ui/loader.ts).
  const loaderText = readFileSync('src/ui/loader.ts', 'utf8');
  const marksText = /LOAD_MARKS[^=]*= \{([^}]*)\}/.exec(loaderText)?.[1] ?? '';
  const MARK = Object.fromEntries([...marksText.matchAll(/(\w+): (\d+)/g)].map((m) => [m[1], Number(m[2])]));
  const BULB = Number(/BULB_MS = (\d+)/.exec(loaderText)?.[1] ?? NaN);
  // The address: the plain one, where the page draws the stand-in room and asks for no light sheet, or the one that
  // builds the real living room and its four sheets.
  // THE FLIP (decision (336)): the plain one says look=plain, so it stays the stand-ins when a page with no look word opens real.
  const query = room ? '?look=room' : '?look=plain';
  const where = room ? 'address ?look=room' : 'the plain address, ?look=plain';
  const browser = await chromium.launch({
    channel: 'chromium',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--hide-scrollbars'],
  });
  try {
    for (const name of names) {
      for (const packed of cases) {
        const [width, height] = SIZES[name];
        const at = `${name} ${width} by ${height}, bytes ${packed ? 'packed' : 'not packed'}, ${where}`;
        const sent = [];
        const site = await serve(packed, sent);
        const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e)));
        page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: SLOW_LINE.latency, downloadThroughput: SLOW_LINE.down, uploadThroughput: SLOW_LINE.up });
        if (room) await page.route(/living-light-[^/]*\.png$/, async (route) => { await new Promise((ok) => setTimeout(ok, SLOW_LIGHT_HOLD_MS)); await route.continue().catch(() => null); });
        // Every light sheet the page asks for, and whether it has ended: one still on its way when the preloader has
        // gone is in no list the page keeps.
        const lights = [];
        page.on('request', (r) => { if (/living-light-[^/]*\.png$/.test(r.url())) lights.push({ r, ended: false }); });
        const ended = (r) => { const l = lights.find((x) => x.r === r); if (l) l.ended = true; };
        page.on('requestfinished', ended);
        page.on('requestfailed', ended);
        await page.addInitScript(() => {
          const log = [];
          let last = '';
          let frames = 0;
          // What the page sets on the preloader, at every change and not only in the frames made: on a machine whose
          // frames are long a value can come and go between two of them.
          const sets = [];
          let lastSet = '';
          // What the room tells of its own loads (decision (819): the event ctb:room-loading, `done` things of `of`),
          // by the same clock. Heard here before the page hears it: this script is in before the page's.
          const counts = [];
          window.addEventListener('ctb:room-loading', (told) => {
            const d = told.detail ?? {};
            counts.push({ t: Math.round(performance.now() * 10) / 10, done: d.done, of: d.of });
          });
          window.__SLOW = { log, sets, counts, frames: () => frames };
          new MutationObserver(() => {
            const l = document.getElementById('loader');
            if (!l) return;
            const now = {
              out: l.classList.contains('out'),
              mounted: !!document.querySelector('#app > #panel'),
              pct: l.querySelector('#pct')?.textContent ?? null,
              lit: l.querySelectorAll('.bulb.on').length,
              bulbs: l.querySelectorAll('.bulb').length,
              star: !!l.querySelector('.star.on'),
              status: l.querySelector('#status')?.textContent ?? null,
              faces: [...document.fonts].filter((f) => f.status === 'loaded').length,
            };
            const s = JSON.stringify(now);
            if (s !== lastSet) { lastSet = s; sets.push({ t: Math.round(performance.now() * 10) / 10, ...now }); }
          }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
          const box = (el) => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 100) / 100).join(' '); };
          const tick = () => {
            frames += 1;
            const app = document.getElementById('app');
            const l = document.getElementById('loader');
            const shown = !!l && getComputedStyle(l).display !== 'none';
            const h1 = l?.querySelector('h1');
            const strand = l?.querySelector('#strand');
            const now = {
              loader: !l ? 'none' : !shown ? 'not drawn' : l.classList.contains('out') ? 'fading' : 'there',
              gone: !!app && !!app.querySelector('#panel') && !l,
              mounted: !!document.querySelector('#app > #panel'),
              pct: shown ? (l.querySelector('#pct')?.textContent ?? null) : null,
              lit: shown ? l.querySelectorAll('.bulb.on').length : null,
              bulbs: shown ? l.querySelectorAll('.bulb').length : null,
              star: shown ? !!l.querySelector('.star.on') : null,
              status: shown ? (l.querySelector('#status')?.textContent ?? null) : null,
              // Every piece that holds a word: its size where it is drawn, null where it is not.
              words: shown ? Object.fromEntries(['.ov', 'h1', '.pct', '.st', '.tip'].map((sel) => { const el = l.querySelector(sel); return [sel, el && getComputedStyle(el).visibility === 'visible' ? `${box(el).split(' ').slice(2).join(' by ')} "${el.textContent}"` : null]; })) : null,
              four: ["300 1em 'Boska'", "300 1em 'Satoshi'", "500 1em 'Satoshi'", "400 1em 'Satoshi'"].every((face) => document.fonts.check(face)),
              strand: shown && strand ? box(strand) : null,
              faces: [...document.fonts].filter((f) => f.status === 'loaded').length,
            };
            const s = JSON.stringify(now);
            if (s !== last) { last = s; log.push({ t: Math.round(performance.now()), ...now }); }
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
        const t0 = Date.now();
        const going = page.goto(`${site.url}${query}`, { waitUntil: 'commit' }).catch(() => null);
        let gone = false;
        while (!gone && Date.now() - t0 < SLOW_WATCH_MS) {
          await new Promise((ok) => setTimeout(ok, 400));
          try { gone = await page.evaluate(() => { const log = window.__SLOW?.log ?? []; return log.length > 0 && log[log.length - 1].gone; }); } catch { gone = false; }
        }
        const watched = Date.now() - t0;
        await going;
        const onWay = lights.filter((l) => !l.ended).length;
        let res = null;
        try {
          res = await page.evaluate(() => ({
            log: window.__SLOW.log,
            sets: window.__SLOW.sets,
            counts: window.__SLOW.counts,
            frames: window.__SLOW.frames(),
            paint: Math.round(performance.getEntriesByType('paint').find((p) => p.name === 'first-paint')?.startTime ?? -1),
            files: performance.getEntriesByType('resource').map((r) => ({ name: r.name.replace(/^.*\//, ''), start: Math.round(r.startTime), end: Math.round(r.responseEnd) })),
          }));
        } catch { res = null; }
        await page.close();
        await site.close();
        const ms = (v) => (v === null || v === undefined || v < 0 ? 'never' : `${(v / 1000).toFixed(2)} s`);
        const log = res?.log ?? [];
        const first = log.find((f) => f.loader === 'there');
        const mount = log.find((f) => f.mounted);
        const end = log.find((f) => f.gone);
        const script = res?.files.find((f) => /^index-.*\.js$/.test(f.name));
        const onLine = sent.find((f) => /^index-.*\.js$/.test(f.name));
        const before = log.filter((f) => f.loader === 'there' && !f.mounted);
        // Before the mount the standing preloader shows 0 until the script is in, and never more than the script's mark.
        const scriptIn = script ? script.end : Infinity;
        const stands = !!res && res.paint >= 0 && !!first && first.t <= res.paint + SLOW_STAND_MS && before.length > 0
          && before.every((f) => Number(f.pct) <= MARK.script && (f.t >= scriptIn || (f.pct === '0' && f.lit === 0 && f.status === lineOf(0))));
        check(
          `${name}, ${packed ? 'packed' : 'not packed'}: under the slowed line the preloader stands within ${SLOW_STAND_MS} ms of the first paint, at 0 with its first line until the script is in and at no more than ${MARK.script} until the interface is mounted`,
          stands,
          res
            ? `${at}: ${SLOW_LINE.down} bytes a second down, ${SLOW_LINE.latency} ms; first paint ${ms(res.paint)}; the preloader in a made frame from ${ms(first?.t)}${first && res.paint >= 0 ? ` (${first.t - res.paint} ms from the first paint, limit ${SLOW_STAND_MS})` : ''}; before the mount ${before.length} changes, numbers ${[...new Set(before.map((f) => f.pct))].join(', ') || 'none'}; the script ${onLine ? `${onLine.line} bytes on the line of ${onLine.raw}` : 'not sent'}${script ? `, ${ms(script.start)} to ${ms(script.end)}` : ''}; mounted ${ms(mount?.t)}; gone ${ms(end?.t)}; ${res.frames} frames made`
            : `${at}: the page gave no reading`,
        );
        // Mark 4: every word of the standing form. None is drawn before the four faces have settled; all five are first
        // drawn in one frame; no word changes its size while its text is the same.
        const WORDS = ['.ov', 'h1', '.pct', '.st', '.tip'];
        const textOf = (v) => v.slice(v.indexOf('"'));
        const there = log.filter((f) => f.words);
        const worded = there.filter((f) => WORDS.some((w) => f.words[w]));
        const bare = there.filter((f) => WORDS.every((w) => !f.words[w]));
        const early = worded.filter((f) => !f.four);
        const part = worded.filter((f) => WORDS.some((w) => !f.words[w]));
        const sizes = WORDS.map((w) => [...new Set(worded.map((f) => f.words[w]).filter(Boolean))]);
        const moved = WORDS.filter((w, i) => sizes[i].length === 0 || new Set(sizes[i].map(textOf)).size !== sizes[i].length);
        const strands = [...new Set(log.filter((f) => f.strand !== null).map((f) => f.strand))];
        check(
          `${name}, ${packed ? 'packed' : 'not packed'}: every word of the standing form is first drawn in one frame, none before the four faces have settled, and no word changes size while its text is the same; the strand keeps one box`,
          worded.length > 0 && early.length === 0 && part.length === 0 && moved.length === 0 && strands.length === 1,
          `${at}: the ground and the strand drawn from ${ms(there[0]?.t)}${bare.length ? ' with no word' : ' (no frame without words)'}; the words from ${ms(worded[0]?.t)}; ${early.length} changes with a word drawn and the four faces not in${early.length ? ` (first at ${ms(early[0].t)})` : ''}; ${part.length} with some words and not all; ${moved.length} words that changed size with the same text${moved.length ? ` (${moved.map((w) => `${w} ${sizes[WORDS.indexOf(w)].join(' and ') || 'never drawn'}`).join(', ')})` : ''}; the title ${sizes[1].join(' and ') || 'never drawn'}; the strand at ${strands.length} box${strands.length === 1 ? '' : 'es'}${strands.length ? ` (${strands[0]})` : ''}`,
        );
        // The marks (src/ui/loader.ts), each read here from what the page shows from outside: above 0 only once the
        // script is in, above the script's mark only once the interface is mounted, above the mount's only once every
        // face is in, above the faces' only as far as the room's count of its loads allows (the law restated below),
        // at the light's mark only once every light sheet the page asked for has ended. The number never
        // goes back; the bulbs lit and the number are one value (some value has that many whole bulbs and that whole
        // per cent); no bulb is lit before its time by the clock; the star is lit only at 100; the line is the
        // number's own; and where the preloader begins to go it reads 100 and the ready word. Read from every value
        // the page sets, which is more than the frames made show.
        const sets = (res?.sets ?? []).filter((f) => f.pct !== null && f.bulbs > 0);
        const sheets = (res?.files ?? []).filter((f) => /^living-light-.*\.png$/.test(f.name));
        const lightIn = sheets.length ? Math.max(...sheets.map((f) => f.end)) : -Infinity;
        const past = [];
        let high = -1;
        // THE LAW FOR THE ROOM, RESTATED (decisions (819), (827) point 1, (894), (895)): a number past the faces' mark
        // is right where it stands for loads the room has counted in, a share of the way to one under the light's
        // mark; the light's own mark is never set before the last light sheet has ended. The old law, that no number
        // past the faces' mark is set before then, held until the room told its count and is withdrawn.
        const counts = res?.counts ?? [];
        if (onWay > 0 && sets.some((f) => Number(f.pct) >= MARK.light)) past.push(`${onWay} of ${lights.length} light sheets still on their way when the preloader had gone, and the light's mark ${MARK.light} was set`);
        for (const f of sets) {
          const n = Number(f.pct);
          if (!Number.isFinite(n)) { past.push(`${ms(f.t)}: "${f.pct}" is no number`); continue; }
          if (n > 0 && f.t < scriptIn) past.push(`${ms(f.t)}: ${n} before the script is in (${ms(script?.end)})`);
          if (n > MARK.script && !f.mounted) past.push(`${ms(f.t)}: ${n} before the interface is mounted`);
          if (n > MARK.built && f.faces < 6) past.push(`${ms(f.t)}: ${n} with ${f.faces} of 6 faces in`);
          const room = numberPastRoom(n, f.t, counts, MARK, lightIn);
          if (room) past.push(`${ms(f.t)}: ${room}${n >= MARK.light ? ` (${ms(lightIn)})` : ''}`);
          if (n < high) past.push(`${ms(f.t)}: ${n} after ${high}`);
          if (!((f.lit * 100) / f.bulbs < n + 1 && ((f.lit + 1) * 100) / f.bulbs > n)) past.push(`${ms(f.t)}: ${f.lit} of ${f.bulbs} bulbs lit at ${n}`);
          // A bulb takes its time by the clock from the script's end, with one bulb free where a travel begins (five
          // at most). The time of a value set inside a long turn of the page is read late here, so no closer bound
          // is sound from outside; the clock by hand in tests/ui-loader.test.ts reads the pace bulb by bulb.
          if (f.lit > 0 && f.lit > Math.floor((f.t - scriptIn) / BULB) + 5) past.push(`${ms(f.t)}: ${f.lit} bulbs lit ${Math.round(f.t - scriptIn)} ms after the script was in`);
          if (f.star !== (n >= 100)) past.push(`${ms(f.t)}: the star ${f.star ? 'lit' : 'unlit'} at ${n}`);
          if (f.status !== lineOf(n)) past.push(`${ms(f.t)}: "${f.status}" at ${n}`);
          high = Math.max(high, n);
        }
        // The opening waits for the travel: where the preloader begins to go it reads 100 and the ready word.
        const goes = sets.find((f) => f.out);
        const whole = !!goes && goes.pct === '100' && goes.status === readyWord && goes.star === true && goes.lit === goes.bulbs;
        const full = sets.find((f) => f.pct === '100');
        const lit1 = sets.find((f) => f.lit > 0);
        const stops = [MARK.script, MARK.built, MARK.faces, MARK.light].map((m) => { const on = sets.filter((f) => Number(f.pct) === m); return `${m} ${on.length ? `from ${ms(on[0].t)}` : 'not set'}`; }).join(', ');
        const seen = [...new Set(log.filter((f) => f.pct !== null && f.loader === 'there').map((f) => f.pct))];
        check(
          `${name}, ${packed ? 'packed' : 'not packed'}: no number is set past a reached mark or past the room's count, the bulbs, the star and the line are the number's own, no bulb is lit before its ${BULB} ms from the script's end, and the preloader goes only from 100 and the ready word`,
          sets.length > 0 && past.length === 0 && whole && Number.isFinite(BULB) && Object.keys(MARK).length === 5,
          `${at}: the page took ${ms(full?.t)} to reach 100 and ${ms(end?.t)} until the preloader had gone, watched ${(watched / 1000).toFixed(1)} s of ${SLOW_WATCH_MS / 1000}${gone ? '' : ' (THE WATCH ENDED BEFORE THE PRELOADER HAD GONE)'}; ${[...new Set(sets.map((f) => f.pct))].length} numbers set, ${[...new Set(sets.map((f) => f.pct))].join(' ') || 'none'}; of them in a made frame before it goes: ${seen.join(' ') || 'none'}; the marks ${stops}; the first bulb lit ${ms(lit1?.t)}, 100 from ${ms(full?.t)}; ${lights.length} light sheets asked for${sheets.length ? ` and held ${SLOW_LIGHT_HOLD_MS} ms each, the last ended ${ms(lightIn)}, the first number past ${MARK.faces} set ${ms(sets.find((f) => Number(f.pct) > MARK.faces)?.t)}` : ''}; the room told ${counts.length} counts${counts.length ? `, the last ${String(counts[counts.length - 1].done)} of ${String(counts[counts.length - 1].of)} at ${ms(counts[counts.length - 1].t)}, the light's mark ${MARK.light} first set ${ms(sets.find((f) => Number(f.pct) >= MARK.light)?.t)}` : ''}; ${past.length} past a mark or past the room's count${past.length ? ` (${past.slice(0, 3).join('; ')})` : ''}; where it begins to go (${ms(goes?.t)}${goes && full ? `, ${Math.round(goes.t - full.t)} ms after 100` : ''}) it reads "${goes?.pct ?? ''}" and "${goes?.status ?? ''}", ${goes?.lit ?? '?'} of ${goes?.bulbs ?? '?'} bulbs, the star ${goes?.star ? 'lit' : 'unlit'}`,
        );
        check(`${name}, ${packed ? 'packed' : 'not packed'}: no page error under the slowed line`, errors.length === 0, `${at}: ${errors.length} errors${errors.length ? ` (${errors[0].slice(0, 160)})` : ''}`);
      }
    }
  } finally {
    await browser.close();
  }
}

if (process.argv.includes('--slow')) {
  const rest = process.argv.slice(process.argv.indexOf('--slow') + 1);
  const asked = rest.filter((a) => a in SIZES);
  const cases = rest.includes('packed') ? [true] : rest.includes('unpacked') ? [false] : [true, false];
  // "room": the address that builds the real living room and asks for its four light sheets (?look=room).
  await slowSeen(asked.length ? asked : ['laptop', 'phone'], cases, rest.includes('room'));
  finish();
}

if (process.argv.includes('--hover')) {
  const half = process.argv[process.argv.indexOf('--hover') + 1];
  await hoverSeen(half === 'mouse' || half === 'touch' ? half : '');
  finish();
}

// node tools/ui-check.mjs --notice width [size ...] runs only this. Every notice is as wide as its own line, up to its
// room less 2 rem, and stands in the middle of its room: the window, or beside a panel the part of it right of the panel. Each notice of src/ui/copy.ts is put into the notice's box the way the
// mount puts it (its words, and for the link shown its field) at each size, and its box is read: its width beside the
// width of its line unbroken, its lines, its place, and the field inside the box. A picture of the longest at the
// phone size goes to out/work/ui/notice/.
async function noticeWidth(sizes) {
  const src = readFileSync('src/ui/copy.ts', 'utf8');
  const word = (key) => new RegExp(`\\b${key}: (?:'([^']+)'|"([^"]+)")`).exec(src)?.slice(1).find(Boolean) ?? '';
  const NOTICES = [
    { key: 'linkCopied', short: true },
    { key: 'photoSaved', short: true },
    { key: 'treeFull' },
    { key: 'noRoom' },
    { key: 'lightFailed' },
    { key: 'linkShown', link: 'https://christmas-tree-builder.example/?look=room#d=' + 'k7Qm2xZp'.repeat(14) },
  ].map((n) => ({ ...n, words: word(n.key) }));
  check('the notice\'s width: the words of every notice are read from src/ui/copy.ts', NOTICES.every((n) => n.words.length > 0), NOTICES.map((n) => `${n.key} "${n.words}"`).join('; '));
  mkdirSync('out/work/ui/notice', { recursive: true });
  for (const size of sizes) {
    const [width, height] = SIZES[size];
    const name = `the notice's width at ${size} ${width} by ${height}`;
    const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
    try {
      const page = cap.page;
      await loaderGone(page);
      // The page's first frames after it opens can each take seconds on this machine, and a notice comes up on the
      // page's frames. The notices are read once frames come: three in a row under a second each, 30 s at most.
      const calm = await page.evaluate(async () => {
        const began = performance.now();
        let last = began;
        let run = 0;
        while (run < 3 && performance.now() - began < 30000) {
          const now = await new Promise((ok) => requestAnimationFrame(() => ok(performance.now())));
          run = now - last < 1000 ? run + 1 : 0;
          last = now;
        }
        return { ok: run >= 3, ms: Math.round(performance.now() - began) };
      });
      const rows = [];
      for (const n of NOTICES) {
        rows.push(await page.evaluate(async (n) => {
          const t = document.getElementById('toast');
          const esc = (v) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
          t.innerHTML = esc(n.words) + (n.link ? `<input type="text" readonly value="${esc(n.link)}" aria-label="${esc(n.words)}">` : '');
          t.classList.add('show');
          // Its coming up runs on the page's frames, which the scene can make long: wait for it to end, 20 s at most.
          const began = performance.now();
          while (getComputedStyle(t).opacity !== '1' && performance.now() - began < 20000) await new Promise((ok) => requestAnimationFrame(ok));
          const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
          // Its room: the window, or beside a panel the part of the window right of the panel.
          const from = document.getElementById('app').dataset.layout === 'sheet' ? 0 : document.getElementById('panel').getBoundingClientRect().right;
          // The line unbroken: the box with no limit on its width, read and put back.
          t.style.width = 'max-content';
          t.style.maxWidth = 'none';
          t.style.whiteSpace = 'nowrap';
          const own = t.getBoundingClientRect().width;
          t.style.width = '';
          t.style.maxWidth = '';
          t.style.whiteSpace = '';
          const b = t.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(t.firstChild);
          const lines = new Set([...range.getClientRects()].map((q) => Math.round(q.top))).size;
          const f = t.querySelector('input')?.getBoundingClientRect() ?? null;
          const two = (v) => Math.round(v * 100) / 100;
          return {
            key: n.key, short: !!n.short, own: two(own), width: two(b.width), left: two(b.left), right: two(b.right), top: two(b.top), height: two(b.height), lines,
            room: two(innerWidth - from - 2 * rem), from: two(from), window: innerWidth, shown: getComputedStyle(t).opacity,
            field: f ? { left: two(f.left), right: two(f.right), top: two(f.top), bottom: two(f.bottom), inside: f.left >= b.left - 0.5 && f.right <= b.right + 0.5 && f.top >= b.top - 0.5 && f.bottom <= b.bottom + 0.5 } : null,
          };
        }, n));
        if (size === 'phone' && n.key === 'lightFailed') await page.screenshot({ path: 'out/work/ui/notice/phone-failed-light.png' });
        if (size === 'phone' && n.key === 'linkShown') await page.screenshot({ path: 'out/work/ui/notice/phone-link-shown.png' });
      }
      await page.evaluate(() => document.getElementById('toast').classList.remove('show'));
      const room = rows[0].room;
      const say = (r) => `${r.key} ${r.width} px (its line ${r.own} px, ${r.lines} line${r.lines === 1 ? '' : 's'}, left ${r.left}${r.shown === '1' ? '' : `, opacity ${r.shown}`})`;
      check(`${name}: every notice is shown, no wider than its room less 2 rem (${room} px), and stands in the middle of its room`,
        rows.every((r) => r.shown === '1' && r.width <= r.room + 0.5 && Math.abs((r.left + r.right) / 2 - (r.from + r.window) / 2) <= 0.5), `its room ${rows[0].from} to ${rows[0].window}; ${rows.map(say).join('; ')}; frames came ${calm.ok ? '' : 'not '}evenly ${calm.ms} ms after the page opened`);
      const fits = rows.filter((r) => r.own <= r.room + 0.01);
      check(`${name}: every notice whose line fits in its room less 2 rem is as wide as its own line, on one line`,
        fits.every((r) => Math.abs(r.width - r.own) <= 0.5 && r.lines === 1), `${fits.length} of ${rows.length} fit: ${fits.map(say).join('; ')}`);
      const long = rows.filter((r) => r.own > r.room + 0.01);
      check(`${name}: a notice whose line does not fit takes the whole of its room less 2 rem and breaks into two lines or fewer`,
        long.every((r) => Math.abs(r.width - r.room) <= 0.5 && r.lines <= 2), long.length ? long.map(say).join('; ') : 'none: every line fits');
      const shorts = rows.filter((r) => r.short);
      check(`${name}: the two short notices are as wide as their own lines`, shorts.length === 2 && shorts.every((r) => Math.abs(r.width - r.own) <= 0.5 && r.lines === 1), shorts.map(say).join('; '));
      const link = rows.find((r) => r.field);
      check(`${name}: the field of the link shown is inside the notice's box`, !!link && link.field.inside, link ? `box ${link.left} to ${link.right}, field ${link.field.left} to ${link.field.right}; the box ${link.width} px wide, ${link.height} px tall` : 'no field');
      check(`${name}: the page raised no error`, cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
    } catch (err) {
      check(`${name}: the check ran to its end`, false, String(err).split('\n')[0]);
    } finally {
      await cap.close();
    }
  }
}

// node tools/ui-check.mjs --notice place [size ...] runs only this, at the three sizes where a panel stands beside the
// scene unless sizes are named. Each notice of src/ui/copy.ts is put into the notice's box the way the mount puts it and
// its box is read beside the panel's, the hint's and the count's at the foot: no notice lies over the panel, each is as
// wide as its own line and stands in the middle of the part of the window right of the panel, and each is clear of the
// hint and of the count. In photo mode, where no panel stands, the notice keeps the window's middle.
const WIDE_SIZES = ['desktop', 'laptop', 'tablet-landscape'];
async function noticePlace(sizes) {
  const src = readFileSync('src/ui/copy.ts', 'utf8');
  const word = (key) => new RegExp(`\\b${key}: (?:'([^']+)'|"([^"]+)")`).exec(src)?.slice(1).find(Boolean) ?? '';
  const NOTICES = ['linkCopied', 'photoSaved', 'treeFull', 'noRoom', 'lightFailed', 'linkShown']
    .map((key) => ({ key, words: word(key), link: key === 'linkShown' ? 'https://christmas-tree-builder.example/?look=room#d=' + 'k7Qm2xZp'.repeat(14) : '' }));
  check('the notice\'s place: the words of every notice are read from src/ui/copy.ts', NOTICES.every((n) => n.words.length > 0), NOTICES.map((n) => `${n.key} "${n.words}"`).join('; '));
  mkdirSync('out/work/ui/notice', { recursive: true });
  // The notice is put up as the mount puts it, waited for, and read with the boxes named.
  const put = (page, n, others) => page.evaluate(async ({ n, others }) => {
    const t = document.getElementById('toast');
    const esc = (v) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    t.innerHTML = esc(n.words) + (n.link ? `<input type="text" readonly value="${esc(n.link)}" aria-label="${esc(n.words)}">` : '');
    t.classList.add('show');
    // Its coming up and its rise run on the page's frames, which the scene can make seconds long on this machine: both
    // are waited for, 20 s at most, and the box is read at rest.
    const began = performance.now();
    const risen = () => getComputedStyle(t).opacity === '1' && ['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(getComputedStyle(t).transform);
    while (!risen() && performance.now() - began < 20000) await new Promise((ok) => requestAnimationFrame(ok));
    const two = (v) => Math.round(v * 100) / 100;
    t.style.width = 'max-content';
    t.style.maxWidth = 'none';
    t.style.whiteSpace = 'nowrap';
    const own = t.getBoundingClientRect().width;
    t.style.width = '';
    t.style.maxWidth = '';
    t.style.whiteSpace = '';
    const b = t.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(t.firstChild);
    const lines = new Set([...range.getClientRects()].map((q) => Math.round(q.top))).size;
    const beside = {};
    for (const [name, sel] of Object.entries(others)) {
      const el = document.querySelector(sel);
      const q = el?.getBoundingClientRect();
      const seen = !!q && q.width > 0 && q.height > 0 && getComputedStyle(el).visibility !== 'hidden';
      // How far apart the two boxes stand: the gap across and the gap up and down; they meet when both are under 0.
      beside[name] = seen ? { left: two(q.left), right: two(q.right), top: two(q.top), bottom: two(q.bottom), across: two(Math.max(b.left - q.right, q.left - b.right)), down: two(Math.max(b.top - q.bottom, q.top - b.bottom)) } : null;
    }
    return { key: n.key, shown: getComputedStyle(t).opacity, own: two(own), width: two(b.width), left: two(b.left), right: two(b.right), top: two(b.top), bottom: two(b.bottom), lines, window: innerWidth,
      rem: parseFloat(getComputedStyle(document.documentElement).fontSize), beside };
  }, { n, others });
  const meets = (q) => !!q && q.across < 0 && q.down < 0;
  for (const size of sizes) {
    const [width, height] = SIZES[size];
    const name = `the notice's place at ${size} ${width} by ${height}`;
    const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
    try {
      const page = cap.page;
      await loaderGone(page);
      await page.evaluate(async () => {
        const began = performance.now();
        let last = began;
        let run = 0;
        while (run < 3 && performance.now() - began < 30000) {
          const now = await new Promise((ok) => requestAnimationFrame(() => ok(performance.now())));
          run = now - last < 1000 ? run + 1 : 0;
          last = now;
        }
      });
      const layout = await page.evaluate(() => document.getElementById('app').dataset.layout);
      const rows = [];
      for (const n of NOTICES) {
        rows.push(await put(page, n, { panel: '#panel', hint: '#hint', count: '#hud-bl' }));
        if (size === 'tablet-landscape' && n.key === 'linkShown') await page.screenshot({ path: 'out/work/ui/notice/tablet-landscape-link-shown.png' });
      }
      await page.evaluate(() => document.getElementById('toast').classList.remove('show'));
      const panel = rows[0].beside.panel;
      check(`${name}: a panel stands beside the scene, with the hint and the count at the foot`, layout !== 'sheet' && rows.every((r) => r.shown === '1' && r.beside.panel && r.beside.hint && r.beside.count),
        `layout ${layout}; the panel ${panel ? `${panel.left} to ${panel.right}` : 'not seen'}; the hint ${rows[0].beside.hint ? 'seen' : 'not seen'}; the count ${rows[0].beside.count ? 'seen' : 'not seen'}`);
      check(`${name}: no notice's box meets the panel's`, rows.every((r) => r.beside.panel && !meets(r.beside.panel) && r.beside.panel.across >= 0),
        rows.map((r) => `${r.key} ${r.left} to ${r.right}, ${r.beside.panel ? `${r.beside.panel.across} px right of the panel` : 'no panel'}`).join('; '));
      const mid = panel ? (panel.right + rows[0].window) / 2 : 0;
      check(`${name}: every notice is as wide as its own line, on one line, in the middle of the part of the window right of the panel, 1 rem or more from the window's edge`,
        rows.every((r) => Math.abs(r.width - r.own) <= 0.5 && r.lines === 1 && Math.abs((r.left + r.right) / 2 - mid) <= 0.5 && r.right <= r.window - r.rem + 0.5),
        `the middle at ${Math.round(mid * 100) / 100}; ${rows.map((r) => `${r.key} ${r.width} px (its line ${r.own} px, ${r.lines} line${r.lines === 1 ? '' : 's'}, middle ${Math.round((r.left + r.right) * 50) / 100})`).join('; ')}`);
      check(`${name}: no notice's box meets the hint's or the count's at the foot`, rows.every((r) => r.beside.hint && r.beside.count && !meets(r.beside.hint) && !meets(r.beside.count)),
        rows.map((r) => `${r.key} ${r.beside.hint ? r.beside.hint.down : '?'} px above the hint, ${r.beside.count ? r.beside.count.down : '?'} px above the count`).join('; '));
      // Photo mode: no panel stands, and the notices it raises keep the window's middle.
      await page.click('#hud-tr [data-a="photo"]');
      await page.waitForFunction(() => document.getElementById('app').dataset.state === 'photo', null, { timeout: 20000 });
      const inPhoto = [];
      for (const n of NOTICES.filter((x) => ['photoSaved', 'linkCopied', 'linkShown'].includes(x.key))) {
        inPhoto.push(await put(page, n, { panel: '#panel', bar: '#photo .bar' }));
        if (n.key === 'photoSaved') await page.screenshot({ path: `out/work/ui/notice/${size}-photo-saved.png` });
      }
      // Where it stands in photo mode and what it meets there is held by --notice photo; the bar's gap is only told here.
      check(`${name}: in photo mode, where no panel stands, the notice keeps the window's middle, as wide as its own line`,
        inPhoto.length === 3 && inPhoto.every((r) => r.shown === '1' && !r.beside.panel && Math.abs((r.left + r.right) / 2 - r.window / 2) <= 0.5 && Math.abs(r.width - r.own) <= 0.5 && r.lines === 1),
        inPhoto.map((r) => `${r.key} ${r.left} to ${r.right} (middle ${Math.round((r.left + r.right) * 50) / 100}), ${r.beside.panel ? 'a panel stands' : 'no panel'}, ${r.beside.bar ? `${r.beside.bar.down} px above the bar` : 'no bar'}`).join('; '));
      await page.evaluate(() => document.getElementById('toast').classList.remove('show'));
      check(`${name}: the page raised no error`, cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
    } catch (err) {
      check(`${name}: the check ran to its end`, false, String(err).split('\n')[0]);
    } finally {
      await cap.close();
    }
  }
}

// node tools/ui-check.mjs --notice photo [size ...] runs only this, at all five sizes unless sizes are named. In photo
// mode every notice of src/ui/copy.ts is put into the notice's box the way the mount puts it, in each of the three
// frames with the look's name at rest, and its box is read beside the back button's, the Lights out switch's, the
// bar's, the name's and the four corner marks' of the guide. It stands at the head in the window's middle and meets
// none of the four; where a panel stands beside the scene it is on the row of the back button and the switch, on a
// sheet's layout under them. A corner mark is the frame's guide, no control and no words: the notices that lie on one
// are named here with their numbers, and any other that comes to lie on one is red.
// Named (the lead's word of 3:23 PM MT, Dec 12, 2026): the notice that shows a link is two rows tall and in the Tall
// frame at the laptop and the tablet on its side it lies on the guide's two top marks; at the phone in the Tall frame
// the two notices of two lines do.
const NOTICE_ON_MARK = ['laptop Tall linkShown', 'tablet-landscape Tall linkShown', 'phone Tall noRoom', 'phone Tall lightFailed'];
async function noticePhoto(sizes) {
  const src = readFileSync('src/ui/copy.ts', 'utf8');
  const word = (key) => new RegExp(`\\b${key}: (?:'([^']+)'|"([^"]+)")`).exec(src)?.slice(1).find(Boolean) ?? '';
  const NOTICES = ['linkCopied', 'photoSaved', 'treeFull', 'noRoom', 'lightFailed', 'linkShown']
    .map((key) => ({ key, words: word(key), link: key === 'linkShown' ? 'https://christmas-tree-builder.example/?look=room#d=' + 'k7Qm2xZp'.repeat(14) : '' }));
  check('the notice in photo mode: the words of every notice are read from src/ui/copy.ts', NOTICES.every((n) => n.words.length > 0), NOTICES.map((n) => `${n.key} "${n.words}"`).join('; '));
  mkdirSync('out/work/ui/notice', { recursive: true });
  const THINGS = { back: '#photo .pill.back', switch: '#photo .pill.lo', bar: '#photo .bar', name: '#photo .cap', mark1: '#photo .corners i:nth-child(1)', mark2: '#photo .corners i:nth-child(2)', mark3: '#photo .corners i:nth-child(3)', mark4: '#photo .corners i:nth-child(4)' };
  const FOUR = ['back', 'switch', 'bar', 'name'];
  const MARKS = ['mark1', 'mark2', 'mark3', 'mark4'];
  const stand = (page, n) => page.evaluate(async ({ n, things }) => {
    const t = document.getElementById('toast');
    const esc = (v) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    t.innerHTML = esc(n.words) + (n.link ? `<input type="text" readonly value="${esc(n.link)}" aria-label="${esc(n.words)}">` : '');
    t.classList.add('show');
    // Its coming up and its rise run on the page's frames, which the scene can make seconds long on this machine: both
    // are waited for, 20 s at most, and the box is read at rest.
    const began = performance.now();
    const risen = () => getComputedStyle(t).opacity === '1' && ['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(getComputedStyle(t).transform);
    while (!risen() && performance.now() - began < 20000) await new Promise((ok) => requestAnimationFrame(ok));
    const two = (v) => Math.round(v * 100) / 100;
    const b = t.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(t.firstChild);
    const lines = new Set([...range.getClientRects()].map((q) => Math.round(q.top))).size;
    const beside = {};
    for (const [name, sel] of Object.entries(things)) {
      const el = document.querySelector(sel);
      const q = el?.getBoundingClientRect();
      const seen = !!q && q.width > 0 && q.height > 0 && getComputedStyle(el).visibility !== 'hidden';
      // How far apart the two boxes stand: the gap across and the gap up and down; they meet when both are under 0.
      beside[name] = seen ? { left: two(q.left), right: two(q.right), top: two(q.top), bottom: two(q.bottom), across: two(Math.max(b.left - q.right, q.left - b.right)), down: two(Math.max(b.top - q.bottom, q.top - b.bottom)) } : null;
    }
    return { key: n.key, shown: getComputedStyle(t).opacity, left: two(b.left), right: two(b.right), top: two(b.top), bottom: two(b.bottom), lines, window: innerWidth, beside };
  }, { n, things: THINGS });
  const meets = (q) => !!q && q.across < 0 && q.down < 0;
  const two = (v) => Math.round(v * 100) / 100;
  for (const size of sizes) {
    const [width, height] = SIZES[size];
    const name = `the notice in photo mode at ${size} ${width} by ${height}`;
    const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
    try {
      const page = cap.page;
      await loaderGone(page);
      await page.click('#hud-tr [data-a="photo"]');
      await page.waitForFunction(() => document.getElementById('app').dataset.state === 'photo', null, { timeout: 20000 });
      const layout = await page.evaluate(() => document.getElementById('app').dataset.layout);
      const frames = await page.evaluate(() => [...document.querySelectorAll('#frames [data-a="frame"]')].map((b) => b.dataset.v));
      const rows = [];
      for (const frame of frames) {
        await page.click(`#frames [data-a="frame"][data-v="${frame}"]`);
        // The camera eases to the guide and the name is placed again as the tree comes to rest, the last time 4.2 s
        // after the frame was asked for (src/ui/mount.ts, CAP_AGAIN_MS): that is waited out, then the guide and the
        // name are read until they stand the same for three frames, 20 s at most.
        await page.waitForTimeout(4400);
        await page.evaluate(async () => {
          const read = () => [...document.querySelectorAll('#photo .cap, #photo .corners i')].map((el) => { const q = el.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => v.toFixed(1)).join(' '); }).join('|');
          const began = performance.now();
          let last = read();
          let same = 0;
          while (same < 3 && performance.now() - began < 20000) {
            await new Promise((ok) => requestAnimationFrame(ok));
            const now = read();
            same = now === last ? same + 1 : 0;
            last = now;
          }
        });
        for (const n of NOTICES) {
          rows.push({ frame, ...(await stand(page, n)) });
          if (frame === 'Tall' && ['photoSaved', 'linkShown', 'noRoom'].includes(n.key)) await page.screenshot({ path: `out/work/ui/notice/photo-${size}-Tall-${n.key}.png` });
        }
      }
      await page.evaluate(() => document.getElementById('toast').classList.remove('show'));
      const least = (thing) => rows.reduce((best, r) => { const q = r.beside[thing]; if (!q) return best; const gap = Math.max(q.across, q.down); return !best || gap < best.gap ? { gap, r } : best; }, null);
      check(`${name}: three frames; in each the back button, the switch, the bar and the look's name are seen and every notice comes up`,
        frames.length === 3 && rows.length === 18 && rows.every((r) => r.shown === '1' && FOUR.every((k) => r.beside[k])),
        `layout ${layout}; frames ${frames.join(', ')}; ${rows.length} notices read; the name ${frames.map((f) => { const q = rows.find((r) => r.frame === f)?.beside.name; return `in ${f} ${q ? `${q.left}, ${q.top} to ${q.right}, ${q.bottom}` : 'not seen'}`; }).join('; ')}`);
      const met = rows.flatMap((r) => FOUR.filter((k) => meets(r.beside[k])).map((k) => `${r.frame} ${r.key} lies on the ${k} (${two(-r.beside[k].across)} px across, ${two(-r.beside[k].down)} px down; the notice ${r.left}, ${r.top} to ${r.right}, ${r.bottom}; the ${k} ${r.beside[k].left}, ${r.beside[k].top} to ${r.beside[k].right}, ${r.beside[k].bottom})`));
      check(`${name}: no notice's box meets the back button's, the switch's, the bar's or the name's`, rows.length === 18 && met.length === 0,
        met.length ? met.join('; ') : `the least gap of the 18 to each: ${FOUR.map((k) => { const l = least(k); return l ? `the ${k} ${two(l.gap)} px (${l.r.frame} ${l.r.key})` : `the ${k} not seen`; }).join(', ')}`);
      check(`${name}: every notice stands in the window's middle`, rows.length === 18 && rows.every((r) => Math.abs((r.left + r.right) / 2 - r.window / 2) <= 0.5),
        `the middle at ${two(width / 2)}; ${NOTICES.map((n) => { const r = rows.find((x) => x.key === n.key); return r ? `${n.key} ${r.left} to ${r.right} (middle ${two((r.left + r.right) / 2)}), top ${r.top}, foot ${r.bottom}, ${r.lines} line${r.lines === 1 ? '' : 's'}` : `${n.key} not read`; }).join('; ')}`);
      const one = rows.filter((r) => r.lines === 1 && r.key !== 'linkShown');
      const row = (r) => ({ notice: (r.top + r.bottom) / 2, back: (r.beside.back.top + r.beside.back.bottom) / 2, sw: (r.beside.switch.top + r.beside.switch.bottom) / 2 });
      if (layout === 'sheet') {
        check(`${name}: on a sheet's layout every notice stands under the back button and the switch`, rows.length === 18 && rows.every((r) => r.beside.back && r.beside.switch && r.top >= r.beside.back.bottom && r.top >= r.beside.switch.bottom),
          `the notice's top ${[...new Set(rows.map((r) => r.top))].join(', ')}; the back button ends at ${rows[0]?.beside.back?.bottom}, the switch at ${rows[0]?.beside.switch?.bottom}`);
      } else {
        check(`${name}: a notice of one line stands on the row of the back button and the switch, its middle line within 1 px of theirs`,
          one.length >= 15 && one.every((r) => r.beside.back && r.beside.switch && Math.abs(row(r).notice - row(r).back) <= 1 && Math.abs(row(r).notice - row(r).sw) <= 1),
          one.length ? `${one.length} notices of one line; top ${[...new Set(one.map((r) => r.top))].join(', ')}, foot ${[...new Set(one.map((r) => r.bottom))].join(', ')}, middle line ${[...new Set(one.map((r) => two(row(r).notice)))].join(', ')}; the back button ${one[0].beside.back?.top} to ${one[0].beside.back?.bottom} (middle ${one[0].beside.back ? two(row(one[0]).back) : '?'}), the switch ${one[0].beside.switch?.top} to ${one[0].beside.switch?.bottom} (middle ${one[0].beside.switch ? two(row(one[0]).sw) : '?'})` : 'no notice of one line');
      }
      const onMark = rows.filter((r) => MARKS.some((k) => meets(r.beside[k])));
      const told = (r) => `${r.frame} ${r.key} (${MARKS.filter((k) => meets(r.beside[k])).map((k) => `${k} ${two(-r.beside[k].across)} px across, ${two(-r.beside[k].down)} px down`).join('; ')})`;
      const fresh = onMark.filter((r) => !NOTICE_ON_MARK.includes(`${size} ${r.frame} ${r.key}`));
      check(`${name}: no notice lies on a corner mark of the guide but the ones named`, rows.length === 18 && fresh.length === 0,
        `named for this size: ${NOTICE_ON_MARK.filter((x) => x.startsWith(size + ' ')).map((x) => x.slice(size.length + 1)).join(', ') || 'none'}; on a mark now: ${onMark.map(told).join(', ') || 'none'}${fresh.length ? `; NOT NAMED: ${fresh.map(told).join(', ')}` : ''}`);
      check(`${name}: the page raised no error`, cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
    } catch (err) {
      check(`${name}: the check ran to its end`, false, String(err).split('\n')[0]);
    } finally {
      await cap.close();
    }
  }
}

if (process.argv.includes('--notice')) {
  const rest = process.argv.slice(process.argv.indexOf('--notice') + 1);
  if (rest[0] === 'width') {
    const named = rest.slice(1).filter((x) => x in SIZES);
    await noticeWidth(named.length ? named : Object.keys(SIZES));
  } else if (rest[0] === 'place') {
    const named = rest.slice(1).filter((x) => x in SIZES);
    await noticePlace(named.length ? named : WIDE_SIZES);
  } else if (rest[0] === 'photo') {
    const named = rest.slice(1).filter((x) => x in SIZES);
    await noticePhoto(named.length ? named : Object.keys(SIZES));
  } else await noticeSeen();
  finish();
}

if (process.argv.includes('--carry')) {
  await carrySeen(process.argv.includes('touch') ? 'touch' : 'pointer');
  finish();
}

if (process.argv.includes('--busy')) {
  const size = process.argv[process.argv.indexOf('--busy') + 1];
  const part = process.argv[process.argv.indexOf('--busy') + 2];
  await busySeen(size in SIZES ? size : 'laptop', part === 'measured' || part === 'unmeasured' ? part : '');
  finish();
}

// node tools/ui-check.mjs --hint [size] runs only this: every line the hint can read with a mouse and with keys, each
// with its place and its gap, in px, to what stands in its band: the panel at its left and every pill of the lower
// bars (the counts at the left, zoom at the right where it is drawn). A line with a gap under 16 px fails. Then the
// counts pill is read again with the widest counts the page can show, from config/showcase.json (the most ornaments,
// the most lights), and a line that would be over it then fails too. With no size it reads at the laptop's 1440 by 900.
const HINT_CLEAR_PX = 16;
async function hintSeen(size = 'laptop') {
  const [width, height] = SIZES[size];
  const name = `the hint at ${width} by ${height}`;
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
  try {
    const page = cap.page;
    await loaderGone(page);
    const frames = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    const lines = [];
    // One line of the hint as it stands now: its words, its box, the box of the counts, and the gap between the two.
    const read = async (what) => {
      await frames();
      const got = await page.evaluate(() => {
        const box = (e) => {
          const r = e?.getBoundingClientRect();
          return r && r.width > 0 ? { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom) } : null;
        };
        const h = document.getElementById('hint');
        const m = document.getElementById('marker');
        const ring = m && !m.hidden ? m.querySelector('.ring')?.getBoundingClientRect() : null;
        return {
          words: document.getElementById('hint-t')?.textContent ?? '',
          keys: h?.hasAttribute('data-keys') ?? false,
          hint: h && getComputedStyle(h).display !== 'none' ? box(h) : null,
          pill: box(document.getElementById('stats')),
          counts: [...document.querySelectorAll('#stats b')].map((b) => b.textContent).join(' and '),
          panel: box(document.getElementById('panel')),
          // Every pill of the lower bars but the counts, as drawn now.
          others: [...document.querySelectorAll('#hud-bl .pill, #hud-br .pill')].filter((e) => e.id !== 'stats').map((e) => ({ name: e.className.replace('pill', '').trim() || 'pill', ...(box(e) ?? {}) })).filter((e) => e.l !== undefined),
          said: document.getElementById('say')?.textContent ?? '',
          ring: ring ? { x: Math.round(ring.left + ring.width / 2), y: Math.round(ring.top + ring.height / 2) } : null,
        };
      });
      lines.push({ what, ...got });
      return got;
    };
    const press = async (key) => {
      await page.keyboard.press(key);
      await frames();
    };
    const said = () => page.evaluate(() => document.getElementById('say')?.textContent ?? '');

    // 1. The step the page opens on: the pointer's line for turning, then the keys' line where Enter selects.
    await read('the pointer, a step that hangs nothing');
    await page.evaluate(() => document.querySelector('canvas').focus());
    await press('ArrowRight');
    await read('the keys, a step that hangs nothing');
    await press('Escape');
    // 2. Ornaments: the pointer's line for hanging, then the keys'.
    await page.click('#rail [data-a="step"][data-v="Ornaments"]');
    await read('the pointer, Ornaments');
    await page.evaluate(() => document.querySelector('canvas').focus());
    await press('ArrowRight');
    await read('the keys, Ornaments');
    // 3. One ornament hung and selected by keys, then Move by keys: the keys' line for carrying.
    for (let n = 0; n < 12 && !/Empty/.test(await said()); n += 1) await press(n % 2 ? 'ArrowUp' : 'ArrowLeft');
    await press('Enter');
    await press('Enter');
    const hung = await read('the keys, an ornament selected');
    await press('Tab');
    await press('Enter');
    await read('the keys, Move waiting');
    await press('Escape');
    // 4. The marker gone, the same ornament selected by the mouse: Move and Duplicate waiting for a click.
    await press('Escape');
    if (hung.ring && (await page.evaluate(() => document.getElementById('marker').hidden))) await page.mouse.click(hung.ring.x, hung.ring.y);
    await frames();
    await page.click('#marker [data-a="sel-move"]');
    await read('the pointer, Move waiting');
    await page.click('#marker [data-a="sel-move"]');
    await frames();
    await page.click('#marker [data-a="sel-copy"]');
    await read('the pointer, Duplicate waiting');
    await page.click('#marker [data-a="sel-copy"]');

    // The counts pill with the widest counts the page can show: every count from none to the most ornaments and to
    // the most lights is drawn in the pill's own type and the widest of each is left standing while the pill is read.
    const config = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
    const most = { ornaments: config.catalogue.ornamentMax, lights: Math.max(config.catalogue.lightAmount.max, config.catalogue.candleAmount.max) };
    const widest = await page.evaluate((top) => {
      const [o, l] = document.querySelectorAll('#stats b');
      const was = [o.textContent, l.textContent];
      const wide = (b, to) => {
        let best = '0';
        let w = 0;
        for (let n = 0; n <= to; n += 1) {
          b.textContent = String(n);
          const x = b.getBoundingClientRect().width;
          if (x > w) [best, w] = [String(n), x];
        }
        b.textContent = best;
        return best;
      };
      const shown = [wide(o, top.ornaments), wide(l, top.lights)];
      const r = document.getElementById('stats').getBoundingClientRect();
      o.textContent = was[0];
      l.textContent = was[1];
      return { shown, right: Math.round(r.right) };
    }, most);

    // The gap from the hint to one thing in its band: across, where the two share a height; none where they do not.
    const gapTo = (h, e) => (h.b > e.t && h.t < e.b ? (e.r <= (h.l + h.r) / 2 ? h.l - e.r : e.l - h.r) : null);
    const clear = (g) => (g === null ? 'not in one band' : g > 0 ? `${g} px clear` : `over it by ${-g} px`);
    for (const l of lines) {
      if (!l.hint || !l.pill || !l.panel) {
        check(`${name}: ${l.what}: the line stands ${HINT_CLEAR_PX} px or more clear of the counts, the panel and every pill in its band`, false, `"${l.words}": ${!l.hint ? 'the hint is not drawn' : !l.pill ? 'the counts are not drawn' : 'no panel'}`);
        continue;
      }
      const counts = gapTo(l.hint, l.pill);
      const panel = l.hint.l - l.panel.r;
      const others = l.others.map((e) => ({ name: e.name, gap: gapTo(l.hint, e) }));
      const atMost = gapTo(l.hint, { ...l.pill, r: widest.right });
      const least = Math.min(...[counts, panel, width - l.hint.r, ...others.map((e) => e.gap)].filter((g) => g !== null));
      check(
        `${name}: ${l.what}: the line stands ${HINT_CLEAR_PX} px or more clear of the counts, the panel and every pill in its band, and is not over the counts at their widest`,
        least >= HINT_CLEAR_PX && (atMost === null || atMost > 0),
        `"${l.words}"${l.keys ? ' (the keys\')' : ''}: the hint ${l.hint.l} to ${l.hint.r}; the counts ${l.pill.l} to ${l.pill.r} (${l.counts}), ${clear(counts)}; the panel ends at ${l.panel.r}, ${panel} px clear${others.map((e) => `; the ${e.name} pill ${clear(e.gap)}`).join('')}; the window's edge ${width - l.hint.r} px clear; with the widest counts (${widest.shown.join(' and ')}, of ${most.ornaments} and ${most.lights} at most) the counts end at ${widest.right}, ${clear(atMost)}`,
      );
    }
    const words = lines.map((l) => l.words);
    check(`${name}: the eight lines read are eight different states, seven different lines`, lines.length === 8 && new Set(words).size >= 7, [...new Set(words)].join(' | '));
    check(`${name}: the page raised no error`, cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check(`${name}: the check ran to its end`, false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}
if (process.argv.includes('--hint')) {
  const size = process.argv[process.argv.indexOf('--hint') + 1];
  if (size !== undefined && !size.startsWith('--') && !(size in SIZES)) {
    console.error(`uicheck: no size "${size}"; the sizes are ${Object.keys(SIZES).join(', ')}`);
    process.exit(2);
  }
  await hintSeen(size !== undefined && size in SIZES ? size : 'laptop');
  finish();
}

if (process.argv.includes('--keys')) {
  // A size may follow the flag (desktop, laptop, tablet-landscape, tablet-portrait, phone). With none it is the
  // laptop's 1440 by 900, as it always was.
  const size = process.argv[process.argv.indexOf('--keys') + 1];
  if (size !== undefined && !size.startsWith('--') && !(size in SIZES)) {
    console.error(`uicheck: no size "${size}"; the sizes are ${Object.keys(SIZES).join(', ')}`);
    process.exit(2);
  }
  await keysSeen(size !== undefined && size in SIZES ? size : 'laptop');
  finish();
}

if (process.argv.includes('--press')) {
  await pressSeen(process.argv[process.argv.indexOf('--press') + 1] ?? '');
  finish();
}
if (process.argv.includes('--handoff')) {
  await handoffSeen();
  finish();
}
if (process.argv.includes('--level') && process.argv.includes('start')) {
  await levelStart();
  finish();
}
if (process.argv.includes('--level')) {
  if (!process.argv.includes('fed')) await levelReal();
  if (!process.argv.includes('real')) await levelStep();
  finish();
}
if (process.argv.includes('--rests')) {
  await rests();
  finish();
}
if (process.argv.includes('--labels')) {
  await labels();
  finish();
}

// node tools/ui-check.mjs --release runs only this: THE VISITOR'S SITTING (the lead's decision (284), point 4 (c)).
// The live page is opened with NO word, as a visitor meets it, at laptop and at phone size, and must say it holds the
// release list (data-list on its body). Read at each size: the step row is the list's and has no Themes and no Tree
// (ONE HEIGHT, decisions (1528), 5 and (1534), 4: six steps named here, Lights first, and no height choice drawn in
// any step); the page opens on Lights; on every step the panel offers the listed entries alone, each row read against the release
// catalogue cut in Node (src/app/release.ts), and no tile of a row with one entry is drawn; with Ribbed chosen the
// panel offers Mirror and Satin alone. A picture of every step at both sizes goes to out/work/ui/release/.
async function releaseSeen() {
  const config = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
  const want = await withModules(async (load) => {
    const { releaseCatalogue, finishesFor, THEMES_STEP } = await load('/src/app/release.ts');
    const { lightStops } = await load('/src/ui/amount.ts');
    const rc = releaseCatalogue(config.catalogue, config.defaults);
    const designs = rc.ornamentFamilies.flatMap((f) => f.designs);
    return {
      steps: rc.steps,
      themesStep: THEMES_STEP,
      finishes: Object.fromEntries(designs.map((n) => [n, [...finishesFor(n, rc)]])),
      stops: lightStops(rc, rc.bulbs[0].id),
      rows: {
        heightFt: rc.heightsFt.map(String),
        lightColour: rc.lightColours.filter((c) => c.id !== 'custom').map((c) => c.id),
        motion: rc.lightMotions.map((m) => m.id),
        family: rc.ornamentFamilies.map((f) => f.id),
        'brush-design': designs,
        'brush-colour': rc.colours.map(([n]) => n),
        'brush-size': [...rc.ornamentSizes],
        garland: [...rc.garlands],
        drape: [...rc.garlandDrapes],
        topperSize: [...rc.topperSizes],
        paper: rc.papers.map(([n]) => n),
      },
      garlandRows: [rc.garlandRows.min, rc.garlandRows.max],
      gifts: [rc.gifts.min, rc.gifts.max],
    };
  });
  // The rows each step's panel holds, and the rows of one entry that are not drawn on the release list.
  const PANEL = { Lights: ['lightColour', 'motion'], Ornaments: ['family', 'brush-design', 'brush-finish', 'brush-colour', 'brush-size'], Garland: ['garland', 'drape'], Topper: ['topperSize'], Base: ['paper'], Room: [] };
  const NOT_DRAWN = ['theme', 'species', 'snow', 'bulb', 'topper', 'base', 'room', 'heightFt'];
  // The visitor's row, by name ((1534), 4): held here in letters, not read from the list, so a list that grew a step back would show.
  const SIX_STEPS = ['Lights', 'Ornaments', 'Garland', 'Topper', 'Base', 'Room'];
  const dir = 'out/work/ui/release';
  mkdirSync(dir, { recursive: true });
  const panel = (page) => page.evaluate(() => {
    const rows = {};
    for (const el of document.querySelectorAll('#content button[data-a][data-v]')) (rows[el.dataset.a] ??= []).push(el.dataset.v);
    const sliders = {};
    for (const el of document.querySelectorAll('#content input[type="range"][data-a]')) sliders[el.dataset.a] = [Number(el.min), Number(el.max), Number(el.value)];
    const app = document.getElementById('app');
    return {
      rows, sliders,
      design: document.querySelector('#content [data-a="brush-design"][aria-pressed="true"]')?.dataset.v ?? null,
      finish: document.querySelector('#content [data-a="brush-finish"][aria-pressed="true"]')?.dataset.v ?? null,
      over: [...document.querySelectorAll('[data-a="startOver"]')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map((e) => (e.closest('#rail') ? 'the step row' : e.closest('.over-row') ? 'the panel' : 'elsewhere')),
      layout: app?.dataset.layout ?? null,
      // A height choice in the open step, in words, or '' (decision (1528), 5): any control of the height, shown or not, and any heading that says Height.
      height: [
        ...[...document.querySelectorAll('#content [data-a="heightFt"]')].map((e) => `a control of the height${e.dataset.v ? ` (${e.dataset.v})` : ''}`),
        ...[...document.querySelectorAll('#content *')].filter((e) => e.children.length === 0 && /^height$/i.test(e.textContent.trim())).map(() => 'a heading that says Height'),
      ].join(', '),
    };
  });
  for (const size of ['laptop', 'phone']) {
    const [width, height] = SIZES[size];
    let cap = null;
    try {
      // Decision (415): with the lay turned a visitor's page opens on the real units, which take minutes to their first
      // view on a machine that draws by software. The seconds are told, not judged, and the wait for the loader is long.
      const asked = Date.now();
      cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
      const page = cap.page;
      // A picture or a press on such a page may take longer than the browser's own 30 s: three minutes each.
      page.setDefaultTimeout(180000);
      await loaderGone(page, 300000);
      const opened = await page.evaluate(() => ({ look: new URLSearchParams(location.search).get('look') }));
      tell(`release, ${size}: the first view`, `${((Date.now() - asked) / 1000).toFixed(0)} s from the address asked to the loader gone; the address says ${opened.look === null ? 'no look word' : `look=${opened.look}`}`);
      await page.mouse.move(width / 2, 2);
      await page.waitForTimeout(1500);
      const first = await page.evaluate(() => ({
        list: document.body.dataset.list ?? null,
        steps: [...document.querySelectorAll('#rail [data-a="step"]')].map((b) => b.dataset.v),
        on: [...document.querySelectorAll('#rail [data-a="step"][aria-current="page"]')].map((b) => b.dataset.v),
        scene: window.__CTB?.view?.().step ?? null,
        review: !!document.getElementById('hud-review') || !!document.querySelector('.hud-review'),
      }));
      check(`release, ${size}: the page opened with no word says it holds the release list`, first.list === 'release', `data-list=${first.list}`);
      check(`release, ${size}: the step row is the list's and has no ${want.themesStep}`, first.steps.join(',') === want.steps.join(',') && !first.steps.includes(want.themesStep), first.steps.join(', '));
      check(`release, ${size}: the step row holds six steps, Lights first, no Tree and no Themes`, first.steps.join(',') === SIX_STEPS.join(',') && want.steps.join(',') === SIX_STEPS.join(','), `the page: ${first.steps.join(', ')}; the list cut in Node: ${want.steps.join(', ')}`);
      check(`release, ${size}: the page opens on ${want.steps[0]}`, first.on.join(',') === want.steps[0], `the step row marks ${first.on.join(', ') || 'none'}${first.scene ? `; the scene says ${first.scene}` : ''}`);
      const pictured = Date.now();
      await page.screenshot({ path: `${dir}/${size}-first.jpg`, type: 'jpeg', quality: 86 });
      tell(`release, ${size}: the first picture`, `${((Date.now() - pictured) / 1000).toFixed(0)} s to take it`);
      const overs = [];
      for (const step of want.steps) {
        await page.click(`#rail [data-a="step"][data-v="${step}"]`);
        await page.mouse.move(width / 2, 2);
        await page.waitForTimeout(1500);
        const got = await panel(page);
        const wrong = [];
        for (const a of PANEL[step] ?? []) {
          const listed = a === 'brush-finish' ? want.finishes[got.design] ?? [] : want.rows[a];
          const drawn = got.rows[a] ?? [];
          if (drawn.join('|') !== listed.join('|')) wrong.push(`${a}: drawn ${drawn.join(', ') || 'nothing'}; listed ${listed.join(', ')}`);
        }
        for (const a of NOT_DRAWN) if (got.rows[a]) wrong.push(`${a}: ${got.rows[a].join(', ')} drawn, a row of one entry`);
        // No height choice stands in any step ((1528), 5): no button of the height, and no group headed Height.
        if (got.height) wrong.push(`a height choice is drawn: ${got.height}`);
        if (step === 'Lights' && (got.sliders.lights?.[1] !== want.stops.length - 1 || got.sliders.lights?.[0] !== 0)) wrong.push(`the amount's slider runs ${got.sliders.lights?.slice(0, 2).join(' to ')}, the list's stops are ${want.stops.length}`);
        if (step === 'Garland' && (got.sliders.rows?.[0] !== want.garlandRows[0] || got.sliders.rows?.[1] !== want.garlandRows[1])) wrong.push(`the rows' slider runs ${got.sliders.rows?.slice(0, 2).join(' to ')}, the list says ${want.garlandRows.join(' to ')}`);
        const held = (PANEL[step] ?? []).map((a) => `${a} ${(got.rows[a] ?? []).length}`).join(', ');
        const others = Object.keys(got.rows).filter((a) => !(PANEL[step] ?? []).includes(a)).map((a) => `${a} ${got.rows[a].length}`).join(', ');
        check(`release, ${size}, ${step}: the panel offers the listed entries alone`, wrong.length === 0, wrong.length ? wrong.join('; ') : `${held || 'no row of the list'}${others ? `; beside them ${others}` : ''}${Object.keys(got.sliders).length ? `; sliders ${Object.entries(got.sliders).map(([a, v]) => `${a} ${v[0]} to ${v[1]}`).join(', ')}` : ''}`);
        overs.push(`${step}: ${got.over.join(' and ') || 'nowhere'}`);
        if (step === 'Garland') {
          // The garland may be none, so its one tile works as on and off ((310), point 4). The page opens with the
          // garland off ((332), point 4): a press puts the beads on, a second takes them off again, the drape and the
          // rows as they were.
          const worn = () => page.evaluate(() => ({
            on: [...document.querySelectorAll('#content [data-a="garland"]')].map((b) => `${b.dataset.v} ${b.getAttribute('aria-pressed')}`).join(', '),
            head: document.querySelector('#content .sec-h .sec-r')?.textContent ?? '',
            drape: document.querySelector('#content [data-a="drape"][aria-pressed="true"], #content [data-a="drape"][aria-checked="true"]')?.dataset.v ?? null,
            rows: Number(document.querySelector('#content input[data-a="rows"]')?.value),
          }));
          const one = want.rows.garland[0];
          const before = await worn();
          await page.click(`#content [data-a="garland"][data-v="${one}"]`);
          await page.waitForTimeout(700);
          const bare = await worn();
          await page.click(`#content [data-a="garland"][data-v="${one}"]`);
          await page.waitForTimeout(700);
          const back = await worn();
          check(`release, ${size}, Garland: the page opens with no garland and the one tile works as on and off, a press puts ${one} on and a second takes it off again, drape and rows kept`,
            before.on === `${one} false` && bare.on === `${one} true` && back.on === `${one} false` && bare.drape === before.drape && back.drape === before.drape && bare.rows === before.rows && back.rows === before.rows && bare.head !== before.head && back.head === before.head,
            `before: ${before.on}, head "${before.head}", ${before.drape}, ${before.rows} rows; pressed: ${bare.on}, head "${bare.head}", ${bare.drape}, ${bare.rows} rows; pressed again: ${back.on}, head "${back.head}", ${back.drape}, ${back.rows} rows`);
        }
        await page.screenshot({ path: `${dir}/${size}-${step.toLowerCase()}.jpg`, type: 'jpeg', quality: 86 });
      }
      check(`release, ${size}: Start over is in sight on ${want.steps[0]}`, overs[0] !== `${want.steps[0]}: nowhere`, overs.join('; '));
      // Ribbed stands in Mirror and Satin only: with it chosen the panel offers those two and wears one of them.
      await page.click('#rail [data-a="step"][data-v="Ornaments"]');
      await page.click('#content [data-a="brush-design"][data-v="Ribbed"]');
      await page.waitForTimeout(600);
      const ribbed = await panel(page);
      check(`release, ${size}: with Ribbed chosen the panel offers its own finishes alone`, (ribbed.rows['brush-finish'] ?? []).join('|') === want.finishes.Ribbed.join('|') && want.finishes.Ribbed.includes(ribbed.finish), `offered ${(ribbed.rows['brush-finish'] ?? []).join(', ')}; worn ${ribbed.finish}; listed ${want.finishes.Ribbed.join(', ')}`);
      await page.mouse.move(width / 2, 2);
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${dir}/${size}-ornaments-ribbed.jpg`, type: 'jpeg', quality: 86 });
      check(`release, ${size}: the review controls are ${first.review ? 'in the page (a review build)' : 'not in the page'}; the page raised no error`, cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
    } catch (err) {
      check(`release, ${size}: the sitting ran to its end`, false, String(err).split('\n')[0]);
    } finally {
      if (cap) await cap.close();
    }
  }
}
if (process.argv.includes('--release')) {
  await releaseSeen();
  finish();
}

// node tools/ui-check.mjs --probe runs only this: the probe page (?mode=probe, src/app/probe.ts) opened at phone size
// on the software renderer. It waits for the page to end by itself and reads the block of text the page shows, with
// the page's own reader (readProbeText). While the first level is timed the tab is told it is hidden for a moment,
// so the result has to name it. Then Copy is pressed twice: once allowed, once refused. The word `fraser` adds
// look=fraser to the address, so the real fir is timed; CTB_PROBE_PICTURE=<file.jpg> keeps a picture of the page.
// A word roomPrograms=<value> is added to the address as written, and the result has to say it (row 146).
async function probeSeen() {
  const config = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
  const levels = config.levels;
  const order = ['high', 'medium', 'low'];
  const [width, height] = SIZES.phone;
  // The word `all` asks look=all, every real unit, as the review control Measure this device does; it is drawn smaller.
  const all = process.argv.includes('all');
  const fraser = all || process.argv.includes('fraser');
  const roomWord = process.argv.find((a) => /^roomPrograms=\w+$/.test(a)) ?? null;
  const { readProbeText, PROBE_BOUND_SECONDS, words } = await withModules(async (load) => {
    const probe = await load('/src/app/probe.ts');
    const copy = await load('/src/ui/copy.ts');
    return { readProbeText: probe.readProbeText, PROBE_BOUND_SECONDS: probe.PROBE_BOUND_SECONDS, words: copy.copy.added.probe };
  });
  // Half a real pixel to a CSS pixel, as the level check draws small: the software renderer then counts real frames
  // inside the bound. Each level's own pixel ratio is held in Node (tests/ui-probe.test.ts, tests/scene-levels.test.ts).
  const cap = await openCapture({ query: [all ? 'look=all' : fraser ? 'look=fraser' : '', roomWord ?? ''].filter(Boolean).join('&'), viewport: { width, height }, mode: 'probe', ratio: all ? 0.25 : 0.5 });
  // The measuring page is a review page: a release build closes it, and the line stops here (./ui-review-lib.mjs).
  await keptWords(cap, { mode: 'probe' });
  try {
    const page = cap.page;
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    const t0 = Date.now();
    // The tab is told it is hidden once the page has drawn for a moment, and shown again a little later.
    await page.waitForFunction(() => document.body.dataset.probe === 'running', null, { timeout: 60000 });
    await page.waitForTimeout(1200);
    const hid = await page.evaluate(async () => {
      if (document.body.dataset.probe !== 'running') return false;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
      await new Promise((ok) => setTimeout(ok, 700));
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange'));
      return true;
    });
    // Three levels at the bound, and as long again for a machine that draws a frame in seconds.
    const longest = order.length * PROBE_BOUND_SECONDS * 2 * 1000;
    let ended = true;
    try {
      await page.waitForFunction(() => document.body.dataset.probe === 'done', null, { timeout: longest });
    } catch {
      ended = false;
    }
    const took = (Date.now() - t0) / 1000;
    check(`the probe page ends by itself${fraser ? ' with the real fir' : ''}`, ended, `${took.toFixed(1)} s from its first frame to its result, on the software renderer`);
    if (!ended) return;
    const f = await page.evaluate(() => {
      const box = document.getElementById('probe');
      const pre = box.querySelector('pre');
      const button = box.querySelector('button');
      const say = box.querySelector('p');
      const canvas = document.querySelector('canvas');
      const shown = (el) => !!el && el.getClientRects().length > 0;
      const b = button.getBoundingClientRect();
      const size = (el) => parseFloat(getComputedStyle(el).fontSize);
      return {
        text: pre.textContent,
        select: getComputedStyle(pre).userSelect,
        say: say.textContent,
        title: box.querySelector('h1').textContent,
        buttons: box.querySelectorAll('button').length,
        blocks: box.querySelectorAll('pre').length,
        lines: box.querySelectorAll('p').length,
        button: { text: button.textContent, width: b.width, height: b.height, left: b.left, right: b.right },
        canvasShown: shown(canvas),
        interface: !!document.getElementById('app'),
        note: document.getElementById('note')?.textContent ?? '',
        wide: box.scrollWidth - box.clientWidth,
        type: { pre: size(pre), say: size(say), button: size(button) },
        window: [innerWidth, innerHeight, devicePixelRatio],
        agent: navigator.userAgent,
      };
    });
    if (process.env.CTB_PROBE_PICTURE) await page.screenshot({ path: process.env.CTB_PROBE_PICTURE, type: 'jpeg', quality: 88 });
    // CTB_PROBE_TEXT=<file> keeps the block as the page gave it.
    if (process.env.CTB_PROBE_TEXT) writeFileSync(process.env.CTB_PROBE_TEXT, f.text);
    const read = readProbeText(f.text);
    const bad = [];
    if (!read) bad.push('the block does not start as a result does');
    else {
      for (const label of ['Build', 'Address', 'Tree', 'Graphics', 'Browser', 'Window', 'Tab hidden during the run']) if (!read.head[label]) bad.push(`no ${label} line`);
      if (read.head.Browser !== f.agent) bad.push('the browser line is not the browser\'s own');
      if (read.head.Window !== `${f.window[0]} by ${f.window[1]}, pixel ratio ${f.window[2]}`) bad.push(`window: ${read.head.Window}`);
      if (read.head.Tree !== (fraser ? 'the real fir' : 'stand-in shapes')) bad.push(`tree: ${read.head.Tree}`);
      if (!/swiftshader|llvmpipe|software/i.test(read.head.Graphics ?? '')) bad.push(`graphics: ${read.head.Graphics}`);
      if (read.levels.map((l) => l.level).join() !== order.join()) bad.push(`levels: ${read.levels.map((l) => l.level).join()}`);
      for (const l of read.levels) {
        const ratio = Math.min(f.window[2], levels[l.level]?.pixelRatioMax ?? 0);
        const want = `${ratio}, canvas ${Math.floor(f.window[0] * ratio)} by ${Math.floor(f.window[1] * ratio)}`;
        if (l.lines['Pixel ratio'] !== want) bad.push(`${l.level}: pixel ratio ${l.lines['Pixel ratio']}, wanted ${want}`);
        const counted = /^(\d+) of (\d+), after \d+ warm-up frames not counted(, stopped at \d+ seconds)?$/.exec(l.lines['Frames counted'] ?? '');
        if (!counted || Number(counted[2]) !== levels.probeFrames) bad.push(`${l.level}: frames counted ${l.lines['Frames counted']}`);
        else if (Number(counted[1]) < levels.probeFrames && !counted[3]) bad.push(`${l.level}: short of its frames and not said to be stopped`);
        if (counted && Number(counted[1]) > 0 && !/^[\d.]+ middle \([\d.]+ ms\), [\d.]+ slowest twentieth \([\d.]+ ms\)$/.test(l.lines['Frames a second'] ?? '')) bad.push(`${l.level}: ${l.lines['Frames a second']}`);
        if (!/^[\d,]+ drawn, [\d,]+ in the scene$/.test(l.lines.Triangles ?? '') || /^0 drawn/.test(l.lines.Triangles)) bad.push(`${l.level}: triangles ${l.lines.Triangles}`);
      }
      // Row 146: the word roomPrograms as the address has it, and for each level its first picture and its longest warm-up frame.
      const wordSaid = roomWord ? roomWord.split('=')[1] : 'not in the address';
      if (read.head['Address word roomPrograms'] !== wordSaid) bad.push(`roomPrograms: ${read.head['Address word roomPrograms']}, wanted ${wordSaid}`);
      for (const l of read.levels) {
        const first = /^([\d,]+) ms from the level set to its first picture drawn, ([\d,]+) ms of it the draw, ended by one pixel read back after the draw; (\d+) programs? held(?:, (\d+) of them not held at the level before)?$/.exec(l.lines['First picture'] ?? '');
        const num = (t) => Number(t.replace(/,/g, ''));
        if (!first || num(first[1]) < num(first[2]) || num(first[2]) <= 0 || Number(first[3]) < 1) bad.push(`${l.level}: first picture ${l.lines['First picture']}`);
        else if ((first[4] === undefined) !== (l.level === order[0])) bad.push(`${l.level}: programs not held before ${first[4] ?? 'not said'}`);
        if (!/^[\d.]+ ms, among the warm-up frames$/.test(l.lines['Longest frame not counted'] ?? '')) bad.push(`${l.level}: longest ${l.lines['Longest frame not counted']}`);
      }
      if (!read.live) bad.push('no line on the level the live page would start at');
      if (!read.run || !/^Run: ended /.test(read.run)) bad.push(`run: ${read.run}`);
    }
    const rates = read ? read.levels.map((l) => `${l.level} ${(l.lines['Frames a second'] ?? '').split(' middle')[0]} (${(l.lines['Frames counted'] ?? '').split(',')[0]})`).join(', ') : '';
    check('the probe page: the block holds the build, the address, the tree, the graphics, the browser, the window, and for each level its pixel ratio, both rates, its frames and its triangles', bad.length === 0, bad.length ? bad.join('; ') : `${rates}; ${read.live}; ${read.run}`);
    const hidden = read?.head['Tab hidden during the run'] ?? '';
    check('the probe page: a tab hidden during the run is named and its frames are left out', !hid || /^yes, 1 time, [1-9]\d* frames? left out$/.test(hidden), hid ? hidden : 'the page had ended before the tab could be hidden, so this run does not show it');
    const page2 = [];
    if (f.title !== words.title) page2.push(`title "${f.title}"`);
    if (f.say !== words.done) page2.push(`line "${f.say}"`);
    if (f.buttons !== 1 || f.blocks !== 1 || f.lines !== 1) page2.push(`${f.buttons} buttons, ${f.blocks} blocks, ${f.lines} lines`);
    if (f.button.text !== words.copy) page2.push(`button "${f.button.text}"`);
    if (f.button.height < config.screens.minTouchPx || f.button.width < config.screens.minTouchPx) page2.push(`button ${f.button.width.toFixed(0)} by ${f.button.height.toFixed(0)}`);
    if (f.button.left < 0 || f.button.right > f.window[0]) page2.push('the button leaves the window');
    if (f.canvasShown) page2.push('the canvas is still shown');
    if (f.interface) page2.push('the interface is on the page');
    if (f.note) page2.push(`the note says "${f.note}"`);
    if (f.wide > 0) page2.push(`the page is ${f.wide} px wider than the window`);
    if (f.select !== 'text') page2.push(`the block cannot be selected (${f.select})`);
    if (f.type.pre < 13 || f.type.say < 16 || f.type.button < 16) page2.push(`type ${f.type.pre}, ${f.type.say}, ${f.type.button} px`);
    check('the probe page at phone size: its title, one line, one Copy button of touch size and one block that can be selected, nothing wider than the window, no canvas and no interface', page2.length === 0, page2.length ? page2.join('; ') : `button ${f.button.width.toFixed(0)} by ${f.button.height.toFixed(0)} px, block at ${f.type.pre} px`);
    // Copy allowed: the clipboard holds the block. Copy refused: the block is selected and the line says so.
    await page.click('#probe button');
    await page.waitForFunction((w) => document.querySelector('#probe button').textContent === w, words.copied, { timeout: 5000 }).catch(() => {});
    const copied = await page.evaluate(async () => ({ clip: await navigator.clipboard.readText().catch((e) => `refused: ${e}`), button: document.querySelector('#probe button').textContent }));
    check('the probe page: Copy puts the block on the clipboard and says so', copied.clip === f.text && copied.button === words.copied, copied.clip === f.text ? `${f.text.length} characters, the button reads "${copied.button}"` : `clipboard: ${String(copied.clip).slice(0, 80)}`);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('refused')) } });
    });
    await page.click('#probe button');
    await page.waitForFunction((w) => document.querySelector('#probe p').textContent === w, words.refused, { timeout: 5000 }).catch(() => {});
    const refused = await page.evaluate(() => ({ say: document.querySelector('#probe p').textContent, picked: String(window.getSelection()), text: document.querySelector('#probe pre').textContent }));
    check('the probe page: with the clipboard refused the block stays, is selected, and the line says to copy it by hand', refused.say === words.refused && refused.picked.trim() === refused.text.trim() && refused.text === f.text, refused.say === words.refused ? `${refused.picked.length} characters selected` : `line "${refused.say}"`);
    check('the probe page: no error on the page', cap.errors.length === 0, cap.errors.slice(0, 2).join(' | '));
    // A browser that gives no WebGL2: the same page, the same button, and a text that says nothing was measured.
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return /webgl/.test(String(kind)) ? null : real.call(this, kind, ...rest);
      };
    });
    await page.reload({ waitUntil: 'load', timeout: 180000 });
    let plain = true;
    try {
      await page.waitForFunction(() => document.body.dataset.probe === 'done', null, { timeout: 30000 });
    } catch {
      plain = false;
    }
    const g = plain
      ? await page.evaluate(() => ({ text: document.querySelector('#probe pre').textContent, say: document.querySelector('#probe p').textContent, buttons: document.querySelectorAll('#probe button').length, agent: navigator.userAgent, window: [innerWidth, innerHeight, devicePixelRatio] }))
      : null;
    const none = g ? readProbeText(g.text) : null;
    const lost = [];
    if (!g) lost.push('the page did not end');
    else if (!none) lost.push('the block does not start as a result does');
    else {
      if (none.run !== 'Run: nothing was measured, this browser gave no WebGL2') lost.push(`run: ${none.run}`);
      if (none.head.Graphics !== 'none, this browser gave no WebGL2') lost.push(`graphics: ${none.head.Graphics}`);
      if (none.head.Browser !== g.agent) lost.push('the browser line is not the browser\'s own');
      if (none.head.Window !== `${g.window[0]} by ${g.window[1]}, pixel ratio ${g.window[2]}`) lost.push(`window: ${none.head.Window}`);
      if (!none.head.Build) lost.push('no Build line');
      if (none.levels.length) lost.push('levels are named');
      if (g.say !== words.cannotDraw) lost.push(`line "${g.say}"`);
      if (g.buttons !== 1) lost.push(`${g.buttons} buttons`);
    }
    if (process.env.CTB_PROBE_PICTURE && g) await page.screenshot({ path: process.env.CTB_PROBE_PICTURE.replace(/\.jpg$/, '-nogl.jpg'), type: 'jpeg', quality: 88 });
    check('the probe page with no WebGL2: the same page says that nothing was measured, with the build, the browser, the window and the Copy button', lost.length === 0, lost.length ? lost.join('; ') : `"${none.run}"`);
  } catch (err) {
    check('the probe check ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}
if (process.argv.includes('--probe')) {
  await probeSeen();
  finish();
}

// node tools/ui-check.mjs --tiles, --caption, --menu, --nogl run only these, each read in the browser itself; the whole check
// runs all three in one window of their own.
// The tiles, at laptop and phone size: every tile of every group holds a drawn picture (not the plain glow), no two
// tiles of one group hold the same picture, and an ornament tile's picture changes with the brush colour. A group is
// one set of tiles in sight: on the Ornaments step each family chip is pressed, so every family is read as it shows.
// A light colour tile's picture is a drawn sign of four bulbs on a wire; the tile that opens the colour picker is not a choice.
async function tilesSeen(page, config) {
  const steps = config.catalogue.steps;
  for (const size of ['laptop', 'phone']) {
    const [width, height] = SIZES[size];
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    const groups = new Map();
    const read = async (step) => {
      const found = await page.evaluate(() => {
        const out = [];
        const picture = (t) => {
          const svg = t.querySelector('svg.art.pic');
          if (svg) {
            const r = svg.getBoundingClientRect();
            return svg.querySelectorAll('path, circle, rect, polygon, polyline, ellipse, line, text').length >= 2 && r.width >= 12 && r.height >= 12 ? svg.innerHTML : null;
          }
          return null;
        };
        document.querySelectorAll('#content .tiles, #content .fin').forEach((g, i) => {
          if (!g.getClientRects().length) return;
          const family = g.closest('[data-family]')?.dataset.family;
          const kind = g.querySelector('[data-a]')?.dataset.a ?? '';
          // Start over, the last item of the Themes row on the upright tablet, is a button in the row and not a tile.
          const tiles = [...g.querySelectorAll(':scope > button')].filter((t) => !t.classList.contains('custom') && !t.classList.contains('over-tile'));
          if (!tiles.length) return;
          out.push({ key: family ? `family ${family}` : `${kind || `group ${i}`}`, tiles: tiles.map((t) => ({ name: t.dataset.v ?? '', pic: picture(t) })) });
        });
        return out;
      });
      for (const g of found) groups.set(`${step}, ${g.key}`, g.tiles);
    };
    for (const step of steps) {
      await page.click(`#rail [data-a="step"][data-v="${step}"]`);
      await page.mouse.move(width / 2, 2);
      await page.waitForTimeout(250);
      if (step === 'Ornaments') {
        for (const f of config.catalogue.ornamentFamilies) {
          await page.click(`#content [data-a="family"][data-v="${f.id}"]`);
          await page.waitForTimeout(200);
          await read(step);
        }
      } else await read(step);
    }
    const tiles = [...groups.values()].reduce((n, g) => n + g.length, 0);
    const plain = [];
    const alike = [];
    for (const [key, list] of groups) {
      for (const t of list) if (t.pic === null) plain.push(`${key}: "${t.name}"`);
      const by = new Map();
      for (const t of list) {
        if (t.pic === null) continue;
        if (by.has(t.pic)) alike.push(`${key}: "${by.get(t.pic)}" and "${t.name}"`);
        else by.set(t.pic, t.name);
      }
    }
    // The colour tiles of the Lights step: four bulbs on one wire, in colours, and no two tiles in the same four.
    await page.click('#rail [data-a="step"][data-v="Lights"]');
    await page.waitForTimeout(250);
    const strands = await page.evaluate(() =>
      [...document.querySelectorAll('#content .tile[data-a="lightColour"]')].map((t) => {
        const svg = t.querySelector('svg.art.pic');
        const box = svg?.getBoundingClientRect();
        const bulbs = [...(svg?.querySelectorAll('ellipse.strand-bulb') ?? [])].map((b) => {
          const r = b.getBoundingClientRect();
          return { fill: b.getAttribute('fill') ?? '', x: r.left + r.width / 2, y: r.top + r.height / 2, in: box ? r.left >= box.left && r.right <= box.right && r.top >= box.top && r.bottom <= box.bottom : false };
        });
        const wire = svg?.querySelector('path.strand-wire')?.getBoundingClientRect();
        return { name: t.dataset.v ?? '', bulbs, wires: svg?.querySelectorAll('path.strand-wire').length ?? 0, wireY: wire ? wire.top + wire.height / 2 : null, width: box?.width ?? 0 };
      }),
    );
    const strandBad = [];
    for (const t of strands) {
      const why = [];
      if (t.bulbs.length !== 4) why.push(`${t.bulbs.length} bulbs`);
      if (t.wires !== 1) why.push(`${t.wires} wires`);
      if (t.bulbs.some((b) => !/^#[0-9A-Fa-f]{6}$/.test(b.fill))) why.push('a bulb with no colour');
      if (t.bulbs.some((b) => !b.in)) why.push('a bulb outside the tile');
      if (t.wireY !== null && t.bulbs.some((b) => b.y >= t.wireY)) why.push('a bulb under the wire');
      const steps = t.bulbs.slice(1).map((b, i) => b.x - t.bulbs[i].x);
      if (steps.some((d) => Math.abs(d - t.width / 4) > 2)) why.push(`bulbs not a quarter of the tile apart (${steps.map((d) => d.toFixed(1)).join(', ')} of ${t.width.toFixed(1)})`);
      if (why.length) strandBad.push(`"${t.name}": ${why.join(', ')}`);
    }
    const strandSets = new Set(strands.map((t) => t.bulbs.map((b) => b.fill).join(' ')));
    check(
      `${size}: on Lights every colour tile is a drawn sign of four bulbs on one wire, a quarter of the tile apart, and no two tiles in the same four colours`,
      strands.length === config.catalogue.lightColours.filter((c) => c.id !== 'custom').length && strandBad.length === 0 && strandSets.size === strands.length,
      strandBad.length ? strandBad.join('; ') : `${strands.length} tiles: ${strands.map((t) => `${t.name} ${[...new Set(t.bulbs.map((b) => b.fill))].join(' ')}`).join('; ')}`,
    );
    const families = [...groups.keys()].filter((k) => k.includes('family ')).length;
    const designs = config.catalogue.ornamentFamilies.reduce((n, f) => n + f.designs.length, 0);
    const readDesigns = [...groups].filter(([k]) => k.includes('family ')).reduce((n, [, g]) => n + g.length, 0);
    check(
      `${size}: every tile of every group holds a drawn picture, not the plain glow`,
      plain.length === 0 && families === config.catalogue.ornamentFamilies.length && readDesigns === designs,
      plain.length ? `${plain.length} with no picture: ${plain.slice(0, 10).join('; ')}` : `${tiles} tiles in ${groups.size} groups, ${readDesigns} of ${designs} ornament designs in ${families} families`,
    );
    check(`${size}: no two tiles of one group hold the same picture`, alike.length === 0, alike.length ? `${alike.length} alike: ${alike.slice(0, 10).join('; ')}` : `${groups.size} groups: ${[...groups].map(([k, g]) => `${k.replace(/^.*, /, '')} ${g.length}`).join(', ')}`);

    // The brush colour: every design of every family and every finish, read before and after another colour is pressed.
    await page.click('#rail [data-a="step"][data-v="Ornaments"]');
    await page.waitForTimeout(250);
    const brush = () =>
      page.evaluate(() => ({
        colour: document.querySelector('#content [data-a="brush-colour"].on')?.dataset.v ?? '',
        pics: [...document.querySelectorAll('#content [data-family] .tile, #content .fin button')].map((t) => ({ name: `${t.dataset.a === 'brush-finish' ? 'finish ' : ''}${t.dataset.v}`, pic: t.querySelector('svg.art.pic')?.innerHTML ?? null })),
      }));
    const before = await brush();
    const other = await page.evaluate(() => [...document.querySelectorAll('#content [data-a="brush-colour"]')].find((b) => !b.classList.contains('on'))?.dataset.v ?? null);
    await page.click(`#content [data-a="brush-colour"][data-v="${other}"]`);
    await page.waitForTimeout(250);
    const after = await brush();
    const same = before.pics.filter((t, i) => t.pic === null || t.pic === after.pics[i]?.pic).map((t) => `"${t.name}"`);
    check(
      `${size}: an ornament tile's picture changes with the brush colour`,
      before.pics.length >= designs && after.colour === other && before.colour !== other && same.length === 0,
      same.length ? `${same.length} did not change from ${before.colour} to ${other}: ${same.slice(0, 10).join(', ')}` : `${before.pics.length} pictures (designs and finishes) changed from ${before.colour} to ${after.colour}`,
    );
    if (before.colour) await page.click(`#content [data-a="brush-colour"][data-v="${before.colour}"]`);
    await page.click(`#rail [data-a="step"][data-v="${steps[0]}"]`);
  }
}

// The sheet's heading is clear. The sheet blurs what lies behind it, and a browser may draw a scrolled row of tiles into
// that blur: then a tile's picture shows behind the heading, with hard edges. Read from the picture itself: in the band
// between the sheet's top and the tiles, away from the heading's own words and buttons, no pixel differs from its
// neighbour by more than 4 of 255.
async function headingBand(page) {
  const at = await page.evaluate(() => {
    const panel = document.getElementById('panel').getBoundingClientRect();
    const row = document.querySelector('#content .tiles').getBoundingClientRect();
    const drawn = [...document.querySelectorAll('#grab, #content .sec-h *')].filter((e) => e.getClientRects().length && (e.id === 'grab' || e.tagName === 'BUTTON' || !e.children.length));
    return { y0: Math.ceil(panel.top + 14), y1: Math.floor(row.top - 4), wide: innerWidth, taken: drawn.map((e) => { const r = e.getBoundingClientRect(); return [r.left - 4, r.right + 4]; }) };
  });
  if (at.y1 - at.y0 < 8) return { worst: null, free: 0, high: at.y1 - at.y0 };
  const png = await page.screenshot({ type: 'png', clip: { x: 0, y: at.y0, width: at.wide, height: at.y1 - at.y0 } });
  return page.evaluate(
    async ([data, taken]) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const px = g.getImageData(0, 0, c.width, c.height).data;
      const k = c.width / innerWidth;
      const free = (x) => x / k > 16 && x / k < innerWidth - 17 && !taken.some(([l, r]) => x / k >= l && x / k <= r);
      let worst = 0, where = null, cols = 0;
      for (let x = 0; x < c.width - 1; x++) {
        if (!free(x) || !free(x + 1)) continue;
        cols += 1;
        for (let y = 0; y < c.height; y++) {
          const i = (y * c.width + x) * 4;
          const d = Math.max(Math.abs(px[i] - px[i + 4]), Math.abs(px[i + 1] - px[i + 5]), Math.abs(px[i + 2] - px[i + 6]));
          if (d > worst) { worst = d; where = [Math.round(x / k), y]; }
        }
      }
      return { worst, where, free: cols, high: c.height };
    },
    [png.toString('base64'), at.taken],
  );
}

// On Themes on the upright tablet, where the row of looks scrolls under a heading with room beside its words. The
// fault this reads was seen to come and go, so a look is pressed several times (3, or presses=N on the command line):
// after each press (the row is drawn again and rests scrolled) and again as soon as the row stands at another place,
// the band is smooth. The look worn before is put back. The phone's heading leaves under 20 px free, too little to read.
async function headingSeen(page) {
  const presses = Number(process.argv.find((a) => a.startsWith('presses='))?.slice(8) ?? 3);
  for (const size of ['tablet-portrait']) {
    const [width, height] = SIZES[size];
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    await page.click('#rail [data-a="step"][data-v="Themes"]');
    await page.waitForTimeout(400);
    const worn = await page.evaluate(() => document.querySelector('#content .tiles.looks .tile.on')?.dataset.v ?? null);
    const rest = await headingBand(page);
    const read = [];
    let red = 0;
    let unread = rest.worst === null || rest.free < 100 ? 1 : 0;
    for (let n = 0; n < presses; n += 1) {
      const other = await page.evaluate((k) => { const t = [...document.querySelectorAll('#content .tiles.looks .tile:not(.over-tile)')].filter((e) => !e.classList.contains('on')); return t[k % t.length]?.dataset.v ?? null; }, n + 2);
      if (other === null) { unread += 1; break; }
      await page.click(`#content .tiles.looks .tile[data-v="${other}"]`);
      await page.mouse.move(width / 2, 2);
      await page.waitForTimeout(1200);
      const b0 = await headingBand(page);
      await page.evaluate(() => {
        const r = document.querySelector('#content .tiles.looks');
        r.scrollLeft = Math.max(0, (r.scrollWidth - r.clientWidth) / 3);
      });
      await page.waitForTimeout(300);
      const b1 = await headingBand(page);
      if ([b0, b1].some((b) => b.worst === null || b.free < 100)) unread += 1;
      else if (b0.worst > 4 || b1.worst > 4) red += 1;
      read.push(`${b0.worst} and ${b1.worst}${b1.worst > 4 && b1.where ? ` at x ${b1.where[0]}` : b0.worst > 4 && b0.where ? ` at x ${b0.where[0]}` : ''}`);
    }
    check(
      `${size}: on Themes no picture of a tile shows behind the sheet's heading: the band between the sheet's top and the tiles is smooth where the heading draws nothing`,
      red === 0 && unread === 0 && rest.worst <= 4 && read.length === presses,
      `${read.length} presses on a look, ${red} red${unread ? `, ${unread} not read` : ''}. At rest before any press: largest step ${rest.worst} of 255${rest.where ? ` at x ${rest.where[0]}` : ''} over ${rest.free} free columns and ${rest.high} rows. Each press, the largest step after it and as soon as the row is moved: ${read.join('; ')}`,
    );
    if (worn) await page.click(`#content .tiles.looks .tile[data-v="${worn}"]`);
    await page.waitForTimeout(400);
  }
}

// The names on the tiles at the five sizes, each step opened and each ornament family pressed. In the panel (desktop,
// laptop, tablet on its side) every look's name stands on one line, as the approved Themes pictures show. On the sheet
// (upright tablet, phone), where a name may take two lines, the drawing of a look's tree ends at or above the name, so
// the name lies on the ground and not on the tree's foot. Every other name on more than one line is named in the line.
async function namesSeen(page, config) {
  const steps = config.catalogue.steps;
  // With the word allnames every step is walked at the five sizes (about a minute more); without it only Themes.
  const ALL_NAMES = process.argv.includes('allnames');
  const panelBad = [];
  const sheetBad = [];
  const others = [];
  const looks = [];
  const feet = [];
  for (const size of ['desktop', 'laptop', 'tablet-landscape', 'tablet-portrait', 'phone']) {
    const [width, height] = SIZES[size];
    const sheet = size === 'tablet-portrait' || size === 'phone';
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    const read = async (step) => {
      const found = await page.evaluate(() => {
        const out = [];
        document.querySelectorAll('#content .tiles > .tile').forEach((t) => {
          const el = t.querySelector('.cp b') ?? t.querySelector('.nm');
          if (!el || !el.getClientRects().length || !el.firstChild) return;
          const range = document.createRange();
          range.selectNodeContents(el);
          const tops = [];
          for (const r of range.getClientRects()) if (r.width > 0 && !tops.some((y) => Math.abs(y - r.top) < r.height / 2)) tops.push(r.top);
          const base = t.closest('.looks') ? t.querySelector('svg.art.pic')?.children[2] : null;
          const box = t.getBoundingClientRect();
          out.push({ name: el.textContent ?? '', lines: tops.length, top: Math.min(...tops), foot: base ? base.getBoundingClientRect().bottom : null, look: !!t.closest('.looks'), wide: box.width });
        });
        return out;
      });
      for (const f of found) {
        if (f.look) {
          if (!sheet && f.lines !== 1) panelBad.push(`${size}: "${f.name}" on ${f.lines} lines in a card ${f.wide.toFixed(1)} px wide`);
          if (sheet && (f.foot === null || f.foot > f.top + 0.5)) sheetBad.push(`${size}: "${f.name}" lies ${f.foot === null ? 'over a drawing with no foot to read' : `${(f.foot - f.top).toFixed(1)} px over the tree's foot`}`);
          if (sheet && f.foot !== null) feet.push(`${size} "${f.name}" ${f.lines} ${f.lines === 1 ? 'line' : 'lines'}, ${(f.top - f.foot).toFixed(1)} px under the foot`);
          if (!sheet && f.name.length >= 18) looks.push(`${size} ${f.wide.toFixed(1)} px`);
          if (sheet && f.lines > 1 && size !== 'phone') others.push(`${size}, ${step}: "${f.name}"`);
        } else if (f.lines > 1) others.push(`${size}, ${step}: "${f.name}"`);
      }
      return found.filter((f) => f.look).length;
    };
    let seen = 0;
    for (const step of ALL_NAMES ? steps : ['Themes']) {
      await page.click(`#rail [data-a="step"][data-v="${step}"]`);
      await page.mouse.move(width / 2, 2);
      await page.waitForTimeout(250);
      if (step === 'Ornaments') {
        for (const f of config.catalogue.ornamentFamilies) {
          await page.click(`#content [data-a="family"][data-v="${f.id}"]`);
          await page.waitForTimeout(200);
          await read(step);
        }
      } else seen += await read(step);
    }
    if (seen !== config.catalogue.themes.length) (sheet ? sheetBad : panelBad).push(`${size}: ${seen} looks read, not ${config.catalogue.themes.length}`);
  }
  check(
    'panel: every look\'s name stands on one line on its card at the three panel sizes',
    panelBad.length === 0,
    panelBad.length ? panelBad.join('; ') : `${config.catalogue.themes.length} names on one line each; the card of the longest name: ${looks.join(', ')}. ${ALL_NAMES ? `Other names on more than one line at the five sizes, every step walked: ${others.length ? [...new Set(others)].join('; ') : 'none'}` : 'The other steps are walked with the word allnames'}`,
  );
  check(
    'sheet: on the upright tablet and the phone the drawing of a look ends at or above its name, so no name lies over the tree\'s foot',
    sheetBad.length === 0,
    sheetBad.length ? sheetBad.join('; ') : feet.join('; '),
  );
}

// Photo mode's name: at the five sizes and the three frames the look's name and its line lie inside the guide and over
// neither the tree nor its base. The tree is read from the page: every hang point with its radius, and the cone from
// the highest of them to the widest row. The base is not handed out by the scene, so it is taken as the box under the
// lowest hang points, as wide as the crown and 15 in 100 more, down by a quarter of the crown's height.
async function captionSeen(page, config) {
  const over = [];
  const away = [];
  const struck = [];
  const moved = [];
  let read = 0;
  for (const [size, [width, height]] of Object.entries(SIZES)) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    await page.click('#hud-tr [data-a="photo"]');
    for (const frame of config.catalogue.photoFrames) {
      await page.click(`#frames [data-a="frame"][data-v="${frame}"]`);
      await page.mouse.move(width / 2, 2);
      // The camera eases to the frame: wait until the tree stands still.
      let last = null;
      for (let i = 0; i < 40; i++) {
        await page.waitForTimeout(150);
        const p = await page.evaluate(() => window.__CTB.place(0));
        if (last && p && Math.abs(p.x - last.x) < 0.25 && Math.abs(p.y - last.y) < 0.25 && Math.abs(p.r - last.r) < 0.05) break;
        last = p;
      }
      const found = await page.evaluate(() => {
        const photo = document.getElementById('photo');
        const css = (n) => parseFloat(photo.style.getPropertyValue(n));
        const guide = { x: css('--gx'), y: css('--gy'), w: css('--gw'), h: css('--gh') };
        const boxes = ['cap-b', 'cap-s'].map((id) => {
          const range = document.createRange();
          range.selectNodeContents(document.getElementById(id));
          return range.getBoundingClientRect();
        });
        const cap = { x0: Math.min(...boxes.map((b) => b.left)), y0: Math.min(...boxes.map((b) => b.top)), x1: Math.max(...boxes.map((b) => b.right)), y1: Math.max(...boxes.map((b) => b.bottom)) };
        const pts = [];
        for (let at = 0; at < 4000; at++) {
          const p = window.__CTB.place(at);
          if (p) pts.push(p);
        }
        const x0 = Math.min(...pts.map((p) => p.x - p.r));
        const x1 = Math.max(...pts.map((p) => p.x + p.r));
        const y0 = Math.min(...pts.map((p) => p.y - p.r));
        const y1 = Math.max(...pts.map((p) => p.y + p.r));
        const mid = (x0 + x1) / 2;
        const tall = y1 - y0;
        // What stands under the crown: by the scene's own box of the whole tree where the page has it (__CTB.treeBox),
        // else a quarter of the crown's height, a little wider than the crown.
        const whole = window.__CTB.treeBox?.() ?? null;
        const base = whole ? { x0: whole.left, x1: whole.right, y0: y1, y1: whole.bottom } : { x0: mid - ((x1 - x0) / 2) * 1.15, x1: mid + ((x1 - x0) / 2) * 1.15, y0: y1, y1: y1 + tall * 0.25 };
        const onPoint = pts.filter((p) => p.x + p.r > cap.x0 && p.x - p.r < cap.x1 && p.y + p.r > cap.y0 && p.y - p.r < cap.y1).length;
        // The cone: at height y the crown is as wide as its share of the way down from the tip.
        let onCone = 0;
        let onBase = 0;
        for (let i = 0; i <= 12; i++) {
          for (let j = 0; j <= 6; j++) {
            const x = cap.x0 + ((cap.x1 - cap.x0) * i) / 12;
            const y = cap.y0 + ((cap.y1 - cap.y0) * j) / 6;
            if (y >= y0 && y <= y1 && Math.abs(x - mid) <= ((x1 - x0) / 2) * ((y - y0) / tall)) onCone += 1;
            if (x >= base.x0 && x <= base.x1 && y >= base.y0 && y <= base.y1) onBase += 1;
          }
        }
        const inGuide = cap.x0 >= guide.x - 1 && cap.x1 <= guide.x + guide.w + 1 && cap.y0 >= guide.y - 1 && cap.y1 <= guide.y + guide.h + 1;
        // The guide's corner marks: each line a mark draws, as a box, beside every line of the words.
        const lines = [];
        for (const m of photo.querySelectorAll('.corners i')) {
          const b = m.getBoundingClientRect();
          const cs = getComputedStyle(m);
          const w = (n) => parseFloat(cs[n]) || 0;
          if (w('borderTopWidth')) lines.push([b.left, b.top, b.right, b.top + w('borderTopWidth')]);
          if (w('borderRightWidth')) lines.push([b.right - w('borderRightWidth'), b.top, b.right, b.bottom]);
          if (w('borderBottomWidth')) lines.push([b.left, b.bottom - w('borderBottomWidth'), b.right, b.bottom]);
          if (w('borderLeftWidth')) lines.push([b.left, b.top, b.left + w('borderLeftWidth'), b.bottom]);
        }
        const wordRects = ['cap-b', 'cap-s'].flatMap((id) => {
          const range = document.createRange();
          range.selectNodeContents(document.getElementById(id));
          return [...range.getClientRects()];
        });
        const struck = lines.filter((l) => wordRects.some((w) => w.width > 0 && w.height > 0 && l[2] > w.left && l[0] < w.right && l[3] > w.top && l[1] < w.bottom));
        const mark = { lines: lines.length, struck: struck.map((l) => l.map((v) => Math.round(v)).join(',')) };
        // Where the approved pictures have the name, in rem from the window's left and foot (references/drafts/mock/mock.css):
        // UI-D12 on the wide layout, UI-TL6 on the compact one, UI-P11 and UI-TP7 on the sheet.
        const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
        const due = { wide: [7, 9], compact: [5.25, 8.6], sheet: [2, 9.4] }[document.getElementById('app').dataset.layout];
        const box = document.querySelector('#photo .cap').getBoundingClientRect();
        const off = [box.left - due[0] * rem, box.bottom - (innerHeight - due[1] * rem)];
        const approvedPlace = Math.abs(off[0]) <= 8 && Math.abs(off[1]) <= 8;
        const r = (n) => Math.round(n);
        return {
          points: pts.length,
          onPoint,
          onCone,
          onBase,
          inGuide,
          mark,
          capAt: photo.dataset.capAt,
          approvedPlace,
          off: off.map((v) => Math.round(v * 10) / 10),
          where: photo.dataset.cap,
          words: document.getElementById('cap-b').textContent.length > 0 && cap.x1 - cap.x0 > 8,
          says: `name ${r(cap.x0)},${r(cap.y0)} to ${r(cap.x1)},${r(cap.y1)}; tree ${r(x0)},${r(y0)} to ${r(x1)},${r(y1)}; base to ${r(base.y1)}${whole ? ' by the scene\'s box' : ''}; guide ${r(guide.x)},${r(guide.y)} ${r(guide.w)}x${r(guide.h)}`,
        };
      });
      read += 1;
      const why = [];
      if (!found.words) why.push('no name drawn');
      if (found.points < 100) why.push(`only ${found.points} hang points read`);
      // The frame the approved pictures show at this size: there the name stands at their place, which may lie outside the guide.
      const shown = frame === (height > width ? 'Tall' : 'Wide');
      if (found.mark.lines !== 8) struck.push(`${size}, ${frame}: ${found.mark.lines} lines of corner marks read, 8 wanted`);
      else if (found.mark.struck.length) struck.push(`${size}, ${frame}: a mark's line at ${found.mark.struck.join(' and ')} runs through the words (${found.says})`);
      // Where a mark would run through the words at the approved place the name stands inside the guide, as in the other frames.
      if (shown && found.capAt === 'guide') moved.push(`${size} ${frame}: ${found.off[0]} px right and ${found.off[1]} px down of the approved place, at the ${found.where}`);
      else if (shown) {
        if (!found.approvedPlace) away.push(`${size}, ${frame}: ${found.off[0]} px right and ${found.off[1]} px down of the approved place, at the ${found.where} (${found.says})`);
        else away.note = `${away.note ?? ''}${size} ${frame}: ${found.off[0]}, ${found.off[1]} px off. `;
      }
      // One rule for every window and every frame: the name and its line lie inside the guide.
      if (!found.inGuide) why.push('outside the guide');
      if (found.onPoint) why.push(`over ${found.onPoint} hang points`);
      if (found.onCone) why.push('over the crown');
      if (found.onBase) why.push('over the base');
      if (why.length) over.push(`${size}, ${frame}: ${why.join(', ')} (${found.says})`);
      else if (size === 'phone' || size === 'desktop') over.note = `${over.note ?? ''}${size} ${frame}: ${found.says}. `;
    }
    await page.click(`#frames [data-a="frame"][data-v="${config.catalogue.photoFrames[0]}"]`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
  check("photo mode: in the frame the approved pictures show at each of the five sizes the look's name stands at their place, within 8 px, or inside the guide where the approved place lies outside it or a corner mark would run through it there", away.length === 0 && read === 15, away.length ? away.join('; ') : `${away.note ?? ''}${moved.length ? `Inside the guide: ${moved.join('; ')}.` : 'None moved.'}`);
  check("photo mode: no line of the guide's corner marks runs through the look's name or the line under it, at the five sizes and the three frames", struck.length === 0 && read === 15, struck.length ? struck.join('; ') : `${read} states read, 8 lines of marks each`);
  check("photo mode: the look's name lies over neither the tree nor its base, and inside the guide, at the five sizes and the three frames", over.length === 0 && read === 15, over.length ? `${over.length} of ${read}: ${over.slice(0, 8).join('; ')}` : `${read} read; ${over.note ?? ''}`);
}

// No WebGL: the plain page shows. The page is loaded again with the browser refusing a WebGL2 context.
async function noWebglSeen(page, cap) {
  const before = cap.errors.length;
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      return /webgl/.test(String(kind)) ? null : real.call(this, kind, ...rest);
    };
  });
  const bad = [];
  let said = '';
  for (const size of ['laptop', 'phone']) {
    const [width, height] = SIZES[size];
    await page.setViewportSize({ width, height });
    await page.reload({ waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('#nogl', { timeout: 60000 });
    await page.waitForTimeout(300);
    const f = await page.evaluate(() => {
      const box = document.getElementById('nogl');
      const r = box.getBoundingClientRect();
      const shown = (id) => !!document.getElementById(id) && document.getElementById(id).getClientRects().length > 0;
      return {
        title: box.querySelector('h1')?.textContent ?? '',
        line: box.querySelector('p')?.textContent ?? '',
        inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.width > 100,
        canvas: document.querySelectorAll('canvas').length,
        controls: ['panel', 'rail', 'hud-tr', 'loader'].filter(shown),
      };
    });
    said = `"${f.title}" | "${f.line}"`;
    if (!f.title || !f.line) bad.push(`${size}: no words`);
    if (!f.inside) bad.push(`${size}: the page does not fit the window`);
    if (f.canvas) bad.push(`${size}: ${f.canvas} canvas left`);
    if (f.controls.length) bad.push(`${size}: still shown: ${f.controls.join(', ')}`);
    if (process.env.CTB_NOGL_PICTURE) await page.screenshot({ path: `${process.env.CTB_NOGL_PICTURE}-${size}.jpg`, type: 'jpeg', quality: 86 });
  }
  const errors = cap.errors.slice(before);
  check('no WebGL: the plain page shows its title and its sentence, with no controls, at laptop and phone size', bad.length === 0 && errors.length === 0, bad.length || errors.length ? [...bad, ...errors.slice(0, 2)].join('; ') : said);
}

// What the kit asks of the review menu (kit/02-SUBJECT.md, line 126): opened by a key not in the tab order; frame
// rate, quality level, counts, and the film's shots. The jump to a shot is not built, and no line here says it is.
// The menu is open when this is called. node tools/ui-check.mjs --menu runs it alone.
async function menuSeen(page) {
  // What the kit asks of the menu (kit/02-SUBJECT.md, line 126): opened by a key not in the tab order; frame rate,
  // quality level, counts, and the film's shots. The jump to a shot is not built, and no line here says it is.
  const review = await page.evaluate(() => {
    const menu = document.getElementById('menu');
    const rows = [...menu.querySelectorAll('dt')].map((dt) => [dt.textContent, dt.nextElementSibling?.textContent ?? '']);
    const shots = [...menu.querySelectorAll('#menu-shots li')].map((li) => li.dataset.shot);
    const film = window.__CTB.film().shots.map((x) => x.code);
    const openers = [...document.querySelectorAll('[data-a="menu"], [aria-controls="menu"]')].length;
    const inTab = [...menu.querySelectorAll('a, button, input, select, textarea, [tabindex]')].filter((el) => el.tabIndex >= 0).length;
    const r = menu.getBoundingClientRect();
    const info = window.__CTB.info();
    return { species: info.design.species, lights: info.design.lights, bulbs: info.counts?.bulbs ?? null, rows, shots, film, openers, inTab, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
  });
  const menuRow = (re) => review.rows.find(([k]) => re.test(k))?.[1] ?? '';
  // The Lights row reads the scene: a bare number on a tree that carries a strand; on a tree that carries none, the
  // words of the copy (added.review.lightsNotDrawn) with the design's own count.
  const template = /lightsNotDrawn: \(n: number\): string => `([^`]*)`/.exec(readFileSync('src/ui/copy.ts', 'utf8'))?.[1] ?? null;
  const notDrawn = template === null ? null : template.replace('${n}', String(review.lights));
  const lightsRow = menuRow(/lights/i);
  const bare = /^\d+$/.test(lightsRow);
  const lightsOk = bare ? review.bulbs === null || review.bulbs > 0 || review.lights === 0 : notDrawn !== null && lightsRow === notDrawn && !review.bulbs;
  const lightsCase = bare
    ? `a tree that carries a strand (${review.species}, ${review.bulbs} bulbs drawn): a bare number`
    : `a tree that carries no strand (${review.species}, ${review.bulbs} bulbs drawn, ${review.lights} in the design): ${lightsRow === notDrawn ? 'the words of the copy' : `not the words of the copy, "${notDrawn}"`}`;
  check(
    'the review menu shows frame rate, quality level, counts and every shot of the film, and no control opens it',
    /^\d+(\.\d+)?$/.test(menuRow(/frames a second/i)) && /^(high|medium|low)$/.test(menuRow(/quality/i)) && /\d/.test(menuRow(/triangles/i)) && /^\d+$/.test(menuRow(/ornaments/i)) && lightsOk &&
      review.film.length > 0 && review.shots.join() === review.film.join() && review.openers === 0 && review.inside,
    `frame rate ${menuRow(/frames a second/i)}, level ${menuRow(/quality/i)}, triangles ${menuRow(/triangles/i)}, ornaments ${menuRow(/ornaments/i)}, lights "${lightsRow}", met on ${lightsCase}; ${review.shots.length} of ${review.film.length} shots listed; ${review.openers} controls open it; ${review.inTab} stops in the tab order inside it`,
  );
  if (process.env.CTB_MENU_PICTURE) await page.screenshot({ path: process.env.CTB_MENU_PICTURE, type: 'jpeg', quality: 86 });
}

async function seen(parts) {
  const config = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width: 1440, height: 900 }, mode: 'live' });
  try {
    const page = cap.page;
    await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
    for (const [name, part] of [['tiles', () => tilesSeen(page, config)], ['heading', () => headingSeen(page)], ['names', () => namesSeen(page, config)], ['caption', () => captionSeen(page, config)]]) {
      if (!parts.includes(name)) continue;
      try {
        await part();
      } catch (err) {
        check(`the ${name} check ran to its end`, false, String(err).split('\n')[0]);
      }
    }
    if (parts.includes('menu')) {
      try {
        await page.setViewportSize({ width: SIZES.laptop[0], height: SIZES.laptop[1] });
        await page.keyboard.press('`');
        await page.waitForTimeout(900);
        await menuSeen(page);
        await page.keyboard.press('`');
      } catch (err) {
        check('the menu check ran to its end', false, String(err).split('\n')[0]);
      }
    }
    check('the page of the tile and photo name checks raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
    if (parts.includes('nogl')) {
      try {
        await noWebglSeen(page, cap);
      } catch (err) {
        check('the no WebGL check ran to its end', false, String(err).split('\n')[0]);
      }
    }
  } finally {
    await cap.close();
  }
}
// node tools/ui-check.mjs --touch runs only this. Touch, at the phone and the upright tablet, with the browser's own
// touch input: a window that has touch, taps by the browser's touchscreen, and drags and the two-finger pinch as
// touch events sent through the browser's input interface (Input.dispatchTouchEvent), never mouse events. Every line
// names what it measured. What a real phone adds (its own browser bars, pull to refresh, the home bar) is not seen here.
async function touchWalk(page, cdp, size, half = null) {
  const info = () => page.evaluate(() => window.__CTB.info());
  const ats = async () => (await info()).design.ornaments.map((o) => o.at);
  const settle = async (ms = 300) => {
    await page.waitForTimeout(ms);
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok(0)))));
  };
  // The browser answers a touch once the page has taken it. A touch it never answers is named, not waited on.
  let doing = 'the start';
  const trace = (what) => {
    doing = what;
    if (process.env.CTB_TOUCH_TRACE) console.error(`${size}: ${what}`);
  };
  const touch = (type, points) =>
    Promise.race([
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, i) => ({ x: Math.round(p.x), y: Math.round(p.y), id: i })) }),
      new Promise((_, no) => setTimeout(() => no(new Error(`the browser did not answer a touch (${type}) within 15 s, during ${doing}`)), 15000)),
    ]);
  // The view comes to rest after a gesture (the turn is played, not set): read only once it stands still.
  const calm = async () => {
    let last = '';
    for (let i = 0; i < 24; i++) {
      const v = (await info()).view;
      const now = `${v.turn}|${v.tilt}|${v.closer}`;
      if (now === last) return v;
      last = now;
      await page.waitForTimeout(250);
    }
    return (await info()).view;
  };
  const tap = async (p) => {
    await page.touchscreen.tap(p.x, p.y);
    await settle();
  };
  // One finger from a to b in steps, held a moment at the end so a drag is never read as a fling.
  const drag = async (a, b, steps = 6) => {
    await touch('touchStart', [a]);
    for (let i = 1; i <= steps; i++) {
      await touch('touchMove', [{ x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps }]);
      await page.waitForTimeout(24);
    }
    await page.waitForTimeout(120);
    await touch('touchEnd', []);
    await settle();
  };
  // Two fingers level with one another round c, from `from` apart to `to` apart.
  const pinch = async (c, from, to, steps = 6) => {
    const two = (d) => [{ x: c.x - d / 2, y: c.y }, { x: c.x + d / 2, y: c.y }];
    await touch('touchStart', two(from));
    for (let i = 1; i <= steps; i++) {
      await touch('touchMove', two(from + ((to - from) * i) / steps));
      await page.waitForTimeout(24);
    }
    await page.waitForTimeout(120);
    await touch('touchEnd', []);
    await settle();
  };
  // What the page itself did: scrolled, zoomed, or selected text.
  const pageNow = () =>
    page.evaluate(() => ({
      scroll: Math.abs(scrollX) + Math.abs(scrollY) + Math.abs(document.scrollingElement.scrollTop) + Math.abs(document.body.scrollTop),
      scale: visualViewport.scale,
      shift: Math.abs(visualViewport.offsetTop) + Math.abs(visualViewport.offsetLeft),
      selected: String(getSelection()).length,
    }));
  // Left alone the tree sways a little (src/app/easing.ts, DRIFT_TURN: 2 degrees to each side), so a turn that was
  // not touched is one that stays inside that swing. A drag across the tree turns it by tens of degrees.
  const SWAY = 4.1;
  const turned = (a, b) => Math.abs(((b - a + 540) % 360) - 180);
  const still = (p) => p.scroll === 0 && Math.abs(p.scale - 1) < 0.001 && p.shift < 0.5 && p.selected === 0;
  const pages = [];
  const note = async (after) => {
    pages.push({ after, ...(await pageNow()) });
    trace(`after ${after}`);
  };
  // Free hang points in sight, on the picture, each the pick of its own middle, clear of one another and of what hangs.
  const freeSpots = (want, apart) =>
    page.evaluate(
      ([n, far]) => {
        const taken = [...new Set(window.__CTB.info().design.ornaments.map((o) => o.at))].map((t) => window.__CTB.place(t)).filter(Boolean);
        const out = [];
        for (let at = 0; at < 4000 && out.length < n; at++) {
          const p = window.__CTB.place(at);
          if (!p || window.__CTB.pick(p.x, p.y) !== at) continue;
          if (document.elementFromPoint(p.x, p.y)?.id !== 'view') continue;
          if (out.some((q) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < far * far)) continue;
          if (taken.some((q) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < 30 * 30)) continue;
          out.push({ at, x: p.x, y: p.y });
        }
        return out;
      },
      [want, apart],
    );
  // The first of the points that lies bare on the picture now (no tag, no button over it).
  const bare = (points) => page.evaluate((ps) => ps.find((p) => document.elementFromPoint(p.x, p.y)?.id === 'view') ?? null, points);
  const marker = () =>
    page.evaluate(() => {
      const m = document.getElementById('marker');
      const buttons = ['sel-move', 'sel-copy', 'sel-remove'].map((a) => {
        const b = m.querySelector(`[data-a="${a}"]`);
        const r = b.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        return { a, label: b.getAttribute('aria-label'), x, y, w: r.width, h: r.height, hit: document.elementFromPoint(x, y)?.closest('[data-a]')?.dataset.a === a, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
      });
      return { shown: m.classList.contains('show') && !m.hidden, tag: m.querySelector('.mk-tag').textContent, selected: window.__CTB.info().view.selected, buttons };
    });
  const onTree = async () => Number(((await page.evaluate(() => document.getElementById('content').textContent)).match(/(\d+) on tree/) ?? [])[1] ?? NaN);
  const line = (name, ok, detail) => check(`${size}, by touch: ${name}`, ok, detail);

  await page.locator('#rail [data-a="step"][data-v="Ornaments"]').tap();
  await settle(700);
  const layout = await page.evaluate(() => `${document.getElementById('app').dataset.layout} ${innerWidth}x${innerHeight}, touch points ${navigator.maxTouchPoints}, coarse pointer ${matchMedia('(pointer: coarse)').matches}`);
  const d0 = await ats();
  const said0 = await onTree();
  const apart = size === 'phone' ? 26 : 46;
  // Decision (337): with a full tree the phone's first view shows few free places, and a visitor reaches one by the
  // page's own gestures. So what lies free at rest is told and not judged. The walk then makes its own room by the
  // page's own path, closer by the pinch (two fingers from 70 to 110 px apart, once: a third of the way, where the
  // tree still stands whole with bare picture beside it); there it must find its 5 or more, and it goes on from there.
  const rest = await freeSpots(8, apart);
  const v0 = await calm();
  tell(`${size}, by touch: free hang points in sight at rest`, `${rest.length} of the 8 asked for, ${apart} px from one another and 30 px clear of what hangs; closer ${v0.closer.toFixed(3)}; ${d0.length} ornaments hang`);
  const room = await page.evaluate(() => {
    const ys = [];
    for (let at = 0; at < 4000; at++) {
      const p = window.__CTB.place(at);
      if (p) ys.push(p.y);
    }
    return { x: innerWidth / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  });
  trace('the pinch that makes room');
  await pinch(room, 70, 110);
  const v1 = await calm();
  const spots = await freeSpots(8, apart);
  line(
    'the page is a sheet with touch and the scene gives free hang points to tap',
    /^sheet/.test(layout) && spots.length >= 5,
    `${layout}; at rest ${rest.length} free hang points in sight; closer by the pinch (two fingers from 70 to 110 px apart at ${room.x.toFixed(0)}, ${room.y.toFixed(0)}; closer ${v0.closer.toFixed(3)} to ${v1.closer.toFixed(3)}): ${spots.length} free hang points in sight; ${d0.length} ornaments hang`,
  );
  if (spots.length < 5) return;

  let afterPinch = null;
  if (half !== 'sheet') {
  // 1. A tap on a free place hangs the chosen ornament.
  const a = spots[0];
  await tap(a);
  const d1 = await ats();
  const hung = d1.find((x) => !d0.includes(x));
  const said1 = await onTree();
  line('a tap on a free place of the tree hangs the chosen ornament', d1.length === d0.length + 1 && hung !== undefined && said1 === said0 + 1, `tapped hang point ${a.at} at ${a.x.toFixed(0)}, ${a.y.toFixed(0)}; the design went from ${d0.length} to ${d1.length} ornaments, the new one on hang point ${hung}; the sheet says ${said0} then ${said1} on tree`);
  await note('the tap that hangs');
  if (hung === undefined) return;

  // 2. A tap on a hung ornament selects it; Move, Copy and Remove each work by a tap.
  const off = await page.evaluate(() => {
    const ps = [];
    for (let at = 0; at < 4000; at++) {
      const p = window.__CTB.place(at);
      if (p) ps.push(p);
    }
    const x0 = Math.min(...ps.map((p) => p.x)), x1 = Math.max(...ps.map((p) => p.x)), y0 = Math.min(...ps.map((p) => p.y)), y1 = Math.max(...ps.map((p) => p.y));
    for (const [x, y] of [[x1 + 26, (y0 + y1) / 2], [x0 - 26, (y0 + y1) / 2], [x1 + 26, y0 + 30], [x0 - 26, y0 + 30]]) {
      if (x > 4 && x < innerWidth - 4 && document.elementFromPoint(x, y)?.id === 'view' && window.__CTB.pick(x, y) === null) return { x, y, box: [x0, y0, x1, y1].map(Math.round) };
    }
    return null;
  });
  if (off) await tap(off);
  const cleared = (await info()).view.selected;
  // The ornament is pressed where the scene picks it, as the carry check presses it (decision (348), point 3), once
  // the view rests on the turn the pinch left it at (decision (399)).
  const rested = await steadyTurn(page, v1.turn, 'the tap on the hung ornament');
  const ph = await pressWhere(page, hung);
  await tap(ph);
  await settle(600);
  const m1 = await marker();
  const labels = m1.buttons.map((b) => `${b.label} ${b.w.toFixed(0)}x${b.h.toFixed(0)}${b.hit ? '' : ' (covered)'}${b.inside ? '' : ' (off the window)'}`).join(', ');
  line(
    'a tap on a hung ornament selects it and its tag shows with Move, Copy and Remove',
    off !== null && cleared === null && m1.selected === hung && m1.shown && m1.tag.length > 3 && m1.buttons.every((b) => b.hit && b.inside && b.label),
    `${off ? `a tap beside the tree at ${off.x.toFixed(0)}, ${off.y.toFixed(0)} left selected ${cleared}` : 'no bare place beside the tree to tap'}; ${pressSaid(hung, ph)} (the view stood on its turn of ${v1.turn.toFixed(3)} degrees for two frames in a row after ${rested.frames}), selected ${m1.selected}; tag "${m1.tag}"; buttons ${labels}`,
  );
  // The tag as a picture, for a report: CTB_TAG_PICTURE=/path/name.jpg.
  if (process.env.CTB_TAG_PICTURE) await page.screenshot({ path: process.env.CTB_TAG_PICTURE.replace(/(\.\w+)$/, `-${size.replace(/\s+/g, '-')}$1`), type: 'jpeg', quality: 88 });
  if (m1.selected !== hung) return;
  const button = (m, name) => m.buttons.find((b) => b.a === name);
  // The tag's buttons keep the size the approved page draws and each takes a touch over a larger box: the least
  // touch height, and across to the midpoint of the gap to its neighbour (the two at the ends reach out to the least
  // width). The boxes are read from the page point by point: which button a touch at that point goes to.
  const reach = await page.evaluate(() => {
    const bar = document.querySelector('#marker .mk-bar');
    return [...bar.querySelectorAll('button')].map((b) => {
      const r = b.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const mine = (x, y) => document.elementFromPoint(x, y) === b;
      let l = cx, rr = cx, t = cy, bt = cy;
      while (mine(l - 0.5, cy) && cx - l < 90) l -= 0.5;
      while (mine(rr + 0.5, cy) && rr - cx < 90) rr += 0.5;
      while (mine(cx, t - 0.5) && cy - t < 90) t -= 0.5;
      while (mine(cx, bt + 0.5) && bt - cy < 90) bt += 0.5;
      return { a: b.dataset.a, w: r.width, h: r.height, left: r.left, right: r.right, cx, cy, l, r: rr, t, b: bt };
    });
  });
  const least = JSON.parse(readFileSync('config/showcase.json', 'utf8')).screens.minTouchPx;
  const rw = (b) => b.r - b.l + 0.5, rh = (b) => b.b - b.t + 0.5;
  const meet = reach.slice(1).map((b, i) => b.l - reach[i].r);
  line(
    "the tag's buttons keep their drawn size and each takes a touch over the least touch size, the boxes meeting and not overlapping",
    reach.length === 3 && reach.every((b) => rh(b) >= least - 0.6) && rw(reach[0]) >= least - 0.6 && rw(reach[2]) >= least - 0.6 && rw(reach[1]) >= reach[1].w && meet.every((g) => g >= 0 && g <= 1),
    `drawn ${reach.map((b) => `${b.w.toFixed(1)} by ${b.h.toFixed(1)}`).join(', ')}, middles ${reach.slice(1).map((b, i) => (b.cx - reach[i].cx).toFixed(1)).join(' and ')} px apart; a touch goes to Move over ${rw(reach[0]).toFixed(1)} by ${rh(reach[0]).toFixed(1)} px, to Copy over ${rw(reach[1]).toFixed(1)} by ${rh(reach[1]).toFixed(1)}, to Remove over ${rw(reach[2]).toFixed(1)} by ${rh(reach[2]).toFixed(1)}; between two boxes ${meet.map((g) => g.toFixed(1)).join(' and ')} px (read in half pixels); the least touch size of the config is ${least} px`,
  );
  const pressedNow = () => page.evaluate(() => ['sel-move', 'sel-copy'].map((a) => document.querySelector(`#marker [data-a="${a}"]`).getAttribute('aria-pressed')).join(' '));
  // A tap 5 px outside the drawn edge of Move presses Move.
  const outside = { x: reach[0].left - 5, y: reach[0].cy };
  const under = await page.evaluate((p) => document.elementFromPoint(p.x, p.y)?.closest('#marker .mk-bar') ? 'the bar' : document.elementFromPoint(p.x, p.y)?.id ?? 'nothing', outside);
  await tap(outside);
  const p1 = await pressedNow();
  const dOut = await ats();
  line('a tap 5 px outside the drawn edge of Move presses Move', p1 === 'true false' && JSON.stringify(dOut) === JSON.stringify(d1) && (await info()).view.selected === hung, `tapped ${outside.x.toFixed(1)}, ${outside.y.toFixed(1)}, 5 px left of Move's drawn edge at ${reach[0].left.toFixed(1)}; Move and Copy pressed before "false false", after "${p1}"; ${d1.length} then ${dOut.length} ornaments; selected ${(await info()).view.selected}`);
  // A tap midway between Move and Copy goes to one of the two and never to the tree.
  const midway = { x: (reach[0].right + reach[1].left) / 2, y: reach[0].cy };
  await tap(midway);
  const p2 = await pressedNow();
  const dMid = await ats();
  const selMid = (await info()).view.selected;
  line('a tap midway between two buttons of the tag goes to one of them and never to the tree', p2 !== p1 && JSON.stringify(dMid) === JSON.stringify(d1) && selMid === hung, `tapped ${midway.x.toFixed(1)}, ${midway.y.toFixed(1)}, the middle of the ${(reach[1].left - reach[0].right).toFixed(1)} px between Move and Copy; Move and Copy pressed "${p1}" before and "${p2}" after (${p2 === 'false false' ? 'it went to Move, which let go' : p2 === 'false true' ? 'it went to Copy' : 'it went to neither'}); ${d1.length} then ${dMid.length} ornaments; selected ${selMid}; (a touch there lies over ${under === 'the bar' ? 'the bar' : 'the picture'} 5 px out)`);
  // Move
  if ((await pressedNow()) !== 'true false') await tap(button(m1, 'sel-move'));
  const armedMove = await page.evaluate(() => document.querySelector('#marker [data-a="sel-move"]').getAttribute('aria-pressed'));
  const to = await bare(spots.slice(1));
  await tap(to);
  const d2 = await ats();
  const moved = d2.find((x) => !d1.includes(x));
  line('Move, then a tap on a free place, moves the ornament there', armedMove === 'true' && d2.length === d1.length && moved !== undefined && !d2.includes(hung), `Move pressed (aria-pressed ${armedMove}); tapped hang point ${to?.at}; the ornament left ${hung} and hangs on ${moved}; ${d1.length} then ${d2.length} ornaments`);
  // Copy
  await settle(500);
  let m2 = await marker();
  let again2 = '';
  if (m2.selected !== moved && moved !== undefined) {
    await steadyTurn(page, v1.turn, 'the tap that selects the moved ornament again');
    const pm = await pressWhere(page, moved);
    again2 = `${pressSaid(moved, pm)}, to select it again; `;
    await tap(pm);
    await settle(500);
    m2 = await marker();
  }
  await tap(button(m2, 'sel-copy'));
  const d3a = await ats();
  const to2 = await bare(spots.slice(1).filter((p) => p.at !== to?.at && !d3a.includes(p.at)));
  await tap(to2);
  const all = (await info()).design.ornaments;
  const src = all.find((o) => o.at === moved);
  const dup = all.find((o) => !d2.includes(o.at));
  const same = !!src && !!dup && Object.keys(src).every((k) => k === 'at' || JSON.stringify(src[k]) === JSON.stringify(dup[k]));
  line('Copy, then a tap on a free place, hangs the same ornament there', d3a.length === d2.length && all.length === d2.length + 1 && same, `${again2}Copy pressed with ${m2.selected} selected: ${d3a.length} ornaments, none added by the press; tapped hang point ${to2?.at}; ${all.length} ornaments, the new one on ${dup?.at}, ${same ? 'the same in every field but its place' : 'not the same'}`);
  // Remove
  await settle(500);
  let m3 = await marker();
  let again3 = '';
  if (m3.selected === null && dup) {
    await steadyTurn(page, v1.turn, 'the tap that selects the copy');
    const pd = await pressWhere(page, dup.at);
    again3 = `${pressSaid(dup.at, pd)}, to select it; `;
    await tap(pd);
    await settle(500);
    m3 = await marker();
  }
  const gone = m3.selected;
  await tap(button(m3, 'sel-remove'));
  const d4 = await ats();
  line('Remove takes the selected ornament off', gone !== null && !d4.includes(gone) && d4.length === all.length - 1, `${again3}Remove pressed with ${gone} selected; ${all.length} then ${d4.length} ornaments`);
  await note('the taps on the tag');

  // 3. One finger dragged on the tree turns it and hangs nothing.
  if (off) await tap(off);
  const before = await info();
  const wide = await page.evaluate(() => innerWidth);
  const free = await bare((await freeSpots(8, apart)).filter((p) => p.x > 110 && p.x < wide - 40));
  const start = free ?? off;
  const end = { x: start.x - 90, y: start.y };
  await drag(start, end);
  await calm();
  const after = await info();
  line(
    'one finger dragged on the tree turns it and hangs nothing',
    turned(before.view.turn, after.view.turn) > 3 * SWAY && JSON.stringify(after.design.ornaments) === JSON.stringify(before.design.ornaments) && after.view.selected === null,
    `dragged from ${start.x.toFixed(0)}, ${start.y.toFixed(0)} to ${end.x.toFixed(0)}, ${end.y.toFixed(0)}; turn ${before.view.turn.toFixed(1)} to ${after.view.turn.toFixed(1)} degrees, tilt ${before.view.tilt.toFixed(2)} to ${after.view.tilt.toFixed(2)}; ornaments ${before.design.ornaments.length} then ${after.design.ornaments.length}, the same list; selected ${after.view.selected}`,
  );
  await note('the drag that turns');

  // 4. Two fingers: apart comes closer, together goes back, and neither passes the limits.
  const box = off?.box ?? [0, 80, 390, 400];
  const c = { x: wide / 2, y: (box[1] + box[3]) / 2 };
  const c0 = (await info()).view.closer;
  await pinch(c, 70, 110);
  const c1 = (await info()).view.closer;
  await pinch(c, 40, 280);
  const c2 = (await info()).view.closer;
  await pinch(c, 280, 40);
  const c3 = (await info()).view.closer;
  await pinch(c, 280, 40);
  const c4 = (await info()).view.closer;
  await calm();
  afterPinch = await info();
  line(
    'two fingers moved apart bring the camera closer, moved together take it back, inside its limits',
    c1 > c0 && c2 >= c1 && c2 <= 1 && c3 < c2 && c4 <= c3 && c4 >= 0 && JSON.stringify(afterPinch.design.ornaments) === JSON.stringify(after.design.ornaments),
    `closer ${c0.toFixed(3)} before; fingers 70 to 110 px apart: ${c1.toFixed(3)}; 40 to 280 px: ${c2.toFixed(3)} (the limit is 1); 280 to 40 px: ${c3.toFixed(3)}; once more: ${c4.toFixed(3)} (the limit is 0); nothing hung (${afterPinch.design.ornaments.length} ornaments)`,
  );
  await note('the pinch on the tree');

  // 4b. Outside the Ornaments step an ornament is no handle (decisions (1185), A.1 and (1279), 6): a drag begun ON a
  // hung ornament turns the tree, and the count of ornaments and the undo arrow stand still. Then back to Ornaments,
  // and the view is read anew for the lines after this one.
  const away = await page.evaluate(() => [...document.querySelectorAll('#rail [data-a="step"]')].map((b) => b.dataset.v).find((v) => v !== 'Ornaments' && v !== 'Themes') ?? null);
  if (away) {
    await page.locator(`#rail [data-a="step"][data-v="${away}"]`).tap();
    await settle(400);
    await calm();
    const arrow = () => page.evaluate(() => [...document.querySelectorAll('[data-a="undo"]')].map((b) => b.disabled).join(','));
    const ball = await page.evaluate(() => {
      const c = window.__CTB;
      for (const o of c.info().design.ornaments) {
        const p = c.place(o.at);
        if (!p || p.x < 130 || p.x > innerWidth - 40) continue;
        if (document.elementFromPoint(p.x, p.y)?.id === 'view' && c.pick(p.x, p.y) === o.at) return { at: o.at, x: p.x, y: p.y };
      }
      return null;
    });
    const b0 = await info();
    const a0 = await arrow();
    if (ball) await drag(ball, { x: ball.x - 90, y: ball.y });
    await calm();
    const b1 = await info();
    const a1 = await arrow();
    line(
      'outside the Ornaments step a drag begun on a hung ornament turns the tree, and the count of ornaments and the undo arrow stand still',
      !!ball && b0.view.step === away && turned(b0.view.turn, b1.view.turn) > 3 * SWAY && JSON.stringify(b1.design.ornaments) === JSON.stringify(b0.design.ornaments) && b1.view.selected === null && a1 === a0,
      ball
        ? `on ${away}, one finger from the ornament on hang point ${ball.at} at ${ball.x.toFixed(0)}, ${ball.y.toFixed(0)}, 90 px to the left; turn ${b0.view.turn.toFixed(1)} to ${b1.view.turn.toFixed(1)} degrees; ornaments ${b0.design.ornaments.length} then ${b1.design.ornaments.length}, ${JSON.stringify(b1.design.ornaments) === JSON.stringify(b0.design.ornaments) ? 'the same list' : 'NOT the same list'}; selected ${b1.view.selected}; the undo arrow not to be had "${a0}" before and "${a1}" after`
        : `on ${away}: no hung ornament in sight that the scene picks at its own place`,
    );
    await note('the drag begun on a hung ornament');
    await page.locator('#rail [data-a="step"][data-v="Ornaments"]').tap();
    await settle(400);
    await calm();
    afterPinch = await info();
  }

  }
  if (half === 'tree') return;
  if (!afterPinch) {
    await calm();
    afterPinch = await info();
  }

  // 5. The sheet goes down by its handle and comes up again.
  const sheet = () =>
    page.evaluate(() => {
      const r = document.getElementById('panel').getBoundingClientRect();
      const g = document.getElementById('grab');
      const at = { x: innerWidth / 2, y: r.top + 12 };
      const tiles = document.querySelector('#content .tiles');
      return { top: r.top, height: r.height, state: document.getElementById('app').dataset.sheet, at, hit: document.elementFromPoint(at.x, at.y)?.id === 'grab', label: g?.getAttribute('aria-label'), open: g?.getAttribute('aria-expanded'), rail: document.getElementById('rail')?.getBoundingClientRect().height ?? 0, tilesSeen: !!tiles && getComputedStyle(tiles).visibility === 'visible' };
    });
  const s0 = await sheet();
  const tree0 = await page.evaluate(() => window.__CTB.place(0) ?? null);
  await drag(s0.at, { x: s0.at.x, y: s0.at.y + 220 });
  const s1 = await sheet();
  const turnDown = (await calm()).turn;
  await drag(s1.at, { x: s1.at.x, y: s1.at.y - 220 });
  const s2 = await sheet();
  await tap(s2.at);
  const s3 = await sheet();
  await tap(s3.at);
  const s4 = await sheet();
  const h = await page.evaluate(() => innerHeight);
  // Lowered, the sheet is the low bar and no more (decisions (1185), A.4 and (1186), R2; this clause by (1256), 2):
  // a grip of 44 px over the row of steps, which stays. The row is measured where it stands (3.9 rem: 62.4 px at
  // 390 by 844, with the sheet's own line of 1 px: 107 px in all, where the old sheet's handle alone had 60); 5 px
  // to spare. And what the bar is for: at the phone's size the picture has at least 85 % of the window's height.
  const lowBar = 44 + s1.rail + 5;
  const pictureShare = s1.top / h;
  line(
    'the sheet goes down by a drag of its handle and comes up again, and a tap on the handle does the same',
    s0.hit && s0.state === 'up' && s1.state === 'down' && s1.top > s0.top + 100 && h - s1.top <= lowBar && (size !== 'phone' || pictureShare >= 0.85) && !s1.tilesSeen && s2.state === 'up' && Math.abs(s2.top - s0.top) < 1 && s2.tilesSeen && s3.state === 'down' && s4.state === 'up' && turned(afterPinch.view.turn, turnDown) <= SWAY,
    `the handle at ${s0.at.x.toFixed(0)}, ${s0.at.y.toFixed(0)} ${s0.hit ? 'takes the touch' : 'is covered'}; sheet top ${s0.top.toFixed(0)} of ${h} px, dragged down 220 px: ${s1.top.toFixed(0)} (${s1.state}, the sheet ${(h - s1.top).toFixed(1)} px tall where a grip of 44 px and the row of steps of ${s1.rail.toFixed(1)} px may have ${lowBar.toFixed(1)}; the picture has ${(pictureShare * 100).toFixed(0)}% of the window where it had ${((s0.top / h) * 100).toFixed(0)}%${size === 'phone' ? ', at least 85% asked' : ''}, handle says "${s1.label}"); dragged up: ${s2.top.toFixed(0)} (${s2.state}); a tap: ${s3.state}; a tap: ${s4.state}; turn ${afterPinch.view.turn.toFixed(1)} before and ${turnDown.toFixed(1)} with the sheet down (the tree's own sway is 2 degrees to each side)`,
  );
  await note('the drags of the handle');

  // A drag that starts on the sheet never turns the tree.
  const head = await page.evaluate(() => {
    const el = document.querySelector('#content .sec-h h2') ?? document.querySelector('#content');
    const r = el.getBoundingClientRect();
    return { x: r.left + Math.min(40, r.width / 2), y: r.top + r.height / 2 };
  });
  await calm();
  const t0 = await info();
  await drag(head, { x: head.x + 120, y: Math.max(120, s4.top - 260) });
  await calm();
  const t1 = await info();
  const s5 = await sheet();
  line(
    'a drag that starts on the sheet never turns the tree',
    turned(t0.view.turn, t1.view.turn) <= SWAY && t1.view.tilt === t0.view.tilt && t1.view.closer === t0.view.closer && JSON.stringify(t1.design) === JSON.stringify(t0.design) && s5.state === 'up',
    `one finger from the sheet's heading at ${head.x.toFixed(0)}, ${head.y.toFixed(0)} up over the tree to ${(head.x + 120).toFixed(0)}, ${Math.max(120, s4.top - 260).toFixed(0)}; turn ${t0.view.turn.toFixed(1)} then ${t1.view.turn.toFixed(1)}, tilt ${t0.view.tilt.toFixed(2)} then ${t1.view.tilt.toFixed(2)}, closer ${t0.view.closer.toFixed(3)} then ${t1.view.closer.toFixed(3)} (the tree's own sway is 2 degrees to each side; the same drag on the tree turns it by tens); the design is the same; the sheet stayed ${s5.state}`,
  );
  await note('the drag from the sheet');

  // A sideways drag on a row of tiles scrolls the row and presses nothing.
  const row = () =>
    page.evaluate(() => {
      const rows = [...document.querySelectorAll('#content .tiles')].filter((r) => r.scrollWidth > r.clientWidth + 20);
      const r = rows[0];
      if (!r) return null;
      const b = r.getBoundingClientRect();
      const pressed = [...document.querySelectorAll('#content [aria-pressed="true"], #content [aria-checked="true"], #content .on')].map((e) => `${e.dataset.a ?? ''}:${e.dataset.v ?? ''}`).join(' ');
      return { left: r.scrollLeft, most: r.scrollWidth - r.clientWidth, y: b.top + b.height / 2, x: b.right - 50, pressed, tiles: r.querySelectorAll('button').length };
    });
  let r0 = await row();
  let where = 'Ornaments';
  // Where every tile of the open family is in sight, a longer row is looked for: the other families, then the other steps.
  if (!r0) {
    for (const chip of await page.locator('#content [data-a="family"]').all()) {
      await chip.tap();
      await settle(400);
      if ((r0 = await row())) break;
    }
  }
  if (!r0) {
    for (const step of ['Themes', 'Tree', 'Lights', 'Garland', 'Topper', 'Base', 'Room']) {
      await page.locator(`#rail [data-a="step"][data-v="${step}"]`).tap();
      await settle(500);
      where = step;
      if ((r0 = await row())) break;
    }
  }
  if (!r0) {
    // No row is wider than the sheet at this size: nothing to scroll. The drag along a row must still press nothing.
    const flat = await page.evaluate(() => {
      const r = document.querySelector('#content .tiles');
      const b = r.getBoundingClientRect();
      const pressed = [...document.querySelectorAll('#content [aria-pressed="true"], #content [aria-checked="true"], #content .on')].map((e) => `${e.dataset.a ?? ''}:${e.dataset.v ?? ''}`).join(' ');
      return { x: b.right - 60, y: b.top + b.height / 2, wide: r.scrollWidth, room: r.clientWidth, pressed };
    });
    const u0 = await info();
    await drag({ x: flat.x, y: flat.y }, { x: flat.x - 200, y: flat.y + 4 });
    await calm();
    const u1 = await info();
    const pressed1 = await page.evaluate(() => [...document.querySelectorAll('#content [aria-pressed="true"], #content [aria-checked="true"], #content .on')].map((e) => `${e.dataset.a ?? ''}:${e.dataset.v ?? ''}`).join(' '));
    line('a sideways drag on a row of tiles scrolls the row and presses nothing', pressed1 === flat.pressed && JSON.stringify(u1.design) === JSON.stringify(u0.design) && turned(u0.view.turn, u1.view.turn) <= SWAY, `no row of tiles is wider than the sheet at this size on any step or family (the last read: ${flat.wide} px of tiles in ${flat.room} px), so no row scrolls; one finger 200 px to the left along the row pressed nothing: chosen before "${flat.pressed}", after "${pressed1}"; the design is the same and the turn stayed inside the tree's own sway (${u0.view.turn.toFixed(1)} then ${u1.view.turn.toFixed(1)})`);
  } else {
    await calm();
    const u0 = await info();
    await drag({ x: r0.x, y: r0.y }, { x: r0.x - 200, y: r0.y + 4 });
    await settle(500);
    await calm();
    const r1 = await row();
    const u1 = await info();
    line(
      'a sideways drag on a row of tiles scrolls the row and presses nothing',
      r1.left > r0.left + 60 && r1.pressed === r0.pressed && JSON.stringify(u1.design) === JSON.stringify(u0.design) && u1.view.step === u0.view.step && turned(u0.view.turn, u1.view.turn) <= SWAY,
      `on ${where}, one finger 200 px to the left on a row of ${r0.tiles} tiles: the row's scroll went from ${r0.left.toFixed(0)} to ${r1.left.toFixed(0)} px (of ${r0.most.toFixed(0)}); chosen before "${r0.pressed}", after "${r1.pressed}"; the design is the same and the turn stayed inside the tree's own sway (${u0.view.turn.toFixed(1)} then ${u1.view.turn.toFixed(1)})`,
    );
  }
  await note('the drag along the tiles');

  // 6. The page itself: no scroll, no zoom, no selected text, under all of the above and under what asks for them.
  const styles = await page.evaluate(() => {
    const cs = (el) => getComputedStyle(el);
    return { htmlTouch: cs(document.documentElement).touchAction, canvasTouch: cs(document.getElementById('view')).touchAction, over: cs(document.documentElement).overscrollBehaviorY, select: cs(document.body).userSelect, meta: document.querySelector('meta[name="viewport"]')?.content };
  });
  // Two fingers moved apart on the sheet, where the scene's own pinch does not answer.
  const mid = await page.evaluate(() => {
    const r = document.getElementById('content').getBoundingClientRect();
    return { x: innerWidth / 2, y: r.top + r.height * 0.75 };
  });
  trace('two fingers moved apart on the sheet');
  await pinch(mid, 60, 260);
  await note('two fingers moved apart on the sheet');
  // A pull down from the top of the window, as for a refresh, and a push up from the foot.
  await drag({ x: 60, y: 110 }, { x: 60, y: 520 });
  await note('a pull down from the top');
  await drag({ x: mid.x, y: mid.y }, { x: mid.x, y: 140 });
  await note('a push up from the sheet');
  // A long press and a double tap on words.
  trace('a long press on the heading');
  const words = await page.evaluate(() => {
    const el = document.querySelector('#content .sec-h h2') ?? document.querySelector('#content');
    const r = el.getBoundingClientRect();
    return { x: r.left + Math.min(40, r.width / 2), y: r.top + r.height / 2 };
  });
  await touch('touchStart', [words]);
  await page.waitForTimeout(900);
  await touch('touchEnd', []);
  await settle();
  await note('a long press on the heading');
  await page.touchscreen.tap(words.x, words.y);
  await page.waitForTimeout(90);
  await page.touchscreen.tap(words.x, words.y);
  await settle(500);
  await note('a double tap on the heading');
  const moved2 = pages.filter((p) => !still(p));
  line(
    'the page itself does not scroll, zoom or select text under any of these',
    moved2.length === 0 && /pan-x/.test(styles.htmlTouch) && /pan-y/.test(styles.htmlTouch) && !/pinch-zoom|auto/.test(styles.htmlTouch) && styles.canvasTouch === 'none' && styles.over === 'none' && styles.select === 'none',
    `${pages.length} readings (after ${pages.map((p) => p.after).join('; ')}): ${moved2.length ? moved2.map((p) => `after ${p.after}: scroll ${p.scroll}, scale ${p.scale.toFixed(3)}, shift ${p.shift.toFixed(1)}, ${p.selected} characters selected`).join('; ') : 'scroll 0, visual viewport scale 1 and unmoved, 0 characters selected in every one'}; touch-action ${styles.htmlTouch} on the page and ${styles.canvasTouch} on the picture, overscroll-behavior ${styles.over}, user-select ${styles.select}; viewport "${styles.meta}"`,
  );
  // 7. Themes: on the phone the tiles have the approved size, and Start over is under them, reached by scrolling the
  // sheet's body with a finger; at every size a tap on it asks first.
  trace('Start over on Themes');
  await page.locator('#rail [data-a="step"][data-v="Themes"]').tap();
  await settle(700);
  const themes = () =>
    page.evaluate(() => {
      const c = document.getElementById('content');
      const cr = c.getBoundingClientRect();
      const t = c.querySelector('.tiles .tile').getBoundingClientRect();
      // Start over is the row under the tiles, or on the upright tablet the last item of their row: the one drawn.
      const b = [...c.querySelectorAll('.over-row [data-a="startOver"], .over-tile[data-a="startOver"]')].find((e) => e.getClientRects().length);
      const r = b.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      return { inRow: b.classList.contains('over-tile'), rowY: t.top + t.height / 2, tiles: [...c.querySelectorAll('.tiles .tile')].filter((e) => { const q = e.getBoundingClientRect(); return q.right > 1 && q.left < innerWidth - 1; }).length, wide: innerWidth, tile: [t.width, t.height], scroll: c.scrollTop, most: c.scrollHeight - c.clientHeight, top: cr.top, bottom: cr.bottom, x, y, h: r.height, shown: r.top >= cr.top - 0.5 && r.bottom <= cr.bottom + 0.5 && document.elementFromPoint(x, y)?.closest('[data-a]')?.dataset.a === 'startOver', ask: !document.getElementById('ask').hidden };
    });
  const th0 = await themes();
  const dT = JSON.stringify((await info()).design);
  let strokes = 0;
  if (!th0.shown && th0.inRow) {
    // The last item of the tile row: a finger moved along the row brings it into sight.
    for (; strokes < 8 && !(await themes()).shown; strokes++) {
      await drag({ x: th0.wide - 70, y: th0.rowY }, { x: 70, y: th0.rowY + 4 });
      await settle(500);
    }
  } else if (!th0.shown) await drag({ x: 70, y: th0.bottom - 50 }, { x: 74, y: th0.top + 10 });
  await settle(500);
  const th1 = await themes();
  const sT = await sheet();
  if (th1.shown) await tap({ x: th1.x, y: th1.y });
  await settle(400);
  const th2 = await themes();
  if (th2.ask) await page.locator('#ask [data-a="askNo"]').tap();
  await settle(300);
  const th3 = await themes();
  // The approved sizes: UI-P1 on the phone, UI-TP1 on the upright tablet, where three previews stand in sight and no row under them.
  const approved = size === 'phone' ? [114, 130.7] : [271.8, 339.7];
  line(
    'on Themes the tiles have the approved size and Start over, under them in the sheet or the last item of their row, is reached by a finger and asks first',
    Math.abs(th0.tile[0] - approved[0]) < 0.6 && Math.abs(th0.tile[1] - approved[1]) < 0.6 && (size === 'phone' || (th0.inRow && th0.tiles === 3)) && th1.shown && th1.h >= 43.5 && th2.ask && !th3.ask && JSON.stringify((await info()).design) === dT && sT.state === 'up',
    `a tile is ${th0.tile[0].toFixed(1)} by ${th0.tile[1].toFixed(1)} px (approved ${approved[0]} by ${approved[1]}), ${th0.tiles} in sight; Start over ${th0.shown ? 'is in sight with no scroll' : th0.inRow ? `is the last item of the tile row: ${strokes} strokes of one finger along the row brought it into sight` : `is under the fold: the body scrolls ${th0.most.toFixed(0)} px, and one finger moved up it brought it from ${th0.scroll.toFixed(0)} to ${th1.scroll.toFixed(0)}`}; in sight then ${th1.shown}, ${th1.h.toFixed(0)} px high; a tap on it opened the question ${th2.ask}; No closed it ${!th3.ask}; the design is the same; the sheet stayed ${sT.state}`,
  );
  await note('the scroll of the sheet to Start over');
  if (process.env.CTB_TOUCH_PICTURE) {
    await page.locator('#rail [data-a="step"][data-v="Ornaments"]').tap();
    await settle(400);
    await drag(s4.at, { x: s4.at.x, y: s4.at.y + 220 });
    await page.screenshot({ path: process.env.CTB_TOUCH_PICTURE.replace(/(\.\w+)$/, `-${size.replace(/\s+/g, '-')}$1`), type: 'jpeg', quality: 86 });
  }
}
// node tools/ui-check.mjs --touch phone (or tablet) runs one size, and with tree or sheet after it one half of the
// walk (the taps, the drag and the pinch on the tree; or the sheet, the rows and the page), so the browser is held a
// shorter time.
async function touchSeen(only = null, half = null) {
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width: SIZES.phone[0], height: SIZES.phone[1] }, mode: 'live' });
  try {
    const address = cap.page.url();
    const browser = cap.page.context().browser();
    await cap.page.close();
    for (const [size, [width, height]] of [['phone', SIZES.phone], ['upright tablet', SIZES['tablet-portrait']]]) {
      if (only && !size.includes(only)) continue;
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
      const errors = [];
      try {
        const page = await context.newPage();
        page.on('pageerror', (e) => errors.push(String(e)));
        page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
        await page.goto(address, { waitUntil: 'load', timeout: 180000 });
        await page.waitForFunction(() => !!window.__CTB, null, { timeout: 180000 });
        await page.evaluate(() => window.__CTB.ready);
        await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
        const cdp = await context.newCDPSession(page);
        await touchWalk(page, cdp, size, half);
      } catch (err) {
        check(`${size}, by touch: the check ran to its end`, false, String(err).split('\n')[0]);
      }
      check(`${size}, by touch: the page raised no error`, errors.length === 0, errors.slice(0, 3).join(' | '));
      await context.close();
    }
  } finally {
    await cap.close();
  }
}
if (process.argv.includes('--touch')) {
  await touchSeen(['phone', 'tablet'].find((n) => process.argv.includes(n)) ?? null, ['tree', 'sheet'].find((n) => process.argv.includes(n)) ?? null);
  finish();
}

const SEEN = ['tiles', 'heading', 'names', 'caption', 'menu', 'nogl'].filter((n) => process.argv.includes(`--${n}`));
if (SEEN.length) {
  await seen(SEEN);
  finish();
}

const cap = await openCapture({ query: 'scene=blockout', viewport: { width: 1194, height: 834 }, mode: 'live' });
const page = cap.page;
const facts = () =>
  page.evaluate(() => ({
    meta: document.getElementById('meta').textContent,
    stats: document.getElementById('stats').textContent,
    state: document.getElementById('app').dataset.state,
    undo: !document.querySelector('#hud-tr [data-a="undo"]').disabled,
    redo: !document.querySelector('#hud-tr [data-a="redo"]').disabled,
    toast: document.getElementById('toast').textContent,
    hint: document.getElementById('hint-t').textContent,
    zoom: document.getElementById('zv').textContent,
    design: window.__CTB.info().design,
    view: window.__CTB.info().view,
  }));
// A wait is never a guess at how fast the machine draws: after the time asked for, the page has drawn this many
// frames more (its own loop runs before this count in every frame). On a machine busy with another job a frame can
// take a third of a second or more, so the limit is generous.
const drawn = (frames = 2) =>
  page.evaluate(
    (n) =>
      new Promise((ok) => {
        let k = 0;
        const tick = () => (++k > n ? ok(k) : requestAnimationFrame(tick));
        requestAnimationFrame(tick);
      }),
    frames,
  );
const settle = async (ms = 250) => {
  await page.waitForTimeout(ms);
  await drawn(2);
};
// node tools/ui-check.mjs --pointing runs only the walk on the tree: hang, select, move, copy, remove.
const ONLY = process.argv.includes('--pointing');

// node tools/ui-check.mjs --lamps runs only the lights out switch.
const LAMPS = process.argv.includes('--lamps');
const WHOLE = !ONLY && !LAMPS;
// node tools/ui-check.mjs --walk runs the walk through the controls whole and stops there: the labels, the rests, the
// tiles and their like and the touch walk, which the bare line runs after it in windows of their own, are left to
// their own lines (--labels, --rests, --tiles --heading --names, --caption --menu --nogl, --touch), so that no line
// holds the browser long.
const WALK = process.argv.includes('--walk');

// Lights out: the lamps are played, not switched at once. The fade runs on the app's clock, which is the time of each
// frame the page draws, so on a slow machine the whole fade can fall between two frames. The check does not hang on
// the frame rate. It makes three statements, all read inside the page, in step with the frames it draws:
//   1. right after the press, before a frame is drawn, the level reads what it read before the press;
//   2. once settled (the fade's length is up on the app's clock and two more frames are drawn) it reads 0, and the
//      switch says so;
//   3. every level read at a drawn frame in between lies between the two and none rises; where a frame fell inside
//      the fade a middle value is seen; where none did the line says so, with the widest gap between two frames.
async function lampFade() {
  const FADE_S = Number(/LAMPS_FADE_S\s*=\s*([\d.]+)/.exec(readFileSync(new URL('../src/scenes/transitions.ts', import.meta.url), 'utf8'))?.[1]);
  const read = await page.evaluate(
    (fadeS) =>
      new Promise((ok) => {
        const level = () => window.__CTB.moment?.()?.lamps ?? window.__CTB.info().lamps ?? null;
        requestAnimationFrame((ts0) => {
          // The page has drawn this frame. The press is made inside it, so no frame is drawn between the two reads.
          const before = level();
          document.getElementById('btn-out').click();
          const after = level();
          const frames = [];
          let last = ts0;
          let gap = 0;
          const tick = (ts) => {
            gap = Math.max(gap, ts - last);
            last = ts;
            frames.push({ e: (ts - ts0) / 1000, v: level() });
            if (frames.filter((f) => f.e > fadeS).length >= 2 || frames.length >= 900) ok({ before, after, frames, gap: gap / 1000 });
            else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
      }),
    FADE_S,
  );
  const out = await page.evaluate(() => ({ checked: document.getElementById('btn-out').getAttribute('aria-checked'), view: window.__CTB.info().view.lightsOut }));
  const num = (v) => (typeof v === 'number' ? Number(v.toFixed(1)) : String(v));
  const { before, after, frames, gap } = read;
  const end = frames[frames.length - 1];
  const one = typeof before === 'number' && before > 0 && after === before;
  check('lights out, 1: right after the press, before a frame is drawn, the lamps read as before it', one, `${num(before)} before the press, ${num(after)} right after it`);
  const two = end && end.e > FADE_S && end.v === 0 && out.checked === 'true' && out.view === true;
  check('lights out, 2: once settled the lamps read 0 and the switch says so', two, `${num(end?.v)} at ${end?.e.toFixed(2)} s after the press, a fade of ${FADE_S} s; ${JSON.stringify(out)}`);
  const inside = frames.filter((f) => f.e > 0 && f.e < FADE_S);
  const between = frames.every((f, i) => typeof f.v === 'number' && f.v >= 0 && f.v <= before && (i === 0 || f.v <= frames[i - 1].v));
  const middle = inside.some((f) => f.v > 0 && f.v < before);
  const told = frames.map((f) => `${f.e.toFixed(2)} s ${num(f.v)}`).join(', ');
  check(
    'lights out, 3: every level read at a drawn frame lies between the two and none rises, with a middle value where a frame fell inside the fade',
    between && (inside.length > 0 ? middle : one && two),
    `${inside.length > 0 ? `${inside.length} of ${frames.length} frames fell inside the fade` : `no frame fell inside the fade: the page drew its frames up to ${gap.toFixed(2)} s apart and the fade is ${FADE_S} s, so this holds on 1 and 2`}; read ${told}; widest gap ${gap.toFixed(2)} s`,
  );
}

// Hang, select, move, copy and remove on the picture of the tree, each undone by one press of undo. The points come
// from the scene's own numbers (window.__CTB.place and pick), never from the picture.
async function pointing() {
  const ats = () => page.evaluate(() => window.__CTB.info().design.ornaments.map((o) => o.at));
  // Free hang points in sight, clear of the controls, each one the pick of its own middle, far from one another.
  const freeSpots = (n) =>
    page.evaluate((want) => {
      const taken = new Set(window.__CTB.info().design.ornaments.map((o) => o.at));
      const out = [];
      for (let at = 0; at < 4000 && out.length < want; at++) {
        if (taken.has(at)) continue;
        const p = window.__CTB.place(at);
        if (!p) continue;
        if (window.__CTB.pick(p.x, p.y) !== at) continue;
        if (document.elementFromPoint(p.x, p.y)?.id !== 'view') continue;
        // The first is the one the walk selects: the others keep clear of its tag and its buttons.
        if (out.some((q, i) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < (i === 0 ? 130 * 130 : 50 * 50))) continue;
        let near = false;
        for (const t of taken) {
          const q = window.__CTB.place(t);
          if (q && (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < 34 * 34) near = true;
        }
        if (!near) out.push({ at, x: p.x, y: p.y });
      }
      return out;
    }, n);
  const placeOf = (at) => page.evaluate((a) => window.__CTB.place(a), at);
  const marker = () =>
    page.evaluate(() => {
      const m = document.getElementById('marker');
      const ring = m.querySelector('.ring').getBoundingClientRect();
      const tag = m.querySelector('.mk-tag');
      return { shown: m.classList.contains('show'), x: ring.left + ring.width / 2, y: ring.top + ring.height / 2, tag: tag.textContent, selected: window.__CTB.info().view.selected };
    });
  // How far, in CSS pixels, a hang point is from a point of the window. Out of sight counts as far.
  const NEAR = 80;
  const gap = async (at, p) => {
    const q = at === undefined ? null : await placeOf(at);
    return q ? Math.sqrt((q.x - p.x) ** 2 + (q.y - p.y) ** 2) : 9999;
  };
  const undo = async () => {
    await page.keyboard.press('Control+z');
    await settle();
  };

  const d0 = await ats();
  const spots = await freeSpots(4);
  check('the scene gives free hang points in sight to click on', spots.length === 4, `${spots.length} found; ${d0.length} ornaments on the tree`);
  if (spots.length < 4) return;
  const [a, b, c, e] = spots;

  // A press off the tree: outside the box round every hang point in sight by more than a finger's width (24 CSS
  // pixels), on the picture and clear of the controls. Nothing is hung and nothing is selected.
  const beside = await page.evaluate(() => {
    const places = [];
    for (let at = 0; at < 4000; at++) {
      const p = window.__CTB.place(at);
      if (p) places.push(p);
    }
    const x0 = Math.min(...places.map((p) => p.x)), x1 = Math.max(...places.map((p) => p.x));
    const y0 = Math.min(...places.map((p) => p.y)), y1 = Math.max(...places.map((p) => p.y));
    const mid = (y0 + y1) / 2;
    for (const [x, y] of [[x1 + 25, mid], [x1 + 40, mid], [x0 - 25, mid], [x1 + 25, y1 - 40], [x1 + 60, mid]]) {
      if (x < 0 || x >= innerWidth || document.elementFromPoint(x, y)?.id !== 'view') continue;
      return { x, y, pick: window.__CTB.pick(x, y), box: [x0, y0, x1, y1].map(Math.round) };
    }
    return null;
  });
  if (beside) {
    await page.mouse.click(beside.x, beside.y);
    await settle();
    const after = await ats();
    const sel = await page.evaluate(() => window.__CTB.info().view.selected);
    check('a press off the tree, a finger\'s width outside its hang points, hangs nothing', beside.pick === null && after.length === d0.length && sel === null, `pressed ${beside.x.toFixed(0)}, ${beside.y.toFixed(0)}, outside the box ${beside.box.join(', ')} of the hang points in sight; pick ${beside.pick}; ${d0.length} to ${after.length} ornaments; selected ${sel}`);
  } else check('a press off the tree, a finger\'s width outside its hang points, hangs nothing', false, 'no free place beside the tree was found to press');

  // Hang: a click on a free hang point hangs the current choice there, and one undo takes it off.
  await page.mouse.click(a.x, a.y);
  await settle();
  const d1 = await ats();
  const hungAt = d1.find((x) => !d0.includes(x));
  const offHang = await gap(hungAt, a);
  check('a click on a free hang point hangs the current choice there, or on the nearest where it fits', d1.length === d0.length + 1 && offHang < NEAR, `clicked hang point ${a.at}; hung on ${hungAt}, ${offHang.toFixed(0)} px from the click; ${d0.length} to ${d1.length}`);
  a.at = hungAt;
  await undo();
  check('the hang is one undo step', (await ats()).length === d0.length, `${(await ats()).length} after undo`);
  await page.keyboard.press('Control+Shift+z');
  await settle();

  // Select: a click on the ornament selects it; the tag sits on it and follows it as the tree turns.
  await page.keyboard.press('Escape');
  await settle();
  const pa = await placeOf(a.at);
  await page.mouse.click(pa.x, pa.y);
  await settle(900);
  const m1 = await marker();
  const p1 = await placeOf(a.at);
  check('a click on an ornament selects it and the tag sits on it', m1.selected === a.at && m1.shown && m1.tag.length > 3 && Math.abs(m1.x - p1.x) < 3 && Math.abs(m1.y - p1.y) < 3, `selected ${m1.selected}; tag "${m1.tag}"; ring ${m1.x.toFixed(1)},${m1.y.toFixed(1)}; ornament ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`);
  // With the picture in focus a plain arrow steps the marker for hanging by keys; Shift with an arrow turns the tree.
  await page.locator('#view').focus();
  await page.keyboard.press('Shift+ArrowRight');
  await settle(1500);
  const m2 = await marker();
  const p2 = await placeOf(a.at);
  check('the tag follows the ornament as the tree turns', p2 && Math.abs(p2.x - p1.x) > 4 && Math.abs(m2.x - p2.x) < 3 && Math.abs(m2.y - p2.y) < 3, `ornament moved ${p2 ? (p2.x - p1.x).toFixed(1) : 'out of sight'} px; ring ${m2.x.toFixed(1)},${m2.y.toFixed(1)}; ornament ${p2 ? `${p2.x.toFixed(1)},${p2.y.toFixed(1)}` : ''}`);
  await page.keyboard.press('Shift+ArrowLeft');
  await settle(1500);

  // Move by a drag: the ornament goes to the hang point under the pointer, the tree does not turn, one undo step.
  const turn0 = (await facts()).view.turn;
  const from = await placeOf(a.at);
  const to = await placeOf(b.at);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) {
    await page.mouse.move(from.x + ((to.x - from.x) * i) / 6, from.y + ((to.y - from.y) * i) / 6);
    await settle(60);
  }
  await page.mouse.up();
  await settle();
  const d2 = await ats();
  const turn1 = (await facts()).view.turn;
  // The placing rule hangs it on the hang point under the pointer, or on the nearest one to it where it fits.
  const landed = d2.find((x) => !d0.includes(x));
  const off = await gap(landed, to);
  check('a drag moves an ornament to the hang point under the pointer, or the nearest where it fits, and does not turn the tree', landed !== undefined && landed !== a.at && d2.length === d1.length && off < NEAR && turn0 === turn1, `dragged from hang point ${a.at} to ${b.at}; it hangs on ${landed}, ${off.toFixed(0)} px from where it was let go; turn ${turn0} then ${turn1}`);
  await undo();
  const d2u = await ats();
  check('the move is one undo step', d2u.includes(a.at) && d2u.length === d1.length && !d2u.includes(landed), `after undo on ${d2u.filter((x) => !d0.includes(x)).join(', ')}`);

  // Move by the button: Move, then a click on a free hang point.
  const pa2 = await placeOf(a.at);
  await page.mouse.click(pa2.x, pa2.y);
  await settle(700);
  await page.click('#marker [data-a="sel-move"]');
  const moveHint = (await facts()).hint;
  const pe = await placeOf(e.at);
  await page.mouse.click(pe.x, pe.y);
  await settle();
  const d2b = await ats();
  const movedTo = d2b.find((x) => !d0.includes(x));
  const offMove = await gap(movedTo, pe);
  check('Move arms the next click, which moves the ornament there', /move/i.test(moveHint) && movedTo !== undefined && movedTo !== a.at && offMove < NEAR && d2b.length === d1.length, `hint "${moveHint}"; clicked hang point ${e.at}; it hangs on ${movedTo}, ${offMove.toFixed(0)} px from the click`);
  await undo();

  // Copy: arms the next click with the same ornament.
  const pa3 = await placeOf(a.at);
  await page.mouse.click(pa3.x, pa3.y);
  await settle(700);
  await page.click('#marker [data-a="sel-copy"]');
  const copyHint = (await facts()).hint;
  const d3a = await ats();
  const pc = await placeOf(c.at);
  await page.mouse.click(pc.x, pc.y);
  await settle();
  const all = (await facts()).design.ornaments;
  const src = all.find((o) => o.at === a.at);
  const dup = all.find((o) => !d1.includes(o.at));
  const offCopy = await gap(dup?.at, pc);
  const same = src && dup && Object.keys(src).every((k) => k === 'at' || JSON.stringify(src[k]) === JSON.stringify(dup[k]));
  check('Copy arms the next click with the same ornament', /copy/i.test(copyHint) && d3a.length === d1.length && all.length === d1.length + 1 && same && offCopy < NEAR, `hint "${copyHint}"; nothing hung on the press (${d3a.length}); then ${all.length}; the copy ${JSON.stringify(dup)} hangs ${offCopy.toFixed(0)} px from the click; the one copied ${JSON.stringify(src)}`);
  await undo();
  check('the copy is one undo step', (await ats()).length === d1.length, `${(await ats()).length} after undo`);

  // Remove: takes the selected ornament off.
  const pa4 = await placeOf(a.at);
  await page.mouse.click(pa4.x, pa4.y);
  await settle(700);
  await page.click('#marker [data-a="sel-remove"]');
  await settle();
  const d4 = await ats();
  check('Remove takes the selected ornament off', !d4.includes(a.at) && d4.length === d1.length - 1, `${d1.length} to ${d4.length}`);
  await undo();
  check('the removal is one undo step', (await ats()).includes(a.at), `${(await ats()).length} after undo`);
  await undo();
  check('undo once more leaves the tree as it was before the walk', JSON.stringify(await ats()) === JSON.stringify(d0), `${(await ats()).length} ornaments, ${d0.length} before`);
}
try {
  await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
  const start = await facts();
  check('the first view opens on Themes with nothing to undo', start.state === 'themes' && !start.undo && !start.redo, JSON.stringify(start.stats));

  if (WHOLE) {
  await page.click('#content [data-a="theme"][data-v="scandi"]');
  await settle();
  const theme = await facts();
  check('a theme sets the tree, the room and the counts', theme.meta !== start.meta && theme.stats !== start.stats && theme.undo, theme.meta);

  await page.click('#rail [data-v="Tree"]');
  await page.click('#content [data-a="heightFt"]:first-of-type');
  await settle();
  const tree = await facts();
  check('a height changes the heading', tree.meta !== theme.meta && tree.state === 'tree', tree.meta);

  // The amount slider: by keys the focus stays on it through the redraw; a drag is one undo step.
  await page.click('#rail [data-v="Lights"]');
  const slider = page.locator('#content input[data-a="lights"]');
  await slider.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await settle();
  const keyed = await facts();
  check('the amount slider moves by the arrow keys and keeps the focus', keyed.design.lights !== tree.design.lights && (await page.evaluate(() => document.activeElement?.dataset?.a)) === 'lights', `${tree.design.lights} to ${keyed.design.lights}`);
  const box = await slider.boundingBox();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
  await page.mouse.down();
  for (const share of [0.3, 0.45, 0.6, 0.75, 0.9]) {
    await page.mouse.move(box.x + box.width * share, box.y + box.height / 2);
    await settle(60);
  }
  await page.mouse.up();
  await settle();
  const dragged = await facts();
  await page.keyboard.press('Control+z');
  await settle();
  const back = await facts();
  check('a drag of the amount slider is one undo step', dragged.design.lights !== keyed.design.lights && back.design.lights === keyed.design.lights, `${keyed.design.lights}, dragged to ${dragged.design.lights}, one undo gives ${back.design.lights}`);

  // The stops come from the config: 0, which reads as no lights, then catalogue.lightAmount for a strand bulb, and
  // catalogue.candleAmount for the Candle bulb. A change between the two keeps the slider's place and the count follows.
  const amounts = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8')).catalogue;
  const amountSays = () => page.evaluate(() => ({ text: document.querySelector('#content [data-em="lights"]')?.textContent ?? '', at: Number(document.querySelector('#content input[data-a="lights"]').value), max: Number(document.querySelector('#content input[data-a="lights"]').max), says: document.querySelector('#content input[data-a="lights"]').getAttribute('aria-valuetext') }));
  const strand = amounts.bulbs.find((b) => b.id !== 'candle').id;
  await page.click(`#content [data-a="bulb"][data-v="${strand}"]`);
  await settle();
  await page.locator('#content input[data-a="lights"]').focus();
  await page.keyboard.press('Home');
  await settle();
  const none = { ...(await amountSays()), design: (await facts()).design };
  await page.click('#content [data-a="bulb"][data-v="candle"]');
  await settle();
  const fewest = { ...(await amountSays()), design: (await facts()).design };
  await page.locator('#content input[data-a="lights"]').focus();
  await page.keyboard.press('End');
  await settle();
  const most = { ...(await amountSays()), design: (await facts()).design };
  await page.click(`#content [data-a="bulb"][data-v="${strand}"]`);
  await settle();
  const lavish = { ...(await amountSays()), design: (await facts()).design };
  check(
    'the amount slider stands on the stops of the config: 0 reads as no lights, candles have their own, and a change of bulb keeps its place',
    none.design.lights === 0 && /no lights/i.test(none.text) && none.at === 0 && none.max === 1 + (amounts.lightAmount.max - amounts.lightAmount.min) / amounts.lightAmount.step &&
      fewest.design.lights === amounts.candleAmount.min && fewest.at === 0 && fewest.max === (amounts.candleAmount.max - amounts.candleAmount.min) / amounts.candleAmount.step && /candle/i.test(fewest.text) &&
      most.design.lights === amounts.candleAmount.max && most.at === most.max &&
      lavish.design.lights === amounts.lightAmount.max && lavish.at === lavish.max,
    `"${none.text}" at stop ${none.at} of ${none.max}; candles "${fewest.text}" at stop ${fewest.at} of ${fewest.max}; at the end "${most.text}"; back on ${strand} "${lavish.text}" at stop ${lavish.at} of ${lavish.max}`,
  );
  // Back to where the slider stood, by undo.
  for (let i = 0; i < 8 && ((await facts()).design.lights !== back.design.lights || (await facts()).design.bulb !== back.design.bulb); i++) {
    await page.keyboard.press('Control+z');
    await settle(120);
  }
  const restored = await facts();
  check('undo brings the amount and the bulb back', restored.design.lights === back.design.lights && restored.design.bulb === back.design.bulb, `${restored.design.lights} ${restored.design.bulb}`);

  }
  await page.click('#rail [data-v="Ornaments"]');
  const before = await facts();
  if (LAMPS) await lampFade();
  else {
    check('the hint on Ornaments says how to hang', /branch/i.test(before.hint), before.hint);
    await pointing();
  }
  if (WHOLE) {
  await page.click('#content [data-a="fill"]:visible');
  await settle();
  const fill = await facts();
  const added = fill.design.ornaments.length - before.design.ornaments.length;
  check('Fill tree adds ornaments and says how many', added > 0 && fill.toast.includes(String(added)), `${added} added, "${fill.toast}"`);
  await page.keyboard.press('Control+z');
  await settle();
  const undone = await facts();
  await page.keyboard.press('Control+Shift+z');
  await settle();
  const redone = await facts();
  check('undo and redo by the keys', undone.design.ornaments.length === before.design.ornaments.length && undone.redo && redone.design.ornaments.length === fill.design.ornaments.length && !redone.redo, `${fill.design.ornaments.length}, ${undone.design.ornaments.length}, ${redone.design.ornaments.length}`);

  await lampFade();
  await page.click('#btn-out');

  await page.locator('#view').focus();
  await page.keyboard.press('+');
  await settle(700);
  const zoom = await facts();
  check('the plus key moves closer and the zoom pill says so', zoom.view.closer > before.view.closer && zoom.zoom !== before.zoom, `${before.zoom} to ${zoom.zoom}`);

  await page.click('#rail [data-v="Tree"]');
  await page.click('#content [data-a="species"][data-v="aluminum"]');
  await page.click('#rail [data-v="Lights"]');
  await settle();
  const alu = await facts();
  const note = await page.evaluate(() => document.querySelector('#content .note')?.textContent ?? '');
  check('Aluminum keeps the Lights controls, says why nothing shows, and counts a color wheel', note.length > 0 && /color wheel/i.test(alu.stats) && (await page.locator('#content [data-a="bulb"]').count()) > 0, `"${note}" | ${alu.stats}`);

  await page.click('#hud-tr [data-a="photo"]');
  await settle();
  const caption = await page.evaluate(() => document.getElementById('cap-s').textContent);
  check('the photo caption on Aluminum names the color wheel', /color wheel/i.test(caption) && !/\b1 light\b/.test(caption), caption);
  // The three frames are formats of the config: the guide has the format's shape and stands clear of the controls,
  // nothing else covers the picture, and Save image saves the guide at the format's own size in pixels.
  const formats = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8')).formats;
  for (const [frame, format] of Object.entries({ Wide: 'hd', Square: 'square', Tall: 'tall' })) {
    await page.click(`#frames [data-v="${frame}"]`);
    await settle();
    const g = await page.evaluate(() => {
      const box = (el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom };
      };
      return {
        guide: box(document.querySelector('#photo .corners')),
        back: box(document.getElementById('btn-back')),
        bar: box(document.querySelector('#photo .bar')),
        over: [...document.querySelectorAll('#panel, .hud, #hint')].filter((el) => el.getClientRects().length > 0).length,
        win: { w: innerWidth, h: innerHeight },
      };
    });
    const want = formats[format];
    const clear = g.guide.y >= g.back.b && g.guide.b <= g.bar.y && g.guide.x >= 0 && g.guide.r <= g.win.w;
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.click('#photo .shutter')]);
    const file = readFileSync(await download.path());
    const png = file.subarray(1, 4).toString() === 'PNG';
    const size = { width: file.readUInt32BE(16), height: file.readUInt32BE(20) };
    const photo = await facts();
    check(
      `photo mode, ${frame}: the guide has the shape of formats.${format}, clear of the controls, and Save image saves it at ${want.width} by ${want.height}`,
      Math.abs(g.guide.w / g.guide.h - want.width / want.height) < 0.005 && clear && g.over === 0 && png && size.width === want.width && size.height === want.height && download.suggestedFilename() === `Christmas Tree Builder - Photo - ${want.width}x${want.height}.png` && photo.state === 'photo',
      `guide ${g.guide.w.toFixed(1)} by ${g.guide.h.toFixed(1)} at ${g.guide.x.toFixed(1)}, ${g.guide.y.toFixed(1)} in ${g.win.w} by ${g.win.h}, the pills end at ${g.back.b.toFixed(0)} and the bar begins at ${g.bar.y.toFixed(0)}; ${g.over} other parts over the picture; file "${download.suggestedFilename()}", ${size.width} by ${size.height} px inside`,
    );
  }
  await page.click('#photo [data-a="share"]');
  await settle();
  const share = await page.evaluate(() => ({ toast: document.getElementById('toast').textContent, link: document.querySelector('#toast input')?.value ?? '' }));
  check('copy link says the link was copied, or shows it', share.toast.length > 0 && (share.link === '' || share.link.includes('#')), `"${share.toast}" ${share.link.slice(0, 60)}`);
  await page.keyboard.press('Escape');
  check('Escape leaves photo mode', (await facts()).state === 'lights');

  await page.keyboard.press('`');
  await settle(700);
  const menu = await page.evaluate(() => (document.getElementById('menu').hidden ? '' : document.getElementById('menu').innerText.replace(/\n+/g, ' | ')));
  check('the backquote key opens the review menu', /\d/.test(menu) && menu.length > 40, menu.slice(0, 160));
  await menuSeen(page);
  await page.keyboard.press('`');

  // On the compact layout the rail has no room for Start over: it is the last row of the Themes step, and it can be reached.
  await page.click('#rail [data-v="Themes"]');
  await settle();
  const row = page.locator('#content .over-row [data-a="startOver"]');
  await row.scrollIntoViewIfNeeded();
  const reach = await page.evaluate(() => {
    const b = document.querySelector('#content .over-row [data-a="startOver"]');
    const r = b.getBoundingClientRect();
    const rail = document.querySelector('#rail [data-a="startOver"]');
    return { layout: document.getElementById('app').dataset.layout, railShown: rail.getClientRects().length > 0, h: Math.round(r.height), hit: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('[data-a]')?.dataset.a, last: b.closest('.over-row').nextElementSibling === null };
  });
  await row.click();
  const asked = await page.evaluate(() => !document.getElementById('ask').hidden);
  check('Start over is the last row of Themes where the rail has no room for it, and it asks first', reach.layout === 'compact' && !reach.railShown && reach.hit === 'startOver' && reach.h >= 44 && reach.last && asked, JSON.stringify(reach));
  await page.click('#ask [data-a="askNo"]');
  await page.evaluate(() => document.querySelector('#rail [data-a="startOver"]').click());
  const ask = await page.evaluate(() => ({ shown: !document.getElementById('ask').hidden, focus: document.activeElement?.dataset?.a }));
  check('Start over asks first, with the focus on the way back', ask.shown && ask.focus === 'askNo', JSON.stringify(ask));
  await page.click('#ask [data-a="askYes"]');
  await settle();
  const over = await facts();
  check('Start over gives the bare first tree on the Tree step', over.design.ornaments.length === 0 && over.state === 'tree', `${over.meta} | ${over.stats}`);

  await page.evaluate(() => document.activeElement?.blur());
  const stops = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    stops.push(await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      return { a: el.dataset.a ?? el.id, name: (el.getAttribute('aria-label') || el.textContent || '').trim(), ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 };
    }));
  }
  const real = stops.filter(Boolean);
  check('every stop of the Tab key has a name and shows the focus', real.length > 20 && real.every((s) => s.name && s.ring), `${real.length} stops; without a name: ${real.filter((s) => !s.name).map((s) => s.a).join(' ') || 'none'}; without a ring: ${real.filter((s) => !s.ring).map((s) => s.a).join(' ') || 'none'}`);

  // Reduced motion: the interface moves at once, and the tree does not sway when left alone.
  const free0 = (await facts()).view.turn;
  await settle(8500);
  const free1 = (await facts()).view.turn;
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // The switch is read by the next frame the page draws, so the first number is read only after frames were drawn.
  await settle(400);
  await drawn(3);
  const calm = await page.evaluate(() => parseFloat(getComputedStyle(document.getElementById('toast')).transitionDuration) + parseFloat(getComputedStyle(document.querySelector('#rail button')).transitionDuration));
  const turn0 = (await facts()).view.turn;
  await settle(8500);
  const turn1 = (await facts()).view.turn;
  check('reduced motion: transitions end at once and the tree does not sway when left alone', calm < 0.001 && turn0 === turn1, `transition seconds ${calm}; turn ${turn0} then ${turn1} after 8.5 s; with motion allowed the turn went from ${free0} to ${free1} in the same time`);
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  await page.reload({ waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => !document.getElementById('loader') && document.getElementById('meta')?.textContent, null, { timeout: 120000 });
  const again = await facts();
  check('a reload starts from the design that was kept', again.meta === over.meta && again.design.ornaments.length === 0, again.meta);
  }
  check('the page raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
} catch (err) {
  check('the walk ran to its end', false, String(err).split('\n')[0]);
} finally {
  await cap.close();
}
// The whole check ends on the labels, then on the tiles, photo mode's name and the page for no WebGL, in windows of their own.
if (WHOLE && !WALK) {
  try {
    await labels();
  } catch (err) {
    check('the label check ran to its end', false, String(err).split('\n')[0]);
  }
  await rests();
  // The menu once more, here on the tree the page starts with: the one before it was opened on Aluminum.
  await seen(['tiles', 'heading', 'names', 'caption', 'menu', 'nogl']);
  try {
    await touchSeen();
  } catch (err) {
    check('the touch check ran to its end', false, String(err).split('\n')[0]);
  }
}
finish();
