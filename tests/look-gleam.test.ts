import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_TRIALS, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFraserTwigs, needleLightOn } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const L = F.needleLight;
const SEED = F.modelSeed;

afterEach(() => {
  for (const word of ['fraser', 'needle', 'gleam'] as const) setLook(word, false);
});

/** What a fir is drawn with: a renderer that draws nothing writes down the materials the fir asks it to draw with. */
const drawn = (): { defines: Record<string, unknown>; fragment: string; vertex: string; triangles: number }[] => {
  setLook('fraser', true);
  const built = buildFraserTwigs(growTree('fraser', 6, config.seed), SEED);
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
  const list = [...found.entries()].map(([m, g]) => ({ defines: { ...m.defines }, fragment: m.fragmentShader, vertex: m.vertexShader, triangles: ((g.index?.count ?? 0) / 3) * ((g as THREE.InstancedBufferGeometry).instanceCount ?? 1) }));
  built.dispose();
  return list;
};
const lightNames = (d: Record<string, unknown>): string[] => Object.keys(d).filter((k) => k === 'NEEDLE_LIGHT' || k.startsWith('NL_'));

describe("the needles' light stands behind the word gleam", () => {
  it('is a trial word that is off, and it works only with the word needle', () => {
    expect(LOOK_TRIALS).toContain('gleam');
    expect(lookOn('gleam')).toBe(false);
    expect(needleLightOn()).toBe(false);
    setLook('gleam', true);
    expect(needleLightOn()).toBe(false);
    setLook('needle', true);
    expect(needleLightOn()).toBe(true);
    setLook('gleam', false);
    expect(needleLightOn()).toBe(false);
  });

  it('with the word off, or without the word needle, no material is told of it', () => {
    for (const words of [[], ['needle'], ['gleam']] as const) {
      for (const word of ['needle', 'gleam'] as const) setLook(word, (words as readonly string[]).includes(word));
      const all = drawn();
      expect(all.length).toBeGreaterThan(1);
      for (const m of all) expect(lightNames(m.defines)).toEqual([]);
    }
  });

  it('with both words the real needles are told of it and the far cards are not; the shader, the draws and the triangles are the same', () => {
    setLook('needle', true);
    const off = drawn();
    setLook('gleam', true);
    const on = drawn();
    expect(on.length).toBe(off.length);
    const V = L.variants[L.variant - 1]!;
    let real = 0;
    let cards = 0;
    for (const [i, m] of on.entries()) {
      // Nothing but the defines differs: one program text, the same corners.
      expect(m.fragment).toBe(off[i]!.fragment);
      expect(m.vertex).toBe(off[i]!.vertex);
      expect(m.triangles).toBe(off[i]!.triangles);
      const { NEEDLE_LIGHT: _mark, ...rest } = m.defines;
      const own = Object.fromEntries(Object.entries(rest).filter(([k]) => k.startsWith('NL_')));
      // The far card is told one thing of the gleam: the mean of what it does to the needles' colour
      // (CARD_SKIN, step B), so far and real stay one green. It is given none of the gleam's own light.
      const same = Object.fromEntries(Object.entries(rest).filter(([k]) => !k.startsWith('NL_') && k !== 'CARD_SKIN'));
      expect(same).toEqual(off[i]!.defines);
      if (m.defines.CARD !== undefined) {
        cards += 1;
        expect(lightNames(m.defines)).toEqual([]);
        expect(m.defines.CARD_SKIN).toMatch(/^mat3\(/);
        continue;
      }
      expect(m.defines.CARD_SKIN).toBeUndefined();
      real += 1;
      expect(m.defines.NEEDLE_LIGHT).toBe('');
      expect(own.NL_ROUND).toBe(L.round.toFixed(3));
      expect(own.NL_FROM).toBe(L.fromPx[0].toFixed(2));
      expect(own.NL_WHOLE).toBe(L.fromPx[1].toFixed(2));
      expect(own.NL_WRAP).toBe(V.wrap.toFixed(3));
      expect(own.NL_GLEAM).toBe(V.gleam[0].toFixed(3));
      expect(own.NL_BAND_POWER).toBe(V.band[1].toFixed(1));
      expect(own.NL_TONE).toBe(V.tone.toFixed(3));
      expect(own.NL_DARK).toBe(V.dark.toFixed(3));
      expect(own.NL_BLOOM).toBe(V.bloom.map((v) => v.toFixed(3)).join(', '));
      expect(own.NL_SPECKLE).toBe(L.speckle[0].toFixed(3));
    }
    expect(real).toBeGreaterThan(0);
    expect(cards).toBeGreaterThan(0);
  });

  it('every name the shader reads under the word is given, and it reads them only under the word', () => {
    setLook('needle', true);
    setLook('gleam', true);
    const one = drawn().find((m) => m.defines.NEEDLE_LIGHT !== undefined)!;
    const read = new Set(one.fragment.match(/\bNL_[A-Z_]+\b/g));
    expect([...read].sort()).toEqual(lightNames(one.defines).filter((k) => k !== 'NEEDLE_LIGHT').sort());
    // Outside the word's own blocks the program names none of them.
    const outside = one.fragment.replace(/#ifdef NEEDLE_LIGHT[\s\S]*?#endif/g, '');
    expect(outside).not.toMatch(/\bNL_[A-Z_]+\b/);
    expect(one.vertex).not.toMatch(/NEEDLE_LIGHT|\bNL_/);
  });

  it('three variants stand, and the one named is one of them; the round comes in by the width of a needle in the picture', () => {
    expect(L.variants.length).toBe(3);
    expect([1, 2, 3]).toContain(L.variant);
    // Closed at three (decision (134)): variant 2, the deep needle with its line, is the one kept behind the word.
    expect(L.variant).toBe(2);
    expect(L.fromPx[0]).toBeLessThan(L.fromPx[1]);
    for (const v of L.variants) {
      expect(v.wrap).toBeGreaterThanOrEqual(0);
      expect(v.wrap).toBeLessThanOrEqual(0.25);
      // No needle is drawn black or with its tone turned over.
      expect(1 - v.tone * v.dark).toBeGreaterThan(0.15);
    }
  });
});
