// Fieldstone laid dry on a flat face, by rule: the outline of every stone. The face is shared out among scattered
// middles, each stone taking what lies nearest its own (wider than tall), so the stones are of many sizes and shapes
// and fit each other tight; each is then drawn in by half a joint and its corners are taken off.
// With a coursed rule the face is laid as rubble in rough courses instead: courses of unequal height, blocks of unequal
// width, a few standing two courses high, no upright joint over the one below it; then every point where joints meet is
// moved its own way, so the stones are irregular shapes of four to six sides that still fit each other tight.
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
  /** When given, the edges are not ruled straight: how far a point of an edge may wander from its line, and over
   * what length the wander turns, metres. Two stones across a joint wander alike, so the joint keeps its width;
   * the wander dies out toward the face's own rim, which stays where it is. */
  readonly bend?: readonly [number, number];
  /** Coursed rubble in place of the scattered stones, when given. */
  readonly coursed?: CourseRule;
}

export interface CourseRule {
  /** The height of a course, metres: from and to. */
  readonly height: readonly [number, number];
  /** The width of a block, metres: from and to. */
  readonly width: readonly [number, number];
  /** The width of the joint, metres: from and to. */
  readonly joint: readonly [number, number];
  /** How far a point where joints meet is moved from its place on the courses, metres, each way. */
  readonly move: number;
  /** How many pieces a rounded corner is drawn with. */
  readonly arc: number;
  /** The long stones over an opening: about how long each is, and how far the course reaches past the opening's sides, metres. */
  readonly lintel: readonly [number, number];
  /** The share of the blocks that stand two courses high. */
  readonly tall: number;
}

/** What a face of a chimney adds to the coursed rule, so that several faces read as one field of stones. */
export interface FaceRule {
  /** An opening standing on the face's foot: from and to along the face, and its head. The courses stop at its
   * sides with one squared stone each where the pier is narrow, and a course of long stones lies over it. */
  readonly hole?: { readonly from: number; readonly to: number; readonly head: number };
  /** Heights at which a line between two courses must lie. */
  readonly breaks?: readonly number[];
  /** The number of the first stretch between such lines, and the seed of the courses: two faces that share both
   * draw the same courses in the stretches they share, so the lines run round the corner. */
  readonly firstStretch?: number;
  readonly courseSeed?: number;
  /** The ends at which the stones turn a corner: no joint at that end, and the stone keeps its height to the rim. */
  readonly corner?: { readonly left?: boolean; readonly right?: boolean };
}

export interface Stone {
  /** The outline, counter clockwise, in the face's own measure. */
  readonly outline: P2[];
  readonly middle: P2;
  readonly area: number;
  /** The number of the stone's middle on its grid: its own for the random choices made about it. */
  readonly id: number;
  /** How many sides the stone has, where the rule counts them. */
  readonly sides?: number;
  /** The course the stone lies in, numbered alike on the faces that share courses. */
  readonly course?: number;
  /** The outline's points that lie on a rim where the stone turns a corner. */
  readonly onRim?: boolean[];
  /** True for a long stone of the course that lies over the face's opening. */
  readonly head?: boolean;
}

/** What is left of a polygon on the side of a line where a * x + b * y is at most c. */
export function clip(poly: P2[], a: number, b: number, c: number): P2[] {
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

/** A smooth number between 0 and 1 for a place, the same for the same place and seed. */
function drift(x: number, y: number, seed: number, k: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let fx = x - ix;
  let fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const v = (i: number, j: number): number => hash01(seed, (ix + i) * 4099 + (iy + j), k);
  return (v(0, 0) * (1 - fx) + v(1, 0) * fx) * (1 - fy) + (v(0, 1) * (1 - fx) + v(1, 1) * fx) * fy;
}

/** A stone with its edges bent: each edge cut into short pieces and every point moved by the place's own drift. */
function bent(stone: Stone, w: number, h: number, seed: number, bend: readonly [number, number]): Stone {
  const [far, over] = bend;
  const piece = over / 2.5;
  const out: P2[] = [];
  const N = stone.outline.length;
  for (let i = 0; i < N; i++) {
    const p = stone.outline[i]!;
    const q = stone.outline[(i + 1) % N]!;
    const l = Math.sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]));
    const n = Math.max(1, Math.ceil(l / piece));
    for (let j = 0; j < n; j++) {
      const x = p[0] + ((q[0] - p[0]) * j) / n;
      const y = p[1] + ((q[1] - p[1]) * j) / n;
      // Nothing moves on the face's rim, and less near it.
      const t = Math.min(1, Math.max(0, Math.min(x, w - x, y, h - y) / (over / 2)));
      const keep = t * t * (3 - 2 * t);
      out.push([x + keep * far * (2 * drift(x / over, y / over, seed, 71) - 1), y + keep * far * (2 * drift(x / over, y / over, seed, 72) - 1)]);
    }
  }
  let mx = 0, my = 0;
  for (const p of out) { mx += p[0]; my += p[1]; }
  return { ...stone, outline: out, middle: [mx / out.length, my / out.length], area: polygonArea(out) };
}

/** A block of a course before it is fitted: its box, its own number and its course. */
interface Block { x0: number; x1: number; y0: number; y1: number; id: number; course: number; head?: boolean }

/** The blocks of coursed rubble on a face w wide and h high: courses of unequal height, blocks of unequal width. */
function courseBlocks(w: number, h: number, seed: number, c: CourseRule, face: FaceRule): Block[] {
  const courseSeed = face.courseSeed ?? seed;
  const hole = face.hole;
  // The courses, stretch by stretch between the lines that must lie: heights drawn one by one until the stretch is
  // full, then stretched to fit it.
  const marks = [0, ...(face.breaks ?? []).filter((y) => y > 1e-6 && y < h - 1e-6), h];
  const courses: { y0: number; y1: number; stretch: number; number: number }[] = [];
  for (let m = 0; m + 1 < marks.length; m++) {
    const stretch = m + (face.firstStretch ?? 0);
    const from = marks[m]!;
    const length = marks[m + 1]! - from;
    const heights: number[] = [];
    let sum = 0;
    for (let j = 0; sum < length - 0.5 * c.height[0] || heights.length === 0; j++) {
      // The course that lies over an opening is a high one.
      const over = hole !== undefined && Math.abs(from - hole.head) < 1e-6 && j === 0;
      const t = over ? c.height[1] : c.height[0] + (c.height[1] - c.height[0]) * hash01(courseSeed, stretch * 100 + j, 51);
      heights.push(t);
      sum += t;
    }
    let y = from;
    heights.forEach((t, j) => {
      courses.push({ y0: y, y1: y + (t * length) / sum, stretch, number: stretch * 100 + j });
      y += (t * length) / sum;
    });
  }
  const [w0, w1] = c.width;
  const blocks: Block[] = [];
  /** The blocks kept for the course above: where a two course block of this one stands. */
  let kept: [number, number][] = [];
  /** The upright joints of the course below. */
  let below: number[] = [];
  for (let j = 0; j < courses.length; j++) {
    const course = courses[j]!;
    const beside = hole !== undefined && course.y0 < hole.head - 1e-6;
    const lintel = hole !== undefined && Math.abs(course.y0 - hole.head) < 1e-6;
    const taken: [number, number][] = [...kept];
    const push = (x0: number, x1: number, tall: boolean, n: number, head = false): void => {
      blocks.push({ x0, x1, y0: course.y0, y1: tall ? courses[j + 1]!.y1 : course.y1, id: course.number * 1000 + n, course: course.number, ...(head ? { head } : {}) });
    };
    let n = 0;
    if (beside && hole) taken.push([hole.from, hole.to]);
    if (lintel && hole) {
      // Long stones over the opening, reaching a little past its sides.
      const from = Math.max(0, hole.from - c.lintel[1]);
      const to = Math.min(w, hole.to + c.lintel[1]);
      const count = Math.max(2, Math.round((to - from) / c.lintel[0]));
      let at = from;
      for (let k = 1; k <= count; k++) {
        const end = k === count ? to : from + ((to - from) * (k + 0.3 * (hash01(seed, course.number * 1000 + k, 54) - 0.5))) / count;
        push(at, end, false, n++, true);
        at = end;
      }
      taken.push([from, to]);
    }
    taken.sort((p, q) => p[0] - q[0]);
    const free: [number, number][] = [];
    let x = 0;
    for (const k of taken) { if (k[0] - x > 1e-6) free.push([x, k[0]]); x = Math.max(x, k[1]); }
    if (w - x > 1e-6) free.push([x, w]);
    const keptNext: [number, number][] = [];
    const cuts: number[] = [];
    const canStand = j + 1 < courses.length && courses[j + 1]!.stretch === course.stretch && !lintel;
    for (const [a, b] of free) {
      // A narrow pier beside the opening is one squared stone to the course.
      if (beside && b - a < 1.6 * w0 + 0.2) { push(a, b, false, n++); continue; }
      let at = a;
      let lastTall = false;
      while (b - at > 1e-6) {
        const id = n++;
        const u = hash01(seed, course.number * 1000 + id, 52);
        // Many small blocks and a few long ones.
        let to = at + w0 + (w1 - w0) * (0.5 * u + 0.5 * u * u);
        // No upright joint over the one below it.
        if (below.some((q) => Math.abs(q - to) < 0.04)) to += 0.055;
        if (b - to < 0.9 * w0) to = b;
        if (to - at > 1.25 * w1) to = at + (b - at) / 2;
        const tall: boolean = canStand && !lastTall && to - at < 0.5 * (w0 + w1) && hash01(seed, course.number * 1000 + id, 53) < c.tall;
        lastTall = tall;
        if (tall) keptNext.push([at, to]);
        if (to < w - 1e-6) cuts.push(to);
        if (at > 1e-6) cuts.push(at);
        push(at, to, tall, id);
        at = to;
      }
    }
    below = cuts;
    kept = keptNext;
  }
  return blocks;
}

/**
 * Coursed rubble fitted tight. The blocks of the courses share their meeting points; every meeting point is moved its
 * own way, so no two edges stay parallel and a block that another butts against gains a fifth or a sixth side. Each
 * stone is then drawn in by half its joint and its corners are rounded.
 */
function layCoursed(w: number, h: number, seed: number, rule: StoneRule, c: CourseRule, face: FaceRule): Stone[] {
  const blocks = courseBlocks(w, h, seed, c, face);
  const hole = face.hole;
  const rim = (x: number): boolean => (face.corner?.left === true && x < 1e-5) || (face.corner?.right === true && x > w - 1e-5);
  const eps = 1e-5;
  const corners: P2[] = [];
  for (const b of blocks) corners.push([b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]);
  // A meeting point moves by the place it stands at, so every block that shares it sees it move alike. On the face's
  // rim it slides along the rim only.
  const moved = (p: P2): P2 => {
    const key = Math.round(p[0] * 1000) * 7919 + Math.round(p[1] * 1000);
    // A point on the opening's side slides up and down it, one on its head along it; a point on the face's side
    // keeps its height, so the lines between courses meet the next face's at the corner.
    const onSide = hole !== undefined && p[1] < hole.head + eps && (Math.abs(p[0] - hole.from) < eps || Math.abs(p[0] - hole.to) < eps);
    const onHead = hole !== undefined && Math.abs(p[1] - hole.head) < eps && p[0] > hole.from - eps && p[0] < hole.to + eps;
    const side = p[0] < eps || p[0] > w - eps;
    const dx = side || onSide ? 0 : c.move * (2 * hash01(seed, key, 71) - 1);
    const dy = p[1] < eps || p[1] > h - eps || side || onHead ? 0 : c.move * (2 * hash01(seed, key, 72) - 1);
    return [p[0] + dx, p[1] + dy];
  };
  const stones: Stone[] = [];
  for (const b of blocks) {
    // The block's own corners and every other block's corner that lies on its edges, counter clockwise.
    const ring: P2[] = [];
    const walk = (from: P2, to: P2): void => {
      const along: P2[] = [from];
      for (const q of corners) {
        const t = Math.abs(to[0] - from[0]) > eps ? (q[0] - from[0]) / (to[0] - from[0]) : (q[1] - from[1]) / (to[1] - from[1]);
        const off = Math.abs(to[0] - from[0]) > eps ? Math.abs(q[1] - from[1]) : Math.abs(q[0] - from[0]);
        if (off < eps && t > 1e-4 && t < 1 - 1e-4 && !along.some((a) => Math.abs(a[0] - q[0]) < eps && Math.abs(a[1] - q[1]) < eps)) along.push(q);
      }
      along.sort((p, q) => (p[0] - q[0]) * (to[0] - from[0]) + (p[1] - q[1]) * (to[1] - from[1]));
      ring.push(...along);
    };
    walk([b.x0, b.y0], [b.x1, b.y0]);
    walk([b.x1, b.y0], [b.x1, b.y1]);
    walk([b.x1, b.y1], [b.x0, b.y1]);
    walk([b.x0, b.y1], [b.x0, b.y0]);
    const poly = ring.map(moved);
    const N = poly.length;
    // Drawn in by half a joint: every corner goes in along the mean of its two edges' inward normals.
    const half = (c.joint[0] + (c.joint[1] - c.joint[0]) * hash01(seed, b.id, 60)) / 2;
    const normalOf = (p: P2, q: P2): P2 => {
      const dx = q[0] - p[0];
      const dy = q[1] - p[1];
      const l = Math.sqrt(dx * dx + dy * dy) || 1;
      return [-dy / l, dx / l];
    };
    const inset: P2[] = [];
    for (let i = 0; i < N; i++) {
      const n1 = normalOf(poly[(i + N - 1) % N]!, poly[i]!);
      const n2 = normalOf(poly[i]!, poly[(i + 1) % N]!);
      const k = half / Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
      // Where the stone turns a corner it keeps the rim: no joint there.
      inset.push([rim(poly[i]![0]) ? poly[i]![0] : poly[i]![0] + (n1[0] + n2[0]) * k, poly[i]![1] + (n1[1] + n2[1]) * k]);
    }
    if (polygonArea(inset) < 0.0006) continue;
    // The corners rounded: an arc from a little way back on one edge to a little way along the next.
    const round: P2[] = [];
    const onRim: boolean[] = [];
    let sides = 0;
    for (let i = 0; i < N; i++) {
      const p = inset[i]!;
      if (rim(p[0])) { round.push(p); onRim.push(true); sides += 1; continue; }
      const a = inset[(i + N - 1) % N]!;
      const q = inset[(i + 1) % N]!;
      const la = Math.sqrt((a[0] - p[0]) * (a[0] - p[0]) + (a[1] - p[1]) * (a[1] - p[1]));
      const lb = Math.sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]));
      if (la < 0.004 || lb < 0.004) { round.push(p); onRim.push(false); continue; }
      const turn = ((p[0] - a[0]) * (q[0] - p[0]) + (p[1] - a[1]) * (q[1] - p[1])) / (la * lb);
      // A point where the edge hardly turns is no corner.
      if (turn > 0.985) { round.push(p); onRim.push(false); continue; }
      sides += 1;
      const t = Math.min(rule.corner * (0.6 + 0.8 * hash01(seed, b.id, 10 + i)), 0.45 * la, 0.45 * lb);
      const from: P2 = [p[0] + ((a[0] - p[0]) / la) * t, p[1] + ((a[1] - p[1]) / la) * t];
      const to: P2 = [p[0] + ((q[0] - p[0]) / lb) * t, p[1] + ((q[1] - p[1]) / lb) * t];
      for (let k = 0; k <= c.arc; k++) {
        const u = k / c.arc;
        const e = 1 - u;
        round.push([e * e * from[0] + 2 * e * u * p[0] + u * u * to[0], e * e * from[1] + 2 * e * u * p[1] + u * u * to[1]]);
        onRim.push(false);
      }
    }
    let mx = 0, my = 0;
    for (const p of round) { mx += p[0]; my += p[1]; }
    stones.push({ outline: round, middle: [mx / round.length, my / round.length], area: polygonArea(round), id: b.id, sides, course: b.course, onRim: onRim.some((r) => r) ? onRim : undefined, ...(b.head ? { head: true } : {}) });
  }
  return stones;
}

/** The stones of a face w wide and h high. */
export function layFieldstone(w: number, h: number, seed: number, rule: StoneRule, face: FaceRule = {}): Stone[] {
  if (rule.coursed) return layCoursed(w, h, seed, rule, rule.coursed, face);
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
    const stone = finish(poly, seed, s.id, rule.corner);
    stones.push(rule.bend ? bent(stone, w, h, seed, rule.bend) : stone);
  }
  return stones;
}
