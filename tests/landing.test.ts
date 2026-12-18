// Where a click would put the ball, asked before the click (decision (1482)): the place the mark is drawn at is
// the place the hang or the move then takes, at every point of a grid over the window, wide and narrow; where the
// click would hang nothing the answer is nothing; and asking changes nothing.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Design, Ornament } from '../src/app/design';
import type { Config } from '../src/core/config';
import { lookAsked, setLook } from '../src/core/lookSettings';
import { setDealLook } from '../src/world/ornaments/ornamentSettings';
import { setTrimLook } from '../src/world/trim/trimSettings';
import type { Sight } from '../src/scenes/pointing';
import type { SeenRule } from '../src/scenes/seenPlace';

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx = { cat, defaults: config.defaults, seed: config.seed };
const words = lookAsked(['all']);
/** The two windows, each with the step of its grid in CSS pixels. */
const WINDOWS = [
  { width: 1440, height: 900, step: 12 },
  { width: 390, height: 844, step: 8 },
];
const REACH = ((config.screens as unknown as { minTouchPx?: number }).minTouchPx ?? 44) / 2;

/** Frozen all the way down: a write to it anywhere throws. */
function frozen<T>(x: T): T {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) {
    Object.freeze(x);
    for (const v of Object.values(x as Record<string, unknown>)) frozen(v);
  }
  return x;
}

describe('the place a click would take, asked before the click, on the fir as the page opens it', () => {
  let pointing: typeof import('../src/scenes/pointing');
  let actions: typeof import('../src/ui/actions');
  let landingOf: typeof import('../src/scenes/landing').landingOf;
  let design: Design;
  let rule: SeenRule | null;
  let taken: Set<number>;
  let first: Omit<Ornament, 'at'>;
  const sights: Sight[] = [];
  /** The scene's pick for a page point, as the page asks it: no size named, so the smallest. */
  const pick = (sight: Sight, x: number, y: number): number | null => pointing.pickAt(sight, x, y, REACH, rule, 0);
  /** The grid of a window with the pick at each point, asked once. */
  const grids: { x: number; y: number; at: number | null }[][] = [];

  beforeAll(async () => {
    for (const word of words) setLook(word, true);
    setTrimLook(true);
    setDealLook(true);
    const { familyOf } = await import('../src/app/design');
    const { frameTree } = await import('../src/scenes/framing');
    const { firstView } = await import('../src/scenes/themes');
    const { treeOf } = await import('../src/scenes/trees');
    const { seenRule } = await import('../src/scenes/seenPlace');
    pointing = await import('../src/scenes/pointing');
    actions = await import('../src/ui/actions');
    landingOf = (await import('../src/scenes/landing')).landingOf;
    design = frozen(firstView(cat, config.defaults, config.seed));
    const tree = treeOf(design.species, design.heightFt, config.seed);
    rule = seenRule(cat);
    taken = new Set(design.ornaments.map((o) => o.at));
    const { at: _at, ...kind } = design.ornaments[0]!;
    first = kind;
    for (const win of WINDOWS) {
      sights.push({
        tree,
        ornaments: design.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, cat), size: o.size })),
        turn: 0,
        camera: frameTree(win.width, win.height, tree.height).camera,
        window: { width: win.width, height: win.height },
      });
      const grid: { x: number; y: number; at: number | null }[] = [];
      for (let y = win.step / 2; y < win.height; y += win.step) for (let x = win.step / 2; x < win.width; x += win.step) grid.push({ x, y, at: pick(sights[sights.length - 1]!, x, y) });
      grids.push(grid);
    }
  }, 120_000);

  afterAll(() => {
    for (const word of words) setLook(word, false);
    setTrimLook(null);
    setDealLook(null);
  });

  it('reads the rule the page hangs by, and a tree with balls hung on it', () => {
    expect(rule).not.toBeNull();
    expect(design.ornaments.length).toBeGreaterThan(40);
  });

  it('names for a hang the place the hang then takes, at every point of the grid, in every size, wide and narrow', () => {
    const before = JSON.stringify(design);
    const wrong: string[] = [];
    for (const [w, win] of WINDOWS.entries()) {
      for (const size of cat.ornamentSizes) {
        const kind = { ...first, size };
        let beside = 0, onBall = 0, named = 0, elsewhere = 0;
        for (const { x, y, at } of grids[w]!) {
          const says = landingOf(design, at, kind, -1, cat, config.seed);
          if (at === null || taken.has(at)) {
            if (at === null) beside += 1;
            else onBall += 1;
            if (says !== null) wrong.push(`${win.width} ${size} at ${x},${y}: ${says} where the click hangs nothing`);
            continue;
          }
          // The click itself: the hang as the page makes it.
          const hung = actions.applyHang(design, at, kind, ctx);
          if (says !== (hung.at >= 0 ? hung.at : null)) wrong.push(`${win.width} ${size} at ${x},${y}: ${says}, the hang ${hung.at}`);
          if (says !== null) { named += 1; if (says !== at) elsewhere += 1; }
        }
        // The grid is on the tree and beside it, on balls and between them, and the rule moves some of the answers.
        expect(beside).toBeGreaterThan(100);
        expect(onBall).toBeGreaterThan(10);
        expect(named).toBeGreaterThan(200);
        expect(elsewhere).toBeGreaterThan(10);
      }
    }
    expect(wrong).toEqual([]);
    expect(JSON.stringify(design)).toBe(before);
  }, 240_000);

  it('names for a move the place the move then takes, at every point of the grid, wide and narrow', () => {
    const wrong: string[] = [];
    const from = design.ornaments[0]!.at;
    for (const [w, win] of WINDOWS.entries()) {
      let named = 0;
      for (const { x, y, at } of grids[w]!) {
        const says = landingOf(design, at, null, from, cat, config.seed);
        if (at === null || taken.has(at)) {
          if (says !== null) wrong.push(`${win.width} at ${x},${y}: ${says} where the click moves nothing`);
          continue;
        }
        const moved = actions.applyMove(design, from, at, ctx);
        if (says !== (moved.at >= 0 ? moved.at : null)) wrong.push(`${win.width} at ${x},${y}: ${says}, the move ${moved.at}`);
        if (says !== null) named += 1;
      }
      expect(named).toBeGreaterThan(200);
    }
    expect(wrong).toEqual([]);
  }, 240_000);

  it('answers nothing where the click would hang nothing', () => {
    const sight = sights[0]!;
    let free = -1;
    for (let y = 5; y < 900 && free < 0; y += 10) for (let x = 5; x < 1440 && free < 0; x += 10) {
      const at = pick(sight, x, y);
      if (at !== null && !taken.has(at) && landingOf(design, at, first, -1, cat, config.seed) !== null) free = at;
    }
    expect(free).toBeGreaterThanOrEqual(0);
    // Asked again it answers the same: nothing is kept from one asking to the next.
    const once = landingOf(design, free, first, -1, cat, config.seed);
    expect(landingOf(design, free, null, design.ornaments[0]!.at, cat, config.seed)).not.toBeNull();
    expect(landingOf(design, free, first, -1, cat, config.seed)).toBe(once);
    // Beside the tree, and a hang point that is none.
    expect(landingOf(design, null, first, -1, cat, config.seed)).toBeNull();
    expect(landingOf(design, -1, first, -1, cat, config.seed)).toBeNull();
    expect(landingOf(design, Number.NaN, first, -1, cat, config.seed)).toBeNull();
    // On a hung ball the click selects it.
    const hungAt = design.ornaments[3]!.at;
    expect(landingOf(design, hungAt, first, -1, cat, config.seed)).toBeNull();
    expect(landingOf(design, hungAt, null, design.ornaments[0]!.at, cat, config.seed)).toBeNull();
    // A hang with nothing chosen.
    expect(landingOf(design, free, null, -1, cat, config.seed)).toBeNull();
    // A tree that carries all it may: the hang says no, and so does the answer; a move is still a move.
    const full = { ...cat, ornamentMax: design.ornaments.length };
    expect(actions.applyHang(design, free, first, { ...ctx, cat: full }).at).toBe(-1);
    expect(landingOf(design, free, first, -1, full, config.seed)).toBeNull();
    expect(landingOf(design, free, null, design.ornaments[0]!.at, full, config.seed)).toBe(actions.applyMove(design, design.ornaments[0]!.at, free, { ...ctx, cat: full }).at);
    // A move of an ornament that does not hang.
    expect(landingOf(design, free, null, free, cat, config.seed)).toBeNull();
  });

  it('is not read by the film: no file of the scenes but its own names it', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const dir = path.resolve(__dirname, '../src/scenes');
    const readers = fs.readdirSync(dir).filter((f) => f.endsWith('.ts') && f !== 'landing.ts' && /landingOf|\.\/landing'/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
    expect(readers).toEqual([]);
  });
});
