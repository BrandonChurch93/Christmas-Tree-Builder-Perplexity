import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The chimney's stones by level (stone.front.faces): two faces from the joint to a stone's front at high and
// medium, one at low, in the one mesh.
describe('the stones\' mesh by the level the room is told', () => {
  const plan = roomPlan('living');
  const stonesOf = (room: ReturnType<typeof buildLivingRoom>): THREE.Mesh => {
    let stones: THREE.Mesh | undefined;
    room.group.traverse((o) => { if (o.name === 'fieldstones') stones = o as THREE.Mesh; });
    return stones!;
  };
  const counted = (g: THREE.BufferGeometry): number => g.getAttribute('position').count / 3;

  it('says two faces at high and medium and one at low', () => {
    expect(roomSettings.living.stone.front.faces).toEqual({ high: 2, medium: 2, low: 1 });
  });

  it('draws fewer triangles at low in the same mesh and the same draws, and the room\'s count is the mesh\'s', () => {
    const room = buildLivingRoom(plan);
    const stones = stonesOf(room);
    const untold = { geometry: stones.geometry, triangles: room.triangles, drawCalls: room.drawCalls };
    room.setQuality('high');
    expect(stones.geometry).toBe(untold.geometry);
    expect(room.triangles).toBe(untold.triangles);
    room.setQuality('medium');
    expect(stones.geometry).toBe(untold.geometry);
    expect(room.triangles).toBe(untold.triangles);
    room.setQuality('low');
    expect(stonesOf(room)).toBe(stones);
    expect(stones.geometry).not.toBe(untold.geometry);
    expect(room.drawCalls).toBe(untold.drawCalls);
    // Each piece of a stone's outline is two triangles in place of four, so the mesh loses as many as its one
    // faces have, and the room loses what the mesh does.
    const less = counted(untold.geometry) - counted(stones.geometry);
    expect(less).toBeGreaterThan(2000);
    expect(less % 2).toBe(0);
    expect(room.triangles).toBe(untold.triangles - less);
    let meshes = 0;
    room.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes += 1; });
    expect(meshes).toBe(untold.drawCalls);
    // Back at high the first mesh stands again, the same one, not built anew.
    const low = stones.geometry;
    room.setQuality('high');
    expect(stones.geometry).toBe(untold.geometry);
    expect(room.triangles).toBe(untold.triangles);
    room.setQuality('low');
    expect(stones.geometry).toBe(low);
    room.dispose();
  });

  it('keeps every corner that is not a fall to the joint: the hearth stone\'s front and ends are the same corners at both', () => {
    const room = buildLivingRoom(plan);
    const stones = stonesOf(room);
    const two = { at: stones.geometry.getAttribute('position'), nm: stones.geometry.getAttribute('normal'), cl: stones.geometry.getAttribute('color'), uv: stones.geometry.getAttribute('uv'), run: stones.userData.kerb as { from: number; to: number } };
    room.setQuality('low');
    const one = { at: stones.geometry.getAttribute('position'), nm: stones.geometry.getAttribute('normal'), cl: stones.geometry.getAttribute('color'), uv: stones.geometry.getAttribute('uv'), run: stones.userData.kerb as { from: number; to: number } };
    expect(one.run.to - one.run.from).toBe(two.run.to - two.run.from);
    expect(one.run.from % 3).toBe(0);
    expect(one.run.to).toBeLessThanOrEqual(one.at.count);
    let unlike = 0;
    for (let i = 0; i < two.run.to - two.run.from; i++) {
      const a = two.run.from + i, b = one.run.from + i;
      for (const [p, q, size] of [[two.at, one.at, 3], [two.nm, one.nm, 3], [two.cl, one.cl, 3], [two.uv, one.uv, 2]] as const) {
        for (let c = 0; c < size; c++) if (p.array[a * size + c] !== q.array[b * size + c]) unlike += 1;
      }
    }
    expect(unlike).toBe(0);
    room.dispose();
  });

  it('covers the same ground at low: the mesh\'s box is the same and every normal is of length one', () => {
    const room = buildLivingRoom(plan);
    const stones = stonesOf(room);
    stones.geometry.computeBoundingBox();
    const two = stones.geometry.boundingBox!.clone();
    room.setQuality('low');
    stones.geometry.computeBoundingBox();
    const one = stones.geometry.boundingBox!;
    for (const k of ['x', 'y', 'z'] as const) {
      expect(one.min[k]).toBeCloseTo(two.min[k], 6);
      expect(one.max[k]).toBeCloseTo(two.max[k], 6);
    }
    const nm = stones.geometry.getAttribute('normal');
    let off = 0;
    for (let i = 0; i < nm.count; i++) {
      const l = Math.sqrt(nm.getX(i) * nm.getX(i) + nm.getY(i) * nm.getY(i) + nm.getZ(i) * nm.getZ(i));
      if (!(Math.abs(l - 1) < 1e-4)) off += 1;
    }
    expect(off).toBe(0);
    room.dispose();
  });
});
