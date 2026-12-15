// What each control of the interface does to the design: the same change the design's own rules make.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { defaultOrnament, sameDesign } from '../src/app/design';
import { editDesign } from '../src/scenes/edits';
import { frameTree } from '../src/scenes/framing';
import { pickAt, placeOf, type Sight } from '../src/scenes/pointing';
import { firstView, themeDesign } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { copy } from '../src/ui/copy';
import { applyDuplicate, applyEdit, applyFill, applyHang, applyMove, applyRemove, applyRestyle, applyStartOver, applySurprise, applyTheme, countsOf, noRoomWords, noStrand, themeOf, type Ctx } from '../src/ui/actions';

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

  it('starts over on the tree the page opens on: nothing hung and no garland, the rest the first view\'s', () => {
    // The lead's decision (332), point 4: the bead string is off at the first view and after Start over, and stays a
    // choice in its step. The theme keeps its garland, so Start over is the theme's design but for the string.
    const over = applyStartOver(ctx);
    expect(over.cause).toBe('theme');
    expect(over.design.ornaments).toEqual([]);
    expect(over.design.garland).toBeNull();
    expect(first.garland).not.toBeNull();
    expect({ ...over.design, garland: first.garland, ornaments: first.ornaments }).toEqual(first);
    // One press of the garland's tile gives the first view's garland, drape and rows as the theme has them.
    const on = applyEdit(over.design, { garland: first.garland }, ctx).design;
    expect([on.garland, on.drape, on.rows]).toEqual([first.garland, first.drape, first.rows]);
    expect(themeOf(on, ctx)).toBe(config.defaults.theme);
    // The theme's tile still puts the string on.
    expect(applyTheme(config.defaults.theme, ctx).design.garland).toBe(first.garland);
  });

  it('still wears its theme with the garland off, and not with another garland', () => {
    // The lead's decision (352), point 2: the page opens with the bead string off, and its card is the theme's still.
    for (const t of cat.themes) {
      const worn = applyTheme(t.id, ctx).design;
      expect(themeOf({ ...worn, garland: null }, ctx)).toBe(t.id);
    }
    expect(themeOf(applyStartOver(ctx).design, ctx)).toBe(config.defaults.theme);
    // Another garland than the theme's is a change like any other, and so is any of the other ten with the garland off.
    const another = cat.garlands.find((g) => g !== first.garland)!;
    expect(themeOf(applyEdit(first, { garland: another }, ctx).design, ctx)).toBeUndefined();
    const other = cat.rooms.find((r) => r.id !== first.room)!;
    expect(themeOf(applyEdit(applyStartOver(ctx).design, { room: other.id }, ctx).design, ctx)).not.toBe(config.defaults.theme);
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

  it('hangs nothing where no free hang point is left for the piece, and says so', () => {
    // A tree filled until a fill adds none, then every free point that still takes the piece taken one by one.
    let d = applyStartOver(ctx).design;
    const kind = { ...defaultOrnament(cat), size: cat.ornamentSizes[cat.ornamentSizes.length - 1]! };
    for (let i = 0; i < 40; i++) {
      const o = applyFill(d, kind, ctx);
      if (o.added === 0) break;
      d = o.design;
    }
    let last = applyHang(d, 0, kind, ctx);
    for (let i = 0; i < cat.ornamentMax + 1 && last.at >= 0; i++) {
      d = last.design;
      last = applyHang(d, 0, kind, ctx);
    }
    // No place: the same design comes back, nothing is added, and the words say which of the two it is.
    expect(last.at).toBe(-1);
    expect(last.added).toBe(0);
    expect(last.design).toBe(d);
    const full = d.ornaments.length >= cat.ornamentMax;
    expect(noRoomWords(d, cat)).toBe(full ? copy.added.treeFull : copy.added.noRoom);
    expect(noRoomWords(applyStartOver(ctx).design, cat)).toBe(copy.added.noRoom);
    expect(copy.added.noRoom).not.toBe(copy.added.treeFull);
    // A move on that tree to a taken place finds none either, and leaves the design as it was.
    const from = d.ornaments[0]!.at;
    const moved = applyMove(d, from, d.ornaments[d.ornaments.length - 1]!.at, ctx);
    expect(moved.design.ornaments.length).toBe(d.ornaments.length);
  });

  it('picks no hang point for a press off the tree, more than a finger\'s width outside its outline, so nothing is hung', () => {
    // The scene's pick decides (src/scenes/pointing.ts), with the reach the designed scene gives it: half of
    // screens.minTouchPx. The interface hangs only on what the pick returns.
    const reach = config.screens.minTouchPx / 2;
    const finger = 24;
    expect(reach).toBeLessThanOrEqual(finger);
    const tree = treeOf(first.species, first.heightFt, config.seed);
    const win = { width: 1440, height: 900 };
    const sight: Sight = { tree, ornaments: [], turn: 0, camera: frameTree(win.width, win.height, tree.height).camera, window: win };
    const places: { x: number; y: number }[] = [];
    for (let i = 0; i < tree.hangCount; i++) {
      const p = placeOf(sight, i);
      if (p) places.push(p);
    }
    expect(places.length).toBeGreaterThan(20);
    // The outline taken as the box round every hang point in sight; presses on a ring just over a finger outside it.
    const x0 = Math.min(...places.map((p) => p.x)), x1 = Math.max(...places.map((p) => p.x));
    const y0 = Math.min(...places.map((p) => p.y)), y1 = Math.max(...places.map((p) => p.y));
    const out = finger + 0.5;
    let asked = 0;
    for (let t = 0; t <= 20; t++) {
      const x = x0 - out + ((x1 - x0 + 2 * out) * t) / 20;
      const y = y0 - out + ((y1 - y0 + 2 * out) * t) / 20;
      for (const [px, py] of [[x, y0 - out], [x, y1 + out], [x0 - out, y], [x1 + out, y]] as const) {
        expect(pickAt(sight, px, py, reach)).toBe(null);
        asked += 1;
      }
    }
    expect(asked).toBe(84);
    // And a press on a hang point in sight is a pick, so the ring is not empty by accident.
    expect(pickAt(sight, places[0]!.x, places[0]!.y, reach)).not.toBe(null);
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
