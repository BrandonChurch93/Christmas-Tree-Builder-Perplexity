import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFirShoots, buildFraserTwigs, combDefines, type FraserTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';
import { shootLean, shootPicture } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const C = F.comb;
const P = F.card.picture;
const SEED = F.modelSeed;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
});

/** The share of a size's places the plain cut leaves standing, and the mean of its cover. */
const cover = (l: { data: Uint8Array; width: number; height: number }): { cut: number; mean: number } => {
  let cut = 0;
  let mean = 0;
  for (let o = 3; o < l.data.length; o += 4) {
    mean += l.data[o]! / 255;
    if (l.data[o]! >= C.cut * 255) cut += 1;
  }
  const n = l.width * l.height;
  return { cut: cut / n, mean: mean / n };
};

interface Told {
  defines: Record<string, unknown>;
  fragment: string;
  /** The far shoot's picture this material draws from: its height in places, and its bytes. */
  across: number;
  picture: Uint8Array;
}

/** The materials a fir asks a renderer to draw with, by a renderer that draws nothing. */
const drawn = (): Told[] => {
  setLook('fraser', true);
  return drawnOf(buildFraserTwigs(growTree('fraser', 6, config.seed), SEED));
};

/** A room's greens of the fir's own shoots: a short bough, as a room hands it to buildFirShoots. */
const greens = (combed?: boolean): Told[] => {
  setLook('fraser', true);
  const list = new Float32Array(40 * TWIG_FLOATS);
  for (let i = 0; i < 40; i += 1) list.set([-0.3 + i * 0.012, 1.5, 0, i % 2 === 0 ? 0.6 : -0.6, -0.2, 0.77, F.shootLength], i * TWIG_FLOATS);
  const built = combed === undefined ? buildFirShoots(list)! : buildFirShoots(list, undefined, undefined, undefined, combed)!;
  built.setAllFar(true);
  return drawnOf(built);
};

const drawnOf = (built: FraserTwigs): Told[] => {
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
  const list = [...found].map((m) => {
    const image = (m.uniforms.tShoot!.value as THREE.DataTexture).image;
    return { defines: { ...m.defines }, fragment: m.fragmentShader, across: image.height, picture: image.data as Uint8Array };
  });
  built.dispose();
  return list;
};

describe("the far shoot's picture of strokes stands behind the word comb", () => {
  it('is a trial word of the kept list (decision (288)): off with no word, on with its name or with all', () => {
    expect(LOOK_TRIALS).toContain('comb');
    expect(LOOK_KEPT).not.toContain('comb');
    expect(LOOK_WITH_ALL).toContain('comb');
    expect(lookOn('comb')).toBe(false);
    expect(combDefines()).toEqual({});
    lookFromAddress('?look=all');
    expect(lookOn('comb')).toBe(true);
    expect(combDefines()).toHaveProperty('CARD_COMB', C.cut.toFixed(3));
    for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
    lookFromAddress('?look=fraser');
    expect(lookOn('comb')).toBe(false);
  });

  it('with the word off the pictures are the ones before it, byte for byte, and come back after it', () => {
    const before = shootPicture(SEED).map((l) => Buffer.from(l.data).toString('base64'));
    const lean = shootLean(SEED).map((l) => Buffer.from(l.data).toString('base64'));
    expect(shootPicture(SEED)[0]!.height).toBe(P.across * 2);
    setLook('comb', true);
    expect(shootPicture(SEED)[0]!.height).toBe(C.across * 2);
    setLook('comb', false);
    expect(shootPicture(SEED).map((l) => Buffer.from(l.data).toString('base64'))).toEqual(before);
    expect(shootLean(SEED).map((l) => Buffer.from(l.data).toString('base64'))).toEqual(lean);
  });

  it('with the word every size halves evenly down to one place, and the two pictures are of one size', () => {
    setLook('comb', true);
    const tone = shootPicture(SEED);
    const lean = shootLean(SEED);
    expect(Number.isInteger(Math.log2(C.across))).toBe(true);
    expect(tone[0]!.width).toBe(P.along);
    expect(tone[0]!.height).toBe(C.across * 2);
    expect(tone.length).toBe(Math.log2(Math.max(P.along, C.across * 2)) + 1);
    expect(lean.length).toBe(tone.length);
    tone.forEach((l, k) => {
      expect(l.width).toBe(Math.max(1, P.along >> k));
      expect(l.height).toBe(Math.max(1, (C.across * 2) >> k));
      expect(l.data.length).toBe(l.width * l.height * 4);
      expect(lean[k]!.width).toBe(l.width);
      expect(lean[k]!.height).toBe(l.height);
    });
    expect(tone[tone.length - 1]!.width).toBe(1);
  });

  it('the plain cut leaves the same cover standing at every size that has strokes', () => {
    setLook('comb', true);
    const tone = shootPicture(SEED);
    const first = cover(tone[0]!);
    expect(first.mean).toBeGreaterThan(0.2);
    // The sizes up to the one from which the pattern cuts again (`far`): the cut holds the largest size's cover.
    for (let k = 1; k <= C.far; k += 1) {
      const c = cover(tone[k]!);
      expect(Math.abs(c.cut - first.mean), `size ${k}`).toBeLessThan(0.05);
    }
  });

  it('only the far card is told of the word, with the cut, the size of the picture and the far size', () => {
    const plain = drawn();
    for (const m of plain) expect(Object.keys(m.defines).filter((k) => k.startsWith('CARD_COMB'))).toEqual([]);
    setLook('comb', true);
    expect(combDefines()).toEqual({ CARD_COMB: C.cut.toFixed(3), CARD_COMB_SIZE: `${P.along.toFixed(1)}, ${(C.across * 2).toFixed(1)}`, CARD_COMB_FAR: C.far.toFixed(1) });
    const all = drawn();
    const told = all.filter((m) => 'CARD_COMB' in m.defines);
    expect(told.length).toBeGreaterThan(0);
    expect(told.length).toBeLessThan(all.length);
    for (const m of told) {
      expect(m.defines.CARD_COMB_SIZE).toBe(`${P.along.toFixed(1)}, ${(C.across * 2).toFixed(1)}`);
      expect(m.fragment).toContain('#ifdef CARD_COMB');
    }
  });

  it("a room's greens keep the kept picture with the word on, and the fir takes the combed one (decision (293))", () => {
    const before = greens();
    const kept = Buffer.from(shootPicture(SEED)[0]!.data).toString('base64');
    expect(before.length).toBeGreaterThan(0);
    setLook('comb', true);
    // The fir asks for the word itself: its far cards carry the cut and the picture of strokes.
    const fir = drawn().filter((m) => 'CARD' in m.defines);
    expect(fir.length).toBeGreaterThan(0);
    for (const m of fir) {
      expect(m.defines).toHaveProperty('CARD_COMB', C.cut.toFixed(3));
      expect(m.across).toBe(C.across * 2);
    }
    // The greens ask for nothing: no material of theirs is told of the word, and their picture is the one before
    // it, byte for byte, with the fir's combed picture traced beside it.
    const after = greens();
    expect(after.length).toBe(before.length);
    after.forEach((m, i) => {
      expect(m.defines).toHaveProperty('CARD');
      expect(Object.keys(m.defines).filter((k) => k.startsWith('CARD_COMB'))).toEqual([]);
      expect(m.defines).toEqual(before[i]!.defines);
      expect(m.across).toBe(P.across * 2);
      expect(Buffer.from(m.picture).toString('base64')).toBe(kept);
    });
    expect(Buffer.from(shootPicture(SEED, false)[0]!.data).toString('base64')).toBe(kept);
    expect(shootPicture(SEED)[0]!.height).toBe(C.across * 2);
    expect(combDefines(false)).toEqual({});
    // A room that asks for the combed picture gets it.
    for (const m of greens(true)) {
      expect(m.defines).toHaveProperty('CARD_COMB', C.cut.toFixed(3));
      expect(m.across).toBe(C.across * 2);
    }
  });
});
