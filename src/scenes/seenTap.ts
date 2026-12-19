// The tap of a pick, kept for the landing that follows it (the lead's decision (1490) of Dec 18, 2026: THE LANDING
// READS THE LENS; ./seenPlace.ts holds the rule). The hang takes, of the free places in reach of the pick, the one
// nearest the TAP in the window that the LENS of that moment sees, and neither the hang nor the mark that shows
// where a click would hang (./landing.ts) is told the tap or the lens: the scene keeps them here when it picks
// (src/scenes/blockout.ts), and the landing takes them (./placing.ts, nearestSeenFit).
// - It belongs to one pick: the next pick puts its own in its place.
// - It is used once: the first landing that asks takes it away, whether or not it was that landing's.
// - It does not outlive the pick's own turn: the interface hangs in the same call that picked (a tap, a carried
//   ball) and asks the mark's place in the same call that picked, so the tap is let go as soon as that call has
//   run to its end. A hang that follows no tap (the keys, Duplicate, Fill tree, Surprise me, a design from a
//   link, the film's own hangs) finds none, however lately the pointer picked, and keeps the rule of the shoots.
import type { GrownTree } from '../world/tree/grow';

export interface KeptTap {
  /** The tree the pick was made on. */
  readonly tree: GrownTree;
  /** The place the pick answered. */
  readonly at: number;
  /**
   * How far a place stands from the tap in the window, in CSS pixels; null where the window does not show it (the far
   * side, outside). With a family and a size it is the way to the middle of that ball hung there, which is what the
   * visitor sees; with none, the way to the hang point.
   */
  by(place: number, family?: string, size?: string): number | null;
  /** How many CSS pixels a metre takes at a place, as the window shows it; null where `by` is null. */
  pxPerM(place: number): number | null;
  /**
   * A ball of that family and size hung on a place, as the window shows it: its middle in CSS pixels from the left
   * and from the top, and the radius it is drawn at. Null where `by` is null.
   */
  ball(place: number, family: string, size: string): { x: number; y: number; r: number } | null;
  /**
   * Row 170: true where the middle of that ball, as it would be drawn hung on a place, lies outside the part of the
   * window the interface leaves free (under the panel, under the sheet). Such a place is passed over. Left out: none is.
   */
  out?(place: number, would: { family: string; size: string; design?: string | null; finish?: string }): boolean;
  /** Where the lens stands, in the tree's own frame (the tree unturned), in metres. */
  readonly lens: readonly [number, number, number];
}

/**
 * Row 173: the tap's question of a place outside the part of the window left free, for a hang that follows no tap
 * (the keys): the scene's `outside` (src/scenes/scene.ts) answers it, and the rule passes such a place over.
 */
export type OutAsk = NonNullable<KeptTap['out']>;

let kept: KeptTap | null = null;

/** Keeps the tap of the pick just made, until a hang takes it or this turn ends. */
export function keepTap(tap: KeptTap): void {
  kept = tap;
  queueMicrotask(() => {
    if (kept === tap) kept = null;
  });
}

/** The kept tap if it is the pick's of this place on this tree, else null. Either way none is kept after. */
export function takeTap(tree: GrownTree, at: number): KeptTap | null {
  const tap = kept;
  kept = null;
  return tap && tap.tree === tree && tap.at === at ? tap : null;
}
