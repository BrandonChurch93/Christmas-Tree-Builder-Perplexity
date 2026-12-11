import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { EXACT } from '../src/core/exact';
import { MARK_BULBS, markBytes, markNumbers, marksApart, markText, mathsMarks, placeMarks, strandMark, type PlaceMarks } from '../src/scenes/fingerprint';
import { changeTree, strandOnly, trimCrossings, wireCrossings } from '../src/scenes/placing';
import { themeDesign } from '../src/scenes/themes';
import { aroundFor, treeOf } from '../src/scenes/trees';
import { windStrand } from '../src/world/lights/strand';
import { treeBytes } from '../src/world/tree/grow';
import { baseEdge, baseProfile, layNamedGarland, packGifts } from '../src/world/trim/standin';

const config = raw as unknown as Config;
const cat = config.catalogue;
const defaults = config.defaults;
const seed = config.seed;
const marks = placeMarks(cat, defaults, seed);
const copy = (m: PlaceMarks): PlaceMarks => JSON.parse(JSON.stringify(m)) as PlaceMarks;

describe('a mark', () => {
  it('is 16 hex digits and the same for the same numbers', () => {
    expect(markNumbers([1, 2, 3])).toMatch(/^[0-9a-f]{16}$/);
    expect(markNumbers([1, 2, 3])).toBe(markNumbers(new Float64Array([1, 2, 3])));
    expect(markText('Gold Star')).toBe(markText('Gold Star'));
    expect(markBytes(new Uint8Array([1, 2, 3]))).toBe(markBytes(new Uint8Array([1, 2, 3])));
  });

  it('changes with the last digit, the order, the count and the sign of zero', () => {
    const seen = new Set([
      markNumbers([]),
      markNumbers([0]),
      markNumbers([-0]),
      markNumbers([0, 0]),
      markNumbers([1]),
      markNumbers([1 + Number.EPSILON]),
      markNumbers([1, 2]),
      markNumbers([2, 1]),
      markNumbers([0.1 + 0.2]),
      markNumbers([0.3]),
      markNumbers([NaN]),
      markNumbers([Infinity]),
    ]);
    expect(seen.size).toBe(12);
    expect(markText('ab')).not.toBe(markText('ba'));
    expect(markText('a')).not.toBe(markText('A'));
    expect(markText('\u0100')).not.toBe(markText('\u0001'));
    // 'A' is 0x0041 and the letter 0x0141 has the same low half: both halves of a letter are read.
    expect(markText('A')).not.toBe(markText('\u0141'));
    expect(markBytes(new Uint8Array([1, 2]))).not.toBe(markBytes(new Uint8Array([2, 1])));
    expect(markBytes(new Uint8Array([0]))).not.toBe(markBytes(new Uint8Array([0, 0])));
  });
});

describe('the marks of everything that decides a place', () => {
  it('cover the eight trees and a strand on each', () => {
    const names = cat.species.flatMap((s) => cat.heightsFt.map((h) => `${s.id}-${h}`));
    expect(names.length).toBe(8);
    expect(Object.keys(marks.trees)).toEqual(names);
    expect(Object.keys(marks.strands)).toEqual(names);
    for (const s of cat.species) {
      for (const h of cat.heightsFt) {
        const tree = treeOf(s.id, h, seed);
        expect(marks.trees[`${s.id}-${h}`]!.hangs, `${s.id} ${h}`).toBe(tree.hangCount);
        // The marks are of the whole tree and of a whole strand of MARK_BULBS bulbs on that tree, not of a part.
        expect(marks.trees[`${s.id}-${h}`]!.mark, `${s.id} ${h}`).toBe(markBytes(treeBytes(tree)));
        expect(marks.strands[`${s.id}-${h}`], `${s.id} ${h}`).toBe(strandMark(windStrand(tree, MARK_BULBS, seed)));
      }
    }
    // Eight different trees, eight different strands.
    expect(new Set(Object.values(marks.trees).map((t) => t.mark)).size).toBe(8);
    expect(new Set(Object.values(marks.strands)).size).toBe(8);
    expect(MARK_BULBS).toBeGreaterThanOrEqual(100);
  });

  it('carry a mark for each of the eleven exact functions', () => {
    expect(Object.keys(marks.maths).sort()).toEqual(Object.keys(EXACT).sort());
    expect(Object.keys(marks.maths).length).toBe(11);
    expect(marks.maths).toEqual(mathsMarks());
  });

  it('cover the six themes: the tree, every hang point, the kinds, the garland and the gifts', () => {
    expect(Object.keys(marks.themes)).toEqual(cat.themes.map((t) => t.id));
    for (const t of cat.themes) {
      const m = marks.themes[t.id]!;
      const d = themeDesign(t.id, cat, defaults, seed);
      expect(m.tree, t.id).toBe(`${d.species}-${d.heightFt}`);
      expect(m.at, t.id).toEqual(d.ornaments.map((o) => o.at));
      expect(m.at.length, t.id).toBe(t.ornaments);
      expect(m.garland === null, t.id).toBe(d.garland === null);
      expect(m.kinds, t.id).toMatch(/^[0-9a-f]{16}$/);
      expect(m.gifts, t.id).toMatch(/^[0-9a-f]{16}$/);
      // Each mark is of the whole thing on the theme's own tree: every field of every ornament, every number of
      // the laid garland, and where each gift stands, its turn and its three sizes.
      const tree = treeOf(d.species, d.heightFt, seed);
      expect(m.kinds, t.id).toBe(markText(d.ornaments.map((o) => [o.design, o.finish, o.colour, o.size].join('|')).join(';')));
      if (d.garland) expect(m.garland, t.id).toBe(markNumbers(layNamedGarland(tree, d.garland, d.drape, d.rows).pieces));
      const gifts = packGifts(tree, baseEdge(baseProfile(d.base, tree)), d.gifts, seed);
      expect(gifts.length, t.id).toBe(d.gifts);
      expect(m.gifts, t.id).toBe(markNumbers(gifts.flatMap((g) => [g.x, g.z, g.turn, g.width, g.depth, g.height])));
    }
    // Two themes on other trees do not share a garland; no two themes hang the same kinds.
    expect(new Set(Object.values(marks.themes).map((m) => m.kinds)).size).toBe(cat.themes.length);
  });

  it('cover the first view moved to each of the seven other trees, every ornament kept', () => {
    const first = themeDesign(defaults.theme, cat, defaults, seed);
    const names = Object.keys(marks.trees).filter((n) => n !== `${first.species}-${first.heightFt}`);
    expect(Object.keys(marks.moves)).toEqual(names);
    expect(names.length).toBe(7);
    for (const n of names) {
      const at = marks.moves[n]!;
      expect(at.length, n).toBe(first.ornaments.length);
      expect(new Set(at).size, n).toBe(at.length);
      for (const p of at) expect(p >= 0 && p < marks.trees[n]!.hangs, `${n} ${p}`).toBe(true);
    }
  });

  it('move the first view with what stands round each tree asked, so no ornament lands on its wire or its trimmings', () => {
    const first = themeDesign(defaults.theme, cat, defaults, seed);
    const from = treeOf(first.species, first.heightFt, seed);
    let apartFromNoWire = 0;
    let apartFromNoTrim = 0;
    for (const s of cat.species) {
      for (const h of cat.heightsFt) {
        if (s.id === first.species && h === first.heightFt) continue;
        const tree = treeOf(s.id, h, seed);
        const around = aroundFor({ ...first, species: s.id, heightFt: h }, seed);
        const strand = around.strand;
        const moved = changeTree(first, from, tree, around, cat).design.ornaments;
        expect(marks.moves[`${s.id}-${h}`], `${s.id} ${h}`).toEqual(moved.map((o) => o.at));
        expect(wireCrossings(tree, strand, cat, moved), `${s.id} ${h}`).toEqual([]);
        expect(trimCrossings(tree, around, cat, moved), `${s.id} ${h}`).toEqual([]);
        if (changeTree(first, from, tree, { ...around, strand: null }, cat).design.ornaments.some((o, i) => o.at !== moved[i]?.at)) apartFromNoWire += 1;
        if (changeTree(first, from, tree, strandOnly(strand), cat).design.ornaments.some((o, i) => o.at !== moved[i]?.at)) apartFromNoTrim += 1;
      }
    }
    // The wire is asked: on some tree the move lands elsewhere than it would with no wire in the way.
    expect(apartFromNoWire).toBeGreaterThan(0);
    // So are the base, the gifts and the garland.
    expect(apartFromNoTrim).toBeGreaterThan(0);
  });

  it("cover the whole of a strand's wire and every bulb: one number changed anywhere changes the mark", () => {
    const strand = windStrand(treeOf('fraser', 7.5, seed), MARK_BULBS, seed);
    const mark = strandMark(strand);
    expect(strandMark({ bulbs: strand.bulbs, wire: strand.wire })).toBe(mark);
    expect(strand.wire.length).toBeGreaterThan(4);
    for (const i of [0, 1, 2, 3, strand.wire.length - 2, strand.wire.length - 1]) {
      const wire = strand.wire.slice();
      wire[i] = wire[i]! + 1;
      expect(strandMark({ bulbs: strand.bulbs, wire }), `wire number ${i}`).not.toBe(mark);
    }
    for (const i of [0, strand.bulbs.length - 1]) {
      const bulbs = strand.bulbs.slice();
      bulbs[i] = bulbs[i]! + 1;
      expect(strandMark({ bulbs, wire: strand.wire }), `bulb number ${i}`).not.toBe(mark);
    }
  });

  it('are the same twice, and others for another seed', () => {
    expect(placeMarks(cat, defaults, seed)).toEqual(marks);
    const other = placeMarks(cat, defaults, seed + 1);
    expect(other.maths).toEqual(marks.maths);
    const apart = marksApart(marks, other);
    for (const name of Object.keys(marks.trees)) expect(apart, name).toContain(`trees.${name}`);
    for (const name of Object.keys(marks.strands)) expect(apart, name).toContain(`strands.${name}`);
  });
});

describe('telling two machines apart', () => {
  it('finds nothing between equal marks', () => {
    expect(marksApart(marks, copy(marks))).toEqual([]);
  });

  it('names each place where they differ', () => {
    const b = copy(marks);
    b.themes.classic!.at[5] = b.themes.classic!.at[5]! + 1;
    b.trees['noble-6']!.mark = '0000000000000000';
    b.strands['spruce-7.5'] = 'ffffffffffffffff';
    b.maths.atan2 = '0123456789abcdef';
    b.moves['aluminum-6']!.reverse();
    b.themes.white!.gifts = 'x';
    expect(marksApart(marks, b)).toEqual(['maths.atan2', 'moves.aluminum-6', 'strands.spruce-7.5', 'themes.classic', 'themes.white', 'trees.noble-6']);
    expect(marksApart(b, marks)).toEqual(marksApart(marks, b));
  });

  it('counts a mark only one of them has as a difference', () => {
    const b = copy(marks);
    delete b.trees['fraser-6'];
    delete (b as Partial<PlaceMarks>).moves;
    (b as unknown as Record<string, unknown>).extra = { thing: 1 };
    const apart = marksApart(marks, b);
    expect(apart).toContain('trees.fraser-6');
    expect(apart).toContain('extra.thing');
    for (const name of Object.keys(marks.moves)) expect(apart).toContain(`moves.${name}`);
    expect(apart.length).toBe(2 + Object.keys(marks.moves).length);
  });
});
