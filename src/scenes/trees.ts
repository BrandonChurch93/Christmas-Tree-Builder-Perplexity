// The grown trees, kept (kit/05-ARCHITECTURE.md, The state). A tree is grown the first time its species and
// height are asked for and is then the same object for everyone: the scene that draws it, the rule that hangs
// ornaments on it, and the design's repair.
import type { HangLookup } from '../app/design';
import { growTree, nearestFreeHang, type GrownTree } from '../world/tree/grow';

const kept = new Map<string, GrownTree>();

/** The tree of a species and height, grown from the seed once and kept. */
export function treeOf(species: string, heightFt: number, seed: number): GrownTree {
  const key = `${species}:${heightFt}:${seed}`;
  let tree = kept.get(key);
  if (!tree) {
    tree = growTree(species, heightFt, seed);
    kept.set(key, tree);
  }
  return tree;
}

/** What the design's repair asks of the trees: how many hang points one has, and the free one nearest in space to another. */
export function hangLookup(seed: number): HangLookup {
  return (species, heightFt) => {
    const tree = treeOf(species, heightFt, seed);
    return { count: tree.hangCount, nearestFree: (at, taken) => nearestFreeHang(tree, at, taken) };
  };
}
