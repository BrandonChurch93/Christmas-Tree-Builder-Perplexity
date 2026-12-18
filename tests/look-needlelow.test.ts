// NO NEEDLE MAKE AT LOW (decisions (1265), point 5, (1267), point 3, and (1274), point 4): at Low, the level of a
// touch page on a phone, a shoot rides in no needle make at all, neither the full nor the lighter nor the thin
// one; every shoot is a far card. The trial word `needlelow`, off and outside the word all, gives the full and the
// lighter make back to Low (lookSettings.ts, NO NEEDLE MAKE AT LOW; fraser.needleFromDetail). Held here, in the
// sort that every frame's makes come from: the word is a trial; the setting parts Low from Medium; at a phone's
// three pictures (the fir's measure 654 at ratio 1, 817 at 1.25, 1,307 at 2) at Low no shoot is ranked in a
// needle make; the word gives back Low's own share of the caps and moves nothing else; with the word liftlow
// alone a shoot that would be lighter is thin, within the thin cap; High is not moved by the word.
// AND NONE AT MEDIUM (decisions (1355) and (1367), point 2): the setting stands between Medium and High, so at every
// Medium too each shoot is a far card, and the word gives Medium its two makes back as they were.
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { LEVEL_CARD, LEVEL_FULL, LEVEL_MID, LEVEL_THIN, sortTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const LOW = config.levels.low.maxTriangles / config.levels.high.maxTriangles;
const MEDIUM = config.levels.medium.maxTriangles / config.levels.high.maxTriangles;
const keep = (detail: number): number => F.detailLeast + (1 - F.detailLeast) * detail;
// The fir's measure of a phone's picture 390 by 844 at ratio 1, 1.25 and 2, as drawn Dec 18.
const MEASURES = [654, 817, 1307] as const;
// Medium's pictures as drawn Dec 18: a laptop's 768 rows and a tablet's 2,388 (1.61 a row: reasoned, not read from
// the page), and the phone's sharp one.
const MEDIUM_MEASURES = [1236, 1307, 3845] as const;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'liftlow', 'needlelow'] as const) setLook(word, false);
});

describe('no needle make under High: the trial word needlelow', () => {
  const tree = growTree('fraser', 7.5, config.seed);
  const count = tree.twigs.length / TWIG_FLOATS;
  const eye = [0, 1.25, 0.9] as const;
  const levelsOf = (detail: number, px: number, needle: boolean, low = false): Uint8Array => {
    setLook('needlelow', needle);
    setLook('liftlow', low);
    const out = new Uint8Array(count);
    sortTwigs(tree.twigs, count, eye, px, out, detail, undefined, [1e9, 1e9], true, F.cardBelowPx, null, null);
    return out;
  };
  const number = (levels: Uint8Array, level: number): number => levels.filter((l) => l === level).length;

  it('is a trial, off and outside the word all', () => {
    expect(LOOK_TRIALS).toContain('needlelow');
    expect(LOOK_WITH_ALL).not.toContain('needlelow');
    expect(LOOK_KEPT).not.toContain('needlelow');
    lookFromAddress('?look=all');
    expect(lookOn('needlelow')).toBe(false);
    lookFromAddress('?look=all,needlelow');
    expect(lookOn('needlelow')).toBe(true);
    expect(F.needleFromDetail).toBe(0.5);
    expect(LOW).toBeLessThan(F.needleFromDetail);
    expect(MEDIUM).toBeLessThan(F.needleFromDetail);
    expect(1).toBeGreaterThan(F.needleFromDetail);
  });

  it('ranks every shoot a far card at Low, at the phone\'s three pictures', () => {
    for (const px of MEASURES) expect(number(levelsOf(LOW, px, false), LEVEL_CARD)).toBe(count);
  }, 240000);

  it('ranks every shoot a far card at Medium, at a laptop\'s, a phone\'s and a tablet\'s picture', () => {
    for (const px of MEDIUM_MEASURES) expect(number(levelsOf(MEDIUM, px, false), LEVEL_CARD)).toBe(count);
  }, 240000);

  it('gives the full and the lighter make back to Medium with the word, by its share of the caps, and moves no other shoot', () => {
    for (const px of MEDIUM_MEASURES) {
      const off = levelsOf(MEDIUM, px, false);
      const on = levelsOf(MEDIUM, px, true);
      const full = number(on, LEVEL_FULL);
      const mid = number(on, LEVEL_MID);
      expect(full <= Math.round(F.fullMost * keep(MEDIUM))).toBe(true);
      expect(full + mid <= Math.round(F.midMost * keep(MEDIUM))).toBe(true);
      expect(number(on, LEVEL_THIN)).toBe(0);
      for (let i = 0; i < count; i += 1) if (on[i] !== off[i]) expect(on[i] === LEVEL_FULL || on[i] === LEVEL_MID).toBe(true);
    }
    // With the word Medium is as it was before the setting rose: at the sharp picture the lighter make stands at its cap.
    const sharp = levelsOf(MEDIUM, 1307, true);
    expect(number(sharp, LEVEL_MID) + number(sharp, LEVEL_FULL)).toBe(Math.round(F.midMost * keep(MEDIUM)));
  }, 240000);

  it('gives the full and the lighter make back to Low with the word, by its share of the caps, and moves no other shoot', () => {
    for (const px of MEASURES) {
      const off = levelsOf(LOW, px, false);
      const on = levelsOf(LOW, px, true);
      const full = number(on, LEVEL_FULL);
      const mid = number(on, LEVEL_MID);
      expect(full <= Math.round(F.fullMost * keep(LOW))).toBe(true);
      expect(full + mid <= Math.round(F.midMost * keep(LOW))).toBe(true);
      expect(number(on, LEVEL_THIN)).toBe(0);
      for (let i = 0; i < count; i += 1) if (on[i] !== off[i]) expect(on[i] === LEVEL_FULL || on[i] === LEVEL_MID).toBe(true);
    }
    // The word has shoots to give back: at the phone's sharp picture the lighter make stands at its cap.
    const sharp = levelsOf(LOW, 1307, true);
    expect(number(sharp, LEVEL_MID) + number(sharp, LEVEL_FULL)).toBe(Math.round(F.midMost * keep(LOW)));
  }, 240000);

  it('with the word liftlow alone ranks no shoot full or lighter at Low: a shoot that near is thin, within the thin cap', () => {
    const low = levelsOf(LOW, 1307, false, true);
    expect(number(low, LEVEL_FULL)).toBe(0);
    expect(number(low, LEVEL_MID)).toBe(0);
    expect(number(low, LEVEL_THIN)).toBe(Math.round(F.thinMost * keep(LOW)));
  }, 240000);

  it('leaves High as it was', () => {
    for (const detail of [1]) {
      for (const px of MEASURES) {
        const plain = [...levelsOf(detail, px, false)];
        expect(plain).toEqual([...levelsOf(detail, px, true)]);
      }
      expect(number(levelsOf(detail, 1307, false), LEVEL_MID) + number(levelsOf(detail, 1307, false), LEVEL_FULL)).toBe(Math.round(F.midMost * keep(detail)));
    }
  }, 240000);
});
