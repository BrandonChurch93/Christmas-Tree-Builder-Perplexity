// A measure, not a gate: how near a ball hung at the innermost hang points of the Fraser fir comes to the trunk and
// to the wood of the limbs, at 6 ft and at 7.5 ft. The innermost points are those inside half the crown's reach at
// their height, which only the open upper crown offers. The ball is the largest the kit hangs. The line @inner
// gives their count, the smallest gap from a ball's face to the trunk's bark, and the smallest gap from a ball's
// face to the wood of any limb (the shoot it hangs from among them), and the same two over all the hang points.
// A gap under 0 is a ball cut by wood, if the page hung its largest ball there.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { setLook } from '../src/core/lookSettings';
import { LIMB_FLOATS, growTree, hangPoint, reachAt } from '../src/world/tree/grow';
import { ornamentCentre, ornamentWidth } from '../src/world/ornaments/standin';

/** The gap from point c to the tapered limb i of the tree, to its bark. */
function gapToLimb(limbs: Float32Array, i: number, c: readonly number[]): number {
  const o = i * LIMB_FLOATS;
  const a = [limbs[o]!, limbs[o + 1]!, limbs[o + 2]!];
  const d = [limbs[o + 3]! - a[0]!, limbs[o + 4]! - a[1]!, limbs[o + 5]! - a[2]!];
  const len2 = d[0]! * d[0]! + d[1]! * d[1]! + d[2]! * d[2]!;
  const t = len2 > 0 ? Math.min(1, Math.max(0, ((c[0]! - a[0]!) * d[0]! + (c[1]! - a[1]!) * d[1]! + (c[2]! - a[2]!) * d[2]!) / len2)) : 0;
  const q = [a[0]! + d[0]! * t - c[0]!, a[1]! + d[1]! * t - c[1]!, a[2]! + d[2]! * t - c[2]!];
  const radius = limbs[o + 6]! + (limbs[o + 7]! - limbs[o + 6]!) * t;
  return Math.sqrt(q[0]! * q[0]! + q[1]! * q[1]! + q[2]! * q[2]!) - radius;
}

describe('a ball hung at the innermost hang points of the real Fraser fir', () => {
  beforeAll(() => setLook('fraser', true));
  afterAll(() => setLook('fraser', false));

  for (const feet of [6, 7.5]) {
    it(`is measured against the trunk and the limbs at ${feet} ft`, () => {
      const tree = growTree('fraser', feet, config.seed);
      const r = ornamentWidth('Large') / 2;
      let inner = 0;
      let innermost = Infinity;
      let toTrunk = Infinity;
      let toLimb = Infinity;
      let allTrunk = Infinity;
      let allLimb = Infinity;
      for (let at = 0; at < tree.hangCount; at += 1) {
        const p = hangPoint(tree, at);
        const share = Math.sqrt(p.x * p.x + p.z * p.z) / reachAt(tree, p.y);
        const within = share < 0.5;
        if (within) inner += 1;
        if (within) innermost = Math.min(innermost, share);
        const c = ornamentCentre(tree, { at, family: 'ball', size: 'Large' });
        for (let i = 0; i < tree.limbCount; i += 1) {
          const o = i * LIMB_FLOATS;
          const gap = gapToLimb(tree.limbs, i, c) - r;
          // The trunk's pieces stand on the tree's axis.
          const onAxis = Math.abs(tree.limbs[o]!) + Math.abs(tree.limbs[o + 2]!) + Math.abs(tree.limbs[o + 3]!) + Math.abs(tree.limbs[o + 5]!) < 1e-6;
          if (onAxis) allTrunk = Math.min(allTrunk, gap);
          else allLimb = Math.min(allLimb, gap);
          if (within && onAxis) toTrunk = Math.min(toTrunk, gap);
          if (within && !onAxis) toLimb = Math.min(toLimb, gap);
        }
      }
      console.log('@inner', feet, 'hang points inside half the reach', inner, 'of', tree.hangCount, 'innermost share', innermost.toFixed(3), 'large ball radius', r, 'smallest gap to the trunk', toTrunk.toFixed(3), 'm, smallest gap to the wood of a limb', toLimb.toFixed(3), 'm; over all hang points to the trunk', allTrunk.toFixed(3), 'm, to the wood of a limb', allLimb.toFixed(3), 'm');
      expect(inner).toBeLessThanOrEqual(tree.hangCount);
    });
  }
});
