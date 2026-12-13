import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_TRIALS, setLook } from '../src/core/lookSettings';
import { topperSeat } from '../src/world/tree/build';
import { growTree, TWIG_FLOATS, type GrownTree } from '../src/world/tree/grow';

/** The highest end of a shoot that leaves the trunk's line at or over the top whorl, and how far out it ends. */
function topShoot(tree: GrownTree): { height: number; out: number } {
  let best = { height: -Infinity, out: 0 };
  for (let i = 0; i < tree.twigCount; i += 1) {
    const o = i * TWIG_FLOATS;
    const length = tree.twigs[o + 6]!;
    if (Math.hypot(tree.twigs[o]!, tree.twigs[o + 2]!) < 1e-3) continue;
    const end = [tree.twigs[o]! + tree.twigs[o + 3]! * length, tree.twigs[o + 1]! + tree.twigs[o + 4]! * length, tree.twigs[o + 2]! + tree.twigs[o + 5]! * length];
    const out = Math.hypot(end[0]!, end[2]!);
    if (out > 0.15 && end[1]! > best.height) best = { height: end[1]!, out };
  }
  return best;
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

  it('lifts the top whorl further out and up, with the height, the whorl, the seat and the floors as they were', () => {
    setLook('fraser', true);
    setLook('lights', true);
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
      const [was, now] = [topShoot(plain), topShoot(tree)];
      expect(now.height).toBeGreaterThan(was.height + 0.03);
      expect(now.out).toBeGreaterThan(was.out);
      // No shoot of the whorl ends more than a hand's width over the seat.
      expect(now.height).toBeLessThan(topperSeat(tree)! + 0.02);
    }
  });
});
