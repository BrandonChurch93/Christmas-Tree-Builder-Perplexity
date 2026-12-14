// The way a hand lays the strand on the real Fraser fir: along the limbs, in toward the trunk and out again, round
// the tree and up as it goes. Everything is in metres, y up, the trunk on the y axis. Nothing here draws.
//
// The rule. The limbs of the tree are a web: every limb is walked in short steps, and two limbs that pass close to
// each other are joined by a step through the air. The hand follows the winding round the tree and sets the wire
// down at places along it, here near the tips and there deep inside. Between two places the wire takes the
// shortest way over the web, and a step through the air costs several times its length, so the wire runs along
// the wood and crosses from limb to limb where they stand close. Wood that already carries wire costs a little
// more, so the turns do not all take the same limbs. The same tree, count and seed always give the same wire.
import * as exact from '../../core/exact';
import { layStops, layTop, lookSettings } from '../../core/lookSettings';
import { hash01 } from '../../core/random';
import { LIMB_FLOATS, type GrownTree } from '../tree/grow';
import { WOOD_FLOATS, hasAir, stepClear, tipsAt, woodPieces, type Laid } from './lay';

const WIRE_FLOATS = 3;
/** Half the wire's thickness: its middle lies this far off the wood's skin. */
const WIRE_HALF = 0.002;
/** Two places of the web nearer than this are one joint of the wood, not a step through the air. */
const JOINT = 0.006;

/** The limbs of a tree as the places the wire can lie and the steps between them. */
interface Web {
  count: number;
  /** x y z a place, on the wood's own line. */
  at: Float32Array;
  /** x y z a place: where the wire's middle lies when it rests there, on the wood's upper side. */
  on: Float32Array;
  /** The steps that leave each place: those of place i are first[i] to first[i + 1]. */
  first: Int32Array;
  to: Int32Array;
  cost: Float32Array;
  /** 1 for a step through the air. */
  air: Uint8Array;
  /** The places that hang together with the top, by the boxes of space they stand in, to find the ones near a point. */
  boxes: Boxes;
  /** What it costs the wire to come to each place for lying deep inside the tips. */
  deep: Float32Array;
  /** The leader's highest place. */
  top: number;
}

/** Places sorted into boxes of space: those of box b are list[first[b]] to list[first[b + 1] - 1]. */
interface Boxes {
  side: number;
  x0: number;
  y0: number;
  z0: number;
  nx: number;
  ny: number;
  nz: number;
  first: Int32Array;
  list: Int32Array;
}

/** Sorts the places into boxes, all of them or those `keep` marks. */
function sortPlaces(at: Float32Array, count: number, keep: Uint8Array | null, side: number): Boxes {
  let x0 = Infinity;
  let y0 = Infinity;
  let z0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  let z1 = -Infinity;
  for (let i = 0; i < count; i += 1) {
    const o = i * 3;
    if (at[o]! < x0) x0 = at[o]!;
    if (at[o]! > x1) x1 = at[o]!;
    if (at[o + 1]! < y0) y0 = at[o + 1]!;
    if (at[o + 1]! > y1) y1 = at[o + 1]!;
    if (at[o + 2]! < z0) z0 = at[o + 2]!;
    if (at[o + 2]! > z1) z1 = at[o + 2]!;
  }
  if (count === 0) { x0 = 0; y0 = 0; z0 = 0; x1 = 0; y1 = 0; z1 = 0; }
  const nx = Math.floor((x1 - x0) / side) + 1;
  const ny = Math.floor((y1 - y0) / side) + 1;
  const nz = Math.floor((z1 - z0) / side) + 1;
  const first = new Int32Array(nx * ny * nz + 1);
  const box = new Int32Array(count);
  let kept = 0;
  for (let i = 0; i < count; i += 1) {
    if (keep && !keep[i]) { box[i] = -1; continue; }
    const o = i * 3;
    const b = (Math.floor((at[o]! - x0) / side) * ny + Math.floor((at[o + 1]! - y0) / side)) * nz + Math.floor((at[o + 2]! - z0) / side);
    box[i] = b;
    first[b + 1]! += 1;
    kept += 1;
  }
  for (let b = 0; b < nx * ny * nz; b += 1) first[b + 1]! += first[b]!;
  const fill = first.slice(0, nx * ny * nz);
  const list = new Int32Array(kept);
  for (let i = 0; i < count; i += 1) {
    const b = box[i]!;
    if (b < 0) continue;
    list[fill[b]!] = i;
    fill[b]! += 1;
  }
  return { side, x0, y0, z0, nx, ny, nz, first, list };
}

// Kept with the share of the leader the winding goes on for: a tree asked again under another share is walked again.
const webKept = new WeakMap<GrownTree, { web: Web; top: number }>();

// The web is made in small pieces of work, each its own function: a tree is walked once, and short functions are
// the ones a browser runs fast from their first call.

/** The web while it is made. */
interface Making {
  at: number[];
  on: number[];
  chainOf: number[];
  from: number[];
  dest: number[];
  price: number[];
  through: number[];
  /** The limb being walked, the last place set on it, and the last piece that went on with a limb. */
  chain: number;
  last: number;
  lastEnd: number;
  /** The places on the limbs by where they are, so a twig finds the place it grows from. */
  where: Map<number, number>;
}

/** A point as one number, to the half millimetre. */
const pointKey = (x: number, y: number, z: number): number =>
  ((Math.round(x * 2000) + 8192) * 16384 + (Math.round(y * 2000) + 8192)) * 16384 + (Math.round(z * 2000) + 8192);

function place(m: Making, x: number, y: number, z: number, ox: number, oy: number, oz: number): number {
  m.at.push(x, y, z);
  m.on.push(ox, oy, oz);
  m.chainOf.push(m.chain);
  return m.chainOf.length - 1;
}

function step(m: Making, a: number, b: number, cost: number, air: number): void {
  m.from.push(a, b);
  m.dest.push(b, a);
  m.price.push(cost, cost);
  m.through.push(air, air);
}

/** Sets the places of one piece of a limb and the steps along it. Above `open` the limbs carry wire from the trunk out. */
function walkPiece(m: Making, tree: GrownTree, i: number, open: number): void {
  const W = lookSettings.lights.walk;
  const limbs = tree.limbs;
  const o = i * LIMB_FLOATS;
  const ax = limbs[o]!;
  const ay = limbs[o + 1]!;
  const az = limbs[o + 2]!;
  const bx = limbs[o + 3]!;
  const by = limbs[o + 4]!;
  const bz = limbs[o + 5]!;
  // A piece that stands on the trunk's own line is the trunk's, which is walked on its own.
  if (ax * ax + az * az < 1e-10 && bx * bx + bz * bz < 1e-10) { m.lastEnd = -1; return; }
  // A piece that begins where the one before it ended goes on with its limb.
  const joined = m.lastEnd === i - 1 && limbs[o - 5] === ax && limbs[o - 4] === ay && limbs[o - 3] === az;
  if (!joined) { m.chain += 1; m.last = -1; }
  m.lastEnd = i;
  let tx = bx - ax;
  let ty = by - ay;
  let tz = bz - az;
  const length = Math.sqrt(tx * tx + ty * ty + tz * tz);
  if (length < 1e-6) return;
  tx /= length;
  ty /= length;
  tz /= length;
  // The wood's upper side: straight up, turned square to the piece. A piece that stands upright has no upper
  // side, and the wire lies on the side of it that faces away from the trunk.
  let nx = -ty * tx;
  let ny = 1 - ty * ty;
  let nz = -ty * tz;
  let nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (nl < 0.3) {
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;
    const along = mx * tx + mz * tz;
    nx = mx - along * tx;
    ny = -along * ty;
    nz = mz - along * tz;
    nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (nl < 1e-6) { nx = 1; ny = 0; nz = 0; nl = 1; }
  }
  nx /= nl;
  ny /= nl;
  nz /= nl;
  const parts = Math.max(1, Math.round(length / W.node));
  for (let j = joined ? 1 : 0; j <= parts; j += 1) {
    const f = j / parts;
    const x = ax + (bx - ax) * f;
    const y = ay + (by - ay) * f;
    const z = az + (bz - az) * f;
    const half = limbs[o + 6]! + (limbs[o + 7]! - limbs[o + 6]!) * f;
    const r = Math.sqrt(x * x + z * z);
    const reach = tipsAt(tree, x, y, z);
    // No wire at the very tips, and under `open` none near the trunk.
    if (r > reach - W.edge || (y < open && r < reach * W.inner)) { m.last = -1; continue; }
    const lift = half + WIRE_HALF;
    const here = place(m, x, y, z, x + nx * lift, y + ny * lift, z + nz * lift);
    m.where.set(pointKey(x, y, z), here);
    if (m.last >= 0) step(m, m.last, here, length / parts, 0);
    m.last = here;
  }
}

/**
 * Sets the place at the outer end of one twig's stem and the step along the stem to it, from the place on the limb
 * the twig grows from. Only a twig that ends in the outer shell of the crown carries wire: deeper in, the limbs do.
 */
function walkTwig(m: Making, tree: GrownTree, pieces: Float32Array, i: number): void {
  const W = lookSettings.lights.walk;
  const o = i * WOOD_FLOATS;
  const ax = pieces[o]!;
  const ay = pieces[o + 1]!;
  const az = pieces[o + 2]!;
  const from = m.where.get(pointKey(ax, ay, az));
  if (from === undefined) return;
  let tx = pieces[o + 3]! - ax;
  let ty = pieces[o + 4]! - ay;
  let tz = pieces[o + 5]! - az;
  const length = Math.sqrt(tx * tx + ty * ty + tz * tz);
  if (length < 0.02) return;
  tx /= length;
  ty /= length;
  tz /= length;
  // The end of the stem, or as far along it as is still inside the tips.
  let far = length;
  for (let k = 0; k < 4; k += 1) {
    const x = ax + tx * far;
    const y = ay + ty * far;
    const z = az + tz * far;
    const depth = tipsAt(tree, x, y, z) - Math.sqrt(x * x + z * z);
    if (depth >= W.edge) {
      if (depth > W.shell) return;
      // The wire lies on the stem's upper side, or beside an upright stem.
      let nx = -ty * tx;
      let ny = 1 - ty * ty;
      let nz = -ty * tz;
      const nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (nl < 0.3) { nx = tz; ny = 0; nz = -tx; }
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      const lift = pieces[o + 6]! + WIRE_HALF;
      m.chain += 1;
      const here = place(m, x, y, z, x + (nx / l) * lift, y + (ny / l) * lift, z + (nz / l) * lift);
      step(m, from, here, far, 0);
      return;
    }
    far -= length / 4;
  }
}

/** The nearest places of other limbs, a few for each place, nearest first. */
interface Near {
  few: number;
  k: Int32Array;
  d: Float32Array;
  found: Uint8Array;
}

function keepNear(n: Near, i: number, k: number, d2: number): void {
  const o = i * n.few;
  const have = n.found[i]!;
  if (have === n.few && d2 >= n.d[o + n.few - 1]!) return;
  let slot = have < n.few ? have : n.few - 1;
  while (slot > 0 && n.d[o + slot - 1]! > d2) {
    n.d[o + slot] = n.d[o + slot - 1]!;
    n.k[o + slot] = n.k[o + slot - 1]!;
    slot -= 1;
  }
  n.d[o + slot] = d2;
  n.k[o + slot] = k;
  if (have < n.few) n.found[i] = have + 1;
}

/** Meets the places of box b with those of box c (or with the ones after them in b itself), each two once. */
function meetBoxes(m: Making, near: Near, all: Boxes, at: Float32Array, chainOf: Int32Array, b: number, c: number, most2: number): void {
  const b1 = all.first[b + 1]!;
  const c1 = all.first[c + 1]!;
  for (let e = all.first[b]!; e < b1; e += 1) {
    const i = all.list[e]!;
    const x = at[i * 3]!;
    const y = at[i * 3 + 1]!;
    const z = at[i * 3 + 2]!;
    const mine = chainOf[i]!;
    for (let f = c === b ? e + 1 : all.first[c]!; f < c1; f += 1) {
      const k = all.list[f]!;
      if (chainOf[k] === mine) continue;
      const ex = at[k * 3]! - x;
      const ey = at[k * 3 + 1]! - y;
      const ez = at[k * 3 + 2]! - z;
      const d2 = ex * ex + ey * ey + ez * ez;
      if (d2 > most2) continue;
      // Nearer than a joint the two are one joint of the wood, where a limb forks.
      if (d2 < JOINT * JOINT) step(m, i, k, Math.sqrt(d2) + 1e-4, 0);
      else {
        keepNear(near, i, k, d2);
        keepNear(near, k, i, d2);
      }
    }
  }
}

/** The part of the web a place belongs to: places joined by steps are one part. */
function rootOf(part: Int32Array, i: number): number {
  let r = i;
  while (part[r] !== r) r = part[r]!;
  while (part[i] !== r) {
    const up = part[i]!;
    part[i] = r;
    i = up;
  }
  return r;
}

/** The place of part `of` nearest to place i, and how far it is, squared. */
function nearestOfPart(at: Float32Array, partOf: Int32Array, of: number, i: number, out: { k: number; d2: number }): void {
  const x = at[i * 3]!;
  const y = at[i * 3 + 1]!;
  const z = at[i * 3 + 2]!;
  for (let k = 0; k < partOf.length; k += 1) {
    if (partOf[k] !== of) continue;
    const ex = at[k * 3]! - x;
    const ey = at[k * 3 + 1]! - y;
    const ez = at[k * 3 + 2]! - z;
    const d2 = ex * ex + ey * ey + ez * ez;
    if (d2 < out.d2) { out.d2 = d2; out.k = k; }
  }
}

/** The web of a tree's limbs. It is the same for every strand on the tree, so it is made once a tree. */
function webOf(tree: GrownTree): Web {
  const kept = webKept.get(tree);
  const share = layTop();
  if (kept && kept.top === share) return kept.web;
  const W = lookSettings.lights.walk;
  const limbs = tree.limbs;
  const m: Making = { at: [], on: [], chainOf: [], from: [], dest: [], price: [], through: [], chain: -1, last: -1, lastEnd: -1, where: new Map() };
  // Near the top the crown is narrow and the wire lies close round the trunk: from here up every limb carries it
  // from the trunk out, and the trunk itself does.
  const open = tree.highest - (tree.highest - tree.lowest) * W.open;
  for (let i = 1; i < tree.limbCount; i += 1) walkPiece(m, tree, i, open);
  // The twigs at the outside of the crown: the wire runs out along a stem to its end and crosses to the next.
  const wood = woodPieces(tree);
  for (let i = wood.limbs; i < wood.count; i += 1) walkTwig(m, tree, wood.pieces, i);
  // The trunk from there to the top of the winding: the wire winds up it, a turn every `leaderTurn` metres.
  m.chain += 1;
  m.last = -1;
  const topAt = tree.highest + (tree.height - tree.highest) * share;
  const rungs = Math.max(1, Math.round((topAt - open) / W.node));
  for (let j = 0; j <= rungs; j += 1) {
    const y = open + ((topAt - open) * j) / rungs;
    const lift = limbs[6]! + (limbs[7]! - limbs[6]!) * (y / tree.height) + WIRE_HALF;
    const a = (y / W.leaderTurn) * Math.PI * 2;
    const here = place(m, 0, y, 0, exact.cos(a) * lift, y, exact.sin(a) * lift);
    if (m.last >= 0) step(m, m.last, here, (topAt - open) / rungs, 0);
    m.last = here;
  }
  const top = m.last;
  const count = m.chainOf.length;
  const at = new Float32Array(m.at);
  const chainOf = new Int32Array(m.chainOf);
  // Two limbs that pass close to each other: a step through the air from one to the other. From a place a few
  // such steps are enough, to the nearest places of other limbs. Every two places are met once: a box of space
  // meets itself and the half of the boxes round it that come after it.
  const all = sortPlaces(at, count, null, W.jump);
  const near: Near = { few: W.steps, k: new Int32Array(count * W.steps), d: new Float32Array(count * W.steps), found: new Uint8Array(count) };
  for (let bx = 0; bx < all.nx; bx += 1) for (let by = 0; by < all.ny; by += 1) for (let bz = 0; bz < all.nz; bz += 1) {
    const b = (bx * all.ny + by) * all.nz + bz;
    if (all.first[b] === all.first[b + 1]) continue;
    for (let dx = 0; dx <= 1; dx += 1) for (let dy = dx === 0 ? 0 : -1; dy <= 1; dy += 1) for (let dz = dx === 0 && dy === 0 ? 0 : -1; dz <= 1; dz += 1) {
      const ox = bx + dx;
      const oy = by + dy;
      const oz = bz + dz;
      if (ox >= all.nx || oy < 0 || oy >= all.ny || oz < 0 || oz >= all.nz) continue;
      meetBoxes(m, near, all, at, chainOf, b, (ox * all.ny + oy) * all.nz + oz, W.jump * W.jump);
    }
  }
  for (let i = 0; i < count; i += 1) {
    for (let f = 0; f < near.found[i]!; f += 1) {
      const k = near.k[i * near.few + f]!;
      // A step both places keep is written once.
      let both = false;
      if (k < i) for (let g = 0; g < near.found[k]!; g += 1) if (near.k[k * near.few + g] === i) both = true;
      if (!both) step(m, i, k, W.toll + W.air * Math.sqrt(near.d[i * near.few + f]!), 1);
    }
  }
  // The largest part of the web is the crown. Where the trunk's top and the shoots round it stand apart from it,
  // the wire crosses once, by the shortest way there is.
  const part = new Int32Array(count);
  for (let i = 0; i < count; i += 1) part[i] = i;
  for (let e = 0; e < m.from.length; e += 2) {
    const a = rootOf(part, m.from[e]!);
    const b = rootOf(part, m.dest[e]!);
    if (a !== b) part[a] = b;
  }
  const partOf = new Int32Array(count);
  const size = new Int32Array(count);
  for (let i = 0; i < count; i += 1) {
    partOf[i] = rootOf(part, i);
    size[partOf[i]!]! += 1;
  }
  let main = 0;
  for (let i = 0; i < count; i += 1) if (size[i]! > size[main]!) main = i;
  const crown = partOf[top]!;
  if (crown !== main) {
    const best = { k: -1, d2: Infinity };
    let a = -1;
    for (let i = 0; i < count; i += 1) {
      if (partOf[i] !== crown) continue;
      const before = best.d2;
      nearestOfPart(at, partOf, main, i, best);
      if (best.d2 < before) a = i;
    }
    if (a >= 0) step(m, a, best.k, W.toll + W.air * Math.sqrt(best.d2), 1);
  }
  // A place the hand looks for is one that hangs together with the top; a limb that stands apart carries no wire.
  const joined = new Uint8Array(count);
  for (let i = 0; i < count; i += 1) joined[i] = partOf[i] === main || partOf[i] === crown ? 1 : 0;
  const boxes = sortPlaces(at, count, joined, W.jump);
  // The steps sorted by the place they leave.
  const steps = m.from.length;
  const first = new Int32Array(count + 1);
  for (let e = 0; e < steps; e += 1) first[m.from[e]! + 1]! += 1;
  for (let i = 0; i < count; i += 1) first[i + 1]! += first[i]!;
  const fill = first.slice(0, count);
  const to = new Int32Array(steps);
  const cost = new Float32Array(steps);
  const air = new Uint8Array(steps);
  for (let e = 0; e < steps; e += 1) {
    const slot = fill[m.from[e]!]!;
    fill[m.from[e]!]! += 1;
    to[slot] = m.dest[e]!;
    cost[slot] = m.price[e]!;
    air[slot] = m.through[e]!;
  }
  // A place deep inside the tips costs the wire a little to come to, so between two places near the tips the
  // wire keeps to the outside of the crown, and dives where the hand sets it down deep. The leader costs nothing.
  const deep = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const y = at[i * 3 + 1]!;
    if (y >= tree.highest) continue;
    const depth = tipsAt(tree, at[i * 3]!, y, at[i * 3 + 2]!) - Math.sqrt(at[i * 3]! * at[i * 3]! + at[i * 3 + 2]! * at[i * 3 + 2]!);
    deep[i] = W.sink * Math.max(0, depth - W.deepFrom);
  }
  const web: Web = { count, at, on: new Float32Array(m.on), first, to, cost, air, deep, boxes, top };
  webKept.set(tree, { web, top: share });
  return web;
}

/** The place of the web nearest to a point, or -1 when none is within four boxes of it. */
function nearest(web: Web, x: number, y: number, z: number): number {
  const g = web.boxes;
  const cx = Math.floor((x - g.x0) / g.side);
  const cy = Math.floor((y - g.y0) / g.side);
  const cz = Math.floor((z - g.z0) / g.side);
  let best = -1;
  let least = Infinity;
  for (let ring = 0; ring <= 4; ring += 1) {
    // A place found in a ring can still be beaten by one a ring farther out, and by none beyond that.
    if (best >= 0 && least <= (ring - 1) * g.side * ((ring - 1) * g.side)) break;
    for (let bx = Math.max(0, cx - ring); bx <= Math.min(g.nx - 1, cx + ring); bx += 1) for (let by = Math.max(0, cy - ring); by <= Math.min(g.ny - 1, cy + ring); by += 1) for (let bz = Math.max(0, cz - ring); bz <= Math.min(g.nz - 1, cz + ring); bz += 1) {
      if (Math.max(Math.abs(bx - cx), Math.abs(by - cy), Math.abs(bz - cz)) !== ring) continue;
      const b = (bx * g.ny + by) * g.nz + bz;
      for (let e = g.first[b]!; e < g.first[b + 1]!; e += 1) {
        const k = g.list[e]!;
        const ex = web.at[k * 3]! - x;
        const ey = web.at[k * 3 + 1]! - y;
        const ez = web.at[k * 3 + 2]! - z;
        const d2 = ex * ex + ey * ey + ez * ez;
        if (d2 < least) { least = d2; best = k; }
      }
    }
  }
  return best;
}

/** What one search over the web keeps, made once a strand. */
interface Search {
  cost: Float64Array;
  came: Int32Array;
  cameAir: Uint8Array;
  mark: Int32Array;
  done: Int32Array;
  round: number;
  heapKey: number[];
  heapAt: number[];
}

/** The cheapest way over the web from one place to another, as the places passed and whether each was reached through the air. Null when none is found. */
function wayOver(web: Web, s: Search, used: Uint16Array, from: number, goal: number): { places: number[]; air: number[] } | null {
  const W = lookSettings.lights.walk;
  s.round += 1;
  const round = s.round;
  const gx = web.at[goal * 3]!;
  const gy = web.at[goal * 3 + 1]!;
  const gz = web.at[goal * 3 + 2]!;
  const toGoal = (k: number): number => {
    const ex = web.at[k * 3]! - gx;
    const ey = web.at[k * 3 + 1]! - gy;
    const ez = web.at[k * 3 + 2]! - gz;
    return Math.sqrt(ex * ex + ey * ey + ez * ez);
  };
  const key = s.heapKey;
  const node = s.heapAt;
  key.length = 0;
  node.length = 0;
  const push = (k: number, v: number): void => {
    let i = key.length;
    key.push(v);
    node.push(k);
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (key[up]! <= v) break;
      key[i] = key[up]!;
      node[i] = node[up]!;
      i = up;
    }
    key[i] = v;
    node[i] = k;
  };
  const pop = (): number => {
    const out = node[0]!;
    const v = key.pop()!;
    const k = node.pop()!;
    const n = key.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        let down = i * 2 + 1;
        if (down >= n) break;
        if (down + 1 < n && key[down + 1]! < key[down]!) down += 1;
        if (key[down]! >= v) break;
        key[i] = key[down]!;
        node[i] = node[down]!;
        i = down;
      }
      key[i] = v;
      node[i] = k;
    }
    return out;
  };
  s.cost[from] = 0;
  s.mark[from] = round;
  s.came[from] = -1;
  push(from, W.haste * toGoal(from));
  let tried = 0;
  while (key.length > 0) {
    const here = pop();
    if (s.done[here] === round) continue;
    s.done[here] = round;
    if (here === goal) {
      const places: number[] = [];
      const air: number[] = [];
      for (let k = goal; k >= 0; k = s.came[k]!) {
        places.push(k);
        air.push(s.cameAir[k]!);
      }
      places.reverse();
      air.reverse();
      return { places, air };
    }
    tried += 1;
    if (tried > W.most) return null;
    const so = s.cost[here]!;
    for (let e = web.first[here]!; e < web.first[here + 1]!; e += 1) {
      const next = web.to[e]!;
      if (s.done[next] === round) continue;
      const c = so + web.cost[e]! + W.used * used[next]! + web.deep[next]!;
      if (s.mark[next] === round && s.cost[next]! <= c) continue;
      s.mark[next] = round;
      s.cost[next] = c;
      s.came[next] = here;
      s.cameAir[next] = web.air[e]!;
      push(next, c + W.haste * toGoal(next));
    }
  }
  return null;
}

/**
 * Lays the wire of a strand of `count` bulbs. `guide` is the winding the hand follows (x y z a point, bottom to
 * top) and `along` its length up to each point. Returns the wire as `points` points at even steps of its length,
 * the length up to each, and what the wire tells of itself.
 */
export function walkWire(tree: GrownTree, guide: Float32Array, along: Float64Array, seed: number, count: number, points: number): { wire: Float32Array; along: Float64Array; laid: Laid } {
  const W = lookSettings.lights.walk;
  const P = layStops();
  const L = lookSettings.lights.lay;
  const web = webOf(tree);
  const n = guide.length / WIRE_FLOATS;
  const whole = along[n - 1]!;
  // The places the hand sets the wire down, one every `step` metres of the winding, more or less by the seed.
  const stops: number[] = [];
  let i = 0;
  let j = 0;
  for (let s = 0; s < whole; j += 1) {
    while (i < n - 1 && along[i + 1]! < s) i += 1;
    const o = i * WIRE_FLOATS;
    const y = guide[o + 1]!;
    const reach = tipsAt(tree, guide[o]!, y, guide[o + 2]!);
    // Here near the tips, there deep inside, as far as a share of the way to the trunk.
    const pick = hash01(seed, j, 822);
    let depth: number;
    if (pick < P.shallow) depth = P.inset[0] + (P.inset[1] - P.inset[0]) * hash01(seed, j, 823);
    else {
      const v = (pick - P.shallow) / (1 - P.shallow);
      depth = Math.min(W.deepest * reach, W.deepFrom + v * v * Math.max(0, Math.min(W.deepMost, W.deepest * reach) - W.deepFrom));
    }
    const r = Math.sqrt(guide[o]! * guide[o]! + guide[o + 2]! * guide[o + 2]!) || 1;
    const want = Math.max(reach * W.inner + 0.01, reach - depth);
    const stop = nearest(web, (guide[o]! / r) * want, y, (guide[o + 2]! / r) * want);
    if (stop >= 0 && stop !== stops[stops.length - 1]) stops.push(stop);
    s += W.step * (1 - W.stepPlay + 2 * W.stepPlay * hash01(seed, j, 821));
  }
  // The strand ends at the top of its winding, on the leader.
  if (stops[stops.length - 1] !== web.top) stops.push(web.top);

  const search: Search = {
    cost: new Float64Array(web.count),
    came: new Int32Array(web.count),
    cameAir: new Uint8Array(web.count),
    mark: new Int32Array(web.count),
    done: new Int32Array(web.count),
    round: 0,
    heapKey: [],
    heapAt: [],
  };
  const used = new Uint16Array(web.count);
  // The wire as a line of points, and for each whether the wire came to it through the air.
  const line: number[] = [];
  let hops = 0;
  let far = 0;
  let deepest = 0;
  const put = (x: number, y: number, z: number): void => {
    line.push(x, y, z);
  };
  // A stretch through the air from the last point to a place: it hangs, deeper the longer it is.
  const hang = (k: number, salt: number): void => {
    const q = line.length - 3;
    const ax = line[q]!;
    const ay = line[q + 1]!;
    const az = line[q + 2]!;
    const bx = web.on[k * 3]!;
    const by = web.on[k * 3 + 1]!;
    const bz = web.on[k * 3 + 2]!;
    const span = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay) + (bz - az) * (bz - az));
    const dip = Math.min(L.drop, L.dip * span * (1 + L.dipPlay * (2 * hash01(seed, salt, 733) - 1)));
    deepest = Math.max(deepest, dip);
    const parts = Math.max(2, Math.round(span / W.node));
    for (let p = 1; p < parts; p += 1) {
      const u = p / parts;
      put(ax + (bx - ax) * u, ay + (by - ay) * u - 4 * dip * u * (1 - u), az + (bz - az) * u);
    }
    put(bx, by, bz);
  };
  put(web.on[stops[0]! * 3]!, web.on[stops[0]! * 3 + 1]!, web.on[stops[0]! * 3 + 2]!);
  used[stops[0]!]! += 1;
  for (let k = 1; k < stops.length; k += 1) {
    const way = wayOver(web, search, used, stops[k - 1]!, stops[k]!);
    if (!way) {
      // No way over the wood was found to this place: the hand passes it by. Only to the top, where the strand
      // must end, the wire goes straight across.
      far += 1;
      if (k < stops.length - 1) {
        stops[k] = stops[k - 1]!;
        continue;
      }
      hang(stops[k]!, line.length);
      used[stops[k]!]! += 1;
      continue;
    }
    for (let m = 1; m < way.places.length; m += 1) {
      const place = way.places[m]!;
      if (way.air[m]) {
        hops += 1;
        hang(place, line.length);
      } else put(web.on[place * 3]!, web.on[place * 3 + 1]!, web.on[place * 3 + 2]!);
      used[place]! += 1;
    }
  }
  // The length of the line up to each of its points.
  let m = line.length / 3;
  let run = new Float64Array(m);
  for (let k = 1; k < m; k += 1) {
    const q = k * 3;
    run[k] = run[k - 1]! + Math.sqrt((line[q]! - line[q - 3]!) * (line[q]! - line[q - 3]!) + (line[q + 1]! - line[q - 2]!) * (line[q + 1]! - line[q - 2]!) + (line[q + 2]! - line[q - 1]!) * (line[q + 2]! - line[q - 1]!));
  }
  // The last bulb sits half a step of the wire from its end. The end of the wire is tucked back down the way it
  // came by that half step, so the last bulb stands at the top of the winding.
  if (count > 0 && m > 1) {
    const tuck = run[m - 1]! / (2 * count - 1);
    const end = run[m - 1]!;
    for (let k = m - 2; k >= 0; k -= 1) {
      const back = end - run[k]!;
      if (back >= tuck) {
        const span = run[k + 1]! - run[k]! || 1;
        const u = (end - tuck - run[k]!) / span;
        put(line[k * 3]! + (line[k * 3 + 3]! - line[k * 3]!) * u, line[k * 3 + 1]! + (line[k * 3 + 4]! - line[k * 3 + 1]!) * u, line[k * 3 + 2]! + (line[k * 3 + 5]! - line[k * 3 + 2]!) * u);
        break;
      }
      put(line[k * 3]!, line[k * 3 + 1]!, line[k * 3 + 2]!);
    }
    const before = m;
    m = line.length / 3;
    const longer = new Float64Array(m);
    longer.set(run);
    for (let k = before; k < m; k += 1) {
      const q = k * 3;
      longer[k] = longer[k - 1]! + Math.sqrt((line[q]! - line[q - 3]!) * (line[q]! - line[q - 3]!) + (line[q + 1]! - line[q - 2]!) * (line[q + 1]! - line[q - 2]!) + (line[q + 2]! - line[q - 1]!) * (line[q + 2]! - line[q - 1]!));
    }
    run = longer;
  }
  // The wire told as `points` points at even steps of its length, each clear of the wood by its own half thickness.
  const wire = new Float32Array(points * WIRE_FLOATS);
  const length = run[m - 1]!;
  const point: [number, number, number] = [0, 0, 0];
  let at = 0;
  for (let k = 0; k < points; k += 1) {
    const where = (length * k) / (points - 1);
    while (at < m - 2 && run[at + 1]! < where) at += 1;
    const span = run[at + 1]! - run[at]!;
    const u = span > 0 ? Math.min(1, (where - run[at]!) / span) : 0;
    const q = at * 3;
    point[0] = line[q]! + (line[q + 3]! - line[q]!) * u;
    point[1] = line[q + 1]! + (line[q + 4]! - line[q + 1]!) * u;
    point[2] = line[q + 2]! + (line[q + 5]! - line[q + 2]!) * u;
    stepClear(tree, point, WIRE_HALF);
    wire.set(point, k * WIRE_FLOATS);
  }
  // What the wire tells, read off the wire as it lies: a point rests when its skin is within a millimetre of wood's.
  const told = new Float64Array(points);
  let rests = 0;
  let resting = 0;
  let wasResting = false;
  for (let k = 0; k < points; k += 1) {
    const o = k * WIRE_FLOATS;
    if (k > 0) told[k] = told[k - 1]! + Math.sqrt((wire[o]! - wire[o - 3]!) * (wire[o]! - wire[o - 3]!) + (wire[o + 1]! - wire[o - 2]!) * (wire[o + 1]! - wire[o - 2]!) + (wire[o + 2]! - wire[o - 1]!) * (wire[o + 2]! - wire[o - 1]!));
    const here = !hasAir(tree, wire[o]!, wire[o + 1]!, wire[o + 2]!, WIRE_HALF + 0.001);
    if (here) {
      resting += 1;
      if (!wasResting) rests += 1;
    }
    wasResting = here;
  }
  return { wire, along: told, laid: { resting: resting / points, rests, deepest, hops, far } };
}
