// The real gifts (src/world/trim/): each piece inside the measures the packing rule declares for a gift, the same
// bytes twice, and no gift cutting into another.
import { describe, expect, it } from 'vitest';
import { boxShape } from '../src/world/trim/giftBox';
import { flatsOf, outsideFlat } from '../src/world/trim/skirt';
import { baseEdge, baseProfile, packGifts } from '../src/world/trim/standin';
import { trimSettings } from '../src/world/trim/trimSettings';

const G = trimSettings.gifts;
const tree = { lowest: 0.32 };
const gifts = packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 8, 20261210);
const foot = trimSettings.skirt.thick;

function sum(a: Float32Array | Uint32Array): number {
  let h = 2166136261;
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
}

describe('the boxes of the gifts', () => {
  it('are the same boxes twice, to the byte, at each of the three shapes', () => {
    for (const level of [0, 1, 2] as const) {
      for (const g of gifts) {
        const a = boxShape(g, level, foot);
        const b = boxShape(g, level, foot);
        expect([sum(a.positions), sum(a.normals), sum(a.sheet), sum(a.index)]).toEqual([sum(b.positions), sum(b.normals), sum(b.sheet), sum(b.index)]);
      }
    }
  });

  it('have the triangles their shapes say: five sides, the strips of the soft edges round each', () => {
    for (const level of [0, 1, 2] as const) {
      const lines = 2 * (G.shapes[level].edge + 1);
      expect(boxShape(gifts[0]!, level, foot).triangles).toBe(5 * (lines - 1) * (lines - 1) * 2);
    }
    expect(boxShape(gifts[0]!, 0, foot).triangles).toBe(250);
    expect(boxShape(gifts[0]!, 2, foot).triangles).toBe(90);
  });

  it('stand inside the box the packing rule declares, on the cloth, their top at the gift\'s own height', () => {
    expect(gifts.length).toBe(8);
    const flats = flatsOf(gifts);
    gifts.forEach((g, i) => {
      for (const level of [0, 1, 2] as const) {
        const s = boxShape(g, level, foot);
        let top = -Infinity;
        let low = Infinity;
        let widest = -Infinity;
        for (let o = 0; o < s.positions.length; o += 3) {
          const out = outsideFlat(flats[i]!, s.positions[o]!, s.positions[o + 2]!);
          expect(out, `gift ${i}: a corner stands ${out} m outside its footprint`).toBeLessThanOrEqual(1e-6);
          widest = Math.max(widest, out);
          top = Math.max(top, s.positions[o + 1]!);
          low = Math.min(low, s.positions[o + 1]!);
        }
        expect(top).toBeCloseTo(g.height, 6);
        expect(low).toBeGreaterThanOrEqual(foot - 1e-6);
        expect(low).toBeLessThan(foot + G.edge);
        // Its sides reach the footprint's own sides.
        expect(widest).toBeGreaterThan(-1e-6);
      }
    });
  });

  it('have soft edges: no corner in the sharp edge of the declared box, and every normal one long and pointing out', () => {
    gifts.forEach((g, i) => {
      const s = boxShape(g, 0, foot);
      const cos = Math.cos(g.turn);
      const sin = Math.sin(g.turn);
      const soft = Math.min(G.edge, g.width / 6, g.depth / 6, (g.height - foot) / 6);
      for (let o = 0; o < s.positions.length; o += 3) {
        const dx = s.positions[o]! - g.x;
        const dz = s.positions[o + 2]! - g.z;
        const across = g.width / 2 - Math.abs(dx * cos - dz * sin);
        const deep = g.depth / 2 - Math.abs(dx * sin + dz * cos);
        const under = g.height - s.positions[o + 1]!;
        // Of the three distances to the box's faces, the two least are never both under a quarter of the soft edge.
        const [least, next] = [across, deep, under].sort((a, b) => a - b);
        expect(Math.max(least!, next!), `gift ${i}: a corner stands in a sharp edge`).toBeGreaterThan(soft * 0.25);
        const [nx, ny, nz] = [s.normals[o]!, s.normals[o + 1]!, s.normals[o + 2]!];
        expect(Math.hypot(nx, ny, nz)).toBeCloseTo(1, 5);
        // Out: away from the box's middle line, or up.
        expect(nx * dx + nz * dz + ny * (s.positions[o + 1]! - (foot + g.height) / 2)).toBeGreaterThan(0);
      }
      // Each triangle faces the way its corners' normals do.
      for (let t = 0; t < s.index.length; t += 3) {
        const [a, b, c] = [s.index[t]! * 3, s.index[t + 1]! * 3, s.index[t + 2]! * 3];
        const ux = s.positions[b]! - s.positions[a]!;
        const uy = s.positions[b + 1]! - s.positions[a + 1]!;
        const uz = s.positions[b + 2]! - s.positions[a + 2]!;
        const vx = s.positions[c]! - s.positions[a]!;
        const vy = s.positions[c + 1]! - s.positions[a + 1]!;
        const vz = s.positions[c + 2]! - s.positions[a + 2]!;
        const facing = (uy * vz - uz * vy) * s.normals[a]! + (uz * vx - ux * vz) * s.normals[a + 1]! + (ux * vy - uy * vx) * s.normals[a + 2]!;
        expect(facing, `gift ${i}: triangle ${t / 3} is wound the wrong way`).toBeGreaterThan(0);
      }
    });
  });

  it('do not cut into one another', () => {
    const flats = flatsOf(gifts);
    gifts.forEach((g, i) => {
      const s = boxShape(g, 0, foot);
      flats.forEach((f, j) => {
        if (i === j) return;
        for (let o = 0; o < s.positions.length; o += 3) {
          expect(outsideFlat(f, s.positions[o]!, s.positions[o + 2]!), `gift ${i} has a corner inside gift ${j}`).toBeGreaterThan(0);
        }
      });
    });
  });
});
