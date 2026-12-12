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
 * The stand of this tree as a part of the scene. The scene has no lamps of its own, so the paint would be drawn
 * black; it is drawn at its own colour times the level the floor's parts take, as a base is.
 */
export function buildSceneStand(tree: Pick<GrownTree, 'limbs'>): SceneStand {
  const stand = standForTree(tree);
  const group = new THREE.Group();
  group.name = 'tree stand';
  group.userData = { part: 'stand' };
  group.add(stand.mesh);
  const material = stand.mesh.material as THREE.MeshStandardMaterial;
  const paint = material.color.clone();
  return {
    group,
    triangles: stand.triangles,
    meshes: 1,
    reach: stand.reach,
    height: stand.height,
    setLevel(level: number) {
      material.emissive.copy(paint).multiplyScalar(Math.min(1, Math.max(0, level)));
    },
    dispose() {
      stand.dispose();
    },
  };
}
