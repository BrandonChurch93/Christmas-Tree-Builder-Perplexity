// The cloth drawn out under the gifts (decision (812), point 5 (b); the word seat=cloth, off with no word): the
// word, the cloth as it was without it, every gift whole on the cloth with it, as many triangles, the cloth's own
// sheet not stretched, and the drawn out cloth clear of what stands or lies in the rooms.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import * as exact from '../src/core/exact';
import { setLook } from '../src/core/lookSettings';
import { ROOM_PLANS, inPlan } from '../src/world/rooms/plan';
import { roomSettings } from '../src/world/rooms/roomSettings';
import { growTree, type GrownTree } from '../src/world/tree/grow';
import { giftsOf, type PackedGift } from '../src/world/trim/packing';
import { clothAt, drawsOf, rimAt, skirtRule, skirtShape } from '../src/world/trim/skirt';
import { baseEdge, baseProfile, type Gift } from '../src/world/trim/standin';
import { SEAT_CLOTH_ON, seatBoardsFromAddress, seatCloth, seatClothFromAddress, setSeatCloth, setTrimLook, trimSettings } from '../src/world/trim/trimSettings';

const config = raw as unknown as Config;
const cat = config.catalogue;
const S = trimSettings.skirt;
const TAU = 2 * Math.PI;
let firs: GrownTree[] = [];
const profileOf = (tree: GrownTree) => baseProfile('Linen Skirt', tree);
const standingOf = (tree: GrownTree, count: number): Gift[] =>
  (giftsOf(tree, baseEdge(profileOf(tree)), count, config.seed) as PackedGift[]).filter((g) => !(g.foot! > 0));
const sum = (list: Float32Array): number => {
  let h = 2166136261;
  const bytes = new Uint8Array(list.buffer, list.byteOffset, list.byteLength);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
};
/** Places round a gift's footprint and inside it: the corners, the sides and a grid. */
const placesOf = (g: Gift): [number, number][] => {
  const c = exact.cos(g.turn);
  const s = exact.sin(g.turn);
  const out: [number, number][] = [];
  for (let a = 0; a <= 8; a += 1) {
    for (let b = 0; b <= 8; b += 1) {
      const u = (a / 8 - 0.5) * g.width;
      const v = (b / 8 - 0.5) * g.depth;
      out.push([g.x + u * c + v * s, g.z - u * s + v * c]);
    }
  }
  return out;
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

describe('the cloth drawn out under the gifts', () => {
  it('is off with no word, on by seat=cloth alone, and a hand goes before the address', () => {
    expect(SEAT_CLOTH_ON).toBe(false);
    expect(seatCloth()).toBe(false);
    expect(seatClothFromAddress('?seat=cloth')).toBe(true);
    expect(seatClothFromAddress('?seat=boards')).toBe(false);
    expect(seatClothFromAddress('?look=all')).toBe(false);
    expect(seatBoardsFromAddress('?seat=boards')).toBe(true);
    setSeatCloth(true);
    expect(seatCloth()).toBe(true);
    setSeatCloth(false);
    expect(seatCloth()).toBe(false);
  });

  it('draws nothing with the word off, and with it nothing where no gift stands: the cloth as it was, to the byte', () => {
    for (const tree of firs) {
      const gifts = standingOf(tree, cat.gifts.max);
      setSeatCloth(false);
      expect(skirtRule(profileOf(tree), gifts).draws.length).toBe(0);
      const bare = skirtShape(skirtRule(profileOf(tree)), 0);
      setSeatCloth(true);
      const drawnBare = skirtShape(skirtRule(profileOf(tree)), 0);
      expect(sum(drawnBare.positions)).toBe(sum(bare.positions));
      expect(sum(drawnBare.normals)).toBe(sum(bare.normals));
      expect(sum(drawnBare.cloth)).toBe(sum(bare.cloth));
    }
  });

  it('stands every gift whole on the cloth, the rim past its farthest corner, the cloth flat under it', () => {
    setSeatCloth(true);
    for (const tree of firs) {
      for (let count = 1; count <= cat.gifts.max; count += 1) {
        const gifts = standingOf(tree, count);
        const rule = skirtRule(profileOf(tree), gifts);
        expect(rule.draws.length).toBe(gifts.length);
        for (const g of gifts) {
          for (const [x, z] of placesOf(g)) {
            const r = exact.hypot(x, z);
            const angle = exact.atan2(x, z);
            expect(rimAt(rule, angle) - r).toBeGreaterThanOrEqual(S.seat.past - 1e-9);
            expect(rimAt(rule, angle) - r).toBeLessThan(1);
            expect(clothAt(rule, r, angle)).toBeCloseTo(S.thick, 9);
          }
        }
      }
    }
  });

  it('has as many corners and triangles as the cloth as it was, the same cloth behind the tree, and no ring past the next', () => {
    for (const tree of firs) {
      const gifts = standingOf(tree, cat.gifts.max);
      for (const level of [0, 1, 2] as const) {
        setSeatCloth(false);
        const was = skirtShape(skirtRule(profileOf(tree), gifts), level);
        setSeatCloth(true);
        const rule = skirtRule(profileOf(tree), gifts);
        const now = skirtShape(rule, level);
        expect(now.triangles).toBe(was.triangles);
        expect(now.positions.length).toBe(was.positions.length);
        expect(sum(now.index as unknown as Float32Array)).toBe(sum(was.index as unknown as Float32Array));
        const { rings, spokes } = S.shapes[level];
        let moved = 0;
        for (let j = 0; j <= spokes; j += 1) {
          let last = 0;
          for (let i = 0; i <= rings; i += 1) {
            const o = (i * (spokes + 1) + j) * 3;
            const r = Math.hypot(now.positions[o]!, now.positions[o + 2]!);
            expect(r).toBeGreaterThan(last);
            last = r;
            const same = now.positions[o] === was.positions[o] && now.positions[o + 1] === was.positions[o + 1] && now.positions[o + 2] === was.positions[o + 2];
            if (!same) moved += 1;
            // Behind the tree, more than 2.2 radians from the front, nothing moves.
            if (Math.abs(Math.atan2(was.positions[o]!, was.positions[o + 2]!)) > 2.2) expect(same).toBe(true);
          }
        }
        expect(moved).toBeGreaterThan(0);
      }
    }
  });

  it('does not stretch the cloth\'s own sheet where it lies: a step along a spoke is as long in the sheet as on the floor', () => {
    setSeatCloth(true);
    for (const tree of firs) {
      const gifts = standingOf(tree, 4);
      const s = skirtShape(skirtRule(profileOf(tree), gifts), 0);
      const { rings, spokes } = S.shapes[0];
      let read = 0;
      for (let j = 0; j <= spokes; j += 1) {
        for (let i = 1; i <= rings; i += 1) {
          const a = ((i - 1) * (spokes + 1) + j) * 3;
          const b = (i * (spokes + 1) + j) * 3;
          const ra = Math.hypot(s.positions[a]!, s.positions[a + 2]!);
          const rb = Math.hypot(s.positions[b]!, s.positions[b + 2]!);
          // Past the foot of the part that stands up the cloth lies and its sheet runs as the floor does.
          if (ra < S.foot + 0.01) continue;
          const sheet = Math.hypot(s.cloth[b]!, s.cloth[b + 1]!) - Math.hypot(s.cloth[a]!, s.cloth[a + 1]!);
          expect(Math.abs(sheet - (rb - ra))).toBeLessThan(2e-5);
          read += 1;
        }
      }
      expect(read).toBeGreaterThan(1000);
    }
  });

  it('keeps the drawn out cloth 0.01 m off everything that stands on a room\'s floor, and on what lies there no farther than a box is', () => {
    setSeatCloth(true);
    let most = 0;
    let deepest = 0;
    // What standing thing the cloth comes within 0.01 m of, and where it lies on a lying thing away from any box.
    const near = new Map<string, string>();
    const loose = new Map<string, string>();
    for (const tree of firs) {
      for (let count = 1; count <= cat.gifts.max; count += 1) {
        const gifts = standingOf(tree, count);
        const rule = skirtRule(profileOf(tree), gifts);
        // How far a place lies from the nearest gift's footprint.
        const fromBox = (x: number, z: number): number => {
          let least = Infinity;
          for (const g of gifts) {
            const c = exact.cos(g.turn);
            const sn = exact.sin(g.turn);
            const u = Math.abs((x - g.x) * c - (z - g.z) * sn) - g.width / 2;
            const v = Math.abs((x - g.x) * sn + (z - g.z) * c) - g.depth / 2;
            least = Math.min(least, Math.hypot(Math.max(u, 0), Math.max(v, 0)));
          }
          return least;
        };
        // Whether a corner of a gift stands on a lying thing of a plan.
        const on = new Map<string, boolean>();
        const boxOn = (plan: (typeof ROOM_PLANS)[keyof typeof ROOM_PLANS], b: (typeof plan.boxes)[number]): boolean => {
          const key = `${plan.id}, ${b.name}`;
          const had = on.get(key);
          if (had !== undefined) return had;
          const rug = plan.id === 'living' && b.name === 'rug' ? roomSettings.living.rug : null;
          const turn = rug ? (-rug.turn * Math.PI) / 180 : 0;
          const is = gifts.some((g) =>
            placesOf(g).some(([x, z]) => {
              const [px, , pz] = inPlan(plan, [x, 0, z]);
              const dx = px - b.at[0];
              const dz = pz - b.at[2];
              const across = Math.abs(dx * Math.cos(turn) + dz * Math.sin(turn)) - b.size[0] / 2 - (rug ? rug.fringe : 0);
              const deep = Math.abs(dz * Math.cos(turn) - dx * Math.sin(turn)) - b.size[2] / 2;
              return Math.max(across, deep) < 0;
            }),
          );
          on.set(key, is);
          return is;
        };
        for (let k = 0; k < 720; k += 1) {
          const angle = (k / 720) * TAU - Math.PI;
          const rim = rimAt(rule, angle);
          most = Math.max(most, rim);
          if (rim <= S.reach) continue;
          // Only what is drawn out past the reach is read: inside it the cloth lies where it lay.
          for (let r = S.reach; r <= rim + 1e-9; r += 0.005) {
            const x = exact.sin(angle) * r;
            const z = exact.cos(angle) * r;
            for (const plan of Object.values(ROOM_PLANS)) {
              const [px, , pz] = inPlan(plan, [x, 0, z]);
              const [tx, , tz] = inPlan(plan, [0, 0, 0]);
              for (const b of plan.boxes) {
                if (b.name === 'snowfall') continue;
                // Things on the floor alone: what begins over the cloth's highest wave hangs clear of it.
                if (b.at[1] - b.size[1] / 2 > 0.05) continue;
                // What the trunk itself stands on (a floor, a rug under the tree) carries the cloth as it carries the tree.
                if (Math.abs(tx - b.at[0]) < b.size[0] / 2 && Math.abs(tz - b.at[2]) < b.size[2] / 2) continue;
                // The living room's rug lies turned about its middle, with a fringe past each short end (living.ts).
                const rug = plan.id === 'living' && b.name === 'rug' ? roomSettings.living.rug : null;
                const turn = rug ? (-rug.turn * Math.PI) / 180 : 0;
                const dx = px - b.at[0];
                const dz = pz - b.at[2];
                const across = Math.abs(dx * Math.cos(turn) + dz * Math.sin(turn)) - b.size[0] / 2 - (rug ? rug.fringe : 0);
                const deep = Math.abs(dz * Math.cos(turn) - dx * Math.sin(turn)) - b.size[2] / 2;
                const gap = Math.max(across, deep);
                const what = `${plan.id}, ${b.name}`;
                const where = `${cat.heightsFt[firs.indexOf(tree)]} ft, ${count} gifts, bearing ${angle.toFixed(2)}, ${r.toFixed(2)} m`;
                if (!b.flat) {
                  if (gap < 0.01 && !near.has(what)) near.set(what, where);
                  continue;
                }
                // A thing that lies flat (a rug): where a box stands at its edge or on it, the cloth under the box does too.
                if (gap >= 0) continue;
                deepest = Math.max(deepest, -gap);
                // Where a box itself stands on the lying thing, as the plan lets it, the cloth beside it lies there too.
                if (boxOn(plan, b)) continue;
                if (fromBox(x, z) > S.seat.past + 0.006 && !loose.has(what)) loose.set(what, where);
              }
            }
          }
        }
      }
    }
    expect([...near].map(([a, b]) => `${a}: ${b}`)).toEqual([]);
    expect([...loose].map(([a, b]) => `${a}: ${b}`)).toEqual([]);
    // On a lying thing the cloth goes no deeper than 0.1 m (the little front box of seven or eight stands 0.067 m on the living room's rug).
    expect(deepest).toBeLessThan(0.1);
    // The farthest the rim is drawn: past the reach, and under 1.35 m.
    expect(most).toBeGreaterThan(S.reach);
    expect(most).toBeLessThan(1.35);
  });

  it('reads a gift\'s bearing, the turn it takes up and how far out the cloth lies at its two ends', () => {
    const [d] = drawsOf([{ x: 0, z: 1, width: 0.4, depth: 0.2, height: 0.1, turn: 0 } as Gift]);
    expect(d!.at).toBeCloseTo(0, 12);
    expect(d!.hi).toBeCloseTo(Math.atan2(0.2, 0.9), 12);
    expect(d!.lo).toBeCloseTo(-Math.atan2(0.2, 0.9), 12);
    expect(d!.farLo).toBeCloseTo(d!.farHi, 12);
    expect(d!.farHi).toBeGreaterThan(Math.hypot(0.2, 0.9));
    expect(d!.farHi).toBeLessThan(Math.hypot(0.2, 1.1) + S.seat.past);
    // Straight before the trunk the rim lies past the gift's far side by `past`.
    const rule = skirtRule(profileOf(firs[0]!), [{ x: 0, z: 1, width: 0.4, depth: 0.2, height: 0.1, turn: 0 } as Gift]);
    expect(rule.draws.length).toBe(0);
    setSeatCloth(true);
    const drawn = skirtRule(profileOf(firs[0]!), [{ x: 0, z: 1, width: 0.4, depth: 0.2, height: 0.1, turn: 0 } as Gift]);
    expect(rimAt(drawn, 0)).toBeCloseTo(1.1 + S.seat.past, 12);
  });
});
