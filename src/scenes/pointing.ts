// Pointing at the tree (kit/02-SUBJECT.md, Placing ornaments): where a hang point is in the window, and which hang
// point is under a point of the window. Both come from the scene's own numbers (the hang points of the tree that
// stands, its turn, the camera of the view and the window's size), never from the picture, so they give the same
// answer on every machine and can be asked without a page.
//
// The rules:
// - A hang point is the number `at` the placing rule uses: a place in the tree's own list for its species and height.
// - The near side: a hang point counts as seen when the line from the trunk out to it leans toward the lens. One on
//   the far side of the tree is never placed and never picked; turn the tree and it comes round.
// - A taken hang point is pointed at where its ornament hangs (the middle of the ornament, below the point), and is
//   as wide as the ornament is drawn. A free one is pointed at where the point is.
// - Row 167: a free one asked with the ball that would hang is pointed at where that ball would hang, as wide as it.
// - The pick: an ornament whose drawn disc holds the pointer wins, the one nearest the lens when discs overlap.
//   Otherwise the hang point nearest the pointer in the window wins, taken or free, if it is within the reach
//   (half the least touch size of the config, or the ornament's own radius when that is more). Nothing in reach is
//   no hang point: the pointer is not on the tree.
// - The seen place (./seenPlace.ts): where the pick is handed the rule and its answer would be a free hang point
//   that is buried for the size to be hung, the nearest free one in reach that is open is taken in its stead. With
//   none in reach the answer stands: the pick never refuses a tap and never goes further than the reach. A hung
//   ornament is picked as before, buried or not.
//
// Row 72 (kit/REQUESTS.md), for hanging and moving an ornament by the keyboard alone: beside the place in the window,
// each hang point has a seat on the tree that no view changes: how high it is, and which way round the trunk it
// looks. Both are the tree's own numbers, so they need no window and no camera.
import * as exact from '../core/exact';
import { wrapTurn } from '../app/view';
import { placeInFilmFrame } from '../film/cameras';
import { hangPoint, type GrownTree } from '../world/tree/grow';
import { ORNAMENT_WIDTH, ornamentCentre, ornamentWidth } from '../world/ornaments/standin';
import type { FramedCamera } from './framing';
import type { WindowSize } from './scene';
import { buriedAt, type SeenRule } from './seenPlace';
import type { KeptTap } from './seenTap';

/** An ornament as pointing needs it: where it hangs, its family and its size by name. */
export interface PointedOrnament {
  at: number;
  family: string;
  size: string;
}

/** What the scene shows, as far as pointing goes. */
export interface Sight {
  tree: GrownTree;
  /** The ornaments drawn now. */
  ornaments: readonly PointedOrnament[];
  /** The tree's turn about the up axis, in radians, as the scene turns it. */
  turn: number;
  camera: Pick<FramedCamera, 'position' | 'target' | 'fov' | 'shift'>;
  /** The window, in CSS pixels. The picture fills it. */
  window: WindowSize;
}

/** A place in the window: CSS pixels from the left and from the top, and the radius the ornament is drawn at. */
export interface Placed {
  x: number;
  y: number;
  r: number;
}

/** The radius a free hang point is given, in metres: that of the smallest ornament. */
export const FREE_RADIUS = Math.min(...Object.values(ORNAMENT_WIDTH)) / 2;

interface Seen extends Placed {
  /** Metres ahead of the lens. */
  away: number;
  taken: boolean;
}

/** A hang point as the lens sees it, or null: no such point, on the far side, behind the lens or outside the window. */
function seen(sight: Sight, at: number, hung: PointedOrnament | undefined): Seen | null {
  const { tree, camera, window: win } = sight;
  if (!Number.isInteger(at) || at < 0 || at >= tree.hangCount || !(win.width > 0 && win.height > 0)) return null;
  const co = exact.cos(sight.turn), si = exact.sin(sight.turn);
  // The scene turns the tree about the up axis, so a point of the tree goes round with it.
  const round = (x: number, y: number, z: number): [number, number, number] => [x * co + z * si, y, z * co - x * si];
  const h = hangPoint(tree, at);
  const hp = round(h.x, h.y, h.z);
  // The near side: from the trunk out to the point, and from the point to the lens, lean the same way.
  const out = exact.hypot(hp[0], hp[2]);
  if (out > 1e-9 && hp[0] * (camera.position[0] - hp[0]) + hp[2] * (camera.position[2] - hp[2]) < 0) return null;
  const c = hung ? ornamentCentre(tree, hung) : ([h.x, h.y, h.z] as [number, number, number]);
  const at3 = placeInFilmFrame(camera, win.width / win.height, round(c[0], c[1], c[2]));
  if (!at3 || at3.x < 0 || at3.x > 1 || at3.y < 0 || at3.y > 1) return null;
  const radius = hung ? ornamentWidth(hung.size) / 2 : FREE_RADIUS;
  return { x: at3.x * win.width, y: at3.y * win.height, r: (radius / (2 * at3.away * at3.half)) * win.height, away: at3.away, taken: !!hung };
}

/** The ball that would hang at a free hang point: its family and its size by name (row 167). */
export interface WouldHang {
  family: string;
  size: string;
}

/**
 * Where hang point `at` is in the window, with the radius its ornament is drawn at; null when the scene cannot show it.
 *
 * Row 167 (kit/REQUESTS.md): asked with the ball that `would` hang, a FREE point answers the middle and the radius
 * of that ball on screen, which is the very answer it gives once the ball hangs there. It stays null wherever the
 * free point itself has no place (no such point, far side, behind the lens, outside the window). On a taken point
 * the ball that hangs there answers and `would` is not read. With no `would` the answer is the old one, bit for bit.
 * Nothing is decided by asking: no place is chosen, no tap kept, nothing hung.
 */
export function placeOf(sight: Sight, at: number, would?: WouldHang): Placed | null {
  const hung = sight.ornaments.find((o) => o.at === at);
  let s = seen(sight, at, hung);
  if (s && !hung && would) s = seen(sight, at, { at, family: would.family, size: would.size });
  return s ? { x: s.x, y: s.y, r: s.r } : null;
}

/**
 * The hang point under a point of the window, in CSS pixels, or null when the point is not on the tree.
 * `reach` is how far from a hang point the pointer may be and still mean it, in CSS pixels.
 * `rule` is the seen place's rule and `size` the size to be hung (0 the smallest): with no rule the pick is the old one.
 */
export function pickAt(sight: Sight, x: number, y: number, reach: number, rule: SeenRule | null = null, size = 0): number | null {
  if (!(Number.isFinite(x) && Number.isFinite(y))) return null;
  const hung = new Map<number, PointedOrnament>();
  for (const o of sight.ornaments) hung.set(o.at, o);
  let on = -1, onAway = Infinity;
  let near = -1, nearBy = Infinity, nearAway = Infinity;
  let nearFree = false;
  let open = -1, openBy = Infinity, openAway = Infinity;
  for (let at = 0; at < sight.tree.hangCount; at++) {
    const s = seen(sight, at, hung.get(at));
    if (!s) continue;
    const by = exact.hypot(s.x - x, s.y - y);
    if (s.taken && by <= s.r && s.away < onAway) { on = at; onAway = s.away; }
    if (by > Math.max(reach, s.taken ? s.r : 0)) continue;
    if (by < nearBy || (by === nearBy && s.away < nearAway)) { near = at; nearBy = by; nearAway = s.away; nearFree = !s.taken; }
    if (rule && !s.taken && (by < openBy || (by === openBy && s.away < openAway)) && !buriedAt(sight.tree, at, size, rule)) { open = at; openBy = by; openAway = s.away; }
  }
  if (on >= 0) return on;
  if (near < 0) return null;
  // The seen place: where the old pick's answer is a free place that is buried, the nearest open free place in reach.
  return nearFree && open >= 0 && buriedAt(sight.tree, near, size, rule) ? open : near;
}

/**
 * The tap of a pick, for the landing that follows it (./seenTap.ts): the tree, the place the pick answered, how far
 * each place stands from the tap in the window as this sight shows the tree, and where the lens stands by the tree.
 */
export function tapOf(sight: Sight, x: number, y: number, at: number): KeptTap {
  const bare: Sight = { ...sight, ornaments: [] };
  // The scene turns the tree, so by the tree the lens goes round the other way.
  const co = exact.cos(sight.turn), si = exact.sin(sight.turn);
  const [lx, ly, lz] = sight.camera.position;
  return {
    tree: sight.tree,
    at,
    by(place: number, family?: string, size?: string): number | null {
      const p = family !== undefined && size !== undefined ? seen(bare, place, { at: place, family, size }) : placeOf(bare, place);
      return p ? exact.hypot(p.x - x, p.y - y) : null;
    },
    pxPerM(place: number): number | null {
      const p = placeOf(bare, place);
      return p ? p.r / FREE_RADIUS : null;
    },
    ball(place: number, family: string, size: string): Placed | null {
      const s = seen(bare, place, { at: place, family, size });
      return s ? { x: s.x, y: s.y, r: s.r } : null;
    },
    lens: [lx * co - lz * si, ly, lz * co + lx * si],
  };
}

/** Where a hang point sits on the tree, whatever the view shows. */
export interface HangSeat {
  /** Its height as a share of the tree: 0 at the floor, 1 at the tip of the leader. */
  height: number;
  /**
   * Its bearing round the trunk, in the degrees of `view.turn` (src/app/view.ts), from 0 up to but not 360: the turn
   * of the view at which the point stands on the middle of the near side, straight before the trunk as the lens
   * looks. At another turn it stands `sideAt(bearing, turn)` degrees round from there. A point on the trunk's own
   * line looks no way: its bearing is 0.
   */
  bearing: number;
}

/** The seat of hang point `at` on a tree, or null when the tree has no such point. */
export function seatOf(tree: GrownTree, at: number): HangSeat | null {
  if (!Number.isInteger(at) || at < 0 || at >= tree.hangCount) return null;
  const h = hangPoint(tree, at);
  // The scene turns the tree by `turn` about the up axis (`seen`, above): a point that looks `round` radians from
  // the lens' side at no turn looks `round + turn` from it then, so it faces the lens at the turn of `-round`.
  const round = exact.hypot(h.x, h.z) > 1e-9 ? exact.atan2(h.x, h.z) : 0;
  return { height: h.y / tree.height, bearing: wrapTurn((-round * 180) / Math.PI) };
}

/** The seat of every hang point of a tree, in the order of `at`. */
export function seatsOf(tree: GrownTree): HangSeat[] {
  const out: HangSeat[] = [];
  for (let at = 0; at < tree.hangCount; at += 1) out.push(seatOf(tree, at)!);
  return out;
}

/**
 * How far round from the middle of the near side a hang point of this bearing stands at a turn of the view, in
 * degrees from -180 up to but not 180: above 0 it is to the right of the trunk as the lens looks, as `view.turn`
 * counts. Within a quarter round either way the point is on the lens' side of the trunk; whether the scene shows it
 * is for `placeOf` to say, which asks the lens itself.
 */
export function sideAt(bearing: number, turn: number): number {
  const d = wrapTurn(turn - bearing);
  return d >= 180 ? d - 360 : d;
}
