// The film's glints on the real balls (ornamentSettings.glints; the look's `fx.glints`): a small four-rayed flash
// that comes and goes on each ball as the lens or the tree turns, by the law of the approved draft
// (references/drafts/film-draft-02/src/film.js 236 to 240). Built only while ornamentSettings.glints.on is true,
// which it is not: with it off no object, no program and no uniform of this file is in the scene.
// WRITTEN, NOT DRAWN: no picture of it has been taken.
import * as THREE from 'three';
import type { PlacedBall } from './balls';
import { ornamentSettings } from './ornamentSettings';

type GlintSettings = typeof ornamentSettings.glints;

/** A share in 0 to 1 of a whole number, the same on every machine. */
function share(n: number): number {
  let x = (Math.imul(n | 0, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0;
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39) >>> 0;
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

/** A ball's own two numbers, of its seed: its place in the flash's wave, in radians, and its offset, 0 to 1. */
export function glintOwn(seed: number): { phase: number; rnd: number } {
  const n = Math.round(seed * 1000);
  return { phase: share(n) * 2 * Math.PI, rnd: share(n + 0x51ed27) };
}

/**
 * How bright a ball's flash stands, 0 to 1. az: the lens's turn round the tree against the ball's own, in
 * radians; time: the film's seconds. Under the floor there is none. The drawing's own sum (VERT below).
 */
export function glintStrength(own: { phase: number; rnd: number }, az: number, time: number, G: GlintSettings = ornamentSettings.glints): number {
  const wave = Math.sin(own.phase * G.phase + az * G.turn + time * G.rate + own.rnd * G.spread);
  const v = Math.pow(Math.max(0, wave), G.sharp);
  return v > G.floor ? v : 0;
}

const VERT = /* glsl */ `
attribute vec4 aBall; // the ball's middle among the tree's own places, and its radius
attribute vec2 aOwn;  // its place in the wave and its offset
uniform vec4 uGlints; // the film's strength, its seconds, the share of the tree's bulbs that burn
uniform vec4 uLaw;    // phase, turn, rate, spread
uniform vec4 uForm;   // sharp, floor, the reach at rest and what a full flash adds (shares of the frame's height)
uniform vec4 uSeen;   // facing from, facing gain, the share kept in the dark, alpha
uniform vec4 uScale;  // pixels a metre at scale one, least, most
uniform vec2 uAt;     // where on the ball, in radii right and up
varying vec2 vAt;
varying float vLight;
void main() {
  vec3 world = (modelMatrix * vec4(aBall.xyz, 1.0)).xyz;
  vec3 trunk = (modelMatrix * vec4(0.0, aBall.y, 0.0, 1.0)).xyz;
  vec2 out2 = world.xz - trunk.xz;
  vec3 to = cameraPosition - world;
  float facing = dot(out2, to.xz) / max(length(out2) * length(to), 1e-6);
  float az = atan(cameraPosition.x - trunk.x, cameraPosition.z - trunk.z) - atan(out2.x, out2.y);
  float flash = pow(max(sin(aOwn.x * uLaw.x + az * uLaw.y + uGlints.y * uLaw.z + aOwn.y * uLaw.w), 0.0), uForm.x);
  float light = flash > uForm.y && facing >= uSeen.x
    ? uSeen.w * flash * uGlints.x * clamp(facing * uSeen.y, 0.0, 1.0) * (uSeen.z + (1.0 - uSeen.z) * clamp(uGlints.z, 0.0, 1.0))
    : 0.0;
  float radius = aBall.w * length(modelMatrix[0].xyz);
  vec4 seen = viewMatrix * vec4(world, 1.0);
  seen.xyz += radius * 1.02 * vec3(uAt, sqrt(max(1.0 - dot(uAt, uAt), 0.0)));
  vec4 clip = projectionMatrix * seen;
  float metre = 270.0 * projectionMatrix[1][1] / max(-seen.z, 1e-4);
  float reach = (uForm.z + uForm.w * flash) * clamp(metre / uScale.x, uScale.y, uScale.z);
  vec2 half2 = vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.0) * 2.0 * reach;
  vAt = position.xy;
  vLight = light;
  // A ball with no flash is put off the frame: nothing of it is drawn.
  gl_Position = light > 0.003 ? clip + vec4(position.xy * half2 * clip.w, 0.0, 0.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;

const FRAG = /* glsl */ `
uniform vec3 uColour;
uniform vec2 uRay; // the rays' lean, and their width as a share of their length
varying vec2 vAt;
varying float vLight;
void main() {
  // The glow: half the rays' length wide, the draft's four stops.
  float g = length(vAt) / 0.5;
  float glow = g < 0.3 ? mix(1.0, 0.42, g / 0.3) : g < 0.65 ? mix(0.42, 0.1, (g - 0.3) / 0.35) : g < 1.0 ? mix(0.1, 0.0, (g - 0.65) / 0.35) : 0.0;
  // Four rays, leant: bright at the middle, gone at their ends.
  float c = cos(uRay.x), s = sin(uRay.x);
  vec2 p = abs(vec2(c * vAt.x + s * vAt.y, c * vAt.y - s * vAt.x));
  float ray = (1.0 - smoothstep(0.5 * uRay.y, uRay.y, min(p.x, p.y))) * max(1.0 - max(p.x, p.y), 0.0);
  gl_FragColor = vec4(uColour, vLight * min(glow + ray, 1.0));
}`;

/** The flashes of a group of balls. */
export interface BallGlints {
  group: THREE.Group;
  /** The film's strength for this frame, its seconds, and the share of the tree's bulbs that burn. No strength: nothing is drawn. */
  set(strength: number, time: number, lit: number): void;
  dispose(): void;
}

/** One flash for each ball, drawn as light added to the picture; hidden until a strength over nothing is set. */
export function buildGlints(balls: readonly PlacedBall[], G: GlintSettings = ornamentSettings.glints): BallGlints {
  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  const ball = new Float32Array(balls.length * 4);
  const own = new Float32Array(balls.length * 2);
  balls.forEach((b, i) => {
    ball.set([b.centre[0], b.centre[1], b.centre[2], b.radius], i * 4);
    const o = glintOwn(b.seed);
    own.set([o.phase, o.rnd], i * 2);
  });
  quad.setAttribute('aBall', new THREE.InstancedBufferAttribute(ball, 4));
  quad.setAttribute('aOwn', new THREE.InstancedBufferAttribute(own, 2));
  quad.instanceCount = balls.length;
  const uGlints = new THREE.Vector4(0, 0, 1, 0);
  const material = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uGlints: { value: uGlints },
      uLaw: { value: new THREE.Vector4(G.phase, G.turn, G.rate, G.spread) },
      uForm: { value: new THREE.Vector4(G.sharp, G.floor, G.reach[0], G.reach[1]) },
      uSeen: { value: new THREE.Vector4(G.faces.from, G.faces.gain, G.dark, G.alpha) },
      uScale: { value: new THREE.Vector4(G.scale.one, G.scale.least, G.scale.most, 0) },
      uAt: { value: new THREE.Vector2(G.at[0], G.at[1]) },
      uColour: { value: new THREE.Vector3(G.colour[0], G.colour[1], G.colour[2]) },
      uRay: { value: new THREE.Vector2(G.ray.lean, G.ray.wide) },
    },
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(quad, material);
  mesh.name = 'ball glints';
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  mesh.visible = false;
  const group = new THREE.Group();
  group.name = 'ball glints';
  group.add(mesh);
  return {
    group,
    set(strength, time, lit) {
      uGlints.set(Math.max(0, strength), time, Math.min(1, Math.max(0, lit)), 0);
      mesh.visible = strength > 0 && balls.length > 0;
    },
    dispose() {
      quad.dispose();
      material.dispose();
    },
  };
}
