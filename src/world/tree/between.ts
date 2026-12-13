// What of the tree stands between two points (kit/REQUESTS.md, row 97). Everything is in metres, y up, the trunk on
// the y axis. Nothing here draws, and nothing here reads a clock or a random number: the same tree and the same
// two points always give the same answer, in Node and in the page alike.
//
// A line from one point to another with a radius round it is a tube; with another radius at its far end it is a
// cone. A shoot stands in it when the stem of the shoot, with the reach of its needles round it, comes inside the
// tube anywhere along the line. A piece of wood (the trunk or a limb) stands in it when its own skin does.
import { lookSettings } from '../../core/lookSettings';
import { countCrossing, PIECE_FLOATS, layPieces, stemPieces, type Pieces } from './crossing';
import { drawnTwigs } from './fraser';
import { LIMB_FLOATS, TWIG_FLOATS, type GrownTree } from './grow';

type Point = readonly [number, number, number];

/** What stands between two points. */
export interface Between {
  /** How many shoots, each with its needles, cross the tube. */
  shoots: number;
  /** How many pieces of wood (the trunk is piece 0, then the limbs) cross the tube. */
  wood: number;
  /** Which shoots: places in the tree's drawn twigs, the lowest number first. Filled only when a list is asked. */
  shootList: number[];
  /** Which pieces of wood: places in the tree's limbs, the lowest number first. Filled only when a list is asked. */
  woodList: number[];
}

/** How the tube is asked. Everything may be left out. */
export interface BetweenAsk {
  /** The tube's radius at the far point, for a cone. Left out: the same as at the near point. */
  radiusAtEnd?: number;
  /** How far a shoot's needles reach from its stem. Left out: the longest needle of the tree as it is drawn. */
  needles?: number;
  /** True: the lists are filled as well as the counts. */
  list?: boolean;
}

// A tree's pieces are the same for every question asked of it, so they are laid in their grid once a tree and once
// for each way its twigs are drawn.
const kept = new WeakMap<GrownTree, { real: boolean; shoots: Pieces; wood: Pieces }>();

/** True where the tree's twigs are drawn as the real fir's shoots. */
function drawnReal(tree: GrownTree): boolean {
  return tree.species === 'fraser' && lookSettings.fraser.real;
}

function piecesOf(tree: GrownTree): { shoots: Pieces; wood: Pieces } {
  const real = drawnReal(tree);
  const had = kept.get(tree);
  if (had && had.real === real) return had;
  // A shoot keeps its own place in the list even when it has no length, so a number in a list is the twig's number.
  const twigs = real ? drawnTwigs(tree) : tree.twigs;
  const stems = stemPieces(twigs, TWIG_FLOATS);
  const wood = new Float32Array(tree.limbCount * PIECE_FLOATS);
  for (let i = 0; i < tree.limbCount; i += 1) wood.set(tree.limbs.subarray(i * LIMB_FLOATS, i * LIMB_FLOATS + PIECE_FLOATS), i * PIECE_FLOATS);
  const made = { real, shoots: layPieces(stems, stems.length / PIECE_FLOATS), wood: layPieces(wood, tree.limbCount) };
  kept.set(tree, made);
  return made;
}

/** How far a shoot's needles reach from its stem on this tree, as it is drawn. */
export function needleReach(tree: GrownTree): number {
  return drawnReal(tree) ? lookSettings.fraser.needleLength[1]! : 0;
}

/**
 * What of the tree stands between two points: the shoots, each with its needles, and the pieces of wood that cross
 * the tube of `radius` round the line from `from` to `to`. With `ask.radiusAtEnd` the tube is a cone. It works on
 * any tree as it is grown and drawn now: the real fir's shoots where the real fir is drawn, else the tree's twigs.
 */
export function firBetween(tree: GrownTree, from: Point, to: Point, radius: number, ask: BetweenAsk = {}): Between {
  const pieces = piecesOf(tree);
  const end = ask.radiusAtEnd ?? radius;
  const needles = ask.needles ?? needleReach(tree);
  const shootList: number[] = [];
  const woodList: number[] = [];
  const shoots = countCrossing(pieces.shoots, from, to, radius, end, needles, ask.list ? shootList : null);
  const wood = countCrossing(pieces.wood, from, to, radius, end, 0, ask.list ? woodList : null);
  return { shoots, wood, shootList, woodList };
}
