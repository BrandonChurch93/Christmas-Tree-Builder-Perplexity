// The shape of the crystal beads (G1's second cell, S1-G): a big cut bead and a small one by turns on a thread, one
// bead on every piece the stand-in lays (layNamedGarland in ./standin.ts), in the laid order and the laid count
// (for a Swag, on every piece of the one string its beads stand on: restedBeads of ./beadRest.ts).
// Nothing here moves a piece: the scene's fingerprint and its rule of what stands near a hang place read the laid
// pieces, and the beads stand on them.
// A link is what one instance draws: a bead, the bead after it, and the thread through both. A piece left over at
// the end of a length is a link of one bead. Every facet of a bead is a flat triangle, so the glass can flash facet
// by facet.
import * as exact from '../../core/exact';
import { hash01 } from '../../core/random';
import { GARLAND_FLOATS, type GarlandRun } from './standin';
import { trimSettings } from './trimSettings';

/** One length of garland among the laid pieces: a spiral, one ring of a swag, one strand of a cascade. */
export interface BeadRun {
  /** Its first piece and how many pieces it has. */
  from: number;
  count: number;
  /** True for a ring: its last piece lies beside its first. */
  closed: boolean;
}

const placeOf = (run: GarlandRun, i: number): [number, number, number] => {
  const o = i * GARLAND_FLOATS;
  return [run.pieces[o]!, run.pieces[o + 1]!, run.pieces[o + 2]!];
};
const apart = (a: readonly number[], b: readonly number[]): number => exact.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

/**
 * The lengths of garland among the laid pieces. `step` is how far apart the stand-in lays two pieces. A new length
 * begins where a piece lies more than `apart` steps from the one before; a length is a ring where its last piece
 * lies within that of its first.
 */
export function beadRuns(run: GarlandRun, step: number): BeadRun[] {
  const far = trimSettings.beads.apart * step;
  const out: BeadRun[] = [];
  let from = 0;
  for (let i = 1; i <= run.count; i += 1) {
    if (i < run.count && apart(placeOf(run, i), placeOf(run, i - 1)) <= far) continue;
    const count = i - from;
    out.push({ from, count, closed: count > 2 && apart(placeOf(run, from), placeOf(run, i - 1)) <= far });
    from = i;
  }
  return out;
}

/**
 * Which bead each laid piece carries: 1 a big one, 0 a small one. Big and small by turns from the first piece of
 * each length. On a ring with an odd count the last piece is small too, so that no two big beads meet at the seam.
 */
export function beadKinds(runs: readonly BeadRun[], count: number): Uint8Array {
  const kinds = new Uint8Array(count);
  for (const r of runs) {
    for (let k = 0; k < r.count; k += 1) kinds[r.from + k] = k % 2 === 0 && !(r.closed && r.count % 2 === 1 && k === r.count - 1) ? 1 : 0;
  }
  return kinds;
}

/** The links of a garland, ready to be drawn as instances. */
export interface BeadLinks {
  count: number;
  /** Sixteen numbers a link: the frame of its first bead. Along the thread, then across, then out from the trunk, rolled about the thread by the seed. */
  matrices: Float32Array;
  /**
   * Four numbers a link: where the middle of its second bead lies in that frame, in metres (for a link of one bead,
   * half a step along the thread), and how far along the garland the link lies: 0 at the garland's foot end, 1 at
   * its top end.
   */
  link: Float32Array;
  /** Two numbers a link: its first bead across and its second bead across, in metres; 0 where it has no second bead. */
  bead: Float32Array;
  /** How many big beads and small beads there are: together, the laid count. */
  big: number;
  small: number;
  /** The lengths the links were made of. */
  runs: readonly BeadRun[];
}

/**
 * The links of a laid garland. `step` is the stand-in's step from piece to piece; `drape` is the garland's drape.
 * How far along a link lies: a spiral and a swag are laid from the foot up, so a piece's place in the laid order
 * says it; a cascade's strands each run from the top down side by side, so every strand counts from its own foot
 * and the strands come down, or go up, together. `rest` is where each bead's middle stands where it does not
 * stand on its laid piece (beadRest of ./beadRest.ts); the runs, the kinds, the count and the order are the laid ones.
 */
export function beadLinks(run: GarlandRun, step: number, drape: string, rest: Float32Array | null = null): BeadLinks {
  const B = trimSettings.beads;
  const runs = beadRuns(run, step);
  const kinds = beadKinds(runs, run.count);
  // Where a bead's middle stands: on its laid piece, or where it rests off it (three numbers a piece).
  const standsAt = (i: number): [number, number, number] => (rest ? [rest[i * 3]!, rest[i * 3 + 1]!, rest[i * 3 + 2]!] : placeOf(run, i));
  const links = runs.reduce((n, r) => n + Math.ceil(r.count / 2), 0);
  const matrices = new Float32Array(links * 16);
  const link = new Float32Array(links * 4);
  const bead = new Float32Array(links * 2);
  const across = (i: number): number => (kinds[i] === 1 ? B.big : B.small);
  let at = 0;
  let big = 0;
  for (let i = 0; i < run.count; i += 1) big += kinds[i]!;
  for (const r of runs) {
    // How far along the garland a piece of this length lies.
    const along = (k: number): number => (drape === 'Cascade' ? 1 - (k + 0.5) / r.count : (r.from + k + 0.5) / run.count);
    for (let k = 0; k < r.count; k += 2) {
      const i = r.from + k;
      const o = i * GARLAND_FLOATS;
      const p = standsAt(i);
      // The frame as the stand-in sets a piece: along the garland, and out from the trunk squared up to that.
      let x: [number, number, number] = [run.pieces[o + 3]!, run.pieces[o + 4]!, run.pieces[o + 5]!];
      const xl = exact.hypot(x[0], x[1], x[2]) || 1;
      x = [x[0] / xl, x[1] / xl, x[2] / xl];
      let z: [number, number, number] = exact.hypot(p[0], p[2]) < 1e-6 ? [0, 0, 1] : [p[0], 0, p[2]];
      let d = z[0] * x[0] + z[1] * x[1] + z[2] * x[2];
      z = [z[0] - d * x[0], z[1] - d * x[1], z[2] - d * x[2]];
      if (exact.hypot(z[0], z[1], z[2]) < 1e-6) {
        d = x[1];
        z = [-d * x[0], 1 - d * x[1], -d * x[2]];
      }
      const zl = exact.hypot(z[0], z[1], z[2]) || 1;
      z = [z[0] / zl, z[1] / zl, z[2] / zl];
      const y: [number, number, number] = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
      // Rolled about the thread by the seed, so no two beads show the same facets to the eye.
      const roll = hash01(B.seed, i) * 2 * Math.PI;
      const c = exact.cos(roll);
      const s = exact.sin(roll);
      const yr = [y[0] * c + z[0] * s, y[1] * c + z[1] * s, y[2] * c + z[2] * s];
      const zr = [z[0] * c - y[0] * s, z[1] * c - y[1] * s, z[2] * c - y[2] * s];
      matrices.set([x[0], x[1], x[2], 0, yr[0]!, yr[1]!, yr[2]!, 0, zr[0]!, zr[1]!, zr[2]!, 0, p[0], p[1], p[2], 1], at * 16);
      const pair = k + 1 < r.count;
      if (pair) {
        const q = standsAt(i + 1);
        const v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
        link.set([v[0]! * x[0] + v[1]! * x[1] + v[2]! * x[2], v[0]! * yr[0]! + v[1]! * yr[1]! + v[2]! * yr[2]!, v[0]! * zr[0]! + v[1]! * zr[1]! + v[2]! * zr[2]!, (along(k) + along(k + 1)) / 2], at * 4);
        bead.set([across(i), across(i + 1)], at * 2);
      } else {
        link.set([step / 2, 0, 0, along(k)], at * 4);
        bead.set([across(i), 0], at * 2);
      }
      at += 1;
    }
  }
  return { count: links, matrices, link, bead, big, small: run.count - big, runs };
}

/** The end a garland is drawn from as it draws itself: its top, as the garland's shot has it, or its foot. */
export type DrawnFrom = 'top' | 'foot';

/**
 * The part of a garland that is drawn at a share of its length, as two places along it (0 its foot end, 1 its top
 * end): a link is drawn while it lies between them. At share 1 and over the garland is whole, at 0 and under
 * nothing of it is drawn. From the top a spiral winds down from its highest turn, a swag is drawn ring by ring
 * from its highest ring down, and every strand of a cascade runs down from its own top, all of them together.
 */
export function drawnRange(share: number, from: DrawnFrom = 'top'): [number, number] {
  const s = Number.isFinite(share) ? Math.min(1, Math.max(0, share)) : 1;
  if (s >= 1) return [-1, 2];
  return from === 'foot' ? [-1, s] : [1 - s, 2];
}

/** How many links of a garland are drawn within a range of drawnRange. */
export function linksDrawn(links: BeadLinks, range: readonly [number, number]): number {
  let n = 0;
  for (let i = 0; i < links.count; i += 1) {
    const along = links.link[i * 4 + 3]!;
    if (along >= range[0] && along <= range[1]) n += 1;
  }
  return n;
}

/** One link's shape, ready to be drawn. */
export interface LinkShape {
  /**
   * A bead's corner lies on a ball one across about the bead's own middle, the thread running through it along x.
   * A thread's corner: x is how far along the link it lies, as a share of the way from the first bead's middle to
   * the second's (from -0.5 to 1.5), and y and z are its place across the thread in metres. On a link of one bead
   * the same length is drawn about the bead's own middle: x less a half, times the half step the link carries.
   */
  positions: Float32Array;
  /** A bead's facet is flat: its three corners carry the facet's own normal. The thread's point out from its line. */
  normals: Float32Array;
  /** Which part a corner belongs to: 0 the first bead, 1 the second bead, 2 the thread. */
  part: Float32Array;
  index: Uint32Array;
  triangles: number;
  /** The triangles of each part. */
  facets: { big: number; small: number; thread: number };
}

/** A cut ball: `round` facets about the thread, `rings` rings of corners between the two holes, every other ring set half a facet round. */
function cutBall(round: number, rings: number, part: number, positions: number[], normals: number[], parts: number[]): number {
  const corner = (j: number, i: number): [number, number, number] => {
    if (j <= 0) return [0.5, 0, 0];
    if (j > rings) return [-0.5, 0, 0];
    const down = (Math.PI * j) / (rings + 1);
    const turn = (2 * Math.PI * (i + (j % 2) * 0.5)) / round;
    const r = 0.5 * exact.sin(down);
    return [0.5 * exact.cos(down), r * exact.cos(turn), r * exact.sin(turn)];
  };
  let facets = 0;
  const facet = (a: readonly number[], b: readonly number[], c: readonly number[]): void => {
    const u = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
    const v = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
    let n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const l = exact.hypot(n[0]!, n[1]!, n[2]!) || 1;
    n = [n[0]! / l, n[1]! / l, n[2]! / l];
    // Wound so that the facet looks out of the ball.
    const out = n[0]! * (a[0]! + b[0]! + c[0]!) + n[1]! * (a[1]! + b[1]! + c[1]!) + n[2]! * (a[2]! + b[2]! + c[2]!) >= 0;
    const [p, q] = out ? [b, c] : [c, b];
    if (!out) n = [-n[0]!, -n[1]!, -n[2]!];
    positions.push(...a, ...p, ...q);
    for (let k = 0; k < 3; k += 1) {
      normals.push(n[0]!, n[1]!, n[2]!);
      parts.push(part);
    }
    facets += 1;
  };
  for (let i = 0; i < round; i += 1) {
    facet(corner(0, 0), corner(1, i), corner(1, i + 1));
    facet(corner(rings + 1, 0), corner(rings, i), corner(rings, i + 1));
  }
  for (let j = 1; j < rings; j += 1) {
    // A ring set half a facet round lies between two corners of the ring before it.
    const lead = j % 2;
    for (let i = 0; i < round; i += 1) {
      facet(corner(j, i), corner(j, i + 1), corner(j + 1, i + lead));
      facet(corner(j + 1, i + lead - 1), corner(j + 1, i + lead), corner(j, i));
    }
  }
  return facets;
}

/** The shape of one link at one of the three shapes: 0 the finest. */
export function linkShape(level: 0 | 1 | 2): LinkShape {
  const B = trimSettings.beads;
  const positions: number[] = [];
  const normals: number[] = [];
  const parts: number[] = [];
  const big = cutBall(B.cut.big[level]![0], B.cut.big[level]![1], 0, positions, normals, parts);
  const small = cutBall(B.cut.small[level]![0], B.cut.small[level]![1], 1, positions, normals, parts);
  const index: number[] = [];
  for (let i = 0; i < positions.length / 3; i += 1) index.push(i);
  // The thread: a straight length through both beads, half a step past each.
  const sides = B.thread.sides[level];
  const first = positions.length / 3;
  for (const along of [-0.5, 1.5]) {
    for (let i = 0; i < sides; i += 1) {
      const turn = (2 * Math.PI * i) / sides;
      positions.push(along, B.thread.half * exact.cos(turn), B.thread.half * exact.sin(turn));
      normals.push(0, exact.cos(turn), exact.sin(turn));
      parts.push(2);
    }
  }
  for (let i = 0; i < sides; i += 1) {
    const a = first + i;
    const b = first + ((i + 1) % sides);
    index.push(a, a + sides, b, b, a + sides, b + sides);
  }
  return {
    positions: Float32Array.from(positions),
    normals: Float32Array.from(normals),
    part: Float32Array.from(parts),
    index: Uint32Array.from(index),
    triangles: index.length / 3,
    facets: { big, small, thread: sides * 2 },
  };
}
