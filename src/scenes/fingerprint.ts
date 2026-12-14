// Marks of everything that decides a place, short enough for two machines to compare
// (kit/02-SUBJECT.md, Consistency: the same tree on every machine, and a design opened from a link is the design
// that was saved). `npm run determinism` reads these marks in the page and in Node and asks that they be equal.
import type { Catalogue, Defaults } from '../app/design';
import { EXACT } from '../core/exact';
import { hash01 } from '../core/random';
import { windStrand, type Strand } from '../world/lights/strand';
import { treeBytes } from '../world/tree/grow';
import { baseEdge, baseProfile, layNamedGarland } from '../world/trim/standin';
import { packGifts } from './gifts';
import { changeTree } from './placing';
import { themeDesign } from './themes';
import { aroundFor, treeOf } from './trees';

/** Inputs each exact function is marked over. */
export const MATHS_INPUTS = 2000;
/** Bulbs wound on each tree for its strand's mark. */
export const MARK_BULBS = 400;

/** A running 64-bit mark: two different sums over the same bytes, written as 16 hex digits. */
class Mark {
  private a = 0x811c9dc5;
  private b = 0x01234567;
  private n = 0;
  private readonly scratch = new DataView(new ArrayBuffer(8));

  byte(v: number): void {
    this.a = Math.imul(this.a ^ v, 0x01000193);
    this.b = (Math.imul(this.b, 31) + v + (this.n & 0xff)) | 0;
    this.n += 1;
  }

  /** Every bit of a number, in one fixed byte order whatever the machine's own. */
  number(v: number): void {
    this.scratch.setFloat64(0, v);
    for (let i = 0; i < 8; i++) this.byte(this.scratch.getUint8(i));
  }

  text(s: string): void {
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      this.byte(c & 0xff);
      this.byte(c >>> 8);
    }
  }

  done(): string {
    return (this.a >>> 0).toString(16).padStart(8, '0') + (this.b >>> 0).toString(16).padStart(8, '0');
  }
}

/** The mark of a list of numbers, every bit of each. */
export function markNumbers(values: ArrayLike<number>): string {
  const m = new Mark();
  for (let i = 0; i < values.length; i++) m.number(values[i]!);
  return m.done();
}

/** The mark of a text. */
export function markText(s: string): string {
  const m = new Mark();
  m.text(s);
  return m.done();
}

/** The mark of raw bytes. */
export function markBytes(bytes: Uint8Array): string {
  const m = new Mark();
  for (let i = 0; i < bytes.length; i++) m.byte(bytes[i]!);
  return m.done();
}

/** One mark for each exact function, over `MATHS_INPUTS` inputs made by the whole-number hash. */
export function mathsMarks(): Record<string, string> {
  const u = (i: number, k: number): number => hash01(i, k, 77);
  const inputs: Record<keyof typeof EXACT, (i: number) => number> = {
    sin: (i) => EXACT.sin((u(i, 1) - 0.5) * 200),
    cos: (i) => EXACT.cos((u(i, 2) - 0.5) * 200),
    tan: (i) => EXACT.tan((u(i, 3) - 0.5) * 200),
    atan: (i) => EXACT.atan((u(i, 4) - 0.5) * 40),
    atan2: (i) => EXACT.atan2((u(i, 5) - 0.5) * 20, (u(i, 6) - 0.5) * 20),
    asin: (i) => EXACT.asin(u(i, 7) * 2 - 1),
    acos: (i) => EXACT.acos(u(i, 8) * 2 - 1),
    exp: (i) => EXACT.exp((u(i, 9) - 0.5) * 40),
    log: (i) => EXACT.log(u(i, 10) * 1000 + 1e-9),
    pow: (i) => EXACT.pow(u(i, 11) * (i % 2 ? 1 : 50), 0.3 + u(i, 12) * 3),
    hypot: (i) => EXACT.hypot((u(i, 13) - 0.5) * 8, (u(i, 14) - 0.5) * 8, (u(i, 15) - 0.5) * 8),
  };
  const out: Record<string, string> = {};
  for (const name of Object.keys(inputs) as (keyof typeof EXACT)[]) {
    const m = new Mark();
    for (let i = 0; i < MATHS_INPUTS; i++) m.number(inputs[name](i));
    out[name] = m.done();
  }
  return out;
}

export interface ThemeMarks {
  /** The tree the theme stands on, as `species-height`. */
  tree: string;
  /** The hang point of every ornament, in the design's order. */
  at: number[];
  /** What hangs on each: design, finish, colour and size. */
  kinds: string;
  /** Every number of the laid garland, or null for a theme with none. */
  garland: string | null;
  /** Where each gift stands, its turn and its size. */
  gifts: string;
}

export interface PlaceMarks {
  maths: Record<string, string>;
  /** Each tree by `species-height`: how many hang points, and the mark of every number the grower gave it. */
  trees: Record<string, { hangs: number; mark: string }>;
  /** `MARK_BULBS` bulbs wound on each tree. */
  strands: Record<string, string>;
  themes: Record<string, ThemeMarks>;
  /** The default theme moved to each other tree: the hang point of every ornament after the move. */
  moves: Record<string, number[]>;
}

const treeName = (species: string, heightFt: number): string => `${species}-${heightFt}`;

/**
 * Where two sets of marks differ, each as `group.name`. Empty when two machines hang the same tree.
 * A group or a name that only one of the two has counts as a difference.
 */
export function marksApart(a: PlaceMarks, b: PlaceMarks): string[] {
  const out: string[] = [];
  const x = a as unknown as Record<string, Record<string, unknown> | undefined>;
  const y = b as unknown as Record<string, Record<string, unknown> | undefined>;
  for (const group of new Set([...Object.keys(x), ...Object.keys(y)])) {
    const p = x[group] ?? {};
    const q = y[group] ?? {};
    for (const name of new Set([...Object.keys(p), ...Object.keys(q)])) {
      if (JSON.stringify(p[name]) !== JSON.stringify(q[name])) out.push(`${group}.${name}`);
    }
  }
  return out.sort();
}

/** A strand's mark: every bulb, then every point of the line its wire follows, since ornaments keep clear of that line. */
export function strandMark(strand: Pick<Strand, 'bulbs' | 'wire'>): string {
  const m = new Mark();
  for (let i = 0; i < strand.bulbs.length; i++) m.number(strand.bulbs[i]!);
  for (let i = 0; i < strand.wire.length; i++) m.number(strand.wire[i]!);
  return m.done();
}

/** Everything that decides a place, as marks. Two machines that give the same marks hang the same tree. */
export function placeMarks(cat: Catalogue, defaults: Defaults, seed: number): PlaceMarks {
  const trees: PlaceMarks['trees'] = {};
  const strands: PlaceMarks['strands'] = {};
  for (const s of cat.species) {
    for (const h of cat.heightsFt) {
      const tree = treeOf(s.id, h, seed);
      trees[treeName(s.id, h)] = { hangs: tree.hangCount, mark: markBytes(treeBytes(tree)) };
      strands[treeName(s.id, h)] = strandMark(windStrand(tree, MARK_BULBS, seed));
    }
  }

  const themes: PlaceMarks['themes'] = {};
  for (const t of cat.themes) {
    const d = themeDesign(t.id, cat, defaults, seed);
    const tree = treeOf(d.species, d.heightFt, seed);
    const gifts = packGifts(tree, baseEdge(baseProfile(d.base, tree)), d.gifts, seed).standing;
    themes[t.id] = {
      tree: treeName(d.species, d.heightFt),
      at: d.ornaments.map((o) => o.at),
      kinds: markText(d.ornaments.map((o) => [o.design, o.finish, o.colour, o.size].join('|')).join(';')),
      garland: d.garland ? markNumbers(layNamedGarland(tree, d.garland, d.drape, d.rows).pieces) : null,
      gifts: markNumbers(gifts.flatMap((g) => [g.x, g.z, g.turn, g.width, g.depth, g.height])),
    };
  }

  const moves: PlaceMarks['moves'] = {};
  const first = themeDesign(defaults.theme, cat, defaults, seed);
  const from = treeOf(first.species, first.heightFt, seed);
  for (const s of cat.species) {
    for (const h of cat.heightsFt) {
      if (s.id === first.species && h === first.heightFt) continue;
      const there = { ...first, species: s.id, heightFt: h };
      moves[treeName(s.id, h)] = changeTree(first, from, treeOf(s.id, h, seed), aroundFor(there, seed), cat).design.ornaments.map((o) => o.at);
    }
  }
  return { maths: mathsMarks(), trees, strands, themes, moves };
}
