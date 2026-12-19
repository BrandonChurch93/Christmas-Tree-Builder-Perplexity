// The near fill (the look word `nearfill`: decision (861)). A fill at the lens: the room's light on a real needle
// near the lens is times a number, so the bare fir an arm's length away shows its needles' make and not dark green
// on black. Kept under the word all, the thirty-eighth. Light and not shape: no triangle, no uniform more.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFirShoots, buildFraserTwigs, nearFillDefines } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const N = F.nearFill;
// The number by the lead's target (decision (861), point 4): the nearest view's median luma at 20, within 1.
const GAIN = 1.85;

const off = (): void => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_TRIALS, ...LOOK_KEPT] as const) setLook(word, false);
};

afterEach(off);

interface Drawn { defines: Record<string, unknown>; fragment: string; vertex: string; triangles: number; names: string[] }

/** What the fir is drawn with: a renderer that draws nothing writes down each material the fir asks for. */
const drawn = (of?: ReturnType<typeof buildFraserTwigs>): Drawn[] => {
  setLook('fraser', true);
  const built = of ?? buildFraserTwigs(growTree('fraser', 6, config.seed), F.modelSeed);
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
  return [...found.entries()].map(([m, g]) => ({
    defines: { ...m.defines },
    fragment: m.fragmentShader,
    vertex: m.vertexShader,
    triangles: ((g.index?.count ?? 0) / 3) * ((g as THREE.InstancedBufferGeometry).instanceCount ?? 1),
    names: Object.keys(m.uniforms).sort(),
  }));
};

describe('the fill at the lens stands behind the word nearfill', () => {
  it('is a trial that the word all switches on, the thirty-eighth (decision (861), point 7); a page is asked without it by -nearfill', () => {
    expect(LOOK_TRIALS).toContain('nearfill');
    expect(LOOK_KEPT).not.toContain('nearfill');
    expect(LOOK_WITH_ALL).toContain('nearfill');
    // The pin was 38; restneedle, roundblade and bladegreen are the thirty-ninth to the forty-first (decisions (909), point 4 and (910), point 2).
    // The pin was 41; toplay is the forty-second (decision (931), point 1).
    // The pin was 42; glowlast is the forty-third (decision (940), point 3).
    // The pin was 43; paleline is the forty-fourth (decision (946), point 3).
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5).
    expect(LOOK_WITH_ALL).toHaveLength(63);
    expect(LOOK_WITH_ALL[37]).toBe('nearfill');
    expect(lookOn('nearfill')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('nearfill')).toBe(true);
    off();
    lookFromAddress('?look=all,-nearfill');
    expect(lookOn('nearfill')).toBe(false);
    off();
    lookFromAddress('?look=all,nearfill');
    expect(lookOn('nearfill')).toBe(true);
  });

  it('holds its numbers: whole to 1.2 m from the lens and none from 2 m, as the near blade; a number over 1 and never over 4', () => {
    expect(N.near).toEqual([1.2, 2.0]);
    expect(N.near).toEqual(F.nearBlade.near);
    expect(N.gain).toBe(GAIN);
    // The lead's ceiling (decision (861), point 4): the number is no more than 4.
    expect(N.gain).toBeGreaterThan(1);
    expect(N.gain).toBeLessThanOrEqual(4);
  });

  it('tells the drawing its numbers by name, each to three places', () => {
    expect(nearFillDefines()).toEqual({ NEAR_FILL: '', NF_FROM: '1.200', NF_TO: '2.000', NF_GAIN: GAIN.toFixed(3) });
  });

  it('with the word every material of the fir takes its marks and nothing else differs: no uniform, no triangle, no line of the drawing', () => {
    lookFromAddress('?look=all,-nearfill');
    const before = drawn();
    off();
    lookFromAddress('?look=all,nearfill');
    const after = drawn();
    expect(after.length).toBe(before.length);
    expect(after.length).toBeGreaterThan(0);
    const marks = nearFillDefines();
    for (const [i, m] of after.entries()) {
      expect(m.fragment).toBe(before[i]!.fragment);
      expect(m.vertex).toBe(before[i]!.vertex);
      expect(m.triangles).toBe(before[i]!.triangles);
      expect(m.names).toEqual(before[i]!.names);
      const rest = { ...m.defines };
      for (const [name, value] of Object.entries(marks)) {
        expect(rest[name]).toBe(value);
        delete rest[name];
      }
      expect(rest).toEqual(before[i]!.defines);
      for (const name of Object.keys(marks)) expect(before[i]!.defines[name]).toBeUndefined();
    }
  });

  it("fills real needles alone, by their distance from the lens, the room's light alone, and only with no strand lit: no stem, no far card, no bulb's light", () => {
    lookFromAddress('?look=all,nearfill');
    for (const m of drawn()) {
      expect(m.vertex).not.toContain('NEAR_FILL');
      // One place in the drawing, under the mark: a needle that is no card, the room's light times the number.
      expect(m.fragment.split('#ifdef NEAR_FILL').length - 1).toBe(1);
      const block = /#ifdef NEAR_FILL\n([\s\S]*?)#endif\n/.exec(m.fragment)![1]!;
      const code = block.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('//'));
      // Held by the strand (decision (861), point 5): no fill where the strand lights the needles, by the very
      // test under which the drawing reads the strand's light.
      expect(code).toEqual(['if (needle && !card && !(uBulbPool.w > 0.5 || uBulbFar.x > 0.0)) light *= 1.0 + (float(NF_GAIN) - 1.0) * (1.0 - smoothstep(float(NF_FROM), float(NF_TO), distance(cameraPosition, vWorld)));']);
      expect(m.fragment).toContain('if (uTerm < 0.5 && (uBulbPool.w > 0.5 || uBulbFar.x > 0.0)) {');
      // The strand's own light is added after it, outside the fill: the very next line of code is the sum.
      const after = m.fragment.slice(m.fragment.indexOf('#ifdef NEAR_FILL'));
      const next = after.slice(after.indexOf('#endif\n') + 7).split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('//'))[0];
      expect(next).toBe('gl_FragColor = vec4((light * shade * uLevel + pool) * (1.0 - vOpen.w), alpha);');
      // Outside the mark no line names its numbers.
      const plain = m.fragment.replace(/#ifdef NEAR_FILL\n[\s\S]*?#endif\n/, '');
      expect(/\bNF_[A-Z_]+\b/.test(plain)).toBe(false);
    }
  });
  it("is the fir's alone: a room's greens, which read no strand and so no hold, take no mark of it, near or far (the proof of decision (863))", () => {
    // MEASURED in the proof: with the mark on every shoot the lit nearest view differed from the page without the
    // word in 8,349 pixels, all on one spray of a room's greens. The greens are built with an empty pool, so the
    // hold by the strand never holds them; the fill is given to the fir's crown alone.
    const list = new Float32Array(40 * TWIG_FLOATS);
    for (let i = 0; i < 40; i += 1) list.set([-0.3 + i * 0.012, 1.5, 0, i % 2 === 0 ? 0.6 : -0.6, -0.2, 0.77, 0.09 + (i % 9) * 0.01], i * TWIG_FLOATS);
    const marks = Object.keys(nearFillDefines());
    for (const look of ['?look=all,nearfill', '?look=all,-nearfill']) {
      off();
      lookFromAddress(look);
      for (const far of [false, true]) {
        const built = buildFirShoots(list)!;
        built.setAllFar(far);
        const greens = drawn(built);
        expect(greens.length).toBeGreaterThan(0);
        for (const m of greens) for (const name of marks) expect(m.defines[name]).toBeUndefined();
      }
    }
    // And the fir's own crown takes it, on every material.
    off();
    lookFromAddress('?look=all,nearfill');
    for (const m of drawn()) for (const name of marks) expect(m.defines[name]).toBeDefined();
  });
});
