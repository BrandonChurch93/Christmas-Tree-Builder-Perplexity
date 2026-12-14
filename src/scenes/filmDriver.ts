// The film on the scene: for any time of the film, the moment the scene draws (the tree, what is on it, the room and
// its lamps), the view, the camera and what lies over the picture (the dark, the flash, the title). It joins the
// cameras, the light cues and the interface cues (src/film/) to a design, so the film is drawn from the same scene
// the app shows. A pure function of the time: any frame alone, in any order, the same on every run.
import type { Config } from '../core/config';
import * as exact from '../core/exact';
import { familyOf, type Catalogue, type Design, type Ornament } from '../app/design';
import { openingView, type View } from '../app/view';
import { type FilmCamera, type FilmFraming, type FilmSubjects, type V3, S06_AWAY, S10_PUSH, frameOfTime, macroSubject, shotCamera } from '../film/cameras';
import { type InterfaceState, shotInterface } from '../film/interfaceCues';
import { type FilmLook, shotLook } from '../film/looks';
import { type Timeline, shotAtFrame } from '../film/timeline';
import { STANDIN_BULB_WIDTH } from '../world/lights/standin';
import { BULB_FLOATS } from '../world/lights/strand';
import { ROOM_SIZE, type RoomPlan, inPlan, inWorld, roomPlan, roomTurn } from '../world/rooms/plan';
import { hookOf } from '../world/ornaments/balls';
import { drawnCentre, isReal, placeBall } from '../world/ornaments/build';
import { ornamentSettings, realOrnamentsOn } from '../world/ornaments/ornamentSettings';
import { ornamentCentre, ornamentShape, ornamentWidth } from '../world/ornaments/standin';
import { topperBoxOf } from '../world/trim/build';
import { firBetween } from '../world/tree/between';
import { hangPoint, type GrownTree } from '../world/tree/grow';
import { heroFrame } from './blockout';
import { editDesign, type Edit } from './edits';
import { frameTree } from './framing';
import type { Moment, StrandShown } from './playing';
import { themeDesign } from './themes';
import { fitsAt, onTrim, onTrunk, onWire } from './placing';
import { aroundFor, strandBulbs, strandOf, treeOf } from './trees';

export interface FilmFrame {
  /**
   * The scene's own clock, which the room takes: the film's time, or the time the photo holds it at. The bulbs are
   * drawn at the look's `lightClock`, which is this but for the motions the cut times to its beats.
   */
  time: number;
  moment: Moment;
  view: View;
  camera: FilmCamera;
  look: FilmLook;
  /** What the interface shows in an interface shot; null in a clean one. */
  ui: InterfaceState | null;
  /** The design the frame shows whole, before the look takes ornaments or strands away. */
  design: Design;
  /** The thing a macro shot keeps sharp, in metres; null in any other shot. */
  subject: V3 | null;
}

export type FilmDriver = (seconds: number) => FilmFrame;
/** A driver that may leave a time to the scene's own picture, by answering null: the film held on the live page, once it has ended. */
export type HeldFilm = (seconds: number) => FilmFrame | null;

/**
 * The design the interface over a film frame is set from: what hangs at that frame and what has been chosen by it,
 * not the whole design the shot is going toward. It holds still as the app does on a press:
 *  - the ornaments are those that hang, one by one, since each hang is its own cue;
 *  - the lights are the whole count of the design from the first frame any bulb is on, never a share of a strand,
 *    while the picture's strand may still be running up under it; with no bulb on, none are counted;
 *  - the light colour is the one the newest cue chose, from that cue's own frame, though the strand shows it later;
 *  - the garland is named when it is drawn.
 * The lamps keep the design's own setting: lights out is a switch of the view (`ui.lightsOut`), as in the app, where
 * the design keeps its lamps for when they come back on.
 */
export function shownDesign(frame: Pick<FilmFrame, 'design' | 'moment' | 'look'>): Design {
  const { design, moment, look } = frame;
  const lights = moment.strands.length > 0 ? design.lights : 0;
  const lightColour = look.lightColour ?? design.lightColour;
  const same =
    moment.ornaments === design.ornaments &&
    lights === design.lights &&
    lightColour === design.lightColour &&
    (moment.garland !== null || design.garland === null) &&
    (moment.topper === null || moment.topper.topperGlow === design.topperGlow);
  if (same) return design;
  return {
    ...design,
    ornaments: moment.ornaments,
    lights,
    lightColour,
    garland: moment.garland ? design.garland : null,
    topperGlow: moment.topper ? moment.topper.topperGlow : design.topperGlow,
  };
}

const ALL_ON = { lights: 1, ornaments: 1, garland: 1, topper: 1, base: 1 } as const;

/** The point of a list that reaches farthest toward the open side of the room, inside a band of heights. */
export function nearestToLens(points: readonly V3[], low: number, high: number): V3 | null {
  let best: V3 | null = null;
  for (const p of points) {
    if (p[1] < low || p[1] > high) continue;
    if (!best || p[2] > best[2]) best = p;
  }
  return best;
}

/**
 * A ball of the film is found by what it is, never by its place in the design's list: an ornament of this family
 * (the glass balls), in the colour asked for, and in the finish asked for where one is. One function finds both: the
 * first ornament (S06 hangs it, S07 puts its tag on it, S19 pulls back from it) and the ball S10 pushes in on.
 */
export const BALL_FAMILY = 'glass';
/** The ball of S10 as the design's own theme hangs it: gold, mirror by choice. The film finds it by this. */
export const BALL_COLOUR = 'Gold';
export const BALL_FINISH = 'Mirror';
/**
 * The ball of S10 as the film hangs it: a Large Champagne Mirror ball, as the approved M2's is (the lead's ruling of
 * 2:39 AM MT, Dec 13). It is the film's own, set in the film's design (`setBall`): the theme of the catalogue is
 * not touched and the app's Classic hangs what it hangs. No ball of this mark hangs in the theme itself, so in the
 * film's design the mark finds one ball, on any growth and in any order. Its design is `Mercury`, the smooth ball
 * (the lead's ruling of 4:17 AM MT, Dec 13: O2 shows Mercury and Matte as smooth balls, M1 and M2 are smooth, and the
 * gold ball of the theme is a `Ribbed` one, which gets its ribs when shapes come). No design has a shape of its
 * own today, so the name draws nothing yet: it is there so that S10's ball stays smooth when shapes come.
 */
export const BALL_SET = { design: 'Mercury', colour: 'Champagne', finish: 'Mirror', size: 'Large' } as const;
/** The shot the ball is set for: its theme is the one that carries the ball, its room the one whose fire the ball is turned to. */
export const BALL_SHOT = 'S10';
/** The first ornament: by the cut "a red glass ball", in any finish. */
export const FIRST_COLOUR = 'Red';

/** What `pickBall` is asked for: a colour, a finish where one matters, and the band of heights it is looked for in first. */
export interface BallAsk {
  colour: string;
  finish?: string;
  low: number;
  high: number;
  /** An ornament that is taken already and is left out. */
  not?: Ornament | null;
}

/**
 * The ornaments of a design that may be the ball asked for, best choice first: the balls in that colour and finish,
 * then in that colour, then any ball. Empty when the design hangs no ball.
 */
export function ballsOf(design: Design, cat: Catalogue, colour: string = BALL_COLOUR, finish: string | null = BALL_FINISH, not: Ornament | null = null): Ornament[] {
  const balls = design.ornaments.filter((o) => o !== not && familyOf(o.design, cat) === BALL_FAMILY);
  const coloured = balls.filter((o) => o.colour === colour);
  const finished = finish === null ? [] : coloured.filter((o) => o.finish === finish);
  return finished.length ? finished : coloured.length ? coloured : balls;
}

/** The balls of a design that carry the film's own mark (BALL_SET); with none, the design's balls as `ballsOf` gives them. */
export function filmBalls(design: Design, cat: Catalogue, not: Ornament | null = null): Ornament[] {
  const set = design.ornaments.filter((o) => o !== not && familyOf(o.design, cat) === BALL_FAMILY && o.colour === BALL_SET.colour && o.finish === BALL_SET.finish && o.size === BALL_SET.size);
  return set.length ? set : ballsOf(design, cat, BALL_COLOUR, BALL_FINISH, not);
}

/** The ornament of a list that hangs farthest toward the open side of the room, inside a band of heights. */
export function nearestOrnament(list: readonly Ornament[], tree: GrownTree, low: number, high: number): Ornament | null {
  let best: Ornament | null = null;
  let bestZ = 0;
  for (const o of list) {
    const p = hangPoint(tree, o.at);
    if (p.y < low || p.y > high) continue;
    if (!best || p.z > bestZ) { best = o; bestZ = p.z; }
  }
  return best;
}

/** The ball asked for on a design's tree: the nearest to the lens in the band of heights, then the nearest at any height; null when the design hangs no ball. */
export function pickBall(design: Design, cat: Catalogue, tree: GrownTree, ask: BallAsk): Ornament | null {
  const balls = ballsOf(design, cat, ask.colour, ask.finish ?? null, ask.not ?? null);
  return nearestOrnament(balls, tree, ask.low, ask.high) ?? nearestOrnament(balls, tree, 0, tree.height);
}

/**
 * How far over a ball's top the loop on its cap ends, in metres: the top of the loop's wire, as the ornaments'
 * settings shape it for a ball of this size (ballShape, the loop: the cap's height, the ring's middle over it, the
 * ring's radius and its wire's, each a share of the cap's radius). S10's aim holds ball, cap and loop whole; the
 * hook's wire runs on up out of the frame, as M2's does (the lead's ruling of Dec 12, 11:22 PM MT).
 */
export function loopOver(size: string): number {
  const S = ornamentSettings;
  const capRadius = (S.cap.width[size] ?? S.cap.width.Medium!) / 2;
  return capRadius * (S.cap.tall + S.loop.over + S.loop.ring + S.loop.wire);
}

/** The box of a room's plan the ball of S10 is turned to, so that its face holds it: the fire. */
export const BALL_MIRRORS = 'fire';

/** The level way from one point to another, of length 1; null where the one stands over the other. */
function levelWay(from: Readonly<V3>, to: Readonly<V3>): V3 | null {
  const n = exact.hypot(to[0] - from[0], to[2] - from[2]);
  return n > 1e-9 ? [(to[0] - from[0]) / n, 0, (to[2] - from[2]) / n] : null;
}

/**
 * The ornament of a list that hangs most toward a point of the room: the one whose way straight out from the trunk
 * lies nearest the level way from its own hang point to that point. A lens that stands out from it has its back to
 * the point, and the ball's face holds the point. Null for an empty list.
 */
export function ornamentToward(list: readonly Ornament[], tree: GrownTree, point: Readonly<V3>): Ornament | null {
  let best: Ornament | null = null;
  let bestFit = 0;
  for (const o of list) {
    const p = hangPoint(tree, o.at);
    const out = levelWay([0, 0, 0], [p.x, 0, p.z]);
    const to = levelWay([p.x, 0, p.z], point);
    if (!out || !to) continue;
    const fit = out[0] * to[0] + out[2] * to[2];
    if (!best || fit > bestFit) { best = o; bestFit = fit; }
  }
  return best;
}

/**
 * The level way the lens of S10 stands off its ball. Straight out from the trunk; where the room has a fire, halfway
 * between that and the way from the ball to the fire, so the firebox with its fire stands in the middle third of
 * the ball's face and the lens does not start its push in the fire.
 */
export function ballLensWay(ball: Readonly<V3>, fire: Readonly<V3> | null): V3 {
  const out = levelWay([0, 0, 0], ball) ?? [0, 0, 1];
  const to = fire ? levelWay(ball, fire) : null;
  if (!to) return out;
  return levelWay([0, 0, 0], [out[0] + to[0], 0, out[2] + to[2]]) ?? out;
}

/** S10's lens keeps this far from every box of the room's plan and from its walls, in metres. */
export const BALL_LENS_CLEAR = 0.05;

/**
 * How far off its ball the push of S10 starts, in metres: S10_PUSH.from where the lens stands in the room there,
 * BALL_LENS_CLEAR or more from every box of the plan and from the back and side walls on its whole way in. Where a
 * box or a wall stands nearer on the lens's way (a ball that hangs toward the fire may hang nearer the hearth than
 * the push is long), the push starts BALL_LENS_CLEAR before it: the lens never stands in a wall or in a thing of the
 * room. Never nearer than the push's end. No place is named: the plan's own boxes and the room's own size answer.
 */
export function ballPushFrom(plan: RoomPlan, ball: Readonly<V3>, way: Readonly<V3>): number {
  const a = inPlan(plan, ball);
  const b = inPlan(plan, [ball[0] + way[0], ball[1] + way[1], ball[2] + way[2]]);
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const c = BALL_LENS_CLEAR;
  // Where the lens's line first comes into a box as wide as the thing and the clear way round it: null where it never does.
  const enters = (lo: Readonly<V3>, hi: Readonly<V3>): number | null => {
    let t0 = -Infinity;
    let t1 = Infinity;
    for (let k = 0; k < 3; k += 1) {
      if (Math.abs(d[k]!) < 1e-12) { if (a[k]! < lo[k]! || a[k]! > hi[k]!) return null; continue; }
      const u = (lo[k]! - a[k]!) / d[k]!;
      const v = (hi[k]! - a[k]!) / d[k]!;
      t0 = Math.max(t0, Math.min(u, v));
      t1 = Math.min(t1, Math.max(u, v));
    }
    return t1 < Math.max(t0, 0) ? null : Math.max(t0, 0);
  };
  let from: number = S10_PUSH.from;
  for (const box of plan.boxes) {
    const t = enters([box.at[0] - box.size[0] / 2 - c, box.at[1] - box.size[1] / 2 - c, box.at[2] - box.size[2] / 2 - c], [box.at[0] + box.size[0] / 2 + c, box.at[1] + box.size[1] / 2 + c, box.at[2] + box.size[2] / 2 + c]);
    if (t !== null) from = Math.min(from, t);
  }
  // The back wall and the two side walls: the room's front is open.
  if (d[0] < 0) from = Math.min(from, (a[0] - c) / -d[0]);
  if (d[0] > 0) from = Math.min(from, (ROOM_SIZE.width - c - a[0]) / d[0]);
  if (d[2] < 0) from = Math.min(from, (a[2] - c) / -d[2]);
  return Math.max(S10_PUSH.to, from);
}

/** The interface shot that picks an ornament of the tree: the interface puts its tag on it. */
export const PICKING_SHOT = 'S07';
/** The shot that hangs the film's first ball. */
export const FIRST_SHOT = 'S06';

// ---- S06's first ball, by rule (the lead's rulings of 12:05 AM, 12:39 AM and 1:03 AM MT, Dec 13).
/** The first ornament of the film is the Small red ball in its mirror finish. */
export const FIRST_FINISH = 'Mirror';
export const FIRST_SIZE = 'Small';
/** The band of heights the first ball is looked for in first, as shares of the tree's height. */
export const FIRST_BAND: readonly [number, number] = [0.4, 0.62];
/** S06's lens at five places of its arc: degrees round the ball and metres from its middle (src/film/cameras.ts, S06). */
export const FIRST_LENS: readonly (readonly [number, number])[] = [0, 1, 2, 3, 4].map((i) => [-10 + 5 * i, S06_AWAY[0] + ((S06_AWAY[1] - S06_AWAY[0]) * i) / 4] as const);
/** A shoot whose stem passes this near the hang point is the growth the ball hangs from: it may stand in the frame. */
export const FIRST_OWN = 0.05;
/**
 * How far over a hang point the stem it hangs from stands, in metres. The fir's own rule (HANG_DROP in
 * src/world/tree/grow.ts, which that file keeps to itself); tests/film-first-ball.test.ts holds it through the
 * fir's door: over every hang point a stem stands at this height. The film's stem under a stand-in; under a ball
 * drawn real it is that ball's own (stemOver).
 */
export const STEM_OVER_HANG = 0.012;

/**
 * True where a ball of this size and finish, hung at this point, shows to S06's lens as it is drawn there (the real
 * ball in its own place, a stand-in in the stand-in's): at each of the five lens places the glass
 * is free (no shoot with its needles and no wood before it) and the cone to ball, cap and loop holds no wood and no
 * shoot but those of the growth it hangs from. The fir is read through its own door only (firBetween).
 */
export function showsToFirstLens(tree: GrownTree, at: number, size: string, finish: string = FIRST_FINISH, design: string | null = null): boolean {
  const p = hangPoint(tree, at);
  // The sight is asked to the ball that is drawn (the lead's ruling of 5:23 AM MT, Dec 13): the real ball's place
  // with the ornaments' word on, where it hangs up to 13 mm higher under its stem, and the stand-in's with it off
  // (drawnCentre). So the lens that is asked is the lens that draws, level with the ball's own middle.
  // The ball's design is told with it, none for the family's plain ball: a design that is not built keeps its stand-in.
  const c = drawnCentre(tree, { at, family: BALL_FAMILY, design, size, finish });
  const r = ornamentWidth(size) / 2;
  const top = r + loopOver(size);
  const n = exact.hypot(c[0], c[2]) || 1;
  const out: V3 = [c[0] / n, 0, c[2] / n];
  const right: V3 = [out[2], 0, -out[0]];
  const mid: V3 = [c[0], c[1] + (top - r) / 2, c[2]];
  const round = (top + r) / 2;
  const own = new Set(firBetween(tree, [p.x, p.y, p.z], [p.x, p.y - 0.001, p.z], FIRST_OWN, { needles: 0, list: true }).shootList);
  for (const [deg, away] of FIRST_LENS) {
    const a = (deg * Math.PI) / 180;
    const ca = exact.cos(a) * away;
    const sa = exact.sin(a) * away;
    const eye: V3 = [c[0] + out[0] * ca + right[0] * sa, c[1], c[2] + out[2] * ca + right[2] * sa];
    const cone = (to: V3, radius: number, cut: number) => {
      const d: V3 = [to[0] - eye[0], to[1] - eye[1], to[2] - eye[2]];
      const k = 1 - cut / exact.hypot(d[0], d[1], d[2]);
      return firBetween(tree, eye, [eye[0] + d[0] * k, eye[1] + d[1] * k, eye[2] + d[2] * k], 0, { radiusAtEnd: radius * k, list: true });
    };
    // The glass: the cone ends at the ball's front, as wide as the ball there.
    const glass = cone(c, r, r);
    if (glass.shoots > 0 || glass.wood > 0) return false;
    // Ball, cap and loop: the cone ends half a radius before the middle of the three.
    const whole = cone(mid, round, r * 0.5);
    if (whole.wood > 0) return false;
    for (const shoot of whole.shootList) if (!own.has(shoot)) return false;
  }
  return true;
}

/**
 * The pick faces the room: its way out from the trunk stands no more than this many degrees round the trunk from the
 * hero wide's lens (the lead's ruling of 1:36 AM MT, Dec 13). It is the film's own need in the film's own terms, in
 * any room: S07's lens puts the tag on the ball in the window, and S19 to S21 pull back from it to the hero wide.
 */
export const FIRST_TURN = 60;
/** How many degrees round the trunk a ball hung at this point stands from the hero lens's way. */
export function firstTurn(tree: GrownTree, at: number, size: string): number {
  // Round the trunk only: a real ball hangs straight over its stand-in's place, so the turn is the same for both.
  const c = ornamentCentre(tree, { at, family: BALL_FAMILY, size });
  const lens = heroFrame(tree.height).position;
  const n = (exact.hypot(c[0], c[2]) || 1) * (exact.hypot(lens[0], lens[2]) || 1);
  return (exact.acos(Math.max(-1, Math.min(1, (c[0] * lens[0] + c[2] * lens[2]) / n))) * 180) / Math.PI;
}

/** What `seatFirst` did: the film's design, the hang point of its first ball (null when it hangs none), and the film's one line on it. */
export interface FirstSeat { design: Design; at: number | null; said: string }
const seats = new WeakMap<Design, FirstSeat>();

/**
 * The film's design with its first ball where S06's lens can see it and where it faces the room. The design's own
 * pick is its Small red mirror ball nearest the lens in the band: of those that hang as the film asks already (hook
 * on a stem, shown, facing the room; in the band, else below it), else of them all. It stays where it shows
 * (showsToFirstLens) and faces the room (firstTurn within FIRST_TURN). Else it goes to the nearest hang point that shows and that is free in
 * the design and fits by the hang rule (fitsAt), or that holds a Small ball of the design, which then takes the pick's
 * old place (the swap). At every point it is asked too whether the ball's hook finds a stem there (`hookSeats`: a
 * real ball's hook is seated by the dressing's own answer; a stand-in hangs at any point): the first ball never
 * hangs on a hook that stands in the air, neither where the design has it nor where the film moves it. The order:
 * a point that faces the room before one turned from it; in each, the band first,
 * then the nearest below it. Where no point that faces the room shows, a pick that shows stays, and the line says how
 * far it is turned. The count of the design and every other ornament stay as they are, and the catalogue's own design
 * is not changed: the move is the film's. No hang point is named by a number anywhere. Asked again for the same
 * design, or for a design it has seated, it answers the same without counting again.
 */
export function seatFirst(design: Design, cat: Catalogue, seed: number): FirstSeat {
  const known = seats.get(design);
  if (known) return known;
  const done = (at: number | null, said: string, ornaments = design.ornaments): FirstSeat => {
    const d = ornaments === design.ornaments ? design : { ...design, ornaments };
    const seat: FirstSeat = { design: d, at, said };
    seats.set(design, seat);
    seats.set(d, seat);
    return seat;
  };
  const tree = treeOf(design.species, design.heightFt, seed);
  const h = tree.height;
  const low = h * FIRST_BAND[0];
  const high = h * FIRST_BAND[1];
  const smalls = design.ornaments.filter((o) => familyOf(o.design, cat) === BALL_FAMILY && o.colour === FIRST_COLOUR && o.finish === FIRST_FINISH && o.size === FIRST_SIZE);
  // A Small red mirror ball that already hangs as the film asks (its hook on a stem, shown to S06's lens, facing the
  // room; in the band, else below it, never above) is the first ball before the nearest one that does not: nothing
  // is moved for it, and a design the film has seated answers the same in any order of its ornaments (a ball the
  // film has moved stands a hair farther from the lens than the nearest of the band, which is turned from the room).
  const good = smalls.filter((o) => hookSeats(tree, cat, o) && showsToFirstLens(tree, o.at, o.size, o.finish, o.design) && firstTurn(tree, o.at, o.size) <= FIRST_TURN);
  const pick = nearestOrnament(good, tree, low, high) ?? nearestOrnament(good.filter((o) => hangPoint(tree, o.at).y < low), tree, 0, h)
    ?? nearestOrnament(smalls, tree, low, high) ?? nearestOrnament(smalls, tree, 0, h);
  if (!pick) return done(null, 'first ball: the design hangs no Small red mirror ball; nothing is moved');
  const turn = (at: number): number => firstTurn(tree, at, pick.size);
  const faces = (at: number): boolean => turn(at) <= FIRST_TURN;
  const shows = (at: number): boolean => showsToFirstLens(tree, at, pick.size, pick.finish, pick.design);
  // A ball of the film hangs only where a real ball's hook is seated (hookSeats; the lead's rulings of 4:46 and
  // 5:23 AM MT, Dec 13): a point whose hook finds no stem is passed by, and so is the design's own pick there.
  const hooks = (at: number): boolean => hookSeats(tree, cat, { ...pick, at });
  const pickShows = hooks(pick.at) && shows(pick.at);
  if (pickShows && faces(pick.at)) return done(pick.at, `first ball: hang ${pick.at} shows and faces the room as the design has it; nothing is moved`);
  const around = aroundFor(design, seed);
  const from = hangPoint(tree, pick.at);
  const byAt = new Map(design.ornaments.map((o) => [o.at, o] as const));
  const points: { at: number; far: number; y: number }[] = [];
  for (let i = 0; i < tree.hangCount; i += 1) {
    if (i === pick.at) continue;
    const q = hangPoint(tree, i);
    points.push({ at: i, far: exact.hypot(q.x - from.x, q.y - from.y, q.z - from.z), y: q.y });
  }
  points.sort((a, b) => a.far - b.far || a.at - b.at);
  const takes = (at: number): 'free' | 'swap' | null => {
    const hung = byAt.get(at);
    if (hung) return hung.size === pick.size && familyOf(hung.design, cat) === BALL_FAMILY ? 'swap' : null;
    return fitsAt(tree, around, cat, design.ornaments, { ...pick, at }, pick.at) ? 'free' : null;
  };
  // A point that faces the room before one turned from it; in each, the band first, then below it.
  for (const facing of [true, false]) {
    // The design's own pick shows, turned from the room, and no point that faces the room does: it stays.
    if (!facing && pickShows) return done(pick.at, `first ball: hang ${pick.at} shows, turned ${turn(pick.at).toFixed(0)} degrees from the room, and no point that faces the room shows; nothing is moved`);
    for (const where of ['in the band', 'below the band'] as const) {
      for (const q of points) {
        if (where === 'in the band' ? q.y < low || q.y > high : q.y >= low) continue;
        if (faces(q.at) !== facing) continue;
        const how = takes(q.at);
        if (!how || !hooks(q.at) || !shows(q.at)) continue;
        const other = byAt.get(q.at);
        const ornaments = design.ornaments.map((o) => (o === pick ? { ...o, at: q.at } : o === other ? { ...o, at: pick.at } : o));
        const what = how === 'swap' && other ? `changes places with the ${other.size} ${other.colour} ${other.finish} there` : 'a free point that fits';
        const side = facing ? 'faces the room' : 'turned from the room';
        return done(q.at, `first ball: hang ${pick.at} to ${q.at}, ${q.far.toFixed(2)} m, ${side} (${turn(q.at).toFixed(0)} degrees round from the hero wide's lens), ${where} (${(q.y / h).toFixed(2)} of the height): ${what}`, ornaments);
      }
    }
  }
  return done(pick.at, hooks(pick.at) ? `first ball: no hang point shows to the lens; hang ${pick.at} stays` : `first ball: no hang point shows to the lens with a stem for its hook; hang ${pick.at} stays`);
}

/** The fire of a room, in the world; null for a room that has none. */
function fireOf(room: string): V3 | null {
  const plan = roomPlan(room);
  const box = plan.boxes.find((b) => b.name === BALL_MIRRORS);
  return box ? inWorld(plan, box.at) : null;
}

/** What `setBall` did: the film's design, the hang point of S10's ball (null when nothing was set), and the film's one line on it. */
export interface BallSeat { design: Design; at: number | null; said: string }

/**
 * The stem a ball hangs from, as the film's lens is told it: the place straight over the ball's middle at the stem's
 * height. Where the ball is drawn real and its hook is seated, the stem is the one that ball hangs from, by the
 * dressing's own record of it (placeBall: the stem its hook lies over), so what the lens keeps in the frame is the
 * stem that is drawn (the lead's ruling of 9:48 AM MT, Dec 13). Where it is a stand-in, or the dressing finds its
 * hook no stem, the fir's rule stays: STEM_OVER_HANG over the hang point.
 */
export function stemOver(tree: GrownTree, cat: Catalogue, o: Ornament, middle: V3): V3 {
  const ask = { at: o.at, family: familyOf(o.design, cat), design: o.design, size: o.size, finish: o.finish, colour: '#000000' };
  if (realOrnamentsOn() && isReal(ask)) {
    const ball = placeBall(tree, ask);
    if (ball.stem && hookOf(ball).seated) return [middle[0], ball.stem.at[1], middle[2]];
  }
  return [middle[0], hangPoint(tree, o.at).y + STEM_OVER_HANG, middle[2]];
}

/** True where an ornament hangs on a stem: a ball drawn real has its hook seated there, as the dressing places it; a stand-in hangs at any point. */
export function hookSeats(tree: GrownTree, cat: Catalogue, o: Ornament): boolean {
  const ask = { at: o.at, family: familyOf(o.design, cat), design: o.design, size: o.size, finish: o.finish, colour: '#000000' };
  return !(realOrnamentsOn() && isReal(ask)) || hookOf(placeBall(tree, ask)).seated;
}

/**
 * The film's design with the ball of S10 hung as the film hangs it (BALL_SET). The ball is the design's own gold
 * mirror ball that hangs most toward the fire of `room` (the room S10 shows), never `not` (the first ornament); in
 * a room with no fire, the nearest to the lens in S10's band of heights. It takes the film's colour, finish and size
 * and the film's design, the smooth ball's name. The fit rules stand over the hang point (kit/02-SUBJECT.md: ornaments keep clear of
 * each other and of the wire, and nothing passes through anything; the lead's ruling of 4:06 AM MT, Dec 13): where
 * the ball as the film hangs it fits at its own hang point by the hang rule (fitsAt) it stays there. Else it goes to
 * the nearest hang point that is free and fits, or changes places with the ball there (never `not`) where both fit
 * after it, as the first ball's rule does. A point takes the film's ball only where its hook finds a stem too
 * (`hookSeats`: a real ball's hook is seated there by the dressing's own answer; a stand-in hangs at any point), so
 * the ball the lens pushes in on never hangs on a hook that stands in the air. Where it fits nowhere it stays, and
 * the line says so. The count of the
 * design and every other ornament stay as they are, and the catalogue's theme is not changed. No hang point is
 * named by a number: on another growth the same rule finds its ball and its place. A design with no gold mirror
 * ball is handed back as it is.
 */
export function setBall(design: Design, cat: Catalogue, seed: number, room: string = design.room, not: Ornament | null = null): BallSeat {
  const tree = treeOf(design.species, design.heightFt, seed);
  const h = tree.height;
  const own = design.ornaments.filter((o) => o !== not && familyOf(o.design, cat) === BALL_FAMILY && o.colour === BALL_COLOUR && o.finish === BALL_FINISH);
  const fire = fireOf(room);
  const pick = fire ? ornamentToward(own, tree, fire) : nearestOrnament(own, tree, h * 0.3, h * 0.55) ?? nearestOrnament(own, tree, 0, h);
  if (!pick) return { design, at: null, said: `${BALL_SHOT} ball: the design hangs no ${BALL_COLOUR} ${BALL_FINISH} ball; nothing is changed` };
  const set: Ornament = { ...pick, ...BALL_SET };
  const was = `the ${pick.size} ${pick.colour} ${pick.finish} ball at hang ${pick.at}`;
  const film = `a ${set.size} ${set.colour} ${set.finish} ball`;
  const around = aroundFor(design, seed);
  const rest = design.ornaments.filter((o) => o !== pick);
  if (fitsAt(tree, around, cat, rest, set) && hookSeats(tree, cat, set)) {
    const ornaments = design.ornaments.map((o) => (o === pick ? set : o));
    return { design: { ...design, ornaments }, at: pick.at, said: `${BALL_SHOT} ball: ${was} hangs as ${film} in the film` };
  }
  // What stands in the way at its own point, for the line: the hang rule's own questions, in its order.
  const why = onWire(tree, around.strand, cat, set) ? "in the way of the strand's wire"
    : onTrunk(tree, cat, set) ? 'in the trunk'
      : onTrim(tree, around, cat, set) ? 'in the way of the base, a gift or the garland'
        : !hookSeats(tree, cat, set) ? 'its hook finds no stem'
          : 'touching another ornament';
  const from = hangPoint(tree, pick.at);
  const byAt = new Map(design.ornaments.map((o) => [o.at, o] as const));
  const points: { at: number; far: number }[] = [];
  for (let i = 0; i < tree.hangCount; i += 1) {
    if (i === pick.at) continue;
    const q = hangPoint(tree, i);
    points.push({ at: i, far: exact.hypot(q.x - from.x, q.y - from.y, q.z - from.z) });
  }
  points.sort((a, b) => a.far - b.far || a.at - b.at);
  for (const q of points) {
    const other = byAt.get(q.at);
    const moved: Ornament = { ...set, at: q.at };
    if (!other) {
      if (!fitsAt(tree, around, cat, rest, moved) || !hookSeats(tree, cat, moved)) continue;
      const ornaments = design.ornaments.map((o) => (o === pick ? moved : o));
      return { design: { ...design, ornaments }, at: q.at, said: `${BALL_SHOT} ball: ${was} does not fit there as ${film} (${why}); it hangs at hang ${q.at}, ${q.far.toFixed(2)} m, a free point that fits` };
    }
    if (other === not || familyOf(other.design, cat) !== BALL_FAMILY) continue;
    // The change of places: the film's ball fits there with the other gone, and the other fits here beside it.
    const others = rest.filter((o) => o !== other);
    const there: Ornament = { ...other, at: pick.at };
    if (!fitsAt(tree, around, cat, others, moved) || !fitsAt(tree, around, cat, [...others, moved], there) || !hookSeats(tree, cat, moved) || !hookSeats(tree, cat, there)) continue;
    const ornaments = design.ornaments.map((o) => (o === pick ? moved : o === other ? there : o));
    return { design: { ...design, ornaments }, at: q.at, said: `${BALL_SHOT} ball: ${was} does not fit there as ${film} (${why}); it hangs at hang ${q.at}, ${q.far.toFixed(2)} m, and changes places with the ${other.size} ${other.colour} ${other.finish} there` };
  }
  const ornaments = design.ornaments.map((o) => (o === pick ? set : o));
  return { design: { ...design, ornaments }, at: pick.at, said: `${BALL_SHOT} ball: ${was} does not fit there as ${film} (${why}) and no hang point fits it; it stays` };
}

/** What the cameras look at on the tree a design stands on. */
export function filmSubjects(design: Design, config: Pick<Config, 'seed' | 'formats' | 'catalogue'>): FilmSubjects {
  const tree: GrownTree = treeOf(design.species, design.heightFt, config.seed);
  const h = tree.height;
  const hangs: V3[] = [];
  for (let i = 0; i < tree.hangCount; i += 1) { const p = hangPoint(tree, i); hangs.push([p.x, p.y, p.z]); }
  const hung: V3[] = design.ornaments.map((o) => { const p = hangPoint(tree, o.at); return [p.x, p.y, p.z]; });
  const bulbs: V3[] = [];
  const n = strandBulbs(design);
  if (n > 0) {
    const strand = strandOf(design.species, design.heightFt, n, config.seed);
    for (let i = 0; i < strand.count; i += 1) bulbs.push([strand.bulbs[i * BULB_FLOATS]!, strand.bulbs[i * BULB_FLOATS + 1]!, strand.bulbs[i * BULB_FLOATS + 2]!]);
  }
  const fallback: V3 = [0, h * 0.5, tree.reach * 0.5];
  const twig = nearestToLens(hangs, h * 0.45, h * 0.6) ?? fallback;
  // The first ornament: a red glass ball, the nearest to the lens in its band of heights. Only a design with no ball
  // at all takes the nearest other ornament there. The lens looks at its middle, which hangs below its hang point.
  // The middle is where the ball is drawn: the real glass ball hangs higher than its stand-in (the dressing's
  // drawnCentre, the lead's ruling of 2:39 AM MT, Dec 13); with no look word it is the stand-in's place.
  // A design the film has seated (seatFirst) carries its first ball's point; any other design is read as it stands.
  const seat = seats.get(design);
  const first = (seat === undefined || seat.at === null ? undefined : design.ornaments.find((o) => o.at === seat.at))
    ?? pickBall(design, config.catalogue, tree, { colour: FIRST_COLOUR, low: h * 0.4, high: h * 0.62 }) ?? nearestOrnament(design.ornaments, tree, h * 0.4, h * 0.62);
  const ornament = first ? drawnCentre(tree, { at: first.at, family: familyOf(first.design, config.catalogue), design: first.design, size: first.size, finish: first.finish }) : twig;
  // The ball of S10, never the first ornament: the ball that carries the film's own mark (BALL_SET, set by setBall
  // in the film's design); in a design that holds none, a gold mirror ball as before. The lens looks at the middle
  // of the ball, which hangs below its hang point (where the ornaments part puts it). Where the room has a fire it
  // is the one of those balls that hangs most toward the fire, at any height: the lens then stands with its back to
  // the hearth and the ball's face holds the firebox with its fire (the lead's ruling of 9:25 PM, by the approved
  // M2). In a room with no fire it is the nearest to the lens in its band of heights, as before.
  const plan = roomPlan(design.room);
  const fire = fireOf(design.room);
  const balls = filmBalls(design, config.catalogue, first ?? null);
  const gold = fire ? ornamentToward(balls, tree, fire) : nearestOrnament(balls, tree, h * 0.3, h * 0.55) ?? nearestOrnament(balls, tree, 0, h);
  const ball = gold
    ? drawnCentre(tree, { at: gold.at, family: BALL_FAMILY, design: gold.design, size: gold.size, finish: gold.finish })
    : nearestToLens(hung.filter((p) => p[0] !== ornament[0] || p[1] !== ornament[1] || p[2] !== ornament[2]), h * 0.3, h * 0.55) ?? ornament;
  const bulb = nearestToLens(bulbs, h * 0.4, h * 0.6) ?? twig;
  const hero = heroFrame(h);
  // The topper as the trim part stands it on this tree: S09 puts its middle in its place in the frame.
  const star = topperBoxOf(tree, design.topper, design.topperSize);
  // The interface shots are framed for the wide layout at the film's full size.
  const panel = frameTree(config.formats.hd.width, config.formats.hd.height, h).camera;
  return {
    treeHeight: h,
    hero: insideLeftWall(plan, { position: hero.position, target: hero.target, shift: hero.shift }),
    panel: insideLeftWall(plan, { position: panel.position, target: panel.target, shift: panel.shift }),
    twig,
    bulb,
    ornament,
    ornamentAt: first ? first.at : null,
    ornamentRadius: first ? (ornamentWidth(first.size) * ornamentShape(familyOf(first.design, config.catalogue)).size[2]) / 2 : 0,
    stem: first ? stemOver(tree, config.catalogue, first, ornament) : ornament,
    ball,
    ballOut: ballLensWay(ball, fire),
    ballFrom: ballPushFrom(plan, ball, ballLensWay(ball, fire)),
    ballRadius: gold ? ornamentWidth(gold.size) / 2 : 0,
    ballOver: gold ? ornamentWidth(gold.size) / 2 + loopOver(gold.size) : 0,
    treeReach: tree.reach,
    starMiddle: (star.bottom + star.top) / 2,
    // The width the lights part draws a bulb of this style at: the stand-in's today.
    bulbWidth: STANDIN_BULB_WIDTH[design.bulb] ?? STANDIN_BULB_WIDTH.micro!,
    leftEnd: inWorld(plan, [0, 0, ROOM_SIZE.depth]),
  };
}

/**
 * How many metres there are from the top of a design's seated topper to the ceiling of its room. Every room's
 * ceiling is at ROOM_SIZE.height (wallPieces). The star of S09 starts its fall no higher than this allows.
 */
export function roomOverStar(design: Design, seed: number): number {
  return ROOM_SIZE.height - topperBoxOf(treeOf(design.species, design.heightFt, seed), design.topper, design.topperSize).top;
}

/** The film's lens stands at least this far inside the line of the room's left wall, in metres. */
export const LENS_INSIDE_LEFT_WALL = 0.05;

/**
 * The lens belongs in the room. A framing that would stand less than LENS_INSIDE_LEFT_WALL inside the line of the
 * room's left wall, or outside it, is brought to that far inside along the wall's normal, and no farther. The point it
 * looks at goes with it: the lens turns about the up axis until the trunk line stands where it stood across the
 * picture, to the last digit, and the point keeps its height and its distance in front of the trunk (its z). The
 * turn is small (under half a degree for the 5.5 cm the widest frame asks for). A framing that stands inside is
 * given back as it came.
 */
export function insideLeftWall(plan: RoomPlan, framing: FilmFraming): FilmFraming {
  const short = LENS_INSIDE_LEFT_WALL - inPlan(plan, framing.position)[0];
  if (!(short > 0)) return framing;
  const { cos: c, sin: s } = roomTurn(plan);
  const [cx, cy, cz] = framing.position;
  const [tx, ty, tz] = framing.target;
  // The wall's normal into the room is the plan's x, which lies along [cos, 0, -sin] of the world.
  const px = cx + short * c;
  const pz = cz - short * s;
  // The trunk stands on the up axis. Its place across the picture is the tangent of the angle, about that axis,
  // from the line of sight to the line from the lens to the trunk: cross over dot of the two, on the floor's plane.
  const fx = tx - cx;
  const fz = tz - cz;
  const tangent = (fx * -cz - fz * -cx) / (fx * -cx + fz * -cz);
  // The line of sight from the new place: the line to the trunk, turned back by that angle.
  const gx = -px + -pz * tangent;
  const gz = -pz - -px * tangent;
  const by = (tz - pz) / gz;
  return { position: [px, cy, pz], target: [px + gx * by, ty, tz], shift: framing.shift };
}

/** The driver of the film for a config and its timeline. Designs, subjects and ornament lists are kept, so a frame asked for again costs nothing new. */
export function createFilmDriver(config: Config, timeline: Timeline): FilmDriver {
  const cat = config.catalogue;
  const designs = new Map<string, Design>();
  const subjects = new Map<string, FilmSubjects>();
  const lists = new Map<string, readonly Ornament[]>();
  const none: readonly Ornament[] = [];
  const said = new Set<string>();
  // The theme the film hangs its first ball on: the one S06 shows.
  const firstShot = timeline.shots.find((x) => x.code === FIRST_SHOT);
  const firstTheme = firstShot ? shotLook(timeline, firstShot, 0, config).theme : null;
  // The theme the film sets its own ball in, and the room whose fire that ball is turned to: the ones S10 shows.
  const ballShot = timeline.shots.find((x) => x.code === BALL_SHOT);
  const ballLook = ballShot ? shotLook(timeline, ballShot, 0, config) : null;
  const view0 = openingView(cat);

  const designOf = (look: FilmLook): { key: string; design: Design } => {
    const key = `${look.theme}|${look.species ?? ''}|${look.snow ?? ''}|${look.bulb ?? ''}|${look.motion ?? ''}|${look.room}|${look.edit ? JSON.stringify(look.edit) : ''}`;
    let d = designs.get(key);
    if (!d) {
      d = themeDesign(look.theme, cat, config.defaults, config.seed);
      // The first ball is seated on the theme S06 shows, as the catalogue gives it and before any edit: the same
      // ball at the same point in every shot of that theme. The film says where in one line, once.
      const seat = look.theme === firstTheme ? seatFirst(d, cat, config.seed) : null;
      if (seat) {
        d = seat.design;
        if (!said.has(seat.said)) { said.add(seat.said); if (typeof console !== 'undefined') console.info(seat.said); }
      }
      // The ball of S10 is set on the theme S10 shows, as the catalogue gives it and before any edit, by the fire of
      // S10's room: the same ball at the same point in every shot of that theme. One line, once.
      if (ballLook && look.theme === ballLook.theme) {
        const set = setBall(d, cat, config.seed, ballLook.room, seat && seat.at !== null ? d.ornaments.find((o) => o.at === seat.at) ?? null : null);
        d = set.design;
        if (!said.has(set.said)) { said.add(set.said); if (typeof console !== 'undefined') console.info(set.said); }
      }
      // Another tree is an edit as the app makes it: each ornament goes to where it hung.
      const other = look.species !== null && look.species !== undefined && look.species !== d.species;
      if (other) d = editDesign(d, { species: look.species! }, cat, config.defaults, config.seed).design;
      // A look the catalogue gives as a design and not as a theme goes through the same edit rule.
      if (look.edit) d = editDesign(d, look.edit as Edit, cat, config.defaults, config.seed).design;
      d = { ...d, snow: look.snow ?? d.snow, bulb: look.bulb ?? d.bulb, motion: look.motion ?? d.motion, room: look.room };
      // On the theme's own tree with its own ornaments the cameras look at the seated ball (filmSubjects). An edited
      // design is read as it stands, as it always was: no lens of the film goes near its first ornament.
      if (seat && !other && !look.edit) seats.set(d, { ...seat, design: d });
      designs.set(key, d);
    }
    return { key, design: d };
  };

  // The room over the seated star of the design a look asks for: the look asks it while its star falls (S09).
  const overs = new Map<string, number>();
  const overStar = (look: FilmLook): number => {
    const { key, design } = designOf(look);
    let over = overs.get(key);
    if (over === undefined) { over = roomOverStar(design, config.seed); overs.set(key, over); }
    return over;
  };

  return (seconds: number): FilmFrame => {
    const shot = shotAtFrame(timeline, frameOfTime(timeline, seconds));
    const local = Math.max(0, seconds - shot.startFrame / timeline.grid.fps);
    const look = shotLook(timeline, shot, local, config, seconds, overStar);
    const { key, design } = designOf(look);
    let s = subjects.get(key);
    if (!s) { s = filmSubjects(design, config); subjects.set(key, s); }

    const all = design.ornaments;
    const count = look.ornaments >= 1 ? all.length : look.ornaments <= 0 ? 0 : Math.max(1, Math.round(look.ornaments * all.length));
    let ornaments: readonly Ornament[] = count >= all.length ? all : none;
    if (count > 0 && count < all.length) {
      const listKey = `${key}|${count}`;
      let list = lists.get(listKey);
      if (!list) {
        // The first ornament hung is the one the macro of S06 looks at; the rest follow from the bottom up.
        const first = all.find((o) => o.at === s!.ornamentAt);
        const rest = all.filter((o) => o !== first);
        const picked = new Set<Ornament>(first ? [first, ...rest.slice(0, count - 1)] : rest.slice(0, count));
        list = all.filter((o) => picked.has(o));
        lists.set(listKey, list);
      }
      ornaments = list;
    }
    const strands: StrandShown[] = design.lights > 0 ? look.strands.filter((x) => x.to > x.from).map((x) => ({ of: x.colour && x.colour !== design.lightColour ? { ...design, lightColour: x.colour } : design, from: x.from, to: x.to })) : [];
    const moment: Moment = {
      tree: design,
      room: look.lamps >= 1 ? design : { ...design, lamps: design.lamps * Math.max(0, look.lamps) },
      strands,
      ornaments,
      garland: look.garland ? design : null,
      topper: look.topper ? (design.topperGlow === look.topperGlow ? design : { ...design, topperGlow: look.topperGlow }) : null,
      // The base and its gifts come with S11 (the look says when): before it the tree stands in its stand alone.
      base: look.base ? design : null,
      come: ALL_ON,
      turn: look.turn,
      dark: look.dark,
      fade: null,
    };
    const cued = shotInterface(timeline, shot, local, cat);
    // The ornament S07 picks is the first ornament, the one the macro of S06 hung, once it hangs in the frame.
    const tagged = shot.code === PICKING_SHOT && cued?.picked ? ornaments.find((o) => o.at === s!.ornamentAt) : undefined;
    const ui = cued && cued.picked && tagged ? { ...cued, picked: { ...cued.picked, at: tagged.at } } : cued;
    // Where the interface is driven: the open step, lights out and photo mode go to the view. The lamps themselves
    // are drawn from the look, so the view's lights out stays off here and the room is not darkened twice.
    const view: View = ui ? { ...view0, step: ui.step ?? view0.step, photo: ui.photo } : view0;
    const held = look.heldAt;
    // The camera of S20 stops on the photo by itself, and S21 keeps its place, so the camera is asked at the film's own time.
    return { time: held ?? seconds, moment, view, camera: shotCamera(timeline, shot, local, s), look, ui, design, subject: macroSubject(shot.code, s) };
  };
}
