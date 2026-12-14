// How Swag's crystal beads hang (decision (102); ./trimSettings.ts, beads.rest.dip; asked for by restedBeads of
// ./beadRest.ts). Spiral and Cascade do not come here.
//
// One string wound aslant round the trunk, as the stand-in lays Spiral, with no closed ring. It rests twice a
// round, at the two edges of the tree as the first view shows it, and at its two ends. The pass in front hangs
// from two rests of one height in one broad dip, low in the middle; the pass behind takes the whole way up to
// the next round, and dips too. Seen from the front a dip is a parabola: its depth falls off with the square of
// the way across from the middle, so the thread comes level over a rest and turns no corner there.
//
// No laid piece is moved, added or left out. The beads lie along the thread at even steps, in the laid order; if
// the thread would be longer than the beads can cover with no more than a small bead's width bare between two,
// every dip is made shallower by one share until it is not.
//
// Three variants were drawn and the second is taken: `boughs` on, two rests a round. The first (`boughs` off) and
// the third (`round` 3) stay behind their two settings; the page cannot reach them. The crown's outline knows nothing of
// where a bough ends, so a thread laid on it stands in the air where the boughs fall short of it. With `boughs`
// on, the thread is drawn in there until it lies on the outermost shoots under it. One tip that points out alone
// does not carry it, a gap between two boughs it spans, where no shoot is found it runs straight between the
// places beside it, and nowhere it stands farther out than the outline's thread did. With `round` 3 the rests
// stand a third of a round apart and every pass climbs and dips, so the string reads more alike from every side;
// the front's middle is the middle of a pass with three rests as with two.
import * as exact from '../../core/exact';
import { TWIG_FLOATS } from '../tree/grow';
import { trimSettings } from './trimSettings';

export interface DipLine {
  /** Three numbers a piece of the length: where its bead lies on the hung thread. */
  places: Float64Array;
  /** The rests, the two ends among them; the deepest dip, in metres; the share the dips were made shallower by (1: not at all). */
  rests: number;
  sag: number;
  share: number;
}

/**
 * The crown's own face, read off its drawn shoots (`twigs`, TWIG_FLOATS a shoot): for a place by its turn about the
 * trunk and its height, how far from the trunk the outermost shoot stands that passes it within the settings'
 * `across` and `up`, no farther out than `within` and no deeper in than the settings' `in`. Under 0: none does.
 */
function* boughFace(twigs: Float32Array): Generator<undefined, ((turn: number, y: number, within: number) => number) | null, undefined> {
  const G = trimSettings.beads.rest.dip.boughs;
  const shoots = Math.floor(twigs.length / TWIG_FLOATS);
  if (shoots === 0) return null;
  // Every shoot is read at even steps along its length; the points are sorted into cells by height and by turn.
  const TURNS = 256;
  const CELL = 0.02;
  let points = 0;
  let low = Infinity;
  let high = -Infinity;
  for (let t = 0; t < shoots; t += 1) {
    const o = t * TWIG_FLOATS;
    const length = twigs[o + 6]!;
    points += Math.max(1, Math.ceil(length / G.cut)) + 1;
    const tip = twigs[o + 1]! + twigs[o + 4]! * length;
    low = Math.min(low, twigs[o + 1]!, tip);
    high = Math.max(high, twigs[o + 1]!, tip);
  }
  yield;
  const levels = Math.floor((high - low) / CELL) + 1;
  const level = (y: number): number => Math.min(levels - 1, Math.max(0, Math.floor((y - low) / CELL)));
  const turnOf = new Float32Array(points);
  const tallOf = new Float32Array(points);
  const farOf = new Float32Array(points);
  const cellOf = new Uint32Array(points);
  const starts = new Uint32Array(levels * TURNS + 1);
  let p = 0;
  for (let t = 0; t < shoots; t += 1) {
    const o = t * TWIG_FLOATS;
    const length = twigs[o + 6]!;
    const steps = Math.max(1, Math.ceil(length / G.cut));
    for (let i = 0; i <= steps; i += 1) {
      const a = (length * i) / steps;
      const x = twigs[o]! + twigs[o + 3]! * a;
      const y = twigs[o + 1]! + twigs[o + 4]! * a;
      const z = twigs[o + 2]! + twigs[o + 5]! * a;
      const turn = exact.atan2(x, z);
      turnOf[p] = turn;
      tallOf[p] = y;
      farOf[p] = exact.hypot(x, z);
      const c = level(y) * TURNS + Math.min(TURNS - 1, Math.max(0, Math.floor(((turn + Math.PI) / (2 * Math.PI)) * TURNS)));
      cellOf[p] = c;
      starts[c + 1]! += 1;
      p += 1;
    }
    // A stop every so many shoots (the steps of dipLineSteps): it changes no place.
    if ((t & 511) === 511) yield;
  }
  yield;
  for (let c = 1; c < starts.length; c += 1) starts[c]! += starts[c - 1]!;
  const turns = new Float32Array(points);
  const talls = new Float32Array(points);
  const fars = new Float32Array(points);
  const filled = new Uint32Array(starts.length);
  for (let k = 0; k < points; k += 1) {
    const c = cellOf[k]!;
    const at = starts[c]! + filled[c]!;
    filled[c]! += 1;
    turns[at] = turnOf[k]!;
    talls[at] = tallOf[k]!;
    fars[at] = farOf[k]!;
  }
  return (turn, y, within) => {
    if (y + G.up < low || y - G.up > high) return -1;
    const inner = Math.max(within - G.in, 0.02);
    if (within < inner) return -1;
    const a = turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI));
    // A shoot deep in passes a place within `across` over a wider turn than one far out.
    const half = Math.min(Math.PI, G.across / inner);
    const from = Math.floor(((a - half + Math.PI) / (2 * Math.PI)) * TURNS);
    const span = Math.min(TURNS, Math.floor(((a + half + Math.PI) / (2 * Math.PI)) * TURNS) - from + 1);
    let best = -1;
    for (let l = level(y - G.up); l <= level(y + G.up); l += 1) {
      for (let s = 0; s < span; s += 1) {
        const c = l * TURNS + ((((from + s) % TURNS) + TURNS) % TURNS);
        for (let k = starts[c]!; k < starts[c + 1]!; k += 1) {
          const r = fars[k]!;
          if (r <= best || r > within || r < inner || Math.abs(talls[k]! - y) > G.up) continue;
          let d = turns[k]! - a;
          d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
          if (Math.abs(d) * r <= G.across) best = r;
        }
      }
    }
    return best;
  };
}

/**
 * The hung thread of one length of a laid garland: `laid` three numbers a piece, the length's `count` pieces from
 * piece `from`. Null where the length is not wound once round the trunk or has no rest between its ends: such a
 * length hangs the way it did. `twigs` is the tree's drawn shoots, for the variant that lies on the boughs; without
 * them, or with that variant off, the thread lies on the crown's outline.
 */
export function dipLine(laid: Float32Array, from: number, count: number, crown: { reach(y: number): number; floor: number }, twigs: Float32Array | null = null): DipLine | null {
  const steps = dipLineSteps(laid, from, count, crown, twigs);
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
  }
}

/** dipLine in steps: the same work in the same order, stopped after the boughs are sorted and after each measure of the thread. dipLine is this run to its end. */
export function* dipLineSteps(laid: Float32Array, from: number, count: number, crown: { reach(y: number): number; floor: number }, twigs: Float32Array | null = null): Generator<undefined, DipLine | null, undefined> {
  const B = trimSettings.beads;
  const D = B.rest.dip;
  if (count < 3) return null;
  // Each piece by its turn about the trunk, counted on round the tree, its height, and its way off the tips.
  const wound = new Float64Array(count);
  const high = new Float64Array(count);
  let off = 0;
  for (let k = 0; k < count; k += 1) {
    const o = (from + k) * 3;
    const angle = exact.atan2(laid[o]!, laid[o + 2]!);
    if (k === 0) wound[0] = angle;
    else {
      let d = angle - wound[k - 1]!;
      d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
      wound[k] = wound[k - 1]! + d;
    }
    high[k] = laid[o + 1]!;
    off += exact.hypot(laid[o]!, laid[o + 2]!) - crown.reach(high[k]!);
  }
  off /= count;
  const whole = wound[count - 1]! - wound[0]!;
  if (Math.abs(whole) < 2 * Math.PI) return null;
  // The string is read the way it is wound: `f` rises from its first piece to its last.
  const way = whole > 0 ? 1 : -1;
  const f0 = way * wound[0]!;
  const f1 = way * wound[count - 1]!;
  const heightAt = (f: number): number => {
    if (f <= f0) return high[0]!;
    if (f >= f1) return high[count - 1]!;
    let a = 0;
    let b = count - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (way * wound[m]! <= f) a = m;
      else b = m;
    }
    const fa = way * wound[a]!;
    const fb = way * wound[b]!;
    return fb > fa ? high[a]! + ((high[b]! - high[a]!) * (f - fa)) / (fb - fa) : high[a]!;
  };
  const up = ((high[count - 1]! - high[0]!) * 2 * Math.PI) / (f1 - f0);
  // The rests: where the string passes an edge; with three a round, a third of a round apart and the first a
  // sixth of a round from the front, so that the front's middle is the middle of a pass with three as with two.
  // None within `end` of a pass of an end of the string.
  const pass = (2 * Math.PI) / D.round;
  const edge = way * D.first * (2 / D.round);
  const firstRest = Math.ceil((f0 + D.end * pass - edge) / pass);
  const lastRest = Math.floor((f1 - D.end * pass - edge) / pass);
  if (lastRest < firstRest) return null;
  const rests = lastRest - firstRest + 1;
  const inFront = (f: number): boolean => exact.cos(way * f - (D.first - Math.PI / 2)) > 0;
  // A rest stands half its dip over the laid line at the middle of the pass in front that hangs from it, so the
  // dip hangs about the laid line: as far under it in the middle as over it at the rests.
  const at = new Float64Array(rests);
  const middle = new Float64Array(rests);
  const dip = new Float64Array(rests);
  // With three rests a round no pass is the one in front: a rest stands half its dip over the laid line where it
  // is, a pass climbs its third of the way up, and its dip is as deep by its own width as a pass in front's is.
  const two = D.round === 2;
  const deepBy = two ? D.deep * up : D.deep * up * (2 / D.round);
  const across = two ? 2 : 2 * exact.sin(Math.PI / D.round);
  for (let j = 0; j < rests; j += 1) {
    at[j] = edge + (firstRest + j) * pass;
    middle[j] = two ? heightAt(inFront(at[j]! + Math.PI / 2) ? at[j]! + Math.PI / 2 : at[j]! - Math.PI / 2) : heightAt(at[j]!);
    dip[j] = Math.max(0, Math.min(deepBy, D.most * across * (crown.reach(middle[j]!) + off)));
  }
  const square = (x: number): number => x * x;
  const heightOn = (f: number, share: number): number => {
    let y: number;
    if (f <= at[0]!) {
      // From an end of the string to its first rest: the half of a dip, the end its low point.
      const top = middle[0]! + (share * dip[0]!) / 2;
      y = high[0]! + (top - high[0]!) * square(exact.sin((Math.PI / 2) * ((f - f0) / (at[0]! - f0))));
    } else if (f >= at[rests - 1]!) {
      const top = middle[rests - 1]! + (share * dip[rests - 1]!) / 2;
      y = high[count - 1]! + (top - high[count - 1]!) * square(exact.sin((Math.PI / 2) * ((f1 - f) / (f1 - at[rests - 1]!))));
    } else {
      const j = Math.min(rests - 2, Math.floor((f - at[0]!) / pass));
      const t = (f - at[j]!) / pass;
      const a = middle[j]! + (share * dip[j]!) / 2;
      const b = middle[j + 1]! + (share * dip[j + 1]!) / 2;
      const deep = (share * (dip[j]! + dip[j + 1]!)) / 2;
      // In front the two rests are of one height; behind, the thread climbs from the one to the other.
      y = a + ((b - a) * (1 - exact.cos(Math.PI * t))) / 2 - deep * square(exact.sin(Math.PI * t));
    }
    return Math.max(y, crown.floor);
  };
  // The thread, cut finely, and its length.
  const spans = rests + 1;
  const cuts = spans * D.cuts;
  const line = new Float64Array((cuts + 1) * 3);
  const sums = new Float64Array(cuts + 1);
  const G = D.boughs;
  const face = G.on && twigs ? yield* boughFace(twigs) : null;
  if (face) yield;
  const sines = new Float64Array(face ? cuts + 1 : 0);
  const cosines = new Float64Array(face ? cuts + 1 : 0);
  const lie = new Float64Array(face ? cuts + 1 : 0);
  const fair = new Float64Array(face ? cuts + 1 : 0);
  const taut = new Float64Array(face ? cuts + 1 : 0);
  // For every cut the most (or the least) of `src` over the thread within `half` of it either way, into `dst`;
  // a place not known is left out, and where none is known the cut is not known either.
  const slide = (src: Float64Array, dst: Float64Array, half: number, most: boolean): void => {
    let first = 0;
    let last = 0;
    for (let q = 0; q <= cuts; q += 1) {
      while (last < cuts && sums[last + 1]! - sums[q]! <= half) last += 1;
      while (sums[q]! - sums[first]! > half) first += 1;
      let v = NaN;
      for (let i = first; i <= last; i += 1) {
        const at = src[i]!;
        if (at === at && (v !== v || (most ? at > v : at < v))) v = at;
      }
      dst[q] = v;
    }
  };
  const measure = function* (share: number): Generator<undefined, number, undefined> {
    for (let q = 0; q <= cuts; q += 1) {
      // A stop every so many cuts read off the shoots, and one before the thread is laid on them (the steps of
      // dipLineSteps): they change no place.
      if (face && q > 0 && (q & 255) === 0) yield;
      const s = Math.min(spans - 1, Math.floor(q / D.cuts));
      const a = s === 0 ? f0 : at[s - 1]!;
      const b = s === spans - 1 ? f1 : at[s]!;
      const f = a + ((b - a) * (q - s * D.cuts)) / D.cuts;
      const y = heightOn(f, share);
      const r = crown.reach(y) + off;
      const sine = exact.sin(way * f);
      const cosine = exact.cos(way * f);
      line[q * 3] = sine * r;
      line[q * 3 + 1] = y;
      line[q * 3 + 2] = cosine * r;
      if (q > 0) sums[q] = sums[q - 1]! + exact.hypot(line[q * 3]! - line[q * 3 - 3]!, line[q * 3 + 1]! - line[q * 3 - 2]!, line[q * 3 + 2]! - line[q * 3 - 1]!);
      if (face) {
        sines[q] = sine;
        cosines[q] = cosine;
        // On the outermost shoot under this place, where one is; not known where none is, as deep as was looked.
        const found = face(way * f, y, r + G.stand);
        lie[q] = found < 0 ? NaN : Math.min(r, found + G.stand);
      }
    }
    if (!face) return sums[cuts]!;
    yield;
    // A shoot carries the thread only where the thread lies on shoots for `hold` of its way (the least over that
    // much, then the most over it again: one shoot's tip that points out alone is passed by); a gap between two
    // boughs narrower than `span` the thread spans (the most over that much, then the least); a wider hollow it
    // goes into. `sums` is still the way along the outline's thread here.
    slide(lie, taut, G.hold / 2, false);
    slide(taut, lie, G.hold / 2, true);
    slide(lie, taut, G.span / 2, true);
    slide(taut, lie, G.span / 2, false);
    // Where no shoot was found for longer than that, the thread runs straight from the last place known to the
    // next; before the first and after the last it keeps their way in from the outline. With none known at all it
    // lies on the outline.
    let before = -1;
    for (let q = 0; q <= cuts; q += 1) {
      if (lie[q]! !== lie[q]!) continue;
      if (before < 0) for (let i = 0; i < q; i += 1) lie[i] = lie[q]! - exact.hypot(line[q * 3]!, line[q * 3 + 2]!) + exact.hypot(line[i * 3]!, line[i * 3 + 2]!);
      else for (let i = before + 1; i < q; i += 1) lie[i] = lie[before]! + ((lie[q]! - lie[before]!) * (sums[i]! - sums[before]!)) / (sums[q]! - sums[before]!);
      before = q;
    }
    if (before < 0) return sums[cuts]!;
    for (let i = before + 1; i <= cuts; i += 1) lie[i] = lie[before]! - exact.hypot(line[before * 3]!, line[before * 3 + 2]!) + exact.hypot(line[i * 3]!, line[i * 3 + 2]!);
    // Into a wider hollow it goes no faster than `slope` of the way along it, read both ways.
    for (let q = 1; q <= cuts; q += 1) lie[q] = Math.max(lie[q]!, lie[q - 1]! - G.slope * (sums[q]! - sums[q - 1]!));
    for (let q = cuts - 1; q >= 0; q -= 1) lie[q] = Math.max(lie[q]!, lie[q + 1]! - G.slope * (sums[q + 1]! - sums[q]!));
    // Evened over `fair` of the thread, and nowhere farther out than the outline's thread.
    let first = 0;
    let last = 0;
    let sum = lie[0]!;
    for (let q = 0; q <= cuts; q += 1) {
      while (last < cuts && sums[last + 1]! - sums[q]! <= G.fair / 2) {
        last += 1;
        sum += lie[last]!;
      }
      while (sums[q]! - sums[first]! > G.fair / 2) {
        sum -= lie[first]!;
        first += 1;
      }
      fair[q] = sum / (last - first + 1);
    }
    for (let q = 0; q <= cuts; q += 1) {
      const r = Math.min(exact.hypot(line[q * 3]!, line[q * 3 + 2]!), fair[q]!);
      line[q * 3] = sines[q]! * r;
      line[q * 3 + 2] = cosines[q]! * r;
    }
    for (let q = 1; q <= cuts; q += 1) sums[q] = sums[q - 1]! + exact.hypot(line[q * 3]! - line[q * 3 - 3]!, line[q * 3 + 1]! - line[q * 3 - 2]!, line[q * 3 + 2]! - line[q * 3 - 1]!);
    return sums[cuts]!;
  };
  // No more bare thread between two beads than a small bead is wide.
  const widest = (B.big + B.small) / 2 + B.small;
  let share = 1;
  const full = yield* measure(1);
  yield;
  if (full > widest * (count - 1)) {
    let low = 0;
    let high2 = 1;
    for (let pass = 0; pass < 20; pass += 1) {
      const mid = (low + high2) / 2;
      if ((yield* measure(mid)) > widest * (count - 1)) high2 = mid;
      else low = mid;
      yield;
    }
    share = low;
  }
  const total = yield* measure(share);
  yield;
  const places = new Float64Array(count * 3);
  let q = 0;
  for (let k = 0; k < count; k += 1) {
    const want = (total * k) / (count - 1);
    while (q < cuts - 1 && sums[q + 1]! < want) q += 1;
    const part = sums[q + 1]! > sums[q]! ? Math.min(1, (want - sums[q]!) / (sums[q + 1]! - sums[q]!)) : 0;
    for (let x = 0; x < 3; x += 1) places[k * 3 + x] = line[q * 3 + x]! + (line[q * 3 + 3 + x]! - line[q * 3 + x]!) * part;
  }
  let sag = 0;
  for (let j = 0; j < rests; j += 1) sag = Math.max(sag, share * dip[j]!);
  return { places, rests: rests + 2, sag, share };
}
