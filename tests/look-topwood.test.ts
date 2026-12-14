import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LOOK_WITH_ALL, LOOK_TRIALS, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { growTree } from '../src/world/tree/grow';
import { barkFor } from '../src/world/tree/limbs';

const F = lookSettings.fraser;
const LIGHT = lookSettings.roomLight.living;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', 'shoot', 'topwood'] as const) setLook(word, false);
});

/** What the limbs' drawing is made of: its words, its code and the young wood's colour. */
const bark = (): { defines: Record<string, unknown>; code: string; young: number[] } => {
  const built = barkFor(growTree('fraser', 6, config.seed), LIGHT);
  const m = built.material;
  const found = { defines: { ...m.defines }, code: m.vertexShader + m.fragmentShader, young: (m.uniforms.uYoungWood!.value as THREE.Vector3).toArray() };
  built.dispose();
  return found;
};

describe("the young limb wood at the top in the stem's brown: a trial behind the word topwood", () => {
  it('is a kept trial: off by itself, and switched on by its own name and by the word all', () => {
    expect(LOOK_TRIALS).toContain('topwood');
    expect(LOOK_WITH_ALL).toContain('topwood');
    expect(lookOn('topwood')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('topwood')).toBe(true);
    for (const word of LOOK_WITH_ALL) setLook(word, false);
    expect(lookOn('topwood')).toBe(false);
  });

  it('with the word off draws the limbs as they stood: the pale young wood, a bulb whole on it, and no trace of the word after it was on', () => {
    setLook('fraser', true);
    const before = bark();
    expect(before.defines).toEqual({});
    expect(before.young).toEqual([...F.bark.youngWood]);
    setLook('topwood', true);
    const on = bark();
    setLook('topwood', false);
    expect(bark()).toEqual(before);
    expect(on.code).toBe(before.code);
    expect(on.young).not.toEqual(before.young);
  });

  it("with the word on gives the young wood the twig stem's brown times the tone, and the set share of a bulb's light", () => {
    setLook('fraser', true);
    setLook('topwood', true);
    const on = bark();
    const T = F.topWood;
    on.young.forEach((c, i) => expect(c).toBeCloseTo(F.colour.stem[i]! * T.tone, 6));
    expect(on.defines).toEqual({ YOUNG_POOL: T.pool.toFixed(3) });
    // Darker than the pale wood it stands for, in every channel, and a smaller share of a bulb than the whole.
    on.young.forEach((c, i) => expect(c).toBeLessThan(F.bark.youngWood[i]!));
    expect(T.pool).toBeGreaterThan(0);
    expect(T.pool).toBeLessThan(1);
    expect(T.tone).toBeGreaterThan(0);
    expect(T.tone).toBeLessThanOrEqual(1);
  });

  it("goes before the word shoot's share where both are on, and leaves the word shoot alone as it stood", () => {
    setLook('fraser', true);
    setLook('shoot', true);
    const shoot = bark();
    expect(shoot.defines).toEqual({ YOUNG_POOL: F.shootMake.woodPool.toFixed(3) });
    expect(shoot.young).toEqual([...F.bark.youngWood]);
    setLook('topwood', true);
    expect(bark().defines).toEqual({ YOUNG_POOL: F.topWood.pool.toFixed(3) });
  });
});
