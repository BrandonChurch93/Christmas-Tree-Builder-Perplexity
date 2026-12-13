import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The window's night (roomSettings.living.outside): a line of far trees with tall firs standing out of it, the
// snow on the ground rising to one side, and the haze of the snow in the air in drifts. All by rule on one sheet.
describe('the night outside the window', () => {
  const set = roomSettings.living.outside;
  const withUniform = (room: ReturnType<typeof buildLivingRoom>, name: string): THREE.ShaderMaterial => {
    let found: THREE.ShaderMaterial | undefined;
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && !Array.isArray(m) && m.uniforms && m.uniforms[name]) found = m;
    });
    return found!;
  };

  it('hands the night its trees, its ground and its haze as the settings say them', () => {
    const room = buildLivingRoom(roomPlan('living'));
    const u = withUniform(room, 'uFirs').uniforms;
    expect((u.uHigh!.value as THREE.Vector3).toArray()).toEqual(set.skyHigh);
    expect((u.uLow!.value as THREE.Vector3).toArray()).toEqual(set.skyLow);
    expect((u.uGround!.value as THREE.Vector3).toArray()).toEqual(set.ground);
    expect((u.uTreeLine!.value as THREE.Vector3).toArray()).toEqual([set.trees.line, set.trees.soft, set.trees.dark]);
    expect((u.uFirs!.value as THREE.Vector3[]).map((v) => v.toArray())).toEqual(set.trees.firs);
    expect(u.uBoughs!.value).toBe(set.trees.snow);
    expect((u.uGroundLay!.value as THREE.Vector3).toArray()).toEqual([set.groundLay.left, set.groundLay.right, set.groundLay.soft]);
    expect((u.uHazeLay!.value as THREE.Vector3).toArray()).toEqual([set.haze.high, set.haze.low, set.haze.uneven]);
    expect((u.uHazeGrain!.value as THREE.Vector3).toArray()).toEqual([set.haze.drifts[0], set.haze.drifts[1], set.haze.edge]);
    room.dispose();
  });

  it('stands four firs in the view, over the trees\' line and under the view\'s top edge, the first one in the hero lens\'s window', () => {
    expect(set.trees.firs.length).toBe(4);
    for (const [at, tall, wide] of set.trees.firs) {
      expect(at).toBeGreaterThan(0);
      expect(at).toBeLessThan(1);
      expect(tall).toBeGreaterThan(0);
      expect(set.trees.line + tall).toBeLessThan(1);
      expect(wide).toBeGreaterThan(0.02);
      expect(wide).toBeLessThan(0.15);
    }
    // The hero lens sees the view from 0.27 to 0.56 across (read off a ruled sheet drawn in its place).
    expect(set.trees.firs[0]![0]).toBeGreaterThan(0.27);
    expect(set.trees.firs[0]![0]).toBeLessThan(0.56);
    // The trees' dark is not solid: the snow on the boughs and the falling snow leave some of the night in it.
    expect(set.trees.dark).toBeGreaterThan(0.3);
    expect(set.trees.dark).toBeLessThan(0.9);
    expect(set.trees.snow).toBeGreaterThanOrEqual(0);
    expect(set.trees.snow).toBeLessThan(1);
  });

  it('lays the snow on the ground under the trees\' line, rising to the right', () => {
    expect(set.groundLay.right).toBeGreaterThan(set.groundLay.left);
    expect(set.groundLay.right + set.groundLay.soft).toBeLessThan(set.trees.line);
    expect(set.groundLay.left).toBeGreaterThan(0);
    expect(set.groundLay.soft).toBeGreaterThan(0);
  });

  it('keeps the haze a share: uneven as it is, it never takes all of the night nor less than none', () => {
    const most = Math.max(set.haze.high, set.haze.low) * (1 + set.haze.uneven);
    expect(most).toBeLessThanOrEqual(1);
    expect(set.haze.uneven).toBeGreaterThan(0);
    expect(set.haze.uneven).toBeLessThanOrEqual(1);
    expect(set.haze.edge).toBeGreaterThan(0);
    expect(set.haze.edge).toBeLessThanOrEqual(0.5);
    expect(set.haze.drifts[0]).toBeGreaterThan(0);
    expect(set.haze.drifts[1]).toBeGreaterThan(0);
  });

  it('is a still night: its sheet takes no clock, and draws no more than it did', () => {
    const room = buildLivingRoom(roomPlan('living'));
    const night = withUniform(room, 'uFirs');
    expect(night.fragmentShader).not.toContain('uTime');
    expect(night.uniforms.uTime).toBeUndefined();
    expect(room.drawCalls).toBe(54);
    room.dispose();
  });
});
