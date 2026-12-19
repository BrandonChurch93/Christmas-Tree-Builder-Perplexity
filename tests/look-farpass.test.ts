// The far light of two passing strands (decision (1632), point 6; lookSettings.ts, the trial word farpass;
// src/world/lights/pool.ts, farPassShare). While a new colour climbs past the old one the pool holds both strands
// and the far light on the fir is made from every bulb of both, so the fir stood lit as by two strands for the whole
// change. With the word, on a frame of the live page alone, the far light of more than one strand held is one
// strand's. Held here: the word off and outside all; one strand alone to the bit; two strands on a live frame a
// half, the picture and the cut untouched; and no film frame and no still takes it.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { farPassShare, poolOf } from '../src/world/lights/pool';
import { setColours } from '../src/world/lights/standin';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;
const WORDS = ['fraser', 'lights', 'farpass'] as const;

afterEach(() => {
  for (const word of WORDS) setLook(word, false);
  lookFromAddress('');
});

interface Read {
  /** The far light's four numbers: its scale, the cut's two ends and its edge. */
  far: number[];
  picture: number[];
  made: number;
}

/**
 * A pool on a tree of its own with one strand, or with two that pass each other at `line` (the new colour below
 * it, the old one above), read after one frame: of the live page (`live`) or a film frame or still (not told).
 */
const pool = (word: boolean, counts: readonly number[], live: boolean, line = 0.4): Read => {
  setLook('fraser', true);
  setLook('lights', true);
  setLook('farpass', word);
  const tree = growTree('fraser', 6, SEED);
  const p = poolOf(tree);
  const old = buildBulbs(tree, windStrand(tree, counts[0]!, SEED), 'micro', setColours('warm', ''));
  const next = counts.length > 1 ? buildBulbs(tree, windStrand(tree, counts[1]!, SEED), 'micro', setColours('cool', '')) : null;
  if (next) {
    next.setShown(0, line);
    old.setShown(line, 1);
  }
  if (live) p.setWhole(false);
  old.setTime(0.37, 'twinkle');
  next?.setTime(0.37, 'twinkle');
  p.sync();
  const u = p.uniforms;
  const read = { far: u.uBulbFar.value.toArray(), picture: Array.from(u.tBulbFar.value.image.data as Uint16Array), made: p.far.made };
  old.dispose();
  next?.dispose();
  return read;
};

describe('the far light of two passing strands stands behind the word farpass (decision (1632), point 6)', () => {
  it('is a trial word, off, not kept and not under all', () => {
    expect(LOOK_TRIALS).toContain('farpass');
    expect(LOOK_KEPT).not.toContain('farpass');
    expect(LOOK_WITH_ALL).not.toContain('farpass');
    expect(lookOn('farpass')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('farpass')).toBe(false);
    lookFromAddress('?look=all,farpass');
    expect(lookOn('farpass')).toBe(true);
  });

  it('is a factor of 1 without the word, with one strand, and on every film frame and still', () => {
    for (const whole of [false, true]) for (const counts of [[], [200], [200, 200], [200, 400, 100]]) expect(farPassShare(counts, whole)).toBe(1);
    setLook('farpass', true);
    for (const whole of [false, true]) for (const counts of [[], [200], [0, 0]]) expect(farPassShare(counts, whole)).toBe(1);
    for (const counts of [[200, 200], [200, 400], [200, 400, 100]]) expect(farPassShare(counts, true)).toBe(1);
  });

  it('with the word, on a live frame, is the bulbs of the fullest strand over all the bulbs held', () => {
    setLook('farpass', true);
    expect(farPassShare([200, 200], false)).toBe(0.5);
    expect(farPassShare([200, 400], false)).toBe(400 / 600);
    expect(farPassShare([400, 200], false)).toBe(400 / 600);
    expect(farPassShare([200, 400, 200], false)).toBe(0.5);
  });

  it('leaves one strand alone as it is, to the bit: on a live frame and on a film frame or still', () => {
    for (const live of [true, false]) {
      const without = pool(false, [200], live);
      const withWord = pool(true, [200], live);
      expect(without.far[0]).toBeGreaterThan(0);
      expect(withWord).toEqual(without);
    }
  });

  it('halves the far light of two strands alike that pass on a live frame; its picture and its cut are untouched', () => {
    for (const line of [0.1, 0.4, 0.9]) {
      const without = pool(false, [200, 200], true, line);
      const withWord = pool(true, [200, 200], true, line);
      expect(without.far[0]).toBeGreaterThan(0);
      expect(withWord.far[0]).toBe(without.far[0]! * 0.5);
      expect(withWord.far.slice(1)).toEqual(without.far.slice(1));
      expect(withWord.picture).toEqual(without.picture);
      expect(withWord.made).toBe(without.made);
    }
  });

  it('is taken by no film frame and no still: two passing strands there are as without the word, to the bit', () => {
    for (const counts of [[200, 200], [200, 400]]) {
      const without = pool(false, counts, false);
      const withWord = pool(true, counts, false);
      expect(without.far[0]).toBeGreaterThan(0);
      expect(withWord).toEqual(without);
    }
    // The capture draws every film frame and every still through one draw, which tells the scene the frame is a
    // whole one before it renders and takes the word back after: the pool's `whole`, which the factor reads.
    const capture = readFileSync(new URL('../src/capture/api.ts', import.meta.url), 'utf8');
    const draw = capture.slice(capture.indexOf('const draw = (time: number, shutter: number, samples: number, frameIndex: number): DrawResult => {'));
    const told = draw.indexOf('scene.setWhole?.(true);');
    const rendered = draw.indexOf('renderer.render(scene, { time, shutter, samples, frameIndex })');
    expect(told).toBeGreaterThan(0);
    expect(rendered).toBeGreaterThan(told);
    expect(capture.match(/renderer\.render\(scene, \{ time, shutter, samples, frameIndex \}\)/g)).toHaveLength(1);
  });
});
