// The shade of the gifts on the room's floor: one flat sheet a hair over the boards, a patch round each gift that
// stands past the cloth's rim (or on no cloth at all), drawn in one call. It darkens what lies under it by the
// same rule the cloth takes its shade from (trimSettings.contact), so the shade runs on unbroken from the cloth
// to the floor. Under the cloth the sheet is hidden by the cloth itself.
import * as THREE from 'three';
import * as exact from '../../core/exact';
import type { Gift } from './standin';
import { trimSettings } from './trimSettings';

/** The sheet's corners: where each lies, its place in its gift's own frame, and its gift's measures. */
export interface FloorShadeShape {
  positions: Float32Array;
  /** Across and deep in the gift's frame from its middle, then half its width and half its depth. */
  box: Float32Array;
  /** The gift's height, then how far past its sides the patch runs. */
  reach: Float32Array;
  index: Uint32Array;
  /** The gifts that have a patch, by their number in the list. */
  shaded: number[];
  triangles: number;
}

/** How far past a gift's sides its patch on the floor runs. */
export function floorShadeReach(gift: Gift): number {
  const C = trimSettings.contact;
  return trimSettings.floor.wide * C.farReach * gift.height;
}

/**
 * The sheet for a set of gifts. `rim` is how far from the trunk the cloth lies, or null when the gifts stand on
 * the floor itself: a gift whose patch lies wholly inside the rim has none.
 */
export function floorShadeShape(gifts: readonly Gift[], rim: number | null): FloorShadeShape {
  const lift = trimSettings.floor.lift;
  const shaded: number[] = [];
  gifts.forEach((g, i) => {
    const out = floorShadeReach(g);
    const far = exact.hypot(g.x, g.z) + exact.hypot(g.width / 2 + out, g.depth / 2 + out);
    if (rim === null || far > rim) shaded.push(i);
  });
  const positions = new Float32Array(shaded.length * 12);
  const box = new Float32Array(shaded.length * 16);
  const reach = new Float32Array(shaded.length * 8);
  const index = new Uint32Array(shaded.length * 6);
  shaded.forEach((i, k) => {
    const g = gifts[i]!;
    const out = floorShadeReach(g);
    const cos = exact.cos(g.turn);
    const sin = exact.sin(g.turn);
    const w = g.width / 2 + out;
    const d = g.depth / 2 + out;
    // Seen from above the corners run so that the patch faces up.
    const corners: [number, number][] = [
      [-w, -d],
      [-w, d],
      [w, d],
      [w, -d],
    ];
    corners.forEach(([across, deep], c) => {
      const at = k * 4 + c;
      positions[at * 3] = g.x + across * cos + deep * sin;
      positions[at * 3 + 1] = lift;
      positions[at * 3 + 2] = g.z - across * sin + deep * cos;
      box.set([across, deep, g.width / 2, g.depth / 2], at * 4);
      reach.set([g.height, out], at * 2);
    });
    index.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3], k * 6);
  });
  return { positions, box, reach, index, shaded, triangles: shaded.length * 2 };
}

/** How much of the floor's light is left at a place of a gift's patch: the rule the sheet draws, in plain numbers. */
export function floorShadeAt(across: number, deep: number, gift: Gift): number {
  const C = trimSettings.contact;
  const qx = Math.abs(across) - gift.width / 2;
  const qz = Math.abs(deep) - gift.depth / 2;
  const away = Math.max(exact.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0), 0);
  const shade = (1 - C.close * exact.exp(-away / C.closeReach)) * (1 - C.far * exact.exp(-away / (C.farReach * gift.height)));
  const out = floorShadeReach(gift);
  const t = Math.min(1, Math.max(0, (away - 0.5 * out) / (0.5 * out)));
  const gone = t * t * (3 - 2 * t);
  return 1 + (shade - 1) * (1 - gone) * trimSettings.floor.share;
}

const VERTEX = /* glsl */ `
in vec4 box;
in vec2 reach;
out vec4 vBox;
out vec2 vReach;
void main() {
  vBox = box;
  vReach = reach;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
in vec4 vBox;
in vec2 vReach;
uniform vec4 uContact; // how deep and how far the close shade, how deep and how far (in heights) the soft one
uniform float uShare;
out vec4 colour;
void main() {
  vec2 q = abs(vBox.xy) - vBox.zw;
  float away = max(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0), 0.0);
  float shade = (1.0 - uContact.x * exp(-away / uContact.y)) * (1.0 - uContact.z * exp(-away / (uContact.w * vReach.x)));
  // Gone before the patch's own edge, so no edge of the sheet is ever seen.
  float gone = smoothstep(0.5 * vReach.y, vReach.y, away);
  colour = vec4(vec3(1.0 + (shade - 1.0) * (1.0 - gone) * uShare), 1.0);
}`;

/** The sheet as the scene draws it: what is already in the picture under it is darkened by what it draws. */
export function floorShadeMaterial(): THREE.ShaderMaterial {
  const C = trimSettings.contact;
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uContact: { value: new THREE.Vector4(C.close, C.closeReach, C.far, C.farReach) },
      uShare: { value: trimSettings.floor.share },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.DstColorFactor,
    blendDst: THREE.ZeroFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
}

/** The sheet's geometry from its shape. */
export function floorShadeGeometry(shape: FloorShadeShape): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(shape.positions, 3));
  geometry.setAttribute('box', new THREE.BufferAttribute(shape.box, 4));
  geometry.setAttribute('reach', new THREE.BufferAttribute(shape.reach, 2));
  geometry.setIndex(new THREE.BufferAttribute(shape.index, 1));
  geometry.computeBoundingSphere();
  return geometry;
}
