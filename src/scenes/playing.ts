// What is drawn while a change of design plays, and what happens when a change is asked for while one plays.
// src/scenes/transitions.ts says how far a change has come at a moment; this file turns that into the parts a scene
// draws (whose tree, whose room, which bulbs of which strand, which ornaments, whose garland, topper and base), and
// keeps the changes asked for in order. Everything here is a pure function of the designs asked for, what caused each
// and when on the app clock, so any moment can be drawn alone and in any order, and the film can replay it. Nothing
// here draws.
import type { Catalogue, Design, Ornament } from '../app/design';
import { changeBetween, changeLength, showing, type Change, type ChangeCause, type Dressing, type Showing } from './transitions';

/** One strand as far as it is drawn: its bulbs from share `from` of the way up the strand up to, but not, share `to`. */
export interface StrandShown {
  readonly of: Design;
  readonly from: number;
  readonly to: number;
}

/** What a scene draws at one moment. Every part is one design's or the other's, never a mix of the two. */
export interface Moment {
  /** The design whose tree stands, with its snow. */
  readonly tree: Design;
  /** The design whose room is drawn, with its switches and lamps. */
  readonly room: Design;
  /** The strands drawn: the new one from the bottom up to the line, the old one above it while it still hangs. */
  readonly strands: readonly StrandShown[];
  /** The ornaments drawn, in order of hang point, each on a hang point of the tree that stands. */
  readonly ornaments: readonly Ornament[];
  /** Whose garland, whose topper and whose base with its gifts are drawn; null while the tree carries none. */
  readonly garland: Design | null;
  readonly topper: Design | null;
  readonly base: Design | null;
  /** How far each part of the new dressing has come, for a scene that can draw a part on its way. */
  readonly come: Readonly<Record<Dressing, number>>;
  /** The tree's extra turn in degrees, how dark the picture is drawn, and the cross-fade of reduced motion (transitions.ts). */
  readonly turn: number;
  readonly dark: number;
  readonly fade: number | null;
}

/**
 * A moment in a plain shape, for the frame interface's report and for holding one machine to another: every part by
 * what it is made from, in place of the whole designs.
 */
export interface MomentReport {
  /** Species, height and snow of the tree that stands. */
  tree: string;
  /** The room drawn, its two switches and its lamp setting. */
  room: string;
  strands: { of: string; from: number; to: number }[];
  /** Each ornament drawn: hang point, design, finish, colour and size. */
  ornaments: string[];
  /** Null while the tree carries none of that part; 'none' for a design that has no garland. */
  garland: string | null;
  topper: string | null;
  base: string | null;
  come: Record<Dressing, number>;
  turn: number;
  dark: number;
  fade: number | null;
}

export function momentReport(m: Moment): MomentReport {
  return {
    tree: `${m.tree.species}|${m.tree.heightFt}|${m.tree.snow}`,
    room: `${m.room.room}|${m.room.switches.join(',')}|${m.room.lamps}`,
    strands: m.strands.map((s) => ({
      of: `${s.of.species}|${s.of.heightFt}|${s.of.bulb}|${s.of.lightColour}|${s.of.customLight}|${s.of.lights}|${s.of.motion}`,
      from: s.from,
      to: s.to,
    })),
    ornaments: m.ornaments.map((o) => `${o.at}|${o.design}|${o.finish}|${o.colour}|${o.size}`),
    garland: m.garland === null ? null : m.garland.garland === null ? 'none' : `${m.garland.garland}|${m.garland.drape}|${m.garland.rows}`,
    topper: m.topper === null ? null : `${m.topper.topper}|${m.topper.topperSize}|${m.topper.topperGlow}`,
    base: m.base === null ? null : `${m.base.base}|${m.base.gifts}|${m.base.paper}`,
    come: { ...m.come },
    turn: m.turn,
    dark: m.dark,
    fade: m.fade,
  };
}

/** How high a hang point sits on a design's tree: 0 at the foot of its crown, 1 at its top. */
export type Rise = (tree: Design, at: number) => number;

const ALL_ON: Readonly<Record<Dressing, number>> = { lights: 1, ornaments: 1, garland: 1, topper: 1, base: 1 };
const clamp01 = (x: number): number => (x >= 1 ? 1 : x > 0 ? x : 0);
const sameTree = (a: Design, b: Design): boolean => a.species === b.species && a.heightFt === b.heightFt;

/** A design drawn whole, with nothing in play. */
export function wholeMoment(design: Design): Moment {
  const strands = design.lights > 0 ? [{ of: design, from: 0, to: 1 }] : [];
  return { tree: design, room: design, strands, ornaments: design.ornaments, garland: design, topper: design, base: design, come: ALL_ON, turn: 0, dark: 0, fade: null };
}

/**
 * The parts drawn at one moment of a change from one design to another. Lights and ornaments come from the bottom up:
 * the new ones below the line, the old ones above it while they still hang. A part that is one piece (the garland, the
 * topper, the base with its gifts) is the new one from the moment its turn begins. Whatever the moment says, the new
 * dressing is never drawn on the old tree and the old dressing never on the new one.
 */
export function partsAt(from: Design, to: Design, s: Showing, rise: Rise): Moment {
  if (s.done) return wholeMoment(to);
  const tree = s.tree === 'new' ? to : from;
  const room = s.room === 'new' ? to : from;
  const same = sameTree(from, to);
  const mayNew = s.tree === 'new' || same;
  const mayOld = s.old && (s.tree === 'old' || same);
  const come: Record<Dressing, number> = { lights: 0, ornaments: 0, garland: 0, topper: 0, base: 0 };
  if (mayNew) for (const part of Object.keys(come) as Dressing[]) come[part] = clamp01(s.come[part]);

  const strands: StrandShown[] = [];
  if (come.lights > 0 && to.lights > 0) strands.push({ of: to, from: 0, to: come.lights });
  if (mayOld && come.lights < 1 && from.lights > 0) strands.push({ of: from, from: come.lights, to: 1 });

  const line = come.ornaments;
  const below = (at: number): boolean => line >= 1 || (line > 0 && rise(tree, at) < line);
  let ornaments: readonly Ornament[];
  if (line >= 1) ornaments = to.ornaments;
  else if (line <= 0) ornaments = mayOld ? from.ornaments : [];
  else ornaments = [...to.ornaments.filter((o) => below(o.at)), ...(mayOld ? from.ornaments.filter((o) => !below(o.at)) : [])].sort((a, b) => a.at - b.at);

  const piece = (part: 'garland' | 'topper' | 'base'): Design | null => (come[part] > 0 ? to : mayOld ? from : null);
  return { tree, room, strands, ornaments, garland: piece('garland'), topper: piece('topper'), base: piece('base'), come, turn: s.turn, dark: s.dark, fade: s.fade };
}

/** The changes a scene has been asked for, as far as they still matter: the one in play, and the one that waits for it. */
export interface Play {
  /** The design shown when nothing plays; while a change plays, the design it leads to. */
  readonly to: Design;
  /** The design the change in play leads from. Null while nothing plays. */
  readonly from: Design | null;
  readonly change: Change;
  /** When the change in play began, in seconds on the app clock. */
  readonly at: number;
  /** A change asked for while one plays. It begins when that one ends. Only the newest is kept. */
  readonly next: { readonly design: Design; readonly cause: ChangeCause } | null;
  /** Reduced motion: every played change is one cross-fade. */
  readonly reduced: boolean;
}

const NO_CHANGE: Change = { kind: 'none', tree: false, room: false };

/** A scene at rest on a design. */
export function settledOn(design: Design, reduced = false): Play {
  return { to: design, from: null, change: NO_CHANGE, at: 0, next: null, reduced };
}

// From rest: the same design changes nothing, a plain change shows at once, a played one begins at `at`.
function begin(rest: Play, design: Design, cause: ChangeCause, at: number, cat: Catalogue): Play {
  const change = changeBetween(rest.to, design, cause, cat);
  if (change.kind === 'none') return rest;
  if (change.kind === 'plain') return settledOn(design, rest.reduced);
  return { to: design, from: rest.to, change, at, next: null, reduced: rest.reduced };
}

/**
 * The play as it stands at a time: a change that has ended is over, and one that waited for it has begun at the moment
 * it ended. A time that is no number counts as after everything, so a scene can never stay half way.
 */
export function advance(play: Play, now: number, cat: Catalogue): Play {
  let p = play;
  while (p.from !== null) {
    const end = p.at + changeLength(p.change, p.reduced);
    if (now < end) break;
    const rest = settledOn(p.to, p.reduced);
    p = p.next === null ? rest : begin(rest, p.next.design, p.next.cause, end, cat);
  }
  return p;
}

/**
 * A change asked for at a time on the app clock. Changes are asked for in order of time. At rest it begins at once.
 * While another plays: one that shows at once goes to that change's target at once, so it is seen as soon as its part
 * is; one that is played waits for the end, and of several that wait only the newest design is kept, played as a theme
 * if any of them was one. Asking for the design already asked for last changes nothing.
 */
export function ask(play: Play, design: Design, cause: ChangeCause, now: number, cat: Catalogue): Play {
  const p = advance(play, now, cat);
  if (p.from === null) return begin(p, design, cause, now, cat);
  const kind = changeBetween(p.next ? p.next.design : p.to, design, cause, cat).kind;
  if (kind === 'none') return p;
  if (p.next) return { ...p, next: { design, cause: p.next.cause === 'theme' || cause === 'theme' ? 'theme' : 'edit' } };
  if (kind === 'plain') return { ...p, to: design };
  return { ...p, next: { design, cause } };
}

/** What a scene draws at a time on the app clock. */
export function momentAt(play: Play, now: number, cat: Catalogue, rise: Rise): Moment {
  const p = advance(play, now, cat);
  if (p.from === null) return wholeMoment(p.to);
  return partsAt(p.from, p.to, showing(p.change, now - p.at, p.reduced), rise);
}
