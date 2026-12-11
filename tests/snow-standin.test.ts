import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import config from '../config/showcase.json';
import { growTree, reachAt, TWIG_FLOATS, type GrownTree } from '../src/world/tree/grow';
import {
  buildStandInSnow, SNOW_CAP_CORNERS, SNOW_CAP_TRIANGLES, SNOW_HOLD_LEAST, SNOW_RIM_ABOVE, snowGeometry, snowTwigs, STANDIN_SNOW, STANDIN_SNOW_COLOUR,
} from '../src/world/tree/snow-standin';

const SEED = config.seed;
const LEVELS = config.catalogue.snow.map((s) => s.id);
const trees = (): GrownTree[] => config.catalogue.species.flatMap((s) => config.catalogue.heightsFt.map((h) => growTree(s.id, h, SEED)));

type V3 = [number, number, number];
/** The five corners of each cap, with the twig it sits on. */
function caps(tree: GrownTree, level: string): { twig: number; corners: V3[] }[] {
  const at = snowGeometry(tree, level).getAttribute('position').array;
  return snowTwigs(tree, level).map((twig, k) => ({
    twig,
    corners: Array.from({ length: SNOW_CAP_CORNERS }, (_, v) => {
      const q = (k * SNOW_CAP_CORNERS + v) * 3;
      return [at[q]!, at[q + 1]!, at[q + 2]!] as V3;
    }),
  }));
}
/** A point's offset from the line its twig lies on, and how far along the twig it stands (0 the base, 1 the tip). */
function fromTwig(tree: GrownTree, twig: number, p: V3): { off: V3; along: number } {
  const o = twig * TWIG_FLOATS;
  const rel: V3 = [p[0] - tree.twigs[o]!, p[1] - tree.twigs[o + 1]!, p[2] - tree.twigs[o + 2]!];
  const dir: V3 = [tree.twigs[o + 3]!, tree.twigs[o + 4]!, tree.twigs[o + 5]!];
  const t = rel[0] * dir[0] + rel[1] * dir[1] + rel[2] * dir[2];
  return { off: [rel[0] - dir[0] * t, rel[1] - dir[1] * t, rel[2] - dir[2] * t], along: t / tree.twigs[o + 6]! };
}
const far = (a: V3, b: V3): number => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

describe('the stand-in snow', () => {
  it('knows every snow level of the catalogue and lays none where the level says none', () => {
    expect(LEVELS).toEqual(['none', 'light', 'heavy']);
    for (const id of LEVELS) expect(id in STANDIN_SNOW, id).toBe(true);
    expect(STANDIN_SNOW.none).toBeNull();
    const tree = growTree('fraser', 7.5, SEED);
    expect(snowTwigs(tree, 'none')).toEqual([]);
    expect(buildStandInSnow(tree, 'none')).toBeNull();
    expect(snowGeometry(tree, 'none').index!.count).toBe(0);
    // A name the catalogue does not know lays none either.
    expect(snowTwigs(tree, 'blizzard')).toEqual([]);
    expect(buildStandInSnow(tree, 'blizzard')).toBeNull();
  });

  it('caps more twigs for Heavy than for Light on every tree, and says it is a stand-in', () => {
    for (const tree of trees()) {
      const name = `${tree.species} ${tree.heightFt}`;
      const light = snowTwigs(tree, 'light');
      const heavy = snowTwigs(tree, 'heavy');
      expect(light.length, name).toBeGreaterThan(tree.twigCount * 0.05);
      expect(heavy.length, name).toBeGreaterThan(light.length * 1.5);
      expect(heavy.length, name).toBeLessThanOrEqual(tree.twigCount);
      // Every twig light snow caps, heavy snow caps too, and no twig is capped twice.
      const all = new Set(heavy);
      expect(all.size, name).toBe(heavy.length);
      expect(light.every((i) => all.has(i)), name).toBe(true);
      for (const [level, twigs] of [['light', light], ['heavy', heavy]] as const) {
        const built = buildStandInSnow(tree, level)!;
        expect(built.count, name).toBe(twigs.length);
        expect(built.triangles, name).toBe(twigs.length * SNOW_CAP_TRIANGLES);
        expect(built.meshes).toBe(1);
        expect(built.group.userData.standIn).toBe(true);
        expect(built.group.userData.part).toBe('snow');
        expect(built.group.userData.snow).toBe(level);
        let meshes = 0;
        built.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes += 1; });
        expect(meshes).toBe(1);
        built.dispose();
      }
    }
  });

  it('sits on the upper side of its twig, on twigs that lie level enough to hold it', () => {
    for (const tree of trees()) {
      for (const level of ['light', 'heavy']) {
        const rule = STANDIN_SNOW[level]!;
        for (const { twig, corners } of caps(tree, level)) {
          const o = twig * TWIG_FLOATS;
          const dy = tree.twigs[o + 4]!;
          expect(Math.sqrt(1 - dy * dy)).toBeGreaterThanOrEqual(SNOW_HOLD_LEAST - 1e-6);
          const len = tree.twigs[o + 6]!;
          const where = corners.map((c) => fromTwig(tree, twig, c));
          // No corner lies under the twig, and every corner stands clear of the twig's own blade.
          for (const w of where) {
            expect(w.off[1]).toBeGreaterThan(0);
            expect(w.along).toBeGreaterThanOrEqual(rule.from - 1e-4);
            expect(w.along).toBeLessThanOrEqual(1 + 1e-4);
          }
          // It runs from where the level says to the twig's tip.
          expect(where[0]!.along).toBeCloseTo(rule.from, 3);
          expect(where[3]!.along).toBeCloseTo(1, 3);
          // The ridge is its highest corner, over the twig's own line.
          const ridge = where[4]!;
          const rise = Math.sqrt(ridge.off[0] ** 2 + ridge.off[1] ** 2 + ridge.off[2] ** 2);
          expect(rise).toBeCloseTo(SNOW_RIM_ABOVE + len * rule.deep, 4);
          for (const v of [0, 1, 2, 3]) expect(ridge.off[1]).toBeGreaterThan(where[v]!.off[1]);
        }
      }
    }
  });

  it('is fuller for Heavy than for Light on the same twig', () => {
    const tree = growTree('spruce', 7.5, SEED);
    const light = new Map(caps(tree, 'light').map((c) => [c.twig, c.corners]));
    let compared = 0;
    for (const { twig, corners } of caps(tree, 'heavy')) {
      const thin = light.get(twig);
      if (!thin) continue;
      compared += 1;
      // Wider and longer by at least a quarter, and its ridge at least half as high again.
      expect(far(corners[1]!, corners[2]!)).toBeGreaterThan(far(thin[1]!, thin[2]!) * 1.25);
      expect(far(corners[0]!, corners[3]!)).toBeGreaterThan(far(thin[0]!, thin[3]!) * 1.25);
      expect(fromTwig(tree, twig, corners[4]!).off[1]).toBeGreaterThan(fromTwig(tree, twig, thin[4]!).off[1] * 1.5);
    }
    expect(compared).toBe(light.size);
    expect(compared).toBeGreaterThan(100);
  });

  it('stays inside the size of the tree it lies on', () => {
    for (const tree of trees()) {
      const g = snowGeometry(tree, 'heavy');
      for (const v of g.getAttribute('position').array) expect(Number.isFinite(v)).toBe(true);
      g.computeBoundingBox();
      const box = g.boundingBox!;
      expect(box.min.y).toBeGreaterThanOrEqual(-0.001);
      expect(box.max.y).toBeLessThan(tree.height + 0.14);
      expect(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z)).toBeLessThan(tree.reach + 0.22);
      const n = g.getAttribute('normal').array;
      for (let i = 0; i < n.length; i += 3) expect(Math.sqrt(n[i]! ** 2 + n[i + 1]! ** 2 + n[i + 2]! ** 2)).toBeCloseTo(1, 4);
      const c = g.getAttribute('color').array;
      for (const shade of c) {
        expect(shade).toBeGreaterThan(0.5);
        expect(shade).toBeLessThanOrEqual(1);
      }
    }
  });

  it('lays no snow on a twig that stands on end', () => {
    for (const tree of trees()) {
      const name = `${tree.species} ${tree.heightFt}`;
      const capped = snowTwigs(tree, 'heavy');
      for (const i of [capped[0]!, capped[capped.length >> 1]!, capped[capped.length - 1]!]) {
        // The same twig stood straight up under its own tip, and nothing else changed: its tip is as open to the sky as before.
        const o = i * TWIG_FLOATS;
        const len = tree.twigs[o + 6]!;
        const tip: V3 = [tree.twigs[o]! + tree.twigs[o + 3]! * len, tree.twigs[o + 1]! + tree.twigs[o + 4]! * len, tree.twigs[o + 2]! + tree.twigs[o + 5]! * len];
        const twigs = tree.twigs.slice();
        twigs[o] = tip[0];
        twigs[o + 1] = tip[1] - len;
        twigs[o + 2] = tip[2];
        twigs[o + 3] = 0;
        twigs[o + 4] = 1;
        twigs[o + 5] = 0;
        const stood = { ...tree, twigs } as GrownTree;
        const after = snowTwigs(stood, 'heavy');
        expect(after.includes(i), `${name} twig ${i}`).toBe(false);
        expect(after.length, `${name} twig ${i}`).toBe(capped.length - 1);
      }
    }
  });

  it('leaves the twigs deep in the crown bare', () => {
    let deepAndBare = 0;
    for (const tree of trees()) {
      for (const level of ['light', 'heavy']) {
        const rule = STANDIN_SNOW[level]!;
        const capped = new Set(snowTwigs(tree, level));
        // How far out the tip of a twig lies, as a share of the outline's reach at its height: the least of the capped ones.
        let least = Infinity;
        for (let i = 0; i < tree.twigCount; i += 1) {
          const o = i * TWIG_FLOATS;
          const len = tree.twigs[o + 6]!;
          const x = tree.twigs[o]! + tree.twigs[o + 3]! * len;
          const y = tree.twigs[o + 1]! + tree.twigs[o + 4]! * len;
          const z = tree.twigs[o + 2]! + tree.twigs[o + 5]! * len;
          const out = Math.sqrt(x * x + z * z) / Math.max(0.08, reachAt(tree, y));
          if (capped.has(i)) least = Math.min(least, out);
          else if (out < rule.open) deepAndBare += 1;
        }
        expect(least, `${tree.species} ${tree.heightFt} ${level}`).toBeGreaterThanOrEqual(rule.open);
      }
    }
    // The rule has something to leave bare: there are twigs that deep.
    expect(deepAndBare).toBeGreaterThan(0);
  });

  it('lays the same snow twice, and takes the level it is drawn at', () => {
    const a = snowGeometry(growTree('noble', 6, SEED), 'light');
    const b = snowGeometry(growTree('noble', 6, SEED), 'light');
    expect(Array.from(b.getAttribute('position').array)).toEqual(Array.from(a.getAttribute('position').array));
    expect(Array.from(b.getAttribute('color').array)).toEqual(Array.from(a.getAttribute('color').array));
    const built = buildStandInSnow(growTree('noble', 6, SEED), 'heavy')!;
    const material = (built.group.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    expect(material.color.getHex()).toBe(STANDIN_SNOW_COLOUR);
    built.setLevel(0.5);
    const half = material.color.r;
    built.setLevel(1);
    expect(half).toBeCloseTo(material.color.r / 2, 6);
    built.setLevel(0);
    expect(material.color.getHex()).toBe(0);
    built.dispose();
  });
});
