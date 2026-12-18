// Closer at the place under the fingers (decision (1185), Mend B): the pinch, the wheel and the double tap keep the
// height that is under the pointer under it, by the tilt, as far as the tilt goes. The scene's sum (lineAt) is stood
// in for here by the scene's own exported sums (viewFrom and inFrame, src/scenes/blockout.ts) for a phone's window.
import { describe, expect, it } from 'vitest';
import {
  DOUBLE_TAP_CLOSER,
  DOUBLE_TAP_MS,
  DOUBLE_TAP_PX,
  LINE_HIGH,
  LINE_LOW,
  NO_GESTURE,
  PINCH_DOUBLINGS,
  WHEEL_FULL,
  closerAt,
  doubleTapped,
  heightUnder,
  isDoubleTap,
  pinched,
  pointerDown,
  pointerMoved,
  wheeled,
  type LineAt,
  type Stance,
} from '../src/app/gestures';
import { TILT_MAX, TILT_MIN } from '../src/app/view';
import { inFrame, viewFrom } from '../src/scenes/blockout';
import { frameTree } from '../src/scenes/framing';

const W = 390;
const H = 844;
const TREE = 2.286;
const first = frameTree(W, H, TREE).camera;
const lineAt: LineAt = (stance, height) => inFrame(viewFrom(first, TREE, stance), W / H, [first.target[0], height, 0]).y * H;
const far: Stance = { turn: 30, tilt: 0, closer: 0 };
const yOf = (view: Stance, height: number): number => lineAt(view, height)!;

describe('the height under a pointer', () => {
  it('is the height the scene draws there, found by halves', () => {
    for (const view of [far, { turn: 0, tilt: -6, closer: 0.4 }, { turn: 0, tilt: 9, closer: 0.8 }]) {
      for (const h of [0.2, 1, 1.8, 2.3]) expect(heightUnder(lineAt, view, yOf(view, h))).toBeCloseTo(h, 4);
    }
  });
  it('is the nearest end for a pointer beyond the line, and null where the scene cannot say', () => {
    expect(heightUnder(lineAt, far, yOf(far, LINE_HIGH) - 50)).toBe(LINE_HIGH);
    expect(heightUnder(lineAt, far, yOf(far, LINE_LOW) + 50)).toBe(LINE_LOW);
    expect(heightUnder(() => null, far, 300)).toBeNull();
    expect(heightUnder(lineAt, far, Number.NaN)).toBeNull();
    // A sum that does not run down the window as the height falls is not believed.
    expect(heightUnder(() => 300, far, 300)).toBeNull();
  });
});

describe('closer at a place', () => {
  it('keeps the height under the pointer under it, to a tenth of a pixel, where a tilt can', () => {
    for (const h of [0.6, 1.03, 1.5, 2.0]) {
      const y = yOf(far, h);
      for (const closer of [0.1, 0.3, 0.6, 1]) {
        const v = closerAt(far, closer, y, lineAt);
        expect(v.closer).toBe(closer);
        expect(v.turn).toBe(far.turn);
        expect(v.tilt).toBeGreaterThanOrEqual(TILT_MIN);
        expect(v.tilt).toBeLessThanOrEqual(TILT_MAX);
        expect(Math.abs(yOf(v, h) - y)).toBeLessThan(0.1);
      }
    }
  });
  it('goes one way in and out: in ten steps or in one the same tilt, and level again at the whole tree', () => {
    for (const h of [0.6, 1.03, 1.5, 2.0]) {
      const y = yOf(far, h);
      let v = far;
      for (let i = 1; i <= 10; i++) v = closerAt(v, i / 20, y, lineAt);
      expect(v.tilt).toBeCloseTo(closerAt(far, 0.5, y, lineAt).tilt, 2);
      const out = closerAt(v, 0.1, y, lineAt);
      expect(out.tilt).toBeCloseTo(closerAt(far, 0.1, y, lineAt).tilt, 2);
      // The tilt that keeps the place grows less as the whole tree comes: the last step out is a small one.
      expect(Math.abs(closerAt(out, 0.01, y, lineAt).tilt)).toBeLessThan(Math.abs(out.tilt) + 1e-9);
      // Back at the whole tree the view is level again.
      expect(closerAt(out, 0, y, lineAt)).toEqual({ turn: far.turn, tilt: 0, closer: 0 });
    }
  });
  it('holds the end of the line where it is for a pointer beyond it, and does not look away from the pointer', () => {
    // Under the low end (the floor before the gifts): the view looks down or stays, never up.
    const under = yOf(far, LINE_LOW) + 40;
    for (const closer of [0.05, 0.1, 0.3, 0.6]) expect(closerAt(far, closer, under, lineAt).tilt).toBeGreaterThanOrEqual(0);
    const v = closerAt(far, 0.5, under, lineAt);
    expect(Math.abs(yOf(v, LINE_LOW) - yOf(far, LINE_LOW))).toBeLessThan(Math.abs(yOf({ ...v, tilt: 0 }, LINE_LOW) - yOf(far, LINE_LOW)) + 0.1);
  });
  it('looks up for a place above the middle and down for one under it', () => {
    expect(closerAt(far, 0.5, yOf(far, 2.0), lineAt).tilt).toBeLessThan(0);
    expect(closerAt(far, 0.5, yOf(far, 0.4), lineAt).tilt).toBeGreaterThan(0);
  });
  it('goes on from a view that is close already, with no jump for no change', () => {
    const y = yOf(far, 1.7);
    const a = closerAt(far, 0.5, y, lineAt);
    const b = closerAt(a, 0.5, y, lineAt);
    expect(b.tilt).toBeCloseTo(a.tilt, 3);
    const c = closerAt(a, 0.8, y, lineAt);
    expect(Math.abs(yOf(c, 1.7) - y)).toBeLessThan(0.1);
  });
  it('takes the limit of the tilt that brings the place nearest where no tilt reaches it', () => {
    // Two fingers that carried the top of the tree to the foot of the window, and the foot of the tree to its top:
    // no tilt draws them there, so the tilt goes as far as it goes that way.
    const v = closerAt(far, 0.8, H, lineAt, 2.2);
    expect(v.tilt).toBe(TILT_MIN);
    const w = closerAt(far, 0.8, 0, lineAt, 0.1);
    expect(w.tilt).toBe(TILT_MAX);
    // A limit is taken only where it brings the place nearer: each of the two is nearer than the level view.
    expect(Math.abs(yOf(v, 2.2) - H)).toBeLessThan(Math.abs(yOf({ ...v, tilt: 0 }, 2.2) - H));
    expect(Math.abs(yOf(w, 0.1) - 0)).toBeLessThan(Math.abs(yOf({ ...w, tilt: 0 }, 0.1) - 0));
  });
  it('comes closer at the middle, as before, with no sum, at the whole tree, and where the scene cannot say', () => {
    const tilted: Stance = { turn: 5, tilt: 4, closer: 0.3 };
    expect(closerAt(tilted, 0.6, 300)).toEqual({ turn: 5, tilt: 4, closer: 0.6 });
    expect(closerAt(tilted, 0.6, 300, null)).toEqual({ turn: 5, tilt: 4, closer: 0.6 });
    expect(closerAt(tilted, 0.6, 300, () => null)).toEqual({ turn: 5, tilt: 4, closer: 0.6 });
    expect(closerAt(tilted, 0.6, Number.NaN, lineAt)).toEqual({ turn: 5, tilt: 4, closer: 0.6 });
    // Back at the whole tree with the scene's sum the view is level; a view that was at the whole tree stays as it is.
    expect(closerAt(tilted, 0, 300, lineAt)).toEqual({ turn: 5, tilt: 0, closer: 0 });
    expect(closerAt({ turn: 5, tilt: 4, closer: 0 }, 0, 300, lineAt)).toEqual({ turn: 5, tilt: 4, closer: 0 });
    expect(closerAt(tilted, 0, 300)).toEqual({ turn: 5, tilt: 4, closer: 0 });
    expect(closerAt(tilted, 7, 300).closer).toBe(1);
    expect(Object.is(closerAt(tilted, -7, 300).closer, 0)).toBe(true);
  });
});

describe('the wheel and two fingers at a place', () => {
  it('the wheel comes as close as before and keeps the place under the pointer', () => {
    const y = yOf(far, 1.9);
    const v = wheeled(far, -300, 0, false, y, lineAt);
    expect(v.closer).toBe(wheeled(far, -300).closer);
    expect(v.closer).toBeCloseTo(300 / WHEEL_FULL, 12);
    expect(Math.abs(yOf(v, 1.9) - y)).toBeLessThan(0.1);
    // Without the pointer's place it is the wheel of before.
    expect(wheeled(far, -300, 0, false)).toEqual({ ...far, closer: 300 / WHEEL_FULL });
  });
  it('two fingers keep under their middle the height that stood there when the second came down', () => {
    const y = yOf(far, 0.7);
    let g = pointerDown(NO_GESTURE, far, 1, 150, y - 40, lineAt);
    g = pointerDown(g, far, 2, 250, y + 40, lineAt);
    expect(g.pinch?.height).toBeCloseTo(0.7, 4);
    // The fingers spread to twice their distance about the same middle.
    let moved = pointerMoved(g, far, 1, 100, y - 80, { width: W, height: H }, lineAt);
    moved = pointerMoved(moved.gesture, moved.view!, 2, 300, y + 80, { width: W, height: H }, lineAt);
    const v = moved.view!;
    expect(v.closer).toBeCloseTo(1 / PINCH_DOUBLINGS, 6);
    expect(Math.abs(yOf(v, 0.7) - y)).toBeLessThan(0.1);
    // The middle moved up by 30 px: the same height goes with it.
    const up = pointerMoved(moved.gesture, v, 2, 300, y + 20, { width: W, height: H }, lineAt).view!;
    expect(Math.abs(yOf(up, 0.7) - (y - 30))).toBeLessThan(0.1);
  });
  it('two fingers with no sum from the scene pinch at the middle, as before', () => {
    let g = pointerDown(NO_GESTURE, far, 1, 150, 300);
    g = pointerDown(g, far, 2, 250, 380);
    expect(g.pinch?.height ?? null).toBeNull();
    const v = pointerMoved(g, far, 2, 350, 460, { width: W, height: H }).view!;
    expect(v).toEqual(pinched(far, 0, g.pinch!.span, Math.hypot(200, 160)));
    expect(v.tilt).toBe(0);
  });
});

describe('a double tap', () => {
  it('is two taps soon after one another and near one another', () => {
    const a = { at: 1000, x: 100, y: 200 };
    expect(isDoubleTap(null, a)).toBe(false);
    expect(isDoubleTap(a, { at: 1000 + DOUBLE_TAP_MS, x: 100 + DOUBLE_TAP_PX, y: 200 })).toBe(true);
    expect(isDoubleTap(a, { at: 1001 + DOUBLE_TAP_MS, x: 100, y: 200 })).toBe(false);
    expect(isDoubleTap(a, { at: 1100, x: 100 + DOUBLE_TAP_PX + 1, y: 200 })).toBe(false);
    expect(isDoubleTap(a, { at: 900, x: 100, y: 200 })).toBe(false);
  });
  it('comes closer at the place tapped, and from a close view goes back to the whole tree, level, with its turn', () => {
    const y = yOf(far, 1.8);
    const v = doubleTapped(far, y, lineAt);
    expect(v.closer).toBe(DOUBLE_TAP_CLOSER);
    expect(v.turn).toBe(far.turn);
    expect(Math.abs(yOf(v, 1.8) - y)).toBeLessThan(0.1);
    expect(doubleTapped(v, y, lineAt)).toEqual({ turn: far.turn, tilt: 0, closer: 0 });
    expect(doubleTapped({ turn: 9, tilt: -3, closer: DOUBLE_TAP_CLOSER / 2 }, y, lineAt)).toEqual({ turn: 9, tilt: 0, closer: 0 });
    // With no sum from the scene it comes closer at the middle.
    expect(doubleTapped(far, y)).toEqual({ ...far, closer: DOUBLE_TAP_CLOSER });
  });
});
