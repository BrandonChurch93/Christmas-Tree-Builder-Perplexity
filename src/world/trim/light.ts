// The light on a real trimming that stands on the floor: the room's sky and four lamps as the fir has them
// (lookSettings.roomLight), less where the crown's shade hides them (shadeOf in ../tree/fraser.ts), and the bulbs
// of the tree by the pool's names (../lights/pool.ts, row 95). A trimming on the floor does not turn with the tree,
// so a place is taken into the tree's frame before the shade and the pool are read. The scene hands the tree's turn
// by name (setTurn, kit/REQUESTS.md row 106). A scene that does not yet hand it keeps the turning group under the
// name TURNED (src/scenes/blockout.ts), and until the first setTurn the group is found by that name;
// tests/trim-reach.test.ts fails if that name moves while the scene still has no setTurn.
import * as THREE from 'three';
import type { LevelName } from '../../core/config';
import * as exact from '../../core/exact';
import { lookSettings } from '../../core/lookSettings';
import { BULB_POOL_GLSL, emptyPool, poolOf, type TreePool } from '../lights/pool';
import { shadeOf, shadeTextures, type NeedleLight } from '../tree/fraser';
import type { GrownTree } from '../tree/grow';
import { trimSettings } from './trimSettings';
import { flatsOf } from './skirt';
import type { PackedGift } from './packing';
import type { Gift } from './standin';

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
uniform float uLampUp[4]; // how many times the level each lamp is drawn at: 1, but for the fire while the room is darker than the fire is
uniform vec3 uTrimShade; // how far a lamp's light comes round, what the shade leaves of the sky and of a lamp
uniform vec4 uTrimBulbs; // the first height read, the step to the next, one over the fall squared, the share
uniform int uTrimSteps;
uniform vec3 uTrimLean; // how far out the line the bulbs are read along leans by the trunk, and the two distances it eases to straight up between
uniform float uTrimShare; // how much of the fir's rig a piece on the floor takes
uniform float uTrimLamps; // what of that the lamps keep; the sky keeps it whole
uniform vec3 uTrimCrown; // what the crown's shade leaves by the trunk, and the two distances from the trunk it eases between
// The shade of the crown on the floor under it: darkest by the trunk, easing out to the drip line of the lowest
// boughs, with no edge at either end.
float crownShade(vec3 own) {
  if (uTrimCrown.z <= uTrimCrown.y) return 1.0;
  return mix(uTrimCrown.x, 1.0, smoothstep(uTrimCrown.y, uTrimCrown.z, length(own.xz)));
}
vec3 trimRoom(vec3 world, vec3 n) {
  vec3 own = (uToTree * vec4(world, 1.0)).xyz;
  vec3 box = (own - uShadeMin) / uShadeSize;
  vec4 lit = texture(tLit, box);
  vec3 light = mix(uSkyDown, uSkyUp, n.y * 0.5 + 0.5) * mix(uTrimShade.y, 1.0, texture(tSky, box).r);
  for (int i = 0; i < 4; i += 1) {
    vec3 toLight = uLightAt[i] - world;
    float dd = dot(toLight, toLight);
    float facing = max((dot(n, toLight) * inversesqrt(max(dd, 1e-8)) + uTrimShade.x) / (1.0 + uTrimShade.x), 0.0);
    light += uLightColour[i] / max(dd, 0.09) * facing * (uTrimLamps * mix(uTrimShade.z, 1.0, lit[i]) * uLampUp[i]);
  }
  return light * (uLevel * uTrimShare * crownShade(own));
}
// The sheen of a thing with threads that run one way (a satin ribbon): bright where the thread lies across the
// line halfway between the lamp and the eye. The last number is how narrow the sheen is the other way, across the
// threads: at nothing it is as wide as the face, as a single thread's is; a woven face's is narrower, so a face
// that turns a little aside across its threads is brighter or duller along its whole length.
vec3 trimSheen(vec3 world, vec3 n, vec3 thread, vec3 view, float tight, float across) {
  vec3 side = normalize(cross(n, thread));
  vec3 own = (uToTree * vec4(world, 1.0)).xyz;
  vec4 lit = texture(tLit, (own - uShadeMin) / uShadeSize);
  vec3 light = vec3(0.0);
  for (int i = 0; i < 4; i += 1) {
    vec3 toLight = uLightAt[i] - world;
    float dd = dot(toLight, toLight);
    vec3 l = toLight * inversesqrt(max(dd, 1e-8));
    vec3 half_ = normalize(l + view);
    float along = dot(thread, half_);
    float aside = dot(side, half_);
    float facing = max(dot(n, l) * 0.6 + 0.4, 0.0);
    light += uLightColour[i] / max(dd, 0.09) * pow(max(1.0 - along * along, 0.0), tight) * pow(max(1.0 - aside * aside, 1e-4), across) * facing * (mix(uTrimShade.z, 1.0, lit[i]) * uLampUp[i]);
  }
  return light * (uLevel * uTrimShare * uTrimLamps);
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
  // By the trunk the bulbs hang out along the boughs, not straight over the place: the line leans out there.
  float off = length(own.xz);
  vec2 lean = own.xz * (uTrimLean.x * (1.0 - smoothstep(uTrimLean.y, uTrimLean.z, off)) / max(off, 1e-4));
  vec3 over = bulbFarAt(own);
  for (int k = 0; k < 6; k += 1) {
    if (k >= uTrimSteps) break;
    float h = uTrimBulbs.x + float(k) * uTrimBulbs.y;
    over += bulbFarAt(own + vec3(lean.x * h, h, lean.y * h)) / (1.0 + h * h * uTrimBulbs.z);
  }
  return sum + over * (uTrimBulbs.w * max(turned.y * 0.5 + 0.5, 0.0));
}`;

/** The light of one tree for the trimmings at its foot. */
export interface TrimLight {
  uniforms: Record<string, THREE.IUniform>;
  /** How bright the room's light is drawn: the scene's level number. */
  setLevel(level: number): void;
  /**
   * The tree's turn as drawn now, in radians about the up axis (row 106). From the first call the turn is the one
   * told and the scene is not searched for it.
   */
  setTurn(turn: number): void;
  /**
   * The room's light apart from the tree's (row 106): `lamps` the visitor's lamps as a share, `fire` the room's first
   * switch, 1 on and 0 off. While the fire burns its own lamp is drawn no darker than `trimSettings.light.fire`,
   * however low the lamps stand; every other light keeps the one level. The lamps' share is held and not used: the
   * level told by setLevel carries it already. With the fire off, and until this is first called, all is as the level says.
   */
  setRoomLight(light: { lamps: number; fire: number }): void;
  /** Brings the bulbs up to this frame, and the tree's turn where the scene has not told it. Called before a trimming is drawn. */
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
  // The fire's lamp among the room's four, where the rig names one.
  const fireAt = light.lights.findIndex((l) => l.name === 'fire');
  const lampUp = [1, 1, 1, 1];
  let fire = 0;
  const fit = (): void => {
    if (fireAt >= 0) lampUp[fireAt] = level.value > 0 ? Math.max(1, (fire * L.fire) / level.value) : 1;
  };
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
    uLampUp: { value: lampUp },
    uTrimShade: { value: new THREE.Vector3(L.wrap, L.shadeLeast[0], L.shadeLeast[1]) },
    uTrimBulbs: { value: new THREE.Vector4(L.bulbs.from, L.bulbs.step, 1 / (L.bulbs.fall * L.bulbs.fall), L.bulbs.share) },
    uTrimSteps: { value: Math.min(6, L.bulbs.steps) },
    uTrimLean: { value: new THREE.Vector3(L.bulbs.lean.out, L.bulbs.lean.from, L.bulbs.lean.to) },
    uTrimShare: { value: L.share },
    uTrimLamps: { value: L.lamps / L.share },
    // The drip line is the reach of the tree's lowest tier; a tree that says none lays no shade.
    uTrimCrown: { value: new THREE.Vector3(L.crown.least, L.crown.from, 'reach' in tree && typeof tree.reach === 'number' ? tree.reach * L.crown.to : 0) },
  };
  let turned: THREE.Object3D | null = null;
  let root: THREE.Object3D | null = null;
  let told = false;
  return {
    uniforms,
    setLevel(to) {
      level.value = to;
      fit();
    },
    setRoomLight(room) {
      fire = Math.min(1, Math.max(0, room.fire));
      fit();
    },
    setTurn(turn) {
      told = true;
      // Out of the room's frame into the tree's: the turn undone, about the up axis through the tree's foot.
      const c = exact.cos(turn);
      const s = exact.sin(turn);
      toTree.set(c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1);
    },
    before(scene) {
      pool.sync();
      if (told) return;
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

/** The most gifts whose shade a piece takes: the most the catalogue lets a visitor choose. */
export const SHADED_GIFTS = 8;

/** The shade of the gifts on a place of the floor or the cloth: 1 where none falls. */
export const CONTACT_GLSL = /* glsl */ `
uniform vec4 uGifts[${SHADED_GIFTS}]; // where a gift stands (x, z) and half its width and depth
uniform vec4 uGiftTurn[${SHADED_GIFTS}]; // the cosine and sine of its turn, its top and its foot over the floor
uniform int uGiftCount;
uniform vec4 uContact; // how deep and how far the close shade, how deep and how far (in heights) the soft one
float giftShadeOf(int i, vec2 at) {
  vec2 d = at - uGifts[i].xy;
  vec2 q = abs(vec2(d.x * uGiftTurn[i].x - d.y * uGiftTurn[i].y, d.x * uGiftTurn[i].y + d.y * uGiftTurn[i].x)) - uGifts[i].zw;
  float away = max(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0), 0.0);
  return (1.0 - uContact.x * exp(-away / uContact.y)) * (1.0 - uContact.z * exp(-away / (uContact.w * uGiftTurn[i].z)));
}
float giftShade(vec2 at) {
  float left = 1.0;
  for (int i = 0; i < ${SHADED_GIFTS}; i += 1) {
    if (i >= uGiftCount) break;
    left *= giftShadeOf(i, at);
  }
  return left;
}`;

/**
 * The shade of the gifts on a place of a gift's own face (after CONTACT_GLSL): 1 where none falls. A place inside
 * a gift's outline is on that gift or on one that stands on it, and takes none from it, but for the top of the gift
 * it stands on; a gift shades only what stands lower than its top and no lower than its foot.
 */
export const BETWEEN_GLSL = /* glsl */ `
uniform vec3 uBetween; // how deep on a face turned toward a gift, how far (in the heights over the place), how deep the line under one that stands on another
float giftShadeOn(vec3 at, vec3 n) {
  float left = 1.0;
  for (int i = 0; i < ${SHADED_GIFTS}; i += 1) {
    if (i >= uGiftCount) break;
    vec2 d = at.xz - uGifts[i].xy;
    vec2 own = vec2(d.x * uGiftTurn[i].x - d.y * uGiftTurn[i].y, d.x * uGiftTurn[i].y + d.y * uGiftTurn[i].x);
    vec2 q = abs(own) - uGifts[i].zw;
    float over = uGiftTurn[i].z - at.y;
    float up = at.y - uGiftTurn[i].w;
    if (over <= 0.0 || up < -0.002) continue;
    // A face that looks up at the height of the gift's foot is what the gift stands on, and is shaded to its very side.
    if (max(q.x, q.y) < 0.004 && !(up < 0.004 && n.y > 0.5)) continue;
    float away = length(max(q, 0.0));
    vec2 to = clamp(own, -uGifts[i].zw, uGifts[i].zw) - own;
    vec2 toward = vec2(to.x * uGiftTurn[i].x + to.y * uGiftTurn[i].y, to.y * uGiftTurn[i].x - to.x * uGiftTurn[i].y) / max(away, 1e-5);
    float soft = uBetween.x * (0.5 + 0.5 * dot(n.xz, toward)) * exp(-away / (uBetween.y * over));
    float line = uBetween.z * exp(-(away + max(up, 0.0)) / uContact.y);
    left *= (1.0 - soft) * (1.0 - line);
  }
  return left;
}`;

/** The uniforms of CONTACT_GLSL and BETWEEN_GLSL, and the call that tells them the gifts. */
export function contactUniforms(): { uniforms: Record<string, THREE.IUniform>; set(gifts: readonly Gift[]): void } {
  const K = trimSettings.contact;
  const spots = Array.from({ length: SHADED_GIFTS }, () => new THREE.Vector4());
  const turns = Array.from({ length: SHADED_GIFTS }, () => new THREE.Vector4(1, 0, 1, 0));
  const shaded = { value: 0 };
  return {
    uniforms: {
      uGifts: { value: spots },
      uGiftTurn: { value: turns },
      uGiftCount: shaded,
      uContact: { value: new THREE.Vector4(K.close, K.closeReach, K.far, K.farReach) },
      uBetween: { value: new THREE.Vector3(K.between.deep, K.between.reach, K.between.line) },
    },
    set(gifts) {
      const flats = flatsOf(gifts.slice(0, SHADED_GIFTS));
      flats.forEach((f, i) => {
        spots[i]!.set(f.x, f.z, f.halfWidth, f.halfDepth);
        const foot = (gifts[i] as PackedGift).foot;
        turns[i]!.set(f.cos, f.sin, gifts[i]!.height, foot !== undefined && foot > 0 ? foot : 0);
      });
      shaded.value = flats.length;
    },
  };
}

/** Two numbers made by rule from a place: the same on every machine, since they are counted in whole numbers. */
export const HASH_GLSL = /* glsl */ `
float hash1(vec2 p) {
  uvec2 q = uvec2(ivec2(floor(p))) * uvec2(1597334673u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334673u;
  return float(n) * (1.0 / 4294967295.0);
}
float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash1(i), hash1(i + vec2(1.0, 0.0)), f.x), mix(hash1(i + vec2(0.0, 1.0)), hash1(i + vec2(1.0, 1.0)), f.x), f.y);
}`;

const SIZE = new THREE.Vector2();
const EYE = new THREE.Vector3();

/** The finest shape a quality level draws (trimSettings.nearest): 0 at High and Medium, 1 at Low. */
export function nearestShape(level: LevelName): 0 | 1 | 2 {
  return trimSettings.nearest[level];
}

/**
 * Which of a piece's three shapes a picture draws: by the piece's width in that picture, in pixels. `from` holds the
 * least width of the first shape and of the second; `nearest` is the finest shape the quality level lets it pick.
 */
export function pickShape(renderer: THREE.WebGLRenderer, camera: THREE.Camera, centre: THREE.Vector3, width: number, from: readonly [number, number], nearest: 0 | 1 | 2 = 0): 0 | 1 | 2 {
  const to = renderer.getRenderTarget();
  const height = to ? to.height : renderer.getDrawingBufferSize(SIZE).y;
  const px = (height * camera.projectionMatrix.elements[5]!) / 2;
  const far = EYE.setFromMatrixPosition(camera.matrixWorld).distanceTo(centre);
  const wide = (width * px) / Math.max(far, 1e-4);
  const picked = wide >= from[0] ? 0 : wide >= from[1] ? 1 : 2;
  return picked < nearest ? nearest : picked;
}
