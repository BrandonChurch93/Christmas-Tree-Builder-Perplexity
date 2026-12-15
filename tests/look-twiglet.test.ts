// The look word `twiglet` (decisions (519), point 5, and (522)): small shoots of the drawing's own on the forked fir,
// a trial that is off and not under the word all. Beside the lit lamps the lower boughs read as broad smooth fans;
// with the word the needles' drawing adds short shoots on the grown ones. The wood and the shoots grow as they do,
// so no hang place moves, and what the lamps' lay, the balls' seat, the packing and the beads' rest read (the drawn
// shoots) stays to the letter. With the word off the fir is drawn as it was.
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { hypot } from '../src/core/exact';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { addedShoots, buildFraserTwigs, drawnTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

const WORDS = ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const;

afterEach(() => {
  for (const word of [...WORDS, 'twiglet'] as const) setLook(word, false);
});

/** The 7.5 ft fir as the release grows it (every word of all), with the word twiglet or without. */
const grown = (twiglet: boolean): ReturnType<typeof growTree> => {
  for (const word of WORDS) setLook(word, true);
  // The word slim, under all, draws the added shoots too: it is left out here, so that the word twiglet is read alone.
  setLook('slim', false);
  setLook('twiglet', twiglet);
  return growTree('fraser', 7.5, config.seed);
};

describe('the look word twiglet', () => {
  it('is a trial that is off: not kept, not under the word all, and asked only by its own name', () => {
    expect(LOOK_TRIALS).toContain('twiglet');
    expect(LOOK_WITH_ALL).not.toContain('twiglet');
    expect(LOOK_KEPT).not.toContain('twiglet');
    expect(lookOn('twiglet')).toBe(false);
    expect(lookAsked(['all'])).not.toContain('twiglet');
    expect(lookAsked(['all', 'twiglet'])).toContain('twiglet');
  });

  it('moves nothing that is grown: the shoots, the wood, the hang places and the drawn shoots stay to the letter', () => {
    const off = grown(false);
    const offDrawn = drawnTwigs(off);
    const on = grown(true);
    expect(on.twigCount).toBe(off.twigCount);
    expect(Array.from(on.twigs)).toEqual(Array.from(off.twigs));
    expect(Array.from(on.limbs)).toEqual(Array.from(off.limbs));
    expect(Array.from(on.hangs)).toEqual(Array.from(off.hangs));
    expect(Array.from(on.hangsInner ?? [])).toEqual(Array.from(off.hangsInner ?? []));
    // What the lamps' lay, the balls' seat, the packing and the beads' rest read.
    expect(Array.from(drawnTwigs(on))).toEqual(Array.from(offDrawn));
  });

  it('adds short shoots on the grown ones, each of unit way and no shorter than the least', () => {
    const tree = grown(true);
    const A = lookSettings.fraser.twiglet;
    const added = addedShoots(tree);
    const count = added.length / TWIG_FLOATS;
    expect(count).toBe(12721);
    let metres = 0;
    for (let i = 0; i < count; i += 1) {
      const o = i * TWIG_FLOATS;
      expect(Math.abs(hypot(added[o + 3]!, added[o + 4]!, added[o + 5]!) - 1)).toBeLessThan(1e-4);
      expect(added[o + 6]!).toBeGreaterThanOrEqual(A.least);
      metres += added[o + 6]!;
    }
    // About a third of the grown shoots' own length (1,047 m): more fills the crown and hides lamps (drawing 1).
    expect(metres).toBeGreaterThan(300);
    expect(metres).toBeLessThan(360);
  });

  it('is drawn only with the word: on, the far count holds the added shoots beside the ones it held', () => {
    const tree = grown(false);
    const off = buildFraserTwigs(tree, config.seed);
    setLook('twiglet', true);
    const on = buildFraserTwigs(tree, config.seed);
    // The far count is so many triangles a drawn shoot (the third of perTwig), a tuft's shoots among them.
    expect(off.perTwig[2]).toBe(on.perTwig[2]);
    expect(on.trianglesFar - off.trianglesFar).toBe(12721 * on.perTwig[2]);
    // The fir's far cards stay under the bar tests/look-fraser.test.ts holds for them.
    expect(on.trianglesFar).toBeLessThan(315000);
  });
});
