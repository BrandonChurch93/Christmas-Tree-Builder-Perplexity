// The crown measures of a tree study picture beside the approved T1, read off the compare picture
// (npm run look:views -- --only tree, then npm run look:compare -- --only tree, then this).
// npm run look:crown [-- --view tree-tall] [-- --file a-compare-picture.jpg]
//
// Each line is printed for T1 (the left half) and for ours (the right half):
// plates   rows between 0.3 and 0.9 of the crown's height whose cover is under half the middle cover of the rows
//          within 5 percent of the height (dark rows, and the bands they form), and the mean dip under that middle
//          cover (ripple). A place is crown when it is lit and greener than the paper beside the tree, so a grey
//          green shoot counts as a deep green one does.
// steps    rows in the same span where the crown is narrower than 0.8 of the middle width of the rows within
//          5 percent of the height: the notches a stack of plates cuts into the outline.
// crown    width over height and cover on level lines at 30, 50 and 70 percent of the height, from the foot up.
// tiers    how strongly the crown reads as shelves: in the same centre band the mean brightness of each row, less
//          the slow trend (the mean of the rows within 7.5 percent of the band's height either way), as the root
//          mean square over the band's mean brightness. A measure, not a gate. It moves with the lamps.
// tone     the 5, 25, 50, 75, 95 and 99 percent of brightness in a fixed centre band of each tree.
// crown tone  the same five places and the 99 percent, over the places of crown alone in the lamp side box and the
//          far side box, with the share of each box that is crown. The tone lines of those boxes count paper too.
// colour   on the lamp's side of the crown (the lamp side box of the tone lines, but only its places of crown, since
//          that box holds paper too): their brightness at the middle and at 95 percent, the mean colour of the middle
//          tenth of them by brightness and of the brightest twentieth, each with red over green and blue over green;
//          and the share of the crown's box that is emerald (green over 50, at least 1.6 times the red and the blue).
// split    the lamp side's brightest twentieth as the body's colour (the middle tenth's colour times a number) plus a
//          neutral light, in linear light, by the best fit over the three colours; and the green of the middle tenth.
// terms    ours only, and only when the parts of the needles' light have been drawn by themselves (npm run look:views
//          -- --only terms, then npm run look:compare): the green each part gives, in linear light, at the places of
//          the whole picture's brightest twentieth and of its middle tenth. The tone curve is not undone, so the
//          parts need not add up to the whole; both are printed.
//          At the middle tenth's places each part's red, green and blue are printed too, with red over green
//          and blue over green: which part carries a colour the whole shows there.
// lean     how far the lamp side's middle leans on the paper's tone: a place counts as crown when it is greener than
//          the paper beside the tree, so the middle is printed again with that paper read 3 lower and 3 higher.
// palest   the mean colour of the palest 1 percent of the crown's box.
// paper    the mean brightness of six boxes of bare paper (the lit floor in front of the stand, the floor at the left
//          edge, the wall high and in the middle at both edges), and how many places of the half stand above 250.
//          The boxes are placed for the 6 ft picture.
// tops     asked for by itself with --tops [--lit 100]: the crown in fifths of its height, from the top down, for T1
//          and for ours. Every place inside the crown's outline counts, the dark gaps too. For each fifth: the
//          brightness at 25, 50 and 90 percent; the lit places (brighter than --lit, 100 of 255 unless told), as a
//          share of the fifth's places and of its light (linear); the dark places (under 30); and how the lit places
//          lie: the share of them that have a dark place within 3 percent of the crown's height under them (a lit
//          top over a dark gap), against the share with one as near over them. The lit places' colour and hue by
//          fifth and over the whole crown; and for ours, when the parts of the light are drawn (npm run look:views --
//          --only terms, then look:compare -- --only terms, and no --file), each part's own light in the lit places
//          by channel and the lit places' hue with one part taken out at a time.
//          grain: with it, how broad the lit patches draw (a place's breadth is the widest disc that covers it and
//          lies wholly in its patch), how many lit patches a fifth holds and how large, and how broad the crown
//          draws against the paper in the two top fifths, where single shoots stand free. In px of the picture read.
// close    asked for by itself with --close spray[,twig,m1] [--lit 100]: the needles' own colour in a close view,
//          the approved picture of that view and ours, each off its own file. A place is a needle's when its green
//          stands over its red by 6 of 255 or more, it is not bluer than green and its brightness is 20 or over.
//          Brightness at the middle and at 95 percent; emerald as a share of those places; the colour, hue, red over
//          green and blue over green of all of them, of the lit ones, of the middle tenth by brightness, of the
//          brightest quarter and of the brightest twentieth.
// frost    asked for by itself with --frost [--view tree-tall] [--png a-kept-picture.png] [--floor 120]: how the pale
//          of a lit shoot is laid, T1 and ours, each off its own file at the study's size (T1 brought down to ours;
//          then T1 again at its own size, twice the study's, lengths told in the study's px). The places read are
//          the lamp side of the crown's upper two fifths: from the crown's left edge to its middle line. A place is
//          pale when it is crown and its brightness stands at the floor or over (120 of 255 unless told; the cover
//          is printed at 100 and 140 too). A lit shoot is the pale closed over gaps up to 6 px (a disc of 3 px).
//          cover: the pale as a share of the lit shoots' places. run: the mean and the nine tenths length of unbroken
//          pale along a row and along a column, and the mean gap between two pale runs inside one lit shoot.
//          The pale's own brightness and the gaps' inside the lit shoots, and the stem and buds seen there.
//          strokes: at every pale place the runs of unbroken pale through it in 18 directions; the shortest is the
//          stroke's breadth, the longest its length and its way, each told at the middle of the pale places. The
//          stem is the places of crown where red stands 6 over green, green 12 over blue and brightness is 60 or
//          over (it is not counted pale); its way at a place is the long way of the stem places within 8 px. The slant is a stroke's way against the stem's;
//          the spacing is the mean pale run and the mean gap along the stem's way. A reading: no mark is held to it.
// motion   asked for by itself with --motion [--dir a-folder-of-kept-pictures] (npm run look:views -- --only motion
//          first): the bare tree in the room through the hero lens at 1080 lines, at both heights, each turned on
//          its stand by nothing, a tenth of a degree and one degree. The places read are the crown's box in the
//          still picture: the box round its plainly green places (green at red or over, 3 or more over blue,
//          brightness 20 or over). The box holds the wall round the crown too, which does not change, alike in
//          every state of the look. Printed for each pair: the mean change of brightness over the box (of 255,
//          and as a share of the box's mean brightness), the share of places that change by 16 or more, the
//          grain (the mean change from a place to the next along a row) and the change over the grain.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { root } from './lib/load-ts.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const view = arg('view', 'tree');
const file = arg('file', join(root, 'out', 'work', 'look', 'compare', `${view}-beside-T1.jpg`));
if (!process.argv.includes('--close') && !process.argv.includes('--frost') && !process.argv.includes('--motion') && !existsSync(file)) { console.error(`look:crown: no picture at ${file} (npm run look:views and look:compare first)`); process.exit(1); }

if (process.argv.includes('--motion')) {
  const { MOTION_VIEWS } = await import('./look-views.mjs');
  const dir = arg('dir', join(root, 'out', 'work', 'look', 'views'));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const heightFt of [...new Set(MOTION_VIEWS.map((v) => v.heightFt))]) {
      const still = MOTION_VIEWS.find((v) => v.heightFt === heightFt && v.turn === 0);
      for (const turned of MOTION_VIEWS.filter((v) => v.heightFt === heightFt && v.turn !== 0)) {
        const [fa, fb] = [join(dir, `${still.id}.png`), join(dir, `${turned.id}.png`)];
        if (!existsSync(fa) || !existsSync(fb)) { console.log(`motion ${heightFt} ft, ${turned.turn} deg: not drawn (npm run look:views -- --only motion)`); continue; }
        const r = await page.evaluate(async ({ a, b }) => {
          const load = async (from) => {
            const img = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = from; });
            const c = document.createElement('canvas');
            c.width = img.width; c.height = img.height;
            const g = c.getContext('2d', { willReadFrequently: true });
            g.drawImage(img, 0, 0);
            return { w: img.width, h: img.height, px: g.getImageData(0, 0, img.width, img.height).data };
          };
          const [p, q] = [await load(a), await load(b)];
          const Y = (d, o) => 0.2126 * d[o] + 0.7152 * d[o + 1] + 0.0722 * d[o + 2];
          const green = (d, o) => d[o + 1] >= d[o] && d[o + 1] >= d[o + 2] + 3 && (d[o] + d[o + 1] + d[o + 2]) / 3 >= 20;
          let [x0, x1, y0, y1] = [p.w, 0, p.h, 0];
          for (let y = 0; y < p.h; y += 1) for (let x = 0; x < p.w; x += 1) if (green(p.px, (y * p.w + x) * 4)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
          let [n, change, big, tone, grain, grainN] = [0, 0, 0, 0, 0, 0];
          for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) {
            const o = (y * p.w + x) * 4;
            const d = Math.abs(Y(p.px, o) - Y(q.px, o));
            n += 1; change += d; tone += Y(p.px, o); if (d >= 16) big += 1;
            if (x < x1) { grain += Math.abs(Y(p.px, o) - Y(p.px, o + 4)); grainN += 1; }
          }
          return { size: [p.w, p.h], box: [x0, y0, x1, y1], change: change / Math.max(1, n), tone: tone / Math.max(1, n), big: big / Math.max(1, n), grain: grain / Math.max(1, grainN) };
        }, { a: 'data:image/png;base64,' + readFileSync(fa).toString('base64'), b: 'data:image/png;base64,' + readFileSync(fb).toString('base64') });
        console.log(`motion ${heightFt} ft, turned ${turned.turn} deg (${r.size[0]} by ${r.size[1]}, the crown's box ${r.box.join(' ')}): mean change ${r.change.toFixed(2)} of 255, ${(r.change / r.tone).toFixed(3)} of the box's mean brightness ${r.tone.toFixed(1)}; places changed by 16 or more ${(100 * r.big).toFixed(1)} percent; the grain from a place to the next ${r.grain.toFixed(2)}; change over grain ${(r.change / r.grain).toFixed(2)}`);
      }
    }
  } finally {
    await browser.close();
  }
  process.exit(0);
}

if (process.argv.includes('--frost')) {
  const ours = arg('png', join(root, 'out', 'work', 'look', 'views', `${view}.png`));
  if (!existsSync(ours)) { console.error(`look:crown: no picture at ${ours} (npm run look:views -- --only ${view})`); process.exit(1); }
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const lines = await page.evaluate(async ({ a, b, floor }) => {
      const load = (from) => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = from; });
      const [t1, mine] = [await load(a), await load(b)];
      const out = [];
      // One picture at one size: k is how many of its px make one px of the study's size.
      const read = (name, img, W, H, k) => {
        const c = document.createElement('canvas');
        c.width = W; c.height = H;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, 0, 0, W, H);
        const px = g.getImageData(0, 0, W, H).data;
        const paper = [];
        for (let y = Math.round(H * 0.1); y < Math.round(H * 0.45); y += 2) for (let x = Math.round(W * 0.01); x < Math.round(W * 0.05); x += 2) { const o = (y * W + x) * 4; paper.push(px[o + 1] - px[o + 2]); }
        paper.sort((p, q) => p - q);
        const paperGreen = paper[paper.length >> 1];
        const Y = (o) => 0.2126 * px[o] + 0.7152 * px[o + 1] + 0.0722 * px[o + 2];
        const crown = (x, y) => { const o = (y * W + x) * 4; return px[o + 1] - px[o + 2] > paperGreen + 5 && (px[o] + px[o + 1] + px[o + 2]) / 3 > 26; };
        const left = new Array(H).fill(1e9);
        const right = new Array(H).fill(-1);
        const count = new Array(H).fill(0);
        const Y0 = Math.round(H * 0.02);
        const few = 3 * k;
        for (let y = Y0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (crown(x, y)) { count[y] += 1; if (x < left[y]) left[y] = x; if (x > right[y]) right[y] = x; }
        let top = -1;
        let bottom = -1;
        const goesOn = (y) => { let n = 0; for (let j = y; j < Math.min(H, y + 8 * k); j += 1) if (count[j] >= few) n += 1; return n >= 6 * k; };
        for (let y = Y0; y < H; y += 1) {
          if (top < 0) { if (count[y] >= few && goesOn(y)) { top = y; bottom = y; } continue; }
          if (count[y] >= few && (y - bottom <= 6 * k || goesOn(y))) bottom = y; else if (y - bottom > H * 0.02) break;
        }
        const mids = [];
        for (let y = top; y <= bottom; y += 1) if (count[y] >= few) mids.push((left[y] + right[y]) / 2);
        mids.sort((p, q) => p - q);
        const mid = Math.round(mids[mids.length >> 1]);
        const ya = top;
        const yb = Math.round(top + (bottom - top) * 0.4);
        let xa = mid;
        for (let y = ya; y < yb; y += 1) if (left[y] < xa) xa = left[y];
        const [w, h] = [mid - xa, yb - ya];
        const at = (x, y) => (y - ya) * w + (x - xa);
        // The stem: the places of crown where red stands 6 or more over green and green 12 or more over blue (the
        // tan of wood and buds, not a needle's grey green) and the brightness is 60 or over. It is not pale.
        const tan = new Uint8Array(w * h);
        for (let y = ya; y < yb; y += 1) for (let x = Math.max(xa, left[y]); x < mid; x += 1) { const o = (y * W + x) * 4; if (crown(x, y) && px[o] >= px[o + 1] + 6 && px[o + 1] >= px[o + 2] + 12 && Y(o) >= 60) tan[at(x, y)] = 1; }
        const mask = (over) => { const m = new Uint8Array(w * h); for (let y = ya; y < yb; y += 1) for (let x = Math.max(xa, left[y]); x < mid; x += 1) if (crown(x, y) && !tan[at(x, y)] && Y((y * W + x) * 4) >= over) m[at(x, y)] = 1; return m; };
        // The lit shoots: the pale closed with a disc (grown by it, then shrunk by it).
        const R = 3 * k;
        const disc = [];
        for (let dy = -R; dy <= R; dy += 1) for (let dx = -R; dx <= R; dx += 1) if (dx * dx + dy * dy <= R * R) disc.push([dx, dy]);
        const grow = (m, want) => {
          const o = new Uint8Array(w * h);
          for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
            let hit = want === 1 ? 0 : 1;
            for (const [dx, dy] of disc) {
              const [qx, qy] = [x + dx, y + dy];
              const v = qx < 0 || qy < 0 || qx >= w || qy >= h ? (want === 1 ? 0 : 1) : m[qy * w + qx];
              if (want === 1 ? v === 1 : v === 0) { hit = want === 1 ? 1 : 0; break; }
            }
            o[y * w + x] = hit;
          }
          return o;
        };
        const closed = (m) => grow(grow(m, 1), 0);
        const sum = (m) => { let n = 0; for (let i = 0; i < m.length; i += 1) n += m[i]; return n; };
        const covers = [100, floor, 140].map((f) => { const m = mask(f); return `${f}: ${(sum(m) / Math.max(1, sum(closed(m)))).toFixed(2)}`; });
        const pale = mask(floor);
        const shoot = closed(pale);
        // Runs of unbroken pale along the rows and the columns, and the gaps between two runs inside one lit shoot.
        const runs = (across) => {
          const [n, len] = across ? [h, w] : [w, h];
          const on = [];
          const gaps = [];
          for (let j = 0; j < n; j += 1) {
            let run = 0;
            let gap = -1;
            let whole = true;
            for (let i = 0; i <= len; i += 1) {
              const o = across ? j * w + i : i * w + j;
              const v = i < len ? pale[o] : 0;
              if (v) { if (run === 0 && gap > 0 && whole) gaps.push(gap); run += 1; gap = 0; whole = true; }
              else { if (run > 0) on.push(run); run = 0; if (gap >= 0) { gap += 1; if (i < len && !shoot[o]) whole = false; } }
            }
          }
          on.sort((p, q) => p - q);
          const mean = (l) => l.reduce((p, q) => p + q, 0) / Math.max(1, l.length);
          return `mean ${(mean(on) / k).toFixed(1)} px, nine tenths ${((on[Math.floor(on.length * 0.9)] ?? 0) / k).toFixed(1)} px, gap between runs ${(mean(gaps) / k).toFixed(1)} px (${on.length} runs)`;
        };
        // The strokes, read at every pale place by the runs of unbroken pale through it in 18 directions (10 deg
        // apart): the shortest is the stroke's breadth there, the longest its length and its way.
        const DIRS = Array.from({ length: 18 }, (_, i) => [Math.cos((i * Math.PI) / 18), Math.sin((i * Math.PI) / 18)]);
        const through = (m, x, y, [dx, dy], most) => {
          let n = 1;
          for (const sign of [1, -1]) for (let t = 1; t <= most; t += 1) {
            const [qx, qy] = [Math.round(x + sign * t * dx), Math.round(y + sign * t * dy)];
            if (qx < 0 || qy < 0 || qx >= w || qy >= h || m[qy * w + qx] !== m[y * w + x]) break;
            n += 1;
          }
          return n;
        };
        // The stem's way at a place is the long way of the stem places within 8 px, when there are 8 or more of
        // them and they lie at least twice as long as broad.
        const S = 8 * k;
        const stemAt = (x, y) => {
          let [n, sx, sy, sxx, syy, sxy] = [0, 0, 0, 0, 0, 0];
          for (let qy = Math.max(0, y - S); qy <= Math.min(h - 1, y + S); qy += 1) for (let qx = Math.max(0, x - S); qx <= Math.min(w - 1, x + S); qx += 1) {
            if (!tan[qy * w + qx] || (qx - x) * (qx - x) + (qy - y) * (qy - y) > S * S) continue;
            n += 1; sx += qx; sy += qy; sxx += qx * qx; syy += qy * qy; sxy += qx * qy;
          }
          if (n < 8 * k * k) return null;
          const [mx, my] = [sx / n, sy / n];
          const [vxx, vyy, vxy] = [sxx / n - mx * mx + 1 / 12, syy / n - my * my + 1 / 12, sxy / n - mx * my];
          const half = Math.sqrt(((vxx - vyy) / 2) ** 2 + vxy * vxy);
          if ((vxx + vyy) / 2 + half < 4 * Math.max(1e-9, (vxx + vyy) / 2 - half)) return null;
          return 0.5 * Math.atan2(2 * vxy, vxx - vyy);
        };
        const [broad, long, slants] = [[], [], []];
        let gapN2 = 0;
        // Along the stem's way: the mean pale run and the mean gap between two pale runs (each run and each gap
        // counted once: a place of a run n long weighs 1 over n).
        let [runN, runW, gapN, gapW, shootN, paleN, gapY, paleY, tanN] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
          const o = y * w + x;
          if (!shoot[o]) continue;
          shootN += 1;
          tanN += tan[o];
          const bright = Y(((y + ya) * W + x + xa) * 4);
          if (pale[o]) { paleN += 1; paleY += bright; } else if (!tan[o]) { gapN2 += 1; gapY += bright; }
          let [lo, hi, way] = [1e9, 0, 0];
          if (tan[o]) continue;
          if (pale[o]) {
            DIRS.forEach((d, i) => { const n = through(pale, x, y, d, 40 * k); if (n < lo) lo = n; if (n > hi) { hi = n; way = (i * Math.PI) / 18; } });
            broad.push(lo); long.push(hi);
          }
          const stem = stemAt(x, y);
          if (stem === null) continue;
          if (pale[o]) { let d = Math.abs(way - stem) % Math.PI; if (d > Math.PI / 2) d = Math.PI - d; slants.push((d * 180) / Math.PI); }
          const n = through(pale, x, y, [Math.cos(stem), Math.sin(stem)], 15 * k);
          if (n >= 30 * k) continue;
          if (pale[o]) { runN += 1 / n; runW += 1; } else { gapN += 1 / n; gapW += 1; }
        }
        const part = (l, f) => { const v = [...l].sort((p, q) => p - q); return v.length ? v[Math.min(v.length - 1, Math.floor(v.length * f))] : 0; };
        const middle = (l) => part(l, 0.5);
        // The breadth as a mean too, over the places no broader than 3 px (whole px are coarse for a stroke a px broad).
        const thin = broad.filter((v) => v <= 3 * k);
        const meanBroad = thin.reduce((p, q) => p + q, 0) / Math.max(1, thin.length) / k;
        const [stemRun, stemGap] = [runW / Math.max(1e-9, runN) / k, gapW / Math.max(1e-9, gapN) / k];
        out.push(`frost ${name}  places ${w / k} by ${h / k} px of the study's size (crown top ${Math.round(top / k)}, foot ${Math.round(bottom / k)}, middle line ${Math.round(mid / k)}); pale ${(100 * sum(pale) / Math.max(1, w * h)).toFixed(1)} percent of them at the floor ${floor}`);
        out.push(`frost ${name}  cover of the pale inside a lit shoot, by floor: ${covers.join(', ')}; at ${floor} the pale reads ${(paleY / Math.max(1, paleN)).toFixed(0)} and the gaps between it ${(gapY / Math.max(1, gapN2)).toFixed(0)}; stem and buds ${(100 * tanN / Math.max(1, shootN)).toFixed(1)} to 100 places of lit shoot`);
        out.push(`frost ${name}  run along a row: ${runs(true)}; along a column: ${runs(false)}`);
        out.push(`frost ${name}  a stroke at the middle of the pale places: breadth ${(middle(broad) / k).toFixed(1)} px (mean ${meanBroad.toFixed(1)} px over the places no broader than 3 px), length ${(middle(long) / k).toFixed(1)} px (a quarter under ${(part(long, 0.25) / k).toFixed(1)}, a quarter over ${(part(long, 0.75) / k).toFixed(1)}); ${slants.length ? `slant to the stem ${middle(slants).toFixed(0)} deg (a quarter under ${part(slants, 0.25).toFixed(0)}, a quarter over ${part(slants, 0.75).toFixed(0)}; ${slants.length} pale places with a stem within 8 px); along the stem a pale run ${stemRun.toFixed(1)} px and a gap ${stemGap.toFixed(1)} px, so ${(10 / (stemRun + stemGap)).toFixed(1)} strokes to 10 px of stem on one side` : 'no stem is seen to read the slant and the spacing by'}`);
      };
      read('T1, at ours   ', t1, mine.width, mine.height, 1);
      read('ours          ', mine, mine.width, mine.height, 1);
      read('T1, at its own', t1, t1.width, t1.height, t1.width / mine.width);
      return out;
    }, { a: 'data:image/jpeg;base64,' + readFileSync(join(root, 'references', 'approved', 'T1.jpg')).toString('base64'), b: 'data:image/png;base64,' + readFileSync(ours).toString('base64'), floor: Number(arg('floor', '120')) });
    console.log(`frost: the lamp side of the crown's upper two fifths, T1 and ${ours.replace(root, '.')}`);
    for (const l of lines) console.log(l);
  } finally {
    await browser.close();
  }
  process.exit(0);
}

if (process.argv.includes('--close')) {
  // The needles' own colour in a close view, ours beside its approved picture, each read off its own file at its own
  // size (the approved JPEG, ours as look:views wrote it), not off the compare picture.
  const { VIEWS } = await import('./look-views.mjs');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const id of arg('close', '').split(',')) {
      const v = VIEWS.find((q) => q.id === id);
      const ours = join(root, 'out', 'work', 'look', 'views', `${id}.png`);
      if (!v || !existsSync(ours)) { console.log(`close ${id}: no such view or no picture yet (npm run look:views -- --only ${id})`); continue; }
      const approved = join(root, 'references', 'approved', `${v.key}.jpg`);
      const lines = await page.evaluate(async ({ a, b, key, id, litOver }) => {
        const load = (from) => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = from; });
        const hue = ([r, g, bl]) => {
          const hi = Math.max(r, g, bl);
          const lo = Math.min(r, g, bl);
          if (hi - lo < 1e-9) return 0;
          const at = hi === r ? ((g - bl) / (hi - lo)) % 6 : hi === g ? (bl - r) / (hi - lo) + 2 : (r - g) / (hi - lo) + 4;
          return (at * 60 + 360) % 360;
        };
        const out = [];
        for (const [name, src] of [[`approved ${key}`, a], [`ours ${id}`, b]]) {
          const img = await load(src);
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          const g = c.getContext('2d');
          g.drawImage(img, 0, 0);
          const px = g.getImageData(0, 0, c.width, c.height).data;
          const list = [];
          let bluer = 0;
          for (let o = 0; o < px.length; o += 4) {
            const p = [px[o], px[o + 1], px[o + 2]];
            if (p[1] < p[0] + 6 || (p[0] + p[1] + p[2]) / 3 < 20) continue;
            if (p[2] > p[1]) { bluer += 1; continue; }
            list.push([(p[0] + p[1] + p[2]) / 3, p[0], p[1], p[2]]);
          }
          if (list.length < 100) { out.push(`close ${name}: no needles found`); continue; }
          list.sort((x, y) => x[0] - y[0]);
          const meanOf = (from, to) => {
            const m = [0, 0, 0];
            const i0 = Math.floor(list.length * from);
            const i1 = Math.max(i0 + 1, Math.floor(list.length * to));
            for (let i = i0; i < i1; i += 1) for (let k = 0; k < 3; k += 1) m[k] += list[i][k + 1];
            return m.map((q) => q / (i1 - i0));
          };
          const tell = (m) => `${m.map((q) => q.toFixed(0)).join(' ')}, hue ${hue(m).toFixed(1)} deg, red over green ${(m[0] / m[1]).toFixed(2)}, blue over green ${(m[2] / m[1]).toFixed(2)}`;
          const firstLit = list.findIndex((q) => q[0] > litOver);
          const lit = firstLit < 0 ? 0 : (list.length - firstLit) / list.length;
          let emerald = 0;
          for (const q of list) if (q[2] > 50 && q[2] >= 1.6 * q[1] && q[2] >= 1.6 * q[3]) emerald += 1;
          out.push(`close ${name} (${img.width} by ${img.height}): needles' places (green over red by 6 of 255 or more, not bluer than green, brightness 20 or over) ${((list.length / (px.length / 4)) * 100).toFixed(1)} percent of the picture; as green but bluer than green, left out, ${((bluer / (px.length / 4)) * 100).toFixed(1)} percent`);
          out.push(`close ${name}: brightness ${list[Math.floor(list.length * 0.5)][0].toFixed(1)} at the middle, ${list[Math.floor(list.length * 0.95)][0].toFixed(1)} at 95 percent; emerald ${((emerald / list.length) * 100).toFixed(2)} percent of the needles' places`);
          out.push(`close ${name}: all the needles' places ${tell(meanOf(0, 1))}`);
          out.push(`close ${name}: the lit places (brighter than ${litOver}), ${(lit * 100).toFixed(1)} percent of them: ${lit > 0 ? tell(meanOf(1 - lit, 1)) : 'none'}`);
          out.push(`close ${name}: middle tenth by brightness ${tell(meanOf(0.45, 0.55))}`);
          out.push(`close ${name}: brightest quarter ${tell(meanOf(0.75, 1))}`);
          out.push(`close ${name}: brightest twentieth ${tell(meanOf(0.95, 1))}`);
        }
        return out;
      }, { a: 'data:image/jpeg;base64,' + readFileSync(approved).toString('base64'), b: 'data:image/png;base64,' + readFileSync(ours).toString('base64'), key: v.key, id, litOver: Number(arg('lit', 100)) });
      console.log(`look:crown --close ${id} (${v.note})`);
      for (const line of lines) console.log(line);
    }
  } finally {
    await browser.close();
  }
  process.exit(0);
}

if (process.argv.includes('--tops')) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const lines = await page.evaluate(async ({ src, litOver, parts }) => {
      const open = (from) => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = from; });
      const img = await open(src);
      // The parts of ours' light drawn by themselves, when they have been (npm run look:views -- --only terms, then
      // npm run look:compare -- --only terms): the same size and framing as the whole.
      const part = {};
      for (const t of Object.keys(parts)) {
        const ti = await open(parts[t]);
        if (ti.width !== img.width || ti.height !== img.height) continue;
        const tc = document.createElement('canvas');
        tc.width = ti.width; tc.height = ti.height;
        const tg = tc.getContext('2d');
        tg.drawImage(ti, 0, 0);
        part[t] = tg.getImageData(0, 0, ti.width, ti.height).data;
      }
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const W = c.width;
      const H = c.height;
      const px = g.getImageData(0, 0, W, H).data;
      const Y0 = Math.round((30 * W) / 1600);
      const lin = (u8) => { const u = u8 / 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
      // The hue of a colour in degrees round the colour wheel: 60 is yellow, 120 green, 180 blue green, 240 blue.
      const hue = ([r, g, b]) => {
        const hi = Math.max(r, g, b);
        const lo = Math.min(r, g, b);
        if (hi - lo < 1e-9) return 0;
        const at = hi === r ? ((g - b) / (hi - lo)) % 6 : hi === g ? (b - r) / (hi - lo) + 2 : (r - g) / (hi - lo) + 4;
        return (at * 60 + 360) % 360;
      };
      const enc = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055);
      const out = [];
      const widths = {};
      for (const [name, x0, x1] of [['T1  ', 0, W >> 1], ['ours', (W >> 1) + 2, W]]) {
        const paper = [];
        for (let y = Math.round(H * 0.1); y < Math.round(H * 0.45); y += 2) for (let x = x0 + 6; x < x0 + 40; x += 2) { const o = (y * W + x) * 4; paper.push(px[o + 1] - px[o + 2]); }
        paper.sort((a, b) => a - b);
        const paperGreen = paper[paper.length >> 1];
        const crown = (x, y) => { const o = (y * W + x) * 4; return px[o + 1] - px[o + 2] > paperGreen + 5 && (px[o] + px[o + 1] + px[o + 2]) / 3 > 26; };
        const left = new Array(H).fill(1e9);
        const right = new Array(H).fill(-1);
        const count = new Array(H).fill(0);
        for (let y = Y0; y < H; y += 1) for (let x = x0; x < x1; x += 1) if (crown(x, y)) { count[y] += 1; if (x < left[y]) left[y] = x; if (x > right[y]) right[y] = x; }
        let top = -1;
        let bottom = -1;
        const goesOn = (y) => { let n = 0; for (let j = y; j < Math.min(H, y + 8); j += 1) if (count[j] >= 3) n += 1; return n >= 6; };
        for (let y = Y0; y < H; y += 1) {
          if (top < 0) { if (count[y] >= 3 && goesOn(y)) { top = y; bottom = y; } continue; }
          // A stray row of bark on the bare trunk is not the foot going on: past a few empty rows the needles must go on.
          if (count[y] >= 3 && (y - bottom <= 6 || goesOn(y))) bottom = y; else if (y - bottom > H * 0.02) break;
        }
        const h = bottom - top;
        const near = Math.max(2, Math.round(h * 0.03));
        const Y = (x, y) => { const o = (y * W + x) * 4; return 0.2126 * px[o] + 0.7152 * px[o + 1] + 0.0722 * px[o + 2]; };
        const inside = (x, y) => y >= top && y <= bottom && x >= left[y] && x <= right[y];
        // The lit places of the whole crown: their colour as drawn, the same in linear light, and (ours, when the
        // parts are drawn) each part's own light in them by channel.
        const litAll = [0, 0, 0];
        const litLin = [0, 0, 0];
        const litShared = [0, 0, 0];
        const litOwn = Object.fromEntries(Object.keys(part).map((t) => [t, [0, 0, 0]]));
        let litN = 0;
        for (let f = 0; f < 5; f += 1) {
          const ya = Math.round(top + (h * f) / 5);
          const yb = Math.round(top + (h * (f + 1)) / 5);
          const v = [];
          let lit = 0;
          let dark = 0;
          let light = 0;
          let litLight = 0;
          let overGap = 0;
          let underGap = 0;
          const litColour = [0, 0, 0];
          for (let y = ya; y < yb; y += 1) for (let x = left[y]; x <= right[y]; x += 1) {
            const b = Y(x, y);
            const l = lin(b);
            v.push(b);
            light += l;
            if (b < 30) dark += 1;
            if (b > litOver) {
              lit += 1;
              litLight += l;
              {
                const o = (y * W + x) * 4;
                litN += 1;
                for (let c = 0; c < 3; c += 1) {
                  litColour[c] += px[o + c];
                  litAll[c] += px[o + c];
                  litLin[c] += lin(px[o + c]);
                  if (name === 'ours') {
                    let least = 1;
                    for (const t of Object.keys(part)) least = Math.min(least, lin(part[t][o + c]));
                    for (const t of Object.keys(part)) litOwn[t][c] += lin(part[t][o + c]) - least;
                    litShared[c] += Object.keys(part).length ? least : 0;
                  }
                }
              }
              let below = false;
              let above = false;
              for (let j = 1; j <= near; j += 1) {
                if (!below && inside(x, y + j) && Y(x, y + j) < 30) below = true;
                if (!above && inside(x, y - j) && Y(x, y - j) < 30) above = true;
              }
              if (below) overGap += 1;
              if (above) underGap += 1;
            }
          }
          // The crown's width in this fifth (the mean of its rows, outline to outline) as a share of the crown's height.
          let wide = 0;
          for (let y = ya; y < yb; y += 1) wide += right[y] >= left[y] ? right[y] - left[y] + 1 : 0;
          widths[name.trim()] = [...(widths[name.trim()] ?? []), wide / Math.max(1, yb - ya) / h];
          v.sort((a, b) => a - b);
          const pc = (q) => (v.length ? v[Math.min(v.length - 1, Math.floor((v.length * q) / 100))] : 0).toFixed(0);
          const n = Math.max(1, v.length);
          out.push(`tops ${name} fifth ${f + 1}${f === 0 ? ' (top)' : f === 4 ? ' (foot)' : ''}: brightness ${pc(25)} / ${pc(50)} / ${pc(90)} at 25 50 90 percent; lit ${((lit / n) * 100).toFixed(1)} percent of its places, ${((litLight / Math.max(1e-9, light)) * 100).toFixed(0)} percent of its light; dark ${((dark / n) * 100).toFixed(0)} percent; of the lit, over a dark gap ${((overGap / Math.max(1, lit)) * 100).toFixed(0)} percent, under one ${((underGap / Math.max(1, lit)) * 100).toFixed(0)} percent; the lit's colour ${litColour.map((q) => (q / Math.max(1, lit)).toFixed(0)).join(' ')}, hue ${hue(litColour).toFixed(0)} deg`);
          if (name === 'ours' && Object.keys(part).length) {
            // Each part's picture draws the wood and the paper whole, so the least of the parts at a place is what
            // they share (wood, or paper seen through the crown), and a part's own light is what it has over that.
            const names = Object.keys(part);
            const split = (onlyLit) => {
              const sum = Object.fromEntries(names.map((t) => [t, 0]));
              let shared = 0;
              let whole = 0;
              let m = 0;
              for (let y = ya; y < yb; y += 1) for (let x = left[y]; x <= right[y]; x += 1) {
                if (onlyLit && !(Y(x, y) > litOver)) continue;
                const o = (y * W + x) * 4 + 1;
                let least = 1;
                for (const t of names) least = Math.min(least, lin(part[t][o]));
                for (const t of names) sum[t] += lin(part[t][o]) - least;
                shared += least;
                whole += lin(px[o]);
                m += 1;
              }
              const d = Math.max(1, m);
              return `${names.map((t) => `${t} ${(sum[t] / d).toFixed(3)}`).join(', ')}, wood and paper ${(shared / d).toFixed(3)}, the whole ${(whole / d).toFixed(3)}`;
            };
            out.push(`tops ours fifth ${f + 1} by part, green in linear light: over the whole fifth ${split(false)}; over its lit places ${split(true)}`);
          }
        }
        {
          const d = Math.max(1, litN);
          const mean = litAll.map((q) => q / d);
          out.push(`tops ${name} the lit places of the whole crown: colour ${mean.map((q) => q.toFixed(0)).join(' ')}, hue ${hue(mean).toFixed(1)} deg, red over green ${(mean[0] / mean[1]).toFixed(3)}, blue over green ${(mean[2] / mean[1]).toFixed(3)}, colour over grey ${((Math.max(...mean) - Math.min(...mean)) / Math.max(...mean)).toFixed(3)}`);
          const names = Object.keys(part);
          if (name === 'ours' && names.length) {
            // One part taken out at a time, in linear light: the whole less that part's own light, and the hue of what is left.
            const whole = litLin.map((q) => q / d);
            const three = (v) => v.map((q) => q.toFixed(3)).join(' ');
            const own = (t) => litOwn[t].map((q) => q / d);
            const summed = [0, 1, 2].map((c) => litShared[c] / d + names.reduce((a, t) => a + own(t)[c], 0));
            out.push(`tops ours lit places by part, linear light, red green blue: ${names.map((t) => `${t} ${three(own(t))} (red over green ${(own(t)[0] / Math.max(1e-9, own(t)[1])).toFixed(2)}, blue over green ${(own(t)[2] / Math.max(1e-9, own(t)[1])).toFixed(2)})`).join('; ')}; wood and paper ${three(litShared.map((q) => q / d))}; the whole ${three(whole)}; the parts with the shared come to ${three(summed.map((q, c) => q / Math.max(1e-9, whole[c])))} of the whole`);
            const hueOf = (v) => hue(v.map(enc)).toFixed(1);
            out.push(`tops ours the lit places' hue with one part taken out: none ${hueOf(whole)} deg; ${names.map((t) => `${t} ${hueOf(whole.map((q, c) => q - own(t)[c]))}`).join('; ')}`);
          }
        }
        // The grain: how broad a lit patch and a shoot draw. A place's breadth is the widest round disc that
        // covers it and lies wholly in its patch (the patch opened by discs of growing size), so a thin finger
        // reads its own breadth however long it is. Told for the lit places by fifths, and for the crown against
        // the paper in the two top fifths, where shoots stand free. A patch is lit places that touch.
        {
          const w = x1 - x0;
          const far = 1e12;
          const line = (f, n, to) => {
            const v = new Int32Array(n);
            const z = new Float64Array(n + 1);
            let k = 0;
            z[0] = -far; z[1] = far;
            for (let q = 1; q < n; q += 1) {
              let cut = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
              while (cut <= z[k]) { k -= 1; cut = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
              k += 1; v[k] = q; z[k] = cut; z[k + 1] = far;
            }
            k = 0;
            for (let q = 0; q < n; q += 1) { while (z[k + 1] < q) k += 1; to[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
          };
          // The squared distance from every place to the nearest place that is off the mask.
          const away = (mask) => {
            const d = new Float64Array(w * H);
            const f = new Float64Array(Math.max(w, H));
            const to = new Float64Array(Math.max(w, H));
            for (let x = 0; x < w; x += 1) {
              for (let y = 0; y < H; y += 1) f[y] = mask[y * w + x] ? far : 0;
              line(f, H, to);
              for (let y = 0; y < H; y += 1) d[y * w + x] = to[y];
            }
            for (let y = 0; y < H; y += 1) {
              for (let x = 0; x < w; x += 1) f[x] = d[y * w + x];
              line(f, w, to);
              for (let x = 0; x < w; x += 1) d[y * w + x] = to[x];
            }
            return d;
          };
          const most = 14;
          const breadth = (mask) => {
            const b = new Uint8Array(w * H);
            for (let i = 0; i < w * H; i += 1) if (mask[i]) b[i] = 1;
            const d = away(mask);
            for (let r = 1; r <= most; r += 1) {
              const not = new Uint8Array(w * H);
              let any = false;
              for (let i = 0; i < w * H; i += 1) { if (d[i] > r * r) any = true; else not[i] = 1; }
              if (!any) break;
              const e = away(not);
              for (let i = 0; i < w * H; i += 1) if (mask[i] && e[i] <= r * r) b[i] = 2 * r + 1;
            }
            return b;
          };
          const litMask = new Uint8Array(w * H);
          const crownMask = new Uint8Array(w * H);
          for (let y = top; y <= bottom; y += 1) for (let x = x0; x < x1; x += 1) {
            if (crown(x, y)) crownMask[y * w + x - x0] = 1;
            if (x >= left[y] && x <= right[y] && Y(x, y) > litOver) litMask[y * w + x - x0] = 1;
          }
          const litBroad = breadth(litMask);
          const crownBroad = breadth(crownMask);
          // The patches: lit places that touch, each counted in the fifth its highest place stands in.
          const seen = new Uint8Array(w * H);
          const patches = [[], [], [], [], []];
          const stack = [];
          for (let i = 0; i < w * H; i += 1) {
            if (!litMask[i] || seen[i]) continue;
            let area = 0;
            seen[i] = 1; stack.push(i);
            while (stack.length) {
              const j = stack.pop();
              area += 1;
              const jx = j % w;
              const jy = (j - jx) / w;
              for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
                const nx = jx + dx;
                const ny = jy + dy;
                if (nx < 0 || nx >= w || ny < 0 || ny >= H) continue;
                const n = ny * w + nx;
                if (litMask[n] && !seen[n]) { seen[n] = 1; stack.push(n); }
              }
            }
            const iy = (i - (i % w)) / w;
            patches[Math.min(4, Math.max(0, Math.floor(((iy - top) * 5) / Math.max(1, h))))].push(area);
          }
          const at = (list, q) => (list.length ? list[Math.min(list.length - 1, Math.floor(list.length * q))] : 0);
          const fifth = (f, mask, broad) => {
            const ya = Math.round(top + (h * f) / 5);
            const yb = Math.round(top + (h * (f + 1)) / 5);
            const v = [];
            for (let y = ya; y < yb; y += 1) for (let x = 0; x < w; x += 1) if (mask[y * w + x]) v.push(broad[y * w + x]);
            v.sort((p, q) => p - q);
            return v;
          };
          const five = [0, 1, 2, 3, 4];
          const lits = five.map((f) => fifth(f, litMask, litBroad));
          const share = (v, n) => (v.length ? ((v.filter((q) => q >= n).length / v.length) * 100).toFixed(0) : '0');
          out.push(`grain ${name} lit places, how broad the patch they lie in draws, in px of this picture (the crown is ${h} px high), by fifths from the top: at the middle ${lits.map((v) => at(v, 0.5)).join(' ')}; at three quarters ${lits.map((v) => at(v, 0.75)).join(' ')}; percent of the lit in patches 9 px broad or more ${lits.map((v) => share(v, 9)).join(' ')}; 15 px or more ${lits.map((v) => share(v, 15)).join(' ')}`);
          out.push(`grain ${name} lit patches by fifths from the top: how many ${patches.map((v) => v.length).join(' ')}; places in the middle patch ${patches.map((v) => at([...v].sort((p, q) => p - q), 0.5)).join(' ')}; places in the patch the middle lit place lies in ${patches.map((v) => { const s = [...v].sort((p, q) => p - q); const all = s.reduce((p, q) => p + q, 0); let run = 0; for (const q of s) { run += q; if (run >= all / 2) return q; } return 0; }).join(' ')}`);
          // Along the rows: how long a run of lit places is, how long the run between two lit runs, and how much of
          // what lies between is dark (under 30): the dark left between one lit shoot and the next.
          const runs = five.map((f) => {
            const ya = Math.round(top + (h * f) / 5);
            const yb = Math.round(top + (h * (f + 1)) / 5);
            const on = [];
            const off = [];
            let between = 0;
            let dark = 0;
            for (let y = ya; y < yb; y += 1) {
              let run = 0;
              let gap = -1;
              let gapDark = 0;
              for (let x = left[y]; x <= right[y]; x += 1) {
                if (litMask[y * w + x - x0]) {
                  if (gap > 0) { off.push(gap); between += gap; dark += gapDark; }
                  gap = 0; gapDark = 0; run += 1;
                } else {
                  if (run > 0) { on.push(run); run = 0; }
                  if (gap >= 0) { gap += 1; if (Y(x, y) < 30) gapDark += 1; }
                }
              }
              if (run > 0) on.push(run);
            }
            on.sort((p, q) => p - q); off.sort((p, q) => p - q);
            return { on: at(on, 0.5), onTop: at(on, 0.9), off: at(off, 0.5), dark: ((dark / Math.max(1, between)) * 100).toFixed(0) };
          });
          out.push(`grain ${name} along the rows, by fifths from the top: a lit run at the middle ${runs.map((r) => r.on).join(' ')} px, at nine tenths ${runs.map((r) => r.onTop).join(' ')} px; the run between two lit runs at the middle ${runs.map((r) => r.off).join(' ')} px; of the places between lit runs, dark ${runs.map((r) => r.dark).join(' ')} percent`);
          const crowns = [0, 1].map((f) => fifth(f, crownMask, crownBroad));
          out.push(`grain ${name} the crown against the paper, how broad it draws where a place stands, in px: top fifth at a quarter, the middle, three quarters ${[0.25, 0.5, 0.75].map((q) => at(crowns[0], q)).join(' ')}; second fifth ${[0.25, 0.5, 0.75].map((q) => at(crowns[1], q)).join(' ')} (${2 * most + 1} is the most this read tells)`);
        }
      }
      const two = (list) => list.map((q) => q.toFixed(2)).join(', ');
      out.push(`tops width over the crown's own height, by fifths from the top: T1 ${two(widths.T1)}; ours ${two(widths.ours)}; ours over T1 ${two(widths.ours.map((q, i) => q / Math.max(1e-9, widths.T1[i])))}`);
      return out;
    }, {
      src: 'data:image/jpeg;base64,' + readFileSync(file).toString('base64'),
      litOver: Number(arg('lit', '100')),
      parts: Object.fromEntries(['body', 'shine', 'through', 'silver', 'sky'].map((t) => [t, join(root, 'out', 'work', 'look', 'compare', `${view}-${t}-beside-T1.jpg`)]).filter(([, f]) => existsSync(f) && !process.argv.includes('--file')).map(([t, f]) => [t, 'data:image/jpeg;base64,' + readFileSync(f).toString('base64')])),
    });
    for (const l of lines) console.log(l);
  } finally {
    await browser.close();
  }
  process.exit(0);
}

// The parts of the needles' light drawn by themselves, where those pictures exist beside the whole one.
const termSrc = {};
for (const t of ['body', 'shine', 'through', 'silver', 'sky']) {
  const f = join(root, 'out', 'work', 'look', 'compare', `${view}-${t}-beside-T1.jpg`);
  if (existsSync(f) && !process.argv.includes('--file')) termSrc[t] = 'data:image/jpeg;base64,' + readFileSync(f).toString('base64');
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const lines = await page.evaluate(async ({ src, termSrc }) => {
    const load = (from) => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = from; });
    const img = await load(src);
    // The pictures of the parts of the light, when they have been drawn: the same size and framing as the whole.
    const terms = {};
    for (const t of Object.keys(termSrc)) {
      const ti = await load(termSrc[t]);
      const tc = document.createElement('canvas');
      tc.width = ti.width;
      tc.height = ti.height;
      const tg = tc.getContext('2d');
      tg.drawImage(ti, 0, 0);
      if (ti.width === img.width && ti.height === img.height) terms[t] = tg.getImageData(0, 0, ti.width, ti.height).data;
    }
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const W = c.width;
    const H = c.height;
    const px = g.getImageData(0, 0, W, H).data;
    // The boxes below are places on a compare picture 1600 wide.
    const k1600 = W / 1600;
    const at = (x, y) => { const o = (y * W + x) * 4; return [px[o], px[o + 1], px[o + 2]]; };
    const median = (list) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
    const percentile = (sorted, p) => {
      const i = (p / 100) * (sorted.length - 1);
      const lo = Math.floor(i);
      const hi = Math.min(sorted.length - 1, lo + 1);
      return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
    };
    const out = [];
    const Y0 = Math.round(30 * k1600); // under the label strip

    function crownOf(name, x0, x1) {
      // The paper beside the tree: how far its green stands from its blue.
      const paper = [];
      for (let y = Math.round(H * 0.1); y < Math.round(H * 0.45); y += 2) for (let x = x0 + 6; x < x0 + 40; x += 2) { const p = at(x, y); paper.push(p[1] - p[2]); }
      const paperGreen = median(paper);
      const lit = (x, y) => { const p = at(x, y); return p[1] - p[2] > paperGreen + 5 && (p[0] + p[1] + p[2]) / 3 > 26; };
      const left = new Array(H).fill(1e9);
      const right = new Array(H).fill(-1);
      const count = new Array(H).fill(0);
      for (let y = Y0; y < H; y += 1) for (let x = x0; x < x1; x += 1) if (lit(x, y)) { count[y] += 1; if (x < left[y]) left[y] = x; if (x > right[y]) right[y] = x; }
      let top = -1;
      let bottom = -1;
      // The crown: from the first row with needles down to the last before a gap of 2 percent of the picture
      // (the bare trunk over the stand).
      // A stray speck on the paper is not the tip: the tip is where needles go on for the rows under it.
      const goesOn = (y) => { let n = 0; for (let j = y; j < Math.min(H, y + 8); j += 1) if (count[j] >= 3) n += 1; return n >= 6; };
      for (let y = Y0; y < H; y += 1) {
        if (top < 0) { if (count[y] >= 3 && goesOn(y)) { top = y; bottom = y; } continue; }
        // Nor is a stray row of bark on the bare trunk the foot going on: past a few empty rows the needles must go on.
        if (count[y] >= 3 && (y - bottom <= 6 || goesOn(y))) bottom = y; else if (y - bottom > H * 0.02) break;
      }
      const h = bottom - top;
      const cover = (y, l, r) => { let n = 0; for (let x = l; x <= r; x += 1) if (lit(x, y)) n += 1; return n / Math.max(1, r - l + 1); };
      const ya = Math.round(bottom - 0.9 * h);
      const yb = Math.round(bottom - 0.3 * h);
      const k = Math.max(1, Math.round(0.02 * h));
      const m = Math.max(2, Math.round(0.05 * h));
      const rowCover = new Array(H).fill(0);
      const rowWidth = new Array(H).fill(0);
      for (let y = Math.max(Y0, ya - m); y <= Math.min(H - 1, yb + m); y += 1) {
        let l = 1e9;
        let r = -1;
        for (let j = Math.max(Y0, y - k); j <= Math.min(H - 1, y + k); j += 1) { if (left[j] < l) l = left[j]; if (right[j] > r) r = right[j]; }
        if (r > l) rowCover[y] = cover(y, l, r);
        rowWidth[y] = right[y] > left[y] ? right[y] - left[y] + 1 : 0;
      }
      const bands = (flags) => flags.reduce((n, f, i) => n + (f && (i === 0 || !flags[i - 1]) ? 1 : 0), 0);
      const dark = [];
      const notch = [];
      const darkAt = new Set();
      const notchAt = new Set();
      let dip = 0;
      let step = 0;
      for (let y = ya; y <= yb; y += 1) {
        const share = ((bottom - y) / h).toFixed(2);
        const aroundCover = median(rowCover.slice(y - m, y + m + 1));
        const aroundWidth = median(rowWidth.slice(y - m, y + m + 1));
        dark.push(rowCover[y] < 0.5 * aroundCover);
        notch.push(rowWidth[y] < 0.8 * aroundWidth);
        if (dark[dark.length - 1]) darkAt.add(share);
        if (notch[notch.length - 1]) notchAt.add(share);
        dip += Math.max(0, (aroundCover - rowCover[y]) / Math.max(aroundCover, 1e-6));
        step += Math.max(0, (aroundWidth - rowWidth[y]) / Math.max(aroundWidth, 1e-6));
      }
      const n = dark.length;
      const share = (flags) => ((100 * flags.filter(Boolean).length) / n).toFixed(1);
      out.push(`plates ${name}  dark bands ${bands(dark)}, dark rows ${share(dark)} percent of ${n} rows, ripple ${(dip / n).toFixed(3)}${darkAt.size ? `, dark at ${[...darkAt].sort().join(' ')} of the height` : ''}`);
      out.push(`steps  ${name}  notches ${bands(notch)}, notch rows ${share(notch)} percent, outline ripple ${(step / n).toFixed(3)}${notchAt.size ? `, notches at ${[...notchAt].sort().join(' ')} of the height` : ''}`);
      const parts = [];
      for (const s of [0.3, 0.5, 0.7]) {
        const yc = bottom - s * h;
        const widths = [];
        const covers = [];
        for (let y = Math.round(yc - 0.02 * h); y <= Math.round(yc + 0.02 * h); y += 1) {
          if (right[y] - left[y] < 1) continue;
          widths.push((right[y] - left[y] + 1) / h);
          covers.push(cover(y, left[y], right[y]));
        }
        const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
        parts.push(`at ${s * 100} percent: width ${mean(widths).toFixed(2)}, cover ${mean(covers).toFixed(2)}`);
      }
      out.push(`crown  ${name}  height ${h} px (top ${top}, bottom ${bottom}); ${parts.join('; ')}`);
    }

    function toneOf(name, box) {
      const [x0, y0, x1, y1] = box.map((v) => Math.round(v * k1600));
      const v = [];
      for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) { const p = at(x, y); v.push(0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]); }
      v.sort((a, b) => a - b);
      out.push(`tone   ${name}  ${[5, 25, 50, 75, 95].map((p) => percentile(v, p).toFixed(1)).join(' / ')} at 5 25 50 75 95 percent; 99 percent ${percentile(v, 99).toFixed(1)}  (box ${box.join(' ')})`);
    }

    // The same five places of brightness, over the places of crown in the box alone (lit, and greener than the paper
    // beside the tree, the rule the colour line has), with the share of the box that is crown. The tone line above
    // counts the paper in its box too; this one does not.
    function crownToneOf(name, half, box) {
      const [x0, y0, x1, y1] = box.map((v) => Math.round(v * k1600));
      const paper = [];
      for (let y = Math.round(H * 0.1); y < Math.round(H * 0.45); y += 2) for (let x = half + 6; x < half + 40; x += 2) { const p = at(x, y); paper.push(p[1] - p[2]); }
      const paperGreen = median(paper);
      const v = [];
      for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) { const p = at(x, y); if (p[1] - p[2] > paperGreen + 5 && (p[0] + p[1] + p[2]) / 3 > 26) v.push(0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]); }
      v.sort((a, b) => a - b);
      const share = v.length / Math.max(1, (x1 - x0) * (y1 - y0));
      out.push(`crown tone ${name}  ${[5, 25, 50, 75, 95].map((q) => percentile(v, q).toFixed(1)).join(' / ')} at 5 25 50 75 95 percent; 99 percent ${percentile(v, 99).toFixed(1)}; crown is ${(share * 100).toFixed(0)} percent of the box  (box ${box.join(' ')})`);
    }

    function tiersOf(name, box) {
      const [x0, y0, x1, y1] = box.map((v) => Math.round(v * k1600));
      const rows = [];
      for (let y = y0; y < y1; y += 1) { let sum = 0; for (let x = x0; x < x1; x += 1) { const p = at(x, y); sum += 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]; } rows.push(sum / (x1 - x0)); }
      // The slow trend: the mean of the rows within 7.5 percent of the box's height either way.
      const w = Math.floor((0.15 * rows.length) / 2);
      let square = 0;
      let all = 0;
      for (let i = 0; i < rows.length; i += 1) {
        let trend = 0;
        let n = 0;
        for (let j = Math.max(0, i - w); j <= Math.min(rows.length - 1, i + w); j += 1) { trend += rows[j]; n += 1; }
        square += (rows[i] - trend / n) * (rows[i] - trend / n);
        all += rows[i];
      }
      out.push(`tiers  ${name}  ${(Math.sqrt(square / rows.length) / (all / rows.length)).toFixed(3)} (row ripple of brightness in the centre band, the slow trend taken out; box ${box.join(' ')})`);
    }

    function colourOf(name, half, box, crown) {
      const [x0, y0, x1, y1] = box.map((v) => Math.round(v * k1600));
      // Only places of the crown count, by the rule the plates line has: lit, and greener than the paper beside the tree.
      const paper = [];
      for (let y = Math.round(H * 0.1); y < Math.round(H * 0.45); y += 2) for (let x = half + 6; x < half + 40; x += 2) { const p = at(x, y); paper.push(p[1] - p[2]); }
      const paperGreen = median(paper);
      const list = [];
      for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) { const p = at(x, y); if (p[1] - p[2] > paperGreen + 5 && (p[0] + p[1] + p[2]) / 3 > 26) list.push([0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2], p[0], p[1], p[2], x, y]); }
      list.sort((a, b) => a[0] - b[0]);
      const meanOf = (from, to) => {
        const sum = [0, 0, 0];
        const a = Math.floor(list.length * from);
        const b = Math.max(a + 1, Math.floor(list.length * to));
        for (let i = a; i < b; i += 1) { sum[0] += list[i][1]; sum[1] += list[i][2]; sum[2] += list[i][3]; }
        return sum.map((v) => v / (b - a));
      };
      const say = (c) => `${c.map((v) => Math.round(v)).join(' ')}, red over green ${(c[0] / c[1]).toFixed(2)}, blue over green ${(c[2] / c[1]).toFixed(2)}`;
      // Emerald: a place whose green is over 50 and at least 1.6 times its red and 1.6 times its blue, as a share of the crown's box.
      const [cx0, cy0, cx1, cy1] = crown.map((v) => Math.round(v * k1600));
      let emerald = 0;
      for (let y = cy0; y < cy1; y += 1) for (let x = cx0; x < cx1; x += 1) { const p = at(x, y); if (p[1] > 50 && p[1] >= 1.6 * p[0] && p[1] >= 1.6 * p[2]) emerald += 1; }
      out.push(`colour ${name}  lamp side, crown only: brightness ${list[Math.floor(list.length * 0.5)][0].toFixed(1)} at the middle, ${list[Math.floor(list.length * 0.95)][0].toFixed(1)} at 95 percent; middle tenth ${say(meanOf(0.45, 0.55))}; brightest twentieth ${say(meanOf(0.95, 1))}; emerald ${((100 * emerald) / ((cx1 - cx0) * (cy1 - cy0))).toFixed(2)} percent of the crown's box`);
      // The lean: a place counts as crown by the paper beside the tree, so the crown's reading leans on the paper's
      // tone. The middle is read again with the paper taken 3 lower and 3 higher, to show by how much.
      const midWith = (shift) => {
        const v = [];
        for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) { const p = at(x, y); if (p[1] - p[2] > paperGreen + 5 + shift && (p[0] + p[1] + p[2]) / 3 > 26) v.push(0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]); }
        v.sort((i, j) => i - j);
        return v.length ? v[Math.floor(v.length * 0.5)].toFixed(1) : 'none';
      };
      out.push(`lean   ${name}  the paper beside the tree reads green less blue ${paperGreen.toFixed(0)}; the lamp side's middle is ${midWith(0)} by it, ${midWith(-3)} with the paper read 3 lower, ${midWith(3)} with it 3 higher`);
      // The split: the brightest twentieth as the body's colour (the middle tenth's, times a number) plus a neutral
      // light, in linear light (the picture's values taken back through the sRGB curve; the tone curve is not undone).
      // The best fit over red, green and blue; body is given as its green.
      const lin = (v) => { const u = v / 255; return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
      const mid = meanOf(0.45, 0.55).map(lin);
      const top = meanOf(0.95, 1).map(lin);
      const mm = mid[0] * mid[0] + mid[1] * mid[1] + mid[2] * mid[2];
      const m1 = mid[0] + mid[1] + mid[2];
      const mt = mid[0] * top[0] + mid[1] * top[1] + mid[2] * top[2];
      const t1 = top[0] + top[1] + top[2];
      const a = (3 * mt - m1 * t1) / (3 * mm - m1 * m1);
      const neutral = (t1 - a * m1) / 3;
      out.push(`split  ${name}  lamp side, linear light: brightest twentieth = body ${(a * mid[1]).toFixed(3)} (green) + neutral ${neutral.toFixed(3)}; green at the middle ${mid[1].toFixed(3)}`);
      // The terms: each part of the needles' light drawn by itself (npm run look:views -- --only terms, then look:compare),
      // read at the same places as the whole picture's brightest twentieth and middle tenth, green in linear light.
      if (name.trim() === 'ours' && Object.keys(terms).length) {
        const greenOf = (data, from, to) => {
          const i0 = Math.floor(list.length * from);
          const i1 = Math.max(i0 + 1, Math.floor(list.length * to));
          let sum = 0;
          for (let i = i0; i < i1; i += 1) sum += lin(data[(list[i][5] * W + list[i][4]) * 4 + 1]);
          return sum / (i1 - i0);
        };
        const parts = Object.keys(terms).map((t) => ({ t, top: greenOf(terms[t], 0.95, 1), mid: greenOf(terms[t], 0.45, 0.55) }));
        const whole = { top: greenOf(px, 0.95, 1), mid: greenOf(px, 0.45, 0.55) };
        out.push(`terms  ${name}  lamp side, green in linear light, brightest twentieth: ${parts.map((q) => `${q.t} ${q.top.toFixed(3)}`).join(', ')}; their sum ${parts.reduce((v, q) => v + q.top, 0).toFixed(3)}, the whole ${whole.top.toFixed(3)}`);
        out.push(`terms  ${name}  lamp side, green in linear light, middle tenth: ${parts.map((q) => `${q.t} ${q.mid.toFixed(3)}`).join(', ')}; their sum ${parts.reduce((v, q) => v + q.mid, 0).toFixed(3)}, the whole ${whole.mid.toFixed(3)}`);
        // The colour of each part at the places of the middle tenth: its red, green and blue in linear light.
        const threeOf = (data) => {
          const i0 = Math.floor(list.length * 0.45);
          const i1 = Math.max(i0 + 1, Math.floor(list.length * 0.55));
          const sum = [0, 0, 0];
          for (let i = i0; i < i1; i += 1) for (let c = 0; c < 3; c += 1) sum[c] += lin(data[(list[i][5] * W + list[i][4]) * 4 + c]);
          return sum.map((v) => v / (i1 - i0));
        };
        const tell = (c) => `${c.map((v) => v.toFixed(3)).join(' ')} (red over green ${(c[0] / c[1]).toFixed(2)}, blue over green ${(c[2] / c[1]).toFixed(2)})`;
        out.push(`terms  ${name}  lamp side, middle tenth, red green blue in linear light: ${Object.keys(terms).map((t) => `${t} ${tell(threeOf(terms[t]))}`).join('; ')}; the whole ${tell(threeOf(px))}`);
      }
    }

    // The bare paper beside the tree: the mean brightness of six boxes that hold no crown, stand or cast shadow in
    // either picture (the lit floor in front of the stand, the floor at the left edge, the wall high and in the
    // middle at both edges), and how many places of the whole half stand above 250 on any channel.
    function paperOf(name, left) {
      const boxes = [['floor front', 246, 1040, 554, 1080], ['floor left', 25, 960, 148, 1070], ['wall upper left', 25, 74, 148, 246], ['wall middle left', 25, 430, 148, 600], ['wall upper right', 652, 74, 775, 246], ['wall middle right', 652, 430, 775, 600]];
      const say = boxes.map(([label, bx0, by0, bx1, by1]) => {
        const [x0, y0, x1, y1] = [bx0 + left, by0, bx1 + left, by1].map((v) => Math.round(v * k1600));
        let sum = 0;
        let n = 0;
        for (let y = y0; y < Math.min(y1, H); y += 1) for (let x = x0; x < x1; x += 1) { const p = at(x, y); sum += 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]; n += 1; }
        return `${label} ${(sum / Math.max(1, n)).toFixed(1)}`;
      });
      let over = 0;
      const [hx0, hx1] = [left + 4, left + 796].map((v) => Math.round(v * k1600));
      for (let y = Math.round(30 * k1600); y < H; y += 1) for (let x = hx0; x < hx1; x += 1) { const p = at(x, y); if (Math.max(p[0], p[1], p[2]) > 250) over += 1; }
      out.push(`paper  ${name}  ${say.join('; ')}; places above 250: ${over}`);
    }

    function palestOf(name, box) {
      const [x0, y0, x1, y1] = box.map((v) => Math.round(v * k1600));
      const green = [];
      for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) { const p = at(x, y); if (p[1] > p[2]) green.push(p); }
      const values = green.map((p) => Math.max(p[0], p[1], p[2])).sort((a, b) => a - b);
      const from = percentile(values, 99);
      const sum = [0, 0, 0, 0];
      for (const p of green) if (Math.max(p[0], p[1], p[2]) >= from) { sum[0] += p[0]; sum[1] += p[1]; sum[2] += p[2]; sum[3] += 1; }
      out.push(`palest ${name}  ${[0, 1, 2].map((i) => Math.round(sum[i] / Math.max(1, sum[3]))).join(' ')} (the palest 1 percent of the crown's box, from value ${Math.round(from)})`);
    }

    const half = Math.floor(W / 2);
    crownOf('T1  ', 0, half - 2);
    crownOf('ours', half + 2, W);
    tiersOf('T1  ', [330, 300, 480, 800]);
    tiersOf('ours', [1125, 300, 1275, 800]);
    toneOf('T1  ', [330, 300, 480, 800]);
    toneOf('ours', [1125, 300, 1275, 800]);
    // The lamp's side and the far side of each crown, one box each.
    toneOf('T1   lamp side', [230, 380, 330, 700]);
    toneOf('T1   far side ', [430, 380, 530, 700]);
    toneOf('ours lamp side', [1030, 380, 1130, 700]);
    toneOf('ours far side ', [1230, 380, 1330, 700]);
    crownToneOf('T1   lamp side', 0, [230, 380, 330, 700]);
    crownToneOf('T1   far side ', 0, [430, 380, 530, 700]);
    crownToneOf('ours lamp side', half + 2, [1030, 380, 1130, 700]);
    crownToneOf('ours far side ', half + 2, [1230, 380, 1330, 700]);
    colourOf('T1  ', 0, [230, 380, 330, 700], [221, 320, 591, 788]);
    colourOf('ours', half + 2, [1030, 380, 1130, 700], [1021, 320, 1391, 788]);
    palestOf('T1  ', [221, 320, 591, 788]);
    palestOf('ours', [1021, 320, 1391, 788]);
    paperOf('T1  ', 0);
    paperOf('ours', 800);
    return out;
  }, { src: 'data:image/jpeg;base64,' + readFileSync(file).toString('base64'), termSrc });
  console.log(`look:crown ${file.slice(root.length + 1)}`);
  for (const line of lines) console.log(line);
} finally {
  await browser.close();
}
