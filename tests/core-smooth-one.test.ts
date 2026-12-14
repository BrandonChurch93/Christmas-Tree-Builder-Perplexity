// Row 90, way A: a frame of one sample is smoothed in the finish pass, with no buffer and no pass of its own.
// Holds the rule (src/core/smoothOne.ts) through its twin in plain numbers, and that the renderer makes no
// four-sample buffer at any level and asks for the smoothing only where a frame has one sample.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lookSettings, setSmooth } from '../src/core/lookSettings';
import { SMOOTH_ONE_GLSL, smoothOneAt } from '../src/core/smoothOne';

type Rgb3 = [number, number, number];
const rule = lookSettings.smooth;

/** A picture from a rule for a pixel's light, read between pixels as a graphics card reads it. */
function picture(of: (x: number, y: number) => number): (x: number, y: number) => Rgb3 {
  const px = (x: number, y: number): number => of(x, y);
  return (x, y) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const v = px(x0, y0) * (1 - fx) * (1 - fy) + px(x0 + 1, y0) * fx * (1 - fy) + px(x0, y0 + 1) * (1 - fx) * fy + px(x0 + 1, y0 + 1) * fx * fy;
    return [v, v, v];
  };
}

describe('a one-sample frame smoothed in the finish pass (row 90, way A)', () => {
  it('leaves a flat field and a gentle slope as they are', () => {
    const flat = picture(() => 0.3);
    expect(smoothOneAt(flat, 5, 5, rule)).toEqual([0.3, 0.3, 0.3]);
    const slope = picture((x) => 0.3 + 0.002 * x);
    expect(smoothOneAt(slope, 5, 5, rule)).toEqual(slope(5, 5));
  });

  it('leaves fine grain beside a bright thing alone: a step under the share of the brightest is no edge', () => {
    const grain = picture((x, y) => 4 + ((x + y) % 2 === 0 ? 0.2 : 0));
    expect(smoothOneAt(grain, 6, 6, rule)).toEqual(grain(6, 6));
  });

  it('gives a stair of one pixel a middle step: the pixel at the stair holds light between the two sides', () => {
    // A slanting edge, one pixel up every four across: dark under it, light over it.
    const stair = picture((x, y) => (y > Math.floor(x / 4) ? 0.5 : 0.02));
    let between = 0;
    for (let x = 4; x < 28; x += 1) {
      for (const y of [Math.floor(x / 4), Math.floor(x / 4) + 1]) {
        const [v] = smoothOneAt(stair, x, y, rule);
        expect(v).toBeGreaterThanOrEqual(0.02 - 1e-9);
        expect(v).toBeLessThanOrEqual(0.5 + 1e-9);
        if (v > 0.06 && v < 0.46) between += 1;
      }
    }
    expect(between).toBeGreaterThanOrEqual(12);
    // Two pixels off the edge nothing moves.
    expect(smoothOneAt(stair, 14, 9, rule)).toEqual([0.5, 0.5, 0.5]);
    expect(smoothOneAt(stair, 14, -2, rule)).toEqual([0.02, 0.02, 0.02]);
  });

  it('finds a dark edge as it finds a bright one: brightness is weighed as the eye has it', () => {
    const dark = picture((x, y) => (y > Math.floor(x / 4) ? 0.02 : 0.002));
    const [v] = smoothOneAt(dark, 7, 1, rule);
    expect(v).toBeGreaterThan(0.002);
    expect(v).toBeLessThan(0.02);
  });

  it('keeps a bulb of one pixel over the clip, and adds no light to the picture', () => {
    const bulb = picture((x, y) => (x === 6 && y === 6 ? 60 : 0.01));
    const [core] = smoothOneAt(bulb, 6, 6, rule);
    expect(core).toBeGreaterThan(8);
    expect(core).toBeLessThanOrEqual(60);
    for (const [x, y] of [[5, 6], [7, 6], [6, 5], [6, 7], [5, 5], [7, 7]] as const) {
      expect(smoothOneAt(bulb, x, y, rule)[0]).toBeLessThanOrEqual(60);
    }
  });

  it('is asked for by the renderer only for a frame of one sample, and can be switched off', () => {
    const src = readFileSync(new URL('../src/core/renderer.ts', import.meta.url), 'utf8');
    expect(src).toContain('u.uSmooth!.value = n === 1 && smooth.one ? 1 : 0;');
    expect(src).toContain('if (uSmooth > 0.5) scene = smoothOne(scene);');
    expect(src).toContain('${SMOOTH_ONE_GLSL}');
    expect(SMOOTH_ONE_GLSL).toContain('vec3 smoothOne(vec3 m)');
    expect(lookSettings.smooth.one).toBe(true);
    setSmooth(false);
    expect(lookSettings.smooth.one).toBe(false);
    setSmooth(true);
  });

  it('makes no four-sample buffer at any level: smoothOne is false on a card as in software', () => {
    const src = readFileSync(new URL('../src/core/renderer.ts', import.meta.url), 'utf8');
    expect(src).toContain('this.smoothOne = false;');
    expect(src).not.toContain('this.smoothOne = !this.software');
    // The finish pass reads nothing but the picture and the glow: no new buffer stands behind the smoothing.
    const finish = src.slice(src.indexOf('const FINISH_FRAG'), src.indexOf('const GLOW_LEVELS'));
    expect(finish.match(/uniform sampler2D/g)).toHaveLength(2);
  });
});
