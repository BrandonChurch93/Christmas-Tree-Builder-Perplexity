import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { layKerbStones } from '../src/world/rooms/kerb';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The course of stones in the hearth stone's front and its two ends (src/world/rooms/kerb.ts).
describe('the stones in the hearth stone\'s front and ends', () => {
  const plan = roomPlan('living');
  const slab = plan.boxes.find((b) => b.name === 'hearth slab')!;
  const k = roomSettings.living.stone.slabFace;
  const [long, deep, high] = [slab.size[0], slab.size[2], slab.at[1] + slab.size[1] / 2];
  // The lowest the flags' edge can hang over the course: the face's height less the edge at its thickest.
  const under = (): number => high - k.rim.thick[1];
  const faces = [['front', long, 22], ['left end', deep, 23], ['right end', deep, 24]] as const;

  it('lays 6 stones along the front and 2 along each end, one of the front\'s filling the course', () => {
    const counts = faces.map(([, w, seed]) => layKerbStones(w, k.bed, under, seed, k.stones).length);
    expect(counts).toEqual([6, 2, 2]);
    const fills = faces.map(([, w, seed]) => layKerbStones(w, k.bed, under, seed, k.stones).filter((s) => s.fills).length);
    expect(fills).toEqual([1, 0, 0]);
  });

  it('keeps every joint between two stones inside 0.005 to 0.024 m, as wide at its head as at its foot, and not all upright', () => {
    for (const [name, w, seed] of faces) {
      const stones = layKerbStones(w, k.bed, under, seed, k.stones);
      for (let i = 0; i + 1 < stones.length; i++) {
        const joint = stones[i]!.joint;
        expect(joint, `${name}, joint ${i}`).toBeGreaterThanOrEqual(0.005);
        expect(joint, `${name}, joint ${i}`).toBeLessThanOrEqual(0.024);
        // As laid: the gap between the two stones' outlines is the joint, less what their roughness and their
        // worn corners take or give, at any height.
        const gap = Math.min(...stones[i + 1]!.outline.map((p) => p[0])) - Math.max(...stones[i]!.outline.map((p) => p[0]));
        expect(gap, `${name}, gap ${i}`).toBeGreaterThanOrEqual(joint - Math.abs(stones[i]!.lean) - 2 * k.stones.rough - 1e-9);
        expect(gap, `${name}, gap ${i}`).toBeLessThanOrEqual(joint + 2 * k.stones.rough + 1e-9);
      }
    }
    const front = layKerbStones(long, k.bed, under, 22, k.stones);
    const leans = front.slice(0, -1).map((s) => s.lean);
    expect(leans.some((l) => l === 0)).toBe(true);
    expect(leans.some((l) => l !== 0)).toBe(true);
    for (const l of leans) expect(Math.abs(l)).toBeLessThanOrEqual(k.stones.slant);
  });

  it('keeps every stone inside its face: along it, over the bed under it and under the edge over it, and no higher than the rule says', () => {
    for (const [name, w, seed] of faces) {
      for (const stone of layKerbStones(w, k.bed, under, seed, k.stones)) {
        for (const p of stone.outline) {
          expect(p[0], `${name}, stone ${stone.id}`).toBeGreaterThanOrEqual(0);
          expect(p[0], `${name}, stone ${stone.id}`).toBeLessThanOrEqual(w);
          expect(p[1], `${name}, stone ${stone.id}`).toBeGreaterThanOrEqual(k.bed[0] - 1e-9);
          expect(p[1], `${name}, stone ${stone.id}`).toBeLessThanOrEqual(under() - (stone.fills ? 0 : k.bed[1]) + 1e-9);
        }
        expect(stone.high, `${name}, stone ${stone.id}`).toBeLessThanOrEqual((stone.fills ? k.stones.fills : k.stones.high[1]) + 1e-9);
      }
    }
  });

  it('builds them inside the slab\'s box along it and up it, standing out past its front and its ends no further than the flags\' edge may', () => {
    const room = buildLivingRoom(plan);
    let stones: THREE.Mesh | undefined;
    room.group.traverse((o) => { if (o.name === 'fieldstones') stones = o as THREE.Mesh; });
    const at = stones!.geometry.getAttribute('position');
    const nm = stones!.geometry.getAttribute('normal');
    const lo = [slab.at[0] - long / 2, slab.at[2] - deep / 2];
    const hi = [slab.at[0] + long / 2, slab.at[2] + deep / 2];
    const most = k.rim.over[1] + k.rim.wander;
    let found = 0;
    for (let t = 0; t < at.count; t += 3) {
      const corners = [t, t + 1, t + 2].map((i) => [at.getX(i) + plan.tree[0], at.getY(i), at.getZ(i) + plan.tree[1]]);
      // The course's stones and mortar: below the edge at its thinnest, past the box's front or one of its ends,
      // and before the chimney's own stones, which stand behind the slab's back.
      const past = (p: number[]): number => Math.max(p[2]! - hi[1]!, lo[0]! - p[0]!, p[0]! - hi[0]!);
      if (!corners.every((p) => p[1]! < high - k.rim.thick[0] - 1e-6 && past(p) > 1e-6 && p[2]! > lo[1]! - 1e-6)) continue;
      found += 1;
      for (const p of corners) {
        expect(p[1]!).toBeGreaterThanOrEqual(0);
        expect(p[0]!).toBeGreaterThanOrEqual(lo[0]! - most - 1e-6);
        expect(p[0]!).toBeLessThanOrEqual(hi[0]! + most + 1e-6);
        expect(p[2]!).toBeLessThanOrEqual(hi[1]! + most + 1e-6);
      }
      // A normal says where its face looks: none of these looks back into the slab.
      for (const i of [t, t + 1, t + 2]) {
        const n = [nm.getX(i), nm.getY(i), nm.getZ(i)];
        const outward = corners[0]![2]! > hi[1]! ? n[2]! : corners[0]![0]! < lo[0]! ? -n[0]! : n[0]!;
        expect(outward).toBeGreaterThan(-1e-6);
      }
    }
    expect(found).toBeGreaterThan(1500);
    room.dispose();
  });

  it('lays the same stones on a second build', () => {
    for (const [, w, seed] of faces) {
      expect(layKerbStones(w, k.bed, under, seed, k.stones)).toEqual(layKerbStones(w, k.bed, under, seed, k.stones));
    }
    const mesh = (): Float32Array => {
      const room = buildLivingRoom(plan);
      let stones: THREE.Mesh | undefined;
      room.group.traverse((o) => { if (o.name === 'fieldstones') stones = o as THREE.Mesh; });
      const list = Float32Array.from(stones!.geometry.getAttribute('position').array as Float32Array);
      room.dispose();
      return list;
    };
    const [first, second] = [mesh(), mesh()];
    expect(first.length).toBe(second.length);
    let differ = 0;
    for (let i = 0; i < first.length; i++) if (first[i] !== second[i]) differ += 1;
    expect(differ).toBe(0);
  });
});
