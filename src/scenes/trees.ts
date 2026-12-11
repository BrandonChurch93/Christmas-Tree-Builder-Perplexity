// The grown trees, kept (kit/05-ARCHITECTURE.md, The state). A tree is grown the first time its species and
// height are asked for and is then the same object for everyone: the scene that draws it, the rule that hangs
// ornaments on it, and the design's repair. The strands wound on them are kept the same way, so the strand the scene
// draws is the strand the placing rule keeps ornaments clear of.
import type { Design, HangLookup } from '../app/design';
import { windStrand, type Strand } from '../world/lights/strand';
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
