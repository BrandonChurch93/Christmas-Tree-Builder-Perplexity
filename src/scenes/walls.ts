// The walls and the film's cameras. A STAND-IN RULE for the blockout, decided by the lead: the distances of the cut
// stay, and a wall the lens stands behind is not drawn in that frame, as on a film set where a wall is taken out for
// the camera. The rooms built later read from this which walls must open for which shots.
//
// The rule:
// - A room has three walls and a ceiling; its front is open (src/world/rooms/plan.ts). The lens stands behind a wall
//   when it is past that wall's inner face, outside the room: left of the left wall, right of the right wall, behind
//   the back wall, above the ceiling.
// - Such a wall is not drawn in that frame: every piece of it, the view seen through its openings, and whatever
//   backs onto it, since that would hang in the air.
// - A thing goes with the wall it backs onto (the lead's decisions 203 and 205). A thing of the plan that touches
//   one wall (a box within TOUCH of its inner face) backs onto that wall. One that touches two, in a corner, backs
//   onto the wall its longer side lies along; at a tie either wall takes it. So the left bookcase of the living
//   room, which lies 2.69 m along the back wall and 0.4 m along the left one, stays when the lens stands behind
//   the left wall alone (it stands against the back wall, and without it a bare wall was left there, black with
//   the lamps out) and goes when the lens stands behind the back wall, to which it would turn its whole back.
// - Nothing else opens. A thing of the room between the lens and what the shot looks at stays, and the check says so.
import * as exact from '../core/exact';
import type { RoomPlan } from '../world/rooms/plan';
// A point of the world goes into the plan's own measure by the plan's own call, which knows the room's turn (row 37).
import { ROOM_SIZE, inPlan, roomTurn, wallPieces } from '../world/rooms/plan';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['film-cameras'] as const;

type V3 = readonly [number, number, number];
export type RoomSide = 'back' | 'left' | 'right' | 'ceiling';

/** A box of the plan counts as standing against a wall when it comes this near the wall's inner face, in metres. */
export const TOUCH = 0.05;

/** The lens stands at least this far inside the line of the room's left wall, in metres: the film's and the page's. */
export const LENS_INSIDE_LEFT_WALL = 0.05;

/**
 * The lens belongs in the room. A framing that would stand less than LENS_INSIDE_LEFT_WALL inside the line of the
 * room's left wall, or outside it, is brought to that far inside along the wall's normal, and no farther. The point it
 * looks at goes with it: the lens turns about the up axis until the trunk line stands where it stood across the
 * picture, to the last digit for a level lens, and the point keeps its height and its distance in front of the trunk
 * (its z). The turn is small (under half a degree for the 5.5 cm the widest frame asks for). A framing that stands
 * inside is given back as it came. The film's framings take it in the film's driver, the page's views in the scene.
 */
export function insideLeftWall<T extends { position: readonly [number, number, number]; target: readonly [number, number, number] }>(plan: RoomPlan, framing: T): T {
  const short = LENS_INSIDE_LEFT_WALL - inPlan(plan, framing.position)[0];
  if (!(short > 0)) return framing;
  const { cos: c, sin: s } = roomTurn(plan);
  const [cx, cy, cz] = framing.position;
  const [tx, ty, tz] = framing.target;
  // The wall's normal into the room is the plan's x, which lies along [cos, 0, -sin] of the world.
  const px = cx + short * c;
  const pz = cz - short * s;
  // The trunk stands on the up axis. Its place across the picture is the tangent of the angle, about that axis,
  // from the line of sight to the line from the lens to the trunk: cross over dot of the two, on the floor's plane.
  const fx = tx - cx;
  const fz = tz - cz;
  const tangent = (fx * -cz - fz * -cx) / (fx * -cx + fz * -cz);
  // The line of sight from the new place: the line to the trunk, turned back by that angle.
  const gx = -px + -pz * tangent;
  const gz = -pz - -px * tangent;
  const by = (tz - pz) / gz;
  return { ...framing, position: [px, cy, pz], target: [px + gx * by, ty, tz] };
}

/**
 * The same for the page's lens, which stands level across and square to the back wall and stays so: it steps to its
 * own right, along the picture and not toward the tree, until it stands LENS_INSIDE_LEFT_WALL inside the wall's line,
 * the point it looks at steps with it, and the picture is moved back across the frame by the lens's shift, so that
 * what stands at the distance of the point looked at keeps its place in the picture to the last digit: the trunk's
 * line, the tree's foot and its tip, and with them the tree's size. No turn. What changes is what a step of some
 * centimetres to the side changes: the room behind the tree goes a few pixels to the right, the things before it to
 * the left. `aspect` is the frame's width over its height, which a shift across is a share of. A lens that looks so
 * nearly along the wall that a step to its right gains under a tenth of its length takes the film's rule above.
 */
export function stepInsideLeftWall<T extends { position: readonly [number, number, number]; target: readonly [number, number, number]; fov: number; shift: readonly [number, number] }>(plan: RoomPlan, framing: T, aspect: number): T {
  const short = LENS_INSIDE_LEFT_WALL - inPlan(plan, framing.position)[0];
  if (!(short > 0)) return framing;
  const { cos: c, sin: s } = roomTurn(plan);
  const [cx, cy, cz] = framing.position;
  const [tx, ty, tz] = framing.target;
  const ahead = exact.hypot(tx - cx, ty - cy, tz - cz);
  const flat = exact.hypot(tx - cx, tz - cz);
  if (!(flat > 0)) return insideLeftWall(plan, framing);
  // The lens's right on the floor's plane, and how much of a step along it goes along the wall's normal [cos, 0, -sin].
  const rx = -(tz - cz) / flat;
  const rz = (tx - cx) / flat;
  const gain = rx * c - rz * s;
  if (!(gain > 0.1)) return insideLeftWall(plan, framing);
  const step = short / gain;
  const across = step / (2 * ahead * exact.tan((framing.fov * Math.PI) / 360) * aspect);
  return { ...framing, position: [cx + step * rx, cy, cz + step * rz], target: [tx + step * rx, ty, tz + step * rz], shift: [framing.shift[0] + across, framing.shift[1]] };
}


/** The sides of a room the lens stands behind, for a lens at a place in the world. */
export function sidesBehind(plan: RoomPlan, eye: V3): RoomSide[] {
  const [x, y, z] = inPlan(plan, eye);
  const out: RoomSide[] = [];
  if (z < 0) out.push('back');
  if (x < 0) out.push('left');
  if (x > ROOM_SIZE.width) out.push('right');
  if (y > ROOM_SIZE.height) out.push('ceiling');
  return out;
}

/** Whether the lens is past the open front of the room: outside it, with no wall there to open. */
export function pastFront(plan: RoomPlan, eye: V3): boolean {
  return inPlan(plan, eye)[2] > ROOM_SIZE.depth;
}

interface Box { name: string; lo: [number, number, number]; hi: [number, number, number] }
const boxOf = (name: string, size: V3, at: V3): Box => ({
  name,
  lo: [at[0] - size[0] / 2, at[1] - size[1] / 2, at[2] - size[2] / 2],
  hi: [at[0] + size[0] / 2, at[1] + size[1] / 2, at[2] + size[2] / 2],
});

/** The walls a box of the plan stands against: each wall whose inner face it comes within TOUCH of. */
export function wallsAgainst(box: { size: V3; at: V3 }): Exclude<RoomSide, 'ceiling'>[] {
  const b = boxOf('', box.size, box.at);
  const out: Exclude<RoomSide, 'ceiling'>[] = [];
  if (b.lo[2] <= TOUCH) out.push('back');
  if (b.lo[0] <= TOUCH) out.push('left');
  if (b.hi[0] >= ROOM_SIZE.width - TOUCH) out.push('right');
  return out;
}

/**
 * The walls a box of the plan backs onto, and goes with: of the walls it stands against, those its longer side lies
 * along (the back wall runs across the room, the side walls from back to front). A box against one wall backs onto
 * that wall; a square one in a corner onto both.
 */
export function backsOnto(box: { size: V3; at: V3 }): Exclude<RoomSide, 'ceiling'>[] {
  const on = wallsAgainst(box);
  if (on.length < 2 || box.size[0] === box.size[2]) return on;
  const along = on.filter((side) => (side === 'back') === box.size[0] > box.size[2]);
  return along.length ? along : on;
}

/** The names of the room's pieces that are not drawn for a lens at a place: the rule above. Names as the plan gives them. */
export function openedFor(plan: RoomPlan, eye: V3): string[] {
  const sides = sidesBehind(plan, eye);
  if (!sides.length) return [];
  const names = new Set<string>();
  for (const side of sides) {
    if (side === 'ceiling') { names.add('ceiling'); continue; }
    for (const p of wallPieces(plan)) if (p.name.startsWith(`${side} wall`)) names.add(p.name);
    for (const o of plan.openings) if (o.wall === side) names.add(`${o.name} view`);
    for (const b of plan.boxes) {
      if (b.flat) continue;
      // A thing goes with the wall it backs onto.
      if (backsOnto(b).includes(side)) names.add(b.name);
    }
  }
  return [...names];
}

/**
 * The pieces not drawn for a still camera that is not the film's (the card's loop, a still with a camera of its own):
 * the walls of each side the lens stands behind, with the views through their openings, and the ceiling when the lens
 * stands above it. It is the film's own rule (`openedFor`) with every thing of the plan kept: no piece of furniture
 * is left out for such a camera, also not one that stands against an opened wall. A lens inside the room opens nothing.
 */
export function wallsOpenedFor(plan: RoomPlan, eye: V3): string[] {
  const things = new Set(plan.boxes.map((b) => b.name));
  return openedFor(plan, eye).filter((n) => !things.has(n));
}

/** Whether the straight line between two points of the plan passes through a box. */
function crosses(a: V3, b: V3, box: Box): boolean {
  let t0 = 0, t1 = 1;
  for (let i = 0; i < 3; i++) {
    const d = b[i]! - a[i]!;
    if (Math.abs(d) < 1e-12) {
      if (a[i]! < box.lo[i]! || a[i]! > box.hi[i]!) return false;
      continue;
    }
    let u0 = (box.lo[i]! - a[i]!) / d, u1 = (box.hi[i]! - a[i]!) / d;
    if (u0 > u1) [u0, u1] = [u1, u0];
    t0 = Math.max(t0, u0); t1 = Math.min(t1, u1);
    if (t0 > t1) return false;
  }
  return true;
}

/**
 * The room's pieces on the straight line from the lens to a point it looks at, both in the world: walls, floor,
 * ceiling and the things of the plan, by name. Flat things on the floor and what a switch hides are left out.
 */
export function between(plan: RoomPlan, eye: V3, aim: V3, switches: readonly [boolean, boolean] = [true, true]): string[] {
  const a = inPlan(plan, eye), b = inPlan(plan, aim);
  const out: string[] = [];
  for (const p of wallPieces(plan)) if (crosses(a, b, boxOf(p.name, p.size, p.at))) out.push(p.name);
  for (const x of plan.boxes) {
    if (x.flat || (x.onSwitch !== undefined && !switches[x.onSwitch])) continue;
    if (crosses(a, b, boxOf(x.name, x.size, x.at))) out.push(x.name);
  }
  return out;
}

/**
 * Everything of the room the film leaves out of a frame: what `openedFor` gives for the lens, and, in a shot that looks
 * at one small thing from close by, each thing of the plan (not a wall, the floor or the ceiling) that lies on the line
 * from the lens to that thing or to the point the lens looks at. `subject` is null in any other shot. STAND-IN rule,
 * as the walls: the real room settles where its things stand.
 */
export function hiddenFor(plan: RoomPlan, eye: V3, aim: V3, subject: V3 | null, switches: readonly [boolean, boolean] = [true, true]): string[] {
  const out = openedFor(plan, eye);
  if (!subject) return out;
  const things = new Set(plan.boxes.map((x) => x.name));
  for (const n of [...between(plan, eye, subject, switches), ...between(plan, eye, aim, switches)]) {
    if (things.has(n) && !out.includes(n)) out.push(n);
  }
  return out;
}

export interface WallLine {
  shot: string;
  room: string;
  /** For each side the lens stands behind in this shot: the film frames, as runs from a first to a last frame. */
  behind: { side: RoomSide; frames: [number, number][] }[];
  /** The frames in which the lens is past the open front. */
  front: [number, number][];
  /** What the rule takes out, in any frame of the shot. */
  opened: string[];
  /** Things of the room taken out because they stand between the lens and the subject of a macro shot, with the frames. */
  macro: { name: string; frames: [number, number][] }[];
  /** What lies between the lens and the point the shot looks at and is not taken out, with its frames. */
  left: { name: string; frames: [number, number][] }[];
}

/** A list of frames as runs. */
export function runs(frames: readonly number[]): [number, number][] {
  const out: [number, number][] = [];
  for (const f of frames) {
    const last = out[out.length - 1];
    if (last && f === last[1] + 1) last[1] = f; else out.push([f, f]);
  }
  return out;
}
