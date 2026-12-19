// Row 170 (kit/REQUESTS.md; the lead's (1603)): on the page a free place whose would-hang ball's drawn middle lies
// outside the part of the window the interface leaves free is passed over, as a buried one is: the nearest free one
// in reach inside the box answers; none inside, the place says none. The box is the one the frame already uses. A
// hung ball is left as it is. Off in a frame of the film.
//
// The pins: (a) at 1024 by 640 the box the frame works out begins at the panel's right edge, and no ring and no
// hang lies left of it; (b) at 390 with the sheet up no place under the sheet answers; (c) the ring under the mouse
// and the click answer alike at every pointer, so the ring never shows where a click would not hang.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf, type Design, type Ornament } from '../src/app/design';
import { openingView } from '../src/app/view';
import { createBlockout, viewCamera, viewTurn } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { landingOf } from '../src/scenes/landing';
import { discOutOfFree, forgetDrawn, outOfFree, pickAt, pictureDrawn, placeDrawn, placeOf, tapOf, type Sight, type WouldHang } from '../src/scenes/pointing';
import { seenRule } from '../src/scenes/seenPlace';
import { keepTap, takeTap } from '../src/scenes/seenTap';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { applyHang } from '../src/ui/actions';
import { freeArea, type FreeArea } from '../src/ui/layout';
import { SHEET_MOST, sheetFree } from '../src/ui/sheet';
import { setLook } from '../src/core/lookSettings';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';
import { buildTimeline } from '../src/film/timeline';
import type { ShotsFile } from '../src/film/cut';
import shots from '../cut/shots.json';

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx = { cat, defaults: config.defaults, seed: config.seed };
const REACH = ((config.screens as unknown as { minTouchPx?: number }).minTouchPx ?? 44) / 2;
const RULE = seenRule(cat);
/** Row 175: the band of the hang's bound in the window, as the scene hands it to its sight (config screens.minTouchPx). */
const BAND = REACH * 2;
/** The panel's right edge in CSS pixels, as the interface builder gave it (the lead's (1614), 2). */
const PANEL_RIGHT: [number, number, number][] = [[1024, 640, 349.93], [1024, 768, 391.08], [1280, 720, 393.67], [1280, 800, 437.41], [1440, 900, 492.09], [1920, 1080, 616.0]];
const figures: string[] = [];
/**
 * Every answer at the pointers of `plainSights` below, as one number: made by this same code (the pick, the ring's
 * place and the click's place at each pointer), and held here. It was head 46cac62f's (2d, before row 170),
 * '6792b8e30054f46d', until row 175 (the lead's (1770), 4) gave the hang its one rule of the window: the bound of
 * the band, nearness before sight, the least lens lines, the ball read where it is drawn. Since then it is the
 * number of the head that built that rule, held so that a later change of any answer is seen.
 */
const ANSWERS_ROW_175 = '0d83fdba170a3608';

describe('row 170: a free place outside the part of the window left free is passed over', () => {
  let design: Design;
  let kind: Omit<Ornament, 'at'>;
  let would: WouldHang;
  let scene: ReturnType<typeof createBlockout>;
  /** The scene's clock, in seconds: moved on by the tests that change the box, so a glide of the frame has ended. */
  let clock = 0;

  beforeAll(() => {
    setOrnamentLook(true);
    setLook('fraser', true);
    design = firstView(cat, config.defaults, config.seed);
    const { at: _at, ...first } = design.ornaments[0]!;
    kind = { ...first, size: 'Medium' };
    would = { family: familyOf(kind.design, cat), size: kind.size, design: kind.design, finish: kind.finish };
    scene = createBlockout(config, design);
  }, 120_000);

  afterAll(() => {
    scene?.dispose();
    setOrnamentLook(null);
    setLook('fraser', false);
    console.log(figures.map((l) => 'FIGURE ' + l).join('\n'));
  });

  /** Every pointer of a grid over the window: the ring (the pick, then the landing) and the click (the pick, then the hang). */
  const walk = (width: number, height: number, step: number, each: (x: number, y: number, ring: number | null, hang: number) => void): void => {
    for (let y = step / 2; y < height; y += step) {
      for (let x = step / 2; x < width; x += step) {
        const ring = landingOf(design, scene.pick!(x, y), kind, -1, cat, config.seed);
        const at = scene.pick!(x, y);
        each(x, y, ring, at === null || design.ornaments.some((o) => o.at === at) ? -1 : applyHang(design, at, kind, ctx).at);
      }
    }
  };
  /** The free places in sight whose would-hang ball's drawn middle lies outside the box. */
  const hiddenPlaces = (box: FreeArea, win: { width: number; height: number }): number => {
    const tree = treeOf(design.species, design.heightFt, config.seed);
    const taken = new Set(design.ornaments.map((o) => o.at));
    let n = 0;
    for (let i = 0; i < tree.hangCount; i += 1) {
      if (taken.has(i)) continue;
      const p = scene.placeDrawn!(i, would);
      if (p && outOfFree({ free: box, window: win }, p.x, p.y)) n += 1;
    }
    return n;
  };

  it('pin (a): the box the frame works out begins at the panel\'s right edge, at each window the interface builder gave', () => {
    for (const [w, h, edge] of PANEL_RIGHT) {
      const left = freeArea(w, h).left * w;
      // On the edge, to the hundredth of a pixel the edge was given in; never left of it by more.
      expect(left, `${w} by ${h}`).toBeGreaterThanOrEqual(edge - 0.006);
      expect(left, `${w} by ${h}`).toBeLessThanOrEqual(edge + 0.006);
    }
    figures.push(`pin (a): the box's left edge in px: ${PANEL_RIGHT.map(([w, h]) => `${w} by ${h}: ${(freeArea(w, h).left * w).toFixed(2)}`).join('; ')}`);
  });

  it('pin (a) and (c) at 1024 by 640, the panel at the left: no ring and no hang lies left of the panel\'s edge, and the two answer alike at every pointer', () => {
    const win = { width: 1024, height: 640 };
    const box = freeArea(win.width, win.height);
    const edge = box.left * win.width;
    scene.setWindow(win);
    expect(scene.free).toBeNull();
    const told: string[] = [];
    for (const [name, closer, turn] of [['the whole tree', 0, 0], ['the nearest view', 1, 0], ['the nearest view, turned', 1, 50], ['half way in, turned back', 0.5, 300]] as const) {
      scene.setView({ ...openingView(cat), closer, turn });
      const hidden = hiddenPlaces(box, win);
      let rings = 0, none = 0, unlike = 0, under = 0, least = Infinity;
      walk(win.width, win.height, 16, (_x, _y, ring, hang) => {
        if (ring !== (hang >= 0 ? hang : null)) unlike += 1;
        if (ring === null) { none += 1; return; }
        rings += 1;
        const p = scene.placeDrawn!(ring, would);
        if (!p) { under += 1; return; }
        least = Math.min(least, p.x);
        if (p.x < edge) under += 1;
      });
      told.push(`${name}: ${hidden} free places in sight would hang under the panel; ${rings} pointers with a ring, ${none} with none; rings left of the edge ${under}; the leftmost ring's middle at x ${Number.isFinite(least) ? least.toFixed(1) : '-'}; ring and click unlike ${unlike}`);
      expect(unlike, name).toBe(0);
      expect(under, name).toBe(0);
      expect(rings, name).toBeGreaterThan(0);
    }
    figures.push(`1024 by 640, the edge at x ${edge.toFixed(2)}: ${told.join(' | ')}`);
    // The pin bites: at the nearest view places in sight do lie under the panel.
    scene.setView({ ...openingView(cat), closer: 1, turn: 0 });
    expect(hiddenPlaces(box, win)).toBeGreaterThan(0);
  });

  it('pin (b) and (c) at 390 with the sheet up: no place under the sheet answers, and the ring and the click answer alike', () => {
    const win = { width: 390, height: 844 };
    scene.setWindow(win);
    // The sheet as high as it goes: its top at the share of the window SHEET_MOST leaves.
    const box = sheetFree(freeArea(win.width, win.height), win.height * (1 - SHEET_MOST), win.height);
    scene.setFree!(box);
    // The frame glides to its new place over a part of a second: the clock is moved past it.
    scene.setTime(clock += 2);
    const foot = box.bottom * win.height;
    const told: string[] = [];
    let hiddenMost = 0;
    for (const [name, closer, turn] of [['the whole tree', 0, 0], ['the nearest view', 1, 0], ['the nearest view, turned', 1, 50]] as const) {
      scene.setView({ ...openingView(cat), closer, turn });
      const hidden = hiddenPlaces(box, win);
      hiddenMost = Math.max(hiddenMost, hidden);
      let rings = 0, unlike = 0, out = 0, lowest = -Infinity;
      walk(win.width, win.height, 13, (_x, _y, ring, hang) => {
        if (ring !== (hang >= 0 ? hang : null)) unlike += 1;
        if (ring === null) return;
        rings += 1;
        const p = scene.placeDrawn!(ring, would);
        if (!p) { out += 1; return; }
        lowest = Math.max(lowest, p.y);
        if (outOfFree({ free: box, window: win }, p.x, p.y)) out += 1;
      });
      told.push(`${name}: ${hidden} free places in sight would hang outside the box; ${rings} pointers with a ring; rings outside the box ${out}; the lowest ring's middle at y ${Number.isFinite(lowest) ? lowest.toFixed(1) : '-'}; ring and click unlike ${unlike}`);
      expect(unlike, name).toBe(0);
      expect(out, name).toBe(0);
    }
    // The sheet taken down to its low bar (its top 120 px above the window's foot: the test's own figure, the page
    // measures the sheet's box): the scene is told, the glide of the frame is let end, and the places where the
    // raised sheet stood answer again.
    const low = sheetFree(freeArea(win.width, win.height), win.height - 120, win.height);
    scene.setFree!(low);
    scene.setTime(clock += 2);
    scene.setView({ ...openingView(cat), closer: 1, turn: 0 });
    let again = 0, unlikeDown = 0;
    walk(win.width, win.height, 13, (_x, _y, ring, hang) => {
      if (ring !== (hang >= 0 ? hang : null)) unlikeDown += 1;
      const p = ring === null ? null : scene.placeDrawn!(ring, would);
      if (p && p.y > foot) again += 1;
    });
    scene.setFree!(null);
    scene.setTime(clock += 2);
    figures.push(`390 by 844, the sheet's top at y ${foot.toFixed(1)}: ${told.join(' | ')} | the sheet down to a low bar (its top at y ${(low.bottom * win.height).toFixed(1)}), the nearest view: ${again} rings lie lower than the raised sheet's top`);
    expect(unlikeDown).toBe(0);
    expect(again).toBeGreaterThan(0);
    expect(hiddenMost).toBeGreaterThan(0);
  });

  it('the pick passes over a free place outside the box as it does a buried one, and leaves a hung ball as it is', () => {
    const tree = treeOf(design.species, design.heightFt, config.seed);
    const win = { width: 1024, height: 640 };
    const box = freeArea(win.width, win.height);
    const hung = design.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, cat), size: o.size, design: o.design, finish: o.finish }));
    const taken = new Set(hung.map((o) => o.at));
    const plain: Sight = { tree, ornaments: hung, turn: 0, camera: viewCamera(tree.height, { tilt: 0, closer: 1 }, win), window: win };
    const boxed: Sight = { ...plain, free: box };
    let kept = 0, landed = 0;
    // The page's reach, and three times it (the test's own): places stand far apart at the nearest view, so the wider
    // reach is where a pointer has a place on each side of the edge.
    const count = (reach: number): { same: number; moved: number; fell: number; balls: number } => {
    let same = 0, moved = 0, fell = 0, balls = 0;
    for (let y = 8; y < win.height; y += 12) {
      for (let x = 8; x < win.width; x += 12) {
        const a = pickAt(plain, x, y, reach, RULE, 1, true), b = pickAt(boxed, x, y, reach, RULE, 1, true);
        // With no box told the pick is the one before this row: `free` left out and `free` null are one.
        expect(pickAt({ ...plain, free: null }, x, y, reach, RULE, 1, true)).toBe(a);
        if (a !== null && taken.has(a)) {
          // A hung ball answers as before, under the panel too.
          expect(b).toBe(a);
          balls += 1;
          continue;
        }
        if (a === b) { same += 1; continue; }
        // The answer changed: the old one lay outside the box, and the new one is a free place inside it, in reach.
        const was = placeOf(plain, a!)!, now = placeOf(plain, b!)!;
        expect(outOfFree(boxed, was.x, was.y)).toBe(true);
        expect(taken.has(b!)).toBe(false);
        expect(Math.hypot(now.x - x, now.y - y)).toBeLessThanOrEqual(reach);
        if (outOfFree(boxed, now.x, now.y)) {
          // No open place inside the box is in reach: the nearest free place of all answers, as it does where every
          // place in reach is buried. The landing then says none or names a place inside the box (below).
          expect(b).toBe(pickAt(plain, x, y, reach, null, 1, true));
          fell += 1;
        } else moved += 1;
      }
    }
    return { same, moved, fell, balls };
    };
    const own = count(REACH), wide = count(REACH * 3);
    for (let y = 8; y < win.height; y += 12) {
      for (let x = 8; x < win.width; x += 12) {
        const at = pickAt(boxed, x, y, REACH, RULE, 1, true);
        if (at === null || taken.has(at)) continue;
        const p = placeOf(boxed, at)!;
        if (!outOfFree(boxed, p.x, p.y)) continue;
        keepTap(tapOf(boxed, x, y, at));
        const ring = landingOf(design, at, kind, -1, cat, config.seed);
        if (ring !== null) {
          const q = placeDrawn(boxed, ring, would);
          expect(q).not.toBeNull();
          expect(outOfFree(boxed, q!.x, q!.y)).toBe(false);
          landed += 1;
        }
        kept += 1;
      }
    }
    figures.push(`the pick at 1024 by 640, the nearest view, the page's reach of ${REACH} px: ${own.same} pointers answer as before, ${own.moved} moved from a place outside the box to one inside, ${own.fell} fell back to the nearest free place of all, ${own.balls} on a hung ball as before; at three times that reach: ${wide.same} as before, ${wide.moved} moved inside, ${wide.fell} fell back, ${wide.balls} on a hung ball; at the page's reach ${kept} pointers whose pick still names a place outside the box: ${landed} of them land inside the box, ${kept - landed} land nowhere`);
    // The pick's own passing over is seen at the wider reach; at the page's reach the landing does the work (kept).
    expect(wide.moved).toBeGreaterThan(0);
    expect(own.moved + kept).toBeGreaterThan(0);
    expect(own.balls).toBeGreaterThan(0);
  });

  // ---- By hand, with no scene: sights of the nearest view and the whole tree, with the box and without it. ----
  // The page's pick is told no size (src/main.ts), so the scene asks for the smallest: by hand the same.
  const SIZE = (): number => 0;
  const handSight = (width: number, height: number, closer: number, box: FreeArea | null, framed: FreeArea | null = box): Sight => {
    const tree = treeOf(design.species, design.heightFt, config.seed);
    const win = { width, height };
    const hung = design.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, cat), size: o.size, design: o.design, finish: o.finish }));
    const s: Sight = { tree, ornaments: hung, turn: 0, camera: viewCamera(tree.height, { tilt: 0, closer }, win, null, undefined, framed), window: win, band: BAND };
    return box ? { ...s, free: box } : s;
  };
  /** One ask as the page makes it: the pick, the ring's place (the landing), then the click's place (the pick again, the hang). */
  const ask = (s: Sight, x: number, y: number): { at: number | null; ring: number | null; hang: number } => {
    // Each ask as in a picture of its own: the count of balls measured beside the pointer starts anew (row 169).
    pictureDrawn();
    const at = pickAt(s, x, y, REACH, RULE, SIZE(), true);
    if (at !== null && RULE?.lensClear !== undefined) keepTap(tapOf(s, x, y, at));
    const ring = landingOf(design, at, kind, -1, cat, config.seed);
    if (at !== null && RULE?.lensClear !== undefined) keepTap(tapOf(s, x, y, at));
    const hang = at === null || design.ornaments.some((o) => o.at === at) ? -1 : applyHang(design, at, kind, ctx).at;
    return { at, ring, hang };
  };
  const pointersOf = (s: Sight, step: number): [number, number][] => {
    const g: [number, number][] = [];
    for (let y = step / 2; y < s.window.height; y += step) for (let x = step / 2; x < s.window.width; x += step) g.push([x, y]);
    return g;
  };

  it('pin (d): with no box told every answer is bit for bit the one held since row 175, and so it is with the box wherever the old pick and the old ring lie inside the box', () => {
    // No box: the member left out of the sight, so the tap's word is "not outside" and the pick prefers none.
    const plainSights = [handSight(1024, 640, 1, null, freeArea(1024, 640)), handSight(1024, 640, 0, null, freeArea(1024, 640)), handSight(390, 844, 1, null, freeArea(390, 844))];
    const said: string[] = [];
    let asks = 0;
    // From nothing measured, so the answers do not hang on what was asked before.
    forgetDrawn(plainSights[0]!.tree);
    for (const s of plainSights) for (const [x, y] of pointersOf(s, 24)) { const a = ask(s, x, y); said.push(`${a.at},${a.ring},${a.hang}`); asks += 1; }
    const answers = createHash('sha256').update(said.join(';')).digest('hex').slice(0, 16);
    figures.push(`pin (d): ${asks} asks with no box told, their answers as one number: ${answers}; held since row 175: ${ANSWERS_ROW_175}`);
    expect(answers).toBe(ANSWERS_ROW_175);
    // A tap whose member is left out answers as the tap of a sight with no box.
    const boxed = handSight(1024, 640, 1, freeArea(1024, 640)), plain = plainSights[0]!;
    const taken = new Set(design.ornaments.map((o) => o.at));
    let held = 0, heldRings = 0, bare = 0;
    for (const [x, y] of pointersOf(boxed, 24)) {
      const was = ask(plain, x, y);
      if (was.at === null || taken.has(was.at)) continue;
      // The member left out: the landing of the plain pick under a tap of the boxed sight that says nothing of the box.
      const { out: _out, ...mute } = tapOf(boxed, x, y, was.at);
      keepTap(mute);
      expect(landingOf(design, was.at, kind, -1, cat, config.seed)).toBe(was.ring);
      bare += 1;
      // Where the old pick's place and the old ring's place both lie inside the box (or there was no ring), the box
      // changes nothing: the pick is the same, and the landing loses no place it would have named.
      const outside = (q: { x: number; y: number } | null): boolean => q === null || outOfFree(boxed, q.x, q.y);
      if (outside(placeOf(boxed, was.at))) continue;
      // Row 175: the ring's ball is asked by its whole drawn disc.
      const ringBall = was.ring === null ? null : placeDrawn(boxed, was.ring, would);
      if (was.ring !== null && (ringBall === null || discOutOfFree(boxed, ringBall))) continue;
      const now = ask(boxed, x, y);
      expect([now.at, now.ring, now.hang], `pointer ${x}, ${y}`).toEqual([was.at, was.ring, was.hang]);
      held += 1;
      if (now.ring !== null) heldRings += 1;
    }
    figures.push(`pin (d), 1024 by 640, the nearest view: ${bare} asks on a free place answer as before under a tap with the member left out; at ${held} of them the old pick's place and the old ring's place lie inside the box, and each answers as with no box (${heldRings} with a ring)`);
    expect(held).toBeGreaterThanOrEqual(30);
    expect(heldRings).toBeGreaterThanOrEqual(30);
  });

  it('the case of the walk of the live page ((1663)): 1440 by 900, the nearest view (4.0x), the panel open: no ring and no hang under the panel, at the mouse of that walk and over the window, at five turns', () => {
    const win = { width: 1440, height: 900 };
    const box = freeArea(win.width, win.height);
    const edge = box.left * win.width;
    // As the page asks: the scene itself, handed no box at a laptop, at the nearest view.
    scene.setWindow(win);
    scene.setFree!(null);
    scene.setTime(clock += 2);
    scene.setView({ ...openingView(cat), closer: 1, turn: 0 });
    expect(hiddenPlaces(box, win)).toBeGreaterThan(0);
    let rings = 0, unlike = 0, under = 0;
    walk(win.width, win.height, 16, (_x, _y, ring, hang) => {
      if (ring !== (hang >= 0 ? hang : null)) unlike += 1;
      if (ring === null) return;
      rings += 1;
      const p = scene.placeDrawn!(ring, would);
      if (!p || p.x < edge) under += 1;
    });
    expect(unlike).toBe(0);
    expect(under).toBe(0);
    expect(rings).toBeGreaterThan(0);
    // By hand, the same lens with the box and with none (the rule before this row), the tree at five turns.
    const told: string[] = [];
    let wasUnder = 0, nowUnder = 0, nowUnlike = 0, far = 0, farAt = '';
    for (const deg of [0, 50, 120, 200, 300]) {
      const turn = (deg * Math.PI) / 180;
      const plain: Sight = { ...handSight(win.width, win.height, 1, null, box), turn };
      const boxed: Sight = { ...handSight(win.width, win.height, 1, box), turn };
      const where = (s: Sight, at: number | null): string => {
        const p = at === null ? null : placeDrawn(s, at, would);
        return at === null ? 'none' : p ? `place ${at} at ${p.x.toFixed(0)},${p.y.toFixed(0)}` : `place ${at}, not in the window`;
      };
      // The mouse of the walk.
      const was = ask(plain, 660, 160), is = ask(boxed, 660, 160);
      told.push(`turn ${deg}: before ${where(plain, was.ring)}, now ${where(boxed, is.ring)}`);
      expect(is.ring).toBe(is.hang >= 0 ? is.hang : null);
      for (const [x, y] of pointersOf(plain, 24)) {
        const a = ask(plain, x, y);
        if (a.ring !== null) {
          const p = placeDrawn(plain, a.ring, would);
          if (!p || p.x < edge) {
            wasUnder += 1;
            const d = p ? Math.hypot(p.x - x, p.y - y) : 0;
            if (d > far) { far = d; farAt = `the mouse at ${x},${y}, the ring at ${p!.x.toFixed(0)},${p!.y.toFixed(0)}, turn ${deg}`; }
          }
        }
        const b = ask(boxed, x, y);
        if (b.ring !== (b.hang >= 0 ? b.hang : null)) nowUnlike += 1;
        if (b.ring !== null) {
          const q = placeDrawn(boxed, b.ring, would);
          if (!q || q.x < edge) nowUnder += 1;
        }
      }
    }
    figures.push(`1440 by 900, the nearest view, the edge at x ${edge.toFixed(2)}: the scene at turn 0, every 16 px: ${rings} rings, ${under} under the panel, ${unlike} where ring and click differ | by hand at five turns, every 24 px: before this row ${wasUnder} rings lay under the panel (the farthest from its mouse ${far.toFixed(0)} px: ${farAt}), now ${nowUnder}; ring and click differ at ${nowUnlike} | the mouse at 660,160: ${told.join('; ')}`);
    // The case bites: before this row rings did lie under the panel at this size and zoom.
    expect(wasUnder).toBeGreaterThan(0);
    expect(nowUnder).toBe(0);
    expect(nowUnlike).toBe(0);
  }, 300_000);

  it('pin (b), by hand: the box is read at the moment of the ask, so the places under the raised sheet answer again when it is down', () => {
    const win = { width: 390, height: 844 };
    const rest = freeArea(win.width, win.height), up = sheetFree(rest, win.height * (1 - SHEET_MOST), win.height);
    // The sheet down to its low bar: its top 120 px above the window's foot (the test's own figure).
    const low = sheetFree(rest, win.height - 120, win.height);
    // One lens for both, the nearest view framed for the sheet down: only the box told differs.
    const down = handSight(win.width, win.height, 1, low), raised: Sight = { ...down, free: up };
    const foot = up.bottom * win.height;
    let again = 0, under = 0;
    for (const [x, y] of pointersOf(down, 13)) {
      const a = ask(raised, x, y), b = ask(down, x, y);
      for (const [r, word] of [[a, 'raised'], [b, 'down']] as const) expect(r.ring, `${word}, pointer ${x}, ${y}`).toBe(r.hang >= 0 ? r.hang : null);
      const pa = a.ring === null ? null : placeDrawn(raised, a.ring, would), pb = b.ring === null ? null : placeDrawn(down, b.ring, would);
      if (pa && pa.y > foot) under += 1;
      if (pb && pb.y > foot) again += 1;
    }
    figures.push(`pin (b), 390 by 844, one lens: with the sheet raised (its top at y ${foot.toFixed(1)}) ${under} rings lie under it; with the sheet down to a low bar (its top at y ${(low.bottom * win.height).toFixed(1)}) ${again} rings lie where it stood`);
    expect(under).toBe(0);
    expect(again).toBeGreaterThan(0);
  });

  it('pin (f) and the first figure: none inside the box is the none of before, in the same shape; how many asks inside the box lose their place', () => {
    const cases: [string, Sight, Sight][] = [];
    {
      const box = freeArea(1024, 640);
      cases.push(['1024 by 640, the nearest view', handSight(1024, 640, 1, null, box), handSight(1024, 640, 1, box)]);
      const rest = freeArea(390, 844), up = sheetFree(rest, 844 * (1 - SHEET_MOST), 844);
      cases.push(['390 by 844, the sheet raised, the nearest view', handSight(390, 844, 1, null, up), handSight(390, 844, 1, up)]);
      cases.push(['390 by 844, the sheet raised, the whole tree', handSight(390, 844, 0, null, up), handSight(390, 844, 0, up)]);
    }
    let allNones = 0;
    for (const [name, plain, boxed] of cases) {
      const taken = new Set(design.ornaments.map((o) => o.at));
      let inside = 0, found = 0, lost = 0, other = 0, gained = 0, nones = 0;
      // Why an ask inside the box answers otherwise: the old ring's own place lay outside the box (ringOut); or the
      // old pick's did, so the landing set out from another place (pickOut); or neither (none is looked for).
      let ringOut = 0, ringOff = 0, pickOut = 0, neither = 0;
      const outside = (at: number, drawn: boolean): boolean => {
        // Row 175: a ball named is asked by its whole drawn disc; a place with none by its point.
        const q = drawn ? placeDrawn(boxed, at, would) : placeOf(boxed, at);
        return q === null || (drawn ? discOutOfFree(boxed, q) : outOfFree(boxed, q.x, q.y));
      };
      for (const [x, y] of pointersOf(boxed, 12)) {
        const was = ask(plain, x, y), now = ask(boxed, x, y);
        // Pin (c) by hand as well: the ring and the click alike.
        expect(now.ring, `${name}, pointer ${x}, ${y}`).toBe(now.hang >= 0 ? now.hang : null);
        if (!outOfFree(boxed, x, y)) {
          // The figure counts the pointers inside the box alone.
          inside += 1;
          if (was.ring === null) { if (now.ring !== null) gained += 1; } else {
            found += 1;
            if (now.ring === null) lost += 1;
            else if (now.ring !== was.ring) other += 1;
            if (now.ring !== was.ring) {
              if (outside(was.ring, true)) { ringOut += 1; if (placeDrawn(boxed, was.ring, would) === null) ringOff += 1; }
              else if (was.at !== null && !taken.has(was.at) && outside(was.at, false)) pickOut += 1;
              else neither += 1;
            }
          }
        }
        // Pin (f) at every pointer, inside the box or not, where the box alone leaves none.
        if (now.ring !== null || was.ring === null || now.at === null || taken.has(now.at)) continue;
        // Pin (f): none inside the box. The same answer in the same shape as the none of before, made here by a tap
        // whose window shows no place at all: the landing null, the hang with the design untouched and at -1.
        const shown = tapOf(plain, x, y, now.at);
        keepTap({ ...shown, by: () => null, reach: () => null });
        const before = applyHang(design, now.at, kind, ctx);
        keepTap(tapOf(boxed, x, y, now.at));
        const after = applyHang(design, now.at, kind, ctx);
        expect(after).toEqual(before);
        expect(after.design).toBe(design);
        expect(after.at).toBe(-1);
        nones += 1;
      }
      figures.push(`the first figure, ${name}, a pointer every 12 px: ${inside} asks inside the box; ${found} found a place with no box (46cac62f's answers); of those ${lost} find none now, ${other} find another place, ${found - lost - other} the same; of the ${lost + other} that changed, at ${ringOut} the old ring's own place lay outside the box (${ringOff} of them not in the window at all), at ${pickOut} the old pick's did, at ${neither} neither; ${gained} that found none find one now; pin (f): ${nones} asks, inside the box or not, where the box alone leaves none, each the none of before`);
      expect(found).toBeGreaterThan(100);
      // An ask inside the box answers otherwise only where its old ring, or its old pick, lay outside the box.
      expect(neither, name).toBe(0);
      allNones += nones;
    }
    expect(allNones).toBeGreaterThan(0);
  });

  it('the second figure: what one ask costs with the box told and with none, the same lens and the same pointers', () => {
    const box = freeArea(1024, 640);
    const plain = handSight(1024, 640, 1, null, box), boxed = handSight(1024, 640, 1, box);
    const grid = pointersOf(plain, 24);
    // Each sight three times over, turn about, the least kept: the machine's other work is the noise.
    const cost = (s: Sight): number => { const t0 = performance.now(); for (const [x, y] of grid) ask(s, x, y); return (performance.now() - t0) / grid.length; };
    let none = Infinity, told = Infinity;
    for (let i = 0; i < 3; i += 1) { none = Math.min(none, cost(plain)); told = Math.min(told, cost(boxed)); }
    figures.push(`the second figure, 1024 by 640, the nearest view, ${grid.length} asks (the pick, the ring, the click) a round, the least of 3 rounds: ${none.toFixed(3)} ms an ask with no box told, ${told.toFixed(3)} ms with the box`);
    expect(Number.isFinite(none) && Number.isFinite(told)).toBe(true);
  });

  it('pin (c) at the edge: at 1024 by 640 a pointer every 3 px across the panel\'s edge, the ring and the click alike', () => {
    const win = { width: 1024, height: 640 };
    scene.setWindow(win);
    scene.setFree!(null);
    scene.setView({ ...openingView(cat), closer: 1, turn: 0 });
    const edge = freeArea(win.width, win.height).left * win.width;
    let asks = 0, rings = 0, unlike = 0, under = 0;
    for (let y = 5; y < win.height; y += 9) {
      for (let x = edge - 30; x <= edge + 60; x += 3) {
        const ring = landingOf(design, scene.pick!(x, y), kind, -1, cat, config.seed);
        const at = scene.pick!(x, y);
        const hang = at === null || design.ornaments.some((o) => o.at === at) ? -1 : applyHang(design, at, kind, ctx).at;
        asks += 1;
        if (ring !== (hang >= 0 ? hang : null)) unlike += 1;
        if (ring === null) continue;
        rings += 1;
        const p = scene.placeDrawn!(ring, would);
        if (!p || p.x < edge) under += 1;
      }
    }
    expect(unlike).toBe(0);
    expect(under).toBe(0);
    expect(rings).toBeGreaterThan(0);
    figures.push(`pin (c) at the edge, 1024 by 640, the nearest view: ${asks} asks from 30 px left of the edge to 60 px right of it; ${rings} with a ring, none left of the edge; ring and click unlike ${unlike}`);
  });

  // Frames in the film's own count of 30 a second (the count of 60 in brackets): 990 (1980), 1100 (2200),
  // 1830 (3660), 1896 (3792), 1925 (3850), 1943 (3886).
  it('pin (e): in a frame of the film the rule is off: the scene\'s pick and landing are those of a sight with no box, at every pointer', () => {
    const film = { width: 1920, height: 1080 };
    const box = freeArea(film.width, film.height);
    const s2 = createBlockout(config, design);
    s2.setWindow(film);
    s2.film = createFilmDriver(config, buildTimeline(shots as unknown as ShotsFile, config));
    let asked = 0, frames = 0, wouldDiffer = 0;
    for (const frame of [990, 1100, 1830, 1896, 1925, 1943]) {
      s2.setTime(frame / config.film.fps);
      const f = s2.filmFrame;
      if (!f) throw new Error(`frame ${frame}: no frame of the film`);
      const tree = treeOf(f.moment.tree.species, f.moment.tree.heightFt, config.seed);
      const s: Sight = {
        tree,
        ornaments: f.moment.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, cat), size: o.size, design: o.design, finish: o.finish })),
        turn: viewTurn(s2.view!) + (f.moment.turn * Math.PI) / 180,
        camera: f.camera,
        window: film,
        band: BAND,
      };
      if (s.ornaments.length === 0) continue;
      frames += 1;
      const d: Design = { ...design, species: f.moment.tree.species, heightFt: f.moment.tree.heightFt, ornaments: [...f.moment.ornaments] };
      const boxed: Sight = { ...s, free: box };
      for (let y = 9; y < film.height; y += 61) {
        for (let x = 11; x < film.width; x += 61) {
          // The scene's own ask, then the same by hand with no box: the number's pick, as a frame of the film has it.
          const at = s2.pick!(x, y);
          const ring = landingOf(d, at, kind, -1, cat, config.seed);
          const hand = pickAt(s, x, y, REACH, RULE, SIZE(), false);
          if (hand !== null) keepTap(tapOf(s, x, y, hand));
          const handRing = landingOf(d, hand, kind, -1, cat, config.seed);
          if (at !== hand || ring !== handRing) throw new Error(`frame ${frame}, pointer ${x}, ${y}: the scene says ${at}, ${ring}; with no box it is ${hand}, ${handRing}`);
          // What the rule would have answered, had it been on in this frame.
          const b = pickAt(boxed, x, y, REACH, RULE, SIZE(), false);
          if (b !== null) keepTap(tapOf(boxed, x, y, b));
          if (b !== hand || landingOf(d, b, kind, -1, cat, config.seed) !== handRing) wouldDiffer += 1;
          takeTap(tree, b ?? 0);
          asked += 1;
        }
      }
    }
    s2.dispose();
    expect(frames).toBeGreaterThan(2);
    expect(asked).toBeGreaterThan(1500);
    // The rule would have changed answers in these frames: so its being off is what the test holds.
    expect(wouldDiffer).toBeGreaterThan(0);
    figures.push(`pin (e): ${frames} frames of the film, ${asked} asks: the scene answers each as a sight with no box does; the rule, had it been on, would have changed ${wouldDiffer}`);
  }, 240_000);

  it('the scene hands the box the frame is made for, and none in a frame of the film or in photo mode', () => {
    const rows = readFileSync(new URL('../src/scenes/blockout.ts', import.meta.url), 'utf8').split('\n').filter((r) => r.trim().startsWith('free: '));
    expect(rows.map((r) => r.trim())).toEqual(['free: (api.film && filmFrame) || photoFor ? null : frameFree(frameFor.width, frameFor.height, freeFor),']);
  });
});
