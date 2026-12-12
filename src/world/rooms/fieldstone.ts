// Fieldstone laid dry on a flat face, by rule: the outline of every stone. The face is shared out among scattered
// middles, each stone taking what lies nearest its own (wider than tall), so the stones are of many sizes and shapes
// and fit each other tight; each is then drawn in by half a joint and its corners are taken off.
// With a coursed rule the face is laid as coursed rubble instead: squarer blocks in rough courses of unequal height,
// the blocks of unequal width, a few standing two courses high, no upright joint over the one below it.
// Pure numbers: the room builds the relief from these outlines, and tools/room-stones.mjs measures them.
import { hash01 } from '../../core/random';

export type P2 = [number, number];

export interface StoneRule {
  /** The size of the grid the middles are scattered on, metres: along and up. */
  readonly cell: readonly [number, number];
  /** The share of the middles left out, so that their neighbours grow. */
  readonly thin: number;
  /** How much wider than tall a stone tends to be. */
  readonly stretch: number;
  /** The width of the joint between two stones, metres. */
  readonly joint: number;
  /** How much of a corner is taken off, metres. */
  readonly corner: number;
  /** Coursed rubble in place of the scattered stones, when given. */
  readonly coursed?: CourseRule;
}

export interface CourseRule {
  /** The height of a course, metres: from and to. */
  readonly height: readonly [number, number];
  /** The width of a block, metres: from and to. */
  readonly width: readonly [number, number];
  /** The joint at its narrowest, metres: from and to. */
  readonly joint: readonly [number, number];
  /** How far a block's edge wanders in from its line, metres: the joint widens by up to twice this. */
  readonly rough: number;
  /** The share of the blocks that stand two courses high. */
  readonly tall: number;
}

export interface Stone {
  /** The outline, counter clockwise, in the face's own measure. */
  readonly outline: P2[];
  readonly middle: P2;
  readonly area: number;
  /** The number of the stone's middle on its grid: its own for the random choices made about it. */
  readonly id: number;
}

/** What is left of a polygon on the side of a line where a * x + b * y is at most c. */
function clip(poly: P2[], a: number, b: number, c: number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    const fp = a * p[0] + b * p[1] - c;
    const fq = a * q[0] + b * q[1] - c;
    if (fp <= 0) out.push(p);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) {
      const t = fp / (fp - fq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}

export function polygonArea(poly: P2[]): number {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    s += p[0] * q[1] - q[0] * p[1];
  }
  return s / 2;
}

/** The corners of an outline taken off, each by its own measure, and the stone made of it. */
function finish(poly: P2[], seed: number, id: number, corner: number): Stone {
  const round: P2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const a = poly[(i + poly.length - 1) % poly.length]!;
    const b = poly[(i + 1) % poly.length]!;
    const la = Math.sqrt((a[0] - p[0]) * (a[0] - p[0]) + (a[1] - p[1]) * (a[1] - p[1]));
    const lb = Math.sqrt((b[0] - p[0]) * (b[0] - p[0]) + (b[1] - p[1]) * (b[1] - p[1]));
    if (la < 0.004 || lb < 0.004) { round.push(p); continue; }
    const ta = Math.min(corner * (0.6 + 0.8 * hash01(seed, id, 10 + i)), 0.3 * la);
    const tb = Math.min(corner * (0.6 + 0.8 * hash01(seed, id, 30 + i)), 0.3 * lb);
    round.push([p[0] + ((a[0] - p[0]) / la) * ta, p[1] + ((a[1] - p[1]) / la) * ta]);
    round.push([p[0] + ((b[0] - p[0]) / lb) * tb, p[1] + ((b[1] - p[1]) / lb) * tb]);
  }
  let mx = 0, my = 0;
  for (const p of round) { mx += p[0]; my += p[1]; }
  return { outline: round, middle: [mx / round.length, my / round.length], area: polygonArea(round), id };
}

/** Coursed rubble on a face w wide and h high. */
function layCoursed(w: number, h: number, seed: number, rule: StoneRule, c: CourseRule): Stone[] {
  // The courses: heights drawn one by one until the face is full, then stretched to fit it.
  const heights: number[] = [];
  let sum = 0;
  for (let j = 0; sum < h - 0.5 * c.height[0] || heights.length === 0; j++) {
    const t = c.height[0] + (c.height[1] - c.height[0]) * hash01(seed, j, 51);
    heights.push(t);
    sum += t;
  }
  const lines: number[] = [0];
  for (const t of heights) lines.push(lines[lines.length - 1]! + (t * h) / sum);
  const [w0, w1] = c.width;
  const stones: Stone[] = [];
  /** The blocks kept for the course above: where a two course block of this one stands. */
  let kept: [number, number][] = [];
  /** The upright joints of the course below. */
  let below: number[] = [];
  for (let j = 0; j < heights.length; j++) {
    const y0 = lines[j]!;
    const y1 = lines[j + 1]!;
    const free: [number, number][] = [];
    let x = 0;
    for (const k of kept) { if (k[0] - x > 1e-6) free.push([x, k[0]]); x = k[1]; }
    if (w - x > 1e-6) free.push([x, w]);
    const keptNext: [number, number][] = [];
    const cuts: number[] = [];
    let n = 0;
    for (const [a, b] of free) {
      let at = a;
      let lastTall = false;
      while (b - at > 1e-6) {
        const id = j * 1000 + n++;
        const u = hash01(seed, id, 52);
        // Many small blocks and a few long ones.
        let wide = w0 + (w1 - w0) * (0.5 * u + 0.5 * u * u);
        let to = at + wide;
        // No upright joint over the one below it.
        if (below.some((q) => Math.abs(q - to) < 0.04)) to += 0.055;
        if (b - to < 0.9 * w0) to = b;
        if (to - at > 1.25 * w1) to = at + (b - at) / 2;
        wide = to - at;
        const tall: boolean = !lastTall && j + 1 < heights.length && wide < 0.5 * (w0 + w1) && hash01(seed, id, 53) < c.tall;
        lastTall = tall;
        if (tall) keptNext.push([at, to]);
        if (to < w - 1e-6) cuts.push(to);
        if (at > 1e-6) cuts.push(at);
        const top = tall ? lines[j + 2]! : y1;
        // Drawn in by half a joint on every side, each side by its own, and the edge left to wander inward.
        const r = (i: number): number => hash01(seed, id, 60 + i);
        const half = (i: number): number => (c.joint[0] + (c.joint[1] - c.joint[0]) * r(i)) / 2;
        const l = at + half(0), rt = to - half(1), bt = y0 + half(2), tp = top - half(3);
        if (rt - l < 0.02 || tp - bt < 0.02) { at = to; continue; }
        const g = (i: number): number => c.rough * r(i);
        const poly: P2[] = [];
        const edge = (p: P2, q: P2, inx: number, iny: number, i: number): void => {
          poly.push(p);
          const len = Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]);
          const parts = len > 0.3 ? 3 : len > 0.15 ? 2 : 1;
          for (let k = 1; k < parts; k++) {
            const f = (k + 0.4 * (r(i + k) - 0.5)) / parts;
            const d = c.rough * r(i + 4 + k);
            poly.push([p[0] + (q[0] - p[0]) * f + inx * d, p[1] + (q[1] - p[1]) * f + iny * d]);
          }
        };
        const A: P2 = [l + g(4), bt + g(5)], B: P2 = [rt - g(6), bt + g(7)], C: P2 = [rt - g(8), tp - g(9)], D: P2 = [l + g(10), tp - g(11)];
        edge(A, B, 0, 1, 12);
        edge(B, C, -1, 0, 20);
        edge(C, D, 0, -1, 28);
        edge(D, A, 1, 0, 36);
        stones.push(finish(poly, seed, id, rule.corner));
        at = to;
      }
    }
    below = cuts;
    kept = keptNext;
  }
  return stones;
}

/** The stones of a face w wide and h high. */
export function layFieldstone(w: number, h: number, seed: number, rule: StoneRule): Stone[] {
  if (rule.coursed) return layCoursed(w, h, seed, rule, rule.coursed);
  const nx = Math.max(1, Math.round(w / rule.cell[0]));
  const ny = Math.max(1, Math.round(h / rule.cell[1]));
  const cw = w / nx;
  const ch = h / ny;
  const k = rule.stretch;
  const sites: { at: P2; id: number }[] = [];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const id = j * 1000 + i;
      if (nx * ny > 3 && hash01(seed, id, 1) < rule.thin) continue;
      const shift = j % 2 === 0 ? 0.25 : -0.25;
      const x = Math.min(w, Math.max(0, (i + 0.5 + shift + 0.8 * (hash01(seed, id, 2) - 0.5)) * cw));
      const y = (j + 0.5 + 0.8 * (hash01(seed, id, 3) - 0.5)) * ch;
      sites.push({ at: [x, y * k], id });
    }
  }
  const stones: Stone[] = [];
  for (const s of sites) {
    let poly: P2[] = [[0, 0], [w, 0], [w, h * k], [0, h * k]];
    for (const t of sites) {
      if (t === s || poly.length < 3) continue;
      const a = t.at[0] - s.at[0];
      const b = t.at[1] - s.at[1];
      poly = clip(poly, a, b, (t.at[0] * t.at[0] + t.at[1] * t.at[1] - s.at[0] * s.at[0] - s.at[1] * s.at[1]) / 2);
    }
    poly = poly.map((p) => [p[0], p[1] / k] as P2);
    // Drawn in by half a joint on every side.
    const edges = poly.map((p, i) => [p, poly[(i + 1) % poly.length]!] as const);
    for (const [p, q] of edges) {
      const dx = q[0] - p[0];
      const dy = q[1] - p[1];
      const l = Math.sqrt(dx * dx + dy * dy);
      if (l < 1e-9 || poly.length < 3) continue;
      // Inside is to the left of the edge: keep where the distance to the left of it is at least half a joint.
      poly = clip(poly, dy / l, -dx / l, (dy / l) * p[0] - (dx / l) * p[1] - rule.joint / 2);
    }
    if (poly.length < 3 || polygonArea(poly) < 0.0006) continue;
    stones.push(finish(poly, seed, s.id, rule.corner));
  }
  return stones;
}
