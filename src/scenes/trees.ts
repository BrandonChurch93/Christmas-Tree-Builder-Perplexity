// The grown trees, kept (kit/05-ARCHITECTURE.md, The state). A tree is grown the first time its species and
// height are asked for and is then the same object for everyone: the scene that draws it, the rule that hangs
// ornaments on it, and the design's repair. The strands wound on them are kept the same way, so the strand the scene
// draws is the strand the placing rule keeps ornaments clear of.
import type { Design, HangLookup } from '../app/design';
import { windStrand, type Strand } from '../world/lights/strand';
import { growTree, hangPoint, nearestFreeHang, type GrownTree } from '../world/tree/grow';
import { laidAsked } from '../world/trim/beadRest';
import { baseEdge, baseProfile, garlandPiece } from '../world/trim/standin';
import { realTrimOn } from '../world/trim/trimSettings';
import { packGifts } from './gifts';
import type { Around } from './placing';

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

/** The species that carries no strand of lights: the Aluminum 1965 tree is lit by the colour wheel (kit/02-SUBJECT.md). */
const NO_STRAND_SPECIES = 'aluminum';
/** Strands kept at once. A drag of the amount slider asks for many; the oldest is let go. */
export const STRANDS_KEPT = 24;

const strands = new Map<string, Strand>();

/**
 * Bulbs on the strand a design carries. The Aluminum 1965 tree carries none, whatever the design's light count
 * says: the design keeps its count, so going back to a green tree brings the same lights back.
 */
export function strandBulbs(design: Pick<Design, 'species' | 'lights'>): number {
  if (design.species === NO_STRAND_SPECIES || !Number.isFinite(design.lights)) return 0;
  return Math.max(0, Math.floor(design.lights));
}

/** The strand of `bulbs` bulbs on the tree of a species and height, wound from the seed once and kept. */
export function strandOf(species: string, heightFt: number, bulbs: number, seed: number): Strand {
  const key = `${species}:${heightFt}:${bulbs}:${seed}`;
  let strand = strands.get(key);
  if (strand) {
    // Asked for again: it becomes the newest.
    strands.delete(key);
  } else {
    strand = windStrand(treeOf(species, heightFt, seed), bulbs, seed);
    if (strands.size >= STRANDS_KEPT) strands.delete(strands.keys().next().value as string);
  }
  strands.set(key, strand);
  return strand;
}

/** The strand a design carries, or null when it carries none: no wire is on the tree then. */
export function strandFor(design: Pick<Design, 'species' | 'heightFt' | 'lights'>, seed: number): Strand | null {
  const bulbs = strandBulbs(design);
  return bulbs > 0 ? strandOf(design.species, design.heightFt, bulbs, seed) : null;
}

/** Bundles kept at once, as the strands are. A drag of a slider asks for many; the oldest is let go. */
export const AROUNDS_KEPT = 24;

const arounds = new Map<string, Around>();

/** The fields of a design that decide what stands round its tree. */
export type AroundOf = Pick<Design, 'species' | 'heightFt' | 'lights' | 'base' | 'gifts' | 'garland' | 'drape' | 'rows'>;

/**
 * One name for one bundle: two designs with the same name have the same things standing round the same tree. The
 * real trimmings stand otherwise than their stand-ins (the gifts by their own packer, row 115; the beads where they
 * rest, row 119), so a bundle made under the trimmings' word carries that word in its name; with the word off the
 * name is the one it was.
 */
export function aroundKey(design: AroundOf, seed: number): string {
  const name = [design.species, design.heightFt, seed, strandBulbs(design), design.base, design.gifts, design.garland ?? '', design.drape, design.rows].join('|');
  return realTrimOn() ? `${name}|trim` : name;
}

/**
 * What stands round a design's tree for the placing rule: the strand it carries, its base, its gifts and its garland,
 * each made by the same call the scene draws it with (./blockout), once for a design and kept. Two designs that
 * differ only in what is hung, or in colours, share one bundle, so what the rule has measured is kept between them.
 */
export function aroundFor(design: AroundOf, seed: number): Around {
  const key = aroundKey(design, seed);
  let around = arounds.get(key);
  if (!around) {
    const tree = treeOf(design.species, design.heightFt, seed);
    const base = baseProfile(design.base, tree);
    around = {
      strand: strandFor(design, seed),
      base,
      gifts: packGifts(tree, baseEdge(base), design.gifts, seed).standing,
      garland:
        design.garland === null
          ? null
          : // The laying with the drape and the rows it was asked with beside it (the trimmings' laidAsked), as the
            // garland's builder lays it: the hang rule then asks the beads where they are drawn (row 119).
            { run: laidAsked(tree, design.garland, design.drape, design.rows), piece: garlandPiece(design.garland) },
    };
    if (arounds.size >= AROUNDS_KEPT) arounds.delete(arounds.keys().next().value as string);
    arounds.set(key, around);
  }
  return around;
}

/**
 * How high a hang point sits on a design's tree: 0 at the foot of its crown, 1 at its top. What a change that climbs
 * the tree is measured against (src/scenes/playing.ts). A hang point the tree does not have counts as the top.
 */
export function hangRise(seed: number): (design: Pick<Design, 'species' | 'heightFt'>, at: number) => number {
  return (design, at) => {
    const tree = treeOf(design.species, design.heightFt, seed);
    if (!Number.isInteger(at) || at < 0 || at >= tree.hangCount) return 1;
    const y = hangPoint(tree, at).y;
    const span = tree.highest - tree.lowest;
    return span > 0 ? Math.min(1, Math.max(0, (y - tree.lowest) / span)) : 1;
  };
}
