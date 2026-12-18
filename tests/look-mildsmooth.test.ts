import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook, setLookDetail } from '../src/core/lookSettings';
import { smoothOneAt } from '../src/core/smoothOne';

// A milder smoothing of the one-sample frame (decision (695), point 4): the look word `mildsmooth`, a trial, off
// by itself; under the word all it acts at High alone (decision (723), point 2), by its own name at every level,
// and ?look=all,-mildsmooth leaves it out. Without the word the smoothing's three numbers are today's, to the bit; with it fewer places
// count as an edge, so the fir's fine grain is left as it was drawn and a strong edge is smoothed as ever.
type Rgb3 = [number, number, number];

afterEach(() => {
  lookFromAddress('');
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
  setLook('mildsmooth', false);
  setLookDetail(1);
});

const TODAY = { from: 0.04, share: 0.125, span: 8 };
const MILD = { from: 0.1, share: 0.35, span: 8 };
const three = (): { from: number; share: number; span: number } => ({ from: lookSettings.smooth.from, share: lookSettings.smooth.share, span: lookSettings.smooth.span });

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
  it('is a trial, off by itself, on under all, and left out by -mildsmooth', () => {
    expect(LOOK_TRIALS).toContain('mildsmooth');
    expect(LOOK_KEPT).not.toContain('mildsmooth');
    // The pin was 37; the word nearfill is the thirty-eighth (decision (861), point 7).
    // The pin was 38; restneedle, roundblade and bladegreen are the thirty-ninth to the forty-first (decisions (909), point 4 and (910), point 2).
    // The pin was 41; toplay is the forty-second (decision (931), point 1).
    // The pin was 42; glowlast is the forty-third (decision (940), point 3).
    // The pin was 43; paleline is the forty-fourth (decision (946), point 3).
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5).
    expect(LOOK_WITH_ALL).toHaveLength(53);
    expect(LOOK_WITH_ALL[29]).toBe('mildsmooth');
    expect(lookOn('mildsmooth')).toBe(false);
    lookFromAddress('?look=fraser,room,lights');
    expect(lookOn('mildsmooth')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('mildsmooth')).toBe(true);
    lookFromAddress('?look=all,-mildsmooth');
    expect([lookOn('mildsmooth'), lookSettings.smooth.mildOn]).toEqual([false, false]);
    expect(three()).toEqual(TODAY);
  });

  // Restated by decision (1176), point B 1. It read: under all the word acts at High alone, Medium and Low are
  // smoothed as they were (decision (723), point 2), with mildOffBelow at 1.
  it('under all acts at every level: mildOffBelow is 0.17, under Low\'s ask (decision (1176), point B 1)', () => {
    expect(lookSettings.smooth.mildOffBelow).toBe(0.17);
    lookFromAddress('?look=all');
    // High asks a detail of 1, Medium 0.46, Low 0.173 (levelAsk in src/scenes/levels.ts); the tree tells it.
    for (const [detail, mild] of [[1, true], [0.46, true], [0.173, true], [1, true]] as const) {
      setLookDetail(detail);
      expect([detail, lookSettings.smooth.mildOn]).toEqual([detail, mild]);
      expect(three()).toEqual(mild ? MILD : TODAY);
    }
    // The rule itself stands: a detail under the number does not take it under all.
    setLookDetail(0.1);
    expect(lookSettings.smooth.mildOn).toBe(false);
    expect(three()).toEqual(TODAY);
    setLookDetail(1);
  });

  it('by its own name acts at every level, so that Medium and Low can be measured; -mildsmooth takes it back', () => {
    for (const ask of [() => lookFromAddress('?look=all,mildsmooth'), () => setLook('mildsmooth', true)]) {
      ask();
      for (const detail of [1, 0.46, 0.173]) {
        setLookDetail(detail);
        expect(three()).toEqual(MILD);
      }
      lookFromAddress('?look=all,-mildsmooth');
      expect(three()).toEqual(TODAY);
      setLookDetail(1);
      expect(three()).toEqual(TODAY);
    }
  });

  it('off, leaves today\'s numbers, alone and under all without it', () => {
    const today = { from: 0.04, share: 0.125, span: 8 };
    const { from, share, span } = lookSettings.smooth;
    expect({ from, share, span }).toEqual(today);
    expect(lookSettings.smooth.own).toEqual(today);
    lookFromAddress('?look=all,-mildsmooth');
    expect({ from: lookSettings.smooth.from, share: lookSettings.smooth.share, span: lookSettings.smooth.span }).toEqual(today);
    expect(lookSettings.smooth.one).toBe(true);
  });

  it('on, answers its own three numbers and no other number of the smoothing moves', () => {
    const before = { ...lookSettings.smooth };
    setLook('mildsmooth', true);
    const { from, share, span } = lookSettings.smooth;
    expect({ from, share, span }).toEqual(lookSettings.smooth.mild);
    expect(lookSettings.smooth.mild).toEqual({ from: 0.1, share: 0.35, span: 8 });
    expect(lookSettings.smooth.mildOn).toBe(true);
    expect({ ...lookSettings.smooth, from: before.from, share: before.share, span: before.span, mildOn: before.mildOn }).toEqual(before);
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
