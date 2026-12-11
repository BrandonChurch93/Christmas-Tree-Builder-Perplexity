// The tree a scene draws. One call for every species and every state of the build: the stand-in tree, with each real
// part taking its stand-in's place as the look settings switch it on (src/core/lookSettings.ts).
// Today the one real part is the Fraser fir's twigs (./fraser.ts), off by default.
import type * as THREE from 'three';
import { lookSettings } from '../../core/lookSettings';
import { buildFraserTwigs, type NeedleLight } from './fraser';
import type { GrownTree } from './grow';
import { buildStandInTree, type StandInTree } from './standin';

/**
 * The whole tree, behind the same shape the stand-in has. With every switch off it is the stand-in itself, untouched.
 * With the Fraser fir switched on, the stand-in's blades give way to real needles; the limbs are still the stand-in's,
 * so the group stays flagged as a stand-in. `light` is the light the real needles stand in: the living room's unless said.
 */
export function buildTree(tree: GrownTree, light: NeedleLight = lookSettings.roomLight.living): StandInTree {
  const standIn = buildStandInTree(tree);
  if (!(tree.species === 'fraser' && lookSettings.fraser.real)) return standIn;
  const blades = standIn.group.getObjectByName('tree twigs (stand-in)') as THREE.Mesh | undefined;
  const bladeTriangles = blades ? (blades.geometry.index?.count ?? 0) / 3 : 0;
  if (blades) standIn.group.remove(blades);
  const real = buildFraserTwigs(tree, lookSettings.fraser.modelSeed, light);
  standIn.group.add(real.mesh);
  standIn.setLevel(lookSettings.fraser.limbShade);
  return {
    group: standIn.group,
    triangles: standIn.triangles - bladeTriangles + real.trianglesFar,
    setLevel(level) {
      // The limbs are still the stand-in's, drawn without light: inside the real crown they stand in its shade.
      standIn.setLevel(level * lookSettings.fraser.limbShade);
      real.setLevel(level);
    },
    dispose() {
      standIn.dispose();
      real.dispose();
    },
  };
}
