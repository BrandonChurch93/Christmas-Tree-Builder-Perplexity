import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import * as exact from '../src/core/exact';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { drawnTwigs } from '../src/world/tree/fraser';
import { growTree, hangPoint, reachAt, type GrownTree } from '../src/world/tree/grow';
import { crownShade, shadeAt, type CrownShade } from '../src/world/tree/shade';

const lights = lookSettings.roomLight.living.lights.map((l) => l.at);

describe('the shade a crown gives itself', () => {
  let tree: GrownTree;
  let shade: CrownShade;
  beforeAll(() => {
    setLook('fraser', true);
    tree = growTree('fraser', 7.5, config.seed);
    shade = crownShade(drawnTwigs(tree), lights);
  });
  afterAll(() => setLook('fraser', false));

  it('is the same every time it is worked out', () => {
    const again = crownShade(drawnTwigs(tree), lights);
    const digest = (s: CrownShade): string => createHash('sha256').update(s.sky).update(s.lit).digest('hex');
    expect(digest(again)).toBe(digest(shade));
    expect([again.nx, again.ny, again.nz]).toEqual([shade.nx, shade.ny, shade.nz]);
  });

  it('is dark by the trunk inside the crown and open above the tree and beside it', () => {
    const y = tree.height * 0.45;
    const inside = shadeAt(shade, 0.04, y, 0.04);
    const above = shadeAt(shade, 0, tree.height + 0.05, 0);
    const beside = shadeAt(shade, reachAt(tree, y) + 0.2, y, 0);
    expect(inside.sky).toBeLessThan(0.2);
    expect(above.sky).toBeGreaterThan(0.95);
    expect(beside.sky).toBeGreaterThan(0.45);
    expect(beside.sky).toBeGreaterThan(inside.sky * 3);
  });

  it('shades the far side of the crown from a light and leaves the near side lit', () => {
    // The second light of the living room (the lamps) stands on the +z side, the first view's side.
    const lamp = lights[1]!;
    const y = tree.height * 0.4;
    const r = reachAt(tree, y) * 0.9;
    const n = exact.hypot(lamp[0], lamp[2]);
    // The near side is asked clear of the crown, half a reach beyond the outline: nearer in, one limb that happens
    // to rise past the place decides the answer. The far side is asked inside the outline.
    const o = reachAt(tree, y) * 1.5;
    const near = shadeAt(shade, (lamp[0] / n) * o, y, (lamp[2] / n) * o);
    const far = shadeAt(shade, (-lamp[0] / n) * r, y, (-lamp[2] / n) * r);
    expect(near.lit[1]).toBeGreaterThan(0.5);
    expect(far.lit[1]).toBeLessThan(0.1);
  });

  it('keeps every number between nothing and all', () => {
    for (const v of [shadeAt(shade, 0.3, 1, 0.2), shadeAt(shade, -9, -9, -9), shadeAt(shade, 9, 9, 9)]) {
      expect(v.sky).toBeGreaterThanOrEqual(0);
      expect(v.sky).toBeLessThanOrEqual(1);
      for (const l of v.lit) {
        expect(l).toBeGreaterThanOrEqual(0);
        expect(l).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('the hang points of the real Fraser fir', () => {
  afterAll(() => setLook('fraser', false));

  it('are all out where a visitor sees them, and no fewer than the stand-in tree offers', () => {
    const outside = lookSettings.fraser.growth.hangOutside;
    for (const feet of [6, 7.5]) {
      setLook('fraser', false);
      const before = growTree('fraser', feet, config.seed).hangCount;
      setLook('fraser', true);
      const real = growTree('fraser', feet, config.seed);
      expect(real.hangCount).toBeGreaterThanOrEqual(before);
      // The real tree's own outline is read with the switch on, as the page reads it.
      for (let i = 0; i < real.hangCount; i += 1) {
        const p = hangPoint(real, i);
        // The zone's own share at the height of the point, from the settings the grower reads: `outside` below the
        // upper crown, ramping to the upper crown's share in it, where the crown is open and a visitor sees in.
        const upper = lookSettings.fraser.limbForks.upper;
        const along = (p.y - real.lowest) / (real.highest - real.lowest);
        const high = Math.min(1, Math.max(0, (along - upper.from) / Math.max(upper.full - upper.from, 1e-6)));
        const share = exact.hypot(p.x, p.z) / reachAt(real, p.y);
        expect(share).toBeGreaterThanOrEqual(outside + (upper.hangFrom - outside) * high - 1e-6);
        // Held here as numbers of the test's own: none inside 0.3 of the reach anywhere, and none inside 0.5 below
        // the height at which the upper crown begins (0.45 of the crown).
        expect(share).toBeGreaterThanOrEqual(0.3 - 1e-6);
        if (along < 0.45) expect(share).toBeGreaterThanOrEqual(0.5 - 1e-6);
      }
      setLook('fraser', false);
    }
  });
});
