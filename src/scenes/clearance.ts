// What the tree asks of a room's floor plan (the lead's ruling on TREE_CLEARANCE): how far its widest base reaches,
// where its gifts can stand and how far they reach, and how far its limbs reach at each height. Every number is asked
// of the call that draws the part (baseProfile, baseEdge, packGifts, crownRings), over the whole catalogue, so the
// answer follows the trees and the bases when they change. A pure function of the config; it draws nothing.
import * as exact from '../core/exact';
import type { Config } from '../core/config';
import { growTree, type GrownTree } from '../world/tree/grow';
import { baseEdge, baseProfile, type Gift } from '../world/trim/standin';
import { packGifts } from './gifts';
import { crownRings, type Ring } from './whole';

/** The ruling's own numbers: what stands on the floor keeps this much more than the base and the gifts reach. */
export const FLOOR_MARGIN = 0.05;
/** A thing whose top is at this height or lower is a low thing: the limbs pass over it and do not hold it off. */
export const LOW_TOP = 0.3;

/** The crown of one tree of the catalogue, as rings about the trunk. The rings carry the needles' own reach. */
export interface CrownOf {
  species: string;
  heightFt: number;
  rings: readonly Ring[];
}

export interface TreeNeeds {
  /** The widest base's edge from the trunk, on the floor, and the top of the tallest base. */
  base: number;
  baseTop: number;
  /**
   * The gifts: the bearings any corner of any gift can take, in radians from the front (+z) toward +x, the farthest
   * any corner stands from the trunk, and the top of the tallest gift.
   */
  gifts: { from: number; to: number; reach: number; top: number };
  /** Every tree of the catalogue's crown. */
  crowns: readonly CrownOf[];
}

/** The four corners of a gift's footprint on the floor. */
function corners(g: Gift): [number, number][] {
  const c = exact.cos(g.turn);
  const s = exact.sin(g.turn);
  const out: [number, number][] = [];
  for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const) {
    const lx = (a * g.width) / 2;
    const lz = (b * g.depth) / 2;
    out.push([g.x + lx * c + lz * s, g.z - lx * s + lz * c]);
  }
  return out;
}

const kept = new WeakMap<object, TreeNeeds>();

/**
 * What the trees of the catalogue need of the floor: every species at every height, every base, every count of
 * gifts the app can ask for. The app packs its gifts from the config's one seed and the paper only colours them.
 */
export function treeNeeds(config: Config): TreeNeeds {
  const had = kept.get(config);
  if (had) return had;
  const cat = config.catalogue;
  const crowns: CrownOf[] = [];
  let base = 0;
  let baseTop = 0;
  let giftTop = 0;
  let from = Infinity;
  let to = -Infinity;
  let reach = 0;
  for (const s of cat.species) {
    for (const heightFt of cat.heightsFt) {
      const tree: GrownTree = growTree(s.id, heightFt, config.seed);
      crowns.push({ species: s.id, heightFt, rings: crownRings(tree) });
      for (const name of cat.bases) {
        const profile = baseProfile(name, tree);
        const edge = baseEdge(profile);
        baseTop = Math.max(baseTop, profile.height);
        base = Math.max(base, edge);
        for (let count = cat.gifts.min; count <= cat.gifts.max; count += 1) {
          for (const g of packGifts(tree, edge, count, config.seed).standing) {
            giftTop = Math.max(giftTop, g.height);
            for (const [x, z] of corners(g)) {
              const bearing = exact.atan2(x, z);
              from = Math.min(from, bearing);
              to = Math.max(to, bearing);
              reach = Math.max(reach, exact.hypot(x, z));
            }
          }
        }
      }
    }
  }
  const needs: TreeNeeds = { base, baseTop, gifts: { from: reach > 0 ? from : 0, to: reach > 0 ? to : 0, reach, top: giftTop }, crowns };
  kept.set(config, needs);
  return needs;
}

/**
 * How far one crown reaches from the trunk between two heights, at any turn: its widest ring there, needles and all.
 * 0 where the crown has nothing (under its lowest tips, over its leader).
 */
export function crownReach(rings: readonly Ring[], low: number, high: number): number {
  let far = 0;
  // The rings come in pairs, the foot and the head of one band of height, both of the band's radius.
  for (let i = 0; i + 1 < rings.length; i += 2) {
    const foot = rings[i]!;
    const head = rings[i + 1]!;
    if (head.y >= low && foot.y <= high) far = Math.max(far, foot.r);
  }
  return far;
}

/** The widest any tree of the catalogue reaches between two heights. */
export function limbReach(needs: TreeNeeds, low: number, high: number): number {
  let far = 0;
  for (const c of needs.crowns) far = Math.max(far, crownReach(c.rings, low, high));
  return far;
}

/**
 * How near a footprint on the floor (its corners in order, the trunk at 0, 0) comes to the trunk: at its nearest all
 * round, and at its nearest inside the bearings `from` to `to` (radians from +z toward +x; Infinity when no part of
 * it stands inside them). 0 when the trunk stands in it.
 */
export function nearestOf(footprint: readonly (readonly [number, number])[], from: number, to: number): { all: number; inside: number } {
  const n = footprint.length;
  let all = Infinity;
  let inside = Infinity;
  let turns = 0;
  const within = (x: number, z: number): boolean => {
    const b = exact.atan2(x, z);
    return b >= from - 1e-9 && b <= to + 1e-9;
  };
  const take = (x: number, z: number): void => {
    const d = exact.hypot(x, z);
    all = Math.min(all, d);
    if (within(x, z)) inside = Math.min(inside, d);
  };
  for (let i = 0; i < n; i += 1) {
    const [ax, az] = footprint[i]!;
    const [bx, bz] = footprint[(i + 1) % n]!;
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz;
    take(ax, az);
    if (len2 > 0) {
      // The point of this side nearest the trunk.
      const t = Math.min(1, Math.max(0, -(ax * dx + az * dz) / len2));
      take(ax + dx * t, az + dz * t);
      // Where the side crosses the two bounding bearings: the nearest point inside them may be there.
      for (const bearing of [from, to]) {
        const rx = exact.sin(bearing);
        const rz = exact.cos(bearing);
        const cross = dx * rz - dz * rx;
        if (Math.abs(cross) < 1e-12) continue;
        const u = (ax * rz - az * rx) / -cross;
        const along = (ax + dx * u) * rx + (az + dz * u) * rz;
        if (u >= 0 && u <= 1 && along >= 0) inside = Math.min(inside, along);
      }
    }
    // Does the trunk stand in the footprint: the sides all turn the same way about it.
    const side = ax * bz - az * bx;
    turns += side > 0 ? 1 : side < 0 ? -1 : 0;
  }
  if (n >= 3 && Math.abs(turns) === n) return { all: 0, inside: 0 };
  return { all, inside };
}
