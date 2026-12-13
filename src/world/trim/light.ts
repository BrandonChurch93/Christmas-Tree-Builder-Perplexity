// The light on a real trimming that stands on the floor: the room's sky and four lamps as the fir has them
// (lookSettings.roomLight), less where the crown's shade hides them (shadeOf in ../tree/fraser.ts), and the bulbs
// of the tree by the pool's names (../lights/pool.ts, row 95). A trimming on the floor does not turn with the tree,
// so a place is taken into the tree's frame before the shade and the pool are read: the scene keeps the turning
// group under the name TURNED (src/scenes/blockout.ts), and tests/trim-reach.test.ts fails if that name moves.
import * as THREE from 'three';
import { lookSettings } from '../../core/lookSettings';
import { BULB_POOL_GLSL, emptyPool, poolOf, type TreePool } from '../lights/pool';
import { shadeOf, shadeTextures, type NeedleLight } from '../tree/fraser';
import type { GrownTree } from '../tree/grow';
import { trimSettings } from './trimSettings';

/** The name the scene gives the group that turns with the tree. */
export const TURNED = 'turned with the tree';

/** The shader piece. `trimRoom` is the room's light on a face, `trimBulbs` the bulbs' light on it. */
export const TRIM_LIGHT_GLSL = /* glsl */ `
${BULB_POOL_GLSL}
uniform sampler3D tLit;
uniform sampler3D tSky;
uniform vec3 uShadeMin;
uniform vec3 uShadeSize;
uniform vec3 uSkyUp;
uniform vec3 uSkyDown;
uniform vec3 uLightAt[4];
uniform vec3 uLightColour[4];
uniform mat4 uToTree; // from the room's frame into the turning tree's
uniform float uLevel;
uniform vec3 uTrimShade; // how far a lamp's light comes round, what the shade leaves of the sky and of a lamp
uniform vec4 uTrimBulbs; // the first height read, the step to the next, one over the fall squared, the share
uniform int uTrimSteps;
uniform float uTrimShare; // how much of the fir's rig a piece on the floor takes
vec3 trimRoom(vec3 world, vec3 n) {
  vec3 own = (uToTree * vec4(world, 1.0)).xyz;
  vec3 box = (own - uShadeMin) / uShadeSize;
  vec4 lit = texture(tLit, box);
  vec3 light = mix(uSkyDown, uSkyUp, n.y * 0.5 + 0.5) * mix(uTrimShade.y, 1.0, texture(tSky, box).r);
  for (int i = 0; i < 4; i += 1) {
    vec3 toLight = uLightAt[i] - world;
    float dd = dot(toLight, toLight);
    float facing = max((dot(n, toLight) * inversesqrt(max(dd, 1e-8)) + uTrimShade.x) / (1.0 + uTrimShade.x), 0.0);
    light += uLightColour[i] / max(dd, 0.09) * facing * mix(uTrimShade.z, 1.0, lit[i]);
  }
  return light * (uLevel * uTrimShare);
}
vec3 trimBulbs(vec3 world, vec3 n) {
  vec3 own = (uToTree * vec4(world, 1.0)).xyz;
  vec3 turned = mat3(uToTree) * n;
  vec4 to[4];
  vec3 light[4];
  vec3 sum = vec3(0.0);
  int count = bulbsAt(own, to, light);
  for (int i = 0; i < 4; i += 1) {
    if (i >= count) break;
    sum += light[i] * max(dot(turned, to[i].xyz) * 0.5 + 0.5, 0.0);
  }
  // The bulbs over the place, too far to be read one by one: the tree's far light at a few heights over it.
  vec3 over = bulbFarAt(own);
  for (int k = 0; k < 6; k += 1) {
    if (k >= uTrimSteps) break;
    float h = uTrimBulbs.x + float(k) * uTrimBulbs.y;
    over += bulbFarAt(own + vec3(0.0, h, 0.0)) / (1.0 + h * h * uTrimBulbs.z);
  }
  return sum + over * (uTrimBulbs.w * max(turned.y * 0.5 + 0.5, 0.0));
}`;

/** The light of one tree for the trimmings at its foot. */
export interface TrimLight {
  uniforms: Record<string, THREE.IUniform>;
  /** How bright the room's light is drawn: the scene's level number. */
  setLevel(level: number): void;
  /** Brings the bulbs and the tree's turn up to this frame. Called before a trimming is drawn. */
  before(scene: THREE.Object3D): void;
  dispose(): void;
}

/** True for a tree as it is grown: one with twigs, whose crown may have a shade and whose bulbs a pool. */
export function isGrown(tree: object): tree is GrownTree {
  return 'twigs' in tree && 'hangs' in tree;
}

export function trimLight(tree: object, light: NeedleLight = lookSettings.roomLight.living): TrimLight {
  const L = trimSettings.light;
  const grown = isGrown(tree) ? tree : null;
  const found = grown ? shadeOf(grown) : undefined;
  // The crown's shade is the needles' own when they were built for this tree; without them nothing is shaded.
  const own = found ? null : shadeTextures();
  const shade = found ?? own!;
  const lone: TreePool | null = grown ? null : emptyPool();
  const pool = grown ? poolOf(grown) : lone!;
  const toTree = new THREE.Matrix4();
  const level = { value: 1 };
  const uniforms: Record<string, THREE.IUniform> = {
    ...pool.uniforms,
    tLit: { value: shade.lit },
    tSky: { value: shade.sky },
    uShadeMin: { value: shade.min },
    uShadeSize: { value: shade.size },
    uSkyUp: { value: new THREE.Vector3(...light.skyUp) },
    uSkyDown: { value: new THREE.Vector3(...light.skyDown) },
    uLightAt: { value: light.lights.map((l) => new THREE.Vector3(l.at[0], l.at[1], l.at[2])) },
    uLightColour: { value: light.lights.map((l) => new THREE.Vector3(l.colour[0], l.colour[1], l.colour[2])) },
    uToTree: { value: toTree },
    uLevel: level,
    uTrimShade: { value: new THREE.Vector3(L.wrap, L.shadeLeast[0], L.shadeLeast[1]) },
    uTrimBulbs: { value: new THREE.Vector4(L.bulbs.from, L.bulbs.step, 1 / (L.bulbs.fall * L.bulbs.fall), L.bulbs.share) },
    uTrimSteps: { value: Math.min(6, L.bulbs.steps) },
    uTrimShare: { value: L.share },
  };
  let turned: THREE.Object3D | null = null;
  let root: THREE.Object3D | null = null;
  return {
    uniforms,
    setLevel(to) {
      level.value = to;
    },
    before(scene) {
      pool.sync();
      if (root !== scene || (turned !== null && turned.parent === null)) {
        root = scene;
        turned = scene.getObjectByName(TURNED) ?? null;
      }
      if (turned) toTree.copy(turned.matrixWorld).invert();
      else toTree.identity();
    },
    dispose() {
      own?.lit.dispose();
      own?.sky.dispose();
      lone?.dispose();
    },
  };
}
