// Which bulbs of a strand take the fine shapes in a picture (the look word `finebulb`, a trial that is off).
// A bulb is picked by how wide its glass is as a share of the picture's height, so the lens of the page and every
// lens of the film pick alike, and a picture 1080 high and one 2160 high pick the same bulbs. Plain sums only: the
// same lens and the same strand always pick the same bulbs.
import { lookSettings } from '../../core/lookSettings';

/** The places a row of the pick's picture holds: four of a bulb's own place, one of its colour and number, one flag. */
export const PICK_PLACES = 6;

/** Sixteen numbers of a place, a lens or a lens's opening, as three.js holds them: column after column. */
type Sixteen = ArrayLike<number>;

function times(a: Sixteen, b: Sixteen, into: Float64Array): Float64Array {
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) {
      into[c * 4 + r] = a[r]! * b[c * 4]! + a[4 + r]! * b[c * 4 + 1]! + a[8 + r]! * b[c * 4 + 2]! + a[12 + r]! * b[c * 4 + 3]!;
    }
  }
  return into;
}

const viewWorld = new Float64Array(16);
const whole = new Float64Array(16);

/** How wide a glass at `depth` metres before a lens is, as a share of the picture's height. `opening` is the lens's own sixteen. */
export function glassShare(depth: number, opening: Sixteen, scale = 1): number {
  return depth > 0 ? (lookSettings.lights.micro.glass.radius * 2 * scale * opening[5]!) / (2 * depth) : 0;
}

/**
 * How much of its top's light a fine socket takes, from 0 to 1, where its glass is `share` of the picture's height
 * wide: nothing at the pick's own share, where the bulb takes the fine shapes, and whole at `ringWhole` times it.
 * The socket's own drawing does the same sum (RING_GLSL).
 */
export function ringShare(share: number): number {
  const P = lookSettings.lights.micro.pick;
  return Math.min(1, Math.max(0, (share - P.share) / (P.share * (P.ringWhole - 1))));
}

/**
 * How much of its glass's light a place on a fine socket's flat top takes under the word, by how far it lies from
 * the bulb's own axis (metres): whole at the glass's wall, nothing `ringReach` out from it. So the ring is lit only
 * where the glass stands against it, and its outer part stays the socket's green. The socket's own drawing does
 * the same sum (RING_AGAINST_GLSL).
 */
export function ringAgainst(fromAxis: number): number {
  const t = Math.min(1, Math.max(0, (fromAxis - lookSettings.lights.micro.glass.radius) / lookSettings.lights.micro.pick.ringReach));
  return 1 - t * t * (3 - 2 * t);
}

/** The same in a socket's fragment shader, where `vOwn` is the place in the bulb's own measure. */
export const RING_AGAINST_GLSL = /* glsl */ `  float against = 1.0 - smoothstep(0.0, uRingNear.y, length(vOwn.xz) - uRingNear.x);`;

/** The same in a socket's vertex shader, after `centre` (the bulb's own place before the lens) is known. */
export const RING_GLSL = /* glsl */ `  vRing = clamp((uRing.z * length(modelMatrix[0].xyz) * projectionMatrix[1][1] / (2.0 * max(1e-4, -centre.z)) - uRing.x) / (uRing.y - uRing.x), 0.0, 1.0);`;

/**
 * The bulbs that take the fine shapes. `places` holds sixteen numbers a bulb (its place in the strand's own room),
 * `drawn` says whether a bulb is drawn at all, `world` is the strand's place in the scene, `view` the lens's place
 * turned about (its matrixWorldInverse) and `opening` the lens's own (its projectionMatrix). The numbers of the
 * bulbs picked go into `into`, lowest first; the count comes back. A lens that is not a perspective lens picks none.
 */
export function pickBulbs(places: ArrayLike<number>, count: number, drawn: (bulb: number) => boolean, world: Sixteen, view: Sixteen, opening: Sixteen, into: Uint32Array): number {
  const P = lookSettings.lights.micro.pick;
  if (opening[11] !== -1 || opening[15] !== 0) return 0;
  times(view, world, viewWorld);
  times(opening, viewWorld, whole);
  // The strand may stand in the scene larger or smaller than life: its glass is as much wider.
  const scale = Math.sqrt(world[0]! * world[0]! + world[1]! * world[1]! + world[2]! * world[2]!);
  let n = 0;
  for (let i = 0; i < count; i += 1) {
    if (!drawn(i)) continue;
    const x = places[i * 16 + 12]!;
    const y = places[i * 16 + 13]!;
    const z = places[i * 16 + 14]!;
    const depth = whole[3]! * x + whole[7]! * y + whole[11]! * z + whole[15]!;
    if (glassShare(depth, opening, scale) < P.share) continue;
    const across = whole[0]! * x + whole[4]! * y + whole[8]! * z + whole[12]!;
    const up = whole[1]! * x + whole[5]! * y + whole[9]! * z + whole[13]!;
    if (Math.abs(across) > P.frame * depth || Math.abs(up) > P.frame * depth) continue;
    into[n] = i;
    n += 1;
  }
  return n;
}

/**
 * The bulbs picked, put in order for glass that is seen through (the look word lampbody, drawing three): the
 * farthest from the lens first, so a near lamp behind a near lamp is drawn before the glass that stands before it.
 * Two at the same depth keep their order, lowest first. `depths` is the caller's own room for as many numbers.
 * Plain sums and no room taken: the same lens and the same strand always give the same order.
 */
export function farthestFirst(picked: Uint32Array, n: number, places: ArrayLike<number>, world: Sixteen, view: Sixteen, depths: Float32Array): void {
  times(view, world, viewWorld);
  for (let j = 0; j < n; j += 1) {
    const i = picked[j]!;
    depths[j] = -(viewWorld[2]! * places[i * 16 + 12]! + viewWorld[6]! * places[i * 16 + 13]! + viewWorld[10]! * places[i * 16 + 14]! + viewWorld[14]!);
  }
  for (let j = 1; j < n; j += 1) {
    const bulb = picked[j]!;
    const depth = depths[j]!;
    let k = j - 1;
    while (k >= 0 && depths[k]! < depth) {
      picked[k + 1] = picked[k]!;
      depths[k + 1] = depths[k]!;
      k -= 1;
    }
    picked[k + 1] = bulb;
    depths[k + 1] = depth;
  }
}

/**
 * Writes the pick's picture: row j holds the j-th picked bulb's place (four places), then its colour and its number;
 * the last place of row i says whether bulb i is picked. Returns whether anything in it changed.
 */
export function writePick(data: Float32Array, picked: Uint32Array, n: number, count: number, places: ArrayLike<number>, colours: ArrayLike<number> | null, scratch: Float32Array): boolean {
  const row = PICK_PLACES * 4;
  scratch.fill(0);
  for (let j = 0; j < n; j += 1) {
    const i = picked[j]!;
    for (let k = 0; k < 16; k += 1) scratch[j * row + k] = places[i * 16 + k]!;
    scratch[j * row + 16] = colours ? colours[i * 3]! : 0;
    scratch[j * row + 17] = colours ? colours[i * 3 + 1]! : 0;
    scratch[j * row + 18] = colours ? colours[i * 3 + 2]! : 0;
    scratch[j * row + 19] = i;
    scratch[i * row + 20] = 1;
  }
  let changed = false;
  const length = Math.max(1, count) * row;
  for (let k = 0; k < length; k += 1) {
    if (data[k] !== scratch[k]) {
      data[k] = scratch[k]!;
      changed = true;
    }
  }
  return changed;
}

/** A vertex shader of the strand as the fine shapes use it: a bulb's place, colour and number come from the pick's picture. */
export function pickedVertex(source: string): string {
  const head = /* glsl */ `precision highp sampler2D;
uniform sampler2D tPick;
void main() {
  mat4 pickPlace = mat4(texelFetch(tPick, ivec2(0, gl_InstanceID), 0), texelFetch(tPick, ivec2(1, gl_InstanceID), 0), texelFetch(tPick, ivec2(2, gl_InstanceID), 0), texelFetch(tPick, ivec2(3, gl_InstanceID), 0));
  vec4 pickTint = texelFetch(tPick, ivec2(4, gl_InstanceID), 0);
  int pickBulb = int(pickTint.a + 0.5);`;
  const own = source.replace(/instanceMatrix/g, 'pickPlace').replace(/instanceColor/g, 'pickTint.rgb').replace(/gl_InstanceID/g, 'pickBulb');
  if (own.split('void main() {').length !== 2) throw new Error('the pick: a vertex shader with one main is asked for');
  return own.replace('void main() {', head);
}

/** A vertex shader of the strand as the shapes for the whole tree use it with the pick on: a picked bulb is not drawn in them. */
export function unpickedVertex(source: string): string {
  const end = source.lastIndexOf('}');
  if (end < 0 || source.split('void main() {').length !== 2) throw new Error('the pick: a vertex shader with one main is asked for');
  const hide = '  if (texelFetch(tPick, ivec2(5, gl_InstanceID), 0).r > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);\n';
  return (source.slice(0, end) + hide + source.slice(end)).replace('void main() {', 'precision highp sampler2D;\nuniform sampler2D tPick;\nvoid main() {');
}
