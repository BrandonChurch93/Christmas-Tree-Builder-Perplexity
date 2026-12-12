// STAND-IN. The stand under a bare stand-in tree (the lead's ruling of 11:32 PM MT): with the Fraser fir's look
// switch off the scene draws no look's stand, and a tree with no base would end in a bare trunk on the floor. So a
// plain stand is drawn under it: one drum of the size the trimmings already keep for the stand (STAND in
// src/world/trim/standin.ts), unlit and shaded as every stand-in is. With the switch on the look's own stand is drawn
// instead (./stand.ts) and this one is not. It stands on the floor and does not turn with the tree.
import * as THREE from 'three';
import { lookOn } from '../core/lookSettings';
import { shadedStandIn, trianglesOf } from '../world/standinShade';
import { STAND } from '../world/trim/standin';
import type { SceneStand } from './stand';

/** The part of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['scene-bare-stand'] as const;

/** STAND-IN: the colour of the stand of Film Draft 02 (references/drafts/film-draft-02/src/tree.js, out.stand). */
export const BARE_STAND_COLOUR = 0x3a2a22;
/** STAND-IN: the sides of the drum, as many as a stand-in base has. */
export const BARE_STAND_SIDES = 24;

/** True when the scene draws the plain stand: no base is drawn and the fir's look switch is off. */
export function bareStandShown(base: unknown): boolean {
  return base === null && !lookOn('fraser');
}

/** The plain stand: a drum of STAND's radius and height with its foot on the floor, about the trunk line. */
export function buildBareStand(): SceneStand {
  const group = new THREE.Group();
  group.name = 'tree stand (stand-in)';
  group.userData = { standIn: true, part: 'stand' };
  const geometry = shadedStandIn(new THREE.CylinderGeometry(STAND.radius, STAND.radius, STAND.height, BARE_STAND_SIDES));
  const tint = new THREE.Color(BARE_STAND_COLOUR);
  const c = geometry.getAttribute('color');
  for (let i = 0; i < c.count; i += 1) c.setXYZ(i, c.getX(i) * tint.r, c.getY(i) * tint.g, c.getZ(i) * tint.b);
  const material = new THREE.MeshBasicMaterial({ vertexColors: true });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'tree stand (stand-in)';
  mesh.userData = { standIn: true };
  mesh.position.set(0, STAND.height / 2, 0);
  group.add(mesh);
  return {
    group,
    triangles: trianglesOf(geometry),
    meshes: 1,
    reach: STAND.radius,
    height: STAND.height,
    setLevel(level: number) {
      material.color.setScalar(Math.min(1, Math.max(0, level)));
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
