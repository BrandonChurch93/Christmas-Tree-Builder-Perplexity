import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LOOK_WITH_ALL, LOOK_TRIALS, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFraserTwigs } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';
import { KIND_BUD, KIND_CARD, KIND_STEM, mainBow, makeTwig, SHOOT_BOW, type TwigModel } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const SEED = F.modelSeed;
/** The twig of one shoot alone: it lies along y from the model's foot, its side is x and its up is z. */
const PLAIN = F.variants;
const LONG = F.shootLength;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', 'whorl', 'shoot', 'onestem'] as const) setLook(word, false);
});

/** The bow the drawing takes off a corner under the word: the make's bow at the place its thing has along the shoot. */
const bowAt = (foot: number): number => (mainBow() * foot * foot) / LONG;

/** The middle of every thing of a kind, by the place the thing has along the shoot: where it stands off the line, as made and with the bow off. */
const middles = (t: TwigModel, kind: number): { foot: number; x: number; made: number; straight: number }[] => {
  const by = new Map<number, { n: number; x: number; z: number }>();
  for (let i = 0; i < t.kind.length; i += 1) {
    if (t.kind[i] !== kind) continue;
    const foot = t.foot[i]!;
    const at = by.get(foot) ?? { n: 0, x: 0, z: 0 };
    at.n += 1;
    at.x += t.position[i * 3]!;
    at.z += t.position[i * 3 + 2]!;
    by.set(foot, at);
  }
  return [...by.entries()].map(([foot, at]) => ({ foot, x: at.x / at.n, made: at.z / at.n, straight: at.z / at.n - bowAt(foot) }));
};

/** What a fir is drawn with: a renderer that draws nothing writes down what the fir asks it to draw with. */
const drawn = (): { defines: Record<string, unknown>; foot: boolean; kinds: Set<number> }[] => {
  const built = buildFraserTwigs(growTree('fraser', 6, config.seed), SEED);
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
  const list = [...found.entries()].map(([m, g]) => ({ defines: { ...m.defines }, foot: g.getAttribute('aFoot') !== undefined, kinds: new Set(Array.from(g.getAttribute('aKind').array as Float32Array)) }));
  built.dispose();
  return list;
};

describe('one stem on a shoot of the top: a trial behind the word onestem', () => {
  it('is a kept trial: off by itself, and switched on by its own name and by the word all', () => {
    expect(LOOK_TRIALS).toContain('onestem');
    expect(LOOK_WITH_ALL).toContain('onestem');
    expect(lookOn('onestem')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('onestem')).toBe(true);
    for (const word of LOOK_WITH_ALL) setLook(word, false);
    expect(lookOn('onestem')).toBe(false);
  });

  it("takes off the make's own bow: 0.06 of the length by the tip as the twigs are made, and none where the word shoot lays the shoot on its line already", () => {
    expect(mainBow()).toBe(SHOOT_BOW);
    expect(SHOOT_BOW).toBe(0.06);
    setLook('shoot', true);
    expect(mainBow()).toBe(F.shootMake.lift);
    expect(F.shootMake.lift).toBe(0);
  });

  it('as made, the stem of the one shoot stands off its line by the bow at each ring, 6.9 mm by the tip; with the bow off every ring and the buds stand on the line', () => {
    for (const level of [0, 1, 3] as const) {
      const twig = makeTwig(level, PLAIN, SEED);
      const rings = middles(twig, KIND_STEM).sort((a, b) => a.foot - b.foot);
      expect(rings.length).toBeGreaterThan(1);
      const tip = rings[rings.length - 1]!;
      expect(tip.foot).toBeCloseTo(LONG, 6);
      expect(tip.made).toBeCloseTo(SHOOT_BOW * LONG, 6);
      expect(tip.made * 1000).toBeCloseTo(6.9, 1);
      for (const r of rings) {
        expect(Math.abs(r.x)).toBeLessThan(1e-6);
        expect(Math.abs(r.straight)).toBeLessThan(1e-6);
      }
    }
    // The middle bud of the tip stands on the line too, and its two side scales within a millimetre of it and as far apart as made.
    const full = makeTwig(0, PLAIN, SEED);
    const buds = middles(full, KIND_BUD);
    expect(buds.length).toBe(3);
    const off = buds.map((b) => Math.abs(b.straight)).sort((a, b) => a - b);
    expect(off[0]!).toBeLessThan(1e-4);
    expect(off[2]!).toBeLessThan(1e-3);
  });

  it('with the word off draws the twigs as they stood: no word of it in any drawing and no place along the shoot handed to it', () => {
    setLook('fraser', true);
    setLook('whorl', true);
    const off = drawn();
    expect(off.length).toBeGreaterThan(0);
    for (const d of off) {
      expect('ONE_STEM' in d.defines).toBe(false);
      expect(d.foot).toBe(false);
    }
    setLook('onestem', true);
    const on = drawn();
    setLook('onestem', false);
    expect(drawn()).toEqual(off);
    expect(on.length).toBe(off.length);
    for (const d of on) {
      expect(d.defines.ONE_STEM).toBe(SHOOT_BOW.toFixed(4));
      expect(d.foot).toBe(true);
    }
  });

  it('makes no twig anew and costs no triangle: the models are the same with the word on, and a far card is of a kind the rule leaves', () => {
    const before = ([0, 1, 2, 3] as const).map((level) => makeTwig(level, PLAIN, SEED));
    setLook('onestem', true);
    const on = ([0, 1, 2, 3] as const).map((level) => makeTwig(level, PLAIN, SEED));
    on.forEach((t, i) => {
      expect(t.triangles).toBe(before[i]!.triangles);
      expect(Array.from(t.position)).toEqual(Array.from(before[i]!.position));
      expect(Array.from(t.foot)).toEqual(Array.from(before[i]!.foot));
    });
    // The rule moves a needle, a stem and a bud (kinds under 3.5) and leaves the card.
    expect(KIND_BUD).toBeLessThan(3.5);
    expect(KIND_CARD).toBeGreaterThan(3.5);
    expect(new Set(Array.from(on[2]!.kind))).toEqual(new Set([KIND_CARD]));
  });

  it('moves nothing of the tree as grown: every twig, limb and hang point is where it was', () => {
    const before = growTree('fraser', 6, config.seed);
    setLook('onestem', true);
    const on = growTree('fraser', 6, config.seed);
    expect(Array.from(on.twigs)).toEqual(Array.from(before.twigs));
    expect(Array.from(on.limbs)).toEqual(Array.from(before.limbs));
    expect(on.hangs).toEqual(before.hangs);
  });
});
