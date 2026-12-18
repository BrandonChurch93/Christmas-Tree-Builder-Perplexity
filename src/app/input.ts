// The listeners that feed the gesture rule in the live page (src/app/gestures.ts; Phase 2 work list, item 7).
// They do no sums of their own: each event is handed to the rule with the view shown now, and the view that comes back
// is shown. Only the live page installs them; a still, a film frame and the probe never do. The live page shows it through
// the glide and the drift (src/app/easing.ts), and every event is told to them as a hand on the tree.
// A click on the picture, and a drag that starts on something the host can take hold of (an ornament), are told to
// the host; what they do is the interface's (src/ui/mount.ts).
import { CLICK_SLOP, NO_GESTURE, doubleTapped, isClick, isDoubleTap, keyed, pointerDown, pointerMoved, pointerUp, wheeled, type Gesture, type LineAt, type Span, type Stance, type Tap } from './gestures';
import type { View } from './view';

export interface GestureHost {
  /** The view shown now; null while the scene has none. */
  view(): View | null;
  /** Shows a view. */
  show(view: View): void;
  /** The window, in CSS pixels. */
  size(): Span;
  /** A hand moved on the tree, whether or not the view changed: the drift waits for it to rest (src/app/easing.ts). */
  touch?(): void;
  /**
   * A pointer lifted where it went down, at a point of the window in CSS pixels: a click or a tap on the picture.
   * True when the host did something with it (it hung, picked or let go of something): such a tap is no half of a
   * double tap, so two quick taps that hang two ornaments do not move the camera as well.
   */
  click?(x: number, y: number): boolean | void;
  /**
   * The scene's sum for coming closer at the place under the fingers (src/app/gestures.ts, closerAt): the y in the
   * window at which a height on the trunk line is drawn for a stance. Without it the view comes closer at the middle.
   */
  lineAt?(stance: { tilt: number; closer: number }, height: number): number | null;
  /** A pointer went down at a point. True when it took hold of something there: its drag then carries that, not the tree. */
  grab?(x: number, y: number): boolean;
  /** The pointer that took hold has moved past the click slop and is at this point. */
  carry?(x: number, y: number): void;
  /** The pointer that took hold lifted here after carrying, or was lost (no point). */
  drop?(x: number | null, y: number | null): void;
  /**
   * A key pressed with the picture itself in focus, before it turns the tree. True when the host took it (hanging by
   * keys alone, src/ui/mount.ts): the tree then does not turn for it.
   */
  key?(key: string, shift: boolean): boolean;
}

/** The browser's own answers to fingers on the picture that the page calls off: Safari's pinch of the page, and the scroll a finger's move begins. */
export const GUARDED_EVENTS = ['gesturestart', 'gesturechange', 'gestureend', 'touchmove'] as const;

/** Listens on the canvas for pointers, the wheel and the keys. What comes back takes the listeners off again. */
export function installGestures(canvas: HTMLCanvasElement, host: GestureHost, label: string, describedBy?: string): () => void {
  let gesture: Gesture = NO_GESTURE;
  // The pointer that took hold of something on the tree, where it went down and whether it has carried it yet.
  let held: { id: number; x: number; y: number; carried: boolean } | null = null;
  // The last tap that the host did nothing with: a second one soon after and near it is a double tap.
  let tapped: Tap | null = null;
  const show = (s: Stance | null): void => {
    const v = host.view();
    if (s && v) host.show({ ...v, ...s });
  };
  const lineAt: LineAt | null = host.lineAt ? (stance, height) => host.lineAt?.(stance, height) ?? null : null;
  // A click or a tap on the picture: the host's first; one it leaves alone may be the second of a double tap, which
  // comes closer at the place tapped, or goes back to the whole tree (gestures.ts, doubleTapped).
  const tap = (e: PointerEvent): void => {
    if (host.click?.(e.clientX, e.clientY) === true) {
      tapped = null;
      return;
    }
    const now: Tap = { at: e.timeStamp, x: e.clientX, y: e.clientY };
    const v = host.view();
    if (v && isDoubleTap(tapped, now)) {
      tapped = null;
      show(doubleTapped(v, e.clientY, lineAt));
    } else tapped = now;
  };
  const down = (e: PointerEvent): void => {
    host.touch?.();
    const v = host.view();
    if (!v || (e.pointerType === 'mouse' && e.button !== 0)) return;
    // The only pointer down, on something that can be carried: the drag is that thing's, the tree stays as it is.
    if (!held && gesture.fingers.length === 0 && host.grab?.(e.clientX, e.clientY)) {
      held = { id: e.pointerId, x: e.clientX, y: e.clientY, carried: false };
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* not held */
      }
      return;
    }
    // A second finger lands while the first holds a thing it has not carried yet: the two pinch, and the thing is
    // let go where it hangs (decision (354), point 2). The first finger becomes a finger of the gesture from where
    // it came down. A thing already carried stays with its finger, as before.
    if (held && !held.carried && e.pointerId !== held.id && gesture.fingers.length === 0) {
      gesture = pointerDown(gesture, v, held.id, held.x, held.y, lineAt);
      held = null;
    }
    gesture = pointerDown(gesture, v, e.pointerId, e.clientX, e.clientY, lineAt);
    // The pointer stays with the tree until it lifts, also when it leaves the window. A pointer the browser has
    // already let go of cannot be held, and that is no fault.
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* not held */
    }
  };
  const move = (e: PointerEvent): void => {
    host.touch?.();
    if (held && e.pointerId === held.id) {
      const dx = e.clientX - held.x;
      const dy = e.clientY - held.y;
      if (!held.carried && dx * dx + dy * dy > CLICK_SLOP * CLICK_SLOP) held.carried = true;
      if (held.carried) host.carry?.(e.clientX, e.clientY);
      return;
    }
    const v = host.view();
    if (!v) return;
    const moved = pointerMoved(gesture, v, e.pointerId, e.clientX, e.clientY, host.size(), lineAt);
    gesture = moved.gesture;
    show(moved.view);
  };
  const up = (e: PointerEvent): void => {
    host.touch?.();
    const lost = e.type === 'pointercancel';
    if (held && e.pointerId === held.id) {
      const h = held;
      held = null;
      if (h.carried) host.drop?.(lost ? null : e.clientX, lost ? null : e.clientY);
      else if (!lost) tap(e);
      return;
    }
    const click = !lost && isClick(gesture, e.pointerId);
    gesture = pointerUp(gesture, e.pointerId);
    if (click) tap(e);
    else tapped = null;
  };
  const wheel = (e: WheelEvent): void => {
    host.touch?.();
    const v = host.view();
    if (!v) return;
    // The wheel over the tree moves the camera, never the page; with the control key down it is a trackpad pinch.
    e.preventDefault();
    // It comes closer at the place under the pointer (gestures.ts, closerAt).
    show(wheeled(v, e.deltaY, e.deltaMode, e.ctrlKey, e.clientY, lineAt));
  };
  const key = (e: KeyboardEvent): void => {
    // Keys held with control, command or alt are the browser's own, and a key pressed inside a control is that control's.
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target !== canvas && e.target !== document.body) return;
    host.touch?.();
    if (e.target === canvas && host.key?.(e.key, e.shiftKey)) {
      e.preventDefault();
      return;
    }
    const v = host.view();
    const s = v ? keyed(v, e.key) : null;
    if (!s) return;
    e.preventDefault();
    show(s);
  };

  // What the browser would do of its own with fingers on the picture is called off here too, for a browser or a frame
  // that does not go by touch-action alone (decision (1171), C.2): Safari's two-finger gesture, which zooms the page
  // or the page that holds this one in a frame, and a finger's move, which scrolls it. A long press by a finger
  // opens no menu on the picture; the mouse keeps its own.
  let finger = false;
  const guard = (e: Event): void => {
    if (e.cancelable) e.preventDefault();
  };
  const menu = (e: Event): void => {
    if (finger && e.cancelable) e.preventDefault();
  };
  const kind = (e: PointerEvent): void => {
    finger = e.pointerType === 'touch';
  };

  // A finger on the tree turns the tree: the browser does not scroll or zoom the page with it.
  canvas.style.touchAction = 'none';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', label);
  // The picture takes its own keys, so a screen reader hands them on; what the keys do is said once at the focus.
  canvas.setAttribute('role', 'application');
  if (describedBy) canvas.setAttribute('aria-describedby', describedBy);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.addEventListener('pointerdown', kind, { passive: true });
  for (const name of GUARDED_EVENTS) canvas.addEventListener(name, guard, { passive: false });
  canvas.addEventListener('contextmenu', menu);
  window.addEventListener('keydown', key);
  return () => {
    canvas.removeEventListener('pointerdown', kind);
    for (const name of GUARDED_EVENTS) canvas.removeEventListener(name, guard);
    canvas.removeEventListener('contextmenu', menu);
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', up);
    canvas.removeEventListener('pointercancel', up);
    canvas.removeEventListener('wheel', wheel);
    window.removeEventListener('keydown', key);
  };
}
