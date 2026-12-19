// What the lens sees of a ball at a place (the lead's decision (1490) of Dec 18, 2026: THE LANDING READS THE LENS;
// ./seenPlace.ts holds the rule that asks it). The tree's own marks (GrownTree.hangBefore) are read level, straight
// out from the trunk, and no lens stands there: a place they call open can be hidden from the visitor, and a place
// they call buried can be in plain sight. This reading runs to the lens the visitor has turned and zoomed to.
//
// 17 lines run from the face of a round ball of the size, hung at the place, toward the lens: one from its middle,
// 6 at half its radius, 10 at nine tenths (the count of tests/deal.test.ts, held against the picture on Dec 14).
// Each runs from the ball's skin for REACH metres, or to the lens where that is nearer. A line is covered where it
// passes a shoot's stem by less than PAD or meets a limb; the answer is how many of the 17 are clear. Other balls
// are not read: a ball before a ball is the visitor's own doing and is plain to see.
//
// The tree's shoots and limbs are laid once into cells, so a reading asks only the pieces along its own way; and
// the answers are kept for one lens, so the same place under the same lens is read once (a pointer that moves asks
// again and again). Every number that decides an answer comes from src/core/exact.ts or from plain arithmetic, so
// Node and the page count the same.
import * as exact from '../core/exact';
import { ORNAMENT_HOOK, ORNAMENT_WIDTH } from '../world/ornaments/standin';
import { hangPoint, LIMB_FLOATS, TWIG_FLOATS, type GrownTree } from '../world/tree/grow';

/** The lines to a ball's face: how far out, as a share of its radius, and how many round. */
const RINGS: readonly (readonly [number, number])[] = [[0, 1], [0.5, 6], [0.9, 10]];
/** How many lines run from a ball's face. */
export const LENS_LINES = RINGS.reduce((n, [, count]) => n + count, 0);
/** A line is clear of a shoot when it passes its stem by this much, in metres: the stem and the thick of its needles. */
const PAD = 0.005;
/** How far toward the lens a line runs from the ball, in metres. */
const REACH = 2;
/** The widths of the sizes, the smallest first. */
const WIDTHS: readonly number[] = Object.values(ORNAMENT_WIDTH).sort((a, b) => a - b);
/** The widest ball's radius: no line stands farther from the middle line of its ball. */
const WIDEST = WIDTHS[WIDTHS.length - 1]! / 2;
/** Where each line leaves the face: its share of the radius, then the cosine and the sine of its place round it. */
const SPOTS: readonly (readonly [number, number, number])[] = RINGS.flatMap(([share, count]) =>
  Array.from({ length: count }, (_, j): [number, number, number] => {
    const angle = (2 * Math.PI * (j + (share > 0.6 ? 0.5 : 0))) / count;
    return [share, exact.cos(angle), exact.sin(angle)];
  }),
);

/** Numbers a piece: its two ends and its radius. */
const PIECE = 7;
/** The side of a cell, in metres. */
const CELL = 0.08;
/** The middle line of a ball is asked at steps this long, in metres. */
const STEP = 0.04;
/**
 * How far round itself a piece is put into the cells. A line covered by a piece has a point within the piece's
 * radius of it; that point is within WIDEST of the ball's middle line, at a spot within STEP / 2 of a step. So the
 * step's cell holds the piece when each piece fills every cell within its radius + WIDEST + STEP / 2 of it.
 */
const ROUND = WIDEST + STEP / 2 + 1e-6;
/** Row 171. The hair the cheap bound keeps beyond a piece's half length and radius, in metres: far above what the arithmetic can lose, far below any piece. */
const BOUND_HAIR = 1e-9;

interface Laid {
  pieces: Float64Array;
  count: number;
  /** The corner of the cells and how many stand along each axis. */
  x0: number; y0: number; z0: number; nx: number; ny: number; nz: number;
  /** For each cell where its pieces begin in `items`; one more than the cells. */
  starts: Int32Array;
  items: Int32Array;
  /** For each piece the reading that last gathered it. */
  stamp: Int32Array;
  tick: number;
  near: Int32Array;
  /** The lens the kept answers are for, and for each place and size the lines clear, or -1 while not read. */
  ex: number; ey: number; ez: number;
  clear: Int8Array;
  /** Row 171. For each piece its middle, and its half length and radius and a hair (BOUND_HAIR) in one number. */
  mids: Float64Array;
  /** Row 171. For each gathered piece of a reading: from the ball's middle to the piece's, the part across the way to the lens; and that number squared. */
  across: Float64Array;
}

const laid = new WeakMap<GrownTree, Laid>();

function lay(tree: GrownTree): Laid {
  const was = laid.get(tree);
  if (was) return was;
  const count = tree.twigCount + tree.limbCount;
  const pieces = new Float64Array(count * PIECE);
  // Every shoot's stem with its pad, every limb as thick as it is.
  for (let i = 0; i < tree.twigCount; i += 1) {
    const q = i * TWIG_FLOATS, o = i * PIECE;
    const ax = tree.twigs[q]!, ay = tree.twigs[q + 1]!, az = tree.twigs[q + 2]!, length = tree.twigs[q + 6]!;
    pieces[o] = ax; pieces[o + 1] = ay; pieces[o + 2] = az;
    pieces[o + 3] = ax + tree.twigs[q + 3]! * length; pieces[o + 4] = ay + tree.twigs[q + 4]! * length; pieces[o + 5] = az + tree.twigs[q + 5]! * length;
    pieces[o + 6] = PAD;
  }
  for (let i = 0; i < tree.limbCount; i += 1) {
    const q = i * LIMB_FLOATS, o = (tree.twigCount + i) * PIECE;
    for (let n = 0; n < 6; n += 1) pieces[o + n] = tree.limbs[q + n]!;
    pieces[o + 6] = Math.max(tree.limbs[q + 6]!, tree.limbs[q + 7]!);
  }
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < count; i += 1) {
    const o = i * PIECE, by = pieces[o + 6]! + ROUND;
    x0 = Math.min(x0, pieces[o]! - by, pieces[o + 3]! - by); x1 = Math.max(x1, pieces[o]! + by, pieces[o + 3]! + by);
    y0 = Math.min(y0, pieces[o + 1]! - by, pieces[o + 4]! - by); y1 = Math.max(y1, pieces[o + 1]! + by, pieces[o + 4]! + by);
    z0 = Math.min(z0, pieces[o + 2]! - by, pieces[o + 5]! - by); z1 = Math.max(z1, pieces[o + 2]! + by, pieces[o + 5]! + by);
  }
  if (count === 0) x0 = y0 = z0 = x1 = y1 = z1 = 0;
  const nx = Math.max(1, Math.floor((x1 - x0) / CELL) + 1), ny = Math.max(1, Math.floor((y1 - y0) / CELL) + 1), nz = Math.max(1, Math.floor((z1 - z0) / CELL) + 1);
  const cellOf = (v: number, from: number, n: number): number => Math.min(n - 1, Math.max(0, Math.floor((v - from) / CELL)));
  const starts = new Int32Array(nx * ny * nz + 1);
  let items = new Int32Array(0);
  // Twice over the pieces: how many each cell holds, then which.
  for (let pass = 0; pass < 2; pass += 1) {
    if (pass === 1) {
      let sum = 0;
      for (let c = 0; c < starts.length; c += 1) { const n = starts[c]!; starts[c] = sum; sum += n; }
      items = new Int32Array(sum);
    }
    for (let i = 0; i < count; i += 1) {
      const o = i * PIECE, by = pieces[o + 6]! + ROUND;
      const ax = cellOf(Math.min(pieces[o]!, pieces[o + 3]!) - by, x0, nx), bx = cellOf(Math.max(pieces[o]!, pieces[o + 3]!) + by, x0, nx);
      const ay = cellOf(Math.min(pieces[o + 1]!, pieces[o + 4]!) - by, y0, ny), by2 = cellOf(Math.max(pieces[o + 1]!, pieces[o + 4]!) + by, y0, ny);
      const az = cellOf(Math.min(pieces[o + 2]!, pieces[o + 5]!) - by, z0, nz), bz = cellOf(Math.max(pieces[o + 2]!, pieces[o + 5]!) + by, z0, nz);
      for (let x = ax; x <= bx; x += 1) for (let y = ay; y <= by2; y += 1) for (let z = az; z <= bz; z += 1) {
        const c = (x * ny + y) * nz + z;
        if (pass === 0) starts[c] = starts[c]! + 1;
        else { items[starts[c]!] = i; starts[c] = starts[c]! + 1; }
      }
    }
  }
  // The second pass moved each start to its cell's end: one cell back is its start again.
  for (let c = starts.length - 1; c > 0; c -= 1) starts[c] = starts[c - 1]!;
  starts[0] = 0;
  const mids = new Float64Array(count * 4);
  for (let i = 0; i < count; i += 1) {
    const o = i * PIECE, q = i * 4;
    mids[q] = (pieces[o]! + pieces[o + 3]!) / 2; mids[q + 1] = (pieces[o + 1]! + pieces[o + 4]!) / 2; mids[q + 2] = (pieces[o + 2]! + pieces[o + 5]!) / 2;
    mids[q + 3] = exact.hypot(pieces[o + 3]! - pieces[o]!, pieces[o + 4]! - pieces[o + 1]!, pieces[o + 5]! - pieces[o + 2]!) / 2 + pieces[o + 6]! + BOUND_HAIR;
  }
  const l: Laid = {
    pieces, count, x0, y0, z0, nx, ny, nz, starts, items,
    stamp: new Int32Array(count), tick: 0, near: new Int32Array(Math.max(1, count)),
    ex: NaN, ey: NaN, ez: NaN, clear: new Int8Array(tree.hangCount * WIDTHS.length).fill(-1),
    mids, across: new Float64Array(Math.max(1, count) * 4),
  };
  laid.set(tree, l);
  return l;
}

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

const isSlot = (tree: GrownTree, at: number, size: number): boolean =>
  Number.isInteger(at) && at >= 0 && at < tree.hangCount && Number.isInteger(size) && size >= 0 && size < WIDTHS.length;

/** A lens: where it stands, in the tree's own frame (the tree unturned), in metres. */
export type Lens = readonly [number, number, number];

/**
 * How many of the LENS_LINES lines from the face of a ball of the size (0 the smallest), hung at the place, run
 * clear toward the lens. Null for a place that is not the tree's, a size it has no width for, or a lens that is no
 * three numbers. `all` reads every piece of the tree and keeps nothing: the slow way, for a test to hold the cells
 * against. `middle` (row 175): the middle the ball is drawn at, in the tree's own frame, where that is not the
 * stand-in's straight under the hang point; such a reading is not kept (the caller keeps it).
 */
export function lensClear(tree: GrownTree, at: number, size: number, lens: Lens, all = false, middle?: Lens): number | null {
  if (!isSlot(tree, at, size) || !(Number.isFinite(lens[0]) && Number.isFinite(lens[1]) && Number.isFinite(lens[2]))) return null;
  if (middle && !(Number.isFinite(middle[0]) && Number.isFinite(middle[1]) && Number.isFinite(middle[2]))) return null;
  const l = lay(tree);
  const slot = at * WIDTHS.length + size;
  // Row 175: a ball read at a middle of its own (where it is drawn) is not kept: the kept answers are the stand-in's.
  const keep = !all && !middle;
  if (keep) {
    // The kept answers are one lens': another lens begins again.
    if (l.ex !== lens[0] || l.ey !== lens[1] || l.ez !== lens[2]) {
      l.ex = lens[0]; l.ey = lens[1]; l.ez = lens[2];
      l.clear.fill(-1);
    }
    if (l.clear[slot]! >= 0) return l.clear[slot]!;
  }
  const p = hangPoint(tree, at);
  const r = WIDTHS[size]! / 2;
  const cx = middle ? middle[0] : p.x, cy = middle ? middle[1] : p.y - ORNAMENT_HOOK - r, cz = middle ? middle[2] : p.z;
  let dx = lens[0] - cx, dy = lens[1] - cy, dz = lens[2] - cz;
  const far = exact.hypot(dx, dy, dz);
  if (!(far > r)) return keep ? (l.clear[slot] = LENS_LINES) : LENS_LINES;
  dx /= far; dy /= far; dz /= far;
  const end = r + Math.min(REACH, far - r);
  // Across the way: level, and the third at right angles to both. A lens straight above looks along x.
  let ux = dz, uz = -dx;
  const ul = exact.hypot(ux, uz);
  if (ul > 1e-9) { ux /= ul; uz /= ul; } else { ux = 1; uz = 0; }
  const vx = dy * uz, vy = dz * ux - dx * uz, vz = -dy * ux;
  // The pieces along the ball's middle line, a cell at each step.
  let n = 0;
  const { pieces, near, mids, across } = l;
  if (all) {
    for (let i = 0; i < l.count; i += 1) near[n++] = i;
  } else {
    l.tick += 1;
    let last = -1;
    for (let t = 0; ; t += STEP) {
      const at1 = Math.min(t, end);
      const gx = Math.floor((cx + dx * at1 - l.x0) / CELL), gy = Math.floor((cy + dy * at1 - l.y0) / CELL), gz = Math.floor((cz + dz * at1 - l.z0) / CELL);
      if (gx >= 0 && gx < l.nx && gy >= 0 && gy < l.ny && gz >= 0 && gz < l.nz) {
        const c = (gx * l.ny + gy) * l.nz + gz;
        if (c !== last) {
          last = c;
          for (let k = l.starts[c]!; k < l.starts[c + 1]!; k += 1) {
            const i = l.items[k]!;
            if (l.stamp[i] !== l.tick) { l.stamp[i] = l.tick; near[n++] = i; }
          }
        }
      }
      if (t >= end) break;
    }
  }
  // Row 171, the cheap bound. Every line runs the way to the lens, so how far a piece's middle stands from a line is
  // read across that way alone: farther than the piece's half length and its radius, the piece cannot reach the line
  // and the dear test is not asked. The answer is the same count; the slow way (`all`) asks every piece as before.
  if (!all) {
    for (let k = 0; k < n; k += 1) {
      const q = near[k]! * 4, o = k * 4;
      const wx = mids[q]! - cx, wy = mids[q + 1]! - cy, wz = mids[q + 2]! - cz, along = wx * dx + wy * dy + wz * dz;
      across[o] = wx - along * dx; across[o + 1] = wy - along * dy; across[o + 2] = wz - along * dz;
      across[o + 3] = mids[q + 3]! * mids[q + 3]!;
    }
  }
  let clear = 0;
  for (const [share, co, si] of SPOTS) {
    const ox = share * r * (co * ux + si * vx), oy = share * r * (si * vy), oz = share * r * (co * uz + si * vz);
    const x = cx + ox, y = cy + oy, z = cz + oz;
    const skin = r * Math.sqrt(Math.max(0, 1 - share * share));
    const sx = x + dx * end, sy = y + dy * end, sz = z + dz * end;
    const fx = x + dx * skin, fy = y + dy * skin, fz = z + dz * skin;
    let covered = false;
    for (let k = 0; k < n; k += 1) {
      if (!all) {
        const a = k * 4, ex = across[a]! - ox, ey = across[a + 1]! - oy, ez = across[a + 2]! - oz;
        if (ex * ex + ey * ey + ez * ez > across[a + 3]!) continue;
      }
      const o = near[k]! * PIECE, pr = pieces[o + 6]!;
      if (betweenSq(sx, sy, sz, fx, fy, fz, pieces[o]!, pieces[o + 1]!, pieces[o + 2]!, pieces[o + 3]!, pieces[o + 4]!, pieces[o + 5]!) < pr * pr) { covered = true; break; }
    }
    if (!covered) clear += 1;
  }
  if (keep) l.clear[slot] = clear;
  return clear;
}

/** Row 175: which size a width is, 0 the smallest, as `lensClear` counts them; -1 for a width that is no size's. */
export function lensSize(width: number): number {
  return WIDTHS.indexOf(width);
}

/** Lays the tree's pieces into their cells, where they are not laid yet: once for a tree, before any tap needs them. */
export function lensLay(tree: GrownTree): void {
  lay(tree);
}

/** True where the tree's pieces are laid. */
export function lensLaid(tree: GrownTree): boolean {
  return laid.has(tree);
}

/** Drops what is kept for a tree: its pieces are laid again when next asked. */
export function lensDrop(tree: GrownTree): void {
  laid.delete(tree);
}
