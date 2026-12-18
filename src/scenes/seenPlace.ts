// The seen place (the lead's decisions (1432) and (1437) of Dec 18, 2026: THE HIDDEN BALL). A visitor's ball went
// where the needles hid it: the pick asked the near side and the window alone, and the hang took the nearest place
// in space where the ball fits. The tree knows what stands before each of its places (GrownTree.hangBefore: for each
// of the three sizes the shoots before a ball there, and whether wood does), so the visitor's pick and the visitor's
// hang and move ask it:
// - A place is BURIED for a size by one of two readings, as the config says (`reading`):
//   `shoots`: wood stands before a ball of that size there, or more shoots than `shootsMost` (the tree's own count);
//   `disc`: fewer than `discClear` of the 17 lines to the ball's disc are clear (./seenDisc.ts; the lead's decisions
//   (1448) and (1453)). The scene counts the tree's places off the tap, a little in each frame (./seenCount.ts), and
//   keeps the answers; a tap reads the kept answers alone, and a place not yet counted is read by the shoots.
//   Any other place is OPEN.
// - The pick (./pointing.ts): where its answer would be a free place that is buried, the nearest free place in reach
//   that is open. With none in reach it takes the buried one as it did: a tap is never refused. A hung ornament is
//   picked as before.
// - The hang and the move (./placing.ts, placeOrnament with its word `seen`, and moveOrnament): the nearest place in
//   space where the ball fits and that is open, within `withinM` of the picked place (the picked place itself where
//   it is one); else the nearest where it fits, as before.
// - Under the disc's reading the law is another in two points (the lead's decision (1460)): NO MOVE FOR NO GAIN, so
//   the pick is the old pick always and the hang keeps nearestFit's place wherever it is open; and where that place
//   is buried and the hang follows a tap, it takes, of the open places where the ball fits within the distance, the
//   one NEAREST THE TAP in the window on the near side (./seenTap.ts keeps the tap for it).
// - The edit (placeOrnament without the word): the picked place where the ball fits there, buried or not, so an
//   edited ball stays where it hangs; else as the hang.
// The film's own hangs, the deal and the fill ask none of this (nearestFit, dealTree and fillTree are as they were).
// Only the Fraser fir keeps hangBefore, at both heights, and only under the real look: the Noble fir, the spruce and
// the aluminum tree have no buried place under either reading and keep the old rule whole.
//
// The numbers and the reading live in config/showcase.json (catalogue.seenPlace), so a later walk moves them
// without a change of code. A catalogue without them keeps the old rule whole. The config's reading is the shoots'
// (the lead's decision (1455) 3); the disc stands behind two trial words of the address, for a page to be judged by
// eye: ?pick=disc9 and ?pick=disc12 read the disc with that bar in the config's place. The word is the scene's own
// and no look word (src/core/lookSettings.ts is not touched).
import { hangBeforeAt, type GrownTree } from '../world/tree/grow';
import { DISC_LINES, discKept } from './seenDisc';

/** The rule as the config holds it. */
export interface SeenRule {
  /** Which reading says a place is buried: the tree's count of shoots, or the share of the ball's disc that is clear. */
  readonly reading: 'shoots' | 'disc';
  /** `shoots`: the most shoots that may stand before a ball at an open place. */
  readonly shootsMost: number;
  /** `disc`: the least lines of the 17 that must be clear at an open place. */
  readonly discClear: number;
  /** How far from the picked place an open place may be and still be taken before the nearest of all, in metres. */
  readonly withinM: number;
}

/** The trial words: the reading and the bar each one puts in the config's place. */
const TRIALS: ReadonlyMap<string, number> = new Map([['disc9', 9], ['disc12', 12]]);
/** The trial word in force: undefined until the address is read, null for none. */
let trial: string | null | undefined;

/** Names the trial word from now on (null for none), in place of the address's: for the tests and the tables. Undefined reads the address again. */
export function setSeenTrial(word: string | null | undefined): void {
  trial = word;
}

function trialBar(): number | null {
  if (trial === undefined) {
    const search = (globalThis as { location?: { search?: unknown } }).location?.search;
    trial = null;
    if (typeof search === 'string') {
      try {
        trial = new URLSearchParams(search).get('pick');
      } catch {
        trial = null;
      }
    }
  }
  return trial === null ? null : TRIALS.get(trial) ?? null;
}

/**
 * The rule as the catalogue holds it, or null where it holds none or one that cannot be read. A block without the
 * word `reading` is read by the shoots; the disc's reading needs its bar, a whole number from 0 to 17. A trial word
 * of the address puts the disc and its own bar in the place of the config's reading; it makes no rule where the
 * catalogue holds none.
 */
export function seenRule(cat: unknown): SeenRule | null {
  const held = (cat as { seenPlace?: { reading?: unknown; shootsMost?: unknown; discClear?: unknown; withinM?: unknown } } | null | undefined)?.seenPlace;
  if (!held || typeof held.shootsMost !== 'number' || typeof held.withinM !== 'number') return null;
  if (!(held.shootsMost >= 0) || !(held.withinM >= 0)) return null;
  const tried = trialBar();
  if (tried !== null) return { reading: 'disc', shootsMost: held.shootsMost, discClear: tried, withinM: held.withinM };
  const reading = held.reading ?? 'shoots';
  if (reading !== 'shoots' && reading !== 'disc') return null;
  const bar = held.discClear;
  if (reading === 'disc' && !(typeof bar === 'number' && Number.isInteger(bar) && bar >= 0 && bar <= DISC_LINES)) return null;
  return { reading, shootsMost: held.shootsMost, discClear: typeof bar === 'number' ? bar : 0, withinM: held.withinM };
}

/**
 * True where a ball of the size (0 the smallest) is buried at the place. Never true without a rule, or on a tree that
 * keeps no hangBefore (every tree but the real Fraser fir). It counts nothing: under the disc's reading a place with
 * no kept answer is read by the shoots.
 */
export function buriedAt(tree: GrownTree, at: number, size: number, rule: SeenRule | null): boolean {
  if (!rule || !tree.hangBefore) return false;
  if (rule.reading === 'disc') {
    const clear = discKept(tree, at, size);
    if (clear !== null) return clear < rule.discClear;
  }
  const before = hangBeforeAt(tree, at, size);
  return before !== null && (before.wood || before.shoots > rule.shootsMost);
}
