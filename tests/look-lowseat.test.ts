import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { layTop, LOOK_WITH_ALL, LOOK_TRIALS, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { BULB_FLOATS, WIRE_FLOATS, windStrand } from '../src/world/lights/strand';
import { topperSeat } from '../src/world/tree/build';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

const SEED = config.seed;
const LAY = lookSettings.lights.lay;
const WORDS = ['fraser', 'lights', 'room', 'whorl', 'lowseat'] as const;

afterEach(() => {
  for (const word of WORDS) setLook(word, false);
});

describe('the lower seat: the winding ends lower on the leader and a topper sits nearer the top whorl', () => {
  it('is a kept trial: off by itself, and switched on by its own name and by the word all', () => {
    expect(LOOK_TRIALS).toContain('lowseat');
    expect(LOOK_WITH_ALL).toContain('lowseat');
    expect(lookOn('lowseat')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('lowseat')).toBe(true);
    for (const word of LOOK_WITH_ALL) setLook(word, false);
    expect(lookOn('lowseat')).toBe(false);
    expect(layTop()).toBe(LAY.top);
  });

  it('with the word off hands the seats that are pinned, and with it on the lower ones by the same rule', () => {
    setLook('fraser', true);
    const pinned = [1.7402, 2.1653];
    [6, 7.5].forEach((ft, i) => {
      const tree = growTree('fraser', ft, SEED);
      expect(topperSeat(tree)!).toBeCloseTo(pinned[i]!, 3);
      setLook('lowseat', true);
      const seat = topperSeat(tree)!;
      expect(layTop()).toBe(LAY.topLow);
      expect(seat).toBeCloseTo(tree.highest + (tree.height - tree.highest) * LAY.topLow + LAY.seat, 9);
      // About 0.095 of its own height over the top whorl, as the star's foot stands in the approved picture.
      const over = (seat - tree.highest) / seat;
      expect(over).toBeGreaterThan(0.09);
      expect(over).toBeLessThan(0.1);
      setLook('lowseat', false);
    });
  });

  it('moves nothing of the growth', () => {
    setLook('fraser', true);
    setLook('whorl', true);
    for (const ft of [6, 7.5]) {
      const off = growTree('fraser', ft, SEED);
      setLook('lowseat', true);
      const on = growTree('fraser', ft, SEED);
      setLook('lowseat', false);
      expect([on.height, on.highest, on.lowest, on.reach, on.hangCount, on.twigCount, on.limbCount]).toEqual([off.height, off.highest, off.lowest, off.reach, off.hangCount, off.twigCount, off.limbCount]);
      expect(Array.from(on.twigs)).toEqual(Array.from(off.twigs));
    }
  });

  it('lays every bulb and the whole wire under the lower seat, and leaves no shoot off the trunk over it', () => {
    setLook('fraser', true);
    setLook('lights', true);
    setLook('whorl', true);
    setLook('lowseat', true);
    const bulbLength = lookSettings.lights.micro.glass.length + lookSettings.lights.micro.socket.length;
    for (const ft of [6, 7.5]) {
      const tree = growTree('fraser', ft, SEED);
      const seat = topperSeat(tree)!;
      for (const count of [50, 400, 750]) {
        const strand = windStrand(tree, count, SEED);
        expect(strand.standIn).toBe(false);
        expect(strand.count).toBe(count);
        for (let b = 0; b < strand.count; b += 1) expect(strand.bulbs[b * BULB_FLOATS + 1]! + bulbLength).toBeLessThan(seat);
        for (let i = 0; i < strand.wirePoints; i += 1) expect(strand.wire[i * WIRE_FLOATS + 1]!).toBeLessThan(seat);
      }
      for (let i = 0; i < tree.twigCount; i += 1) {
        const o = i * TWIG_FLOATS;
        const onLine = tree.twigs[o]! * tree.twigs[o]! + tree.twigs[o + 2]! * tree.twigs[o + 2]! < 1e-6;
        const top = Math.max(tree.twigs[o + 1]!, tree.twigs[o + 1]! + tree.twigs[o + 4]! * tree.twigs[o + 6]!);
        if (!onLine) expect(top).toBeLessThan(seat);
      }
    }
  });

  it('walks a tree again when the word changes under it, and gives the first strand back when it changes back', () => {
    setLook('fraser', true);
    setLook('lights', true);
    const tree = growTree('fraser', 6, SEED);
    const first = windStrand(tree, 200, SEED);
    setLook('lowseat', true);
    const low = windStrand(tree, 200, SEED);
    setLook('lowseat', false);
    const again = windStrand(tree, 200, SEED);
    const top = (s: typeof first): number => {
      let y = -Infinity;
      for (let i = 0; i < s.wirePoints; i += 1) y = Math.max(y, s.wire[i * WIRE_FLOATS + 1]!);
      return y;
    };
    expect(top(low)).toBeLessThan(top(first) - 0.05);
    expect(Array.from(again.bulbs)).toEqual(Array.from(first.bulbs));
  });
});
