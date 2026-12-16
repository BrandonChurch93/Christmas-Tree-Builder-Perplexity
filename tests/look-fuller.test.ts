// The look word `fuller` (decision (460), point 6): the far lamp's own size past 600 bulbs. Up to 600 bulbs
// nothing moves; from there on a straight line to 800 bulbs and over the far glass is drawn smaller, so that a
// lamp among many is a small point with the fir dark round it. Read at the first view with 800 bulbs, the bead
// string off, at pixel ratio 2 beside the approved picture at its own pixels: the lamps that count 105 to 130
// (the approved's 171), the lit points 546 to 637 (773). On with the word `all` by decision (467).
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, amountOn, fullerShare, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { poolOf } from '../src/world/lights/pool';
import { setColours } from '../src/world/lights/standin';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;
const F = lookSettings.lights.fullerTrial;
const L = lookSettings.lights.lampTrial;
const T = lookSettings.lights.sparkTrial.third;
const A = lookSettings.lights.amount;
const P = lookSettings.lights.pool;

const off = (): void => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
};

afterEach(off);

/** The far glass and its skirt of the first fir with so many bulbs, as the page builds them under these words. */
const built = (count: number, words: readonly ('spark' | 'lamp' | 'fuller')[]) => {
  setLook('fraser', true);
  setLook('lights', true);
  for (const word of words) setLook(word, true);
  const tree = growTree('fraser', 7.5, SEED);
  const bulbs = buildBulbs(tree, windStrand(tree, count, SEED), 'micro', setColours('warm', ''));
  const glass = (bulbs.mesh as THREE.InstancedMesh).material as THREE.ShaderMaterial;
  const skirt = bulbs.mesh.children.find((c) => c.name === 'bulb skirts') as THREE.InstancedMesh | undefined;
  const read = {
    swell: (glass.uniforms.uSwell!.value as THREE.Vector3).x,
    uniforms: Object.keys(glass.uniforms).sort(),
    told: Object.fromEntries(Object.entries(glass.uniforms).filter(([name]) => name !== 'uSwell' && name !== 'tLit').map(([name, u]) => [name, JSON.stringify((u as { value: unknown }).value)])),
    programs: [glass.vertexShader, glass.fragmentShader, (skirt?.material as THREE.ShaderMaterial | undefined)?.vertexShader, (skirt?.material as THREE.ShaderMaterial | undefined)?.fragmentShader],
    defines: JSON.stringify(glass.defines),
    triangles: ((bulbs.mesh.geometry.index?.count ?? 0) / 3) * bulbs.mesh.count,
    children: bulbs.mesh.children.length,
  };
  bulbs.dispose();
  off();
  return read;
};

describe("the far lamp's own size past 600 bulbs stands behind the word fuller", () => {
  it('is a trial that the word all switches on, off as the page opens', () => {
    expect(LOOK_TRIALS).toContain('fuller');
    expect(LOOK_KEPT).not.toContain('fuller');
    expect(LOOK_WITH_ALL).toContain('fuller');
    expect(lookOn('fuller')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('fuller')).toBe(true);
    off();
    lookFromAddress('?look=all,-fuller');
    expect(lookOn('fuller')).toBe(false);
    expect(lookOn('lamp')).toBe(true);
    off();
    lookFromAddress('?look=fraser,lights,spark,lamp,fuller');
    expect(lookOn('fuller')).toBe(true);
  });

  it('holds its one number: the lamp at 800 bulbs is smaller than the lamp at 600', () => {
    expect(F).toEqual({ swell: 3.5 });
    expect(F.swell).toBeLessThan(L.swell);
    expect(L.swell).toBe(4.4);
  });

  it('its line stands at nothing up to 600 bulbs on every fir, and where the rule of the amount does not act', () => {
    for (const heightFt of config.catalogue.heightsFt) {
      for (let count = 0; count <= A.from; count += config.catalogue.lightAmount.step) expect(fullerShare(heightFt, count)).toBe(0);
    }
    expect(fullerShare(7.5, 650)).toBeCloseTo(0.25, 12);
    expect(fullerShare(7.5, 700)).toBeCloseTo(0.5, 12);
    expect(fullerShare(7.5, 800)).toBe(1);
    expect(fullerShare(7.5, 1200)).toBe(1);
    // The 6 ft fir's lamps count for more than they are (amountOn): the strand's own count holds the line there.
    expect(amountOn(6, 700)).toBeGreaterThan(A.to);
    expect(fullerShare(6, 700)).toBeCloseTo(0.5, 12);
    expect(fullerShare(6, 600)).toBe(0);
    // A higher fir's lamps count for fewer: 800 of them are under the rule's 600 there, and nothing moves.
    const high = Math.max(...config.catalogue.heightsFt);
    if (high > A.first) {
      expect(amountOn(high, 800)).toBeLessThan(A.from);
      expect(fullerShare(high, 800)).toBe(0);
    }
  });

  it('with the word off the glass is told the size it was told, at every amount', () => {
    for (const count of [200, 600, 700, 800]) expect(built(count, ['spark', 'lamp']).swell).toBe(4.4);
  });

  it('with the word the glass is told the lamp\'s own size up to 600 bulbs and the smaller one on a straight line to 800', () => {
    for (const count of [50, 200, 400, 600]) expect(built(count, ['spark', 'lamp', 'fuller']).swell).toBe(4.4);
    expect(built(700, ['spark', 'lamp', 'fuller']).swell).toBeCloseTo(3.95, 12);
    expect(built(800, ['spark', 'lamp', 'fuller']).swell).toBe(3.5);
  });

  it('moves the one number alone: the same programs, marks, uniforms, triangles and parts, at 600 and at 800', () => {
    for (const count of [600, 800]) {
      const before = built(count, ['spark', 'lamp']);
      const after = built(count, ['spark', 'lamp', 'fuller']);
      expect(after.programs).toEqual(before.programs);
      expect(after.defines).toBe(before.defines);
      expect(after.uniforms).toEqual(before.uniforms);
      expect(after.told).toEqual(before.told);
      expect(after.triangles).toBe(before.triangles);
      expect(after.children).toBe(before.children);
    }
  });

  it('is of the lamp alone: without the word lamp it moves nothing', () => {
    expect(built(800, ['spark', 'fuller']).swell).toBe(T.swell);
    expect(built(800, ['spark', 'fuller']).swell).toBe(built(800, ['spark']).swell);
  });

  it('goes with the lamp at the level whose places read no lamp of their own (Low): there the glass has the size it had', () => {
    setLook('fraser', true);
    setLook('lights', true);
    for (const word of ['spark', 'lamp', 'fuller'] as const) setLook(word, true);
    const renderer = {
      getRenderTarget: () => null,
      getDrawingBufferSize: (v: THREE.Vector2) => v.set(1920, 1080),
    } as unknown as THREE.WebGLRenderer;
    const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
    camera.updateMatrixWorld(true);
    const tree = growTree('fraser', 7.5, SEED);
    const pool = poolOf(tree);
    const bulbs = buildBulbs(tree, windStrand(tree, 800, SEED), 'micro', setColours('warm', ''));
    const glass = (bulbs.mesh as THREE.InstancedMesh).material as THREE.ShaderMaterial;
    const skirt = bulbs.mesh.children.find((c) => c.name === 'bulb skirts') as THREE.InstancedMesh;
    const told = (): number => (glass.uniforms.uSwell!.value as THREE.Vector3).x;
    const draw = (part: THREE.Object3D): void => part.onBeforeRender(renderer, new THREE.Scene(), camera, bulbs.mesh.geometry, glass, null as never);
    draw(skirt);
    expect(told()).toBeCloseTo(F.swell, 12);
    pool.setDetail(P.two / 2);
    expect(pool.reads).toBe(0);
    draw(skirt);
    expect(told()).toBe(T.swell);
    draw(bulbs.mesh);
    expect(told()).toBe(T.swell);
    pool.setDetail((P.two + P.four) / 2);
    expect(pool.reads).toBe(2);
    draw(bulbs.mesh);
    expect(told()).toBeCloseTo(F.swell, 12);
    bulbs.dispose();
  });
});
