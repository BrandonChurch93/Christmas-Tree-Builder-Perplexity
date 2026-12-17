// The look word `bandpaint` (decision (236), point 7, the band's paint): the green of the needle's under side
// beside and between its two silver bands is deeper, so the pale lines stand over it as far as they do on M1.
// A trial, off and not in the word all. Read before it at three needles of the page's nearest view, with all:
// the pale line stood 3.17 to 3.31 times over the green between, where M1's stands 5.72 to 6.72; by the lead's
// eye the green between was the paler side of the gap, so the green is the paint that moves.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFraserTwigs } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';

const F = lookSettings.fraser;

afterEach(() => {
  for (const word of ['fraser', 'bandpaint'] as const) setLook(word, false);
});

/** What a fir is drawn with: a renderer that draws nothing writes down the materials the fir asks it to draw with. */
const drawn = (): { defines: Record<string, unknown>; fragment: string; vertex: string; triangles: number }[] => {
  setLook('fraser', true);
  const built = buildFraserTwigs(growTree('fraser', 6, config.seed), F.modelSeed);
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

const light = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

/** The text without the lines of the word nearblade: what stands from #ifdef NEAR_BLADE to its own #endif. */
const withoutTheBlade = (text: string): string => {
  const out: string[] = [];
  let deep = 0;
  for (const line of text.split('\n')) {
    const word = line.trim();
    if (deep === 0 && word === '#ifdef NEAR_BLADE') deep = 1;
    else if (deep > 0 && /^#if/.test(word)) deep += 1;
    else if (deep > 0 && word === '#endif') deep -= 1;
    else if (deep === 0) out.push(line);
  }
  return out.join('\n');
};

describe("the green beside the needle's silver bands stands behind the word bandpaint", () => {
  it('is a trial of the kept list (decision (261)): off as the page opens, on by the word all or its own name, off again by a minus', () => {
    expect(LOOK_TRIALS).toContain('bandpaint');
    expect(LOOK_KEPT).not.toContain('bandpaint');
    expect(LOOK_WITH_ALL).toContain('bandpaint');
    expect(lookOn('bandpaint')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('bandpaint')).toBe(true);
    for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
    lookFromAddress('?look=all,-bandpaint');
    expect(lookOn('bandpaint')).toBe(false);
    for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
    lookFromAddress('?look=fraser,bandpaint');
    expect(lookOn('bandpaint')).toBe(true);
    for (const word of ['fraser', 'room', 'lights', 'bandpaint', ...LOOK_WITH_ALL] as const) setLook(word, false);
    expect(lookOn('bandpaint')).toBe(false);
  });

  it('with the word off no material of the fir is told of it', () => {
    const off = drawn();
    expect(off.length).toBeGreaterThan(1);
    for (const m of off) expect(m.defines.BAND_BETWEEN).toBeUndefined();
    for (const m of off) expect(m.defines.FAR_BAND_BETWEEN).toBeUndefined();
  });

  it('with the word every material of real needles is told of it, every far card of its mean, and nothing else differs', () => {
    const off = drawn();
    setLook('bandpaint', true);
    const on = drawn();
    expect(on.length).toBe(off.length);
    let cards = 0;
    for (const [i, m] of on.entries()) {
      expect(m.fragment).toBe(off[i]!.fragment);
      expect(m.vertex).toBe(off[i]!.vertex);
      expect(m.triangles).toBe(off[i]!.triangles);
      const { BAND_BETWEEN: mark, FAR_BAND_BETWEEN: far, FAR_BAND_KEPT: bands, ...rest } = m.defines;
      expect(rest).toEqual(off[i]!.defines);
      // A far card carries the mean of the paint (step B), under its own name; a real needle the paint itself.
      if (m.defines.CARD !== undefined) {
        cards += 1;
        expect(mark).toBeUndefined();
        expect(far).toBe(F.bandPaint.between.toFixed(3));
        // The bands keep their whole share: only the word blade takes from it.
        expect(bands).toBe('1.0000');
      } else {
        expect(mark).toBe(F.bandPaint.between.toFixed(3));
        expect(far).toBeUndefined();
        expect(bands).toBeUndefined();
      }
    }
    expect(cards).toBeGreaterThan(0);
    expect(cards).toBeLessThan(on.length);
  });

  it('the program reads the word in one place: the under side\'s colour, the green deeper under the word and as it was without it', () => {
    const one = drawn()[0]!;
    expect(one.vertex).not.toContain('BAND_BETWEEN');
    // The word nearblade (decision (849), point 3) reads the word once more, within its own lines, for the under
    // face of a near needle: the pins were 1 and 1 on the whole text, and are 1 and 1 without those lines, 2 and 2 with.
    const plain = withoutTheBlade(one.fragment);
    expect(plain.match(/#ifdef BAND_BETWEEN/g)!.length).toBe(1);
    expect(plain.match(/float\(BAND_BETWEEN\)/g)!.length).toBe(1);
    expect(one.fragment.match(/#ifdef BAND_BETWEEN/g)!.length).toBe(2);
    expect(one.fragment.match(/float\(BAND_BETWEEN\)/g)!.length).toBe(2);
    const block = /#ifdef BAND_BETWEEN\n([\s\S]*?)#else\n([\s\S]*?)#endif\n/.exec(plain)!;
    const code = (text: string): string[] => text.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('//'));
    expect(code(block[1]!)).toEqual(['vec3 under = mix(uUnder * float(BAND_BETWEEN), uBand, bands * 0.9);']);
    expect(code(block[2]!).length).toBe(1);
    expect(code(block[2]!)[0]).toMatch(/^vec3 under = mix\(uUnder, uBand, card \? [0-9.]+ : bands \* 0\.9\);$/);
    // The needle's own green with no band in it is not the word's: the light of all the bulbs together takes it as before.
    expect(one.fragment).toContain('green = mix(uUnder, top, isTop);');
    // A far card's mean of the paint stands in two lines of its own: its under side, and the silver it shows from low.
    expect(one.fragment.match(/float\(FAR_BAND_BETWEEN\)/g)!.length).toBe(2);
    expect(one.fragment).toMatch(/if \(card\) under = mix\(uUnder \* float\(FAR_BAND_BETWEEN\), uBand, [0-9.]+ \* float\(FAR_BAND_KEPT\)\);/);
  });

  it('by hand: in the paint the pale line stands further over the green between than before, and the band itself hardly moves', () => {
    const C = F.colour;
    const keep = F.bandPaint.between;
    expect(keep).toBeGreaterThan(0);
    expect(keep).toBeLessThan(1);
    const banded = (green: readonly number[]): number[] => green.map((v, k) => v + (C.band[k]! - v) * 0.9);
    const deep = C.under.map((v) => v * keep);
    const before = light(banded(C.under)) / light(C.under);
    const after = light(banded(deep)) / light(deep);
    // As it stood: about five and a half times. Under the word: that over the share kept, less a little.
    expect(before).toBeGreaterThan(5);
    expect(before).toBeLessThan(6);
    expect(after).toBeGreaterThan(before / keep - 1);
    expect(after).toBeLessThan(before / keep);
    // The band keeps a tenth of the green under it, so it darkens by less than one part in a hundred.
    expect(light(banded(deep)) / light(banded(C.under))).toBeGreaterThan(0.99);
    expect(light(banded(deep)) / light(banded(C.under))).toBeLessThan(1);
    // The green keeps its hue: every channel by the same share.
    for (const k of [0, 1, 2]) expect(deep[k]! / C.under[k]!).toBeCloseTo(keep, 12);
  });
});
