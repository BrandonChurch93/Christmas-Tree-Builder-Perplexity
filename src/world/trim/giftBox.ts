// The shape of one gift's box (B1, S1e): a box with soft edges, as paper folded round a carton has, standing where
// the packing rule put it (packGifts in ./standin.ts) and inside the measures that rule declares for it: its width,
// its depth and its height. Its foot stands `foot` over the floor (the cloth's thickness when it stands on the
// skirt), so its top is at the gift's own height. It has no underside: nothing sees it.
// Angles are the stand-in's: a gift turns about the up axis by its `turn`.
import * as exact from '../../core/exact';
import type { Gift } from './standin';
import { trimSettings } from './trimSettings';

/** The five sides of a box that are drawn, in the order their corners are written. */
export const BOX_SIDES = ['top', 'front', 'back', 'right', 'left'] as const;

/** One box, ready to be drawn. */
export interface BoxShape {
  positions: Float32Array;
  normals: Float32Array;
  /**
   * Three numbers a corner: the place on its side's sheet of paper in metres, measured from the side's middle (across,
   * then up; on the top across, then toward the back), and which side it is (the place in BOX_SIDES).
   */
  sheet: Float32Array;
  index: Uint32Array;
  triangles: number;
}

/** The lines a side is cut along, from one edge to the other: the flat middle, and `steps` strips round each edge. */
function cuts(half: number, soft: number, steps: number): number[] {
  const list: number[] = [-half];
  // A strip's line stands where the edge's round has turned by an even share of its eighth of a circle.
  for (let i = 1; i < steps; i += 1) list.push(-half + soft * (1 - exact.tan(((steps - i) / steps) * (Math.PI / 4))));
  list.push(-half + soft);
  const back = list.map((x) => -x).reverse();
  return [...list, ...back];
}

/**
 * The box of a gift at one of the three shapes (0 the nearest). `foot` is how high its foot stands over the floor.
 * Every corner lies inside the gift's declared box.
 */
export function boxShape(gift: Gift, level: 0 | 1 | 2, foot = 0): BoxShape {
  const G = trimSettings.gifts;
  const steps = G.shapes[level].edge;
  const hx = gift.width / 2;
  const hz = gift.depth / 2;
  const hy = (gift.height - foot) / 2;
  const soft = Math.min(G.edge, hx / 3, hy / 3, hz / 3);
  const cos = exact.cos(gift.turn);
  const sin = exact.sin(gift.turn);
  // Each side: the axis it faces along with its sign, and the two axes of its sheet with theirs.
  const sides: readonly [number, number, number, number, number, number][] = [
    [1, 1, 0, 1, 2, -1],
    [2, 1, 0, 1, 1, 1],
    [2, -1, 0, -1, 1, 1],
    [0, 1, 2, -1, 1, 1],
    [0, -1, 2, 1, 1, 1],
  ];
  const half = [hx, hy, hz];
  const lines = [0, 1, 2].map((axis) => cuts(half[axis]!, soft, steps));
  const n = lines[0]!.length;
  const corners = sides.length * n * n;
  const positions = new Float32Array(corners * 3);
  const normals = new Float32Array(corners * 3);
  const sheet = new Float32Array(corners * 3);
  const index = new Uint32Array(sides.length * (n - 1) * (n - 1) * 6);
  const p = [0, 0, 0];
  const q = [0, 0, 0];
  let k = 0;
  sides.forEach(([face, faceSign, a, aSign, b, bSign], s) => {
    for (let j = 0; j < n; j += 1) {
      for (let i = 0; i < n; i += 1) {
        const o = (s * n * n + j * n + i) * 3;
        p[face] = faceSign * half[face]!;
        p[a] = aSign * lines[a]![i]!;
        p[b] = bSign * lines[b]![j]!;
        // The nearest place of the box drawn in by the soft edge, and from it straight out by that edge.
        let len = 0;
        for (let axis = 0; axis < 3; axis += 1) {
          // The foot is not rounded: the sides stand straight down on the cloth.
          q[axis] = Math.min(half[axis]! - soft, axis === 1 ? p[axis]! : Math.max(soft - half[axis]!, p[axis]!));
          len += (p[axis]! - q[axis]!) * (p[axis]! - q[axis]!);
        }
        len = Math.sqrt(len) || 1;
        const nx = (p[0]! - q[0]!) / len;
        const ny = (p[1]! - q[1]!) / len;
        const nz = (p[2]! - q[2]!) / len;
        const x = q[0]! + nx * soft;
        const y = q[1]! + ny * soft;
        const z = q[2]! + nz * soft;
        positions[o] = gift.x + x * cos + z * sin;
        positions[o + 1] = foot + hy + y;
        positions[o + 2] = gift.z - x * sin + z * cos;
        normals[o] = nx * cos + nz * sin;
        normals[o + 1] = ny;
        normals[o + 2] = -nx * sin + nz * cos;
        sheet[o] = aSign * lines[a]![i]!;
        sheet[o + 1] = bSign * lines[b]![j]!;
        sheet[o + 2] = s;
      }
    }
    for (let j = 0; j < n - 1; j += 1) {
      for (let i = 0; i < n - 1; i += 1) {
        const o = s * n * n + j * n + i;
        index[k] = o;
        index[k + 1] = o + 1;
        index[k + 2] = o + n;
        index[k + 3] = o + 1;
        index[k + 4] = o + n + 1;
        index[k + 5] = o + n;
        k += 6;
      }
    }
  });
  return { positions, normals, sheet, index, triangles: index.length / 3 };
}
