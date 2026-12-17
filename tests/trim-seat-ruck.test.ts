// One low ruck and soft folds over the drawn out cloth (decision (1066), point 4 (2); the word seat=cloth, off with
// no word): none with the word off or with no room told; with both, one ruck in the bow's flank and a fold through
// each gap and in the other flank; no number drawn for them; flat under every gift, nothing at the hem, nothing
// near a thing that lies on the room's floor; the cloth behind the tree as it was, to the bit.
// The numbers are BY RULE and are not sat in a picture: this holds what the rule promises, not how it looks.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import * as exact from '../src/core/exact';
import { setLook } from '../src/core/lookSettings';
import { ROOM_PLANS, inWorld } from '../src/world/rooms/plan';
import { growTree, type GrownTree } from '../src/world/tree/grow';
import { giftsOf, type PackedGift } from '../src/world/trim/packing';
import { freeFloor, lyingGap } from '../src/world/trim/seatRoom';
import { clothAt, rimAt, skirtRule, skirtShape, type SkirtRule } from '../src/world/trim/skirt';
import { baseEdge, baseProfile, type Gift } from '../src/world/trim/standin';
import { setSeatCloth, setTrimLook, trimSettings } from '../src/world/trim/trimSettings';

const config = raw as unknown as Config;
const cat = config.catalogue;
const S = trimSettings.skirt;
const B = S.seat;
const TAU = 2 * Math.PI;
let firs: GrownTree[] = [];
const profileOf = (tree: GrownTree) => baseProfile('Linen Skirt', tree);
const standingOf = (tree: GrownTree, count: number): Gift[] =>
  (giftsOf(tree, baseEdge(profileOf(tree)), count, config.seed) as PackedGift[]).filter((g) => !(g.foot! > 0));
/** The same cloth with neither ruck nor fold. */
const bareOf = (rule: SkirtRule): SkirtRule => ({ ...rule, relief: [] });
/** Every case: a fir, so many gifts, a room. */
const cases = (): { tree: GrownTree; ft: number; count: number; room: string; gifts: Gift[] }[] => {
  const list = [];
  for (const tree of firs) {
    for (let count = 1; count <= cat.gifts.max; count += 1) {
      for (const room of Object.keys(ROOM_PLANS)) list.push({ tree, ft: cat.heightsFt[firs.indexOf(tree)]!, count, room, gifts: standingOf(tree, count) });
    }
  }
  return list;
};
/** What the ruck and the folds add over a whole cloth, on spokes one degree apart and rings 0.01 m apart: the most, and where. */
const addedOver = (rule: SkirtRule, each?: (r: number, angle: number, added: number) => void): { most: number; r: number; angle: number } => {
  const bare = bareOf(rule);
  const found = { most: 0, r: 0, angle: 0 };
  for (let k = 0; k < 360; k += 1) {
    const angle = (k / 360) * TAU - Math.PI;
    const rim = rimAt(rule, angle);
    for (let r = S.hole + 0.005; r <= rim; r += 0.01) {
      const added = clothAt(rule, r, angle, rim) - clothAt(bare, r, angle, rim);
      each?.(r, angle, added);
      if (added > found.most) Object.assign(found, { most: added, r, angle });
    }
  }
  return found;
};

beforeAll(() => {
  setLook('fraser', true);
  setTrimLook(true);
  firs = cat.heightsFt.map((ft) => growTree('fraser', ft, config.seed));
});
afterEach(() => setSeatCloth(null));
afterAll(() => {
  setLook('fraser', false);
  setTrimLook(null);
});

describe('the ruck and the soft folds of the drawn out cloth', () => {
  it('has neither with the word off, nor with the word and no room told', () => {
    for (const c of cases()) {
      expect(skirtRule(profileOf(c.tree), c.gifts, undefined, freeFloor(c.room)).relief, `${c.ft} ft, ${c.count}, ${c.room}, no word`).toEqual([]);
    }
    setSeatCloth(true);
    for (const c of cases()) {
      expect(skirtRule(profileOf(c.tree), c.gifts).relief, `${c.ft} ft, ${c.count}, no room`).toEqual([]);
    }
    // No gift on the floor: nothing is drawn out, so there is nothing to lay a ruck on.
    expect(skirtRule(profileOf(firs[0]!), [], undefined, freeFloor('living')).relief).toEqual([]);
  });

  it('has one ruck, as the settings have it, and a fold for each gap between the gifts and one for the other flank', () => {
    setSeatCloth(true);
    for (const c of cases()) {
      const rule = skirtRule(profileOf(c.tree), c.gifts, undefined, freeFloor(c.room));
      const where = `${c.ft} ft, ${c.count} gifts, ${c.room}`;
      const rucks = rule.relief.filter((g) => g.depth === B.ruck.high);
      const folds = rule.relief.filter((g) => g.depth === B.soft.high);
      expect(rucks.length, where).toBe(1);
      expect(rucks.length + folds.length, where).toBe(rule.relief.length);
      expect(rucks[0]!.half, where).toBe(B.ruck.half);
      expect(rucks[0]!.wide, where).toBe(B.ruck.wide);
      // A fold where the cloth is drawn out too little is left out: so no more than the gifts, and one at the least
      // while two gifts stand.
      expect(folds.length, where).toBeLessThanOrEqual(c.gifts.length);
      if (c.gifts.length >= 2) expect(folds.length, where).toBeGreaterThanOrEqual(1);
      for (const g of rule.relief) {
        // Each lies on the drawn out part: past the rim's least as it lay, inside the drawn rim; and its way is a step of one.
        const r = exact.hypot(g.x, g.z);
        const angle = exact.atan2(g.x, g.z);
        expect(r, where).toBeGreaterThan(S.reach - S.rim.in);
        expect(r, where).toBeLessThan(rimAt(rule, angle));
        expect(exact.hypot(g.alongX, g.alongZ), where).toBeCloseTo(1, 12);
        expect(g.half, where).toBeGreaterThan(0.04);
        expect(g.half, where).toBeLessThan(0.5);
      }
      // The ruck is turned `lean` from lying across its spoke, its end toward the gifts the farther out.
      const k = rucks[0]!;
      const angle = exact.atan2(k.x, k.z);
      expect(k.alongX * exact.sin(angle) + k.alongZ * exact.cos(angle), where).toBeCloseTo(exact.sin(B.ruck.lean), 12);
      expect(k.alongX * exact.cos(angle) - k.alongZ * exact.sin(angle), where).toBeCloseTo(exact.cos(B.ruck.lean), 12);
    }
  });

  it('draws no number for them: the folds, the wrinkles, the waves, the rumple and the cut are the cloth\'s as it was', () => {
    setSeatCloth(true);
    for (const c of cases().filter((c) => c.room === 'living')) {
      const { relief: _with, free: _room, ...told } = skirtRule(profileOf(c.tree), c.gifts, undefined, freeFloor(c.room));
      const { relief: _none, free: _no, ...asked } = skirtRule(profileOf(c.tree), c.gifts);
      expect(told, `${c.ft} ft, ${c.count} gifts`).toEqual(asked);
    }
  });

  it('stands as high as asked where nothing presses it, and nowhere higher than the ruck and a fold together', () => {
    setSeatCloth(true);
    let least = Infinity;
    for (const c of cases()) {
      const rule = skirtRule(profileOf(c.tree), c.gifts, undefined, freeFloor(c.room));
      const found = addedOver(rule, (r, angle, added) => {
        // Never under the cloth as it was, never over the two together.
        if (added < 0 || added > B.ruck.high + B.soft.high) throw new Error(`${c.ft} ft, ${c.count} gifts, ${c.room}: ${added} m added at ${r.toFixed(2)} m, bearing ${angle.toFixed(2)}`);
      });
      least = Math.min(least, found.most);
      // In every room, with any gifts, something of the ruck is seen: 0.006 m at the least (the rug may press it).
      expect(found.most, `${c.ft} ft, ${c.count} gifts, ${c.room}`).toBeGreaterThan(0.006);
    }
    // The first view (7.5 ft, four gifts, the living room): the ruck stands whole, within a tenth, off the rug and the gifts.
    const tree = firs[cat.heightsFt.indexOf(7.5)]!;
    const first = skirtRule(profileOf(tree), standingOf(tree, 4), undefined, freeFloor('living'));
    const found = addedOver(first);
    expect(found.most).toBeGreaterThan(0.9 * B.ruck.high);
    expect(found.most).toBeLessThanOrEqual(B.ruck.high + B.soft.high);
    // It lies to the left of the gifts as the lens sees them (a bearing under 0) and on the drawn out part.
    expect(found.angle).toBeLessThan(-0.3);
    expect(found.r).toBeGreaterThan(S.reach);
    expect(least).toBeGreaterThan(0.006);
  });

  it('lies flat under every gift, has nothing at the hem and nothing behind the tree', () => {
    setSeatCloth(true);
    for (const c of cases()) {
      const rule = skirtRule(profileOf(c.tree), c.gifts, undefined, freeFloor(c.room));
      const bare = bareOf(rule);
      const where = `${c.ft} ft, ${c.count} gifts, ${c.room}`;
      for (const g of c.gifts) {
        const cos = exact.cos(g.turn);
        const sin = exact.sin(g.turn);
        for (let a = 0; a <= 8; a += 1) {
          for (let b = 0; b <= 8; b += 1) {
            const u = (a / 8 - 0.5) * g.width;
            const v = (b / 8 - 0.5) * g.depth;
            const x = g.x + u * cos + v * sin;
            const z = g.z - u * sin + v * cos;
            expect(clothAt(rule, exact.hypot(x, z), exact.atan2(x, z)), where).toBeCloseTo(S.thick, 9);
          }
        }
      }
      for (let k = 0; k < 720; k += 1) {
        const angle = (k / 720) * TAU - Math.PI;
        const rim = rimAt(rule, angle);
        // The hem: the last `hem` of every spoke is the cloth as it was, to the bit.
        for (const r of [rim, rim - 0.005, rim - 0.01, rim - B.relief.hem + 1e-6]) {
          expect(clothAt(rule, r, angle, rim), `${where}, hem, bearing ${angle.toFixed(2)}`).toBe(clothAt(bare, r, angle, rim));
        }
        // Behind the tree (more than a quarter turn and the bow's reach from straight before it): the cloth as it was.
        if (Math.abs(angle) > Math.PI / 2 + B.flat + B.turn) {
          for (let r = S.hole + 0.005; r <= rim; r += 0.02) {
            expect(clothAt(rule, r, angle, rim), `${where}, behind, bearing ${angle.toFixed(2)}`).toBe(clothAt(bare, r, angle, rim));
          }
        }
      }
    }
  });

  it('has nothing within `off` of a thing that lies on the room\'s floor, by the plan\'s own box', () => {
    setSeatCloth(true);
    // Every room names a lying thing, and the gap is read in the plan's measure: 0 or less on it, Infinity with none.
    for (const [id, plan] of Object.entries(ROOM_PLANS)) {
      const free = freeFloor(id)!;
      expect(free.lying.length, id).toBe(plan.boxes.filter((b) => b.flat === true).length);
      for (const b of free.lying) {
        // At the thing's own middle the place lies as deep in it as half its lesser side; just past a side, outside.
        const [x, , z] = inWorld(plan, [b.x, 0, b.z]);
        expect(lyingGap(free, x, z), `${id}, ${b.name}`).toBeCloseTo(-Math.min(b.halfWidth, b.halfDepth), 9);
        const [ox, , oz] = inWorld(plan, [b.x + b.halfWidth + 0.25, 0, b.z]);
        expect(lyingGap(free, ox, oz), `${id}, ${b.name}`).toBeCloseTo(0.25, 9);
      }
      expect(lyingGap({ ...free, lying: [] }, 0.9, 0.9)).toBe(Infinity);
    }
    let near = 0;
    for (const c of cases()) {
      const free = freeFloor(c.room)!;
      const rule = skirtRule(profileOf(c.tree), c.gifts, undefined, free);
      addedOver(rule, (r, angle, added) => {
        const gap = lyingGap(free, exact.sin(angle) * r, exact.cos(angle) * r);
        if (gap > B.relief.off) return;
        near += 1;
        if (added !== 0) throw new Error(`${c.ft} ft, ${c.count} gifts, ${c.room}: ${added} m added ${gap.toFixed(3)} m from a lying thing, at ${r.toFixed(2)} m, bearing ${angle.toFixed(2)}`);
      });
    }
    // The cloth does come that near a lying thing (the living room's rug), so the reading above is of something.
    expect(near).toBeGreaterThan(100);
  });

  it('keeps as many corners and triangles, and moves no corner but upward', () => {
    setSeatCloth(true);
    const tree = firs[cat.heightsFt.indexOf(7.5)]!;
    const gifts = standingOf(tree, 4);
    const rule = skirtRule(profileOf(tree), gifts, undefined, freeFloor('living'));
    for (const level of [0, 1, 2] as const) {
      const now = skirtShape(rule, level);
      const was = skirtShape(bareOf(rule), level);
      expect(now.triangles).toBe(was.triangles);
      expect(now.positions.length).toBe(was.positions.length);
      let raised = 0;
      for (let i = 0; i < now.positions.length; i += 3) {
        expect(now.positions[i]).toBe(was.positions[i]);
        expect(now.positions[i + 2]).toBe(was.positions[i + 2]);
        expect(now.positions[i + 1]!).toBeGreaterThanOrEqual(was.positions[i + 1]!);
        if (now.positions[i + 1]! > was.positions[i + 1]! + 0.004) raised += 1;
      }
      // The ruck is told by the mesh at every one of the three shapes: some corners stand 0.004 m higher.
      expect(raised, `shape ${level}`).toBeGreaterThan(4);
    }
  });
});
