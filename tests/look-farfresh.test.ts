import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { poolOf } from '../src/world/lights/pool';
import { setColours } from '../src/world/lights/standin';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

// The far light made again (decision (685), point 2): the look word `farfresh`, a trial, off and outside all.
// Between two makings the far light is only scaled by one number, so in twinkle and in chase a frame drawn in a run
// holds the pattern of an earlier frame. With the word, on a film frame or a still, it is the frame's own.
const SEED = config.seed;
const STATES = [['twinkle', 0.37, 3.1], ['chase', 0.4, 1.7]] as const;

afterEach(() => {
  for (const word of ['fraser', 'lights', 'farfresh'] as const) setLook(word, false);
});

interface Read {
  made: number;
  picture: number[];
  told: number[][];
}

/** A pool on a tree of its own, taken through the times given in their order; what its far light is at the last. */
const through = (motion: string, times: readonly number[], live = false): Read => {
  const tree = growTree('fraser', 6, SEED);
  const pool = poolOf(tree);
  const bulbs = buildBulbs(tree, windStrand(tree, 200, SEED), 'micro', setColours('warm', ''));
  if (live) pool.setWhole(false);
  for (const time of times) {
    bulbs.setTime(time, motion);
    pool.sync();
  }
  // A frame's further looks at the pool, the bulbs not written between: nothing is made, with the word or without.
  const made = pool.far.made;
  pool.sync();
  expect(pool.far.made).toBe(made);
  const u = pool.uniforms;
  const read = { made: pool.far.made, picture: Array.from(u.tBulbFar.value.image.data as Uint16Array), told: [u.uBulbFar.value.toArray(), u.uFarMin.value.toArray(), u.uFarInv.value.toArray()] };
  bulbs.dispose();
  return read;
};

describe('the far light made again at every whole picture stands behind the word farfresh', () => {
  it('is a trial word, off, not kept and not under all', () => {
    expect(LOOK_TRIALS).toContain('farfresh');
    expect(LOOK_KEPT).not.toContain('farfresh');
    expect(LOOK_WITH_ALL).not.toContain('farfresh');
    expect(lookOn('farfresh')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('farfresh')).toBe(false);
  });

  it('with the word, a second state in a run has bit for bit the far light a fresh pool makes at that state', () => {
    for (const [motion, first, second] of STATES) {
      for (const word of ['fraser', 'lights', 'farfresh'] as const) setLook(word, true);
      const fresh = through(motion, [second]);
      const run = through(motion, [first, second]);
      expect([motion, fresh.made, run.made]).toEqual([motion, 1, 2]);
      expect(run.told, motion).toEqual(fresh.told);
      expect(run.picture.length, motion).toBe(fresh.picture.length);
      expect(run.picture.findIndex((v, i) => v !== fresh.picture[i]), motion).toBe(-1);
      // The same state told twice: the bulbs were written again, so it is made again, and is the same picture.
      const twice = through(motion, [first, second, second]);
      expect([motion, twice.made]).toEqual([motion, 3]);
      expect(twice.picture.findIndex((v, i) => v !== fresh.picture[i]), motion).toBe(-1);
      expect(twice.told, motion).toEqual(fresh.told);
    }
  });

  it('with the word off, or on the live page\'s way, nothing is made beyond today\'s rules', () => {
    for (const [motion, first, second] of STATES) {
      setLook('fraser', true);
      setLook('lights', true);
      // Today: the second state reads the first state's picture, scaled.
      const today = through(motion, [first, second]);
      const firstAlone = through(motion, [first]);
      const fresh = through(motion, [second]);
      expect([motion, today.made]).toEqual([motion, 1]);
      expect(today.picture, motion).toEqual(firstAlone.picture);
      // And that is another picture than the state's own: what the word is for.
      expect(today.picture.some((v, i) => v !== fresh.picture[i]), motion).toBe(true);
      // The word on, on a frame of the live page: as today, to the bit.
      setLook('farfresh', true);
      const live = through(motion, [first, second], true);
      expect([motion, live.made]).toEqual([motion, 1]);
      expect(live.picture.findIndex((v, i) => v !== today.picture[i]), motion).toBe(-1);
      expect(live.told, motion).toEqual(today.told);
      setLook('farfresh', false);
    }
  });
});
