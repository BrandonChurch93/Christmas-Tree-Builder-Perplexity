import { describe, expect, it } from 'vitest';
import { drapesDrawn, drapesOf } from '../src/world/rooms/drapes';
import { lightKey, lightSheet } from '../src/world/rooms/lightSheet';
import { ROOM_PLANS } from '../src/world/rooms/plan';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The drape past the window hung broader over the glass (curtain.broad), behind a word that is off: a private
// drawing first. The opening and the panes are the plan's and stay; the bake and the light sheet keep the drapes
// of the rule, so the word moves no baked file.
describe('the drape past the window, hung broader behind a word', () => {
  const plan = ROOM_PLANS.living!;
  const c = roomSettings.living.curtain;
  const win = plan.openings.find((o) => o.name === 'window')!;

  it('is off, and off the drawn drapes are the drapes of the rule', () => {
    expect(c.broad.on).toBe(false);
    expect(drapesDrawn(plan, c, c.broad)).toEqual(drapesOf(plan, c));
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

  it('leaves the light sheet\'s key as the bake has it', () => {
    const on = { ...c, broad: { ...c.broad, on: true } };
    expect(lightKey(plan, on)).toBe(lightKey(plan, c));
    expect(lightSheet(plan, on)).toEqual(lightSheet(plan, c));
  });
});
