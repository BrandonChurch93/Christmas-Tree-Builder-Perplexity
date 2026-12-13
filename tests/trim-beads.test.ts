// The crystal beads' shape (src/world/trim/beadShape.ts): the lengths found among the laid pieces, big and small by
// turns, one bead on every laid piece in the laid order, no two beads touching, the same bytes twice, and the
// triangles of a link at each of the three shapes.
import { describe, expect, it } from 'vitest';
import { growTree } from '../src/world/tree/grow';
import { beadKinds, beadLinks, beadRuns, linkShape } from '../src/world/trim/beadShape';
import { GARLAND_FLOATS, garlandPiece, layNamedGarland, type GarlandRun } from '../src/world/trim/standin';
import { trimSettings } from '../src/world/trim/trimSettings';

const B = trimSettings.beads;
const PIECE = garlandPiece('Crystal Beads');
const STEP = PIECE.size[0] + PIECE.gap;
const TREES = [['fraser', 6], ['fraser', 7.5], ['spruce', 7.5], ['noble', 6]] as const;
const DRAPES = ['Spiral', 'Swag', 'Cascade'] as const;
const ROWS = [2, 5, 9] as const;
const LEVELS = [0, 1, 2] as const;

function sum(a: Float32Array | Uint32Array | Uint8Array): number {
  let h = 2166136261;
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
}

const laid: { name: string; drape: string; run: GarlandRun }[] = [];
for (const [species, ft] of TREES) {
  const tree = growTree(species, ft, 20261210);
  for (const drape of DRAPES) for (const rows of ROWS) laid.push({ name: `${species} ${ft} ft ${drape} ${rows} rows`, drape, run: layNamedGarland(tree, 'Crystal Beads', drape, rows) });
}

const at = (run: GarlandRun, i: number): [number, number, number] => [run.pieces[i * GARLAND_FLOATS]!, run.pieces[i * GARLAND_FLOATS + 1]!, run.pieces[i * GARLAND_FLOATS + 2]!];
const gap = (a: readonly number[], b: readonly number[]): number => Math.sqrt((a[0]! - b[0]!) * (a[0]! - b[0]!) + (a[1]! - b[1]!) * (a[1]! - b[1]!) + (a[2]! - b[2]!) * (a[2]! - b[2]!));

describe('the lengths of a laid garland', () => {
  it('are as many as the stand-in says it laid, and together they are every piece once in the laid order', () => {
    for (const { name, run } of laid) {
      const runs = beadRuns(run, STEP);
      expect(runs.length, name).toBe(run.runs);
      let next = 0;
      for (const r of runs) {
        expect(r.from, name).toBe(next);
        expect(r.count, name).toBeGreaterThan(0);
        next += r.count;
      }
      expect(next, name).toBe(run.count);
    }
  });

  it('are rings for a swag and open lengths for a spiral and a cascade', () => {
    for (const { name, drape, run } of laid) {
      for (const r of beadRuns(run, STEP)) expect(r.closed, name).toBe(drape === 'Swag');
    }
  });
});

describe('big and small by turns', () => {
  it('begins every length on a big bead, and no two big beads are neighbours, the seam of a ring among them', () => {
    for (const { name, run } of laid) {
      const runs = beadRuns(run, STEP);
      const kinds = beadKinds(runs, run.count);
      for (const r of runs) {
        expect(kinds[r.from], name).toBe(1);
        for (let k = 1; k < r.count; k += 1) expect(kinds[r.from + k]! + kinds[r.from + k - 1]!, name).toBeLessThan(2);
        if (r.closed) expect(kinds[r.from]! + kinds[r.from + r.count - 1]!, name).toBeLessThan(2);
        // Two small beads side by side only once, at the seam of a ring with an odd count.
        let smalls = 0;
        for (let k = 1; k < r.count; k += 1) if (kinds[r.from + k]! + kinds[r.from + k - 1]! === 0) smalls += 1;
        expect(smalls, name).toBe(r.closed && r.count % 2 === 1 ? 1 : 0);
      }
    }
  });

  it('no bead touches the next: the two halves across are less than the way between their pieces', () => {
    let least = Infinity;
    for (const { name, run } of laid) {
      const runs = beadRuns(run, STEP);
      const kinds = beadKinds(runs, run.count);
      const half = (i: number): number => (kinds[i] === 1 ? B.big : B.small) / 2;
      for (const r of runs) {
        for (let k = 1; k < r.count; k += 1) {
          const clear = gap(at(run, r.from + k), at(run, r.from + k - 1)) - half(r.from + k) - half(r.from + k - 1);
          expect(clear, name).toBeGreaterThan(0);
          least = Math.min(least, clear);
        }
        if (r.closed) expect(gap(at(run, r.from), at(run, r.from + r.count - 1)) - half(r.from) - half(r.from + r.count - 1), name).toBeGreaterThan(0);
      }
    }
    expect(least).toBeLessThan(STEP);
  });
});

describe('the links', () => {
  it('carry one bead for every laid piece, on the piece, in the laid order', () => {
    for (const { name, drape, run } of laid) {
      const links = beadLinks(run, STEP, drape);
      expect(links.big + links.small, name).toBe(run.count);
      let piece = 0;
      let beads = 0;
      for (const r of links.runs) {
        expect(piece, name).toBe(r.from);
        piece += r.count;
      }
      let i = 0;
      let link = 0;
      for (const r of links.runs) {
        for (let k = 0; k < r.count; k += 2) {
          const m = links.matrices.subarray(link * 16, link * 16 + 16);
          const p = at(run, r.from + k);
          expect([m[12], m[13], m[14]], name).toEqual(p);
          beads += 1;
          if (links.bead[link * 2 + 1]! > 0) {
            // The second bead stands on the next laid piece: the frame carries its place there.
            const v = [links.link[link * 4]!, links.link[link * 4 + 1]!, links.link[link * 4 + 2]!];
            const q = at(run, r.from + k + 1);
            for (let a = 0; a < 3; a += 1) expect(m[12 + a]! + m[a]! * v[0]! + m[4 + a]! * v[1]! + m[8 + a]! * v[2]!, name).toBeCloseTo(q[a]!, 5);
            beads += 1;
          }
          link += 1;
          i += 1;
        }
      }
      expect(i, name).toBe(links.count);
      expect(beads, name).toBe(run.count);
    }
  });

  it('have a frame of three unit lines square to one another, the first along the garland as it was laid', () => {
    for (const { name, drape, run } of laid) {
      const links = beadLinks(run, STEP, drape);
      let link = 0;
      for (const r of links.runs) {
        for (let k = 0; k < r.count; k += 2) {
          const m = links.matrices.subarray(link * 16, link * 16 + 16);
          const dot = (a: number, b: number): number => m[a]! * m[b]! + m[a + 1]! * m[b + 1]! + m[a + 2]! * m[b + 2]!;
          for (const a of [0, 4, 8]) expect(dot(a, a), name).toBeCloseTo(1, 5);
          expect(dot(0, 4), name).toBeCloseTo(0, 5);
          expect(dot(0, 8), name).toBeCloseTo(0, 5);
          expect(dot(4, 8), name).toBeCloseTo(0, 5);
          const o = (r.from + k) * GARLAND_FLOATS;
          for (let a = 0; a < 3; a += 1) expect(m[a], name).toBeCloseTo(run.pieces[o + 3 + a]!, 5);
          link += 1;
        }
      }
    }
  });

  it('say how far along the garland they lie: between 0 and 1, rising with the laid order on a spiral and a swag', () => {
    for (const { name, drape, run } of laid) {
      const links = beadLinks(run, STEP, drape);
      let before = -1;
      for (let i = 0; i < links.count; i += 1) {
        const along = links.link[i * 4 + 3]!;
        expect(along, name).toBeGreaterThan(0);
        expect(along, name).toBeLessThan(1);
        if (drape !== 'Cascade') expect(along, name).toBeGreaterThan(before);
        before = along;
      }
    }
  });

  it('count every strand of a cascade from its own foot, and a strand\'s foot is its lowest piece', () => {
    for (const { name, drape, run } of laid) {
      if (drape !== 'Cascade') continue;
      const links = beadLinks(run, STEP, drape);
      let link = 0;
      for (const r of links.runs) {
        const n = Math.ceil(r.count / 2);
        const first = links.link[link * 4 + 3]!;
        const last = links.link[(link + n - 1) * 4 + 3]!;
        expect(first, name).toBeGreaterThan(last);
        expect(first, name).toBeGreaterThan(0.9);
        expect(last, name).toBeLessThan(0.1);
        expect(at(run, r.from)[1], name).toBeGreaterThan(at(run, r.from + r.count - 1)[1]);
        link += n;
      }
    }
  });

  it('are the same bytes twice, and the seed moves nothing but the roll of a bead about its thread', () => {
    for (const { name, drape, run } of laid) {
      const a = beadLinks(run, STEP, drape);
      const b = beadLinks(run, STEP, drape);
      expect(sum(a.matrices), name).toBe(sum(b.matrices));
      expect(sum(a.link), name).toBe(sum(b.link));
      expect(sum(a.bead), name).toBe(sum(b.bead));
    }
  });

  it('carry the two sizes the settings give and no other', () => {
    for (const { name, drape, run } of laid) {
      const links = beadLinks(run, STEP, drape);
      for (let i = 0; i < links.count; i += 1) {
        const first = links.bead[i * 2]!;
        const second = links.bead[i * 2 + 1]!;
        expect(first === Math.fround(B.big) || first === Math.fround(B.small), name).toBe(true);
        expect(second === Math.fround(B.small) || second === 0, name).toBe(true);
      }
    }
  });
});

describe('the shape of a link', () => {
  it('has the triangles its cut gives at each of the three shapes, fewer at each lighter one', () => {
    const told = LEVELS.map((level) => linkShape(level));
    told.forEach((shape, level) => {
      const [bigRound, bigRings] = B.cut.big[level]!;
      const [smallRound, smallRings] = B.cut.small[level]!;
      expect(shape.facets.big).toBe(2 * bigRound * bigRings);
      expect(shape.facets.small).toBe(2 * smallRound * smallRings);
      expect(shape.facets.thread).toBe(2 * B.thread.sides[level]!);
      expect(shape.triangles).toBe(shape.facets.big + shape.facets.small + shape.facets.thread);
    });
    expect(told.map((shape) => shape.triangles)).toEqual([110, 64, 32]);
    expect(told[0]!.triangles).toBeGreaterThan(told[1]!.triangles);
    expect(told[1]!.triangles).toBeGreaterThan(told[2]!.triangles);
  });

  it('is cut in flat facets that look out of the bead, every corner on a ball one across', () => {
    for (const level of LEVELS) {
      const shape = linkShape(level);
      for (let t = 0; t < shape.triangles; t += 1) {
        const [a, b, c] = [shape.index[t * 3]!, shape.index[t * 3 + 1]!, shape.index[t * 3 + 2]!];
        if (shape.part[a] === 2) continue;
        const p = (i: number): number[] => [shape.positions[i * 3]!, shape.positions[i * 3 + 1]!, shape.positions[i * 3 + 2]!];
        const n = (i: number): number[] => [shape.normals[i * 3]!, shape.normals[i * 3 + 1]!, shape.normals[i * 3 + 2]!];
        for (const i of [a, b, c]) {
          expect(gap(p(i), [0, 0, 0])).toBeCloseTo(0.5, 5);
          expect(n(i)).toEqual(n(a));
          expect(shape.part[i]).toBe(shape.part[a]);
        }
        const [pa, pb, pc] = [p(a), p(b), p(c)];
        const u = [pb[0]! - pa[0]!, pb[1]! - pa[1]!, pb[2]! - pa[2]!];
        const v = [pc[0]! - pa[0]!, pc[1]! - pa[1]!, pc[2]! - pa[2]!];
        const cross = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
        const area = gap(cross, [0, 0, 0]);
        expect(area).toBeGreaterThan(1e-4);
        const na = n(a);
        // The winding and the normal agree, and both look away from the bead's middle.
        expect((cross[0]! * na[0]! + cross[1]! * na[1]! + cross[2]! * na[2]!) / area).toBeCloseTo(1, 4);
        expect(na[0]! * (pa[0]! + pb[0]! + pc[0]!) + na[1]! * (pa[1]! + pb[1]! + pc[1]!) + na[2]! * (pa[2]! + pb[2]! + pc[2]!)).toBeGreaterThan(0);
      }
    }
  });

  it('closes each bead: every edge of a bead is shared by two facets', () => {
    for (const level of LEVELS) {
      const shape = linkShape(level);
      const edges = new Map<string, number>();
      const key = (i: number): string => `${shape.part[i]}:${[0, 1, 2].map((a) => Math.round(shape.positions[i * 3 + a]! * 1e5)).join(',')}`;
      for (let t = 0; t < shape.triangles; t += 1) {
        const tri = [shape.index[t * 3]!, shape.index[t * 3 + 1]!, shape.index[t * 3 + 2]!];
        if (shape.part[tri[0]!] === 2) continue;
        for (let e = 0; e < 3; e += 1) {
          const pair = [key(tri[e]!), key(tri[(e + 1) % 3]!)].sort().join('|');
          edges.set(pair, (edges.get(pair) ?? 0) + 1);
        }
      }
      for (const [edge, n] of edges) expect(n, `shape ${level} ${edge}`).toBe(2);
    }
  });

  it('is the same bytes twice, and the thread runs half a step past each bead where there is one', () => {
    for (const level of LEVELS) {
      const a = linkShape(level);
      const b = linkShape(level);
      expect(sum(a.positions)).toBe(sum(b.positions));
      expect(sum(a.normals)).toBe(sum(b.normals));
      expect(sum(a.index)).toBe(sum(b.index));
      const ends = new Set<number>();
      for (let i = 0; i < a.part.length; i += 1) {
        if (a.part[i] !== 2) continue;
        ends.add(a.positions[i * 3]!);
        expect(gap([0, a.positions[i * 3 + 1]!, a.positions[i * 3 + 2]!], [0, 0, 0])).toBeCloseTo(B.thread.half, 7);
      }
      expect([...ends].sort()).toEqual(B.thread.sides[level]! > 0 ? [-0.5, 1.5] : []);
    }
  });
});
