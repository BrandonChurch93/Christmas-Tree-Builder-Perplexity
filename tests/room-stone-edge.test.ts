import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The chimney's stones with their edge rounded (stone.rounded, Decisions (362) and (364)): a wall stone's front
// keeps its planes and falls only over its last centimetres to the rim, the mortar is lighter and the measured
// face's fine relief is stronger. The word off gives the mesh and the light as they stood at c9f4a25.
describe('the stones\' rounded edge', () => {
  const plan = roomPlan('living');
  const word = roomSettings.living.stone.rounded as { on: boolean };
  const read = (on: boolean): { high: number[]; low: number[]; box: THREE.Box3; bed: number; look: number[]; unit: number; triangles: number; draws: number } => {
    const was = word.on;
    word.on = on;
    try {
      const room = buildLivingRoom(plan);
      let stones: THREE.Mesh | undefined;
      room.group.traverse((o) => { if (o.name === 'fieldstones') stones = o as THREE.Mesh; });
      let unit = 0;
      const sums = (): number[] => {
        const at = stones!.geometry.getAttribute('position'), nm = stones!.geometry.getAttribute('normal');
        let a = 0, n = 0;
        for (let i = 0; i < at.count * 3; i++) { a += (at.array[i] as number) * ((i % 7) + 1); n += (nm.array[i] as number) * ((i % 5) + 1); }
        for (let i = 0; i < nm.count; i++) {
          const l = Math.sqrt(nm.getX(i) * nm.getX(i) + nm.getY(i) * nm.getY(i) + nm.getZ(i) * nm.getZ(i));
          if (!(Math.abs(l - 1) < 1e-4)) unit += 1;
        }
        return [at.count, a, n];
      };
      const high = sums();
      stones!.geometry.computeBoundingBox();
      const box = stones!.geometry.boundingBox!.clone();
      const triangles = room.triangles, draws = room.drawCalls;
      room.setQuality('low');
      const low = sums();
      const u = (stones!.material as THREE.ShaderMaterial).uniforms;
      const look = u.uStoneLook!.value as THREE.Vector4;
      const out = { high, low, box, bed: u.uBedLight!.value as number, look: [look.x, look.y, look.z, look.w], unit, triangles, draws };
      room.dispose();
      return out;
    } finally {
      word.on = was;
    }
  };

  it('stands on, with its measures as they were drawn and opened', () => {
    expect(roomSettings.living.stone.rounded).toEqual({ on: true, in: [0.012, 0.018], drop: [0.003, 0.006], foot: 0.4, bedLight: 0.7, relief: 2 });
    // What the word off goes back to is not moved.
    expect(roomSettings.living.stone.bedLight).toBe(0.45);
    expect(roomSettings.living.stone.map.relief).toBe(1);
    expect(roomSettings.living.stone.front.foot).toBe(0.3);
  });

  it('off, is the mesh and the light as they stood: the same corners, places and normals at both forms', () => {
    const off = read(false);
    expect(off.high[0]).toBe(56844);
    expect(off.high[1]).toBeCloseTo(-181751.08066536952, 6);
    expect(off.high[2]).toBeCloseTo(77534.65667817791, 6);
    expect(off.low[0]).toBe(39246);
    expect(off.low[1]).toBeCloseTo(-142555.75400312664, 6);
    expect(off.low[2]).toBeCloseTo(66717.17054054092, 6);
    expect(off.bed).toBe(0.45);
    expect(off.look).toEqual([0.65, 1, 1, 4]);
  });

  it('on, adds one arc to each piece of a wall stone\'s rim in the same draws, and gives the mortar and the relief their own', () => {
    const on = read(true), off = read(false);
    expect(on.high[0]).toBe(67419);
    expect(on.high[1]).toBeCloseTo(-194848.71095187264, 6);
    expect(on.high[2]).toBeCloseTo(102647.26752359595, 6);
    expect(on.low[0]).toBe(49809);
    expect(on.low[1]).toBeCloseTo(-155515.08503011707, 6);
    expect(on.low[2]).toBeCloseTo(90511.4411583152, 6);
    expect(on.draws).toBe(off.draws);
    // The room's count grows by what the mesh does, and by no more than an eighth of the room.
    expect(on.triangles - off.triangles).toBe((on.high[0]! - off.high[0]!) / 3);
    expect(on.triangles - off.triangles).toBe(3525);
    expect(on.bed).toBe(0.7);
    expect(on.look).toEqual([0.65, 1, 2, 4]);
    expect(on.unit).toBe(0);
    expect(off.unit).toBe(0);
  });

  it('only lets the edge fall: no stone stands further out of the wall or wider than it did', () => {
    const on = read(true), off = read(false);
    for (const k of ['x', 'y', 'z'] as const) {
      expect(on.box.min[k]).toBeGreaterThanOrEqual(off.box.min[k] - 1e-6);
      expect(on.box.max[k]).toBeLessThanOrEqual(off.box.max[k] + 1e-6);
      // And the mesh covers the same ground to the millimetre.
      expect(Math.abs(on.box.min[k] - off.box.min[k])).toBeLessThan(0.001);
      expect(Math.abs(on.box.max[k] - off.box.max[k])).toBeLessThan(0.001);
    }
  });
});
