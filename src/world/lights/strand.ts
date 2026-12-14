// The strand of lights (kit/02-SUBJECT.md, The lights): wire wound round the tree from the bottom up, a bulb
// every few inches, pushed a little way into the tree. Everything is in metres, y up, the trunk on the y axis.
//
// STAND-IN: the wire follows the outline of the tree, not its branches. Phase 3 rests it on the grown branches
// and lets it dip between them (kit/03-METHOD.md, The lights).
import * as exact from '../../core/exact';
import { laySeen, layTop, lookSettings } from '../../core/lookSettings';
import { stream } from '../../core/random';
import { reachAt, type GrownTree } from '../tree/grow';
import { clearOfWood, hasAir, seenFromOutside, strayLine, tipsAt, woodWithin, type Laid } from './lay';
import { walkWire } from './walk';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['micro-strand', 'strand-wire', 'light-amount'] as const;

/** Floats per bulb: x y z, then its place along the wire from 0 (the plug end, at the bottom) to 1 (the top). */
export const BULB_FLOATS = 4;
/** Floats per point of the wire's line: x y z. */
export const WIRE_FLOATS = 3;
/** How thick the wire is, in metres: two twisted strands. A first number, open to tuning. */
export const WIRE_WIDTH = 0.004;

export interface Strand {
  bulbs: Float32Array;
  count: number;
  /**
   * The line the wire follows from the bottom of the tree to the top, as points close enough together to be read
   * as straight pieces. The bulbs sit on it, each a few millimetres off. Empty for an empty strand.
   */
  wire: Float32Array;
  wirePoints: number;
  /** Metres of wire between two bulbs. 0 for an empty strand. */
  spacing: number;
  /** Metres of wire from the bottom of the tree to the top. */
  length: number;
  /** Times the wire goes round the tree. */
  turns: number;
  /** True while the path is a stand-in. */
  standIn: boolean;
  /** Only on a wire laid on the real twigs: what it tells of its rests and its dips. */
  laid?: Laid;
}

/**
 * Whether a tree's strand is the real one, laid on its twigs: the real Fraser fir with the lights' own switch on
 * (?look=fraser,lights). Every other tree, and the fir with either switch off, carries the stand-in's winding.
 */
export function strandIsReal(tree: Pick<GrownTree, 'species'>): boolean {
  return tree.species === 'fraser' && lookSettings.fraser.real && lookSettings.lights.real;
}

/** The wire lies this far inside the tips of the branches. */
export const STRAND_INSET = 0.05;
/** A bulb is never closer to the trunk than this. */
const NEAREST_TRUNK = 0.03;
/** How far a bulb may sit off the wire's line, so the strand does not read as ruled: out or in, and up or down. */
const WOBBLE_OUT = 0.012;
const WOBBLE_UP = 0.008;
/** Steps the outline is walked in. */
const STEPS = 4000;

/** How far the wire is from the trunk at a height. */
export function strandReach(tree: Pick<GrownTree, 'species' | 'height' | 'reach' | 'lowest'>, y: number): number {
  // The real Fraser fir, behind the look switch, has its own depth: its sprays are open and the balls hang at their tips.
  const inset = tree.species === 'fraser' && lookSettings.fraser.real ? lookSettings.fraser.growth.strandInset : STRAND_INSET;
  return Math.max(NEAREST_TRUNK, reachAt(tree, y) - inset);
}

/**
 * Winds a strand of `count` bulbs round a tree, from its lowest whorl to its highest.
 * The bulbs share the surface evenly: the wire between two bulbs is as long as the gap between two turns,
 * so more bulbs means more turns and closer bulbs. The same tree, count and seed always give the same strand.
 */
export function windStrand(tree: GrownTree, count: number, seed: number): Strand {
  const n = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  if (n === 0) return { bulbs: new Float32Array(0), count: 0, wire: new Float32Array(0), wirePoints: 0, spacing: 0, length: 0, turns: 0, standIn: true };

  const bottom = tree.lowest;
  // The stand-in stops at the highest whorl. The real strand goes on a share of the way up the shoots that stand
  // round the leader, as the approved pictures show it.
  const top = strandIsReal(tree) ? tree.highest + (tree.height - tree.highest) * layTop() : tree.highest;
  const dy = (top - bottom) / STEPS;

  // The surface the strand covers, and from it the gap between bulbs.
  let area = 0;
  let before = strandReach(tree, bottom);
  for (let i = 1; i <= STEPS; i += 1) {
    const r = strandReach(tree, bottom + dy * i);
    area += Math.PI * (r + before) * exact.hypot(dy, r - before);
    before = r;
  }
  const spacing = Math.sqrt(area / n);

  // Walk up the outline. For every metre up the slope the wire goes round 1 / spacing times.
  // On the real strand the hand can wind closer where the tree is narrow (lay.rise): the turns of a stretch are
  // then its even share times the stretch's width to the power of minus `rise`, and the whole is scaled so that
  // the winding is as long as the even one: the strand is as long as it is, so it makes more turns. With `rise`
  // at 0 every stretch keeps its even share.
  const rise = strandIsReal(tree) ? lookSettings.lights.lay.rise : 0;
  const least = lookSettings.lights.lay.riseTo * tree.reach;
  const tight = (width: number): number => exact.pow(exact.hypot(width, least), -rise);
  let closer = 1;
  if (rise > 0) {
    const wound = (scale: number): number => {
      let sum = 0;
      let last = strandReach(tree, bottom);
      for (let i = 1; i <= STEPS; i += 1) {
        const r = strandReach(tree, bottom + dy * i);
        const slope = exact.hypot(dy, r - last);
        const mid = (r + last) / 2;
        sum += exact.hypot(slope, mid * (slope / spacing) * Math.PI * 2 * (scale > 0 ? scale * tight(mid) : 1));
        last = r;
      }
      return sum;
    };
    const even = wound(0);
    for (let pass = 0; pass < 4; pass += 1) closer *= even / wound(closer);
  }
  const angle = new Float64Array(STEPS + 1);
  const wire = new Float64Array(STEPS + 1);
  before = strandReach(tree, bottom);
  for (let i = 1; i <= STEPS; i += 1) {
    const r = strandReach(tree, bottom + dy * i);
    const slope = exact.hypot(dy, r - before);
    const turn = (slope / spacing) * Math.PI * 2 * (rise > 0 ? closer * tight((r + before) / 2) : 1);
    angle[i] = angle[i - 1]! + turn;
    wire[i] = wire[i - 1]! + exact.hypot(slope, ((r + before) / 2) * turn);
    before = r;
  }
  const length = wire[STEPS]!;

  // Bulbs at even steps of wire.
  const rng = stream(seed, `strand:${tree.species}:${tree.heightFt}:${n}`);
  const start = rng.range(0, Math.PI * 2);
  const line = new Float32Array((STEPS + 1) * WIRE_FLOATS);
  for (let i = 0; i <= STEPS; i += 1) {
    const y = bottom + dy * i;
    const r = strandReach(tree, y);
    const a = start + angle[i]!;
    line.set([exact.cos(a) * r, y, exact.sin(a) * r], i * WIRE_FLOATS);
  }
  if (strandIsReal(tree)) {
    const strayed = strayLine(tree, line, wire, seed, spacing);
    return realStrand(tree, n, seed, strayed, wire, rng, angle[STEPS]! / (Math.PI * 2));
  }
  const bulbs = new Float32Array(n * BULB_FLOATS);
  let step = 0;
  for (let b = 0; b < n; b += 1) {
    const along = (b + 0.5) / n;
    const at = along * length;
    while (step < STEPS - 1 && wire[step + 1]! < at) step += 1;
    const span = wire[step + 1]! - wire[step]!;
    const f = span > 0 ? (at - wire[step]!) / span : 0;
    const y = bottom + dy * (step + f);
    const a = start + angle[step]! + (angle[step + 1]! - angle[step]!) * f;
    const r = Math.max(NEAREST_TRUNK, strandReach(tree, y) + rng.range(-WOBBLE_OUT, WOBBLE_OUT));
    bulbs.set([exact.cos(a) * r, y + rng.range(-WOBBLE_UP, WOBBLE_UP), exact.sin(a) * r, along], b * BULB_FLOATS);
  }
  return { bulbs, count: n, wire: line, wirePoints: STEPS + 1, spacing, length, turns: angle[STEPS]! / (Math.PI * 2), standIn: true };
}

/**
 * The real strand: the winding laid on the tree's twigs (./lay), and the bulbs at even steps of the laid wire's
 * true length. A bulb sits a little off the wire, out or in and up or down by the seed as on the stand-in, then
 * clear of the wood and inside the tips.
 */
function realStrand(tree: GrownTree, n: number, seed: number, line: Float32Array, guide: Float64Array, rng: ReturnType<typeof stream>, turns: number): Strand {
  const L = lookSettings.lights.lay;
  const SEEN = laySeen();
  const { wire, along, laid } = walkWire(tree, line, guide, seed, n, STEPS + 1);
  const W = lookSettings.lights.walk;
  // The bulbs placed so far, by squares of the space, so that a bulb finds the ones near it.
  const placed = new Map<number, number[]>();
  const square = (x: number, y: number, z: number): number => ((Math.floor(x / L.apart) + 512) * 1024 + (Math.floor(y / L.apart) + 512)) * 1024 + (Math.floor(z / L.apart) + 512);
  const points = along.length;
  const length = along[points - 1]!;
  const bulbs = new Float32Array(n * BULB_FLOATS);
  let step = 0;
  const at: [number, number, number] = [0, 0, 0];
  const S = L.stand;
  const ways = new Float32Array(S.ways * 3);
  // Moves the bulb away from every placed bulb nearer than `apart`, once round. True when it moved.
  const part = (): boolean => {
    let moved = false;
    const cx = Math.floor(at[0] / L.apart);
    const cy = Math.floor(at[1] / L.apart);
    const cz = Math.floor(at[2] / L.apart);
    for (let dx = -1; dx <= 1; dx += 1) for (let dy = -1; dy <= 1; dy += 1) for (let dz = -1; dz <= 1; dz += 1) {
      for (const other of placed.get(((cx + dx + 512) * 1024 + (cy + dy + 512)) * 1024 + (cz + dz + 512)) ?? []) {
        const q = other * BULB_FLOATS;
        let ex = at[0] - bulbs[q]!;
        let ey = at[1] - bulbs[q + 1]!;
        let ez = at[2] - bulbs[q + 2]!;
        const d = exact.hypot(ex, ey, ez);
        if (d >= L.apart) continue;
        // Away from the other bulb; two bulbs at one place part upward.
        if (d < 1e-6) { ex = 0; ey = 1; ez = 0; } else { ex /= d; ey /= d; ez /= d; }
        at[0] += ex * (L.apart - d + 1e-5);
        at[1] += ey * (L.apart - d + 1e-5);
        at[2] += ez * (L.apart - d + 1e-5);
        moved = true;
      }
    }
    return moved;
  };
  // True when the bulb has its room: clear of the wood, inside the tips, near wood, and apart from every placed bulb.
  const fits = (air: number = L.bulb): boolean => {
    if (!hasAir(tree, at[0], at[1], at[2], air)) return false;
    if (exact.hypot(at[0], at[2]) > Math.max(NEAREST_TRUNK, tipsAt(tree, at[0], at[1], at[2]) - L.hang.inside) + 1e-6) return false;
    if (!woodWithin(tree, at[0], at[1], at[2], W.reach)) return false;
    const x = at[0];
    const y = at[1];
    const z = at[2];
    const moved = part();
    at[0] = x;
    at[1] = y;
    at[2] = z;
    return !moved;
  };
  // Where the wire runs in along a bough toward the trunk it carries fewer bulbs than near the tips: the hand
  // leaves the bulbs where they are seen. Each piece of the wire counts by how deep inside the tips it lies, and
  // the bulbs stand at even steps of that count. With `deep` at 1 they stand at even steps of the wire's length.
  const D = L.spread;
  const counted = new Float64Array(points);
  for (let i = 1; i < points; i += 1) {
    const o = i * WIRE_FLOATS;
    const x = (wire[o]! + wire[o - 3]!) / 2;
    const y = (wire[o + 1]! + wire[o - 2]!) / 2;
    const z = (wire[o + 2]! + wire[o - 1]!) / 2;
    const depth = tipsAt(tree, x, y, z) - exact.hypot(x, z);
    // Wire that no eye outside the tree can see carries fewer bulbs again (lay.seen): behind the twigs of its own
    // bough a bulb only lights needles.
    const seen = SEEN.hidden < 1 ? SEEN.hidden + (1 - SEEN.hidden) * seenFromOutside(tree, x, y, z) : 1;
    const weight = Math.min(1, Math.max(D.deep, 1 - (depth - D.shell) / D.fade)) * seen;
    counted[i] = counted[i - 1]! + (along[i]! - along[i - 1]!) * weight;
  }
  const whole = counted[points - 1]!;
  for (let b = 0; b < n; b += 1) {
    const want = ((b + 0.5) / n) * whole;
    while (step < points - 2 && counted[step + 1]! < want) step += 1;
    const span = counted[step + 1]! - counted[step]!;
    const f = span > 0 ? (want - counted[step]!) / span : 0;
    // Its share of the wire's own length, as every reader of a bulb's fourth number takes it.
    let share = length > 0 ? (along[step]! + (along[step + 1]! - along[step]!) * f) / length : (b + 0.5) / n;
    const o = step * WIRE_FLOATS;
    const home: [number, number, number] = [
      wire[o]! + (wire[o + 3]! - wire[o]!) * f,
      wire[o + 1]! + (wire[o + 4]! - wire[o + 1]!) * f,
      wire[o + 2]! + (wire[o + 5]! - wire[o + 2]!) * f,
    ];
    // A bulb hangs off its wire by its socket: toward the tips more than toward the trunk, down more than up.
    const r = exact.hypot(home[0], home[2]) || 1;
    const out = rng.range(L.hang.out[0], L.hang.out[1]);
    const up = rng.range(L.hang.up[0], L.hang.up[1]);
    // A bulb stands off the wood by about a needle's length where there is room, so that it sits among the needle
    // tips and not under them: some way round its point of the wire, by the seed, toward the tips more often than
    // toward the trunk. The ways are tried with the most air first; with no room at all the older rule below hangs it.
    const off = rng.range(S.off[0], S.off[1]);
    for (let k = 0; k < S.ways; k += 1) {
      const y = rng.range(-1, 1);
      const a = rng.range(0, Math.PI * 2);
      const flat = Math.sqrt(Math.max(0, 1 - y * y));
      const wx = exact.cos(a) * flat + (home[0] / r) * S.out;
      const wy = y;
      const wz = exact.sin(a) * flat + (home[2] / r) * S.out;
      const w = exact.hypot(wx, wy, wz) || 1;
      ways.set([wx / w, wy / w, wz / w], k * 3);
    }
    // The hand turns a bulb to where it is seen (lay.seen.turned): of the ways with room, one that is seen from
    // outside the tree comes first.
    let good = false;
    for (const mustSee of SEEN.turned ? [true, false] : [false]) {
      for (let level = 0; !good && level < S.air.length; level += 1) {
        for (let k = 0; !good && k < S.ways; k += 1) {
          at[0] = home[0] + ways[k * 3]! * off;
          at[1] = home[1] + ways[k * 3 + 1]! * off;
          at[2] = home[2] + ways[k * 3 + 2]! * off;
          good = fits(S.air[level]!) && (!mustSee || seenFromOutside(tree, at[0], at[1], at[2]) >= SEEN.well);
        }
      }
    }
    // A bulb that would hang too far from any wood is held at its wire instead.
    for (const hung of good ? [] : [1, 0]) {
      at[0] = home[0] + (home[0] / r) * out * hung;
      at[1] = home[1] + up * hung;
      at[2] = home[2] + (home[2] / r) * out * hung;
      settle(tree, at, home);
      // Two passes of the wire can lie on one twig. A bulb keeps its distance from every bulb placed before it.
      for (let pass = 0; pass < 8; pass += 1) {
        if (!part()) break;
        settle(tree, at, home);
      }
      good = fits();
      if (good) break;
    }
    // Still without its room: the nearest free place round its point of the wire, tried in a fixed order.
    for (let k = 0; !good && k < ROUND.length * FARTHER.length; k += 1) {
      const far = FARTHER[Math.floor(k / ROUND.length)]!;
      const way = ROUND[k % ROUND.length]!;
      at[0] = home[0] + way[0] * far;
      at[1] = home[1] + way[1] * far;
      at[2] = home[2] + way[2] * far;
      good = fits();
    }
    if (!good) {
      // No free place within reach: the bulb stays at its wire, clear of the wood.
      at[0] = home[0];
      at[1] = home[1];
      at[2] = home[2];
      settle(tree, at, home);
    }
    // The leash holds (lay.leash). A bulb the wood sent farther from its point of the wire than its leash takes a
    // free place inside the leash; with none there it moves a little along its wire, never as far as half the way
    // to the next bulb, and takes one there. Its share of the wire moves with it. With no such place it stays
    // where the wood left it: a bulb is never put in wood for its leash.
    if (length > 0 && exact.hypot(at[0] - home[0], at[1] - home[1], at[2] - home[2]) > L.leash) {
      const was = [at[0], at[1], at[2]] as const;
      const here = along[step]! + (along[step + 1]! - along[step]!) * f;
      const room = Math.min(SLIDE_MOST, (0.45 * whole) / n);
      let held = false;
      for (let s = 0; !held && s < SLIDE.length; s += 1) {
        const a = Math.min(length * (1 - 1e-6), Math.max(0, here + SLIDE[s]! * room));
        let i = step;
        while (i > 0 && along[i]! > a) i -= 1;
        while (i < points - 2 && along[i + 1]! < a) i += 1;
        const g = along[i + 1]! > along[i]! ? (a - along[i]!) / (along[i + 1]! - along[i]!) : 0;
        const q = i * WIRE_FLOATS;
        const hx = wire[q]! + (wire[q + 3]! - wire[q]!) * g;
        const hy = wire[q + 1]! + (wire[q + 4]! - wire[q + 1]!) * g;
        const hz = wire[q + 2]! + (wire[q + 5]! - wire[q + 2]!) * g;
        // The ways it would have stood off the wood first, then round the point, nearest first.
        for (let k = 0; !held && k < S.ways + ROUND.length * FARTHER.length; k += 1) {
          const far = k < S.ways ? off : FARTHER[Math.floor((k - S.ways) / ROUND.length)]!;
          if (far > L.leash - LEASH_SLACK) continue;
          const wx = k < S.ways ? ways[k * 3]! : ROUND[(k - S.ways) % ROUND.length]![0];
          const wy = k < S.ways ? ways[k * 3 + 1]! : ROUND[(k - S.ways) % ROUND.length]![1];
          const wz = k < S.ways ? ways[k * 3 + 2]! : ROUND[(k - S.ways) % ROUND.length]![2];
          at[0] = hx + wx * far;
          at[1] = hy + wy * far;
          at[2] = hz + wz * far;
          held = fits();
        }
        if (held) share = a / length;
      }
      if (!held) {
        at[0] = was[0];
        at[1] = was[1];
        at[2] = was[2];
      }
    }
    const key = square(at[0], at[1], at[2]);
    const list = placed.get(key);
    if (list) list.push(b);
    else placed.set(key, [b]);
    bulbs.set([at[0], at[1], at[2], share], b * BULB_FLOATS);
  }
  return { bulbs, count: n, wire, wirePoints: points, spacing: length / n, length, turns, standIn: false, laid };
}

/** Fourteen directions round a point: down first, then the sides, the corners and up. */
const ROUND: readonly (readonly [number, number, number])[] = [
  [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1],
  [0.577, -0.577, 0.577], [-0.577, -0.577, 0.577], [0.577, -0.577, -0.577], [-0.577, -0.577, -0.577],
  [0.577, 0.577, 0.577], [-0.577, 0.577, 0.577], [0.577, 0.577, -0.577], [-0.577, 0.577, -0.577], [0, 1, 0],
];
/** How far from its point of the wire a bulb looks for a free place, nearest first, in metres. */
const FARTHER: readonly number[] = [0.012, 0.018, 0.025, 0.033, 0.042];
/**
 * How a bulb held by its leash moves along its wire: first where it is, then forward and back by these shares of
 * the room it has, which is at most SLIDE_MOST metres of wire. A place counts as inside the leash only when it
 * is LEASH_SLACK metres short of it, since a bulb's share of the wire is stored as a single float.
 */
const SLIDE: readonly number[] = [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1];
const SLIDE_MOST = 0.03;
const LEASH_SLACK = 0.0005;

/**
 * Brings a bulb to a place that is both clear of the wood and inside the tips. Each of the two can undo the other,
 * so they take turns; a bulb they cannot settle goes back to its point of the wire, which is inside the tips, and
 * is cleared of the wood from there.
 */
function settle(tree: GrownTree, at: [number, number, number], home: readonly [number, number, number]): void {
  const L = lookSettings.lights.lay;
  const good = (): boolean => hasAir(tree, at[0], at[1], at[2], L.bulb) && exact.hypot(at[0], at[2]) <= Math.max(NEAREST_TRUNK, tipsAt(tree, at[0], at[1], at[2]) - L.hang.inside) + 1e-6;
  // The tips end at unlike places from one side and height to the next, so a bulb moved clear of the wood may be
  // pulled far in at its new place: a settled bulb is one that is still near its point of the wire as well.
  const near = (): boolean => exact.hypot(at[0] - home[0], at[1] - home[1], at[2] - home[2]) <= L.leash + L.bulb + L.apart;
  for (let pass = 0; pass < 4; pass += 1) {
    clearOfWood(tree, at, home);
    insideTips(tree, at, L.hang.inside);
    if (good() && near()) return;
  }
  // Toward the trunk from its point of the wire, a little at a time, until it is free.
  const r = exact.hypot(home[0], home[2]) || 1;
  for (let k = 0; k <= 12; k += 1) {
    for (const up of [0, 0.008, -0.008, 0.016, -0.016]) {
      at[0] = home[0] - (home[0] / r) * 0.005 * k;
      at[1] = home[1] + up;
      at[2] = home[2] - (home[2] / r) * 0.005 * k;
      if (good()) return;
    }
  }
}

/** Pulls a bulb straight toward the trunk until it is `inside` metres inside the tips at its height. */
function insideTips(tree: GrownTree, at: [number, number, number], inside: number): void {
  const most = Math.max(NEAREST_TRUNK, tipsAt(tree, at[0], at[1], at[2]) - inside);
  const r = exact.hypot(at[0], at[2]);
  if (r <= most || r === 0) return;
  at[0] *= most / r;
  at[2] *= most / r;
}

/** Where point `i` of a strand's wire is. */
export function wirePoint(strand: Pick<Strand, 'wire'>, i: number): { x: number; y: number; z: number } {
  const o = i * WIRE_FLOATS;
  return { x: strand.wire[o]!, y: strand.wire[o + 1]!, z: strand.wire[o + 2]! };
}

/**
 * True when the wire's line comes within `clear` metres of an upright cylinder, which is the room an ornament
 * takes (`ornamentSpace`). It is measured the way two rooms are measured against each other: the wire is level
 * with the room, give or take `clear`, and nearer to its axis there than its radius plus `clear`.
 * The placing rule decides how much air `clear` asks for; this only measures.
 */
export function wireNear(
  strand: Pick<Strand, 'wire' | 'wirePoints'>,
  room: { x: number; z: number; top: number; bottom: number; radius: number },
  clear: number,
): boolean {
  const w = strand.wire;
  const low = room.bottom - clear;
  const high = room.top + clear;
  const reach = room.radius + clear;
  for (let i = 0; i + 1 < strand.wirePoints; i += 1) {
    const o = i * WIRE_FLOATS;
    const ay = w[o + 1]!;
    const by = w[o + 4]!;
    if ((ay < low && by < low) || (ay > high && by > high)) continue;
    // The part of this piece that is level with the room.
    let from = 0;
    let to = 1;
    const rise = by - ay;
    if (rise !== 0) {
      const a = (low - ay) / rise;
      const b = (high - ay) / rise;
      from = Math.max(0, Math.min(a, b));
      to = Math.min(1, Math.max(a, b));
    }
    if (from > to) continue;
    const ax = w[o]!;
    const az = w[o + 2]!;
    const px = ax + (w[o + 3]! - ax) * from;
    const pz = az + (w[o + 5]! - az) * from;
    const ex = (w[o + 3]! - ax) * (to - from);
    const ez = (w[o + 5]! - az) * (to - from);
    // The point of that part nearest to the room's axis, seen from above.
    const span = ex * ex + ez * ez;
    const t = span > 0 ? Math.max(0, Math.min(1, ((room.x - px) * ex + (room.z - pz) * ez) / span)) : 0;
    if (exact.hypot(px + ex * t - room.x, pz + ez * t - room.z) < reach) return true;
  }
  return false;
}

/** Where bulb `i` of a strand is. */
export function bulbAt(strand: Strand, i: number): { x: number; y: number; z: number; along: number } {
  const o = i * BULB_FLOATS;
  return { x: strand.bulbs[o]!, y: strand.bulbs[o + 1]!, z: strand.bulbs[o + 2]!, along: strand.bulbs[o + 3]! };
}
