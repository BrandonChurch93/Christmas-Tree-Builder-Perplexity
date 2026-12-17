// THE DIE'S PEBBLING KEPT FINE (decision (1072), point 3 b, of Dec 17): the look word `finegrain`, on under the word
// all and by its own name; -finegrain takes it off, and a search with no look leaves it off. It is one number handed
// to the drawing (the pebbling's cells to the cap's radius), so the glass's text is the same on and off; a frame
// drawn whole, over fineGrain.over lines high, has as many more cells as it is higher, and no other frame any.
import { afterEach, describe, expect, it } from 'vitest';
import { ballFragment } from '../src/world/ornaments/balls';
import { fineGrain, fineGrainFromAddress, fineGrainOn, fineGrainTimes, setFineGrainLook } from '../src/world/ornaments/ornamentSettings';

afterEach(() => { setFineGrainLook(null); });

describe('the fine pebbling stands under the word finegrain', () => {
  it('is on under all and by its name, off by -finegrain and with no look, and a hand sets it and hands it back', () => {
    expect(fineGrainFromAddress('')).toBe(false);
    expect(fineGrainFromAddress('?look=fraser,room,ornaments')).toBe(false);
    expect(fineGrainFromAddress('?look=all')).toBe(true);
    expect(fineGrainFromAddress('?look=all,nearneedle,quietbud,twigbrown')).toBe(true);
    expect(fineGrainFromAddress('?look=finegrain')).toBe(true);
    expect(fineGrainFromAddress('?look=all,-finegrain')).toBe(false);
    expect(fineGrainOn()).toBe(false);
    setFineGrainLook(true);
    expect(fineGrainOn()).toBe(true);
    setFineGrainLook(null);
    expect(fineGrainOn()).toBe(false);
  });

  it('leaves the glass\'s text as it is', () => {
    setFineGrainLook(false);
    const off = ballFragment();
    setFineGrainLook(true);
    expect(ballFragment()).toBe(off);
  });

  it('gives a frame drawn whole as many more cells as it is higher than 1080 lines, and no other frame any', () => {
    expect(fineGrain.over).toBe(1080);
    expect(fineGrainTimes(true, 2160)).toBe(1);
    setFineGrainLook(true);
    expect(fineGrainTimes(true, 2160)).toBe(2);
    expect(fineGrainTimes(true, 1440)).toBeCloseTo(4 / 3, 12);
    expect(fineGrainTimes(true, 1080)).toBe(1);
    expect(fineGrainTimes(true, 540)).toBe(1);
    expect(fineGrainTimes(false, 2160)).toBe(1);
    setFineGrainLook(false);
    expect(fineGrainTimes(true, 2160)).toBe(1);
  });
});
