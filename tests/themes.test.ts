import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { decodeDesign, designFromTheme, encodeDesign, listsOf, repairDesign, sameDesign } from '../src/app/design';
import { hangPoint } from '../src/world/tree/grow';
import { fillTree, gradedSize, settleDesign, strandOnly, touchingPairs, trimCrossings, wireCrossings } from '../src/scenes/placing';
import { firstView, THEME_KINDS, themeDesign, themeKinds } from '../src/scenes/themes';
import { aroundFor, hangLookup, strandFor, treeOf } from '../src/scenes/trees';

const config = raw as unknown as Config;
const cat = config.catalogue;
const defaults = config.defaults;
const seed = config.seed;
const L = listsOf(cat);

describe("a theme's own ornaments", () => {
  it('lists kinds for every theme of the catalogue and for no other, and names only catalogue items', () => {
    expect(Object.keys(THEME_KINDS).sort()).toEqual(cat.themes.map((t) => t.id).sort());
    for (const theme of cat.themes) {
      const kinds = themeKinds(theme.id, defaults);
      expect(kinds.length, theme.id).toBeGreaterThanOrEqual(3);
      for (const k of kinds) {
        expect(L.designs, `${theme.id} ${k.design}`).toContain(k.design);
        expect(L.finishes, `${theme.id} ${k.finish}`).toContain(k.finish);
        expect(L.colours, `${theme.id} ${k.colour}`).toContain(k.colour);
        expect(L.sizes, `${theme.id} ${k.size}`).toContain(k.size);
      }
      // No kind is listed twice: each takes its own turn on the tree.
      expect(new Set(kinds.map((k) => `${k.design}|${k.finish}|${k.colour}|${k.size}`)).size, theme.id).toBe(kinds.length);
    }
  });

  it("asks classic's five kinds Large: the Matte Satin and the Ribbed Mirror in Champagne, not Gold (row 159)", () => {
    expect(THEME_KINDS.classic.map((k) => `${k.size} ${k.design} ${k.finish} ${k.colour}`)).toEqual([
      'Large Mercury Mirror Red',
      'Large Matte Satin Champagne',
      'Large Ribbed Mirror Champagne',
      'Large Quilted Glitter Red',
      'Large Teardrop Mirror Champagne',
    ]);
    expect(THEME_KINDS.classic.some((k) => k.colour === 'Gold')).toBe(false);
  });

  it('gives a theme the catalogue does not list the kinds of the default theme', () => {
    expect(themeKinds('no such theme', defaults)).toBe(THEME_KINDS[defaults.theme]);
  });
});

describe('a theme as a whole design', () => {
  it("hangs exactly the theme's count on the theme's own tree, none touching, none in the way of its wire, in order of hang point", () => {
    for (const theme of cat.themes) {
      const d = themeDesign(theme.id, cat, defaults, seed);
      const tree = treeOf(theme.species, theme.heightFt, seed);
      expect({ ...d, ornaments: [] }, theme.id).toEqual(designFromTheme(theme.id, cat, defaults));
      expect(d.ornaments.length, theme.id).toBe(theme.ornaments);
      expect(touchingPairs(tree, cat, d.ornaments), theme.id).toEqual([]);
      expect(wireCrossings(tree, strandFor(d, seed), cat, d.ornaments), theme.id).toEqual([]);
      const places = d.ornaments.map((o) => o.at);
      expect(places, theme.id).toEqual([...places].sort((a, b) => a - b));
      expect(new Set(places).size, theme.id).toBe(places.length);
      expect(Math.min(...places), theme.id).toBeGreaterThanOrEqual(0);
      expect(Math.max(...places), theme.id).toBeLessThan(tree.hangCount);
    }
  });

  it("hangs only the theme's kinds, each its fair share, in the sizes the fill grades from each kind's own, with the larger ones lower", () => {
    for (const theme of cat.themes) {
      const d = themeDesign(theme.id, cat, defaults, seed);
      const tree = treeOf(theme.species, theme.heightFt, seed);
      const kinds = themeKinds(theme.id, defaults);
      const share = new Map<string, number>(kinds.map((k) => [`${k.design}|${k.finish}|${k.colour}`, 0]));
      for (const o of d.ornaments) {
        const key = `${o.design}|${o.finish}|${o.colour}`;
        expect(share.has(key), `${theme.id} ${key}`).toBe(true);
        share.set(key, share.get(key)! + 1);
      }
      for (const [key, n] of share) {
        expect(n, `${theme.id} ${key}`).toBeGreaterThanOrEqual(Math.floor(theme.ornaments / kinds.length));
        expect(n, `${theme.id} ${key}`).toBeLessThanOrEqual(Math.ceil(theme.ornaments / kinds.length));
      }
      // What the fill hangs for a kind's chosen size (gradedSize, src/scenes/placing.ts): one size larger on the lowest
      // third of the hang points, one smaller on the highest third, the chosen size between, and no size the catalogue
      // does not hold. A tight tree may finish a size or two smaller, never larger. So a theme of Medium kinds wears
      // all three sizes and a theme of Large kinds wears Large and Medium alone.
      const sizes = cat.ornamentSizes;
      const wanted = new Set<string>();
      for (const o of d.ornaments) {
        const graded = kinds.filter((k) => k.design === o.design && k.finish === o.finish && k.colour === o.colour).map((k) => gradedSize(tree, o.at, k.size, sizes));
        for (const g of graded) wanted.add(g);
        expect(sizes, `${theme.id} ${o.size}`).toContain(o.size);
        expect(graded.some((g) => sizes.indexOf(o.size) <= sizes.indexOf(g)), `${theme.id} ${o.design} ${o.size} at ${o.at}`).toBe(true);
      }
      const worn = sizes.filter((size) => d.ornaments.some((o) => o.size === size));
      // Every size the grading asks for on this tree is worn, and more than one is.
      for (const size of wanted) expect(worn, `${theme.id} ${size}`).toContain(size);
      expect(worn.length, theme.id).toBeGreaterThanOrEqual(2);
      const heightOf = (size: string): number => {
        const of = d.ornaments.filter((o) => o.size === size);
        return of.reduce((sum, o) => sum + hangPoint(tree, o.at).y, 0) / of.length;
      };
      // `sizes` runs from small to large: each size worn hangs higher, in the mean, than the next larger one worn.
      for (let i = 1; i < worn.length; i += 1) expect(heightOf(worn[i]!), `${theme.id} ${worn[i]} under ${worn[i - 1]}`).toBeLessThan(heightOf(worn[i - 1]!));
    }
  });

  it('is the same design every time, and another seed hangs it elsewhere', () => {
    for (const theme of cat.themes) {
      const a = themeDesign(theme.id, cat, defaults, seed);
      const b = themeDesign(theme.id, cat, defaults, seed);
      expect(b, theme.id).toEqual(a);
      const other = themeDesign(theme.id, cat, defaults, seed + 1);
      expect(other.ornaments.length, theme.id).toBe(theme.ornaments);
      expect(other.ornaments.map((o) => o.at), theme.id).not.toEqual(a.ornaments.map((o) => o.at));
    }
  });

  it("begins each theme's fill where the project seed says, as the fill rule itself does", () => {
    for (const theme of cat.themes) {
      const design = themeDesign(theme.id, cat, defaults, seed);
      const tree = treeOf(design.species, design.heightFt, seed);
      expect(design.ornaments, theme.id).toEqual(fillTree(tree, aroundFor(design, seed), cat, [], themeKinds(theme.id, defaults), theme.ornaments, seed));
    }
  });

  it('hangs every theme to its count clear of its own base, gifts and garland, and some theme elsewhere than with them unasked', () => {
    const apart: string[] = [];
    for (const theme of cat.themes) {
      const design = themeDesign(theme.id, cat, defaults, seed);
      const tree = treeOf(design.species, design.heightFt, seed);
      const around = aroundFor(design, seed);
      expect(design.ornaments.length, theme.id).toBe(theme.ornaments);
      expect(trimCrossings(tree, around, cat, design.ornaments), theme.id).toEqual([]);
      expect(wireCrossings(tree, around.strand, cat, design.ornaments), theme.id).toEqual([]);
      expect(touchingPairs(tree, cat, design.ornaments), theme.id).toEqual([]);
      // The same fill with only the wire asked: where it would hang something on the trimmings, the rule changed the theme.
      const unasked = fillTree(tree, strandOnly(around.strand), cat, [], themeKinds(theme.id, defaults), theme.ornaments, seed);
      if (trimCrossings(tree, around, cat, unasked).length > 0) apart.push(theme.id);
    }
    expect(apart.length).toBeGreaterThan(0);
  });

  it('survives its share code, its repair and the placing rule unchanged', () => {
    const hang = hangLookup(seed);
    for (const theme of cat.themes) {
      const d = themeDesign(theme.id, cat, defaults, seed);
      const back = decodeDesign(encodeDesign(d, cat), cat, defaults, hang);
      expect(back, theme.id).not.toBeNull();
      expect(sameDesign(back!, d, cat), theme.id).toBe(true);
      expect(repairDesign(d, cat, defaults, hang), theme.id).toEqual(d);
      const settled = settleDesign(d, treeOf(d.species, d.heightFt, seed), aroundFor(d, seed), cat);
      expect(settled.design, theme.id).toBe(d);
      expect([settled.moved, settled.shrunk, settled.left], theme.id).toEqual([0, 0, 0]);
    }
  });

  it('shows the default theme for a theme the catalogue does not list', () => {
    expect(themeDesign('no such theme', cat, defaults, seed)).toEqual(themeDesign(defaults.theme, cat, defaults, seed));
  });

  it('opens the first view on the default theme, dressed', () => {
    const first = firstView(cat, defaults, seed);
    const theme = cat.themes.find((t) => t.id === defaults.theme)!;
    expect(first).toEqual(themeDesign(defaults.theme, cat, defaults, seed));
    expect(first.species).toBe(defaults.species);
    expect(first.heightFt).toBe(defaults.heightFt);
    expect(first.room).toBe(defaults.room);
    expect(first.ornaments.length).toBe(theme.ornaments);
    expect(first.ornaments.length).toBeGreaterThan(0);
  });
});
