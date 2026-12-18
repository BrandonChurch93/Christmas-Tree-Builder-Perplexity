#!/usr/bin/env node
// Row 93, the still: a resting picture of the live page is asked with 2 to 4 samples, a moving one with 1
// (src/app/rest.ts). Run after npm run build, one browser job at a time, each part its own sitting under the lock:
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-rest.mjs --check   the count on the page: with the review word
//                                        still=4 it is 4 at rest, 1 after a wheel on the tree and 4 again; with
//                                        still=1 it stays 1; the bytes the graphics context holds on the page of 1 and
//                                        the page of 4 (row 130: the same, or less by the samples' buffer);
//                                        the rule as it is, with no word; no count on a capture page
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-rest.mjs --side 1   at 1440 by 900, the page with still=1:
//                                        the frame as a moving one is drawn, at the tree view and the near view,
//                                        with the time of a frame at each level; kept in out/work/ui/rest/side-1.json
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-rest.mjs --side 4   the same of the rested still (still=4)
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-rest.mjs --pair     the two sides in one sheet, each crop four
//                                        times enlarged, with the times; out/work/ui/rest/pair.png
// A frame of 4 samples takes seconds under software drawing, so each side is a sitting of its own.
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-rest.mjs --photo   the saved photo: the time of tier look (1
//                                        sample) and tier preview (4) at the three frames, and from them what tier
//                                        final (32) would take
// Every time printed is of this machine's software drawing: STATED, not a time of a visitor's machine.
// Exit 0: every line holds. 1: one or more do not.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { openCapture as openPage } from './lib/browser.mjs';
import { openWhole } from './ui-review-lib.mjs';

// The live pages of this tool are asked for the whole catalogue (list=whole, read in a review build alone) and must
// hold it, so they open on the view its numbers were taken at: a page that holds the release list stops the tool at
// once with a line that says so (./ui-review-lib.mjs).
const openCapture = openWhole(openPage);
import { stillBuffer } from './ui-rest-lib.mjs';

const OUT = 'out/work/ui/rest';
const WINDOW = { width: 1440, height: 900 };
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail: String(detail) });
const opened = (page) => page.waitForFunction(() => !!window.__CTB && !document.querySelector('#app > #loader') && document.getElementById('app')?.dataset.state !== 'loading', null, { timeout: 170000, polling: 500 });
const samples = (page) => page.evaluate(() => document.getElementById('app')?.dataset.samples ?? null);
const waitSamples = (page, n, timeout = 60000) => page.waitForFunction((n) => document.getElementById('app')?.dataset.samples === String(n), n, { timeout, polling: 100 }).then(() => true, () => false);
const drawn = (page) => page.evaluate(() => { const c = document.querySelector('canvas'); return c ? { width: c.width, height: c.height } : null; });
const held = (page) => page.evaluate(() => { const h = window.__CTB_BUDGET?.report().held; return h ? { bytes: h.bytes, bufferBytes: h.bufferBytes, textureBytes: h.textureBytes, buffers: h.buffers, textures: h.textures, samplesMost: h.samplesMost } : null; });
const middle = (list) => { const s = [...list].sort((a, b) => a - b); const m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : NaN; };
/**
 * Waits until the page has drawn two frames (so a change asked just before is seen by its loop) and then three frames
 * in a row marked `n`. A reading straight after a change would still show the mark of the frame before it.
 */
const settle = (page, n, timeout = 90000) => page.evaluate(({ n, timeout }) => new Promise((done) => {
  const t0 = performance.now();
  let frames = 0;
  let run = 0;
  const tick = () => {
    frames += 1;
    if (frames > 2) run = document.getElementById('app')?.dataset.samples === String(n) ? run + 1 : 0;
    if (run >= 3) done(true); else if (performance.now() - t0 > timeout) done(false); else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}), { n, timeout });
/** The times between `n` frames of the page, in milliseconds, with the count each was marked with. */
const frameTimes = (page, n) => page.evaluate((n) => new Promise((done) => {
  const out = [];
  let last = -1;
  const tick = (now) => {
    if (last >= 0) out.push({ ms: now - last, samples: document.getElementById('app')?.dataset.samples ?? null });
    last = now;
    if (out.length >= n) done(out); else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}), n);
const treeMiddle = (page) => page.evaluate(() => { const b = window.__CTB.treeBox(); return b ? { x: Math.min(innerWidth - 40, Math.max(40, (b.left + b.right) / 2)), y: Math.min(innerHeight - 200, Math.max(120, (b.top + b.bottom) / 2)), box: b } : null; });

async function checkPart() {
  // A. The review word still=4: 4 at rest, 1 after a wheel on the tree, 4 again. The bytes held at 4 and at 1.
  let bytes4 = null;
  let drawn4 = null;
  let bytesMoving = null;
  let cap = await openCapture({ query: 'scene=blockout&still=4&budget=1', viewport: WINDOW, mode: 'live' });
  try {
    const page = cap.page;
    const t0 = Date.now();
    await opened(page);
    const rested = await waitSamples(page, 4);
    check('still=4: the resting picture is asked with 4 samples, marked data-samples on the root', rested, `data-samples ${await samples(page)} ${((Date.now() - t0) / 1000).toFixed(1)} s after the page was asked for`);
    bytes4 = await held(page);
    drawn4 = await drawn(page);
    const at = await treeMiddle(page);
    await page.mouse.move(at.x, at.y);
    // Every frame from here is read: the count it is marked with, and the bytes held in the first frame marked 1.
    await page.evaluate(() => {
      const w = (window.__REST = { wheel: -1, seen: [], bytesAt1: null });
      document.getElementById('view').addEventListener('wheel', () => { if (w.wheel < 0) w.wheel = performance.now(); }, { capture: true, passive: true });
      const tick = () => {
        const s = document.getElementById('app').dataset.samples;
        w.seen.push([performance.now(), s]);
        if (s === '1' && w.wheel >= 0 && !w.bytesAt1) { const h = window.__CTB_BUDGET.report().held; w.bytesAt1 = { bytes: h.bytes, bufferBytes: h.bufferBytes, textureBytes: h.textureBytes, buffers: h.buffers, textures: h.textures, samplesMost: h.samplesMost }; }
        if (!w.stop) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.waitForTimeout(600);
    await page.mouse.wheel(0, -120);
    const went = await page.waitForFunction(() => window.__REST.wheel >= 0 && window.__REST.seen.some(([t, s]) => t > window.__REST.wheel && s === '1'), null, { timeout: 30000, polling: 100 }).then(() => true, () => false);
    const back = await page.waitForFunction(() => { const w = window.__REST; const i = w.seen.findIndex(([t, s]) => t > w.wheel && s === '1'); return i >= 0 && w.seen.slice(i).some(([, s]) => s === '4'); }, null, { timeout: 90000, polling: 100 }).then(() => true, () => false);
    const r = await page.evaluate(() => { window.__REST.stop = true; return window.__REST; });
    const after = r.seen.filter(([t]) => t > r.wheel);
    const firstOne = after.findIndex(([, s]) => s === '1');
    const lastOne = after.length - 1 - [...after].reverse().findIndex(([, s]) => s === '1');
    check('still=4: after a wheel on the tree the frame is asked with 1, by the second frame read at the latest', went && firstOne >= 0 && firstOne <= 1, `the wheel came, then ${firstOne < 0 ? 'no frame' : `frame ${firstOne + 1} read after it`} was marked 1${firstOne >= 0 ? `, ${(after[firstOne][0] - r.wheel).toFixed(0)} ms after the wheel (STATED)` : ''}; before it ${r.seen.filter(([t]) => t <= r.wheel).slice(-3).map(([, s]) => s).join(', ')}`);
    // The rule counts its 0.25 s from the first quiet frame (REST_AFTER_MS of src/app/rest.ts, 250 by decision (1182)), so what is read is the
    // time of the first frame marked 4 after the frames marked 1. The time of the last frame marked 1 says it only
    // where frames are close: on a page of half a second a frame it may stand anywhere before the 4 (it is printed).
    const firstFour = lastOne >= 0 ? after.findIndex(([, s], i) => i > lastOne && s === '4') : -1;
    const restedAgain = back && firstFour >= 0 && after[firstFour][0] - r.wheel >= 250;
    // On a fail the frames after the wheel are printed, time and mark, twelve at most: a failed run says what it saw.
    const framesSeen = restedAgain ? '' : `; the frames after the wheel, ms and mark: ${after.slice(0, 12).map(([t, s]) => `${(t - r.wheel).toFixed(0)} ${s}`).join(', ') || 'none'}${after.length > 12 ? `, and ${after.length - 12} more` : ''}`;
    check('still=4: the picture rests again and is asked with 4, no sooner than 0.25 s after the wheel', restedAgain, (back && firstFour >= 0 ? `the first frame marked 4 came ${(after[firstFour][0] - r.wheel).toFixed(0)} ms after the wheel; the last marked 1 at ${(after[lastOne][0] - r.wheel).toFixed(0)} ms, ${after.slice(0, firstFour).filter(([, s]) => s === '1').length} frames marked 1 before it (the way closer is eased, then 0.5 s of rest) (STATED)` : 'it did not come back to 4 inside 90 s') + framesSeen);
    bytesMoving = r.bytesAt1;
    check('still=4: the bytes the graphics context holds are the same in a frame of 1 and a frame of 4', !!bytes4 && !!bytesMoving && bytes4.bytes === bytesMoving.bytes && bytes4.bufferBytes === bytesMoving.bufferBytes, `at 4: ${bytes4?.bytes} bytes in all, ${bytes4?.bufferBytes} of them in ${bytes4?.buffers} render buffers; at 1 on the same page: ${bytesMoving?.bytes} in all, ${bytesMoving?.bufferBytes} in ${bytesMoving?.buffers} render buffers`);
    check('still=4: the page raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('still=4: the walk ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
  // B. The review word still=1 holds the rule off. The bytes of that page beside the bytes at 4.
  cap = await openCapture({ query: 'scene=blockout&still=1&budget=1', viewport: WINDOW, mode: 'live' });
  try {
    const page = cap.page;
    await opened(page);
    const times = await frameTimes(page, 40);
    const seen = [...new Set(times.map((t) => t.samples))];
    check('still=1: the rule is held off, every frame at rest is asked with 1', seen.length === 1 && seen[0] === '1', `40 frames at rest marked ${seen.join(', ')}; the middle time of a frame ${middle(times.map((t) => t.ms)).toFixed(1)} ms (STATED)`);
    const bytes1 = await held(page);
    console.log(`THE BYTES THE GRAPHICS CONTEXT HOLDS, at ${WINDOW.width} by ${WINDOW.height}, the page as this machine draws it:`);
    console.log(`  at 1 sample (still=1): ${bytes1?.bytes} bytes in all; render buffers ${bytes1?.bufferBytes} bytes in ${bytes1?.buffers}; textures ${bytes1?.textureBytes} bytes in ${bytes1?.textures}`);
    console.log(`  at 4 samples (still=4): ${bytes4?.bytes} bytes in all; render buffers ${bytes4?.bufferBytes} bytes in ${bytes4?.buffers}; textures ${bytes4?.textureBytes} bytes in ${bytes4?.textures}`);
    // Rows 130 and 137: one finding passes. The page of 1 holds less than the page of 4 by exactly the buffer the
    // samples are summed in, as the picture's size gives it (width by height by 8 bytes, half-float RGBA: the
    // buffer is made by the first frame of more than one sample, the look builder's 58b802b). The same number at
    // both pages (the buffer held on the page of one sample too) is told by name and fails, as anything else does.
    const drawn1 = await drawn(page);
    const found = stillBuffer(bytes1, bytes4, drawn1, drawn4);
    check('the bytes held on the page of 1 sample are less than on the page of 4 by exactly the buffer the samples are summed in', found.ok, found.told);
  } catch (err) {
    check('still=1: the walk ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
  // C. The rule as it is, with no word. What it does here is told; what must hold: a page slower than the limit at 1 sample stays at 1.
  cap = await openCapture({ query: 'scene=blockout', viewport: WINDOW, mode: 'live' });
  try {
    const page = cap.page;
    await opened(page);
    await page.waitForTimeout(1500);
    const times = await frameTimes(page, 120);
    const at1 = times.filter((t) => t.samples === '1').map((t) => t.ms);
    const most = Math.max(...times.map((t) => Number(t.samples)));
    const mid = middle(at1);
    const limit = (1000 / 60) * 1.1;
    console.log(`THE RULE AS IT IS (no word), at rest, ${WINDOW.width} by ${WINDOW.height}: the middle time of a frame of 1 sample ${mid.toFixed(1)} ms; the counts marked ${[...new Set(times.map((t) => t.samples))].join(', ')} (STATED: this machine's software drawing)`);
    check('no word: every frame is marked with a count from 1 to 4', times.every((t) => /^[1-4]$/.test(t.samples ?? '')), `${times.length} frames read`);
    check('no word: a page slower than 18.3 ms at 1 sample stays at 1', !(mid > limit) || most === 1, `middle ${mid.toFixed(1)} ms at 1 sample, the most asked ${most}`);
    check('no word: the page raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('no word: the walk ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
  // D. A page that is not the live page has no count.
  cap = await openCapture({ query: 'scene=blockout&still=4', viewport: { width: 960, height: 540 }, mode: 'capture' });
  try {
    await cap.page.waitForTimeout(1500);
    const got = await cap.page.evaluate(() => ({ app: !!document.getElementById('app'), samples: document.getElementById('app')?.dataset.samples ?? null, any: !!document.querySelector('[data-samples]') }));
    check('a capture page with still=4 in its address has no count: the word is the live page\'s', got.samples === null && !got.any, `root ${got.app ? 'there' : 'not there'}, data-samples ${got.samples}`);
  } catch (err) {
    check('the capture page: the walk ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}

const LEVELS = ['high', 'medium', 'low'];
const CROP = { width: 180, height: 135 };
const TIMED = 8;
async function sidePart(still) {
  await mkdir(OUT, { recursive: true });
  {
    const cap = await openCapture({ query: `scene=blockout&still=${still}&level=high`, viewport: WINDOW, mode: 'live' });
    const page = cap.page;
    const side = { still, views: {} };
    try {
      await opened(page);
      for (const view of ['tree', 'near']) {
        const at = await treeMiddle(page);
        if (view === 'near') {
          await page.mouse.move(at.x, at.y);
          for (let i = 0; i < 40; i += 1) {
            if ((await page.evaluate(() => window.__CTB.info().view.closer)) >= 0.999) break;
            await page.mouse.wheel(0, -240);
            await page.waitForTimeout(250);
          }
          side.closer = await page.evaluate(() => window.__CTB.info().view.closer);
        }
        const times = {};
        for (const level of LEVELS) {
          await page.evaluate((l) => window.__CTB.setLevel(l), level);
          const ok = await settle(page, still);
          const read = await frameTimes(page, TIMED);
          times[level] = { ms: middle(read.map((t) => t.ms)), marked: [...new Set(read.map((t) => t.samples))].join(', '), rested: ok };
        }
        await page.evaluate(() => window.__CTB.setLevel('high'));
        await settle(page, still);
        // The crop: the tip of the tree against the room in the tree view, the middle of the tree in the near view.
        const box = (await treeMiddle(page)).box;
        const cx = view === 'tree' ? (box.left + box.right) / 2 : WINDOW.width / 2 - 60;
        const cy = view === 'tree' ? Math.max(box.top + 50, 110) : WINDOW.height / 2 - 40;
        const clip = { x: Math.round(Math.min(WINDOW.width - CROP.width, Math.max(0, cx - CROP.width / 2))), y: Math.round(Math.min(WINDOW.height - CROP.height, Math.max(0, cy - CROP.height / 2))), ...CROP };
        const before = await samples(page);
        const whole = await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide' });
        const crop = await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide', clip });
        const marked = before === (await samples(page)) ? before : 'not the same before and after the picture';
        await writeFile(`${OUT}/${view}-${still}.png`, whole);
        side.views[view] = { times, clip, crop: crop.toString('base64'), marked };
        for (const level of LEVELS) check(`${view} view, ${level}, still=${still}: every frame timed is marked ${still}`, times[level].rested && times[level].marked === String(still), `marked ${times[level].marked}`);
        check(`${view} view, still=${still}: the picture taken is marked ${still}, before it and after it`, marked === String(still), `data-samples ${marked}; crop ${clip.width} by ${clip.height} at ${clip.x}, ${clip.y}`);
      }
      check(`still=${still}: the page raised no error`, cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
      for (const view of ['tree', 'near']) for (const level of LEVELS) console.log(`  ${view} view, ${level}, still=${still}: ${side.views[view].times[level].ms.toFixed(0)} ms a frame, marked ${side.views[view].times[level].marked} (STATED)`);
      await writeFile(`${OUT}/side-${still}.json`, JSON.stringify({ ...side, build: process.env.CTB_DIST_REVISION ?? null }));
    } catch (err) {
      check(`still=${still}: the walk ran to its end`, false, String(err).split('\n')[0]);
    } finally {
      await cap.close();
    }
  }
}

async function pairPart() {
  const sides = [];
  for (const still of [1, 4]) sides.push(await readFile(`${OUT}/side-${still}.json`, 'utf8').then(JSON.parse, () => null));
  if (sides.some((s) => !s)) return check('the pair is in one sheet', false, 'a side is not there: run --side 1 and --side 4 first');
  check('the two sides are of one build', sides[0].build === sides[1].build, `${sides[0].build} and ${sides[1].build}`);
  console.log(`THE TIME OF A FRAME AT REST, ${WINDOW.width} by ${WINDOW.height}, the middle of ${TIMED} (STATED: this machine's software drawing):`);
  const lines = [];
  for (const view of ['tree', 'near']) for (const level of LEVELS) {
    const a = sides[0].views[view].times[level];
    const b = sides[1].views[view].times[level];
    const line = `${view} view, ${level}: 1 sample ${a.ms.toFixed(0)} ms, 4 samples ${b.ms.toFixed(0)} ms (${(b.ms / a.ms).toFixed(2)} times)`;
    lines.push(line);
    console.log(`  ${line}`);
    check(`${view} view, ${level}: the frames timed were marked 1 on the one page and 4 on the other`, a.marked === '1' && b.marked === '4', `marked ${a.marked} and ${b.marked}`);
  }
  const cap = await openCapture({ query: 'scene=blockout&format=preview', viewport: { width: 1600, height: 1400 }, mode: 'capture' });
  try {
    const cell = (side, view) => `<figure style="margin:0"><img src="data:image/png;base64,${side.views[view].crop}" style="display:block;width:${CROP.width * 4}px;height:${CROP.height * 4}px;image-rendering:pixelated"><figcaption style="padding:6px 0">${view} view, ${side.still === 1 ? 'as a moving frame is drawn: 1 sample (still=1)' : 'the rested still: 4 samples (still=4)'}</figcaption></figure>`;
    await cap.page.setContent(`<body style="margin:0;background:#111;color:#eee;font:14px sans-serif"><div id="s" style="display:grid;grid-template-columns:auto auto;gap:16px;padding:16px;width:max-content;align-items:start">${['tree', 'near'].map((v) => sides.map((s) => cell(s, v)).join('')).join('')}<div style="grid-column:1 / 3;line-height:1.5">Row 93, the still. ${WINDOW.width} by ${WINDOW.height}, level high, stand-ins; each crop ${CROP.width} by ${CROP.height} pixels, four times enlarged, pixel for pixel.<br>The time of a frame at rest, STATED (this machine's software drawing, not a visitor's machine):<br>${lines.join('<br>')}</div></div></body>`);
    await cap.page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
    await writeFile(`${OUT}/pair.png`, await cap.page.locator('#s').screenshot({ type: 'png' }));
    check('the pair is in one sheet', true, `${OUT}/pair.png`);
  } catch (err) {
    check('the pair is in one sheet', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}

async function photoPart() {
  const cap = await openCapture({ query: 'scene=blockout&still=1', viewport: WINDOW, mode: 'live' });
  try {
    const page = cap.page;
    await opened(page);
    const frame = middle((await frameTimes(page, 20)).map((t) => t.ms));
    console.log(`THE SAVED PHOTO, by the page's own times (STATED: this machine's software drawing). A frame of the live page at ${WINDOW.width} by ${WINDOW.height}, 1 sample: ${frame.toFixed(0)} ms.`);
    const shot = (format, tier) => page.evaluate(async ({ format, tier }) => { const t = performance.now(); const p = await window.__CTB.photo(format, tier, 5); return { ms: performance.now() - t, width: p.width, height: p.height }; }, { format, tier });
    for (const format of ['hd', 'square', 'tall']) {
      // The first photo of a size pays for what is made once at that size: it is taken and not counted.
      await shot(format, 'look');
      const one = await shot(format, 'look');
      const four = await shot(format, 'preview');
      const each = Math.max(0, (four.ms - one.ms) / 3);
      const reckoned = one.ms + 31 * each;
      // Tier final is drawn for real where that stays short; else it is reckoned from the two.
      const final = reckoned < 45000 ? await shot(format, 'final') : null;
      const window1 = frame * ((four.width * four.height) / (WINDOW.width * WINDOW.height));
      console.log(`  ${format} ${four.width} by ${four.height}: tier look (1 sample) ${(one.ms / 1000).toFixed(1)} s, tier preview (4) ${(four.ms / 1000).toFixed(1)} s, tier final (32) ${final ? `${(final.ms / 1000).toFixed(1)} s drawn for real, ${(final.ms / four.ms).toFixed(1)} times preview` : `not drawn, reckoned ${(reckoned / 1000).toFixed(0)} s`}; a sample more costs ${(each / 1000).toFixed(2)} s, and a live frame of 1 sample scaled to this size ${(window1 / 1000).toFixed(2)} s`);
      check(`${format}: the photo is drawn at each tier at its own size`, one.width === four.width && one.height === four.height && four.ms > 0 && (!final || final.width === four.width), `${four.width} by ${four.height}`);
    }
    check('the photo page raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('the photo: the walk ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}

if (process.argv.includes('--check')) await checkPart();
const sideAt = process.argv.indexOf('--side');
if (sideAt >= 0 && ['1', '4'].includes(process.argv[sideAt + 1])) await sidePart(Number(process.argv[sideAt + 1]));
if (process.argv.includes('--pair')) await pairPart();
if (process.argv.includes('--photo')) await photoPart();
if (!results.length) {
  console.error('ui-rest: say a part: --check, --side 1, --side 4, --pair or --photo.');
  process.exit(1);
}
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.detail ? `: ${r.detail}` : ''}`);
const bad = results.filter((r) => !r.ok).length;
console.log(`ui-rest: ${results.length - bad} of ${results.length} hold`);
process.exit(bad ? 1 : 0);
