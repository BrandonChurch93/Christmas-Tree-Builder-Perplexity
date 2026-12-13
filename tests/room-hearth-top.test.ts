import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The hearth stone's top, read off the stones as built: every flag's top is one flat face that stands a few
// millimetres over the joint's fill, and no flag stands far over its neighbour across a joint. So the top reads as
// one level floor with thin joints, and cannot go back to cushions with gaps between them unseen.
describe('the hearth stone\'s top', () => {
  const plan = roomPlan('living');
  const slab = plan.boxes.find((b) => b.name === 'hearth slab')!;
  const fill = slab.at[1] + slab.size[1] / 2;

  /** Each flag's flat top: its middle and the points of its rim, in the plan's own measure. */
  const flags = (): { middle: number[]; rim: number[][] }[] => {
    const room = buildLivingRoom(plan);
    let stones: THREE.Mesh | undefined;
    room.group.traverse((o) => { if (o.name === 'fieldstones') stones = o as THREE.Mesh; });
    const at = stones!.geometry.getAttribute('position');
    const nm = stones!.geometry.getAttribute('normal');
    const found = new Map<string, { middle: number[]; rim: number[][] }>();
    // A flat top is a fan of triangles about the flag's middle, every corner's normal straight up but for the
    // flag's own small lean. The fall to the joint leans out more and the wall's stones face another way.
    const up = (i: number): boolean => nm.getY(i) > 0.9999;
    for (let t = 0; t < at.count; t += 3) {
      if (!up(t) || !up(t + 1) || !up(t + 2)) continue;
      // The stones are laid in the room's own frame, measured from the trunk, before the room's turn.
      const corner = (i: number): number[] => [at.getX(i) + plan.tree[0], at.getY(i), at.getZ(i) + plan.tree[1]];
      const middle = corner(t + 2);
      const key = middle.map((v) => v.toFixed(6)).join(',');
      const flag = found.get(key) ?? { middle, rim: [] };
      flag.rim.push(corner(t), corner(t + 1));
      found.set(key, flag);
    }
    room.dispose();
    return [...found.values()];
  };

  it('is a floor of flags, each one flat face, its rim no more than 0.006 m over the joint\'s fill', () => {
    const tops = flags();
    expect(tops.length).toBeGreaterThanOrEqual(2);
    let least = Infinity;
    let most = 0;
    for (const flag of tops) {
      // On the slab's top and nowhere else.
      expect(flag.middle[0]).toBeGreaterThan(slab.at[0] - slab.size[0] / 2);
      expect(flag.middle[0]).toBeLessThan(slab.at[0] + slab.size[0] / 2);
      expect(flag.middle[2]).toBeGreaterThan(slab.at[2] - slab.size[2] / 2);
      expect(flag.middle[2]).toBeLessThan(slab.at[2] + slab.size[2] / 2);
      for (const p of flag.rim) {
        least = Math.min(least, p[1]! - fill);
        most = Math.max(most, p[1]! - fill);
      }
      // Flat: the rim lies on one plane (least squares through its points) and the middle on it too.
      const n = flag.rim.length;
      const mx = flag.rim.reduce((a, p) => a + p[0]!, 0) / n;
      const my = flag.rim.reduce((a, p) => a + p[1]!, 0) / n;
      const mz = flag.rim.reduce((a, p) => a + p[2]!, 0) / n;
      let xx = 0, xz = 0, zz = 0, xy = 0, zy = 0;
      for (const p of flag.rim) {
        const dx = p[0]! - mx, dy = p[1]! - my, dz = p[2]! - mz;
        xx += dx * dx; xz += dx * dz; zz += dz * dz; xy += dx * dy; zy += dz * dy;
      }
      const det = xx * zz - xz * xz;
      const sx = (xy * zz - zy * xz) / det;
      const sz = (zy * xx - xy * xz) / det;
      const plane = (p: number[]): number => my + sx * (p[0]! - mx) + sz * (p[2]! - mz);
      for (const p of flag.rim) expect(Math.abs(p[1]! - plane(p))).toBeLessThan(0.0001);
      expect(Math.abs(flag.middle[1]! - plane(flag.middle))).toBeLessThan(0.0005);
      // It lies nearly level: no more than 1 in 100 either way.
      expect(Math.abs(sx)).toBeLessThan(0.01);
      expect(Math.abs(sz)).toBeLessThan(0.01);
    }
    // The fill stands nearly to the tops: every rim is over it, and none by more than 0.006 m.
    expect(least).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(0.006);
  });

  it('steps no more than 0.003 m from one flag to the next across a joint (0.0024 m as built)', () => {
    const tops = flags();
    let pairs = 0;
    let worst = 0;
    for (const a of tops) for (const b of tops) {
      if (a === b) continue;
      for (const p of a.rim) for (const q of b.rim) {
        const dx = p[0]! - q[0]!, dz = p[2]! - q[2]!;
        if (Math.sqrt(dx * dx + dz * dz) < 0.02) {
          pairs += 1;
          worst = Math.max(worst, Math.abs(p[1]! - q[1]!));
        }
      }
    }
    // Rim points of two flags that face each other across a joint, within 0.02 m in the plan.
    expect(pairs).toBeGreaterThan(50);
    expect(worst).toBeLessThanOrEqual(0.003);
    // As built the greatest step is 0.0024 m.
    expect(worst).toBeCloseTo(0.0024, 4);
  });

  it('has an edge past its front and its ends that is a shoulder: it falls outward as its normal says and stands out no further than the settings say', () => {
    const rim = roomSettings.living.stone.slabFace.rim;
    const room = buildLivingRoom(plan);
    let stones: THREE.Mesh | undefined;
    room.group.traverse((o) => { if (o.name === 'fieldstones') stones = o as THREE.Mesh; });
    const at = stones!.geometry.getAttribute('position');
    const nm = stones!.geometry.getAttribute('normal');
    const lo = [slab.at[0] - slab.size[0] / 2, slab.at[2] - slab.size[2] / 2];
    const hi = [slab.at[0] + slab.size[0] / 2, slab.at[2] + slab.size[2] / 2];
    /** How far a point stands out past the slab's box: past its front, or past either end. */
    const past = (p: number[]): number => Math.max(p[2]! - hi[1]!, lo[0]! - p[0]!, p[0]! - hi[0]!);
    let strips = 0;
    let furthest = 0;
    for (let t = 0; t < at.count; t += 3) {
      const corners = [t, t + 1, t + 2].map((i) => [at.getX(i) + plan.tree[0], at.getY(i), at.getZ(i) + plan.tree[1]]);
      // The edge's top: at the level of the slab's top, looking up, and with a corner past the box. The chimney's
      // stones stand behind the slab and none of them looks up.
      if (corners.some((p) => p[1]! < fill || p[2]! < lo[1]! + 0.08) || !corners.some((p) => past(p) > 1e-6)) continue;
      if (nm.getY(t) < 0.99) continue;
      strips += 1;
      // No flag's top: it leans, and the face lies as the normal says.
      const n = [nm.getX(t), nm.getY(t), nm.getZ(t)];
      expect(n[1]!).toBeLessThan(0.9999);
      const [a, b, c] = corners;
      const e1 = [b![0]! - a![0]!, b![1]! - a![1]!, b![2]! - a![2]!];
      const e2 = [c![0]! - a![0]!, c![1]! - a![1]!, c![2]! - a![2]!];
      const g = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
      const l = Math.sqrt(g[0]! * g[0]! + g[1]! * g[1]! + g[2]! * g[2]!);
      for (let i = 0; i < 3; i++) expect(g[i]! / l).toBeCloseTo(n[i]!, 4);
      for (const p of corners) furthest = Math.max(furthest, past(p));
    }
    room.dispose();
    expect(strips).toBeGreaterThan(0);
    // An edge stands out by its flag's own measure and leaves its line by the wander at most.
    expect(furthest).toBeGreaterThanOrEqual(rim.over[0]);
    expect(furthest).toBeLessThanOrEqual(rim.over[1] + rim.wander);
  });
});
