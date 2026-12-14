import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { setLook } from '../src/core/lookSettings';
import { growTree } from '../src/world/tree/grow';

afterEach(() => {
  for (const word of ['fraser', 'boughs'] as const) setLook(word, false);
});

/** The count of a fir's hang points and the sum of all their numbers. */
const hangs = (feet: number): [number, number] => {
  const tree = growTree('fraser', feet, config.seed);
  let sum = 0;
  for (const v of tree.hangs) sum += v;
  return [tree.hangCount, sum];
};

describe("the mend of a limb tilted down stands behind the boughs' word", () => {
  it('with every trial word off the fir is the one the balls, the strand and the film were fitted to: its hang points by count and by sum', () => {
    // Main's fir (the look at e4aeb42), read on main itself. A limb tilted down falls as it did there, held at the
    // crown's lower edge; the mend that lets it fall in one straight line moved two hooks' wires and is the boughs'.
    setLook('fraser', true);
    const six = hangs(6);
    const tall = hangs(7.5);
    expect(six[0]).toBe(480);
    expect(six[1]).toBeCloseTo(371.240456324, 6);
    expect(tall[0]).toBe(869);
    expect(tall[1]).toBeCloseTo(865.252952305, 6);
  });

  it("with the boughs' word the fir is the boughs' own, the mend in it", () => {
    setLook('fraser', true);
    setLook('boughs', true);
    const six = hangs(6);
    const tall = hangs(7.5);
    expect(six[0]).toBe(474);
    expect(six[1]).toBeCloseTo(358.55402237, 6);
    expect(tall[0]).toBe(866);
    expect(tall[1]).toBeCloseTo(837.173223996, 6);
  });
});
