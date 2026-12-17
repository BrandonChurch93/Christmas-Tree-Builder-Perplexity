// The real bulb of the larger kinds (the look word `realbulb`, a trial that is off: decision (785), point 4).
// Without the word a C9, a globe, a bubble, an icicle and a candle bulb are the stand-in's flat ball. With it the
// stand-in's own mesh takes a round glass body on a socket and a light of its own: the colour held in the glass, a
// bright core that falls off toward the glass, white only in the core. The stand-in still places the bulbs and
// still sets their light by the motion, so every motion and the pool on the needles are as they were.
import * as THREE from 'three';
import * as exact from '../../core/exact';
import { lookSettings } from '../../core/lookSettings';
import { STANDIN_BULB_WIDTH, type StandInBulbs } from './standin';
import type { Strand } from './strand';

/** The glass and its socket as one shape along +Y, the glass's middle at the origin. `aPart` is 1 on the socket. */
export function realBulbGeometry(bulb: string): THREE.BufferGeometry {
  const R = lookSettings.lights.realBulbTrial;
  const width = STANDIN_BULB_WIDTH[bulb] ?? STANDIN_BULB_WIDTH.micro!;
  const half = width / 2;
  const length = width * (R.length[bulb] ?? 2);
  const shape = R.shapes[bulb] ?? R.shapes.c9!;
  const foot = shape[0]![1] * half;
  const socketLong = R.socket.size[0] * width;
  const socketHalf = Math.max(foot * 1.12, R.socket.size[1] * half);
  const line: THREE.Vector2[] = [
    new THREE.Vector2(0, -socketLong),
    new THREE.Vector2(socketHalf, -socketLong),
    new THREE.Vector2(socketHalf, 0),
    new THREE.Vector2(foot, 0),
  ];
  const ofSocket = line.length;
  for (const [along, wide] of shape) line.push(new THREE.Vector2(Math.max(0, wide * half), along * length + 1e-5));
  const geometry = new THREE.LatheGeometry(line, R.sides);
  const count = geometry.getAttribute('position').count;
  const part = new Float32Array(count);
  for (let i = 0; i < count; i += 1) part[i] = i % line.length < ofSocket ? 1 : 0;
  geometry.setAttribute('aPart', new THREE.BufferAttribute(part, 1));
  geometry.translate(0, -length / 2, 0);
  return geometry;
}

export const REAL_BULB_VERTEX = /* glsl */ `
attribute float aPart;
attribute vec3 aGlass;
attribute vec3 aDir;
uniform float uPx;
uniform float uWidth;
uniform vec2 uFar;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLit;
varying vec3 vGlass;
varying float vPart;
varying float vNear;
void main() {
  vec3 up = normalize(aDir);
  vec3 side = normalize(cross(abs(up.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), up));
  vec3 fore = cross(side, up);
  vec3 at = side * position.x + up * position.y + fore * position.z;
  vec3 n = side * normal.x + up * normal.y + fore * normal.z;
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(at, 1.0);
  vec4 middle = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vNormal = normalize(normalMatrix * n);
  vView = normalize(-mv.xyz);
  vLit = instanceColor;
  vGlass = aGlass;
  vPart = aPart;
  // How near the bulb is: 1 where its glass is uFar.x pixels wide or more, 0 at uFar.y and under.
  vNear = smoothstep(uFar.y, uFar.x, uPx * uWidth / max(0.01, -middle.z));
  gl_Position = projectionMatrix * mv;
}
`;

export const REAL_BULB_FRAGMENT = /* glsl */ `
uniform float uGlow;
uniform vec3 uShine; // the wall, the core, how tightly
uniform vec2 uWhite; // the white, how tightly
uniform vec3 uUnlit; // the body, the rim, the glint
uniform vec4 uSocket; // its colour and its share of the glass's light
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLit;
varying vec3 vGlass;
varying float vPart;
varying float vNear;
void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vView);
  float facing = clamp(dot(n, v), 0.0, 1.0);
  vec3 lit = vLit / uGlow;
  float level = max(lit.r, max(lit.g, lit.b)) / max(1e-4, max(vGlass.r, max(vGlass.g, vGlass.b)));
  if (vPart > 0.5) {
    vec3 socket = uSocket.rgb * (0.35 + 0.65 * facing) + lit * uSocket.a * (0.04 + 0.5 * pow(max(0.0, n.y * 0.0 + facing), 3.0)) * dot(uSocket.rgb, vec3(4.0));
    gl_FragColor = vec4(mix(vLit, socket, vNear), 1.0);
    return;
  }
  float core = pow(facing, uShine.z);
  float white = pow(facing, uWhite.y);
  float glint = pow(max(0.0, dot(n, normalize(v + normalize(vec3(0.35, 0.8, 0.45))))), 60.0);
  vec3 dark = vGlass * (uUnlit.x + uUnlit.y * pow(1.0 - facing, 2.0)) + vec3(uUnlit.z) * glint;
  vec3 glass = dark + lit * (uShine.x + uShine.y * core) + vec3(1.0, 0.95, 0.86) * level * uWhite.x * white;
  gl_FragColor = vec4(mix(vLit, glass, vNear), 1.0);
}
`;

/**
 * Dresses the stand-in's mesh as real bulbs: its shape and its drawing change, its places and its light do not.
 * `directions` is three numbers a bulb: the way its glass points from the wire.
 */
export function dressRealBulbs(plain: StandInBulbs, strand: Strand, bulb: string, colours: readonly THREE.Color[], directions: Float32Array, px: { value: number }): { triangles: number; dispose(): void } {
  const R = lookSettings.lights.realBulbTrial;
  const width = STANDIN_BULB_WIDTH[bulb] ?? STANDIN_BULB_WIDTH.micro!;
  const count = Math.max(1, strand.count);
  const geometry = realBulbGeometry(bulb);
  const set = colours.length ? colours : [new THREE.Color(0xffb469)];
  const glass = new Float32Array(count * 3);
  const dir = new Float32Array(count * 3);
  for (let i = 0; i < strand.count; i += 1) {
    const c = set[i % set.length]!;
    glass[i * 3] = c.r;
    glass[i * 3 + 1] = c.g;
    glass[i * 3 + 2] = c.b;
    const x = directions[i * 3] ?? 0;
    const y = directions[i * 3 + 1] ?? 0;
    const z = directions[i * 3 + 2] ?? 0;
    const whole = exact.hypot(x, y, z);
    dir[i * 3] = whole > 1e-6 ? x / whole : 0;
    dir[i * 3 + 1] = whole > 1e-6 ? y / whole : 1;
    dir[i * 3 + 2] = whole > 1e-6 ? z / whole : 0;
  }
  geometry.setAttribute('aGlass', new THREE.InstancedBufferAttribute(glass, 3));
  geometry.setAttribute('aDir', new THREE.InstancedBufferAttribute(dir, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uPx: px,
      uWidth: { value: width },
      uFar: { value: new THREE.Vector2(R.far[0], R.far[1]) },
      // The stand-in's own strength, by which it scales each bulb's colour (standin.ts).
      uGlow: { value: Math.min(9, Math.max(2.5, 9 * (0.012 / width))) },
      uShine: { value: new THREE.Vector3(R.wall, R.core, R.coreTight) },
      uWhite: { value: new THREE.Vector2(R.white, R.whiteTight) },
      uUnlit: { value: new THREE.Vector3(R.unlit[0], R.unlit[1], R.glint) },
      uSocket: { value: new THREE.Vector4(R.socket.colour[0], R.socket.colour[1], R.socket.colour[2], R.socket.lit) },
    },
    vertexShader: REAL_BULB_VERTEX,
    fragmentShader: REAL_BULB_FRAGMENT,
  });
  const before = { geometry: plain.mesh.geometry, material: plain.mesh.material };
  plain.mesh.geometry = geometry;
  plain.mesh.material = material;
  plain.mesh.name = 'bulbs (real shape, the stand-in\'s light)';
  void before;
  return {
    triangles: (geometry.index!.count / 3) * strand.count,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
