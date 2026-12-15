#!/usr/bin/env node
// The phone's framing, measured: where the tree stands in the window at the first view and in each step, with the
// sheet up (as the page opens) and lowered to its handle, at each height of the tree, and in photo mode in each of
// its frames. Told, not judged: the numbers go beside
// the same boxes read off the approved phone pictures UI-P1 to UI-P11. Run after npm run build, one browser job at a
// time, one sitting:
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-framing.mjs
// With --size tablet-portrait the same at 834 by 1194; with --look all on the real units; with --brief three readings.
// The tree's box is the scene's own (__CTB.treeBox: round the tip of the topper, the crown, the base and the gifts),
// in CSS pixels of the window.
//   node tools/ui-framing.mjs --rule     no browser: what the framing rule itself asks at this size, in pixels
// With --photo photo mode only: as it opens, then each frame, with the guide and where the look's name stands.
// Writes out/work/ui/framing/<size>.json and one picture a reading. Exit 0: every reading was taken and photo mode
// opened in Tall (both sizes here are sheet layouts). 1: not.
import { mkdir, writeFile } from 'node:fs/promises';
import { openCapture as openPage } from './lib/browser.mjs';
import { openWhole } from './ui-review-lib.mjs';

// The live pages of this tool are asked for the whole catalogue (list=whole, read in a review build alone) and must
// hold it: a page that holds the release list stops the tool at once with a line that says so (./ui-review-lib.mjs).
const openCapture = openWhole(openPage);

const OUT = 'out/work/ui/framing';
const SIZES = { phone: [390, 844], 'tablet-portrait': [834, 1194], desktop: [1920, 1080], laptop: [1440, 900] };
// --ring: the ring round a selected ornament, read beside the approved picture of that size. The approved numbers are
// the reference mock's, as tools/ui-compare.mjs read them on Dec 12 (tools/ui-compare-list.md): the ring's width and
// its middle, in CSS pixels.
const APPROVED_RING = { desktop: { key: 'UI-D5', width: 47.3, at: [1287.4, 407.9], hint: 1338 }, laptop: { key: 'UI-N1', width: 39.4, at: [924.2, 340] }, phone: { key: 'UI-P5', width: 22.4, at: [173, 177] } };
const at = process.argv.indexOf('--size');
const size = at > 0 ? process.argv[at + 1] : 'phone';
if (!SIZES[size]) { console.error(`ui-framing: no size named ${size}; ${Object.keys(SIZES).join(', ')}`); process.exit(2); }
const [width, height] = SIZES[size];
// --look all draws the real units (the page's own look word); --brief reads the first view, the sheet lowered and
// photo mode's last frame only. The pictures and the record of such a run carry the look word in their names.
const lookAt = process.argv.indexOf('--look');
const look = lookAt > 0 ? process.argv[lookAt + 1] : '';
const brief = process.argv.includes('--brief');
// --photo reads photo mode only: as it opens, then each frame; then whether the ring round DECORATE is drawn when
// photo mode is opened by a pointer, by the keys and by a finger (the keys alone are asked).
const photoOnly = process.argv.includes('--photo');
// --ring reads one thing only, at the desktop, the laptop or the phone: on the Ornaments step the ornament in sight
// nearest the approved ring's place is selected and made a Ribbed ball in Mirror, Gold (Medium where the size is
// offered), which with --look all is a real glass ball; then the ring, the ball's radius as the scene gives it, the
// tag and the hint are read. Told, not judged: exit 0 when the reading was taken, 1 when it was not.
const ringOnly = process.argv.includes('--ring');
if (ringOnly && !APPROVED_RING[size]) { console.error(`ui-framing: --ring reads at ${Object.keys(APPROVED_RING).join(', ')}`); process.exit(2); }
if (!ringOnly && !photoOnly && !process.argv.includes('--rule') && (size === 'desktop' || size === 'laptop')) { console.error('ui-framing: the desktop and the laptop are read with --ring only'); process.exit(2); }
let opensIn = '';
const rings = { pointer: null, keys: null, finger: null };
const tag = `${look ? `${size}-look-${look.replace(/[^a-z0-9]+/gi, '-')}` : size}${photoOnly ? '-photo' : ''}`;
const opened = (page) => page.waitForFunction(() => !!window.__CTB && !document.querySelector('#app > #loader') && document.getElementById('app')?.dataset.state !== 'loading', null, { timeout: 170000, polling: 500 });

const read = () => {
  const app = document.getElementById('app');
  const r1 = (v) => Math.round(v * 10) / 10;
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); const c = getComputedStyle(el); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none' ? { left: r1(r.left), top: r1(r.top), right: r1(r.right), bottom: r1(r.bottom) } : null; };
  const canvas = document.querySelector('canvas').getBoundingClientRect();
  const t = window.__CTB.treeBox?.() ?? null;
  return {
    state: app.dataset.state, layout: app.dataset.layout, sheet: app.dataset.sheet ?? '',
    tree: t ? { left: r1(t.left + canvas.left), top: r1(t.top + canvas.top), right: r1(t.right + canvas.left), bottom: r1(t.bottom + canvas.top) } : null,
    panel: box(app.querySelector('#panel')), topLeft: box(app.querySelector('#hud-tl > *')), topRight: [...app.querySelectorAll('#hud-tr > *')].map(box).filter(Boolean),
    back: box(app.querySelector('#btn-back')), bar: box(app.querySelector('.bar')),
    // Photo mode: the frame that is on, the guide (round its four corner marks), and the look's name and its line of counts.
    frame: app.dataset.state === 'photo' ? (app.querySelector('#frames button.on')?.dataset.v ?? '') : '',
    guide: (() => { const m = [...app.querySelectorAll('#photo .corners i')].map(box).filter(Boolean); return m.length ? { left: Math.min(...m.map((b) => b.left)), top: Math.min(...m.map((b) => b.top)), right: Math.max(...m.map((b) => b.right)), bottom: Math.max(...m.map((b) => b.bottom)) } : null; })(),
    capName: app.dataset.state === 'photo' ? { words: app.querySelector('#cap-b')?.textContent ?? '', box: box(app.querySelector('#cap-b')) } : null,
    capLine: app.dataset.state === 'photo' ? { words: app.querySelector('#cap-s')?.textContent ?? '', box: box(app.querySelector('#cap-s')) } : null,
    capAt: app.querySelector('#photo')?.dataset.capAt ?? '',
    window: [innerWidth, innerHeight],
  };
};
// The frame glides 0.3 s to a new place on the page's own frames, and the box is that of the frame drawn last. On the
// real units a frame takes seconds here, so time alone does not tell (seen once: every reading one state late):
// three readings must agree, each 500 ms and three of the browser's frames after the one before.
const frames3 = () => new Promise((done) => { let n = 0; const tick = () => { n += 1; if (n >= 3) done(); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
async function settled(page) {
  let last = '';
  let same = 0;
  for (let i = 0; i < 40; i += 1) {
    await page.waitForTimeout(500);
    await page.evaluate(frames3);
    const got = await page.evaluate(read);
    const now = JSON.stringify(got);
    same = now === last ? same + 1 : 0;
    if (same >= 2) return got;
    last = now;
  }
  return null;
}
const say = (b) => (b ? `left ${b.left.toFixed(0)}, right ${b.right.toFixed(0)}, top ${b.top.toFixed(0)}, foot ${b.bottom.toFixed(0)} (${(b.right - b.left).toFixed(0)} wide, ${(b.bottom - b.top).toFixed(0)} tall)` : 'no box');

// --rule: no browser. What the framing rule itself (src/scenes/framing.ts, read only) asks at this size for a tree of
// each height the catalogue offers, with the sheet up and lowered to its handle: where the top of the topper's room,
// the tip, the trunk's foot and the floor kept round the tree land, in CSS pixels, beside the limits they are held to.
if (process.argv.includes('--rule')) {
  const { withModules } = await import('./lib/load-ts.mjs');
  const { readFile } = await import('node:fs/promises');
  const config = JSON.parse(await readFile(new URL('../config/showcase.json', import.meta.url), 'utf8'));
  await withModules(async (load) => {
    const f = await load('/src/scenes/framing.ts');
    const l = await load('/src/ui/layout.ts');
    const free = l.freeArea(width, height);
    const handle = { ...free, bottom: 1 - 44 / height };
    console.log(`the rule at ${size}, ${width} by ${height}. Free part with the sheet up: top ${(free.top * height).toFixed(1)}, bottom ${(free.bottom * height).toFixed(1)}; the gap between the pills ${(free.between[0] * width).toFixed(1)} to ${(free.between[1] * width).toFixed(1)}; the margin ${(f.FRAME_MARGIN * height).toFixed(1)} px down, ${(f.FRAME_MARGIN * width).toFixed(1)} px across`);
    console.log(`its numbers: HERO_TREE_SHARE ${f.HERO_TREE_SHARE}, EYE_ABOVE_MIDDLE ${f.EYE_ABOVE_MIDDLE}, TOPPER_ROOM ${f.TOPPER_ROOM}, TOPPER_HALF ${f.TOPPER_HALF}, FLOOR_RADIUS ${f.FLOOR_RADIUS}, FRAME_MARGIN ${f.FRAME_MARGIN}`);
    for (const ft of config.catalogue.heightsFt) {
      for (const [name, part] of [['sheet up', free], ['sheet down (its handle 44 px)', handle]]) {
        const tall = ft * 0.3048;
        const { camera } = f.frameTree(width, height, tall, part);
        const at = (p) => { const q = f.placeInFrame(camera, width / height, p); return [q.x * width, q.y * height]; };
        let lo = Infinity;
        let hi = -Infinity;
        for (let i = 0; i < 720; i += 1) { const a = (i / 720) * 2 * Math.PI; const x = at([Math.sin(a) * f.FLOOR_RADIUS, 0, Math.cos(a) * f.FLOOR_RADIUS])[0]; lo = Math.min(lo, x); hi = Math.max(hi, x); }
        const tip = at([0, tall, 0]);
        const foot = at([0, 0, 0]);
        console.log(`${ft} ft, ${name}: the topper's room from ${at([0, tall + f.TOPPER_ROOM, 0])[1].toFixed(1)} down, the tip ${tip[1].toFixed(1)}, the trunk's foot ${foot[1].toFixed(1)}, the floor's near edge ${at([0, 0, f.FLOOR_RADIUS])[1].toFixed(1)}; the floor ${lo.toFixed(1)} to ${hi.toFixed(1)} across, the trunk at ${tip[0].toFixed(1)}, the widest topper to ${at([f.TOPPER_HALF, tall, 0])[0].toFixed(1)}; ${((foot[1] - tip[1]) / tall).toFixed(1)} px a metre at the trunk; lens ${camera.fov.toFixed(1)} degrees, ${camera.position[2].toFixed(2)} m back, eye ${camera.position[1].toFixed(2)} m`);
      }
    }
  });
  process.exit(0);
}

await mkdir(OUT, { recursive: true });
const cap = await openCapture({ query: `scene=blockout${look ? `&look=${look}` : ''}`, viewport: { width, height }, mode: 'live' });
const page = cap.page;
const rows = [];
let missed = 0;
const take = async (name, picture) => {
  const got = await settled(page);
  if (!got || !got.tree) missed += 1;
  rows.push({ name, ...(got ?? {}) });
  console.log(`${name}: the tree ${say(got?.tree)}; the sheet's top ${got?.panel ? got.panel.top.toFixed(0) : 'none'}; state ${got?.state}, sheet ${got?.sheet}`);
  if (got?.state === 'photo') console.log(`  the frame on: ${got.frame}; the guide ${say(got.guide)}; the name "${got.capName?.words}" ${say(got.capName?.box)}; its line "${got.capLine?.words}" ${say(got.capLine?.box)}; placed by the ${got.capAt}`);
  if (picture) await writeFile(`${OUT}/${tag}-${String(rows.length).padStart(2, '0')}-${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.jpg`, await page.screenshot({ type: 'jpeg', quality: 85, animations: 'disabled', caret: 'hide', timeout: 120000 }));
  return got;
};
const t0 = Date.now();
try {
  // With a look word the preloader stands while the real units load: seen first, then gone.
  if (look) await page.waitForFunction(() => !!document.querySelector('#loader') || document.getElementById('app')?.dataset.state === 'loading', null, { timeout: 30000 }).catch(() => console.log('no preloader seen in 30 s'));
  await opened(page);
  console.log(`the framing at ${size}, ${width} by ${height}${look ? `, look=${look}` : ', stand-ins'}; opened in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (ringOnly) {
    const want = APPROVED_RING[size];
    const r1 = (v) => Math.round(v * 10) / 10;
    const state = (name) => page.waitForFunction((n) => document.getElementById('app').dataset.state === n, name, { timeout: 150000, polling: 500 });
    await page.evaluate(() => [...document.querySelectorAll('#rail button[data-a="step"]')].find((b) => b.dataset.v === 'Ornaments').click());
    await state('ornaments');
    await page.evaluate(frames3);
    const near = await page.evaluate((to) => {
      let best = null;
      for (const o of window.__CTB.info().design.ornaments) {
        const q = window.__CTB.place(o.at);
        if (!q || document.elementFromPoint(q.x, q.y)?.id !== 'view' || window.__CTB.pick(q.x, q.y) !== o.at) continue;
        const far = (q.x - to[0]) * (q.x - to[0]) + (q.y - to[1]) * (q.y - to[1]);
        if (!best || far < best.far) best = { at: o.at, x: q.x, y: q.y, far };
      }
      return best;
    }, want.at);
    if (!near) throw new Error('no ornament in sight to select');
    await page.mouse.click(near.x, near.y);
    await page.waitForFunction(() => !document.getElementById('marker').hidden, null, { timeout: 150000, polling: 500 });
    for (const [a, v] of [['brush-design', 'Ribbed'], ['brush-finish', 'Mirror'], ['brush-colour', 'Gold'], ['brush-size', 'Medium']]) {
      const pressed = await page.evaluate(([a2, v2]) => { const b = [...document.querySelectorAll(`#content [data-a="${a2}"]`)].find((e) => e.dataset.v === v2 && e.getClientRects().length); if (b) b.click(); return !!b; }, [a, v]);
      if (!pressed) console.log(`  ${v} is not offered at this size and was not pressed`);
      await page.waitForTimeout(300);
    }
    await page.waitForFunction((at2) => { const o = window.__CTB.info().design.ornaments.find((x) => x.at === at2); return !!o && o.design === 'Ribbed' && o.finish === 'Mirror' && !document.getElementById('marker').hidden; }, near.at, { timeout: 150000, polling: 500 });
    await page.evaluate(frames3);
    const got = await page.evaluate((at2) => {
      const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom } : null; };
      const o = window.__CTB.info().design.ornaments.find((x) => x.at === at2);
      const hint = document.getElementById('hint');
      const canvas = document.querySelector('canvas').getBoundingClientRect();
      const t = window.__CTB.treeBox?.() ?? null;
      return {
        ornament: o, place: window.__CTB.place(at2), rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
        ring: box(document.querySelector('#marker .ring')), tag: box(document.querySelector('#marker .mk-tag')), tagWords: document.querySelector('#marker .mk-tag')?.textContent ?? '',
        hint: box(hint), hintWords: document.getElementById('hint-t')?.textContent ?? '', layout: document.getElementById('app').dataset.layout,
        tree: t ? { left: t.left + canvas.left, right: t.right + canvas.left, top: t.top + canvas.top, bottom: t.bottom + canvas.top } : null,
        real: new URLSearchParams(location.search).get('look') ?? '',
      };
    }, near.at);
    if (!got.ring || !got.place) throw new Error('the ring was not drawn');
    const wide = got.ring.right - got.ring.left;
    const mid = [(got.ring.left + got.ring.right) / 2, (got.ring.top + got.ring.bottom) / 2];
    const byRule = 2 * Math.max(got.place.r * 1.4, 0.7 * got.rem);
    console.log(`${want.key}, ${size}, ${got.real && got.real !== 'plain' ? `look=${got.real}` : 'stand-ins'}: the selected ornament is ${got.ornament.design}, ${got.ornament.finish}, ${got.ornament.colour}, ${got.ornament.size}`);
    console.log(`  the ring ${r1(wide)} px wide, its middle at ${r1(mid[0])}, ${r1(mid[1])}; approved ${want.width} px at ${want.at[0]}, ${want.at[1]}; ours is ${r1(Math.abs(wide - want.width))} px ${wide < want.width ? 'narrower' : 'wider'}, ${(wide / want.width).toFixed(2)} of the approved`);
    console.log(`  the ball's radius on the screen as the scene gives it: ${got.place.r.toFixed(2)} px (${(2 * got.place.r).toFixed(1)} px across); the rule, the larger of 1.4 radii and 0.7 rem (${got.rem} px), gives ${r1(byRule)} px: ${Math.abs(byRule - wide) <= 0.5 ? 'the ring drawn agrees' : 'the ring drawn does NOT agree'}${got.place.r * 1.4 < 0.7 * got.rem ? '; the ring stands at its floor of 0.7 rem' : ''}`);
    console.log(`  the tag "${got.tagWords}" ${got.tag ? `${r1(got.tag.right - got.tag.left)} by ${r1(got.tag.bottom - got.tag.top)} at ${r1(got.tag.left)}, ${r1(got.tag.top)}` : 'not drawn'}`);
    console.log(`  the hint ${got.hint ? `"${got.hintWords}" from ${r1(got.hint.left)} to ${r1(got.hint.right)}, its middle at ${r1((got.hint.left + got.hint.right) / 2)}${want.hint ? `, the approved one's middle ${want.hint} as the list of differences holds it` : ''}` : `is not drawn (layout ${got.layout})`}; the tree's box ${say(got.tree)}, its middle at ${got.tree ? r1((got.tree.left + got.tree.right) / 2) : 'none'}`);
    console.log(cap.errors.length ? `the page raised ${cap.errors.length} errors: ${cap.errors.slice(0, 2).join(' | ')}` : 'the page raised no error');
    // The picture comes last and may fail without the reading being lost: a frame of the real units takes seconds here.
    await page.screenshot({ type: 'jpeg', quality: 85, animations: 'disabled', caret: 'hide', timeout: 150000 }).then((b) => writeFile(`${OUT}/${tag}-ring.jpg`, b), (e) => console.log(`  no picture kept: ${String(e).split('\n')[0]}`));
    console.log(`uiframing ring: read at ${size}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    await cap.close();
    process.exit(0);
  }
  await take('first view', true);
  const steps = await page.evaluate(() => [...document.querySelectorAll('#rail button[data-a="step"]')].map((b) => b.dataset.v));
  for (const step of photoOnly ? [] : brief ? steps.slice(0, 1) : steps) {
    await page.evaluate((v) => [...document.querySelectorAll('#rail button[data-a="step"]')].find((b) => b.dataset.v === v).click(), step);
    await take(`${step}, sheet up`, true);
    await page.evaluate(() => document.getElementById('grab').click());
    await take(`${step}, sheet down`, step === steps[0]);
    await page.evaluate(() => document.getElementById('grab').click());
  }
  await settled(page);
  // The tree at each height the Tree step offers: the one the page opens with last, so it is left as it opened.
  await page.evaluate(() => [...document.querySelectorAll('#rail button[data-a="step"]')].find((b) => /^tree$/i.test(b.dataset.v ?? '')).click());
  await page.waitForFunction(() => !!document.querySelector('#content [data-a="heightFt"]'), null, { timeout: 60000 });
  const heights = await page.evaluate(() => [...document.querySelectorAll('#content [data-a="heightFt"]')].sort((x, y) => Number(x.classList.contains('on')) - Number(y.classList.contains('on'))).map((b) => b.dataset.v));
  for (const h of brief || photoOnly ? [] : heights) {
    await page.evaluate((v) => document.querySelector(`#content [data-a="heightFt"][data-v="${v}"]`).click(), h);
    await take(`Tree at ${h} ft, sheet up`, true);
  }
  // Photo mode: as it opens (on a sheet layout in Tall, as UI-P11 shows; src/ui/photo.ts, frameOnOpen), then in each
  // of its frames.
  await page.evaluate(() => document.querySelector('#hud-tr [data-a="photo"]').click());
  await page.waitForFunction(() => document.getElementById('app').dataset.state === 'photo', null, { timeout: 60000 });
  const asOpened = await take('photo mode as it opens', true);
  opensIn = asOpened?.frame ?? '';
  const frames = await page.evaluate(() => [...document.querySelectorAll('#frames [data-a="frame"]')].map((b) => b.dataset.v));
  for (const f of brief ? frames.slice(-1) : frames) {
    await page.evaluate((v) => document.querySelector(`#frames [data-a="frame"][data-v="${v}"]`).click(), f);
    await take(`photo mode, ${f}`, true);
  }
  // The ring round the pill that takes the focus as photo mode opens (DECORATE, #btn-back). It is the keys' ring:
  // a visitor who opens photo mode by a pointer or a finger must not see it, one who opens it by the keys must.
  // The walk above pressed by script with nothing done on the page before, and the browser rings that as it rings keys.
  if (photoOnly) {
    const ring = (p) => p.evaluate(() => { const a = document.activeElement; const c = a ? getComputedStyle(a) : null; return { on: a?.id ?? '', ring: a?.matches(':focus-visible') === true, line: c ? `${c.outlineStyle} ${c.outlineWidth}` : '' }; });
    const inPhoto = (p, yes) => p.waitForFunction((y) => (document.getElementById('app').dataset.state === 'photo') === y, yes, { timeout: 60000 });
    const say = (r) => `the focus on #${r.on}, ${r.ring ? `ringed (${r.line})` : 'no ring'}`;
    await page.locator('#btn-back').click();
    await inPhoto(page, false);
    await page.locator('#hud-tr [data-a="photo"]').click();
    await inPhoto(page, true);
    rings.pointer = await ring(page);
    console.log(`photo mode opened by a pointer: ${say(rings.pointer)}`);
    await page.keyboard.press('Enter');
    await inPhoto(page, false);
    await page.keyboard.press('Enter');
    await inPhoto(page, true);
    rings.keys = await ring(page);
    console.log(`photo mode opened by the keys: ${say(rings.keys)}`);
    const touch = await page.context().browser().newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    try {
      const finger = await touch.newPage();
      await finger.goto(page.url(), { waitUntil: 'load', timeout: 180000 });
      await opened(finger);
      await finger.locator('#hud-tr [data-a="photo"]').tap();
      await inPhoto(finger, true);
      rings.finger = await ring(finger);
      console.log(`photo mode opened by a finger: ${say(rings.finger)}`);
    } finally {
      await touch.close();
    }
  }
  console.log(cap.errors.length ? `the page raised ${cap.errors.length} errors: ${cap.errors.slice(0, 2).join(' | ')}` : 'the page raised no error');
} catch (err) {
  missed += 1;
  console.log(`the walk did not run to its end: ${String(err).split('\n')[0]}`);
} finally {
  await cap.close();
}
await writeFile(`${OUT}/${tag}.json`, JSON.stringify({ size, window: [width, height], scene: 'blockout', look, rows }, null, 2));
// The one thing judged here: both sizes of this tool are sheet layouts, where photo mode opens in Tall.
const opensRight = opensIn === 'Tall';
// With --photo the ring is judged too: on DECORATE by the keys only.
const held = (r) => r?.on === 'btn-back';
const ringRight = !photoOnly || (held(rings.pointer) && !rings.pointer.ring && held(rings.finger) && !rings.finger.ring && held(rings.keys) && rings.keys.ring);
const ringWords = photoOnly ? `, the ring round DECORATE by a pointer ${rings.pointer ? (rings.pointer.ring ? 'yes' : 'no') : 'not read'}, by a finger ${rings.finger ? (rings.finger.ring ? 'yes' : 'no') : 'not read'}, by the keys ${rings.keys ? (rings.keys.ring ? 'yes' : 'no') : 'not read'} (${ringRight ? 'ok' : 'NOT ok'}: the keys alone are asked)` : '';
console.log(`uiframing: ${rows.length} readings taken, ${missed} missed, photo mode opens in ${opensIn || 'no frame read'} (${opensRight ? 'ok' : 'NOT ok'}: Tall is asked on a sheet layout)${ringWords}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(missed || !opensRight || !ringRight ? 1 : 0);
