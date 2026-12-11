// The listeners that feed the gesture rule in the live page (src/app/gestures.ts; Phase 2 work list, item 7).
// They do no sums of their own: each event is handed to the rule with the view shown now, and the view that comes back
// is shown. Only the live page installs them; a still, a film frame and the probe never do. The live page shows it through
// the glide and the drift (src/app/easing.ts), and every event is told to them as a hand on the tree.
// Not here yet: a drag that starts on an ornament moves the ornament, and a drag on the sheet scrolls the sheet
// (kit/02-SUBJECT.md, Layout and controls). Both come with the interface (item 8).
import { NO_GESTURE, keyed, pointerDown, pointerMoved, pointerUp, wheeled, type Gesture, type Span, type Stance } from './gestures';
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
}

/** Listens on the canvas for pointers, the wheel and the keys. What comes back takes the listeners off again. */
export function installGestures(canvas: HTMLCanvasElement, host: GestureHost, label: string): () => void {
  let gesture: Gesture = NO_GESTURE;
  const show = (s: Stance | null): void => {
    const v = host.view();
    if (s && v) host.show({ ...v, ...s });
  };
  const down = (e: PointerEvent): void => {
    host.touch?.();
    const v = host.view();
    if (!v || (e.pointerType === 'mouse' && e.button !== 0)) return;
    gesture = pointerDown(gesture, v, e.pointerId, e.clientX, e.clientY);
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
    const v = host.view();
    if (!v) return;
    const moved = pointerMoved(gesture, v, e.pointerId, e.clientX, e.clientY, host.size());
    gesture = moved.gesture;
    show(moved.view);
  };
  const up = (e: PointerEvent): void => {
    host.touch?.();
    gesture = pointerUp(gesture, e.pointerId);
  };
  const wheel = (e: WheelEvent): void => {
    host.touch?.();
    const v = host.view();
    if (!v) return;
    // The wheel over the tree moves the camera, never the page; with the control key down it is a trackpad pinch.
    e.preventDefault();
    show(wheeled(v, e.deltaY, e.deltaMode, e.ctrlKey));
  };
  const key = (e: KeyboardEvent): void => {
    // Keys held with control, command or alt are the browser's own, and a key pressed inside a control is that control's.
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target !== canvas && e.target !== document.body) return;
    host.touch?.();
    const v = host.view();
    const s = v ? keyed(v, e.key) : null;
    if (!s) return;
    e.preventDefault();
    show(s);
  };

  // A finger on the tree turns the tree: the browser does not scroll or zoom the page with it.
  canvas.style.touchAction = 'none';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', label);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', wheel, { passive: false });
  window.addEventListener('keydown', key);
  return () => {
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', up);
    canvas.removeEventListener('pointercancel', up);
    canvas.removeEventListener('wheel', wheel);
    window.removeEventListener('keydown', key);
  };
}
