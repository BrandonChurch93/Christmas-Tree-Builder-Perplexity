// The near needle (the look word `nearneedle`: decisions (808), point 3, and (816), points 4 and 5). A trial, off
// and outside the word all. With it, at High, the fir's shoots take the make they ask by their size in the picture,
// by the word's own caps; a page caps it by its address (nearneedle:FULL:MID).
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, nearNeedleCaps, setLook, setNearNeedleCaps } from '../src/core/lookSettings';
import { LEVEL_CARD, LEVEL_FULL, LEVEL_MID, LEVEL_THIN, sortTwigs } from '../src/world/tree/fraser';
import { TWIG_FLOATS } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const N = F.nearNeedle;
/** A lens so near that a needle is wider in the picture than the full make asks. */
const PX = 1000;
const AT = (F.needleWidth * PX) / (F.fullAbovePx * 2);

afterEach(() => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
  setNearNeedleCaps(null);
});

/** `n` shoots in a row before the lens, each a little farther than the last, all asking the full make. */
function row(n: number): Float32Array {
  const twigs = new Float32Array(n * TWIG_FLOATS);
  for (let i = 0; i < n; i += 1) twigs.set([0, 0, -AT - i * 1e-6, 1, 0, 0, 0.0001], i * TWIG_FLOATS);
  return twigs;
}

const makes = (levels: Uint8Array): { full: number; mid: number; thin: number; card: number } => ({
  full: levels.filter((l) => l === LEVEL_FULL).length,
  mid: levels.filter((l) => l === LEVEL_MID).length,
  thin: levels.filter((l) => l === LEVEL_THIN).length,
  card: levels.filter((l) => l === LEVEL_CARD).length,
});

describe('the near needle stands behind the word nearneedle', () => {
  it('is a trial word that is off and outside the word all', () => {
    expect(LOOK_TRIALS).toContain('nearneedle');
    expect(LOOK_KEPT).not.toContain('nearneedle');
    expect(LOOK_WITH_ALL).not.toContain('nearneedle');
    expect(lookOn('nearneedle')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('nearneedle')).toBe(false);
  });

  it('holds its numbers: caps so wide that the ask alone rules, and no full make for the added shoots', () => {
    expect(N).toEqual({ full: 100000, mid: 100000, added: [0, 100000, 190] });
    expect(nearNeedleCaps()).toBe(N);
  });

  it('without the word the caps as they stood rule the sort; with it, at High, every shoot takes the make it asks', () => {
    const n = 900;
    const twigs = row(n);
    const off = makes(sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n)));
    expect(off).toEqual({ full: F.fullMost, mid: F.midMost - F.fullMost, thin: F.thinMost, card: n - F.midMost - F.thinMost });
    setLook('nearneedle', true);
    expect(makes(sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n)))).toEqual({ full: n, mid: 0, thin: 0, card: 0 });
    // Under High the word does nothing: Medium and Low draw the fir as they did.
    for (const detail of [0, 0.5, 0.99]) {
      setLook('nearneedle', false);
      const before = sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n), detail);
      setLook('nearneedle', true);
      expect([...sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n), detail)]).toEqual([...before]);
    }
  });

  it('the added shoots take the lighter make and never the full one', () => {
    const n = 400;
    const twigs = row(n);
    setLook('nearneedle', true);
    const levels = sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n), 1, undefined, [300, 400]);
    expect(makes(levels.subarray(0, 300))).toEqual({ full: 300, mid: 0, thin: 0, card: 0 });
    expect(makes(levels.subarray(300))).toEqual({ full: 0, mid: 100, thin: 0, card: 0 });
  });

  it('a page caps it by its address: nearneedle:FULL:MID, the nearest first', () => {
    const n = 900;
    const twigs = row(n);
    lookFromAddress('?look=all,nearneedle:60:500');
    expect(lookOn('nearneedle')).toBe(true);
    expect(nearNeedleCaps()).toEqual({ full: 60, mid: 500, added: [0, 500, 190] });
    const levels = sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n));
    expect(makes(levels)).toEqual({ full: 60, mid: 440, thin: F.thinMost, card: n - 500 - F.thinMost });
    expect(makes(levels.subarray(0, 60)).full).toBe(60);
    setNearNeedleCaps(null);
    expect(nearNeedleCaps()).toBe(N);
  });
});
