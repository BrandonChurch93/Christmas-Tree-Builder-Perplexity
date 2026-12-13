// The gold star's shape (P1's first cell, S1e): five points, each face ridged from the middle to its tip, front
// and back alike, the two halves meeting in a seam round the outline; under it a cone sleeve that slips over the
// fir's leader. Everything is measured from the leader's tip, up and down its line, and every length is a share
// of the star's height (trimSettings.star), so the three sizes are one star.
//
// The faces are flat triangles. How a ridge, a valley and the rolled edge turn softly from one face to the next
// is drawn by the metal's rule from three numbers each corner carries (how far it lies from each of its face's
// three edges, and which way the face turns there), so the star is as soft near as far and costs few triangles.
import * as exact from '../../core/exact';
import { trimSettings } from './trimSettings';

/** The star's measures at one size, in metres; heights are over the leader's tip. */
export interface StarMeasure {
  /** From the lowest tips to the top tip. */
  tall: number;
  /** A tip's and a valley's distance from the middle. */
  radius: number;
  inner: number;
  /** Half the star's depth at its middle, and half the seam's thickness. */
  halfDeep: number;
  halfSeam: number;
  /** The sleeve's foot and top, and its radius at each; its foot lies under the leader's tip. */
  sleeveFoot: number;
  sleeveTop: number;
  sleeveFootRadius: number;
  sleeveTopRadius: number;
  /** The star's middle and its top tip. */
  centre: number;
  top: number;
  /** Across the two side tips, and front to back. */
  width: number;
  depth: number;
}

const FIFTH = (2 * Math.PI) / 5;

/** The measures of the star at a size the visitor can choose; any other word is Medium. */
export function starOf(size: string): StarMeasure {
  const S = trimSettings.star;
  const tall = S.tall[size] ?? S.tall.Medium!;
  // A star of five points stands on two tips: from their line to the top tip is one radius and the height of a fifth.
  const radius = tall / (1 + exact.cos(FIFTH / 2));
  const inner = radius * S.inner;
  const sleeveFoot = -S.sleeve.seat * tall;
  const sleeveTop = sleeveFoot + S.sleeve.tall * tall;
  const centre = sleeveTop - S.sleeve.into * tall + inner;
  return {
    tall,
    radius,
    inner,
    halfDeep: (S.deep * tall) / 2,
    halfSeam: (S.seam * tall) / 2,
    sleeveFoot,
    sleeveTop,
    sleeveFootRadius: S.sleeve.foot * tall,
    sleeveTopRadius: S.sleeve.top * tall,
    centre,
    top: centre + radius,
    width: 2 * radius * exact.sin(FIFTH),
    depth: S.deep * tall,
  };
}

/** The star's corners. `ridge`, `valley` and `rim` hold the way the face turns at that edge, then how far the corner lies from it. */
export interface StarShape {
  positions: Float32Array;
  normals: Float32Array;
  ridge: Float32Array;
  valley: Float32Array;
  rim: Float32Array;
  /** The way the brushing runs on the face. */
  brush: Float32Array;
  /** 0 on the star, 1 on the sleeve. */
  piece: Float32Array;
  index: Uint32Array;
  triangles: number;
}

type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => {
  const l = exact.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** How far a place lies from the line through two others. */
const fromLine = (p: V, a: V, b: V): number => {
  const c = cross(sub(p, a), sub(b, a));
  return exact.hypot(c[0], c[1], c[2]) / (exact.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1);
};

/** No soft edge reaches a corner this far from it: the sleeve and the seam have none. */
const FAR = 1;

/** The star at a size, at one of three shapes (0 the nearest): only the sleeve's sides differ. */
export function starShape(size: string, level: 0 | 1 | 2): StarShape {
  const M = starOf(size);
  const S = trimSettings.star;
  const positions: number[] = [];
  const normals: number[] = [];
  const ridge: number[] = [];
  const valley: number[] = [];
  const rim: number[] = [];
  const brush: number[] = [];
  const piece: number[] = [];
  const index: number[] = [];
  const corner = (p: V, n: V, r: [V, number], v: [V, number], m: [V, number], b: V, which: number): number => {
    positions.push(p[0], p[1], p[2]);
    normals.push(n[0], n[1], n[2]);
    ridge.push(r[0][0], r[0][1], r[0][2], r[1]);
    valley.push(v[0][0], v[0][1], v[0][2], v[1]);
    rim.push(m[0][0], m[0][1], m[0][2], m[1]);
    brush.push(b[0], b[1], b[2]);
    piece.push(which);
    return positions.length / 3 - 1;
  };

  // The outline: ten places round the middle, a tip and a valley in turn, the first tip straight up. Seen from the
  // front they run the way a clock's hands do.
  const outline = (k: number, z: number): V => {
    const a = (k * FIFTH) / 2;
    const r = k % 2 === 0 ? M.radius : M.inner;
    return [exact.sin(a) * r, M.centre + exact.cos(a) * r, z];
  };
  for (const side of [1, -1] as const) {
    const apex: V = [0, M.centre, side * M.halfDeep];
    const flat = (k: number): V => {
      const n = unit(cross(sub(outline(k + 1, side * M.halfSeam), apex), sub(outline(k, side * M.halfSeam), apex)));
      return side === 1 ? n : [-n[0], -n[1], -n[2]];
    };
    for (let k = 0; k < 10; k += 1) {
      const tipFirst = k % 2 === 0;
      const a = outline(k, side * M.halfSeam);
      const b = outline(k + 1, side * M.halfSeam);
      const tip = tipFirst ? a : b;
      const low = tipFirst ? b : a;
      const n = flat(k);
      // The face on the other side of this face's ridge, and the one on the other side of its valley.
      const overRidge = flat(tipFirst ? k + 9 : k + 1);
      const overValley = flat(tipFirst ? k + 1 : k + 9);
      const ridgeWay = unit(add(n, overRidge));
      const valleyWay = unit(add(n, overValley));
      // At the outline the face rolls over into the seam: there it looks straight out from the edge, in the star's plane.
      const along = sub(b, a);
      const out = unit([-along[1], along[0], 0]);
      const brushed = unit(sub(tip, apex));
      const made = [apex, a, b].map((p) => corner(p, n, [ridgeWay, fromLine(p, apex, tip)], [valleyWay, fromLine(p, apex, low)], [out, fromLine(p, a, b)], brushed, 0));
      // From the front the outline runs with the clock, so a face that looks at the front names its corners against it.
      if (side === 1) index.push(made[0]!, made[2]!, made[1]!);
      else index.push(made[0]!, made[1]!, made[2]!);
    }
  }
  // The seam: a narrow band round the outline, between the two halves.
  for (let k = 0; k < 10; k += 1) {
    const a = outline(k, M.halfSeam);
    const b = outline(k + 1, M.halfSeam);
    const along = unit(sub(b, a));
    const out: V = unit([-along[1], along[0], 0]);
    const far: [V, number] = [out, FAR];
    const four = [a, b, [b[0], b[1], -M.halfSeam] as V, [a[0], a[1], -M.halfSeam] as V].map((p) => corner(p, out, far, far, far, along, 0));
    index.push(four[0]!, four[1]!, four[2]!, four[0]!, four[2]!, four[3]!);
  }

  // The sleeve: a cone on the leader's line, narrow at the top, with a rolled lip at its foot.
  const sides = S.sides[level];
  const lip = S.sleeve.lip * M.tall;
  const rings: [number, number][] = [
    [M.sleeveFoot, M.sleeveFootRadius * S.sleeve.lipWide],
    [M.sleeveFoot + lip, M.sleeveFootRadius],
    [M.sleeveTop, M.sleeveTopRadius],
  ];
  for (let s = 0; s < 2; s += 1) {
    const [y0, r0] = rings[s]!;
    const [y1, r1] = rings[s + 1]!;
    const slope = unit([y1 - y0, r0 - r1, 0]);
    const first = positions.length / 3;
    for (let j = 0; j <= sides; j += 1) {
      const a = (j / sides) * 2 * Math.PI;
      const sin = exact.sin(a);
      const cos = exact.cos(a);
      const n: V = [sin * slope[0], slope[1], cos * slope[0]];
      const round: V = [cos, 0, -sin];
      const far: [V, number] = [n, FAR];
      corner([sin * r0, y0, cos * r0], n, far, far, far, round, 1);
      corner([sin * r1, y1, cos * r1], n, far, far, far, round, 1);
    }
    for (let j = 0; j < sides; j += 1) {
      const o = first + j * 2;
      index.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
    }
  }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    ridge: new Float32Array(ridge),
    valley: new Float32Array(valley),
    rim: new Float32Array(rim),
    brush: new Float32Array(brush),
    piece: new Float32Array(piece),
    index: new Uint32Array(index),
    triangles: index.length / 3,
  };
}
