// What the stand-in room and the real room share: the room's turn about the trunk and finding a piece by its plan name.
import * as THREE from 'three';
import { cos, sin } from '../../core/exact';
import { roomTurn, type RoomPlan } from './plan';

/** Turns a room's group about the trunk by the plan's turn. A plan with no turn leaves the group untouched. */
export function turnGroup(group: THREE.Group, plan: RoomPlan): void {
  const { angle } = roomTurn(plan);
  if (angle !== 0) group.quaternion.set(0, sin(angle / 2), 0, cos(angle / 2));
}

/** The pieces of a room's group under a plan name: one, a list, or null. The stand-in's mark after the name counts. */
export function piecesOf(group: THREE.Group, name: string): THREE.Object3D | THREE.Object3D[] | null {
  const found: THREE.Object3D[] = [];
  for (const child of group.children) if (child.name === `${name} (stand-in)` || child.name === name) found.push(child);
  if (found.length === 0) return null;
  return found.length === 1 ? found[0]! : found;
}
