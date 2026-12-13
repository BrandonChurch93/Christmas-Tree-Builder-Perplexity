// The light a strand's bulbs throw on what is near them: needles, wood, the wire, sockets, and whatever else a
// shader on the tree draws. One pool for each tree, whatever strands are on it.
//
// How it is held. The room round the bulbs is cut into cells (lookSettings.lights.pool.cell). Each cell names the
// bulbs nearest its middle, four at most, among those whose light can reach any place inside it. A second small
// picture holds every bulb's place, whether it is shown, and its colour as its mesh has it this frame. A shader
// reads its cell, then those bulbs, and no others: a place no bulb is near reads none and is lit by none.
//
// For any shader on the tree (the glass ornaments too): put BULB_POOL_GLSL before main, spread
// poolOf(tree).uniforms into the material's uniforms, and call poolOf(tree).sync() in the mesh's onBeforeRender.
// Places and directions are in the tree's own frame (metres, y up, the trunk on the y axis).
//   int n = bulbsAt(place, to, light);   // to[i].xyz the way to bulb i, to[i].w its distance, light[i] what arrives
//   vec3 glow = bulbGlowAt(place, -1);   // the sum of what arrives, whatever way a surface faces
import * as THREE from 'three';
import { lookSettings } from '../../core/lookSettings';
import type { GrownTree } from '../tree/grow';
import type { Strand } from './strand';

/** The shader piece: see the head of this file. */
export const BULB_POOL_GLSL = /* glsl */ `
precision highp sampler3D;
uniform sampler3D tBulbCells;
uniform sampler2D tBulbs;
uniform vec3 uBulbMin; // the corner of the cells
uniform vec4 uBulbCells; // how many cells each way, and one over a cell's size
uniform vec4 uBulbPool; // the strength, the soft radius squared, one over the reach squared, how many bulbs a place reads
int bulbsAt(vec3 at, out vec4 to[4], out vec3 light[4]) {
  int most = int(uBulbPool.w + 0.5);
  if (most == 0) return 0;
  vec3 cell = floor((at - uBulbMin) * uBulbCells.w);
  if (any(lessThan(cell, vec3(0.0))) || any(greaterThanEqual(cell, uBulbCells.xyz))) return 0;
  vec4 ids = texelFetch(tBulbCells, ivec3(cell), 0);
  int n = 0;
  for (int k = 0; k < 4; k += 1) {
    if (k >= most) break;
    int id = int(ids[k] + 0.5) - 1;
    if (id < 0) break;
    vec4 bulb = texelFetch(tBulbs, ivec2(0, id), 0);
    vec3 d = bulb.xyz - at;
    float dd = dot(d, d);
    // Whole at the glass, falling with the square of the distance, and gone at the reach.
    float left = max(1.0 - dd * uBulbPool.z, 0.0);
    float share = bulb.w * uBulbPool.x * left * left * uBulbPool.y / (dd + uBulbPool.y);
    if (share <= 0.0) continue;
    to[n] = vec4(d * inversesqrt(max(dd, 1e-10)), sqrt(dd));
    light[n] = texelFetch(tBulbs, ivec2(1, id), 0).rgb * share;
    n += 1;
  }
  return n;
}
vec3 bulbGlowAt(vec3 at, int skip) {
  int most = int(uBulbPool.w + 0.5);
  if (most == 0) return vec3(0.0);
  vec3 cell = floor((at - uBulbMin) * uBulbCells.w);
  if (any(lessThan(cell, vec3(0.0))) || any(greaterThanEqual(cell, uBulbCells.xyz))) return vec3(0.0);
  vec4 ids = texelFetch(tBulbCells, ivec3(cell), 0);
  vec3 glow = vec3(0.0);
  for (int k = 0; k < 4; k += 1) {
    if (k >= most) break;
    int id = int(ids[k] + 0.5) - 1;
    if (id < 0) break;
    if (id == skip) continue;
    vec4 bulb = texelFetch(tBulbs, ivec2(0, id), 0);
    vec3 d = bulb.xyz - at;
    float dd = dot(d, d);
    float left = max(1.0 - dd * uBulbPool.z, 0.0);
    glow += texelFetch(tBulbs, ivec2(1, id), 0).rgb * (bulb.w * uBulbPool.x * left * left * uBulbPool.y / (dd + uBulbPool.y));
  }
  return glow;
}`;

/** The uniforms of BULB_POOL_GLSL. The objects stay the same for a tree's whole life; their values change. */
export interface PoolUniforms extends Record<string, THREE.IUniform> {
  tBulbCells: { value: THREE.Data3DTexture };
  tBulbs: { value: THREE.DataTexture };
  uBulbMin: { value: THREE.Vector3 };
  uBulbCells: { value: THREE.Vector4 };
  uBulbPool: { value: THREE.Vector4 };
}

/** One strand's bulbs as the pool reads them. */
export interface PoolSource {
  strand: Pick<Strand, 'bulbs' | 'count'>;
  /** Numbers a bulb in `strand.bulbs`: x y z, then its share of the wire's length (BULB_FLOATS of ./strand). */
  floats: number;
  /** The colour of each bulb this frame, three numbers a bulb (the mesh's instance colours), or null for none yet. */
  colours(): THREE.InstancedBufferAttribute | null;
  /** Between which two shares of the wire's length the bulbs are shown. */
  range(): readonly [number, number];
}

export interface TreePool {
  uniforms: PoolUniforms;
  /** Bulbs of every strand in the pool. */
  readonly bulbs: number;
  /** Cells the room round the bulbs is cut into. */
  readonly cells: number;
  /** Puts a strand's bulbs in. The number handed back is where its first bulb stands in the pool; `remove` takes them out again. */
  add(source: PoolSource): { first: number; remove(): void };
  /** The quality level's ask from 0 to 1 (src/scenes/levels.ts): how many bulbs a place reads follows from it. */
  setDetail(detail: number): void;
  /** How many bulbs a place reads now: four, two or none. */
  readonly reads: number;
  /** Brings colours and shown bulbs up to this frame. Costs nothing when nothing changed. */
  sync(): void;
  dispose(): void;
}

function cellsTexture(data: Float32Array, nx: number, ny: number, nz: number): THREE.Data3DTexture {
  const t = new THREE.Data3DTexture(data, nx, ny, nz);
  t.format = THREE.RGBAFormat;
  t.type = THREE.FloatType;
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

function bulbsTexture(data: Float32Array, count: number): THREE.DataTexture {
  const t = new THREE.DataTexture(data, 2, Math.max(1, count), THREE.RGBAFormat, THREE.FloatType);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

/** How many bulbs a place reads at a quality level's detail. */
export function poolReads(detail: number): number {
  const P = lookSettings.lights.pool;
  return detail >= P.four ? 4 : detail >= P.two ? 2 : 0;
}

/**
 * The cells of a set of bulbs: for each cell the bulbs nearest its middle, four at most, among those within `reach`
 * of the cell's box, as their numbers plus one (0 for none). `places` holds x y z and one more number a bulb.
 */
export function poolCells(places: Float32Array, count: number, reach: number, cell: number): { data: Float32Array; min: [number, number, number]; n: [number, number, number] } {
  if (count === 0) return { data: new Float32Array(4), min: [0, 0, 0], n: [1, 1, 1] };
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count; i += 1) {
    for (let a = 0; a < 3; a += 1) {
      const v = places[i * 4 + a]!;
      if (v < lo[a]!) lo[a] = v;
      if (v > hi[a]!) hi[a] = v;
    }
  }
  const min: [number, number, number] = [lo[0]! - reach, lo[1]! - reach, lo[2]! - reach];
  const n: [number, number, number] = [0, 0, 0];
  for (let a = 0; a < 3; a += 1) n[a] = Math.max(1, Math.ceil((hi[a]! + reach - min[a]!) / cell));
  const cells = n[0] * n[1] * n[2];
  const data = new Float32Array(cells * 4);
  const far = new Float32Array(cells * 4).fill(Infinity);
  const reach2 = reach * reach;
  for (let i = 0; i < count; i += 1) {
    const x = places[i * 4]!;
    const y = places[i * 4 + 1]!;
    const z = places[i * 4 + 2]!;
    const from = [Math.max(0, Math.floor((x - reach - min[0]) / cell)), Math.max(0, Math.floor((y - reach - min[1]) / cell)), Math.max(0, Math.floor((z - reach - min[2]) / cell))];
    const to = [Math.min(n[0] - 1, Math.floor((x + reach - min[0]) / cell)), Math.min(n[1] - 1, Math.floor((y + reach - min[1]) / cell)), Math.min(n[2] - 1, Math.floor((z + reach - min[2]) / cell))];
    for (let cz = from[2]!; cz <= to[2]!; cz += 1) {
      for (let cy = from[1]!; cy <= to[1]!; cy += 1) {
        for (let cx = from[0]!; cx <= to[0]!; cx += 1) {
          // How far the bulb is from the cell's box: nothing when it is inside.
          const bx = Math.max(min[0] + cx * cell - x, 0, x - (min[0] + (cx + 1) * cell));
          const by = Math.max(min[1] + cy * cell - y, 0, y - (min[1] + (cy + 1) * cell));
          const bz = Math.max(min[2] + cz * cell - z, 0, z - (min[2] + (cz + 1) * cell));
          if (bx * bx + by * by + bz * bz >= reach2) continue;
          const mx = min[0] + (cx + 0.5) * cell - x;
          const my = min[1] + (cy + 0.5) * cell - y;
          const mz = min[2] + (cz + 0.5) * cell - z;
          const d = mx * mx + my * my + mz * mz;
          const o = (cx + n[0] * (cy + n[1] * cz)) * 4;
          // Nearest first; of two as near as each other the lower number stays ahead.
          let k = 4;
          while (k > 0 && d < far[o + k - 1]!) k -= 1;
          if (k === 4) continue;
          for (let j = 3; j > k; j -= 1) {
            far[o + j] = far[o + j - 1]!;
            data[o + j] = data[o + j - 1]!;
          }
          far[o + k] = d;
          data[o + k] = i + 1;
        }
      }
    }
  }
  return { data, min, n };
}

function makePool(): TreePool {
  const P = lookSettings.lights.pool;
  const uniforms: PoolUniforms = {
    tBulbCells: { value: cellsTexture(new Float32Array(4), 1, 1, 1) },
    tBulbs: { value: bulbsTexture(new Float32Array(8), 1) },
    uBulbMin: { value: new THREE.Vector3() },
    uBulbCells: { value: new THREE.Vector4(1, 1, 1, 1 / P.cell) },
    uBulbPool: { value: new THREE.Vector4(P.strength, P.soft * P.soft, 1 / (P.reach * P.reach), 0) },
  };
  interface Held { source: PoolSource; first: number; version: number; from: number; to: number }
  const held: Held[] = [];
  let data = new Float32Array(8);
  let total = 0;
  let cells = 1;
  let reads = poolReads(1);
  const told = (): void => {
    uniforms.uBulbPool.value.w = total > 0 ? reads : 0;
  };
  // The bulbs' places and the cells are made again whenever a strand comes or goes.
  const lay = (): void => {
    total = 0;
    for (const h of held) {
      h.first = total;
      h.version = -1;
      total += h.source.strand.count;
    }
    data = new Float32Array(Math.max(1, total) * 8);
    const places = new Float32Array(Math.max(1, total) * 4);
    for (const h of held) {
      const s = h.source.strand;
      for (let i = 0; i < s.count; i += 1) {
        const o = (h.first + i) * 8;
        for (let a = 0; a < 3; a += 1) {
          data[o + a] = s.bulbs[i * h.source.floats + a]!;
          places[(h.first + i) * 4 + a] = s.bulbs[i * h.source.floats + a]!;
        }
      }
    }
    const made = poolCells(places, total, P.reach, P.cell);
    cells = made.n[0] * made.n[1] * made.n[2];
    uniforms.tBulbCells.value.dispose();
    uniforms.tBulbCells.value = cellsTexture(made.data, made.n[0], made.n[1], made.n[2]);
    uniforms.tBulbs.value.dispose();
    uniforms.tBulbs.value = bulbsTexture(data, total);
    uniforms.uBulbMin.value.set(made.min[0], made.min[1], made.min[2]);
    uniforms.uBulbCells.value.set(made.n[0], made.n[1], made.n[2], 1 / P.cell);
    told();
  };
  return {
    uniforms,
    get bulbs() {
      return total;
    },
    get cells() {
      return cells;
    },
    get reads() {
      return total > 0 ? reads : 0;
    },
    add(source) {
      const h: Held = { source, first: 0, version: -1, from: NaN, to: NaN };
      held.push(h);
      lay();
      return {
        get first() {
          return h.first;
        },
        remove() {
          const at = held.indexOf(h);
          if (at < 0) return;
          held.splice(at, 1);
          lay();
        },
      };
    },
    setDetail(detail) {
      reads = poolReads(detail);
      told();
    },
    sync() {
      let changed = false;
      for (const h of held) {
        const colours = h.source.colours();
        const [from, to] = h.source.range();
        const version = colours ? colours.version : 0;
        if (version === h.version && from === h.from && to === h.to) continue;
        h.version = version;
        h.from = from;
        h.to = to;
        const s = h.source.strand;
        const c = colours ? (colours.array as Float32Array) : null;
        for (let i = 0; i < s.count; i += 1) {
          const o = (h.first + i) * 8;
          const share = s.bulbs[i * h.source.floats + 3]!;
          data[o + 3] = share >= from && share < to ? 1 : 0;
          // The light is the bulb's colour drawn part of the way to a white as bright.
          const r = c ? c[i * 3]! : 0;
          const g = c ? c[i * 3 + 1]! : 0;
          const b = c ? c[i * 3 + 2]! : 0;
          const grey = (0.2126 * r + 0.7152 * g + 0.0722 * b) * P.white;
          data[o + 4] = r * (1 - P.white) + grey;
          data[o + 5] = g * (1 - P.white) + grey;
          data[o + 6] = b * (1 - P.white) + grey;
        }
        changed = true;
      }
      if (changed) uniforms.tBulbs.value.needsUpdate = true;
    },
    dispose() {
      held.length = 0;
      uniforms.tBulbCells.value.dispose();
      uniforms.tBulbs.value.dispose();
    },
  };
}

const POOLS = new WeakMap<GrownTree, TreePool>();

/** The pool of a tree's bulbs: made empty the first time it is asked for, and filled by each strand built on the tree. */
export function poolOf(tree: GrownTree): TreePool {
  let pool = POOLS.get(tree);
  if (!pool) {
    pool = makePool();
    POOLS.set(tree, pool);
  }
  return pool;
}

/** A pool with no bulb in it, for needles that stand on no grown tree (a study's single shoot). */
export function emptyPool(): TreePool {
  return makePool();
}
