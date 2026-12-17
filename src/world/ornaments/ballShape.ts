// The shapes of a glass ball and its hardware, made by rule: the ball with its neck, the pressed cap with its
// rolled shoulder and skirt of tabs, the wire loop, and the hook of two twisted wires. Nothing here draws: it
// hands back plain lists of numbers, the same on every machine, at each of the three levels of detail.
//
// One ball is drawn at any size from one shape, so a corner is told in two measures at once: `ball`, in radii of
// the ball from its middle, and `cap`, in radii of the cap from the ball's top. Its place is ball * radius +
// cap * capRadius. The hook is told along its own line, so that one shape reaches a stem at any height (see
// hookShape).
import { cos, sin } from '../../core/exact';
import { capCureOn, capCures, ornamentSettings, ringRound, ringRoundDrawing, ringRoundOn } from './ornamentSettings';

/** What a corner is made of: the glass, the pressed brass sheet, or wire. */
export const MAT_GLASS = 0;
export const MAT_SHEET = 1;
export const MAT_WIRE = 2;

export interface BallShape {
  /** Three numbers a corner: in radii of the ball, from its middle. */
  ball: Float32Array;
  /** Three numbers a corner: in radii of the cap, from the ball's top. */
  cap: Float32Array;
  normal: Float32Array;
  /** The same two for a ball that wears the plain cap: they differ only at the cap's own corners. */
  capPlain: Float32Array;
  normalPlain: Float32Array;
  /** One number a corner: MAT_GLASS, MAT_SHEET or MAT_WIRE. */
  mat: Float32Array;
  index: Uint32Array;
  triangles: number;
}

export interface HookShape {
  /** Three numbers a corner: across and along the hook's own plane, metres, and the share of the shank's length
   * that is added along it (0 at the lower curl, 1 at the upper). */
  line: Float32Array;
  /** Four numbers a corner: the way out from the line in the hook's plane (two numbers), where round the pair
   * its strand lies (radians), and where round its strand the corner lies (radians). */
  wire: Float32Array;
  index: Uint32Array;
  triangles: number;
  /** The length of the shank the twist was counted for, metres. */
  shank: number;
}

const TAU = 2 * Math.PI;

class Mesh {
  readonly ball: number[] = [];
  readonly cap: number[] = [];
  readonly normal: number[] = [];
  readonly capPlain: number[] = [];
  readonly normalPlain: number[] = [];
  readonly mat: number[] = [];
  readonly index: number[] = [];
  get count(): number {
    return this.mat.length;
  }
  corner(ball: readonly number[], cap: readonly number[], normal: readonly number[], mat: number): number {
    this.ball.push(ball[0]!, ball[1]!, ball[2]!);
    this.cap.push(cap[0]!, cap[1]!, cap[2]!);
    this.normal.push(normal[0]!, normal[1]!, normal[2]!);
    this.capPlain.push(cap[0]!, cap[1]!, cap[2]!);
    this.normalPlain.push(normal[0]!, normal[1]!, normal[2]!);
    this.mat.push(mat);
    return this.mat.length - 1;
  }
  /** Gives the corners from `base` on the plain cap's places and normals, taken from a skin of the same make. */
  plainFrom(base: number, other: Mesh): void {
    for (let i = 0; i < other.cap.length; i += 1) {
      this.capPlain[base * 3 + i] = other.cap[i]!;
      this.normalPlain[base * 3 + i] = other.normal[i]!;
    }
  }
}

/**
 * A skin over rows of corners that run round an axis: row i, place j of `round`. A row of one corner is a pole.
 * The normals are worked out from the faces, each face weighing by its size, so the skin shades smooth.
 */
function skin(mesh: Mesh, rows: readonly (readonly [number, number, number])[][], mat: number, at: (p: readonly [number, number, number]) => { ball: number[]; cap: number[] }, shut = true): void {
  const first: number[] = [];
  const normals: number[][] = [];
  const points: (readonly [number, number, number])[] = [];
  for (const row of rows) {
    first.push(points.length);
    for (const p of row) {
      points.push(p);
      normals.push([0, 0, 0]);
    }
  }
  const faces: [number, number, number][] = [];
  const face = (a: number, b: number, c: number): void => {
    if (a === b || b === c || a === c) return;
    const [pa, pb, pc] = [points[a]!, points[b]!, points[c]!];
    const u = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]];
    const v = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    for (const k of [a, b, c]) for (let q = 0; q < 3; q += 1) normals[k]![q]! += n[q]!;
    faces.push([a, b, c]);
  };
  for (let i = 0; i + 1 < rows.length; i += 1) {
    const [ra, rb] = [rows[i]!, rows[i + 1]!];
    const n = Math.max(ra.length, rb.length);
    const last = shut ? n : n - 1;
    for (let j = 0; j < last; j += 1) {
      const a0 = first[i]! + (ra.length === 1 ? 0 : j);
      const a1 = first[i]! + (ra.length === 1 ? 0 : (j + 1) % n);
      const b0 = first[i + 1]! + (rb.length === 1 ? 0 : j);
      const b1 = first[i + 1]! + (rb.length === 1 ? 0 : (j + 1) % n);
      face(a0, a1, b1);
      face(a0, b1, b0);
    }
  }
  const base = mesh.count;
  points.forEach((p, k) => {
    const n = normals[k]!;
    const len = Math.sqrt(n[0]! * n[0]! + n[1]! * n[1]! + n[2]! * n[2]!) || 1;
    const where = at(p);
    mesh.corner(where.ball, where.cap, [n[0]! / len, n[1]! / len, n[2]! / len], mat);
  });
  for (const f of faces) mesh.index.push(base + f[0], base + f[1], base + f[2]);
}

const NO_CAP = [0, 0, 0];
const TOP = [0, 1, 0];

/** The ball with its neck, cap and loop at one level (0 the nearest). */
export function ballShape(level: 0 | 1 | 2): BallShape {
  const S = ornamentSettings;
  const L = S.levels.shapes[level];
  const C = S.cap;
  const mesh = new Mesh();

  // The ball: turned from its top to its foot. A corner's normal is its own place, which is exact for a ball.
  {
    const base = mesh.count;
    mesh.corner([0, 1, 0], NO_CAP, [0, 1, 0], MAT_GLASS);
    for (let i = 1; i < L.rings; i += 1) {
      const down = (Math.PI * i) / L.rings;
      const [y, r] = [cos(down), sin(down)];
      for (let j = 0; j < L.round; j += 1) {
        const a = (TAU * j) / L.round;
        const p = [r * cos(a), y, -r * sin(a)];
        mesh.corner(p, NO_CAP, p, MAT_GLASS);
      }
    }
    const foot = mesh.corner([0, -1, 0], NO_CAP, [0, -1, 0], MAT_GLASS);
    const ring = (i: number, j: number): number => base + 1 + (i - 1) * L.round + (j % L.round);
    for (let j = 0; j < L.round; j += 1) {
      mesh.index.push(base, ring(1, j), ring(1, j + 1));
      for (let i = 1; i + 1 < L.rings; i += 1) {
        mesh.index.push(ring(i, j), ring(i + 1, j), ring(i + 1, j + 1), ring(i, j), ring(i + 1, j + 1), ring(i, j + 1));
      }
      mesh.index.push(ring(L.rings - 1, j), foot, ring(L.rings - 1, j + 1));
    }
  }

  // Round the cap: a turn. The crown's skirt is a plain round sheet: its tabs, their slits and their pointed tips
  // are cut out of it where it is drawn (balls.ts, the crown's rule), which costs no corner.
  const round = L.cap;
  const turn = (j: number): [number, number] => {
    const a = (TAU * j) / round;
    return [cos(a), sin(a)];
  };
  const inCap = (p: readonly [number, number, number]): { ball: number[]; cap: number[] } => ({ ball: TOP, cap: [p[0], p[1], p[2]] });

  // The neck of glass inside the cap: seen in the slits of the skirt. Left out of the far level.
  if (level < 2) {
    const n = Math.max(8, Math.round(round / 3));
    const rows = [C.tall * 0.8, -C.neckFoot].map((y) => Array.from({ length: n }, (_, j) => {
      const a = (TAU * j) / n;
      return [C.neck * cos(a), y, -C.neck * sin(a)] as const;
    }));
    skin(mesh, rows, MAT_GLASS, inCap);
  }

  // The cap, twice over the same corners. The crown: its top, the rolled shoulder, the wall, the skirt of tabs that
  // leans out over the shoulder. The plain cup of M1: squat, its flat top turned over in one round into a straight
  // side that stands on the ball's shoulder, its foot's edge turned a little in. Each line is how far out and how
  // high.
  {
    const s = C.roll;
    const head: [number, number][] = [
      [0, C.tall * 1.03],
      [0.45, C.tall * 1.022],
      [1 - s, C.tall],
      [1 - s + s * sin(Math.PI / 6), C.tall - s + s * cos(Math.PI / 6)],
      [1 - s + s * sin(Math.PI / 3), C.tall - s + s * cos(Math.PI / 3)],
      [1, C.tall - s],
      [1 + C.rim, C.tall - s - C.rim * 1.2],
      [1, C.tall - s - C.rim * 2.4],
    ];
    // Under the rim the wall runs straight down to where the slits end, and from there the tabs lean out to the
    // foot, over the ball's shoulder.
    const slit = slitTop();
    const crown: [number, number][] = [
      ...head,
      [1, slit],
      [(1 + C.flare) / 2, (slit - C.under) / 2],
      [C.flare, -C.under],
    ];
    const K = C.cup;
    const t = K.turn;
    // The straight side, from under the round of the top to over the foot's edge.
    const [sideTop, sideFoot] = [K.tall - t, K.foot - K.under];
    const side = (share: number): number => sideTop + (sideFoot - sideTop) * share;
    const plain: [number, number][] = [
      [0, K.tall * 1.02],
      [0.45, K.tall * 1.014],
      [1 - t, K.tall],
      [1 - t + t * sin(Math.PI / 6), K.tall - t + t * cos(Math.PI / 6)],
      [1 - t + t * sin(Math.PI / 3), K.tall - t + t * cos(Math.PI / 3)],
      [1, sideTop],
      [1, side(1 / 4)],
      [1, side(2 / 4)],
      [1, side(3 / 4)],
      [1, sideFoot],
      [1 - K.foot, -K.under],
    ];
    const pick = (full: [number, number][], tall: number): [number, number][] =>
      level === 0 ? full : level === 1 ? [full[0]!, full[2]!, full[5]!, full[8]!, full[10]!] : [full[0]!, [1, tall], full[10]!];
    const rowsOf = (profile: [number, number][]): (readonly [number, number, number])[][] => profile.map(([out, high]) => {
      if (out === 0) return [[0, high, 0] as const];
      return Array.from({ length: round }, (_, j) => {
        const [c, sn] = turn(j);
        return [out * c, high, -out * sn] as const;
      });
    });
    const base = mesh.count;
    skin(mesh, rowsOf(pick(crown, C.tall)), MAT_SHEET, inCap);
    const other = new Mesh();
    skin(other, rowsOf(pick(plain, K.tall)), MAT_SHEET, inCap);
    mesh.plainFrom(base, other);
  }

  // The loop: a ring of wire standing on the cap, in the plane across the cap's own x. Its lower part is in the cap.
  // Twice over the same corners, as the cap: the crown's wire is thinner than the plain cup's, and its middle
  // stands as much higher, so that the top of either loop is at one height.
  {
    // The word roundring: the nearest make's ring alone is built rounder (ornamentSettings, the rounder ring).
    const [steps, sides] = level === 0 && ringRoundOn() ? ringRound.loop : L.loop;
    const O = S.loop;
    const rowsOf = (over: number, wire: number, ring: number = O.ring): (readonly [number, number, number])[][] => {
      const rows: (readonly [number, number, number])[][] = [];
      for (let i = 0; i < steps; i += 1) {
        const a = (TAU * i) / steps;
        const [ca, sa] = [cos(a), sin(a)];
        rows.push(Array.from({ length: sides }, (_, k) => {
          const b = (TAU * k) / sides;
          const out = ring + wire * cos(b);
          return [out * ca, C.tall + over + out * sa, wire * sin(b)] as const;
        }));
      }
      rows.push(rows[0]!);
      return rows;
    };
    const base = mesh.count;
    // The standing cap (caploop): the crown's ring is a little wider and its middle as much lower: its top stays.
    const cure = capCureOn('caploop') ? capCures.loop : null;
    // The word's second drawing (roundring:2): the crown's wire on the nearest make is thicker outward. Its inner
    // edge, on which the hook rests (hookFoot), stays; its outer edge and its top take the growth.
    const wire = level === 0 && ringRoundDrawing() === 2 ? ringRound.wire : O.wire;
    skin(mesh, cure ? rowsOf(cure.over, wire, cure.ring + wire - O.wire) : rowsOf(O.over, wire, O.ring + wire - O.wire), MAT_WIRE, inCap);
    const other = new Mesh();
    skin(other, rowsOf(C.cup.loop.over, C.cup.loop.wire), MAT_WIRE, inCap);
    mesh.plainFrom(base, other);
  }

  return {
    ball: Float32Array.from(mesh.ball),
    cap: Float32Array.from(mesh.cap),
    normal: Float32Array.from(mesh.normal),
    capPlain: Float32Array.from(mesh.capPlain),
    normalPlain: Float32Array.from(mesh.normalPlain),
    mat: Float32Array.from(mesh.mat),
    index: Uint32Array.from(mesh.index),
    triangles: mesh.index.length / 3,
  };
}

/** How high over the ball's top the slits between the crown's tabs end, in cap radii: cap.scallop over the tabs'
 * tips, and never into the rolled rim. */
export function slitTop(): number {
  const C = ornamentSettings.cap;
  return Math.min(-C.under + C.scallop, C.tall - C.roll - C.rim * 2.4 - 0.02);
}

/** How high over the ball's top the hook's lower curl rests in the loop, in metres, for a cap of this radius:
 * the crown's loop, or the plain cup's, whose wire is the thicker. */
export function hookFoot(capRadius: number, plain = false): number {
  const S = ornamentSettings;
  const O = plain ? S.cap.cup.loop : S.loop;
  return capRadius * (S.cap.tall + O.over + S.loop.ring - O.wire) - 2 * S.hook.strand;
}

/**
 * The hook at one level. Its line lies in a plane: a curl below, whose lowest point is the hook's foot at (0, 0),
 * a straight shank up its right side, and a curl above about the stem. A corner tells where on that line it is and
 * how it stands off it; the drawing adds the shank's true length (see ./balls.ts), so one shape serves every
 * ornament. Two strands wind round the line at the near level; farther off one wire as thick as the pair is drawn.
 */
export function hookShape(level: 0 | 1 | 2): HookShape {
  const H = ornamentSettings.hook;
  const [steps, sides, strands] = ornamentSettings.levels.shapes[level].hook;
  const c = H.curl;
  const rad = Math.PI / 180;
  const lowerArc = (H.lower[1] - H.lower[0]) * rad * c;
  const upperArc = (H.upper[1] - H.upper[0]) * rad * c;
  const shank = 0.008;
  const whole = lowerArc + shank + upperArc;
  // The line's points: across, along, the share of the shank added, the way out in the plane, and the way come.
  const points: { u: number; v: number; s: number; out: [number, number]; come: number }[] = [];
  const nLower = Math.max(2, Math.round((steps * lowerArc) / whole));
  const nUpper = Math.max(2, Math.round((steps * upperArc) / whole));
  const nShank = Math.max(1, steps - nLower - nUpper);
  for (let i = 0; i <= nLower; i += 1) {
    const a = (H.lower[0] + ((H.lower[1] - H.lower[0]) * i) / nLower) * rad;
    points.push({ u: c * cos(a), v: c + c * sin(a), s: 0, out: [cos(a), sin(a)], come: (lowerArc * i) / nLower });
  }
  for (let i = 1; i < nShank; i += 1) {
    const s = i / nShank;
    points.push({ u: c, v: c * (1 - s), s, out: [1, 0], come: lowerArc + shank * s });
  }
  for (let i = 0; i <= nUpper; i += 1) {
    const a = (H.upper[0] + ((H.upper[1] - H.upper[0]) * i) / nUpper) * rad;
    points.push({ u: c * cos(a), v: c * sin(a), s: 1, out: [cos(a), sin(a)], come: lowerArc + shank + (upperArc * i) / nUpper });
  }
  const line: number[] = [];
  const wire: number[] = [];
  const index: number[] = [];
  for (let k = 0; k < strands; k += 1) {
    const base = line.length / 3;
    for (const p of points) {
      for (let j = 0; j < sides; j += 1) {
        line.push(p.u, p.v, p.s);
        wire.push(p.out[0], p.out[1], TAU * H.twist * p.come + Math.PI * k, (TAU * j) / sides);
      }
    }
    for (let i = 0; i + 1 < points.length; i += 1) {
      for (let j = 0; j < sides; j += 1) {
        const a = base + i * sides + j;
        const b = base + i * sides + ((j + 1) % sides);
        index.push(a, b, b + sides, a, b + sides, a + sides);
      }
    }
  }
  return { line: Float32Array.from(line), wire: Float32Array.from(wire), index: Uint32Array.from(index), triangles: index.length / 3, shank };
}
