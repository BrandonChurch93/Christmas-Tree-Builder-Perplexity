// Straight pieces of a tree (shoots' stems, limbs, the trunk) against a tube or a cone between two points
// (kit/REQUESTS.md, row 97). Everything is in metres, y up. Nothing here draws, grows or reads a setting: the
// growth uses it to choose its hang points and the door in between.ts to answer what stands between two points.
// The same pieces and the same two points always give the same answer.

/** Numbers a piece: a x y z, b x y z, half thickness at a and at b. A half thickness under 0 marks a piece that is never counted. */
export const PIECE_FLOATS = 8;

type Point = readonly [number, number, number];

/** Pieces laid in a grid of boxes, so a line reads only the pieces near it. */
export interface Pieces {
  at: Float32Array;
  count: number;
  /** The thickest any piece is. */
  thick: number;
  /** The grid: its low corner, how many boxes it has each way, and for each box where its pieces begin in `items`. */
  low: readonly [number, number, number];
  boxes: readonly [number, number, number];
  start: Int32Array;
  items: Int32Array;
  /** Which question last read each piece, so a piece that lies in several boxes is read once. */
  seen: Int32Array;
  asked: number;
}

/** The side of one box of the grid, in metres. */
const BOX = 0.08;
/** From the middle of a box to its corner. */
const CORNER = (BOX / 2) * Math.sqrt(3);
/** A piece is tried at this many steps along it, both ends counted, against a cone. */
const PLACES = 5;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** The square of the least distance from a point to the straight piece from a (ax ay az) along e (ex ey ez). */
function gap2(px: number, py: number, pz: number, ax: number, ay: number, az: number, ex: number, ey: number, ez: number): number {
  const ee = ex * ex + ey * ey + ez * ez;
  const t = ee > 1e-12 ? clamp01(((px - ax) * ex + (py - ay) * ey + (pz - az) * ez) / ee) : 0;
  const x = px - ax - ex * t;
  const y = py - ay - ey * t;
  const z = pz - az - ez * t;
  return x * x + y * y + z * z;
}

/** Lays `count` pieces in the grid. */
export function layPieces(at: Float32Array, count: number): Pieces {
  let thick = 0;
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count; i += 1) {
    const o = i * PIECE_FLOATS;
    if (at[o + 6]! < 0) continue;
    const h = Math.max(at[o + 6]!, at[o + 7]!);
    if (h > thick) thick = h;
    for (let k = 0; k < 3; k += 1) {
      low[k] = Math.min(low[k]!, at[o + k]! - h, at[o + 3 + k]! - h);
      high[k] = Math.max(high[k]!, at[o + k]! + h, at[o + 3 + k]! + h);
    }
  }
  if (!(low[0] <= high[0])) return { at, count, thick: 0, low: [0, 0, 0], boxes: [0, 0, 0], start: new Int32Array(1), items: new Int32Array(0), seen: new Int32Array(count), asked: 0 };
  const boxes: [number, number, number] = [0, 0, 0];
  for (let k = 0; k < 3; k += 1) boxes[k] = Math.floor((high[k]! - low[k]!) / BOX) + 1;
  const [nx, ny, nz] = boxes;
  // Twice over the pieces: first how many each box holds, then which.
  const start = new Int32Array(nx * ny * nz + 1);
  let items = new Int32Array(0);
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < count; i += 1) {
      const o = i * PIECE_FLOATS;
      if (at[o + 6]! < 0) continue;
      const h = Math.max(at[o + 6]!, at[o + 7]!);
      const ax = at[o]!;
      const ay = at[o + 1]!;
      const az = at[o + 2]!;
      const ex = at[o + 3]! - ax;
      const ey = at[o + 4]! - ay;
      const ez = at[o + 5]! - az;
      const x0 = Math.floor((Math.min(ax, ax + ex) - h - low[0]) / BOX);
      const x1 = Math.floor((Math.max(ax, ax + ex) + h - low[0]) / BOX);
      const y0 = Math.floor((Math.min(ay, ay + ey) - h - low[1]) / BOX);
      const y1 = Math.floor((Math.max(ay, ay + ey) + h - low[1]) / BOX);
      const z0 = Math.floor((Math.min(az, az + ez) - h - low[2]) / BOX);
      const z1 = Math.floor((Math.max(az, az + ez) + h - low[2]) / BOX);
      // A box takes the piece where the piece's line passes within the piece's thickness of the box.
      const reach = (h + CORNER) * (h + CORNER);
      for (let x = Math.max(0, x0); x <= x1 && x < nx; x += 1)
        for (let y = Math.max(0, y0); y <= y1 && y < ny; y += 1)
          for (let z = Math.max(0, z0); z <= z1 && z < nz; z += 1) {
            if (gap2(low[0] + (x + 0.5) * BOX, low[1] + (y + 0.5) * BOX, low[2] + (z + 0.5) * BOX, ax, ay, az, ex, ey, ez) > reach) continue;
            const box = (x * ny + y) * nz + z;
            if (pass === 0) start[box + 1] = start[box + 1]! + 1;
            else {
              items[start[box]!] = i;
              start[box] = start[box]! + 1;
            }
          }
    }
    if (pass === 0) {
      for (let b = 0; b < nx * ny * nz; b += 1) start[b + 1] = start[b + 1]! + start[b]!;
      items = new Int32Array(start[nx * ny * nz]!);
    } else {
      // Filling moved each box's start to its end: move them back.
      for (let b = nx * ny * nz; b > 0; b -= 1) start[b] = start[b - 1]!;
      start[0] = 0;
    }
  }
  return { at, count, thick, low, boxes, start, items, seen: new Int32Array(count), asked: 0 };
}

/**
 * Counts the pieces that cross the tube from p to q. A piece crosses where the least distance between its own line
 * and the tube's line is under the tube's radius at that place along the tube (r0 at p, r1 at q), plus `pad`, plus
 * the piece's own half thickness at that place along the piece. A cone widens along its line, so a piece that runs
 * beside it may come inside farther on than where the two lines are nearest: against a cone a piece is tried at six
 * places along it as well. With `into` the pieces' numbers are added to it, the lowest first. With `stop` the
 * counting ends as soon as that many are found.
 */
export function countCrossing(pieces: Pieces, p: Point, q: Point, r0: number, r1: number, pad: number, into: number[] | null, stop = Infinity): number {
  const at = pieces.at;
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const dz = q[2] - p[2];
  const dd = dx * dx + dy * dy + dz * dz;
  // The widest the tube gets, with the thickest piece round it: a box farther from the line than that is passed over.
  const wide = Math.max(r0, r1) + pad + pieces.thick;
  const started = into ? into.length : 0;
  let found = 0;
  const one = (i: number): void => {
    const o = i * PIECE_FLOATS;
    const ax = at[o]!;
    const ay = at[o + 1]!;
    const az = at[o + 2]!;
    const bx = at[o + 3]!;
    const by = at[o + 4]!;
    const bz = at[o + 5]!;
    const ha = at[o + 6]!;
    const hb = at[o + 7]!;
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
    for (let k = 0; k <= PLACES && !crosses && r0 !== r1; k += 1) {
      const u = k / PLACES;
      const mx = ex * u - wx;
      const my = ey * u - wy;
      const mz = ez * u - wz;
      const v = dd > 1e-12 ? clamp01((mx * dx + my * dy + mz * dz) / dd) : 0;
      const hx = mx - dx * v;
      const hy = my - dy * v;
      const hz = mz - dz * v;
      const here = r0 + (r1 - r0) * v + pad + ha + (hb - ha) * u;
      crosses = hx * hx + hy * hy + hz * hz < here * here;
    }
    if (!crosses) return;
    found += 1;
    if (into) into.push(i);
  };
  const [nx, ny, nz] = pieces.boxes;
  const low = pieces.low;
  const asked = (pieces.asked += 1);
  const x0 = Math.max(0, Math.floor((Math.min(p[0], q[0]) - wide - low[0]) / BOX));
  const x1 = Math.min(nx - 1, Math.floor((Math.max(p[0], q[0]) + wide - low[0]) / BOX));
  const y0 = Math.max(0, Math.floor((Math.min(p[1], q[1]) - wide - low[1]) / BOX));
  const y1 = Math.min(ny - 1, Math.floor((Math.max(p[1], q[1]) + wide - low[1]) / BOX));
  const z0 = Math.max(0, Math.floor((Math.min(p[2], q[2]) - wide - low[2]) / BOX));
  const z1 = Math.min(nz - 1, Math.floor((Math.max(p[2], q[2]) + wide - low[2]) / BOX));
  const reach = (wide + CORNER) * (wide + CORNER);
  read: for (let x = x0; x <= x1; x += 1)
    for (let y = y0; y <= y1; y += 1)
      for (let z = z0; z <= z1; z += 1) {
        const box = (x * ny + y) * nz + z;
        const end = pieces.start[box + 1]!;
        let k = pieces.start[box]!;
        if (k === end || gap2(low[0] + (x + 0.5) * BOX, low[1] + (y + 0.5) * BOX, low[2] + (z + 0.5) * BOX, p[0], p[1], p[2], dx, dy, dz) > reach) continue;
        for (; k < end; k += 1) {
          const i = pieces.items[k]!;
          if (pieces.seen[i] === asked) continue;
          pieces.seen[i] = asked;
          one(i);
          if (found >= stop) break read;
        }
      }
  if (into) {
    const part = into.splice(started).sort((m, n) => m - n);
    for (const i of part) into.push(i);
  }
  return found;
}

/** The stems of twigs (base x y z, unit direction x y z, length) as pieces of no thickness; a twig of no length is never counted. */
export function stemPieces(twigs: ArrayLike<number>, twigFloats: number): Float32Array {
  const n = Math.floor(twigs.length / twigFloats);
  const out = new Float32Array(n * PIECE_FLOATS);
  for (let i = 0; i < n; i += 1) {
    const o = i * twigFloats;
    const q = i * PIECE_FLOATS;
    const length = twigs[o + 6]!;
    out[q] = twigs[o]!;
    out[q + 1] = twigs[o + 1]!;
    out[q + 2] = twigs[o + 2]!;
    out[q + 3] = twigs[o]! + twigs[o + 3]! * length;
    out[q + 4] = twigs[o + 1]! + twigs[o + 4]! * length;
    out[q + 5] = twigs[o + 2]! + twigs[o + 5]! * length;
    out[q + 6] = length > 0 ? 0 : -1;
    out[q + 7] = out[q + 6]!;
  }
  return out;
}
