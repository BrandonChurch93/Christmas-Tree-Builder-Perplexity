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
// - Row 169: all of the above is the NUMBER's place: an ornament's stand-in's. A real ball is drawn higher than its
//   stand-in, close under its twig, by a lift of its own (hookRise, ../world/ornaments/balls.ts). `placeDrawn` is the
//   second question beside `placeOf`: where the ornament is DRAWN. `placeOf` keeps the number. The pick is asked
//   either way: by the number (a frame of the film) or by where the ornaments are drawn (the page), so that a click
//   on the ball one sees means that ball.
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
import { isDrop } from '../world/ornaments/balls';
import { drawnCentre, isReal } from '../world/ornaments/build';
import { ornamentSettings, realOrnamentsOn } from '../world/ornaments/ornamentSettings';
import { ORNAMENT_WIDTH, ornamentCentre, ornamentWidth } from '../world/ornaments/standin';
import type { FreeArea } from '../ui/layout';
import type { FramedCamera } from './framing';
import type { WindowSize } from './scene';
import { lensClear, lensSize } from './seenLens';
import { buriedAt, type SeenRule } from './seenPlace';
import type { KeptTap } from './seenTap';

/** An ornament as pointing needs it: where it hangs, its family and its size by name. */
export interface PointedOrnament {
  at: number;
  family: string;
  size: string;
  /** Row 169: its design and its finish, which tell an ornament drawn real from a stand-in. `placeDrawn` alone reads them. */
  design?: string | null;
  finish?: string;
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
  /**
   * Row 170: the part of the window the interface leaves free, as shares of it (the box the frame is made for).
   * A free hang point outside it is passed over as a buried one is. Left out or null: the whole window, as before.
   */
  free?: FreeArea | null;
  /**
   * Row 175: the band of the hang's bound in the window, in CSS pixels (config screens.minTouchPx): how far past its
   * drawn radius a hung ball's middle may lie from the pointed place. Left out: no bound in the window.
   */
  band?: number;
}

/**
 * Row 170: true where a place of the window, in CSS pixels, lies outside the part the interface leaves free: under
 * the panel at the side, under the sheet, or behind the pills along the top (between them it is free).
 */
export function outOfFree(sight: Pick<Sight, 'free' | 'window'>, x: number, y: number): boolean {
  const f = sight.free;
  if (!f) return false;
  const u = x / sight.window.width, v = y / sight.window.height;
  if (u < f.left || u > f.right || v > f.bottom) return true;
  if (v >= f.top) return false;
  return !(f.between && u >= f.between[0] && u <= f.between[1]);
}

/** A place in the window: CSS pixels from the left and from the top, and the radius the ornament is drawn at. */
export interface Placed {
  x: number;
  y: number;
  r: number;
}

/**
 * Row 175: true unless a whole disc of the window lies in the part the interface leaves free, and in the window. The
 * question of `outOfFree` for a ball as it is drawn, not for its middle alone.
 */
export function discOutOfFree(sight: Pick<Sight, 'free' | 'window'>, p: Placed): boolean {
  const { width, height } = sight.window;
  if (p.x - p.r < 0 || p.x + p.r > width || p.y - p.r < 0 || p.y + p.r > height) return true;
  const f = sight.free;
  if (!f) return false;
  if (p.x - p.r < f.left * width || p.x + p.r > f.right * width || p.y + p.r > f.bottom * height) return true;
  if (p.y - p.r >= f.top * height) return false;
  return !(f.between && p.x - p.r >= f.between[0] * width && p.x + p.r <= f.between[1] * width);
}

/** The radius a free hang point is given, in metres: that of the smallest ornament. */
export const FREE_RADIUS = Math.min(...Object.values(ORNAMENT_WIDTH)) / 2;

interface Seen extends Placed {
  /** Metres ahead of the lens. */
  away: number;
  taken: boolean;
}

// Row 169: the middles real ornaments are drawn at, kept for the tree that stands. A middle is found by a walk over
// all the tree's drawn stems (placeBall), so it is worked out once for a place, a design and a size, which are all
// it hangs on: the twig over the place, the glass's half height and its cap.
// The lead's (1604), 3 and (1606): nothing is measured when the tree changes, in a drawn picture or in a frame of
// the film. A pointer measures only the hung ornaments it may lie on or within reach of, the nearest first, and
// all the pointers between two drawn pictures at most MEASURED_A_PICTURE of them; a question about one ornament
// (placeDrawn) measures that one. One not measured yet is pointed at where the number is, as it was before this
// row, until a pointer comes near it. All are let go together when they are too many.
const MIDDLES_KEPT = 8192;
/**
 * At most this many drawn middles are measured between two drawn pictures (a walk over the tree's drawn stems each),
 * however many pointers come in between: the scene says when a picture is drawn (pictureDrawn).
 */
export const MEASURED_A_PICTURE = 8;
/**
 * How far above the number's middle a drawn middle may stand, in metres; it never stands below it. A pointer
 * measures an ornament only where the line from the number's middle up by this much, as wide as the ornament,
 * comes within its reach. tests/scene-drawn-kept.test.ts holds that no drawn middle stands further.
 */
export const LIFT_M = 0.08;
type Middle = [number, number, number];
const middlesOf = new WeakMap<GrownTree, Map<string, Middle>>();
let measured = 0;
// How many middles the pointers have measured since the last drawn picture.
let sincePicture = 0;

/** The scene says a picture is drawn: the pointers may measure MEASURED_A_PICTURE drawn middles again. */
export function pictureDrawn(): void {
  sincePicture = 0;
}

function middles(tree: GrownTree): Map<string, Middle> {
  let kept = middlesOf.get(tree);
  if (!kept) middlesOf.set(tree, (kept = new Map()));
  return kept;
}

const middleKey = (o: PointedOrnament): string => `${o.at}|${o.design ?? ''}|${o.size}`;

/** How many drawn middles have been measured (a walk over a tree's drawn stems each) since the page began. For the tests that count the work. */
export function middlesMeasured(): number {
  return measured;
}

/** Lets go of every drawn middle kept for a tree, so the next question measures anew. For the tests that count the work. */
export function forgetDrawn(tree: GrownTree): void {
  middlesOf.delete(tree);
}

/** True for an ornament that is drawn real now: the ornaments' switch is on and its kind is built. */
function drawnReal(o: PointedOrnament): boolean {
  return realOrnamentsOn() && isReal(o);
}

/** Where an ornament's middle is drawn (drawnCentre): a real one's own place, a stand-in's the number's. */
function drawnMiddle(tree: GrownTree, o: PointedOrnament): [number, number, number] {
  if (!drawnReal(o)) return ornamentCentre(tree, o);
  const kept = middles(tree);
  const key = middleKey(o);
  let c = kept.get(key);
  if (!c) {
    if (kept.size >= MIDDLES_KEPT) kept.clear();
    c = drawnCentre(tree, o);
    measured += 1;
    kept.set(key, c);
  }
  return c;
}

/** True where an ornament's drawn middle is in hand without a measure: a stand-in's always, a real one's once kept. */
function middleKept(tree: GrownTree, o: PointedOrnament): boolean {
  return !drawnReal(o) || middles(tree).has(middleKey(o));
}

/** Half the width an ornament is drawn at, in metres: a real drop is narrower than its size (ornamentSettings.drop.wide). */
function drawnHalf(o: PointedOrnament): number {
  const wide = ornamentWidth(o.size);
  return drawnReal(o) && isDrop(o.design) ? (wide * ornamentSettings.drop.wide) / 2 : wide / 2;
}

/**
 * A hang point as the lens sees it, or null: no such point, on the far side, behind the lens or outside the window.
 * `drawn` (row 169): a taken point is seen where its ornament is drawn, not at the number; a free one is the same.
 * With 'kept' nothing is measured: an ornament whose drawn middle is not in hand yet is seen at the number.
 */
function seen(sight: Sight, at: number, hung: PointedOrnament | undefined, drawn: boolean | 'kept' = false): Seen | null {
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
  const real = !!hung && drawn !== false && (drawn === true || middleKept(tree, hung));
  const c = hung ? (real ? drawnMiddle(tree, hung) : ornamentCentre(tree, hung)) : ([h.x, h.y, h.z] as [number, number, number]);
  const at3 = placeInFilmFrame(camera, win.width / win.height, round(c[0], c[1], c[2]));
  if (!at3 || at3.x < 0 || at3.x > 1 || at3.y < 0 || at3.y > 1) return null;
  const radius = hung ? (real ? drawnHalf(hung) : ornamentWidth(hung.size) / 2) : FREE_RADIUS;
  return { x: at3.x * win.width, y: at3.y * win.height, r: (radius / (2 * at3.away * at3.half)) * win.height, away: at3.away, taken: !!hung };
}

/** The ball that would hang at a free hang point: its family and its size by name (row 167). */
export interface WouldHang {
  family: string;
  size: string;
  /** Row 169: its design and its finish, which tell a ball drawn real from a stand-in. `placeDrawn` alone reads them. */
  design?: string | null;
  finish?: string;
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
 * Row 169 (kit/REQUESTS.md): where the ornament of hang point `at` is DRAWN in the window, with the radius it is
 * drawn at; null when the scene cannot show it. The second question beside `placeOf`, which keeps the number.
 *
 * A real ball hangs higher than its stand-in, close under its twig, by a lift of its own (hookRise): this answers
 * the drawn middle (drawnCentre, what the film's lens aims at) and the drawn half width (a real drop's is its own).
 * It is `placeOf`'s answer, bit for bit, wherever nothing is drawn real: a free point asked with no ball, an
 * ornament whose kind is not built, and every ornament while the ornaments' look word is off. An ornament or a
 * ball that `would` hang is told real from stand-in by its design and finish; with neither named it is a stand-in.
 * Like `placeOf`, a free point with no place of its own answers null whatever would hang, a taken point's own
 * ornament answers and `would` is not read, and nothing is decided by asking.
 */
export function placeDrawn(sight: Sight, at: number, would?: WouldHang): Placed | null {
  const hung = sight.ornaments.find((o) => o.at === at);
  let s = seen(sight, at, hung, true);
  if (s && !hung && would) s = seen(sight, at, { at, ...would }, true);
  return s ? { x: s.x, y: s.y, r: s.r } : null;
}

/**
 * Row 173: true where the FREE hang point `at` lies outside the part of the window the interface leaves free, by the
 * questions of row 170 and no other telling of the box. With no ball named it is the pick's question: the place of
 * the point itself (placeOf). With the ball that `would` hang it is the tap's (tapOf, `out`), and since row 175 it
 * asks the WHOLE disc of that ball as it would be drawn there (placeDrawn, discOutOfFree): outside unless all of it
 * lies in the free part and in the window. A free point the window does not show is outside as well. A taken
 * point is never outside: the ball that hangs there stays. With no box told (a frame of the film, photo mode)
 * nothing is outside.
 */
export function outsideFree(sight: Sight, at: number, would?: WouldHang): boolean {
  if (!sight.free || sight.ornaments.some((o) => o.at === at)) return false;
  if (!would) {
    const p = placeOf(sight, at);
    return p === null || outOfFree(sight, p.x, p.y);
  }
  // Row 175: the ball named is outside unless its whole disc, as drawn, lies in the free part.
  const p = placeDrawn(sight, at, would);
  return p === null || discOutOfFree(sight, p);
}

/**
 * Row 175: how near a point of the window the drawn middle of an ornament on a free place can lie at the least, and
 * the radius it can be drawn at at the most, with nothing measured: the drawn middle stands straight above the
 * stand-in's by LIFT_M at most (as `nearUnmeasured` reads it), so the way is taken to that line. A stand-in's is its
 * own middle. Null on the far side or where the lens cannot place the line.
 */
function drawnWithin(sight: Sight, o: PointedOrnament, x: number, y: number): { by: number; r: number } | null {
  const { tree, camera, window: win } = sight;
  if (!Number.isInteger(o.at) || o.at < 0 || o.at >= tree.hangCount || !(win.width > 0 && win.height > 0)) return null;
  const co = exact.cos(sight.turn), si = exact.sin(sight.turn);
  const h = hangPoint(tree, o.at);
  const hx = h.x * co + h.z * si, hz = h.z * co - h.x * si;
  // The near side, as `seen` tells it.
  if (exact.hypot(hx, hz) > 1e-9 && hx * (camera.position[0] - hx) + hz * (camera.position[2] - hz) < 0) return null;
  const c = ornamentCentre(tree, o);
  const cx = c[0] * co + c[2] * si, cz = c[2] * co - c[0] * si;
  const aspect = win.width / win.height;
  const low = placeInFilmFrame(camera, aspect, [cx, c[1], cz]);
  const high = drawnReal(o) ? placeInFilmFrame(camera, aspect, [cx, c[1] + LIFT_M, cz]) : low;
  if (!low || !high) return null;
  const ax = low.x * win.width, ay = low.y * win.height;
  const bx = high.x * win.width - ax, by = high.y * win.height - ay;
  const len = bx * bx + by * by;
  const t = len > 0 ? Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by) / len)) : 0;
  // The half width at the nearer end of the line stands for the whole of it: the wider.
  const r = (ornamentWidth(o.size) / 2 / (2 * Math.min(low.away * low.half, high.away * high.half))) * win.height;
  return { by: exact.hypot(x - (ax + bx * t), y - (ay + by * t)), r };
}

/**
 * Row 169 ((1604), 3; (1606), 2): the drawn middles a pointer needs, measured before it picks. Of the hung
 * ornaments drawn real whose middle is not kept yet, those the pointer may lie on or within reach of: the drawn
 * middle stands straight above the number's by LIFT_M at most, so the way is taken to that line, less the
 * ornament's half width. The nearest first, so one the pointer may lie on comes before one beside it. Those it may
 * lie on are measured whatever the count; those beside it only while fewer than MEASURED_A_PICTURE have been
 * measured since the last drawn picture. The rest wait for a pointer nearer to them.
 */
function measureNear(sight: Sight, hung: ReadonlyMap<number, PointedOrnament>, x: number, y: number, reach: number): void {
  const near = nearUnmeasured(sight, hung, x, y, reach);
  for (const { o, by } of near) {
    // One the pointer may lie on is always measured: the page does not say a press from a move, and a press on a
    // ball must mean that ball at once (a tap has no move before it). One beside it keeps to the picture's count.
    if (by > 0 && sincePicture >= MEASURED_A_PICTURE) break;
    drawnMiddle(sight.tree, o);
    sincePicture += 1;
  }
}

/** The hung ornaments drawn real and not measured yet that a pointer may lie on or within reach of, the nearest first; `by` at or under 0: it may lie on it. */
export function nearUnmeasured(sight: Sight, hung: ReadonlyMap<number, PointedOrnament>, x: number, y: number, reach: number, all = false): { o: PointedOrnament; by: number }[] {
  const { tree, camera, window: win } = sight;
  const near: { o: PointedOrnament; by: number }[] = [];
  if (!(win.width > 0 && win.height > 0)) return near;
  const co = exact.cos(sight.turn), si = exact.sin(sight.turn);
  const aspect = win.width / win.height;
  for (const o of hung.values()) {
    if (!drawnReal(o) || (!all && middles(tree).has(middleKey(o)))) continue;
    if (!Number.isInteger(o.at) || o.at < 0 || o.at >= tree.hangCount) continue;
    const h = hangPoint(tree, o.at);
    const hx = h.x * co + h.z * si, hz = h.z * co - h.x * si;
    // The near side, as `seen` tells it.
    if (exact.hypot(hx, hz) > 1e-9 && hx * (camera.position[0] - hx) + hz * (camera.position[2] - hz) < 0) continue;
    const c = ornamentCentre(tree, o);
    const cx = c[0] * co + c[2] * si, cz = c[2] * co - c[0] * si;
    const low = placeInFilmFrame(camera, aspect, [cx, c[1], cz]);
    const high = placeInFilmFrame(camera, aspect, [cx, c[1] + LIFT_M, cz]);
    if (!low || !high) continue;
    const ax = low.x * win.width, ay = low.y * win.height;
    const bx = high.x * win.width - ax, by = high.y * win.height - ay;
    const len = bx * bx + by * by;
    const t = len > 0 ? Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by) / len)) : 0;
    // The half width at the nearer end of the line stands for the whole of it: the wider.
    const r = (ornamentWidth(o.size) / 2 / (2 * Math.min(low.away * low.half, high.away * high.half))) * win.height;
    const way = exact.hypot(x - (ax + bx * t), y - (ay + by * t)) - r;
    if (way <= reach) near.push({ o, by: way });
  }
  near.sort((a, b) => a.by - b.by || a.o.at - b.o.at);
  return near;
}

/**
 * The hang point under a point of the window, in CSS pixels, or null when the point is not on the tree.
 * `reach` is how far from a hang point the pointer may be and still mean it, in CSS pixels.
 * `rule` is the seen place's rule and `size` the size to be hung (0 the smallest): with no rule the pick is the old one.
 * `drawn` (row 169, the second step): a hung ornament is picked where it is DRAWN (its disc is `placeDrawn`'s, not
 * the number's), so the top of a real ball that hangs high under its twig means that ball. Free places are the
 * same either way, and so is every answer wherever nothing is drawn real. Without it the pick is the old one.
 */
export function pickAt(sight: Sight, x: number, y: number, reach: number, rule: SeenRule | null = null, size = 0, drawn = false): number | null {
  if (!(Number.isFinite(x) && Number.isFinite(y))) return null;
  const hung = new Map<number, PointedOrnament>();
  for (const o of sight.ornaments) hung.set(o.at, o);
  let on = -1, onAway = Infinity;
  let near = -1, nearBy = Infinity, nearAway = Infinity;
  let nearFree = false, nearOut = false;
  let open = -1, openBy = Infinity, openAway = Infinity;
  if (drawn) measureNear(sight, hung, x, y, reach);
  for (let at = 0; at < sight.tree.hangCount; at++) {
    const s = seen(sight, at, hung.get(at), drawn ? 'kept' : false);
    if (!s) continue;
    const by = exact.hypot(s.x - x, s.y - y);
    if (s.taken && by <= s.r && s.away < onAway) { on = at; onAway = s.away; }
    if (by > Math.max(reach, s.taken ? s.r : 0)) continue;
    // Row 170: a free place outside the part of the window left free is passed over as a buried one is.
    const out = !s.taken && outOfFree(sight, s.x, s.y);
    if (by < nearBy || (by === nearBy && s.away < nearAway)) { near = at; nearBy = by; nearAway = s.away; nearFree = !s.taken; nearOut = out; }
    if (rule && !s.taken && !out && (by < openBy || (by === openBy && s.away < openAway)) && !buriedAt(sight.tree, at, size, rule)) { open = at; openBy = by; openAway = s.away; }
  }
  if (on >= 0) return on;
  if (near < 0) return null;
  // The seen place: where the old pick's answer is a free place that is buried, the nearest open free place in reach.
  return nearFree && open >= 0 && (nearOut || buriedAt(sight.tree, near, size, rule)) ? open : near;
}

/**
 * The tap of a pick, for the landing that follows it (./seenTap.ts): the tree, the place the pick answered, how far
 * each place stands from the tap in the window as this sight shows the tree, and where the lens stands by the tree.
 */
export function tapOf(sight: Sight, x: number, y: number, at: number): KeptTap {
  const bare: Sight = { ...sight, ornaments: [] };
  // Row 175: the lens lines of a ball drawn real, read once for this tap.
  const lines = new Map<string, number>();
  // The scene turns the tree, so by the tree the lens goes round the other way.
  const co = exact.cos(sight.turn), si = exact.sin(sight.turn);
  const [lx, ly, lz] = sight.camera.position;
  const lens: [number, number, number] = [lx * co - lz * si, ly, lz * co + lx * si];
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
    out(place: number, would: WouldHang): boolean {
      // Not in the window at all (above its top edge, say) is outside the part left free as well.
      return outsideFree(bare, place, would);
    },
    lens,
    x,
    y,
    band: sight.band !== undefined && sight.band >= 0 ? sight.band : Infinity,
    drawn(place: number, would: WouldHang): Placed | null {
      return placeDrawn(bare, place, would);
    },
    reach(place: number, would: WouldHang): { by: number; r: number } | null {
      return drawnWithin(bare, { at: place, ...would }, x, y);
    },
    lines(place: number, would: WouldHang): number {
      const o: PointedOrnament = { at: place, ...would };
      const size = lensSize(ornamentWidth(would.size));
      // A stand-in is read where the number is, and the tree keeps that reading.
      if (!drawnReal(o)) return lensClear(sight.tree, place, size, lens) ?? 0;
      const key = middleKey(o);
      let clear = lines.get(key);
      if (clear === undefined) lines.set(key, (clear = lensClear(sight.tree, place, size, lens, false, drawnMiddle(sight.tree, o)) ?? 0));
      return clear;
    },
  };
}

/**
 * Row 175: the tap of a hang that follows no tap (the keys): pointed at the middle of the ball as it would be drawn
 * on place `at`, the marker's own; where the window does not show that, at the point itself. Null where it shows
 * neither.
 */
export function tapFrom(sight: Sight, at: number, would: WouldHang): KeptTap | null {
  const bare: Sight = { ...sight, ornaments: [] };
  const p = placeDrawn(bare, at, would) ?? placeOf(bare, at);
  return p ? tapOf(sight, p.x, p.y, at) : null;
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
