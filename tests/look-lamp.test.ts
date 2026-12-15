// The look word `lamp` (decision (361), point 3, the first thing): the far glass of the third drawing of `spark`
// as a small round and not a white capsule, pointed at every amount, each lamp dimmed by how deep it sits in the
// needles. Read before it at the first view, beads off, at pixel ratio 2 beside the approved picture at its own
// pixels: the lamps alone burnt 54 in 100 at 600 bulbs and 51 at 800 (the approved's 44), on a core 8.0 and
// 6.8 px wide (6.5). With the word: 21 and 19 in 100, 5.3 and 6.0 px.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { poolOf } from '../src/world/lights/pool';
import { setColours } from '../src/world/lights/standin';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;
const L = lookSettings.lights.lampTrial;
const T = lookSettings.lights.sparkTrial.third;
const A = lookSettings.lights.amount;
const P = lookSettings.lights.pool;

const off = (): void => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
};

afterEach(off);

/** The far glass and its skirt of the first fir with so many bulbs, as the page builds them. */
const built = (count: number, fine = false) => {
  setLook('fraser', true);
  setLook('lights', true);
  const tree = growTree('fraser', 7.5, SEED);
  const bulbs = buildBulbs(tree, windStrand(tree, count, SEED), 'micro', setColours('warm', ''), fine ? { fine: true } : undefined);
  const glass = (bulbs.mesh as THREE.InstancedMesh).material as THREE.ShaderMaterial;
  const skirt = bulbs.mesh.children.find((c) => c.name === 'bulb skirts') as THREE.InstancedMesh | undefined;
  const triangles = ((bulbs.mesh.geometry.index?.count ?? 0) / 3) * bulbs.mesh.count;
  const children = bulbs.mesh.children.length;
  bulbs.dispose();
  return { glass, skirt: skirt?.material as THREE.ShaderMaterial | undefined, triangles, children };
};

describe('the far glass as a small round lamp stands behind the word lamp', () => {
  it('is a trial that the word all switches on, off as the page opens', () => {
    expect(LOOK_TRIALS).toContain('lamp');
    expect(LOOK_KEPT).not.toContain('lamp');
    expect(LOOK_WITH_ALL).toContain('lamp');
    expect(lookOn('lamp')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('lamp')).toBe(true);
    off();
    lookFromAddress('?look=all,-lamp');
    expect(lookOn('lamp')).toBe(false);
    expect(lookOn('spark')).toBe(true);
    off();
    lookFromAddress('?look=fraser,lights,spark,lamp');
    expect(lookOn('lamp')).toBe(true);
  });

  it('holds the numbers of its second drawing', () => {
    expect(L.swell).toBe(T.swell);
    expect(L.stretch).toBe(0);
    expect(L.point).toEqual([0.001, 3, 0.8]);
    expect(L.dim).toEqual([0.6, 0.85, 1.12]);
    expect(L.peak).toEqual([1.2, 0.3, 0.5]);
    // The deepest lamp keeps over half its light, and no lamp is brighter than it was.
    expect(L.dim[0]).toBeGreaterThan(0.5);
    expect(L.dim[0]).toBeLessThan(1);
    expect(L.dim[1]).toBeLessThan(L.dim[2]);
    // The middle of the round is held under the top, where the third's was whole.
    expect(L.point[2]).toBeLessThan(1);
    expect(L.point[2]).toBeGreaterThan(A.point[2]);
    expect(L.peak[0]).toBeLessThan(T.peak[0]);
  });

  it('with the word off the glass is told what it was told: nothing of the lamp, pointed past 600 by the amount alone', () => {
    setLook('spark', true);
    expect(lookSettings.lights.sparkTrial.variant).toBe(3);
    for (const count of [200, 600]) {
      const { glass, skirt } = built(count);
      expect(glass.defines).toEqual({ HULL: 1 });
      expect(glass.uniforms.uPoint).toBeUndefined();
      expect(glass.uniforms.uDim).toBeUndefined();
      expect(skirt!.defines ?? {}).toEqual({});
      expect((glass.uniforms.uForm!.value as THREE.Vector3).y).toBe(T.stretch);
      expect((glass.uniforms.uPeak!.value as THREE.Vector3).toArray()).toEqual([...T.peak]);
      expect((glass.uniforms.uSwell!.value as THREE.Vector3).x).toBe(T.swell);
    }
    const full = built(800);
    expect(full.glass.defines).toEqual({ HULL: 1, POINTED: 1 });
    expect((full.glass.uniforms.uPoint!.value as THREE.Vector3).toArray()).toEqual([...A.point]);
    expect(full.glass.uniforms.uDim).toBeUndefined();
    expect(full.skirt!.defines ?? {}).toEqual({});
  });

  it('with the word the far glass is a round, pointed by the word\'s own point at every amount, and dimmed by its depth', () => {
    setLook('spark', true);
    setLook('lamp', true);
    for (const count of [50, 200, 400, 600, 700, 800]) {
      const { glass, skirt } = built(count);
      expect(glass.defines).toEqual({ HULL: 1, POINTED: 1, LAMP: 1 });
      expect((glass.uniforms.uPoint!.value as THREE.Vector3).toArray()).toEqual([...L.point]);
      expect((glass.uniforms.uDim!.value as THREE.Vector3).toArray()).toEqual([...L.dim]);
      expect((glass.uniforms.uForm!.value as THREE.Vector3).y).toBe(0);
      expect((glass.uniforms.uForm!.value as THREE.Vector3).x).toBe(T.rim[0]);
      expect((glass.uniforms.uPeak!.value as THREE.Vector3).toArray()).toEqual([...L.peak]);
      expect((glass.uniforms.uSwell!.value as THREE.Vector3).x).toBe(L.swell);
      // The light round a lamp is dimmed with it: the skirt reads the same three numbers.
      expect(skirt!.defines).toEqual({ LAMP: 1 });
      expect(skirt!.uniforms).toBe(glass.uniforms);
    }
    // The fine glass, seen from far, is the same lamp.
    expect(built(600, true).glass.defines).toEqual({ POINTED: 1, LAMP: 1 });
  });

  it('adds no triangle, no draw and no other words to the programs: the same text, read by one mark more', () => {
    setLook('spark', true);
    const before = built(600);
    setLook('lamp', true);
    const after = built(600);
    expect(after.triangles).toBe(before.triangles);
    expect(after.children).toBe(before.children);
    expect(after.glass.vertexShader).toBe(before.glass.vertexShader);
    expect(after.glass.fragmentShader).toBe(before.glass.fragmentShader);
    expect(after.skirt!.vertexShader).toBe(before.skirt!.vertexShader);
    expect(after.skirt!.fragmentShader).toBe(before.skirt!.fragmentShader);
    // The mark is read once where the lamp's depth is told, once where it is taken, and once where the glass holds its light.
    expect(after.glass.vertexShader.split('#ifdef LAMP').length).toBe(3);
    expect(after.glass.fragmentShader.split('#ifdef LAMP').length).toBe(3);
    expect(after.skirt!.vertexShader.split('#ifdef LAMP').length).toBe(3);
    expect(after.skirt!.fragmentShader).not.toContain('LAMP');
    expect(after.glass.vertexShader).toContain('vDim = mix(uDim.x, 1.0, smoothstep(uDim.y, uDim.z, aOut));');
    expect(after.glass.fragmentShader).toContain('#ifdef LAMP\n  hold *= vDim;\n#endif');
    expect(after.skirt!.vertexShader).toContain('held *= mix(uDim.x, 1.0, smoothstep(uDim.y, uDim.z, aOut));');
  });

  it('at the level whose places read no lamp of their own (Low) the glass is told the numbers it had before the word', () => {
    setLook('fraser', true);
    setLook('lights', true);
    setLook('spark', true);
    setLook('lamp', true);
    const renderer = {
      getRenderTarget: () => null,
      getDrawingBufferSize: (v: THREE.Vector2) => v.set(1920, 1080),
    } as unknown as THREE.WebGLRenderer;
    const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
    camera.updateMatrixWorld(true);
    for (const [count, point] of [[600, [1, 1, 1]], [800, [...A.point]]] as const) {
      const tree = growTree('fraser', 7.5, SEED);
      const pool = poolOf(tree);
      const bulbs = buildBulbs(tree, windStrand(tree, count, SEED), 'micro', setColours('warm', ''));
      const glass = (bulbs.mesh as THREE.InstancedMesh).material as THREE.ShaderMaterial;
      const skirt = bulbs.mesh.children.find((c) => c.name === 'bulb skirts') as THREE.InstancedMesh;
      const u = glass.uniforms;
      const told = (): number[][] => [[(u.uForm!.value as THREE.Vector3).y], (u.uPeak!.value as THREE.Vector3).toArray(), (u.uPoint!.value as THREE.Vector3).toArray(), (u.uDim!.value as THREE.Vector3).toArray()];
      const lamp = [[0], [...L.peak], [...L.point], [...L.dim]];
      // The skirt draws before the glass: whichever part draws first tells the numbers.
      const draw = (part: THREE.Object3D): void => part.onBeforeRender(renderer, new THREE.Scene(), camera, bulbs.mesh.geometry, glass, null as never);
      draw(skirt);
      expect(told()).toEqual(lamp);
      pool.setDetail(P.two / 2);
      expect(pool.reads).toBe(0);
      draw(skirt);
      const low = told();
      expect(low[0]).toEqual([T.stretch]);
      expect(low[1]).toEqual([...T.peak]);
      expect(low[2]).toEqual(point);
      // No lamp is dimmed there: the two marks stand past every place of the crown, so the share is 1 whole.
      expect(low[3]![0]).toBe(1);
      expect(low[3]![1]).toBeGreaterThan(1000);
      draw(bulbs.mesh);
      expect(told()).toEqual(low);
      // The middle level reads two lamps of its own and draws the lamp.
      pool.setDetail((P.two + P.four) / 2);
      expect(pool.reads).toBe(2);
      draw(bulbs.mesh);
      expect(told()).toEqual(lamp);
      bulbs.dispose();
    }
  });

  it('is of the third drawing of spark alone: without spark the word moves nothing', () => {
    const before = built(600);
    setLook('lamp', true);
    const after = built(600);
    expect(after.glass.defines ?? {}).toEqual(before.glass.defines ?? {});
    expect(after.glass.vertexShader).toBe(before.glass.vertexShader);
    expect(after.glass.fragmentShader).toBe(before.glass.fragmentShader);
    expect(after.glass.uniforms.uDim).toBeUndefined();
    expect(after.glass.uniforms.uPoint).toBeUndefined();
    expect(after.skirt).toBeUndefined();
  });
});
