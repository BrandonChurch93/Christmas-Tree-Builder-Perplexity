// THE LANDING READS THE LENS (the lead's decision (1490) of Dec 18, 2026). A hang that follows a tap of the pointer
// takes, of the free places in reach of the pick, the one nearest the tap in the window that the lens of that moment
// sees; where the lens sees none, the one with the most lines clear. The mark that shows where a click would hang
// asks the same function, so it names the same place. All of it through the scene's own pick, wide and narrow, on
// the first view and on a turned one.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Catalogue, Design, Ornament } from '../src/app/design';
import type { Config } from '../src/core/config';
import { lookAsked, setLook } from '../src/core/lookSettings';
import { setDealLook } from '../src/world/ornaments/ornamentSettings';
import { setTrimLook } from '../src/world/trim/trimSettings';
import type { GrownTree } from '../src/world/tree/grow';
import type { Around } from '../src/scenes/placing';
import type { KeptTap } from '../src/scenes/seenTap';
import type { BlockoutScene } from '../src/scenes/blockout';

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx = { cat, defaults: config.defaults, seed: config.seed };
const words = lookAsked(['all']);
const held = (cat as unknown as { seenPlace: Record<string, unknown> }).seenPlace;
const { lensClear: _bar, ...heldShoots } = held;
/** The catalogue as the 68th had it: the rule of the shoots, and no word of the lens. */
const catShoots = { ...cat, seenPlace: heldShoots } as Catalogue;
/** The views: a window, the step of its grid in CSS pixels, and the tree's turn in degrees. */
const VIEWS = [
  { width: 1440, height: 900, step: 16, turn: 0 },
  { width: 1440, height: 900, step: 16, turn: 120 },
  { width: 390, height: 844, step: 12, turn: 0 },
  { width: 390, height: 844, step: 12, turn: 120 },
];

describe('the landing reads the lens, on the fir as the page opens it', () => {
  let placing: typeof import('../src/scenes/placing');
  let pointing: typeof import('../src/scenes/pointing');
  let lens: typeof import('../src/scenes/seenLens');
  let taps: typeof import('../src/scenes/seenTap');
  let actions: typeof import('../src/ui/actions');
  let landingOf: typeof import('../src/scenes/landing').landingOf;
  let hangPoint: typeof import('../src/world/tree/grow').hangPoint;
  let openingView: typeof import('../src/app/view').openingView;
  let familyOf: typeof import('../src/app/design').familyOf;
  let scene: BlockoutScene;
  let design: Design;
  let tree: GrownTree;
  let around: Around;
  let taken: Set<number>;
  let kind: Omit<Ornament, 'at'>;
  let bar = 0, within = 0, least = 0;
  const SIZE = cat.ornamentSizes.indexOf('Medium');

  /** The scene's pick with the tap it kept, or null where the pick answers nothing or a hung ball. */
  const tapAt = (x: number, y: number): KeptTap | null => {
    const at = scene.pick!(x, y);
    const tap = at === null ? null : taps.takeTap(tree, at);
    return tap && !taken.has(tap.at) ? tap : null;
  };
  /** Whether a ball of kind `k` on place `i` and a ball hung on design `d` would read as one in the window at this tap: their middles nearer than the larger of their two radii there. */
  const coveredAt = (tap: KeptTap, i: number, d: Design = design, k: Omit<Ornament, 'at'> = kind): boolean => {
    const c = tap.ball(i, familyOf(k.design, cat), k.size);
    return c !== null && d.ornaments.some((o) => {
      const h = tap.ball(o.at, familyOf(o.design, cat), o.size);
      return h !== null && Math.hypot(c.x - h.x, c.y - h.y) < Math.max(c.r, h.r);
    });
  };
  /**
   * The free places in the bound of a tap (row 175, the lead's (1770), 4): within the rule's distance of the pick,
   * where the ball fits and reads as a ball of its own, is drawn within its radius and the band of the tap and whole
   * in the free part: each with its way from the tap to the drawn ball and the lens lines clear at the drawn ball.
   */
  const inReach = (tap: KeptTap): { i: number; by: number; clear: number }[] => {
    const from = hangPoint(tree, tap.at);
    const list: { i: number; by: number; clear: number }[] = [];
    for (let i = 0; i < tree.hangCount; i += 1) {
      const p = hangPoint(tree, i);
      if (Math.hypot(p.x - from.x, p.y - from.y, p.z - from.z) > within) continue;
      const would = { family: familyOf(kind.design, cat), size: kind.size, design: kind.design, finish: kind.finish };
      const ball = tap.drawn(i, would);
      if (ball === null) continue;
      const by = Math.hypot(ball.x - tap.x, ball.y - tap.y);
      if (by > ball.r + tap.band) continue;
      if (!placing.fitsAt(tree, around, cat, design.ornaments, { ...kind, at: i })) continue;
      if (coveredAt(tap, i)) continue;
      // Rows 170 and 175: nor one where the ball as drawn would not lie whole in the part of the window left free.
      if (tap.out?.(i, would)) continue;
      list.push({ i, by, clear: tap.lines(i, would) });
    }
    return list;
  };
  const show = (v: (typeof VIEWS)[number]): void => {
    scene.setWindow({ width: v.width, height: v.height });
    scene.setView({ ...openingView(cat), turn: v.turn });
  };
  const grid = (v: (typeof VIEWS)[number]): [number, number][] => {
    const g: [number, number][] = [];
    for (let y = v.step / 2; y < v.height; y += v.step) for (let x = v.step / 2; x < v.width; x += v.step) g.push([x, y]);
    return g;
  };

  beforeAll(async () => {
    for (const word of words) setLook(word, true);
    setTrimLook(true);
    setDealLook(true);
    const { createBlockout } = await import('../src/scenes/blockout');
    const { firstView } = await import('../src/scenes/themes');
    const { aroundFor, treeOf } = await import('../src/scenes/trees');
    const { seenRule } = await import('../src/scenes/seenPlace');
    placing = await import('../src/scenes/placing');
    pointing = await import('../src/scenes/pointing');
    lens = await import('../src/scenes/seenLens');
    taps = await import('../src/scenes/seenTap');
    actions = await import('../src/ui/actions');
    landingOf = (await import('../src/scenes/landing')).landingOf;
    hangPoint = (await import('../src/world/tree/grow')).hangPoint;
    openingView = (await import('../src/app/view')).openingView;
    familyOf = (await import('../src/app/design')).familyOf;
    design = firstView(cat, config.defaults, config.seed);
    tree = treeOf(design.species, design.heightFt, config.seed);
    around = aroundFor(design, config.seed);
    taken = new Set(design.ornaments.map((o) => o.at));
    const { at: _at, ...first } = design.ornaments[0]!;
    kind = { ...first, size: 'Medium' };
    const rule = seenRule(cat)!;
    bar = rule.lensClear ?? -1;
    within = rule.withinM;
    least = rule.lensLeast;
    scene = createBlockout(config, design);
  }, 120_000);

  afterAll(() => {
    scene?.dispose();
    for (const word of words) setLook(word, false);
    setTrimLook(null);
    setDealLook(null);
  });

  it('holds the bar in the catalogue: 9 of the 17 lines, and the tree keeps the marks the rule stands on', () => {
    expect(bar).toBe(9);
    expect(lens.LENS_LINES).toBe(17);
    expect(tree.hangBefore).toBeTruthy();
  });

  it('counts by the cells what the slow way counts over every piece of the tree, for every size and from two lenses', () => {
    const lenses: [number, number, number][] = [[0.4, 1.3, 4.2], [-3.1, 2.4, -1.7]];
    let read = 0, hidden = 0, plain = 0;
    for (const eye of lenses) {
      for (let at = 0; at < tree.hangCount; at += 7) {
        for (let size = 0; size < cat.ornamentSizes.length; size += 1) {
          const quick = lens.lensClear(tree, at, size, eye);
          expect(quick, `place ${at}, size ${size}`).toBe(lens.lensClear(tree, at, size, eye, true));
          read += 1;
          if (quick! < bar) hidden += 1;
          else plain += 1;
        }
      }
    }
    // Both answers are met: a count that said one thing of every place would pass the line above for nothing.
    expect(read).toBeGreaterThan(400);
    expect(hidden).toBeGreaterThan(40);
    expect(plain).toBeGreaterThan(40);
    expect(lens.lensClear(tree, tree.hangCount, 0, lenses[0]!)).toBeNull();
    expect(lens.lensClear(tree, 0, 3, lenses[0]!)).toBeNull();
  }, 120_000);

  it('turns the lens with the tree: a place is as far from the lens by the tree as it is from the camera in the room', () => {
    const turn = 2.1;
    const camera = { position: [0.3, 1.4, 3.9] as [number, number, number], target: [0, 1, 0] as [number, number, number], fov: 30, shift: [0, 0] as [number, number] };
    const tap = pointing.tapOf({ tree, ornaments: [], turn, camera, window: { width: 1440, height: 900 } }, 700, 400, 0);
    const co = Math.cos(turn), si = Math.sin(turn);
    for (let at = 0; at < tree.hangCount; at += 37) {
      const h = hangPoint(tree, at);
      // The point as the scene turns it (src/scenes/pointing.ts, seen).
      const room = [h.x * co + h.z * si, h.y, h.z * co - h.x * si] as const;
      const fromCamera = Math.hypot(room[0] - camera.position[0], room[1] - camera.position[1], room[2] - camera.position[2]);
      expect(Math.hypot(h.x - tap.lens[0], h.y - tap.lens[1], h.z - tap.lens[2])).toBeCloseTo(fromCamera, 9);
    }
    expect(Math.hypot(tap.lens[0] - camera.position[0], tap.lens[2] - camera.position[2])).toBeGreaterThan(1);
  });

  it('hangs on the place nearest the tap that the lens sees, else on the nearest with the least lines clear, else on none, inside the bound of the window (row 175), and the mark names the same place, at every point of the grid in every view', () => {
    const wrong: string[] = [];
    const told: string[] = [];
    for (const v of VIEWS) {
      show(v);
      const name = `${v.width} turned ${v.turn}`;
      let hangs = 0, seen = 0, seenShoots = 0, none = 0, differ = 0, refused = 0, farShoots = 0;
      for (const [x, y] of grid(v)) {
        const tap = tapAt(x, y);
        if (!tap) continue;
        // The mark, as the page asks it: the pick, then the landing in the same call.
        const says = landingOf(design, scene.pick!(x, y), kind, -1, cat, config.seed);
        // The click: the pick, then the hang in the same call.
        const hung = actions.applyHang(design, scene.pick!(x, y)!, kind, ctx).at;
        if (says !== (hung >= 0 ? hung : null)) wrong.push(`${name} at ${x},${y}: the mark ${says}, the hang ${hung}`);
        // The 68th's place for the same click: no tap is kept for it.
        const shoots = placing.placeOrnament(design, tree, around, catShoots, tap.at, kind, true).at;
        const reach = inReach(tap);
        if (hung < 0) {
          // Nothing is hung only where no place in the bound has the least lines clear.
          refused += 1;
          const can = reach.filter((p) => p.clear >= least).length;
          if (can) wrong.push(`${name} at ${x},${y}: nothing hung while ${can} places in the bound take the ball`);
          continue;
        }
        hangs += 1;
        if (shoots !== hung) differ += 1;
        if (tap.by(shoots) === null) farShoots += 1;
        else if (lens.lensClear(tree, shoots, SIZE, tap.lens)! >= bar) seenShoots += 1;
        const mine = reach.find((p) => p.i === hung);
        if (!mine) { wrong.push(`${name} at ${x},${y}: the hang took ${hung}, which is no free place in the bound of the tap`); continue; }
        const plain = reach.filter((p) => p.clear >= bar);
        if (plain.length) {
          seen += 1;
          if (mine.clear < bar) wrong.push(`${name} at ${x},${y}: ${hung} has ${mine.clear} lines clear while ${plain.length} places in reach are seen`);
          else if (plain.some((p) => p.by < mine.by)) wrong.push(`${name} at ${x},${y}: ${hung} is seen, and a seen place stands nearer the tap`);
        } else {
          none += 1;
          // Row 175: nearness before sight: the nearest place with the least lines clear, however many another has.
          if (mine.clear < least) wrong.push(`${name} at ${x},${y}: none is seen, and ${hung} has ${mine.clear} lines clear, under the least of ${least}`);
          else if (reach.some((p) => p.clear >= least && p.by < mine.by)) wrong.push(`${name} at ${x},${y}: none is seen, and a place with the least lines clear stands nearer the tap`);
        }
      }
      // The grid hangs balls, the lens sees more of them than under the rule of the shoots, and the two rules part.
      expect(hangs, name).toBeGreaterThan(150);
      expect(seen + none, name).toBe(hangs);
      // Row 175: the bound of the window comes first, so the lens' hangs are no more than as many seen as the
      // shoots' places for the same taps (1440 turned 120: 398 and 398); before the bound they were more.
      expect(seen, name).toBeGreaterThanOrEqual(seenShoots);
      expect(differ, name).toBeGreaterThan(20);
      // Row 175: a tap with no place in its bound hangs nothing, and they are no longer few (a Teardrop Medium on
      // the whole tree, 1440 by 900: 103 of 587, in 89 of them no place in the band has room for it); each is held
      // above, one by one. The rule of the shoots puts balls where the window does not show them, on the turned views at least.
      expect(refused, name).toBeLessThan(hangs);
      told.push(`${name}: ${hangs} hung, ${seen} seen, ${none} with none seen in reach, ${refused} hung nothing; the shoots' rule: ${seenShoots} seen, ${farShoots} out of the window's sight`);
    }
    console.log(told.join('\n'));
    expect(wrong).toEqual([]);
  }, 300_000);

  it('hangs no ball where it and a hung ball would read as one in the window: the new ball stands off every hung ball the window shows by the larger of their two radii there (decision (1513), point 4)', () => {
    expect(placing.OWN_BALL).toBe(1);
    const told: string[] = [];
    let coveredShoots = 0;
    for (const v of VIEWS) {
      show(v);
      const name = `${v.width} turned ${v.turn}`;
      let hangs = 0, nothing = 0, old = 0;
      for (const [x, y] of grid(v)) {
        const tap = tapAt(x, y);
        if (!tap) continue;
        // The 68th's place for the same click, which asks no window.
        const shoots = placing.placeOrnament(design, tree, around, catShoots, tap.at, kind, true).at;
        if (shoots >= 0 && coveredAt(tap, shoots)) old += 1;
        taps.keepTap(tap);
        const hung = actions.applyHang(design, tap.at, kind, ctx).at;
        if (hung < 0) { nothing += 1; continue; }
        hangs += 1;
        expect(coveredAt(tap, hung), `${name} at ${x},${y}: the ball on ${hung}`).toBe(false);
      }
      coveredShoots += old;
      expect(hangs, name).toBeGreaterThan(150);
      expect(nothing, name).toBeLessThan(hangs);
      told.push(`${name}: ${hangs} hung, none covered, ${nothing} hung nothing; the shoots' rule covers ${old}`);
    }
    // The rule of the shoots does hang such balls on these views: the row above can fail.
    expect(coveredShoots).toBeGreaterThan(10);

    // The field of the decision: a Mercury Large ball on 795, and the second tap round it.
    const merc = { ...kind, design: 'Mercury', size: 'Large' } as Omit<Ornament, 'at'>;
    const with795 = { ...design, ornaments: [...design.ornaments, { ...merc, at: 795 }] } as Design;
    try {
      scene.setDesign(with795);
      show(VIEWS[0]!);
      let taps2 = 0, nothing = 0, old = 0;
      for (let y = 250; y <= 550; y += 12) for (let x = 780; x <= 1040; x += 12) {
        const at = scene.pick!(x, y);
        if (at === null || with795.ornaments.some((o) => o.at === at)) continue;
        const tap = taps.takeTap(tree, at)!;
        taps2 += 1;
        const shoots = placing.placeOrnament(with795, tree, around, catShoots, at, merc, true).at;
        if (shoots >= 0 && coveredAt(tap, shoots, with795, merc)) old += 1;
        taps.keepTap(tap);
        const hung = actions.applyHang(with795, at, merc, ctx).at;
        if (hung < 0) { nothing += 1; continue; }
        expect(coveredAt(tap, hung, with795, merc), `beside 795 at ${x},${y}: the ball on ${hung}`).toBe(false);
      }
      expect(taps2).toBeGreaterThan(300);
      expect(old).toBeGreaterThan(50);
      // A visitor still hangs beside a hung ball. Row 175: only inside the bound of the tap, so a tap of the field
      // with no place for a Large ball within its radius and the band says the line (45 of them on Dec 19; none before).
      expect(nothing).toBeLessThan(taps2 / 4);
      told.push(`beside a Large ball on 795: ${taps2} taps, none covered, ${nothing} hung nothing; the shoots' rule covers ${old}`);

      // Two real clicks, 956,310 then 920,370, each a pick and a hang in the same call: by the scene's own places
      // the two balls stand apart in the window by the larger radius at least.
      let d = design;
      const two: number[] = [];
      scene.setDesign(d);
      for (const [x, y] of [[956, 310], [920, 370]] as const) {
        const done = actions.applyHang(d, scene.pick!(x, y)!, merc, ctx);
        expect(done.at).toBeGreaterThanOrEqual(0);
        two.push(done.at);
        d = done.design;
        scene.setDesign(d);
      }
      const [a, b] = two.map((at) => scene.place!(at)!);
      const apart = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      expect(apart).toBeGreaterThanOrEqual(Math.max(a!.r, b!.r));
      told.push(`two clicks: ${two.join(' and ')}, ${apart.toFixed(1)} px apart, radii ${a!.r.toFixed(1)} and ${b!.r.toFixed(1)} px`);
    } finally {
      scene.setDesign(design);
      show(VIEWS[0]!);
    }
    console.log(told.join('\n'));
  }, 300_000);

  it('keeps the rule of the shoots for a hang that follows no tap, and lets a tap go when its own turn has run out', async () => {
    show(VIEWS[0]!);
    let parted = 0;
    for (const [x, y] of grid({ ...VIEWS[0]!, step: 48 })) {
      const tap = tapAt(x, y);
      if (!tap) continue;
      const shoots = placing.placeOrnament(design, tree, around, catShoots, tap.at, kind, true).at;
      const at = scene.pick!(x, y)!;
      const withTap = placing.nearestSeenFit(tree, around, cat, design.ornaments, at, kind, -1, false);
      // The tap was used once: the same hang asked again finds none.
      expect(placing.nearestSeenFit(tree, around, cat, design.ornaments, at, kind, -1, false)).toBe(shoots);
      if (withTap === shoots) continue;
      parted += 1;
      // A pick whose turn has run out leaves no tap behind for a later hang on the same place.
      scene.pick!(x, y);
      await Promise.resolve();
      expect(landingOf(design, at, kind, -1, cat, config.seed)).toBe(shoots);
      // A catalogue with no word of the lens keeps the rule of the shoots, for a tap too.
      taps.keepTap(tap);
      expect(placing.nearestSeenFit(tree, around, catShoots, design.ornaments, at, kind, -1, false)).toBe(shoots);
      taps.takeTap(tree, at);
    }
    expect(parted).toBeGreaterThan(10);
  }, 120_000);

  it('tells a tree with no room left from a tap with no place in sight within its reach (decision (1509), point 7)', async () => {
    const { roomLeft } = await import('../src/scenes/landing');
    const { editDesign } = await import('../src/scenes/edits');
    const { treeOf, aroundFor } = await import('../src/scenes/trees');
    // Room on the tree as the page opens it, for a hang and for the move of a ball that hangs.
    expect(roomLeft(design, kind, -1, cat, config.seed)).toBe(true);
    expect(roomLeft(design, null, design.ornaments[0]!.at, cat, config.seed)).toBe(true);
    // No room: no kind, a ball that does not hang, a tree that carries all it may.
    expect(roomLeft(design, null, -1, cat, config.seed)).toBe(false);
    expect(roomLeft(design, null, [...Array(tree.hangCount).keys()].find((i) => !taken.has(i))!, cat, config.seed)).toBe(false);
    const most = { ...design, ornaments: Array.from({ length: cat.ornamentMax }, (_, i) => ({ ...kind, at: i })) } as Design;
    expect(roomLeft(most, kind, -1, cat, config.seed)).toBe(false);
    // No room for a Large ball once every place that takes one holds one; the count is below the most the tree may carry.
    const wide = { ...cat, ornamentMax: tree.hangCount + 1 } as Catalogue;
    const large = { ...kind, size: 'Large' };
    const hung: Ornament[] = [...design.ornaments];
    for (let i = 0; i < tree.hangCount; i += 1) if (placing.fitsAt(tree, around, wide, hung, { ...large, at: i })) hung.push({ ...large, at: i });
    const filled = { ...design, ornaments: hung } as Design;
    expect(hung.length).toBeGreaterThan(design.ornaments.length);
    expect(hung.length).toBeLessThan(wide.ornamentMax);
    expect(roomLeft(filled, large, -1, wide, config.seed)).toBe(false);
    expect(roomLeft(filled, null, hung[hung.length - 1]!.at, wide, config.seed)).toBe(true);
    // A tap that hangs nothing though the tree has room: the fir at 7.5 ft turned 120 degrees, near its top.
    const tall = editDesign(design, { heightFt: 7.5 } as never, cat, config.defaults as never, config.seed).design as Design;
    const tallTree = treeOf(tall.species, tall.heightFt, config.seed);
    scene.setDesign(tall);
    show(VIEWS[1]!);
    try {
      const at = scene.pick!(1020, 168)!;
      const tap = taps.takeTap(tallTree, at)!;
      expect(tap).not.toBeNull();
      taps.keepTap(tap);
      expect(landingOf(tall, at, kind, -1, cat, config.seed)).toBeNull();
      expect(roomLeft(tall, kind, -1, cat, config.seed)).toBe(true);
      // The rule of the shoots hangs a ball for the same tap, on a place the window does not show.
      const far = placing.placeOrnament(tall, tallTree, aroundFor(tall, config.seed), catShoots, at, kind, true).at;
      expect(far).toBeGreaterThanOrEqual(0);
      expect(tap.by(far)).toBeNull();
    } finally {
      scene.setDesign(design);
      show(VIEWS[0]!);
    }
  }, 120_000);
});
