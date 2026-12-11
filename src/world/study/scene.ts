// The study scene: a part alone on a dark grey ground, with its camera and its light fixed here, so a picture of it
// can be set beside a studio picture of the real thing (references/approved T1c and T1). Opened with ?scene=study.
//   ?study=spray   one spray of the Fraser fir, seen from above its flat side (beside T1c). The default.
//   ?study=tree    the whole bare Fraser fir at 7.5 ft (beside T1). It follows the look switch as every scene does.
// A still may bring its own camera; left out, the camera below is used. Nothing here moves with time.
import * as THREE from 'three';
import { lookSettings } from '../../core/lookSettings';
import { buildTwigs } from '../tree/fraser';
import { growTree, TWIG_FLOATS } from '../tree/grow';
import { buildTree } from '../tree/build';

export type StudyOf = 'spray' | 'tree';

interface StudyCamera {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  aperture: number;
  focus?: number;
}

/** The camera of each study: where it stands, what it looks at, its lens. */
const CAMERAS: Record<StudyOf, StudyCamera> = {
  spray: { position: [-0.06, 0.35, 0.08], target: [-0.06, 0, -0.005], fov: 30, aperture: 0 },
  tree: { position: [0, 1.25, 6.0], target: [0, 1.0, 0], fov: 30, aperture: 0 },
};

/** The ground the part is seen against, and the floor under the whole tree (linear light). */
const GROUND = new THREE.Color(0.028, 0.03, 0.034);
const FLOOR = new THREE.Color(0.02, 0.022, 0.025);

/**
 * The spray: a branch end that comes in from the left and parts into three shoots, flat as a fir spray is.
 * Each line is one twig: where it starts (metres), the way it points, its length.
 */
const SPRAY: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [-0.3, 0, 0.012, 1, 0.02, -0.03, 0.09],
  [-0.215, 0.002, 0.009, 1, 0.01, -0.05, 0.09],
  [-0.13, 0.003, 0.005, 1, 0, -0.04, 0.09],
  [-0.045, 0.003, 0.001, 1, 0.03, 0.02, 0.1],
  [-0.05, 0.003, 0, 0.74, 0.05, -0.67, 0.105],
  [-0.045, 0.003, 0.002, 0.72, 0.02, 0.69, 0.1],
  [0.05, 0.006, 0.003, 1, 0.02, 0.1, 0.085],
];

export interface StudyScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  counts: { triangles: number };
  standIns: readonly string[];
  fixedCamera: StudyCamera | null;
  setTime(seconds: number): void;
  lens(): { aperture: number; focus: number };
  dispose(): void;
}

export function createStudy(seed: number, asked: string | null): StudyScene {
  const of: StudyOf = asked === 'tree' ? 'tree' : 'spray';
  const scene = new THREE.Scene();
  scene.background = GROUND.clone();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.02, 60);
  const disposables: { dispose(): void }[] = [];
  let triangles = 0;
  let standIns: readonly string[] = [];

  if (of === 'spray') {
    const twigs = new Float32Array(SPRAY.length * TWIG_FLOATS);
    SPRAY.forEach((t, i) => {
      const n = Math.sqrt(t[3] * t[3] + t[4] * t[4] + t[5] * t[5]);
      twigs.set([t[0], t[1], t[2], t[3] / n, t[4] / n, t[5] / n, t[6]], i * TWIG_FLOATS);
    });
    const spray = buildTwigs(twigs, () => 1, lookSettings.fraser.modelSeed, lookSettings.roomLight.study, false);
    scene.add(spray.mesh);
    disposables.push(spray);
    triangles = Math.round(spray.perTwig[0] * SPRAY.length);
  } else {
    const grown = growTree('fraser', 7.5, seed);
    const tree = buildTree(grown, lookSettings.roomLight.study);
    scene.add(tree.group);
    disposables.push(tree);
    triangles = tree.triangles;
    standIns = ['tree limbs (stand-in)'];
    const floorGeometry = new THREE.CircleGeometry(9, 48);
    const floorMaterial = new THREE.MeshBasicMaterial({ color: FLOOR });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    disposables.push(floorGeometry, floorMaterial);
    triangles += 48;
  }

  const target = new THREE.Vector3();
  let focus = 1;
  const api: StudyScene = {
    scene,
    camera,
    counts: { triangles },
    standIns,
    fixedCamera: null,
    setTime() {
      const c = api.fixedCamera ?? CAMERAS[of];
      camera.position.set(...c.position);
      target.set(...c.target);
      camera.fov = c.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(target);
      camera.updateMatrixWorld();
      focus = c.focus ?? camera.position.distanceTo(target);
    },
    lens() {
      return { aperture: (api.fixedCamera ?? CAMERAS[of]).aperture, focus };
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
  api.setTime(0);
  return api;
}
