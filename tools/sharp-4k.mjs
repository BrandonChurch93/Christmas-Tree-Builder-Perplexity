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
// KNOWN OF THE MEASURE: grain and a flicker of single dots raise it as an edge does.
//
// FLAT (decisions (652) and (653)): a crop whose 5th and 95th hundredth, read in display values, lie fewer than 12
// steps of 255 apart is told as `flat` and gets no number. Only this test is in display values; the readings stay in
// linear light over the crop's own span. Each crop's span prints beside its readings, in steps of 255.
// THE 12 IS MEASURED ON PREVIEWS: two preview takes of ours (960 by 540, 4 samples) and the approved only as grids
// brought down 2.5 times. Its ground: twice the widest grain alone read there (6.01, a bright ceiling; the dark door
// 3.0 to 4.1), in whole steps; a plain wall that reads its grain (11.9) falls under it; the lowest unit of the table
// read (the dark books, 19.0) stands 7 steps above it. One count for all three columns until the first take at the
// screen's dots says otherwise: the grain is read again there by --read.
// WHAT THE SPAN DOES NOT SEE: a line that fills under a twentieth of its crop never reaches the 5th and 95th
// hundredth, so a dark door with its panel lines (span 6.00) is told flat; no row of the table is such a crop.
// THIN: a crop that is let in and spans fewer than 60 steps is marked `thin`, its readings printed beside the mark.
// THE 60 IS REASONED: by the tool's own rule an edge is a step of at least a tenth of the span, so a grain that
// reaches 6 steps can count as an edge wherever the span is under 60; such a crop may read its grain, not its edges.
// Where either crop of a pair is thin, `ours over approved` carries the mark too. No cure of this is built.
// THE READING BY WEIGHT HAS NO TOP: the steps are set against the 5th-to-95th span, so a few dots that step beyond
// it (a lamp, a knob) lift it far over 1.41: 18.8 was read on a dark door with its knobs (a preview take, Dec 15).
// SPECKS: a reading carried by fewer edge dots than one edge crossing the crop would carry (the crop's shorter side
// less one, the steps along it) is marked `specks`, the reading printed beside the mark.
// GLINTS (decision (660)): a crop that is let in and reads over 1.41 by the tenth or by weight is marked `glints`:
// 1.41 (the square root of two) is the tool's own top for a true edge, one on the slant, so a reading over it comes
// of a few bright dots that step beyond the crop's span. The pair carries the mark where either crop has it.
// NO EDGE (decision (655)): a crop that is let in and has no edge dot at all is marked `no edge`, not specks: its
// readings are of a slope. Where either crop of a pair carries it, `ours over approved` carries it too.
// FEW EDGES READ AS SOFT (tried by --selftest): the tenth is a tenth of all the crop's dots, so where edges fill less
// of it the mean takes in dots with no step: ONE hard edge alone reads 0.10 in a crop 100 dots across and 0.025 in one
// 400 across, not 1. `ours over approved` is fair only where both crops hold a like share of edge. An edge on the slant
// steps both ways at once and reads up to 1.41.
// SPECKS READ AS HARD BY WEIGHT (tried by --selftest): one hard speck in a soft ramp of 4,000 dots lifts the reading
// by weight from 0.011 to 0.46 and the tenth from 0.011 to 0.016; its share of edge is 3 dots. The two readings fail
// in opposite ways, which is why both print.
// BEFORE (652) THE FLOOR WAS IN LINEAR LIGHT (0.02): hard stripes in the dark (display 10 and 40) were told flat and
// a grain of three steps at the top was let in. By steps of 255 the first are let in (and thin) and the second is flat.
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
//   node tools/sharp-4k.mjs --side rest --views first --settle one   one frame at the count after the view is set, read in that frame
//   The log names each step with the tool's clock (view set, frame handed over, frame DRAWN, READ BEGUN): a cut names its step.
//   node tools/sharp-4k.mjs --approved   the approved pictures as PNG files, in a blank page (seconds)
//   node tools/sharp-4k.mjs --approved   the approved copies alone, in a blank page (seconds)
//   node tools/sharp-4k.mjs --selftest   no browser: the measure on made-up crops, each answer reckoned beforehand
//   node tools/sharp-4k.mjs --read file.png --boxes "name=l,t,r,b;name=l,t,r,b"   no browser: one kept PNG by boxes, each one's span and what it would read with no floor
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
const FLAT_STEPS = 12;
const THIN_STEPS = 60;
/** The tool's own top for a true edge: one on the slant, the square root of two, with a hair for the sums. */
const TOP = Math.SQRT2 * (1 + 1e-9);
const EDGE = 0.1;

// ---------------------------------------------------------------- the picture's arithmetic (no browser)

/** Light of a dot, linear, from its three display values (the sRGB curve; Rec. 709 weights). */
const LINEAR = Float64Array.from({ length: 256 }, (_, v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
/** A light back as a display value, 0 to 255 (the same curve the other way). */
const displayOf = (l) => 255 * (l <= 0.0031308 ? 12.92 * l : 1.055 * Math.pow(l, 1 / 2.4) - 0.055);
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
 * The readings of a crop, or null for one too small to hold an edge. span: how many steps of 255 apart its 5th and
 * its 95th hundredth lie, in display values. flat: that span is under `floor` steps, and no reading is given.
 * Else tenth (the measure of the tool's head), weight (each step counted by its own square), share (of the crop's
 * dots that carry an edge, a step of at least EDGE of the span of light), edges (their count) and specks (fewer edge
 * dots than the grid of steps is long on its shorter side: fewer than one edge that crosses the crop would carry)
 * glints (a reading over the top for a true edge), noEdge (let in, and no edge dot at all) and thin (let in, and its span under THIN_STEPS: it may read its grain).
 */
export function readingsOf(crop, floor = FLAT_STEPS) {
  if (crop.w < 8 || crop.h < 8) return null;
  const sorted = Float64Array.from(crop.light).sort();
  const low = sorted[Math.floor(0.05 * (sorted.length - 1))], high = sorted[Math.floor(0.95 * (sorted.length - 1))];
  const span = high - low;
  const span255 = Math.round((displayOf(high) - displayOf(low)) * 1e6) / 1e6;
  if (!(span255 >= floor) || !(span > 0)) return { span: span255, flat: true, thin: false, tenth: null, weight: null, share: null, edges: 0, specks: false, noEdge: false, glints: false };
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
  const tenth = sum / (steps.length - from) / span, weight = squares > 0 ? cubes / squares / span : 0;
  return {
    span: span255, flat: false, tenth, weight, share: edges / steps.length, edges,
    specks: edges > 0 && edges < Math.min(crop.w, crop.h) - 1, noEdge: edges === 0, thin: span255 < THIN_STEPS, glints: tenth > TOP || weight > TOP,
  };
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

// The approved pictures as PNG files, once: a page reads a JPEG, node does not. In a BLANK page of a browser of
// their own, before the app is opened: a page that draws at 4K answers once a frame, and each copy asked of it
// waited minutes (MEASURED Dec 16: 360 s and 300 s a copy, and the sitting was cut at its cap before any view).
async function writeApproved() {
  const boxes = JSON.parse(readFileSync(boxesFile, 'utf8'));
  const names = new Set();
  for (const v of Object.values(boxes.views)) for (const u of Object.values(v.units)) if (u.approved) names.add(u.approved);
  const missing = [...names].filter((name) => !existsSync(join(outDir, `approved-${name.replace(/\.\w+$/, '')}.png`)));
  if (!missing.length) return 0;
  mkdirSync(outDir, { recursive: true });
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ channel: 'chromium' });
  try {
    const page = await browser.newPage();
    for (const name of missing) {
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
      writeFileSync(join(outDir, `approved-${name.replace(/\.\w+$/, '')}.png`), Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
    }
  } finally {
    await browser.close();
  }
  return missing.length;
}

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
  const copied = await writeApproved();
  if (copied) console.log(`  ${copied} approved cop${copied === 1 ? 'y' : 'ies'} written`);
  const began = Date.now();
  const query = `scene=blockout&level=${level}&still=${count}${look ? `&look=${look}` : ''}`;
  const cap = await openCapture({ query, viewport: { width, height }, mode: 'live', url: arg('url', null), ratio });
  try {
    const page = cap.page;
    await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: waitMs });
    const loaded = (Date.now() - began) / 1000;
    // What the page says of its own steps, told with this tool's clock as it is said: a sitting cut at its cap names
    // the step it fell in (Dec 16: a cut in the read step left a log that did not say so).
    const step = { name: 'loaded', at: Date.now() };
    const stepIs = (name) => { step.name = name; step.at = Date.now(); console.log(`  step, ${((Date.now() - began) / 1000).toFixed(0)} s after the start: ${name}`); };
    page.on('console', (m) => { const t = m.text(); if (t.startsWith('CTB-PROOF ')) stepIs(t.slice(10)); });
    console.log(`  loaded in ${loaded.toFixed(0)} s`);
    for (const view of views) {
      const t0 = Date.now();
      // --settle one (the lead's (669) 4, for this proof alone): ONE frame at the side's count after the view is set,
      // and the picture read in that same frame's callback. All in one asking: a page that draws at 4K answers once a
      // frame, and each asking more would cost a frame (about 300 s at rest). The pins and the film keep their own rule.
      const one = arg('settle', 'three') === 'one';
      let asked, settled, read;
      if (one) {
        const watch = setInterval(() => console.log(`  ... ${view} ${side}, ${((Date.now() - t0) / 1000).toFixed(0)} s: in the step "${step.name}" for ${((Date.now() - step.at) / 1000).toFixed(0)} s`), 30000);
        const got = await page.evaluate(({ closer, turn, n, timeout, glass }) => new Promise((done) => {
          const api0 = window.__CTB;
          api0.setView({ ...(api0.info().view ?? {}), lightsOut: false, photo: false, selected: null, turn, tilt: 0, closer });
          const asked = api0.info().view;
          const start = performance.now();
          let frames = 0;
          const seen = [];
          // FRAMES DRAWN, not frames handed over: a mark laid in the drawing's own queue behind each frame says when the
          // drawing process has done with it. Only for telling here: the read below waits for the frame by its nature.
          let gl = null;
          try { gl = document.querySelector('canvas')?.getContext('webgl2') ?? null; if (gl && !gl.fenceSync) gl = null; } catch { gl = null; }
          const marks = [];
          let drawn = 0, said = 0;
          const poll = () => {
            if (!gl) return;
            try {
              while (marks.length && gl.getSyncParameter(marks[0].s, gl.SYNC_STATUS) === gl.SIGNALED) {
                const f = marks.shift();
                gl.deleteSync(f.s);
                drawn += 1;
                console.log(`CTB-PROOF frame ${f.k} DRAWN ${Math.round(performance.now() - f.t)} ms after it was handed over (${f.now} samples)`);
              }
            } catch { gl = null; }
          };
          const timer = setInterval(poll, 250);
          console.log(`CTB-PROOF view set; frames drawn ${gl ? 'can be told (marks in the queue)' : 'CANNOT be told from this page'}`);
          const tick = () => {
            frames += 1;
            const now = document.getElementById('app')?.dataset.samples ?? null;
            if (gl) try { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); marks.push({ s, k: frames, t: performance.now(), now }); } catch { gl = null; }
            if (performance.now() - said >= 1000) { said = performance.now(); console.log(`CTB-PROOF frame ${frames} handed over, the page says ${now} samples`); }
            seen.push([Math.round(performance.now() - start), now]);
            // A callback that comes under a second after the view was set is not a frame drawn after it.
            const at = now === String(n) && performance.now() - start >= 1000;
            if (!at && performance.now() - start <= timeout) { requestAnimationFrame(tick); return; }
            clearInterval(timer);
            poll();
            const finish = (read) => done({ asked, settled: at, frames, seen, read, drawn, drawnKnown: gl !== null, left: marks.length });
            console.log(`CTB-PROOF READ BEGUN at frame ${frames}: ${gl ? `${drawn} frame(s) drawn, ${marks.length} still in the queue` : 'frames drawn not known'}`);
            const api = window.__CTB, info = api.info(), line = document.getElementById('hud-drawn'), canvas = document.querySelector('canvas');
            const places = (info.design?.ornaments ?? []).map((o) => { const p = api.place(o.at); return p ? { at: o.at, x: p.x, y: p.y, r: p.r, ball: glass.includes(o.design), design: o.design ?? null, finish: o.finish ?? null, size: o.size ?? null } : null; }).filter(Boolean);
            finish({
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
          };
          requestAnimationFrame(tick);
        }), { closer: VIEWS[view].closer, turn, n: count, timeout: waitMs, glass });
        clearInterval(watch);
        ({ asked, settled, read } = got);
        console.log(`  the asking ended ${((Date.now() - step.at) / 1000).toFixed(0)} s after the step "${step.name}"`);
        read.said.frames = got.frames;
        read.said.drawn = got.drawnKnown ? got.drawn : null;
        read.said.leftInQueue = got.drawnKnown ? got.left : null;
        read.said.seen = got.seen;
        console.log(`  SETTLED BY ONE FRAME: ${got.frames} frame(s) went by after the view was set; the page said, ms and samples: ${got.seen.map((q) => q.join(' ')).join('; ')}`);
      } else {
        asked = await page.evaluate(({ closer, turn }) => {
          const api = window.__CTB;
          api.setView({ ...(api.info().view ?? {}), lightsOut: false, photo: false, selected: null, turn, tilt: 0, closer });
          return api.info().view;
        }, { closer: VIEWS[view].closer, turn });
        // Three frames in a row drawn with the side's count, after two frames have gone by (the page's loop has seen the view).
        // What the page says of itself each half minute, so that a sitting cut at its cap tells what it had reached.
        const watch = setInterval(() => { page.evaluate(() => document.getElementById('app')?.dataset.samples ?? null).then((n) => console.log(`  ... ${view} ${side}, ${((Date.now() - t0) / 1000).toFixed(0)} s: the page says ${n} sample(s)`)).catch(() => {}); }, 30000);
        // The rule counts frames DRAWN where the page can tell them (a mark in the drawing's own queue behind each
        // frame), and frames handed over only where it cannot: then the log says so, and the read has its own clock.
        stepIs('settling');
        settled = await page.evaluate(({ n, timeout }) => new Promise((done) => {
          const start = performance.now();
          let frames = 0, run = 0, over = false, said = 0;
          let gl = null;
          try { gl = document.querySelector('canvas')?.getContext('webgl2') ?? null; if (gl && !gl.fenceSync) gl = null; } catch { gl = null; }
          const marks = [];
          const end = (ok) => { if (over) return; over = true; clearInterval(timer); done(ok); };
          const count = (ok) => { run = ok ? run + 1 : 0; if (run >= 3) end(true); };
          const poll = () => {
            if (!gl || over) return;
            try {
              while (!over && marks.length && gl.getSyncParameter(marks[0].s, gl.SYNC_STATUS) === gl.SIGNALED) {
                const f = marks.shift();
                gl.deleteSync(f.s);
                console.log(`CTB-PROOF frame ${f.k} DRAWN ${Math.round(performance.now() - f.t)} ms after it was handed over (${f.now} samples)`);
                if (f.k > 2) count(f.now === String(n));
              }
            } catch { gl = null; }
          };
          const timer = setInterval(poll, 250);
          console.log(`CTB-PROOF settling by ${gl ? 'frames DRAWN (marks in the queue)' : 'frames HANDED OVER: this page cannot tell frames drawn'}`);
          const tick = () => {
            if (over) return;
            frames += 1;
            const now = document.getElementById('app')?.dataset.samples ?? null;
            let marked = false;
            if (gl) try { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); marks.push({ s, k: frames, t: performance.now(), now }); marked = true; } catch { gl = null; }
            if (performance.now() - said >= 1000) { said = performance.now(); console.log(`CTB-PROOF frame ${frames} handed over, the page says ${now} samples`); }
            if (!marked && frames > 2) count(now === String(n));
            if (over) return;
            if (performance.now() - start > timeout) end(false); else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }), { n: count, timeout: waitMs });
        clearInterval(watch);
        // The canvas as the page's own loop has just drawn it: read in a frame callback queued behind the loop's own.
        stepIs('READ BEGUN (its own asking)');
        read = await page.evaluate((glass) => new Promise((done) => requestAnimationFrame(() => {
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
      }
      const file = join(outDir, `${view}-${side}.png`);
      const bytes = Buffer.from(read.png.slice(read.png.indexOf(',') + 1), 'base64');
      writeFileSync(file, bytes);
      const pic = decodePng(bytes);
      let lit = 0;
      for (let p = 0; p < pic.data.length; p += 4 * 997) lit += pic.data[p] + pic.data[p + 1] + pic.data[p + 2];
      if (!one) console.log(`  the read ended ${((Date.now() - step.at) / 1000).toFixed(0)} s after it began`);
      const said = { ...read.said, view: asked, viewNow: read.said.view, side, wanted: count, settled, settledBy: one ? 'one frame' : 'three frames in a row after two', level, query, url: arg('url', null), picture: [pic.width, pic.height], empty: lit === 0, loadedSeconds: loaded, seconds: (Date.now() - t0) / 1000, faults: cap.errors.slice(0, 20) };
      writeFileSync(join(outDir, `${view}-${side}.json`), JSON.stringify(said, null, 1));
      console.log(`${view} ${side}: ${pic.width} by ${pic.height}, samples ${said.samples} (wanted ${count}, ${settled ? 'settled' : 'NOT SETTLED in the wait'}), ${said.seconds.toFixed(0)} s after a load of ${loaded.toFixed(0)} s${said.empty ? ', THE PICTURE IS EMPTY' : ''}`);
      console.log(`  drawn at: ${said.review ? `level ${said.review.level}, canvas ${said.review.canvas}, ratio ${said.review.ratio} (the review line)` : `no review line on this page; canvas ${said.canvas?.join('x')}, window ${said.window.join('x')}, device ratio ${said.devicePixelRatio}, level asked ${level}`}`);
      if (said.empty || !settled || String(said.samples) !== String(count)) process.exitCode = 1;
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
      console.log(`\n${view} view, ${side === 'rest' ? 'at rest' : 'while the tree turns (a one-sample frame)'}: ${ours.width} by ${ours.height}, drawn with ${said.samples} sample(s)${said.settledBy === 'one frame' ? '. SETTLED BY ONE FRAME at the count after the view was set (this proof alone; not the rule of the pins)' : ''}`);
      console.log(`  drawn at: ${said.review ? `level ${said.review.level}, canvas ${said.review.canvas}, ratio ${said.review.ratio} (the review line)` : `no review line; canvas ${said.canvas?.join('x')}, window ${said.window.join('x')}, device ratio ${said.devicePixelRatio}, level asked ${said.level}`}`);
      console.log(`  each crop four numbers: by the tenth, by weight, the share of its dots that carry an edge (a step of at least a tenth of its span), and its span in steps of 255`);
      console.log(`  flat: a span under ${FLAT_STEPS} steps, no reading. thin: let in, under ${THIN_STEPS} steps, may read its grain. specks: fewer edge dots than one crossing edge carries. no edge: let in, no edge dot at all. glints: a reading over 1.41, the top for a true edge. native is ours at the screen's own dots.`);
      console.log(`  ${'unit'.padEnd(18)} ${'native'.padEnd(21)} | ${'ours, like scale'.padEnd(21)} | ${'approved, like scale'.padEnd(21)} | ${'ours over approved'.padEnd(33)} | dots across (ours, approved, like)  the approved picture  marks`);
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
        const four = (r) => (!r ? '  -     -     -     -' : `${r.flat ? ' flat    -     -  ' : `${num(r.tenth)} ${num(r.weight)} ${num(r.share)}`} ${r.span.toFixed(0).padStart(3)}`);
        const over = (k) => (a && b && !a.flat && !b.flat && b[k] > 0 ? (a[k] / b[k]).toFixed(2) : ' -  ');
        const pair = a && b && !a.flat && !b.flat ? [a.thin || b.thin ? 'thin' : '', a.noEdge || b.noEdge ? 'no edge' : '', a.glints || b.glints ? 'glints' : ''].filter(Boolean).join(', ') : '';
        const marksOf = (name, r) => (r && !r.flat ? [r.thin ? `${name} thin` : '', r.specks ? `${name} specks` : '', r.noEdge ? `${name} no edge` : '', r.glints ? `${name} glints` : ''] : []);
        const marks = [...marksOf('native', native), ...marksOf('ours', a), ...marksOf('approved', b)].filter(Boolean).join(', ');
        console.log(`  ${unit.padEnd(18)} ${four(native)} | ${four(a)} | ${four(theirs ? b : null)} | ${over('tenth').padStart(5)} ${over('weight').padStart(5)} ${pair.padEnd(21)} | ${mine.w}, ${theirs ? theirs.w : '-'}, ${like}`.padEnd(142) + ` ${u.approved ?? 'none'}${u.ours ? '' : ' (our box by rule)'}${marks ? `  ${marks}` : ''}`);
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
 * Each answer was reckoned before the first run (out/work/film/NOTES.md, Dec 15). A row: the crop, its readings
 * [tenth, weight, share] or null for a crop told as `flat`, its span in steps of 255, its marks; `within` is how near
 * weight and share must come where chance makes the crop, and the span where it was reckoned to two places.
 */
function selftest() {
  const soft = [0, 0, 0.25, 0.5, 0.75, 1, 1, 0.75, 0.5, 0.25];
  const draw = [1, 2, 3, 4, 5, 6].map((seed) => chance(seed));
  const speck = (x, y) => (x === 50 && y === 20 ? 1 : x / 99);
  const grain = [Math.SQRT2, 1.207, 0.75];
  const rows = [
    ['hard stripes, 5 dots wide, 100 across', madeUp(100, (x) => (x % 10 < 5 ? 0 : 1)), [1, 1, 19 / 99], 255, ''],
    ['the same stripes, each edge over four dots', madeUp(100, (x) => soft[x % 10]), [0.25, 0.25, 79 / 99], 255, ''],
    ['a flat crop', madeUp(100, () => 0.5), null, 0, ''],
    ['ONE hard edge, 100 across', madeUp(100, (x) => (x < 50 ? 0 : 1)), [39 / 387, 1, 1 / 99], 255, ''],
    ['ONE hard edge, 400 across', madeUp(400, (x) => (x < 200 ? 0 : 1)), [39 / 1557, 1, 1 / 399], 255, ''],
    ['hard stripes on the slant, 5 dots wide', madeUp(100, (x, y) => ((x + y) % 10 < 5 ? 0 : 1)), [Math.SQRT2, Math.SQRT2, 772 / 3861], 255, ''],
    ['grain of 1 or 2 steps of 255, at 128', madeUpGrey(100, () => 128 + draw[0](3)), null, 2, ''],
    ['grain of 1 or 2 steps of 255, at 253', madeUpGrey(100, () => 253 + draw[1](3)), null, 2, ''],
    ['grain of 3 steps, at 128 (128, 131)', madeUpGrey(100, () => (draw[2](2) ? 131 : 128)), null, 3, ''],
    ['grain of 3 steps, at the top (252, 255)', madeUpGrey(100, () => (draw[3](2) ? 255 : 252)), null, 3, ''],
    ['grain of 16 steps, at 128 (128, 144)', madeUpGrey(100, () => (draw[4](2) ? 144 : 128)), grain, 16, 'thin', 0.03],
    ['grain of 16 steps, at the top (239, 255)', madeUpGrey(100, () => (draw[5](2) ? 255 : 239)), grain, 16, 'thin', 0.03],
    ['a soft ramp over 100 dots, alone', madeUp(100, (x) => x / 99), [1 / 90, 1 / 90, 0], 192.62, 'no edge', 0.05],
    ['the soft ramp with ONE hard speck', madeUp(100, speck), [0.015663, 0.464624, 3 / 3861], 193.79, 'specks', 0.05],
    ['hard stripes in the dark, display 10 and 40', madeUpGrey(100, (x) => (x % 10 < 5 ? 10 : 40)), [1, 1, 19 / 99], 30, 'thin'],
    ['stripes of light 0.05 and 0.3, 5 dots wide', madeUp(100, (x) => (x % 10 < 5 ? 0.05 : 0.3)), [1, 1, 19 / 99], 85.69, '', 0.05],
    ['the same with ONE column of glints', madeUp(100, (x) => (x === 52 ? 1 : x % 10 < 5 ? 0.05 : 0.3)), [1.564341, 2.688888, 21 / 99], 85.69, 'glints', 0.05],
  ];
  const said = (v, span, marks) => `${v === null ? 'flat'.padEnd(20) : v.map((n) => n.toFixed(4)).join(' ')} ${span.toFixed(2).padStart(6)} ${marks.padEnd(12)}`;
  let wrong = 0;
  console.log(`  ${'the made-up crop'.padEnd(44)} ${'reads: tenth weight share, span, marks'.padEnd(41)} reckoned`);
  for (const [name, crop, reckoned, span, marks, within = 0] of rows) {
    const r = readingsOf(crop);
    const got = r.flat ? null : [r.tenth, r.weight, r.share];
    const gotMarks = [r.thin ? 'thin' : '', r.specks ? 'specks' : '', r.noEdge ? 'no edge' : '', r.glints ? 'glints' : ''].filter(Boolean).join(', ');
    // The tenth is always reckoned whole; weight and share, and the span, only as near as `within` where it is given.
    const near = (v, i) => Math.abs(v - reckoned[i]) <= (i === 0 || !within || within === 0.05 ? 2e-6 : within);
    const same = (got === null || reckoned === null ? got === reckoned : got.every(near)) && Math.abs(r.span - span) <= (within === 0.05 ? 0.05 : 1e-6) && gotMarks === marks;
    if (!same) wrong += 1;
    console.log(`  ${name.padEnd(44)} ${said(got, r.span, gotMarks)} ${said(reckoned, span, marks)} ${same ? 'as reckoned' : 'NOT AS RECKONED'}`);
  }
  console.log(wrong ? `sharp-4k selftest: RED, ${wrong} of ${rows.length} not as reckoned` : `sharp-4k selftest: green, ${rows.length} of ${rows.length} as reckoned`);
  process.exitCode = wrong ? 1 : 0;
}

// ---------------------------------------------------------------- one kept PNG read by boxes (no browser)

/** `--read file.png --boxes "name=l,t,r,b;name=l,t,r,b"`: each box's span in steps of 255, and what it reads with no floor at all. */
function readBoxes() {
  const file = arg('read');
  const picture = decodePng(readFileSync(file));
  console.log(`${file}: ${picture.width} by ${picture.height}`);
  console.log(`  ${'box'.padEnd(28)} ${'dots'.padEnd(9)} ${'span'.padStart(6)}  with no floor: tenth weight share, edge dots`);
  for (const part of String(arg('boxes', 'whole=0,0,1,1')).split(';')) {
    const [name, at] = part.split('=');
    const dots = dotsOf(at.split(',').map(Number), picture.width, picture.height);
    const r = readingsOf(lightOf(picture, dots), 0);
    const said = !r ? 'too small' : r.flat ? 'no span at all' : `${r.tenth.toFixed(3)} ${r.weight.toFixed(3)} ${r.share.toFixed(3)}, ${r.edges}${r.specks ? ' specks' : ''}${r.noEdge ? ' no edge' : ''}${r.glints ? ' glints' : ''}${r.span < FLAT_STEPS ? `  (flat: under ${FLAT_STEPS})` : r.thin ? '  (thin)' : ''}`;
    console.log(`  ${name.padEnd(28)} ${`${dots.w}x${dots.h}`.padEnd(9)} ${(r ? r.span.toFixed(2) : '-').padStart(6)}  ${said}`);
  }
}

if (has('read')) readBoxes();
else if (has('selftest')) selftest();
else if (has('table')) table();
else if (has('approved')) console.log(`${await writeApproved()} approved copies written`);
else await take();
