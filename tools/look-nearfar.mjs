// Near against far on one part of the crown: the view near-lit (the lamp's side of the 6 ft crown, real needles) and
// the view far-lit (the same lens and lamps on a picture so small that every shoot is drawn as a far shoot, as it
// is from where near turns to far). The near picture is brought down to the far picture's size, so both show the
// same places, and the brightness of the places of crown is read off both.
//
// npm run look:nearfar     after npm run look:views -- --only near-lit,far-lit
//
// line   near, far   brightness at 5 25 50 75 95 percent over the places of crown (lit, and greener than the paper)
// line   far over near   the middle and the 95 percent of far as shares of near's (1.00 is the same)
// line   colour      the mean colour of the middle tenth and of the brightest twentieth, near and far
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { root } from './lib/load-ts.mjs';

const at = (id) => join(root, 'out', 'work', 'look', 'views', `${id}.png`);
for (const id of ['near-lit', 'far-lit']) {
  if (!existsSync(at(id))) { console.error(`look:nearfar: no picture at ${at(id)} (npm run look:views -- --only near-lit,far-lit first)`); process.exit(1); }
}
const src = Object.fromEntries(['near-lit', 'far-lit'].map((id) => [id, 'data:image/png;base64,' + readFileSync(at(id)).toString('base64')]));

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const lines = await page.evaluate(async (src) => {
    const load = (from) => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = from; });
    const far = await load(src['far-lit']);
    const near = await load(src['near-lit']);
    const W = far.width;
    const H = far.height;
    const read = (img) => {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const g = c.getContext('2d', { willReadFrequently: true });
      // The near picture is brought down in steps of a half, so each place is the mean of the places it covers.
      let from = img;
      let w = img.width;
      let h = img.height;
      while (w / 2 >= W) {
        const s = document.createElement('canvas');
        s.width = Math.round(w / 2); s.height = Math.round(h / 2);
        s.getContext('2d').drawImage(from, 0, 0, s.width, s.height);
        from = s; w = s.width; h = s.height;
      }
      g.drawImage(from, 0, 0, W, H);
      return g.getImageData(0, 0, W, H).data;
    };
    const out = [];
    const stats = {};
    for (const [name, img] of [['near', near], ['far ', far]]) {
      const d = read(img);
      // The paper is the upper left corner of the picture, where no crown stands.
      const paper = [];
      for (let y = 2; y < Math.round(H * 0.3); y += 1) for (let x = 2; x < Math.round(W * 0.2); x += 1) { const o = (y * W + x) * 4; paper.push(d[o + 1] - d[o + 2]); }
      paper.sort((a, b) => a - b);
      const paperGreen = paper[paper.length >> 1];
      const v = [];
      for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
        const o = (y * W + x) * 4;
        if (d[o + 1] - d[o + 2] > paperGreen + 5 && (d[o] + d[o + 1] + d[o + 2]) / 3 > 26) v.push([0.2126 * d[o] + 0.7152 * d[o + 1] + 0.0722 * d[o + 2], d[o], d[o + 1], d[o + 2]]);
      }
      v.sort((a, b) => a[0] - b[0]);
      const pc = (q) => v[Math.min(v.length - 1, Math.floor((v.length * q) / 100))][0];
      const mean = (a, b) => { const s = [0, 0, 0]; for (let i = a; i < b; i += 1) for (let k = 0; k < 3; k += 1) s[k] += v[i][k + 1]; return s.map((t) => Math.round(t / Math.max(1, b - a))); };
      stats[name] = { mid: pc(50), top: pc(95) };
      out.push(`nearfar ${name}  ${[5, 25, 50, 75, 95].map((q) => pc(q).toFixed(1)).join(' / ')} at 5 25 50 75 95 percent; crown is ${((v.length / (W * H)) * 100).toFixed(0)} percent of the picture (${W} by ${H})`);
      out.push(`colour  ${name}  middle tenth ${mean(Math.floor(v.length * 0.45), Math.floor(v.length * 0.55)).join(' ')}; brightest twentieth ${mean(Math.floor(v.length * 0.95), v.length).join(' ')}`);
    }
    out.push(`nearfar far over near  middle ${(stats['far '].mid / stats.near.mid).toFixed(2)}, 95 percent ${(stats['far '].top / stats.near.top).toFixed(2)}  (within a tenth is 0.90 to 1.10)`);
    return out;
  }, src);
  for (const l of lines) console.log(l);
} finally {
  await browser.close();
}
