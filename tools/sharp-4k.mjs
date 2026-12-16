#!/usr/bin/env node
// The 4K proof (decision (646), point 4): every unit of the live page side by side, by one measure of edge sharpness,
// at a window of 3840 by 2160 at High, at the first view and at the nearest view, at rest and while the tree turns,
// each beside the like crop of the approved picture (S1e at the first view; M1, M2 and T1c at the nearest).
//
// THE MEASURE, in one sentence: the edge sharpness of a crop is the mean step of light between neighbouring dots,
// over the tenth of the crop's dots where that step is largest, divided by the crop's own span of light (its 5th to
// its 95th hundredth), in linear light; 1 is an edge that crosses the whole span in one dot, 0.25 one that takes four.
//
// BESIDE IT, BY WEIGHT (decision (651), point 5): the same steps, each counted by the square of its own size (the sum
// of the steps cubed over the sum of the steps squared, over the same span), so that dots with no step count for
// nothing and one hard edge reads 1 in a crop of any width. Both readings print. With them prints the SHARE OF EDGE:
// the share of the crop's dots that carry an edge, where A STEP COUNTS AS AN EDGE WHEN IT IS AT LEAST A TENTH OF THE
// CROP'S SPAN (an edge spread over more than ten dots is no edge by this count).
//
// LIKE SCALE: a crop of ours and the approved crop beside it are both brought, by the mean of the dots that fall in
// each new dot, to the same count of dots across (the smaller of the two; neither is ever enlarged, since an
// enlarged picture is soft by its making). `ours`, `approved` and `ours over approved` are read at that scale.
// `native` is the same measure on our crop at the screen's own dots, with nothing beside it: what the 4K screen shows.
// KNOWN OF THE MEASURE: grain and a flicker of single dots raise it as an edge does; a crop with no span of light
// (under 0.02) is told as `flat` and gets no number.
// FEW EDGES READ AS SOFT (tried by --selftest): the tenth is a tenth of all the crop's dots, so where edges fill less
// of it the mean takes in dots with no step: ONE hard edge alone reads 0.10 in a crop 100 dots across and 0.025 in one
// 400 across, not 1. `ours over approved` is fair only where both crops hold a like share of edge. An edge on the slant
// steps both ways at once and reads up to 1.41.
// SPECKS READ AS HARD BY WEIGHT (tried by --selftest): one hard speck in a soft ramp of 4,000 dots lifts the reading
// by weight from 0.011 to 0.46 and the tenth from 0.011 to 0.016; its share of edge is 3 dots. The two readings fail
// in opposite ways, which is why both print.
// THE FLOOR IS IN LINEAR LIGHT: a grain of one or two steps of 255 never passes it (the widest, 253 to 255, spans
// 0.018), one of three steps at the top does and reads 1.41 and 1.20; hard stripes in the dark (display 10 and 40,
// span 0.018) do not pass it and are told as `flat` though the eye sees them.
//
// THE TWO SIDES. rest: the page opened with still=4, the picture read once #app says 4 samples three frames running
// (the most a resting High page asks, src/app/rest.ts). turn: the page opened with still=1, which holds every frame
// at 1 sample, the count of every frame drawn while anything moves. REASONED, not a picture caught in mid turn: the
// live frame's shutter is 0 (src/main.ts, the one call of renderer.render), so a frame drawn while the tree turns is
// a one-sample frame at the turn it has reached, and the two sides are read at the same turn so that their crops
// lie dot on dot. The count each picture was drawn with is read from the page and printed.
//
// THE BOXES. tools/sharp-4k-boxes.json holds, for each view and unit, the approved picture and its box, and our
// box: all as shares of the picture (left, top, right, bottom, 0 to 1). The approved boxes are set by the eye once.
// Ours: `null` takes the rule below where there is one (the tree's box and the hang points' places, which the page
// itself tells); a unit with no rule and no box is printed as `no box yet` and is set by the eye on the first take's
// sheet. Every crop measured is written on the sheet, so that the eye can see each holds its unit and nothing else.
//
// One browser job at a time: run it under the lock, a sitting a side.
//   flock -w 3600 /tmp/ctb-browser.lock node tools/sharp-4k.mjs --side turn [--views first,near] [--look all] [--url address]
//   flock -w 3600 /tmp/ctb-browser.lock node tools/sharp-4k.mjs --side rest
//   node tools/sharp-4k.mjs --table      no browser: reads the takes kept and prints the table, writes the sheets
//   node tools/sharp-4k.mjs --selftest   no browser: the measure on made-up crops, each answer reckoned beforehand
// [--window 3840x2160] [--ratio 1] [--level high] [--turn 0] [--out out/work/sharp-4k] [--wait 600] seconds for a picture
// The review line's reading (level, canvas, ratio) is printed over every table; where the page mounts no review line
// (a build without the build word) the canvas's own size and the window's ratio are printed in its place, and said.
import { deflateSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { decodePng } from './lib/pictures.mjs';

/** The repository's root. Worked out here: the libraries that tell it load Vite or the browser, and the table needs neither. */
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const has = (name) => process.argv.includes(`--${name}`);
const outDir = join(root, arg('out', 'out/work/sharp-4k'));
const boxesFile = join(root, 'tools', 'sharp-4k-boxes.json');
const approvedDir = join(root, 'references', 'approved');
const VIEWS = { first: { closer: 0 }, near: { closer: 1 } };
const SIDES = { rest: 4, turn: 1 };
const FLAT = 0.02;
const EDGE = 0.1;

// ---------------------------------------------------------------- the picture's arithmetic (no browser)

/** Light of a dot, linear, from its three display values (the sRGB curve; Rec. 709 weights). */
const LINEAR = Float64Array.from({ length: 256 }, (_, v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
/** A box in shares of a picture as whole dots of it: { x, y, w, h }, never outside the picture, never empty. */
export function dotsOf(box, width, height) {
  const x0 = Math.max(0, Math.min(width - 1, Math.round(box[0] * width)));
  const y0 = Math.max(0, Math.min(height - 1, Math.round(box[1] * height)));
  const x1 = Math.max(x0 + 1, Math.min(width, Math.round(box[2] * width)));
  const y1 = Math.max(y0 + 1, Math.min(height, Math.round(box[3] * height)));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
/** The light of a crop of an RGBA picture, a number a dot, row over row. */
export function lightOf(picture, at) {
  const out = new Float64Array(at.w * at.h);
  for (let y = 0; y < at.h; y += 1) {
    for (let x = 0; x < at.w; x += 1) {
      const p = ((at.y + y) * picture.width + at.x + x) * 4;
      out[y * at.w + x] = 0.2126 * LINEAR[picture.data[p]] + 0.7152 * LINEAR[picture.data[p + 1]] + 0.0722 * LINEAR[picture.data[p + 2]];
    }
  }
  return { w: at.w, h: at.h, light: out };
}
/** A crop of light brought down to `w` dots across by the mean of the dots that fall in each new dot (shares of a dot counted). Never up. */
export function broughtTo(crop, w) {
  if (w >= crop.w) return crop;
  const k = crop.w / w;
  const h = Math.max(1, Math.round(crop.h / k));
  const ky = crop.h / h;
  const out = new Float64Array(w * h);
  for (let y = 0; y < h; y += 1) {
    const y0 = y * ky, y1 = (y + 1) * ky;
    for (let x = 0; x < w; x += 1) {
      const x0 = x * k, x1 = (x + 1) * k;
      let sum = 0, area = 0;
      for (let v = Math.floor(y0); v < Math.min(crop.h, Math.ceil(y1)); v += 1) {
        const hy = Math.min(y1, v + 1) - Math.max(y0, v);
        for (let u = Math.floor(x0); u < Math.min(crop.w, Math.ceil(x1)); u += 1) {
          const a = hy * (Math.min(x1, u + 1) - Math.max(x0, u));
          sum += a * crop.light[v * crop.w + u];
          area += a;
        }
      }
      out[y * w + x] = area > 0 ? sum / area : 0;
    }
  }
  return { w, h, light: out };
}
/**
 * The three readings of a crop, or null for a crop with no span of light or one too small to hold an edge:
 * tenth (the measure of the tool's head), weight (each step counted by its own square) and share (of the crop's dots
 * that carry an edge, a step of at least EDGE of the span).
 */
export function readingsOf(crop) {
  if (crop.w < 8 || crop.h < 8) return null;
  const sorted = Float64Array.from(crop.light).sort();
  const span = sorted[Math.floor(0.95 * (sorted.length - 1))] - sorted[Math.floor(0.05 * (sorted.length - 1))];
  if (!(span >= FLAT)) return null;
  const steps = new Float64Array((crop.w - 1) * (crop.h - 1));
  for (let y = 0; y < crop.h - 1; y += 1) {
    for (let x = 0; x < crop.w - 1; x += 1) {
      const here = crop.light[y * crop.w + x];
      steps[y * (crop.w - 1) + x] = Math.hypot(crop.light[y * crop.w + x + 1] - here, crop.light[(y + 1) * crop.w + x] - here);
    }
  }
  steps.sort();
  const from = Math.floor(0.9 * steps.length);
  let sum = 0;
  for (let i = from; i < steps.length; i += 1) sum += steps[i];
  let squares = 0, cubes = 0, edges = 0;
  for (let i = 0; i < steps.length; i += 1) {
    const v = steps[i];
    squares += v * v;
    cubes += v * v * v;
    if (v >= EDGE * span) edges += 1;
  }
  return { tenth: sum / (steps.length - from) / span, weight: squares > 0 ? cubes / squares / span : 0, share: edges / steps.length };
}
/** The measure of the tool's head alone: null for a crop with no span of light, or one too small to hold an edge. */
export function edgeSharpness(crop) {
  return readingsOf(crop)?.tenth ?? null;
}
/** An RGBA picture as a PNG file's bytes (8 bits, colour with alpha, no filter). */
export function encodePng({ width, height, data }) {
  const crcTable = Int32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = (buf) => { let c = -1; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const part = (type, body) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(body.length, 0);
    head.write(type, 4, 'latin1');
    const tail = Buffer.alloc(4);
    tail.writeUInt32BE(crc(Buffer.concat([head.subarray(4), body])), 0);
    return Buffer.concat([head, body, tail]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) Buffer.from(data.buffer, data.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', ihdr), part('IDAT', deflateSync(raw)), part('IEND', Buffer.alloc(0))]);
}
/** Copies a crop of one RGBA picture into another at a place, dot for dot. */
function paste(to, from, at, x0, y0) {
  for (let y = 0; y < at.h && y0 + y < to.height; y += 1) {
    const w = Math.min(at.w, to.width - x0);
    if (w > 0) from.data.copy(to.data, ((y0 + y) * to.width + x0) * 4, ((at.y + y) * from.width + at.x) * 4, ((at.y + y) * from.width + at.x + w) * 4);
  }
}

// ---------------------------------------------------------------- our boxes by rule, from what the page tells

/**
 * Our box for a unit where the page itself tells the place: the largest ball in sight with its cap and hook over
 * it, and the star and the foot of the tree by shares of the tree's box. Every other unit has no rule: null.
 * `said` is a take's reading: the window in CSS pixels, the tree's box and the places of the hang points.
 */
export function boxByRule(unit, said) {
  const W = said.window[0], H = said.window[1], t = said.treeBox;
  const inWindow = (b) => (b[0] >= 0 && b[1] >= 0 && b[2] <= 1 && b[3] <= 1 && b[2] > b[0] && b[3] > b[1] ? b : null);
  if (unit === 'balls') {
    const seen = said.places.filter((p) => p.ball && p.x - 1.3 * p.r >= 0 && p.x + 1.3 * p.r <= W && p.y - 2.4 * p.r >= 0 && p.y + 1.3 * p.r <= H).sort((a, b) => b.r - a.r)[0];
    return seen ? inWindow([(seen.x - 1.3 * seen.r) / W, (seen.y - 2.4 * seen.r) / H, (seen.x + 1.3 * seen.r) / W, (seen.y + 1.3 * seen.r) / H]) : null;
  }
  if (!t) return null;
  const tw = t.right - t.left, th = t.bottom - t.top, cx = (t.left + t.right) / 2;
  const clip = (b) => inWindow([Math.max(0, b[0] / W), Math.max(0, b[1] / H), Math.min(1, b[2] / W), Math.min(1, b[3] / H)]);
  if (unit === 'star') return clip([cx - 0.1 * th, t.top - 0.02 * th, cx + 0.1 * th, t.top + 0.14 * th]);
  if (unit === 'cloth and gifts') return clip([t.left, t.bottom - 0.14 * th, t.right + 0.1 * tw, t.bottom + 0.06 * th]);
  return null;
}

// ---------------------------------------------------------------- a sitting: one side, its views, one load

async function take() {
  const side = arg('side', null);
  if (!(side in SIDES)) throw new Error('--side takes rest or turn');
  const views = arg('views', 'first,near').split(',');
  for (const v of views) if (!(v in VIEWS)) throw new Error(`--views takes first, near or both, not ${v}`);
  const [width, height] = arg('window', '3840x2160').split('x').map(Number);
  const ratio = Number(arg('ratio', '1'));
  const level = arg('level', 'high');
  const look = arg('look', null);
  const turn = Number(arg('turn', '0'));
  const waitMs = Number(arg('wait', '600')) * 1000;
  const count = SIDES[side];
  const { openCapture } = await import('./lib/browser.mjs');
  // The designs that are glass balls, by the catalogue's own family (BALL_FAMILY, src/scenes/filmDriver.ts).
  const glass = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8')).catalogue.ornamentFamilies.find((f) => f.id === 'glass')?.designs ?? [];
  mkdirSync(outDir, { recursive: true });
  const began = Date.now();
  const query = `scene=blockout&level=${level}&still=${count}${look ? `&look=${look}` : ''}`;
  const cap = await openCapture({ query, viewport: { width, height }, mode: 'live', url: arg('url', null), ratio });
  try {
    const page = cap.page;
    await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: waitMs });
    const loaded = (Date.now() - began) / 1000;
    for (const view of views) {
      const t0 = Date.now();
      const asked = await page.evaluate(({ closer, turn }) => {
        const api = window.__CTB;
        api.setView({ ...(api.info().view ?? {}), lightsOut: false, photo: false, selected: null, turn, tilt: 0, closer });
        return api.info().view;
      }, { closer: VIEWS[view].closer, turn });
      // Three frames in a row drawn with the side's count, after two frames have gone by (the page's loop has seen the view).
      const settled = await page.evaluate(({ n, timeout }) => new Promise((done) => {
        const start = performance.now();
        let frames = 0, run = 0;
        const tick = () => {
          frames += 1;
          if (frames > 2) run = document.getElementById('app')?.dataset.samples === String(n) ? run + 1 : 0;
          if (run >= 3) done(true); else if (performance.now() - start > timeout) done(false); else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }), { n: count, timeout: waitMs });
      // The canvas as the page's own loop has just drawn it: read in a frame callback queued behind the loop's own.
      const read = await page.evaluate((glass) => new Promise((done) => requestAnimationFrame(() => {
        const api = window.__CTB, info = api.info(), line = document.getElementById('hud-drawn'), canvas = document.querySelector('canvas');
        const places = (info.design?.ornaments ?? []).map((o) => { const p = api.place(o.at); return p ? { at: o.at, x: p.x, y: p.y, r: p.r, ball: glass.includes(o.design), design: o.design ?? null, finish: o.finish ?? null, size: o.size ?? null } : null; }).filter(Boolean);
        done({
          png: api.png(),
          said: {
            samples: document.getElementById('app')?.dataset.samples ?? null,
            review: line ? { level: line.dataset.level ?? null, canvas: line.dataset.canvas ?? null, ratio: line.dataset.ratio ?? null, stepped: line.dataset.stepped ?? null, words: line.textContent } : null,
            canvas: canvas ? [canvas.width, canvas.height] : null,
            window: [innerWidth, innerHeight],
            devicePixelRatio,
            view: info.view,
            standins: info.standins ?? null,
            lookSwitch: info.lookSwitch ?? null,
            treeBox: api.treeBox(),
            places,
          },
        });
      })), glass);
      const file = join(outDir, `${view}-${side}.png`);
      const bytes = Buffer.from(read.png.slice(read.png.indexOf(',') + 1), 'base64');
      writeFileSync(file, bytes);
      const pic = decodePng(bytes);
      let lit = 0;
      for (let p = 0; p < pic.data.length; p += 4 * 997) lit += pic.data[p] + pic.data[p + 1] + pic.data[p + 2];
      const said = { ...read.said, view: asked, viewNow: read.said.view, side, wanted: count, settled, level, query, url: arg('url', null), picture: [pic.width, pic.height], empty: lit === 0, loadedSeconds: loaded, seconds: (Date.now() - t0) / 1000, faults: cap.errors.slice(0, 20) };
      writeFileSync(join(outDir, `${view}-${side}.json`), JSON.stringify(said, null, 1));
      console.log(`${view} ${side}: ${pic.width} by ${pic.height}, samples ${said.samples} (wanted ${count}, ${settled ? 'settled' : 'NOT SETTLED in the wait'}), ${said.seconds.toFixed(0)} s after a load of ${loaded.toFixed(0)} s${said.empty ? ', THE PICTURE IS EMPTY' : ''}`);
      console.log(`  drawn at: ${said.review ? `level ${said.review.level}, canvas ${said.review.canvas}, ratio ${said.review.ratio} (the review line)` : `no review line on this page; canvas ${said.canvas?.join('x')}, window ${said.window.join('x')}, device ratio ${said.devicePixelRatio}, level asked ${level}`}`);
      if (said.empty || !settled || String(said.samples) !== String(count)) process.exitCode = 1;
    }
    // The approved pictures as PNG files, once: a page reads a JPEG, node does not.
    const boxes = JSON.parse(readFileSync(boxesFile, 'utf8'));
    const names = new Set();
    for (const v of Object.values(boxes.views)) for (const u of Object.values(v.units)) if (u.approved) names.add(u.approved);
    for (const name of names) {
      const to = join(outDir, `approved-${name.replace(/\.\w+$/, '')}.png`);
      if (existsSync(to)) continue;
      const data = `data:image/jpeg;base64,${readFileSync(join(approvedDir, name)).toString('base64')}`;
      const png = await page.evaluate(async (data) => {
        const img = new Image();
        img.src = data;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        return c.toDataURL('image/png');
      }, data);
      writeFileSync(to, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
    }
  } finally {
    await cap.close();
  }
  console.log(`sitting: ${((Date.now() - began) / 1000).toFixed(0)} s`);
}

// ---------------------------------------------------------------- the table (no browser)

function table() {
  const boxes = JSON.parse(readFileSync(boxesFile, 'utf8'));
  const approved = new Map();
  const approvedOf = (name) => {
    if (!approved.has(name)) {
      const file = join(outDir, `approved-${name.replace(/\.\w+$/, '')}.png`);
      approved.set(name, existsSync(file) ? decodePng(readFileSync(file)) : null);
    }
    return approved.get(name);
  };
  const num = (v) => (v === null || v === undefined ? '  -  ' : v.toFixed(3));
  for (const [view, spec] of Object.entries(boxes.views)) {
    for (const side of Object.keys(SIDES)) {
      const png = join(outDir, `${view}-${side}.png`), json = join(outDir, `${view}-${side}.json`);
      if (!existsSync(png) || !existsSync(json)) { console.log(`\n${view}, ${side}: not taken yet`); continue; }
      const said = JSON.parse(readFileSync(json, 'utf8'));
      const ours = decodePng(readFileSync(png));
      console.log(`\n${view} view, ${side === 'rest' ? 'at rest' : 'while the tree turns (a one-sample frame)'}: ${ours.width} by ${ours.height}, drawn with ${said.samples} sample(s)`);
      console.log(`  drawn at: ${said.review ? `level ${said.review.level}, canvas ${said.review.canvas}, ratio ${said.review.ratio} (the review line)` : `no review line; canvas ${said.canvas?.join('x')}, window ${said.window.join('x')}, device ratio ${said.devicePixelRatio}, level asked ${said.level}`}`);
      console.log(`  each crop three readings: by the tenth, by weight, the share of its dots that carry an edge (a step of at least a tenth of its span); native is ours at the screen's own dots`);
      console.log(`  ${'unit'.padEnd(18)} ${'native'.padEnd(17)} | ${'ours, like scale'.padEnd(17)} | ${'approved, like'.padEnd(17)} | ${'ours over approved'} | dots across (ours, approved, like)  the approved picture`);
      const strips = [];
      for (const [unit, u] of Object.entries(spec.units)) {
        const box = u.ours ?? boxByRule(unit, said);
        if (!box) { console.log(`  ${unit.padEnd(26)} no box yet: not in this view, or to be set by the eye in tools/sharp-4k-boxes.json`); continue; }
        const at = dotsOf(box, ours.width, ours.height);
        const mine = lightOf(ours, at);
        const ref = u.approved && u.box ? approvedOf(u.approved) : null;
        const refAt = ref ? dotsOf(u.box, ref.width, ref.height) : null;
        const theirs = ref ? lightOf(ref, refAt) : null;
        const like = theirs ? Math.min(mine.w, theirs.w) : mine.w;
        const a = readingsOf(broughtTo(mine, like)), b = theirs ? readingsOf(broughtTo(theirs, like)) : null;
        const native = readingsOf(mine);
        const three = (r) => (r ? `${num(r.tenth)} ${num(r.weight)} ${num(r.share)}` : ' flat    -     -  ');
        const over = (k) => (a && b && b[k] > 0 ? (a[k] / b[k]).toFixed(2) : ' -  ');
        console.log(`  ${unit.padEnd(18)} ${three(native)} | ${three(a)} | ${theirs ? three(b) : '  -     -     -  '} | ${over('tenth').padStart(5)} ${over('weight').padStart(5)} | ${mine.w}, ${theirs ? theirs.w : '-'}, ${like}`.padEnd(112) + ` ${u.approved ?? 'none'}${u.ours ? '' : ' (our box by rule)'}`);
        strips.push({ unit, at, ref, refAt });
      }
      // The sheet: each crop of ours at the screen's own dots (its first 640 by 360 at the most), the approved crop under it.
      const cell = { w: 640, h: 360 };
      const sheet = { width: Math.max(1, strips.length) * (cell.w + 8), height: 2 * (cell.h + 8), data: Buffer.alloc(Math.max(1, strips.length) * (cell.w + 8) * 2 * (cell.h + 8) * 4, 255) };
      strips.forEach((s, i) => {
        paste(sheet, ours, { x: s.at.x, y: s.at.y, w: Math.min(cell.w, s.at.w), h: Math.min(cell.h, s.at.h) }, i * (cell.w + 8), 0);
        if (s.ref) paste(sheet, s.ref, { x: s.refAt.x, y: s.refAt.y, w: Math.min(cell.w, s.refAt.w), h: Math.min(cell.h, s.refAt.h) }, i * (cell.w + 8), cell.h + 8);
      });
      writeFileSync(join(outDir, `sheet-${view}-${side}.png`), encodePng(sheet));
      console.log(`  sheet: ${join(arg('out', 'out/work/sharp-4k'), `sheet-${view}-${side}.png`)} (ours over the approved, left to right: ${strips.map((s) => s.unit).join(', ')})`);
    }
  }
}

// ---------------------------------------------------------------- the measure tried on made-up crops (no browser)

/** A made-up crop of light, 40 rows: `at(x, y)` gives each dot's light. */
const madeUp = (w, at, h = 40) => ({ w, h, light: Float64Array.from({ length: w * h }, (_, i) => at(i % w, Math.floor(i / w))) });
/** A made-up grey picture in display values (0 to 255), read as the table reads a take: through lightOf. */
const madeUpGrey = (w, at, h = 40) => {
  const data = Buffer.alloc(w * h * 4, 255);
  for (let i = 0; i < w * h; i += 1) data.fill(at(i % w, Math.floor(i / w)), i * 4, i * 4 + 3);
  return lightOf({ width: w, height: h, data }, { x: 0, y: 0, w, h });
};
/** Chance that is the same at every run (mulberry32): a whole number from 0 to n - 1 for each call. */
const chance = (seed) => {
  let a = seed >>> 0;
  return (n) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
  };
};
/**
 * Each answer was reckoned before the first run (out/work/film/NOTES.md, Dec 15): [tenth, weight, share], or null for
 * a crop told as `flat`; `within` is how near a reading must come where chance makes the crop (else a billionth).
 */
function selftest() {
  const soft = [0, 0, 0.25, 0.5, 0.75, 1, 1, 0.75, 0.5, 0.25];
  const mid = chance(1), top = chance(2), three = chance(3);
  const speck = (x, y) => (x === 50 && y === 20 ? 1 : x / 99);
  const rows = [
    ['hard stripes, 5 dots wide, 100 across', madeUp(100, (x) => (x % 10 < 5 ? 0 : 1)), [1, 1, 19 / 99]],
    ['the same stripes, each edge over four dots', madeUp(100, (x) => soft[x % 10]), [0.25, 0.25, 79 / 99]],
    ['a flat crop', madeUp(100, () => 0.5), null],
    ['ONE hard edge, 100 across', madeUp(100, (x) => (x < 50 ? 0 : 1)), [39 / 387, 1, 1 / 99]],
    ['ONE hard edge, 400 across', madeUp(400, (x) => (x < 200 ? 0 : 1)), [39 / 1557, 1, 1 / 399]],
    ['hard stripes on the slant, 5 dots wide', madeUp(100, (x, y) => ((x + y) % 10 < 5 ? 0 : 1)), [Math.SQRT2, Math.SQRT2, 772 / 3861]],
    ['flat, grain of 1 or 2 steps of 255, at 128', madeUpGrey(100, () => 128 + mid(3)), null],
    ['flat, grain of 1 or 2 steps of 255, at 253', madeUpGrey(100, () => 253 + top(3)), null],
    ['flat, grain of 3 steps at the top (252, 255)', madeUpGrey(100, () => (three(2) ? 255 : 252)), [Math.SQRT2, 1.207, 0.75], 0.03],
    ['a soft ramp over 100 dots, alone', madeUp(100, (x) => x / 99), [1 / 90, 1 / 90, 0]],
    ['the soft ramp with ONE hard speck', madeUp(100, speck), [0.015663, 0.464624, 3 / 3861], 1e-6],
    ['hard stripes in the dark, display 10 and 40', madeUpGrey(100, (x) => (x % 10 < 5 ? 10 : 40)), null],
  ];
  const said = (v) => (v === null ? 'flat (no number)'.padEnd(20) : v.map((n) => n.toFixed(4)).join(' ').padEnd(20));
  let wrong = 0;
  console.log(`  ${'the made-up crop'.padEnd(46)} ${'reads: tenth weight share'.padEnd(26)} ${'reckoned'.padEnd(20)}`);
  for (const [name, crop, reckoned, within = 1e-9] of rows) {
    const r = readingsOf(crop);
    const got = r ? [r.tenth, r.weight, r.share] : null;
    const same = got === null || reckoned === null ? got === reckoned : got.every((v, i) => Math.abs(v - reckoned[i]) <= (i === 0 && within > 1e-6 ? 1e-9 : within));
    if (!same) wrong += 1;
    console.log(`  ${name.padEnd(46)} ${said(got).padEnd(26)} ${said(reckoned)} ${same ? 'as reckoned' : 'NOT AS RECKONED'}${within > 1e-6 ? ` (weight and share within ${within})` : ''}`);
  }
  console.log(wrong ? `sharp-4k selftest: RED, ${wrong} of ${rows.length} not as reckoned` : `sharp-4k selftest: green, ${rows.length} of ${rows.length} as reckoned`);
  process.exitCode = wrong ? 1 : 0;
}

if (has('selftest')) selftest();
else if (has('table')) table();
else await take();
