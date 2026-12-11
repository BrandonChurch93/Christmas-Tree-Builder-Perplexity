import { describe, expect, it } from 'vitest';
import { halton, lensSample, pixelJitter, shutterSample } from '../src/core/sampler';

describe('sampler', () => {
  it('a single sample sits at the centre of everything', () => {
    expect(pixelJitter(0, 1)).toEqual([0, 0]);
    expect(lensSample(0, 1)).toEqual([0, 0]);
    expect(shutterSample(0, 1)).toBe(0.5);
  });
  it('halton is the known sequence', () => {
    expect(halton(1, 2)).toBe(0.5);
    expect(halton(2, 2)).toBe(0.25);
    expect(halton(3, 2)).toBe(0.75);
    expect(halton(1, 3)).toBeCloseTo(1 / 3, 12);
  });
  it('pixel offsets stay inside the pixel and average near its centre', () => {
    for (const n of [4, 32]) {
      let sx = 0;
      let sy = 0;
      for (let i = 0; i < n; i++) {
        const [x, y] = pixelJitter(i, n);
        expect(Math.abs(x)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(y)).toBeLessThanOrEqual(0.5);
        sx += x;
        sy += y;
      }
      expect(Math.abs(sx / n)).toBeLessThan(0.13);
      expect(Math.abs(sy / n)).toBeLessThan(0.13);
    }
  });
  it('lens points stay on the unit disc', () => {
    for (let i = 0; i < 64; i++) {
      const [x, y] = lensSample(i, 64);
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(1 + 1e-9);
    }
  });
  it('shutter moments cover every slice of the shutter exactly once', () => {
    for (const n of [2, 4, 7, 32]) {
      const slots = new Set<number>();
      for (let i = 0; i < n; i++) {
        const t = shutterSample(i, n);
        expect(t).toBeGreaterThan(0);
        expect(t).toBeLessThan(1);
        slots.add(Math.floor(t * n));
      }
      expect(slots.size).toBe(n);
    }
  });
  it('depends only on the index and the count', () => {
    expect(pixelJitter(5, 32)).toEqual(pixelJitter(5, 32));
    expect(lensSample(9, 32)).toEqual(lensSample(9, 32));
    expect(shutterSample(11, 32)).toBe(shutterSample(11, 32));
  });
});
