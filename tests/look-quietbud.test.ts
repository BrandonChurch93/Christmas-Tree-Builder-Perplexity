// The quiet bud (the look word `quietbud`: decision (824), point 4). Kept under the word all (decision (831), point 4). With it
// a bud is a darker, greyer brown, matt, and smaller by a third; no triangle more or less, and nothing but the bud moves.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFraserTwigs } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';
import { KIND_BUD, makeTwig, type TwigModel } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const Q = F.quietBud;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_TRIALS, ...LOOK_KEPT] as const) setLook(word, false);
});

/** What the fir's materials are told: a renderer that draws nothing writes down the marks of each material the fir asks for. */
const marks = (): Record<string, unknown>[] => {
  setLook('fraser', true);
  const built = buildFraserTwigs(growTree('fraser', 6, config.seed), F.modelSeed);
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
  return [...found].map((m) => ({ ...m.defines }));
};

/** The corners of a twig's buds, and how far the buds at its farthest tip reach along the twig. */
const buds = (t: TwigModel): { corners: number; span: number } => {
  let corners = 0;
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < t.kind.length; i += 1) {
    if (t.kind[i] !== KIND_BUD) continue;
    corners += 1;
    high = Math.max(high, t.position[i * 3 + 1]!);
  }
  for (let i = 0; i < t.kind.length; i += 1) {
    if (t.kind[i] !== KIND_BUD) continue;
    const y = t.position[i * 3 + 1]!;
    if (high - y < F.budRadius * 6) low = Math.min(low, y);
  }
  return { corners, span: high - low };
};

describe('the quiet bud stands behind the word quietbud', () => {
  it('is a trial that the word all switches on (decision (831), point 4), off as the page opens', () => {
    expect(LOOK_TRIALS).toContain('quietbud');
    expect(LOOK_KEPT).not.toContain('quietbud');
    expect(LOOK_WITH_ALL).toContain('quietbud');
    expect(lookOn('quietbud')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('quietbud')).toBe(true);
    for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
    lookFromAddress('?look=all,-quietbud');
    expect(lookOn('quietbud')).toBe(false);
    expect(lookOn('microglass')).toBe(true);
    for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
    lookFromAddress('?look=all,nearneedle,quietbud');
    expect(lookOn('quietbud')).toBe(true);
  });

  it('holds its numbers: darker and greyer than the bud of the word needle, matt, a third smaller', () => {
    expect(Q).toEqual({ colour: [0.07, 0.06, 0.052], size: 0.67, shine: 0, edge: 0.12 });
    const was = F.needleMake.bud.colour;
    const light = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    expect(light(Q.colour)).toBeLessThan(light(was) * 0.65);
    // Greyer: its red stands less far over its blue, so a warm lamp does not turn it orange.
    expect(Q.colour[0] / Q.colour[2]).toBeLessThan(1.4);
    expect(was[0] / was[2]).toBeGreaterThan(2.2);
    expect(Q.colour[0]).toBeGreaterThan(Q.colour[1]);
    expect(Q.colour[1]).toBeGreaterThan(Q.colour[2]);
  });

  it('makes every bud smaller by its share at the full and the lighter level, and moves nothing else', () => {
    for (const level of [0, 1] as const) {
      const off = makeTwig(level, F.variants, F.modelSeed);
      setLook('quietbud', true);
      const on = makeTwig(level, F.variants, F.modelSeed);
      setLook('quietbud', false);
      expect(on.triangles).toBe(off.triangles);
      expect(buds(on).corners).toBe(buds(off).corners);
      expect(buds(on).span / buds(off).span).toBeGreaterThan(Q.size * 0.93);
      expect(buds(on).span / buds(off).span).toBeLessThan(Q.size * 1.07);
      let moved = 0;
      for (let i = 0; i < off.kind.length; i += 1) {
        if (off.kind[i] === KIND_BUD) continue;
        for (let k = 0; k < 3; k += 1) if (on.position[i * 3 + k] !== off.position[i * 3 + k]) moved += 1;
      }
      expect(moved).toBe(0);
    }
  });
  it('is matt without the word needle too: under the word all every material of the fir is told the shine of 0, so no bud shows a pin of light (decision (831), point 2)', () => {
    // The fault this pins: the bud's shine was told with the word needle alone, which the word all does not
    // switch on, so a quiet bud kept the first make's gloss and showed a white pin on its round.
    lookFromAddress('?look=all');
    expect(lookOn('needle')).toBe(false);
    const withIt = marks();
    expect(withIt.length).toBeGreaterThan(0);
    for (const d of withIt) expect(d.BUD_SHINE).toBe('0.000');
    for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
    lookFromAddress('?look=all,-quietbud');
    const without = marks();
    expect(without.length).toBe(withIt.length);
    for (const d of without) expect(d.BUD_SHINE).toBeUndefined();
    for (const word of [...LOOK_TRIALS, ...LOOK_KEPT]) setLook(word, false);
    lookFromAddress('?look=all,needle');
    for (const d of marks()) expect(d.BUD_SHINE).toBe('0.000');
  });
});
