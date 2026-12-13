import { describe, expect, it } from 'vitest';
import { lookSettings } from '../src/core/lookSettings';
import { BULB_POOL_GLSL, heldOf, poolOf } from '../src/world/lights/pool';
import { growTree } from '../src/world/tree/grow';

const H = lookSettings.lights.pool.held;

describe("the bulbs' light on a surface is held under its most", () => {
  it('lets a dim light through as it is', () => {
    for (const l of [0, 0.01, H.from * 0.5, H.from]) expect(heldOf(l)).toBe(l);
  });

  it('rises with the light, without a step at the mark, and never comes to the most', () => {
    let before = heldOf(H.from);
    for (let l = H.from; l <= 60; l *= 1.07) {
      const now = heldOf(l);
      expect(now).toBeGreaterThanOrEqual(before);
      expect(now).toBeLessThanOrEqual(H.most);
      expect(now).toBeLessThanOrEqual(l);
      before = now;
    }
    // Just over the mark it is still almost what came in: the fall of light keeps its slope there.
    expect(heldOf(H.from * 1.02)).toBeGreaterThan(H.from * 1.019);
    expect(heldOf(1000)).toBeCloseTo(H.most, 6);
  });

  it('stays under what feeds the halo, so a lit needle makes no halo of its own', () => {
    expect(H.from).toBeLessThan(H.most);
    expect(H.most).toBeLessThan(lookSettings.halo.from);
  });

  it("is in the pool's shader piece and among its uniforms, with the names it had", () => {
    expect(BULB_POOL_GLSL).toContain('vec3 bulbHeld(vec3 lit)');
    for (const name of ['int bulbsAt(', 'vec3 bulbFarAt(', 'vec3 bulbGlowAt(']) expect(BULB_POOL_GLSL).toContain(name);
    const pool = poolOf(growTree('fraser', 6, 20261210));
    expect(pool.uniforms.uBulbHeld.value.x).toBe(H.from);
    expect(pool.uniforms.uBulbHeld.value.y).toBe(H.most);
  });
});
