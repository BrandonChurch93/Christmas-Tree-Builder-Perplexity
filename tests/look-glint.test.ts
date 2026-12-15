// The look word `glint` (decision (397), point 4, the first cure of its ranking): the specks of a lamp's mirror
// on the needles beside it. Read before it at the first view, beads off, at pixel ratio 2 beside the approved
// picture at its own pixels: the fir stood in broad smooth fans with 215 lit points at 600 bulbs against the
// approved's 773, of which 171 are lamps and some 600 are specks on the needles round them.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFirShoots, buildFraserTwigs, type FraserTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

const SEED = config.seed;
const F = lookSettings.fraser;
const G = F.glintTrial;
const MARKS = ['GLINT', 'GLINT_POWER', 'GLINT_TURN', 'GLINT_CELLS', 'GLINT_ROUND', 'GLINT_PALE', 'GLINT_NEAR'] as const;

const off = (): void => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
};

afterEach(off);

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

describe('the specks of a lamp on the needles stand behind the word glint', () => {
  it('is a trial that the word all switches on, off as the page opens', () => {
    expect(LOOK_TRIALS).toContain('glint');
    expect(LOOK_KEPT).not.toContain('glint');
    expect(LOOK_WITH_ALL).toContain('glint');
    expect(lookOn('glint')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('glint')).toBe(true);
    off();
    lookFromAddress('?look=all,-glint');
    expect(lookOn('glint')).toBe(false);
    expect(lookOn('grain')).toBe(true);
    expect(lookOn('warm')).toBe(true);
  });

  it('holds the numbers of its third drawing, and of its fade the second drawing of the cure of decision (419), point 5', () => {
    expect(G.gain).toBe(2.2);
    expect(G.power).toBe(30);
    expect(G.turn).toBe(1.4);
    expect(G.cell).toBe(0.013);
    expect(G.round).toBe(0.1);
    expect(G.pale).toBe(0.5);
    expect(G.near).toEqual([0.0007, 0.0011]);
    // A place is wider than a needle (2 mm) and far narrower than a lamp's reach.
    expect(G.cell).toBeGreaterThan(0.002);
    expect(G.cell).toBeLessThan(lookSettings.lights.pool.reach / 4);
    // The round is whole inside the place and gone at half its width: no speck is cut by a place's wall.
    expect(G.round).toBeGreaterThanOrEqual(0);
    expect(G.round).toBeLessThan(0.5);
    expect(G.pale).toBeGreaterThanOrEqual(0);
    expect(G.pale).toBeLessThanOrEqual(1);
    // Whole at the first view: a fir of 7.5 ft over 1,060 px at pixel ratio 2 stands at 0.0022 m a pixel, over
    // 530 px at ratio 1 at 0.0043, and in a window of 3840 by 2160 at 0.0018.
    expect(G.near[0]).toBeLessThan(G.near[1]);
    expect(G.near[1]).toBeLessThan((7.5 * 0.3048) / 1272);
    // The fade stands nearer than it was drawn first (0.0009 to 0.0014: the specks died between 1.3 and 2 times
    // of that window with nothing in their place): whole to 1.6 times of it, half at 2 times, gone at 2.6, where
    // the needles stand apart with their own light. Not nearer: whole at 2 times a place is 14 px wide and the
    // widest specks read as discs (157 over 6 px wide for 7 at the first view).
    const window4k = (7.5 * 0.3048) / 1272;
    expect(window4k / 1.6).toBeGreaterThanOrEqual(G.near[1]);
    expect(window4k / 2).toBeGreaterThan(G.near[0]);
    expect(window4k / 2).toBeLessThan(G.near[1]);
    expect(window4k / 2.6).toBeLessThanOrEqual(G.near[0]);
    expect(G.cell / G.near[1]).toBeLessThan(12);
  });

  it('a mirror turned to the lamp shows it whole, and one turned 30 degrees off shows next to none', () => {
    const shown = (degrees: number): number => Math.exp(G.power * Math.log(Math.cos((degrees * Math.PI) / 180)));
    expect(shown(0)).toBe(1);
    expect(shown(10)).toBeGreaterThan(0.5);
    expect(shown(30)).toBeLessThan(0.02);
    let last = 1;
    for (let d = 1; d <= 89; d += 1) {
      expect(shown(d)).toBeLessThan(last);
      last = shown(d);
    }
  });

  it('a pixel is measured across the line of sight: the lesser stretch, whatever the slant of the face seen', () => {
    // A face at 2 mm a pixel, turned about the upright by `slant`: a pixel is 2 mm high on it and 2 / cos wide.
    const lesser = (dx: readonly number[], dy: readonly number[]): number => {
      const a = dx[0]! * dx[0]! + dx[1]! * dx[1]! + dx[2]! * dx[2]!;
      const c = dy[0]! * dy[0]! + dy[1]! * dy[1]! + dy[2]! * dy[2]!;
      const b = dx[0]! * dy[0]! + dx[1]! * dy[1]! + dx[2]! * dy[2]!;
      return Math.sqrt(Math.max(0.5 * (a + c) - Math.sqrt(0.25 * (a - c) * (a - c) + b * b), 0));
    };
    for (const slant of [0, 30, 60, 85]) {
      const t = (slant * Math.PI) / 180;
      const wide = 0.002 / Math.cos(t);
      expect(lesser([wide * Math.cos(t), 0, wide * Math.sin(t)], [0, 0.002, 0])).toBeCloseTo(0.002, 9);
      // And with the pixel's two sides turned 45 degrees on the screen it is the same.
      const dx = [wide * Math.cos(t), 0, wide * Math.sin(t)];
      const r = Math.SQRT1_2;
      expect(lesser([dx[0]! * r, 0.002 * r, dx[2]! * r], [-dx[0]! * r, 0.002 * r, -dx[2]! * r])).toBeCloseTo(0.002, 9);
    }
  });

  it("with the word off the fir's materials are told nothing of it", () => {
    for (const m of drawn()) for (const mark of MARKS) expect(m.defines[mark]).toBeUndefined();
    lookFromAddress('?look=all,-glint');
    const firs = drawn();
    expect(firs.length).toBeGreaterThan(1);
    for (const m of firs) for (const mark of MARKS) expect(m.defines[mark]).toBeUndefined();
  });

  it('with the word every material of the fir takes seven marks, and nothing else differs: no uniform is added', () => {
    lookFromAddress('?look=all,-glint');
    const before = drawn();
    off();
    lookFromAddress('?look=all');
    const after = drawn();
    expect(after.length).toBe(before.length);
    for (const [i, m] of after.entries()) {
      expect(m.fragment).toBe(before[i]!.fragment);
      expect(m.vertex).toBe(before[i]!.vertex);
      expect(m.triangles).toBe(before[i]!.triangles);
      expect(m.names).toEqual(before[i]!.names);
      expect(m.colours).toEqual(before[i]!.colours);
      const { GLINT: gain, GLINT_POWER: power, GLINT_TURN: turn, GLINT_CELLS: cells, GLINT_ROUND: round, GLINT_PALE: pale, GLINT_NEAR: near, ...rest } = m.defines;
      expect(gain).toBe('2.200');
      expect(power).toBe('30.0');
      expect(turn).toBe('1.400');
      expect(cells).toBe('76.92');
      expect(round).toBe('0.100');
      expect(pale).toBe('0.500');
      expect(near).toBe('0.00070, 0.00110');
      expect(rest).toEqual(before[i]!.defines);
    }
  });

  it("the program reads the word only where a place reads the strand's own lamps: a level that reads none is not moved", () => {
    const one = drawn()[0]!;
    expect(one.vertex).not.toContain('GLINT');
    const text = one.fragment;
    expect(text.match(/#ifdef GLINT\n/g)!.length).toBe(4);
    expect(text.match(/#if defined\(GLINT\) && defined\(WARM_TINT\)\n/g)!.length).toBe(1);
    const from = text.indexOf('if (uBulbPool.w > 0.5) {\n      vec4 bulbTo[4];');
    const to = text.indexOf('vec3 poolNear = pool;');
    expect(from).toBeGreaterThan(0);
    expect(to).toBeGreaterThan(from);
    expect(text.indexOf('GLINT')).toBeGreaterThan(from);
    expect(text.lastIndexOf('GLINT')).toBeLessThan(to);
    // The mirror is in the lamp's own colour, taken before the word warm tints the near light, and as strong.
    expect(text.indexOf('vec3 mirrored = mix(bulbLight[i]')).toBeLessThan(text.indexOf('bulbLight[i] *= (warmth >= 1.0'));
    expect(text).toContain('#if defined(GLINT) && defined(WARM_TINT)\n        // With the word warm a lamp\'s near light is uBulbWarm.x times itself, and its mirror with it.\n        mirrored *= uBulbWarm.x;\n#endif');
    expect(text).toContain('glint += mirrored * pow(max(dot(glintFaces, normalize(bulbTo[i].xyz + Vt)), 0.0), float(GLINT_POWER));');
    expect(text).toContain('pool += glint * (float(GLINT) * glintSeen);');
    // Needles and far shoots show it; wood and buds do not. Seen near, it is gone.
    expect(text).toContain('float glintSeen = needle || card ? (1.0 - smoothstep(float(GLINT_ROUND), 0.5, length(fract(glintAt) - 0.5))) * smoothstep(glintNear.x, glintNear.y, glintPixel) : 0.0;');
  });

  it('a smoothstep stands with its first edge below its second (decision (405), point 5)', () => {
    // The shading language leaves a smoothstep undefined when its first edge is not below its second. The round
    // of a place falls from its middle outward: one less the step from GLINT_ROUND up to the half, never the
    // step written from the half down.
    lookFromAddress('?look=all');
    const text = drawn().find((d) => d.defines.GLINT !== undefined)!.fragment;
    expect(text).not.toMatch(/smoothstep\(0\.5, float\(GLINT_ROUND\)/);
    expect(G.round).toBeGreaterThanOrEqual(0);
    expect(G.round).toBeLessThan(0.5);
    expect(G.near[0]).toBeLessThan(G.near[1]);
    // And every smoothstep of the fir's shaders written with two plain numbers has them in order.
    let read = 0;
    for (const d of drawn()) {
      for (const source of [d.vertex, d.fragment]) {
        for (const m of source.matchAll(/smoothstep\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,/g)) {
          read += 1;
          expect(Number(m[1]), m[0]).toBeLessThan(Number(m[2]));
        }
      }
    }
    expect(read).toBeGreaterThan(10);
  });

  it("a room's greens are not told the word: it was drawn and judged for the fir (as the words comb and grain)", () => {
    lookFromAddress('?look=all,-glint');
    const before = greens();
    off();
    lookFromAddress('?look=all');
    const after = greens();
    expect(after.length).toBeGreaterThan(0);
    expect(after.length).toBe(before.length);
    for (const [i, m] of after.entries()) {
      expect(m.defines).toEqual(before[i]!.defines);
      for (const mark of MARKS) expect(m.defines[mark]).toBeUndefined();
      expect(m.fragment).toBe(before[i]!.fragment);
    }
  });
});
