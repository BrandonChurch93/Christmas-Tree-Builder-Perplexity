// Decision (270), cure (i): a light sharpening in the finish pass, behind the look word keen. Holds the rule
// (src/core/smoothOne.ts, KEEN_GLSL) through its twin in plain numbers, and where the renderer asks for it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { KEEN_GLSL, keenAt } from '../src/core/smoothOne';

type Rgb3 = [number, number, number];
const K = lookSettings.keen;
const at = (strength: number) => ({ strength, white: K.white });
const grey = (of: (x: number, y: number) => number) => (x: number, y: number): Rgb3 => [of(x, y), of(x, y), of(x, y)];

describe('the sharpening of the finish pass stands behind the word keen', () => {
  it('is a trial word of the kept list (decision (288)): off with no word, on with its name or with all, at the strength taken', () => {
    expect(LOOK_TRIALS).toContain('keen');
    expect(LOOK_KEPT).not.toContain('keen');
    expect(LOOK_WITH_ALL).toContain('keen');
    expect(lookOn('keen')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('keen')).toBe(true);
    for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
    lookFromAddress('?look=fraser,room,lights');
    expect(lookOn('keen')).toBe(false);
    // The strength the lead took at its first try (decision (288), point 1).
    expect(K.strength).toBe(0.4);
    expect(K.strength).toBeGreaterThan(0);
    expect(K.strength).toBeLessThanOrEqual(1);
    expect(K.white).toBeGreaterThanOrEqual(1);
  });

  it('leaves a flat field as it is, and with no strength leaves any picture as it is to the last bit', () => {
    for (const v of keenAt(grey(() => 0.3), 5, 5, K)) expect(v).toBeCloseTo(0.3, 9);
    const lines = grey((x) => (x % 2 === 0 ? 0.4 : 0.1));
    expect(keenAt(lines, 4, 4, at(0))).toEqual([0.4, 0.4, 0.4]);
  });

  it('lifts a light stroke over its darker ground and darkens the ground beside it, more with more strength', () => {
    const stroke = grey((x) => (x === 5 ? 0.4 : 0.1));
    const on = keenAt(stroke, 5, 5, K)[0];
    const beside = keenAt(stroke, 4, 5, K)[0];
    expect(on).toBeGreaterThan(0.4);
    expect(beside).toBeLessThan(0.1);
    expect(beside).toBeGreaterThan(0);
    expect(keenAt(stroke, 5, 5, at(1))[0]).toBeGreaterThan(on);
    expect(keenAt(stroke, 5, 5, at(K.strength / 2))[0]).toBeLessThan(on);
    // A light sharpening: a stroke of one pixel gains under a half of its light.
    expect(on).toBeLessThan(0.6);
  });

  it('pushes nothing under black: where one of the five is black the pixel stays as it is', () => {
    const gap = grey((x) => (x === 5 ? 0 : 0.2));
    expect(keenAt(gap, 4, 5, at(1))).toEqual([0.2, 0.2, 0.2]);
    expect(keenAt(gap, 5, 5, at(1))).toEqual([0, 0, 0]);
  });

  it('grows no rim round a bulb: a bulb over the bright mark and the needles beside it stay as they are', () => {
    const bulb = grey((x) => (x === 5 ? 400 : 0.2));
    expect(keenAt(bulb, 4, 5, at(1))).toEqual([0.2, 0.2, 0.2]);
    expect(keenAt(bulb, 5, 5, at(1))).toEqual([400, 400, 400]);
    // And under the mark, the nearer the five come to it the less is pulled.
    const lift = (top: number): number => keenAt(grey((x) => (x === 5 ? top : top / 4)), 5, 5, at(1))[0] / top;
    expect(lift(K.white * 0.9)).toBeLessThan(lift(K.white * 0.5));
    expect(lift(K.white * 0.9)).toBeLessThan(1.25);
  });

  it('weighs each colour by itself and the exposure with it', () => {
    const red = (x: number, _y: number): Rgb3 => (x === 5 ? [0.4, 0.1, 0.1] : [0.1, 0.1, 0.1]);
    const out = keenAt(red, 5, 5, K);
    expect(out[0]).toBeGreaterThan(0.4);
    expect(out[1]).toBeCloseTo(0.1, 9);
    const dim = grey((x) => (x === 5 ? 0.04 : 0.01));
    expect(keenAt(dim, 5, 5, K, 10)[0] * 10).toBeCloseTo(keenAt(grey((x) => (x === 5 ? 0.4 : 0.1)), 5, 5, K)[0], 6);
  });

  it('reads the picture four times, and the pass asks for it only with the word, never on a straight finish', () => {
    expect(KEEN_GLSL.match(/texture2D\(tScene/g)!.length).toBe(4);
    const src = readFileSync(new URL('../src/core/renderer.ts', import.meta.url), 'utf8');
    expect(src).toContain('${KEEN_GLSL}');
    expect(src).toContain("(u.uKeen!.value as THREE.Vector2).set(lookOn('keen') && !straight ? lookSettings.keen.strength : 0, lookSettings.keen.white);");
    // After the smoothing of a frame of one sample, where that left the pixel alone, and before the halo is added.
    const where = src.indexOf('if (uKeen.x > 0.0 && scene == read) scene = keen(scene, uKeen);');
    expect(where).toBeGreaterThan(src.indexOf('if (uSmooth > 0.5) scene = smoothOne(scene);'));
    expect(where).toBeLessThan(src.indexOf('if (uHalo > 0.0) col = scene + glow;'));
  });
});
