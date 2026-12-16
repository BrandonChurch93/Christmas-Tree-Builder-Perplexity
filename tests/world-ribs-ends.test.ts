// The ribs' run-out toward the cap (decisions (697), (724) and (731) of Dec 16): the setting is given, the
// quilting's two heights; left out, the ribbed ball is drawn as it was, to the letter; the foot keeps its point.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ballFragment, ballVertex, ribLobe, ribsOwn } from '../src/world/ornaments/balls';
import { ornamentSettings } from '../src/world/ornaments/ornamentSettings';

const R = ornamentSettings.ribs;
const ENDS = [0.85, 0.96] as const;
/** A place of the unit ball at a height, a share of a lobe round from a crease (0: the crease, 0.5: the crest). */
const at = (y: number, lobes: number): [number, number, number] => {
  const waist = Math.sqrt(1 - y * y);
  const turn = (-lobes * 2 * Math.PI) / R.count;
  return [waist * Math.cos(turn), y, waist * Math.sin(turn)];
};
const today = (y: number, lobes: number) => ribLobe(at(y, lobes), R.count, R.deep, R.crease);
const faded = (y: number, lobes: number) => ribLobe(at(y, lobes), R.count, R.deep, R.crease, ENDS);
const givenText = (): string => ribsOwn(ENDS).text;

/** The text of the ribs as it stood before the run-out was written (the cut's head of Dec 16): what is drawn where the setting is left out. */
const TODAY = `
vec3 ribLobe(vec3 unit, float count, vec2 is) {
  float waist = sqrt(max(1.0 - unit.y * unit.y, 0.0));
  // At the very top and foot there is no turn to read: any stands for it, since the lobes are nothing there.
  float t = waist > 1e-6 ? fract(atan(-unit.z, unit.x) * count / 6.2831853) - 0.5 : 0.0;
  float s = 2.0 * abs(t);
  float fall = s < is.y ? s * s : is.y * is.y + is.y * (1.0 - is.y) - is.y * (1.0 - s) * (1.0 - s) / (1.0 - is.y);
  float slope = s < is.y ? 2.0 * s : 2.0 * is.y * (1.0 - s) / (1.0 - is.y);
  float deep = is.x * waist;
  // Inside the round by deep * fall / is.y. Round the ball the turn's own length is the waist; up the ball the
  // creases grow shallow as the waist narrows.
  return vec3(deep * fall / is.y, is.x * slope * sign(t) * count / (3.14159265 * is.y), -is.x * unit.y * fall / is.y);
}
`;

describe("the ribs' run-out toward the cap", () => {
  it('is given, the quilting\'s two heights, and the ball\'s two programs carry it; left out, the drawing is the old one to the letter with nothing more handed to it', () => {
    expect(R.ends).toEqual([0.85, 0.96]);
    expect(R.ends).toEqual([...ornamentSettings.quilt.ends]);
    const own = ribsOwn(R.ends);
    expect(own.text).not.toBe(TODAY);
    expect(ballFragment().includes(own.text)).toBe(true);
    expect(ballVertex().includes(own.text)).toBe(true);
    expect(ballFragment().includes(TODAY)).toBe(false);
    expect(ballVertex().includes(TODAY)).toBe(false);
    const none = ribsOwn(undefined);
    expect(none.text).toBe(TODAY);
    expect(none.uniforms).toEqual({});
    expect(none.text.includes('uRibsEnds')).toBe(false);
    // The settings' own line names the two heights once.
    const text = readFileSync(new URL('../src/world/ornaments/ornamentSettings.ts', import.meta.url), 'utf8');
    expect(text.match(/^  ribs: \{.*\bends: \[0\.85, 0\.96\] as readonly \[number, number\] \| undefined \},$/m)).not.toBeNull();
  });

  it('keeps the foot\'s point: under the middle the lobes are the old ones at every height, to the last digit', () => {
    for (const y of [0, -0.3, -0.5, -0.85, -0.87, -0.905, -0.94, -0.96, -0.98, -0.999]) {
      for (const lobes of [0, 0.1, 0.25, 0.3, 0.5]) {
        const [now, was] = [faded(y, lobes), today(y, lobes)];
        expect([now.inside, now.round, now.up], `${y} ${lobes}`).toEqual([was.inside, was.round, was.up]);
      }
    }
    // The creases there are as deep as they were where the cap's end has none left.
    expect(faded(-0.98, 0).inside).toBeGreaterThan(0.005);
    expect(faded(0.98, 0).inside).toBeCloseTo(0, 12);
    // And the drawing reads the height with its sign: no word of it makes the two ends alike.
    expect(givenText().includes('abs(unit.y)')).toBe(false);
    expect(givenText().includes('sign(unit.y)')).toBe(false);
  });

  it('leaves the lobes as they are under its first height', () => {
    for (const lobes of [0, 0.1, 0.25]) expect(faded(0.5, lobes), `${lobes}`).toEqual(today(0.5, lobes));
  });

  it('leaves plain glass over its second height', () => {
    for (const lobes of [0, 0.1, 0.25]) {
      const lobe = faded(0.98, lobes);
      expect(lobe.inside, `${lobes}`).toBeCloseTo(0, 12);
      expect(lobe.round, `${lobes}`).toBeCloseTo(0, 12);
      expect(lobe.up, `${lobes}`).toBeCloseTo(0, 12);
    }
  });

  it('keeps half of a crease midway between its two heights', () => {
    const lobe = faded(0.905, 0);
    expect(today(0.905, 0).inside).toBeCloseTo(0.0148894, 6);
    expect(lobe.inside).toBeCloseTo(0.0074447, 6);
    expect(lobe.inside / today(0.905, 0).inside).toBeCloseTo(0.5, 12);
    expect(lobe.round).toBeCloseTo(0, 9);
    expect(lobe.up).toBeCloseTo(-0.102212, 5);
  });

  it('tells the slopes its own shape has, up the ball and round it', () => {
    const inside = (lat: number, lobes: number) => faded(Math.sin(lat), lobes).inside;
    for (const y of [0.87, 0.905, 0.94]) {
      const lat = Math.asin(y);
      const waist = Math.cos(lat);
      const step = 1e-6;
      const up = (inside(lat + step, 0.3) - inside(lat - step, 0.3)) / (2 * step);
      // Round the ball: a step of a lobe's share is a step of 2 pi / count round, whose length is the waist's.
      const round = (inside(lat, 0.3 + step) - inside(lat, 0.3 - step)) / (2 * step) / ((2 * Math.PI * waist) / R.count);
      const lobe = faded(y, 0.3);
      expect(lobe.up, `up at ${y}`).toBeCloseTo(up, 5);
      expect(Math.abs(lobe.round), `round at ${y}`).toBeCloseTo(Math.abs(round), 5);
      expect(Math.abs(lobe.round), `the lean at ${y}`).toBeLessThan(Math.abs(today(y, 0.3).round));
    }
  });

  it('runs the same sums in the drawing where it is given, and hands the two heights with them', () => {
    const own = ribsOwn(ENDS);
    for (const line of [
      'uniform vec2 uRibsEnds;',
      'vec3 ribLobe(vec3 unit, float count, vec2 is) {',
      'float fall = s < is.y ? s * s : is.y * is.y + is.y * (1.0 - is.y) - is.y * (1.0 - s) * (1.0 - s) / (1.0 - is.y);',
      'float w = clamp((unit.y - uRibsEnds.x) / (uRibsEnds.y - uRibsEnds.x), 0.0, 1.0);',
      'float keeps = 1.0 - w * w * (3.0 - 2.0 * w);',
      'float fades = -6.0 * w * (1.0 - w) / (uRibsEnds.y - uRibsEnds.x) * waist;',
      'float deep = is.x * waist * keeps;',
      'return vec3(deep * fall / is.y, is.x * keeps * slope * sign(t) * count / (3.14159265 * is.y), is.x * (waist * fades - unit.y * keeps) * fall / is.y);',
    ]) expect(own.text.includes(line), line).toBe(true);
    expect(Object.keys(own.uniforms)).toEqual(['uRibsEnds']);
    expect(own.uniforms.uRibsEnds!.value.toArray()).toEqual([0.85, 0.96]);
  });
});
