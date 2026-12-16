// The look word `facet` (decision (397), point 4, the third cure of its ranking): the share of a lamp's near
// light a place of the fir takes. Read before it at the first view, beads off, at pixel ratio 2 beside the
// approved picture at its own pixels: the shoots beside a lamp stood as smooth bright fans; light and dark in
// the lit parts of the shoot read 0.344 against the approved's 0.434, and lit points 414 against 773.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFirShoots, buildFraserTwigs, type FraserTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

const SEED = config.seed;
const F = lookSettings.fraser;
const C = F.facetTrial;
const MARKS = ['FACET', 'FACET_LOW', 'FACET_RISE', 'FACET_POWER', 'FACET_CELLS', 'FACET_NEAR'] as const;
/** The words the fir is drawn with, with the word facet and without it. */
const WITH = '?look=all';
const WITHOUT = '?look=all,-facet';

const off = (): void => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
};

afterEach(off);

interface Drawn { defines: Record<string, unknown>; fragment: string; vertex: string; triangles: number; colours: Record<string, number[]>; names: string[] }

/** What a fir is drawn with: a renderer that draws nothing writes down the materials the fir asks it to draw with. */
const drawn = (): Drawn[] => {
  setLook('fraser', true);
  return drawnOf(buildFraserTwigs(growTree('fraser', 6, SEED), F.modelSeed));
};

/** A room's greens of the fir's own shoots: a short bough, as a room hands it to buildFirShoots. */
const greens = (): Drawn[] => {
  setLook('fraser', true);
  const list = new Float32Array(40 * TWIG_FLOATS);
  for (let i = 0; i < 40; i += 1) list.set([-0.3 + i * 0.012, 1.5, 0, i % 2 === 0 ? 0.6 : -0.6, -0.2, 0.77, F.shootLength], i * TWIG_FLOATS);
  const built = buildFirShoots(list)!;
  built.setAllFar(true);
  return drawnOf(built);
};

const drawnOf = (built: FraserTwigs): Drawn[] => {
  built.mesh.updateMatrixWorld(true);
  const found = new Map<THREE.ShaderMaterial, THREE.BufferGeometry>();
  const renderer = {
    info: { autoReset: true },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(1920, 1080),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial) => {
      found.set(material, geometry);
    },
  } as unknown as THREE.WebGLRenderer;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  camera.position.set(0.4, 1.6, 1.1);
  camera.lookAt(0, 1.5, 0);
  camera.updateMatrixWorld(true);
  built.mesh.onBeforeRender(renderer, new THREE.Scene(), camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
  const list = [...found.entries()].map(([m, g]) => ({
    defines: { ...m.defines },
    fragment: m.fragmentShader,
    vertex: m.vertexShader,
    triangles: ((g.index?.count ?? 0) / 3) * ((g as THREE.InstancedBufferGeometry).instanceCount ?? 1),
    colours: Object.fromEntries(['uCardStem', 'uStem', 'uStemDark', 'uTop', 'uUnder'].filter((n) => m.uniforms[n]).map((n) => [n, (m.uniforms[n]!.value as THREE.Vector3).toArray()])),
    names: Object.keys(m.uniforms).sort(),
  }));
  built.dispose();
  return list;
};

describe("a place's share of a lamp's near light stands behind the word facet", () => {
  it('is a trial that the word all switches on, off as the page opens', () => {
    expect(LOOK_TRIALS).toContain('facet');
    expect(LOOK_KEPT).not.toContain('facet');
    expect(LOOK_WITH_ALL).toContain('facet');
    expect(lookOn('facet')).toBe(false);
    lookFromAddress(WITH);
    expect(lookOn('facet')).toBe(true);
    expect(lookOn('glint')).toBe(true);
    off();
    lookFromAddress(WITHOUT);
    expect(lookOn('facet')).toBe(false);
    expect(lookOn('glint')).toBe(true);
  });

  it('holds the numbers of its second drawing', () => {
    expect(C.low).toBe(0.55);
    expect(C.power).toBe(3);
    expect(C.cell).toBe(0.007);
    expect(C.near).toEqual([0.0009, 0.0014]);
    // A place is wider than a needle (2 mm) and far narrower than a lamp's reach.
    expect(C.cell).toBeGreaterThan(0.002);
    expect(C.cell).toBeLessThan(lookSettings.lights.pool.reach / 4);
    expect(C.low).toBeGreaterThan(0);
    expect(C.low).toBeLessThan(1);
    expect(C.power).toBeGreaterThanOrEqual(1);
    // Its fade by nearness has its edges in order (decisions (405), point 5 and (410)) and is whole at the first
    // view: a fir of 7.5 ft over 1,060 px at pixel ratio 2 stands at 0.0022 m a pixel, and in a window of 3840 by
    // 2160 at 0.0018. There a place is 3 to 4 px wide; where it would be 8 px wide (0.0009) it is gone.
    expect(C.near[0]).toBeLessThan(C.near[1]);
    expect(C.near[1]).toBeLessThan((7.5 * 0.3048) / 1272);
    expect(C.cell / C.near[0]).toBeLessThan(8);
  });

  it('adds no light: the mean share over many places is one, and no place is left dark', () => {
    const rise = (C.power + 1) * (1 - C.low);
    const share = (own: number): number => C.low + rise * Math.exp(C.power * Math.log(own));
    let sum = 0;
    const N = 100000;
    for (let i = 0; i < N; i += 1) sum += share((i + 0.5) / N);
    expect(sum / N).toBeCloseTo(1, 6);
    expect(share(1e-9)).toBeCloseTo(C.low, 6);
    expect(share(1)).toBeCloseTo(C.low + rise, 9);
    // Half the places take less than the whole, and the brightest no more than three times it.
    expect(share(0.5)).toBeLessThan(1);
    expect(share(1)).toBeLessThanOrEqual(3);
  });

  it("with the word off the fir's materials are told nothing of it", () => {
    for (const m of drawn()) for (const mark of MARKS) expect(m.defines[mark]).toBeUndefined();
    lookFromAddress(WITHOUT);
    const firs = drawn();
    expect(firs.length).toBeGreaterThan(1);
    for (const m of firs) for (const mark of MARKS) expect(m.defines[mark]).toBeUndefined();
  });

  it('with the word every material of the fir takes six marks, and nothing else differs: no uniform is added', () => {
    lookFromAddress(WITHOUT);
    const before = drawn();
    off();
    lookFromAddress(WITH);
    const after = drawn();
    expect(after.length).toBe(before.length);
    for (const [i, m] of after.entries()) {
      expect(m.fragment).toBe(before[i]!.fragment);
      expect(m.vertex).toBe(before[i]!.vertex);
      expect(m.triangles).toBe(before[i]!.triangles);
      expect(m.names).toEqual(before[i]!.names);
      expect(m.colours).toEqual(before[i]!.colours);
      const { FACET: on, FACET_LOW: low, FACET_RISE: rise, FACET_POWER: power, FACET_CELLS: cells, FACET_NEAR: near, ...rest } = m.defines;
      expect(on).toBe('');
      // The least share and the rise are the word spread's, on under the word all (decision (593)).
      expect(low).toBe('0.250');
      expect(rise).toBe('3.000');
      expect(power).toBe('3.0');
      expect(cells).toBe('142.86');
      expect(near).toBe('0.00090, 0.00140');
      expect(rest).toEqual(before[i]!.defines);
    }
    // The word's own least share and rise, the word spread left out.
    off();
    lookFromAddress('?look=all,-spread');
    for (const m of drawn()) {
      expect(m.defines.FACET_LOW).toBe('0.550');
      expect(m.defines.FACET_RISE).toBe('1.800');
    }
  });

  it("the program reads the word only where a place reads the strand's own lamps: a level that reads none is not moved", () => {
    const one = drawn()[0]!;
    expect(one.vertex).not.toContain('FACET');
    const text = one.fragment;
    expect(text.match(/#ifdef FACET\n/g)!.length).toBe(2);
    const from = text.indexOf('if (uBulbPool.w > 0.5) {\n      vec4 bulbTo[4];');
    const to = text.indexOf('vec3 poolNear = pool;');
    expect(from).toBeGreaterThan(0);
    expect(to).toBeGreaterThan(from);
    expect(text.indexOf('FACET')).toBeGreaterThan(from);
    expect(text.lastIndexOf('FACET')).toBeLessThan(to);
    // Needles and far shoots take it; wood and buds do not. Seen near, every place takes the whole.
    expect(text).toContain('float facetLit = needle || card ? mix(1.0, float(FACET_LOW) + float(FACET_RISE) * pow(facetShare, float(FACET_POWER)), smoothstep(facetNear.x, facetNear.y, facetPixel)) : 1.0;');
    // The lamp's mirror (the word glint) is taken before the share and is not moved by it.
    expect(text.indexOf('vec3 mirrored = mix(bulbLight[i]')).toBeLessThan(text.indexOf('bulbLight[i] *= facetLit;'));
    expect(text.indexOf('bulbLight[i] *= facetLit;')).toBeGreaterThan(0);
  });

  it("a room's greens are not told the word: it was drawn and judged for the fir (as the words comb, grain and glint)", () => {
    lookFromAddress(WITHOUT);
    const before = greens();
    off();
    lookFromAddress(WITH);
    const after = greens();
    expect(after.length).toBeGreaterThan(0);
    expect(after.length).toBe(before.length);
    for (const [i, m] of after.entries()) {
      expect(m.defines).toEqual(before[i]!.defines);
      for (const mark of MARKS) expect(m.defines[mark]).toBeUndefined();
      expect(m.fragment).toBe(before[i]!.fragment);
    }
  });
});
