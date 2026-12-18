// Where a click would put the ball, asked before the click.
//
// The page marks the place for a mouse that rests on the tree (decision (1482)). The answer is found by the very
// calls the click makes, so the mark and the ball cannot disagree: the scene's pick names a hang point for the page
// point, and this names the place the hang or the move then takes for that hang point. It changes nothing: no
// design, no tree, nothing kept from one asking to the next.

import type { Catalogue, Design } from '../app/design';
import { type Kind, moveOrnament, placeOrnament } from './placing';
import { aroundFor, treeOf } from './trees';

/**
 * The hang point a click would take, or null where the click would hang and move nothing.
 *
 * `at` is what the scene's pick answers for the page point (null beside the tree). With `from` at -1 the click is a
 * hang of `kind` (the chosen ornament, or the copy that is armed); with `from` the hang point of the ornament a Move
 * carries, the click is that move and `kind` is not read.
 *
 * Null: beside the tree; on a hung ornament (the click selects it); a hang with no kind; a tree that carries all it
 * may; no place where the piece fits; a move of an ornament that does not hang.
 */
export function landingOf(design: Design, at: number | null, kind: Kind | null, from: number, cat: Catalogue, seed: number): number | null {
  if (at === null || !Number.isInteger(at) || at < 0) return null;
  // On an ornament the click selects it, and nothing is hung or moved (src/ui/mount.ts, onPoint).
  if (design.ornaments.some((o) => o.at === at)) return null;
  if (from < 0 && kind === null) return null;
  // The tree and what stands round it as the hang and the move read them (src/ui/actions.ts).
  const tree = treeOf(design.species, design.heightFt, seed);
  const around = aroundFor(design, seed);
  const placed = from >= 0 ? moveOrnament(design, tree, around, cat, from, at) : placeOrnament(design, tree, around, cat, at, kind!, true);
  return placed.at >= 0 ? placed.at : null;
}
