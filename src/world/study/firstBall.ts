// The rule by which the close study of the first ball (m1, beside references/approved/M1.jpg) finds its ball and
// stands its lens. Among the red glass balls of a design it takes those whose hang point is under a drawn twig,
// between the skirt and the open top, on the side the room's lens sees and on an outer twig: the one with the
// clearest sight first, and among equals the one whose twig runs most nearly across the view. The lens stands
// level with the cap of the ball, outside the crown.
// Nothing here draws: it reads the grown tree and its drawn twigs. The numbers are the look settings' firstBall.
import * as exact from '../../core/exact';
import { lookSettings } from '../../core/lookSettings';
import { hangPoint, reachAt, TWIG_FLOATS, type GrownTree } from '../tree/grow';
import { ornamentCentre, ORNAMENT_WIDTH } from '../ornaments/standin';

type Place = { x: number; y: number; z: number };
type Three = [number, number, number];

export interface FirstBallCamera {
  position: Three;
  target: Three;
  fov: number;
  aperture: number;
  focus: number;
}

export interface FirstBallChoice<B> {
  o: B;
  p: Place;
  /** How far out the hang point is, as a share of the crown's reach at its height. */
  out: number;
  turn: number;
  /** How nearly its twig runs across the view: 1 is square across, 0 is straight at the lens. */
  across: number;
  /** The share of the sight line that passes close to a drawn twig. */
  blocked: number;
}

/** How far a place is from the nearest drawn twig, along the twig's own line, and which way that twig runs. */
export function nearestTwig(twigs: Float32Array, p: Place): { gap: number; dir: Three } {
  let best = Infinity;
  let dir: Three = [1, 0, 0];
  for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
    const len = twigs[o + 6]!;
    if (!(len > 0)) continue;
    const rx = p.x - twigs[o]!;
    const ry = p.y - twigs[o + 1]!;
    const rz = p.z - twigs[o + 2]!;
    const t = Math.min(len, Math.max(0, rx * twigs[o + 3]! + ry * twigs[o + 4]! + rz * twigs[o + 5]!));
    const d = exact.hypot(rx - twigs[o + 3]! * t, ry - twigs[o + 4]! * t, rz - twigs[o + 5]! * t);
    if (d < best) {
      best = d;
      dir = [twigs[o + 3]!, twigs[o + 4]!, twigs[o + 5]!];
    }
  }
  return { gap: best, dir };
}

/**
 * The lens of m1: at the cap's height on the line from the trunk through the ball, outside the crown, looking at
 * the hook and never more than a few degrees off level.
 */
export function levelCamera(tree: GrownTree, p: Place, o: { at: number; size: string }): FirstBallCamera {
  const R = lookSettings.firstBall;
  const centre = ornamentCentre(tree, { at: o.at, family: 'glass', size: o.size });
  const cap = centre[1] + ORNAMENT_WIDTH[o.size]! / 2;
  const r = exact.hypot(p.x, p.z);
  const aim = Math.min(cap + R.distance * exact.tan((R.offLevel * Math.PI) / 180), (cap + p.y) / 2);
  const position: Three = [p.x + (p.x / r) * R.distance, cap, p.z + (p.z / r) * R.distance];
  const target: Three = [p.x, aim, p.z];
  return { position, target, fov: R.fov, aperture: R.aperture, focus: exact.hypot(position[0] - target[0], position[1] - target[1], position[2] - target[2]) };
}

/** How much of the crown stands in a lens's way: the share of its sight line that passes close to a drawn twig. */
export function inTheWay(twigs: Float32Array, camera: FirstBallCamera): number {
  const R = lookSettings.firstBall;
  let n = 0;
  for (let i = 1; i <= 10; i += 1) {
    const t = i / 13;
    const q = {
      x: camera.position[0] + (camera.target[0] - camera.position[0]) * t,
      y: camera.position[1] + (camera.target[1] - camera.position[1]) * t,
      z: camera.position[2] + (camera.target[2] - camera.position[2]) * t,
    };
    if (nearestTwig(twigs, q).gap < R.sightClear) n += 1;
  }
  return n / 10;
}

/** The balls m1 may take: the one with the clearest sight first, and among equals the one whose twig runs most nearly across the view. */
export function firstBallChoices<B extends { at: number; size: string }>(tree: GrownTree, twigs: Float32Array, balls: readonly B[]): FirstBallChoice<B>[] {
  const R = lookSettings.firstBall;
  const h = tree.height;
  return balls
    .map((o) => ({ o, p: hangPoint(tree, o.at) }))
    .map((x) => ({ ...x, out: exact.hypot(x.p.x, x.p.z) / reachAt(tree, x.p.y) }))
    .filter((x) => x.p.y >= h * R.band[0] && x.p.y <= h * R.band[1] && nearestTwig(twigs, x.p).gap <= R.underTwig && x.p.z > 0 && x.out >= R.outer)
    .map((x) => {
      const r = exact.hypot(x.p.x, x.p.z);
      const t = nearestTwig(twigs, x.p).dir;
      return { ...x, turn: 0, across: 1 - Math.abs((t[0] * x.p.x) / r + (t[2] * x.p.z) / r), blocked: inTheWay(twigs, levelCamera(tree, x.p, x.o)) };
    })
    // A clear sight first; among equals, the twig most nearly across the view.
    .sort((a, b) => a.blocked - b.blocked || b.across - a.across);
}
