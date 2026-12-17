import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { drapeDeep, drapesDrawn, drapesOf } from '../src/world/rooms/drapes';
import { ROOM_PLANS, TREE_CLEARANCE } from '../src/world/rooms/plan';
import { roomSettings } from '../src/world/rooms/roomSettings';
import { broadDrawn, clothDrawn, planDrawn } from '../src/world/rooms/windowDrawn';

// The whole window drawn nearer the tree (windowNearer), behind a word: a private drawing first (Decision (783)),
// on since Decision (813). The plan itself and the first bake keep the window of the rule; with the word on the room reads
// the second bake, of the room as drawn (Decision (795) point 6; tests/room-light-near.test.ts).
describe('the window drawn nearer the tree behind a word', () => {
  const plan = ROOM_PLANS.living!;
  const c = roomSettings.living.curtain;
  const near = roomSettings.living.windowNearer;
  const on = { ...near, on: true };
  const win = plan.openings.find((o) => o.name === 'window')!;

  it('is on since Decision (813), and set off the drawn plan, cloth and broader drape are the very ones of the rule', () => {
    // The word was off while the drawing was private; sheet 675 was taken and it is the room's own state now.
    expect(near.on).toBe(true);
    const off = { ...near, on: false };
    expect(planDrawn(plan, off)).toBe(plan);
    expect(clothDrawn(c, off)).toBe(c);
    expect(broadDrawn(c.broad, off)).toBe(c.broad);
  });

  it('on, the window alone stands so far nearer the wall\'s beginning, as wide and as high as it was', () => {
    const drawn = planDrawn(plan, on);
    const moved = drawn.openings.find((o) => o.name === 'window')!;
    expect(moved.from).toBeCloseTo(win.from - near.by, 9);
    expect(moved.to).toBeCloseTo(win.to - near.by, 9);
    expect({ ...moved, from: win.from, to: win.to }).toEqual(win);
    expect(drawn.boxes).toBe(plan.boxes);
    expect(drawn.tree).toBe(plan.tree);
    expect(moved.from).toBeGreaterThan(0.5);
    expect(plan.openings.length).toBe(drawn.openings.length);
  });

  it('on, both drapes hang by the moved window: one over its upright, the broader one over its far panes', () => {
    const drawn = planDrawn(plan, on);
    const moved = drawn.openings.find((o) => o.name === 'window')!;
    const cloth = clothDrawn(c, on);
    const hung = drapesDrawn(drawn, cloth, broadDrawn(c.broad, on));
    expect(hung.length).toBe(2);
    expect(hung[0]!.from).toBeCloseTo(moved.from - near.wideLeft, 9);
    expect(hung[0]!.to).toBeCloseTo(moved.from + near.overLeft, 9);
    expect(hung[1]!.from).toBeCloseTo(moved.to - near.overRight, 9);
    expect(hung[1]!.to).toBeCloseTo(moved.to + c.wide, 9);
    // The drapes do not meet, and glass shows between them: more than three panes of the four.
    const glass = hung[1]!.from - hung[0]!.to;
    const pane = (win.to - win.from - 2 * 0.05 - 2 * roomSettings.living.sash.stile) / roomSettings.living.panes.across;
    expect(glass).toBeGreaterThan(3 * pane);
    expect(glass).toBeLessThan(4 * pane);
    // The frame's upright (0.05 m) and the sash's stile are under the first drape.
    expect(near.overLeft).toBeGreaterThan(0.05 + roomSettings.living.sash.stile);
  });

  it('on, the cloth by the tree stays as far from the trunk as the old drape\'s nearest fold did', () => {
    const [tx, tz] = plan.tree;
    const off = 5.5 - tx;
    expect(off).toBe(TREE_CLEARANCE);
    const stands = (p: typeof plan, cloth: typeof c, along: number): number => {
      const flat = cloth.proud[0] + 0.012;
      return flat + (drapeDeep(p, cloth, 'right', along) - flat) * cloth.folds.stand;
    };
    const nearest = (p: typeof plan, cloth: typeof c, from: number, to: number): number => {
      let least = 9;
      for (let i = 0; i <= 200; i++) {
        const a = from + ((to - from) * i) / 200;
        const out = off - stands(p, cloth, a);
        least = Math.min(least, Math.sqrt(out * out + (a - tz) * (a - tz)));
      }
      return least;
    };
    const old = drapesOf(plan, c)[0]!;
    const drawn = planDrawn(plan, on);
    const cloth = clothDrawn(c, on);
    const now = drapesDrawn(drawn, cloth, broadDrawn(c.broad, on))[0]!;
    expect(nearest(drawn, cloth, now.from, now.to)).toBeGreaterThanOrEqual(nearest(plan, c, old.from, old.to) - 0.005);
    expect(nearest(drawn, cloth, now.from, now.to)).toBeGreaterThan(0.96);
  });

  it('keeps the light sheet and its key on the plan of the rule with the word off, and reads the second bake with it on, in the room\'s own text', () => {
    // Until Decision (795) point 6 the room read the first bake whatever the word said (a private drawing). Since
    // the bake b24 the word chooses: off, the sheet, the key and the files of the rule; on, those of the room as drawn.
    const text = readFileSync('src/world/rooms/living.ts', 'utf8');
    expect(text).toContain('const plan = planDrawn(ruled, set.windowNearer);');
    expect(text).toContain('const bakedSet = bakedLight(ruled);\n  const lightAt = bakedSet.sheet;');
    expect(text).toContain('if (!near.on) return { sheet: lightSheet(ruled), fits: lightKey(ruled) === LIVING_LIGHT_KEY, files: LIVING_LIGHT };');
    expect(text).toContain('return { sheet: lightSheet(drawn, c, broad), fits: lightKey(drawn, c, broad) === LIVING_LIGHT_NEAR_KEY, files: LIVING_LIGHT_NEAR };');
    expect(text).toContain("if (typeof document !== 'undefined' && bakedSet.fits) {");
    expect(text).not.toContain('lightSheet(plan)');
    expect(text).not.toContain('lightKey(plan)');
  });
});
