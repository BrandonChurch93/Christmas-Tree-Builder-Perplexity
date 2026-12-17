#!/usr/bin/env node
// The fir at a window, by count: no browser and no drawing. For a window and a view it says how many of the fir's
// shoots ask each make of needles by their size in the picture, how many the caps let have it, and how many screen
// dots the finest steps cover: a needle's breadth, one dot of the far shoot's picture, the lamp's glass, the cells of
// the stem's skin and of the limb's bark. The mantel's greens (the fir's own shoots) are counted the same way.
//
// node tools/look-makes.mjs                       3840x2160 at ratio 1, High: the first view, one between, the nearest
// node tools/look-makes.mjs --window 1440x900 --ratio 2   another window (in the page's own measure) and pixel ratio
// node tools/look-makes.mjs --level medium        the quality level (high | medium | low): its detail and its ratio's cap
// node tools/look-makes.mjs --view first          one view alone (first | between | nearest; between is half way in),
//                                                 or views by how far in they are, from 0 to 1: --view 0,0.33,0.67,1
// node tools/look-makes.mjs --words bold          look words switched on beside the kept list (a minus before one: off)
// node tools/look-makes.mjs --feet 7.5            the tree's height in feet (7.5)
// node tools/look-makes.mjs --no-topper           the tree with no topper: the tuft's shoots are not drawn
// node tools/look-makes.mjs --topper 'Gold Star,Medium' --base 'Linen Skirt,4'
//                                                 the tree's dressing, which the page frames the tree by (these two
//                                                 are the classic design's and stand where none is named); --base none
// node tools/look-makes.mjs --page 693454         the page's triangles at the view with every needled shoot counted a
//                                                 far card (the frame before's count, read from a drawn frame): the
//                                                 word needlesfar is told it, and its cap and the page it makes are
//                                                 said. Without it the word's cap is its largest (no count is kept).
// node tools/look-makes.mjs --moving              a frame of one sample, the fir as it rides in a move (the words
//                                                 needlesfar and needlespair draw their needles at rest alone:
//                                                 decision (769), point 3). Without it the count is a frame at rest.
// node tools/look-makes.mjs --json                the numbers as one JSON list
//
// The count is the page's own rule: sortTwigs of src/world/tree/fraser.ts with the page's own lens for the window
// (ownCamera of src/scenes/blockout.ts, by the same functions in the same order: firstFrame with the reach of the
// tree's dressing, photoWholeOf; viewFrom with the dressed top, lookTopOf; stepInsideLeftWall of the living room),
// the picture's rows the window's height times the ratio (no more than the
// level's cap), the three real parts and the kept list of look words on, the level's detail from config/showcase.json.
// The shoots are the fir's own as buildFraserTwigs lists them: the grown ones, the added ones, a topper's tuft. The
// ask is the same rule with the caps out of reach. The triangles are the fir's shoots alone, by the models' own
// counts (a shoot at each make, averaged over the variants): not the limbs, the lamps or the room.
//
// A FAULT MENDED (decision (654), point 4): the lens was viewCamera's with the window alone, which frames a tree
// with the tallest topper's room over it. The page frames the tree it holds: the classic design's Gold Star and
// Linen Skirt with 4 gifts put its lens 22 mm nearer the trunk at 1,800 rows (4.654 m against 4.676 m, 0.07 of the
// way in), and a needle there read 1.401 screen dots on the page where this tool read 1.394 against a gate of 1.4.
// NOT READ HERE: the area a panel of the live page leaves free (the page's `free`), which moves the frame again; a
// capture page has none. The study's gate (thinStudyOf) no longer asks the lens: it goes by the rows alone.
//
// The rule the steps are read by (decision (626), named before the sum): a step HOLDS at 2 screen dots or under, or
// where a finer make or a curve worked out for each dot stands under it; over 2 dots with nothing under it RUNS OUT.
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, withModules } from './lib/load-ts.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? fallback : process.argv[i + 1];
};
const [width, height] = String(arg('window', '3840x2160')).split('x').map(Number);
const ratioAsked = Number(arg('ratio', 1));
const level = String(arg('level', 'high'));
const views = arg('view', null) ? String(arg('view')).split(',') : ['first', 'between', 'nearest'];
const CLOSER = { first: 0, between: 0.5, nearest: 1 };
const closerOf = (v) => (v in CLOSER ? CLOSER[v] : Number(v));
const feet = Number(arg('feet', 7.5));
const extra = String(arg('words', '')).split(',').filter((w) => w.length > 0);
const topper = !process.argv.includes('--no-topper');
const [topperName, topperSize] = String(arg('topper', 'Gold Star,Medium')).split(',');
const baseAsked = String(arg('base', 'Linen Skirt,4'));
const [baseName, baseGifts] = baseAsked.split(',');
const asJson = process.argv.includes('--json');
const farFrame = process.argv.includes('--moving') ? 'move' : 'rest';
const pageAsked = arg('page', null) === null ? null : Number(arg('page'));
const config = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
if (!(width > 0 && height > 0 && ratioAsked > 0) || views.some((v) => !(closerOf(v) >= 0 && closerOf(v) <= 1)) || !['high', 'medium', 'low'].includes(level)) {
  console.error('look-makes: --window WIDTHxHEIGHT, --ratio R, --level high|medium|low, --view first|between|nearest or shares from 0 to 1');
  process.exit(2);
}
if (pageAsked !== null && !(pageAsked >= 0)) {
  console.error('look-makes: --page N, the triangles of the page with every needled shoot counted a far card');
  process.exit(2);
}
const seed = config.seed;
const ratio = Math.min(ratioAsked, config.levels[level].pixelRatioMax);
const rows = Math.round(height * ratio);
const detail = Math.min(1, config.levels[level].maxTriangles / config.levels.high.maxTriangles);

const span = (list, of) => {
  if (list.length === 0) return null;
  const v = list.map(of).sort((a, b) => a - b);
  return [v[0], v[Math.floor(v.length / 2)], v[v.length - 1]].map((x) => +x.toFixed(2));
};
const words = (s) => (s ? `${s[0]} to ${s[2]} (middle ${s[1]})` : 'none');

const MAKES = ['full', 'mid', 'thin', 'card'];
// The bytes of a picture of four bytes a place with every smaller size under it, down to one place.
const pictureBytes = (w, h) => {
  let sum = 0;
  for (;;) {
    sum += w * h * 4;
    if (w === 1 && h === 1) return sum;
    w = Math.max(1, w >> 1);
    h = Math.max(1, h >> 1);
  }
};
const report = await withModules(async (load) => {
  const B = await load('/src/scenes/blockout.ts');
  const T = await load('/src/scenes/trees.ts');
  const Z = await load('/src/world/tree/fraser.ts');
  const G = await load('/src/world/tree/grow.ts');
  const L = await load('/src/core/lookSettings.ts');
  const P = await load('/src/world/rooms/plan.ts');
  const V = await load('/src/world/rooms/living.ts');
  const W = await load('/src/world/tree/twig.ts');
  const Wh = await load('/src/scenes/whole.ts');
  const Wa = await load('/src/scenes/walls.ts');
  const kept = ['fraser', 'room', 'lights', ...L.LOOK_WITH_ALL];
  const setWords = (on) => {
    for (const w of kept) L.setLook(w, true);
    for (const w of extra) L.setLook(w.replace(/^-/, ''), w.startsWith('-') ? !on : on);
  };
  setWords(false);
  const F = L.lookSettings.fraser;
  const M = L.lookSettings.lights.micro;
  const N = G.TWIG_FLOATS;
  const tree = T.treeOf('fraser', feet, seed);
  const forked = G.fraserForks();
  // The fir's shoots as buildFraserTwigs lists them: the grown ones, the added ones (the words twiglet and slim), a tuft's.
  const own = Z.drawnTwigs(tree, forked);
  const more = forked && (L.lookOn('twiglet') || L.lookOn('slim')) ? Z.addedShoots(tree) : new Float32Array(0);
  const tuft = forked && L.lookOn('tuft') && topper ? Z.tuftTwigs(tree).twigs : new Float32Array(0);
  const twigs = new Float32Array(own.length + more.length + tuft.length);
  twigs.set(own);
  twigs.set(more, own.length);
  twigs.set(tuft, own.length + more.length);
  const count = twigs.length / N;
  const added = more.length > 0 ? [own.length / N, (own.length + more.length) / N] : [1e9, 1e9];
  const addedDrawn = !(L.lookOn('slim') && !Z.slimAt(detail) && !L.lookOn('twiglet'));
  const depthOf = (x, y, z) => Math.hypot(x, z) / Math.max(0.08, G.reachAt(tree, y));
  // A shoot's triangles at each make: the means over the fir's own shoots, each by the model it takes (the fault
  // told with decision (644) is mended: the spray models' means stood here, and a fir of single shoots has fewer).
  // `body` is what the study's body adds to a thin shoot where the study stands (thinStudy.body), with its words on.
  const perOf = () => {
    const built = Z.buildFraserTwigs(tree, seed);
    const per = { full: +built.perShoot[0].toFixed(1), mid: +built.perShoot[1].toFixed(1), thin: +built.perShootThin.toFixed(1), card: +built.perShoot[2].toFixed(1), body: +built.perShootBody.toFixed(1) };
    built.dispose();
    return per;
  };
  setWords(true);
  const per = perOf();
  setWords(false);
  // The same means with the asked words off, for the count without them: a word that changes a shoot's model
  // changes its triangles, so the count without is not told by the means with (the fault told with decision (782)).
  const perOff = extra.length > 0 ? perOf() : per;
  // What the word needlesfar is told of the page (--page): the drawer's own sum, a needled shoot's triangles more
  // than a far card's, and no cap standing from a frame before.
  const farCount = pageAsked === null ? undefined : { page: pageAsked, extra: per.thin + per.body - per.card, standing: null };
  // The mantel's greens, in the tree's own frame, as the living room lays them. At Low every one is a far card.
  const plan = P.roomPlan('living');
  const beam = plan.boxes.find((b) => b.name === 'mantel');
  const greens = V.layGreens(plan, beam.at.map((v, i) => v - beam.size[i] / 2), beam.at.map((v, i) => v + beam.size[i] / 2));
  const greenCount = greens.length / N;
  // The stem's skin where the word `needle` is off: 120 cells along a shoot and 9 round it (fraser.ts, the bark's
  // lines); the limb's bark: its finest pattern has 420 cells a metre (limbs.ts).
  const skinRound = (2 * Math.PI * F.stemRadius[0]) / 9;
  const barkCell = 1 / 420;
  const makeOf = (l) => (l === Z.LEVEL_FULL ? 'full' : l === Z.LEVEL_MID ? 'mid' : l === Z.LEVEL_THIN ? 'thin' : l === Z.LEVEL_CARD ? 'card' : null);
  const out = [];
  for (const name of views) {
    // The page's own lens (ownCamera of blockout.ts): the frame of the dressed tree, the view, the step inside the wall.
    const dressTop = topper ? { topper: topperName, topperSize } : null;
    const dressBase = baseAsked === 'none' ? null : { base: baseName, gifts: Number(baseGifts) };
    const whole = Wh.photoWholeOf(tree, dressTop, dressBase, seed);
    const c = Wa.stepInsideLeftWall(P.roomPlan('living'), B.viewFrom(B.firstFrame(tree.height, { width, height }, null, whole, null), tree.height, { tilt: 0, closer: closerOf(name) }, Wh.lookTopOf(tree, dressTop)), width / height);
    const cam = new THREE.PerspectiveCamera(c.fov, width / height, 0.05, 100);
    cam.position.set(...c.position);
    cam.lookAt(...c.target);
    cam.updateMatrixWorld(true);
    const shift = c.shift ?? [0, 0];
    cam.setViewOffset(width, height, -shift[0] * width, -shift[1] * height, width, height);
    cam.updateProjectionMatrix();
    const clip = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements;
    const px = (rows * cam.projectionMatrix.elements[5]) / 2;
    const levelsOf = (list, n, view, addedOf, drawn, capped, fir) => {
      const got = new Uint8Array(n);
      const held = [F.fullMost, F.midMost, F.thinMost, F.twiglet.caps];
      if (!capped) {
        F.fullMost = 1e9;
        F.midMost = 1e9;
        F.thinMost = 1e9;
        F.twiglet.caps = [1e9, 1e9, 1e9];
      }
      try {
        Z.sortTwigs(list, n, c.position, px, got, capped ? detail : 1, view, addedOf, drawn, Z.thinFromPx(fir), Z.thinStudyOf(fir, detail, rows, farCount, farFrame));
      } finally {
        [F.fullMost, F.midMost, F.thinMost, F.twiglet.caps] = held;
      }
      return got;
    };
    const read = (list, n, got, ask) => {
      const by = { full: [], mid: [], thin: [], card: [] };
      const asked = { full: 0, mid: 0, thin: 0, card: 0 };
      let under = 0;
      for (let i = 0; i < n; i += 1) {
        const make = makeOf(got[i]);
        if (!make) continue;
        const o = i * N;
        const half = list[o + 6] / 2;
        const d = Math.max(0.02, Math.hypot(list[o] + list[o + 3] * half - c.position[0], list[o + 1] + list[o + 4] * half - c.position[1], list[o + 2] + list[o + 5] * half - c.position[2]));
        by[make].push({ d, long: half * 2, hidden: makeOf(ask[i]) === 'card' });
        const a = makeOf(ask[i]);
        if (a) asked[a] += 1;
        if (got[i] !== ask[i]) under += 1;
      }
      return { by, asked, under };
    };
    const dots = (metres) => (t) => (metres * px) / t.d;
    const makes = (s, across, each, along = F.card.picture.along) => {
      const drawn = { full: s.by.full.length, mid: s.by.mid.length, thin: s.by.thin.length, card: s.by.card.length };
      return {
        asked: s.asked,
        drawn,
        underTheirAsk: s.under,
        triangles: each ? Math.round(MAKES.reduce((sum, m) => sum + drawn[m] * each[m], 0)) : undefined,
        needleDots: { full: span(s.by.full, dots(F.needleWidth)), mid: span(s.by.mid, dots(F.needleWidth)), thin: span(s.by.thin, dots(F.needleWidth)), card: span(s.by.card, dots(F.needleWidth)) },
        cardDotAcross: span(s.by.card, dots((2 * F.card.half) / across)),
        cardDotAlong: span(s.by.card, (t) => ((t.long / along) * px) / t.d),
        // The far cards whose dot across covers more than one screen dot, and more than two.
        cardsOverOneDot: s.by.card.filter((t) => ((2 * F.card.half) / across) * px / t.d > 1).length,
        cardsOverTwoDots: s.by.card.filter((t) => ((2 * F.card.half) / across) * px / t.d > 2).length,
        cardsOverFourDots: s.by.card.filter((t) => ((2 * F.card.half) / across) * px / t.d > 4).length,
        cardsAlongOverTwoDots: s.by.card.filter((t) => ((t.long / along) * px) / t.d > 2).length,
        cardsAlongOverFourDots: s.by.card.filter((t) => ((t.long / along) * px) / t.d > 4).length,
        // Of those, the ones the rule itself makes cards: behind more crown than the settings' hiddenPast, or too small.
        cardsOverTwoDotsByRule: s.by.card.filter((t) => t.hidden && ((2 * F.card.half) / across) * px / t.d > 2).length,
        cardsOverOneDotByRule: s.by.card.filter((t) => t.hidden && ((2 * F.card.half) / across) * px / t.d > 1).length,
        metres: span([...s.by.full, ...s.by.mid, ...s.by.thin, ...s.by.card], (t) => t.d),
      };
    };
    const sitting = (on) => {
      setWords(on);
      const firGot = levelsOf(twigs, count, { clip, depthOf }, added, addedDrawn, true, true);
      const firAsk = levelsOf(twigs, count, { clip, depthOf }, added, addedDrawn, false, true);
      const greenGot = levelsOf(greens, greenCount, { clip }, [1e9, 1e9], true, true, false);
      const greenAsk = levelsOf(greens, greenCount, { clip }, [1e9, 1e9], true, false, false);
      if (level === 'low') for (let i = 0; i < greenCount; i += 1) if (greenGot[i] !== Z.LEVEL_NONE) greenGot[i] = Z.LEVEL_CARD;
      // The look word finecard: the fir's combed picture has so many larger sizes above its own.
      const up = W.cardFinerSizes();
      // Whether the study of real needles stands at this view, so a thin shoot carries the study's body.
      const told = Z.thinStudyOf(true, detail, rows, farCount, farFrame);
      const study = told !== null;
      const most = told ? told.most : null;
      setWords(false);
      return { up, study, most, firGot, greenGot, fir: read(twigs, count, firGot, firAsk), green: read(greens, greenCount, greenGot, greenAsk) };
    };
    const off = sitting(false);
    const now = extra.length > 0 ? sitting(true) : off;
    // With words asked: the shoots whose make is another with the words than without, by what they were and are.
    const moved = (a, b, n) => {
      const list = {};
      let all = 0;
      for (let i = 0; i < n; i += 1) {
        if (a[i] === b[i]) continue;
        all += 1;
        const key = `${makeOf(a[i]) ?? 'none'} to ${makeOf(b[i]) ?? 'none'}`;
        list[key] = (list[key] ?? 0) + 1;
      }
      return { shoots: all, ...list };
    };
    const firBase = L.lookOn('comb') ? F.comb.across : F.card.picture.across;
    const firAcross = firBase << now.up;
    const all = MAKES.flatMap((m) => now.fir.by[m]);
    const real = [...now.fir.by.full, ...now.fir.by.mid, ...now.fir.by.thin];
    out.push({
      window: [width, height],
      ratio,
      rows,
      level,
      detail: +detail.toFixed(4),
      words: extra,
      view: name,
      lens: { at: c.position.map((v) => +v.toFixed(3)), metres: +Math.hypot(c.position[0] - c.target[0], c.position[1] - c.target[1], c.position[2] - c.target[2]).toFixed(2), fov: +c.fov.toFixed(3), dotsAMetreAtOneMetre: +px.toFixed(1), fromTrunk: +Math.sqrt(c.position[0] * c.position[0] + c.position[2] * c.position[2]).toFixed(3), dressing: { topper: dressTop, base: dressBase } },
      // Inside these distances from the lens one dot of the fir's far shoot covers more than one screen dot, and more than two.
      cardDotOver: { one: +(((2 * F.card.half) / firAcross) * px).toFixed(2), two: +((((2 * F.card.half) / firAcross) * px) / 2).toFixed(2) },
      perShoot: per,
      // The places across one view of the fir's far shoot's largest picture, and the bytes its two pictures hold with all their sizes.
      cardPlacesAcross: firAcross,
      cardPictureBytes: pictureBytes(F.card.picture.along << now.up, firAcross * 2) * 2,
      budget: config.levels[level].maxTriangles,
      // The fir's far shoot is combed where the word comb is on; the greens keep the kept picture (decision (293)).
      fir: { shoots: count, ...makes(now.fir, firAcross, now.study ? { ...per, thin: per.thin + per.body } : per, F.card.picture.along << now.up) },
      study: now.study,
      // With --page: the cap the count gives the study, and the page with the needled shoots as they are drawn.
      page: farCount && now.study ? { counted: farCount.page, extra: +farCount.extra.toFixed(1), most: now.most, triangles: Math.round(farCount.page + now.fir.by.thin.length * farCount.extra) } : undefined,
      greens: { shoots: greenCount, ...makes(now.green, F.card.picture.across, null) },
      without: extra.length > 0 ? { fir: makes(off.fir, firBase << off.up, off.study ? { ...perOff, thin: perOff.thin + perOff.body } : perOff, F.card.picture.along << off.up), greens: makes(off.green, F.card.picture.across, null), firMoved: moved(off.firGot, now.firGot, count), greensMoved: moved(off.greenGot, now.greenGot, greenCount) } : undefined,
      steps: {
        needle: span(all, dots(F.needleWidth)),
        thinNeedleAsDrawn: span(now.fir.by.thin, dots(F.needleWidth * F.thin.widen)),
        glass: span(all, dots(2 * M.glass.radius)),
        glassItselfFromDots: M.near.whole,
        socketSide: span(all, dots(2 * M.socket.radius * Math.sin(Math.PI / M.socket.sides))),
        stemSkinRound: span(real, dots(skinRound)),
        stemSkinAlong: span(real, (t) => ((t.long / 120) * px) / t.d),
        limbBark: span(all, dots(barkCell)),
      },
    });
  }
  return out;
});

if (asJson) console.log(JSON.stringify(report, null, 1));
else {
  const counts = (o) => `full ${o.full}, lighter ${o.mid}, thin ${o.thin}, card ${o.card}`;
  for (const r of report) {
    const line = (who, s, was) => {
      console.log(`  ${who}: ${s.shoots} shoots, ${s.metres ? `in the picture ${s.metres[0]} to ${s.metres[2]} m from the lens` : 'none in the picture'}`);
      console.log(`    asked  ${counts(s.asked)}`);
      console.log(`    drawn  ${counts(s.drawn)}; under their ask ${s.underTheirAsk}${s.triangles === undefined ? '' : `; triangles ${s.triangles} of the level's ${r.budget}`}`);
      if (was) console.log(`    without the words: drawn ${counts(was.drawn)}${was.triangles === undefined ? '' : `; triangles ${was.triangles}`}`);
      console.log(`    a needle, dots: full ${words(s.needleDots.full)}; lighter ${words(s.needleDots.mid)}; thin ${words(s.needleDots.thin)}; card ${words(s.needleDots.card)}`);
      console.log(`    a dot of the far shoot's picture: across ${words(s.cardDotAcross)}; along ${words(s.cardDotAlong)}; cards whose dot passes 1 screen dot ${s.cardsOverOneDot}, 2 dots ${s.cardsOverTwoDots}`);
    };
    console.log(`${r.window[0]}x${r.window[1]} at ratio ${r.ratio} (${r.rows} rows), ${r.level}, the ${r.view} view${r.words.length ? `, with ${r.words.join(',')}` : ''}: the lens ${r.lens.metres} m from the point it looks at, at ${r.lens.at.join(', ')}, ${r.lens.dotsAMetreAtOneMetre} dots a metre at one metre; a far shoot's dot passes 1 screen dot inside ${r.cardDotOver.one} m and 2 inside ${r.cardDotOver.two} m`);
    line('the fir', r.fir, r.without?.fir);
    if (r.page) console.log(`    the page: counted ${r.page.counted} with needled shoots as cards; the cap ${r.page.most} of the tree's own and as many added; the page ${r.page.triangles} of the level's ${r.budget}`);
    line('the mantel greens', r.greens, r.without?.greens);
    if (r.without) {
      const told = (m) => (m.shoots === 0 ? 'none' : `${m.shoots} (${Object.entries(m).filter(([k]) => k !== 'shoots').map(([k, n]) => `${k} ${n}`).join('; ')})`);
      console.log(`  shoots whose make the words change: the fir ${told(r.without.firMoved)}; the greens ${told(r.without.greensMoved)}`);
    }
    const s = r.steps;
    console.log(`  steps, dots: a needle ${words(s.needle)}; a thin needle as drawn ${words(s.thinNeedleAsDrawn)}`);
    console.log(`    the glass ${words(s.glass)} (the glass itself from ${s.glassItselfFromDots}); one side of the socket ${words(s.socketSide)}`);
    console.log(`    the stem's skin: round ${words(s.stemSkinRound)}, along ${words(s.stemSkinAlong)}; the limb's bark ${words(s.limbBark)}`);
  }
}
