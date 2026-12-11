import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { MAX_HANG_POINT } from '../src/app/design';
import {
  HANG_FLOATS,
  HANG_MIN_GAP,
  LIMB_FLOATS,
  SPECIES_RULES,
  TWIG_FLOATS,
  growTree,
  hangPoint,
  nearestFreeHang,
  reachAt,
  treeBytes,
  type GrownTree,
} from '../src/world/tree/grow';

const cat = config.catalogue;
const every: [string, number, GrownTree][] = [];
for (const s of cat.species) for (const h of cat.heightsFt) every.push([s.id, h, growTree(s.id, h, config.seed)]);

/** The width of a tree as grown: twice the farthest any branch end is from the trunk. */
function widthOf(tree: GrownTree): number {
  let far = 0;
  for (let i = 0; i < tree.limbCount; i += 1) far = Math.max(far, Math.hypot(tree.limbs[i * LIMB_FLOATS + 3]!, tree.limbs[i * LIMB_FLOATS + 5]!));
  return far * 2;
}

describe('the tree grower', () => {
  it('has a rule for every species in the catalogue', () => {
    expect(Object.keys(SPECIES_RULES).sort()).toEqual(cat.species.map((s) => s.id).sort());
  });

  it('grows the same tree twice, byte for byte', () => {
    for (const [species, heightFt, tree] of every) {
      const again = growTree(species, heightFt, config.seed);
      expect(Buffer.from(treeBytes(again)).equals(Buffer.from(treeBytes(tree))), `${species} ${heightFt}`).toBe(true);
    }
  });

  it('grows another tree from another seed', () => {
    const a = treeBytes(growTree('fraser', 7.5, config.seed));
    const b = treeBytes(growTree('fraser', 7.5, config.seed + 1));
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(false);
  });

  it('grows a Fraser fir for a species nobody knows', () => {
    expect(growTree('palm', 7.5, config.seed).species).toBe('fraser');
  });

  it('is the height it says, in metres', () => {
    for (const [species, heightFt, tree] of every) {
      expect(tree.height, `${species} ${heightFt}`).toBeCloseTo(heightFt * 0.3048, 6);
      // The trunk is the first limb and runs from the floor to the tip.
      expect(Array.from(tree.limbs.slice(0, 6)).map((v) => Number(v.toFixed(4))), species).toEqual([0, 0, 0, 0, Number(tree.height.toFixed(4)), 0]);
    }
  });

  it('is as wide as the brief says: firs and the spruce about 1.3 to 1.5 m, the aluminum tree narrower', () => {
    for (const [species, heightFt, tree] of every) {
      const width = widthOf(tree);
      if (species === 'aluminum') {
        expect(width, `${species} ${heightFt}`).toBeGreaterThan(0.8);
        expect(width, `${species} ${heightFt}`).toBeLessThan(1.25);
      } else {
        expect(width, `${species} ${heightFt}`).toBeGreaterThan(1.2);
        expect(width, `${species} ${heightFt}`).toBeLessThan(1.6);
      }
    }
  });

  it('has more than a thousand twigs on a Fraser fir and a spruce, and plain numbers everywhere', () => {
    for (const [species, heightFt, tree] of every) {
      const label = `${species} ${heightFt}`;
      expect(tree.limbs.length, label).toBe(tree.limbCount * LIMB_FLOATS);
      expect(tree.twigs.length, label).toBe(tree.twigCount * TWIG_FLOATS);
      expect(tree.hangs.length, label).toBe(tree.hangCount * HANG_FLOATS);
      for (const list of [tree.limbs, tree.twigs, tree.hangs]) expect(list.every((v) => Number.isFinite(v)), label).toBe(true);
      if (species !== 'aluminum' && species !== 'noble') expect(tree.twigCount, label).toBeGreaterThan(1000);
      expect(tree.twigCount, label).toBeLessThan(9000);
      // Every twig direction is one unit long.
      for (let i = 0; i < tree.twigCount; i += 97) {
        const o = i * TWIG_FLOATS;
        expect(Math.hypot(tree.twigs[o + 3]!, tree.twigs[o + 4]!, tree.twigs[o + 5]!), label).toBeCloseTo(1, 5);
      }
      expect(tree.standIn, label).toBe(true);
    }
  });
});

describe('the grown trees today', () => {
  // Limbs, twigs and hang points of each tree, grown from the project seed.
  // A saved design names its ornaments' places by hang point number. If these counts change, the trees have
  // changed, and designs saved before may show their ornaments in other places. Change them on purpose only.
  const today: [string, number, number, number, number][] = [
    ['fraser', 6, 659, 1211, 266],
    ['fraser', 7.5, 925, 1844, 405],
    ['noble', 6, 583, 920, 242],
    ['noble', 7.5, 799, 1361, 365],
    ['spruce', 6, 683, 1193, 293],
    ['spruce', 7.5, 903, 1720, 423],
    ['aluminum', 6, 99, 860, 238],
    ['aluminum', 7.5, 121, 1144, 348],
  ];

  it('have not changed', () => {
    expect(every.map(([species, heightFt, tree]) => [species, heightFt, tree.limbCount, tree.twigCount, tree.hangCount])).toEqual(today);
  });
});

describe('hang points', () => {
  it('are enough on every tree for the most ornaments a design may carry, and few enough for a share code', () => {
    for (const [species, heightFt, tree] of every) {
      expect(tree.hangCount, `${species} ${heightFt}`).toBeGreaterThanOrEqual(Math.ceil(cat.ornamentMax * 1.2));
      expect(tree.hangCount, `${species} ${heightFt}`).toBeLessThanOrEqual(MAX_HANG_POINT + 1);
    }
  });

  it('are never closer than the gap, so two small ornaments side by side cannot touch', () => {
    const small = 0.05;
    expect(HANG_MIN_GAP).toBeGreaterThan(small);
    for (const [species, heightFt, tree] of every) {
      let nearest = Infinity;
      for (let i = 0; i < tree.hangCount; i += 1) {
        const a = hangPoint(tree, i);
        for (let j = i + 1; j < tree.hangCount; j += 1) {
          const b = hangPoint(tree, j);
          nearest = Math.min(nearest, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
        }
      }
      // Stored as 32-bit floats, so allow a hair under the gap.
      expect(nearest, `${species} ${heightFt}`).toBeGreaterThanOrEqual(HANG_MIN_GAP - 1e-5);
    }
  });

  it('carry a clear radius that is half the way to the nearest other one', () => {
    const tree = every[1]![2];
    for (let i = 0; i < tree.hangCount; i += 23) {
      const a = hangPoint(tree, i);
      let nearest = Infinity;
      for (let j = 0; j < tree.hangCount; j += 1) {
        if (j === i) continue;
        const b = hangPoint(tree, j);
        nearest = Math.min(nearest, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
      }
      expect(a.clear).toBeCloseTo(Math.min(0.12, nearest / 2), 5);
    }
  });

  it('sit inside the tree, above the floor', () => {
    for (const [species, heightFt, tree] of every) {
      const width = widthOf(tree);
      for (let i = 0; i < tree.hangCount; i += 1) {
        const p = hangPoint(tree, i);
        expect(p.y, `${species} ${heightFt} #${i}`).toBeGreaterThan(0.05);
        expect(p.y, `${species} ${heightFt} #${i}`).toBeLessThan(tree.height);
        expect(Math.hypot(p.x, p.z), `${species} ${heightFt} #${i}`).toBeLessThanOrEqual(width / 2 + 1e-6);
      }
    }
  });

  it('are numbered from the bottom of the tree to the top', () => {
    for (const [species, heightFt, tree] of every) {
      const first = hangPoint(tree, 0).y;
      const last = hangPoint(tree, tree.hangCount - 1).y;
      expect(last - first, `${species} ${heightFt}`).toBeGreaterThan(tree.height * 0.5);
      let drops = 0;
      for (let i = 1; i < tree.hangCount; i += 1) if (hangPoint(tree, i).y < hangPoint(tree, i - 1).y - 0.12) drops += 1;
      expect(drops, `${species} ${heightFt}`).toBe(0);
    }
  });

  it('give the nearest free place on the tree itself', () => {
    const tree = every[1]![2];
    expect(nearestFreeHang(tree, 40, new Set())).toBe(40);
    const near = nearestFreeHang(tree, 40, new Set([40]));
    expect(near).not.toBe(40);
    const a = hangPoint(tree, 40);
    const b = hangPoint(tree, near);
    const distance = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    for (let i = 0; i < tree.hangCount; i += 1) {
      if (i === 40) continue;
      const p = hangPoint(tree, i);
      expect(Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z)).toBeGreaterThanOrEqual(distance - 1e-9);
    }
    const all = new Set(Array.from({ length: tree.hangCount }, (_, i) => i));
    expect(nearestFreeHang(tree, 40, all)).toBe(-1);
    // A number beyond the tree counts from its last hang point.
    expect(nearestFreeHang(tree, 99999, new Set())).toBe(tree.hangCount - 1);
  });
});

describe('the outline', () => {
  it('is widest at the lowest whorl and closes at the tip', () => {
    for (const [species, heightFt, tree] of every) {
      const label = `${species} ${heightFt}`;
      expect(reachAt(tree, tree.lowest), label).toBeCloseTo(tree.reach, 6);
      expect(reachAt(tree, tree.height), label).toBeCloseTo(0, 6);
      expect(reachAt(tree, tree.height + 0.01), label).toBe(0);
      expect(reachAt(tree, 0), label).toBe(0);
      let last = Infinity;
      for (let y = tree.lowest; y <= tree.height; y += 0.05) {
        const r = reachAt(tree, y);
        expect(r, label).toBeLessThanOrEqual(last);
        last = r;
      }
    }
  });
});
