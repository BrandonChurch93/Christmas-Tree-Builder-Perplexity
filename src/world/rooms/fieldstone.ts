// Fieldstone laid dry on a flat face, by rule: the outline of every stone. The face is shared out among scattered
// middles, each stone taking what lies nearest its own (wider than tall), so the stones are of many sizes and shapes
// and fit each other tight; each is then drawn in by half a joint and its corners are taken off.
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

/** The stones of a face w wide and h high. */
export function layFieldstone(w: number, h: number, seed: number, rule: StoneRule): Stone[] {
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
    // The corners taken off.
    const round: P2[] = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i]!;
      const a = poly[(i + poly.length - 1) % poly.length]!;
      const b = poly[(i + 1) % poly.length]!;
      const la = Math.sqrt((a[0] - p[0]) * (a[0] - p[0]) + (a[1] - p[1]) * (a[1] - p[1]));
      const lb = Math.sqrt((b[0] - p[0]) * (b[0] - p[0]) + (b[1] - p[1]) * (b[1] - p[1]));
      if (la < 0.004 || lb < 0.004) { round.push(p); continue; }
      const ta = Math.min(rule.corner * (0.6 + 0.8 * hash01(seed, s.id, 10 + i)), 0.3 * la);
      const tb = Math.min(rule.corner * (0.6 + 0.8 * hash01(seed, s.id, 30 + i)), 0.3 * lb);
      round.push([p[0] + ((a[0] - p[0]) / la) * ta, p[1] + ((a[1] - p[1]) / la) * ta]);
      round.push([p[0] + ((b[0] - p[0]) / lb) * tb, p[1] + ((b[1] - p[1]) / lb) * tb]);
    }
    let mx = 0, my = 0;
    for (const p of round) { mx += p[0]; my += p[1]; }
    stones.push({ outline: round, middle: [mx / round.length, my / round.length], area: polygonArea(round), id: s.id });
  }
  return stones;
}
