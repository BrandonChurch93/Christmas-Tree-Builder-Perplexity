// Near against far on one part of the crown: the view near-lit (the lamp's side of the 6 ft crown, real needles) and
// the view far-lit (the same lens and lamps on a picture so small that every shoot is drawn as a far shoot, as it
// is from where near turns to far). The near picture is brought down to the far picture's size, so both show the
// same places, and the brightness of the places of crown is read off both.
//
// npm run look:nearfar     after npm run look:views -- --only near-lit,far-lit,near-mid,far-mid
//
// line   near, far   brightness at 5 25 50 75 95 percent over the places of crown (lit, and greener than the paper)
// line   far over near   the middle, the 95 percent, the neutral share and the crown's cover of far as shares of
//                        near's (1.00 is the same). Printed for the upper crown and for mid crown.
// line   colour      the mean colour of the middle tenth and of the brightest twentieth, near and far, and the
//                    neutral share: the neutral light in the brightest twentieth, as the crown tool splits it
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { root } from './lib/load-ts.mjs';

const at = (id) => join(root, 'out', 'work', 'look', 'views', `${id}.png`);
// The pairs: the upper crown (near-lit, far-lit) and mid crown (near-mid, far-mid). A pair not drawn is passed over.
const pairs = [['upper', 'near-lit', 'far-lit'], ['mid  ', 'near-mid', 'far-mid']].filter(([, n, f]) => existsSync(at(n)) && existsSync(at(f)));
if (pairs.length === 0) { console.error('look:nearfar: no pair of pictures (npm run look:views -- --only near-lit,far-lit,near-mid,far-mid first)'); process.exit(1); }
const data = (id) => 'data:image/png;base64,' + readFileSync(at(id)).toString('base64');

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const [part, nearId, farId] of pairs) {
  const src = { 'near-lit': data(nearId), 'far-lit': data(farId), part };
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
      // The split of the crown tool: the brightest twentieth as the body's colour (the middle tenth's, times a number)
      // plus a neutral light, in linear light, by the best fit over the three colours.
      const lin = (u8) => { const u = u8 / 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
      const exact = (a, b) => { const s = [0, 0, 0]; for (let i = a; i < b; i += 1) for (let k = 0; k < 3; k += 1) s[k] += v[i][k + 1]; return s.map((t) => lin(t / Math.max(1, b - a))); };
      const m = exact(Math.floor(v.length * 0.45), Math.floor(v.length * 0.55));
      const t = exact(Math.floor(v.length * 0.95), v.length);
      const mm = m[0] * m[0] + m[1] * m[1] + m[2] * m[2];
      const m1 = m[0] + m[1] + m[2];
      const mt = m[0] * t[0] + m[1] * t[1] + m[2] * t[2];
      const t1 = t[0] + t[1] + t[2];
      const body = (3 * mt - m1 * t1) / (3 * mm - m1 * m1);
      const neutral = (t1 - body * m1) / 3;
      stats[name] = { mid: pc(50), top: pc(95), neutral, cover: v.length / (W * H) };
      out.push(`nearfar ${src.part} ${name}  ${[5, 25, 50, 75, 95].map((q) => pc(q).toFixed(1)).join(' / ')} at 5 25 50 75 95 percent; crown is ${((v.length / (W * H)) * 100).toFixed(0)} percent of the picture (${W} by ${H})`);
      out.push(`colour  ${src.part} ${name}  middle tenth ${mean(Math.floor(v.length * 0.45), Math.floor(v.length * 0.55)).join(' ')}; brightest twentieth ${mean(Math.floor(v.length * 0.95), v.length).join(' ')}; neutral share ${neutral.toFixed(3)}`);
    }
    const n = stats.near;
    const f = stats['far '];
    out.push(`nearfar ${src.part} far over near  middle ${(f.mid / n.mid).toFixed(2)}, 95 percent ${(f.top / n.top).toFixed(2)}, neutral share ${(f.neutral / n.neutral).toFixed(2)}, cover ${(f.cover / n.cover).toFixed(2)}  (the mark is 0.95 to 1.05)`);
    return out;
  }, src);
  for (const l of lines) console.log(l);
  }
} finally {
  await browser.close();
}
