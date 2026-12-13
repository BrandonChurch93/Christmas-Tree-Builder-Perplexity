// Where the crystal beads rest (kit/02-SUBJECT.md: a garland rests on the branch tips). The stand-in lays its
// pieces on the crown's outline, which knows nothing of the shoots, so a laid piece may lie on a shoot's own middle
// line: a bead there would have the wood run through the glass. Here a bead stands off its laid piece, straight
// away from the trunk, until no shoot's middle line runs inside a big bead, and the beads beside it follow, eased
// along the length, so that the thread stays a fair line and no bead jumps against its neighbours.
// No laid piece is moved and none is added or left out: the scene's fingerprint and its rule of what stands near a
// hang place read the laid pieces as before. The same tree and the same garland give the same places.
import * as exact from '../../core/exact';
import { drawnTwigs } from '../tree/fraser';
import { TWIG_FLOATS, type GrownTree } from '../tree/grow';
import { beadKinds, beadRuns, type BeadRun } from './beadShape';
import { GARLAND_FLOATS, type GarlandRun } from './standin';
import { trimSettings } from './trimSettings';

/** Where each bead of a laid garland stands. */
export interface BeadRest {
  /** Three numbers a laid piece: the middle of its bead. */
  places: Float32Array;
  /** One number a laid piece: how far its bead stands off the piece, away from the trunk, in metres. */
  off: Float32Array;
  /** The most a bead stands off, and how many beads stand off at all. */
  most: number;
  moved: number;
  /** Big beads a shoot's middle line ran inside on the laid pieces, and those it still runs inside (a bead that came clear nowhere within the settings' `most`). */
  were: number;
  inside: number;
}

/**
 * The beads' places on a laid garland. `kinds` says which piece carries a big bead (beadKinds); `twigs` is the
 * tree's drawn shoots (drawnTwigs of ../tree/fraser.ts, TWIG_FLOATS a shoot), or null where the tree has none: then
 * every bead stands on its laid piece.
 */
export function beadRest(run: GarlandRun, runs: readonly BeadRun[], kinds: Uint8Array, twigs: Float32Array | null): BeadRest {
  const B = trimSettings.beads;
  const R = B.rest;
  const n = run.count;
  const places = new Float32Array(n * 3);
  const off = new Float32Array(n);
  for (let i = 0; i < n; i += 1) for (let k = 0; k < 3; k += 1) places[i * 3 + k] = run.pieces[i * GARLAND_FLOATS + k]!;
  const none = { places, off, most: 0, moved: 0, were: 0, inside: 0 };
  if (!twigs || twigs.length < TWIG_FLOATS) return none;

  // The way out from the trunk at each piece, level with the floor.
  const out = new Float32Array(n * 2);
  for (let i = 0; i < n; i += 1) {
    const x = places[i * 3]!;
    const z = places[i * 3 + 2]!;
    const l = exact.hypot(x, z);
    if (l < 1e-6) continue;
    out[i * 2] = x / l;
    out[i * 2 + 1] = z / l;
  }
  // The shoots a big bead could meet anywhere on its way out.
  const count = Math.floor(twigs.length / TWIG_FLOATS);
  const keep = B.big / 2 + R.clear;
  const near: number[][] = [];
  for (let i = 0; i < n; i += 1) {
    const list: number[] = [];
    near.push(list);
    if (kinds[i] !== 1) continue;
    const px = places[i * 3]!;
    const py = places[i * 3 + 1]!;
    const pz = places[i * 3 + 2]!;
    for (let t = 0; t < count; t += 1) {
      const o = t * TWIG_FLOATS;
      const reach = twigs[o + 6]! + R.most + keep;
      const dy = twigs[o + 1]! - py;
      if (dy > reach || dy < -reach) continue;
      const dx = twigs[o]! - px;
      const dz = twigs[o + 2]! - pz;
      if (dx * dx + dy * dy + dz * dz <= reach * reach) list.push(o);
    }
  }
  // Is a big bead clear of every shoot's middle line when it stands this far off its piece.
  const clearAt = (i: number, e: number): boolean => {
    const x = places[i * 3]! + out[i * 2]! * e;
    const y = places[i * 3 + 1]!;
    const z = places[i * 3 + 2]! + out[i * 2 + 1]! * e;
    for (const o of near[i]!) {
      const ax = x - twigs[o]!;
      const ay = y - twigs[o + 1]!;
      const az = z - twigs[o + 2]!;
      const u = Math.min(twigs[o + 6]!, Math.max(0, ax * twigs[o + 3]! + ay * twigs[o + 4]! + az * twigs[o + 5]!));
      const qx = ax - twigs[o + 3]! * u;
      const qy = ay - twigs[o + 4]! * u;
      const qz = az - twigs[o + 5]! * u;
      if (qx * qx + qy * qy + qz * qz < keep * keep) return false;
    }
    return true;
  };
  // The least way off, from `from` on, at which a big bead is clear; the settings' most where it is clear nowhere.
  const least = (i: number, from: number): number => {
    for (let e = from; e <= R.most; e += R.stride) if (clearAt(i, e)) return e;
    return R.most;
  };
  const need = new Float32Array(n);
  let were = 0;
  for (let i = 0; i < n; i += 1) {
    if (kinds[i] !== 1 || clearAt(i, 0)) continue;
    were += 1;
    need[i] = least(i, R.stride);
  }
  if (were === 0) return none;

  // How far apart two pieces of a length lie along it, by the laid steps.
  const along = new Float64Array(n);
  for (const r of runs) {
    for (let k = 1; k < r.count; k += 1) {
      const a = (r.from + k - 1) * 3;
      const b = (r.from + k) * 3;
      along[r.from + k] = along[r.from + k - 1]! + exact.hypot(places[b]! - places[a]!, places[b + 1]! - places[a + 1]!, places[b + 2]! - places[a + 2]!);
    }
  }
  // What a bead gives up of a neighbour's way off by how far along the length it lies from it: nothing beside it,
  // `ease` a metre farther on, so the line of the beads is round over the bead that had to move and fair beside it.
  const fairer = new Float32Array(runs.reduce((most, r) => Math.max(most, r.count), 0));
  const gives = (d: number): number => R.ease * (Math.sqrt(d * d + R.round * R.round) - R.round);
  for (let pass = 0; pass < R.passes; pass += 1) {
    for (const r of runs) {
      const last = r.from + r.count - 1;
      const a = (r.from) * 3;
      const b = last * 3;
      const whole = along[last]! + (r.closed ? exact.hypot(places[b]! - places[a]!, places[b + 1]! - places[a + 1]!, places[b + 2]! - places[a + 2]!) : 0);
      for (let i = r.from; i <= last; i += 1) {
        let e = need[i]!;
        for (let j = r.from; j <= last; j += 1) {
          if (need[j]! <= e) continue;
          let d = Math.abs(along[i]! - along[j]!);
          if (r.closed) d = Math.min(d, whole - d);
          e = Math.max(e, need[j]! - gives(d));
        }
        off[i] = e;
      }
      // Where two such rounds meet between two beads that had to move, the line would turn sharply back out:
      // the beads there stand a little farther off, each no less than the mean of the two beside it.
      const at = (k: number): number => off[r.closed ? r.from + ((k + r.count) % r.count) : r.from + Math.min(r.count - 1, Math.max(0, k))]!;
      for (let f = 0; f < R.fair; f += 1) {
        for (let k = 0; k < r.count; k += 1) fairer[k] = Math.max(at(k), (at(k - 1) + at(k + 1)) / 2);
        for (let k = 0; k < r.count; k += 1) off[r.from + k] = fairer[k]!;
      }
    }
    // A bead carried farther out by its neighbours may have come onto another shoot: it goes on out from there.
    let changed = false;
    for (let i = 0; i < n; i += 1) {
      if (kinds[i] !== 1 || off[i]! <= 0 || clearAt(i, off[i]!)) continue;
      const e = least(i, off[i]! + R.stride);
      if (e > need[i]!) {
        need[i] = e;
        changed = true;
      }
    }
    if (!changed) break;
  }
  let most = 0;
  let moved = 0;
  let inside = 0;
  for (let i = 0; i < n; i += 1) {
    const e = off[i]!;
    if (kinds[i] === 1 && !clearAt(i, e)) inside += 1;
    if (e > 0) {
      moved += 1;
      most = Math.max(most, e);
      places[i * 3] = places[i * 3]! + out[i * 2]! * e;
      places[i * 3 + 2] = places[i * 3 + 2]! + out[i * 2 + 1]! * e;
    }
  }
  return { places, off, most, moved, were, inside };
}

/** A laid garland's beads as they stand on a tree: its lengths, which piece carries a big bead, and where each rests. */
export interface RestedBeads {
  runs: readonly BeadRun[];
  kinds: Uint8Array;
  rest: BeadRest;
}

const kept = new WeakMap<object, Map<string, RestedBeads>>();
const marks = new WeakMap<Float32Array, string>();

/**
 * The beads of a laid garland as they rest on a tree, kept for the tree and the laid pieces: the garland that is
 * drawn and the scene's rule of what stands near a hang place read the same places, and the search is made once.
 * `tree` is the tree as the scene grew it; an outline alone has no shoots, and the beads stand on their pieces.
 * `step` is the stand-in's step from piece to piece.
 */
export function restedBeads(tree: object, run: Pick<GarlandRun, 'pieces' | 'count'>, step: number): RestedBeads {
  let mark = marks.get(run.pieces);
  if (mark === undefined) {
    let h = 2166136261;
    const bytes = new Uint8Array(run.pieces.buffer, run.pieces.byteOffset, run.count * GARLAND_FLOATS * 4);
    for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
    mark = `${run.count}|${h}`;
    marks.set(run.pieces, mark);
  }
  const key = `${step}|${mark}`;
  let byRun = kept.get(tree);
  if (!byRun) kept.set(tree, (byRun = new Map()));
  let made = byRun.get(key);
  if (!made) {
    const grown = tree as Partial<GrownTree>;
    const runs = beadRuns(run as GarlandRun, step);
    const kinds = beadKinds(runs, run.count);
    made = { runs, kinds, rest: beadRest(run as GarlandRun, runs, kinds, grown.twigs && grown.twigCount ? drawnTwigs(tree as GrownTree) : null) };
    byRun.set(key, made);
  }
  return made;
}

/**
 * True when a hang place's room comes within `clear` of a bead where the bead stands: the question garlandNear of
 * ./standin.ts answers for the laid pieces, answered for the beads' own places and their own sizes. The room is an
 * upright cylinder, as the stand-in's.
 */
export function beadsNear(rested: RestedBeads, room: { x: number; z: number; top: number; bottom: number; radius: number }, clear: number): boolean {
  const B = trimSettings.beads;
  const p = rested.rest.places;
  for (let i = 0; i < rested.kinds.length; i += 1) {
    const half = (rested.kinds[i] === 1 ? B.big : B.small) / 2;
    const y = p[i * 3 + 1]!;
    const dy = Math.max(room.bottom - y, y - room.top, 0);
    if (dy >= clear + half) continue;
    const dr = Math.max(exact.hypot(p[i * 3]! - room.x, p[i * 3 + 2]! - room.z) - room.radius, 0);
    if (exact.hypot(dr, dy) - half < clear) return true;
  }
  return false;
}
