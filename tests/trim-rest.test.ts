// Where the crystal beads rest (src/world/trim/beadRest.ts): off the laid pieces, straight away from the trunk,
// until no shoot's middle line runs inside a big bead, eased along the length, the laid count and order kept.
import { afterEach, describe, expect, it } from 'vitest';
import { drawnTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';
import { beadRest, restedBeads } from '../src/world/trim/beadRest';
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

const cases: { name: string; drape: string; run: GarlandRun; twigs: Float32Array }[] = [];
for (const [species, ft] of TREES) {
  const tree = growTree(species, ft, 20261210);
  const twigs = drawnTwigs(tree);
  for (const drape of DRAPES) cases.push({ name: `${species} ${ft} ft ${drape}`, drape, run: layNamedGarland(tree, 'Crystal Beads', drape, 5), twigs });
}
const rested = cases.map((c) => {
  const runs = beadRuns(c.run, STEP);
  const kinds = beadKinds(runs, c.run.count);
  return { ...c, runs, kinds, rest: beadRest(c.run, runs, kinds, c.twigs) };
});

describe('where the beads rest', () => {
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
    const standIn = buildGarland(tree, 'Crystal Beads', 'Swag', 5);
    expect(real.count).toBe(standIn.count);
    expect(real.rest.inside).toBe(0);
    expect(real.rest.were).toBeGreaterThan(0);
    expect(real.rest.most).toBeGreaterThan(0);
    real.dispose();
    standIn.dispose();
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
    const { kinds, rest } = restedBeads(tree, run, STEP);
    expect(rest.moved).toBeGreaterThan(0);
    let differ = 0;
    let near = 0;
    for (const room of rooms) {
      let least = Infinity;
      for (let i = 0; i < run.count; i += 1) {
        const dr = Math.max(Math.sqrt((rest.places[i * 3]! - room.x) * (rest.places[i * 3]! - room.x) + (rest.places[i * 3 + 2]! - room.z) * (rest.places[i * 3 + 2]! - room.z)) - room.radius, 0);
        const dy = Math.max(room.bottom - rest.places[i * 3 + 1]!, rest.places[i * 3 + 1]! - room.top, 0);
        least = Math.min(least, Math.sqrt(dr * dr + dy * dy) - (kinds[i] === 1 ? B.big : B.small) / 2);
      }
      const answer = garlandNearOf(tree, run, PIECE, room, GAP);
      if (Math.abs(least - GAP) > 1e-6) expect(answer).toBe(least < GAP);
      if (answer) near += 1;
      if (answer !== garlandNear(run, PIECE, room, GAP)) differ += 1;
    }
    expect(near).toBeGreaterThan(0);
    expect(near).toBeLessThan(rooms.length);
    // The beads stand off their pieces, so the two answers part somewhere.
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
