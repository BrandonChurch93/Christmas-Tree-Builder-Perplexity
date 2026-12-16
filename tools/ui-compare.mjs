#!/usr/bin/env node
// The built interface beside the approved pictures of the laptop, the phone and the desktop (references/approved/
// UI-N1, UI-N2, UI-P1 to UI-P11, UI-D1 to UI-D12). For each: our page at the same window size in the same state is pictured, and its boxes, type
// sizes and colours are measured beside the same boxes of the reference mock (references/drafts/mock/, the page the
// approved pictures show) opened at the same window size in the same state. The mock's scene pictures and icons are
// not in the repo: a plain picture and empty icons of the same size stand in, so only boxes, type and colours are read.
// Run after npm run build, one browser job at a time:
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-compare.mjs [UI-P1 ...]
// Pictures and compare.json go to out/work/ui/compare/, which is not kept in the repo.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { openCapture as openPage, root } from './lib/browser.mjs';
import { openWhole } from './ui-review-lib.mjs';

// The live pages of this tool are asked for the whole catalogue (list=whole, read in a review build alone) and must
// hold it: a page that holds the release list stops the tool at once with a line that says so (./ui-review-lib.mjs).
const openCapture = openWhole(openPage);
import { withModules } from './lib/load-ts.mjs';

const LAPTOP = [1440, 900];
const PHONE = [390, 844];
const DESKTOP = [1920, 1080];
const TABLET_WIDE = [1194, 834];
const TABLET_TALL = [834, 1194];
const text = (page, label) => page.locator('#content button, #content label', { hasText: label }).first();
// What each approved picture shows: the window, the mock's state, and the presses that bring our page to the same.
const CLASSIC = 'Classic Red and Gold';
// The approved Blue Hour Cabin pictures show the Scandinavian look (a noble fir with candles), so that look is worn there.
// `theme` is the look the approved picture wears, pressed first so no choice of the picture before stays on;
// `press` are the choices the picture shows as chosen; `select` selects an ornament first, so the presses dress it.
// `counts` are the ornaments and lights on the tree the approved picture shows where they are not the look's own (the
// bare tree on the Tree step, lights alone on the Lights step): our page is opened again on the look's design with
// that many of each, as a visit opens on its saved design, so the count at the foot reads as the approved one does.
// The classic look's own amount is 800 since row 161 (600 before, by decision (100)); the approved pictures of the
// Lights step show 400, so the five of them keep 400 here. The other pictures of the classic look are compared on the
// look's own design: there our page says 800 where the approved picture says 400 (the counts at the foot and the words
// under a photo).
const PICTURES = [
  { key: 'UI-N1', size: LAPTOP, mock: 's=ornaments', theme: CLASSIC, step: 'Ornaments', press: ['Ribbed', 'Medium'], marks: ['Mirror', 'Gold'], select: true, near: [924, 340] },
  { key: 'UI-N2', size: LAPTOP, mock: 's=lights', theme: CLASSIC, step: 'Lights', press: ['Micro', 'Warm White', 'Steady'], counts: [0, 400] },
  { key: 'UI-P1', size: PHONE, mock: 's=themes', theme: 'Winter White', step: 'Themes', press: [] },
  { key: 'UI-P2', size: PHONE, mock: 's=tree', theme: CLASSIC, step: 'Tree', press: ['Fraser Fir'], counts: [0, 0] },
  { key: 'UI-P3', size: PHONE, mock: 's=lights', theme: CLASSIC, step: 'Lights', press: ['Micro', 'Warm White', 'Steady'], counts: [0, 400] },
  { key: 'UI-P4', size: PHONE, mock: 's=lights&v=retro', theme: 'Retro Rainbow', step: 'Lights', press: ['Classic C9', 'Multicolor', 'Twinkle'] },
  { key: 'UI-P5', size: PHONE, mock: 's=ornaments', theme: CLASSIC, step: 'Ornaments', press: ['Ribbed'], marks: ['Mirror', 'Gold'], select: true, near: [173, 177] },
  { key: 'UI-P6', size: PHONE, mock: 's=garland', theme: CLASSIC, step: 'Garland', press: ['Crystal Beads', 'Swag'] },
  { key: 'UI-P7', size: PHONE, mock: 's=topper', theme: CLASSIC, step: 'Topper', press: ['Gold Star', 'Medium'] },
  { key: 'UI-P8', size: PHONE, mock: 's=base', theme: CLASSIC, step: 'Base', press: ['Wood Crate'] },
  { key: 'UI-P9', size: PHONE, mock: 's=room', theme: 'Scandinavian', step: 'Room', press: ['Blue Hour Cabin'] },
  { key: 'UI-P10', size: PHONE, mock: 's=room&v=studio', theme: '1950s Vintage', step: 'Room', press: ['Dark Studio'] },
  { key: 'UI-P11', size: PHONE, mock: 's=photo', theme: CLASSIC, step: 'Photo', press: [] },
  { key: 'UI-D1', size: DESKTOP, mock: 's=themes', theme: 'Winter White', step: 'Themes', press: [] },
  { key: 'UI-D2', size: DESKTOP, mock: 's=tree', theme: CLASSIC, step: 'Tree', press: ['Fraser Fir'], counts: [0, 0] },
  { key: 'UI-D3', size: DESKTOP, mock: 's=lights', theme: CLASSIC, step: 'Lights', press: ['Micro', 'Warm White', 'Steady'], counts: [0, 400] },
  { key: 'UI-D4', size: DESKTOP, mock: 's=lights&v=retro', theme: 'Retro Rainbow', step: 'Lights', press: ['Classic C9', 'Multicolor', 'Twinkle'] },
  { key: 'UI-D5', size: DESKTOP, mock: 's=ornaments', theme: CLASSIC, step: 'Ornaments', press: ['Ribbed', 'Medium'], marks: ['Mirror', 'Gold'], select: true, near: [1287, 408] },
  { key: 'UI-D6', size: DESKTOP, mock: 's=garland', theme: CLASSIC, step: 'Garland', press: ['Crystal Beads', 'Swag'] },
  { key: 'UI-D7', size: DESKTOP, mock: 's=topper', theme: CLASSIC, step: 'Topper', press: ['Gold Star', 'Medium'] },
  { key: 'UI-D8', size: DESKTOP, mock: 's=base', theme: CLASSIC, step: 'Base', press: ['Wood Crate'] },
  { key: 'UI-D9', size: DESKTOP, mock: 's=room', theme: 'Scandinavian', step: 'Room', press: ['Blue Hour Cabin'] },
  { key: 'UI-D10', size: DESKTOP, mock: 's=room&v=studio', theme: '1950s Vintage', step: 'Room', press: ['Dark Studio'] },
  { key: 'UI-D11', size: DESKTOP, mock: 's=room&v=living', theme: CLASSIC, step: 'Room', press: ['Fireside Living Room'] },
  { key: 'UI-D12', size: DESKTOP, mock: 's=photo', theme: CLASSIC, step: 'Photo', frame: 'Wide', press: [] },
  { key: 'UI-TL1', size: TABLET_WIDE, mock: 's=themes', theme: 'Winter White', step: 'Themes', press: [] },
  { key: 'UI-TL2', size: TABLET_WIDE, mock: 's=tree', theme: CLASSIC, step: 'Tree', press: ['Fraser Fir'], counts: [0, 0] },
  { key: 'UI-TL3', size: TABLET_WIDE, mock: 's=lights', theme: CLASSIC, step: 'Lights', press: ['Micro', 'Warm White', 'Steady'], counts: [0, 400] },
  { key: 'UI-TL4', size: TABLET_WIDE, mock: 's=ornaments', theme: CLASSIC, step: 'Ornaments', press: ['Ribbed', 'Medium'], marks: ['Mirror', 'Gold'], select: true, near: [786, 315] },
  { key: 'UI-TL5', size: TABLET_WIDE, mock: 's=room', theme: 'Scandinavian', step: 'Room', press: ['Blue Hour Cabin'] },
  { key: 'UI-TL6', size: TABLET_WIDE, mock: 's=photo', theme: CLASSIC, step: 'Photo', frame: 'Wide', press: [] },
  { key: 'UI-TP1', size: TABLET_TALL, mock: 's=themes', theme: 'Winter White', step: 'Themes', press: [] },
  { key: 'UI-TP2', size: TABLET_TALL, mock: 's=tree', theme: CLASSIC, step: 'Tree', press: ['Fraser Fir'], counts: [0, 0] },
  { key: 'UI-TP3', size: TABLET_TALL, mock: 's=lights', theme: CLASSIC, step: 'Lights', press: ['Micro', 'Warm White', 'Steady'], counts: [0, 400] },
  { key: 'UI-TP4', size: TABLET_TALL, mock: 's=ornaments', theme: CLASSIC, step: 'Ornaments', press: ['Ribbed', 'Medium'], marks: ['Mirror', 'Gold'], select: true, near: [381, 280] },
  { key: 'UI-TP5', size: TABLET_TALL, mock: 's=base', theme: CLASSIC, step: 'Base', press: ['Wood Crate'] },
  { key: 'UI-TP6', size: TABLET_TALL, mock: 's=room', theme: 'Scandinavian', step: 'Room', press: ['Blue Hour Cabin'] },
  { key: 'UI-TP7', size: TABLET_TALL, mock: 's=photo', theme: CLASSIC, step: 'Photo', press: [] },
  // The preloader (PL-A1 to PL-A5): our page held at the share the approved picture shows (?loader=, 78 and for the
  // ready one 100), beside the mock's preloader at the same share. Only the preloader itself is measured. The approved
  // set has no picture of the laptop: PL-laptop is the mock at the laptop's window, named so.
  { key: 'PL-A1', size: DESKTOP, mock: 's=loading&p=78', loader: 78 },
  { key: 'PL-A2', size: DESKTOP, mock: 's=loading&p=100', loader: 100 },
  { key: 'PL-A3', size: TABLET_WIDE, mock: 's=loading&p=78', loader: 78 },
  { key: 'PL-A4', size: TABLET_TALL, mock: 's=loading&p=78', loader: 78 },
  { key: 'PL-A5', size: PHONE, mock: 's=loading&p=78', loader: 78 },
  { key: 'PL-laptop', size: LAPTOP, mock: 's=loading&p=78', loader: 78 },
];
// With no key every picture of the interface is compared. The preloader pairs run when named, or all six with the word PL.
const wanted = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const list = wanted.length ? PICTURES.filter((p) => wanted.includes(p.key) || (wanted.includes('PL') && p.loader !== undefined)) : PICTURES.filter((p) => p.loader === undefined);
const out = join(root, 'out', 'work', 'ui', 'compare');
await mkdir(out, { recursive: true });

// kit/08-BUILD-ORDER.md, the gate of Phase 4: a comparison image for every key. Each pair writes <key>-beside.jpg, our
// page on the left and the approved picture on the right (the mock's own page where the kit holds no picture of the
// key), both at one size. `--besides` opens no browser: it lists every key with the age of its picture and ends red
// where one is missing.
const besideFile = (key) => join(out, `${key}-beside.jpg`);
if (process.argv.includes('--besides')) {
  const now = Date.now();
  const missing = [];
  for (const p of PICTURES) {
    if (!existsSync(besideFile(p.key))) {
      missing.push(p.key);
      continue;
    }
    const st = statSync(besideFile(p.key));
    console.log(`  ${p.key}: ${Math.round(st.size / 1024)} kB, written ${Math.round((now - st.mtimeMs) / 60000)} minutes ago`);
  }
  console.log(`uicompare: ${PICTURES.length - missing.length} of ${PICTURES.length} keys have a picture beside the approved one${missing.length ? `; missing: ${missing.join(', ')}` : ''}`);
  process.exit(missing.length ? 1 : 0);
}

/** In either page: the box, type and colours of the first piece in sight for every id, class and named place. */
function measure(scope) {
  const host = document.getElementById('app');
  // The whole interface, or with `scope` only what lies inside that piece of it (the preloader).
  const app = scope ? document.querySelector(scope) : host;
  const seen = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0.5 && r.height > 0.5 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };
  const one = (el, count) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const n = (v) => Math.round(v * 10) / 10;
    return { x: n(r.left), y: n(r.top), w: n(r.width), h: n(r.height), font: n(parseFloat(cs.fontSize)), weight: cs.fontWeight, family: cs.fontFamily.split(',')[0].replace(/"/g, ''), colour: cs.color, ground: cs.backgroundColor, radius: cs.borderTopLeftRadius, spacing: cs.letterSpacing, count, words: (el.childElementCount === 0 ? el.textContent.trim().slice(0, 40) : '') };
  };
  const out = {};
  const named = ['#panel', '.p-head h1', '#meta', '#rail', '#rail button', '#rail button.on', '#rail button svg', '#content', '#content .sec-h', '#content .sec-h h2', '#content .sec-h button', '#content .tiles', '#content .tiles > *', '#content .tiles > * + *', '#content .sw > *', '#content .seg', '#content .seg button', '#content .sw button', '#content .fin button', '#content input[type="range"]', '#content .chips button', '.mk-bar', '.mk-bar button', '.mk-tag', '#marker .ring', '.hud .pill', '.hud .ib', '.hud .ib svg', '#hud-tl', '#hud-tr', '#hud-bl', '#hud-br', '#hint', '#btn-out', '#stats', '#photo .cap', '#frames', '#frames button', '#btn-back', '.grab'];
  // Inside the preloader: its pieces that have no class of their own, the bulbs that are lit and the one at the head.
  const inScope = ['h1', '.pct small', '.strand > svg', '.bulb.on', '.bulb.head', '.bulb i', '.bulb.on i', '.star', '.star.on'];
  for (const sel of scope ? inScope : named) {
    const all = [...app.querySelectorAll(sel)].filter(seen);
    if (all.length) out[sel] = one(all[0], all.length);
  }
  for (const el of app.querySelectorAll('*')) {
    if (!seen(el) || el.closest('#scene, canvas, svg')) continue;
    for (const c of el.classList) {
      const k = `.${c}`;
      if (!out[k]) out[k] = one(el, [...app.querySelectorAll(k)].filter(seen).length);
    }
    if (el.id && !out[`#${el.id}`]) out[`#${el.id}`] = one(el, 1);
  }
  // The share of the window the picture keeps above a sheet, and the tree where the page can say it.
  const panel = document.getElementById('panel');
  const info = { window: [innerWidth, innerHeight], layout: host.dataset.layout, state: host.dataset.state, sheetTop: panel ? Math.round(panel.getBoundingClientRect().top) : null };
  return { parts: out, info };
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const ICONS = `window.lucide = { createIcons() { document.querySelectorAll('i[data-lucide]').forEach((i) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'lucide'); s.setAttribute('width', '24'); s.setAttribute('height', '24'); s.setAttribute('viewBox', '0 0 24 24'); i.replaceWith(s); }); } };`;
// Run in the page: the mean light of each picture (0 to 255, as a grey picture has it), the mean colour of the left,
// middle and right third of the first two, and for each piece of type its contrast against the ground of the last
// picture: against the ground's mean in the type's box and against its brightest pixel there.
async function lightOf({ shots, type }) {
  const draw = async (data) => {
    if (!data) return null;
    const img = new Image();
    img.src = data;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = innerWidth;
    c.height = innerHeight;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, c.width, c.height);
    return g;
  };
  const grey = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
  const lin = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : Math.pow((v / 255 + 0.055) / 1.055, 2.4));
  const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const n1 = (v) => Math.round(v * 10) / 10;
  const means = [];
  const thirds = [];
  let last = null;
  for (const [k, data] of shots.entries()) {
    const g = await draw(data);
    if (!g) {
      means.push(null);
      thirds.push(null);
      continue;
    }
    last = g;
    const d = g.getImageData(0, 0, innerWidth, innerHeight).data;
    let sum = 0;
    const part = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    for (let i = 0, x = 0; i < d.length; i += 4, x = (x + 1) % innerWidth) {
      sum += grey(d[i], d[i + 1], d[i + 2]);
      const t = part[Math.min(2, Math.floor((x * 3) / innerWidth))];
      t[0] += d[i];
      t[1] += d[i + 1];
      t[2] += d[i + 2];
      t[3] += 1;
    }
    means.push(n1(sum / (d.length / 4)));
    if (k < 2) thirds.push(part.map((t) => [0, 1, 2].map((c) => Math.round(t[c] / t[3]))));
  }
  const seen = type.map((t) => {
    const [x, y, w, h] = t.box.map(Math.round);
    const d = last.getImageData(Math.max(0, x), Math.max(0, y), Math.max(1, w), Math.max(1, h)).data;
    const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(t.colour).slice(1).map((v) => (v === undefined ? 1 : Number(v)));
    const mean = [0, 0, 0];
    let top = [0, 0, 0];
    let topLum = -1;
    for (let i = 0; i < d.length; i += 4) {
      for (let c = 0; c < 3; c++) mean[c] += d[i + c];
      const l = lum(d[i], d[i + 1], d[i + 2]);
      if (l > topLum) {
        topLum = l;
        top = [d[i], d[i + 1], d[i + 2]];
      }
    }
    for (let c = 0; c < 3; c++) mean[c] /= d.length / 4;
    const against = (ground) => {
      const ink = [0, 1, 2].map((c) => m[c] * m[3] + ground[c] * (1 - m[3]));
      const a = lum(...ink);
      const b = lum(...ground);
      return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100;
    };
    return { sel: t.sel, px: t.px, colour: t.colour, ground: mean.map(Math.round), mean: against(mean), least: against(top) };
  });
  return { means, thirds, type: seen };
}

// A plain picture for every scene and tile picture of the mock (eight pixels of grey).
const GREY = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAAIAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAf/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AJIAF//Z', 'base64');

// The app's own writer of a saved design, so a state the approved picture shows can be opened on our page.
const saved = list.some((p) => p.counts)
  ? await withModules(async (load) => {
      const { encodeDesign, SAVE_KEY } = await load('/src/app/design.ts');
      const catalogue = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8')).catalogue;
      return { key: SAVE_KEY, code: (design) => encodeDesign(design, catalogue) };
    })
  : null;

const cap = await openCapture({ query: 'scene=blockout', viewport: { width: LAPTOP[0], height: LAPTOP[1] }, mode: 'live' });
const rows = [];
const sliders = [];
const lights = [];
try {
  const page = cap.page;
  await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
  const mockWindow = await page.context().browser().newContext({ viewport: { width: LAPTOP[0], height: LAPTOP[1] } });
  const mock = await mockWindow.newPage();
  await mock.route('http://mock.test/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    try {
      if (path.endsWith('lucide.min.js')) return route.fulfill({ contentType: 'text/javascript', body: ICONS });
      if (path.startsWith('/assets/fonts/')) return route.fulfill({ contentType: TYPES[extname(path)] ?? 'text/css', body: await readFile(join(root, 'public', 'fonts', path.slice('/assets/fonts/'.length))) });
      if (path.startsWith('/mock/')) return route.fulfill({ contentType: TYPES[extname(path)] ?? 'text/plain', body: await readFile(join(root, 'references', 'drafts', 'mock', path.slice('/mock/'.length))) });
      return route.fulfill({ contentType: 'image/jpeg', body: GREY });
    } catch {
      return route.fulfill({ status: 404, body: '' });
    }
  });
  // Our page beside the approved picture, on one board, each drawn no wider than 960 so the file stays small.
  const board = await mockWindow.newPage();
  const beside = async (key, [width, height], ours, theirs) => {
    const file = join(root, 'references', 'approved', `${key}.jpg`);
    const approved = existsSync(file) ? readFileSync(file) : theirs;
    const w = Math.min(width, 960);
    const h = Math.round((height * w) / width);
    const data = (buf) => `data:image/jpeg;base64,${buf.toString('base64')}`;
    const one = (label, buf) => `<figure style="margin:0"><figcaption style="height:24px">${label}</figcaption><img width="${w}" height="${h}" src="${data(buf)}"></figure>`;
    await board.setViewportSize({ width: w * 2 + 36, height: h + 48 });
    await board.setContent(
      `<body style="margin:0;background:#15110d;color:#f4ecdd;font:14px/24px sans-serif"><div style="display:flex;gap:12px;padding:12px">` +
        one(`${key}, our page at ${width} by ${height}`, ours) +
        one(`${key}, ${existsSync(file) ? 'the approved picture' : 'the approved mock (the kit holds no picture of this key)'}`, approved) +
        `</div></body>`,
    );
    await board.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 20000 });
    await board.screenshot({ path: besideFile(key), type: 'jpeg', quality: 84 });
  };
  // What a slider draws, read from the picture itself: along the track's middle line, where the thumb's light disc
  // lies, where the gold fill begins and ends, and where the grey rest ends. In CSS pixels of the window.
  const drawn = async (pg, sel) => {
    const box = await pg.evaluate((q) => {
      const el = [...document.querySelectorAll(q)].find((e) => e.getBoundingClientRect().width > 20 && e.getBoundingClientRect().top < innerHeight);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.floor(r.left) - 16, y: Math.round(r.top + r.height / 2) - 12, width: Math.ceil(r.width) + 32, height: 24 };
    }, sel);
    if (!box) return null;
    const png = await pg.screenshot({ clip: box, type: 'png', scale: 'css' });
    return mock.evaluate(
      async ([b64, x0]) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0);
        const k = img.width / (img.naturalWidth / (img.naturalWidth / img.width));
        void k;
        const row = g.getImageData(0, 12, img.width, 1).data;
        const col = (x) => [row[x * 4], row[x * 4 + 1], row[x * 4 + 2]];
        const light = [], gold = [], grey = [];
        for (let x = 0; x < img.width; x++) {
          const [r, gg, b] = col(x);
          if (r > 225 && gg > 215 && b > 190) light.push(x);
          else if (r > 170 && gg > 130 && b < 150 && r - b > 60) gold.push(x);
          else if (r > 50 && Math.abs(r - gg) < 14 && r - b < 30 && r < 120) grey.push(x);
        }
        // The grey rest of the track runs on from the thumb; the word beside the track is grey too and is left out:
        // the run ends at the first gap wider than the thumb's ring.
        const after = grey.filter((x) => x > (light.length ? light[light.length - 1] : -1));
        let greyEnd = after[0];
        for (const x of after) {
          if (x - greyEnd > 8) break;
          greyEnd = x;
        }
        const n = (v) => (v === undefined ? null : v + x0);
        // The thumb's ring is gold too: the fill is the gold left of the thumb, less the ring's own width.
        return { thumbFrom: n(light[0]), thumbTo: n(light[light.length - 1] + 1), thumbMiddle: light.length ? (light[0] + light[light.length - 1] + 1) / 2 + x0 : null, goldFrom: n(gold[0]), goldTo: n(gold[gold.length - 1] + 1), greyTo: greyEnd === undefined ? null : n(greyEnd + 1) };
      },
      [png.toString('base64'), box.x],
    );
  };
  const base = page.url();
  let held = false;
  for (const p of list) {
    const [width, height] = p.size;
    await page.setViewportSize({ width, height });
    if (p.loader !== undefined) {
      // The preloader held at the approved picture's share, its changes of colour and light ended, beside the mock's.
      await page.goto(`${base}&loader=${p.loader}`, { waitUntil: 'load', timeout: 180000 });
      held = true;
      await page.waitForFunction((n) => document.getElementById('pct')?.textContent === String(n), p.loader, { timeout: 120000 });
      await page.addStyleTag({ content: '#loader *{transition:none !important}' });
      await page.waitForTimeout(800);
      const ours = await page.evaluate(measure, '#loader');
      const shot = await page.screenshot({ path: join(out, `${p.key}-ours.jpg`), type: 'jpeg', quality: 88 });
      // The ground's weight: the mean light of the whole picture beside the approved file's, and the contrast of the
      // small type against the ground behind it (the page drawn once more with its type put away).
      const type = await page.evaluate(() => ['.ov', '.st', '.tip'].map((sel) => {
        const el = document.querySelector(`#loader ${sel}`);
        const r = el.getBoundingClientRect();
        return { sel, box: [r.left, r.top, r.width, r.height], colour: getComputedStyle(el).color, px: parseFloat(getComputedStyle(el).fontSize) };
      }));
      // CTB_GROUND_TRY=0.6,0.9 reads the mean light again with the ground's picture at each of those weights
      // (the brightness of its filter), for fitting the weight to the approved pictures. Nothing is written.
      const tried = [];
      for (const v of (process.env.CTB_GROUND_TRY ?? '').split(',').filter(Boolean).map(Number)) {
        await page.evaluate((v) => {
          const tag = document.getElementById('ground-try') ?? document.head.appendChild(Object.assign(document.createElement('style'), { id: 'ground-try' }));
          tag.textContent = '';
          const was = getComputedStyle(document.querySelector('#loader .bg')).filter;
          tag.textContent = `#loader .bg{filter:${was.replace(/brightness\([\d.]+\)/, `brightness(${v})`)} !important}`;
        }, v);
        tried.push({ v, shot: await page.screenshot({ type: 'jpeg', quality: 88 }) });
      }
      await page.evaluate(() => document.getElementById('ground-try')?.remove());
      await page.addStyleTag({ content: '#loader .ld,#loader .tip{visibility:hidden !important}' });
      const bare = await page.screenshot({ type: 'png' });
      const approved = existsSync(join(root, 'references', 'approved', `${p.key}.jpg`)) ? readFileSync(join(root, 'references', 'approved', `${p.key}.jpg`)) : null;
      const url = (kind, buf) => `data:image/${kind};base64,${buf.toString('base64')}`;
      const light = await page.evaluate(lightOf, { shots: [url('jpeg', shot), approved ? url('jpeg', approved) : null, url('png', bare)], type });
      const tries = tried.length ? (await page.evaluate(lightOf, { shots: tried.map((t) => url('jpeg', t.shot)), type: [] })).means.map((m, k) => `${tried[k].v}: ${m}`) : [];
      lights.push({ key: p.key, ours: light.means[0], approved: light.means[1], thirds: light.thirds, type: light.type, tries });
      await mock.setViewportSize({ width, height });
      await mock.goto(`http://mock.test/mock/index.html?${p.mock}&i=1`, { waitUntil: 'load' });
      await mock.waitForFunction(() => window.__ready === true, null, { timeout: 20000 }).catch(() => console.log(`${p.key}: the mock did not say it was ready`));
      await mock.addStyleTag({ content: '#loader *{transition:none !important}' });
      await mock.waitForTimeout(700);
      const theirs = await mock.evaluate(measure, '#loader');
      await beside(p.key, p.size, shot, await mock.screenshot({ path: join(out, `${p.key}-mock.jpg`), type: 'jpeg', quality: 80 }));
      rows.push({ key: p.key, size: p.size, ours, mock: theirs });
      continue;
    }
    if (held) {
      // Back from a held preloader to the page as it opens.
      await page.goto(base, { waitUntil: 'load', timeout: 180000 });
      await page.waitForFunction(() => !!window.__CTB && !document.getElementById('loader'), null, { timeout: 120000 });
      held = false;
    }
    await page.waitForTimeout(500);
    if (await page.evaluate(() => document.getElementById('app').dataset.state === 'photo')) await page.click('#btn-back');
    // The look of the approved picture first, so every pair starts from the same design.
    await page.click('#rail [data-a="step"][data-v="Themes"]');
    await page.waitForTimeout(300);
    // At the desktop's size the stand-in scene draws slowly and a press waits for the page to hold still.
    try {
      const look = text(page, p.theme);
      if ((await look.getAttribute('aria-pressed')) !== 'true') await look.click({ timeout: 15000 });
      else if (p.theme !== 'Winter White') {
        // Worn already, but choices of the picture before may have changed it: another look and back puts it on new.
        await text(page, 'Winter White').click({ timeout: 15000 });
        await page.waitForTimeout(300);
        await text(page, p.theme).click({ timeout: 15000 });
      }
    } catch {
      console.log(`${p.key}: the look "${p.theme}" was not found to press on our page`);
    }
    await page.waitForTimeout(600);
    if (p.counts) {
      // The look's design with the approved picture's counts, saved as the page saves it, and the page opened on it.
      const [ornaments, lights] = p.counts;
      const design = await page.evaluate(() => window.__CTB.info().design);
      const code = saved.code({ ...design, ornaments: design.ornaments.slice(0, ornaments), lights });
      await page.evaluate(([key, value]) => localStorage.setItem(key, value), [saved.key, code]);
      await page.reload({ waitUntil: 'load', timeout: 180000 });
      await page.waitForFunction(() => !!window.__CTB && !document.getElementById('loader'), null, { timeout: 120000 });
      await page.waitForTimeout(500);
      const now = await page.evaluate(() => {
        const d = window.__CTB.info().design;
        return [d.ornaments.length, d.lights];
      });
      if (now[0] !== ornaments || now[1] !== lights) console.log(`${p.key}: our page did not open on the approved counts (${ornaments} ornaments, ${lights} lights): it holds ${now[0]} and ${now[1]}`);
    }
    if (p.step === 'Photo') {
      await page.click('#rail [data-a="step"][data-v="Ornaments"]');
      await page.click('#hud-tr [data-a="photo"]');
      await page.waitForTimeout(500);
      await page.click(`#frames [data-a="frame"][data-v="${p.frame ?? 'Tall'}"]`);
      // Photo mode opens with the lights switch as the visitor left it and does not put the lights out by itself. The
      // approved picture has them out, so the switch is pressed here and named: the state set for a like for like reading.
      if ((await page.getAttribute('#photo [data-a="lightsOut"], [data-a="lightsOut"]', 'aria-checked')) !== 'true') {
        await page.locator('[data-a="lightsOut"]:visible').first().click();
        console.log(`${p.key}: the lights were put out by the tool's own press, the state set for a like for like reading; photo mode opens with the switch as the visitor left it`);
      }
    } else {
      await page.click(`#rail [data-a="step"][data-v="${p.step}"]`);
      await page.waitForTimeout(300);
      if (p.select) {
        // The approved picture shows an ornament selected with its tag. Ours is the one in sight nearest the place of
        // the approved one's ring (`near`, its middle in CSS pixels), or the first in sight where no place is given.
        const at = await page.evaluate((near) => {
          let best = null;
          for (const o of window.__CTB.info().design.ornaments) {
            const q = window.__CTB.place(o.at);
            if (!q || document.elementFromPoint(q.x, q.y)?.id !== 'view' || window.__CTB.pick(q.x, q.y) !== o.at) continue;
            if (!near) {
              if (q.y > 220) return q;
              continue;
            }
            const far = (q.x - near[0]) * (q.x - near[0]) + (q.y - near[1]) * (q.y - near[1]);
            if (!best || far < best.far) best = { ...q, far };
          }
          return best;
        }, p.near ?? null);
        if (at) await page.mouse.click(at.x, at.y);
        else console.log(`${p.key}: no ornament in sight to select on our page`);
      }
      if (p.select) await page.waitForTimeout(500);
      // The shape and size first: a finish and a colour are offered only for a shape that has them.
      for (const label of p.press) {
        try {
          const b = text(page, label);
          if ((await b.getAttribute('aria-pressed')) !== 'true' && (await b.getAttribute('aria-checked')) !== 'true') await b.click({ timeout: 15000 });
          await page.waitForTimeout(250);
        } catch {
          console.log(`${p.key}: "${label}" was not found to press on our page`);
        }
      }
      for (const mark of p.marks ?? []) {
        try {
          const b = page.locator(`#content button[aria-label*="${mark}"], #content button[title*="${mark}"]`).first();
          if ((await b.getAttribute('aria-pressed')) !== 'true') await b.click({ timeout: 15000 });
          await page.waitForTimeout(200);
        } catch {
          console.log(`${p.key}: "${mark}" was not found to press on our page`);
        }
      }
    }
    await page.mouse.move(width - 3, height / 2);
    await page.waitForTimeout(1200);
    // Colours are read when their changes have run out, or after a second and a half at the longest.
    await page.evaluate(() => Promise.race([Promise.allSettled(document.getAnimations().map((a) => a.finished)), new Promise((r) => setTimeout(r, 1500))]));
    // On a slow machine a change of 0.18 s can still be on its way then (UI-D10's rail and UI-D12's switch read half
    // way, Dec 12, while the pictures taken straight after showed them at rest): the changes are ended for the reading.
    const still = await page.addStyleTag({ content: '#app *,#app *::before,#app *::after{transition:none !important}' });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const ours = await page.evaluate(measure);
    await still.evaluate((el) => el.remove());
    const oursSlider = await drawn(page, '#content input[type="range"]');
    const shot = await page.screenshot({ path: join(out, `${p.key}-ours.jpg`), type: 'jpeg', quality: 88 });
    if (p.step === 'Photo') {
      if ((await page.getAttribute('[data-a="lightsOut"]:visible', 'aria-checked')) === 'true') await page.locator('[data-a="lightsOut"]:visible').first().click();
      await page.click('#btn-back');
    } else if (p.select) await page.keyboard.press('Escape');

    await mock.setViewportSize({ width, height });
    await mock.goto(`http://mock.test/mock/index.html?${p.mock}&i=1`, { waitUntil: 'load' });
    await mock.waitForFunction(() => window.__ready === true, null, { timeout: 20000 }).catch(() => console.log(`${p.key}: the mock did not say it was ready`));
    await mock.waitForTimeout(700);
    const theirs = await mock.evaluate(measure);
    const theirSlider = await drawn(mock, '#content .trk, .trk');
    if (oursSlider || theirSlider) sliders.push({ key: p.key, ours: oursSlider, approved: theirSlider });
    await beside(p.key, p.size, shot, await mock.screenshot({ path: join(out, `${p.key}-mock.jpg`), type: 'jpeg', quality: 80 }));
    rows.push({ key: p.key, size: p.size, ours, mock: theirs });
  }
} finally {
  await cap.close();
}

// The differences of each picture, largest first.
const report = [];
for (const r of rows) {
  const lines = [];
  const keys = new Set([...Object.keys(r.ours.parts), ...Object.keys(r.mock.parts)]);
  for (const k of keys) {
    const a = r.ours.parts[k], b = r.mock.parts[k];
    if (!a || !b) {
      const one = a ?? b;
      lines.push({ k, size: 1000 + one.w * one.h / 1000, say: `${k}: ${a ? 'on our page only' : 'in the approved mock only'} (${one.w} by ${one.h} at ${one.x}, ${one.y}${one.words ? `, "${one.words}"` : ''})` });
      continue;
    }
    const d = { x: a.x - b.x, y: a.y - b.y, w: a.w - b.w, h: a.h - b.h };
    const big = Math.max(...Object.values(d).map(Math.abs));
    const parts = [];
    if (big >= 1) parts.push(`box ours ${a.w} by ${a.h} at ${a.x}, ${a.y}; approved ${b.w} by ${b.h} at ${b.x}, ${b.y} (${Object.entries(d).filter(([, v]) => Math.abs(v) >= 1).map(([n, v]) => `${n} ${v > 0 ? '+' : ''}${v.toFixed(1)}`).join(', ')} px)`);
    if (Math.abs(a.font - b.font) >= 0.3) parts.push(`type ours ${a.font} px, approved ${b.font} px`);
    if (a.weight !== b.weight) parts.push(`weight ours ${a.weight}, approved ${b.weight}`);
    if (a.family !== b.family) parts.push(`face ours ${a.family}, approved ${b.family}`);
    if (a.colour !== b.colour) parts.push(`colour ours ${a.colour}, approved ${b.colour}`);
    if (a.ground !== b.ground) parts.push(`ground ours ${a.ground}, approved ${b.ground}`);
    if (a.radius !== b.radius) parts.push(`corner ours ${a.radius}, approved ${b.radius}`);
    if (a.count !== b.count) parts.push(`count ours ${a.count}, approved ${b.count}`);
    if (a.words !== b.words && (a.words || b.words)) parts.push(`words ours "${a.words}", approved "${b.words}"`);
    if (parts.length) lines.push({ k, size: big + (parts.length > 1 || big < 1 ? 0.5 : 0), say: `${k}: ${parts.join('; ')}` });
  }
  lines.sort((x, y) => y.size - x.size);
  report.push({ key: r.key, window: r.size, ours: r.ours.info, mock: r.mock.info, same: [...keys].length - lines.length, differ: lines.map((l) => l.say) });
  console.log(`\n${r.key} at ${r.size.join(' by ')}: ours ${JSON.stringify(r.ours.info)}; approved mock ${JSON.stringify(r.mock.info)}; ${lines.length} of ${keys.size} parts differ`);
  for (const l of lines) console.log(`  ${l.say}`);
}
if (lights.length) {
  console.log('\nThe preloader\'s ground: the mean light of the whole picture, 0 to 255, and the mean colour of its left, middle and right third:');
  for (const l of lights) {
    const gap = l.approved === null ? null : Math.round((l.ours - l.approved) * 10) / 10;
    console.log(`  ${l.key}: ours ${l.ours}${l.approved === null ? ', no approved picture' : `, approved ${l.approved}, apart ${gap} (${Math.abs(gap) <= 3 ? 'within 3' : 'NOT within 3'})`}; thirds ours ${JSON.stringify(l.thirds[0])}${l.thirds[1] ? `, approved ${JSON.stringify(l.thirds[1])}` : ''}`);
    if (l.tries.length) console.log(`    mean light with the ground's weight at ${l.tries.join(', ')}`);
    for (const t of l.type) console.log(`    ${t.sel} ${t.px} px ${t.colour} on ground rgb(${t.ground.join(', ')}): contrast ${t.mean} to 1 against the ground's mean, ${t.least} to 1 against its brightest pixel`);
  }
}
console.log('\nWhat the sliders draw, along the track\'s middle line, in CSS pixels from the window\'s left:');
for (const sl of sliders) console.log(`  ${sl.key}: ours ${JSON.stringify(sl.ours)}; approved ${JSON.stringify(sl.approved)}`);
await writeFile(join(out, 'compare.json'), JSON.stringify({ rows, report, sliders }, null, 1));
console.log(`\nuicompare: ${rows.length} pictures written to ${out}`);
