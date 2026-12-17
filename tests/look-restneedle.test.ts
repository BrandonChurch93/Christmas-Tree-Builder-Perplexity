// The near needle at rest (the look word `restneedle`: decision (888), points 3 to 5, step 1). A trial, off by
// itself; the word all switches it on (decision (909), point 4). With it, in a frame at rest under High's ask (where the needles of the word needlesfar
// stand), the fir's nearest shoots take the lighter make, and that make has 800 needles to a metre at a needle's
// own breadth. A move is sorted as before; its 145 lighter shoots carry the new make, 20,764 triangles (told as 22,600)
// (decision (893), point 2). THE TWO BOUNDS: 2,600,000 triangles in motion (needlesFar.bound, High's
// maxTriangles), 3,200,000 for a frame at rest (restNeedle.bound); what the word adds is reckoned here by the makes'
// own triangles and stays inside the difference.

import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { readFileSync } from 'node:fs';
import { LEVEL_CARD, LEVEL_FULL, LEVEL_MID, LEVEL_THIN, nearStudyOf, restNearOf, sortTwigs, type ThinStudy } from '../src/world/tree/fraser';
import { TWIG_FLOATS } from '../src/world/tree/grow';
import { makeTwig } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const R = F.restNeedle;
/** The fir's models of a twig, as the fir counts them. */
const MODELS = F.variants + F.plainVariants;
/** A lens so near that a needle is wider in the picture than the full make asks. */
const PX = 1000;
const AT = (F.needleWidth * PX) / (F.fullAbovePx * 2);
/** A study as a frame at rest gives it: every shoot may be thin. */
const STUDY: ThinStudy = { from: 0, most: 100000, crown: null };

afterEach(() => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
});

/** `n` shoots in a row before the lens, each a little farther than the last, all asking the full make. */
function row(n: number): Float32Array {
  const twigs = new Float32Array(n * TWIG_FLOATS);
  for (let i = 0; i < n; i += 1) twigs.set([0, 0, -AT - i * 1e-6, 1, 0, 0, 0.0001], i * TWIG_FLOATS);
  return twigs;
}

const makes = (levels: Uint8Array): { full: number; mid: number; thin: number; card: number } => ({
  full: levels.filter((l) => l === LEVEL_FULL).length,
  mid: levels.filter((l) => l === LEVEL_MID).length,
  thin: levels.filter((l) => l === LEVEL_THIN).length,
  card: levels.filter((l) => l === LEVEL_CARD).length,
});

/** The triangles of one make of a twig, the mean of the fir's models. */
function triangles(level: 0 | 1 | 2 | 3, body?: Parameters<typeof makeTwig>[3], own?: Parameters<typeof makeTwig>[4]): number {
  let sum = 0;
  for (let variant = 0; variant < MODELS; variant += 1) sum += makeTwig(level, variant, F.modelSeed, body, own).index.length / 3;
  return sum / MODELS;
}

describe('the near needle at rest stands behind the word restneedle', () => {
  // The pin was: off and outside the word all, on by ?look=all,restneedle alone (decision (888), point 5). By
  // decision (909), point 4 the word all switches it on, its thirty-ninth; a page is asked without it by -restneedle.
  it('is a trial that the word all switches on, the thirty-ninth (decision (909), point 4); a page is asked without it by -restneedle', () => {
    expect(LOOK_TRIALS).toContain('restneedle');
    expect(LOOK_KEPT).not.toContain('restneedle');
    expect(LOOK_WITH_ALL.indexOf('restneedle')).toBe(38);
    expect(lookOn('restneedle')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('restneedle')).toBe(true);
    lookFromAddress('?look=all,-restneedle');
    expect(lookOn('restneedle')).toBe(false);
    lookFromAddress('?look=all,restneedle');
    expect(lookOn('restneedle')).toBe(true);
  });

  it('holds its numbers, and the two bounds stand side by side: 2,600,000 in motion, 3,200,000 at rest', () => {
    expect(R).toEqual({ mid: 1050, added: 500, make: { density: 800, widen: 1 }, bound: 3200000, near: { soft: 0.7, wide: 0.87 } });
    expect(F.needlesFar.bound).toBe(2600000);
    expect(config.levels.high.maxTriangles).toBe(2600000);
    expect(R.bound).toBe(3200000);
    // Medium and Low keep their bounds.
    expect(config.levels.medium.maxTriangles).toBe(1200000);
    expect(config.levels.low.maxTriangles).toBe(450000);
  });

  it('a move is sorted as it was: with no study the word changes nothing', () => {
    const n = 3000;
    const twigs = row(n);
    const before = [...sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n), 1, undefined, [2000, 3000])];
    setLook('restneedle', true);
    expect([...sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n), 1, undefined, [2000, 3000])]).toEqual(before);
  });

  it('at rest, at High, the nearest shoots are lighter by the word\'s caps and the full make keeps its cap', () => {
    const n = 3000;
    const twigs = row(n);
    const sorted = (): Uint8Array => sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n), 1, undefined, [2000, 3000], true, F.cardBelowPx, STUDY);
    const off = sorted();
    expect(makes(off.subarray(0, 2000))).toEqual({ full: F.fullMost, mid: F.midMost - F.fullMost, thin: 2000 - F.midMost, card: 0 });
    expect(makes(off.subarray(2000))).toEqual({ full: 0, mid: F.twiglet.caps[1], thin: 1000 - F.twiglet.caps[1], card: 0 });
    setLook('restneedle', true);
    const on = sorted();
    expect(makes(on.subarray(0, 2000))).toEqual({ full: F.fullMost, mid: R.mid - F.fullMost, thin: 2000 - R.mid, card: 0 });
    expect(makes(on.subarray(2000))).toEqual({ full: 0, mid: R.added, thin: 1000 - R.added, card: 0 });
    // The nearest first: every lighter shoot stands before every thin one.
    expect(on.subarray(0, 2000).lastIndexOf(LEVEL_MID)).toBe(R.mid - 1);
  });

  it('under High\'s ask the word changes nothing, at rest or in a move', () => {
    const n = 3000;
    const twigs = row(n);
    for (const detail of [0, 0.4615]) {
      const before = [...sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n), detail, undefined, [2000, 3000], true, F.cardBelowPx, STUDY)];
      setLook('restneedle', true);
      expect([...sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n), detail, undefined, [2000, 3000], true, F.cardBelowPx, STUDY)]).toEqual(before);
      setLook('restneedle', false);
    }
  });

  it('the older word nearneedle wins where both are on', () => {
    const n = 3000;
    const twigs = row(n);
    setLook('nearneedle', true);
    const alone = [...sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n), 1, undefined, [2000, 3000], true, F.cardBelowPx, STUDY)];
    setLook('restneedle', true);
    expect([...sortTwigs(twigs, n, [0, 0, 0], PX, new Uint8Array(n), 1, undefined, [2000, 3000], true, F.cardBelowPx, STUDY)]).toEqual(alone);
  });

  it('its make has 800 needles to a metre at a needle\'s own breadth, as the full make has; the make without it is as it was', () => {
    expect(R.make.density).toBe(F.levels[0]!.density);
    expect(R.make.widen).toBe(F.levels[0]!.widen);
    expect(F.levels[1]).toEqual({ density: 600, widen: 1.1 });
    for (let variant = 0; variant < MODELS; variant += 1) {
      const plain = makeTwig(1, variant, F.modelSeed);
      const same = makeTwig(1, variant, F.modelSeed, undefined, F.levels[1]);
      const own = makeTwig(1, variant, F.modelSeed, undefined, R.make);
      expect([...same.index]).toEqual([...plain.index]);
      expect([...same.position]).toEqual([...plain.position]);
      expect(own.index.length).toBeGreaterThan(plain.index.length);
    }
    // By the needles' count: four thirds of the make without the word, to within the twig's stems and buds.
    const share = triangles(1, undefined, R.make) / triangles(1);
    expect(share).toBeGreaterThan(1.2);
    expect(share).toBeLessThan(800 / 600 + 0.01);
  });

  it('a move carries the new make on its lighter shoots alone: 20,764 triangles by the mean of all the models (told as 22,600 by four of them), inside the bound in motion', () => {
    // The lighter shoots of a move, by the caps without the word: the tree's own and the added ones.
    const lighter = F.midMost - F.fullMost + F.twiglet.caps[1];
    expect(lighter).toBe(145);
    const added = lighter * (triangles(1, undefined, R.make) - triangles(1));
    expect(Math.round(added)).toBe(20764);
    // The move's page stands under 2,600,000 less its spare; with the make it is still under 2,600,000.
    expect(added).toBeLessThanOrEqual(F.needlesFar.spare);
    expect(F.needlesFar.bound - F.needlesFar.spare + added).toBeLessThanOrEqual(F.needlesFar.bound);
    expect(F.needlesFar.bound).toBeLessThan(R.bound);
  });

  it('what it adds at rest stays inside the difference of the two bounds, by the makes\' own triangles', () => {
    // A shoot made lighter was a thin shoot with the body of the word needlesfar; it costs the difference of the two.
    const lighter = triangles(1, undefined, R.make);
    const thin = triangles(3, F.needlesFar.body);
    expect(lighter).toBeGreaterThan(thin);
    // The shoots that are lighter with the word and were not without it: the tree's own and the added ones.
    const more = R.mid - F.midMost + (R.added - F.twiglet.caps[1]);
    expect(more).toBe(1400);
    const added = more * (lighter - thin);
    expect(added).toBeLessThanOrEqual(R.bound - F.needlesFar.bound);
    // The page without the word stands under the bound in motion less its spare; with it, under the bound at rest.
    expect(F.needlesFar.bound - F.needlesFar.spare + added).toBeLessThanOrEqual(R.bound);
  });

  // THE MEND OF THE GREEN (decision (893), point 4): the lighter make stood a brighter and yellower green than the
  // thin make beside it, since a thin shoot at rest is painted by the near lamp's rule and the pair and the lighter
  // one was not. With the word the fir's lighter make takes that paint at rest, with two numbers of its own.
  it('at rest the lighter make takes the thin make\'s paint, the near lamp\'s rule with two numbers of its own', () => {
    expect(restNearOf()).toEqual([R.near.soft * R.near.soft, R.near.wide]);
    expect(restNearOf()).not.toEqual(nearStudyOf(true));
    const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    // Only the crown's lighter make, only with the word, only where the thin make carries the study's body.
    expect(text).toContain("const rests = level === LEVEL_MID && crown && thinBody !== undefined && lookOn('restneedle');");
    expect(text).toContain("const pairs = ((level === LEVEL_THIN && bodyFrom !== null) || rests) && lookOn('needlespair') && !lookOn('nearlamp');");
    expect(text).toContain('...(level === LEVEL_THIN ? nearlampDefines(nearOn) : {}), ...(rests ? nearlampDefines(nearOn) : {})');
    // The thin make's line stands as it stood; the lighter make's own numbers are set after it, at rest alone.
    expect(text).toContain('if (b.near) b.near.set(...nearStudyOf(study !== null));');
    expect(text).toContain('if (b.near && b.rests && study) b.near.set(...restNearOf());');
  });
});
