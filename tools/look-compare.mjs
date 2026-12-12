#!/usr/bin/env node
// npm run look:compare -- [--only t1c,m1] [--in out/work/look/views] [--out out/work/look/compare]
// Sets each study view beside its approved picture in one image, 1600 px on the long edge: the approved picture
// first (left, or on top for upright pictures), ours second, each with its name. JPEG, for a report.
// The approved pictures are read and never written.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { root } from './lib/load-ts.mjs';
import { NEAR_TERM_VIEWS, TERM_VIEWS, VIEWS } from './look-views.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const only = arg('only', null)?.split(',');
const from = arg('in', join(root, 'out', 'work', 'look', 'views'));
const dir = arg('out', join(root, 'out', 'work', 'look', 'compare'));
const LONG = 1600;
mkdirSync(dir, { recursive: true });

const browser = await chromium.launch({ channel: 'chromium' });
try {
  const page = await browser.newPage();
  // With --only terms: the pictures of the parts of the needles' light (npm run look:views -- --only terms).
  // With --only near-terms: the same parts with every shoot drawn with its real needles.
  const nearTerms = only?.includes('near-terms');
  const terms = nearTerms || only?.includes('terms');
  for (const v of nearTerms ? NEAR_TERM_VIEWS : terms ? TERM_VIEWS : VIEWS) {
    if (only && !terms && !only.includes(v.id)) continue;
    if (!only && v.asked) continue;
    const ours = join(from, `${v.id}.png`);
    const approved = join(root, 'references', 'approved', `${v.key}.jpg`);
    if (!existsSync(ours)) { console.log(`${v.id}: no picture yet (npm run look:views)`); continue; }
    const data = await page.evaluate(async ({ a, b, labels, LONG }) => {
      const load = (src) => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
      const [left, right] = await Promise.all([load(a), load(b)]);
      const wide = left.width >= left.height;
      // Two cells of one size, side by side for wide pictures and for upright ones alike; the long edge is 1600.
      const cellW = Math.floor((LONG - 12) / 2);
      const cellH = Math.round((cellW * left.height) / left.width);
      const bar = 28;
      const c = document.createElement('canvas');
      c.width = LONG;
      c.height = Math.min(LONG, cellH + bar);
      const k = (c.height - bar) / cellH;
      const g = c.getContext('2d');
      g.fillStyle = '#15161a';
      g.fillRect(0, 0, c.width, c.height);
      g.imageSmoothingQuality = 'high';
      const w = Math.round(cellW * k);
      const h = c.height - bar;
      const gap = Math.round((LONG - 2 * w) / 3);
      const fit = (img, x) => {
        // Ours is cropped to the approved picture's shape about its centre, if the two differ.
        const want = left.width / left.height;
        let sw = img.width;
        let sh = img.height;
        if (sw / sh > want) sw = sh * want; else sh = sw / want;
        g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, bar, w, h);
      };
      fit(left, gap);
      fit(right, gap * 2 + w);
      g.fillStyle = '#d8d8dc';
      g.textBaseline = 'middle';
      // A label too long for its half is set smaller until it fits, so the lamps are named whole.
      const say = (label, x) => {
        let size = 15;
        g.font = `${size}px sans-serif`;
        while (size > 9 && g.measureText(label).width > w - 8) { size -= 1; g.font = `${size}px sans-serif`; }
        g.fillText(label, x, bar / 2);
      };
      say(labels[0], gap + 4);
      say(labels[1], gap * 2 + w + 4);
      void wide;
      return c.toDataURL('image/jpeg', 0.88);
    }, {
      a: 'data:image/jpeg;base64,' + readFileSync(approved).toString('base64'),
      b: 'data:image/png;base64,' + readFileSync(ours).toString('base64'),
      labels: [`approved ${v.key}`, `ours: ${v.id} (${v.note})`],
      LONG,
    });
    const file = join(dir, `${v.id}-beside-${v.key}.jpg`);
    writeFileSync(file, Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'));
    console.log(file.slice(root.length + 1));
  }
} finally {
  await browser.close();
}
