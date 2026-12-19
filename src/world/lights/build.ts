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
import { amountOn, fullerShare, lightByAmount, lookOn, lookSettings } from '../../core/lookSettings';
import { hash01 } from '../../core/random';
import { shadeOf, shadeTextures, type NeedleLight, type ShadeTextures } from '../tree/fraser';
import { reachAt, type GrownTree } from '../tree/grow';
import { PICK_PLACES, RING_AGAINST_GLSL, RING_GLSL, farthestFirst, pickBulbs, pickedVertex, unpickedVertex, writePick } from './pick';
import { BULB_POOL_GLSL, phoneSwell, pixelsAMetreAt, poolOf, type TreePool } from './pool';
import { dressRealBulbs } from './realbulb';
import { MICRO_GLASS_FRAGMENT, MICRO_GLASS_VERTEX, MICRO_HALO_FRAGMENT, MICRO_HALO_VERTEX, microLampFragment, microGlassGeometry, microGlassUniforms, microHaloUniforms, microLampUniforms, microLampVertex, setTexture } from './microglass';
import { lampLevel, thrownOf } from './motion';
import { STANDIN_BULB_WIDTH, buildStandInBulbs, type StandInBulbs } from './standin';
import { BULB_FLOATS, WIRE_FLOATS, WIRE_WIDTH, strandIsReal, type Strand } from './strand';

export interface Bulbs extends StandInBulbs {
  /** True when the real strand is drawn: the laid wire and, for the micro bulb, its glass and socket. */
  readonly real: boolean;
  /** How many draws the strand takes. */
  readonly draws: number;
  /** The share of the strand that is drawn now, as setShown was last told: from, and up to but not, to. */
  readonly range: readonly [number, number];
  /**
   * Whether the frame about to be drawn is a film frame or a still (true) or a frame of the live page (false):
   * told false, the far light of the tree's lamps rests while the amount moves (lookSettings.lights.farRest).
   * Never told, nothing waits. The stand-in's points, which light no needle, have none.
   */
  setWhole?(on: boolean): void;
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

/** The lamp's dimming where no lamp is dimmed: whole, with its two marks past every place of the crown. */
const LAMP_UNDIMMED = [1, 1e6, 2e6] as const;

/**
 * The lines a picture `height` lines high is measured by (lookSettings.lights.micro.measure, decision (1075)): its
 * own up to `lines`, and `lines` over that, so a far lamp's least width, its swell and the wire's fade stand at the
 * same share of a tall picture's height as of one 1080 high. `kept`: a film frame or a still; a frame of the live
 * page takes it by the setting `app`.
 */
export function measuredLines(height: number, kept: boolean): number {
  const M = lookSettings.lights.micro.measure;
  return kept || M.app ? Math.min(height, M.lines) : height;
}

/** A strand's count of pixels a metre, and whether the frame about to be drawn is a kept one (left out: it is). */
type Pixels = { value: number; kept?: () => boolean };

/** Pixels a metre takes at one metre from the lens, told to every shader of the strand before it draws. */
function pixelsTeller(px: Pixels): THREE.Object3D['onBeforeRender'] {
  const size = new THREE.Vector2();
  return (renderer, _scene, camera) => {
    const target = renderer.getRenderTarget();
    const height = target ? target.height : renderer.getDrawingBufferSize(size).y;
    px.value = (measuredLines(height, px.kept?.() ?? true) * (camera as THREE.PerspectiveCamera).projectionMatrix.elements[5]!) / 2;
  };
}

/** A mesh that reads the tree's pool brings it up to the frame before it draws, and then does what it did before. */
function syncBefore(wire: WirePart, pool: TreePool): void {
  const mesh = wire.mesh;
  const before = mesh.onBeforeRender;
  // The wire follows the level the tree was told (the tree's setDetail reaches the pool): it asks before each
  // frame, so nothing new has to be called on the strand.
  let drawn = 4;
  mesh.onBeforeRender = function (...told) {
    pool.sync();
    if (pool.reads !== drawn) {
      drawn = pool.reads;
      wire.setReads(drawn);
    }
    before.apply(this, told);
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
  const shape = { position: [] as number[], normal: [] as number[], index: [] as number[] };
  if (!fine) {
    // For the whole tree: a straight wall and a point.
    rings.push([G.radius, shoulder, 1, 0.5]);
    turnedShape(rings, G.sides, half, shape);
    return shapeGeometry(shape);
  }
  // From close: the wall, a rounded top (part of an oval from the shoulder in to the sealed point), and the small
  // sealed point the glass was closed with.
  rings.push([G.radius, -half + G.length * 0.3, 1, 0], [G.radius, shoulder, 1, 0]);
  const [pointRadius, pointLength] = G.point;
  const top = half - pointLength;
  const end = exact.acos(pointRadius / G.radius);
  const steps = 5;
  for (let j = 1; j <= steps; j += 1) {
    const a = (j / steps) * end;
    rings.push([G.radius * exact.cos(a), shoulder + ((top - shoulder) * exact.sin(a)) / exact.sin(end), exact.cos(a) * (top - shoulder), exact.sin(a) * G.radius]);
  }
  rings.push([pointRadius, top + pointLength * 0.4, 1, 0.1], [pointRadius * 0.75, top + pointLength * 0.8, 1, 0.8]);
  turnedShape(rings, G.fineSides, half, shape);
  return shapeGeometry(shape);
}

/** The socket of a micro bulb under its glass: a green husk a little narrower at its foot, with a collar round its rim. */
function socketGeometry(fine: boolean, sides: number = lookSettings.lights.micro.socket.fineSides): THREE.BufferGeometry {
  const G = lookSettings.lights.micro.glass;
  const S = lookSettings.lights.micro.socket;
  const top = socketTop();
  const bottom = top - S.length;
  const R = S.radius;
  const shape = { position: [] as number[], normal: [] as number[], index: [] as number[] };
  if (!fine) {
    turnedShape([[R * S.foot, bottom, 1, 0], [R, top, 1, 0]], S.sides, null, shape);
    return shapeGeometry(shape);
  }
  // From close, from the rim down: the flat top round the glass, the collar, the groove under it, the husk, its foot.
  const under = top - S.collar;
  turnedShape([
    [G.radius * 1.02, top, 0, 1],
    [R * 0.93, top, 0.3, 1],
    [R, top - 0.0005, 1, 0.08],
    [R, under, 1, 0],
    [R * 0.9, under - 0.0002, 0.3, -1],
    [R * 0.9, under - 0.0007, 1, 0],
    [R * 0.97, under - 0.001, 1, 0.3],
    [R * (S.foot + 0.04), bottom + 0.0012, 1, 0],
    [R * S.foot * 0.9, bottom + 0.0003, 0.6, -0.8],
  ], sides, bottom, shape);
  // The foot is closed, and looks down.
  shape.normal[shape.normal.length - 2] = -1;
  return shapeGeometry(shape);
}

/** Where the socket's rim is along the bulb: just over the glass's lower end, in the bulb's own measure. */
function socketTop(): number {
  return -lookSettings.lights.micro.glass.length / 2 + 0.0005;
}

const GLASS_VERTEX = /* glsl */ `
uniform float uPx;
uniform float uLeast;
uniform float uWidth;
uniform float uHalf;
uniform vec2 uNearFrom;
varying vec3 vColour;
varying vec3 vNormal;
varying vec3 vView;
varying float vNear;
varying float vAlong;
void main() {
  // How wide the glass is in the picture. Narrower than the least, it is drawn that wide and as much dimmer.
  vec4 centre = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float across = uWidth * uPx / max(1e-4, -centre.z);
  float grow = max(1.0, uLeast / max(across, 1e-4));
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position * grow, 1.0);
  vNormal = normalMatrix * mat3(instanceMatrix) * normal;
  vView = -mv.xyz;
  vColour = instanceColor / (grow * grow);
  // Wide enough in the picture, the glass is seen as it is from near.
  vNear = smoothstep(uNearFrom.x, uNearFrom.y, across);
  vAlong = position.y / uHalf;
  gl_Position = projectionMatrix * mv;
}`;

/**
 * The glass's vertex shader with the look word `glow` on (lookSettings.lights.glowTrial): the same, but a far
 * glass is drawn uSwell.x times its size, coming back to its own between uSwell.y and uSwell.z pixels of width.
 */
const GLASS_VERTEX_GLOW = GLASS_VERTEX
  .replace('uniform float uLeast;', 'uniform float uLeast;\nuniform vec3 uSwell;')
  .replace(
    'vec4 mv = modelViewMatrix * instanceMatrix * vec4(position * grow, 1.0);',
    'float swell = 1.0 + (uSwell.x - 1.0) * (1.0 - smoothstep(uSwell.y, uSwell.z, across * grow));\n  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position * (grow * swell), 1.0);',
  );

/**
 * The glass's vertex shader with the look word `spark` on (lookSettings.lights.sparkTrial): as under
 * `glow`, and a far glass is drawn uBall times its length, so that from far a bulb is a round point of light and
 * not a short bar; it comes back to its own length as it comes back to its own size.
 */
const GLASS_VERTEX_SPARK = GLASS_VERTEX
  .replace('uniform float uLeast;', 'uniform float uLeast;\nuniform vec3 uSwell;\nuniform float uBall;')
  .replace(
    'vec4 mv = modelViewMatrix * instanceMatrix * vec4(position * grow, 1.0);',
    'float back = smoothstep(uSwell.y, uSwell.z, across * grow);\n  float swell = 1.0 + (uSwell.x - 1.0) * (1.0 - back);\n  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position * vec3(1.0, mix(uBall, 1.0, back), 1.0) * (grow * swell), 1.0);',
  );

/**
 * The glass's vertex shader with the word `spark` on and its second drawing named (sparkTrial.variant 2): as the
 * first, and a far glass's size is what a strand gives it. Seen end on a bulb shows the round of its glass, from
 * the side its length: uTurn is the size at the one and at the other. One deep in the needles is smaller, so the
 * needles before it cover it: uDeep is its size at the deepest, and between which two shares of the crown's reach
 * (aOut, a bulb's own) it comes to its whole. vFar tells the fragment how far the glass is its far form, and vOff
 * where in the glass's round a place is, as the lens sees it (x, y: 1 at the round's edge; z: one pixel, in the
 * same measure).
 */
const GLASS_VERTEX_SPARK2 = GLASS_VERTEX
  .replace('uniform float uLeast;', 'uniform float uLeast;\nuniform vec3 uSwell;\nuniform float uBall;\nuniform vec2 uTurn;\nuniform vec3 uDeep;\nuniform highp sampler2D tLit;\nattribute float aOut;\nvarying float vFar;\nvarying vec3 vOff;\nvarying float vLit;')
  .replace(
    'vec4 mv = modelViewMatrix * instanceMatrix * vec4(position * grow, 1.0);',
    [
      'float back = smoothstep(uSwell.y, uSwell.z, across * grow);',
      '  vec3 axis = normalize((modelViewMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);',
      '  float along = dot(axis, normalize(-centre.xyz));',
      '  float side = sqrt(max(0.0, 1.0 - along * along));',
      '  float form = mix(uTurn.x, uTurn.y, side) * mix(uDeep.x, 1.0, smoothstep(uDeep.y, uDeep.z, aOut));',
      '  float swell = 1.0 + (uSwell.x * form - 1.0) * (1.0 - back);',
      '  vFar = 1.0 - back;',
      '  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position * vec3(1.0, mix(uBall, 1.0, back), 1.0) * (grow * swell), 1.0);',
      '  vOff = vec3((mv.xy - centre.xy) / (0.5 * uWidth * grow * swell), 2.0 / max(across * grow * swell, 1e-4));',
      // How far the bulb burns, from 0 (down or out) to 1: one place a bulb in the strand's own small picture.
      '  vLit = min(1.0, texelFetch(tLit, ivec2(gl_InstanceID, 0), 0).r);',
    ].join('\n'),
  );

const GLASS_FRAGMENT = /* glsl */ `
uniform float uBody;
uniform float uCore;
uniform float uCoreTight;
uniform vec3 uNear;
uniform vec3 uFilament;
uniform vec2 uNearCore; // how tightly the filament keeps to the middle of the glass, and how far the glass pales its colour
varying vec3 vColour;
varying vec3 vNormal;
varying vec3 vView;
varying float vNear;
varying float vAlong;
void main() {
  // The whole glass glows, and most where the lens looks straight through it at the filament.
  float facing = abs(dot(normalize(vNormal), normalize(vView)));
  float glow = uBody + uCore * pow(facing, uCoreTight);
  if (vNear > 0.0) {
    // From near the glass reads as glass: its wall a warm cream that is not burnt out, brighter toward its middle;
    // its rim, where the lens looks along the wall, a bright line; and the filament a small white place low in the
    // glass, on its middle line. The wall pales the bulb's colour as frosted glass does.
    float low = (vAlong - uFilament.x) / uFilament.y;
    float edge = 1.0 - facing;
    float wall = uNear.x + uNear.y * facing * facing + uNear.z * edge * edge * edge * edge;
    float core = uFilament.z * exp(-low * low) * pow(facing, uNearCore.x);
    vec3 pale = mix(vColour, vec3(dot(vColour, vec3(0.2126, 0.7152, 0.0722))), uNearCore.y);
    gl_FragColor = vec4(mix(vColour * glow, pale * wall + vColour * core, vNear), 1.0);
    return;
  }
  gl_FragColor = vec4(vColour * glow, 1.0);
}`;

/**
 * The bulbs' mark in the picture's alpha (lookSettings.lights.sparkTrial.mark), with the word `spark`. The first
 * drawing's glass is solid and writes 0 where it stands. The soft glass of the second and the third lays its
 * colour over what stands behind as before and takes its own share off the alpha; the light round a bulb adds its
 * colour and leaves the alpha as it is.
 */
const GLASS_FRAGMENT_SPARK = GLASS_FRAGMENT
  .replace('gl_FragColor = vec4(mix(vColour * glow, pale * wall + vColour * core, vNear), 1.0);', 'gl_FragColor = vec4(mix(vColour * glow, pale * wall + vColour * core, vNear), 0.0);')
  .replace('gl_FragColor = vec4(vColour * glow, 1.0);', 'gl_FragColor = vec4(vColour * glow, 0.0);');
const SOFT_GLASS_MARKS = {
  transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
} as const;
const SKIRT_KEEPS_MARK = {
  transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
} as const;

/**
 * The glass's fragment shader with the second drawing of `spark`: the light of a glass that is not seen as from
 * near is held under uTop.x (linear light) and paled by uPale toward white, so its core stands under the picture's
 * clip, pale as a lit glass is (the glass as from near is not burnt out either: uNear). And a far glass is a round of light with a
 * soft edge, whatever the sides of its shape: whole in its middle, gone at uTop.y of the glass's round, and
 * falling there over uTop.z pixels. What is gone is not drawn, and the fall is laid over what stands behind (the
 * material is drawn after the solid things, its colour times its share). A near glass is as it is.
 */
const GLASS_FRAGMENT_SPARK2 = GLASS_FRAGMENT
  .replace('varying float vAlong;', 'varying float vAlong;\nvarying float vFar;\nvarying vec3 vOff;\nvarying float vLit;\nuniform vec3 uTop;\nuniform float uPale;\nuniform vec3 uDown;')
  .replace(
    'float glow = uBody + uCore * pow(facing, uCoreTight);',
    [
      'float glow = uBody + uCore * pow(facing, uCoreTight);',
      '  vec3 lit = vColour * glow;',
      '  float most = dot(lit, vec3(0.2126, 0.7152, 0.0722));',
      '  lit = mix(lit, vec3(most), uPale) * min(1.0, uTop.x / max(most, 1e-5));',
      '  float share = mix(1.0, 1.0 - smoothstep(max(0.0, uTop.y - uTop.z * vOff.z), uTop.y, length(vOff.xy)), vFar);',
      // A far glass that is down or out is not drawn: its cover falls with how far it burns (decision (809), point 2).
      '  share *= 1.0 - vFar * (1.0 - vLit);',
      '  if (share <= 0.0) discard;',
    ].join('\n'),
  )
  .replace('gl_FragColor = vec4(mix(vColour * glow, pale * wall + vColour * core, vNear), 1.0);', 'gl_FragColor = vec4((mix(lit, pale * wall + vColour * core, vNear) + uDown * ((1.0 - vLit) * vNear * (0.35 + 0.65 * facing))) * share, share);')
  .replace('gl_FragColor = vec4(vColour * glow, 1.0);', 'gl_FragColor = vec4(lit * share, share);');

/**
 * The light round a far bulb under the second drawing of `spark` (sparkTrial.second.skirt): one flat piece a bulb,
 * facing the lens at the bulb's middle, as large as the far glass's core times uSkirt.x. It reads the far glass's
 * size as the glass does (GLASS_VERTEX_SPARK2), goes as the glass comes back to its own size, and has no size
 * where the strand shows no bulb. vAt is a place in it, in times the core's radius.
 */
const SKIRT_VERTEX = /* glsl */ `
uniform float uPx;
uniform float uLeast;
uniform float uWidth;
uniform float uBody;
uniform float uCore;
uniform vec3 uSwell;
uniform vec2 uTurn;
uniform vec3 uDeep;
uniform vec3 uTop;
uniform float uPale;
uniform vec3 uSkirt;
attribute float aOut;
varying vec3 vColour;
varying vec2 vAt;
void main() {
  vec4 centre = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float across = uWidth * uPx / max(1e-4, -centre.z);
  float grow = max(1.0, uLeast / max(across, 1e-4));
  float back = smoothstep(uSwell.y, uSwell.z, across * grow);
  vec3 axis = (modelViewMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
  float shown = step(1e-6, length(axis));
  float along = dot(axis / max(length(axis), 1e-6), normalize(-centre.xyz));
  float side = sqrt(max(0.0, 1.0 - along * along));
  float form = mix(uTurn.x, uTurn.y, side) * mix(uDeep.x, 1.0, smoothstep(uDeep.y, uDeep.z, aOut));
  float swell = 1.0 + (uSwell.x * form - 1.0) * (1.0 - back);
  float core = uTop.y * 0.5 * uWidth * grow * swell;
  // The glass's light where the lens looks straight at it, held as the glass holds it, and paled half as far.
  vec3 lit = instanceColor / (grow * grow) * (uBody + uCore);
  float most = dot(lit, vec3(0.2126, 0.7152, 0.0722));
  lit = mix(lit, vec3(most), 0.5 * uPale) * min(1.0, uTop.x / max(most, 1e-5));
  vColour = lit * uSkirt.y * (1.0 - back);
  vAt = position.xy * uSkirt.x;
  gl_Position = projectionMatrix * (centre + vec4(position.xy * (uSkirt.x * core * shown * step(back, 0.999)), 0.0, 0.0));
}`;

/** The skirt's light: whole at the core's edge and inside it, and falling from there to nothing at its own edge by the power uSkirt.z. */
const SKIRT_FRAGMENT = /* glsl */ `
uniform vec3 uSkirt;
varying vec3 vColour;
varying vec2 vAt;
void main() {
  float r = length(vAt);
  float light = pow(1.0 - clamp((r - 1.0) / (uSkirt.x - 1.0), 0.0, 1.0), uSkirt.z);
  if (light <= 0.0) discard;
  gl_FragColor = vec4(vColour * light, 1.0);
}`;

/**
 * The glass's vertex shader with the third drawing of `spark` (sparkTrial.third, decision (157), point 3). The
 * second's sizes by what a strand gives stand. What is new: the glass is not its shape's own outline but a round
 * one, found in the picture by the lens's own line (the fragment shader): from far a short capsule along the
 * bulb's length, uForm.x of the drawn round wide and its straight part uForm.y of that to either side of its
 * middle, so a bulb seen from its side shows longer than one seen end on; from near the glass itself, a round
 * wall with a round top. Between the two it goes from the one to the other, with no sides at any size. With HULL
 * (the shape made for the whole tree) the shape's points are set round that capsule, uForm.z of its round wide,
 * and only bound it: no triangle more. Without it (the fine shape) the shape draws itself as under the second
 * drawing, and its far light is a round. vMid and vAxis are the glass's middle and its length's way as the lens
 * sees them; vCap is the capsule: where its middle line begins and ends along that way, its round, and one pixel,
 * all in the lens's measure; vSize is half the drawn glass's length, and its round.
 */
const GLASS_VERTEX_SPARK3 = /* glsl */ `
uniform float uPx;
uniform float uLeast;
uniform float uWidth;
uniform float uHalf;
uniform vec2 uNearFrom;
uniform vec3 uSwell;
uniform float uBall;
uniform vec2 uTurn;
uniform vec3 uDeep;
uniform vec3 uForm;
#ifdef LAMP
uniform vec3 uDim;
varying float vDim;
#endif
uniform highp sampler2D tLit;
attribute float aOut;
varying float vLit;
varying vec3 vColour;
varying vec3 vNormal;
varying vec3 vView;
varying float vNear;
varying float vAlong;
varying float vFar;
varying vec3 vMid;
varying vec3 vAxis;
varying vec4 vCap;
varying vec2 vSize;
void main() {
  vec4 centre = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float across = uWidth * uPx / max(1e-4, -centre.z);
  float grow = max(1.0, uLeast / max(across, 1e-4));
  float back = smoothstep(uSwell.y, uSwell.z, across * grow);
  vec3 lengthWay = (modelViewMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
  // A bulb the strand does not show has no size, and no way.
  float shown = step(1e-6, length(lengthWay));
  vec3 axis = lengthWay / max(length(lengthWay), 1e-6);
  float along = dot(axis, normalize(-centre.xyz));
  float side = sqrt(max(0.0, 1.0 - along * along));
  float form = mix(uTurn.x, uTurn.y, side) * mix(uDeep.x, 1.0, smoothstep(uDeep.y, uDeep.z, aOut));
  float swell = 1.0 + (uSwell.x * form - 1.0) * (1.0 - back);
  float scale = grow * swell;
  float round = 0.5 * uWidth * scale;
  float half_ = uHalf * scale;
  vFar = 1.0 - back;
  vColour = instanceColor / (grow * grow);
  // How far the bulb burns, from 0 (down or out) to 1: one place a bulb in the strand's own small picture.
  vLit = min(1.0, texelFetch(tLit, ivec2(gl_InstanceID, 0), 0).r);
#ifdef LAMP
  // The lamp (the look word lamp): a far glass deep in the needles is dimmer, uDim.x of itself at the deepest.
  vDim = mix(uDim.x, 1.0, smoothstep(uDim.y, uDim.z, aOut));
#endif
  vNear = smoothstep(uNearFrom.x, uNearFrom.y, across);
  vMid = centre.xyz;
  vAxis = axis;
  vSize = vec2(half_, round);
#ifdef HULL
  float r = round * mix(uForm.x, 1.0, back);
  float from = mix(-uForm.y * r, -half_, back);
  float to = mix(uForm.y * r, half_ - round, back);
  vCap = vec4(from, to, r, -centre.z / uPx);
  // The shape's points bound the capsule: the lower ring at its foot, the upper ring and the point over its top.
  float out_ = length(position.xz);
  vec2 way = position.xz / max(out_, 1e-9) * step(1e-9, out_);
  vec3 wayX = (modelViewMatrix * instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz;
  vec3 wayZ = (modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz;
  wayX /= max(length(wayX), 1e-6);
  wayZ /= max(length(wayZ), 1e-6);
  // The shape is closed at its top and open at its foot: seen from the foot's side it is turned end for end, so
  // that its closed end is the one toward the lens and the whole capsule lies behind what is drawn.
  float turned = along < 0.0 ? -1.0 : 1.0;
  float y = position.y * turned < 0.0 ? from - r * (1.0 - back) : to + r;
  vec4 mv = vec4(centre.xyz + shown * ((wayX * (way.x * turned) + wayZ * way.y) * (r * uForm.z) + axis * y), 1.0);
  vNormal = axis;
  vAlong = 0.0;
#else
  // The fine shape draws itself; its far light is a round about its middle.
  vCap = vec4(0.0, 0.0, round * mix(uForm.x, 1.0, back), -centre.z / uPx);
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position * vec3(1.0, mix(uBall, 1.0, back), 1.0) * scale, 1.0);
  vNormal = normalMatrix * mat3(instanceMatrix) * normal;
  vAlong = position.y / uHalf;
#endif
  vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

/**
 * The glass's fragment shader with the third drawing of `spark`. Every place of the glass is found by the lens's
 * own line: how near that line passes the capsule's middle line (the outline, round at every size, with a fall of
 * uTop.z pixels at its edge from far and of one pixel from near), and with HULL where it meets the capsule (the
 * glass's round wall and round top, for the light of the glass as from near). A small far bulb's fall is no more
 * than uEdge of its round, so its middle is whole.
 * From far: the second's light, held under uTop.x, but paled from uPale.x at its middle to uPale.y at its edge
 * (from uPale.z of the round on), cream to gold as S1's bulbs fall; and a peak where the glass's tip is, uPeak.z
 * of the capsule's half length from its middle, uPeak.x over the top and uPeak.y of the round in size, in the
 * bulbs whose tip turns to the lens (none at uPeakTurn.x of the way, whole at uPeakTurn.y): those reach the
 * picture's top, as some of S1's and S1e's do and not all, and the bright place is off the middle.
 * From near (read on L1's micro bulb, the light along the glass from its rim to its tip 128, 249, 186, 184, 254):
 * the wall as before by uNear, darker by uFoot.x at the socket's rim and whole from uFoot.y along the glass; the
 * filament a small place uFilament.x along it, uFilament.y of the round in size, found by the lens's line to that
 * place and so bright from every side; and the glass's top lit white by uTip.x, from uTip.y along the glass and
 * whole at uTip.z.
 */
const GLASS_FRAGMENT_SPARK3 = /* glsl */ `
uniform float uBody;
uniform float uCore;
uniform float uCoreTight;
uniform vec3 uNear;
uniform vec3 uFilament;
uniform vec2 uNearCore;
uniform vec3 uTop;
uniform vec3 uPale;
uniform vec3 uPeak;
uniform vec2 uPeakTurn;
uniform float uEdge;
uniform vec3 uTip;
#ifdef POINTED
uniform vec3 uPoint;
#endif
#ifdef LAMP
varying float vDim;
#endif
uniform vec2 uFoot;
varying vec3 vColour;
varying vec3 vNormal;
varying vec3 vView;
varying float vNear;
varying float vAlong;
varying float vFar;
varying float vLit;
uniform vec3 uDown;
varying vec3 vMid;
varying vec3 vAxis;
varying vec4 vCap;
varying vec2 vSize;
void main() {
  // The lens's line through this place, told from the place itself (near the glass, so the sums stay fine).
  vec3 p = -vView;
  vec3 d = normalize(p);
  vec3 w = p - vMid;
  float b = dot(d, vAxis);
  float dw = dot(d, w);
  float aw = dot(vAxis, w);
  // Where on the capsule's middle line the lens's line passes nearest, and how near (1 at the round's edge).
  float t = clamp((aw - b * dw) / max(1.0 - b * b, 1e-4), vCap.x, vCap.y);
  float s = t * b - dw;
  float rho = length(w + s * d - t * vAxis) / max(vCap.z, 1e-9);
  float fall = max(1.0, min(uTop.z, uEdge * vCap.z / vCap.w) * vFar) * vCap.w / max(vCap.z, 1e-9);
  float share = 1.0 - smoothstep(max(0.0, 1.0 - fall), 1.0, rho);
#ifndef HULL
  share = mix(1.0, share, vFar);
#endif
  // A far glass that is down or out is not drawn: its cover falls with how far it burns (decision (809), point 2).
  share *= 1.0 - vFar * (1.0 - vLit);
  if (share <= 0.0) discard;
  // From far.
  float facingFar = sqrt(max(0.0, 1.0 - rho * rho));
  vec3 lit = vColour * (uBody + uCore * pow(facingFar, uCoreTight));
  float most = dot(lit, vec3(0.2126, 0.7152, 0.0722));
  vec3 lamp = vMid + vAxis * (uPeak.z * (vCap.y + vCap.z));
  float off = length(cross(lamp - p, d)) / max(vCap.z, 1e-9);
  float peak = 1.0 + uPeak.x * smoothstep(uPeakTurn.x, uPeakTurn.y, -b) * exp(-(off * off) / (uPeak.y * uPeak.y));
  // The peak's light is the bulb's own colour, not paled: it tops out near white in the picture, and what goes
  // round it (the halo) is gold.
  float hold = min(1.0, uTop.x / max(most, 1e-5));
#ifdef LAMP
  hold *= vDim;
#endif
#ifdef POINTED
  // The pointed glass (the rule of the amount, past 600 bulbs): the held light is uPoint.z of itself on the capsule's
  // middle line and falls to uPoint.x of that at the round's edge, by the power uPoint.y of the round's own facing.
  float point = uPoint.z * (uPoint.x + (1.0 - uPoint.x) * pow(facingFar, uPoint.y));
  lit = mix(lit, vec3(most), mix(uPale.x, uPale.y, smoothstep(uPale.z, 1.0, rho))) * (hold * point) + lit * (hold * (peak - 1.0));
#else
  lit = mix(lit, vec3(most), mix(uPale.x, uPale.y, smoothstep(uPale.z, 1.0, rho))) * hold + lit * (hold * (peak - 1.0));
#endif
  if (vNear > 0.0) {
#ifdef HULL
    // Where the lens's line meets the capsule: its round wall or the round over its top.
    vec3 pa = vMid + vAxis * vCap.x;
    vec3 ba = vAxis * (vCap.y - vCap.x);
    vec3 oa = p - pa;
    float baba = dot(ba, ba);
    float bard = dot(ba, d);
    float baoa = dot(ba, oa);
    float rdoa = dot(d, oa);
    float oaoa = dot(oa, oa);
    float qa = baba - bard * bard;
    float qb = baba * rdoa - baoa * bard;
    float qc = baba * oaoa - baoa * baoa - vCap.z * vCap.z * baba;
    float qh = qb * qb - qa * qc;
    float hit = s;
    if (qh >= 0.0 && qa > 1e-12) {
      float t0 = (-qb - sqrt(qh)) / qa;
      float y0 = baoa + t0 * bard;
      if (y0 > 0.0 && y0 < baba) hit = t0;
      else {
        vec3 oc = y0 <= 0.0 ? oa : oa - ba;
        float sb = dot(d, oc);
        float sh = sb * sb - (dot(oc, oc) - vCap.z * vCap.z);
        if (sh > 0.0) hit = -sb - sqrt(sh);
      }
    }
    vec3 at = p + d * hit - vMid;
    float up_ = dot(at, vAxis);
    vec3 n = normalize(at - vAxis * clamp(up_, vCap.x, vCap.y));
    float along = up_ / max(vSize.x, 1e-9);
#else
    vec3 n = normalize(vNormal);
    float along = vAlong;
#endif
    float facing = abs(dot(n, d));
    float edge = 1.0 - facing;
    float wall = (uNear.x + uNear.y * facing * facing + uNear.z * edge * edge * edge * edge) * (1.0 - uFoot.x * (1.0 - smoothstep(-1.0, uFoot.y, along)));
    float tip = uTip.x * smoothstep(uTip.y, uTip.z, along);
    vec3 wire = vMid + vAxis * (uFilament.x * vSize.x);
    float by = length(cross(wire - p, d)) / max(vSize.y, 1e-9);
    float core = uFilament.z * exp(-(by * by) / (uFilament.y * uFilament.y));
    vec3 pale = mix(vColour, vec3(dot(vColour, vec3(0.2126, 0.7152, 0.0722))), uNearCore.y);
    // The round top gives the filament's light back white, whatever the glass's colour.
    // Seen as from near, a glass that is down or out is a dark glass of its own, not black.
    gl_FragColor = vec4((mix(lit, pale * wall + vec3(dot(vColour, vec3(0.2126, 0.7152, 0.0722))) * tip + vColour * core, vNear) + uDown * ((1.0 - vLit) * vNear * (0.35 + 0.65 * facing))) * share, share);
    return;
  }
  gl_FragColor = vec4(lit * share, share);
}`;

/**
 * The light round a far bulb under the third drawing of `spark` (sparkTrial.third.skirt): as the second's, but
 * laid round the capsule and not round a disc (vAxis2 is half the capsule's middle line as the lens sees it, in
 * times its round), and coloured from uSkirtPale.x of the glass's paling at the core's edge to uSkirtPale.y at its
 * own: the fall goes from cream to gold.
 */
const SKIRT_VERTEX_SPARK3 = /* glsl */ `
uniform float uPx;
uniform float uLeast;
uniform float uWidth;
uniform float uBody;
uniform float uCore;
uniform vec3 uSwell;
uniform vec2 uTurn;
uniform vec3 uDeep;
uniform vec3 uTop;
uniform vec3 uForm;
uniform vec3 uSkirt;
#ifdef LAMP
uniform vec3 uDim;
#endif
attribute float aOut;
varying vec3 vColour;
varying float vMost;
varying vec2 vAt;
varying vec2 vAxis2;
void main() {
  vec4 centre = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float across = uWidth * uPx / max(1e-4, -centre.z);
  float grow = max(1.0, uLeast / max(across, 1e-4));
  float back = smoothstep(uSwell.y, uSwell.z, across * grow);
  vec3 axis = (modelViewMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
  float shown = step(1e-6, length(axis));
  axis /= max(length(axis), 1e-6);
  float along = dot(axis, normalize(-centre.xyz));
  float side = sqrt(max(0.0, 1.0 - along * along));
  float form = mix(uTurn.x, uTurn.y, side) * mix(uDeep.x, 1.0, smoothstep(uDeep.y, uDeep.z, aOut));
  float swell = 1.0 + (uSwell.x * form - 1.0) * (1.0 - back);
  float core = uForm.x * 0.5 * uWidth * grow * swell;
  vec3 lit = instanceColor / (grow * grow) * (uBody + uCore);
  float most = dot(lit, vec3(0.2126, 0.7152, 0.0722));
  float held = min(1.0, uTop.x / max(most, 1e-5)) * uSkirt.y * (1.0 - back);
#ifdef LAMP
  held *= mix(uDim.x, 1.0, smoothstep(uDim.y, uDim.z, aOut));
#endif
  vColour = lit * held;
  vMost = most * held;
  vAxis2 = axis.xy * uForm.y;
  float reach = uSkirt.x + uForm.y;
  vAt = position.xy * reach;
  gl_Position = projectionMatrix * (centre + vec4(position.xy * (reach * core * shown * step(back, 0.999)), 0.0, 0.0));
}`;

const SKIRT_FRAGMENT_SPARK3 = /* glsl */ `
uniform vec3 uSkirt;
uniform vec2 uSkirtPale;
varying vec3 vColour;
varying float vMost;
varying vec2 vAt;
varying vec2 vAxis2;
void main() {
  float on = clamp(dot(vAt, vAxis2) / max(dot(vAxis2, vAxis2), 1e-9), -1.0, 1.0);
  float r = length(vAt - vAxis2 * on);
  float out_ = clamp((r - 1.0) / (uSkirt.x - 1.0), 0.0, 1.0);
  float light = pow(1.0 - out_, uSkirt.z);
  if (light <= 0.0) discard;
  gl_FragColor = vec4(max(mix(vColour, vec3(vMost), mix(uSkirtPale.x, uSkirtPale.y, out_)), 0.0) * light, 1.0);
}`;

const SOCKET_VERTEX = /* glsl */ `${ROOM_LIGHT}
${BULB_POOL_GLSL}
uniform float uTop;
uniform float uPoolFirst; // where this strand's first bulb stands in the tree's pool
uniform float uPx;
uniform vec4 uRibs; // the husk's ribs: how many, how dark a groove, and between which two widths in pixels they come in
uniform float uWide; // the husk's width in metres
#ifdef RING_SHARE
uniform vec3 uRing; // the glass's share of the picture's height at which the top's light begins and is whole, and the glass's width in metres
varying float vRing;
#endif
varying vec3 vOwn;
varying float vRibs;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLight;
varying vec3 vPool;
varying vec3 vBulb;
varying float vUp;
varying float vDown;
void main() {
  vec4 own = instanceMatrix * vec4(position, 1.0);
  vec4 mv = modelViewMatrix * own;
  vNormal = normalMatrix * mat3(instanceMatrix) * normal;
  vView = -mv.xyz;
  vLight = roomLight(own.xyz, (modelMatrix * own).xyz);
  // The bulbs near it light it too. Its own is left out here: that one lights its rim, below.
  vPool = bulbGlowAt(own.xyz, int(uPoolFirst + 0.5) + gl_InstanceID);
  // What its own bulb gives it: the bulb's colour, how far this is under the rim, how much it looks up at the glass.
  vBulb = instanceColor;
  vUp = normal.y;
  vDown = uTop - position.y;
  // The ribs are drawn only where the husk is wide enough in the picture to show them.
  vec4 centre = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vRibs = smoothstep(uRibs.z, uRibs.w, uWide * uPx / max(1e-4, -centre.z));
#ifdef RING_SHARE
  // The top's light comes in by the glass's share of the picture's height, from the share at which a bulb is picked.
${RING_GLSL}
#endif
  vOwn = position;
  gl_Position = projectionMatrix * mv;
}`;

const SOCKET_FRAGMENT = /* glsl */ `
uniform vec3 uColour;
uniform float uLevel;
uniform vec3 uRim;
uniform float uSheen;
uniform float uPoolShare;
uniform vec4 uRibs;
uniform vec2 uRibBand; // where the ribs run, as two depths under the rim in metres
uniform float uRibLift;
varying vec3 vOwn;
varying float vRibs;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLight;
varying vec3 vPool;
varying vec3 vBulb;
varying float vUp;
varying float vDown;
#ifdef RING_SHARE
uniform vec2 uRingNear; // the glass's half width, and how far out from its wall the socket's top is lit, in metres
varying float vRing;
#endif
void main() {
  float facing = abs(dot(normalize(vNormal), normalize(vView)));
  // The husk is ribbed along its length below the collar: a groove between two ribs is darker, a rib's back lighter.
  float ribbed = 1.0;
  if (vRibs > 0.0) {
    float rib = 0.5 + 0.5 * cos(atan(vOwn.z, vOwn.x) * uRibs.x);
    float band = smoothstep(uRibBand.x, uRibBand.x * 1.25, vDown) * (1.0 - smoothstep(uRibBand.y * 0.92, uRibBand.y, vDown));
    ribbed = 1.0 + vRibs * band * (1.0 - abs(vUp)) * (uRibLift * rib * rib - uRibs.y * (1.0 - rib));
  }
  // The glass lights the rim it stands in: the top of the collar, which looks up at it, and a little of the husk
  // just under the rim, which the light comes through.
  float top = uRim.x;
#ifdef RING_SHARE
  top *= vRing;
#endif
  float under = exp(-max(0.0, vDown) / uRim.z);
#ifdef RING_SHARE
  // Under the word the top is a ring of the socket's own green, lit only where the glass stands against it: whole
  // at the glass's wall, nothing a set way out from it, and by the bulb's brightness, not by its colour. The husk
  // under the rim keeps its own share, as below.
${RING_AGAINST_GLSL}
  vec3 own = (uColour + uSheen) * vBulb * (uRim.y * under) + uColour * (dot(vBulb, vec3(0.2126, 0.7152, 0.0722)) * top * max(0.0, vUp) * against * under);
#else
  float rim = (top * max(0.0, vUp) + uRim.y) * under;
  // The husk shines a little too: that share of the bulb's light comes back in the bulb's colour, not the green's.
  vec3 own = (uColour + uSheen) * vBulb * rim;
#endif
  gl_FragColor = vec4(uColour * (vLight * uLevel + vPool * uPoolShare) * (0.45 + 0.55 * facing) * ribbed + own, 1.0);
}`;

/**
 * THE SOCKET AS A MOULDED FORM (the look word lampbody, lookSettings.lights.lampBody): the socket's own drawing
 * with its slots as shade and one soft light down its side. Two lines of the drawing are written anew and no
 * other; the drawing without the word is not touched.
 */
export function mouldedSocketFragment(): string {
  const slots = '    ribbed = 1.0 + vRibs * band * (1.0 - abs(vUp)) * (uRibLift * rib * rib - uRibs.y * (1.0 - rib));\n';
  const last = '  gl_FragColor = vec4(uColour * (vLight * uLevel + vPool * uPoolShare) * (0.45 + 0.55 * facing) * ribbed + own, 1.0);\n';
  const head = 'void main() {\n';
  if (SOCKET_FRAGMENT.split(slots).length !== 2 || SOCKET_FRAGMENT.split(last).length !== 2 || SOCKET_FRAGMENT.split(head).length !== 2) throw new Error('mouldedSocketFragment: the socket\'s drawing has not the lines it mends');
  return SOCKET_FRAGMENT
    .replace(head, `uniform vec4 uMould; // a slot's shade at most, a rib's lift, the sheen's strength and how tight it is\nuniform vec3 uGroove; // the groove under the collar: its two depths under the rim in metres, its shade at most\n${head}`)
    // A slot is a shade of the green, soft at its edges, and never black.
    .replace(slots, '    ribbed = 1.0 + vRibs * band * (1.0 - abs(vUp)) * (uMould.y * rib * rib - uMould.x * (1.0 - rib) * (1.0 - rib));\n')
    // One soft light down the side that is turned up and to the lens, of the socket's own green made paler.
    .replace(last, `  vec3 mouldN = normalize(vNormal);\n  vec3 mouldV = normalize(vView);\n  if (dot(mouldN, mouldV) < 0.0) mouldN = -mouldN;\n  float mouldShine = pow(max(0.0, dot(mouldN, normalize(mouldV + normalize(vec3(-0.5, 0.7, 0.5))))), uMould.w);\n  vec3 mouldLight = (uColour + vec3(0.01)) * (vLight * uLevel + vPool * uPoolShare) * (uMould.z * mouldShine);\n  float mouldGroove = 1.0 - uGroove.z * smoothstep(uGroove.x - 0.0002, uGroove.x, vDown) * (1.0 - smoothstep(uGroove.y, uGroove.y + 0.0003, vDown));\n  gl_FragColor = vec4(uColour * (vLight * uLevel + vPool * uPoolShare) * (0.45 + 0.55 * facing) * ribbed * mouldGroove + own + mouldLight, 1.0);\n`);
}

const WIRE_VERTEX = /* glsl */ `${ROOM_LIGHT}
${BULB_POOL_GLSL}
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
varying vec3 vPool;
void main() {
  vLight = roomLight(position, (modelMatrix * vec4(position, 1.0)).xyz);
  // The bulbs near a piece of wire light it: its own two leads most of all.
  vPool = bulbGlowAt(position, -1);
  // One ribbon that turns its flat side to the lens: each point steps half the wire's width to its side.
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 run = normalize((modelViewMatrix * vec4(along, 0.0)).xyz);
  vec3 side = cross(run, normalize(mv.xyz));
  float sideLength = length(side);
  side = sideLength > 1e-4 ? side / sideLength : vec3(1.0, 0.0, 0.0);
  // The wire is the whole width; a lead (one strand from the wire into a socket) is the share its mark names.
  float own = uWidth * abs(mark.x);
  float pixels = own * uPx / max(1e-4, -mv.z);
  // Never drawn narrower than a pixel: it fades instead, and is gone where it is too thin to draw.
  float wide = own * max(1.0, 1.0 / max(pixels, 1e-4));
  mv.xyz += side * sign(mark.x) * wide * 0.5;
  vSide = sign(mark.x);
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
uniform float uPoolShare;
varying float vSide;
varying float vAt;
varying float vShare;
varying float vPixels;
varying float vFade;
varying vec3 vLight;
varying vec3 vPool;
void main() {
  if (vShare < uFrom || vShare >= uTo) discard;
  float bump;
  if (vAt < 0.0) {
    // A lead is one round strand.
    bump = sqrt(max(0.0, 1.0 - vSide * vSide));
  } else {
    // Two round strands twisted round each other: each swings from one side of the ribbon to the other.
    float swing = 0.5 * sin(6.2831853 * vAt / uTwist);
    float off = min(abs(vSide - swing), abs(vSide + swing));
    bump = sqrt(max(0.0, 1.0 - (off / 0.56) * (off / 0.56)));
  }
  float twisted = 0.3 + 0.7 * bump;
  // From far the twist is smaller than a pixel and the wire is one even line.
  float shade = mix(0.75, twisted, smoothstep(2.0, 5.0, vPixels));
  gl_FragColor = vec4(uColour * (vLight * uLevel + vPool * uPoolShare) * shade, vFade);
}`;

interface WirePart {
  mesh: THREE.Mesh;
  /** The triangles of the whole wire and its leads, as the best level draws them. */
  triangles: number;
  /** The level the wire is drawn at, by how many bulbs a place reads at it: four, two or none (./pool, poolReads). */
  setReads(reads: number): void;
  setShown(from: number, to: number): void;
  dispose(): void;
}

/** The wire's length from its start up to each of its points. */
function wireLengths(strand: Strand): Float64Array {
  const n = strand.wirePoints;
  const length = new Float64Array(n);
  for (let i = 1; i < n; i += 1) {
    const o = i * WIRE_FLOATS;
    const dx = strand.wire[o]! - strand.wire[o - 3]!;
    const dy = strand.wire[o + 1]! - strand.wire[o - 2]!;
    const dz = strand.wire[o + 2]! - strand.wire[o - 1]!;
    length[i] = length[i - 1]! + Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  return length;
}

/** The point of the wire `where` metres along it, written to `into`. */
function wireAt(strand: Strand, length: Float64Array, where: number, into: THREE.Vector3): THREE.Vector3 {
  const n = strand.wirePoints;
  if (n < 2) return into.set(strand.wire[0] ?? 0, strand.wire[1] ?? 0, strand.wire[2] ?? 0);
  // The first piece that ends at or past the place, or the last piece.
  let low = 0;
  let high = n - 2;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (length[mid + 1]! < where) low = mid + 1;
    else high = mid;
  }
  const span = length[low + 1]! - length[low]!;
  const f = span > 0 ? Math.min(1, Math.max(0, (where - length[low]!) / span)) : 0;
  const w = low * WIRE_FLOATS;
  return into.set(
    strand.wire[w]! + (strand.wire[w + 3]! - strand.wire[w]!) * f,
    strand.wire[w + 1]! + (strand.wire[w + 4]! - strand.wire[w + 1]!) * f,
    strand.wire[w + 2]! + (strand.wire[w + 5]! - strand.wire[w + 2]!) * f,
  );
}

/**
 * Which way each bulb points: away from the point of the wire it sits on, so its socket's foot is toward the wire.
 * A bulb that sits on the wire itself points where its number says.
 */
function bulbDirections(strand: Strand, length: Float64Array): Float32Array {
  const count = strand.count;
  const whole = length[strand.wirePoints - 1] ?? 0;
  const out = new Float32Array(count * 3);
  const dir = new THREE.Vector3();
  const home = new THREE.Vector3();
  for (let i = 0; i < count; i += 1) {
    const o = i * BULB_FLOATS;
    wireAt(strand, length, strand.bulbs[o + 3]! * whole, home);
    dir.set(strand.bulbs[o]! - home.x, strand.bulbs[o + 1]! - home.y, strand.bulbs[o + 2]! - home.z);
    if (dir.length() < 0.002) {
      const a = hash01(i, count, 31) * Math.PI * 2;
      const y = 2 * hash01(i, count, 32) - 1;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      dir.set(exact.cos(a) * r, y, exact.sin(a) * r);
    }
    dir.normalize();
    out.set([dir.x, dir.y, dir.z], i * 3);
  }
  return out;
}

/** The bulbs whose leads the wire carries: which way each points, and whether the leads are bent for a picture from close. */
interface Leads {
  directions: Float32Array;
  fine: boolean;
}

/**
 * The laid wire as one ribbon, in pieces of about `piece` metres and in no more than `pieces` of them. With `leads`
 * the same ribbon carries two leads a bulb: single strands from the wire, a little before the bulb and a little
 * after it, into the foot of its socket.
 */
function buildWire(strand: Strand, px: { value: number }, room: Record<string, THREE.IUniform>, length: Float64Array, leads: Leads | null): WirePart {
  const W = lookSettings.lights.wire;
  // The points kept: one every `piece` metres, and the last.
  const n = strand.wirePoints;
  const whole = length[n - 1]! || 1;
  const piece = Math.max(W.piece, whole / W.pieces);
  const kept: number[] = [0];
  for (let i = 1; i < n - 1; i += 1) if (length[i]! - length[kept[kept.length - 1]!]! >= piece) kept.push(i);
  if (n > 1) kept.push(n - 1);
  const points = kept.length;
  const D = lookSettings.lights.micro.leads;
  const steps = leads ? (leads.fine ? D.fineSteps : 1) : 0;
  const all = points + (leads ? strand.count * 2 * (steps + 1) : 0);
  const position = new Float32Array(all * 2 * 3);
  const along = new Float32Array(all * 2 * 3);
  const mark = new Float32Array(all * 2 * 3);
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
  const fullEnd = index.length;
  if (leads) {
    const M = lookSettings.lights.micro;
    // A lead is one strand of the pair: its width is a share of the wire's, and its mark says it is not twisted.
    const share = D.width / WIRE_WIDTH;
    const foot = M.glass.length / 2 + M.socket.length - D.inside;
    const at = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const before = new THREE.Vector3();
    const after = new THREE.Vector3();
    const across = new THREE.Vector3();
    const from = new THREE.Vector3();
    const bend = new THREE.Vector3();
    const p = new THREE.Vector3();
    const t = new THREE.Vector3();
    let k = points;
    for (let i = 0; i < strand.count; i += 1) {
      const o = i * BULB_FLOATS;
      at.set(strand.bulbs[o]!, strand.bulbs[o + 1]!, strand.bulbs[o + 2]!);
      dir.set(leads.directions[i * 3]!, leads.directions[i * 3 + 1]!, leads.directions[i * 3 + 2]!);
      const where = strand.bulbs[o + 3]! * whole;
      wireAt(strand, length, Math.max(0, where - D.reach), before);
      wireAt(strand, length, Math.min(whole, where + D.reach), after);
      // The two leads go into the foot side by side, on the line the wire runs along there.
      across.copy(after).sub(before);
      across.addScaledVector(dir, -across.dot(dir));
      if (across.lengthSq() < 1e-10) across.set(dir.y, -dir.x, 0);
      if (across.lengthSq() < 1e-10) across.set(0, dir.z, -dir.y);
      across.normalize();
      for (let lead = 0; lead < 2; lead += 1) {
        const to = lead === 0 ? before : after;
        from.copy(at).addScaledVector(dir, -foot).addScaledVector(across, lead === 0 ? -D.apart : D.apart);
        // It leaves the socket straight down its length and bends over to the wire.
        bend.copy(from).addScaledVector(dir, -Math.min(D.bend, 0.5 * from.distanceTo(to)));
        for (let j = 0; j <= steps; j += 1) {
          const u = j / steps;
          if (steps === 1) {
            p.copy(from).lerp(to, u);
            t.copy(to).sub(from);
          } else {
            const v = 1 - u;
            p.copy(from).multiplyScalar(v * v).addScaledVector(bend, 2 * v * u).addScaledVector(to, u * u);
            t.copy(bend).sub(from).multiplyScalar(v).addScaledVector(to, u).addScaledVector(bend, -u);
          }
          if (t.lengthSq() < 1e-12) t.copy(dir).negate();
          t.normalize();
          for (let side = 0; side < 2; side += 1) {
            const q = (k * 2 + side) * 3;
            position.set([p.x, p.y, p.z], q);
            along.set([t.x, t.y, t.z], q);
            // Under 0 along the wire: a lead. Its place along the strand is its bulb's, so it is shown when its bulb is.
            mark.set([side === 0 ? -share : share, -1, strand.bulbs[o + 3]!], q);
          }
          if (j > 0) index.push(k * 2 - 2, k * 2 - 1, k * 2, k * 2, k * 2 - 1, k * 2 + 1);
          k += 1;
        }
      }
    }
  }
  // The lighter levels draw the same wire through fewer of its points: every second one at the middle level, with
  // the leads, and every third at the lightest, without them. The list holds the whole wire, the leads, then the
  // two lighter wires, so that each level is one run of it.
  const leadsEnd = index.length;
  const thinned = (every: number): void => {
    let last = 0;
    for (let k = every; last < points - 1; k += every) {
      const next = Math.min(points - 1, k);
      index.push(last * 2, last * 2 + 1, next * 2, next * 2, last * 2 + 1, next * 2 + 1);
      last = next;
    }
  };
  thinned(W.levels[0]);
  const halfEnd = index.length;
  thinned(W.levels[1]);
  const runs: Record<number, readonly [number, number]> = { 4: [0, leadsEnd], 2: [fullEnd, halfEnd - fullEnd], 0: [halfEnd, index.length - halfEnd] };
  const geometry = new THREE.BufferGeometry();
  geometry.setDrawRange(0, leadsEnd);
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
      uPoolShare: { value: lookSettings.lights.pool.wire },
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
  // The triangles of each level, by how many bulbs a place reads at it (four, two, none: ./pool).
  mesh.userData = { part: 'strand-wire', triangles: { 4: runs[4]![1] / 3, 2: runs[2]![1] / 3, 0: runs[0]![1] / 3 } };
  mesh.frustumCulled = false;
  mesh.onBeforeRender = pixelsTeller(px);
  return {
    mesh,
    triangles: leadsEnd / 3,
    setReads(reads) {
      const run = runs[reads] ?? runs[4]!;
      geometry.setDrawRange(run[0], run[1]);
    },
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
  const px: Pixels = { value: 1 };
  // The crown's shade is the needles' own when they were built for this tree; a strand built before them is shaded by nothing.
  const own = shadeOf(tree) ? null : shadeTextures();
  // The tree's pool of bulb light: this strand's bulbs go into it, and its wire and sockets read it as the needles do.
  const pool = poolOf(tree);
  px.kept = () => pool.whole;
  const room = { ...roomLightUniforms(ask.light ?? lookSettings.roomLight.living, shadeOf(tree) ?? own!), ...pool.uniforms };
  const length = wireLengths(strand);
  const directions = bulbDirections(strand, length);
  const wire = ask.wire === false ? null : buildWire(strand, px, room, length, bulb === 'micro' ? { directions, fine: ask.fine === true } : null);
  if (wire) syncBefore(wire, pool);

  // Every other bulb is still its stand-in's ball, on the laid wire.
  if (bulb !== 'micro') {
    const plain = buildStandInBulbs(strand, bulb, colours);
    let range: readonly [number, number] = [0, 1];
    const setShown = plain.setShown;
    const dispose = plain.dispose;
    // The look word `realbulb`, a trial: the stand-in's ball takes a round glass body on a socket and a light of its own.
    const dressed = lookOn('realbulb') ? dressRealBulbs(plain, strand, bulb, colours, directions, px) : null;
    if (dressed) plain.mesh.onBeforeRender = pixelsTeller(px);
    // The ball's light by the strand's own motions (motion.ts: the sparkle, and under `showmotion` the motions that read), set here as the stand-in sets it.
    const shownTime = (t: number, motion: string, level = 1): void => {
      const width = STANDIN_BULB_WIDTH[bulb] ?? STANDIN_BULB_WIDTH.micro!;
      const glow = Math.min(9, Math.max(2.5, 9 * (0.012 / width)));
      const set = colours.length ? colours : [new THREE.Color(0xffb469)];
      const c = new THREE.Color();
      for (let i = 0; i < strand.count; i += 1) plain.mesh.setColorAt(i, c.copy(set[i % set.length]!).multiplyScalar(glow * level * lampLevel(motion, i, strand.bulbs[i * BULB_FLOATS + 3]!, t, pool.whole)));
      if (plain.mesh.instanceColor) plain.mesh.instanceColor.needsUpdate = true;
      thrown.tell(motion, t, glow * level, set, pool.whole);
    };
    // What the pool takes: the ball's own colours, or under the word `sparkletwo` the sparkle's thrown light.
    const thrown = thrownOf(strand, () => plain.mesh.instanceColor);
    if (wire) plain.mesh.add(wire.mesh);
    const held = pool.add({ strand, floats: BULB_FLOATS, colours: () => thrown.colours(), range: () => range, knee: () => thrown.knee() });
    return Object.defineProperties(plain, {
      real: { value: true, enumerable: true },
      draws: { value: wire ? 2 : 1, enumerable: true },
      range: { get: () => range, enumerable: true },
      triangles: { value: (dressed ? dressed.triangles : plain.triangles) + (wire ? wire.triangles : 0), enumerable: true },
      setShown: { value: (from: number, to: number) => { range = [from, to]; setShown(from, to); wire?.setShown(from, to); }, enumerable: true },
      setTime: { value: shownTime, enumerable: true },
      setWhole: { value: (on: boolean) => pool.setWhole(on), enumerable: true },
      dispose: { value: () => { held.remove(); wire?.dispose(); own?.lit.dispose(); own?.sky.dispose(); dressed?.dispose(); dispose(); }, enumerable: true },
    }) as Bulbs;
  }

  const fine = ask.fine === true;
  const count = strand.count;
  // The look word `finebulb`, a trial: the bulbs near the lens take the fine shapes and the others keep these.
  // The look word `microglass`, a trial: the bulbs near the lens are drawn as glass lamps (microglass.ts), whether the others are plain or fine.
  const glassy = lookOn('microglass');
  const picking = glassy || (lookOn('finebulb') && !fine);
  const pickData = picking ? new Float32Array(PICK_PLACES * Math.max(1, count) * 4) : null;
  const pickTexture = pickData ? new THREE.DataTexture(pickData, PICK_PLACES, Math.max(1, count), THREE.RGBAFormat, THREE.FloatType) : null;
  if (pickTexture) pickTexture.needsUpdate = true;
  const tPick: Record<string, THREE.IUniform> = picking ? { tPick: { value: pickTexture } } : {};
  const glass = glassGeometry(fine);
  // The glass's own drawing: with the word `glow` a far glass is drawn larger. The pick's fine glass draws the same.
  // With the word `spark` a far glass is a round point, larger than under `glow`; it stands with or without `glow`.
  const sparked = lookOn('spark');
  const K = lookSettings.lights.sparkTrial;
  // The second drawing of the word (sparkTrial.variant 2): the core under the clip, its size by what a strand gives.
  const second = sparked && K.variant === 2;
  // The third (sparkTrial.third): on the second's base, the glass a round found by the lens's own line.
  const third = sparked && K.variant === 3;
  const T = K.third;
  // The second's base: the glass laid after the solid things with a soft edge, its size by what the strand gives, the light round it.
  const based = second || third;
  // The shape for the whole tree only bounds the third's round; the fine shape draws itself.
  const hullDefines: Record<string, number> = third && !fine ? { HULL: 1 } : {};
  // The rule of the amount (lookSettings.lights.amount): past 600 bulbs, counted as on the first fir (amountOn), the third's far glass is pointed. Up to 600 the glass is drawn by the same words as before.
  const byAmount = lightByAmount(amountOn(tree.heightFt, count));
  // The lamp (the look word `lamp`, lookSettings.lights.lampTrial): the third's far glass is a round and not a capsule, pointed at every amount by the word's own point, and dimmer the deeper it sits in the needles.
  const lamped = third && lookOn('lamp');
  const LP = lookSettings.lights.lampTrial;
  const pointed = third && (lamped || byAmount.share > 0);
  // The lamp's dimming by its depth is the lamp's own at every look: the look word `lit` had numbers of its own here and they made the lamps' burnt middles broader (lookSettings.lights.litTrial).
  const lampDim = LP.dim;
  // The far lamp's own size past 600 bulbs (the look word `fuller`, lookSettings.lights.fullerTrial): from the lamp's own at 600 bulbs to the trial's at 800 and over. Up to 600, and without the word, the lamp's own.
  const lampSwell = lamped && lookOn('fuller') ? LP.swell + (lookSettings.lights.fullerTrial.swell - LP.swell) * fullerShare(tree.heightFt, count) : LP.swell;
  const farDefines: Record<string, number> = { ...(pointed ? { POINTED: 1 } : {}), ...(lamped ? { LAMP: 1 } : {}) };
  const glassDefines: Record<string, number> = { ...hullDefines, ...farDefines };
  const glassVertex = third ? GLASS_VERTEX_SPARK3 : second ? GLASS_VERTEX_SPARK2 : sparked ? GLASS_VERTEX_SPARK : lookOn('glow') ? GLASS_VERTEX_GLOW : GLASS_VERTEX;
  const glassFragment = third ? GLASS_FRAGMENT_SPARK3 : second ? GLASS_FRAGMENT_SPARK2 : sparked ? GLASS_FRAGMENT_SPARK : GLASS_FRAGMENT;
  if (based) {
    // How far out in the crown each bulb stands, as a share of the crown's reach at its height: 1 at the crown's own line, more on a tip that stands out of it.
    const outs = new Float32Array(Math.max(1, count));
    for (let i = 0; i < count; i += 1) {
      const o = i * BULB_FLOATS;
      const x = strand.bulbs[o]!;
      const z = strand.bulbs[o + 2]!;
      outs[i] = Math.min(2, Math.sqrt(x * x + z * z) / Math.max(0.08, reachAt(tree, strand.bulbs[o + 1]!)));
    }
    glass.setAttribute('aOut', new THREE.InstancedBufferAttribute(outs, 1));
  }
  const glassMaterial = new THREE.ShaderMaterial({
    defines: glassDefines,
    uniforms: {
      uPx: px,
      uLeast: { value: M.leastPixels },
      uWidth: { value: M.glass.radius * 2 },
      uBody: { value: M.body },
      uCore: { value: M.core },
      uCoreTight: { value: M.coreTight },
      uHalf: { value: M.glass.length / 2 },
      uNearFrom: { value: new THREE.Vector2(M.near.from, M.near.whole) },
      uNear: { value: third ? new THREE.Vector3(T.near.wall, T.near.middle, T.near.rim) : second ? new THREE.Vector3(K.second.near.wall, K.second.near.middle, K.second.near.rim) : new THREE.Vector3(M.near.wall, M.near.middle, M.near.rim) },
      uNearCore: { value: new THREE.Vector2(M.near.filamentTight, third ? T.near.pale : M.near.pale) },
      uFilament: { value: third ? new THREE.Vector3(T.near.filament[0], T.near.filament[1], T.near.filament[2]) : new THREE.Vector3(M.near.filamentAt, M.near.filamentSize, M.near.filament) },
      ...tPick,
    },
    vertexShader: picking ? unpickedVertex(glassVertex) : glassVertex,
    fragmentShader: glassFragment,
    // The second drawing of `spark`, and the third on its base, lay a far glass's soft edge over what stands behind it.
    ...(based ? SOFT_GLASS_MARKS : {}),
  });
  if (lookOn('glow') || sparked) glassMaterial.uniforms.uSwell = { value: new THREE.Vector3(lamped ? lampSwell : third ? T.swell : second ? K.second.swell : sparked ? K.swell : lookSettings.lights.glowTrial.swell, lookSettings.lights.glowTrial.from, lookSettings.lights.glowTrial.whole) };
  if (sparked) glassMaterial.uniforms.uBall = { value: K.round };
  // How far each bulb burns, one place a bulb: a far glass that is down or out is not drawn (decision (809)).
  const litData = new Float32Array(Math.max(1, count)).fill(1);
  const litTexture = new THREE.DataTexture(litData, Math.max(1, count), 1, THREE.RedFormat, THREE.FloatType);
  litTexture.needsUpdate = true;
  if (based) {
    glassMaterial.uniforms.tLit = { value: litTexture };
    glassMaterial.uniforms.uDown = { value: new THREE.Vector3(...M.down) };
  }
  if (second) {
    glassMaterial.uniforms.uTurn = { value: new THREE.Vector2(K.second.turn[0], K.second.turn[1]) };
    glassMaterial.uniforms.uDeep = { value: new THREE.Vector3(K.second.deep[0], K.second.deep[1], K.second.deep[2]) };
    glassMaterial.uniforms.uTop = { value: new THREE.Vector3(K.second.top, K.second.rim[0], K.second.rim[1]) };
    glassMaterial.uniforms.uPale = { value: K.second.pale };
    glassMaterial.uniforms.uSkirt = { value: new THREE.Vector3(K.second.skirt[0], K.second.skirt[1], K.second.skirt[2]) };
  }
  if (third) {
    glassMaterial.uniforms.uTurn = { value: new THREE.Vector2(T.turn[0], T.turn[1]) };
    glassMaterial.uniforms.uDeep = { value: new THREE.Vector3(T.deep[0], T.deep[1], T.deep[2]) };
    glassMaterial.uniforms.uTop = { value: new THREE.Vector3(T.top, T.rim[0], T.rim[1]) };
    glassMaterial.uniforms.uPale = { value: new THREE.Vector3(T.pale[0], T.pale[1], T.pale[2]) };
    // The capsule: its round and its straight part in the far form, and how far out the bounding shape's points stand (its sides' corners clear the round).
    glassMaterial.uniforms.uForm = { value: new THREE.Vector3(T.rim[0], lamped ? LP.stretch : T.stretch, T.clear / exact.cos(Math.PI / M.glass.sides)) };
    glassMaterial.uniforms.uPeak = lamped ? { value: new THREE.Vector3(LP.peak[0], LP.peak[1], LP.peak[2]) } : { value: new THREE.Vector3(T.peak[0], T.peak[1], T.peak[2]) };
    glassMaterial.uniforms.uEdge = { value: T.rim[2] };
    glassMaterial.uniforms.uPeakTurn = { value: new THREE.Vector2(T.peakTurn[0], T.peakTurn[1]) };
    glassMaterial.uniforms.uTip = { value: new THREE.Vector3(T.near.tip[0], T.near.tip[1], T.near.tip[2]) };
    glassMaterial.uniforms.uFoot = { value: new THREE.Vector2(T.near.foot[0], T.near.foot[1]) };
    glassMaterial.uniforms.uSkirt = { value: new THREE.Vector3(T.skirt[0], T.skirt[1], T.skirt[2]) };
    if (pointed) glassMaterial.uniforms.uPoint = lamped ? { value: new THREE.Vector3(LP.point[0], LP.point[1], LP.point[2]) } : { value: new THREE.Vector3(byAmount.point[0], byAmount.point[1], byAmount.point[2]) };
    if (lamped) glassMaterial.uniforms.uDim = { value: new THREE.Vector3(lampDim[0], lampDim[1], lampDim[2]) };
    glassMaterial.uniforms.uSkirtPale = { value: new THREE.Vector2(T.skirtPale[0], T.skirtPale[1]) };
  }
  const mesh = new THREE.InstancedMesh(glass, glassMaterial, Math.max(1, count));
  mesh.count = count;
  mesh.name = 'bulbs';
  mesh.userData = { part: 'bulbs', bulb };
  mesh.frustumCulled = false;
  mesh.onBeforeRender = pixelsTeller(px);

  const socket = socketGeometry(fine);
  // Under the word the flat top of a fine socket takes its glass's light by the glass's share of the picture.
  const ringed = lookOn('finebulb') || lookOn('microglass');
  const ringDefines: Record<string, number> = ringed ? { RING_SHARE: 1 } : {};
  // Under the second drawing of `spark` the ring's strength is that drawing's own.
  const secondRing = lookOn('spark') && lookSettings.lights.sparkTrial.variant === 2;
  const thirdRing = lookOn('spark') && lookSettings.lights.sparkTrial.variant === 3;
  const socketMaterial = new THREE.ShaderMaterial({
    defines: ringDefines,
    uniforms: {
      ...room,
      uColour: { value: new THREE.Vector3(...M.socket.colour) },
      uLevel: { value: lookSettings.lights.wire.level },
      uTop: { value: socketTop() },
      uRim: { value: new THREE.Vector3(ringed ? (thirdRing ? lookSettings.lights.sparkTrial.third.ringTop : secondRing ? lookSettings.lights.sparkTrial.second.ringTop : M.pick.ringTop) : M.rim.top, M.rim.through, M.rim.depth) },
      ...(ringed ? { uRing: { value: new THREE.Vector3(M.pick.share, M.pick.share * M.pick.ringWhole, M.glass.radius * 2) }, uRingNear: { value: new THREE.Vector2(M.glass.radius, M.pick.ringReach) } } : {}),
      uSheen: { value: M.rim.sheen },
      uPoolShare: { value: lookSettings.lights.pool.socket },
      uPoolFirst: { value: 0 },
      uPx: px,
      uWide: { value: M.socket.radius * 2 },
      uRibs: { value: new THREE.Vector4(M.socket.ribs.count, M.socket.ribs.dark, M.socket.ribs.from, M.socket.ribs.whole) },
      uRibLift: { value: M.socket.ribs.lift },
      uRibBand: { value: new THREE.Vector2(M.socket.length * M.socket.ribs.band[0], M.socket.length * M.socket.ribs.band[1]) },
      ...tPick,
    },
    vertexShader: picking ? unpickedVertex(SOCKET_VERTEX) : SOCKET_VERTEX,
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
  // The light round a far bulb (the second drawing of `spark`): one draw more, two triangles a bulb. It is laid
  // over the picture before the wire and the glass, adds its light and hides nothing.
  let skirt: THREE.InstancedMesh | null = null;
  if (based) {
    const flat = new THREE.BufferGeometry();
    flat.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    flat.setIndex([0, 1, 2, 0, 2, 3]);
    flat.setAttribute('aOut', glass.getAttribute('aOut'));
    const skirtMaterial = new THREE.ShaderMaterial({
      ...(lamped ? { defines: { LAMP: 1 } } : {}),
      uniforms: glassMaterial.uniforms,
      vertexShader: third ? SKIRT_VERTEX_SPARK3 : SKIRT_VERTEX,
      fragmentShader: third ? SKIRT_FRAGMENT_SPARK3 : SKIRT_FRAGMENT,
      ...SKIRT_KEEPS_MARK,
      depthWrite: false,
    });
    skirt = new THREE.InstancedMesh(flat, skirtMaterial, Math.max(1, count));
    skirt.count = count;
    skirt.name = 'bulb skirts';
    skirt.userData = { part: 'bulbs', bulb };
    skirt.frustumCulled = false;
    skirt.renderOrder = -1;
    skirt.instanceMatrix = mesh.instanceMatrix;
    skirt.onBeforeRender = pixelsTeller(px);
    mesh.add(skirt);
  }
  if (wire) mesh.add(wire.mesh);

  // Each bulb stands at its place, pointing its own way, and is turned about its own length by its number.
  const places = new Float32Array(count * 16);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const at = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < count; i += 1) {
    const o = i * BULB_FLOATS;
    at.set(strand.bulbs[o]!, strand.bulbs[o + 1]!, strand.bulbs[o + 2]!);
    dir.set(directions[i * 3]!, directions[i * 3 + 1]!, directions[i * 3 + 2]!);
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
      const burns = level * lampLevel(motion, i, strand.bulbs[i * BULB_FLOATS + 3]!, t, pool.whole);
      const k = M.brightness * burns;
      mesh.setColorAt(i, c.copy(set[i % set.length]!).multiplyScalar(k));
      if (litData[i] !== burns) {
        litData[i] = burns;
        litTexture.needsUpdate = true;
      }
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    thrown.tell(motion, t, M.brightness * level, set, pool.whole);
  };
  // What the pool takes: the lamps' own colours, or under the word `sparkletwo` the sparkle's thrown light.
  const thrown = thrownOf(strand, () => mesh.instanceColor);
  tell(0, 'steady', 1);
  // A socket is lit by its own bulb: one list of colours for both, as one list of places.
  sockets.instanceColor = mesh.instanceColor;
  if (skirt) skirt.instanceColor = mesh.instanceColor;

  let shown = count;
  let range: readonly [number, number] = [0, 1];
  const held = pool.add({ strand, floats: BULB_FLOATS, colours: () => thrown.colours(), range: () => range, knee: () => thrown.knee() });
  sockets.onBeforeRender = () => {
    pool.sync();
    socketMaterial.uniforms.uPoolFirst!.value = held.first;
  };
  // The fine shapes of the bulbs picked: a glass and a socket more, drawn for those bulbs alone. Their places and
  // colours come from the pick's picture, which is brought up to the lens before any shape of the strand draws.
  const near: { dispose(): void }[] = [];
  if (picking && pickData && pickTexture) {
    const picked = new Uint32Array(Math.max(1, count));
    const scratch = new Float32Array(pickData.length);
    const nearParts: THREE.InstancedMesh[] = [];
    const seeThrough = glassy && lookOn('lampbody');
    const depths = new Float32Array(seeThrough ? Math.max(1, count) : 0);
    if (glassy) {
      // The glass as a lamp with a drawing of its own, in the fine socket turned as round as the glass.
      const lampGeometry = microGlassGeometry();
      const setOf = setTexture(set, count);
      // The look word lampbody: the glass and the socket of a lamp picked take their own drawing (lookSettings.lights.lampBody).
      const bodied = lookOn('lampbody');
      const lampMaterial = bodied
        ? new THREE.ShaderMaterial({ uniforms: { ...room, ...microLampUniforms(setOf), tPick: { value: pickTexture } }, vertexShader: pickedVertex(microLampVertex(ROOM_LIGHT)), fragmentShader: microLampFragment(), transparent: true, premultipliedAlpha: true })
        : new THREE.ShaderMaterial({ uniforms: { ...microGlassUniforms(setOf), tPick: { value: pickTexture } }, vertexShader: pickedVertex(MICRO_GLASS_VERTEX), fragmentShader: MICRO_GLASS_FRAGMENT });
      const lamps = new THREE.InstancedMesh(lampGeometry, lampMaterial, Math.max(1, count));
      lamps.name = 'bulbs near (glass lamps)';
      // Drawing three: the glass is blended over what stands behind it, after the wire and before the glow.
      if (bodied) lamps.renderOrder = lookSettings.lights.lampBody.order;
      const roundSocket = socketGeometry(true, lookSettings.lights.microGlassTrial.sides);
      const roundSocketMaterial = bodied
        ? new THREE.ShaderMaterial({ defines: ringDefines, uniforms: { ...socketMaterial.uniforms, uMould: { value: new THREE.Vector4(lookSettings.lights.lampBody.slot, lookSettings.lights.lampBody.rib, lookSettings.lights.lampBody.sheen, lookSettings.lights.lampBody.gloss) }, uGroove: { value: new THREE.Vector3(M.socket.collar + lookSettings.lights.lampBody.groove[0], M.socket.collar + lookSettings.lights.lampBody.groove[1], lookSettings.lights.lampBody.groove[2]) } }, vertexShader: pickedVertex(SOCKET_VERTEX), fragmentShader: mouldedSocketFragment(), side: THREE.DoubleSide })
        : new THREE.ShaderMaterial({ defines: ringDefines, uniforms: socketMaterial.uniforms, vertexShader: pickedVertex(SOCKET_VERTEX), fragmentShader: SOCKET_FRAGMENT, side: THREE.DoubleSide });
      const roundSockets = new THREE.InstancedMesh(roundSocket, roundSocketMaterial, Math.max(1, count));
      roundSockets.name = 'bulb sockets near';
      // The glow about a burning lamp: a round that faces the lens, laid over what stands about the lamp.
      const haloGeometry = new THREE.PlaneGeometry(1, 1);
      const haloMaterial = new THREE.ShaderMaterial({ uniforms: { ...microHaloUniforms(), tPick: { value: pickTexture } }, vertexShader: pickedVertex(MICRO_HALO_VERTEX), fragmentShader: MICRO_HALO_FRAGMENT, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
      const halos = new THREE.InstancedMesh(haloGeometry, haloMaterial, Math.max(1, count));
      halos.name = 'bulbs near (glow)';
      // The look word glowlast: after the wire, which is blended in the same pass and would stand over the glow.
      if (lookOn('glowlast')) halos.renderOrder = lookSettings.lights.glowLast.order;
      nearParts.push(lamps, roundSockets, halos);
      near.push(lampGeometry, lampMaterial, setOf, lamps, roundSocket, roundSocketMaterial, roundSockets, haloGeometry, haloMaterial, halos);
    } else {
      const fineGlass = glassGeometry(true);
      const fineSocket = socketGeometry(true);
      // The fine glass reads the same place in the crown as the plain one (the second drawing of `spark`).
      const outs = glass.getAttribute('aOut');
      if (outs) fineGlass.setAttribute('aOut', outs);
      const fineGlassMaterial = new THREE.ShaderMaterial({ ...(pointed ? { defines: farDefines } : {}), uniforms: glassMaterial.uniforms, vertexShader: pickedVertex(glassVertex), fragmentShader: glassFragment, ...(based ? SOFT_GLASS_MARKS : {}) });
      const fineSocketMaterial = new THREE.ShaderMaterial({ defines: ringDefines, uniforms: socketMaterial.uniforms, vertexShader: pickedVertex(SOCKET_VERTEX), fragmentShader: SOCKET_FRAGMENT, side: THREE.DoubleSide });
      const nearGlass = new THREE.InstancedMesh(fineGlass, fineGlassMaterial, Math.max(1, count));
      const nearSockets = new THREE.InstancedMesh(fineSocket, fineSocketMaterial, Math.max(1, count));
      nearGlass.name = 'bulbs near';
      nearSockets.name = 'bulb sockets near';
      nearParts.push(nearGlass, nearSockets);
      near.push(fineGlass, fineSocket, fineGlassMaterial, fineSocketMaterial, nearGlass, nearSockets);
    }
    for (const part of nearParts) {
      part.count = 0;
      part.userData = { part: 'bulbs', bulb };
      part.frustumCulled = false;
      mesh.add(part);
    }
    const tellPixels = pixelsTeller(px);
    // A bulb the strand does not show now (setShown) has no size in the shapes for the whole tree, and is not picked.
    const shownPlaces = mesh.instanceMatrix.array;
    const drawn = (i: number): boolean => shownPlaces[i * 16] !== 0 || shownPlaces[i * 16 + 1] !== 0 || shownPlaces[i * 16 + 2] !== 0;
    const before: THREE.Object3D['onBeforeRender'] = function (this: THREE.Object3D, ...told) {
      tellPixels.apply(this, told);
      pool.sync();
      socketMaterial.uniforms.uPoolFirst!.value = held.first;
      const camera = told[2];
      // At the level whose places read no bulb of their own (Low) no bulb is picked.
      const n = pool.reads > 0 ? pickBulbs(places, count, drawn, mesh.matrixWorld.elements, camera.matrixWorldInverse.elements, camera.projectionMatrix.elements, picked) : 0;
      // Glass that is seen through is drawn from the back to the front: a near lamp behind a near lamp shows through it.
      if (seeThrough) farthestFirst(picked, n, places, mesh.matrixWorld.elements, camera.matrixWorldInverse.elements, depths);
      if (writePick(pickData, picked, n, count, places, mesh.instanceColor ? (mesh.instanceColor.array as ArrayLike<number>) : null, scratch)) pickTexture.needsUpdate = true;
      for (const part of nearParts) part.count = n;
    };
    for (const part of [mesh, sockets, ...nearParts]) part.onBeforeRender = before;
    near.push(pickTexture);
  }
  if (lamped) {
    // The lamp at the level whose places read no lamp of their own (Low): the warm pool does not reach that
    // level, and a small dim lamp without its pool leaves the fir darker there. The glass is told the third's own
    // numbers at that level (its point the amount's, or none) and the lamp's at the others, before any part of
    // the strand draws; nothing is built again.
    const u = glassMaterial.uniforms;
    const none = [1, 1, 1] as const;
    // The look word `phone` (lookSettings.lights.phoneTrial), at that level alone: the lamps deep in the crown are
    // dimmed as the lamp's own drawing dims them, and the swell goes by the pixels a metre takes at the fir (below).
    const phoned = lookOn('phone');
    const PH = lookSettings.lights.phoneTrial;
    const tell = (whole: boolean): void => {
      (u.uForm!.value as THREE.Vector3).y = whole ? LP.stretch : T.stretch;
      // The lamp's size past 600 bulbs goes with the lamp: at that level the glass has the third's own.
      (u.uSwell!.value as THREE.Vector3).x = whole ? lampSwell : T.swell;
      (u.uPeak!.value as THREE.Vector3).fromArray(whole ? LP.peak : T.peak);
      (u.uPoint!.value as THREE.Vector3).fromArray(whole ? LP.point : byAmount.share > 0 ? byAmount.point : none);
      // Past both ends of the crown's reach no lamp is dimmed: the share stays 1.
      (u.uDim!.value as THREE.Vector3).fromArray(whole ? lampDim : phoned && PH.dim ? LP.dim : LAMP_UNDIMMED);
    };
    // The fir's middle and the lens, for the pixels a metre takes there; the picture's size as the strand's own teller reads it.
    const firAt = new THREE.Vector3();
    const lensAt = new THREE.Vector3();
    const size = new THREE.Vector2();
    const halfHeight = tree.heightFt * 0.3048 * 0.5;
    let whole = true;
    for (const part of [mesh, ...mesh.children]) {
      const before = part.onBeforeRender;
      part.onBeforeRender = function (...told) {
        const now = pool.reads > 0;
        if (now !== whole) {
          whole = now;
          tell(whole);
        }
        if (!now && phoned) {
          // A lens that comes nearer finds more pixels a metre, and the swell comes back to the whole.
          const renderer = told[0];
          const camera = told[2];
          const target = renderer.getRenderTarget();
          const rows = target ? target.height : renderer.getDrawingBufferSize(size).y;
          firAt.setFromMatrixPosition(mesh.matrixWorld);
          firAt.y += halfHeight;
          const away = firAt.distanceTo(lensAt.setFromMatrixPosition(camera.matrixWorld));
          (u.uSwell!.value as THREE.Vector3).x = phoneSwell(T.swell, pixelsAMetreAt(rows, camera.projectionMatrix.elements[5]!, away));
        }
        before.apply(this, told);
      };
    }
  }
  const glassTriangles = glass.index!.count / 3;
  const socketTriangles = socket.index!.count / 3;
  return {
    mesh,
    count,
    real: true,
    // With the pick on, two draws more when a bulb is near enough to take the fine shapes; the glass lamp's glow
    // about it (the look word `microglass`) is a third, of two triangles a lamp picked.
    // And one more for the light round the far bulbs under the second drawing of `spark`, of two triangles a bulb.
    draws: (wire ? 3 : 2) + (picking ? (glassy ? 3 : 2) : 0) + (skirt ? 1 : 0),
    triangles: (glassTriangles + socketTriangles + (skirt ? 2 : 0)) * count + (wire ? wire.triangles : 0),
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
    setWhole(on) {
      pool.setWhole(on);
    },
    dispose() {
      held.remove();
      for (const part of near) part.dispose();
      wire?.dispose();
      own?.lit.dispose();
      own?.sky.dispose();
      glass.dispose();
      glassMaterial.dispose();
      litTexture.dispose();
      socket.dispose();
      socketMaterial.dispose();
      sockets.dispose();
      if (skirt) {
        skirt.geometry.dispose();
        (skirt.material as THREE.Material).dispose();
        skirt.dispose();
      }
      mesh.dispose();
    },
  };
}
