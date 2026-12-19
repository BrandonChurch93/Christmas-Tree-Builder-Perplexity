// The sparkle by two numbers (decision (1661), point 3): a trial, the word `sparkletwo`, off and outside the word
// all. The lamp itself rests at one level and the light it throws on the fir at another; a flash is 1 in both.
// Without the word the page is as it is: the levels to the bit, the pool on the lamps' own colours, nothing made.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_TRIALS, LOOK_WITH_ALL, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { lampLevel, shownLevel, sparkleApart, sparkleLevel, strandLightAt, thrownOf } from '../src/world/lights/motion';
import { poolOf } from '../src/world/lights/pool';
import { setColours } from '../src/world/lights/standin';
import { BULB_FLOATS, windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const S = lookSettings.lights.sparkle;
const T = lookSettings.lights.sparkleTwo;
const MOTIONS = ['steady', 'twinkle', 'fade', 'chase', 'sparkle', 'no such motion'];
const TIMES = [0, 0.1, 1 / 30, 2.5, 3.2, 10, 61.25, 300.7];

afterEach(() => {
  setLook('sparkletwo', false);
  setLook('fraser', false);
  setLook('lights', false);
});

/** A strand of 300 on a fir of its own, as micro lamps or as the balls of a larger bulb, and its tree's pool. */
const built = (bulb: string) => {
  setLook('fraser', true);
  setLook('lights', true);
  const tree = growTree('fraser', 7.5, config.seed);
  const strand = windStrand(tree, 300, config.seed);
  const set = setColours('multi', '#ffffff');
  const bulbs = buildBulbs(tree, strand, bulb, set);
  const pool = poolOf(tree);
  /** The lamps' own colours, copied. */
  const own = (): Float32Array => Float32Array.from(bulbs.mesh.instanceColor!.array as Float32Array).slice(0, strand.count * 3);
  /** What the pool holds of each lamp after a look at it: its light, as the pool keeps it (8 numbers a lamp, the light in 4 to 6). */
  const held = (): Float32Array => {
    pool.sync();
    const data = pool.uniforms.tBulbs.value.image.data as Float32Array;
    const out = new Float32Array(strand.count * 3);
    for (let i = 0; i < strand.count; i += 1) for (let a = 0; a < 3; a += 1) out[i * 3 + a] = data[i * 8 + 4 + a]!;
    return out;
  };
  /** The pool's light of colours given: each drawn part of the way to a white as bright, as pool.ts does it. */
  const pooled = (c: Float32Array): Float32Array => {
    const white = lookSettings.lights.pool.white;
    const out = new Float32Array(c.length);
    for (let i = 0; i < c.length; i += 3) {
      const grey = (0.2126 * c[i]! + 0.7152 * c[i + 1]! + 0.0722 * c[i + 2]!) * white;
      for (let a = 0; a < 3; a += 1) out[i + a] = c[i + a]! * (1 - white) + grey;
    }
    return out;
  };
  return { strand, set, bulbs, own, held, pooled };
};

describe('the word sparkletwo', () => {
  it('is a trial, off, and outside the word all', () => {
    expect(LOOK_TRIALS).toContain('sparkletwo');
    expect(LOOK_WITH_ALL).not.toContain('sparkletwo');
    expect(lookOn('sparkletwo')).toBe(false);
  });

  it('holds its two numbers inside the bounds of decision (1661), point 3', () => {
    expect(T.lamp).toBeGreaterThanOrEqual(0.1);
    expect(T.lamp).toBeLessThanOrEqual(0.2);
    expect(T.thrown).toBeGreaterThanOrEqual(0.35);
    expect(T.thrown).toBeLessThanOrEqual(0.7);
    // The resting lamp is no brighter than the one number of today, and the thrown light is over it.
    expect(T.lamp).toBeLessThanOrEqual(S.low);
    expect(T.thrown).toBeGreaterThan(S.low);
  });

  it('holds its third number inside the bounds of decision (1674), point 4: lamp 0.15, thrown 0.7, a flash thrown 1.5 to 3', () => {
    expect(T.lamp).toBe(0.15);
    expect(T.thrown).toBe(0.7);
    expect(T.flash).toBeGreaterThanOrEqual(1.5);
    expect(T.flash).toBeLessThanOrEqual(3);
  });

  it('the sparkle\'s own level is as it was to the bit: a flash of 1 where no top is told', () => {
    for (let i = 0; i < 400; i += 1) {
      for (const t of [3.2, 3.2 + 0.03, 3.2 + 0.085, 7.77]) {
        const k = sparkleLevel(i, t);
        expect(sparkleLevel(i, t, S.low, 1)).toBe(k);
        expect(k).toBeLessThanOrEqual(1);
        expect(k).toBeGreaterThanOrEqual(S.low);
      }
    }
  });
});

describe('without the word the page is as it is', () => {
  it('the lamp\'s level is the shown level to the bit, on every motion', () => {
    for (const motion of MOTIONS) {
      expect(sparkleApart(motion)).toBe(false);
      for (let i = 0; i < 400; i += 7) for (const t of TIMES) expect(lampLevel(motion, i, i / 400, t)).toBe(shownLevel(motion, i, i / 400, t));
    }
    // The sparkle's own level with no third number is the one of today.
    for (let i = 0; i < 400; i += 7) for (const t of TIMES) expect(sparkleLevel(i, t)).toBe(sparkleLevel(i, t, S.low));
  });

  it('the pool takes the lamps\' own list, the very one, and no list is made', () => {
    const { strand } = built('micro');
    const own = new THREE.InstancedBufferAttribute(new Float32Array(strand.count * 3), 3);
    const thrown = thrownOf(strand, () => own);
    for (const motion of MOTIONS) {
      const version = own.version;
      thrown.tell(motion, 3.2, 9, [new THREE.Color(1, 0.5, 0.25)]);
      expect(thrown.colours()).toBe(own);
      expect(own.version).toBe(version);
      expect(Array.from(own.array as Float32Array).every((v) => v === 0)).toBe(true);
    }
  });

  it('a built strand, micro or a larger bulb, hands the pool its own colours on every motion', () => {
    for (const bulb of ['micro', 'c9']) {
      const { bulbs, own, held, pooled } = built(bulb);
      for (const motion of MOTIONS) {
        bulbs.setTime(3.2, motion, 1);
        expect(Array.from(held())).toEqual(Array.from(pooled(own())));
      }
      bulbs.dispose();
    }
  });
});

describe('with the word', () => {
  it('on the sparkle the lamp rests at `lamp`, its thrown light at `thrown`, and the same lamps flash: the lamp to full, its thrown light to `flash`', () => {
    for (const bulb of ['micro', 'c9']) {
      const { strand, bulbs, own, held, pooled } = built(bulb);
      bulbs.setTime(3.2, 'steady', 1);
      const steady = own();
      const steadyHeld = held();
      expect(Array.from(steadyHeld)).toEqual(Array.from(pooled(steady)));
      setLook('sparkletwo', true);
      bulbs.setTime(3.2, 'sparkle', 1);
      const lamp = own();
      const light = held();
      let rests = 0;
      let flashes = 0;
      for (let i = 0; i < strand.count; i += 1) {
        const k = sparkleLevel(i, 3.2);
        const lampShare = lamp[i * 3]! / steady[i * 3]!;
        const lightShare = light[i * 3]! / steadyHeld[i * 3]!;
        if (k === 1) {
          flashes += 1;
          expect(lampShare).toBeCloseTo(1, 5);
          expect(lightShare).toBeCloseTo(T.flash, 5);
        } else if (k === S.low) {
          rests += 1;
          expect(lampShare).toBeCloseTo(T.lamp, 5);
          expect(lightShare).toBeCloseTo(T.thrown, 5);
        }
      }
      // 3.2 s stands on a step's first frame: every lamp rests or flashes whole, and a few flash.
      expect(rests + flashes).toBe(strand.count);
      expect(flashes).toBeGreaterThan(3);
      bulbs.dispose();
    }
  });

  it('a flash falls to each number by the same course: both levels are the sparkle\'s own with another resting level', () => {
    setLook('sparkletwo', true);
    expect(sparkleApart('sparkle')).toBe(true);
    let falling = 0;
    for (let i = 0; i < 2000; i += 1) {
      const t = 3.2 + 0.085;
      const k = sparkleLevel(i, t);
      const lamp = lampLevel('sparkle', i, 0, t);
      expect(lamp).toBe(sparkleLevel(i, t, T.lamp));
      if (k > S.low && k < 1) {
        falling += 1;
        // The same share of the way down from full to the resting level.
        expect((1 - lamp) / (1 - T.lamp)).toBeCloseTo((1 - k) / (1 - S.low), 12);
        expect((T.flash - sparkleLevel(i, t, T.thrown, T.flash)) / (T.flash - T.thrown)).toBeCloseTo((1 - k) / (1 - S.low), 12);
      }
    }
    expect(falling).toBeGreaterThan(20);
  });

  it('every other motion is as without the word, to the bit: the lamps, the pool, and the room\'s light on the sparkle too', () => {
    const { strand, set, bulbs, own, held } = built('micro');
    const read = (motion: string): { lamp: number[]; light: number[] } => {
      bulbs.setTime(7.3, motion, 1);
      return { lamp: Array.from(own()), light: Array.from(held()) };
    };
    const others = MOTIONS.filter((m) => m !== 'sparkle');
    const off = others.map(read);
    const room = strandLightAt(strand, set, 'sparkle', 7.3);
    const roomOff = { level: room.level, colour: room.colour.toArray() };
    setLook('sparkletwo', true);
    for (const motion of others) expect(sparkleApart(motion)).toBe(false);
    expect(others.map(read)).toEqual(off);
    // The room's light (strandLightAt) stays on the one number of today.
    const now = strandLightAt(strand, set, 'sparkle', 7.3);
    expect({ level: now.level, colour: now.colour.toArray() }).toEqual(roomOff);
    bulbs.dispose();
  });

  it('the pool follows a change of motion and of the word at once, each way', () => {
    const { strand, bulbs, own, held, pooled } = built('micro');
    const along = (i: number): number => strand.bulbs[i * BULB_FLOATS + 3]!;
    expect(along(0)).toBeGreaterThanOrEqual(0);
    setLook('sparkletwo', true);
    // Many frames of the sparkle, then steady, then the sparkle again, then the word off: after each the pool
    // holds what that frame asks for, never the list of the frame before.
    for (let f = 0; f < 40; f += 1) {
      bulbs.setTime(f / 30, 'sparkle', 1);
      const light = held();
      const lamps = pooled(own());
      let apart = 0;
      for (let i = 0; i < strand.count; i += 1) if (Math.abs(light[i * 3]! - lamps[i * 3]!) > 1e-6) apart += 1;
      expect(apart).toBeGreaterThan(strand.count * 0.8);
    }
    for (let f = 0; f < 3; f += 1) {
      bulbs.setTime(2 + f / 30, 'steady', 1);
      expect(Array.from(held())).toEqual(Array.from(pooled(own())));
      bulbs.setTime(2 + f / 30, 'sparkle', 1);
      expect(Array.from(held())).not.toEqual(Array.from(pooled(own())));
    }
    setLook('sparkletwo', false);
    for (let f = 0; f < 3; f += 1) {
      bulbs.setTime(3 + f / 30, 'sparkle', 1);
      expect(Array.from(held())).toEqual(Array.from(pooled(own())));
    }
    bulbs.dispose();
  });
});
