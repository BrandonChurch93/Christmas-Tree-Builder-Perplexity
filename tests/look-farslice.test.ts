// The far light made in slices (decision (1725); lookSettings.ts, the word farslice; pool.ts, farSliced). What the
// word farscale leaves (a colour press on Sparkle, a strand of several colours, another count) still makes the
// far light whole in one long frame. Held here: the word is a trial, off and outside the word all, and with it off
// nothing is sliced; farLight cut in three is farLight to the bit; with the word, on a frame of the live page, no
// frame adds more lamps than its number, the picture that stood stands meanwhile at its own level and its own
// share of two passing strands, the new one lands in a frame of its own and steps no more than twice today's
// step, a strand's own picture stands at once as the strand before it goes; a kept frame drops what is half made
// and is made whole as today, to the bit; where farscale rescales nothing is sliced.
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { farAdd, farBegin, farEnd, farLight, poolOf, setFarClock } from '../src/world/lights/pool';
import { setColours } from '../src/world/lights/standin';
import { BULB_FLOATS, windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;
const SLICE = lookSettings.lights.farSlice;

afterEach(() => {
  vi.unstubAllGlobals();
  setFarClock(typeof performance !== 'undefined' && typeof performance.now === 'function' ? () => performance.now() : null);
  for (const word of ['fraser', 'lights'] as const) setLook(word, false);
  // What an address switched on goes off again; the words on from the start stay as they are.
  for (const word of LOOK_TRIALS) if (!LOOK_KEPT.includes(word)) setLook(word, false);
});

/** A colour of the panel: a set's name, or a colour of the visitor's own. */
type Colour = readonly [set: string, custom: string];
const WARM: Colour = ['warm', ''];
const COOL: Colour = ['cool', ''];
const MULTI: Colour = ['multi', ''];

/** One frame of a walk: what the pool tells of its far light after the frame's asking. */
interface Frame {
  picture: Uint16Array;
  /** The far light's scale as the shaders are told it (with the share of two passing strands in it). */
  scale: number;
  /** All the pool tells the shaders of the far light: scale and cut, box, rule. */
  told: number[];
  made: number;
  scaled: number;
  sliced: number;
  added: number;
  slicing: boolean;
  /** The picture's cells along x, y and z, and the corner of its box. */
  n: readonly [number, number, number];
  min: readonly [number, number, number];
  ms: number;
}
interface Walk {
  frames: Frame[];
  /** The frame of the press (the new strand joins) and the frame the change ends in (the old one is gone). */
  press: number;
  end: number;
  /** The places of the lamps of the strand before the press: x y z and its share of the strand, a lamp. */
  places: Float32Array;
}
interface Ask {
  heightFt?: number;
  from: Colour;
  to: Colour;
  motion?: string;
  /** The count of the strand before and after; left out, 800 and 800. */
  counts?: readonly [number, number];
  /** False: every frame is a kept one (a film frame, a still). */
  live?: boolean;
  /** True: the level that reads no lamp of its own (Low). */
  low?: boolean;
  /** A frame, counted from the first, that is drawn as a kept one on a live page: a photo. */
  photoAt?: number;
  /** How many times a frame asks the pool: a tree's parts ask in turn. Left out, once. */
  asks?: number;
  /** False: the word farscale is off too. */
  scale?: boolean;
  /** The frames the line takes to run up; left out, the page's 45 at 60 frames a second. */
  change?: number;
  /**
   * True: no line. The old strand goes and the new one comes in one and the same frame, as the page changes the
   * count of lamps alone (src/scenes/transitions.ts: a change of kind plain shows at once): one strand is held.
   */
  plain?: boolean;
}
const BEFORE = 20;
const CHANGE = 45;
const AFTER = 70;

/**
 * A colour change as the page makes it (src/scenes/blockout.ts, rows 1049 to 1070): the new strand is built and
 * joins the pool, the line runs up over 45 frames, the old strand is disposed. The far light's clock is the
 * page's, 16.7 ms a frame. `word`: the word farslice; every word of the word all is on beside it.
 */
const walk = (word: boolean, ask: Ask): Walk => {
  setLook('fraser', true);
  setLook('lights', true);
  for (const w of LOOK_WITH_ALL) setLook(w, true);
  if (ask.scale === false) setLook('farscale', false);
  setLook('farslice', word);
  let now = 5000;
  setFarClock(() => now);
  const live = ask.live !== false;
  const motion = ask.motion ?? 'steady';
  const tree = growTree('fraser', ask.heightFt ?? 7.5, SEED);
  const pool = poolOf(tree);
  if (ask.low) pool.setDetail(0);
  const first = windStrand(tree, (ask.counts ?? [800, 800])[0], SEED);
  const build = (c: Colour, count: number) => buildBulbs(tree, count === first.count ? first : windStrand(tree, count, SEED), 'micro', setColours(c[0], c[1]));
  const u = pool.uniforms;
  const frames: Frame[] = [];
  const strands: ReturnType<typeof buildBulbs>[] = [];
  const draw = (): void => {
    const f = frames.length;
    const kept = !live || f === ask.photoAt;
    const t = performance.now();
    for (const s of strands) {
      s.setWhole?.(kept);
      s.setTime(f / 60, motion, 1);
    }
    for (let i = 0; i < (ask.asks ?? 1); i += 1) pool.sync();
    const ms = performance.now() - t;
    const far = pool.far;
    frames.push({ picture: u.tBulbFar.value.image.data as Uint16Array, scale: u.uBulbFar.value.x, told: [...u.uBulbFar.value.toArray(), ...u.uFarMin.value.toArray(), ...u.uFarInv.value.toArray(), ...u.uFarShape.value.toArray()], made: far.made, scaled: far.scaled, sliced: far.sliced, added: far.added, slicing: far.slicing, n: far.cells, min: [u.uFarMin.value.x, u.uFarMin.value.y, u.uFarMin.value.z], ms });
    now += 16.7;
  };
  const counts = ask.counts ?? [800, 800];
  let old = build(ask.from, counts[0]);
  strands.push(old);
  for (let i = 0; i < BEFORE; i += 1) draw();
  const press = frames.length;
  if (ask.plain) {
    strands.splice(strands.indexOf(old), 1);
    old.dispose();
    old = build(ask.to, counts[1]);
    strands.push(old);
    for (let i = 0; i < CHANGE + AFTER; i += 1) draw();
    old.dispose();
    return { frames, press, end: press, places: first.bulbs };
  }
  const next = build(ask.to, counts[1]);
  strands.push(next);
  const change = ask.change ?? CHANGE;
  for (let k = 0; k <= change; k += 1) {
    next.setShown(0, k / change);
    old.setShown(k / change, 1);
    draw();
  }
  strands.splice(strands.indexOf(old), 1);
  old.dispose();
  old = next;
  const end = frames.length;
  for (let i = 0; i < AFTER; i += 1) draw();
  old.dispose();
  return { frames, press, end, places: first.bulbs };
};

const same = (a: Uint16Array, b: Uint16Array): boolean => a.length === b.length && Buffer.compare(Buffer.from(a.buffer, a.byteOffset, a.byteLength), Buffer.from(b.buffer, b.byteOffset, b.byteLength)) === 0;
const BRIGHTEST = new WeakMap<Uint16Array, number>();
const brightest = (p: Uint16Array): number => {
  let most = BRIGHTEST.get(p);
  if (most === undefined) {
    most = 0;
    for (let o = 0; o < p.length; o += 4) for (let c = 0; c < 3; c += 1) most = Math.max(most, THREE.DataUtils.fromHalfFloat(p[o + c]!));
    BRIGHTEST.set(p, most);
  }
  return most;
};
/** The worst difference of two pictures, each times its scale, cell by cell. */
const apart = (a: Uint16Array, b: Uint16Array, scaleA = 1, scaleB = 1): number => {
  if (a === b) return brightest(a) * Math.abs(scaleA - scaleB);
  expect(b.length).toBe(a.length);
  let worst = 0;
  for (let o = 0; o < a.length; o += 4) for (let c = 0; c < 3; c += 1) worst = Math.max(worst, Math.abs(THREE.DataUtils.fromHalfFloat(a[o + c]!) * scaleA - THREE.DataUtils.fromHalfFloat(b[o + c]!) * scaleB));
  return worst;
};
/** The far light a frame shows at the lamps' places: the cell each place lies in, times the scale. */
const atPlaces = (f: Frame, places: Float32Array): Float32Array => {
  const cell = lookSettings.lights.far.cell;
  const out = new Float32Array((places.length / BULB_FLOATS) * 3);
  for (let i = 0; i < places.length / BULB_FLOATS; i += 1) {
    const at = [0, 0, 0];
    for (let a = 0; a < 3; a += 1) at[a] = Math.min(f.n[a]! - 1, Math.max(0, Math.floor((places[i * BULB_FLOATS + a]! - f.min[a]!) / cell)));
    const o = (at[0]! + f.n[0] * (at[1]! + f.n[1] * at[2]!)) * 4;
    for (let c = 0; c < 3; c += 1) out[i * 3 + c] = THREE.DataUtils.fromHalfFloat(f.picture[o + c]!) * f.scale;
  }
  return out;
};
/**
 * What the page shows of the far light is its picture times its scale. The largest step from one frame to the
 * next, from the frame before the press to the walk's end, in parts of 1/255 of the brightest cell shown in the
 * frame before the press: of any cell, where the two frames' pictures lie in one box; where the box changes
 * (another count of lamps), of the cells the lamps of the strand before the press lie in.
 */
const largestStep = (w: Walk): { step: number; at: number } => {
  const before = w.frames[w.press - 1]!;
  const most = brightest(before.picture) * before.scale;
  let step = 0;
  let at = -1;
  for (let f = w.press; f < w.frames.length; f += 1) {
    const a = w.frames[f - 1]!;
    const b = w.frames[f]!;
    let d = 0;
    if (a.n.every((v, i) => v === b.n[i]) && a.min.every((v, i) => v === b.min[i])) d = apart(a.picture, b.picture, a.scale, b.scale);
    else {
      const pa = atPlaces(a, w.places);
      const pb = atPlaces(b, w.places);
      for (let i = 0; i < pa.length; i += 1) d = Math.max(d, Math.abs(pa[i]! - pb[i]!));
    }
    if (d > step) {
      step = d;
      at = f;
    }
  }
  return { step: (step / most) * 255, at };
};
/** The frames at which another picture stands than in the frame before. */
const lands = (w: Walk): number[] => {
  const at: number[] = [];
  for (let f = 1; f < w.frames.length; f += 1) if (w.frames[f]!.picture !== w.frames[f - 1]!.picture) at.push(f);
  return at;
};
const addedIn = (w: Walk, f: number): number => w.frames[f]!.added - w.frames[f - 1]!.added;

describe('the word farslice', () => {
  it('is a trial word, off from the start, not kept and outside the word all: all leaves it off, all with the word turns it on', () => {
    expect(LOOK_TRIALS).toContain('farslice');
    expect(LOOK_KEPT).not.toContain('farslice');
    expect(LOOK_WITH_ALL).not.toContain('farslice');
    expect(lookOn('farslice')).toBe(false);
    expect(lookAsked(['all'])).not.toContain('farslice');
    lookFromAddress('?look=all');
    expect(lookOn('farslice')).toBe(false);
    lookFromAddress('?look=all,farslice');
    expect(lookOn('farslice')).toBe(true);
    expect(lookOn('farscale')).toBe(true);
  });

  it('adds 40 lamps a frame where a place reads four lamps of its own and 20 at every other level, and no more', () => {
    expect(SLICE.high).toBe(40);
    expect(SLICE.low).toBe(20);
    expect(SLICE.ms).toBeGreaterThan(0);
    expect(SLICE.ms).toBeLessThanOrEqual(16);
  });
});

describe('farLight cut in three is farLight, to the bit (decision (1725), point 5d)', () => {
  // 300 lamps on a cone, by a count of its own; their light at 0.2 to 1.5.
  const lamps = (count: number): { places: Float32Array; light: Float32Array } => {
    let s = 12345;
    const r = (): number => {
      s = (Math.imul(s, 1103515245) + 12345) >>> 0;
      return s / 4294967296;
    };
    const places = new Float32Array(count * 4);
    const light = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const a = r() * Math.PI * 2;
      const h = r();
      places[i * 4] = Math.cos(a) * (1 - h) * 0.7;
      places[i * 4 + 1] = h * 1.9;
      places[i * 4 + 2] = Math.sin(a) * (1 - h) * 0.7;
      places[i * 4 + 3] = i / count;
      for (let c = 0; c < 3; c += 1) light[i * 3 + c] = 0.2 + r() * 1.3;
    }
    return { places, light };
  };
  const fnv = (d: Uint16Array): number => {
    let h = 2166136261;
    for (let i = 0; i < d.length; i += 1) {
      h ^= d[i]! & 255;
      h = Math.imul(h, 16777619);
      h ^= d[i]! >>> 8;
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };

  it('farLight gives the picture it gave before it was cut (read on 8881ee36), for both kinds of level', () => {
    const { places, light } = lamps(300);
    const F = lookSettings.lights.far;
    const high = farLight(places, light, 300, 0.7, false, F);
    const low = farLight(places, light, 300, 0.7, true, F);
    expect(high.n).toEqual([37, 46, 36]);
    expect(high.data.length).toBe(245088);
    expect(fnv(high.data)).toBe(3999707837);
    expect(fnv(low.data)).toBe(1808113966);
  });

  it('the lamps added in parts, in their order, give farLight\'s picture to the bit', () => {
    const { places, light } = lamps(300);
    const F = lookSettings.lights.far;
    for (const whole of [false, true]) {
      const all = farLight(places, light, 300, 0.7, whole, F);
      for (const part of [7, 20, 40, 300]) {
        const into = farBegin(places, 300, F);
        for (let i = 0; i < 300; i += part) farAdd(into, places, light, i, Math.min(300, i + part), 0.7, whole, F);
        expect(into.min).toEqual(all.min);
        expect(into.n).toEqual(all.n);
        expect(same(farEnd(into), all.data)).toBe(true);
      }
    }
  });
});

describe('with the word off nothing is sliced (decision (1725), point 4)', () => {
  it('Sparkle from one colour to another, a strand of several colours coming and two strands of other counts passing over a line (not the page\'s change of the count, which shows at once): the far light is made whole at the press and as the change ends, and no lamp is added in a slice', () => {
    for (const ask of [{ from: WARM, to: COOL, motion: 'sparkle' }, { from: WARM, to: MULTI }, { from: WARM, to: WARM, counts: [800, 600] }] as const) {
      const w = walk(false, { ...ask, heightFt: 6 });
      const last = w.frames[w.frames.length - 1]!;
      expect([last.made, last.scaled, last.sliced, last.added]).toEqual([3, 0, 0, 0]);
      expect(w.frames.some((f) => f.slicing)).toBe(false);
      expect(w.frames[w.press - 1]!.made).toBe(1);
    }
  });
});

describe('with the word, on the live page (decision (1725), points 5 and 7)', () => {
  for (const low of [false, true]) {
    const number = low ? SLICE.low : SLICE.high;
    const level = low ? 'Low' : 'High';

    it(`${level}, Sparkle from warm to cool: no frame adds more than ${number} lamps, the old picture stands at its own level and share until the new one lands in a frame of its own, and the new strand's own picture stands at once as the old one goes`, () => {
      const today = walk(false, { from: WARM, to: COOL, motion: 'sparkle', low });
      const w = walk(true, { from: WARM, to: COOL, motion: 'sparkle', low });
      const slices = 800 / number;
      const landing = w.press + slices + 1;
      // (a) No long frame: the press adds none, each of the next frames its number, the landing none.
      expect(addedIn(w, w.press)).toBe(0);
      for (let f = w.press + 1; f < landing; f += 1) expect(addedIn(w, f)).toBe(number);
      for (let f = landing; f < w.frames.length; f += 1) expect(addedIn(w, f)).toBe(0);
      expect(w.frames[w.frames.length - 1]!.added).toBe(800);
      // No far light is made whole after the first strand's; today it is, at the press and as the change ends.
      expect(w.frames[w.frames.length - 1]!.made).toBe(1);
      expect(lands(today)).toEqual([today.press, today.end]);
      expect([today.frames[today.press]!.made, today.frames[today.end]!.made]).toEqual([2, 3]);
      // (b) Late by the slices: it lands a frame after the last lamp is in; as the change ends, at once.
      expect(lands(w)).toEqual([landing, w.end]);
      expect(landing).toBeLessThan(w.end);
      expect([w.frames[landing]!.sliced, w.frames[w.end]!.sliced]).toEqual([1, 2]);
      // (f) Until it lands the old picture stands as it stood: its scale with the share of one strand, its box and rule.
      const before = w.frames[w.press - 1]!;
      for (let f = w.press; f < landing; f += 1) {
        expect(w.frames[f]!.slicing).toBe(true);
        expect(w.frames[f]!.picture).toBe(before.picture);
        expect(w.frames[f]!.scale).toBe(before.scale);
        expect(w.frames[f]!.told.slice(4)).toEqual(before.told.slice(4));
      }
      // From the landing the two strands' far light is one strand's (farpass): about half the scale, as today.
      expect(w.frames[landing]!.slicing).toBe(false);
      expect(w.frames[landing]!.scale / before.scale).toBeGreaterThan(0.45);
      expect(w.frames[landing]!.scale / before.scale).toBeLessThan(0.55);
      expect(today.frames[today.press]!.scale / before.scale).toBeGreaterThan(0.45);
      expect(today.frames[today.press]!.scale / before.scale).toBeLessThan(0.55);
      expect(w.frames[landing]!.told.slice(4)).toEqual(today.frames[landing]!.told.slice(4));
      // (c) No jump: the largest step of any cell from frame to frame is no more than twice today's.
      expect(largestStep(w).step).toBeLessThanOrEqual(2 * largestStep(today).step);
    });

    it(`${level}, a strand of several colours coming on Steady: what lands is today's picture of the two strands within 1/255 of its brightest cell, and the picture that stands as the change ends is today's to the bit`, () => {
      const today = walk(false, { from: WARM, to: MULTI, low });
      const w = walk(true, { from: WARM, to: MULTI, low });
      const landing = w.press + 800 / number + 1;
      expect(lands(w)).toEqual([landing, w.end]);
      expect(w.frames[w.frames.length - 1]!.made).toBe(1);
      for (let f = w.press + 1; f < w.frames.length; f += 1) expect(addedIn(w, f)).toBeLessThanOrEqual(number);
      const a = today.frames[landing]!;
      const b = w.frames[landing]!;
      expect(b.told).toEqual(a.told);
      expect(apart(a.picture, b.picture) / brightest(a.picture)).toBeLessThanOrEqual(1 / 255);
      for (let f = w.end; f < w.frames.length; f += 1) {
        expect(w.frames[f]!.told).toEqual(today.frames[f]!.told);
        expect(w.frames[f]!.picture).toBe(w.frames[w.end]!.picture);
      }
      expect(same(w.frames[w.end]!.picture, today.frames[today.end]!.picture)).toBe(true);
      expect(largestStep(w).step).toBeLessThanOrEqual(2 * largestStep(today).step);
    });

    it(`${level}, two strands of other counts passing over a line of 45 frames (not the page's change of the count, which shows at once; a theme's line takes 10 frames): sliced from nothing after the rest, no frame adds more than ${number}, the old picture keeps its own share of the strands meanwhile, and what stands in the end is today's to the bit`, () => {
      const today = walk(false, { from: WARM, to: WARM, counts: [800, 600], low });
      const w = walk(true, { from: WARM, to: WARM, counts: [800, 600], low });
      const last = w.frames[w.frames.length - 1]!;
      expect(last.made).toBe(1);
      expect(last.sliced).toBeGreaterThanOrEqual(1);
      expect(last.slicing).toBe(false);
      for (let f = w.press; f < w.frames.length; f += 1) expect(addedIn(w, f)).toBeLessThanOrEqual(number);
      // (f) While the old picture stands for strands that came since, its scale is not cut to the two strands' share.
      const before = w.frames[w.press - 1]!;
      const first = lands(w)[0]!;
      for (let f = w.press; f < first; f += 1) {
        expect(w.frames[f]!.picture).toBe(before.picture);
        expect(w.frames[f]!.scale).toBe(before.scale);
      }
      expect(same(last.picture, today.frames[today.frames.length - 1]!.picture)).toBe(true);
      expect(last.told).toEqual(today.frames[today.frames.length - 1]!.told);
      expect(largestStep(w).step).toBeLessThanOrEqual(2 * largestStep(today).step);
    });
  }

  // The page's own change of the count (decision (1729), point 2): kind plain, no line. The strand of the old
  // count goes and the strand of the new one comes in one frame; one strand is held, so no share of passing strands
  // is in play; the far light that stands is kept through the rest (lookSettings.lights.farRest) at its own level.
  for (const low of [false, true]) {
    const number = low ? SLICE.low : SLICE.high;
    const level = low ? 'Low' : 'High';
    const REST = Math.ceil(lookSettings.lights.farRest.ms / 16.7);
    for (const counts of [[800, 600], [600, 800]] as const) {
      it(`${level}, the page's own change of the count, ${counts[0]} to ${counts[1]} in one frame: the far light stands at its own level to the landing, with the word off as today (made whole as the rest ends), with the word on sliced after the rest with no frame over ${number} lamps, the same picture in the end and no larger step`, () => {
        const today = walk(false, { from: WARM, to: WARM, counts, low, plain: true });
        const back = walk(false, { from: WARM, to: WARM, counts: [counts[1], counts[0]], low, plain: true });
        const w = walk(true, { from: WARM, to: WARM, counts, low, plain: true });
        // The word off: the old picture at its own scale through the rest, then the new strand's, made whole in
        // one frame: the picture a strand of that count gets when it is the first on the tree, to the bit.
        const before = today.frames[today.press - 1]!;
        for (let f = today.press; f < today.press + REST; f += 1) {
          expect(today.frames[f]!.picture).toBe(before.picture);
          expect(today.frames[f]!.scale).toBe(before.scale);
        }
        expect(lands(today)).toEqual([today.press + REST]);
        const last = today.frames[today.frames.length - 1]!;
        expect([last.made, last.scaled, last.sliced, last.added]).toEqual([2, 0, 0, 0]);
        expect(today.frames.some((f) => f.slicing)).toBe(false);
        const fresh = back.frames[back.press - 1]!;
        expect(same(last.picture, fresh.picture)).toBe(true);
        expect(last.told).toEqual(fresh.told);
        // The word on: the old picture at its own scale until the new one lands, in a frame of its own after
        // the rest and the slices; what stands then is today's to the bit.
        const landing = w.press + REST + Math.ceil(counts[1] / number) + 1;
        const stood = w.frames[w.press - 1]!;
        expect(same(stood.picture, before.picture)).toBe(true);
        expect(stood.scale).toBe(before.scale);
        for (let f = w.press; f < landing; f += 1) {
          expect(w.frames[f]!.picture).toBe(stood.picture);
          expect(w.frames[f]!.scale).toBe(stood.scale);
        }
        expect(lands(w)).toEqual([landing]);
        for (let f = w.press; f < w.frames.length; f += 1) expect(addedIn(w, f)).toBeLessThanOrEqual(number);
        const end = w.frames[w.frames.length - 1]!;
        expect([end.made, end.scaled, end.sliced, end.added, end.slicing]).toEqual([1, 0, 1, counts[1], false]);
        expect(same(end.picture, last.picture)).toBe(true);
        expect(end.told).toEqual(last.told);
        expect(largestStep(w).step).toBeLessThanOrEqual(largestStep(today).step);
      });
    }
  }

  it('a change shorter than the slices (22 frames, a page at 30 frames a second, at Low): the old picture stands until the new strand\'s own lands alone, and that one step is today\'s two steps in one, twice today\'s largest and no more', () => {
    for (const ask of [{ from: WARM, to: COOL, motion: 'sparkle' }, { from: WARM, to: MULTI }] as const) {
      const today = walk(false, { ...ask, low: true, change: 22 });
      const w = walk(true, { ...ask, low: true, change: 22 });
      const landing = w.press + 800 / SLICE.low + 1;
      expect(w.end).toBeLessThan(landing);
      expect(lands(w)).toEqual([landing]);
      const last = w.frames[w.frames.length - 1]!;
      expect([last.made, last.sliced, last.added]).toEqual([1, 1, 800]);
      for (let f = w.press; f < landing; f += 1) expect(w.frames[f]!.scale).toBe(w.frames[w.press - 1]!.scale);
      expect(lands(today)).toEqual([today.press, today.end]);
      const ratio = largestStep(w).step / largestStep(today).step;
      expect(ratio).toBeGreaterThan(1);
      expect(ratio).toBeLessThan(2.01);
    }
  });

  it('a frame adds lamps once however many of the tree\'s parts ask the pool in it', () => {
    const w = walk(true, { from: WARM, to: COOL, motion: 'sparkle', heightFt: 6, asks: 7 });
    for (let f = w.press; f < w.frames.length; f += 1) expect(addedIn(w, f)).toBeLessThanOrEqual(SLICE.high);
    expect(lands(w)).toEqual([w.press + 800 / SLICE.high + 1, w.end]);
  });

  it('where the page has a frame call the frames are counted by it: no lamp is added twice in a frame, none without a new frame', () => {
    const calls: (() => void)[] = [];
    vi.stubGlobal('requestAnimationFrame', (f: () => void): number => calls.push(f));
    const frame = (): void => {
      for (const f of calls.splice(0)) f();
    };
    setLook('fraser', true);
    setLook('lights', true);
    for (const w of LOOK_WITH_ALL) setLook(w, true);
    setLook('farslice', true);
    let now = 1000;
    setFarClock(() => now);
    const tree = growTree('fraser', 6, SEED);
    const pool = poolOf(tree);
    const strand = windStrand(tree, 800, SEED);
    const old = buildBulbs(tree, strand, 'micro', setColours('warm', ''));
    const t = { n: 0 };
    const ask = (strands: ReturnType<typeof buildBulbs>[]): void => {
      for (const s of strands) {
        s.setWhole?.(false);
        s.setTime(t.n / 60, 'sparkle', 1);
      }
      t.n += 1;
      now += 16.7;
      for (let i = 0; i < 5; i += 1) pool.sync();
    };
    for (let i = 0; i < 5; i += 1) ask([old]);
    const next = buildBulbs(tree, strand, 'micro', setColours('cool', ''));
    ask([old, next]);
    expect(pool.far.slicing).toBe(true);
    expect(pool.far.added).toBe(0);
    // The clock runs on, no frame is called: nothing is added.
    for (let i = 0; i < 3; i += 1) ask([old, next]);
    expect(pool.far.added).toBe(0);
    // A frame is called: one slice, however often the pool is asked after it.
    frame();
    ask([old, next]);
    expect(pool.far.added).toBe(SLICE.high);
    ask([old, next]);
    expect(pool.far.added).toBe(SLICE.high);
    for (let i = 2; i <= 800 / SLICE.high; i += 1) {
      frame();
      ask([old, next]);
      expect(pool.far.added).toBe(SLICE.high * i);
    }
    expect(pool.far.sliced).toBe(0);
    frame();
    ask([old, next]);
    expect([pool.far.sliced, pool.far.slicing, pool.far.made]).toEqual([1, false, 1]);
    // Nothing being made: the frames are counted no further.
    frame();
    frame();
    expect(calls).toHaveLength(0);
    next.dispose();
    old.dispose();
  });
});

describe('a kept frame is made whole as today, to the bit (decision (1725), point 5d)', () => {
  it('a change that falls in kept frames (the pool whole: a film frame, a still) is sliced nowhere: with the word as without it, to the bit', () => {
    for (const ask of [{ from: WARM, to: COOL, motion: 'sparkle' }, { from: WARM, to: MULTI }, { from: WARM, to: WARM, counts: [800, 600] }] as const) {
      const today = walk(false, { ...ask, heightFt: 6, live: false });
      const w = walk(true, { ...ask, heightFt: 6, live: false });
      const last = w.frames[w.frames.length - 1]!;
      expect([last.sliced, last.added, last.scaled]).toEqual([0, 0, 0]);
      expect(last.made).toBeGreaterThanOrEqual(3);
      expect(w.frames.some((f) => f.slicing)).toBe(false);
      for (let f = 0; f < w.frames.length; f += 1) {
        expect(w.frames[f]!.made).toBe(today.frames[f]!.made);
        expect(w.frames[f]!.told).toEqual(today.frames[f]!.told);
        if (f === 0 || w.frames[f]!.picture !== w.frames[f - 1]!.picture) expect(same(w.frames[f]!.picture, today.frames[f]!.picture)).toBe(true);
      }
    }
  });

  it('a kept frame among the slices (the app\'s photo) drops what is half made and makes the far light whole in that frame: today\'s photo to the bit', () => {
    const at = BEFORE + 10;
    const today = walk(false, { from: WARM, to: MULTI, heightFt: 6, photoAt: at });
    const w = walk(true, { from: WARM, to: MULTI, heightFt: 6, photoAt: at });
    expect(w.frames[at - 1]!.slicing).toBe(true);
    expect([w.frames[at - 1]!.made, w.frames[at]!.made, w.frames[at]!.slicing]).toEqual([1, 2, false]);
    expect(addedIn(w, at)).toBe(0);
    expect(same(w.frames[at]!.picture, today.frames[at]!.picture)).toBe(true);
    expect(w.frames[at]!.told).toEqual(today.frames[at]!.told);
    // The frames after it are the live page's again: the picture made whole stands, nothing more is added until the old strand goes.
    for (let f = at + 1; f < w.end; f += 1) {
      expect(addedIn(w, f)).toBe(0);
      expect(w.frames[f]!.picture).toBe(w.frames[at]!.picture);
      expect(w.frames[f]!.told).toEqual(today.frames[f]!.told);
    }
  });

  it('a kept frame that finds a sliced picture standing makes it whole first: today\'s photo to the bit, during the change and after it', () => {
    for (const at of [BEFORE + 30, BEFORE + CHANGE + 15]) {
      const today = walk(false, { from: WARM, to: MULTI, heightFt: 6, photoAt: at });
      const w = walk(true, { from: WARM, to: MULTI, heightFt: 6, photoAt: at });
      expect(w.frames[at - 1]!.sliced).toBeGreaterThanOrEqual(1);
      expect([w.frames[at - 1]!.made, w.frames[at]!.made]).toEqual([1, 2]);
      expect(same(w.frames[at]!.picture, today.frames[at]!.picture)).toBe(true);
      expect(w.frames[at]!.told).toEqual(today.frames[at]!.told);
    }
  });
});

describe('the word farscale stays in front (decision (1725), point 5e)', () => {
  it('where the far light can be rescaled nothing is sliced: Steady from warm to cool with both words is that change with farscale alone, to the bit', () => {
    const alone = walk(false, { from: WARM, to: COOL, heightFt: 6 });
    const w = walk(true, { from: WARM, to: COOL, heightFt: 6 });
    const last = w.frames[w.frames.length - 1]!;
    expect([last.made, last.scaled, last.sliced, last.added]).toEqual([1, 2, 0, 0]);
    expect(w.frames.some((f) => f.slicing)).toBe(false);
    for (let f = 0; f < w.frames.length; f += 1) {
      expect(w.frames[f]!.told).toEqual(alone.frames[f]!.told);
      if (f === 0 || w.frames[f]!.picture !== w.frames[f - 1]!.picture) expect(same(w.frames[f]!.picture, alone.frames[f]!.picture)).toBe(true);
    }
  });

  it('a picture that stood at once as a strand of several colours came alone is one the next rescaling starts from: after it Steady from colour to colour is rescaled again', () => {
    // Warm to several colours is sliced; from several colours the next strand is sliced too, and stands alone
    // as a picture made of one strand: the change after it, one colour to another, finds its ratio.
    setLook('fraser', true);
    setLook('lights', true);
    for (const w of LOOK_WITH_ALL) setLook(w, true);
    setLook('farslice', true);
    let now = 1000;
    setFarClock(() => now);
    const tree = growTree('fraser', 6, SEED);
    const pool = poolOf(tree);
    const strand = windStrand(tree, 800, SEED);
    let n = 0;
    const change = (old: ReturnType<typeof buildBulbs>, to: Colour): ReturnType<typeof buildBulbs> => {
      const next = buildBulbs(tree, strand, 'micro', setColours(to[0], to[1]));
      const draw = (strands: ReturnType<typeof buildBulbs>[]): void => {
        for (const s of strands) {
          s.setWhole?.(false);
          s.setTime(n / 60, 'steady', 1);
        }
        n += 1;
        now += 16.7;
        pool.sync();
      };
      for (let k = 0; k <= CHANGE; k += 1) {
        next.setShown(0, k / CHANGE);
        old.setShown(k / CHANGE, 1);
        draw([old, next]);
      }
      old.dispose();
      for (let i = 0; i < 5; i += 1) draw([next]);
      return next;
    };
    let lamps = buildBulbs(tree, strand, 'micro', setColours('warm', ''));
    lamps.setWhole?.(false);
    lamps.setTime(0, 'steady', 1);
    pool.sync();
    lamps = change(lamps, MULTI);
    expect([pool.far.made, pool.far.scaled, pool.far.sliced]).toEqual([1, 0, 2]);
    lamps = change(lamps, COOL);
    expect([pool.far.made, pool.far.scaled, pool.far.sliced]).toEqual([1, 0, 4]);
    lamps = change(lamps, WARM);
    expect([pool.far.made, pool.far.scaled, pool.far.sliced, pool.far.added]).toEqual([1, 2, 4, 1600]);
    lamps.dispose();
  });
});
