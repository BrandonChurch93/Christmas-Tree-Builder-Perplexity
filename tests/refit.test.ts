import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { firstDesign, repairDesign, type Design, type Ornament } from '../src/app/design';
import { growTree, hangPoint, nearestFreeHang, treeBytes, type GrownTree } from '../src/world/tree/grow';
import { bearingOf, changeTree, fillCount, fillTree, hangAll, hangNear, settleDesign, touchingPairs, type Kind, strandOnly } from '../src/scenes/placing';
import { themeDesign } from '../src/scenes/themes';
import { hangLookup, treeOf } from '../src/scenes/trees';

const config = raw as unknown as Config;
const cat = config.catalogue;
const defaults = config.defaults;
const seed = config.seed;
const sizes = cat.ornamentSizes;
const trees: GrownTree[] = cat.species.flatMap((s) => cat.heightsFt.map((h) => treeOf(s.id, h, seed)));
const name = (t: GrownTree): string => `${t.species} ${t.heightFt} ft`;
const fraser = treeOf('fraser', 7.5, seed);
const smallest = trees.reduce((a, b) => (b.hangCount < a.hangCount ? b : a));
const mixed: Kind[] = [
  { design: 'Nutcracker', finish: 'Satin', colour: 'Gold', size: 'Large' },
  { design: 'Teardrop', finish: 'Glitter', colour: 'Silver', size: 'Small' },
  { design: 'Reflector', finish: 'Mirror', colour: 'Red', size: 'Medium' },
];
const on = (tree: GrownTree, ornaments: readonly Ornament[]): Design => ({ ...firstDesign(cat, defaults), species: tree.species, heightFt: tree.heightFt, ornaments });
/** A tree filled press after press until nothing more goes on. */
const full = (tree: GrownTree, kinds: readonly Kind[]): Ornament[] => {
  let hung: Ornament[] = [];
  for (let press = 0; press < 20; press += 1) {
    const more = fillTree(tree, strandOnly(null), cat, hung, kinds, fillCount(tree, hung, cat), seed);
    if (!more.length) break;
    hung = [...hung, ...more];
  }
  return hung.sort((a, b) => a.at - b.at);
};
const row = (count: number, kind: Kind): Ornament[] => Array.from({ length: count }, (_, at) => ({ ...kind, at }));
/** What hangs, without where and without size: a set keeps this through any re-hanging. */
const whatOf = (ornaments: readonly Ornament[]): string[] => ornaments.map((o) => `${o.design}|${o.finish}|${o.colour}`).sort();
const turnApart = (a: number, b: number): number => {
  const d = Math.abs(a - b) % (2 * Math.PI);
  return d > Math.PI ? 2 * Math.PI - d : d;
};

describe('the kept trees', () => {
  it('hands out one tree for a species and height, the tree the grower grows', () => {
    for (const s of cat.species) {
      for (const h of cat.heightsFt) {
        const tree = treeOf(s.id, h, seed);
        expect(treeOf(s.id, h, seed)).toBe(tree);
        expect(treeBytes(tree)).toEqual(treeBytes(growTree(s.id, h, seed)));
      }
    }
    expect(treeOf('fraser', 6, seed)).not.toBe(treeOf('fraser', 7.5, seed));
  });

  it("tells the design's repair how many hang points a tree has and which free one is nearest in space", () => {
    const hang = hangLookup(seed);
    for (const tree of trees) {
      const info = hang(tree.species, tree.heightFt)!;
      expect(info.count, name(tree)).toBe(tree.hangCount);
      const taken = new Set([10, 11, 12]);
      expect(info.nearestFree!(11, taken), name(tree)).toBe(nearestFreeHang(tree, 11, taken));
    }
    // Two ornaments that name one hang point: the second goes to the free point nearest in space, not the next number.
    const twice = repairDesign(on(fraser, [{ ...mixed[1]!, at: 40 }, { ...mixed[1]!, at: 40 }]), cat, defaults, hang);
    expect(twice.ornaments.map((o) => o.at).sort((a, b) => a - b)).toEqual([40, nearestFreeHang(fraser, 40, new Set([40]))].sort((a, b) => a - b));
  });
});

describe('a set of ornaments passed through the rule', () => {
  it('leaves a well hung design exactly as it is, on every tree', () => {
    for (const tree of trees) {
      const d = on(tree, full(tree, mixed));
      const settled = settleDesign(d, tree, strandOnly(null), cat);
      expect(settled.design, name(tree)).toBe(d);
      expect([settled.moved, settled.shrunk, settled.left], name(tree)).toEqual([0, 0, 0]);
    }
  });

  it('moves only the ornament that touches, to the nearest place that takes it', () => {
    // Two large balls on neighbouring hang points touch. The one on the lower number keeps its place.
    let pair: [number, number] | null = null;
    for (let a = 0; a < fraser.hangCount && !pair; a += 1) {
      for (let b = a + 1; b < fraser.hangCount && !pair; b += 1) {
        if (touchingPairs(fraser, cat, [{ ...mixed[0]!, at: a }, { ...mixed[0]!, at: b }]).length) pair = [a, b];
      }
    }
    expect(pair).not.toBeNull();
    const [a, b] = pair!;
    const far = fraser.hangCount - 1;
    const d = on(fraser, [{ ...mixed[0]!, at: a }, { ...mixed[0]!, at: b }, { ...mixed[2]!, at: far }]);
    const settled = settleDesign(d, fraser, strandOnly(null), cat);
    expect([settled.moved, settled.shrunk, settled.left]).toEqual([1, 0, 0]);
    expect(settled.design.ornaments.length).toBe(3);
    expect(touchingPairs(fraser, cat, settled.design.ornaments)).toEqual([]);
    const places = settled.design.ornaments.map((o) => o.at);
    expect(places).toContain(a);
    expect(places).toContain(far);
    expect(places).not.toContain(b);
    // It went to the nearest hang point where it fits: nothing nearer to `b` would have taken it.
    const to = places.find((p) => p !== a && p !== far)!;
    const from = hangPoint(fraser, b);
    const reach = (i: number): number => Math.hypot(hangPoint(fraser, i).x - from.x, hangPoint(fraser, i).y - from.y, hangPoint(fraser, i).z - from.z);
    for (let i = 0; i < fraser.hangCount; i += 1) {
      if (i === a || i === far || i === to || reach(i) >= reach(to)) continue;
      expect(touchingPairs(fraser, cat, [{ ...mixed[0]!, at: a }, { ...mixed[2]!, at: far }, { ...mixed[0]!, at: i }]).length, `hang point ${i}`).toBeGreaterThan(0);
    }
    // The design it was given is not changed.
    expect(d.ornaments.map((o) => o.at)).toEqual([a, b, far]);
  });

  it('hangs a crowded set with none touching and none lost, on every tree', () => {
    for (const tree of trees) {
      for (const kind of mixed) {
        const crowd = row(cat.ornamentMax, { ...kind, size: 'Large' });
        const settled = settleDesign(on(tree, crowd), tree, strandOnly(null), cat);
        const label = `${name(tree)} ${kind.design}`;
        expect(settled.left, label).toBe(0);
        expect(settled.design.ornaments.length, label).toBe(cat.ornamentMax);
        expect(touchingPairs(tree, cat, settled.design.ornaments), label).toEqual([]);
        expect(whatOf(settled.design.ornaments), label).toEqual(whatOf(crowd));
        expect(settled.moved, label).toBeGreaterThan(0);
        // Nothing is hung larger than it came, and the count of the smaller ones is the count reported.
        expect(settled.design.ornaments.filter((o) => o.size !== 'Large').length, label).toBe(settled.shrunk);
        const places = settled.design.ornaments.map((o) => o.at);
        expect(places, label).toEqual([...places].sort((x, y) => x - y));
      }
    }
  });

  it('takes a size down only where the set does not fit as it came', () => {
    // 160 large balls fit the tall Fraser as they are; the 6 ft Aluminum tree has no room for them at that size.
    const ball: Kind = { design: 'Mercury', finish: 'Mirror', colour: 'Red', size: 'Large' };
    const roomy = settleDesign(on(fraser, row(cat.ornamentMax, ball)), fraser, strandOnly(null), cat);
    expect(roomy.shrunk).toBe(0);
    expect(roomy.design.ornaments.every((o) => o.size === 'Large')).toBe(true);
    const tight = settleDesign(on(smallest, row(cat.ornamentMax, ball)), smallest, strandOnly(null), cat);
    expect(name(smallest)).toBe('aluminum 6 ft');
    expect(tight.left).toBe(0);
    expect(tight.shrunk).toBeGreaterThan(0);
    // The set is whole: some of it smaller than it came, none of it larger, and nothing touches. (Before the
    // rule kept ornaments clear of the trunk the whole set came out one size smaller; now the first try leaves
    // none off, so only those with no room are made smaller.)
    expect(tight.design.ornaments.length).toBe(cat.ornamentMax);
    expect(tight.design.ornaments.filter((o) => o.size !== 'Large').length).toBe(tight.shrunk);
    expect(tight.design.ornaments.every((o) => sizes.indexOf(o.size) >= 0 && sizes.indexOf(o.size) <= sizes.indexOf('Large'))).toBe(true);
    expect(touchingPairs(smallest, cat, tight.design.ornaments)).toEqual([]);
    // A small ornament is never made larger, and a set that fits is never made smaller.
    const small = settleDesign(on(smallest, row(60, { ...ball, size: 'Small' })), smallest, strandOnly(null), cat);
    expect(small.shrunk).toBe(0);
    expect(small.design.ornaments.every((o) => o.size === 'Small')).toBe(true);
  });

  it('takes a size down for the few that find no room and leaves the others as they came', () => {
    // 160 large teardrops on the tall Aluminum tree: most keep their size, and only those with no room go a size down.
    const tall = treeOf('aluminum', 7.5, seed);
    const drop: Kind = { design: 'Teardrop', finish: 'Glitter', colour: 'Silver', size: 'Large' };
    const hung = settleDesign(on(tall, row(cat.ornamentMax, drop)), tall, strandOnly(null), cat);
    expect(hung.left).toBe(0);
    expect(hung.design.ornaments.length).toBe(cat.ornamentMax);
    const large = hung.design.ornaments.filter((o) => o.size === 'Large').length;
    expect(large).toBeGreaterThan(0);
    expect(large).toBeLessThan(cat.ornamentMax);
    expect(hung.shrunk).toBe(cat.ornamentMax - large);
    expect(touchingPairs(tall, cat, hung.design.ornaments)).toEqual([]);
  });

  it('counts what finds no room and hangs the rest, never touching', () => {
    // More ornaments than the tree has hang points: the rule hangs what it can and says how many it left off.
    const wishes = Array.from({ length: smallest.hangCount + 25 }, (_, i) => ({ kind: { ...mixed[1]! }, at: i % smallest.hangCount }));
    const hung = hangAll(smallest, strandOnly(null), cat, wishes);
    expect(hung.ornaments.length + hung.left).toBe(wishes.length);
    expect(hung.left).toBeGreaterThanOrEqual(25);
    expect(touchingPairs(smallest, cat, hung.ornaments)).toEqual([]);
    expect(hangAll(smallest, strandOnly(null), cat, [])).toEqual({ ornaments: [], moved: 0, shrunk: 0, left: 0 });
  });

  it('keeps no more than a tree may carry, and puts an ornament from outside the tree on it', () => {
    const over = on(fraser, row(cat.ornamentMax + 12, { ...mixed[1]! }));
    expect(settleDesign(over, fraser, strandOnly(null), cat).design.ornaments.length).toBe(cat.ornamentMax);
    const outside = settleDesign(on(smallest, [{ ...mixed[1]!, at: smallest.hangCount + 500 }]), smallest, strandOnly(null), cat);
    expect(outside.design.ornaments.map((o) => o.at)).toEqual([smallest.hangCount - 1]);
  });
});

describe('a design moved to another tree', () => {
  it('finds the same place again on the same tree', () => {
    for (const tree of trees) {
      for (let at = 0; at < tree.hangCount; at += 7) expect(hangNear(tree, bearingOf(tree, at)), `${name(tree)} ${at}`).toBe(at);
    }
  });

  it('hands back the design it was given when the tree does not change', () => {
    const d = themeDesign('classic', cat, defaults, seed);
    const same = changeTree(d, fraser, fraser, strandOnly(null), cat);
    expect(same.design).toBe(d);
    expect([same.moved, same.shrunk, same.left]).toEqual([0, 0, 0]);
  });

  it('keeps every ornament of a full tree, none touching, on every other tree', () => {
    for (const from of trees) {
      const d = on(from, full(from, mixed));
      expect(d.ornaments.length, name(from)).toBeGreaterThanOrEqual(cat.ornamentMax * 0.75);
      for (const to of trees) {
        if (to === from) continue;
        const label = `${name(from)} to ${name(to)}`;
        const moved = changeTree(d, from, to, strandOnly(null), cat);
        expect(moved.design.species, label).toBe(to.species);
        expect(moved.design.heightFt, label).toBe(to.heightFt);
        expect(moved.left, label).toBe(0);
        expect(moved.design.ornaments.length, label).toBe(d.ornaments.length);
        expect(touchingPairs(to, cat, moved.design.ornaments), label).toEqual([]);
        expect(whatOf(moved.design.ornaments), label).toEqual(whatOf(d.ornaments));
        const places = moved.design.ornaments.map((o) => o.at);
        expect(places, label).toEqual([...places].sort((x, y) => x - y));
        expect(Math.max(...places), label).toBeLessThan(to.hangCount);
        // Everything but the tree and its ornaments is carried over untouched.
        expect({ ...moved.design, species: d.species, heightFt: d.heightFt, ornaments: [] }, label).toEqual({ ...d, ornaments: [] });
      }
      // The design it was given is not changed.
      expect(d.species).toBe(from.species);
    }
  });

  it('hangs each ornament where it hung: as high, the same way round, as far out', () => {
    const d = themeDesign('classic', cat, defaults, seed);
    for (const to of trees) {
      if (to === fraser) continue;
      let up = 0;
      let turn = 0;
      let out = 0;
      for (const o of d.ornaments) {
        const was = bearingOf(fraser, o.at);
        const now = bearingOf(to, hangNear(to, was));
        up += Math.abs(was.up - now.up);
        turn += turnApart(was.turn, now.turn);
        out += Math.abs(was.out - now.out);
      }
      const n = d.ornaments.length;
      // Measured Dec 10, 2026: 0.020 to 0.039 of the height, 0.10 to 0.34 radians, 0.06 to 0.13 of the reach.
      expect(up / n, name(to)).toBeLessThan(0.06);
      expect(turn / n, name(to)).toBeLessThan(0.5);
      expect(out / n, name(to)).toBeLessThan(0.2);
      // And the set as hung by the rule stays a tree dressed all over: low ornaments low, high ones high.
      const moved = changeTree(d, fraser, to, strandOnly(null), cat);
      expect(moved.design.ornaments.length, name(to)).toBe(n);
      const share = (tree: GrownTree, list: readonly Ornament[], lo: number, hi: number): number =>
        list.filter((o) => {
          const b = bearingOf(tree, o.at).up;
          return b >= lo && b < hi;
        }).length / list.length;
      for (const [lo, hi] of [[0, 0.34], [0.34, 0.67], [0.67, 1.01]] as const) {
        expect(Math.abs(share(to, moved.design.ornaments, lo, hi) - share(fraser, d.ornaments, lo, hi)), `${name(to)} ${lo}`).toBeLessThan(0.15);
      }
    }
  });

  it('does not go by hang point number', () => {
    // The top of the tall spruce is hang point 422; the 6 ft Aluminum tree has 238. The ornament still lands at the top.
    const spruce = treeOf('spruce', 7.5, seed);
    const top = on(spruce, [{ ...mixed[1]!, at: spruce.hangCount - 1 }]);
    const low = on(spruce, [{ ...mixed[1]!, at: 0 }]);
    expect(bearingOf(smallest, changeTree(top, spruce, smallest, strandOnly(null), cat).design.ornaments[0]!.at).up).toBeGreaterThan(0.9);
    expect(bearingOf(smallest, changeTree(low, spruce, smallest, strandOnly(null), cat).design.ornaments[0]!.at).up).toBeLessThan(0.1);
  });

  it('is the same every time', () => {
    const spruce = treeOf('spruce', 7.5, seed);
    const d = on(spruce, full(spruce, mixed));
    expect(changeTree(d, spruce, smallest, strandOnly(null), cat)).toEqual(changeTree(d, spruce, smallest, strandOnly(null), cat));
  });
});
