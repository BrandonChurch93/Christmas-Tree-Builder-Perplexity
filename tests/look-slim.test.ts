// The look word `slim` (decision (528), points 3 and 4): the third make against the fans of the lower boughs, a
// trial that is off and not under the word all. With the word the needles' drawing gives a long shoot shorter
// needles, by its length, and draws the tufts of the word twiglet between the shoots. The growth, the wood, the
// hang places and the drawn shoots (what the lamps' lay, the balls' seat, the packing and the beads' rest read)
// stay to the letter, and every shoot's stem is drawn on its own line at its own length and thickness: only the
// needles and the far cards change. With the word off the fir is drawn as it was.
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { addedShoots, buildFirShoots, buildFraserTwigs, drawnTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

const WORDS = ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const;

afterEach(() => {
  for (const word of [...WORDS, 'twiglet', 'slim'] as const) setLook(word, false);
});

/** The 7.5 ft fir as the release grows it (every word of all), with the word slim or without. */
const grown = (slim: boolean): ReturnType<typeof growTree> => {
  for (const word of WORDS) setLook(word, true);
  setLook('slim', slim);
  return growTree('fraser', 7.5, config.seed);
};

/** What a fir is drawn with: a renderer that draws nothing writes down the materials the fir asks it to draw with. */
const drawn = (tree: ReturnType<typeof growTree>): THREE.ShaderMaterial[] => drawnOf(buildFraserTwigs(tree, config.seed));

/** The materials a built set of shoots asks to be drawn with. */
const drawnOf = (built: ReturnType<typeof buildFraserTwigs>): THREE.ShaderMaterial[] => {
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

/** A room's greens of the fir's own shoots, as a room hands them to buildFirShoots: shoots from 0.09 to 0.17 m, near and far. */
const greens = (): { defines: Record<string, unknown>; vertex: string; fragment: string }[] => {
  const list = new Float32Array(40 * TWIG_FLOATS);
  for (let i = 0; i < 40; i += 1) list.set([-0.3 + i * 0.012, 1.5, 0, i % 2 === 0 ? 0.6 : -0.6, -0.2, 0.77, 0.09 + (i % 9) * 0.01], i * TWIG_FLOATS);
  const out: { defines: Record<string, unknown>; vertex: string; fragment: string }[] = [];
  for (const far of [false, true]) {
    const built = buildFirShoots(list)!;
    built.setAllFar(far);
    for (const m of drawnOf(built)) out.push({ defines: { ...m.defines }, vertex: m.vertexShader, fragment: m.fragmentShader });
  }
  return out;
};

describe('the look word slim', () => {
  it('is a trial that is off: not kept, not under the word all, and asked only by its own name', () => {
    expect(LOOK_TRIALS).toContain('slim');
    expect(LOOK_WITH_ALL).not.toContain('slim');
    expect(LOOK_KEPT).not.toContain('slim');
    expect(lookOn('slim')).toBe(false);
    expect(lookAsked(['all'])).not.toContain('slim');
    expect(lookAsked(['all', 'slim'])).toContain('slim');
  });

  it('moves nothing that is grown: the shoots, the wood, the hang places and the drawn shoots stay to the letter', () => {
    const off = grown(false);
    const offDrawn = drawnTwigs(off);
    const on = grown(true);
    expect(on.twigCount).toBe(off.twigCount);
    expect(Array.from(on.twigs)).toEqual(Array.from(off.twigs));
    expect(Array.from(on.limbs)).toEqual(Array.from(off.limbs));
    expect(Array.from(on.hangs)).toEqual(Array.from(off.hangs));
    expect(Array.from(on.hangsInner ?? [])).toEqual(Array.from(off.hangsInner ?? []));
    // What the lamps' lay, the balls' seat, the packing and the beads' rest read.
    expect(Array.from(drawnTwigs(on))).toEqual(Array.from(offDrawn));
  });

  it('is one switch of the needles\' drawing, set only with the word, from the settings', () => {
    const tree = grown(false);
    const off = drawn(tree);
    expect(off.length).toBeGreaterThan(0);
    for (const m of off) expect(m.defines?.LONG_SLIM).toBeUndefined();
    setLook('slim', true);
    const on = drawn(tree);
    const S = lookSettings.fraser.slim;
    expect(on.length).toBe(off.length);
    // Every make of a shoot takes it: the needles near, the lighter ones and the far card.
    for (const m of on) expect(m.defines?.LONG_SLIM).toBe(`vec3(${S.from.toFixed(4)}, ${S.to.toFixed(4)}, ${S.share.toFixed(4)})`);
    expect(on.some((m) => m.defines?.CARD !== undefined)).toBe(true);
    // A shoot of `from` and less keeps its needles; the share is a share.
    expect(S.from).toBeLessThan(S.to);
    expect(S.share).toBeGreaterThan(0.3);
    expect(S.share).toBeLessThan(1);
    // The two drawings share one shader: the word changes a switch, not the text.
    expect(on[0]!.vertexShader).toBe(off[0]!.vertexShader);
  });

  it('leaves the stem and the bud as they are: the switch scales needles and far cards only, and only across', () => {
    const tree = grown(true);
    const shader = drawn(tree)[0]!.vertexShader;
    const from = shader.indexOf('#ifdef LONG_SLIM', shader.indexOf('float wide ='));
    expect(from).toBeGreaterThan(0);
    const block = shader.slice(from, shader.indexOf('#endif', from));
    const lines = block.split('\n').map((line) => line.trim()).filter((line) => line.length > 0 && !line.startsWith('//') && !line.startsWith('#'));
    // One line: kinds 0 and 1 are needles, 2 the stem, 3 the bud, 4 the far card; it writes `wide` and nothing else.
    expect(lines).toEqual(['if (aKind < 1.5 || aKind > 3.5) wide *= mix(1.0, LONG_SLIM.z, smoothstep(LONG_SLIM.x, LONG_SLIM.y, a.w));']);
    // Along the shoot a vertex stands by the shoot's own length (`size`), which the switch does not write.
    expect(block).not.toMatch(/\bsize\s*[*+\-/]?=/);
  });

  it('draws the tufts of the word twiglet as well, and adds no triangle of its own', () => {
    const tree = grown(false);
    const off = buildFraserTwigs(tree, config.seed);
    setLook('twiglet', true);
    const tufts = buildFraserTwigs(tree, config.seed);
    setLook('twiglet', false);
    setLook('slim', true);
    const on = buildFraserTwigs(tree, config.seed);
    const added = addedShoots(tree).length / TWIG_FLOATS;
    expect(added).toBe(12721);
    expect(on.perTwig).toEqual(off.perTwig);
    expect(on.trianglesFar).toBe(tufts.trianglesFar);
    expect(on.trianglesFar - off.trianglesFar).toBe(added * on.perTwig[2]);
    // The fir's far cards stay under the bar tests/look-fraser.test.ts holds for them.
    expect(on.trianglesFar).toBeLessThan(315000);
  });

  it('is for the tree\'s own shoots alone: a room\'s greens are drawn as they were with the word on', () => {
    for (const word of WORDS) setLook(word, true);
    const off = greens();
    setLook('slim', true);
    const on = greens();
    expect(off.length).toBeGreaterThan(0);
    expect(off.some((m) => m.defines.CARD !== undefined)).toBe(true);
    for (const m of on) expect(m.defines.LONG_SLIM).toBeUndefined();
    // Every switch and both texts the same: the greens stay to the pixel (decision (535), point 3).
    expect(on).toEqual(off);
  });
});
