// Row 175 (kit/REQUESTS.md; the lead's (1760), 4 and (1766), 4): at a laptop a hang by a click and a hang by Enter
// must land near where the visitor pointed and whole in the part of the window the interface leaves free, or the
// page says its line and hangs nothing. This file holds that, in Node, against the scene itself.
//
// THE MEND IS TWO (the lead's ruling (1771), 2): A, the scene's rule names a place near the pointed one (nearness
// before sight, else the line; src/scenes/placing.ts, the film builder's); B, the page's own guard refuses a hang
// that is far or not whole, and says its line (src/ui/first.ts, hangNear; src/ui/mount.ts, mayHang). Each case
// below is one window, one view, one turn and one way of hanging, and holds TWO things:
//   1. every hang lies near the pointed place and whole in the free part (B alone makes this true);
//   2. the page says its line ONLY where no place near can take the ball (this wants A: with B alone the scene
//      names a far place, the page refuses it, and a near place that could take the ball stays empty).
// A failing case names its worst hangs and its worst lost clicks. THE GATE of the cut that carries A and B is this
// file at 64 of 64 ((1771), 6).
//
// THE ASK is made here as the page makes it: the scene's pick, then applyHang, then the guard (src/ui/mount.ts,
// onTree, onPoint and mayHang; src/ui/actions.ts). For Enter: applyHang at the marker's place with the scene's
// question of the box (mount.ts, ctx.out), held to the ball as it would hang on the marker's own place. The guard
// is composed here of the page's own parts (hangNear, hangWhole, the scene's outOfFree), and the last case pins
// that mount.ts calls it at the hang and at the ring.
//
// WHAT IS MEASURED: the page's own numbers (the scene's placeDrawn and place), not drawn pixels.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf, type Design, type Ornament } from '../src/app/design';
import { wheeled } from '../src/app/gestures';
import { openingView, type View } from '../src/app/view';
import { createBlockout } from '../src/scenes/blockout';
import { landingOf } from '../src/scenes/landing';
import { OWN_BALL, fitsAt } from '../src/scenes/placing';
import { outOfFree, type WouldHang } from '../src/scenes/pointing';
import { lensClear } from '../src/scenes/seenLens';
import { seenRule } from '../src/scenes/seenPlace';
import * as seenTap from '../src/scenes/seenTap';
import { firstView } from '../src/scenes/themes';
import { aroundFor, treeOf } from '../src/scenes/trees';
import { hangPoint } from '../src/world/tree/grow';
import { readFileSync } from 'node:fs';
import { applyHang, noPlaceWords } from '../src/ui/actions';
import { copy } from '../src/ui/copy';
import { hangNear, hangWhole } from '../src/ui/first';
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
/**
 * The least lens lines a place must have clear to take a ball, where the scene's rule names none yet (the lead's
 * (1771), 4: at least 1). The scene's own number outranks it once it stands: seenRule(cat).lensLeast (the film
 * builder's answer, 8:48 AM MT).
 */
const LEAST = 1;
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
  /** The line said where a place near could take the ball, each in words. */
  lost: string[];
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
  let tree: ReturnType<typeof treeOf>;
  let around: ReturnType<typeof aroundFor>;
  /** The scene's clock, in seconds: moved on at each case, so no glide of the frame is under way. */
  let clock = 0;
  const kept = new Map<string, Told>();

  beforeAll(() => {
    setOrnamentLook(true);
    setLook('fraser', true);
    design = firstView(cat, config.defaults, config.seed);
    would = { family: familyOf(KIND.design, cat), size: KIND.size, design: KIND.design, finish: KIND.finish };
    scene = createBlockout(config, design);
    tree = treeOf(design.species, design.heightFt, config.seed);
    around = aroundFor(design, config.seed);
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

  /**
   * THE PAGE'S GUARD, composed as the page composes it (src/ui/mount.ts, mayHang): the ball the scene would draw on
   * the place, the band, the scene's own answer of outside, and whole by the scene's question of the layout's box.
   */
  const guard = (c: Case, place: number, px: number, py: number): boolean => {
    const ball = scene.placeDrawn!(place, would);
    const sight = { free: freeArea(c.width, c.height), window: { width: c.width, height: c.height } };
    return hangNear({ film: false, pointed: { x: px, y: py }, ball, band: BAND, outside: scene.outside!(place, would), whole: ball !== null && hangWhole(ball, (x, y) => outOfFree(sight, x, y)) });
  };
  const taken = (at: number): boolean => design.ornaments.some((o) => o.at === at);

  /** What this file reads of a tap: today's kept tap of a pick, and the film builder's `lines` once it stands. */
  interface Tap {
    ball?(place: number, family: string, size: string): { x: number; y: number; r: number } | null;
    lines?(place: number, would: WouldHang): number | null;
    lens?: readonly [number, number, number];
  }

  /** THE ASK of a click, as the page makes it: the place the ball hangs on, -1 where the page says its line, null where no hang is asked. */
  const clickAsk = (c: Case, x: number, y: number): { hang: number | null; at: number | null; tap: Tap | null } => {
    const at = scene.pick!(x, y);
    if (at === null || taken(at)) return { hang: null, at, tap: null };
    // The tap of the pick: read here for the second thing held, and kept again for the hang, which takes it.
    const tap = seenTap.takeTap(tree, at);
    if (tap) seenTap.keepTap(tap);
    const hang = applyHang(design, at, KIND, ctx).at;
    return { hang: hang >= 0 && !guard(c, hang, x, y) ? -1 : hang, at, tap };
  };
  /** THE RING under the mouse, as the page asks it (mount.ts, drawLand): the landing, then the same guard before it is drawn. */
  const ringAsk = (c: Case, x: number, y: number): number | null => {
    const land = landingOf(design, scene.pick!(x, y), KIND, -1, cat, config.seed);
    return land !== null && !taken(land) && !guard(c, land, x, y) ? null : land;
  };
  /** THE ASK of Enter with the marker on a free place, as the page makes it: held to the ball on the marker's own place. */
  const enterAsk = (c: Case, marker: number, own: { x: number; y: number }): number => {
    const hang = applyHang(design, marker, KIND, { ...ctx, out: (place, w) => scene.outside!(place, w) }).at;
    return hang >= 0 && !guard(c, hang, own.x, own.y) ? -1 : hang;
  };

  /**
   * THE SECOND THING HELD: a place near that could take the ball, or -1. A place can take it where it lies within
   * the rule's distance of the picked place (by Enter: of the marker's), the ball as drawn there passes the page's
   * guard (near the pointed place, whole in the free part), the ball fits, no hung ball covers it (the scene's rule
   * of today, placing.ts, the tap's own balls), and the lens has the least lines clear to it. The lines are the
   * tap's own count once the scene gives it (`lines`), else today's lensClear; with no tap (Enter today) none are read.
   */
  const taker = (c: Case, from: number, px: number, py: number, tap: Tap | null): number => {
    const rule = seenRule(cat);
    if (!rule) return -1;
    const least = (rule as { lensLeast?: number }).lensLeast ?? LEAST;
    const size = cat.ornamentSizes.indexOf(KIND.size);
    const a = hangPoint(tree, from);
    const hung: { x: number; y: number; r: number }[] = [];
    for (const o of design.ornaments) {
      const b = tap?.ball?.(o.at, familyOf(o.design, cat), o.size) ?? null;
      if (b) hung.push(b);
    }
    for (let i = 0; i < tree.hangCount; i += 1) {
      const p = hangPoint(tree, i);
      if (Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z) > rule.withinM) continue;
      if (!guard(c, i, px, py)) continue;
      if (!fitsAt(tree, around, cat, design.ornaments, { ...KIND, at: i }, -1)) continue;
      const b = tap?.ball?.(i, would.family, KIND.size) ?? null;
      if (b && hung.some((h) => Math.hypot(b.x - h.x, b.y - h.y) < OWN_BALL * Math.max(b.r, h.r))) continue;
      if (tap && (tap.lines || tap.lens)) {
        const lines = tap.lines ? tap.lines(i, would) : lensClear(tree, i, size, tap.lens!);
        if ((lines ?? 0) < least) continue;
      }
      return i;
    }
    return -1;
  };
  /** The scene's window for a hang with no tap, once the film builder gives it (src/scenes/seenTap.ts, keysTap); null today. */
  const keysTap = (at: number): Tap | null =>
    (seenTap as unknown as { keysTap?: (tree: unknown, at: number, would: WouldHang) => Tap | null }).keysTap?.(tree, at, would) ?? null;
  const lostAt = (c: Case, way: string, pointed: string, from: number, px: number, py: number, tap: Tap | null): string | null => {
    const i = taker(c, from, px, py, tap);
    if (i < 0) return null;
    const ball = scene.placeDrawn!(i, would)!;
    return `${way} ${pointed} says the line, yet place ${i} could take the ball at ${f(ball.x)},${f(ball.y)} r ${f(ball.r)}, ${f(Math.hypot(ball.x - px, ball.y - py))} px away`;
  };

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
    const t: Told = { asks: 0, idle: 0, said: 0, hangs: 0, breaks: [], beside: 0, cut: 0, lost: [], unlike: 0, by: [] };
    for (let y = STEP / 2; y < box.bottom * c.height; y += STEP) {
      for (let x = Math.ceil(box.left * c.width) + STEP / 2; x < box.right * c.width; x += STEP) {
        t.asks += 1;
        // The ring under the mouse first, as the page asks it (mount.ts, the landing), then the click.
        const ring = ringAsk(c, x, y);
        const { hang, at, tap } = clickAsk(c, x, y);
        if (hang === null || at === null) { t.idle += 1; continue; }
        if (ring !== (hang >= 0 ? hang : null)) t.unlike += 1;
        if (hang < 0) {
          t.said += 1;
          const lost = lostAt(c, 'click', `${x},${y}`, at, x, y, tap);
          if (lost) t.lost.push(lost);
          continue;
        }
        tell(c, t, 'click', `${x},${y}`, x, y, hang);
      }
    }
    t.breaks.sort((a, b) => b.by - a.by);
    figures.push(`${c.name} (closer ${f(v.closer, 2)}, tilt ${f(v.tilt, 2)}), BY CLICK every ${STEP} px: ${t.asks} clicks, ${t.idle} ask no hang, ${t.said} say the line, ${t.hangs} hang; from the click to the ball the middle one ${f(middleOf(t.by))} px, the farthest ${f(Math.max(0, ...t.by))} px; BREAK THE RULE at the band of ${BAND} px: ${t.breaks.length} (not whole in the free part: ${t.cut}); farther than the radius and ${BAND_BESIDE} px: ${t.beside}; THE LINE SAID WHERE A NEAR PLACE COULD TAKE THE BALL: ${t.lost.length} of ${t.said}; ring and click differ: ${t.unlike}`);
    kept.set(key, t);
    return t;
  };

  const enters = (c: Case): Told => {
    const key = 'enter ' + c.name;
    const had = kept.get(key);
    if (had) return had;
    const v = show(c);
    const tree = treeOf(design.species, design.heightFt, config.seed);
    const t: Told = { asks: 0, idle: 0, said: 0, hangs: 0, breaks: [], beside: 0, cut: 0, lost: [], unlike: 0, by: [] };
    for (let at = 0; at < tree.hangCount; at += 1) {
      // Where the keys' marker can stand (mount.ts, seenPoints): a place the scene shows that is not outside the free part.
      const point = scene.place!(at);
      if (!point || scene.outside!(at)) continue;
      t.asks += 1;
      if (design.ornaments.some((o) => o.at === at)) { t.idle += 1; continue; }
      // Held against the ball as it would hang on the marker's own place: a ball hangs under its point.
      const own = scene.placeDrawn!(at, would) ?? point;
      const hang = enterAsk(c, at, own);
      if (hang < 0) {
        t.said += 1;
        const lost = lostAt(c, 'Enter', `on place ${at}`, at, own.x, own.y, keysTap(at));
        if (lost) t.lost.push(lost);
        continue;
      }
      tell(c, t, 'Enter', `on place ${at} (its ball at ${f(own.x)},${f(own.y)})`, own.x, own.y, hang);
    }
    t.breaks.sort((a, b) => b.by - a.by);
    figures.push(`${c.name} (closer ${f(v.closer, 2)}, tilt ${f(v.tilt, 2)}), BY ENTER from every place of the marker: ${t.asks} places, ${t.idle} hold a ball, ${t.said} say the line, ${t.hangs} hang; from the marker's own ball to the hung ball the middle one ${f(middleOf(t.by))} px, the farthest ${f(Math.max(0, ...t.by))} px; BREAK THE RULE at the band of ${BAND} px: ${t.breaks.length} (not whole in the free part: ${t.cut}); farther than the radius and ${BAND_BESIDE} px: ${t.beside}; THE LINE SAID WHERE A NEAR PLACE COULD TAKE THE BALL: ${t.lost.length} of ${t.said}`);
    kept.set(key, t);
    return t;
  };

  const words = (t: Told): string =>
    (t.breaks.length === 0 ? '' : `${t.breaks.length} of ${t.hangs} hangs break the rule (band ${BAND} px). The worst: ${t.breaks.slice(0, 4).map((b) => b.words).join(' | ')}. `) +
    (t.lost.length === 0 ? '' : `${t.lost.length} of ${t.said} times the page says its line where a near place could take the ball. The first: ${t.lost.slice(0, 4).join(' | ')}`);

  describe('by click', () => {
    for (const c of CASES) {
      it(`${c.name}: every click that hangs, hangs near and whole, and the line is said only where no near place can take the ball`, () => {
        const t = clicks(c);
        // The case asks something: clicks that hang or say the line.
        expect(t.hangs + t.said).toBeGreaterThan(0);
        expect(t.breaks.length + t.lost.length, words(t)).toBe(0);
      }, 240_000);
    }
  });

  describe('by Enter', () => {
    for (const c of CASES) {
      it(`${c.name}: every Enter that hangs, hangs near and whole, and the line is said only where no near place can take the ball`, () => {
        const t = enters(c);
        expect(t.hangs + t.said).toBeGreaterThan(0);
        expect(t.breaks.length + t.lost.length, words(t)).toBe(0);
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
    // The guard this file composes is the one the page calls: at the hang, at the ring, with the band of the config.
    const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
    expect(mount).toContain('if (o.at >= 0 && !mayHang(o.at, kind, pointed)) o = { ...o, at: -1 };');
    expect(mount).toContain('!mayHang(landAt, kind, landPointer)) p = null;');
    expect(mount).toContain('return hangNear({ film: false, pointed, ball, band: config.screens.minTouchPx,');
    expect(mount).toContain("pointedAt = { x, y };\n    return onPoint(at) !== 'idle';");
    expect(mount).toContain('hangWhole(ball, (x, y) => outOfFree(sight, x, y))');
  });
});
