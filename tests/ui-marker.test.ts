// The bar over a chosen ornament (src/ui/marker.ts): it is turned under the ornament only where it would come under
// a control that lies above it, and stays where it always was everywhere else.
import { describe, expect, it } from 'vitest';
import { BAR_GAP_REM, CLEAR_REM, TAG_GAP_REM, markerPlace } from '../src/ui/marker';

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
