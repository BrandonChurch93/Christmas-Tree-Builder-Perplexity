// Near against far on one part of the crown: the view near-lit (the lamp's side of the 6 ft crown, real needles) and
// the view far-lit (the same lens and lamps on a picture so small that every shoot is drawn as a far shoot, as it
// is from where near turns to far). The near picture is brought down to the far picture's size, so both show the
// same places, and the brightness of the places of crown is read off both.
//
// npm run look:nearfar     after npm run look:views -- --only near-lit,far-lit,near-mid,far-mid
//                          and, for the tree's lens, -- --only tree,tree-near,tree-tall,tree-tall-near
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
import { SHOOT_HAND_VIEWS } from './look-views.mjs';

const at = (id) => join(root, 'out', 'work', 'look', 'views', `${id}.png`);
// The pairs: the upper crown (near-lit, far-lit) and mid crown (near-mid, far-mid). A pair not drawn is passed over.
// The tree's own lens stands beside them at both heights: the tree view, where every shoot is a far shoot, against
// the same view with every shoot's real needles (tree-near, tree-tall-near). Both are one size already.

const data = (id) => 'data:image/png;base64,' + readFileSync(at(id)).toString('base64');
// With --hand: the hand over from one make of needles to the next (npm run look:views -- --only shoot-hand first).
// One shoot at the size where the look settings change its make, drawn as each of the two makes through one lens
// under one lamp. Read off each picture: the shoot's cover (the places that are not the ground), the mean colour of
// those places (the mean taken in linear light, told as it is drawn, 0 to 255), and the whole light of the picture
// over its ground in linear light. Then the second make over the first: tone (the places' mean brightness in linear
// light), cover, whole light. 1.00 is no step at the hand over. A reading: no mark is held to it here.
if (process.argv.includes('--hand')) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const read = (id) => page.evaluate(async (src) => {
      const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
      const lin = (u8) => { const u = u8 / 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
      const enc = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055);
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, img.width, img.height).data;
      // The ground is the picture's upper left corner, where no needle stands.
      const at0 = (2 * img.width + 2) * 4;
      const ground = [0, 1, 2].map((k) => lin(d[at0 + k]));
      const sum = [0, 0, 0];
      const own = [0, 0, 0];
      let places = 0;
      for (let o = 0; o < d.length; o += 4) {
        for (let k = 0; k < 3; k += 1) sum[k] += lin(d[o + k]) - ground[k];
        if (Math.abs(d[o] - d[at0]) > 3 || Math.abs(d[o + 1] - d[at0 + 1]) > 3 || Math.abs(d[o + 2] - d[at0 + 2]) > 3) {
          places += 1;
          for (let k = 0; k < 3; k += 1) own[k] += lin(d[o + k]);
        }
      }
      const mean = own.map((v) => v / Math.max(1, places));
      return { size: [img.width, img.height], cover: places / (d.length / 4), mean, drawn: mean.map(enc), tone: 0.2126 * mean[0] + 0.7152 * mean[1] + 0.0722 * mean[2], light: sum.map((v) => (v / (d.length / 4)) * 1000) };
    }, data(id));
    const say = (name, r) => `${name} ${r.drawn.map((v) => v.toFixed(0)).join(' ')} (red over green ${(r.mean[0] / r.mean[1]).toFixed(2)}, blue over green ${(r.mean[2] / r.mean[1]).toFixed(2)}), cover ${r.cover.toFixed(3)}, light over the ground ${r.light[1].toFixed(2)}`;
    let pairs = 0;
    for (let i = 0; i + 1 < SHOOT_HAND_VIEWS.length; i += 2) {
      const [va, vb] = [SHOOT_HAND_VIEWS[i], SHOOT_HAND_VIEWS[i + 1]];
      if (!existsSync(at(va.id)) || !existsSync(at(vb.id))) continue;
      const [a, b] = [await read(va.id), await read(vb.id)];
      const [, lamp, lens, , first] = va.id.split('-');
      const second = vb.id.split('-')[4];
      pairs += 1;
      console.log(`hand over at ${va.hand} px a needle (${a.size[0]} by ${a.size[1]}), lamp ${lamp === 'tip' ? 'past its tip' : 'above'}, lens ${{ level: 'level', over20: '20 deg over', under20: '20 deg under' }[lens]}: ${say(first, a)}; ${say(second, b)}; ${second} over ${first}: tone ${(b.tone / a.tone).toFixed(2)}, cover ${(b.cover / a.cover).toFixed(2)}, light ${(b.light[1] / a.light[1]).toFixed(2)}`);
    }
    if (pairs === 0) { console.error('look:nearfar: no pair of the hand over is drawn (npm run look:views -- --only shoot-hand first)'); process.exit(1); }
  } finally {
    await browser.close();
  }
  process.exit(0);
}
// With --shoot: one shoot alone as the tree's lens sees it (npm run look:views -- --only shoot-level first). The
// whole light of the picture over its ground, in linear light, of the far shoot against its real needles: both
// pictures hold the same framing, so the mean over all places is the same measure at both sizes.
// Where the parts of the light have been drawn by themselves, each part's colour is told beside its light.
// The lenses past its tip and behind its foot are read too where they have been drawn (--only shoot-round).
if (process.argv.includes('--shoot')) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const read = (id) => page.evaluate(async (src) => {
      const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
      const lin = (u8) => { const u = u8 / 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, img.width, img.height).data;
      // The ground is the picture's upper left corner, where no needle stands.
      const ground = [0, 1, 2].map((k) => lin(d[(2 * img.width + 2) * 4 + k]));
      const sum = [0, 0, 0];
      for (let o = 0; o < d.length; o += 4) for (let k = 0; k < 3; k += 1) sum[k] += lin(d[o + k]) - ground[k];
      return sum.map((v) => (v / (d.length / 4)) * 1000);
    }, data(id));
    const say = (l) => `${l[1].toFixed(2)} (red over green ${(l[0] / l[1]).toFixed(2)}, blue over green ${(l[2] / l[1]).toFixed(2)})`;
    for (const lamp of ['above', 'tip']) for (const lens of ['over20', 'level', 'under20', 'tipfront', 'tipback', 'footfront', 'footback']) {
      const [n, f] = [`shoot-${lamp}-${lens}-near-360`, `shoot-${lamp}-${lens}-far-45`];
      if (!existsSync(at(n)) || !existsSync(at(f))) continue;
      const [a, b] = [await read(n), await read(f)];
      const where = `lamp ${lamp === 'tip' ? 'past its tip' : 'above'}, lens ${{ level: 'level', over20: '20 deg over', under20: '20 deg under', tipfront: 'past its tip, front', tipback: 'past its tip, back', footfront: 'behind its foot, front', footback: 'behind its foot, back' }[lens]}`;
      console.log(`nearfar one shoot, ${where}: green light over the ground, thousandths: real needles ${say(a)}, far shoot ${say(b)}; far over near ${(b[1] / a[1]).toFixed(2)}`);
      // Each part of the light drawn by itself, where it has been (npm run look:views -- --only shoot-level-terms):
      // the part alone on both, and the whole with that part held at 0 (the parts add up in linear light).
      const parts = [];
      for (const t of ['body', 'shine', 'through', 'silver', 'sky']) {
        const [tn, tf] = [`shoot-${lamp}-${lens}-${t}-near-360`, `shoot-${lamp}-${lens}-${t}-far-45`];
        if (!existsSync(at(tn)) || !existsSync(at(tf))) continue;
        const [pn, pf] = [await read(tn), await read(tf)];
        parts.push({ t, near: pn[1], far: pf[1], nearAll: pn, farAll: pf });
      }
      // The faces in two flat colours, where they have been drawn: of the faces seen, the share that is upper face.
      const [fn, ff] = [`shoot-${lamp}-${lens}-faces-near-360`, `shoot-${lamp}-${lens}-faces-far-45`];
      if (existsSync(at(fn)) && existsSync(at(ff))) {
        // Counted over the places where a face stands: the red is the upper face, the blue the under face.
        const share = (id) => page.evaluate(async (src) => {
          const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
          const lin = (u8) => { const u = u8 / 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
          const c = document.createElement('canvas');
          c.width = img.width; c.height = img.height;
          const g = c.getContext('2d', { willReadFrequently: true });
          g.drawImage(img, 0, 0);
          const d = g.getImageData(0, 0, img.width, img.height).data;
          let red = 0;
          let blue = 0;
          for (let o = 0; o < d.length; o += 4) if (lin(d[o]) + lin(d[o + 2]) > 0.15 && lin(d[o + 1]) < 0.1) { red += lin(d[o]); blue += lin(d[o + 2]); }
          return red / Math.max(1e-9, red + blue);
        }, data(id));
        console.log(`nearfar one shoot, ${where}: of the faces seen, upper face: real needles ${(await share(fn)).toFixed(2)}, far shoot ${(await share(ff)).toFixed(2)}`);
      }
      if (parts.length) {
        // A picture of one part holds that part's light less the ground the shoot hides (the other parts are
        // black there), and the whole holds every part's light less the same: so with n parts the hidden ground is
        // (the parts' sum less the whole) over n less 1, and each part's own light is its picture plus that.
        const sum = (k) => parts.reduce((v, q) => v + q[k], 0);
        const hid = { near: (sum('near') - a[1]) / (parts.length - 1), far: (sum('far') - b[1]) / (parts.length - 1) };
        const own = parts.map((q) => ({ t: q.t, near: q.near - hid.near, far: q.far - hid.far }));
        const all = { near: a[1] - hid.near, far: b[1] - hid.far };
        console.log(`nearfar one shoot, ${where}: the needles' own light (the hidden ground given back: ${(-hid.near).toFixed(2)} and ${(-hid.far).toFixed(2)}), real needles then far shoot: whole ${all.near.toFixed(2)} ${all.far.toFixed(2)} (far over near ${(all.far / all.near).toFixed(2)}); ${own.map((q) => `${q.t} ${q.near.toFixed(2)} ${q.far.toFixed(2)}`).join(', ')}`);
        // The colour of each part's own light and of the whole: red over green and blue over green, with the hidden
        // ground given back in each colour as above.
        const hidAll = (side, whole) => [0, 1, 2].map((k) => (parts.reduce((v, q) => v + q[side][k], 0) - whole[k]) / (parts.length - 1));
        const [hn, hf] = [hidAll('nearAll', a), hidAll('farAll', b)];
        const tint = (l, h) => `${((l[0] - h[0]) / (l[1] - h[1])).toFixed(2)} ${((l[2] - h[2]) / (l[1] - h[1])).toFixed(2)}`;
        console.log(`nearfar one shoot, ${where}: colour of the light (red over green, blue over green), real needles then far shoot: whole ${tint(a, hn)}, ${tint(b, hf)}; ${parts.map((q) => `${q.t} ${tint(q.nearAll, hn)}, ${tint(q.farAll, hf)}`).join('; ')}`);
        console.log(`nearfar one shoot, ${where}: far over near with one part held at 0: ${own.map((q) => `${q.t} ${((all.far - q.far) / Math.max(1e-9, all.near - q.near)).toFixed(2)}`).join(', ')}; with none held ${(all.far / all.near).toFixed(2)}`);
      }
    }
  } finally {
    await browser.close();
  }
  process.exit(0);
}

const pairs = [['upper', 'near-lit', 'far-lit'], ['mid  ', 'near-mid', 'far-mid'], ['upper, all real', 'near-lit-real', 'far-lit'], ['mid, all real  ', 'near-mid-real', 'far-mid'], ['tree 6 ft  ', 'tree-near', 'tree'], ['tree 7.5 ft', 'tree-tall-near', 'tree-tall']].filter(([, n, f]) => existsSync(at(n)) && existsSync(at(f)));
if (pairs.length === 0) { console.error('look:nearfar: no pair of pictures (npm run look:views -- --only near-lit,far-lit,near-mid,far-mid first)'); process.exit(1); }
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
