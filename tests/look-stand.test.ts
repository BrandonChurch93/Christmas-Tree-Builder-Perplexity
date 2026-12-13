import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { levelAsk } from '../src/scenes/levels';
import { buildBulbs } from '../src/world/lights/build';
import { airToWood } from '../src/world/lights/lay';
import { poolOf } from '../src/world/lights/pool';
import { BULB_FLOATS, WIRE_FLOATS, windStrand, type Strand } from '../src/world/lights/strand';
import { growTree, reachAt } from '../src/world/tree/grow';

const SEED = config.seed;
const L = lookSettings.lights.lay;

afterEach(() => {
  setLook('fraser', false);
  setLook('lights', false);
});

/** The wire's length up to each of its points. */
function lengths(strand: Strand): Float64Array {
  const length = new Float64Array(strand.wirePoints);
  for (let i = 1; i < strand.wirePoints; i += 1) {
    const o = i * WIRE_FLOATS;
    length[i] = length[i - 1]! + Math.sqrt((strand.wire[o]! - strand.wire[o - 3]!) ** 2 + (strand.wire[o + 1]! - strand.wire[o - 2]!) ** 2 + (strand.wire[o + 2]! - strand.wire[o - 1]!) ** 2);
  }
  return length;
}

describe('how a bulb stands off the wood and where the bulbs are along the wire', () => {
  for (const [feet, amount] of [[6, 400], [7.5, 400], [7.5, 800]] as const) {
    it(`stands the bulbs of ${amount} on the ${feet} ft fir about a needle's length off the wood, not all one way, and fewer of them deep`, () => {
      setLook('fraser', true);
      setLook('lights', true);
      const tree = growTree('fraser', feet, SEED);
      const strand = windStrand(tree, amount, SEED);
      const length = lengths(strand);
      const whole = length[strand.wirePoints - 1]!;
      const air: number[] = [];
      const off: number[] = [];
      let out = 0;
      let up = 0;
      let deep = 0;
      let step = 0;
      let before = -1;
      for (let i = 0; i < strand.count; i += 1) {
        const o = i * BULB_FLOATS;
        const p = [strand.bulbs[o]!, strand.bulbs[o + 1]!, strand.bulbs[o + 2]!] as const;
        // A bulb's fourth number is its share of the wire's own length, and it rises along the strand.
        const share = strand.bulbs[o + 3]!;
        expect(share).toBeGreaterThan(before);
        expect(share).toBeLessThan(1);
        before = share;
        const want = share * whole;
        while (step < strand.wirePoints - 2 && length[step + 1]! < want) step += 1;
        const f = (want - length[step]!) / (length[step + 1]! - length[step]! || 1);
        const w = step * WIRE_FLOATS;
        const home = [0, 1, 2].map((a) => strand.wire[w + a]! + (strand.wire[w + 3 + a]! - strand.wire[w + a]!) * f);
        const d = [p[0] - home[0]!, p[1] - home[1]!, p[2] - home[2]!];
        off.push(Math.sqrt(d[0]! * d[0]! + d[1]! * d[1]! + d[2]! * d[2]!));
        if (d[0]! * home[0]! + d[2]! * home[2]! > 0) out += 1;
        if (d[1]! > 0) up += 1;
        air.push(airToWood(tree, p[0], p[1], p[2]));
        if (reachAt(tree, p[1]) - Math.sqrt(p[0] * p[0] + p[2] * p[2]) > 0.1) deep += 1;
      }
      air.sort((a, b) => a - b);
      off.sort((a, b) => a - b);
      const n = strand.count;
      // Off the wood: the middle bulb by 14 mm at least (it was 8 mm with the bulbs hung at their wire), three in
      // four by 14 mm, none nearer than its own half width, none farther from its wire than its leash.
      expect(air[n >> 1]!).toBeGreaterThan(0.014);
      expect(air.filter((a) => a >= 0.014).length / n).toBeGreaterThan(0.7);
      expect(air[0]!).toBeGreaterThanOrEqual(L.bulb - 1e-6);
      expect(off[n >> 1]!).toBeGreaterThan(L.stand.off[0] - 0.001);
      expect(off[n >> 1]!).toBeLessThan(L.stand.off[1] + 0.001);
      expect(off[n - 1]!).toBeLessThanOrEqual(L.leash + 1e-6);
      // Not all one way: most toward the tips, some toward the trunk, and neither all up nor all down. The wire
      // lies on the boughs, so more bulbs stand up than down where the boughs are level: in the lower third of
      // the 7.5 ft crown 130 of 201 do. By count the side is worth nothing to the lens: of 400 bulbs 110 stand
      // clear to the hero's lens as they are, 115 with the two sides evened, 113 with each bulb turned toward the eye.
      expect(out / n).toBeGreaterThan(0.6);
      expect(out / n).toBeLessThan(0.9);
      expect(up / n).toBeGreaterThan(0.4);
      expect(up / n).toBeLessThan(0.7);
      // Wire that runs in along a bough carries fewer bulbs: no more than 15 in 100 lie deeper than 10 cm inside the tips.
      expect(deep / n).toBeLessThan(0.15);
      console.info(`${feet} ft, ${amount} bulbs: air to wood ${(air[n >> 1]! * 1000).toFixed(1)} mm in the middle, ${(air.filter((a) => a >= 0.014).length / n).toFixed(2)} at 14 mm or more; off the wire ${(off[n >> 1]! * 1000).toFixed(1)} mm in the middle, ${(off[n - 1]! * 1000).toFixed(1)} mm at the most; toward the tips ${(out / n).toFixed(2)}, up ${(up / n).toFixed(2)}; deeper than 10 cm ${(deep / n).toFixed(2)}`);
    });
  }

  it('draws the wire through fewer points at the lighter levels, and the level is the one the tree was told', () => {
    setLook('fraser', true);
    setLook('lights', true);
    const levels = (config as unknown as Config).levels;
    const tree = growTree('fraser', 7.5, SEED);
    const strand = windStrand(tree, config.catalogue.lightAmount.default, SEED);
    const bulbs = buildBulbs(tree, strand, 'micro', []);
    const wire = bulbs.mesh.children.find((c) => c.userData.part === 'strand-wire') as THREE.Mesh;
    const told = wire.userData.triangles as Record<number, number>;
    const each = (bulbs.triangles - told[4]!) / strand.count;
    // The best level is the whole wire with two leads a bulb, as the count handed back says.
    expect(wire.geometry.drawRange.count / 3).toBe(told[4]);
    expect(told[2]!).toBeLessThan(told[4]! * 0.65);
    expect(told[0]!).toBeLessThan(told[4]! * 0.3);
    const renderer = { getRenderTarget: () => ({ height: 1060 }) } as unknown as THREE.WebGLRenderer;
    const camera = new THREE.PerspectiveCamera(30, 760 / 1060, 0.02, 60);
    const draw = (): number => {
      wire.onBeforeRender(renderer, new THREE.Scene(), camera, wire.geometry, wire.material as THREE.Material, null as never);
      return wire.geometry.drawRange.count / 3;
    };
    const pool = poolOf(tree);
    const seen: string[] = [];
    for (const level of ['high', 'medium', 'low'] as const) {
      // The tree's setDetail tells the pool; here the pool is told as the tree tells it.
      pool.setDetail(levelAsk(levels, level).detail);
      const triangles = draw();
      expect(triangles).toBe(told[pool.reads]);
      seen.push(`${level} ${triangles} of the wire, ${triangles + each * strand.count} with the bulbs`);
    }
    // Every run of the list lies inside it.
    expect(wire.geometry.drawRange.start + wire.geometry.drawRange.count).toBeLessThanOrEqual(wire.geometry.index!.count);
    pool.setDetail(1);
    expect(draw()).toBe(told[4]);
    console.info(`7.5 ft, ${strand.count} bulbs, triangles: ${seen.join('; ')}`);
    bulbs.dispose();
  });
});
