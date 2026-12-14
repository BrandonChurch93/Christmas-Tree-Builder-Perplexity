// Step B (decisions (236), point 6, and (255), point 4): under the word `needle` a far shoot is traced from the
// needle as the near levels make it (with the words blade and bowroll where they are on), and its card is given
// the make's light and, under the word `gleam`, the gleam's. With the words off nothing moves.
import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { cardMakeDefines, cardShine } from '../src/world/tree/fraser';
import { shootLean, shootPicture, shootSideFacings } from '../src/world/tree/twig';

const SEED = lookSettings.fraser.modelSeed;
const WORDS = ['needle', 'gleam', 'blade', 'bowroll'] as const;
const digest = (data: Uint8Array): string => createHash('sha256').update(data).digest('hex');
const pictures = (): string => JSON.stringify([[shootPicture(SEED), shootLean(SEED)].map((levels) => levels.map((l) => digest(l.data))), shootSideFacings(SEED)]);
const set = (...on: readonly (typeof WORDS)[number][]): void => {
  for (const word of WORDS) setLook(word, on.includes(word));
};
/** How much of the flat card's picture the needles and the stem cover: the mean of its fourth number. */
const cover = (): number => {
  const top = shootPicture(SEED)[0]!;
  const P = lookSettings.fraser.card.picture;
  let sum = 0;
  for (let o = 0; o < P.along * P.across; o += 1) sum += top.data[o * 4 + 3]!;
  return sum / (P.along * P.across * 255);
};

describe('step B: the far shoot follows the make of the needle', () => {
  afterEach(() => set());

  it('traces the far picture once for each make, and the kept picture again to the last number with the words off', () => {
    const kept = pictures();
    const seen = new Set([kept]);
    for (const words of [['needle'], ['needle', 'blade'], ['needle', 'blade', 'bowroll']] as const) {
      set(...words);
      const made = pictures();
      expect(seen.has(made), words.join(' ')).toBe(false);
      seen.add(made);
      // The same make asked again is the same picture.
      expect(pictures()).toBe(made);
    }
    // The blade and the bowroll are makes of the word needle: without it they trace nothing else.
    set('blade', 'bowroll');
    expect(pictures()).toBe(kept);
    // The gleam is a light and no make: the picture does not move with it.
    set('needle');
    const needle = pictures();
    set('needle', 'gleam');
    expect(pictures()).toBe(needle);
    set();
    expect(pictures()).toBe(kept);
  });

  it('keeps the pictures the sizes and the bytes they had', () => {
    const size = (): number[][] => shootPicture(SEED).map((l) => [l.width, l.height, l.data.length]);
    const kept = size();
    set('needle', 'blade', 'bowroll');
    expect(size()).toEqual(kept);
    expect(shootLean(SEED).map((l) => l.data.length)).toEqual(kept.map((l) => l[2]));
  });

  it('covers less of the card with the narrower, shorter, pointed needle', () => {
    const kept = cover();
    set('needle');
    const needle = cover();
    set('needle', 'blade');
    const blade = cover();
    expect(needle).toBeLessThan(kept);
    expect(blade).toBeLessThan(needle);
    expect(blade).toBeGreaterThan(0.75 * kept);
  });

  it("gives the card the make's shine: the means of the fine line and of the broad shine by the make's own rule, and no line under the gleam", () => {
    const C = lookSettings.fraser.card.shine;
    const S = lookSettings.fraser.needleMake.shine;
    expect(cardShine()).toEqual([C[1], C[2]]);
    set('gleam');
    expect(cardShine()).toEqual([C[1], C[2]]);
    set('needle');
    const line = (S.line[0] + S.line[1]) / 2;
    expect(cardShine()[0]).toBeCloseTo(S.lineShare * line, 12);
    expect(cardShine()[1]).toBeCloseTo(0.3 + (S.lineGloss - 0.3) * line, 12);
    expect(cardShine()[0]).toBeLessThan(C[1]);
    set('needle', 'gleam');
    expect(cardShine()[0]).toBe(0);
    expect(cardShine()[1]).toBeCloseTo(0.3 + (S.lineGloss - 0.3) * line, 12);
  });

  it("gives the card the mean of the gleam's own colours: a table of nine that is the mean of what each needle's number does", () => {
    set('needle');
    expect(Object.keys(cardMakeDefines())).toEqual(['CARD_EDGE']);
    const S = lookSettings.fraser.needleMake.shine;
    expect(Number(cardMakeDefines().CARD_EDGE)).toBeCloseTo((S.edge[1] * (1 - S.edge[0])) / 2, 4);
    set('needle', 'gleam');
    const text = cardMakeDefines().CARD_SKIN!;
    const m = /^mat3\((.*)\)$/.exec(text)![1]!.split(', ').map(Number);
    expect(m).toHaveLength(9);
    // The table by columns: a colour c goes to the sum of c's three numbers times their columns.
    const through = (c: readonly number[]): number[] => [0, 1, 2].map((r) => c[0]! * m[r]! + c[1]! * m[3 + r]! + c[2]! * m[6 + r]!);
    // The same by the needles one by one, as the drawing does it for a real needle.
    const all = lookSettings.fraser.needleLight;
    const L = { ...all, ...all.variants[all.variant - 1]! };
    const one = (c: readonly number[], number: number): number[] => {
      const w = [0.2126, 0.7152, 0.0722];
      const grey = (x: readonly number[]): number => w[0]! * x[0]! + w[1]! * x[1]! + w[2]! * x[2]!;
      let a = c.map((v, k) => v + L.bloom[k]! * grey(c));
      const own = number < 0 ? number * L.dark : number;
      const tone = Math.max(1 + L.tone * own, 0.15);
      a = [a[0]! * tone * (1 + L.hue * own), a[1]! * tone, a[2]! * tone * (1 - 1.5 * L.hue * own)];
      const g = grey(a);
      return a.map((v) => g + (v - g) * (1 + L.deep * Math.max(-own, 0)));
    };
    const green = [0.09, 0.16, 0.05];
    const mean = [0, 0, 0];
    const n = 4000;
    for (let i = 0; i < n; i += 1) one(green, ((i + 0.5) / n) * 2 - 1).forEach((v, k) => (mean[k] = mean[k]! + v / n));
    through(green).forEach((v, k) => expect(v).toBeCloseTo(mean[k]!, 3));
  });
});
