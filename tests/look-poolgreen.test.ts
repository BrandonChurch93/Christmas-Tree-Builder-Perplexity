// The look word `poolgreen` (decision (209), point 4, the hue's first drawing): a bulb near a needle lights the
// needle's own green, the silver band of its under side left out of that light, as the light of all the bulbs
// together already leaves it out. Kept (decision (230), point 2: in the kept list, off as the page opens, on by its
// own name or by the word all). Read before it: in the page's nearest view the bright greens under
// the bulbs were the banded under sides, and their hue fell from 78.2 in the dim band to 70.1 in the bright one.
// The second drawing (decision (221), point 3): the band keeps a share of its lightness in that light, in the
// needle's own green, so the under side's pale lines still show near a bulb and do not stand yellow.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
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
  it('is a kept trial: off as the page opens, and switched on by its own name and by the word all', () => {
    expect(LOOK_TRIALS).toContain('poolgreen');
    expect(LOOK_KEPT).not.toContain('poolgreen');
    expect(LOOK_WITH_ALL).toContain('poolgreen');
    expect(lookOn('poolgreen')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('poolgreen')).toBe(true);
    for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
    expect(lookOn('poolgreen')).toBe(false);
    lookFromAddress('?look=all,-poolgreen');
    expect(lookOn('poolgreen')).toBe(false);
    for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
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
      expect(mark).toBe(lookSettings.lights.pool.needle.band.toFixed(3));
      expect(rest).toEqual(off[i]!.defines);
      if (m.defines.CARD !== undefined) cards += 1;
    }
    expect(cards).toBeGreaterThan(0);
    expect(cards).toBeLessThan(on.length);
  });

  it('the program reads the word in one place: the near bulbs\' light, by the green under the word and by the face\'s own colour without it', () => {
    const one = drawn()[0]!;
    expect(one.vertex).not.toContain('POOL_GREEN');
    expect(one.fragment.match(/#ifdef POOL_GREEN/g)!.length).toBe(1);
    expect(one.fragment.match(/float\(POOL_GREEN\)/g)!.length).toBe(1);
    const block = /#ifdef POOL_GREEN\n([\s\S]*?)#else\n([\s\S]*?)#endif\n/.exec(one.fragment)!;
    const code = (text: string): string[] => text.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('//'));
    const facing = '(uPoolNeedle.x + (1.0 - uPoolNeedle.x) * max(facing, 0.0)) + uThrough * (through * uPoolNeedle.y * max(-facing, 0.0)));';
    expect(code(block[1]!)).toEqual([`pool += bulbLight[i] * ((green.x < 0.0 ? albedo : green * (1.0 + float(POOL_GREEN) * (bandPale - 1.0))) * ${facing}`]);
    expect(code(block[2]!)).toEqual([`pool += bulbLight[i] * (albedo * ${facing}`]);
    // The light of all the bulbs together takes the green with or without the word, as before.
    expect(one.fragment).toContain('pool += bulbFarAt(inTree) * ((green.x < 0.0 ? albedo : green) * uPoolNeedle.z + uThrough * (through * uPoolNeedle.w));');
    // The green is the face's colour with no band in it; wood and buds have none and keep their own colour.
    expect(one.fragment).toContain('vec3 green = vec3(-1.0);');
    expect(one.fragment).toContain('green = mix(uUnder, top, isTop);');
    // How pale the band stands over the green is taken where both are set, before any other tone, and read nowhere else.
    expect(one.fragment).toContain('float bandPale = 1.0;');
    expect(one.fragment).toContain('green = mix(uUnder, top, isTop);\n    bandPale = dot(albedo, vec3(0.2126, 0.7152, 0.0722)) / max(dot(green, vec3(0.2126, 0.7152, 0.0722)), 0.0001);');
    expect(one.fragment.match(/bandPale/g)!.length).toBe(3);
  });

  it('by hand: the band keeps a share of its lightness in the green: a line 3 to 8 times the green between, of the green\'s own hue', () => {
    const C = F.colour;
    const share = lookSettings.lights.pool.needle.band;
    expect(share).toBeGreaterThan(0);
    expect(share).toBeLessThanOrEqual(1);
    const light = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    const banded = C.under.map((v, k) => v + (C.band[k]! - v) * 0.9);
    // As pale as the band is: about five and a half times the under side's green.
    const pale = light(banded) / light(C.under);
    expect(pale).toBeGreaterThan(5);
    expect(pale).toBeLessThan(6);
    // What the near bulb's light takes on the band under the word: the green, lighter by the share.
    const times = 1 + share * (pale - 1);
    const line = C.under.map((v) => v * times);
    expect(times).toBeGreaterThanOrEqual(3);
    expect(times).toBeLessThanOrEqual(8);
    const warm = [1, 0.78, 0.5];
    const lit = (c: readonly number[]): number[] => c.map((v, k) => v * warm[k]!);
    // The line is of the green's own hue under the bulb, where the band's own colour stood far to the yellow.
    expect(hue(lit(line))).toBeCloseTo(hue(lit(C.under)), 6);
    expect(hue(lit(line))).toBeGreaterThan(hue(lit(banded)) + 20);
    // At a share of 0 no line stands: the first drawing.
    expect(1 + 0 * (pale - 1)).toBe(1);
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
