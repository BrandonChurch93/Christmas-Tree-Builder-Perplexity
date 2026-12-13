// The doors of the trimmings: one builder for each, which hands the real piece while the address says look=trim
// (or look=all) and the piece is built (trimSettings.real), and its stand-in (./standin.ts) every other time. The
// stand-in file itself is not touched by the real pieces, so with the word off nothing moves.
import type * as THREE from 'three';
import { BOW_RISE } from './giftBow';
import type { PackedGift } from './packing';
import { buildRealBeads } from './realBeads';
import { buildRealGifts } from './realGifts';
import { buildRealSkirt } from './realSkirt';
import { buildRealStar, realStarBox } from './realStar';
import { baseProfile, buildStandInBase, buildStandInGarland, buildStandInGifts, buildStandInTopper, topperBox, type Gift, type StandInPart } from './standin';
import { realTrimOn, trimSettings } from './trimSettings';

/** True for a base that is drawn as its real piece now. */
export function baseIsReal(base: string): boolean {
  return realTrimOn() && trimSettings.real.bases.includes(base);
}

/**
 * The base of a tree. `tree` is the tree as the scene grew it: the stand-in reads its lowest branch only, the real
 * skirt reads its bulbs and its shade too.
 */
export function buildBase(tree: Parameters<typeof buildStandInBase>[0], base: string): StandInPart {
  if (baseIsReal(base)) return buildRealSkirt(tree, base, baseProfile(base, tree));
  return buildStandInBase(tree, base);
}

/** True while the gifts are drawn as their real pieces. */
export function giftsAreReal(): boolean {
  return realTrimOn() && trimSettings.real.gifts;
}

/**
 * The gifts of a tree, where the packing rule put them. `tree` is the tree as the scene grew it; `paper` is the
 * pair the visitor chose: the paper's colour, then the ribbon's. Built after the base of the same tree, so real
 * gifts find the cloth they stand on.
 */
export function buildGifts(tree: object, gifts: readonly Gift[], paper: readonly [THREE.ColorRepresentation, THREE.ColorRepresentation]): StandInPart & { count: number } {
  if (giftsAreReal()) return buildRealGifts(tree, gifts, paper);
  return buildStandInGifts(gifts, paper);
}

/**
 * The gifts as they stand with their bows, for whoever asks how high or how near a gift is (rows 107 and 115):
 * the same gifts in the same order, each with its top raised by `BOW_RISE`, the most a bow stands, where it
 * carries a bow. A gift that carries another carries no bow and is not raised. With the trimmings' word off the
 * stand-in draws no bow, and the list is handed back as it came. The list that is drawn (`buildGifts`) is the
 * boxes with their true tops, never this one.
 */
export function giftsStanding(gifts: readonly Gift[]): readonly Gift[] {
  if (!giftsAreReal()) return gifts;
  return gifts.map((g) => ((g as PackedGift).carries ? g : { ...g, height: g.height + BOW_RISE }));
}

/** True for a topper that is drawn as its real piece now. */
export function topperIsReal(topper: string): boolean {
  return realTrimOn() && trimSettings.real.toppers.includes(topper);
}

/**
 * The topper of a tree, seated on its leader. `tree` is the tree as the scene grew it: the stand-in reads its
 * height only, the real star its bulbs too. A real topper has setGlow as well (row 106's fifth name).
 */
export function buildTopper(tree: Parameters<typeof buildStandInTopper>[0], topper: string, size: string): StandInPart & { setGlow?(share: number): void } {
  if (topperIsReal(topper)) return buildRealStar(tree, topper, size);
  return buildStandInTopper(tree, topper, size);
}

/**
 * Where the topper that buildTopper hands stands on a tree: its foot, its top, its width and depth, in metres.
 * The real star's box is its own (taller than the stand-in's, its foot lower on the leader); every other time
 * it is the stand-in's.
 */
export function topperBoxOf(tree: Parameters<typeof topperBox>[0], topper: string, size: string): ReturnType<typeof topperBox> {
  if (topperIsReal(topper)) return realStarBox(tree, size);
  return topperBox(tree, topper, size);
}

/** True for a garland that is drawn as its real piece now. */
export function garlandIsReal(garland: string): boolean {
  return realTrimOn() && trimSettings.real.garlands.includes(garland);
}

/**
 * The garland of a tree. `tree` is the tree as the scene grew it: the stand-in reads its outline only, the real
 * beads its bulbs too. Real or not, it stands on the pieces the stand-in lays (layNamedGarland), in their order,
 * and `count` is their number. A garland that is not built yet keeps its stand-in.
 */
export function buildGarland(tree: Parameters<typeof buildStandInGarland>[0], garland: string, drape: string, rows: number): StandInPart & { count: number } {
  if (garlandIsReal(garland)) return buildRealBeads(tree, garland, drape, rows);
  return buildStandInGarland(tree, garland, drape, rows);
}
