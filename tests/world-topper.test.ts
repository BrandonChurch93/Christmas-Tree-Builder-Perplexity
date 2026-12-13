import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { buildTree, topperSeat } from '../src/world/tree/build';
import { buildFraserTwigs, NO_TOPPER } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';
import { windStrand, BULB_FLOATS, WIRE_FLOATS } from '../src/world/lights/strand';

/** The foot of a topper's sleeve as the wood of a built tree's drawing holds it. */
function feet(group: THREE.Group): number[] {
  const out: number[] = [];
  group.traverse((o) => {
    const uniforms = ((o as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms;
    const foot = uniforms?.uTopperFoot?.value as number | THREE.Vector2 | undefined;
    if (foot === undefined) return;
    out.push(typeof foot === 'number' ? foot : foot.x);
  });
  return out;
}

describe('the seat a topper takes on the real fir', () => {
  it('hands nothing for a tree that is not the real fir, whatever the lights do', () => {
    const fir = growTree('fraser', 7.5, config.seed);
    expect(topperSeat(fir)).toBeNull();
    setLook('lights', true);
    expect(topperSeat(fir)).toBeNull();
    setLook('lights', false);
    setLook('fraser', true);
    expect(topperSeat(growTree('noble', 7.5, config.seed))).toBeNull();
    setLook('fraser', false);
  });

  it('stands over the real strand at both heights, one rule whichever strand is drawn, under the tree height', () => {
    const lay = lookSettings.lights.lay;
    setLook('fraser', true);
    for (const ft of [6, 7.5]) {
      const tree = growTree('fraser', ft, config.seed);
      const seat = topperSeat(tree)!;
      expect(seat).toBeCloseTo(tree.highest + (tree.height - tree.highest) * lay.top + lay.seat, 9);
      expect(seat).toBeLessThan(tree.height);
      // The lights' own word does not move it: no bulb moves when a topper comes.
      setLook('lights', true);
      expect(topperSeat(tree)).toBe(seat);
      // A whole bulb standing upright on the highest place of the strand ends under the seat, and so does the wire.
      const bulbLength = lookSettings.lights.micro.glass.length + lookSettings.lights.micro.socket.length;
      for (const count of [50, 400, 750]) {
        const strand = windStrand(tree, count, config.seed);
        expect(strand.standIn).toBe(false);
        for (let b = 0; b < strand.count; b += 1) expect(strand.bulbs[b * BULB_FLOATS + 1]! + bulbLength).toBeLessThan(seat);
        for (let i = 0; i < strand.wirePoints; i += 1) expect(strand.wire[i * WIRE_FLOATS + 1]!).toBeLessThan(seat);
      }
      setLook('lights', false);
      // Over the seat stands nothing but what begins on the trunk's line: no other shoot is left to cross a sleeve.
      for (let i = 0; i < tree.twigCount; i += 1) {
        const o = i * TWIG_FLOATS;
        const onLine = tree.twigs[o]! * tree.twigs[o]! + tree.twigs[o + 2]! * tree.twigs[o + 2]! < 1e-6;
        const top = Math.max(tree.twigs[o + 1]!, tree.twigs[o + 1]! + tree.twigs[o + 4]! * tree.twigs[o + 6]!);
        if (!onLine) expect(top).toBeLessThan(seat);
      }
    }
    setLook('fraser', false);
  });
});

describe('the foot of a topper told to a built tree', () => {
  it('is answered by the stand-in, which draws as before', () => {
    const tree = growTree('fraser', 7.5, config.seed);
    const built = buildTree(tree);
    const before = built.triangles;
    built.setTopperFoot(2.1);
    built.setTopperFoot(null);
    built.setTopperFoot();
    expect(built.triangles).toBe(before);
    expect(feet(built.group)).toEqual([]);
    built.dispose();
  });

  it('ends the leader of the real fir at that height in the drawing alone, and gives it back whole', () => {
    setLook('fraser', true);
    const tree = growTree('fraser', 7.5, config.seed);
    const twigs = Array.from(tree.twigs);
    const hangs = tree.hangCount;
    const built = buildTree(tree);
    const triangles = built.triangles;
    // With no call the leader is whole.
    const whole = feet(built.group);
    expect(whole.length).toBe(1);
    for (const foot of whole) expect(foot).toBe(NO_TOPPER);
    const seat = topperSeat(tree)!;
    built.setTopperFoot(seat);
    for (const foot of feet(built.group)) expect(foot).toBe(seat);
    // The tree is grown once, whole: its height, its shoots, its hang points and its cost do not know the topper.
    expect(tree.height).toBeCloseTo(7.5 * 0.3048, 9);
    expect(Array.from(tree.twigs)).toEqual(twigs);
    expect(tree.hangCount).toBe(hangs);
    expect(built.triangles).toBe(triangles);
    for (const nothing of [null, undefined, Number.NaN]) {
      built.setTopperFoot(seat);
      built.setTopperFoot(nothing);
      for (const foot of feet(built.group)) expect(foot).toBe(NO_TOPPER);
    }
    built.dispose();
    // The twigs hold the same height: a twig that begins on the trunk's line ends there, and its needles with it.
    const real = buildFraserTwigs(tree, lookSettings.fraser.modelSeed);
    expect(real.topperFoot()).toBe(NO_TOPPER);
    real.setTopperFoot(seat);
    expect(real.topperFoot()).toBe(seat);
    real.setTopperFoot(null);
    expect(real.topperFoot()).toBe(NO_TOPPER);
    real.dispose();
    setLook('fraser', false);
  });
});
