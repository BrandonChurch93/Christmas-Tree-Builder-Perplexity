// THE ROUNDER RING (decision (937), point 3, of Dec 16): behind the look word roundring, off. With the word the ring
// on the cap of the nearest make alone is built of 40 steps by 8 sides; without it every shape is the head's.
import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { lookAsked } from '../src/core/lookSettings';
import { ballShape, hookFoot } from '../src/world/ornaments/ballShape';
import { ornamentSettings, ringRound, ringRoundFromAddress, ringRoundOn, setRingRoundLook } from '../src/world/ornaments/ornamentSettings';

const sum = (v: Float32Array | Uint32Array): string => createHash('sha256').update(Buffer.from(v.buffer, v.byteOffset, v.byteLength)).digest('hex').slice(0, 16);
const shapes = (): string[][] => ([0, 1, 2] as const).map((l) => { const s = ballShape(l); return [sum(s.cap), sum(s.capPlain), sum(s.normal), sum(s.ball)]; });
const triangles = (): number[] => ([0, 1, 2] as const).map((l) => ballShape(l).triangles);

/** The head's shapes, as tests/world-cap-cures.test.ts keeps them for the standing cap, and its triangles. */
const HEAD = {
  shapes: [
    ['21ecea0621c5a55a', 'f39599b5362ed75d', '88b11c00efcb6a93', '08b6993ac4b97fdd'],
    ['03b5cd0a14295572', 'cc1d5b62124b58f6', '1f2e0356a82ebf94', '6779fab2581eb030'],
    ['4385e596ee0d6d79', '9d39abb6cd7141c8', '0d48d4fcf685451e', '530b70589009ae21']
  ]
};

/** The nearest make's four sums as they stand with the ring on (drawing 2, decision (957), point 5); the old four are HEAD.shapes[0]. */
const NOW_NEAREST = ['804463d87af365b9', 'd239f319126134d1', 'ae5338324994fb47', '5969d5405c5a5350'];
const HEAD_TRIANGLES = ((): number[] => { setRingRoundLook(false); const t = triangles(); setRingRoundLook(null); return t; })();

afterEach(() => setRingRoundLook(null));

describe('the rounder ring is on without being named, and -roundring takes it off', () => {
  it('is on with no word and under the word all with the thicker wire, off by -roundring, the old wire by roundring:1, and a hand sets it and hands it back', () => {
    expect(ringRoundOn()).toBe(true);
    expect(['', '?look=all', '?look=all,nearneedle,quietbud,twigbrown', '?look=roundrings', '?look=roundring', '?look=roundring:2', '?look=roundring:3'].map(ringRoundFromAddress)).toEqual([2, 2, 2, 2, 2, 2, 2]);
    expect(['?look=-roundring', '?look=all,-roundring', '?look=all, -roundring ,twigbrown', '?look=-roundring,roundring:1'].map(ringRoundFromAddress)).toEqual([0, 0, 0, 0]);
    expect(['?look=roundring:1', '?look=all, roundring:1 ,twigbrown'].map(ringRoundFromAddress)).toEqual([1, 1]);
    setRingRoundLook(false);
    expect(ringRoundOn()).toBe(false);
    setRingRoundLook(null);
    expect(ringRoundOn()).toBe(true);
    // The look's own list does not know the word: it switches no part of the look on or off.
    expect(lookAsked(['all', '-roundring'])).toEqual(lookAsked(['all']));
    expect(lookAsked(['all', 'roundring:1'])).toEqual(lookAsked(['all']));
  });

  it('leaves every shape the head\'s of before it under the off word', () => {
    setRingRoundLook(false);
    expect(shapes()).toEqual(HEAD.shapes);
    expect(triangles()).toEqual(HEAD_TRIANGLES);
  });

  it('without a word builds the nearest make anew and no far make: the kept sums, old and new', () => {
    const now = shapes();
    expect(now.slice(1)).toEqual(HEAD.shapes.slice(1));
    expect(now[0]).toEqual(NOW_NEAREST);
    expect(triangles()).toEqual([HEAD_TRIANGLES[0]! + 440, HEAD_TRIANGLES[1]!, HEAD_TRIANGLES[2]!]);
  });

  it('with the word builds the nearest make\'s ring of 40 steps by 8 sides, 440 triangles more, and touches no far make and no glass', () => {
    setRingRoundLook(false);
    const before = triangles();
    const [steps, sides] = ornamentSettings.levels.shapes[0].loop;
    expect([steps, sides]).toEqual([20, 5]);
    expect([...ringRound.loop]).toEqual([40, 8]);
    setRingRoundLook(true);
    const after = triangles();
    // Each of the two caps a ball may wear carries a ring; the mesh holds the ring once, the plain cup's at the same corners.
    expect(after[0]! - before[0]!).toBe(2 * 40 * 8 - 2 * steps * sides);
    expect([after[1], after[2]]).toEqual([before[1], before[2]]);
    const on = shapes();
    expect(on[1]).toEqual(HEAD.shapes[1]);
    expect(on[2]).toEqual(HEAD.shapes[2]);
    expect(on[0]![0]).not.toBe(HEAD.shapes[0]![0]);
    // The glass's corners come first and are not moved: the ball's own numbers begin as the head's do.
    const [off0, on0] = [(() => { setRingRoundLook(false); return ballShape(0); })(), (() => { setRingRoundLook(true); return ballShape(0); })()];
    const glass = off0.mat.findIndex((m) => m !== off0.mat[0]);
    expect(glass).toBeGreaterThan(0);
    expect(sum(on0.ball.slice(0, glass * 3))).toBe(sum(off0.ball.slice(0, glass * 3)));
  });

  it('its second drawing thickens the crown\'s wire outward on the nearest make alone: the triangles and the ring\'s inner edge are the first drawing\'s, the hook\'s seat is not moved', () => {
    const seat = hookFoot(1, false);
    setRingRoundLook(1);
    const [one, plainOne, count] = [ballShape(0).cap, ballShape(0).capPlain, triangles()];
    setRingRoundLook(2);
    const [two, plainTwo] = [ballShape(0).cap, ballShape(0).capPlain];
    expect(triangles()).toEqual(count);
    expect(shapes()[1]).toEqual(HEAD.shapes[1]);
    expect(shapes()[2]).toEqual(HEAD.shapes[2]);
    // The plain cup's ring is not touched; the crown's is another.
    expect(sum(plainTwo)).toBe(sum(plainOne));
    expect(sum(two)).not.toBe(sum(one));
    // The cap's top is the ring's: it and the ring's outer edge stand out by the growth, twice the wire's, and no more.
    const grows = 2 * (ringRound.wire - ornamentSettings.loop.wire);
    const most = (v: Float32Array, k: number): number => { let m = 0; for (let i = k; i < v.length; i += 3) m = Math.max(m, Math.abs(v[i]!)); return m; };
    expect(most(two, 1) - most(one, 1)).toBeCloseTo(grows, 6);
    const ring = (v: Float32Array): number => { let m = 0; for (let i = 0; i < v.length; i += 3) if (v[i + 1]! > ornamentSettings.cap.tall + 0.3) m = Math.max(m, Math.abs(v[i]!)); return m; };
    expect(ring(two) - ring(one)).toBeCloseTo(grows, 6);
    expect(grows).toBeCloseTo(0.014, 9);
    // The hook's seat is the settings' and does not read the word.
    expect(hookFoot(1, false)).toBe(seat);
    expect(ringRound.wire).toBeGreaterThan(ornamentSettings.loop.wire);
    expect(ringRound.wire).toBeLessThan(ornamentSettings.cap.cup.loop.wire);
  });
});
