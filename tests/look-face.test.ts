import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, laySeen, layStops, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { growTree } from '../src/world/tree/grow';
import { seenFromOutside, tipsAt } from '../src/world/lights/lay';
import { bulbAt, windStrand } from '../src/world/lights/strand';

// The three kept words (decision (95)) are on from the start: each test here begins with them off, so that what it
// says of a word off and of a word on is read from the lay's own numbers.
beforeEach(() => {
  for (const word of LOOK_KEPT) setLook(word, false);
});

afterEach(() => {
  for (const word of ['fraser', 'lights', 'seen', 'face'] as const) setLook(word, false);
});

/** The strand of 400 on the tall fir: the sum of every bulb's numbers and of the wire's, and what of it lies where. */
const strung = (): { bulbs: number; wire: number; count: number; clear: number; deep: number } => {
  const tree = growTree('fraser', 7.5, config.seed);
  const strand = windStrand(tree, 400, config.seed);
  let bulbs = 0;
  for (const v of strand.bulbs) bulbs += v;
  let wire = 0;
  for (const v of strand.wire) wire += v;
  // Read with the seat's own lines whatever word is on, so that every strand is asked the same.
  const seen = lookOn('seen');
  const face = lookOn('face');
  setLook('face', false);
  setLook('seen', true);
  let clear = 0;
  let deep = 0;
  for (let i = 0; i < strand.count; i += 1) {
    const b = bulbAt(strand, i);
    if (seenFromOutside(tree, b.x, b.y, b.z) > 0) clear += 1;
    if (tipsAt(tree, b.x, b.y, b.z) - Math.hypot(b.x, b.z) > 0.06) deep += 1;
  }
  setLook('seen', seen);
  setLook('face', face);
  return { bulbs, wire, count: strand.count, clear, deep };
};

describe("H8's second variant, the face, stands behind the word face", () => {
  it('with the word off no bulb and no wire moves: the strand of 400 on the tall fir is the one it was', () => {
    setLook('fraser', true);
    setLook('lights', true);
    expect(layStops()).toBe(lookSettings.lights.walk);
    expect(laySeen()).toBe(lookSettings.lights.lay.seen);
    const s = strung();
    // Read on the head before the seat's word was made (0764ab0), by the same sums.
    expect(s.count).toBe(400);
    expect(s.bulbs).toBeCloseTo(621.890868798, 6);
    expect(s.wire).toBeCloseTo(3988.307466724, 6);
  });

  it('stands on the seat: with the word on the seat\'s turning holds whether or not its own word is on', () => {
    setLook('face', true);
    expect(laySeen().turned).toBe(true);
    expect(laySeen().sides).toEqual(lookSettings.lights.seenTrial.sides);
    expect(laySeen().hidden).toBe(lookSettings.lights.faceTrial.seen.hidden);
    expect(layStops()).toBe(lookSettings.lights.faceTrial.walk);
  });

  it('with the word on the count stays, fewer bulbs lie deep inside the tips and more have a clear line out than on the seat', () => {
    setLook('fraser', true);
    setLook('lights', true);
    setLook('seen', true);
    const seat = strung();
    setLook('face', true);
    const face = strung();
    expect(face.count).toBe(seat.count);
    expect(face.wire).not.toBe(seat.wire);
    expect(face.deep).toBeLessThan(seat.deep * 0.75);
    expect(face.clear).toBeGreaterThan(seat.clear + 10);
  });
});
