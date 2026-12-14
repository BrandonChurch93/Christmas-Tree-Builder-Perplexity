// Where the crystal beads rest (src/world/trim/beadRest.ts): hung from rest to rest on a tree whose outline is
// told, a chain's sag between two rests; else off the laid pieces, straight away from the trunk. Either way no
// shoot's middle line runs inside a big bead, and the laid count and order are kept.
import { afterEach, describe, expect, it } from 'vitest';
import { setLook } from '../src/core/lookSettings';
import { drawnTwigs } from '../src/world/tree/fraser';
import { growTree, reachAt, TWIG_FLOATS, type GrownTree } from '../src/world/tree/grow';
import { beadRest, restedBeads, type Crown } from '../src/world/trim/beadRest';
import { beadKinds, beadLinks, beadRuns } from '../src/world/trim/beadShape';
import { buildGarland, garlandNearOf } from '../src/world/trim/build';
import type { RealBeads } from '../src/world/trim/realBeads';
import { GARLAND_FLOATS, garlandNear, garlandPiece, layNamedGarland, type GarlandRun } from '../src/world/trim/standin';
import { setTrimLook, trimSettings } from '../src/world/trim/trimSettings';

afterEach(() => setTrimLook(null));

const B = trimSettings.beads;
const R = B.rest;
const PIECE = garlandPiece('Crystal Beads');
const STEP = PIECE.size[0] + PIECE.gap;
const TREES = [['fraser', 7.5], ['spruce', 7.5], ['noble', 6]] as const;
const DRAPES = ['Spiral', 'Swag', 'Cascade'] as const;

function sum(a: Float32Array): number {
  let h = 2166136261;
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
}

/** How far a place lies from the nearest shoot's middle line. */
function toShoots(twigs: Float32Array, x: number, y: number, z: number): number {
  let best = Infinity;
  for (let o = 0; o + TWIG_FLOATS <= twigs.length; o += TWIG_FLOATS) {
    const ax = x - twigs[o]!;
    const ay = y - twigs[o + 1]!;
    const az = z - twigs[o + 2]!;
    const u = Math.min(twigs[o + 6]!, Math.max(0, ax * twigs[o + 3]! + ay * twigs[o + 4]! + az * twigs[o + 5]!));
    const qx = ax - twigs[o + 3]! * u;
    const qy = ay - twigs[o + 4]! * u;
    const qz = az - twigs[o + 5]! * u;
    best = Math.min(best, Math.sqrt(qx * qx + qy * qy + qz * qz));
  }
  return best;
}

const cases: { name: string; drape: string; run: GarlandRun; twigs: Float32Array; tree: GrownTree }[] = [];
for (const [species, ft] of TREES) {
  const tree = growTree(species, ft, 20261210);
  const twigs = drawnTwigs(tree);
  for (const drape of DRAPES) cases.push({ name: `${species} ${ft} ft ${drape}`, drape, run: layNamedGarland(tree, 'Crystal Beads', drape, 5), twigs, tree });
}
const rested = cases.map((c) => {
  const runs = beadRuns(c.run, STEP);
  const kinds = beadKinds(runs, c.run.count);
  return { ...c, runs, kinds, rest: beadRest(c.run, runs, kinds, c.twigs) };
});

describe('where the beads rest on a tree whose outline is not told', () => {
  it('is on the laid pieces where the tree has no shoots', () => {
    for (const { name, run, runs, kinds } of rested) {
      const rest = beadRest(run, runs, kinds, null);
      expect(rest.moved, name).toBe(0);
      expect(rest.most, name).toBe(0);
      for (let i = 0; i < run.count; i += 1) for (let k = 0; k < 3; k += 1) expect(rest.places[i * 3 + k], name).toBe(run.pieces[i * GARLAND_FLOATS + k]);
    }
  });

  it('leaves no shoot\'s middle line inside a big bead, on a tree where the laid pieces had some', () => {
    let were = 0;
    for (const { name, run, kinds, twigs, rest } of rested) {
      were += rest.were;
      expect(rest.inside, name).toBe(0);
      for (let i = 0; i < run.count; i += 1) {
        if (kinds[i] !== 1) continue;
        expect(toShoots(twigs, rest.places[i * 3]!, rest.places[i * 3 + 1]!, rest.places[i * 3 + 2]!), `${name} bead ${i}`).toBeGreaterThanOrEqual(B.big / 2 + R.clear - 1e-5);
      }
    }
    expect(were).toBeGreaterThan(0);
  });

  it('moves a bead straight away from the trunk and no other way, never farther than the settings let it', () => {
    for (const { name, run, rest } of rested) {
      expect(rest.off.length, name).toBe(run.count);
      expect(rest.most, name).toBeLessThanOrEqual(R.most + 1e-6);
      let moved = 0;
      for (let i = 0; i < run.count; i += 1) {
        const o = i * GARLAND_FLOATS;
        const e = rest.off[i]!;
        expect(e, name).toBeGreaterThanOrEqual(0);
        if (e > 0) moved += 1;
        const l = Math.sqrt(run.pieces[o]! * run.pieces[o]! + run.pieces[o + 2]! * run.pieces[o + 2]!);
        expect(rest.places[i * 3 + 1], name).toBe(run.pieces[o + 1]);
        expect(rest.places[i * 3]!, name).toBeCloseTo(run.pieces[o]! * (1 + e / l), 5);
        expect(rest.places[i * 3 + 2]!, name).toBeCloseTo(run.pieces[o + 2]! * (1 + e / l), 5);
      }
      expect(moved, name).toBe(rest.moved);
    }
  });

  it('is eased along the length: no bead stands off more than its neighbour by more than the settings\' ease of the way between them, the seam of a ring among them', () => {
    for (const { name, run, runs, rest } of rested) {
      for (const r of runs) {
        const pairs = r.closed ? r.count : r.count - 1;
        for (let k = 0; k < pairs; k += 1) {
          const a = r.from + k;
          const b = r.from + ((k + 1) % r.count);
          const way = Math.sqrt([0, 1, 2].reduce((s, c) => s + (run.pieces[a * GARLAND_FLOATS + c]! - run.pieces[b * GARLAND_FLOATS + c]!) * (run.pieces[a * GARLAND_FLOATS + c]! - run.pieces[b * GARLAND_FLOATS + c]!), 0));
          expect(Math.abs(rest.off[a]! - rest.off[b]!), `${name} pieces ${a} and ${b}`).toBeLessThanOrEqual(R.ease * way + 1e-5);
        }
      }
    }
  });

  it('gives the same places twice', () => {
    for (const { name, run, runs, kinds, twigs, rest } of rested) {
      const again = beadRest(run, runs, kinds, twigs);
      expect(sum(again.places), name).toBe(sum(rest.places));
      expect(sum(again.off), name).toBe(sum(rest.off));
    }
  });

  it('moves the one bead a made shoot runs through, by little more than the bead\'s half and the clear way, and its neighbours less', () => {
    const { run, runs, kinds } = rested[0]!;
    const i = runs[0]!.from + 20;
    expect(kinds[i]).toBe(1);
    const o = i * GARLAND_FLOATS;
    // A shoot that stands upright through the bead's middle.
    const twigs = Float32Array.from([run.pieces[o]!, run.pieces[o + 1]! - 0.05, run.pieces[o + 2]!, 0, 1, 0, 0.1]);
    const rest = beadRest(run, runs, kinds, twigs);
    expect(rest.were).toBe(1);
    expect(rest.inside).toBe(0);
    expect(rest.off[i]!).toBeGreaterThanOrEqual(B.big / 2 + R.clear - 1e-6);
    expect(rest.off[i]!).toBeLessThanOrEqual(B.big / 2 + R.clear + R.stride + 1e-6);
    expect(rest.most).toBe(rest.off[i]);
    expect(rest.off[i - 1]!).toBeLessThan(rest.off[i]!);
    expect(rest.off[i + 1]!).toBeLessThan(rest.off[i]!);
    expect(rest.off[i - 1]!).toBeGreaterThan(0);
    expect(rest.off[runs[0]!.from + 20 + Math.floor(runs[0]!.count / 2)] ?? 0).toBe(0);
  });
});

describe('the thread hung from rest to rest', () => {
  const hung = rested.map((c) => {
    const crown: Crown = { reach: (y) => reachAt(c.tree, y), floor: c.tree.lowest };
    return { ...c, crown, rest: beadRest(c.run, c.runs, c.kinds, c.twigs, crown) };
  });
  const apart = (p: Float32Array, i: number, j: number): number => Math.hypot(p[i * 3]! - p[j * 3]!, p[i * 3 + 1]! - p[j * 3 + 1]!, p[i * 3 + 2]! - p[j * 3 + 2]!);

  it('leaves no shoot\'s middle line inside a big bead', () => {
    for (const { name, run, kinds, twigs, rest } of hung) {
      expect(rest.inside, name).toBe(0);
      for (let i = 0; i < run.count; i += 1) {
        if (kinds[i] !== 1) continue;
        expect(toShoots(twigs, rest.places[i * 3]!, rest.places[i * 3 + 1]!, rest.places[i * 3 + 2]!), `${name} bead ${i}`).toBeGreaterThanOrEqual(B.big / 2 + R.clear - 1e-5);
      }
    }
  });

  it('keeps the count and the order of the laid pieces: every bead of a ring goes on round the trunk the way the pieces do', () => {
    for (const { name, drape, run, runs, rest } of hung) {
      expect(rest.places.length, name).toBe(run.count * 3);
      if (drape !== 'Swag') continue;
      for (const r of runs) {
        for (let k = 0; k + 1 < r.count; k += 1) {
          const a = (r.from + k) * 3;
          const b = a + 3;
          const o = (r.from + k) * GARLAND_FLOATS;
          const was = run.pieces[o]! * run.pieces[o + GARLAND_FLOATS + 2]! - run.pieces[o + 2]! * run.pieces[o + GARLAND_FLOATS]!;
          const is = rest.places[a]! * rest.places[b + 2]! - rest.places[a + 2]! * rest.places[b]!;
          expect(is * was, `${name} piece ${r.from + k}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('hangs every ring of a Swag from three rests or more, and sags between them, lower than it was laid on most rings and no lower than the lowest boughs', () => {
    for (const { name, drape, run, runs, rest, tree } of hung) {
      if (drape !== 'Swag') continue;
      expect(rest.rests, name).toBeGreaterThanOrEqual(runs.length * 3);
      expect(rest.held, name).toBeLessThanOrEqual(rest.rests);
      expect(rest.sag, name).toBeGreaterThan(0.03);
      let lower = 0;
      for (const r of runs) {
        let low = Infinity;
        let laid = Infinity;
        for (let k = 0; k < r.count; k += 1) {
          low = Math.min(low, rest.places[(r.from + k) * 3 + 1]!);
          laid = Math.min(laid, run.pieces[(r.from + k) * GARLAND_FLOATS + 1]!);
        }
        if (low < laid) lower += 1;
        expect(low, `${name} ring from ${r.from}`).toBeGreaterThanOrEqual(tree.lowest - 1e-4);
      }
      // A small ring near the top may hang taut: its thread is no longer than the way round its rests.
      expect(lower, name).toBeGreaterThanOrEqual(runs.length - 1);
    }
  });

  it('keeps the beads about a step apart and the thread a fair line: no bead half a step out of the middle of its two neighbours', () => {
    for (const { name, runs, rest } of hung) {
      for (const r of runs) {
        for (let k = 0; k < r.count; k += 1) {
          if (!r.closed && (k === 0 || k === r.count - 1)) continue;
          const i = r.from + k;
          const h = r.from + ((k + r.count - 1) % r.count);
          const j = r.from + ((k + 1) % r.count);
          const step = apart(rest.places, i, j);
          expect(step, `${name} bead ${i}`).toBeGreaterThan(STEP * 0.85);
          expect(step, `${name} bead ${i}`).toBeLessThan(STEP * 1.5);
          // The bare thread between two beads is never wider than a small bead: no hole in the string from close.
          expect(step - (B.big + B.small) / 2, `${name} bead ${i}`).toBeLessThan(B.small);
          const out = Math.hypot(rest.places[i * 3]! - (rest.places[h * 3]! + rest.places[j * 3]!) / 2, rest.places[i * 3 + 1]! - (rest.places[h * 3 + 1]! + rest.places[j * 3 + 1]!) / 2, rest.places[i * 3 + 2]! - (rest.places[h * 3 + 2]! + rest.places[j * 3 + 2]!) / 2);
          expect(out, `${name} bead ${i}`).toBeLessThan(STEP / 2);
        }
      }
    }
  });

  it('gives the same places twice', () => {
    for (const { name, run, runs, kinds, twigs, crown, rest } of hung.slice(0, 3)) {
      expect(sum(beadRest(run, runs, kinds, twigs, crown).places), name).toBe(sum(rest.places));
    }
  });

  it('finds the same places to the bit the quick way and the plain way, with a crown and without, on every tree and drape', { timeout: 240000 }, () => {
    const same = (a: ReturnType<typeof beadRest>, b: ReturnType<typeof beadRest>, name: string): void => {
      expect(Array.from(new Uint32Array(b.places.buffer, b.places.byteOffset, b.places.length)), name).toEqual(Array.from(new Uint32Array(a.places.buffer, a.places.byteOffset, a.places.length)));
      expect(Array.from(new Uint32Array(b.off.buffer, b.off.byteOffset, b.off.length)), name).toEqual(Array.from(new Uint32Array(a.off.buffer, a.off.byteOffset, a.off.length)));
      expect([b.most, b.moved, b.were, b.inside, b.rests, b.held, b.sag], name).toEqual([a.most, a.moved, a.were, a.inside, a.rests, a.held, a.sag]);
    };
    for (const { name, run, runs, kinds, twigs, crown, rest } of hung) {
      same(rest, beadRest(run, runs, kinds, twigs, crown, true), `${name}, hung`);
    }
    for (const { name, run, runs, kinds, twigs, rest } of rested) {
      same(rest, beadRest(run, runs, kinds, twigs, null, true), `${name}, no crown`);
    }
    // The fir with its real shoots, the tree of the first view: many times the shoots of the trees above.
    setLook('fraser', true);
    try {
      const tree = growTree('fraser', 7.5, 20261210);
      const twigs = drawnTwigs(tree);
      expect(twigs.length / TWIG_FLOATS).toBeGreaterThan(5000);
      const crown: Crown = { reach: (y) => reachAt(tree, y), floor: tree.lowest };
      for (const drape of DRAPES) {
        const run = layNamedGarland(tree, 'Crystal Beads', drape, 5);
        const runs = beadRuns(run, STEP);
        const kinds = beadKinds(runs, run.count);
        same(beadRest(run, runs, kinds, twigs, crown), beadRest(run, runs, kinds, twigs, crown, true), `the fir with its real shoots, ${drape}`);
      }
    } finally {
      setLook('fraser', false);
    }
  });

  it('is what the garland is built on and what the rule of the hang places reads', () => {
    // Spiral and Cascade: the laid pieces themselves. Swag's beads stand on a string of their own (tests/trim-dip.test.ts).
    for (const at of [0, 2]) {
      const { tree, run, name } = hung[at]!;
      const made = restedBeads(tree, run, STEP);
      expect(made.run, name).toBe(run);
      expect(made.rest.rests, name).toBeGreaterThan(0);
      expect(sum(made.rest.places), name).toBe(sum(hung[at]!.rest.places));
    }
  });
});

describe('the links of beads that rest off their pieces', () => {
  it('are as many, of the same sizes and as far along as on the laid pieces, each bead where it rests', () => {
    for (const { name, drape, run, rest } of rested) {
      const on = beadLinks(run, STEP, drape);
      const off = beadLinks(run, STEP, drape, rest.places);
      expect(off.count, name).toBe(on.count);
      expect(off.big, name).toBe(on.big);
      expect(off.small, name).toBe(on.small);
      expect(sum(off.bead), name).toBe(sum(on.bead));
      let link = 0;
      for (const r of off.runs) {
        for (let k = 0; k < r.count; k += 2) {
          const i = r.from + k;
          for (let c = 0; c < 3; c += 1) expect(off.matrices[link * 16 + 12 + c], `${name} link ${link}`).toBe(rest.places[i * 3 + c]);
          expect(off.link[link * 4 + 3], name).toBe(on.link[link * 4 + 3]);
          link += 1;
        }
      }
      expect(link, name).toBe(off.count);
    }
  });

  it('are what the garland\'s door builds with the trimmings\' word on: the stand-in\'s count, and no shoot inside a big bead', () => {
    setTrimLook(true);
    const tree = growTree('fraser', 7.5, 20261210);
    const real = buildGarland(tree, 'Crystal Beads', 'Swag', 5) as RealBeads;
    setTrimLook(false);
    // Swag's beads are one string wound aslant (decision (102)): the stand-in's count for Spiral, not its rings'.
    const standIn = buildGarland(tree, 'Crystal Beads', 'Spiral', 5);
    expect(real.count).toBe(standIn.count);
    expect(real.rest.inside).toBe(0);
    expect(real.rest.were).toBeGreaterThan(0);
    expect(real.rest.most).toBeGreaterThan(0);
    real.dispose();
    standIn.dispose();
  });

  it('are drawn as from far by the bead\'s share of the picture\'s height: the lens\'s own number, no metres and no pixels', () => {
    setTrimLook(true);
    const tree = growTree('fraser', 7.5, 20261210);
    const real = buildGarland(tree, 'Crystal Beads', 'Swag', 5) as RealBeads;
    let material: { vertexShader: string; fragmentShader: string; uniforms: Record<string, { value: { x: number; y: number } }> } | null = null;
    real.group.traverse((o) => {
      const m = (o as unknown as { material?: { name?: string } }).material;
      if (m && m.name === 'crystal beads') material = m as never;
    });
    expect(material).not.toBeNull();
    const { vertexShader, fragmentShader, uniforms } = material!;
    expect(vertexShader).toContain('projectionMatrix[1][1]');
    for (const word of ['gl_FragCoord', 'uResolution', 'uPixel']) expect(vertexShader + fragmentShader).not.toContain(word);
    const S = B.glass.small;
    expect(uniforms.uSmall!.value.x).toBe(S.from[0]);
    expect(uniforms.uSmall!.value.y).toBe(S.from[1]);
    expect(S.from[0]).toBeGreaterThan(0);
    expect(S.from[1]).toBeGreaterThan(S.from[0]);
    expect(S.from[1]).toBeLessThan(1);
    real.dispose();
  });
});

describe('the rule of what stands near a hang place', () => {
  const tree = growTree('fraser', 7.5, 20261210);
  const run = layNamedGarland(tree, 'Crystal Beads', 'Swag', 5);
  const GAP = 0.006;
  // Rooms of a ball's size on and about every tenth laid piece, some of them farther out from the trunk.
  const rooms: { x: number; z: number; top: number; bottom: number; radius: number }[] = [];
  for (let i = 0; i < run.count; i += 10) {
    const o = i * GARLAND_FLOATS;
    const l = Math.sqrt(run.pieces[o]! * run.pieces[o]! + run.pieces[o + 2]! * run.pieces[o + 2]!);
    for (const out of [0, 0.03, 0.06, 0.1, 0.14]) {
      for (const up of [-0.07, 0, 0.07]) rooms.push({ x: run.pieces[o]! * (1 + out / l), z: run.pieces[o + 2]! * (1 + out / l), top: run.pieces[o + 1]! + up + 0.03, bottom: run.pieces[o + 1]! + up - 0.03, radius: 0.03 });
    }
  }

  it('is the stand-in\'s own answer with the trimmings\' word off, and with it on for a garland that is not built yet', () => {
    setTrimLook(false);
    for (const room of rooms) expect(garlandNearOf(tree, run, PIECE, room, GAP)).toBe(garlandNear(run, PIECE, room, GAP));
    setTrimLook(true);
    const wood = layNamedGarland(tree, 'Wood Beads', 'Swag', 5);
    const piece = garlandPiece('Wood Beads');
    for (const room of rooms) expect(garlandNearOf(tree, wood, piece, room, GAP)).toBe(garlandNear(wood, piece, room, GAP));
  });

  it('reads the beads where they stand with the word on: a room is near when a bead\'s skin is within the gap of it, and only then', () => {
    setTrimLook(true);
    // Swag's beads stand on their own string, not on the laid rings: the beads are counted on it.
    const { kinds, rest, run: own } = restedBeads(tree, run, STEP);
    expect(own.count).not.toBe(run.count);
    expect(rest.places.length).toBe(own.count * 3);
    expect(rest.moved).toBeGreaterThan(0);
    let differ = 0;
    let near = 0;
    let judged = 0;
    for (const room of rooms) {
      let least = Infinity;
      for (let i = 0; i < own.count; i += 1) {
        const dr = Math.max(Math.sqrt((rest.places[i * 3]! - room.x) * (rest.places[i * 3]! - room.x) + (rest.places[i * 3 + 2]! - room.z) * (rest.places[i * 3 + 2]! - room.z)) - room.radius, 0);
        const dy = Math.max(room.bottom - rest.places[i * 3 + 1]!, rest.places[i * 3 + 1]! - room.top, 0);
        least = Math.min(least, Math.sqrt(dr * dr + dy * dy) - (kinds[i] === 1 ? B.big : B.small) / 2);
      }
      const answer = garlandNearOf(tree, run, PIECE, room, GAP);
      if (Math.abs(least - GAP) > 1e-6) {
        expect(answer).toBe(least < GAP);
        judged += 1;
      }
      if (answer) near += 1;
      if (answer !== garlandNear(run, PIECE, room, GAP)) differ += 1;
    }
    expect(judged).toBeGreaterThan(rooms.length - 10);
    expect(near).toBeGreaterThan(0);
    expect(near).toBeLessThan(rooms.length);
    // The beads stand off the laid pieces, so the two answers part somewhere.
    expect(differ).toBeGreaterThan(0);
  });

  it('reads the very places the garland is built on', () => {
    setTrimLook(true);
    const real = buildGarland(tree, 'Crystal Beads', 'Swag', 5) as RealBeads;
    const { rest } = restedBeads(tree, run, STEP);
    expect(real.rest.most).toBe(rest.most);
    expect(real.rest.moved).toBe(rest.moved);
    expect(restedBeads(tree, layNamedGarland(tree, 'Crystal Beads', 'Swag', 5), STEP).rest).toBe(rest);
    real.dispose();
  });
});
