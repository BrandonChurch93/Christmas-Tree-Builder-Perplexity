// The clothed stem no pen line (decision (1782); lookSettings.ts, the trial word nearstem and fraser.nearStem;
// src/world/tree/fraser.ts, nearStemPaint). Drawn Dec 19 on a tablet at Medium, nearest view: the stems that the
// word nearclothe paints stand as near-black ticked lines among lamp-lit needles. With the word the clothed stem
// takes its shade and its share of a lamp's near light from fraser.nearStem. Held here: the word off and outside
// all; without it the stem's numbers and the fir's uniforms are nearclothe's own; with it only the clothed stem at
// Medium changes, never High, never Low; and the lamp's share stays well under the whole (decision (1563), 3).
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookOn, lookSettings, setLook, type LookPart } from '../src/core/lookSettings';
import { buildFraserTwigs, nearStemPaint } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const LOW = config.levels.low.maxTriangles / config.levels.high.maxTriangles;
const MEDIUM = config.levels.medium.maxTriangles / config.levels.high.maxTriangles;
const STOOD = { ...F.nearStem };
/** The trial's numbers as a test may set them (the settings are read-only to the page's code). */
const N = F.nearStem as { shade: number; lamp: number };

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_TRIALS, ...LOOK_KEPT] as const) setLook(word, false);
  Object.assign(F.nearStem, STOOD);
});

/** The fir's stem as a renderer that draws nothing is handed it, at a level's ask: the lamp's share and the wood. */
const stemAt = (detail: number, words: readonly LookPart[]): { lamp: number; wood: string } => {
  setLook('fraser', true);
  for (const w of words) setLook(w, true);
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
  const all = [...found];
  expect(all.length).toBeGreaterThan(0);
  const first = all[0]!;
  for (const m of all) expect(m.uniforms.uStemLamp!.value).toBe(first.uniforms.uStemLamp!.value);
  const wood = [first.uniforms.uStem!.value, first.uniforms.uStemDark!.value, first.uniforms.uYoungWood!.value] as THREE.Vector3[];
  const out = { lamp: first.uniforms.uStemLamp!.value as number, wood: wood.map((c) => c.toArray().map((n) => n.toFixed(6)).join(',')).join(' ') };
  built.dispose();
  for (const w of words) setLook(w, false);
  return out;
};

describe('the clothed stem no pen line stands behind the word nearstem (decision (1782))', () => {
  it('is a trial word, off, not kept and not under all', () => {
    expect(LOOK_TRIALS).toContain('nearstem');
    expect(LOOK_KEPT as readonly string[]).not.toContain('nearstem');
    expect(LOOK_WITH_ALL).not.toContain('nearstem');
    expect(lookOn('nearstem')).toBe(false);
  });

  it('without the word gives the clothed stem nearclothe\'s own numbers, the very ones', () => {
    expect(nearStemPaint()).toBe(F.nearClothe);
    expect(F.nearClothe.paint).toBe(1);
    expect(F.nearClothe.shade).toBe(0.5);
    expect(F.nearClothe.lamp).toBe(0);
  });

  it('with the word keeps nearclothe\'s paint and takes the shade and the lamp\'s share of its own', () => {
    setLook('nearstem', true);
    expect(nearStemPaint()).toEqual({ paint: F.nearClothe.paint, shade: F.nearStem.shade, lamp: F.nearStem.lamp });
    N.shade = 0.7;
    N.lamp = 0.2;
    expect(nearStemPaint()).toEqual({ paint: 1, shade: 0.7, lamp: 0.2 });
  });

  it('holds its numbers: no stem lighter than its needles, and a lamp\'s share over none and well under the whole', () => {
    expect(F.nearStem.shade).toBeGreaterThanOrEqual(F.nearClothe.shade);
    expect(F.nearStem.shade).toBeLessThan(1);
    expect(F.nearStem.lamp).toBeGreaterThan(0);
    expect(F.nearStem.lamp).toBeLessThan(0.5);
  });

  it('on the fir at Medium: without the word the stem is nearclothe\'s; with it the lamp\'s share is nearStem\'s', () => {
    const today = stemAt(MEDIUM, ['nearclothe']);
    expect(today.lamp).toBe(F.nearClothe.lamp);
    const tried = stemAt(MEDIUM, ['nearclothe', 'nearstem']);
    expect(tried.lamp).toBe(F.nearStem.lamp);
    // The shade stands at nearclothe's by default, so the wood is the same; a shade of its own moves the wood.
    expect(tried.wood).toBe(today.wood);
    N.shade = 0.7;
    expect(stemAt(MEDIUM, ['nearclothe', 'nearstem']).wood).not.toBe(today.wood);
  });

  it('does nothing without nearclothe, and nothing at High or at Low', () => {
    N.shade = 0.7;
    for (const detail of [MEDIUM, 1, LOW]) {
      const bare = stemAt(detail, []);
      expect(stemAt(detail, ['nearstem'])).toEqual(bare);
    }
    for (const detail of [1, LOW]) {
      const clothed = stemAt(detail, ['nearclothe']);
      expect(stemAt(detail, ['nearclothe', 'nearstem'])).toEqual(clothed);
    }
  });
});
