// THE LAY OVER THE TOP (decision (902), point 3, step 3): the look word `toplay`, a trial that the word all switches
// on, its forty-second (decision (931), point 1; lookSettings.fraser.topLay). Today an upper needle is parted at least half way to its side, so the
// top of a shoot is open down the middle and the twig shows from above. With the word a share of the upper needles
// of the two near makes (the full and the lighter) stands over the stem, shorter and lying along the shoot.
// Held here: the word and its three numbers; not one triangle, corner or needle more in any model; the stems and
// the buds do not move; a share of the needles moves and the others stay to the number; the thin make, its body,
// the far card and the far shoot's picture keep their bytes, so the first view does not move.

import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { KIND_BUD, KIND_STEM, makeTwig, shootLean, shootPicture, shootSideFacings, type TwigModel } from '../src/world/tree/twig';

const F = lookSettings.fraser;
/** The fir's models of a twig, as the fir counts them. */
const MODELS = F.variants + F.plainVariants;

const reset = (): void => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT, 'fraser', 'room', 'lights'] as const) setLook(word, false);
};
afterEach(reset);

/** Every model of a make under the word all, without the word (asked by its minus, since all now switches it on) and with it. */
function pair<T>(make: () => T): [T, T] {
  reset();
  lookFromAddress('?look=all,-toplay');
  const without = make();
  reset();
  lookFromAddress('?look=all');
  const withIt = make();
  return [without, withIt];
}

/** The needles of a model (four corners or more a needle, told apart by the corner's own needle number) that moved. */
function moved(a: TwigModel, b: TwigModel): { corners: number; of: number; woodMoved: number } {
  let corners = 0;
  let of = 0;
  let woodMoved = 0;
  for (let i = 0; i < a.kind.length; i += 1) {
    const wood = a.kind[i] === KIND_STEM || a.kind[i] === KIND_BUD;
    const differs = a.position[i * 3] !== b.position[i * 3] || a.position[i * 3 + 1] !== b.position[i * 3 + 1] || a.position[i * 3 + 2] !== b.position[i * 3 + 2];
    if (wood) woodMoved += differs ? 1 : 0;
    else {
      of += 1;
      corners += differs ? 1 : 0;
    }
  }
  return { corners, of, woodMoved };
}

describe('the lay over the top of the twig stands behind the word toplay', () => {
  // The pin was: off and outside the word all (decision (902), point 3). By decision (931), point 1 the word all
  // switches it on, its forty-second; a page is asked without it by a minus before it.
  it('is a trial word that the word all switches on, the forty-second (decision (931), point 1), left out by its own minus, with its three numbers', () => {
    expect(LOOK_TRIALS).toContain('toplay');
    expect(LOOK_KEPT).not.toContain('toplay');
    expect(LOOK_WITH_ALL.indexOf('toplay')).toBe(41);
    expect(lookOn('toplay')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('toplay')).toBe(true);
    lookFromAddress('?look=all,-toplay');
    expect(lookOn('toplay')).toBe(false);
    expect(F.topLay).toEqual({ share: 0.85, short: 0.4, along: 0.75 });
    // Shorter and lying along more than an upper needle is today.
    expect(F.topLay.short).toBeGreaterThan(F.topShort);
    expect(F.topLay.along).toBeGreaterThan(F.topAlong);
  });

  it('adds not one triangle, corner or needle to the two near makes, and moves no stem and no bud', () => {
    for (const level of [0, 1] as const) {
      for (const own of [undefined, F.restNeedle.make]) {
        if (level === 0 && own) continue;
        for (let variant = 0; variant < MODELS; variant += 1) {
          const [a, b] = pair(() => makeTwig(level, variant, F.modelSeed, undefined, own));
          expect(b.triangles).toBe(a.triangles);
          expect(b.needles).toBe(a.needles);
          expect(b.position.length).toBe(a.position.length);
          expect(Array.from(b.index)).toEqual(Array.from(a.index));
          expect(Array.from(b.kind)).toEqual(Array.from(a.kind));
          const m = moved(a, b);
          expect(m.woodMoved).toBe(0);
          // The upper needles of the share move, about half of the share of all. The others stay, corner for corner.
          expect(m.corners / m.of, `level ${level} variant ${variant}`).toBeGreaterThan(F.topLay.share * 0.35);
          expect(m.corners / m.of, `level ${level} variant ${variant}`).toBeLessThan(F.topLay.share * 0.6);
        }
      }
    }
  }, 120000);

  it('leaves the thin make, its body, the far card and the far shoot\'s picture as they are, byte for byte', () => {
    for (let variant = 0; variant < MODELS; variant += 1) {
      for (const make of [() => makeTwig(3, variant, F.modelSeed), () => makeTwig(3, variant, F.modelSeed, F.needlesFar.body), () => makeTwig(2, variant, F.modelSeed)]) {
        const [a, b] = pair(make);
        expect(Array.from(b.position)).toEqual(Array.from(a.position));
        expect(Array.from(b.index)).toEqual(Array.from(a.index));
      }
    }
    const [p0, p1] = pair(() => shootPicture(F.modelSeed).map((l) => Array.from(l.data)));
    expect(p1).toEqual(p0);
    const [l0, l1] = pair(() => shootLean(F.modelSeed).map((l) => Array.from(l.data)));
    expect(l1).toEqual(l0);
    const [s0, s1] = pair(() => shootSideFacings(F.modelSeed));
    expect(s1).toEqual(s0);
  }, 120000);
});
