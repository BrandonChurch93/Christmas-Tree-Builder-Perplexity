// The twig's brown (the look word `twigbrown`: decisions (808), point 6, and (824), point 5). Kept under
// the word all (decision (831), point 4). With it the stem of a shoot takes the hue of M1's twigs: as warm, with less green.
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook, setTwigTint, twigTint } from '../src/core/lookSettings';

const F = lookSettings.fraser;
const T = F.twigBrown.tint;

afterEach(() => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
  setTwigTint(null);
});

describe('the twig\'s brown stands behind the word twigbrown', () => {
  it('is a trial that the word all switches on (decision (831), point 4), off as the page opens', () => {
    expect(LOOK_TRIALS).toContain('twigbrown');
    expect(LOOK_KEPT).not.toContain('twigbrown');
    expect(LOOK_WITH_ALL).toContain('twigbrown');
    expect(lookOn('twigbrown')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('twigbrown')).toBe(true);
    for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
    lookFromAddress('?look=all,-twigbrown');
    expect(lookOn('twigbrown')).toBe(false);
    expect(lookOn('microglass')).toBe(true);
    for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
    lookFromAddress('?look=all,twigbrown');
    expect(lookOn('twigbrown')).toBe(true);
  });

  it('holds its numbers: a near grey paint that the warm lamp draws a dry brown (decision (849), points 5 to 7)', () => {
    // The pins before: [1.29, 0.87, 1.24] (a maroon under the warm lamp, decision (844)), then [1.29, 0.87, 0.78]
    // (red over green over blue in the paint, the green 0.6 and the blue 0.35 of the red: orange under the lamp).
    expect(T).toEqual([0.75, 0.87, 1.18]);
    // The stem that is drawn under the word all: the grain has moved its colour before the tint.
    const G = F.grainTrial;
    const moved = F.colour.stem.map((c, k) => c + (G.stem[k]! - c) * G.near);
    const drawn = moved.map((c, k) => c * T[k]!);
    const first = moved.map((c, k) => c * [1.29, 0.87, 1.24][k]!);
    const second = moved.map((c, k) => c * [1.29, 0.87, 0.78][k]!);
    // The paint is near grey: no part of it more than an eighth from another. The lamp, not the paint, makes the brown.
    expect(Math.max(...drawn) / Math.min(...drawn)).toBeLessThan(1.125);
    // Its red is far under what stood (the lamp takes the red about twice), its green as it was, its blue between the two before.
    expect(drawn[0]! / second[0]!).toBeLessThan(0.6);
    expect(drawn[1]!).toBeCloseTo(second[1]!, 12);
    expect(drawn[2]!).toBeGreaterThan(second[2]!);
    expect(drawn[2]!).toBeLessThan(first[2]!);
    // And the whole darker than it was, by no more than a sixth: the stem is never the brightest thing beside a lamp.
    const light = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    expect(light(drawn)).toBeLessThan(light(second));
    expect(light(drawn)).toBeGreaterThan(light(first) * (5 / 6));
  });

  it('a page asks its own tint by its address: twigbrown:R:G:B, three numbers from 0 to 4', () => {
    expect(twigTint()).toBe(T);
    lookFromAddress('?look=all,twigbrown:1.2:0.9:0.7');
    expect(lookOn('twigbrown')).toBe(true);
    expect(twigTint()).toEqual([1.2, 0.9, 0.7]);
    // The word by its numbers alone switches it on, whole numbers too.
    for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
    setTwigTint(null);
    lookFromAddress('?look=twigbrown:1:1:1');
    expect(lookOn('twigbrown')).toBe(true);
    expect(twigTint()).toEqual([1, 1, 1]);
    // A word that is not three numbers in range changes nothing: the settings' own tint stands.
    setTwigTint(null);
    for (const bad of ['twigbrown:1.2:0.9', 'twigbrown:a:b:c', 'twigbrown:9:1:1', 'twigbrown:-1:1:1', 'twigbrown:1.2:0.9:0.7:1']) {
      lookFromAddress(`?look=all,${bad}`);
      expect(twigTint()).toBe(T);
    }
    // The word with no numbers, and the word all alone, draw the settings' own.
    lookFromAddress('?look=all,twigbrown');
    expect(twigTint()).toBe(T);
  });

  it('keeps the stem no lighter than it was, and darker by no more than a sixth', () => {
    // The old pin: as light as it was, within a twentieth (0.95 to 1.05). By decision (849), point 6, the stem is
    // darker than the lit needles beside it: the new pin is no lighter than the stem's own colour, and no less than 5/6 of it.
    const light = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    for (const c of [F.colour.stem, F.colour.stemDark]) {
      const on = [c[0] * T[0], c[1] * T[1], c[2] * T[2]];
      expect(light(on) / light(c)).toBeGreaterThan(5 / 6);
      expect(light(on) / light(c)).toBeLessThanOrEqual(1);
    }
  });
});
