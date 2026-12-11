import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { layoutLabel, pickLayout } from '../src/ui/layout';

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
    expect(pickLayout(480, 320).scale).toBe(0.5);
    expect(pickLayout(1100, 2000).scale).toBe(1.35);
    expect(pickLayout(280, 600).scale).toBe(0.8);
    expect(pickLayout(590, 900).scale).toBe(1.15);
  });

  it('never fails on a window with no size', () => {
    for (const [w, h] of [[0, 0], [Number.NaN, 500], [-3, -3], [1280, 0]] as [number, number][]) {
      const l = pickLayout(w, h);
      expect(Number.isFinite(l.scale) && l.scale > 0).toBe(true);
      expect(['wide', 'compact', 'sheet']).toContain(l.layout);
    }
  });
});
