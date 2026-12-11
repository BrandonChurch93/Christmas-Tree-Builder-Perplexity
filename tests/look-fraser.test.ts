import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookFromAddress, lookSettings, setLook } from '../src/core/lookSettings';
import { drawnTwigs, sortTwigs, twigLevel, buildFraserTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';
import { buildTree } from '../src/world/tree/build';
import { buildStandInTree } from '../src/world/tree/standin';
import { KIND_BUD, KIND_FLAT_NEEDLE, KIND_NEEDLE, KIND_STEM, makeTwig } from '../src/world/tree/twig';

const F = lookSettings.fraser;

describe('the switch for the real Fraser fir', () => {
  it('is off until it is asked for, and the address of the page asks for it by name, in a list, or with all', () => {
    expect(F.real).toBe(false);
    lookFromAddress('?scene=blockout');
    expect(F.real).toBe(false);
    lookFromAddress('?look=other');
    expect(F.real).toBe(false);
    lookFromAddress('?look=other,fraser');
    expect(F.real).toBe(true);
    setLook('fraser', false);
    lookFromAddress('?look=all');
    expect(F.real).toBe(true);
    setLook('fraser', false);
    expect(F.real).toBe(false);
  });

  it('draws the stand-in blades while off and the real needles while on, behind the same call', () => {
    const tree = growTree('fraser', 7.5, config.seed);
    const off = buildTree(tree);
    const plain = buildStandInTree(tree);
    expect(off.triangles).toBe(plain.triangles);
    plain.dispose();
    setLook('fraser', true);
    const on = buildTree(tree);
    setLook('fraser', false);
    expect(off.group.getObjectByName('fraser twigs')).toBeUndefined();
    expect(on.group.getObjectByName('fraser twigs')).toBeDefined();
    expect(on.triangles).toBeGreaterThan(off.triangles);
    expect(on.group.children.length).toBe(off.group.children.length);
    off.dispose();
    on.dispose();
  });
});

describe('the Fraser fir twig model', () => {
  it('makes the same twig twice, and a different twig for each variant', () => {
    const a = makeTwig(0, 0, F.modelSeed);
    const b = makeTwig(0, 0, F.modelSeed);
    expect(Array.from(b.position)).toEqual(Array.from(a.position));
    expect(Array.from(makeTwig(0, 1, F.modelSeed).position.subarray(0, 600))).not.toEqual(Array.from(a.position.subarray(0, 600)));
  });

  it('has real needles of the species at the full level: 12 to 25 mm long, about 2 mm wide', () => {
    const t = makeTwig(0, 0, F.modelSeed);
    expect(t.needles).toBeGreaterThan(100);
    expect(F.needleLength[0]).toBeGreaterThanOrEqual(0.012);
    expect(F.needleLength[1]).toBeLessThanOrEqual(0.025);
    // Every corner is a finite number, every normal and axis has length one, and the twig stays near its shoot.
    for (let i = 0; i < t.position.length; i += 3) {
      const r = Math.hypot(t.position[i]!, t.position[i + 1]!, t.position[i + 2]!);
      expect(r).toBeLessThan(F.shootLength + F.needleLength[1] * 2);
      expect(Math.hypot(t.normal[i]!, t.normal[i + 1]!, t.normal[i + 2]!)).toBeCloseTo(1, 3);
      expect(Math.hypot(t.axis[i]!, t.axis[i + 1]!, t.axis[i + 2]!)).toBeCloseTo(1, 3);
    }
    const kinds = new Set(Array.from(t.kind));
    expect([...kinds].sort()).toEqual([KIND_NEEDLE, KIND_STEM, KIND_BUD]);
    // A closed needle has a top, an underside and edges.
    const sides = new Set<number>();
    for (let i = 0; i < t.kind.length; i += 1) if (t.kind[i] === KIND_NEEDLE) sides.add(t.needle[i * 4 + 2]!);
    expect([...sides].sort()).toEqual([-1, 0, 1]);
  });

  it('gets lighter level by level, each a make of the same twig', () => {
    const [full, mid, far] = [makeTwig(0, 0, F.modelSeed), makeTwig(1, 0, F.modelSeed), makeTwig(2, 0, F.modelSeed)];
    expect(mid.triangles).toBeLessThan(full.triangles / 8);
    expect(far.triangles).toBeLessThan(mid.triangles / 6);
    expect(Array.from(mid.kind)).toContain(KIND_FLAT_NEEDLE);
    expect(far.needles).toBeGreaterThan(10);
    for (const m of [full, mid, far]) {
      let top = 0;
      for (const i of m.index) top = Math.max(top, i);
      expect(top).toBe(m.position.length / 3 - 1);
    }
  });
});

describe('the Fraser fir twigs on a tree', () => {
  // The real fir: grown with the switch on, as the page grows it when the real twigs are drawn.
  setLook('fraser', true);
  const tree = growTree('fraser', 7.5, config.seed);
  setLook('fraser', false);
  const twigs = drawnTwigs(tree);
  const count = twigs.length / TWIG_FLOATS;

  it('draws every grown twig first and unchanged, and fills beside each', () => {
    expect(count).toBe(tree.twigCount * (1 + F.fill.length));
    expect(Array.from(twigs.subarray(0, tree.twigCount * TWIG_FLOATS))).toEqual(Array.from(tree.twigs.subarray(0, tree.twigCount * TWIG_FLOATS)));
    for (let i = 0; i < count; i += 1) {
      const o = i * TWIG_FLOATS;
      expect(Math.hypot(twigs[o + 3]!, twigs[o + 4]!, twigs[o + 5]!)).toBeCloseTo(1, 4);
      expect(twigs[o + 6]!).toBeGreaterThan(0.008);
    }
  });

  it('sorts twigs by the size of a needle on screen, the same way every time, inside its limits', () => {
    expect(twigLevel(F.fullAbovePx)).toBe(0);
    expect(twigLevel(F.midAbovePx)).toBe(1);
    expect(twigLevel(F.midAbovePx * 0.99)).toBe(2);
    const near = sortTwigs(twigs, count, [0.2, 1.2, 0.7], 2000, new Uint8Array(count));
    const again = sortTwigs(twigs, count, [0.2, 1.2, 0.7], 2000, new Uint8Array(count));
    expect(Array.from(again)).toEqual(Array.from(near));
    const tally = [0, 0, 0];
    for (const l of near) tally[l]! += 1;
    expect(tally[0]).toBeGreaterThan(0);
    expect(tally[0]).toBeLessThanOrEqual(F.fullMost);
    expect(tally[0]! + tally[1]!).toBeLessThanOrEqual(F.midMost);
    const far = sortTwigs(twigs, count, [0, 1.2, 9], 1000, new Uint8Array(count));
    expect(far.every((l) => l === 2)).toBe(true);
  });

  it('caps the close levels by distance and by the detail a quality level asks', () => {
    // A huge needle on screen, as a long lens gives: size alone would make every twig full.
    const eye: [number, number, number] = [0.2, 1.2, 0.7];
    const long = sortTwigs(twigs, count, eye, 1e6, new Uint8Array(count));
    for (let i = 0; i < count; i += 1) {
      const d = Math.hypot(twigs[i * 7]! - eye[0], twigs[i * 7 + 1]! - eye[1], twigs[i * 7 + 2]! - eye[2]);
      if (d > F.midWithin) expect(long[i]).toBe(2);
      else if (d > F.fullWithin) expect(long[i]).toBeGreaterThanOrEqual(1);
    }
    const tallyOf = (levels: Uint8Array) => {
      const t = [0, 0, 0];
      for (const l of levels) t[l]! += 1;
      return t;
    };
    const best = tallyOf(long);
    const least = tallyOf(sortTwigs(twigs, count, eye, 1e6, new Uint8Array(count), 0));
    expect(least[0]).toBeLessThanOrEqual(Math.round(F.fullMost * F.detailLeast));
    expect(least[0]! + least[1]!).toBeLessThanOrEqual(Math.round(F.midMost * F.detailLeast));
    expect(least[0]! + least[1]!).toBeLessThan(best[0]! + best[1]!);
  });

  it('keeps the tree inside every quality level when all its twigs are far, and a close frame near three wide ones', () => {
    const built = buildFraserTwigs(tree, F.modelSeed);
    expect(built.trianglesFar).toBeLessThan(config.levels.low.maxTriangles * 0.7);
    const most = F.fullMost * built.perTwig[0] + (F.midMost - F.fullMost) * built.perTwig[1] + (count - F.midMost) * built.perTwig[2];
    expect(most).toBeLessThan(config.levels.high.maxTriangles * 0.85);
    // The cost of the closest frame there can be, beside the whole tree far away.
    expect(most / built.trianglesFar).toBeLessThan(3.2);
    built.dispose();
  });
});
