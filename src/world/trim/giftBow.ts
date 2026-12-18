// The bow of a gift (B1, S1e): where the two bands of the ribbon cross on the box's top, two long loops of the
// same ribbon standing out and up, two shorter ones heaped over them, a knot over their roots and two tails lying
// on the paper. Everything of it comes
// from the gifts' seed and the gift's number, so no two bows are alike and adding a gift never changes the ones
// already there. It is drawn as the ribbon is (./giftRibbon.ts): the same numbers a corner, the same material.
// In plan it stays over the box's top. It stands over the gift's declared height by no more than BOW_RISE.
//
// THE BROAD BOW (decisions (733), point 4 (a), and (751), point 3) is the bow of every page (bowsBroad in
// ./trimSettings.ts; a hand alone shows the bow as it was): S1e's bows are two broad, full loops, not four narrow
// bands. The two long loops alone are drawn, shorter, as
// broad as the flat of the box's top leaves them, taller, and cupped: a loop's face is drawn with several corners
// across and its two edges are tucked in toward the loop's inside. Its lower run lies on the paper. The same rule
// (bowOf) gives it, so a gift keeps its bow; it stands inside the same measures (the box's top, BOW_RISE).
import * as exact from '../../core/exact';
import { hash01 } from '../../core/random';
import { BOW_MARK, ribbonWidth, type RibbonShape } from './giftRibbon';
import type { Gift } from './standin';
import { bowsBroad, loopRound, trimSettings } from './trimSettings';

const G = trimSettings.gifts;

/** The most a bow stands over the top of its gift's declared box: one number, for the measures that hold a gift clear. */
export const BOW_RISE =
  2 * G.ribbon.proud +
  G.bow.knot.lift * G.ribbon.most +
  Math.max(
    G.bow.span[1] * (G.bow.rise[1] + G.bow.tall / 2),
    G.bow.upper.lift * G.ribbon.most + G.bow.span[1] * G.bow.upper.size[1] * (G.bow.upper.rise[1] + G.bow.tall / 2),
  ) +
  G.bow.full * G.ribbon.most * exact.sin(G.bow.roll[1]);

/** What the rule gives one gift's bow. Lengths in metres, angles in radians, in the box's own frame. */
export interface BowOf {
  /** The length of the longer loop, and the way the first loop points (0 along the box's width). */
  loop: number;
  turn: number;
  /** For each loop: its own length as a share of `loop`, so the two are unlike. */
  size: readonly [number, number];
  /** For each loop: how far its far end stands up, and how far it leans aside, as shares of its length. */
  rise: readonly [number, number];
  lean: readonly [number, number];
  /** For each loop: how far its band is rolled about its own line at its far end, so its face shows from the side. */
  roll: readonly [number, number];
  /** For each tail: its length, and the way it points. */
  tails: readonly [number, number];
  tailTurn: readonly [number, number];
  /** The two shorter loops heaped over the long ones: each one's length, way, rise, lean and roll, as above. */
  upper: readonly [UpperLoop, UpperLoop];
}

/** One of the shorter loops of a bow: its length in metres, the way it points, and its rise, lean and roll. */
export interface UpperLoop {
  length: number;
  turn: number;
  rise: number;
  lean: number;
  roll: number;
}

/** The bow of the gift with this number (0 the first packed). */
export function bowOf(gift: Gift, index: number): BowOf {
  const B = G.bow;
  const h = (n: number): number => hash01(G.seed, index, n);
  const between = (r: readonly [number, number], n: number): number => r[0] + (r[1] - r[0]) * h(n);
  const longer = Math.max(gift.width, gift.depth);
  const shorter = Math.min(gift.width, gift.depth);
  const off = B.turn * (2 * h(5) - 1);
  const turn = (gift.width >= gift.depth ? 0 : Math.PI / 2) + off;
  // Never longer than leaves the loop, turned, leaning and as wide as the ribbon, over the flat of the box's top.
  const halfWide = (B.full * ribbonWidth(gift, index)) / 2;
  const fits = (from: number): number => {
    const co = Math.abs(exact.cos(from));
    const si = Math.abs(exact.sin(from));
    return Math.min((longer / 2 - G.edge - halfWide * si) / (co + B.lean * si), (shorter / 2 - G.edge - halfWide * co) / (si + B.lean * co));
  };
  const loop = Math.max(0, Math.min(B.span[1], Math.max(B.span[0], between(B.loop, 4) * longer), fits(off)));
  const side = h(14) < 0.5 ? -1 : 1;
  // The shorter loops are turned the same way off the long ones, so the four stand as a cross that is not square.
  const way = h(21) < 0.5 ? -1 : 1;
  const upper = (k: 0 | 1): UpperLoop => {
    const from = off + way * between(B.upper.off, 22 + k);
    return {
      length: Math.max(0, Math.min(between(B.upper.size, 24 + k) * loop, fits(from))),
      turn: (gift.width >= gift.depth ? 0 : Math.PI / 2) + from + k * Math.PI,
      rise: between(B.upper.rise, 26 + k),
      lean: B.lean * (2 * h(28 + k) - 1),
      roll: (h(30 + k) < 0.5 ? -1 : 1) * between(B.roll, 32 + k),
    };
  };
  return {
    loop,
    turn,
    // One loop keeps the whole length, the other is shorter: which one comes from the gift's number too.
    size: h(16) < 0.5 ? [1, between(B.uneven, 15)] : [between(B.uneven, 15), 1],
    rise: [between(B.rise, 6), between(B.rise, 7)],
    lean: [B.lean * (2 * h(8) - 1), B.lean * (2 * h(9) - 1)],
    roll: [(h(17) < 0.5 ? -1 : 1) * between(B.roll, 18), (h(19) < 0.5 ? -1 : 1) * between(B.roll, 20)],
    tails: [between(B.tails, 10) * loop, between(B.tails, 11) * loop],
    tailTurn: [turn + side * between(B.tailsOff, 12), turn + Math.PI - side * between(B.tailsOff, 13)],
    upper: [upper(0), upper(1)],
  };
}

type P3 = [number, number, number];

/** One band laid along a line: `at` gives the middle of the band and half its width at a share of its length. */
interface Run {
  steps: number;
  /**
   * `roll` is how far the band is rolled about its own line there (radians); none when left out. `cup` is how far
   * its two edges are tucked toward the side it faces away from (metres; the other way when under 0); none when left out.
   */
  at(t: number): { p: P3; half: number; roll?: number; cup?: number };
  /** How many corners the band has across its width; 2 (its two edges) when left out. */
  across?: number;
  /** The way the band is wide, level with the floor. */
  wide: P3;
  /** How far the band's two edges are cut apart along it at its end (a slanted end); which edge by its sign. */
  cut: number;
  /** How far the band's face rounds across its width: its two edges face this far aside. */
  bulge: number;
}

/**
 * Where the corners of a line of `steps` steps stand so that each step takes an even share of the line's turning:
 * steps + 1 shares of its length as `point` counts it, the first 0 and the last 1, each over the one before. A
 * share `even` of the steps stays evenly set, so a straight run is not left bare; the line is read in `fine`
 * parts a step. The turning between two parts is the square root of twice (1 less the cosine between them), which
 * is the angle itself while it is small, by a root and plain sums alone: the same on every machine. A line that
 * turns nowhere keeps its steps even.
 */
export function evenTurns(point: (u: number) => P3, steps: number, even: number, fine: number): number[] {
  const n = steps * fine;
  const P: P3[] = [];
  for (let j = 0; j <= n; j += 1) P.push(point(j / n));
  // The turning at each inner place: the length of the step between the two unit ways, in and out. An end takes
  // its neighbour's, so that a ring stays evenly set.
  const turn: number[] = new Array<number>(n + 1).fill(0);
  for (let j = 1; j < n; j += 1) {
    const a: P3 = [P[j]![0] - P[j - 1]![0], P[j]![1] - P[j - 1]![1], P[j]![2] - P[j - 1]![2]];
    const b: P3 = [P[j + 1]![0] - P[j]![0], P[j + 1]![1] - P[j]![1], P[j + 1]![2] - P[j]![2]];
    const la = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
    const lb = Math.sqrt(b[0] * b[0] + b[1] * b[1] + b[2] * b[2]);
    if (la > 0 && lb > 0) {
      const d: P3 = [b[0] / lb - a[0] / la, b[1] / lb - a[1] / la, b[2] / lb - a[2] / la];
      turn[j] = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
    }
  }
  turn[0] = turn[1]!;
  turn[n] = turn[n - 1]!;
  // A part's turning is the mean of its two ends'. A whole too small to be a turning is the dust of the sums.
  const part: number[] = [0];
  let whole = 0;
  for (let j = 1; j <= n; j += 1) {
    part.push((turn[j - 1]! + turn[j]!) / 2);
    whole += part[j]!;
  }
  const places: number[] = [0];
  if (whole > 1e-9) {
    // How much of the measure lies before the end of part j: its share of the turning and of the even length.
    const measure: number[] = [0];
    let sum = 0;
    for (let j = 1; j <= n; j += 1) {
      sum += part[j]!;
      measure.push(j === n ? 1 : (1 - even) * (sum / whole) + even * (j / n));
    }
    let j = 0;
    for (let i = 1; i < steps; i += 1) {
      const want = i / steps;
      while (j < n - 1 && measure[j + 1]! < want) j += 1;
      const span = measure[j + 1]! - measure[j]!;
      places.push((j + (span > 0 ? (want - measure[j]!) / span : 0)) / n);
    }
  } else {
    for (let i = 1; i < steps; i += 1) places.push(i / steps);
  }
  places.push(1);
  return places;
}

/** The place on a line at a share `t` of its steps, where the corners stand at `places` (evenTurns): straight between two of them. */
export function placeAt(places: readonly number[], t: number): number {
  const steps = places.length - 1;
  const x = Math.min(Math.max(t, 0), 1) * steps;
  const i = Math.min(steps - 1, Math.floor(x));
  return places[i]! + (places[i + 1]! - places[i]!) * (x - i);
}

/**
 * The bow of a gift at one of the three shapes (0 the nearest), in the numbers the ribbon is drawn with. `foot` is
 * how high the box's foot stands over the floor.
 */
export function bowShape(gift: Gift, index: number, level: 0 | 1 | 2, foot = 0): RibbonShape {
  const B = G.bow;
  const S = G.shapes[level];
  const bow = bowOf(gift, index);
  const wide = ribbonWidth(gift, index);
  // In the bow the ribbon lies open, wider than where it is drawn tight round the box.
  const half = (B.full * wide) / 2;
  const hx = gift.width / 2;
  const hz = gift.depth / 2;
  const soft = Math.min(G.edge, hx / 3, (gift.height - foot) / 6, hz / 3);
  const top = gift.height + 2 * G.ribbon.proud;
  const root = top + B.knot.lift * wide;
  const runs: Run[] = [];
  // The broad bow's numbers while its word is on, and how many corners its loops, tails and knot have across.
  const broad = bowsBroad() ? B.broad : null;
  const across = broad ? broad.across[level] : null;

  // The four loops, the two long ones first: each leaves the knot, stands out and up, turns and comes back under
  // itself. The shorter two leave it a little higher and stand up more, so they lie heaped over the long ones.
  // The broad bow has the two long ones alone.
  const loops = [
    { angle: bow.turn, L: bow.loop * bow.size[0], rise: bow.rise[0], lean: bow.lean[0], roll: bow.roll[0], from: root },
    { angle: bow.turn + Math.PI, L: bow.loop * bow.size[1], rise: bow.rise[1], lean: bow.lean[1], roll: bow.roll[1], from: root },
    ...(broad ? [] : bow.upper.map((u) => ({ angle: u.turn, L: u.length, rise: u.rise, lean: u.lean, roll: u.roll, from: root + B.upper.lift * wide }))),
  ];
  for (const { angle, L: asked, rise, lean, roll: rolledAsked, from } of loops) {
    const dx = exact.cos(angle);
    const dz = exact.sin(angle);
    // A broad loop is no longer than so many widths of the ribbon, and as broad as leaves it, turned and leaning,
    // over the flat of the box's top: never narrower than the loop of today.
    const L = broad ? Math.min(asked, broad.long * wide) : asked;
    const room = broad
      ? Math.min(
          (hx - G.edge - (Math.abs(dx) + Math.abs(dz) * Math.abs(lean)) * L) / Math.max(Math.abs(dz), 1e-6),
          (hz - G.edge - (Math.abs(dz) + Math.abs(dx) * Math.abs(lean)) * L) / Math.max(Math.abs(dx), 1e-6),
        )
      : 0;
    const full = broad ? Math.max(half, Math.min((broad.full * wide) / 2, room)) : half;
    // Gathered at the knot to the same width as today's.
    const pinch = broad ? (B.pinch * half) / full : B.pinch;
    const tall = broad ? broad.tall : B.tall;
    const rolled = broad ? rolledAsked * broad.roll : rolledAsked;
    // The middle line of the band at one place of the loop: how far out, how high, how wide and how far rolled.
    const line = (f: number): { out: number; y: number; wideHere: number; roll: number } => {
      const out = (L * (1 - exact.cos(f))) / 2;
      const open = exact.sin(f / 2);
      // The upper run stands a share of the loop's length over its middle line, the lower run hangs less.
      const up = ((tall * L) / 2) * exact.sin(f) * open * ((1 + B.under) / 2 + ((1 - B.under) / 2) * exact.cos(f / 2));
      const wideHere = full * (pinch + (1 - pinch) * Math.min(1, 2.2 * open));
      // The band is flat at the knot and rolls on its way out; it is lifted by what its lower edge would drop.
      const roll = rolled * open;
      const y = from + (rise + (broad ? broad.rise : 0)) * out + up + wideHere * Math.abs(exact.sin(roll));
      // A broad loop's lower run lies on the paper, not in it.
      return { out, y: broad ? Math.max(y, top) : y, wideHere, roll };
    };
    // THE ROUNDER LOOP (decision (1014), point 5, way A; ON by decision (1034), point 4): the same steps, set so
    // that each takes an even share of the middle line's turning. Where loop=even is said the steps stand evenly,
    // as before; so do the loops of the bow that is not broad, which a hand alone makes.
    const places = loopRound() && broad
      ? evenTurns(
          (u) => {
            const here = line(u * 2 * Math.PI);
            const aside = L > 0 ? lean * L * (here.out / L) * (here.out / L) : 0;
            return [dx * here.out - dz * aside, here.y, dz * here.out + dx * aside];
          },
          S.loop,
          G.loopRound.even,
          G.loopRound.fine,
        )
      : null;
    runs.push({
      steps: S.loop,
      wide: [-dz, 0, dx],
      cut: 0,
      bulge: B.bulge,
      ...(across ? { across: across[0] } : {}),
      at(t) {
        const f = (places ? placeAt(places, t) : t) * 2 * Math.PI;
        const here = line(f);
        const aside = L > 0 ? lean * L * (here.out / L) * (here.out / L) : 0;
        const p: P3 = [dx * here.out - dz * aside, here.y, dz * here.out + dx * aside];
        if (!broad) return { p, half: here.wideHere, roll: here.roll };
        // Cupped: the edges are tucked in by a share of the band's width, and by no more than a share of the room
        // between the loop's upper and lower run there, so the two never meet.
        const gap = Math.abs(here.y - line(2 * Math.PI - f).y);
        return { p, half: here.wideHere, roll: here.roll, cup: Math.min(broad.cup * here.wideHere, broad.gap * gap) };
      },
    });
  }

  // The two tails: each leaves the knot and comes down to lie on the paper, its end cut on the slant.
  for (let k = 0; k < 2; k += 1) {
    const dx = exact.cos(bow.tailTurn[k]!);
    const dz = exact.sin(bow.tailTurn[k]!);
    // A tail lies less open than a loop.
    const flat = (wide / 2) * (broad ? broad.tailFull : B.tailFull);
    // No further than the flat of the box's top.
    const room = Math.min((hx - soft - flat) / Math.max(Math.abs(dx), 1e-6), (hz - soft - flat) / Math.max(Math.abs(dz), 1e-6));
    const length = Math.max(0, Math.min(bow.tails[k]!, room));
    // The second tail lies over the first where they cross.
    const lie = top + G.ribbon.proud * (1 + k / 2);
    runs.push({
      steps: S.tail,
      wide: [-dz, 0, dx],
      cut: Math.min(flat, length / 3) * (k === 0 ? 1 : -1),
      // A broad bow's tail lies as a shallow trough, its edges a little up: its face rounds the other way.
      bulge: broad ? -2 * broad.tailCup : B.bulge / 4,
      ...(across ? { across: across[1] } : {}),
      at(t) {
        const out = length * t;
        const down = (1 - t) * (1 - t);
        const here = flat * (B.pinch + (1 - B.pinch) * Math.min(1, 4 * t));
        const p: P3 = [dx * out, lie + (root - lie) * down, dz * out];
        return broad ? { p, half: here, cup: -broad.tailCup * here * Math.min(1, 4 * t) } : { p, half: here };
      },
    });
  }

  // The knot: one short band over the roots of the loops, from one side of them to the other.
  {
    const dx = exact.cos(bow.turn);
    const dz = exact.sin(bow.turn);
    const reach = B.knot.across * half;
    const tall = B.knot.tall * wide;
    runs.push({
      steps: S.knot,
      wide: [-dx, 0, -dz],
      cut: 0,
      bulge: B.bulge,
      ...(across ? { across: across[2] } : {}),
      at(t) {
        const a = t * Math.PI;
        const p: P3 = [dz * reach * exact.cos(a), top + tall * exact.sin(a), -dx * reach * exact.cos(a)];
        // A broad bow's knot is a rounded nub: its edges tucked in where it stands over the loops' roots.
        return broad ? { p, half: (B.knot.wide * wide) / 2, cup: broad.knotCup * ((B.knot.wide * wide) / 2) * exact.sin(a) } : { p, half: (B.knot.wide * wide) / 2 };
      },
    });
  }

  const corners = runs.reduce((sum, r) => sum + (r.steps + 1) * (r.across ?? 2), 0);
  const positions = new Float32Array(corners * 3);
  const normals = new Float32Array(corners * 3);
  const threads = new Float32Array(corners * 3);
  const band = new Float32Array(corners * 4);
  const index_ = new Uint32Array(runs.reduce((sum, r) => sum + r.steps * ((r.across ?? 2) - 1) * 6, 0));
  const cos = exact.cos(gift.turn);
  const sin = exact.sin(gift.turn);
  const small = 1e-3;
  let c = 0;
  let k = 0;
  for (const run of runs) {
    const first = c;
    const n = run.across ?? 2;
    let along = 0;
    let last: P3 | null = null;
    for (let i = 0; i <= run.steps; i += 1) {
      const t = i / run.steps;
      const here = run.at(t);
      // The way the band runs: read a little before and a little after, inside the band's own length.
      const a = run.at(Math.max(0, t - small)).p;
      const b = run.at(Math.min(1, t + small)).p;
      let tx = b[0] - a[0];
      let ty = b[1] - a[1];
      let tz = b[2] - a[2];
      const len = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
      tx /= len;
      ty /= len;
      tz /= len;
      // It faces a quarter turn from the way it is wide and the way it runs. A rolled band is wide a little upward.
      const rolled = here.roll ?? 0;
      const level = rolled === 0 ? 1 : exact.cos(rolled);
      const wx = run.wide[0] * level;
      const wy = rolled === 0 ? 0 : exact.sin(rolled);
      const wz = run.wide[2] * level;
      let nx = wy * tz - wz * ty;
      let ny = wz * tx - wx * tz;
      let nz = wx * ty - wy * tx;
      const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= nl;
      ny /= nl;
      nz /= nl;
      // The way the band is wide, squared to the way it runs: its edges face aside along it, by the bulge.
      const wt = wx * tx + wy * ty + wz * tz;
      let ax = wx - wt * tx;
      let ay = wy - wt * ty;
      let az = wz - wt * tz;
      const al = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
      ax /= al;
      ay /= al;
      az /= al;
      if (last) {
        const ex = here.p[0] - last[0];
        const ey = here.p[1] - last[1];
        const ez = here.p[2] - last[2];
        along += Math.sqrt(ex * ex + ey * ey + ez * ez);
      }
      last = here.p;
      for (let j = 0; j < n; j += 1) {
        // Where across the band: -1 one edge, 1 the other.
        const s = j === 0 ? -1 : j === n - 1 ? 1 : -1 + (2 * j) / (n - 1);
        const v = s * here.half;
        // A slanted end: one edge of the band stands back along it, more and more toward the end, so no row
        // crosses the one before it; the corners between stand back by their share.
        const back = Math.abs(run.cut) * (run.cut >= 0 ? (1 - s) / 2 : (1 + s) / 2) * t * t;
        let x = here.p[0] + wx * v - tx * back;
        let y = here.p[1] + wy * v;
        let z = here.p[2] + wz * v - tz * back;
        // A cupped band: its corners are tucked in by the square of how far they are from its middle.
        const tuck = here.cup ? here.cup * s * s : 0;
        if (tuck !== 0) {
          x -= nx * tuck;
          y -= ny * tuck;
          z -= nz * tuck;
        }
        positions[c * 3] = gift.x + x * cos + z * sin;
        positions[c * 3 + 1] = y;
        positions[c * 3 + 2] = gift.z - x * sin + z * cos;
        const side = s * run.bulge;
        const bl = Math.sqrt(1 + side * side);
        const fx = (nx + side * ax) / bl;
        const fy = (ny + side * ay) / bl;
        const fz = (nz + side * az) / bl;
        normals[c * 3] = fx * cos + fz * sin;
        normals[c * 3 + 1] = fy;
        normals[c * 3 + 2] = -fx * sin + fz * cos;
        threads[c * 3] = tx * cos + tz * sin;
        threads[c * 3 + 1] = ty;
        threads[c * 3 + 2] = -tx * sin + tz * cos;
        band[c * 4] = v;
        band[c * 4 + 1] = along;
        band[c * 4 + 2] = here.half;
        // The broad bow carries the bow's mark over its height (./giftRibbon.ts): by it the satin knows a bow. The
        // bow as it was carries none and stays as it was, to the byte.
        band[c * 4 + 3] = y - foot + (broad ? BOW_MARK : 0);
        c += 1;
      }
    }
    for (let i = 0; i < run.steps; i += 1) {
      for (let j = 0; j < n - 1; j += 1) {
        const o = first + i * n + j;
        index_[k] = o;
        index_[k + 1] = o + 1;
        index_[k + 2] = o + n;
        index_[k + 3] = o + 1;
        index_[k + 4] = o + n + 1;
        index_[k + 5] = o + n;
        k += 6;
      }
    }
  }
  return { positions, normals, threads, band, index: index_, triangles: index_.length / 3 };
}
