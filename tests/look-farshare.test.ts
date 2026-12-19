// The far light's share while it waits (decision (1729), point 3; lookSettings.ts, the word farshare; pool.ts,
// told). Start over is played as a theme: on the one tree of the release page the strand that hangs stays while
// the opening's strand climbs past it. Where the two are of one lamp colour and of other counts the far light
// that stands waits, and without the word it is cut to the two strands' share though its picture holds one
// strand: a dip. Held here: the word is a trial and a word of the word all; without it the dip is as it was; with
// it the far light stands at its own level from the press to the landing, lands in the same frame with the same
// picture, and steps no more than without it; a kept frame, a colour change and the page's own change of the
// count are as without the word, to the bit; and the word farslice holds the share with or without it.
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookFromAddress, lookLeftOut, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { farPassShare, poolOf, setFarClock } from '../src/world/lights/pool';
import { setColours } from '../src/world/lights/standin';
import { BULB_FLOATS, windStrand } from '../src/world/lights/strand';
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
const MULTI: Colour = ['multi', ''];

interface Frame {
  picture: Uint16Array;
  /** The far light's scale as the shaders are told it (with the share of two passing strands in it). */
  scale: number;
  /** All the pool tells the shaders of the far light: scale and cut, box, rule, and the share a needle takes. */
  told: number[];
  made: number;
  /** How many strands the pool holds in this frame. */
  held: number;
  n: readonly [number, number, number];
  min: readonly [number, number, number];
}
interface Walk {
  frames: Frame[];
  /** The frame of the press, the first frame both strands are held in, and the first the old one is gone in. */
  press: number;
  joins: number;
  end: number;
  /** The places of the lamps of the strand before the press: x y z and its share of the strand, a lamp. */
  places: Float32Array;
}
interface Ask {
  from: Colour;
  to: Colour;
  motion?: string;
  counts: readonly [number, number];
  /** True: the level that reads no lamp of its own (Low). */
  low?: boolean;
  /**
   * How the page plays the change. 'startOver': a theme on the tree that stands (src/scenes/transitions.ts,
   * THEME_BEGINS): the old strand alone until 0.10 s, then the new one climbs past it until 0.26 s. 'colour': the
   * new colours race up from the press for 0.75 s. 'plain': the old strand goes and the new one comes in one frame.
   */
  play: 'startOver' | 'colour' | 'plain';
  /** False: every frame is a kept one (a film frame, a still). */
  live?: boolean;
  /** A frame, counted from the press, that is drawn as a kept one on a live page: a photo. */
  photoAt?: number;
  /** True: the word farslice is on too. */
  slice?: boolean;
}
const BEFORE = 20;
const AFTER = 80;
const LINE = { startOver: [0.1, 0.26], colour: [0, 0.75], plain: [0, 0] } as const;
const clamp01 = (x: number): number => (x >= 1 ? 1 : x > 0 ? x : 0);

/** A change as the page plays it, 60 frames a second by the far light's own clock. `word`: the word farshare; every other word of the word all is on. */
const walk = (word: boolean, ask: Ask): Walk => {
  setLook('fraser', true);
  setLook('lights', true);
  for (const w of LOOK_WITH_ALL) setLook(w, true);
  setLook('farshare', word);
  setLook('farslice', ask.slice === true);
  let now = 5000;
  setFarClock(() => now);
  const tree = growTree('fraser', 7.5, SEED);
  const pool = poolOf(tree);
  if (ask.low) pool.setDetail(0);
  const first = windStrand(tree, ask.counts[0], SEED);
  const build = (c: Colour, count: number) => buildBulbs(tree, count === first.count ? first : windStrand(tree, count, SEED), 'micro', setColours(c[0], c[1]));
  const u = pool.uniforms;
  const frames: Frame[] = [];
  const strands: ReturnType<typeof buildBulbs>[] = [];
  let press = -1;
  const draw = (): void => {
    const f = frames.length;
    const kept = ask.live === false || (press >= 0 && f - press === ask.photoAt);
    for (const s of strands) {
      s.setWhole?.(kept);
      s.setTime(f / 60, ask.motion ?? 'steady', 1);
    }
    pool.sync();
    frames.push({ picture: u.tBulbFar.value.image.data as Uint16Array, scale: u.uBulbFar.value.x, told: [...u.uBulbFar.value.toArray(), ...u.uFarMin.value.toArray(), ...u.uFarInv.value.toArray(), ...u.uFarShape.value.toArray(), ...u.uBulbWarm.value.toArray()], made: pool.far.made, held: strands.length, n: pool.far.cells, min: [u.uFarMin.value.x, u.uFarMin.value.y, u.uFarMin.value.z] });
    now += 16.7;
  };
  let old: ReturnType<typeof buildBulbs> | null = build(ask.from, ask.counts[0]);
  strands.push(old);
  for (let i = 0; i < BEFORE; i += 1) draw();
  press = frames.length;
  let next: ReturnType<typeof buildBulbs> | null = null;
  let joins = -1;
  let end = -1;
  const [from, to] = LINE[ask.play];
  for (let i = 0; i < AFTER; i += 1) {
    const t = i / 60;
    const come = to > from ? clamp01((t - from) / (to - from)) : 1;
    if (old && come >= 1) {
      strands.splice(strands.indexOf(old), 1);
      old.dispose();
      old = null;
      end = frames.length;
    }
    if (!next && come > 0) {
      next = build(ask.to, ask.counts[1]);
      strands.push(next);
      joins = frames.length;
    }
    if (next) next.setShown(0, come);
    if (old) old.setShown(come, 1);
    draw();
  }
  next?.dispose();
  return { frames, press, joins, end, places: first.bulbs };
};

const same = (a: Uint16Array, b: Uint16Array): boolean => a.length === b.length && Buffer.compare(Buffer.from(a.buffer, a.byteOffset, a.byteLength), Buffer.from(b.buffer, b.byteOffset, b.byteLength)) === 0;
const brightest = (p: Uint16Array): number => {
  let most = 0;
  for (let o = 0; o < p.length; o += 4) for (let c = 0; c < 3; c += 1) most = Math.max(most, THREE.DataUtils.fromHalfFloat(p[o + c]!));
  return most;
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
 * The largest step of the far light a visitor sees (its picture times its scale) from one frame to the next, from
 * the frame before the press to the walk's end, at the places of the lamps that hung before the press, in parts
 * of 1/255 of the brightest cell shown in the frame before the press (decision (1725), point 5c).
 */
const largestStep = (w: Walk): { step: number; at: number } => {
  const before = w.frames[w.press - 1]!;
  const most = brightest(before.picture) * before.scale;
  let step = 0;
  let at = -1;
  let a = atPlaces(before, w.places);
  for (let f = w.press; f < w.frames.length; f += 1) {
    const b = atPlaces(w.frames[f]!, w.places);
    let d = 0;
    for (let i = 0; i < a.length; i += 1) d = Math.max(d, Math.abs(a[i]! - b[i]!));
    if (d > step) {
      step = d;
      at = f;
    }
    a = b;
  }
  return { step: (step / most) * 255, at: at - w.press };
};
/** The frames, counted from the press, at which another picture stands than in the frame before. */
const lands = (w: Walk): number[] => {
  const at: number[] = [];
  for (let f = 1; f < w.frames.length; f += 1) if (w.frames[f]!.picture !== w.frames[f - 1]!.picture) at.push(f - w.press);
  return at;
};
/** Whether two walks show the same far light in a frame, to the bit: the picture and all the shaders are told. */
const alike = (a: Walk, b: Walk, f: number): boolean => same(a.frames[f]!.picture, b.frames[f]!.picture) && a.frames[f]!.told.every((v, i) => v === b.frames[f]!.told[i]) && a.frames[f]!.made === b.frames[f]!.made;
const REST = Math.ceil(lookSettings.lights.farRest.ms / 16.7);

describe('the word farshare', () => {
  it('is a trial word, off from the start, not kept, and a word of the word all; all less the word takes it off', () => {
    expect(LOOK_TRIALS).toContain('farshare');
    expect(LOOK_KEPT).not.toContain('farshare');
    expect(LOOK_WITH_ALL).toContain('farshare');
    expect(lookOn('farshare')).toBe(false);
    expect(lookAsked(['all'])).toContain('farshare');
    expect(lookLeftOut(['all', '-farshare'])).toEqual(['farshare']);
    lookFromAddress('?look=all');
    expect(lookOn('farshare')).toBe(true);
    lookFromAddress('?look=all,-farshare');
    expect(lookOn('farshare')).toBe(false);
  });
});

describe('Start over after a change of the count: two strands of one lamp colour and other counts pass on the tree that stands (decision (1729), point 3)', () => {
  for (const low of [false, true]) {
    for (const counts of [[600, 800], [800, 600]] as const) {
      it(`${low ? 'Low' : 'High'}, ${counts[0]} lamps set and the opening's ${counts[1]} coming: without the word the far light is cut to the two strands' share while both hang; with it the far light stands at its own level from the press to the landing, lands in the same frame with the same picture and steps no more`, () => {
        const ask: Ask = { from: WARM, to: WARM, counts, low, play: 'startOver' };
        const today = walk(false, ask);
        const w = walk(true, ask);
        // The walk is the page's: the old strand alone for 0.10 s, both for 0.16 s, the new one alone after.
        expect([today.joins - today.press, today.end - today.press]).toEqual([7, 16]);
        expect([w.joins, w.end]).toEqual([today.joins, today.end]);
        const before = today.frames[today.press - 1]!;
        const landing = today.end + REST;
        expect(lands(today)).toEqual([landing - today.press]);
        expect(lands(w)).toEqual([landing - w.press]);
        // Without the word (as it was): the picture that waits holds one strand and is cut to the share of two.
        const share = farPassShare([...counts], false);
        expect(share).toBeLessThan(0.6);
        for (let f = today.press; f < landing; f += 1) {
          const two = f >= today.joins && f < today.end;
          expect(today.frames[f]!.picture).toBe(before.picture);
          expect(today.frames[f]!.held).toBe(two ? 2 : 1);
          expect(Math.abs(today.frames[f]!.scale - before.scale * (two ? share : 1))).toBeLessThan(1e-9);
        }
        // With the word: the picture that stood, at its own level, in every frame to the landing.
        const stood = w.frames[w.press - 1]!;
        expect(same(stood.picture, before.picture)).toBe(true);
        expect(stood.told).toEqual(before.told);
        for (let f = w.press; f < landing; f += 1) {
          expect(w.frames[f]!.picture).toBe(stood.picture);
          expect(w.frames[f]!.scale).toBe(stood.scale);
        }
        // Outside the frames both strands hang in, the word changes nothing: every frame to the bit.
        for (let f = 0; f < w.frames.length; f += 1) if (f < w.joins || f >= w.end) expect(alike(w, today, f), `frame ${f - w.press}`).toBe(true);
        expect(w.frames[w.frames.length - 1]!.made).toBe(2);
        // The largest step a visitor sees is no more than without the word.
        expect(largestStep(w).step).toBeLessThanOrEqual(largestStep(today).step);
      });
    }
  }

  it('the word farslice holds the share with the word farshare or without it: the same far light in every frame', () => {
    const ask: Ask = { from: WARM, to: WARM, counts: [600, 800], play: 'startOver', slice: true };
    const off = walk(false, ask);
    const on = walk(true, ask);
    for (let f = 0; f < on.frames.length; f += 1) expect(alike(on, off, f), `frame ${f - on.press}`).toBe(true);
    for (let f = on.press; f < on.press + 20; f += 1) expect(on.frames[f]!.scale).toBe(on.frames[on.press - 1]!.scale);
  });
});

describe('a kept frame is as without the word, to the bit (decision (1729), point 3a)', () => {
  it('Start over after a change of the count in kept frames (a film frame, a still): every frame as without the word', () => {
    for (const low of [false, true]) {
      const ask: Ask = { from: WARM, to: WARM, counts: [600, 800], low, play: 'startOver', live: false };
      const off = walk(false, ask);
      const on = walk(true, ask);
      for (let f = 0; f < on.frames.length; f += 1) expect(alike(on, off, f), `frame ${f - on.press}`).toBe(true);
      // A kept frame never waits: the far light is made as the strands change, and no share of two is taken.
      expect(on.frames[on.joins]!.made).toBe(2);
      expect(on.frames[on.end]!.made).toBe(3);
    }
  });

  it('a photo taken while both strands hang (a kept frame on the live page): that frame is as without the word, and the picture of both that it leaves keeps the share of both while it waits', () => {
    const ask: Ask = { from: WARM, to: WARM, counts: [800, 600], play: 'startOver', photoAt: 10 };
    const off = walk(false, ask);
    const on = walk(true, ask);
    const photo = on.press + 10;
    expect(on.frames[photo]!.held).toBe(2);
    expect(on.frames[photo]!.made).toBe(2);
    // The photo, and every live frame after it while both strands hang: as without the word, to the bit.
    for (let f = photo; f < on.end; f += 1) expect(alike(on, off, f), `frame ${f - on.press}`).toBe(true);
    // The old strand gone, the picture of both waits for the new strand's own. With the word it keeps the
    // share of the two strands it holds; without it, it was shown whole for the rest: both strands' light at once.
    const landing = on.end + REST;
    const share = farPassShare([800, 600], false);
    for (let f = on.end; f < landing; f += 1) {
      expect(on.frames[f]!.picture).toBe(on.frames[on.end - 1]!.picture);
      expect(on.frames[f]!.scale).toBe(on.frames[on.end - 1]!.scale);
      expect(Math.abs(off.frames[f]!.scale * share - on.frames[f]!.scale)).toBeLessThan(1e-9);
    }
    for (let f = landing; f < on.frames.length; f += 1) expect(alike(on, off, f), `frame ${f - on.press}`).toBe(true);
    expect(largestStep(on).step).toBeLessThanOrEqual(largestStep(off).step);
  });
});

describe('nothing else moves with the word', () => {
  it('a colour change (Sparkle from warm to cool, a strand of several colours coming on Steady): every frame as without the word, to the bit', () => {
    for (const ask of [{ from: WARM, to: COOL, motion: 'sparkle' }, { from: WARM, to: MULTI }] as const) {
      const off = walk(false, { ...ask, counts: [800, 800], play: 'colour' });
      const on = walk(true, { ...ask, counts: [800, 800], play: 'colour' });
      for (let f = 0; f < on.frames.length; f += 1) expect(alike(on, off, f), `frame ${f - on.press}`).toBe(true);
    }
  });

  it('the page\'s own change of the count (one frame, one strand held), at High and at Low: every frame as without the word, to the bit', () => {
    for (const low of [false, true]) {
      const ask: Ask = { from: WARM, to: WARM, counts: [800, 600], low, play: 'plain' };
      const off = walk(false, ask);
      const on = walk(true, ask);
      expect(lands(on)).toEqual([REST]);
      for (let f = 0; f < on.frames.length; f += 1) expect(alike(on, off, f), `frame ${f - on.press}`).toBe(true);
    }
  });
});
