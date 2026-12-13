import { afterEach, describe, expect, it } from 'vitest';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { KIND_BUD, makeTwig, type TwigModel } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const M = F.shootMake;

afterEach(() => {
  setLook('shoot', false);
});

/** How many corners the buds of a twig have, and how far the buds of its longest reach along the twig. */
const buds = (t: TwigModel): { corners: number; span: number } => {
  let corners = 0;
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < t.kind.length; i += 1) {
    if (t.kind[i] !== KIND_BUD) continue;
    corners += 1;
    // The bud at the main shoot's tip stands farthest along the twig: its own corners lie within a bud of it.
    high = Math.max(high, t.position[i * 3 + 1]!);
  }
  for (let i = 0; i < t.kind.length; i += 1) {
    if (t.kind[i] !== KIND_BUD) continue;
    const y = t.position[i * 3 + 1]!;
    if (high - y < F.budRadius * 6) low = Math.min(low, y);
  }
  return { corners, span: high - low };
};

describe('the bud of a young shoot under the word shoot: its colour and its size, at no triangle', () => {
  it('is the matt brown of the close tips and no longer an orange: more green and more blue to its red than as it stands', () => {
    const now = F.colour.bud;
    const tan = M.budColour;
    expect(tan[1] / tan[0]).toBeGreaterThan(now[1] / now[0] + 0.15);
    expect(tan[2] / tan[0]).toBeGreaterThan(now[2] / now[0] + 0.15);
    // Paler than the wood of a shoot it is not: a bud is a knot of dry scales, not a white bead.
    expect(tan[0]).toBeLessThan(0.25);
    expect(tan[0]).toBeGreaterThan(tan[1]);
    expect(tan[1]).toBeGreaterThan(tan[2]);
  });

  it('keeps the one bud of the lighter level at the size its knot is set to, which is its own, and adds no corner', () => {
    const plain = F.variants;
    const off = buds(makeTwig(1, plain, F.modelSeed));
    setLook('shoot', true);
    const on = buds(makeTwig(1, plain, F.modelSeed));
    expect(on.corners).toBe(off.corners);
    expect(on.span / off.span).toBeGreaterThan(M.budKnot * 0.93);
    expect(on.span / off.span).toBeLessThan(M.budKnot * 1.07);
    // At 1.6 the bud read as a cork beside a bulb in the film: it stands at its own size.
    expect(M.budKnot).toBe(1);
  });

  it('leaves the three buds of the full level at their own size, and every level at its own triangles', () => {
    const plain = F.variants;
    const off = makeTwig(0, plain, F.modelSeed);
    const lighter = makeTwig(1, plain, F.modelSeed);
    setLook('shoot', true);
    const on = makeTwig(0, plain, F.modelSeed);
    expect(buds(on).corners).toBe(buds(off).corners);
    expect(buds(on).span / buds(off).span).toBeGreaterThan(0.93);
    expect(buds(on).span / buds(off).span).toBeLessThan(1.07);
    expect(on.triangles).toBe(off.triangles);
    expect(makeTwig(1, plain, F.modelSeed).triangles).toBe(lighter.triangles);
  });
});
