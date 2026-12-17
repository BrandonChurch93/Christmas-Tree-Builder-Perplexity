// The linen skirt's shape (B1, S1e): one disc of cloth with a hole for the trunk, cut along one line where it
// closes. The part that stands up lies inside the plain shape the stand-in declares for it (baseProfile in
// ./standin.ts): a cone from the floor at the profile's edge up to the hole. Past that foot the same cloth runs on,
// flat on the floor, out to its reach (trimSettings.skirt.reach). Folds, waves, the hem and the cut all come from
// one height rule and one seed, so the same cloth is made every time.
// Angles are measured as the stand-in measures them: 0 is the +z side (the first view's), x is sin, z is cos.
import * as exact from '../../core/exact';
import { stream } from '../../core/random';
import type { BaseProfile, Gift } from './standin';
import { foldsTall, seatCloth, trimSettings } from './trimSettings';

const TAU = 2 * Math.PI;

interface Fold {
  at: number;
  width: number;
  depth: number;
  end: number;
  bend: number;
  lean: number;
}

interface Wrinkle {
  at: number;
  width: number;
  depth: number;
  mid: number;
  half: number;
  bend: number;
}

/** One ridge of the rumple: a straight run on the floor, highest at its middle and gone at its ends and sides. */
interface Ridge {
  x: number;
  z: number;
  /** The way it runs, as a step of length one on the floor. */
  alongX: number;
  alongZ: number;
  half: number;
  wide: number;
  depth: number;
}

interface Wave {
  turns: number;
  phase: number;
  share: number;
}

/** The footprint of a gift on the cloth, as the cloth's rule reads it. */
export interface Flat {
  x: number;
  z: number;
  cos: number;
  sin: number;
  halfWidth: number;
  halfDepth: number;
}

/**
 * A gift the cloth is drawn out under: its bearing from the trunk, the turn its corners take up to either side
 * (`lo`, `hi`), the trunk as the gift's own frame sees it (`ou`, `ov`), its turn, its half sides, how far the cloth
 * lies past it, and how far out the cloth lies at the two ends of its turn.
 */
export interface Draw {
  at: number;
  lo: number;
  hi: number;
  ou: number;
  ov: number;
  cos: number;
  sin: number;
  halfWidth: number;
  halfDepth: number;
  past: number;
  farLo: number;
  farHi: number;
}

/**
 * How far from the trunk a bearing leaves a gift's footprint grown by `past` all round, its corners round; under
 * zero where the bearing misses it.
 */
function leaves(d: Draw, sinA: number, cosA: number): number {
  const du = sinA * d.cos - cosA * d.sin;
  const dv = sinA * d.sin + cosA * d.cos;
  let far = -1;
  // The two boxes that make the grown footprint's straight sides.
  for (const [hu, hv] of [[d.halfWidth + d.past, d.halfDepth], [d.halfWidth, d.halfDepth + d.past]] as const) {
    let enter = 0;
    let leave = Infinity;
    let hit = true;
    for (const [o, way, h] of [[d.ou, du, hu], [d.ov, dv, hv]] as const) {
      if (Math.abs(way) < 1e-12) {
        if (Math.abs(o) > h) hit = false;
        continue;
      }
      const one = (-h - o) / way;
      const two = (h - o) / way;
      enter = Math.max(enter, Math.min(one, two));
      leave = Math.min(leave, Math.max(one, two));
    }
    if (hit && leave >= enter && leave !== Infinity) far = Math.max(far, leave);
  }
  // The four round corners.
  for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) {
    const u = d.ou - a * d.halfWidth;
    const v = d.ov - b * d.halfDepth;
    const along = u * du + v * dv;
    const under = along * along - (u * u + v * v - d.past * d.past);
    if (under < 0) continue;
    const t = -along + Math.sqrt(under);
    if (t >= 0) far = Math.max(far, t);
  }
  return far;
}

/** What draws the cloth out, for a set of gifts that stand on the floor. */
export function drawsOf(gifts: readonly Gift[]): Draw[] {
  const past = trimSettings.skirt.seat.past;
  return gifts.map((g) => {
    const at = exact.atan2(g.x, g.z);
    const cos = exact.cos(g.turn);
    const sin = exact.sin(g.turn);
    let lo = 0;
    let hi = 0;
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) {
      // A corner as flatsOf's frame has it: across by the width, deep by the depth.
      const u = (a * g.width) / 2;
      const v = (b * g.depth) / 2;
      const x = g.x + u * cos + v * sin;
      const z = g.z - u * sin + v * cos;
      let turn = exact.atan2(x, z) - at;
      turn -= TAU * Math.round(turn / TAU);
      lo = Math.min(lo, turn);
      hi = Math.max(hi, turn);
    }
    const d: Draw = {
      at,
      lo,
      hi,
      ou: -g.x * cos + g.z * sin,
      ov: -g.x * sin - g.z * cos,
      cos,
      sin,
      halfWidth: g.width / 2,
      halfDepth: g.depth / 2,
      past,
      farLo: 0,
      farHi: 0,
    };
    d.farLo = leaves(d, exact.sin(at + lo), exact.cos(at + lo));
    d.farHi = leaves(d, exact.sin(at + hi), exact.cos(at + hi));
    return d;
  });
}

/**
 * How far the rim is drawn out at an angle where it lay at `rimR`: to where the bearing leaves a gift's footprint
 * grown by `past`, and beside the gift falling to nothing over the ease.
 */
function drawnWith(draws: readonly Draw[], angle: number, rimR: number): number {
  const ease = trimSettings.skirt.seat.ease;
  const sinA = exact.sin(angle);
  const cosA = exact.cos(angle);
  let most = 0;
  for (const d of draws) {
    let turn = angle - d.at;
    turn -= TAU * Math.round(turn / TAU);
    const off = turn < d.lo ? d.lo - turn : turn > d.hi ? turn - d.hi : 0;
    if (off >= ease + 0.2) continue;
    most = Math.max(most, leaves(d, sinA, cosA) - rimR);
    if (off > 0 && off < ease) most = Math.max(most, ((turn < d.lo ? d.farLo : d.farHi) - rimR) * (1 - smooth(off / ease)));
  }
  return most;
}

/** Where the drawing out begins on a spoke whose rim lay at `rimR`. */
function drawnFrom(rimR: number): number {
  const S = trimSettings.skirt;
  return S.foot + S.seat.from * (rimR - S.foot);
}

/** Where a place of the cloth as it lay, `r` from the trunk, lies once the spoke is drawn out by `drawn`. */
function drawnOut(r: number, rimR: number, drawn: number): number {
  const from = drawnFrom(rimR);
  return r + drawn * smooth((r - from) / (rimR - from));
}

/** The place of the cloth as it lay that lies `out` from the trunk once the spoke is drawn out: drawnOut read back. */
function drawnBack(out: number, rimR: number, drawn: number): number {
  let low = drawnFrom(rimR);
  if (out <= low) return out;
  if (out >= rimR + drawn) return out - drawn;
  let high = rimR;
  for (let k = 0; k < 48; k += 1) {
    const mid = (low + high) / 2;
    if (drawnOut(mid, rimR, drawn) < out) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** The footprints of a packed set of gifts. */
export function flatsOf(gifts: readonly Gift[]): Flat[] {
  return gifts.map((g) => ({ x: g.x, z: g.z, cos: exact.cos(g.turn), sin: exact.sin(g.turn), halfWidth: g.width / 2, halfDepth: g.depth / 2 }));
}

/** How far a place on the floor is outside a gift's footprint; 0 or less inside it. */
export function outsideFlat(f: Flat, x: number, z: number): number {
  const dx = x - f.x;
  const dz = z - f.z;
  // Into the gift's own frame, as giftNear takes a place into it.
  const across = Math.abs(dx * f.cos - dz * f.sin) - f.halfWidth;
  const deep = Math.abs(dx * f.sin + dz * f.cos) - f.halfDepth;
  if (across <= 0 && deep <= 0) return Math.max(across, deep);
  return exact.hypot(Math.max(across, 0), Math.max(deep, 0));
}

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** A rule for one cloth: every number its height is made from. */
export interface SkirtRule {
  /** The plain shape of the part that stands up. */
  profile: BaseProfile;
  folds: readonly Fold[];
  wrinkles: readonly Wrinkle[];
  rim: readonly Wave[];
  /** The rim's smaller, closer waves. */
  lobes: readonly Wave[];
  lift: readonly Wave[];
  /** The rumple: ridges on the lying part and ripples that run in from the rim. */
  ridges: readonly Ridge[];
  /** Where the cloth is cut, as an angle. */
  seamAt: number;
  flats: readonly Flat[];
  /**
   * The gifts the cloth is drawn out under (the word seat=cloth, trimSettings.skirt.seat). None with the word off
   * or where no gift stands: the cloth as it was.
   */
  draws: readonly Draw[];
  /**
   * The taller folds (decisions (733), point 4 (b), and (765), point 2): the numbers of trimSettings.skirt.tall
   * the cloth's height is made with on every page. Null, by a hand alone (setFoldsTall in ./trimSettings.ts): the
   * cloth as it was.
   */
  tall: typeof trimSettings.skirt.tall | null;
}

function waves(rng: ReturnType<typeof stream>, turns: readonly number[]): Wave[] {
  const list = turns.map((t, i) => ({ turns: t, phase: rng.range(0, TAU), share: 1 / (1 + i * 0.6) }));
  const sum = list.reduce((s, w) => s + w.share, 0);
  return list.map((w) => ({ ...w, share: w.share / sum }));
}

/** A smooth number between -1 and 1 that comes round to itself after one turn. */
function waveAt(list: readonly Wave[], angle: number): number {
  let v = 0;
  for (const w of list) v += w.share * exact.sin(w.turns * angle + w.phase);
  return v;
}

/** The rule of the cloth for a profile and the gifts that stand on it. The same seed gives the same cloth. */
export function skirtRule(profile: BaseProfile, gifts: readonly Gift[] = [], seed: number = trimSettings.skirt.seed): SkirtRule {
  const S = trimSettings.skirt;
  const rng = stream(seed, 'linen skirt');
  // The taller folds are the same folds, where they were, wider and higher: as many numbers are drawn, so the
  // wrinkles, the waves and the cut stay where they are.
  const tall = foldsTall() ? S.tall : null;
  const wide = tall ? tall.width : S.folds.width;
  const deep = tall ? tall.depth : S.folds.depth;
  const folds: Fold[] = [];
  for (let k = 0; k < S.folds.count; k += 1) {
    folds.push({
      at: ((k + rng.range(-S.folds.jitter, S.folds.jitter)) / S.folds.count) * TAU,
      width: rng.range(wide[0], wide[1]),
      depth: rng.range(deep[0], deep[1]),
      end: rng.range(S.folds.end[0], S.folds.end[1]),
      bend: rng.range(-S.folds.bend, S.folds.bend),
      lean: rng.range(-S.folds.lean, S.folds.lean),
    });
  }
  const wrinkles: Wrinkle[] = [];
  for (let k = 0; k < S.wrinkles.count; k += 1) {
    const half = rng.range(S.wrinkles.run[0], S.wrinkles.run[1]) / 2;
    wrinkles.push({
      at: rng.range(0, TAU),
      width: rng.range(S.wrinkles.width[0], S.wrinkles.width[1]),
      depth: rng.range(S.wrinkles.depth[0], S.wrinkles.depth[1]),
      mid: rng.range(S.hole + half, S.reach - half),
      half,
      bend: rng.range(-0.4, 0.4),
    });
  }
  const rim = waves(rng, S.rim.turns);
  const lift = waves(rng, S.rim.liftTurns);
  // The cut lies toward the back, away from the first view.
  const seamAt = Math.PI + rng.range(-0.6, 0.6);
  // The rumple draws from a stream of its own, so the folds, the waves and the cut stay where they were.
  const M = S.rumple;
  const more = stream(seed, 'linen skirt rumple');
  const lobes = waves(more, M.lobes);
  const ridges: Ridge[] = [];
  for (let k = 0; k < M.ridges; k += 1) {
    const at = more.range(0, TAU);
    const r = more.range(M.from, S.reach - M.short);
    const turned = more.range(0, Math.PI);
    ridges.push({
      x: exact.sin(at) * r,
      z: exact.cos(at) * r,
      alongX: exact.cos(turned),
      alongZ: exact.sin(turned),
      half: more.range(M.run[0], M.run[1]) / 2,
      wide: more.range(M.width[0], M.width[1]) / 2,
      depth: more.range(M.depth[0], M.depth[1]),
    });
  }
  for (let k = 0; k < M.ripples; k += 1) {
    // A ripple's middle lies on the rim and it runs along the line to the trunk: half of it is cloth, highest at the rim.
    const at = ((k + more.range(-0.45, 0.45)) / M.ripples) * TAU;
    const r = rimWith(rim, lobes, at);
    ridges.push({
      x: exact.sin(at) * r,
      z: exact.cos(at) * r,
      alongX: exact.sin(at),
      alongZ: exact.cos(at),
      half: more.range(M.rippleRun[0], M.rippleRun[1]),
      wide: more.range(M.rippleWidth[0], M.rippleWidth[1]) / 2,
      depth: more.range(M.rippleDepth[0], M.rippleDepth[1]),
    });
  }
  return { profile, folds, wrinkles, rim, lobes, lift, ridges, seamAt, flats: flatsOf(gifts), draws: seatCloth() ? drawsOf(gifts) : [], tall };
}

/** The rim's distance from the trunk by its two sets of waves. */
function rimWith(rim: readonly Wave[], lobes: readonly Wave[], angle: number): number {
  const S = trimSettings.skirt;
  const large = 0.5 + 0.5 * waveAt(rim, angle);
  const small = 0.5 + 0.5 * waveAt(lobes, angle);
  return S.reach - S.rim.in * ((1 - S.rumple.lobeShare) * large + S.rumple.lobeShare * small);
}

/** The profile's cone at a distance from the trunk: the line the part that stands up lies under. */
export function coneAt(p: BaseProfile, r: number): number {
  if (r <= p.top) return p.height;
  if (r >= p.bottom) return 0;
  return (p.height * (p.bottom - r)) / (p.bottom - p.top);
}

/** How far over the cone's line the cloth may stand at a distance from the trunk (trimSettings.skirt.rim.over). */
export function overAt(p: BaseProfile, r: number): number {
  const R = trimSettings.skirt.rim;
  return R.over * smooth((r - (p.bottom - R.overWithin)) / R.overWithin);
}

/**
 * How far the rim lies from the trunk at an angle: inside the reach, never past it, but where the cloth is drawn
 * out under a gift (rule.draws), and there past the gift's farthest corner.
 */
export function rimAt(rule: SkirtRule, angle: number): number {
  const rimR = rimWith(rule.rim, rule.lobes, angle);
  return rule.draws.length > 0 ? rimR + drawnWith(rule.draws, angle, rimR) : rimR;
}

/**
 * The tent alone: how high the cloth's middle line stands at a distance from the trunk, with no fold on it. `sag`
 * is how far it hangs under the straight line: the cloth's own where none is given.
 */
export function tentAt(p: BaseProfile, r: number, sag: number = trimSettings.skirt.sag): number {
  const S = trimSettings.skirt;
  if (r >= S.foot) return 0;
  const w = (S.foot - Math.max(r, S.hole)) / (S.foot - S.hole);
  // The cloth hangs under the straight line (trimSettings.skirt.sag), and its pleats stand up from there.
  return (p.height - S.collar - S.thick) * exact.pow(w, sag);
}

/** The most the rim's waves lift the cloth at a distance from the trunk. */
function waveMost(r: number): number {
  const S = trimSettings.skirt;
  return S.rim.wave * smooth((r - (S.reach - S.rim.waveFrom)) / (S.rim.waveFrom - S.rim.in));
}

/**
 * How high the cloth's upper face stands over the floor at a place: the thickness, the tent, the folds and wrinkles
 * as far as the cone leaves them room, the rim's waves and the hem. `rimR` is the rim's distance at that angle.
 * The lift of the lapped edge at the cut is not in it (skirtShape adds it to the one edge).
 */
export function clothAt(rule: SkirtRule, r: number, angle: number, rimR: number = rimAt(rule, angle)): number {
  const lay = rule.draws.length > 0 ? rimWith(rule.rim, rule.lobes, angle) : 0;
  const drawn = rule.draws.length > 0 ? drawnWith(rule.draws, angle, lay) : 0;
  if (drawn > 0) {
    // The place is read where the cloth lay before it was drawn out; a gift presses it where it lies now.
    const back = drawnBack(r, lay, drawn);
    return clothWith(rule, back, angle, lay, 0.5 + 0.5 * waveAt(rule.lift, angle), exact.sin(angle) * back, exact.cos(angle) * back, exact.sin(angle) * r, exact.cos(angle) * r);
  }
  return clothWith(rule, r, angle, rimR, 0.5 + 0.5 * waveAt(rule.lift, angle), exact.sin(angle) * r, exact.cos(angle) * r);
}

/** clothAt with what hangs on the angle alone handed in: the rim there, the rim's lift (0 to 1) and the place on the floor. */
function clothWith(rule: SkirtRule, r: number, angle: number, rimR: number, lift: number, x: number, z: number, nowX: number = x, nowZ: number = z): number {
  const S = trimSettings.skirt;
  const p = rule.profile;
  const T = rule.tall;
  // With the taller folds the cloth hangs lower between the trunk and its foot, and so leaves its folds more room.
  const tent = tentAt(p, r, T ? T.sag : S.sag);
  const out = Math.sqrt(Math.max(r, 0) / p.bottom);
  let folds = 0;
  for (const f of rule.folds) {
    if (r >= f.end) continue;
    const t = (r - S.hole) / (f.end - S.hole);
    let turn = angle - (f.at + f.bend * t);
    turn -= TAU * Math.round(turn / TAU);
    const x = (turn * r) / (f.width * out);
    if (x <= -1 || x >= 1) continue;
    const leaned = x + f.lean * (1 - x * x);
    const across = 1 - leaned * leaned;
    folds += f.depth * across * across * (1 - t * t) * (0.6 + 0.4 * smooth((r - S.hole) / 0.04));
  }
  for (const w of rule.wrinkles) {
    const along = (r - w.mid) / w.half;
    if (along <= -1 || along >= 1) continue;
    let turn = angle - (w.at + w.bend * along);
    turn -= TAU * Math.round(turn / TAU);
    const x = (turn * r) / w.width;
    if (x <= -1 || x >= 1) continue;
    const a = 1 - x * x;
    const b = 1 - along * along;
    folds += w.depth * a * a * b * b;
  }
  for (const g of rule.ridges) {
    const dx = x - g.x;
    const dz = z - g.z;
    const along = (dx * g.alongX + dz * g.alongZ) / g.half;
    if (along <= -1 || along >= 1) continue;
    const across = (dz * g.alongX - dx * g.alongZ) / g.wide;
    if (across <= -1 || across >= 1) continue;
    const a = 1 - along * along;
    const b = 1 - across * across;
    // Where the taller folds stand the cloth hangs and is not rumpled: the ridges begin where it comes to lie.
    folds += T ? g.depth * a * a * b * b * smooth((r - T.calm[0]) / (T.calm[1] - T.calm[0])) : g.depth * a * a * b * b;
  }
  const most = waveMost(r);
  const hemAt = (r - (rimR - S.rim.hem / 2)) / (S.rim.hem / 2);
  const hem = hemAt > -1 && hemAt < 1 ? S.rim.hemRise * (1 - hemAt * hemAt) * (1 - hemAt * hemAt) : 0;
  // The room over this place: what the cone and the named number over it leave, less all that stands here already.
  const room = coneAt(p, r) + overAt(p, r) - S.thick - tent - most * lift * lift - S.rim.hemRise - S.seam.lift - 0.0005;
  // No place stands higher on its folds than the cap, and no higher than the cone leaves room for: a pleat keeps
  // its own height while there is room and is pressed soft and flat under the cone's line where there is not.
  const roomy = Math.min(T ? T.cap : S.folds.cap, Math.max(0, room));
  const full = roomy > 0 ? folds / roomy : 0;
  const pleats = roomy > 0 ? (roomy * full) / Math.sqrt(Math.sqrt(1 + full * full * full * full)) : 0;
  // Under a gift the cloth lies flat, and it comes back to its folds a little way from the box.
  let free = 1;
  for (const f of rule.flats) {
    // A box too far off to flatten this place is not measured to the corner.
    const dx = nowX - f.x;
    const dz = nowZ - f.z;
    const near = S.flat.margin + S.flat.ease;
    if (Math.abs(dx * f.cos - dz * f.sin) - f.halfWidth >= near || Math.abs(dx * f.sin + dz * f.cos) - f.halfDepth >= near) continue;
    free = Math.min(free, smooth((outsideFlat(f, nowX, nowZ) - S.flat.margin) / S.flat.ease));
  }
  // The hem too is pressed flat under a box.
  return S.thick + tent + free * (pleats + most * lift * lift + hem);
}

/** One shape of the cloth, ready to be drawn. */
export interface SkirtShape {
  positions: Float32Array;
  normals: Float32Array;
  /** Three numbers a corner: the place in the cloth's own flat sheet (metres, two numbers), then how hollow the place is, 0 to 1. */
  cloth: Float32Array;
  index: Uint32Array;
  triangles: number;
}

/**
 * The cloth as a mesh for one of the three shapes (0 the nearest). Rings run from the hole to the rim and spokes
 * round from one edge of the cut to the other; the first edge laps over the last and is lifted where it does.
 */
export function skirtShape(rule: SkirtRule, level: 0 | 1 | 2): SkirtShape {
  const S = trimSettings.skirt;
  const { rings, spokes } = S.shapes[level];
  // The length of the tent's line from the hole, so the cloth's own sheet is not stretched where it climbs.
  const STEPS = 256;
  const sag = rule.tall ? rule.tall.sag : S.sag;
  const run = new Float64Array(STEPS + 1);
  for (let i = 1; i <= STEPS; i += 1) {
    const a = S.hole + ((S.reach - S.hole) * (i - 1)) / STEPS;
    const b = S.hole + ((S.reach - S.hole) * i) / STEPS;
    run[i] = run[i - 1]! + exact.hypot(b - a, tentAt(rule.profile, b, sag) - tentAt(rule.profile, a, sag));
  }
  const runAt = (r: number): number => {
    const t = Math.min(1, Math.max(0, (r - S.hole) / (S.reach - S.hole))) * STEPS;
    const i = Math.min(STEPS - 1, Math.floor(t));
    return run[i]! + (run[i + 1]! - run[i]!) * (t - i);
  };
  // A ring's share of the way from the hole to the rim: even up to the hem, then the hem's middle and the rim.
  const ringShare = (i: number, rimR: number): number => {
    if (i >= rings) return 1;
    const hemFrom = (rimR - S.rim.hem - S.hole) / (rimR - S.hole);
    if (i === rings - 1) return hemFrom + (1 - hemFrom) * 0.5;
    return (hemFrom * i) / (rings - 2);
  };
  const top = (rings + 1) * (spokes + 1);
  const count = top + 2 * (spokes + 1) * 2;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const cloth = new Float32Array(count * 3);
  // The cut: the first edge lies past the cut's line, over the last edge, by `lap` at the reach and by less
  // toward the hole, as two edges of one straight cut do. So a spoke keeps one angle from the hole to the rim.
  const lapTurn = S.seam.lap / S.reach;
  const heights = new Float64Array(top);
  const radii = new Float64Array(top);
  for (let j = 0; j <= spokes; j += 1) {
    const u = j / spokes;
    const angle = rule.seamAt - lapTurn + u * (TAU + lapTurn);
    const sin = exact.sin(angle);
    const cos = exact.cos(angle);
    // The rim as the cloth lay; where a gift draws the cloth out, `drawn` is how far (0 where none does).
    const rimR = rimWith(rule.rim, rule.lobes, angle);
    const drawn = rule.draws.length > 0 ? drawnWith(rule.draws, angle, rimR) : 0;
    const hemOut = drawn > 0 ? drawnOut(rimR - S.rim.hem, rimR, drawn) : 0;
    const lift = 0.5 + 0.5 * waveAt(rule.lift, angle);
    for (let i = 0; i <= rings; i += 1) {
      const o = i * (spokes + 1) + j;
      // `r` is the place as the cloth lay, `out` where it lies now. A spoke drawn out keeps its rings evenly
      // apart as it lies now, from the hole to the hem.
      let r = S.hole + (rimR - S.hole) * Math.min(1, Math.max(0, ringShare(i, rimR)));
      let out = r;
      if (drawn > 0) {
        if (i <= rings - 2) {
          out = S.hole + ((hemOut - S.hole) * i) / (rings - 2);
          r = drawnBack(out, rimR, drawn);
        } else {
          out = drawnOut(r, rimR, drawn);
        }
      }
      const fromEdge = u * (TAU + lapTurn) * r;
      const eased = Math.max(0, 1 - fromEdge / S.seam.ease);
      const here = drawn > 0 ? clothWith(rule, r, angle, rimR, lift, sin * r, cos * r, sin * out, cos * out) : clothWith(rule, r, angle, rimR, lift, sin * r, cos * r);
      heights[o] = here;
      radii[o] = out;
      positions[o * 3] = sin * out;
      positions[o * 3 + 1] = here + S.seam.lift * eased * eased;
      positions[o * 3 + 2] = cos * out;
      // The cloth's own sheet is not stretched by the drawing out: it runs on by as much as the place moved.
      const run = drawn > 0 ? runAt(r) + (out - r) : runAt(r);
      cloth[o * 3] = sin * run;
      cloth[o * 3 + 1] = cos * run;
    }
  }
  for (let i = 0; i <= rings; i += 1) {
    for (let j = 0; j <= spokes; j += 1) {
      const o = i * (spokes + 1) + j;
      // Round the cloth and out along it, from the corners to either side; their cross product stands up from the cloth.
      const a = (i * (spokes + 1) + Math.max(0, j - 1)) * 3;
      const b = (i * (spokes + 1) + Math.min(spokes, j + 1)) * 3;
      const c = (Math.max(0, i - 1) * (spokes + 1) + j) * 3;
      const d = (Math.min(rings, i + 1) * (spokes + 1) + j) * 3;
      const rx = positions[b]! - positions[a]!;
      const ry = positions[b + 1]! - positions[a + 1]!;
      const rz = positions[b + 2]! - positions[a + 2]!;
      const ox = positions[d]! - positions[c]!;
      const oy = positions[d + 1]! - positions[c + 1]!;
      const oz = positions[d + 2]! - positions[c + 2]!;
      let nx = oy * rz - oz * ry;
      let ny = oz * rx - ox * rz;
      let nz = ox * ry - oy * rx;
      if (ny < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      normals[o * 3] = nx / len;
      normals[o * 3 + 1] = ny / len;
      normals[o * 3 + 2] = nz / len;
      // How hollow: how far the cloth to either side round the trunk, `reach` away, stands over this place.
      const r = radii[o]!;
      const apart = ((TAU + lapTurn) * r) / spokes;
      const k = Math.max(1, Math.round(S.hollow.reach / apart));
      const left = heights[i * (spokes + 1) + Math.max(0, j - k)]!;
      const right = heights[i * (spokes + 1) + Math.min(spokes, j + k)]!;
      const over = (left + right) / 2 - heights[o]!;
      const hollow = Math.min(S.hollow.most, Math.max(0, (over / (k * apart)) * S.hollow.each));
      // The ring at the hem's inner side carries the line of stitching.
      cloth[o * 3 + 2] = i === rings - 2 ? Math.max(hollow, S.rim.stitch) : hollow;
    }
  }
  // The two edges: the rim goes down to the floor, and the hole's edge turns down round the trunk.
  const rimTop = top;
  const rimFoot = top + (spokes + 1);
  const holeTop = top + 2 * (spokes + 1);
  const holeFoot = top + 3 * (spokes + 1);
  for (let j = 0; j <= spokes; j += 1) {
    const outer = (rings * (spokes + 1) + j) * 3;
    const inner = j * 3;
    const copy = (to: number, from: number, y: number, pull: number, sign: number): void => {
      const x = positions[from]!;
      const z = positions[from + 2]!;
      const r = exact.hypot(x, z) || 1;
      positions[to * 3] = x * (1 - pull / r);
      positions[to * 3 + 1] = y;
      positions[to * 3 + 2] = z * (1 - pull / r);
      normals[to * 3] = (sign * x) / r;
      normals[to * 3 + 1] = 0;
      normals[to * 3 + 2] = (sign * z) / r;
      cloth[to * 3] = cloth[from]!;
      cloth[to * 3 + 1] = cloth[from + 1]!;
      cloth[to * 3 + 2] = cloth[from + 2]!;
    };
    copy(rimTop + j, outer, positions[outer + 1]!, 0, 1);
    // The rim's edge is as thick as the hem: where a wave lifts the rim, the floor's shade shows under it.
    copy(rimFoot + j, outer, Math.max(0, positions[outer + 1]! - S.rim.edge), 0.0008, 1);
    copy(holeTop + j, inner, positions[inner + 1]!, 0, -1);
    copy(holeFoot + j, inner, positions[inner + 1]! - S.holeTurn, 0.004, -1);
    cloth[(holeFoot + j) * 3 + 2] = S.hollow.most;
  }
  const index = new Uint32Array(rings * spokes * 6 + 2 * spokes * 6);
  let k = 0;
  const quad = (a0: number, a1: number, b0: number, b1: number): void => {
    index[k] = a0;
    index[k + 1] = b0;
    index[k + 2] = a1;
    index[k + 3] = a1;
    index[k + 4] = b0;
    index[k + 5] = b1;
    k += 6;
  };
  for (let i = 0; i < rings; i += 1) {
    for (let j = 0; j < spokes; j += 1) {
      const o = i * (spokes + 1) + j;
      quad(o, o + 1, o + spokes + 1, o + spokes + 2);
    }
  }
  for (let j = 0; j < spokes; j += 1) {
    quad(rimTop + j, rimTop + j + 1, rimFoot + j, rimFoot + j + 1);
    quad(holeFoot + j, holeFoot + j + 1, holeTop + j, holeTop + j + 1);
  }
  return { positions, normals, cloth, index, triangles: index.length / 3 };
}
