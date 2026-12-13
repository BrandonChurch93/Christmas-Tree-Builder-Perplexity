// The real packing of the gifts (row 115): an uneven heap at the crown's edge, as S1e's foot, in place of the
// stand-in's even ring (packGifts in ./standin.ts, which stays as it is and stays the default). It stands behind
// the trimmings' word. The scene's one call packs once with the packer that is on, keeps that list as the boxes
// with their true tops, hands it to buildGifts, and hands giftsStanding of it (./build.ts) to its readers.
//
// Every box is solid from the floor to its top for whoever reads the list: `height` is a gift's top over the floor.
// Where one stands on another, `foot` says how high its own foot is; that number is this folder's alone.
// No box stands in the needles at any turn of the tree. The crown is read through the tree's doors (the twigs as
// drawn and the limbs), and the lower, wider fir of row 115 is taken with it, so the one packing holds on both.
import * as exact from '../../core/exact';
import { lookSettings } from '../../core/lookSettings';
import { stream } from '../../core/random';
import { drawnTwigs } from '../tree/fraser';
import { LIMB_FLOATS, TWIG_FLOATS, type GrownTree } from '../tree/grow';
import { GIFT_GAP, type Gift } from './standin';
import { trimSettings, type PackSlot } from './trimSettings';

/** A gift of the real packing. To every reader it is a `Gift`, solid from the floor to `height`. */
export interface PackedGift extends Gift {
  /** How high its own foot stands over the floor: the top of the gift it stands on. Left out on the floor. */
  foot?: number;
  /** True when another gift stands on it; it then carries no bow. */
  carries?: boolean;
}

/** The crown's edge as a gift meets it, the same at every turn of the tree. */
export interface CrownEdge {
  /** The lowest the crown hangs over the floor between two distances from the trunk. Infinity where it has nothing. */
  under(from: number, to: number): number;
  /** The farthest the crown reaches from the trunk at or under a height. 0 where it has nothing. */
  within(top: number): number;
}

const BIN = 0.01;
const ALONG = 8;
const edges = new WeakMap<GrownTree, Map<boolean, CrownEdge>>();

/**
 * The crown's edge of a tree, read through the tree's doors: its limbs, and its twigs as they are drawn (with the
 * real fir's look on, the shoots that look adds), each with its needles round it.
 */
export function crownEdge(tree: GrownTree): CrownEdge {
  const real = tree.species === 'fraser' && lookSettings.fraser.real;
  let byLook = edges.get(tree);
  if (!byLook) edges.set(tree, (byLook = new Map()));
  const kept = byLook.get(real);
  if (kept) return kept;
  const needles = real ? lookSettings.fraser.needleLength[1] : trimSettings.gifts.pack.needles;
  const rings = Math.ceil((2 * tree.reach + 1) / BIN) + 2;
  const bands = Math.ceil(tree.height / BIN) + 2;
  const low = new Float64Array(rings).fill(Infinity);
  const far = new Float64Array(bands);
  const note = (x: number, y: number, z: number, pad: number): void => {
    const r = exact.hypot(x, z);
    const from = Math.max(0, Math.floor((r - pad) / BIN));
    const to = Math.min(rings - 1, Math.floor((r + pad) / BIN));
    for (let i = from; i <= to; i += 1) if (y - pad < low[i]!) low[i] = y - pad;
    const band = Math.min(bands - 1, Math.max(0, Math.floor((y - pad) / BIN)));
    if (r + pad > far[band]!) far[band] = r + pad;
  };
  // The trunk is the first limb: it stands inside everything else.
  for (let i = 1; i < tree.limbCount; i += 1) {
    const o = i * LIMB_FLOATS;
    for (let k = 0; k <= ALONG; k += 1) {
      const t = k / ALONG;
      const at = (a: number): number => tree.limbs[o + a]! + (tree.limbs[o + a + 3]! - tree.limbs[o + a]!) * t;
      note(at(0), at(1), at(2), tree.limbs[o + 6]! + (tree.limbs[o + 7]! - tree.limbs[o + 6]!) * t);
    }
  }
  const twigs = real ? drawnTwigs(tree) : tree.twigs;
  const count = real ? twigs.length / TWIG_FLOATS : tree.twigCount;
  for (let i = 0; i < count; i += 1) {
    const o = i * TWIG_FLOATS;
    for (let k = 0; k <= ALONG; k += 1) {
      const t = (twigs[o + 6]! * k) / ALONG;
      note(twigs[o]! + twigs[o + 3]! * t, twigs[o + 1]! + twigs[o + 4]! * t, twigs[o + 2]! + twigs[o + 5]! * t, needles);
    }
  }
  // The farthest at or under a height: each band takes the bands under it.
  for (let i = 1; i < bands; i += 1) if (far[i - 1]! > far[i]!) far[i] = far[i - 1]!;
  const edge: CrownEdge = {
    under(from, to) {
      let least = Infinity;
      const a = Math.max(0, Math.floor(from / BIN));
      const b = Math.min(rings - 1, Math.floor(to / BIN));
      for (let i = a; i <= b; i += 1) if (low[i]! < least) least = low[i]!;
      return least;
    },
    within(top) {
      return top < 0 ? 0 : far[Math.min(bands - 1, Math.floor(top / BIN))]!;
    },
  };
  byLook.set(real, edge);
  return edge;
}

/** The lower, wider Fraser fir of row 115 by its stated numbers (`gifts.pack.fir`); null for any other tree. */
export function statedFir(tree: Pick<GrownTree, 'species' | 'height'>): CrownEdge | null {
  if (tree.species !== 'fraser') return null;
  const F = trimSettings.gifts.pack.fir;
  const low = F.low * tree.height;
  const far = F.far * tree.height + F.pad;
  return {
    under: (from, to) => (from >= far ? Infinity : to <= F.inner ? F.innerLow * tree.height : low),
    within: (top) => (top >= low ? far : 0),
  };
}

/** The crown the packer packs under: the lower and the wider of the tree's own and the stated fir. */
export function packingCrown(tree: GrownTree): CrownEdge {
  const own = crownEdge(tree);
  const stated = statedFir(tree);
  if (!stated) return own;
  return {
    under: (from, to) => Math.min(own.under(from, to), stated.under(from, to)),
    within: (top) => Math.max(own.within(top), stated.within(top)),
  };
}

type Plan = Pick<Gift, 'x' | 'z' | 'turn' | 'width' | 'depth'>;

/** The nearest and the farthest a gift's footprint reaches from the trunk's line. */
export function reachOf(g: Plan): { near: number; far: number } {
  const c = exact.cos(g.turn);
  const s = exact.sin(g.turn);
  // The trunk's line in the gift's own frame, as `giftSwept` of ./standin.ts takes it.
  const across = Math.abs(g.z * s - g.x * c);
  const deep = Math.abs(g.x * s + g.z * c);
  return {
    near: exact.hypot(Math.max(across - g.width / 2, 0), Math.max(deep - g.depth / 2, 0)),
    far: exact.hypot(across + g.width / 2, deep + g.depth / 2),
  };
}

/**
 * Whether a gift is clear of a crown at every turn of the tree (row 115, term c). A gift under the crown keeps
 * its top `over` under the crown's lower edge there, read over the gift's ring and `side` inward of it. A gift
 * as tall as the crown's lowest needles or taller stands its near side `side` outside the farthest the crown
 * reaches at or under the height of its top. With `tuck` off no gift may stand under the crown at all.
 */
export function clearOfCrown(g: Gift, crown: CrownEdge, tuck: boolean = trimSettings.gifts.pack.tuck): boolean {
  const C = trimSettings.gifts.pack.clear;
  const { near, far } = reachOf(g);
  const over = crown.under(Math.max(0, near - C.side), far);
  if (over === Infinity) return true;
  if (tuck && over - g.height >= C.over - 1e-9) return true;
  return g.height >= crown.under(0, Infinity) && near - crown.within(g.height) >= C.side - 1e-9;
}

function cornersOf(g: Plan): [number, number][] {
  const c = exact.cos(g.turn);
  const s = exact.sin(g.turn);
  return ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).map(([a, b]) => {
    const lx = (a * g.width) / 2;
    const lz = (b * g.depth) / 2;
    return [g.x + lx * c + lz * s, g.z - lx * s + lz * c];
  });
}

/** Whether two footprints stand at least `gap` apart: some side of one has the whole of the other beyond it. */
export function apart(a: Plan, b: Plan, gap: number): boolean {
  const ca = cornersOf(a);
  const cb = cornersOf(b);
  for (const g of [a, b]) {
    const c = exact.cos(g.turn);
    const s = exact.sin(g.turn);
    for (const [ax, az] of [[c, -s], [s, c]] as const) {
      let a0 = Infinity;
      let a1 = -Infinity;
      let b0 = Infinity;
      let b1 = -Infinity;
      for (const [x, z] of ca) {
        const d = x * ax + z * az;
        a0 = Math.min(a0, d);
        a1 = Math.max(a1, d);
      }
      for (const [x, z] of cb) {
        const d = x * ax + z * az;
        b0 = Math.min(b0, d);
        b1 = Math.max(b1, d);
      }
      if (b0 - a1 >= gap || a0 - b1 >= gap) return true;
    }
  }
  return false;
}

/**
 * The real packing rule. A real packing may seat a gift inside the base's edge, on the cloth (row 115); this one
 * seats none there, since under the crown no box of a gift's height is clear of the needles: each gift on the
 * floor stands outside the base's edge by the stand-in's gap, and clear of the crown at every turn. The gifts are
 * added in the order of `gifts.pack.slots`, so adding a gift never moves the ones already there; the one thing
 * that changes is that a gift carries no bow once another stands on it.
 */
export function giftsOf(tree: GrownTree, edge: number, count: number, seed: number): PackedGift[] {
  const P = trimSettings.gifts.pack;
  const n = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const rng = stream(seed, 'gifts packed');
  const crown = packingCrown(tree);
  const gifts: PackedGift[] = [];
  const bearings: number[] = [];
  const onFloor = (): PackedGift[] => gifts.filter((g) => !(g.foot! > 0));
  type Shape = Pick<Gift, 'width' | 'depth' | 'height'>;
  const at = (shape: Shape, lean: number, bearing: number, r: number): PackedGift => ({ x: exact.sin(bearing) * r, z: exact.cos(bearing) * r, turn: lean + bearing, ...shape });
  const free = (g: PackedGift): boolean => reachOf(g).near >= edge + GIFT_GAP && clearOfCrown(g, crown);
  /** The first seat on a bearing, from a distance outward, that is clear of the base, the crown and the gifts there. */
  const seatAt = (shape: Shape, lean: number, bearing: number, from: number): PackedGift | null => {
    for (let r = from; r < from + 3; r += P.step) {
      const g = at(shape, lean, bearing, r);
      if (free(g) && onFloor().every((other) => apart(g, other, P.gap))) return g;
    }
    return null;
  };
  /** The nearest the trunk a gift may stand, the same on every bearing since it turns with its bearing. */
  const nearest = (shape: Shape, lean: number): number => {
    for (let r = 0; r < 3; r += P.step) if (free(at(shape, lean, 0, r))) return r;
    return 3;
  };
  for (let i = 0; i < n; i += 1) {
    const slot: PackSlot = P.slots[i % P.slots.length]!;
    const round = Math.floor(i / P.slots.length);
    const shape = { width: rng.range(slot.width[0], slot.width[1]), depth: rng.range(slot.depth[0], slot.depth[1]), height: rng.range(slot.height[0], slot.height[1]) };
    const lean = rng.range(-P.lean, P.lean);
    const drift = rng.range(-1, 1);
    let seated: PackedGift | null = null;
    const carrier = slot.row === 'on' && round === 0 ? gifts[slot.on!] : undefined;
    if (carrier && !carrier.carries && !(carrier.foot! > 0)) {
      // On another's top: turned a little from it, off its middle, small enough to stand whole on it.
      const most = 0.62 * Math.min(carrier.width, carrier.depth);
      const small = { width: Math.min(shape.width, most), depth: Math.min(shape.depth, most * 0.85), height: carrier.height + shape.height };
      const off = 0.12 * drift * Math.min(carrier.width, carrier.depth);
      const g: PackedGift = { x: carrier.x + off * exact.cos(carrier.turn), z: carrier.z - off * exact.sin(carrier.turn), turn: carrier.turn + lean, ...small, foot: carrier.height };
      if (clearOfCrown(g, crown)) {
        carrier.carries = true;
        seated = g;
      }
    }
    if (!seated && slot.row === 'front' && round === 0 && slot.between!.every((k) => bearings[k] !== undefined)) {
      // Outside the seam of two that stand at the crown's edge: as near the trunk as they leave room.
      const seam = (bearings[slot.between![0]]! + bearings[slot.between![1]]!) / 2 + 0.05 * drift;
      seated = seatAt(shape, lean, seam, P.step);
    }
    if (!seated) {
      // At the crown's edge, to its side of the heap: the first bearing where it stands clear of its neighbours.
      const side = slot.side ?? (i % 2 === 0 ? 1 : -1);
      const r = nearest(shape, lean);
      for (let k = 0; k < (2 * Math.PI) / P.turnStep && !seated; k += 1) {
        const g = at(shape, lean, P.heap + side * k * P.turnStep, r);
        if (onFloor().every((other) => apart(g, other, P.gap))) seated = g;
      }
    }
    if (!seated) break;
    gifts.push(seated);
    bearings.push(exact.atan2(seated.x, seated.z));
  }
  return gifts;
}
