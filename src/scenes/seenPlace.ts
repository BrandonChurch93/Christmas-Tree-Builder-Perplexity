// The seen place (the lead's decisions (1432) and (1437) of Dec 18, 2026: THE HIDDEN BALL). A visitor's ball went
// where the needles hid it: the pick asked the near side and the window alone, and the hang took the nearest place
// in space where the ball fits. The tree knows what stands before each of its places (GrownTree.hangBefore: for each
// of the three sizes the shoots before a ball there, and whether wood does), so the visitor's pick and the visitor's
// hang and move ask it:
// - A place is BURIED for a size when wood stands before a ball of that size there, or more shoots than
//   `shootsMost`. Any other place is OPEN.
// - The pick (./pointing.ts): where its answer would be a free place that is buried, the nearest free place in reach
//   that is open. With none in reach it takes the buried one as it did: a tap is never refused. A hung ornament is
//   picked as before.
// - The hang and the move (./placing.ts, placeOrnament with its word `seen`, and moveOrnament): the nearest place in
//   space where the ball fits and that is open, within `withinM` of the picked place (the picked place itself where
//   it is one); else the nearest where it fits, as before.
// - The edit (placeOrnament without the word): the picked place where the ball fits there, buried or not, so an
//   edited ball stays where it hangs; else as the hang.
// The film's own hangs, the deal and the fill ask none of this (nearestFit, dealTree and fillTree are as they were).
// Only the Fraser fir keeps hangBefore, at both heights, and only under the real look: the Noble fir, the spruce and
// the aluminum tree have no buried place and keep the old rule whole.
//
// The two numbers live in config/showcase.json (catalogue.seenPlace), so a later walk moves them without a change
// of code. A catalogue without them keeps the old rule whole.
import { hangBeforeAt, type GrownTree } from '../world/tree/grow';

/** The two numbers of the rule. */
export interface SeenRule {
  /** The most shoots that may stand before a ball at an open place. */
  readonly shootsMost: number;
  /** How far from the picked place an open place may be and still be taken before the nearest of all, in metres. */
  readonly withinM: number;
}

/** The rule as the catalogue holds it, or null where it holds none (or holds one that is no pair of numbers). */
export function seenRule(cat: unknown): SeenRule | null {
  const held = (cat as { seenPlace?: { shootsMost?: unknown; withinM?: unknown } } | null | undefined)?.seenPlace;
  if (!held || typeof held.shootsMost !== 'number' || typeof held.withinM !== 'number') return null;
  if (!(held.shootsMost >= 0) || !(held.withinM >= 0)) return null;
  return { shootsMost: held.shootsMost, withinM: held.withinM };
}

/** True where a ball of the size (0 the smallest) is buried at the place. Never true without a rule, or on a tree that keeps no hangBefore. */
export function buriedAt(tree: Pick<GrownTree, 'hangBefore' | 'hangCount'>, at: number, size: number, rule: SeenRule | null): boolean {
  if (!rule) return false;
  const before = hangBeforeAt(tree, at, size);
  return before !== null && (before.wood || before.shoots > rule.shootsMost);
}
