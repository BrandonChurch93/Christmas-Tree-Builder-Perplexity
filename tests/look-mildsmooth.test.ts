import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { smoothOneAt } from '../src/core/smoothOne';

// A milder smoothing of the one-sample frame (decision (695), point 4): the look word `mildsmooth`, a trial, off
// and outside all. Without the word the smoothing's three numbers are today's, to the bit; with it fewer places
// count as an edge, so the fir's fine grain is left as it was drawn and a strong edge is smoothed as ever.
type Rgb3 = [number, number, number];

afterEach(() => {
  lookFromAddress('');
  setLook('mildsmooth', false);
});

/** A picture of two lights parted by a shallow stair (one step up every three pixels), read between pixels as a card reads it. */
function stair(low: number, high: number): (x: number, y: number) => Rgb3 {
  const px = (x: number, y: number): number => (y > Math.floor(x / 3) ? high : low);
  return (x, y) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const v = px(x0, y0) * (1 - fx) * (1 - fy) + px(x0 + 1, y0) * fx * (1 - fy) + px(x0, y0 + 1) * (1 - fx) * fy + px(x0 + 1, y0 + 1) * fx * fy;
    return [v, v, v];
  };
}

/** How many pixels of a 24 by 12 window the smoothing changes. */
function changed(read: (x: number, y: number) => Rgb3): number {
  let n = 0;
  for (let y = 0; y < 12; y++) {
    for (let x = 0; x < 24; x++) {
      if (smoothOneAt(read, x, y, lookSettings.smooth)[0] !== read(x, y)[0]) n++;
    }
  }
  return n;
}

describe('the look word mildsmooth: a milder smoothing of the one-sample frame (decision (695), point 4)', () => {
  it('is a trial, off, and outside all', () => {
    expect(LOOK_TRIALS).toContain('mildsmooth');
    expect(LOOK_KEPT).not.toContain('mildsmooth');
    expect(LOOK_WITH_ALL).not.toContain('mildsmooth');
    expect(lookOn('mildsmooth')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('mildsmooth')).toBe(false);
    lookFromAddress('?look=all,mildsmooth');
    expect(lookOn('mildsmooth')).toBe(true);
  });

  it('off, leaves today\'s numbers, alone and under all', () => {
    const today = { from: 0.04, share: 0.125, span: 8 };
    const { from, share, span } = lookSettings.smooth;
    expect({ from, share, span }).toEqual(today);
    expect(lookSettings.smooth.own).toEqual(today);
    lookFromAddress('?look=all');
    expect({ from: lookSettings.smooth.from, share: lookSettings.smooth.share, span: lookSettings.smooth.span }).toEqual(today);
    expect(lookSettings.smooth.one).toBe(true);
  });

  it('on, answers its own three numbers and no other number of the smoothing moves', () => {
    const before = { ...lookSettings.smooth };
    setLook('mildsmooth', true);
    const { from, share, span } = lookSettings.smooth;
    expect({ from, share, span }).toEqual(lookSettings.smooth.mild);
    expect(lookSettings.smooth.mild).toEqual({ from: 0.1, share: 0.35, span: 8 });
    expect({ ...lookSettings.smooth, from: before.from, share: before.share, span: before.span }).toEqual(before);
  });

  it('on, leaves a faint edge as it was drawn and smooths a strong one as ever', () => {
    const faint = stair(0.2, 0.3);
    const strong = stair(0.02, 0.5);
    const faintToday = changed(faint);
    const strongToday = changed(strong);
    expect(faintToday).toBeGreaterThan(0);
    expect(strongToday).toBeGreaterThan(0);
    setLook('mildsmooth', true);
    expect(changed(faint)).toBe(0);
    expect(changed(strong)).toBe(strongToday);
  });
});
