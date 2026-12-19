// The seen place (the lead's decisions (1432), (1437) and (1439) of Dec 18, 2026: THE HIDDEN BALL;
// src/scenes/seenPlace.ts). On the first view as the page opens it (the 7.5 ft Fraser fir under the real look, 72
// hung by the deal): the pick passes over a buried place, the hang and the move go to an open one, the edit and the
// film's own nearestFit stay as they were, and a tree or a catalogue without the marks keeps the old rule whole.
// The look is switched on before the scene's files are read.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Catalogue, Design, Ornament } from '../src/app/design';
import type { Config } from '../src/core/config';
import { lookAsked, setLook } from '../src/core/lookSettings';
import { setDealLook } from '../src/world/ornaments/ornamentSettings';
import { setTrimLook } from '../src/world/trim/trimSettings';
import type { GrownTree } from '../src/world/tree/grow';
import type { Sight } from '../src/scenes/pointing';
import type { Around } from '../src/scenes/placing';
import type { SeenRule } from '../src/scenes/seenPlace';

const config = raw as unknown as Config;
const cat = config.catalogue;
const words = lookAsked(['all']);
const win = { width: 1440, height: 900 };
const REACH = 22;
/** Medium: the size the visitor's brush opens on, and the size of the stills the rule was set on. */
const SIZE = 1;

describe('the seen place: the visitor\'s pick and hang on the fir as the page opens it', () => {
  let pointing: typeof import('../src/scenes/pointing');
  let placing: typeof import('../src/scenes/placing');
  let seenPlace: typeof import('../src/scenes/seenPlace');
  let grow: typeof import('../src/world/tree/grow');
  let design: Design;
  let tree: GrownTree;
  let around: Around;
  let rule: SeenRule;
  let sight: Sight;
  let kind: Omit<Ornament, 'at'>;
  let taken: Set<number>;
  const taps: [number, number][] = [];
  const far = (a: number, b: number): number => {
    const p = grow.hangPoint(tree, a), q = grow.hangPoint(tree, b);
    return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
  };

  beforeAll(async () => {
    for (const word of words) setLook(word, true);
    setTrimLook(true);
    setDealLook(true);
    const { familyOf } = await import('../src/app/design');
    const { frameTree } = await import('../src/scenes/framing');
    const { firstView } = await import('../src/scenes/themes');
    const { aroundFor, treeOf } = await import('../src/scenes/trees');
    pointing = await import('../src/scenes/pointing');
    placing = await import('../src/scenes/placing');
    seenPlace = await import('../src/scenes/seenPlace');
    grow = await import('../src/world/tree/grow');
    design = firstView(cat, config.defaults, config.seed);
    tree = treeOf(design.species, design.heightFt, config.seed);
    around = aroundFor(design, config.seed);
    rule = seenPlace.seenRule(cat)!;
    taken = new Set(design.ornaments.map((o) => o.at));
    const { at: _at, ...first } = design.ornaments[0]!;
    kind = { ...first, size: cat.ornamentSizes[SIZE]! };
    sight = {
      tree,
      ornaments: design.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, cat), size: o.size })),
      turn: 0,
      camera: frameTree(win.width, win.height, tree.height).camera,
      window: win,
    };
    for (let y = 10; y < win.height; y += 20) for (let x = 10; x < win.width; x += 20) if (pointing.pickAt(sight, x, y, REACH) !== null) taps.push([x, y]);
  }, 120_000);

  afterAll(() => {
    for (const word of words) setLook(word, false);
    setTrimLook(null);
    setDealLook(null);
  });

  it('reads its numbers from the config, and no rule from a catalogue without them', () => {
    // Row 175: the least lens lines beside the bar, 1 where the catalogue names none, the catalogue's own where it does.
    expect(rule).toEqual({ shootsMost: 24, withinM: 0.3, lensClear: 9, lensLeast: 1 });
    expect(seenPlace.LENS_LEAST).toBe(1);
    expect(seenPlace.seenRule({ seenPlace: { shootsMost: 24, withinM: 0.3, lensClear: 9, lensLeast: 5 } })!.lensLeast).toBe(5);
    expect(seenPlace.seenRule({ ...cat, seenPlace: undefined })).toBeNull();
    expect(seenPlace.seenRule({ seenPlace: { shootsMost: '24', withinM: 0.3 } })).toBeNull();
    expect(seenPlace.seenRule({ seenPlace: { shootsMost: 24, withinM: -1 } })).toBeNull();
    expect(seenPlace.seenRule(null)).toBeNull();
    expect(design.species).toBe('fraser');
    expect(design.heightFt).toBe(7.5);
    expect(tree.hangBefore).toBeDefined();
    expect(taps.length).toBeGreaterThan(200);
  });

  it('calls the four hidden places of the stills buried and the three seen ones open, at Medium', () => {
    // The rooms builder's stills of Dec 18 (its sheets S29 and S30): the ornament's `at` on this tree.
    for (const at of [561, 717, 637, 885]) expect(seenPlace.buriedAt(tree, at, SIZE, rule), `place ${at}`).toBe(true);
    for (const at of [558, 478, 370]) expect(seenPlace.buriedAt(tree, at, SIZE, rule), `place ${at}`).toBe(false);
    // Without a rule nothing is buried.
    expect(seenPlace.buriedAt(tree, 561, SIZE, null)).toBe(false);
  });

  it('passes over a buried free place for the nearest open one in reach, and keeps the old answer where none is', () => {
    let over = 0, held = 0, same = 0;
    for (const [x, y] of taps) {
      const old = pointing.pickAt(sight, x, y, REACH)!;
      const now = pointing.pickAt(sight, x, y, REACH, rule, SIZE)!;
      // The same tap gives the same place twice.
      expect(pointing.pickAt(sight, x, y, REACH, rule, SIZE)).toBe(now);
      if (taken.has(old) || !seenPlace.buriedAt(tree, old, SIZE, rule)) {
        // A hung ornament and an open place are picked as before.
        expect(now, `tap ${x},${y}`).toBe(old);
        same += 1;
        continue;
      }
      const open: { at: number; by: number }[] = [];
      for (let at = 0; at < tree.hangCount; at += 1) {
        if (taken.has(at) || seenPlace.buriedAt(tree, at, SIZE, rule)) continue;
        const p = pointing.placeOf(sight, at);
        if (p && Math.hypot(p.x - x, p.y - y) <= REACH) open.push({ at, by: Math.hypot(p.x - x, p.y - y) });
      }
      if (open.length === 0) {
        expect(now, `tap ${x},${y}`).toBe(old);
        held += 1;
        continue;
      }
      const least = Math.min(...open.map((o) => o.by));
      const got = open.find((o) => o.at === now);
      expect(got, `tap ${x},${y}`).toBeDefined();
      expect(got!.by).toBe(least);
      expect(seenPlace.buriedAt(tree, now, SIZE, rule)).toBe(false);
      over += 1;
    }
    console.log(`seen place, the pick: ${taps.length} taps; passed over ${over}; held for want of an open place ${held}; as before ${same}`);
    expect(over).toBeGreaterThan(OVER_LEAST);
    expect(held).toBeGreaterThan(0);
    expect(same).toBeGreaterThan(0);
  });

  it('hangs a ball on the nearest open place where it fits within the distance, else where nearestFit hangs it', () => {
    let toOpen = 0, asBefore = 0, moved = 0;
    for (let at = 0; at < tree.hangCount; at += 4) {
      if (taken.has(at)) continue;
      const old = placing.nearestFit(tree, around, cat, design.ornaments, at, kind);
      const to = placing.nearestSeenFit(tree, around, cat, design.ornaments, at, kind, -1, false);
      expect(placing.nearestSeenFit(tree, around, cat, design.ornaments, at, kind, -1, false)).toBe(to);
      expect(to).toBeGreaterThanOrEqual(0);
      expect(placing.fitsAt(tree, around, cat, design.ornaments, { ...kind, at: to })).toBe(true);
      const openFits: number[] = [];
      for (let i = 0; i < tree.hangCount; i += 1) {
        if (far(at, i) <= rule.withinM && !seenPlace.buriedAt(tree, i, SIZE, rule) && placing.fitsAt(tree, around, cat, design.ornaments, { ...kind, at: i })) openFits.push(i);
      }
      if (openFits.length === 0) {
        // The fallback: the old rule's place, whatever stands before it.
        expect(to, `place ${at}`).toBe(old);
        asBefore += 1;
      } else {
        expect(seenPlace.buriedAt(tree, to, SIZE, rule), `place ${at}`).toBe(false);
        expect(far(at, to)).toBe(Math.min(...openFits.map((i) => far(at, i))));
        toOpen += 1;
        if (to !== old) moved += 1;
      }
      // The edit keeps the picked place wherever the ball fits there; a hang with the word does not where it is buried.
      const kept = placing.nearestSeenFit(tree, around, cat, design.ornaments, at, kind);
      if (placing.fitsAt(tree, around, cat, design.ornaments, { ...kind, at })) expect(kept).toBe(at);
      else expect(kept).toBe(to);
      // The hang through placeOrnament: the word drops the privilege; without it the edit's keep.
      expect(placing.placeOrnament(design, tree, around, cat, at, kind, true).at).toBe(to);
      expect(placing.placeOrnament(design, tree, around, cat, at, kind).at).toBe(kept);
    }
    console.log(`seen place, the hang: to an open place ${toOpen} (another than nearestFit's: ${moved}); as nearestFit for want of one ${asBefore}`);
    expect(moved).toBeGreaterThan(MOVED_LEAST);
    expect(asBefore).toBeGreaterThan(0);
  });

  it('moves a ball to an open place, and leaves a ball set down on its own place where it is', () => {
    const o = design.ornaments[0]!;
    const { at: _at, ...own } = o;
    let open = 0;
    for (let to = 1; to < tree.hangCount && open < 12; to += 7) {
      if (taken.has(to)) continue;
      const want = placing.nearestSeenFit(tree, around, cat, design.ornaments, to, own, o.at, false);
      const got = placing.moveOrnament(design, tree, around, cat, o.at, to);
      expect(got.at).toBe(want);
      if (want !== o.at) {
        expect(got.design.ornaments.length).toBe(design.ornaments.length);
        expect(got.design.ornaments.some((x) => x.at === want)).toBe(true);
        expect(got.design.ornaments.some((x) => x.at === o.at)).toBe(false);
      }
      const k = cat.ornamentSizes.indexOf(o.size);
      if (seenPlace.buriedAt(tree, to, k, rule) && !seenPlace.buriedAt(tree, want, k, rule)) open += 1;
    }
    expect(open).toBeGreaterThan(0);
    for (const x of design.ornaments) {
      const stay = placing.moveOrnament(design, tree, around, cat, x.at, x.at);
      expect(stay.at).toBe(x.at);
      expect(stay.design).toBe(design);
    }
  });

  it('keeps the old rule whole on a tree without the marks and under a catalogue without the rule', () => {
    const plain = { ...tree, hangBefore: undefined } as GrownTree;
    const bare: Catalogue = { ...cat, seenPlace: undefined } as unknown as Catalogue;
    for (const [x, y] of taps.filter((_, i) => i % 3 === 0)) {
      const old = pointing.pickAt(sight, x, y, REACH);
      expect(pointing.pickAt({ ...sight, tree: plain }, x, y, REACH, rule, SIZE)).toBe(old);
      expect(pointing.pickAt(sight, x, y, REACH, null, SIZE)).toBe(old);
      expect(pointing.pickAt(sight, x, y, REACH, seenPlace.seenRule(bare), SIZE)).toBe(old);
    }
    for (let at = 2; at < tree.hangCount; at += 40) {
      const old = placing.nearestFit(tree, around, cat, design.ornaments, at, kind);
      expect(placing.nearestSeenFit(tree, around, bare, design.ornaments, at, kind, -1, false)).toBe(old);
      expect(placing.nearestSeenFit(plain, around, cat, design.ornaments, at, kind, -1, false)).toBe(placing.nearestFit(plain, around, cat, design.ornaments, at, kind));
      expect(placing.nearestSeenFit(tree, around, cat, design.ornaments, at, { ...kind, size: 'No such size' }, -1, false)).toBe(placing.nearestFit(tree, around, cat, design.ornaments, at, { ...kind, size: 'No such size' }));
    }
  });
});

/** The least count of taps of this file's grid that the pick passes over (measured Dec 18, 2026; the bar is set under it). */
const OVER_LEAST = 20;
/** The least count of this file's places where the hang goes elsewhere than nearestFit (measured Dec 18, 2026; the bar is set under it). */
const MOVED_LEAST = 20;
