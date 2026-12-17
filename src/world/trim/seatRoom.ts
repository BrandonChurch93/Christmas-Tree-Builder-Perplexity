// The floor a room leaves free about the trunk (decision (1042), point 4): how far from the trunk the cloth may be
// drawn out along each bearing before it meets a thing that stands on the room's floor (an armchair, a bench).
// The rooms keep such things only a little past the gifts (src/scenes/clearance.ts), so a cloth drawn out before
// the gifts has to know them: it stops short of each, softly, and lies as asked everywhere else. A thing that lies
// flat (a rug) is no bound: the cloth may lie under it. The room's plan is read here and never changed.
import type * as THREE from 'three';
import * as exact from '../../core/exact';
import { ROOM_PLANS, inPlan, type RoomPlan } from '../rooms/plan';
import { trimSettings } from './trimSettings';

const TAU = Math.PI * 2;

/** A room's free floor: for each of `reach.length` even bearings from 0 (the world's +z), how far the cloth may go. */
export interface FreeFloor {
  readonly room: string;
  readonly reach: Float64Array;
}

function freeOf(plan: RoomPlan): Float64Array {
  const F = trimSettings.skirt.seat.room;
  const [tx, , tz] = inPlan(plan, [0, 0, 0]);
  // What stands on the floor: not the snow, not a lying thing, nothing that begins over the cloth's highest wave,
  // and not what the trunk itself stands on.
  const stands = plan.boxes.filter(
    (b) =>
      b.name !== 'snowfall' &&
      !b.flat &&
      b.at[1] - b.size[1] / 2 <= 0.05 &&
      !(Math.abs(tx - b.at[0]) < b.size[0] / 2 && Math.abs(tz - b.at[2]) < b.size[2] / 2),
  );
  const n = F.bearings;
  const first = new Float64Array(n).fill(F.far);
  for (let k = 0; k < n; k += 1) {
    const angle = (k / n) * TAU;
    const sin = exact.sin(angle);
    const cos = exact.cos(angle);
    for (let r = F.from; r < F.far && first[k] === F.far; r += F.step) {
      const [px, , pz] = inPlan(plan, [sin * r, 0, cos * r]);
      for (const b of stands) {
        if (Math.abs(px - b.at[0]) <= b.size[0] / 2 && Math.abs(pz - b.at[2]) <= b.size[2] / 2) {
          first[k] = Math.max(0, r - F.step - F.off);
          break;
        }
      }
    }
  }
  // The least over `wide` bearings to either side, then the mean over one fewer: soft, and never past the least
  // of a bearing and its two neighbours, so the reading between two bearings holds as well.
  const least = new Float64Array(n);
  for (let k = 0; k < n; k += 1) {
    let low: number = F.far;
    for (let j = -F.wide; j <= F.wide; j += 1) low = Math.min(low, first[(k + j + n) % n]!);
    least[k] = low;
  }
  const reach = new Float64Array(n);
  for (let k = 0; k < n; k += 1) {
    let sum = 0;
    for (let j = 1 - F.wide; j <= F.wide - 1; j += 1) sum += least[(k + j + n) % n]!;
    reach[k] = sum / (2 * F.wide - 1);
  }
  return reach;
}

const made = new Map<string, FreeFloor>();

/** The free floor of a room by its name; null for a name that is no room (the cloth is then drawn as asked). */
export function freeFloor(room: string): FreeFloor | null {
  const plan = ROOM_PLANS[room];
  if (!plan) return null;
  let free = made.get(room);
  if (!free) {
    free = { room, reach: freeOf(plan) };
    made.set(room, free);
  }
  return free;
}

/** How far the cloth may go at an angle: between two bearings, the share of each. */
export function freeAt(free: FreeFloor, angle: number): number {
  const n = free.reach.length;
  const turn = angle / TAU;
  const u = (turn - Math.floor(turn)) * n;
  const i = Math.floor(u) % n;
  const f = u - Math.floor(u);
  return free.reach[i]! * (1 - f) + free.reach[(i + 1) % n]! * f;
}

/** The name of the room a piece stands in: the room's group as the scene holds it (userData.room); '' with none. */
export function roomAbout(piece: THREE.Object3D): string {
  let root = piece;
  while (root.parent) root = root.parent;
  for (const child of root.children) {
    const u = child.userData as { part?: unknown; room?: unknown };
    if (u.part === 'room' && typeof u.room === 'string') return u.room;
  }
  return '';
}
