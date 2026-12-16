// The twig's brown (the look word `twigbrown`: decisions (808), point 6, and (824), point 5). Kept under
// the word all (decision (831), point 4). With it the stem of a shoot takes the hue of M1's twigs: as warm, with less green.
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';

const F = lookSettings.fraser;
const T = F.twigBrown.tint;

afterEach(() => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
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

  it('holds its numbers: M1 measured beside ours, 1.68 over 1.40 in red to green and 1.93 over 1.64 in green to blue', () => {
    expect(T).toEqual([1.29, 0.87, 1.24]);
    // Red to green rises by M1's share and green to blue falls by it.
    expect(T[0] / T[1]).toBeGreaterThan((1.68 / 1.4) * 0.97);
    expect(T[0] / T[1]).toBeLessThan((1.68 / 1.4) * 1.25);
    expect(T[1] / T[2]).toBeGreaterThan((1.64 / 1.93) * 0.8);
    expect(T[1] / T[2]).toBeLessThan((1.64 / 1.93) * 1.03);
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
