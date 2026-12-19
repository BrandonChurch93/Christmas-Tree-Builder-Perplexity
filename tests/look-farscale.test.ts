// The far light rescaled at a colour change (decision (1721); lookSettings.ts, the word farscale; pool.ts, farScaled
// and farRatio). The far light is a plain sum over the lamps: where the lamps stand at the same places and every
// place's light is its light at the last whole making times one ratio, the picture is that picture times the
// ratio. Held here: with the word, on a frame of the live page, a colour change of one colour a strand makes no
// far light whole at the press nor as it ends, and what the page shows at every frame is today's within a part in
// 255 of the brightest cell; a kept frame, a strand of several colours, lamps at other levels than at the making
// and another count are as today, to the bit; nothing gathers over many changes.
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookFromAddress, lookLeftOut, lookOn, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { FAR_SCALE_WITHIN, farScaled, poolOf, setFarClock } from '../src/world/lights/pool';
import { setColours } from '../src/world/lights/standin';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;

afterEach(() => {
  setFarClock(typeof performance !== 'undefined' && typeof performance.now === 'function' ? () => performance.now() : null);
  for (const word of ['fraser', 'lights'] as const) setLook(word, false);
  // What an address switched on goes off again; the words on from the start stay as they are.
  for (const word of LOOK_TRIALS) if (!LOOK_KEPT.includes(word)) setLook(word, false);
});

/** A colour of the panel: a set's name, or a colour of the visitor's own. */
type Colour = readonly [set: string, custom: string];
const WARM: Colour = ['warm', ''];
const COOL: Colour = ['cool', ''];
const RED: Colour = ['custom', '#ff2000'];
const BLUE: Colour = ['custom', '#0040ff'];
const MULTI: Colour = ['multi', ''];

interface Shot {
  /** The far light's picture as it stands (the texture's own half floats). */
  picture: Uint16Array;
  made: number;
  scaled: number;
}
interface Walk {
  /** After the frame of the press, in the middle of the change, after the frame that ends it, and 20 frames on. */
  press: Shot;
  middle: Shot;
  end: Shot;
  after: Shot;
  /** What the pool told the shaders of the far light at every frame: its scale and cut, its box, its rule. */
  told: number[][];
}
interface Ask {
  heightFt: number;
  /** The colours one after the other: each step is one change, as the page makes it. */
  colours: readonly Colour[];
  motion?: string;
  /** The count of the strand after each change; left out, 800 throughout. */
  counts?: readonly number[];
  /** False: every frame is a kept one (a film frame, a still). */
  live?: boolean;
  /** True: the level that reads no lamp of its own (Low). */
  low?: boolean;
  /** The frame, counted from the first, that is drawn as a kept one on a live page: a photo. */
  photoAt?: number;
}

/**
 * A colour change as the page makes it (src/scenes/blockout.ts, rows 1049 to 1070): the new strand is built and
 * joins the pool, the line runs up over 45 frames, the old strand is disposed. The far light's clock is the
 * page's, 16.7 ms a frame. `word`: the word farscale; every word of the word all is on beside it.
 */
const walk = (word: boolean, ask: Ask): Walk => {
  setLook('fraser', true);
  setLook('lights', true);
  for (const w of LOOK_WITH_ALL) setLook(w, true);
  setLook('farscale', word);
  let now = 5000;
  setFarClock(() => now);
  const live = ask.live !== false;
  const motion = ask.motion ?? 'steady';
  const tree = growTree('fraser', ask.heightFt, SEED);
  const pool = poolOf(tree);
  if (ask.low) pool.setDetail(0);
  const strandOf = (count: number) => windStrand(tree, count, SEED);
  const build = (c: Colour, count: number) => buildBulbs(tree, strandOf(count), 'micro', setColours(c[0], c[1]));
  const u = pool.uniforms;
  const told: number[][] = [];
  let frame = 0;
  const strands: ReturnType<typeof buildBulbs>[] = [];
  const draw = (): void => {
    const kept = !live || frame === ask.photoAt;
    for (const s of strands) {
      s.setWhole?.(kept);
      s.setTime(frame / 60, motion, 1);
    }
    pool.sync();
    told.push([...u.uBulbFar.value.toArray(), ...u.uFarMin.value.toArray(), ...u.uFarInv.value.toArray(), ...u.uFarShape.value.toArray()]);
    frame += 1;
    now += 16.7;
  };
  const shot = (): Shot => ({ picture: u.tBulbFar.value.image.data as Uint16Array, made: pool.far.made, scaled: pool.far.scaled });
  const counts = ask.counts ?? ask.colours.map(() => 800);
  let old = build(ask.colours[0]!, counts[0]!);
  strands.push(old);
  for (let i = 0; i < 20; i += 1) draw();
  let press = shot();
  let middle = press;
  let end = press;
  for (let c = 1; c < ask.colours.length; c += 1) {
    const next = build(ask.colours[c]!, counts[c]!);
    strands.push(next);
    for (let k = 0; k <= 45; k += 1) {
      next.setShown(0, k / 45);
      old.setShown(k / 45, 1);
      draw();
      if (k === 0) press = shot();
      if (k === 22) middle = shot();
    }
    strands.splice(strands.indexOf(old), 1);
    old.dispose();
    old = next;
    draw();
    end = shot();
    // Half a second on: a far light that waited for the amount to rest (another count) is made by then.
    for (let i = 0; i < 30; i += 1) draw();
  }
  const after = shot();
  old.dispose();
  return { press, middle, end, after, told };
};

/** The worst difference of two pictures, each times its scale, cell by cell: of the light as a share of the brightest cell of `a`, and of the fourth number (how far up the strand) as it is. */
const apart = (a: Uint16Array, b: Uint16Array, scaleA = 1, scaleB = 1): { light: number; share: number } => {
  expect(b.length).toBe(a.length);
  let most = 0;
  let light = 0;
  let share = 0;
  for (let o = 0; o < a.length; o += 4) {
    for (let c = 0; c < 3; c += 1) {
      const va = THREE.DataUtils.fromHalfFloat(a[o + c]!) * scaleA;
      const d = Math.abs(va - THREE.DataUtils.fromHalfFloat(b[o + c]!) * scaleB);
      if (va > most) most = va;
      if (d > light) light = d;
    }
    const d = Math.abs(THREE.DataUtils.fromHalfFloat(a[o + 3]!) - THREE.DataUtils.fromHalfFloat(b[o + 3]!));
    if (d > share) share = d;
  }
  return { light: light / most, share };
};
const same = (a: Uint16Array, b: Uint16Array): boolean => a.length === b.length && Buffer.compare(Buffer.from(a.buffer, a.byteOffset, a.byteLength), Buffer.from(b.buffer, b.byteOffset, b.byteLength)) === 0;
const SHOTS = ['press', 'middle', 'end', 'after'] as const;

describe('the word farscale', () => {
  // On by default (decision (1721), point 5): the worst difference measured is 0.27 of 1/255 of the brightest cell.
  it('is a trial word, off from the start, not kept, and a word of the word all; all less the word takes it off', () => {
    expect(LOOK_TRIALS).toContain('farscale');
    expect(LOOK_KEPT).not.toContain('farscale');
    expect(LOOK_WITH_ALL).toContain('farscale');
    expect(lookOn('farscale')).toBe(false);
    expect(lookAsked(['all'])).toContain('farscale');
    expect(lookLeftOut(['all', '-farscale'])).toEqual(['farscale']);
    lookFromAddress('?look=all');
    expect(lookOn('farscale')).toBe(true);
    lookFromAddress('?look=all,-farscale');
    expect(lookOn('farscale')).toBe(false);
  });

  it('holds its nearness to the one ratio at a part in 100,000 of the brightest place or under', () => {
    expect(FAR_SCALE_WITHIN).toBeGreaterThan(0);
    expect(FAR_SCALE_WITHIN).toBeLessThanOrEqual(1e-5);
  });
});

describe('farScaled, the picture times three numbers', () => {
  it('multiplies the light of every cell channel by channel, keeps the fourth number, and leaves the picture it was given as it was', () => {
    const half = (v: number): number => THREE.DataUtils.toHalfFloat(v);
    const picture = new Uint16Array([half(0.5), half(2), half(0.125), half(0.4), half(0), half(1.5), half(3), half(0.9), half(0.5), half(2), half(0.125), half(0.1)]);
    const was = Array.from(picture);
    const out = farScaled(picture, [2, 0.5, 3]);
    expect(Array.from(picture)).toEqual(was);
    expect(Array.from(out)).toEqual([half(1), half(1), half(0.375), half(0.4), half(0), half(0.75), half(9), half(0.9), half(1), half(1), half(0.375), half(0.1)]);
    expect(Array.from(farScaled(picture, [1, 1, 1]))).toEqual(was);
  });
});

describe('a colour change of one colour a strand, on the live page (decision (1721), points 1 and 4a)', () => {
  // Point 4a: warm to cool, cool to warm and one pair of strong colours, at 6 ft and 7.5 ft.
  const PAIRS: readonly (readonly [string, Colour, Colour])[] = [['warm to cool', WARM, COOL], ['cool to warm', COOL, WARM], ['red to blue', RED, BLUE]];
  for (const heightFt of [6, 7.5]) {
    for (const [name, from, to] of PAIRS) {
      it(`${name} at ${heightFt} ft: no far light is made whole at the press nor as the change ends, and the page shows today's at every frame within 1/255 of the brightest cell`, () => {
        const today = walk(false, { heightFt, colours: [from, to] });
        const cured = walk(true, { heightFt, colours: [from, to] });
        // Today: made at the first strand, at the press, as the change ends. With the word: at the first strand alone.
        expect([today.press.made, today.end.made, today.after.made, today.after.scaled]).toEqual([2, 3, 3, 0]);
        expect([cured.press.made, cured.end.made, cured.after.made]).toEqual([1, 1, 1]);
        expect([cured.press.scaled, cured.middle.scaled, cured.end.scaled, cured.after.scaled]).toEqual([1, 1, 2, 2]);
        // The scale, the cut, the box and the rule the shaders are told: the same numbers at every frame.
        expect(cured.told).toEqual(today.told);
        for (const at of SHOTS) {
          const d = apart(today[at].picture, cured[at].picture);
          expect(d.light).toBeLessThanOrEqual(1 / 255);
          expect(d.share).toBeLessThanOrEqual(1 / 255);
        }
      });
    }
  }

  it('is so on the level that reads no lamp of its own (Low), and on Fade, where every lamp stands at one level', () => {
    for (const ask of [{ heightFt: 7.5, colours: [WARM, COOL], low: true }, { heightFt: 7.5, colours: [WARM, COOL], motion: 'fade' }] as const) {
      const today = walk(false, ask);
      const cured = walk(true, ask);
      expect([today.after.made, today.after.scaled]).toEqual([3, 0]);
      expect([cured.after.made, cured.after.scaled]).toEqual([1, 2]);
      expect(cured.told.length).toBe(today.told.length);
      for (let f = 0; f < today.told.length; f += 1) for (let i = 0; i < today.told[f]!.length; i += 1) if (i !== 0) expect(cured.told[f]![i]).toBe(today.told[f]![i]);
      for (const at of SHOTS) {
        // On Fade the picture stands for the level it was made at and the scale carries the rest: the two together are what the page shows.
        const f = at === 'press' ? 20 : at === 'middle' ? 42 : at === 'end' ? 66 : today.told.length - 1;
        const scaleToday = today.told[f]![0]!;
        const scaleCured = cured.told[f]![0]!;
        const d = apart(today[at].picture, cured[at].picture, scaleToday, scaleCured);
        if (!('motion' in ask)) expect(scaleCured).toBe(scaleToday);
        expect(d.light).toBeLessThanOrEqual(1 / 255);
        expect(d.share).toBeLessThanOrEqual(1 / 255);
      }
    }
  });

  it('gathers nothing over many changes: each rescaling is from the one picture made whole, so the third time in a colour is the first time, to the bit', () => {
    const cured = walk(true, { heightFt: 6, colours: [WARM, COOL, WARM, COOL, WARM, COOL] });
    const once = walk(true, { heightFt: 6, colours: [WARM, COOL] });
    expect([cured.after.made, cured.after.scaled]).toEqual([1, 10]);
    expect(same(cured.after.picture, once.after.picture)).toBe(true);
    const today = walk(false, { heightFt: 6, colours: [WARM, COOL] });
    expect(apart(today.after.picture, cured.after.picture).light).toBeLessThanOrEqual(1 / 255);
  });
});

describe('a kept frame is made whole as today, to the bit (decision (1721), point 2)', () => {
  it('a colour change that falls in kept frames (the pool whole: a film frame, a still) makes the far light whole at the press and as it ends, with the word as without it', () => {
    const today = walk(false, { heightFt: 6, colours: [WARM, COOL], live: false });
    const cured = walk(true, { heightFt: 6, colours: [WARM, COOL], live: false });
    expect([cured.press.made, cured.end.made, cured.after.made, cured.after.scaled]).toEqual([today.press.made, today.end.made, today.after.made, 0]);
    expect(today.after.made).toBeGreaterThanOrEqual(3);
    expect(cured.told).toEqual(today.told);
    for (const at of SHOTS) expect(same(today[at].picture, cured[at].picture)).toBe(true);
  });

  it('a kept frame on the live page after a change (the app\'s photo) finds no rescaled picture: it is made whole first, and is today\'s photo to the bit', () => {
    // Frame 80 is 13 frames after the change ended (20 before, 46 of the change, the frame that ends it).
    const today = walk(false, { heightFt: 6, colours: [WARM, COOL], photoAt: 80 });
    const cured = walk(true, { heightFt: 6, colours: [WARM, COOL], photoAt: 80 });
    expect([cured.end.made, cured.end.scaled]).toEqual([1, 2]);
    expect([cured.after.made, cured.after.scaled]).toEqual([2, 2]);
    expect(same(today.after.picture, cured.after.picture)).toBe(true);
    expect(cured.told).toEqual(today.told);
  });
});

describe('everywhere else the far light is made whole as it stands today, to the bit (decision (1721), point 3)', () => {
  const asToday = (ask: Ask): Walk => {
    const today = walk(false, ask);
    const cured = walk(true, ask);
    expect(cured.after.scaled).toBe(0);
    expect([cured.press.made, cured.middle.made, cured.end.made, cured.after.made]).toEqual([today.press.made, today.middle.made, today.end.made, today.after.made]);
    expect(cured.told).toEqual(today.told);
    for (const at of SHOTS) expect(same(today[at].picture, cured[at].picture)).toBe(true);
    return today;
  };

  it('a strand of several colours, coming or going', () => {
    expect(asToday({ heightFt: 6, colours: [WARM, MULTI] }).after.made).toBe(3);
    expect(asToday({ heightFt: 6, colours: [MULTI, WARM] }).after.made).toBe(3);
  });

  it('another count of lamps, in the same colour and in another', () => {
    expect(asToday({ heightFt: 6, colours: [WARM, WARM], counts: [800, 600] }).after.made).toBeGreaterThanOrEqual(2);
    expect(asToday({ heightFt: 6, colours: [WARM, COOL], counts: [800, 600] }).after.made).toBeGreaterThanOrEqual(2);
  });

  it('lamps that stand at other levels than at the making: Sparkle, Twinkle and Chase', () => {
    for (const motion of ['sparkle', 'twinkle', 'chase']) expect(asToday({ heightFt: 6, colours: [WARM, COOL], motion }).after.made).toBeGreaterThanOrEqual(3);
  });
});
