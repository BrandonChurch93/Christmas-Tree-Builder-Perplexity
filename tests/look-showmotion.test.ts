// The motions that read (the look word `showmotion`, a trial that is off: decision (785), point 5).
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { shownLevel as motionLevel } from '../src/world/lights/motion';

const T = lookSettings.lights.motionTrial;

afterEach(() => setLook('showmotion', false));

/** Every level of 400 bulbs along a strand at `frames` times a 30th of a second apart. */
function levels(motion: string, frames: number): number[][] {
  const out: number[][] = [];
  for (let f = 0; f < frames; f += 1) {
    const row: number[] = [];
    for (let i = 0; i < 400; i += 1) row.push(motionLevel(motion, i, i / 400, 10 + f / 30));
    out.push(row);
  }
  return out;
}

describe('the motions that read', () => {
  it('is a trial word that is off, outside the word all, and with it off each motion is the one it was', () => {
    expect(LOOK_TRIALS).toContain('showmotion');
    expect(LOOK_KEPT).not.toContain('showmotion');
    expect(LOOK_WITH_ALL).not.toContain('showmotion');
    expect(lookOn('showmotion')).toBe(false);
    // The numbers the motions had before the word: a fade from 0.3 to 1 in 4 seconds, a chase over bulbs at 0.25, a twinkle not under 0.15.
    expect(motionLevel('fade', 0, 0, 0)).toBeCloseTo(1, 12);
    expect(motionLevel('fade', 0, 0, 2)).toBeCloseTo(0.3, 12);
    expect(motionLevel('chase', 0, 0.5, 0)).toBeCloseTo(0.25, 6);
    expect(motionLevel('chase', 0, 0.5, 1.5)).toBeCloseTo(1, 12);
    expect(Math.min(...levels('twinkle', 120).flat())).toBeGreaterThanOrEqual(0.15 - 1e-9);
    expect(motionLevel('steady', 3, 0.2, 7)).toBe(1);
  });

  it('with the word single bulbs go out and come back in a twinkle', () => {
    setLook('showmotion', true);
    const all = levels('twinkle', 60);
    // At every frame of two seconds some bulbs are out and most burn.
    for (const row of all) {
      const out = row.filter((k) => k <= T.twinkle.least + 0.02).length / row.length;
      expect(out).toBeGreaterThan(0.12);
      expect(out).toBeLessThan(0.45);
      expect(row.filter((k) => k > 0.98).length / row.length).toBeGreaterThan(0.4);
    }
    // Within two seconds most bulbs have been both out and whole.
    let both = 0;
    for (let i = 0; i < 400; i += 1) {
      const own = all.map((row) => row[i]!);
      if (Math.min(...own) < 0.05 && Math.max(...own) > 0.95) both += 1;
    }
    expect(both / 400).toBeGreaterThan(0.6);
  });

  it('with the word a band runs up the strand in a chase and the whole strand breathes in a fade', () => {
    setLook('showmotion', true);
    // The chase: the brightest bulb climbs the strand from frame to frame, the rest are near dark.
    let before = -1;
    for (let f = 0; f < 50; f += 5) {
      const row: number[] = [];
      for (let i = 0; i < 400; i += 1) row.push(motionLevel('chase', i, i / 400, f / 30));
      const head = row.indexOf(Math.max(...row));
      expect(head).toBeGreaterThan(before);
      before = head;
      expect(row.filter((k) => k < 0.1).length / row.length).toBeGreaterThan(0.6);
      expect(Math.max(...row)).toBeGreaterThan(0.97);
    }
    // The fade: every bulb the same, whole at the start, at its least half way through.
    expect(motionLevel('fade', 0, 0, 0)).toBeCloseTo(1, 12);
    expect(motionLevel('fade', 0, 0, T.fade.seconds / 2)).toBeCloseTo(T.fade.least, 12);
    expect(motionLevel('fade', 7, 0.3, 0.37)).toBe(motionLevel('fade', 311, 0.9, 0.37));
    expect(motionLevel('steady', 3, 0.2, 7)).toBe(1);
  });
});
