// The tree's stand in the scene (the lead's row 42): where the scene draws no base, the foot of a bare tree is not
// left open: the look's stand is drawn under it (src/world/tree/stand.ts, standForTree). Only with the Fraser fir's
// look switch on; with it off the picture is what it was. The stand is the look's own shape and paint, not a
// stand-in. It stands on the floor where the tree stands and does not turn with it, as a base does not.
import * as THREE from 'three';
import { lookOn } from '../core/lookSettings';
import type { GrownTree } from '../world/tree/grow';
import { standForTree } from '../world/tree/stand';
import type { StandInPart } from '../world/trim/standin';

export interface SceneStand extends StandInPart {
  /** How far the feet reach from the trunk and how high the cup's rim stands, in metres: the look's own numbers. */
  reach: number;
  height: number;
}

/** True when the scene draws the stand: no base is drawn and the fir's look switch is on. */
export function standShown(base: unknown): boolean {
  return base === null && lookOn('fraser');
}

/**
 * The stand of this tree as a part of the scene.
 *
 * STOPGAP (the lead's ruling of 11:32 PM MT): the scene has no lamps of its own, so the look's paint would be drawn
 * black. Until the look gives a stand that takes the scene's light as the fir does, the paint is lit from this file:
 * its own colour times the level the floor's parts take, as a base is. The lines marked STOPGAP below come out when
 * that stand lands.
 */
export function buildSceneStand(tree: Pick<GrownTree, 'limbs'>): SceneStand {
  const stand = standForTree(tree);
  const group = new THREE.Group();
  group.name = 'tree stand';
  group.userData = { part: 'stand' };
  group.add(stand.mesh);
  // STOPGAP: the paint is kept so the level can be laid on it as a glow of its own colour.
  const material = stand.mesh.material as THREE.MeshStandardMaterial;
  const paint = material.color.clone();
  return {
    group,
    triangles: stand.triangles,
    meshes: 1,
    reach: stand.reach,
    height: stand.height,
    setLevel(level: number) {
      // STOPGAP: no lamp reaches the stand, so it glows at its paint times the floor's level.
      material.emissive.copy(paint).multiplyScalar(Math.min(1, Math.max(0, level)));
    },
    dispose() {
      stand.dispose();
    },
  };
}
