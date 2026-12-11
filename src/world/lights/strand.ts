// The strand of lights (kit/02-SUBJECT.md, The lights): wire wound round the tree from the bottom up, a bulb
// every few inches, pushed a little way into the tree. Everything is in metres, y up, the trunk on the y axis.
//
// STAND-IN: the wire follows the outline of the tree, not its branches. Phase 3 rests it on the grown branches
// and lets it dip between them (kit/03-METHOD.md, The lights).
import * as exact from '../../core/exact';
import { stream } from '../../core/random';
import { reachAt, type GrownTree } from '../tree/grow';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['micro-strand', 'strand-wire', 'light-amount'] as const;

/** Floats per bulb: x y z, then its place along the wire from 0 (the plug end, at the bottom) to 1 (the top). */
export const BULB_FLOATS = 4;

export interface Strand {
  bulbs: Float32Array;
  count: number;
  /** Metres of wire between two bulbs. 0 for an empty strand. */
  spacing: number;
  /** Metres of wire from the bottom of the tree to the top. */
  length: number;
  /** Times the wire goes round the tree. */
  turns: number;
  /** True while the path is a stand-in. */
  standIn: boolean;
}

/** The wire lies this far inside the tips of the branches. */
export const STRAND_INSET = 0.05;
/** A bulb is never closer to the trunk than this. */
const NEAREST_TRUNK = 0.03;
/** How far a bulb may sit off the wire's line, so the strand does not read as ruled: out or in, and up or down. */
const WOBBLE_OUT = 0.012;
const WOBBLE_UP = 0.008;
/** Steps the outline is walked in. */
const STEPS = 4000;

/** How far the wire is from the trunk at a height. */
export function strandReach(tree: Pick<GrownTree, 'species' | 'height' | 'reach' | 'lowest'>, y: number): number {
  return Math.max(NEAREST_TRUNK, reachAt(tree, y) - STRAND_INSET);
}

/**
 * Winds a strand of `count` bulbs round a tree, from its lowest whorl to its highest.
 * The bulbs share the surface evenly: the wire between two bulbs is as long as the gap between two turns,
 * so more bulbs means more turns and closer bulbs. The same tree, count and seed always give the same strand.
 */
export function windStrand(tree: GrownTree, count: number, seed: number): Strand {
  const n = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  if (n === 0) return { bulbs: new Float32Array(0), count: 0, spacing: 0, length: 0, turns: 0, standIn: true };

  const bottom = tree.lowest;
  const top = tree.highest;
  const dy = (top - bottom) / STEPS;

  // The surface the strand covers, and from it the gap between bulbs.
  let area = 0;
  let before = strandReach(tree, bottom);
  for (let i = 1; i <= STEPS; i += 1) {
    const r = strandReach(tree, bottom + dy * i);
    area += Math.PI * (r + before) * exact.hypot(dy, r - before);
    before = r;
  }
  const spacing = Math.sqrt(area / n);

  // Walk up the outline. For every metre up the slope the wire goes round 1 / spacing times.
  const angle = new Float64Array(STEPS + 1);
  const wire = new Float64Array(STEPS + 1);
  before = strandReach(tree, bottom);
  for (let i = 1; i <= STEPS; i += 1) {
    const r = strandReach(tree, bottom + dy * i);
    const slope = exact.hypot(dy, r - before);
    const turn = (slope / spacing) * Math.PI * 2;
    angle[i] = angle[i - 1]! + turn;
    wire[i] = wire[i - 1]! + exact.hypot(slope, ((r + before) / 2) * turn);
    before = r;
  }
  const length = wire[STEPS]!;

  // Bulbs at even steps of wire.
  const rng = stream(seed, `strand:${tree.species}:${tree.heightFt}:${n}`);
  const start = rng.range(0, Math.PI * 2);
  const bulbs = new Float32Array(n * BULB_FLOATS);
  let step = 0;
  for (let b = 0; b < n; b += 1) {
    const along = (b + 0.5) / n;
    const at = along * length;
    while (step < STEPS - 1 && wire[step + 1]! < at) step += 1;
    const span = wire[step + 1]! - wire[step]!;
    const f = span > 0 ? (at - wire[step]!) / span : 0;
    const y = bottom + dy * (step + f);
    const a = start + angle[step]! + (angle[step + 1]! - angle[step]!) * f;
    const r = Math.max(NEAREST_TRUNK, strandReach(tree, y) + rng.range(-WOBBLE_OUT, WOBBLE_OUT));
    bulbs.set([exact.cos(a) * r, y + rng.range(-WOBBLE_UP, WOBBLE_UP), exact.sin(a) * r, along], b * BULB_FLOATS);
  }
  return { bulbs, count: n, spacing, length, turns: angle[STEPS]! / (Math.PI * 2), standIn: true };
}

/** Where bulb `i` of a strand is. */
export function bulbAt(strand: Strand, i: number): { x: number; y: number; z: number; along: number } {
  const o = i * BULB_FLOATS;
  return { x: strand.bulbs[o]!, y: strand.bulbs[o + 1]!, z: strand.bulbs[o + 2]!, along: strand.bulbs[o + 3]! };
}
