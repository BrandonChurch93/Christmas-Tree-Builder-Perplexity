// The look word `slim` (decision (528), points 3 and 4): the third make against the fans of the lower boughs, off
// by itself and on under the word all as its twenty-first (decisions (539), point 6, (541), point 5 and (542)).
// With the word the needles' drawing gives a long shoot shorter
// needles, by its length, and draws the tufts of the word twiglet between the shoots. The growth, the wood, the
// hang places and the drawn shoots (what the lamps' lay, the balls' seat, the packing and the beads' rest read)
// stay to the letter, and every shoot's stem is drawn on its own line at its own length and thickness: only the
// needles and the far cards change. With the word off the fir is drawn as it was.
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookLeftOut, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { addedShoots, buildFirShoots, buildFraserTwigs, drawnTwigs, LEVEL_FULL, LEVEL_MID, LEVEL_NONE, LEVEL_THIN, slimAt, sortTwigs } from '../src/world/tree/fraser';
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

/** One picture of a built fir at a level's detail: every batch it draws, with the shoots of it in their order and the switch of the word. */
const pictureOf = (built: ReturnType<typeof buildFraserTwigs>, detail: number, topperFoot: number | null): { card: boolean; shoots: number[]; slim: number }[] => {
  built.mesh.updateMatrixWorld(true);
  built.setDetail(detail);
  built.setTopperFoot(topperFoot);
  const out: { card: boolean; shoots: number[]; slim: number }[] = [];
  const renderer = {
    info: { autoReset: true },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(1920, 1080),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.InstancedBufferGeometry, material: THREE.ShaderMaterial) => {
      const list = (material.uniforms.tList!.value as THREE.DataTexture).image.data as unknown as Float32Array;
      out.push({ card: material.defines?.CARD !== undefined, shoots: Array.from(list.subarray(0, geometry.instanceCount)), slim: material.uniforms.uSlim!.value as number });
    },
  } as unknown as THREE.WebGLRenderer;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  camera.position.set(0.5, 1.9, 1.8);
  camera.lookAt(0, 1.9, 0);
  camera.updateMatrixWorld(true);
  built.mesh.onBeforeRender(renderer, new THREE.Scene(), camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
  return out;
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
  it('is a trial that is off by itself, not kept, on under the word all as its twenty-first, and off again by -slim', () => {
    expect(LOOK_TRIALS).toContain('slim');
    expect(LOOK_KEPT).not.toContain('slim');
    // The pin was 37; the word nearfill is the thirty-eighth (decision (861), point 7).
    // The pin was 38; restneedle, roundblade and bladegreen are the thirty-ninth to the forty-first (decisions (909), point 4 and (910), point 2).
    // The pin was 41; toplay is the forty-second (decision (931), point 1).
    // The pin was 42; glowlast is the forty-third (decision (940), point 3).
    // The pin was 43; paleline is the forty-fourth (decision (946), point 3).
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5).
    expect(LOOK_WITH_ALL).toHaveLength(62);
    expect(LOOK_WITH_ALL[20]).toBe('slim');
    expect(lookOn('slim')).toBe(false);
    expect(lookAsked(['all'])).toContain('slim');
    expect(lookAsked(['slim'])).toContain('slim');
    expect(lookLeftOut(['all', '-slim'])).toContain('slim');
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
    expect(lines).toEqual(['if (uSlim > 0.5 && (aKind < 1.5 || aKind > 3.5)) wide *= mix(1.0, LONG_SLIM.z, smoothstep(LONG_SLIM.x, LONG_SLIM.y, a.w));']);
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

  it('is not taken by a level that asks little detail: Low with the word draws the shoots of Low without it, each at its make, and the switch is off', () => {
    const S = lookSettings.fraser.slim;
    // Low asks 0.173 and Medium 0.46 (src/scenes/levels.ts): the mark stands between them.
    expect(slimAt(0.173)).toBe(false);
    expect(slimAt(0.46)).toBe(true);
    expect(slimAt(1)).toBe(true);
    expect(S.offBelow).toBeGreaterThan(0.173);
    expect(S.offBelow).toBeLessThan(0.46);
    const tree = grown(false);
    const added = addedShoots(tree).length / TWIG_FLOATS;
    const first = drawnTwigs(tree).length / TWIG_FLOATS;
    // With a topper on the tree and with none: a topper's tuft stands after the added shoots in the list.
    for (const topper of [null, tree.height - 0.2]) {
      const off = buildFraserTwigs(tree, config.seed);
      const offLow = pictureOf(off, 0.173, topper);
      off.dispose();
      setLook('slim', true);
      const on = buildFraserTwigs(tree, config.seed);
      const onLow = pictureOf(on, 0.173, topper);
      const onMedium = pictureOf(on, 0.46, topper);
      on.dispose();
      setLook('slim', false);
      expect(offLow.reduce((sum, b) => sum + b.shoots.length, 0)).toBeGreaterThan(1000);
      // No added shoot is drawn at Low; a shoot of the tuft is the shoot it is without the word, its number moved on by the added ones.
      const back = onLow.map((b) => ({ card: b.card, shoots: b.shoots.map((i) => (i >= first + added ? i - added : i)) }));
      expect(onLow.every((b) => b.shoots.every((i) => i < first || i >= first + added))).toBe(true);
      expect(back).toEqual(offLow.map((b) => ({ card: b.card, shoots: b.shoots })));
      if (topper !== null) expect(onLow.some((b) => b.shoots.some((i) => i >= first + added))).toBe(true);
      // The needles are whole at Low and shorter at Medium.
      expect(onLow.every((b) => b.slim === 0)).toBe(true);
      expect(onMedium.every((b) => b.slim === 1)).toBe(true);
      expect(onMedium.some((b) => b.shoots.some((i) => i >= first && i < first + added))).toBe(true);
    }
  });

  it('tells a twig after the added shoots by the number it has without them: a topper\'s tuft keeps its variants and its tints', () => {
    const tree = grown(true);
    const m = drawn(tree)[0]!;
    expect(m.defines?.ADDED_SHOOTS).toBe('');
    const added = addedShoots(tree).length / TWIG_FLOATS;
    const first = drawnTwigs(tree).length / TWIG_FLOATS;
    expect((m.uniforms.uAdded!.value as THREE.Vector2).toArray()).toEqual([first, first + added]);
    const shader = m.vertexShader;
    expect(shader).toContain('uint no = uint(id >= uAdded.y ? id - (uAdded.y - uAdded.x) : id);');
    // Nothing of a twig's own chance is read from its place in the list.
    expect(shader).not.toMatch(/hash\(uint\(id\)/);
    setLook('slim', false);
    for (const off of drawn(tree)) expect(off.defines?.ADDED_SHOOTS).toBeUndefined();
  });

  it('takes no make from a shoot of the tree\'s own: those are ranked alone against the caps as they stand, the added ones after them against their own', () => {
    const tree = grown(false);
    const own = drawnTwigs(tree);
    const more = addedShoots(tree);
    const n = own.length / TWIG_FLOATS;
    const count = n + more.length / TWIG_FLOATS;
    const both = new Float32Array(own.length + more.length);
    both.set(own);
    both.set(more, own.length);
    const F = lookSettings.fraser;
    const caps = F.twiglet.caps;
    expect(caps[0]).toBe(0);
    const tally = (levels: Uint8Array, from: number, to: number): number[] => {
      const t = [0, 0, 0, 0, 0];
      for (let i = from; i < to; i += 1) t[levels[i]!]! += 1;
      return t;
    };
    let capsMet = false;
    // Eyes near a bough, at a limb's tip, inside the crown and across the room; a small picture and a very large one.
    for (const eye of [[0.4, 1.6, 1.1], [0.2, 1.2, 0.7], [0.05, 2.0, 0.3], [0, 1.2, 3]] as const) {
      for (const px of [2000, 1e6]) {
        for (const detail of [1, 0.46]) {
          const off = sortTwigs(own, n, eye, px, new Uint8Array(n), detail);
          const on = sortTwigs(both, count, eye, px, new Uint8Array(count), detail, undefined, [n, count]);
          expect(Array.from(on.subarray(0, n))).toEqual(Array.from(off));
          const keep = F.detailLeast + (1 - F.detailLeast) * detail;
          const t = tally(on, n, count);
          expect(t[LEVEL_FULL]).toBe(0);
          expect(t[LEVEL_MID]).toBeLessThanOrEqual(Math.round(caps[1] * keep));
          expect(t[LEVEL_THIN]).toBeLessThanOrEqual(Math.round(caps[2] * keep));
          if (t[LEVEL_MID] === Math.round(caps[1] * keep) && t[LEVEL_THIN] === Math.round(caps[2] * keep)) capsMet = true;
          // Where none is asked none is drawn, and the tree's own are still as they were.
          const none = sortTwigs(both, count, eye, px, new Uint8Array(count), detail, undefined, [n, count], false);
          expect(Array.from(none.subarray(0, n))).toEqual(Array.from(off));
          expect(tally(none, n, count)[LEVEL_NONE]).toBe(count - n);
        }
      }
    }
    expect(capsMet).toBe(true);
  });

  it('is for the tree\'s own shoots alone: a room\'s greens are drawn as they were with the word on', () => {
    for (const word of WORDS) setLook(word, true);
    setLook('slim', false);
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
