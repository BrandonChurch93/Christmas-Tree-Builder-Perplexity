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

  it('lays 7 stones along the front and 2 along each end, one of the front\'s filling the course', () => {
    const counts = faces.map(([, w, seed]) => layKerbStones(w, k.bed, under, seed, k.stones).length);
    expect(counts).toEqual([7, 2, 2]);
    const fills = faces.map(([, w, seed]) => layKerbStones(w, k.bed, under, seed, k.stones).filter((s) => s.fills).length);
    expect(fills).toEqual([1, 0, 0]);
  });

  it('lays unlike stones: 2 small ones along the front, each between two large ones, and large ones of many lengths and heights', () => {
    const front = layKerbStones(long, k.bed, under, 22, k.stones);
    const small = front.map((s) => s.small);
    expect(small.filter(Boolean).length).toBe(2);
    expect(small[0]).toBe(false);
    expect(small[small.length - 1]).toBe(false);
    for (let i = 1; i + 1 < front.length; i++) if (small[i]) expect(small[i - 1] || small[i + 1]).toBe(false);
    const large = front.filter((s) => !s.small);
    for (const s of front.filter((st) => st.small)) {
      // A small one keeps the length it drew, less what its worn corners and its roughness take.
      expect(s.long).toBeGreaterThanOrEqual(k.stones.small[0] - k.stones.slant - 2 * k.stones.rough);
      expect(s.long).toBeLessThanOrEqual(k.stones.small[1] + k.stones.slant + 2 * k.stones.rough);
      expect(s.fills).toBe(false);
      for (const l of large) expect(l.long).toBeGreaterThan(1.5 * s.long);
    }
    const longs = large.map((s) => s.long);
    expect(Math.max(...longs) - Math.min(...longs)).toBeGreaterThan(0.08);
    const highs = front.filter((s) => !s.fills).map((s) => s.high);
    expect(Math.max(...highs) - Math.min(...highs)).toBeGreaterThan(0.01);
    // The ends are too short for a small one between two large ones.
    for (const [, w, seed] of faces.slice(1)) expect(layKerbStones(w, k.bed, under, seed, k.stones).some((s) => s.small)).toBe(false);
    // No stone leaves more mortar between it and the edge over it than the rule allows.
    for (const [name, w, seed] of faces) {
      for (const s of layKerbStones(w, k.bed, under, seed, k.stones)) {
        expect(under() - Math.max(...s.outline.map((p) => p[1])), `${name}, stone ${s.id}`).toBeLessThanOrEqual(k.stones.over + 1e-9);
      }
    }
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
    // The mesh says which of its corners are the front's and the ends': the chimney's own stones share the mesh,
    // and one of them turns the breast's corner beside the slab's left end.
    const run = stones!.userData.kerb as { from: number; to: number };
    expect(run.from % 3).toBe(0);
    expect(run.to % 3).toBe(0);
    expect(run.to).toBeLessThanOrEqual(at.count);
    expect(run.to - run.from).toBeGreaterThan(3 * 1500);
    let found = 0;
    for (let t = run.from; t < run.to; t += 3) {
      const corners = [t, t + 1, t + 2].map((i) => [at.getX(i) + plan.tree[0], at.getY(i), at.getZ(i) + plan.tree[1]]);
      // Every corner of the front and the ends, the edge's too, lies no lower than the floor, no further behind
      // the slab's back than the edge may stand out, and no further past the box than it may.
      for (const p of corners) {
        expect(p[1]!).toBeGreaterThanOrEqual(0);
        expect(p[2]!).toBeGreaterThanOrEqual(lo[1]! - most - 1e-6);
        expect(p[0]!).toBeGreaterThanOrEqual(lo[0]! - most - 1e-6);
        expect(p[0]!).toBeLessThanOrEqual(hi[0]! + most + 1e-6);
        expect(p[2]!).toBeLessThanOrEqual(hi[1]! + most + 1e-6);
      }
      // The course's stones and mortar: below the edge at its thinnest, past the box's front or one of its ends,
      // and before the slab's back.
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

  it('gives each flag its own edge along the front, with a worn upper corner that looks where it lies', () => {
    const room = buildLivingRoom(plan);
    let stones: THREE.Mesh | undefined;
    room.group.traverse((o) => { if (o.name === 'fieldstones') stones = o as THREE.Mesh; });
    const at = stones!.geometry.getAttribute('position');
    const nm = stones!.geometry.getAttribute('normal');
    const front = slab.at[2] + deep / 2;
    const [from, to] = [slab.at[0] - long / 2, slab.at[0] + long / 2];
    const thick: number[] = [];
    const proud: number[] = [];
    let worn = 0;
    for (let t = 0; t < at.count; t += 3) {
      const corners = [t, t + 1, t + 2].map((i) => [at.getX(i) + plan.tree[0], at.getY(i), at.getZ(i) + plan.tree[1]]);
      if (!corners.every((p) => p[2]! > front + 0.0035 && p[0]! > from && p[0]! < to)) continue;
      const n = [nm.getX(t), nm.getY(t), nm.getZ(t)];
      const [a, b, c] = corners as [number[], number[], number[]];
      const [e1, e2] = [[b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!]];
      const g = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
      const l = Math.sqrt(g[0]! * g[0]! + g[1]! * g[1]! + g[2]! * g[2]!);
      const top = Math.max(...corners.map((p) => p[1]!));
      if (Math.abs(n[1]!) < 1e-6 && n[2]! > 0.7 && top > high - 0.015) {
        // An edge's own front: upright, from its foot to its worn corner.
        thick.push(high - Math.min(...corners.map((p) => p[1]!)));
        proud.push(Math.max(...corners.map((p) => p[2]!)) - front);
      } else if (n[1]! > 0.3 && n[1]! < 0.95 && n[2]! > 0.3 && top > high - 0.015) {
        // Its worn corner: the strip looks up and out, and its normal is the strip's own, turned by nothing.
        worn += 1;
        expect((g[0]! * n[0]! + g[1]! * n[1]! + g[2]! * n[2]!) / l).toBeGreaterThan(0.97);
        for (const p of corners) expect(high + 0.03 - p[1]!).toBeLessThan(0.03 + k.rim.worn[1] + 1e-6);
      }
    }
    expect(worn).toBeGreaterThan(20);
    // Thickness and stand-out cover their rules along the one face: a thin edge and a thick one, a near and a far.
    expect(Math.min(...thick)).toBeGreaterThanOrEqual(k.rim.thick[0] - 1e-6);
    expect(Math.max(...thick)).toBeLessThanOrEqual(k.rim.thick[1] + 1e-6);
    expect(Math.min(...thick)).toBeLessThan(k.rim.thick[0] + 0.3 * (k.rim.thick[1] - k.rim.thick[0]));
    expect(Math.max(...thick)).toBeGreaterThan(k.rim.thick[1] - 0.3 * (k.rim.thick[1] - k.rim.thick[0]));
    expect(Math.min(...proud)).toBeLessThan(k.rim.over[0] + 0.3 * (k.rim.over[1] - k.rim.over[0]));
    expect(Math.max(...proud)).toBeGreaterThan(k.rim.over[1] - 0.3 * (k.rim.over[1] - k.rim.over[0]));
    expect(Math.max(...proud)).toBeLessThanOrEqual(k.rim.over[1] + k.rim.wander + 1e-6);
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
