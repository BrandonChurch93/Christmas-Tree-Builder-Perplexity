// The limbs and the trunk of a real tree: the grown limbs as tapered tubes with bark, lit by the room's light.
// The tubes are the ones the stand-in draws (./standin.ts, limbGeometry); what is real here is the bark and the light.
import * as THREE from 'three';
import { lookSettings } from '../../core/lookSettings';
import type { NeedleLight } from './fraser';
import type { GrownTree } from './grow';

const VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vOwn;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vOwn = position;
  vNormal = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FRAG = /* glsl */ `
uniform vec3 uBark;
uniform vec3 uBarkDark;
uniform vec3 uSkyUp;
uniform vec3 uSkyDown;
uniform vec3 uLightAt[4];
uniform vec3 uLightColour[4];
uniform vec4 uShape; // reach at the lowest whorl, height of the lowest whorl, of the tip, of the highest whorl
uniform float uInner;
uniform float uLevel;
uniform float uRough;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vOwn;
float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
void main() {
  // Bark: plates and cracks that run along the limb, finer on thin limbs because the pattern is in metres.
  float plates = noise(vOwn * vec3(90.0, 28.0, 90.0));
  float fine = noise(vOwn * 420.0);
  float bark = clamp(0.65 * plates + 0.35 * fine, 0.0, 1.0);
  vec3 albedo = mix(uBarkDark, uBark, smoothstep(0.25, 0.75, bark));
  // The rough surface turns the normal a little, by the slope of the pattern.
  vec3 N = normalize(vNormal + uRough * vec3(noise(vOwn * 300.0 + 7.0) - 0.5, noise(vOwn * 300.0 + 19.0) - 0.5, noise(vOwn * 300.0 + 31.0) - 0.5));
  // Inside the crown a limb stands in the shade of the needles round it; the trunk below the skirt stands clear.
  float t = clamp((vOwn.y - uShape.y) / max(uShape.z - uShape.y, 0.01), 0.0, 1.0);
  float out01 = clamp(length(vOwn.xz) / max(uShape.x * (1.0 - t), 0.08), 0.0, 1.0);
  float shade = vOwn.y < uShape.y ? mix(1.0, uInner, smoothstep(uShape.y - 0.12, uShape.y, vOwn.y)) : mix(uInner, 1.0, out01 * out01);
  // The leader stands clear above the top whorl, and its young bark is paler.
  float leader = smoothstep(uShape.w, uShape.w + 0.08, vOwn.y) * (1.0 - smoothstep(0.0, 0.03, length(vOwn.xz)));
  shade = mix(shade, 1.0, leader);
  albedo = mix(albedo, uBark * 1.6, leader);
  vec3 light = mix(uSkyDown, uSkyUp, 0.5 + 0.5 * N.y) * albedo;
  for (int i = 0; i < 4; i += 1) {
    vec3 toLight = uLightAt[i] - vWorld;
    float far = max(dot(toLight, toLight), 0.09);
    vec3 L = toLight * inversesqrt(dot(toLight, toLight));
    light += uLightColour[i] / far * albedo * max(dot(N, L), 0.0);
  }
  gl_FragColor = vec4(light * shade * uLevel, 1.0);
}`;

export interface BarkLimbs {
  material: THREE.ShaderMaterial;
  setLevel(level: number): void;
  dispose(): void;
}

/** The bark that a tree's limb tubes are drawn with, in the light they stand in. */
export function barkFor(tree: GrownTree, light: NeedleLight): BarkLimbs {
  const B = lookSettings.fraser.bark;
  const v3 = (c: readonly [number, number, number]) => new THREE.Vector3(c[0], c[1], c[2]);
  const material = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uBark: { value: v3(B.colour) },
      uBarkDark: { value: v3(B.dark) },
      uSkyUp: { value: v3(light.skyUp) },
      uSkyDown: { value: v3(light.skyDown) },
      uLightAt: { value: light.lights.map((l) => new THREE.Vector3(l.at[0], l.at[1], l.at[2])) },
      uLightColour: { value: light.lights.map((l) => v3(l.colour)) },
      uShape: { value: new THREE.Vector4(tree.reach, tree.lowest, tree.height, tree.highest) },
      uInner: { value: B.innerShade },
      uLevel: { value: 1 },
      uRough: { value: B.rough },
    },
  });
  return {
    material,
    setLevel(level) {
      material.uniforms.uLevel!.value = level;
    },
    dispose() {
      material.dispose();
    },
  };
}
