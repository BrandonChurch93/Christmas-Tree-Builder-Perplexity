// Row 177, THE PICK'S REACH (the lead's (1785)): the gate of the scene's half.
//
// Where the pointer names no place (no hang point within the pick's reach, no hung ball under it), the pick names
// the RULE'S place for the armed ball: among the free places the window shows, the ball fits, reads as a ball of its
// own, its drawn middle lies within its drawn radius and the band of the click, and its whole disc lies in the free
// part of the window; the nearest such place with `lensClear` (9) of the 17 lens lines clear; else the nearest with
// the floor of a place nobody pointed at (5); else none. No bound in metres: with no picked place it has no middle.
// A click on a hung ball names it as today. With no ball handed the pick answers as today. A place the pointer itself
// names keeps its hang by row 175's rule, least 1.
//
// The page hands the pick one more thing, the ball that would hang, as it hands it to placeDrawn and outside:
// pick(x, y, would). No new member.
//
// The grid is row 175's: 1440 by 900, turn 0, a click every 40 px in the free part (528 clicks), Mercury Mirror Red
// Medium on the first design, at 1.0x, 2.0x and 4.0x. Every figure pinned here was measured before the half was
// built, each clause read from the scene's own answers at every free place (the count of (1785), 7).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf, type Catalogue, type Design, type Ornament } from '../src/app/design';
import { wheeled } from '../src/app/gestures';
import { openingView, type View } from '../src/app/view';
import { createBlockout } from '../src/scenes/blockout';
import { fitsAt, OWN_BALL } from '../src/scenes/placing';
import type { WouldHang } from '../src/scenes/pointing';
import { seenRule } from '../src/scenes/seenPlace';
import { keysTap } from '../src/scenes/seenTap';
import { firstView } from '../src/scenes/themes';
import { aroundFor, treeOf } from '../src/scenes/trees';
import { applyHang } from '../src/ui/actions';
import { freeArea } from '../src/ui/layout';
import { setLook } from '../src/core/lookSettings';
import { hangPoint } from '../src/world/tree/grow';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';

const config = raw as unknown as Config;
const cat = config.catalogue;
const BAND = (config.screens as unknown as { minTouchPx: number }).minTouchPx;
const WIDTH = 1440, HEIGHT = 900, STEP = 40, WHEEL_AT = 488 / 900;
const KIND: Omit<Ornament, 'at'> = { design: 'Mercury', finish: 'Mirror', colour: 'Red', size: 'Medium' };
/** The floor of a place the reading names: the lead's (1785), 4. */
const FLOOR = 5;
/**
 * What the grid answers today, and what the reading adds at the floor. `hung`: clicks that name a hung ball; `none`:
 * clicks that name no place; `asks`: clicks that name a free place; `hangs`: of those, the ones that hang near by row
 * 175's rule; `fresh`: clicks that name no place today and hang by the reading.
 */
const VIEWS: readonly (readonly [string, number, { hung: number; none: number; asks: number; hangs: number; fresh: number }])[] = [
  ['1.0x', 0, { hung: 13, none: 427, asks: 88, hangs: 86, fresh: 28 }],
  ['2.0x', 5, { hung: 30, none: 314, asks: 184, hangs: 177, fresh: 85 }],
  ['4.0x', 10, { hung: 49, none: 438, asks: 41, hangs: 22, fresh: 65 }],
];
type Ball = { x: number; y: number; r: number };
/** The pick with the armed ball handed (row 177). Until the half stands the scene reads no ball there. */
type PickWith = (x: number, y: number, would?: WouldHang) => number | null;
/** The floor as the rule names it: one number in the scene beside lensLeast, `lensUnpointed`. */
const floorOf = (c: Catalogue): number | undefined => (seenRule(c) as { lensUnpointed?: number } | null)?.lensUnpointed;

describe('row 177: where the pointer names no place, the pick names the rule\'s place for the armed ball', () => {
  let design: Design;
  let would: WouldHang;
  let scene: ReturnType<typeof createBlockout>;
  let pick: PickWith;
  let clock = 0;
  const figures: string[] = [];

  beforeAll(() => {
    setOrnamentLook(true);
    setLook('fraser', true);
    design = firstView(cat, config.defaults, config.seed);
    would = { family: familyOf(KIND.design, cat), size: KIND.size, design: KIND.design, finish: KIND.finish };
    scene = createBlockout(config, design);
    pick = (x, y, w) => (scene.pick as unknown as PickWith)(x, y, w);
  }, 120_000);

  afterAll(() => {
    scene?.dispose();
    setOrnamentLook(null);
    setLook('fraser', false);
    console.log(figures.map((l) => 'REACH-177 ' + l).join('\n'));
  });

  const show = (notches: number): void => {
    scene.setWindow({ width: WIDTH, height: HEIGHT });
    scene.setFree!(null);
    scene.setTime((clock += 2));
    let v: View = { ...openingView(cat), step: 'Ornaments', turn: 0 };
    scene.setView(v);
    for (let k = 0; k < notches; k += 1) {
      v = { ...v, ...wheeled(v, -100, 0, false, HEIGHT * WHEEL_AT, (stance, h) => scene.lineAt?.(stance, h) ?? null), turn: 0 };
      scene.setView(v);
    }
    scene.setTime((clock += 2));
  };
  const grid = (): { x: number; y: number }[] => {
    const box = freeArea(WIDTH, HEIGHT);
    const clicks: { x: number; y: number }[] = [];
    for (let y = STEP / 2; y < box.bottom * HEIGHT; y += STEP) {
      for (let x = Math.ceil(box.left * WIDTH) + STEP / 2; x < box.right * WIDTH; x += STEP) clicks.push({ x, y });
    }
    return clicks;
  };
  const ctx = { cat, defaults: config.defaults, seed: config.seed };

  it('names the floor: one number in the scene beside lensLeast, 5, and the catalogue\'s where it writes one', () => {
    expect(floorOf(cat)).toBe(FLOOR);
    const seenPlace = (cat as unknown as { seenPlace: object }).seenPlace;
    for (const n of [3, 7, 9]) expect(floorOf({ ...cat, seenPlace: { ...seenPlace, lensUnpointed: n } } as unknown as Catalogue)).toBe(n);
    // The least of a place the pointer itself names stays its own number (the lead's (1783), 3).
    expect(seenRule(cat)!.lensLeast).toBe(1);
  });

  for (const [view, notches, pin] of VIEWS) {
    it(`at ${view}: a hung ball is named as today, a place the pointer names keeps its hang, and none of today's hangs is lost`, () => {
      show(notches);
      const taken = new Set(design.ornaments.map((o) => o.at));
      const wrong: string[] = [];
      let hung = 0, none = 0, asks = 0, hangs = 0;
      for (const { x, y } of grid()) {
        const today = pick(x, y);
        if (today === null) { none += 1; continue; }
        const armed = pick(x, y, would);
        if (armed !== today) wrong.push(`${view} click ${x},${y}: place ${today} with no ball handed, ${armed} with the ball`);
        if (taken.has(today)) { hung += 1; continue; }
        asks += 1;
        const before = applyHang(design, pick(x, y)!, KIND, ctx).at;
        const after = armed === null ? -1 : applyHang(design, pick(x, y, would)!, KIND, ctx).at;
        if (before >= 0) hangs += 1;
        if (after !== before) wrong.push(`${view} click ${x},${y}: hangs on ${before} with no ball handed, on ${after} with the ball`);
      }
      expect(wrong.slice(0, 12)).toEqual([]);
      expect({ hung, none, asks, hangs }).toEqual({ hung: pin.hung, none: pin.none, asks: pin.asks, hangs: pin.hangs });
    }, 300_000);

    it(`at ${view}: where the pointer names no place the pick names the rule's place: none under the floor, none behind the trunk, ${pin.hangs + pin.fresh} hangs in all`, () => {
      show(notches);
      const tree = treeOf(design.species, design.heightFt, config.seed);
      const around = aroundFor(design, config.seed);
      const rule = seenRule(cat)!;
      const taken = new Set(design.ornaments.map((o) => o.at));
      const hungBalls = design.ornaments.map((o) => scene.place!(o.at)).filter((b): b is Ball => b !== null);
      let lens = keysTap(tree, 0, would);
      for (let i = 0; !lens && i < tree.hangCount; i += 1) if (scene.place!(i)) lens = keysTap(tree, i, would);
      expect(lens, 'the scene that stands keeps its window').not.toBeNull();
      const [lx, , lz] = lens!.lens;

      // THE PICK FIRST, with nothing read before it, so that its cost is its own.
      const clicks = grid().filter(({ x, y }) => pick(x, y) === null);
      const began = performance.now();
      const named = clicks.map(({ x, y }) => pick(x, y, would));
      const took = performance.now() - began;

      // EVERY FREE PLACE THE WINDOW SHOWS, each clause by the scene's own answer.
      const places: { i: number; drawn: Ball; lines: number }[] = [];
      for (let i = 0; i < tree.hangCount; i += 1) {
        if (taken.has(i)) continue;
        const stand = scene.place!(i, would);
        const drawn = stand ? scene.placeDrawn!(i, would) : null;
        if (!stand || !drawn || scene.outside!(i, would)) continue;
        if (!fitsAt(tree, around, cat, design.ornaments, { ...KIND, at: i })) continue;
        if (hungBalls.some((h) => Math.hypot(stand.x - h.x, stand.y - h.y) < OWN_BALL * Math.max(stand.r, h.r))) continue;
        places.push({ i, drawn, lines: lens!.lines(i, would) });
      }
      const linesOf = new Map(places.map((p) => [p.i, p.lines]));
      /** The clauses, one by one: the nearest with the bar, else the nearest with the floor, else none. */
      const reading = (x: number, y: number): number | null => {
        const can = places.map((p) => ({ p, by: Math.hypot(p.drawn.x - x, p.drawn.y - y) })).filter((c) => c.by <= c.p.drawn.r + BAND).sort((a, b) => a.by - b.by || a.p.i - b.p.i);
        return (can.find((c) => c.p.lines >= rule.lensClear!) ?? can.find((c) => c.p.lines >= FLOOR))?.p.i ?? null;
      };

      const wrong: string[] = [];
      let fresh = 0, under = 0, behind = 0, under9 = 0;
      for (const [k, { x, y }] of clicks.entries()) {
        const want = reading(x, y);
        const at = named[k]!;
        if (at !== want) wrong.push(`${view} click ${x},${y}: the pick ${at}, the clauses ${want}`);
        if (at === null) continue;
        // The hang and the ring follow the pick: the ball hangs on the place the pick named.
        const hang = applyHang(design, pick(x, y, would)!, KIND, ctx).at;
        if (hang !== at) wrong.push(`${view} click ${x},${y}: the pick ${at}, the hang ${hang}`);
        if (hang < 0) continue;
        fresh += 1;
        const clear = linesOf.get(hang) ?? lens!.lines(hang, would);
        if (clear < FLOOR) under += 1;
        if (clear < rule.lensClear!) under9 += 1;
        const p = hangPoint(tree, hang);
        if (p.x * lx + p.z * lz < 0) behind += 1;
        const b = scene.placeDrawn!(hang, would);
        if (!b || Math.hypot(b.x - x, b.y - y) > b.r + BAND || scene.outside!(hang, would)) wrong.push(`${view} click ${x},${y}: the hang ${hang} lies outside the bound in the window`);
      }
      figures.push(`${view}: ${clicks.length} clicks name no place today; with the ball handed ${fresh} hang (pinned ${pin.fresh}), ${under9} of them on fewer than 9 clear lines; ${under} under the floor, ${behind} behind the trunk's middle; hangs in all ${pin.hangs + fresh} (pinned ${pin.hangs + pin.fresh}); ${clicks.length} asks in ${took.toFixed(0)} ms`);
      expect(wrong.slice(0, 12)).toEqual([]);
      expect(under, 'hangs under the floor').toBe(0);
      expect(behind, 'hangs behind the trunk\'s middle').toBe(0);
      expect(fresh).toBe(pin.fresh);
      expect(pin.hangs + fresh).toBe(pin.hangs + pin.fresh);
    }, 300_000);
  }
});
