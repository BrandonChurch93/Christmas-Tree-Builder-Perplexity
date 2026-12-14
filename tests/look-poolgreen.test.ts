// The look word `poolgreen` (decision (209), point 4, the hue's first drawing): a bulb near a needle lights the
// needle's own green, the silver band of its under side left out of that light, as the light of all the bulbs
// together already leaves it out. A trial, off. Read before it: in the page's nearest view the bright greens under
// the bulbs were the banded under sides, and their hue fell from 78.2 in the dim band to 70.1 in the bright one.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFraserTwigs } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';

const F = lookSettings.fraser;

afterEach(() => {
  for (const word of ['fraser', 'poolgreen'] as const) setLook(word, false);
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

/** The hue of a colour in degrees, as the read's tool takes it. */
const hue = ([r, g, b]: readonly number[]): number => {
  const most = Math.max(r!, g!, b!);
  const spread = most - Math.min(r!, g!, b!);
  const h = most === r ? ((g! - b!) / spread) % 6 : most === g ? (b! - r!) / spread + 2 : (r! - g!) / spread + 4;
  return ((h * 60) % 360 + 360) % 360;
};

describe("the near bulbs' light on the needle's green stands behind the word poolgreen", () => {
  it('is a trial word that is off, on by its own name alone', () => {
    expect(LOOK_TRIALS).toContain('poolgreen');
    expect(LOOK_KEPT).not.toContain('poolgreen');
    expect(LOOK_WITH_ALL).not.toContain('poolgreen');
    expect(lookOn('poolgreen')).toBe(false);
  });

  it('with the word off no material of the fir is told of it', () => {
    const off = drawn();
    expect(off.length).toBeGreaterThan(1);
    for (const m of off) expect(m.defines.POOL_GREEN).toBeUndefined();
  });

  it('with the word every material of the fir is told of it, real needles and far cards alike, and nothing else differs', () => {
    const off = drawn();
    setLook('poolgreen', true);
    const on = drawn();
    expect(on.length).toBe(off.length);
    let cards = 0;
    for (const [i, m] of on.entries()) {
      expect(m.fragment).toBe(off[i]!.fragment);
      expect(m.vertex).toBe(off[i]!.vertex);
      expect(m.triangles).toBe(off[i]!.triangles);
      const { POOL_GREEN: mark, ...rest } = m.defines;
      expect(mark).toBe('');
      expect(rest).toEqual(off[i]!.defines);
      if (m.defines.CARD !== undefined) cards += 1;
    }
    expect(cards).toBeGreaterThan(0);
    expect(cards).toBeLessThan(on.length);
  });

  it('the program reads the word in one place: the near bulbs\' light, by the green under the word and by the face\'s own colour without it', () => {
    const one = drawn()[0]!;
    expect(one.vertex).not.toContain('POOL_GREEN');
    expect(one.fragment.match(/POOL_GREEN/g)!.length).toBe(1);
    const block = /#ifdef POOL_GREEN\n([\s\S]*?)#else\n([\s\S]*?)#endif\n/.exec(one.fragment)!;
    const code = (text: string): string[] => text.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('//'));
    const facing = '(uPoolNeedle.x + (1.0 - uPoolNeedle.x) * max(facing, 0.0)) + uThrough * (through * uPoolNeedle.y * max(-facing, 0.0)));';
    expect(code(block[1]!)).toEqual([`pool += bulbLight[i] * ((green.x < 0.0 ? albedo : green) * ${facing}`]);
    expect(code(block[2]!)).toEqual([`pool += bulbLight[i] * (albedo * ${facing}`]);
    // The light of all the bulbs together takes the green with or without the word, as before.
    expect(one.fragment).toContain('pool += bulbFarAt(inTree) * ((green.x < 0.0 ? albedo : green) * uPoolNeedle.z + uThrough * (through * uPoolNeedle.w));');
    // The green is the face's colour with no band in it; wood and buds have none and keep their own colour.
    expect(one.fragment).toContain('vec3 green = vec3(-1.0);');
    expect(one.fragment).toContain('green = mix(uUnder, top, isTop);');
  });

  it('by hand: under a warm bulb the band stands yellow of the under side\'s green, and without the band the green keeps its hue', () => {
    const C = F.colour;
    const bands = 0.9; // the share of the band's colour in the middle of a band (the program's own number)
    const banded = C.under.map((v, k) => v + (C.band[k]! - v) * bands);
    // A warm white light: more red than green, more green than blue.
    const warm = [1, 0.78, 0.5];
    const lit = (c: readonly number[]): number[] => c.map((v, k) => v * warm[k]!);
    // The under side's green is a green of its own (hue well over 100 unlit); the band is nearly grey, so the
    // lamp's colour shows on it whole.
    expect(hue(C.under)).toBeGreaterThan(100);
    expect(hue(lit(banded))).toBeLessThan(60);
    expect(hue(lit(C.under))).toBeGreaterThan(hue(lit(banded)) + 20);
    // And the banded face is the brighter by far: it was these faces that filled the bright band of the read.
    expect(Math.max(...lit(banded))).toBeGreaterThan(Math.max(...lit(C.under)) * 4);
  });
});
