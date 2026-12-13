// How the forked Fraser fir chooses its hang points (src/world/tree/grow.ts; kit/REQUESTS.md, row 97): the places
// with the most free air before a ball first, and beside each point the mark of what stands before a ball there.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import * as exact from '../src/core/exact';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { ornamentSettings } from '../src/world/ornaments/ornamentSettings';
import { ORNAMENT_WIDTH } from '../src/world/ornaments/standin';
import { firBetween } from '../src/world/tree/between';
import { growTree, HANG_BEFORE_FLOATS, HANG_DROP, HANG_FLOATS, HANG_MIN_GAP, hangBeforeAt, hangPoint, hangSeat, reachAt, treeBytes, TWIG_FLOATS, type GrownTree } from '../src/world/tree/grow';

const pick = lookSettings.fraser.hangPick as { on: boolean };
const HEIGHTS = [6, 7.5] as const;
/** The fewest hang points a tree may offer at each height. */
const FLOOR: Record<number, number> = { 6: 266, 7.5: 405 };

/** The real fir with the choice on, and the same fir with it off. */
const fir = new Map<number, { on: GrownTree; off: GrownTree }>();

beforeAll(() => {
  setLook('fraser', true);
  for (const ft of HEIGHTS) {
    const on = growTree('fraser', ft, config.seed);
    pick.on = false;
    const off = growTree('fraser', ft, config.seed);
    pick.on = true;
    fir.set(ft, { on, off });
  }
  setLook('fraser', false);
});
afterAll(() => {
  pick.on = true;
  setLook('fraser', false);
});

describe('the hang points of the forked fir', () => {
  it('judges with the widths the balls have', () => {
    expect(lookSettings.fraser.hangPick.widths).toEqual([ORNAMENT_WIDTH.Small, ORNAMENT_WIDTH.Medium, ORNAMENT_WIDTH.Large]);
    expect(lookSettings.fraser.hangPick.widths[lookSettings.fraser.hangPick.judge]).toBe(ORNAMENT_WIDTH.Medium);
  });

  it.each(HEIGHTS)('offers no fewer than the floor and no fewer than before at %s ft', (ft) => {
    const { on, off } = fir.get(ft)!;
    expect(on.hangCount).toBeGreaterThanOrEqual(FLOOR[ft]!);
    expect(on.hangCount).toBeGreaterThanOrEqual(off.hangCount);
    expect(on.hangs.length).toBe(on.hangCount * HANG_FLOATS);
  });

  it.each(HEIGHTS)('changes nothing of the tree but its hang points at %s ft', (ft) => {
    const { on, off } = fir.get(ft)!;
    expect(Array.from(on.limbs)).toEqual(Array.from(off.limbs));
    expect(Array.from(on.twigs)).toEqual(Array.from(off.twigs));
    expect(on.height).toBe(off.height);
    expect(off.hangBefore).toBeUndefined();
    expect(Array.from(treeBytes(on))).not.toEqual(Array.from(treeBytes(off)));
  });

  it.each(HEIGHTS)('keeps every two points 85 mm apart and the list from the foot up, round the trunk, at %s ft', (ft) => {
    const { on } = fir.get(ft)!;
    let nearest = Infinity;
    for (let i = 0; i < on.hangCount; i += 1) {
      const a = hangPoint(on, i);
      for (let j = i + 1; j < on.hangCount; j += 1) {
        const b = hangPoint(on, j);
        nearest = Math.min(nearest, exact.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
      }
      if (i === 0) continue;
      const before = hangPoint(on, i - 1);
      const band = Math.floor(a.y / 0.12) - Math.floor(before.y / 0.12);
      expect(band).toBeGreaterThanOrEqual(0);
      // The list was put in order before its numbers were stored as single floats: a hair of slack.
      if (band === 0) expect(exact.atan2(a.z, a.x)).toBeGreaterThanOrEqual(exact.atan2(before.z, before.x) - 1e-6);
    }
    expect(nearest).toBeGreaterThanOrEqual(HANG_MIN_GAP - 1e-6);
  });

  it.each(HEIGHTS)('hangs nothing on the leader, under the crown or near the trunk at %s ft', (ft) => {
    const { on } = fir.get(ft)!;
    const forks = lookSettings.fraser.limbForks;
    for (let i = 0; i < on.hangCount; i += 1) {
      const p = hangPoint(on, i);
      const far = exact.hypot(p.x, p.z);
      expect(p.y).toBeGreaterThanOrEqual(forks.hangAbove * on.height - 1e-6);
      // A point past the smooth outline stands clear of the trunk.
      if (far > reachAt(on, p.y) + 1e-6) expect(far).toBeGreaterThanOrEqual(forks.upper.hangClear - 1e-6);
      expect(p.y).toBeLessThan(0.92 * on.height);
    }
  });

  it.each(HEIGHTS)('keeps beside each point what the door says stands before a ball there at %s ft', (ft) => {
    const { on } = fir.get(ft)!;
    const P = lookSettings.fraser.hangPick;
    expect(on.hangBefore!.length).toBe(on.hangCount * HANG_BEFORE_FLOATS);
    setLook('fraser', true);
    for (let i = 0; i < on.hangCount; i += 1) {
      const p = hangPoint(on, i);
      const far = exact.hypot(p.x, p.z) || 1;
      P.widths.forEach((width, size) => {
        const y = p.y - (width / 2 + P.drop);
        const from: [number, number, number] = [p.x + (p.x / far) * (width / 2), y, p.z + (p.z / far) * (width / 2)];
        const to: [number, number, number] = [p.x + (p.x / far) * P.out, y, p.z + (p.z / far) * P.out];
        const door = firBetween(on, from, to, width / 2, { needles: lookSettings.fraser.needleLength[1] });
        expect(hangBeforeAt(on, i, size)).toEqual({ shoots: Math.min(255, door.shoots), wood: door.wood > 0 });
      });
    }
    setLook('fraser', false);
    expect(hangBeforeAt(on, on.hangCount, 1)).toBeNull();
    expect(hangBeforeAt(on, 0, 3)).toBeNull();
  });

  it.each(HEIGHTS)('carries more free places than before, and in each third of the crown, at %s ft', (ft) => {
    const { on, off } = fir.get(ft)!;
    const P = lookSettings.fraser.hangPick;
    const forks = lookSettings.fraser.limbForks;
    const third = (y: number): number => Math.min(2, Math.max(0, Math.floor((y / on.height - forks.hangAbove) / ((1 - forks.hangAbove) / 3))));
    // The same count on the tree as it was before, by the door.
    setLook('fraser', true);
    const was = [0, 0, 0];
    for (let i = 0; i < off.hangCount; i += 1) {
      const p = hangPoint(off, i);
      const far = exact.hypot(p.x, p.z) || 1;
      const width = P.widths[P.judge]!;
      const y = p.y - (width / 2 + P.drop);
      const door = firBetween(off, [p.x + (p.x / far) * (width / 2), y, p.z + (p.z / far) * (width / 2)], [p.x + (p.x / far) * P.out, y, p.z + (p.z / far) * P.out], width / 2, { needles: lookSettings.fraser.needleLength[1] });
      if (door.shoots <= P.rungs[1]!) was[third(p.y)]! += 1;
    }
    setLook('fraser', false);
    const now = [0, 0, 0];
    for (let i = 0; i < on.hangCount; i += 1) if (hangBeforeAt(on, i, P.judge)!.shoots <= P.rungs[1]!) now[third(hangPoint(on, i).y)]! += 1;
    for (let t = 0; t < 3; t += 1) expect(now[t]).toBeGreaterThan(was[t]!);
    expect(now[0]! + now[1]! + now[2]!).toBeGreaterThanOrEqual(3 * (was[0]! + was[1]! + was[2]!));
  });

  it('seats no hook nearer its shoot\'s free end than a curl and a half of the hook', () => {
    const end = lookSettings.fraser.hangPick.end;
    // The fir's own number stands at or above a curl and a half of the ornaments' hook, a curl being twice its radius.
    expect(end).toBeGreaterThanOrEqual(1.5 * 2 * ornamentSettings.hook.curl - 1e-9);
    for (const ft of HEIGHTS) {
      const { on } = fir.get(ft)!;
      const t = on.twigs;
      let least = Infinity;
      for (let i = 0; i < on.hangCount; i += 1) {
        const p = hangPoint(on, i);
        // The shoot the point hangs under passes straight over it, the hook's drop above: the length of it left past there.
        let off = Infinity;
        let left = 0;
        for (let o = 0; o < t.length; o += TWIG_FLOATS) {
          const length = t[o + 6]!;
          const rx = p.x - t[o]!;
          const ry = p.y + HANG_DROP - t[o + 1]!;
          const rz = p.z - t[o + 2]!;
          const along = Math.min(length, Math.max(0, rx * t[o + 3]! + ry * t[o + 4]! + rz * t[o + 5]!));
          const gap = exact.hypot(rx - t[o + 3]! * along, ry - t[o + 4]! * along, rz - t[o + 5]! * along);
          if (gap < off - 1e-6 || (gap <= off + 1e-6 && length - along > left)) {
            off = Math.min(off, gap);
            left = length - along;
          }
        }
        expect(off, `${ft} ft, point ${i}`).toBeLessThan(0.0005);
        least = Math.min(least, left);
        // The fir hands that seat by name: the hook's drop over the point, with that shoot's way and the length left.
        const seat = hangSeat(on, i);
        expect([seat.x, seat.y - HANG_DROP, seat.z, seat.left, seat.way === null ? 0 : exact.hypot(...seat.way)].map((v) => Number(v!.toFixed(6))), `${ft} ft, seat ${i}`).toEqual([p.x, p.y, p.z, left, 1].map((v) => Number(v.toFixed(6))));
      }
      expect(least, `${ft} ft`).toBeGreaterThanOrEqual(end - 2e-5);
    }
  });

  it('leaves the stand-in tree as it was, with no mark', () => {
    for (const ft of HEIGHTS) {
      const tree = growTree('fraser', ft, config.seed);
      expect(tree.hangCount).toBe(FLOOR[ft]);
      expect(tree.hangBefore).toBeUndefined();
    }
  });

  it('grows the same hang points and the same mark twice', () => {
    setLook('fraser', true);
    const again = growTree('fraser', 6, config.seed);
    setLook('fraser', false);
    expect(Array.from(again.hangs)).toEqual(Array.from(fir.get(6)!.on.hangs));
    expect(Array.from(again.hangBefore!)).toEqual(Array.from(fir.get(6)!.on.hangBefore!));
  });
});
