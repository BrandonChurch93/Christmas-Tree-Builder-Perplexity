// The bulbs of a strand as they are drawn (kit/02-SUBJECT.md, The lights). One door for the scene:
// buildBulbs(tree, strand, bulb, colours). With the lights' word off, or on a tree that is not the real fir, it
// hands back the stand-in's points as they are. With the real strand it draws the micro bulb (a small clear glass
// with a rounded tip in a dark green socket with a flat tab, references/approved L1) and the wire the strand laid.
//
// The shape handed back is the stand-in's, whole: mesh, count, triangles, setTime, shown, setShown, dispose.
// `mesh` is one instanced mesh with one instance a bulb, as the stand-in's is: an instance's matrix holds the
// bulb's place (and here its direction too), its instance colour the bulb's colour times its brightness, and a bulb
// that is not drawn has a matrix of nothing. Sockets and wire hang under that mesh as its children.
import * as THREE from 'three';
import * as exact from '../../core/exact';
import { lookSettings } from '../../core/lookSettings';
import { hash01 } from '../../core/random';
import { shadeOf, shadeTextures, type NeedleLight, type ShadeTextures } from '../tree/fraser';
import type { GrownTree } from '../tree/grow';
import { buildStandInBulbs, motionLevel, type StandInBulbs } from './standin';
import { BULB_FLOATS, WIRE_FLOATS, WIRE_WIDTH, strandIsReal, type Strand } from './strand';

export interface Bulbs extends StandInBulbs {
  /** True when the real strand is drawn: the laid wire and, for the micro bulb, its glass and socket. */
  readonly real: boolean;
  /** How many draws the strand takes. */
  readonly draws: number;
  /** The share of the strand that is drawn now, as setShown was last told: from, and up to but not, to. */
  readonly range: readonly [number, number];
}

export interface BulbsAsk {
  /** The fine shapes, for a picture taken from close. Left out: the shapes for the whole tree in the picture. */
  fine?: boolean;
  /** False draws no wire. */
  wire?: boolean;
  /** The light the tree stands in, as buildTree was given it: wire and sockets stand in it too. Left out: the living room's. */
  light?: NeedleLight;
}

// The light of the room on a thing in the crown, as the bark of the limbs has it (src/world/tree/limbs.ts): the sky
// and the four lamps, each less where the crown's own shade hides it. A round thing: no side of it is told apart.
const ROOM_LIGHT = /* glsl */ `
precision highp sampler3D;
uniform sampler3D tLit;
uniform sampler3D tSky;
uniform vec3 uShadeMin;
uniform vec3 uShadeSize;
uniform vec2 uInnerLit;
uniform vec3 uSkyUp;
uniform vec3 uSkyDown;
uniform vec3 uLightAt[4];
uniform vec3 uLightColour[4];
uniform float uRound;
vec3 roomLight(vec3 own, vec3 world) {
  vec3 box = (own - uShadeMin) / uShadeSize;
  vec4 lit = texture(tLit, box);
  vec3 light = mix(uSkyDown, uSkyUp, 0.5) * mix(uInnerLit.x, 1.0, texture(tSky, box).r);
  for (int i = 0; i < 4; i += 1) {
    vec3 toLight = uLightAt[i] - world;
    light += uLightColour[i] / max(dot(toLight, toLight), 0.09) * mix(uInnerLit.y, 1.0, lit[i]) * uRound;
  }
  return light;
}`;

/** The uniforms of ROOM_LIGHT for a tree in a light. `shade` is the crown's own, or one that shades nothing. */
function roomLightUniforms(light: NeedleLight, shade: ShadeTextures): Record<string, THREE.IUniform> {
  const B = lookSettings.fraser.bark;
  return {
    tLit: { value: shade.lit },
    tSky: { value: shade.sky },
    uShadeMin: { value: shade.min },
    uShadeSize: { value: shade.size },
    uInnerLit: { value: new THREE.Vector2(B.innerShade, B.innerLit) },
    uSkyUp: { value: new THREE.Vector3(...light.skyUp) },
    uSkyDown: { value: new THREE.Vector3(...light.skyDown) },
    uLightAt: { value: light.lights.map((l) => new THREE.Vector3(l.at[0], l.at[1], l.at[2])) },
    uLightColour: { value: light.lights.map((l) => new THREE.Vector3(l.colour[0], l.colour[1], l.colour[2])) },
    uRound: { value: lookSettings.lights.wire.round },
  };
}

/** Pixels a metre takes at one metre from the lens, told to every shader of the strand before it draws. */
function pixelsTeller(px: { value: number }): THREE.Object3D['onBeforeRender'] {
  const size = new THREE.Vector2();
  return (renderer, _scene, camera) => {
    const target = renderer.getRenderTarget();
    const height = target ? target.height : renderer.getDrawingBufferSize(size).y;
    px.value = (height * (camera as THREE.PerspectiveCamera).projectionMatrix.elements[5]!) / 2;
  };
}

/** A shape turned round the y axis: rings of [radius, y, normal out, normal up], closed with a point at `tip` if given. */
function turnedShape(rings: readonly (readonly [number, number, number, number])[], sides: number, tip: number | null, into: { position: number[]; normal: number[]; index: number[] }): void {
  const first = into.position.length / 3;
  for (const [r, y, nr, ny] of rings) {
    const n = Math.sqrt(nr * nr + ny * ny) || 1;
    for (let s = 0; s < sides; s += 1) {
      const a = (s / sides) * Math.PI * 2;
      const c = exact.cos(a);
      const d = exact.sin(a);
      into.position.push(c * r, y, d * r);
      into.normal.push((c * nr) / n, ny / n, (d * nr) / n);
    }
  }
  for (let k = 0; k + 1 < rings.length; k += 1) {
    for (let s = 0; s < sides; s += 1) {
      const a = first + k * sides + s;
      const b = first + k * sides + ((s + 1) % sides);
      into.index.push(a, a + sides, b, b, a + sides, b + sides);
    }
  }
  if (tip !== null) {
    const top = into.position.length / 3;
    into.position.push(0, tip, 0);
    into.normal.push(0, 1, 0);
    const last = first + (rings.length - 1) * sides;
    for (let s = 0; s < sides; s += 1) into.index.push(last + s, top, last + ((s + 1) % sides));
  }
}

function shapeGeometry(shape: { position: number[]; normal: number[]; index: number[] }): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(shape.position), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(shape.normal), 3));
  g.setIndex(shape.index);
  return g;
}

/** The glass of a micro bulb, its middle at the origin, its tip up the y axis. */
function glassGeometry(fine: boolean): THREE.BufferGeometry {
  const G = lookSettings.lights.micro.glass;
  const half = G.length / 2;
  const shoulder = -half + G.length * G.shoulder;
  const rings: [number, number, number, number][] = [[G.radius * 0.9, -half, 1, 0]];
  if (fine) rings.push([G.radius, -half + G.length * 0.3, 1, 0]);
  rings.push([G.radius, shoulder, 1, fine ? 0 : 0.5]);
  // The rounded tip: a quarter of an oval from the shoulder to the point.
  const steps = fine ? 5 : 1;
  for (let j = 1; j < steps; j += 1) {
    const a = (j / steps) * (Math.PI / 2);
    rings.push([G.radius * exact.cos(a), shoulder + (half - shoulder) * exact.sin(a), exact.cos(a) * (half - shoulder), exact.sin(a) * G.radius]);
  }
  const shape = { position: [] as number[], normal: [] as number[], index: [] as number[] };
  turnedShape(rings, fine ? G.fineSides : G.sides, half, shape);
  return shapeGeometry(shape);
}

/** The socket of a micro bulb under its glass, with its flat tab on one side. */
function socketGeometry(fine: boolean): THREE.BufferGeometry {
  const G = lookSettings.lights.micro.glass;
  const S = lookSettings.lights.micro.socket;
  const top = -G.length / 2 + 0.0005;
  const bottom = top - S.length;
  const shape = { position: [] as number[], normal: [] as number[], index: [] as number[] };
  turnedShape([[S.radius * 0.85, bottom, 1, 0], [S.radius, top, 1, 0]], fine ? S.fineSides : S.sides, null, shape);
  if (fine) turnedShape([[S.radius * 0.85, bottom, 0, -1]], S.fineSides, null, shape);
  // The tab: one flat piece that stands out from the socket's side, seen from both its faces.
  const at = shape.position.length / 3;
  const y0 = top - S.tabLength;
  shape.position.push(S.radius * 0.6, y0, 0, S.radius * 0.6 + S.tab, y0, 0, S.radius * 0.6 + S.tab, top, 0, S.radius * 0.6, top, 0);
  shape.normal.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1);
  shape.index.push(at, at + 1, at + 2, at, at + 2, at + 3);
  if (fine) {
    // The bottom is closed for a picture from close.
    const centre = shape.position.length / 3;
    shape.position.push(0, bottom, 0);
    shape.normal.push(0, -1, 0);
    const ring = S.fineSides * 2;
    for (let s = 0; s < S.fineSides; s += 1) shape.index.push(ring + s, ring + ((s + 1) % S.fineSides), centre);
  }
  return shapeGeometry(shape);
}

const GLASS_VERTEX = /* glsl */ `
uniform float uPx;
uniform float uLeast;
uniform float uWidth;
varying vec3 vColour;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  // How wide the glass is in the picture. Narrower than the least, it is drawn that wide and as much dimmer.
  vec4 centre = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float across = uWidth * uPx / max(1e-4, -centre.z);
  float grow = max(1.0, uLeast / max(across, 1e-4));
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position * grow, 1.0);
  vNormal = normalMatrix * mat3(instanceMatrix) * normal;
  vView = -mv.xyz;
  vColour = instanceColor / (grow * grow);
  gl_Position = projectionMatrix * mv;
}`;

const GLASS_FRAGMENT = /* glsl */ `
uniform float uBody;
uniform float uCore;
uniform float uCoreTight;
varying vec3 vColour;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  // The whole glass glows, and most where the lens looks straight through it at the filament.
  float facing = abs(dot(normalize(vNormal), normalize(vView)));
  gl_FragColor = vec4(vColour * (uBody + uCore * pow(facing, uCoreTight)), 1.0);
}`;

const SOCKET_VERTEX = /* glsl */ `${ROOM_LIGHT}
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLight;
void main() {
  vec4 own = instanceMatrix * vec4(position, 1.0);
  vec4 mv = modelViewMatrix * own;
  vNormal = normalMatrix * mat3(instanceMatrix) * normal;
  vView = -mv.xyz;
  vLight = roomLight(own.xyz, (modelMatrix * own).xyz);
  gl_Position = projectionMatrix * mv;
}`;

const SOCKET_FRAGMENT = /* glsl */ `
uniform vec3 uColour;
uniform float uLevel;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLight;
void main() {
  float facing = abs(dot(normalize(vNormal), normalize(vView)));
  gl_FragColor = vec4(uColour * vLight * uLevel * (0.45 + 0.55 * facing), 1.0);
}`;

const WIRE_VERTEX = /* glsl */ `${ROOM_LIGHT}
attribute vec3 along;
attribute vec3 mark;
uniform float uPx;
uniform float uWidth;
uniform float uGone;
uniform float uWhole;
varying float vSide;
varying float vAt;
varying float vShare;
varying float vPixels;
varying float vFade;
varying vec3 vLight;
void main() {
  vLight = roomLight(position, (modelMatrix * vec4(position, 1.0)).xyz);
  // One ribbon that turns its flat side to the lens: each point steps half the wire's width to its side.
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 run = normalize((modelViewMatrix * vec4(along, 0.0)).xyz);
  vec3 side = cross(run, normalize(mv.xyz));
  float sideLength = length(side);
  side = sideLength > 1e-4 ? side / sideLength : vec3(1.0, 0.0, 0.0);
  float pixels = uWidth * uPx / max(1e-4, -mv.z);
  // Never drawn narrower than a pixel: it fades instead, and is gone where it is too thin to draw.
  float wide = uWidth * max(1.0, 1.0 / max(pixels, 1e-4));
  mv.xyz += side * mark.x * wide * 0.5;
  vSide = mark.x;
  vAt = mark.y;
  vShare = mark.z;
  vPixels = pixels;
  vFade = smoothstep(uGone, uWhole, pixels);
  gl_Position = vFade > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
}`;

const WIRE_FRAGMENT = /* glsl */ `
uniform vec3 uColour;
uniform float uLevel;
uniform float uTwist;
uniform float uFrom;
uniform float uTo;
varying float vSide;
varying float vAt;
varying float vShare;
varying float vPixels;
varying float vFade;
varying vec3 vLight;
void main() {
  if (vShare < uFrom || vShare >= uTo) discard;
  // Two round strands twisted round each other: each swings from one side of the ribbon to the other.
  float swing = 0.5 * sin(6.2831853 * vAt / uTwist);
  float off = min(abs(vSide - swing), abs(vSide + swing));
  float bump = sqrt(max(0.0, 1.0 - (off / 0.56) * (off / 0.56)));
  float twisted = 0.3 + 0.7 * bump;
  // From far the twist is smaller than a pixel and the wire is one even line.
  float shade = mix(0.75, twisted, smoothstep(2.0, 5.0, vPixels));
  gl_FragColor = vec4(uColour * vLight * uLevel * shade, vFade);
}`;

interface WirePart {
  mesh: THREE.Mesh;
  triangles: number;
  setShown(from: number, to: number): void;
  dispose(): void;
}

/** The laid wire as one ribbon, in pieces of about `piece` metres and in no more than `pieces` of them. */
function buildWire(strand: Strand, px: { value: number }, room: Record<string, THREE.IUniform>): WirePart {
  const W = lookSettings.lights.wire;
  // The wire's length up to each of its points, and the points kept: one every `piece` metres, and the last.
  const n = strand.wirePoints;
  const length = new Float64Array(n);
  for (let i = 1; i < n; i += 1) {
    const o = i * WIRE_FLOATS;
    const dx = strand.wire[o]! - strand.wire[o - 3]!;
    const dy = strand.wire[o + 1]! - strand.wire[o - 2]!;
    const dz = strand.wire[o + 2]! - strand.wire[o - 1]!;
    length[i] = length[i - 1]! + Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  const whole = length[n - 1]! || 1;
  const piece = Math.max(W.piece, whole / W.pieces);
  const kept: number[] = [0];
  for (let i = 1; i < n - 1; i += 1) if (length[i]! - length[kept[kept.length - 1]!]! >= piece) kept.push(i);
  if (n > 1) kept.push(n - 1);
  const points = kept.length;
  const position = new Float32Array(points * 2 * 3);
  const along = new Float32Array(points * 2 * 3);
  const mark = new Float32Array(points * 2 * 3);
  for (let k = 0; k < points; k += 1) {
    const a = kept[Math.max(0, k - 1)]! * WIRE_FLOATS;
    const b = kept[Math.min(points - 1, k + 1)]! * WIRE_FLOATS;
    const o = kept[k]! * WIRE_FLOATS;
    let tx = strand.wire[b]! - strand.wire[a]!;
    let ty = strand.wire[b + 1]! - strand.wire[a + 1]!;
    let tz = strand.wire[b + 2]! - strand.wire[a + 2]!;
    const t = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
    tx /= t;
    ty /= t;
    tz /= t;
    for (let side = 0; side < 2; side += 1) {
      const q = (k * 2 + side) * 3;
      position.set([strand.wire[o]!, strand.wire[o + 1]!, strand.wire[o + 2]!], q);
      along.set([tx, ty, tz], q);
      mark.set([side === 0 ? -1 : 1, length[kept[k]!]!, length[kept[k]!]! / whole], q);
    }
  }
  const index: number[] = [];
  for (let k = 0; k + 1 < points; k += 1) index.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 2, k * 2 + 1, k * 2 + 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('along', new THREE.BufferAttribute(along, 3));
  geometry.setAttribute('mark', new THREE.BufferAttribute(mark, 3));
  geometry.setIndex(index);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...room,
      uPx: px,
      uWidth: { value: WIRE_WIDTH },
      uGone: { value: W.gone },
      uWhole: { value: W.whole },
      uColour: { value: new THREE.Vector3(...W.colour) },
      uLevel: { value: W.level },
      uTwist: { value: W.twist },
      uFrom: { value: 0 },
      uTo: { value: 2 },
    },
    vertexShader: WIRE_VERTEX,
    fragmentShader: WIRE_FRAGMENT,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'strand wire';
  mesh.userData = { part: 'strand-wire' };
  mesh.frustumCulled = false;
  mesh.onBeforeRender = pixelsTeller(px);
  return {
    mesh,
    triangles: index.length / 3,
    setShown(from, to) {
      material.uniforms.uFrom!.value = from;
      // The whole strand ends at 1, and its last point is drawn too.
      material.uniforms.uTo!.value = to >= 1 ? 2 : to;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Whether buildBulbs draws the real strand for a tree and a strand: the real fir with the lights' word on, and a laid wire. */
export function bulbsAreReal(tree: Pick<GrownTree, 'species'>, strand: Pick<Strand, 'standIn'>): boolean {
  return strandIsReal(tree) && !strand.standIn;
}

/**
 * The bulbs of a strand, drawn. `tree` is the tree the strand was wound on (the tree of the strand's own design).
 * The stand-in's points when the lights' word is off or the tree is not the real fir; else the real strand.
 */
export function buildBulbs(tree: GrownTree, strand: Strand, bulb: string, colours: readonly THREE.Color[], ask: BulbsAsk = {}): Bulbs {
  if (!bulbsAreReal(tree, strand)) {
    const plain = buildStandInBulbs(strand, bulb, colours);
    let range: readonly [number, number] = [0, 1];
    const setShown = plain.setShown;
    return Object.defineProperties(plain, {
      real: { value: false, enumerable: true },
      draws: { value: 1, enumerable: true },
      range: { get: () => range, enumerable: true },
      setShown: { value: (from: number, to: number) => { range = [from, to]; setShown(from, to); }, enumerable: true },
    }) as Bulbs;
  }
  const M = lookSettings.lights.micro;
  const px = { value: 1 };
  // The crown's shade is the needles' own when they were built for this tree; a strand built before them is shaded by nothing.
  const own = shadeOf(tree) ? null : shadeTextures();
  const room = roomLightUniforms(ask.light ?? lookSettings.roomLight.living, shadeOf(tree) ?? own!);
  const wire = ask.wire === false ? null : buildWire(strand, px, room);

  // Every other bulb is still its stand-in's ball, on the laid wire.
  if (bulb !== 'micro') {
    const plain = buildStandInBulbs(strand, bulb, colours);
    let range: readonly [number, number] = [0, 1];
    const setShown = plain.setShown;
    const dispose = plain.dispose;
    if (wire) plain.mesh.add(wire.mesh);
    return Object.defineProperties(plain, {
      real: { value: true, enumerable: true },
      draws: { value: wire ? 2 : 1, enumerable: true },
      range: { get: () => range, enumerable: true },
      triangles: { value: plain.triangles + (wire ? wire.triangles : 0), enumerable: true },
      setShown: { value: (from: number, to: number) => { range = [from, to]; setShown(from, to); wire?.setShown(from, to); }, enumerable: true },
      dispose: { value: () => { wire?.dispose(); own?.lit.dispose(); own?.sky.dispose(); dispose(); }, enumerable: true },
    }) as Bulbs;
  }

  const fine = ask.fine === true;
  const count = strand.count;
  const glass = glassGeometry(fine);
  const glassMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uPx: px,
      uLeast: { value: M.leastPixels },
      uWidth: { value: M.glass.radius * 2 },
      uBody: { value: M.body },
      uCore: { value: M.core },
      uCoreTight: { value: M.coreTight },
    },
    vertexShader: GLASS_VERTEX,
    fragmentShader: GLASS_FRAGMENT,
  });
  const mesh = new THREE.InstancedMesh(glass, glassMaterial, Math.max(1, count));
  mesh.count = count;
  mesh.name = 'bulbs';
  mesh.userData = { part: 'bulbs', bulb };
  mesh.frustumCulled = false;
  mesh.onBeforeRender = pixelsTeller(px);

  const socket = socketGeometry(fine);
  const socketMaterial = new THREE.ShaderMaterial({
    uniforms: { ...room, uColour: { value: new THREE.Vector3(...M.socket.colour) }, uLevel: { value: lookSettings.lights.wire.level } },
    vertexShader: SOCKET_VERTEX,
    fragmentShader: SOCKET_FRAGMENT,
    side: THREE.DoubleSide,
  });
  const sockets = new THREE.InstancedMesh(socket, socketMaterial, Math.max(1, count));
  sockets.count = count;
  sockets.name = 'bulb sockets';
  sockets.userData = { part: 'bulbs', bulb };
  sockets.frustumCulled = false;
  // The sockets stand where the glasses stand: one list of places for both.
  sockets.instanceMatrix = mesh.instanceMatrix;
  mesh.add(sockets);
  if (wire) mesh.add(wire.mesh);

  // Each bulb points away from the point of the wire it sits on, so its socket's foot is at the wire. A bulb that
  // sits on the wire itself points where its number says. Each is turned about its own length by its number.
  const n = strand.wirePoints;
  const length = new Float64Array(n);
  for (let i = 1; i < n; i += 1) {
    const o = i * WIRE_FLOATS;
    const dx = strand.wire[o]! - strand.wire[o - 3]!;
    const dy = strand.wire[o + 1]! - strand.wire[o - 2]!;
    const dz = strand.wire[o + 2]! - strand.wire[o - 1]!;
    length[i] = length[i - 1]! + Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  const whole = length[n - 1] ?? 0;
  const places = new Float32Array(count * 16);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const at = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  let step = 0;
  for (let i = 0; i < count; i += 1) {
    const o = i * BULB_FLOATS;
    at.set(strand.bulbs[o]!, strand.bulbs[o + 1]!, strand.bulbs[o + 2]!);
    const where = strand.bulbs[o + 3]! * whole;
    while (step < n - 2 && length[step + 1]! < where) step += 1;
    const span = length[step + 1]! - length[step]!;
    const f = span > 0 ? Math.min(1, Math.max(0, (where - length[step]!) / span)) : 0;
    const w = step * WIRE_FLOATS;
    dir.set(
      at.x - (strand.wire[w]! + (strand.wire[w + 3]! - strand.wire[w]!) * f),
      at.y - (strand.wire[w + 1]! + (strand.wire[w + 4]! - strand.wire[w + 1]!) * f),
      at.z - (strand.wire[w + 2]! + (strand.wire[w + 5]! - strand.wire[w + 2]!) * f),
    );
    if (dir.length() < 0.002) {
      const a = hash01(i, count, 31) * Math.PI * 2;
      const y = 2 * hash01(i, count, 32) - 1;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      dir.set(exact.cos(a) * r, y, exact.sin(a) * r);
    }
    dir.normalize();
    q.setFromUnitVectors(up, dir);
    const turn = hash01(i, count, 33) * Math.PI;
    spin.set(0, exact.sin(turn), 0, exact.cos(turn));
    q.multiply(spin);
    m.compose(at, q, one);
    m.toArray(places, i * 16);
    mesh.setMatrixAt(i, m);
  }
  mesh.instanceMatrix.needsUpdate = true;

  const set = colours.length ? colours : [new THREE.Color(0xffb469)];
  const c = new THREE.Color();
  const tell = (t: number, motion: string, level: number): void => {
    for (let i = 0; i < count; i += 1) {
      const k = M.brightness * level * motionLevel(motion, i, strand.bulbs[i * BULB_FLOATS + 3]!, t);
      mesh.setColorAt(i, c.copy(set[i % set.length]!).multiplyScalar(k));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  tell(0, 'steady', 1);

  let shown = count;
  let range: readonly [number, number] = [0, 1];
  const glassTriangles = glass.index!.count / 3;
  const socketTriangles = socket.index!.count / 3;
  return {
    mesh,
    count,
    real: true,
    draws: wire ? 3 : 2,
    triangles: (glassTriangles + socketTriangles) * count + (wire ? wire.triangles : 0),
    get shown() {
      return shown;
    },
    get range() {
      return range;
    },
    setShown(from, to) {
      if (from === range[0] && to === range[1]) return;
      shown = 0;
      const zero = m.makeScale(0, 0, 0).toArray();
      for (let i = 0; i < count; i += 1) {
        const share = strand.bulbs[i * BULB_FLOATS + 3]!;
        if (share >= from && share < to) {
          mesh.instanceMatrix.array.set(places.subarray(i * 16, i * 16 + 16), i * 16);
          shown += 1;
        } else mesh.instanceMatrix.array.set(zero, i * 16);
      }
      mesh.instanceMatrix.needsUpdate = true;
      wire?.setShown(from, to);
      range = [from, to];
    },
    setTime(t, motion, level = 1) {
      tell(t, motion, level);
    },
    dispose() {
      wire?.dispose();
      own?.lit.dispose();
      own?.sky.dispose();
      glass.dispose();
      glassMaterial.dispose();
      socket.dispose();
      socketMaterial.dispose();
      sockets.dispose();
      mesh.dispose();
    },
  };
}
