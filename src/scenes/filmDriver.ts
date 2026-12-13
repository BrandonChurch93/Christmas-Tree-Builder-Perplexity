// The film on the scene: for any time of the film, the moment the scene draws (the tree, what is on it, the room and
// its lamps), the view, the camera and what lies over the picture (the dark, the flash, the title). It joins the
// cameras, the light cues and the interface cues (src/film/) to a design, so the film is drawn from the same scene
// the app shows. A pure function of the time: any frame alone, in any order, the same on every run.
import type { Config } from '../core/config';
import * as exact from '../core/exact';
import { familyOf, type Catalogue, type Design, type Ornament } from '../app/design';
import { openingView, type View } from '../app/view';
import { type FilmCamera, type FilmFraming, type FilmSubjects, type V3, frameOfTime, macroSubject, shotCamera } from '../film/cameras';
import { type InterfaceState, shotInterface } from '../film/interfaceCues';
import { type FilmLook, shotLook } from '../film/looks';
import { type Timeline, shotAtFrame } from '../film/timeline';
import { STANDIN_BULB_WIDTH } from '../world/lights/standin';
import { BULB_FLOATS } from '../world/lights/strand';
import { ROOM_SIZE, type RoomPlan, inPlan, inWorld, roomPlan, roomTurn } from '../world/rooms/plan';
import { ornamentSettings } from '../world/ornaments/ornamentSettings';
import { ornamentCentre, ornamentShape, ornamentWidth } from '../world/ornaments/standin';
import { topperBox } from '../world/trim/standin';
import { hangPoint, type GrownTree } from '../world/tree/grow';
import { heroFrame } from './blockout';
import { editDesign, type Edit } from './edits';
import { frameTree } from './framing';
import type { Moment, StrandShown } from './playing';
import { themeDesign } from './themes';
import { strandBulbs, strandOf, treeOf } from './trees';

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
/** The ball of S10: gold, mirror by choice. */
export const BALL_COLOUR = 'Gold';
export const BALL_FINISH = 'Mirror';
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

/** The box of a room's plan the ball of S10 is turned to, so that its face holds it: the fire. */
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

/** The interface shot that picks an ornament of the tree: the interface puts its tag on it. */
export const PICKING_SHOT = 'S07';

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
  const first = pickBall(design, config.catalogue, tree, { colour: FIRST_COLOUR, low: h * 0.4, high: h * 0.62 }) ?? nearestOrnament(design.ornaments, tree, h * 0.4, h * 0.62);
  const ornament = first ? ornamentCentre(tree, { at: first.at, family: familyOf(first.design, config.catalogue), size: first.size }) : twig;
  // The ball of S10: gold and mirror by choice, never the first ornament. The lens looks at the middle of the ball,
  // which hangs below its hang point (where the ornaments part puts it). Where the room has a fire it is the one of
  // those balls that hangs most toward the fire, at any height: the lens then stands with its back to the hearth
  // and the ball's face holds the firebox with its fire (the lead's ruling of 9:25 PM, by the approved M2). In a
  // room with no fire it is the nearest to the lens in its band of heights, as before.
  const plan = roomPlan(design.room);
  const fireBox = plan.boxes.find((b) => b.name === BALL_MIRRORS);
  const fire = fireBox ? inWorld(plan, fireBox.at) : null;
  const gold = fire
    ? ornamentToward(ballsOf(design, config.catalogue, BALL_COLOUR, BALL_FINISH, first), tree, fire)
    : pickBall(design, config.catalogue, tree, { colour: BALL_COLOUR, finish: BALL_FINISH, low: h * 0.3, high: h * 0.55, not: first });
  const ball = gold
    ? ornamentCentre(tree, { at: gold.at, family: BALL_FAMILY, size: gold.size })
    : nearestToLens(hung.filter((p) => p[0] !== ornament[0] || p[1] !== ornament[1] || p[2] !== ornament[2]), h * 0.3, h * 0.55) ?? ornament;
  const bulb = nearestToLens(bulbs, h * 0.4, h * 0.6) ?? twig;
  const hero = heroFrame(h);
  // The topper as the trim part stands it on this tree: S09 puts its middle in its place in the frame.
  const star = topperBox(tree, design.topper, design.topperSize);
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
    ball,
    ballOut: ballLensWay(ball, fire),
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
  return ROOM_SIZE.height - topperBox(treeOf(design.species, design.heightFt, seed), design.topper, design.topperSize).top;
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
  const view0 = openingView(cat);

  const designOf = (look: FilmLook): { key: string; design: Design } => {
    const key = `${look.theme}|${look.species ?? ''}|${look.snow ?? ''}|${look.bulb ?? ''}|${look.motion ?? ''}|${look.room}|${look.edit ? JSON.stringify(look.edit) : ''}`;
    let d = designs.get(key);
    if (!d) {
      d = themeDesign(look.theme, cat, config.defaults, config.seed);
      // Another tree is an edit as the app makes it: each ornament goes to where it hung.
      if (look.species && look.species !== d.species) d = editDesign(d, { species: look.species }, cat, config.defaults, config.seed).design;
      // A look the catalogue gives as a design and not as a theme goes through the same edit rule.
      if (look.edit) d = editDesign(d, look.edit as Edit, cat, config.defaults, config.seed).design;
      d = { ...d, snow: look.snow ?? d.snow, bulb: look.bulb ?? d.bulb, motion: look.motion ?? d.motion, room: look.room };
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
