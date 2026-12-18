// The real glass balls: each with its cap, its loop and its hook, drawn at one of three levels of detail by its
// size in the picture, every level of every part one draw for all the balls that take it.
//
// A mirror ball shows the room. One picture of the room is taken from the tree's middle, with the tree and all
// that hangs on it left out, and every ball reads it along its mirrored line, as far as that line's meeting with
// the room's walls; where the line runs into the crown the ball shows the crown's dark instead. The ball that is
// largest in the picture takes a picture of its own from its own middle, with the tree in it.
//
// The shared picture has no tree in it, so each ball is told the lit bulbs nearest to it and mirrors each as a
// round point (the ball with a picture of its own sees the bulbs in that picture).
//
// A bulb reaches a ball from ONE place, so none is counted twice. The ball with its own picture reads that picture
// and nothing else: its glass, its cap and its wire. Every other ball reads the list of bulbs for its glass, and its
// cap, loop and hook read the strand's pool (src/world/lights/pool.ts), as the fir's wood and the strand's wire do.
//
// A film frame and a still take their pictures anew, all six faces, at their own time, so a frame draws the same
// whatever was drawn before it. The live app takes one face a frame and shows a picture once it is whole. Every
// draw of a picture counts in the frame it is made in.
//
// One mesh stands in the scene for all the balls, as one stands for the fir's twigs (src/world/tree/fraser.ts):
// when its turn comes it picks each ball's level, takes the pictures that are due, and draws every batch itself.
import * as THREE from 'three';
import { atan2, cos, log, pow, sin } from '../../core/exact';
import { sampleShare } from '../../core/samplePattern';
// The look unit's word for the fir as far shoots in a picture (row 80): a ball's own picture is taken with it.
import { takeWithFarFir } from '../tree/fraser';
// The look unit's pool of the strand's bulbs (row 95): cap, loop and hook read it by its own names.
import { lookSearch } from '../../core/lookSettings';
import { BULB_POOL_GLSL, emptyPool, type TreePool } from '../lights/pool';
import { ballShape, hookFoot, hookShape, slitTop } from './ballShape';
import { keeper, ownTexts, type Lent, type Texts } from './kept';
import { agedBrass, agedBrassOn, ballGleamOn, capMetal, capMetalOn, capCureOn, capCures, crownRing, flakeHueOn, flakeValueOn, hookGlint, hookGlintOn, fineRoom, fineRoomOn, nearPits, nearPitsOn, ornamentSettings, type Rgb } from './ornamentSettings';
import type { RoomSpace } from './roomSpace';
import { ornamentWidth } from './standin';

type V3 = readonly [number, number, number];

/** One ball as the drawing needs it, in the measure of the group it hangs in. */
export interface PlacedBall {
  centre: V3;
  radius: number;
  capRadius: number;
  /** True for the plain cup of M1, false for the crown of M2. */
  plainCap: boolean;
  /** The ball's own colour, linear. */
  colour: Rgb;
  /** The stem its hook lies over: a place on the stem's middle line and the way the stem runs. None: the hook stands straight. */
  stem: { at: V3; dir: V3 } | null;
  /** True for a ball shown with no hook at all, as the studio pictures show them. */
  noHook?: boolean;
  /** The finish of its glass, as the catalogue spells it: one of BALL_FINISHES. Left out: Mirror. */
  finish?: string;
  /** True for a ball that wears the ribs of ornamentSettings.ribs. Left out: smooth. */
  ribbed?: boolean;
  /** True for a ball that wears the diamonds of ornamentSettings.quilt. Left out: smooth. */
  quilted?: boolean;
  /** True for a drop (ornamentSettings.drop): `radius` is then half its height, from its foot to its top under the cap. Left out: a ball. */
  drop?: boolean;
  seed: number;
}

/**
 * A ribbed ball's lobe at a place of the unit ball, in plain numbers: the sums of the drawing's own ribLobe
 * (RIBS_GLSL below), which tests/world-ribs.test.ts holds against that text. inside: how far the glass lies inside
 * the round; round, up: that depth's slope round the ball (by the waist's own length) and up it. ends: the two
 * heights of ornamentSettings.ribs.ends between which the lobes run out toward the cap; left out, they run to the
 * top. Toward the foot they run whole in either case: there the creases meet in a point.
 */
export function ribLobe(unit: V3, count: number, deep: number, crease: number, ends?: readonly [number, number]): { inside: number; round: number; up: number } {
  const waist = Math.sqrt(Math.max(1 - unit[1] * unit[1], 0));
  const turn = (atan2(-unit[2], unit[0]) * count) / (2 * Math.PI);
  const t = waist > 1e-6 ? turn - Math.floor(turn) - 0.5 : 0;
  const s = 2 * Math.abs(t);
  const fall = s < crease ? s * s : crease * crease + crease * (1 - crease) - (crease * (1 - s) * (1 - s)) / (1 - crease);
  const slope = s < crease ? 2 * s : (2 * crease * (1 - s)) / (1 - crease);
  if (!ends) return { inside: (deep * waist * fall) / crease, round: (deep * slope * Math.sign(t) * count) / (Math.PI * crease), up: (-deep * unit[1] * fall) / crease };
  // The run-out toward the cap, as the quilting's toward both ends: the share of the lobes that is kept at this
  // height, and how fast that share falls going up the ball. Under the first height, and so in the whole lower
  // half, the share is one and falls nowhere: the foot keeps its point.
  const w = Math.min(Math.max((unit[1] - ends[0]) / (ends[1] - ends[0]), 0), 1);
  const keeps = 1 - w * w * (3 - 2 * w);
  const fades = (-6 * w * (1 - w)) / (ends[1] - ends[0]) * waist;
  return { inside: (deep * waist * keeps * fall) / crease, round: (deep * keeps * slope * Math.sign(t) * count) / (Math.PI * crease), up: (deep * (waist * fades - unit[1] * keeps) * fall) / crease };
}

/** True for a design whose ball wears ribs. */
export function isRibbed(design: string | null | undefined): boolean {
  return typeof design === 'string' && ornamentSettings.ribs.designs.includes(design);
}

/**
 * A quilted ball's face at a place of the unit ball, in plain numbers: the sums of the drawing's own quiltFace
 * (QUILT_GLSL below), which tests/world-quilt.test.ts holds against that text. inside: how far the glass lies
 * inside the round; round, up: that depth's slope round the ball (by the waist's own length) and up it.
 */
export function quiltFace(unit: V3, count: number, deep: number, ends: readonly [number, number]): { inside: number; round: number; up: number } {
  const y = Math.min(Math.max(unit[1], -0.9999), 0.9999);
  const waist = Math.sqrt(1 - y * y);
  const per = count / (2 * Math.PI);
  const u = atan2(-unit[2], unit[0]) * per;
  const v = 0.5 * log((1 + y) / (1 - y)) * per;
  const x = 2 * (u + v - Math.floor(u + v)) - 1;
  const z = 2 * (u - v - Math.floor(u - v)) - 1;
  const first = Math.abs(x) >= Math.abs(z);
  const m = first ? Math.abs(x) : Math.abs(z);
  const w = Math.min(Math.max((Math.abs(y) - ends[0]) / (ends[1] - ends[0]), 0), 1);
  const keeps = 1 - w * w * (3 - 2 * w);
  const fades = (-6 * w * (1 - w)) / (ends[1] - ends[0]) * Math.sign(y) * waist;
  const round = 2 * per * (first ? Math.sign(x) : Math.sign(z));
  const up = 2 * per * (first ? Math.sign(x) : -Math.sign(z));
  return { inside: deep * waist * keeps * m, round: deep * keeps * round, up: deep * (keeps * up + (waist * fades - y * keeps) * m) };
}

/** True for a design whose ball wears the quilting. */
export function isQuilted(design: string | null | undefined): boolean {
  return typeof design === 'string' && ornamentSettings.quilt.designs.includes(design);
}

/**
 * A drop's outline at a height of the ball it is made of (y: 1 the top, 0 the widest place, -1 the foot), in plain
 * numbers: the sums of the drawing's own dropOutline (DROP_GLSL below), which tests/world-drop.test.ts holds
 * against that text. wide: half its greatest width; mid: how far over its middle its widest place lies (under it:
 * negative); turn: the share of the shoulder over which the glass turns in; top: its half width at its top. All
 * in half heights of the drop. out, high: where the glass is, from the drop's own upright and over its middle;
 * faceOut, faceUp: the way it faces there.
 */
export function dropOutline(y: number, wide: number, mid: number, turn: number, top: number): { out: number; high: number; faceOut: number; faceUp: number } {
  if (y <= 0) {
    const deep = 1 + mid;
    const waist = Math.sqrt(Math.max(1 - y * y, 0));
    const [a, b] = [waist / wide, y / deep];
    const len = Math.sqrt(a * a + b * b);
    return { out: wide * waist, high: mid + deep * y, faceOut: a / len, faceUp: b / len };
  }
  const tall = 1 - mid;
  const x = Math.min(y / turn, 1);
  const run = -1 / (1 - 0.5 * turn);
  const fallen = y < turn ? turn * x * x * x * (1 - 0.5 * x) : 0.5 * turn + (y - turn);
  const slope = run * x * x * (3 - 2 * x);
  const reach = wide - top;
  const b = (-reach * slope) / tall;
  const len = Math.sqrt(1 + b * b);
  return { out: top + reach * (1 + run * fallen), high: mid + tall * y, faceOut: 1 / len, faceUp: b / len };
}

/** True for a design whose glass is the drop. */
export function isDrop(design: string | null | undefined): boolean {
  return typeof design === 'string' && ornamentSettings.drop.designs.includes(design);
}

/**
 * Half the height of an ornament's glass, from its foot to its top under the cap, for a size this wide: a ball's
 * radius, half a drop's height. What a PlacedBall's `radius` holds.
 */
export function glassHalf(design: string | null | undefined, width: number): number {
  return isDrop(design) ? (width * ornamentSettings.drop.tall) / 2 : width / 2;
}

/**
 * How wide an ornament's cap is, in metres. A ball wears its size's cap (ornamentSettings.cap.width). A drop's cap
 * follows its glass at every size (the lead's ruling of 1:49 PM MT, Dec 13): the glass is as many cap widths
 * across at each size as a Medium drop is under a Medium ball's cap, 3.09 (O3's drop: 3.1). So a Small drop
 * wears a cap of 14.6 mm where the Small ball's is 20.5, and a Large one 26.2 mm where the Large ball's is 22.5.
 */
export function capWidth(design: string | null | undefined, size: string): number {
  const C = ornamentSettings.cap;
  if (!isDrop(design)) return C.width[size] ?? C.width.Medium!;
  return C.width.Medium! * (ornamentWidth(size) / ornamentWidth('Medium'));
}

/** What the drawing reads of the drop's outline (dropOutline): half its greatest width and where its widest place
 * lies over its middle, in half heights; the share of its shoulder over which it turns; its top's half width, in cap radii. */
export function dropIs(): [number, number, number, number] {
  const D = ornamentSettings.drop;
  return [D.wide / D.tall, 1 - 2 * D.waist, D.turn, D.neck];
}

/** The number the drawing reads for a drop's shape: over every count of ribs. */
export const SHAPE_DROP = 1000;

/** The number the drawing reads for a ball's shape: its ribs' count, minus its diamonds' count, 0 for a smooth ball, SHAPE_DROP for a drop. */
export function shapeCode(ball: Pick<PlacedBall, 'ribbed' | 'quilted' | 'drop'>): number {
  return ball.drop ? SHAPE_DROP : ball.ribbed ? ornamentSettings.ribs.count : ball.quilted ? -ornamentSettings.quilt.count : 0;
}

/** The finishes the glass is drawn in, in the order of the number the drawing reads for each (0 the mirror). */
export const BALL_FINISHES = ['Mirror', 'Satin', 'Glitter', 'Mercury'] as const;

/** The number the drawing reads for a finish. A finish that is not built is never drawn as another one: it throws. */
export function finishCode(finish: string | undefined): number {
  const code = BALL_FINISHES.indexOf((finish ?? 'Mirror') as (typeof BALL_FINISHES)[number]);
  if (code < 0) throw new Error(`the glass balls have no ${finish} finish yet`);
  return code;
}

/** How far past its whole the number of the finish Mercury runs for a ball whose lacquer lies wholly thick. */
const THICK_SPAN = 0.4;

/**
 * How thin an old lacquer of this colour may lie, by how deep the colour itself is (ornamentSettings.mercury.thin
 * .deep): 0 for a deep colour, which lies thick whatever its hue, 1 for one that lies as its lacquer's brightness
 * says. The colour's own brightness, linear, by the weights the drawing reads the lacquer's by.
 */
export function thinOf(colour: Rgb): number {
  const [from, to] = ornamentSettings.mercury.thin.deep;
  const t = Math.min(1, Math.max(0, (0.2126 * colour[0] + 0.7152 * colour[1] + 0.0722 * colour[2] - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/**
 * The number the drawing reads for a ball's finish: the finish's own whole number, and for the finish Mercury,
 * past the whole, how thick its lacquer lies by the colour's own depth (0 where it may lie thin: the gold's
 * number is the whole 3). No finish's number reaches the next one's half.
 */
export function finishNumber(ball: Pick<PlacedBall, 'colour' | 'finish'>): number {
  const code = finishCode(ball.finish);
  return ball.finish === 'Mercury' ? code + THICK_SPAN * (1 - thinOf(ball.colour)) : code;
}

/** A hook as it stands: its foot in the loop, the way its shank runs, the way its stem runs (square to the shank),
 * the length from its foot to its upper curl's middle, and whether it lies on its stem. */
export interface PlacedHook {
  foot: V3;
  along: V3;
  across: V3;
  length: number;
  seated: boolean;
}

const unit = (v: V3): [number, number, number] => {
  const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

/**
 * Where a ball's hook stands. Its foot rests in the loop over the ball's top. It runs to the stem and its upper
 * curl lies over it, the stem's top against the curl's inside. A stem too near for the shortest hook, lower than
 * the foot, or farther than the hook's reach leaves the hook standing straight up, its curl in the needles.
 */
export function hookOf(ball: PlacedBall): PlacedHook {
  const H = ornamentSettings.hook;
  const foot: V3 = [ball.centre[0], ball.centre[1] + ball.radius + hookFoot(ball.capRadius, ball.plainCap), ball.centre[2]];
  // A way across for a hook with no stem to follow: turned by the ball's own seed, the same every time.
  const quarter = ball.seed % 4;
  const own: V3 = quarter === 0 ? [1, 0, 0] : quarter === 1 ? [0.7071, 0, 0.7071] : quarter === 2 ? [0, 0, 1] : [-0.7071, 0, 0.7071];
  if (!ball.stem) return { foot, along: [0, 1, 0], across: own, length: H.short, seated: false };
  const to: V3 = [ball.stem.at[0] - foot[0], ball.stem.at[1] - foot[1], ball.stem.at[2] - foot[2]];
  const far = Math.sqrt(to[0] * to[0] + to[1] * to[1] + to[2] * to[2]);
  const length = far + ornamentSettings.stem + 2 * H.strand - H.curl;
  const seated = far <= H.reach && length >= H.short && to[1] > 0.5 * far;
  const along: V3 = seated ? unit(to) : [0, 1, 0];
  const d = ball.stem.dir;
  const dot = d[0] * along[0] + d[1] * along[1] + d[2] * along[2];
  const square: V3 = [d[0] - along[0] * dot, d[1] - along[1] * dot, d[2] - along[2] * dot];
  const size = Math.sqrt(square[0] * square[0] + square[1] * square[1] + square[2] * square[2]);
  return { foot, along, across: size > 0.2 ? unit(square) : own, length: seated ? length : H.short, seated };
}

/**
 * How far over the place it is given a ball is to hang for its hook's wire to be the settings' length (hook.wire),
 * in metres: M1's ball hangs close under its twig. Nothing where no stem stands over it for a seated hook, and
 * never down: a ball whose stem is nearer than that keeps its place and a shorter wire.
 */
export function hookRise(ball: PlacedBall): number {
  const H = ornamentSettings.hook;
  if (!ball.stem) return 0;
  const far = H.wire - ornamentSettings.stem - 2 * H.strand + H.curl;
  const foot = ball.centre[1] + ball.radius + hookFoot(ball.capRadius, ball.plainCap);
  const dx = ball.stem.at[0] - ball.centre[0];
  const dz = ball.stem.at[2] - ball.centre[2];
  // A square root is the same in every browser; the built-in length is not (tests/exact.test.ts).
  const level = Math.sqrt(dx * dx + dz * dz);
  // A seated hook runs more up than half its length (hookOf): a stem far to the side keeps a longer wire, 0.6 up for 1 across.
  const up = Math.max(Math.sqrt(Math.max(far * far - level * level, 0)), 0.6 * level);
  return Math.max(0, ball.stem.at[1] - foot - up);
}

/** The catalogue colours whose lacquer has a hue of its own, as the balls carry their colour: linear. */
const huesOf = (hues: readonly { of: string; hue: Rgb }[]): { of: Rgb; hue: Rgb }[] =>
  hues.map((h) => {
    const c = new THREE.Color(h.of);
    return { of: [c.r, c.g, c.b] as Rgb, hue: h.hue };
  });
const ownHues = huesOf(ornamentSettings.mirror.lacquer.hues);
/** The glitter's flakes have hues of their own (ornamentSettings.glitter.lacquer.hues): O1g's gold glitter is a copper. */
const flakeHues = huesOf(ornamentSettings.glitter.lacquer.hues);
/** The greatest part (linear) of the colour the glitter's value is measured from. */
const valueMeasure = ((c) => Math.max(c.r, c.g, c.b))(new THREE.Color(ornamentSettings.glitter.value.of));

/**
 * What the mirror keeps of each colour of light for a ball of this colour (ornamentSettings.mirror.lacquer): the
 * colour taken as a hue, or the lacquer's own hue where the colour has one, raised to the power and weighed.
 * The satin lacquer by its own power and weight (ornamentSettings.satin.lacquer), from the same hue: O1g's satin
 * gold is the amber of its mirror gold, not the catalogue's paler one. The glitter's flakes by theirs
 * (ornamentSettings.glitter.lacquer), the old silvering by its own (ornamentSettings.mercury.lacquer).
 */
export function lacquerOf(colour: Rgb, finish: string = 'Mirror'): [number, number, number] {
  const L = finish === 'Satin' ? ornamentSettings.satin.lacquer : finish === 'Glitter' ? ornamentSettings.glitter.lacquer : finish === 'Mercury' ? ornamentSettings.mercury.lacquer : ornamentSettings.mirror.lacquer;
  const own = (finish === 'Glitter' ? flakeHues : ownHues).find((h) => Math.abs(h.of[0] - colour[0]) + Math.abs(h.of[1] - colour[1]) + Math.abs(h.of[2] - colour[2]) < 1e-4);
  const most = Math.max(colour[0], colour[1], colour[2], 1e-6);
  const hue: Rgb = own ? own.hue : [colour[0] / most, colour[1] / most, colour[2] / most];
  // The glitter's value (ornamentSettings.glitter.value): the colour's greatest part over the measure's, raised to
  // the power. The measure's own colour stands at 1 exactly; a colour with a listed hue is not weighed.
  // A colour darker than the measure (ornamentSettings.glitter.value.dark): a gentler power, and the flake's
  // white weighed with the lacquer, taken off each part and never under nothing, so that the dark ball keeps
  // its hue (decision (436), point 2).
  const V = ornamentSettings.glitter.value;
  let value = 1;
  let white = 0;
  if (finish === 'Glitter' && !own && flakeValueOn()) {
    const over = most / valueMeasure;
    if (Math.abs(over - 1) >= 1e-4) {
      value = pow(over, over < 1 ? V.dark.power : V.power);
      if (over < 1) white = V.dark.white * (1 - value);
    }
  }
  const part = (k: 0 | 1 | 2): number => {
    const weighed = L.gain * pow(hue[k], L.power) * value;
    return white > 0 ? Math.max(0, weighed - white) : weighed;
  };
  return [part(0), part(1), part(2)];
}

/** A ball's number is a whole number times this: the drawing takes the whole number back out of it. */
const AGE_STEP = 0.37;

/** The number a ball's pits, mottling, dust and press marks are laid by: its hang point's alone, so the same ball
 * of the same design wears the same marks at every frame, on every machine. No clock and no chance is in it. */
export function ageSeedOf(ball: { seed: number }): number {
  return (ball.seed % 997) * AGE_STEP;
}

/**
 * The share of a Mercury ball's face that its worn lacquer takes (the pixels inside 0.85 of its radius, were the
 * place turned to the lens): a number of the ball, between the least and the most of the settings, by the same
 * hash the drawing takes it by, step for step in single precision, from the whole number the ball was given.
 */
export function wornShareOf(ball: { seed: number }): number {
  const f = Math.fround;
  const fract = (v: number): number => f(v - Math.floor(v));
  const own = f((ball.seed % 997) * f(AGE_STEP));
  let x = fract(f(own * f(0.1031)));
  let y = fract(f(f(4.3) * f(0.103)));
  let z = fract(f(f(5.1) * f(0.0973)));
  const add = f(33.33);
  const d = f(f(f(x * f(y + add)) + f(y * f(x + add))) + f(z * f(z + add)));
  x = f(x + d);
  y = f(y + d);
  z = f(z + d);
  const [least, most] = ornamentSettings.mercury.bare.share;
  return least + (most - least) * fract(f(f(x + y) * z));
}

/** A drawn bulb as a ball is told of it: which mesh it is of, which bulb of that mesh, where it is and its half width. */
export interface ToldBulb {
  mesh: number;
  i: number;
  x: number;
  y: number;
  z: number;
  half: number;
}

/** The bulbs a ball mirrors as points: the nearest to its middle first, no more than `lights.most`, none farther
 * than `lights.reach` and none inside the ball; among equals the earlier mesh, then the earlier bulb. */
export function bulbsFor(centre: V3, radius: number, all: readonly ToldBulb[], most: number = bulbsMost()): { l: ToldBulb; far: number }[] {
  const G = ornamentSettings.lights;
  return all
    .map((l) => ({ l, far: Math.sqrt((l.x - centre[0]) * (l.x - centre[0]) + (l.y - centre[1]) * (l.y - centre[1]) + (l.z - centre[2]) * (l.z - centre[2])) }))
    .filter((q) => q.far <= G.reach && q.far > radius)
    .sort((p, q) => p.far - q.far || p.l.mesh - q.l.mesh || p.l.i - q.l.i)
    .slice(0, most);
}

/** The most bulbs a ball is told: the gleam's count while its word is on (ballGleam.most), the settings' own otherwise. */
export function bulbsMost(): number {
  return ballGleamOn() ? ornamentSettings.ballGleam.most : ornamentSettings.lights.most;
}

/** How many bulbs a ball's row holds: the most it is told (bulbsMost), and past those the Satin's own list of
 * points while that word is on (satin.points.most more). With the word off, the same as bulbsMost. */
export function bulbsRow(): number {
  return bulbsMost() + (ballGleamOn() && ornamentSettings.satin.points.on ? ornamentSettings.satin.points.most : 0);
}

/** The bulbs a Satin ball carries as points (satin.points): the nearest to its middle first, none farther than
 * `lights.reach` and none inside the ball, and each at least `apart` degrees, seen from the ball's middle, from
 * every one taken before it, so that two bulbs close together are one point and not a blot; no more than `most`.
 * Among equals the earlier mesh, then the earlier bulb. */
export function pointsFor(centre: V3, radius: number, all: readonly ToldBulb[], most: number = ornamentSettings.satin.points.most, apart: number = ornamentSettings.satin.points.apart): { l: ToldBulb; far: number }[] {
  const within = cos((apart * Math.PI) / 180);
  const taken: { l: ToldBulb; far: number; way: V3 }[] = [];
  for (const q of bulbsFor(centre, radius, all, all.length)) {
    const way: V3 = [(q.l.x - centre[0]) / q.far, (q.l.y - centre[1]) / q.far, (q.l.z - centre[2]) / q.far];
    if (taken.some((t) => t.way[0] * way[0] + t.way[1] * way[1] + t.way[2] * way[2] > within)) continue;
    taken.push({ l: q.l, far: q.far, way });
    if (taken.length >= most) break;
  }
  return taken.map(({ l, far }) => ({ l, far }));
}

/** The glass's own drawing, as text: what the tests read to see that no clock is in it. */
export function ballFragment(): string {
  return frag(bulbsMost(), ballGleamOn(), flakeHueOn(), bulbsRow(), capCuresDrawn(), hookGlintOn(), agedBrassOn(), capMetalOn(), nearPitsOn(), fineRoomOn(), ownTrialsOn(), ownCapOn());
}

/** What the ring's aged brass hands to the glass: nothing without the word agedbrass; its colour, its shares and the ring's place with it. */
export function agedBrassUniforms(): Record<string, { value: THREE.Vector4 | THREE.Vector3 }> {
  if (!agedBrassOn()) return {};
  const ring = crownRing();
  return {
    uAgedBrass: { value: new THREE.Vector4(agedBrass.colour[0], agedBrass.colour[1], agedBrass.colour[2], agedBrass.rough) },
    uAgedSoft: { value: new THREE.Vector3(agedBrass.soft, agedBrass.softKeeps, agedBrass.hollow) },
    uAgedRing: { value: new THREE.Vector3(ring[0], ring[1], ring[2]) },
    uAgedSides: { value: new THREE.Vector4(agedBrass.sides, agedBrass.blur, agedBrass.dies[0], agedBrass.dies[1]) },
  };
}

/** What the cap as metal hands to the glass: nothing when the word capmetal is taken off. */
export function capMetalUniforms(): Record<string, { value: THREE.Vector4 | THREE.Vector2 }> {
  if (!capMetalOn()) return {};
  return {
    uCapMetal: { value: new THREE.Vector4(capMetal.soft, capMetal.rough, capMetal.roundSoft, capMetal.roundRough) },
    uCapRound: { value: new THREE.Vector4(...capMetal.round) },
    uCapFar: { value: new THREE.Vector2(capMetal.far[0], capMetal.far[1]) },
  };
}

/** What the near pits hand to the glass: nothing without the word nearpits; their bounds, width, depth, cores and what a core keeps with it. */
export function nearPitsUniforms(): Record<string, { value: THREE.Vector4 | THREE.Vector3 | THREE.Vector2 }> {
  if (!nearPitsOn()) return {};
  return {
    uPitNear: { value: new THREE.Vector4(nearPits.from, nearPits.to, nearPits.grow, nearPits.pale) },
    uPitNearCore: { value: new THREE.Vector2(nearPits.small, nearPits.core) },
    uPitNearKeeps: { value: new THREE.Vector3(...nearPits.keeps) },
  };
}

/** The crown's slits, its bosses' turn and its grain as they are handed to the glass: the settings', or the cap as metal's under its word. */
export function capPressing(): { slit: number; turn: number; grain: number; cells: number } {
  const S = ornamentSettings;
  return capMetalOn()
    ? { slit: capMetal.slit, turn: capMetal.turn, grain: capMetal.grain, cells: capMetal.cells }
    : { slit: S.cap.tabs.slit, turn: S.cap.press.turn, grain: S.cap.press.grain, cells: S.cap.press.grainCells };
}

/** What the hook's glint hands to the glass: nothing without the word hookglint; its share and its blur with it. */
export function hookGlintUniforms(): Record<string, { value: THREE.Vector4 | THREE.Vector3 }> {
  if (!hookGlintOn()) return {};
  return {
    uHookGlint: { value: new THREE.Vector4(hookGlint.share, hookGlint.blur, hookGlint.soft, hookGlint.thin) },
    uHookLine: { value: new THREE.Vector3(hookGlint.rough, hookGlint.dies[0], hookGlint.dies[1]) },
  };
}

/** Which of the cap's cures the glass's text carries: the crown's dark and the loop's grey, both unless a hand switched one off (setCapCure). */
export function capCuresDrawn(): { crown: boolean; loop: boolean } {
  return { crown: capCureOn('capcrown'), loop: capCureOn('caploop') };
}

/** What the cap's cures hand to the glass: nothing with both switched off by hand; the crown's share of the pool is uMatte's. */
export function capCureUniforms(): Record<string, { value: THREE.Vector2 }> {
  const on = capCuresDrawn();
  if (!on.crown && !on.loop) return {};
  return { uCapCure: { value: new THREE.Vector2(on.crown ? capCures.crownDark : 0, on.loop ? capCures.loop.grey : 0) } };
}

/** The crown's share of the bulbs' pool on a ball with its own picture: the standing cap's raised share, or brass.ownPool with the cure switched off by hand. */
export function crownPool(): number {
  return capCureOn('capfir') ? capCures.firPool : ornamentSettings.brass.ownPool;
}

/** Where the glass's corners are put, as text: what the tests hold the shapes' sums against. */
export function ballVertex(): string {
  return VERT_BALL;
}

/** The level a ball is drawn at when its width takes this many pixels: 0 the nearest. */
export function levelFor(pixels: number): 0 | 1 | 2 {
  const L = ornamentSettings.levels;
  return pixels >= L.nearFrom ? 0 : pixels >= L.midFrom ? 1 : 2;
}

/** The crown as the shared picture's stand-in for the tree: a cone about the trunk. */
export interface Crown {
  /** The cone's point, metres over the floor. */
  height: number;
  /** How much wider the cone is a metre lower. */
  slope: number;
  /** Where the cone ends below. */
  low: number;
}

export interface BallsAsk {
  crown: Crown | null;
  /** Where the shared picture is taken, in the group's measure. */
  pictureAt: V3;
  space: RoomSpace;
  /** The pool of the bulbs on the tree the balls hang on (poolOf of src/world/lights/pool.ts); left out, no bulb lights cap or wire. */
  pool?: TreePool;
  /** A layer the balls' own pictures see besides the frame's: what stands on it the balls show and the lens does not (the door's studio). */
  studio?: number;
  /**
   * How far a drift tilts the Glitter's flakes on these balls (ornamentSettings.glitter.drift.tilt where it is left
   * out): the door names a lower one, since its studio is three lamps in a dim room and a drift that turns a place
   * off a lamp there falls dark.
   */
  glitterTilt?: number;
  /**
   * How far a flake of the Glitter leans from the glass on these balls, and how many halvings down its copy of the
   * room is read (ornamentSettings.glitter.lean and .copy where they are left out): the door names its own, the
   * first drawing's, since its dim studio shows between the lamps in a flake that leans as little as the room's.
   * Both are read in the Glitter's branch of the ball program alone.
   */
  glitterLean?: number;
  glitterCopy?: number;
}

/** What the last frame drew and what the pictures cost, for the study tool. */
export interface BallStats {
  /** Balls drawn at each level in the frame drawn last, the one with its own picture counted at the near level. */
  levels: [number, number, number];
  /** Balls that stood wholly outside that frame and were not drawn. */
  out: number;
  /** The ball that holds its own picture, or -1. */
  own: number;
  /** The width in pixels of a face of the own picture in the frame drawn last. */
  ownFaces: number;
  /** The width in pixels of a face of the shared picture the balls read in the frame drawn last. */
  sharedFaces: number;
  /** Pictures made whole since the build: the shared one and the own one. */
  taken: [number, number];
  /** Draws and triangles of the picture made whole last, each kind, all six faces, and the most draws one face took. */
  shared: { draws: number; triangles: number; mostFace: number };
  ownPicture: { draws: number; triangles: number; mostFace: number };
  /** What the pictures cost in the frame drawn last: faces taken, their draws and triangles. They are in the frame's own count. */
  frame: { faces: number; draws: number; triangles: number };
  /** Whether the balls were drawn in that frame: the live app waits for its first whole picture. */
  drawn: boolean;
  /** Bulbs the balls are told of, and the most one ball mirrors. */
  bulbs: [number, number];
  /** Bulbs in the pool that cap and wire read, and how many of them one place reads at this level (four, two or none). */
  pool: [number, number];
  /** Triangles of one ball with its hardware at each level. */
  perBall: [number, number, number];
  /** Draws of the balls themselves in the frame drawn last. */
  draws: number;
  /**
   * Whether the balls have been drawn by the frame's own camera since the scene's clock was last set (`setTime`,
   * which the scene calls once before every sample of a frame): true says the pictures and the lists a later draw
   * of this sample reads, the floor's second one, are this sample's own. False before that draw, and where the
   * live app still waits for its first whole picture.
   */
  pictured: boolean;
}

export interface RealBalls {
  group: THREE.Group;
  count: number;
  /** Every ball at its far level: what the scene's own count of triangles holds, as the tree's does. */
  triangles: number;
  meshes: number;
  setLevel(level: number): void;
  /** The scene's clock: the live app keeps a picture `picture.every` seconds of it. */
  setTime(seconds: number): void;
  /** True for a film frame or a still: its pictures are made anew, whole, at its own time. False: the live app. */
  setWhole(on: boolean): void;
  /**
   * Over in the frame the balls are first drawn as they will stand: with the picture every ball shares whole, and
   * with the widest ball's own where the view takes one (the live app takes a face a frame, six frames a picture,
   * the shared one first; a frame drawn whole takes both at once). Over as well when the balls are let go before
   * that. Null where there is no ball to draw.
   */
  firstDrawn: Promise<void> | null;
  /** The quality level the live app draws at (config levels: high, medium, low). */
  setQuality(level: string): void;
  /**
   * The width in pixels of a face of the own picture in the frames drawn whole from now on; null is the settings'
   * own (`picture.ownSize`). The film asks a wider one for a shot whose lens stands close before one ball, where a
   * square of the settings' picture would read in the frame. The live app's frames keep the settings' size whatever
   * was asked, so the page's balls cost what they cost.
   */
  setOwnFaces(faces: number | null): void;
  /** The bulbs that are drawn, as the scene draws them: where each is and the light it is drawn with are read from the meshes. */
  setBulbs(meshes: readonly THREE.InstancedMesh[]): void;
  /**
   * The scene's word for the length of a picture: called with true before each face of a picture is taken and with
   * false when it is taken. A scene that leaves a wall out of a frame for its lens (src/scenes/walls.ts) puts it
   * back for that length: the wall stands in the room all the same, and a ball turned to it mirrors it, not the
   * ground colour behind it. Null: nothing is told.
   */
  setPictureRoom(around: ((taking: boolean) => void) | null): void;
  setSpace(space: RoomSpace): void;
  /** Says the room has changed: both pictures are made anew at the next frame. */
  stale(): void;
  stats: BallStats;
  dispose(): void;
}

/** The width of a face of the own picture: what was asked for a frame drawn whole, the settings' own for every other. */
export function ownFacesFor(whole: boolean, asked: number | null): number {
  const own = ornamentSettings.picture.ownSize;
  return whole && asked !== null && Number.isInteger(asked) && asked > own ? asked : own;
}

/**
 * The width of a face of the shared picture: the settings' own for a film frame, a still, and the live app at every
 * level but those the settings name (picture.onceAt), where it is the smaller one (picture.lowSize).
 */
export function sharedFacesFor(whole: boolean, quality: string): number {
  const P = ornamentSettings.picture;
  return !whole && P.onceAt.includes(quality) ? P.lowSize : P.size;
}

/** What one picture of the room takes on the card, in bytes: six faces of four half floats a pixel, with their smaller copies. */
export function pictureBytes(faces: number): number {
  let pixels = 0;
  for (let s = faces; s >= 1; s = Math.floor(s / 2)) pixels += s * s;
  return pixels * 6 * 4 * 2;
}

// The six sides of the lens's picture as a solid, by its eight corners: corner x + 2 y + 4 z, each 0 or 1.
const SIGHT_SIDES: readonly (readonly [number, number, number, number])[] = [[0, 2, 6, 4], [1, 3, 7, 5], [0, 1, 5, 4], [2, 3, 7, 6], [0, 1, 3, 2], [4, 5, 7, 6]];
const sightBack = new THREE.Matrix4();
const sightCorner = new THREE.Vector3();
const sightCorners = new Float64Array(24);

/**
 * How far a place stands outside the lens's picture taken as one solid, in metres; 0 inside it. sight: the lens's
 * projection times the inverse of its place, as the picture's sides are read from it. A thing near the lens can
 * stand past a corner of the picture and yet inside each of its sides taken alone: the way here is the way to the
 * nearest place of the solid, on a side, an edge or a corner of it.
 */
export function outsideSight(sight: THREE.Matrix4, at: THREE.Vector3): number {
  sightBack.copy(sight).invert();
  const c = sightCorners;
  let mx = 0;
  let my = 0;
  let mz = 0;
  for (let k = 0; k < 8; k += 1) {
    sightCorner.set(k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1).applyMatrix4(sightBack);
    c[k * 3] = sightCorner.x;
    c[k * 3 + 1] = sightCorner.y;
    c[k * 3 + 2] = sightCorner.z;
    mx += sightCorner.x / 8;
    my += sightCorner.y / 8;
    mz += sightCorner.z / 8;
  }
  let inside = true;
  let least = Infinity;
  for (const side of SIGHT_SIDES) {
    const a = side[0] * 3;
    const b = side[1] * 3;
    const d = side[3] * 3;
    // The side's own way out of the solid, of length 1.
    const ux = c[b]! - c[a]!;
    const uy = c[b + 1]! - c[a + 1]!;
    const uz = c[b + 2]! - c[a + 2]!;
    const vx = c[d]! - c[a]!;
    const vy = c[d + 1]! - c[a + 1]!;
    const vz = c[d + 2]! - c[a + 2]!;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const long = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    const turn = (mx - c[a]!) * nx + (my - c[a + 1]!) * ny + (mz - c[a + 2]!) * nz > 0 ? -1 / long : 1 / long;
    nx *= turn;
    ny *= turn;
    nz *= turn;
    const out = (at.x - c[a]!) * nx + (at.y - c[a + 1]!) * ny + (at.z - c[a + 2]!) * nz;
    if (out > 0) inside = false;
    // The place set down on the side's plane: within the side's four edges the way to the side is the way to its plane.
    const px = at.x - out * nx;
    const py = at.y - out * ny;
    const pz = at.z - out * nz;
    let within = 0;
    let edge = Infinity;
    for (let k = 0; k < 4; k += 1) {
      const from = side[k]! * 3;
      const to = side[(k + 1) % 4]! * 3;
      const ex = c[to]! - c[from]!;
      const ey = c[to + 1]! - c[from + 1]!;
      const ez = c[to + 2]! - c[from + 2]!;
      const qx = px - c[from]!;
      const qy = py - c[from + 1]!;
      const qz = pz - c[from + 2]!;
      within += (ey * qz - ez * qy) * nx + (ez * qx - ex * qz) * ny + (ex * qy - ey * qx) * nz >= 0 ? 1 : -1;
      const along = Math.min(1, Math.max(0, ((at.x - c[from]!) * ex + (at.y - c[from + 1]!) * ey + (at.z - c[from + 2]!) * ez) / Math.max(ex * ex + ey * ey + ez * ez, 1e-12)));
      const fx = at.x - c[from]! - ex * along;
      const fy = at.y - c[from + 1]! - ey * along;
      const fz = at.z - c[from + 2]! - ez * along;
      edge = Math.min(edge, Math.sqrt(fx * fx + fy * fy + fz * fz));
    }
    least = Math.min(least, Math.abs(within) === 4 ? Math.abs(out) : edge);
  }
  return inside ? 0 : least;
}

// The ball asked as the owner of the own picture (askOwner): the hang point it hangs at, or null for none asked.
let askedOwner: number | null = null;
// Whether the owner must have glass in the frame (ownerInFrameOnly). Off unless it is asked.
let inFrameOnly = false;

/**
 * The door for the film at the owner's loop. The film names the ball a shot means by the hang point it hangs at
 * (`Ornament.at`, which a placed ball carries as its `seed`), once for each frame, and that ball takes the picture
 * of its own on that frame whatever the rule would say: in the frame or out of it, wide or narrow. Null asks none,
 * and so does a hang point at which no ball of the scene hangs: the owner is then the widest ball in sight that is
 * wide enough, as it was before there was a door. It is a matter of the one frame: nothing is kept of the frames
 * drawn before. The live app's levels that take no own picture still take none.
 */
export function askOwner(at: number | null): void {
  askedOwner = at;
}

/**
 * A second rule for the owner where none is asked, off unless this is called with true: a ball none of whose glass
 * is in the frame is never the owner (outsideSight), and the picture goes to the widest ball that shows. Without it
 * a ball beside the lens, past a corner of the frame, keeps the picture though nobody sees it. With it the owner
 * changes on the frame that ball leaves, and the two balls' pictures change with it in view: so it stays off until
 * every shot and the visitor's page are proved against that.
 */
export function ownerInFrameOnly(on: boolean): void {
  inFrameOnly = on;
}

/** How many times a picture of this width halves down to one pixel. */
function halvings(size: number): number {
  let n = 0;
  for (let s = size; s > 1; s = Math.floor(s / 2)) n += 1;
  return n;
}

const ROW = 64;
const WIDE = 6;

/**
 * A ribbed ball's lobe at a place of the unit ball (y up, the turn round it measured as the ball is turned, from x
 * toward -z): how far the glass lies inside the round there, and the slope of that round the ball and up it, each
 * a share of the radius. is: how deep a crease lies at the waist, and the share of a lobe's half width that is a
 * plain round. From crest to crease the glass falls as a square does, then turns over to lie level in the crease.
 */
/** Today's ribs, as text: lobes that run to the very top and foot. Not one letter of it is changed by the run-out. */
const RIBS_WHOLE_GLSL = /* glsl */ `
vec3 ribLobe(vec3 unit, float count, vec2 is) {
  float waist = sqrt(max(1.0 - unit.y * unit.y, 0.0));
  // At the very top and foot there is no turn to read: any stands for it, since the lobes are nothing there.
  float t = waist > 1e-6 ? fract(atan(-unit.z, unit.x) * count / 6.2831853) - 0.5 : 0.0;
  float s = 2.0 * abs(t);
  float fall = s < is.y ? s * s : is.y * is.y + is.y * (1.0 - is.y) - is.y * (1.0 - s) * (1.0 - s) / (1.0 - is.y);
  float slope = s < is.y ? 2.0 * s : 2.0 * is.y * (1.0 - s) / (1.0 - is.y);
  float deep = is.x * waist;
  // Inside the round by deep * fall / is.y. Round the ball the turn's own length is the waist; up the ball the
  // creases grow shallow as the waist narrows.
  return vec3(deep * fall / is.y, is.x * slope * sign(t) * count / (3.14159265 * is.y), -is.x * unit.y * fall / is.y);
}
`;

/**
 * The ribs with a run-out toward the cap, as the quilting has one toward both ends: the same sums, with the share
 * kept. The height is read with its sign, so under the middle the share kept is one: the foot keeps its point.
 */
const RIBS_ENDS_GLSL = /* glsl */ `
uniform vec2 uRibsEnds; // the two heights between which the lobes run out toward the cap
vec3 ribLobe(vec3 unit, float count, vec2 is) {
  float waist = sqrt(max(1.0 - unit.y * unit.y, 0.0));
  // At the very top and foot there is no turn to read: any stands for it, since the lobes are nothing there.
  float t = waist > 1e-6 ? fract(atan(-unit.z, unit.x) * count / 6.2831853) - 0.5 : 0.0;
  float s = 2.0 * abs(t);
  float fall = s < is.y ? s * s : is.y * is.y + is.y * (1.0 - is.y) - is.y * (1.0 - s) * (1.0 - s) / (1.0 - is.y);
  float slope = s < is.y ? 2.0 * s : 2.0 * is.y * (1.0 - s) / (1.0 - is.y);
  float w = clamp((unit.y - uRibsEnds.x) / (uRibsEnds.y - uRibsEnds.x), 0.0, 1.0);
  float keeps = 1.0 - w * w * (3.0 - 2.0 * w);
  float fades = -6.0 * w * (1.0 - w) / (uRibsEnds.y - uRibsEnds.x) * waist;
  float deep = is.x * waist * keeps;
  return vec3(deep * fall / is.y, is.x * keeps * slope * sign(t) * count / (3.14159265 * is.y), is.x * (waist * fades - unit.y * keeps) * fall / is.y);
}
`;

/**
 * The ribs' own text and the numbers handed with it, by the two heights of ornamentSettings.ribs.ends. Left out:
 * today's text to the letter and nothing handed, so the drawing is today's. Given: the text with the run-out and
 * its two heights. The two go together, so the text never asks for a number that is not handed.
 */
export function ribsOwn(ends?: readonly [number, number]): { text: string; uniforms: Record<string, { value: THREE.Vector2 }> } {
  if (!ends) return { text: RIBS_WHOLE_GLSL, uniforms: {} };
  return { text: RIBS_ENDS_GLSL, uniforms: { uRibsEnds: { value: new THREE.Vector2(ends[0], ends[1]) } } };
}

const RIBS_GLSL = ribsOwn(ornamentSettings.ribs.ends).text;

/**
 * A quilted ball's face at a place of the unit ball: how far the glass lies inside the round there, and the slope
 * of that round the ball and up it, as ribLobe tells them. is: how deep a furrow lies at the waist, and the two
 * heights between which the quilting runs out toward cap and foot. The diamonds are the squares of a grid laid
 * cornerwise on the ball's own map, the one map on which a square is a square at every height.
 */
const QUILT_GLSL = /* glsl */ `
vec3 quiltFace(vec3 unit, float count, vec3 is) {
  float y = clamp(unit.y, -0.9999, 0.9999);
  float waist = sqrt(1.0 - y * y);
  float per = count / 6.2831853;
  float u = atan(-unit.z, unit.x) * per;
  float v = 0.5 * log((1.0 + y) / (1.0 - y)) * per;
  float x = 2.0 * fract(u + v) - 1.0;
  float z = 2.0 * fract(u - v) - 1.0;
  bool first = abs(x) >= abs(z);
  float m = first ? abs(x) : abs(z);
  float w = clamp((abs(y) - is.y) / (is.z - is.y), 0.0, 1.0);
  float keeps = 1.0 - w * w * (3.0 - 2.0 * w);
  float fades = -6.0 * w * (1.0 - w) / (is.z - is.y) * sign(y) * waist;
  float round = 2.0 * per * (first ? sign(x) : sign(z));
  float up = 2.0 * per * (first ? sign(x) : -sign(z));
  return vec3(is.x * waist * keeps * m, is.x * keeps * round, is.x * (keeps * up + (waist * fades - y * keeps) * m));
}
`;

/**
 * A drop's outline at a height of the ball it is made of (y: 1 the top, 0 the widest place, -1 the foot). is: half
 * its greatest width, how far over its middle its widest place lies (under it: negative), the share of the
 * shoulder over which the glass turns in, and its half width at its top; all in half heights of the drop. Gives
 * how far out the glass is and how high over the drop's middle, and the way it faces there, out and up.
 */
const DROP_GLSL = /* glsl */ `
vec4 dropOutline(float y, vec4 is) {
  if (y <= 0.0) {
    // The foot: the ball's own lower half, as wide as the drop and as deep as the drop is under its widest place.
    float deep = 1.0 + is.y;
    float waist = sqrt(max(1.0 - y * y, 0.0));
    return vec4(is.x * waist, is.y + deep * y, normalize(vec2(waist / is.x, y / deep)));
  }
  // The shoulder and the neck: upright at the widest place, turning in over the first share of the height (the
  // slope grows as a smooth step does), then straight to the top.
  float tall = 1.0 - is.y;
  float x = min(y / is.z, 1.0);
  float run = -1.0 / (1.0 - 0.5 * is.z);
  float fallen = y < is.z ? is.z * x * x * x * (1.0 - 0.5 * x) : 0.5 * is.z + (y - is.z);
  float slope = run * x * x * (3.0 - 2.0 * x);
  float reach = is.x - is.w;
  return vec4(is.w + reach * (1.0 + run * fallen), is.y + tall * y, normalize(vec2(1.0, -reach * slope / tall)));
}
`;

const VERT_HEAD = /* glsl */ `
uniform sampler2D tBalls;
uniform sampler2D tList;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vField;
varying vec3 vLacquer;
varying vec3 vWhat;
varying vec3 vLocal;
varying float vId;
varying vec4 vShape; // the ball's own upright in the world, and its shape: how many ribs it wears, minus how many diamonds round, 0 for a smooth ball
int ballId() {
  return int(texelFetch(tList, ivec2(gl_InstanceID % ${ROW}, gl_InstanceID / ${ROW}), 0).r + 0.5);
}
`;

const VERT_BALL = /* glsl */ `
${VERT_HEAD}
attribute vec3 capPos;
attribute vec3 capPlain;
attribute vec3 normalPlain;
attribute float mat;
uniform vec4 uRibs; // how deep a crease lies, the share of a lobe that is a plain round, and the pixels of a lobe drawn smooth and in full
uniform float uRibsIn; // 1 where this level's corners are enough to draw the lobes in, else 0
uniform vec3 uQuilt; // how deep a furrow lies, and the two heights between which the quilting runs out
uniform float uQuiltIn; // 1 where this level's corners are enough to draw the diamonds in, else 0
uniform vec4 uDrop; // a drop's outline: half its greatest width and where its widest place lies over its middle, in half heights; the share of its shoulder over which it turns; its top's half width, in cap radii
${RIBS_GLSL}
${QUILT_GLSL}
${DROP_GLSL}
void main() {
  int id = ballId();
  vec4 a = texelFetch(tBalls, ivec2(0, id), 0);
  vec4 b = texelFetch(tBalls, ivec2(1, id), 0);
  vec4 c = texelFetch(tBalls, ivec2(2, id), 0);
  float plain = texelFetch(tBalls, ivec2(4, id), 0).w;
  float shape = texelFetch(tBalls, ivec2(5, id), 0).w;
  vec3 cp = mix(capPos, capPlain, plain);
  vec3 n = mix(normal, normalPlain, plain);
  // A ribbed ball's glass is drawn in by its lobes, a quilted one's by its diamonds: crests and points stay on the round.
  bool drop = shape > ${SHAPE_DROP - 0.5};
  float drawnIn = 1.0;
  if (mat < 0.5 && shape > 0.5 && !drop) drawnIn = 1.0 - uRibsIn * ribLobe(position, shape, uRibs.xy).x;
  if (mat < 0.5 && shape < -0.5) drawnIn = 1.0 - uQuiltIn * quiltFace(position, -shape, uQuilt).x;
  // Where the corner is on the glass, in radii of the ball from its middle: its own place on a ball.
  vec3 q = position;
  // A drop is the ball's own corners, each ring moved to the drop's outline; the ball's radius is half the drop's
  // height. The neck's corners stand in the cap and keep their place.
  if (mat < 0.5 && drop && dot(capPos, capPos) < 1e-12) {
    vec4 o = dropOutline(position.y, vec4(uDrop.xyz, uDrop.w * c.x / a.w));
    float waist = sqrt(max(1.0 - position.y * position.y, 0.0));
    vec2 round = waist > 1e-6 ? position.xz / waist : vec2(0.0);
    q = vec3(round.x * o.x, o.y, round.y * o.x);
    n = normalize(vec3(round.x * o.z, o.w, round.y * o.z));
  }
  vec3 p = q * (a.w * drawnIn) + cp * c.x;
  // The ball is turned about its own upright so that its loop stands across its hook.
  vec3 local = a.xyz + vec3(c.y * p.x - c.z * p.z, p.y, c.z * p.x + c.y * p.z);
  vec3 turned = vec3(c.y * n.x - c.z * n.z, n.y, c.z * n.x + c.y * n.z);
  vec4 world = modelMatrix * vec4(local, 1.0);
  vWorld = world.xyz;
  vNormal = mat3(modelMatrix) * turned;
  vField = mat < 0.5 ? q + cp * (c.x / a.w) : cp;
  vLacquer = b.rgb;
  // The sheet of a plain cup is told apart from the crown's (1.25 for 1): it alone wears M1's scratches and scuff.
  // The loop's wire over a plain cup is told the same way (2.25 for 2): it is of the cup's brass.
  vWhat = vec3(mat > 0.5 && mat < 2.5 ? mat + 0.25 * plain : mat, c.w, b.w);
  vLocal = local;
  vId = float(id);
  // A drop wears neither ribs nor diamonds: the glass's own drawing reads it as smooth.
  vShape = vec4(normalize(mat3(modelMatrix) * vec3(0.0, 1.0, 0.0)), drop ? 0.0 : shape);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const VERT_HOOK = /* glsl */ `
${VERT_HEAD}
attribute vec4 wire;
uniform vec2 uWire;
uniform vec3 uTwist;
void main() {
  int id = ballId();
  vec4 b = texelFetch(tBalls, ivec2(1, id), 0);
  vec4 c = texelFetch(tBalls, ivec2(2, id), 0);
  vec4 f = texelFetch(tBalls, ivec2(3, id), 0);
  vec3 along = texelFetch(tBalls, ivec2(4, id), 0).xyz;
  vec3 across = texelFetch(tBalls, ivec2(5, id), 0).xyz;
  vec3 side = cross(across, along);
  // The shank's true length is added to the line, and the pair goes on twisting along it.
  float turn = wire.z + position.z * (f.w - uTwist.y - uTwist.z) * uTwist.x;
  vec3 out1 = side * wire.x + along * wire.y;
  vec3 strand = cos(turn) * out1 + sin(turn) * across;
  vec3 round = cos(wire.w) * out1 + sin(wire.w) * across;
  vec3 local = f.xyz + side * position.x + along * (position.y + position.z * f.w) + strand * uWire.x + round * uWire.y;
  vec4 world = modelMatrix * vec4(local, 1.0);
  vWorld = world.xyz;
  vNormal = mat3(modelMatrix) * round;
  vField = position;
  vLacquer = b.rgb;
  // 3: the hook's own wire, which is steel; the loop's wire (2) is brass.
  vWhat = vec3(3.0, c.w, b.w);
  vLocal = local;
  vId = float(id);
  vShape = vec4(0.0);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/**
 * Three trials for the ball with a picture of its own, set beside the approved mirror ball M2 (the lead's decision
 * (1142), point 6). Each is a word of the address's look and is off unless that word is there by name: the word
 * all names none of them, and with none named the glass's text is the same to the letter. Each touches the ball
 * that reads its own picture and no other. A number may follow a word (owngold:0.5); without one it takes its own.
 * gold (owngold): how many times over the lacquer colours what the mirror gives back (1: as it is). The film's
 * ball is a Champagne mirror, whose lacquer is pale and takes little of a fir's green away; and a share of the
 * colour of what is read is drawn to its brightness first where it is green (OWN_GOLD_DRAW), so that a fir reads
 * as fir in gilt glass. lamps
 * (ownlamps): the lit bulbs near the ball are drawn into its mirror as points, each this share of the bulb's own
 * width, through the fir that covers them in the picture. fire (ownfire): where the mirror begins to bend
 * a bright thing down, at half of this number; under it nothing changes, over it the brightness is bent toward the number
 * with its colour kept, and the mirror's way of showing a bright thing paler is left out, so that a fire keeps the
 * colour of fire and burns out only at its heart.
 */
export interface OwnTrials { gold: number; lamps: number; fire: number }
export const OWN_TRIALS: Readonly<OwnTrials> = { gold: 3, lamps: 0.25, fire: 1 };
/** How much of a logarithm's growth the word ownfire leaves a bright thing past its bend. */
export const OWN_FIRE_HEART = 0.25;
/** How bright the glow about a point of the word ownlamps is, against the point. */
export const OWN_LAMP_GLOW = 0.3;
/** The share of the colour of what the mirror reads that the word owngold draws to its brightness. */
export const OWN_GOLD_DRAW = 0.6;
const NO_OWN_TRIALS: Readonly<OwnTrials> = { gold: 0, lamps: 0, fire: 0 };

/** The trials an address asks for: each word of its look by name, with its number if one follows it. */
export function ownTrialsFromAddress(search: string): OwnTrials {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  const of = (word: 'gold' | 'lamps' | 'fire'): number => {
    const found = names.map((name) => new RegExp(`^own${word}(?::(\\d+(?:\\.\\d+)?))?$`).exec(name)).find((f) => f !== null);
    if (!found) return 0;
    return found[1] === undefined ? OWN_TRIALS[word] : Math.max(0, Number(found[1]));
  };
  return { gold: of('gold'), lamps: of('lamps'), fire: of('fire') };
}

// The trials asked by a call (setOwnTrials); null: the address decides.
let ownTrialsAsked: OwnTrials | null = null;

/** Asks the trials by a call, as a test does; null gives the word back to the address. */
export function setOwnTrials(trials: OwnTrials | null): void {
  ownTrialsAsked = trials;
}

/** The trials that are on: 0 for one that is off. */
export function ownTrialsOn(): OwnTrials {
  return ownTrialsAsked ?? ownTrialsFromAddress(lookSearch());
}

/**
 * An upper end for the word ownlamps (the lead's decision (1174), A.3): the word owncap of the address's look. It
 * is off unless it is there by name, the word all does not name it, and without the word ownlamps it writes
 * nothing. With it the points' light, summed, is bent as the word ownfire bends a bright thing: under half of the
 * number nothing changes; over it the brightest of the three colours is bent toward the number and the colour is
 * kept, so that a lamp close to the glass, or several lamps in one place, do not burn to a white core. A number
 * may follow the word (owncap:0.6); without one it takes OWN_LAMPS_CAP.
 */
export const OWN_LAMPS_CAP = 1;

/** The upper end an address asks for the points of the word ownlamps: 0 for none. */
export function ownCapFromAddress(search: string): number {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  const found = names.map((name) => /^owncap(?::(\d+(?:\.\d+)?))?$/.exec(name)).find((f) => f !== null);
  if (!found) return 0;
  return found[1] === undefined ? OWN_LAMPS_CAP : Math.max(0, Number(found[1]));
}

// The upper end asked by a call (setOwnCap); null: the address decides.
let ownCapAsked: number | null = null;

/** Asks the upper end by a call, as a test does; null gives the word back to the address. */
export function setOwnCap(cap: number | null): void {
  ownCapAsked = cap;
}

/** The upper end that is on: 0 for none. */
export function ownCapOn(): number {
  return ownCapAsked ?? ownCapFromAddress(lookSearch());
}

/** A number as the drawing's text takes it: never a whole number without its point. */
const glsl = (x: number): string => (Number.isInteger(x) ? x.toFixed(1) : String(x));

const frag = (most: number, gleam: boolean, pale: boolean, places: number = most, cures: { crown: boolean; loop: boolean } = { crown: false, loop: false }, glint: boolean = false, aged: boolean = false, capm: boolean = false, nearp: boolean = false, finep: boolean = false, trial: Readonly<OwnTrials> = NO_OWN_TRIALS, lampCap: number = 0): string => /* glsl */ `
uniform samplerCube tRoom;
${finep ? `uniform samplerCube tRoomFine; // the word fineroom: the shared picture taken a second time, finer
uniform float uFineMore;      // how many halvings finer it is than the shared one; 0: this frame has none
bool readFine = false;        // true while a mirror's own sharp read is under way
` : ''}uniform float uOwn;
uniform mat4 uToBox;
uniform mat3 uFromBox;
uniform vec3 uBoxMin;
uniform vec3 uBoxMax;
uniform vec3 uTakenAt;
uniform mat4 uToTree;
uniform vec3 uCone;
uniform vec4 uCrown;
uniform float uLods;
uniform float uGlass;
uniform vec2 uWave;
uniform vec3 uPits;
uniform vec4 uPitRag;
uniform vec4 uPitLaw;
uniform vec4 uPitForm;
uniform vec4 uPitFields;
uniform vec4 uPitLay;
uniform vec3 uPitPale;
uniform vec4 uPitCore;
uniform vec2 uPitFar;
uniform vec3 uPitKeeps;
${nearp ? `// The pits, near (the word nearpits): the cells a pixel spans under which a pit is wholly near and from which on it
// is as it was, how much wider it is drawn and how deep a small one is; the cores' shares; what a core keeps.
uniform vec4 uPitNear;
uniform vec2 uPitNearCore;
uniform vec3 uPitNearKeeps;
` : ''}uniform vec4 uOldPits;
uniform float uOldPitShare;
uniform vec3 uMottle;
uniform vec4 uDust;
uniform vec2 uDustAt;
uniform vec4 uHair;
uniform vec3 uHairIs;
uniform vec3 uRim;
uniform vec3 uOldMilk;   // the finish Mercury: the share of the mirrored room read soft, the halvings of the copy it is read from, the veil of soft light in white
uniform vec3 uOldWorn;   // its thin places: cells to the radius, what they take of the mirror, what they give of the soft light
uniform vec3 uOldCells;  // its spots at three widths: cells to the radius
uniform vec3 uOldShare;  // the share of cells that hold one, each width
uniform vec3 uOldSize;   // a spot's half width in its cell, each width
uniform vec2 uOldGone;   // what a spot gives of the lacquer in the soft light, and how many times over the lacquer colours it
uniform vec3 uOldThin;   // a light lacquer lies thin: the lacquer's brightness from which and to which, and the share of white it then lets through
uniform vec3 uOldDeep;   // a deep lacquer lies thick: how many times over it colours, what it keeps, the share of the veil it has
uniform vec3 uOldWall;   // the wall of clear glass round the silvering: the facing it begins at, how soft its edge, what it gives of the lacquer in the soft light
uniform vec2 uOldEdge;   // the flaking along the silvering's edge: how far inside it reaches (in facing), how thick the spots stand there
uniform vec4 uOldBare;   // its worn lacquer: the least and the most share of a ball's face it takes, the share of the soft copy the bare silver gives, how far its edge is torn (in its own half width)
uniform vec4 uOldBareIs; // the cells of the tearing to the radius, how soft the edge, and how low and how high on the ball its middle lies (-1 the foot, 1 the top)
uniform vec4 uOldSilver; // the grey of the bare silver, and how far the clouds push a fleck about in its cell
uniform vec4 uOldIsles;  // the fine flakes along its edge: cells to the radius, share at the edge, half width in the cell, how far from the edge they reach (in the place's half width)
uniform vec4 uOldLeft;   // the islands of lacquer left in it: cells to the radius, the share of cells that hold one, half width in the cell; and the share of a ball's wear that is its one place
uniform vec4 uOldLesser; // the lesser patches: the cells of their cloud to the radius, the height the cloud must stand over on a ball not worn and on the most worn, how far the tearing clouds move their edge
uniform vec4 uOldFleck;  // the flecks at two widths: cells to the radius and share on the most worn ball, of the wider and of the finer
uniform vec4 uOldTarnish; // the tarnish: how far inside its edge the silver is whole (in the place's half width), how dark it is at the edge, how deep its grain, and how bright the lacquer left in it
uniform vec4 uOldGrain;  // the cells of the grain and of the slow blotches to the radius, how much of the edge's tarnish a blotch has, and the grain's mean over a face
uniform vec3 uOldWarm;   // the colour the tarnish turns the silver
uniform vec3 uOldTears;  // how much of the tearing each of its three clouds is, the widest first
uniform vec3 uOldRagged; // how far the middle spots' clouds push the parts of a wider fleck, of a finer fleck and of a flake about (in the cell)
uniform vec4 uOldChips;  // the chips of the lacquer: cells to the radius, share, half width, what they give of the uncoloured mirror
uniform vec3 uOldRim;    // its rim, as uRim
uniform vec4 uSatin;
uniform vec3 uSatinIs;
uniform vec4 uGlitter;   // the flakes: the cells to the ball's radius at the finest, the fewest pixels across a cell, how far a flake leans (radians), how many times the cells may double in width
uniform vec4 uGlitterIs; // the halvings of the copy of the room a flake reads, the bell a bulb is in a flake (radians), the cells of the slow cloud to the radius, how much the cloud takes of the flakes at most
uniform vec4 uGlitterDrift; // the drifts the flakes lie in: how many lie across the ball's radius, and how far a drift tilts its flakes (radians, about); how far the flakes one sees at the very edge are turned to the lens; how much of a lit bulb's light a flake gives back uncoloured
uniform vec4 uGlitterRim; // how far the glass is turned from the lens (1 less the cosine) where the flakes begin to run into their gleam, and where they all have; where they begin to stand in one another's way, and what they keep of their light at the very edge
uniform vec2 uGlitterLoose; // the share of the flakes that lie loose, and how many times as far as the rest they lean
uniform vec4 uGlitterHue; // the hue a flake lays on the light it gives back, over the lacquer's; the share of the flakes' light that the drawn flakes carry
uniform vec4 uGlitterOf; // the share of its light a flake gives back, how much of that uncoloured, the share of the room's soft light the lacquer under the flakes gives, how far one flake's brightness stands from another's
uniform vec3 uBrass;
uniform vec4 uBrassIs;
uniform vec4 uTabs;     // the crown's tabs: how many round, the height of their tips, the height their slits end at, the height over which a tab narrows to its point
uniform vec4 uTabsIs;   // a slit's half width, a point's half width, how flat a tab lies, what a cut narrower than a pixel takes
uniform vec4 uPress;    // the pressing of a tab: how far its bosses turn the sheet, what the field loses, how far the grain turns it, pebbles to the radius
uniform float uLoopKeeps; // what the crown's loop keeps of the brass${cures.crown || cures.loop ? `
uniform vec2 uCapCure; // the standing cap's cures: the dark of the crown's field, the grey of its wire` : ''}${glint ? `
uniform vec4 uHookGlint; // the hook's glint (the word hookglint): its share of the steel's soft light, its blur in steps under the softest; what the wide steel keeps of its soft share, what the thin wire's soft light keeps
uniform vec3 uHookLine; // what the steel's mirror keeps of its roughness; the turns between which the broad glint dies out` : ''}${aged ? `
uniform vec4 uAgedBrass; // the ring's aged brass (the word agedbrass): its colour as a mirror; what its mirror keeps of its roughness where the wire stands wide
uniform vec3 uAgedSoft;  // the least share of its light that is the room's soft light, what it gives of that, what its inner side keeps of it
uniform vec3 uAgedRing;  // the crown's ring in cap radii: its middle's height over the ball's top, its radius, its wire's
uniform vec4 uAgedSides; // the share of its soft light that is the mirrored ray's; how many halvings sharper than the broadest; the turns between which it dies` : ''}
${capm ? `uniform vec4 uCapMetal; // the cap as metal (the word capmetal): the sheet's soft share and its roughness; the same two on the round of its top
uniform vec4 uCapRound; // how far the sheet faces up where the round's smoother metal begins, is full, ends and is gone
uniform vec2 uCapFar;   // the breadths of a pixel in cap radii between which the round's smoother metal dies out
` : ''}uniform vec4 uDull;
uniform vec3 uCup;      // the plain cup's own brass: what it keeps of each colour of light
uniform vec4 uCupIs;    // how rough it is, the share of its light that is the room's soft light, how much darker its dark patches are, what the soft light keeps
uniform vec3 uMatte;    // the crown's matte sheet: the sine and the cosine of how far its four side reads lean from the way it faces, and the share of the pool it takes on a ball with its own picture
uniform vec4 uScratch;
uniform vec4 uScratchIs;
uniform vec4 uScuff;
uniform vec4 uScuffIs;
uniform vec4 uSteel;
uniform vec3 uSteelIs;
uniform vec2 uThin;
uniform sampler2D tLights;
uniform vec3 uLights;
uniform vec3 uPoolMetal; // of a bulb's light: the share the sheet takes whatever way it faces, the share a wire takes, the share both take of the far light
${BULB_POOL_GLSL}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vField;
varying vec3 vLacquer;
varying vec3 vWhat;
varying vec3 vLocal;
varying float vId;
varying vec4 vShape;
uniform vec4 uRibs;
uniform vec3 uQuilt;
uniform vec2 uQuiltFine; // the pixels of a diamond drawn smooth and in full
${RIBS_GLSL}
${QUILT_GLSL}

float hash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

// One speck in a cell of a grid, or none: 1 at its middle, 0 outside it.
float speck(vec3 p, float share, float size, float seed) {
  vec3 cell = floor(p);
  if (hash3(cell + seed) > share) return 0.0;
  vec3 at = 0.25 + 0.5 * vec3(hash3(cell + seed + 1.7), hash3(cell + seed + 5.3), hash3(cell + seed + 9.1));
  float wide = size * (0.4 + 0.6 * hash3(cell + seed + 2.9));
  return 1.0 - smoothstep(wide * 0.6, wide, length(fract(p) - at));
}

// Dust on a flat sheet: single specks, each anywhere in its own cell of a grid and of its own size, so that no
// row and no pair shows; the nine cells round a place are asked, since a speck may lie over its cell's edge.
float dustSpecks(vec2 p, float share, float size, float seed) {
  if (share <= 0.0) return 0.0;
  vec2 cell = floor(p);
  float most = 0.0;
  for (int j = -1; j <= 1; j += 1) {
    for (int i = -1; i <= 1; i += 1) {
      vec2 c = cell + vec2(float(i), float(j));
      if (hash3(vec3(c, seed)) > share) continue;
      vec2 at = c + vec2(hash3(vec3(c, seed + 1.7)), hash3(vec3(c, seed + 5.3)));
      float lot = hash3(vec3(c, seed + 2.9));
      float wide = size * (0.3 + 0.7 * lot * lot);
      most = max(most, 1.0 - smoothstep(wide * 0.5, wide, length(p - at)));
    }
  }
  return most;
}

// A few short hairs on the same sheet: each a straight line of its own length lying its own way.
float dustHairs(vec2 p, float share, vec3 form, float seed) {
  if (share <= 0.0) return 0.0;
  vec2 cell = floor(p);
  float most = 0.0;
  for (int j = -1; j <= 1; j += 1) {
    for (int i = -1; i <= 1; i += 1) {
      vec2 c = cell + vec2(float(i), float(j));
      if (hash3(vec3(c, seed)) > share) continue;
      vec2 at = c + vec2(hash3(vec3(c, seed + 1.3)), hash3(vec3(c, seed + 6.1)));
      vec2 way = normalize(vec2(hash3(vec3(c, seed + 3.3)), hash3(vec3(c, seed + 7.7))) * 2.0 - 1.0 + vec2(1e-4, 0.0));
      float reach = mix(form.x, form.y, hash3(vec3(c, seed + 4.1)));
      vec2 q = p - at;
      float off = length(q - way * clamp(dot(q, way), -reach, reach));
      most = max(most, 1.0 - smoothstep(form.z * 0.5, form.z, off));
    }
  }
  return most;
}

// A slow cloud from 0 to 1: the grid's own numbers, run softly into each other.
float cloud(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash3(i), hash3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y);
  float b = mix(mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y);
  return mix(a, b, f.z);
}

// One pit of a new mirror's silvering in a cell of a grid, or none: how deep it is here, 1 in a large pit's core,
// 0 outside it. away is the way out of the ball at this place, fine the cells one pixel spans, own the ball's
// number. A pit lies on the glass: only how far across the glass a place stands from the pit's middle is asked,
// and a pit whose middle the glass passes by further than uPitLaw.w is not there at all (the last uPitCore.w of
// that is its edge), so a pit is not a paler cut of itself. Its width is its own (uPits.z at the most, uPitLaw.x
// of that at the least, most of them small: uPitLaw.y), and one finer than a pixel is left out. From its core it
// pales to nothing at its edge. A small pit is paler and flatter than a large one, as M2's are: under uPitPale.x
// of the largest width it is uPitPale.z as deep, from uPitPale.y on wholly deep; its core is uPitCore.x of its
// half width under uPitCore.y of the largest width and uPitLaw.z from uPitCore.z on. Its outline is pushed in and
// out by a cloud of a few lobes round it and a finer one (uPitRag). No pit is round: each is uPitLay.z times as
// long as wide, and of the small ones uPitForm.x are dashes, uPitLay.y to uPitForm.y times as long as wide (a
// dash gains uPitLay.w of that in length and loses the rest in width). All of a ball's pits lie nearly one way,
// along the rings round one line through the ball that is the ball's own; uPitLay.x is how far a pit strays from
// it. Some are split by a bare line across (uPitForm.z of them, uPitForm.w of the half width wide).
float pitAt(vec3 p, vec3 away, float share, float fine, float own) {
  vec3 cell = floor(p) + own;
  if (hash3(cell) > share) return 0.0;
  float rel = mix(uPitLaw.x, 1.0, pow(hash3(cell + 2.9), uPitLaw.y));
  float wide = uPits.z * rel;
  float shown = smoothstep(0.7, 1.4, 2.0 * wide / fine);
  if (shown <= 0.0) return 0.0;
  vec3 at = 0.5 + (0.5 - min(0.44, wide + 0.04)) * (2.0 * vec3(hash3(cell + 1.7), hash3(cell + 5.3), hash3(cell + 9.1)) - 1.0);
  vec3 d = fract(p) - at;
  float deep = abs(dot(d, away));
  if (deep >= uPitLaw.w) return 0.0;
  d -= away * dot(d, away);
  vec3 lay = vec3(hash3(vec3(own, 1.1, 2.3)), hash3(vec3(own, 4.7, 6.1)), hash3(vec3(own, 8.3, 9.7))) - 0.5;
  lay /= max(1e-3, length(lay));
  vec3 axis = cross(away, lay + uPitLay.x * (vec3(hash3(cell + 11.3), hash3(cell + 13.7), hash3(cell + 17.9)) - 0.5));
  axis /= max(1e-6, length(axis));
  float along = dot(d, axis);
  float large = smoothstep(uPitPale.x, uPitPale.y, rel);
  float lot = hash3(cell + 23.1);
  float longer = lot > 1.0 - uPitForm.x ? mix(uPitLay.y, uPitForm.y, (lot - (1.0 - uPitForm.x)) / uPitForm.x) : uPitLay.z;
  longer = mix(longer, uPitLay.z, large);
  vec2 oval = vec2(along / pow(longer, uPitLay.w), length(d - axis * along) * pow(longer, 1.0 - uPitLay.w));
  float lobe = 2.0 * cloud(d / wide * uPitRag.y + floor(p) + own + 3.1) - 1.0;
${nearp ? `  // Near (the word nearpits) a pit is drawn wider about its own middle, and its depth and cores are the near ones.
  float nearer = 1.0 - smoothstep(uPitNear.x, uPitNear.y, fine);
  float r = length(oval) / (wide * mix(1.0, uPitNear.z, nearer)) + uPitRag.x * lobe` : `  float r = length(oval) / wide + uPitRag.x * lobe`} + uPitRag.z * (2.0 * cloud(d / wide * uPitRag.w + floor(p) + own + 19.7) - 1.0);
${nearp ? `  float depth = (1.0 - smoothstep(mix(mix(uPitCore.x, uPitNearCore.x, nearer), mix(uPitLaw.z, uPitNearCore.y, nearer), smoothstep(uPitCore.y, uPitCore.z, rel)), 1.0, r)) * mix(mix(uPitPale.z, uPitNear.w, nearer), 1.0, large);` : `  float depth = (1.0 - smoothstep(mix(uPitCore.x, uPitLaw.z, smoothstep(uPitCore.y, uPitCore.z, rel)), 1.0, r)) * mix(uPitPale.z, 1.0, large);`}
  if (hash3(cell + 29.3) < uPitForm.z) depth *= smoothstep(0.0, uPitForm.w, abs(along / wide + 0.5 * lobe + 0.6 * (hash3(cell + 31.7) - 0.5)));
  return depth * shown * (1.0 - smoothstep(uPitLaw.w * (1.0 - uPitCore.w), uPitLaw.w, deep));
}

${gleam ? `// The balls' gleam: what the crown gives back of the bulbs' light together where this ball hangs (main sets it).
vec3 firGlow = vec3(0.0);
// How small a copy of the shared picture a mirrored line reads so that no more than so many of its texels fall
// on one pixel: the halvings. A pixel's span of the line is the mean of its two ways, which is the same all over
// a round ball. The ball with a picture of its own reads it as it did.
float fineLod(vec3 way) {
  if (uOwn > 0.5) return 0.0;
  float span = sqrt(length(dFdx(way)) * length(dFdy(way)));
  return clamp(uLods + log2(max(span * ${glsl(2 / Math.PI / ornamentSettings.ballGleam.fine)}, 1e-6)), 0.0, uLods);
}
${finep ? `// The word fineroom: the same of the fine picture, which has uFineMore halvings more.
float fineLodMore(vec3 way) {
  float span = sqrt(length(dFdx(way)) * length(dFdy(way)));
  return clamp(uLods + uFineMore + log2(max(span * ${glsl(2 / Math.PI / ornamentSettings.ballGleam.fine)}, 1e-6)), 0.0, uLods + uFineMore);
}
` : ''}` : ''}// The room along a line from a place: the picture read toward where the line meets the room's walls.
vec3 room(vec3 from, vec3 way, float blur) {
  if (uOwn > 0.5) return textureLod(tRoom, way, blur).rgb;
  vec3 p = (uToBox * vec4(from, 1.0)).xyz;
  vec3 d = mat3(uToBox) * way;
  vec3 wall = mix(uBoxMin, uBoxMax, step(0.0, d));
  vec3 toward = mix(vec3(-1.0), vec3(1.0), step(0.0, d));
  vec3 t3 = (wall - p) * toward / max(abs(d), vec3(1e-6));
  float t = max(0.0, min(min(t3.x, t3.y), t3.z));
  ${finep ? `vec3 toward3 = uFromBox * (p + d * t - uTakenAt);
  vec3 seen = readFine ? textureLod(tRoomFine, toward3, blur).rgb : textureLod(tRoom, toward3, blur).rgb;` : `vec3 seen = textureLod(tRoom, uFromBox * (p + d * t - uTakenAt), blur).rgb;`}
  if (uCrown.a <= 0.0) return seen;
  // The crown stands in the line's way for as long as the line runs inside its cone.
  vec3 q = (uToTree * vec4(from, 1.0)).xyz;
  vec3 e = mat3(uToTree) * way;
  float inside = 0.0;
  float stride = 0.03;
  float at = 0.02;
  for (int i = 0; i < 8; i += 1) {
    vec3 s = q + e * at;
    float r = max(uCone.y * (uCone.x - s.y), 1e-4);
    // A step counts by the share of its own stride that runs between the cone's lower end and its point, so no
    // step falls out whole at either end: the soft band is the step's own length along the line.
    float stepEnd = s.y + e.y * stride;
    float stepTop = max(s.y, stepEnd);
    float stepLow = min(s.y, stepEnd);
    float stepShare = clamp((min(stepTop, uCone.x) - max(stepLow, uCone.z) + 1e-4) / (stepTop - stepLow + 1e-4), 0.0, 1.0);
    float within = stepShare * (1.0 - smoothstep(r * 0.85, r, length(s.xz)));
    inside += within * stride;
    at += stride;
    stride *= 1.45;
  }
  return mix(seen, uCrown.rgb${gleam ? ' + firGlow' : ''}, 1.0 - exp(-uCrown.a * inside));
}

// The pressing of one tab of the crown: how high the sheet stands, 0 the field and 1 a boss's top. at: across the
// tab from -1 to 1 (slit to slit) and up it from 0 (its tip) to 1 (where the slits end). A leaf, a smaller one on
// either side of it and a bud under it.
float bosses(vec2 at) {
  float h = 1.0 - smoothstep(0.1, 1.0, length((at - vec2(0.0, 0.64)) / vec2(0.24, 0.2)));
  h = max(h, 0.8 * (1.0 - smoothstep(0.1, 1.0, length((vec2(abs(at.x), at.y) - vec2(0.42, 0.5)) / vec2(0.16, 0.14)))));
  h = max(h, 0.8 * (1.0 - smoothstep(0.1, 1.0, length((at - vec2(0.0, 0.32)) / vec2(0.13, 0.1)))));
  return h;
}

// The light that falls on a matte face from its own side of the room: five soft reads, one the way the face looks
// and four leant from it all round, each weighed as a matte face takes it. So a face turned to a dark place still
// holds the light of the lamps beside that place, as a mirrored line does not.
vec3 fallsOn(vec3 from, vec3 n, float lod) {
  vec3 a = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-5, 0.0, 0.0));
  vec3 c = cross(n, a);
  vec3 sum = room(from, n, lod);
  sum += uMatte.y * (room(from, n * uMatte.y + a * uMatte.x, lod) + room(from, n * uMatte.y - a * uMatte.x, lod) + room(from, n * uMatte.y + c * uMatte.x, lod) + room(from, n * uMatte.y - c * uMatte.x, lod));
  return sum / (1.0 + 4.0 * uMatte.y);
}

// The lit bulbs near this ball along a mirrored line: each a round point where the line passes it. A point
// narrower than uLights.z pixels is drawn that wide and as much dimmer.
vec3 bulbs(vec3 way) {
  if (uLights.x < 0.5 || uOwn > 0.5) return vec3(0.0);
  vec3 r = normalize(mat3(uToTree) * way);
  float px = uLights.z * length(fwidth(r));
  int row = int(vId + 0.5);
  vec3 sum = vec3(0.0);
  for (int j = 0; j < ${most}; j += 1) {
    vec4 a = texelFetch(tLights, ivec2(2 * j, row), 0);
    if (a.w <= 0.0) continue;
    vec3 to = a.xyz - vLocal;
    float far = length(to);
    float size = a.w / far;
    float wide = max(size, px);
    float off = sqrt(max(0.0, 2.0 - 2.0 * dot(r, to / far)));
    float spot = (1.0 - smoothstep(0.6 * wide, wide, off)) * (size * size) / (wide * wide);
    if (spot > 0.0) sum += texelFetch(tLights, ivec2(2 * j + 1, row), 0).rgb * spot;
  }
  return sum * uLights.y;
}${trial.lamps > 0 ? `

// The word ownlamps: the same bulbs in the mirror of the ball with a picture of its own, each drawn at a share of
// its own width, so that a lamp near the glass is a point and not a round. The picture holds the bulbs as well,
// behind the fir that covers them; these are laid over it.
vec3 ownBulbs(vec3 way) {
  if (uLights.x < 0.5 || uOwn < 0.5) return vec3(0.0);
  vec3 r = normalize(mat3(uToTree) * way);
  float px = uLights.z * length(fwidth(r));
  int row = int(vId + 0.5);
  vec3 sum = vec3(0.0);
  for (int j = 0; j < ${most}; j += 1) {
    vec4 a = texelFetch(tLights, ivec2(2 * j, row), 0);
    if (a.w <= 0.0) continue;
    vec3 to = a.xyz - vLocal;
    float far = length(to);
    float size = ${glsl(trial.lamps)} * a.w / far;
    float wide = max(size, px);
    float off = sqrt(max(0.0, 2.0 - 2.0 * dot(r, to / far)));
    // A point and a faint glow about it, as a small lamp has in glass.
    float spot = ((1.0 - smoothstep(0.6 * wide, wide, off)) + ${glsl(OWN_LAMP_GLOW)} * exp(-off * off / (6.0 * wide * wide))) * (size * size) / (wide * wide);
    if (spot > 0.0) sum += texelFetch(tLights, ivec2(2 * j + 1, row), 0).rgb * spot;
  }
${lampCap > 0 ? `  // The word owncap: the points' light has an upper end. Under half of it nothing changes; over it the brightest
  // of the three colours is bent toward it and the colour is kept.
  sum *= uLights.y;
  float capTop = max(sum.r, max(sum.g, sum.b));
  float capHalf = ${glsl(lampCap / 2)};
  if (capTop > capHalf) sum *= (capHalf + capHalf * (1.0 - exp(-(capTop - capHalf) / capHalf))) / capTop;
  return sum;
` : `  return sum * uLights.y;
`}}` : ''}${gleam && ornamentSettings.satin.points.on ? `

// The lit bulbs in a satin ball: each a small round point of the bulb's own light where the line it is given
// passes it (no mirrored line: the points are placed by a rule of the look, satin.points), the lacquer's colour not in it. A bulb the picture shows wider than satin.points.wide pixels is drawn as
// wide as it is. A smaller one the lacquer spreads to that many pixels, round in the picture (by the picture's
// two steps in the mirrored line a place of the ball is so many pixels from the bulb's point, so at the ball's
// rim, where the mirrored line turns fast, a point stays a point and is no ring). A bulb's glass is
// satin.points.burns times brighter than the picture holds: a point spread wider than its bulb is dimmed only by
// what is left over that, and none is brighter than the bulb is drawn. The points have a list of their own in
// the row, past the places the other glass reads (pointsFor): no two of its bulbs close together.
vec3 satinBulbs(vec3 way) {
  if (uLights.x < 0.5 || uOwn > 0.5) return vec3(0.0);
  vec3 r = normalize(mat3(uToTree) * way);
  vec3 ax = dFdx(r);
  vec3 ay = dFdy(r);
  float xx = dot(ax, ax);
  float xy = dot(ax, ay);
  float yy = dot(ay, ay);
  float det = xx * yy - xy * xy;
  if (det <= 0.0) return vec3(0.0);
  float least = ${glsl(ornamentSettings.satin.points.wide)};
  float px = least * length(fwidth(r));
  int row = int(vId + 0.5);
  vec3 sum = vec3(0.0);
  for (int j = ${most}; j < ${places}; j += 1) {
    vec4 a = texelFetch(tLights, ivec2(2 * j, row), 0);
    if (a.w <= 0.0) continue;
    vec3 to = a.xyz - vLocal;
    float far = length(to);
    float size = a.w / far;
    vec3 d = to / far - r;
    float off = length(d);
    if (off >= max(size, px)) continue;
    float spot = 1.0 - smoothstep(0.6 * size, size, off);
    if (size < px) {
      float dx = dot(d, ax);
      float dy = dot(d, ay);
      float away = length(vec2(yy * dx - xy * dy, xx * dy - xy * dx)) / det;
      spot = (1.0 - smoothstep(0.6 * least, least, away)) * min(1.0, ${glsl(ornamentSettings.satin.points.burns)} * (size * size) / (px * px));
    }
    if (spot > 0.0) sum += texelFetch(tLights, ivec2(2 * j + 1, row), 0).rgb * spot;
  }
  return sum * uLights.y;
}` : ''}

// A wide gleam, as the satin lacquer's: the room about a mirrored line, thirteen reads of a small copy of the
// picture (the one at lod) weighed as a bell wide radians wide. The reads stand round the line on two rings, by
// a frame that turns evenly with the line everywhere but straight down.
vec3 wideRoom(vec3 from, vec3 way, float wide, float lod) {
  float a = 1.0 / (1.0 + max(way.y, -0.9999));
  float b = -way.x * way.z * a;
  vec3 side = vec3(1.0 - way.x * way.x * a, -way.x, b);
  vec3 up = vec3(b, -way.z, 1.0 - way.z * way.z * a);
  vec3 sum = room(from, way, lod);
  for (int i = 0; i < 6; i += 1) {
    float turn = 1.0471976 * float(i);
    sum += 0.7261 * room(from, normalize(way + 0.8 * wide * (side * cos(turn) + up * sin(turn))), lod);
    turn += 0.5235988;
    sum += 0.2780 * room(from, normalize(way + 1.6 * wide * (side * cos(turn) + up * sin(turn))), lod);
  }
  return sum / 7.0246;
}

// The lit bulbs near this ball in a wide gleam: each a bell wide radians wide about the mirrored line, with all
// of its light in it.
vec3 wideBulbs(vec3 way, float wide) {
  if (uLights.x < 0.5 || uOwn > 0.5) return vec3(0.0);
  vec3 r = normalize(mat3(uToTree) * way);
  int row = int(vId + 0.5);
  float twice = 2.0 * wide * wide;
  vec3 sum = vec3(0.0);
  for (int j = 0; j < ${most}; j += 1) {
    vec4 a = texelFetch(tLights, ivec2(2 * j, row), 0);
    if (a.w <= 0.0) continue;
    vec3 to = a.xyz - vLocal;
    float far = length(to);
    float size = a.w / far;
    float off = 2.0 - 2.0 * dot(r, to / far);
    sum += texelFetch(tLights, ivec2(2 * j + 1, row), 0).rgb * exp(-off / twice) * size * size / twice;
  }
  return sum * uLights.y;
}

// One flake of glitter at a place of the ball's own field. The field is the six sides of a cube round the ball,
// each cut into cells (so many to the ball's radius, a cell nearly as wide at a side's corner as in its middle),
// and each cell holds one flake: it lies somewhere in its cell, reaches as far as its neighbours let it, leans
// from the glass its own way (by a bell uGlitter.z wide) and is of its own brightness. The field is the ball's own
// and no clock, lens or pixel is in it, so a flake stays where it is on the glass and lies as it lies: what the
// lens does changes only what the flake mirrors. px: the width of a pixel there, in cells; the seam between two
// flakes is drawn that soft. Gives the flake's light (the room along its mirrored line, read from a small copy,
// and the bulbs near the ball), weighed by how much of the pixel the flake fills.
// What the flake drawn last gives of the lit bulbs alone (a part of what flake gives): a lit bulb in a flake is a
// point of light, and the flake's own clear face gives a share of it back uncoloured.
vec3 flakeBulbs;
vec3 flake(vec3 b, float cells, float px, vec3 n, vec3 side, vec3 up, vec3 eye, float seed) {
  vec3 a = abs(b);
  float face;
  vec2 q;
  if (a.x >= a.y && a.x >= a.z) { face = b.x > 0.0 ? 0.0 : 1.0; q = b.yz / a.x; }
  else if (a.y >= a.z) { face = b.y > 0.0 ? 2.0 : 3.0; q = b.zx / a.y; }
  else { face = b.z > 0.0 ? 4.0 : 5.0; q = b.xy / a.z; }
  vec2 p = (atan(q) * 0.6366198 + 0.5) * cells * 1.5707963;
  vec2 cell = floor(p);
  float near = 9.0;
  float next = 9.0;
  vec3 key = vec3(0.0);
  for (int j = -1; j <= 1; j += 1) {
    for (int i = -1; i <= 1; i += 1) {
      vec2 c = cell + vec2(float(i), float(j));
      vec3 k = vec3(c, face * 37.0 + seed);
      float d = length(p - c - 0.15 - 0.7 * vec2(hash3(k + 1.7), hash3(k + 5.3)));
      if (d < near) { next = near; near = d; key = k; }
      else if (d < next) next = d;
    }
  }
  // A seam this soft leaves the flakes 0.99 less 0.93 of its width of the glass, counted over a field of them;
  // the flake is weighed up by as much, so that the flakes together give the same light at every width.
  float seam = clamp(px, 0.08, 0.5);
  float fills = smoothstep(0.0, seam, next - near) / (0.99 - 0.93 * seam);
  float turn = 6.2831853 * hash3(key + 2.9);
  float lean = uGlitter.z * sqrt(-2.0 * log(1.0 - 0.98 * hash3(key + 7.3)));
  // A few flakes lie loose and lean much farther than the rest: in a dark place of the ball one of them finds a
  // lamp and stands alone as a glint (O1's dark places are sown with them).
  if (hash3(key + 11.9) < uGlitterLoose.x) lean *= uGlitterLoose.y;
  float lot = hash3(key + 9.1);
  vec3 way = reflect(-eye, normalize(n + lean * (side * cos(turn) + up * sin(turn))));
  lot *= lot;
  float gives = fills * (1.0 - uGlitterOf.w + 5.0 * uGlitterOf.w * lot * lot);
  flakeBulbs = gives * wideBulbs(way, uGlitterIs.y);
  return gives * room(vWorld, way, uLods - uGlitterIs.x) + flakeBulbs;
}

// The fine scratches on the side of a plain cup, as M1's has them: a few sheaves of straight hairlines, each sheaf
// at its own place round the cup and at its own slant, each line of its own length. at: the place on the side
// (the turn round the cup in radians, the height in cap radii). wide: the width a line is drawn with. x: how
// strongly a line shows there; y: under a half the sheaf is dark, over it bright.
vec2 scratches(vec2 at, float wide, float seed) {
  float n = uScratch.x;
  float cell = floor((at.x / 6.2831853 + 0.5) * n);
  vec2 best = vec2(0.0);
  for (int k = -1; k <= 1; k += 1) {
    float c = mod(cell + float(k), n);
    vec3 h = vec3(hash3(vec3(c, seed, 1.3)), hash3(vec3(c, seed, 4.1)), hash3(vec3(c, seed, 7.7)));
    float mid = ((c + 0.2 + 0.6 * h.x) / n - 0.5) * 6.2831853;
    float da = at.x - mid;
    da -= 6.2831853 * floor(da / 6.2831853 + 0.5);
    vec2 q = vec2(da, at.y - mix(uScratchIs.x, uScratchIs.y, 0.2 + 0.6 * h.y));
    float slant = (0.3 + 0.9 * h.z) * (h.x > 0.5 ? 1.0 : -1.0);
    vec2 along = vec2(cos(slant), sin(slant));
    float u = dot(q, along);
    float v = dot(q, vec2(-along.y, along.x));
    float line = floor(v / uScratch.y + 0.5);
    float lot = hash3(vec3(c * 17.0 + line, seed, 2.2));
    float lines = 1.0 + floor(uScratch.w * hash3(vec3(c, seed, 9.9)));
    float reach = mix(uScratchIs.z, uScratchIs.w, lot);
    float s = step(abs(line), lines) * step(lot, 0.8)
      * (1.0 - smoothstep(wide * 0.5, wide, abs(v - line * uScratch.y)))
      * (1.0 - smoothstep(reach * 0.7, reach, abs(u - (lot - 0.5) * reach)));
    if (s > best.x) best = vec2(s, hash3(vec3(c, seed, 5.5)));
  }
  return best;
}

// The scuffed patch of a plain cup, as M1 shows it: no stain but a knot of fine dark hairlines, most of them
// running up the cup, a few across them at a slant. p: the place from the patch's middle (the turn round the cup
// and the height, both in cap radii). wide: the width a line is drawn with. 1 on a line, 0 off it.
float scuffLines(vec2 p, float wide, float seed) {
  vec2 size = uScuff.xy;
  float most = 0.0;
  float pitch = 2.0 * size.x / uScuffIs.x;
  float cell = floor(p.x / pitch);
  for (int k = -1; k <= 1; k += 1) {
    float c = cell + float(k);
    if (abs((c + 0.5) * pitch) > size.x) continue;
    vec3 h = vec3(hash3(vec3(c, seed, 11.3)), hash3(vec3(c, seed, 14.1)), hash3(vec3(c, seed, 17.7)));
    float lean = (h.y - 0.5) * uScuffIs.w;
    float reach = size.y * mix(0.2, 0.9, h.z * h.z);
    vec2 q = p - vec2((c + 0.15 + 0.7 * h.x) * pitch, (hash3(vec3(c, seed, 19.9)) - 0.5) * 2.0 * (size.y - reach));
    vec2 along = vec2(sin(lean), cos(lean));
    float s = (1.0 - smoothstep(wide * 0.5, wide, abs(dot(q, vec2(along.y, -along.x)))))
      * (1.0 - smoothstep(reach * 0.75, reach, abs(dot(q, along))));
    most = max(most, s * (0.45 + 0.55 * hash3(vec3(c, seed, 23.1))));
  }
  for (int i = 0; i < 6; i += 1) {
    if (float(i) >= uScuffIs.y) break;
    vec3 h = vec3(hash3(vec3(float(i), seed, 31.3)), hash3(vec3(float(i), seed, 34.1)), hash3(vec3(float(i), seed, 37.7)));
    float slant = (0.45 + 0.6 * h.z) * (h.x > 0.5 ? 1.0 : -1.0);
    float reach = size.x * mix(0.35, 0.95, hash3(vec3(float(i), seed, 39.9)));
    vec2 q = p - (vec2(h.x, h.y) - 0.5) * size * 1.3;
    vec2 along = vec2(cos(slant), sin(slant));
    float s = (1.0 - smoothstep(wide * 0.5, wide, abs(dot(q, vec2(-along.y, along.x)))))
      * (1.0 - smoothstep(reach * 0.6, reach, abs(dot(q, along))));
    most = max(most, s);
  }
  return most;
}

void main() {
  // The ball's number comes to a pixel over a triangle, and may be a last place off from one pixel to the next. A
  // hash of it moves by a few hundredths with that last place, so a speck whose cell's hash lies that near its
  // share was there at one pixel and not at its neighbour, cut along the triangle; and a rule of the whole ball
  // (how worn it is) could say most at one pixel and none at the next. So the whole number the ball was given is
  // taken back out of it, and every seed of a hash is of that: the same at every pixel of the ball. The soft
  // clouds read the number as it comes: a last place moves them by nothing that is seen.
  float own = floor(vWhat.y / ${AGE_STEP} + 0.5) * ${AGE_STEP};
  vec3 eye = normalize(cameraPosition - vWorld);
  vec3 n = normalize(vNormal);
  // How far the face turns from one pixel to the next: about 1 on a wire three pixels wide, 0.1 on one thirty wide.
  float turns = length(fwidth(n));
  if (vWhat.x < 0.5 && abs(vShape.w) > 0.5) {
    // A ribbed ball, or a quilted one: the face leans by its lobe's or its diamond's own slope, round the ball and
    // up it. A lobe or a diamond narrower than a few pixels is drawn smooth.
    vec3 unit = normalize(vField);
    bool ribbed = vShape.w > 0.0;
    vec3 lobe = ribbed ? ribLobe(unit, vShape.w, uRibs.xy) : quiltFace(unit, -vShape.w, uQuilt);
    float waist = sqrt(max(1.0 - unit.y * unit.y, 0.0));
    float wide = waist / max(length(fwidth(unit)) * abs(vShape.w) / 6.2831853, 1e-6);
    float fine = ribbed ? smoothstep(uRibs.z, uRibs.w, wide) : smoothstep(uQuiltFine.x, uQuiltFine.y, wide);
    vec3 up = normalize(vShape.xyz);
    vec3 rise = up - n * dot(up, n);
    float tall = length(rise);
    if (tall > 1e-4 && fine > 0.0) {
      rise /= tall;
      vec3 round = cross(rise, n);
      vec3 leant = normalize(n + fine * (round * lobe.y + rise * lobe.z) / (1.0 - lobe.x));
      // A face that leans away from the eye is hidden by its own lobe: the nearest that is seen stands for it.
      float away = dot(leant, eye);
      if (dot(n, eye) > 0.0 && away < 0.02) leant = normalize(leant + eye * (0.02 - away));
      n = leant;
    }
  }
  vec3 col;
  ${gleam ? `// The balls' gleam: the glass mirrors the lit fir. The crown in the shared picture's place gives back a share of
  // the light of all the bulbs together where the ball hangs, in the lit needles' colour.
  if (vWhat.x < 0.5 && uOwn < 0.5 && uCrown.a > 0.0) firGlow = vec3(${ornamentSettings.ballGleam.fir.map(glsl).join(', ')}) * bulbFarAt((uToTree * vec4(vWorld, 1.0)).xyz);
  ` : ''}if (vWhat.x < 0.5 && vWhat.z > 1.5 && vWhat.z < 2.5) {
    // Glitter: the ball's lacquer under a coat of fine flakes (flake, above), brighter where the room is bright
    // about the mirrored line and a point of light where one flake mirrors a lamp or a bulb. A flake is never
    // drawn narrower than uGlitter.y pixels: where the finest cells would be, cells of twice the width take their
    // place, and so on, each grid running softly into the next as the ball goes off; past the coarsest the flakes
    // run into the wide gleam they make together. So nothing smaller than a pixel is drawn, and nothing crawls.
    if (dot(n, eye) < 0.0) n = -n;
    vec3 b = normalize(vField);
    // How far the glass is turned from the lens here (1 less the cosine): the glass's own, before the drifts.
    float turned = 1.0 - dot(n, eye);
    // The flakes lie in drifts, not flat on the glass: slow clouds of the ball's own tilt them all one way over a
    // place, a wide drift and a lesser one in it. So the dark of the room stands in the ball in ragged places and
    // not as one round patch (O1 has none).
    vec3 dp = b * uGlitterDrift.x;
    vec3 drift = vec3(cloud(dp + vWhat.y), cloud(dp + vWhat.y + 17.3), cloud(dp + vWhat.y + 41.7)) - 0.5;
    drift += 0.5 * (vec3(cloud(dp * 2.7 + vWhat.y + 5.1), cloud(dp * 2.7 + vWhat.y + 23.9), cloud(dp * 2.7 + vWhat.y + 57.3)) - 0.5);
    n = normalize(n + uGlitterDrift.y * drift);
    // Toward the rim the flakes one sees are those turned to the lens (one that lies with the glass there is seen
    // edge on and shows nothing of itself): they mirror the room beside the ball and not the ground behind it, so
    // the rim is no darker than the middle (O1's is the lighter of the two).
    n = normalize(n + uGlitterDrift.z * smoothstep(uGlitterRim.z, 1.0, turned) * eye);
    vec3 way = reflect(-eye, n);
    // A frame on the glass that turns with the ball about its upright, so that a flake's lean is the ball's own.
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-5, 0.0, 0.0));
    vec3 up = cross(n, side);
    // The width of a pixel on the glass, in the ball's radius: the mean of its two ways, so that a flake keeps
    // its own shape where the glass turns from the lens and is not drawn out along the rim.
    float px = sqrt(length(dFdx(b)) * length(dFdy(b)));
    float level = max(0.0, log2(max(uGlitter.x * uGlitter.y * px, 1e-6)));
    float low = min(floor(level), uGlitter.w);
    float into = level < uGlitter.w ? smoothstep(0.0, 1.0, level - low) : 0.0;
    float cells = uGlitter.x * exp2(-low);
    vec3 lit = flake(b, cells, px * cells, n, side, up, eye, own + 13.0 * low);
    vec3 points = flakeBulbs;
    if (into > 0.0) {
      lit = mix(lit, flake(b, 0.5 * cells, 0.5 * px * cells, n, side, up, eye, own + 13.0 * (low + 1.0)), into);
      points = mix(points, flakeBulbs, into);
    }
    // At the rim a flake is seen edge on and is narrower than a pixel whatever its cell: there too the flakes run
    // into their gleam.
    float off = max(smoothstep(uGlitter.w, uGlitter.w + 1.0, level), smoothstep(uGlitterRim.x, uGlitterRim.y, turned));
    // The flakes together: the room about the mirrored line, as wide as their leaning makes it. Most flakes are
    // finer than any that is drawn, and give this light with no grain; the drawn ones are the coarse few among
    // them, and stand over it by their share (uGlitterHue.w).
    float wide = 2.0 * uGlitter.z;
    vec3 all = wideRoom(vWorld, way, wide, uLods - 2.0) + wideBulbs(way, wide);
    lit = mix(all, lit, uGlitterHue.w * (1.0 - off));
    points *= uGlitterHue.w * (1.0 - off);
    // The flakes do not lie evenly: a slow cloud says where they are fewer.
    float thin = 1.0 - uGlitterIs.w * smoothstep(0.35, 0.8, cloud(b * uGlitterIs.z + vWhat.y));
    // Seen edge on, the flakes stand a little in one another's way.
    float edge = 1.0 - (1.0 - uGlitterRim.w) * smoothstep(uGlitterRim.z, 1.0, turned);
    vec3 soft = room(vWorld, n, uLods - 1.0);
    ${pale ? `// The pale glitter: as the lacquer's own colour pales the flake's warm hue gives way to the lacquer's own
    // hue (a share of it over white), so a pale ball's flakes are of its colour. A strong colour (the red, the
    // gold) takes the warm hue whole, as it did.
    float paleMost = max(vLacquer.r, max(vLacquer.g, vLacquer.b));
    float strong = smoothstep(${glsl(ornamentSettings.glitter.pale[0])}, ${glsl(ornamentSettings.glitter.pale[1])}, 1.0 - min(vLacquer.r, min(vLacquer.g, vLacquer.b)) / max(paleMost, 1e-6));
    vec3 flakeHue = strong >= 1.0 ? uGlitterHue.rgb : mix(max(mix(vec3(1.0), vLacquer / max(paleMost, 1e-6), ${glsl(ornamentSettings.glitter.own)}), vec3(0.0)), uGlitterHue.rgb, strong);
    vec3 tint = mix(vLacquer, vec3(1.0), uGlitterOf.y) * flakeHue;` : 'vec3 tint = mix(vLacquer, vec3(1.0), uGlitterOf.y) * uGlitterHue.rgb;'}
    ${ornamentSettings.glitter.whiten.on ? `// The glitter shows a bright light paler (glitter.whiten), as the mirror and the satin do: what a flake gives
    // back is drawn to its own greatest part where it is bright, before the lacquer colours it.
    float whitenLit = max(lit.r, max(lit.g, lit.b));
    lit = mix(lit, vec3(whitenLit), ${glsl(ornamentSettings.glitter.whiten.sheen)} * smoothstep(${glsl(ornamentSettings.glitter.whiten.from)}, ${glsl(ornamentSettings.glitter.whiten.to)}, whitenLit));
    float whitenPoints = max(points.r, max(points.g, points.b));
    points = mix(points, vec3(whitenPoints), ${glsl(ornamentSettings.glitter.whiten.sheen)} * smoothstep(${glsl(ornamentSettings.glitter.whiten.from)}, ${glsl(ornamentSettings.glitter.whiten.to)}, whitenPoints));
    ` : ''}${pale && ornamentSettings.glitter.body.on ? `// The pale glitter's body (glitter.body): a pale ball's flakes show the room's light paler at every
    // brightness, by the share the ball's paleness gives, so a silver ball in a warm room is not a brown one. A
    // strong colour takes none of it.
    float bodyBy = ${glsl(ornamentSettings.glitter.body.share)} * (1.0 - strong);
    lit = mix(lit, vec3(max(lit.r, max(lit.g, lit.b))), bodyBy);
    soft = mix(soft, vec3(max(soft.r, max(soft.g, soft.b))), bodyBy);
    ` : ''}${pale && ornamentSettings.glitter.ground.on ? `// The pale glitter's ground (glitter.ground): under a pale ball's flakes the lacquer is pale too and gives back
    // more of the room's soft light, by the share the ball's paleness gives, so a pearl ball is not a mid grey.
    // A strong colour takes none of it.
    float groundBy = ${glsl(ornamentSettings.glitter.ground.share)} * (1.0 - strong);
    ` : ''}// A lit bulb in a flake: a share of it comes back uncoloured, so the brightest stand as white points (O1's glints).
    col = vLacquer * ${pale && ornamentSettings.glitter.ground.on ? '(uGlitterOf.z + groundBy)' : 'uGlitterOf.z'} * soft + uGlitterOf.x * thin * edge * (tint * lit + uGlitterDrift.w * max(vec3(0.0), vec3(1.0) - tint) * points);
  } else if (vWhat.x < 0.5 && vWhat.z > 0.5 && vWhat.z < 1.5) {
    // Satin glass: a lacquer that scatters. It shows the room as a wide gleam about the mirrored line and as the
    // soft light that falls on it, both in the lacquer's colour; over them a little of the gleam in its own white,
    // more at a low angle. No line of the room is seen in it, and it wears none of the mirror's age.
    if (dot(n, eye) < 0.0) n = -n;
    float facing = clamp(dot(n, eye), 0.0, 1.0);
    vec3 way = reflect(-eye, n);
    vec3 gleam = wideRoom(vWorld, way, uSatinIs.x, uLods - uSatinIs.y) + wideBulbs(way, uSatinIs.x);
    vec3 soft = room(vWorld, n, uLods - 1.0);${ornamentSettings.satin.pale.on ? `
    // The satin shows the light it reads paler (satin.pale): a share of the gleam drawn to its own greatest part,
    // the body's share where the gleam is dim and the sheen's where it is bright; the soft light by the body's.
    float top = max(gleam.r, max(gleam.g, gleam.b));
    gleam = mix(gleam, vec3(top), mix(${glsl(ornamentSettings.satin.pale.body)}, ${glsl(ornamentSettings.satin.pale.sheen)}, smoothstep(${glsl(ornamentSettings.satin.pale.from)}, ${glsl(ornamentSettings.satin.pale.to)}, top)));
    soft = mix(soft, vec3(max(soft.r, max(soft.g, soft.b))), ${glsl(ornamentSettings.satin.pale.body)});` : ''}
    float face = uSatin.z + (uSatin.w - uSatin.z) * pow(1.0 - facing, 5.0);
    col = vLacquer * (uSatin.x * gleam + uSatin.y * soft) + face * gleam;${gleam ? (ornamentSettings.satin.points.on ? `
    // The balls' gleam: over its wide gleam the satin carries each bulb as a small sharp point, in the bulb's own
    // light: white under a warm white strand, the set's colour under a coloured one, never the lacquer's (decision
    // (455)). With the strand off there is none. The points are NOT mirrored: they are placed by a rule of the
    // look and keep to the body (decisions (525) and (532)). A round mirror
    // shows the strand, which is in the fir behind the ball, only from 0.64 of its radius to its rim: a ring and
    // a dotted row. So a point stands where the eye's own line, gone on through the ball and leant outward by
    // satin.points.through of the face's lean, passes the bulb: the bulb straight behind the ball in its middle,
    // one off to a side toward that side. And none stands where the face is turned so far from the eye as the
    // outer fifth of a round ball is (satin.points.keep). A setting of the look, not a law of glass.
    vec3 leant = n - facing * eye;
    float lean = length(leant);
    float turn = ${glsl(ornamentSettings.satin.points.through)} * lean;
    vec3 behind = lean > 1e-5 ? -eye * cos(turn) + (leant / lean) * sin(turn) : -eye;
    // A share of a point is drawn to its own greatest part (satin.points.white): a warm white bulb's glint reads white.
    vec3 specks = satinBulbs(behind);
    specks = mix(specks, vec3(max(specks.r, max(specks.g, specks.b))), ${glsl(ornamentSettings.satin.points.white)});
    col += ${glsl(ornamentSettings.satin.points.gain)} * (1.0 - smoothstep(${glsl(ornamentSettings.satin.points.keep[0])}, ${glsl(ornamentSettings.satin.points.keep[1])}, lean)) * specks;` : `
    // The balls' gleam: over its wide gleam the satin carries each bulb as a small point where its mirrored line
    // passes the bulb, as the mirror does, a share of it uncoloured (the lacquer's own clear face).
    col += ${glsl(ornamentSettings.ballGleam.points)} * mix(vLacquer, vec3(1.0), ${glsl(ornamentSettings.ballGleam.white)}) * bulbs(way);`) : ''}
  } else if (vWhat.x < 0.5) {
    // Mirror glass: the room, tinted by the lacquer; the bare face of the glass adds its own white at a low angle.
    if (dot(n, eye) < 0.0) n = -n;
    vec3 b = normalize(vField);
    float k = uWave.y;
    vec3 g = vec3(sin(b.y * k + vWhat.y), sin(b.z * k * 1.31 + vWhat.y * 1.7), sin(b.x * k * 0.83 + vWhat.y * 2.3));
    n = normalize(n + uWave.x * (g - n * dot(g, n)));
    float facing = clamp(dot(n, eye), 0.0, 1.0);
    float face = uGlass + (1.0 - uGlass) * pow(1.0 - facing, 5.0);
    vec3 way = reflect(-eye, n);
    // The finish Mercury is the mirror with its age laid over it: old silver is not clear, so a share of the room
    // is read from a soft copy; its thin places and its rim are the mirror's, by its own numbers.
    bool old = vWhat.z > 2.5;
    ${gleam ? `float finer = fineLod(way);
    ${finep ? `float finerMore = fineLodMore(way);
    vec3 seen;
    // The word fineroom: the sharp read is of the fine picture in a frame that has one.
    if (uFineMore > 0.5 && uOwn < 0.5) {
      readFine = true;
      seen = room(vWorld, way, finerMore);
      readFine = false;
    } else {
      seen = room(vWorld, way, finer);
    }` : `vec3 seen = room(vWorld, way, finer);`}
    // The soft copy is kept by itself: silver with its lacquer worn off reads the room from it alone.
    vec3 dim = old ? room(vWorld, way, max(uOldMilk.y, finer)) : seen;` : `vec3 seen = room(vWorld, way, 0.0);
    // The soft copy is kept by itself: silver with its lacquer worn off reads the room from it alone.
    vec3 dim = old ? room(vWorld, way, uOldMilk.y) : seen;`}
    if (old) seen = mix(seen, dim, uOldMilk.x);
    seen += bulbs(way);${trial.fire > 0 ? `
    // The word ownfire: the ball with a picture of its own keeps what it reads as it was read (below).
    vec3 fireSeen = seen;` : ''}${ornamentSettings.mirror.pale.on ? `
    // The mirror shows a bright light paler (mirror.pale): a share of what it reads is drawn to its own greatest
    // part before the lacquer colours it, the body's share where it is dim and the sheen's where it is bright.
    float paleTop = max(seen.r, max(seen.g, seen.b));
    seen = mix(seen, vec3(paleTop), mix(${glsl(ornamentSettings.mirror.pale.body)}, ${glsl(ornamentSettings.mirror.pale.sheen)}, smoothstep(${glsl(ornamentSettings.mirror.pale.from)}, ${glsl(ornamentSettings.mirror.pale.to)}, paleTop)));` : ''}
${trial.fire > 0 ? `    // The word ownfire: the ball with a picture of its own does not show a bright thing paler. What it reads is
    // bent down with its colour kept, so that a fire stays the colour of fire and the lacquer colours it. Under
    // half of the word's number nothing is bent; over it the brightness is bent toward the number, and past that
    // it grows very slowly (OWN_FIRE_HEART), so that the heart of a fire is brighter than its bricks.
    if (uOwn > 0.5) {
      float fireTop = max(fireSeen.r, max(fireSeen.g, fireSeen.b));
      float fireHalf = ${glsl(trial.fire / 2)};
      float fireOver = max(0.0, fireTop - fireHalf) / fireHalf;
      seen = fireTop > fireHalf ? fireSeen * (fireHalf + fireHalf * (1.0 - exp(-fireOver)) + ${glsl(OWN_FIRE_HEART)} * fireHalf * log(1.0 + fireOver)) / fireTop : fireSeen;
    }
` : ''}${trial.lamps > 0 ? `    // The word ownlamps: the bulbs near the ball as points in its own picture, laid on after what it reads has
    // been bent, so that a lamp burns as bright as it is.
    seen += ownBulbs(way);
` : ''}    vec3 soft = room(vWorld, n, uLods - 2.0);
    // Toward the rim the ball is seen through more of its lacquer.
    vec3 rimIs = old ? uOldRim : uRim;
    float rim = 1.0 - smoothstep(0.0, rimIs.x, facing);
    // An old lacquer of a light colour lies thin and lets the silver through: O2's gold is a pale champagne on
    // its lamps. A deep one lies thick and covers: O3's red is deeper than a new mirror's and has no milk.
    // The turn reads how deep the asked colour is, not its hue alone: the ball's number carries it past its whole
    // (finishNumber), so a deep colour of a bright hue (Forest, a deep teal) lies thick.
    float light = smoothstep(uOldThin.x, uOldThin.y, dot(vLacquer, vec3(0.2126, 0.7152, 0.0722))) * clamp(1.0 - (vWhat.z - 3.0) / ${THICK_SPAN}, 0.0, 1.0);
    vec3 lac = old ? mix(pow(vLacquer, vec3(uOldDeep.x)) * uOldDeep.y, mix(vLacquer, vec3(1.0), uOldThin.z), light) : vLacquer;
${trial.gold > 0 ? `    // The word owngold: in the ball with a picture of its own the lacquer colours the light so many times over
    // (twice: once on its way to the silver and once on its way back), so that a pale lacquer tells on a green fir.
    // And a share of the colour of what it reads is drawn to its brightness first (OWN_GOLD_DRAW), the whole
    // share where it is as green as it is red or greener and none where it is red by far: a fir loses its green
    // and a fire, a brick and a board keep their colour.
    if (uOwn > 0.5) {
      lac = pow(lac, vec3(${glsl(trial.gold)}));
      seen = mix(seen, vec3(dot(seen, vec3(0.2126, 0.7152, 0.0722))), ${glsl(OWN_GOLD_DRAW)} * smoothstep(0.7, 1.0, seen.g / max(seen.r, 1e-4)));
    }
` : ''}    vec3 tint = pow(lac, vec3(1.0 + rimIs.y * rim)) * mix(1.0, rimIs.z, rim);
    // The silvering is not even: slow clouds where it is thin.
    vec3 thin = old ? uOldWorn : uMottle;
    float m = 0.65 * cloud(b * thin.x + vWhat.y) + 0.35 * cloud(b * thin.x * 2.7 + vWhat.y * 1.3);
    vec3 silver = seen * (1.0 - thin.y * smoothstep(0.35, 0.8, m)) + soft * thin.z * smoothstep(0.3, 0.9, m);
    // A speck smaller than a pixel is left out, so that a far ball does not glitter with them: all pits are gone
    // where a pixel spans 0.45 of a cell. The old silvering's fade from 0.12 on, as its looks were approved; a new
    // mirror's from uPitFar.x on, since each of its pits is left out by its own width besides (pitAt).
    float pitStep = length(fwidth(b * uPits.x));
    float pitFine = 1.0 - smoothstep(old ? 0.12 : uPitFar.x, old ? 0.45 : uPitFar.y, pitStep);
    // The pits stand in clusters, as M2 has them: a slow cloud says where they are many and where none.
    vec3 bp = vec3(0.6 * b.x + 0.8 * b.y, -0.48 * b.x + 0.36 * b.y + 0.8 * b.z, 0.64 * b.x - 0.48 * b.y + 0.6 * b.z);
    float pit = 0.0;
    if (pitFine > 0.0 && !old) {
      // A new mirror's pits stand in fields with bare places between (uPitFields: the cloud's bounds, how many of
      // its cells lie along a radius, and the share of the pits that stand in a bare place all the same).
      float field = uPitFields.w + (1.0 - uPitFields.w) * smoothstep(uPitFields.x, uPitFields.y, cloud(b * uPitFields.z + vWhat.y * 0.7));
      pit = pitFine * pitAt(bp * uPits.x, bp, uPits.y * field, pitStep, own);
    } else if (pitFine > 0.0) {
      // The old silvering keeps its pits as they were drawn when its looks were approved: their share of the
      // cells and their size are its own (uOldPitShare, uOldPits.w), and it reads none of a new mirror's but the cells.
      pit = pitFine * speck(bp * uPits.x, uOldPitShare * smoothstep(0.3, 0.75, cloud(b * 2.5 + vWhat.y * 0.7)), uOldPits.w, own);
    }
    col = seen * face + (1.0 - face) * silver * tint * mix(vec3(1.0), old ? uOldPits.rgb : ${nearp ? 'mix(uPitKeeps, uPitNearKeeps, 1.0 - smoothstep(uPitNear.x, uPitNear.y, pitStep))' : 'uPitKeeps'}, pit);${gleam ? `
    // The balls' gleam: a new mirror's lacquer gives back a share of the soft light that falls on it from the lit
    // fir and the room, in its own colour, as the satin's and the glitter's do. Not the old silvering, and not the
    // ball with a picture of its own.
    if (!old && uOwn < 0.5) col += (1.0 - face) * ${glsl(ornamentSettings.ballGleam.body)} * vLacquer * soft;` : ''}
    if (old) {
      // The old silvering. Over all a veil of the room's soft light in the lacquer's own colour: the milk of O2's
      // ball, which is why its mirrored dark is a gold and not a black.
      col += soft * vLacquer * uOldMilk.z * mix(uOldDeep.z, 1.0, light);
      // Spots where the silver is gone, at three widths, in clusters: each shows the lacquer in the room's soft
      // light, a little of it uncoloured. So a spot is dark on a mirrored lamp and pale on the mirrored dark. A
      // spot narrower than a pixel is left out.
      vec3 bq = vec3(0.8 * b.x - 0.6 * b.z, b.y, 0.6 * b.x + 0.8 * b.z);
      // They stand thickest along the edge of the silvering, where it flakes first.
      float flakes = 1.0 - smoothstep(uOldWall.x, uOldWall.x + uOldEdge.x, facing);
      float many = max(smoothstep(0.3, 0.7, cloud(b * 3.1 + vWhat.y * 1.9)), uOldEdge.y * flakes);
      float few = smoothstep(0.35, 0.7, cloud(b * 1.7 + vWhat.y * 2.7));
      vec3 fineOf = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldCells);
      float gone = fineOf.x * speck(bq * uOldCells.x, uOldShare.x * many, uOldSize.x, own + 21.0);
      // The wider two are ragged: their places are pushed about by a cloud a little finer than they are.
      vec3 rag = vec3(cloud(b * uOldCells.z * 2.3 + vWhat.y + 3.0), cloud(b * uOldCells.z * 2.3 + vWhat.y + 11.0), cloud(b * uOldCells.z * 2.3 + vWhat.y + 19.0)) - 0.5;
      vec3 ragMid = vec3(cloud(b * uOldCells.y * 2.3 + vWhat.y + 5.0), cloud(b * uOldCells.y * 2.3 + vWhat.y + 13.0), cloud(b * uOldCells.y * 2.3 + vWhat.y + 23.0)) - 0.5;
      gone = max(gone, fineOf.y * speck(bp * uOldCells.y + 0.5 * ragMid, uOldShare.y * many, uOldSize.y, own + 37.0));
      gone = max(gone, fineOf.z * speck(bq.zxy * uOldCells.z + 0.7 * rag, uOldShare.z * few, uOldSize.z, own + 53.0));
      col = mix(col, soft * pow(vLacquer, vec3(uOldGone.y)) * uOldGone.x, gone);
      // The worn lacquer of O1's fourth tile: the lacquer is gone in places and the silver stands bare there,
      // grey, dull, tarnished and grained. How much of it a ball has is a number of the ball: of that, one share
      // is one ragged place (where it lies is a number of the ball too), as wide as a round patch that fills
      // that share of the ball's face inside 0.85 of its radius; the rest is spread over the whole ball in
      // lesser patches and flecks, to the foot and round every side.
      // Its wear and where that lies are of the ball's whole number (own, at the head of main): the same at every
      // pixel of the ball.
      float wear = mix(uOldBare.x, uOldBare.y, hash3(vec3(own, 4.3, 5.1)));
      float much = wear / max(uOldBare.y, 1e-3);
      float reach = asin(sqrt(clamp(0.7225 * wear * uOldLeft.w, 0.0, 1.0)));
      float about = 6.2832 * hash3(vec3(own, 8.3, 3.3));
      float high = mix(uOldBareIs.z, uOldBareIs.w, hash3(vec3(own, 3.9, 6.5)));
      vec3 mid = vec3(cos(about) * sqrt(1.0 - high * high), high, sin(about) * sqrt(1.0 - high * high));
      float far = acos(clamp(dot(b, mid), -1.0, 1.0)) / max(reach, 1e-3);
      // Its edge is torn by clouds at three widths, so that islands of silver stand off it and bays of lacquer
      // reach into it. A cloud finer than two pixels to its cell is left out (its mean stands for it), so that a
      // far ball's place has a plainer edge and no weave of half seen cells.
      vec2 tornFine = 1.0 - smoothstep(0.25, 0.5, length(fwidth(b)) * uOldBareIs.x * vec2(2.6, 6.5));
      float torn = uOldTears.x * cloud(b * uOldBareIs.x + vWhat.y + 40.0) + uOldTears.y * mix(0.5, cloud(b * uOldBareIs.x * 2.6 + vWhat.y + 47.0), tornFine.x) + uOldTears.z * mix(0.5, cloud(b * uOldBareIs.x * 6.5 + vWhat.y + 59.0), tornFine.y);
      float field = far + uOldBare.w * (2.0 * torn - 1.0);
      // The edge is as soft as the settings say and no narrower than a pixel, and never wider than a quarter of
      // the place's half width: the lacquer beyond it is whole.
      float edge = uOldBareIs.y + min(0.5 * fwidth(field), 0.25);
      float bare = step(1e-3, wear) * (1.0 - smoothstep(1.0 - edge, 1.0 + edge, field));
      // How deep in the silver a pixel lies: none at the edge of its place, whole a way inside. The silver is
      // tarnished darkest along its edges.
      float deep = 1.0 - smoothstep(1.0 - uOldTarnish.x, 1.0, field);
      // The lesser patches, over the whole ball: where a slow cloud of the ball's own stands over a height that
      // falls as the ball is more worn (a ball not worn has none, by the step of its wear; one a little worn next
      // to none: the cloud seldom stands so high). The clouds that tear the place's edge tear theirs.
      float lesserFine = 1.0 - smoothstep(0.25, 0.5, length(fwidth(b)) * uOldLesser.x * 2.3);
      float lay = 0.6 * cloud(b * uOldLesser.x + vWhat.y + 61.0) + 0.4 * mix(0.5, cloud(b * uOldLesser.x * 2.3 + vWhat.y + 67.0), lesserFine) + uOldLesser.w * (torn - 0.5);
      float over = mix(uOldLesser.y, uOldLesser.z, much);
      float layEdge = 0.012 + min(0.5 * fwidth(lay), 0.05);
      bare = max(bare, step(1e-3, wear) * smoothstep(over - layEdge, over + layEdge, lay));
      deep = max(deep, smoothstep(over, over + 0.14 * uOldTarnish.x, lay));
      // Flecks of silver over the whole ball at two widths, in clusters, as many as the ball is worn: the wider
      // pushed about by the widest spots' clouds, and each made ragged by the middle spots' clouds, which are
      // finer than a fleck: no fleck is a round dot. Where the share of cells is none, no cell is asked (one in
      // two thousand would answer).
      float clusters = much * smoothstep(0.3, 0.7, cloud(b * 2.1 + vWhat.y * 1.3 + 71.0));
      vec2 fleckFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldFleck.xz);
      float fleck = fleckFine.x * step(1e-3, clusters) * speck(bq.yzx * uOldFleck.x + uOldSilver.w * rag + uOldRagged.x * ragMid, uOldFleck.y * clusters, uOldIsles.z, own + 83.0);
      fleck = max(fleck, fleckFine.y * step(1e-3, clusters) * speck(bp.zxy * uOldFleck.z + uOldRagged.y * ragMid.yzx, uOldFleck.w * clusters, uOldIsles.z, own + 97.0));
      // The edge of the place and of every lesser patch is torn in fine flakes: flakes of silver stand off it and
      // flakes of lacquer are left along it inside, thickest at the edge and none a band away.
      float along = step(1e-3, wear) * max(1.0 - smoothstep(0.0, uOldIsles.w, abs(field - 1.0)), 1.0 - smoothstep(0.0, 0.14 * uOldIsles.w, abs(lay - over)));
      float flakeFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldIsles.x);
      fleck = max(fleck, flakeFine * step(1e-3, along) * speck(bp * uOldIsles.x + 0.5 * rag.yzx + uOldRagged.z * ragMid.zxy, uOldIsles.y * along, uOldIsles.z, own + 103.0));
      bare = max(bare, fleck);
      deep = max(deep, fleck);
      // Islands of lacquer are left in it, small and many, ragged as the spots are, and the flakes along its edge.
      // An island left in the bare silver is no mirror either: it is the lacquer lit by what falls on it, a
      // bright red on O1's red ball.
      float leftFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldLeft.x);
      float left = leftFine * speck(bq.zxy * uOldLeft.x + uOldSilver.w * rag.zxy, uOldLeft.y, uOldLeft.z, own + 89.0);
      left = max(left, flakeFine * step(1e-3, along) * speck(bq * uOldIsles.x + 0.5 * rag + uOldRagged.z * ragMid, uOldIsles.y * along, uOldIsles.z, own + 109.0));
      // The spots stay in it as they are. The bare silver is no mirror: it is a dull face, lit by what
      // falls on it from all its side of the room (as the crown's sheet is, so it is not black where it faces a
      // dark place), with a share of the soft copy, in its own grey, under the face of the glass.
      bare *= 1.0 - gone;
      if (bare > 0.0) {
        // The tarnish: darker and warmer toward the edges of the silver and in slow blotches inside it, and a
        // fine grain of dark places over all of it (left out where a grain is finer than a pixel: its mean stands
        // for it).
        float grainFine = 1.0 - smoothstep(0.25, 0.5, length(fwidth(b)) * uOldGrain.x);
        // The grain is of single round dark places, one to a cell or none, each anywhere in its cell and of its
        // own size (no cloud, which draws it in soft patches); uOldGrain.w is their mean over a face.
        float grain = mix(uOldGrain.w, speck(bp * uOldGrain.x + vWhat.y + 113.0, 0.8, 0.7, own + 131.0), grainFine);
        float dark = max(1.0 - deep, uOldGrain.z * smoothstep(0.4, 0.75, cloud(bq * uOldGrain.y + vWhat.y + 127.0)));
        vec3 tarnish = mix(vec3(1.0), uOldWarm, max(dark, grain)) * (1.0 - uOldTarnish.y * dark) * (1.0 - uOldTarnish.z * grain);
        vec3 falls = fallsOn(vWorld, n, uLods - 1.0);
        // The bare silver is thin where the silvering is thin: the slow clouds darken it as they do the mirror.
        vec3 worn = uOldSilver.rgb * tarnish * (1.0 - thin.y * smoothstep(0.35, 0.8, m)) * mix(falls, dim, uOldBare.z);
        col = mix(col, seen * face + (1.0 - face) * mix(worn, falls * vLacquer * uOldTarnish.w, left), bare);
      }
      // Chips where the lacquer is gone and the silver shows uncoloured: the white specks of O3's drop.
      float chipFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldChips.x);
      float chip = chipFine * speck(bp.yzx * uOldChips.x, uOldChips.y, uOldChips.z, own + 71.0);
      col = mix(col, (seen + soft) * uOldChips.w, chip);
      // The silvering stands inside a wall of clear glass: outside its edge the ball is the glass and its lacquer.
      // It mirrors the room as plain glass does and shows the lacquer in the room's soft light.
      col = mix(col, seen * face + soft * vLacquer * uOldWall.z, 1.0 - smoothstep(uOldWall.x - uOldWall.y, uOldWall.x, facing));
    }
    // The dust lies on the ball's upper side, thickest under the cap and thinned out a third of the way down. That
    // side is laid flat about the ball's top with its areas kept, so the specks lie as thick wherever the share says.
    vec2 lay = b.xz * sqrt(2.0 / max(1.0 + b.y, 0.2)) * uDust.x;
    float band = smoothstep(uDustAt.x, uDustAt.y, b.y);
    float lies = uDust.y * band * band;
    float dustFine = 1.0 - smoothstep(0.12, 0.45, length(fwidth(lay)));
    float dust = dustFine * max(dustSpecks(lay, lies, uDust.z, own + 3.1), uHair.w * dustHairs(lay * uHair.x + 4.7, uHair.y * band, uHairIs, own + 8.7));
    col = mix(col, soft * uDust.w, dust);
  } else {
    // The pressed brass sheet, the brass wire of the loop, the steel wire of the hook. The sheet is dull: most of
    // its light is the room's soft light, it carries the fine marks of its press and the dark patches of its age.
    if (dot(n, eye) < 0.0) n = -n;
    bool sheet = vWhat.x < 1.5;
    bool steel = vWhat.x > 2.5;
    // The plain cup and the loop over it keep the brass they were taken in beside M1; the crown and its loop wear
    // the old brass of the tiles, and the crown's sheet is matte.
    bool cup = sheet && vWhat.x > 1.125;
    vec3 metal = steel ? uSteel.rgb : (abs(fract(vWhat.x + 0.5) - 0.75) < 0.125 ? uCup : uBrass);
    vec4 dull = cup ? vec4(uCupIs.y, uCupIs.z, uDull.z, uCupIs.w) : uDull;
    float rough = sheet ? (cup ? uCupIs.x : uBrassIs.x) : (steel ? uSteel.a : uBrassIs.y);
    float up = n.y;
    if (!sheet && !steel && !(abs(fract(vWhat.x + 0.5) - 0.75) < 0.125)) metal *= uLoopKeeps;${cures.loop ? `
    // The standing cap: the crown's wire is turned toward its own grey (O1's wire is the greyer).
    if (!sheet && !steel && !(abs(fract(vWhat.x + 0.5) - 0.75) < 0.125)) metal = mix(metal, vec3(dot(metal, vec3(0.2126, 0.7152, 0.0722))), uCapCure.y);` : ''}${aged ? `
    // The word agedbrass: the crown's wire is an aged brown brass (M1's ring), not the tiles' brass greyed.
    if (!sheet && !steel && !(abs(fract(vWhat.x + 0.5) - 0.75) < 0.125)) metal = uAgedBrass.rgb;` : ''}${capm ? `
    // The word capmetal, the crown's sheet: more of its light is a mirror's. The round its top turns over into its
    // side with is rubbed smooth, as a turned edge of sheet is: there the sheet is nearly all mirror and a narrow
    // one, so the lamp the round leans to stands in it as a line of light, and no lamp gives no line. No light is
    // added and none is multiplied: the line is the room's own picture read by the lean. A cap small in the picture
    // keeps the sheet's one metal, so a round thinner than a pixel does not glitter.
    if (sheet && !cup) {
      float up0 = dot(n, normalize(vShape.xyz));
      float capRound = smoothstep(uCapRound.x, uCapRound.y, up0) * (1.0 - smoothstep(uCapRound.z, uCapRound.w, up0)) * (1.0 - smoothstep(uCapFar.x, uCapFar.y, length(fwidth(vField))));
      dull.x = mix(uCapMetal.x, uCapMetal.z, capRound);
      rough = mix(uCapMetal.y, uCapMetal.w, capRound);
    }` : ''}
    if (sheet) {
      float mark = sin(vField.y * uBrassIs.z + 3.0 * sin(atan(vField.z, vField.x) * 5.0 + vWhat.y));
      n = normalize(n + vec3(0.0, uBrassIs.w * mark, 0.0));
    }
    // The crown's skirt is cut into tabs (O1): thin slits from the tips nearly to the rim, each tab narrowed to a
    // point at its tip, flat, and pressed. All of it is a rule on the round sheet: no corner more. vField is the
    // cap's own place, in its radii, its height over the ball's top.
    float pressed = 1.0;
    if (sheet && !cup && vField.y < uTabs.z + 0.04 && uTabs.x > 0.5) {
      float out1 = length(vField.xz);
      float turnOf = atan(vField.z, vField.x) * uTabs.x / 6.2831853;
      // Across the tab: 0 at its middle, half a tab at the slit, in turns of a tab and then in cap radii.
      float g = fract(turnOf + 0.5) - 0.5;
      float half1 = 3.14159265 / uTabs.x * out1;
      float across = abs(g) * 2.0 * half1;
      float high = vField.y - uTabs.y;
      // How wide the tab is at this height: whole less the slit, narrowed to its point over the tip.
      float wide = mix(uTabsIs.y, half1 - uTabsIs.x, smoothstep(0.0, 1.0, clamp(high / uTabs.w, 0.0, 1.0)));
      // Over the slits' end the sheet is whole. d: how far inside the sheet this place is (under 0: in a cut).
      float d = vField.y > uTabs.z ? length(vec2(max(half1 - across - uTabsIs.x, 0.0), vField.y - uTabs.z)) : wide - across;
      float px = max(length(fwidth(vField)), 1e-5);
      float gap = 2.0 * (half1 - wide);
      // Between the points the sheet is cut through and the neck of glass shows; over them the slit is the dark
      // inside of the cap, where no light comes. A cut narrower than a pixel is a dark line as much fainter.
      if (d < 0.0 && high < 0.7 * uTabs.w && gap > 1.5 * px) discard;
      pressed *= 1.0 - uTabsIs.w * clamp(0.5 - d / px, 0.0, 1.0) * min(1.0, gap / px);
      // The cut's edge is a dark line where it is wide enough to be seen.
      pressed *= mix(1.0, 0.75 + 0.25 * smoothstep(0.0, 0.03, d), 1.0 - smoothstep(0.3, 1.0, px / 0.03));
      // A tab lies flat: the way it faces is turned toward its middle's.
      vec3 upright = vShape.xyz;
      vec3 along = normalize(cross(n, upright));
      // Under the rim's band the wall is round again: the tab's own look dies out there and at its edge.
      float tab = (1.0 - smoothstep(uTabs.z - 0.08, uTabs.z, vField.y)) * smoothstep(0.0, 0.035, d);
      float lean = g * 6.2831853 / uTabs.x * uTabsIs.z * (1.0 - smoothstep(uTabs.z - 0.08, uTabs.z + 0.04, vField.y));
      n = normalize(n * cos(lean) - along * sin(lean));
      // The pressing: a figure of four bosses raised from a field.
      // A pressing finer than a pixel is left out and its mean kept.
      vec2 at = vec2(g * 2.0, clamp(high / max(uTabs.z - uTabs.y, 1e-3), 0.0, 1.0));
      float fine = 1.0 - smoothstep(0.03, 0.09, px);
      vec2 e = vec2(0.03, 0.0);
      float h0 = bosses(at);
      vec2 slope = vec2(bosses(at + e.xy) - h0, bosses(at + e.yx) - h0) / e.x;
      n = normalize(n - tab * fine * uPress.x * (slope.x * along + slope.y * upright));
      // The field holds the dark and the bosses' tops are rubbed bright; 0.94 of a tab is field, and the mean is
      // kept, so that a cap too far for its pressing to be drawn is of the sheet's own colour.
      pressed *= mix(1.0, (1.0 - uPress.y * (1.0 - h0)) / (1.0 - uPress.y * 0.94), tab * fine);${cures.crown ? `
      // Under its word the field between the bosses holds a dark of its own (O1's patina in the pressed places);
      // the bosses' tops keep their light, and it dies out with the pressing.
      pressed *= 1.0 - uCapCure.x * (1.0 - h0) * tab * fine;` : ''}
    }
    if (sheet && !cup) {
      // The die's pebbling, all over the crown.
      float grainFine = 1.0 - smoothstep(0.2, 0.55, length(fwidth(vField)) * uPress.w);
      vec3 pebble = smoothstep(0.3, 0.7, vec3(cloud(vField * uPress.w + vWhat.y), cloud(vField * uPress.w + vWhat.y + 17.0), cloud(vField * uPress.w + vWhat.y + 31.0))) - 0.5;
      n = normalize(n + grainFine * uPress.z * pebble);
      // A pebble's top is rubbed bright and the pit beside it holds the dark: the mean is kept.
      pressed *= 1.0 + grainFine * uPress.z * 2.0 * pebble.x;
    }
    float facing = clamp(dot(n, eye), 0.0, 1.0);
    // A wire is thinner than a few pixels: its edge, where the glancing light would be a whole bulb, is held back,
    // or the wire glitters in single pixels.
    float face = pow(1.0 - (sheet ? facing : max(facing, uSteelIs.z)), 5.0);
    vec3 light = room(vWorld, reflect(-eye, n), rough * uLods);
    float keeps = 1.0;
    if (sheet) {
      float worn = smoothstep(0.35, 0.75, cloud(vField * dull.z + vWhat.y));
      keeps = 1.0 - dull.y * worn;
      vec3 falls = cup ? room(vWorld, n, uLods - 1.0) : fallsOn(vWorld, n, uLods - 1.0);
      light = mix(light, falls * dull.w, dull.x) * keeps;
      face *= 1.0 - dull.x;
    } else {
      // A wire a few pixels wide turns half round within them, so one pixel would mirror the fire and the next the
      // dark fir: the thinner it is in the picture, the more of its light is the room's soft light (uThin), and a
      // wire seen close keeps its glint.
      float thin = smoothstep(uThin.x, uThin.y, turns);
      float share = steel ? max(uSteelIs.x, thin) : thin;
      ${glint ? `// The word hookglint: a part of the steel's soft light is the room along the mirrored ray at a broad blur, so
      // a thin wire has a light side and a dark one; one broad look-up cannot glitter in single pixels.
      vec3 softly = room(vWorld, n, uLods - 1.0) * (steel ? uSteelIs.y : 1.0);
      if (steel) softly = mix(softly, room(vWorld, reflect(-eye, n), max(uLods - 1.0 - uHookGlint.y, 0.0)) * uSteelIs.y, uHookGlint.x * (1.0 - smoothstep(uHookLine.y, uHookLine.z, turns)));
      if (steel) softly *= mix(1.0, uHookGlint.w, thin);
      if (steel) share = max(uSteelIs.x * uHookGlint.z, thin);
      if (steel) light = room(vWorld, reflect(-eye, n), rough * uHookLine.x * uLods);
      light = mix(light, softly, share);` : `light = mix(light, room(vWorld, n, uLods - 1.0) * (steel ? uSteelIs.y : 1.0), share);`}${aged ? `
      // The word agedbrass, the crown's wire: a share of its light is the room's soft light however wide it stands,
      // darker on its inner side, turned into the ring; its mirror is narrower where it stands wide, a line of light.
      if (!steel && !(abs(fract(vWhat.x + 0.5) - 0.75) < 0.125)) {
        share = max(uAgedSoft.x, thin);
        float fromMiddle = length(vec2(vField.x, vField.y - uAgedRing.x));
        float hollow = mix(uAgedSoft.z, 1.0, smoothstep(uAgedRing.y - uAgedRing.z, uAgedRing.y + uAgedRing.z, fromMiddle));
        // Drawing 3: a part of its soft light is the room along the mirrored ray at a broad blur, as the hook's glint:
        // a side toward the lamp and a side turned from it. It dies out as the wire thins; a broad look-up cannot glitter.
        vec3 softly = mix(room(vWorld, n, uLods - 1.0), room(vWorld, reflect(-eye, n), max(uLods - 1.0 - uAgedSides.y, 0.0)), uAgedSides.x * (1.0 - smoothstep(uAgedSides.z, uAgedSides.w, turns)));
        light = mix(room(vWorld, reflect(-eye, n), rough * mix(uAgedBrass.a, 1.0, thin) * uLods), softly * uAgedSoft.y * hollow, share);
      }` : ''}
      face *= 1.0 - share;
    }
    keeps *= pressed;
    col = light * pressed * mix(metal, vec3(1.0), face);
    // The strand's bulbs light the brass and the wire near them, read from the pool. The ball with its own picture
    // reads none of it in its wire, its hook and its plain cup: its picture holds the bulbs, and a bulb reaches a
    // ball from one place only. Its crown's matte sheet alone takes a share of the pool there (uMatte.z): a bulb
    // in a small soft copy of a picture lights no matte sheet, and the picture holds the fir the bulbs light.
    float pooled = uOwn < 0.5 ? 1.0 : (sheet && !cup ? uMatte.z : 0.0);
    if (pooled > 0.0) {
      vec3 at = (uToTree * vec4(vWorld, 1.0)).xyz;
      vec3 lit = bulbFarAt(at) * uPoolMetal.z;
      if (uBulbPool.w > 0.5) {
        vec4 bulbTo[4];
        vec3 bulbLight[4];
        int bulbs = bulbsAt(at, bulbTo, bulbLight);
        vec3 nt = normalize(mat3(uToTree) * n);
        // A wire is thinner than a few pixels: it takes a bulb's light whatever way it faces, as the strand's own wire does.
        for (int i = 0; i < bulbs; i += 1) lit += bulbLight[i] * (sheet ? uPoolMetal.x + (1.0 - uPoolMetal.x) * max(dot(nt, bulbTo[i].xyz), 0.0) : uPoolMetal.y);
      }
      col += lit * metal * keeps * pooled;
    }
    if (sheet && vWhat.x > 1.125 && up < 0.6) {
      // The side of a plain cup: one scuffed patch, a faint haze under a knot of dark hairlines, and fine scratches
      // beside, some bright and some dark. A line thinner than a pixel is drawn a pixel wide and as much fainter,
      // and none at all from far off.
      vec2 at = vec2(atan(vField.z, vField.x), vField.y);
      float turned = at.x - (hash3(vec3(own, 3.3, 8.1)) - 0.5) * 6.2831853;
      turned -= 6.2831853 * floor(turned / 6.2831853 + 0.5);
      vec2 from = vec2(turned, at.y - 0.5 * (uScratchIs.x + uScratchIs.y));
      float haze = (1.0 - smoothstep(0.45, 1.0, length(from / uScuff.xy))) * smoothstep(0.2, 0.55, cloud(vField * 6.0 + vWhat.y * 0.9));
      col *= 1.0 - uScuffIs.z * haze;
      float px = length(fwidth(vField));
      float wide = max(uScratch.z, px);
      float fine = uScratch.z / wide * (1.0 - smoothstep(2.0, 5.0, px / uScratch.z));
      vec2 mark = scratches(at, wide, own) * vec2(fine, 1.0);
      col = mix(col, mark.y > 0.5 ? room(vWorld, n, uLods - 1.0) * metal * uScuff.w : col * uScuff.z, mark.x);
      col = mix(col, col * uScuff.z, fine * scuffLines(from, wide, own));
    }
    if (sheet) {
      // Dust lies on the cap's own top as on the shoulder.
      vec2 lay = vField.xz * uDust.x;
      float dust = (1.0 - smoothstep(0.12, 0.45, length(fwidth(lay)))) * dustSpecks(lay, uDust.y * smoothstep(0.6, 0.9, up), uDust.z, own + 5.9);
      col = mix(col, room(vWorld, n, uLods - 2.0) * uDust.w, dust);
    }
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

/** One picture of the room: the six faces the balls read (front) and the six being taken (back). */
interface Picture {
  /** The width of a face in pixels. */
  size: number;
  front: THREE.WebGLCubeRenderTarget;
  back: THREE.WebGLCubeRenderTarget;
  cube: THREE.CubeCamera;
  /** True once the front holds a whole picture. */
  whole: boolean;
  /** The scene's time the front was begun at; null: it is to be made anew. */
  at: number | null;
  /** The face the back waits for: 0 when no take is under way. */
  face: number;
  /** The time the back was begun at. */
  begun: number;
  /** The ball the front and the back are taken for (the own picture), or -1. */
  of: number;
  backOf: number;
  /** Where the front and the back were taken, in the room's box. */
  frontAt: THREE.Vector3;
  backAt: THREE.Vector3;
  /** What the back has cost so far. */
  cost: { draws: number; triangles: number; mostFace: number };
}

const pictureTarget = (size: number): THREE.WebGLCubeRenderTarget =>
  new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });

/**
 * The own picture at another width: its faces are let go and made anew, and it is to be taken anew. At the settings'
 * width it has a front and a back, as the live app needs them (one is read while the other is taken, a face a
 * frame). A wider one is only ever taken whole, within one frame, with no ball drawn meanwhile: it is one set of
 * faces, taken into and read from, so the card holds it once.
 */
function resizeOwn(pic: Picture, size: number): void {
  if (pic.size === size) return;
  pic.front.dispose();
  if (pic.back !== pic.front) pic.back.dispose();
  pic.size = size;
  pic.front = pictureTarget(size);
  pic.back = size > ornamentSettings.picture.ownSize ? pic.front : pictureTarget(size);
  pic.whole = false;
  pic.at = null;
  pic.of = -1;
  pic.backOf = -1;
  pic.face = 0;
}

// The two pictures are kept from one build of the balls to the next, so that hanging or moving an ornament does
// not leave the live app without a picture while a new one is taken.
let kept: { shared: Picture; own: Picture } | null = null;
function pictures(): { shared: Picture; own: Picture } {
  if (kept) return kept;
  const P = ornamentSettings.picture;
  const picture = (size: number, near: number): Picture => {
    const front = pictureTarget(size);
    return { size, front, back: pictureTarget(size), cube: new THREE.CubeCamera(near, P.far, front), whole: false, at: null, face: 0, begun: 0, of: -1, backOf: -1, frontAt: new THREE.Vector3(), backAt: new THREE.Vector3(), cost: { draws: 0, triangles: 0, mostFace: 0 } };
  };
  kept = { shared: picture(P.size, 0.05), own: picture(P.ownSize, P.near) };
  return kept;
}

// The word fineroom: the shared picture taken a second time, finer, for a frame drawn whole that is high enough. One
// set of faces, taken into and read from within one frame, as the wide own picture is; made when first asked for.
let keptFine: Picture | null = null;
function finePicture(): Picture {
  if (keptFine) return keptFine;
  const front = pictureTarget(fineRoom.faces);
  keptFine = { size: fineRoom.faces, front, back: front, cube: new THREE.CubeCamera(0.05, ornamentSettings.picture.far, front), whole: false, at: null, face: 0, begun: 0, of: -1, backOf: -1, frontAt: new THREE.Vector3(), backAt: new THREE.Vector3(), cost: { draws: 0, triangles: 0, mostFace: 0 } };
  return keptFine;
}

/**
 * What the drawing reads of each ball: six fours of numbers to a ball. Its place and radius; its lacquer and the
 * number of its finish (finishNumber); its cap's radius, the turn of its loop and the number its marks are laid by;
 * its hook's foot and length; the way its shank runs and whether its cap is the plain cup; the way its stem runs.
 */
export function ballRows(balls: readonly PlacedBall[]): Float32Array {
  const data = new Float32Array(Math.max(1, balls.length) * WIDE * 4);
  balls.forEach((ball, i) => {
    const hook = hookOf(ball);
    const lacquer = lacquerOf(ball.colour, ball.finish);
    // The loop stands across the hook: the cap's own x runs the way the stem does, as seen from above.
    const flat = Math.sqrt(hook.across[0] * hook.across[0] + hook.across[2] * hook.across[2]);
    const turn: [number, number] = flat > 1e-3 ? [hook.across[0] / flat, hook.across[2] / flat] : [1, 0];
    data.set([
      ball.centre[0], ball.centre[1], ball.centre[2], ball.radius,
      lacquer[0], lacquer[1], lacquer[2], finishNumber(ball),
      ball.capRadius, turn[0], turn[1], ageSeedOf(ball),
      hook.foot[0], hook.foot[1], hook.foot[2], hook.length,
      hook.along[0], hook.along[1], hook.along[2], ball.plainCap ? 1 : 0,
      hook.across[0], hook.across[1], hook.across[2], shapeCode(ball),
    ], i * WIDE * 4);
  });
  return data;
}

// Row 127: one keeper for each batch by its name, and one for the mesh that draws them. A list of balls let go
// leaves its materials here, and the next list takes them with its own numbers: no program is made again.
const keptBatches = new Map<string, (ask: Texts) => Lent<THREE.ShaderMaterial>>();
function keptFor(name: string): (ask: Texts) => Lent<THREE.ShaderMaterial> {
  let lend = keptBatches.get(name);
  if (!lend) {
    lend = keeper(ownTexts((ask) => new THREE.ShaderMaterial({ ...ask, side: THREE.DoubleSide })));
    keptBatches.set(name, lend);
  }
  return lend;
}
const keptDrawer = keeper<THREE.MeshBasicMaterial, null>({
  make: () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }),
  fits: () => true,
  set() {},
});

/** Lets the two pictures of the room go: a test's or a tool's end. */
export function disposePictures(): void {
  if (!kept) return;
  for (const p of [kept.shared, kept.own]) {
    p.front.dispose();
    p.back.dispose();
  }
  kept = null;
  keptFine?.front.dispose();
  keptFine = null;
}

export function buildRealBalls(balls: readonly PlacedBall[], ask: BallsAsk): RealBalls {
  const S = ornamentSettings;
  const count = balls.length;
  const group = new THREE.Group();
  group.name = 'glass balls';
  group.userData = { part: 'ornaments' };

  // What the drawing reads of each ball: six fours of numbers.
  const data = ballRows(balls);
  const ballTex = new THREE.DataTexture(data, WIDE, Math.max(1, count), THREE.RGBAFormat, THREE.FloatType);
  ballTex.needsUpdate = true;

  // The bulbs each ball mirrors: to a ball, `most` pairs of fours: where the bulb is and its half width, then its light.
  const G = S.lights;
  // How many a ball is told at the most: the gleam's count while its word is on, read here once (bulbsMost).
  const most = bulbsMost();
  // How many places a ball's row holds: `most`, and the Satin's own list of points past them while that word is on (bulbsRow).
  const row = bulbsRow();
  const lightData = new Float32Array(Math.max(1, count) * row * 8);
  const lightTex = new THREE.DataTexture(lightData, row * 2, Math.max(1, count), THREE.RGBAFormat, THREE.FloatType);
  lightTex.needsUpdate = true;
  // For each ball's each place: which mesh the bulb is of, which bulb, and how dim its distance makes it.
  const lightOf = new Int32Array(Math.max(1, count) * row * 2).fill(-1);
  const lightDim = new Float32Array(Math.max(1, count) * row);
  let bulbMeshes: readonly THREE.InstancedMesh[] = [];
  let bulbKey = '';

  // The two pictures of the room.
  const P = S.picture;
  const kept = pictures();
  // What the pictures see: the frame's own layer, and the studio's where one is named.
  for (const pic of [kept.shared, kept.own]) {
    pic.cube.layers.set(0);
    if (ask.studio !== undefined) pic.cube.layers.enable(ask.studio);
  }
  // The room may have changed since the pictures were taken for the balls that hung before: both are made anew.
  // What the shared one holds is shown meanwhile; the own one was another ball's.
  kept.shared.at = null;
  kept.own.at = null;
  kept.own.whole = false;
  kept.own.of = -1;
  kept.own.face = 0;

  let space = ask.space;
  let level = 1;
  // The pool of the tree's bulbs; with none handed in, one with no bulb in it, which lights nothing and is let go here.
  const ownPool = ask.pool ? null : emptyPool();
  const pool = ask.pool ?? ownPool!;
  const M = S.mirror;
  const brass = S.brass;
  const steel = S.steel;
  const common = {
    tBalls: { value: ballTex },
    tLights: { value: lightTex },
    uLights: { value: new THREE.Vector3(0, G.gain, G.least) },
    uToBox: { value: new THREE.Matrix4() },
    uFromBox: { value: new THREE.Matrix3() },
    uBoxMin: { value: new THREE.Vector3() },
    uBoxMax: { value: new THREE.Vector3() },
    uToTree: { value: new THREE.Matrix4() },
    uCone: { value: new THREE.Vector3(ask.crown?.height ?? 0, ask.crown?.slope ?? 0, ask.crown?.low ?? 0) },
    uCrown: { value: new THREE.Vector4(0, 0, 0, ask.crown ? S.crown.thick : 0) },
    uGlass: { value: M.glass },
    uWave: { value: new THREE.Vector2(M.wave.turn, M.wave.count) },
    uPits: { value: new THREE.Vector3(M.pits.cells / 2, M.pits.share, M.pits.size) },
    uPitRag: { value: new THREE.Vector4(M.pits.rag[0], M.pits.rag[1], M.pits.fine[0], M.pits.fine[1]) },
    uPitLaw: { value: new THREE.Vector4(M.pits.least, M.pits.skew, M.pits.core, M.pits.thick) },
    uPitForm: { value: new THREE.Vector4(M.pits.dash[0], M.pits.dash[1], M.pits.split[0], M.pits.split[1]) },
    uPitFields: { value: new THREE.Vector4(M.pits.fields.from, M.pits.fields.to, M.pits.fields.across, M.pits.fields.bare) },
    uPitLay: { value: new THREE.Vector4(M.pits.lay.stray, M.pits.dash[2], M.pits.lay.oval, M.pits.lay.gains) },
    uPitPale: { value: new THREE.Vector3(M.pits.pale.from, M.pits.pale.to, M.pits.pale.least) },
    uPitCore: { value: new THREE.Vector4(M.pits.small.core, M.pits.small.from, M.pits.small.to, M.pits.edge) },
    uPitFar: { value: new THREE.Vector2(M.pits.far[0], M.pits.far[1]) },
    uOldPits: { value: new THREE.Vector4(...S.mercury.pits.keeps, S.mercury.pits.size) },
    uOldPitShare: { value: S.mercury.pits.share },
    uPitKeeps: { value: new THREE.Vector3(...M.pits.keeps) },
    uMottle: { value: new THREE.Vector3(M.mottle.cells / 2, M.mottle.deep, M.mottle.haze) },
    uDust: { value: new THREE.Vector4(M.dust.cells, M.dust.share, M.dust.size, M.dust.gives) },
    uHair: { value: new THREE.Vector4(1 / M.dust.hairs.every, M.dust.hairs.share, 0, M.dust.hairs.gives) },
    uHairIs: { value: new THREE.Vector3(M.dust.hairs.reach[0], M.dust.hairs.reach[1], M.dust.hairs.thick) },
    uDustAt: { value: new THREE.Vector2(M.dust.from, M.dust.to) },
    uRim: { value: new THREE.Vector3(M.rim.wide, M.rim.deep, M.rim.keeps) },
    uOldMilk: { value: new THREE.Vector3(S.mercury.milk.soft, S.mercury.milk.copy, S.mercury.milk.veil) },
    uOldWorn: { value: new THREE.Vector3(S.mercury.worn.cells / 2, S.mercury.worn.deep, S.mercury.worn.haze) },
    uOldCells: { value: new THREE.Vector3(...S.mercury.spots.cells).multiplyScalar(0.5) },
    uOldShare: { value: new THREE.Vector3(...S.mercury.spots.share) },
    uOldSize: { value: new THREE.Vector3(...S.mercury.spots.size) },
    uOldGone: { value: new THREE.Vector2(S.mercury.spots.gives, S.mercury.spots.deep) },
    uOldThin: { value: new THREE.Vector3(S.mercury.thin.from, S.mercury.thin.to, S.mercury.thin.white) },
    uOldDeep: { value: new THREE.Vector3(S.mercury.thick.over, S.mercury.thick.keeps, S.mercury.thick.veil) },
    uOldWall: { value: new THREE.Vector3(S.mercury.wall.from, S.mercury.wall.soft, S.mercury.wall.gives) },
    uOldEdge: { value: new THREE.Vector2(S.mercury.wall.flakes, S.mercury.wall.thick) },
    uOldBare: { value: new THREE.Vector4(S.mercury.bare.share[0], S.mercury.bare.share[1], S.mercury.bare.mirror, S.mercury.bare.torn) },
    uOldBareIs: { value: new THREE.Vector4(S.mercury.bare.cells / 2, S.mercury.bare.edge, S.mercury.bare.at[0], S.mercury.bare.at[1]) },
    uOldSilver: { value: new THREE.Vector4(...S.mercury.bare.silver, S.mercury.bare.flecks.rag) },
    uOldIsles: { value: new THREE.Vector4(S.mercury.bare.flakes.cells / 2, S.mercury.bare.flakes.share, S.mercury.bare.flakes.size, S.mercury.bare.flakes.band) },
    uOldLeft: { value: new THREE.Vector4(S.mercury.bare.left.cells / 2, S.mercury.bare.left.share, S.mercury.bare.left.size, S.mercury.bare.main) },
    uOldLesser: { value: new THREE.Vector4(S.mercury.bare.lesser.cells / 2, S.mercury.bare.lesser.none, S.mercury.bare.lesser.most, S.mercury.bare.lesser.torn) },
    uOldFleck: { value: new THREE.Vector4(S.mercury.bare.flecks.cells[0] / 2, S.mercury.bare.flecks.share[0], S.mercury.bare.flecks.cells[1] / 2, S.mercury.bare.flecks.share[1]) },
    uOldTarnish: { value: new THREE.Vector4(S.mercury.bare.tarnish.wide, S.mercury.bare.tarnish.dark, S.mercury.bare.tarnish.grain, S.mercury.bare.left.bright) },
    uOldGrain: { value: new THREE.Vector4(S.mercury.bare.tarnish.cells / 2, S.mercury.bare.tarnish.blotches / 2, S.mercury.bare.tarnish.blotch, S.mercury.bare.tarnish.mean) },
    uOldWarm: { value: new THREE.Vector3(...S.mercury.bare.tarnish.warm) },
    uOldTears: { value: new THREE.Vector3(...S.mercury.bare.tears) },
    uOldRagged: { value: new THREE.Vector3(S.mercury.bare.flecks.ragged[0], S.mercury.bare.flecks.ragged[1], S.mercury.bare.flakes.ragged) },
    uOldChips: { value: new THREE.Vector4(S.mercury.chips.cells / 2, S.mercury.chips.share, S.mercury.chips.size, S.mercury.chips.gives) },
    uOldRim: { value: new THREE.Vector3(S.mercury.rim.wide, S.mercury.rim.deep, S.mercury.rim.keeps) },
    uSatin: { value: new THREE.Vector4(S.satin.gleam, S.satin.soft, S.satin.white[0], S.satin.white[1]) },
    uSatinIs: { value: new THREE.Vector3(S.satin.wide, S.satin.copy, 0) },
    uRibs: { value: new THREE.Vector4(S.ribs.deep, S.ribs.crease, S.ribs.fine[0], S.ribs.fine[1]) },
    ...ribsOwn(S.ribs.ends).uniforms,
    uQuilt: { value: new THREE.Vector3(S.quilt.deep, S.quilt.ends[0], S.quilt.ends[1]) },
    uDrop: { value: new THREE.Vector4(...dropIs()) },
    uQuiltFine: { value: new THREE.Vector2(S.quilt.fine[0], S.quilt.fine[1]) },
    uGlitter: { value: new THREE.Vector4(S.glitter.cells, S.glitter.pixels, ask.glitterLean ?? S.glitter.lean, S.glitter.doublings) },
    uGlitterIs: { value: new THREE.Vector4(ask.glitterCopy ?? S.glitter.copy, S.glitter.bulb, S.glitter.thin.cells, S.glitter.thin.deep) },
    uGlitterRim: { value: new THREE.Vector4(S.glitter.rim[0], S.glitter.rim[1], S.glitter.edge[0], S.glitter.edge[1]) },
    uGlitterDrift: { value: new THREE.Vector4(S.glitter.drift.cells, ask.glitterTilt ?? S.glitter.drift.tilt, S.glitter.faces, S.glitter.glint) },
    uGlitterLoose: { value: new THREE.Vector2(S.glitter.loose.share, S.glitter.loose.times) },
    uGlitterHue: { value: new THREE.Vector4(S.glitter.hue[0], S.glitter.hue[1], S.glitter.hue[2], S.glitter.grain) },
    uGlitterOf: { value: new THREE.Vector4(S.glitter.gives, S.glitter.white, S.glitter.soft, S.glitter.spark) },
    uBrass: { value: new THREE.Vector3(...brass.colour) },
    uBrassIs: { value: new THREE.Vector4(brass.capRough, brass.wireRough, S.brass.marks, S.brass.marksTurn) },
    uTabs: { value: new THREE.Vector4(S.cap.tabs.count, -S.cap.under, slitTop(), S.cap.tabs.tip) },
    uTabsIs: { value: new THREE.Vector4(capPressing().slit, S.cap.tabs.point, S.cap.tabs.facet, S.cap.tabs.dark) },
    uPress: { value: new THREE.Vector4(capPressing().turn, S.cap.press.hollow, capPressing().grain, capPressing().cells) },
    uLoopKeeps: { value: brass.wire },
    uDull: { value: new THREE.Vector4(brass.soft, brass.patina, S.brass.patches, brass.softKeeps) },
    uCup: { value: new THREE.Vector3(...brass.cup.colour) },
    uCupIs: { value: new THREE.Vector4(brass.cup.rough, brass.cup.soft, brass.cup.patina, brass.cup.softKeeps) },
    uMatte: { value: new THREE.Vector3(sin((brass.lean * Math.PI) / 180), cos((brass.lean * Math.PI) / 180), crownPool()) },
    ...capCureUniforms(),
    ...hookGlintUniforms(),
    ...agedBrassUniforms(),
    ...capMetalUniforms(),
    ...nearPitsUniforms(),
    uScratch: { value: new THREE.Vector4(brass.cup.sheaves, brass.cup.gap, brass.cup.thick, brass.cup.lines) },
    uScratchIs: { value: new THREE.Vector4(S.cap.cup.foot - S.cap.cup.under, S.cap.cup.tall - S.cap.cup.turn, brass.cup.reach[0], brass.cup.reach[1]) },
    uScuff: { value: new THREE.Vector4(brass.cup.scuff[0], brass.cup.scuff[1], brass.cup.dark, brass.cup.bright) },
    uScuffIs: { value: new THREE.Vector4(brass.cup.hairs.up, brass.cup.hairs.across, brass.cup.hairs.haze, brass.cup.hairs.lean) },
    uSteel: { value: new THREE.Vector4(steel.colour[0], steel.colour[1], steel.colour[2], steel.rough) },
    uSteelIs: { value: new THREE.Vector3(steel.soft, steel.softKeeps, steel.edge) },
    uThin: { value: new THREE.Vector2(S.hook.thin[0], S.hook.thin[1]) },
    uPoolMetal: { value: new THREE.Vector3(S.pool.sheet, S.pool.wire, S.pool.far) },
    ...pool.uniforms,
  };
  const pictureUniforms = (own: boolean): Record<string, THREE.IUniform> => ({
    tRoom: { value: (own ? kept.own : kept.shared).front.texture },
    uOwn: { value: own ? 1 : 0 },
    uLods: { value: halvings((own ? kept.own : kept.shared).size) },
    ...(fineRoomOn() ? { tRoomFine: { value: (own ? kept.own : kept.shared).front.texture }, uFineMore: { value: 0 } } : {}),
    // Where the picture this batch reads was taken, in the room's box (the shared one alone reads it).
    uTakenAt: { value: new THREE.Vector3() },
  });

  interface Batch { mesh: THREE.Mesh; geometry: THREE.InstancedBufferGeometry; material: THREE.ShaderMaterial; lent: Lent<THREE.ShaderMaterial>; list: Float32Array; tex: THREE.DataTexture; n: number; triangles: number; own: boolean }
  const batches: Batch[] = [];
  const rows = Math.max(1, Math.ceil(count / ROW));
  const fragmentShader = frag(most, ballGleamOn(), flakeHueOn(), row, capCuresDrawn(), hookGlintOn(), agedBrassOn(), capMetalOn(), nearPitsOn(), fineRoomOn(), ownTrialsOn(), ownCapOn());
  const batch = (name: string, geometry: THREE.InstancedBufferGeometry, triangles: number, vertexShader: string, own: boolean, extra: Record<string, THREE.IUniform>): Batch => {
    const list = new Float32Array(ROW * rows);
    const tex = new THREE.DataTexture(list, ROW, rows, THREE.RedFormat, THREE.FloatType);
    tex.needsUpdate = true;
    // The material is the one kept for this batch from the list of balls before (row 127, ./kept.ts).
    const lent = keptFor(name)({ vertexShader, fragmentShader, uniforms: { ...common, ...pictureUniforms(own), ...extra, tList: { value: tex } } });
    const material = lent.material;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.frustumCulled = false;
    const made = { mesh, geometry, material, lent, list, tex, n: 0, triangles, own };
    batches.push(made);
    return made;
  };
  const perBall: [number, number, number] = [0, 0, 0];
  const bodies: Batch[] = [];
  const hookBatches: Batch[] = [];
  const geometries: THREE.InstancedBufferGeometry[] = [];
  const H = S.hook;
  for (const lv of [0, 1, 2] as const) {
    const shape = ballShape(lv);
    const body = new THREE.InstancedBufferGeometry();
    body.setAttribute('position', new THREE.BufferAttribute(shape.ball, 3));
    body.setAttribute('capPos', new THREE.BufferAttribute(shape.cap, 3));
    body.setAttribute('normal', new THREE.BufferAttribute(shape.normal, 3));
    body.setAttribute('capPlain', new THREE.BufferAttribute(shape.capPlain, 3));
    body.setAttribute('normalPlain', new THREE.BufferAttribute(shape.normalPlain, 3));
    body.setAttribute('mat', new THREE.BufferAttribute(shape.mat, 1));
    body.setIndex(new THREE.BufferAttribute(shape.index, 1));
    const bent = hookShape(lv);
    const hook = new THREE.InstancedBufferGeometry();
    hook.setAttribute('position', new THREE.BufferAttribute(bent.line, 3));
    hook.setAttribute('wire', new THREE.BufferAttribute(bent.wire, 4));
    hook.setIndex(new THREE.BufferAttribute(bent.index, 1));
    geometries.push(body, hook);
    perBall[lv] = shape.triangles + bent.triangles;
    // Two strands wind round the line at the near level; farther off one wire as thick as the pair stands on it.
    const wire = { uWire: { value: lv === 0 ? new THREE.Vector2(H.strand, H.strand) : new THREE.Vector2(0, 1.8 * H.strand) }, uTwist: { value: new THREE.Vector3(2 * Math.PI * H.twist, H.curl, bent.shank) } };
    // The lobes are drawn into the corners where there are enough of them: a whole number to a lobe, three or more.
    const lobes = S.levels.shapes[lv].round / S.ribs.count;
    const diamonds = S.levels.shapes[lv].round / S.quilt.count;
    const ribsIn = { uRibsIn: { value: lobes >= 3 && Number.isInteger(lobes) ? 1 : 0 }, uQuiltIn: { value: diamonds >= 3 && Number.isInteger(diamonds) ? 1 : 0 } };
    bodies.push(batch(`glass balls level ${lv}`, body, shape.triangles, VERT_BALL, false, ribsIn));
    hookBatches.push(batch(`ornament hooks level ${lv}`, hook, bent.triangles, VERT_HOOK, false, wire));
    if (lv === 0) {
      bodies.push(batch('glass ball with its own picture', body, shape.triangles, VERT_BALL, true, ribsIn));
      hookBatches.push(batch('ornament hook with its own picture', hook, bent.triangles, VERT_HOOK, true, wire));
    }
  }
  // Each list in the order it was made: the near level, the near level with its own picture, the middle, the far.
  const [bodyNear, bodyOwn, bodyMid, bodyFar] = bodies as [Batch, Batch, Batch, Batch];
  const [hookNear, hookOwn, hookMid, hookFar] = hookBatches as [Batch, Batch, Batch, Batch];
  const bodyAt = [bodyNear, bodyMid, bodyFar];
  const hookAt = [hookNear, hookMid, hookFar];

  const stats: BallStats = {
    levels: [0, 0, 0], out: 0, own: -1, taken: [0, 0],
    shared: { draws: 0, triangles: 0, mostFace: 0 }, ownPicture: { draws: 0, triangles: 0, mostFace: 0 },
    frame: { faces: 0, draws: 0, triangles: 0 }, drawn: false, bulbs: [0, 0], pool: [0, 0], perBall, draws: 0, ownFaces: kept.own.size, sharedFaces: kept.shared.front.width, pictured: false,
  };

  const drawerGeometry = new THREE.BufferGeometry();
  drawerGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const drawerLent = keptDrawer(null);
  const drawer = new THREE.Mesh(drawerGeometry, drawerLent.material);
  drawer.name = 'glass balls';
  drawer.frustumCulled = false;
  drawer.userData = { part: 'glass-balls' };
  group.add(drawer);

  // The batches are not in the scene, so nothing sends their corners to the graphics card. Once, before their
  // first draw, they are drawn with no balls into a picture of one pixel, which sends them (as the fir's are).
  let sent: THREE.WebGLRenderer | null = null;
  const send = (renderer: THREE.WebGLRenderer): void => {
    const warm = new THREE.Scene();
    for (const b of batches) {
      b.geometry.instanceCount = 0;
      warm.add(b.mesh);
    }
    const scratch = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(scratch);
    renderer.render(warm, new THREE.Camera());
    renderer.setRenderTarget(before);
    for (const b of batches) warm.remove(b.mesh);
    scratch.dispose();
    sent = renderer;
  };

  let time = 0;
  let whole = false;
  let quality = 'high';
  // The width asked for the own picture of a frame drawn whole (setOwnFaces); null: the settings' own.
  let ownFaces: number | null = null;
  // The scene's word for the length of a picture (setPictureRoom).
  let pictureRoom: ((taking: boolean) => void) | null = null;
  let taking = false;
  let frameWidest = -1;
  // The word fineroom: whether the frame being drawn has the fine picture (its first sample says).
  const fineAsked = fineRoomOn();
  let fineNow = false;
  const fineCost = { draws: 0, triangles: 0, mostFace: 0 };
  // Which of the two pictures the live app made whole last: when both are due the other has its turn.
  let last: Picture | null = null;
  // How often the room has been said to have changed (`stale`), and the count the shared picture was last begun
  // at: 0 until these balls have begun one of their own, so that a level which takes it once takes it at the build.
  let asks = 1;
  let sharedTook = 0;
  const place = new THREE.Vector3();

  // One face of a picture into its back, as CubeCamera.update takes all six: only the last face makes the smaller
  // copies the blur reads. Its draws stay in the frame's own count.
  const takeFace = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, pic: Picture, hide: THREE.Object3D | null, firFar: boolean): void => {
    const info = renderer.info.render;
    const [calls, triangles] = [info.calls, info.triangles];
    const cube = pic.cube;
    if (cube.coordinateSystem !== renderer.coordinateSystem) {
      cube.coordinateSystem = renderer.coordinateSystem;
      cube.updateCoordinateSystem();
    }
    cube.updateMatrixWorld(true);
    const [target, face, mip] = [renderer.getRenderTarget(), renderer.getActiveCubeFace(), renderer.getActiveMipmapLevel()];
    const shown = hide ? hide.visible : true;
    if (hide) hide.visible = false;
    taking = true;
    pic.back.texture.generateMipmaps = pic.face === 5;
    try {
      pictureRoom?.(true);
      renderer.setRenderTarget(pic.back, pic.face);
      // The fir in a ball's picture is its far shoots: the least the twigs cost, and the frame's own sort is left standing.
      const take = (): void => renderer.render(scene, cube.children[pic.face] as THREE.Camera);
      if (firFar) takeWithFarFir(take);
      else take();
    } finally {
      pictureRoom?.(false);
      taking = false;
      pic.back.texture.generateMipmaps = true;
      if (hide) hide.visible = shown;
      renderer.setRenderTarget(target, face, mip);
    }
    const draws = info.calls - calls;
    pic.cost.draws += draws;
    pic.cost.triangles += info.triangles - triangles;
    pic.cost.mostFace = Math.max(pic.cost.mostFace, draws);
    stats.frame.faces += 1;
    stats.frame.draws += draws;
    stats.frame.triangles += info.triangles - triangles;
    pic.face += 1;
  };
  // Begins a picture from a place (the scene's measure) at the scene's time. A back of another width than the
  // picture now has (the shared one, after a change of level) is let go and made anew: the front is read on at its
  // own width until the new one is whole.
  const begin = (pic: Picture, at: THREE.Vector3, of: number): void => {
    if (pic.back !== pic.front && pic.back.width !== pic.size) {
      pic.back.dispose();
      pic.back = pictureTarget(pic.size);
    }
    if (pic === kept.shared) sharedTook = asks;
    pic.cube.position.copy(at);
    pic.backAt.copy(at).applyMatrix4(space.toBox);
    pic.backOf = of;
    pic.begun = time;
    pic.face = 0;
    pic.cost = { draws: 0, triangles: 0, mostFace: 0 };
  };
  // The back is whole: it becomes the front.
  const show = (pic: Picture, into: { draws: number; triangles: number; mostFace: number }): void => {
    [pic.front, pic.back] = [pic.back, pic.front];
    pic.frontAt.copy(pic.backAt);
    pic.of = pic.backOf;
    pic.at = pic.begun;
    pic.whole = true;
    pic.face = 0;
    Object.assign(into, pic.cost);
  };
  // All that turns with the tree: the highest of the group's elders that is not the scene itself.
  const withTree = (): THREE.Object3D => {
    let o: THREE.Object3D = group;
    while (o.parent && !(o.parent as THREE.Scene).isScene) o = o.parent;
    return o;
  };
  const due = (pic: Picture): boolean => !pic.whole || pic.at === null || Math.abs(time - pic.at) >= P.every;
  // The shared picture at a level that takes it once (picture.onceAt): due at the build and after each word that
  // the room has changed (`stale`), a word that came while it was being taken among them; never by the clock.
  const dueOnce = (pic: Picture): boolean => !pic.whole || pic.at === null || sharedTook !== asks;
  const sharedPlace = (): THREE.Vector3 => place.set(ask.pictureAt[0], ask.pictureAt[1], ask.pictureAt[2]).applyMatrix4(drawer.matrixWorld);
  const ownPlace = (i: number): THREE.Vector3 => {
    const c = balls[i]!.centre;
    return place.set(c[0], c[1], c[2]).applyMatrix4(drawer.matrixWorld);
  };

  // The bulbs each ball mirrors. Which they are is worked out when the bulbs that are drawn change; their light is
  // read from the meshes at every frame, so a bulb that twinkles twinkles in the glass.
  const bulbAt = new THREE.Vector3();
  const bulbMatrix = new THREE.Matrix4();
  const toGroup = new THREE.Matrix4();
  const tellBulbs = (inverse: THREE.Matrix4): void => {
    // The low level, which takes its picture once, keeps the settings' short list (ballGleam.most's note).
    const told = !whole && P.onceAt.includes(quality) ? Math.min(most, G.most) : most;
    const key = `${told}|${bulbMeshes.map((m) => `${m.uuid}:${m.instanceMatrix.version}:${m.count}`).join('|')}`;
    if (key !== bulbKey) {
      bulbKey = key;
      // Every bulb that is drawn (one that is not has no size), in the group's own measure.
      const all: ToldBulb[] = [];
      bulbMeshes.forEach((mesh, k) => {
        const sphere = mesh.geometry.boundingSphere ?? (mesh.geometry.computeBoundingSphere(), mesh.geometry.boundingSphere);
        const half = sphere ? sphere.radius : 0.006;
        mesh.updateWorldMatrix(true, false);
        toGroup.multiplyMatrices(inverse, mesh.matrixWorld);
        for (let i = 0; i < mesh.count; i += 1) {
          mesh.getMatrixAt(i, bulbMatrix);
          if (bulbMatrix.elements[0] === 0) continue;
          bulbAt.setFromMatrixPosition(bulbMatrix).applyMatrix4(toGroup);
          all.push({ mesh: k, i, x: bulbAt.x, y: bulbAt.y, z: bulbAt.z, half });
        }
      });
      lightOf.fill(-1);
      lightData.fill(0);
      let mostTold = 0;
      for (let b = 0; b < count; b += 1) {
        const near = bulbsFor(balls[b]!.centre, balls[b]!.radius, all, told);
        mostTold = Math.max(mostTold, near.length);
        const tell = (q: { l: ToldBulb; far: number }, slot: number): void => {
          const k = b * row + slot;
          lightData.set([q.l.x, q.l.y, q.l.z, q.l.half], k * 8);
          lightOf[k * 2] = q.l.mesh;
          lightOf[k * 2 + 1] = q.l.i;
          const t = Math.min(1, Math.max(0, (q.far / G.reach - G.fade) / (1 - G.fade)));
          lightDim[k] = 1 - t * t * (3 - 2 * t);
        };
        near.forEach((q, j) => tell(q, j));
        // The Satin's own list of points stands past the places every glass reads, so no other glass sees a bulb more.
        if (row > most) pointsFor(balls[b]!.centre, balls[b]!.radius, all, row - most).forEach((q, j) => tell(q, most + j));
      }
      stats.bulbs = [all.length, mostTold];
    }
    for (let k = 0; k < count * row; k += 1) {
      const mesh = lightOf[k * 2]! >= 0 ? bulbMeshes[lightOf[k * 2]!] : undefined;
      const colours = mesh?.instanceColor?.array;
      if (!colours) continue;
      const i = lightOf[k * 2 + 1]! * 3;
      const dim = lightDim[k]!;
      lightData[k * 8 + 4] = colours[i]! * dim;
      lightData[k * 8 + 5] = colours[i + 1]! * dim;
      lightData[k * 8 + 6] = colours[i + 2]! * dim;
    }
    lightTex.needsUpdate = true;
    common.uLights.value.x = stats.bulbs[0] > 0 ? 1 : 0;
  };

  // The word that the balls are first drawn as they will stand (`firstDrawn`): said once, in that frame, or when
  // they are let go.
  let sayDrawn: (() => void) | null = null;
  const firstDrawn: Promise<void> | null = count > 0 ? new Promise<void>((over) => { sayDrawn = over; }) : null;
  const drawnNow = (): void => {
    sayDrawn?.();
    sayDrawn = null;
  };

  const inverse = new THREE.Matrix4();
  const eye = new THREE.Vector3();
  const size = new THREE.Vector2();
  const sight = new THREE.Matrix4();
  const frustum = new THREE.Frustum();
  const round = new THREE.Sphere();
  const inSight = new Uint8Array(Math.max(1, count));
  drawer.onBeforeRender = (r, sc, camera) => {
    // While a picture of the room is taken nothing of the balls is in it.
    if (taking || count === 0) return;
    const renderer = r as THREE.WebGLRenderer;
    const scene = sc as THREE.Scene;
    // The floor's second draw (row 96, part b): a camera that carries the mark `floorMirror` is handed the balls as
    // the frame's own draw left them, drawn with the pictures in hand. Nothing else happens here: no picture is
    // taken, no level is picked anew, and no list, count, uniform or number of `stats` is written. Before the first
    // own draw, or while the live app still waits for its first whole picture, there is nothing in hand to draw.
    if ((camera.userData as { floorMirror?: boolean }).floorMirror === true) {
      if (sent !== renderer || !kept.shared.whole) return;
      for (const b of batches) if (b.n > 0) renderer.renderBufferDirect(camera, scene, b.geometry, b.material, b.mesh, null as never);
      return;
    }
    if (sent !== renderer) send(renderer);
    // Cap and wire read the strand's bulbs as they are this frame.
    pool.sync();
    stats.pool[0] = pool.bulbs;
    stats.pool[1] = pool.reads;

    // Each ball's level, by its width in pixels; the widest takes its own picture once it is wide enough.
    const to = renderer.getRenderTarget();
    const height = to ? to.height : renderer.getDrawingBufferSize(size).y;
    const px = (height * camera.projectionMatrix.elements[5]!) / 2;
    inverse.copy(drawer.matrixWorld).invert();
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
    for (const b of batches) b.n = 0;
    let widest = -1;
    let most: number = P.ownFrom;
    const wide = (i: number): number => {
      const c = balls[i]!.centre;
      const far = Math.sqrt((c[0] - eye.x) * (c[0] - eye.x) + (c[1] - eye.y) * (c[1] - eye.y) + (c[2] - eye.z) * (c[2] - eye.z));
      return (2 * balls[i]!.radius * px) / Math.max(far, 1e-4);
    };
    // A ball that stands wholly outside the picture is not drawn, and is never the one with a picture of its own.
    sight.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(sight);
    stats.out = 0;
    for (let i = 0; i < count; i += 1) {
      const c = balls[i]!.centre;
      round.center.set(c[0], c[1], c[2]).applyMatrix4(drawer.matrixWorld);
      round.radius = balls[i]!.radius + S.levels.reach;
      inSight[i] = frustum.intersectsSphere(round) ? 1 : 0;
      if (!inSight[i]) stats.out += 1;
    }
    // The ball asked for the frame (askOwner) takes the picture of its own, where it hangs in this scene.
    let named = -1;
    if (askedOwner !== null) for (let i = 0; i < count && named < 0; i += 1) if (balls[i]!.seed === askedOwner) named = i;
    if (named >= 0) widest = named;
    // With none asked the widest ball takes it. A ball near the lens can stand past a corner of the picture and
    // yet inside each of its sides taken alone (the test above), and it keeps the picture. Under the second rule
    // (ownerInFrameOnly) its glass is asked against the picture as one solid, and a ball that shows none is passed over.
    for (let i = 0; i < count && named < 0; i += 1) {
      if (!inSight[i]) continue;
      const w = wide(i);
      if (w < most) continue;
      const c = balls[i]!.centre;
      if (inFrameOnly && outsideSight(sight, round.center.set(c[0], c[1], c[2]).applyMatrix4(drawer.matrixWorld)) >= balls[i]!.radius) continue;
      most = w;
      widest = i;
    }
    // The live app takes an own picture only at the levels the settings name.
    if (!whole && !P.ownAt.includes(quality)) widest = -1;
    // Every sample of a frame draws the ball its first sample chose (the lens moves a little between them).
    if (sampleShare.value === 0) frameWidest = widest;
    else widest = frameWidest;

    // The pictures. Only the first sample of a frame takes any: the rest of its samples read the same ones.
    const { shared, own } = kept;
    if (sampleShare.value === 0) {
      stats.frame = { faces: 0, draws: 0, triangles: 0 };
      // The own picture at the width this frame is to have: the film's wider one, or the settings' own again.
      resizeOwn(own, ownFacesFor(whole, ownFaces));
      stats.ownFaces = own.size;
      // The shared picture at the width this frame is to have: the smaller one for the live app at a level that
      // takes it once. A take under way at the other width is dropped, and the picture is to be taken anew.
      const once = !whole && P.onceAt.includes(quality);
      const sharedSize = sharedFacesFor(whole, quality);
      if (shared.size !== sharedSize) {
        shared.size = sharedSize;
        shared.face = 0;
        shared.at = null;
      }
      if (whole) {
        // A film frame or a still: both anew, whole, at this frame's own time.
        begin(shared, sharedPlace(), -1);
        const tree = withTree();
        while (shared.face < 6) takeFace(renderer, scene, shared, tree, false);
        show(shared, stats.shared);
        stats.taken[0] += 1;
        // The word fineroom: a frame over fineRoom.over lines high takes the same picture again, finer.
        fineNow = fineAsked && height > fineRoom.over;
        if (fineNow) {
          const fine = finePicture();
          begin(fine, sharedPlace(), -1);
          while (fine.face < 6) takeFace(renderer, scene, fine, tree, false);
          show(fine, fineCost);
        }
        if (widest >= 0) {
          begin(own, ownPlace(widest), widest);
          while (own.face < 6) takeFace(renderer, scene, own, null, true);
          show(own, stats.ownPicture);
          stats.taken[1] += 1;
        }
        last = null;
      } else {
        // The live app: one face a frame. A take under way is ended first; then the picture that is due, and of
        // two that are due the one that was not made whole last.
        const ownDue = widest >= 0 && (own.of !== widest || due(own));
        if (own.face > 0 && own.backOf !== widest) own.face = 0;
        const sharedDue = once ? dueOnce(shared) : due(shared);
        const next = shared.face > 0 ? shared : own.face > 0 ? own : sharedDue && (!ownDue || last !== shared || !shared.whole) ? shared : ownDue ? own : null;
        if (next === shared) {
          if (shared.face === 0) begin(shared, sharedPlace(), -1);
          takeFace(renderer, scene, shared, withTree(), false);
          if (shared.face === 6) {
            show(shared, stats.shared);
            stats.taken[0] += 1;
            last = shared;
          }
        } else if (next === own) {
          if (own.face === 0) begin(own, ownPlace(widest), widest);
          takeFace(renderer, scene, own, null, true);
          if (own.face === 6) {
            show(own, stats.ownPicture);
            stats.taken[1] += 1;
            last = own;
          }
        }
      }
    }
    // The ball that reads its own picture: the widest, once that picture is whole and is its own.
    const owner = widest >= 0 && own.whole && own.of === widest ? widest : -1;

    stats.levels = [0, 0, 0];
    for (let i = 0; i < count; i += 1) {
      if (!inSight[i]) continue;
      const lv = i === widest ? 0 : levelFor(wide(i));
      stats.levels[lv] += 1;
      const [body, hook] = i === owner ? [bodyOwn, hookOwn] : [bodyAt[lv]!, hookAt[lv]!];
      body.list[body.n] = i;
      body.n += 1;
      if (balls[i]!.noHook) continue;
      hook.list[hook.n] = i;
      hook.n += 1;
    }
    stats.own = owner;

    tellBulbs(inverse);
    common.uToBox.value.copy(space.toBox);
    common.uFromBox.value.setFromMatrix4(space.toBox).transpose();
    common.uBoxMin.value.set(space.min[0], space.min[1], space.min[2]);
    common.uBoxMax.value.set(space.max[0], space.max[1], space.max[2]);
    common.uToTree.value.copy(inverse);
    const tone = S.crown.colour;
    common.uCrown.value.set(tone[0] * level, tone[1] * level, tone[2] * level, ask.crown ? S.crown.thick : 0);

    stats.draws = 0;
    stats.sharedFaces = shared.front.width;
    // Until the first picture is whole the live app has nothing to show in the glass, and the balls wait.
    stats.drawn = shared.whole;
    if (!shared.whole) return;
    // The word of the first drawing waits for the widest ball's own picture where this view takes one: the glass
    // of the nearest ball does not change once more in view.
    if (widest < 0 || owner === widest) drawnNow();
    for (const b of batches) {
      if (b.n === 0) continue;
      b.geometry.instanceCount = b.n;
      b.tex.needsUpdate = true;
      b.mesh.matrixWorld.copy(drawer.matrixWorld);
      const pic = b.own ? own : shared;
      b.material.uniforms.tRoom!.value = pic.front.texture;
      // The front's own width: the shared one is read on at the width it was taken at while a new one is taken.
      b.material.uniforms.uLods!.value = halvings(pic.front.width);
      const more = b.material.uniforms.uFineMore;
      if (more) {
        // The word fineroom: the batches that read the shared picture read their sharp share from the fine one.
        const fine = !b.own && whole && fineNow ? keptFine : null;
        more.value = fine ? halvings(fine.front.width) - halvings(pic.front.width) : 0;
        b.material.uniforms.tRoomFine!.value = (fine ?? pic).front.texture;
      }
      (b.material.uniforms.uTakenAt!.value as THREE.Vector3).copy(pic.frontAt);
      renderer.renderBufferDirect(camera, scene, b.geometry, b.material, b.mesh, null as never);
      stats.draws += 1;
    }
    stats.pictured = true;
  };

  const stale = (): void => {
    kept.shared.at = null;
    kept.own.at = null;
    asks += 1;
  };
  return {
    group,
    count,
    firstDrawn,
    triangles: perBall[2] * count,
    meshes: 1,
    setLevel(next) {
      if (next === level) return;
      level = next;
      stale();
    },
    setTime(seconds) {
      time = seconds;
      stats.pictured = false;
    },
    setWhole(on) {
      whole = on;
    },
    setQuality(next) {
      quality = next;
    },
    setOwnFaces(faces) {
      ownFaces = faces;
    },
    setBulbs(meshes) {
      bulbMeshes = meshes;
    },
    setPictureRoom(around) {
      pictureRoom = around;
    },
    setSpace(next) {
      if (next.name === space.name) return;
      space = next;
      stale();
    },
    stale,
    stats,
    dispose() {
      // Whoever waits for balls that are let go undrawn is not kept waiting.
      drawnNow();
      for (const g of geometries) g.dispose();
      // The materials stay for the next list of balls, and their programs with them (row 127).
      for (const b of batches) {
        b.lent.free();
        b.tex.dispose();
      }
      ballTex.dispose();
      lightTex.dispose();
      ownPool?.dispose();
      drawerGeometry.dispose();
      drawerLent.free();
    },
  };
}
