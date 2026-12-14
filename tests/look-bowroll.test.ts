// The look word `bowroll` (decision (224), point 4, the blade's second drawing): each needle bows and rolls by its
// own amount, on the blade's first drawing. A trial, off; it works only with the words `needle` and `blade`. Seen
// before it on T1c's close branch tip beside our spray: T1c's needles each bow their own way and show more or less
// of their breadth; ours all took one bow and nearly one facing, so a shoot read as a comb cut from one mould.
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { KIND_NEEDLE, makeTwig, shootLean, shootPicture, shootSideFacings, type TwigModel } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const N = F.needleMake;
const W = F.bowMake;
const SEED = F.modelSeed;
/** The twig of one shoot alone: it lies along y from the model's foot. */
const PLAIN = F.variants;
const LEVELS = [0, 1, 2, 3] as const;
/** The corners of a full needle with the word blade: five rings of six and the two of its end. */
const EACH = 32;

afterEach(() => {
  for (const word of ['needle', 'blade', 'bowroll'] as const) setLook(word, false);
});

type V3 = [number, number, number];
const at = (a: Float32Array, i: number): V3 => [a[i * 3]!, a[i * 3 + 1]!, a[i * 3 + 2]!];
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sorted = (list: number[]): number[] => [...list].sort((a, b) => a - b);
const share = (list: number[], q: number): number => sorted(list)[Math.min(list.length - 1, Math.floor(list.length * q))]!;
const middle = (list: number[]): number => share(list, 0.5);

interface Needle {
  /** The middle of each ring from the foot to the last, and the end. */
  line: V3[];
  /** From one edge to the other at each ring. */
  across: V3[];
  /** How far it leans off its shoot as it leaves its foot, in degrees. */
  lean: number;
  /** Where its foot stands on the shoot, 0 to 1. */
  foot: number;
}

const fullNeedles = (t: TwigModel): Needle[] => {
  const out: Needle[] = [];
  const first = t.kind.indexOf(KIND_NEEDLE);
  const last = t.kind.lastIndexOf(KIND_NEEDLE);
  expect((last + 1 - first) % EACH).toBe(0);
  for (let i = first; i <= last; i += EACH) {
    const line: V3[] = [];
    const across: V3[] = [];
    for (let r = 0; r < 5; r += 1) {
      // The first and the fourth corner of a ring are its two edges.
      const a = at(t.position, i + r * 6);
      const b = at(t.position, i + r * 6 + 3);
      line.push(mid(a, b));
      across.push(sub(b, a));
    }
    line.push(at(t.position, i + 30));
    const foot = line[0]!;
    const lean = (Math.acos((line[1]![1] - foot[1]) / far(line[1]!, foot)) * 180) / Math.PI;
    out.push({ line, across, lean, foot: foot[1] / F.shootLength });
  }
  return out;
};

/** How far the needle's third ring stands off the straight line from its foot to its end, over that line's length. */
const offLine = (n: Needle): V3 => {
  const foot = n.line[0]!;
  const chord = sub(n.line[5]!, foot);
  const long = Math.hypot(...chord);
  const to = sub(n.line[2]!, foot);
  const t = dot(to, chord) / (long * long);
  return [(to[0] - chord[0] * t) / long, (to[1] - chord[1] * t) / long, (to[2] - chord[2] * t) / long];
};

const digest = (values: ArrayLike<number>): number => {
  let h = 2166136261;
  const bytes = new Uint8Array(new Float32Array(values).buffer);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
};
const whole = (t: TwigModel): number[] => [digest(t.position), digest(t.normal), digest(t.axis), digest(t.needle), digest(t.kind), digest(t.foot), digest(t.index)];
const twigs = (): number[][][] => LEVELS.map((level) => [PLAIN, 0, 1].map((variant) => whole(makeTwig(level, variant, SEED))));

describe("each needle's own bow and roll stand behind the word bowroll", () => {
  it('is a trial word that is off, on by its own name alone', () => {
    expect(LOOK_TRIALS).toContain('bowroll');
    expect(LOOK_KEPT).not.toContain('bowroll');
    expect(LOOK_WITH_ALL).not.toContain('bowroll');
    expect(lookOn('bowroll')).toBe(false);
  });

  it('without the words needle and blade it makes nothing, and with them only the near levels are made otherwise', () => {
    const before = twigs();
    setLook('bowroll', true);
    expect(twigs()).toEqual(before);
    setLook('needle', true);
    setLook('bowroll', false);
    const needle = twigs();
    setLook('bowroll', true);
    expect(twigs()).toEqual(needle);
    setLook('blade', true);
    setLook('bowroll', false);
    const blade = twigs();
    setLook('bowroll', true);
    const both = twigs();
    for (const level of [0, 1, 3]) expect(both[level]).not.toEqual(blade[level]);
    expect(both[2]).toEqual(blade[2]);
    // The word on and off again leaves no trace.
    setLook('bowroll', false);
    expect(twigs()).toEqual(blade);
  });

  it("costs no needle, no corner and no triangle on any level, and traces the far shoot's pictures from the rolled needles in the sizes they had", () => {
    setLook('needle', true);
    setLook('blade', true);
    const off = LEVELS.map((level) => [PLAIN, 0, 1, 2].map((variant) => makeTwig(level, variant, SEED)));
    const pictures = [shootPicture(SEED), shootLean(SEED)].map((levels) => levels.map((l) => digest(l.data)));
    const sides = JSON.stringify(shootSideFacings(SEED));
    const sizes = [shootPicture(SEED), shootLean(SEED)].map((levels) => levels.map((l) => [l.width, l.height]));
    setLook('bowroll', true);
    for (const level of LEVELS) {
      [PLAIN, 0, 1, 2].forEach((variant, k) => {
        const on = makeTwig(level, variant, SEED);
        const was = off[level]![k]!;
        expect(on.triangles).toBe(was.triangles);
        expect(on.needles).toBe(was.needles);
        expect(on.kind.length).toBe(was.kind.length);
        expect(digest(on.index)).toBe(digest(was.index));
        expect(digest(on.kind)).toBe(digest(was.kind));
      });
    }
    // Step B (decision (236), point 6): the far shoot's pictures are traced from the make the near levels draw,
    // so they move with the word, in the same sizes.
    const traced = [shootPicture(SEED), shootLean(SEED)];
    expect(traced.map((levels) => levels.map((l) => digest(l.data)))).not.toEqual(pictures);
    expect(traced.map((levels) => levels.map((l) => [l.width, l.height]))).toEqual(sizes);
    expect(JSON.stringify(shootSideFacings(SEED))).not.toBe(sides);
  });

  it("keeps drawing 1's bars by the make: every needle its foot, its lean as it leaves the foot, its breadth at every ring", () => {
    setLook('needle', true);
    setLook('blade', true);
    const off = fullNeedles(makeTwig(0, PLAIN, SEED));
    setLook('bowroll', true);
    const on = fullNeedles(makeTwig(0, PLAIN, SEED));
    expect(on.length).toBe(off.length);
    on.forEach((n, i) => {
      const was = off[i]!;
      // The foot's middle where it was.
      expect(far(n.line[0]!, was.line[0]!)).toBeLessThan(1e-6);
      // As broad at every ring: the tip over the middle and the breadth by the make are drawing 1's.
      for (let r = 0; r < 5; r += 1) expect(Math.hypot(...n.across[r]!) / Math.hypot(...was.across[r]!)).toBeCloseTo(1, 3);
      // It leaves its foot as before: the bow grows by the square of the way along, a hundredth at the second ring.
      expect(Math.abs(n.lean - was.lean)).toBeLessThan(1.5);
      // Its length from foot to end is nearly the same: a bow to the side makes the way a little longer.
      const long = far(n.line[5]!, n.line[0]!) / far(was.line[5]!, was.line[0]!);
      expect(long).toBeGreaterThan(0.93);
      expect(long).toBeLessThan(1.07);
    });
    const below = (list: Needle[]): number[] => list.filter((n) => n.foot < N.cup.from - 0.02).map((n) => n.lean);
    expect(middle(below(on))).toBeGreaterThan(45);
    expect(middle(below(on))).toBeLessThan(56);
    expect(Math.abs(middle(below(on)) - middle(below(off)))).toBeLessThan(0.5);
  });

  it('bows each needle by its own amount, to either hand and up or down, where they all bowed one way', () => {
    setLook('needle', true);
    setLook('blade', true);
    const off = fullNeedles(makeTwig(0, PLAIN, SEED));
    setLook('bowroll', true);
    const on = fullNeedles(makeTwig(0, PLAIN, SEED));
    // What the word adds to a needle's middle, off its own line from foot to end, in its length: in the plane of
    // its breadth (to either hand) and out of it.
    const side: number[] = [];
    const out: number[] = [];
    on.forEach((n, i) => {
      const was = off[i]!;
      const more = sub(offLine(n), offLine(was));
      const breadth = n.across[2]!;
      const wide = Math.hypot(...breadth);
      const along = sub(n.line[5]!, n.line[0]!);
      const up = cross(breadth, along);
      side.push(dot(more, breadth) / wide);
      out.push(dot(more, up) / Math.hypot(...up));
    });
    // To either hand and up or down, about as many each way.
    for (const list of [side, out]) {
      const plus = list.filter((v) => v > 0).length / list.length;
      expect(plus).toBeGreaterThan(0.35);
      expect(plus).toBeLessThan(0.65);
    }
    // The middle stands about a quarter of the tip's bow off the line: never more than that, and the tenth and the
    // ninetieth needle well apart: further than the most one needle may bow to one hand. (The third ring is at 0.55
    // of the length, where the square gives 0.2475.)
    expect(Math.max(...side.map(Math.abs))).toBeLessThan(W.side * 0.2475 * 1.15);
    expect(Math.max(...out.map(Math.abs))).toBeLessThan(W.face * 0.2475 * 1.15);
    expect(share(side, 0.9) - share(side, 0.1)).toBeGreaterThan(W.side * 0.2475);
    expect(share(out, 0.9) - share(out, 0.1)).toBeGreaterThan(W.face * 0.2475);
    // A bow one can see and no hook: between 2 and 8 in 100 of the length at the most.
    expect(W.side * 0.25).toBeGreaterThan(0.02);
    expect(W.side * 0.25).toBeLessThan(0.08);
    expect(W.face).toBeLessThanOrEqual(W.side);
  });

  it('rolls each needle about its own length by its own amount, to either hand, no further than the setting', () => {
    setLook('needle', true);
    setLook('blade', true);
    const off = fullNeedles(makeTwig(0, PLAIN, SEED));
    setLook('bowroll', true);
    const on = fullNeedles(makeTwig(0, PLAIN, SEED));
    // The turn of the breadth at the foot, where no bow has moved the needle's way yet.
    const turns = on.map((n, i) => {
      const a = n.across[0]!;
      const b = off[i]!.across[0]!;
      const along = sub(off[i]!.line[1]!, off[i]!.line[0]!);
      const sin = dot(cross(b, a), along) / (Math.hypot(...a) * Math.hypot(...b) * Math.hypot(...along));
      const cos = dot(a, b) / (Math.hypot(...a) * Math.hypot(...b));
      return (Math.atan2(sin, cos) * 180) / Math.PI;
    });
    expect(Math.max(...turns.map(Math.abs))).toBeLessThan(W.roll + 1);
    const plus = turns.filter((v) => v > 0).length / turns.length;
    expect(plus).toBeGreaterThan(0.35);
    expect(plus).toBeLessThan(0.65);
    // Evenly spread: the tenth and the ninetieth needle stand more than the setting apart.
    expect(share(turns, 0.9) - share(turns, 0.1)).toBeGreaterThan(W.roll);
    expect(W.roll).toBeGreaterThanOrEqual(20);
    expect(W.roll).toBeLessThanOrEqual(60);
  });
});
