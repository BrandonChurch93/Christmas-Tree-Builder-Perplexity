// Easing and drift for the camera of the live page (Phase 2 work list, item 7).
// A gesture moves the aim, and what is shown glides to it, so a wheel notch or a key press does not jump. Left alone,
// the tree sways a little on the app clock. Both are pure rules of what came in and the time. Under reduced motion there
// is neither: the view shown is the aim (kit/02-SUBJECT.md, Reduced motion: no camera drift).
// Only the live page uses them: a still, a film frame and the probe show the view they are given.
import { exp, sin } from '../core/exact';
import type { Stance } from './gestures';
import { TILT_MAX, TILT_MIN, wrapTurn, type View } from './view';

/** Seconds in which a glide covers all but 1/e of what is left. A first number: no hand has tried it. */
export const GLIDE_TIME = 0.09;
/** A glide this near its aim lands on it: degrees of turn and of tilt, and a share of the way closer. */
export const GLIDE_END_DEG = 0.01;
export const GLIDE_END_CLOSER = 0.0002;
/** The drift: seconds left alone before it begins, seconds it takes to come in, seconds to go out when a hand comes back. */
export const DRIFT_AFTER = 6;
export const DRIFT_IN = 3;
export const DRIFT_OUT = 0.5;
/** The drift: the tree sways this many degrees to each side, once round in this many seconds. First numbers. */
export const DRIFT_TURN = 2;
export const DRIFT_PERIOD = 24;

/** A glide: where the view is going, and how far what is shown still lies from it (shown less aim). */
export interface Glide {
  readonly aim: Stance;
  /** Degrees of turn, counted the way they were turned, so more than half a round is glided as it was made. */
  readonly turn: number;
  readonly tilt: number;
  readonly closer: number;
}

const stanceOf = (v: Stance): Stance => ({ turn: v.turn, tilt: v.tilt, closer: v.closer });
const same = (a: Stance, b: Stance): boolean => a.turn === b.turn && a.tilt === b.tilt && a.closer === b.closer;

/** The shorter way round from one turn to another, in degrees, from -180 up to but not 180. */
export function shortWay(from: number, to: number): number {
  const d = wrapTurn(to - from);
  return d >= 180 ? d - 360 : d;
}

/** A view at rest: shown where it aims. */
export function atRest(aim: Stance): Glide {
  return { aim: stanceOf(aim), turn: 0, tilt: 0, closer: 0 };
}

/** Nothing is left to glide. */
export function resting(g: Glide): boolean {
  return g.turn === 0 && g.tilt === 0 && g.closer === 0;
}

/** The aim moved: the picture stays where it is, and glides to the new aim from there. */
export function aimAt(g: Glide, aim: Stance): Glide {
  return {
    aim: stanceOf(aim),
    turn: g.turn - shortWay(g.aim.turn, aim.turn),
    tilt: g.tilt - (aim.tilt - g.aim.tilt),
    closer: g.closer - (aim.closer - g.aim.closer),
  };
}

/** A glide some seconds on: what is left shrinks by the same share in the same time, and a glide near its aim lands on it. */
export function glided(g: Glide, seconds: number): Glide {
  if (resting(g) || !(seconds > 0)) return g;
  const keep = seconds >= GLIDE_TIME * 40 ? 0 : exp(-seconds / GLIDE_TIME);
  const turn = g.turn * keep;
  const tilt = g.tilt * keep;
  const closer = g.closer * keep;
  return {
    aim: g.aim,
    turn: Math.abs(turn) < GLIDE_END_DEG ? 0 : turn,
    tilt: Math.abs(tilt) < GLIDE_END_DEG ? 0 : tilt,
    closer: Math.abs(closer) < GLIDE_END_CLOSER ? 0 : closer,
  };
}

/** What is shown now: the aim itself at rest, to its last digit, and a view inside the limits on the way. */
export function shownOf(g: Glide): Stance {
  if (resting(g)) return g.aim;
  return {
    turn: g.turn === 0 ? g.aim.turn : wrapTurn(g.aim.turn + g.turn),
    tilt: g.tilt === 0 ? g.aim.tilt : Math.min(TILT_MAX, Math.max(TILT_MIN, g.aim.tilt + g.tilt)),
    closer: g.closer === 0 ? g.aim.closer : Math.min(1, Math.max(0, g.aim.closer + g.closer)),
  };
}

/** When a hand last moved, on the app clock in seconds, and how much of the drift was showing then (0 to 1). */
export interface Rest {
  readonly since: number;
  readonly from: number;
}

export const NO_REST: Rest = { since: 0, from: 0 };

/** How much of the drift shows: none until the view has been left alone for DRIFT_AFTER, then in over DRIFT_IN; what was showing when a hand came back goes out over DRIFT_OUT. */
export function driftShare(rest: Rest, now: number): number {
  const alone = now - rest.since;
  if (!(alone > 0)) return rest.from;
  const out = rest.from - alone / DRIFT_OUT;
  const back = (alone - DRIFT_AFTER) / DRIFT_IN;
  return Math.min(1, Math.max(0, out, back));
}

/** A hand moved: what shows of the drift starts to go out from where it is. */
export function touched(rest: Rest, now: number): Rest {
  return { since: now, from: driftShare(rest, now) };
}

/** How far the drift turns the tree at a time on the app clock, in degrees, for a share of it. */
export function driftTurn(now: number, share: number): number {
  if (!(share > 0)) return 0;
  const round = (now / DRIFT_PERIOD) % 1;
  return DRIFT_TURN * share * sin(2 * Math.PI * round);
}

export interface EaseHost {
  /** The view the scene shows; null while it has none. */
  view(): View | null;
  /** Plays a view. */
  play(view: View): void;
}

export interface Easer {
  /** The view a gesture starts from: the scene's view with the stance aimed at, not the one on its way there. */
  view(): View | null;
  /** A gesture's view: the aim moves there. */
  show(view: View): void;
  /** A hand moved on the tree: a pointer, the wheel or a key. */
  touch(): void;
  /** One frame at a time on the app clock, in seconds: the glide moves on, the drift is added, and the view is played when it changed. */
  frame(now: number, reduced: boolean): void;
}

/** The glide and the drift of one page, between the gestures and the scene. */
export function createEaser(host: EaseHost): Easer {
  let glide: Glide | null = null;
  let drawn: Stance | null = null;
  let rest: Rest = NO_REST;
  let last = -1;
  let woke = false;
  // A view moved by something other than a gesture (a control, the frame interface) is taken as it stands.
  const sync = (v: View): Glide => {
    if (!glide || !drawn || !same(v, drawn)) {
      glide = atRest(v);
      drawn = stanceOf(v);
    }
    return glide;
  };
  return {
    view() {
      const v = host.view();
      return v ? { ...v, ...sync(v).aim } : null;
    },
    show(next) {
      const v = host.view();
      if (!v) return;
      glide = aimAt(sync(v), next);
      woke = true;
    },
    touch() {
      woke = true;
    },
    frame(now, reduced) {
      const v = host.view();
      if (!v) return;
      const before = sync(v);
      const seconds = last < 0 ? 0 : now - last;
      last = now;
      // A photo being framed and an ornament picked keep the tree still, as a hand on it does. So does reduced motion,
      // so a visitor who switches it off again meets the drift after the usual wait, not at once.
      if (woke || reduced || v.photo || v.selected !== null) rest = touched(rest, now);
      woke = false;
      const g = reduced ? atRest(before.aim) : glided(before, seconds);
      glide = g;
      const base = shownOf(g);
      const off = reduced ? 0 : driftTurn(now, driftShare(rest, now));
      const want = off === 0 ? base : { ...base, turn: wrapTurn(base.turn + off) };
      if (!same(want, v)) host.play({ ...v, ...want });
      const after = host.view();
      drawn = after ? stanceOf(after) : null;
    },
  };
}
