// The room as a mirror reads it: the box of its walls, floor and ceiling in the plan's own measure, and the way
// from the scene's measure into the plan's. A mirrored line is followed to where it meets that box, and the
// picture of the room is read toward that place (./balls.ts).
import * as THREE from 'three';
import { inPlan, ROOM_SIZE, SHELL_REACH, type RoomPlan } from '../rooms/plan';

export interface RoomSpace {
  /** What the space is made from: two spaces of one name are the same. */
  name: string;
  /** From the scene's measure into the box's own. */
  toBox: THREE.Matrix4;
  min: readonly [number, number, number];
  max: readonly [number, number, number];
}

const made = new Map<string, RoomSpace>();

/** A room of the plan: its own size, and on past its open front as far as its shell runs. One is kept for each plan. */
export function roomSpace(plan: RoomPlan): RoomSpace {
  const kept = made.get(plan.id);
  if (kept) return kept;
  const o = inPlan(plan, [0, 0, 0]);
  const axis = (v: [number, number, number]): [number, number, number] => {
    const p = inPlan(plan, v);
    return [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
  };
  const [x, y, z] = [axis([1, 0, 0]), axis([0, 1, 0]), axis([0, 0, 1])];
  const toBox = new THREE.Matrix4().set(
    x[0], y[0], z[0], o[0],
    x[1], y[1], z[1], o[1],
    x[2], y[2], z[2], o[2],
    0, 0, 0, 1,
  );
  const space: RoomSpace = { name: `room ${plan.id}`, toBox, min: [0, 0, 0], max: [ROOM_SIZE.width, ROOM_SIZE.height, ROOM_SIZE.depth + SHELL_REACH.front] };
  made.set(plan.id, space);
  return space;
}

/** A plain box about the scene's own middle, for a study: so wide, so high over the floor and under it, so deep. */
export function boxSpace(name: string, min: readonly [number, number, number], max: readonly [number, number, number]): RoomSpace {
  return { name, toBox: new THREE.Matrix4(), min, max };
}
