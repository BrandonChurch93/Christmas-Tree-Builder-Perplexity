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

type NeedleFrame = (u: number) => { c: V3; a: V3; w: V3; n: V3 };

function needles(m: Mesh, s: Shoot, level: number, rng: Rng, trace?: (frame: NeedleFrame, half: number, seed: number) => void): number {
  const F = lookSettings.fraser;
  // A traced shoot carries its needles at their true number and width: it is the picture a far shoot is drawn from.
  const rule = trace ? F.levels[0]! : level === 3 ? F.thin : F.levels[level]!;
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
    // More needles stand at the foot of a shoot than at its tip.
    const t = lerp(0.03, 0.985, exact.pow((i + r1 * 0.8) / count, F.footDense));
    const phi = turn + i * GOLDEN + (r2 - 0.5) * 0.5;
    const cs = exact.cos(phi);
    const sn = exact.sin(phi);
    // Needles stand all round the upper side and the sides of the shoot. One that starts under it turns out to
    // its own side and up by its own amount, anywhere from a little under level to well above it, so the sides
    // are a brush and no two rows lie flat. Those on top stand up and are shorter.
    const onTop = Math.max(sn, 0);
    const fan = lerp(F.underFan[0], F.underFan[1], r5) * RAD;
    // A needle on top keeps over the stem, but the top parts a little down the middle and the stem shows from above.
    const outSide = sn < 0 ? (cs < 0 ? -1 : 1) * exact.cos(fan) : (cs < 0 ? -1 : 1) * Math.max(Math.abs(cs) * (1 - F.topOver * onTop), F.topPart);
    // No two needles leave in quite the same plane.
    const outUp = sn < 0 ? exact.sin(fan) : sn * F.combLift + F.combUp + (r5 - 0.5) * F.sweepJitter[1];
    const out = unit(add(scale(s.side, outSide), s.up, outUp));
    // A needle on top of the shoot lies more along it.
    const sweep = (lerp(F.sweep[0], F.sweep[1], t * t) * (1 - F.topAlong * onTop) + (r3 - 0.5) * F.sweepJitter[0]) * RAD;
    const dir = unit(add(scale(s.along, exact.cos(sweep)), out, exact.sin(sweep)));
    // A little shorter at the base and at the tip of the shoot: its sides run nearly parallel and its end is blunt, as on T1.
    const shape = F.shootShape[0] + F.shootShape[1] * exact.sin(Math.PI * Math.min(1, 0.12 + t * 0.95));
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
    const face = unit(add(add(add(scale(s.up, F.needleFace[0]), out, F.needleFace[1]), s.along, F.needleFace[2]), s.side, (r3 - 0.5) * F.twist));
    const frame = (u: number): { c: V3; a: V3; w: V3; n: V3 } => {
      const c = add(add(add(base, dir, length * u), s.up, bow * u * u), s.along, curl * u * u);
      const a = unit(add(add(scale(dir, length), s.up, 2 * bow * u), s.along, 2 * curl * u));
      const w = unit(cross(a, face));
      return { c, a, w, n: cross(w, a) };
    };
    const seed = r4;
    if (trace) trace(frame, half, seed);
    else if (level === 0) {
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
  // A baked upright card shows whole pictures of the shoot, so it stands as tall as the flat card is broad.
  const whole = F.card.baked.on;
  quad(s.up, whole ? -1 : -F.card.under, whole ? 1 : F.card.over, s.side, 1);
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
 */
export function shootPicture(seed: number): ShootPictureLevel[] {
  return shootPictures(seed).tone;
}

/**
 * The second picture of a far shoot, place for place with the first: which way the needles seen at each place
 * face on the whole (red to the shoot's side, green along it, blue up, each from -1 to 1 held as 0 to 1, times the
 * cover). Where needles face many ways the mean is short, and the light on the far shoot is evened out by as much.
 */
export function shootLean(seed: number): ShootPictureLevel[] {
  return shootPictures(seed).lean;
}

/** The two kinds of faces a far shoot shows from its side: see shootSideFacings. */
export interface SideFacings {
  upper: V3;
  under: V3;
  /** The under sides' needles: the mean of across times across, nine numbers, row by row (side, along, up). */
  underAcross: number[];
}

/**
 * The far shoot's picture from its side shows two kinds of faces at once: upper sides and under sides, which face
 * nearly opposite ways. Their mean facings over the whole picture, each kind by itself (to the shoot's side, along
 * it, up): the mean of one kind is nearly full length, the mean of both together is short and tells neither.
 * A needle is round across, so its edges take a lamp its flat face does not: for the under sides seen, which way
 * the needles' breadth lies on the whole is kept too, as the mean of across times across.
 */
export function shootSideFacings(seed: number): SideFacings {
  return shootPictures(seed).side;
}

let kept: { seed: number; tone: ShootPictureLevel[]; lean: ShootPictureLevel[]; side: SideFacings } | null = null;

function shootPictures(seed: number): { tone: ShootPictureLevel[]; lean: ShootPictureLevel[]; side: SideFacings } {
  if (kept && kept.seed === seed) return kept;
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
  };
  const RINGS = rings();
  const widthAt = (u: number): number => {
    for (let r = 1; r < RINGS.length; r += 1) {
      const [u1, w1] = RINGS[r]!;
      const [u0, w0] = RINGS[r - 1]!;
      if (u <= u1) return lerp(w0, w1, (u - u0) / Math.max(u1 - u0, 1e-6));
    }
    return RINGS[RINGS.length - 1]![1];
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
        put(0, p, f.n[2] >= 0 ? 1 : 2, t, f.n);
        put(1, p, f.n[0] >= 0 ? 1 : 2, t, f.n, f.w);
      }
    }
  });
  for (let a = 0; a <= W * 2; a += 1) {
    const t = a / (W * 2);
    const c = shootPoint(s, Math.min(1, (t * length) / s.length));
    if (t * length > s.length) break;
    const radius = lerp(F.stemRadius[0], F.stemRadius[1], t);
    const nq = Math.max(2, Math.ceil((radius * 3.2) / step));
    for (let b = 0; b <= nq; b += 1) {
      const q = (b / nq) * 2 - 1;
      const rise = radius * Math.sqrt(Math.max(0, 1 - q * q));
      put(0, [c[0] + q * radius, c[1], c[2] + rise], 3, 0.9, [q, 0, rise / radius]);
      put(1, [c[0] + rise, c[1], c[2] + q * radius], 3, 0.9, [rise / radius, 0, q]);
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
  kept = { seed, tone: sizes(sums), lean: sizes(leanSums), side: { upper: kind(1), under: kind(2), underAcross } };
  return kept;
}

/** The four pictures of a baked far shoot, place for place, each with its smaller sizes. */
export interface BakedShoot {
  /** Of each place's cover: the shade under the brush (red), the stem's share (green), the share that shows a needle's upper side (blue); and the cover itself. */
  tone: ShootPictureLevel[];
  /** Which way the upper sides (and the stem) seen at each place look on the whole (side, along, up, each from -1 to 1 held as 0 to 1), times their share of the place; the fourth number is that share. */
  lean: ShootPictureLevel[];
  /** The same for the under sides seen there: each kind of face takes a lamp by its own facing. */
  under: ShootPictureLevel[];
  /** Of each place's cover: the silver bands of the under sides seen (red), the pale feet of needles (green), the shine line's share of the upper sides (blue) and of all needle faces (the fourth number). */
  parts: ShootPictureLevel[];
  /** Which way the needles seen at each place run on the whole, held like the facings, times the cover. */
  axis: ShootPictureLevel[];
}

let keptBaked: { seed: number; baked: BakedShoot } | null = null;

/**
 * The pictures a baked far shoot is drawn from: one shoot of the near spray, every needle at its true number, width
 * and place, taken once from five sides, one above the other in the picture: from above, from beside it, from below,
 * and from beside it a part of the way over and a part of the way under. Each view keeps the nearest face at every fine place, so the face that
 * shows is the face the near spray shows from that side. A place holds what the near needles' own light rule asks
 * of a needle: which side of it is seen, which way that face looks, which way the needle runs, the shade at its foot,
 * its silver bands, its pale foot and where its shine line lies. The smaller sizes are the means of the larger,
 * worked out here, cover and all, so a needle finer than a pixel is its share of the place and nothing jumps.
 * Pure numbers: the same seed always gives the same bytes.
 */
export function shootBaked(seed: number): BakedShoot {
  if (keptBaked && keptBaked.seed === seed) return keptBaked.baked;
  const F = lookSettings.fraser;
  const P = F.card.picture;
  const W = P.along * P.fine;
  const H = P.across * P.fine;
  // The sides the shoot is taken from, each as the direction toward the lens in the shoot's own directions
  // (side, along, up): above, beside, below, then from beside it a part of the way over and a part of the way under.
  const tilt = (F.card.baked.tilt * Math.PI) / 180;
  const TOWARD: readonly V3[] = [
    [0, 0, 1],
    [1, 0, 0],
    [0, 0, -1],
    [exact.cos(tilt), 0, exact.sin(tilt)],
    [exact.cos(tilt), 0, -exact.sin(tilt)],
  ];
  const VIEWS = TOWARD.length;
  const half = F.card.half;
  const length = F.shootLength + F.card.past;
  const s: Shoot = { from: [0, 0, 0], along: [0, 1, 0], side: [1, 0, 0], up: [0, 0, 1], length: F.shootLength, size: 1 };
  const near = new Float32Array(VIEWS * W * H).fill(-1e9);
  // At each fine place of each view: 0 nothing, 1 a needle, 3 stem; and how much of a needle's face there is its
  // upper side, by the near needles' own rule (1 on the top, 0 underneath, between on its edges).
  const what = new Uint8Array(VIEWS * W * H);
  const tops = new Float32Array(VIEWS * W * H);
  // The shade under the brush, the silver bands, the pale foot and the shine line of the face seen there.
  const held = new Float32Array(VIEWS * W * H * 4);
  const face = new Float32Array(VIEWS * W * H * 3);
  const runs = new Float32Array(VIEWS * W * H * 3);
  const step01 = (a: number, b: number, x: number): number => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const B = F.underBands.edges;
  const put = (view: number, p: V3, top: number, n: V3, a: V3, shade: number, band: number, foot: number, line: number): void => {
    const i = Math.floor((p[1] / length) * W);
    const d = TOWARD[view]!;
    // The flat card lies in the plane the needles spread in, the upright card in the plane across it: a view's
    // place on its card is where the line of sight through the thing meets that plane.
    const across = d[0] === 0 ? p[0] : p[2] - (p[0] * d[2]) / d[0];
    const j = Math.floor((across / half) * 0.5 * H + 0.5 * H);
    if (i < 0 || i >= W || j < 0 || j >= H) return;
    const o = (view * H + j) * W + i;
    const depth = p[0] * d[0] + p[2] * d[2];
    if (depth <= near[o]!) return;
    near[o] = depth;
    what[o] = top < 0 ? 3 : 1;
    tops[o] = Math.max(top, 0);
    held[o * 4] = shade;
    held[o * 4 + 1] = band;
    held[o * 4 + 2] = foot;
    held[o * 4 + 3] = line;
    for (let c = 0; c < 3; c += 1) {
      face[o * 3 + c] = n[c]!;
      runs[o * 3 + c] = a[c]!;
    }
  };
  const RINGS = rings();
  const widthAt = (u: number): number => {
    for (let r = 1; r < RINGS.length; r += 1) {
      const [u1, w1] = RINGS[r]!;
      const [u0, w0] = RINGS[r - 1]!;
      if (u <= u1) return lerp(w0, w1, (u - u0) / Math.max(u1 - u0, 1e-6));
    }
    return RINGS[RINGS.length - 1]![1];
  };
  const step = length / W;
  // The same needles, from the same stream, as the far shoot's first pictures are traced from.
  needles(new Mesh(), s, 0, stream(seed, 'fraser far shoot needles'), (frame, halfWide) => {
    const end = frame(1).c;
    const foot = frame(0).c;
    const long = exact.hypot(end[0] - foot[0], end[1] - foot[1], end[2] - foot[2]);
    const nu = Math.max(8, Math.ceil((long * 1.6) / step));
    const thick = F.needleThick / 2;
    for (let a = 0; a <= nu; a += 1) {
      const u = a / nu;
      const f = frame(u);
      const wide = widthAt(u);
      // The near needle's own rules: darker at its foot under the brush, a pale foot where it joins the twig.
      const shade = 0.55 + 0.45 * step01(0, 0.5, u);
      const pale = (1 - step01(0, 0.08, u)) * 0.6;
      // The near needle is a closed shape, flat on top and underneath with slanted edges: its own section is
      // traced, so seen edge on it keeps its thickness and shows the faces the near needle shows.
      for (let q = 0; q < SECTION.length; q += 1) {
        const from = SECTION[q]!;
        const to = SECTION[(q + 1) % SECTION.length]!;
        const facing = (at: readonly [number, number, number, number, number]): V3 => (at[4] === 0 ? scale(f.w, at[3]) : unit(add(scale(f.n, at[4]), f.w, at[3])));
        const n0 = facing(from);
        const n1 = facing(to);
        const dx = (to[0] - from[0]) * halfWide * wide;
        const dy = (to[1] - from[1]) * thick;
        const ne = Math.max(1, Math.ceil((Math.sqrt(dx * dx + dy * dy) * 1.6) / step));
        for (let e = 0; e < ne; e += 1) {
          const t = e / ne;
          const across = lerp(from[0], to[0], t);
          const p = add(add(f.c, f.w, across * halfWide * wide), f.n, lerp(from[1], to[1], t) * thick);
          const n = unit([lerp(n0[0], n1[0], t), lerp(n0[1], n1[1], t), lerp(n0[2], n1[2], t)]);
          const top = step01(-0.35, 0.35, lerp(from[2], to[2], t));
          const off = Math.abs(across);
          const band = step01(B[0]!, B[1]!, off) * (1 - step01(B[2]!, B[3]!, off)) * step01(0.04, 0.14, u) * 0.9;
          const line = 1 - step01(0.1, 0.38, off);
          for (let view = 0; view < VIEWS; view += 1) {
            const d = TOWARD[view]!;
            // A face turned well away from this side is hidden behind the needle's own nearer faces.
            if (n[0] * d[0] + n[2] * d[2] < -0.3) continue;
            put(view, p, top, n, f.a, shade, band, pale, line);
          }
        }
      }
    }
  });
  for (let a = 0; a <= W * 2; a += 1) {
    const t = a / (W * 2);
    if (t * length > s.length) break;
    const c = shootPoint(s, Math.min(1, (t * length) / s.length));
    const radius = lerp(F.stemRadius[0], F.stemRadius[1], t);
    const nq = Math.max(2, Math.ceil((radius * 3.2) / step));
    for (let b = 0; b <= nq; b += 1) {
      const q = (b / nq) * 2 - 1;
      const rise = radius * Math.sqrt(Math.max(0, 1 - q * q));
      // A stem keeps 0.7 of its light under the brush, as the near stem does.
      for (let view = 0; view < VIEWS; view += 1) {
        const d = TOWARD[view]!;
        const round = rise / radius;
        put(view, [c[0] + q * radius * d[2] + rise * d[0], c[1], c[2] - q * radius * d[0] + rise * d[2]], -1, [q * d[2] + round * d[0], 0, -q * d[0] + round * d[2]], s.along, 0.7, 0, 0, 0);
      }
    }
  }
  const width0: number = P.along;
  const height0: number = P.across * VIEWS;
  const tone = new Float32Array(width0 * height0 * 4);
  const lean = new Float32Array(width0 * height0 * 4);
  const under = new Float32Array(width0 * height0 * 4);
  const parts = new Float32Array(width0 * height0 * 4);
  const axis = new Float32Array(width0 * height0 * 4);
  const fine = P.fine * P.fine;
  for (let view = 0; view < VIEWS; view += 1) {
    for (let j = 0; j < H; j += 1) {
      for (let i = 0; i < W; i += 1) {
        const f = (view * H + j) * W + i;
        const k = what[f]!;
        if (k === 0) continue;
        const o = ((view * P.across + Math.floor(j / P.fine)) * width0 + Math.floor(i / P.fine)) * 4;
        tone[o] = tone[o]! + held[f * 4]! / fine;
        if (k === 3) tone[o + 1] = tone[o + 1]! + 1 / fine;
        // Wood counts with the upper sides, as it does near.
        const top = k === 3 ? 1 : tops[f]!;
        if (k !== 3) tone[o + 2] = tone[o + 2]! + top / fine;
        tone[o + 3] = tone[o + 3]! + 1 / fine;
        if (k !== 3) {
          parts[o] = parts[o]! + ((1 - top) * held[f * 4 + 1]!) / fine;
          parts[o + 1] = parts[o + 1]! + held[f * 4 + 2]! / fine;
          parts[o + 2] = parts[o + 2]! + (top * held[f * 4 + 3]!) / fine;
          parts[o + 3] = parts[o + 3]! + held[f * 4 + 3]! / fine;
        }
        for (let c = 0; c < 3; c += 1) {
          const way = 0.5 + 0.5 * face[f * 3 + c]!;
          lean[o + c] = lean[o + c]! + (top * way) / fine;
          under[o + c] = under[o + c]! + ((1 - top) * way) / fine;
          axis[o + c] = axis[o + c]! + (0.5 + 0.5 * runs[f * 3 + c]!) / fine;
        }
        lean[o + 3] = lean[o + 3]! + top / fine;
        under[o + 3] = under[o + 3]! + (1 - top) / fine;
        axis[o + 3] = axis[o + 3]! + 1 / fine;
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
  keptBaked = { seed, baked: { tone: sizes(tone), lean: sizes(lean), under: sizes(under), parts: sizes(parts), axis: sizes(axis) } };
  return keptBaked.baked;
}
