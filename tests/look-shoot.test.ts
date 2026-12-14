import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_WITH_ALL, LOOK_TRIALS, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { growTree } from '../src/world/tree/grow';
import { KIND_BUD, KIND_FLAT_NEEDLE, KIND_NEEDLE, KIND_STEM, makeTwig, type TwigModel } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const M = F.shootMake;
const WORDS = ['fraser', 'lights', 'boughs', 'size', 'whorl', 'shoot'] as const;

afterEach(() => {
  for (const word of WORDS) setLook(word, false);
});

const corners = (t: TwigModel, kind: number): number[] => {
  const list: number[] = [];
  for (let i = 0; i < t.kind.length; i += 1) if (t.kind[i] === kind) list.push(i);
  return list;
};
/** How far the stem of a twig of one shoot alone rises off its own line, in metres. */
const rise = (t: TwigModel): number => Math.max(...corners(t, KIND_STEM).map((i) => t.position[i * 3 + 2]!));

describe('the make of a young shoot: a trial behind the word shoot', () => {
  it('is a trial word that is off, and no word of all turns it on', () => {
    expect(LOOK_TRIALS).toContain('shoot');
    lookFromAddress('?look=all');
    expect(lookOn('shoot')).toBe(false);
    for (const word of LOOK_WITH_ALL) setLook(word, false);
  });

  it('with the word off makes every level as it stands, and with it on the same twig again', () => {
    for (const level of [0, 1, 2, 3] as const) {
      const off = makeTwig(level, 0, F.modelSeed);
      setLook('shoot', true);
      const on = makeTwig(level, 0, F.modelSeed);
      const again = makeTwig(level, 0, F.modelSeed);
      setLook('shoot', false);
      const back = makeTwig(level, 0, F.modelSeed);
      expect(Array.from(back.position)).toEqual(Array.from(off.position));
      expect(Array.from(again.position)).toEqual(Array.from(on.position));
      expect(back.triangles).toBe(off.triangles);
    }
  });

  it('lays the main shoot on its own wood: the stem of a single shoot no longer rises off its line', () => {
    const plain = F.variants;
    const off = makeTwig(0, plain, F.modelSeed);
    expect(rise(off)).toBeGreaterThan(F.shootLength * 0.05);
    setLook('shoot', true);
    const on = makeTwig(0, plain, F.modelSeed);
    expect(rise(on)).toBeLessThanOrEqual(F.stemRadius[0] + F.shootLength * M.lift + 1e-6);
  });

  it('tells every corner where its needle, its ring of the stem or its bud stands on the shoot', () => {
    for (const level of [0, 1, 3] as const) {
      const t = makeTwig(level, 0, F.modelSeed);
      expect(t.foot.length).toBe(t.kind.length);
      const reach = F.needleLength[1] * 1.6;
      for (const kind of [KIND_NEEDLE, KIND_FLAT_NEEDLE, KIND_STEM, KIND_BUD]) {
        for (const i of corners(t, kind)) expect(Math.abs(t.position[i * 3 + 1]! - t.foot[i]!)).toBeLessThan(reach);
      }
    }
    // A far card's corners stand where they are: the card follows its twig's length whole.
    const card = makeTwig(2, 0, F.modelSeed);
    for (let i = 0; i < card.kind.length; i += 1) expect(card.foot[i]).toBe(card.position[i * 3 + 1]);
  });

  it('costs no triangle on the full level, and says what the denser thin needles and the lighter cluster cost', () => {
    const off = [0, 1, 3].map((level) => makeTwig(level as 0 | 1 | 3, 0, F.modelSeed));
    setLook('shoot', true);
    const on = [0, 1, 3].map((level) => makeTwig(level as 0 | 1 | 3, 0, F.modelSeed));
    expect(on[0]!.triangles).toBe(off[0]!.triangles);
    // The lighter level: two smaller buds at each of the three tips, and no needle more while its share is 1.
    const cluster = M.buds >= 3 ? 3 * 2 * M.budSides[0] * M.budSides[1] * 2 : 0;
    expect(M.dense[1]).toBe(1);
    expect(on[1]!.triangles - off[1]!.triangles).toBe(cluster);
    // The thin level: one triangle a needle, as many more as the share says.
    const more = on[2]!.needles / off[2]!.needles;
    expect(more).toBeGreaterThan(M.dense[2] * 0.95);
    expect(more).toBeLessThan(M.dense[2] * 1.05);
    expect(on[2]!.triangles - off[2]!.triangles).toBe(on[2]!.needles - off[2]!.needles);
  });

  it('moves nothing of the growth: the same twigs and the same hang points with the word on', () => {
    for (const word of ['fraser', 'boughs', 'size', 'whorl'] as const) setLook(word, true);
    const off = growTree('fraser', 6, config.seed);
    setLook('shoot', true);
    const on = growTree('fraser', 6, config.seed);
    expect(on.hangCount).toBe(off.hangCount);
    expect(on.twigCount).toBe(off.twigCount);
    expect(Array.from(on.twigs.subarray(0, 700))).toEqual(Array.from(off.twigs.subarray(0, 700)));
    expect(Array.from(on.limbs.subarray(0, 800))).toEqual(Array.from(off.limbs.subarray(0, 800)));
  });
});
