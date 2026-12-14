// The gold star's shape (src/world/trim/starShape.ts): row 74's measures at Medium, the same bytes twice, every
// face looking out, the soft edges' numbers where the metal's rule reads them, and the sleeve where S1e has it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { starOf, starShape } from '../src/world/trim/starShape';
import { trimSettings } from '../src/world/trim/trimSettings';

const S = trimSettings.star;
const SIZES = ['Small', 'Medium', 'Large'] as const;
const LEVELS = [0, 1, 2] as const;

function sum(a: Float32Array | Uint32Array): number {
  let h = 2166136261;
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
}

describe('the gold star\'s measures', () => {
  it('are row 74\'s at Medium: 0.27 m tall, 0.284 across, 0.081 deep', () => {
    const m = starOf('Medium');
    expect(m.tall).toBe(0.27);
    expect(m.width).toBeCloseTo(0.284, 3);
    expect(m.depth).toBeCloseTo(0.081, 6);
    expect(starOf('no such size')).toEqual(m);
  });

  it('are one star at three sizes: every length in the same share of the height', () => {
    expect(SIZES.map((s) => starOf(s).tall)).toEqual([0.2, 0.27, 0.355]);
    const m = starOf('Medium');
    for (const size of SIZES) {
      const q = starOf(size);
      const k = q.tall / m.tall;
      for (const key of ['radius', 'inner', 'halfDeep', 'halfSeam', 'sleeveFoot', 'sleeveTop', 'sleeveFootRadius', 'sleeveTopRadius', 'centre', 'top', 'width', 'depth'] as const) {
        expect(q[key], `${key} at ${size}`).toBeCloseTo(m[key] * k, 9);
      }
    }
  });

  it('stand as S1e\'s star does: the sleeve\'s foot under the leader\'s tip and under the lowest tips, its top hidden in the star', () => {
    for (const size of SIZES) {
      const m = starOf(size);
      const lowestTips = m.top - m.tall;
      expect(m.sleeveFoot).toBeLessThan(0);
      expect(m.sleeveFoot, 'the sleeve does not show under the star\'s lowest tips').toBeLessThan(lowestTips);
      expect(m.sleeveTop).toBeGreaterThan(0);
      // The lowest valley lies straight under the middle; the sleeve's top stands past it, inside the star.
      const valley = m.centre - m.inner;
      expect(m.sleeveTop).toBeGreaterThan(valley);
      expect(m.sleeveTop).toBeLessThan(m.centre);
      // There the star is deeper, front to back, than the sleeve is wide: the sleeve's open top is not seen.
      const halfDeepThere = m.halfSeam + ((m.halfDeep - m.halfSeam) * (m.sleeveTop - valley)) / m.inner;
      expect(halfDeepThere).toBeGreaterThan(m.sleeveTopRadius);
      expect(m.sleeveFootRadius).toBeGreaterThan(m.sleeveTopRadius);
      expect(m.sleeveFootRadius * S.sleeve.lipWide).toBeLessThan(m.halfDeep);
    }
  });
});

describe('the gold star\'s shape', () => {
  it('is the same star twice, to the byte, at each size and shape', () => {
    for (const size of SIZES) {
      for (const level of LEVELS) {
        const a = starShape(size, level);
        const b = starShape(size, level);
        for (const key of ['positions', 'normals', 'ridge', 'valley', 'rim', 'brush', 'piece', 'index'] as const) expect(sum(a[key])).toBe(sum(b[key]));
      }
    }
  });

  it('has the triangles its shapes say: twenty faces, the seam, and the sleeve\'s sides', () => {
    for (const level of LEVELS) expect(starShape('Medium', level).triangles).toBe(20 + 20 + 4 * S.sides[level]);
    expect(starShape('Medium', 0).triangles).toBe(136);
    expect(starShape('Medium', 2).triangles).toBe(72);
  });

  it('lies inside its measures, and every triangle looks out the way its corners say', () => {
    for (const size of SIZES) {
      const m = starOf(size);
      const s = starShape(size, 0);
      const at = (c: number): [number, number, number] => [s.positions[c * 3]!, s.positions[c * 3 + 1]!, s.positions[c * 3 + 2]!];
      let low = Infinity;
      let high = -Infinity;
      for (let c = 0; c < s.positions.length / 3; c += 1) {
        const p = at(c);
        expect(Math.abs(p[0])).toBeLessThanOrEqual(m.width / 2 + 1e-6);
        expect(Math.abs(p[2])).toBeLessThanOrEqual(m.depth / 2 + 1e-6);
        low = Math.min(low, p[1]);
        high = Math.max(high, p[1]);
        const n = Math.hypot(s.normals[c * 3]!, s.normals[c * 3 + 1]!, s.normals[c * 3 + 2]!);
        expect(n).toBeCloseTo(1, 5);
        expect(Math.hypot(s.brush[c * 3]!, s.brush[c * 3 + 1]!, s.brush[c * 3 + 2]!)).toBeCloseTo(1, 5);
      }
      expect(low).toBeCloseTo(m.sleeveFoot, 6);
      expect(high).toBeCloseTo(m.top, 6);
      for (let t = 0; t < s.index.length; t += 3) {
        const [a, b, c] = [at(s.index[t]!), at(s.index[t + 1]!), at(s.index[t + 2]!)];
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const face = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
        const i = s.index[t]! * 3;
        const along = face[0]! * s.normals[i]! + face[1]! * s.normals[i + 1]! + face[2]! * s.normals[i + 2]!;
        expect(along, `triangle ${t / 3} is named the wrong way round`).toBeGreaterThan(0);
        // Out from the line the piece stands round: the star's middle for the star, the leader's line for the sleeve.
        const mid = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
        const sleeve = s.piece[s.index[t]!] === 1;
        const out = sleeve ? mid[0]! * s.normals[i]! + mid[2]! * s.normals[i + 2]! : mid[0]! * s.normals[i]! + (mid[1]! - m.centre) * s.normals[i + 1]! + mid[2]! * s.normals[i + 2]!;
        expect(out, `triangle ${t / 3} looks inward`).toBeGreaterThan(0);
      }
    }
  });

  it('carries the soft edges\' numbers: nothing at the edge itself, the same turn on both faces of a ridge', () => {
    const m = starOf('Medium');
    const s = starShape('Medium', 0);
    // The first sixty corners are the twenty faces: the middle, then the two outline corners of each.
    for (let f = 0; f < 20; f += 1) {
      const k = f % 10;
      const tipFirst = k % 2 === 0;
      const [apex, a, b] = [f * 3, f * 3 + 1, f * 3 + 2];
      const tip = tipFirst ? a : b;
      const low = tipFirst ? b : a;
      expect(s.ridge[apex * 4 + 3]).toBe(0);
      expect(s.ridge[tip * 4 + 3]).toBeCloseTo(0, 6);
      expect(s.ridge[low * 4 + 3]).toBeGreaterThan(0.01);
      expect(s.valley[apex * 4 + 3]).toBe(0);
      expect(s.valley[low * 4 + 3]).toBeCloseTo(0, 6);
      expect(s.valley[tip * 4 + 3]).toBeGreaterThan(0.01);
      expect(s.rim[a * 4 + 3]).toBeCloseTo(0, 6);
      expect(s.rim[b * 4 + 3]).toBeCloseTo(0, 6);
      expect(s.rim[apex * 4 + 3]).toBeGreaterThan(0.01);
      // A tip lies one radius from the middle, a valley its share of that.
      expect(Math.hypot(s.positions[tip * 3]!, s.positions[tip * 3 + 1]! - m.centre)).toBeCloseTo(m.radius, 6);
      expect(Math.hypot(s.positions[low * 3]!, s.positions[low * 3 + 1]! - m.centre)).toBeCloseTo(m.inner, 6);
      // The face over the ridge is the neighbour that shares the tip: both carry one and the same turn there.
      const other = (f - k) + ((tipFirst ? k + 9 : k + 1) % 10);
      for (let i = 0; i < 3; i += 1) {
        expect(s.ridge[apex * 4 + i]).toBeCloseTo(s.ridge[other * 3 * 4 + i]!, 6);
      }
      // A ridge stands out and a valley lies in: the turn at the ridge leans away from the face's middle less than the face does toward the front.
      const front = f < 10 ? 1 : -1;
      expect(s.ridge[apex * 4 + 2]! * front).toBeGreaterThan(0);
      expect(s.rim[apex * 4 + 2]).toBe(0);
    }
    // No soft edge on the seam or the sleeve.
    for (let c = 60; c < s.positions.length / 3; c += 1) {
      expect(s.ridge[c * 4 + 3]).toBe(1);
      expect(s.valley[c * 4 + 3]).toBe(1);
      expect(s.rim[c * 4 + 3]).toBe(1);
    }
  });
});

describe('the gold star\'s brushed lines', () => {
  it('are laid in the star\'s own space: across the brushing a corner lies as far as it lies from its ridge', () => {
    // The metal's rule lays a line by `position . (normal x brush)` (vAt in src/world/trim/starMetal.ts). On every
    // face that is the distance from the ridge, to a face's own constant: so the lines run along the ridge, and no
    // turn of the tree is in it (decision (139), point 6).
    for (const size of SIZES) {
      const s = starShape(size, 0);
      for (let f = 0; f < 20; f += 1) {
        const corners = [f * 3, f * 3 + 1, f * 3 + 2];
        const across = corners.map((c) => {
          const [nx, ny, nz] = [s.normals[c * 3]!, s.normals[c * 3 + 1]!, s.normals[c * 3 + 2]!];
          const [bx, by, bz] = [s.brush[c * 3]!, s.brush[c * 3 + 1]!, s.brush[c * 3 + 2]!];
          expect(Math.hypot(bx, by, bz)).toBeCloseTo(1, 6);
          expect(nx * bx + ny * by + nz * bz).toBeCloseTo(0, 6);
          const way = [ny * bz - nz * by, nz * bx - nx * bz, nx * by - ny * bx];
          return s.positions[c * 3]! * way[0]! + s.positions[c * 3 + 1]! * way[1]! + s.positions[c * 3 + 2]! * way[2]!;
        });
        for (let k = 0; k < 3; k += 1) expect(Math.abs(across[k]! - across[0]!)).toBeCloseTo(s.ridge[corners[k]! * 4 + 3]!, 6);
      }
    }
  });

  it('read no brushing that was turned with the tree', () => {
    const text = readFileSync(new URL('../src/world/trim/starMetal.ts', import.meta.url), 'utf8');
    const line = (name: string): string => text.split('\n').find((l) => l.trimStart().startsWith(`float ${name} =`)) ?? '';
    expect(line('lines')).toContain('vAt.y');
    expect(line('lean')).toContain('vAt.x');
    for (const name of ['lines', 'lean']) expect(line(name)).not.toContain('vBrush');
    expect(text).toContain('vAt = vec2(dot(position, brush), dot(position, cross(normal, brush)));');
  });
});
