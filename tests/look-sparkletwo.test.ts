// The sparkle by its own numbers (decisions (1661), point 3, (1674), point 4, and (1700)): the word `sparkletwo`, a
// word of the word all since (1700). The lamp itself rests at one level and the light it throws on the fir at
// another; the lamp flashes to 1 and its thrown light to `flash`, bent over close to the lamp (`knee`, `bend`).
// Without the word the page is as it was: the levels to the bit, the pool on the lamps' own colours, nothing made,
// no knee. A kept frame (a still, the app's photo) draws the sparkle as the live frame does (decision (1719), point 1).
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookFromAddress, lookLeftOut, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { lampLevel, shownLevel, sparkleApart, sparkleLevel, strandLightAt, thrownOf } from '../src/world/lights/motion';
import { BULB_POOL_GLSL, poolOf } from '../src/world/lights/pool';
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
  // A frame of the live page, as the page tells its bulbs before each (src/scenes/blockout.ts); untold, the pool is a still.
  bulbs.setWhole?.(false);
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
  return { strand, set, bulbs, own, held, pooled, pool };
};

describe('the word sparkletwo', () => {
  // RESTATED for the on state (decision (1700), points 4 and 5): the word was outside the word all; it is a word of it now.
  it('is a trial word, off from the start, not kept, and a word of the word all; all less the word takes it off', () => {
    expect(LOOK_TRIALS).toContain('sparkletwo');
    expect(LOOK_KEPT).not.toContain('sparkletwo');
    expect(LOOK_WITH_ALL).toContain('sparkletwo');
    expect(lookOn('sparkletwo')).toBe(false);
    expect(lookAsked(['all'])).toContain('sparkletwo');
    expect(lookLeftOut(['all', '-sparkletwo'])).toEqual(['sparkletwo']);
    lookFromAddress('?look=all');
    expect(lookOn('sparkletwo')).toBe(true);
    lookFromAddress('?look=all,-sparkletwo');
    expect(lookOn('sparkletwo')).toBe(false);
  });

  it('holds its knee inside the bounds of the trial of decision (1700), point 3: 0.3 to 0.6 of a full lamp at its glass, a bend of a quarter at most', () => {
    expect(T.knee).toBeGreaterThanOrEqual(0.3);
    expect(T.knee).toBeLessThanOrEqual(0.6);
    expect(T.bend).toBeGreaterThanOrEqual(0);
    expect(T.bend).toBeLessThanOrEqual(0.25);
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

// ADDED for the on state (decision (1700), point 5), the kept frame turned round by decision (1719), point 1: a
// kept frame draws the sparkle as the live frame does; and the knee.
describe('a kept frame and the knee', () => {
  it('a kept frame (the pool whole: a film frame, a still, the app\'s own photo) draws the sparkle by the word\'s numbers as the live frame does, to the bit; without the word both draw it as it stood', () => {
    for (const bulb of ['micro', 'c9']) {
      const { bulbs, own, held, pooled, pool } = built(bulb);
      for (const t of [3.2, 10, 10.04]) {
        setLook('sparkletwo', false);
        bulbs.setWhole?.(false);
        bulbs.setTime(t, 'sparkle', 1);
        const before = Array.from(own());
        const beforeHeld = Array.from(held());
        bulbs.setWhole?.(true);
        bulbs.setTime(t, 'sparkle', 1);
        expect(Array.from(own())).toEqual(before);
        expect(Array.from(held())).toEqual(beforeHeld);
        expect(pool.uniforms.uBulbKnee.value.x).toBe(0);
        setLook('sparkletwo', true);
        bulbs.setTime(t, 'sparkle', 1);
        const kept = Array.from(own());
        const keptHeld = Array.from(held());
        expect(kept).not.toEqual(before);
        expect(keptHeld).not.toEqual(Array.from(pooled(own())));
        expect(pool.uniforms.uBulbKnee.value.x).toBeGreaterThan(0);
        const knee = pool.uniforms.uBulbKnee.value.x;
        bulbs.setWhole?.(false);
        bulbs.setTime(t, 'sparkle', 1);
        expect(Array.from(own())).toEqual(kept);
        expect(Array.from(held())).toEqual(keptHeld);
        expect(pool.uniforms.uBulbKnee.value.x).toBe(knee);
      }
      expect(typeof bulbs.setWhole).toBe('function');
      bulbs.dispose();
    }
  });

  it('the knee is told to the pool on the sparkle with the word alone: `knee` of a full lamp at its glass, and `bend`; 0 otherwise', () => {
    const { bulbs, own, pool } = built('micro');
    const knee = pool.uniforms.uBulbKnee.value;
    for (const motion of MOTIONS) {
      bulbs.setTime(3.2, motion, 1);
      pool.sync();
      expect(knee.x).toBe(0);
    }
    bulbs.setTime(3.2, 'steady', 1);
    let full = 0;
    for (const v of own()) full = Math.max(full, v);
    setLook('sparkletwo', true);
    for (const motion of MOTIONS) {
      bulbs.setTime(3.2, motion, 1);
      pool.sync();
      if (motion === 'sparkle') {
        expect(knee.x / (T.knee * full * pool.uniforms.uBulbPool.value.x)).toBeCloseTo(1, 5);
        expect(knee.y).toBe(T.bend);
      } else expect(knee.x).toBe(0);
    }
    setLook('sparkletwo', false);
    bulbs.setTime(3.2, 'sparkle', 1);
    pool.sync();
    expect(knee.x).toBe(0);
    bulbs.dispose();
  });

  it('the fir\'s shader bends one bulb\'s light only under its own mark and only where the knee is told; the pool\'s own text holds no line of it', () => {
    expect(BULB_POOL_GLSL).not.toContain('uBulbKnee');
    const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    expect(text.split('#ifdef BULB_KNEE\nuniform vec2 uBulbKnee;').length).toBe(2);
    expect(text.split('      int bulbs = bulbsAt(inTree, bulbTo, bulbLight);\n#ifdef BULB_KNEE\n').length).toBe(2);
    expect(text.split('      if (uBulbKnee.x > 0.0) {\n').length).toBe(2);
    expect(text.split('          if (most > uBulbKnee.x) bulbLight[i] *= (uBulbKnee.x + (most - uBulbKnee.x) * uBulbKnee.y) / most;\n        }\n      }\n#endif\n').length).toBe(2);
    expect(text.split("...(lookOn('sparkletwo') ? { BULB_KNEE: '' } : {})").length).toBe(2);
    expect(text.split('BULB_KNEE').length).toBe(4);
  });
});
