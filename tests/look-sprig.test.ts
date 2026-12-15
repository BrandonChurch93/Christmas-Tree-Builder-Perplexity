// The look word `sprig` (decisions (512), point 8, and (515)): smaller shoots on the forked fir, a trial that is off
// and not under the word all. Beside the lit lamps the lower boughs read as broad smooth fans; with the word a year's
// shoot is 0.7 as long, a limb takes four to eight years, and the green goes a year further. Every hang place moves
// with it, so it is not for release A: with the word off the fir is grown to the letter.
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { growTree, HANG_FLOATS, LIMB_FLOATS } from '../src/world/tree/grow';

const WORDS = ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const;

afterEach(() => {
  for (const word of [...WORDS, 'sprig'] as const) setLook(word, false);
});

/** The 7.5 ft fir as the release grows it (every word of all), with the word sprig or without. */
const grown = (sprig: boolean): ReturnType<typeof growTree> => {
  for (const word of WORDS) setLook(word, true);
  setLook('sprig', sprig);
  return growTree('fraser', 7.5, config.seed);
};

describe('the look word sprig', () => {
  it('is a trial that is off: not kept, not under the word all, and asked only by its own name', () => {
    expect(LOOK_TRIALS).toContain('sprig');
    expect(LOOK_WITH_ALL).not.toContain('sprig');
    expect(LOOK_KEPT).not.toContain('sprig');
    expect(lookOn('sprig')).toBe(false);
    expect(lookAsked(['all'])).not.toContain('sprig');
    expect(lookAsked(['all', 'sprig'])).toContain('sprig');
  });

  it('sets five numbers of the forked limb and no other', () => {
    const S = lookSettings.fraser.sprigTrial;
    const F = lookSettings.fraser.limbForks;
    expect(Object.keys(S).sort()).toEqual(['deep', 'green', 'least', 'year', 'years']);
    expect(S.year).toBeCloseTo(F.year * 0.7, 10);
    expect(S.least).toBeCloseTo(F.least * 0.7, 10);
    expect(S.years[0]).toBeGreaterThan(F.years[0]!);
    expect(S.years[1]).toBeGreaterThan(F.years[1]!);
    expect(S.green).toBe(F.green + 1);
    // As deep as the limb's own: a year deeper trebles the shoots' length and fills the crown (drawing 1).
    expect(S.deep).toBe(F.deep);
    // Nine years with this depth bunch the strand's wire on one side of a 7.5 ft fir (drawing 2).
    expect(S.years).toEqual([4, 8]);
  });

  it('leaves the fir as it is with the word off: the same shoots, wood and hang places to the letter', () => {
    const before = grown(false);
    const again = grown(false);
    expect(before.twigCount).toBe(10232);
    expect(again.twigs).toEqual(before.twigs);
    expect(again.limbs).toEqual(before.limbs);
    expect(again.hangs).toEqual(before.hangs);
  });

  it('grows more, smaller shoots with the word, on a fir of the same height', () => {
    const before = grown(false);
    const after = grown(true);
    expect(after.twigCount).toBe(15639);
    expect(after.limbs.length / LIMB_FLOATS).toBe(5556);
    expect(after.hangs.length / HANG_FLOATS).toBe(941);
    expect(before.limbs.length / LIMB_FLOATS).toBe(3676);
    expect(before.hangs.length / HANG_FLOATS).toBe(986);
    expect(after.height).toBe(before.height);
  });
});
