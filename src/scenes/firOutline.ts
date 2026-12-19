// The outline of the fir in a picture: whether a point of the window lies over the fir as it stands and is turned
// now. The interface asks it at a press that met no branch (row 174): its words belong over the tree and nowhere
// beside it, and the box of the whole tree (./whole, `screenBoxOf`) has corners where no fir stands.
//
// What counts as the fir: its crown with the leader, and the trunk from the top of the stand up. Not the topper, the
// stand, the skirt or the gifts: no branch is looked for there.
//
// The way: the fir is cut into thin bands of height. In each band the limbs and shoots that pass through it are taken
// in plan, as the tree is grown, and the smallest outline without a dent is laid round them (a hull). A band is then
// a thin upright block. As a camera sees it, a block is again an outline without a dent; in the picture it is let out
// all round by the reach of the needles, and the fir is all the bands together: a gap between two boughs lies
// inside, the air beside the tip of a bough does not. Sums only, from the tree, its turn, the camera and the window:
// nothing is drawn or read back, and nothing is kept but the bands of a tree, which change with the tree alone.
import * as exact from '../core/exact';
import { placeInFilmFrame, type FilmCamera } from '../film/cameras';
import { needleReach } from '../world/tree/between';
import { STAND } from '../world/trim/standin';
import { LIMB_FLOATS, TWIG_FLOATS, type GrownTree } from '../world/tree/grow';

/** The fir is read in this many bands of height. */
export const FIR_BANDS = 192;
/** Needles reach this far past the shoot they grow on, in metres, where the tree drawn names no reach of its own (as ./whole takes it for the crown). */
export const FIR_PAD = 0.03;
/** Points taken round the trunk, and round each corner of a band's outline where it is let out. */
const ROUND_POINTS = 8;
const LET_POINTS = 12;

/** How far the outline is let out past the shoots of a tree, in metres: the reach of its needles as they are drawn. */
export function firReach(tree: GrownTree): number {
  return needleReach(tree) || FIR_PAD;
}

/** A band of the fir: from `low` to `high` above the floor, in metres, and its outline in plan as x, z pairs. */
export interface FirBand {
  low: number;
  high: number;
  plan: readonly number[];
}

/** An outline without a dent in a picture, as x, y pairs in CSS pixels. */
export type FirShape = readonly number[];

/** The smallest outline without a dent round points given as pairs, as pairs in order round it. */
export function hullOf(flat: readonly number[]): number[] {
  const n = flat.length >> 1;
  const order: number[] = [];
  for (let i = 0; i < n; i += 1) order.push(i);
  order.sort((a, b) => flat[2 * a]! - flat[2 * b]! || flat[2 * a + 1]! - flat[2 * b + 1]!);
  const turn = (o: number, a: number, b: number): number =>
    (flat[2 * a]! - flat[2 * o]!) * (flat[2 * b + 1]! - flat[2 * o + 1]!) - (flat[2 * a + 1]! - flat[2 * o + 1]!) * (flat[2 * b]! - flat[2 * o]!);
  const round: number[] = [];
  for (const i of order) {
    while (round.length >= 2 && turn(round[round.length - 2]!, round[round.length - 1]!, i) <= 0) round.pop();
    round.push(i);
  }
  const lower = round.length + 1;
  for (let k = n - 2; k >= 0; k -= 1) {
    const i = order[k]!;
    while (round.length >= lower && turn(round[round.length - 2]!, round[round.length - 1]!, i) <= 0) round.pop();
    round.push(i);
  }
  round.pop();
  const out: number[] = [];
  for (const i of round) out.push(flat[2 * i]!, flat[2 * i + 1]!);
  return out;
}

/** Whether a point lies inside or on an outline without a dent. An outline of fewer than three points holds nothing. */
export function inShape(shape: FirShape, x: number, y: number): boolean {
  const n = shape.length >> 1;
  if (n < 3) return false;
  let sign = 0;
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    const side = (shape[2 * j]! - shape[2 * i]!) * (y - shape[2 * i + 1]!) - (shape[2 * j + 1]! - shape[2 * i + 1]!) * (x - shape[2 * i]!);
    if (side === 0) continue;
    if (sign === 0) sign = side > 0 ? 1 : -1;
    else if (side > 0 !== sign > 0) return false;
  }
  return true;
}

const kept = new WeakMap<object, FirBand[]>();

/** The fir as bands of height, as the tree is grown (not turned). Measured once a tree. */
export function firBands(tree: GrownTree): FirBand[] {
  const had = kept.get(tree);
  if (had) return had;
  const step = tree.height / FIR_BANDS;
  const points: number[][] = [];
  for (let b = 0; b < FIR_BANDS; b += 1) points.push([]);
  const bandOf = (y: number): number => Math.min(FIR_BANDS - 1, Math.max(0, Math.floor(y / step)));
  // A limb or a shoot is given to every band it passes through, cut at the band's floor and ceiling.
  const piece = (ax: number, ay: number, az: number, bx: number, by: number, bz: number): void => {
    if (ay > by) return piece(bx, by, bz, ax, ay, az);
    const rise = by - ay;
    const last = bandOf(by);
    for (let b = bandOf(ay); b <= last; b += 1) {
      const from = rise > 0 ? Math.min(1, Math.max(0, (b * step - ay) / rise)) : 0;
      const to = rise > 0 ? Math.min(1, Math.max(0, ((b + 1) * step - ay) / rise)) : 1;
      points[b]!.push(ax + (bx - ax) * from, az + (bz - az) * from, ax + (bx - ax) * to, az + (bz - az) * to);
    }
  };
  // The trunk is the first limb: a round at each band from the top of the stand up, as thick as the trunk is there.
  if (tree.limbCount > 0) {
    const foot = tree.limbs[1]!, top = tree.limbs[4]!, thick = tree.limbs[6]!, thin = tree.limbs[7]!;
    for (let b = bandOf(Math.max(foot, STAND.height)); b <= bandOf(top); b += 1) {
      const y = Math.max(b * step, foot, STAND.height);
      const r = top > foot ? thick + (thin - thick) * Math.min(1, (y - foot) / (top - foot)) : thick;
      for (let i = 0; i < ROUND_POINTS; i += 1) {
        const a = (i / ROUND_POINTS) * 2 * Math.PI;
        points[b]!.push(tree.limbs[0]! + exact.sin(a) * r, tree.limbs[2]! + exact.cos(a) * r);
      }
    }
  }
  for (let i = 1; i < tree.limbCount; i += 1) {
    const o = i * LIMB_FLOATS;
    piece(tree.limbs[o]!, tree.limbs[o + 1]!, tree.limbs[o + 2]!, tree.limbs[o + 3]!, tree.limbs[o + 4]!, tree.limbs[o + 5]!);
  }
  for (let i = 0; i < tree.twigCount; i += 1) {
    const o = i * TWIG_FLOATS;
    const len = tree.twigs[o + 6]!;
    piece(
      tree.twigs[o]!, tree.twigs[o + 1]!, tree.twigs[o + 2]!,
      tree.twigs[o]! + tree.twigs[o + 3]! * len, tree.twigs[o + 1]! + tree.twigs[o + 4]! * len, tree.twigs[o + 2]! + tree.twigs[o + 5]! * len,
    );
  }
  const bands: FirBand[] = [];
  for (let b = 0; b < FIR_BANDS; b += 1) {
    if (points[b]!.length === 0) continue;
    // The stand hides the trunk's foot: the fir begins at its top.
    const low = Math.max(STAND.height, b * step), high = Math.min(tree.height, (b + 1) * step);
    if (high > low) bands.push({ low, high, plan: hullOf(points[b]!) });
  }
  kept.set(tree, bands);
  return bands;
}

type Lens = Pick<FilmCamera, 'position' | 'target' | 'fov' | 'shift'>;
interface Size {
  width: number;
  height: number;
}

// The round of points a corner is let out by: far enough that the round holds the reach.
const ROUND: number[] = [];
for (let i = 0; i < LET_POINTS; i += 1) {
  const a = ((i + 0.5) / LET_POINTS) * 2 * Math.PI;
  ROUND.push(exact.sin(a) / exact.cos(Math.PI / LET_POINTS), exact.cos(a) / exact.cos(Math.PI / LET_POINTS));
}

/**
 * The corners of a band's block as the lens sees them: x, y in CSS pixels and the reach there in pixels, three
 * numbers a corner. Null where a corner lies behind the lens.
 */
function cornersSeen(band: FirBand, co: number, si: number, camera: Lens, size: Size, reachAtAMetre: number): number[] | null {
  const aspect = size.width / size.height;
  const seen: number[] = [];
  for (let k = 0; k < band.plan.length; k += 2) {
    const x = band.plan[k]! * co + band.plan[k + 1]! * si;
    const z = band.plan[k + 1]! * co - band.plan[k]! * si;
    for (const y of [band.low, band.high]) {
      const at = placeInFilmFrame(camera, aspect, [x, y, z]);
      if (!at) return null;
      seen.push(at.x * size.width, at.y * size.height, reachAtAMetre / at.away);
    }
  }
  return seen;
}

/** The outline round corners seen, each let out by its own reach and by `within` pixels more. */
function shapeOf(seen: readonly number[], within = 0): FirShape {
  const wide: number[] = [];
  for (let k = 0; k < seen.length; k += 3) {
    const r = seen[k + 2]! + within;
    for (let i = 0; i < ROUND.length; i += 2) wide.push(seen[k]! + ROUND[i]! * r, seen[k + 1]! + ROUND[i + 1]! * r);
  }
  return hullOf(wide);
}

/** The reach of `reach` metres, square to the lens and one metre away, in CSS pixels of a picture of this height. */
function reachSeen(camera: Lens, size: Size, reach: number): number {
  return (reach * size.height) / (2 * exact.tan((camera.fov * Math.PI) / 360));
}

/**
 * The fir as a camera sees it in a picture of a size in CSS pixels, the tree turned by `turn` radians about the up
 * axis as the scene turns it: one outline a band, let out in the picture at each corner by `reach` metres as they
 * are seen there (the needles' reach when left out). Where a band reaches behind the lens it takes the whole picture,
 * as the tree's box does: the tree is all round the camera then.
 */
export function firShapes(tree: GrownTree, turn: number, camera: Lens, size: Size, reach: number = firReach(tree)): FirShape[] {
  const co = exact.cos(turn), si = exact.sin(turn);
  const far = reachSeen(camera, size, reach);
  return firBands(tree).map((band) => {
    const seen = cornersSeen(band, co, si, camera, size, far);
    return seen ? shapeOf(seen) : [0, 0, size.width, 0, size.width, size.height, 0, size.height];
  });
}

/** Whether a point of the picture, in CSS pixels, lies over the fir: inside any of its outlines. */
export function overFir(shapes: readonly FirShape[], at: { x: number; y: number }): boolean {
  if (!Number.isFinite(at.x) || !Number.isFinite(at.y)) return false;
  for (const shape of shapes) if (inShape(shape, at.x, at.y)) return true;
  return false;
}

/**
 * Whether a point of the picture, in CSS pixels, lies over the fir: the answer of `overFir` on `firShapes`, by a
 * shorter way. A band whose corners all lie to one side of the point is passed over before its outline is made, and
 * the first band that holds the point ends the asking.
 *
 * With `near`, in CSS pixels: whether the fir lies within that far of the point (a press beside the fir). Each corner
 * is let out by `near` more before its round is laid, the same sum that lets the outline out by the needles, so each
 * outline grows by the round itself: it holds every point within `near` pixels of the outline as it is without, and
 * none farther from it than `near` over the cosine of `Math.PI / LET_POINTS` (1.0353 of it). Left out, 0, or not a
 * number above 0, the answer is the one without it, to the bit.
 */
export function firOver(tree: GrownTree, turn: number, camera: Lens, size: Size, at: { x: number; y: number }, reach: number = firReach(tree), near = 0): boolean {
  if (!Number.isFinite(at.x) || !Number.isFinite(at.y)) return false;
  const within = near > 0 && Number.isFinite(near) ? near : 0;
  const co = exact.cos(turn), si = exact.sin(turn);
  const far = reachSeen(camera, size, reach);
  const slack = 1 / exact.cos(Math.PI / LET_POINTS);
  for (const band of firBands(tree)) {
    const seen = cornersSeen(band, co, si, camera, size, far);
    if (!seen) {
      // The whole picture, as without `near`; with it, every point within that far of the picture.
      const dx = Math.max(-at.x, 0, at.x - size.width), dy = Math.max(-at.y, 0, at.y - size.height);
      return within > 0 ? dx * dx + dy * dy <= within * within : dx === 0 && dy === 0;
    }
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (let k = 0; k < seen.length; k += 3) {
      const r = (seen[k + 2]! + within) * slack;
      left = Math.min(left, seen[k]! - r);
      right = Math.max(right, seen[k]! + r);
      top = Math.min(top, seen[k + 1]! - r);
      bottom = Math.max(bottom, seen[k + 1]! + r);
    }
    if (at.x < left || at.x > right || at.y < top || at.y > bottom) continue;
    if (inShape(shapeOf(seen, within), at.x, at.y)) return true;
  }
  return false;
}
