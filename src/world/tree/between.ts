// What of the tree stands between two points (kit/REQUESTS.md, row 97). Everything is in metres, y up, the trunk on
// the y axis. Nothing here draws, and nothing here reads a clock or a random number: the same tree and the same
// two points always give the same answer, in Node and in the page alike.
//
// A line from one point to another with a radius round it is a tube; with another radius at its far end it is a
// cone. A shoot stands in it when the stem of the shoot, with the reach of its needles round it, comes inside the
// tube anywhere along the line. A piece of wood (the trunk or a limb) stands in it when its own skin does.
import { lookSettings } from '../../core/lookSettings';
import { drawnTwigs } from './fraser';
import { LIMB_FLOATS, TWIG_FLOATS, type GrownTree } from './grow';

type Point = readonly [number, number, number];

/** What stands between two points. */
export interface Between {
  /** How many shoots, each with its needles, cross the tube. */
  shoots: number;
  /** How many pieces of wood (the trunk is piece 0, then the limbs) cross the tube. */
  wood: number;
  /** Which shoots: places in the tree's drawn twigs, the lowest number first. Filled only when a list is asked. */
  shootList: number[];
  /** Which pieces of wood: places in the tree's limbs, the lowest number first. Filled only when a list is asked. */
  woodList: number[];
}

/** How the tube is asked. Everything may be left out. */
export interface BetweenAsk {
  /** The tube's radius at the far point, for a cone. Left out: the same as at the near point. */
  radiusAtEnd?: number;
  /** How far a shoot's needles reach from its stem. Left out: the longest needle of the tree as it is drawn. */
  needles?: number;
  /** True: the lists are filled as well as the counts. */
  list?: boolean;
}

/** The straight pieces of a tree, FLOATS a piece: a x y z, b x y z, half thickness at a and at b. */
interface Pieces {
  shoots: Float32Array;
  shootCount: number;
  wood: Float32Array;
  woodCount: number;
}
const FLOATS = 8;

// A tree's pieces are the same for every question asked of it, so they are laid out once a tree and once for each
// way its twigs are drawn.
const kept = new WeakMap<GrownTree, { real: boolean; pieces: Pieces }>();

/** True where the tree's twigs are drawn as the real fir's shoots. */
function drawnReal(tree: GrownTree): boolean {
  return tree.species === 'fraser' && lookSettings.fraser.real;
}

function piecesOf(tree: GrownTree): Pieces {
  const real = drawnReal(tree);
  const had = kept.get(tree);
  if (had && had.real === real) return had.pieces;
  const twigs = real ? drawnTwigs(tree) : tree.twigs;
  const n = twigs.length / TWIG_FLOATS;
  // A shoot keeps its own place in the list even when it has no length, so a number in a list is the twig's number.
  const shoots = new Float32Array(n * FLOATS);
  for (let i = 0; i < n; i += 1) {
    const o = i * TWIG_FLOATS;
    const q = i * FLOATS;
    const length = twigs[o + 6]!;
    shoots[q] = twigs[o]!;
    shoots[q + 1] = twigs[o + 1]!;
    shoots[q + 2] = twigs[o + 2]!;
    shoots[q + 3] = twigs[o]! + twigs[o + 3]! * length;
    shoots[q + 4] = twigs[o + 1]! + twigs[o + 4]! * length;
    shoots[q + 5] = twigs[o + 2]! + twigs[o + 5]! * length;
    // A shoot of no length is not drawn: it is marked so and never counted.
    shoots[q + 6] = length > 0 ? 0 : -1;
    shoots[q + 7] = shoots[q + 6]!;
  }
  const wood = new Float32Array(tree.limbCount * FLOATS);
  for (let i = 0; i < tree.limbCount; i += 1) wood.set(tree.limbs.subarray(i * LIMB_FLOATS, i * LIMB_FLOATS + FLOATS), i * FLOATS);
  const pieces: Pieces = { shoots, shootCount: n, wood, woodCount: tree.limbCount };
  kept.set(tree, { real, pieces });
  return pieces;
}

/** How far a shoot's needles reach from its stem on this tree, as it is drawn. */
export function needleReach(tree: GrownTree): number {
  return drawnReal(tree) ? lookSettings.fraser.needleLength[1]! : 0;
}

/** A piece is tried at this many steps along it, both ends counted, against a cone. */
const PLACES = 5;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Counts the pieces that cross the tube from p to q. A piece crosses where the least distance between its own line
 * and the tube's line is under the tube's radius at that place along the tube, plus `pad`, plus the piece's own half
 * thickness at that place along the piece.
 * Against a cone the piece is tried at six places along it as well.
 */
function crossing(pieces: Float32Array, count: number, p: Point, q: Point, r0: number, r1: number, pad: number, into: number[] | null): number {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const dz = q[2] - p[2];
  const dd = dx * dx + dy * dy + dz * dz;
  // The box the tube lies in, with the widest it gets round it: what lies outside is passed over at once.
  const wide = Math.max(r0, r1) + pad;
  const x0 = Math.min(p[0], q[0]) - wide;
  const x1 = Math.max(p[0], q[0]) + wide;
  const y0 = Math.min(p[1], q[1]) - wide;
  const y1 = Math.max(p[1], q[1]) + wide;
  const z0 = Math.min(p[2], q[2]) - wide;
  const z1 = Math.max(p[2], q[2]) + wide;
  let found = 0;
  for (let i = 0; i < count; i += 1) {
    const o = i * FLOATS;
    const ha = pieces[o + 6]!;
    if (ha < 0) continue;
    const hb = pieces[o + 7]!;
    const thick = ha > hb ? ha : hb;
    const ax = pieces[o]!;
    const ay = pieces[o + 1]!;
    const az = pieces[o + 2]!;
    const bx = pieces[o + 3]!;
    const by = pieces[o + 4]!;
    const bz = pieces[o + 5]!;
    if ((ax < bx ? bx : ax) < x0 - thick || (ax < bx ? ax : bx) > x1 + thick) continue;
    if ((ay < by ? by : ay) < y0 - thick || (ay < by ? ay : by) > y1 + thick) continue;
    if ((az < bz ? bz : az) < z0 - thick || (az < bz ? az : bz) > z1 + thick) continue;
    // The nearest two places of two straight pieces: s along the tube, t along the piece.
    const ex = bx - ax;
    const ey = by - ay;
    const ez = bz - az;
    const wx = p[0] - ax;
    const wy = p[1] - ay;
    const wz = p[2] - az;
    const ee = ex * ex + ey * ey + ez * ez;
    const de = dx * ex + dy * ey + dz * ez;
    const dw = dx * wx + dy * wy + dz * wz;
    const ew = ex * wx + ey * wy + ez * wz;
    const den = dd * ee - de * de;
    let s = den > 1e-12 ? clamp01((de * ew - dw * ee) / den) : 0;
    let t = ee > 1e-12 ? clamp01((de * s + ew) / ee) : 0;
    s = dd > 1e-12 ? clamp01((de * t - dw) / dd) : 0;
    t = ee > 1e-12 ? clamp01((de * s + ew) / ee) : 0;
    const gx = wx + dx * s - ex * t;
    const gy = wy + dy * s - ey * t;
    const gz = wz + dz * s - ez * t;
    const room = r0 + (r1 - r0) * s + pad + ha + (hb - ha) * t;
    let crosses = gx * gx + gy * gy + gz * gz < room * room;
    // A cone widens along its line, so a piece that runs beside it may come inside farther on than where the two
    // lines are nearest: a few places along the piece are tried as well, each against the cone where it is level.
    for (let k = 0; k <= PLACES && !crosses && r0 !== r1; k += 1) {
      const u = k / PLACES;
      const mx = ex * u - wx;
      const my = ey * u - wy;
      const mz = ez * u - wz;
      const v = dd > 1e-12 ? clamp01((mx * dx + my * dy + mz * dz) / dd) : 0;
      const hx = mx - dx * v;
      const hy = my - dy * v;
      const hz = mz - dz * v;
      const at = r0 + (r1 - r0) * v + pad + ha + (hb - ha) * u;
      crosses = hx * hx + hy * hy + hz * hz < at * at;
    }
    if (!crosses) continue;
    found += 1;
    if (into) into.push(i);
  }
  return found;
}

/**
 * What of the tree stands between two points: the shoots, each with its needles, and the pieces of wood that cross
 * the tube of `radius` round the line from `from` to `to`. With `ask.radiusAtEnd` the tube is a cone. It works on
 * any tree as it is grown and drawn now: the real fir's shoots where the real fir is drawn, else the tree's twigs.
 */
export function firBetween(tree: GrownTree, from: Point, to: Point, radius: number, ask: BetweenAsk = {}): Between {
  const pieces = piecesOf(tree);
  const end = ask.radiusAtEnd ?? radius;
  const needles = ask.needles ?? needleReach(tree);
  const shootList: number[] = [];
  const woodList: number[] = [];
  const shoots = crossing(pieces.shoots, pieces.shootCount, from, to, radius, end, needles, ask.list ? shootList : null);
  const wood = crossing(pieces.wood, pieces.woodCount, from, to, radius, end, 0, ask.list ? woodList : null);
  return { shoots, wood, shootList, woodList };
}
