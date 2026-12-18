// The seen place (the lead's decisions (1432), (1437) and (1439) of Dec 18, 2026: THE HIDDEN BALL;
// src/scenes/seenPlace.ts). On the first view as the page opens it (the 7.5 ft Fraser fir under the real look, 72
// hung by the deal): the pick passes over a buried place, the hang and the move go to an open one, the edit and the
// film's own nearestFit stay as they were, and a tree or a catalogue without the marks keeps the old rule whole.
// Every test of the rule runs twice, once under each reading the config may name (the shoots before a place, the
// lead's decision (1437); the clear share of the ball's disc, (1448)), and the disc's count off the tap has tests of
// its own below ((1453)). The look is switched on before the scene's files are read.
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

describe.each(['shoots', 'disc'] as const)('the seen place read by the %s: the visitor\'s pick and hang on the fir as the page opens it', (reading) => {
  /** The catalogue as the config holds it, with the reading named. */
  const rcat = { ...cat, seenPlace: { ...(cat as unknown as { seenPlace: object }).seenPlace, reading } } as unknown as Catalogue;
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
    design = firstView(rcat, config.defaults, config.seed);
    tree = treeOf(design.species, design.heightFt, config.seed);
    around = aroundFor(design, config.seed);
    rule = seenPlace.seenRule(rcat)!;
    // The disc is counted off the tap (the scene's own pictures do it on the page): here, all of it before a tap.
    if (reading === 'disc') expect((await import('../src/scenes/seenDisc')).discCount(tree, Infinity)).toBe(true);
    taken = new Set(design.ornaments.map((o) => o.at));
    const { at: _at, ...first } = design.ornaments[0]!;
    kind = { ...first, size: rcat.ornamentSizes[SIZE]! };
    sight = {
      tree,
      ornaments: design.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, rcat), size: o.size })),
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
    // The three points of a move (the lead's decision (1467)) are off where the config names none: the disc as it was.
    const plain = { discNear: false, discCapWidths: Infinity };
    expect(rule).toEqual({ reading, shootsMost: 24, discClear: BAR, withinM: 0.3, discMove: BAR, ...plain });
    // A block without the word is read by the shoots; the disc needs its bar, a whole number from 0 to 17.
    expect(seenPlace.seenRule({ seenPlace: { shootsMost: 24, withinM: 0.3 } })).toEqual({ reading: 'shoots', shootsMost: 24, discClear: 0, withinM: 0.3, discMove: 0, ...plain });
    expect(seenPlace.seenRule({ seenPlace: { reading: 'disc', shootsMost: 24, withinM: 0.3 } })).toBeNull();
    expect(seenPlace.seenRule({ seenPlace: { reading: 'disc', discClear: 18, shootsMost: 24, withinM: 0.3 } })).toBeNull();
    expect(seenPlace.seenRule({ seenPlace: { reading: 'disc', discClear: 8.5, shootsMost: 24, withinM: 0.3 } })).toBeNull();
    expect(seenPlace.seenRule({ seenPlace: { reading: 'eye', shootsMost: 24, withinM: 0.3 } })).toBeNull();
    // The config's own reading is the shoots' (the lead's decision (1455) 3): the disc stands behind a trial word.
    expect(seenPlace.seenRule(cat)!.reading).toBe('shoots');
    try {
      seenPlace.setSeenTrial('disc12');
      expect(seenPlace.seenRule(cat)).toEqual({ reading: 'disc', shootsMost: 24, discClear: 12, withinM: 0.3, discMove: 12, ...plain });
      seenPlace.setSeenTrial('disc9');
      expect(seenPlace.seenRule(cat)).toEqual({ reading: 'disc', shootsMost: 24, discClear: 9, withinM: 0.3, discMove: 9, ...plain });
      // The third word: 9 to keep, 12 to move to, the near side alone, 3 widths at most beyond today's place.
      seenPlace.setSeenTrial('disc9to12');
      const third = { reading: 'disc', shootsMost: 24, discClear: 9, withinM: 0.3, discMove: 12, discNear: true, discCapWidths: 3 };
      expect(seenPlace.seenRule(cat)).toEqual(third);
      seenPlace.setSeenTrial(null);
      // The same from a config that names the three; a bar to move to that is no higher than the bar to keep is not read.
      const block = { reading: 'disc', shootsMost: 24, discClear: 9, withinM: 0.3 };
      expect(seenPlace.seenRule({ seenPlace: { ...block, discMove: 12, discNear: true, discCapWidths: 3 } })).toEqual(third);
      expect(seenPlace.seenRule({ seenPlace: { ...block, discMove: 8, discNear: 'yes', discCapWidths: -1 } })).toEqual({ ...block, discMove: 9, ...plain });
      expect(seenPlace.seenRule({ seenPlace: { ...block, discMove: 18 } })).toEqual({ ...block, discMove: 9, ...plain });
      // A trial word makes no rule where the catalogue holds none, and a word that is no trial changes nothing.
      expect(seenPlace.seenRule({ ...cat, seenPlace: undefined })).toBeNull();
      seenPlace.setSeenTrial('disc10');
      expect(seenPlace.seenRule(cat)!.reading).toBe('shoots');
    } finally {
      seenPlace.setSeenTrial(null);
    }
    expect(seenPlace.seenRule(rcat)).toEqual(rule);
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
      const old = placing.nearestFit(tree, around, rcat, design.ornaments, at, kind);
      const to = placing.nearestSeenFit(tree, around, rcat, design.ornaments, at, kind, -1, false);
      expect(placing.nearestSeenFit(tree, around, rcat, design.ornaments, at, kind, -1, false)).toBe(to);
      expect(to).toBeGreaterThanOrEqual(0);
      expect(placing.fitsAt(tree, around, rcat, design.ornaments, { ...kind, at: to })).toBe(true);
      const openFits: number[] = [];
      for (let i = 0; i < tree.hangCount; i += 1) {
        if (far(at, i) <= rule.withinM && !seenPlace.buriedAt(tree, i, SIZE, rule) && placing.fitsAt(tree, around, rcat, design.ornaments, { ...kind, at: i })) openFits.push(i);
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
      const kept = placing.nearestSeenFit(tree, around, rcat, design.ornaments, at, kind);
      if (placing.fitsAt(tree, around, rcat, design.ornaments, { ...kind, at })) expect(kept).toBe(at);
      else expect(kept).toBe(to);
      // The hang through placeOrnament: the word drops the privilege; without it the edit's keep.
      expect(placing.placeOrnament(design, tree, around, rcat, at, kind, true).at).toBe(to);
      expect(placing.placeOrnament(design, tree, around, rcat, at, kind).at).toBe(kept);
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
      const want = placing.nearestSeenFit(tree, around, rcat, design.ornaments, to, own, o.at, false);
      const got = placing.moveOrnament(design, tree, around, rcat, o.at, to);
      expect(got.at).toBe(want);
      if (want !== o.at) {
        expect(got.design.ornaments.length).toBe(design.ornaments.length);
        expect(got.design.ornaments.some((x) => x.at === want)).toBe(true);
        expect(got.design.ornaments.some((x) => x.at === o.at)).toBe(false);
      }
      const k = rcat.ornamentSizes.indexOf(o.size);
      if (seenPlace.buriedAt(tree, to, k, rule) && !seenPlace.buriedAt(tree, want, k, rule)) open += 1;
    }
    expect(open).toBeGreaterThan(0);
    for (const x of design.ornaments) {
      const stay = placing.moveOrnament(design, tree, around, rcat, x.at, x.at);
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
      const old = placing.nearestFit(tree, around, rcat, design.ornaments, at, kind);
      expect(placing.nearestSeenFit(tree, around, bare, design.ornaments, at, kind, -1, false)).toBe(old);
      expect(placing.nearestSeenFit(plain, around, rcat, design.ornaments, at, kind, -1, false)).toBe(placing.nearestFit(plain, around, rcat, design.ornaments, at, kind));
      expect(placing.nearestSeenFit(tree, around, rcat, design.ornaments, at, { ...kind, size: 'No such size' }, -1, false)).toBe(placing.nearestFit(tree, around, rcat, design.ornaments, at, { ...kind, size: 'No such size' }));
    }
  });
});

/** The bar of the disc's reading as the config holds it: the least lines of the 17 clear at an open place. */
const BAR = (cat as unknown as { seenPlace: { discClear: number } }).seenPlace.discClear;

describe('the disc\'s count off the tap (the lead\'s decision (1453))', () => {
  let pointing: typeof import('../src/scenes/pointing');
  let placing: typeof import('../src/scenes/placing');
  let seenPlace: typeof import('../src/scenes/seenPlace');
  let seenDisc: typeof import('../src/scenes/seenDisc');
  let seenCount: typeof import('../src/scenes/seenCount');
  let design: Design;
  let tree: GrownTree;
  let around: Around;
  let sight: Sight;
  let kind: Omit<Ornament, 'at'>;
  const held = (cat as unknown as { seenPlace: object }).seenPlace;
  const byDisc = { ...cat, seenPlace: { ...held, reading: 'disc' } } as unknown as Catalogue;
  const byShoots = { ...cat, seenPlace: { ...held, reading: 'shoots' } } as unknown as Catalogue;
  /** A tree the scene has kept nothing for: the same tree, another object. */
  const fresh = (): GrownTree => ({ ...tree });
  /** A clock that reads one millisecond later each time it is read. */
  const ticking = (): (() => number) => {
    let t = 0;
    return () => (t += 1);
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
    seenDisc = await import('../src/scenes/seenDisc');
    seenCount = await import('../src/scenes/seenCount');
    design = firstView(cat, config.defaults, config.seed);
    tree = treeOf(design.species, design.heightFt, config.seed);
    around = aroundFor(design, config.seed);
    const { at: _at, ...first } = design.ornaments[0]!;
    kind = { ...first, size: cat.ornamentSizes[SIZE]! };
    sight = {
      tree,
      ornaments: design.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, cat), size: o.size })),
      turn: 0,
      camera: frameTree(win.width, win.height, tree.height).camera,
      window: win,
    };
  }, 120_000);

  afterAll(() => {
    for (const word of words) setLook(word, false);
    setTrimLook(null);
    setDealLook(null);
  });

  it('gives a tap with nothing kept the place of the shoots\' rule, and counts nothing in it', () => {
    const bare = fresh();
    const whole = bare.hangCount * cat.ornamentSizes.length;
    const disc = seenPlace.seenRule(byDisc)!, shoots = seenPlace.seenRule(byShoots)!;
    expect(seenDisc.discLeft(bare)).toBe(whole);
    let taps = 0;
    for (let y = 10; y < win.height; y += 40) for (let x = 10; x < win.width; x += 40) {
      const want = pointing.pickAt({ ...sight, tree }, x, y, REACH, shoots, SIZE);
      const got = pointing.pickAt({ ...sight, tree: bare }, x, y, REACH, disc, SIZE);
      expect(got, `tap ${x},${y}`).toBe(want);
      if (got === null) continue;
      taps += 1;
      expect(placing.nearestSeenFit(bare, around, byDisc, design.ornaments, got, kind, -1, false)).toBe(placing.nearestSeenFit(tree, around, byShoots, design.ornaments, got, kind, -1, false));
      expect(placing.placeOrnament(design, bare, around, byDisc, got, kind, true).at).toBe(placing.placeOrnament(design, tree, around, byShoots, got, kind, true).at);
    }
    expect(taps).toBeGreaterThan(50);
    for (let at = 0; at < bare.hangCount; at += 1) for (let k = 0; k < cat.ornamentSizes.length; k += 1) {
      expect(seenPlace.buriedAt(bare, at, k, disc)).toBe(seenPlace.buriedAt(tree, at, k, shoots));
      expect(seenDisc.discKept(bare, at, k)).toBeNull();
    }
    // Not one answer was counted by all those taps.
    expect(seenDisc.discLeft(bare)).toBe(whole);
  });

  it('counts by a budget of time, one place at least in a call, the wanted size first, and ends with every answer kept', () => {
    const a = fresh();
    const whole = a.hangCount * cat.ornamentSizes.length;
    // The call that lays the tree's pieces, then one place: the clock reads 1 ms later at each reading, the budget is 2.
    expect(seenDisc.discCount(a, 2, ticking())).toBe(false);
    expect(seenDisc.discLeft(a)).toBe(whole - 1);
    expect(seenDisc.discCount(a, 2, ticking())).toBe(false);
    expect(seenDisc.discLeft(a)).toBe(whole - 3);
    // No budget at all still counts one place.
    expect(seenDisc.discCount(a, 0, ticking())).toBe(false);
    expect(seenDisc.discLeft(a)).toBe(whole - 4);
    // The smallest size goes first while no other was asked for.
    expect(seenDisc.discKept(a, 0, 0)).not.toBeNull();
    expect(seenDisc.discKept(a, 3, 0)).not.toBeNull();
    // An ask that finds nothing kept names the size to count next.
    expect(seenDisc.discKept(a, 0, 2)).toBeNull();
    expect(seenDisc.discCount(a, 0, ticking())).toBe(false);
    expect(seenDisc.discKept(a, 0, 2)).not.toBeNull();
    expect(seenDisc.discLeft(a)).toBe(whole - 5);
    let calls = 0;
    while (!seenDisc.discCount(a, 2, ticking())) calls += 1;
    expect(calls).toBeLessThan(whole);
    expect(seenDisc.discLeft(a)).toBe(0);
    expect(seenDisc.discCount(a, 2, ticking())).toBe(true);
    // The kept answer is the count itself, whatever the order it was counted in.
    const b = fresh();
    for (let at = 0; at < a.hangCount; at += 37) for (let k = 0; k < cat.ornamentSizes.length; k += 1) {
      const clear = seenDisc.discClear(b, at, k)!;
      expect(clear).toBeGreaterThanOrEqual(0);
      expect(clear).toBeLessThanOrEqual(seenDisc.DISC_LINES);
      expect(seenDisc.discKept(a, at, k), `place ${at}, size ${k}`).toBe(clear);
    }
    // Dropped, the count starts again.
    seenDisc.discDrop(a);
    expect(seenDisc.discLeft(a)).toBe(whole);
    expect(seenDisc.discKept(a, 0, 0)).toBeNull();
  });

  it('goes on in the scene\'s pictures after the first, rests while a pointer is down, and starts again on another tree', () => {
    const heard = new Map<string, (e: { pointerId?: number }) => void>();
    const pointers = {
      addEventListener: (type: string, f: (e: { pointerId?: number }) => void) => void heard.set(type, f),
      removeEventListener: (type: string, f: (e: { pointerId?: number }) => void) => void (heard.get(type) === f && heard.delete(type)),
    };
    const a = fresh(), b = fresh();
    const whole = a.hangCount * cat.ornamentSizes.length;
    const count = seenCount.seenCount(seenPlace.seenRule(byDisc), pointers, ticking());
    expect([...heard.keys()].sort()).toEqual(['blur', 'pointercancel', 'pointerdown', 'pointerup']);
    // Before the first picture, when the scene is made: the first places, whatever time they take, and no more.
    const warmed = fresh();
    count.warm(warmed);
    expect(seenDisc.discLeft(warmed)).toBe(whole - seenCount.SEEN_WARM_PLACES);
    // The first picture of a tree counts nothing.
    expect(count.frame(a)).toBe(false);
    expect(seenDisc.discLeft(a)).toBe(whole);
    count.frame(a);
    count.frame(a);
    const left = seenDisc.discLeft(a);
    expect(left).toBeLessThan(whole);
    // A pointer down: nothing is counted until every pointer is up.
    heard.get('pointerdown')!({ pointerId: 1 });
    heard.get('pointerdown')!({ pointerId: 2 });
    expect(count.frame(a)).toBe(false);
    heard.get('pointerup')!({ pointerId: 1 });
    expect(count.frame(a)).toBe(false);
    expect(seenDisc.discLeft(a)).toBe(left);
    heard.get('pointercancel')!({ pointerId: 2 });
    count.frame(a);
    expect(seenDisc.discLeft(a)).toBeLessThan(left);
    heard.get('pointerdown')!({ pointerId: 3 });
    heard.get('blur')!({});
    const before = seenDisc.discLeft(a);
    count.frame(a);
    expect(seenDisc.discLeft(a)).toBeLessThan(before);
    // Another tree stands: the old tree's answers are dropped, and the new tree's first picture counts nothing.
    expect(count.frame(b)).toBe(false);
    expect(seenDisc.discLeft(a)).toBe(whole);
    expect(seenDisc.discLeft(b)).toBe(whole);
    count.frame(b);
    expect(seenDisc.discLeft(b)).toBeLessThan(whole);
    // A tree without the marks has nothing to count; under the shoots' reading nothing is counted or heard.
    expect(count.frame({ ...tree, hangBefore: undefined } as GrownTree)).toBe(true);
    count.dispose();
    expect(heard.size).toBe(0);
    const c = fresh();
    const none = seenCount.seenCount(seenPlace.seenRule(byShoots), pointers, ticking());
    expect(heard.size).toBe(0);
    none.warm(c);
    expect(none.frame(c)).toBe(true);
    expect(none.frame(c)).toBe(true);
    expect(seenDisc.discLeft(c)).toBe(whole);
    expect(seenCount.seenCount(null, pointers).frame(c)).toBe(true);
    expect(seenCount.SEEN_COUNT_MS).toBe(2);
  });
});

describe('the disc\'s law: no move for no gain, and the place nearest the tap (the lead\'s decision (1460))', () => {
  let pointing: typeof import('../src/scenes/pointing');
  let placing: typeof import('../src/scenes/placing');
  let seenPlace: typeof import('../src/scenes/seenPlace');
  let seenTap: typeof import('../src/scenes/seenTap');
  let seenDisc: typeof import('../src/scenes/seenDisc');
  let grow: typeof import('../src/world/tree/grow');
  let design: Design;
  let tree: GrownTree;
  let around: Around;
  let sight: Sight;
  let kind: Omit<Ornament, 'at'>;
  let taken: Set<number>;
  const held = (cat as unknown as { seenPlace: object }).seenPlace;
  const byDisc = { ...cat, seenPlace: { ...held, reading: 'disc' } } as unknown as Catalogue;
  const byShoots = { ...cat, seenPlace: { ...held, reading: 'shoots' } } as unknown as Catalogue;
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
    seenTap = await import('../src/scenes/seenTap');
    grow = await import('../src/world/tree/grow');
    design = firstView(cat, config.defaults, config.seed);
    tree = treeOf(design.species, design.heightFt, config.seed);
    around = aroundFor(design, config.seed);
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
    seenDisc = await import('../src/scenes/seenDisc');
    expect(seenDisc.discCount(tree, Infinity)).toBe(true);
  }, 120_000);

  afterAll(() => {
    for (const word of words) setLook(word, false);
    setTrimLook(null);
    setDealLook(null);
  });

  it('keeps a tap for one pick, gives it once, and lets it go when the pick\'s own turn ends', async () => {
    const tap = pointing.tapOf(sight, 700, 450, 5);
    expect(tap.tree).toBe(tree);
    expect(tap.at).toBe(5);
    // The far side and a place that is not the tree's stand nowhere in the window.
    expect(tap.by(-1)).toBeNull();
    const shown = [...Array(tree.hangCount).keys()].filter((i) => tap.by(i) !== null);
    expect(shown.length).toBeGreaterThan(100);
    expect(shown.length).toBeLessThan(tree.hangCount);
    const p = pointing.placeOf({ ...sight, ornaments: [] }, shown[0]!)!;
    expect(tap.by(shown[0]!)).toBe(Math.hypot(p.x - 700, p.y - 450));
    // Given once.
    seenTap.keepTap(tap);
    expect(seenTap.takeTap(tree, 5)).toBe(tap);
    expect(seenTap.takeTap(tree, 5)).toBeNull();
    // Another place's or another tree's hang takes it away and gets none.
    seenTap.keepTap(tap);
    expect(seenTap.takeTap(tree, 6)).toBeNull();
    expect(seenTap.takeTap(tree, 5)).toBeNull();
    seenTap.keepTap(tap);
    expect(seenTap.takeTap({ ...tree }, 5)).toBeNull();
    expect(seenTap.takeTap(tree, 5)).toBeNull();
    // The next pick's tap stands in its place.
    const next = pointing.tapOf(sight, 710, 450, 5);
    seenTap.keepTap(tap);
    seenTap.keepTap(next);
    expect(seenTap.takeTap(tree, 5)).toBe(next);
    // A hang in a later turn finds none: the keys, Duplicate, Fill tree.
    seenTap.keepTap(tap);
    await new Promise((done) => setTimeout(done, 0));
    expect(seenTap.takeTap(tree, 5)).toBeNull();
  });

  it('keeps today\'s place wherever it is open, and of the open places takes the one nearest the tap in the window', () => {
    const rule = seenPlace.seenRule(byDisc)!;
    const bare = { ...sight, ornaments: [] };
    let taps = 0, kept = 0, byTap = 0, otherThanSpace = 0, asToday = 0;
    for (let y = 10; y < win.height; y += 30) for (let x = 10; x < win.width; x += 30) {
      // The pick under the disc is today's pick.
      const picked = pointing.pickAt(sight, x, y, REACH);
      if (picked === null || taken.has(picked)) continue;
      taps += 1;
      const today = placing.nearestFit(tree, around, cat, design.ornaments, picked, kind);
      const noTap = placing.nearestSeenFit(tree, around, byDisc, design.ornaments, picked, kind, -1, false);
      seenTap.keepTap(pointing.tapOf(sight, x, y, picked));
      const to = placing.nearestSeenFit(tree, around, byDisc, design.ornaments, picked, kind, -1, false);
      // The tap was used: the same hang asked again follows no tap.
      expect(placing.nearestSeenFit(tree, around, byDisc, design.ornaments, picked, kind, -1, false)).toBe(noTap);
      // A tap of another place is not this hang's.
      seenTap.keepTap(pointing.tapOf(sight, x, y, (picked + 1) % tree.hangCount));
      expect(placing.nearestSeenFit(tree, around, byDisc, design.ornaments, picked, kind, -1, false)).toBe(noTap);
      if (!seenPlace.buriedAt(tree, today, SIZE, rule)) {
        // No move for no gain.
        expect(to, `tap ${x},${y}`).toBe(today);
        expect(noTap).toBe(today);
        kept += 1;
        continue;
      }
      const open: number[] = [];
      for (let i = 0; i < tree.hangCount; i += 1) {
        if (far(picked, i) <= rule.withinM && !seenPlace.buriedAt(tree, i, SIZE, rule) && placing.fitsAt(tree, around, cat, design.ornaments, { ...kind, at: i })) open.push(i);
      }
      const seenOpen = open.map((i) => ({ i, p: pointing.placeOf(bare, i) })).filter((o) => o.p !== null).map((o) => ({ i: o.i, by: Math.hypot(o.p!.x - x, o.p!.y - y) }));
      if (open.length === 0) {
        expect(to, `tap ${x},${y}`).toBe(today);
        asToday += 1;
      } else if (seenOpen.length === 0) {
        expect(to, `tap ${x},${y}`).toBe(noTap);
      } else {
        const got = seenOpen.find((o) => o.i === to);
        expect(got, `tap ${x},${y}`).toBeDefined();
        expect(got!.by).toBe(Math.min(...seenOpen.map((o) => o.by)));
        byTap += 1;
        if (to !== noTap) otherThanSpace += 1;
      }
      expect(open.length === 0 || open.includes(noTap)).toBe(true);
    }
    console.log(`the disc's law: ${taps} taps; today's place kept (it is open) ${kept}; to the open place nearest the tap ${byTap} (another than the nearest in space: ${otherThanSpace}); as today for want of an open place ${asToday}`);
    expect(kept).toBeGreaterThan(20);
    expect(byTap).toBeGreaterThan(20);
    expect(otherThanSpace).toBeGreaterThan(0);
  });

  it('under the third trial word moves a ball only to a place with 12 lines clear that the window shows, 3 widths at most beyond today\'s place', () => {
    const byThird = { ...cat, seenPlace: { ...held, reading: 'disc', discClear: 9, discMove: 12, discNear: true, discCapWidths: 3 } } as unknown as Catalogue;
    const nine = { ...cat, seenPlace: { ...held, reading: 'disc', discClear: 9 } } as unknown as Catalogue;
    const rule = seenPlace.seenRule(byThird)!;
    const bare = { ...sight, ornaments: [] };
    const widthM = 0.067;
    expect(kind.size).toBe('Medium');
    let taps = 0, kept = 0, moved = 0, none = 0, capped = 0, otherThanNine = 0;
    for (let y = 10; y < win.height; y += 30) for (let x = 10; x < win.width; x += 30) {
      const picked = pointing.pickAt(sight, x, y, REACH);
      if (picked === null || taken.has(picked)) continue;
      taps += 1;
      const today = placing.nearestFit(tree, around, cat, design.ornaments, picked, kind);
      // A hang that follows no tap reads none of the three.
      expect(placing.nearestSeenFit(tree, around, byThird, design.ornaments, picked, kind, -1, false)).toBe(placing.nearestSeenFit(tree, around, nine, design.ornaments, picked, kind, -1, false));
      seenTap.keepTap(pointing.tapOf(sight, x, y, picked));
      const asNine = placing.nearestSeenFit(tree, around, nine, design.ornaments, picked, kind, -1, false);
      const tap = pointing.tapOf(sight, x, y, picked);
      seenTap.keepTap(tap);
      const to = placing.nearestSeenFit(tree, around, byThird, design.ornaments, picked, kind, -1, false);
      if (to !== asNine) otherThanNine += 1;
      if (!seenPlace.buriedAt(tree, today, SIZE, rule)) {
        expect(to, `tap ${x},${y}`).toBe(today);
        kept += 1;
        continue;
      }
      // The places a move may go to, read apart from the code under test.
      let best = -1, bestBy = Infinity;
      for (let i = 0; i < tree.hangCount; i += 1) {
        if (far(picked, i) > rule.withinM || i === today || (seenDisc.discKept(tree, i, SIZE) ?? 0) < 12) continue;
        const p = pointing.placeOf(bare, i);
        if (!p || !placing.fitsAt(tree, around, cat, design.ornaments, { ...kind, at: i })) continue;
        const by = Math.hypot(p.x - x, p.y - y);
        if (by < bestBy) { best = i; bestBy = by; }
      }
      const was = pointing.placeOf(bare, today);
      if (best < 0) {
        expect(to, `tap ${x},${y}`).toBe(today);
        none += 1;
      } else if (was && bestBy - Math.hypot(was.x - x, was.y - y) > 3 * widthM * tap.pxPerM(best)!) {
        expect(to, `tap ${x},${y}`).toBe(today);
        capped += 1;
      } else {
        expect(to, `tap ${x},${y}`).toBe(best);
        moved += 1;
      }
    }
    console.log(`the third word: ${taps} taps; today's place kept (9 clear) ${kept}; moved to a place with 12 clear ${moved}; today's place for want of one ${none}; today's place by the 3 widths ${capped}; another answer than disc 9's ${otherThanNine}`);
    expect(kept).toBeGreaterThan(20);
    expect(moved).toBeGreaterThan(20);
    expect(none + capped).toBeGreaterThan(0);
    expect(otherThanNine).toBeGreaterThan(0);
  });

  it('reads no tap under the shoots\' reading, and none in the edit\'s keep', () => {
    for (let y = 10; y < win.height; y += 90) for (let x = 10; x < win.width; x += 90) {
      const picked = pointing.pickAt(sight, x, y, REACH);
      if (picked === null || taken.has(picked)) continue;
      const plain = placing.nearestSeenFit(tree, around, byShoots, design.ornaments, picked, kind, -1, false);
      const tap = pointing.tapOf(sight, x, y, picked);
      seenTap.keepTap(tap);
      expect(placing.nearestSeenFit(tree, around, byShoots, design.ornaments, picked, kind, -1, false)).toBe(plain);
      // The shoots' hang left the tap where it was.
      expect(seenTap.takeTap(tree, picked)).toBe(tap);
      // The edit keeps the picked place wherever the ball fits there, tap or no tap.
      if (placing.fitsAt(tree, around, cat, design.ornaments, { ...kind, at: picked })) {
        seenTap.keepTap(tap);
        expect(placing.nearestSeenFit(tree, around, byDisc, design.ornaments, picked, kind)).toBe(picked);
      }
    }
  });
});

/** The least count of taps of this file's grid that the pick passes over (measured Dec 18, 2026; the bar is set under it). */
const OVER_LEAST = 20;
/** The least count of this file's places where the hang goes elsewhere than nearestFit (measured Dec 18, 2026; the bar is set under it). */
const MOVED_LEAST = 20;
