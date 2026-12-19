// Row 175, the Move (the lead's ruling (1779), 6): a ball moved by a click must land near where the visitor pointed
// and whole in the part of the window the interface leaves free, or nothing moves and the page says its line. The
// Move follows the same rule of the scene as the hang (src/scenes/placing.ts, moveOrnament and nearestSeenFit), so
// near the tree it can land as far from the click as a hang did. This file holds it in Node, against the scene
// itself, beside tests/ui-hang-near.test.ts (the gate of the hang, which this file does not touch).
//
// THE ASK is made here as the page makes it: the scene's pick, then applyMove (src/ui/mount.ts, onTree and onPoint;
// src/ui/actions.ts), then the page's guard where the page has one. `moveAsk` and `ringAsk` are the two functions
// to keep true to the page.
//
// WHAT IS MEASURED: the page's own numbers (the scene's placeDrawn), not drawn pixels. Whether the line is said
// where a near place could take the ball is counted in no case here: that is the scene's rule (A), held for the
// hang by the gate.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf, type Design, type Ornament } from '../src/app/design';
import { wheeled } from '../src/app/gestures';
import { openingView, type View } from '../src/app/view';
import { createBlockout } from '../src/scenes/blockout';
import { landingOf } from '../src/scenes/landing';
import { outOfFree, type WouldHang } from '../src/scenes/pointing';
import { firstView } from '../src/scenes/themes';
import { applyMove, noPlaceWords } from '../src/ui/actions';
import { copy } from '../src/ui/copy';
import { hangNear, hangWhole } from '../src/ui/first';
import { freeArea } from '../src/ui/layout';
import { setLook } from '../src/core/lookSettings';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx = { cat, defaults: config.defaults, seed: config.seed };

/** THE BAND, in CSS pixels: the least touch size of the config, the one place the hang's guard takes it from too. */
const BAND = config.screens.minTouchPx;
/** The clicks: one every so many CSS pixels over the free part of the window. */
const STEP = 40;
/** Where the wheel is turned, as a share of the window's height (as in the gate of the hang). */
const WHEEL_AT = 488 / 900;
/** The views: the zoom the page shows, and the notches of the wheel that bring it. */
const VIEWS: readonly (readonly [string, number])[] = [['1.0x', 0], ['2.0x', 5], ['4.0x', 10]];
/** The windows, each with the turns of the tree it is asked at, in degrees. */
const WINDOWS: readonly (readonly [number, number, readonly number[]])[] = [[1440, 900, [0, 120]], [1280, 720, [0]]];

interface Case { name: string; width: number; height: number; view: string; notches: number; turn: number }
const CASES: Case[] = [];
for (const [width, height, turns] of WINDOWS) for (const [view, notches] of VIEWS) for (const turn of turns) {
  CASES.push({ name: `${width} by ${height} at ${view}, turn ${turn}`, width, height, view, notches, turn });
}

interface Told {
  asks: number;
  /** A click the pick answered with nothing, or with a hung ball: no move is asked there. */
  idle: number;
  /** The move answered none: nothing moves and the page says its line. */
  said: number;
  moves: number;
  /** The moves that break the rule, the farthest first, each in words. */
  breaks: { by: number; words: string }[];
  /** Moves whose ball is not whole in the free part. */
  cut: number;
  /** Clicks where the ring under the mouse and the click answer two places. */
  unlike: number;
  by: number[];
}

const figures: string[] = [];
const f = (v: number, n = 0): string => v.toFixed(n);
const middleOf = (list: number[]): number => (list.length ? [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]! : 0);

describe('row 175, the Move: a moved ball lands near the pointed place and whole in the free part, or nothing moves and the page says its line', () => {
  let design: Design;
  /** The ball that is moved: the first the opening tree carries. */
  let moved: Ornament;
  let would: WouldHang;
  let scene: ReturnType<typeof createBlockout>;
  let clock = 0;
  const kept = new Map<string, Told>();

  beforeAll(() => {
    setOrnamentLook(true);
    setLook('fraser', true);
    design = firstView(cat, config.defaults, config.seed);
    moved = design.ornaments[0]!;
    would = { family: familyOf(moved.design, cat), size: moved.size, design: moved.design, finish: moved.finish };
    scene = createBlockout(config, design);
  }, 120_000);

  afterAll(() => {
    scene?.dispose();
    setOrnamentLook(null);
    setLook('fraser', false);
    console.log(figures.map((l) => 'MOVE-NEAR ' + l).join('\n'));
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
  const taken = (at: number): boolean => design.ornaments.some((o) => o.at === at);

  /**
   * THE PAGE'S GUARD, composed as the page composes it (src/ui/mount.ts, mayHang), for the ball that moves: the
   * ball the scene would draw on the place, the band, the scene's answer of outside, whole by the scene's question
   * of the layout's box.
   */
  const guard = (c: Case, place: number, px: number, py: number): boolean => {
    const ball = scene.placeDrawn!(place, would);
    const sight = { free: freeArea(c.width, c.height), window: { width: c.width, height: c.height } };
    return hangNear({ film: false, pointed: { x: px, y: py }, ball, band: BAND, outside: scene.outside!(place, would), whole: ball !== null && hangWhole(ball, (x, y) => outOfFree(sight, x, y)) });
  };

  /** THE ASK of a click with Move armed, as the page makes it: the place the ball moves to, -1 where the page says its line, null where no move is asked. */
  const moveAsk = (c: Case, x: number, y: number): number | null => {
    const at = scene.pick!(x, y);
    if (at === null || taken(at)) return null;
    const to = applyMove(design, moved.at, at, ctx).at;
    return to >= 0 && !guard(c, to, x, y) ? -1 : to;
  };
  /** THE RING under the mouse with Move armed, as the page asks it (mount.ts, drawLand): the landing, then the same guard before it is drawn. */
  const ringAsk = (c: Case, x: number, y: number): number | null => {
    const land = landingOf(design, scene.pick!(x, y), null, moved.at, cat, config.seed);
    return land !== null && !taken(land) && !guard(c, land, x, y) ? null : land;
  };

  /** THE RULE: the ball as it is drawn lies within its radius and the band of the pointed place, and whole in the free part. */
  const judge = (c: Case, ball: { x: number; y: number; r: number } | null, px: number, py: number): { by: number; far: boolean; cut: boolean } => {
    if (!ball) return { by: Infinity, far: true, cut: true };
    const box = freeArea(c.width, c.height);
    const by = Math.hypot(ball.x - px, ball.y - py);
    const cut = ball.x - ball.r < box.left * c.width || ball.x + ball.r > box.right * c.width || ball.y - ball.r < 0 || ball.y + ball.r > box.bottom * c.height;
    return { by, far: by > ball.r + BAND, cut };
  };

  const clicks = (c: Case): Told => {
    const had = kept.get(c.name);
    if (had) return had;
    const v = show(c);
    const box = freeArea(c.width, c.height);
    const t: Told = { asks: 0, idle: 0, said: 0, moves: 0, breaks: [], cut: 0, unlike: 0, by: [] };
    for (let y = STEP / 2; y < box.bottom * c.height; y += STEP) {
      for (let x = Math.ceil(box.left * c.width) + STEP / 2; x < box.right * c.width; x += STEP) {
        t.asks += 1;
        const ring = ringAsk(c, x, y);
        const to = moveAsk(c, x, y);
        if (to === null) { t.idle += 1; continue; }
        if (ring !== (to >= 0 ? to : null)) t.unlike += 1;
        if (to < 0) { t.said += 1; continue; }
        const ball = scene.placeDrawn!(to, would);
        const j = judge(c, ball, x, y);
        t.moves += 1;
        if (Number.isFinite(j.by)) t.by.push(j.by);
        if (j.cut) t.cut += 1;
        if (j.far || j.cut) t.breaks.push({ by: j.by, words: `click ${x},${y}: the ball on place ${to}${to === moved.at ? ' (its own)' : ''}${ball ? ` at ${f(ball.x)},${f(ball.y)} r ${f(ball.r)}, ${f(j.by)} px away` : ', not in the window'}${j.cut ? ', NOT WHOLE in the free part' : ''}` });
      }
    }
    t.breaks.sort((a, b) => b.by - a.by);
    figures.push(`${c.name} (closer ${f(v.closer, 2)}, tilt ${f(v.tilt, 2)}), MOVE BY CLICK every ${STEP} px, the ball of place ${moved.at} (${moved.design}, ${moved.size}): ${t.asks} clicks, ${t.idle} ask no move, ${t.said} say the line, ${t.moves} move; from the click to the ball the middle one ${f(middleOf(t.by))} px, the farthest ${f(Math.max(0, ...t.by))} px; BREAK THE RULE at the band of ${BAND} px: ${t.breaks.length} (not whole in the free part: ${t.cut}); ring and click differ: ${t.unlike}`);
    kept.set(c.name, t);
    return t;
  };

  const words = (t: Told): string =>
    t.breaks.length === 0 ? '' : `${t.breaks.length} of ${t.moves} moves break the rule (band ${BAND} px). The worst: ${t.breaks.slice(0, 4).map((b) => b.words).join(' | ')}`;

  describe('by click', () => {
    for (const c of CASES) {
      it(`${c.name}: every click that moves the ball, moves it near and whole`, () => {
        const t = clicks(c);
        expect(t.moves + t.said).toBeGreaterThan(0);
        expect(t.breaks.length, words(t)).toBe(0);
      }, 240_000);
    }
  });

  describe('the ring under the mouse', () => {
    for (const c of CASES) {
      it(`${c.name}: the ring stands where the click would move the ball, and nowhere a click moves nothing`, () => {
        expect(clicks(c).unlike).toBe(0);
      }, 240_000);
    }
  });

  it('the line the page says where nothing moves is the line of the hang, while the ball has its own place', () => {
    expect(noPlaceWords(design, null, moved.at, ctx)).toBe(copy.added.noneHere);
    // The guard this file composes is the one the page calls for a Move: at the click and at the ring.
    const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
    expect(mount).toContain('if (o.at >= 0 && carried && !mayHang(o.at, carried, pointed)) o = { ...o, at: -1 };');
    expect(mount).toContain('if (p && !kind && will && landAt !== null && !d.ornaments.some((o) => o.at === landAt) && !mayHang(landAt, will, landPointer)) p = null;');
    expect(mount).toContain('say(noPlaceWords(d, null, from, ctx));');
  });
});
