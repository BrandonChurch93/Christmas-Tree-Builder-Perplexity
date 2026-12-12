// How far a dressed tree reaches past its own crown: its topper above the tip of the leader, and its base and gifts
// along the floor from the trunk. Photo mode frames the tree by it (./framing, `framePhoto`), so the picture is as
// large as this tree lets it be and cuts nothing of it. A pure function of the tree and what it carries; each size
// is asked of the call that draws the part (src/world/trim/standin), so the answer follows the part when it changes.
import * as exact from '../core/exact';
import { STAND, baseEdge, baseProfile, packGifts, topperBox } from '../world/trim/standin';
import type { GrownTree } from '../world/tree/grow';
import type { PhotoWhole } from './framing';

/**
 * The reach of a tree's dressing, in metres. `topper` and `base` are null while the tree carries none: then nothing
 * stands above the leader, and the floor is the tree stand's own.
 */
export function photoWholeOf(
  tree: Pick<GrownTree, 'height' | 'lowest'>,
  topper: { topper: string; topperSize: string } | null,
  base: { base: string; gifts: number } | null,
  seed: number,
): PhotoWhole {
  const above = topper === null ? 0 : Math.max(0, topperBox(tree, topper.topper, topper.topperSize).top - tree.height);
  let floor: number = STAND.radius;
  if (base !== null) {
    const edge = baseEdge(baseProfile(base.base, tree));
    floor = Math.max(floor, edge);
    // A gift may be turned any way: its farthest corner is taken.
    for (const g of packGifts(tree, edge, base.gifts, seed)) floor = Math.max(floor, exact.hypot(g.x, g.z) + exact.hypot(g.width, g.depth) / 2);
  }
  return { above, floor };
}
