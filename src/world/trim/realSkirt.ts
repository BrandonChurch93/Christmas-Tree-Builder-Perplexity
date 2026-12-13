// The real linen skirt (B1, S1e) as the scene holds it: the cloth's shape (./skirt.ts) drawn in one call with a
// linen made by rule, lit by the room's lamps and the tree's bulbs (./light.ts), and shaded close under each gift
// that stands on it. It stands behind the base's builder (buildBase in ./build.ts) and is drawn while the
// address says look=trim or look=all.
import * as THREE from 'three';
import { TRIM_LIGHT_GLSL, trimLight } from './light';
import { flatsOf, skirtRule, skirtShape } from './skirt';
import type { BaseProfile, Gift, StandInPart } from './standin';
import { trimSettings } from './trimSettings';

/** The most gifts whose shade the cloth takes: the most the catalogue lets a visitor choose. */
export const SHADED_GIFTS = 8;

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

/** The shade of the gifts on a place of the floor or the cloth: 1 where none falls. */
export const CONTACT_GLSL = /* glsl */ `
uniform vec4 uGifts[${SHADED_GIFTS}]; // where a gift stands (x, z) and half its width and depth
uniform vec4 uGiftTurn[${SHADED_GIFTS}]; // the cosine and sine of its turn, and its height
uniform int uGiftCount;
uniform vec4 uContact; // how deep and how far the close shade, how deep and how far (in heights) the soft one
float giftShade(vec2 at) {
  float left = 1.0;
  for (int i = 0; i < ${SHADED_GIFTS}; i += 1) {
    if (i >= uGiftCount) break;
    vec2 d = at - uGifts[i].xy;
    vec2 q = abs(vec2(d.x * uGiftTurn[i].x - d.y * uGiftTurn[i].y, d.x * uGiftTurn[i].y + d.y * uGiftTurn[i].x)) - uGifts[i].zw;
    float away = max(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0), 0.0);
    left *= 1.0 - uContact.x * exp(-away / uContact.y);
    left *= 1.0 - uContact.z * exp(-away / (uContact.w * uGiftTurn[i].z));
  }
  return left;
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
${TRIM_LIGHT_GLSL}
${CONTACT_GLSL}
in vec3 vWorld;
in vec3 vNormal;
in vec3 vCloth;
uniform vec3 uCloth;
uniform vec4 uWeave; // one thread and its gap, how dark the gap, how uneven the yarn, the sheen
uniform vec4 uTold; // a thread is told apart between these two widths in pixels; the mottle and its patch
out vec4 colour;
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
}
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

  vec3 cloth = uCloth * woven * yarn * uneven;
  float hollow = 1.0 - vCloth.z;
  vec3 room = trimRoom(vWorld, n) * hollow * giftShade(vWorld.xz);
  vec3 bulbs = trimBulbs(vWorld, n) * hollow;
  float along = 1.0 - max(dot(n, view), 0.0);
  colour = vec4(cloth * (room + bulbs) * (1.0 + uWeave.w * along * along * along), 1.0);
}`;

/** The real skirt: a part of the scene as its stand-in is, and the gifts that stand on it are told to it. */
export interface RealSkirt extends StandInPart {
  /** The gifts that stand on the cloth: it lies flat under each and takes its shade. */
  setGifts(gifts: readonly Gift[]): void;
  /** Triangles of each of the three shapes, the nearest first. */
  readonly shapes: readonly [number, number, number];
  /** Which shape the last picture drew: 0 the nearest. */
  readonly drawn: number;
}

interface Made {
  geometry: THREE.BufferGeometry;
  ranges: [number, number][];
}

function make(profile: BaseProfile, gifts: readonly Gift[]): Made {
  const rule = skirtRule(profile, gifts);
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
  return { geometry, ranges };
}

/** Builds the real skirt for a tree. `tree` is the tree as the scene grew it, whose bulbs and shade light the cloth. */
export function buildRealSkirt(tree: object, base: string, profile: BaseProfile): RealSkirt {
  const S = trimSettings.skirt;
  const C = trimSettings.cloth;
  const K = trimSettings.contact;
  const light = trimLight(tree);
  const spots = Array.from({ length: SHADED_GIFTS }, () => new THREE.Vector4());
  const turns = Array.from({ length: SHADED_GIFTS }, () => new THREE.Vector4(1, 0, 1, 0));
  const shaded = { value: 0 };
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.DoubleSide,
    uniforms: {
      ...light.uniforms,
      uCloth: { value: new THREE.Vector3(...C.colour) },
      uWeave: { value: new THREE.Vector4(C.pitch, C.shade, C.slub, C.sheen) },
      uTold: { value: new THREE.Vector4(C.told[0], C.told[1], C.mottle, C.mottleSize) },
      uGifts: { value: spots },
      uGiftTurn: { value: turns },
      uGiftCount: shaded,
      uContact: { value: new THREE.Vector4(K.close, K.closeReach, K.far, K.farReach) },
    },
  });
  let made = make(profile, []);
  const mesh = new THREE.Mesh(made.geometry, material);
  mesh.name = `base ${base}`;
  mesh.userData = { part: 'base', real: true };
  const group = new THREE.Group();
  group.name = 'base';
  group.userData = { part: 'base', base, real: true };
  group.add(mesh);

  let drawn = 0;
  const size = new THREE.Vector2();
  const eye = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const show = (shape: number): void => {
    drawn = shape;
    const [start, count] = made.ranges[shape]!;
    made.geometry.setDrawRange(start, count);
  };
  show(0);
  mesh.onBeforeRender = (r, scene, camera) => {
    light.before(scene);
    // The shape by the cloth's width in this picture: the draw's range is read after this call, so it holds at once.
    const renderer = r as THREE.WebGLRenderer;
    const to = renderer.getRenderTarget();
    const height = to ? to.height : renderer.getDrawingBufferSize(size).y;
    const px = (height * camera.projectionMatrix.elements[5]!) / 2;
    const far = eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(centre.setFromMatrixPosition(mesh.matrixWorld));
    const wide = (2 * S.reach * px) / Math.max(far, 1e-4);
    show(wide >= S.shapeFrom[0] ? 0 : wide >= S.shapeFrom[1] ? 1 : 2);
  };

  const shapes = made.ranges.map((q) => q[1] / 3) as [number, number, number];
  return {
    group,
    meshes: 1,
    shapes,
    get triangles() {
      return shapes[drawn]!;
    },
    get drawn() {
      return drawn;
    },
    setLevel(level) {
      light.setLevel(level);
    },
    setGifts(gifts) {
      const flats = flatsOf(gifts.slice(0, SHADED_GIFTS));
      flats.forEach((f, i) => {
        spots[i]!.set(f.x, f.z, f.halfWidth, f.halfDepth);
        turns[i]!.set(f.cos, f.sin, gifts[i]!.height, 0);
      });
      shaded.value = flats.length;
      made.geometry.dispose();
      made = make(profile, gifts);
      mesh.geometry = made.geometry;
      show(drawn);
    },
    dispose() {
      made.geometry.dispose();
      material.dispose();
      light.dispose();
    },
  };
}
