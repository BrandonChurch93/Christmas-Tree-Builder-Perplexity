import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { growTree, trunkNear, type GrownTree } from '../src/world/tree/grow';

const config = raw as unknown as Config;
const cat = config.catalogue;
const trees: GrownTree[] = cat.species.flatMap((s) => cat.heightsFt.map((h) => growTree(s.id, h, config.seed)));
const name = (t: GrownTree): string => `${t.species} ${t.heightFt} ft`;
const room = (x: number, z: number, bottom: number, top: number, radius: number) => ({ x, z, top, bottom, radius });
/** The trunk's radius at a height, worked out here from its two ends and not by the function under test. */
const thickAt = (t: GrownTree, y: number): number => t.limbs[6] + (t.limbs[7] - t.limbs[6]) * (y / t.limbs[4]);
const R = 0.045;
const AIR = 0.006;
const MM = 0.001;

describe('the trunk measured against an upright room', () => {
  it('the trunk is the first limb: a pole on the y axis from the floor to the tip, thick end down', () => {
    for (const t of trees) {
      expect(Array.from(t.limbs.slice(0, 4)), name(t)).toEqual([0, 0, 0, 0]);
      expect(t.limbs[4], name(t)).toBeCloseTo(t.height, 5);
      expect(t.limbs[5], name(t)).toBe(0);
      expect(t.limbs[6], name(t)).toBeGreaterThan(t.limbs[7]);
      expect(t.limbs[7], name(t)).toBeGreaterThan(0);
    }
  });

  it('a room is near when its side is closer to the skin of the trunk than the air asked, whichever way round', () => {
    for (const t of trees) {
      const edge = thickAt(t, 0.5 - AIR) + R + AIR;
      expect(trunkNear(t, room(edge + MM, 0, 0.5, 0.6, R), AIR), name(t)).toBe(false);
      expect(trunkNear(t, room(edge - MM, 0, 0.5, 0.6, R), AIR), name(t)).toBe(true);
      expect(trunkNear(t, room(0, -(edge - MM), 0.5, 0.6, R), AIR), name(t)).toBe(true);
      expect(trunkNear(t, room(0, edge + MM, 0.5, 0.6, R), AIR), name(t)).toBe(false);
      const slant = (edge + MM) / Math.SQRT2;
      expect(trunkNear(t, room(-slant, slant, 0.5, 0.6, R), AIR), name(t)).toBe(false);
      const inside = (edge - MM) / Math.SQRT2;
      expect(trunkNear(t, room(-inside, -inside, 0.5, 0.6, R), AIR), name(t)).toBe(true);
    }
  });

  it('the trunk is measured at the lowest height it shares with the room, where it is widest', () => {
    for (const t of trees) {
      const low = thickAt(t, 0.2 - AIR) + R + AIR;
      const high = thickAt(t, 1.5 - AIR) + R + AIR;
      expect(low - high, name(t)).toBeGreaterThan(2 * MM);
      const between = (low + high) / 2;
      expect(trunkNear(t, room(between, 0, 0.2, 1.6, R), AIR), name(t)).toBe(true);
      expect(trunkNear(t, room(between, 0, 1.5, 1.6, R), AIR), name(t)).toBe(false);
    }
  });

  it('more air asked, or a wider room, is near from farther off', () => {
    for (const t of trees) {
      const far = thickAt(t, 0.5) + R + 0.01;
      expect(trunkNear(t, room(far, 0, 0.5, 0.6, R), 0), name(t)).toBe(false);
      expect(trunkNear(t, room(far, 0, 0.5, 0.6, R), 0.02), name(t)).toBe(true);
      expect(trunkNear(t, room(far, 0, 0.5, 0.6, R + 0.02), 0), name(t)).toBe(true);
    }
  });

  it('a room wholly above the tip or wholly under the floor is not near, even on the trunk line', () => {
    for (const t of trees) {
      expect(trunkNear(t, room(0, 0, t.height + 0.05, t.height + 0.1, R), AIR), name(t)).toBe(false);
      expect(trunkNear(t, room(0, 0, -0.2, -0.05, R), AIR), name(t)).toBe(false);
      expect(trunkNear(t, room(0, 0, t.height - 0.05, t.height + 0.1, R), AIR), name(t)).toBe(true);
      expect(trunkNear(t, room(0, 0, -0.1, 0.02, R), AIR), name(t)).toBe(true);
      // Within the air asked of the tip, and of the floor, still counts.
      expect(trunkNear(t, room(0, 0, t.height + AIR / 2, t.height + 0.1, R), AIR), name(t)).toBe(true);
      expect(trunkNear(t, room(0, 0, -0.2, -AIR / 2, R), AIR), name(t)).toBe(true);
    }
  });

  it('a tree with no limbs has no trunk', () => {
    expect(trunkNear({ limbs: new Float32Array(0), limbCount: 0 }, room(0, 0, 0, 1, R), AIR)).toBe(false);
  });
});
