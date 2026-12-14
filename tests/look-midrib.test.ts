import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_WITH_ALL, LOOK_TRIALS, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { shootPicture } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const P = F.card.picture;
const SEED = F.modelSeed;

afterEach(() => {
  setLook('midrib', false);
});

/** The far shoot's picture from above, its largest size: for a place, its stem share and its cover (0 to 255). */
const above = (): ((i: number, j: number) => { stem: number; cover: number }) => {
  const top = shootPicture(SEED)[0]!;
  expect(top.width).toBe(P.along);
  expect(top.height).toBe(P.across * 2);
  return (i, j) => ({ stem: top.data[(j * top.width + i) * 4 + 1]!, cover: top.data[(j * top.width + i) * 4 + 3]! });
};
/** The two rows of places beside the stem's own line, and the last place along the shoot that the stem reaches. */
const MID = [P.across / 2 - 1, P.across / 2];
const LAST = Math.floor((F.shootLength / (F.shootLength + F.card.past)) * P.along) - 2;

describe('the pale line down a far shoot: a trial behind the word midrib', () => {
  it('is a trial word that is off, and no word of all turns it on', () => {
    expect(LOOK_TRIALS).toContain('midrib');
    lookFromAddress('?look=all');
    expect(lookOn('midrib')).toBe(false);
    for (const word of LOOK_WITH_ALL) setLook(word, false);
  });

  it('with the word off the picture is the one that stands, before and after the word was on', () => {
    const before = Array.from(shootPicture(SEED)[0]!.data);
    setLook('midrib', true);
    const on = Array.from(shootPicture(SEED)[0]!.data);
    setLook('midrib', false);
    const after = Array.from(shootPicture(SEED)[0]!.data);
    expect(after).toEqual(before);
    expect(on).not.toEqual(before);
  });

  it('with the word on the stem shows from above along the whole shoot, and no needle lies over it', () => {
    // As it stands needles lie over the stem's line: somewhere along the shoot a place on the line is not all stem.
    const off = above();
    let hidden = 0;
    for (let i = 2; i <= LAST; i += 1) for (const j of MID) if (off(i, j).stem < off(i, j).cover - 2) hidden += 1;
    expect(hidden).toBeGreaterThan(0);
    setLook('midrib', true);
    const on = above();
    for (let i = 2; i <= LAST; i += 1) {
      for (const j of MID) {
        const place = on(i, j);
        expect(place.cover).toBeGreaterThan(200);
        expect(place.stem).toBeGreaterThanOrEqual(place.cover - 2);
      }
    }
  });

  it('with the word on the picture from the shoot\'s side is the one that stands', () => {
    const side = (): number[] => Array.from(shootPicture(SEED)[0]!.data.subarray(P.across * P.along * 4));
    const off = side();
    setLook('midrib', true);
    expect(side()).toEqual(off);
  });
});
