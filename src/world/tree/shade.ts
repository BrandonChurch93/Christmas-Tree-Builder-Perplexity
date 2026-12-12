// The shade a crown gives itself (kit/03-METHOD.md, The tree). Worked out once, when a tree is grown, from its own
// twigs: the room about the tree is cut into small boxes, each box knows how much twig it holds, and from the middle
// of every box a handful of straight lines is walked to the sky and to each light. What the twigs on the way let
// through is kept for the box. So the inside of the crown is dark, the tips are lit, and the gaps between tiers
// read as gaps. Pure numbers, only the exact functions: Node and the page work out the same shade.
import * as exact from '../../core/exact';
import { lookSettings } from '../../core/lookSettings';
import { TWIG_FLOATS } from './grow';

export interface CrownShade {
  /** The corner of the first box, and the side of a box, in metres. */
  min: readonly [number, number, number];
  cell: number;
  /** Boxes along x, y and z. */
  nx: number;
  ny: number;
  nz: number;
  /** For each box, how much of the sky it sees: 0 none, 255 all. */
  sky: Uint8Array;
  /** For each box, four numbers: how much of each light arrives, 0 none, 255 all. */
  lit: Uint8Array;
}

/** The lines walked to the sky: a direction and how much it counts. Straight up counts most. */
const SKY: readonly (readonly [number, number, number, number])[] = (() => {
  const list: [number, number, number, number][] = [[0, 1, 0, 1]];
  const ring = (count: number, lift: number, turn: number, weight: number): void => {
    for (let i = 0; i < count; i += 1) {
      const a = turn + (i / count) * Math.PI * 2;
      const l = (lift * Math.PI) / 180;
      list.push([exact.cos(a) * exact.cos(l), exact.sin(l), exact.sin(a) * exact.cos(l), weight]);
    }
  };
  ring(4, 52, 0.4, 0.8);
  ring(6, 16, 0.1, 0.5);
  return list;
})();

/** The shade of a crown from its drawn twigs (TWIG_FLOATS a twig) and the places of the four lights. */
export function crownShade(twigs: Float32Array, lights: readonly (readonly [number, number, number])[]): CrownShade {
  const S = lookSettings.fraser.shade;
  const cell = S.cell;
  const count = twigs.length / TWIG_FLOATS;
  let x0 = Infinity; let y0 = Infinity; let z0 = Infinity;
  let x1 = -Infinity; let y1 = -Infinity; let z1 = -Infinity;
  for (let i = 0; i < count; i += 1) {
    const o = i * TWIG_FLOATS;
    for (let e = 0; e < 2; e += 1) {
      const x = twigs[o]! + twigs[o + 3]! * twigs[o + 6]! * e;
      const y = twigs[o + 1]! + twigs[o + 4]! * twigs[o + 6]! * e;
      const z = twigs[o + 2]! + twigs[o + 5]! * twigs[o + 6]! * e;
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
  }
  if (count === 0) { x0 = 0; y0 = 0; z0 = 0; x1 = 0; y1 = 0; z1 = 0; }
  // Two boxes of air round the crown, and down to the floor so the trunk below the skirt has its shade too.
  const pad = cell * 2;
  x0 -= pad; z0 -= pad; x1 += pad; y1 += pad; z1 += pad;
  y0 = Math.min(y0 - pad, 0);
  const nx = Math.max(1, Math.ceil((x1 - x0) / cell));
  const ny = Math.max(1, Math.ceil((y1 - y0) / cell));
  const nz = Math.max(1, Math.ceil((z1 - z0) / cell));
  const n = nx * ny * nz;
  // How much twig each box holds, in metres of twig. A twig is laid down as four points, each shared by the eight
  // boxes round it.
  const dense = new Float32Array(n);
  for (let i = 0; i < count; i += 1) {
    const o = i * TWIG_FLOATS;
    const len = twigs[o + 6]!;
    for (let k = 0; k < 4; k += 1) {
      const t = (k + 0.5) / 4;
      const fx = (twigs[o]! + twigs[o + 3]! * len * t - x0) / cell - 0.5;
      const fy = (twigs[o + 1]! + twigs[o + 4]! * len * t - y0) / cell - 0.5;
      const fz = (twigs[o + 2]! + twigs[o + 5]! * len * t - z0) / cell - 0.5;
      const ix = Math.floor(fx); const iy = Math.floor(fy); const iz = Math.floor(fz);
      const tx = fx - ix; const ty = fy - iy; const tz = fz - iz;
      for (let c = 0; c < 8; c += 1) {
        const cx = ix + (c & 1); const cy = iy + ((c >> 1) & 1); const cz = iz + ((c >> 2) & 1);
        if (cx < 0 || cy < 0 || cz < 0 || cx >= nx || cy >= ny || cz >= nz) continue;
        const w = ((c & 1) ? tx : 1 - tx) * (((c >> 1) & 1) ? ty : 1 - ty) * (((c >> 2) & 1) ? tz : 1 - tz);
        dense[cx + nx * (cy + ny * cz)]! += (len / 4) * w;
      }
    }
  }
  // What a line lets through, from a place, along a unit direction, for at most a length.
  const through = (x: number, y: number, z: number, dx: number, dy: number, dz: number, most: number): number => {
    let blocked = 0;
    for (let s = cell * S.clear; s < most; s += cell) {
      const cx = Math.floor((x + dx * s - x0) / cell);
      const cy = Math.floor((y + dy * s - y0) / cell);
      const cz = Math.floor((z + dz * s - z0) / cell);
      if (cx < 0 || cy < 0 || cz < 0 || cx >= nx || cy >= ny || cz >= nz) break;
      blocked += dense[cx + nx * (cy + ny * cz)]!;
      if (blocked * S.block > S.deep) return 0;
    }
    return exact.exp(-blocked * S.block);
  };
  const sky = new Uint8Array(n);
  const lit = new Uint8Array(n * 4);
  let weights = 0;
  for (const d of SKY) weights += d[3];
  const far = (nx + ny + nz) * cell;
  for (let iz = 0; iz < nz; iz += 1) {
    for (let iy = 0; iy < ny; iy += 1) {
      for (let ix = 0; ix < nx; ix += 1) {
        const i = ix + nx * (iy + ny * iz);
        const x = x0 + (ix + 0.5) * cell;
        const y = y0 + (iy + 0.5) * cell;
        const z = z0 + (iz + 0.5) * cell;
        let open = 0;
        for (const d of SKY) open += d[3] * through(x, y, z, d[0], d[1], d[2], far);
        sky[i] = Math.round((255 * open) / weights);
        for (let l = 0; l < 4; l += 1) {
          const at = lights[l];
          if (!at) { lit[i * 4 + l] = 255; continue; }
          const lx = at[0] - x; const ly = at[1] - y; const lz = at[2] - z;
          const len = exact.hypot(lx, ly, lz) || 1;
          lit[i * 4 + l] = Math.round(255 * through(x, y, z, lx / len, ly / len, lz / len, len));
        }
      }
    }
  }
  return { min: [x0, y0, z0], cell, nx, ny, nz, sky, lit };
}

/** The shade at a place, weighed from the eight boxes round it: the share of the sky seen and of each light, 0 to 1. */
export function shadeAt(shade: CrownShade, x: number, y: number, z: number): { sky: number; lit: [number, number, number, number] } {
  const fx = Math.min(shade.nx - 1, Math.max(0, (x - shade.min[0]) / shade.cell - 0.5));
  const fy = Math.min(shade.ny - 1, Math.max(0, (y - shade.min[1]) / shade.cell - 0.5));
  const fz = Math.min(shade.nz - 1, Math.max(0, (z - shade.min[2]) / shade.cell - 0.5));
  const ix = Math.min(shade.nx - 1, Math.floor(fx)); const iy = Math.min(shade.ny - 1, Math.floor(fy)); const iz = Math.min(shade.nz - 1, Math.floor(fz));
  const tx = fx - ix; const ty = fy - iy; const tz = fz - iz;
  let sky = 0;
  const lit: [number, number, number, number] = [0, 0, 0, 0];
  for (let c = 0; c < 8; c += 1) {
    const cx = Math.min(shade.nx - 1, ix + (c & 1));
    const cy = Math.min(shade.ny - 1, iy + ((c >> 1) & 1));
    const cz = Math.min(shade.nz - 1, iz + ((c >> 2) & 1));
    const w = ((c & 1) ? tx : 1 - tx) * (((c >> 1) & 1) ? ty : 1 - ty) * (((c >> 2) & 1) ? tz : 1 - tz);
    const i = cx + shade.nx * (cy + shade.ny * cz);
    sky += (w * shade.sky[i]!) / 255;
    for (let l = 0; l < 4; l += 1) lit[l]! += (w * shade.lit[i * 4 + l]!) / 255;
  }
  // Eight weights add up to one but for the last bit of a number: no share is over all.
  for (let l = 0; l < 4; l += 1) lit[l] = Math.min(1, lit[l]!);
  return { sky: Math.min(1, sky), lit };
}
