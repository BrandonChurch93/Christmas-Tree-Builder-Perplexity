import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { drawnTwigs } from '../src/world/tree/fraser';
import { growTree, treeBytes, HANG_FLOATS, LIMB_FLOATS, TWIG_FLOATS, type GrownTree } from '../src/world/tree/grow';

const SPECIES = ['fraser', 'noble', 'spruce', 'aluminum'] as const;
const HEIGHTS = [6, 7.5] as const;

function digestOfAll(): string {
  const hash = createHash('sha256');
  for (const species of SPECIES) for (const feet of HEIGHTS) hash.update(treeBytes(growTree(species, feet, config.seed)));
  return hash.digest('hex').slice(0, 16);
}

/** The distance from a point to the segment from a to b. */
function toSegment(p: number[], a: number[], b: number[]): number {
  const ab = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
  const ap = [p[0]! - a[0]!, p[1]! - a[1]!, p[2]! - a[2]!];
  const l2 = ab[0]! * ab[0]! + ab[1]! * ab[1]! + ab[2]! * ab[2]!;
  const t = l2 === 0 ? 0 : Math.min(1, Math.max(0, (ap[0]! * ab[0]! + ap[1]! * ab[1]! + ap[2]! * ab[2]!) / l2));
  return Math.hypot(ap[0]! - ab[0]! * t, ap[1]! - ab[1]! * t, ap[2]! - ab[2]! * t);
}

/**
 * The farthest any hang point is from the nearest drawn twig and from the nearest limb, in metres, and the most any
 * hang point stands farther from wood than the twig it hangs under is long.
 */
function hangGaps(tree: GrownTree): { twig: number; limb: number; past: number } {
  const twigs = drawnTwigs(tree);
  let worstTwig = 0;
  let worstLimb = 0;
  let worstPast = -Infinity;
  for (let h = 0; h < tree.hangCount; h += 1) {
    const p = Array.from(tree.hangs.subarray(h * HANG_FLOATS, h * HANG_FLOATS + 3));
    let nearTwig = Infinity;
    let under = 0;
    for (let i = 0; i < twigs.length; i += TWIG_FLOATS) {
      const a = [twigs[i]!, twigs[i + 1]!, twigs[i + 2]!];
      if (Math.abs(a[1]! - p[1]!) > 0.3) continue;
      const l = twigs[i + 6]!;
      const d = toSegment(p, a, [a[0]! + twigs[i + 3]! * l, a[1]! + twigs[i + 4]! * l, a[2]! + twigs[i + 5]! * l]);
      if (d < nearTwig) {
        nearTwig = d;
        under = l;
      }
    }
    let nearLimb = Infinity;
    for (let i = 0; i < tree.limbCount * LIMB_FLOATS; i += LIMB_FLOATS) {
      const d = toSegment(p, Array.from(tree.limbs.subarray(i, i + 3)), Array.from(tree.limbs.subarray(i + 3, i + 6)));
      if (d < nearLimb) nearLimb = d;
    }
    worstTwig = Math.max(worstTwig, nearTwig);
    worstLimb = Math.max(worstLimb, nearLimb);
    worstPast = Math.max(worstPast, nearLimb - under);
  }
  return { twig: worstTwig, limb: worstLimb, past: worstPast };
}

describe('the growth of the trees behind the look switch', () => {
  afterEach(() => setLook('fraser', false));

  it('grows all eight trees number for number as before while the switch is off', () => {
    expect(lookSettings.fraser.real).toBe(false);
    expect(digestOfAll()).toBe('7bbe2d5a8983e7db');
  });

  it('leaves the other three species alone when the switch is on', () => {
    const before = SPECIES.slice(1).map((s) => HEIGHTS.map((h) => createHash('sha256').update(treeBytes(growTree(s, h, config.seed))).digest('hex')));
    setLook('fraser', true);
    const after = SPECIES.slice(1).map((s) => HEIGHTS.map((h) => createHash('sha256').update(treeBytes(growTree(s, h, config.seed))).digest('hex')));
    expect(after).toEqual(before);
  });

  it('grows the same real Fraser fir every time, with every hang point on a drawn twig and by a limb', () => {
    setLook('fraser', true);
    for (const feet of HEIGHTS) {
      const tree = growTree('fraser', feet, config.seed);
      expect(Array.from(treeBytes(growTree('fraser', feet, config.seed)))).toEqual(Array.from(treeBytes(tree)));
      const today = (setLook('fraser', false), growTree('fraser', feet, config.seed));
      setLook('fraser', true);
      // The outline other code reads stays where it is today.
      expect(tree.height).toBe(today.height);
      expect(tree.reach).toBe(today.reach);
      expect(tree.lowest).toBe(today.lowest);
      // No fewer places to hang things than today.
      expect(tree.hangCount).toBeGreaterThanOrEqual(today.hangCount);
      // A hang point is where the hook closes under its branch or under a twig, out to the twig's outer end: within
      // two and a half centimetres of a drawn twig, and no farther from wood than the twig it hangs under is long
      // and the drop of the hook (12 mm).
      const gaps = hangGaps(tree);
      expect(gaps.past).toBeLessThan(0.012);
      expect(gaps.twig).toBeLessThan(0.025);
    }
  });
});
