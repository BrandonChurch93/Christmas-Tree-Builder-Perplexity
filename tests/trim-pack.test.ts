// The real packing of the gifts (row 115): the same list twice, no gift moved by adding one, no two in each other,
// none in the needles at any turn on the fir the tree's doors hand, three that read as S1e's, and how many hang places it closes
// beside the stand-in's packing, by the placing rule's own call.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import * as exact from '../src/core/exact';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { onTrim, type Around, type Kind } from '../src/scenes/placing';
import { drawnTwigs } from '../src/world/tree/fraser';
import { TWIG_FLOATS, growTree, type GrownTree } from '../src/world/tree/grow';
import { giftsStanding } from '../src/world/trim/build';
import { BOW_RISE } from '../src/world/trim/giftBow';
import { apart, clearOfCrown, crownEdge, giftsOf, reachOf, type PackedGift } from '../src/world/trim/packing';
import { GIFT_GAP, baseEdge, baseProfile, packGifts, type Gift } from '../src/world/trim/standin';
import { setTrimLook, trimSettings } from '../src/world/trim/trimSettings';

const config = raw as unknown as Config;
const cat = config.catalogue;
const seed = config.seed;
const P = trimSettings.gifts.pack;
const counts = Array.from({ length: cat.gifts.max + 1 }, (_, n) => n);
let firs: GrownTree[] = [];
const edgeOf = (tree: GrownTree): number => baseEdge(baseProfile('Linen Skirt', tree));
const onFloor = (gifts: readonly PackedGift[]): PackedGift[] => gifts.filter((g) => !(g.foot! > 0));

beforeAll(() => {
  setLook('fraser', true);
  setTrimLook(true);
  firs = cat.heightsFt.map((ft) => growTree('fraser', ft, seed));
});
afterAll(() => {
  setLook('fraser', false);
  setTrimLook(null);
});

describe('the real packing of the gifts', () => {
  it('gives the same list twice, and adding a gift moves none already there', () => {
    for (const tree of firs) {
      const edge = edgeOf(tree);
      const most = giftsOf(tree, edge, cat.gifts.max, seed);
      expect(most.length).toBe(cat.gifts.max);
      expect(JSON.stringify(giftsOf(tree, edge, cat.gifts.max, seed))).toBe(JSON.stringify(most));
      for (const n of counts) {
        const some = giftsOf(tree, edge, n, seed);
        expect(some.length).toBe(n);
        // The one thing that may change is the bow of a gift that another now stands on.
        some.forEach((g, i) => expect({ ...g, carries: undefined }).toEqual({ ...most[i]!, carries: undefined }));
      }
      expect(giftsOf(tree, edge, Number.NaN, seed)).toEqual([]);
      expect(giftsOf(tree, edge, -2, seed)).toEqual([]);
    }
  });

  it('stands each gift on the floor outside the base, apart from the others, or whole on the top of another', () => {
    for (const tree of firs) {
      const edge = edgeOf(tree);
      const gifts = giftsOf(tree, edge, cat.gifts.max, seed);
      const floor = onFloor(gifts);
      floor.forEach((a, i) => {
        expect(reachOf(a).near).toBeGreaterThanOrEqual(edge + GIFT_GAP - 1e-9);
        floor.forEach((b, k) => {
          if (k > i) expect(apart(a, b, P.gap - 1e-9), `gifts ${gifts.indexOf(a)} and ${gifts.indexOf(b)}`).toBe(true);
        });
      });
      for (const g of gifts) {
        if (!(g.foot! > 0)) continue;
        const under = gifts.find((c) => c.carries && c.height === g.foot && exact.hypot(c.x - g.x, c.z - g.z) < Math.min(c.width, c.depth) / 2);
        expect(under, 'the gift it stands on').toBeDefined();
        // Whole on the top: its half diagonal and how far it is off the middle stay inside the shorter half side.
        expect(exact.hypot(g.width, g.depth) / 2 + exact.hypot(under!.x - g.x, under!.z - g.z)).toBeLessThan(Math.min(under!.width, under!.depth) / 2 + 0.03);
        expect(g.height).toBeGreaterThan(g.foot!);
        expect(under!.foot).toBeUndefined();
      }
      expect(gifts.filter((g) => g.carries).length).toBe(gifts.filter((g) => g.foot! > 0).length);
    }
  });

  it('stands no gift in the needles at any turn, read through the tree\'s doors alone, and none under the crown\'s edge', () => {
    const C = P.clear;
    expect(P.tuck).toBe(false);
    for (const tree of firs) {
      const crown = crownEdge(tree);
      // The crown read here again, twig by twig, not through the packer's own table.
      const twigs = drawnTwigs(tree);
      const needle = lookSettings.fraser.needleLength[1];
      const points: [number, number][] = [];
      let lowest = Infinity;
      for (let i = 0; i < twigs.length / TWIG_FLOATS; i += 1) {
        const o = i * TWIG_FLOATS;
        for (let k = 0; k <= 16; k += 1) {
          const t = (twigs[o + 6]! * k) / 16;
          const y = twigs[o + 1]! + twigs[o + 4]! * t;
          points.push([exact.hypot(twigs[o]! + twigs[o + 3]! * t, twigs[o + 2]! + twigs[o + 5]! * t), y]);
          lowest = Math.min(lowest, y - needle);
        }
      }
      expect(crown.under(0, Infinity)).toBeCloseTo(lowest, 2);
      for (const n of counts) {
        for (const g of giftsOf(tree, edgeOf(tree), n, seed)) {
          expect(clearOfCrown(g, crown), `${tree.heightFt} ft, ${n} gifts`).toBe(true);
          const { near } = reachOf(g);
          // Every needle at or under the gift's top, and every needle of the lowest boughs, is `side` inward of
          // the gift's near side; so whatever hangs over a low gift hangs `over` or more above it.
          const top = Math.max(g.height, lowest + C.over) - 0.011;
          let beside = Infinity;
          let above = Infinity;
          for (const [r, y] of points) {
            if (y - needle <= top) beside = Math.min(beside, near - (r + needle));
            else if (r + needle > near - C.side) above = Math.min(above, y - needle - g.height);
          }
          expect(beside, `${tree.heightFt} ft, ${n} gifts: a gift ${g.height.toFixed(3)} m tall from ${near.toFixed(3)} m`).toBeGreaterThanOrEqual(C.side - 0.011);
          expect(above).toBeGreaterThan(0);
        }
      }
      // With the word `tuck` a low box may stand under the crown, its top `over` under the lower edge there; a
      // box that is not so low may not.
      // The edge is read over the box's own ring, since the lowest boughs of a wide fir hang lowest at their ends.
      const at = { x: 0, z: 0.3, turn: 0, width: 0.1, depth: 0.1, height: 0 };
      const ring = reachOf(at);
      const edge = crown.under(Math.max(0, ring.near - C.side), ring.far);
      expect(edge).toBeGreaterThanOrEqual(lowest - 1e-9);
      const low = { ...at, height: edge - C.over - 0.02 };
      expect(clearOfCrown(low, crown, true)).toBe(true);
      expect(clearOfCrown(low, crown, false)).toBe(false);
      expect(clearOfCrown({ ...low, height: edge - C.over + 0.02 }, crown, true)).toBe(false);
    }
  });

  it('stands the first three as S1e has them: a wide box, a tall one at its right and a little behind it, a small one at its left, all before the tree', () => {
    for (const tree of firs) {
      const [wide, tall, small] = giftsOf(tree, edgeOf(tree), 3, seed) as [PackedGift, PackedGift, PackedGift];
      expect(wide.width).toBeGreaterThan(tall.width);
      expect(tall.width).toBeGreaterThan(small.width);
      expect(tall.height).toBeGreaterThan(wide.height + 0.05);
      expect(wide.height).toBeGreaterThan(small.height);
      // +x is the right of the picture and +z the lens side.
      expect(tall.x).toBeGreaterThan(wide.x);
      expect(wide.x).toBeGreaterThan(small.x);
      expect(tall.z).toBeLessThan(wide.z);
      expect(wide.x).toBeGreaterThan(0);
      // Close: no more air between neighbours than a hand's width.
      expect(apart(wide, tall, 0.1)).toBe(false);
      expect(apart(wide, small, 0.1)).toBe(false);
      // None behind the trunk or beside it, at any count: every gift within a sixth of a turn of the front.
      for (const g of giftsOf(tree, edgeOf(tree), cat.gifts.max, seed)) {
        expect(g.z).toBeGreaterThan(0);
        expect(Math.abs(exact.atan2(g.x, g.z))).toBeLessThan(Math.PI / 3);
      }
    }
  });

  it('hands the gifts as they stand with their bows, and the list as it came with the word off', () => {
    const tree = firs[1]!;
    const gifts = giftsOf(tree, edgeOf(tree), cat.gifts.max, seed);
    const standing = giftsStanding(gifts);
    expect(standing.length).toBe(gifts.length);
    gifts.forEach((g, i) => {
      expect(standing[i]!.height).toBeCloseTo(g.height + (g.carries ? 0 : BOW_RISE), 12);
      expect({ ...standing[i]!, height: 0 }).toEqual({ ...g, height: 0 });
    });
    expect(gifts.some((g) => g.carries)).toBe(true);
    setTrimLook(false);
    expect(giftsStanding(gifts)).toBe(gifts);
    const plain = packGifts(tree, edgeOf(tree), 4, seed);
    expect(giftsStanding(plain)).toBe(plain);
    setTrimLook(true);
  });

  it('prints how many hang places each packing closes, by the placing rule', () => {
    const closed = (tree: GrownTree, gifts: readonly Gift[], size: string): number => {
      const around: Around = { strand: null, base: null, gifts, garland: null };
      const kind: Kind = { design: 'Mercury', finish: 'Mirror', colour: 'Red', size };
      let n = 0;
      for (let at = 0; at < tree.hangCount; at += 1) if (onTrim(tree, around, cat, { ...kind, at })) n += 1;
      return n;
    };
    const lines: string[] = [];
    for (const tree of firs) {
      for (const n of [cat.gifts.default, cat.gifts.max]) {
        const edge = edgeOf(tree);
        const packs: [string, readonly Gift[]][] = [
          ['stand-in packGifts', packGifts(tree, edge, n, seed)],
          ['stand-in, with bows', giftsStanding(packGifts(tree, edge, n, seed))],
          ['real giftsOf, boxes', giftsOf(tree, edge, n, seed)],
          ['real giftsOf, with bows', giftsStanding(giftsOf(tree, edge, n, seed))],
        ];
        for (const [name, gifts] of packs) {
          const by = cat.ornamentSizes.map((size) => `${size} ${closed(tree, gifts, size)}`).join(', ');
          lines.push(`${tree.heightFt} ft (${tree.hangCount} places), ${n} gifts, ${name}: ${by}`);
        }
      }
      const g = giftsOf(tree, edgeOf(tree), cat.gifts.max, seed);
      lines.push(`${tree.heightFt} ft: ` + g.map((b, i) => `${i}: ${b.width.toFixed(2)}x${b.depth.toFixed(2)}x${(b.height - (b.foot ?? 0)).toFixed(2)} near ${reachOf(b).near.toFixed(2)} far ${reachOf(b).far.toFixed(2)}${b.foot ? ' on another' : ''}`).join(' | '));
    }
    console.log(lines.join('\n'));
    expect(lines.length).toBeGreaterThan(0);
  });
});
