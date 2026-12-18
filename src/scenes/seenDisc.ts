// The seen place read by the share of the ball's disc that stands clear (the lead's decision (1448) of Dec 18, 2026;
// ./seenPlace.ts holds the rule that asks it). The count of shoots before a place (GrownTree.hangBefore) takes a
// shoot at the edge of the ball's way for as much as one across its middle; this reading asks what is left of the
// disc. 17 lines run to the disc of a round ball of the size, hung at the place: one to its middle, 6 at half its
// radius, 10 at nine tenths (the count of tests/deal.test.ts, which was held against the picture on Dec 14). Each
// line runs level, straight out from the trunk, from OUT metres before the ball to its skin: the tree's own
// reading, the same from every lens and at every turn. A line is covered where it passes a shoot's stem by less
// than PAD or meets a limb; the answer is how many of the 17 are clear.
//
// The tree keeps no such mark (src/world/tree is not touched), so the scene counts the places and keeps the answers
// for the tree. A count costs too much for a tap (the lead's decision (1453): 67.8 ms was measured inside one), so
// it runs off the tap: `discCount` counts for a little time and is called a frame at a time (./seenCount.ts), and
// a tap reads `discKept`, which counts nothing. Every number that decides an answer comes from src/core/exact.ts
// or from plain arithmetic, so Node and the page count the same.
import * as exact from '../core/exact';
import { ORNAMENT_HOOK, ORNAMENT_WIDTH } from '../world/ornaments/standin';
import { hangPoint, LIMB_FLOATS, TWIG_FLOATS, type GrownTree } from '../world/tree/grow';

/** The lines to a disc: how far out, as a share of its radius, and how many round. */
const RINGS: readonly (readonly [number, number])[] = [[0, 1], [0.5, 6], [0.9, 10]];
/** How many lines run to a disc. */
export const DISC_LINES = RINGS.reduce((n, [, count]) => n + count, 0);
/** A line is clear of a shoot when it passes its stem by this much, in metres: the stem and the thick of its needles. */
const PAD = 0.005;
/** How far before the ball a line begins, in metres (the reach of the tree's own count, hangPick.out). */
const OUT = 0.6;
/** The widths of the sizes, the smallest first. */
const WIDTHS: readonly number[] = Object.values(ORNAMENT_WIDTH).sort((a, b) => a - b);
/** Where each line meets the disc: its share of the radius, then the cosine and the sine of its place round it. */
const SPOTS: readonly (readonly [number, number, number])[] = RINGS.flatMap(([share, count]) =>
  Array.from({ length: count }, (_, j): [number, number, number] => {
    const angle = (2 * Math.PI * (j + (share > 0.6 ? 0.5 : 0))) / count;
    return [share, exact.cos(angle), exact.sin(angle)];
  }),
);

/** Numbers a piece: its two ends, its radius, its middle and half its length. */
const PIECE = 11;

interface Kept {
  /** The tree's shoots and limbs, laid when the first place is counted. */
  pieces: Float64Array | null;
  count: number;
  /** For each place and size the lines clear, or -1 while not yet counted. */
  clear: Int8Array;
  /** How many of them are not yet counted. */
  left: number;
  /** The size counted first: the size of the last ask that found nothing kept. */
  want: number;
  /** For each size, the place the count goes on from. */
  next: Int32Array;
}

const kept = new WeakMap<GrownTree, Kept>();

function keptFor(tree: GrownTree): Kept {
  let k = kept.get(tree);
  if (!k) {
    const slots = tree.hangCount * WIDTHS.length;
    k = { pieces: null, count: 0, clear: new Int8Array(slots).fill(-1), left: slots, want: 0, next: new Int32Array(WIDTHS.length) };
    kept.set(tree, k);
  }
  return k;
}

function lay(k: Kept, tree: GrownTree): Float64Array {
  if (k.pieces) return k.pieces;
  const count = tree.twigCount + tree.limbCount;
  const pieces = new Float64Array(count * PIECE);
  const put = (i: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number): void => {
    pieces.set([ax, ay, az, bx, by, bz, r, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, exact.hypot(bx - ax, by - ay, bz - az) / 2], i * PIECE);
  };
  // Every shoot's stem with its pad, every limb as thick as it is.
  for (let i = 0; i < tree.twigCount; i += 1) {
    const q = i * TWIG_FLOATS;
    const ax = tree.twigs[q]!, ay = tree.twigs[q + 1]!, az = tree.twigs[q + 2]!, length = tree.twigs[q + 6]!;
    put(i, ax, ay, az, ax + tree.twigs[q + 3]! * length, ay + tree.twigs[q + 4]! * length, az + tree.twigs[q + 5]! * length, PAD);
  }
  for (let i = 0; i < tree.limbCount; i += 1) {
    const q = i * LIMB_FLOATS;
    put(tree.twigCount + i, tree.limbs[q]!, tree.limbs[q + 1]!, tree.limbs[q + 2]!, tree.limbs[q + 3]!, tree.limbs[q + 4]!, tree.limbs[q + 5]!, Math.max(tree.limbs[q + 6]!, tree.limbs[q + 7]!));
  }
  k.pieces = pieces;
  k.count = count;
  return pieces;
}

const isSlot = (tree: GrownTree, at: number, size: number): boolean =>
  Number.isInteger(at) && at >= 0 && at < tree.hangCount && Number.isInteger(size) && size >= 0 && size < WIDTHS.length;

const clamp = (v: number): number => Math.min(1, Math.max(0, v));

/** The least distance between the pieces p1-q1 and p2-q2, squared (Ericson, Real-Time Collision Detection, 5.1.9). */
function betweenSq(
  p1x: number, p1y: number, p1z: number, q1x: number, q1y: number, q1z: number,
  p2x: number, p2y: number, p2z: number, q2x: number, q2y: number, q2z: number,
): number {
  const d1x = q1x - p1x, d1y = q1y - p1y, d1z = q1z - p1z;
  const d2x = q2x - p2x, d2y = q2y - p2y, d2z = q2z - p2z;
  const rx = p1x - p2x, ry = p1y - p2y, rz = p1z - p2z;
  const a = d1x * d1x + d1y * d1y + d1z * d1z, e = d2x * d2x + d2y * d2y + d2z * d2z, f = d2x * rx + d2y * ry + d2z * rz;
  let s = 0, t = 0;
  if (a <= 1e-12 && e <= 1e-12) return rx * rx + ry * ry + rz * rz;
  if (a <= 1e-12) t = clamp(f / e);
  else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= 1e-12) s = clamp(-c / a);
    else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z, den = a * e - b * b;
      s = den > 1e-12 ? clamp((b * f - c * e) / den) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp(-c / a); } else if (t > 1) { t = 1; s = clamp((b - c) / a); }
    }
  }
  const gx = p1x + d1x * s - (p2x + d2x * t), gy = p1y + d1y * s - (p2y + d2y * t), gz = p1z + d1z * s - (p2z + d2z * t);
  return gx * gx + gy * gy + gz * gz;
}

/**
 * How many of the DISC_LINES lines to the disc of a ball of the size (0 the smallest), hung at the place, are clear.
 * Null for a place that is not the tree's or a size it has no width for. Counted once for a tree, place and size.
 * THIS COUNTS, and a count is not for a tap: a tap reads discKept.
 */
export function discClear(tree: GrownTree, at: number, size: number): number | null {
  if (!isSlot(tree, at, size)) return null;
  const k = keptFor(tree);
  const slot = at * WIDTHS.length + size;
  if (k.clear[slot]! >= 0) return k.clear[slot]!;
  const pieces = lay(k, tree);
  const p = hangPoint(tree, at);
  const r = WIDTHS[size]! / 2;
  const cx = p.x, cy = p.y - ORNAMENT_HOOK - r, cz = p.z;
  // Straight out from the trunk, level. A place on the trunk's own line looks along x.
  const far = exact.hypot(cx, cz);
  const ox = far > 0 ? cx / far : 1, oz = far > 0 ? cz / far : 0;
  // The pieces near the ball's way, by their middles first: the way's middle and half its length.
  const half = (r + OUT) / 2;
  const mx = cx + ox * half, mz = cz + oz * half;
  const near: number[] = [];
  for (let i = 0; i < k.count; i += 1) {
    const q = i * PIECE;
    const reach = half + pieces[q + 10]! + pieces[q + 6]! + r + 0.001;
    const dx = pieces[q + 7]! - mx, dy = pieces[q + 8]! - cy, dz = pieces[q + 9]! - mz;
    if (dx * dx + dy * dy + dz * dz <= reach * reach) near.push(q);
  }
  let clear = 0;
  for (const [share, co, si] of SPOTS) {
    // On the disc: sideways along the tree's round, and up.
    const x = cx + oz * share * r * co, y = cy + share * r * si, z = cz - ox * share * r * co;
    const skin = r * Math.sqrt(Math.max(0, 1 - share * share));
    const sx = x + ox * (r + OUT), sz = z + oz * (r + OUT);
    const ex = x + ox * skin, ez = z + oz * skin;
    let covered = false;
    for (const q of near) {
      const pr = pieces[q + 6]!;
      if (betweenSq(sx, y, sz, ex, y, ez, pieces[q]!, pieces[q + 1]!, pieces[q + 2]!, pieces[q + 3]!, pieces[q + 4]!, pieces[q + 5]!) < pr * pr) { covered = true; break; }
    }
    if (!covered) clear += 1;
  }
  k.clear[slot] = clear;
  k.left -= 1;
  return clear;
}

/**
 * The kept answer for a place and size, or null where none is kept yet (or the place or size is not the tree's).
 * It counts nothing and lays nothing: this is what a tap reads. An ask that finds nothing kept is remembered as the
 * size to count first.
 */
export function discKept(tree: GrownTree, at: number, size: number): number | null {
  if (!isSlot(tree, at, size)) return null;
  const k = keptFor(tree);
  const clear = k.clear[at * WIDTHS.length + size]!;
  if (clear >= 0) return clear;
  k.want = size;
  return null;
}

/** How many answers (a place and a size each) are not yet kept for the tree. */
export function discLeft(tree: GrownTree): number {
  return kept.get(tree)?.left ?? tree.hangCount * WIDTHS.length;
}

/** Drops what is kept for a tree: its count starts again when next asked. */
export function discDrop(tree: GrownTree): void {
  kept.delete(tree);
}

/**
 * Counts places not yet counted for as long as `spendMs` allows by the clock, the wanted size first and then the
 * others, and says whether every answer is now kept. The clock is read after each place, so one place at least is
 * counted in a call and the count always ends; the call that lays the tree's pieces may count none.
 */
export function discCount(tree: GrownTree, spendMs: number, clock: () => number = () => performance.now()): boolean {
  const k = keptFor(tree);
  if (k.left === 0) return true;
  const from = clock();
  if (!k.pieces) {
    lay(k, tree);
    if (clock() - from >= spendMs) return false;
  }
  for (let n = 0; n < WIDTHS.length; n += 1) {
    // The wanted size, then the others from the smallest.
    const size = n === 0 ? k.want : n <= k.want ? n - 1 : n;
    for (let at = k.next[size]!; at < tree.hangCount; at += 1) {
      k.next[size] = at + 1;
      if (k.clear[at * WIDTHS.length + size]! >= 0) continue;
      discClear(tree, at, size);
      if (k.left === 0) return true;
      if (clock() - from >= spendMs) return false;
    }
  }
  return k.left === 0;
}
