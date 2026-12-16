// The quiet bud (the look word `quietbud`: decision (824), point 4). A trial, off and outside the word all. With it
// a bud is a darker, greyer brown, matt, and smaller by a third; no triangle more or less, and nothing but the bud moves.
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { KIND_BUD, makeTwig, type TwigModel } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const Q = F.quietBud;

afterEach(() => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
});

/** The corners of a twig's buds, and how far the buds at its farthest tip reach along the twig. */
const buds = (t: TwigModel): { corners: number; span: number } => {
  let corners = 0;
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < t.kind.length; i += 1) {
    if (t.kind[i] !== KIND_BUD) continue;
    corners += 1;
    high = Math.max(high, t.position[i * 3 + 1]!);
  }
  for (let i = 0; i < t.kind.length; i += 1) {
    if (t.kind[i] !== KIND_BUD) continue;
    const y = t.position[i * 3 + 1]!;
    if (high - y < F.budRadius * 6) low = Math.min(low, y);
  }
  return { corners, span: high - low };
};

describe('the quiet bud stands behind the word quietbud', () => {
  it('is a trial word that is off and outside the word all', () => {
    expect(LOOK_TRIALS).toContain('quietbud');
    expect(LOOK_KEPT).not.toContain('quietbud');
    expect(LOOK_WITH_ALL).not.toContain('quietbud');
    expect(lookOn('quietbud')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('quietbud')).toBe(false);
    lookFromAddress('?look=all,nearneedle,quietbud');
    expect(lookOn('quietbud')).toBe(true);
  });

  it('holds its numbers: darker and greyer than the bud of the word needle, matt, a third smaller', () => {
    expect(Q).toEqual({ colour: [0.07, 0.06, 0.052], size: 0.67, shine: 0, edge: 0.12 });
    const was = F.needleMake.bud.colour;
    const light = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    expect(light(Q.colour)).toBeLessThan(light(was) * 0.65);
    // Greyer: its red stands less far over its blue, so a warm lamp does not turn it orange.
    expect(Q.colour[0] / Q.colour[2]).toBeLessThan(1.4);
    expect(was[0] / was[2]).toBeGreaterThan(2.2);
    expect(Q.colour[0]).toBeGreaterThan(Q.colour[1]);
    expect(Q.colour[1]).toBeGreaterThan(Q.colour[2]);
  });

  it('makes every bud smaller by its share at the full and the lighter level, and moves nothing else', () => {
    for (const level of [0, 1] as const) {
      const off = makeTwig(level, F.variants, F.modelSeed);
      setLook('quietbud', true);
      const on = makeTwig(level, F.variants, F.modelSeed);
      setLook('quietbud', false);
      expect(on.triangles).toBe(off.triangles);
      expect(buds(on).corners).toBe(buds(off).corners);
      expect(buds(on).span / buds(off).span).toBeGreaterThan(Q.size * 0.93);
      expect(buds(on).span / buds(off).span).toBeLessThan(Q.size * 1.07);
      let moved = 0;
      for (let i = 0; i < off.kind.length; i += 1) {
        if (off.kind[i] === KIND_BUD) continue;
        for (let k = 0; k < 3; k += 1) if (on.position[i * 3 + k] !== off.position[i * 3 + k]) moved += 1;
      }
      expect(moved).toBe(0);
    }
  });
});
