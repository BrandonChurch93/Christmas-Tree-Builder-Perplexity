// The study scene: a part alone on a dark grey ground, with its camera and its light fixed here, so a picture of it
// can be set beside a studio picture of the real thing (references/approved T1c and T1). Opened with ?scene=study.
//   ?study=spray   one spray of the Fraser fir, seen from above its flat side (beside T1c). The default.
//   ?study=shoot.above.far   one shoot under one lamp (above, side, behind; none measures its cover alone on a
//                  grey ground), drawn as a far shoot (far) or with its real needles (near).
//                  A fourth word, slant, points the shoot at the camera, 30 degrees off the line of sight.
//   ?study=tree    the whole bare Fraser fir at 6 ft, framed as T1 frames its tree (beside T1). It follows the look switch as every scene does.
// A still may bring its own camera; left out, the camera below is used. Nothing here moves with time.
import * as THREE from 'three';
import { lookSettings } from '../../core/lookSettings';
import { buildTwigs } from '../tree/fraser';
import { growTree, TWIG_FLOATS } from '../tree/grow';
import { buildTree } from '../tree/build';

export type StudyOf = 'spray' | 'tree' | 'far' | 'shoot';

interface StudyCamera {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  aperture: number;
  focus?: number;
}

/** The camera of each study: where it stands, what it looks at, its lens. */
const CAMERAS: Record<StudyOf, StudyCamera> = {
  // At the scale of T1c: the picture is about fourteen needle lengths wide, as T1c is by its own needles.
  spray: { position: [-0.045, 0.34, 0.08], target: [-0.045, 0, -0.004], fov: 30, aperture: 0 },
  far: { position: [-0.045, 0.17, 0.04], target: [-0.045, 0, -0.002], fov: 30, aperture: 0 },
  // As T1 is framed: the tip of the leader and the lowest needles stand about where T1's do.
  tree: { position: [0, 1.04, 4.35], target: [0, 0.856, 0], fov: 30, aperture: 0 },
  shoot: { position: [...lookSettings.shootStudy.camera.position], target: [0, 0, 0], fov: lookSettings.shootStudy.camera.fov, aperture: 0 },
};

/** The ground the part is seen against, and the floor under the whole tree (linear light). */
const GROUND = new THREE.Color(0.028, 0.03, 0.034);
const FLOOR = new THREE.Color(0.02, 0.022, 0.025);

/**
 * The spray: a stem that comes in from the left and its end twig, which parts into three shoots, flat as a fir
 * spray is. Each line is one twig: where it starts (metres), the way it points, its length.
 */
const SPRAY: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [-0.23, 0, 0.002, 1, 0.01, -0.02, 0.115],
  [-0.115, 0.001, 0, 1, 0.02, 0.03, 0.115],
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
  const words = (asked ?? '').split('.');
  const of: StudyOf = asked === 'tree' ? 'tree' : asked === 'far' ? 'far' : words[0] === 'shoot' ? 'shoot' : 'spray';
  const scene = new THREE.Scene();
  scene.background = GROUND.clone();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.02, 60);
  const disposables: { dispose(): void }[] = [];
  let triangles = 0;
  let standIns: readonly string[] = [];

  if (of === 'shoot') {
    // One shoot along the picture, its flat side up, the camera half way between above it and beside it.
    const S = lookSettings.shootStudy;
    const length = lookSettings.fraser.shootLength;
    // A fourth word, slant, turns the shoot to point at the camera, 30 degrees off the line of sight, so it is
    // seen half as long: the test of a far shoot seen along its length.
    const slant = words[3] === 'slant';
    const dir = slant ? [0.5, 0.6124, 0.6124] : [1, 0, 0];
    const twigs = new Float32Array([(-length / 2) * dir[0]!, (-length / 2) * dir[1]!, (-length / 2) * dir[2]!, dir[0]!, dir[1]!, dir[2]!, length]);
    const lamp = words[1] === 'above' || words[1] === 'side' || words[1] === 'behind' ? S.lamps[words[1]] : null;
    const none: [number, number, number] = [0, 0, 0];
    const base = lookSettings.roomLight.study;
    const light = {
      skyUp: lamp ? S.sky : none,
      skyDown: lamp ? S.sky : none,
      lights: base.lights.map((l, i) => ({ ...l, at: i === 0 && lamp ? lamp : l.at, colour: i === 0 && lamp ? S.lamp : none })),
    } as unknown as typeof base;
    if (!lamp) scene.background = new THREE.Color(...S.coverGround);
    const shoot = buildTwigs(twigs, () => 1, lookSettings.fraser.modelSeed, light, false);
    shoot.setAllFar(words[2] !== 'near');
    shoot.setAllNear(words[2] === 'near');
    scene.add(shoot.mesh);
    disposables.push(shoot);
    triangles = Math.round(shoot.perTwig[0]);
  } else if (of !== 'tree') {
    const twigs = new Float32Array(SPRAY.length * TWIG_FLOATS);
    SPRAY.forEach((t, i) => {
      const n = Math.sqrt(t[3] * t[3] + t[4] * t[4] + t[5] * t[5]);
      twigs.set([t[0], t[1], t[2], t[3] / n, t[4] / n, t[5] / n, t[6]], i * TWIG_FLOATS);
    });
    const spray = buildTwigs(twigs, () => 1, lookSettings.fraser.modelSeed, lookSettings.roomLight.study, false);
    // The far study: the same spray under the same light, every twig drawn as a far shoot.
    spray.setAllFar(of === 'far');
    scene.add(spray.mesh);
    disposables.push(spray);
    triangles = Math.round(spray.perTwig[0] * SPRAY.length);
  } else {
    const grown = growTree('fraser', 6, seed);
    // The whole tree is photographed at its own exposure, as T1 is: the same lights, each this much stronger.
    const base = lookSettings.roomLight.study;
    const gain = lookSettings.studyTreeGain;
    const more = (c: readonly [number, number, number]): [number, number, number] => [c[0] * gain, c[1] * gain, c[2] * gain];
    const tree = buildTree(grown, { ...base, skyUp: more(base.skyUp), skyDown: more(base.skyDown), lights: base.lights.map((l) => ({ ...l, colour: more(l.colour) })) } as unknown as typeof base);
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
