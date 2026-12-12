#!/usr/bin/env node
// npm run room:compare -- [--only hero,hearth] [--in out/work/rooms/views] [--out out/work/rooms/compare]
// Sets each study view of the room beside its approved picture in one image, 1600 px on the long edge: the approved
// picture first (left), ours second, each with its name. A close view stands beside the part of the approved
// picture it looks at. JPEG, for a report. The approved pictures are read and never written.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { root } from './lib/load-ts.mjs';
import { VIEWS } from './room-views.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const only = arg('only', null)?.split(',');
const from = arg('in', join(root, 'out', 'work', 'rooms', 'views'));
const dir = arg('out', join(root, 'out', 'work', 'rooms', 'compare'));
const LONG = 1600;
mkdirSync(dir, { recursive: true });

const browser = await chromium.launch({ channel: 'chromium' });
try {
  const page = await browser.newPage();
  for (const v of VIEWS) {
    if (only && !only.includes(v.id)) continue;
    const ours = join(from, `${v.id}.png`);
    const approved = join(root, 'references', 'approved', `${v.key}.jpg`);
    if (!existsSync(ours)) { console.log(`${v.id}: no picture yet (npm run room:views)`); continue; }
    const data = await page.evaluate(async ({ a, b, labels, crop, LONG }) => {
      const load = (src) => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
      const [left, right] = await Promise.all([load(a), load(b)]);
      // The part of the approved picture that is shown, in its own pixels.
      const part = { x: crop[0] * left.width, y: crop[1] * left.height, w: (crop[2] - crop[0]) * left.width, h: (crop[3] - crop[1]) * left.height };
      const want = part.w / part.h;
      const bar = 28;
      // Two cells of one shape side by side; the long edge of the whole image is 1600.
      let cellW = Math.floor((LONG - 12) / 2);
      let cellH = Math.round(cellW / want);
      if (cellH + bar > LONG) { cellH = LONG - bar; cellW = Math.round(cellH * want); }
      const c = document.createElement('canvas');
      c.width = Math.max(cellH + bar >= LONG ? cellW * 2 + 12 : LONG, 2);
      c.height = cellH + bar;
      const g = c.getContext('2d');
      g.fillStyle = '#15161a';
      g.fillRect(0, 0, c.width, c.height);
      g.imageSmoothingQuality = 'high';
      const gap = Math.round((c.width - 2 * cellW) / 3);
      g.drawImage(left, part.x, part.y, part.w, part.h, gap, bar, cellW, cellH);
      // Ours is cut to the same shape about its centre, if the two differ.
      let sw = right.width;
      let sh = right.height;
      if (sw / sh > want) sw = sh * want; else sh = sw / want;
      g.drawImage(right, (right.width - sw) / 2, (right.height - sh) / 2, sw, sh, gap * 2 + cellW, bar, cellW, cellH);
      g.fillStyle = '#d8d8dc';
      g.font = '15px sans-serif';
      g.textBaseline = 'middle';
      g.fillText(labels[0], gap + 4, bar / 2, cellW - 8);
      g.fillText(labels[1], gap * 2 + cellW + 4, bar / 2, cellW - 8);
      return c.toDataURL('image/jpeg', 0.88);
    }, {
      a: 'data:image/jpeg;base64,' + readFileSync(approved).toString('base64'),
      b: 'data:image/png;base64,' + readFileSync(ours).toString('base64'),
      labels: [`approved ${v.key}${v.crop ? ' (part)' : ''}`, `ours: ${v.id} (${v.note})`],
      crop: v.crop ?? [0, 0, 1, 1],
      LONG,
    });
    const file = join(dir, `${v.id}-beside-${v.key}.jpg`);
    writeFileSync(file, Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'));
    console.log(file.slice(root.length + 1));
  }
} finally {
  await browser.close();
}
