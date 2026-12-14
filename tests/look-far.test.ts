import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { farLight, farOfOne, poolOf, wholeOfOne } from '../src/world/lights/pool';
import { setColours } from '../src/world/lights/standin';
import { BULB_FLOATS, windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;
const P = lookSettings.lights.pool;
const F = lookSettings.lights.far;

afterEach(() => {
  setLook('fraser', false);
  setLook('lights', false);
});

describe('the far light: what arrives at a place from all the bulbs together', () => {
  it('holds at each cell the sum of every bulb within reach, and nothing where no bulb reaches', () => {
    setLook('fraser', true);
    setLook('lights', true);
    const tree = growTree('fraser', 6, SEED);
    const strand = windStrand(tree, config.catalogue.lightAmount.default, SEED);
    const places = new Float32Array(strand.count * 4);
    for (let i = 0; i < strand.count; i += 1) for (let a = 0; a < 4; a += 1) places[i * 4 + a] = strand.bulbs[i * BULB_FLOATS + a]!;
    const light = new Float32Array(strand.count * 3).fill(1);
    const made = farLight(places, light, strand.count, 1);
    const again = farLight(places, light, strand.count, 1);
    expect(Array.from(again.data)).toEqual(Array.from(made.data));
    const { sums, min, n } = made;
    let empty = 0;
    let lit = 0;
    let worst = 0;
    // Every seventh cell by hand.
    for (let o = 0; o < n[0] * n[1] * n[2]; o += 7) {
      const cx = o % n[0];
      const cy = Math.floor(o / n[0]) % n[1];
      const cz = Math.floor(o / (n[0] * n[1]));
      const at = [min[0] + (cx + 0.5) * F.cell, min[1] + (cy + 0.5) * F.cell, min[2] + (cz + 0.5) * F.cell];
      let want = 0;
      let share = 0;
      for (let i = 0; i < strand.count; i += 1) {
        const dd = (places[i * 4]! - at[0]!) * (places[i * 4]! - at[0]!) + (places[i * 4 + 1]! - at[1]!) * (places[i * 4 + 1]! - at[1]!) + (places[i * 4 + 2]! - at[2]!) * (places[i * 4 + 2]! - at[2]!);
        if (dd >= F.reach * F.reach) continue;
        want += farOfOne(dd);
        share += farOfOne(dd) * places[i * 4 + 3]!;
      }
      if (want === 0) {
        empty += 1;
        expect(sums[o * 4]).toBe(0);
        expect(made.data[o * 4]).toBe(0);
        continue;
      }
      lit += 1;
      // The sum is looked up in steps, so it is near the sum by hand, not the same to the last place.
      // Told against the cell's own sum, with one hundredth of a bulb's light at the reach of the near light let be.
      worst = Math.max(worst, Math.abs(sums[o * 4]! - want) / (want + 0.01 * farOfOne(P.reach * P.reach)));
      expect(sums[o * 4 + 1]).toBe(sums[o * 4]);
      // How far up the strand the bulbs that light the cell are: a share of the wire, between its two ends.
      expect(sums[o * 4 + 3]!).toBeGreaterThanOrEqual(0);
      expect(sums[o * 4 + 3]!).toBeLessThanOrEqual(1);
      if (want > 1) expect(Math.abs(sums[o * 4 + 3]! - share / want)).toBeLessThan(0.02);
    }
    console.log(`far light, 6 ft with ${strand.count} bulbs: ${n.join(' by ')} cells, ${made.data.byteLength} bytes; of every seventh cell ${lit} lit and ${empty} dark; farthest from the sum by hand ${(worst * 100).toFixed(2)} percent`);
    expect(worst).toBeLessThan(0.03);
    expect(empty).toBeGreaterThan(0);
    expect(lit).toBeGreaterThan(0);
    // The picture is small: under half a megabyte on this tree.
    expect(made.data.byteLength).toBeLessThan(512 * 1024);
  });

  it('counts no light twice: what it holds of a bulb is less than the bulb\'s own near light at the glass, and all there is past the near reach', () => {
    const near = (d: number): number => {
      const left = Math.max(1 - (d * d) / (P.reach * P.reach), 0);
      return (P.strength * left * left * P.soft * P.soft) / (d * d + P.soft * P.soft);
    };
    const far = (d: number): number => P.strength * P.soft * P.soft * farOfOne(d * d);
    // At the glass the near light is nearly all of it.
    expect(far(0)).toBeLessThan(0.2 * near(0));
    // The far light falls all the way out, and is gone at its reach.
    for (let d = 0.01; d < F.reach; d += 0.01) expect(far(d)).toBeLessThan(far(d - 0.01));
    expect(far(F.reach)).toBe(0);
    expect(far(F.reach * 0.999)).toBeLessThan(1e-6);
    // Past the near reach the far light is all there is, and it reaches farther than the near light does.
    expect(near(P.reach)).toBe(0);
    expect(far(P.reach)).toBeGreaterThan(0);
    expect(F.reach).toBeGreaterThan(P.reach);
    // A cell cannot hold less than its own width: the core is no smaller than most of a cell.
    expect(F.core).toBeGreaterThanOrEqual(F.cell * 0.75);
  });

  it('holds the whole light of a bulb where a place reads no bulb of its own: the near light from half a cell out, the far light past it', () => {
    const near = (dd: number): number => {
      const left = Math.max(1 - dd / (P.reach * P.reach), 0);
      return (left * left) / (dd + P.soft * P.soft);
    };
    const half = F.cell * 0.5;
    // Never less than the far light, never more than the bulb's own light at the glass.
    for (let d = 0; d < F.reach; d += 0.005) {
      expect(wholeOfOne(d * d)).toBeGreaterThanOrEqual(farOfOne(d * d));
      expect(wholeOfOne(d * d)).toBeLessThanOrEqual(near(0));
      if (d > 0) expect(wholeOfOne(d * d)).toBeLessThanOrEqual(wholeOfOne((d - 0.005) * (d - 0.005)));
    }
    // Nearer than half a cell it is what it is at half a cell; from there to the near reach, the near light.
    expect(wholeOfOne(0)).toBe(near(half * half));
    expect(wholeOfOne(0.05 * 0.05)).toBe(near(0.05 * 0.05));
    // Past the near reach it is the far light alone.
    expect(wholeOfOne(0.2 * 0.2)).toBe(farOfOne(0.2 * 0.2));
    // On a strand it adds light beside the bulbs and none far from them.
    setLook('fraser', true);
    setLook('lights', true);
    const tree = growTree('fraser', 6, SEED);
    const strand = windStrand(tree, config.catalogue.lightAmount.default, SEED);
    const places = new Float32Array(strand.count * 4);
    for (let i = 0; i < strand.count; i += 1) for (let a = 0; a < 4; a += 1) places[i * 4 + a] = strand.bulbs[i * BULB_FLOATS + a]!;
    const light = new Float32Array(strand.count * 3).fill(1);
    const far = farLight(places, light, strand.count, 1);
    const whole = farLight(places, light, strand.count, 1, true);
    expect(whole.n).toEqual(far.n);
    let sumFar = 0;
    let sumWhole = 0;
    let more = 0;
    for (let o = 0; o < far.sums.length; o += 4) {
      expect(whole.sums[o]!).toBeGreaterThanOrEqual(far.sums[o]!);
      if (far.sums[o] === 0) expect(whole.sums[o]).toBe(0);
      if (whole.sums[o]! > far.sums[o]!) more += 1;
      sumFar += far.sums[o]!;
      sumWhole += whole.sums[o]!;
    }
    console.log(`whole light, 6 ft with ${strand.count} bulbs: ${(sumWhole / sumFar).toFixed(3)} times the far light summed over the cells, more in ${more} of ${far.sums.length / 4} cells`);
    expect(sumWhole / sumFar).toBeGreaterThan(1.02);
    expect(sumWhole / sumFar).toBeLessThan(1.5);
    expect(more).toBeLessThan(far.sums.length / 8);
  });

  it('is on at every level, follows a strand that dims without being made again, and is made again when the hue moves', () => {
    setLook('fraser', true);
    setLook('lights', true);
    const tree = growTree('fraser', 6, SEED);
    const pool = poolOf(tree);
    const bulbs = buildBulbs(tree, windStrand(tree, 200, SEED), 'micro', setColours('warm', ''));
    const colours = (bulbs.mesh as THREE.InstancedMesh).instanceColor!;
    const told = pool.uniforms.uBulbFar.value;
    // Nothing is made before the bulbs are first drawn.
    expect(pool.far.made).toBe(0);
    expect(told.x).toBe(0);
    pool.sync();
    expect(pool.far.made).toBe(1);
    expect(told.x).toBeCloseTo(1, 6);
    expect([told.y, told.z]).toEqual([0, 1]);
    expect(pool.far.bytes).toBe(pool.far.cells[0] * pool.far.cells[1] * pool.far.cells[2] * 8);
    // The middle level reads fewer bulbs of its own from the same picture.
    pool.setDetail((P.two + P.four) / 2);
    pool.sync();
    expect(pool.uniforms.uBulbPool.value.w).toBe(2);
    expect(pool.far.made).toBe(1);
    // The lightest level reads no bulb of its own: the far light is made again to hold the bulbs' near light too.
    pool.setDetail(P.two / 2);
    pool.sync();
    expect(pool.uniforms.uBulbPool.value.w).toBe(0);
    expect(pool.far.made).toBe(2);
    expect(told.x).toBeCloseTo(1, 6);
    pool.sync();
    expect(pool.far.made).toBe(2);
    pool.setDetail(1);
    pool.sync();
    expect(pool.far.made).toBe(3);
    expect(pool.uniforms.uBulbPool.value.w).toBe(4);
    // Every bulb at half: the same picture, read at half.
    const a = colours.array as Float32Array;
    for (let i = 0; i < a.length; i += 1) a[i] = a[i]! * 0.5;
    colours.needsUpdate = true;
    pool.sync();
    expect(pool.far.made).toBe(3);
    expect(told.x).toBeCloseTo(0.5, 5);
    // Every bulb dark: nothing, and nothing made.
    const kept = Float32Array.from(a);
    a.fill(0);
    colours.needsUpdate = true;
    pool.sync();
    expect(pool.far.made).toBe(3);
    expect(told.x).toBe(0);
    // Another hue: made again.
    for (let i = 0; i < a.length; i += 3) {
      a[i] = kept[i + 2]!;
      a[i + 1] = kept[i + 1]!;
      a[i + 2] = kept[i]!;
    }
    colours.needsUpdate = true;
    pool.sync();
    expect(pool.far.made).toBe(4);
    expect(told.x).toBeCloseTo(1, 6);
    // A strand shown part of the way tells the far light which part.
    bulbs.setShown(0, 0.5);
    pool.sync();
    expect([told.y, told.z]).toEqual([0, 0.5]);
    bulbs.setShown(0, 0);
    pool.sync();
    expect(told.x).toBe(0);
    bulbs.dispose();
    pool.sync();
    expect(told.x).toBe(0);
  });

  it('is thinned by the needles to 1 in e every 0.30 m, and is gone at its reach (decision (334), point 1)', () => {
    expect(F.fade).toBe(0.3);
    expect(F.fade).toBeLessThan(F.reach);
    // One bulb's far light a fade's length away, against the same with no needles on the way: 1 in e.
    const d = F.fade;
    const left = Math.max(1 - (d * d) / (F.reach * F.reach), 0);
    const bare = (left * left) / (d * d + F.core * F.core);
    expect(farOfOne(d * d) / bare).toBeCloseTo(1 / Math.E, 6);
    expect(farOfOne(F.reach * F.reach)).toBe(0);
    // Farther than at 0.15 m, the fade before it: twice the light and more 0.2 m from the bulb.
    const before = (dd: number): number => (Math.max(1 - dd / (F.reach * F.reach), 0) ** 2 * Math.exp(-Math.sqrt(dd) / 0.15)) / (dd + F.core * F.core);
    expect(farOfOne(0.04) / before(0.04)).toBeGreaterThan(1.9);
    // The word carry's trial stays the longer of the two.
    expect(lookSettings.lights.carry.fade).toBeGreaterThan(F.fade);
  });

  it('leaves the middle of the crown dark: at the trunk the far light is a small part of what it is among the bulbs', () => {
    setLook('fraser', true);
    setLook('lights', true);
    const tree = growTree('fraser', 7.5, SEED);
    const strand = windStrand(tree, 750, SEED);
    const places = new Float32Array(strand.count * 4);
    for (let i = 0; i < strand.count; i += 1) for (let a = 0; a < 4; a += 1) places[i * 4 + a] = strand.bulbs[i * BULB_FLOATS + a]!;
    const { sums, min, n } = farLight(places, new Float32Array(strand.count * 3).fill(1), strand.count, 1);
    const at = (x: number, y: number, z: number): number => {
      const c = [Math.floor((x - min[0]) / F.cell), Math.floor((y - min[1]) / F.cell), Math.floor((z - min[2]) / F.cell)];
      if (c[0]! < 0 || c[1]! < 0 || c[2]! < 0 || c[0]! >= n[0] || c[1]! >= n[1] || c[2]! >= n[2]) return 0;
      return sums[(c[0]! + n[0] * (c[1]! + n[1] * c[2]!)) * 4]!;
    };
    let among = 0;
    for (let i = 0; i < strand.count; i += 1) among += at(places[i * 4]!, places[i * 4 + 1]!, places[i * 4 + 2]!);
    among /= strand.count;
    // The trunk in the lower half of the crown, where the boughs are long and the bulbs far from it.
    let trunk = 0;
    let steps = 0;
    for (let y = 0.25 * tree.height; y <= 0.5 * tree.height; y += 0.05) {
      trunk += at(0, y, 0);
      steps += 1;
    }
    trunk /= steps;
    console.log(`far light, 7.5 ft with 750 bulbs: among the bulbs ${among.toFixed(1)}, at the trunk in the lower half of the crown ${trunk.toFixed(2)} (${(trunk / among).toFixed(3)} of it)`);
    expect(trunk).toBeLessThan(0.25 * among);
  });
});
