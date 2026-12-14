// The fir's second list of hang places (src/world/tree/grow.ts, GrownTree.hangsInner; kit/REQUESTS.md, row 133):
// places further in along a shoot, kept beside the first list and no part of it. No rule takes from it.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import * as exact from '../src/core/exact';
import { LOOK_WITH_ALL, lookSettings, setLook } from '../src/core/lookSettings';
import { firBetween } from '../src/world/tree/between';
import { growTree, HANG_BEFORE_FLOATS, HANG_DROP, HANG_FLOATS, HANG_MIN_GAP, innerHangAt, SPECIES_RULES, treeBytes, TWIG_FLOATS, type GrownTree } from '../src/world/tree/grow';

const P = lookSettings.fraser.hangPick as unknown as { on: boolean; inner?: { at: number; least: number }; widths: readonly number[]; judge: number; drop: number; out: number };
const INNER = { ...lookSettings.fraser.hangPick.inner } as { at: number; least: number };
const HEIGHTS = [6, 7.5] as const;
/** The fewest places the second list may hold at each height (it held 88 and 276 when it was made). */
const FLOOR: Record<number, number> = { 6: 75, 7.5: 240 };
/** The tree of the page: the real fir with the kept trials of the tree. */
const WORDS = ['fraser', ...LOOK_WITH_ALL] as const;
const words = (on: boolean): void => WORDS.forEach((word) => setLook(word, on));

/** The fir with its second list, and the same fir grown with no second list asked. */
const fir = new Map<number, { with: GrownTree; without: GrownTree }>();

beforeAll(() => {
  words(true);
  for (const ft of HEIGHTS) {
    const grown = growTree('fraser', ft, config.seed);
    delete P.inner;
    const without = growTree('fraser', ft, config.seed);
    P.inner = { ...INNER };
    fir.set(ft, { with: grown, without });
  }
  words(false);
});
afterAll(() => {
  P.inner = { ...INNER };
  P.on = true;
  words(false);
});

describe('the second list of hang places, further in along a shoot', () => {
  it('stands at the place and the least length the lead ruled, as settings', () => {
    expect(lookSettings.fraser.hangPick.inner).toEqual({ at: 0.58, least: 0.1 });
  });

  it.each(HEIGHTS)('leaves the first list and the tree as they were, to the byte, at %s ft', (ft) => {
    const t = fir.get(ft)!;
    expect(Buffer.compare(Buffer.from(treeBytes(t.with)), Buffer.from(treeBytes(t.without)))).toBe(0);
    expect(Array.from(t.with.hangBefore!)).toEqual(Array.from(t.without.hangBefore!));
    expect(t.without.hangsInner).toBeUndefined();
    expect(t.without.hangInnerBefore).toBeUndefined();
    expect(t.without.hangInnerShoot).toBeUndefined();
    expect(innerHangAt(t.without, 0)).toBeNull();
  });

  it.each(HEIGHTS)('holds enough places, each with its shoot and what stands before a ball, at %s ft', (ft) => {
    const tree = fir.get(ft)!.with;
    const n = tree.hangInnerShoot!.length;
    expect(n).toBeGreaterThanOrEqual(FLOOR[ft]!);
    expect(tree.hangsInner!.length).toBe(n * HANG_FLOATS);
    expect(tree.hangInnerBefore!.length).toBe(n * HANG_BEFORE_FLOATS);
    expect(innerHangAt(tree, n)).toBeNull();
    expect(innerHangAt(tree, -1)).toBeNull();
    expect(innerHangAt(tree, 0.5)).toBeNull();
    const seen = new Set<number>();
    for (let i = 0; i < n; i += 1) {
      const h = innerHangAt(tree, i)!;
      // Its shoot is one of the tree's, long enough, and no shoot holds two places.
      expect(h.shoot).toBeLessThan(tree.twigCount);
      expect(seen.has(h.shoot)).toBe(false);
      seen.add(h.shoot);
      const q = h.shoot * TWIG_FLOATS;
      expect(h.length).toBe(tree.twigs[q + 6]);
      expect(h.length).toBeGreaterThanOrEqual(INNER.least);
      // The place hangs under the shoot at the ruled share of its length.
      const along = h.length * INNER.at;
      expect(h.x).toBeCloseTo(h.base[0] + h.way[0] * along, 5);
      expect(h.y).toBeCloseTo(h.base[1] + h.way[1] * along - HANG_DROP, 5);
      expect(h.z).toBeCloseTo(h.base[2] + h.way[2] * along, 5);
      expect(h.before.length).toBe(HANG_BEFORE_FLOATS / 2);
    }
  });

  it.each(HEIGHTS)('puts no stem and no limb through a Medium ball hung at a place, and tells what stands before it as the door does, at %s ft', (ft) => {
    const tree = fir.get(ft)!.with;
    const n = tree.hangInnerShoot!.length;
    const width = P.widths[P.judge]!;
    words(true);
    for (let i = 0; i < n; i += 1) {
      const h = innerHangAt(tree, i)!;
      const middle: [number, number, number] = [h.x, h.y - P.drop - width / 2, h.z];
      const ball = firBetween(tree, middle, middle, width / 2, { needles: 0 });
      expect(ball.shoots).toBe(0);
      expect(ball.wood).toBe(0);
      const far = exact.hypot(h.x, h.z) || 1;
      P.widths.forEach((w, size) => {
        const y = h.y - (w / 2 + P.drop);
        const from: [number, number, number] = [h.x + (h.x / far) * (w / 2), y, h.z + (h.z / far) * (w / 2)];
        const to: [number, number, number] = [h.x + (h.x / far) * P.out, y, h.z + (h.z / far) * P.out];
        const door = firBetween(tree, from, to, w / 2, { needles: lookSettings.fraser.needleLength[1] });
        expect(h.before[size]).toEqual({ shoots: Math.min(255, door.shoots), wood: door.wood > 0 });
      });
    }
    words(false);
  });

  it.each(HEIGHTS)('keeps the least gap among its own places, and the clear radius by its own, at %s ft', (ft) => {
    const tree = fir.get(ft)!.with;
    const n = tree.hangInnerShoot!.length;
    for (let i = 0; i < n; i += 1) {
      const a = innerHangAt(tree, i)!;
      let nearest = Infinity;
      for (let j = 0; j < n; j += 1) {
        if (j === i) continue;
        const b = innerHangAt(tree, j)!;
        nearest = Math.min(nearest, exact.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
      }
      expect(nearest).toBeGreaterThanOrEqual(HANG_MIN_GAP);
      expect(a.clear).toBeCloseTo(Math.min(0.12, nearest / 2), 6);
    }
  });

  it.each(HEIGHTS)('orders the places by the fewest shoots before a Medium ball, then by the shoot nearest level, at %s ft', (ft) => {
    const tree = fir.get(ft)!.with;
    const n = tree.hangInnerShoot!.length;
    for (let i = 1; i < n; i += 1) {
      const a = innerHangAt(tree, i - 1)!;
      const b = innerHangAt(tree, i)!;
      const sa = a.before[P.judge]!.shoots;
      const sb = b.before[P.judge]!.shoots;
      expect(sa).toBeLessThanOrEqual(sb);
      if (sa === sb) expect(Math.abs(a.way[1])).toBeLessThanOrEqual(Math.abs(b.way[1]));
    }
  });

  it('is not the gap across the two lists: a place may stand nearer a place of the first list than the least gap', () => {
    // The field says so (GrownTree.hangsInner). This holds it as a fact of the tree as grown, so that no reader takes the gap for kept.
    const tree = fir.get(7.5)!.with;
    let nearest = Infinity;
    for (let i = 0; i < tree.hangInnerShoot!.length; i += 1) {
      const a = innerHangAt(tree, i)!;
      for (let j = 0; j < tree.hangCount; j += 1) nearest = Math.min(nearest, exact.hypot(a.x - tree.hangs[j * HANG_FLOATS]!, a.y - tree.hangs[j * HANG_FLOATS + 1]!, a.z - tree.hangs[j * HANG_FLOATS + 2]!));
    }
    expect(nearest).toBeLessThan(HANG_MIN_GAP);
  });

  it('grows the same second list twice, and none on a tree whose hang points are not chosen by the free air', () => {
    words(true);
    const again = growTree('fraser', 6, config.seed);
    P.on = false;
    const plain = growTree('fraser', 6, config.seed);
    P.on = true;
    words(false);
    const first = fir.get(6)!.with;
    expect(Array.from(again.hangsInner!)).toEqual(Array.from(first.hangsInner!));
    expect(Array.from(again.hangInnerBefore!)).toEqual(Array.from(first.hangInnerBefore!));
    expect(Array.from(again.hangInnerShoot!)).toEqual(Array.from(first.hangInnerShoot!));
    expect(plain.hangsInner).toBeUndefined();
    // The stand-in trees keep none.
    for (const species of Object.keys(SPECIES_RULES)) expect(growTree(species, 6, config.seed).hangsInner).toBeUndefined();
  });
});
