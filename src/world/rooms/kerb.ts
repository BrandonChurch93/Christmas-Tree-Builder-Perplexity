// The stones in the hearth stone's front and its two ends: one course of lumps in mortar. Each stone has its own
// length and height, uneven feet and an uneven top, corners worn round each by its own measure, and the joints
// between them are of many widths and do not all stand upright. Here and there a small stone lies between two
// large ones, so the course is not a row at one spacing. Laid by number alone, the same every time.
import { hash01 } from '../../core/random';

export interface KerbRule {
  /** A large stone's length along the face, least and most, before the course is fitted to the face's length. */
  long: [number, number];
  /** A small stone's length, least and most, kept as drawn, and the share of the stones that are small. A small
   * one lies only between two large ones: never at an end of the face and never beside another small one. */
  small: [number, number];
  smallShare: number;
  /** A stone's height, least and most, and the widest the mortar may be between a stone and the lowest thing over
   * it: a stone under a thin edge is drawn up until no more than this lies between. */
  high: [number, number];
  over: number;
  /** One stone of a long face fills the course up to the edge over it; no stone stands higher than this. */
  fills: number;
  /** A face shorter than this has no stone that fills the course. */
  fillsFrom: number;
  /** The joint between two stones, least and most. */
  joint: [number, number];
  /** How far a joint's head stands aside of its foot at the most, and the share of the joints that stand upright. */
  slant: number;
  upright: number;
  /** How far a corner is worn round, least and most. */
  corner: [number, number];
  /** How far a foot or a top leaves its line. */
  uneven: number;
  /** How far a top falls toward its two ends at the most. */
  hump: number;
  /** How far any point of the outline leaves its place, each way. */
  rough: number;
}

export interface KerbStone {
  id: number;
  /** Its outline, counter-clockwise: metres along the face and up from the face's foot. */
  outline: [number, number][];
  /** Its length and its height as laid, whether it is the one that fills the course, and whether it is a small
   * one between two large ones. */
  long: number;
  high: number;
  fills: boolean;
  small: boolean;
  /** The joint on its far side: how wide, and how far its head stands aside of its foot. */
  joint: number;
  lean: number;
}

/** How many steps a worn corner's round is drawn in. */
const ARC = 3;

/**
 * One course along a face w long. bed: the mortar under the stones and, at the least, over them. under(from, to):
 * how high over the face's foot the lowest thing over the course hangs between two places along it.
 */
export function layKerbStones(w: number, bed: readonly [number, number], under: (from: number, to: number) => number, seed: number, rule: KerbRule): KerbStone[] {
  const mean = (p: readonly [number, number]): number => (p[0] + p[1]) / 2;
  const count = Math.max(1, Math.round(w / ((1 - rule.smallShare) * mean(rule.long) + rule.smallShare * mean(rule.small) + mean(rule.joint))));
  const r = (stone: number, i: number): number => hash01(seed * 1291 + stone, i, 13);
  // The small ones: so many as the share says and the face has room for between large ones, each at a place of its
  // own inside the course, taken in the order of their draws.
  const smalls = Math.min(Math.round(count * rule.smallShare), Math.floor((count - 1) / 2));
  const small: boolean[] = Array.from({ length: count }, () => false);
  const order = Array.from({ length: Math.max(0, count - 2) }, (_, i) => i + 1).sort((a, b) => r(a, 60) - r(b, 60) || a - b);
  for (const i of order) {
    if (small.filter(Boolean).length < smalls && !small[i - 1] && !small[i + 1]) small[i] = true;
  }
  /** n numbers from 0 to 1 that cover the whole of it: one in each nth part, in an order of their own. */
  const spread = (n: number, salt: number): number[] => {
    const draw = Array.from({ length: n }, (_, i) => r(i, salt));
    return draw.map((d, i) => (draw.filter((o, j) => o < d || (o === d && j < i)).length + r(i, salt + 1)) / n);
  };
  // The joints: one at each end of the face, half a mean one, and one between each two stones. Their widths cover
  // the whole of the rule, and so do their leans; the rule's share of them stands upright.
  const between = Math.max(0, count - 1);
  const [wide, tilted, which] = [spread(between, 50), spread(between, 52), spread(between, 54)];
  const joints: number[] = [];
  const leans: number[] = [];
  for (let i = 0; i <= count; i++) {
    const end = i === 0 || i === count;
    joints.push(end ? mean(rule.joint) / 2 : rule.joint[0] + (rule.joint[1] - rule.joint[0]) * wide[i - 1]!);
    leans.push(end || which[i - 1]! < rule.upright ? 0 : rule.slant * (2 * tilted[i - 1]! - 1));
  }
  // The lengths: the large ones cover the whole of their rule among themselves and so do the small ones; the large
  // ones alone are fitted to the face's length.
  const large = count - small.filter(Boolean).length;
  const [longs, shorts, highs] = [spread(large, 56), spread(count - large, 62), spread(count, 58)];
  const raw: number[] = [];
  for (let i = 0, l = 0, m = 0; i < count; i++) {
    raw.push(small[i] ? rule.small[0] + (rule.small[1] - rule.small[0]) * shorts[m++]! : rule.long[0] + (rule.long[1] - rule.long[0]) * longs[l++]!);
  }
  const kept = raw.reduce((sum, v, i) => sum + (small[i] ? v : 0), 0);
  const fit = (w - joints.reduce((a, b) => a + b, 0) - kept) / (raw.reduce((a, b) => a + b, 0) - kept);
  // Where each stone lies, and the room over it. The one that fills the course is the large one with the most room.
  const spans: [number, number, number][] = [];
  for (let i = 0, x = 0; i < count; i++) {
    const from = x + joints[i]! * (i === 0 ? 1 : 0.5);
    const to = from + raw[i]! * (small[i] ? 1 : fit);
    x = to + joints[i + 1]! * (i + 1 === count ? 1 : 0.5);
    spans.push([from, to, under(from - rule.slant, to + rule.slant)]);
  }
  const filler = w >= rule.fillsFrom ? spans.reduce((best, sp, i) => (!small[i] && (best < 0 || sp[2] > spans[best]![2]) ? i : best), -1) : -1;
  const list: KerbStone[] = [];
  const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
  for (let i = 0; i < count; i++) {
    const [from, to, room] = spans[i]!;
    const fills = i === filler;
    const high = fills ? Math.min(rule.fills, room - bed[0]) : Math.min(Math.max(rule.high[0] + (rule.high[1] - rule.high[0]) * highs[i]!, room - bed[0] - rule.over), rule.high[1], room - bed[0] - bed[1]);
    const top = bed[0] + high;
    // A joint leans about its middle height; the stone's two sides follow the joints beside it.
    const side = (at: number, lean: number, y: number): number => at + lean * (y / (bed[0] + mean(rule.high)) - 0.5);
    const feet = [bed[0] + rule.uneven * r(i, 7), bed[0] + rule.uneven * r(i, 8)];
    const heads = [top - rule.uneven * r(i, 9), top - rule.uneven * r(i, 10)];
    heads[r(i, 11) < 0.5 ? 0 : 1] = top;
    const corners: [number, number][] = [
      [side(from, leans[i]!, feet[0]!), feet[0]!],
      [side(to, leans[i + 1]!, feet[1]!), feet[1]!],
      [side(to, leans[i + 1]!, heads[1]!), heads[1]!],
      [side(from, leans[i]!, heads[0]!), heads[0]!],
    ];
    const hump = rule.hump * r(i, 12);
    // The four sides between the corners: the foot and the top each with points of their own, the two ends straight.
    const sides: [number, number][][] = [[], [], [], []];
    for (let j = 1; j <= 3; j++) {
      const t = j / 4;
      sides[0]!.push([lerp(corners[0]![0], corners[1]![0], t), Math.max(bed[0], lerp(feet[0]!, feet[1]!, t) + rule.uneven * (r(i, 20 + j) - 0.5))]);
    }
    for (let j = 1; j <= 4; j++) {
      const t = j / 5;
      const fall = hump * (2 * t - 1) * (2 * t - 1) + rule.uneven * r(i, 30 + j);
      sides[2]!.push([lerp(corners[2]![0], corners[3]![0], t), Math.min(top, lerp(heads[1]!, heads[0]!, t) + hump * 0.5 - fall)]);
    }
    const outline: [number, number][] = [];
    for (let cnr = 0; cnr < 4; cnr++) {
      const here = corners[cnr]!;
      const last = sides[(cnr + 3) % 4]!;
      const before = last.length ? last[last.length - 1]! : corners[(cnr + 3) % 4]!;
      const after = sides[cnr]!.length ? sides[cnr]![0]! : corners[(cnr + 1) % 4]!;
      const reach = (p: readonly [number, number]): number => Math.sqrt((p[0] - here[0]) * (p[0] - here[0]) + (p[1] - here[1]) * (p[1] - here[1])) || 1;
      const worn = rule.corner[0] + (rule.corner[1] - rule.corner[0]) * r(i, 40 + cnr);
      const [back, on] = [Math.min(worn, 0.45 * reach(before)) / reach(before), Math.min(worn, 0.45 * reach(after)) / reach(after)];
      const a: [number, number] = [lerp(here[0], before[0], back), lerp(here[1], before[1], back)];
      const b: [number, number] = [lerp(here[0], after[0], on), lerp(here[1], after[1], on)];
      for (let j = 0; j <= ARC; j++) {
        const t = j / ARC;
        outline.push([(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * here[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * here[1] + t * t * b[1]]);
      }
      outline.push(...sides[cnr]!);
    }
    // Worn corners and uneven lines take from a stone's height: it is drawn out again to the height it was given,
    // from its lowest point up, and no point passes the room over it.
    const ceiling = fills ? room : room - bed[1];
    const rough = outline.map((p, j): [number, number] => [p[0] + rule.rough * (2 * r(i, 100 + j) - 1), p[1] + rule.rough * (2 * r(i, 200 + j) - 1)]);
    const low = Math.min(...rough.map((p) => p[1]));
    const drawn = high / (Math.max(...rough.map((p) => p[1])) - low);
    const lift = Math.max(0, bed[0] - low);
    const points = rough.map((p): [number, number] => [p[0], Math.min(ceiling, low + lift + (p[1] - low) * drawn)]);
    const ys = points.map((p) => p[1]);
    const xs = points.map((p) => p[0]);
    list.push({ id: i, outline: points, long: Math.max(...xs) - Math.min(...xs), high: Math.max(...ys) - Math.min(...ys), fills, small: small[i]!, joint: joints[i + 1]!, lean: leans[i + 1]! });
  }
  return list;
}
