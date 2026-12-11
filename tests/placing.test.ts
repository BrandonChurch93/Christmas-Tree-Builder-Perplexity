import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { firstDesign, type Design, type Ornament } from '../src/app/design';
import { growTree, hangPoint, HANG_MIN_GAP, type GrownTree } from '../src/world/tree/grow';
import { ORNAMENT_HOOK, ORNAMENT_SHAPES, ORNAMENT_WIDTH, ornamentSpace } from '../src/world/ornaments/standin';
import { copyOrnament, FILL_SHARE, fillCount, fillDesign, fillTree, fitsAt, gradedSize, moveOrnament, nearestFit, ORNAMENT_GAP, placeOrnament, spaceOf, touching, touchingPairs, type Kind, strandOnly } from '../src/scenes/placing';

const config = raw as unknown as Config;
const cat = config.catalogue;
const seed = config.seed;
const trees: GrownTree[] = cat.species.flatMap((s) => cat.heightsFt.map((h) => growTree(s.id, h, seed)));
const fraser = trees.find((t) => t.species === 'fraser' && t.heightFt === 7.5)!;
const name = (t: GrownTree): string => `${t.species} ${t.heightFt} ft`;
const ball: Kind = { design: 'Mercury', finish: 'Mirror', colour: 'Red', size: 'Medium' };
const mixed: Kind[] = [
  { design: 'Nutcracker', finish: 'Satin', colour: 'Gold', size: 'Large' },
  { design: 'Teardrop', finish: 'Glitter', colour: 'Silver', size: 'Small' },
  { design: 'Reflector', finish: 'Mirror', colour: 'Red', size: 'Medium' },
];
const apart = (t: GrownTree, a: number, b: number): number => {
  const p = hangPoint(t, a);
  const q = hangPoint(t, b);
  return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
};
const bare = (): Design => ({ ...firstDesign(cat, config.defaults), ornaments: [] });

describe('the room an ornament takes', () => {
  it('reaches from the hang point to the lowest point of the shape, and is as wide as the ornament', () => {
    for (const [family, shape] of Object.entries(ORNAMENT_SHAPES)) {
      // However a shape is turned on its pin, it stays inside its ornament's width.
      const boxy = family === 'figures' || family === 'personal';
      expect(boxy ? Math.hypot(shape.size[0], shape.size[2]) : Math.max(shape.size[0], shape.size[2]), family).toBeLessThanOrEqual(1);
      for (const [size, wide] of Object.entries(ORNAMENT_WIDTH)) {
        const p = hangPoint(fraser, 40);
        const space = ornamentSpace(fraser, { at: 40, family, size });
        expect(space.x).toBe(p.x);
        expect(space.z).toBe(p.z);
        expect(space.top).toBe(p.y);
        expect(space.bottom).toBeCloseTo(p.y - ORNAMENT_HOOK - wide * shape.size[1], 9);
        expect(space.radius).toBeCloseTo(wide / 2, 9);
      }
    }
  });

  it('touches another only when the two are side by side and level', () => {
    const a = { x: 0, z: 0, top: 1, bottom: 0.9, radius: 0.045 };
    const beside = (d: number) => ({ x: d, z: 0, top: 1, bottom: 0.9, radius: 0.025 });
    expect(touching(a, beside(0.07 + ORNAMENT_GAP))).toBe(false);
    expect(touching(a, beside(0.07 + ORNAMENT_GAP - 0.001))).toBe(true);
    expect(touching(a, beside(0.07))).toBe(true);
    // Straight below: clear once the lower one's top is the gap under the upper one's bottom.
    const below = (top: number) => ({ x: 0, z: 0, top, bottom: top - 0.08, radius: 0.045 });
    expect(touching(a, below(0.9 - ORNAMENT_GAP))).toBe(false);
    expect(touching(a, below(0.9 - ORNAMENT_GAP + 0.001))).toBe(true);
    expect(touching(below(0.9 - ORNAMENT_GAP + 0.001), a)).toBe(true);
    expect(touching(below(0.9 - ORNAMENT_GAP), a)).toBe(false);
    // Along z as well as x.
    expect(touching(a, { x: 0, z: 0.05, top: 1, bottom: 0.9, radius: 0.025 })).toBe(true);
    expect(touching(a, { x: 0, z: 0.2, top: 1, bottom: 0.9, radius: 0.025 })).toBe(false);
  });
});

describe('filling a tree', () => {
  it('hangs its share of the hang points on a bare tree, none touching, on every tree', () => {
    for (const tree of trees) {
      const count = fillCount(tree, [], cat);
      expect(count, name(tree)).toBe(Math.round(tree.hangCount * FILL_SHARE));
      const hung = fillTree(tree, strandOnly(null), cat, [], [ball], count, seed);
      expect(hung, name(tree)).toHaveLength(count);
      expect(new Set(hung.map((o) => o.at)).size, name(tree)).toBe(count);
      expect(touchingPairs(tree, cat, hung), name(tree)).toEqual([]);
      expect(hung.map((o) => o.at), name(tree)).toEqual([...hung.map((o) => o.at)].sort((a, b) => a - b));
      for (const o of hung) expect({ design: o.design, finish: o.finish, colour: o.colour }).toEqual({ design: ball.design, finish: ball.finish, colour: ball.colour });
    }
  });

  it('never lets two ornaments of any sizes touch, press after press, until the tree is full', () => {
    for (const tree of trees) {
      let hung: Ornament[] = [];
      for (let press = 0; press < 12; press += 1) {
        const more = fillTree(tree, strandOnly(null), cat, hung, mixed, fillCount(tree, hung, cat), seed);
        if (!more.length) break;
        // A new ornament never takes a place that was taken.
        for (const o of more) expect(hung.some((x) => x.at === o.at), name(tree)).toBe(false);
        hung = [...hung, ...more];
        expect(touchingPairs(tree, cat, hung), `${name(tree)}, press ${press + 1}`).toEqual([]);
        expect(hung.length, name(tree)).toBeLessThanOrEqual(cat.ornamentMax);
      }
      // Every tree takes a heavy dressing in mixed sizes: at least three quarters of the most a tree may carry.
      // (Measured with these three kinds: 160 on seven trees, 142 on the 6 ft aluminum tree, where room runs out.)
      expect(hung.length, name(tree)).toBeGreaterThanOrEqual(cat.ornamentMax * 0.75);
      expect(new Set(hung.map((o) => o.size)).size, name(tree)).toBe(3);
      expect(fillCount(tree, hung, cat), name(tree)).toBe(Math.min(Math.round(tree.hangCount * FILL_SHARE), cat.ornamentMax - hung.length));
    }
  });

  it('spreads a fill evenly: nothing bunched, every side of the tree dressed', () => {
    for (const tree of trees) {
      const hung = fillTree(tree, strandOnly(null), cat, [], [ball], fillCount(tree, [], cat), seed);
      let closest = Infinity;
      for (let i = 0; i < hung.length; i += 1) for (let j = i + 1; j < hung.length; j += 1) closest = Math.min(closest, apart(tree, hung[i]!.at, hung[j]!.at));
      // Hang points are 85 mm apart at the least; an even fill leaves more than twice that between any two.
      expect(closest, name(tree)).toBeGreaterThan(HANG_MIN_GAP * 2.5);
      const quarters = [0, 0, 0, 0];
      for (const o of hung) {
        const p = hangPoint(tree, o.at);
        quarters[Math.floor(((Math.atan2(p.z, p.x) + Math.PI) / (Math.PI * 2)) * 4) % 4]! += 1;
      }
      for (const q of quarters) {
        expect(q / hung.length, `${name(tree)} ${quarters.join('/')}`).toBeGreaterThan(0.12);
        expect(q / hung.length, `${name(tree)} ${quarters.join('/')}`).toBeLessThan(0.4);
      }
      // From the lowest branches to the top: each third of the tree's hang points carries some.
      const thirds = [0, 0, 0];
      for (const o of hung) thirds[Math.min(2, Math.floor((o.at / tree.hangCount) * 3))]! += 1;
      for (const t of thirds) expect(t / hung.length, `${name(tree)} ${thirds.join('/')}`).toBeGreaterThan(0.2);
    }
  });

  it('hangs larger ones lower', () => {
    const sizes = cat.ornamentSizes;
    expect(sizes).toEqual(['Small', 'Medium', 'Large']);
    const last = fraser.hangCount - 1;
    expect(gradedSize(fraser, 0, 'Medium', sizes)).toBe('Large');
    expect(gradedSize(fraser, Math.round(last / 2), 'Medium', sizes)).toBe('Medium');
    expect(gradedSize(fraser, last, 'Medium', sizes)).toBe('Small');
    expect(gradedSize(fraser, 0, 'Large', sizes)).toBe('Large');
    expect(gradedSize(fraser, last, 'Large', sizes)).toBe('Medium');
    expect(gradedSize(fraser, 0, 'Small', sizes)).toBe('Medium');
    expect(gradedSize(fraser, last, 'Small', sizes)).toBe('Small');
    expect(gradedSize(fraser, 0, 'Huge', sizes)).toBe('Huge');
    for (const tree of trees) {
      const hung = fillTree(tree, strandOnly(null), cat, [], [ball], fillCount(tree, [], cat), seed);
      const height = (size: string): number => {
        const of = hung.filter((o) => o.size === size);
        expect(of.length, `${name(tree)} ${size}`).toBeGreaterThan(hung.length * 0.15);
        return of.reduce((sum, o) => sum + hangPoint(tree, o.at).y, 0) / of.length;
      };
      expect(height('Large'), name(tree)).toBeLessThan(height('Medium'));
      expect(height('Medium'), name(tree)).toBeLessThan(height('Small'));
      for (const o of hung) expect(o.size, name(tree)).toBe(gradedSize(tree, o.at, ball.size, sizes));
    }
  });

  it('gives each kind its turn, each spread over the whole tree', () => {
    const hung = fillTree(fraser, strandOnly(null), cat, [], mixed, 48, seed);
    expect(hung).toHaveLength(48);
    for (const kind of mixed) {
      const of = hung.filter((o) => o.design === kind.design);
      expect(of, kind.design).toHaveLength(16);
      for (const o of of) expect([o.finish, o.colour]).toEqual([kind.finish, kind.colour]);
      const quarters = new Set(of.map((o) => { const p = hangPoint(fraser, o.at); return Math.floor(((Math.atan2(p.z, p.x) + Math.PI) / (Math.PI * 2)) * 4) % 4; }));
      expect(quarters.size, kind.design).toBe(4);
    }
  });

  it('lands a second fill between the first, and is the same every time', () => {
    const first = fillTree(fraser, strandOnly(null), cat, [], [ball], 49, seed);
    const second = fillTree(fraser, strandOnly(null), cat, first, [mixed[0]!], 49, seed);
    expect(second).toHaveLength(49);
    for (const o of second) for (const x of first) expect(apart(fraser, o.at, x.at)).toBeGreaterThan(HANG_MIN_GAP * 1.2);
    expect(fillTree(fraser, strandOnly(null), cat, [], [ball], 49, seed)).toEqual(first);
    expect(fillTree(fraser, strandOnly(null), cat, first, [mixed[0]!], 49, seed)).toEqual(second);
    // Another seed begins somewhere else on a bare tree.
    expect(fillTree(fraser, strandOnly(null), cat, [], [ball], 49, seed + 1).map((o) => o.at)).not.toEqual(first.map((o) => o.at));
    // Nothing to do, nothing done.
    expect(fillTree(fraser, strandOnly(null), cat, [], [], 10, seed)).toEqual([]);
    expect(fillTree(fraser, strandOnly(null), cat, [], [ball], 0, seed)).toEqual([]);
    // Never past the most a tree may carry.
    expect(fillTree(fraser, strandOnly(null), cat, first, [ball], 500, seed).length).toBeLessThanOrEqual(cat.ornamentMax - first.length);
  });
});

describe('placing, moving and copying one ornament', () => {
  // The two hang points that are closest together on the tree: two large ornaments cannot share them.
  let near: [number, number] = [0, 1];
  let nearest = Infinity;
  for (let i = 0; i < fraser.hangCount; i += 1) {
    for (let j = i + 1; j < fraser.hangCount; j += 1) {
      const a = spaceOf(fraser, { at: i, design: 'Mercury', size: 'Large' }, cat);
      const b = spaceOf(fraser, { at: j, design: 'Mercury', size: 'Large' }, cat);
      if (touching(a, b) && apart(fraser, i, j) < nearest) { nearest = apart(fraser, i, j); near = [i, j]; }
    }
  }
  const large: Kind = { ...ball, size: 'Large' };

  it('hangs on the hang point asked for when it fits there', () => {
    const { design, at } = placeOrnament(bare(), fraser, strandOnly(null), cat, 120, ball);
    expect(at).toBe(120);
    expect(design.ornaments).toEqual([{ ...ball, at: 120 }]);
    expect(nearestFit(fraser, strandOnly(null), cat, [], -5, ball)).toBe(0);
    expect(nearestFit(fraser, strandOnly(null), cat, [], 99999, ball)).toBe(fraser.hangCount - 1);
  });

  it('moves to the nearest hang point where it touches nothing', () => {
    expect(nearest).toBeLessThan(0.1);
    const [a, b] = near;
    const one = placeOrnament(bare(), fraser, strandOnly(null), cat, a, large);
    expect(one.at).toBe(a);
    // A taken hang point, and one where it would touch, are both passed over.
    for (const ask of [a, b]) {
      const two = placeOrnament(one.design, fraser, strandOnly(null), cat, ask, large);
      expect(two.at).not.toBe(a);
      expect(two.at).not.toBe(b);
      expect(two.at).toBeGreaterThanOrEqual(0);
      expect(two.design.ornaments).toHaveLength(2);
      expect(touchingPairs(fraser, cat, two.design.ornaments)).toEqual([]);
      // No nearer hang point would have done.
      for (let i = 0; i < fraser.hangCount; i += 1) {
        if (apart(fraser, ask, i) < apart(fraser, ask, two.at) - 1e-9) expect(fitsAt(fraser, strandOnly(null), cat, one.design.ornaments, { ...large, at: i }), `hang point ${i}`).toBe(false);
      }
    }
    // A small one fits where a large one does not.
    expect(fitsAt(fraser, strandOnly(null), cat, one.design.ornaments, { ...large, at: b })).toBe(false);
    expect(fitsAt(fraser, strandOnly(null), cat, one.design.ornaments, { ...ball, size: 'Small', at: b })).toBe(true);
    expect(fitsAt(fraser, strandOnly(null), cat, one.design.ornaments, { ...ball, at: -1 })).toBe(false);
    expect(fitsAt(fraser, strandOnly(null), cat, one.design.ornaments, { ...ball, at: fraser.hangCount })).toBe(false);
    expect(fitsAt(fraser, strandOnly(null), cat, one.design.ornaments, { ...ball, at: 1.5 })).toBe(false);
  });

  it('moves an ornament, counting its own place as free', () => {
    const [a, b] = near;
    const start = placeOrnament(bare(), fraser, strandOnly(null), cat, a, large).design;
    // To the hang point next to its own, which only its old self was in the way of.
    const moved = moveOrnament(start, fraser, strandOnly(null), cat, a, b);
    expect(moved.at).toBe(b);
    expect(moved.design.ornaments).toEqual([{ ...large, at: b }]);
    expect(start.ornaments).toEqual([{ ...large, at: a }]);
    // Onto itself: nothing changes.
    const same = moveOrnament(start, fraser, strandOnly(null), cat, a, a);
    expect(same.at).toBe(a);
    expect(same.design).toBe(start);
    // Nothing hangs there: nothing moves.
    expect(moveOrnament(start, fraser, strandOnly(null), cat, a + 1, 5)).toEqual({ design: start, at: -1 });
    // Across the tree, among others, it lands touching nothing.
    const dressed = fillDesign(start, fraser, strandOnly(null), cat, ball, seed);
    const far = moveOrnament(dressed, fraser, strandOnly(null), cat, a, fraser.hangCount - 1);
    expect(far.at).toBeGreaterThanOrEqual(0);
    expect(far.design.ornaments).toHaveLength(dressed.ornaments.length);
    expect(far.design.ornaments.some((o) => o.at === a)).toBe(false);
    expect(touchingPairs(fraser, cat, far.design.ornaments)).toEqual([]);
  });

  it('copies an ornament to the nearest place that takes it', () => {
    const start = placeOrnament(bare(), fraser, strandOnly(null), cat, 200, large).design;
    const copy = copyOrnament(start, fraser, strandOnly(null), cat, 200);
    expect(copy.at).not.toBe(200);
    expect(copy.design.ornaments).toHaveLength(2);
    expect(copy.design.ornaments.find((o) => o.at === copy.at)).toEqual({ ...large, at: copy.at });
    expect(touchingPairs(fraser, cat, copy.design.ornaments)).toEqual([]);
    expect(apart(fraser, 200, copy.at)).toBeLessThan(0.3);
    expect(copyOrnament(start, fraser, strandOnly(null), cat, 201)).toEqual({ design: start, at: -1 });
  });

  it('fills a design without changing the one it was given, and refuses a full tree', () => {
    const start = bare();
    const filled = fillDesign(start, fraser, strandOnly(null), cat, ball, seed);
    expect(start.ornaments).toEqual([]);
    expect(filled.ornaments).toHaveLength(Math.round(fraser.hangCount * FILL_SHARE));
    expect(filled.ornaments.map((o) => o.at)).toEqual([...filled.ornaments.map((o) => o.at)].sort((x, y) => x - y));
    expect({ ...filled, ornaments: [] }).toEqual(start);
    let full = filled;
    for (let i = 0; i < 12; i += 1) full = fillDesign(full, fraser, strandOnly(null), cat, mixed[i % 3]!, seed);
    expect(full.ornaments).toHaveLength(cat.ornamentMax);
    // Later fills land between the earlier ones, and the design still lists its ornaments from the bottom up.
    expect(full.ornaments.map((o) => o.at)).toEqual([...full.ornaments.map((o) => o.at)].sort((x, y) => x - y));
    expect(touchingPairs(fraser, cat, full.ornaments)).toEqual([]);
    expect(fillDesign(full, fraser, strandOnly(null), cat, ball, seed)).toBe(full);
    expect(placeOrnament(full, fraser, strandOnly(null), cat, 10, ball)).toEqual({ design: full, at: -1 });
    expect(copyOrnament(full, fraser, strandOnly(null), cat, full.ornaments[0]!.at)).toEqual({ design: full, at: -1 });
  });
});
