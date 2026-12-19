// Row 175, THE ONE RULE OF THE HANG (the lead's (1770), 4), held clause by clause against the scene's own answers.
//
// A ball hangs only where, within the rule's distance in metres of the picked place, its drawn middle lies within
// its drawn radius and the band of the pointed place and its whole disc lies in the free part of the window. Inside
// that bound nearness goes before sight: the nearest place with `lensClear` of the 17 lens lines clear; else the
// nearest with `lensLeast` of them; else nothing hangs. By click the pointed place is the click; by Enter it is the
// middle of the ball as it would be drawn on the marker's own place. The ring asks what the click asks.
//
// The rule (src/scenes/placing.ts, nearestSeenFit) measures a place only when it comes first by the least its way
// can be. Here every place is measured and the clauses are read one by one, so the two must name the same place at
// every click and every place of the marker, at each least number the lead may choose (1, 3, 5, 9).
//
// The gate of the cut is tests/ui-hang-near.test.ts (the interface builder's); this file holds the rule itself and
// prints the figures of the mail: the counts at each least number, and what the drawn ball's place changes ((v)).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf, type Catalogue, type Design, type Ornament } from '../src/app/design';
import { wheeled } from '../src/app/gestures';
import { openingView, type View } from '../src/app/view';
import { createBlockout } from '../src/scenes/blockout';
import { landingOf } from '../src/scenes/landing';
import { fitsAt, OWN_BALL } from '../src/scenes/placing';
import { middlesMeasured, type WouldHang } from '../src/scenes/pointing';
import { lensClear, lensSize, LENS_LINES } from '../src/scenes/seenLens';
import { LENS_LEAST, seenRule } from '../src/scenes/seenPlace';
import { keysTap } from '../src/scenes/seenTap';
import { firstView } from '../src/scenes/themes';
import { aroundFor, treeOf } from '../src/scenes/trees';
import { applyHang } from '../src/ui/actions';
import { freeArea } from '../src/ui/layout';
import { setLook } from '../src/core/lookSettings';
import { hangPoint } from '../src/world/tree/grow';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';
import { ornamentWidth } from '../src/world/ornaments/standin';

const config = raw as unknown as Config;
const cat = config.catalogue;
const BAND = (config.screens as unknown as { minTouchPx: number }).minTouchPx;
const WIDTH = 1440, HEIGHT = 900, STEP = 40, WHEEL_AT = 488 / 900;
const VIEWS: readonly (readonly [string, number])[] = [['1.0x', 0], ['2.0x', 5], ['4.0x', 10]];
/** The least numbers the lead may choose between ((1770), 4 (iii)). */
const LEASTS = [1, 3, 5, 9] as const;
const KIND: Omit<Ornament, 'at'> = { design: 'Mercury', finish: 'Mirror', colour: 'Red', size: 'Medium' };
const catWith = (least: number): Catalogue => ({ ...cat, seenPlace: { ...(cat as unknown as { seenPlace: object }).seenPlace, lensLeast: least } }) as unknown as Catalogue;

describe('row 175: the one rule of the hang, clause by clause', () => {
  let design: Design;
  let would: WouldHang;
  let scene: ReturnType<typeof createBlockout>;
  let clock = 0;
  const figures: string[] = [];

  beforeAll(() => {
    setOrnamentLook(true);
    setLook('fraser', true);
    design = firstView(cat, config.defaults, config.seed);
    would = { family: familyOf(KIND.design, cat), size: KIND.size, design: KIND.design, finish: KIND.finish };
    scene = createBlockout(config, design);
  }, 120_000);

  afterAll(() => {
    scene?.dispose();
    setOrnamentLook(null);
    setLook('fraser', false);
    console.log(figures.map((l) => 'RULE-175 ' + l).join('\n'));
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

  it('names the rule\'s numbers: the bar and the least from the catalogue, the least 1 where it names none', () => {
    expect(LENS_LEAST).toBe(1);
    expect(seenRule(cat)!.lensClear).toBe(9);
    expect(seenRule(cat)!.lensLeast).toBe(LENS_LEAST);
    for (const n of LEASTS) expect(seenRule(catWith(n))!.lensLeast).toBe(n);
    expect(BAND).toBe(44);
    // The size as the lens counts it is the catalogue's own count, the smallest first.
    for (const [k, size] of cat.ornamentSizes.entries()) expect(lensSize(ornamentWidth(size))).toBe(k);
  });

  for (const [view, notches] of VIEWS) {
    it(`at ${view}: the click, the ring and Enter name the nearest place the clauses leave, at each least number`, () => {
      show(notches);
      const tree = treeOf(design.species, design.heightFt, config.seed);
      const around = aroundFor(design, config.seed);
      const rule = seenRule(cat)!;
      const size = cat.ornamentSizes.indexOf(KIND.size);
      const box = freeArea(WIDTH, HEIGHT);
      const taken = new Set(design.ornaments.map((o) => o.at));

      // THE RULE FIRST, with nothing measured before it: how many drawn middles it measures, and how long it takes.
      const clicks: { x: number; y: number; at: number }[] = [];
      let asked = 0;
      for (let y = STEP / 2; y < box.bottom * HEIGHT; y += STEP) {
        for (let x = Math.ceil(box.left * WIDTH) + STEP / 2; x < box.right * WIDTH; x += STEP) {
          asked += 1;
          const at = scene.pick!(x, y);
          if (at !== null && !taken.has(at)) clicks.push({ x, y, at });
        }
      }
      const before = middlesMeasured();
      const began = performance.now();
      const first = clicks.map(({ x, y }) => applyHang(design, scene.pick!(x, y)!, KIND, { cat, defaults: config.defaults, seed: config.seed }).at);
      const took = performance.now() - began;
      const measured = middlesMeasured() - before;

      // EVERY PLACE READ ONCE, each clause by the scene's own answer.
      const lens = keysTap(tree, clicks[0]?.at ?? 0, would);
      expect(lens, 'the scene that stands keeps its window').not.toBeNull();
      const read = new Map<number, { drawn: { x: number; y: number; r: number } | null; stand: { x: number; y: number; r: number } | null; out: boolean; fits: boolean; covered: boolean; lines: number; old: number }>();
      const hung = design.ornaments.map((o) => scene.place!(o.at)).filter((b): b is { x: number; y: number; r: number } => b !== null);
      const of = (i: number) => {
        let p = read.get(i);
        if (!p) {
          const drawn = taken.has(i) ? null : scene.placeDrawn!(i, would);
          const stand = scene.place!(i, would);
          p = {
            drawn,
            stand,
            out: scene.outside!(i, would),
            fits: fitsAt(tree, around, cat, design.ornaments, { ...KIND, at: i }),
            covered: stand !== null && hung.some((h) => Math.hypot(stand.x - h.x, stand.y - h.y) < OWN_BALL * Math.max(stand.r, h.r)),
            lines: lens!.lines(i, would),
            old: lensClear(tree, i, size, lens!.lens) ?? 0,
          };
          read.set(i, p);
        }
        return p;
      };
      /** The clauses, one by one: the nearest place with the bar, else the nearest with the least, else none. */
      const brute = (picked: number, px: number, py: number, least: number): number => {
        const from = hangPoint(tree, picked);
        const can: { i: number; by: number; d: number }[] = [];
        for (let i = 0; i < tree.hangCount; i += 1) {
          const h = hangPoint(tree, i);
          const d = Math.hypot(h.x - from.x, h.y - from.y, h.z - from.z);
          if (d > rule.withinM || taken.has(i)) continue;
          const p = of(i);
          if (!p.drawn || !p.fits || p.covered || p.out) continue;
          const by = Math.hypot(p.drawn.x - px, p.drawn.y - py);
          if (by <= p.drawn.r + BAND) can.push({ i, by, d });
        }
        can.sort((a, b) => a.by - b.by || a.d - b.d || a.i - b.i);
        return (can.find((c) => of(c.i).lines >= rule.lensClear!) ?? can.find((c) => of(c.i).lines >= least))?.i ?? -1;
      };

      const wrong: string[] = [];
      const told: string[] = [];
      for (const least of LEASTS) {
        const ctx = { cat: catWith(least), defaults: config.defaults, seed: config.seed };
        let hangs = 0, said = 0, far = 0;
        for (const [k, { x, y, at }] of clicks.entries()) {
          const ring = landingOf(design, scene.pick!(x, y), KIND, -1, ctx.cat, config.seed);
          const hang = applyHang(design, scene.pick!(x, y)!, KIND, ctx).at;
          const want = brute(at, x, y, least);
          if (hang !== want) wrong.push(`${view} least ${least} click ${x},${y}: the rule ${hang}, the clauses ${want}`);
          if (ring !== (hang >= 0 ? hang : null)) wrong.push(`${view} least ${least} click ${x},${y}: the ring ${ring}, the click ${hang}`);
          if (least === LENS_LEAST && hang !== first[k]) wrong.push(`${view} click ${x},${y}: ${first[k]} before the places were measured, ${hang} after`);
          if (hang < 0) { said += 1; continue; }
          hangs += 1;
          const b = scene.placeDrawn!(hang, would)!;
          if (Math.hypot(b.x - x, b.y - y) > b.r + BAND || scene.outside!(hang, would)) far += 1;
        }
        let eHangs = 0, eSaid = 0, eFar = 0, markers = 0;
        for (let at = 0; at < tree.hangCount; at += 1) {
          const point = scene.place!(at);
          if (!point || scene.outside!(at) || taken.has(at)) continue;
          markers += 1;
          const own = scene.placeDrawn!(at, would) ?? point;
          const hang = applyHang(design, at, KIND, { ...ctx, out: (place, w) => scene.outside!(place, w) }).at;
          const want = brute(at, own.x, own.y, least);
          if (hang !== want) wrong.push(`${view} least ${least} Enter on ${at}: the rule ${hang}, the clauses ${want}`);
          if (hang < 0) { eSaid += 1; continue; }
          eHangs += 1;
          const b = scene.placeDrawn!(hang, would)!;
          if (Math.hypot(b.x - own.x, b.y - own.y) > b.r + BAND || scene.outside!(hang, would)) eFar += 1;
        }
        expect(far + eFar, `${view} least ${least}: hangs outside the bound`).toBe(0);
        told.push(`least ${least}: of ${clicks.length} clicks that ask a hang ${hangs} hang near and ${said} say the line; of ${markers} places of the marker ${eHangs} hang near and ${eSaid} say the line`);
      }
      expect(wrong.slice(0, 12)).toEqual([]);

      // (v) WHAT THE DRAWN BALL'S PLACE CHANGES: how far the real ball is drawn from its stand-in, and the lens lines
      // read at the one and at the other, over every free place the window shows whole in the free part.
      const lifts: number[] = [];
      let places = 0, differ = 0, barUp = 0, barDown = 0, leastUp = 0, leastDown = 0, sideways = 0;
      for (let i = 0; i < tree.hangCount; i += 1) {
        if (taken.has(i)) continue;
        const p = of(i);
        if (!p.drawn || !p.stand || p.out) continue;
        places += 1;
        lifts.push(p.stand.y - p.drawn.y);
        sideways = Math.max(sideways, Math.abs(p.stand.x - p.drawn.x));
        if (p.lines !== p.old) differ += 1;
        if (p.old < rule.lensClear! && p.lines >= rule.lensClear!) barUp += 1;
        if (p.old >= rule.lensClear! && p.lines < rule.lensClear!) barDown += 1;
        if (p.old < 1 && p.lines >= 1) leastUp += 1;
        if (p.old >= 1 && p.lines < 1) leastDown += 1;
      }
      lifts.sort((a, b) => a - b);
      const f = (v: number | undefined): string => (v ?? 0).toFixed(1);
      figures.push(`${view}: ${asked} clicks on the grid, ${clicks.length} ask a hang; the rule measured ${measured} drawn middles for them in ${took.toFixed(0)} ms`);
      for (const line of told) figures.push(`${view}: ${line}`);
      figures.push(`${view} (v): ${places} free places whole in the free part; the real ball is drawn ${f(lifts[0])} to ${f(lifts[lifts.length - 1])} px above its stand-in (the middle one ${f(lifts[Math.floor(lifts.length / 2)])}), ${f(sideways)} px sideways at most; of ${LENS_LINES} lens lines read at the drawn ball and at the stand-in: ${differ} places differ, ${barUp} reach the bar of ${rule.lensClear} only at the drawn ball and ${barDown} only at the stand-in, ${leastUp} have a line clear only at the drawn ball and ${leastDown} only at the stand-in`);
    }, 300_000);
  }
});
