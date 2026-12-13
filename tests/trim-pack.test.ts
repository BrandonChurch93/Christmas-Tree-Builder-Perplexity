// The real packing of the gifts (row 115): the same list twice, no gift moved by adding one, no two in each other,
// none in the needles at any turn on today's fir and on the lower, wider one, and how many hang places it closes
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
import { apart, clearOfCrown, crownEdge, giftsOf, reachOf, statedFir, type PackedGift } from '../src/world/trim/packing';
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

  it('stands no gift in the needles at any turn, on the fir of today and on the lower, wider one', () => {
    const C = P.clear;
    for (const tree of firs) {
      const today = crownEdge(tree);
      const stated = statedFir(tree)!;
      expect(stated).not.toBeNull();
      // The crown read here again, twig by twig, not through the packer's own table.
      const twigs = drawnTwigs(tree);
      const needle = lookSettings.fraser.needleLength[1];
      const points: [number, number][] = [];
      for (let i = 0; i < twigs.length / TWIG_FLOATS; i += 1) {
        const o = i * TWIG_FLOATS;
        for (let k = 0; k <= 16; k += 1) {
          const t = (twigs[o + 6]! * k) / 16;
          points.push([exact.hypot(twigs[o]! + twigs[o + 3]! * t, twigs[o + 2]! + twigs[o + 5]! * t), twigs[o + 1]! + twigs[o + 4]! * t]);
        }
      }
      for (const n of counts) {
        for (const g of giftsOf(tree, edgeOf(tree), n, seed)) {
          expect(clearOfCrown(g, today), `${tree.heightFt} ft, ${n} gifts: today's crown`).toBe(true);
          expect(clearOfCrown(g, stated), `${tree.heightFt} ft, ${n} gifts: the lower, wider crown`).toBe(true);
          const { near, far } = reachOf(g);
          // Today's crown by its own twigs: over the gift's ring, and `side` inward of it, every needle is `over`
          // above its top; or every needle at or under its top is `side` inward of its near side.
          let under = true;
          let outside = true;
          let lowest = Infinity;
          for (const [r, y] of points) {
            lowest = Math.min(lowest, y - needle);
            if (r + needle > near - C.side && r - needle < far && y - needle < g.height + C.over) under = false;
            if (y - needle <= g.height && r + needle > near - C.side) outside = false;
          }
          expect(under || (outside && g.height >= lowest - 0.011), `${tree.heightFt} ft, ${n} gifts: a gift ${g.height.toFixed(3)} m tall from ${near.toFixed(3)} m`).toBe(true);
          // The lower, wider crown by its numbers: a gift taller than its lower edge less `over` stands outside it.
          const low = P.fir.low * tree.height;
          const reach = P.fir.far * tree.height + P.fir.pad;
          if (g.height > low - C.over + 1e-9) expect(near).toBeGreaterThanOrEqual(reach + C.side - 1e-9);
          else expect(near).toBeGreaterThanOrEqual(edgeOf(tree) + GIFT_GAP - 1e-9);
        }
      }
    }
  });

  it('reads the stated fir as the lead gave it: lower edge 0.165 and 0.206 m, farthest shoot 0.623 and 0.781 m', () => {
    const [six, seven] = firs.map((t) => statedFir(t)!);
    expect(six!.under(0.3, 0.5)).toBeCloseTo(0.165, 2);
    expect(seven!.under(0.3, 0.5)).toBeCloseTo(0.206, 2);
    expect(six!.within(0.3) - P.fir.pad).toBeCloseTo(0.623, 2);
    expect(seven!.within(0.3) - P.fir.pad).toBeCloseTo(0.781, 2);
    expect(six!.within(0.1)).toBe(0);
    expect(statedFir({ species: 'spruce', height: 2 })).toBeNull();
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
