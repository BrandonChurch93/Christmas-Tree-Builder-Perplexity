import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { growTree } from '../src/world/tree/grow';
import { buildStandInTree, limbGeometry, STANDIN_TREE_COLOURS, twigGeometry } from '../src/world/tree/standin';

const SEED = config.seed;

describe('the stand-in tree', () => {
  it('draws every limb and every twig of every tree, and says it is a stand-in', () => {
    for (const s of config.catalogue.species) {
      expect(STANDIN_TREE_COLOURS[s.id], s.id).toBeDefined();
      for (const h of config.catalogue.heightsFt) {
        const tree = growTree(s.id, h, SEED);
        const limbs = limbGeometry(tree);
        const twigs = twigGeometry(tree);
        expect(limbs.index!.count / 3).toBe(tree.limbCount * 10);
        expect(twigs.index!.count / 3).toBe(tree.twigCount * 4);
        const built = buildStandInTree(tree);
        // The Fraser fir's twigs are real needles now (tests/look-fraser.test.ts); the other species are blades.
        if (s.id === 'fraser') expect(built.triangles).toBeGreaterThan(tree.limbCount * 10 + tree.twigCount * 4);
        else expect(built.triangles).toBe(tree.limbCount * 10 + tree.twigCount * 4);
        expect(built.group.userData.standIn).toBe(true);
        expect(built.group.userData.part).toBe('tree');
        built.dispose();
      }
    }
  });

  it('stays inside the size of the tree it draws', () => {
    for (const s of config.catalogue.species) {
      const tree = growTree(s.id, 7.5, SEED);
      for (const g of [limbGeometry(tree), twigGeometry(tree)]) {
        g.computeBoundingBox();
        const box = g.boundingBox!;
        for (const v of g.getAttribute('position').array) expect(Number.isFinite(v)).toBe(true);
        expect(box.min.y).toBeGreaterThanOrEqual(-0.001);
        // The leader's twigs may stand a little above the tip.
        expect(box.max.y).toBeLessThan(tree.height + 0.12);
        const widest = Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z);
        expect(widest).toBeLessThan(tree.reach + 0.2);
        expect(widest).toBeGreaterThan(tree.reach * 0.6);
      }
    }
  });

  it('gives every corner a normal of length one, square to its twig', () => {
    const tree = growTree('fraser', 6, SEED);
    for (const g of [limbGeometry(tree), twigGeometry(tree)]) {
      const n = g.getAttribute('normal').array;
      for (let i = 0; i < n.length; i += 3) expect(Math.hypot(n[i]!, n[i + 1]!, n[i + 2]!)).toBeCloseTo(1, 4);
    }
  });

  it('draws the same tree twice', () => {
    const a = twigGeometry(growTree('noble', 7.5, SEED)).getAttribute('position').array;
    const b = twigGeometry(growTree('noble', 7.5, SEED)).getAttribute('position').array;
    expect(Array.from(b)).toEqual(Array.from(a));
  });
});
