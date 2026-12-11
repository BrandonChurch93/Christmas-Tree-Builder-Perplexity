// The Fraser fir twig, made by rule (kit/03-METHOD.md, The tree): a main shoot with two side shoots, each a stem
// with bark, buds at its tip, and every needle as real geometry. Three levels of detail are three makes of the
// same twig: full needles (a closed blade with a top, an underside, two edges and a notched tip), lighter
// needles (a flat two-sided blade), far shoots (two crossed cards each, filled with a feather of needles when drawn).
// The twig lies in its own space, in metres: y runs along the main shoot, z is up, x is to the side.
// Pure numbers, no drawing: the same level, variant and seed always give the same arrays.
import * as exact from '../../core/exact';
import { lookSettings } from '../../core/lookSettings';
import { stream, type Rng } from '../../core/random';

export interface TwigModel {
  position: Float32Array;
  normal: Float32Array;
  /** The direction a needle or a stem runs in, at each corner. */
  axis: Float32Array;
  /** Across (-1 to 1), along (0 to 1), side (1 top, -1 underside, 0 edge; on a flat needle half its width there, in metres), and a number from 0 to 1 that differs by needle. */
  needle: Float32Array;
  /** 0 a closed needle, 1 a flat needle, 2 stem, 3 bud. */
  kind: Float32Array;
  index: Uint32Array;
  triangles: number;
  needles: number;
}

export const KIND_NEEDLE = 0;
export const KIND_FLAT_NEEDLE = 1;
export const KIND_STEM = 2;
export const KIND_BUD = 3;
/** A far shoot: one flat card (and one upright) that the drawing fills with a feather of needles. */
export const KIND_CARD = 4;

type V3 = [number, number, number];
const add = (a: V3, b: V3, s = 1): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => {
  const n = exact.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const RAD = Math.PI / 180;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

class Mesh {
  readonly p: number[] = [];
  readonly n: number[] = [];
  readonly a: number[] = [];
  readonly d: number[] = [];
  readonly k: number[] = [];
  readonly i: number[] = [];
  get count(): number { return this.p.length / 3; }
  corner(p: V3, n: V3, axis: V3, across: number, along: number, side: number, seed: number, kind: number): number {
    this.p.push(p[0], p[1], p[2]);
    this.n.push(n[0], n[1], n[2]);
    this.a.push(axis[0], axis[1], axis[2]);
    this.d.push(across, along, side, seed);
    this.k.push(kind);
    return this.count - 1;
  }
  tri(a: number, b: number, c: number): void { this.i.push(a, b, c); }
}

interface Shoot {
  from: V3;
  /** Along the shoot, to its side, and up. Unit length, square to each other. */
  along: V3;
  side: V3;
  up: V3;
  length: number;
  /** 1 for the main shoot; a side shoot is thinner and its needles a little shorter. */
  size: number;
}

/** A point of a shoot: it lifts a little toward its tip, the way a fir twig turns up. */
function shootPoint(s: Shoot, t: number): V3 {
  return add(add(s.from, s.along, s.length * t), s.up, s.length * 0.06 * t * t);
}

function stem(m: Mesh, s: Shoot, sides: number, rings: number): void {
  const F = lookSettings.fraser;
  const first = m.count;
  for (let r = 0; r <= rings; r += 1) {
    const t = r / rings;
    const c = shootPoint(s, t);
    const radius = lerp(F.stemRadius[0], F.stemRadius[1], t) * s.size;
    for (let q = 0; q < sides; q += 1) {
      const ang = (q / sides) * Math.PI * 2;
      const n = unit(add(scale(s.side, exact.cos(ang)), s.up, exact.sin(ang)));
      m.corner(add(c, n, radius), n, s.along, q / sides, t, 0, 0.5, KIND_STEM);
    }
  }
  for (let r = 0; r < rings; r += 1) {
    for (let q = 0; q < sides; q += 1) {
      const a = first + r * sides + q;
      const b = first + r * sides + ((q + 1) % sides);
      m.tri(a, b, a + sides);
      m.tri(b, b + sides, a + sides);
    }
  }
}

/** A bud: a small egg at the tip of a shoot. */
function bud(m: Mesh, at: V3, dir: V3, radius: number, around: number, rings: number, seed: number): void {
  const side = unit(cross(dir, Math.abs(dir[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
  const up = cross(side, dir);
  const first = m.count;
  for (let r = 0; r <= rings; r += 1) {
    const lat = (r / rings) * Math.PI;
    const ringR = exact.sin(lat) * radius;
    const y = (1 - exact.cos(lat)) * radius * 1.25;
    for (let q = 0; q < around; q += 1) {
      const ang = (q / around) * Math.PI * 2;
      const out = add(scale(side, exact.cos(ang)), up, exact.sin(ang));
      const n = unit(add(scale(out, exact.sin(lat)), dir, -exact.cos(lat) * 0.8));
      m.corner(add(add(at, dir, y), out, ringR), n, dir, q / around, r / rings, 0, seed, KIND_BUD);
    }
  }
  for (let r = 0; r < rings; r += 1) {
    for (let q = 0; q < around; q += 1) {
      const a = first + r * around + q;
      const b = first + r * around + ((q + 1) % around);
      m.tri(a, b, a + around);
      m.tri(b, b + around, a + around);
    }
  }
}

/** The cross section of a closed needle: across, height (shares of half the width and half the thickness), side, and how its normal leans. */
const SECTION: readonly (readonly [number, number, number, number, number])[] = [
  [-1, 0, 0, -1, 0],
  [-0.5, 1, 1, 0.22, 1],
  [0.5, 1, 1, -0.22, 1],
  [1, 0, 0, 1, 0],
  [0.7, -1, -1, 0.4, -1],
  [-0.7, -1, -1, -0.4, -1],
];
/** Where the rings of a closed needle sit along it, and how wide the needle is there. */
// A needle leaves the twig from a narrow foot, is widest a third of the way along, and narrows a little to a blunt tip.
const rings = (): readonly (readonly [number, number])[] => {
  const S = lookSettings.fraser.needleShape;
  // Parallel sides to four fifths of the length, then a blunt point over the last fifth.
  return [[0, S.foot], [0.07, 0.5 + 0.5 * S.foot], [0.3, 1], [0.8, 0.94], [1, S.tip]];
};

function needles(m: Mesh, s: Shoot, level: number, rng: Rng): number {
  const F = lookSettings.fraser;
  const rule = level === 3 ? F.thin : F.levels[level]!;
  const count = Math.max(4, Math.round(s.length * rule.density));
  const turn = rng.next() * Math.PI * 2;
  const RINGS = rings();
  let made = 0;
  for (let i = 0; i < count; i += 1) {
    const r1 = rng.next();
    const r2 = rng.next();
    const r3 = rng.next();
    const r4 = rng.next();
    const r5 = rng.next();
    if (r5 < F.missing) continue;
    const t = lerp(0.03, 0.985, (i + r1 * 0.8) / count);
    const phi = turn + i * GOLDEN + (r2 - 0.5) * 0.5;
    const cs = exact.cos(phi);
    const sn = exact.sin(phi);
    // Needles that start under the shoot turn out to the sides, into a flat comb; those on top stand up less than
    // they would and are shorter, so the top of the twig is a low brush.
    const onTop = Math.max(sn, 0);
    const outSide = cs * (sn < 0 ? 1.3 : 1);
    // No two needles leave in quite the same plane.
    const outUp = (sn > 0 ? sn * F.combLift : sn * 0.15) + F.combUp + (r5 - 0.5) * F.sweepJitter[1];
    const out = unit(add(scale(s.side, outSide), s.up, outUp));
    // A needle on top of the shoot lies more along it.
    const sweep = (lerp(F.sweep[0], F.sweep[1], t * t) * (1 - F.topAlong * onTop) + (r3 - 0.5) * F.sweepJitter[0]) * RAD;
    const dir = unit(add(scale(s.along, exact.cos(sweep)), out, exact.sin(sweep)));
    // Shorter at the base and at the tip of the shoot.
    const shape = 0.72 + 0.28 * exact.sin(Math.PI * Math.min(1, 0.12 + t * 0.95));
    const length = lerp(F.needleLength[0], F.needleLength[1], r4) * shape * (0.85 + 0.15 * s.size) * (1 - F.topShort * onTop);
    const bow = lerp(F.bow[0], F.bow[1], r1) * length;
    // It leaves the twig steeply and bends forward, toward the tip of the shoot.
    const curl = lerp(F.curl[0], F.curl[1], r2) * length;
    const half = (F.needleWidth * rule.widen * (0.9 + 0.2 * r2)) / 2;
    const thick = F.needleThick / 2;
    const stemAt = shootPoint(s, t);
    const radial = unit(add(scale(s.side, cs), s.up, sn));
    const base = add(stemAt, radial, lerp(F.stemRadius[0], F.stemRadius[1], t) * s.size * 0.8);
    // The flat top of the needle looks up, forward along the shoot and away from it.
    // Each needle is also twisted about its own length by its own amount, so from any side some show their breadth.
    const face = unit(add(add(add(scale(s.up, 0.7), out, 0.45), s.along, 0.35), s.side, (r3 - 0.5) * F.twist));
    const frame = (u: number): { c: V3; a: V3; w: V3; n: V3 } => {
      const c = add(add(add(base, dir, length * u), s.up, bow * u * u), s.along, curl * u * u);
      const a = unit(add(add(scale(dir, length), s.up, 2 * bow * u), s.along, 2 * curl * u));
      const w = unit(cross(a, face));
      return { c, a, w, n: cross(w, a) };
    };
    const seed = r4;
    if (level === 0) {
      const first = m.count;
      for (let r = 0; r < RINGS.length; r += 1) {
        const [u, wide] = RINGS[r]!;
        const f = frame(u);
        for (const [across, high, side, lean, updown] of SECTION) {
          const p = add(add(f.c, f.w, across * half * wide), f.n, high * thick);
          const n = updown === 0 ? scale(f.w, lean) : unit(add(scale(f.n, updown), f.w, lean));
          m.corner(p, n, f.a, across, u, side, seed, KIND_NEEDLE);
        }
      }
      const around = SECTION.length;
      for (let r = 0; r < RINGS.length - 1; r += 1) {
        for (let q = 0; q < around; q += 1) {
          const a = first + r * around + q;
          const b = first + r * around + ((q + 1) % around);
          m.tri(a, b, a + around);
          m.tri(b, b + around, a + around);
        }
      }
      // The blunt tip, with its notch: the middle of the end sits a little back.
      const end = frame(1);
      const tip = m.corner(add(end.c, end.a, -half * 0.3), end.a, end.a, 0, 1, 0, seed, KIND_NEEDLE);
      const last = first + (RINGS.length - 1) * around;
      for (let q = 0; q < around; q += 1) m.tri(last + q, last + ((q + 1) % around), tip);
    } else if (level === 1) {
      const first = m.count;
      const rows: readonly (readonly [number, number])[] = [[0, F.needleShape.foot], [0.35, 1], [1, 0.5 + 0.5 * F.needleShape.tip]];
      for (const [u, wide] of rows) {
        const f = frame(u);
        // A flat needle's third number is half its width there, in metres: the drawing gives it thickness edge on.
        m.corner(add(f.c, f.w, -half * wide), f.n, f.a, -1, u, half * wide, seed, KIND_FLAT_NEEDLE);
        m.corner(add(f.c, f.w, half * wide), f.n, f.a, 1, u, half * wide, seed, KIND_FLAT_NEEDLE);
      }
      for (let r = 0; r < 2; r += 1) {
        const a = first + r * 2;
        m.tri(a, a + 1, a + 3);
        m.tri(a, a + 3, a + 2);
      }
    } else {
      // A thin needle is one triangle: a point at the foot and a blunt end, as a needle is, not a spike.
      const f0 = frame(0);
      const f1 = frame(1);
      const a = m.corner(f0.c, f0.n, f0.a, 0, 0, half * 0.3, seed, KIND_FLAT_NEEDLE);
      const b = m.corner(add(f1.c, f1.w, -half), f1.n, f1.a, -1, 1, half, seed, KIND_FLAT_NEEDLE);
      const c = m.corner(add(f1.c, f1.w, half), f1.n, f1.a, 1, 1, half, seed, KIND_FLAT_NEEDLE);
      m.tri(a, b, c);
    }
    made += 1;
  }
  return made;
}

/**
 * A far shoot as two crossed cards: one flat in the plane the needles spread in, one upright and narrower for the
 * brush of needles on top. The drawing fills them with the feather: a pale centre line and a comb of needles.
 * Across runs from -1 to 1 over the card, along from 0 at its base to 1 past the tip of the shoot.
 */
function card(m: Mesh, s: Shoot, seed: number): number {
  const F = lookSettings.fraser;
  const half = F.card.half * s.size;
  const length = s.length + F.card.past * s.size;
  const end = add(s.from, s.along, length);
  const quad = (wide: V3, lo: number, hi: number, n: V3): void => {
    const a = m.corner(add(s.from, wide, half * lo), n, s.along, lo, 0, 0, seed, KIND_CARD);
    const b = m.corner(add(s.from, wide, half * hi), n, s.along, hi, 0, 0, seed, KIND_CARD);
    const c = m.corner(add(end, wide, half * hi), n, s.along, hi, 1, 0, seed, KIND_CARD);
    const d = m.corner(add(end, wide, half * lo), n, s.along, lo, 1, 0, seed, KIND_CARD);
    m.tri(a, b, c);
    m.tri(a, c, d);
  };
  quad(s.side, -1, 1, s.up);
  quad(s.up, -F.card.under, F.card.over, s.side);
  // As many needles as the far level's density would give, for the counts a reader keeps.
  return Math.round(s.length * (F.levels[2]?.density ?? 0));
}

/** The shoots of a twig: the main one along y, and its side shoots. */
function shoots(rng: Rng, plain: boolean): Shoot[] {
  const F = lookSettings.fraser;
  const main: Shoot = { from: [0, 0, 0], along: [0, 1, 0], side: [1, 0, 0], up: [0, 0, 1], length: F.shootLength, size: 1 };
  const list = [main];
  for (const rule of plain ? [] : F.sideShoots) {
    const at = rule.at + (rng.next() - 0.5) * 0.1;
    const angle = (rule.angle + (rng.next() - 0.5) * 12) * RAD;
    const lift = (rng.next() - 0.5) * 14 * RAD;
    const flat: V3 = [exact.sin(angle), exact.cos(angle), 0];
    const along = unit([flat[0] * exact.cos(lift), flat[1] * exact.cos(lift), exact.sin(lift)]);
    const side = unit(cross(along, [0, 0, 1]));
    const up = cross(side, along);
    list.push({ from: shootPoint(main, at), along, side, up, length: F.shootLength * rule.length * (0.9 + 0.2 * rng.next()), size: 0.8 });
  }
  return list;
}

/** One twig model at a level of detail (0 full, 1 lighter, 2 a far card, 3 thin needles of one triangle each). `variant` picks one of the handful of twigs. */
export function makeTwig(level: 0 | 1 | 2 | 3, variant: number, seed: number): TwigModel {
  const F = lookSettings.fraser;
  const m = new Mesh();
  // The shoots come from their own stream, so the three levels of one variant are the same twig.
  // Past the sprays come the twigs of one shoot alone.
  const list = shoots(stream(seed, `fraser twig ${variant} shoots`), variant >= F.variants);
  let made = 0;
  list.forEach((s, k) => {
    // Far away no shoot keeps a stem; the needles hide it.
    if (level < 2) stem(m, s, level === 0 ? 8 : 4, level === 0 ? 5 : 2);
    if (level === 3) stem(m, s, 3, 1);
    if (level === 2) made += card(m, s, (variant * 7 + k * 3) / 23);
    else made += needles(m, s, level, stream(seed, `fraser twig ${variant} needles ${k}`));
    if (level < 2) {
      const tip = shootPoint(s, 1);
      // A bud at the tip of each shoot, about two needles across. Only a twig at a limb's tip shows its buds.
      const r = F.budRadius * s.size;
      const around = level === 0 ? 7 : 4;
      const rings = level === 0 ? 5 : 3;
      bud(m, tip, s.along, r, around, rings, 0.5);
      // Close up a bud is a cluster: two smaller scales sit beside the middle one.
      if (level === 0) {
        bud(m, add(add(tip, s.side, r * 0.95), s.along, -r * 0.5), unit(add(scale(s.along, 1), s.side, 0.5)), r * 0.72, 5, 3, 0.3);
        bud(m, add(add(tip, s.side, -r * 0.9), s.along, -r * 0.6), unit(add(scale(s.along, 1), s.side, -0.55)), r * 0.66, 5, 3, 0.8);
      }
    }
  });
  return {
    position: new Float32Array(m.p),
    normal: new Float32Array(m.n),
    axis: new Float32Array(m.a),
    needle: new Float32Array(m.d),
    kind: new Float32Array(m.k),
    index: new Uint32Array(m.i),
    triangles: m.i.length / 3,
    needles: made,
  };
}
