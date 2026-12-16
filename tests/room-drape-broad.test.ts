import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { drapesDrawn, drapesOf } from '../src/world/rooms/drapes';
import { lightKey, lightSheet } from '../src/world/rooms/lightSheet';
import { ROOM_PLANS } from '../src/world/rooms/plan';
import { roomSettings } from '../src/world/rooms/roomSettings';
import { broadDrawn, clothDrawn, planDrawn } from '../src/world/rooms/windowDrawn';

// The drape past the window hung broader over the glass (curtain.broad), behind a word: a private drawing first,
// on since Decision (813). The opening and the panes are the plan's and stay; the bake and the light sheet keep the drapes
// of the rule, so the word moves no baked file.
describe('the drape past the window, hung broader behind a word', () => {
  const plan = ROOM_PLANS.living!;
  const c = roomSettings.living.curtain;
  const win = plan.openings.find((o) => o.name === 'window')!;

  it('is on since Decision (813), and set off the drawn drapes are the drapes of the rule', () => {
    // The word was off while the drawing was private; sheet 675 was taken and it is the room's own state now.
    expect(c.broad.on).toBe(true);
    expect(drapesDrawn(plan, c, c.broad)).not.toEqual(drapesOf(plan, c));
    expect(drapesDrawn(plan, c, { ...c.broad, on: false })).toEqual(drapesOf(plan, c));
  });

  it('on, the drape past the window alone begins further over the glass and ends where it ended', () => {
    const rule = drapesOf(plan, c);
    const drawn = drapesDrawn(plan, c, { ...c.broad, on: true });
    expect(drawn.length).toBe(rule.length);
    expect(drawn[0]).toEqual(rule[0]);
    expect(drawn[1]!.from).toBeCloseTo(win.to - c.broad.over, 9);
    expect(drawn[1]!.from).toBeLessThan(rule[1]!.from);
    expect(drawn[1]!.from).toBeGreaterThan(rule[0]!.to);
    expect({ ...drawn[1]!, from: rule[1]!.from }).toEqual(rule[1]);
  });

  it('never crosses the other drape, however far over it is asked', () => {
    const drawn = drapesDrawn(plan, c, { ...c.broad, on: true, over: 9 });
    expect(drawn[1]!.from).toBeCloseTo(win.from + c.over, 9);
  });

  it('lies before the sill\'s board and inside the ridges\' standing', () => {
    // The sill's board stands 0.05 m into the room (living.ts, the window's own boxes).
    expect(c.broad.clear).toBeGreaterThan(0.05);
    expect(c.broad.clear).toBeLessThan(c.proud[0] + 0.012 + (c.deep - c.proud[0] - 0.012) * c.folds.stand);
  });

  it('has folds of its own: fewer and broader than the plain fold, with the head\'s crease all the way down', () => {
    const folds = (d: { from: number; to: number }, fold: number): number => Math.max(2, Math.round((d.to - d.from) / fold));
    expect(c.broad.fold).toBeGreaterThan(c.fold);
    const alone = drapesDrawn(plan, c, { ...c.broad, on: true })[1]!;
    expect(folds(alone, c.broad.fold)).toBeLessThan(folds(alone, c.fold));
    // As it hangs with the window drawn nearer the tree (windowNearer, the hang that was taken): the approved
    // room's drape there shows 4 broad masses and 3 deep creases inside the frame, 5 folds on the whole drape,
    // where the plain fold gave it more.
    const near = { ...roomSettings.living.windowNearer, on: true };
    const hung = drapesDrawn(planDrawn(plan, near), clothDrawn(c, near), broadDrawn(c.broad, near))[1]!;
    expect(folds(hung, c.broad.fold)).toBe(5);
    expect(folds(hung, c.fold)).toBeGreaterThan(5);
    // The word of the nearer window keeps the broader drape's own folds.
    expect(broadDrawn(c.broad, near).fold).toBe(c.broad.fold);
    expect(broadDrawn(c.broad, near).crease).toBe(c.broad.crease);
    // Its crease is the head's own power, so the page's rule gives the head's crease at every height of it.
    expect(c.broad.crease).toBe(c.folds.head.crease);
    const text = readFileSync('src/world/rooms/living.ts', 'utf8');
    expect(text).toContain('const count = Math.max(2, Math.round((d.to - d.from) / (broad.on && which === 1 ? broad.fold : c.fold)));');
    expect(text).toContain('const n0 = broad.on && which === 1 ? Math.max(rise, Math.min(1, (broad.crease - 1) / Math.max(1e-9, H.crease - 1))) : rise;');
    expect(text).toContain('const crease = 1 + (H.crease - 1) * n0 * n0 * (3 - 2 * n0);');
    // The fold that dies into the panel keeps the height's own share, not the broader drape's.
    expect(text).toContain('const keep = dies[f] && !bound ? 1 - rise * rise * (3 - 2 * rise) : 1;');
  });

  it('leaves the light sheet\'s key as the bake has it', () => {
    const on = { ...c, broad: { ...c.broad, on: true } };
    expect(lightKey(plan, on)).toBe(lightKey(plan, c));
    expect(lightSheet(plan, on)).toEqual(lightSheet(plan, c));
  });
});
