// The Fraser fir twig, made by rule (kit/03-METHOD.md, The tree): a main shoot with two side shoots, each a stem
// with bark, buds at its tip, and every needle as real geometry. Three levels of detail are three makes of the
// same twig: full needles (a closed blade with a top, an underside, two edges and a notched tip), lighter
// needles (a flat two-sided blade), far shoots (two crossed cards each, filled with a feather of needles when drawn).
// The twig lies in its own space, in metres: y runs along the main shoot, z is up, x is to the side.
// Pure numbers, no drawing: the same level, variant and seed always give the same arrays.
import * as exact from '../../core/exact';
import { lookOn, lookSettings, type TwigLevelRule } from '../../core/lookSettings';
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
  /** Where along the model the thing a corner belongs to stands on its shoot (a needle's foot, a ring of the stem, a bud's foot), in metres: the look word `shoot` keeps each at its own make from there. */
  foot: Float32Array;
  index: Uint32Array;
  triangles: number;
  needles: number;
  /**
   * A thin twig made with a body (ThinBody): how many of `index` come before the body's needles. The twig as it
   * rides is drawn from those alone; the body's needles stand last. Left out where no body was asked.
   */
  bodyFrom?: number;
  /**
   * A thin twig made with a body: for each corner, the way from it to the foot of its needle of the body (the
   * middle of the needle's foot), in metres; nothing for a corner of the twig before the body. The drawing draws a
   * body's needle narrower or shorter about its own foot by it (lookSettings.fraser.needlesFar.byDots).
   */
  bodyFoot?: Float32Array;
}

/**
 * The body a thin shoot gains in the study of real needles on a large picture (lookSettings.fraser.thinStudy.body):
 * needles more, of their own number, breadth, length and lie, each one triangle as a thin needle is. `density`
 * needles a metre of shoot; `widen` times the needle's width at its wide end; `long` times its length; `lie` degrees
 * nearer to its shoot than a needle of the make lies; `foot`: false a point at the foot and a blunt end, as the thin
 * make's own needle, true its breadth at the foot and a point at the end, which covers the stem between the feet.
 */
export interface ThinBody {
  density: number;
  widen: number;
  long: number;
  lie: number;
  foot: boolean;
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
  readonly f: number[] = [];
  /** Of the corners of a body's needles: the corner's number, then the way from it to its needle's foot. */
  readonly toFoot: number[] = [];
  /** Where the thing now being made stands on its shoot; nothing: each corner stands where it is. */
  foot: number | null = null;
  get count(): number { return this.p.length / 3; }
  corner(p: V3, n: V3, axis: V3, across: number, along: number, side: number, seed: number, kind: number): number {
    this.p.push(p[0], p[1], p[2]);
    this.n.push(n[0], n[1], n[2]);
    this.a.push(axis[0], axis[1], axis[2]);
    this.d.push(across, along, side, seed);
    this.k.push(kind);
    this.f.push(this.foot ?? p[1]);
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
  /** How far the shoot rises off its own line toward its tip, as a share of its length; left out, the make's own 0.06. */
  lift?: number;
}

/** How far a shoot rises off its own line by its tip, as a share of its length, where its make says nothing else. */
export const SHOOT_BOW = 0.06;

/**
 * How far the one shoot of a twig rises off its own line by its tip, as a share of its length, as the twigs are
 * made now: the look word `onestem` takes that much off again on the shoots of the top (./fraser.ts).
 */
export function mainBow(): number {
  return lookOn('shoot') ? lookSettings.fraser.shootMake.lift : SHOOT_BOW;
}

/** A point of a shoot: it lifts a little toward its tip, the way a fir twig turns up. */
function shootPoint(s: Shoot, t: number): V3 {
  return add(add(s.from, s.along, s.length * t), s.up, s.length * (s.lift ?? SHOOT_BOW) * t * t);
}

function stem(m: Mesh, s: Shoot, sides: number, rings: number): void {
  const F = lookSettings.fraser;
  const first = m.count;
  // The look word `needle`, a trial: the drawing mottles the skin round the stem, so each ring closes on a
  // corner of its own and the way round runs from 0 to 1 with no break. The triangles are the same.
  const seam = lookOn('needle') ? 1 : 0;
  const row = sides + seam;
  for (let r = 0; r <= rings; r += 1) {
    const t = r / rings;
    const c = shootPoint(s, t);
    const radius = lerp(F.stemRadius[0], F.stemRadius[1], t) * s.size * stemWide();
    m.foot = c[1];
    for (let q = 0; q < row; q += 1) {
      const ang = (q / sides) * Math.PI * 2;
      const n = unit(add(scale(s.side, exact.cos(ang)), s.up, exact.sin(ang)));
      m.corner(add(c, n, radius), n, s.along, q / sides, t, 0, 0.5, KIND_STEM);
    }
  }
  m.foot = null;
  for (let r = 0; r < rings; r += 1) {
    for (let q = 0; q < sides; q += 1) {
      const a = first + r * row + q;
      const b = first + r * row + (seam ? q + 1 : (q + 1) % sides);
      m.tri(a, b, a + row);
      m.tri(b, b + row, a + row);
    }
  }
}

/** The look word `needle`, a trial: how many times its radius a shoot's stem has on the near levels. */
const stemWide = (): number => (lookOn('needle') ? lookSettings.fraser.needleMake.stem : 1);

/** A bud: a small egg at the tip of a shoot. */
function bud(m: Mesh, at: V3, dir: V3, radius: number, around: number, rings: number, seed: number): void {
  const side = unit(cross(dir, Math.abs(dir[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
  const up = cross(side, dir);
  const first = m.count;
  // The look word `needle`, a trial: the drawing lays lines of scales round a bud, so each ring closes on a
  // corner of its own and the way round runs from 0 to 1 with no break. The triangles are the same.
  const seam = lookOn('needle') ? 1 : 0;
  const row = around + seam;
  // Under the word the bud is an egg: longer than a ball and narrower toward its tip.
  const B = lookOn('needle') ? lookSettings.fraser.needleMake.bud : null;
  m.foot = at[1];
  for (let r = 0; r <= rings; r += 1) {
    const lat = (r / rings) * Math.PI;
    const ringR = exact.sin(lat) * radius * (B ? 1 - B.taper * (r / rings) : 1);
    const y = (1 - exact.cos(lat)) * radius * (B ? B.long : 1.25);
    for (let q = 0; q < row; q += 1) {
      const ang = (q / around) * Math.PI * 2;
      const out = add(scale(side, exact.cos(ang)), up, exact.sin(ang));
      const n = unit(add(scale(out, exact.sin(lat)), dir, -exact.cos(lat) * 0.8));
      m.corner(add(add(at, dir, y), out, ringR), n, dir, q / around, r / rings, 0, seed, KIND_BUD);
    }
  }
  m.foot = null;
  for (let r = 0; r < rings; r += 1) {
    for (let q = 0; q < around; q += 1) {
      const a = first + r * row + q;
      const b = first + r * row + (seam ? q + 1 : (q + 1) % around);
      m.tri(a, b, a + row);
      m.tri(b, b + row, a + row);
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
/** The look word `needle`, a trial: the blade's section, flat over most of its width with a narrow shoulder at each edge. The corners are as many. */
const bladeSection = (): typeof SECTION => {
  const B = lookSettings.fraser.needleMake.section;
  return [
    [-1, 0, 0, -1, 0],
    [-B.top, 1, 1, B.lean, 1],
    [B.top, 1, 1, -B.lean, 1],
    [1, 0, 0, 1, 0],
    [B.under, -1, -1, B.underLean, -1],
    [-B.under, -1, -1, -B.underLean, -1],
  ];
};
/** Where the rings of a closed needle sit along it, and how wide the needle is there. */
// A needle leaves the twig from a narrow foot, is widest a third of the way along, and narrows a little to a blunt tip.
const rings = (): readonly (readonly [number, number])[] => {
  const S = lookSettings.fraser.needleShape;
  // Parallel sides to four fifths of the length, then a blunt point over the last fifth.
  return [[0, S.foot], [0.07, 0.5 + 0.5 * S.foot], [0.3, 1], [0.8, 0.94], [1, S.tip]];
};

type NeedleFrame = (u: number) => { c: V3; a: V3; w: V3; n: V3 };

function needles(m: Mesh, s: Shoot, level: number, rng: Rng, trace?: (frame: NeedleFrame, half: number, seed: number) => void, body?: ThinBody, own?: TwigLevelRule): number {
  const F = lookSettings.fraser;
  // A traced shoot carries its needles at their true number and width: it is the picture a far shoot is drawn from.
  // `own`: a level's rule given by the caller in place of the settings' (the look word restneedle, the fir's lighter make).
  const rule = trace ? F.levels[0]! : body ? body : own ? own : level === 3 ? F.thin : F.levels[level]!;
  // The look word `shoot`, a trial: each level may carry more needles a length.
  const M = F.shootMake;
  const dense = lookOn('shoot') ? (trace || level === 0 ? M.dense[0] : level === 1 ? M.dense[1] : M.dense[2]) : 1;
  const count = Math.max(4, Math.round(s.length * rule.density * dense));
  const turn = rng.next() * Math.PI * 2;
  // The look word `needle`, a trial: the needle's own make on the near levels. A traced shoot takes the make too
  // (decision (255), point 4, step B): the far shoot's picture is traced from the needles as the near levels draw
  // them, with the words blade and bowroll where they are on.
  const N = lookOn('needle') ? F.needleMake : null;
  // The look word `blade`, a trial on the word `needle`: the blade's end drawn to a point, and the needles' lean.
  const BL = N && lookOn('blade') ? F.bladeMake : null;
  // The look word `bowroll`, a trial on the word `blade`: each needle bows and rolls by its own amount.
  const BW = BL && lookOn('bowroll') ? F.bowMake : null;
  // The look word `toplay`, a trial (decision (902), point 3, step 3): a share of the upper needles of the two near
  // makes keeps over the top of the twig. A traced shoot, a thin twig and its body keep their lay: the far shoot's
  // picture and the first view do not move.
  const TL = !trace && !body && level < 2 && lookOn('toplay') ? F.topLay : null;
  const RINGS = BL ? BL.rings : N ? N.rings : rings();
  const ACROSS = N ? bladeSection() : SECTION;
  let made = 0;
  for (let i = 0; i < count; i += 1) {
    const r1 = rng.next();
    const r2 = rng.next();
    const r3 = rng.next();
    const r4 = rng.next();
    const r5 = rng.next();
    if (r5 < F.missing) continue;
    // More needles stand at the foot of a shoot than at its tip.
    const grown = lerp(0.03, N ? 1 : 0.985, exact.pow((i + r1 * 0.8) / count, F.footDense));
    // The last needles stand up about the bud: 0 down the shoot, 1 at its end. They are drawn up toward the end.
    const cup = N ? 1 - exact.pow(1 - Math.min(1, Math.max(0, (grown - N.cup.from) / (1 - N.cup.from))), N.cup.up) : 0;
    const t = N && cup > 0 ? lerp(N.cup.from, 1, cup) : grown;
    const phi = turn + i * GOLDEN + (r2 - 0.5) * 0.5;
    const cs = exact.cos(phi);
    const sn = exact.sin(phi);
    // Needles stand all round the upper side and the sides of the shoot. One that starts under it turns out to
    // its own side and up by its own amount, anywhere from a little under level to well above it, so the sides
    // are a brush and no two rows lie flat. Those on top stand up and are shorter.
    const onTop = Math.max(sn, 0);
    const fan = lerp(F.underFan[0], F.underFan[1], r5) * RAD;
    // A needle on top keeps over the stem, but the top parts a little down the middle and the stem shows from above.
    const topOver = N ? N.topOver : F.topOver;
    const topPart = N ? N.topPart * (1 - N.cup.round * cup) : F.topPart;
    // The word `toplay`: a needle of the share is not parted from the middle, so it stands over the stem. Which
    // needle is of the share is a number of its own, made of two it has: no other needle moves.
    const layPick = r2 * 61.7 + r4 * 113.3;
    const lays = TL !== null && sn > 0 && layPick - Math.floor(layPick) < TL.share;
    const outSide = sn < 0 ? (cs < 0 ? -1 : 1) * exact.cos(fan) : (cs < 0 ? -1 : 1) * Math.max(Math.abs(cs) * (1 - topOver * onTop), lays ? 0 : topPart);
    // No two needles leave in quite the same plane.
    const outUp = sn < 0 ? exact.sin(fan) : sn * F.combLift + F.combUp + (r5 - 0.5) * F.sweepJitter[1];
    const out = unit(add(scale(s.side, outSide), s.up, outUp));
    // A needle on top of the shoot lies more along it.
    const lean = BL ? BL.sweep : N ? N.sweep : lookOn('shoot') ? M.sweep : F.sweep;
    const leans = lerp(lerp(lean[0], lean[1], t * t), N ? N.cup.lean : 0, cup);
    const sweep = (leans * (1 - (lays ? TL!.along : N ? N.topAlong : F.topAlong) * onTop) + (r3 - 0.5) * (N ? N.sweepJitter : lookOn('shoot') ? M.sweepJitter : F.sweepJitter[0]) - (body ? body.lie : 0)) * RAD;
    const dir = unit(add(scale(s.along, exact.cos(sweep)), out, exact.sin(sweep)));
    // A little shorter at the base and at the tip of the shoot: its sides run nearly parallel and its end is blunt, as on T1.
    const shape = F.shootShape[0] + F.shootShape[1] * exact.sin(Math.PI * Math.min(1, 0.12 + t * 0.95));
    const length = lerp(F.needleLength[0], F.needleLength[1], r4) * shape * (0.85 + 0.15 * s.size) * (1 - (lays ? TL!.short : F.topShort) * onTop) * (N ? N.long * lerp(1, N.cup.long, cup) : 1) * (body ? body.long : 1);
    const bow = lerp(F.bow[0], F.bow[1], r1) * length;
    // It leaves the twig steeply and bends forward, toward the tip of the shoot.
    const curl = lerp(F.curl[0], F.curl[1], r2) * length;
    const half = (F.needleWidth * rule.widen * (0.9 + 0.2 * r2) * (N ? N.wide : 1)) / 2;
    const thick = F.needleThick / 2;
    const stemAt = shootPoint(s, t);
    const radial = unit(add(scale(s.side, cs), s.up, sn));
    const base = add(stemAt, radial, lerp(F.stemRadius[0], F.stemRadius[1], t) * s.size * 0.8 * (N ? N.stem : 1));
    // The flat top of the needle looks up, forward along the shoot and away from it.
    // Each needle is also twisted about its own length by its own amount, so from any side some show their breadth.
    const face = unit(add(add(add(scale(s.up, F.needleFace[0]), out, F.needleFace[1]), s.along, F.needleFace[2]), s.side, (r3 - 0.5) * F.twist));
    // The word `bowroll`: three numbers of the needle's own, taken from those it has, so no other needle moves.
    // Its facing is turned about its length, and it bows in the plane of its breadth and out of it as well.
    const own = (p: number, q: number): number => { const v = p * 61.7 + q * 113.3; return v - Math.floor(v); };
    const roll = BW ? (own(r3, r4) - 0.5) * 2 * BW.roll * RAD : 0;
    const rolled = BW ? add(scale(face, exact.cos(roll)), cross(dir, face), exact.sin(roll)) : face;
    const across0 = unit(cross(dir, rolled));
    const out0 = cross(across0, dir);
    const sideBow = BW ? (own(r1, r5) - 0.5) * 2 * BW.side * length : 0;
    const faceBow = BW ? (own(r2, r4) - 0.5) * 2 * BW.face * length : 0;
    const frame = (u: number): { c: V3; a: V3; w: V3; n: V3 } => {
      let c = add(add(add(base, dir, length * u), s.up, bow * u * u), s.along, curl * u * u);
      let along = add(add(scale(dir, length), s.up, 2 * bow * u), s.along, 2 * curl * u);
      if (BW) {
        c = add(add(c, across0, sideBow * u * u), out0, faceBow * u * u);
        along = add(add(along, across0, 2 * sideBow * u), out0, 2 * faceBow * u);
      }
      const a = unit(along);
      const w = unit(cross(a, rolled));
      return { c, a, w, n: cross(w, a) };
    };
    const seed = r4;
    m.foot = base[1];
    if (trace) trace(frame, half, seed);
    else if (level === 0) {
      const first = m.count;
      for (let r = 0; r < RINGS.length; r += 1) {
        const [u, wide] = RINGS[r]!;
        const f = frame(u);
        for (const [across, high, side, lean, updown] of ACROSS) {
          const p = add(add(f.c, f.w, across * half * wide), f.n, high * thick);
          const n = updown === 0 ? scale(f.w, lean) : unit(add(scale(f.n, updown), f.w, lean));
          m.corner(p, n, f.a, across, u, side, seed, KIND_NEEDLE);
        }
      }
      const around = ACROSS.length;
      for (let r = 0; r < RINGS.length - 1; r += 1) {
        for (let q = 0; q < around; q += 1) {
          const a = first + r * around + q;
          const b = first + r * around + ((q + 1) % around);
          m.tri(a, b, a + around);
          m.tri(b, b + around, a + around);
        }
      }
      const end = frame(1);
      const last = first + (RINGS.length - 1) * around;
      if (BL) {
        // The point: the end's middle at the needle's own end, once for the upper side and once for the under
        // side, each facing as its side does, so the end takes no light of its own. The first half of the
        // section's sides are the upper ones.
        const above = m.corner(end.c, end.n, end.a, 0, 1, 1, seed, KIND_NEEDLE);
        const below = m.corner(end.c, scale(end.n, -1), end.a, 0, 1, -1, seed, KIND_NEEDLE);
        for (let q = 0; q < around; q += 1) m.tri(last + q, last + ((q + 1) % around), q < around / 2 ? above : below);
      } else {
        // The blunt tip, with its notch: the middle of the end sits a little back.
        // The middle of a round end looks the way the needle's top does and a little on, so the end takes no glint of its own.
        const tip = m.corner(add(end.c, end.a, half * (N ? N.tipOut : -0.3)), N ? unit(add(end.n, end.a, 0.5)) : end.a, end.a, 0, 1, 0, seed, KIND_NEEDLE);
        for (let q = 0; q < around; q += 1) m.tri(last + q, last + ((q + 1) % around), tip);
      }
    } else if (level === 1) {
      const first = m.count;
      const rows: readonly (readonly [number, number])[] = N ? N.flat : [[0, F.needleShape.foot], [0.35, 1], [1, 0.5 + 0.5 * F.needleShape.tip]];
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
      if (body && body.foot) {
        // A needle of the study's body that covers the stem: its breadth at the foot, a point at its end.
        const a = m.corner(add(f0.c, f0.w, -half), f0.n, f0.a, -1, 0, half, seed, KIND_FLAT_NEEDLE);
        const b = m.corner(add(f0.c, f0.w, half), f0.n, f0.a, 1, 0, half, seed, KIND_FLAT_NEEDLE);
        const c = m.corner(f1.c, f1.n, f1.a, 0, 1, half * 0.3, seed, KIND_FLAT_NEEDLE);
        m.tri(a, b, c);
        m.toFoot.push(a, f0.w[0] * half, f0.w[1] * half, f0.w[2] * half, b, -f0.w[0] * half, -f0.w[1] * half, -f0.w[2] * half, c, f0.c[0] - f1.c[0], f0.c[1] - f1.c[1], f0.c[2] - f1.c[2]);
        made += 1;
        continue;
      }
      const a = m.corner(f0.c, f0.n, f0.a, 0, 0, half * 0.3, seed, KIND_FLAT_NEEDLE);
      const b = m.corner(add(f1.c, f1.w, -half), f1.n, f1.a, -1, 1, half, seed, KIND_FLAT_NEEDLE);
      const c = m.corner(add(f1.c, f1.w, half), f1.n, f1.a, 1, 1, half, seed, KIND_FLAT_NEEDLE);
      m.tri(a, b, c);
    }
    made += 1;
  }
  m.foot = null;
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
  // The third number of a card's corner says which picture it shows: 0 the shoot from above, 1 from its side.
  const quad = (wide: V3, lo: number, hi: number, n: V3, view: number): void => {
    const a = m.corner(add(s.from, wide, half * lo), n, s.along, lo, 0, view, seed, KIND_CARD);
    const b = m.corner(add(s.from, wide, half * hi), n, s.along, hi, 0, view, seed, KIND_CARD);
    const c = m.corner(add(end, wide, half * hi), n, s.along, hi, 1, view, seed, KIND_CARD);
    const d = m.corner(add(end, wide, half * lo), n, s.along, lo, 1, view, seed, KIND_CARD);
    m.tri(a, b, c);
    m.tri(a, c, d);
  };
  quad(s.side, -1, 1, s.up, 0);
  quad(s.up, -F.card.under, F.card.over, s.side, 1);
  // As many needles as the far level's density would give, for the counts a reader keeps.
  return Math.round(s.length * (F.levels[2]?.density ?? 0));
}

/** The shoots of a twig: the main one along y, and its side shoots. */
function shoots(rng: Rng, plain: boolean): Shoot[] {
  const F = lookSettings.fraser;
  const main: Shoot = { from: [0, 0, 0], along: [0, 1, 0], side: [1, 0, 0], up: [0, 0, 1], length: F.shootLength, size: 1 };
  // The look word `shoot`, a trial: the main shoot lies on its own wood, so the limb it grows on is its one stem.
  if (lookOn('shoot')) main.lift = F.shootMake.lift;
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

/**
 * One twig model at a level of detail (0 full, 1 lighter, 2 a far card, 3 thin needles of one triangle each). `variant` picks one of the handful of twigs.
 * `body` (a thin twig alone): the study's needles more are made after the whole twig, from streams of their own, so
 * the twig before them is the twig as it rides, corner for corner (TwigModel.bodyFrom).
 * `own`: the needles' number and breadth for this level in place of the settings' (the look word restneedle).
 */
export function makeTwig(level: 0 | 1 | 2 | 3, variant: number, seed: number, body?: ThinBody, own?: TwigLevelRule): TwigModel {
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
    else made += needles(m, s, level, stream(seed, `fraser twig ${variant} needles ${k}`), undefined, undefined, own);
    if (level < 2) {
      const tip = shootPoint(s, 1);
      // A bud at the tip of each shoot, about two needles across. Only a twig at a limb's tip shows its buds.
      // The look word `shoot`, a trial: the one bud of the lighter level is as wide as the knot of three it stands for.
      // The look word `quietbud`, a trial: every bud is smaller by the same share.
      const r = F.budRadius * s.size * (level === 1 && lookOn('shoot') ? F.shootMake.budKnot : 1) * (lookOn('quietbud') ? F.quietBud.size : 1);
      // The look word `needle`, a trial: the buds of the full level have more sides, so none reads flat sided.
      const round = level === 0 && lookOn('needle') ? F.needleMake.bud.sides : null;
      const around = round ? round[0] : level === 0 ? 7 : 4;
      const rings = round ? round[1] : level === 0 ? 5 : 3;
      bud(m, tip, s.along, r, around, rings, 0.5);
      // Close up a bud is a cluster: two smaller scales sit beside the middle one.
      // The look word `shoot`, a trial: the lighter level carries the cluster too, in fewer sides.
      const few = level === 1 && lookOn('shoot') && F.shootMake.buds >= 3;
      if (level === 0 || few) {
        const sides = few ? F.shootMake.budSides[0] : round ? round[2] : 5;
        const rows = few ? F.shootMake.budSides[1] : round ? round[3] : 3;
        bud(m, add(add(tip, s.side, r * 0.95), s.along, -r * 0.5), unit(add(scale(s.along, 1), s.side, 0.5)), r * 0.72, sides, rows, 0.3);
        bud(m, add(add(tip, s.side, -r * 0.9), s.along, -r * 0.6), unit(add(scale(s.along, 1), s.side, -0.55)), r * 0.66, sides, rows, 0.8);
      }
    }
  });
  const bodyFrom = m.i.length;
  if (level === 3 && body && body.density > 0) list.forEach((s, k) => needles(m, s, 3, stream(seed, `fraser twig ${variant} body ${k}`), undefined, body));
  const bodyFoot = new Float32Array(level === 3 && body ? m.count * 3 : 0);
  for (let k = 0; k < m.toFoot.length; k += 4) bodyFoot.set(m.toFoot.slice(k + 1, k + 4), m.toFoot[k]! * 3);
  return {
    position: new Float32Array(m.p),
    normal: new Float32Array(m.n),
    axis: new Float32Array(m.a),
    needle: new Float32Array(m.d),
    kind: new Float32Array(m.k),
    foot: new Float32Array(m.f),
    index: new Uint32Array(m.i),
    triangles: m.i.length / 3,
    needles: made,
    ...(level === 3 && body ? { bodyFrom, bodyFoot } : {}),
  };
}

/** One size of the far shoot's picture: bytes of red, green, blue and cover for each place, row by row. */
export interface ShootPictureLevel {
  data: Uint8Array;
  width: number;
  height: number;
}

/**
 * The picture a far shoot is drawn from: one shoot of the spray, its needles at their true number and width, seen
 * from above (the lower half of the picture) and from its side (the upper half). Along the picture runs along the
 * shoot; across it runs over the card. Each place holds how much of it is covered, and of that cover the mean
 * tone (red; dark at a needle's foot, so the brush is darker along its stem), the stem's share (green) and the
 * share that shows a needle's upper side (blue), all three times the cover. The smaller sizes are the means of the
 * larger, worked out here and not by the graphics card, so a far shoot softens with distance the same everywhere.
 * Pure numbers: the same seed always gives the same bytes.
 * `combed` (decision (293)): false asks for the kept picture where the look word `comb` is on, for shoots the word
 * was not judged for (a room's greens); left out, the picture follows the word. With the word off it changes nothing.
 */
export function shootPicture(seed: number, combed = true): ShootPictureLevel[] {
  return shootPictures(seed, combed).tone;
}

/**
 * The second picture of a far shoot, place for place with the first: which way the needles seen at each place
 * face on the whole (red to the shoot's side, green along it, blue up, each from -1 to 1 held as 0 to 1, times the
 * cover). Where needles face many ways the mean is short, and the light on the far shoot is evened out by as much.
 */
export function shootLean(seed: number, combed = true): ShootPictureLevel[] {
  return shootPictures(seed, combed).lean;
}

/** The two kinds of faces a far shoot shows from its side: see shootSideFacings. */
export interface SideFacings {
  upper: V3;
  under: V3;
  /** The under sides' needles: the mean of across times across, nine numbers, row by row (side, along, up). */
  underAcross: number[];
  /** The same mean for the needles of the picture from above (the look word farlight reads it). */
  flatAcross: number[];
}

/**
 * The far shoot's picture from its side shows two kinds of faces at once: upper sides and under sides, which face
 * nearly opposite ways. Their mean facings over the whole picture, each kind by itself (to the shoot's side, along
 * it, up): the mean of one kind is nearly full length, the mean of both together is short and tells neither.
 * A needle is round across, so its edges take a lamp its flat face does not: for the under sides seen, which way
 * the needles' breadth lies on the whole is kept too, as the mean of across times across.
 */
export function shootSideFacings(seed: number, combed = true): SideFacings {
  return shootPictures(seed, combed).side;
}

interface KeptPictures {
  seed: number;
  parted: boolean;
  make: string;
  tone: ShootPictureLevel[];
  lean: ShootPictureLevel[];
  side: SideFacings;
}

/**
 * How many larger sizes the far shoot's combed picture has above its own (the look word `finecard`,
 * lookSettings.fraser.fineCard): none with the word off, and none without the word `comb`.
 */
export const cardFinerSizes = (): number => (lookOn('finecard') && lookOn('comb') ? lookSettings.fraser.fineCard.sizes : 0);

// The last pictures traced: the kept picture first, the look word comb's second. With comb on a page may hold both
// (the fir's and a room's greens'), and one tracing of the needles fills both.
const keptOf: [KeptPictures | null, KeptPictures | null] = [null, null];

function shootPictures(seed: number, asked = true): KeptPictures {
  // The look word `midrib`, a trial: the picture from above is parted along the stem's line.
  const parted = lookOn('midrib');
  const part = parted ? lookSettings.fraser.midrib.part : 0;
  const stemWide = parted ? lookSettings.fraser.midrib.wide : 1;
  // The picture is traced once for each make of the needle: the make as it stands, or the word needle's, with the
  // words blade and bowroll where they are on.
  const made = lookOn('needle');
  const combed = asked && lookOn('comb');
  // The look word `finecard`, a trial: the comb's picture with larger sizes above its own (cardFinerSizes).
  const finer = combed ? cardFinerSizes() : 0;
  const make = `${made ? `needle${lookOn('blade') ? ' blade' : ''}${lookOn('blade') && lookOn('bowroll') ? ' bowroll' : ''}` : ''}${finer > 0 ? ` finecard ${finer}` : ''}`;
  const kept = keptOf[combed ? 1 : 0];
  if (kept && kept.seed === seed && kept.parted === parted && kept.make === make) return kept;
  const F = lookSettings.fraser;
  const P = F.card.picture;
  const W = P.along * P.fine;
  const H = P.across * P.fine;
  const half = F.card.half;
  const length = F.shootLength + F.card.past;
  const s: Shoot = { from: [0, 0, 0], along: [0, 1, 0], side: [1, 0, 0], up: [0, 0, 1], length: F.shootLength, size: 1 };
  // For each view the nearest thing at each fine place: 0 nothing, 1 a needle's upper side, 2 its underside, 3 stem.
  const near = [new Float32Array(W * H).fill(-1e9), new Float32Array(W * H).fill(-1e9)];
  const what = [new Uint8Array(W * H), new Uint8Array(W * H)];
  const tone = [new Float32Array(W * H), new Float32Array(W * H)];
  const face = [new Float32Array(W * H * 3), new Float32Array(W * H * 3)];
  // The side view keeps which way the breadth of the needle seen at each place lies.
  const breadth = new Float32Array(W * H * 3);
  // And so does the view from above, for the look word farlight.
  const breadthFlat = new Float32Array(W * H * 3);
  const put = (view: 0 | 1, p: V3, k: number, t: number, n: V3, w?: V3): void => {
    const i = Math.floor((p[1] / length) * W);
    const j = Math.floor(((view === 0 ? p[0] : p[2]) / half) * 0.5 * H + 0.5 * H);
    if (i < 0 || i >= W || j < 0 || j >= H) return;
    const o = j * W + i;
    const d = view === 0 ? p[2] : p[0];
    if (d <= near[view]![o]!) return;
    near[view]![o] = d;
    what[view]![o] = k;
    tone[view]![o] = t;
    // The side of the thing that is seen: its normal turned toward this view.
    const flip = (view === 0 ? n[2] : n[0]) >= 0 ? 1 : -1;
    face[view]![o * 3] = n[0] * flip;
    face[view]![o * 3 + 1] = n[1] * flip;
    face[view]![o * 3 + 2] = n[2] * flip;
    if (view === 1) for (let c = 0; c < 3; c += 1) breadth[o * 3 + c] = w ? w[c]! : 0;
    else for (let c = 0; c < 3; c += 1) breadthFlat[o * 3 + c] = w ? w[c]! : 0;
  };
  // How wide the needle is along its length: the rings of the make it is traced from.
  const pointed = made && lookOn('blade');
  const RINGS = pointed ? F.bladeMake.rings : made ? F.needleMake.rings : rings();
  const widthAt = (u: number): number => {
    for (let r = 1; r < RINGS.length; r += 1) {
      const [u1, w1] = RINGS[r]!;
      const [u0, w0] = RINGS[r - 1]!;
      if (u <= u1) return lerp(w0, w1, (u - u0) / Math.max(u1 - u0, 1e-6));
    }
    const [last, wide] = RINGS[RINGS.length - 1]!;
    // The blade's end is drawn to a point past its last ring.
    return pointed && last < 1 ? lerp(wide, 0, (u - last) / (1 - last)) : wide;
  };
  const step = length / W;
  needles(new Mesh(), s, 0, stream(seed, 'fraser far shoot needles'), (frame, halfWide, r) => {
    const end = frame(1).c;
    const foot = frame(0).c;
    const long = exact.hypot(end[0] - foot[0], end[1] - foot[1], end[2] - foot[2]);
    const nu = Math.max(8, Math.ceil((long * 1.6) / step));
    const nw = Math.max(2, Math.ceil((halfWide * 3.2) / step));
    for (let a = 0; a <= nu; a += 1) {
      const u = a / nu;
      const f = frame(u);
      const wide = widthAt(u);
      const k = Math.min(1, u / 0.5);
      // The same shade under the brush as a near needle has: dark at its foot, and one needle darker than the next.
      const t = (0.55 + 0.45 * k * k * (3 - 2 * k)) * (0.75 + 0.5 * r);
      for (let b = 0; b <= nw; b += 1) {
        const p = add(f.c, f.w, ((b / nw) * 2 - 1) * halfWide * wide);
        if (!(Math.abs(p[0]) < part)) put(0, p, f.n[2] >= 0 ? 1 : 2, t, f.n, f.w);
        put(1, p, f.n[0] >= 0 ? 1 : 2, t, f.n, f.w);
      }
    }
  });
  for (let a = 0; a <= W * 2; a += 1) {
    const t = a / (W * 2);
    const c = shootPoint(s, Math.min(1, (t * length) / s.length));
    if (t * length > s.length) break;
    const radius = lerp(F.stemRadius[0], F.stemRadius[1], t) * (made ? F.needleMake.stem : 1);
    const nq = Math.max(2, Math.ceil((radius * 3.2) / step));
    for (let b = 0; b <= nq; b += 1) {
      const q = (b / nq) * 2 - 1;
      const rise = radius * Math.sqrt(Math.max(0, 1 - q * q));
      if (stemWide === 1) put(0, [c[0] + q * radius, c[1], c[2] + rise], 3, 0.9, [q, 0, rise / radius]);
      put(1, [c[0] + rise, c[1], c[2] + q * radius], 3, 0.9, [rise / radius, 0, q]);
    }
    // A wider stem from above is the same stem at more places across; from its side it stays as it is.
    if (stemWide !== 1) {
      const nw = Math.max(2, Math.ceil((radius * stemWide * 3.2) / step));
      for (let b = 0; b <= nw; b += 1) {
        const q = (b / nw) * 2 - 1;
        const rise = radius * Math.sqrt(Math.max(0, 1 - q * q));
        put(0, [c[0] + q * radius * stemWide, c[1], c[2] + rise], 3, 0.9, [q, 0, rise / radius]);
      }
    }
  }
  // The largest size: the mean over each place's fine places, the two views one above the other.
  const width: number = P.along;
  const height: number = P.across * 2;
  const width0 = width;
  const height0 = height;
  const sums = new Float32Array(width * height * 4);
  const leanSums = new Float32Array(width * height * 4);
  const fine = P.fine * P.fine;
  for (let view = 0; view < 2; view += 1) {
    for (let j = 0; j < H; j += 1) {
      for (let i = 0; i < W; i += 1) {
        const k = what[view]![j * W + i]!;
        if (k === 0) continue;
        const o = ((view * P.across + Math.floor(j / P.fine)) * width + Math.floor(i / P.fine)) * 4;
        sums[o] = sums[o]! + Math.min(1, tone[view]![j * W + i]! / 1.25) / fine;
        if (k === 3) sums[o + 1] = sums[o + 1]! + 1 / fine;
        if (k === 1) sums[o + 2] = sums[o + 2]! + 1 / fine;
        sums[o + 3] = sums[o + 3]! + 1 / fine;
        for (let c = 0; c < 3; c += 1) leanSums[o + c] = leanSums[o + c]! + (0.5 + 0.5 * face[view]![(j * W + i) * 3 + c]!) / fine;
        leanSums[o + 3] = leanSums[o + 3]! + 1 / fine;
      }
    }
  }
  const sizes = (first: Float32Array): ShootPictureLevel[] => {
    let sums = first;
    let width = width0;
    let height = height0;
    const levels: ShootPictureLevel[] = [];
    for (;;) {
      const data = new Uint8Array(width * height * 4);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.max(0, Math.min(255, Math.round(sums[i]! * 255)));
      levels.push({ data, width, height });
      if (width === 1 && height === 1) break;
      const w2 = Math.max(1, width >> 1);
      const h2 = Math.max(1, height >> 1);
      const next = new Float32Array(w2 * h2 * 4);
      for (let j = 0; j < h2; j += 1) {
        for (let i = 0; i < w2; i += 1) {
          for (let c = 0; c < 4; c += 1) {
            const i0 = Math.min(width - 1, i * 2);
            const i1 = Math.min(width - 1, i * 2 + 1);
            const j0 = Math.min(height - 1, j * 2);
            const j1 = Math.min(height - 1, j * 2 + 1);
            next[(j * w2 + i) * 4 + c] = (sums[(j0 * width + i0) * 4 + c]! + sums[(j0 * width + i1) * 4 + c]! + sums[(j1 * width + i0) * 4 + c]! + sums[(j1 * width + i1) * 4 + c]!) / 4;
          }
        }
      }
      sums = next;
      width = w2;
      height = h2;
    }
    return levels;
  };
  // The side view's two kinds of faces, each kind's mean facing by itself.
  const kind = (k: number): V3 => {
    const m: [number, number, number] = [0, 0, 0];
    let count = 0;
    for (let o = 0; o < W * H; o += 1) {
      if (what[1]![o] !== k) continue;
      count += 1;
      for (let c = 0; c < 3; c += 1) m[c] = m[c]! + face[1]![o * 3 + c]!;
    }
    return [m[0] / Math.max(1, count), m[1] / Math.max(1, count), m[2] / Math.max(1, count)];
  };
  const underAcross: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  let unders = 0;
  for (let o = 0; o < W * H; o += 1) {
    if (what[1]![o] !== 2) continue;
    unders += 1;
    for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) underAcross[r * 3 + c] = underAcross[r * 3 + c]! + breadth[o * 3 + r]! * breadth[o * 3 + c]!;
  }
  for (let i = 0; i < 9; i += 1) underAcross[i] = underAcross[i]! / Math.max(1, unders);
  // The picture from above: the same mean over every needle place of it, whichever side shows.
  const flatAcross: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  let flats = 0;
  for (let o = 0; o < W * H; o += 1) {
    if (what[0]![o] !== 1 && what[0]![o] !== 2) continue;
    flats += 1;
    for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) flatAcross[r * 3 + c] = flatAcross[r * 3 + c]! + breadthFlat[o * 3 + r]! * breadthFlat[o * 3 + c]!;
  }
  for (let i = 0; i < 9; i += 1) flatAcross[i] = flatAcross[i]! / Math.max(1, flats);
  // The look word `comb`, a trial (lookSettings.fraser.comb): every size of the picture traced by itself.
  const combSizes = (): { tone: ShootPictureLevel[]; lean: ShootPictureLevel[] } => {
    const C = F.comb;
    const tones: ShootPictureLevel[] = [];
    const leans: ShootPictureLevel[] = [];
    const bytes = (sums: Float32Array, width: number, height: number): ShootPictureLevel => {
      const data = new Uint8Array(width * height * 4);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.max(0, Math.min(255, Math.round(sums[i]! * 255)));
      return { data, width, height };
    };
    // One size: `along` by `across` places a view, of the needles whose rank is under `share`, each as wide as `wide` at least (metres).
    const size = (along: number, across: number, share: number, wide: number): { tone: Float32Array; lean: Float32Array; cover: number; cut: number } => {
      const Wk = along * P.fine;
      const Hk = across * P.fine;
      const nearK = [new Float32Array(Wk * Hk).fill(-1e9), new Float32Array(Wk * Hk).fill(-1e9)];
      const whatK = [new Uint8Array(Wk * Hk), new Uint8Array(Wk * Hk)];
      const toneK = [new Float32Array(Wk * Hk), new Float32Array(Wk * Hk)];
      const faceK = [new Float32Array(Wk * Hk * 3), new Float32Array(Wk * Hk * 3)];
      const putK = (view: 0 | 1, p: V3, k: number, t: number, n: V3): void => {
        const i = Math.floor((p[1] / length) * Wk);
        const j = Math.floor(((view === 0 ? p[0] : p[2]) / half) * 0.5 * Hk + 0.5 * Hk);
        if (i < 0 || i >= Wk || j < 0 || j >= Hk) return;
        const o = j * Wk + i;
        const d = view === 0 ? p[2] : p[0];
        if (d <= nearK[view]![o]!) return;
        nearK[view]![o] = d;
        whatK[view]![o] = k;
        toneK[view]![o] = t;
        const flip = (view === 0 ? n[2] : n[0]) >= 0 ? 1 : -1;
        faceK[view]![o * 3] = n[0] * flip;
        faceK[view]![o * 3 + 1] = n[1] * flip;
        faceK[view]![o * 3 + 2] = n[2] * flip;
      };
      const stepK = length / Wk;
      let index = 0;
      needles(new Mesh(), s, 0, stream(seed, 'fraser far shoot needles'), (frame, halfWide, r) => {
        // The same needles at every size: a needle's rank is its own, and a smaller size keeps the lower ranks.
        const rank = (index + 0.5) * 0.7548776662466927;
        index += 1;
        if (rank - Math.floor(rank) >= share) return;
        const halfK = Math.max(halfWide, wide / 2);
        const end = frame(1).c;
        const foot = frame(0).c;
        const long = exact.hypot(end[0] - foot[0], end[1] - foot[1], end[2] - foot[2]);
        const nu = Math.max(8, Math.ceil((long * 1.6) / stepK));
        const nw = Math.max(2, Math.ceil((halfK * 3.2) / stepK));
        for (let a = 0; a <= nu; a += 1) {
          const u = a / nu;
          const f = frame(u);
          const w = widthAt(u);
          const k = Math.min(1, u / 0.5);
          const t = (0.55 + 0.45 * k * k * (3 - 2 * k)) * (0.75 + 0.5 * r);
          for (let b = 0; b <= nw; b += 1) {
            const p = add(f.c, f.w, ((b / nw) * 2 - 1) * halfK * w);
            if (!(Math.abs(p[0]) < part)) putK(0, p, f.n[2] >= 0 ? 1 : 2, t, f.n);
            putK(1, p, f.n[0] >= 0 ? 1 : 2, t, f.n);
          }
        }
      });
      for (let a = 0; a <= Wk * 2; a += 1) {
        const t = a / (Wk * 2);
        const c = shootPoint(s, Math.min(1, (t * length) / s.length));
        if (t * length > s.length) break;
        const radius = lerp(F.stemRadius[0], F.stemRadius[1], t) * (made ? F.needleMake.stem : 1);
        // From above the stem may be drawn wider (the word midrib); from its side it stays as it is.
        const nq = Math.max(2, Math.ceil((radius * stemWide * 3.2) / stepK));
        for (let b = 0; b <= nq; b += 1) {
          const q = (b / nq) * 2 - 1;
          const rise = radius * Math.sqrt(Math.max(0, 1 - q * q));
          putK(0, [c[0] + q * radius * stemWide, c[1], c[2] + rise], 3, 0.9, [q, 0, rise / radius]);
          putK(1, [c[0] + rise, c[1], c[2] + q * radius], 3, 0.9, [rise / radius, 0, q]);
        }
      }
      const tone = new Float32Array(along * across * 2 * 4);
      const lean = new Float32Array(along * across * 2 * 4);
      const each = 1 / (P.fine * P.fine);
      for (let view = 0; view < 2; view += 1) {
        for (let j = 0; j < Hk; j += 1) {
          for (let i = 0; i < Wk; i += 1) {
            const k = whatK[view]![j * Wk + i]!;
            if (k === 0) continue;
            const o = ((view * across + Math.floor(j / P.fine)) * along + Math.floor(i / P.fine)) * 4;
            tone[o] = tone[o]! + Math.min(1, toneK[view]![j * Wk + i]! / 1.25) * each;
            if (k === 3) tone[o + 1] = tone[o + 1]! + each;
            if (k === 1) tone[o + 2] = tone[o + 2]! + each;
            tone[o + 3] = tone[o + 3]! + each;
            for (let c = 0; c < 3; c += 1) lean[o + c] = lean[o + c]! + (0.5 + 0.5 * faceK[view]![(j * Wk + i) * 3 + c]!) * each;
            lean[o + 3] = lean[o + 3]! + each;
          }
        }
      }
      // The cover as it is, and as the plain cut leaves it.
      let cover = 0;
      let cut = 0;
      for (let o = 3; o < tone.length; o += 4) {
        cover += tone[o]!;
        if (tone[o]! >= C.cut) cut += 1;
      }
      return { tone, lean, cover: cover / (along * across * 2), cut: cut / (along * across * 2) };
    };
    const real = F.needleWidth * F.levels[0]!.widen * (made ? F.needleMake.wide : 1);
    // The look word `finecard`: the larger sizes first, the largest of all at the head. Each is every needle at
    // its true width, as the comb's own largest is; the sizes under them are traced as they are without the word.
    for (let up = finer; up >= 1; up -= 1) {
      const got = size(P.along << up, C.across << up, 1, 0);
      tones.push(bytes(got.tone, P.along << up, (C.across << up) * 2));
      leans.push(bytes(got.lean, P.along << up, (C.across << up) * 2));
    }
    let aim = 0;
    for (let k = 0; C.across >> k >= 1; k += 1) {
      const along = Math.max(1, P.along >> k);
      const across = C.across >> k;
      // As wide as `least` pixels where this size is read: a place of it is then 1 over 2 to the `sharper` of a pixel.
      const wide = C.least * exact.pow(2, P.sharper) * (length / along);
      let got = size(along, across, 1, 0);
      // A size whose needles are wide enough as they are keeps their width, and still gives up the few that the
      // coarser places would add to the cover.
      if (k === 0) aim = got.cover;
      else {
        // The share of the needles that holds the cover under the cut: sought between none and all, eight halvings.
        let low = 0;
        let high = 1;
        for (let step = 0; step < 8; step += 1) {
          const mid = (low + high) / 2;
          got = size(along, across, mid, wide > real ? wide : 0);
          if (got.cut > aim) high = mid;
          else low = mid;
        }
      }
      tones.push(bytes(got.tone, along, across * 2));
      leans.push(bytes(got.lean, along, across * 2));
    }
    // Under the size whose two views are one row each, a size is the mean of the one above, down to one place.
    for (const list of [tones, leans]) {
      for (;;) {
        const up = list[list.length - 1]!;
        if (up.width === 1 && up.height === 1) break;
        const width = Math.max(1, up.width >> 1);
        const height = Math.max(1, up.height >> 1);
        const data = new Uint8Array(width * height * 4);
        for (let j = 0; j < height; j += 1) {
          for (let i = 0; i < width; i += 1) {
            for (let c = 0; c < 4; c += 1) {
              const i1 = Math.min(up.width - 1, i * 2 + 1);
              const j1 = Math.min(up.height - 1, j * 2 + 1);
              data[(j * width + i) * 4 + c] = Math.round((up.data[(j * 2 * up.width + i * 2) * 4 + c]! + up.data[(j * 2 * up.width + i1) * 4 + c]! + up.data[(j1 * up.width + i * 2) * 4 + c]! + up.data[(j1 * up.width + i1) * 4 + c]!) / 4);
            }
          }
        }
        list.push({ data, width, height });
      }
    }
    return { tone: tones, lean: leans };
  };
  const side: SideFacings = { upper: kind(1), under: kind(2), underAcross, flatAcross };
  // The kept picture is the means of this tracing, to the byte what it is with the word off: it is kept beside the
  // combed one, so that a room's greens on the fir's page cost no second tracing.
  const plain: KeptPictures = { seed, parted, make, tone: sizes(sums), lean: sizes(leanSums), side };
  keptOf[0] = plain;
  if (!combed) return plain;
  const combedSizes = combSizes();
  const both: KeptPictures = { seed, parted, make, tone: combedSizes.tone, lean: combedSizes.lean, side };
  keptOf[1] = both;
  return both;
}
