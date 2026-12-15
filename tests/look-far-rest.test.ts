import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { poolOf, setFarClock } from '../src/world/lights/pool';
import { setColours } from '../src/world/lights/standin';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;
const REST = lookSettings.lights.farRest.ms;

afterEach(() => {
  setLook('fraser', false);
  setLook('lights', false);
  setFarClock(null);
});

// A tree with one strand on it, its far light made, and a clock of the test's own.
function stood(first = 600) {
  setLook('fraser', true);
  setLook('lights', true);
  const tree = growTree('fraser', 7.5, SEED);
  const pool = poolOf(tree);
  const at = { ms: 5000 };
  setFarClock(() => at.ms);
  const strand = (count: number, set = 'warm') => buildBulbs(tree, windStrand(tree, count, SEED), 'micro', setColours(set, ''));
  let bulbs = strand(first);
  pool.sync();
  // The amount moves as the scene moves it: the strand that stood goes and the new one is built.
  const move = (count: number, set = 'warm'): void => {
    bulbs.dispose();
    bulbs = strand(count, set);
  };
  return { pool, at, move, bulbs: () => bulbs, shape: () => pool.uniforms.uFarShape.value.toArray() };
}

describe('the far light at rest (decision (361), point 7)', () => {
  it('waits for nothing where the scene has told it nothing: each change of the amount is made at once', () => {
    const s = stood();
    expect(s.pool.far.made).toBe(1);
    s.move(800);
    s.pool.sync();
    expect(s.pool.far.made).toBe(2);
    expect(s.pool.farWaits).toBe(false);
    s.at.ms += 10;
    s.move(700);
    s.pool.sync();
    expect(s.pool.far.made).toBe(3);
    expect(s.pool.farWaits).toBe(false);
  });

  it('on a live frame keeps the far light that stands while the amount moves, the lamps the new ones at once, and makes it once at rest', () => {
    const s = stood();
    const far = s.pool.uniforms.uBulbFar.value;
    const before = { shape: s.shape(), level: far.x, picture: s.pool.uniforms.tBulbFar.value, near: s.pool.uniforms.uBulbPool.value.x };
    expect(before.level).toBeGreaterThan(0);
    s.pool.setWhole(false);
    s.move(800);
    s.pool.sync();
    // The lamps and their near light are the 800's; the far light is the 600's, read by the 600's rule.
    expect(s.pool.bulbs).toBe(800);
    expect(s.pool.uniforms.uBulbPool.value.x).toBeLessThan(before.near);
    expect(s.pool.farWaits).toBe(true);
    expect(s.pool.far.made).toBe(1);
    expect(s.pool.uniforms.tBulbFar.value).toBe(before.picture);
    expect(far.x).toBe(before.level);
    expect(s.shape()).toEqual(before.shape);
    // The parts of the tree ask in turn within a frame, and frame after frame: nothing is made.
    for (let i = 0; i < 5; i += 1) {
      s.at.ms += 16;
      s.pool.sync();
      s.pool.sync();
    }
    expect(s.pool.far.made).toBe(1);
    // A stop further before the rest is over: the wait begins again.
    s.at.ms += REST - 90;
    s.move(700);
    s.pool.sync();
    expect(s.pool.bulbs).toBe(700);
    expect(s.pool.far.made).toBe(1);
    s.at.ms += REST - 1;
    s.pool.sync();
    expect(s.pool.farWaits).toBe(true);
    expect(s.pool.far.made).toBe(1);
    expect(far.x).toBe(before.level);
    // At rest: made once, for the amount that stands, and not again.
    s.at.ms += 1;
    s.pool.sync();
    expect(s.pool.farWaits).toBe(false);
    expect(s.pool.far.made).toBe(2);
    expect(s.pool.uniforms.tBulbFar.value).not.toBe(before.picture);
    expect(s.shape()).not.toEqual(before.shape);
    expect(far.x).toBeCloseTo(1, 6);
    s.at.ms += 1000;
    s.pool.sync();
    expect(s.pool.far.made).toBe(2);
  });

  it('comes to the same far light as one made at once', () => {
    const waited = stood();
    waited.pool.setWhole(false);
    waited.move(800);
    waited.pool.sync();
    waited.at.ms += REST;
    waited.pool.sync();
    expect(waited.pool.far.made).toBe(2);
    const a = Array.from(waited.pool.uniforms.tBulbFar.value.image.data as Uint16Array);
    const told = [waited.shape(), waited.pool.uniforms.uBulbFar.value.toArray(), waited.pool.uniforms.uFarMin.value.toArray()];
    const once = stood(800);
    expect(Array.from(once.pool.uniforms.tBulbFar.value.image.data as Uint16Array)).toEqual(a);
    expect([once.shape(), once.pool.uniforms.uBulbFar.value.toArray(), once.pool.uniforms.uFarMin.value.toArray()]).toEqual(told);
  });

  it('makes a still at once in the middle of a wait, by the bulbs own word', () => {
    const s = stood();
    s.bulbs().setWhole!(false);
    s.move(800);
    s.pool.sync();
    expect(s.pool.farWaits).toBe(true);
    // The scene tells the strand that stands now: a film frame or a still.
    s.bulbs().setWhole!(true);
    s.pool.sync();
    expect(s.pool.farWaits).toBe(false);
    expect(s.pool.far.made).toBe(2);
    expect(s.pool.uniforms.uBulbFar.value.x).toBeCloseTo(1, 6);
  });

  it('makes the far light at once for lamps of another colour, and waits again for the same colour at another amount', () => {
    const s = stood();
    s.pool.setWhole(false);
    s.move(600, 'cool');
    s.pool.sync();
    expect(s.pool.farWaits).toBe(false);
    expect(s.pool.far.made).toBe(2);
    s.at.ms += 40;
    s.move(700, 'cool');
    s.pool.sync();
    expect(s.pool.farWaits).toBe(true);
    expect(s.pool.far.made).toBe(2);
    // Multicolor's five in turn read as one colour at every amount.
    s.at.ms += 1000;
    s.move(700, 'multi');
    s.pool.sync();
    expect(s.pool.far.made).toBe(3);
    s.at.ms += 1000;
    s.move(650, 'multi');
    s.pool.sync();
    expect(s.pool.farWaits).toBe(true);
    expect(s.pool.far.made).toBe(3);
  });

  it('makes the far light of the other kind at once when the level goes to the one that reads no lamp', () => {
    const s = stood();
    s.pool.setWhole(false);
    s.move(800);
    s.pool.sync();
    expect(s.pool.farWaits).toBe(true);
    s.pool.setDetail(lookSettings.lights.pool.two / 2);
    s.pool.sync();
    expect(s.pool.farWaits).toBe(false);
    expect(s.pool.far.made).toBe(2);
    expect(s.pool.uniforms.uBulbPool.value.w).toBe(0);
  });

  it('never waits with no clock, with a rest of nothing, by a clock that runs back, or for the first strand on a tree', () => {
    const s = stood();
    s.pool.setWhole(false);
    setFarClock(null);
    s.move(800);
    s.pool.sync();
    expect(s.pool.far.made).toBe(2);
    setFarClock(() => s.at.ms);
    const rest = lookSettings.lights.farRest as { ms: number };
    rest.ms = 0;
    try {
      s.move(700);
      s.pool.sync();
      expect(s.pool.far.made).toBe(3);
    } finally {
      rest.ms = REST;
    }
    s.move(600);
    s.pool.sync();
    expect(s.pool.farWaits).toBe(true);
    s.at.ms -= 1;
    s.pool.sync();
    expect(s.pool.farWaits).toBe(false);
    expect(s.pool.far.made).toBe(4);
    // The first strand on a tree: no far light stands that could be kept.
    const tree = growTree('fraser', 6, SEED);
    const bare = poolOf(tree);
    bare.setWhole(false);
    const first = buildBulbs(tree, windStrand(tree, 200, SEED), 'micro', setColours('warm', ''));
    bare.sync();
    expect(bare.farWaits).toBe(false);
    expect(bare.far.made).toBe(1);
    first.dispose();
  });

  it('is not held for ever by a clock that stands: after so many askings with one reading the far light is made', () => {
    const s = stood();
    s.pool.setWhole(false);
    s.move(800);
    const stands = lookSettings.lights.farRest.stands;
    for (let i = 0; i < stands; i += 1) s.pool.sync();
    expect(s.pool.farWaits).toBe(true);
    expect(s.pool.far.made).toBe(1);
    s.pool.sync();
    expect(s.pool.farWaits).toBe(false);
    expect(s.pool.far.made).toBe(2);
    // A clock that runs is not taken for one that stands, however often the parts ask within a millisecond.
    s.move(700);
    for (let i = 0; i < 3 * stands; i += 1) {
      if (i % 500 === 0) s.at.ms += 0.1;
      s.pool.sync();
    }
    expect(s.pool.farWaits).toBe(true);
    expect(s.pool.far.made).toBe(2);
  });
});
