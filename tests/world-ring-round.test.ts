// THE ROUNDER RING (decision (937), point 3, of Dec 16): behind the look word roundring, off. With the word the ring
// on the cap of the nearest make alone is built of 40 steps by 8 sides; without it every shape is the head's.
import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { lookAsked } from '../src/core/lookSettings';
import { ballShape } from '../src/world/ornaments/ballShape';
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

afterEach(() => setRingRoundLook(null));

describe('the rounder ring stands behind the word roundring', () => {
  it('is off with no word, off under the word all, on by its own name, and a hand sets it and hands it back', () => {
    expect(ringRoundOn()).toBe(false);
    expect(['', '?look=all', '?look=all,nearneedle,quietbud,twigbrown', '?look=roundrings', '?look=-roundring'].map(ringRoundFromAddress)).toEqual([false, false, false, false, false]);
    expect(['?look=roundring', '?look=all,roundring', '?look=all, roundring ,twigbrown'].map(ringRoundFromAddress)).toEqual([true, true, true]);
    setRingRoundLook(true);
    expect(ringRoundOn()).toBe(true);
    setRingRoundLook(null);
    expect(ringRoundOn()).toBe(false);
    // The look's own list does not know the word: it switches no part of the look on or off.
    expect(lookAsked(['all', 'roundring'])).toEqual(lookAsked(['all']));
  });

  it('leaves every shape the head\'s without the word', () => {
    expect(shapes()).toEqual(HEAD.shapes);
    setRingRoundLook(false);
    expect(shapes()).toEqual(HEAD.shapes);
  });

  it('with the word builds the nearest make\'s ring of 40 steps by 8 sides, 440 triangles more, and touches no far make and no glass', () => {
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
});
