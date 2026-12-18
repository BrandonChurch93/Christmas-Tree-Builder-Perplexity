import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { freeArea, INSET_REM, layoutLabel, PANEL_LOW_MAX_SHARE, PANEL_LOW_REM, PANEL_REM, pickLayout } from '../src/ui/layout';

const at = (name: 'desktop' | 'laptop' | 'tabletLandscape' | 'tabletPortrait' | 'phone') => {
  const [w, h] = config.screens[name] as [number, number];
  return pickLayout(w, h);
};

describe('the layout rule', () => {
  it('picks the right layout at the five sizes', () => {
    expect(layoutLabel(at('desktop'))).toBe('wide');
    expect(layoutLabel(at('laptop'))).toBe('compact');
    expect(layoutLabel(at('tabletLandscape'))).toBe('compact');
    expect(layoutLabel(at('tabletPortrait'))).toBe('sheet-tablet');
    expect(layoutLabel(at('phone'))).toBe('sheet-phone');
  });

  it('scales the interface as the approved mock does at the five sizes', () => {
    expect(at('desktop').scale).toBe(1);
    expect(at('desktop').remPx).toBe(16);
    expect(at('laptop').scale).toBeCloseTo(900 / 834, 9);
    expect(at('tabletLandscape').scale).toBe(1);
    expect(at('tabletPortrait').scale).toBeCloseTo(834 / 760, 9);
    expect(at('phone').scale).toBe(1);
  });

  it('holds its edges', () => {
    expect(pickLayout(1600, 820).layout).toBe('wide');
    expect(pickLayout(1599, 820).layout).toBe('compact');
    expect(pickLayout(1600, 819).layout).toBe('compact');
    expect(pickLayout(1200, 1000).layout).toBe('compact');
    expect(layoutLabel(pickLayout(1199, 1000))).toBe('sheet-tablet');
    expect(layoutLabel(pickLayout(600, 800))).toBe('sheet-tablet');
    expect(layoutLabel(pickLayout(599, 800))).toBe('sheet-phone');
    expect(layoutLabel(pickLayout(844, 390))).toBe('compact');
  });

  it('keeps the scale inside its limits on very large and very small windows', () => {
    expect(pickLayout(7680, 4320).scale).toBe(1.5);
    expect(pickLayout(1600, 820).scale).toBe(0.86);
    expect(pickLayout(1000, 500).scale).toBeCloseTo(500 / 834, 9);
    expect(pickLayout(600, 500).scale).toBeCloseTo(600 / 1194, 9);
    expect(pickLayout(1100, 2000).scale).toBe(1.35);
    expect(pickLayout(280, 600).scale).toBe(0.8);
    expect(pickLayout(590, 900).scale).toBe(1.15);
  });

  // Decision (1237), B: a phone on its side is a layout of its own, the panel readable and scrolling.
  it('gives a low landscape window, a phone on its side, a panel of its own with words that can be read', () => {
    const side = pickLayout(844, 390);
    expect(side.layout).toBe('compact');
    expect(side.low).toBe(true);
    expect(side.remPx).toBe(14);
    expect(pickLayout(780, 360).remPx).toBeCloseTo((16 * 360) / 445, 9);
    // Never under 12 px, never over 14 px for one rem, however low or high the window within the rule.
    expect(pickLayout(480, 320).scale).toBe(0.75);
    expect(pickLayout(480, 320).low).toBe(true);
    expect(pickLayout(932, 430).scale).toBe(0.875);
    expect(pickLayout(1000, 499).scale).toBe(0.875);
    // At the rule's edge and above it the panel is the mock's, as before.
    expect(pickLayout(1000, 500).low).toBeUndefined();
    expect(pickLayout(1194, 834).low).toBeUndefined();
    expect(pickLayout(1440, 900).low).toBeUndefined();
    expect(pickLayout(1920, 1080).low).toBeUndefined();
    // Upright it is a sheet, never low.
    expect(pickLayout(390, 844).low).toBeUndefined();
    expect(pickLayout(834, 1194).low).toBeUndefined();
  });

  // The scene's frame of a phone on its side is the one it was proven with (tests/scene-lens-inside.test.ts): the
  // mock's panel at the mock's scale, not the wider panel the page now draws there.
  it('keeps the frame of the scene in a low window what the mock gave it, and the low panel under its share', () => {
    for (const [w, h] of [[844, 390], [667, 375], [740, 360], [932, 430], [999, 499]] as [number, number][]) {
      const mock = Math.max(0.5, Math.min(1.3, Math.min(w / 1194, h / 834)));
      const a = freeArea(w, h);
      expect(a.left).toBeCloseTo(Math.min(0.5, ((INSET_REM.compact + PANEL_REM.compact) * 16 * mock) / w), 9);
      expect([a.top, a.right, a.bottom]).toEqual([0, 1, 1]);
      // The panel the page draws: min(PANEL_LOW_REM rem, PANEL_LOW_MAX_SHARE of the width less the inset).
      const l = pickLayout(w, h);
      const panel = Math.min(PANEL_LOW_REM * l.remPx, PANEL_LOW_MAX_SHARE * w - INSET_REM.compact * l.remPx);
      expect((panel + INSET_REM.compact * l.remPx) / w).toBeLessThanOrEqual(PANEL_LOW_MAX_SHARE + 1e-9);
      expect(panel).toBeGreaterThanOrEqual(240);
    }
    // At the rule's edge nothing changed: the frame is the page's own rem.
    const edge = pickLayout(1000, 500);
    expect(freeArea(1000, 500).left).toBeCloseTo(((INSET_REM.compact + PANEL_REM.compact) * edge.remPx) / 1000, 9);
  });

  it('never fails on a window with no size', () => {
    for (const [w, h] of [[0, 0], [Number.NaN, 500], [-3, -3], [1280, 0]] as [number, number][]) {
      const l = pickLayout(w, h);
      expect(Number.isFinite(l.scale) && l.scale > 0).toBe(true);
      expect(['wide', 'compact', 'sheet']).toContain(l.layout);
    }
  });
});
