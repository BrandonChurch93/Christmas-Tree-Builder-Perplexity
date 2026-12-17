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

/**
 * EVERY FIELD THIS FILE READS OF WHAT IS NOT ITS OWN (decision (1066), point 3). The rooms' plan and the scene are
 * read here and never changed. tests/trim-seat-room.test.ts fails by the field's name when one is missing or
 * renamed, so a change in the rooms' plan is heard before the cloth is drawn through an armchair.
 */
export const SEAT_ROOM_READS = {
  /** Of src/world/rooms/plan.ts itself: the plans by the room's name; a place about the trunk in a plan's measure. */
  file: ['ROOM_PLANS', 'inPlan'],
  /** Of a room's plan: the things it holds. */
  plan: ['boxes'],
  /** Of every thing of a plan: its name, its width, height and depth, its centre. */
  box: ['name', 'size', 'at'],
  /** Of a thing that lies flat (a rug), true there; a thing that stands bears none. */
  lying: ['flat'],
  /** A thing's name that is nothing on the floor. */
  names: ['snowfall'],
  /** Of the room's group in the scene, in its userData: 'room' at the first, the room's name at the second. */
  scene: ['part', 'room'],
} as const;

const three = (v: unknown): boolean =>
  Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n));

/** The fields of SEAT_ROOM_READS a plan lacks, each by its name and the thing it is missing on; none for a whole plan. */
export function readsMissing(plan: unknown): string[] {
  const boxes = (plan as { boxes?: unknown } | null)?.boxes;
  if (!Array.isArray(boxes)) return ['boxes'];
  const missing: string[] = [];
  boxes.forEach((box: Record<string, unknown> | null, i) => {
    const called = typeof box?.name === 'string' ? box.name : `thing ${i}`;
    if (typeof box?.name !== 'string') missing.push(`name (${called})`);
    if (!three(box?.size)) missing.push(`size (${called})`);
    if (!three(box?.at)) missing.push(`at (${called})`);
    if (box?.flat !== undefined && typeof box.flat !== 'boolean') missing.push(`flat (${called})`);
  });
  return missing;
}

/** A thing that lies flat on a room's floor, as the plan has it: its middle and half its width and depth, in the plan's measure. */
export interface Lying {
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly halfWidth: number;
  readonly halfDepth: number;
}

/**
 * A room's free floor: for each of `reach.length` even bearings from 0 (the world's +z), how far the cloth may go;
 * and what lies flat on the floor there (`lying`), which is no bound but which the cloth must lie low under.
 */
export interface FreeFloor {
  readonly room: string;
  readonly reach: Float64Array;
  readonly lying: readonly Lying[];
}

/** What lies flat on a plan's floor: not the snow, nothing that begins over the cloth's highest wave, and not what the trunk itself stands on. */
function lyingOf(plan: RoomPlan): Lying[] {
  const [tx, , tz] = inPlan(plan, [0, 0, 0]);
  return plan.boxes
    .filter(
      (b) =>
        b.name !== 'snowfall' &&
        b.flat === true &&
        b.at[1] - b.size[1] / 2 <= 0.05 &&
        !(Math.abs(tx - b.at[0]) < b.size[0] / 2 && Math.abs(tz - b.at[2]) < b.size[2] / 2),
    )
    .map((b) => ({ name: b.name, x: b.at[0], z: b.at[2], halfWidth: b.size[0] / 2, halfDepth: b.size[2] / 2 }));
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

/** The free floor of a room by its name; null for a name that is no room or a plan not whole (the cloth is then drawn as asked). */
export function freeFloor(room: string): FreeFloor | null {
  const plan = ROOM_PLANS[room];
  // A plan that lacks a field read here bounds nothing: the cloth is drawn as asked, and the test tells the field.
  if (!plan || readsMissing(plan).length > 0) return null;
  let free = made.get(room);
  if (!free) {
    free = { room, reach: freeOf(plan), lying: lyingOf(plan) };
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

/**
 * How far a place about the trunk (the world's x and z) lies from the nearest thing that lies flat on the room's
 * floor, by the plan's own box: 0 or less inside it; Infinity where nothing lies.
 */
export function lyingGap(free: FreeFloor, x: number, z: number): number {
  const plan = ROOM_PLANS[free.room];
  if (!plan || free.lying.length === 0) return Infinity;
  const [px, , pz] = inPlan(plan, [x, 0, z]);
  let gap = Infinity;
  for (const b of free.lying) {
    const across = Math.abs(px - b.x) - b.halfWidth;
    const deep = Math.abs(pz - b.z) - b.halfDepth;
    gap = Math.min(gap, across <= 0 && deep <= 0 ? Math.max(across, deep) : exact.hypot(Math.max(across, 0), Math.max(deep, 0)));
  }
  return gap;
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
