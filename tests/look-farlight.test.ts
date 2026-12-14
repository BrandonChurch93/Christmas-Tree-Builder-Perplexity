import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_WITH_ALL, LOOK_TRIALS, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFraserTwigs, fraserCards } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';
import { shootLean, shootPicture, shootSideFacings } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const SEED = F.modelSeed;

afterEach(() => {
  setLook('farlight', false);
  fraserCards.value = 0;
});

/** The materials a 6 ft fir is drawn with: a renderer that draws nothing writes down what the fir asks it to draw. */
const materials = (): THREE.ShaderMaterial[] => {
  const built = buildFraserTwigs(growTree('fraser', 6, config.seed), SEED);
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
  // Near enough that the nearest twigs are drawn with their needles and the rest as far shoots.
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  camera.position.set(0.4, 0.55 * 6 * 0.3048, 1.1);
  camera.lookAt(0, 0.5 * 6 * 0.3048, 0);
  camera.updateMatrixWorld(true);
  built.mesh.onBeforeRender(renderer, new THREE.Scene(), camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
  built.dispose();
  return [...found];
};

describe('the far shoot lit by one rule on both its cards: a trial behind the word farlight', () => {
  it('is a trial word that is off, and no word of all turns it on', () => {
    expect(LOOK_TRIALS).toContain('farlight');
    lookFromAddress('?look=all');
    expect(lookOn('farlight')).toBe(false);
    for (const word of LOOK_WITH_ALL) setLook(word, false);
  });

  it('with the word off no material of the fir is told of it, and none draws one card alone', () => {
    const all = materials();
    expect(all.length).toBeGreaterThan(0);
    for (const m of all) {
      expect(m.defines!.FAR_EVEN).toBeUndefined();
      expect(m.defines!.CARD_ONLY).toBeUndefined();
    }
  });

  it('with the word on the far cards are told of it and the needles are not', () => {
    setLook('farlight', true);
    const all = materials();
    const cards = all.filter((m) => m.defines!.CARD !== undefined);
    expect(cards.length).toBeGreaterThan(0);
    for (const m of all) expect(m.defines!.FAR_EVEN !== undefined).toBe(m.defines!.CARD !== undefined);
    // The rule's two numbers reach the cards as the settings hold them.
    const told = cards[0]!.uniforms.uFarLight!.value as THREE.Vector2;
    expect([told.x, told.y]).toEqual([F.farLight.round, F.farLight.through]);
    // The rule is in the shader's text once, and only between its own two marks.
    const text = cards[0]!.fragmentShader;
    expect(text.split('uFarLight.x').length - 1).toBe(2);
    expect(text.indexOf('#ifdef FAR_EVEN')).toBeGreaterThan(0);
  });

  it('the round share is the share of a needle\'s under side that is not flat, by the needle\'s own section', () => {
    // The under side of a needle is flat between its two lower corners, which stand 0.7 of the half breadth out.
    expect(F.farLight.round).toBeCloseTo(1 - 0.7, 6);
    expect(F.farLight.through).toBeGreaterThanOrEqual(0);
    expect(F.farLight.through).toBeLessThanOrEqual(1);
  });

  it('the breadth of the needles seen from above is known, lies near the card\'s own plane, and is the same on both sides of the shoot', () => {
    const a = shootSideFacings(SEED).flatAcross;
    expect(a.length).toBe(9);
    // The mean of across times across of unit breadths: its three own shares add up to one.
    expect(a[0]! + a[4]! + a[8]!).toBeCloseTo(1, 3);
    for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) expect(a[r * 3 + c]!).toBeCloseTo(a[c * 3 + r]!, 9);
    // A needle's breadth lies mostly to the shoot's side and along it: little of it stands up off the card.
    expect(a[8]!).toBeLessThan(0.35);
    expect(a[0]! + a[4]!).toBeGreaterThan(0.65);
  });

  it('the word changes no picture of the far shoot and none of its side facings', () => {
    const tone = Array.from(shootPicture(SEED)[0]!.data);
    const lean = Array.from(shootLean(SEED)[0]!.data);
    const side = JSON.stringify(shootSideFacings(SEED));
    setLook('farlight', true);
    expect(Array.from(shootPicture(SEED)[0]!.data)).toEqual(tone);
    expect(Array.from(shootLean(SEED)[0]!.data)).toEqual(lean);
    expect(JSON.stringify(shootSideFacings(SEED))).toBe(side);
  });

  it('a study may ask for one card alone, and only the far cards are told', () => {
    for (const which of [1, 2]) {
      fraserCards.value = which;
      const all = materials();
      for (const m of all) expect(m.defines!.CARD_ONLY).toBe(m.defines!.CARD !== undefined ? String(which) : undefined);
    }
  });
});
