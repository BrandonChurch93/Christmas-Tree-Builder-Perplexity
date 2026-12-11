import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf, firstDesign, type Design, type Ornament } from '../src/app/design';
import { trunkNear, type GrownTree } from '../src/world/tree/grow';
import { ornamentSpace } from '../src/world/ornaments/standin';
import { fillTree, fitsAt, hangAll, inTheWay, nearestFit, onTrunk, onWire, ORNAMENT_GAP, settleDesign, touchingPairs, trunkCrossings, wireCrossings, type Kind, strandOnly } from '../src/scenes/placing';
import { themeDesign } from '../src/scenes/themes';
import { strandFor, treeOf } from '../src/scenes/trees';

const config = raw as unknown as Config;
const cat = config.catalogue;
const defaults = config.defaults;
const seed = config.seed;
const trees: GrownTree[] = cat.species.flatMap((s) => cat.heightsFt.map((h) => treeOf(s.id, h, seed)));
const name = (t: GrownTree): string => `${t.species} ${t.heightFt} ft`;
const ball = (size: string): Kind => ({ design: 'Mercury', finish: 'Mirror', colour: 'Red', size });
const large = ball('Large');
const kinds: Kind[] = ['Mercury', 'Teardrop', 'Nutcracker', 'Reflector'].flatMap((design) =>
  ['Small', 'Medium', 'Large'].map((size) => ({ design, finish: 'Satin', colour: 'Gold', size })),
);
/** Judged afresh from the tree's own measure, not through the placing rule. */
const inTrunk = (tree: GrownTree, o: Pick<Ornament, 'at' | 'design' | 'size'>): boolean =>
  trunkNear(tree, ornamentSpace(tree, { at: o.at, family: familyOf(o.design, cat), size: o.size }), ORNAMENT_GAP);
const blocked = (tree: GrownTree, kind: Kind): number[] => {
  const out: number[] = [];
  for (let at = 0; at < tree.hangCount; at += 1) if (inTrunk(tree, { ...kind, at })) out.push(at);
  return out;
};
/** The design a tree would carry with nothing on it: its own strand, or none on the tree that has none. */
const bareOn = (tree: GrownTree): Design => ({ ...firstDesign(cat, defaults), species: tree.species, heightFt: tree.heightFt, ornaments: [] });
const treesWithBlocked = trees.filter((t) => blocked(t, large).length > 0);

describe('ornaments keep clear of the trunk', () => {
  it('with the trees as grown today a Large ball would meet the trunk on a few of the innermost places', () => {
    expect(treesWithBlocked.length).toBeGreaterThan(0);
    for (const t of trees) expect(blocked(t, large).length, name(t)).toBeLessThan(t.hangCount / 20);
  });

  it('the rule says what the tree measures, for every place of every tree, and a place off the tree is not in the trunk', () => {
    for (const t of trees) {
      for (const kind of kinds) {
        for (let at = 0; at < t.hangCount; at += 1) {
          if (onTrunk(t, cat, { ...kind, at }) !== inTrunk(t, { ...kind, at })) throw new Error(`${name(t)}, ${kind.design} ${kind.size}, place ${at}`);
        }
      }
      for (const at of [-1, t.hangCount, 1.5, Number.NaN]) expect(onTrunk(t, cat, { ...large, at }), `${name(t)} ${at}`).toBe(false);
    }
  });

  it('one question covers the wire and the trunk', () => {
    for (const t of treesWithBlocked) {
      const strand = strandFor(bareOn(t), seed);
      for (let at = 0; at < t.hangCount; at += 1) {
        const o = { ...large, at };
        expect(inTheWay(t, strandOnly(strand), cat, o), `${name(t)} ${at}`).toBe(onWire(t, strand, cat, o) || inTrunk(t, o));
      }
      // The trunk is in the way with no strand as well.
      expect(inTheWay(t, strandOnly(null), cat, { ...large, at: blocked(t, large)[0] }), name(t)).toBe(true);
    }
  });

  it('a place in the trunk is refused, and the nearest place that is clear is taken in its stead', () => {
    for (const t of treesWithBlocked) {
      for (const at of blocked(t, large)) {
        expect(fitsAt(t, strandOnly(null), cat, [], { ...large, at }), `${name(t)} ${at}`).toBe(false);
        const to = nearestFit(t, strandOnly(null), cat, [], at, large);
        expect(to, `${name(t)} ${at}`).toBeGreaterThanOrEqual(0);
        expect(to).not.toBe(at);
        expect(inTrunk(t, { ...large, at: to }), `${name(t)} ${at} to ${to}`).toBe(false);
        // A smaller ornament that is clear of the trunk there may hang there.
        const small = ball('Small');
        expect(inTrunk(t, { ...small, at })).toBe(false);
        expect(fitsAt(t, strandOnly(null), cat, [], { ...small, at }), `${name(t)} ${at} small`).toBe(true);
      }
    }
  });

  it('a set wished into the trunk is hung clear of it, with every ornament accounted for', () => {
    for (const t of treesWithBlocked) {
      const wishes = blocked(t, large).map((at) => ({ kind: large, at }));
      const hung = hangAll(t, strandOnly(null), cat, wishes);
      expect(hung.ornaments.length + hung.left, name(t)).toBe(wishes.length);
      expect(hung.left, name(t)).toBe(0);
      expect(hung.moved + hung.shrunk, name(t)).toBe(wishes.length);
      expect(trunkCrossings(t, cat, hung.ornaments), name(t)).toEqual([]);
      for (const o of hung.ornaments) expect(inTrunk(t, o), `${name(t)} ${o.at}`).toBe(false);
      // The design's own settle does the same and says how many it moved or made smaller.
      const design: Design = { ...bareOn(t), ornaments: wishes.map((w) => ({ ...w.kind, at: w.at })) };
      expect(trunkCrossings(t, cat, design.ornaments), name(t)).toEqual(design.ornaments.map((_, i) => i));
      const settled = settleDesign(design, t, strandOnly(strandFor(design, seed)), cat);
      expect(settled.design.ornaments.length, name(t)).toBe(wishes.length);
      expect(settled.moved + settled.shrunk, name(t)).toBe(wishes.length);
      expect(trunkCrossings(t, cat, settled.design.ornaments), name(t)).toEqual([]);
    }
  });

  it('Fill tree in the largest size, to the most a tree may carry, puts nothing in the trunk on any tree', () => {
    for (const t of trees) {
      const strand = strandFor(bareOn(t), seed);
      const filled = fillTree(t, strandOnly(strand), cat, [], [large], cat.ornamentMax, seed);
      expect(filled.length, name(t)).toBeGreaterThan(100);
      for (const o of filled) expect(inTrunk(t, o), `${name(t)} ${o.at}`).toBe(false);
      expect(trunkCrossings(t, cat, filled), name(t)).toEqual([]);
    }
  });

  it('Fill tree keeps clear of a trunk as thick as a barrel, where an even fill would land on it', () => {
    const real = treeOf('fraser', 7.5, seed);
    const limbs = real.limbs.slice();
    limbs[6] = 0.3;
    limbs[7] = 0.3;
    const fat: GrownTree = { ...real, limbs };
    const closed = blocked(fat, large);
    expect(closed.length).toBeGreaterThan(real.hangCount / 5);
    const filled = fillTree(fat, strandOnly(null), cat, [], [large], 80, seed);
    expect(filled.length).toBe(80);
    for (const o of filled) expect(inTrunk(fat, o), String(o.at)).toBe(false);
    // The same fill on the tree as grown takes some of those places, so the thick trunk is what kept them free.
    const plain = fillTree(real, strandOnly(null), cat, [], [large], 80, seed);
    expect(plain.some((o) => closed.includes(o.at))).toBe(true);
  });

  it('every theme still hangs every ornament it asks for: none in the trunk, none on the wire, none touching', () => {
    for (const theme of cat.themes) {
      const d = themeDesign(theme.id, cat, defaults, seed);
      const t = treeOf(d.species, d.heightFt, seed);
      expect(d.ornaments.length, theme.id).toBe(theme.ornaments);
      expect(trunkCrossings(t, cat, d.ornaments), theme.id).toEqual([]);
      for (const o of d.ornaments) expect(inTrunk(t, o), `${theme.id} ${o.at}`).toBe(false);
      expect(wireCrossings(t, strandFor(d, seed), cat, d.ornaments), theme.id).toEqual([]);
      expect(touchingPairs(t, cat, d.ornaments), theme.id).toEqual([]);
    }
  });
});
