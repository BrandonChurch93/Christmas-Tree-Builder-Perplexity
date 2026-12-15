// The pale glitter (decision (367), point 6): the flake's warm hue turns to white as the ball's colour pales.
import { afterAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ballFragment, lacquerOf } from '../src/world/ornaments/balls';
import { flakeHueFromAddress, flakeHueOn, flakeValueFromAddress, flakeValueOn, ornamentSettings, setFlakeHueLook, setFlakeValueLook } from '../src/world/ornaments/ornamentSettings';

const P = ornamentSettings.glitter.pale;
const HEX: Record<string, string> = { Red: '#B3121E', Burgundy: '#6B1524', Gold: '#C9A24B', Champagne: '#E2CEA5', Silver: '#C5CAD0', Pearl: '#F2EEE6', Forest: '#1F5A3A', Navy: '#1B2A52', 'Ice Blue': '#9CC6DA', Blush: '#E3A3AE' };
/** The lacquer's own saturation, as the program reads it. */
const saturation = (name: string): number => {
  const c = new THREE.Color(HEX[name]!);
  const l = lacquerOf([c.r, c.g, c.b], 'Glitter');
  return 1 - Math.min(...l) / Math.max(...l);
};
/** GLSL's smoothstep. */
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

describe('the pale glitter', () => {
  afterAll(() => { setFlakeHueLook(null); setFlakeValueLook(null); });

  it('is on unless the look word says -flakehue', () => {
    expect(flakeHueFromAddress('')).toBe(true);
    expect(flakeHueFromAddress('?look=all,boughs')).toBe(true);
    expect(flakeHueFromAddress('?look=all,-flakehue')).toBe(false);
    expect(flakeHueFromAddress('?look=-ballgleam')).toBe(true);
    setFlakeHueLook(false);
    expect(flakeHueOn()).toBe(false);
    setFlakeHueLook(true);
    expect(flakeHueOn()).toBe(true);
  });

  it('with the word off draws the flake in its warm hue whatever the colour, as before', () => {
    setFlakeHueLook(false);
    const text = ballFragment();
    expect(text).toContain('vec3 tint = mix(vLacquer, vec3(1.0), uGlitterOf.y) * uGlitterHue.rgb;');
    expect(text).not.toContain('flakeHue');
    expect(text).not.toContain('paleMost');
  });

  it('turns the flake\'s hue to white by the lacquer\'s own saturation, with no uniform more', () => {
    setFlakeHueLook(false);
    const before = ballFragment();
    setFlakeHueLook(true);
    const text = ballFragment();
    expect(text).toContain(`float strong = smoothstep(${P[0]}, ${P[1]}, 1.0 - min(vLacquer.r, min(vLacquer.g, vLacquer.b)) / max(paleMost, 1e-6));`);
    // A strong colour takes the hue itself and no sum that could round it: its picture is the one before.
    expect(text).toContain(`vec3 flakeHue = strong >= 1.0 ? uGlitterHue.rgb : mix(max(mix(vec3(1.0), vLacquer / max(paleMost, 1e-6), ${ornamentSettings.glitter.own}), vec3(0.0)), uGlitterHue.rgb, strong);`);
    expect(text).toContain('vec3 tint = mix(vLacquer, vec3(1.0), uGlitterOf.y) * flakeHue;');
    expect(text).not.toContain('vec3 tint = mix(vLacquer, vec3(1.0), uGlitterOf.y) * uGlitterHue.rgb;');
    const uniforms = (t: string): string[] => t.split('\n').filter((line) => line.startsWith('uniform '));
    expect(uniforms(text)).toEqual(uniforms(before));
    // The first edge stands under the second, and both inside 0..1.
    expect(P[0]).toBeGreaterThan(0);
    expect(P[1]).toBeGreaterThan(P[0]);
    expect(P[1]).toBeLessThan(1);
  });

  it('leaves the catalogue\'s strong colours whole and makes its pale ones white', () => {
    for (const name of ['Red', 'Gold', 'Burgundy', 'Forest', 'Navy']) {
      // Over the second edge by a clear step: no rounding in a card brings it under.
      expect(saturation(name), name).toBeGreaterThan(P[1] + 0.04);
      expect(smooth(P[0], P[1], saturation(name)), name).toBe(1);
    }
    for (const name of ['Silver', 'Pearl', 'Champagne', 'Ice Blue', 'Blush']) {
      expect(saturation(name), name).toBeLessThan(P[0] - 0.03);
      expect(smooth(P[0], P[1], saturation(name)), name).toBe(0);
    }
  });

  it('carries the colour\'s value in the glitter\'s lacquer unless the look word says -flakevalue, the red and the gold not moved', () => {
    expect(flakeValueFromAddress('')).toBe(true);
    expect(flakeValueFromAddress('?look=all,-flakevalue')).toBe(false);
    expect(flakeValueFromAddress('?look=-flakehue')).toBe(true);
    const of = (name: string, finish = 'Glitter'): number[] => { const c = new THREE.Color(HEX[name]!); return lacquerOf([c.r, c.g, c.b], finish); };
    setFlakeValueLook(false);
    expect(flakeValueOn()).toBe(false);
    const before = Object.fromEntries(Object.keys(HEX).map((name) => [name, of(name)]));
    // Without the word a lacquer is its hue alone: the greatest part of each is the gain.
    for (const name of Object.keys(HEX)) if (name !== 'Gold') expect(Math.max(...before[name]!), name).toBeCloseTo(ornamentSettings.glitter.lacquer.gain, 9);
    setFlakeValueLook(true);
    const V = ornamentSettings.glitter.value;
    // The red and the gold are the numbers they were, to the last bit.
    expect(of('Red')).toEqual(before.Red);
    expect(of('Gold')).toEqual(before.Gold);
    const measure = Math.max(...new THREE.Color(V.of).toArray());
    for (const name of Object.keys(HEX)) {
      if (name === 'Red' || name === 'Gold') continue;
      const over = Math.max(...new THREE.Color(HEX[name]!).toArray()) / measure;
      // A colour lighter than the measure is weighed whole; a darker one by the gentler power, and the flake's
      // white share of what the weight takes off comes from each part, never under nothing (decision (436)).
      const weigh = over ** (over < 1 ? V.dark.power : V.power);
      const white = over < 1 ? V.dark.white * (1 - weigh) : 0;
      of(name).forEach((part, k) => expect(part, name).toBeCloseTo(Math.max(0, before[name]![k]! * weigh - white), 9));
      for (const part of of(name)) expect(part, name).toBeGreaterThanOrEqual(0);
    }
    // A dark colour stands under the red and a light one over it; Pearl over Silver.
    const weight = (name: string): number => Math.max(...of(name)) / Math.max(...before[name]!);
    for (const name of ['Burgundy', 'Forest', 'Navy']) {
      expect(weight(name), name).toBeGreaterThan(0.3);
      expect(weight(name), name).toBeLessThan(0.75);
      // The dark lacquer is deeper in its own hue than the unweighed one: its least part falls by more than its greatest.
      expect(Math.min(...of(name)) / Math.max(...of(name)), name).toBeLessThan(Math.min(...before[name]!) / Math.max(...before[name]!));
      // The hue's order of parts is kept.
      const rank = (parts: readonly number[]): number[] => [0, 1, 2].sort((a, b) => parts[a]! - parts[b]!);
      expect(rank(of(name)), name).toEqual(rank(before[name]!));
    }
    expect(weight('Navy')).toBeLessThan(weight('Burgundy'));
    expect(weight('Silver')).toBeGreaterThan(1.1);
    expect(weight('Pearl')).toBeGreaterThan(weight('Silver') + 0.15);
    expect(weight('Pearl')).toBeLessThan(1.5);
    // The power is over zero and the measure is a colour with light in it: no power of a number under zero.
    expect(V.power).toBeGreaterThan(0);
    expect(V.dark.power).toBeGreaterThan(0);
    expect(V.dark.power).toBeLessThanOrEqual(V.power);
    expect(V.dark.white).toBeGreaterThanOrEqual(0);
    expect(measure).toBeGreaterThan(0);
    // No other finish is weighed.
    for (const finish of ['Mirror', 'Satin', 'Mercury']) {
      const on = of('Burgundy', finish);
      setFlakeValueLook(false);
      expect(of('Burgundy', finish)).toEqual(on);
      setFlakeValueLook(true);
    }
  });
});
