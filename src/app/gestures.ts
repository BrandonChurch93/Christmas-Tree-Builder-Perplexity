// Gestures to view changes (kit/02-SUBJECT.md, Layout and controls; Phase 2 work list, item 7).
// On the tree, one finger or the mouse turns the tree and tilts the camera, two fingers or the wheel move closer, and
// the keys do the same. Everything here is a pure function of what came in: nothing reads the page, a clock or a
// random number, and whatever comes out is inside the view's own limits (src/app/view.ts). The listeners that feed it
// are in src/app/input.ts.
//
// A drag moves the picture: the near side of the tree goes the way the pointer goes, and a drag down brings what is
// above into the picture. A key moves the visitor: the left arrow goes round the left of the tree, the up arrow looks
// up, plus comes closer.
import { hypot, log } from '../core/exact';
import { TILT_MAX, TILT_MIN, wrapTurn, type View } from './view';

/** The part of a view a gesture moves. */
export type Stance = Pick<View, 'turn' | 'tilt' | 'closer'>;

/** The size of a window, in CSS pixels. */
export interface Span {
  readonly width: number;
  readonly height: number;
}

/**
 * A drag right across the shorter side of the window turns the tree this far, in degrees: from afar, and at the
 * closest view, where the tree stands larger in the picture and the same drag should carry its near side no farther.
 * First numbers: no hand has dragged the tree yet.
 */
export const DRAG_TURN_FAR = 270;
export const DRAG_TURN_NEAR = 90;
/**
 * A drag this many shorter sides of the window long, up or down, carries the tilt from level to its limit: from afar,
 * and at the closest view, where the tilt carries the point looked at the whole way along the tree. First numbers.
 */
export const DRAG_TILT_FAR = 0.5;
export const DRAG_TILT_NEAR = 1.5;
/** A pointer drags only once it has moved more than this from where it came down, in CSS pixels: less is a click or a tap. */
export const CLICK_SLOP = 6;
/** The wheel turned this far, in CSS pixels, brings the camera from the whole tree to its closest view: ten notches of a mouse wheel. */
export const WHEEL_FULL = 1000;
/** A pinch on a trackpad comes in as a wheel with the control key down, in small steps: this much of it is the whole way. */
export const WHEEL_PINCH_FULL = 100;
/** A wheel that counts in lines or in pages: the CSS pixels taken for a line and for a page. */
export const WHEEL_LINE = 16;
export const WHEEL_PAGE = 400;
/** Two fingers spread to twice their distance this many times over bring the camera from the whole tree to its closest view. */
export const PINCH_DOUBLINGS = 2;
/** A press of the left or the right arrow turns the tree this far, in degrees: 24 presses come round. */
export const KEY_TURN = 15;
/** Presses of the up or the down arrow from level to the tilt's limit. */
export const KEY_TILT_STEPS = 4;
/** Presses of plus from the whole tree to the closest view. */
export const KEY_CLOSER_STEPS = 8;

const finite = (v: number): number => (Number.isFinite(v) ? v : 0);
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, t: number): number => a + (b - a) * clamp(t, 0, 1);
const stance = (v: Stance): Stance => ({ turn: v.turn, tilt: v.tilt, closer: v.closer });

/**
 * A tilt as a share of the way from level to its limit: -1 looks up as far as the tilt goes, 0 is level, 1 looks down
 * as far as it goes. The tilt reaches farther down than up in degrees, and at a close view each degree up carries the
 * point looked at farther than a degree down. Gestures step this share and not the degrees, so the same drag or the
 * same number of presses carries the picture about as far up the tree as down it (tests/gestures.test.ts).
 */
export function tiltShare(tilt: number): number {
  const t = finite(tilt);
  return (t < 0 ? -clamp(t / TILT_MIN, 0, 1) : clamp(t / TILT_MAX, 0, 1)) + 0;
}

/** The tilt for such a share, in degrees. */
export function tiltOf(share: number): number {
  const s = clamp(finite(share), -1, 1);
  return (s < 0 ? -s * TILT_MIN : s * TILT_MAX) + 0;
}

/**
 * A drag of one pointer by so many CSS pixels: to the right the near side of the tree goes right, and down the picture
 * comes down, so the view looks higher up the tree. Both are measured against the shorter side of the window, so a
 * phone and a desktop need the same share of the screen for the same move.
 */
export function dragged(view: Stance, dx: number, dy: number, size: Span): Stance {
  const side = Math.max(1, Math.min(finite(size.width), finite(size.height)));
  const degrees = (mix(DRAG_TURN_FAR, DRAG_TURN_NEAR, view.closer) * finite(dx)) / side;
  const shares = finite(dy) / (mix(DRAG_TILT_FAR, DRAG_TILT_NEAR, view.closer) * side);
  return { turn: wrapTurn(view.turn + degrees), tilt: tiltOf(tiltShare(view.tilt) - shares), closer: view.closer };
}

/**
 * The wheel: forward (a step below 0) comes closer, back moves away. `mode` is the wheel event's own: 0 counts in
 * pixels, 1 in lines, 2 in pages. `pinch` is a trackpad pinch, which browsers hand in as a wheel with the control key down.
 */
export function wheeled(view: Stance, deltaY: number, mode = 0, pinch = false): Stance {
  const px = finite(deltaY) * (mode === 1 ? WHEEL_LINE : mode === 2 ? WHEEL_PAGE : 1);
  return { ...stance(view), closer: clamp(view.closer - px / (pinch ? WHEEL_PINCH_FULL : WHEEL_FULL), 0, 1) + 0 };
}

/** The natural logarithm of 2 by the project's own exact maths, so a pinch gives the same closeness in every browser. */
const LN2 = log(2);

/**
 * Two fingers: the closeness follows how far they have spread since the second came down, counted from the closeness
 * the view had then, so the same spread always gives the same closeness and nothing drifts while the fingers move.
 */
export function pinched(view: Stance, from: number, spanThen: number, spanNow: number): Stance {
  if (!(spanThen > 0) || !(spanNow > 0) || !Number.isFinite(spanThen) || !Number.isFinite(spanNow)) return stance(view);
  return { ...stance(view), closer: clamp(finite(from) + log(spanNow / spanThen) / LN2 / PINCH_DOUBLINGS, 0, 1) + 0 };
}

/**
 * A key, by the name the key event gives it; null for a key that moves nothing, so the page leaves it to the browser.
 * The arrows move the visitor round the tree and tilt the camera, plus and minus move closer and away, and Home or 0
 * goes back to the first view.
 */
export function keyed(view: Stance, key: string): Stance | null {
  switch (key) {
    case 'ArrowLeft':
      return { ...stance(view), turn: wrapTurn(view.turn + KEY_TURN) };
    case 'ArrowRight':
      return { ...stance(view), turn: wrapTurn(view.turn - KEY_TURN) };
    case 'ArrowUp':
      return { ...stance(view), tilt: tiltOf(tiltShare(view.tilt) - 1 / KEY_TILT_STEPS) };
    case 'ArrowDown':
      return { ...stance(view), tilt: tiltOf(tiltShare(view.tilt) + 1 / KEY_TILT_STEPS) };
    case '+':
    case '=':
      return { ...stance(view), closer: clamp(view.closer + 1 / KEY_CLOSER_STEPS, 0, 1) };
    case '-':
    case '_':
      return { ...stance(view), closer: clamp(view.closer - 1 / KEY_CLOSER_STEPS, 0, 1) + 0 };
    case 'Home':
    case '0':
      return { turn: 0, tilt: 0, closer: 0 };
    default:
      return null;
  }
}

/** A pointer that is down on the tree: the browser's own number for it and where it was last seen, in CSS pixels. */
export interface Finger {
  readonly id: number;
  readonly x: number;
  readonly y: number;
}

/** What the pointers on the tree are doing, kept between their events. One plain object, never changed in place. */
export interface Gesture {
  /** The pointers that are down, in the order they came down. Two at most are followed: a third is left alone. */
  readonly fingers: readonly Finger[];
  /** The pointer has moved more than CLICK_SLOP from where it came down, or a second one has joined it: this is no click. */
  readonly dragging: boolean;
  /** With two pointers down: how far apart they were and how close the view was when the second came down. */
  readonly pinch: { readonly span: number; readonly closer: number } | null;
}

export const NO_GESTURE: Gesture = { fingers: [], dragging: false, pinch: null };

const apart = (a: Finger, b: Finger): number => hypot(a.x - b.x, a.y - b.y);

/** A pointer comes down on the tree. */
export function pointerDown(g: Gesture, view: Stance, id: number, x: number, y: number): Gesture {
  if (g.fingers.length >= 2 || g.fingers.some((f) => f.id === id)) return g;
  const fingers = [...g.fingers, { id, x, y }];
  if (fingers.length === 1) return { fingers, dragging: false, pinch: null };
  return { fingers, dragging: true, pinch: { span: apart(fingers[0]!, fingers[1]!), closer: view.closer } };
}

/**
 * A pointer that is down moves. One pointer drags once it has left the click slop; the slop itself is swallowed, so
 * the drag begins where the pointer is then and the picture does not jump. Two pointers pinch. The view that comes
 * back is null when nothing moves.
 */
export function pointerMoved(g: Gesture, view: Stance, id: number, x: number, y: number, size: Span): { gesture: Gesture; view: Stance | null } {
  const i = g.fingers.findIndex((f) => f.id === id);
  if (i < 0) return { gesture: g, view: null };
  const was = g.fingers[i]!;
  const fingers = g.fingers.map((f, k) => (k === i ? { id, x, y } : f));
  if (fingers.length === 1) {
    if (!g.dragging) {
      if (hypot(x - was.x, y - was.y) <= CLICK_SLOP) return { gesture: g, view: null };
      return { gesture: { fingers, dragging: true, pinch: null }, view: null };
    }
    return { gesture: { ...g, fingers }, view: dragged(view, x - was.x, y - was.y, size) };
  }
  const pinch = g.pinch ?? { span: apart(g.fingers[0]!, g.fingers[1]!), closer: view.closer };
  return { gesture: { fingers, dragging: true, pinch }, view: pinched(view, pinch.closer, pinch.span, apart(fingers[0]!, fingers[1]!)) };
}

/** A pointer lifts or is taken away. The one that stays carries on as a drag from where it is, with no jump. */
export function pointerUp(g: Gesture, id: number): Gesture {
  if (!g.fingers.some((f) => f.id === id)) return g;
  const fingers = g.fingers.filter((f) => f.id !== id);
  return fingers.length === 0 ? NO_GESTURE : { fingers, dragging: true, pinch: null };
}

/** Whether this pointer lifting now is a click or a tap: the only pointer down, never dragged. */
export function isClick(g: Gesture, id: number): boolean {
  return g.fingers.length === 1 && g.fingers[0]!.id === id && !g.dragging;
}
