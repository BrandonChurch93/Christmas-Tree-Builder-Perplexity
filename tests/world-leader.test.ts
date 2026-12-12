// The leader of the real Fraser fir: it carries its own twigs to the tip (the drawing thins their needles, so the
// pale stem shows between them), small twigs stand just under its bud, and no hang point is offered on it.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { TWIG_FLOATS, growTree, hangPoint } from '../src/world/tree/grow';

const FEET = 0.3048;

describe('the leader of the real Fraser fir', () => {
  beforeAll(() => setLook('fraser', true));
  afterAll(() => setLook('fraser', false));

  for (const feet of [6, 7.5]) {
    it(`carries sparse twigs and the small twigs under its bud at ${feet} ft`, () => {
      const tree = growTree('fraser', feet, config.seed);
      const forks = lookSettings.fraser.limbForks;
      const height = feet * FEET;
      const budFoot = height - forks.bud[0];
      let upright = 0;
      let underBud = 0;
      let top = 0;
      for (let i = 0; i < tree.twigs.length / TWIG_FLOATS; i += 1) {
        const o = i * TWIG_FLOATS;
        const onAxis = tree.twigs[o]! * tree.twigs[o]! + tree.twigs[o + 2]! * tree.twigs[o + 2]! < 1e-10;
        if (!onAxis) continue;
        const dirY = tree.twigs[o + 4]!;
        const length = tree.twigs[o + 6]!;
        if (dirY > 0.99) {
          upright += 1;
          top = Math.max(top, tree.twigs[o + 1]! + length * dirY);
        } else {
          underBud += 1;
          // A small twig begins under the bud's foot and is as short as the settings say.
          expect(tree.twigs[o + 1]!).toBeLessThan(budFoot);
          expect(tree.twigs[o + 1]!).toBeGreaterThan(budFoot - 0.1);
          expect(length).toBeCloseTo(forks.underBud[1], 6);
        }
      }
      expect(upright).toBeGreaterThanOrEqual(2);
      expect(underBud).toBe(forks.underBud[0]);
      // The leader's twigs end at the tip and no further: the tree's height does not move.
      expect(top).toBeLessThanOrEqual(height + 1e-6);
      // The drawing keeps under all of the leader's needles, and more than none.
      expect(forks.thinTop.leaderKeeps).toBeGreaterThan(0);
      expect(forks.thinTop.leaderKeeps).toBeLessThan(1);
      // No hang point on the leader.
      for (let at = 0; at < tree.hangCount; at += 1) {
        const p = hangPoint(tree, at);
        expect(Math.hypot(p.x, p.z)).toBeGreaterThan(0.02);
      }
    });
  }
});
