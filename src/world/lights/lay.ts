// The wood of the real Fraser fir as the strand of lights meets it (kit/02-SUBJECT.md, The lights), and the winding
// a hand follows round the tree. Everything is in metres, y up, the trunk on the y axis. Nothing here draws.
//
// The wood is every limb and every drawn twig's stem, each a straight piece with its thickness. It is sorted once
// a tree by the squares of the plan it passes over, so a point finds the wood near it without reading the whole
// tree. The wire itself is laid along the limbs in walk.ts; this file tells it where the wood is, moves a point
// or a bulb clear of it, and strays the even winding as a hand does. The same tree and seed always give the same.
import * as exact from '../../core/exact';
import { lookSettings } from '../../core/lookSettings';
import { hash01 } from '../../core/random';
import { drawnTwigs } from '../tree/fraser';
import { LIMB_FLOATS, TWIG_FLOATS, reachAt, type GrownTree } from '../tree/grow';

const WIRE_FLOATS = 3;
/** The side of a square of the plan the wood is sorted into, to find what lies under a point. */
const CELL = 0.03;

/** A piece of wood as the wire meets it: a straight piece from a to b, with half its thickness at each end. */
interface Wood {
  /** FLOATS a piece: a x y z, b x y z, half thickness at a, half thickness at b. */
  pieces: Float32Array;
  count: number;
  /** The squares of the plan, nx by nz of them from x0 and z0: the pieces over square c are list[first[c]] to list[first[c + 1] - 1], the lowest first. */
  x0: number;
  z0: number;
  nx: number;
  nz: number;
  first: Int32Array;
  list: Int32Array;
  /** The lowest and the highest any skin of each piece comes: what is not level with a point is passed over at once. */
  low: Float32Array;
  high: Float32Array;
  /** The most any sorted piece stands tall, and the few taller ones (the trunk), which every point reads. */
  tall: number;
  long: Int32Array;
}
const FLOATS = 8;
/** A piece that stands taller than this is not sorted into the squares. */
const LONG = 0.3;

// The wood of a tree is the same for every strand on it, so it is sorted once a tree.
const woodKept = new WeakMap<GrownTree, Wood>();

/** Every limb and every drawn twig's stem, sorted by the squares of the plan they pass over. */
function woodOf(tree: GrownTree): Wood {
  const kept = woodKept.get(tree);
  if (kept) return kept;
  const L = lookSettings.lights.lay;
  const twigs = drawnTwigs(tree);
  const twigCount = twigs.length / TWIG_FLOATS;
  const pieces = new Float32Array((tree.limbCount + twigCount) * FLOATS);
  let count = 0;
  // The trunk is the first limb. The wire winds round it at the top; a bulb keeps clear of it everywhere.
  for (let i = 0; i < tree.limbCount; i += 1) {
    pieces.set(tree.limbs.subarray(i * LIMB_FLOATS, i * LIMB_FLOATS + FLOATS), count * FLOATS);
    count += 1;
  }
  for (let i = 0; i < twigCount; i += 1) {
    const o = i * TWIG_FLOATS;
    const length = twigs[o + 6]!;
    if (length === 0) continue;
    const q = count * FLOATS;
    pieces[q] = twigs[o]!;
    pieces[q + 1] = twigs[o + 1]!;
    pieces[q + 2] = twigs[o + 2]!;
    pieces[q + 3] = twigs[o]! + twigs[o + 3]! * length;
    pieces[q + 4] = twigs[o + 1]! + twigs[o + 4]! * length;
    pieces[q + 5] = twigs[o + 2]! + twigs[o + 5]! * length;
    pieces[q + 6] = L.stem;
    pieces[q + 7] = L.stem;
    count += 1;
  }
  const low = new Float32Array(count);
  const high = new Float32Array(count);
  // The squares each piece passes over, with the room of a bulb and a twig's hold round it: from x, to x, from z, to z.
  const span = new Int32Array(count * 4);
  let tall = 0;
  const long: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const stands = spanOf(pieces, i, L.holds + L.bulb, low, high, span);
    if (stands > LONG) long.push(i);
    else if (stands > tall) tall = stands;
  }
  let x0 = 0;
  let z0 = 0;
  let x1 = 0;
  let z1 = 0;
  for (let i = 0; i < count; i += 1) {
    if (span[i * 4]! > span[i * 4 + 1]!) continue;
    if (span[i * 4]! < x0) x0 = span[i * 4]!;
    if (span[i * 4 + 1]! > x1) x1 = span[i * 4 + 1]!;
    if (span[i * 4 + 2]! < z0) z0 = span[i * 4 + 2]!;
    if (span[i * 4 + 3]! > z1) z1 = span[i * 4 + 3]!;
  }
  // The pieces from the lowest up, so every square's own list is in that order.
  const order = new Int32Array(count);
  for (let i = 0; i < count; i += 1) order[i] = i;
  order.sort((a, b) => low[a]! - low[b]! || a - b);
  const nx = x1 - x0 + 1;
  const nz = z1 - z0 + 1;
  const first = new Int32Array(nx * nz + 1);
  for (let i = 0; i < count; i += 1) overSquares(span, i, x0, z0, nz, first, null);
  for (let c = 0; c < nx * nz; c += 1) first[c + 1]! += first[c]!;
  const fill = first.slice(0, nx * nz);
  const list = new Int32Array(first[nx * nz]!);
  for (let n = 0; n < count; n += 1) overSquares(span, order[n]!, x0, z0, nz, fill, list);
  const wood: Wood = { pieces: pieces.subarray(0, count * FLOATS), count, x0, z0, nx, nz, first, list, low, high, tall, long: new Int32Array(long) };
  woodKept.set(tree, wood);
  return wood;
}

/**
 * Reads one piece: the lowest and the highest its skin comes, and the squares it passes over with `pad` round it.
 * Returns how tall it stands. A piece taller than LONG is given no squares (from 1 to 0).
 */
function spanOf(pieces: Float32Array, i: number, pad: number, low: Float32Array, high: Float32Array, span: Int32Array): number {
  const q = i * FLOATS;
  const thick = Math.max(pieces[q + 6]!, pieces[q + 7]!);
  low[i] = Math.min(pieces[q + 1]!, pieces[q + 4]!) - thick;
  high[i] = Math.max(pieces[q + 1]!, pieces[q + 4]!) + thick;
  const stands = high[i]! - low[i]!;
  if (stands > LONG) {
    span[i * 4] = 1;
    span[i * 4 + 1] = 0;
    return stands;
  }
  span[i * 4] = Math.floor((Math.min(pieces[q]!, pieces[q + 3]!) - thick - pad) / CELL);
  span[i * 4 + 1] = Math.floor((Math.max(pieces[q]!, pieces[q + 3]!) + thick + pad) / CELL);
  span[i * 4 + 2] = Math.floor((Math.min(pieces[q + 2]!, pieces[q + 5]!) - thick - pad) / CELL);
  span[i * 4 + 3] = Math.floor((Math.max(pieces[q + 2]!, pieces[q + 5]!) + thick + pad) / CELL);
  return stands;
}

/** Goes over the squares of piece i: counts it in each (into `at`, one place on) or, given a list, writes it there. */
function overSquares(span: Int32Array, i: number, x0: number, z0: number, nz: number, at: Int32Array, list: Int32Array | null): void {
  const z1 = span[i * 4 + 3]!;
  for (let x = span[i * 4]!; x <= span[i * 4 + 1]!; x += 1) {
    for (let z = span[i * 4 + 2]!; z <= z1; z += 1) {
      const c = (x - x0) * nz + (z - z0);
      if (list) {
        list[at[c]!] = i;
        at[c]! += 1;
      } else at[c + 1]! += 1;
    }
  }
}

/** The wood of a tree as straight pieces (WOOD_FLOATS a piece: a x y z, b x y z, half thickness at a and at b): the limbs first, `limbs` of them, then the twigs' stems. */
export function woodPieces(tree: GrownTree): { pieces: Float32Array; limbs: number; count: number } {
  const wood = woodOf(tree);
  return { pieces: wood.pieces, limbs: tree.limbCount, count: wood.count };
}
export const WOOD_FLOATS = 8;

/** The square of the plan over a point, or -1 where no wood was sorted. */
function squareOf(wood: Wood, cx: number, cz: number): number {
  const x = cx - wood.x0;
  const z = cz - wood.z0;
  return x < 0 || z < 0 || x >= wood.nx || z >= wood.nz ? -1 : x * wood.nz + z;
}

/** Where in a square's list the wood begins that can be level with `y` less `room`: what lies before it ends lower. */
function levelFrom(wood: Wood, c: number, y: number, room: number): number {
  const under = y - room - wood.tall;
  let a = wood.first[c]!;
  let b = wood.first[c + 1]!;
  while (a < b) {
    const mid = (a + b) >> 1;
    if (wood.low[wood.list[mid]!]! < under) a = mid + 1;
    else b = mid;
  }
  return a;
}

/** How far a point is inside the room a piece keeps (its half thickness and `air`), with the way out of it in `away`; 0 or less when it is outside. */
function inside(wood: Wood, k: number, x: number, y: number, z: number, air: number, away: [number, number, number]): number {
  const p = wood.pieces;
  const q = k * FLOATS;
  const ex = p[q + 3]! - p[q]!;
  const ey = p[q + 4]! - p[q + 1]!;
  const ez = p[q + 5]! - p[q + 2]!;
  const span = ex * ex + ey * ey + ez * ez;
  const t = span > 0 ? Math.max(0, Math.min(1, ((x - p[q]!) * ex + (y - p[q + 1]!) * ey + (z - p[q + 2]!) * ez) / span)) : 0;
  const need = p[q + 6]! + (p[q + 7]! - p[q + 6]!) * t + air;
  const dx = x - (p[q]! + ex * t);
  const dy = y - (p[q + 1]! + ey * t);
  const dz = z - (p[q + 2]! + ez * t);
  const d2 = dx * dx + dy * dy + dz * dz;
  if (d2 >= need * need) return 0;
  const d = Math.sqrt(d2);
  // Straight away from the wood; a point on the wood's own line goes up.
  if (d < 1e-6) { away[0] = 0; away[1] = 1; away[2] = 0; } else { away[0] = dx / d; away[1] = dy / d; away[2] = dz / d; }
  return need - d;
}
const AWAY: [number, number, number] = [0, 0, 0];
/** A point moves no farther than this while one square's wood is read. */
const MOVES = 0.03;

/** What a laid wire tells of itself, for a reader and for the measures. */
export interface Laid {
  /** Share of the wire's points that rest on wood. */
  resting: number;
  /** How many separate rests the wire has. */
  rests: number;
  /** The deepest any stretch of the wire hangs between the two places that hold it, in metres. */
  deepest: number;
  /** How many times the wire crosses from limb to limb through the air. */
  hops: number;
  /** How many places the hand meant to set the wire down and passed by, because it found no way over the wood to them. */
  far: number;
}

/** A smooth run of numbers from 0 to 1 along the wire: one drawn by the seed every `every` metres, eased between. */
function drift(seed: number, at: number, every: number, salt: number): number {
  const k = Math.floor(at / every);
  const f = at / every - k;
  const a = hash01(seed, k, salt);
  const b = hash01(seed, k + 1, salt);
  return a + (b - a) * f * f * (3 - 2 * f);
}

/**
 * The winding as a hand lays it. `line` is the even winding (x y z a point), `along` the wire's length up to each
 * point, `gap` the room between two turns. The hand strays up and down by the seed, so two turns here run close
 * and there apart, and it pushes the wire into the tree, here a little and there deep between the tiers. Seen from
 * above every point keeps its direction from the trunk. The first and the last of the wire stay where they were.
 */
export function strayLine(tree: GrownTree, line: Float32Array, along: Float64Array, seed: number, gap: number): Float32Array {
  const S = lookSettings.lights.lay.stray;
  const n = line.length / WIRE_FLOATS;
  const out = new Float32Array(line.length);
  const up = Math.min(S.up, gap * S.upOfGap);
  const whole = along[n - 1]! || 1;
  for (let i = 0; i < n; i += 1) {
    const o = i * WIRE_FLOATS;
    const at = along[i]!;
    // Nothing at the two ends, all of it a little way in.
    const ends = Math.min(1, Math.min(at, whole - at) / S.ease);
    const rise = ends * up * ((2 * drift(seed, at, S.upEvery, 811) - 1) + S.fine * (2 * drift(seed, at, S.upEvery * S.fineEvery, 812) - 1));
    const y = Math.min(line[(n - 1) * WIRE_FLOATS + 1]!, Math.max(tree.lowest, line[o + 1]! + rise));
    const push = drift(seed, at, S.inEvery, 813);
    const deep = ends * S.deep * push * push * (0.6 + 0.8 * drift(seed, at, S.inEvery * S.fineEvery, 814));
    // How far inside the tips the wire runs is the seed's too: here almost at the tips, there a hand's breadth in.
    const inset = S.inset[0] + (S.inset[1] - S.inset[0]) * drift(seed, at, S.insetEvery, 815);
    const r = Math.max(S.trunk, (reachAt(tree, y) - inset) * (1 - deep));
    const was = Math.sqrt(line[o]! * line[o]! + line[o + 2]! * line[o + 2]!) || 1;
    out[o] = (line[o]! / was) * r;
    out[o + 1] = y;
    out[o + 2] = (line[o + 2]! / was) * r;
  }
  return out;
}

/**
 * Moves a point out of every piece of wood near it until it has `air` to each skin, by the shortest way out of
 * each. True when it moved.
 */
function pushClear(wood: Wood, at: [number, number, number], air: number): boolean {
  let any = false;
  for (let pass = 0; pass < 6; pass += 1) {
    let moved = false;
    for (let n = 0; n < wood.long.length; n += 1) {
      const by = inside(wood, wood.long[n]!, at[0], at[1], at[2], air, AWAY);
      if (by <= 0) continue;
      at[0] += AWAY[0] * (by + 1e-5);
      at[1] += AWAY[1] * (by + 1e-5);
      at[2] += AWAY[2] * (by + 1e-5);
      moved = true;
    }
    const c = squareOf(wood, Math.floor(at[0] / CELL), Math.floor(at[2] / CELL));
    if (c >= 0) {
      const end = wood.first[c + 1]!;
      for (let e = levelFrom(wood, c, at[1], air + MOVES); e < end; e += 1) {
        const k = wood.list[e]!;
        if (wood.low[k]! - air - MOVES > at[1]) break;
        if (wood.high[k]! + air < at[1] || wood.low[k]! - air > at[1]) continue;
        const by = inside(wood, k, at[0], at[1], at[2], air, AWAY);
        if (by <= 0) continue;
        at[0] += AWAY[0] * (by + 1e-5);
        at[1] += AWAY[1] * (by + 1e-5);
        at[2] += AWAY[2] * (by + 1e-5);
        moved = true;
      }
    }
    if (!moved) break;
    any = true;
  }
  return any;
}

/**
 * Moves a point clear of the wood by `air` metres, by the shortest way out. `at` is x y z and is changed in place.
 * A point wedged between two pieces, which the way out of one sends into the other, takes the nearest free place
 * round it, tried in a fixed order.
 */
export function stepClear(tree: GrownTree, at: [number, number, number], air: number): void {
  if (!pushClear(woodOf(tree), at, air)) return;
  if (hasAir(tree, at[0], at[1], at[2], air / 2)) return;
  for (const far of [0.004, 0.007, 0.011, 0.016, 0.024]) {
    for (const [dx, dy, dz] of AROUND) {
      if (!hasAir(tree, at[0] + dx * far, at[1] + dy * far, at[2] + dz * far, air)) continue;
      at[0] += dx * far;
      at[1] += dy * far;
      at[2] += dz * far;
      return;
    }
  }
}

/** True when some wood's skin is within `most` metres of a point. */
export function woodWithin(tree: GrownTree, x: number, y: number, z: number, most: number): boolean {
  const L = lookSettings.lights.lay;
  const wood = woodOf(tree);
  for (let n = 0; n < wood.long.length; n += 1) if (inside(wood, wood.long[n]!, x, y, z, most, AWAY) > 0) return true;
  // A square holds every piece within a bulb's room and a twig's hold of it; farther wood is in the squares round it.
  const rings = Math.max(0, Math.ceil((most - L.holds - L.bulb) / CELL));
  const cx = Math.floor(x / CELL);
  const cz = Math.floor(z / CELL);
  for (let dx = -rings; dx <= rings; dx += 1) for (let dz = -rings; dz <= rings; dz += 1) {
    const c = squareOf(wood, cx + dx, cz + dz);
    if (c < 0) continue;
    const end = wood.first[c + 1]!;
    for (let e = levelFrom(wood, c, y, most); e < end; e += 1) {
      const k = wood.list[e]!;
      if (wood.low[k]! - most > y) break;
      if (wood.high[k]! + most < y) continue;
      if (inside(wood, k, x, y, z, most, AWAY) > 0) return true;
    }
  }
  return false;
}

/**
 * True when a point has at least `air` metres to the skin of every piece of wood. It reads only the wood sorted
 * near the point, so `air` may not be more than a bulb's own room plus what a twig holds.
 */
export function hasAir(tree: GrownTree, x: number, y: number, z: number, air: number): boolean {
  const wood = woodOf(tree);
  for (let n = 0; n < wood.long.length; n += 1) if (inside(wood, wood.long[n]!, x, y, z, air, AWAY) > 0) return false;
  const c = squareOf(wood, Math.floor(x / CELL), Math.floor(z / CELL));
  if (c < 0) return true;
  const end = wood.first[c + 1]!;
  for (let e = levelFrom(wood, c, y, air); e < end; e += 1) {
    const k = wood.list[e]!;
    if (wood.low[k]! - air > y) break;
    if (wood.high[k]! + air < y) continue;
    if (inside(wood, k, x, y, z, air, AWAY) > 0) return false;
  }
  return true;
}

/** How far the real tips reach from the trunk, by the way round the trunk and by height: `sectors` ways, bands of `band` metres. */
interface Tips {
  rows: number;
  far: Float32Array;
}
const tipsKept = new WeakMap<GrownTree, Tips>();

function tipsOf(tree: GrownTree): Tips {
  const kept = tipsKept.get(tree);
  if (kept) return kept;
  const T = lookSettings.lights.lay.tips;
  const wood = woodOf(tree);
  const rows = Math.max(1, Math.ceil(tree.height / T.band) + 1);
  const far = new Float32Array(rows * T.sectors);
  const p = wood.pieces;
  for (let k = 0; k < wood.count; k += 1) {
    const q = k * FLOATS;
    const ex = p[q + 3]! - p[q]!;
    const ey = p[q + 4]! - p[q + 1]!;
    const ez = p[q + 5]! - p[q + 2]!;
    const parts = Math.max(1, Math.ceil(Math.sqrt(ex * ex + ey * ey + ez * ez) / (T.band / 2)));
    for (let j = 0; j <= parts; j += 1) {
      const f = j / parts;
      const x = p[q]! + ex * f;
      const y = p[q + 1]! + ey * f;
      const z = p[q + 2]! + ez * f;
      const c = tipsCell(T, rows, x, y, z);
      const r = Math.sqrt(x * x + z * z) + T.past;
      if (r > far[c]!) far[c] = r;
    }
  }
  const tips: Tips = { rows, far };
  tipsKept.set(tree, tips);
  return tips;
}

function tipsCell(T: { sectors: number; band: number }, rows: number, x: number, y: number, z: number): number {
  const row = Math.min(rows - 1, Math.max(0, Math.floor(y / T.band)));
  const turn = (exact.atan2(z, x) + Math.PI) / (Math.PI * 2);
  return row * T.sectors + (Math.min(T.sectors - 1, Math.max(0, Math.floor(turn * T.sectors))));
}

/**
 * How far the tips reach from the trunk at a place, in metres. The outline of the tree (reachAt) is a smooth
 * line and the shoots of a real fir end before it here and well past it there, so with `tips.real` the tips are
 * where the wood of that side and height really ends, a needle's stand past the stem, and never short of the
 * outline. Without it they are the outline, as before.
 */
export function tipsAt(tree: GrownTree, x: number, y: number, z: number): number {
  const reach = reachAt(tree, y);
  const T = lookSettings.lights.lay.tips;
  if (!T.real) return reach;
  const tips = tipsOf(tree);
  return Math.max(reach, tips.far[tipsCell(T, tips.rows, x, y, z)]!);
}

/**
 * How well a point is seen from outside the tree, from 0 to 1: the share of the level lines of sight from it that
 * no wood stands within `seen.near` of, from `seen.from` metres on. The lines go straight away from the trunk and
 * to each side of that by each of the angles of `seen.sides`. A twig's stem carries needles on both sides, so a
 * stem that near a line hides what lies behind it.
 */
export function seenFromOutside(tree: GrownTree, x: number, y: number, z: number): number {
  const S = lookSettings.lights.lay.seen;
  const r = Math.sqrt(x * x + z * z);
  if (r < 1e-6) return 0;
  const far = reachAt(tree, y) + S.past;
  const air = Math.max(0, S.near - lookSettings.lights.lay.stem);
  let clear = 0;
  let lines = 0;
  for (let n = -S.sides.length; n <= S.sides.length; n += 1) {
    const a = n === 0 ? 0 : (n < 0 ? -1 : 1) * S.sides[Math.abs(n) - 1]!;
    const c = exact.cos(a);
    const s = exact.sin(a);
    const dx = (x * c - z * s) / r;
    const dz = (x * s + z * c) / r;
    lines += 1;
    let open = true;
    for (let d = S.from; open; d += S.step) {
      const px = x + dx * d;
      const pz = z + dz * d;
      if (px * px + pz * pz > far * far) break;
      open = hasAir(tree, px, y, pz, air);
    }
    if (open) clear += 1;
  }
  return clear / lines;
}

/**
 * Moves a bulb's middle clear of the wood: `bulb` away from the skin of every limb, the trunk and every twig's
 * stem. `at` is x y z and is changed in place. It is kept within `leash` of `home`, the point of the wire it sits
 * on, but the wood comes first: a bulb is never left in wood for its leash.
 */
export function clearOfWood(tree: GrownTree, at: [number, number, number], home: readonly [number, number, number]): void {
  const L = lookSettings.lights.lay;
  const wood = woodOf(tree);
  for (let pass = 0; pass < 4; pass += 1) {
    const lx = at[0] - home[0];
    const ly = at[1] - home[1];
    const lz = at[2] - home[2];
    const l = Math.sqrt(lx * lx + ly * ly + lz * lz);
    if (l > L.leash) {
      at[0] = home[0] + (lx / l) * L.leash;
      at[1] = home[1] + (ly / l) * L.leash;
      at[2] = home[2] + (lz / l) * L.leash;
    }
    if (!pushClear(wood, at, L.bulb + 0.0005)) return;
  }
  // Wedged between two twigs and held by its leash: the leash gives way.
  for (let pass = 0; pass < 8; pass += 1) if (!pushClear(wood, at, L.bulb + 0.0005)) break;
  if (hasAir(tree, at[0], at[1], at[2], L.bulb)) return;
  // Still wedged: the nearest free place round its point of the wire, tried in a fixed order, nearest first.
  for (const far of [0.012, 0.02, 0.03, 0.045, 0.07]) {
    for (const [dx, dy, dz] of AROUND) {
      const x = home[0] + dx * far;
      const y = home[1] + dy * far;
      const z = home[2] + dz * far;
      if (!hasAir(tree, x, y, z, L.bulb + 0.0005)) continue;
      at[0] = x;
      at[1] = y;
      at[2] = z;
      return;
    }
  }
}

/** Fourteen directions round a point: up first, then the sides, the corners and down. */
const AROUND: readonly (readonly [number, number, number])[] = [
  [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1],
  [0.577, 0.577, 0.577], [-0.577, 0.577, 0.577], [0.577, 0.577, -0.577], [-0.577, 0.577, -0.577],
  [0.577, -0.577, 0.577], [-0.577, -0.577, 0.577], [0.577, -0.577, -0.577], [-0.577, -0.577, -0.577], [0, -1, 0],
];

/** How much air a point has to the nearest wood's skin (limbs, trunk and twig stems), in metres; below 0 it is inside. */
export function airToWood(tree: GrownTree, x: number, y: number, z: number, limbsOnly = false): number {
  const wood = woodOf(tree);
  const p = wood.pieces;
  let least = Infinity;
  const last = limbsOnly ? tree.limbCount : wood.count;
  for (let k = 0; k < last; k += 1) {
    const q = k * FLOATS;
    const ex = p[q + 3]! - p[q]!;
    const ey = p[q + 4]! - p[q + 1]!;
    const ez = p[q + 5]! - p[q + 2]!;
    const span = ex * ex + ey * ey + ez * ez;
    const t = span > 0 ? Math.max(0, Math.min(1, ((x - p[q]!) * ex + (y - p[q + 1]!) * ey + (z - p[q + 2]!) * ez) / span)) : 0;
    const dx = x - (p[q]! + ex * t);
    const dy = y - (p[q + 1]! + ey * t);
    const dz = z - (p[q + 2]! + ez * t);
    const air = Math.sqrt(dx * dx + dy * dy + dz * dz) - (p[q + 6]! + (p[q + 7]! - p[q + 6]!) * t);
    if (air < least) least = air;
  }
  return least;
}
