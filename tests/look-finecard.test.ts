// The look word `finecard` (decision (630), point 3 (b)): the far shoot's combed picture with larger sizes above its
// own, for a shoot seen from near. Kept under the word all by decision (635), point 6 (a); off with no word. Held
// here: with the word off nothing
// is defined and no picture moves; with it the sizes that stood stand under the new ones byte for byte; and by the
// count of tools/look-makes.mjs no far shoot's place covers two screen dots at the nearest view of 2160 rows on
// High, with no shoot at another make and no triangle more.
import { spawnSync } from 'node:child_process';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { combDefines } from '../src/world/tree/fraser';
import { cardFinerSizes, shootLean, shootPicture, shootSideFacings } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const C = F.comb;
const P = F.card.picture;
const SEED = F.modelSeed;
const UP = F.fineCard.sizes;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'finecard'] as const) setLook(word, false);
});

const bytes = (levels: { data: Uint8Array }[]): string[] => levels.map((l) => Buffer.from(l.data).toString('base64'));
const sizes = (levels: { width: number; height: number }[]): number[][] => levels.map((l) => [l.width, l.height]);
const held = (levels: { data: Uint8Array }[]): number => levels.reduce((sum, l) => sum + l.data.length, 0);
/** The share of a size's places the plain cut leaves standing. */
const cut = (l: { data: Uint8Array; width: number; height: number }): number => {
  let n = 0;
  for (let o = 3; o < l.data.length; o += 4) if (l.data[o]! >= C.cut * 255) n += 1;
  return n / (l.width * l.height);
};

describe('the far shoot from near stands behind the word finecard', () => {
  it('is a trial word that is off with no word, and kept under the word all (decision (635))', () => {
    expect(LOOK_TRIALS).toContain('finecard');
    expect(LOOK_KEPT).not.toContain('finecard');
    expect(LOOK_WITH_ALL).toContain('finecard');
    expect(lookOn('finecard')).toBe(false);
    expect(UP).toBe(2);
  });

  it('with the word off nothing is defined and no picture moves; without the word comb it does nothing', () => {
    const plain = [bytes(shootPicture(SEED)), bytes(shootLean(SEED))];
    setLook('finecard', true);
    expect(cardFinerSizes()).toBe(0);
    expect(combDefines()).toEqual({});
    expect([bytes(shootPicture(SEED)), bytes(shootLean(SEED))]).toEqual(plain);
    setLook('finecard', false);
    setLook('comb', true);
    expect(cardFinerSizes()).toBe(0);
    expect(combDefines()).toEqual({ CARD_COMB: C.cut.toFixed(3), CARD_COMB_SIZE: `${P.along.toFixed(1)}, ${(C.across * 2).toFixed(1)}`, CARD_COMB_FAR: C.far.toFixed(1) });
    const combed = [bytes(shootPicture(SEED)), bytes(shootLean(SEED))];
    expect(sizes(shootPicture(SEED))[0]).toEqual([P.along, C.across * 2]);
    // On and off again: the comb's pictures come back to the byte.
    setLook('finecard', true);
    expect(sizes(shootPicture(SEED))[0]).toEqual([P.along << UP, (C.across << UP) * 2]);
    setLook('finecard', false);
    expect([bytes(shootPicture(SEED)), bytes(shootLean(SEED))]).toEqual(combed);
  });

  it('with the word the sizes that stood stand under the larger ones, byte for byte', () => {
    setLook('comb', true);
    const tone = shootPicture(SEED);
    const lean = shootLean(SEED);
    const side = JSON.stringify(shootSideFacings(SEED));
    const before = [bytes(tone), bytes(lean)];
    const heldBefore = held(tone) + held(lean);
    setLook('finecard', true);
    expect(cardFinerSizes()).toBe(UP);
    const fine = shootPicture(SEED);
    const fineLean = shootLean(SEED);
    expect(sizes(fine).slice(0, UP + 1)).toEqual([[1024, 512], [512, 256], [256, 128]]);
    expect(sizes(fineLean)).toEqual(sizes(fine));
    // Every size halves evenly down to one place: a graphics card takes the row of sizes as it is.
    for (let k = 1; k < fine.length; k += 1) expect([fine[k]!.width, fine[k]!.height]).toEqual([Math.max(1, fine[k - 1]!.width >> 1), Math.max(1, fine[k - 1]!.height >> 1)]);
    expect(fine[fine.length - 1]!.data.length).toBe(4);
    // A shoot whose place took half a screen dot or less reads the very places it read.
    expect(bytes(fine).slice(UP)).toEqual(before[0]);
    expect(bytes(fineLean).slice(UP)).toEqual(before[1]);
    expect(JSON.stringify(shootSideFacings(SEED))).toBe(side);
    // The shader is told the larger picture, and the size from which the pattern cuts again stands as many lower.
    expect(combDefines()).toEqual({ CARD_COMB: C.cut.toFixed(3), CARD_COMB_SIZE: '1024.0, 512.0', CARD_COMB_FAR: (C.far + UP).toFixed(1) });
    // What the two pictures hold more: 5.0 megabytes.
    expect(held(fine) + held(fineLean) - heldBefore).toBe(5242880);
  });

  it('the larger sizes are the same needles: the plain cut leaves about the cover the comb\'s own largest size has', () => {
    setLook('comb', true);
    setLook('finecard', true);
    const fine = shootPicture(SEED);
    const own = cut(fine[UP]!);
    for (let k = 0; k < UP; k += 1) {
      // Finer places count a needle's edge more truly, so the cover is a little under the coarser size's.
      expect(cut(fine[k]!)).toBeLessThanOrEqual(own);
      expect(cut(fine[k]!)).toBeGreaterThan(own * 0.9);
    }
    // A needle's breadth in places of the largest size: wide enough for its edge to be cut where it stands.
    expect((F.needleWidth / ((2 * F.card.half) / (C.across << UP)))).toBeGreaterThan(12);
  });

  it('by the count: at the nearest view of 2160 rows on High no far shoot\'s place covers two screen dots, and no shoot changes its make', () => {
    const tool = new URL('../tools/look-makes.mjs', import.meta.url).pathname;
    interface Side { triangles: number; cardDotAcross: number[]; cardDotAlong: number[]; cardsOverTwoDots: number; cardsAlongOverTwoDots: number; drawn: Record<string, number> }
    interface View { rows: number; level: string; cardPlacesAcross: number; cardPictureBytes: number; fir: Side; without: { fir: Side; firMoved: { shoots: number }; greensMoved: { shoots: number } } }
    // The tool counts with the kept list, where the word now stands: asked plainly it tells the count with the word,
    // and asked with the word taken off (-finecard) the count without it and the shoots that change their make.
    // The count is of a moving frame (--moving), where the far cards are the most: at rest in this picture the kept
    // list draws thousands of them as real needles (needlespair, decision (769), point 3).
    const ask = (...words: string[]): View[] => {
      const run = spawnSync(process.execPath, [tool, '--view', 'first,nearest', ...words, '--moving', '--json'], { encoding: 'utf8' });
      expect(run.status, run.stderr).toBe(0);
      return JSON.parse(run.stdout) as View[];
    };
    const off = ask('--words', '-finecard');
    const [first, nearest] = ask().map((v, i) => ({ ...v, without: { ...off[i]!.without, fir: off[i]!.fir } }));
    expect([nearest!.rows, nearest!.level]).toEqual([2160, 'high']);
    // Without the word: 10,268 of the 14,626 shoots in the picture, the widest place 4.55 screen dots.
    // The numbers are by the page's own lens for the classic design (decision (654), point 4). The tool had framed
    // a tree with no dressing, its lens 22 mm farther off: it read 10,312 of 14,401 and 4.51.
    expect(nearest!.without.fir.cardsOverTwoDots).toBe(10268);
    expect(nearest!.without.fir.cardDotAcross[2]).toBeCloseTo(4.55, 2);
    // With it: none, across or along.
    expect(nearest!.cardPlacesAcross).toBe(C.across << UP);
    expect(nearest!.fir.cardsOverTwoDots).toBe(0);
    expect(nearest!.fir.cardsAlongOverTwoDots).toBe(0);
    expect(nearest!.fir.cardDotAcross[2]).toBeLessThan(1.2);
    expect(nearest!.fir.cardDotAlong[2]).toBeLessThan(1);
    // No shoot at another make at either view: no triangle and no draw call more.
    for (const v of [first!, nearest!]) {
      expect(v.without.firMoved.shoots).toBe(0);
      expect(v.without.greensMoved.shoots).toBe(0);
      expect(v.fir.triangles).toBe(v.without.fir.triangles);
      expect(v.fir.drawn).toEqual(v.without.fir.drawn);
    }
    expect(nearest!.cardPictureBytes).toBe(2 * 2796204);
  }, 60000);
});
