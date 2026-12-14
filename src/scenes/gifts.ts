// The gifts of a tree as the scene holds them (row 115): one call packs them, once, with the packer that is on,
// and hands the two lists that come of that packing. Whoever draws the gifts takes the boxes; whoever asks how
// high or how near a gift is takes them as they stand. No reader adds a rise of its own and the builder takes
// nothing off: the two lists are made here and nowhere else.
import type { GrownTree } from '../world/tree/grow';
import { giftsAreReal, giftsStanding } from '../world/trim/build';
import { giftsOf } from '../world/trim/packing';
import { packGifts as packStandIn, type Gift } from '../world/trim/standin';

/** One packing of a tree's gifts. */
export interface SceneGifts {
  /** The boxes with their true tops, in the packer's order: the list buildGifts draws. */
  readonly boxes: readonly Gift[];
  /**
   * The same gifts in the same order as they stand, bows and all (giftsStanding of src/world/trim/build.ts): the
   * list every reader takes. With the trimmings' word off it is the boxes' own list, the stand-in's to the last place.
   */
  readonly standing: readonly Gift[];
}

/**
 * The scene's one call that packs the gifts: `count` of them round the base whose edge is `edge` (baseEdge of the
 * tree's own base), from the seed. The packer is the real one (giftsOf of src/world/trim/packing.ts) while the
 * gifts are drawn as their real pieces and the stand-in's every other time; the form is one for both. It carries
 * the stand-in packer's name, since it stands in every line that called that one, with the same four things handed.
 */
export function packGifts(tree: GrownTree, edge: number, count: number, seed: number): SceneGifts {
  const boxes: readonly Gift[] = giftsAreReal() ? giftsOf(tree, edge, count, seed) : packStandIn(tree, edge, count, seed);
  return { boxes, standing: giftsStanding(boxes) };
}
