#!/usr/bin/env node
// The pictures of the real ornaments on the tiles and the finish swatches of the Ornaments step (src/ui/tiles.ts,
// src/ui/tiles-list.ts, public/assets/tiles/).
//   node tools/ui-tiles.mjs --list      no browser: the list compiled into the page beside the folder's files. Every
//                                       row's file is there with the hash, the size and the side the row says, and
//                                       no file lies there unlisted. An empty list beside no folder holds.
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-tiles.mjs --slot
//                                       one sitting, after npm run build. First the slot's own code and style on a
//                                       bare page, with pictures made for the check and sent by the check (none is
//                                       written to disk): the drawn shape is seen until the file stands whole, a
//                                       failed or a broken file leaves the drawn shape, a picture that stood is shown
//                                       at once when the markup is written again, and one out of view is not asked
//                                       for. Then the built page at desktop and phone size: before the Ornaments step
//                                       and in it, no picture stands and no file of the folder is asked for while
//                                       the list is empty. Told beside: the hash of the step's markup on the page.
//                                       And at the five sizes: the box a look's tile gives its picture, the part of
//                                       a 7 to 8 file that box shows, and whether the tree's reach in the file stays
//                                       inside it. --reach top,foot,left,right names another reach, in the pixels
//                                       of a 560 by 640 file.
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-tiles.mjs --looks [ids] [--sizes 480x640,360x480] [--shape 3x4] [--tier preview]
//                                       one sitting, after npm run build: takes the pictures of the looks for the
//                                       tiles of the Themes step. Each is the page's own photo of the look (the
//                                       picture Save image saves, __CTB.photo: the whole tree framed by photo mode's
//                                       rule, no interface over it), a still at time 0 seen from the desktop's eye,
//                                       taken upright 1440 px tall in the shape named (3 to 4 unless --shape says
//                                       another, as 7x8) and scaled down to each size asked, of that shape,
//                                       WebP at quality 90. A look whose units are real (REAL_LOOKS) is taken with
//                                       look=all; every other is taken on stand-ins, only to prove the line, and is
//                                       written apart and named so. Written to out/work/ui/tiles/ alone: this line
//                                       puts no file into public/assets/tiles and no row into the list.
// The part that takes the ornaments' pictures is not here yet: it waits for the door of the ornaments' unit (row 99).
// Exit 0: every line holds. 1: one or more do not. 2: no part named.
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { checkList } from './ui-tiles-lib.mjs';
import { root, withModules } from './lib/load-ts.mjs';

const FOLDER = join(root, 'public', 'assets', 'tiles');
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail: String(detail) });
const done = (part) => {
  for (const r of results) console.log(`${r.ok ? 'ok    ' : 'NOT ok'} ${r.name}${r.detail ? `: ${r.detail}` : ''}`);
  const bad = results.filter((r) => !r.ok).length;
  console.log(`uitiles ${part}: ${results.length - bad} of ${results.length} lines hold`);
  process.exit(bad ? 1 : 0);
};

if (process.argv.includes('--list')) {
  const { rows, looks } = await withModules(async (load) => { const m = await load('/src/ui/tiles-list.ts'); return { rows: m.TILES, looks: m.LOOK_TILES }; });
  const got = checkList(rows, FOLDER, looks);
  for (const f of got.faults) console.log(`fault: ${f}`);
  console.log(`uitiles list: ${got.rows} rows (${looks.length} of them looks), ${got.files} files in public/assets/tiles, ${got.bytes} bytes, ${got.faults.length} faults`);
  process.exit(got.faults.length ? 1 : 0);
}

if (process.argv.includes('--looks')) {
  // The looks whose every chosen unit is real today, by the lead's word of Dec 13: one, Classic Red and Gold.
  const REAL_LOOKS = ['classic'];
  const config = JSON.parse(await readFile(join(root, 'config/showcase.json'), 'utf8'));
  const all = config.catalogue.themes.map((t) => t.id);
  const word = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
  const named = process.argv.slice(process.argv.indexOf('--looks') + 1).filter((w, i, list) => !w.startsWith('--') && !(i > 0 && list[i - 1].startsWith('--')));
  const ids = named.length ? named : all;
  const unknown = ids.filter((id) => !all.includes(id));
  if (unknown.length) { console.error(`ui-tiles: the catalogue holds no look named ${unknown.join(', ')}; it holds ${all.join(', ')}`); process.exit(2); }
  const sizes = word('--sizes', '480x640').split(',').map((w) => w.split('x').map(Number));
  if (sizes.some(([w, h]) => !(Number.isInteger(w) && Number.isInteger(h) && w >= 16 && h > w))) { console.error('ui-tiles: --sizes takes upright sizes in whole pixels, as 480x640,360x480'); process.exit(2); }
  const tier = word('--tier', 'preview');
  if (!config.tiers[tier]) { console.error(`ui-tiles: no tier named ${tier}`); process.exit(2); }
  // One size of taking whatever sizes are asked, so a file of one form is the same bytes from any run of the line.
  // The shape is 3 to 4 unless another is named (--shape 7x8); the taking is 1440 px tall in either.
  const shape = word('--shape', '3x4').split('x').map(Number);
  if (!(shape.length === 2 && Number.isInteger(shape[0]) && Number.isInteger(shape[1]) && shape[0] >= 1 && shape[1] > shape[0] && (1440 * shape[0]) % shape[1] === 0)) { console.error('ui-tiles: --shape takes an upright shape in whole numbers that divides 1440 px, as 3x4 or 7x8'); process.exit(2); }
  const taken = [(1440 * shape[0]) / shape[1], 1440];
  if (sizes.some(([w, h]) => w * taken[1] !== h * taken[0] || w > taken[0])) { console.error(`ui-tiles: --sizes takes sizes of the taking's own shape, ${shape[0]} to ${shape[1]}, no larger than ${taken[0]}x${taken[1]}`); process.exit(2); }
  const { lookName } = await import('./ui-tiles-lib.mjs');
  const { writeFile } = await import('node:fs/promises');
  const { openCapture } = await import('./lib/browser.mjs');
  const t0 = Date.now();
  const OUT = join(root, 'out/work/ui/tiles');
  let bad = 0;
  for (const real of [true, false]) {
    const group = ids.filter((id) => REAL_LOOKS.includes(id) === real);
    if (!group.length) continue;
    let cap = null;
    try {
      const t1 = Date.now();
      cap = await openCapture({ query: `scene=blockout${real ? '&look=all' : ''}`, viewport: { width: 1920, height: 1080 } });
      const page = cap.page;
      console.log(`${real ? 'the real units (look=all)' : 'stand-ins, to prove the line only'}: the page opened in ${((Date.now() - t1) / 1000).toFixed(1)} s`);
      for (const id of group) {
        const t2 = Date.now();
        const got = await page.evaluate(async ([look, size, sizes2, tier2]) => {
          const api = window.__CTB;
          api.setTheme(look);
          // The desktop's window, so the photo is seen from the eye a visitor at a desktop has.
          api.setWindow({ width: 1920, height: 1080 });
          const shot = await api.photo({ width: size[0], height: size[1] }, tier2, 0);
          const img = new Image();
          img.src = shot.png;
          await img.decode();
          const files = [];
          for (const [w, h] of sizes2) {
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const g = c.getContext('2d');
            g.imageSmoothingEnabled = true;
            g.imageSmoothingQuality = 'high';
            g.drawImage(img, 0, 0, w, h);
            files.push({ w, h, webp: c.toDataURL('image/webp', 0.9) });
          }
          const info = api.info();
          return { files, hash: shot.hash, ms: shot.ms, width: shot.width, height: shot.height, real: info.lookSwitch ?? null, standins: info.standins ?? null, view: info.view ?? null, window: info.window ?? null, ornaments: info.design?.ornaments?.length ?? null, treeDetail: info.treeDetail ?? null, level: info.level ?? null, mode: info.mode ?? null };
        }, [id, taken, sizes, tier]);
        // The state each picture is taken in, said whole: the size, the tier, the time, the lights switch, and the rest.
        const v = got.view ?? {};
        console.log(`${id}: taken at ${got.width} by ${got.height} px, tier ${tier} (${config.tiers[tier].samples} samples), time 0 s on the app's clock, the lights switch ${v.lightsOut ? 'ON (the room lamps out)' : 'off (the room lamps lit)'}; level ${got.level}, the page in ${got.mode} mode, seen from the eye of a window of ${got.window ? `${got.window.width} by ${got.window.height}` : 'no size'}, turn ${v.turn}, tilt ${v.tilt}, closer ${v.closer}`);
        console.log(`  the look set by the page's own setTheme is ${id}, ${got.ornaments} ornaments hang; real units on by the page's own word: ${got.real ? Object.entries(got.real).filter(([, on]) => on === true).map(([k]) => k).join(', ') || 'none' : 'not told'}; the scene names ${Array.isArray(got.standins) ? got.standins.length : 'no'} stand-in parts of its own; the tree's detail ${JSON.stringify(got.treeDetail)}`);
        console.log(`  drawn in ${Math.round(got.ms)} ms, the still's hash ${String(got.hash).slice(0, 16)}, in all ${((Date.now() - t2) / 1000).toFixed(1)} s`);
        for (const f of got.files) {
          if (!f.webp.startsWith('data:image/webp;base64,')) { bad += 1; console.log(`  NOT ok ${f.w} by ${f.h}: the browser gave no WebP`); continue; }
          const bytes = Buffer.from(f.webp.slice(f.webp.indexOf(',') + 1), 'base64');
          const folder = join(OUT, `looks-${f.w}x${f.h}${real ? '' : '-stand-ins'}`);
          await mkdir(folder, { recursive: true });
          const name = lookName(id, bytes);
          await writeFile(join(folder, name), bytes);
          console.log(`  ${f.w} by ${f.h}: ${bytes.length} bytes, out/work/ui/tiles/looks-${f.w}x${f.h}${real ? '' : '-stand-ins'}/${name}`);
        }
      }
      if (cap.errors.length) { bad += 1; console.log(`NOT ok the page raised ${cap.errors.length} errors: ${cap.errors.slice(0, 2).join(' | ')}`); }
    } catch (err) {
      bad += 1;
      console.log(`NOT ok the taking ran to its end: ${String(err).split('\n')[0]}`);
    } finally {
      await cap?.close();
    }
  }
  console.log(`uitiles looks: ${ids.length} looks asked, ${bad} faults, ${((Date.now() - t0) / 1000).toFixed(0)} s; nothing written outside out/work/ui/tiles`);
  process.exit(bad ? 1 : 0);
}

if (!process.argv.includes('--slot')) {
  console.error('ui-tiles: name a part: --list, --slot or --looks');
  process.exit(2);
}

const t0 = Date.now();
await mkdir(join(root, 'out/work/ui/tiles'), { recursive: true });
const { chromium } = await import('playwright');
const { openCapture } = await import('./lib/browser.mjs');
const { transformWithOxc } = await import('vite');

// Part one: the slot's own code and style on a bare page. The page is made of the real style sheet and the real
// module, changed only from TypeScript to what a browser reads.
{
  const code = (await transformWithOxc(await readFile(join(root, 'src/ui/tiles.ts'), 'utf8'), 'tiles.ts')).code;
  const css = await readFile(join(root, 'src/ui/ui.css'), 'utf8');
  const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    page.on('pageerror', (e) => errors.push(String(e)));
    const asked = [];
    let picture = null;
    let hold = 0;
    await page.route('http://tiles.check/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><html><head><style>${css}</style></head><body><div id="app"><div id="content"></div></div><script type="module">import * as T from './tiles.js'; window.T = T; window.W = T.watchPictures(document.getElementById('content'));</script></body></html>` });
      if (path === '/tiles.js') return route.fulfill({ contentType: 'text/javascript', body: code });
      if (!path.startsWith('/assets/tiles/')) return route.fulfill({ status: 404, body: '' });
      asked.push(path.slice('/assets/tiles/'.length));
      if (path.includes('missing')) return route.fulfill({ status: 404, body: 'not found' });
      if (path.includes('broken')) return route.fulfill({ contentType: 'image/webp', body: Buffer.from('this is no picture') });
      if (hold) await new Promise((ok) => setTimeout(ok, hold));
      // Sent as a host that forbids keeping: the page must not need the browser's cache to show a picture again.
      return route.fulfill({ contentType: 'image/webp', headers: { 'cache-control': 'no-store' }, body: picture });
    });
    await page.goto('http://tiles.check/', { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.T && !!window.W, null, { timeout: 20000 });
    // The check's own picture: a WebP with a clear ground, made by this browser. Never written to disk.
    picture = Buffer.from(await page.evaluate(async () => {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#C9A24B';
      g.beginPath(); g.arc(128, 140, 90, 0, 7); g.fill();
      const blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.9));
      return [...new Uint8Array(await blob.arrayBuffer())];
    }));
    const rows = ['whole', 'missing', 'broken', 'far'].map((n) => ({ design: n, finish: '', colour: '', drawn: '', file: `${n}.0a1b2c3d.webp`, px: 256, bytes: 1 }));
    // The markup as the step writes it: the picture first, the drawn shape after it, inside a tile; one swatch too.
    const write = () => page.evaluate((list) => {
      const shape = '<svg viewBox="0 0 40 40"><circle cx="20" cy="23" r="11" fill="#B3121E"/></svg>';
      const tile = (n) => `<button class="tile" type="button" data-v="${n}"><span class="ph">${window.T.tilePicture(list, { design: n, finish: 'Mirror', colour: 'Gold' })}${shape}</span><span class="nm">${n}</span></button>`;
      const swatch = `<div class="fin"><button type="button" data-v="swatch">${window.T.tilePicture(list, { design: 'whole', finish: 'Mirror', colour: 'Gold' }).replace('whole.', 'whole-swatch.')}${shape}</button></div>`;
      document.getElementById('content').innerHTML = `<div class="tiles" style="--cols:3">${tile('whole')}${tile('missing')}${tile('broken')}${tile('none')}</div>${swatch}<div style="height:9000px"></div><div class="tiles" style="--cols:3">${tile('far')}</div>`;
      window.W.drawn();
      // Read in the same task as the writing, before the browser has drawn anything.
      const at = (n) => { const b = document.querySelector(`[data-v="${n}"]`); const img = b.querySelector('img.pic'); const svg = b.querySelector('svg'); return { img: !!img, in: !!img?.classList.contains('in'), seen: img ? getComputedStyle(img).opacity : '', shape: getComputedStyle(svg).visibility }; };
      return { whole: at('whole'), missing: at('missing'), broken: at('broken'), none: at('none'), far: at('far'), swatch: at('swatch') };
    }, rows);
    const read = () => page.evaluate(() => {
      const two = (v) => Math.round(v * 100) / 100;
      const at = (n) => {
        const b = document.querySelector(`[data-v="${n}"]`);
        const img = b.querySelector('img.pic');
        const svg = b.querySelector('svg');
        const over = b.querySelector('.ph') ?? b;
        const q = img?.getBoundingClientRect();
        const p = over.getBoundingClientRect();
        return { img: !!img, in: !!img?.classList.contains('in'), seen: img ? getComputedStyle(img).opacity : '', shape: getComputedStyle(svg).visibility, natural: img?.naturalWidth ?? 0, fits: !!q && Math.abs(q.left - p.left) <= 0.5 && Math.abs(q.top - p.top) <= 0.5 && Math.abs(q.width - p.width) <= 0.5 && Math.abs(q.height - p.height) <= 0.5, box: q ? `${two(q.width)} by ${two(q.height)}` : 'none', under: `${two(p.width)} by ${two(p.height)}` };
      };
      return { whole: at('whole'), missing: at('missing'), broken: at('broken'), none: at('none'), far: at('far'), swatch: at('swatch') };
    });
    const count = (name) => asked.filter((a) => a.startsWith(`${name}.`)).length;

    hold = 1200;
    check('the bare page: no file is asked for before the markup is written', asked.length === 0, `${asked.length} asked`);
    const first = await write();
    await page.waitForTimeout(500);
    const waiting = await read();
    check('while the file is on its way the picture is in the markup and not seen, and the drawn shape is seen',
      waiting.whole.img && !waiting.whole.in && waiting.whole.seen === '0' && waiting.whole.shape === 'visible' && !first.whole.in,
      `0.5 s after the writing, the file held back 1.2 s: picture ${waiting.whole.img ? 'there' : 'not there'}, opacity ${waiting.whole.seen}, the shape ${waiting.whole.shape}`);
    await page.waitForFunction(() => document.querySelector('[data-v="whole"] img.pic')?.classList.contains('in'), null, { timeout: 15000 }).catch(() => {});
    await page.waitForFunction(() => document.querySelector('[data-v="swatch"] img.pic')?.classList.contains('in'), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(300);
    const stood = await read();
    check('once the file stands whole the picture is seen and the drawn shape under it is hidden',
      stood.whole.in && stood.whole.seen === '1' && stood.whole.shape === 'hidden' && stood.whole.natural === 256,
      `opacity ${stood.whole.seen}, the shape ${stood.whole.shape}, the file ${stood.whole.natural} px`);
    check('the picture lies over the tile\'s picture box to half a pixel, and over the round swatch',
      stood.whole.fits && stood.swatch.fits && stood.swatch.in && stood.swatch.shape === 'hidden',
      `tile ${stood.whole.box} over ${stood.whole.under}; swatch ${stood.swatch.box} over ${stood.swatch.under}`);
    check('a file that is not there leaves the drawn shape: the picture is taken out', !stood.missing.img && stood.missing.shape === 'visible' && count('missing') === 1, `picture ${stood.missing.img ? 'there' : 'out'}, the shape ${stood.missing.shape}, asked ${count('missing')} time`);
    check('a file that is no picture leaves the drawn shape: the picture is taken out', !stood.broken.img && stood.broken.shape === 'visible' && count('broken') === 1, `picture ${stood.broken.img ? 'there' : 'out'}, the shape ${stood.broken.shape}, asked ${count('broken')} time`);
    check('a tile the list names no picture for carries none', !stood.none.img && stood.none.shape === 'visible', `picture ${stood.none.img ? 'there' : 'none'}, the shape ${stood.none.shape}`);
    check('a picture far out of view is not asked for', count('far') === 0 && stood.far.img && !stood.far.in && stood.far.shape === 'visible', `9000 px under the window: asked ${count('far')} times, the shape ${stood.far.shape}`);
    // The step's markup is written again at every change. Ten times: each time the picture that stood is shown in
    // the very task of the writing, and the files that failed are not asked for again.
    hold = 0;
    const again = [];
    for (let i = 0; i < 10; i += 1) { again.push(await write()); await page.waitForTimeout(120); }
    check('written again ten times, the picture that stood is shown at once each time, with no frame of the drawn shape between and no second fetch, on a host that forbids keeping',
      again.every((r) => r.whole.in && r.whole.seen === '1' && r.whole.shape === 'hidden' && r.swatch.in && r.swatch.shape === 'hidden') && count('whole') === 1 && count('whole-swatch') === 1,
      `${again.filter((r) => r.whole.in && r.whole.shape === 'hidden').length} of ${again.length} at once; the tile's file asked for ${count('whole')} time, the swatch's ${count('whole-swatch')} time`);
    check('written again ten times, the files that failed are not asked for again and their tiles keep the drawn shape',
      count('missing') === 1 && count('broken') === 1 && again.every((r) => !r.missing.img && !r.broken.img && r.missing.shape === 'visible' && r.broken.shape === 'visible'),
      `missing asked ${count('missing')} time, broken ${count('broken')} time`);
    await page.evaluate(() => document.querySelector('[data-v="far"]').scrollIntoView());
    await page.waitForFunction(() => document.querySelector('[data-v="far"] img.pic')?.classList.contains('in'), null, { timeout: 15000 }).catch(() => {});
    const near = await read();
    check('brought into view, it is asked for once and shown', count('far') === 1 && near.far.in && near.far.shape === 'hidden', `asked ${count('far')} time, opacity ${near.far.seen}`);
    await page.screenshot({ path: join(root, 'out/work/ui/tiles/slot-bare-page.png') }).catch(() => {});
    check('the bare page raised no error', errors.length === 0, errors.slice(0, 2).join(' | '));
  } catch (err) {
    check('the bare page ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await browser.close();
  }
}

// The five sizes a look's tile is read at, the form of a look's file as the lead ruled it (7 to 8), and the tree's
// reach in such a file: rows 55 to 612, columns 145 to 425 of 560 by 640, MEASURED on the classic look taken at that
// form (look-classic.e91ae1c4.webp, Dec 13, 2026). Another look is read with --reach.
const FIVE = { desktop: [1920, 1080], laptop: [1440, 900], 'tablet-landscape': [1194, 834], 'tablet-portrait': [834, 1194], phone: [390, 844] };
const FORM = [560, 640];
const reachAt = process.argv.indexOf('--reach');
const REACH = reachAt > 0 ? String(process.argv[reachAt + 1]).split(',').map(Number) : [55, 612, 145, 425];

/**
 * The part of a file a box shows when the picture covers it from its middle (object-fit: cover, 50% 50%): the first
 * and the last column and row, in the file's pixels.
 */
function shownOf([bw, bh], [w, h]) {
  const scale = Math.max(bw / w, bh / h);
  const cols = bw / scale;
  const rows = bh / scale;
  return { c0: (w - cols) / 2, c1: (w + cols) / 2, r0: (h - rows) / 2, r1: (h + rows) / 2, scale };
}

// Part two: the built page with its own list.
{
  const { listed, looks } = await withModules(async (load) => { const m = await load('/src/ui/tiles-list.ts'); return { listed: m.TILES.length, looks: m.LOOK_TILES }; });
  for (const [size, [width, height]] of Object.entries(FIVE)) {
    // The whole walk is taken at the desktop and the phone; the three sizes between read the look's tile alone.
    const walk = size === 'desktop' || size === 'phone';
    let cap = null;
    try {
      cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
      const page = cap.page;
      await page.waitForFunction(() => !!window.__CTB && !document.querySelector('#app > #loader') && document.getElementById('app')?.dataset.state !== 'loading', null, { timeout: 120000 });
      // The look's tile at this size: its picture box, and what a file of the ruled form shows in it.
      if (looks.length) await page.waitForFunction((n) => document.querySelectorAll('#content [data-a="theme"] .ph > img.pic.in').length === n, looks.length, { timeout: 20000 }).catch(() => {});
      const tile = await page.evaluate(() => {
        const ph = document.querySelector('#content [data-a="theme"] .ph');
        if (!ph) return null;
        const r = ph.getBoundingClientRect();
        const img = ph.querySelector('img.pic.in');
        return { box: [r.width, r.height], natural: img ? [img.naturalWidth, img.naturalHeight] : null, fit: img ? getComputedStyle(img).objectFit : '', place: img ? getComputedStyle(img).objectPosition : '', layout: document.getElementById('app').dataset.layout };
      });
      if (!tile || !(tile.box[0] > 0 && tile.box[1] > 0)) check(`${size}: a look's tile gives its picture a box on the Themes step`, false, 'no box read');
      else {
        // The reach is told in the pixels of a 560 by 640 file; a file of another size of the same form is read to scale.
        const file = tile.natural ?? FORM;
        const k = file[1] / FORM[1];
        const [top, foot, left, right] = REACH.map((v) => v * k);
        const sh = shownOf(tile.box, file);
        const whole = REACH.every(Number.isFinite) && sh.r0 <= top && sh.r1 >= foot && sh.c0 <= left && sh.c1 >= right && (!tile.natural || (tile.fit === 'cover' && tile.place === '50% 50%'));
        check(
          `${size} (${tile.layout}): a look's tile shows the tree whole, by the reach of the tree in a 7 to 8 file`,
          whole,
          `the tile's picture box ${tile.box[0].toFixed(1)} by ${tile.box[1].toFixed(1)} px (${(tile.box[0] / tile.box[1]).toFixed(3)} wide to tall); of ${tile.natural ? "the file's" : 'a file of'} ${file[0]} by ${file[1]} it shows columns ${sh.c0.toFixed(0)} to ${sh.c1.toFixed(0)} and rows ${sh.r0.toFixed(0)} to ${sh.r1.toFixed(0)}; the tree reaches columns ${left.toFixed(0)} to ${right.toFixed(0)}, rows ${top.toFixed(0)} to ${foot.toFixed(0)}; one px of the screen is ${(1 / sh.scale).toFixed(2)} px of the file; ${tile.natural ? `${tile.fit}, ${tile.place}` : 'no picture is listed, so the box is read against the form'}`,
        );
      }
      if (!walk) {
        check(`${size}: the page raised no error`, cap.errors.length === 0, cap.errors.slice(0, 2).join(' | '));
        continue;
      }
      const asked = () => page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('assets/tiles')).length);
      const themes = () => page.evaluate(() => [...document.querySelectorAll('#content [data-a="theme"]')].map((t) => {
        const img = t.querySelector('.ph > img.pic');
        const drawn = t.querySelector('.ph > svg');
        const ph = t.querySelector('.ph').getBoundingClientRect();
        const box = img?.getBoundingClientRect();
        return { look: t.dataset.v, file: img ? img.getAttribute('src').split('/').pop() : '', in: !!img && img.classList.contains('in'), seen: img ? getComputedStyle(img).opacity : '', natural: img ? [img.naturalWidth, img.naturalHeight] : null, fills: !!box && Math.abs(box.width - ph.width) < 1 && Math.abs(box.height - ph.height) < 1, fit: img ? getComputedStyle(img).objectFit : '', shape: drawn ? getComputedStyle(drawn).visibility : 'none', ph: [ph.width, ph.height] };
      }));
      const before = { asked: await asked(), imgs: await page.evaluate(() => document.querySelectorAll('#app img.pic').length) };
      if (looks.length === 0) check(`${size}: at the first view no picture of a tile stands in the page and no file of the folder has been asked for`, before.asked === 0 && before.imgs === 0, `${before.imgs} pictures, ${before.asked} asked`);
      else {
        // The Themes step is the first view: each look the list names has its picture there, every other its drawn tree.
        await page.waitForFunction((n) => document.querySelectorAll('#content [data-a="theme"] .ph > img.pic.in').length === n, looks.length, { timeout: 20000 }).catch(() => {});
        const got = await themes();
        const want = (t) => looks.find((r) => r.look === t.look);
        const wrong = got.filter((t) => { const r = want(t); return r ? !(t.file === r.file && t.in && t.seen === '1' && t.natural[0] === r.width && t.natural[1] === r.height && t.fills && t.fit === 'cover' && t.shape === 'hidden') : !(t.file === '' && t.shape === 'visible'); });
        check(`${size}: on the Themes step each of the ${looks.length} looks the list names shows its picture whole, cut to the tile's shape, with the drawn tree under it hidden, and every other look its drawn tree`, got.length > 0 && wrong.length === 0, wrong.length ? JSON.stringify(wrong.slice(0, 2)) : `${got.length} tiles, the tile's picture box ${got[0].ph.map((v) => v.toFixed(1)).join(' by ')} CSS px`);
        check(`${size}: each look's file was asked for once`, (await asked()) === looks.length, `${await asked()} asked for ${looks.length} rows`);
        await page.screenshot({ path: join(root, `out/work/ui/tiles/slot-themes-${size}.png`), animations: 'disabled', timeout: 120000 }).catch((e) => console.log(`told: no picture of the Themes step kept at ${size}: ${String(e).split('\n')[0]}`));
      }
      await page.evaluate(() => [...document.querySelectorAll('#rail button[data-a="step"]')].find((b) => b.dataset.v === 'Ornaments').click());
      await page.waitForFunction(() => document.getElementById('app')?.dataset.state === 'ornaments', null, { timeout: 20000 });
      await page.waitForTimeout(800);
      const html = await page.evaluate(() => document.getElementById('content').innerHTML);
      const inStep = { asked: await asked(), imgs: await page.evaluate(() => document.querySelectorAll('#app img.pic').length), tiles: await page.evaluate(() => document.querySelectorAll('#content .fam .tile .ph > svg, #content .fam .tile .ph > .art').length), swatches: await page.evaluate(() => document.querySelectorAll('#content .fin button > svg, #content .fin button > .art').length) };
      if (listed === 0) check(`${size}: in the Ornaments step, with the list empty, every tile and swatch is its drawn shape, no picture stands and no file is asked for`, inStep.asked === looks.length && inStep.imgs === 0 && inStep.tiles === 40 && inStep.swatches === 8, `${inStep.tiles} drawn tiles, ${inStep.swatches} drawn swatches, ${inStep.imgs} pictures, ${inStep.asked} asked`);
      else check(`${size}: in the Ornaments step every tile and swatch keeps its drawn shape under its picture`, inStep.tiles === 40 && inStep.swatches === 8, `${inStep.tiles} drawn tiles, ${inStep.swatches} drawn swatches, ${inStep.imgs} pictures, ${inStep.asked} files asked for`);
      if (looks.length) {
        const there = await asked();
        check(`${size}: in the Ornaments step no picture of a look stands`, (await page.evaluate(() => document.querySelectorAll('#app img.pic[src*="/look-"]').length)) === 0, `${inStep.imgs} pictures in the page`);
        await page.evaluate(() => [...document.querySelectorAll('#rail button[data-a="step"]')].find((b) => b.dataset.v === 'Themes').click());
        await page.waitForFunction(() => document.getElementById('app')?.dataset.state === 'themes', null, { timeout: 20000 });
        // Back on the Themes step the picture that stood is put back in the same task: read at once, no wait.
        const back = await themes();
        const shown = back.filter((t) => t.in && t.seen === '1').length;
        check(`${size}: back on the Themes step every picture stands at once and no file is asked for a second time`, shown === looks.length && (await asked()) === there, `${shown} of ${looks.length} shown, ${await asked()} asked in all`);
      }
      console.log(`told: ${size}, the Ornaments step's markup on the page: ${Buffer.byteLength(html)} bytes, sha256 ${createHash('sha256').update(html).digest('hex')}`);
      check(`${size}: the page raised no error`, cap.errors.length === 0, cap.errors.slice(0, 2).join(' | '));
    } catch (err) {
      check(`${size}: the check ran to its end`, false, String(err).split('\n')[0]);
    } finally {
      await cap?.close();
    }
  }
}
console.log(`the sitting took ${((Date.now() - t0) / 1000).toFixed(0)} s`);
done('slot');
