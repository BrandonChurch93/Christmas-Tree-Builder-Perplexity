// The shade of the trimmings on the room's floor: one flat sheet a hair over the boards, drawn in one call. It has
// a patch round each gift that stands past the cloth's rim (or on no cloth at all), which darkens what lies under
// it by the same rule the cloth takes its shade from (trimSettings.contact), so the shade runs on unbroken from
// the cloth to the floor; and a narrow band along the cloth's own edge. Under the cloth the sheet is hidden by
// the cloth itself.
import * as THREE from 'three';
import * as exact from '../../core/exact';
import { keeper, type Lent } from './kept';
import { rimAt, type SkirtRule } from './skirt';
import type { Gift } from './standin';
import { trimSettings } from './trimSettings';

/** The sheet's corners: where each lies, its place in its gift's own frame, and its gift's measures. */
export interface FloorShadeShape {
  positions: Float32Array;
  /** Across and deep in the gift's frame from its middle, then half its width and half its depth. */
  box: Float32Array;
  /** How deep and how far the close shade, how deep and how far the soft one. */
  depth: Float32Array;
  /** How far past its sides the patch runs before it is gone. */
  gone: Float32Array;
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
  const depth = new Float32Array(shaded.length * 16);
  const gone = new Float32Array(shaded.length * 4);
  const C = trimSettings.contact;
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
      depth.set([C.close, C.closeReach, C.far, C.farReach * g.height], at * 4);
      gone[at] = out;
    });
    index.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3], k * 6);
  });
  return { positions, box, depth, gone, index, shaded, triangles: shaded.length * 2 };
}

/**
 * The band along the cloth's edge: the shade of the hem on the floor, deepest at the edge and gone a little way
 * out. It follows the rim the cloth's rule gives (rimAt), so it stays under the edge wherever that lies.
 */
export function rimShadeShape(rule: SkirtRule): FloorShadeShape {
  const F = trimSettings.floor;
  const R = F.rim;
  const n = R.spokes;
  const positions = new Float32Array(n * 2 * 3);
  const box = new Float32Array(n * 2 * 4);
  const depth = new Float32Array(n * 2 * 4);
  const gone = new Float32Array(n * 2);
  const index = new Uint32Array(n * 6);
  for (let j = 0; j < n; j += 1) {
    const angle = (j / n) * 2 * Math.PI;
    const sin = exact.sin(angle);
    const cos = exact.cos(angle);
    const rim = rimAt(rule, angle);
    [-R.under, R.out].forEach((away, side) => {
      const at = j * 2 + side;
      positions[at * 3] = sin * (rim + away);
      positions[at * 3 + 1] = F.lift;
      positions[at * 3 + 2] = cos * (rim + away);
      // Read as a box one metre wide and endless: what the sheet's rule takes as "outside" is how far past the edge.
      box.set([away + 1, 0, 1, 1000], at * 4);
      depth.set([R.deep, R.reach, 0, 1], at * 4);
      gone[at] = R.out;
    });
    const a = j * 2;
    const b = ((j + 1) % n) * 2;
    // Seen from above the angle runs so that inner, outer, next outer faces up.
    index.set([a, a + 1, b + 1, a, b + 1, b], j * 6);
  }
  return { positions, box, depth, gone, index, shaded: [], triangles: n * 2 };
}

/** Two sheets as one, the first's corners first. */
export function joinFloorShade(a: FloorShadeShape, b: FloorShadeShape): FloorShadeShape {
  const cat = (x: Float32Array, y: Float32Array): Float32Array => {
    const out = new Float32Array(x.length + y.length);
    out.set(x);
    out.set(y, x.length);
    return out;
  };
  const corners = a.positions.length / 3;
  const index = new Uint32Array(a.index.length + b.index.length);
  index.set(a.index);
  for (let i = 0; i < b.index.length; i += 1) index[a.index.length + i] = b.index[i]! + corners;
  return {
    positions: cat(a.positions, b.positions),
    box: cat(a.box, b.box),
    depth: cat(a.depth, b.depth),
    gone: cat(a.gone, b.gone),
    index,
    shaded: [...a.shaded, ...b.shaded],
    triangles: a.triangles + b.triangles,
  };
}

/** How much of the floor's light is left this far outside the cloth's edge: the band's rule in plain numbers. */
export function rimShadeAt(away: number): number {
  const F = trimSettings.floor;
  const out = Math.max(away, 0);
  const t = Math.min(1, Math.max(0, (out - 0.5 * F.rim.out) / (0.5 * F.rim.out)));
  return 1 - F.rim.deep * exact.exp(-out / F.rim.reach) * (1 - t * t * (3 - 2 * t)) * F.share;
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
in vec4 depth;
in float gone;
out vec4 vBox;
out vec4 vDepth;
out float vGone;
void main() {
  vBox = box;
  vDepth = depth;
  vGone = gone;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
in vec4 vBox;
in vec4 vDepth; // how deep and how far the close shade, how deep and how far the soft one
in float vGone;
uniform float uShare;
out vec4 colour;
void main() {
  vec2 q = abs(vBox.xy) - vBox.zw;
  float away = max(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0), 0.0);
  float shade = (1.0 - vDepth.x * exp(-away / vDepth.y)) * (1.0 - vDepth.z * exp(-away / vDepth.w));
  // Gone before the patch's own edge, so no edge of the sheet is ever seen.
  float gone = smoothstep(0.5 * vGone, vGone, away);
  colour = vec4(vec3(1.0 + (shade - 1.0) * (1.0 - gone) * uShare), 1.0);
}`;

/** The sheet's material over a list of numbers: what is already in the picture under it is darkened by what it draws. */
function make(uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms,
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

const numbers = (): Record<string, THREE.IUniform> => ({ uShare: { value: trimSettings.floor.share } });

/** The sheet as the scene draws it, a material of its own: whoever makes it lets it go. */
export function floorShadeMaterial(): THREE.ShaderMaterial {
  return make(numbers());
}

// One material kept from sheet to sheet (./kept.ts): the program is the same for every sheet, and what differs
// from sheet to sheet lies in its corners. At a new tree the cloth or the gifts are let go and made anew; a sheet's
// material let go with them took its program along, and the new tree's first frame waited for the same words to be
// made again (row 132 of kit/REQUESTS.md).
const lend = keeper(make);

/** The sheet's material lent to one piece: the kept one, or one of its own where the kept one is still held. */
export function floorShadeLent(): Lent {
  return lend(numbers());
}

/** The sheet's geometry from its shape. */
export function floorShadeGeometry(shape: FloorShadeShape): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(shape.positions, 3));
  geometry.setAttribute('box', new THREE.BufferAttribute(shape.box, 4));
  geometry.setAttribute('depth', new THREE.BufferAttribute(shape.depth, 4));
  geometry.setAttribute('gone', new THREE.BufferAttribute(shape.gone, 1));
  geometry.setIndex(new THREE.BufferAttribute(shape.index, 1));
  geometry.computeBoundingSphere();
  return geometry;
}
