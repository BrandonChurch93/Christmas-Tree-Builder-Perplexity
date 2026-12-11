// What each control of the interface does to the design: the same change the design's own rules make.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { defaultOrnament, sameDesign } from '../src/app/design';
import { editDesign } from '../src/scenes/edits';
import { firstView, themeDesign } from '../src/scenes/themes';
import { applyDuplicate, applyEdit, applyFill, applyHang, applyMove, applyRemove, applyRestyle, applyStartOver, applySurprise, applyTheme, countsOf, noStrand, themeOf, type Ctx } from '../src/ui/actions';

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
const first = firstView(cat, config.defaults, config.seed);

describe('what a control does to the design', () => {
  it('hands a change of any field to the edit rule and reports what it moved', () => {
    for (const edit of [{ species: cat.species[1]!.id }, { heightFt: cat.heightsFt[0]! }, { snow: cat.snow[1]!.id }, { lights: cat.lightAmount.min }, { gifts: first.gifts + 1 }]) {
      const mine = applyEdit(first, edit, ctx);
      const rule = editDesign(first, edit, cat, config.defaults, config.seed);
      expect(sameDesign(mine.design, rule.design, cat)).toBe(true);
      expect([mine.moved, mine.shrunk, mine.left]).toEqual([rule.moved, rule.shrunk, rule.left]);
      expect(mine.cause).toBe('edit');
    }
  });

  it('applies a theme as the theme rule builds it, and knows which theme a design still wears', () => {
    for (const t of cat.themes) {
      const o = applyTheme(t.id, ctx);
      expect(sameDesign(o.design, themeDesign(t.id, cat, config.defaults, config.seed), cat)).toBe(true);
      expect(o.cause).toBe('theme');
      expect(themeOf(o.design, ctx)).toBe(t.id);
    }
    const other = cat.rooms.find((r) => r.id !== first.room)!;
    expect(themeOf(applyEdit(first, { room: other.id }, ctx).design, ctx)).not.toBe(themeOf(first, ctx));
  });

  it('fills, restyles, copies and removes ornaments the same way each time', () => {
    const bare = applyStartOver(ctx).design;
    expect(bare.ornaments.length).toBe(0);
    const kind = defaultOrnament(cat);
    const a = applyFill(bare, kind, ctx);
    const b = applyFill(bare, kind, ctx);
    expect(a.added).toBeGreaterThan(0);
    expect(a.added).toBe(a.design.ornaments.length);
    expect(sameDesign(a.design, b.design, cat)).toBe(true);
    const at = a.design.ornaments[0]!.at;
    const finish = cat.finishes.find((f) => f !== a.design.ornaments[0]!.finish)!;
    const re = applyRestyle(a.design, at, { finish }, ctx);
    expect(re.design.ornaments.find((o) => o.at === at)?.finish).toBe(finish);
    expect(re.design.ornaments.length).toBe(a.design.ornaments.length);
    const copyOf = applyDuplicate(a.design, at, ctx);
    if (copyOf.at >= 0) expect(copyOf.design.ornaments.length).toBe(a.design.ornaments.length + 1);
    else expect(copyOf.design.ornaments.length).toBe(a.design.ornaments.length);
    const gone = applyRemove(a.design, at);
    expect(gone.design.ornaments.some((o) => o.at === at)).toBe(false);
    expect(gone.design.ornaments.length).toBe(a.design.ornaments.length - 1);
  });

  it('hangs one on a free hang point and moves it to another, each as one design', () => {
    const bare = applyStartOver(ctx).design;
    const kind = defaultOrnament(cat);
    const filled = applyFill(bare, kind, ctx).design;
    const spots = filled.ornaments.map((o) => o.at);
    const hung = applyHang(bare, spots[0]!, kind, ctx);
    expect(hung.added).toBe(1);
    expect(hung.at).toBe(spots[0]);
    expect(hung.design.ornaments.length).toBe(bare.ornaments.length + 1);
    const moved = applyMove(hung.design, hung.at, spots[spots.length - 1]!, ctx);
    expect(moved.at).toBe(spots[spots.length - 1]);
    expect(moved.design.ornaments.length).toBe(hung.design.ornaments.length);
    expect(moved.design.ornaments.some((o) => o.at === hung.at)).toBe(false);
    const { at: _a, ...was } = hung.design.ornaments.find((o) => o.at === hung.at)!;
    const { at: _b, ...is } = moved.design.ornaments.find((o) => o.at === moved.at)!;
    expect(is).toEqual(was);
    // Moved to where it hangs, or from a hang point with nothing on it: the same design comes back.
    expect(applyMove(hung.design, hung.at, hung.at, ctx).design).toBe(hung.design);
    const none = applyMove(bare, spots[0]!, spots[1]!, ctx);
    expect(none.at).toBe(-1);
    expect(none.design).toBe(bare);
  });

  it('says how many a fill added, down to none on a full tree', () => {
    let d = applyStartOver(ctx).design;
    const kind = defaultOrnament(cat);
    let last = -1;
    for (let i = 0; i < 40 && last !== 0; i++) {
      const o = applyFill(d, kind, ctx);
      last = o.added;
      expect(o.added).toBe(o.design.ornaments.length - d.ornaments.length);
      d = o.design;
    }
    expect(last).toBe(0);
    expect(d.ornaments.length).toBeLessThanOrEqual(cat.ornamentMax);
  });

  it('picks a surprise by the press count, not the clock, and keeps to the open step', () => {
    for (const step of cat.steps) {
      const a = applySurprise(first, step, 3, ctx);
      const b = applySurprise(first, step, 3, ctx);
      expect(sameDesign(a.design, b.design, cat)).toBe(true);
    }
    const tree = applySurprise(first, 'Tree', 1, ctx).design;
    expect(tree.room).toBe(first.room);
    expect(tree.topper).toBe(first.topper);
  });

  it('counts what the tree carries: lights, candles, or the color wheel on a tree with no strand', () => {
    expect(countsOf(first)).toEqual({ ornaments: first.ornaments.length, lights: first.lights, unit: 'lights' });
    const candle = cat.bulbs.find((b) => b.id === 'candle');
    if (candle) expect(countsOf(applyEdit(first, { bulb: 'candle' }, ctx).design).unit).toBe('candles');
    const bare = cat.species.find((s) => noStrand({ species: s.id }));
    expect(bare?.id).toBe('aluminum');
    const d = applyEdit(first, { species: bare!.id }, ctx).design;
    expect(countsOf(d)).toMatchObject({ lights: 1, unit: 'colourWheel' });
    expect(noStrand(first)).toBe(false);
  });
});
