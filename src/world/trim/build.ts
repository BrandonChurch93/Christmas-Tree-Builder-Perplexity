// The doors of the trimmings: one builder for each, which hands the real piece while the address says look=trim
// (or look=all) and the piece is built (trimSettings.real), and its stand-in (./standin.ts) every other time. The
// stand-in file itself is not touched by the real pieces, so with the word off nothing moves.
import { buildRealSkirt } from './realSkirt';
import { baseProfile, buildStandInBase, type StandInPart } from './standin';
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
