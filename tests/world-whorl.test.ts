import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_TRIALS, lookSettings, setLook } from '../src/core/lookSettings';
import { topperSeat } from '../src/world/tree/build';
import { growTree, TWIG_FLOATS, type GrownTree } from '../src/world/tree/grow';

const DEG = 180 / Math.PI;

/** Every shoot of a limb that leaves the trunk's line above a share of the tree's height: where it leaves, how steeply it rises, how long it is and where it ends. */
function topShoots(tree: GrownTree, from: number): { foot: number; lift: number; long: number; end: number; out: number }[] {
  const found: { foot: number; lift: number; long: number; end: number; out: number }[] = [];
  // A limb that leaves the trunk lower down and stands up beside it is not a shoot of the top.
  const older = new Set<number>();
  for (let i = 0; i < tree.twigCount; i += 1) if (tree.twigs[i * TWIG_FLOATS + 1]! < from * tree.height) older.add(tree.twigLimb[i]!);
  for (let i = 0; i < tree.twigCount; i += 1) {
    const o = i * TWIG_FLOATS;
    const near = Math.hypot(tree.twigs[o]!, tree.twigs[o + 2]!);
    // A shoot of the top leaves the trunk at its skin; the leader's own twigs begin on its line.
    if (near < 1e-3 || near > 0.03 || older.has(tree.twigLimb[i]!)) continue;
    const length = tree.twigs[o + 6]!;
    const level = Math.hypot(tree.twigs[o + 3]!, tree.twigs[o + 5]!);
    const end = [tree.twigs[o]! + tree.twigs[o + 3]! * length, tree.twigs[o + 1]! + tree.twigs[o + 4]! * length, tree.twigs[o + 2]! + tree.twigs[o + 5]! * length];
    found.push({ foot: tree.twigs[o + 1]!, lift: Math.atan2(tree.twigs[o + 4]!, level) * DEG, long: length, end: end[1]!, out: Math.hypot(end[0]!, end[2]!) });
  }
  return found;
}

describe('the look word whorl, a trial of the top whorl', () => {
  afterEach(() => {
    for (const word of ['fraser', 'lights', 'whorl'] as const) setLook(word, false);
  });

  it('is a trial: the word all does not switch it on', () => {
    expect(LOOK_TRIALS).toContain('whorl');
  });

  it('moves nothing of a tree that is not the real fir', () => {
    const before = growTree('fraser', 7.5, config.seed);
    setLook('whorl', true);
    const after = growTree('fraser', 7.5, config.seed);
    expect(after.twigCount).toBe(before.twigCount);
    expect(after.hangCount).toBe(before.hangCount);
    expect(Array.from(after.twigs.subarray(0, after.twigCount * TWIG_FLOATS))).toEqual(Array.from(before.twigs.subarray(0, before.twigCount * TWIG_FLOATS)));
  });

  it('sets the shoots of the top in order, with the height, the whorl, the seat and the floors as they were', () => {
    setLook('fraser', true);
    setLook('lights', true);
    const order = lookSettings.fraser.limbForks.topOrder;
    for (const [ft, floor] of [[6, 266], [7.5, 405]] as const) {
      const plain = growTree('fraser', ft, config.seed);
      setLook('whorl', true);
      const tree = growTree('fraser', ft, config.seed);
      setLook('whorl', false);
      expect(tree.height).toBe(plain.height);
      expect(tree.highest).toBe(plain.highest);
      expect(tree.reach).toBe(plain.reach);
      expect(topperSeat(tree)).toBe(topperSeat(plain));
      expect(tree.hangCount).toBeGreaterThanOrEqual(floor);
      // Without the word some shoot of the top stands near upright beside the leader or near level.
      const was = topShoots(plain, order.from).map((s) => s.lift);
      expect(Math.max(...was) - Math.min(...was)).toBeGreaterThan(35);
      const shoots = topShoots(tree, order.from);
      expect(shoots.length).toBeGreaterThanOrEqual(10);
      for (const shoot of shoots) {
        // None stands upright and none lies level: each rises inside the two bands, with what its turned up tip adds.
        expect(shoot.lift).toBeGreaterThan(order.under[0]! - 1);
        expect(shoot.lift).toBeLessThan(order.whorl[1]! + 6);
        // None is longer than the measure, and none ends over the seat: no shoot is added over the top whorl.
        expect(shoot.long).toBeLessThan(order.long[1]! * tree.height * 1.06);
        expect(shoot.end).toBeLessThan(topperSeat(tree)! - 0.08);
      }
      // The whorl's own shoots are all of one length, as on T1.
      const whorl = shoots.filter((s) => Math.abs(s.foot - tree.highest) < 1e-6);
      expect(whorl.length).toBe(5);
      for (const shoot of whorl) expect(shoot.lift).toBeGreaterThan(order.whorl[0]!);
    }
  });
});
