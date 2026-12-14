// The trial laying of the crystal beads, behind the word dip (./trimSettings.ts, beads.rest.dip). Off, nothing
// here is read and no place moves.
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
import * as exact from '../../core/exact';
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
 * The hung thread of one length of a laid garland: `laid` three numbers a piece, the length's `count` pieces from
 * piece `from`. Null where the length is not wound once round the trunk or has no rest between its ends: such a
 * length hangs the way it did.
 */
export function dipLine(laid: Float32Array, from: number, count: number, crown: { reach(y: number): number; floor: number }): DipLine | null {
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
  // The rests: where the string passes an edge, none within `end` of a pass of an end of the string.
  const edge = way * D.first;
  const firstRest = Math.ceil((f0 + D.end * Math.PI - edge) / Math.PI);
  const lastRest = Math.floor((f1 - D.end * Math.PI - edge) / Math.PI);
  if (lastRest < firstRest) return null;
  const rests = lastRest - firstRest + 1;
  const inFront = (f: number): boolean => exact.cos(way * f - (D.first - Math.PI / 2)) > 0;
  // A rest stands half its dip over the laid line at the middle of the pass in front that hangs from it, so the
  // dip hangs about the laid line: as far under it in the middle as over it at the rests.
  const at = new Float64Array(rests);
  const middle = new Float64Array(rests);
  const dip = new Float64Array(rests);
  for (let j = 0; j < rests; j += 1) {
    at[j] = edge + (firstRest + j) * Math.PI;
    middle[j] = heightAt(inFront(at[j]! + Math.PI / 2) ? at[j]! + Math.PI / 2 : at[j]! - Math.PI / 2);
    dip[j] = Math.max(0, Math.min(D.deep * up, D.most * 2 * (crown.reach(middle[j]!) + off)));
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
      const j = Math.min(rests - 2, Math.floor((f - at[0]!) / Math.PI));
      const t = (f - at[j]!) / Math.PI;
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
  const measure = (share: number): number => {
    for (let q = 0; q <= cuts; q += 1) {
      const s = Math.min(spans - 1, Math.floor(q / D.cuts));
      const a = s === 0 ? f0 : at[s - 1]!;
      const b = s === spans - 1 ? f1 : at[s]!;
      const f = a + ((b - a) * (q - s * D.cuts)) / D.cuts;
      const y = heightOn(f, share);
      const r = crown.reach(y) + off;
      line[q * 3] = exact.sin(way * f) * r;
      line[q * 3 + 1] = y;
      line[q * 3 + 2] = exact.cos(way * f) * r;
      if (q > 0) sums[q] = sums[q - 1]! + exact.hypot(line[q * 3]! - line[q * 3 - 3]!, line[q * 3 + 1]! - line[q * 3 - 2]!, line[q * 3 + 2]! - line[q * 3 - 1]!);
    }
    return sums[cuts]!;
  };
  // No more bare thread between two beads than a small bead is wide.
  const widest = (B.big + B.small) / 2 + B.small;
  let share = 1;
  if (measure(1) > widest * (count - 1)) {
    let low = 0;
    let high2 = 1;
    for (let pass = 0; pass < 20; pass += 1) {
      const mid = (low + high2) / 2;
      if (measure(mid) > widest * (count - 1)) high2 = mid;
      else low = mid;
    }
    share = low;
  }
  const total = measure(share);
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
