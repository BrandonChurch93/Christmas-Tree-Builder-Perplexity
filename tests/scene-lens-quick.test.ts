// Row 171: the landing of a tap asks less and answers the same.
//   A3, the cheap bound (src/scenes/seenLens.ts): a piece whose middle stands farther from a line, across the way to
//       the lens, than its half length and its radius is not put to the dear test.
//   B, the rooms once an ask (src/scenes/placing.ts): the room of each hung ball is read once for an ask, not at
//       every place the ask tries.
// Held here: every count against the slow way that reads every piece; every answer of landingOf against the rule
// said again the slow way, at every ask; and the answers as one number, held from the head before the row.
import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import * as exact from '../src/core/exact';
import { setLook } from '../src/core/lookSettings';
import { defaultOrnament, familyOf, type Design, type Ornament } from '../src/app/design';
import { fitKind } from '../src/app/release';
import { openingView } from '../src/app/view';
import { createBlockout } from '../src/scenes/blockout';
import { landingOf } from '../src/scenes/landing';
import { fitsAt, OWN_BALL } from '../src/scenes/placing';
import { LENS_LINES, lensClear, type Lens } from '../src/scenes/seenLens';
import { seenRule } from '../src/scenes/seenPlace';
import { takeTap } from '../src/scenes/seenTap';
import { firstView } from '../src/scenes/themes';
import { aroundFor, treeOf } from '../src/scenes/trees';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';
import { hangPoint, type GrownTree } from '../src/world/tree/grow';

const config = raw as unknown as Config;
const cat = config.catalogue;
/** The answers of landingOf at the asks of the first test, as one number, on lead/c76 8b3d214f (before the row). */
const ANSWERS_8B3D214F = '82547b1922922e0f';
const figures: string[] = [];

describe('row 171: the landing of a tap asks less and answers the same', () => {
  let design: Design;
  let kind: Omit<Ornament, 'at'>;
  let scene: ReturnType<typeof createBlockout>;
  let tree: GrownTree;

  beforeAll(() => {
    setOrnamentLook(true);
    setLook('fraser', true);
    design = firstView(cat, config.defaults, config.seed);
    kind = fitKind(defaultOrnament(cat), cat);
    scene = createBlockout(config, design);
    tree = treeOf(design.species, design.heightFt, config.seed);
  }, 120_000);

  afterAll(() => {
    scene?.dispose();
    setOrnamentLook(null);
    setLook('fraser', false);
    console.log(figures.map((l) => 'ROW171 ' + l).join('\n'));
  });

  /** The rule of a hang under a tap, said again the slow way: every piece read at every line, every room at every place, nothing kept. */
  const slowly = (at: number | null): number | null => {
    if (at === null || !Number.isInteger(at) || at < 0) return null;
    const ornaments = design.ornaments;
    if (ornaments.some((o) => o.at === at) || ornaments.length >= cat.ornamentMax) return null;
    const around = aroundFor(design, config.seed);
    const rule = seenRule(cat)!;
    const size = cat.ornamentSizes.indexOf(kind.size);
    const picked = Math.min(Math.max(0, Math.round(at)), tree.hangCount - 1);
    const tap = takeTap(tree, picked);
    if (!tap) throw new Error('no tap kept for the ask');
    const from = hangPoint(tree, picked);
    const family = familyOf(kind.design, cat);
    const shown: { i: number; by: number; d: number }[] = [];
    for (let i = 0; i < tree.hangCount; i += 1) {
      const p = hangPoint(tree, i);
      const d = exact.hypot(p.x - from.x, p.y - from.y, p.z - from.z);
      if (d > rule.withinM) continue;
      const by = tap.by(i, family, kind.size);
      if (by !== null) shown.push({ i, by, d });
    }
    shown.sort((a, b) => a.by - b.by || a.d - b.d || a.i - b.i);
    const hung: { x: number; y: number; r: number }[] = [];
    for (const o of ornaments) {
      const b = tap.ball(o.at, familyOf(o.design, cat), o.size);
      if (b) hung.push(b);
    }
    let best = -1, bestClear = -1;
    for (const { i } of shown) {
      if (!fitsAt(tree, around, cat, ornaments, { ...kind, at: i }, -1)) continue;
      const c = tap.ball(i, family, kind.size);
      if (c !== null && hung.some((h) => exact.hypot(c.x - h.x, c.y - h.y) < OWN_BALL * Math.max(c.r, h.r))) continue;
      if (tap.out?.(i, { family, size: kind.size, design: kind.design, finish: kind.finish })) continue;
      const clear = lensClear(tree, i, size, tap.lens, true) ?? 0;
      if (clear >= rule.lensClear!) return i;
      if (clear > bestClear) { best = i; bestClear = clear; }
    }
    return best >= 0 ? best : null;
  };

  /** The asks of one pass over the window: landingOf's answer at every pointer over a free place; with `hold`, each held against the slow way. */
  const pass = (closer: number, step: number, every: number, hold: boolean): { asks: number; rings: number; said: string[] } => {
    const win = { width: 1440, height: 900 };
    scene.setWindow(win);
    let turn = 0;
    scene.setView({ ...openingView(cat), closer, turn });
    const said: string[] = [];
    let asks = 0, rings = 0;
    for (let y = every / 2; y < win.height; y += every) {
      for (let x = every / 2; x < win.width; x += every) {
        if (step > 0) { turn = (turn + step) % 360; scene.setView({ ...openingView(cat), closer, turn }); }
        const at = scene.pick!(x, y);
        const answer = landingOf(design, at, kind, -1, cat, config.seed);
        said.push(`${at},${answer}`);
        if (at === null || design.ornaments.some((o) => o.at === at)) continue;
        asks += 1;
        if (answer !== null) rings += 1;
        // A tap is used once: the slow way asks under a tap of its own, taken at the same pointer.
        if (hold) expect(slowly(scene.pick!(x, y)), `pointer ${x}, ${y}, closer ${closer}, turn ${turn}`).toBe(answer);
      }
    }
    return { asks, rings, said };
  };

  it('the answers as one number are those of 8b3d214f: the nearest view and the whole tree, the tree still and with a new lens at each ask', () => {
    // First of the file, so the number does not hang on what a test before it asked.
    const said = [...pass(1, 0, 12, false).said, ...pass(1, 0.05, 12, false).said, ...pass(0, 0, 12, false).said, ...pass(0, 0.05, 12, false).said];
    const answers = createHash('sha256').update(said.join(';')).digest('hex').slice(0, 16);
    figures.push(`${said.length} pointers at 1440 by 900 every 12 px, four passes, their answers as one number: ${answers}; held from 8b3d214f: ${ANSWERS_8B3D214F}`);
    expect(answers).toBe(ANSWERS_8B3D214F);
  }, 300_000);

  it('every answer of landingOf is that of the rule said again the slow way, at every ask: the nearest view, the tree still and with a new lens at each ask', () => {
    const still = pass(1, 0, 24, true), turning = pass(1, 0.05, 24, true);
    figures.push(`the nearest view every 24 px: ${still.asks} asks on a free place with the tree still (${still.rings} name a place), ${turning.asks} with a new lens at each ask (${turning.rings} name a place); each answers as the slow way`);
    expect(still.rings).toBeGreaterThanOrEqual(50);
    expect(turning.rings).toBeGreaterThanOrEqual(50);
  }, 600_000);

  it('and so at the whole tree', () => {
    const still = pass(0, 0, 36, true), turning = pass(0, 0.05, 36, true);
    figures.push(`the whole tree every 36 px: ${still.asks} asks on a free place with the tree still (${still.rings} name a place), ${turning.asks} with a new lens at each ask (${turning.rings} name a place); each answers as the slow way`);
    expect(still.rings).toBeGreaterThanOrEqual(50);
    expect(turning.rings).toBeGreaterThanOrEqual(50);
  }, 600_000);

  it('A3: the count of lines clear is that of the slow way at every place, size and lens tried, the lens far, near, above, below and inside the ball', () => {
    const top = hangPoint(tree, 0);
    const lenses: Lens[] = [];
    // Round the tree at three heights and two distances; then straight above, straight below, and close by.
    for (const far of [1.2, 4.5]) for (const high of [0.2, 1.1, 2.6]) for (let k = 0; k < 4; k += 1) {
      const a = (k * 90 + high * 37 + far * 11) * Math.PI / 180;
      lenses.push([far * Math.sin(a), high, far * Math.cos(a)]);
    }
    lenses.push([0, 9, 0], [0, -3, 0], [0.31, 1.07, 0.29]);
    let readings = 0, unlike = 0, some = 0, whole = 0;
    const seen = new Set<number>();
    for (let n = 0; n < 24; n += 1) {
      const at = Math.floor((n * 0.6180339887 % 1) * tree.hangCount);
      const p = hangPoint(tree, at);
      // Two lenses of the place's own: a hand's breadth before the ball, and inside it.
      const out = exact.hypot(p.x, p.z) || 1;
      const own: Lens[] = [[p.x + 0.12 * p.x / out, p.y - 0.03, p.z + 0.12 * p.z / out], [p.x, p.y - 0.02, p.z]];
      for (const lens of [...lenses, ...own]) for (let size = 0; size < cat.ornamentSizes.length; size += 1) {
        const quick = lensClear(tree, at, size, lens), slow = lensClear(tree, at, size, lens, true);
        readings += 1;
        if (quick !== slow) unlike += 1;
        if (slow !== null) { seen.add(slow); if (slow > 0 && slow < LENS_LINES) some += 1; if (slow === LENS_LINES) whole += 1; }
      }
    }
    figures.push(`A3: ${readings} readings (24 places, ${lenses.length + 2} lenses, ${cat.ornamentSizes.length} sizes): ${unlike} differ from the slow way; ${some} with some lines clear and some covered, ${whole} wholly clear, ${seen.size} different counts met; the top place stands at ${top.y.toFixed(2)} m`);
    expect(unlike).toBe(0);
    expect(some).toBeGreaterThanOrEqual(100);
    expect(seen.size).toBeGreaterThanOrEqual(10);
  }, 600_000);

  it('B: with the rooms kept for an ask, a place fits or not as it does with every room read again, at every place of the tree, with and without a ball left out', () => {
    const around = aroundFor(design, config.seed);
    const ornaments = design.ornaments;
    let asks = 0, fits = 0;
    for (const skip of [-1, ornaments[0]!.at, ornaments[ornaments.length - 1]!.at]) {
      const rooms: NonNullable<Parameters<typeof fitsAt>[6]> = [];
      for (let i = 0; i < tree.hangCount; i += 1) {
        const plain = fitsAt(tree, around, cat, ornaments, { ...kind, at: i }, skip);
        expect(fitsAt(tree, around, cat, ornaments, { ...kind, at: i }, skip, rooms), `place ${i}, left out ${skip}`).toBe(plain);
        asks += 1;
        if (plain) fits += 1;
      }
    }
    figures.push(`B: ${asks} asks (${tree.hangCount} places, three times), ${fits} fit; each answers alike with the rooms kept and with none`);
    expect(fits).toBeGreaterThanOrEqual(100);
  }, 120_000);
});
