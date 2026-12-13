// The wire of the real strand, laid on the real Fraser fir (kit/02-SUBJECT.md, The lights): it rests on the
// branches it crosses and dips between them, and its bulbs sit at even steps of its true length.
// Everything is in metres, y up, the trunk on the y axis. Nothing here draws.
//
// The rule. The wire starts as the stand-in's winding: the same turns, at the same depth inside the tips. Each
// point of that line then looks straight down and a little up for wood: a twig or a limb that passes under it,
// seen from above, within reach of its fall. Where there is one the wire rests on its top. Between two rests it
// hangs, deeper the longer the span, a little more or less by the seed, and never lower than its fall allows, so
// it cannot pass through a branch it did not find. The same tree, count and seed always give the same wire.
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
  /** For each square of the plan, the pieces that pass over it. */
  cells: Map<number, number[]>;
  /** The lowest and the highest any skin of each piece comes: what is not level with a point is passed over at once. */
  low: Float32Array;
  high: Float32Array;
}
const FLOATS = 8;

const cellOf = (x: number, z: number): number => (Math.floor(x / CELL) + 512) * 1024 + (Math.floor(z / CELL) + 512);

// The wood of a tree is the same for every strand on it, so it is sorted once a tree.
const woodKept = new WeakMap<GrownTree, Wood>();

/** Every limb but the trunk, and every drawn twig's stem, sorted by the squares of the plan they pass over. */
function woodOf(tree: GrownTree): Wood {
  const kept = woodKept.get(tree);
  if (kept) return kept;
  const L = lookSettings.lights.lay;
  const twigs = drawnTwigs(tree);
  const twigCount = twigs.length / TWIG_FLOATS;
  const pieces = new Float32Array((tree.limbCount + twigCount) * FLOATS);
  let count = 0;
  // The trunk is the first limb. The wire winds round it and never rests on it; a bulb keeps clear of it all the same.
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
  const cells = new Map<number, number[]>();
  const low = new Float32Array(count);
  const high = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const q = i * FLOATS;
    const thick = Math.max(pieces[q + 6]!, pieces[q + 7]!);
    low[i] = Math.min(pieces[q + 1]!, pieces[q + 4]!) - thick;
    high[i] = Math.max(pieces[q + 1]!, pieces[q + 4]!) + thick;
    const pad = Math.max(pieces[q + 6]!, pieces[q + 7]!) + L.holds + L.bulb;
    const x0 = Math.floor((Math.min(pieces[q]!, pieces[q + 3]!) - pad) / CELL);
    const x1 = Math.floor((Math.max(pieces[q]!, pieces[q + 3]!) + pad) / CELL);
    const z0 = Math.floor((Math.min(pieces[q + 2]!, pieces[q + 5]!) - pad) / CELL);
    const z1 = Math.floor((Math.max(pieces[q + 2]!, pieces[q + 5]!) + pad) / CELL);
    for (let x = x0; x <= x1; x += 1) {
      for (let z = z0; z <= z1; z += 1) {
        const key = (x + 512) * 1024 + (z + 512);
        const list = cells.get(key);
        if (list) list.push(i);
        else cells.set(key, [i]);
      }
    }
  }
  const wood = { pieces: pieces.subarray(0, count * FLOATS), count, cells, low, high };
  woodKept.set(tree, wood);
  return wood;
}

/** What a laid wire tells of itself, for a reader and for the measures. */
export interface Laid {
  /** Share of the wire's points that rest on wood. */
  resting: number;
  /** How many separate rests the wire has. */
  rests: number;
  /** The deepest any point of the wire hangs under its winding, in metres. */
  deepest: number;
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
    const y = Math.min(tree.highest, Math.max(tree.lowest, line[o + 1]! + rise));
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
 * Lays a winding on the tree. `line` is the winding as points (x y z each), from the bottom of the tree to the
 * top, `inset` how deep inside the tips it runs. The points keep their place seen from above and move up or down
 * only, but for the few that would end in wood, which step aside. Returns the laid line, the wire's length up to
 * each point, and what the wire tells of itself.
 */
export function layWire(tree: GrownTree, line: Float32Array, seed: number, inset: number): { wire: Float32Array; along: Float64Array; laid: Laid } {
  const L = lookSettings.lights.lay;
  const wood = woodOf(tree);
  const n = line.length / WIRE_FLOATS;
  const p = wood.pieces;
  // How low each point may come. Its fall under its winding, and no lower than where the crown's outline, which
  // draws in toward the foot of the tree, would leave it less deep inside the tips than its winding is.
  const floor = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    const x = line[i * WIRE_FLOATS]!;
    const wound = line[i * WIRE_FLOATS + 1]!;
    const z = line[i * WIRE_FLOATS + 2]!;
    const r = Math.sqrt(x * x + z * z) - 1e-6;
    let low = wound - L.drop;
    if (reachAt(tree, low) - inset < r) {
      let high = wound;
      for (let pass = 0; pass < 12; pass += 1) {
        const mid = (low + high) / 2;
        if (reachAt(tree, mid) - inset < r) low = mid;
        else high = mid;
      }
      low = high;
    }
    floor[i] = low;
  }
  // The top of the wood under each point, or NaN where the point finds none.
  const rest = new Float64Array(n).fill(Number.NaN);
  for (let i = 0; i < n; i += 1) {
    const x = line[i * WIRE_FLOATS]!;
    const y = line[i * WIRE_FLOATS + 1]!;
    const z = line[i * WIRE_FLOATS + 2]!;
    const under = wood.cells.get(cellOf(x, z));
    if (!under) continue;
    let top = Number.NaN;
    for (const k of under) {
      // The trunk holds nothing, and neither does wood that is nowhere level with the wire's fall.
      if (k === 0 || wood.high[k]! < floor[i]! || wood.low[k]! > y + L.lift) continue;
      const q = k * FLOATS;
      const ex = p[q + 3]! - p[q]!;
      const ez = p[q + 5]! - p[q + 2]!;
      const span = ex * ex + ez * ez;
      const t = span > 0 ? Math.max(0, Math.min(1, ((x - p[q]!) * ex + (z - p[q + 2]!) * ez) / span)) : 0;
      const half = p[q + 6]! + (p[q + 7]! - p[q + 6]!) * t;
      const dx = p[q]! + ex * t - x;
      const dz = p[q + 2]! + ez * t - z;
      if (dx * dx + dz * dz > (L.holds + half) * (L.holds + half)) continue;
      const at = p[q + 1]! + (p[q + 4]! - p[q + 1]!) * t;
      // Wood whose body reaches into the wire's fall holds it: the wire lies on its top.
      if (at + half < floor[i]! || at - half > y + L.lift) continue;
      if (!(top >= at + half)) top = at + half;
    }
    // Half the wire's own thickness above the wood. The wire is 4 mm thick (WIRE_WIDTH of strand.ts).
    if (top === top) rest[i] = top + 0.002;
  }
  // The wire's length along its winding, up to each point.
  const step = new Float64Array(n);
  for (let i = 1; i < n; i += 1) {
    const dx = line[i * WIRE_FLOATS]! - line[(i - 1) * WIRE_FLOATS]!;
    const dy = line[i * WIRE_FLOATS + 1]! - line[(i - 1) * WIRE_FLOATS + 1]!;
    const dz = line[i * WIRE_FLOATS + 2]! - line[(i - 1) * WIRE_FLOATS + 2]!;
    step[i] = step[i - 1]! + Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  // A wire does not follow every twig down and up again: it lies on the higher ones and passes over a lower one
  // between them. A rest is let go when the wire hanging from the rest before it to the rest after it stays above it.
  const sagAt = (from: number, to: number, k: number): number => {
    const span = step[to]! - step[from]!;
    const u = span > 0 ? (step[k]! - step[from]!) / span : 0;
    return 4 * L.dip * span * u * (1 - u);
  };
  const kept: number[] = [];
  for (let i = 0; i < n; i += 1) {
    if (rest[i] !== rest[i]) continue;
    while (kept.length >= 2) {
      const a = kept[kept.length - 2]!;
      const b = kept[kept.length - 1]!;
      const u = (step[b]! - step[a]!) / (step[i]! - step[a]! || 1);
      if (rest[b]! >= rest[a]! + (rest[i]! - rest[a]!) * u - sagAt(a, i, b)) break;
      kept.pop();
    }
    kept.push(i);
  }
  // Between two rests the wire hangs: deeper the longer the span, by the seed a little more or less, and never
  // lower under its winding than its fall.
  const y = new Float64Array(n);
  for (let r = 0; r <= kept.length; r += 1) {
    const from = r > 0 ? kept[r - 1]! : -1;
    const to = r < kept.length ? kept[r]! : n;
    if (to < n) y[to] = rest[to]!;
    if (to - from < 2) continue;
    const a = from >= 0 ? rest[from]! : Number.NaN;
    const b = to < n ? rest[to]! : Number.NaN;
    const first = Math.max(0, from);
    const span = step[Math.min(n - 1, to)]! - step[first]!;
    const dip = L.dip * span * (1 + L.dipPlay * (2 * hash01(seed, first, 733) - 1));
    for (let k = from + 1; k < to; k += 1) {
      const wound = line[k * WIRE_FLOATS + 1]!;
      const u = (step[k]! - step[first]!) / (span || 1);
      // An end of the wire past its last rest goes from that rest's height to its winding's.
      const level = a === a && b === b ? a + (b - a) * u : a === a ? a + (wound - a) * u : b === b ? wound + (b - wound) * u : wound;
      y[k] = Math.max(floor[k]!, level - 4 * dip * u * (1 - u));
    }
  }
  // A wire has some stiffness: the corners are eased, twice. No point is eased into wood it found under it.
  for (let pass = 0; pass < 2; pass += 1) {
    let last = y[0]!;
    for (let i = 1; i + 1 < n; i += 1) {
      const eased = (last + 2 * y[i]! + y[i + 1]!) / 4;
      last = y[i]!;
      y[i] = eased;
    }
  }
  for (let i = 0; i < n; i += 1) {
    // Easing may not take a point under its fall where the hand strayed up beside it.
    if (y[i]! < floor[i]!) y[i] = floor[i]!;
    if (rest[i] === rest[i] && y[i]! < rest[i]!) y[i] = rest[i]!;
    // Wood it did not find, because it stands above its fall or leans steeply: the wire goes over it.
    const x = line[i * WIRE_FLOATS]!;
    const z = line[i * WIRE_FLOATS + 2]!;
    const under = wood.cells.get(cellOf(x, z));
    for (let pass = 0; under && pass < 3; pass += 1) {
      let up = 0;
      for (const k of under) {
        if (wood.high[k]! + 0.002 < y[i]! || wood.low[k]! - 0.002 > y[i]!) continue;
        const q = k * FLOATS;
        const ex = p[q + 3]! - p[q]!;
        const ey = p[q + 4]! - p[q + 1]!;
        const ez = p[q + 5]! - p[q + 2]!;
        const span = ex * ex + ey * ey + ez * ez;
        const t = span > 0 ? Math.max(0, Math.min(1, ((x - p[q]!) * ex + (y[i]! - p[q + 1]!) * ey + (z - p[q + 2]!) * ez) / span)) : 0;
        const need = p[q + 6]! + (p[q + 7]! - p[q + 6]!) * t + 0.002;
        const dx = x - (p[q]! + ex * t);
        const dy = y[i]! - (p[q + 1]! + ey * t);
        const dz = z - (p[q + 2]! + ez * t);
        const flat = dx * dx + dz * dz;
        if (flat + dy * dy >= need * need) continue;
        // Straight up until it is clear of this piece.
        up = Math.max(up, Math.sqrt(Math.max(0, need * need - flat)) - dy);
      }
      if (up <= 0) break;
      y[i] = y[i]! + up + 1e-5;
    }
  }
  const wire = new Float32Array(line.length);
  const point: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < n; i += 1) {
    const o = i * WIRE_FLOATS;
    point[0] = line[o]!;
    point[1] = y[i]!;
    point[2] = line[o + 2]!;
    // Wood that leans too steeply to climb over: the wire steps aside, by the shortest way out.
    pushClear(wood, point, 0.002);
    wire[o] = point[0];
    wire[o + 1] = point[1];
    wire[o + 2] = point[2];
    y[i] = point[1];
  }
  // What the wire tells, read off the wire as it lies: a point rests when it lies on the wood it found.
  let rests = 0;
  let resting = 0;
  let wasResting = false;
  for (let i = 0; i < n; i += 1) {
    const here = rest[i] === rest[i] && y[i]! <= rest[i]! + 0.001;
    if (here) {
      resting += 1;
      if (!wasResting) rests += 1;
    }
    wasResting = here;
  }
  const along = new Float64Array(n);
  let deepest = 0;
  for (let i = 0; i < n; i += 1) {
    const o = i * WIRE_FLOATS;
    deepest = Math.max(deepest, line[o + 1]! - y[i]!);
    if (i > 0) {
      const dx = wire[o]! - wire[o - 3]!;
      const dy = wire[o + 1]! - wire[o - 2]!;
      const dz = wire[o + 2]! - wire[o - 1]!;
      along[i] = along[i - 1]! + Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
  }
  return { wire, along, laid: { resting: resting / n, rests, deepest } };
}

/**
 * Moves a point out of every piece of wood near it until it has `air` to each skin, by the shortest way out of
 * each. True when it moved.
 */
function pushClear(wood: Wood, at: [number, number, number], air: number): boolean {
  const p = wood.pieces;
  let any = false;
  for (let pass = 0; pass < 6; pass += 1) {
    let moved = false;
    for (const k of wood.cells.get(cellOf(at[0], at[2])) ?? []) {
      if (wood.high[k]! + air < at[1] || wood.low[k]! - air > at[1]) continue;
      const q = k * FLOATS;
      const ex = p[q + 3]! - p[q]!;
      const ey = p[q + 4]! - p[q + 1]!;
      const ez = p[q + 5]! - p[q + 2]!;
      const span = ex * ex + ey * ey + ez * ez;
      const t = span > 0 ? Math.max(0, Math.min(1, ((at[0] - p[q]!) * ex + (at[1] - p[q + 1]!) * ey + (at[2] - p[q + 2]!) * ez) / span)) : 0;
      const need = p[q + 6]! + (p[q + 7]! - p[q + 6]!) * t + air;
      let dx = at[0] - (p[q]! + ex * t);
      let dy = at[1] - (p[q + 1]! + ey * t);
      let dz = at[2] - (p[q + 2]! + ez * t);
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d >= need) continue;
      // Straight away from the wood; a point on the wood's own line goes up.
      if (d < 1e-6) { dx = 0; dy = 1; dz = 0; } else { dx /= d; dy /= d; dz /= d; }
      const by = need - d + 1e-5;
      at[0] += dx * by;
      at[1] += dy * by;
      at[2] += dz * by;
      moved = true;
    }
    if (!moved) break;
    any = true;
  }
  return any;
}

/**
 * True when a point has at least `air` metres to the skin of every piece of wood. It reads only the wood sorted
 * near the point, so `air` may not be more than a bulb's own room plus what a twig holds.
 */
export function hasAir(tree: GrownTree, x: number, y: number, z: number, air: number): boolean {
  const wood = woodOf(tree);
  const p = wood.pieces;
  for (const k of wood.cells.get(cellOf(x, z)) ?? []) {
    if (wood.high[k]! + air < y || wood.low[k]! - air > y) continue;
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
    if (dx * dx + dy * dy + dz * dz < need * need) return false;
  }
  return true;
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
