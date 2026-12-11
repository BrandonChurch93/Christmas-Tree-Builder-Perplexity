// Where ornaments may hang (kit/08-BUILD-ORDER.md, Phase 2, item 6; kit/03-METHOD.md, The ornaments).
// An ornament hangs from a hang point and never touches another. Placing one puts it on the nearest hang point
// where it fits; "Fill tree" spreads the current choice over free hang points evenly, larger ones lower, none
// touching. Everything here is a function of the tree, the design and a seed, so the film can replay it.
import { familyOf, hangOrnament, removeOrnament, type Catalogue, type Design, type Ornament } from '../app/design';
import { hash01 } from '../core/random';
import { hangPoint, type GrownTree } from '../world/tree/grow';
import { ornamentSpace, type OrnamentSpace } from '../world/ornaments/standin';

/** What is hung, without where. */
export type Kind = Omit<Ornament, 'at'>;

/** Two ornaments keep at least this much air between them, in metres. A first number, open to tuning. */
export const ORNAMENT_GAP = 0.006;
/** One press of "Fill tree" hangs ornaments on this share of the tree's hang points. A first number, open to tuning. */
export const FILL_SHARE = 0.12;

/** The room an ornament of the design takes on the tree. */
export function spaceOf(tree: GrownTree, o: Pick<Ornament, 'at' | 'design' | 'size'>, cat: Catalogue): OrnamentSpace {
  return ornamentSpace(tree, { at: o.at, family: familyOf(o.design, cat), size: o.size });
}

/** True when two ornaments are closer than the gap: side by side within their widths, and level with each other. */
export function touching(a: OrnamentSpace, b: OrnamentSpace, gap = ORNAMENT_GAP): boolean {
  if (Math.hypot(a.x - b.x, a.z - b.z) >= a.radius + b.radius + gap) return false;
  return a.top + gap > b.bottom && b.top + gap > a.bottom;
}

/** True when the ornament can hang where it says: on the tree, on a free hang point, touching nothing. `skip` is a hang point to leave out (the ornament being moved). */
export function fitsAt(tree: GrownTree, cat: Catalogue, ornaments: readonly Ornament[], o: Ornament, skip = -1): boolean {
  if (!Number.isInteger(o.at) || o.at < 0 || o.at >= tree.hangCount) return false;
  const space = spaceOf(tree, o, cat);
  for (const other of ornaments) {
    if (other.at === skip) continue;
    if (other.at === o.at) return false;
    if (other.at < 0 || other.at >= tree.hangCount) continue;
    if (touching(space, spaceOf(tree, other, cat))) return false;
  }
  return true;
}

/** The hang point nearest in space to `at` where this kind of ornament fits, or -1 when it fits nowhere. */
export function nearestFit(tree: GrownTree, cat: Catalogue, ornaments: readonly Ornament[], at: number, kind: Kind, skip = -1): number {
  if (tree.hangCount === 0) return -1;
  const from = hangPoint(tree, Math.min(Math.max(0, Math.round(at)), tree.hangCount - 1));
  const order: { i: number; d: number }[] = [];
  for (let i = 0; i < tree.hangCount; i += 1) {
    const p = hangPoint(tree, i);
    order.push({ i, d: Math.hypot(p.x - from.x, p.y - from.y, p.z - from.z) });
  }
  order.sort((a, b) => a.d - b.d || a.i - b.i);
  for (const { i } of order) if (fitsAt(tree, cat, ornaments, { ...kind, at: i }, skip)) return i;
  return -1;
}

/**
 * The size a fill hangs at a hang point: one size larger than the chosen one on the lowest third of the tree's
 * hang points, one smaller on the highest third, the chosen size between. `sizes` runs from small to large.
 */
export function gradedSize(tree: GrownTree, at: number, size: string, sizes: readonly string[]): string {
  const i = sizes.indexOf(size);
  if (i < 0 || tree.hangCount < 3) return size;
  const share = at / (tree.hangCount - 1);
  if (share < 1 / 3) return sizes[Math.min(i + 1, sizes.length - 1)]!;
  if (share > 2 / 3) return sizes[Math.max(i - 1, 0)]!;
  return size;
}

/** How many ornaments one press of "Fill tree" hangs on this tree: never past the most a tree may carry. */
export function fillCount(tree: GrownTree, ornaments: readonly Ornament[], cat: Catalogue): number {
  return Math.max(0, Math.min(Math.round(tree.hangCount * FILL_SHARE), cat.ornamentMax - ornaments.length));
}

/**
 * Hangs up to `count` more ornaments, spread evenly over the tree: each goes to the free hang point farthest from
 * every ornament already there, so a second fill lands between the first. The kinds take turns, so each is spread
 * over the whole tree. Sizes are graded by height. None touches another. Returns the new ornaments only, fewer
 * than asked when the tree has no room left.
 */
export function fillTree(tree: GrownTree, cat: Catalogue, ornaments: readonly Ornament[], kinds: readonly Kind[], count: number, seed: number): Ornament[] {
  const n = tree.hangCount;
  const out: Ornament[] = [];
  if (n === 0 || kinds.length === 0 || count <= 0) return out;
  const spaces: OrnamentSpace[] = [];
  const blocked = new Uint8Array(n);
  const near = new Float64Array(n).fill(Infinity);
  const settle = (o: Ornament): void => {
    const p = hangPoint(tree, o.at);
    spaces.push(spaceOf(tree, o, cat));
    blocked[o.at] = 1;
    for (let i = 0; i < n; i += 1) {
      const q = hangPoint(tree, i);
      const d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
      if (d < near[i]!) near[i] = d;
    }
  };
  for (const o of ornaments) if (o.at >= 0 && o.at < n) settle(o);
  const most = Math.min(count, cat.ornamentMax - ornaments.length);
  const first = Math.floor(hash01(seed, ornaments.length, n) * n);
  while (out.length < most) {
    // The free hang point farthest from everything hung so far. On a bare tree, the seed picks where to begin.
    let best = -1;
    for (let k = 0; k < n; k += 1) {
      const i = (first + k) % n;
      if (blocked[i]) continue;
      if (best < 0 || near[i]! > near[best]!) best = i;
    }
    if (best < 0) break;
    const kind = kinds[out.length % kinds.length]!;
    const o: Ornament = { ...kind, at: best, size: gradedSize(tree, best, kind.size, cat.ornamentSizes) };
    const space = spaceOf(tree, o, cat);
    blocked[best] = 1;
    if (spaces.some((s) => touching(space, s))) continue;
    settle(o);
    out.push(o);
  }
  return out.sort((a, b) => a.at - b.at);
}

/** Every pair of ornaments that share a hang point or touch, as places in the list. Empty on a well hung tree. */
export function touchingPairs(tree: GrownTree, cat: Catalogue, ornaments: readonly Ornament[]): [number, number][] {
  const pairs: [number, number][] = [];
  const spaces = ornaments.map((o) => (o.at >= 0 && o.at < tree.hangCount ? spaceOf(tree, o, cat) : null));
  for (let i = 0; i < ornaments.length; i += 1) {
    for (let j = i + 1; j < ornaments.length; j += 1) {
      if (ornaments[i]!.at === ornaments[j]!.at || (spaces[i] && spaces[j] && touching(spaces[i]!, spaces[j]!))) pairs.push([i, j]);
    }
  }
  return pairs;
}

// ---------------------------------------------------------------------------------------------------------------------
// Edits to a design. Each returns a new design and the hang point it used, or the same design and -1 when it could not.

export interface Placed {
  design: Design;
  at: number;
}

/** Hangs one ornament on the hang point nearest to `at` where it fits. */
export function placeOrnament(design: Design, tree: GrownTree, cat: Catalogue, at: number, kind: Kind): Placed {
  if (design.ornaments.length >= cat.ornamentMax) return { design, at: -1 };
  const to = nearestFit(tree, cat, design.ornaments, at, kind);
  return to < 0 ? { design, at: -1 } : { design: hangOrnament(design, { ...kind, at: to }, cat), at: to };
}

/** Moves the ornament on `from` to the hang point nearest to `to` where it fits. Its own place counts as free. */
export function moveOrnament(design: Design, tree: GrownTree, cat: Catalogue, from: number, to: number): Placed {
  const o = design.ornaments.find((x) => x.at === from);
  if (!o) return { design, at: -1 };
  const { at: _was, ...kind } = o;
  const where = nearestFit(tree, cat, design.ornaments, to, kind, from);
  if (where < 0) return { design, at: -1 };
  if (where === from) return { design, at: from };
  return { design: hangOrnament(removeOrnament(design, from), { ...kind, at: where }, cat), at: where };
}

/** Hangs a copy of the ornament on `at` on the nearest hang point where it fits. */
export function copyOrnament(design: Design, tree: GrownTree, cat: Catalogue, at: number): Placed {
  const o = design.ornaments.find((x) => x.at === at);
  if (!o) return { design, at: -1 };
  const { at: _was, ...kind } = o;
  return placeOrnament(design, tree, cat, at, kind);
}

/** One press of "Fill tree": the current choice, spread over the tree. */
export function fillDesign(design: Design, tree: GrownTree, cat: Catalogue, kind: Kind, seed: number): Design {
  const more = fillTree(tree, cat, design.ornaments, [kind], fillCount(tree, design.ornaments, cat), seed);
  if (!more.length) return design;
  return { ...design, ornaments: [...design.ornaments, ...more].sort((a, b) => a.at - b.at) };
}
