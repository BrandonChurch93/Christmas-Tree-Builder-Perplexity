// The real glass balls: each with its cap, its loop and its hook, drawn at one of three levels of detail by its
// size in the picture, every level of every part one draw for all the balls that take it.
//
// A mirror ball shows the room. One picture of the room is taken from the tree's middle, with the tree and all
// that hangs on it left out, and every ball reads it along its mirrored line, as far as that line's meeting with
// the room's walls; where the line runs into the crown the ball shows the crown's dark instead. The ball that is
// largest in the picture takes a picture of its own from its own middle, with the tree in it.
//
// One mesh stands in the scene for all the balls, as one stands for the fir's twigs (src/world/tree/fraser.ts):
// when its turn comes it picks each ball's level, takes the pictures that are due, and draws every batch itself.
import * as THREE from 'three';
import { pow } from '../../core/exact';
import { sampleShare } from '../../core/samplePattern';
import { ballShape, hookFoot, hookShape } from './ballShape';
import { ornamentSettings, type Rgb } from './ornamentSettings';
import type { RoomSpace } from './roomSpace';

type V3 = readonly [number, number, number];

/** One ball as the drawing needs it, in the measure of the group it hangs in. */
export interface PlacedBall {
  centre: V3;
  radius: number;
  capRadius: number;
  /** True for the plain cup of M1, false for the crown of M2. */
  plainCap: boolean;
  /** The ball's own colour, linear. */
  colour: Rgb;
  /** The stem its hook lies over: a place on the stem's middle line and the way the stem runs. None: the hook stands straight. */
  stem: { at: V3; dir: V3 } | null;
  /** True for a ball shown with no hook at all, as the studio pictures show them. */
  noHook?: boolean;
  seed: number;
}

/** A hook as it stands: its foot in the loop, the way its shank runs, the way its stem runs (square to the shank),
 * the length from its foot to its upper curl's middle, and whether it lies on its stem. */
export interface PlacedHook {
  foot: V3;
  along: V3;
  across: V3;
  length: number;
  seated: boolean;
}

const unit = (v: V3): [number, number, number] => {
  const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

/**
 * Where a ball's hook stands. Its foot rests in the loop over the ball's top. It runs to the stem and its upper
 * curl lies over it, the stem's top against the curl's inside. A stem too near for the shortest hook, lower than
 * the foot, or farther than the hook's reach leaves the hook standing straight up, its curl in the needles.
 */
export function hookOf(ball: PlacedBall): PlacedHook {
  const H = ornamentSettings.hook;
  const foot: V3 = [ball.centre[0], ball.centre[1] + ball.radius + hookFoot(ball.capRadius), ball.centre[2]];
  // A way across for a hook with no stem to follow: turned by the ball's own seed, the same every time.
  const quarter = ball.seed % 4;
  const own: V3 = quarter === 0 ? [1, 0, 0] : quarter === 1 ? [0.7071, 0, 0.7071] : quarter === 2 ? [0, 0, 1] : [-0.7071, 0, 0.7071];
  if (!ball.stem) return { foot, along: [0, 1, 0], across: own, length: H.short, seated: false };
  const to: V3 = [ball.stem.at[0] - foot[0], ball.stem.at[1] - foot[1], ball.stem.at[2] - foot[2]];
  const far = Math.sqrt(to[0] * to[0] + to[1] * to[1] + to[2] * to[2]);
  const length = far + ornamentSettings.stem + 2 * H.strand - H.curl;
  const seated = far <= H.reach && length >= H.short && to[1] > 0.5 * far;
  const along: V3 = seated ? unit(to) : [0, 1, 0];
  const d = ball.stem.dir;
  const dot = d[0] * along[0] + d[1] * along[1] + d[2] * along[2];
  const square: V3 = [d[0] - along[0] * dot, d[1] - along[1] * dot, d[2] - along[2] * dot];
  const size = Math.sqrt(square[0] * square[0] + square[1] * square[1] + square[2] * square[2]);
  return { foot, along, across: size > 0.2 ? unit(square) : own, length: seated ? length : H.short, seated };
}

/** What the mirror keeps of each colour of light for a ball of this colour (ornamentSettings.mirror.lacquer). */
export function lacquerOf(colour: Rgb): [number, number, number] {
  const L = ornamentSettings.mirror.lacquer;
  const most = Math.max(colour[0], colour[1], colour[2], 1e-6);
  return [L.gain * pow(colour[0] / most, L.power), L.gain * pow(colour[1] / most, L.power), L.gain * pow(colour[2] / most, L.power)];
}

/** The level a ball is drawn at when its width takes this many pixels: 0 the nearest. */
export function levelFor(pixels: number): 0 | 1 | 2 {
  const L = ornamentSettings.levels;
  return pixels >= L.nearFrom ? 0 : pixels >= L.midFrom ? 1 : 2;
}

/** The crown as the shared picture's stand-in for the tree: a cone about the trunk. */
export interface Crown {
  /** The cone's point, metres over the floor. */
  height: number;
  /** How much wider the cone is a metre lower. */
  slope: number;
  /** Where the cone ends below. */
  low: number;
}

export interface BallsAsk {
  crown: Crown | null;
  /** Where the shared picture is taken, in the group's measure. */
  pictureAt: V3;
  space: RoomSpace;
}

/** What the last frame drew and what the pictures cost, for the study tool. */
export interface BallStats {
  /** Balls drawn at each level in the frame drawn last, the one with its own picture counted at the near level. */
  levels: [number, number, number];
  /** Balls that stood wholly outside that frame and were not drawn. */
  out: number;
  /** The ball that holds its own picture, or -1. */
  own: number;
  /** Pictures taken since the build: the shared one and the own one. */
  taken: [number, number];
  /** Draws and triangles of the picture taken last, each kind. */
  shared: { draws: number; triangles: number };
  ownPicture: { draws: number; triangles: number };
  /** Triangles of one ball with its hardware at each level. */
  perBall: [number, number, number];
  /** Draws of the balls themselves in the frame drawn last. */
  draws: number;
}

export interface RealBalls {
  group: THREE.Group;
  count: number;
  /** Every ball at its far level: what the scene's own count of triangles holds, as the tree's does. */
  triangles: number;
  meshes: number;
  setLevel(level: number): void;
  /** The scene's clock: a picture is kept `picture.every` seconds of it. */
  setTime(seconds: number): void;
  setSpace(space: RoomSpace): void;
  /** Says the room has changed: both pictures are made anew at the next frame. */
  stale(): void;
  stats: BallStats;
  dispose(): void;
}

/** How many times a picture of this width halves down to one pixel. */
function halvings(size: number): number {
  let n = 0;
  for (let s = size; s > 1; s = Math.floor(s / 2)) n += 1;
  return n;
}

const ROW = 64;
const WIDE = 6;

const VERT_HEAD = /* glsl */ `
uniform sampler2D tBalls;
uniform sampler2D tList;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vField;
varying vec3 vLacquer;
varying vec3 vWhat;
int ballId() {
  return int(texelFetch(tList, ivec2(gl_InstanceID % ${ROW}, gl_InstanceID / ${ROW}), 0).r + 0.5);
}
`;

const VERT_BALL = /* glsl */ `
${VERT_HEAD}
attribute vec3 capPos;
attribute vec3 capPlain;
attribute vec3 normalPlain;
attribute float mat;
void main() {
  int id = ballId();
  vec4 a = texelFetch(tBalls, ivec2(0, id), 0);
  vec4 b = texelFetch(tBalls, ivec2(1, id), 0);
  vec4 c = texelFetch(tBalls, ivec2(2, id), 0);
  float plain = texelFetch(tBalls, ivec2(4, id), 0).w;
  vec3 cp = mix(capPos, capPlain, plain);
  vec3 n = mix(normal, normalPlain, plain);
  vec3 p = position * a.w + cp * c.x;
  // The ball is turned about its own upright so that its loop stands across its hook.
  vec3 local = a.xyz + vec3(c.y * p.x - c.z * p.z, p.y, c.z * p.x + c.y * p.z);
  vec3 turned = vec3(c.y * n.x - c.z * n.z, n.y, c.z * n.x + c.y * n.z);
  vec4 world = modelMatrix * vec4(local, 1.0);
  vWorld = world.xyz;
  vNormal = mat3(modelMatrix) * turned;
  vField = mat < 0.5 ? position + cp * (c.x / a.w) : cp;
  vLacquer = b.rgb;
  vWhat = vec3(mat, c.w, b.w);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const VERT_HOOK = /* glsl */ `
${VERT_HEAD}
attribute vec4 wire;
uniform vec2 uWire;
uniform vec3 uTwist;
void main() {
  int id = ballId();
  vec4 b = texelFetch(tBalls, ivec2(1, id), 0);
  vec4 c = texelFetch(tBalls, ivec2(2, id), 0);
  vec4 f = texelFetch(tBalls, ivec2(3, id), 0);
  vec3 along = texelFetch(tBalls, ivec2(4, id), 0).xyz;
  vec3 across = texelFetch(tBalls, ivec2(5, id), 0).xyz;
  vec3 side = cross(across, along);
  // The shank's true length is added to the line, and the pair goes on twisting along it.
  float turn = wire.z + position.z * (f.w - uTwist.y - uTwist.z) * uTwist.x;
  vec3 out1 = side * wire.x + along * wire.y;
  vec3 strand = cos(turn) * out1 + sin(turn) * across;
  vec3 round = cos(wire.w) * out1 + sin(wire.w) * across;
  vec3 local = f.xyz + side * position.x + along * (position.y + position.z * f.w) + strand * uWire.x + round * uWire.y;
  vec4 world = modelMatrix * vec4(local, 1.0);
  vWorld = world.xyz;
  vNormal = mat3(modelMatrix) * round;
  vField = position;
  vLacquer = b.rgb;
  vWhat = vec3(2.0, c.w, b.w);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const FRAG = /* glsl */ `
uniform samplerCube tRoom;
uniform float uOwn;
uniform mat4 uToBox;
uniform mat3 uFromBox;
uniform vec3 uBoxMin;
uniform vec3 uBoxMax;
uniform vec3 uTakenAt;
uniform mat4 uToTree;
uniform vec3 uCone;
uniform vec4 uCrown;
uniform float uLods;
uniform float uGlass;
uniform vec2 uWave;
uniform vec4 uPits;
uniform vec4 uDust;
uniform vec3 uBrass;
uniform vec4 uBrassIs;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vField;
varying vec3 vLacquer;
varying vec3 vWhat;

float hash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

// One speck in a cell of a grid, or none: 1 at its middle, 0 outside it.
float speck(vec3 p, float share, float size, float seed) {
  vec3 cell = floor(p);
  if (hash3(cell + seed) > share) return 0.0;
  vec3 at = 0.25 + 0.5 * vec3(hash3(cell + seed + 1.7), hash3(cell + seed + 5.3), hash3(cell + seed + 9.1));
  float wide = size * (0.4 + 0.6 * hash3(cell + seed + 2.9));
  return 1.0 - smoothstep(wide * 0.6, wide, length(fract(p) - at));
}

// The room along a line from a place: the picture read toward where the line meets the room's walls.
vec3 room(vec3 from, vec3 way, float blur) {
  if (uOwn > 0.5) return textureLod(tRoom, way, blur).rgb;
  vec3 p = (uToBox * vec4(from, 1.0)).xyz;
  vec3 d = mat3(uToBox) * way;
  vec3 wall = mix(uBoxMin, uBoxMax, step(0.0, d));
  vec3 toward = mix(vec3(-1.0), vec3(1.0), step(0.0, d));
  vec3 t3 = (wall - p) * toward / max(abs(d), vec3(1e-6));
  float t = max(0.0, min(min(t3.x, t3.y), t3.z));
  vec3 seen = textureLod(tRoom, uFromBox * (p + d * t - uTakenAt), blur).rgb;
  if (uCrown.a <= 0.0) return seen;
  // The crown stands in the line's way for as long as the line runs inside its cone.
  vec3 q = (uToTree * vec4(from, 1.0)).xyz;
  vec3 e = mat3(uToTree) * way;
  float inside = 0.0;
  float stride = 0.03;
  float at = 0.02;
  for (int i = 0; i < 8; i += 1) {
    vec3 s = q + e * at;
    float r = uCone.y * (uCone.x - s.y);
    float within = s.y > uCone.z && s.y < uCone.x ? 1.0 - smoothstep(r * 0.85, r, length(s.xz)) : 0.0;
    inside += within * stride;
    at += stride;
    stride *= 1.45;
  }
  return mix(seen, uCrown.rgb, 1.0 - exp(-uCrown.a * inside));
}

void main() {
  vec3 eye = normalize(cameraPosition - vWorld);
  vec3 n = normalize(vNormal);
  vec3 col;
  if (vWhat.x < 0.5) {
    // Mirror glass: the room, tinted by the lacquer; the bare face of the glass adds its own white at a low angle.
    if (dot(n, eye) < 0.0) n = -n;
    vec3 b = normalize(vField);
    float k = uWave.y;
    vec3 g = vec3(sin(b.y * k + vWhat.y), sin(b.z * k * 1.31 + vWhat.y * 1.7), sin(b.x * k * 0.83 + vWhat.y * 2.3));
    n = normalize(n + uWave.x * (g - n * dot(g, n)));
    float facing = max(dot(n, eye), 0.0);
    float face = uGlass + (1.0 - uGlass) * pow(1.0 - facing, 5.0);
    vec3 seen = room(vWorld, reflect(-eye, n), 0.0);
    // A speck smaller than a pixel is left out, so that a far ball does not glitter with them.
    float pitFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b * uPits.x)));
    float dustFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b * uDust.x)));
    float pit = pitFine * speck(b * uPits.x, uPits.y, uPits.z, vWhat.y);
    col = seen * (face + (1.0 - face) * vLacquer * mix(1.0, uPits.w, pit));
    float dust = dustFine * speck(b * uDust.x + 7.3, uDust.y, uDust.z, vWhat.y + 3.1) * smoothstep(-0.2, 0.6, b.y);
    col = mix(col, room(vWorld, n, uLods - 2.0) * uDust.w, dust);
  } else {
    // Brass, as sheet and as wire: a rough mirror of its own colour. The sheet carries the fine marks of its press.
    if (dot(n, eye) < 0.0) n = -n;
    float rough = vWhat.x < 1.5 ? uBrassIs.x : uBrassIs.y;
    if (vWhat.x < 1.5) {
      float mark = sin(vField.y * uBrassIs.z + 3.0 * sin(atan(vField.z, vField.x) * 5.0 + vWhat.y));
      n = normalize(n + vec3(0.0, uBrassIs.w * mark, 0.0));
    }
    float facing = max(dot(n, eye), 0.0);
    float face = pow(1.0 - facing, 5.0);
    col = room(vWorld, reflect(-eye, n), rough * uLods) * mix(uBrass, vec3(1.0), face);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

export function buildRealBalls(balls: readonly PlacedBall[], ask: BallsAsk): RealBalls {
  const S = ornamentSettings;
  const count = balls.length;
  const group = new THREE.Group();
  group.name = 'glass balls';
  group.userData = { part: 'ornaments' };

  // What the drawing reads of each ball: six fours of numbers.
  const data = new Float32Array(Math.max(1, count) * WIDE * 4);
  const hooks = balls.map(hookOf);
  balls.forEach((ball, i) => {
    const hook = hooks[i]!;
    const lacquer = lacquerOf(ball.colour);
    // The loop stands across the hook: the cap's own x runs the way the stem does, as seen from above.
    const flat = Math.sqrt(hook.across[0] * hook.across[0] + hook.across[2] * hook.across[2]);
    const turn: [number, number] = flat > 1e-3 ? [hook.across[0] / flat, hook.across[2] / flat] : [1, 0];
    data.set([
      ball.centre[0], ball.centre[1], ball.centre[2], ball.radius,
      lacquer[0], lacquer[1], lacquer[2], 0,
      ball.capRadius, turn[0], turn[1], (ball.seed % 997) * 0.37,
      hook.foot[0], hook.foot[1], hook.foot[2], hook.length,
      hook.along[0], hook.along[1], hook.along[2], ball.plainCap ? 1 : 0,
      hook.across[0], hook.across[1], hook.across[2], 0,
    ], i * WIDE * 4);
  });
  const ballTex = new THREE.DataTexture(data, WIDE, Math.max(1, count), THREE.RGBAFormat, THREE.FloatType);
  ballTex.needsUpdate = true;

  // The two pictures of the room.
  const P = S.picture;
  const target = (size: number): THREE.WebGLCubeRenderTarget => new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const sharedRT = target(P.size);
  const ownRT = target(P.ownSize);
  const sharedCam = new THREE.CubeCamera(0.05, P.far, sharedRT);
  const ownCam = new THREE.CubeCamera(P.near, P.far, ownRT);

  let space = ask.space;
  let level = 1;
  const M = S.mirror;
  const common = {
    tBalls: { value: ballTex },
    uToBox: { value: new THREE.Matrix4() },
    uFromBox: { value: new THREE.Matrix3() },
    uBoxMin: { value: new THREE.Vector3() },
    uBoxMax: { value: new THREE.Vector3() },
    uTakenAt: { value: new THREE.Vector3() },
    uToTree: { value: new THREE.Matrix4() },
    uCone: { value: new THREE.Vector3(ask.crown?.height ?? 0, ask.crown?.slope ?? 0, ask.crown?.low ?? 0) },
    uCrown: { value: new THREE.Vector4(0, 0, 0, ask.crown ? S.crown.thick : 0) },
    uGlass: { value: M.glass },
    uWave: { value: new THREE.Vector2(M.wave.turn, M.wave.count) },
    uPits: { value: new THREE.Vector4(M.pits.cells / 2, M.pits.share, M.pits.size, M.pits.keeps) },
    uDust: { value: new THREE.Vector4(M.dust.cells / 2, M.dust.share, M.dust.size, M.dust.gives) },
    uBrass: { value: new THREE.Vector3(...S.brass.colour) },
    uBrassIs: { value: new THREE.Vector4(S.brass.capRough, S.brass.wireRough, S.brass.marks, S.brass.marksTurn) },
  };
  const pictureUniforms = (own: boolean): Record<string, THREE.IUniform> => ({
    tRoom: { value: (own ? ownRT : sharedRT).texture },
    uOwn: { value: own ? 1 : 0 },
    uLods: { value: halvings(own ? P.ownSize : P.size) },
  });

  interface Batch { mesh: THREE.Mesh; geometry: THREE.InstancedBufferGeometry; material: THREE.ShaderMaterial; list: Float32Array; tex: THREE.DataTexture; n: number; triangles: number }
  const batches: Batch[] = [];
  const rows = Math.max(1, Math.ceil(count / ROW));
  const batch = (name: string, geometry: THREE.InstancedBufferGeometry, triangles: number, vertexShader: string, own: boolean, extra: Record<string, THREE.IUniform>): Batch => {
    const list = new Float32Array(ROW * rows);
    const tex = new THREE.DataTexture(list, ROW, rows, THREE.RedFormat, THREE.FloatType);
    tex.needsUpdate = true;
    const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader: FRAG, uniforms: { ...common, ...pictureUniforms(own), ...extra, tList: { value: tex } }, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.frustumCulled = false;
    const made = { mesh, geometry, material, list, tex, n: 0, triangles };
    batches.push(made);
    return made;
  };
  const perBall: [number, number, number] = [0, 0, 0];
  const bodies: Batch[] = [];
  const hookBatches: Batch[] = [];
  const geometries: THREE.InstancedBufferGeometry[] = [];
  const H = S.hook;
  for (const lv of [0, 1, 2] as const) {
    const shape = ballShape(lv);
    const body = new THREE.InstancedBufferGeometry();
    body.setAttribute('position', new THREE.BufferAttribute(shape.ball, 3));
    body.setAttribute('capPos', new THREE.BufferAttribute(shape.cap, 3));
    body.setAttribute('normal', new THREE.BufferAttribute(shape.normal, 3));
    body.setAttribute('capPlain', new THREE.BufferAttribute(shape.capPlain, 3));
    body.setAttribute('normalPlain', new THREE.BufferAttribute(shape.normalPlain, 3));
    body.setAttribute('mat', new THREE.BufferAttribute(shape.mat, 1));
    body.setIndex(new THREE.BufferAttribute(shape.index, 1));
    const bent = hookShape(lv);
    const hook = new THREE.InstancedBufferGeometry();
    hook.setAttribute('position', new THREE.BufferAttribute(bent.line, 3));
    hook.setAttribute('wire', new THREE.BufferAttribute(bent.wire, 4));
    hook.setIndex(new THREE.BufferAttribute(bent.index, 1));
    geometries.push(body, hook);
    perBall[lv] = shape.triangles + bent.triangles;
    // Two strands wind round the line at the near level; farther off one wire as thick as the pair stands on it.
    const wire = { uWire: { value: lv === 0 ? new THREE.Vector2(H.strand, H.strand) : new THREE.Vector2(0, 1.8 * H.strand) }, uTwist: { value: new THREE.Vector3(2 * Math.PI * H.twist, H.curl, bent.shank) } };
    bodies.push(batch(`glass balls level ${lv}`, body, shape.triangles, VERT_BALL, false, {}));
    hookBatches.push(batch(`ornament hooks level ${lv}`, hook, bent.triangles, VERT_HOOK, false, wire));
    if (lv === 0) {
      bodies.push(batch('glass ball with its own picture', body, shape.triangles, VERT_BALL, true, {}));
      hookBatches.push(batch('ornament hook with its own picture', hook, bent.triangles, VERT_HOOK, true, wire));
    }
  }
  // Each list in the order it was made: the near level, the near level with its own picture, the middle, the far.
  const [bodyNear, bodyOwn, bodyMid, bodyFar] = bodies as [Batch, Batch, Batch, Batch];
  const [hookNear, hookOwn, hookMid, hookFar] = hookBatches as [Batch, Batch, Batch, Batch];
  const bodyAt = [bodyNear, bodyMid, bodyFar];
  const hookAt = [hookNear, hookMid, hookFar];

  const stats: BallStats = { levels: [0, 0, 0], out: 0, own: -1, taken: [0, 0], shared: { draws: 0, triangles: 0 }, ownPicture: { draws: 0, triangles: 0 }, perBall, draws: 0 };

  const drawerGeometry = new THREE.BufferGeometry();
  drawerGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const drawerMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });
  const drawer = new THREE.Mesh(drawerGeometry, drawerMaterial);
  drawer.name = 'glass balls';
  drawer.frustumCulled = false;
  drawer.userData = { part: 'glass-balls' };
  group.add(drawer);

  // The batches are not in the scene, so nothing sends their corners to the graphics card. Once, before their
  // first draw, they are drawn with no balls into a picture of one pixel, which sends them (as the fir's are).
  let sent: THREE.WebGLRenderer | null = null;
  const send = (renderer: THREE.WebGLRenderer): void => {
    const warm = new THREE.Scene();
    for (const b of batches) {
      b.geometry.instanceCount = 0;
      warm.add(b.mesh);
    }
    const scratch = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(scratch);
    renderer.render(warm, new THREE.Camera());
    renderer.setRenderTarget(before);
    for (const b of batches) warm.remove(b.mesh);
    scratch.dispose();
    sent = renderer;
  };

  // The pictures: when each was taken on the scene's clock, and for which ball the own one.
  let time = 0;
  let sharedAt: number | null = null;
  let ownAt: number | null = null;
  let ownOf = -1;
  let taking = false;
  const due = (at: number | null): boolean => at === null || (sampleShare.value === 0 && (P.every > 0 ? Math.abs(time - at) >= P.every : time !== at));
  const place = new THREE.Vector3();
  const take = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.CubeCamera, hide: THREE.Object3D | null, into: { draws: number; triangles: number }): void => {
    const info = renderer.info.render;
    const [calls, triangles, points, lines] = [info.calls, info.triangles, info.points, info.lines];
    const shown = hide ? hide.visible : true;
    if (hide) hide.visible = false;
    taking = true;
    info.calls = 0;
    info.triangles = 0;
    try {
      camera.update(renderer, scene);
    } finally {
      taking = false;
      if (hide) hide.visible = shown;
    }
    into.draws = info.calls;
    into.triangles = info.triangles;
    // The frame's own count holds the frame, not the picture.
    info.calls = calls;
    info.triangles = triangles;
    info.points = points;
    info.lines = lines;
  };
  // All that turns with the tree: the highest of the group's elders that is not the scene itself.
  const withTree = (): THREE.Object3D => {
    let o: THREE.Object3D = group;
    while (o.parent && !(o.parent as THREE.Scene).isScene) o = o.parent;
    return o;
  };

  const inverse = new THREE.Matrix4();
  const eye = new THREE.Vector3();
  const size = new THREE.Vector2();
  const boxPlace = new THREE.Vector3();
  const sight = new THREE.Matrix4();
  const frustum = new THREE.Frustum();
  const round = new THREE.Sphere();
  const inSight = new Uint8Array(Math.max(1, count));
  drawer.onBeforeRender = (r, sc, camera) => {
    // While a picture of the room is taken nothing of the balls is in it.
    if (taking || count === 0) return;
    const renderer = r as THREE.WebGLRenderer;
    const scene = sc as THREE.Scene;
    if (sent !== renderer) send(renderer);

    // Each ball's level, by its width in pixels; the widest takes its own picture once it is wide enough.
    const to = renderer.getRenderTarget();
    const height = to ? to.height : renderer.getDrawingBufferSize(size).y;
    const px = (height * camera.projectionMatrix.elements[5]!) / 2;
    inverse.copy(drawer.matrixWorld).invert();
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
    for (const b of batches) b.n = 0;
    let widest = -1;
    let most: number = P.ownFrom;
    const wide = (i: number): number => {
      const c = balls[i]!.centre;
      const far = Math.sqrt((c[0] - eye.x) * (c[0] - eye.x) + (c[1] - eye.y) * (c[1] - eye.y) + (c[2] - eye.z) * (c[2] - eye.z));
      return (2 * balls[i]!.radius * px) / Math.max(far, 1e-4);
    };
    // A ball that stands wholly outside the picture is not drawn, and is never the one with a picture of its own.
    sight.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(sight);
    stats.out = 0;
    for (let i = 0; i < count; i += 1) {
      const c = balls[i]!.centre;
      round.center.set(c[0], c[1], c[2]).applyMatrix4(drawer.matrixWorld);
      round.radius = balls[i]!.radius + S.levels.reach;
      inSight[i] = frustum.intersectsSphere(round) ? 1 : 0;
      if (!inSight[i]) stats.out += 1;
    }
    for (let i = 0; i < count; i += 1) {
      if (!inSight[i]) continue;
      const w = wide(i);
      if (w >= most) {
        most = w;
        widest = i;
      }
    }
    stats.levels = [0, 0, 0];
    for (let i = 0; i < count; i += 1) {
      if (!inSight[i]) continue;
      const lv = i === widest ? 0 : levelFor(wide(i));
      stats.levels[lv] += 1;
      const [body, hook] = i === widest ? [bodyOwn, hookOwn] : [bodyAt[lv]!, hookAt[lv]!];
      body.list[body.n] = i;
      body.n += 1;
      if (balls[i]!.noHook) continue;
      hook.list[hook.n] = i;
      hook.n += 1;
    }
    stats.own = widest;

    // The pictures that are due.
    if (due(sharedAt)) {
      place.set(ask.pictureAt[0], ask.pictureAt[1], ask.pictureAt[2]).applyMatrix4(drawer.matrixWorld);
      sharedCam.position.copy(place);
      take(renderer, scene, sharedCam, withTree(), stats.shared);
      sharedAt = time;
      stats.taken[0] += 1;
      boxPlace.copy(place).applyMatrix4(space.toBox);
      common.uTakenAt.value.copy(boxPlace);
    }
    if (widest >= 0 && (ownOf !== widest || due(ownAt))) {
      const c = balls[widest]!.centre;
      ownCam.position.set(c[0], c[1], c[2]).applyMatrix4(drawer.matrixWorld);
      take(renderer, scene, ownCam, null, stats.ownPicture);
      ownAt = time;
      ownOf = widest;
      stats.taken[1] += 1;
    }

    common.uToBox.value.copy(space.toBox);
    common.uFromBox.value.setFromMatrix4(space.toBox).transpose();
    common.uBoxMin.value.set(space.min[0], space.min[1], space.min[2]);
    common.uBoxMax.value.set(space.max[0], space.max[1], space.max[2]);
    common.uToTree.value.copy(inverse);
    const tone = S.crown.colour;
    common.uCrown.value.set(tone[0] * level, tone[1] * level, tone[2] * level, ask.crown ? S.crown.thick : 0);

    stats.draws = 0;
    for (const b of batches) {
      if (b.n === 0) continue;
      b.geometry.instanceCount = b.n;
      b.tex.needsUpdate = true;
      b.mesh.matrixWorld.copy(drawer.matrixWorld);
      renderer.renderBufferDirect(camera, scene, b.geometry, b.material, b.mesh, null as never);
      stats.draws += 1;
    }
  };

  return {
    group,
    count,
    triangles: perBall[2] * count,
    meshes: 1,
    setLevel(next) {
      if (next === level) return;
      level = next;
      sharedAt = null;
      ownAt = null;
    },
    setTime(seconds) {
      time = seconds;
    },
    setSpace(next) {
      if (next.name === space.name) return;
      space = next;
      sharedAt = null;
      ownAt = null;
    },
    stale() {
      sharedAt = null;
      ownAt = null;
    },
    stats,
    dispose() {
      for (const g of geometries) g.dispose();
      for (const b of batches) {
        b.material.dispose();
        b.tex.dispose();
      }
      ballTex.dispose();
      sharedRT.dispose();
      ownRT.dispose();
      drawerGeometry.dispose();
      drawerMaterial.dispose();
    },
  };
}
