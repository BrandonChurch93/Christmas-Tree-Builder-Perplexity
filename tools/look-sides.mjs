// Which side of its shoots the lens and the key lamp of the tree study stand on, by fifths of the tree's height,
// with the look switch on. A shoot's upper side is the side toward the sky across its own line. No picture is made.
// The lens stands under a shoot when it sees the shoot's under side. The key reaches an under side directly when
// the under side faces the middle of the key's two halves; the crown's own shade is not counted.
// The limbs' rise is told too: the mean rise of the shoots on the lens's side, in degrees.
// npm run look:sides [-- --feet 7.5] [--lens 0,1.04,4.35] [--lift -6,50 --curve 0.5]
// --lift and --curve grow a trial tree in this tool alone (the rise of the lowest and highest whorl in degrees and
// the power between them); the tree of the page does not change.
// --needles tells it at the needle's scale instead: of the flat faces of the needles that are turned to the lens,
// the share that is the banded under face, by the faces' area as the lens sees it; and the same toward the key.
// Every needle of every twig in the view is counted from the twig models themselves; needles hidden behind other
// needles are counted too, and the crown's own shade is not.
// npm run look:sides -- --needles [--spray] [--lens x,y,z --target x,y,z --fov 26 --aspect 1.79]
// --spray reads the spray study's spray and its key; without it the 6 ft tree (or --feet) and the tree study's key.
// --set name=value sets one of the Fraser fir's settings for this run alone (a trial; the page does not change).
// --word name switches a trial word of the look on for a run of --hangs or --strand: --hangs --word boughs
// --fork name=value sets one field of the forked growth for this run alone; --hangs tells the hang points at both
// heights against their floors: npm run look:sides -- --hangs [--fork between=4 --fork liftSway=20]
// --hangs --free tells as well how deep the points stand and what share has no shoot before a ball of each size.
// --hangs --widest tells by thirds the widest ball that hangs free at each place, by the tree's own mark.
// --strand tells the real strand of lights laid on the real fir (?look=fraser,lights) at both heights and at 50,
// 400 and 800 bulbs: the count, the wire's rests and dips, the bulbs' air to the wood and to the tips, the time
// the laying takes, and whether the default theme's ornaments still all place: npm run look:sides -- --strand
// It tells the lay by its own measure too: the share of the wire's length that rests (the wire's skin within 1 mm
// of wood's), the crossings through the air, how deep the bulbs lie inside the tips, and how far under the leader's
// tip the highest bulb stands. --counts 400 lays other amounts, the first of them as the first strand on its tree.
// --top tells the top of the fir for a topper's seat at both heights: the top whorl's root and its shoots' ends, the
// leader over them, the strand's last turn, the seat and what stands over it: npm run look:sides -- --top
// --star tells how much of a star on the leader's tip is seen from a low place beside the tree, by the shoots:
// npm run look:sides -- --star --feet 7.5 [--from 1.86,0.2]
// --tufts tells how the shoots stand together by fifths of the height: their length, rise, nearest neighbour and
// how many lie within a year's growth of one another: npm run look:sides -- --tufts [--feet 7.5]
// --drawn counts the same share off pictures, so a needle hidden behind another is not counted: the views of
// npm run look:views -- --only faces draw the upper face red and the banded face blue with no lamp, and this reads
// them. Each place counts by its blue over its red and blue; the edge of a needle against the ground counts by
// how much of the place it fills.
// npm run look:views -- --only faces, then npm run look:sides -- --drawn
// --split [--view tree-near] tells which face the lamp side of the tree shows and which face its light comes off:
// the whole picture, the body's light alone and the faces in flat colours, all in real needles at one lens
// (npm run look:views -- --only tree-near; -- --only near-terms,tree-near-body; -- --only faces,faces-tree-near).
// By brightness of the whole picture (all, darkest quarter, middle tenth, brightest quarter, brightest twentieth):
// the banded face's share of the faces seen, the body's green light by the face it comes off with each face's
// colour, and the colour of the places that are nine tenths one face.
// npm run look:sides -- --split [--view tree-tall-near]
// --m1 reads the approved close view (references/approved/M1.jpg, 2752 by 1536) at the places the band's tone and
// the upper face's tone were taken by hand: six places on bands, two on upper faces, each the mean of three rows.
// npm run look:sides -- --m1
// --under reads our own picture of the under study the same way (npm run look:views -- --only under, then
// -- --only faces,faces-under): six places on bands and two on upper faces, placed by hand on that picture, each
// the mean of three rows, with the share of each face at the place told from the faces picture; and beside them,
// with no hand in it, the places that are wholly banded face and wholly upper face. The places stand for the
// study's lens and twig as they are in src/world/study/under.ts: if either moves, they are placed again.
// npm run look:sides -- --under
// --cuts reads the paint of the needle's under side by rule, with no hand in it, the same way on the approved
// close view (references/approved/M1.jpg) and on our picture of the under study (npm run look:views -- --only
// under, then -- --only faces,faces-under). Places are tried on a lattice; the needle's own line at a place is taken
// from the picture's grain there; a cut square to it is kept when it shows pale line, green midrib, pale line, the
// two lines of like breadth, the better lit of them bright and near neutral, the midrib green. On ours a cut is
// kept only where the faces picture says banded face under both lines and the midrib. One cut for a needle, the
// brightest first. Told for each picture: the line's colour (red over green, blue over green), the midrib's green
// beside it, and line over green in linear light, each as the middle of the cuts, their mean and their range.
// Our cuts' places are written to out/work/look/cuts/under.json and read again at once; --cuts --again finds
// nothing and reads our picture at the places last written, so a trial of the paint is read at the same cuts.
// The boxes and the needle's breadth stand for M1 as it is framed and for the study's lens and twig as they are
// in src/world/study/under.ts: if either moves, they are set again.
// npm run look:sides -- --cuts [--again]
// --levels tells which make of shoot draws the tree at four lenses, with no picture: the tree study's lens at both
// heights (T1's framing, 896 by 1200) and the hero lens at both heights at the film's size (config formats.hd).
// Each shoot in the picture is sorted by the page's own rule (sortTwigs in src/world/tree/fraser.ts): full needles,
// lighter needles, thin needles or a far shoot. Told for each lens: the shoots of each make by count and by their
// size in the picture (length times breadth over the distance squared; a shoot hidden behind another counts too),
// and the width of one needle in pixels at the nearest, the middle and the farthest shoot. The lens of near-lit
// is told beside them as a close lens, and the size at which a shoot changes its make.
// npm run look:sides -- --levels
// --frame tells where the tree stands in the first view, as shares of the frame: ours by the film's own sum at both
// heights, and any picture (the approved ones too) by the room's green rule: see the note at its code.
// npm run look:sides -- --frame [--files references/approved/S1-bare.jpg,out/work/look/views/hero.png]
// --outline tells a tree's outline by height off any picture (the approved ones too): see the note at its code.
// npm run look:sides -- --outline --files out/work/look/views/tree-tall.png,references/approved/T1.jpg
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { withModules, root } from './lib/load-ts.mjs';

const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at > 0 ? process.argv[at + 1] : fallback;
};
const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const feet = Number(arg('feet', '6'));
const far = feet / 6;

if (process.argv.includes('--split')) {
  // Which face of the needles the lamp side of the tree shows, and which face its light comes from. Three pictures
  // of one lens and size: the whole (tree-near), the body's light alone (tree-near-body) and the faces in flat
  // colours (faces-tree-near). The places are the crown's places in the lamp side box of look:crown's colour line.
  const { chromium } = await import('playwright');
  const { existsSync } = await import('node:fs');
  const view = arg('view', 'tree-near');
  const files = [`${view}.png`, `${view}-body.png`, `faces-${view}.png`].map((f) => join(root, 'out', 'work', 'look', 'views', f));
  const missing = files.find((f) => !existsSync(f));
  if (missing) { console.error(`look:sides --split: no picture at ${missing.slice(root.length + 1)} (npm run look:views -- --only ${view}; -- --only near-terms,${view}-body; -- --only faces,faces-${view})`); process.exit(1); }
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const lines = await page.evaluate(async ({ srcs, view }) => {
      const load = async (src) => {
        const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0);
        return { w: img.width, h: img.height, d: g.getImageData(0, 0, img.width, img.height).data };
      };
      const [whole, body, faces] = await Promise.all(srcs.map(load));
      if (whole.w !== body.w || whole.w !== faces.w || whole.h !== body.h || whole.h !== faces.h) return ['split: the three pictures are not of one size'];
      const W = whole.w;
      const H = whole.h;
      const lin = (u8) => { const u = u8 / 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
      // The compare picture sets ours 794 wide from 802 across and 28 down: the box of look:crown's colour line there.
      const kx = W / 794;
      const ky = H / Math.round((794 * H) / W);
      const [x0, x1] = [1030, 1130].map((x) => Math.round((x - 802) * kx));
      const [y0, y1] = [380, 700].map((y) => Math.round((y - 28) * ky));
      const paper = [];
      for (let y = Math.round(H * 0.1); y < Math.round(H * 0.45); y += 2) for (let x = Math.round(6 * kx); x < Math.round(40 * kx); x += 2) { const o = (y * W + x) * 4; paper.push(whole.d[o + 1] - whole.d[o + 2]); }
      paper.sort((a, b) => a - b);
      const paperGreen = paper[Math.floor(paper.length / 2)];
      let top = 0;
      for (let o = 0; o < faces.d.length; o += 4) top = Math.max(top, lin(faces.d[o]) - lin(faces.d[o + 1]), lin(faces.d[o + 2]) - lin(faces.d[o + 1]));
      const list = [];
      for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) {
        const o = (y * W + x) * 4;
        const p = [whole.d[o], whole.d[o + 1], whole.d[o + 2]];
        if (!(p[1] - p[2] > paperGreen + 5 && (p[0] + p[1] + p[2]) / 3 > 26)) continue;
        const g = lin(faces.d[o + 1]);
        const upper = Math.max(0, lin(faces.d[o]) - g) / top;
        const banded = Math.max(0, lin(faces.d[o + 2]) - g) / top;
        list.push({ tone: 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2], p, upper, banded, body: [lin(body.d[o]), lin(body.d[o + 1]), lin(body.d[o + 2])] });
      }
      list.sort((a, b) => a.tone - b.tone);
      const out = [`split ${view}: ${list.length} places of crown in the lamp side box (${x0} to ${x1} across, ${y0} to ${y1} down, of ${W} by ${H})`];
      const tell = (name, set) => {
        let upper = 0;
        let banded = 0;
        const colour = [0, 0, 0];
        const light = { upper: [0, 0, 0], banded: [0, 0, 0], other: [0, 0, 0] };
        const own = { upper: [0, 0, 0, 0], banded: [0, 0, 0, 0] };
        for (const q of set) {
          upper += q.upper;
          banded += q.banded;
          const other = Math.max(0, 1 - q.upper - q.banded);
          for (let k = 0; k < 3; k += 1) {
            colour[k] += q.p[k];
            light.upper[k] += q.body[k] * q.upper;
            light.banded[k] += q.body[k] * q.banded;
            light.other[k] += q.body[k] * other;
          }
          // A place that is nine tenths one face tells that face's own colour as the whole picture draws it.
          for (const f of ['upper', 'banded']) if (q[f] >= 0.9) { for (let k = 0; k < 3; k += 1) own[f][k] += q.p[k]; own[f][3] += 1; }
        }
        const n = set.length;
        const all = light.upper[1] + light.banded[1] + light.other[1];
        const ratio = (c) => `red over green ${(c[0] / c[1]).toFixed(2)}, blue over green ${(c[2] / c[1]).toFixed(2)}`;
        const ownOf = (f) => (own[f][3] ? `${own[f].slice(0, 3).map((v) => (v / own[f][3]).toFixed(0)).join(' ')} (${ratio(own[f])}; ${((own[f][3] / n) * 100).toFixed(1)} percent of the places)` : 'none');
        out.push(`split ${view} ${name}: colour ${colour.map((v) => (v / n).toFixed(0)).join(' ')}; banded face ${(banded / (upper + banded)).toFixed(2)} of the needle faces seen; needles ${(((upper + banded) / n) * 100).toFixed(0)} percent of the places' area`);
        out.push(`split ${view} ${name}: the body's green light, by the face it comes off: upper ${(light.upper[1] / all).toFixed(2)}, banded ${(light.banded[1] / all).toFixed(2)}, wood and gaps ${(light.other[1] / all).toFixed(2)}; the body's colour in linear light off the upper faces ${ratio(light.upper)}, off the banded faces ${ratio(light.banded)}`);
        out.push(`split ${view} ${name}: places nine tenths one face, as the whole picture draws them: upper ${ownOf('upper')}; banded ${ownOf('banded')}`);
      };
      const part = (from, to) => list.slice(Math.floor(list.length * from), Math.max(Math.floor(list.length * from) + 1, Math.floor(list.length * to)));
      tell('all the places', list);
      tell('darkest quarter', part(0, 0.25));
      tell('middle tenth', part(0.45, 0.55));
      tell('brightest quarter', part(0.75, 1));
      tell('brightest twentieth', part(0.95, 1));
      return out;
    }, { srcs: files.map((f) => 'data:image/png;base64,' + readFileSync(f).toString('base64')), view });
    for (const line of lines) console.log(line);
  } finally {
    await browser.close();
  }
  process.exit(0);
}

if (process.argv.includes('--cuts')) {
  const { chromium } = await import('playwright');
  const { existsSync, mkdirSync, writeFileSync } = await import('node:fs');
  const again = process.argv.includes('--again');
  const m1 = join(root, 'references', 'approved', 'M1.jpg');
  const lit = join(root, 'out', 'work', 'look', 'views', 'under.png');
  const flat = join(root, 'out', 'work', 'look', 'views', 'faces-under.png');
  const kept = join(root, 'out', 'work', 'look', 'cuts', 'under.json');
  if (!existsSync(lit) || (!again && !existsSync(flat))) { console.error('look:sides --cuts: no picture yet (npm run look:views -- --only under; -- --only faces,faces-under)'); process.exit(1); }
  if (again && !existsSync(kept)) { console.error('look:sides --cuts --again: no places written yet (npm run look:sides -- --cuts)'); process.exit(1); }
  // M1: its needles lie in the upper band left of the hook and in the lower left; the ornament, the hook and the
  // lamps behind are left out. A needle is about 58 places broad there and about 20 on ours.
  const M1_SET = { boxes: [[0, 0, 1850, 640], [0, 640, 1300, 1300]], breadth: 58, floor: 0.12, lattice: 8, apart: 110, alike: 2.5 };
  const OURS_SET = { boxes: [[0, 0, 1600, 893]], breadth: 20, floor: 0.12, lattice: 2, apart: 30, alike: 2.5 };
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const pixels = (file, type, key) => page.evaluate(async ({ src, key }) => {
      const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      window[key] = { d: g.getImageData(0, 0, img.width, img.height).data, w: img.width, h: img.height };
      return [img.width, img.height];
    }, { src: `data:image/${type};base64,` + readFileSync(file).toString('base64'), key });
    // Runs in the page. With no places it finds the cuts; with places it reads the picture again at them.
    const cutsOf = ({ key, facesKey, set, places }) => {
      const { d, w: W, h: H } = window[key];
      const B = set.breadth;
      const lin = (v) => { const u = v / 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
      const light = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
      // The picture between its places, by the four around the point.
      const at = (x, y, k) => {
        const x0 = Math.floor(x); const y0 = Math.floor(y);
        const fx = x - x0; const fy = y - y0;
        const p = (xx, yy) => (xx < 0 || yy < 0 || xx >= W || yy >= H ? 0 : d[(yy * W + xx) * 4 + k]);
        return (1 - fy) * ((1 - fx) * p(x0, y0) + fx * p(x0 + 1, y0)) + fy * ((1 - fx) * p(x0, y0 + 1) + fx * p(x0 + 1, y0 + 1));
      };
      const step = 0.5;
      const offs = [0, 1, 2, 3, 4].map((i) => -B * 0.12 + (B * 0.24 * i) / 4);
      if (places) {
        // The same cuts on another picture: the middle half of each line and of the midrib, at the places kept.
        return places.map((k) => {
          const [cx, cy] = k.c;
          const pe = k.pe; const ax = [-pe[1], pe[0]];
          const core = (t0, t1) => {
            const q = (t1 - t0) / 4;
            const n = Math.ceil((t1 - q + 0.25 - (t0 + q)) / step);
            const c = [0, 0, 0];
            for (const o of offs) {
              for (let ch = 0; ch < 3; ch += 1) {
                let sum = 0;
                for (let i = 0; i < n; i += 1) { const t = t0 + q + i * step; sum += at(cx + pe[0] * t + ax[0] * o, cy + pe[1] * t + ax[1] * o, ch); }
                c[ch] += sum / n / offs.length;
              }
            }
            return c;
          };
          const c1 = core(k.ends[0], k.mid[0] - 0.5); const c2 = core(k.mid[1] + 0.5, k.ends[1]); const cm = core(k.mid[0], k.mid[1]);
          const line = light(c1) >= light(c2) ? c1 : c2;
          return { c: k.c, pe: k.pe, ends: k.ends, mid: k.mid, line, green: cm, over: light(line) / light(cm), l: light(line) };
        });
      }
      const lut = new Float64Array(256);
      for (let i = 0; i < 256; i += 1) lut[i] = lin(i);
      const L = new Float64Array(W * H);
      for (let i = 0; i < W * H; i += 1) L[i] = 0.2126 * lut[d[i * 4]] + 0.7152 * lut[d[i * 4 + 1]] + 0.0722 * lut[d[i * 4 + 2]];
      const bell = (sigma) => {
        const r = Math.floor(4 * sigma + 0.5);
        const k = new Float64Array(2 * r + 1);
        let sum = 0;
        for (let i = -r; i <= r; i += 1) { k[i + r] = Math.exp((-0.5 * i * i) / (sigma * sigma)); sum += k[i + r]; }
        for (let i = 0; i < k.length; i += 1) k[i] /= sum;
        return { k, r };
      };
      const fold = (i, n) => (i < 0 ? -i - 1 : i >= n ? 2 * n - i - 1 : i);
      // The light, smoothed a little (down the picture, then across), and its slope each way.
      const g = new Float64Array(W * H);
      {
        const { k, r } = bell(B * 0.06);
        const t = new Float64Array(W * H);
        for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { let v = 0; for (let i = -r; i <= r; i += 1) v += k[i + r] * L[fold(y + i, H) * W + x]; t[y * W + x] = v; }
        for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { let v = 0; for (let i = -r; i <= r; i += 1) v += k[i + r] * t[y * W + fold(x + i, W)]; g[y * W + x] = v; }
      }
      const gx = (x, y) => (x === 0 ? g[y * W + 1] - g[y * W] : x === W - 1 ? g[y * W + x] - g[y * W + x - 1] : (g[y * W + x + 1] - g[y * W + x - 1]) / 2);
      const gy = (x, y) => (y === 0 ? g[W + x] - g[x] : y === H - 1 ? g[y * W + x] - g[(y - 1) * W + x] : (g[(y + 1) * W + x] - g[(y - 1) * W + x]) / 2);
      // The grain about a place: the slopes' squares and product, smoothed over about a needle's breadth. Only the
      // lattice's rows are smoothed down the picture, and only its places across.
      const rows = new Map();
      {
        const { k, r } = bell(B * 0.6);
        const wanted = new Set();
        for (const [, y0, , y1] of set.boxes) for (let cy = y0; cy < y1; cy += set.lattice) wanted.add(cy);
        const GX = new Float64Array(W * H); const GY = new Float64Array(W * H);
        for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { GX[y * W + x] = gx(x, y); GY[y * W + x] = gy(x, y); }
        for (const cy of wanted) {
          if (cy >= H) continue;
          const xx = new Float64Array(W); const yy = new Float64Array(W); const xy = new Float64Array(W);
          for (let i = -r; i <= r; i += 1) {
            const at0 = fold(cy + i, H) * W; const kk = k[i + r];
            for (let x = 0; x < W; x += 1) { const a = GX[at0 + x]; const b = GY[at0 + x]; xx[x] += kk * a * a; yy[x] += kk * b * b; xy[x] += kk * a * b; }
          }
          rows.set(cy, { xx, yy, xy });
        }
        rows.k = k; rows.r = r;
      }
      const grain = (cx, cy) => {
        const { xx, yy, xy } = rows.get(cy);
        let a = 0; let b = 0; let c = 0;
        for (let i = -rows.r; i <= rows.r; i += 1) { const x = fold(cx + i, W); const kk = rows.k[i + rows.r]; a += kk * xx[x]; b += kk * yy[x]; c += kk * xy[x]; }
        return [a, b, c];
      };
      const half = B * 0.75;
      const n = Math.ceil((2 * half + step / 2) / step);
      const faces = facesKey ? window[facesKey] : null;
      const banded = (x, y) => { const i = (Math.round(y) * faces.w + Math.round(x)) * 4; return faces.d[i + 2] > 150 && faces.d[i] < 110 && faces.d[i + 1] < 110; };
      const found = [];
      for (const [x0, y0, x1, y1] of set.boxes) {
        for (let cy = y0; cy < y1; cy += set.lattice) {
          for (let cx = x0; cx < x1; cx += set.lattice) {
            if (!(half + 3 < cx && cx < W - half - 3 && half + 3 < cy && cy < H - half - 3)) continue;
            // The grain's strongest direction is across the needle.
            const [jxx, jyy, jxy] = grain(cx, cy);
            const th = 0.5 * Math.atan2(2 * jxy, jxx - jyy);
            const pe = [Math.cos(th), Math.sin(th)]; const ax = [-pe[1], pe[0]];
            if (Math.hypot(jxx - jyy, 2 * jxy) / (jxx + jyy + 1e-12) < 0.6) continue;
            const pr = [];
            for (let i = 0; i < n; i += 1) pr.push([0, 0, 0]);
            for (const o of offs) for (let i = 0; i < n; i += 1) {
              const t = -half + i * step;
              const x = cx + pe[0] * t + ax[0] * o; const y = cy + pe[1] * t + ax[1] * o;
              for (let ch = 0; ch < 3; ch += 1) pr[i][ch] += at(x, y, ch) / offs.length;
            }
            const l = pr.map(light);
            const sorted = [...l].sort((a, b) => a - b);
            const pct = (q) => { const pos = (q / 100) * (n - 1); const i = Math.floor(pos); return i + 1 < n ? sorted[i] + (sorted[i + 1] - sorted[i]) * (pos - i) : sorted[i]; };
            const lo = pct(10); const hi = pct(90);
            if (hi < set.floor || hi < lo * 2.5) continue;
            const runs = [];
            for (let i = 0; i < n;) { const up = l[i] > (lo + hi) / 2; let j = i; while (j + 1 < n && (l[j + 1] > (lo + hi) / 2) === up) j += 1; runs.push([up, i, j]); i = j + 1; }
            // The midrib: the green run nearest the cut's centre with a pale run on each side, each closed by green.
            let best = null;
            for (let r = 1; r < runs.length - 1; r += 1) {
              if (runs[r][0] || !runs[r - 1][0] || !runs[r + 1][0]) continue;
              if (r - 2 < 0 || r + 2 >= runs.length) continue;
              const mid = ((runs[r][1] + runs[r][2]) / 2) * step - half;
              if (best === null || Math.abs(mid) < Math.abs(best[0])) best = [mid, r];
            }
            if (best === null || Math.abs(best[0]) > B * 0.12) continue;
            const len = (q) => (q[2] - q[1] + 1) * step;
            const p1 = runs[best[1] - 1]; const m = runs[best[1]]; const p2 = runs[best[1] + 1];
            if (!(0.12 * B < len(p1) && len(p1) < 0.45 * B && 0.12 * B < len(p2) && len(p2) < 0.45 * B && 0.08 * B < len(m) && len(m) < 0.4 * B)) continue;
            const span = len(p1) + len(m) + len(p2);
            if (!(0.15 < len(m) / span && len(m) / span < 0.42)) continue;
            if (Math.max(len(p1), len(p2)) > 1.6 * Math.min(len(p1), len(p2))) continue;
            const core = (q) => {
              const cutIn = Math.floor((q[2] - q[1]) / 4);
              const c = [0, 0, 0];
              for (let i = q[1] + cutIn; i <= q[2] - cutIn; i += 1) for (let ch = 0; ch < 3; ch += 1) c[ch] += pr[i][ch];
              return c.map((v) => v / (q[2] - q[1] - 2 * cutIn + 1));
            };
            const c1 = core(p1); const c2 = core(p2); const cm = core(m);
            const l1 = light(c1); const l2 = light(c2);
            if (Math.max(l1, l2) < set.floor || Math.max(l1, l2) > set.alike * Math.min(l1, l2)) continue;
            const line = l1 >= l2 ? c1 : c2;
            if (Math.min(...line) / Math.max(...line) < 0.78) continue;
            if (!(cm[1] > cm[0] && cm[1] > cm[2])) continue;
            const one = { c: [cx, cy], pe, line, green: cm, over: light(line) / light(cm), l: light(line), ends: [p1[1] * step - half, p2[2] * step - half], mid: [m[1] * step - half, m[2] * step - half] };
            if (faces) {
              const [e0, e1] = one.ends; const [m0, m1] = one.mid;
              if (![(e0 + m0) / 2, (m0 + m1) / 2, (m1 + e1) / 2].every((t) => banded(cx + pe[0] * t, cy + pe[1] * t))) continue;
            }
            found.push(one);
          }
        }
      }
      found.sort((a, b) => b.l - a.l);
      const out = [];
      for (const k of found) if (out.every((o) => Math.hypot(k.c[0] - o.c[0], k.c[1] - o.c[1]) >= set.apart)) out.push(k);
      return out;
    };
    const tell = (name, ks) => {
      if (ks.length === 0) { console.log(`cuts ${name}: none found`); return; }
      for (const k of ks) {
        const col = (c) => c.map((v) => v.toFixed(0).padStart(3)).join(' ');
        console.log(`cuts ${name} at ${String(k.c[0]).padStart(4)},${String(k.c[1]).padStart(4)}: line ${col(k.line)}, red over green ${(k.line[0] / k.line[1]).toFixed(2)}, blue over green ${(k.line[2] / k.line[1]).toFixed(2)}; green ${col(k.green)}, red over green ${(k.green[0] / k.green[1]).toFixed(2)}, blue over green ${(k.green[2] / k.green[1]).toFixed(2)}; line over green ${k.over.toFixed(1)}`);
      }
      const say = (v, digits) => {
        const s = [...v].sort((a, b) => a - b);
        const middle = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
        return `middle ${middle.toFixed(digits)}, mean ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(digits)}, from ${s[0].toFixed(digits)} to ${s[s.length - 1].toFixed(digits)}`;
      };
      console.log(`cuts ${name}, ${ks.length} cuts: line red over green ${say(ks.map((k) => k.line[0] / k.line[1]), 2)}`);
      console.log(`cuts ${name}, ${ks.length} cuts: line blue over green ${say(ks.map((k) => k.line[2] / k.line[1]), 2)}`);
      console.log(`cuts ${name}, ${ks.length} cuts: green red over green ${say(ks.map((k) => k.green[0] / k.green[1]), 2)}`);
      console.log(`cuts ${name}, ${ks.length} cuts: green blue over green ${say(ks.map((k) => k.green[2] / k.green[1]), 2)}`);
      console.log(`cuts ${name}, ${ks.length} cuts: line over green in linear light ${say(ks.map((k) => k.over), 2)}`);
    };
    console.log('look:sides --cuts (cuts square to lit needles: pale line, green midrib, pale line; the line is the better lit of the two, its middle half; the green is the midrib\'s middle half)');
    const [w, h] = await pixels(lit, 'png', '__ours');
    if (w !== 1600 || h !== 893) { console.error(`look:sides --cuts: our picture is ${w} by ${h}, the places stand for 1600 by 893`); process.exit(1); }
    if (!again) {
      await pixels(m1, 'jpeg', '__m1');
      tell('approved M1, found', await page.evaluate(cutsOf, { key: '__m1', facesKey: null, set: M1_SET, places: null }));
      const [fw, fh] = await pixels(flat, 'png', '__faces');
      if (fw !== w || fh !== h) { console.error('look:sides --cuts: the two pictures are not of one size'); process.exit(1); }
      const ours = await page.evaluate(cutsOf, { key: '__ours', facesKey: '__faces', set: OURS_SET, places: null });
      tell('ours under, found', ours);
      mkdirSync(join(root, 'out', 'work', 'look', 'cuts'), { recursive: true });
      writeFileSync(kept, JSON.stringify(ours.map(({ c, pe, ends, mid }) => ({ c, pe, ends, mid })), null, 1));
    }
    const places = JSON.parse(readFileSync(kept, 'utf8'));
    tell(again ? 'ours under, the places last written read again' : 'ours under, the same places read again', await page.evaluate(cutsOf, { key: '__ours', facesKey: null, set: OURS_SET, places }));
  } finally {
    await browser.close();
  }
  process.exit(0);
}

// --halo tells how large the bright places of a picture are as a share of its height, so that pictures of different
// sizes can be read beside each other: npm run look:sides -- --halo --files a.png,b.png,c.jpg@1280:170:760:1060
// (a file may name a cut as x:y:width:height after an @). At each level of luma (245, 200, 140, 80) the places are
// the groups of pixels that touch by a side, each brighter than the level with red not under blue; the least group
// is 4 pixels in a picture 1060 high and grows with the square of the height. Told: the count, and the width of the
// group at one in ten, in the middle and at nine in ten (the width of a round place of the group's area) in
// thousandths of the picture's height, and the share of the picture brighter than 250.
if (process.argv.includes('--halo')) {
  const { chromium } = await import('playwright');
  const { existsSync } = await import('node:fs');
  const { resolve } = await import('node:path');
  const at = process.argv.indexOf('--files');
  const files = at > 0 ? process.argv[at + 1].split(',') : [];
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const told of files) {
      const [name, cutText] = told.split('@');
      const file = resolve(root, name);
      if (!existsSync(file)) { console.log(`halo ${name}: no picture there`); continue; }
      const cut = cutText ? cutText.split(':').map(Number) : null;
      const src = `data:image/${/\.jpe?g$/i.test(name) ? 'jpeg' : 'png'};base64,${readFileSync(file).toString('base64')}`;
      const r = await page.evaluate(async ({ src, cut, place }) => {
        const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
        const [x, y, w, h] = cut ?? [0, 0, img.width, img.height];
        // Whether a place of the whole picture, in its own pixels, stands on the tree.
        const onTree = (px, py) => {
          if (!place) return true;
          if (place.outline) {
            let inside = false;
            const o = place.outline;
            for (let a = 0, b = o.length - 1; a < o.length; b = a, a += 1) {
              if ((o[a][1] > py) !== (o[b][1] > py) && px < ((o[b][0] - o[a][0]) * (py - o[a][1])) / (o[b][1] - o[a][1]) + o[a][0]) inside = !inside;
            }
            return inside;
          }
          // The file's cells are in the pixels of the size it was written for.
          const k = place.size[0] / img.width;
          const row = place.rows[Math.floor((py * k) / place.cell)];
          return !!row && row[Math.floor((px * k) / place.cell)] === '1';
        };
        let left = 0;
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, -x, -y);
        const d = g.getImageData(0, 0, w, h).data;
        const luma = (i) => 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2];
        let bright = 0;
        for (let i = 0; i < w * h; i += 1) if (luma(i) > 250) bright += 1;
        const least = 4 * (h / 1060) * (h / 1060);
        const levels = [];
        for (const level of [245, 200, 140, 80]) {
          const on = new Uint8Array(w * h);
          for (let i = 0; i < w * h; i += 1) if (luma(i) > level && d[i * 4] >= d[i * 4 + 2]) on[i] = 1;
          const sizes = [];
          const stack = [];
          for (let i = 0; i < w * h; i += 1) {
            if (on[i] !== 1) continue;
            on[i] = 2;
            stack.push(i);
            let n = 0;
            while (stack.length) {
              const k = stack.pop();
              const kx = k % w, ky = (k - kx) / w;
              n += 1;
              if (kx + 1 < w && on[k + 1] === 1) { on[k + 1] = 2; stack.push(k + 1); }
              if (kx > 0 && on[k - 1] === 1) { on[k - 1] = 2; stack.push(k - 1); }
              if (ky + 1 < h && on[k + w] === 1) { on[k + w] = 2; stack.push(k + w); }
              if (ky > 0 && on[k - w] === 1) { on[k - w] = 2; stack.push(k - w); }
            }
            if (n >= least) sizes.push(n);
          }
          sizes.sort((a, b) => a - b);
          const wide = (share) => (sizes.length ? (2 * Math.sqrt(sizes[Math.min(sizes.length - 1, Math.floor(sizes.length * share))] / Math.PI) / h) * 1000 : 0);
          levels.push({ level, count: sizes.length, low: wide(0.1), middle: wide(0.5), high: wide(0.9) });
        }
        return { w, h, bright: bright / (w * h), levels };
      }, { src, cut });
      console.log(`halo ${told}, ${r.w} by ${r.h} px: brighter than 250 ${r.bright.toFixed(4)} of the picture`);
      for (const l of r.levels) console.log(`  over luma ${l.level}: ${l.count} places; width in thousandths of the height at one in ten ${l.low.toFixed(1)}, in the middle ${l.middle.toFixed(1)}, at nine in ten ${l.high.toFixed(1)}`);
    }
  } finally {
    await browser.close();
  }
  process.exit(0);
}

// --flat tells how even a picture of a plain ground is: npm run look:sides -- --flat --files a.png,b.png
// (a file may name a cut as x:y:width:height after an @). Told for red, green and blue in levels of 255: the least,
// the middle and the most level of the whole picture, how many different levels it holds, and the mean of a square
// in the middle beside the mean of the four corners (each square a tenth of the picture's height). A straight
// finish leaves only the dither on a plain ground: the levels stand within one or two of the middle one and the
// corners equal the middle. A vignette shows as corners under the middle, grain as a wider run of levels.
if (process.argv.includes('--flat')) {
  const { chromium } = await import('playwright');
  const { existsSync } = await import('node:fs');
  const { resolve } = await import('node:path');
  const at = process.argv.indexOf('--files');
  const files = at > 0 ? process.argv[at + 1].split(',') : [];
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const told of files) {
      const [name, cutText] = told.split('@');
      const file = resolve(root, name);
      if (!existsSync(file)) { console.log(`flat ${name}: no picture there`); continue; }
      const cut = cutText ? cutText.split(':').map(Number) : null;
      const src = `data:image/${/\.jpe?g$/i.test(name) ? 'jpeg' : 'png'};base64,${readFileSync(file).toString('base64')}`;
      const r = await page.evaluate(async ({ src, cut }) => {
        const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
        const [x, y, w, h] = cut ?? [0, 0, img.width, img.height];
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, -x, -y);
        const d = g.getImageData(0, 0, w, h).data;
        const side = Math.max(1, Math.round(h / 10));
        const mean = (x0, y0, k) => {
          let t = 0;
          for (let yy = y0; yy < y0 + side; yy += 1) for (let xx = x0; xx < x0 + side; xx += 1) t += d[(yy * w + xx) * 4 + k];
          return t / (side * side);
        };
        return {
          w, h,
          channels: [0, 1, 2].map((k) => {
            const counts = new Array(256).fill(0);
            for (let i = 0; i < w * h; i += 1) counts[d[i * 4 + k]] += 1;
            const held = counts.map((n, v) => (n > 0 ? v : -1)).filter((v) => v >= 0);
            let run = 0, middle = 0;
            for (let v = 0; v < 256; v += 1) { run += counts[v]; if (run * 2 >= w * h) { middle = v; break; } }
            const corners = [[0, 0], [w - side, 0], [0, h - side], [w - side, h - side]].map(([cx, cy]) => mean(cx, cy, k));
            return { least: held[0], middle, most: held[held.length - 1], levels: held.length, centre: mean((w - side) >> 1, (h - side) >> 1, k), corners: corners.reduce((a, b) => a + b, 0) / 4 };
          }),
        };
      }, { src, cut });
      console.log(`flat ${told}, ${r.w} by ${r.h} px`);
      ['red', 'green', 'blue'].forEach((word, k) => {
        const c = r.channels[k];
        console.log(`  ${word}: least ${c.least}, middle ${c.middle}, most ${c.most}, ${c.levels} levels; the middle square ${c.centre.toFixed(2)}, the four corners ${c.corners.toFixed(2)} (${(c.corners - c.centre >= 0 ? '+' : '') + (c.corners - c.centre).toFixed(2)})`);
      });
    }
  } finally {
    await browser.close();
  }
  process.exit(0);
}

// --tone tells how bright a picture is where the tree stands: npm run look:sides -- --tone --files a.png,b.jpg@x:y:w:h%x:y/x:y/...
// (a cut after an @ and the tree's place as --lay takes them: <name>.tree.json beside the picture, or an outline typed
// after a %, or with neither every place of the picture or its cut). The picture is read at 900 px high, so pictures
// of different sizes are read alike. Told of the tree's place: the mean luma of 255, the middle, the shares brighter
// than 140 and than 80 and darker than 30, and the mean and the share brighter than 140 by thirds of the place's
// height from the top.
// With --focus the picture is a close frame of needles behind a ball, and the places are told in two sorts. Left out
// first: red glass (red 60 or over and at least 1.6 times the green and the blue) and a bulb's glass (luma 235 or
// over, with 4 thousandths of the height round it). A place is in focus when the luma's mean step to the next place
// right and down, taken over a square of 12 thousandths, is --sharp or over (5 of 255 unless told); the rest is the
// ground. Told: the share and the mean luma of each sort, and of the ground the middle and the share darker than 30.
if (process.argv.includes('--tone')) {
  const { chromium } = await import('playwright');
  const { existsSync } = await import('node:fs');
  const { resolve } = await import('node:path');
  const at = process.argv.indexOf('--files');
  const files = at > 0 ? process.argv[at + 1].split(',') : [];
  const focus = process.argv.includes('--focus');
  const sharpAt = process.argv.indexOf('--sharp');
  const sharp = sharpAt > 0 ? Number(process.argv[sharpAt + 1]) : 5;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const told of files) {
      const [named, outlineText] = told.split('%');
      const [name, cutText] = named.split('@');
      const file = resolve(root, name);
      if (!existsSync(file)) { console.log(`tone ${name}: no picture there`); continue; }
      const cut = cutText ? cutText.split(':').map(Number) : null;
      const maskFile = file.replace(/\.[a-z]+$/i, '.tree.json');
      const outline = outlineText ? outlineText.split('/').map((p) => p.split(':').map(Number)) : null;
      const place = focus ? null : outline ? { outline } : existsSync(maskFile) ? JSON.parse(readFileSync(maskFile, 'utf8')) : null;
      const placeWord = focus ? 'every place of the frame but the red glass and the bulbs' : outline ? `the tree's place by a typed outline of ${outline.length} corners` : place ? `the tree's place by ${maskFile.slice(maskFile.lastIndexOf('/') + 1)}` : 'no place of the tree told, so every place counts';
      const src = `data:image/${/\.jpe?g$/i.test(name) ? 'jpeg' : 'png'};base64,${readFileSync(file).toString('base64')}`;
      const r = await page.evaluate(async ({ src, cut, place, focus, sharp }) => {
        const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
        const [x, y, cw, ch] = cut ?? [0, 0, img.width, img.height];
        const h = 900;
        const w = Math.round((cw * h) / ch);
        const k = ch / h;
        const onTree = (px, py) => {
          if (!place) return true;
          if (place.outline) {
            let inside = false;
            const o = place.outline;
            for (let a = 0, b = o.length - 1; a < o.length; b = a, a += 1) {
              if ((o[a][1] > py) !== (o[b][1] > py) && px < ((o[b][0] - o[a][0]) * (py - o[a][1])) / (o[b][1] - o[a][1]) + o[a][0]) inside = !inside;
            }
            return inside;
          }
          const f = place.size[0] / img.width;
          const row = place.rows[Math.floor((py * f) / place.cell)];
          return !!row && row[Math.floor((px * f) / place.cell)] === '1';
        };
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, x, y, cw, ch, 0, 0, w, h);
        const d = g.getImageData(0, 0, w, h).data;
        const luma = new Float32Array(w * h);
        const counts = new Uint8Array(w * h);
        for (let yy = 0; yy < h; yy += 1) for (let xx = 0; xx < w; xx += 1) {
          const i = yy * w + xx;
          luma[i] = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2];
          counts[i] = onTree(x + (xx + 0.5) * k, y + (yy + 0.5) * k) ? 1 : 0;
        }
        const tell = (list) => {
          const sorted = Float32Array.from(list).sort();
          const n = Math.max(1, sorted.length);
          let sum = 0, over140 = 0, over80 = 0, under30 = 0;
          for (const v of sorted) { sum += v; if (v > 140) over140 += 1; if (v > 80) over80 += 1; if (v < 30) under30 += 1; }
          return { n: sorted.length, mean: sum / n, middle: sorted[Math.floor(sorted.length / 2)] ?? 0, over140: over140 / n, over80: over80 / n, under30: under30 / n };
        };
        if (!focus) {
          let top = h, foot = -1;
          for (let i = 0; i < w * h; i += 1) if (counts[i]) { const yy = Math.floor(i / w); if (yy < top) top = yy; if (yy > foot) foot = yy; }
          const all = [];
          const thirds = [[], [], []];
          for (let i = 0; i < w * h; i += 1) if (counts[i]) {
            all.push(luma[i]);
            thirds[Math.min(2, Math.floor((3 * (Math.floor(i / w) - top)) / Math.max(1, foot - top + 1)))].push(luma[i]);
          }
          return { w, h, share: all.length / (w * h), all: tell(all), thirds: thirds.map(tell) };
        }
        // Left out: red glass, and a bulb's glass with a little round it.
        const out = new Uint8Array(w * h);
        const round = Math.max(1, Math.round(0.004 * h));
        for (let yy = 0; yy < h; yy += 1) for (let xx = 0; xx < w; xx += 1) {
          const i = yy * w + xx;
          const red = d[i * 4], green = d[i * 4 + 1], blue = d[i * 4 + 2];
          if (red >= 60 && red >= 1.6 * green && red >= 1.6 * blue) out[i] = 1;
          if (luma[i] >= 235) for (let b = Math.max(0, yy - round); b <= Math.min(h - 1, yy + round); b += 1) for (let a = Math.max(0, xx - round); a <= Math.min(w - 1, xx + round); a += 1) out[b * w + a] = 1;
        }
        // The luma's step to the next place right and down, then its mean over a square, by sums.
        const step = new Float32Array(w * h);
        for (let yy = 0; yy < h - 1; yy += 1) for (let xx = 0; xx < w - 1; xx += 1) {
          const i = yy * w + xx;
          step[i] = (Math.abs(luma[i] - luma[i + 1]) + Math.abs(luma[i] - luma[i + w])) / 2;
        }
        const sums = new Float64Array((w + 1) * (h + 1));
        for (let yy = 0; yy < h; yy += 1) for (let xx = 0; xx < w; xx += 1) sums[(yy + 1) * (w + 1) + xx + 1] = step[yy * w + xx] + sums[yy * (w + 1) + xx + 1] + sums[(yy + 1) * (w + 1) + xx] - sums[yy * (w + 1) + xx];
        const half = Math.max(1, Math.round(0.006 * h));
        const near = [], ground = [];
        let left = 0;
        for (let yy = 0; yy < h; yy += 1) for (let xx = 0; xx < w; xx += 1) {
          const i = yy * w + xx;
          if (out[i]) { left += 1; continue; }
          const x0 = Math.max(0, xx - half), x1 = Math.min(w, xx + half + 1), y0 = Math.max(0, yy - half), y1 = Math.min(h, yy + half + 1);
          const mean = (sums[y1 * (w + 1) + x1] - sums[y0 * (w + 1) + x1] - sums[y1 * (w + 1) + x0] + sums[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
          (mean >= sharp ? near : ground).push(luma[i]);
        }
        return { w, h, left: left / (w * h), near: tell(near), ground: tell(ground) };
      }, { src, cut, place, focus, sharp });
      const f1 = (v) => v.toFixed(1);
      const f3 = (v) => v.toFixed(3);
      if (focus) {
        const n = r.w * r.h;
        console.log(`tone ${told}, read at ${r.w} by ${r.h} px, ${placeWord} (${f3(r.left)} of the frame left out); in focus at a step of ${sharp} or over`);
        console.log(`  the ground: ${f3(r.ground.n / n)} of the frame, mean luma ${f1(r.ground.mean)} of 255, middle ${f1(r.ground.middle)}, darker than 30 ${f3(r.ground.under30)}, brighter than 80 ${f3(r.ground.over80)}`);
        console.log(`  in focus: ${f3(r.near.n / n)} of the frame, mean luma ${f1(r.near.mean)}, middle ${f1(r.near.middle)}, darker than 30 ${f3(r.near.under30)}, brighter than 80 ${f3(r.near.over80)}`);
      } else {
        console.log(`tone ${told}, read at ${r.w} by ${r.h} px, ${placeWord} (${f3(r.share)} of it)`);
        console.log(`  mean luma ${f1(r.all.mean)} of 255, middle ${f1(r.all.middle)}; brighter than 140 ${f3(r.all.over140)}, than 80 ${f3(r.all.over80)}; darker than 30 ${f3(r.all.under30)}`);
        console.log(`  by thirds from the top: mean ${r.thirds.map((t) => f1(t.mean)).join(' / ')}; brighter than 140 ${r.thirds.map((t) => f3(t.over140)).join(' / ')}; darker than 30 ${r.thirds.map((t) => f3(t.under30)).join(' / ')}`);
      }
    }
  } finally {
    await browser.close();
  }
  process.exit(0);
}

// --lay tells how the points of light of a picture are shared between bare, half hidden and deep, by their size
// and strength: npm run look:sides -- --lay --files a.png,b.jpg@1280:170:760:1060
// (a file may name a cut as x:y:width:height after an @). All lengths are thousandths of the picture's height, so
// pictures of different sizes can be read beside each other.
// The luma is smoothed over a square of 5 thousandths. A point is a place where the smoothed luma is over 140, red
// is not under blue, and nothing within 7 thousandths is brighter. Its strength is the smoothed luma there. Its
// core is the group of pixels brighter than 245 (unsmoothed, touching by a side) that lies within 2 thousandths of
// it, and the core's width is that of a round place of the same area; two points on one core count once.
// Bare: a core 4 thousandths wide or wider (the glass is seen whole and clips). Half hidden: a narrower core, or
// no core and a strength of 200 or over (the glass is seen in part). Deep: no core and a strength under 200 (only
// the needles it lights are seen). Told: the count and share of each sort, the middle strength and middle core
// of each, the shares in the upper, middle and lower third of the points' height, and the widths of all cores at
// one in ten, in the middle and at nine in ten.
// THE TREE'S PLACE. A picture of the room holds other points of light than the tree's (the fire, the candles, the
// window, the books), so the lay counts only the points that stand on the tree where it is told the tree's place:
// by a file <name>.tree.json beside the picture, which look:views writes for a room still through the first view's
// lens (the tree's twigs put in the frame, in cells), or by an outline typed after a % as x:y/x:y/... in the
// picture's own pixels (for a picture with no such file, as an approved one; a typed outline is drawn by eye). The
// line tells which of the two was used and how many points were left out as off the tree. With neither, every point
// of the picture or the cut is counted, and the line says so. The lengths stay thousandths of the height of the
// picture or of its cut, so to read two pictures beside each other give each the cut round its tree as before
// and the tree's place with it: a.png@715:75:530:708 (its a.tree.json is found) and b.jpg@1280:170:760:1060%x:y/x:y/...
if (process.argv.includes('--lay')) {
  const { chromium } = await import('playwright');
  const { existsSync } = await import('node:fs');
  const { resolve } = await import('node:path');
  const at = process.argv.indexOf('--files');
  const files = at > 0 ? process.argv[at + 1].split(',') : [];
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const told of files) {
      const [named, outlineText] = told.split('%');
      const [name, cutText] = named.split('@');
      const file = resolve(root, name);
      if (!existsSync(file)) { console.log(`lay ${name}: no picture there`); continue; }
      const cut = cutText ? cutText.split(':').map(Number) : null;
      const maskFile = file.replace(/\.[a-z]+$/i, '.tree.json');
      const outline = outlineText ? outlineText.split('/').map((p) => p.split(':').map(Number)) : null;
      const place = outline ? { outline } : existsSync(maskFile) ? JSON.parse(readFileSync(maskFile, 'utf8')) : null;
      const placeWord = outline ? `the tree's place by a typed outline of ${outline.length} corners` : place ? `the tree's place by ${maskFile.slice(maskFile.lastIndexOf('/') + 1)}` : 'no place of the tree told, so every point of the picture counts';
      const src = `data:image/${/\.jpe?g$/i.test(name) ? 'jpeg' : 'png'};base64,${readFileSync(file).toString('base64')}`;
      const r = await page.evaluate(async ({ src, cut, place }) => {
        const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
        const [x, y, w, h] = cut ?? [0, 0, img.width, img.height];
        // Whether a place of the whole picture, in its own pixels, stands on the tree.
        const onTree = (px, py) => {
          if (!place) return true;
          if (place.outline) {
            let inside = false;
            const o = place.outline;
            for (let a = 0, b = o.length - 1; a < o.length; b = a, a += 1) {
              if ((o[a][1] > py) !== (o[b][1] > py) && px < ((o[b][0] - o[a][0]) * (py - o[a][1])) / (o[b][1] - o[a][1]) + o[a][0]) inside = !inside;
            }
            return inside;
          }
          // The file's cells are in the pixels of the size it was written for.
          const k = place.size[0] / img.width;
          const row = place.rows[Math.floor((py * k) / place.cell)];
          return !!row && row[Math.floor((px * k) / place.cell)] === '1';
        };
        let left = 0;
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, -x, -y);
        const d = g.getImageData(0, 0, w, h).data;
        const luma = new Float32Array(w * h);
        for (let i = 0; i < w * h; i += 1) luma[i] = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2];
        const unit = h / 1000;
        // Smoothed over a square of 5 thousandths, by sums of rows then of columns.
        const half = Math.max(1, Math.round(2.5 * unit));
        const rows = new Float32Array(w * h);
        const soft = new Float32Array(w * h);
        for (let yy = 0; yy < h; yy += 1) for (let xx = 0; xx < w; xx += 1) {
          let t = 0, n = 0;
          for (let k = Math.max(0, xx - half); k <= Math.min(w - 1, xx + half); k += 1) { t += luma[yy * w + k]; n += 1; }
          rows[yy * w + xx] = t / n;
        }
        for (let yy = 0; yy < h; yy += 1) for (let xx = 0; xx < w; xx += 1) {
          let t = 0, n = 0;
          for (let k = Math.max(0, yy - half); k <= Math.min(h - 1, yy + half); k += 1) { t += rows[k * w + xx]; n += 1; }
          soft[yy * w + xx] = t / n;
        }
        // The cores: groups brighter than 245, each with its area.
        const group = new Int32Array(w * h);
        const areas = [0];
        const stack = [];
        for (let i = 0; i < w * h; i += 1) {
          if (luma[i] <= 245 || d[i * 4] < d[i * 4 + 2] || group[i] !== 0) continue;
          const id = areas.length;
          let n = 0;
          group[i] = id;
          stack.push(i);
          while (stack.length) {
            const k = stack.pop();
            const kx = k % w, ky = (k - kx) / w;
            n += 1;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const nx = kx + dx, ny = ky + dy;
              if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
              const q = ny * w + nx;
              if (group[q] === 0 && luma[q] > 245 && d[q * 4] >= d[q * 4 + 2]) { group[q] = id; stack.push(q); }
            }
          }
          areas.push(n);
        }
        // The points: the brightest smoothed place within 7 thousandths.
        const reach = Math.max(2, Math.round(7 * unit));
        const near = Math.max(1, Math.round(2 * unit));
        const points = [];
        for (let yy = 0; yy < h; yy += 1) for (let xx = 0; xx < w; xx += 1) {
          const i = yy * w + xx;
          const v = soft[i];
          if (v <= 140 || d[i * 4] < d[i * 4 + 2]) continue;
          let most = true;
          for (let dy = -reach; dy <= reach && most; dy += 1) for (let dx = -reach; dx <= reach; dx += 1) {
            if (dx * dx + dy * dy > reach * reach || (dx === 0 && dy === 0)) continue;
            const nx = xx + dx, ny = yy + dy;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
            const q = ny * w + nx;
            if (soft[q] > v || (soft[q] === v && q < i)) { most = false; break; }
          }
          if (!most) continue;
          if (!onTree(xx + x, yy + y)) { left += 1; continue; }
          let core = 0;
          for (let dy = -near; dy <= near; dy += 1) for (let dx = -near; dx <= near; dx += 1) {
            const nx = xx + dx, ny = yy + dy;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
            const id = group[ny * w + nx];
            if (id !== 0 && (core === 0 || areas[id] > areas[core])) core = id;
          }
          points.push({ y: yy, strength: v, core });
        }
        // Two points on one core count once: the stronger stays.
        points.sort((a, b) => b.strength - a.strength);
        const taken = new Set();
        const kept = [];
        for (const p of points) {
          if (p.core !== 0) { if (taken.has(p.core)) continue; taken.add(p.core); }
          kept.push({ y: p.y, strength: p.strength, wide: p.core === 0 ? 0 : (2 * Math.sqrt(areas[p.core] / Math.PI)) / unit });
        }
        const top = Math.min(...kept.map((p) => p.y));
        const foot = Math.max(...kept.map((p) => p.y));
        const middle = (list) => (list.length ? [...list].sort((a, b) => a - b)[list.length >> 1] : 0);
        const sorts = [[], [], []];
        for (const p of kept) sorts[p.wide >= 4 ? 0 : p.wide > 0 || p.strength >= 200 ? 1 : 2].push(p);
        const cores = kept.filter((p) => p.wide > 0).map((p) => p.wide).sort((a, b) => a - b);
        return {
          w, h, count: kept.length, left,
          sorts: sorts.map((list) => ({
            count: list.length,
            strength: middle(list.map((p) => p.strength)),
            wide: middle(list.filter((p) => p.wide > 0).map((p) => p.wide)),
            thirds: [0, 1, 2].map((t) => list.filter((p) => Math.min(2, Math.floor(((p.y - top) / Math.max(1, foot - top)) * 3)) === t).length),
          })),
          cores: [0.1, 0.5, 0.9].map((share) => (cores.length ? cores[Math.min(cores.length - 1, Math.floor(cores.length * share))] : 0)),
        };
      }, { src, cut, place });
      console.log(`lay ${named}, ${r.w} by ${r.h} px: ${placeWord}${place ? `, ${r.left} points left out as off the tree` : ''}; ${r.count} points; cores (brighter than 245) ${r.cores.map((v) => v.toFixed(1)).join(' / ')} thousandths of the height wide at one in ten, in the middle, at nine in ten`);
      ['bare', 'half hidden', 'deep'].forEach((word, k) => {
        const s = r.sorts[k];
        console.log(`  ${word}: ${s.count} (${(s.count / Math.max(1, r.count)).toFixed(2)}); strength in the middle ${s.strength.toFixed(0)}${s.wide > 0 ? `, core in the middle ${s.wide.toFixed(1)}` : ''}; upper, middle and lower third of the points' height ${s.thirds.join(' / ')}`);
      });
    }
  } finally {
    await browser.close();
  }
  process.exit(0);
}

// --frame tells where the tree stands in the first view (the hero wide), as shares of the frame: y from the top of
// the frame's height, x from the left of its width.
// Ours is told by the film's own sum (heroFrame, placeInFilmFrame) on every drawn shoot of the real fir at 7.5 ft
// and at 6 ft: a shoot's foot, middle and end, each 0.7 of a needle farther out. With it, in metres: the widest
// across as that lens sees it, the farthest shoot end from the trunk and its height, and the lowest tips.
// --fork name=value grows a trial tree for this count alone, as --hangs does.
// A picture named after --files is read by the green rule --outline uses for a tree in a room (a place is the
// tree's when its green is no more than 8 under its red and 10 or more over its blue, or 4 or more over its red and
// no more than 8 under its blue, the three summing to 24 or more), in cells of a four hundredth of its height; a
// cell is the tree's when a quarter of its places are; the tree is the largest group of cells that touch or stand
// one cell apart. Only the part of the picture between --left and --right (shares of its width, 0.455 and 0.82)
// and above --low (0.90) is read, so the greenery on the mantel is left out. Told: the highest and lowest cell, the
// widest left and right with the height each stands at, and the half widths left and right of --axis (0.598) in
// bands of a twentieth of the frame's height. A thin leader does not fill a cell and a lit top is too white to
// count, so the top a picture gives is read by eye beside it.
if (process.argv.includes('--frame')) {
  const { existsSync } = await import('node:fs');
  const { resolve } = await import('node:path');
  const forks = process.argv.flatMap((a, i) => (a === '--fork' ? [process.argv[i + 1]] : []));
  await withModules(async (load) => {
    const { setLook, lookSettings } = await load('/src/core/lookSettings.ts');
    setLook('fraser', true);
    for (const told of forks) {
      const [name, value] = told.split('=');
      const path = name.split('.');
      let at = lookSettings.fraser.limbForks;
      for (const part of path.slice(0, -1)) at = at?.[part];
      if (!at || !(path[path.length - 1] in at)) { console.error(`look:sides: the forked growth has no field ${name}`); process.exit(1); }
      at[path[path.length - 1]] = Number(value);
    }
    const { growTree, TWIG_FLOATS } = await load('/src/world/tree/grow.ts');
    const { drawnTwigs } = await load('/src/world/tree/fraser.ts');
    const { heroFrame } = await load('/src/scenes/blockout.ts');
    const { placeInFilmFrame } = await load('/src/film/cameras.ts');
    const { topperBox } = await load('/src/world/trim/standin.ts');
    const needle = lookSettings.fraser.needleLength[1] * 0.7;
    const aspect = 1600 / 893;
    const f = (v) => v.toFixed(3);
    for (const ft of [7.5, 6]) {
      const tree = growTree('fraser', ft, config.seed);
      const twigs = drawnTwigs(tree);
      const camera = heroFrame(tree.height);
      const put = (p) => placeInFilmFrame(camera, aspect, p);
      let [top, low, left, leftY, right, rightY] = [1, 0, 1, 0, 0, 0];
      let [farthest, farthestY, lowest, minX, maxX] = [0, 0, Infinity, 0, 0];
      for (let i = 0; i < twigs.length; i += TWIG_FLOATS) for (const along of [0, 0.5, 1]) {
        const reach = twigs[i + 6] * along;
        const p = [twigs[i] + twigs[i + 3] * reach, twigs[i + 1] + twigs[i + 4] * reach, twigs[i + 2] + twigs[i + 5] * reach];
        const at = put(p);
        if (!at) continue;
        const r = needle / (2 * at.away * at.half);
        top = Math.min(top, at.y - r);
        low = Math.max(low, at.y + r);
        if (at.x - r / aspect < left) { left = at.x - r / aspect; leftY = at.y; }
        if (at.x + r / aspect > right) { right = at.x + r / aspect; rightY = at.y; }
        const out = Math.hypot(p[0], p[2]);
        if (out > farthest) { farthest = out; farthestY = p[1]; }
        lowest = Math.min(lowest, p[1]);
        minX = Math.min(minX, p[0]);
        maxX = Math.max(maxX, p[0]);
      }
      const foot = put([0, 0, 0]);
      const box = topperBox(tree, 'Gold Star', 'Medium');
      const star = put([0, box.top, 0]);
      console.log(`frame ours ${ft} ft${forks.length ? `, a trial tree (${forks.join(', ')})` : ''}: star's top ${f(star.y)} (the stand-in Gold Star, Medium, ${f(box.top)} m); needled tip ${f(top)}; lowest tips ${f(low)}; foot on the floor ${f(foot.y)}; axis x ${f(foot.x)}`);
      console.log(`  widest left x ${f(left)} at y ${f(leftY)}; widest right x ${f(right)} at y ${f(rightY)}; across ${f(right - left)} of the width, ${f((right - left) * aspect)} of the height; tip to lowest tips ${f(low - top)}; tip to foot ${f(foot.y - top)}; across over tip to foot ${f(((right - left) * aspect) / (foot.y - top))}`);
      console.log(`  in metres: across ${f(maxX - minX)} by shoot ends (${f(-minX)} left, ${f(maxX)} right of the trunk), ${f(maxX - minX + 2 * needle)} with the needles; farthest shoot end ${f(farthest)} from the trunk at ${f(farthestY)} over the floor (${f(farthestY / tree.height)} of the height); lowest tips ${f(lowest)} over the floor; the tree ${f(tree.height)} tall, reach ${f(tree.reach)}`);
    }
    setLook('fraser', false);
  });
  const at = process.argv.indexOf('--files');
  const files = at > 0 ? process.argv[at + 1].split(',') : [];
  if (files.length) {
    const { chromium } = await import('playwright');
    const [x0, x1, y1, axis] = [Number(arg('left', '0.455')), Number(arg('right', '0.82')), Number(arg('low', '0.90')), Number(arg('axis', '0.598'))];
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      for (const name of files) {
        const file = resolve(root, name);
        if (!existsSync(file)) { console.log(`frame ${name}: no picture there`); continue; }
        const src = `data:image/${/\.jpe?g$/i.test(name) ? 'jpeg' : 'png'};base64,${readFileSync(file).toString('base64')}`;
        const r = await page.evaluate(async ({ src, x0, x1, y1, axis }) => {
          const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
          const [w, h] = [img.width, img.height];
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const g = c.getContext('2d', { willReadFrequently: true });
          g.drawImage(img, 0, 0);
          const d = g.getImageData(0, 0, w, h).data;
          const tree = (x, y) => {
            if (x < w * x0 || x >= w * x1 || y >= h * y1) return false;
            const i = (y * w + x) * 4;
            const [R, G, B] = [d[i], d[i + 1], d[i + 2]];
            return R + G + B >= 24 && ((G >= R - 8 && G >= B + 10) || (G >= R + 4 && G >= B - 8));
          };
          const cell = Math.max(2, Math.floor(h / 400));
          const [cw, ch] = [Math.floor(w / cell), Math.floor(h / cell)];
          const on = new Uint8Array(cw * ch);
          for (let cy = 0; cy < ch; cy += 1) for (let cx = 0; cx < cw; cx += 1) {
            let n = 0;
            for (let j = 0; j < cell; j += 1) for (let i = 0; i < cell; i += 1) if (tree(cx * cell + i, cy * cell + j)) n += 1;
            if (n * 4 >= cell * cell) on[cy * cw + cx] = 1;
          }
          const grown = new Uint8Array(cw * ch);
          for (let cy = 0; cy < ch; cy += 1) for (let cx = 0; cx < cw; cx += 1) {
            if (on[cy * cw + cx] !== 1) continue;
            for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
              const [qx, qy] = [cx + dx, cy + dy];
              if (qx >= 0 && qy >= 0 && qx < cw && qy < ch) grown[qy * cw + qx] = 1;
            }
          }
          const group = new Int32Array(cw * ch);
          let [best, bestN, groups] = [0, 0, 0];
          const stack = [];
          for (let i = 0; i < cw * ch; i += 1) {
            if (grown[i] !== 1 || group[i] !== 0) continue;
            groups += 1;
            group[i] = groups;
            stack.push(i);
            let n = 0;
            while (stack.length) {
              const k = stack.pop();
              const kx = k % cw, ky = (k - kx) / cw;
              if (on[k] === 1) n += 1;
              for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const [qx, qy] = [kx + dx, ky + dy];
                if (qx < 0 || qy < 0 || qx >= cw || qy >= ch) continue;
                const q = qy * cw + qx;
                if (grown[q] === 1 && group[q] === 0) { group[q] = groups; stack.push(q); }
              }
            }
            if (n > bestN) { bestN = n; best = groups; }
          }
          let [top, low, left, leftY, right, rightY] = [ch, 0, cw, 0, 0, 0];
          const bands = Array.from({ length: 20 }, () => [0, 0]);
          for (let cy = 0; cy < ch; cy += 1) for (let cx = 0; cx < cw; cx += 1) {
            if (on[cy * cw + cx] !== 1 || group[cy * cw + cx] !== best) continue;
            top = Math.min(top, cy);
            low = Math.max(low, cy + 1);
            if (cx < left) { left = cx; leftY = cy; }
            if (cx + 1 > right) { right = cx + 1; rightY = cy; }
            const b = bands[Math.min(19, Math.floor(((cy + 0.5) * cell * 20) / h))];
            b[0] = Math.max(b[0], axis - (cx * cell) / w);
            b[1] = Math.max(b[1], ((cx + 1) * cell) / w - axis);
          }
          return { w, h, cell, top: (top * cell) / h, low: (low * cell) / h, left: (left * cell) / w, leftY: ((leftY + 0.5) * cell) / h, right: (right * cell) / w, rightY: ((rightY + 0.5) * cell) / h, bands };
        }, { src, x0, x1, y1, axis });
        console.log(`frame ${name}, ${r.w} by ${r.h} px, cells of ${r.cell} px, read between x ${x0} and ${x1} above y ${y1}: highest cell ${r.top.toFixed(3)}; lowest cell ${r.low.toFixed(3)}; widest left x ${r.left.toFixed(3)} at y ${r.leftY.toFixed(3)}; widest right x ${r.right.toFixed(3)} at y ${r.rightY.toFixed(3)}; across ${(r.right - r.left).toFixed(3)} of the width, ${(((r.right - r.left) * r.w) / r.h).toFixed(3)} of the height`);
        console.log(`  half widths left + right of x ${axis}, as shares of the width, by bands of 0.05 of the height from the top: ${r.bands.map((b, i) => (b[0] > 0 || b[1] > 0 ? `${(i / 20).toFixed(2)}: ${b[0].toFixed(3)} + ${b[1].toFixed(3)}` : null)).filter(Boolean).join('; ')}`);
      }
    } finally {
      await browser.close();
    }
  }
  process.exit(0);
}

// --outline tells the outline of a tree in a picture by height, so that pictures of different sizes and rooms can
// be read beside each other: npm run look:sides -- --outline --files a.png,b.jpg@1280:170:760:1060#room
// (a file may name a cut as x:y:width:height after an @, and the word room after a #).
// A file may also give the tree's own frame as =top:foot before the #, as shares of the picture's (or the cut's)
// height: a.png=0.075:0.785. The bands are then cut by that frame and not by what the picture reads as tree, so a
// before and an after are told in the same bands whatever the lowest boughs touch.
// On a study picture (grey paper) a place is the tree's when its green stands 4 or more over its red and 2 or more
// over its blue, or when it is the tan of young wood (red 6 or more over green, green 12 or more over blue, luma 60
// or over). With the word room (a tree before a warm wall) a place is the tree's when its green is no more than 8
// under its red and 10 or more over its blue, or 4 or more over its red and no more than 8 under its blue; tan is
// the wall there and is not counted. In both the three colours must sum to 24 or more, so a needle in black shade
// is not counted: on a study picture read the lamp's side (the left), in the approved room the side before the
// plain wall (the right; shelves stand behind the left).
// The picture is read in cells of a two hundredth of its height; a cell is the tree's when a quarter of its places
// are; the tree is the largest group of cells that touch or stand one cell apart. Its top is its highest cell and its
// foot the lowest row of cells that is at least a tenth as wide as the widest. Told in twenty bands from the top
// down: the widest row of the band and its middle row, as shares of the tree's height in the picture, and how much
// of the widest row is tree (cover). Then the waists: every band above the widest that is narrower than 0.95 of
// the widest band over it, with how much narrower; the width at each tenth beside an even cone from the top to
// the widest band; and on a study picture the bare top: how far down from the top the tree stays narrower than a
// twentieth of its height.
if (process.argv.includes('--outline')) {
  const { chromium } = await import('playwright');
  const { existsSync } = await import('node:fs');
  const { resolve } = await import('node:path');
  const at = process.argv.indexOf('--files');
  const files = at > 0 ? process.argv[at + 1].split(',') : [];
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const told of files) {
      const [spec, word] = told.split('#');
      const [named, frameText] = spec.split('=');
      const [name, cutText] = named.split('@');
      const frame = frameText ? frameText.split(':').map(Number) : null;
      const file = resolve(root, name);
      if (!existsSync(file)) { console.log(`outline ${name}: no picture there`); continue; }
      const cut = cutText ? cutText.split(':').map(Number) : null;
      const src = `data:image/${/\.jpe?g$/i.test(name) ? 'jpeg' : 'png'};base64,${readFileSync(file).toString('base64')}`;
      const r = await page.evaluate(async ({ src, cut, room, frame }) => {
        const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
        const [x, y, w, h] = cut ?? [0, 0, img.width, img.height];
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, -x, -y);
        const d = g.getImageData(0, 0, w, h).data;
        const tree = (i) => {
          const [R, G, B] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
          if (R + G + B < 24) return false;
          if (room) return (G >= R - 8 && G >= B + 10) || (G >= R + 4 && G >= B - 8);
          return (G >= R + 4 && G >= B + 2) || (R >= G + 6 && G >= B + 12 && 0.2126 * R + 0.7152 * G + 0.0722 * B >= 60);
        };
        const cell = Math.max(1, Math.round(h / 200));
        const [cw, ch] = [Math.floor(w / cell), Math.floor(h / cell)];
        const on = new Uint8Array(cw * ch);
        for (let cy = 0; cy < ch; cy += 1) for (let cx = 0; cx < cw; cx += 1) {
          let n = 0;
          for (let j = 0; j < cell; j += 1) for (let i = 0; i < cell; i += 1) if (tree((cy * cell + j) * w + cx * cell + i)) n += 1;
          if (n * 4 >= cell * cell) on[cy * cw + cx] = 1;
        }
        // The largest group of cells that touch by a side or a corner or stand one cell apart: the groups are found
        // on the cells grown by one cell all round, and only the tree's own cells of the largest are kept.
        const grown = new Uint8Array(cw * ch);
        for (let cy = 0; cy < ch; cy += 1) for (let cx = 0; cx < cw; cx += 1) {
          if (on[cy * cw + cx] !== 1) continue;
          for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
            const [qx, qy] = [cx + dx, cy + dy];
            if (qx >= 0 && qy >= 0 && qx < cw && qy < ch) grown[qy * cw + qx] = 1;
          }
        }
        const group = new Int32Array(cw * ch);
        let [best, bestN, groups] = [0, 0, 0];
        const stack = [];
        for (let i = 0; i < cw * ch; i += 1) {
          if (grown[i] !== 1 || group[i] !== 0) continue;
          groups += 1;
          group[i] = groups;
          stack.push(i);
          let n = 0;
          while (stack.length) {
            const k = stack.pop();
            const kx = k % cw, ky = (k - kx) / cw;
            if (on[k] === 1) n += 1;
            for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
              const [qx, qy] = [kx + dx, ky + dy];
              if (qx < 0 || qy < 0 || qx >= cw || qy >= ch) continue;
              const q = qy * cw + qx;
              if (grown[q] === 1 && group[q] === 0) { group[q] = groups; stack.push(q); }
            }
          }
          if (n > bestN) { bestN = n; best = groups; }
        }
        const left = new Array(ch).fill(-1);
        const right = new Array(ch).fill(-1);
        const count = new Array(ch).fill(0);
        for (let cy = 0; cy < ch; cy += 1) for (let cx = 0; cx < cw; cx += 1) if (on[cy * cw + cx] === 1 && group[cy * cw + cx] === best) { if (left[cy] < 0) left[cy] = cx; right[cy] = cx; count[cy] += 1; }
        const wide = (cy) => (left[cy] < 0 ? 0 : right[cy] - left[cy] + 1);
        let top = 0;
        while (top < ch && left[top] < 0) top += 1;
        let widest = 0;
        for (let cy = top; cy < ch; cy += 1) widest = Math.max(widest, wide(cy));
        let foot = ch - 1;
        while (foot > top && wide(foot) * 10 < widest) foot -= 1;
        // A given frame stands in place of the top and the foot read off the picture.
        if (frame) {
          top = Math.min(ch - 2, Math.max(0, Math.round((frame[0] * h) / cell)));
          foot = Math.min(ch - 1, Math.max(top + 1, Math.round((frame[1] * h) / cell) - 1));
        }
        const tall = foot - top + 1;
        // The axis: the middle of the highest twentieth of the tree, where the leader stands.
        let [axis, axisN] = [0, 0];
        for (let cy = top; cy < top + Math.max(1, Math.round(tall / 20)); cy += 1) if (left[cy] >= 0) { axis += (left[cy] + right[cy] + 1) / 2; axisN += 1; }
        axis /= Math.max(1, axisN);
        const bands = [];
        for (let b = 0; b < 20; b += 1) {
          const [a, z] = [top + Math.round((b * tall) / 20), top + Math.round(((b + 1) * tall) / 20)];
          const rows = [];
          for (let cy = a; cy < Math.max(z, a + 1); cy += 1) rows.push(cy);
          rows.sort((p, q) => wide(p) - wide(q));
          const most = rows[rows.length - 1];
          const mid = rows[rows.length >> 1];
          bands.push({ from: b / 20, widest: wide(most) / tall, middle: wide(mid) / tall, cover: count[most] / Math.max(1, wide(most)), left: left[most] < 0 ? 0 : (axis - left[most]) / tall, right: left[most] < 0 ? 0 : (right[most] + 1 - axis) / tall });
        }
        let bare = 0;
        while (top + bare < foot && wide(top + bare) * 20 < tall) bare += 1;
        return { w, h, cell, groups, share: bestN / Math.max(1, on.reduce((p, q) => p + q, 0)), top: (top * cell) / h, foot: ((foot + 1) * cell) / h, tall: (tall * cell) / h, bands, bare: bare / tall };
      }, { src, cut, room: word === 'room', frame });
      console.log(`outline ${told}, ${r.w} by ${r.h} px, cells of ${r.cell} px, read as ${word === 'room' ? 'a tree in a room' : 'a tree on paper'}: the tree from ${r.top.toFixed(3)} to ${r.foot.toFixed(3)} of the picture's height (${r.tall.toFixed(3)} tall${frame ? ', the frame as given' : ''}); the largest group holds ${(100 * r.share).toFixed(1)} percent of the cells found, of ${r.groups} groups`);
      console.log('  from the top   widest row   middle row   left of the axis   right of it   cover   (widths as shares of the tree\'s height in the picture)');
      for (const b of r.bands) console.log(`  ${b.from.toFixed(2)} to ${(b.from + 0.05).toFixed(2)}   ${b.widest.toFixed(3)}        ${b.middle.toFixed(3)}        ${b.left.toFixed(3)}              ${b.right.toFixed(3)}         ${b.cover.toFixed(2)}`);
      let widestBand = 0;
      for (let b = 0; b < 20; b += 1) if (r.bands[b].widest > r.bands[widestBand].widest) widestBand = b;
      const waists = [];
      let over = 0;
      for (let b = 0; b < widestBand; b += 1) {
        if (r.bands[b].widest < 0.95 * over) waists.push(`${b / 20} to ${(b + 1) / 20}: ${r.bands[b].widest.toFixed(3)} under ${over.toFixed(3)} above it (${(100 * (1 - r.bands[b].widest / over)).toFixed(0)} percent narrower)`);
        over = Math.max(over, r.bands[b].widest);
      }
      console.log(`  the widest band stands ${widestBand / 20} to ${(widestBand + 1) / 20} from the top, ${r.bands[widestBand].widest.toFixed(3)} wide; waists above it: ${waists.length ? waists.join('; ') : 'none'}`);
      const tenths = [];
      for (let t = 1; t <= 9; t += 1) {
        const b = r.bands[t * 2 - 1];
        const cone = (r.bands[widestBand].widest * Math.min(1, (t / 10) / ((widestBand + 1) / 20)));
        tenths.push(`${t / 10}: ${b.widest.toFixed(3)} (cone ${cone.toFixed(3)}, ${b.widest >= cone ? '+' : ''}${(100 * (b.widest / cone - 1)).toFixed(0)} percent)`);
      }
      console.log(`  beside an even cone from the top to the widest band, the band that ends at each tenth: ${tenths.join('; ')}`);
      if (word !== 'room') console.log(`  the bare top: the tree stays narrower than a twentieth of its height for the first ${r.bare.toFixed(3)} of it`);
    }
  } finally {
    await browser.close();
  }
  process.exit(0);
}

// --points counts the bulb points of a picture by one rule, on the approved pictures of the lit tree and on ours:
// npm run look:sides -- --points [--of strand,strand-alone]. A point is a group of 4 pixels or more that touch by a
// side, each brighter than the level (luma 0.2126 R + 0.7152 G + 0.0722 B over 245, and again over 225) with red
// not under blue: the lead's rule, which gives 218 points on the approved S1-lights. Told: the count, each point's nearest neighbour (mean in pixels, its spread over its
// mean, the share nearer than half the mean), the middle point's size, the count in each third of the height, and
// the share of the picture brighter than 250. Also the tone of the tree's middle (the share darker than luma 30,
// brighter than 230, the mean) and the mean of the top left corner, a place far from any bulb.
// The approved tree is cut out at full size (760 by 1060 from 1280, 170).
// The edges: the points' height is cut in eight bands; in each the half width on a side is the farthest point from
// the middle line (the middle point across), and a point is in the outer fifth when it stands farther out than 0.8
// of that. Every band counts its own farthest point, so the share is never 0; a strand that runs round the outside
// of a crown gives about a fifth on each side, bulbs spread evenly through it a tenth.
if (process.argv.includes('--points')) {
  const { chromium } = await import('playwright');
  const { existsSync } = await import('node:fs');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const read = (file, type, cut) => page.evaluate(async ({ src, cut }) => {
      const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
      const [x, y, w, h] = cut ?? [0, 0, img.width, img.height];
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, -x, -y);
      const d = g.getImageData(0, 0, w, h).data;
      const luma = (i) => 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2];
      let bright = 0;
      for (let i = 0; i < w * h; i += 1) if (luma(i) > 250) bright += 1;
      // The tone of the tree's middle (from 0.33 to 0.72 of the width, 0.28 to 0.85 of the height) and of the corner
      // at the top left (a tenth each way), which is far from any bulb.
      const tone = { dark: 0, bright: 0, mean: 0, n: 0 };
      for (let y = Math.round(h * 0.28); y < Math.round(h * 0.85); y += 1) {
        for (let x = Math.round(w * 0.33); x < Math.round(w * 0.72); x += 1) {
          const l = luma(y * w + x);
          tone.n += 1;
          tone.mean += l;
          if (l < 30) tone.dark += 1;
          if (l > 230) tone.bright += 1;
        }
      }
      let corner = 0;
      let cornerN = 0;
      for (let y = 0; y < Math.round(h * 0.1); y += 1) for (let x = 0; x < Math.round(w * 0.1); x += 1) { corner += luma(y * w + x); cornerN += 1; }
      const out = { w, h, bright: bright / (w * h), tone: { dark: tone.dark / tone.n, bright: tone.bright / tone.n, mean: tone.mean / tone.n }, corner: corner / cornerN, levels: [] };
      for (const level of [245, 225]) {
        const on = new Uint8Array(w * h);
        for (let i = 0; i < w * h; i += 1) if (luma(i) > level && d[i * 4] >= d[i * 4 + 2]) on[i] = 1;
        const points = [];
        const stack = [];
        for (let i = 0; i < w * h; i += 1) {
          if (on[i] !== 1) continue;
          on[i] = 2;
          stack.push(i);
          let n = 0, sx = 0, sy = 0;
          while (stack.length) {
            const k = stack.pop();
            const kx = k % w, ky = (k - kx) / w;
            n += 1; sx += kx; sy += ky;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const nx = kx + dx, ny = ky + dy;
              if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
              const q = ny * w + nx;
              if (on[q] === 1) { on[q] = 2; stack.push(q); }
            }
          }
          if (n >= 4) points.push([sx / n, sy / n, n]);
        }
        const nn = points.map((p, i) => { let best = Infinity; for (let j = 0; j < points.length; j += 1) if (j !== i) best = Math.min(best, Math.hypot(p[0] - points[j][0], p[1] - points[j][1])); return best; });
        const mean = nn.reduce((t, v) => t + v, 0) / (nn.length || 1);
        const spread = Math.sqrt(nn.reduce((t, v) => t + (v - mean) * (v - mean), 0) / (nn.length || 1));
        const sizes = points.map((p) => p[2]).sort((a, b) => a - b);
        const thirds = [0, 0, 0];
        for (const p of points) thirds[Math.min(2, Math.floor((p[1] / h) * 3))] += 1;
        // The edges, and how far under the top of the picture the highest point stands.
        const xs = points.map((p) => p[0]).sort((a, b) => a - b);
        const mid = xs[xs.length >> 1] ?? 0;
        const top = Math.min(...points.map((p) => p[1]));
        const foot = Math.max(...points.map((p) => p[1]));
        const BANDS = 8;
        const widest = Array.from({ length: BANDS }, () => [0, 0]);
        const bandOf = (p) => Math.min(BANDS - 1, Math.floor(((p[1] - top) / Math.max(1, foot - top)) * BANDS));
        for (const p of points) { const side = p[0] < mid ? 0 : 1; widest[bandOf(p)][side] = Math.max(widest[bandOf(p)][side], Math.abs(p[0] - mid)); }
        const edge = [0, 0];
        for (const p of points) { const side = p[0] < mid ? 0 : 1; if (Math.abs(p[0] - mid) > 0.8 * widest[bandOf(p)][side]) edge[side] += 1; }
        out.levels.push({ level, count: points.length, mean, over: mean > 0 ? spread / mean : 0, near: nn.filter((v) => v < mean / 2).length / (nn.length || 1), size: sizes[sizes.length >> 1] ?? 0, thirds, edge: edge.map((n) => n / (points.length || 1)), top: points.length ? top / h : 0 });
      }
      return out;
    }, { src: `data:image/${type};base64,` + readFileSync(file).toString('base64'), cut });
    const say = (name, r) => {
      console.log(`points ${name}, ${r.w} by ${r.h} px: brighter than 250 ${r.bright.toFixed(4)} of the picture`);
      console.log(`  tone of the tree's middle (0.33 to 0.72 across, 0.28 to 0.85 down): darker than luma 30 ${r.tone.dark.toFixed(2)}, brighter than 230 ${r.tone.bright.toFixed(3)}, mean luma ${r.tone.mean.toFixed(1)}; the top left corner (a tenth each way) mean luma ${r.corner.toFixed(2)}`);
      for (const l of r.levels) console.log(`  over luma ${l.level}: ${l.count} points; nearest neighbour ${l.mean.toFixed(1)} px in the mean, spread over mean ${l.over.toFixed(2)}, nearer than half the mean ${l.near.toFixed(2)}; the middle point ${l.size} px in size; top, middle and bottom third of the height ${l.thirds.join(' / ')} (${l.thirds.map((n) => (n / (l.count || 1)).toFixed(2)).join(' / ')} of the count); in the outer fifth of the half width, left and right, ${l.edge.map((e) => e.toFixed(2)).join(' and ')} of the count; the highest point ${l.top.toFixed(3)} of the picture's height under its top`);
    };
    const CUT = [1280, 170, 760, 1060];
    for (const key of ['S1-lights', 'S1-out']) say(`approved ${key}, the tree cut out at ${CUT.join(', ')}`, await read(join(root, 'references', 'approved', `${key}.jpg`), 'jpeg', CUT));
    const at = process.argv.indexOf('--of');
    for (const id of (at > 0 ? process.argv[at + 1] : 'strand').split(',')) {
      const file = join(root, 'out', 'work', 'look', 'views', `${id}.png`);
      if (!existsSync(file)) { console.log(`points ours ${id}: no picture at ${file.slice(root.length + 1)} (npm run look:views -- --look fraser,lights --only ${id})`); continue; }
      say(`ours ${id}, whole`, await read(file, 'png', null));
    }
  } finally {
    await browser.close();
  }
  process.exit(0);
}

if (process.argv.includes('--drawn') || process.argv.includes('--m1') || process.argv.includes('--under')) {
  const { chromium } = await import('playwright');
  const { existsSync } = await import('node:fs');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const pixels = (file, type) => page.evaluate(async (src) => {
      const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      window.__d = g.getImageData(0, 0, img.width, img.height).data;
      window.__w = img.width;
      return [img.width, img.height];
    }, `data:image/${type};base64,` + readFileSync(file).toString('base64'));
    // Cuts across one needle's under side, from its one edge to its other, placed by hand, each the mean of three
    // rows. A place of the cut counts as band when its weakest colour is over three quarters of its strongest (pale),
    // and as the green beside the band when it is not: the same rule on the approved picture and on ours. Told: how
    // much of the cut is band, the two colours, and the band over the green beside it in linear light.
    const cuts = async (name, key, list) => {
      const read = await page.evaluate(({ key, list }) => {
        const d = window[key];
        const W = window.__w;
        const lin = (u8) => { const u = u8 / 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
        return list.map(([row, x0, x1]) => {
          const band = [0, 0, 0, 0, 0];
          const green = [0, 0, 0, 0, 0];
          for (let x = x0; x <= x1; x += 1) {
            const c = [0, 0, 0];
            for (let y = row - 1; y <= row + 1; y += 1) for (let k = 0; k < 3; k += 1) c[k] += d[(y * W + x) * 4 + k] / 3;
            const to = Math.min(c[0], c[1], c[2]) > 0.75 * Math.max(c[0], c[1], c[2]) ? band : green;
            for (let k = 0; k < 3; k += 1) to[k] += c[k];
            to[3] += 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
            to[4] += 1;
          }
          return { band, green };
        });
      }, { key, list });
      const sum = { share: 0, over: 0 };
      list.forEach(([row, x0, x1], i) => {
        const { band, green } = read[i];
        const col = (q) => q.slice(0, 3).map((v) => (v / Math.max(1, q[4])).toFixed(0)).join(' ');
        const share = band[4] / (band[4] + green[4]);
        const over = (band[3] / Math.max(1, band[4])) / (green[3] / Math.max(1, green[4]));
        sum.share += share / list.length;
        sum.over += over / list.length;
        console.log(`${name} cut across a needle, row ${row} x ${x0} to ${x1} (${x1 - x0 + 1} places): band ${share.toFixed(2)} of the breadth, ${col(band)}; the green beside it ${col(green)}; band over that green in linear light ${over.toFixed(1)}`);
      });
      console.log(`${name} cuts, mean of ${list.length}: band ${sum.share.toFixed(2)} of the breadth seen; band over the green beside it ${sum.over.toFixed(1)} in linear light`);
    };
    if (process.argv.includes('--drawn')) {
      const ids = ['faces-beside', 'faces-under10', 'faces-over10', 'faces-m1', 'faces-m1-over', 'faces-above', 'faces-near-lit', 'faces-far-lit', 'faces-near-mid', 'faces-far-mid', 'faces-tree', 'faces-tree-tall', 'faces-tree-near', 'faces-tree-tall-near', 'faces-under'];
      for (const id of ids) {
        const file = join(root, 'out', 'work', 'look', 'views', `${id}.png`);
        if (!existsSync(file)) { console.log(`drawn ${id}: not drawn (npm run look:views -- --only faces first)`); continue; }
        const [w, h] = await pixels(file, 'png');
        const sum = await page.evaluate(() => {
          const d = window.__d;
          const lin = (u8) => { const u = u8 / 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
          // The fullest red and the fullest blue of the picture: a place of one face alone reads so.
          let top = 0;
          for (let o = 0; o < d.length; o += 4) top = Math.max(top, lin(d[o]) - lin(d[o + 1]), lin(d[o + 2]) - lin(d[o + 1]));
          let upper = 0;
          let banded = 0;
          let wood = 0;
          for (let o = 0; o < d.length; o += 4) {
            const g = lin(d[o + 1]);
            const r = Math.max(0, lin(d[o]) - g);
            const b = Math.max(0, lin(d[o + 2]) - g);
            upper += r / top;
            banded += b / top;
            if (d[o + 1] > d[o] + 40 && d[o + 1] > d[o + 2] + 40) wood += 1;
          }
          return { upper, banded, wood };
        });
        const all = sum.upper + sum.banded;
        console.log(`drawn ${id.padEnd(15)} banded face ${(sum.banded / Math.max(1e-9, all)).toFixed(2)} of the needle faces seen; needles fill ${((all / (w * h)) * 100).toFixed(1)} percent of the picture (${w} by ${h}), wood ${((sum.wood / (w * h)) * 100).toFixed(1)} percent`);
      }
    } else if (process.argv.includes('--under')) {
      const lit = join(root, 'out', 'work', 'look', 'views', 'under.png');
      const flat = join(root, 'out', 'work', 'look', 'views', 'faces-under.png');
      if (!existsSync(lit) || !existsSync(flat)) { console.error('look:sides --under: no picture yet (npm run look:views -- --only under; -- --only faces,faces-under)'); process.exit(1); }
      const places = [
        ['band ', 100, 785, 790], ['band ', 130, 848, 854], ['band ', 160, 972, 979], ['band ', 220, 731, 737], ['band ', 250, 565, 572], ['band ', 250, 863, 868],
        ['upper, lit', 320, 425, 455], ['upper, out of its shine', 280, 314, 332],
      ];
      const [w, h] = await pixels(lit, 'png');
      await page.evaluate(() => { window.__lit = window.__d; });
      const [fw, fh] = await pixels(flat, 'png');
      if (fw !== w || fh !== h) { console.error('look:sides --under: the two pictures are not of one size'); process.exit(1); }
      const read = await page.evaluate((places) => {
        const lit = window.__lit;
        const flat = window.__d;
        const W = window.__w;
        const lin = (u8) => { const u = u8 / 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
        let top = 0;
        for (let o = 0; o < flat.length; o += 4) top = Math.max(top, lin(flat[o]) - lin(flat[o + 1]), lin(flat[o + 2]) - lin(flat[o + 1]));
        const faces = (o) => { const g = lin(flat[o + 1]); return [Math.max(0, lin(flat[o]) - g) / top, Math.max(0, lin(flat[o + 2]) - g) / top]; };
        const at = places.map(([, row, x0, x1]) => {
          const s = [0, 0, 0, 0, 0];
          let n = 0;
          for (let y = row - 1; y <= row + 1; y += 1) for (let x = x0; x <= x1; x += 1) { const o = (y * W + x) * 4; const f = faces(o); for (let k = 0; k < 3; k += 1) s[k] += lit[o + k]; s[3] += f[0]; s[4] += f[1]; n += 1; }
          return s.map((v) => v / n);
        });
        // With no hand in it: every place that is wholly one face, the mean of each kind in linear light.
        const whole = { upper: [0, 0, 0, 0], banded: [0, 0, 0, 0] };
        for (let o = 0; o < flat.length; o += 4) {
          const f = faces(o);
          const kind = f[0] >= 0.95 ? 'upper' : f[1] >= 0.95 ? 'banded' : null;
          if (!kind) continue;
          for (let k = 0; k < 3; k += 1) whole[kind][k] += lin(lit[o + k]);
          whole[kind][3] += 1;
        }
        return { at, whole };
      }, places);
      const lin = (u8) => { const u = u8 / 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
      const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
      console.log(`under our picture ${w} by ${h} (out/work/look/views/under.png)`);
      places.forEach((p, i) => console.log(`under ${p[0].padEnd(24)} row ${p[1]} x ${p[2]} to ${p[3]}: ${read.at[i].slice(0, 3).map((v) => v.toFixed(0)).join(' ')}, red over green ${(read.at[i][0] / read.at[i][1]).toFixed(2)}, blue over green ${(read.at[i][2] / read.at[i][1]).toFixed(2)}, linear light ${lum(read.at[i]).toFixed(3)}; the place is ${read.at[i][3].toFixed(2)} upper face, ${read.at[i][4].toFixed(2)} banded face`));
      const bands = [0, 1, 2].map((k) => read.at.slice(0, 6).reduce((a, c) => a + c[k], 0) / 6);
      const linear = [0, 1, 2].map((k) => lin(bands[k]));
      console.log(`under bands, mean of six: ${bands.map((v) => v.toFixed(0)).join(' ')}, red over green ${(bands[0] / bands[1]).toFixed(2)}, blue over green ${(bands[2] / bands[1]).toFixed(2)}; in linear light red over green ${(linear[0] / linear[1]).toFixed(2)}, blue over green ${(linear[2] / linear[1]).toFixed(2)}`);
      console.log(`under band over upper face in linear light: ${(lum(bands) / lum(read.at[6])).toFixed(1)} against the lit upper face, ${(lum(bands) / lum(read.at[7])).toFixed(1)} against the upper face out of its shine`);
      const back = (v) => Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255);
      const tell = (name) => { const q = read.whole[name]; const m = q.slice(0, 3).map((v) => v / Math.max(1, q[3])); return { m, text: `${q[3]} places, mean in linear light as a colour ${m.map(back).join(' ')}, red over green ${(m[0] / m[1]).toFixed(2)}, blue over green ${(m[2] / m[1]).toFixed(2)} in linear light` }; };
      const up = tell('upper');
      const under = tell('banded');
      const lumOf = (m) => 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2];
      console.log(`under places wholly upper face: ${up.text}`);
      console.log(`under places wholly banded face (bands and the green beside them): ${under.text}`);
      console.log(`under whole banded face over whole upper face in linear light: ${(lumOf(under.m) / lumOf(up.m)).toFixed(2)}`);
      await cuts('under', '__lit', [[100, 778, 796], [100, 858, 877], [130, 842, 863], [160, 967, 988], [190, 731, 761]]);
    } else {
      const [w, h] = await pixels(join(root, 'references', 'approved', 'M1.jpg'), 'jpeg');
      const places = [
        ['band ', 300, 1247, 1262], ['band ', 300, 1280, 1292], ['band ', 420, 1021, 1036], ['band ', 420, 1054, 1063], ['band ', 500, 454, 463], ['band ', 640, 302, 311],
        ['upper, lit', 300, 1019, 1067], ['upper, out of its shine', 420, 985, 1009],
      ];
      const read = await page.evaluate((places) => places.map(([, row, x0, x1]) => {
        const s = [0, 0, 0];
        let n = 0;
        for (let y = row - 1; y <= row + 1; y += 1) for (let x = x0; x <= x1; x += 1) { const o = (y * window.__w + x) * 4; for (let k = 0; k < 3; k += 1) s[k] += window.__d[o + k]; n += 1; }
        return s.map((v) => v / n);
      }), places);
      const lin = (u8) => { const u = u8 / 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
      const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
      console.log(`m1 approved picture ${w} by ${h}`);
      places.forEach((p, i) => console.log(`m1 ${p[0].padEnd(24)} row ${p[1]} x ${p[2]} to ${p[3]}: ${read[i].map((v) => v.toFixed(0)).join(' ')}, red over green ${(read[i][0] / read[i][1]).toFixed(2)}, blue over green ${(read[i][2] / read[i][1]).toFixed(2)}, linear light ${lum(read[i]).toFixed(3)}`));
      const bands = [0, 1, 2].map((k) => read.slice(0, 6).reduce((a, c) => a + c[k], 0) / 6);
      const linear = [0, 1, 2].map((k) => lin(bands[k]));
      console.log(`m1 bands, mean of six: ${bands.map((v) => v.toFixed(0)).join(' ')}, red over green ${(bands[0] / bands[1]).toFixed(2)}, blue over green ${(bands[2] / bands[1]).toFixed(2)}; in linear light red over green ${(linear[0] / linear[1]).toFixed(2)}, blue over green ${(linear[2] / linear[1]).toFixed(2)}`);
      console.log(`m1 band over upper face in linear light: ${(lum(bands) / lum(read[6])).toFixed(1)} against the lit upper face, ${(lum(bands) / lum(read[7])).toFixed(1)} against the upper face out of its shine`);
      await cuts('m1', '__d', [[300, 1237, 1299], [420, 1013, 1071], [500, 446, 503], [640, 289, 352]]);
    }
  } finally {
    await browser.close();
  }
  process.exit(0);
}

await withModules(async (load) => {
  const { lookSettings, setLook, layTop } = await load('/src/core/lookSettings.ts');
  const { growTree, TWIG_FLOATS } = await load('/src/world/tree/grow.ts');
  const { drawnTwigs } = await load('/src/world/tree/fraser.ts');
  const { CAMERAS } = await load('/src/world/study/scene.ts');
  setLook('fraser', true);
  // --word name (more than once) switches a trial word of the look on for this run alone: --word boughs
  const words = process.argv.flatMap((w, i) => (w === '--word' ? [process.argv[i + 1] ?? ''] : [])).filter(Boolean);
  for (const word of words) setLook(word, true);
  const lift = arg('lift', '');
  const curve = arg('curve', '');
  if (lift) lookSettings.fraser.limbForks.over.lift = lift.split(',').map(Number);
  if (curve) lookSettings.fraser.limbForks.over.liftCurve = Number(curve);
  // --set name=value (more than once) sets a number or a list of the Fraser fir's settings for this run of the tool
  // alone, to try the needles' stance by the count before any picture is drawn: --set twist=0 --set underFan=[-12,30]
  const sets = process.argv.flatMap((w, i) => (w === '--set' ? [process.argv[i + 1] ?? ''] : []));
  for (const one of sets) {
    const [name, value] = one.split('=');
    if (!(name in lookSettings.fraser)) { console.error(`look:sides: the Fraser fir has no setting ${name}`); process.exit(1); }
    lookSettings.fraser[name] = JSON.parse(value);
  }
  // --fork name=value (more than once) sets one field of the forked growth for this run alone, by its dotted name
  // under lookSettings.fraser.limbForks: --fork between=4 --fork over.betweenReach=0.7 --fork liftSway=20
  for (const one of process.argv.flatMap((w, i) => (w === '--fork' ? [process.argv[i + 1] ?? ''] : []))) {
    const [name, value] = one.split('=');
    const path = name.split('.');
    let at = lookSettings.fraser.limbForks;
    for (const step of path.slice(0, -1)) at = at?.[step];
    if (!at || !(path[path.length - 1] in at)) { console.error(`look:sides: the forked growth has no field ${name}`); process.exit(1); }
    at[path[path.length - 1]] = JSON.parse(value);
  }
  // --light name=value (more than once) sets one field of the strand's settings for this run alone, by its dotted
  // name under lookSettings.lights, to read a lay by the count before any picture is drawn:
  // --strand --counts 400 --light lay.rise=1 --light lay.top=0.4
  for (const one of process.argv.flatMap((w, i) => (w === '--light' ? [process.argv[i + 1] ?? ''] : []))) {
    const [name, value] = one.split('=');
    const path = name.split('.');
    let at = lookSettings.lights;
    for (const step of path.slice(0, -1)) at = at?.[step];
    if (!at || !(path[path.length - 1] in at)) { console.error(`look:sides: the strand has no setting ${name}`); process.exit(1); }
    at[path[path.length - 1]] = JSON.parse(value);
  }
  // --top tells the top of the fir at both heights, for a topper's seat: where the top whorl leaves the trunk, how
  // high its shoots end, how much leader stands over them, the real strand's last turn and its highest bulb and
  // wire, the lowest place a topper's sleeve may begin (src/world/tree/build.ts, topperSeat) and what of the tree
  // stands over that place. Numbers only; nothing is drawn.
  if (process.argv.includes('--top')) {
    const { windStrand, BULB_FLOATS, WIRE_FLOATS } = await load('/src/world/lights/strand.ts');
    const { topperSeat } = await load('/src/world/tree/build.ts');
    setLook('lights', true);
    const lay = lookSettings.lights.lay;
    const m = (v) => v.toFixed(3);
    for (const ft of [6, 7.5]) {
      const t = growTree('fraser', ft, config.seed);
      // The share in force: the lay's, or the lower one when a word asks for it.
      const share = typeof layTop === 'function' ? layTop() : lay.top;
      const last = t.highest + (t.height - t.highest) * share;
      const seat = typeof topperSeat === 'function' ? topperSeat(t) : null;
      const whorl = [];
      let onLine = 0;
      let cut = 0;
      let whole = 0;
      let others = 0;
      let nearest = Infinity;
      for (let i = 0; i < t.twigCount; i += 1) {
        const o = i * TWIG_FLOATS;
        const out = Math.hypot(t.twigs[o], t.twigs[o + 2]);
        const length = t.twigs[o + 6];
        const end = [t.twigs[o] + t.twigs[o + 3] * length, t.twigs[o + 1] + t.twigs[o + 4] * length, t.twigs[o + 2] + t.twigs[o + 5] * length];
        if (out < 0.03 && Math.abs(t.twigs[o + 1] - t.highest) < 0.02) whorl.push(end[1]);
        const top = Math.max(t.twigs[o + 1], end[1]);
        if (out < 1e-3) {
          onLine += 1;
          if (seat !== null && top > seat) cut += 1;
          if (seat !== null && Math.min(t.twigs[o + 1], end[1]) >= seat) whole += 1;
        } else if (seat !== null && top > seat) {
          others += 1;
          nearest = Math.min(nearest, end[1] > t.twigs[o + 1] ? Math.hypot(end[0], end[2]) : out);
        }
      }
      whorl.sort((a, b) => a - b);
      console.log(`top ${ft} ft: the tree's height ${m(t.height)} m; the top whorl leaves the trunk at ${m(t.highest)}, its ${whorl.length} shoots end at ${m(whorl[0])} to ${m(whorl[whorl.length - 1])}; the leader over the whorl's root ${m(t.height - t.highest)}, over its shoots' ends ${m(t.height - whorl[whorl.length - 1])} to ${m(t.height - whorl[0])}`);
      console.log(`  the strand's last turn (the lay's share ${share} of the leader) at ${m(last)}`);
      for (const count of [400, 750]) {
        const s = windStrand(t, count, config.seed);
        let bulb = -Infinity;
        let wire = -Infinity;
        for (let b = 0; b < s.count; b += 1) bulb = Math.max(bulb, s.bulbs[b * BULB_FLOATS + 1]);
        for (let i = 0; i < s.wirePoints; i += 1) wire = Math.max(wire, s.wire[i * WIRE_FLOATS + 1]);
        console.log(`  ${count} bulbs, ${s.standIn ? 'the stand-in winding' : 'the real strand'}: the highest bulb's place ${m(bulb)}, the wire's highest ${m(wire)}`);
      }
      if (seat === null) { console.log('  no seat is handed for this tree'); continue; }
      console.log(`  the seat: a topper's sleeve may begin at ${m(seat)}, ${m(seat - last)} over the last turn and ${m(t.height - seat)} under the tree's height`);
      console.log(`  with the leader cut there: of ${onLine} twigs that begin on the trunk's line ${cut} are cut (${whole} of them whole); ${others} other shoots have a part over the seat${others > 0 ? `, the nearest ${m(nearest)} m from the trunk's line` : ''}`);
    }
    return;
  }
  // --hangs tells the hang points of the design's seed at both heights against their floors, with the limbs and
  // twigs grown, and nothing else: the first reading of any trial of the growth.
  if (process.argv.includes('--hangs')) {
    for (const [ft, floor] of [[6, 266], [7.5, 405]]) {
      const t = growTree('fraser', ft, config.seed);
      console.log(`hangs ${ft} ft: ${t.hangCount} hang points (floor ${floor}${t.hangCount < floor ? ', UNDER IT' : ''}); ${t.limbCount} pieces of wood, ${t.twigCount} shoots`);
      if (process.argv.includes('--widest')) {
        // --widest: by the mark the tree keeps beside its hang points, the widest ball that hangs at each place
        // with no wood before it and no more shoots than a rung of the pick allows; told by thirds of the crown's
        // height (from the lowest hang height to the tip) beside the places the list holds there, and by thirds of
        // the list's numbers, as the fills are sized.
        const { hangBeforeAt, hangPoint } = await load('/src/world/tree/grow.ts');
        const P = lookSettings.fraser.hangPick;
        const from = lookSettings.fraser.limbForks.hangAbove;
        const names = ['Small', 'Medium', 'Large'];
        const byHeight = (at) => Math.min(2, Math.max(0, Math.floor((hangPoint(t, at).y / t.height - from) / ((1 - from) / 3))));
        const byNumber = (at) => Math.min(2, Math.floor((at / (t.hangCount - 1)) * 3));
        const row = (v) => `${v[2]} / ${v[1]} / ${v[0]}`;
        for (const [thirds, third] of [['thirds of the crown\'s height', byHeight], ['thirds of the list\'s numbers', byNumber]]) {
          const holds = [0, 0, 0];
          for (let at = 0; at < t.hangCount; at += 1) holds[third(at)] += 1;
          console.log(`  by ${thirds}, upper / middle / lower: the list holds ${row(holds)}`);
          for (const rung of P.rungs.slice(0, 2)) {
            const fits = names.map(() => [0, 0, 0]);
            const widest = [...names, 'none'].map(() => [0, 0, 0]);
            for (let at = 0; at < t.hangCount; at += 1) {
              let best = 3;
              names.forEach((_, size) => {
                const before = hangBeforeAt(t, at, size);
                if (before.wood || before.shoots > rung) return;
                fits[size][third(at)] += 1;
                best = size;
              });
              widest[best][third(at)] += 1;
            }
            console.log(`    no wood and at most ${rung} shoots before the ball: ${names.map((n, i) => `${n} (${(P.widths[i] * 1000).toFixed(0)} mm) fits ${row(fits[i])}`).join('; ')}`);
            console.log(`      the widest that fits: ${[...names, 'none'].map((n, i) => `${n} ${row(widest[i])}`).join('; ')}`);
          }
          const clear = names.map(() => [0, 0, 0]);
          for (let at = 0; at < t.hangCount; at += 1) names.forEach((_, size) => { if (hangPoint(t, at).clear >= P.widths[size] / 2) clear[size][third(at)] += 1; });
          console.log(`    the point's clear radius is at least half the ball's width: ${names.map((n, i) => `${n} ${row(clear[i])}`).join('; ')}`);
        }
        continue;
      }
      if (!process.argv.includes('--free')) continue;
      // --free: how deep the points stand inside the outline, and what share of them has no shoot before a ball of
      // each size along the level line straight out from the trunk's axis: the ball's whole width swept from its
      // skin out to 0.6 m, the ball hung with its middle half its width and 15 mm under the point.
      const { firBetween, needleReach } = await load('/src/world/tree/between.ts');
      const { reachAt } = await load('/src/world/tree/grow.ts');
      const { ORNAMENT_WIDTH } = await load('/src/world/ornaments/standin.ts');
      const step = t.hangs.length / t.hangCount;
      const deep = [];
      for (let i = 0; i < t.hangCount; i += 1) deep.push(reachAt(t, t.hangs[i * step + 1]) - Math.hypot(t.hangs[i * step], t.hangs[i * step + 2]));
      deep.sort((a, b) => a - b);
      console.log(`  inside the outline by ${[0.1, 0.5, 0.9].map((q) => (deep[Math.floor(t.hangCount * q)] * 100).toFixed(0)).join(' / ')} cm at one in ten, in the middle, at nine in ten`);
      for (const [name, width] of Object.entries(ORNAMENT_WIDTH)) {
        for (const needles of [needleReach(t), 0.008]) {
          let free = 0;
          const before = [];
          for (let i = 0; i < t.hangCount; i += 1) {
            const x = t.hangs[i * step];
            const y = t.hangs[i * step + 1] - (width / 2 + 0.015);
            const z = t.hangs[i * step + 2];
            const far = Math.hypot(x, z);
            const found = firBetween(t, [x + (x / far) * (width / 2), y, z + (z / far) * (width / 2)], [x + (x / far) * 0.6, y, z + (z / far) * 0.6], width / 2, { needles });
            if (found.shoots === 0) free += 1;
            before.push(found.shoots);
          }
          before.sort((a, b) => a - b);
          console.log(`  ${name} (${(width * 100).toFixed(1)} cm), ${(needles * 1000).toFixed(0)} mm of needle round each shoot: free ${free} of ${t.hangCount} (${(free / t.hangCount).toFixed(2)}); shoots before a ball ${before[t.hangCount >> 1]} in the middle, ${before[Math.floor(t.hangCount * 0.9)]} at nine in ten`);
        }
      }
    }
    return;
  }
  // --strand: the real strand, laid on the real fir. Numbers only; nothing is drawn.
  if (process.argv.includes('--strand')) {
    const { windStrand, BULB_FLOATS, WIRE_FLOATS } = await load('/src/world/lights/strand.ts');
    const { airToWood, hasAir, seenFromOutside } = await load('/src/world/lights/lay.ts');
    const { reachAt } = await load('/src/world/tree/grow.ts');
    const half = lookSettings.lights.lay.bulb;
    const cm = (v) => (v * 100).toFixed(1);
    const mm = (v) => (v * 1000).toFixed(1);
    const theme = config.catalogue.themes.find((t) => t.id === config.defaults.theme);
    // The theme's ornaments, hung by the fill rule round the strand, base, gifts and garland of the theme, on a
    // tree of each height. The scene's own kept trees and strands are made new for each state of the switch.
    const hung = async (lights) => withModules(async (fresh) => {
      const L = await fresh('/src/core/lookSettings.ts');
      L.setLook('fraser', true);
      L.setLook('lights', lights);
      for (const word of words) L.setLook(word, true);
      const { themeDesign, themeKinds } = await fresh('/src/scenes/themes.ts');
      const { aroundFor, treeOf } = await fresh('/src/scenes/trees.ts');
      const { fillTree, wireCrossings } = await fresh('/src/scenes/placing.ts');
      const out = {};
      for (const ft of [6, 7.5]) {
        const design = { ...themeDesign(theme.id, config.catalogue, config.defaults, config.seed), heightFt: ft, ornaments: [] };
        const tree = treeOf(design.species, ft, config.seed);
        const around = aroundFor(design, config.seed);
        const ornaments = fillTree(tree, around, config.catalogue, [], themeKinds(theme.id, config.defaults), theme.ornaments, config.seed);
        out[ft] = { at: ornaments.map((o) => o.at), onWire: wireCrossings(tree, around.strand, config.catalogue, ornaments).length, real: around.strand ? !around.strand.standIn : false, hangs: tree.hangCount };
      }
      return out;
    });
    setLook('lights', true);
    const countsAt = process.argv.indexOf('--counts');
    const counts = countsAt > 0 ? process.argv[countsAt + 1].split(',').map(Number) : [50, 400, 800];
    for (const ft of [6, 7.5]) {
      const tree = growTree('fraser', ft, config.seed);
      let first = true;
      for (const count of counts) {
        const t0 = performance.now();
        const s = windStrand(tree, count, config.seed);
        const ms = performance.now() - t0;
        const t1 = performance.now();
        windStrand(tree, count, config.seed);
        const again = performance.now() - t1;
        let inLimb = 0;
        let leastLimb = Infinity;
        let leastWood = Infinity;
        let past = 0;
        let leastTip = Infinity;
        let farOff = 0;
        const airs = [];
        const gaps = [];
        for (let b = 0; b < s.count; b += 1) {
          const o = b * BULB_FLOATS;
          const [x, y, z] = [s.bulbs[o], s.bulbs[o + 1], s.bulbs[o + 2]];
          const limb = airToWood(tree, x, y, z, true);
          if (limb < half) inLimb += 1;
          leastLimb = Math.min(leastLimb, limb);
          airs.push(airToWood(tree, x, y, z));
          leastWood = Math.min(leastWood, airs[airs.length - 1]);
          const tip = reachAt(tree, y) - Math.hypot(x, z);
          if (tip < 0) past += 1;
          leastTip = Math.min(leastTip, tip);
          // How far the bulb's middle is from the wire's line.
          let off = Infinity;
          for (let i = 0; i < s.wirePoints; i += 1) off = Math.min(off, Math.hypot(s.wire[i * WIRE_FLOATS] - x, s.wire[i * WIRE_FLOATS + 1] - y, s.wire[i * WIRE_FLOATS + 2] - z));
          farOff = Math.max(farOff, off);
          if (b > 0) gaps.push(Math.hypot(x - s.bulbs[o - BULB_FLOATS], y - s.bulbs[o - BULB_FLOATS + 1], z - s.bulbs[o - BULB_FLOATS + 2]));
        }
        gaps.sort((a, b) => a - b);
        // The two bulbs nearest to each other anywhere on the tree, neighbours on the wire or not.
        let closest = Infinity;
        // And for each bulb, how far its nearest other bulb is.
        const nearest = new Array(s.count).fill(Infinity);
        for (let a = 0; a < s.count; a += 1) for (let b = a + 1; b < s.count; b += 1) {
          const apart = Math.hypot(s.bulbs[a * BULB_FLOATS] - s.bulbs[b * BULB_FLOATS], s.bulbs[a * BULB_FLOATS + 1] - s.bulbs[b * BULB_FLOATS + 1], s.bulbs[a * BULB_FLOATS + 2] - s.bulbs[b * BULB_FLOATS + 2]);
          closest = Math.min(closest, apart);
          nearest[a] = Math.min(nearest[a], apart);
          nearest[b] = Math.min(nearest[b], apart);
        }
        nearest.sort((a, b) => a - b);
        let wireInLimb = 0;
        let wireRests = 0;
        let wireLeast = Infinity;
        const near = [0, 0, 0];
        let inAir = 0;
        let longestInAir = 0;
        const piece = s.length / (s.wirePoints - 1);
        for (let i = 0; i < s.wirePoints; i += 1) {
          const air = airToWood(tree, s.wire[i * WIRE_FLOATS], s.wire[i * WIRE_FLOATS + 1], s.wire[i * WIRE_FLOATS + 2]);
          if (air < 0) wireInLimb += 1;
          // The wire is 2 mm to its own skin: its skin is within 1 mm of the wood's when its middle is within 3 mm.
          if (air <= 0.003) wireRests += 1;
          wireLeast = Math.min(wireLeast, air);
          [0.01, 0.03, 0.05].forEach((within, k) => { if (air <= within) near[k] += 1; });
          // A stretch of wire in the air: every point of it farther than 3 cm from any wood.
          inAir = air > 0.03 ? inAir + 1 : 0;
          longestInAir = Math.max(longestInAir, inAir * piece);
        }
        const share = (k) => ((near[k] / s.wirePoints) * 100).toFixed(0);
        console.log(`strand ${ft} ft ${count} bulbs: ${s.count} bulbs (${s.bulbs.length / BULB_FLOATS} places)${s.count === count ? '' : ', NOT THE COUNT'}; ${s.standIn ? 'STAND-IN' : 'laid'}; wire ${s.length.toFixed(1)} m in ${s.turns.toFixed(1)} turns, ${cm(s.spacing)} cm of wire a bulb; straight gap between neighbours ${cm(gaps[0])} / ${cm(gaps[gaps.length >> 1])} / ${cm(gaps[gaps.length - 1])} cm (least, middle, most)`);
        console.log(`  wire: ${(s.laid.resting * 100).toFixed(0)} percent of its points rest, in ${s.laid.rests} rests; within 1, 3 and 5 cm of wood ${share(0)}, ${share(1)} and ${share(2)} percent; longest stretch farther than 3 cm from any wood ${cm(longestInAir)} cm; deepest under its winding ${cm(s.laid.deepest)} cm; points whose middle is inside wood ${wireInLimb} of ${s.wirePoints} (least air from the wire's middle to any wood's skin ${mm(wireLeast)} mm; the wire is 2 mm to its own skin)`);
        console.log(`  bulbs: inside a limb (middle nearer than ${mm(half)} mm to its skin) ${inLimb}; least air to a limb ${mm(leastLimb)} mm, to any wood ${mm(leastWood)} mm; past the tips ${past}; nearest to the tips ${mm(leastTip)} mm inside; farthest off the wire ${mm(farOff)} mm; the two bulbs nearest each other ${mm(closest)} mm apart`);
        // The lay by this tool's own measure: the wire's points stand at even steps of its length, so the share of
        // the points that rest is the share of the length. The depth of a bulb is how far inside the tips it lies.
        const depths = [];
        let topBulb = 0;
        let deepestShare = 0;
        for (let b = 0; b < s.count; b += 1) {
          const [x, y, z] = [s.bulbs[b * BULB_FLOATS], s.bulbs[b * BULB_FLOATS + 1], s.bulbs[b * BULB_FLOATS + 2]];
          const reach = reachAt(tree, y);
          depths.push(reach - Math.hypot(x, z));
          if (reach > 0) deepestShare = Math.max(deepestShare, (reach - Math.hypot(x, z)) / reach);
          topBulb = Math.max(topBulb, y);
        }
        const thirdsOf = [0, 0, 0];
        for (let b = 0; b < s.count; b += 1) thirdsOf[Math.min(2, Math.floor(((tree.height - s.bulbs[b * BULB_FLOATS + 1]) / (tree.height - tree.lowest)) * 3))] += 1;
        console.log(`  lay: ${((wireRests / s.wirePoints) * 100).toFixed(1)} percent of the wire's length rests on wood (skin within 1 mm of wood's skin); ${s.laid?.hops ?? 'not told'} crossings through the air, ${s.laid?.far ?? 'not told'} places passed by; bulbs deeper than 5 cm inside the tips ${(depths.filter((d) => d > 0.05).length / s.count).toFixed(2)} of them, deeper than 10 cm ${(depths.filter((d) => d > 0.1).length / s.count).toFixed(2)}, the deepest ${deepestShare.toFixed(2)} of the way to the trunk; the highest bulb ${((tree.height - topBulb) / tree.height).toFixed(3)} of the tree's height under the leader's tip; bulbs in the top, middle and bottom third of the crown's height ${thirdsOf.map((n) => (n / s.count).toFixed(2)).join(' / ')}`);
        // The lay by thirds of the crown's height, from the top: the bulbs laid in each, the share of the tips'
        // surface each third holds (the outline turned round the trunk, by sum), the bulbs deeper than 5 cm inside
        // the tips, the middle depth, and the bulbs of the near half (toward the front, where the hero's lens stands).
        {
          const span = tree.height - tree.lowest;
          const third = (y) => Math.min(2, Math.max(0, Math.floor(((tree.height - y) / span) * 3)));
          const surface = [0, 0, 0];
          const cuts = 3000;
          let last = reachAt(tree, tree.lowest);
          for (let k = 1; k <= cuts; k += 1) {
            const y = tree.lowest + (span * k) / cuts;
            const r = reachAt(tree, y);
            surface[third(y - span / cuts / 2)] += Math.PI * (r + last) * Math.hypot(span / cuts, r - last);
            last = r;
          }
          const whole = surface[0] + surface[1] + surface[2];
          const deepIn = [0, 0, 0];
          const front = [0, 0, 0];
          const frontDeep = [0, 0, 0];
          const depthIn = [[], [], []];
          for (let b = 0; b < s.count; b += 1) {
            const t = third(s.bulbs[b * BULB_FLOATS + 1]);
            depthIn[t].push(depths[b]);
            if (depths[b] > 0.05) deepIn[t] += 1;
            if (s.bulbs[b * BULB_FLOATS + 2] > 0) {
              front[t] += 1;
              if (depths[b] > 0.05) frontDeep[t] += 1;
            }
          }
          // What of them a lens before the tree can see: a bulb is clear to the lens when no wood stands within
          // the lay's own nearness (lay.seen.near, a stem with its needles) of the straight line from it to the
          // lens, read from lay.seen.from on until the line is past the longest shoots. The lens stands where
          // the fair view's does (0, 1.365, 4.03 at 7.5 ft, by the tree's height for another). Clear straight out
          // is the lay's own measure (seenFromOutside): the level line away from the trunk.
          const S = lookSettings.lights.lay.seen;
          const lensAt = [0, (1.365 * tree.height) / 2.286, (4.03 * tree.height) / 2.286];
          const air = Math.max(0, S.near - lookSettings.lights.lay.stem);
          const toLens = [0, 0, 0];
          const toLensShallow = [0, 0, 0];
          const shallow = [0, 0, 0];
          const out = [0, 0, 0];
          for (let b = 0; b < s.count; b += 1) {
            const [x, y, z] = [s.bulbs[b * BULB_FLOATS], s.bulbs[b * BULB_FLOATS + 1], s.bulbs[b * BULB_FLOATS + 2]];
            const t = third(y);
            if (seenFromOutside(tree, x, y, z) >= 1) out[t] += 1;
            const far = Math.hypot(lensAt[0] - x, lensAt[1] - y, lensAt[2] - z);
            const way = [(lensAt[0] - x) / far, (lensAt[1] - y) / far, (lensAt[2] - z) / far];
            let open = true;
            for (let d = S.from; open && d < far; d += S.step) {
              const [px, py, pz] = [x + way[0] * d, y + way[1] * d, z + way[2] * d];
              if (py > tree.height || py < 0) break;
              const edge = reachAt(tree, py) + S.past;
              if (px * px + pz * pz > edge * edge) break;
              open = hasAir(tree, px, py, pz, air);
            }
            if (z > 0 && depths[b] <= 0.05) shallow[t] += 1;
            if (open) {
              toLens[t] += 1;
              if (z > 0 && depths[b] <= 0.05) toLensShallow[t] += 1;
            }
          }
          const mid = (list) => (list.length ? [...list].sort((a, b) => a - b)[list.length >> 1] : 0);
          const row = (list, f = (v) => String(v)) => list.map(f).join(' / ');
          console.log(`  lay by thirds of the crown from the top: bulbs laid ${row(thirdsOf)} (shares ${row(thirdsOf, (v) => (v / s.count).toFixed(2))}); the surface's shares ${row(surface, (v) => (v / whole).toFixed(2))}; bulbs for a square metre of surface ${row(thirdsOf.map((v, t) => v / surface[t]), (v) => v.toFixed(0))}; deeper than 5 cm inside the tips ${row(deepIn)} (shares of the third ${row(deepIn.map((v, t) => v / Math.max(1, thirdsOf[t])), (v) => v.toFixed(2))}); middle depth ${row(depthIn.map(mid), (v) => cm(v))} cm; of the near half ${row(front)}, deeper than 5 cm ${row(frontDeep)}; clear straight out ${row(out)}; clear to a lens before the tree ${row(toLens)} (${toLens[0] + toLens[1] + toLens[2]} of ${s.count}), and of the near half's bulbs no deeper than 5 cm ${row(toLensShallow)} of ${row(shallow)}`);
        }
        airs.sort((a, b) => a - b);
        console.log(`  bulbs in the air: from a bulb's middle to the nearest wood ${cm(airs[airs.length >> 1])} cm in the middle, ${cm(airs[Math.floor(airs.length * 0.9)])} cm at nine in ten, ${cm(airs[airs.length - 1])} cm at the most; farther than 5 cm from any wood ${airs.filter((a) => a > 0.05).length}, than 10 cm ${airs.filter((a) => a > 0.1).length}, nearer than a needle's length (2 cm) ${airs.filter((a) => a < 0.02).length} of ${airs.length}`);
        console.log(`  bulbs to each other: a bulb's nearest other bulb ${mm(nearest[0])} mm at the least, ${mm(nearest[Math.floor(nearest.length * 0.1)])} mm at one in ten, ${mm(nearest[nearest.length >> 1])} mm in the middle; bulbs with another nearer than 3 cm ${nearest.filter((d) => d < 0.03).length} of ${nearest.length}`);
        console.log(`  time: ${ms.toFixed(0)} ms${first ? ' (the first strand on a tree sorts its wood too)' : ''}, ${again.toFixed(0)} ms asked again`);
        // The lattice. Seen flat from the front (x across, y up), the bulbs of the near half and of the whole tree:
        // each bulb's nearest neighbour, the mean of that gap, its spread over its mean (an even lattice is near 0,
        // points thrown at random about 0.5) and the share of bulbs nearer than half the mean. The even winding beside it.
        const flat = (strand, nearHalf) => {
          const pts = [];
          for (let b = 0; b < strand.count; b += 1) if (!nearHalf || strand.bulbs[b * BULB_FLOATS + 2] > 0) pts.push([strand.bulbs[b * BULB_FLOATS], strand.bulbs[b * BULB_FLOATS + 1]]);
          const nn = pts.map((p, i) => { let d = Infinity; for (let j = 0; j < pts.length; j += 1) if (j !== i) d = Math.min(d, Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1])); return d; });
          const mean = nn.reduce((t, d) => t + d, 0) / nn.length;
          const spread = Math.sqrt(nn.reduce((t, d) => t + (d - mean) * (d - mean), 0) / nn.length);
          return `${pts.length} bulbs, nearest neighbour ${cm(mean)} cm, spread over mean ${(spread / mean).toFixed(2)}, nearer than half the mean ${(nn.filter((d) => d < mean / 2).length / nn.length).toFixed(2)}`;
        };
        setLook('lights', false);
        const even = windStrand(tree, count, config.seed);
        setLook('lights', true);
        console.log(`  seen flat from the front, the near half: ${flat(s, true)} (the even winding: ${flat(even, true)})`);
        console.log(`  seen flat from the front, the whole tree: ${flat(s, false)} (the even winding: ${flat(even, false)})`);
        first = false;
      }
    }
    const off = await hung(false);
    const on = await hung(true);
    for (const ft of [6, 7.5]) {
      const moved = on[ft].at.filter((at, i) => at !== off[ft].at[i]).length;
      console.log(`ornaments ${ft} ft, ${theme.name}, ${theme.lights} bulbs: ${on[ft].at.length} of ${theme.ornaments} placed on the ${on[ft].real ? 'laid' : 'STAND-IN'} wire (${off[ft].at.length} on the stand-in's), ${on[ft].onWire} in the wire's way; ${moved} hang at another place than with the stand-in's wire; ${on[ft].hangs} hang points (${off[ft].hangs} with the word off)`);
    }
    return;
  }
  // --levels: which make of shoot draws the tree at the tree study's lens and at the hero lens, at both heights.
  if (process.argv.includes('--levels')) {
    const { sortTwigs, LEVEL_FULL, LEVEL_MID, LEVEL_THIN, LEVEL_CARD } = await load('/src/world/tree/fraser.ts');
    const { reachAt } = await load('/src/world/tree/grow.ts');
    const { firstViewCamera } = await load('/src/scenes/blockout.ts');
    const F = lookSettings.fraser;
    const hd = config.formats.hd;
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    const lenses = [];
    for (const ft of [6, 7.5]) {
      const k = ft / 6;
      lenses.push({ name: `tree study ${ft} ft`, ft, position: CAMERAS.tree.position.map((v) => v * k), target: CAMERAS.tree.target.map((v) => v * k), fov: CAMERAS.tree.fov, size: [896, 1200] });
    }
    for (const ft of [6, 7.5]) {
      const c = firstViewCamera(growTree('fraser', ft, config.seed).height);
      lenses.push({ name: `hero lens ${ft} ft`, ft, position: c.position, target: c.target, fov: c.fov, size: [hd.width, hd.height] });
    }
    lenses.push({ name: 'near-lit 6 ft (a close lens)', ft: 6, position: [-0.75, 1.12, 1.05], target: [-0.3, 1.05, 0.3], fov: 26, size: [1600, 893] });
    console.log(`levels: a shoot is full needles where a needle is ${F.fullAbovePx} px wide or more (${F.fullMost} shoots at most), lighter needles from ${F.midAbovePx} px (${F.midMost} at most with the full), thin needles from ${F.cardBelowPx} px (${F.thinMost} at most), a far shoot under that or with more than ${F.hiddenPast} m of crown before it. A needle is ${(F.needleWidth * 1000).toFixed(2)} mm wide.`);
    for (const lens of lenses) {
      const tree = growTree('fraser', lens.ft, config.seed);
      const twigs = drawnTwigs(tree);
      const count = twigs.length / TWIG_FLOATS;
      // Rows one, two and four of the projection times the view, columns first, as sortTwigs reads them.
      const f = unit(sub(lens.target, lens.position));
      const s = unit(cross(f, [0, 1, 0]));
      const u = cross(s, f);
      const cot = 1 / Math.tan((lens.fov * Math.PI) / 360);
      const aspect = lens.size[0] / lens.size[1];
      const clip = new Float64Array(16);
      const row = (r, v, w, by) => { clip[r] = v[0] * by; clip[4 + r] = v[1] * by; clip[8 + r] = v[2] * by; clip[12 + r] = w * by; };
      row(0, s, -dot(s, lens.position), cot / aspect);
      row(1, u, -dot(u, lens.position), cot);
      row(3, f, -dot(f, lens.position), 1);
      const px = (lens.size[1] * cot) / 2;
      const levels = new Uint8Array(count);
      sortTwigs(twigs, count, lens.position, px, levels, 1, { clip, depthOf: (x, y, z) => Math.hypot(x, z) / Math.max(0.08, reachAt(tree, y)) });
      const makes = [[LEVEL_FULL, 'full'], [LEVEL_MID, 'lighter'], [LEVEL_THIN, 'thin'], [LEVEL_CARD, 'far shoots']];
      const n = new Map(makes.map(([l]) => [l, 0]));
      const area = new Map(makes.map(([l]) => [l, 0]));
      const wide = [];
      const long = [];
      for (let i = 0; i < count; i += 1) {
        if (!n.has(levels[i])) continue;
        const o = i * TWIG_FLOATS;
        const half = twigs[o + 6] / 2;
        const d = Math.hypot(twigs[o] + twigs[o + 3] * half - lens.position[0], twigs[o + 1] + twigs[o + 4] * half - lens.position[1], twigs[o + 2] + twigs[o + 5] * half - lens.position[2]);
        n.set(levels[i], n.get(levels[i]) + 1);
        area.set(levels[i], area.get(levels[i]) + (twigs[o + 6] * 2 * F.card.half * px * px) / (d * d));
        wide.push((F.needleWidth * px) / d);
        long.push((twigs[o + 6] * px) / d);
      }
      wide.sort((a, b) => a - b);
      long.sort((a, b) => a - b);
      const all = [...n.values()].reduce((a, b) => a + b, 0);
      const whole = [...area.values()].reduce((a, b) => a + b, 0);
      console.log(`levels ${lens.name}, ${lens.size[0]} by ${lens.size[1]}, lens ${lens.position.map((v) => v.toFixed(2)).join(',')} at ${lens.fov.toFixed(1)} deg: ${all} shoots in the picture of ${count}; ${makes.map(([l, name]) => `${name} ${n.get(l)}`).join(', ')}; by their size in the picture ${makes.map(([l, name]) => `${name} ${((100 * area.get(l)) / Math.max(whole, 1e-9)).toFixed(1)}`).join(', ')} percent; a needle is ${wide[wide.length - 1].toFixed(2)} px wide at the nearest shoot, ${wide[wide.length >> 1].toFixed(2)} at the middle one, ${wide[0].toFixed(2)} at the farthest; the middle shoot is ${long[long.length >> 1].toFixed(0)} px long`);
    }
    return;
  }
  // --tufts tells how the shoots stand together, by fifths of the tree's height from the top down, with no picture:
  // how many shoots, a shoot's length and its rise off level at the middle, the share that stand within 30 degrees
  // of upright, how far the nearest other shoot's middle lies from a shoot's middle, and how many other shoots
  // have their middle within one year's growth of it (the shoots of one tuft). A shoot's breadth with its needles
  // is told beside them: twice a needle's length times the sine of its lean. npm run look:sides -- --tufts [--feet 7.5]
  if (process.argv.includes('--tufts')) {
    const tree = growTree('fraser', feet, config.seed);
    const twigs = drawnTwigs(tree);
    const n = twigs.length / TWIG_FLOATS;
    const F = lookSettings.fraser;
    const year = F.limbForks.year;
    const mids = [];
    for (let i = 0; i < n; i += 1) {
      const t = twigs.subarray(i * TWIG_FLOATS, (i + 1) * TWIG_FLOATS);
      mids.push([t[0] + t[3] * t[6] * 0.5, t[1] + t[4] * t[6] * 0.5, t[2] + t[5] * t[6] * 0.5, t[6], (Math.asin(Math.max(-1, Math.min(1, t[4]))) * 180) / Math.PI]);
    }
    const cell = year;
    const key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
    const grid = new Map();
    mids.forEach((m, i) => { const k = key(m[0], m[1], m[2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
    let low = Infinity;
    let high = -Infinity;
    for (const m of mids) { if (m[1] < low) low = m[1]; if (m[1] > high) high = m[1]; }
    const bands = Array.from({ length: 5 }, () => ({ len: [], rise: [], near: [], many: [], upright: 0 }));
    mids.forEach((m, i) => {
      const b = bands[Math.min(4, Math.floor(((high - m[1]) / Math.max(1e-9, high - low)) * 5))];
      let near = Infinity;
      let many = 0;
      // Two cells each way hold every middle within two years' growth; a nearest farther off is told as that.
      for (let dx = -2; dx <= 2; dx += 1) for (let dy = -2; dy <= 2; dy += 1) for (let dz = -2; dz <= 2; dz += 1) {
        const list = grid.get(key(m[0] + dx * cell, m[1] + dy * cell, m[2] + dz * cell));
        if (!list) continue;
        for (const j of list) {
          if (j === i) continue;
          const o = mids[j];
          const d = Math.hypot(o[0] - m[0], o[1] - m[1], o[2] - m[2]);
          if (d < near) near = d;
          if (d <= year) many += 1;
        }
      }
      b.len.push(m[3]); b.rise.push(m[4]); b.near.push(Math.min(near, 2 * year)); b.many.push(many);
      if (m[4] > 60) b.upright += 1;
    });
    const mid = (v) => { const s = [...v].sort((p, q) => p - q); return s.length ? s[s.length >> 1] : 0; };
    const lean = Array.isArray(F.sweep) ? F.sweep : null;
    const length = (F.needleLength[0] + F.needleLength[1]) / 2;
    console.log(`tufts ${feet} ft: ${n} shoots; a year's growth ${(year * 1000).toFixed(0)} mm; a needle ${(length * 1000).toFixed(1)} mm long${lean ? `, leaning ${lean.join(' and ')} degrees off its shoot at the shoot's base and tip, so a shoot with its needles is ${(2 * length * Math.sin((lean[0] * Math.PI) / 180) * 1000).toFixed(0)} and ${(2 * length * Math.sin((lean[1] * Math.PI) / 180) * 1000).toFixed(0)} mm broad there` : `, so a shoot with its needles is at most ${(2 * length * 1000).toFixed(0)} mm broad`}`);
    bands.forEach((b, i) => console.log(`tufts ${feet} ft fifth ${i + 1}${i === 0 ? ' (top)' : i === 4 ? ' (foot)' : ''}: ${b.len.length} shoots; length at the middle ${(mid(b.len) * 1000).toFixed(0)} mm; rise off level at the middle ${mid(b.rise).toFixed(0)} deg, within 30 deg of upright ${((b.upright / Math.max(1, b.len.length)) * 100).toFixed(0)} percent; the nearest other shoot's middle ${(mid(b.near) * 1000).toFixed(0)} mm off at the middle; other shoots within a year's growth of a shoot's middle: ${mid(b.many)} at the middle`));
    return;
  }
  // --star tells how much of a star seated on the leader's tip is seen from a low place beside the tree, off the
  // real fir's own shoots, with no picture: the lens 1.86 m from the trunk and 0.2 m off the floor (--from 1.86,0.2),
  // at twelve bearings round the trunk. The star's face is the stand-in star's: a square on its corner, turned to
  // the lens. A place on it is hidden where the sight line passes a shoot's line nearer than a needle's reach
  // (0.7 of a needle's length, as the outline test takes it); the second figure counts only half that, the dense
  // middle of a shoot. npm run look:sides -- --star [--feet 7.5] [--from 1.86,0.2] [--topper "Gold Star" --size Medium]
  if (process.argv.includes('--star')) {
    const { topperBox } = await load('/src/world/trim/standin.ts');
    const [out, up] = arg('from', '1.86,0.2').split(',').map(Number);
    const tree = growTree('fraser', feet, config.seed);
    const twigs = drawnTwigs(tree);
    const top = topperBox(tree, arg('topper', 'Gold Star'), arg('size', 'Medium'));
    const mid = (top.bottom + top.top) / 2;
    const tall = (top.top - top.bottom) / 2;
    const wide = top.width / 2;
    const reach = lookSettings.fraser.needleLength[0] * 0.7;
    const shoots = [];
    for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
      const len = twigs[o + 6];
      const a = [twigs[o], twigs[o + 1], twigs[o + 2]];
      const b = [a[0] + twigs[o + 3] * len, a[1] + twigs[o + 4] * len, a[2] + twigs[o + 5] * len];
      if (len > 0 && Math.max(a[1], b[1]) > tree.height * 0.55) shoots.push([a, b]);
    }
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    // The least distance between two straight pieces, p1 to q1 and p2 to q2.
    const apart = (p1, q1, p2, q2) => {
      const d1 = sub(q1, p1); const d2 = sub(q2, p2); const r = sub(p1, p2);
      const a = dot(d1, d1); const e = dot(d2, d2); const f = dot(d2, r);
      const c = dot(d1, r); const b = dot(d1, d2); const den = a * e - b * b;
      let s = den > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0;
      let t = (b * s + f) / e;
      if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
      const g = [r[0] + d1[0] * s - d2[0] * t, r[1] + d1[1] * s - d2[1] * t, r[2] + d1[2] * s - d2[2] * t];
      return Math.hypot(g[0], g[1], g[2]);
    };
    const rows = [];
    for (let k = 0; k < 12; k += 1) {
      const turn = (k / 12) * Math.PI * 2;
      const eye = [Math.sin(turn) * out, up, Math.cos(turn) * out];
      // The star's face stands across the sight line: its width runs level, square to the lens's bearing.
      const across = [Math.cos(turn), 0, -Math.sin(turn)];
      let all = 0; let seen = 0; let seenCore = 0;
      const N = 8;
      for (let i = -N; i <= N; i += 1) for (let j = -N; j <= N; j += 1) {
        if (Math.abs(i) + Math.abs(j) > N) continue;
        const p = [across[0] * (i / N) * wide, mid + (j / N) * tall, across[2] * (i / N) * wide];
        let near = Infinity;
        for (const [a, b] of shoots) { const d = apart(eye, p, a, b); if (d < near) near = d; if (near < reach / 2) break; }
        all += 1;
        if (near >= reach) seen += 1;
        if (near >= reach / 2) seenCore += 1;
      }
      rows.push([Math.round((k / 12) * 360), seen / all, seenCore / all]);
    }
    const angle = (Math.atan2(mid - up, out) * 180) / Math.PI;
    const sorted = (i) => rows.map((r) => r[i]).sort((a, b) => a - b);
    const pc = (v) => `${Math.round(v * 100)}`;
    console.log(`star ${feet} ft, from ${out} m out and ${up} m up (looking up ${angle.toFixed(0)} deg at the star's middle, ${mid.toFixed(2)} m): of the star's face seen clear of every shoot by a needle's reach, by bearing ${rows.map((r) => `${r[0]}: ${pc(r[1])}`).join(', ')} percent`);
    console.log(`star ${feet} ft: clear by a needle's reach, least ${pc(sorted(1)[0])}, middle ${pc(sorted(1)[6])}, most ${pc(sorted(1)[11])} percent; clear of the shoots' dense middle (half that), least ${pc(sorted(2)[0])}, middle ${pc(sorted(2)[6])}, most ${pc(sorted(2)[11])} percent`);
    return;
  }
  const spray = process.argv.includes('--spray');
  const lens = arg('lens', '') ? arg('lens', '').split(',').map(Number) : spray ? [...CAMERAS.spray.position] : CAMERAS.tree.position.map((v) => v * far);
  const halves = lookSettings.studyTreeKey.at;
  const key = spray ? [...lookSettings.roomLight.study.lights[0].at] : [0, 1, 2].map((i) => ((halves[0][i] + halves[1][i]) / 2) * far);
  const tree = growTree('fraser', feet, config.seed);
  const twigs = drawnTwigs(tree);
  const unit = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  if (process.argv.includes('--needles')) {
    const { makeTwig } = await load('/src/world/tree/twig.ts');
    const { mix32 } = await load('/src/core/random.ts');
    const { SPRAY } = await load('/src/world/study/scene.ts');
    const F = lookSettings.fraser;
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const target = arg('target', '') ? arg('target', '').split(',').map(Number) : spray ? [...CAMERAS.spray.target] : CAMERAS.tree.target.map((v) => v * far);
    const fov = Number(arg('fov', String(spray ? CAMERAS.spray.fov : CAMERAS.tree.fov)));
    const aspect = Number(arg('aspect', spray ? String(1600 / 893) : String(896 / 1200)));
    const list = spray ? SPRAY.map((t) => [t[0], t[1], t[2], ...unit([t[3], t[4], t[5]]), t[6]]) : Array.from({ length: twigs.length / TWIG_FLOATS }, (_, i) => Array.from(twigs.subarray(i * TWIG_FLOATS, (i + 1) * TWIG_FLOATS)));
    // The flat faces of each twig model: per needle face triangle its middle, its outward normal, its area, and
    // whether it is the upper face or the banded under face.
    const faces = [];
    for (let v = 0; v < F.variants + F.plainVariants; v += 1) {
      const m = makeTwig(0, v, F.modelSeed);
      const f = [];
      for (let t = 0; t < m.index.length; t += 3) {
        const [a, b, c] = [m.index[t], m.index[t + 1], m.index[t + 2]];
        if (m.kind[a] !== 0 || m.kind[b] !== 0 || m.kind[c] !== 0) continue;
        const side = m.needle[a * 4 + 2] + m.needle[b * 4 + 2] + m.needle[c * 4 + 2];
        if (Math.abs(side) < 2.5) continue;
        const P = (i) => [m.position[i * 3], m.position[i * 3 + 1], m.position[i * 3 + 2]];
        const [pa, pb, pc_] = [P(a), P(b), P(c)];
        let n = cross([pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], [pc_[0] - pa[0], pc_[1] - pa[1], pc_[2] - pa[2]]);
        const area = Math.hypot(n[0], n[1], n[2]) / 2;
        if (area <= 0) continue;
        n = unit(n);
        const vn = [m.normal[a * 3] + m.normal[b * 3] + m.normal[c * 3], m.normal[a * 3 + 1] + m.normal[b * 3 + 1] + m.normal[c * 3 + 1], m.normal[a * 3 + 2] + m.normal[b * 3 + 2] + m.normal[c * 3 + 2]];
        if (dot(n, vn) < 0) n = [-n[0], -n[1], -n[2]];
        f.push([(pa[0] + pb[0] + pc_[0]) / 3, (pa[1] + pb[1] + pc_[1]) / 3, (pa[2] + pb[2] + pc_[2]) / 3, n[0], n[1], n[2], area, side > 0 ? 1 : 0]);
      }
      faces.push(f);
    }
    const forward = unit([target[0] - lens[0], target[1] - lens[1], target[2] - lens[2]]);
    const right = unit(cross(forward, [0, 1, 0]));
    const upv = cross(right, forward);
    const ty = Math.tan((fov * Math.PI) / 360);
    const tx = ty * aspect;
    const sum = { lensUpper: 0, lensUnder: 0, keyUpper: 0, keyUnder: 0, both: 0, seen: 0, twigs: 0 };
    list.forEach((t, i) => {
      const d = [t[3], t[4], t[5]];
      const len = t[6];
      if (!len) return;
      const mid = [t[0] + (d[0] * len) / 2, t[1] + (d[1] * len) / 2, t[2] + (d[2] * len) / 2];
      const rel = [mid[0] - lens[0], mid[1] - lens[1], mid[2] - lens[2]];
      const z = dot(rel, forward);
      if (z <= 0 || Math.abs(dot(rel, right)) > z * tx || Math.abs(dot(rel, upv)) > z * ty) return;
      // On a tree only the lens's side of the crown is counted.
      if (!spray && mid[0] * -rel[0] + mid[2] * -rel[2] < 0) return;
      // The twig's own directions, as the page turns it: level, along, up.
      const level = Math.abs(d[1]) > 0.999 ? [1, 0, 0] : unit(cross(d, [0, 1, 0]));
      const up = cross(level, d);
      const size = len / F.shootLength;
      const variant = spray ? mix32(i + 1) % F.variants : F.variants + (mix32(i + 1) % F.plainVariants);
      sum.twigs += 1;
      for (const f of faces[variant]) {
        const p = [t[0] + (level[0] * f[0] + d[0] * f[1] + up[0] * f[2]) * size, t[1] + (level[1] * f[0] + d[1] * f[1] + up[1] * f[2]) * size, t[2] + (level[2] * f[0] + d[2] * f[1] + up[2] * f[2]) * size];
        const n = [level[0] * f[3] + d[0] * f[4] + up[0] * f[5], level[1] * f[3] + d[1] * f[4] + up[1] * f[5], level[2] * f[3] + d[2] * f[4] + up[2] * f[5]];
        const toLens = dot(n, unit([lens[0] - p[0], lens[1] - p[1], lens[2] - p[2]]));
        const toKey = dot(n, unit([key[0] - p[0], key[1] - p[1], key[2] - p[2]]));
        if (toLens > 0) {
          if (f[7]) sum.lensUpper += f[6] * toLens;
          else sum.lensUnder += f[6] * toLens;
          // Of what the lens sees of banded faces, what the key lights from the front.
          if (!f[7]) {
            sum.seen += f[6] * toLens;
            if (toKey > 0) sum.both += f[6] * toLens;
          }
        }
        if (toKey > 0) {
          if (f[7]) sum.keyUpper += f[6] * toKey;
          else sum.keyUnder += f[6] * toKey;
        }
      }
    });
    const share = (a, b) => (a / Math.max(1e-12, a + b)).toFixed(2);
    console.log(`needles ${sets.length ? `TRIAL ${sets.join(' ')} ` : ''}${spray ? 'the spray of the spray study' : `${feet} ft tree`}: lens at ${lens.map((v) => v.toFixed(3)).join(' ')} looking at ${target.map((v) => v.toFixed(3)).join(' ')}, ${fov} degrees, ${sum.twigs} twigs in view; key at ${key.map((v) => v.toFixed(2)).join(' ')}`);
    console.log(`needles banded face over all flat faces turned to the lens ${share(sum.lensUnder, sum.lensUpper)}; turned to the key ${share(sum.keyUnder, sum.keyUpper)}; of the banded faces the lens sees, lit by the key from the front ${(sum.both / Math.max(1e-12, sum.seen)).toFixed(2)}`);
    return;
  }
  const bands = Array.from({ length: 5 }, () => ({ lens: 0, under: 0, rise: 0, lamp: 0, reached: 0, underDark: 0 }));
  for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
    const len = twigs[o + 6];
    if (!len) continue;
    const d = [twigs[o + 3], twigs[o + 4], twigs[o + 5]];
    const p = [twigs[o] + (d[0] * len) / 2, twigs[o + 1] + (d[1] * len) / 2, twigs[o + 2] + (d[2] * len) / 2];
    // The upper side's own direction: square to the shoot, toward the sky.
    const up = unit([-d[0] * d[1], d[0] * d[0] + d[2] * d[2], -d[2] * d[1]]);
    const v = unit([lens[0] - p[0], lens[1] - p[1], lens[2] - p[2]]);
    const l = unit([key[0] - p[0], key[1] - p[1], key[2] - p[2]]);
    const b = bands[Math.min(4, Math.max(0, Math.floor((p[1] / tree.height) * 5)))];
    const lensUnder = up[0] * v[0] + up[1] * v[1] + up[2] * v[2] < 0;
    const keyUnder = up[0] * l[0] + up[1] * l[1] + up[2] * l[2] < 0;
    if (p[0] * v[0] + p[2] * v[2] >= 0) {
      b.lens += 1;
      b.under += lensUnder ? 1 : 0;
      b.rise += (Math.asin(Math.max(-1, Math.min(1, d[1]))) * 180) / Math.PI;
      b.underDark += lensUnder && !keyUnder ? 1 : 0;
    }
    if (p[0] * l[0] + p[2] * l[2] >= 0) {
      b.lamp += 1;
      b.reached += keyUnder ? 1 : 0;
    }
  }
  const pc = (a, n) => ((a / Math.max(1, n)) * 100).toFixed(0);
  console.log(`sides ${feet} ft${lift || curve ? ` TRIAL growth lift ${lift || 'as it stands'} curve ${curve || 'as it stands'}` : ''}: lens at ${lens.map((v) => v.toFixed(2)).join(' ')} (${(lens[1] * 100).toFixed(0)} cm over the floor, ${(Math.hypot(lens[0], lens[2])).toFixed(2)} m from the trunk); key's middle at ${key.map((v) => v.toFixed(2)).join(' ')}`);
  bands.forEach((b, i) => console.log(`sides ${feet} ft height ${(i * 0.2).toFixed(1)} to ${((i + 1) * 0.2).toFixed(1)}: shoots on the lens's side ${b.lens}, the lens under ${pc(b.under, b.lens)} percent, under and not reached by the key ${pc(b.underDark, b.lens)} percent, mean rise ${(b.rise / Math.max(1, b.lens)).toFixed(0)} deg; shoots on the lamp's side ${b.lamp}, the key reaches the under side of ${pc(b.reached, b.lamp)} percent`));
  const all = bands.reduce((a, b) => ({ lens: a.lens + b.lens, under: a.under + b.under, lamp: a.lamp + b.lamp, reached: a.reached + b.reached, underDark: a.underDark + b.underDark }), { lens: 0, under: 0, lamp: 0, reached: 0, underDark: 0 });
  console.log(`sides ${feet} ft whole crown: the lens under ${pc(all.under, all.lens)} percent, under and not reached by the key ${pc(all.underDark, all.lens)} percent; the key reaches the under side of ${pc(all.reached, all.lamp)} percent on the lamp's side`);
});
