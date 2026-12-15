// The look word `bold` (decision (548), points 5 and 6): the far shoot's stroke as a share of the picture. A trial,
// off by itself and under no list. With the word a far shoot's pictures are read smaller by the canvas's rows, so
// on a dense screen and in a 4K window a stroke is as wide a share of the fir as at a laptop's 900 rows. No
// triangle, no draw call, no texture and no shader text is added: one number of a uniform moves.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { boldAt } from '../src/world/tree/fraser';

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'bold'] as const) setLook(word, false);
});

describe('the look word bold', () => {
  it('is a trial, off by itself, and no list holds it: the word all does not switch it on', () => {
    expect(LOOK_TRIALS).toContain('bold');
    expect(LOOK_WITH_ALL).not.toContain('bold');
    expect(LOOK_KEPT).not.toContain('bold');
    expect(lookOn('bold')).toBe(false);
    expect(lookAsked(['all'])).not.toContain('bold');
    expect(lookAsked(['all', 'bold'])).toContain('bold');
  });

  it('touches no canvas of a laptop\'s rows or fewer, nor the phone at Low', () => {
    for (const rows of [1, 390, 844, 900, 1055, 1070]) expect(boldAt(rows)).toBe(0);
    // The phone at Low: 844 rows at a ratio of 1.25 (bar (492), point 5, stands as measured).
    expect(boldAt(Math.round(844 * 1.25))).toBe(0);
    // A window of 1,080 rows is the first that moves, and by little.
    expect(boldAt(1080)).toBeGreaterThan(0);
    expect(boldAt(1080)).toBeLessThan(0.02);
  });

  it('reads the picture three quarters of a size smaller at 1,800 rows and one size at 2,160', () => {
    expect(boldAt(1800)).toBeCloseTo(0.75, 10);
    expect(boldAt(2160)).toBeCloseTo(Math.log2(2.4) - 0.25, 10);
    expect(boldAt(2160)).toBeGreaterThan(1);
    expect(boldAt(2160)).toBeLessThan(1.02);
  });

  it('grows with the rows and never past its most', () => {
    const B = lookSettings.fraser.boldTrial;
    let last = 0;
    for (let rows = 600; rows <= 9000; rows += 150) {
      const now = boldAt(rows);
      expect(now).toBeGreaterThanOrEqual(last);
      expect(now).toBeLessThanOrEqual(B.most);
      last = now;
    }
    expect(boldAt(4320)).toBe(B.most);
    expect(boldAt(0)).toBe(0);
  });

  it('so a stroke is one share of the picture: twice the rows past the free share, one size smaller', () => {
    const B = lookSettings.fraser.boldTrial;
    const from = B.rows * 2 ** B.free;
    expect(boldAt(from * 1.5) - boldAt(from)).toBeCloseTo(Math.log2(1.5), 10);
    expect(boldAt(from * 2) - boldAt(from)).toBeCloseTo(1, 10);
  });

  it('adds no shader text and no uniform: the far shoot\'s own number is set, with the word and the word comb alone', () => {
    const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    expect(text).toContain("const bold = lookOn('bold') && lookOn('comb');");
    expect(text.match(/if \(bold\) shared\.uCard\.value\.z = F\.card\.picture\.sharper - boldAt\(/g)).toHaveLength(2);
    expect(text).not.toMatch(/uBold|#ifdef BOLD|#if defined\(BOLD\)/);
    // The picture of every twig as a far shoot puts the number back as it found it.
    expect(text).toContain('shared.uCard.value.z = sharper;');
  });
});
