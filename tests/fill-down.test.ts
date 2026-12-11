// "Fill tree" steps a size down where the chosen size finds no room (kit/08-BUILD-ORDER.md, Phase 2, item 6;
// kit/03-METHOD.md, The ornaments: spread evenly, larger ones lower, none touching). The press first runs as it
// always did, every ornament at its graded size. Only when that pass ends short of the batch does it go on in
// smaller sizes, so a press that finds room is not changed and a tight tree is finished before it is left short.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { firstDesign, type Design, type Ornament } from '../src/app/design';
import * as exact from '../src/core/exact';
import { hash01 } from '../src/core/random';
import { hangPoint, type GrownTree } from '../src/world/tree/grow';
import type { OrnamentSpace } from '../src/world/ornaments/standin';
import {
  fillCount, fillDesign, fillTree, fitsAt, gradedSize, inTheWay, spaceOf, strandOnly, touching, touchingPairs, trimCrossings, trunkCrossings,
  wireCrossings, type Around, type Kind,
} from '../src/scenes/placing';
import { aroundFor, treeOf } from '../src/scenes/trees';

const config = raw as unknown as Config;
const cat = config.catalogue;
const defaults = config.defaults;
const seed = config.seed;
const sizes = cat.ornamentSizes;
const smallest = sizes[0]!;
const trees: GrownTree[] = cat.species.flatMap((s) => cat.heightsFt.map((h) => treeOf(s.id, h, seed)));
const name = (t: GrownTree): string => `${t.species} ${t.heightFt} ft`;
const ball = (size: string): Kind => ({ design: 'Mercury', finish: 'Mirror', colour: 'Red', size });
const large = ball('Large');
const medium = ball('Medium');
const mixed: Kind[] = [
  { design: 'Nutcracker', finish: 'Satin', colour: 'Gold', size: 'Large' },
  { design: 'Teardrop', finish: 'Glitter', colour: 'Silver', size: 'Small' },
  { design: 'Reflector', finish: 'Mirror', colour: 'Red', size: 'Medium' },
];
const plainOn = (tree: GrownTree): Design => ({ ...firstDesign(cat, defaults), species: tree.species, heightFt: tree.heightFt, ornaments: [] });
/** A tree dressed as fully as the catalogue allows: the crate, the most gifts, the widest ribbon in the fullest drape and rows. */
const dressedOn = (tree: GrownTree): Design => ({
  ...plainOn(tree),
  base: 'Wood Crate',
  gifts: cat.gifts.max,
  garland: 'Velvet Ribbon',
  drape: 'Cascade',
  rows: cat.garlandRows.max,
});
/** Every tree three ways: with nothing round it, as its first design stands, and fully dressed. */
const cases = trees.flatMap((tree) => [
  { tree, what: `${name(tree)}, nothing round it`, around: strandOnly(null) },
  { tree, what: `${name(tree)}, as first shown`, around: aroundFor(plainOn(tree), seed) },
  { tree, what: `${name(tree)}, fully dressed`, around: aroundFor(dressedOn(tree), seed) },
]);
const aluminum6 = trees.find((t) => t.species === 'aluminum' && t.heightFt === 6)!;

/**
 * The press as it was before it stepped a size down: one pass, every ornament at its graded size, a hang point
 * that refuses its ornament closed for the rest of the press. Written out here so the tests can hold the first
 * pass of `fillTree` to it.
 */
const firstPass = (tree: GrownTree, around: Around, ornaments: readonly Ornament[], kinds: readonly Kind[], count: number): Ornament[] => {
  const n = tree.hangCount;
  const out: Ornament[] = [];
  const spaces: OrnamentSpace[] = [];
  const blocked = new Uint8Array(n);
  const near = new Float64Array(n).fill(Infinity);
  const settle = (o: Ornament): void => {
    const p = hangPoint(tree, o.at);
    spaces.push(spaceOf(tree, o, cat));
    blocked[o.at] = 1;
    for (let i = 0; i < n; i += 1) {
      const q = hangPoint(tree, i);
      const d = exact.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
      if (d < near[i]!) near[i] = d;
    }
  };
  for (const o of ornaments) settle(o);
  const most = Math.min(count, cat.ornamentMax - ornaments.length);
  const first = Math.floor(hash01(seed, ornaments.length, n) * n);
  while (out.length < most) {
    let best = -1;
    for (let k = 0; k < n; k += 1) {
      const i = (first + k) % n;
      if (blocked[i]) continue;
      if (best < 0 || near[i]! > near[best]!) best = i;
    }
    if (best < 0) break;
    const kind = kinds[out.length % kinds.length]!;
    const o: Ornament = { ...kind, at: best, size: gradedSize(tree, best, kind.size, sizes) };
    const space = spaceOf(tree, o, cat);
    blocked[best] = 1;
    if (inTheWay(tree, around, cat, o) || spaces.some((s) => touching(space, s))) continue;
    settle(o);
    out.push(o);
  }
  return out.sort((a, b) => a.at - b.at);
};

interface Press {
  asked: number;
  before: Ornament[];
  more: Ornament[];
}
/** Presses "Fill tree" until a press adds nothing or the tree carries the most it may. */
const pressToTheEnd = (tree: GrownTree, around: Around, kinds: readonly Kind[], fill = fillTree): { hung: Ornament[]; presses: Press[] } => {
  let hung: Ornament[] = [];
  const presses: Press[] = [];
  for (;;) {
    const asked = fillCount(tree, hung, cat);
    if (asked === 0) break;
    const more = fill(tree, around, cat, hung, kinds, asked, seed);
    presses.push({ asked, before: hung, more });
    if (!more.length) break;
    hung = [...hung, ...more].sort((a, b) => a.at - b.at);
  }
  return { hung, presses };
};
const step = (size: string): number => sizes.indexOf(size);
/** The size the fill grades for the kind an ornament came from, at the place it hangs. */
const gradedFor = (tree: GrownTree, o: Ornament, kinds: readonly Kind[]): string =>
  gradedSize(tree, o.at, kinds.find((k) => k.design === o.design)!.size, sizes);
/** The free hang points that take one kind at the size graded for the point, capped at `cap` (a place in `sizes`). */
const freeThatTake = (tree: GrownTree, around: Around, hung: readonly Ornament[], kind: Kind, cap: number): number[] => {
  const taken = new Set(hung.map((o) => o.at));
  const out: number[] = [];
  for (let at = 0; at < tree.hangCount; at += 1) {
    if (taken.has(at)) continue;
    const graded = gradedSize(tree, at, kind.size, sizes);
    if (fitsAt(tree, around, cat, hung, { ...kind, at, size: step(graded) > cap ? sizes[cap]! : graded })) out.push(at);
  }
  return out;
};
const clear = (tree: GrownTree, around: Around, ornaments: readonly Ornament[], what: string): void => {
  expect(touchingPairs(tree, cat, ornaments), `${what}: touching`).toEqual([]);
  expect(wireCrossings(tree, around.strand, cat, ornaments), `${what}: wire`).toEqual([]);
  expect(trunkCrossings(tree, cat, ornaments), `${what}: trunk`).toEqual([]);
  expect(trimCrossings(tree, around, cat, ornaments), `${what}: trimmings`).toEqual([]);
};

describe('"Fill tree" steps a size down where the chosen size finds no room', () => {
  it('a press that finds room is the press as it was: every ornament at its graded size', () => {
    for (const { tree, what, around } of cases) {
      for (const kinds of [[medium], [large], mixed]) {
        const asked = fillCount(tree, [], cat);
        const was = firstPass(tree, around, [], kinds, asked);
        // MEASURED Dec 11, 2026: the first press finds room for its whole batch on every tree, so this is never skipped.
        expect(was.length, what).toBe(asked);
        const hung = fillTree(tree, around, cat, [], kinds, asked, seed);
        expect(hung, what).toEqual(was);
        for (const o of hung) expect(o.size, `${what}, hang point ${o.at}`).toBe(gradedFor(tree, o, kinds));
      }
    }
  });

  it('when the first pass ends short, what it hung stays as it hung it and only the rest is smaller', () => {
    let short = 0;
    for (const { tree, what, around } of cases) {
      for (const kind of [large, medium]) {
        for (const { asked, before, more } of pressToTheEnd(tree, around, [kind]).presses) {
          const was = firstPass(tree, around, before, [kind], asked);
          const atGraded = more.filter((o) => o.size === gradedSize(tree, o.at, kind.size, sizes));
          expect(atGraded, what).toEqual(was);
          if (was.length === asked) expect(more, what).toEqual(was);
          else short += 1;
          for (const o of more) expect(step(o.size), `${what}, hang point ${o.at}`).toBeLessThanOrEqual(step(gradedSize(tree, o.at, kind.size, sizes)));
        }
      }
    }
    // The step down is asked for: some presses do end their first pass short.
    expect(short).toBeGreaterThan(0);
  });

  it('never hangs more than asked, never larger than graded, none touching and nothing in the way, on every tree', () => {
    for (const { tree, what, around } of cases) {
      for (const kinds of [[large], [medium], mixed]) {
        const { hung, presses } = pressToTheEnd(tree, around, kinds);
        for (const { asked, more } of presses) expect(more.length, what).toBeLessThanOrEqual(asked);
        expect(hung.length, what).toBeLessThanOrEqual(cat.ornamentMax);
        expect(new Set(hung.map((o) => o.at)).size, what).toBe(hung.length);
        for (const o of hung) {
          expect(sizes, what).toContain(o.size);
          expect(step(o.size), `${what}, hang point ${o.at}`).toBeLessThanOrEqual(step(gradedFor(tree, o, kinds)));
        }
        clear(tree, around, hung, what);
      }
    }
  });

  it('a smaller ornament is hung only where a size larger finds no room, and a press ends short only when the smallest finds none', () => {
    let stepped = 0;
    let twice = 0;
    let endedShort = 0;
    for (const { tree, what, around } of cases) {
      for (const kind of [large, medium]) {
        let hung: Ornament[] = [];
        for (;;) {
          const asked = fillCount(tree, hung, cat);
          if (asked === 0) break;
          const more = fillTree(tree, around, cat, hung, [kind], asked, seed);
          hung = [...hung, ...more].sort((a, b) => a.at - b.at);
          const below = more.filter((o) => o.size !== gradedSize(tree, o.at, kind.size, sizes));
          if (below.length) {
            stepped += 1;
            // The smallest size this press came down to. Every size above it was tried first and found no room:
            // no free point takes the graded size, nor the graded size capped at any step above the one reached.
            const reached = Math.min(...below.map((o) => step(o.size)));
            if (reached < sizes.length - 2) twice += 1;
            for (let cap = sizes.length - 1; cap > reached; cap -= 1) {
              expect(freeThatTake(tree, around, hung, kind, cap), `${what}: free points that take a ${sizes[cap]} one`).toEqual([]);
            }
          }
          if (more.length < asked) {
            endedShort += 1;
            expect(freeThatTake(tree, around, hung, kind, 0), `${what}: free points that take the smallest size`).toEqual([]);
            // Nothing is left for another press either.
            expect(fillTree(tree, around, cat, hung, [kind], fillCount(tree, hung, cat), seed), what).toEqual([]);
            break;
          }
        }
      }
    }
    expect(stepped).toBeGreaterThan(0);
    expect(twice).toBeGreaterThan(0);
    expect(endedShort).toBeGreaterThan(0);
  });

  it('finishes a tight tree the first pass alone leaves short, down to the smallest size, the same every time', () => {
    for (const around of [strandOnly(null), aroundFor(plainOn(aluminum6), seed)]) {
      const was = pressToTheEnd(aluminum6, around, [large], (t, a, _cat, o, k, n) => firstPass(t, a, o, k, n)).hung;
      const { hung } = pressToTheEnd(aluminum6, around, [large]);
      // MEASURED Dec 11, 2026: 120 and 116 before, with free points left that take a smaller ball; the most a tree may carry after.
      expect(was.length).toBeLessThan(cat.ornamentMax);
      expect(hung.length).toBe(cat.ornamentMax);
      const below = hung.filter((o) => o.size !== gradedSize(aluminum6, o.at, large.size, sizes));
      expect(below.length).toBe(hung.length - was.length);
      // Both steps are taken: a place graded Large carries a Medium ball somewhere and a Small one somewhere.
      const from = (o: Ornament): number => step(gradedSize(aluminum6, o.at, large.size, sizes)) - step(o.size);
      expect(below.some((o) => from(o) === 1)).toBe(true);
      expect(below.some((o) => from(o) === 2)).toBe(true);
      expect(pressToTheEnd(aluminum6, around, [large]).hung).toEqual(hung);
    }
  });

  it('the Ornaments step gets it through fillDesign', () => {
    const around = aroundFor(plainOn(aluminum6), seed);
    let design = plainOn(aluminum6);
    for (;;) {
      const next = fillDesign(design, aluminum6, around, cat, large, seed);
      if (next === design) break;
      design = next;
    }
    expect(design.ornaments).toEqual(pressToTheEnd(aluminum6, around, [large]).hung);
    expect(design.ornaments.length).toBe(cat.ornamentMax);
    expect(design.ornaments.some((o) => o.size === smallest)).toBe(true);
    clear(aluminum6, around, design.ornaments, 'filled by the step');
  });
});
