// Where ornaments may hang (kit/08-BUILD-ORDER.md, Phase 2, item 6; kit/03-METHOD.md, The ornaments).
// An ornament hangs from a hang point, never touches another and keeps clear of the wire of the strand of lights,
// of the trunk, and of the base, the gifts and the garland of its own design (kit/02-SUBJECT.md, Fit rules and the
// world's one rule: nothing passes through anything). Placing one puts it on the nearest hang point where it fits;
// "Fill tree" spreads the current choice over free hang points evenly, larger ones lower, none touching. Everything
// here is a function of the tree, what stands round it, the design and a seed, so the film can replay it.
//
// Every function that decides a place takes, right after the tree, what stands round it (`Around`): the bundle of
// the design as shown (`aroundFor` in ./trees), or `strandOnly(strand)` for a caller that asks about the wire
// alone. It is never left out, so no caller can forget the wire, the base, the gifts or the garland.
import { familyOf, hangOrnament, removeOrnament, type Catalogue, type Design, type Ornament } from '../app/design';
import * as exact from '../core/exact';
import { hash01 } from '../core/random';
import { wireNear, WIRE_WIDTH, type Strand } from '../world/lights/strand';
import { HANG_BEFORE_FLOATS, hangPoint, reachAt, trunkNear, type GrownTree } from '../world/tree/grow';
import { dealOn } from '../world/ornaments/ornamentSettings';
import { ornamentSpace, type OrnamentSpace } from '../world/ornaments/standin';
import { buriedAt, seenRule } from './seenPlace';
import { keysTap, takeTap, type OutAsk } from './seenTap';
import type { laidAsked } from '../world/trim/beadRest';
import { garlandNearOf } from '../world/trim/build';
import { baseSwept, giftsSwept, type BaseProfile, type GarlandPiece, type Gift } from '../world/trim/standin';

/** What is hung, without where. */
export type Kind = Omit<Ornament, 'at'>;

/** Two ornaments keep at least this much air between them, in metres. A first number, open to tuning. */
export const ORNAMENT_GAP = 0.006;
/** One press of "Fill tree" hangs ornaments on this share of the tree's hang points. A first number, open to tuning. */
export const FILL_SHARE = 0.12;
/** The air an ornament keeps from the line the wire follows, in metres: the gap, and half the wire's own width. */
export const WIRE_CLEAR = ORNAMENT_GAP + WIRE_WIDTH / 2;

/** The room an ornament of the design takes on the tree. */
export function spaceOf(tree: GrownTree, o: Pick<Ornament, 'at' | 'design' | 'size'>, cat: Catalogue): OrnamentSpace {
  return ornamentSpace(tree, { at: o.at, family: familyOf(o.design, cat), size: o.size });
}

/** True when two ornaments are closer than the gap: side by side within their widths, and level with each other. */
export function touching(a: OrnamentSpace, b: OrnamentSpace, gap = ORNAMENT_GAP): boolean {
  if (exact.hypot(a.x - b.x, a.z - b.z) >= a.radius + b.radius + gap) return false;
  return a.top + gap > b.bottom && b.top + gap > a.bottom;
}

// What the wire leaves free, kept for each strand and tree: one list a family and size, a hang point 0 while it is
// not yet measured, 1 when the ornament is clear of the wire there and 2 when it is in the wire's way.
const wireKept = new WeakMap<Strand, WeakMap<GrownTree, Map<string, Uint8Array>>>();

/**
 * True when an ornament hung where it says would be in the way of the strand's wire: its room comes within
 * `WIRE_CLEAR` of the line the wire follows. A tree with no strand has no wire, and a place that is not on the
 * tree is not on the wire.
 */
export function onWire(tree: GrownTree, strand: Strand | null, cat: Catalogue, o: Pick<Ornament, 'at' | 'design' | 'size'>): boolean {
  if (!strand || strand.wirePoints < 2) return false;
  if (!Number.isInteger(o.at) || o.at < 0 || o.at >= tree.hangCount) return false;
  const family = familyOf(o.design, cat);
  let byTree = wireKept.get(strand);
  if (!byTree) wireKept.set(strand, (byTree = new WeakMap()));
  let byKind = byTree.get(tree);
  if (!byKind) byTree.set(tree, (byKind = new Map()));
  const key = `${family}|${o.size}`;
  let states = byKind.get(key);
  if (!states) byKind.set(key, (states = new Uint8Array(tree.hangCount)));
  if (states[o.at] === 0) states[o.at] = wireNear(strand, ornamentSpace(tree, { at: o.at, family, size: o.size }), WIRE_CLEAR) ? 2 : 1;
  return states[o.at] === 2;
}

/** The ornaments in the way of the strand's wire, as places in the list. Empty on a well hung tree. */
export function wireCrossings(tree: GrownTree, strand: Strand | null, cat: Catalogue, ornaments: readonly Ornament[]): number[] {
  const out: number[] = [];
  ornaments.forEach((o, i) => {
    if (onWire(tree, strand, cat, o)) out.push(i);
  });
  return out;
}

/**
 * Whether an ornament at its hang point would stand in the trunk: its room nearer than `ORNAMENT_GAP` to the
 * trunk's skin, as the tree's own `trunkNear` measures it. A place that is not on the tree is not in the trunk.
 */
export function onTrunk(tree: GrownTree, cat: Catalogue, o: Pick<Ornament, 'at' | 'design' | 'size'>): boolean {
  if (!Number.isInteger(o.at) || o.at < 0 || o.at >= tree.hangCount) return false;
  return trunkNear(tree, spaceOf(tree, o, cat), ORNAMENT_GAP);
}

/** The ornaments of a set that stand in the trunk, by their place in the list. Empty on a well hung tree. */
export function trunkCrossings(tree: GrownTree, cat: Catalogue, ornaments: readonly Ornament[]): number[] {
  const out: number[] = [];
  ornaments.forEach((o, i) => {
    if (onTrunk(tree, cat, o)) out.push(i);
  });
  return out;
}

/**
 * What stands round a design's tree and is not an ornament: the strand it carries, its base, its gifts and its
 * garland, each as the scene draws it. Null says the design carries none; no gifts is an empty list. Built once for
 * a design by `aroundFor` in ./trees, so the rule asks about the very things the scene shows.
 */
export interface Around {
  readonly strand: Strand | null;
  readonly base: BaseProfile | null;
  readonly gifts: readonly Gift[];
  /** The garland as it is laid, with the drape and the rows it was asked with: what its real piece is known by where it hangs otherwise than its stand-in. */
  readonly garland: { readonly run: ReturnType<typeof laidAsked>; readonly piece: GarlandPiece } | null;
}

/** Nothing round the tree but the strand, or nothing at all: for a caller that asks about the wire alone. */
export function strandOnly(strand: Strand | null): Around {
  return { strand, base: null, gifts: [], garland: null };
}

// What the base, the gifts and the garland leave free, kept for each bundle and tree as the wire's answers are:
// one list a family and size, a hang point 0 while not yet measured, 1 when clear and 2 when one of them is in the way.
const trimKept = new WeakMap<Around, WeakMap<GrownTree, Map<string, Uint8Array>>>();

/**
 * True when an ornament hung where it says would stand in the base, a gift or the garland: its room comes within
 * `ORNAMENT_GAP` of one of them, as each measures itself. The garland turns with the tree, so it is asked where it
 * lies (`garlandNear`). The base and the gifts stay in the room while the tree turns on its stand, so they are asked
 * for every turn at once (`baseSwept`, `giftsSwept`): a place is closed when its ornament would come near one of them
 * at any turn, not only as the tree stands in the first view. Where none of the three is there, and at a place that
 * is not on the tree, nothing is in the way.
 */
export function onTrim(tree: GrownTree, around: Around, cat: Catalogue, o: Pick<Ornament, 'at' | 'design' | 'size'>): boolean {
  const { base, gifts, garland } = around;
  if (!base && gifts.length === 0 && !garland) return false;
  if (!Number.isInteger(o.at) || o.at < 0 || o.at >= tree.hangCount) return false;
  const family = familyOf(o.design, cat);
  let byTree = trimKept.get(around);
  if (!byTree) trimKept.set(around, (byTree = new WeakMap()));
  let byKind = byTree.get(tree);
  if (!byKind) byTree.set(tree, (byKind = new Map()));
  const key = `${family}|${o.size}`;
  let states = byKind.get(key);
  if (!states) byKind.set(key, (states = new Uint8Array(tree.hangCount)));
  if (states[o.at] === 0) {
    const room = ornamentSpace(tree, { at: o.at, family, size: o.size });
    const near =
      (base !== null && baseSwept(base, room, ORNAMENT_GAP)) ||
      giftsSwept(gifts, room, ORNAMENT_GAP) ||
      (garland !== null && garlandNearOf(tree, garland.run, garland.piece, room, ORNAMENT_GAP));
    states[o.at] = near ? 2 : 1;
  }
  return states[o.at] === 2;
}

/** The ornaments of a set that stand in the base, a gift or the garland, by their place in the list. */
export function trimCrossings(tree: GrownTree, around: Around, cat: Catalogue, ornaments: readonly Ornament[]): number[] {
  const out: number[] = [];
  ornaments.forEach((o, i) => {
    if (onTrim(tree, around, cat, o)) out.push(i);
  });
  return out;
}

/**
 * Whether something that is not another ornament stands where this one would hang: the wire of the strand the
 * design carries, the trunk, or the design's base, gifts or garland. Every function below that decides a place asks this one question, so a new
 * thing to keep clear of is added here once.
 */
export function inTheWay(tree: GrownTree, around: Around, cat: Catalogue, o: Pick<Ornament, 'at' | 'design' | 'size'>): boolean {
  return onWire(tree, around.strand, cat, o) || onTrunk(tree, cat, o) || onTrim(tree, around, cat, o);
}

/**
 * True when the ornament can hang where it says: on the tree, on a free hang point, clear of the wire, touching nothing. `skip` is a hang point to leave out (the ornament being moved).
 * `rooms` (row 171) is a list the caller begins empty and hands to every ask against the same tree and ornaments: the
 * room of each hung ball is kept there by its number when first read, and read once instead of at every place.
 */
export function fitsAt(tree: GrownTree, around: Around, cat: Catalogue, ornaments: readonly Ornament[], o: Ornament, skip = -1, rooms?: OrnamentSpace[]): boolean {
  if (!Number.isInteger(o.at) || o.at < 0 || o.at >= tree.hangCount) return false;
  if (inTheWay(tree, around, cat, o)) return false;
  const space = spaceOf(tree, o, cat);
  for (let k = 0; k < ornaments.length; k += 1) {
    const other = ornaments[k]!;
    if (other.at === skip) continue;
    if (other.at === o.at) return false;
    if (other.at < 0 || other.at >= tree.hangCount) continue;
    if (touching(space, rooms ? (rooms[k] ??= spaceOf(tree, other, cat)) : spaceOf(tree, other, cat))) return false;
  }
  return true;
}

/** The ball a kind would hang, as the tap's question of the box names it (rows 170 and 173). */
const wouldOf = (kind: Kind, cat: Catalogue): Parameters<OutAsk>[1] => ({ family: familyOf(kind.design, cat), size: kind.size, design: kind.design, finish: kind.finish });

/** The hang point nearest in space to `at` where this kind of ornament fits, or -1 when it fits nowhere. With `out` (row 173) a place it calls outside is passed over. */
export function nearestFit(tree: GrownTree, around: Around, cat: Catalogue, ornaments: readonly Ornament[], at: number, kind: Kind, skip = -1, out?: OutAsk): number {
  if (tree.hangCount === 0) return -1;
  const from = hangPoint(tree, Math.min(Math.max(0, Math.round(at)), tree.hangCount - 1));
  const order: { i: number; d: number }[] = [];
  for (let i = 0; i < tree.hangCount; i += 1) {
    const p = hangPoint(tree, i);
    order.push({ i, d: exact.hypot(p.x - from.x, p.y - from.y, p.z - from.z) });
  }
  order.sort((a, b) => a.d - b.d || a.i - b.i);
  for (const { i } of order) if (fitsAt(tree, around, cat, ornaments, { ...kind, at: i }, skip) && !out?.(i, wouldOf(kind, cat))) return i;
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
 * over the whole tree. Sizes are graded by height. None touches another or lies in the way of what stands round the tree.
 *
 * The press first runs with every ornament at its graded size, and a hang point that refuses its ornament is closed for
 * that pass. Only when the pass ends short of the batch, the points it closed without hanging are opened again and the
 * press goes on with the size capped one step lower, then one more: a tight tree is finished in smaller sizes before
 * it is left short. A press that hangs its whole batch in the first pass is not changed by this.
 *
 * Returns the new ornaments only, fewer than asked when the tree has no room left even for the smallest size.
 */
export function fillTree(tree: GrownTree, around: Around, cat: Catalogue, ornaments: readonly Ornament[], kinds: readonly Kind[], count: number, seed: number): Ornament[] {
  const n = tree.hangCount;
  const out: Ornament[] = [];
  if (n === 0 || kinds.length === 0 || count <= 0) return out;
  // A fill of several kinds on a bare tree is a theme's (src/scenes/themes.ts is the one caller that asks it; a
  // visitor's press hangs one kind): where the tree knows the air before its places, it is dealt on the outer ones.
  if (ornaments.length === 0 && kinds.length > 1 && tree.hangBefore && dealOn()) return dealTree(tree, around, cat, kinds, count, seed);
  return fillRule(tree, around, cat, ornaments, kinds, count, seed);
}

/**
 * The fill rule itself, as fillTree tells it, with no deal before it. The deal hands it what its walk left short,
 * so a deal that gives no place at all ends here and is never dealt again (decision (465)).
 */
function fillRule(tree: GrownTree, around: Around, cat: Catalogue, ornaments: readonly Ornament[], kinds: readonly Kind[], count: number, seed: number): Ornament[] {
  const n = tree.hangCount;
  const out: Ornament[] = [];
  if (n === 0 || kinds.length === 0 || count <= 0) return out;
  const sizes = cat.ornamentSizes;
  const spaces: OrnamentSpace[] = [];
  /** Hang points that carry an ornament. */
  const taken = new Uint8Array(n);
  /** Hang points closed for the pass in hand: taken, or tried in this pass and refused. */
  const blocked = new Uint8Array(n);
  const near = new Float64Array(n).fill(Infinity);
  const settle = (o: Ornament): void => {
    const p = hangPoint(tree, o.at);
    spaces.push(spaceOf(tree, o, cat));
    taken[o.at] = 1;
    blocked[o.at] = 1;
    for (let i = 0; i < n; i += 1) {
      const q = hangPoint(tree, i);
      const d = exact.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
      if (d < near[i]!) near[i] = d;
    }
  };
  for (const o of ornaments) if (o.at >= 0 && o.at < n) settle(o);
  const most = Math.min(count, cat.ornamentMax - ornaments.length);
  const first = Math.floor(hash01(seed, ornaments.length, n) * n);
  // `cap` is the largest size a pass may hang, as a place in `sizes`. The first pass caps nothing.
  for (let cap = sizes.length - 1; cap >= 0 && out.length < most; cap -= 1) {
    if (cap < sizes.length - 1) blocked.set(taken);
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
      const graded = gradedSize(tree, best, kind.size, sizes);
      const o: Ornament = { ...kind, at: best, size: sizes.indexOf(graded) > cap ? sizes[cap]! : graded };
      const space = spaceOf(tree, o, cat);
      blocked[best] = 1;
      if (inTheWay(tree, around, cat, o) || spaces.some((s) => touching(space, s))) continue;
      settle(o);
      out.push(o);
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/**
 * The deal's numbers (decision (367), point 3). A first reading, open to tuning.
 * rungs: the most shoots that may stand before a ball on the level line straight out from the trunk, for each rung
 * of the deal's ladder (0 is free air; the fir counts them, GrownTree.hangBefore). A place past the last rung with
 * no wood before it stands on the open rung, taken only when the ladder's places are spent (DEAL_OPEN); a place
 * with wood before it stands on no rung and is not dealt.
 * weigh: how far from what hangs a place of each rung counts: a place of a lower rung is taken only where the free
 * air leaves a hole, so the tree is dressed evenly all round and not only where its free places stand thick.
 * The lower rung's weight is 0.7 (decision (509)): the classic fir opens at 800 lamps, 19 of the 72 places dealt
 * under 600 lamps stand in a lamp's or the wire's way there, and at 0.6 the first view read 33 whole in sight
 * (MEASURED Dec 15, the bars of tests/deal.test.ts read one number at a time: 0.65, 0.7 and 0.8 hold every bar
 * under 800 lamps and under 600; 0.55 and under do not, nor does a step of rungs, even, over or foot).
 * bands: the bands of the height in each of which the colours take turns round the tree.
 * even, over: the fir's places stand thickest on its lowest boughs, and a deal by distance alone hangs a fringe
 * along the tree's foot. The height between the lowest and the highest place is cut in `even` bands; a band takes
 * its share of the count as the side of a cone has it (as wide as the tree is there) and `over` more, and no more.
 * foot: the lowest band takes this share of its cone's share (decision (407), point 4): the lowest boughs' tips all
 * stand at one height, and at the cone's whole share their balls stood in a row along the tree's foot (MEASURED Dec
 * 14 on the first view of the 7.5 ft fir: 7 of 16 whole in sight there at 1, 5 of 11 at 0.6; at 0.5 the first view
 * falls under its 34 whole in sight, at 0.7 a third of the height falls under 30 red in 100).
 */
export const DEAL = { rungs: [0, 2], weigh: [1, 0.7], bands: 3, even: 8, over: 1, foot: 0.6 } as const;
/** The open rung, under the ladder's last: any count of shoots before the ball (the fir counts to 255), no wood. */
export const DEAL_OPEN = 255;
/**
 * The steps the deal takes its places in, each begun only where the one before could give no more: the ladder's
 * places within the bands' shares, the ladder's places past the shares, then the open rung the same two ways. So
 * the deal is one rule on any fir: a fir with fewer free places hangs its count all the same, every ball dealt.
 */
export const DEAL_STEPS: readonly { open: boolean; shares: boolean }[] = [
  { open: false, shares: true },
  { open: false, shares: false },
  { open: true, shares: true },
  { open: true, shares: false },
];

/**
 * The kinds in the order they are dealt in: the colours take turns, like colours as far apart in the round as can
 * be. The colour with the most kinds is set first, its kinds at even steps; each next colour takes even steps of
 * what is left. Returns places in `kinds`.
 */
export function dealOrder(kinds: readonly Kind[]): number[] {
  const groups = new Map<string, number[]>();
  kinds.forEach((kind, k) => groups.set(kind.colour, [...(groups.get(kind.colour) ?? []), k]));
  const order = new Array<number>(kinds.length).fill(-1);
  let free = kinds.map((_, slot) => slot);
  for (const group of [...groups.values()].sort((a, b) => b.length - a.length || a[0]! - b[0]!)) {
    const take = group.map((_, j) => free[Math.floor((j * free.length) / group.length)]!);
    group.forEach((k, j) => (order[take[j]!] = k));
    free = free.filter((slot) => !take.includes(slot));
  }
  return order;
}

/**
 * A theme's ornaments dealt on a bare tree that knows the air before its places (decision (367), point 3): the
 * outer places first, evenly all round the tree, each colour evenly by height. The same tree, kinds, count and
 * seed give the same deal every time, and no lens is asked: the turned tree stands the same.
 *
 * THE PLACES. A place is dealt where every kind of the theme hangs with no more shoots before it than a rung of
 * the ladder allows (DEAL.rungs) and in nothing's way, each kind at its graded size or, where that size has shoots
 * before it and a smaller one has not, as many steps smaller; never smaller than one step under the kind's own
 * size, the smallest the grading itself hangs. The lowest rung is taken first for a place, then the fewest steps
 * down. The places are then taken as "Fill tree" takes them, each the one farthest from all that hangs, a lower
 * rung's place counting nearer by its weight; none touches another whichever kinds the two carry. Where the
 * ladder's places within the bands' shares end before the count, the deal goes on by DEAL_STEPS: no number of it
 * is fitted to one fir, and no ball hangs with wood before it while a place without is left.
 *
 * THE KINDS. Every dealt place takes any kind, so the kinds are dealt after the places: the height between the
 * lowest and the highest dealt place is cut in bands (DEAL.bands), and in each band the kinds take turns round the
 * tree in the order of dealOrder, one count running on from band to band. So in any band, seen from any side,
 * each colour has its share of the ornaments in sight, within one.
 *
 * Only where every step's places end before the count (a fir with wood before nearly all its places) is the rest
 * hung by the fill rule, between what is dealt.
 *
 * `told`, where given, is filled with how many places each step gave and how many the fill rule hung after them.
 */
export function dealTree(tree: GrownTree, around: Around, cat: Catalogue, kinds: readonly Kind[], count: number, seed: number, told?: { steps: number[]; filled: number }): Ornament[] {
  const n = tree.hangCount;
  const before = tree.hangBefore;
  const most = Math.min(count, cat.ornamentMax);
  if (n === 0 || kinds.length === 0 || most <= 0 || !before) return [];
  const sizes = cat.ornamentSizes;
  /** The shoots before a ball of a size at a place; wood before it counts as past every rung. */
  const shoots = (at: number, size: string): number => {
    const k = sizes.indexOf(size);
    if (k < 0 || (k + 1) * 2 > HANG_BEFORE_FLOATS) return Infinity;
    return before[at * HANG_BEFORE_FLOATS + k * 2 + 1] ? Infinity : before[at * HANG_BEFORE_FLOATS + k * 2]!;
  };
  /** The size of a kind at a place, `down` steps under its graded size and never under one step below its own. */
  const sizeAt = (at: number, kind: Kind, down: number): string => {
    const own = sizes.indexOf(kind.size);
    if (own < 0) return kind.size;
    return sizes[Math.max(sizes.indexOf(gradedSize(tree, at, kind.size, sizes)) - down, Math.max(0, own - 1), 0)]!;
  };
  // Each place's rung and its steps down, or no rung at all. The open rung stands after the ladder's last.
  const rungs = [...DEAL.rungs, DEAL_OPEN];
  const rung = new Int8Array(n).fill(-1);
  const down = new Uint8Array(n);
  const room: (OrnamentSpace | null)[] = new Array<OrnamentSpace | null>(n).fill(null);
  for (let at = 0; at < n; at += 1) {
    for (let r = 0; r < rungs.length && rung[at]! < 0; r += 1) {
      for (let d = 0; d < sizes.length && rung[at]! < 0; d += 1) {
        // A step down that changes no kind's size is the step before it: not asked twice.
        if (d > 0 && kinds.every((kind) => sizeAt(at, kind, d) === sizeAt(at, kind, d - 1))) break;
        if (!kinds.every((kind) => shoots(at, sizeAt(at, kind, d)) <= rungs[r]! && !inTheWay(tree, around, cat, { at, design: kind.design, size: sizeAt(at, kind, d) }))) continue;
        rung[at] = r;
        down[at] = d;
      }
    }
    if (rung[at]! < 0) continue;
    // The room the place takes whichever kind it carries: as wide as the widest, as deep as the deepest.
    const all = kinds.map((kind) => spaceOf(tree, { at, design: kind.design, size: sizeAt(at, kind, down[at]!) }, cat));
    room[at] = { ...all[0]!, bottom: Math.min(...all.map((s) => s.bottom)), radius: Math.max(...all.map((s) => s.radius)) };
  }
  // The places, as the fill takes them: the farthest from all that hangs, a lower rung counting nearer.
  const near = new Float64Array(n).fill(Infinity);
  const blocked = new Uint8Array(n);
  const dealt: number[] = [];
  // Each band of the height and the most it takes: its share of a cone's side from the lowest place to the tip.
  let foot = Infinity;
  let head = -Infinity;
  for (let at = 0; at < n; at += 1) {
    const y = hangPoint(tree, at).y;
    foot = Math.min(foot, y);
    head = Math.max(head, y);
  }
  const evenOf = (at: number): number => (head > foot ? Math.min(DEAL.even - 1, Math.floor(((hangPoint(tree, at).y - foot) / (head - foot)) * DEAL.even)) : 0);
  const wide = Array.from({ length: DEAL.even }, (_, b) => Math.max(0, Math.max(tree.height, head) - (foot + ((b + 0.5) / DEAL.even) * (head - foot))));
  const all = wide.reduce((sum, w) => sum + w, 0);
  const cap = wide.map((w, b) => Math.round(((most * w) / (all || 1)) * (b === 0 ? DEAL.foot : 1)) + DEAL.over);
  const held = new Array<number>(DEAL.even).fill(0);
  const first = Math.floor(hash01(seed, 0, n) * n);
  let step = 0;
  const given = DEAL_STEPS.map(() => 0);
  while (dealt.length < most && step < DEAL_STEPS.length) {
    const { open, shares } = DEAL_STEPS[step]!;
    let best = -1;
    let bestBy = -1;
    for (let k = 0; k < n; k += 1) {
      const i = (first + k) % n;
      if (blocked[i] || rung[i]! < 0 || (!open && rung[i]! >= DEAL.rungs.length) || (shares && held[evenOf(i)]! >= cap[evenOf(i)]!)) continue;
      // On a bare tree every place is as far as any: the seed picks where to begin, on the highest rung there is.
      // The open rung weighs as the ladder's last.
      const by = (near[i] === Infinity ? 1e9 : near[i]!) * DEAL.weigh[Math.min(rung[i]!, DEAL.weigh.length - 1)]!;
      if (by > bestBy) {
        best = i;
        bestBy = by;
      }
    }
    if (best < 0) {
      step += 1;
      continue;
    }
    blocked[best] = 1;
    if (dealt.some((at) => touching(room[best]!, room[at]!))) continue;
    dealt.push(best);
    given[step]! += 1;
    held[evenOf(best)]! += 1;
    const p = hangPoint(tree, best);
    for (let i = 0; i < n; i += 1) {
      const q = hangPoint(tree, i);
      const d = exact.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
      if (d < near[i]!) near[i] = d;
    }
  }
  // The kinds: band by band from the foot up, round the tree in each, one count running on.
  const heights = dealt.map((at) => hangPoint(tree, at).y);
  const low = Math.min(...heights);
  const high = Math.max(...heights);
  const bandOf = (y: number): number => (high > low ? Math.min(DEAL.bands - 1, Math.floor(((y - low) / (high - low)) * DEAL.bands)) : 0);
  const roundOf = (at: number): number => {
    const p = hangPoint(tree, at);
    const round = exact.hypot(p.x, p.z) > 1e-9 ? exact.atan2(p.x, p.z) : 0;
    return round < 0 ? round + 2 * Math.PI : round;
  };
  const walk = dealt
    .map((at) => ({ at, band: bandOf(hangPoint(tree, at).y), round: roundOf(at) }))
    .sort((a, b) => a.band - b.band || a.round - b.round || a.at - b.at);
  const order = dealOrder(kinds);
  const out: Ornament[] = walk.map(({ at }, j) => {
    const kind = kinds[order[j % order.length]!]!;
    return { ...kind, at, size: sizeAt(at, kind, down[at]!) };
  });
  // Where every step's places end short of the count, the fill rule hangs the rest between them, its own way.
  if (told) {
    told.steps = given;
    told.filled = 0;
  }
  if (out.length < most) {
    const rest = fillRule(tree, around, cat, out, kinds, most - out.length, seed);
    if (told) told.filled = rest.length;
    out.push(...rest);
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

/**
 * How far apart two balls must stand in the window to read as two, as a share of the larger of their two radii
 * there, middle to middle. At 1 two equal balls show about six tenths of the one behind (the lead's floor).
 */
export const OWN_BALL = 1;

/**
 * The visitor's place for a ball (./seenPlace.ts): the nearest place in space where it fits and that is open for its
 * size, within the rule's distance of the picked place; else the nearest where it fits, which is nearestFit's
 * answer. With `keep` the picked place is taken wherever the ball fits there, buried or not (an edited ball stays
 * where it hangs); without it the picked place earns no privilege (the lead's decision (1439), point 4). Without a
 * rule in the catalogue, on a tree that keeps no hangBefore or for a size the tree has no word of, it is
 * nearestFit's answer whole. -1 when the ball fits nowhere.
 *
 * THE LANDING READS THE LENS (the lead's decision (1490)), AND ROW 175 BOUNDS IT IN THE WINDOW (the lead's (1770),
 * 4): where the catalogue holds `lensClear` and the landing follows a tap of the pointer (./seenTap.ts), a ball
 * hangs only where, within the rule's distance of the picked place, it fits, reads as a ball of its own, its drawn
 * middle lies within its drawn radius and the band (config screens.minTouchPx) of the tap, and its whole disc lies
 * in the free part of the window. Inside that bound nearness goes before sight: the nearest place with `lensClear`
 * of the 17 lens lines clear (./seenLens.ts, read where the ball is drawn); else the nearest with `lensLeast` of
 * them; else -1, and the page says its line: a tap hangs nothing rather than a ball far from it or on the far side
 * (the lead's decision (1495), point 5). A landing that follows no tap and asks the box (`out`: the keys) answers
 * from the same rule, pointed at the ball as it would be drawn on the picked place, wherever a scene that stands
 * shows the tree (./seenTap.ts, keysTap). For every other landing the rule of the shoots above answers.
 */
export function nearestSeenFit(tree: GrownTree, around: Around, cat: Catalogue, ornaments: readonly Ornament[], at: number, kind: Kind, skip = -1, keep = true, out?: OutAsk): number {
  const rule = seenRule(cat);
  const size = cat.ornamentSizes.indexOf(kind.size);
  if (!rule || !tree.hangBefore || tree.hangCount === 0 || size < 0 || (size + 1) * 2 > HANG_BEFORE_FLOATS) return nearestFit(tree, around, cat, ornaments, at, kind, skip, out);
  const picked = Math.min(Math.max(0, Math.round(at)), tree.hangCount - 1);
  // Row 171: the rooms of the hung balls, read once for this ask.
  const rooms: OrnamentSpace[] = [];
  if (keep && fitsAt(tree, around, cat, ornaments, { ...kind, at: picked }, skip, rooms)) return picked;
  // The tap of the pick this landing follows, if it follows one: taken here, so it is used once. Row 175: a hang
  // that follows none and asks the box (the keys) takes the tap of the marker's own ball from the scene that shows
  // the tree, so Enter, the click and the ring answer from the one rule below.
  const would = wouldOf(kind, cat);
  const tap = rule.lensClear !== undefined ? (takeTap(tree, picked) ?? (out ? keysTap(tree, picked, would) : null)) : null;
  const from = hangPoint(tree, picked);
  if (tap) {
    const lensRule = rule.lensClear!;
    // Row 175, THE ONE RULE (the lead's (1770), 4). A ball hangs only where, within the rule's distance of the
    // picked place, its drawn middle lies within its drawn radius and the band of the pointed place and its whole
    // disc lies in the free part of the window. Inside that bound nearness goes before sight: the nearest place
    // with `lensClear` of the 17 lens lines clear; else the nearest with `lensLeast` of them; else nothing hangs.
    // The way is measured to the middle of the ball as it would be DRAWN there (decision (1506); row 169).
    const family = would.family;
    // The places that may lie in the bound, each with the least its way can be: nothing is measured yet.
    const near: { i: number; by: number; d: number; known: boolean }[] = [];
    for (let i = 0; i < tree.hangCount; i += 1) {
      const p = hangPoint(tree, i);
      const d = exact.hypot(p.x - from.x, p.y - from.y, p.z - from.z);
      if (d > rule.withinM) continue;
      const least = tap.reach(i, would);
      if (least && least.by <= least.r + tap.band) near.push({ i, by: least.by, d, known: false });
    }
    // The hung balls as the window shows them at this tap. A place is free at a tap only where the ball to be hung
    // and every ball that hangs each read as a ball of its own, whichever is in front (decision (1513), point 4).
    const hung: { x: number; y: number; r: number }[] = [];
    for (const o of ornaments) {
      const b = o.at === skip ? null : tap.ball(o.at, familyOf(o.design, cat), o.size);
      if (b) hung.push(b);
    }
    const covered = (i: number): boolean => {
      const c = tap.ball(i, family, kind.size);
      return c !== null && hung.some((h) => exact.hypot(c.x - h.x, c.y - h.y) < OWN_BALL * Math.max(c.r, h.r));
    };
    // The nearest first. A place is measured (where its ball is drawn: a walk over the tree's stems) only when it
    // comes first by the least its way can be, so the few nearest are measured and no other.
    let second = -1;
    while (near.length > 0) {
      let k = 0;
      for (let j = 1; j < near.length; j += 1) {
        const a = near[j]!, b = near[k]!;
        if ((a.by - b.by || (a.known ? 1 : 0) - (b.known ? 1 : 0) || a.d - b.d || a.i - b.i) < 0) k = j;
      }
      const c = near[k]!;
      if (c.known) {
        near[k] = near[near.length - 1]!;
        near.pop();
        const clear = tap.lines(c.i, would);
        if (clear >= lensRule) return c.i;
        if (second < 0 && clear >= rule.lensLeast) second = c.i;
        continue;
      }
      // The ball fits, reads as a ball of its own, and is drawn within the bound and whole in the free part (row
      // 170 asked its middle alone); else the place is no place for it.
      const b = fitsAt(tree, around, cat, ornaments, { ...kind, at: c.i }, skip, rooms) && !covered(c.i) ? tap.drawn(c.i, would) : null;
      const by = b ? exact.hypot(b.x - tap.x, b.y - tap.y) : 0;
      if (!b || by > b.r + tap.band || tap.out?.(c.i, would)) {
        near[k] = near[near.length - 1]!;
        near.pop();
        continue;
      }
      c.by = by;
      c.known = true;
    }
    // No place in the bound takes the ball: nothing is hung, and the page says so.
    return second;
  }
  const order: { i: number; d: number }[] = [];
  for (let i = 0; i < tree.hangCount; i += 1) {
    const p = hangPoint(tree, i);
    order.push({ i, d: exact.hypot(p.x - from.x, p.y - from.y, p.z - from.z) });
  }
  order.sort((a, b) => a.d - b.d || a.i - b.i);
  let first = -1;
  for (const { i, d } of order) {
    if (first >= 0 && d > rule.withinM) break;
    if (!fitsAt(tree, around, cat, ornaments, { ...kind, at: i }, skip, rooms)) continue;
    // Row 173: a hang that follows no tap (the keys) passes over a place outside the part of the window left free.
    if (out?.(i, wouldOf(kind, cat))) continue;
    if (first < 0) first = i;
    if (d <= rule.withinM && !buriedAt(tree, i, size, rule)) return i;
  }
  return first;
}

/**
 * Hangs one ornament on the picked hang point `at` where it fits there, else on the visitor's place for it near `at`
 * (nearestSeenFit). With `seen` the picked place earns no privilege: a ball picked onto a buried place goes to an
 * open one within the rule's distance. A hang says it; an edit, which hangs a ball again on its own place, does not.
 * `out` (row 173) is the question of the box for a hang that follows no tap (the keys): a place it calls outside the
 * part of the window left free is passed over, and where no other takes the ball nothing is hung. A hang that
 * follows a tap asks its tap and does not read it. Left out: none is outside, as before. Row 175: with `out` the
 * hang is the keys', and where a scene shows the tree it answers from the one rule of the window (nearestSeenFit).
 */
export function placeOrnament(design: Design, tree: GrownTree, around: Around, cat: Catalogue, at: number, kind: Kind, seen = false, out?: OutAsk): Placed {
  if (design.ornaments.length >= cat.ornamentMax) return { design, at: -1 };
  const to = nearestSeenFit(tree, around, cat, design.ornaments, at, kind, -1, !seen, out);
  return to < 0 ? { design, at: -1 } : { design: hangOrnament(design, { ...kind, at: to }, cat), at: to };
}

/**
 * Moves the ornament on `from` to the visitor's place for it near the picked hang point `to` (nearestSeenFit; the
 * picked place earns no privilege). Its own place counts as free, and a ball set down on its own place stays there.
 */
export function moveOrnament(design: Design, tree: GrownTree, around: Around, cat: Catalogue, from: number, to: number): Placed {
  const o = design.ornaments.find((x) => x.at === from);
  if (!o) return { design, at: -1 };
  const { at: _was, ...kind } = o;
  const where = nearestSeenFit(tree, around, cat, design.ornaments, to, kind, from, to === from);
  if (where < 0) return { design, at: -1 };
  if (where === from) return { design, at: from };
  return { design: hangOrnament(removeOrnament(design, from), { ...kind, at: where }, cat), at: where };
}

/** Hangs a copy of the ornament on `at` on the nearest hang point where it fits. */
export function copyOrnament(design: Design, tree: GrownTree, around: Around, cat: Catalogue, at: number): Placed {
  const o = design.ornaments.find((x) => x.at === at);
  if (!o) return { design, at: -1 };
  const { at: _was, ...kind } = o;
  return placeOrnament(design, tree, around, cat, at, kind);
}

// ---------------------------------------------------------------------------------------------------------------------
// A whole set of ornaments passed through the rule: a design that came from a link or a saved copy, and a design
// that moves to another tree or gets another amount of lights. Nothing is ever hung touching or in the way of the
// wire, and nothing is left off without it being counted.

/** One ornament and the hang point it would like. */
export interface Wish {
  kind: Kind;
  at: number;
}

/** What became of a set of ornaments that was passed through the rule. */
export interface Hung {
  /** The ornaments as hung, in order of hang point. None touches another. */
  ornaments: Ornament[];
  /** How many hang on another hang point than they asked for. */
  moved: number;
  /** How many hang a size smaller than they came, because nothing larger had room. */
  shrunk: number;
  /** How many found no room at any size and were left off. The caller has to say so. */
  left: number;
}

/**
 * Hangs every wish on the tree, none touching, none in the way of what stands round it. Each ornament takes the hang point it asks for when it fits there,
 * else the nearest one where it fits, else the nearest one where it fits a size smaller. Larger ornaments choose
 * first, since they are the hardest to find room for. If some still find no room, the whole set is hung again with
 * its largest size taken one step down, and so on down to the smallest. What finds no room even then is counted in
 * `left` and is not hung: nothing is ever hung touching. A first rule, open to tuning.
 */
export function hangAll(tree: GrownTree, around: Around, cat: Catalogue, wishes: readonly Wish[]): Hung {
  const sizes = cat.ornamentSizes;
  const n = tree.hangCount;
  const sizeOf = wishes.map((w) => sizes.indexOf(w.kind.size));
  const wanted = wishes.map((w) => Math.min(Math.max(0, Math.round(Number.isFinite(w.at) ? w.at : 0)), Math.max(0, n - 1)));
  let last: Hung = { ornaments: [], moved: 0, shrunk: 0, left: wishes.length };
  if (n === 0) return last;
  for (let cap = sizes.length - 1; cap >= 0; cap -= 1) {
    const taken = new Uint8Array(n);
    const spaces: OrnamentSpace[] = [];
    const hung: Hung = { ornaments: [], moved: 0, shrunk: 0, left: 0 };
    const order = wishes.map((_, i) => i).sort((a, b) => Math.min(sizeOf[b]!, cap) - Math.min(sizeOf[a]!, cap) || wanted[a]! - wanted[b]! || a - b);
    for (const w of order) {
      const wish = wishes[w]!;
      const own = sizeOf[w]!;
      // The sizes to try, largest first. A size the catalogue does not list is tried as it is.
      const tries = own < 0 ? [wish.kind.size] : sizes.slice(0, Math.min(own, cap) + 1).reverse();
      const from = hangPoint(tree, wanted[w]!);
      let near: number[] | null = null;
      let placed = false;
      for (const size of tries) {
        const kind: Kind = { ...wish.kind, size };
        const fits = (i: number): OrnamentSpace | null => {
          if (taken[i] || inTheWay(tree, around, cat, { ...kind, at: i })) return null;
          const space = spaceOf(tree, { ...kind, at: i }, cat);
          return spaces.some((s) => touching(space, s)) ? null : space;
        };
        let at = wanted[w]!;
        let space = fits(at);
        if (!space) {
          if (!near) {
            const far = new Float64Array(n);
            for (let i = 0; i < n; i += 1) {
              const p = hangPoint(tree, i);
              far[i] = exact.hypot(p.x - from.x, p.y - from.y, p.z - from.z);
            }
            near = Array.from({ length: n }, (_, i) => i).sort((a, b) => far[a]! - far[b]! || a - b);
          }
          for (const i of near) {
            space = fits(i);
            if (space) {
              at = i;
              break;
            }
          }
        }
        if (!space) continue;
        taken[at] = 1;
        spaces.push(space);
        hung.ornaments.push({ ...kind, at });
        if (at !== wish.at) hung.moved += 1;
        if (size !== wish.kind.size) hung.shrunk += 1;
        placed = true;
        break;
      }
      if (!placed) hung.left += 1;
    }
    hung.ornaments.sort((a, b) => a.at - b.at);
    last = hung;
    if (hung.left === 0) break;
  }
  return last;
}

/** A design and what became of its ornaments. */
export interface Settled extends Omit<Hung, 'ornaments'> {
  design: Design;
}

/**
 * Passes a design's ornaments through the rule on its own tree and what stands round it, so a design that came from a link, a
 * saved copy or a hand, or one whose lights, base, gifts or garland have just changed, can never show two ornaments touching or
 * one in the way of the wire, the trunk, the base, the gifts or the garland. A design that is already well hung comes back as it is.
 */
export function settleDesign(design: Design, tree: GrownTree, around: Around, cat: Catalogue): Settled {
  const all = design.ornaments.slice(0, cat.ornamentMax);
  const hung = hangAll(tree, around, cat, all.map(({ at, ...kind }) => ({ kind, at })));
  const { ornaments, ...counts } = hung;
  const same = all.length === design.ornaments.length && counts.moved === 0 && counts.shrunk === 0 && counts.left === 0;
  return { design: same ? design : { ...design, ornaments }, ...counts };
}

/** Where a hang point sits on its tree, in words any tree understands. */
export interface Bearing {
  /** How high: 0 at the tree's lowest hang point, 1 at its highest. */
  up: number;
  /** Which way round the trunk, in radians. */
  turn: number;
  /** How far out: its distance from the trunk as a share of the tree's outline at that height. */
  out: number;
}

/** For a bearing the tree is never taken as narrower than this, in metres: a hand's width, as the grower's own outline has it. */
const BEARING_MIN_REACH = 0.05;

/**
 * The tree's outline at a height, as a bearing measures it: the skirt hangs straight down below the lowest whorl
 * and the tip keeps a hand's width, so every hang point, the lowest and the highest too, has a width to be a share of.
 */
function outlineAt(tree: GrownTree, y: number): number {
  return Math.max(BEARING_MIN_REACH, reachAt(tree, Math.min(Math.max(y, tree.lowest), tree.height)));
}

function hangSpan(tree: GrownTree): { low: number; high: number } {
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < tree.hangCount; i += 1) {
    const y = hangPoint(tree, i).y;
    if (y < low) low = y;
    if (y > high) high = y;
  }
  return { low, high };
}

/** Where hang point `at` sits on its tree. */
export function bearingOf(tree: GrownTree, at: number): Bearing {
  const p = hangPoint(tree, Math.min(Math.max(0, at), tree.hangCount - 1));
  const { low, high } = hangSpan(tree);
  return {
    up: high > low ? (p.y - low) / (high - low) : 0,
    turn: exact.atan2(p.z, p.x),
    out: exact.hypot(p.x, p.z) / outlineAt(tree, p.y),
  };
}

/** The hang point of a tree nearest to a bearing. */
export function hangNear(tree: GrownTree, b: Bearing): number {
  const { low, high } = hangSpan(tree);
  const y = low + Math.min(1, Math.max(0, b.up)) * (high - low);
  const r = b.out * outlineAt(tree, y);
  const x = r * exact.cos(b.turn);
  const z = r * exact.sin(b.turn);
  let best = -1;
  let bestDistance = Infinity;
  for (let i = 0; i < tree.hangCount; i += 1) {
    const p = hangPoint(tree, i);
    const d = exact.hypot(p.x - x, p.y - y, p.z - z);
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  }
  return best;
}

/**
 * A design moved to another tree: another species, another height, or both. Each ornament goes to the place on
 * the new tree that matches where it hung on the old one (how high, which way round, how far out), never by its
 * hang point's number, which is another place on another tree. Then the set is hung by the rule, clear of the
 * wire, the base, the gifts and the garland of `around`: the bundle the design carries on the new tree.
 */
export function changeTree(design: Design, from: GrownTree, to: GrownTree, around: Around, cat: Catalogue): Settled {
  const moved: Design = { ...design, species: to.species, heightFt: to.heightFt };
  if (from === to || (from.species === to.species && from.heightFt === to.heightFt)) return { design, moved: 0, shrunk: 0, left: 0 };
  const wishes: Wish[] = [];
  for (const { at, ...kind } of design.ornaments.slice(0, cat.ornamentMax)) {
    if (at < 0 || at >= from.hangCount) continue;
    wishes.push({ kind, at: hangNear(to, bearingOf(from, at)) });
  }
  const { ornaments, ...counts } = hangAll(to, around, cat, wishes);
  return { design: { ...moved, ornaments }, ...counts, left: counts.left + (design.ornaments.length - wishes.length) };
}

/** One press of "Fill tree": the current choice, spread over the tree. */
export function fillDesign(design: Design, tree: GrownTree, around: Around, cat: Catalogue, kind: Kind, seed: number): Design {
  const more = fillTree(tree, around, cat, design.ornaments, [kind], fillCount(tree, design.ornaments, cat), seed);
  if (!more.length) return design;
  return { ...design, ornaments: [...design.ornaments, ...more].sort((a, b) => a.at - b.at) };
}
