// How far a dressed tree reaches past its own crown: its topper above the tip of the leader, and its base and gifts
// along the floor from the trunk. Photo mode frames the tree by it (./framing, `framePhoto`), so the picture is as
// large as this tree lets it be and cuts nothing of it. A pure function of the tree and what it carries; each size
// is asked of the call that draws the part (src/world/trim/standin), so the answer follows the part when it changes.
// The same reach, with the crown's own, gives the box the whole tree takes in a picture (`screenBoxOf`), which the
// interface asks for to keep its words off the tree.
import * as exact from '../core/exact';
import { topperBoxOf } from '../world/trim/build';
import { STAND, baseEdge, baseProfile } from '../world/trim/standin';
import { packGifts } from './gifts';
import { LIMB_FLOATS, TWIG_FLOATS, type GrownTree } from '../world/tree/grow';
import { placeInFilmFrame, type FilmCamera } from '../film/cameras';
import type { PhotoWhole } from './framing';

/**
 * The highest point the closest view looks at, in metres above the floor (viewAim, ./blockout): the middle of the
 * topper as it is drawn, between its foot and its top (topperBoxOf: the real star's own box on the leader, or the
 * stand-in's), and the tip of the leader while the tree carries none.
 */
export function lookTopOf(tree: GrownTree, topper: { topper: string; topperSize: string } | null): number {
  if (topper === null) return tree.height;
  const box = topperBoxOf(tree, topper.topper, topper.topperSize);
  return (box.bottom + box.top) / 2;
}

/**
 * The reach of a tree's dressing, in metres. `topper` and `base` are null while the tree carries none: then nothing
 * stands above the leader, and the floor is the tree stand's own.
 */
export function photoWholeOf(
  tree: GrownTree,
  topper: { topper: string; topperSize: string } | null,
  base: { base: string; gifts: number } | null,
  seed: number,
): PhotoWhole {
  const above = topper === null ? 0 : Math.max(0, topperBoxOf(tree, topper.topper, topper.topperSize).top - tree.height);
  let floor: number = STAND.radius;
  if (base !== null) {
    const edge = baseEdge(baseProfile(base.base, tree));
    floor = Math.max(floor, edge);
    // A gift may be turned any way: its farthest corner is taken.
    for (const g of packGifts(tree, edge, base.gifts, seed).standing) floor = Math.max(floor, exact.hypot(g.x, g.z) + exact.hypot(g.width, g.depth) / 2);
  }
  return { above, floor };
}

/** A box in a picture, in CSS pixels from its left and its top. */
export interface ScreenBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** A ring about the trunk: its height above the floor and its radius, in metres. */
export interface Ring {
  y: number;
  r: number;
}

/** The crown is read in this many bands of height; needles reach this far past the twig they grow on. */
const CROWN_BANDS = 24;
const CROWN_PAD = 0.03;
/** Points taken on each ring. The box is short of a true circle by less than half a percent of its radius. */
const RING_POINTS = 32;

const crowns = new WeakMap<object, Ring[]>();

/**
 * The crown as rings about the trunk, from the lowest branch tips to the tip of the leader: in each band of height,
 * the farthest any limb or twig of the tree reaches from the trunk. The tree may be turned any way inside them.
 */
export function crownRings(tree: GrownTree): Ring[] {
  const kept = crowns.get(tree);
  if (kept) return kept;
  const far = new Float64Array(CROWN_BANDS);
  let low = tree.height;
  const note = (x: number, y: number, z: number): void => {
    const band = Math.min(CROWN_BANDS - 1, Math.max(0, Math.floor((y / tree.height) * CROWN_BANDS)));
    far[band] = Math.max(far[band]!, exact.hypot(x, z));
    if (y < low) low = y;
  };
  // The trunk is the first limb; it stands inside everything else and its foot is the floor.
  for (let i = 1; i < tree.limbCount; i += 1) {
    const o = i * LIMB_FLOATS;
    note(tree.limbs[o]!, tree.limbs[o + 1]!, tree.limbs[o + 2]!);
    note(tree.limbs[o + 3]!, tree.limbs[o + 4]!, tree.limbs[o + 5]!);
  }
  for (let i = 0; i < tree.twigCount; i += 1) {
    const o = i * TWIG_FLOATS;
    const len = tree.twigs[o + 6]!;
    note(tree.twigs[o]!, tree.twigs[o + 1]!, tree.twigs[o + 2]!);
    note(tree.twigs[o]! + tree.twigs[o + 3]! * len, tree.twigs[o + 1]! + tree.twigs[o + 4]! * len, tree.twigs[o + 2]! + tree.twigs[o + 5]! * len);
  }
  const rings: Ring[] = [];
  const step = tree.height / CROWN_BANDS;
  for (let b = 0; b < CROWN_BANDS; b += 1) {
    if (!(far[b]! > 0)) continue;
    const r = far[b]! + CROWN_PAD;
    rings.push({ y: Math.max(0, Math.max(b * step, low) - CROWN_PAD), r }, { y: Math.min(tree.height, (b + 1) * step + CROWN_PAD), r });
  }
  rings.push({ y: tree.height, r: 0 });
  crowns.set(tree, rings);
  return rings;
}

/**
 * The whole tree as rings about the trunk: the crown, the topper it carries, its base and its gifts, and the foot of
 * the trunk. Whatever the tree's turn, all of it stands inside them.
 */
export function wholeRings(
  tree: GrownTree,
  topper: { topper: string; topperSize: string } | null,
  base: { base: string; gifts: number } | null,
  seed: number,
): Ring[] {
  const rings = [...crownRings(tree), { y: 0, r: STAND.radius }, { y: STAND.height, r: STAND.radius }];
  if (topper !== null) {
    const box = topperBoxOf(tree, topper.topper, topper.topperSize);
    const r = exact.hypot(box.width, box.depth) / 2;
    rings.push({ y: box.bottom, r }, { y: box.top, r });
  }
  if (base !== null) {
    const profile = baseProfile(base.base, tree);
    const edge = baseEdge(profile);
    rings.push({ y: 0, r: edge }, { y: profile.height, r: edge });
    let reach = 0;
    let tall = 0;
    for (const g of packGifts(tree, edge, base.gifts, seed).standing) {
      reach = Math.max(reach, exact.hypot(g.x, g.z) + exact.hypot(g.width, g.depth) / 2);
      tall = Math.max(tall, g.height);
    }
    if (reach > 0) rings.push({ y: 0, r: reach }, { y: tall, r: reach });
  }
  return rings;
}

/**
 * The box round rings as a camera sees them in a picture of a size in CSS pixels. Where a ring reaches behind the
 * lens, the box takes the whole picture: the tree is all round the camera then. The box may reach past the picture.
 */
export function screenBoxOf(
  rings: readonly Ring[],
  camera: Pick<FilmCamera, 'position' | 'target' | 'fov' | 'shift'>,
  size: { width: number; height: number },
): ScreenBox {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  let behind = false;
  const aspect = size.width / size.height;
  const see = (x: number, y: number, z: number): void => {
    const at = placeInFilmFrame(camera, aspect, [x, y, z]);
    if (!at) {
      behind = true;
      return;
    }
    left = Math.min(left, at.x * size.width);
    right = Math.max(right, at.x * size.width);
    top = Math.min(top, at.y * size.height);
    bottom = Math.max(bottom, at.y * size.height);
  };
  for (const ring of rings) {
    if (!(ring.r > 0)) {
      see(0, ring.y, 0);
      continue;
    }
    for (let i = 0; i < RING_POINTS; i += 1) {
      const a = (i / RING_POINTS) * 2 * Math.PI;
      see(exact.sin(a) * ring.r, ring.y, exact.cos(a) * ring.r);
    }
  }
  if (behind) return { left: Math.min(left, 0), top: Math.min(top, 0), right: Math.max(right, size.width), bottom: Math.max(bottom, size.height) };
  return { left, top, right, bottom };
}
