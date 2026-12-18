// The bar over a chosen ornament (src/ui/marker.ts): it is turned under the ornament only where it would come under
// a control that lies above it, and stays where it always was everywhere else.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { ABOVE_GLIDE_MS, BAR_GAP_REM, CLEAR_REM, TAG_GAP_REM, markerPlace } from '../src/ui/marker';

const rem = 16;
const bar = { width: 110, height: 40 };
// The corner controls of a phone 390 by 844 as read on the built page (tools/ui-marker-reach.mjs): undo and redo,
// the lights-out control, the camera.
const corner = [
  { left: 12, top: 12, right: 96, bottom: 56 },
  { left: 226, top: 12, right: 320, bottom: 56 },
  { left: 330, top: 12, right: 378, bottom: 56 },
];

describe('where the bar of a chosen ornament goes', () => {
  it('sits over the ornament, the tag under it, when no control is near: the numbers the page always used', () => {
    const p = markerPlace(195, 400, 11.2, rem, bar, corner);
    expect(p.under).toBe(false);
    expect(p.barY).toBeCloseTo(400 - 11.2 - 0.8 * rem, 9);
    expect(p.tagY).toBeCloseTo(400 + 11.2 + 0.55 * rem, 9);
    expect([BAR_GAP_REM, TAG_GAP_REM]).toEqual([0.8, 0.55]);
  });

  it('is turned under the ornament where it would come under a control: hang point 403 on a phone', () => {
    // Read on the built page: the ornament at 192, 83, its Remove at 226, 39 under the lights-out control.
    const p = markerPlace(192, 83, 11.2, rem, bar, corner);
    expect(p.under).toBe(true);
    expect(p.barY).toBeCloseTo(83 + 11.2 + 0.8 * rem, 9);
    expect(p.tagY).toBeCloseTo(p.barY + bar.height + 0.55 * rem, 9);
    // Turned, no part of the bar is under a control.
    for (const c of corner) expect(p.barY >= c.bottom || 192 + bar.width / 2 <= c.left).toBe(true);
  });

  it('is turned by a control within the touch field of its buttons, and not by one just past it', () => {
    const foot = 300 - 12 - 0.8 * rem;
    const near = { left: 100 + bar.width / 2 + CLEAR_REM * rem - 1, top: foot - 30, right: 400, bottom: foot - 10 };
    const past = { ...near, left: near.left + 2 };
    expect(markerPlace(100, 300, 12, rem, bar, [near]).under).toBe(true);
    expect(markerPlace(100, 300, 12, rem, bar, [past]).under).toBe(false);
  });

  it('is not turned by a control above the bar or below it', () => {
    const foot = 300 - 12 - 0.8 * rem;
    const above = { left: 0, top: 0, right: 400, bottom: foot - bar.height - CLEAR_REM * rem };
    const below = { left: 0, top: foot + CLEAR_REM * rem, right: 400, bottom: 900 };
    expect(markerPlace(100, 300, 12, rem, bar, [above]).under).toBe(false);
    expect(markerPlace(100, 300, 12, rem, bar, [below]).under).toBe(false);
  });

  it('is never turned when no control is shown', () => {
    expect(markerPlace(192, 20, 11.2, rem, bar, []).under).toBe(false);
  });
});

// The zoom pill of a sheet (decision (1171)): upright at the right edge above the sheet, three presses high. A phone
// 390 by 844 with the sheet 380 px tall: the pill 50 wide and 138 high, 12 px over the sheet.
const pill = { left: 328, top: 314, right: 378, bottom: 452 };
const room = { left: 0, top: 0, right: 390, bottom: 464 };
const clearOf = (p: { under: boolean; barY: number; barX: number }, c: { left: number; top: number; right: number; bottom: number }): boolean => {
  const top = p.under ? p.barY : p.barY - bar.height;
  return p.barX + bar.width / 2 <= c.left || p.barX - bar.width / 2 >= c.right || top + bar.height <= c.top || top >= c.bottom;
};

describe('a bar that a tall control covers both over and under the ornament (decision (1217))', () => {
  const controls = [...corner, pill];
  it('is moved sideways, by as little as clears the control, and is over the ornament still', () => {
    // An ornament beside the pill's middle: over it and under it the bar's Remove would lie under the pill.
    const p = markerPlace(300, 383, 11.2, rem, bar, controls, room);
    expect(clearOf(p, pill)).toBe(true);
    expect(p.under).toBe(false);
    expect(p.barX).toBeCloseTo(pill.left - bar.width / 2 - CLEAR_REM * rem, 9);
    expect(p.barY).toBeCloseTo(383 - 11.2 - 0.8 * rem, 9);
    // The tag stays under the ornament.
    expect(p.tagY).toBeCloseTo(383 + 11.2 + 0.55 * rem, 9);
  });
  it('clears every control and stays in the room wherever the ornament hangs on a phone', () => {
    let moved = 0;
    for (let x = 20; x <= 370; x += 7) {
      for (let y = 70; y <= 450; y += 7) {
        const p = markerPlace(x, y, 11.2, rem, bar, controls, room);
        for (const c of controls) expect(clearOf(p, c), `${x}, ${y}`).toBe(true);
        expect(p.barX - bar.width / 2, `${x}, ${y}`).toBeGreaterThanOrEqual(room.left);
        expect(p.barX + bar.width / 2, `${x}, ${y}`).toBeLessThanOrEqual(room.right);
        expect(p.under ? p.barY + bar.height : p.barY, `${x}, ${y}`).toBeLessThanOrEqual(room.bottom);
        expect(p.under ? p.barY : p.barY - bar.height, `${x}, ${y}`).toBeGreaterThanOrEqual(room.top);
        const half = bar.width / 2 + CLEAR_REM * rem;
        const kept = Math.min(Math.max(x, room.left + half), room.right - half);
        if (p.barX !== kept) moved++;
        // Its middle is the ornament's, kept from the room's sides; moved further only beside the pill.
        if (kept + half <= pill.left) expect(p.barX, `${x}, ${y}`).toBe(kept);
      }
    }
    expect(moved).toBeGreaterThan(0);
  });
  it('is not turned into the sheet: low on the tree beside the pill it is moved sideways, over the ornament', () => {
    const p = markerPlace(300, 440, 11.2, rem, bar, controls, room);
    expect(p.under).toBe(false);
    expect(clearOf(p, pill)).toBe(true);
  });
  it('with no room said, is where the page always put it: the film never has its bar moved', () => {
    const p = markerPlace(300, 383, 11.2, rem, bar, controls);
    expect(p).toEqual({ under: true, barY: 383 + 11.2 + 0.8 * rem, tagY: 383 + 11.2 + 0.8 * rem + bar.height + 0.55 * rem, barX: 300 });
    expect(markerPlace(195, 400, 11.2, rem, bar, controls).barX).toBe(195);
  });
  it('is asked by the page with the room for a visitor and with none in the film, and reads the pill anew while it glides', () => {
    const mount = readFileSync('src/ui/mount.ts', 'utf8');
    expect(mount).toContain('markerPlace(p.x, p.y, r, rem, barSize, controlBoxes(), host.film ? undefined : barRoom())');
    expect(mount).toContain('bar.style.left = `${where.barX}px`');
    expect(mount).toMatch(/const key = `[^`]*\|\$\{aboveAt\}`/);
    expect(mount).toContain("boxesFor = performance.now() < aboveUntil ? '' : key;");
    // The pill's glide in the sheet of styles is shorter than the time its box is read anew.
    const glide = /\[data-layout="sheet"\] #hud-br\{[^}]*transition:bottom \.(\d+)s/.exec(readFileSync('src/ui/ui.css', 'utf8'));
    expect(glide).not.toBeNull();
    expect(Number(`0.${glide![1]}`) * 1000).toBeLessThan(ABOVE_GLIDE_MS);
  });
});
