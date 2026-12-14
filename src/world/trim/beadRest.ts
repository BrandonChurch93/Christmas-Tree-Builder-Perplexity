// Where the crystal beads rest (kit/02-SUBJECT.md: a garland rests on the branch tips). The stand-in lays its
// pieces on the crown's outline, which knows nothing of the shoots, so a laid piece may lie on a shoot's own middle
// line: a bead there would have the wood run through the glass. Here a bead stands off its laid piece, straight
// away from the trunk, until no shoot's middle line runs inside a big bead, and the beads beside it follow, eased
// along the length, so that the thread stays a fair line and no bead jumps against its neighbours.
// No laid piece is moved and none is added or left out: the scene's fingerprint and its rule of what stands near a
// hang place read the laid pieces as before. The same tree and the same garland give the same places.
// One drape's beads do not stand on its laid pieces at all: Swag's (restedBeads below, decision (102)). The rings
// the stand-in lays for it are not moved either; the scene's fingerprint reads them still, and its rule of what
// stands near a hang place reads them until it asks garlandNearOf of ./build.ts.
import * as exact from '../../core/exact';
import { lookSettings } from '../../core/lookSettings';
import { drawnTwigs } from '../tree/fraser';
import { reachAt, TWIG_FLOATS, type GrownTree } from '../tree/grow';
import { dipLineSteps, type DipLine } from './beadDip';
import { beadKinds, beadRuns, type BeadRun } from './beadShape';
import { GARLAND_FLOATS, layGarland, layNamedGarland, type GarlandRun } from './standin';
import { trimSettings } from './trimSettings';

/** Where each bead of a laid garland stands. */
export interface BeadRest {
  /** Three numbers a laid piece: the middle of its bead. */
  places: Float32Array;
  /** One number a laid piece: how far its bead stands from the piece, in metres. */
  off: Float32Array;
  /** The most a bead stands off, and how many beads stand off at all. */
  most: number;
  moved: number;
  /** Big beads a shoot's middle line ran inside on the laid pieces, and those it still runs inside (a bead that came clear nowhere within the settings' `most`). */
  were: number;
  inside: number;
  /** The rests the thread hangs from, how many of them a shoot holds out, and the deepest sag between two, in metres. */
  rests: number;
  held: number;
  sag: number;
}

/** The crown a garland hangs on: how far its tips reach at a height, and the height under which nothing hangs. */
export interface Crown {
  reach(y: number): number;
  floor: number;
}

const cosh = (x: number): number => (exact.exp(x) + exact.exp(-x)) / 2;

/**
 * The beads' places on a laid garland. `kinds` says which piece carries a big bead (beadKinds); `twigs` is the
 * tree's drawn shoots (drawnTwigs of ../tree/fraser.ts, TWIG_FLOATS a shoot), or null where the tree has none: then
 * every bead stands on its laid piece.
 *
 * With a `crown` the thread hangs from rest to rest. A rest is a bead a shoot holds out; of two rests closer
 * together than the settings' `swag` the one that stands farther out stays. Between two rests the thread does not
 * go back in to its laid pieces: it keeps its way off the tips from the one rest to the other and sags between
 * them as a chain does, as deep as its own length allows, which is the length of the laid pieces between the two.
 * The beads lie along it at even steps, in the laid order. Without a crown a bead only stands straight out from
 * its laid piece.
 *
 * `plain` asks for the shoots near a bead the first way they were found, by a pass over every shoot for every bead:
 * the same places to the bit, many times slower, kept for the test that says so.
 *
 * `dipped` asks for the laying of ./beadDip.ts on every length that is not closed and goes a whole round: the thread
 * hangs in one broad dip a pass between few rests, on the boughs. It is how Swag's beads lie (restedBeads).
 * `boughs` false leaves the boughs out of that laying: the thread keeps to the crown's outline between its rests
 * (the first drawn variant), which is how it lies on a tree whose shoots are stand-ins.
 */
export function beadRest(run: GarlandRun, runs: readonly BeadRun[], kinds: Uint8Array, twigs: Float32Array | null, crown: Crown | null = null, plain = false, dipped = false, boughs = true): BeadRest {
  const steps = beadRestSteps(run, runs, kinds, twigs, crown, plain, dipped, boughs);
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
  }
}

/**
 * beadRest in steps: the same work in the same order, stopped between its parts (the grid of the shoots, a seating
 * of the line, the hung thread, a settling), so that a rest can be made ahead a part at a time (./beadAhead.ts).
 * Run to its end it hands what beadRest hands, to the bit: beadRest is this run to its end.
 */
export function* beadRestSteps(run: GarlandRun, runs: readonly BeadRun[], kinds: Uint8Array, twigs: Float32Array | null, crown: Crown | null = null, plain = false, dipped = false, boughs = true): Generator<undefined, BeadRest, undefined> {
  const B = trimSettings.beads;
  const R = B.rest;
  // How much is done between two stops of beadRestSteps: beads asked of beads in a settling, cuts of a span placed
  // in the hanging. They change no place.
  const STOP_SETTLE = 300000;
  const STOP_HANG = 2400;
  const n = run.count;
  const laid = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) for (let k = 0; k < 3; k += 1) laid[i * 3 + k] = run.pieces[i * GARLAND_FLOATS + k]!;
  const none: BeadRest = { places: laid, off: new Float32Array(n), most: 0, moved: 0, were: 0, inside: 0, rests: 0, held: 0, sag: 0 };
  if (!twigs || twigs.length < TWIG_FLOATS) return none;
  const count = Math.floor(twigs.length / TWIG_FLOATS);
  const keep = B.big / 2 + R.clear;

  // The shoots sorted into the cells of a grid by the middle of each, with half its length. A bead goes out along
  // a level line; a shoot can meet it only if its middle lies within half its length and the bead's keep of that
  // line, so a bead asks only the cells its line passes by.
  const CELL = 0.06;
  const shoots = plain ? 0 : count;
  const middles = new Float32Array(shoots * 4);
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  let longest = 0;
  for (let t = 0; t < shoots; t += 1) {
    const o = t * TWIG_FLOATS;
    const half = twigs[o + 6]! / 2;
    for (let k = 0; k < 3; k += 1) middles[t * 4 + k] = twigs[o + k]! + twigs[o + 3 + k]! * half;
    middles[t * 4 + 3] = half;
    for (let k = 0; k < 3; k += 1) {
      low[k] = Math.min(low[k]!, middles[t * 4 + k]!);
      high[k] = Math.max(high[k]!, middles[t * 4 + k]!);
    }
    longest = Math.max(longest, middles[t * 4 + 3]!);
  }
  yield;
  const cellAt = (v: number, k: number): number => Math.floor((v - low[k]!) / CELL);
  const cells = [0, 1, 2].map((k) => (shoots > 0 ? cellAt(high[k]!, k) + 1 : 0));
  // The shoots of a cell stand together in `sorted` (the middle, half the length) and `shootAt` (which shoot).
  const starts = new Uint32Array(cells[0]! * cells[1]! * cells[2]! + 1);
  const cellOf = (t: number): number => (cellAt(middles[t * 4 + 1]!, 1) * cells[2]! + cellAt(middles[t * 4 + 2]!, 2)) * cells[0]! + cellAt(middles[t * 4]!, 0);
  for (let t = 0; t < shoots; t += 1) starts[cellOf(t) + 1]! += 1;
  for (let c = 1; c < starts.length; c += 1) starts[c]! += starts[c - 1]!;
  const sorted = new Float32Array(shoots * 4);
  const shootAt = new Uint32Array(shoots);
  const filled = new Uint32Array(starts.length);
  for (let t = 0; t < shoots; t += 1) {
    const c = cellOf(t);
    const at = starts[c]! + filled[c]!;
    filled[c]! += 1;
    for (let k = 0; k < 4; k += 1) sorted[at * 4 + k] = middles[t * 4 + k]!;
    shootAt[at] = t * TWIG_FLOATS;
  }
  yield;
  // What is added to a shoot's reach so that no rounding of a sum leaves out a shoot that could touch: 10 microns.
  const SURE = 1e-5;
  // A bead's list is made with room to spare and kept while the bead's way out, at both its ends, lies within that
  // room of the way the list was made for. The line is seated many times and moves little between most of them; a
  // longer list changes no answer.
  const SPARE = 0.02;
  const lists: number[][] = [];
  const madeFor = new Float32Array(plain ? 0 : n * 5);

  // A line of beads as it stands before any of them is pushed off it: the way out from the trunk at each bead,
  // level with the floor, and the shoots a big bead could meet anywhere on its way out.
  const seat = (p: Float32Array) => {
    const out = new Float32Array(n * 2);
    for (let i = 0; i < n; i += 1) {
      const x = p[i * 3]!;
      const z = p[i * 3 + 2]!;
      const l = exact.hypot(x, z);
      if (l < 1e-6) continue;
      out[i * 2] = x / l;
      out[i * 2 + 1] = z / l;
    }
    const near: number[][] = [];
    for (let i = 0; i < n; i += 1) {
      const list: number[] = [];
      near.push(list);
      if (kinds[i] !== 1) continue;
      const px = p[i * 3]!;
      const py = p[i * 3 + 1]!;
      const pz = p[i * 3 + 2]!;
      if (!plain) {
        // The bead's way out is a level line as long as the settings' most. A shoot is listed if its middle lies
        // within half its length and the bead's keep of that line: one whose middle lies farther off touches the
        // bead nowhere on it, so the answers of clearAt are the same as with the longer list of the plain way.
        const ox = out[i * 2]!;
        const oz = out[i * 2 + 1]!;
        const way = R.most + SURE;
        const ex = px + ox * way;
        const ez = pz + oz * way;
        const kept = lists[i];
        if (kept) {
          const m = i * 5;
          const dy = py - madeFor[m + 1]!;
          const ax = px - madeFor[m]!;
          const az = pz - madeFor[m + 2]!;
          const bx = ex - madeFor[m + 3]!;
          const bz = ez - madeFor[m + 4]!;
          const room = (SPARE - SURE) * (SPARE - SURE);
          if (ax * ax + dy * dy + az * az <= room && bx * bx + dy * dy + bz * bz <= room) {
            near[i] = kept;
            continue;
          }
        }
        madeFor[i * 5] = px;
        madeFor[i * 5 + 1] = py;
        madeFor[i * 5 + 2] = pz;
        madeFor[i * 5 + 3] = ex;
        madeFor[i * 5 + 4] = ez;
        lists[i] = list;
        const pad = longest + keep + SURE + SPARE;
        const cut = (v: number, k: number): number => Math.min(cells[k]! - 1, Math.max(0, cellAt(v, k)));
        const x0 = cut(Math.min(px, ex) - pad, 0);
        const x1 = cut(Math.max(px, ex) + pad, 0);
        const y0 = cut(py - pad, 1);
        const y1 = cut(py + pad, 1);
        const z0 = cut(Math.min(pz, ez) - pad, 2);
        const z1 = cut(Math.max(pz, ez) + pad, 2);
        for (let cy = y0; cy <= y1; cy += 1) {
          for (let cz = z0; cz <= z1; cz += 1) {
            const row = (cy * cells[2]! + cz) * cells[0]!;
            const end = starts[row + x1 + 1]!;
            for (let k = starts[row + x0]!; k < end; k += 1) {
              const reach = sorted[k * 4 + 3]! + keep + SURE + SPARE;
              const dy = sorted[k * 4 + 1]! - py;
              if (dy > reach || dy < -reach) continue;
              const dx = sorted[k * 4]! - px;
              const dz = sorted[k * 4 + 2]! - pz;
              const u = Math.min(way, Math.max(0, dx * ox + dz * oz));
              const qx = dx - ox * u;
              const qz = dz - oz * u;
              if (qx * qx + dy * dy + qz * qz <= reach * reach) list.push(shootAt[k]!);
            }
          }
        }
        continue;
      }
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
    // Is a big bead clear of every shoot's middle line when it stands this far off the line.
    const clearAt = (i: number, e: number): boolean => {
      const x = p[i * 3]! + out[i * 2]! * e;
      const y = p[i * 3 + 1]!;
      const z = p[i * 3 + 2]! + out[i * 2 + 1]! * e;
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
    // How far along its length each bead lies, by the steps from bead to bead.
    const along = new Float64Array(n);
    for (const r of runs) {
      for (let k = 1; k < r.count; k += 1) {
        const a = (r.from + k - 1) * 3;
        const b = (r.from + k) * 3;
        along[r.from + k] = along[r.from + k - 1]! + exact.hypot(p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!);
      }
    }
    const whole = (r: BeadRun): number => {
      const a = r.from * 3;
      const b = (r.from + r.count - 1) * 3;
      return along[r.from + r.count - 1]! + (r.closed ? exact.hypot(p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!) : 0);
    };
    return { p, out, clearAt, least, along, whole };
  };

  // What a bead gives up of a neighbour's way off by how far along the length it lies from it: nothing beside it,
  // `ease` a metre farther on, so the line of the beads is round over the bead that had to move and fair beside it.
  const gives = (d: number): number => R.ease * (Math.sqrt(d * d + R.round * R.round) - R.round);
  // Every big bead of a line comes clear: it stands off the line, and the beads beside it follow, eased.
  const settle = function* (s: ReturnType<typeof seat>, need: Float32Array): Generator<undefined, Float32Array, undefined> {
    const off = new Float32Array(n);
    const fairer = new Float32Array(runs.reduce((most, r) => Math.max(most, r.count), 0));
    let done = 0;
    for (let pass = 0; pass < R.passes; pass += 1) {
      for (const r of runs) {
        const last = r.from + r.count - 1;
        const whole = s.whole(r);
        for (let i = r.from; i <= last; i += 1) {
          let e = need[i]!;
          for (let j = r.from; j <= last; j += 1) {
            if (need[j]! <= e) continue;
            let d = Math.abs(s.along[i]! - s.along[j]!);
            if (r.closed) d = Math.min(d, whole - d);
            e = Math.max(e, need[j]! - gives(d));
          }
          off[i] = e;
          // A stop when enough is asked since the last (beads asked of beads), in the middle of a length too.
          done += r.count;
          if (done >= STOP_SETTLE) {
            done = 0;
            yield;
          }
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
        if (kinds[i] !== 1 || off[i]! <= 0 || s.clearAt(i, off[i]!)) continue;
        const e = s.least(i, off[i]! + R.stride);
        if (e > need[i]!) {
          need[i] = e;
          changed = true;
        }
      }
      if (!changed) break;
    }
    return off;
  };

  // On the laid pieces: which big beads a shoot's middle line runs inside, and how far out each comes clear.
  const first = seat(laid);
  yield;
  const need = new Float32Array(n);
  let were = 0;
  for (let i = 0; i < n; i += 1) {
    if (kinds[i] !== 1 || first.clearAt(i, 0)) continue;
    were += 1;
    need[i] = first.least(i, R.stride);
  }
  yield;
  let line = first;
  let rests = 0;
  let held = 0;
  let sag = 0;
  // The most times the beads are set at even steps after some stood off a shoot; the hung laying has its own.
  let evens: number = R.even;
  if (crown && R.swag > 0) {
    // The rests of each length, once. The two ends of an open length hold the thread; then the beads a shoot
    // holds out, the farthest out first, none within a swag of one already taken.
    const restsOf: number[][] = [];
    // The hung laying (./beadDip.ts): the lengths it hangs, each with its thread. Not asked for, none.
    const dips: (DipLine | null)[] = [];
    for (const r of runs) {
      const c = r.count;
      const all: number[] = [];
      restsOf.push(all);
      dips.push(dipped && !r.closed ? yield* dipLineSteps(laid, r.from, c, crown, boughs ? twigs : null) : null);
      if (c < 3 || dips[dips.length - 1]) continue;
      const taken: number[] = r.closed ? [] : [0, c - 1];
      const apart = (a: number, b: number): number => (r.closed ? Math.min(Math.abs(a - b), c - Math.abs(a - b)) : Math.abs(a - b));
      const asked: number[] = [];
      for (let k = 0; k < c; k += 1) if (need[r.from + k]! > 0) asked.push(k);
      asked.sort((a, b) => need[r.from + b]! - need[r.from + a]! || a - b);
      for (const k of asked) {
        if (taken.some((t) => apart(k, t) < R.swag)) continue;
        taken.push(k);
        held += 1;
      }
      if (taken.length === 0) taken.push(0);
      taken.sort((a, b) => a - b);
      // Where no shoot holds a bead out for more than a swag and a half, the thread rests on the tips as it was
      // laid, at even steps, on a big bead.
      for (const k of taken) all.push(k);
      const ends = r.closed ? taken.length : taken.length - 1;
      for (let q = 0; q < ends; q += 1) {
        const a = taken[q]!;
        const b = q + 1 < taken.length ? taken[q + 1]! : taken[0]! + c;
        const parts = taken.length === 1 ? Math.max(3, Math.round(c / R.swag)) : Math.max(1, Math.round((b - a) / R.swag));
        for (let f = 1; f < parts; f += 1) {
          let k = a + Math.round(((b - a) * f) / parts);
          if (kinds[r.from + (k % c)] !== 1 && k + 1 < b) k += 1;
          all.push(k % c);
        }
      }
      all.sort((a, b) => a - b);
    }

    // The thread hung from its rests.
    const hang = function* (): Generator<undefined, Float32Array, undefined> {
      const hung = new Float32Array(laid);
      sag = 0;
      let done = 0;
      for (let at = 0; at < runs.length; at += 1) {
        const r = runs[at]!;
        const c = r.count;
        const all = restsOf[at]!;
        const dip = dips[at];
        if (dip) {
          hung.set(dip.places, r.from * 3);
          sag = Math.max(sag, dip.sag);
          continue;
        }
        if (c < 3 || all.length === 0) continue;
        // Each bead of the length by its turn about the trunk, counted on round the tree, and its way off the
        // crown's tips as laid.
        const turn = new Float64Array(c + 1);
        const tips = new Float64Array(c);
        for (let k = 0; k <= c; k += 1) {
          const o = (r.from + (k % c)) * 3;
          const angle = exact.atan2(laid[o]!, laid[o + 2]!);
          if (k === 0) turn[0] = angle;
          else {
            let d = angle - turn[k - 1]!;
            d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
            turn[k] = turn[k - 1]! + d;
          }
          if (k < c) tips[k] = exact.hypot(laid[o]!, laid[o + 2]!) - crown.reach(laid[o + 1]!);
        }
        const round = turn[c]! - turn[0]!;
        const thread = first.whole(r);
        // Every rest stands where its shoot holds it. A rest that a neighbour, held farther out, carries the
        // thread clear past stands out on the thread: the thread leaves the neighbour straight and comes to lie
        // on the crown only beyond it.
        const stands = new Map<number, number>();
        const girth = (k: number): number => exact.hypot(laid[(r.from + k) * 3]!, laid[(r.from + k) * 3 + 2]!);
        const past = (k: number, j: number, between: number): number => {
          const mine = girth(k);
          const its = girth(j) + stands.get(j)!;
          if (its <= mine) return 0;
          const leave = exact.acos(mine / its);
          return between < leave ? mine / exact.cos(leave - between) - mine : 0;
        };
        for (const k of all) stands.set(k, need[r.from + k]!);
        for (let f = 0; f < 3; f += 1) {
          for (let q = 0; q < all.length; q += 1) {
            if (!r.closed && (q === 0 || q === all.length - 1)) {
              const j = q === 0 ? all[1]! : all[q - 1]!;
              stands.set(all[q]!, Math.max(stands.get(all[q]!)!, past(all[q]!, j, Math.abs(turn[all[q]!]! - turn[j]!))));
              continue;
            }
            const a = q > 0 ? all[q - 1]! : all[all.length - 1]! - c;
            const b = q + 1 < all.length ? all[q + 1]! : all[0]! + c;
            const before = Math.abs(turn[all[q]!]! - (a < 0 ? turn[a + c]! - round : turn[a]!));
            const after = Math.abs((b >= c ? turn[b - c]! + round : turn[b]!) - turn[all[q]!]!);
            stands.set(all[q]!, Math.max(stands.get(all[q]!)!, past(all[q]!, ((a % c) + c) % c, before), past(all[q]!, b % c, after)));
          }
        }
        const seatRest = (k: number): void => {
          const i = r.from + k;
          hung[i * 3] = laid[i * 3]! + first.out[i * 2]! * stands.get(k)!;
          hung[i * 3 + 2] = laid[i * 3 + 2]! + first.out[i * 2 + 1]! * stands.get(k)!;
        };
        for (const k of all) seatRest(k);
        const todo: [number, number][] = [];
        const spans = r.closed ? all.length : all.length - 1;
        for (let q = spans - 1; q >= 0; q -= 1) todo.push([all[q]!, q + 1 < all.length ? all[q + 1]! : all[0]! + c]);
        while (todo.length > 0) {
          const [a, b] = todo.pop()!;
          const m = b - a;
          const ia = r.from + (a % c);
          const ib = r.from + (b % c);
          const ea = stands.get(a % c)!;
          const eb = stands.get(b % c)!;
          if (m < 2) continue;
          const ta = a >= c ? turn[a - c]! + round : turn[a]!;
          const tb = b >= c ? turn[b - c]! + round : turn[b]!;
          const ya = laid[ia * 3 + 1]!;
          const yb = laid[ib * 3 + 1]!;
          const ra = exact.hypot(laid[ia * 3]!, laid[ia * 3 + 2]!) + ea;
          const rb = exact.hypot(laid[ib * 3]!, laid[ib * 3 + 2]!) + eb;
          const across = Math.abs(tb - ta);
          const straight = across < Math.PI - 0.01 ? ra * rb * exact.sin(across) * (tb > ta ? 1 : -1) : 0;
          const floor = Math.min(crown.floor, ya, yb);
          const soft = R.soft * 2;
          const length = ((b >= c ? first.along[ib]! + thread : first.along[ib]!) - (a >= c ? first.along[ia]! + thread : first.along[ia]!)) * R.slack;
          const wide = (across * (ra + rb)) / 2;
          // Over a rest the thread would turn a corner. It lies round over it instead: near a rest its sag and
          // its way off the trunk are read a little nearer the rest than the bead stands.
          const turnBy = Math.min(0.25, R.round / Math.max(wide, 1e-6));
          const rounder = 0.5 / (Math.sqrt(0.25 + turnBy * turnBy) - turnBy);
          // The chain's depth is sought by many measures of the same cuts of the span. What a cut's place owes to
          // where it lies along the span alone is worked out the first time and read after (`known`), and the
          // depth's own term once for each depth: the same sums of the same numbers, so the same places. The
          // plain way works every one out each time.
          const cuts = m * 4;
          const known = new Uint8Array(plain ? 0 : cuts + 1);
          const flats = new Float64Array(known.length);
          const sines = new Float64Array(known.length);
          const cosines = new Float64Array(known.length);
          let depthOf = Number.NaN;
          let topOf = 0;
          const place = (at: number, deep: number, into: Float64Array, o: number, cut = -1): void => {
            const side = Math.min(at, 1 - at);
            const read = (Math.sqrt(side * side + turnBy * turnBy) - turnBy) * rounder;
            const t = at < 0.5 ? read : 1 - read;
            let top = 0;
            if (deep > 1e-6) {
              if (plain) top = cosh(deep);
              else {
                if (deep !== depthOf) {
                  depthOf = deep;
                  topOf = cosh(deep);
                }
                top = topOf;
              }
            }
            const drop = deep > 1e-6 ? (wide / (2 * deep)) * (top - cosh(deep * (2 * t - 1))) : 0;
            // It hangs no lower than the crown's lowest boughs.
            const low = ya + (yb - ya) * at - drop - floor;
            const y = floor + (low + Math.sqrt(low * low + soft * soft * t * (1 - t))) / 2;
            const angle = ta + (tb - ta) * at;
            // The crown's tips at that height.
            let reach = crown.reach(y) + tips[a % c]! + (tips[b % c]! - tips[a % c]!) * t;
            // Level with the floor the thread runs straight: from rest to rest where that line clears the crown,
            // else from each rest to where it comes to lie on the crown's tips.
            let line: number;
            let sine: number;
            let cosine: number;
            if (cut >= 0 && known[cut] === 1) {
              line = flats[cut]!;
              sine = sines[cut]!;
              cosine = cosines[cut]!;
            } else {
              line = straight !== 0 ? straight / (ra * exact.sin((tb - ta) * t) + rb * exact.sin((tb - ta) * (1 - t))) : 0;
              sine = exact.sin(angle);
              cosine = exact.cos(angle);
              if (cut >= 0) {
                flats[cut] = line;
                sines[cut] = sine;
                cosines[cut] = cosine;
                known[cut] = 1;
              }
            }
            const leaveA = reach < ra ? exact.acos(reach / ra) : 0;
            const leaveB = reach < rb ? exact.acos(reach / rb) : 0;
            if (across * t < leaveA) line = Math.max(line, reach / exact.cos(leaveA - across * t));
            if (across * (1 - t) < leaveB) line = Math.max(line, reach / exact.cos(leaveB - across * (1 - t)));
            const lies = line - reach;
            reach += (lies + Math.sqrt(lies * lies + soft * soft * t * (1 - t))) / 2;
            into[o] = sine * reach;
            into[o + 1] = y;
            into[o + 2] = cosine * reach;
          };
          // The chain is as deep as the thread is long.
          const pts = new Float64Array((cuts + 1) * 3);
          const sums = new Float64Array(cuts + 1);
          const measure = (deep: number): number => {
            done += cuts + 1;
            for (let j = 0; j <= cuts; j += 1) {
              place(j / cuts, deep, pts, j * 3, plain ? -1 : j);
              if (j > 0) sums[j] = sums[j - 1]! + exact.hypot(pts[j * 3]! - pts[j * 3 - 3]!, pts[j * 3 + 1]! - pts[j * 3 - 2]!, pts[j * 3 + 2]! - pts[j * 3 - 1]!);
            }
            return sums[cuts]!;
          };
          let deep = 0;
          if (measure(0) < length) {
            let low = 0;
            let high: number = R.deep;
            if (measure(high) > length) {
              for (let f = 0; f < 24; f += 1) {
                const mid = (low + high) / 2;
                if (measure(mid) < length) low = mid;
                else high = mid;
                // A stop when enough cuts are placed since the last, in the middle of a span's seeking too.
                if (done >= STOP_HANG) {
                  done = 0;
                  yield;
                }
              }
            }
            deep = high;
          }
          const total = measure(deep);
          const hangs = deep > 1e-6 ? (wide / (2 * deep)) * (cosh(deep) - 1) : 0;
          // A swag that would hang under the crown's lowest boughs is held up by them: a rest half way.
          if (m >= R.least * 2 && (ya + yb) / 2 - hangs < crown.floor) {
            let mid = a + Math.round(m / 2);
            if (kinds[r.from + (mid % c)] !== 1) mid += 1;
            all.push(mid % c);
            all.sort((x, y) => x - y);
            stands.set(mid % c, Math.max(need[r.from + (mid % c)]!, past(mid % c, a % c, Math.abs((mid >= c ? turn[mid - c]! + round : turn[mid]!) - ta)), past(mid % c, b % c, Math.abs(tb - (mid >= c ? turn[mid - c]! + round : turn[mid]!)))));
            seatRest(mid % c);
            todo.push([mid, b], [a, mid]);
            continue;
          }
          sag = Math.max(sag, hangs);
          // The beads at even steps along it.
          const spot = new Float64Array(3);
          let j = 0;
          for (let k = 1; k < m; k += 1) {
            const i = r.from + ((a + k) % c);
            const want = (total * k) / m;
            while (j < cuts - 1 && sums[j + 1]! < want) j += 1;
            const part = sums[j + 1]! > sums[j]! ? (want - sums[j]!) / (sums[j + 1]! - sums[j]!) : 0;
            place((j + part) / cuts, deep, spot, 0);
            hung[i * 3] = spot[0]!;
            hung[i * 3 + 1] = spot[1]!;
            hung[i * 3 + 2] = spot[2]!;
          }
          if (done >= STOP_HANG) {
            done = 0;
            yield;
          }
        }
      }
      // Over a rest the thread still turns a corner between one bead and the next, sharper the deeper it
      // hangs. Beads on a thread cannot: each comes half way to the middle of its two neighbours, a few times.
      const next = new Float32Array(hung);
      for (let f = 0; f < R.lie; f += 1) {
        for (const r of runs) {
          const c = r.count;
          if (c < 3) continue;
          for (let k = r.closed ? 0 : 1; k < (r.closed ? c : c - 1); k += 1) {
            const i = (r.from + k) * 3;
            const h = (r.from + ((k + c - 1) % c)) * 3;
            const j = (r.from + ((k + 1) % c)) * 3;
            for (let x = 0; x < 3; x += 1) next[i + x] = hung[i + x]! / 2 + (hung[h + x]! + hung[j + x]!) / 4;
          }
        }
        hung.set(next);
      }
      return hung;
    };
    // On the hung line a bead may lie on another shoot: it stands off there as before.
    const hungLine = yield* hang();
    yield;
    line = seat(hungLine);
    yield;
    rests = restsOf.reduce((sum, all) => sum + all.length, 0);
    for (const dip of dips) if (dip) rests += dip.rests;
    if (dips.some((dip) => dip !== null)) evens = R.dip.even;
    need.fill(0);
    for (let i = 0; i < n; i += 1) if (kinds[i] === 1 && !line.clearAt(i, 0)) need[i] = line.least(i, R.stride);
  } else if (were === 0) return none;

  yield;
  let push = yield* settle(line, need);
  yield;
  // A line with every bead as far off it as it was pushed.
  const pushed = (s: ReturnType<typeof seat>, by: Float32Array): Float32Array => {
    const to = new Float32Array(s.p);
    for (let i = 0; i < n; i += 1) {
      to[i * 3] = to[i * 3]! + s.out[i * 2]! * by[i]!;
      to[i * 3 + 2] = to[i * 3 + 2]! + s.out[i * 2 + 1]! * by[i]!;
    }
    return to;
  };
  let places = pushed(line, push);
  if (crown && R.swag > 0) {
    // The beads that stood off a shoot drew the thread out between them, and bare thread showed. The beads are
    // set at even steps along the thread as it then runs; a big bead that comes onto a shoot by that stands off
    // again, less each time.
    const spaced = (p: Float32Array): Float32Array => {
      const to = new Float32Array(p);
      for (const r of runs) {
        const c = r.count;
        if (c < 3) continue;
        const ends = r.closed ? c : c - 1;
        const sums = new Float64Array(ends + 1);
        for (let k = 0; k < ends; k += 1) {
          const a = (r.from + k) * 3;
          const b = (r.from + ((k + 1) % c)) * 3;
          sums[k + 1] = sums[k]! + exact.hypot(p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!);
        }
        let j = 0;
        for (let k = 1; k < (r.closed ? c : c - 1); k += 1) {
          const want = (sums[ends]! * k) / ends;
          while (j < ends - 1 && sums[j + 1]! < want) j += 1;
          const part = sums[j + 1]! > sums[j]! ? (want - sums[j]!) / (sums[j + 1]! - sums[j]!) : 0;
          const a = (r.from + j) * 3;
          const b = (r.from + ((j + 1) % c)) * 3;
          for (let x = 0; x < 3; x += 1) to[(r.from + k) * 3 + x] = p[a + x]! + (p[b + x]! - p[a + x]!) * part;
        }
      }
      return to;
    };
    for (let pass = 0; pass < evens; pass += 1) {
      line = seat(spaced(places));
      yield;
      need.fill(0);
      let asks = false;
      for (let i = 0; i < n; i += 1) {
        if (kinds[i] !== 1 || line.clearAt(i, 0)) continue;
        need[i] = line.least(i, R.stride);
        asks = true;
      }
      push = asks ? yield* settle(line, need) : new Float32Array(n);
      places = asks ? pushed(line, push) : line.p;
      if (!asks) break;
      yield;
    }
  }
  const off = new Float32Array(n);
  let most = 0;
  let moved = 0;
  let inside = 0;
  for (let i = 0; i < n; i += 1) {
    const e = push[i]!;
    if (kinds[i] === 1 && !line.clearAt(i, e)) inside += 1;
    const d = exact.hypot(places[i * 3]! - laid[i * 3]!, places[i * 3 + 1]! - laid[i * 3 + 1]!, places[i * 3 + 2]! - laid[i * 3 + 2]!);
    off[i] = d;
    if (d > 0) {
      moved += 1;
      most = Math.max(most, off[i]!);
    }
  }
  return { places, off, most, moved, were, inside, rests, held, sag };
}

/** A laid garland's beads as they stand on a tree: its lengths, which piece carries a big bead, and where each rests. */
export interface RestedBeads {
  /** The pieces the beads stand on: the laid garland's own, or for Swag the one string wound aslant. */
  run: GarlandRun;
  /** True where the thread hangs by ./beadDip.ts. */
  hung: boolean;
  runs: readonly BeadRun[];
  kinds: Uint8Array;
  rest: BeadRest;
}

const kept = new WeakMap<object, Map<string, RestedBeads>>();
const marks = new WeakMap<Float32Array, string>();
/** The rests half made ahead (restedBeadsStep): the work of each where it stopped. */
const halves = new WeakMap<object, Map<string, Generator<undefined, RestedBeads, undefined>>>();

/**
 * The beads of a laid garland as they rest on a tree, kept for the tree and the laid pieces: the garland that is
 * drawn and the scene's rule of what stands near a hang place read the same places, and the search is made once.
 * `tree` is the tree as the scene grew it; an outline alone has no shoots, and the beads stand on their pieces.
 * `step` is the stand-in's step from piece to piece.
 *
 * SWAG. The stand-in lays Swag as level rings, one a row. The beads of a Swag do not stand on those: they are one
 * string wound aslant round the tree, a round a row (the pieces the stand-in lays for Spiral with the same rows),
 * and the thread hangs from few rests in one broad dip a pass (./beadDip.ts): on the boughs of the fir with its
 * own shoots, on the crown's outline where the tree's shoots are stand-ins. The rings are read
 * only to know the rows; `run` of the answer holds the pieces the beads stand on. Spiral and Cascade stand on
 * their own laid pieces, as they did.
 */
export function restedBeads(tree: object, laid: Laid, step: number): RestedBeads {
  const ask = asked(tree, laid, step);
  let byRun = kept.get(tree);
  if (!byRun) kept.set(tree, (byRun = new Map()));
  let made = byRun.get(ask.key);
  if (!made) {
    // A rest that is half made ahead is finished here, at once: the same work to its end, so the same places.
    const half = halves.get(tree)?.get(ask.key) ?? makeRested(tree, laid, step, ask);
    for (;;) {
      const part = half.next();
      if (part.done) {
        made = part.value;
        break;
      }
    }
    halves.get(tree)?.delete(ask.key);
    byRun.set(ask.key, made);
  }
  return made;
}

/**
 * One part of the work of restedBeads for a rest that is not asked for yet (./beadAhead.ts): the store restedBeads
 * reads is filled when the last part is done. True when the rest is made, by this call or before it.
 */
export function restedBeadsStep(tree: object, laid: Laid, step: number): boolean {
  const ask = asked(tree, laid, step);
  let byRun = kept.get(tree);
  if (!byRun) kept.set(tree, (byRun = new Map()));
  if (byRun.has(ask.key)) return true;
  let byKey = halves.get(tree);
  if (!byKey) halves.set(tree, (byKey = new Map()));
  let half = byKey.get(ask.key);
  if (!half) byKey.set(ask.key, (half = makeRested(tree, laid, step, ask)));
  const part = half.next();
  if (!part.done) return false;
  byKey.delete(ask.key);
  byRun.set(ask.key, part.value);
  return true;
}

/**
 * Laid pieces as restedBeads is asked with them. The drape and the rows are the asker's own words: the stand-in's
 * run does not hold them (its file keeps the bytes the parts register has on record). With neither, the beads
 * stand on the pieces as they are laid.
 */
export type Laid = Pick<GarlandRun, 'pieces' | 'count'> & { drape?: string; rows?: number };

/**
 * The stand-in's laying of a named garland, with the drape and the rows it was asked with beside it: the rows as
 * the laying counts them, rounded and never under one. What a Swag of beads is known by (restedBeads).
 */
export function laidAsked(tree: Parameters<typeof layNamedGarland>[0], garland: string, drape: string, rows: number): GarlandRun & Required<Pick<Laid, 'drape' | 'rows'>> {
  return { ...layNamedGarland(tree, garland, drape, rows), drape, rows: Number.isFinite(rows) ? Math.max(1, Math.round(rows)) : 1 };
}

/** What is asked of a tree and its laid pieces: the store's key, and how the beads are to stand. */
function asked(tree: object, laid: Laid, step: number): { key: string; outline: boolean; hung: boolean; shoots: boolean } {
  let mark = marks.get(laid.pieces);
  if (mark === undefined) {
    let h = 2166136261;
    const bytes = new Uint8Array(laid.pieces.buffer, laid.pieces.byteOffset, laid.count * GARLAND_FLOATS * 4);
    for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
    mark = `${laid.count}|${h}`;
    marks.set(laid.pieces, mark);
  }
  const grown = tree as Partial<GrownTree>;
  const outline = typeof grown.height === 'number' && typeof grown.lowest === 'number' && typeof grown.highest === 'number';
  const hung = outline && laid.drape === 'Swag' && typeof laid.rows === 'number';
  // The thread is drawn in to the boughs only where the shoots are the fir's own (the same question ./packing.ts
  // asks): a stand-in tree's flat boughs stand far apart, and a thread drawn in to them runs through its open body.
  const shoots = grown.species === 'fraser' && lookSettings.fraser.real;
  // The hung beads' places are kept apart from the places of the same pieces laid as they are.
  const key = hung ? `${step}|${mark}|hung ${laid.rows}${shoots ? '' : ' outline'}` : `${step}|${mark}`;
  return { key, outline, hung, shoots };
}

/** The making of a rest, in parts: the pieces and their beads, the tree's shoots, then beadRestSteps. */
function* makeRested(tree: object, laid: Laid, step: number, ask: ReturnType<typeof asked>): Generator<undefined, RestedBeads, undefined> {
  const grown = tree as Partial<GrownTree>;
  const run = ask.hung ? layGarland(tree as GrownTree, 'Spiral', laid.rows!, step) : (laid as GarlandRun);
  const runs = beadRuns(run, step);
  const kinds = beadKinds(runs, run.count);
  yield;
  const crown = ask.outline ? { reach: (y: number) => reachAt(tree as GrownTree, y), floor: grown.lowest! } : null;
  const twigs = grown.twigs && grown.twigCount ? drawnTwigs(tree as GrownTree) : null;
  yield;
  const rest = yield* beadRestSteps(run, runs, kinds, twigs, crown, false, ask.hung, ask.shoots);
  return { run, hung: ask.hung, runs, kinds, rest };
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
