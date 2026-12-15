import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { amountOn, amountShare, farRule, lightByAmount, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { farLight, farOfOne, poolOf } from '../src/world/lights/pool';
import { setColours } from '../src/world/lights/standin';
import { BULB_FLOATS, windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

// The rule of the amount (decision (346), lookSettings.lights.amount): the fir's light by how many bulbs its strand
// holds. Up to 600 bulbs nothing moves; from there a straight line to 800, where the thrown light is weaker and
// wider and the far glass is pointed. The level's line alone is bent at 750 bulbs (decision (351)): on the straight
// line the fir between the bulbs read 68 there, 5 over the first view's. On a fir of another height the strand
// counts by its lamps for each metre (decision (351), point 3): the 6 ft fir's lamps sit closer and count for more.

const SEED = config.seed;
const A = lookSettings.lights.amount;
const P = lookSettings.lights.pool;
const F = lookSettings.lights.far;
const STEP = config.catalogue.lightAmount;
const BEND = 0.74;

afterEach(() => {
  for (const word of ['fraser', 'lights', 'spark', 'carry'] as const) setLook(word, false);
});

describe('the rule of the amount: the fir\'s light by how many bulbs the strand holds', () => {
  it('begins where the first view stands and ends at the most the step gives', () => {
    expect(A.from).toBe(600);
    expect(A.to).toBe(STEP.max);
    expect([A.strength, A.fade, A.reach]).toEqual([0.65, 0.7, 0.8]);
    expect(A.point).toEqual([0.001, 2, 0.6]);
    // The bend of the level's line: at a stop of the slider between the ends, under the straight line there.
    expect(A.bend).toEqual([750, BEND]);
    expect((A.bend[0] - STEP.min) % STEP.step).toBe(0);
    expect(A.bend[0]).toBeGreaterThan(A.from);
    expect(A.bend[0]).toBeLessThan(A.to);
    expect(A.bend[1]).toBeGreaterThan(A.strength);
    expect(A.bend[1]).toBeLessThan(P.strength + (A.strength - P.strength) * amountShare(A.bend[0]));
    // Weaker and wider than the fir's light as it stands.
    expect(A.strength).toBeLessThan(P.strength);
    expect(A.fade).toBeGreaterThan(F.fade);
    expect(A.reach).toBeGreaterThan(F.reach);
  });

  it('moves nothing at any amount of the step up to 600 bulbs: the pool\'s own strength, the far rule itself, no point', () => {
    const far = farRule();
    expect(far).toBe(F);
    for (let count = 0; count <= A.from; count += count < STEP.min ? STEP.min : STEP.step) {
      expect(amountShare(count)).toBe(0);
      const light = lightByAmount(count);
      expect(light.share).toBe(0);
      expect(light.strength).toBe(P.strength);
      expect(light.far).toBe(F);
      expect(light.point).toEqual([1, 1, 1]);
    }
    for (const count of [1, 24, 599, 600]) expect(lightByAmount(count).far).toBe(F);
  });

  it('goes from 600 bulbs to 800 and stays there past 800: the fade, the reach and the point by a straight line, the level by a line bent at 750', () => {
    expect([650, 700, 750, 800, 801, 1200].map(amountShare)).toEqual([0.25, 0.5, 0.75, 1, 1, 1]);
    const at = lightByAmount(800);
    expect(at.strength).toBe(A.strength);
    expect([at.far.fade, at.far.reach]).toEqual([A.fade, A.reach]);
    expect(at.point).toEqual([...A.point]);
    // Nothing else of the far rule moves.
    expect({ ...at.far, fade: F.fade, reach: F.reach }).toEqual({ ...F });
    const half = lightByAmount(700);
    // The level: straight from the pool's own at 600 to the bend's at 750, straight on to the amount's at 800.
    expect(lightByAmount(650).strength).toBeCloseTo(P.strength + (A.bend[1] - P.strength) / 3, 12);
    expect(half.strength).toBeCloseTo(P.strength + (A.bend[1] - P.strength) * 2 / 3, 12);
    expect(lightByAmount(750).strength).toBe(A.bend[1]);
    expect(lightByAmount(775).strength).toBeCloseTo((A.bend[1] + A.strength) / 2, 12);
    expect(lightByAmount(800).strength).toBe(A.strength);
    // Under the straight line everywhere between the ends.
    for (const count of [625, 650, 700, 750, 775]) expect(lightByAmount(count).strength).toBeLessThan(P.strength + (A.strength - P.strength) * amountShare(count));
    expect(half.far.fade).toBeCloseTo((F.fade + A.fade) / 2, 12);
    expect(half.far.reach).toBeCloseTo((F.reach + A.reach) / 2, 12);
    expect(half.point[0]).toBeCloseTo((1 + A.point[0]) / 2, 12);
    expect(half.point[1]).toBeCloseTo((1 + A.point[1]) / 2, 12);
    expect(half.point[2]).toBeCloseTo((1 + A.point[2]) / 2, 12);
    // Step by step the thrown light falls and spreads, and the glass grows more pointed.
    let was = lightByAmount(600);
    for (let count = 650; count <= 800; count += 50) {
      const now = lightByAmount(count);
      expect(now.strength).toBeLessThan(was.strength);
      expect(now.far.fade).toBeGreaterThan(was.far.fade);
      expect(now.far.reach).toBeGreaterThan(was.far.reach);
      expect(now.point[0]).toBeLessThan(was.point[0]);
      expect(now.point[1]).toBeGreaterThan(was.point[1]);
      expect(now.point[2]).toBeLessThan(was.point[2]);
      was = now;
    }
    // Past 800 (a count the first fir never holds): the far light and the point stay, and the lamps together
    // throw what 800 throw.
    const past = lightByAmount(1200);
    expect(past.far).toEqual(at.far);
    expect(past.point).toEqual(at.point);
    expect(past.share).toBe(1);
    expect(past.strength).toBeCloseTo(A.strength * 800 / 1200, 12);
    expect(lightByAmount(1600).strength).toBeCloseTo(A.strength / 2, 12);
    expect(lightByAmount(800.5).strength).toBeLessThan(A.strength);
  });

  it('counts a strand as it is on the first fir, and by the lamps for each metre on a fir of another height', () => {
    expect(A.first).toBe(config.catalogue.heightsFt[config.catalogue.heightsFt.length - 1]);
    expect(A.first).toBe(7.5);
    expect(A.close).toBe(4.2);
    // The first fir: the count itself, to the last number, at every amount of the step.
    for (let count = 0; count <= STEP.max; count += STEP.step) expect(amountOn(7.5, count)).toBe(count);
    for (const count of [1, 24, 599, 600, 601, 800]) expect(lightByAmount(amountOn(7.5, count))).toEqual(lightByAmount(count));
    // The 6 ft fir: its lamps sit closer, and each counts for about two and a half.
    const k = Math.pow(7.5 / 6, 4.2);
    expect(k).toBeCloseTo(2.5528, 4);
    for (const count of [200, 400, 600, 800]) expect(amountOn(6, count)).toBeCloseTo(count * k, 9);
    expect(Math.round(amountOn(6, 400))).toBe(1021);
    // 200 on the 6 ft fir still counts for under 600: nothing moves there. From 250 it does.
    expect(amountOn(6, 200)).toBeLessThan(A.from);
    expect(lightByAmount(amountOn(6, 200)).far).toBe(F);
    expect(lightByAmount(amountOn(6, 200)).strength).toBe(P.strength);
    expect(amountOn(6, 250)).toBeGreaterThan(A.from);
    // At 400, 600 and 800 the 6 ft fir stands past the line's end: the widest light, the full point, and a level
    // that falls as the count rises.
    const levels = [400, 600, 800].map((count) => lightByAmount(amountOn(6, count)));
    for (const light of levels) {
      expect(light.share).toBe(1);
      expect([light.far.fade, light.far.reach]).toEqual([A.fade, A.reach]);
      expect(light.point).toEqual([...A.point]);
    }
    expect(levels[0]!.strength).toBeCloseTo(0.5092, 4);
    expect(levels[1]!.strength).toBeCloseTo(0.3395, 4);
    expect(levels[2]!.strength).toBeCloseTo(0.2546, 4);
    // Step by step on the 6 ft fir the level never rises with the count.
    let was = Infinity;
    for (let count = STEP.min; count <= STEP.max; count += STEP.step) {
      const now = lightByAmount(amountOn(6, count)).strength;
      expect(now).toBeLessThanOrEqual(was);
      was = now;
    }
    // A taller fir's lamps sit wider and count for fewer; a height that is no height counts as the first fir.
    expect(amountOn(9, 800)).toBeLessThan(800);
    expect(amountOn(0, 700)).toBe(700);
    expect(amountOn(Number.NaN, 700)).toBe(700);
  });

  it('gives the pool and the glass of the 6 ft fir the light of its lamps for each metre, and leaves the first fir alone', () => {
    setLook('fraser', true);
    setLook('lights', true);
    setLook('spark', true);
    const low = growTree('fraser', 6, SEED);
    const k = Math.pow(7.5 / 6, 4.2);
    const pool = poolOf(low);
    for (const count of [400, 600, 800]) {
      const bulbs = buildBulbs(low, windStrand(low, count, SEED), 'micro', setColours('warm', ''));
      pool.sync();
      expect(pool.uniforms.uBulbPool.value.x).toBeCloseTo(A.strength * A.to / (count * k), 12);
      expect(pool.uniforms.uFarShape.value.y).toBeCloseTo(1 / A.fade, 12);
      expect(pool.uniforms.uFarShape.value.z).toBeCloseTo(1 / (A.reach * A.reach), 12);
      const glass = (bulbs.mesh as THREE.InstancedMesh).material as THREE.ShaderMaterial;
      expect(glass.defines).toEqual({ HULL: 1, POINTED: 1 });
      expect((glass.uniforms.uPoint!.value as THREE.Vector3).toArray()).toEqual([...A.point]);
      bulbs.dispose();
    }
    // 200 bulbs on the 6 ft fir: as it stood.
    const few = buildBulbs(low, windStrand(low, 200, SEED), 'micro', setColours('warm', ''));
    pool.sync();
    expect(pool.uniforms.uBulbPool.value.x).toBe(P.strength);
    expect(pool.uniforms.uFarShape.value.y).toBe(1 / F.fade);
    expect(((few.mesh as THREE.InstancedMesh).material as THREE.ShaderMaterial).defines).toEqual({ HULL: 1 });
    few.dispose();
    // The first fir with as many: the pool's own strength at 400 and 600, the amount's at 800.
    const first = growTree('fraser', 7.5, SEED);
    const own = poolOf(first);
    for (const [count, strength] of [[400, P.strength], [600, P.strength], [800, A.strength]] as const) {
      const bulbs = buildBulbs(first, windStrand(first, count, SEED), 'micro', setColours('warm', ''));
      own.sync();
      expect(own.uniforms.uBulbPool.value.x).toBe(strength);
      bulbs.dispose();
    }
  });

  it('starts from the far rule it is handed: with the word carry the line runs from the carry\'s numbers', () => {
    setLook('carry', true);
    const far = farRule();
    expect(far).not.toBe(F);
    expect(lightByAmount(600, far).far).toBe(far);
    expect(lightByAmount(600).far).toEqual(far);
    const half = lightByAmount(700);
    expect(half.far.fade).toBeCloseTo((far.fade + A.fade) / 2, 12);
    expect(half.far.reach).toBeCloseTo((far.reach + A.reach) / 2, 12);
  });

  it('gives the pool of a tree with 600 bulbs the light it had, and with 800 the weaker, wider light', () => {
    setLook('fraser', true);
    setLook('lights', true);
    const tree = growTree('fraser', 7.5, SEED);
    const read = (count: number) => {
      const pool = poolOf(tree);
      const bulbs = buildBulbs(tree, windStrand(tree, count, SEED), 'micro', setColours('warm', ''));
      pool.sync();
      const shape = pool.uniforms.uFarShape.value;
      const out = { strength: pool.uniforms.uBulbPool.value.x, shape: [shape.x, shape.y, shape.z, shape.w], cells: pool.far.cells, far: Array.from(pool.uniforms.tBulbFar.value.image.data as Uint16Array) };
      bulbs.dispose();
      return out;
    };
    const first = read(600);
    expect(first.strength).toBe(P.strength);
    expect(first.shape).toEqual([F.core * F.core, 1 / F.fade, 1 / (F.reach * F.reach), P.strength * P.soft * P.soft]);
    // The far light of 600 bulbs is the one the far rule alone makes, to the last number.
    const strand = windStrand(tree, 600, SEED);
    const places = new Float32Array(strand.count * 4);
    for (let i = 0; i < strand.count; i += 1) for (let a = 0; a < 4; a += 1) places[i * 4 + a] = strand.bulbs[i * BULB_FLOATS + a]!;
    const pool = poolOf(tree);
    const bulbs = buildBulbs(tree, strand, 'micro', setColours('warm', ''));
    pool.sync();
    const light = new Float32Array(strand.count * 3);
    const colours = ((bulbs.mesh as THREE.InstancedMesh).instanceColor!.array) as Float32Array;
    for (let i = 0; i < strand.count; i += 1) {
      const grey = (0.2126 * colours[i * 3]! + 0.7152 * colours[i * 3 + 1]! + 0.0722 * colours[i * 3 + 2]!) * P.white;
      for (let a = 0; a < 3; a += 1) light[i * 3 + a] = colours[i * 3 + a]! * (1 - P.white) + grey;
    }
    expect(first.far).toEqual(Array.from(farLight(places, light, strand.count, P.strength * P.soft * P.soft).data));
    bulbs.dispose();

    const full = read(800);
    expect(full.strength).toBe(A.strength);
    expect(full.shape[0]).toBe(F.core * F.core);
    expect(full.shape[1]).toBeCloseTo(1 / A.fade, 12);
    expect(full.shape[2]).toBeCloseTo(1 / (A.reach * A.reach), 12);
    expect(full.shape[3]).toBeCloseTo(A.strength * P.soft * P.soft, 12);
    // The wider light's picture is larger: it reaches 0.8 m past the outermost bulb, not 0.42.
    for (let a = 0; a < 3; a += 1) expect(full.cells[a]).toBeGreaterThan(first.cells[a]!);
    const between = read(700);
    expect(between.strength).toBeCloseTo(P.strength + (A.bend[1] - P.strength) * 2 / 3, 12);
    expect(between.shape[1]).toBeCloseTo(1 / ((F.fade + A.fade) / 2), 12);
    // And the pool goes back when the full strand is taken off and a strand of 600 comes.
    const one = poolOf(tree);
    const big = buildBulbs(tree, windStrand(tree, 800, SEED), 'micro', setColours('warm', ''));
    expect(one.uniforms.uBulbPool.value.x).toBe(A.strength);
    big.dispose();
    const small = buildBulbs(tree, windStrand(tree, 600, SEED), 'micro', setColours('warm', ''));
    expect(one.uniforms.uBulbPool.value.x).toBe(P.strength);
    expect(one.uniforms.uFarShape.value.y).toBe(1 / F.fade);
    small.dispose();
  });

  it('holds less of one bulb near it and more far off at 800 than at 600, by the wider fade', () => {
    const wide = lightByAmount(800).far;
    // At 5 cm the two are near alike; at 40 cm the far rule's own light is all but gone and the wider one is not.
    expect(farOfOne(0.05 * 0.05, wide)).toBeGreaterThan(farOfOne(0.05 * 0.05));
    expect(farOfOne(0.4 * 0.4, wide)).toBeGreaterThan(20 * farOfOne(0.4 * 0.4));
    expect(farOfOne(0.42 * 0.42)).toBe(0);
    expect(farOfOne(0.79 * 0.79, wide)).toBeGreaterThan(0);
    expect(farOfOne(0.8 * 0.8, wide)).toBe(0);
  });

  it('draws the far glass by the same words up to 600 bulbs, and pointed past 600', () => {
    setLook('fraser', true);
    setLook('lights', true);
    setLook('spark', true);
    expect(lookSettings.lights.sparkTrial.variant).toBe(3);
    const tree = growTree('fraser', 7.5, SEED);
    const glassOf = (count: number): THREE.ShaderMaterial => {
      const bulbs = buildBulbs(tree, windStrand(tree, count, SEED), 'micro', setColours('warm', ''));
      const material = (bulbs.mesh as THREE.InstancedMesh).material as THREE.ShaderMaterial;
      bulbs.dispose();
      return material;
    };
    for (const count of [50, 400, 600]) {
      const glass = glassOf(count);
      expect(glass.defines).toEqual({ HULL: 1 });
      expect(glass.uniforms.uPoint).toBeUndefined();
    }
    const full = glassOf(800);
    expect(full.defines).toEqual({ HULL: 1, POINTED: 1 });
    expect((full.uniforms.uPoint!.value as THREE.Vector3).toArray()).toEqual([...A.point]);
    const half = glassOf(700).uniforms.uPoint!.value as THREE.Vector3;
    expect(half.x).toBeCloseTo(0.5005, 12);
    expect(half.y).toBeCloseTo(1.5, 12);
    expect(half.z).toBeCloseTo(0.8, 12);
    // The words of the glass: the line as it stood where POINTED is not set, the pointed one where it is.
    const words = full.fragmentShader;
    expect(words).toBe(glassOf(600).fragmentShader);
    const stood = '  lit = mix(lit, vec3(most), mix(uPale.x, uPale.y, smoothstep(uPale.z, 1.0, rho))) * hold + lit * (hold * (peak - 1.0));';
    expect(words.split('#ifdef POINTED').length).toBe(3);
    expect(words.split(stood).length).toBe(2);
    expect(words.indexOf('#else\n' + stood + '\n#endif')).toBeGreaterThan(0);
    // The fine glass, drawn from close, is the same bulb: where it is seen from far it is pointed alike.
    const fine = buildBulbs(tree, windStrand(tree, 800, SEED), 'micro', setColours('warm', ''), { fine: true });
    expect(((fine.mesh as THREE.InstancedMesh).material as THREE.ShaderMaterial).defines).toEqual({ POINTED: 1 });
    fine.dispose();
  });

  it('leaves the stand-in bulbs and the glass of the other words alone', () => {
    setLook('fraser', true);
    setLook('lights', true);
    const tree = growTree('fraser', 7.5, SEED);
    const bulbs = buildBulbs(tree, windStrand(tree, 800, SEED), 'micro', setColours('warm', ''));
    const material = (bulbs.mesh as THREE.InstancedMesh).material as THREE.ShaderMaterial;
    expect(material.defines ?? {}).toEqual({});
    expect(material.uniforms.uPoint).toBeUndefined();
    bulbs.dispose();
  });
});
