import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFirShoots, buildFraserTwigs, greensCombed, type FraserTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';
import { cardFinerSizes } from '../src/world/tree/twig';

// A room's greens combed (decision (667), point 5): the look word `greencomb`, a trial word that is off by itself
// and the twenty-eighth under the word all (decision (682), point 3).
const F = lookSettings.fraser;
const G = F.greenComb;
const SEED = F.modelSeed;
const WITH_ALL = ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const;
/** All the page has under the word all but the greens' own word: today's page before decision (682). */
const BEFORE = WITH_ALL.filter((w) => w !== 'greencomb');

afterEach(() => {
  for (const word of [...WITH_ALL, 'greencomb'] as const) setLook(word, false);
});

interface Told {
  defines: Record<string, unknown>;
  /** The far shoot's picture this material draws from: its height in places. */
  across: number;
}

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
  const list = [...found].map((m) => ({ defines: { ...m.defines }, across: (m.uniforms.tShoot!.value as THREE.DataTexture).image.height as number }));
  built.dispose();
  return list;
};

/** The fir's own materials. */
const fir = (): Told[] => drawnOf(buildFraserTwigs(growTree('fraser', 6, config.seed), SEED));

/** A room's greens of the fir's own shoots, as the living room hands them: no fifth argument. */
const greens = (): Told[] => {
  const list = new Float32Array(40 * TWIG_FLOATS);
  for (let i = 0; i < 40; i += 1) list.set([-0.3 + i * 0.012, 1.5, 0, i % 2 === 0 ? 0.6 : -0.6, -0.2, 0.77, F.shootLength], i * TWIG_FLOATS);
  const built = buildFirShoots(list)!;
  built.setAllFar(true);
  return drawnOf(built);
};

describe("a room's greens combed stand behind the word greencomb", () => {
  it('is a trial word that is off by itself, and the twenty-eighth under the word all (decision (682), point 3)', () => {
    expect(LOOK_TRIALS).toContain('greencomb');
    expect(LOOK_KEPT).not.toContain('greencomb');
    // The pin was 37; the word nearfill is the thirty-eighth (decision (861), point 7).
    // The pin was 38; restneedle, roundblade and bladegreen are the thirty-ninth to the forty-first (decisions (909), point 4 and (910), point 2).
    // The pin was 41; toplay is the forty-second (decision (931), point 1).
    // The pin was 42; glowlast is the forty-third (decision (940), point 3).
    // The pin was 43; paleline is the forty-fourth (decision (946), point 3).
    // The pin was 48; bladebody is the forty-ninth (decision (1017), point 2).
    expect(LOOK_WITH_ALL).toHaveLength(49);
    expect(LOOK_WITH_ALL[27]).toBe('greencomb');
    expect(lookOn('greencomb')).toBe(false);
    expect(greensCombed()).toBe(false);
    lookFromAddress('?look=fraser,room,lights');
    expect([lookOn('greencomb'), greensCombed()]).toEqual([false, false]);
    lookFromAddress('?look=all');
    expect([lookOn('greencomb'), greensCombed()]).toEqual([true, true]);
  });

  it('holds the record: the cut at the fir\'s share to begin with, and no deepening of the grain', () => {
    expect(G).toEqual({ cut: 0.5, grain: false });
  });

  it('with the word off the greens are told nothing of the comb, as decision (293) left them', () => {
    for (const word of BEFORE) setLook(word, true);
    const cards = greens().filter((m) => 'CARD' in m.defines);
    expect(cards.length).toBeGreaterThan(0);
    for (const m of cards) {
      expect(Object.keys(m.defines).filter((k) => k.startsWith('CARD_COMB'))).toEqual([]);
      expect(m.defines).not.toHaveProperty('GRAIN');
      expect(m.across).toBe(F.card.picture.across * 2);
    }
  });

  it('with the word on the greens take the combed picture and its cut at their own share, and keep their tone', () => {
    for (const word of BEFORE) setLook(word, true);
    const before = greens();
    const firBefore = fir();
    setLook('greencomb', true);
    const after = greens().filter((m) => 'CARD' in m.defines);
    expect(after.length).toBeGreaterThan(0);
    for (const m of after) {
      expect(m.defines).toHaveProperty('CARD_COMB', G.cut.toFixed(3));
      // The picture of strokes, the fir's own (one picture for both: no picture more than the fir's).
      expect(m.across).toBe((F.comb.across << cardFinerSizes()) * 2);
      // The grain's deepening is the fir's: the greens' tone stays the room's.
      expect(m.defines).not.toHaveProperty('GRAIN');
    }
    // Nothing else of a green's material moves: the same defines as before but the comb's three.
    const bare = (m: Told): Record<string, unknown> => Object.fromEntries(Object.entries(m.defines).filter(([k]) => !k.startsWith('CARD_COMB')));
    expect(after.map(bare)).toEqual(before.filter((m) => 'CARD' in m.defines).map(bare));
    // The fir is not touched by the word.
    expect(fir()).toEqual(firBefore);
    expect(firBefore.some((m) => 'GRAIN' in m.defines)).toBe(true);
  });

  it('with the word alone, and comb off, nothing of the greens moves', () => {
    setLook('fraser', true);
    const before = greens();
    setLook('greencomb', true);
    expect(greens()).toEqual(before);
  });
});
