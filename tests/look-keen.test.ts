// Decision (270), cure (i): a light sharpening in the finish pass, behind the look word keen. Holds the rule
// (src/core/smoothOne.ts, KEEN_GLSL) through its twin in plain numbers, and where the renderer asks for it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { KEEN_GLSL, canvasRatio, keenAt, keenRuleAt } from '../src/core/smoothOne';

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
    expect(src).toContain("(u.uKeen!.value as THREE.Vector3).set(lookOn('keen') && !straight ? keen.strength : 0, keen.white, keen.hold);");
    // After the smoothing of a frame of one sample, where that left the pixel alone (or on every pixel with the
    // trial word keenall, tests/look-keenall.test.ts), and before the halo is added.
    const where = src.indexOf('if (uKeen.x > 0.0 && (scene == read || keenAll(uKeen))) scene = keen(scene, uKeen);');
    expect(where).toBeGreaterThan(0);
    expect(where).toBeGreaterThan(src.indexOf('if (uSmooth > 0.5) scene = smoothOne(scene);'));
    expect(where).toBeLessThan(src.indexOf('if (uHalo > 0.0) col = scene + glow;'));
  });

  it('follows the canvas ratio (decision (294)): the rule as it stands at ratio 1, the dense rule at 2, a straight line between', () => {
    expect(keenRuleAt(K, 1)).toEqual({ strength: K.strength, white: K.white, hold: 0 });
    expect(keenRuleAt(K, 0.75)).toEqual(keenRuleAt(K, 1));
    expect(keenRuleAt(K, Number.NaN)).toEqual(keenRuleAt(K, 1));
    expect(keenRuleAt(K, 2)).toEqual({ strength: K.dense.strength, white: K.dense.white, hold: 1 });
    expect(keenRuleAt(K, 3)).toEqual(keenRuleAt(K, 2));
    const half = keenRuleAt(K, 1.5);
    expect(half.strength).toBeCloseTo((K.strength + K.dense.strength) / 2, 12);
    expect(half.white).toBeCloseTo((K.white + K.dense.white) / 2, 12);
    expect(half.hold).toBe(0.5);
    expect(K.dense.strength).toBeGreaterThan(K.strength);
    expect(K.dense.strength).toBeLessThanOrEqual(1);
    // At ratio 1 no frame moves: the rule with no hold is the plain rule to the last bit, on any picture.
    const any = (x: number, y: number): Rgb3 => [0.05 + 0.3 * ((x * 7 + y * 3) % 5), 0.02 + 0.2 * ((x * 3 + y * 5) % 4), 0.01 + 0.1 * ((x + y * 2) % 3)];
    for (let x = 2; x < 9; x += 1) expect(keenAt(any, x, 4, keenRuleAt(K, 1))).toEqual(keenAt(any, x, 4, { strength: K.strength, white: K.white }));
    // The renderer reads the ratio from the canvas's own width on the page, and the pass takes the three numbers.
    const src = readFileSync(new URL('../src/core/renderer.ts', import.meta.url), 'utf8');
    expect(src).toContain('const keen = keenRuleAt(lookSettings.keen, canvasRatio(this.gl.domElement, this.width));');
    expect(src).toContain('uniform vec3 uKeen;');
    // The hold: the rule's third number (and the same with the trial word keenall, tests/look-keenall.test.ts).
    expect(KEEN_GLSL).toContain('if (hold > 0.0) top = mix(most, vec3(max(most.r, max(most.g, most.b))), hold);');
    expect(KEEN_GLSL).toContain('if (hold > 0.0) seen = mix(seen, max(seen, least), hold);');
  });

  it('reads the ratio from the canvas itself: at 2 the strength for 2, at 1.5 the middle of the line, with no CSS width 0.4 (decision (299))', () => {
    const ruleOf = (canvas: Parameters<typeof canvasRatio>[0], pixels: number) => keenRuleAt(K, canvasRatio(canvas, pixels));
    expect(ruleOf({ clientWidth: 1440 }, 2880)).toEqual({ strength: K.dense.strength, white: K.dense.white, hold: 1 });
    expect(ruleOf({ clientWidth: 1440 }, 2160).strength).toBeCloseTo((K.strength + K.dense.strength) / 2, 12);
    expect(ruleOf({ clientWidth: 1440 }, 2160).white).toBeCloseTo((K.white + K.dense.white) / 2, 12);
    // No laid-out width (a canvas not yet on the page): the width its own style tells.
    expect(ruleOf({ clientWidth: 0, style: { width: '1440px' } }, 2880).strength).toBe(K.dense.strength);
    // No CSS width at all, as in a test, and a canvas with fewer pixels than CSS pixels: the plain rule, 0.4.
    for (const none of [undefined, null, {}, { clientWidth: 0, style: { width: '' } }, { style: {} }]) expect(ruleOf(none, 2880)).toEqual({ strength: 0.4, white: K.white, hold: 0 });
    expect(ruleOf({ clientWidth: 1440 }, 1440).strength).toBe(0.4);
    expect(ruleOf({ clientWidth: 1440 }, 1080).strength).toBe(0.4);
    expect(ruleOf({ clientWidth: 960 }, 2880).strength).toBe(K.dense.strength);
  });

  it('on a dense canvas pushes no pixel darker than the darkest of its five, and still lifts the light stroke', () => {
    const dense = keenRuleAt(K, 2);
    // A dark pixel beside a light stroke: the plain rule darkens it under its neighbours, the dense rule holds it.
    const stroke = grey((x) => (x === 5 ? 0.4 : x === 4 ? 0.08 : 0.1));
    const plain = keenAt(stroke, 4, 5, { strength: dense.strength, white: dense.white })[0];
    expect(plain).toBeLessThan(0.08);
    expect(keenAt(stroke, 4, 5, dense)[0]).toBeCloseTo(0.08, 9);
    // Beside the stroke a pixel that is not the darkest of its five goes no darker than the darkest.
    const slope = grey((x) => (x === 5 ? 0.4 : x === 4 ? 0.1 : 0.09));
    expect(keenAt(slope, 4, 5, dense)[0]).toBeGreaterThanOrEqual(0.09 - 1e-9);
    expect(keenAt(slope, 4, 5, dense)[0]).toBeLessThan(0.1);
    // The stroke itself is lifted, more than at ratio 1.
    expect(keenAt(stroke, 5, 5, dense)[0]).toBeGreaterThan(keenAt(stroke, 5, 5, keenRuleAt(K, 1))[0]);
    // Half way the hold is half: between the plain result and the held one.
    const half = keenAt(stroke, 4, 5, { strength: dense.strength, white: dense.white, hold: 0.5 })[0];
    expect(half).toBeGreaterThan(plain);
    expect(half).toBeLessThan(0.08);
  });

  it('on a dense canvas the bright test reads the brightest of the three colours: an ember bright in red alone is left alone', () => {
    const dense = keenRuleAt(K, 2);
    // Red at the mark, green and blue dark with a fleck: the plain rule sharpens the dark colours, the dense rule none.
    const ember = (x: number, _y: number): Rgb3 => [dense.white, x === 5 ? 0.3 : 0.1, x === 5 ? 0.06 : 0.02];
    const plain = keenAt(ember, 5, 5, { strength: dense.strength, white: dense.white });
    expect(plain[1]).toBeGreaterThan(0.3);
    expect(keenAt(ember, 5, 5, dense)).toEqual([dense.white, 0.3, 0.06]);
    // A green needle far under the mark is sharpened as before.
    const needle = (x: number, _y: number): Rgb3 => (x === 5 ? [0.05, 0.2, 0.04] : [0.02, 0.06, 0.02]);
    expect(keenAt(needle, 5, 5, dense)[1]).toBeGreaterThan(0.2);
  });
});
