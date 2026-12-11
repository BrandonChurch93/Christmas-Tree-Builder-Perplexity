// The real Fraser fir twigs (kit/03-METHOD.md, The tree): every grown twig drawn as a twig model with real needles,
// instanced, at one of three levels of detail chosen for each twig from the size of a needle on screen.
// A twig's place, direction and length live in one small texture; each level and variant draws the twigs whose
// numbers its own list holds. The lists are a pure function of the camera, the picture's height and the tree,
// so the same frame always draws the same twigs at the same levels.
import * as THREE from 'three';
import * as exact from '../../core/exact';
import { lookSettings, type Rgb } from '../../core/lookSettings';
import { hash01, mix32 } from '../../core/random';
import { reachAt, TWIG_FLOATS, type GrownTree } from './grow';
import { makeTwig, type TwigModel } from './twig';

/** Twigs in a row of the twig texture and of a list texture. */
const ROW = 64;

const VERT = /* glsl */ `
uniform sampler2D tTwigs;
uniform sampler2D tList;
uniform float uModelLength;
attribute vec3 aAxis;
attribute vec4 aNeedle;
attribute float aKind;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vAxis;
varying vec4 vNeedle;
varying float vKind;
varying vec3 vTwig;
varying vec3 vCrown;
float hash(uint x) {
  x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16;
  return float(x >> 8) / 16777216.0;
}
void main() {
  int id = int(texelFetch(tList, ivec2(gl_InstanceID % ${ROW}, gl_InstanceID / ${ROW}), 0).r + 0.5);
  vec4 a = texelFetch(tTwigs, ivec2((id % ${ROW}) * 2, id / ${ROW}), 0);
  vec4 b = texelFetch(tTwigs, ivec2((id % ${ROW}) * 2 + 1, id / ${ROW}), 0);
  vec3 dir = b.xyz;
  vec3 level = abs(dir.y) > 0.999 ? vec3(1.0, 0.0, 0.0) : normalize(cross(dir, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(level, dir);
  mat3 frame = mat3(level, dir, up);
  float size = a.w / uModelLength;
  vec3 local = a.xyz + frame * (position * size);
  vec4 world = modelMatrix * vec4(local, 1.0);
  mat3 turn = mat3(modelMatrix);
  vWorld = world.xyz;
  vNormal = turn * (frame * normal);
  vAxis = turn * (frame * aAxis);
  vNeedle = aNeedle;
  vKind = aKind;
  vTwig = vec3(b.w, hash(uint(id)), hash(uint(id) + 977u));
  // The way out of the crown at this twig: away from the trunk and a little up.
  vCrown = turn * vec3(a.x, 0.3 * length(a.xz), a.z);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FRAG = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uTopYoung;
uniform vec3 uUnder;
uniform vec3 uBand;
uniform vec3 uThrough;
uniform vec3 uStem;
uniform vec3 uStemDark;
uniform vec3 uBud;
uniform vec4 uGloss; // stripe, stripe power, gloss, gloss power
uniform float uThroughShare;
uniform float uInner;
uniform float uLevel;
uniform float uShine;
uniform vec4 uCard;
uniform vec3 uCardLine;
uniform vec3 uSkyUp;
uniform vec3 uSkyDown;
uniform vec3 uLightAt[4];
uniform vec3 uLightColour[4];
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vAxis;
varying vec4 vNeedle;
varying float vKind;
varying vec3 vTwig;
varying vec3 vCrown;
uniform vec2 uCrown; // how much the far side of the crown is shaded from a light, and how much twigs differ
void main() {
  vec3 N = normalize(vNormal);
  vec3 C = normalize(vCrown + vec3(0.0, 1e-4, 0.0));
  vec3 T = normalize(vAxis);
  vec3 V = normalize(cameraPosition - vWorld);
  float side = vNeedle.z;
  bool flatNeedle = vKind > 0.5 && vKind < 1.5;
  bool needle = vKind < 1.5;
  bool card = vKind > 3.5;
  float cardLine = 0.0;
  float cardTone = 1.0;
  if (card) {
    // A far shoot is a card. The feather is drawn here: needles leave the centre line and lean forward, close
    // together at the line and apart at their tips. Where a needle is finer than a pixel the comb gives way to an
    // even edge, so nothing flickers.
    float au = abs(vNeedle.x);
    float v = vNeedle.y;
    float env = smoothstep(0.0, 0.07, v) * sqrt(max(1.0 - smoothstep(0.62, 1.0, v), 0.0));
    float start = v - au * uCard.y;
    float q = start * uCard.x + vNeedle.w * 9.0;
    float tooth = abs(fract(q) - 0.5) * 2.0;
    float duty = mix(1.0, uCard.z, smoothstep(0.3, 1.0, au / max(env, 0.05)));
    float fine = clamp(fwidth(q) * 1.4 - 0.2, 0.0, 1.0);
    float cover = mix(step(tooth, duty), step(au, env * 0.82), fine);
    if (au > env || start < 0.0 || cover < 0.5) discard;
    cardLine = 1.0 - smoothstep(0.03, 0.11, au);
    cardTone = 0.82 + 0.36 * fract(sin(floor(q) * 12.9898) * 43758.5453);
    needle = true;
  }
  if (flatNeedle || card) {
    // A flat needle carries the normal of its top: seen from above it is the top, from below the underside.
    side = dot(N, V) >= 0.0 ? 1.0 : -1.0;
    if (side < 0.0) N = -N;
  }
  float across = abs(vNeedle.x);
  float along = vNeedle.y;
  vec3 albedo;
  float gloss = 0.0;
  float stripe = 0.0;
  float through = 0.0;
  if (needle) {
    // Colour by age: a twig is a little younger or older than the next, and so is a needle; young growth is at the tip.
    float young = clamp(0.55 * vTwig.y + 0.35 * vNeedle.w + 0.25 * along - 0.3, 0.0, 1.0);
    vec3 top = mix(uTop, uTopYoung, young);
    float bands = smoothstep(0.2, 0.34, across) * (1.0 - smoothstep(0.62, 0.8, across)) * smoothstep(0.04, 0.14, along);
    vec3 under = mix(uUnder, uBand, bands * (card ? 0.3 : 0.85));
    float isTop = smoothstep(-0.35, 0.35, side);
    albedo = mix(under, top, isTop);
    // The pale foot of the needle, where it joins the twig.
    albedo = mix(albedo, uTopYoung * 1.3, (1.0 - smoothstep(0.0, 0.08, along)) * 0.6);
    gloss = uGloss.z * uShine * mix(0.35, 1.0, isTop);
    stripe = uGloss.x * uShine * isTop * (1.0 - smoothstep(0.25, 0.8, across));
    through = uThroughShare;
    // The pale centre line of a far shoot: its stem and the pale feet of its needles.
    if (card) albedo = mix(albedo * cardTone, uCardLine, cardLine * uCard.w * mix(0.5, 1.0, isTop));
  } else if (vKind < 2.5) {
    // Bark: grey brown with darker rings where old needles sat.
    float ring = 0.5 + 0.5 * sin(along * 420.0 + vNeedle.x * 12.566);
    albedo = mix(uStemDark, uStem, 0.35 + 0.65 * ring * ring);
    gloss = 0.04;
  } else {
    albedo = uBud * (0.7 + 0.6 * vNeedle.w);
    gloss = 0.5;
  }
  // Shade inside the crown, and under the brush of a twig.
  float depth = mix(uInner, 1.0, vTwig.x * sqrt(vTwig.x));
  float shade = depth * (needle ? mix(0.55, 1.0, smoothstep(0.0, 0.5, along)) : 0.7);
  // One twig stands in the shade of its neighbours more than the next.
  shade *= mix(1.0, mix(0.3, 1.0, vTwig.z * vTwig.z), uCrown.y);
  vec3 light = mix(uSkyDown, uSkyUp, 0.5 + 0.5 * N.y) * albedo;
  for (int i = 0; i < 4; i += 1) {
    vec3 toLight = uLightAt[i] - vWorld;
    float far = max(dot(toLight, toLight), 0.09);
    vec3 L = toLight * inversesqrt(dot(toLight, toLight));
    // The crown shades its own far side from a light: a twig is lit by the lights its side of the tree looks at.
    vec3 E = uLightColour[i] / far * mix(1.0, smoothstep(-0.3, 0.6, dot(C, L)), uCrown.x);
    float facing = dot(N, L);
    vec3 H = normalize(L + V);
    float lit = max(facing * 0.8 + 0.2, 0.0);
    vec3 c = albedo * lit;
    c += uThrough * through * max(-facing, 0.0);
    float th = dot(T, H);
    c += vec3(stripe * pow(sqrt(max(1.0 - th * th, 0.0)), uGloss.y) * max(facing, 0.0));
    c += vec3(gloss * pow(max(dot(N, H), 0.0), uGloss.w) * step(0.0, facing));
    light += E * c;
  }
  gl_FragColor = vec4(light * shade * uLevel, 1.0);
}`;

const v3 = (c: Rgb): THREE.Vector3 => new THREE.Vector3(c[0], c[1], c[2]);

function twigGeometryOf(model: TwigModel): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(model.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(model.normal, 3));
  g.setAttribute('aAxis', new THREE.BufferAttribute(model.axis, 3));
  g.setAttribute('aNeedle', new THREE.BufferAttribute(model.needle, 4));
  g.setAttribute('aKind', new THREE.BufferAttribute(model.kind, 1));
  g.setIndex(new THREE.BufferAttribute(model.index, 1));
  g.instanceCount = 0;
  return g;
}

/** The level of detail of a twig from the width of one of its needles on screen, in pixels. */
export function twigLevel(needlePx: number): 0 | 1 | 2 {
  const F = lookSettings.fraser;
  return needlePx >= F.fullAbovePx ? 0 : needlePx >= F.midAbovePx ? 1 : 2;
}

/**
 * The twigs that are drawn: every grown twig, and beside each the sprays the look settings add to fill the crown.
 * Same layout as a grown tree's twigs (TWIG_FLOATS a twig). The grown twigs come first, in their own order.
 */
export function drawnTwigs(tree: GrownTree): Float32Array {
  const F = lookSettings.fraser;
  const fill = F.fill;
  const n = tree.twigCount;
  const out = new Float32Array(n * (1 + fill.length) * TWIG_FLOATS);
  out.set(tree.twigs.subarray(0, n * TWIG_FLOATS));
  const RAD = Math.PI / 180;
  for (let i = 0; i < n; i += 1) {
    const o = i * TWIG_FLOATS;
    const dx = tree.twigs[o + 3]!;
    const dy = tree.twigs[o + 4]!;
    const dz = tree.twigs[o + 5]!;
    // The twig's own side and up, as the stand-in and the twig model have them.
    let sx = dz;
    let sz = -dx;
    const sn = exact.hypot(sx, sz);
    if (sn < 1e-4) { sx = 1; sz = 0; } else { sx /= sn; sz /= sn; }
    const ux = -sz * dy;
    const uy = sz * dx - sx * dz;
    const uz = sx * dy;
    // Limbs differ: the sprays of one patch of the crown (an eighth of the way round, a band of height) are all
    // longer and more upswept, or shorter and flatter, than the next patch's. It breaks the outline as real limbs do.
    const px = tree.twigs[o]!;
    const pz = tree.twigs[o + 2]!;
    const sector = (px > 0 ? 1 : 0) + (pz > 0 ? 2 : 0) + (Math.abs(px) > Math.abs(pz) ? 4 : 0);
    const patch = hash01(sector, Math.floor(tree.twigs[o + 1]! / F.patchHeight), 517);
    const reach = F.patchReach[0] + (F.patchReach[1] - F.patchReach[0]) * patch;
    const sweep = (patch - 0.5) * F.patchLift;
    fill.forEach((f, k) => {
      const wobble = hash01(i, k, 311) - 0.5;
      const turn = (f.turn + wobble * 24) * RAD;
      const lift = (f.lift + sweep + (hash01(i, k, 733) - 0.5) * 16) * RAD;
      const ct = exact.cos(turn) * exact.cos(lift);
      const st = exact.sin(turn) * exact.cos(lift);
      const sl = exact.sin(lift);
      const q = (n + i * fill.length + k) * TWIG_FLOATS;
      // Near the leader the crown is narrow, and its sprays are short with it.
      const len = tree.twigs[o + 6]! * f.length * reach * Math.min(1, F.fillNarrow[0] + exact.hypot(tree.twigs[o]!, tree.twigs[o + 2]!) / F.fillNarrow[1]);
      // A spray leaves the grown twig a little way along it, or an earlier spray of the same twig near its end,
      // so that sprays climb one from another toward the tier above.
      const parent = f.on === undefined ? o : (n + i * fill.length + f.on) * TWIG_FLOATS;
      const from = f.on === undefined ? tree.twigs : out;
      const share = f.on === undefined ? 0.25 * hash01(i, k, 91) : 0.7 + 0.25 * hash01(i, k, 91);
      const back = from[parent + 6]! * share;
      out[q] = from[parent]! + from[parent + 3]! * back;
      out[q + 1] = from[parent + 1]! + from[parent + 4]! * back;
      out[q + 2] = from[parent + 2]! + from[parent + 5]! * back;
      out[q + 3] = dx * ct + sx * st + ux * sl;
      out[q + 4] = dy * ct + uy * sl;
      out[q + 5] = dz * ct + sz * st + uz * sl;
      out[q + 6] = len;
    });
  }
  return out;
}

/**
 * Sorts twigs into levels of detail for a camera. `eye` is the camera in the tree's own space,
 * `pxPerMetreAtOne` is how many pixels a metre covers at a distance of one metre.
 * Writes the level of each twig. No more than `fullMost` twigs are full and no more than `midMost` are lighter
 * or full, nearest first, and none past the distances the look settings give. `detail` is the level's ask, 0 to 1.
 */
export function sortTwigs(twigs: Float32Array, count: number, eye: readonly [number, number, number], pxPerMetreAtOne: number, out: Uint8Array, detail = 1): Uint8Array {
  const F = lookSettings.fraser;
  // The level asked (src/scenes/levels.ts, detail from 0 to 1) sheds close twigs: fewer are full, fewer are lighter.
  const keep = F.detailLeast + (1 - F.detailLeast) * Math.min(1, Math.max(0, detail));
  const fullMost = Math.round(F.fullMost * keep);
  const midMost = Math.round(F.midMost * keep);
  const near: { i: number; d: number }[] = [];
  for (let i = 0; i < count; i += 1) {
    const o = i * TWIG_FLOATS;
    const half = twigs[o + 6]! / 2;
    const x = twigs[o]! + twigs[o + 3]! * half - eye[0];
    const y = twigs[o + 1]! + twigs[o + 4]! * half - eye[1];
    const z = twigs[o + 2]! + twigs[o + 5]! * half - eye[2];
    const d = Math.max(0.02, Math.sqrt(x * x + y * y + z * z));
    // Size on screen picks the level, and distance caps it: past these distances no twig is full, or lighter.
    const bySize = twigLevel((F.needleWidth * pxPerMetreAtOne) / d);
    const level = d > F.midWithin ? 2 : d > F.fullWithin && bySize === 0 ? 1 : bySize;
    out[i] = level;
    if (level < 2) near.push({ i, d });
  }
  near.sort((a, b) => a.d - b.d || a.i - b.i);
  let full = 0;
  for (let k = 0; k < near.length; k += 1) {
    const i = near[k]!.i;
    if (k >= midMost) out[i] = 2;
    else if (out[i] === 0) {
      if (full >= fullMost) out[i] = 1;
      full += 1;
    }
  }
  return out;
}

export interface FraserTwigs {
  /** The one mesh a scene holds for all the twigs. */
  mesh: THREE.Mesh;
  /** Triangles when every twig is at the far level: the least the twigs ever cost. */
  trianglesFar: number;
  /** Triangles of one twig at each level, averaged over the variants. */
  perTwig: [number, number, number];
  setLevel(level: number): void;
  /** The quality level's ask, from 0 to 1 (src/scenes/levels.ts): less detail keeps fewer close twigs. */
  setDetail(detail: number): void;
  dispose(): void;
}

/** The light a needle is drawn in: a sky above and below, and four lights with their places. */
export type NeedleLight = (typeof lookSettings.roomLight)[keyof typeof lookSettings.roomLight];

/** Every twig of a grown Fraser fir, as real needles. */
export function buildFraserTwigs(tree: GrownTree, seed: number, light: NeedleLight = lookSettings.roomLight.living): FraserTwigs {
  return buildTwigs(drawnTwigs(tree), (x, y, z) => Math.min(1, exact.hypot(x, z) / Math.max(0.08, reachAt(tree, y))), seed, light);
}

/**
 * Twigs from a plain list (TWIG_FLOATS a twig), as real needles. `depthOf` says how far out in the crown a place is,
 * from 0 at the trunk to 1 at the outside; `light` is the light they stand in; `crown` is false for twigs that are
 * not a tree's crown about the y axis (a spray alone), which then shade nothing of each other.
 */
export function buildTwigs(twigs: Float32Array, depthOf: (x: number, y: number, z: number) => number, seed: number, light: NeedleLight, crown = true): FraserTwigs {
  const F = lookSettings.fraser;
  const room = light;
  const count = twigs.length / TWIG_FLOATS;
  const rows = Math.max(1, Math.ceil(count / ROW));
  const data = new Float32Array(ROW * 2 * rows * 4);
  const variantOf = new Uint8Array(count);
  for (let i = 0; i < count; i += 1) {
    const o = i * TWIG_FLOATS;
    const x = twigs[o]!;
    const y = twigs[o + 1]!;
    const z = twigs[o + 2]!;
    const depth = depthOf(x, y, z);
    data.set([x, y, z, twigs[o + 6]!, twigs[o + 3]!, twigs[o + 4]!, twigs[o + 5]!, exact.pow(depth, 1.6)], i * 8);
    variantOf[i] = mix32(i + 1) % F.variants;
  }
  const twigTex = new THREE.DataTexture(data, ROW * 2, rows, THREE.RGBAFormat, THREE.FloatType);
  twigTex.needsUpdate = true;

  const shared = {
    tTwigs: { value: twigTex },
    uModelLength: { value: F.shootLength },
    uTop: { value: v3(F.colour.top) },
    uTopYoung: { value: v3(F.colour.topYoung) },
    uUnder: { value: v3(F.colour.under) },
    uBand: { value: v3(F.colour.band) },
    uThrough: { value: v3(F.colour.through) },
    uStem: { value: v3(F.colour.stem) },
    uStemDark: { value: v3(F.colour.stemDark) },
    uBud: { value: v3(F.colour.bud) },
    uGloss: { value: new THREE.Vector4(F.stripe, F.stripePower, F.gloss, F.glossPower) },
    uThroughShare: { value: F.throughShare },
    uInner: { value: F.innerShade },
    uCrown: { value: crown ? new THREE.Vector2(F.crownShade, F.twigShade) : new THREE.Vector2(0, 0) },
    uLevel: { value: 1 },
    uCard: { value: new THREE.Vector4(F.card.teeth, F.card.lean, F.card.duty, F.card.line) },
    uCardLine: { value: v3(F.card.lineColour) },
    uSkyUp: { value: v3(room.skyUp) },
    uSkyDown: { value: v3(room.skyDown) },
    uLightAt: { value: room.lights.map((l) => new THREE.Vector3(l.at[0], l.at[1], l.at[2])) },
    uLightColour: { value: room.lights.map((l) => v3(l.colour)) },
  };

  interface Batch { mesh: THREE.Mesh; geometry: THREE.InstancedBufferGeometry; material: THREE.ShaderMaterial; list: Float32Array; tex: THREE.DataTexture; triangles: number; n: number }
  const batches: Batch[] = [];
  const perTwig: [number, number, number] = [0, 0, 0];
  for (let level = 0 as 0 | 1 | 2; level < 3; level = (level + 1) as 0 | 1 | 2) {
    for (let variant = 0; variant < F.variants; variant += 1) {
      const model = makeTwig(level, variant, seed);
      perTwig[level] += model.triangles / F.variants;
      const geometry = twigGeometryOf(model);
      const list = new Float32Array(ROW * rows);
      const tex = new THREE.DataTexture(list, ROW, rows, THREE.RedFormat, THREE.FloatType);
      tex.needsUpdate = true;
      const material = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: { ...shared, tList: { value: tex }, uShine: { value: F.shine[level]! } },
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = `fraser twigs level ${level} model ${variant}`;
      mesh.frustumCulled = false;
      mesh.userData = { level, variant };
      batches.push({ mesh, geometry, material, list, tex, triangles: model.triangles, n: 0 });
    }
  }

  // The lists are made again whenever the camera, the picture's height or the tree's own place has changed.
  const levels = new Uint8Array(count);
  const eye = new THREE.Vector3();
  const inverse = new THREE.Matrix4();
  const size = new THREE.Vector2();
  let key = '';
  let detail = 1;
  const sort = (renderer: THREE.WebGLRenderer, camera: THREE.Camera): void => {
    const target = renderer.getRenderTarget();
    const height = target ? target.height : renderer.getDrawingBufferSize(size).y;
    inverse.copy(drawer.matrixWorld).invert();
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
    const px = (height * camera.projectionMatrix.elements[5]!) / 2;
    const now = `${eye.x},${eye.y},${eye.z},${px},${detail}`;
    if (now === key) return;
    key = now;
    sortTwigs(twigs, count, [eye.x, eye.y, eye.z], px, levels, detail);
    for (const b of batches) b.n = 0;
    for (let i = 0; i < count; i += 1) {
      const b = batches[levels[i]! * F.variants + variantOf[i]!]!;
      b.list[b.n] = i;
      b.n += 1;
    }
    for (const b of batches) {
      b.geometry.instanceCount = b.n;
      b.tex.needsUpdate = true;
    }
  };
  // One mesh stands in the scene for all the twigs. When its turn to be drawn comes it sorts the twigs and draws
  // every batch itself, each at the tree's own place, so a scene holds one twig mesh whatever the levels are.
  const drawerGeometry = new THREE.BufferGeometry();
  drawerGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const drawerMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });
  const drawer = new THREE.Mesh(drawerGeometry, drawerMaterial);
  drawer.name = 'fraser twigs';
  drawer.frustumCulled = false;
  drawer.userData = { part: 'fraser-twigs' };
  // The batches are not in the scene, so nothing sends their corners to the graphics card. Once, before their first
  // draw, they are drawn with no twigs into a picture of one pixel, which sends them. Nothing of it is seen.
  let sent: THREE.WebGLRenderer | null = null;
  const send = (renderer: THREE.WebGLRenderer): void => {
    const warm = new THREE.Scene();
    for (const b of batches) {
      b.geometry.instanceCount = 0;
      warm.add(b.mesh);
    }
    const scratch = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    const before = renderer.getRenderTarget();
    const reset = renderer.info.autoReset;
    renderer.info.autoReset = false;
    renderer.setRenderTarget(scratch);
    renderer.render(warm, new THREE.Camera());
    renderer.setRenderTarget(before);
    renderer.info.autoReset = reset;
    for (const b of batches) warm.remove(b.mesh);
    scratch.dispose();
    key = '';
    sent = renderer;
  };
  drawer.onBeforeRender = (renderer, scene, camera) => {
    if (sent !== renderer) send(renderer as THREE.WebGLRenderer);
    sort(renderer as THREE.WebGLRenderer, camera);
    for (const b of batches) {
      if (b.n === 0) continue;
      b.mesh.matrixWorld.copy(drawer.matrixWorld);
      (renderer as THREE.WebGLRenderer).renderBufferDirect(camera, scene, b.geometry, b.material, b.mesh, null as never);
    }
  };

  return {
    mesh: drawer,
    trianglesFar: Math.round(perTwig[2] * count),
    perTwig,
    setLevel(level) {
      shared.uLevel.value = level;
    },
    setDetail(next) {
      detail = next;
    },
    dispose() {
      for (const b of batches) {
        b.geometry.dispose();
        b.material.dispose();
        b.tex.dispose();
      }
      twigTex.dispose();
      drawerGeometry.dispose();
      drawerMaterial.dispose();
    },
  };
}
