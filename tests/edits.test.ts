import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { listsOf, repairDesign, sameDesign, type Design } from '../src/app/design';
import { createDesignStore } from '../src/app/history';
import { editDesign } from '../src/scenes/edits';
import { changeTree, fillDesign, settleDesign, touchingPairs, trimCrossings, trunkCrossings, wireCrossings } from '../src/scenes/placing';
import { firstView, themeDesign } from '../src/scenes/themes';
import { aroundFor, hangLookup, treeOf } from '../src/scenes/trees';

const config = raw as unknown as Config;
const cat = config.catalogue;
const defaults = config.defaults;
const seed = config.seed;
const L = listsOf(cat);
const first = firstView(cat, defaults, seed);
const themes = L.themes.map((id) => themeDesign(id, cat, defaults, seed));
const everyTree = L.species.flatMap((species) => L.heights.map((heightFt) => ({ species, heightFt })));
const name = (d: Pick<Design, 'species' | 'heightFt'>): string => `${d.species} ${d.heightFt} ft`;

/** Hung by the rule on its own tree: none touching, none in the way of what stands round it, each on a place of its own. */
const wellHung = (d: Design, what: string): void => {
  const tree = treeOf(d.species, d.heightFt, seed);
  const around = aroundFor(d, seed);
  expect(touchingPairs(tree, cat, d.ornaments), `${what}: touching`).toEqual([]);
  expect(trimCrossings(tree, around, cat, d.ornaments), `${what}: trimmings`).toEqual([]);
  expect(wireCrossings(tree, around.strand, cat, d.ornaments), `${what}: wire`).toEqual([]);
  expect(trunkCrossings(tree, cat, d.ornaments), `${what}: trunk`).toEqual([]);
  const places = d.ornaments.map((o) => o.at);
  expect(new Set(places).size, `${what}: one to a place`).toBe(places.length);
  expect(places, `${what}: in order`).toEqual([...places].sort((a, b) => a - b));
  expect(Math.max(-1, ...places), `${what}: on the tree`).toBeLessThan(tree.hangCount);
};

/** A tree pressed full with one kind, so there is little room left to give. */
const crowded = (d: Design): Design => {
  let out: Design = { ...d, ornaments: [] };
  const kind = { design: L.designs[0]!, finish: L.finishes[0]!, colour: L.colours[0]!, size: L.sizes[L.sizes.length - 1]! };
  for (let press = 0; press < 20; press += 1) {
    const more = fillDesign(out, treeOf(out.species, out.heightFt, seed), aroundFor(out, seed), cat, kind, seed);
    if (more === out) break;
    out = more;
  }
  return out;
};

describe('an edit that changes the tree', () => {
  it('hangs each ornament where it hung, as the re-fit gives it, for every theme on every other tree', () => {
    for (const d of themes) {
      const from = treeOf(d.species, d.heightFt, seed);
      for (const t of everyTree) {
        if (t.species === d.species && t.heightFt === d.heightFt) continue;
        const what = `${name(d)} to ${name(t)}`;
        const out = editDesign(d, t, cat, defaults, seed);
        const want = changeTree({ ...d, ...t }, from, treeOf(t.species, t.heightFt, seed), aroundFor({ ...d, ...t }, seed), cat);
        expect(out, what).toEqual(want);
        expect(out.design.species, what).toBe(t.species);
        expect(out.design.heightFt, what).toBe(t.heightFt);
        expect(out.design.ornaments.length + out.left, `${what}: none dropped without a count`).toBe(d.ornaments.length);
        wellHung(out.design, what);
        // Everything but the tree and what hangs on it is carried over untouched.
        expect({ ...out.design, species: d.species, heightFt: d.heightFt, ornaments: [] }, what).toEqual({ ...d, ornaments: [] });
      }
    }
  });

  it('changes the species alone, the height alone, or both', () => {
    expect(editDesign(first, { species: 'noble' }, cat, defaults, seed).design).toMatchObject({ species: 'noble', heightFt: first.heightFt });
    expect(editDesign(first, { heightFt: 6 }, cat, defaults, seed).design).toMatchObject({ species: first.species, heightFt: 6 });
    expect(editDesign(first, { species: 'spruce', heightFt: 6 }, cat, defaults, seed).design).toMatchObject({ species: 'spruce', heightFt: 6 });
  });

  it('does not go by hang point number, as the repair of a link does', () => {
    let differ = 0;
    for (const t of everyTree) {
      if (t.species === first.species && t.heightFt === first.heightFt) continue;
      const byPlace = editDesign(first, t, cat, defaults, seed).design.ornaments.map((o) => o.at);
      const read = repairDesign({ ...first, ...t }, cat, defaults, hangLookup(seed));
      const byNumber = settleDesign(read, treeOf(t.species, t.heightFt, seed), aroundFor(read, seed), cat).design.ornaments.map((o) => o.at);
      if (JSON.stringify(byPlace) !== JSON.stringify(byNumber)) differ += 1;
    }
    expect(differ).toBe(everyTree.length - 1);
  });

  it('carries the other fields of the same edit to the new tree', () => {
    const out = editDesign(first, { species: 'noble', base: 'Wood Crate', gifts: cat.gifts.max, room: 'cabin' }, cat, defaults, seed);
    expect(out.design).toMatchObject({ species: 'noble', base: 'Wood Crate', gifts: cat.gifts.max, room: 'cabin' });
    wellHung(out.design, 'noble with a crate');
  });
});

describe('an edit that changes what stands round the same tree', () => {
  const edits: { what: string; edit: Partial<Design> }[] = [
    { what: 'the most lights', edit: { lights: cat.lightAmount.max } },
    { what: 'the fewest lights', edit: { lights: cat.lightAmount.min } },
    { what: 'a wood crate', edit: { base: 'Wood Crate' } },
    { what: 'the most gifts', edit: { gifts: cat.gifts.max } },
    { what: 'tinsel in the most rows', edit: { garland: 'Tinsel', drape: L.drapes[0]!, rows: cat.garlandRows.max } },
    { what: 'another drape', edit: { garland: 'Wood Beads', drape: L.drapes[L.drapes.length - 1]! } },
  ];

  it('passes the ornaments through the rule again, as settling the edited design gives it', () => {
    for (const d of themes) {
      const tree = treeOf(d.species, d.heightFt, seed);
      for (const { what, edit } of edits) {
        const label = `${name(d)}, ${what}`;
        const out = editDesign(d, edit, cat, defaults, seed);
        const next = { ...d, ...edit } as Design;
        expect(out, label).toEqual(settleDesign(next, tree, aroundFor(next, seed), cat));
        expect(out.design.ornaments.length + out.left, label).toBe(d.ornaments.length);
        wellHung(out.design, label);
      }
    }
  });

  it('moves ornaments out of the way on a crowded tree, and says how many', () => {
    const full = crowded({ ...first, garland: null, gifts: cat.gifts.min, lights: cat.lightAmount.min });
    expect(full.ornaments.length).toBeGreaterThan(100);
    wellHung(full, 'crowded');
    let changed = 0;
    for (const { what, edit } of edits) {
      const out = editDesign(full, edit, cat, defaults, seed);
      wellHung(out.design, `crowded, ${what}`);
      expect(out.design.ornaments.length + out.left, what).toBe(full.ornaments.length);
      if (out.moved + out.shrunk + out.left > 0) changed += 1;
    }
    expect(changed).toBeGreaterThanOrEqual(3);
  });
});

describe('any other edit', () => {
  it('leaves the ornaments exactly as they hang', () => {
    const edit: Partial<Design> = { room: 'cabin', lightColour: 'multi', snow: L.snow[L.snow.length - 1]!, topper: L.toppers[1]!, lamps: 20, motion: L.motions[1]!, paper: L.papers[1]! };
    const out = editDesign(first, edit, cat, defaults, seed);
    expect(out.design.ornaments).toBe(first.ornaments);
    expect(out).toMatchObject({ moved: 0, shrunk: 0, left: 0 });
    expect(out.design).toEqual({ ...first, ...edit });
  });

  it('gives back an equal design for an edit that changes nothing', () => {
    const out = editDesign(first, { species: first.species, heightFt: first.heightFt, base: first.base }, cat, defaults, seed);
    expect(out.design).toEqual(first);
    expect(out.design.ornaments).toBe(first.ornaments);
  });

  it('leaves a field as it was when the catalogue does not know the value, and clamps a count', () => {
    const noble = editDesign(first, { species: 'noble', heightFt: 6, room: 'cabin' }, cat, defaults, seed).design;
    expect(noble).toMatchObject({ species: 'noble', heightFt: 6, room: 'cabin' });
    const bad = editDesign(noble, { species: 'oak', heightFt: 9, room: 'attic', garland: 'Rope', customLight: 'red', topperGlow: 'yes' as never, lights: Number.NaN }, cat, defaults, seed);
    expect(bad.design).toEqual(noble);
    expect(editDesign(noble, { gifts: 99, rows: -4, lamps: 250, customLight: '#a1b2c3' }, cat, defaults, seed).design).toMatchObject({
      gifts: cat.gifts.max,
      rows: cat.garlandRows.min,
      lamps: 100,
      customLight: '#A1B2C3',
    });
    expect(editDesign(noble, { garland: null }, cat, defaults, seed).design.garland).toBeNull();
  });

  it('does not read ornaments handed in with an edit, and does not change the design it was given', () => {
    const before = JSON.stringify(first);
    const out = editDesign(first, { species: 'noble', ornaments: [] } as never, cat, defaults, seed);
    expect(out.design.ornaments.length + out.left).toBe(first.ornaments.length);
    expect(out.design.ornaments.length).toBeGreaterThan(0);
    expect(JSON.stringify(first)).toBe(before);
  });
});

describe('an edit made through the one function that records undo', () => {
  it('re-fits on a change of tree, and undo and redo return the same designs', () => {
    const store = createDesignStore(first, { catalogue: cat, defaults, hang: hangLookup(seed) });
    const start = store.get();
    const steps: Partial<Design>[] = [{ heightFt: 6 }, { species: 'aluminum' }, { base: 'Wood Crate' }, { species: 'spruce', heightFt: 7.5 }, { room: 'studio' }];
    const seen: Design[] = [start];
    for (const edit of steps) {
      const want = editDesign(store.get(), edit, cat, defaults, seed).design;
      expect(store.change((d) => editDesign(d, edit, cat, defaults, seed).design)).toBe(true);
      // The store's own repair finds nothing to put right in a design the edit has hung.
      expect(store.get()).toEqual(want);
      wellHung(store.get(), JSON.stringify(edit));
      seen.push(store.get());
    }
    for (let i = seen.length - 2; i >= 0; i -= 1) {
      expect(store.undo()).toBe(true);
      expect(sameDesign(store.get(), seen[i]!, cat)).toBe(true);
      expect(store.get()).toEqual(seen[i]);
    }
    expect(store.undo()).toBe(false);
    for (let i = 1; i < seen.length; i += 1) {
      expect(store.redo()).toBe(true);
      expect(store.get()).toEqual(seen[i]);
    }
    expect(seen[1]!.heightFt).toBe(6);
    expect(seen[seen.length - 1]).toMatchObject({ species: 'spruce', heightFt: 7.5, base: 'Wood Crate', room: 'studio' });
  });
});
