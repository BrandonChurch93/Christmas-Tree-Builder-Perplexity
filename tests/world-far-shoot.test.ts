import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { lookSettings } from '../src/core/lookSettings';
import { sampleShare } from '../src/core/samplePattern';
import { shootLean, shootPicture } from '../src/world/tree/twig';

const digest = (levels: { data: Uint8Array }[]): string => {
  const hash = createHash('sha256');
  for (const level of levels) hash.update(level.data);
  return hash.digest('hex').slice(0, 16);
};

describe('the pictures a far shoot is drawn from', () => {
  const seed = lookSettings.fraser.modelSeed;
  const tone = shootPicture(seed);
  const lean = shootLean(seed);

  it('gives the same bytes for the same seed, and the two pictures place for place', () => {
    expect(digest(shootPicture(seed))).toBe(digest(tone));
    expect(digest(shootLean(seed))).toBe(digest(lean));
    expect(lean.length).toBe(tone.length);
    for (let l = 0; l < tone.length; l += 1) {
      expect(lean[l]!.width).toBe(tone[l]!.width);
      expect(lean[l]!.height).toBe(tone[l]!.height);
    }
    // The cover is the same in both: the fourth byte of every place.
    const a = tone[0]!.data;
    const b = lean[0]!.data;
    let differ = 0;
    for (let i = 3; i < a.length; i += 4) if (a[i] !== b[i]) differ += 1;
    expect(differ).toBe(0);
  });

  it('keeps the needles cover as partial cover: a good share of the covered places are neither empty nor full', () => {
    const a = tone[0]!.data;
    let covered = 0;
    let partial = 0;
    for (let i = 3; i < a.length; i += 4) {
      if (a[i]! > 0) covered += 1;
      if (a[i]! > 0 && a[i]! < 255) partial += 1;
    }
    expect(covered).toBeGreaterThan(1000);
    // Measured 0.33 at the largest size when this was written.
    expect(partial / covered).toBeGreaterThan(0.25);
  });

  it('holds a facing no longer than one at every covered place, turned toward its view on the whole', () => {
    const top = lean[0]!;
    const half = top.height / 2;
    let up = 0;
    let n = 0;
    for (let j = 0; j < top.height; j += 1) {
      for (let i = 0; i < top.width; i += 1) {
        const o = (j * top.width + i) * 4;
        const cover = top.data[o + 3]!;
        if (cover < 32) continue;
        const v = [0, 1, 2].map((c) => (top.data[o + c]! / cover) * 2 - 1);
        expect(Math.hypot(v[0]!, v[1]!, v[2]!)).toBeLessThan(1.1);
        // The lower half is the shoot seen from above: its needles face up on the whole.
        if (j < half) {
          up += v[2]!;
          n += 1;
        }
      }
    }
    expect(up / n).toBeGreaterThan(0.2);
  });

  it('starts the count of a frame samples at the first', () => {
    expect(sampleShare.value).toBe(0);
  });
});
