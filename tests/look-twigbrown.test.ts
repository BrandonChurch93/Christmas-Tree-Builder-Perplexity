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

  it('holds its numbers: red over green as M1, and the blue under the green (decision (844)): the old pin was [1.29, 0.87, 1.24], a maroon under the warm lamp', () => {
    expect(T).toEqual([1.29, 0.87, 0.78]);
    // Red to green rises by M1's share, as it did: M1 measured beside ours, 1.68 over 1.40.
    expect(T[0] / T[1]).toBeGreaterThan((1.68 / 1.4) * 0.97);
    expect(T[0] / T[1]).toBeLessThan((1.68 / 1.4) * 1.25);
    // The stem that is drawn under the word all: the grain has moved its colour before the tint.
    const G = F.grainTrial;
    const moved = F.colour.stem.map((c, k) => c + (G.stem[k]! - c) * G.near);
    const drawn = moved.map((c, k) => c * T[k]!);
    const was = moved.map((c, k) => c * [1.29, 0.87, 1.24][k]!);
    // The fault: the blue stood nearly as high as the green.
    expect(was[2]! / was[1]!).toBeGreaterThan(0.9);
    // The aim of decision (844), point 3: red over green over blue, the green about 0.6 of the red, the blue about 0.35.
    expect(drawn[0]!).toBeGreaterThan(drawn[1]!);
    expect(drawn[1]!).toBeGreaterThan(drawn[2]!);
    expect(drawn[1]! / drawn[0]!).toBeGreaterThan(0.57);
    expect(drawn[1]! / drawn[0]!).toBeLessThan(0.63);
    expect(drawn[2]! / drawn[0]!).toBeGreaterThan(0.32);
    expect(drawn[2]! / drawn[0]!).toBeLessThan(0.38);
    // And the whole no lighter than it was.
    const light = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    expect(light(drawn)).toBeLessThanOrEqual(light(was));
    expect(light(drawn)).toBeGreaterThan(light(was) * 0.95);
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

  it('keeps the stem as light as it was, within a twentieth', () => {
    const light = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    for (const c of [F.colour.stem, F.colour.stemDark]) {
      const on = [c[0] * T[0], c[1] * T[1], c[2] * T[2]];
      expect(light(on) / light(c)).toBeGreaterThan(0.95);
      expect(light(on) / light(c)).toBeLessThan(1.05);
    }
  });
});
