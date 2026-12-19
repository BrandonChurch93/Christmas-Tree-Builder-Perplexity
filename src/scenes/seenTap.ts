// The tap of a pick, kept for the landing that follows it (the lead's decision (1490) of Dec 18, 2026: THE LANDING
// READS THE LENS; ./seenPlace.ts holds the rule). The hang takes, of the free places in reach of the pick, the one
// nearest the TAP in the window that the LENS of that moment sees (row 175: within the band of the tap, the ball
// whole in the free part; ./placing.ts tells the rule whole), and neither the hang nor the mark that shows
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
   * Row 170, and row 175 for the whole of it: true unless the whole disc of that ball, as it would be drawn hung on a
   * place, lies in the part of the window the interface leaves free (not under the panel, not under the sheet) and
   * in the window. Such a place is passed over. Left out: none is.
   */
  out?(place: number, would: { family: string; size: string; design?: string | null; finish?: string }): boolean;
  /** Where the lens stands, in the tree's own frame (the tree unturned), in metres. */
  readonly lens: readonly [number, number, number];
  /**
   * Row 175, the bound in the window (the lead's (1770), 4). The pointed place, in CSS pixels: the tap itself; for a
   * hang that follows no tap (the keys) the middle of the ball as it would be drawn on the marker's own place.
   */
  readonly x: number;
  readonly y: number;
  /**
   * Row 175: how far past its own drawn radius the middle of a hung ball may lie from the pointed place, in CSS
   * pixels (config screens.minTouchPx, handed by the scene). Infinity where the sight names none.
   */
  readonly band: number;
  /**
   * Row 175: that ball as it would be DRAWN hung on a place (a real ball hangs higher than its stand-in): its middle
   * and the radius it is drawn at, which is the scene's `placeDrawn`. Null where the window does not show it.
   */
  drawn(place: number, would: { family: string; size: string; design?: string | null; finish?: string }): { x: number; y: number; r: number } | null;
  /**
   * Row 175: how near the pointed place the drawn middle of that ball can lie at the least, and the radius it can be
   * drawn at at the most, with nothing measured (the drawn middle stands straight above the stand-in's, by LIFT_M
   * at most). Null where the window cannot show it. The rule asks it first, so only the few nearest are measured.
   */
  reach(place: number, would: { family: string; size: string; design?: string | null; finish?: string }): { by: number; r: number } | null;
  /** Row 175: how many of the 17 lens lines run clear from that ball where it would be drawn on a place (./seenLens.ts). */
  lines(place: number, would: { family: string; size: string; design?: string | null; finish?: string }): number;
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

/**
 * Row 175: the scene's own window for a hang that follows no tap (the keys). The page asks nothing new: a scene that
 * stands says here how it shows a tree, and the hang (./placing.ts) takes from it the tap of the marker's own ball.
 * The answer is null where the scene does not show that tree, or shows it with no box told (the film, photo mode).
 */
export type WindowAsk = (tree: GrownTree, at: number, would: Parameters<OutAsk>[1]) => KeptTap | null;

const windows: WindowAsk[] = [];

/** A scene that stands keeps its window here; the answer takes it away again (when the scene is let go). */
export function keepWindow(ask: WindowAsk): () => void {
  windows.push(ask);
  return () => {
    const k = windows.indexOf(ask);
    if (k >= 0) windows.splice(k, 1);
  };
}

/**
 * The tap of the keys: pointed at the middle of the ball as it would be drawn on place `at` (the marker's), in the
 * window of the scene that shows the tree; the latest scene first. Null where none does.
 */
export function keysTap(tree: GrownTree, at: number, would: Parameters<OutAsk>[1]): KeptTap | null {
  for (let k = windows.length - 1; k >= 0; k -= 1) {
    const tap = windows[k]!(tree, at, would);
    if (tap) return tap;
  }
  return null;
}
