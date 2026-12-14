import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { hypot } from '../src/core/exact';
import { LOOK_WITH_ALL, lookFromAddress, lookSettings, setLook } from '../src/core/lookSettings';
import { drawnTwigs, limbTips, sortTwigs, twigLevel, buildFraserTwigs } from '../src/world/tree/fraser';
import { growTree, reachAt, TWIG_FLOATS } from '../src/world/tree/grow';
import { crownShade } from '../src/world/tree/shade';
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
    for (const word of LOOK_WITH_ALL) setLook(word, false);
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
  // The real fir with even side shoots: grown with the switch on, the forks asked off by name.
  setLook('fraser', true);
  const tree = growTree('fraser', 7.5, config.seed, false);
  const forkedTree = growTree('fraser', 7.5, config.seed, true);
  const floors = ([[6, 266], [7.5, 405]] as const).map(([feet, floor]) => ({ feet, floor, even: growTree('fraser', feet, config.seed, false).hangCount, forked: growTree('fraser', feet, config.seed, true).hangCount }));
  setLook('fraser', false);
  const twigs = drawnTwigs(tree, false);
  const count = twigs.length / TWIG_FLOATS;

  it('with forks on draws every grown twig first and unchanged, and adds none beside it', () => {
    const drawn = drawnTwigs(forkedTree, true);
    expect(drawn.length / TWIG_FLOATS).toBe(forkedTree.twigCount);
    expect(Array.from(drawn)).toEqual(Array.from(forkedTree.twigs.subarray(0, forkedTree.twigCount * TWIG_FLOATS)));
    for (let o = 0; o < drawn.length; o += TWIG_FLOATS) {
      expect(Math.hypot(drawn[o + 3]!, drawn[o + 4]!, drawn[o + 5]!)).toBeCloseTo(1, 4);
      expect(drawn[o + 6]!).toBeGreaterThan(0.008);
    }
  });

  it('keeps the hang point floors with forks on and with forks off: 266 at 6 ft, 405 at 7.5 ft', () => {
    for (const f of floors) {
      console.log('@floors', f.feet, 'forked', f.forked, 'even', f.even, 'floor', f.floor);
      expect(f.forked, `forked ${f.feet} ft`).toBeGreaterThanOrEqual(f.floor);
      expect(f.even, `even ${f.feet} ft`).toBeGreaterThanOrEqual(f.floor);
    }
  });

  it('draws every grown twig first and unchanged, and fills beside each', () => {
    expect(count).toBe(tree.twigCount * (1 + F.fill.length));
    expect(Array.from(twigs.subarray(0, tree.twigCount * TWIG_FLOATS))).toEqual(Array.from(tree.twigs.subarray(0, tree.twigCount * TWIG_FLOATS)));
    for (let i = 0; i < count; i += 1) {
      const o = i * TWIG_FLOATS;
      expect(Math.hypot(twigs[o + 3]!, twigs[o + 4]!, twigs[o + 5]!)).toBeCloseTo(1, 4);
      // A spray deep inside the crown has no length: a fir is bare inside, and such a spray is never drawn.
      if (twigs[o + 6]! !== 0) expect(twigs[o + 6]!).toBeGreaterThan(0.008);
      else expect(sortTwigs(twigs, count, [0, 1, 3], 2000, new Uint8Array(count))[i]).toBe(4);
    }
  });

  it('sorts twigs by the size of a needle on screen, the same way every time, inside its limits', () => {
    expect(twigLevel(F.fullAbovePx)).toBe(0);
    expect(twigLevel(F.midAbovePx)).toBe(1);
    expect(twigLevel(F.midAbovePx * 0.99)).toBe(3);
    // A card only where a needle is finer than about a pixel.
    expect(twigLevel(F.cardBelowPx)).toBe(3);
    expect(twigLevel(F.cardBelowPx * 0.99)).toBe(2);
    expect(F.cardBelowPx).toBeLessThan(1.5);
    const near = sortTwigs(twigs, count, [0.2, 1.2, 0.7], 2000, new Uint8Array(count));
    const again = sortTwigs(twigs, count, [0.2, 1.2, 0.7], 2000, new Uint8Array(count));
    expect(Array.from(again)).toEqual(Array.from(near));
    const tally = [0, 0, 0, 0, 0];
    for (const l of near) tally[l]! += 1;
    expect(tally[0]).toBeGreaterThan(0);
    expect(tally[0]).toBeLessThanOrEqual(F.fullMost);
    expect(tally[0]! + tally[1]!).toBeLessThanOrEqual(F.midMost);
    expect(tally[3]).toBeLessThanOrEqual(F.thinMost);
    const far = sortTwigs(twigs, count, [0, 1.2, 9], 1000, new Uint8Array(count));
    // Far away every twig is a card, but for the sprays of no length, which are never drawn.
    expect(far.every((l, i) => (twigs[i * 7 + 6]! === 0 ? l === 4 : l === 2))).toBe(true);
  });

  it('finds the same tips, to the byte, as every twig held against every other (decision (187))', () => {
    // The old way, kept here as the measure: each grown twig against every other, stopping at the first hit.
    const oldWay = (grown: { twigCount: number }, list: Float32Array): Uint8Array => {
      const n = grown.twigCount;
      const tips = new Uint8Array(list.length / TWIG_FLOATS);
      const within = F.tipWithin * F.tipWithin;
      for (let i = 0; i < n; i += 1) {
        const o = i * TWIG_FLOATS;
        const x = list[o]!;
        const y = list[o + 1]!;
        const z = list[o + 2]!;
        const r = hypot(x, z) || 1;
        let last = 1;
        for (let j = 0; j < n && last === 1; j += 1) {
          if (j === i) continue;
          const q = j * TWIG_FLOATS;
          const dx = list[q]! - x;
          const dy = list[q + 1]! - y;
          const dz = list[q + 2]! - z;
          if (dx * dx + dy * dy + dz * dz < within && (dx * x + dz * z) / r > F.tipAhead) last = 0;
        }
        tips[i] = last;
      }
      return tips;
    };
    // Both heights; the real fir with even side shoots, and the fir as the word `all` draws it (the forks and the
    // kept list), which is the list the page builds: some thousands of grown twigs.
    setLook('fraser', true);
    try {
      for (const heightFt of [6, 7.5]) {
        const even = growTree('fraser', heightFt, config.seed, false);
        const evenTwigs = drawnTwigs(even, false);
        expect(Buffer.from(limbTips(even, evenTwigs)).equals(Buffer.from(oldWay(even, evenTwigs)))).toBe(true);
        for (const word of LOOK_WITH_ALL) setLook(word, true);
        try {
          const whole = growTree('fraser', heightFt, config.seed);
          const wholeTwigs = drawnTwigs(whole);
          const now = limbTips(whole, wholeTwigs);
          expect(whole.twigCount).toBeGreaterThan(4000);
          expect(now.length).toBe(wholeTwigs.length / TWIG_FLOATS);
          expect(Buffer.from(now).equals(Buffer.from(oldWay(whole, wholeTwigs)))).toBe(true);
          let tips = 0;
          for (const t of now) tips += t;
          expect(tips).toBeGreaterThan(40);
          expect(tips).toBeLessThan(whole.twigCount / 3);
        } finally {
          for (const word of LOOK_WITH_ALL) setLook(word, false);
        }
      }
    } finally {
      setLook('fraser', false);
    }
    // A list with no grown twig, and one twig alone: nothing to hold it against, so it is a tip.
    expect(limbTips({ twigCount: 0 } as never, new Float32Array(0)).length).toBe(0);
    expect(Array.from(limbTips({ twigCount: 1 } as never, new Float32Array([0.3, 1, 0.2, 1, 0, 0, 0.05])))).toEqual([1]);
  });

  it('keeps the crown\'s shade with the grown tree, equal to the byte to a fresh one (decision (187), point 3)', () => {
    const bytes = (t: { image: { data: unknown } }): Buffer => Buffer.from(t.image.data as Uint8Array);
    const fresh = (grown: Float32Array, light: typeof lookSettings.roomLight.living) => crownShade(grown, light.lights.map((l) => l.at));
    const living = lookSettings.roomLight.living;
    // Another light: the same four lamps, one of them stood elsewhere.
    const other = { ...living, lights: living.lights.map((l, i) => (i === 0 ? { ...l, at: [l.at[0] + 0.5, l.at[1], l.at[2]] as [number, number, number] } : l)) } as unknown as typeof living;
    setLook('fraser', true);
    for (const word of LOOK_WITH_ALL) setLook(word, true);
    const S = F.shade as { block: number };
    const block = S.block;
    try {
      for (const heightFt of [6, 7.5]) {
        const grown = growTree('fraser', heightFt, config.seed);
        const cast = drawnTwigs(grown);
        const want = fresh(cast, living);
        // The first drawing works the shade out; the second takes the kept one: the very same numbers, not a copy.
        const first = buildFraserTwigs(grown, config.seed);
        const second = buildFraserTwigs(grown, config.seed);
        expect(second.shade.lit.image.data).toBe(first.shade.lit.image.data);
        expect(second.shade.sky.image.data).toBe(first.shade.sky.image.data);
        for (const built of [first, second]) {
          expect(bytes(built.shade.lit).equals(Buffer.from(want.lit))).toBe(true);
          expect(bytes(built.shade.sky).equals(Buffer.from(want.sky))).toBe(true);
          expect(built.shade.min.toArray()).toEqual([...want.min]);
          expect(built.shade.size.toArray()).toEqual([want.nx * want.cell, want.ny * want.cell, want.nz * want.cell]);
        }
        if (heightFt !== 6) {
          for (const built of [first, second]) built.dispose();
          continue;
        }
        // Another light, another rule, other twigs: none takes the kept shade, and each is equal to a fresh one.
        const lit = buildFraserTwigs(grown, config.seed, other);
        expect(lit.shade.lit.image.data).not.toBe(first.shade.lit.image.data);
        expect(bytes(lit.shade.lit).equals(Buffer.from(fresh(cast, other).lit))).toBe(true);
        expect(bytes(lit.shade.lit).equals(Buffer.from(want.lit))).toBe(false);
        S.block = block * 1.5;
        const ruled = buildFraserTwigs(grown, config.seed, other);
        expect(bytes(ruled.shade.lit).equals(Buffer.from(fresh(cast, other).lit))).toBe(true);
        expect(bytes(ruled.shade.lit).equals(bytes(lit.shade.lit))).toBe(false);
        S.block = block;
        const even = buildFraserTwigs(grown, config.seed, living, false);
        const evenWant = fresh(drawnTwigs(grown, false), living);
        expect(bytes(even.shade.lit).equals(Buffer.from(evenWant.lit))).toBe(true);
        expect(bytes(even.shade.sky).equals(Buffer.from(evenWant.sky))).toBe(true);
        // And back: the first light and twigs again are worked out afresh (one shade is kept, the last), the same to the byte.
        const back = buildFraserTwigs(grown, config.seed);
        expect(bytes(back.shade.lit).equals(Buffer.from(want.lit))).toBe(true);
        expect(bytes(back.shade.sky).equals(Buffer.from(want.sky))).toBe(true);
        for (const built of [first, second, lit, ruled, even, back]) built.dispose();
      }
    } finally {
      S.block = block;
      for (const word of LOOK_WITH_ALL) setLook(word, false);
      setLook('fraser', false);
    }
  });

  it('draws real needles near the lens, nearest first, and a card only past the caps', () => {
    // A huge needle on screen, as a long lens gives: size alone would make every twig full.
    const eye: [number, number, number] = [0.2, 1.2, 0.7];
    const long = sortTwigs(twigs, count, eye, 1e6, new Uint8Array(count));
    const far = (i: number): number => {
      const half = twigs[i * 7 + 6]! / 2;
      return Math.hypot(twigs[i * 7]! + twigs[i * 7 + 3]! * half - eye[0], twigs[i * 7 + 1]! + twigs[i * 7 + 4]! * half - eye[1], twigs[i * 7 + 2]! + twigs[i * 7 + 5]! * half - eye[2]);
    };
    // No card is nearer the lens than a twig of real needles, and no thin twig nearer than a full one.
    let nearestCard = Infinity;
    let farthestNeedles = 0;
    for (let i = 0; i < count; i += 1) {
      if (long[i] === 2) nearestCard = Math.min(nearestCard, far(i));
      else if (long[i] !== 4) farthestNeedles = Math.max(farthestNeedles, far(i));
    }
    expect(nearestCard).toBeGreaterThanOrEqual(farthestNeedles);
    const tallyOf = (levels: Uint8Array) => {
      const t = [0, 0, 0, 0, 0];
      for (const l of levels) t[l]! += 1;
      return t;
    };
    const best = tallyOf(long);
    expect(best[0]).toBe(F.fullMost);
    expect(best[0]! + best[1]!).toBe(F.midMost);
    expect(best[3]).toBe(F.thinMost);
    const least = tallyOf(sortTwigs(twigs, count, eye, 1e6, new Uint8Array(count), 0));
    expect(least[0]).toBeLessThanOrEqual(Math.round(F.fullMost * F.detailLeast));
    expect(least[0]! + least[1]!).toBeLessThanOrEqual(Math.round(F.midMost * F.detailLeast));
    expect(least[3]).toBeLessThanOrEqual(Math.round(F.thinMost * F.detailLeast));
    expect(least[0]! + least[1]!).toBeLessThan(best[0]! + best[1]!);
  });

  it('leaves out twigs outside the picture and makes cards of twigs deep behind the crown', () => {
    // A camera at the tree's side looking at one place on it, with a narrow view.
    const eye: [number, number, number] = [0, 1.1, 1.1];
    const f = 8;
    // Projection times view for a camera at `eye` looking down -z: columns first.
    const clip = [f, 0, 0, 0, 0, f, 0, 0, 0, 0, -1, -1, -f * eye[0], -f * eye[1], eye[2] - 0.02, eye[2]];
    const depthOf = (x: number, y: number, z: number): number => Math.hypot(x, z) / Math.max(0.08, reachAt(tree, y));
    const seen = sortTwigs(twigs, count, eye, 1e6, new Uint8Array(count), 1, { clip, depthOf });
    let none = 0;
    let behind = 0;
    for (let i = 0; i < count; i += 1) {
      const y = twigs[i * 7 + 1]!;
      if (seen[i] === 4) none += 1;
      // A twig far above or below the narrow view is never drawn.
      if (Math.abs(y - eye[1]) > 0.6) expect(seen[i]).toBe(4);
      // A twig straight behind the trunk is a card or not drawn.
      if (twigs[i * 7 + 2]! < -0.3 && Math.abs(twigs[i * 7]!) < 0.15) {
        expect(seen[i] === 2 || seen[i] === 4).toBe(true);
        behind += 1;
      }
    }
    expect(none).toBeGreaterThan(count / 2);
    expect(behind).toBeGreaterThan(0);
    expect(seen.some((l) => l < 2 || l === 3)).toBe(true);
  });

  it('puts buds at the tips of limbs only', () => {
    const tips = limbTips(tree, twigs);
    let n = 0;
    for (let i = 0; i < tree.twigCount; i += 1) n += tips[i]!;
    expect(n).toBeGreaterThan(40);
    expect(n).toBeLessThan(tree.twigCount / 3);
  });

  it('keeps the tree inside every quality level when all its twigs are far, and a close frame near three wide ones', () => {
    const built = buildFraserTwigs(tree, F.modelSeed, undefined, false);
    expect(built.trianglesFar).toBeLessThan(config.levels.low.maxTriangles * 0.7);
    // The needles of the closest frame there can be: every cap full.
    const needles = F.fullMost * built.perTwig[0] + (F.midMost - F.fullMost) * built.perTwig[1] + F.thinMost * built.perTwigThin;
    const most = needles + (count - F.midMost - F.thinMost) * built.perTwig[2];
    expect(most).toBeLessThan(config.levels.high.maxTriangles * 0.85);
    // Beside the whole tree far away. A close frame leaves most of the far twigs out of the picture.
    expect(needles / built.trianglesFar).toBeLessThan(3);
    expect(most / built.trianglesFar).toBeLessThan(3.8);
    built.dispose();
  });

  it('keeps the forked tree inside every quality level when all its twigs are far, and a close frame near three wide ones', () => {
    const built = buildFraserTwigs(forkedTree, F.modelSeed, undefined, true);
    expect(built.trianglesFar).toBeLessThan(config.levels.low.maxTriangles * 0.7);
    const needles = F.fullMost * built.perTwig[0] + (F.midMost - F.fullMost) * built.perTwig[1] + F.thinMost * built.perTwigThin;
    const most = needles + (forkedTree.twigCount - F.midMost - F.thinMost) * built.perTwig[2];
    console.log('@forkedTriangles far', built.trianglesFar, 'close', Math.round(most), 'needles', Math.round(needles));
    expect(most).toBeLessThan(config.levels.high.maxTriangles * 0.85);
    expect(needles / built.trianglesFar).toBeLessThan(3);
    expect(most / built.trianglesFar).toBeLessThan(3.8);
    built.dispose();
  });
});
