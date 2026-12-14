import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, laySeen, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { growTree } from '../src/world/tree/grow';
import { seenFromOutside } from '../src/world/lights/lay';
import { bulbAt, windStrand } from '../src/world/lights/strand';

// The three kept words (decision (95)) are on from the start: each test here begins with them off, so that what it
// says of a word off and of a word on is read from the lay's own numbers.
beforeEach(() => {
  for (const word of LOOK_KEPT) setLook(word, false);
});

afterEach(() => {
  for (const word of ['fraser', 'lights', 'seen'] as const) setLook(word, false);
});

/** The strand of 400 on the tall fir: the sum of every bulb's numbers and of the wire's. */
const strung = (): { bulbs: number; wire: number; count: number; strand: ReturnType<typeof windStrand>; tree: ReturnType<typeof growTree> } => {
  const tree = growTree('fraser', 7.5, config.seed);
  const strand = windStrand(tree, 400, config.seed);
  let bulbs = 0;
  for (const v of strand.bulbs) bulbs += v;
  let wire = 0;
  for (const v of strand.wire) wire += v;
  return { bulbs, wire, count: strand.count, strand, tree };
};

/** How many of a strand's bulbs have a clear level line out of the tree, straight out or to a side by 0.5 or 1 radian. */
const clear = (s: ReturnType<typeof strung>): number => {
  // Read with the trial's own lines whatever word is on, so that both strands are asked the same.
  const was = lookOn('seen');
  setLook('seen', true);
  let n = 0;
  for (let i = 0; i < s.count; i += 1) {
    const b = bulbAt(s.strand, i);
    if (seenFromOutside(s.tree, b.x, b.y, b.z) > 0) n += 1;
  }
  setLook('seen', was);
  return n;
};

describe("H8's first variant, the seat, stands behind the word seen", () => {
  it('with the word off no bulb moves: the strand of 400 on the tall fir is the one it was, bulbs and wire', () => {
    setLook('fraser', true);
    setLook('lights', true);
    expect(laySeen()).toBe(lookSettings.lights.lay.seen);
    const s = strung();
    // Read on the head before the word was made (0764ab0), by the same sums.
    expect(s.count).toBe(400);
    expect(s.bulbs).toBeCloseTo(621.890868798, 6);
    expect(s.wire).toBeCloseTo(3988.307466724, 6);
  });

  it('with the word on the wire and the count stay, bulbs are turned on their wire, and more of them have a clear line out', () => {
    setLook('fraser', true);
    setLook('lights', true);
    const off = strung();
    const offClear = clear(off);
    setLook('seen', true);
    expect(laySeen().turned).toBe(true);
    const on = strung();
    expect(on.count).toBe(off.count);
    expect(on.wire).toBe(off.wire);
    let moved = 0;
    let most = 0;
    for (let i = 0; i < on.count; i += 1) {
      const a = bulbAt(off.strand, i);
      const b = bulbAt(on.strand, i);
      const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      if (d > 1e-6) moved += 1;
      most = Math.max(most, d);
    }
    expect(moved).toBeGreaterThan(40);
    // A bulb stands off its wire by a needle's length at most either way, so no bulb goes farther than twice that and its leash.
    expect(most).toBeLessThan(0.06);
    expect(clear(on)).toBeGreaterThan(offClear);
  });
});
