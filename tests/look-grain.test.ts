// The look word `grain` (decision (361), point 3, the second thing; decision (373), point 3): light and dark
// inside the far shoot, the twig's wood greened, and the black hollows lifted. Read before it at the first view,
// beads off, at pixel ratio 2 beside the approved picture at its own pixels, with the lamp and the warm pool on:
// the stems the far shoots' pictures show stood as a net of tan lines through the fir, twice as light as the
// needles; light and dark in the shoot read 0.361 against the approved's 0.383, the plain green share 45 and 49
// in 100 against 32, and black 10.4 in 100 of the fir at 600 bulbs against 4.2.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook, setTwigTint } from '../src/core/lookSettings';
import { buildFirShoots, buildFraserTwigs, type FraserTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

const SEED = config.seed;
const F = lookSettings.fraser;
const G = F.grainTrial;

const off = (): void => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
};

afterEach(off);

const luma = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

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

describe('the inside of the shoot stands behind the word grain', () => {
  it('is a trial that the word all switches on, off as the page opens', () => {
    expect(LOOK_TRIALS).toContain('grain');
    expect(LOOK_KEPT).not.toContain('grain');
    expect(LOOK_WITH_ALL).toContain('grain');
    expect(lookOn('grain')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('grain')).toBe(true);
    off();
    lookFromAddress('?look=all,-grain');
    expect(lookOn('grain')).toBe(false);
    expect(lookOn('warm')).toBe(true);
    expect(lookOn('lamp')).toBe(true);
  });

  it('holds the numbers of its second drawing', () => {
    expect(G.deep).toBe(1.9);
    expect(G.mid).toBe(0.8);
    expect(G.stem).toEqual([0.029, 0.04, 0.018]);
    expect(G.near).toBe(0.5);
    expect(G.lift).toBe(3);
    expect(G.dim).toBe(0.003);
    // The tone is deepened, not flattened, about a middle inside the picture's range (0.41 to 1.25).
    expect(G.deep).toBeGreaterThan(1);
    expect(G.mid).toBeGreaterThan(0.41);
    expect(G.mid).toBeLessThan(1.25);
    // The stem is a green (its green the largest), darker than the tan it replaces and than the twig's own brown.
    expect(G.stem[1]).toBeGreaterThan(G.stem[0]);
    expect(G.stem[0]).toBeGreaterThan(G.stem[2]);
    expect(luma(G.stem)).toBeLessThan(luma(F.limbForks.stem) / 2);
    expect(luma(G.stem)).toBeLessThan(luma(F.colour.stemDark));
    expect(G.near).toBeGreaterThan(0);
    expect(G.near).toBeLessThanOrEqual(1);
  });

  it('the lifted light never falls as the light rises, and far from the dark it is the light that stood', () => {
    const lifted = (t: number): number => t * (1 + G.lift * Math.exp(-t / G.dim));
    let last = 0;
    for (let i = 1; i <= 400; i += 1) {
      const now = lifted((i / 400) * G.dim * 10);
      expect(now).toBeGreaterThan(last);
      last = now;
    }
    expect(lifted(G.dim / 100) / (G.dim / 100)).toBeGreaterThan(1 + G.lift * 0.99);
    expect(lifted(G.dim * 10) / (G.dim * 10)).toBeLessThan(1.001);
  });

  it('with the word off the fir\'s materials are told nothing of it, and the stems keep their colours', () => {
    const firs = drawn();
    expect(firs.length).toBeGreaterThan(1);
    for (const m of firs) {
      for (const mark of ['GRAIN', 'GRAIN_MID', 'GRAIN_LIFT', 'GRAIN_DIM']) expect(m.defines[mark]).toBeUndefined();
      expect(m.colours.uStem).toEqual([...F.colour.stem]);
      expect(m.colours.uStemDark).toEqual([...F.colour.stemDark]);
    }
    lookFromAddress('?look=all,-grain');
    for (const m of drawn()) {
      expect(m.defines.GRAIN).toBeUndefined();
      expect(m.colours.uCardStem).toEqual([...F.limbForks.stem]);
      // Under the word all the stem is in the twig's brown (decision (831), point 4): its own colour times the
      // tint of the word twigbrown. The old pin was the stem's own colour, [0.115, 0.088, 0.066]; the new one is
      // that colour times the tint, [1.29, 0.87, 0.78] since decision (844).
      expect(m.colours.uStem).toEqual(F.colour.stem.map((c, k) => c * F.twigBrown.tint[k]!));
    }
    lookFromAddress('?look=all,-grain,-twigbrown');
    for (const m of drawn()) expect(m.colours.uStem).toEqual([...F.colour.stem]);
    // A tint asked by the address (twigbrown:R:G:B, decision (844), point 4) is the one the stem is drawn with.
    off();
    lookFromAddress('?look=all,-grain,twigbrown:1.2:0.9:0.7');
    for (const m of drawn()) expect(m.colours.uStem).toEqual(F.colour.stem.map((c, k) => c * [1.2, 0.9, 0.7][k]!));
    setTwigTint(null);
  });

  it('with the word every material of the fir takes four marks and the green stems, and nothing else differs: no uniform is added', () => {
    lookFromAddress('?look=all,-grain');
    const before = drawn();
    off();
    lookFromAddress('?look=all');
    const after = drawn();
    expect(after.length).toBe(before.length);
    let cards = 0;
    for (const [i, m] of after.entries()) {
      expect(m.fragment).toBe(before[i]!.fragment);
      expect(m.vertex).toBe(before[i]!.vertex);
      expect(m.triangles).toBe(before[i]!.triangles);
      expect(m.names).toEqual(before[i]!.names);
      const { GRAIN: deep, GRAIN_MID: mid, GRAIN_LIFT: lift, GRAIN_DIM: dim, ...rest } = m.defines;
      expect(deep).toBe('1.900');
      expect(mid).toBe('0.800');
      expect(lift).toBe('3.000');
      expect(dim).toBe('0.00300');
      expect(rest).toEqual(before[i]!.defines);
      expect(m.colours.uCardStem).toEqual([...G.stem]);
      for (const [name, was] of [['uStem', F.colour.stem], ['uStemDark', F.colour.stemDark]] as const) {
        const now = m.colours[name]!;
        // Under the word all the twig's brown tints the stem after the grain has moved it (decision (831), point 4):
        // the old pin was the moved colour alone, the new one is that colour times the tint of the word twigbrown.
        for (let k = 0; k < 3; k += 1) expect(now[k]).toBeCloseTo((was[k]! + (G.stem[k]! - was[k]!) * G.near) * F.twigBrown.tint[k]!, 12);
      }
      // The needles' own greens are not moved.
      expect(m.colours.uTop).toEqual(before[i]!.colours.uTop);
      expect(m.colours.uUnder).toEqual(before[i]!.colours.uUnder);
      if (m.defines.CARD !== undefined) cards += 1;
    }
    expect(cards).toBeGreaterThan(0);
    expect(cards).toBeLessThan(after.length);
  });

  it('the program reads the word in three places: the far shoot\'s tone, the light kept before the wide light, the lift after it', () => {
    const one = drawn()[0]!;
    expect(one.vertex).not.toContain('GRAIN');
    expect(one.fragment.match(/#ifdef GRAIN\n/g)!.length).toBe(3);
    expect(one.fragment).toContain('cardTone = float(GRAIN_MID) * pow(cardTone / float(GRAIN_MID), float(GRAIN));');
    expect(one.fragment).toContain('#ifdef GRAIN\n    vec3 poolNear = pool;\n#endif');
    expect(one.fragment).toContain('vec3 wide = pool - poolNear;\n    pool = poolNear + wide * (1.0 + float(GRAIN_LIFT) * exp(-dot(wide, vec3(0.2126, 0.7152, 0.0722)) / float(GRAIN_DIM)));\n#endif');
    // The wide light's own lines stand as they stood (the words poolgreen and warm pin them).
    const far = 'pool += bulbFarAt(inTree) * ((green.x < 0.0 ? albedo : green) * uPoolNeedle.z + uThrough * (through * uPoolNeedle.w))';
    expect(one.fragment.split(far).length).toBe(3);
  });

  it("a room's greens are not told the word: it was drawn and judged for the fir (as the word comb, decision (293))", () => {
    lookFromAddress('?look=all,-grain');
    const before = greens();
    off();
    lookFromAddress('?look=all');
    const after = greens();
    expect(after.length).toBeGreaterThan(0);
    expect(after.length).toBe(before.length);
    for (const [i, m] of after.entries()) {
      expect(m.defines).toEqual(before[i]!.defines);
      expect(m.defines.GRAIN).toBeUndefined();
      expect(m.colours).toEqual(before[i]!.colours);
      expect(m.fragment).toBe(before[i]!.fragment);
    }
  });
});
