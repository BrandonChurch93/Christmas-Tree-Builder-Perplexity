// Ornaments keep clear of the base, the gifts and the garland of their own design (kit/02-SUBJECT.md, Fit rules):
// every function of the placing rule that decides a place asks the bundle of what stands round the tree.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { firstDesign, type Design, type Ornament } from '../src/app/design';
import type { GrownTree } from '../src/world/tree/grow';
import {
  ORNAMENT_GAP, changeTree, copyOrnament, fillCount, fillDesign, fillTree, fitsAt, hangAll, inTheWay, moveOrnament, nearestFit, onTrim, onTrunk,
  onWire, placeOrnament, settleDesign, spaceOf, strandOnly, touchingPairs, trimCrossings, trunkCrossings, wireCrossings, type Around, type Kind,
} from '../src/scenes/placing';
import { themeDesign } from '../src/scenes/themes';
import { aroundFor, treeOf } from '../src/scenes/trees';
import { baseNear, giftsNear } from '../src/world/trim/standin';

const config = raw as unknown as Config;
const cat = config.catalogue;
const defaults = config.defaults;
const seed = config.seed;
const trees: GrownTree[] = cat.species.flatMap((s) => cat.heightsFt.map((h) => treeOf(s.id, h, seed)));
const name = (t: GrownTree): string => `${t.species} ${t.heightFt} ft`;
const ball = (size: string): Kind => ({ design: 'Mercury', finish: 'Mirror', colour: 'Red', size });
const large = ball('Large');
const medium = ball('Medium');
/** A tree dressed as fully as the catalogue allows: the crate, the most gifts, the widest ribbon in the fullest drape and rows. */
const dressedOn = (tree: GrownTree): Design => ({
  ...firstDesign(cat, defaults),
  species: tree.species,
  heightFt: tree.heightFt,
  base: 'Wood Crate',
  gifts: cat.gifts.max,
  garland: 'Velvet Ribbon',
  drape: 'Cascade',
  rows: cat.garlandRows.max,
  ornaments: [],
});
const cases = trees.map((tree) => {
  const design = dressedOn(tree);
  return { tree, design, around: aroundFor(design, seed) };
});
/** The places the trimmings alone close to a kind: the wire and the trunk leave them free. */
const closedByTrimOnly = (tree: GrownTree, around: Around, kind: Kind): number[] => {
  const out: number[] = [];
  for (let at = 0; at < tree.hangCount; at += 1) {
    const o = { ...kind, at };
    if (onTrim(tree, around, cat, o) && !onWire(tree, around.strand, cat, o) && !onTrunk(tree, cat, o)) out.push(at);
  }
  return out;
};
const clear = (tree: GrownTree, around: Around, ornaments: readonly Ornament[], what: string): void => {
  expect(trimCrossings(tree, around, cat, ornaments), `${what}: trimmings`).toEqual([]);
  expect(wireCrossings(tree, around.strand, cat, ornaments), `${what}: wire`).toEqual([]);
  expect(trunkCrossings(tree, cat, ornaments), `${what}: trunk`).toEqual([]);
  expect(touchingPairs(tree, cat, ornaments), `${what}: touching`).toEqual([]);
};

/**
 * The places of a set whose ornament comes near the base or a gift at some turn of the tree, walked turn by turn with
 * the measures of one turn: the tree turns on its stand with what hangs on it, and the base and the gifts stay.
 */
const nearAtSomeTurn = (tree: GrownTree, around: Around, ornaments: readonly Ornament[], steps = 720): number[] => {
  const out: number[] = [];
  for (const o of ornaments) {
    const room = spaceOf(tree, o, cat);
    for (let k = 0; k < steps; k += 1) {
      const turn = (k * 2 * Math.PI) / steps;
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      const turned = { ...room, x: room.x * c + room.z * s, z: room.z * c - room.x * s };
      if ((around.base !== null && baseNear(around.base, turned, ORNAMENT_GAP)) || giftsNear(around.gifts, turned, ORNAMENT_GAP)) {
        out.push(o.at);
        break;
      }
    }
  }
  return out;
};

describe('ornaments keep clear of the base, the gifts and the garland', () => {
  it('a fully dressed tree closes places the wire and the trunk leave free, on every tree', () => {
    for (const { tree, around } of cases) expect(closedByTrimOnly(tree, around, large).length, name(tree)).toBeGreaterThan(0);
  });

  it('one question covers the wire, the trunk and the trimmings, for every place of every tree', () => {
    for (const { tree, around } of cases) {
      for (const kind of [ball('Small'), large]) {
        for (let at = 0; at < tree.hangCount; at += 1) {
          const o = { ...kind, at };
          const want = onWire(tree, around.strand, cat, o) || onTrunk(tree, cat, o) || onTrim(tree, around, cat, o);
          if (inTheWay(tree, around, cat, o) !== want) throw new Error(`${name(tree)}, ${kind.size}, place ${at}`);
          if (fitsAt(tree, around, cat, [], o) === want) throw new Error(`fits: ${name(tree)}, ${kind.size}, place ${at}`);
        }
      }
    }
  });

  it('a fill hangs its whole batch with nothing in the way, where the same fill with the trimmings unasked would not', () => {
    const apart: string[] = [];
    for (const { tree, around } of cases) {
      const count = fillCount(tree, [], cat);
      const hung = fillTree(tree, around, cat, [], [medium], count, seed);
      expect(hung.length, name(tree)).toBe(count);
      clear(tree, around, hung, name(tree));
      const unasked = fillTree(tree, strandOnly(around.strand), cat, [], [medium], count, seed);
      if (trimCrossings(tree, around, cat, unasked).length > 0) apart.push(name(tree));
    }
    expect(apart.length).toBe(cases.length);
  });

  it('place, move and copy go to the nearest place the trimmings leave free', () => {
    for (const { tree, design, around } of cases) {
      const c = closedByTrimOnly(tree, around, large)[0]!;
      // With only the wire asked the ornament would hang on the closed place itself.
      expect(placeOrnament(design, tree, strandOnly(around.strand), cat, c, large).at, name(tree)).toBe(c);
      const placed = placeOrnament(design, tree, around, cat, c, large);
      expect(placed.at, name(tree)).toBeGreaterThanOrEqual(0);
      expect(placed.at, name(tree)).not.toBe(c);
      expect(placed.at, name(tree)).toBe(nearestFit(tree, around, cat, [], c, large));
      clear(tree, around, placed.design.ornaments, `${name(tree)}, placed`);
      // An ornament hung far off and moved to the closed place lands where the placed one did.
      const far = nearestFit(tree, around, cat, [], (c + Math.floor(tree.hangCount / 2)) % tree.hangCount, large);
      const one = placeOrnament(design, tree, around, cat, far, large);
      expect(one.at, name(tree)).toBe(far);
      const moved = moveOrnament(one.design, tree, around, cat, far, c);
      expect(moved.at, name(tree)).toBe(placed.at);
      clear(tree, around, moved.design.ornaments, `${name(tree)}, moved`);
      // A copy hangs beside the first, clear of everything.
      const copy = copyOrnament(placed.design, tree, around, cat, placed.at);
      expect(copy.at, name(tree)).toBeGreaterThanOrEqual(0);
      expect(copy.at, name(tree)).not.toBe(placed.at);
      expect(copy.design.ornaments.length, name(tree)).toBe(2);
      clear(tree, around, copy.design.ornaments, `${name(tree)}, copied`);
    }
  });

  it('a copy never lands on a place the trimmings close, even where that is the nearest free place', () => {
    let found = 0;
    for (const { tree, design, around } of cases) {
      const wireOnly = strandOnly(around.strand);
      for (let a = 0; a < tree.hangCount; a += 1) {
        if (inTheWay(tree, around, cat, { ...large, at: a })) continue;
        const one = placeOrnament(design, tree, around, cat, a, large);
        // Where the copy would go with only the wire asked: looked for is a place the trimmings close.
        const unasked = nearestFit(tree, wireOnly, cat, one.design.ornaments, a, large);
        if (unasked < 0 || !onTrim(tree, around, cat, { ...large, at: unasked })) continue;
        const copy = copyOrnament(one.design, tree, around, cat, a);
        expect(copy.at, `${name(tree)}, place ${a}`).not.toBe(unasked);
        expect(copy.at, `${name(tree)}, place ${a}`).toBe(nearestFit(tree, around, cat, one.design.ornaments, a, large));
        clear(tree, around, copy.design.ornaments, `${name(tree)}, place ${a}`);
        found += 1;
        break;
      }
    }
    expect(found).toBe(cases.length);
  });

  it('a set hung with the trimmings unasked is settled clear of them, and a well hung design comes back as it is', () => {
    let moved = 0;
    for (const { tree, design, around } of cases) {
      const count = fillCount(tree, [], cat);
      const before: Design = { ...design, ornaments: fillTree(tree, strandOnly(around.strand), cat, [], [medium], count, seed) };
      const crossing = trimCrossings(tree, around, cat, before.ornaments).length;
      const settled = settleDesign(before, tree, around, cat);
      expect(settled.design.ornaments.length + settled.left, name(tree)).toBe(count);
      clear(tree, around, settled.design.ornaments, name(tree));
      expect(settled.moved > 0, name(tree)).toBe(crossing > 0);
      moved += settled.moved;
      expect(settleDesign(settled.design, tree, around, cat).design, name(tree)).toBe(settled.design);
    }
    expect(moved).toBeGreaterThan(0);
  });

  it('wishes for the closed places themselves are hung elsewhere or smaller, or counted as left off', () => {
    for (const { tree, around } of cases) {
      const closed = closedByTrimOnly(tree, around, large);
      const hung = hangAll(tree, around, cat, closed.map((at) => ({ kind: large, at })));
      expect(hung.ornaments.length + hung.left, name(tree)).toBe(closed.length);
      clear(tree, around, hung.ornaments, name(tree));
      for (const o of hung.ornaments) if (o.size === 'Large' && closed.includes(o.at)) throw new Error(`${name(tree)}: Large on closed place ${o.at}`);
    }
  });

  it("a change of tree lands clear of the new tree's trimmings", () => {
    const { tree: from, design, around } = cases[0]!;
    const full: Design = { ...design, ornaments: fillTree(from, around, cat, [], [medium], fillCount(from, [], cat), seed) };
    for (const { tree: to } of cases.slice(1)) {
      const there = aroundFor({ ...full, species: to.species, heightFt: to.heightFt }, seed);
      const moved = changeTree(full, from, to, there, cat);
      expect(moved.design.ornaments.length + moved.left, name(to)).toBe(full.ornaments.length);
      clear(to, there, moved.design.ornaments, name(to));
    }
  });

  it('a fill keeps clear of the base and the gifts at every turn of the tree, where the same fill with the trimmings unasked would not', () => {
    let unasked = 0;
    for (const { tree, around } of cases) {
      const count = fillCount(tree, [], cat);
      const hung = fillTree(tree, around, cat, [], [large], count, seed);
      expect(hung.length, name(tree)).toBeGreaterThan(0);
      expect(nearAtSomeTurn(tree, around, hung), name(tree)).toEqual([]);
      unasked += nearAtSomeTurn(tree, around, fillTree(tree, strandOnly(around.strand), cat, [], [large], count, seed)).length;
    }
    expect(unasked).toBeGreaterThan(0);
  });

  it('every theme keeps clear of its base and its gifts at every turn of the tree', () => {
    for (const theme of cat.themes) {
      const design = themeDesign(theme.id, cat, defaults, seed);
      const tree = treeOf(design.species, design.heightFt, seed);
      expect(design.ornaments.length, theme.id).toBeGreaterThan(0);
      expect(nearAtSomeTurn(tree, aroundFor(design, seed), design.ornaments), theme.id).toEqual([]);
    }
  });

  it('one press of Fill tree on a dressed tree adds a batch clear of the trimmings', () => {
    for (const { tree, design, around } of cases) {
      const filled = fillDesign(design, tree, around, cat, medium, seed);
      expect(filled.ornaments.length, name(tree)).toBe(fillCount(tree, [], cat));
      clear(tree, around, filled.ornaments, name(tree));
    }
  });
});
