// The real linen skirt (B1, S1e) as the scene holds it: the cloth's shape (./skirt.ts) drawn in one call with a
// linen made by rule, lit by the room's lamps and the tree's bulbs (./light.ts), and shaded close under each gift
// that stands on it. A second call lays the shade of its edge, and of any gift that stands past it, on the room's
// floor (./floorShade.ts). It stands behind the base's builder (buildBase in ./build.ts) and is drawn while the
// address says look=trim or look=all.
import * as THREE from 'three';
import type { LevelName } from '../../core/config';
import * as exact from '../../core/exact';
import { CONTACT_GLSL, HASH_GLSL, contactUniforms, nearestShape, pickShape, TRIM_LIGHT_GLSL, trimLight } from './light';
import { floorShadeGeometry, floorShadeLent, floorShadeShape, joinFloorShade, rimShadeShape, type FloorShadeShape } from './floorShade';
import { keeper } from './kept';
import { freeFloor, roomAbout, type FreeFloor } from './seatRoom';
import { skirtRule, skirtShape } from './skirt';
import type { BaseProfile, Gift, StandInPart } from './standin';
import { clothWhole, linenDeep, seatCloth, trimSettings } from './trimSettings';
import { farRule, lookSettings } from '../../core/lookSettings';

const VERTEX = /* glsl */ `
in vec3 cloth;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vCloth;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = mat3(modelMatrix) * normal;
  vCloth = cloth;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

// The cloth's cure (decision (725), point 2; on at every level by decision (737), point 3): the yarn's streaks. Linen's yarn is thick in
// one stretch and thin in the next, and the thick stretches of neighbouring threads lie together, so the cloth
// has streaks along its weft and, fewer, along its warp, wide enough to be told where a thread is not. A streak
// fades to its mean before it is too narrow to be told, as the threads do, so it never shimmers. The pieces below
// are set into the cloth's text only with the cure: without it (a hand's word) the text is the same to the letter.
const STREAK_UNIFORMS = /* glsl */ `
uniform vec4 uStreak; // how strong the yarn's streaks, the warp's share of them, a streak's width and its length
uniform vec3 uStreakTold; // a streak is told between these two widths in pixels; how sharply it parts from its neighbour`;
const STREAK_GLSL = /* glsl */ `
float streaks(vec2 at) {
  vec2 across = at / uStreak.z;
  vec2 w = fwidth(across);
  float told = smoothstep(uStreakTold.x, uStreakTold.y, 1.0 / max(max(w.x, w.y), 1e-5));
  float weft = smoothstep(0.5 - uStreakTold.z, 0.5 + uStreakTold.z, noise2(vec2(at.x / uStreak.w, across.y)));
  float warp = smoothstep(0.5 - uStreakTold.z, 0.5 + uStreakTold.z, noise2(vec2(across.x + 17.0, at.y / uStreak.w + 5.0)));
  return 1.0 + uStreak.x * told * ((weft - 0.5) + uStreak.y * (warp - 0.5));
}`;
const STREAK_TIMES = ' * streaks(vCloth.xy)';

// The cloth with the lamps out (decision (1066), point 4 (1); trimSettings.skirt.seat.night): the bulbs' light on
// it falls toward its rim and a cool light is laid on it, as the lamps go. The pieces below are set into the
// cloth's text only for a cloth drawn out before the gifts (seat=cloth): without it the text is the same to the letter.
const NIGHT_UNIFORMS = /* glsl */ `
uniform vec4 uNight; // how far the lamps are out, 0 to 1; from where to where the bulbs' light falls, in metres from the trunk; what it keeps
uniform vec3 uNightCool; // the cool light laid on the cloth with the lamps out
uniform vec4 uNightSide; // the way the night's light comes from on the floor in the room's frame (x, z), and from where to where it comes on, in metres from the trunk that way`;
// How much of the night a place on the cloth takes: none on the side away from where it comes, whole on the side toward it.
const NIGHT_SIDE = 'smoothstep(uNightSide.z, uNightSide.w, dot((transpose(mat3(uToTree)) * (uToTree * vec4(vWorld, 1.0)).xyz).xz, uNightSide.xy))';
const NIGHT_BULBS = ' * mix(1.0, mix(1.0, uNight.w, smoothstep(uNight.y, uNight.z, length((uToTree * vec4(vWorld, 1.0)).xz))), uNight.x * ' + NIGHT_SIDE + ')';
const NIGHT_COOL = ' + uNightCool * (uNight.x * shaded * ' + NIGHT_SIDE + ')';

// The yarn told from afar (decision (1066), point 4 (2); trimSettings.skirt.seat.yarn): where a thread is too narrow
// to be told the yarn's unevenness is drawn in runs of threads, each run at least uYarn.x pixels wide and a power of
// two of threads, two neighbouring sizes faded into one another. Each of the two ways of the weave has its own runs,
// by its own width in the picture. Set into the text for a cloth drawn out before the gifts alone, as the night is.
const YARN_UNIFORMS = /* glsl */ `
uniform vec4 uYarn; // a run's least width in pixels, the share of the yarn's unevenness, the power it falls by, the drift along a thread
uniform vec2 uYarnAlong; // the runs go out between these two shares of a pixel that the drift along a thread takes`;
const YARN_GLSL = /* glsl */ `
float yarnRuns(float across, float along, float perPixel, float alongPerPixel, float seed) {
  float level = max(log2(max(uYarn.x * perPixel, 1.0)), 0.0);
  float low = floor(level);
  float a = exp2(low);
  float b = 2.0 * a;
  float fine = (noise2(vec2(across / a + seed, along * uYarn.w + 7.0 * low)) - 0.5) * pow(a, -uYarn.z);
  float coarse = (noise2(vec2(across / b + seed, along * uYarn.w + 7.0 * (low + 1.0))) - 0.5) * pow(b, -uYarn.z);
  return mix(fine, coarse, level - low) * (1.0 - smoothstep(uYarnAlong.x, uYarnAlong.y, uYarn.w * alongPerPixel));
}`;
const YARN_TIMES = ' * (1.0 + uWeave.z * uYarn.y * (1.0 - told) * 0.5 * (yarnRuns(t.x, t.y, w.x, w.y, 400.5) + yarnRuns(t.y, t.x, w.y, w.x, 0.5)))';

/** Every piece set into the cure's text for a cloth drawn out before the gifts: with them taken out, the text is the cure's. */
export const SEAT_PIECES: readonly string[] = [NIGHT_UNIFORMS, YARN_UNIFORMS, YARN_GLSL, YARN_TIMES, NIGHT_BULBS, NIGHT_COOL];

/**
 * The cloth's own text: as it stands (false), or with the yarn's streaks of its cure (true). `seat`: with the
 * lamps' going and the yarn from afar told in it as well (SEAT_PIECES), for a cloth drawn out before the gifts.
 */
export const clothText = (deep: boolean, seat: boolean = false): string => /* glsl */ `
precision highp float;
${TRIM_LIGHT_GLSL}
${CONTACT_GLSL}
in vec3 vWorld;
in vec3 vNormal;
in vec3 vCloth;
uniform vec3 uCloth;
uniform vec4 uWeave; // one thread and its gap, how dark the gap, how uneven the yarn, the sheen
uniform vec4 uTold; // a thread is told apart between these two widths in pixels; the mottle and its patch
uniform float uClothBulbs; // what the cloth takes of the bulbs' light: 1 up to 600 bulbs, less past them (row 155)${deep ? STREAK_UNIFORMS : ''}${seat ? NIGHT_UNIFORMS + YARN_UNIFORMS : ''}
out vec4 colour;
${HASH_GLSL}${deep ? STREAK_GLSL : ''}${seat ? YARN_GLSL : ''}
void main() {
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  vec3 view = normalize(cameraPosition - vWorld);

  // The weave: warp and weft cross one over one. A thread is round across and humps where it lies on top.
  vec2 t = vCloth.xy / uWeave.x;
  vec2 w = fwidth(t);
  float told = smoothstep(uTold.x, uTold.y, 1.0 / max(max(w.x, w.y), 1e-5));
  vec2 id = floor(t);
  vec2 f = fract(t) - 0.5;
  float over = mod(id.x + id.y, 2.0);
  float warp = max(1.0 - 4.0 * f.x * f.x, 0.0);
  float weft = max(1.0 - 4.0 * f.y * f.y, 0.0);
  float crown = mix(sqrt(weft) * (0.6 + 0.4 * warp), sqrt(warp) * (0.6 + 0.4 * weft), over);
  // The mean of the crown over one crossing, so the cloth is as bright with its threads told apart as without.
  float woven = mix(1.0, (1.0 - uWeave.y * (1.0 - crown)) / (1.0 - uWeave.y * 0.32), told);
  // Linen's yarn is uneven: each thread has its own brightness, drifting along its length.
  float thread = mix(noise2(vec2(id.y * 7.0 + 0.5, t.x * 0.035)), noise2(vec2(id.x * 7.0 + 400.5, t.y * 0.035)), over);
  float yarn = 1.0 + uWeave.z * (thread - 0.5) * told;
  float uneven = 1.0 + uTold.z * (noise2(vCloth.xy / uTold.w) + 0.5 * noise2(vCloth.xy * 2.7 / uTold.w + 31.0) - 0.75);

  vec3 cloth = uCloth * woven * yarn * uneven${deep ? STREAK_TIMES : ''}${seat ? YARN_TIMES : ''};
  float hollow = 1.0 - vCloth.z;
  // A gift by a place hides the bulbs over it as it hides the room.
  float shaded = hollow * giftShade(vWorld.xz);
  vec3 room = trimRoom(vWorld, n) * shaded;
  vec3 bulbs = trimBulbs(vWorld, n) * (shaded * uClothBulbs)${seat ? NIGHT_BULBS : ''};
  float along = 1.0 - max(dot(n, view), 0.0);
  colour = vec4(cloth * (room + bulbs${seat ? NIGHT_COOL : ''}) * (1.0 + uWeave.w * along * along * along), 1.0);
}`;
const FRAGMENT = clothText(false);
const FRAGMENT_DEEP = clothText(true);
const FRAGMENT_SEAT = clothText(true, true);

/**
 * The runs the yarn is drawn in from afar where one way of the weave has `perPixel` threads to a pixel: the two
 * sizes of run in threads, the share of the larger, and what each keeps of the yarn's unevenness: the rule of the
 * text's own lines, told in Node (trimSettings.skirt.seat.yarn).
 */
export function yarnRuns(perPixel: number): { threads: [number, number]; larger: number; keeps: [number, number] } {
  const Y = trimSettings.skirt.seat.yarn;
  // By the exact functions, as every file but those that only reach a pixel (tests/exact.test.ts).
  const level = Math.max(exact.log(Math.max(Y.cell * perPixel, 1)) / Math.LN2, 0);
  const low = Math.floor(level);
  const a = exact.pow(2, low);
  const b = 2 * a;
  return { threads: [a, b], larger: level - low, keeps: [exact.pow(a, -Y.fall), exact.pow(b, -Y.fall)] };
}

/** How much of the night the cloth takes at this share of the room's lamps: none from `under` up, whole at none. */
export function nightShare(lamps: number): number {
  return 1 - Math.min(1, Math.max(0, lamps / trimSettings.skirt.seat.night.under));
}

/**
 * What the cloth keeps of the bulbs' light `distance` metres from the trunk, with the lamps `out` (0 burning, 1
 * out): the rule of the text's own line, told in Node (trimSettings.skirt.seat.night).
 */
export function clothNight(distance: number, out: number): number {
  const N = trimSettings.skirt.seat.night;
  const t = Math.min(1, Math.max(0, (distance - N.from) / (N.to - N.from)));
  const eased = t * t * (3 - 2 * t);
  return 1 + (N.keep - 1) * eased * Math.min(1, Math.max(0, out));
}

/**
 * What the cloth takes of the bulbs' light (row 155, decision (464)), by the fade of the tree's far light as it is
 * drawn now, in metres. The far light's fade is the amount's own line (lookSettings.lights.amount): the far rule's
 * own up to 600 bulbs, the amount's at 800 and over, a straight line between. At the far rule's own fade and
 * under, the cloth takes the light whole: exactly 1, so nothing moves there. At the amount's fade and over it
 * takes `trimSettings.cloth.bulbsPast`. It follows the far light that is drawn, so while that rests on the
 * amount before (lookSettings.lights.farRest) the cloth rests with it. `whole`: the word cloth=whole, 1 always.
 */
export function clothBulbs(fade: number, whole: boolean = clothWhole()): number {
  const from = farRule().fade;
  const to = lookSettings.lights.amount.fade;
  if (whole || !(fade > from) || !(to > from)) return 1;
  const past = trimSettings.cloth.bulbsPast;
  return 1 + (past - 1) * Math.min(1, (fade - from) / (to - from));
}

/** The real skirt: a part of the scene as its stand-in is, and the gifts that stand on it are told to it. */
export interface RealSkirt extends StandInPart {
  /** The gifts that stand on the cloth: it lies flat under each and takes its shade. */
  setGifts(gifts: readonly Gift[]): void;
  /** The gifts it was last told: the very list, so the one who told it can know it is still theirs. */
  readonly gifts: readonly Gift[];
  /** Triangles of each of the three shapes of the cloth, the nearest first. */
  readonly shapes: readonly [number, number, number];
  /** Triangles of the shade on the floor, the same at every shape. */
  readonly floorTriangles: number;
  /** Which shape the last picture drew: 0 the nearest. */
  readonly drawn: number;
  /** The tree's turn as drawn now, in radians about the up axis (row 106). Once told, the scene is not searched for it. */
  setTurn(turn: number): void;
  /** The quality level, as the room is told it (row 106): the finest shape drawn follows it, whole inside the call. */
  setQuality(level: LevelName): void;
  /** The room's lamps and its fire apart (row 106): the fire's side stays lit while the lamps are low. */
  setRoomLight(light: { lamps: number; fire: number }): void;
}

// The skirt that lies under a tree now, so the gifts built after it on the same tree can stand on it.
let standing: { tree: object; skirt: RealSkirt } | null = null;

/** The real skirt that was built for this tree and still lies there; null when there is none. */
export function skirtUnder(tree: object): RealSkirt | null {
  return standing && standing.tree === tree ? standing.skirt : null;
}

interface Made {
  geometry: THREE.BufferGeometry;
  ranges: [number, number][];
  /** The shade on the room's floor: the band along the edge, and a patch for each gift that stands past it. */
  floor: FloorShadeShape;
}

function make(profile: BaseProfile, gifts: readonly Gift[], free: FreeFloor | null = null): Made {
  const rule = skirtRule(profile, gifts, undefined, free);
  const shapes = [skirtShape(rule, 0), skirtShape(rule, 1), skirtShape(rule, 2)];
  const corners = shapes.reduce((sum, s) => sum + s.positions.length / 3, 0);
  const positions = new Float32Array(corners * 3);
  const normals = new Float32Array(corners * 3);
  const cloth = new Float32Array(corners * 3);
  const index = new Uint32Array(shapes.reduce((sum, s) => sum + s.index.length, 0));
  const ranges: [number, number][] = [];
  let corner = 0;
  let at = 0;
  for (const s of shapes) {
    positions.set(s.positions, corner * 3);
    normals.set(s.normals, corner * 3);
    cloth.set(s.cloth, corner * 3);
    for (let i = 0; i < s.index.length; i += 1) index[at + i] = s.index[i]! + corner;
    ranges.push([at, s.index.length]);
    at += s.index.length;
    corner += s.positions.length / 3;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('cloth', new THREE.BufferAttribute(cloth, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeBoundingSphere();
  const S = trimSettings.skirt;
  const floor = joinFloorShade(rimShadeShape(rule), floorShadeShape(gifts, S.reach - S.rim.in));
  return { geometry, ranges, floor };
}

// One material kept from cloth to cloth (./kept.ts): its program is the same for every cloth, the numbers are the cloth's.
const lend = keeper((uniforms) => new THREE.ShaderMaterial({ name: 'linen cloth', glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, uniforms }));
// The cloth with its cure has a text of its own, so a material of its own is kept for it.
const lendSeat = keeper((uniforms) => new THREE.ShaderMaterial({ name: 'linen cloth', glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT_SEAT, side: THREE.DoubleSide, uniforms }));
const lendDeep = keeper((uniforms) => new THREE.ShaderMaterial({ name: 'linen cloth', glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT_DEEP, side: THREE.DoubleSide, uniforms }));

/** Builds the real skirt for a tree. `tree` is the tree as the scene grew it, whose bulbs and shade light the cloth. */
export function buildRealSkirt(tree: object, base: string, profile: BaseProfile): RealSkirt {
  const S = trimSettings.skirt;
  const C = trimSettings.cloth;
  const light = trimLight(tree);
  const contact = contactUniforms();
  // The cloth's share of the bulbs' light, set before each picture from the far light as it is drawn then.
  const takes = { value: 1 };
  const farShape = light.uniforms.uFarShape as { value: THREE.Vector4 } | undefined;
  // The cure (on, but where a hand says otherwise), read once as the cloth is built: its own colour, its own shares of the room's
  // light and of the bulbs', its own least level of the fire's lamp, and the yarn's streaks.
  const D = linenDeep() ? trimSettings.clothDeep : null;
  const L = trimSettings.light;
  const lampUp = light.uniforms.uLampUp!.value as number[];
  const ownUp = D ? lampUp.map(() => 1) : lampUp;
  const numbers: Record<string, THREE.IUniform> = {
    ...light.uniforms,
    uClothBulbs: takes,
    uCloth: { value: new THREE.Vector3(...(D ? D.colour : C.colour)) },
    uWeave: { value: new THREE.Vector4(C.pitch, C.shade, C.slub, C.sheen) },
    uTold: { value: new THREE.Vector4(C.told[0], C.told[1], C.mottle, C.mottleSize) },
    ...contact.uniforms,
  };
  if (D) {
    // The lamps' part is told as a share of the whole (uTrimLamps), so it rises with the share.
    numbers.uTrimShare = { value: L.share * D.share };
    numbers.uLampUp = { value: ownUp };
    numbers.uStreak = { value: new THREE.Vector4(D.streak.strength, D.streak.warp, D.streak.wide, D.streak.long) };
    numbers.uStreakTold = { value: new THREE.Vector3(D.streak.told[0], D.streak.told[1], D.streak.sharp) };
  }
  // The lamps' going, told to a cloth drawn out before the gifts alone (seat=cloth), read once as the cloth is built.
  const N = S.seat.night;
  const night = D && seatCloth() ? new THREE.Vector4(0, N.from, N.to, N.keep) : null;
  if (night) {
    numbers.uNight = { value: night };
    numbers.uNightCool = { value: new THREE.Vector3(...N.cool) };
    const way = Math.sqrt(N.side[0] * N.side[0] + N.side[1] * N.side[1]) || 1;
    numbers.uNightSide = { value: new THREE.Vector4(N.side[0] / way, N.side[1] / way, N.across[0], N.across[1]) };
    // The yarn from afar: its drift along a thread is the near yarn's own (0.035 of a thread, in the text above).
    const Y = S.seat.yarn;
    numbers.uYarn = { value: new THREE.Vector4(Y.cell, Y.strength, Y.fall, 0.035) };
    numbers.uYarnAlong = { value: new THREE.Vector2(Y.along[0], Y.along[1]) };
  }
  const lent = (night ? lendSeat : D ? lendDeep : lend)(numbers);
  const material = lent.material;
  let made = make(profile, []);
  const mesh = new THREE.Mesh(made.geometry, material);
  mesh.name = `base ${base}`;
  mesh.userData = { part: 'base', real: true };
  const group = new THREE.Group();
  group.name = 'base';
  group.userData = { part: 'base', base, real: true };
  group.add(mesh);
  const shade = floorShadeLent();
  const sheet = new THREE.Mesh(floorShadeGeometry(made.floor), shade.material);
  sheet.name = 'base shade on the floor';
  sheet.userData = { part: 'base', real: true };
  group.add(sheet);

  let drawn = 0;
  const centre = new THREE.Vector3();
  const show = (shape: number): void => {
    drawn = shape;
    const [start, count] = made.ranges[shape]!;
    made.geometry.setDrawRange(start, count);
  };
  show(0);
  let nearest: 0 | 1 | 2 = 0;
  mesh.onBeforeRender = (r, scene, camera) => {
    light.before(scene);
    // The far light's shape holds one over its fade second (uFarShape of ../lights/pool.ts), brought up to this frame just above.
    takes.value = farShape && farShape.value.y > 0 ? clothBulbs(1 / farShape.value.y) : 1;
    if (D) {
      takes.value *= D.bulbs;
      // A lamp drawn over the level is the fire's, held at light.fire: the cloth holds it at its own number.
      for (let i = 0; i < lampUp.length; i += 1) ownUp[i] = Math.max(1, (lampUp[i]! * D.fire) / L.fire);
    }
    // The shape by the cloth's width in this picture: the draw's range is read after this call, so it holds at once.
    show(pickShape(r as THREE.WebGLRenderer, camera, centre.setFromMatrixPosition(mesh.matrixWorld), 2 * S.reach, S.shapeFrom, nearest));
  };

  const shapes = made.ranges.map((q) => q[1] / 3) as [number, number, number];
  let told: readonly Gift[] = [];
  // The free floor of the room the cloth stands in (./seatRoom.ts): read only with the word seat=cloth.
  let free: FreeFloor | null = null;
  const remake = (): void => {
    made.geometry.dispose();
    made = make(profile, told, free);
    mesh.geometry = made.geometry;
    sheet.geometry.dispose();
    sheet.geometry = floorShadeGeometry(made.floor);
    show(drawn);
  };
  const skirt: RealSkirt = {
    group,
    meshes: 2,
    shapes,
    get triangles() {
      return shapes[drawn]! + made.floor.triangles;
    },
    get floorTriangles() {
      return made.floor.triangles;
    },
    get drawn() {
      return drawn;
    },
    get gifts() {
      return told;
    },
    setLevel(level) {
      light.setLevel(level);
    },
    setTurn(turn) {
      light.setTurn(turn);
      // Told at every picture: the cloth drawn out before the gifts (seat=cloth) keeps to the free floor of the
      // room it stands in now, so it is made again when the room is another.
      if (!seatCloth()) return;
      const now = freeFloor(roomAbout(group));
      if (now === free) return;
      free = now;
      if (told.length > 0) remake();
    },
    setRoomLight(room) {
      light.setRoomLight(room);
      if (night) night.x = nightShare(room.lamps);
    },
    setQuality(level) {
      nearest = nearestShape(level);
      if (drawn < nearest) show(nearest);
    },
    setGifts(gifts) {
      if (gifts.length === 0 && told.length === 0) return;
      told = gifts;
      contact.set(gifts);
      if (seatCloth()) free = freeFloor(roomAbout(group));
      remake();
    },
    dispose() {
      if (standing?.skirt === skirt) standing = null;
      made.geometry.dispose();
      sheet.geometry.dispose();
      lent.free();
      shade.free();
      light.dispose();
    },
  };
  standing = { tree, skirt };
  return skirt;
}
