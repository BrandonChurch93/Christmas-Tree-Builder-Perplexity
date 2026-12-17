// The film on the scene: for any time of the film, the moment the scene draws (the tree, what is on it, the room and
// its lamps), the view, the camera and what lies over the picture (the dark, the flash, the title). It joins the
// cameras, the light cues and the interface cues (src/film/) to a design, so the film is drawn from the same scene
// the app shows. A pure function of the time: any frame alone, in any order, the same on every run.
import type { Config } from '../core/config';
import * as exact from '../core/exact';
import { familyOf, type Catalogue, type Design, type Ornament } from '../app/design';
import { openingView, type View } from '../app/view';
import { type FilmCamera, type FilmSubjects, type V3, S06_AWAY, S10_PUSH, frameOfTime, macroSubject, s06Back, shotCamera } from '../film/cameras';
import { type InterfaceState, shotInterface } from '../film/interfaceCues';
import { type FilmLook, shotLook } from '../film/looks';
import { type Timeline, shotAtFrame } from '../film/timeline';
import { STANDIN_BULB_WIDTH } from '../world/lights/standin';
import { BULB_FLOATS } from '../world/lights/strand';
import { ROOM_SIZE, type RoomPlan, inPlan, inWorld, roomPlan } from '../world/rooms/plan';
import { insideLeftWall } from './walls';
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
import { photoWholeOf } from './whole';
import type { Moment, StrandShown } from './playing';
import { themeDesign } from './themes';
import { type Around, inTheWay, nearestFit, spaceOf, touching } from './placing';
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

/**
 * The design a part of the strand is lit by: the frame's own, or the same with the colour set the look names for
 * that part, and with the film's own custom colour where the look gives its six digits (the light show). The same
 * object where nothing differs, so a strand that has not changed is not built again.
 */
export function strandDesign(design: Design, x: { colour: string | null; custom?: string }): Design {
  const lightColour = x.colour ?? design.lightColour;
  const customLight = x.custom ?? design.customLight;
  return lightColour === design.lightColour && customLight === design.customLight ? design : { ...design, lightColour, customLight };
}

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
 * The golds of the catalogue, the one the film looks for first: Gold, and the pale gold, Champagne (the lead's
 * decision (371) of Dec 14: the theme's gold kinds may be asked in either, row 159, and the film finds S10's ball
 * both ways). The gold of a design is the first of these it hangs a mirror ball in (`goldOf`), so a design that
 * hangs Gold mirror balls is read as it always was, whatever else it hangs in Champagne.
 */
export const BALL_COLOURS: readonly string[] = [BALL_COLOUR, 'Champagne'];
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
 * then in that colour, then any ball. Empty when the design hangs no ball. With no colour named it is the design's
 * own gold (`goldOf`).
 */
export function ballsOf(design: Design, cat: Catalogue, colour: string | null = null, finish: string | null = BALL_FINISH, not: Ornament | null = null): Ornament[] {
  const balls = design.ornaments.filter((o) => o !== not && familyOf(o.design, cat) === BALL_FAMILY);
  const asked = colour ?? goldOf(design, cat, not);
  const coloured = balls.filter((o) => o.colour === asked);
  const finished = finish === null ? [] : coloured.filter((o) => o.finish === finish);
  return finished.length ? finished : coloured.length ? coloured : balls;
}

/** True for a ball that carries the film's own mark (BALL_SET): its design, colour, finish and size, all four. */
export function isFilmBall(o: Pick<Ornament, 'design' | 'colour' | 'finish' | 'size'>): boolean {
  return o.design === BALL_SET.design && o.colour === BALL_SET.colour && o.finish === BALL_SET.finish && o.size === BALL_SET.size;
}

/**
 * The gold of a design: the first of the golds (BALL_COLOURS) in which it hangs a ball of the theme in the mirror
 * finish, the film's own ball (`isFilmBall`) and `not` left out; with none in the mirror finish, the first it hangs a
 * ball in at all; with none, Gold. So the theme whose gold mirror balls are Gold and the theme whose are Champagne
 * give the same balls, and the ball the film has set in a design is never counted as the theme's own gold.
 */
export function goldOf(design: Pick<Design, 'ornaments'>, cat: Catalogue, not: Ornament | null = null): string {
  const balls = design.ornaments.filter((o) => o !== not && familyOf(o.design, cat) === BALL_FAMILY && !isFilmBall(o));
  return BALL_COLOURS.find((c) => balls.some((o) => o.colour === c && o.finish === BALL_FINISH)) ?? BALL_COLOURS.find((c) => balls.some((o) => o.colour === c)) ?? BALL_COLOUR;
}

/**
 * The balls of a design that carry the film's own mark (BALL_SET); with none, the design's balls as `ballsOf` gives
 * them. The mark is told by its design too (Mercury, the smooth ball): a theme whose own gold balls are Large
 * Champagne Mirror ones (Ribbed, rows 151 and 159) hangs none of the mark, and the film's design holds one.
 */
export function filmBalls(design: Design, cat: Catalogue, not: Ornament | null = null): Ornament[] {
  const set = design.ornaments.filter((o) => o !== not && familyOf(o.design, cat) === BALL_FAMILY && isFilmBall(o));
  return set.length ? set : ballsOf(design, cat, goldOf(design, cat, not), BALL_FINISH, not);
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
/**
 * The first ornament of the film is a red ball in its mirror finish: the smallest such ball the design hangs
 * (`firstSize`; the lead's decision (301) of Dec 14: the rule reads the size from the design and holds no value of
 * a theme, so a theme whose kinds are Large, which hangs no Small ball, still has its first ball).
 */
export const FIRST_FINISH = 'Mirror';
/** True for a ball the film's first may be: a glass ball, red, in its mirror finish, of any size. */
export function firstKind(o: Pick<Ornament, 'design' | 'colour' | 'finish'>, cat: Catalogue): boolean {
  return familyOf(o.design, cat) === BALL_FAMILY && o.colour === FIRST_COLOUR && o.finish === FIRST_FINISH;
}
/** The size of the film's first ball in a design: the smallest its red mirror balls have (the catalogue's sizes run from small to large); null where it hangs none. */
export function firstSize(design: Pick<Design, 'ornaments'>, cat: Catalogue): string | null {
  let least = Infinity;
  for (const o of design.ornaments) if (firstKind(o, cat)) least = Math.min(least, cat.ornamentSizes.indexOf(o.size));
  return Number.isFinite(least) && least >= 0 ? cat.ornamentSizes[least]! : null;
}
/**
 * The places the film names for its two balls (the lead's decision (125) of 9:36 PM MT, Dec 13): the middle of the
 * ball as it is drawn, in the scene's own measures, metres from the foot of the tree, in which every room is stood.
 * Each ball hangs at the open hang place nearest to its place (`seatFirst`, `setBall`), so no change of the theme's
 * fill round it moves the frame the film was made for. They are places, not hang points: on another growth the same
 * rule finds the nearest open place there. S10's is the one the ball holds the whole hearth and its fire from.
 */
export const FIRST_PLACE: Readonly<V3> = [-0.151, 1.362, 0.419];
export const BALL_PLACE: Readonly<V3> = [-0.64, 0.343, 0.106];
/**
 * S06's lens at five places of its arc: degrees round the ball and metres from its middle (src/film/cameras.ts, S06),
 * before a ball of M1's size. Before a wider ball the lens stands back by its width over M1's (s06Back), and the
 * sight is asked from there (showsToFirstLens).
 */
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
  const back = s06Back(r);
  for (const [deg, near] of FIRST_LENS) {
    const away = near * back;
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

/** How far the middle of a ball of this kind, drawn at this hang point, is from a place of the film, in metres. */
function farFrom(tree: GrownTree, o: Pick<Ornament, 'at' | 'design' | 'size' | 'finish'>, place: Readonly<V3>): number {
  const c = drawnCentre(tree, { at: o.at, family: BALL_FAMILY, design: o.design, size: o.size, finish: o.finish });
  return exact.hypot(c[0] - place[0], c[1] - place[1], c[2] - place[2]);
}

/** Every hang point of a tree, the nearest first: by how far a ball of this kind, drawn there, is from a place of the film. */
function placesNear(tree: GrownTree, ball: Pick<Ornament, 'design' | 'size' | 'finish'>, place: Readonly<V3>): { at: number; far: number }[] {
  const out: { at: number; far: number }[] = [];
  for (let i = 0; i < tree.hangCount; i += 1) out.push({ at: i, far: farFrom(tree, { ...ball, at: i }, place) });
  return out.sort((a, b) => a.far - b.far || a.at - b.at);
}

/** What `hungWith` did: the design's ornaments, and those that gave way with the hang point each went to. */
interface MadeWay { ornaments: Ornament[]; gave: { o: Ornament; to: number }[] }

/**
 * A design's ornaments with a ball of the film hung in the place of its own pick, the theme round it: an ornament
 * that hangs at the ball's point or touches it there gives way and goes to the hang point nearest its own where it
 * fits by the hang rule (nearestFit, as a hand in the page moves it), in the order the design holds them. Every
 * other ornament stays, and the count stays. Null where `keep` (the film's other ball) would have to give way, or
 * where one that gives way fits nowhere: the film's ball does not hang there.
 */
function hungWith(tree: GrownTree, around: Around, cat: Catalogue, ornaments: readonly Ornament[], pick: Ornament, ball: Ornament, keep: Ornament | null): MadeWay | null {
  const space = spaceOf(tree, ball, cat);
  const way = ornaments.filter((o) => o !== pick && (o.at === ball.at || touching(space, spaceOf(tree, o, cat))));
  if (keep && way.includes(keep)) return null;
  const hung = ornaments.filter((o) => o !== pick && !way.includes(o));
  hung.push(ball);
  const now = new Map<Ornament, Ornament>([[pick, ball]]);
  for (const o of way) {
    const { at: _was, ...kind } = o;
    const to = nearestFit(tree, around, cat, hung, o.at, kind);
    if (to < 0) return null;
    const there: Ornament = { ...kind, at: to };
    hung.push(there);
    now.set(o, there);
  }
  return { ornaments: ornaments.map((o) => now.get(o) ?? o), gave: way.map((o) => ({ o, to: now.get(o)!.at })) };
}

/** The film's words on what gave way to a ball of its own: nothing, or each ornament with where it went. */
function gaveWay(gave: MadeWay['gave']): string {
  if (gave.length === 0) return 'nothing gives way';
  return `${gave.length} of the theme give${gave.length === 1 ? 's' : ''} way (${gave.map(({ o, to }) => `the ${o.size} ${o.colour} ${o.finish} at hang ${o.at} to ${to}`).join('; ')})`;
}

/** A length in metres said in whole millimetres. */
const mm = (m: number): string => `${(m * 1000).toFixed(0)} mm`;

/**
 * The film's design with its first ball held to the film's place (FIRST_PLACE; the lead's decision (125)). The ball
 * is the design's own red mirror ball of the smallest size it hangs (firstSize), the one nearest the place, and it hangs at the open hang place
 * nearest the place. A place is open to it where nothing that is not an ornament stands in its way by the hang rule
 * (inTheWay: the strand's wire, the trunk, the base, a gift, the garland as its beads rest), where its hook finds a
 * stem (`hookSeats`: a real ball's hook is seated by the dressing's own answer; a stand-in hangs at any point) and
 * where it shows to S06's lens (showsToFirstLens): a place a hand in the page can hang it at. A place that faces the
 * room (firstTurn within FIRST_TURN) comes before one turned from it, and the line says which. The theme fills
 * round it: an ornament at that point, or touching the ball there, gives way to the nearest place where it fits
 * (`hungWith`). The count of the design stays, and the catalogue's own design is not changed: the move is the
 * film's. No hang point is named by a number anywhere. Asked again for the same design, or for a design it has
 * seated, it answers the same without counting again.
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
  const size = firstSize(design, cat);
  const smalls = design.ornaments.filter((o) => firstKind(o, cat) && o.size === size);
  let pick: Ornament | null = null;
  let pickFar = Infinity;
  for (const o of smalls) {
    const far = farFrom(tree, o, FIRST_PLACE);
    if (far < pickFar || (far === pickFar && pick !== null && o.at < pick.at)) { pick = o; pickFar = far; }
  }
  if (!pick) return done(null, 'first ball: the design hangs no red mirror ball; nothing is moved');
  const own = pick;
  const turn = (at: number): number => firstTurn(tree, at, own.size);
  const around = aroundFor(design, seed);
  const places = placesNear(tree, own, FIRST_PLACE);
  // What the place itself answers is asked once: the hang rule's things in the way, the hook's stem, the lens's sight.
  const asked = new Map<number, boolean>();
  const open = (at: number): boolean => {
    let is = asked.get(at);
    if (is === undefined) {
      const ball: Ornament = { ...own, at };
      is = !inTheWay(tree, around, cat, ball) && hookSeats(tree, cat, ball) && showsToFirstLens(tree, at, own.size, own.finish, own.design);
      asked.set(at, is);
    }
    return is;
  };
  // A place that faces the room before one turned from it; in each, the nearest to the film's place first.
  for (const facing of [true, false]) {
    for (const q of places) {
      if ((turn(q.at) <= FIRST_TURN) !== facing || !open(q.at)) continue;
      const made = hungWith(tree, around, cat, design.ornaments, own, { ...own, at: q.at }, null);
      if (!made) continue;
      const side = facing ? 'faces the room' : 'turned from the room';
      const where = `the open place nearest the film's place (${mm(q.far)} from it), ${side} (${turn(q.at).toFixed(0)} degrees round from the hero wide's lens)`;
      if (q.at === own.at) return done(own.at, `first ball: hang ${own.at} is ${where}; nothing is moved`);
      return done(q.at, `first ball: hang ${own.at} to ${q.at}, ${where}: ${gaveWay(made.gave)}`, made.ornaments);
    }
  }
  return done(own.at, `first ball: no hang place is open to it (clear of the wire, the trunk and the trimmings, a stem for its hook, shown to the lens); hang ${own.at} stays`);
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
 * The film's design with the ball of S10 hung as the film hangs it (BALL_SET) and held to the film's place
 * (BALL_PLACE; the lead's decision (125)). The ball is the design's own gold mirror ball that hangs nearest the
 * place, never `not` (the first ornament). It takes the film's colour, finish and size and the film's design, the
 * smooth ball's name, and it hangs at the open hang place nearest the place. A place is open to it where nothing
 * that is not an ornament stands in its way by the hang rule (inTheWay: the strand's wire, the trunk, the base, a
 * gift, the garland as its beads rest; kit/02-SUBJECT.md: nothing passes through anything) and where its hook finds
 * a stem (`hookSeats`: a real ball's hook is seated there by the dressing's own answer; a stand-in hangs at any
 * point), so the ball the lens pushes in on never hangs in a bead or on a hook that stands in the air: a place a
 * hand in the page can hang it at. The theme fills round it: an ornament at that point, or touching the ball there,
 * gives way to the nearest place where it fits (`hungWith`), never `not`: a place where the first ornament would
 * have to give way is passed by. Where no place is open the ball stays, and the line says so. The count of the
 * design stays, and the catalogue's theme is not changed. No hang point is named by a number: on another growth the
 * same rule finds its ball and its place. A design with no gold mirror ball is handed back as it is. The gold is
 * the design's own (`goldOf`: Gold, or Champagne where the theme's gold kinds are asked in it), so the balls it picks
 * from are the same balls whichever of the two the theme names, and S10's ball keeps its hang point.
 */
export function setBall(design: Design, cat: Catalogue, seed: number, not: Ornament | null = null): BallSeat {
  const tree = treeOf(design.species, design.heightFt, seed);
  const gold = goldOf(design, cat, not);
  const own = design.ornaments.filter((o) => o !== not && familyOf(o.design, cat) === BALL_FAMILY && o.colour === gold && o.finish === BALL_FINISH && !isFilmBall(o));
  let pick: Ornament | null = null;
  let pickFar = Infinity;
  for (const o of own) {
    const far = farFrom(tree, { ...BALL_SET, at: o.at }, BALL_PLACE);
    if (far < pickFar || (far === pickFar && pick !== null && o.at < pick.at)) { pick = o; pickFar = far; }
  }
  if (!pick) return { design, at: null, said: `${BALL_SHOT} ball: the design hangs no ${BALL_COLOURS.join(' or ')} ${BALL_FINISH} ball; nothing is changed` };
  const set: Ornament = { ...pick, ...BALL_SET };
  const was = `the ${pick.size} ${pick.colour} ${pick.finish} ball at hang ${pick.at}`;
  const film = `a ${set.size} ${set.colour} ${set.finish} ball`;
  const around = aroundFor(design, seed);
  for (const q of placesNear(tree, set, BALL_PLACE)) {
    const ball: Ornament = { ...set, at: q.at };
    if (inTheWay(tree, around, cat, ball) || !hookSeats(tree, cat, ball)) continue;
    const made = hungWith(tree, around, cat, design.ornaments, pick, ball, not);
    if (!made) continue;
    const where = q.at === pick.at ? 'there' : `at hang ${q.at}`;
    return { design: { ...design, ornaments: made.ornaments }, at: q.at, said: `${BALL_SHOT} ball: ${was} hangs as ${film} in the film ${where}, the open place nearest the film's place (${mm(q.far)} from it): ${gaveWay(made.gave)}` };
  }
  const ornaments = design.ornaments.map((o) => (o === pick ? set : o));
  return { design: { ...design, ornaments }, at: pick.at, said: `${BALL_SHOT} ball: ${was} hangs as ${film} in the film; no hang place is open to it (clear of the wire, the trunk and the trimmings, a stem for its hook); it stays` };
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
  // What the film's tree carries when it is whole: the hero wide and the interface shots are framed for it, as the
  // page frames its first view for the tree it shows (heroShare, src/scenes/framing.ts).
  const whole = photoWholeOf(tree, { topper: design.topper, topperSize: design.topperSize }, { base: design.base, gifts: design.gifts }, config.seed);
  const hero = heroFrame(h, whole);
  // The topper as the trim part stands it on this tree: S09 puts its middle in its place in the frame.
  const star = topperBoxOf(tree, design.topper, design.topperSize);
  // The interface shots are framed for the wide layout at the film's full size.
  const panel = frameTree(config.formats.hd.width, config.formats.hd.height, h, undefined, whole).camera;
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

// The lens belongs in the room: the rule and its number are the walls' (src/scenes/walls.ts), one for the film and the page.
export { LENS_INSIDE_LEFT_WALL, insideLeftWall } from './walls';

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
  // The theme the film sets its own ball in: the one S10 shows.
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
      // The ball of S10 is set on the theme S10 shows, as the catalogue gives it and before any edit, at the film's
      // place: the same ball at the same point in every shot of that theme. One line, once.
      if (ballLook && look.theme === ballLook.theme) {
        const set = setBall(d, cat, config.seed, seat && seat.at !== null ? d.ornaments.find((o) => o.at === seat.at) ?? null : null);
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
    const strands: StrandShown[] = design.lights > 0 ? look.strands.filter((x) => x.to > x.from).map((x) => ({ of: strandDesign(design, x), from: x.from, to: x.to })) : [];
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
