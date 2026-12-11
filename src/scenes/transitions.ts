// How a change of design is played: the transition rules (kit/02-SUBJECT.md, States and how they change).
// A species or height change turns the tree once and swaps at the moment it faces away, lights racing back up the new
// tree. A room change is a short dip through dark. A theme change runs its parts in order over under a second: tree,
// lights, ornaments, garland, topper, base. Another colour set races up the strand from the bottom (the same file, The
// lights). With reduced motion nothing turns, races or pops: the change cross-fades.
// Everything here is a pure function of the two designs and the time since the change began on the app clock, so any
// moment of a change can be drawn alone and in any order, and the film can replay it exactly. Nothing here draws.
import { sameDesign, type Catalogue, type Design } from '../app/design';

/** How a change is played: not at all, at once, by a race up the strand, by the tree's turn, by the room's dip, or part by part. */
export type ChangeKind = 'none' | 'plain' | 'colour' | 'tree' | 'room' | 'theme';

/** What made the change: a theme applied whole (undoing one is a theme again), or one control. */
export type ChangeCause = 'theme' | 'edit';

export interface Change {
  kind: ChangeKind;
  /** The tree itself is another one: another species or height. */
  tree: boolean;
  /** The room is another one. */
  room: boolean;
}

/**
 * What kind of change leads from one design to another. A theme is played part by part. One control that changes the
 * species or the height turns the tree; one that changes the room dips through dark; one that picks another colour set
 * sends the new colours racing up the strand; anything else shows at once. The custom colour's own value is among what
 * shows at once (a drag on a colour picker must not start a race at every step), as is a colour set on a tree that
 * carries no lights. A change of tree and room together is no single control, so it is played as a theme is.
 */
export function changeBetween(from: Design, to: Design, cause: ChangeCause, cat: Catalogue): Change {
  if (sameDesign(from, to, cat)) return { kind: 'none', tree: false, room: false };
  const tree = from.species !== to.species || from.heightFt !== to.heightFt;
  const room = from.room !== to.room;
  if (cause === 'theme' || (tree && room)) return { kind: 'theme', tree, room };
  if (tree) return { kind: 'tree', tree, room };
  if (room) return { kind: 'room', tree, room };
  if (from.lightColour !== to.lightColour && to.lights > 0) return { kind: 'colour', tree, room };
  return { kind: 'plain', tree, room };
}

// First numbers, in seconds, open to tuning. Half a second is one beat of the film's grid.
/** The tree turns once in this time and swaps half way, as it faces away. */
export const TREE_TURN_S = 1.5;
/** A room change: down to dark in the first half, the swap at the darkest, back up in the second. */
export const ROOM_DIP_S = 0.5;
/** Another colour set races up the strand from the bottom in this time. */
export const COLOUR_RACE_S = 0.75;
/** What a tree is dressed in, in the order a theme brings it on after the tree itself. */
export const DRESSING = ['lights', 'ornaments', 'garland', 'topper', 'base'] as const;
export type Dressing = (typeof DRESSING)[number];
/** When each part of a theme begins to come on, counted from the moment the tree swaps. Each has until the next begins. */
export const THEME_BEGINS: Readonly<Record<Dressing, number>> = { lights: 0.1, ornaments: 0.26, garland: 0.46, topper: 0.58, base: 0.68 };
/** A theme's parts are all on this long after the tree swaps. */
export const THEME_S = 0.8;
/** A theme with another room leads in with the first half of a dip through dark, so room and tree swap at its darkest. */
export const THEME_LEAD_S = 0.15;
/** With reduced motion a change is one cross-fade of this length. */
export const CROSS_FADE_S = 0.4;
/** The room lamps take this long to fade after the Lights out switch. */
export const LAMPS_FADE_S = 1;

/** What the scene draws at one moment of a change. */
export interface Showing {
  /** Nothing is left to play: the scene shows the new design as it is. */
  done: boolean;
  /** Which design's tree and room are drawn. Each is whole at every moment: one or the other, never a mix. */
  tree: 'old' | 'new';
  room: 'old' | 'new';
  /** How far each part of the new dressing has come on: 0 not at all, 1 wholly. Lights and ornaments come from the bottom up. */
  come: Readonly<Record<Dressing, number>>;
  /** The old dressing is still drawn wherever the new has not come. True only while it has its own tree to hang on. */
  old: boolean;
  /** The tree's extra turn in degrees, added to the view's: 0 up to but not 360. */
  turn: number;
  /** How dark the whole picture is drawn: 0 as it is, 1 dark. */
  dark: number;
  /** With reduced motion: how much of the new picture shows through the old one, 0 to 1. Null when nothing cross-fades. */
  fade: number | null;
}

const clamp01 = (x: number): number => (x >= 1 ? 1 : x > 0 ? x : 0);

/** A smooth step from 0 to 1 that starts and ends at rest and is half way at the half. */
export function smooth(x: number): number {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
}

const all = (v: number): Record<Dressing, number> => ({ lights: v, ornaments: v, garland: v, topper: v, base: v });
const settled = (): Showing => ({ done: true, tree: 'new', room: 'new', come: all(1), old: false, turn: 0, dark: 0, fade: null });

/** How long a change plays, in seconds. A change that shows at once takes none. */
export function changeLength(change: Change, reduced: boolean): number {
  if (change.kind === 'none' || change.kind === 'plain') return 0;
  if (reduced) return CROSS_FADE_S;
  if (change.kind === 'colour') return COLOUR_RACE_S;
  if (change.kind === 'tree') return TREE_TURN_S;
  if (change.kind === 'room') return ROOM_DIP_S;
  return (change.room ? THEME_LEAD_S : 0) + THEME_S;
}

/**
 * What the scene draws a time after a change began, in seconds on the app clock. A time before the change counts as its
 * first moment, and from its end on it is the new design; a time that is no number counts as the end, so a scene can
 * never stay half way.
 */
export function showing(change: Change, elapsed: number, reduced: boolean): Showing {
  const length = changeLength(change, reduced);
  const t = elapsed >= 0 ? elapsed : elapsed < 0 ? 0 : Infinity;
  if (t >= length) return settled();
  // Reduced motion: the new design whole, with the old picture fading off it. No turn, no race, no dip.
  if (reduced) return { ...settled(), done: false, fade: smooth(t / CROSS_FADE_S) };
  // Another colour set: the tree and all that hangs on it stay; the new colours climb the strand, the old still lit above them.
  if (change.kind === 'colour') return { ...settled(), done: false, come: { ...all(1), lights: clamp01(t / COLOUR_RACE_S) }, old: true };
  if (change.kind === 'tree') {
    const half = TREE_TURN_S / 2;
    const turn = (360 * smooth(t / TREE_TURN_S)) % 360;
    if (t < half) return { done: false, tree: 'old', room: 'old', come: all(0), old: true, turn, dark: 0, fade: null };
    // The new tree comes round dressed, and its lights race back up it for the rest of the turn.
    return { done: false, tree: 'new', room: 'new', come: { ...all(1), lights: clamp01((t - half) / half) }, old: false, turn, dark: 0, fade: null };
  }
  if (change.kind === 'room') {
    const half = ROOM_DIP_S / 2;
    if (t < half) return { done: false, tree: 'old', room: 'old', come: all(0), old: true, turn: 0, dark: smooth(t / half), fade: null };
    return { done: false, tree: 'new', room: 'new', come: all(1), old: false, turn: 0, dark: 1 - smooth((t - half) / half), fade: null };
  }
  // A theme: the tree first (with the room, at the darkest of a short dip when the room is another), then each part in order.
  const lead = change.room ? THEME_LEAD_S : 0;
  const swapped = t >= lead;
  const dark = lead === 0 ? 0 : swapped ? 1 - smooth((t - lead) / lead) : smooth(t / lead);
  const come = all(0);
  DRESSING.forEach((part, i) => {
    const begins = lead + THEME_BEGINS[part];
    const next = DRESSING[i + 1];
    const ends = lead + (next ? THEME_BEGINS[next] : THEME_S);
    come[part] = clamp01((t - begins) / (ends - begins));
  });
  // What hung on a tree that is gone goes with it: nothing is left hanging in the air or cut into another tree.
  return { done: false, tree: swapped ? 'new' : 'old', room: swapped ? 'new' : 'old', come, old: !change.tree || !swapped, turn: 0, dark, fade: null };
}

/** How far the room lamps have come from where they were to where they are going, a time after the Lights out switch: 0 to 1. A fade, so reduced motion keeps it. */
export function lampsCome(elapsed: number): number {
  return smooth(elapsed / LAMPS_FADE_S);
}

/** The lamp setting drawn a time after the switch, between the setting it left and the one it goes to. */
export function lampsBetween(from: number, to: number, elapsed: number): number {
  return from + (to - from) * lampsCome(elapsed);
}
