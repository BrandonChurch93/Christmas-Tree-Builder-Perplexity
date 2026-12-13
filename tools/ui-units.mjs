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
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-units.mjs --notice  at phone size: a notice raised over the
//                                        switch (Fill the tree, pressed twice), read and pictured; a named open point,
//                                        so it is told and not judged; out/work/ui/units/phone-notice-1.png and -2.png
// --sheet takes the real units' time: on this machine's software drawing they need about 26 s to the first view.
// Exit 0: every line holds. 1: one or more do not.
import { mkdir, writeFile } from 'node:fs/promises';
import { openCapture, openFilm } from './lib/browser.mjs';

const OUT = 'out/work/ui/units';
const SIZES = { desktop: [1920, 1080], laptop: [1440, 900], 'tablet-landscape': [1194, 834], 'tablet-portrait': [834, 1194], phone: [390, 844] };
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail: String(detail) });
const opened = (page) => page.waitForFunction(() => !!window.__CTB && !document.querySelector('#app > #loader') && document.getElementById('app')?.dataset.state !== 'loading', null, { timeout: 170000, polling: 500 });

// What the page shows of the switch and of what it must stay clear of. Boxes are in CSS pixels of the window.
const readPlace = () => {
  const app = document.getElementById('app');
  const shown = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
  const sw = app.querySelector('#hud-review .pill.review');
  const box = shown(sw);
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
      }
    }
    // Photo mode: the switch is not drawn.
    await page.setViewportSize({ width: 1440, height: 900 });
    await settled(page);
    await page.evaluate(() => document.querySelector('#hud-tr [data-a="photo"]').click());
    await page.waitForFunction(() => document.getElementById('app').dataset.state === 'photo', null, { timeout: 30000 });
    const photo = await page.evaluate(readPlace);
    check('photo mode at the laptop size: the switch is not drawn', photo.state === 'photo' && photo.box === null, `state ${photo.state}; the switch ${say(photo.box)}`);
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
      const kept = wordsOf(off.url);
      check(`${size}: one press loads the page with look=all added and every other word kept as it stood`, look === 'all' && JSON.stringify(wordsOf(on.url)) === JSON.stringify([...kept, 'look=all']) && on.checked === 'true', `${wordsOf(off.url).join(' ')} then ${wordsOf(on.url).join(' ')}; the switch says ${on.checked}`);
      check(`${size}: the preloader stands while the real units load`, loaderSeen, `${(tOn / 1000).toFixed(1)} s from the press to the first view (STATED: this machine's software drawing)`);
      check(`${size}: the press leaves every saved copy as it was`, savedOff === savedOn, `${savedOff.length} letters saved before, ${savedOn.length} after`);
      // A second press: the word is taken off.
      await Promise.all([page.waitForURL((u) => !u.search.includes('look='), { timeout: 60000, waitUntil: 'commit' }), page.click('[data-review="units"]', { timeout: 120000 })]);
      await opened(page);
      const back = { url: page.url(), ...(await page.evaluate(readPlace)) };
      check(`${size}: a second press loads the page with the word taken off, at the address it started from`, back.url === off.url && back.checked === 'false', `${back.url === off.url ? 'the same address' : `${off.url} then ${back.url}`}; the switch says ${back.checked}`);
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

// The notice over the switch on the phone: told, not judged (named open with row 94).
async function notice() {
  await mkdir(OUT, { recursive: true });
  const [width, height] = SIZES.phone;
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
  const page = cap.page;
  try {
    await opened(page);
    await page.evaluate(() => [...document.querySelectorAll('#rail button[data-a="step"]')].find((b) => /ornaments/i.test(b.dataset.v ?? ''))?.click());
    await page.waitForFunction(() => !!document.querySelector('#content [data-a="fill"]'), null, { timeout: 60000 });
    for (const n of [1, 2]) {
      await page.evaluate(() => { document.getElementById('toast').classList.remove('show'); document.querySelector('#content [data-a="fill"]').click(); });
      const shown = await page.waitForFunction(() => document.getElementById('toast').classList.contains('show'), null, { timeout: 60000 }).then(() => true, () => false);
      // The notice fades in over 0.2 s of the page's own frames, which are slow here: read when it stands whole.
      await page.waitForFunction(() => Number(getComputedStyle(document.getElementById('toast')).opacity) > 0.99, null, { timeout: 30000, polling: 100 }).catch(() => {});
      await page.waitForTimeout(300);
      const got = await page.evaluate(() => {
        const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
        const t = document.getElementById('toast');
        const sw = document.querySelector('#hud-review .pill.review');
        const mid = sw.getBoundingClientRect();
        const top = document.elementFromPoint((mid.left + mid.right) / 2, (mid.top + mid.bottom) / 2);
        const left = document.elementFromPoint(mid.left + 2, (mid.top + mid.bottom) / 2);
        return { words: t.textContent, toast: box(t), sw: box(sw), midPress: top?.closest('[data-review]') === sw, leftPress: left?.closest('[data-review]') === sw, opacity: getComputedStyle(t).opacity };
      });
      await writeFile(`${OUT}/phone-notice-${n}.png`, await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide' }));
      const over = Math.max(0, Math.min(got.toast.r, got.sw.r) - Math.max(got.toast.l, got.sw.l));
      const down = Math.max(0, Math.min(got.toast.b, got.sw.b) - Math.max(got.toast.t, got.sw.t));
      console.log(`notice ${n} "${got.words}": ${say(got.toast)}; the switch ${say(got.sw)}; the notice lies over ${over > 0 && down > 0 ? `${over.toFixed(0)} px of the switch's ${(got.sw.r - got.sw.l).toFixed(0)} px across and ${down.toFixed(0)} of its ${(got.sw.b - got.sw.t).toFixed(0)} px down` : 'none of the switch'}; a press on the switch's middle ${got.midPress ? 'reaches it' : 'meets the notice'}, a press at its left end ${got.leftPress ? 'reaches it' : 'meets the notice'}`);
      check(`notice ${n}: raised and pictured`, shown && Number(got.opacity) > 0.9, `${OUT}/phone-notice-${n}.png`);
    }
    check('the notice page raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('the notice: the walk ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}

if (process.argv.includes('--place')) await place();
if (process.argv.includes('--notice')) await notice();
if (process.argv.includes('--sheet')) await sheet();
if (!results.length) { console.error('ui-units: name a part, --place or --sheet'); process.exit(2); }
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'}    ${r.name}${r.detail ? `: ${r.detail}` : ''}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`uiunits: ${results.length - failed} of ${results.length} checks hold`);
process.exit(failed ? 1 : 0);
