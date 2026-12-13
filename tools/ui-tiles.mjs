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
// The part that takes the pictures is not here yet: it waits for the door of the ornaments' unit (row 99).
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

if (!process.argv.includes('--slot')) {
  console.error('ui-tiles: name a part: --list or --slot');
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

// Part two: the built page with its own list.
{
  const listed = await withModules(async (load) => (await load('/src/ui/tiles-list.ts')).TILES.length);
  for (const [size, [width, height]] of Object.entries({ desktop: [1920, 1080], phone: [390, 844] })) {
    let cap = null;
    try {
      cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
      const page = cap.page;
      await page.waitForFunction(() => !!window.__CTB && !document.querySelector('#app > #loader') && document.getElementById('app')?.dataset.state !== 'loading', null, { timeout: 120000 });
      const asked = () => page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('assets/tiles')).length);
      const before = { asked: await asked(), imgs: await page.evaluate(() => document.querySelectorAll('#app img.pic').length) };
      check(`${size}: at the first view no picture of a tile stands in the page and no file of the folder has been asked for`, before.asked === 0 && before.imgs === 0, `${before.imgs} pictures, ${before.asked} asked`);
      await page.evaluate(() => [...document.querySelectorAll('#rail button[data-a="step"]')].find((b) => b.dataset.v === 'Ornaments').click());
      await page.waitForFunction(() => document.getElementById('app')?.dataset.state === 'ornaments', null, { timeout: 20000 });
      await page.waitForTimeout(800);
      const html = await page.evaluate(() => document.getElementById('content').innerHTML);
      const inStep = { asked: await asked(), imgs: await page.evaluate(() => document.querySelectorAll('#app img.pic').length), tiles: await page.evaluate(() => document.querySelectorAll('#content .fam .tile .ph > svg, #content .fam .tile .ph > .art').length), swatches: await page.evaluate(() => document.querySelectorAll('#content .fin button > svg, #content .fin button > .art').length) };
      if (listed === 0) check(`${size}: in the Ornaments step, with the list empty, every tile and swatch is its drawn shape, no picture stands and no file is asked for`, inStep.asked === 0 && inStep.imgs === 0 && inStep.tiles === 40 && inStep.swatches === 8, `${inStep.tiles} drawn tiles, ${inStep.swatches} drawn swatches, ${inStep.imgs} pictures, ${inStep.asked} asked`);
      else check(`${size}: in the Ornaments step every tile and swatch keeps its drawn shape under its picture`, inStep.tiles === 40 && inStep.swatches === 8, `${inStep.tiles} drawn tiles, ${inStep.swatches} drawn swatches, ${inStep.imgs} pictures, ${inStep.asked} files asked for`);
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
