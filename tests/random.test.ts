import { describe, expect, it } from 'vitest';
import { Rng, hash01, hashString, stream } from '../src/core/random';

describe('seeded random', () => {
  it('gives the same numbers for the same seed and name', () => {
    const a = stream(20261210, 'twigs');
    const b = stream(20261210, 'twigs');
    for (let i = 0; i < 1000; i++) expect(a.next()).toBe(b.next());
  });
  it('gives different numbers for a different name or seed', () => {
    const a = stream(20261210, 'twigs');
    const b = stream(20261210, 'bulbs');
    const c = stream(20261211, 'twigs');
    const first = a.next();
    expect(first).not.toBe(b.next());
    expect(first).not.toBe(c.next());
  });
  it('is pinned: the first values never change between versions', () => {
    const r = new Rng(1);
    const got = [r.u32(), r.u32(), r.u32()];
    expect(got).toMatchInlineSnapshot(`
      [
        3117325731,
        466411961,
        754613687,
      ]
    `);
    expect(hashString('needles')).toMatchInlineSnapshot(`3760016803`);
  });
  it('stays in range and looks even', () => {
    const r = stream(7, 'range');
    let sum = 0;
    const bins = new Array(10).fill(0);
    for (let i = 0; i < 20000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      sum += v;
      bins[Math.floor(v * 10)]++;
    }
    expect(sum / 20000).toBeGreaterThan(0.49);
    expect(sum / 20000).toBeLessThan(0.51);
    for (const b of bins) expect(Math.abs(b - 2000)).toBeLessThan(200);
    for (let i = 0; i < 100; i++) expect(r.int(7)).toBeLessThan(7);
  });
  it('hash01 depends only on its inputs', () => {
    expect(hash01(3, 4, 5)).toBe(hash01(3, 4, 5));
    expect(hash01(3, 4, 5)).not.toBe(hash01(3, 4, 6));
    expect(hash01(12)).toBeGreaterThanOrEqual(0);
    expect(hash01(12)).toBeLessThan(1);
  });
});
