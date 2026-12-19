// Where a click would put the ball, asked before the click.
//
// The page marks the place for a mouse that rests on the tree (decision (1482)). The answer is found by the very
// calls the click makes, so the mark and the ball cannot disagree: the scene's pick names a hang point for the page
// point, and this names the place the hang or the move then takes for that hang point. It changes nothing: no
// design, no tree, nothing kept from one asking to the next.

import type { Catalogue, Design } from '../app/design';
import { type Kind, moveOrnament, nearestFit, placeOrnament } from './placing';
import type { OutAsk } from './seenTap';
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
 *
 * `out` (row 173) is handed on to the hang (placeOrnament), so a mark asked for the keys answers as their hang does.
 */
export function landingOf(design: Design, at: number | null, kind: Kind | null, from: number, cat: Catalogue, seed: number, out?: OutAsk): number | null {
  if (at === null || !Number.isInteger(at) || at < 0) return null;
  // On an ornament the click selects it, and nothing is hung or moved (src/ui/mount.ts, onPoint).
  if (design.ornaments.some((o) => o.at === at)) return null;
  if (from < 0 && kind === null) return null;
  // The tree and what stands round it as the hang and the move read them (src/ui/actions.ts).
  const tree = treeOf(design.species, design.heightFt, seed);
  const around = aroundFor(design, seed);
  const placed = from >= 0 ? moveOrnament(design, tree, around, cat, from, at) : placeOrnament(design, tree, around, cat, at, kind!, true, out);
  return placed.at >= 0 ? placed.at : null;
}

/**
 * Whether the tree has a place for this piece at all, in sight or out of it. It follows no tap and takes none.
 *
 * The page asks it after a click hung or moved nothing, to say the true line (decision (1509), point 7). False: the
 * tree has no room left for a piece of this size, or carries all it may. True: room is left, yet none in sight
 * within reach of that tap, so the visitor may tap elsewhere or turn the tree.
 *
 * With `from` at -1 it is asked for a hang of `kind`; with `from` the hang point of the ornament a Move carries it
 * is asked for that move, `kind` is not read, and the ball's own place counts as room.
 */
export function roomLeft(design: Design, kind: Kind | null, from: number, cat: Catalogue, seed: number): boolean {
  const tree = treeOf(design.species, design.heightFt, seed);
  const around = aroundFor(design, seed);
  if (from >= 0) {
    const o = design.ornaments.find((x) => x.at === from);
    if (!o) return false;
    const { at: _was, ...carried } = o;
    return nearestFit(tree, around, cat, design.ornaments, from, carried, from) >= 0;
  }
  if (kind === null || design.ornaments.length >= cat.ornamentMax) return false;
  return nearestFit(tree, around, cat, design.ornaments, 0, kind) >= 0;
}
