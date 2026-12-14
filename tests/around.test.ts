// What stands round a design's tree (the base, the gifts, the garland), as the placing rule will ask it.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf, type Ornament } from '../src/app/design';
import { ornamentSpace, type OrnamentSpace } from '../src/world/ornaments/standin';
import {
  baseEdge, baseNear, baseProfile, baseSwept, garlandNear, garlandPiece, giftsNear, giftsSwept, layNamedGarland, packGifts,
} from '../src/world/trim/standin';
import { onTrim, ORNAMENT_GAP, strandOnly, trimCrossings, type Around } from '../src/scenes/placing';
import { themeDesign } from '../src/scenes/themes';
import { aroundFor, strandFor, treeOf } from '../src/scenes/trees';

const config = raw as unknown as Config;
const cat = config.catalogue;
const seed = config.seed;
// Winter White: the 7.5 ft Blue Spruce with the fur base and a swag of crystal beads, the tree a base closes most on.
const white = themeDesign('white', cat, config.defaults, seed);
const tree = treeOf(white.species, white.heightFt, seed);
const around = aroundFor(white, seed);
const kind = white.ornaments[0]!;
const all = Array.from({ length: tree.hangCount }, (_, i) => i);
const roomAt = (at: number): OrnamentSpace => ornamentSpace(tree, { at, family: familyOf(kind.design, cat), size: kind.size });
const closedBy = (a: Around): number[] => all.filter((at) => onTrim(tree, a, cat, { ...kind, at }));

describe("what stands round a design's tree", () => {
  it('is made by the calls the scene draws with, once for a design', () => {
    const base = baseProfile(white.base, tree);
    expect(around.strand).toBe(strandFor(white, seed));
    expect(around.base).toEqual(base);
    expect(around.gifts).toEqual(packGifts(tree, baseEdge(base), white.gifts, seed));
    // The laying is the stand-in's, with the drape and the rows it was asked with beside it (the trimmings' laidAsked).
    expect(around.garland).toEqual({ run: { ...layNamedGarland(tree, white.garland!, white.drape, white.rows), drape: white.drape, rows: white.rows }, piece: garlandPiece(white.garland!) });
    const bare = { ...white, ornaments: [] };
    expect(aroundFor(bare, seed)).toBe(around);
    expect(aroundFor({ ...white, garland: null }, seed).garland).toBeNull();
    expect(aroundFor({ ...white, gifts: 0 }, seed).gifts).toEqual([]);
    expect(aroundFor({ ...white, base: 'Linen Skirt' }, seed).base).toEqual(baseProfile('Linen Skirt', tree));
    expect(aroundFor({ ...white, rows: white.rows + 1 }, seed).garland).not.toEqual(around.garland);
  });

  it('answers as the three measures do, at every hang point', () => {
    const asked = all.filter((at) => {
      const room = roomAt(at);
      return (
        baseSwept(around.base!, room, ORNAMENT_GAP) ||
        giftsSwept(around.gifts, room, ORNAMENT_GAP) ||
        garlandNear(around.garland!.run, around.garland!.piece, room, ORNAMENT_GAP)
      );
    });
    expect(closedBy(around)).toEqual(asked);
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.length).toBeLessThan(tree.hangCount / 2);
  });

  it('asks each of the three by itself, and keeps the answers of one bundle apart from another', () => {
    const none = strandOnly(null);
    const gifts = packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 8, seed);
    const byBase = closedBy({ ...none, base: around.base });
    const byGifts = closedBy({ ...none, gifts });
    const byGarland = closedBy({ ...none, garland: around.garland });
    expect(byBase).toEqual(all.filter((at) => baseSwept(around.base!, roomAt(at), ORNAMENT_GAP)));
    expect(byGifts).toEqual(all.filter((at) => giftsSwept(gifts, roomAt(at), ORNAMENT_GAP)));
    expect(byGarland).toEqual(all.filter((at) => garlandNear(around.garland!.run, around.garland!.piece, roomAt(at), ORNAMENT_GAP)));
    for (const list of [byBase, byGifts, byGarland]) expect(list.length).toBeGreaterThan(0);
    expect(new Set([byBase.join(), byGifts.join(), byGarland.join()]).size).toBe(3);
  });

  it('asks the base for the gap of air, not for a touch, on every tree and under every base', () => {
    // Places where an ornament clears a base by less than the gap. Few, so all eight trees are searched for them.
    const family = familyOf(kind.design, cat);
    let edges = 0;
    for (const t of cat.species.flatMap((sp) => cat.heightsFt.map((h) => treeOf(sp.id, h, seed)))) {
      for (const name of cat.bases) {
        const base = baseProfile(name, t);
        const only: Around = { ...strandOnly(null), base };
        for (const size of cat.ornamentSizes) {
          for (let at = 0; at < t.hangCount; at += 1) {
            const room = ornamentSpace(t, { at, family, size });
            if (baseSwept(base, room, 0) || !baseSwept(base, room, ORNAMENT_GAP)) continue;
            edges += 1;
            expect(onTrim(t, only, cat, { ...kind, size, at })).toBe(true);
          }
        }
      }
    }
    expect(edges).toBeGreaterThan(0);
  });

  it('closes a place whose ornament would come near a gift or the crate at another turn of the tree, though it is clear as the tree stands', () => {
    // The tree turns on its stand with what hangs on it; the base and the gifts stay where they are in the room.
    const none = strandOnly(null);
    const gifts = packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 8, seed);
    const crate = baseProfile('Wood Crate', tree);
    const big = { ...kind, design: 'Mercury', size: 'Large' };
    const bigRoom = (at: number): OrnamentSpace => ornamentSpace(tree, { at, family: familyOf(big.design, cat), size: big.size });
    const byTurn = all.filter((at) => !giftsNear(gifts, bigRoom(at), ORNAMENT_GAP) && giftsSwept(gifts, bigRoom(at), ORNAMENT_GAP));
    const byCorner = all.filter((at) => !baseNear(crate, bigRoom(at), ORNAMENT_GAP) && baseSwept(crate, bigRoom(at), ORNAMENT_GAP));
    expect(byTurn.length).toBeGreaterThan(0);
    expect(byCorner.length).toBeGreaterThan(0);
    for (const at of byTurn) expect(onTrim(tree, { ...none, gifts }, cat, { ...big, at }), `gifts, place ${at}`).toBe(true);
    for (const at of byCorner) expect(onTrim(tree, { ...none, base: crate }, cat, { ...big, at }), `crate, place ${at}`).toBe(true);
  });

  it('finds nothing in the way where nothing stands, or at a place that is not on the tree', () => {
    expect(strandOnly(null)).toEqual({ strand: null, base: null, gifts: [], garland: null });
    expect(strandOnly(around.strand).strand).toBe(around.strand);
    expect(closedBy(strandOnly(around.strand))).toEqual([]);
    for (const at of [-1, tree.hangCount, 1.5, Number.NaN]) expect(onTrim(tree, around, cat, { ...kind, at })).toBe(false);
  });

  it('lists the ornaments of a set that stand in the way', () => {
    const last = tree.hangCount - 1;
    const set: Ornament[] = all.map((at) => ({ ...kind, at: last - at }));
    const places = closedBy(around).map((at) => last - at).sort((x, y) => x - y);
    expect(places.length).toBeGreaterThan(0);
    expect(trimCrossings(tree, around, cat, set)).toEqual(places);
    expect(trimCrossings(tree, strandOnly(null), cat, set)).toEqual([]);
  });
});
