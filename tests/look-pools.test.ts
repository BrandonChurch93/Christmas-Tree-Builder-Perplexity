import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_WITH_ALL, LOOK_TRIALS, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { BULB_POOL_GLSL, poolOf } from '../src/world/lights/pool';
import { setColours } from '../src/world/lights/standin';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;
const P = lookSettings.lights.pool;
const POOLS = lookSettings.lights.pools;

afterEach(() => {
  setLook('fraser', false);
  setLook('lights', false);
  setLook('pools', false);
});

/** The pool of a 6 ft fir with 200 bulbs, drawn once at the given level. */
function drawn(detail: number) {
  setLook('fraser', true);
  setLook('lights', true);
  const tree = growTree('fraser', 6, SEED);
  const pool = poolOf(tree);
  buildBulbs(tree, windStrand(tree, 200, SEED), 'micro', setColours('warm', ''));
  pool.setDetail(detail);
  pool.sync();
  return pool;
}

describe('the pools: a bulb lights the needles near it and the crown between two bulbs stays darker', () => {
  it('is a trial word that is off, and no word of all turns it on', () => {
    expect(LOOK_TRIALS).toContain('pools');
    expect(lookOn('pools')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('pools')).toBe(false);
    for (const word of LOOK_WITH_ALL) setLook(word, false);
    setLook('room', false);
  });

  it('with the word off tells the shaders what it tells today', () => {
    const u = drawn(1).uniforms;
    expect(u.uBulbThin.value).toBe(0);
    expect(u.uBulbPool.value.x).toBe(P.strength);
    expect(u.uFarShape.value.w).toBeCloseTo(P.strength * P.soft * P.soft, 12);
    expect(u.uBulbFar.value.x).toBeCloseTo(1, 6);
  });

  it('with the word on thins the near light by the needles between and holds the far light back', () => {
    const off = drawn(1).uniforms;
    const far = off.uBulbFar.value.x;
    const made = drawn(1).far.made;
    setLook('pools', true);
    const pool = drawn(1);
    const u = pool.uniforms;
    expect(u.uBulbThin.value).toBeCloseTo(1 / POOLS.fade, 9);
    expect(u.uBulbPool.value.x).toBeCloseTo(P.strength * POOLS.strength, 9);
    // The far light is the same picture read at a share; what it holds of one bulb is held back alike.
    expect(u.uBulbFar.value.x).toBeCloseTo(far * POOLS.far, 6);
    expect(u.uFarShape.value.w).toBeCloseTo(P.strength * P.soft * P.soft * POOLS.far, 12);
    expect(pool.far.made).toBe(made);
    // The middle level reads two bulbs of its own and is thinned alike.
    pool.setDetail((P.two + P.four) / 2);
    pool.sync();
    expect(u.uBulbPool.value.w).toBe(2);
    expect(u.uBulbThin.value).toBeCloseTo(1 / POOLS.fade, 9);
    expect(u.uBulbFar.value.x).toBeCloseTo(far * POOLS.far, 6);
  });

  it('changes nothing at the level where a place reads no bulb of its own', () => {
    const off = drawn(P.two / 2).uniforms;
    const before = [off.uBulbThin.value, off.uBulbPool.value.x, off.uFarShape.value.w, off.uBulbFar.value.x];
    setLook('pools', true);
    const on = drawn(P.two / 2).uniforms;
    expect(on.uBulbPool.value.w).toBe(0);
    expect([on.uBulbThin.value, on.uBulbPool.value.x, on.uFarShape.value.w, on.uBulbFar.value.x]).toEqual(before);
  });

  it('is told back when the word goes off again', () => {
    setLook('pools', true);
    const pool = drawn(1);
    setLook('pools', false);
    pool.sync();
    expect(pool.uniforms.uBulbThin.value).toBe(0);
    expect(pool.uniforms.uBulbPool.value.x).toBe(P.strength);
    expect(pool.uniforms.uBulbFar.value.x).toBeCloseTo(1, 6);
  });

  it('thins both readers of the near light in the shader, and only when told to', () => {
    const thinned = BULB_POOL_GLSL.split('if (uBulbThin > 0.0) near *= exp(-sqrt(dd) * uBulbThin);').length - 1;
    expect(thinned).toBe(2);
    expect(BULB_POOL_GLSL).toContain('uniform float uBulbThin;');
    // The far light's picture is made as it was: the word is not read where it is made.
    const source = readFileSync(new URL('../src/world/lights/pool.ts', import.meta.url), 'utf8');
    expect(source.split("lookOn('pools')").length - 1).toBe(1);
  });

  it('keeps its numbers in the look settings: a fade length, a share of the far light and a strength', () => {
    expect(POOLS.fade).toBeGreaterThan(0);
    expect(POOLS.far).toBeGreaterThan(0);
    expect(POOLS.far).toBeLessThanOrEqual(1);
    expect(POOLS.strength).toBeGreaterThanOrEqual(1);
  });
});
