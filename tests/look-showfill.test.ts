// The motions that fill the tree (the look word `showfill`, a trial that is off: decision (1092), point 5).
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { shownLevel } from '../src/world/lights/motion';

const T = lookSettings.lights.motionTrial;
const F = lookSettings.lights.motionFill;

afterEach(() => {
  setLook('showfill', false);
  setLook('showmotion', false);
});

/** The levels of 400 bulbs along a strand at 60 times a 30th of a second apart (one turn of a motion of 2 seconds). */
function levels(motion: string): number[][] {
  const out: number[][] = [];
  for (let f = 0; f < 60; f += 1) {
    const row: number[] = [];
    for (let i = 0; i < 400; i += 1) row.push(shownLevel(motion, i, i / 400, 10 + f / 30));
    out.push(row);
  }
  return out;
}

describe('the motions that fill the tree', () => {
  it('is a trial that is off, under no word, and off it changes no level', () => {
    expect(LOOK_TRIALS).toContain('showfill');
    expect(LOOK_WITH_ALL).not.toContain('showfill');
    expect(LOOK_KEPT).not.toContain('showfill');
    expect(lookOn('showfill')).toBe(false);
    setLook('showmotion', true);
    const before = ['chase', 'fade', 'twinkle'].map((m) => levels(m));
    setLook('showfill', true);
    setLook('showfill', false);
    expect(['chase', 'fade', 'twinkle'].map((m) => levels(m))).toEqual(before);
    expect(Math.min(...before[0]!.flat())).toBeCloseTo(T.chase.least, 6);
    expect(Math.min(...before[1]!.flat())).toBeCloseTo(T.fade.least, 6);
  });

  it('without the motions that read it changes nothing', () => {
    const before = ['chase', 'fade', 'twinkle'].map((m) => levels(m));
    setLook('showfill', true);
    expect(['chase', 'fade', 'twinkle'].map((m) => levels(m))).toEqual(before);
  });

  it('on, a chase has a wider band and a higher foot, a fade a higher foot, and a twinkle is as it was', () => {
    setLook('showmotion', true);
    const twinkle = levels('twinkle');
    const narrow = levels('chase');
    setLook('showfill', true);
    const chase = levels('chase');
    const fade = levels('fade');
    expect(F.wide).toBeGreaterThan(T.chase.wide);
    expect(F.least).toBeGreaterThan(T.chase.least);
    expect(F.least).toBeGreaterThan(T.fade.least);
    expect(Math.min(...chase.flat())).toBeGreaterThanOrEqual(F.least - 1e-9);
    expect(Math.max(...chase.flat())).toBeGreaterThan(0.99);
    const overHalf = (rows: number[][]): number => rows.flat().filter((k) => k > 0.5).length / rows.flat().length;
    expect(overHalf(chase)).toBeGreaterThan(2 * overHalf(narrow));
    expect(Math.min(...fade.flat())).toBeCloseTo(F.least, 2);
    expect(Math.max(...fade.flat())).toBeCloseTo(1, 6);
    // The motion is still seen: a bulb's level over a turn moves by more than half of the whole.
    for (const rows of [chase, fade]) {
      const bulb = rows.map((row) => row[200]!);
      expect(Math.max(...bulb) - Math.min(...bulb)).toBeGreaterThan(0.5);
    }
    expect(levels('twinkle')).toEqual(twinkle);
  });
});
