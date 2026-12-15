// The look word `apart` (decision (559), points 5 and 6): a far shoot's light among its neighbours. A trial, off by
// itself and under no list. The strand's bulbs light every far shoot near them alike; with the word a far shoot
// takes their light by its own number, a few bright among many a little darker, about the light they had together,
// so the green gains light and dark at the width of a shoot. No triangle, no draw call and no texture is added, and
// the shader reads its three lines only with the word.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { apartDefines, buildFraserTwigs } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';

const WORDS = ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const;

afterEach(() => {
  for (const word of [...WORDS, 'apart'] as const) setLook(word, false);
});

/** The materials the 7.5 ft fir of the release asks to be drawn with, with the word apart or without. */
const drawn = (apart: boolean): THREE.ShaderMaterial[] => {
  for (const word of WORDS) setLook(word, true);
  setLook('apart', apart);
  const built = buildFraserTwigs(growTree('fraser', 7.5, config.seed), config.seed);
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
  const list = [...found];
  built.dispose();
  return list;
};

/** The share of the bulbs' light a far shoot of the own number `z` takes, as the shader's line reckons it. */
const shareAt = (z: number): number => {
  const [dark, bright] = lookSettings.fraser.card.amongPool;
  return dark + (bright - dark) * z * z * Math.sqrt(z);
};

describe('the look word apart', () => {
  it('is a trial, off by itself, and no list holds it: the word all does not switch it on', () => {
    expect(LOOK_TRIALS).toContain('apart');
    expect(LOOK_WITH_ALL).not.toContain('apart');
    expect(LOOK_KEPT).not.toContain('apart');
    expect(lookOn('apart')).toBe(false);
    expect(lookAsked(['all'])).not.toContain('apart');
    expect(lookAsked(['all', 'apart'])).toContain('apart');
  });

  it('gives no material a word of it with the word off, and the far shoot\'s alone with it on', () => {
    const off = drawn(false);
    expect(off.length).toBeGreaterThan(0);
    for (const m of off) for (const key of Object.keys(m.defines ?? {})) expect(key.startsWith('APART')).toBe(false);
    // With no define of it the compiler drops the one block that names the word, and nothing names it outside that
    // block: so with the word off the compiled text is the text of before (decision (564), point 4).
    for (const m of off) {
      const text = m.fragmentShader;
      const from = text.indexOf('#ifdef APART');
      const to = text.indexOf('#endif', from);
      expect(from).toBeGreaterThan(0);
      expect(to).toBeGreaterThan(from);
      expect(text.slice(0, from) + text.slice(to)).not.toContain('APART');
      expect(m.vertexShader).not.toContain('APART');
    }
    const on = drawn(true);
    expect(on.length).toBe(off.length);
    const cards = on.filter((m) => m.defines?.CARD !== undefined);
    expect(cards.length).toBeGreaterThan(0);
    for (const m of on) {
      if (m.defines?.CARD !== undefined) expect(m.defines).toMatchObject(apartDefines());
      else expect(m.defines?.APART).toBeUndefined();
    }
    // Every other word of a material stands as it stood, and the text is the same text: the word adds no uniform.
    const strip = (m: THREE.ShaderMaterial): string => JSON.stringify(Object.entries(m.defines ?? {}).filter(([k]) => !k.startsWith('APART')).sort());
    expect(on.map(strip).sort()).toEqual(off.map(strip).sort());
    expect(new Set(on.map((m) => m.fragmentShader))).toEqual(new Set(off.map((m) => m.fragmentShader)));
    expect(Object.keys(on[0]!.uniforms).sort()).toEqual(Object.keys(off[0]!.uniforms).sort());
  });

  it('keeps the bulbs\' light on the far shoots together and spreads it from shoot to shoot', () => {
    let sum = 0;
    let squares = 0;
    const n = 20000;
    for (let i = 0; i < n; i += 1) {
      const v = shareAt((i + 0.5) / n);
      sum += v;
      squares += v * v;
    }
    const mean = sum / n;
    const spread = Math.sqrt(squares / n - mean * mean);
    expect(Math.abs(mean - 1)).toBeLessThan(0.02);
    expect(spread).toBeGreaterThan(0.1);
    expect(spread).toBeLessThan(0.25);
    // No shoot loses more than a quarter of the bulbs' light, and none takes more than one and a half times it.
    expect(shareAt(0)).toBeGreaterThanOrEqual(0.75);
    expect(shareAt(1)).toBeLessThanOrEqual(1.5);
  });

  it('is read by the shader only with the word, on the bulbs\' light of a far shoot, after every other word of it', () => {
    const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    const at = text.indexOf('#ifdef APART');
    expect(at).toBeGreaterThan(0);
    expect(text.indexOf('#ifdef APART', at + 1)).toBe(-1);
    const block = text.slice(at, text.indexOf('#endif', at));
    expect(block).toContain('if (card) pool *= mix(float(APART_DARK), float(APART_BRIGHT), vTwig.z * vTwig.z * sqrt(vTwig.z));');
    expect(text.indexOf('gl_FragColor = vec4((light * shade * uLevel + pool)', at)).toBeGreaterThan(at);
    expect(text.match(/lookOn\('apart'\)/g)).toHaveLength(1);
    expect(text).not.toMatch(/uApart/);
  });
});
