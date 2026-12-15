#!/usr/bin/env node
// Row 94, a review control: the Real units switch of the live page. Run after npm run build, one browser job at a
// time, each part its own sitting under the lock:
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-units.mjs --place   the switch at the five sizes, on stand-ins:
//                                        shown, clear of the hint, the counts, the bars, the panel and the sheet, a
//                                        finger's room on it, hidden in photo mode, and not there on a capture page
//                                        or in a film frame
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-units.mjs --sheet   at laptop and phone size: the page off, one
//                                        press, the page on (the real units), a second press, off again; the four
//                                        pictures in one sheet, out/work/ui/units/sheet.png
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-units.mjs --notice  at phone size: no notice lies over the
//                                        switch while it is shown, whatever its length. The page's own notice (Fill
//                                        the tree), then every wording a notice can carry, the longest of the copy
//                                        and the one with the link's field among them, each put into the notice as
//                                        the page puts it: the switch steps down under it, a press reaches it at its
//                                        middle and both ends, it lies over nothing else, and it comes back after.
//                                        Pictures out/work/ui/units/phone-notice-1.png, -longest.png and -link.png
//                                        With --size tablet-portrait the same at 834 by 1194, the other sheet layout
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-units.mjs --measure row 144, Measure this device, pressed through
//                                        once at phone size: the press, the probe page with every real unit on to its
//                                        last screen, the way back, the page as it was. Picture
//                                        out/work/ui/units/probe-end-phone.png
// --sheet takes the real units' time: on this machine's software drawing they need about 26 s to the first view.
// Exit 0: every line holds. 1: one or more do not.
import { mkdir, writeFile } from 'node:fs/promises';
import { openCapture as openPage, openFilm } from './lib/browser.mjs';
import { openWhole, unitsPressedOff, unitsPressedOn } from './ui-review-lib.mjs';

// The live pages of this tool are asked for the whole catalogue (list=whole, read in a review build alone) and must
// hold it: a page that holds the release list stops the tool at once with a line that says so (./ui-review-lib.mjs).
// The switch this tool reads is itself mounted in a review build alone.
const openCapture = openWhole(openPage);
import { withModules } from './lib/load-ts.mjs';

const OUT = 'out/work/ui/units';
const SIZES = { desktop: [1920, 1080], laptop: [1440, 900], 'tablet-landscape': [1194, 834], 'tablet-portrait': [834, 1194], phone: [390, 844] };
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail: String(detail) });
const opened = (page) => page.waitForFunction(() => !!window.__CTB && !document.querySelector('#app > #loader') && document.getElementById('app')?.dataset.state !== 'loading', null, { timeout: 170000, polling: 500 });

// What the page shows of the switch and of what it must stay clear of. Boxes are in CSS pixels of the window.
const readPlace = () => {
  const app = document.getElementById('app');
  const shown = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
  const sw = app.querySelector('#hud-review [data-review="units"]');
  const box = shown(sw);
  // Row 144: Measure this device, in the same holder.
  const ms = app.querySelector('#hud-review [data-review="measure"]');
  const mbox = shown(ms);
  const mmid = mbox ? (mbox.l + mbox.r) / 2 : 0;
  const munder = (x, y) => document.elementFromPoint(x, y)?.closest('[data-review]') === ms;
  const others = {};
  const put = (name, el) => { const b = shown(el); if (b) others[name] = b; };
  put('the hint', app.querySelector('#hint'));
  put('the counts', app.querySelector('#stats'));
  put('the panel or sheet', app.querySelector('#panel'));
  [...app.querySelectorAll('.hud:not(#hud-review) > *')].forEach((el, i) => put(`bar ${el.closest('.hud').id} ${i}`, el));
  // The room a finger has: 44 px down the middle of the pill. Read 21.75 px above and below its middle.
  const under = (x, y) => document.elementFromPoint(x, y)?.closest('[data-review]') === sw;
  const mid = box ? (box.l + box.r) / 2 : 0;
  return {
    layout: app.dataset.layout, state: app.dataset.state, sheet: app.dataset.sheet ?? '', box, others,
    checked: sw?.getAttribute('aria-checked') ?? null, role: sw?.getAttribute('role') ?? null, words: sw?.textContent ?? null,
    reach: box ? [under(mid, (box.t + box.b) / 2 - 21.75), under(mid, (box.t + box.b) / 2), under(mid, (box.t + box.b) / 2 + 21.75)] : [],
    font: sw ? getComputedStyle(sw).fontSize : null, window: [innerWidth, innerHeight],
    measure: { box: mbox, words: ms?.textContent ?? null, role: ms?.getAttribute('role') ?? null, tag: ms?.tagName ?? null,
      reach: mbox ? [munder(mmid, (mbox.t + mbox.b) / 2 - 21.75), munder(mmid, (mbox.t + mbox.b) / 2), munder(mmid, (mbox.t + mbox.b) / 2 + 21.75), munder(mbox.l + 2, (mbox.t + mbox.b) / 2), munder(mbox.r - 2, (mbox.t + mbox.b) / 2)] : [] },
  };
};
// The page lays itself out again on a later frame, and frames are slow here: read until two readings 400 ms apart agree.
async function settled(page) {
  let last = '';
  for (let i = 0; i < 40; i += 1) {
    await page.waitForTimeout(400);
    const got = await page.evaluate(readPlace);
    const now = JSON.stringify(got);
    if (now === last) return got;
    last = now;
  }
  return page.evaluate(readPlace);
}
const apart = (a, b) => a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t;
const say = (b) => (b ? `${b.l.toFixed(0)} to ${b.r.toFixed(0)} across, ${b.t.toFixed(0)} to ${b.b.toFixed(0)} down` : 'not shown');

async function place() {
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width: 1920, height: 1080 }, mode: 'live', ratio: 0.25 });
  const page = cap.page;
  try {
    await opened(page);
    for (const [size, [width, height]] of Object.entries(SIZES)) {
      await page.setViewportSize({ width, height });
      const reads = [['as the page opens', await settled(page)]];
      // On the sheet layouts the sheet is read lowered too.
      if (reads[0][1].layout === 'sheet') {
        await page.evaluate(() => document.getElementById('grab').click());
        reads.push(['with the sheet lowered', await settled(page)]);
        await page.evaluate(() => document.getElementById('grab').click());
        await settled(page);
      }
      for (const [when, got] of reads) {
        // The finger's room: 44 px down the middle of the pill, where the pill itself is lower than that.
        const half = got.box ? Math.max(22, (got.box.b - got.box.t) / 2) : 0;
        const room = got.box ? { l: got.box.l, r: got.box.r, t: (got.box.t + got.box.b) / 2 - half, b: (got.box.t + got.box.b) / 2 + half } : null;
        const touching = room ? Object.entries(got.others).filter(([, b]) => !apart(room, b)).map(([n, b]) => `${n} (${say(b)})`) : ['the switch is not shown'];
        const inside = !!got.box && got.box.l >= 0 && got.box.t >= 0 && got.box.r <= got.window[0] && got.box.b <= got.window[1];
        check(`${size}, ${when}: the switch is shown, off, says Real units, inside the window and clear of the hint, the counts, the bars, the panel and the sheet`, touching.length === 0 && inside && got.checked === 'false' && got.role === 'switch' && got.words === 'Real units', `layout ${got.layout}${got.sheet ? `, sheet ${got.sheet}` : ''}; the switch ${say(got.box)}, letters ${got.font}; read against ${Object.keys(got.others).join(', ')}${touching.length ? `; TOUCHES ${touching.join('; ')}` : ''}`);
        check(`${size}, ${when}: a finger has 43.5 px or more on it: a press 21.75 px above and below the middle of the pill lands on the switch`, got.reach.length === 3 && got.reach.every(Boolean), `above ${got.reach[0]}, middle ${got.reach[1]}, below ${got.reach[2]}; the pill is ${got.box ? (got.box.b - got.box.t).toFixed(1) : 0} px high`);
        // Row 144: Measure this device, at the switch's left.
        const m = got.measure;
        const mhalf = m.box ? Math.max(22, (m.box.b - m.box.t) / 2) : 0;
        const mroom = m.box ? { l: m.box.l, r: m.box.r, t: (m.box.t + m.box.b) / 2 - mhalf, b: (m.box.t + m.box.b) / 2 + mhalf } : null;
        const mtouch = mroom ? Object.entries(got.others).filter(([, b]) => !apart(mroom, b)).map(([n, b]) => `${n} (${say(b)})`) : ['Measure this device is not shown'];
        const minside = !!m.box && m.box.l >= 0 && m.box.t >= 0 && m.box.r <= got.window[0] && m.box.b <= got.window[1];
        const beside = !!m.box && !!got.box && m.box.r <= got.box.l && Math.abs(m.box.t - got.box.t) < 0.5 && Math.abs(m.box.b - got.box.b) < 0.5;
        check(`${size}, ${when}: Measure this device is shown as a plain button, says its name, inside the window, at the switch's left on its line, and clear of the hint, the counts, the bars, the panel and the sheet`, mtouch.length === 0 && minside && beside && m.words === 'Measure this device' && m.role === null && m.tag === 'BUTTON', `Measure ${say(m.box)}, ${m.box && got.box ? (got.box.l - m.box.r).toFixed(1) : '?'} px from the switch; says "${m.words}"${mtouch.length ? `; touches ${mtouch.join(', ')}` : ''}`);
        check(`${size}, ${when}: a finger has 43.5 px or more on Measure this device, and a press at its two ends lands on it`, m.reach.length === 5 && m.reach.every(Boolean), `above ${m.reach[0]}, middle ${m.reach[1]}, below ${m.reach[2]}, left end ${m.reach[3]}, right end ${m.reach[4]}`);
      }
    }
    // Photo mode: the switch is not drawn.
    await page.setViewportSize({ width: 1440, height: 900 });
    await settled(page);
    await page.evaluate(() => document.querySelector('#hud-tr [data-a="photo"]').click());
    await page.waitForFunction(() => document.getElementById('app').dataset.state === 'photo', null, { timeout: 30000 });
    const photo = await page.evaluate(readPlace);
    check('photo mode at the laptop size: neither review control is drawn', photo.state === 'photo' && photo.box === null && photo.measure.box === null, `state ${photo.state}; the switch ${say(photo.box)}; Measure ${say(photo.measure.box)}`);
    check('the live page of the place check raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('the place check ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
  // A capture page and a film frame hold no switch.
  let other = null;
  try {
    other = await openCapture({ query: 'scene=blockout&format=preview', viewport: { width: 960, height: 540 }, mode: 'capture' });
    const none = await other.page.evaluate(() => ({ any: document.querySelectorAll('#hud-review, [data-review]').length, mode: document.body.dataset.mode }));
    check('a capture page holds no switch', none.any === 0 && none.mode === 'capture', `mode ${none.mode}, ${none.any} found`);
  } catch (err) {
    check('the capture page opened', false, String(err).split('\n')[0]);
  } finally {
    await other?.close();
  }
  let film = null;
  try {
    const { readFileSync } = await import('node:fs');
    const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
    film = await openFilm({ format: 'preview', size: cfg.formats.preview, query: 'scene=blockout' });
    await film.page.evaluate(() => window.__CTB.frame(1230, 'preview'));
    const none = await film.page.evaluate(() => ({ any: document.querySelectorAll('#hud-review, [data-review]').length, panel: !!document.querySelector('#app.film #panel'), film: document.getElementById('app')?.dataset.film ?? '' }));
    check('a film frame with the interface in it (frame 1230, the panel open) holds no switch', none.any === 0 && none.panel && none.film === 'panel', `the film shows "${none.film}", ${none.any} found`);
  } catch (err) {
    check('the film frame was drawn', false, String(err).split('\n')[0]);
  } finally {
    await film?.close();
  }
}

// The words of an address after the ?, as written.
const wordsOf = (address) => (address.split('#')[0].split('?')[1] ?? '').split('&').filter(Boolean);

async function sheet() {
  await mkdir(OUT, { recursive: true });
  const shots = [];
  for (const size of ['laptop', 'phone']) {
    const [width, height] = SIZES[size];
    const cap = await openCapture({ query: 'scene=blockout&review=94', viewport: { width, height }, mode: 'live' });
    const page = cap.page;
    try {
      const t0 = Date.now();
      await opened(page);
      const off = { url: page.url(), ...(await page.evaluate(readPlace)) };
      // THE FLIP (decision (336)): the walk starts on the stand-ins by name, whichever way a page with no look word opens.
      check(`${size}: the walk starts on the stand-ins: its address says look=plain and the switch says off`, wordsOf(off.url).includes('look=plain') && off.checked === 'false', `${wordsOf(off.url).join(' ')}; the switch says ${off.checked}`);
      const saved = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
      const savedOff = await saved();
      shots.push({ name: `${size}, off: stand-ins`, png: await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide' }), width, height });
      // One press: the page loads again with look=all added.
      const t1 = Date.now();
      await Promise.all([page.waitForURL((u) => u.search.includes('look=all'), { timeout: 60000, waitUntil: 'commit' }), page.click('[data-review="units"]')]);
      const loaderSeen = await page.waitForFunction(() => !!document.querySelector('#loader') || document.getElementById('app')?.dataset.state === 'loading', null, { timeout: 60000 }).then(() => true, () => false);
      await opened(page);
      const tOn = Date.now() - t1;
      const on = { url: page.url(), ...(await page.evaluate(readPlace)) };
      const look = await page.evaluate(() => new URLSearchParams(location.search).get('look'));
      const savedOn = await saved();
      shots.push({ name: `${size}, on: the real units (${(tOn / 1000).toFixed(0)} s from the press to the first view on this machine, STATED)`, png: await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide', timeout: 120000 }), width, height });
      check(`${size}: one press loads the page with look=all in the look word's place and every other word kept as it stood`, look === 'all' && unitsPressedOn(off.url, on.url) && on.checked === 'true', `${wordsOf(off.url).join(' ')} then ${wordsOf(on.url).join(' ')}; the switch says ${on.checked}`);
      check(`${size}: the preloader stands while the real units load`, loaderSeen, `${(tOn / 1000).toFixed(1)} s from the press to the first view (STATED: this machine's software drawing)`);
      check(`${size}: the press leaves every saved copy as it was`, savedOff === savedOn, `${savedOff.length} letters saved before, ${savedOn.length} after`);
      // A second press: the stand-ins again. THE FLIP (decision (336)): the word is taken off where a page with no
      // look word opens on the stand-ins, and is written look=plain where such a page opens real. Either way the
      // page that loads must say off, and every other word of the address stands as the walk found it.
      await Promise.all([page.waitForURL((u) => !u.search.includes('look=all'), { timeout: 60000, waitUntil: 'commit' }), page.click('[data-review="units"]', { timeout: 120000 })]);
      await opened(page);
      const back = { url: page.url(), ...(await page.evaluate(readPlace)) };
      const again = unitsPressedOff(off.url, back.url);
      check(`${size}: a second press loads the stand-ins again: the switch says off, every other word as it stood, the look word taken off or look=plain`, again.ok && back.checked === 'false', `the look word is ${again.written}${again.written === 'taken off' ? ' (this build opens on the stand-ins with no look word)' : again.written === 'look=plain' ? ' (this build opens real with no look word)' : ''}; ${off.url} then ${back.url}; the switch says ${back.checked}`);
      check(`${size}: the pages raised no error`, cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
      console.log(`${size}: ${((Date.now() - t0) / 1000).toFixed(1)} s in all`);
    } catch (err) {
      check(`${size}: the walk ran to its end`, false, String(err).split('\n')[0]);
    } finally {
      await cap.close();
    }
  }
  // The pictures in one sheet: the laptop pair over the phone pair.
  if (shots.length === 4) {
    const cap = await openCapture({ query: 'scene=blockout&format=preview', viewport: { width: 1600, height: 1400 }, mode: 'capture' });
    try {
      await cap.page.setContent(`<body style="margin:0;background:#111;color:#eee;font:14px sans-serif"><div id="s" style="display:grid;grid-template-columns:auto auto;gap:16px;padding:16px;width:max-content;align-items:start">${shots.map((s) => `<figure style="margin:0"><figcaption style="padding:0 0 6px">${s.name}, ${s.width} by ${s.height}</figcaption><img style="display:block;height:${s.width > 1000 ? 480 : 640}px" src="data:image/png;base64,${s.png.toString('base64')}"></figure>`).join('')}</div></body>`);
      await cap.page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
      const png = await cap.page.locator('#s').screenshot({ type: 'png' });
      await writeFile(`${OUT}/sheet.png`, png);
      for (const s of shots) await writeFile(`${OUT}/${s.name.split(':')[0].replace(', ', '-')}.png`, s.png);
      check('the four pictures are in one sheet', true, `${OUT}/sheet.png`);
    } catch (err) {
      check('the four pictures are in one sheet', false, String(err).split('\n')[0]);
    } finally {
      await cap.close();
    }
  } else check('the four pictures are in one sheet', false, `${shots.length} of 4 pictures taken`);
}

// No notice lies over the switch on the phone while it is shown, whatever its length (ruled with row 94).
const readNotice = () => {
  const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const app = document.getElementById('app');
  const t = document.getElementById('toast');
  const sw = document.querySelector('#hud-review [data-review="units"]');
  const b = box(sw);
  const ms = document.querySelector('#hud-review [data-review="measure"]');
  const y = (b.t + b.b) / 2;
  const at = (x, yy) => document.elementFromPoint(x, yy)?.closest('[data-review]') === sw;
  // What else is shown that the switch must stay clear of where it stands now.
  const others = {};
  const put = (name, el) => { if (!el) return; const r = el.getBoundingClientRect(); const c = getComputedStyle(el); if (r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none') others[name] = box(el); };
  put('the counts', app.querySelector('#stats'));
  put('the hint', app.querySelector('#hint'));
  put('the panel or sheet', app.querySelector('#panel'));
  [...app.querySelectorAll('.hud:not(#hud-review) > *')].forEach((el, i) => put(`bar ${el.closest('.hud').id} ${i}`, el));
  return {
    words: t.textContent, shown: t.classList.contains('show'), opacity: Number(getComputedStyle(t).opacity), toast: box(t), sw: b, others,
    measure: ms ? box(ms) : null,
    under: sw.parentElement.dataset.under ?? '',
    // The step the page asks of the switch now, and the step it has taken on the screen.
    asked: sw.parentElement.dataset.under ? parseFloat(sw.parentElement.style.getPropertyValue('--under')) : 0,
    taken: b.t - sw.parentElement.offsetTop,
    // A press at the middle, 2 px in from each end, and at the head and foot of the finger's room (21.75 px from the middle).
    press: [at((b.l + b.r) / 2, y), at(b.l + 2, y), at(b.r - 2, y), at((b.l + b.r) / 2, y - 21.75), at((b.l + b.r) / 2, y + 21.75)],
  };
};
// The notice fades over 0.2 s of the page's own frames, which are slow here, and the switch comes back only after
// that fade: read until the notice stands whole (or is gone), the switch has taken the step the page asks of it, and
// two readings 300 ms apart agree. A step never taken is not waited away: the judging lines read the boxes.
async function noticeSettled(page, whole) {
  let last = '';
  for (let i = 0; i < 60; i += 1) {
    await page.waitForTimeout(300);
    const got = await page.evaluate(readNotice);
    const now = JSON.stringify(got);
    if (now === last && (whole ? got.opacity > 0.99 : got.opacity < 0.01) && Math.abs(got.taken - got.asked) < 0.5) return got;
    last = now;
  }
  return page.evaluate(readNotice);
}
async function notice() {
  await mkdir(OUT, { recursive: true });
  // Every wording a notice can carry (the calls of say in src/ui/mount.ts), counts at their widest.
  const copy = await withModules(async (load) => (await load('/src/ui/copy.ts')).copy);
  const a = copy.added;
  const link = `https://christmas-tree-builder.example/#d=${'AbC_-9'.repeat(40)}`;
  const wordings = [
    ['noRoom', a.noRoom, ''], ['treeFull', a.treeFull, ''], ['leftOff', a.leftOff(888), ''], ['madeSmaller', a.madeSmaller(888), ''], ['fillAdded', a.fillAdded(888), ''],
    ['linkCopied', a.linkCopied, ''], ['photoSaved', a.photoSaved, ''], ['lightFailed', copy.loader.lightFailed, ''], ['linkShown', a.linkShown, link],
  ];
  const longest = wordings.filter((w) => !w[2]).reduce((m, w) => (w[1].length > m[1].length ? w : m));
  // The phone, or with --size the other size named (tablet-portrait is the other sheet layout).
  const at = process.argv.indexOf('--size');
  const size = at > 0 ? process.argv[at + 1] : 'phone';
  if (!SIZES[size]) { check(`the notice: a size named ${size}`, false, Object.keys(SIZES).join(', ')); return; }
  const [width, height] = SIZES[size];
  console.log(`the notice at ${size}, ${width} by ${height}`);
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
  const page = cap.page;
  const judge = (name, got, home) => {
    const over = Math.max(0, Math.min(got.toast.r, got.sw.r) - Math.max(got.toast.l, got.sw.l));
    const down = Math.max(0, Math.min(got.toast.b, got.sw.b) - Math.max(got.toast.t, got.sw.t));
    const hits = Object.entries(got.others).filter(([, b]) => !apart(got.sw, b)).map(([n]) => n);
    const stepped = got.sw.t - home.t;
    console.log(`${name} "${got.words}" (${got.words.length} letters): the notice ${say(got.toast)}; the switch ${say(got.sw)}, ${stepped.toFixed(0)} px down from its place (asked ${got.asked.toFixed(0)})`);
    check(`${name}: the notice stands whole and lies over none of the switch`, got.shown && got.opacity > 0.99 && !(over > 0 && down > 0), `${over.toFixed(0)} px across, ${down.toFixed(0)} px down; shown ${got.shown ? 'yes' : 'no'}, opacity ${got.opacity.toFixed(2)}`);
    // Row 144: Measure this device stands in the switch's holder and steps with it.
    const mover = got.measure ? Math.max(0, Math.min(got.toast.r, got.measure.r) - Math.max(got.toast.l, got.measure.l)) : -1;
    const mdown = got.measure ? Math.max(0, Math.min(got.toast.b, got.measure.b) - Math.max(got.toast.t, got.measure.t)) : -1;
    const mhits = got.measure ? Object.entries(got.others).filter(([, b]) => !apart(got.measure, b)).map(([n]) => n) : ['not shown'];
    check(`${name}: the notice lies over none of Measure this device, which lies over nothing else and is whole in the window`, !!got.measure && !(mover > 0 && mdown > 0) && mhits.length === 0 && got.measure.l >= 0 && got.measure.r <= width && got.measure.b <= height, `Measure ${say(got.measure)}; ${mover.toFixed(0)} px across, ${mdown.toFixed(0)} px down under the notice${mhits.length ? `; touches ${mhits.join(', ')}` : ''}`);
    check(`${name}: a press reaches the switch at its middle, both ends, and the head and foot of its finger's room`, got.press.every(Boolean), got.press.map((p) => (p ? 'yes' : 'no')).join(' '));
    check(`${name}: the switch lies over nothing else, and is whole in the window`, hits.length === 0 && got.sw.l >= 0 && got.sw.r <= width && got.sw.b <= height, hits.join(', '));
    return stepped;
  };
  try {
    await opened(page);
    const home = (await noticeSettled(page, false)).sw;
    console.log(`the switch with no notice: ${say(home)}`);
    await page.evaluate(() => [...document.querySelectorAll('#rail button[data-a="step"]')].find((b) => /ornaments/i.test(b.dataset.v ?? ''))?.click());
    await page.waitForFunction(() => !!document.querySelector('#content [data-a="fill"]'), null, { timeout: 60000 });
    // 1. The page's own notice, raised by its own control.
    // It stands 3.2 s by the page's clock, and a reading made of round trips can come after it has left (seen once at
    // the upright tablet): this one is read inside the page, in one step, the moment it stands whole with the switch
    // where the page asks. The step down has no slide, so one reading is the place.
    await page.evaluate(`window.__readNotice = ${readNotice.toString()}`);
    await page.evaluate(() => document.querySelector('#content [data-a="fill"]').click());
    const own = await (await page.waitForFunction(() => { const g = window.__readNotice(); return g.shown && g.opacity > 0.99 && Math.abs(g.taken - g.asked) < 0.5 ? g : null; }, null, { timeout: 60000, polling: 50 })).jsonValue();
    judge('the page\'s own notice', own, home);
    await writeFile(`${OUT}/${size}-notice-1.png`, await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide' }));
    // It goes by the page's own clock, and the switch comes back.
    await page.waitForFunction(() => !document.getElementById('toast').classList.contains('show'), null, { timeout: 60000 });
    const back = await noticeSettled(page, false);
    check('the notice gone by its own clock: the switch is back in its place, unmarked', back.under === '' && back.sw.t === home.t && back.sw.l === home.l, `${say(back.sw)}; mark "${back.under}"`);
    // 2. Every wording, put into the notice as the page's say() puts it (its words, the link's field, the class).
    // The page's clock is not running now, so each stands until the next.
    let steps = 0;
    for (const [key, words, url] of wordings) {
      await page.evaluate(([w, u]) => {
        const t = document.getElementById('toast');
        const esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
        t.innerHTML = esc(w) + (u ? `<input type="text" readonly value="${esc(u)}" aria-label="${esc(w)}">` : '');
        t.classList.add('show');
      }, [words, url]);
      const got = await noticeSettled(page, true);
      if (judge(`${key}${key === longest[0] ? ', the longest of the copy' : ''}${url ? ', with the link\'s field' : ''}`, got, home) > 0) steps += 1;
      if (key === longest[0]) await writeFile(`${OUT}/${size}-notice-longest.png`, await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide' }));
      if (url) await writeFile(`${OUT}/${size}-notice-link.png`, await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide' }));
    }
    // On the phone the wide wordings must make the switch step, or the line judges nothing. On a wider window a
    // notice may stand beside the switch whatever its length: told, not judged.
    if (size === 'phone') check('the check bit: one or more wordings were wide enough to make the switch step', steps > 0, `${steps} of ${wordings.length}`);
    else console.log(`at ${size}, ${steps} of ${wordings.length} wordings made the switch step`);
    await page.evaluate(() => document.getElementById('toast').classList.remove('show'));
    const end = await noticeSettled(page, false);
    check('the last notice gone: the switch is back in its place, unmarked', end.under === '' && end.sw.t === home.t && end.sw.l === home.l, `${say(end.sw)}; mark "${end.under}"`);
    check('the notice page raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('the notice: the walk ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}

// Row 144: Measure this device, pressed through once at the phone's size. The live page on stand-ins; one press; the
// probe page with every real unit on, to its last screen; the way back; the page as it was.
async function measure() {
  await mkdir(OUT, { recursive: true });
  const [width, height] = SIZES.phone;
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live', ratio: 0.25 });
  const page = cap.page;
  try {
    const t0 = Date.now();
    await opened(page);
    const from = page.url();
    const saved = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
    const savedFrom = await saved();
    await Promise.all([page.waitForURL((u) => u.search.includes('mode=probe'), { timeout: 60000, waitUntil: 'commit' }), page.click('[data-review="measure"]')]);
    const there = page.url();
    const kept = wordsOf(from).filter((w) => !w.startsWith('mode=') && !w.startsWith('look='));
    const were = wordsOf(from).filter((w) => w.startsWith('mode=') || w.startsWith('look='));
    const want = [...kept, 'mode=probe', 'look=all', `back=${encodeURIComponent(were.join('&'))}`];
    check('phone: one press of Measure this device loads the page with mode=probe and look=all added, every other word kept, and the way back carried', JSON.stringify(wordsOf(there)) === JSON.stringify(want), `from ?${wordsOf(from).join('&')} to ?${wordsOf(there).join('&')}`);
    const t1 = Date.now();
    const ended = await page.waitForFunction(() => document.body.dataset.probe === 'done', null, { timeout: 280000 }).then(() => true, () => false);
    const tProbe = (Date.now() - t1) / 1000;
    const end = ended ? await page.evaluate(() => {
      const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
      const p = document.getElementById('probe');
      const buttons = [...p.querySelectorAll('button')];
      const back = p.querySelector('button[data-way="back"]');
      const text = p.querySelector('pre')?.textContent ?? '';
      const kids = [...p.children].map((c) => (c.tagName === 'BUTTON' ? `button ${c.textContent}` : c.tagName.toLowerCase()));
      return { mode: document.body.dataset.mode, buttons: buttons.map((b) => b.textContent), back: back ? box(back) : null, copy: buttons[0] ? box(buttons[0]) : null, kids, line: p.querySelector('p')?.textContent ?? '',
        address: text.split('\n').find((l) => l.includes('mode=probe')) ?? '', lines: text.split('\n').length, window: [innerWidth, innerHeight], review: document.querySelectorAll('#hud-review, [data-review]').length,
        hit: back ? document.elementFromPoint((back.getBoundingClientRect().left + back.getBoundingClientRect().right) / 2, (back.getBoundingClientRect().top + back.getBoundingClientRect().bottom) / 2) === back : false };
    }) : null;
    check('phone: the probe page runs to its last screen with every real unit on', ended && end.mode === 'probe' && end.address.includes('look=all'), ended ? `${tProbe.toFixed(0)} s from the press to the last screen on this machine (STATED); the result is ${end.lines} lines and tells its address: ${end.address.trim()}; the line says "${end.line}"` : `no last screen in ${tProbe.toFixed(0)} s`);
    if (end) {
      await writeFile(`${OUT}/probe-end-phone.png`, await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide' }));
      check('phone: the last screen offers the way back by a button under Copy and over the result, a finger high, whole in the window and not covered', !!end.back && JSON.stringify(end.buttons) === JSON.stringify(['Copy result', 'Back to my tree']) && end.kids.indexOf('button Back to my tree') === end.kids.indexOf('button Copy result') + 1 && end.kids.indexOf('pre') > end.kids.indexOf('button Back to my tree') && end.back.b - end.back.t >= 43.5 && end.back.l >= 0 && end.back.r <= end.window[0] && end.back.b <= end.window[1] && end.back.t >= end.copy.b && end.hit, `the page holds ${end.kids.join(', ')}; Back ${say(end.back)}; Copy ${say(end.copy)}; picture ${OUT}/probe-end-phone.png`);
      check('phone: the probe page holds neither review control', end.review === 0, `${end.review} found`);
      await Promise.all([page.waitForURL((u) => !u.search.includes('mode=probe'), { timeout: 60000, waitUntil: 'commit' }), page.click('#probe button[data-way="back"]')]);
      await opened(page);
      const home = { url: page.url(), ...(await page.evaluate(readPlace)) };
      const same = JSON.stringify(wordsOf(home.url).slice().sort()) === JSON.stringify(wordsOf(from).slice().sort()) && home.url.split('?')[0] === from.split('?')[0];
      check('phone: a press of Back loads the page as it was: the same words, the live page, the switch off, both controls shown', same && home.checked === 'false' && !!home.box && !!home.measure.box && home.state !== 'loading', `back at ?${wordsOf(home.url).join('&')} (it started at ?${wordsOf(from).join('&')}); the switch ${home.checked === 'false' ? 'off' : home.checked}`);
      check('phone: the walk leaves every saved copy as it was', savedFrom === (await saved()), `${savedFrom.length} letters saved before`);
    }
    check('phone: the pages of the walk raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
    console.log(`measure: ${((Date.now() - t0) / 1000).toFixed(1)} s in all`);
  } catch (err) {
    check('the walk of Measure this device ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}

if (process.argv.includes('--place')) await place();
if (process.argv.includes('--measure')) await measure();
if (process.argv.includes('--notice')) await notice();
if (process.argv.includes('--sheet')) await sheet();
if (!results.length) { console.error('ui-units: name a part, --place, --measure, --sheet or --notice'); process.exit(2); }
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'}    ${r.name}${r.detail ? `: ${r.detail}` : ''}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`uiunits: ${results.length - failed} of ${results.length} checks hold`);
process.exit(failed ? 1 : 0);
