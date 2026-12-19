// Row 175 (kit/REQUESTS.md; the lead's (1760), 4 and (1766), 4): at a laptop a hang by a click and a hang by Enter
// must land near where the visitor pointed and whole in the part of the window the interface leaves free, or the
// page says its line and hangs nothing. This file holds that, in Node, against the scene itself.
//
// IT FAILS TODAY, and is meant to: the rule that names the hang point (src/scenes/placing.ts, nearestSeenFit) is
// bounded in metres alone (config/showcase.json, seenPlace.withinM), with no bound in the window, so at the nearest
// view the ball hangs hundreds of pixels from the click. Nothing under src is changed by this file. Each case below
// is one window, one view, one turn and one way of hanging; a failing case names its worst hangs.
//
// THE ASK is made here as the page makes it today: the scene's pick, then applyHang (src/ui/mount.ts, onTree and
// onPoint; src/ui/actions.ts). For Enter: applyHang at the marker's place with the scene's question of the box
// (mount.ts, ctx.out). When the mend lands, wherever it lands, `clickAsk` and `enterAsk` are the two functions to
// keep true to the page; the rule under test stays as it is written here.
//
// WHAT IS MEASURED: the page's own numbers (the scene's placeDrawn and place), not drawn pixels. Whether the ball
// is hidden by the fir's needles is not read here: how many lens lines a hang needs is not ruled yet ((1766), 2).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf, type Design, type Ornament } from '../src/app/design';
import { wheeled } from '../src/app/gestures';
import { openingView, type View } from '../src/app/view';
import { createBlockout } from '../src/scenes/blockout';
import { landingOf } from '../src/scenes/landing';
import type { WouldHang } from '../src/scenes/pointing';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { applyHang, noPlaceWords } from '../src/ui/actions';
import { copy } from '../src/ui/copy';
import { freeArea } from '../src/ui/layout';
import { setLook } from '../src/core/lookSettings';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx = { cat, defaults: config.defaults, seed: config.seed };

/**
 * THE BAND, the one number of this file, in CSS pixels: how far past its own radius the ball's middle may lie from
 * the place the visitor pointed at. Today the least touch size (config screens.minTouchPx, 44), the band of the
 * near miss (ruling (1726), 4). The lead rules it ((1766), 2); the figures below count 100 px beside it.
 */
const BAND = config.screens.minTouchPx;
/** A second band the figures count beside the first, for the ruling. It decides nothing. */
const BAND_BESIDE = 100;
/** The clicks: one every so many CSS pixels over the free part of the window. */
const STEP = 40;
/** Where the wheel is turned, as a share of the window's height (the rooms builder's walk: y 488 of 900). */
const WHEEL_AT = 488 / 900;
/** The views: the zoom the page shows, and the notches of the wheel that bring it (100 px a notch, ten the whole way). */
const VIEWS: readonly (readonly [string, number])[] = [['1.0x', 0], ['2.0x', 5], ['4.0x', 10]];
/** The windows, each with the turns of the tree it is asked at, in degrees. */
const WINDOWS: readonly (readonly [number, number, readonly number[]])[] = [[1440, 900, [0, 50, 120, 200, 300]], [1280, 720, [0]], [1024, 768, [0]]];
/** The ball of the walks: the rooms builder's and hold c3's. */
const KIND: Omit<Ornament, 'at'> = { design: 'Mercury', finish: 'Mirror', colour: 'Red', size: 'Medium' };

interface Case { name: string; width: number; height: number; view: string; notches: number; turn: number }
const CASES: Case[] = [];
for (const [width, height, turns] of WINDOWS) for (const [view, notches] of VIEWS) for (const turn of turns) {
  CASES.push({ name: `${width} by ${height} at ${view}, turn ${turn}`, width, height, view, notches, turn });
}

interface Told {
  /** Clicks or presses of Enter asked. */
  asks: number;
  /** A click the pick answered with nothing, or with a hung ball: no hang is asked there. */
  idle: number;
  /** The hang answered none: the page says its line. */
  said: number;
  hangs: number;
  /** The hangs that break the rule, the farthest first, each in words. */
  breaks: { by: number; words: string }[];
  /** Hangs whose ball lies farther than its radius and BAND_BESIDE. */
  beside: number;
  /** Hangs whose ball is not whole in the free part. */
  cut: number;
  /** Clicks where the ring under the mouse and the click answer two places. */
  unlike: number;
  /** How far each hung ball's middle lies from the pointed place. */
  by: number[];
}

const figures: string[] = [];
const f = (v: number, n = 0): string => v.toFixed(n);
const middleOf = (list: number[]): number => (list.length ? [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]! : 0);

describe('row 175: a hang lands near the pointed place and whole in the free part, or the page says its line', () => {
  let design: Design;
  let would: WouldHang;
  let scene: ReturnType<typeof createBlockout>;
  /** The scene's clock, in seconds: moved on at each case, so no glide of the frame is under way. */
  let clock = 0;
  const kept = new Map<string, Told>();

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
    console.log(figures.map((l) => 'HANG-NEAR ' + l).join('\n'));
  });

  /** The scene as the page shows it for a case: a laptop is handed no box; the wheel is turned as src/app/input.ts turns it. */
  const show = (c: Case): View => {
    scene.setWindow({ width: c.width, height: c.height });
    scene.setFree!(null);
    scene.setTime(clock += 2);
    let v: View = { ...openingView(cat), step: 'Ornaments', turn: c.turn };
    scene.setView(v);
    for (let k = 0; k < c.notches; k += 1) {
      v = { ...v, ...wheeled(v, -100, 0, false, c.height * WHEEL_AT, (stance, h) => scene.lineAt?.(stance, h) ?? null), turn: c.turn };
      scene.setView(v);
    }
    scene.setTime(clock += 2);
    return v;
  };

  /** THE ASK of a click, as the page makes it today: the place the ball hangs on, -1 where the page says its line, null where no hang is asked. */
  const clickAsk = (x: number, y: number): number | null => {
    const at = scene.pick!(x, y);
    if (at === null || design.ornaments.some((o) => o.at === at)) return null;
    return applyHang(design, at, KIND, ctx).at;
  };
  /** THE ASK of Enter with the marker on a free place, as the page makes it today. */
  const enterAsk = (marker: number): number =>
    applyHang(design, marker, KIND, { ...ctx, out: (place, w) => scene.outside!(place, w) }).at;

  /** THE RULE: the ball as it is drawn lies within its radius and the band of the pointed place, and whole in the free part. */
  const judge = (c: Case, ball: { x: number; y: number; r: number } | null, px: number, py: number): { by: number; far: boolean; cut: boolean } => {
    if (!ball) return { by: Infinity, far: true, cut: true };
    const box = freeArea(c.width, c.height);
    const by = Math.hypot(ball.x - px, ball.y - py);
    const cut = ball.x - ball.r < box.left * c.width || ball.x + ball.r > box.right * c.width || ball.y - ball.r < 0 || ball.y + ball.r > box.bottom * c.height;
    return { by, far: by > ball.r + BAND, cut };
  };
  const tell = (c: Case, t: Told, way: string, pointed: string, px: number, py: number, hang: number): void => {
    const ball = scene.placeDrawn!(hang, would);
    const j = judge(c, ball, px, py);
    t.hangs += 1;
    if (Number.isFinite(j.by)) t.by.push(j.by);
    if (!ball || j.by > ball.r + BAND_BESIDE) t.beside += 1;
    if (j.cut) t.cut += 1;
    if (j.far || j.cut) t.breaks.push({ by: j.by, words: `${way} ${pointed}: the ball on place ${hang}${ball ? ` at ${f(ball.x)},${f(ball.y)} r ${f(ball.r)}, ${f(j.by)} px away` : ', not in the window'}${j.cut ? ', NOT WHOLE in the free part' : ''}` });
  };

  const clicks = (c: Case): Told => {
    const key = 'click ' + c.name;
    const had = kept.get(key);
    if (had) return had;
    const v = show(c);
    const box = freeArea(c.width, c.height);
    const t: Told = { asks: 0, idle: 0, said: 0, hangs: 0, breaks: [], beside: 0, cut: 0, unlike: 0, by: [] };
    for (let y = STEP / 2; y < box.bottom * c.height; y += STEP) {
      for (let x = Math.ceil(box.left * c.width) + STEP / 2; x < box.right * c.width; x += STEP) {
        t.asks += 1;
        // The ring under the mouse first, as the page asks it (mount.ts, the landing), then the click.
        const ring = landingOf(design, scene.pick!(x, y), KIND, -1, cat, config.seed);
        const hang = clickAsk(x, y);
        if (hang === null) { t.idle += 1; continue; }
        if (ring !== (hang >= 0 ? hang : null)) t.unlike += 1;
        if (hang < 0) { t.said += 1; continue; }
        tell(c, t, 'click', `${x},${y}`, x, y, hang);
      }
    }
    t.breaks.sort((a, b) => b.by - a.by);
    figures.push(`${c.name} (closer ${f(v.closer, 2)}, tilt ${f(v.tilt, 2)}), BY CLICK every ${STEP} px: ${t.asks} clicks, ${t.idle} ask no hang, ${t.said} say the line, ${t.hangs} hang; from the click to the ball the middle one ${f(middleOf(t.by))} px, the farthest ${f(Math.max(0, ...t.by))} px; BREAK THE RULE at the band of ${BAND} px: ${t.breaks.length} (not whole in the free part: ${t.cut}); farther than the radius and ${BAND_BESIDE} px: ${t.beside}; ring and click differ: ${t.unlike}`);
    kept.set(key, t);
    return t;
  };

  const enters = (c: Case): Told => {
    const key = 'enter ' + c.name;
    const had = kept.get(key);
    if (had) return had;
    const v = show(c);
    const tree = treeOf(design.species, design.heightFt, config.seed);
    const t: Told = { asks: 0, idle: 0, said: 0, hangs: 0, breaks: [], beside: 0, cut: 0, unlike: 0, by: [] };
    for (let at = 0; at < tree.hangCount; at += 1) {
      // Where the keys' marker can stand (mount.ts, seenPoints): a place the scene shows that is not outside the free part.
      const point = scene.place!(at);
      if (!point || scene.outside!(at)) continue;
      t.asks += 1;
      if (design.ornaments.some((o) => o.at === at)) { t.idle += 1; continue; }
      const hang = enterAsk(at);
      if (hang < 0) { t.said += 1; continue; }
      // Held against the ball as it would hang on the marker's own place: a ball hangs under its point.
      const own = scene.placeDrawn!(at, would) ?? point;
      tell(c, t, 'Enter', `on place ${at} (its ball at ${f(own.x)},${f(own.y)})`, own.x, own.y, hang);
    }
    t.breaks.sort((a, b) => b.by - a.by);
    figures.push(`${c.name} (closer ${f(v.closer, 2)}, tilt ${f(v.tilt, 2)}), BY ENTER from every place of the marker: ${t.asks} places, ${t.idle} hold a ball, ${t.said} say the line, ${t.hangs} hang; from the marker's own ball to the hung ball the middle one ${f(middleOf(t.by))} px, the farthest ${f(Math.max(0, ...t.by))} px; BREAK THE RULE at the band of ${BAND} px: ${t.breaks.length} (not whole in the free part: ${t.cut}); farther than the radius and ${BAND_BESIDE} px: ${t.beside}`);
    kept.set(key, t);
    return t;
  };

  const words = (t: Told): string =>
    t.breaks.length === 0 ? '' : `${t.breaks.length} of ${t.hangs} hangs break the rule (band ${BAND} px). The worst: ${t.breaks.slice(0, 4).map((b) => b.words).join(' | ')}`;

  describe('by click', () => {
    for (const c of CASES) {
      it(`${c.name}: every click that hangs, hangs near and whole`, () => {
        const t = clicks(c);
        // The case asks something: clicks that hang or say the line.
        expect(t.hangs + t.said).toBeGreaterThan(0);
        expect(t.breaks.length, words(t)).toBe(0);
      }, 240_000);
    }
  });

  describe('by Enter', () => {
    for (const c of CASES) {
      it(`${c.name}: every Enter that hangs, hangs near and whole`, () => {
        const t = enters(c);
        expect(t.hangs + t.said).toBeGreaterThan(0);
        expect(t.breaks.length, words(t)).toBe(0);
      }, 240_000);
    }
  });

  describe('the ring under the mouse', () => {
    for (const c of CASES) {
      it(`${c.name}: the ring stands where the click would hang, and nowhere a click hangs nothing`, () => {
        expect(clicks(c).unlike).toBe(0);
      }, 240_000);
    }
  });

  it('the line the page says where nothing hangs is the line of today, while the tree has room elsewhere', () => {
    // Where the ask answers none the page says this (mount.ts, onPoint; actions.ts, noPlaceWords): pinned by its words.
    expect(noPlaceWords(design, KIND, -1, ctx)).toBe(copy.added.noneHere);
    expect(copy.added.noneHere).toBe('No free spot here. Try another branch, or turn the tree.');
  });
});
