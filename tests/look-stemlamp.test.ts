// The clothed stem under a lamp (decision (1563), point 4 (b); lookSettings.ts, fraser.nearClothe.lamp). Where the
// word nearclothe clothes a stem (Medium alone), the stem takes that share of a lamp's own near light: its needles
// stand between it and the lamp. Drawn Dec 18 in a phone's window at Medium: with the whole of that light three
// stems by the lamps stood lit olive and bare. Held here: the setting, the mark, and the share by the level.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFraserTwigs } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const LOW = config.levels.low.maxTriangles / config.levels.high.maxTriangles;
const MEDIUM = config.levels.medium.maxTriangles / config.levels.high.maxTriangles;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_TRIALS, ...LOOK_KEPT] as const) setLook(word, false);
});

/** The fir's materials as a renderer that draws nothing is handed them, at a level's ask. */
const materialsAt = (detail: number, clothe: boolean): THREE.ShaderMaterial[] => {
  setLook('fraser', true);
  setLook('nearclothe', clothe);
  const built = buildFraserTwigs(growTree('fraser', 7.5, config.seed), F.modelSeed);
  built.setDetail(detail);
  built.mesh.updateMatrixWorld(true);
  const found = new Set<THREE.ShaderMaterial>();
  const renderer = {
    info: { autoReset: true },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(1920, 1080),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, _g: unknown, material: THREE.ShaderMaterial) => {
      found.add(material);
    },
  } as unknown as THREE.WebGLRenderer;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  camera.position.set(0.4, 1.6, 1.1);
  camera.lookAt(0, 1.5, 0);
  camera.updateMatrixWorld(true);
  built.mesh.onBeforeRender(renderer, new THREE.Scene(), camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
  return [...found];
};

describe('the clothed stem under a lamp (decision (1563), point 4 (b))', () => {
  it('takes a share of a lamp\'s near light that is under the whole of it', () => {
    expect(F.nearClothe.lamp).toBeGreaterThanOrEqual(0);
    expect(F.nearClothe.lamp).toBeLessThan(1);
  });

  it('lays its line under a mark of its own, handed to every material of the fir with the word nearclothe and to none without it', () => {
    const withWord = materialsAt(MEDIUM, true);
    expect(withWord.length).toBeGreaterThan(0);
    for (const m of withWord) {
      expect(Object.keys(m.defines ?? {})).toContain('STEM_LAMP');
      expect(m.fragmentShader).toContain('#ifdef STEM_LAMP\n        // THE NEAR SHOOT CLOTHED');
      expect(m.fragmentShader).toContain('if (uStemLamp < 1.0 && vKind > 1.5 && vKind < 2.5) bulbLight[i] *= uStemLamp;');
    }
    const without = materialsAt(MEDIUM, false);
    expect(without.length).toBeGreaterThan(0);
    for (const m of without) expect(Object.keys(m.defines ?? {})).not.toContain('STEM_LAMP');
  });

  it('is the setting\'s share at Medium, where a stem is clothed, and the whole light at High, at Low and without the word', () => {
    for (const m of materialsAt(MEDIUM, true)) expect(m.uniforms.uStemLamp!.value).toBe(F.nearClothe.lamp);
    for (const m of materialsAt(1, true)) expect(m.uniforms.uStemLamp!.value).toBe(1);
    for (const m of materialsAt(LOW, true)) expect(m.uniforms.uStemLamp!.value).toBe(1);
    for (const m of materialsAt(MEDIUM, false)) expect(m.uniforms.uStemLamp!.value).toBe(1);
  });
});
