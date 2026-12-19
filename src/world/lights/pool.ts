// The light a strand's bulbs throw on what is near them: needles, wood, the wire, sockets, and whatever else a
// shader on the tree draws. One pool for each tree, whatever strands are on it.
//
// How it is held. The room round the bulbs is cut into cells (lookSettings.lights.pool.cell). Each cell names the
// bulbs nearest its middle, four at most, among those whose light can reach any place inside it. A second small
// picture holds every bulb's place, whether it is shown, and its colour as its mesh has it this frame. A shader
// reads its cell, then those bulbs, and no others: a place no bulb is near reads none and is lit by none.
//
// The far light. A third picture, small and in depth (lookSettings.lights.far), holds what arrives at each place from
// ALL the bulbs, thinned by the needles on the way: the glow a lit tree has between its points. It is made again
// only when a strand comes or goes or the bulbs change their hue; a strand that dims, blinks or fades scales it by
// one number. It also holds how far up the strand the bulbs that light a place are, so a strand shown part of the
// way lights only that part. It is read at every quality level. No light is counted twice: what the far light
// already holds of a bulb is taken off that bulb's own near light. At the level where a place reads no bulb of its
// own the far light holds each bulb's near light as well, as far as a cell can, and is made again for that level.
//
// The amount (lookSettings.lights.amount, lightByAmount). Past 600 bulbs in the fullest strand held, the thrown
// light is weaker and the far light fades and reaches farther, by a straight line to 800 bulbs: more lamps, each
// throwing less and wider, so the fir between them does not wash. Up to 600 bulbs the numbers are the pool's and
// the far rule's own, and nothing here moves.
//
// The pools (the look word `pools`, a trial that is off; lookSettings.lights.pools). With it a bulb's near light
// is thinned by the needles between the bulb and the place, as the far light is, and where a place reads a bulb of
// its own the far light is held back to a share of itself. The far light's picture is not made otherwise: one
// number scales it. Every shader that reads the pool reads the same, by the same names.
//
// For any shader on the tree (the glass ornaments too): put BULB_POOL_GLSL before main, spread
// poolOf(tree).uniforms into the material's uniforms, and call poolOf(tree).sync() in the mesh's onBeforeRender.
// Places and directions are in the tree's own frame (metres, y up, the trunk on the y axis).
//   int n = bulbsAt(place, to, light);   // to[i].xyz the way to bulb i, to[i].w its distance, light[i] what arrives
//   vec3 far = bulbFarAt(place);         // what arrives from all the bulbs together, from no one way
//   vec3 glow = bulbGlowAt(place, -1);   // the sum of both, whatever way a surface faces
import * as exact from '../../core/exact';
import * as THREE from 'three';
import { amountOn, farRule, lightByAmount, lookOn, lookSettings, type FarRule, type LightByAmount } from '../../core/lookSettings';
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
uniform float uBulbThin; // one over the length the needles between thin a bulb's near light by; 0 when they do not
uniform sampler3D tBulbFar;
uniform vec3 uFarMin; // the corner of the far light's room
uniform vec3 uFarInv; // one over that room's size
uniform vec4 uBulbFar; // how much of the far light is on, between which two shares of the strand, and how soft that edge is
uniform vec4 uFarShape; // the core squared, one over the fade, one over the reach squared, the strength times the soft radius squared
// What the far light already holds of one bulb this far off.
float bulbFarOf(float dd) {
  if (uBulbFar.x <= 0.0) return 0.0;
  float left = max(1.0 - dd * uFarShape.z, 0.0);
  return uFarShape.w * left * left * exp(-sqrt(dd) * uFarShape.y) / (dd + uFarShape.x);
}
vec3 bulbFarAt(vec3 at) {
  if (uBulbFar.x <= 0.0) return vec3(0.0);
  vec3 uvw = (at - uFarMin) * uFarInv;
  if (any(lessThan(uvw, vec3(0.0))) || any(greaterThan(uvw, vec3(1.0)))) return vec3(0.0);
  vec4 far = texture(tBulbFar, uvw);
  float shown = smoothstep(uBulbFar.y - uBulbFar.w, uBulbFar.y, far.a) * (1.0 - smoothstep(uBulbFar.z, uBulbFar.z + uBulbFar.w, far.a));
  return far.rgb * (uBulbFar.x * shown);
}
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
    float near = uBulbPool.x * left * left * uBulbPool.y / (dd + uBulbPool.y);
    // The needles between the bulb and this place thin it (the look word pools).
    if (uBulbThin > 0.0) near *= exp(-sqrt(dd) * uBulbThin);
    float share = bulb.w * max(near - bulbFarOf(dd), 0.0);
    if (share <= 0.0) continue;
    to[n] = vec4(d * inversesqrt(max(dd, 1e-10)), sqrt(dd));
    light[n] = texelFetch(tBulbs, ivec2(1, id), 0).rgb * share;
    n += 1;
  }
  return n;
}
vec3 bulbGlowAt(vec3 at, int skip) {
  vec3 glow = bulbFarAt(at);
  int most = int(uBulbPool.w + 0.5);
  if (most == 0) return glow;
  vec3 cell = floor((at - uBulbMin) * uBulbCells.w);
  if (any(lessThan(cell, vec3(0.0))) || any(greaterThanEqual(cell, uBulbCells.xyz))) return glow;
  vec4 ids = texelFetch(tBulbCells, ivec3(cell), 0);
  for (int k = 0; k < 4; k += 1) {
    if (k >= most) break;
    int id = int(ids[k] + 0.5) - 1;
    if (id < 0) break;
    if (id == skip) continue;
    vec4 bulb = texelFetch(tBulbs, ivec2(0, id), 0);
    vec3 d = bulb.xyz - at;
    float dd = dot(d, d);
    float left = max(1.0 - dd * uBulbPool.z, 0.0);
    float near = uBulbPool.x * left * left * uBulbPool.y / (dd + uBulbPool.y);
    if (uBulbThin > 0.0) near *= exp(-sqrt(dd) * uBulbThin);
    glow += texelFetch(tBulbs, ivec2(1, id), 0).rgb * (bulb.w * max(near - bulbFarOf(dd), 0.0));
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
  uBulbThin: { value: number };
  uBulbKnee: { value: THREE.Vector2 };
  tBulbFar: { value: THREE.Data3DTexture };
  uFarMin: { value: THREE.Vector3 };
  uFarInv: { value: THREE.Vector3 };
  uBulbFar: { value: THREE.Vector4 };
  uFarShape: { value: THREE.Vector4 };
  uBulbWarm: { value: THREE.Vector2 };
}

/** The far light is drawn while this is true. Nothing but a study sets it false, to tell what the far light costs and gives. */
export const bulbFar = { on: true };

/** One strand's bulbs as the pool reads them. */
export interface PoolSource {
  strand: Pick<Strand, 'bulbs' | 'count'>;
  /** Numbers a bulb in `strand.bulbs`: x y z, then its share of the wire's length (BULB_FLOATS of ./strand). */
  floats: number;
  /** The colour of each bulb this frame, three numbers a bulb (the mesh's instance colours), or null for none yet. */
  colours(): THREE.InstancedBufferAttribute | null;
  /** Between which two shares of the wire's length the bulbs are shown. */
  range(): readonly [number, number];
  /**
   * Above which colour (its largest part) one bulb's light at its glass bends over, in the colours' own measure, or
   * 0 or left out for no bend (the look word sparkletwo: the light a flashing lamp throws close to itself).
   */
  knee?(): number;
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
  /**
   * Bytes the far light's picture holds, how many times it was made since the tree was grown, and how many times
   * the picture that stood was rescaled in place of a making (the look word `farscale`). The look word `farslice`:
   * how many pictures were put in place that were made over several frames, how many lamps those frames added in
   * all, and whether one is being made now.
   */
  readonly far: { bytes: number; made: number; cells: readonly [number, number, number]; scaled: number; sliced: number; added: number; slicing: boolean };
  /** Brings colours and shown bulbs up to this frame. Costs nothing when nothing changed. */
  sync(): void;
  /**
   * Whether the frame about to be drawn is a film frame or a still (true: nothing waits, the far light is made the
   * moment it is stale) or a frame of the live page (false: the far light may rest while the amount moves, see
   * lookSettings.lights.farRest). Never told, it is true.
   */
  setWhole(on: boolean): void;
  /** What setWhole told last: true on a film frame or a still, false on a frame of the live page. Never told, true. */
  readonly whole: boolean;
  /** True while the far light of the amount before is shown and the new one waits for the amount to rest. */
  readonly farWaits: boolean;
  /** Half the fir's height in metres: how far over its foot its middle stands. */
  readonly middle: number;
  /**
   * The look word `phone`: the needles tell, before they draw, the pixels a metre takes at the fir. Where no place
   * reads a lamp of its own the share of the far light a needle takes goes by them (phoneLift); elsewhere nothing
   * moves. Never told, nothing moves.
   */
  small(pixelsAMetre: number): void;
  dispose(): void;
}

/** The clock the far light rests by, in milliseconds: the page's own, or none where there is no page clock. */
let restClock: (() => number) | null = typeof performance !== 'undefined' && typeof performance.now === 'function' ? () => performance.now() : null;

/** Another clock for the far light's rest, or none (null): with none the far light never waits. The tests give their own. */
export function setFarClock(next: (() => number) | null): void {
  restClock = next;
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

function farTexture(data: Uint16Array, nx: number, ny: number, nz: number): THREE.Data3DTexture {
  const t = new THREE.Data3DTexture(data, nx, ny, nz);
  t.format = THREE.RGBAFormat;
  t.type = THREE.HalfFloatType;
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.wrapR = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}

/** What the far light holds of one bulb `dd` metres squared away, for a bulb of strength 1 and soft radius 1, by the far rule `F` (left out: the rule as it stands, with no amount). */
export function farOfOne(dd: number, F: FarRule = farRule()): number {
  const left = Math.max(1 - dd / (F.reach * F.reach), 0);
  return (left * left * exact.exp(-Math.sqrt(dd) / F.fade)) / (dd + F.core * F.core);
}

/**
 * What the far light holds of one bulb where a place reads no bulb of its own (the lightest level): the far light
 * or the bulb's own near light, whichever is more, so the tree keeps the light the nearest bulbs would have given.
 * No cell holds a place nearer its bulb than half its own width. For a bulb of strength 1 and soft radius 1.
 */
export function wholeOfOne(dd: number, F: FarRule = farRule()): number {
  const P = lookSettings.lights.pool;
  const least = Math.max(dd, F.cell * F.cell * 0.25);
  const left = Math.max(1 - least / (P.reach * P.reach), 0);
  return Math.max(farOfOne(dd, F), (left * left) / (least + P.soft * P.soft));
}

// The far light of one bulb by its distance squared, in steps of the reach squared: looked up, not worked out, for
// every bulb and every cell near it.
const FAR_STEPS = 2048;
const farTables = new Map<string, Float32Array>();
function farSteps(whole: boolean, F: FarRule): Float32Array {
  const P = lookSettings.lights.pool;
  const key = `${F.reach} ${F.fade} ${F.core} ${whole ? `${F.cell} ${P.reach} ${P.soft}` : ''}`;
  let values = farTables.get(key);
  if (!values) {
    values = new Float32Array(FAR_STEPS + 1);
    for (let i = 0; i < FAR_STEPS; i += 1) {
      const dd = ((i + 0.5) / FAR_STEPS) * F.reach * F.reach;
      values[i] = whole ? wholeOfOne(dd, F) : farOfOne(dd, F);
    }
    farTables.set(key, values);
  }
  return values;
}

/**
 * The far light of a set of bulbs: at the middle of every cell the light of all the bulbs within reach, each by
 * `farOfOne` times `gain` (by `wholeOfOne` when `whole` is asked), and in the fourth number how far up the strand
 * those bulbs are (their shares, weighed by their light). `places` holds x y z and its share of the strand a bulb,
 * `light` three numbers a bulb. Half floats.
 */
export function farLight(places: Float32Array, light: Float32Array, count: number, gain: number, whole = false, F: FarRule = farRule()): { data: Uint16Array; sums: Float32Array; min: [number, number, number]; n: [number, number, number] } {
  if (count === 0) return { data: new Uint16Array(4), sums: new Float32Array(4), min: [0, 0, 0], n: [1, 1, 1] };
  const into = farBegin(places, count, F);
  farAdd(into, places, light, 0, count, gain, whole, F);
  return { data: farEnd(into), sums: into.sums, min: into.min, n: into.n };
}

/**
 * The far light in three steps (decision (1725), the look word `farslice`): `farBegin` lays the box and the empty
 * sums for a set of bulbs, `farAdd` adds the bulbs from one number up to another, `farEnd` makes the half floats.
 * farLight is the three with every bulb added at once; added in parts, in the same order, the sums are the same
 * to the bit.
 */
export interface FarSums { min: [number, number, number]; n: [number, number, number]; cells: number; sums: Float32Array; weight: Float32Array }
export function farBegin(places: Float32Array, count: number, F: FarRule = farRule()): FarSums {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count; i += 1) {
    for (let a = 0; a < 3; a += 1) {
      const v = places[i * 4 + a]!;
      if (v < lo[a]!) lo[a] = v;
      if (v > hi[a]!) hi[a] = v;
    }
  }
  const cell = F.cell;
  const reach = F.reach;
  const min: [number, number, number] = [lo[0]! - reach, lo[1]! - reach, lo[2]! - reach];
  const n: [number, number, number] = [0, 0, 0];
  for (let a = 0; a < 3; a += 1) n[a] = Math.max(1, Math.ceil((hi[a]! + reach - min[a]!) / cell));
  const cells = n[0] * n[1] * n[2];
  const sums = new Float32Array(cells * 4);
  const weight = new Float32Array(cells);
  return { min, n, cells, sums, weight };
}
export function farAdd(into: FarSums, places: Float32Array, light: Float32Array, from: number, to: number, gain: number, whole = false, F: FarRule = farRule()): void {
  const { min, n, sums, weight } = into;
  const cell = F.cell;
  const reach = F.reach;
  const steps = farSteps(whole, F);
  const toStep = FAR_STEPS / (reach * reach);
  for (let i = from; i < to; i += 1) {
    const x = places[i * 4]!;
    const y = places[i * 4 + 1]!;
    const z = places[i * 4 + 2]!;
    const share = places[i * 4 + 3]!;
    const r = light[i * 3]! * gain;
    const g = light[i * 3 + 1]! * gain;
    const b = light[i * 3 + 2]! * gain;
    // The middles of the cells within reach of the bulb.
    const x0 = Math.max(0, Math.ceil((x - reach - min[0]) / cell - 0.5));
    const y0 = Math.max(0, Math.ceil((y - reach - min[1]) / cell - 0.5));
    const z0 = Math.max(0, Math.ceil((z - reach - min[2]) / cell - 0.5));
    const x1 = Math.min(n[0] - 1, Math.floor((x + reach - min[0]) / cell - 0.5));
    const y1 = Math.min(n[1] - 1, Math.floor((y + reach - min[1]) / cell - 0.5));
    const z1 = Math.min(n[2] - 1, Math.floor((z + reach - min[2]) / cell - 0.5));
    for (let cz = z0; cz <= z1; cz += 1) {
      const dz = min[2] + (cz + 0.5) * cell - z;
      for (let cy = y0; cy <= y1; cy += 1) {
        const dy = min[1] + (cy + 0.5) * cell - y;
        const dyz = dy * dy + dz * dz;
        let o = x0 + n[0] * (cy + n[1] * cz);
        for (let cx = x0; cx <= x1; cx += 1, o += 1) {
          const dx = min[0] + (cx + 0.5) * cell - x;
          const at = (dx * dx + dyz) * toStep;
          if (at >= FAR_STEPS) continue;
          const k = steps[at | 0]!;
          sums[o * 4] += r * k;
          sums[o * 4 + 1] += g * k;
          sums[o * 4 + 2] += b * k;
          sums[o * 4 + 3] += share * k;
          weight[o] += k;
        }
      }
    }
  }
}
export function farEnd(into: FarSums): Uint16Array {
  const { cells, sums, weight } = into;
  const data = new Uint16Array(cells * 4);
  for (let o = 0; o < cells; o += 1) {
    const w = weight[o]!;
    if (w > 0) sums[o * 4 + 3] = sums[o * 4 + 3]! / w;
    for (let a = 0; a < 4; a += 1) data[o * 4 + a] = THREE.DataUtils.toHalfFloat(sums[o * 4 + a]!);
  }
  return data;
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

const lumaOf = (r: number, g: number, b: number): number => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/**
 * The far lamp's swell on a small picture (the look word `phone`, lookSettings.lights.phoneTrial): the swell it
 * is drawn with at the level whose places read no lamp of their own, by the pixels a metre takes at the fir.
 * Whole at `whole` of them or more, less in proportion below, and never under 1: the glass's own size at its
 * least width. A count that is no number, or none, leaves the swell whole.
 */
export function phoneSwell(swell: number, pixelsAMetre: number): number {
  const whole = lookSettings.lights.phoneTrial.whole;
  if (!(pixelsAMetre > 0) || !(pixelsAMetre < whole)) return swell;
  return Math.max(1, (swell * pixelsAMetre) / whole);
}

/**
 * The wide light a needle takes on a small picture (the look word `phone`, lookSettings.lights.phoneTrial.lift):
 * what the share of the far light is multiplied by at the level whose places read no lamp of their own. There a
 * swollen lamp's glow lit the fir; as the swell falls with the fir's size the needles take more of the lamps'
 * wide light instead: 1 at `whole` pixels a metre or more, and 1 + the lift times the share of `whole` that is
 * wanting below. The lift goes by the amount as the warm pool's far share does (warmByAmount): `lift[0]` up to
 * 600 bulbs, a straight line to `lift[1]` at 800 (`share` is the amount's own, lightByAmount). A count that is no
 * number, or none, leaves it 1.
 */
export function phoneLift(pixelsAMetre: number, share: number): number {
  const PH = lookSettings.lights.phoneTrial;
  if (!(pixelsAMetre > 0) || !(pixelsAMetre < PH.whole)) return 1;
  const lift = PH.lift[0] + (PH.lift[1] - PH.lift[0]) * Math.min(1, Math.max(0, share));
  return 1 + lift * (1 - pixelsAMetre / PH.whole);
}

/**
 * The pixels a metre takes at a place `away` metres from the lens, in a picture `rows` high whose lens has the
 * projection's own measure `lens` (its matrix's sixth number, 1 over the tangent of half its angle).
 */
export function pixelsAMetreAt(rows: number, lens: number, away: number): number {
  return (rows * lens) / 2 / Math.max(away, 1e-6);
}

/**
 * The warm pool by the amount (lookSettings.lights.warmTrial): what a lamp's own near light on a needle is
 * multiplied by, and the share of the far light a needle takes. The near light stands at the level `near` up to
 * 600 bulbs, and past them it falls by the power `ease` of the amount's own lowering, far less than the wide
 * light does: a lamp lights the needles beside it nearly as strongly on a full fir. Past the rule's end (a strand
 * that counts for more than 800, as on the 6 ft fir, whose lamps sit closer) it falls by the power `past` of the
 * further lowering: the pools of lamps that close lie over each other. The far light's share goes
 * by a straight line from `far[0]` up to 600 bulbs to `far[1]` at 800. Off (no word, or a level whose places read
 * no lamp of their own) it is 1 and 1: nothing moves.
 */
export function warmByAmount(amount: LightByAmount, on: boolean): [number, number] {
  if (!on) return [1, 1];
  const W = lookSettings.lights.warmTrial;
  const P = lookSettings.lights.pool;
  const end = lookSettings.lights.amount.strength;
  const level = W.near * exact.pow(Math.max(amount.strength, end) / P.strength, W.ease) * exact.pow(Math.min(amount.strength, end) / end, W.past);
  // The tree's light (the look word `lit`, lookSettings.lights.litTrial.far): the far light's share times the trial's.
  const far = (W.far[0] + (W.far[1] - W.far[0]) * amount.share) * (lookOn('lit') ? lookSettings.lights.litTrial.far : 1);
  return [level / amount.strength, far];
}

/**
 * The share of the warm tint a lamp's near light on a needle takes (the look word `warm`; decision (388), point
 * 3), by the lamp's own light as the pool holds it: 1 for a lamp as warm as Warm White (red over blue by
 * `warmTrial.full` of their sum, or more), 0 for one with no more red than blue, a straight line between. The
 * needles' shader reads the same rule (src/world/tree/fraser.ts, WARM_FULL). A dark lamp takes none and gives none.
 */
export function tintShare(r: number, b: number): number {
  const warmth = (r - b) / Math.max(lookSettings.lights.warmTrial.full * (r + b), 1e-9);
  return warmth >= 1 ? 1 : Math.max(warmth, 0);
}

/**
 * THE FAR LIGHT RESCALED (the look word `farscale`; decision (1721)). The far light is a plain sum over the lamps,
 * each lamp's light times what the far rule holds of it at a cell. So where the lamps stand at the places the
 * picture was made for, and every place's light now is its light then times one and the same three numbers (red,
 * green, blue), the picture now is the picture then times those numbers: `farScaled` gives it, cell by cell, with
 * the fourth number (how far up the strand) as it stood. Half floats in, half floats out: against a picture made
 * whole it is off by the rounding of a half float twice at most, a part in a thousand of a cell's own value.
 */
export function farScaled(picture: Uint16Array, by: readonly [number, number, number]): Uint16Array {
  const out = new Uint16Array(picture.length);
  // A cell's value comes many times over: each half float is worked out once a channel.
  const seen: Int32Array[] = [new Int32Array(65536).fill(-1), new Int32Array(65536).fill(-1), new Int32Array(65536).fill(-1)];
  for (let o = 0; o < picture.length; o += 4) {
    for (let a = 0; a < 3; a += 1) {
      const v = picture[o + a]!;
      let to = seen[a]![v]!;
      if (to < 0) {
        to = THREE.DataUtils.toHalfFloat(THREE.DataUtils.fromHalfFloat(v) * by[a]!);
        seen[a]![v] = to;
      }
      out[o + a] = to;
    }
    out[o + 3] = picture[o + 3]!;
  }
  return out;
}

// Every half float as the number it stands for, made once: for adding to a picture that stands, cell by cell.
let halfValues: Float32Array | null = null;
function halves(): Float32Array {
  if (!halfValues) {
    halfValues = new Float32Array(65536);
    for (let i = 0; i < 65536; i += 1) halfValues[i] = THREE.DataUtils.fromHalfFloat(i);
  }
  return halfValues;
}

// The frames of the live page, for the far light in slices (the word farslice): every part of a tree asks the
// pool before it is drawn, many times a frame, and a frame is to add lamps once. Where the page has a frame call
// the frames are counted by it, for as long as a pool asks; where it has none (node), the far clock tells them.
let sliceFrame = 0;
let sliceAsked = false;
let sliceRuns = false;
const sliceTick = (): void => {
  sliceFrame += 1;
  if (sliceAsked) {
    sliceAsked = false;
    requestAnimationFrame(sliceTick);
  } else sliceRuns = false;
};
/** The frame's mark for a pool that makes its far light in slices: the frame's number, or the far clock's reading; null where there is neither. */
function sliceMark(): { byFrame: boolean; at: number } | null {
  if (typeof requestAnimationFrame === 'function') {
    sliceAsked = true;
    if (!sliceRuns) {
      sliceRuns = true;
      requestAnimationFrame(sliceTick);
    }
    return { byFrame: true, at: sliceFrame };
  }
  return restClock ? { byFrame: false, at: restClock() } : null;
}

/** How near a place's light must be to the one ratio for the far light to be rescaled, as a share of the brightest place's light. */
export const FAR_SCALE_WITHIN = 1e-5;

function makePool(heightFt: number = lookSettings.lights.amount.first): TreePool {
  const P = lookSettings.lights.pool;
  const FAR = farRule();
  const uniforms: PoolUniforms = {
    tBulbCells: { value: cellsTexture(new Float32Array(4), 1, 1, 1) },
    tBulbs: { value: bulbsTexture(new Float32Array(8), 1) },
    uBulbMin: { value: new THREE.Vector3() },
    uBulbCells: { value: new THREE.Vector4(1, 1, 1, 1 / P.cell) },
    uBulbPool: { value: new THREE.Vector4(P.strength, P.soft * P.soft, 1 / (P.reach * P.reach), 0) },
    uBulbThin: { value: 0 },
    uBulbKnee: { value: new THREE.Vector2(0, 1) },
    tBulbFar: { value: farTexture(new Uint16Array(4), 1, 1, 1) },
    uFarMin: { value: new THREE.Vector3() },
    uFarInv: { value: new THREE.Vector3(1, 1, 1) },
    uBulbFar: { value: new THREE.Vector4(0, 0, 1, FAR.edge) },
    uFarShape: { value: new THREE.Vector4(FAR.core * FAR.core, 1 / FAR.fade, 1 / (FAR.reach * FAR.reach), P.strength * P.soft * P.soft) },
    uBulbWarm: { value: new THREE.Vector2(1, 1) },
  };
  interface Held { source: PoolSource; first: number; version: number; from: number; to: number }
  const held: Held[] = [];
  let data = new Float32Array(8);
  let total = 0;
  // The fir's light by the amount (lookSettings.lights.amount): by the fullest strand held, counted as on the
  // first fir (amountOn: on a fir of another height by its lamps for each metre). Up to 600 bulbs it is the
  // pool's strength and the far rule itself.
  let amount = lightByAmount(0, FAR);
  let cells = 1;
  let reads = poolReads(1);
  let places = new Float32Array(4);
  // The far light: the colours it was made with, their brightness summed, and how bright the bulbs are now beside that.
  let farStale = true;
  let farBuilt: Float32Array = new Float32Array(3);
  let farSum = 0;
  let farScale = 0;
  let farBytes = 8;
  let farMade = 0;
  let farCells: [number, number, number] = [1, 1, 1];
  // The far light rescaled (the word farscale, see farScaled): the picture made whole last, with what it was made
  // of: the places of one strand, each place's light (every strand's lamp there together), the gain, the rule
  // and the kind (for a level that reads no lamp, or one that does). Null where the strands of that making did
  // not stand lamp on lamp. `farIsScaled`: the picture that stands is a rescaled one, not a made one.
  let farBase: { count: number; places: Float32Array; light: Float32Array; picture: Uint16Array; min: [number, number, number]; n: [number, number, number]; gain: number; rule: string; whole: boolean } | null = null;
  let farIsScaled = false;
  let farScaledTimes = 0;
  // The far light in slices (the word farslice; decision (1725)). `farStands`: the picture that stands, the
  // strands it holds with each one's light as it was made with, and what it was made for. `farJob`: the far light
  // being made, some lamps a frame: `own`, one strand alone that came lamp on lamp with the picture that stands,
  // to be added to it; or every lamp from nothing. `farOwn`: such a strand's own picture, kept in hand until the
  // strand stands alone (its sums first; its half floats from the frame after the landing). `farSlicing`: the
  // picture that stood stands while the new one is being made.
  interface FarMade { data: Uint16Array; min: [number, number, number]; n: [number, number, number] }
  interface FarFor { gain: number; rule: string; kind: boolean }
  interface FarStands extends FarFor { sources: PoolSource[]; counts: number[]; light: Float32Array[]; made: FarMade; lay: boolean; places: Float32Array }
  interface FarJob extends FarFor { own: PoolSource | null; onto: FarStands; places: Float32Array; light: Float32Array; count: number; next: number; into: FarSums; far: FarRule; byFrame: boolean; at: number }
  let farStands: FarStands | null = null;
  let farJob: FarJob | null = null;
  let farOwn: (FarFor & { source: PoolSource; light: Float32Array; into: FarSums | null; made: FarMade | null; byFrame: boolean; at: number }) | null = null;
  let farSlicing = false;
  let farSlicedTimes = 0;
  let farAdded = 0;
  // The far light at rest (decision (361), point 7; lookSettings.lights.farRest). A strand of 800 takes the far
  // light a tenth of a second and more to make, and a hand that drags the amount passes stop after stop: made at
  // each, the page stood still at each. On a frame of the live page a change of the strands finds the far light
  // that stands kept as it stood (its picture, its level and the rule it was made by); the lamps and their near
  // light are the new strand's at once, and the far light is made once, when `ms` have passed with no further
  // change. Every film frame and still is made at once, as ever (setWhole), and so is the first strand on a tree,
  // a strand of another colour, and a change of the tree's level to or from the one that reads no lamp: no kept
  // picture depends on the clock.
  let whole = true;
  // A strand came or went since the far light was made; and since the last frame.
  let farLaid = false;
  let farNew = false;
  // The level of the far light that stands, and the amount it was made for, kept while the new one waits.
  let farKept = 0;
  let farOf = amount;
  let farWaits = false;
  let changedAt = 0;
  let readAt = NaN;
  let stood = 0;
  // The hue of the lamps the far light that stands was made with, and whether the lamps laid last are of it.
  let farHue: [number, number, number] = [0, 0, 0];
  let alike = false;
  // The share of the far light a needle takes, as the word warm has it, and what the word phone multiplies it by.
  let warmFar = 1;
  let lift = 1;
  const told = (): void => {
    uniforms.uBulbPool.value.w = total > 0 ? reads : 0;
    let from = Infinity;
    let to = -Infinity;
    for (const h of held) {
      if (h.from < from) from = h.from;
      if (h.to > to) to = h.to;
    }
    const shown = total > 0 && to > from;
    // The pools (a trial word): where a place reads a bulb of its own, that bulb's near light is thinned by the
    // needles between and the far light is held back, with what it holds of one bulb held back alike.
    const pools = lookOn('pools') && total > 0 && reads > 0 ? lookSettings.lights.pools : null;
    const back = pools ? pools.far : 1;
    uniforms.uBulbPool.value.x = amount.strength * (pools ? pools.strength : 1);
    uniforms.uBulbThin.value = pools ? 1 / pools.fade : 0;
    // The bend of a flashing lamp's light on the needles close to it (the look word sparkletwo; read by the fir's
    // shader alone, src/world/tree/fraser.ts, BULB_KNEE): none unless a strand asks for it.
    let knee = 0;
    for (const h of held) knee = Math.max(knee, h.source.knee ? h.source.knee() : 0);
    uniforms.uBulbKnee.value.set(knee * uniforms.uBulbPool.value.x, lookSettings.lights.sparkleTwo.bend);
    // While the far light of the amount before is shown, it is read by the rule it was made by.
    const by = farWaits || farSlicing ? farOf : amount;
    uniforms.uFarShape.value.set(FAR.core * FAR.core, 1 / by.far.fade, 1 / (by.far.reach * by.far.reach), by.strength * P.soft * P.soft * back);
    // Two strands that pass each other (the word farpass): their far light together is one strand's.
    // The words farshare and farslice: while the picture that stood stands for strands that came or went since
    // (it waits, or the new one is being made), the share is that of the strands the picture holds, until the
    // new one lands. Without them a picture of one strand that waits while a second strand of another count
    // passes it is cut to the two strands' share, though it holds one: the far light dips (decision (1729), 3).
    const stands = !whole && farStale && farStands !== null && (lookOn('farshare') || lookOn('farslice')) ? farStands.counts : null;
    const pass = stands ? farPassShare(stands, whole) : held.length > 1 ? farPassShare(held.map((h) => h.source.strand.count), whole) : 1;
    uniforms.uBulbFar.value.set(bulbFar.on && shown ? farScale * back * pass : 0, shown ? from : 0, shown ? to : 1, FAR.edge);
    // The warm pool (the look word `warm`; the needles' shader alone reads it): where a place reads lamps of its
    // own, what a lamp's near light on a needle is multiplied by and the share of the far light a needle takes.
    const warm = warmByAmount(amount, lookOn('warm') && total > 0 && reads > 0);
    warmFar = warm[1];
    uniforms.uBulbWarm.value.set(warm[0], warmFar * lift);
  };
  const ruleOf = (F: FarRule): string => `${F.cell} ${F.reach} ${F.core} ${F.fade}`;
  // Whether every strand held stands lamp on lamp with the first: the same count, the same places and shares.
  const oneLay = (): boolean => {
    const first = held[0];
    if (!first) return false;
    const count = first.source.strand.count;
    for (const h of held) {
      if (h.source.strand.count !== count) return false;
      if (h === first) continue;
      for (let i = 0; i < count * 4; i += 1) if (places[h.first * 4 + i] !== places[i]) return false;
    }
    return true;
  };
  // Each place's light with every strand's lamp there together, from the colours the far light is made with.
  const lightByPlace = (count: number): Float32Array => {
    const light = new Float32Array(count * 3);
    for (const h of held) for (let i = 0; i < count * 3; i += 1) light[i] += farBuilt[h.first * 3 + i]!;
    return light;
  };
  // The three numbers the picture made whole last is to be multiplied by to be the far light of the lamps that
  // stand now (farBuilt), or null where it cannot be: a kept frame, the word off, no such picture, another gain,
  // rule or kind, lamps at other places, or a place whose light is not its light then times the one ratio.
  const farRatio = (gain: number): [number, number, number] | null => {
    const B = farBase;
    if (whole || !B || !lookOn('farscale') || B.gain !== gain || B.rule !== ruleOf(amount.far) || B.whole !== (reads === 0)) return null;
    if (!oneLay() || held[0]!.source.strand.count !== B.count) return null;
    for (let i = 0; i < B.count * 4; i += 1) if (places[i] !== B.places[i]) return null;
    const now = lightByPlace(B.count);
    const was = [0, 0, 0];
    const is = [0, 0, 0];
    let most = 0;
    for (let i = 0; i < B.count * 3; i += 1) {
      was[i % 3] += B.light[i]!;
      is[i % 3] += now[i]!;
      if (now[i]! > most) most = now[i]!;
    }
    const by: [number, number, number] = [0, 0, 0];
    for (let a = 0; a < 3; a += 1) {
      if (was[a]! > 0) by[a] = is[a]! / was[a]!;
      else if (is[a]! > 0) return null;
    }
    const within = FAR_SCALE_WITHIN * most;
    for (let i = 0; i < B.count * 3; i += 1) if (Math.abs(now[i]! - B.light[i]! * by[i % 3]!) > within) return null;
    return by;
  };
  const sumOf = (light: Float32Array): number => {
    let sum = 0;
    for (let i = 0; i < light.length; i += 3) sum += lumaOf(light[i]!, light[i + 1]!, light[i + 2]!);
    return sum;
  };
  // The picture made in one go and the lamps it was made with, for the next rescaling (the word farscale).
  const baseOf = (made: FarMade, gain: number): typeof farBase => {
    const count = held[0] ? held[0].source.strand.count : 0;
    return oneLay() ? { count, places: places.slice(0, count * 4), light: lightByPlace(count), picture: made.data, min: made.min, n: made.n, gain, rule: ruleOf(amount.far), whole: reads === 0 } : null;
  };
  // A frame adds lamps once, however many parts ask: whether this asking is in a later frame than `last`.
  const sliceDue = (last: { byFrame: boolean; at: number }, mark: { byFrame: boolean; at: number }): boolean =>
    last.byFrame !== mark.byFrame || (mark.byFrame ? mark.at !== last.at : mark.at < last.at || mark.at - last.at >= lookSettings.lights.farSlice.ms);
  // The word farslice: the far light that is due (farBuilt holds the lamps as they stand now), made over several
  // frames. Gives the picture to put in place in this frame, null while the one that stood is to stand on, and
  // nothing at all where the far light is to be made whole (no frame can be told from the next).
  const farSliced = (gain: number): FarMade | null | undefined => {
    const S = farStands!;
    const now: FarFor = { gain, rule: ruleOf(amount.far), kind: reads === 0 };
    const fits = (o: FarFor): boolean => o.gain === now.gain && o.rule === now.rule && o.kind === now.kind;
    const landed = (made: FarMade, light: Float32Array, whole1: boolean): FarMade => {
      farBuilt = light;
      farSum = sumOf(light);
      farJob = null;
      farIsScaled = true;
      farSlicedTimes += 1;
      // A picture of every lamp held, from nothing, is a picture made whole: the next rescaling is from it.
      if (whole1) farBase = baseOf(made, gain);
      return made;
    };
    // One strand alone whose own picture is in hand: it stands at once.
    const only = held.length === 1 ? held[0]!.source : null;
    if (only && farOwn && farOwn.source === only && fits(farOwn)) {
      const own = farOwn;
      farOwn = null;
      return landed(own.made ?? { data: farEnd(own.into!), min: own.into!.min, n: own.into!.n }, own.light, true);
    }
    // The strand that came since the picture that stands was made, if it is the one, the last, and lamp on lamp with it.
    const comer = (): Held | null => {
      const last = held[held.length - 1];
      if (!last || !S.lay || !fits(S) || held.length !== S.sources.length + 1 || last.source.strand.count !== S.counts[0]) return null;
      for (let i = 0; i < S.sources.length; i += 1) if (held[i]!.source !== S.sources[i]) return null;
      for (let i = 0; i < S.places.length; i += 1) if (places[last.first * 4 + i] !== S.places[i]) return null;
      return last;
    };
    let job = farJob;
    if (job) {
      const stillOwn = job.own !== null && (only === job.own || (job.onto === S && comer()?.source === job.own));
      if (!fits(job) || !(job.own ? stillOwn : job.places === places)) job = null;
    }
    const mark = sliceMark();
    if (!mark) {
      farJob = null;
      return undefined;
    }
    if (!job) {
      const one = comer();
      const count = one ? one.source.strand.count : total;
      const at = one ? one.first : 0;
      const of = one ? places.slice(at * 4, (at + count) * 4) : places;
      job = { ...now, own: one ? one.source : null, onto: S, places: of, light: one ? farBuilt.slice(at * 3, (at + count) * 3) : farBuilt, count, next: 0, into: farBegin(of, count, amount.far), far: amount.far, byFrame: mark.byFrame, at: mark.at };
      // The strand alone lies in the box of the picture it is to be added to, or it is no such strand.
      if (one && (job.into.n.some((v, a) => v !== S.made.n[a]) || job.into.min.some((v, a) => v !== S.made.min[a]))) {
        job.own = null;
        job.places = places;
        job.light = farBuilt;
        job.count = total;
        job.into = farBegin(places, total, amount.far);
      }
      farJob = job;
      // The picture that stood stands on at the level it had; the frame that begins the making adds no lamp.
      if (!farStale) {
        farKept = farScale;
        farStale = true;
      }
      return null;
    }
    farJob = job;
    if (!sliceDue(job, mark)) return null;
    job.byFrame = mark.byFrame;
    job.at = mark.at;
    if (job.next < job.count) {
      const to = Math.min(job.count, job.next + (reads >= 4 ? lookSettings.lights.farSlice.high : lookSettings.lights.farSlice.low));
      farAdd(job.into, job.places, job.light, job.next, to, job.gain, job.kind, job.far);
      farAdded += to - job.next;
      job.next = to;
      return null;
    }
    // Every lamp is in: the picture lands in a frame of its own.
    if (!job.own || only === job.own) return landed({ data: farEnd(job.into), min: job.into.min, n: job.into.n }, job.light, true);
    // The strand's own sums go in hand (its half floats are made in the frame after, see sync); what lands is the
    // picture that stands with the strand added, cell by cell. How far up the strand a cell's lamps are is the
    // same for strands lamp on lamp, and stands as it stood; so does a cell no lamp of the comer reaches.
    farOwn = { ...now, source: job.own, light: job.light, into: job.into, made: null, byFrame: mark.byFrame, at: mark.at };
    const was = S.made.data;
    const { sums, weight } = job.into;
    const both = new Uint16Array(was);
    const of = halves();
    for (let c = 0, o = 0; o < was.length; c += 1, o += 4) {
      if (!(weight[c]! > 0)) continue;
      both[o] = THREE.DataUtils.toHalfFloat(of[was[o]!]! + sums[o]!);
      both[o + 1] = THREE.DataUtils.toHalfFloat(of[was[o + 1]!]! + sums[o + 1]!);
      both[o + 2] = THREE.DataUtils.toHalfFloat(of[was[o + 2]!]! + sums[o + 2]!);
    }
    const light = new Float32Array(total * 3);
    let o = 0;
    for (const block of S.light) {
      light.set(block, o);
      o += block.length;
    }
    light.set(job.light, o);
    return landed({ data: both, min: job.into.min, n: job.into.n }, light, false);
  };
  // The far light follows the bulbs' colours: made again when it is stale or a lit bulb's hue has moved from the
  // one it was made with, and only scaled when the bulbs are brighter or dimmer than they were.
  const farFollows = (): void => {
    let sum = 0;
    let lit = 0;
    const mean = [0, 0, 0];
    for (let i = 0; i < total; i += 1) {
      const l = lumaOf(data[i * 8 + 4]!, data[i * 8 + 5]!, data[i * 8 + 6]!);
      if (l <= 1e-6) continue;
      sum += l;
      lit += 1;
      for (let a = 0; a < 3; a += 1) mean[a] += data[i * 8 + 4 + a]!;
    }
    if (lit === 0) {
      farScale = 0;
      return;
    }
    // The look word farfresh (decision (685), point 2): on a film frame or a still the far light is the frame's
    // own, made again whenever the bulbs' light was written again, and not the picture of an earlier frame scaled.
    // A kept frame never shows a rescaled far light (the word farscale): there it is made whole.
    let again = farStale || farSum <= 0 || (whole && lookOn('farfresh')) || (whole && farIsScaled);
    for (let i = 0; i < total && !again; i += 1) {
      const l = lumaOf(data[i * 8 + 4]!, data[i * 8 + 5]!, data[i * 8 + 6]!);
      if (l <= 1e-6) continue;
      const was = lumaOf(farBuilt[i * 3]!, farBuilt[i * 3 + 1]!, farBuilt[i * 3 + 2]!);
      for (let a = 0; a < 3; a += 1) if (Math.abs(data[i * 8 + 4 + a]! / l - farBuilt[i * 3 + a]! / was) > FAR.hue) again = true;
    }
    if (again) {
      // A bulb that is dark now is taken for a bulb of the lit ones' mean colour: its hue is not known yet.
      farBuilt = new Float32Array(total * 3);
      farSum = 0;
      for (let i = 0; i < total; i += 1) {
        const l = lumaOf(data[i * 8 + 4]!, data[i * 8 + 5]!, data[i * 8 + 6]!);
        for (let a = 0; a < 3; a += 1) farBuilt[i * 3 + a] = l > 1e-6 ? data[i * 8 + 4 + a]! : mean[a]! / lit;
        farSum += lumaOf(farBuilt[i * 3]!, farBuilt[i * 3 + 1]!, farBuilt[i * 3 + 2]!);
      }
      const gain = amount.strength * P.soft * P.soft;
      // The word farscale: on a frame of the live page the picture made whole last is rescaled where that is the
      // same far light (farRatio); everywhere else, and on every kept frame, it is made whole as ever.
      const by = farRatio(gain);
      let made: FarMade;
      if (by && farBase) {
        made = { data: farScaled(farBase.picture, by), min: farBase.min, n: farBase.n };
        farIsScaled = true;
        farScaledTimes += 1;
        farJob = null;
        farOwn = null;
      } else {
        // The word farslice: on a frame of the live page, once a picture stands, what is due is made over several
        // frames (farSliced) and the picture that stood stands on meanwhile. A kept frame, and the first strand
        // on a tree, make it whole in this frame as ever, and what was half made is dropped.
        const sliced = !whole && farStands !== null && lookOn('farslice') ? farSliced(gain) : undefined;
        if (sliced === null) {
          farSlicing = true;
          farHeld();
          return;
        }
        if (sliced) made = sliced;
        else {
          made = farLight(places, farBuilt, total, gain, reads === 0, amount.far);
          farMade += 1;
          farIsScaled = false;
          farJob = null;
          farOwn = null;
          farBase = baseOf(made, gain);
        }
      }
      farSlicing = false;
      farStands = { sources: held.map((h) => h.source), counts: held.map((h) => h.source.strand.count), light: held.map((h) => farBuilt.slice(h.first * 3, (h.first + h.source.strand.count) * 3)), made, lay: oneLay(), places: held[0] ? places.slice(0, held[0].source.strand.count * 4) : new Float32Array(0), gain, rule: ruleOf(amount.far), kind: reads === 0 };
      uniforms.tBulbFar.value.dispose();
      uniforms.tBulbFar.value = farTexture(made.data, made.n[0], made.n[1], made.n[2]);
      uniforms.uFarMin.value.set(made.min[0], made.min[1], made.min[2]);
      uniforms.uFarInv.value.set(1 / (made.n[0] * FAR.cell), 1 / (made.n[1] * FAR.cell), 1 / (made.n[2] * FAR.cell));
      farBytes = made.data.byteLength;
      farCells = made.n;
      farStale = false;
      farLaid = false;
      farOf = amount;
      farHue = hueOf(mean);
    }
    farScale = sum / farSum;
  };
  // While the new far light waits: the one that stands at the level it stood at, or nothing when every bulb is dark.
  const farHeld = (): void => {
    let lit = false;
    for (let i = 0; i < total && !lit; i += 1) lit = lumaOf(data[i * 8 + 4]!, data[i * 8 + 5]!, data[i * 8 + 6]!) > 1e-6;
    farScale = lit ? farKept : 0;
  };
  // The lit bulbs' colour together, as a hue: for telling a change of the amount from a change of the colour.
  const hueOf = (sum: readonly number[]): [number, number, number] => {
    const l = lumaOf(sum[0]!, sum[1]!, sum[2]!);
    return l > 1e-9 ? [sum[0]! / l, sum[1]! / l, sum[2]! / l] : [0, 0, 0];
  };
  // Whether the lamps that stand now are of the colour the far light that stands was made with: only then is it
  // kept. Another colour's far light under the new lamps would be a wrong picture and not an old one.
  const farAlike = (): boolean => {
    const sum = [0, 0, 0];
    for (let i = 0; i < total; i += 1) for (let a = 0; a < 3; a += 1) sum[a] += data[i * 8 + 4 + a]!;
    const now = hueOf(sum);
    // No lamp lit: nothing is shown of the far light, whatever its colour.
    if (now[0] + now[1] + now[2] === 0) return true;
    for (let a = 0; a < 3; a += 1) if (Math.abs(now[a]! - farHue[a]!) > FAR.hue) return false;
    return true;
  };
  // Whether the far light waits (see above). The parts of the tree ask in turn, many times a frame: the clock is
  // read only on a frame of the live page, and only while a far light stands that can be kept.
  const farRests = (): boolean => {
    const fresh = farNew;
    farNew = false;
    if (!farLaid || !farStale) return false;
    const clock = whole ? null : restClock;
    const ms = lookSettings.lights.farRest.ms;
    if (!clock || !(ms > 0) || farMade === 0 || !(farKept > 0) || total === 0) return false;
    if (fresh) alike = farAlike();
    if (!alike) return false;
    const now = clock();
    if (fresh) {
      changedAt = now;
      stood = 0;
    } else if (now === readAt) stood += 1;
    else stood = 0;
    readAt = now;
    // A clock that runs back or stands is no live page's: nothing waits by it. One that stands is known by so
    // many askings in a row with the same reading, more than the parts of a tree ask in several frames.
    return now >= changedAt && now - changedAt < ms && stood < lookSettings.lights.farRest.stands;
  };
  // The bulbs' places and the cells are made again whenever a strand comes or goes.
  const lay = (): void => {
    total = 0;
    let fullest = 0;
    for (const h of held) {
      h.first = total;
      h.version = -1;
      total += h.source.strand.count;
      fullest = Math.max(fullest, h.source.strand.count);
    }
    amount = lightByAmount(amountOn(heightFt, fullest), FAR);
    data = new Float32Array(Math.max(1, total) * 8);
    places = new Float32Array(Math.max(1, total) * 4);
    for (const h of held) {
      const s = h.source.strand;
      for (let i = 0; i < s.count; i += 1) {
        const o = (h.first + i) * 8;
        for (let a = 0; a < 3; a += 1) {
          data[o + a] = s.bulbs[i * h.source.floats + a]!;
          places[(h.first + i) * 4 + a] = s.bulbs[i * h.source.floats + a]!;
        }
        places[(h.first + i) * 4 + 3] = s.bulbs[i * h.source.floats + 3]!;
      }
    }
    // The far light that stands is kept by its level, for a frame of the live page while the amount moves.
    if (!farStale && farMade > 0) farKept = farScale;
    farStale = true;
    farLaid = true;
    farNew = true;
    farScale = 0;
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
    get far() {
      return { bytes: farBytes, made: farMade, cells: farCells, scaled: farScaledTimes, sliced: farSlicedTimes, added: farAdded, slicing: farSlicing };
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
          if (farOwn && farOwn.source === source) farOwn = null;
          lay();
        },
      };
    },
    setDetail(detail) {
      const now = poolReads(detail);
      // Where a place reads no bulb of its own the far light holds the whole light: it is made again for that.
      // At once, whatever the amount does: the far light that stands is of the other kind.
      if ((now === 0) !== (reads === 0)) {
        farStale = true;
        farLaid = false;
      }
      reads = now;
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
      // Made again too when the level went to or from the one that reads no bulb, once it has been made at all.
      farWaits = farRests();
      if (farWaits) farHeld();
      else if (changed || (farStale && farMade > 0)) farFollows();
      // The word farslice: a strand's own picture, in hand as sums since its landing, gets its half floats in a
      // frame of its own, so that it can stand at once when the strand before it goes.
      if (farOwn && !farOwn.made && !whole) {
        const mark = sliceMark();
        if (mark && sliceDue(farOwn, mark) && farOwn.into) {
          farOwn.made = { data: farEnd(farOwn.into), min: farOwn.into.min, n: farOwn.into.n };
          farOwn.into = null;
        }
      }
      told();
    },
    setWhole(on) {
      whole = on;
    },
    get whole() {
      return whole;
    },
    get farWaits() {
      return farWaits;
    },
    middle: heightFt * 0.3048 * 0.5,
    small(pixelsAMetre) {
      // While the far light of the amount before is shown, the lift is that amount's too.
      const next = total > 0 && reads === 0 ? phoneLift(pixelsAMetre, (farWaits || farSlicing ? farOf : amount).share) : 1;
      if (next === lift) return;
      lift = next;
      uniforms.uBulbWarm.value.y = warmFar * lift;
    },
    dispose() {
      held.length = 0;
      farJob = null;
      farOwn = null;
      farStands = null;
      uniforms.tBulbCells.value.dispose();
      uniforms.tBulbs.value.dispose();
      uniforms.tBulbFar.value.dispose();
    },
  };
}

const POOLS = new WeakMap<GrownTree, TreePool>();

/**
 * THE FAR LIGHT OF TWO PASSING STRANDS (lookSettings.ts; decision (1632), point 6; the word `farpass`): what
 * the far light is multiplied by while the pool holds the strands of `counts` bulbs each. The far light is made
 * from every bulb of every strand held, shown or not, so two strands that pass each other in a change of colour
 * light the fir as two. With the word, on a frame of the live page (`whole` false), it is the bulbs of the fullest
 * strand over all the bulbs held, as the tree's glow counts two passing strands as one. 1 with one strand, without
 * the word, and on every film frame and still (`whole` true): no kept frame takes it.
 */
export function farPassShare(counts: readonly number[], whole: boolean): number {
  if (whole || counts.length < 2 || !lookOn('farpass')) return 1;
  let most = 0;
  let all = 0;
  for (const n of counts) {
    most = Math.max(most, n);
    all += n;
  }
  return all > 0 ? most / all : 1;
}

/** The pool of a tree's bulbs: made empty the first time it is asked for, and filled by each strand built on the tree. */
export function poolOf(tree: GrownTree): TreePool {
  let pool = POOLS.get(tree);
  if (!pool) {
    pool = makePool(tree.heightFt);
    POOLS.set(tree, pool);
  }
  return pool;
}

/** A pool with no bulb in it, for needles that stand on no grown tree (a study's single shoot). */
export function emptyPool(): TreePool {
  return makePool();
}
