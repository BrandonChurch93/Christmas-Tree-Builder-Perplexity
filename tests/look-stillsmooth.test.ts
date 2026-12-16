import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';

// The smoothing on a still of more samples (decision (719), point 5): the look word `stillsmooth`, a trial, off
// and outside all. Without the word a frame of one sample alone is smoothed, as ever: the line the word adds to
// the pass never acts, so no pixel moves. With it a still of up to 4 samples takes the same smoothing.
const src = readFileSync(new URL('../src/core/renderer.ts', import.meta.url), 'utf8');
const LINE = 'if (n > 1 && n <= smooth.upTo && smooth.one) u.uSmooth!.value = 1;';

/** What the pass's two lines tell of a frame of n samples: 1 where it is smoothed. The lines are read from the text above. */
function smoothed(n: number): number {
  const smooth = lookSettings.smooth;
  let value = n === 1 && smooth.one ? 1 : 0;
  if (n > 1 && n <= smooth.upTo && smooth.one) value = 1;
  return value;
}

afterEach(() => {
  lookFromAddress('');
  setLook('stillsmooth', false);
  setLook('mildsmooth', false);
});

describe('the look word stillsmooth: the smoothing on a still of more samples (decision (719), point 5)', () => {
  it('is a trial, off, and outside all', () => {
    expect(LOOK_TRIALS).toContain('stillsmooth');
    expect(LOOK_KEPT).not.toContain('stillsmooth');
    expect(LOOK_WITH_ALL).not.toContain('stillsmooth');
    expect(lookOn('stillsmooth')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('stillsmooth')).toBe(false);
    lookFromAddress('?look=all,stillsmooth');
    expect(lookOn('stillsmooth')).toBe(true);
  });

  it('is read in the pass by one line added after the one-sample line, which stands as it was', () => {
    expect(src.match(/smooth\.upTo/g)!.length).toBe(1);
    const at = src.indexOf('u.uSmooth!.value = n === 1 && smooth.one ? 1 : 0;');
    expect(at).toBeGreaterThan(0);
    expect(src.slice(at).split('\n')[1]!.trim().startsWith(LINE)).toBe(true);
    // The smoothing's own text is one and the same for every frame: the word adds no pass and no text.
    expect(src.match(/if \(uSmooth > 0\.5\) scene = smoothOne\(scene\);/g)!.length).toBe(1);
  });

  it('off, a frame of one sample alone is smoothed, alone and under all: the added line never acts', () => {
    for (const address of ['', '?look=all', '?look=all,mildsmooth,keenall,finecut']) {
      lookFromAddress(address);
      expect(lookSettings.smooth.upTo).toBe(1);
      expect(smoothed(1)).toBe(1);
      // The added line asks n > 1 and n <= 1 at once: true of no count of samples.
      for (const n of [2, 3, 4, 8, 32]) expect(smoothed(n)).toBe(0);
    }
  });

  it('on, a still of 2 to 4 samples is smoothed, a frame of more never, and no number of the smoothing moves', () => {
    const before = { from: lookSettings.smooth.from, share: lookSettings.smooth.share, span: lookSettings.smooth.span, dot: lookSettings.smooth.dot };
    setLook('stillsmooth', true);
    expect(lookSettings.smooth.still).toEqual({ upTo: 4 });
    expect(lookSettings.smooth.upTo).toBe(4);
    expect([1, 2, 3, 4].map(smoothed)).toEqual([1, 1, 1, 1]);
    expect([5, 8, 32].map(smoothed)).toEqual([0, 0, 0]);
    expect({ from: lookSettings.smooth.from, share: lookSettings.smooth.share, span: lookSettings.smooth.span, dot: lookSettings.smooth.dot }).toEqual(before);
    // With mildsmooth besides, the still takes the milder three as the one-sample frame does.
    setLook('mildsmooth', true);
    expect({ from: lookSettings.smooth.from, share: lookSettings.smooth.share, span: lookSettings.smooth.span }).toEqual(lookSettings.smooth.mild);
  });
});
