import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LOOK_WITH_ALL, LOOK_TRIALS, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { BULB_FLOATS, windStrand } from '../src/world/lights/strand';
import { topperSeat } from '../src/world/tree/build';
import { buildFraserTwigs, drawnTwigs, sleeveFoot, tuftTwigs } from '../src/world/tree/fraser';
import { growTree, LIMB_FLOATS, TWIG_FLOATS } from '../src/world/tree/grow';

const SEED = config.seed;
const S = lookSettings.fraser.tuft;
const WORDS = ['fraser', 'lights', 'whorl', 'lowseat', 'tuft'] as const;

afterEach(() => {
  for (const word of WORDS) setLook(word, false);
});

/**
 * What a fir is drawn with: a renderer that draws nothing writes down what the fir asks it to draw, the materials
 * and how many twigs in all. `seat` sets a topper on it first, its sleeve's foot at that height.
 */
const drawn = (ft: number, seat: number | null = null): { materials: THREE.ShaderMaterial[]; twigs: number } => {
  const built = buildFraserTwigs(growTree('fraser', ft, SEED), lookSettings.fraser.modelSeed);
  built.setTopperFoot(seat);
  built.mesh.updateMatrixWorld(true);
  const found = new Set<THREE.ShaderMaterial>();
  let twigs = 0;
  const renderer = {
    info: { autoReset: true },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(1920, 1080),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.InstancedBufferGeometry, material: THREE.ShaderMaterial) => {
      found.add(material);
      twigs += geometry.instanceCount;
    },
  } as unknown as THREE.WebGLRenderer;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  camera.position.set(0.4, 0.9 * ft * 0.3048, 1.1);
  camera.lookAt(0, 0.85 * ft * 0.3048, 0);
  camera.updateMatrixWorld(true);
  built.mesh.onBeforeRender(renderer, new THREE.Scene(), camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
  built.dispose();
  return { materials: [...found], twigs };
};
const materials = (ft: number): THREE.ShaderMaterial[] => drawn(ft).materials;

describe('the tuft under a topper: a trial behind the word tuft', () => {
  it('is a kept trial: off by itself, and switched on by its own name and by the word all', () => {
    expect(LOOK_TRIALS).toContain('tuft');
    expect(LOOK_WITH_ALL).toContain('tuft');
    expect(lookOn('tuft')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('tuft')).toBe(true);
    for (const word of LOOK_WITH_ALL) setLook(word, false);
    expect(lookOn('tuft')).toBe(false);
    setLook('fraser', false);
    setLook('lights', false);
  });

  it('with the word off draws the grown twigs and no other, and tells the drawing of no tuft', () => {
    setLook('fraser', true);
    setLook('whorl', true);
    setLook('lowseat', true);
    const found = materials(6);
    expect(found.length).toBeGreaterThan(0);
    for (const m of found) {
      expect((m.uniforms.uTuft!.value as THREE.Vector3).toArray()).toEqual([1e9, 1e9, 1e9]);
      expect((m.uniforms.uTuftRoom!.value as THREE.Vector2).toArray()).toEqual([0, 0]);
    }
  });

  it('with the word on tells the drawing where the tuft begins, after every grown twig', () => {
    for (const word of WORDS) setLook(word, true);
    for (const ft of [6, 7.5]) {
      const tree = growTree('fraser', ft, SEED);
      const tuft = tuftTwigs(tree);
      const found = materials(ft);
      expect(found.length).toBeGreaterThan(0);
      for (const m of found) {
        expect((m.uniforms.uTuft!.value as THREE.Vector3).toArray()).toEqual([tree.twigCount, tree.twigCount + tuft.bare, tree.twigCount + tuft.again]);
        expect((m.uniforms.uTuftRoom!.value as THREE.Vector2).toArray()).toEqual([S.clear, S.over]);
      }
    }
  });

  it('is a topper\'s: with none on the tree the same twigs are drawn in the same shade as with the word off, and with one the tuft as well', () => {
    setLook('fraser', true);
    setLook('whorl', true);
    setLook('lowseat', true);
    for (const ft of [6, 7.5]) {
      const tree = growTree('fraser', ft, SEED);
      const off = drawn(ft);
      const offSeat = drawn(ft, sleeveFoot(tree));
      expect(offSeat.twigs).toBe(off.twigs);
      setLook('tuft', true);
      const on = drawn(ft);
      const onSeat = drawn(ft, sleeveFoot(tree));
      const tuft = tuftTwigs(tree).twigs.length / TWIG_FLOATS;
      setLook('tuft', false);
      expect(on.twigs).toBe(off.twigs);
      expect(onSeat.twigs).toBe(off.twigs + tuft);
      // The grown twigs' places and their shade, as the drawing holds them: 16 numbers a twig.
      const held = (m: THREE.ShaderMaterial): Float32Array => (m.uniforms.tTwigs!.value as THREE.DataTexture).image.data as unknown as Float32Array;
      expect(Array.from(held(on.materials[0]!).subarray(0, tree.twigCount * 16))).toEqual(Array.from(held(off.materials[0]!).subarray(0, tree.twigCount * 16)));
    }
  });

  it('moves nothing of the growth, of the twigs the strand and the ornaments know, or of the strand', () => {
    setLook('fraser', true);
    setLook('lights', true);
    setLook('whorl', true);
    setLook('lowseat', true);
    for (const ft of [6, 7.5]) {
      const off = growTree('fraser', ft, SEED);
      const drawnOff = Array.from(drawnTwigs(off));
      const strandOff = Array.from(windStrand(off, 400, SEED).bulbs);
      const seatOff = topperSeat(off);
      setLook('tuft', true);
      const on = growTree('fraser', ft, SEED);
      expect([on.height, on.highest, on.lowest, on.reach, on.hangCount, on.twigCount, on.limbCount]).toEqual([off.height, off.highest, off.lowest, off.reach, off.hangCount, off.twigCount, off.limbCount]);
      expect(Array.from(on.twigs)).toEqual(Array.from(off.twigs));
      expect(Array.from(drawnTwigs(on))).toEqual(drawnOff);
      expect(Array.from(windStrand(on, 400, SEED).bulbs)).toEqual(strandOff);
      expect(strandOff.length).toBe(400 * BULB_FLOATS);
      // The seat is not moved, and it is one rule in both places.
      expect(topperSeat(on)).toBe(seatOff);
      expect(sleeveFoot(on)).toBe(seatOff);
      setLook('tuft', false);
    }
  });

  it('clothes the leader from the top whorl to the foot, rings the foot, and fills the whorl with shoots no longer than its own', () => {
    for (const word of WORDS) setLook(word, true);
    for (const ft of [6, 7.5]) {
      const tree = growTree('fraser', ft, SEED);
      const foot = sleeveFoot(tree);
      const { twigs, bare, again, tips } = tuftTwigs(tree);
      const count = twigs.length / TWIG_FLOATS;
      const at = (i: number) => {
        const o = i * TWIG_FLOATS;
        const length = twigs[o + 6]!;
        const end = [twigs[o]! + twigs[o + 3]! * length, twigs[o + 1]! + twigs[o + 4]! * length, twigs[o + 2]! + twigs[o + 5]! * length] as const;
        return { x: twigs[o]!, y: twigs[o + 1]!, z: twigs[o + 2]!, length, end, r: Math.hypot(twigs[o]!, twigs[o + 2]!), endR: Math.hypot(end[0], end[2]) };
      };
      // The whorl's own longest shoot, from the limbs.
      let own = 0;
      for (let i = 1; i < tree.limbCount; i += 1) {
        const o = i * LIMB_FLOATS;
        if (tree.limbs[o + 1]! < tree.highest - 1e-6 || Math.hypot(tree.limbs[o]!, tree.limbs[o + 2]!) > tree.limbs[6]! + 1e-6) continue;
        own = Math.max(own, Math.hypot(tree.limbs[o + 3]! - tree.limbs[o]!, tree.limbs[o + 4]! - tree.limbs[o + 1]!, tree.limbs[o + 5]! - tree.limbs[o + 2]!));
      }
      expect(own).toBeGreaterThan(0.1);
      // The gained shoots: two twigs each, end to end, whole, the second ending the shoot; none longer than the
      // whorl's own, none begun under the whorl, none ending over the foot.
      expect(bare).toBe(S.whorl.count * 2);
      expect(tips).toEqual(Array.from({ length: S.whorl.count }, (_, j) => j * 2 + 1));
      for (let j = 0; j < S.whorl.count; j += 1) {
        const a = at(j * 2);
        const b = at(j * 2 + 1);
        expect(Math.hypot(b.x - a.end[0], b.y - a.end[1], b.z - a.end[2])).toBeLessThan(1e-6);
        expect(a.length + b.length).toBeLessThan(own * S.whorl.long[1] + 1e-6);
        expect(a.length + b.length).toBeGreaterThan(own * S.whorl.long[0] * 0.6);
        expect(a.y).toBeGreaterThanOrEqual(tree.highest);
        expect(a.y).toBeLessThanOrEqual(tree.highest + (foot - tree.highest) * S.whorl.upTo + 1e-6);
        expect(b.end[1]).toBeLessThan(foot);
      }
      // The leader's clothing: one shoot every `every` metres from the whorl up, each in the leader's skin and
      // within the room a sleeve needs, so that the drawing cuts it at the foot.
      const skins = Math.ceil((foot - S.leader.long * 0.3 - tree.highest) / S.leader.every);
      expect(again - bare).toBe(skins + S.seat.count);
      let top = 0;
      for (let i = bare; i < bare + skins; i += 1) {
        const t = at(i);
        const skin = tree.limbs[6]! + (tree.limbs[7]! - tree.limbs[6]!) * (t.y / tree.height);
        expect(t.y).toBeCloseTo(tree.highest + (i - bare) * S.leader.every, 5);
        expect(t.r).toBeCloseTo(skin - S.leader.sunk, 5);
        expect(t.endR).toBeLessThan(S.clear);
        top = Math.max(top, t.end[1]);
      }
      // No stretch of the leader is left bare under the foot: the highest of them reaches it.
      expect(top).toBeGreaterThan(foot - 0.005);
      // The ring: each begins under the foot and ends no higher than it, outside the sleeve's room.
      for (let i = bare + skins; i < again; i += 1) {
        const t = at(i);
        expect(t.y).toBeLessThan(foot - S.seat.under + 1e-6);
        expect(t.end[1]).toBeLessThan(foot + 1e-6);
        expect(t.endR).toBeGreaterThan(S.clear);
        expect(t.length).toBe(Math.fround(S.seat.long));
      }
      // The rest are the whorl's twigs again, each in the very place of the one it repeats.
      const grown: number[] = [];
      for (let i = 0; i < tree.twigCount; i += 1) {
        const o = i * TWIG_FLOATS;
        if (tree.twigs[o + 1]! >= tree.highest - 1e-6 && tree.twigs[o]! * tree.twigs[o]! + tree.twigs[o + 2]! * tree.twigs[o + 2]! >= 1e-6 && tree.twigs[o + 6]! !== 0) grown.push(i);
      }
      expect(count - again).toBe(S.again * (bare + grown.length));
      expect(Array.from(twigs.subarray(again * TWIG_FLOATS, (again + bare) * TWIG_FLOATS))).toEqual(Array.from(twigs.subarray(0, bare * TWIG_FLOATS)));
      grown.forEach((g, k) => {
        expect(Array.from(twigs.subarray((again + bare + k) * TWIG_FLOATS, (again + bare + k + 1) * TWIG_FLOATS))).toEqual(Array.from(tree.twigs.subarray(g * TWIG_FLOATS, (g + 1) * TWIG_FLOATS)));
      });
      // Every twig is a unit way and a length.
      for (let i = 0; i < count; i += 1) {
        const o = i * TWIG_FLOATS;
        expect(Math.hypot(twigs[o + 3]!, twigs[o + 4]!, twigs[o + 5]!)).toBeCloseTo(1, 5);
        expect(twigs[o + 6]!).toBeGreaterThan(0);
      }
    }
  });

  it('is the same tuft whenever it is asked', () => {
    for (const word of WORDS) setLook(word, true);
    const tree = growTree('fraser', 6, SEED);
    expect(Array.from(tuftTwigs(tree).twigs)).toEqual(Array.from(tuftTwigs(growTree('fraser', 6, SEED)).twigs));
  });
});
