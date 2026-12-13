import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { levelAsk } from '../src/scenes/levels';
import { buildBulbs } from '../src/world/lights/build';
import { poolCells, poolOf, poolReads } from '../src/world/lights/pool';
import { BULB_FLOATS, windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;
const P = lookSettings.lights.pool;

afterEach(() => {
  setLook('fraser', false);
  setLook('lights', false);
});

describe('the light a strand throws on what is near it', () => {
  it('names for each cell the bulbs nearest its middle, four at most, and no bulb whose light cannot reach it', () => {
    setLook('fraser', true);
    setLook('lights', true);
    const tree = growTree('fraser', 6, SEED);
    const strand = windStrand(tree, config.catalogue.lightAmount.default, SEED);
    const places = new Float32Array(strand.count * 4);
    for (let i = 0; i < strand.count; i += 1) for (let a = 0; a < 3; a += 1) places[i * 4 + a] = strand.bulbs[i * BULB_FLOATS + a]!;
    const { data, min, n } = poolCells(places, strand.count, P.reach, P.cell);
    const again = poolCells(places, strand.count, P.reach, P.cell);
    expect(Array.from(again.data)).toEqual(Array.from(data));
    let named = 0;
    let empty = 0;
    let full = 0;
    for (let cz = 0; cz < n[2]; cz += 1) for (let cy = 0; cy < n[1]; cy += 1) for (let cx = 0; cx < n[0]; cx += 1) {
      const o = (cx + n[0] * (cy + n[1] * cz)) * 4;
      // By hand: every bulb within reach of the cell's box, nearest the cell's middle first.
      const near: [number, number][] = [];
      for (let i = 0; i < strand.count; i += 1) {
        const p = [places[i * 4]!, places[i * 4 + 1]!, places[i * 4 + 2]!];
        const c = [cx, cy, cz];
        let box = 0;
        let mid = 0;
        for (let a = 0; a < 3; a += 1) {
          const lo = min[a]! + c[a]! * P.cell;
          const off = Math.max(lo - p[a]!, 0, p[a]! - (lo + P.cell));
          box += off * off;
          mid += (lo + P.cell / 2 - p[a]!) * (lo + P.cell / 2 - p[a]!);
        }
        if (box < P.reach * P.reach) near.push([mid, i]);
      }
      near.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const want = near.slice(0, 4).map((x) => x[1] + 1);
      while (want.length < 4) want.push(0);
      expect(Array.from(data.subarray(o, o + 4))).toEqual(want);
      named += Math.min(4, near.length);
      if (near.length === 0) empty += 1;
      if (near.length >= 4) full += 1;
    }
    expect(named).toBeGreaterThan(0);
    // The cells reach past the outermost bulbs by the reach, so the corners of their room name no bulb.
    expect(empty).toBeGreaterThan(0);
    console.info(`6 ft, ${strand.count} bulbs: ${n[0]} by ${n[1]} by ${n[2]} cells (${n[0] * n[1] * n[2]}), ${empty} name no bulb, ${full} name four`);
  });

  it('reads four bulbs at the best level, two at the middle one and none at the lightest', () => {
    const levels = (config as unknown as Config).levels;
    expect(poolReads(levelAsk(levels, 'high').detail)).toBe(4);
    expect(poolReads(levelAsk(levels, 'medium').detail)).toBe(2);
    expect(poolReads(levelAsk(levels, 'low').detail)).toBe(0);
  });

  it('holds every strand on the tree: a bulb not shown gives no light, and a strand taken away leaves none', () => {
    setLook('fraser', true);
    setLook('lights', true);
    const tree = growTree('fraser', 6, SEED);
    const pool = poolOf(tree);
    expect(pool.bulbs).toBe(0);
    expect(pool.reads).toBe(0);
    expect(pool.uniforms.uBulbPool.value.w).toBe(0);
    const first = buildBulbs(tree, windStrand(tree, 100, SEED), 'micro', []);
    expect(pool.bulbs).toBe(100);
    expect(pool.reads).toBe(4);
    const second = buildBulbs(tree, windStrand(tree, 50, SEED), 'micro', []);
    expect(pool.bulbs).toBe(150);
    // The picture of the bulbs: two points a bulb, its place with whether it is shown, then its light.
    const picture = (): Float32Array => pool.uniforms.tBulbs.value.image.data as unknown as Float32Array;
    first.setShown(0, 0.5);
    pool.sync();
    let shown = 0;
    for (let i = 0; i < 150; i += 1) {
      const on = picture()[i * 8 + 3]!;
      expect(on === 0 || on === 1).toBe(true);
      shown += on;
      // A shown bulb's light is its colour, part of the way to white: never nothing.
      expect(picture()[i * 8 + 4]!).toBeGreaterThan(0);
    }
    expect(shown).toBe(first.shown + second.shown);
    // The first half of the wire's length: fewer than all of the bulbs, and not none.
    expect(first.shown).toBeGreaterThan(20);
    expect(first.shown).toBeLessThan(80);
    // The lightest level reads none; the best reads four again.
    pool.setDetail(0.1);
    expect(pool.uniforms.uBulbPool.value.w).toBe(0);
    pool.setDetail(1);
    expect(pool.uniforms.uBulbPool.value.w).toBe(4);
    first.dispose();
    expect(pool.bulbs).toBe(50);
    second.dispose();
    expect(pool.bulbs).toBe(0);
    expect(pool.uniforms.uBulbPool.value.w).toBe(0);
  });

  it('puts nothing in the pool with the lights word off', () => {
    setLook('fraser', true);
    const tree = growTree('fraser', 6, SEED);
    const bulbs = buildBulbs(tree, windStrand(tree, 100, SEED), 'micro', []);
    expect(bulbs.real).toBe(false);
    expect(poolOf(tree).bulbs).toBe(0);
    bulbs.dispose();
  });
});
