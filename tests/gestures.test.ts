// Gestures to view changes (src/app/gestures.ts): a drag, the wheel, two fingers and the keys, as pure rules.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import {
  CLICK_SLOP,
  DRAG_TILT_FAR,
  DRAG_TILT_NEAR,
  DRAG_TURN_FAR,
  DRAG_TURN_NEAR,
  KEY_CLOSER_STEPS,
  KEY_TILT_STEPS,
  KEY_TURN,
  NO_GESTURE,
  PINCH_DOUBLINGS,
  WHEEL_FULL,
  WHEEL_LINE,
  WHEEL_PAGE,
  WHEEL_PINCH_FULL,
  dragged,
  isClick,
  keyed,
  pinched,
  pointerDown,
  pointerMoved,
  pointerUp,
  tiltOf,
  tiltShare,
  wheeled,
  type Gesture,
  type Stance,
} from '../src/app/gestures';
import { TILT_MAX, TILT_MIN, openingView, repairView } from '../src/app/view';
import { viewAim } from '../src/scenes/blockout';

const config = raw as unknown as Config;
const cat = config.catalogue;
const far: Stance = { turn: 0, tilt: 0, closer: 0 };
const near: Stance = { turn: 0, tilt: 0, closer: 1 };
const desk = { width: 1920, height: 1080 };
const phone = { width: 390, height: 844 };

describe('the tilt as a share of its way', () => {
  it('is 0 level, -1 looking up as far as it goes and 1 looking down as far as it goes, and comes back the same', () => {
    expect(tiltShare(0)).toBe(0);
    expect(tiltShare(TILT_MIN)).toBe(-1);
    expect(tiltShare(TILT_MAX)).toBe(1);
    expect(tiltShare(TILT_MIN / 2)).toBeCloseTo(-0.5, 12);
    expect(tiltShare(TILT_MAX / 2)).toBeCloseTo(0.5, 12);
    for (const t of [TILT_MIN, -7.5, -1, 0, 0.5, 6, TILT_MAX]) expect(tiltOf(tiltShare(t))).toBeCloseTo(t, 12);
    expect(Object.is(tiltOf(0), 0)).toBe(true);
    expect(Object.is(tiltShare(0), 0)).toBe(true);
  });

  it('never leaves the limits, whatever it is given', () => {
    expect(tiltOf(-3)).toBe(TILT_MIN);
    expect(tiltOf(3)).toBe(TILT_MAX);
    expect(tiltShare(-99)).toBe(-1);
    expect(tiltShare(99)).toBe(1);
    expect(tiltOf(Number.NaN)).toBe(0);
    expect(tiltShare(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('carries the point looked at about as far up the tree as down it, where a step in degrees would not', () => {
    for (const height of [2.29, 1.83]) {
      const level = viewAim(height, { tilt: 0, closer: 1 });
      const up = viewAim(height, { tilt: tiltOf(-0.25), closer: 1 }) - level;
      const down = level - viewAim(height, { tilt: tiltOf(0.25), closer: 1 });
      expect(up).toBeGreaterThan(0.2);
      expect(down).toBeGreaterThan(0.2);
      expect(up / down).toBeGreaterThan(0.9);
      expect(up / down).toBeLessThan(1.1);
      // The same step in degrees both ways: up runs well ahead of down, which is what the share evens out.
      const upDeg = viewAim(height, { tilt: -2, closer: 1 }) - level;
      const downDeg = level - viewAim(height, { tilt: 2, closer: 1 });
      expect(upDeg / downDeg).toBeGreaterThan(1.3);
    }
  });
});

describe('a drag', () => {
  it('to the right carries the near side of the tree right, by the share of the shorter side it crosses', () => {
    expect(dragged(far, 1080, 0, desk).turn).toBeCloseTo(DRAG_TURN_FAR, 9);
    expect(dragged(far, 108, 0, desk).turn).toBeCloseTo(DRAG_TURN_FAR / 10, 9);
    expect(dragged(far, 39, 0, phone).turn).toBeCloseTo(DRAG_TURN_FAR / 10, 9);
    expect(dragged(far, -108, 0, desk).turn).toBeCloseTo(360 - DRAG_TURN_FAR / 10, 9);
    // An upright and a lying window of the same shorter side turn alike.
    expect(dragged(far, 50, 0, { width: 800, height: 1400 }).turn).toBe(dragged(far, 50, 0, { width: 1400, height: 800 }).turn);
  });

  it('turns the tree less for the same drag as the camera comes closer', () => {
    expect(dragged(near, 108, 0, desk).turn).toBeCloseTo(DRAG_TURN_NEAR / 10, 9);
    const half = dragged({ ...far, closer: 0.5 }, 108, 0, desk).turn;
    expect(half).toBeCloseTo((DRAG_TURN_FAR + DRAG_TURN_NEAR) / 20, 9);
    expect(DRAG_TURN_NEAR).toBeLessThan(DRAG_TURN_FAR);
  });

  it('down brings what is above into the picture, and up what is below', () => {
    expect(dragged(far, 0, 100, desk).tilt).toBeLessThan(0);
    expect(dragged(far, 0, -100, desk).tilt).toBeGreaterThan(0);
    expect(dragged(far, 0, 100, desk).turn).toBe(0);
    expect(dragged(far, 100, 0, desk).tilt).toBe(0);
  });

  it('needs the same length to reach the tilt limit up and down, and stops there', () => {
    const farLength = DRAG_TILT_FAR * 1080;
    expect(dragged(far, 0, farLength, desk).tilt).toBeCloseTo(TILT_MIN, 9);
    expect(dragged(far, 0, -farLength, desk).tilt).toBeCloseTo(TILT_MAX, 9);
    expect(dragged(far, 0, farLength / 2, desk).tilt).toBeCloseTo(TILT_MIN / 2, 9);
    expect(dragged(far, 0, -farLength / 2, desk).tilt).toBeCloseTo(TILT_MAX / 2, 9);
    expect(dragged(far, 0, 9999, desk).tilt).toBe(TILT_MIN);
    expect(dragged(far, 0, -9999, desk).tilt).toBe(TILT_MAX);
    const nearLength = DRAG_TILT_NEAR * 1080;
    expect(dragged(near, 0, nearLength, desk).tilt).toBeCloseTo(TILT_MIN, 9);
    expect(dragged(near, 0, -nearLength / 2, desk).tilt).toBeCloseTo(TILT_MAX / 2, 9);
    expect(DRAG_TILT_NEAR).toBeGreaterThan(DRAG_TILT_FAR);
  });

  it('never moves the camera closer, and leaves a view alone when nothing moved or the numbers are bad', () => {
    const v: Stance = { turn: 40, tilt: 5, closer: 0.3 };
    expect(dragged(v, 300, -200, desk).closer).toBe(0.3);
    expect(dragged(v, 0, 0, desk)).toEqual({ turn: 40, tilt: tiltOf(tiltShare(5)), closer: 0.3 });
    expect(dragged(v, 0, 0, desk).tilt).toBeCloseTo(5, 12);
    expect(dragged(v, Number.NaN, Number.POSITIVE_INFINITY, desk).turn).toBe(40);
    expect(dragged(v, 10, 10, { width: 0, height: 0 }).turn).toBeLessThan(360);
  });
});

describe('the wheel', () => {
  it('forward comes closer and back moves away, ten notches for the whole way', () => {
    expect(wheeled(far, -100).closer).toBeCloseTo(100 / WHEEL_FULL, 12);
    expect(wheeled({ ...far, closer: 0.5 }, 100).closer).toBeCloseTo(0.5 - 100 / WHEEL_FULL, 12);
    let v = far;
    for (let i = 0; i < 10; i++) v = wheeled(v, -100);
    expect(v.closer).toBeCloseTo(1, 9);
    expect(WHEEL_FULL).toBe(1000);
  });

  it('counts lines and pages as pixels, and a trackpad pinch in its own small steps', () => {
    expect(wheeled(far, -3, 1).closer).toBeCloseTo((3 * WHEEL_LINE) / WHEEL_FULL, 12);
    expect(wheeled(far, -1, 2).closer).toBeCloseTo(WHEEL_PAGE / WHEEL_FULL, 12);
    expect(wheeled(far, -10, 0, true).closer).toBeCloseTo(10 / WHEEL_PINCH_FULL, 12);
    expect(wheeled(near, 10, 0, true).closer).toBeCloseTo(1 - 10 / WHEEL_PINCH_FULL, 12);
  });

  it('stops at the whole tree and at the closest view, and moves nothing else', () => {
    expect(wheeled(far, 500).closer).toBe(0);
    expect(Object.is(wheeled(far, 500).closer, 0)).toBe(true);
    expect(wheeled(near, -500).closer).toBe(1);
    expect(wheeled(far, Number.NaN).closer).toBe(0);
    const v: Stance = { turn: 123, tilt: -4, closer: 0.4 };
    expect(wheeled(v, -50)).toEqual({ turn: 123, tilt: -4, closer: 0.4 + 50 / WHEEL_FULL });
  });
});

describe('two fingers', () => {
  it('spread come closer and brought together move away, by how many times the distance has doubled', () => {
    expect(pinched(far, 0, 100, 200).closer).toBeCloseTo(1 / PINCH_DOUBLINGS, 12);
    expect(pinched(far, 0, 100, 100 * 2 ** PINCH_DOUBLINGS).closer).toBeCloseTo(1, 12);
    expect(pinched(near, 1, 200, 100).closer).toBeCloseTo(1 - 1 / PINCH_DOUBLINGS, 12);
    expect(pinched(far, 0, 100, 100).closer).toBe(0);
  });

  it('count from the closeness the pinch began at, so the same spread gives the same closeness', () => {
    const drifted: Stance = { turn: 10, tilt: 3, closer: 0.77 };
    expect(pinched(drifted, 0.2, 120, 180).closer).toBe(pinched(far, 0.2, 120, 180).closer);
    expect(pinched(drifted, 0.2, 120, 180)).toMatchObject({ turn: 10, tilt: 3 });
  });

  it('stop at the limits and leave the view alone on a distance that is no distance', () => {
    expect(pinched(far, 0.9, 50, 5000).closer).toBe(1);
    expect(pinched(far, 0.1, 5000, 50).closer).toBe(0);
    const v: Stance = { turn: 1, tilt: 2, closer: 0.3 };
    for (const [a, b] of [[0, 100], [100, 0], [-5, 100], [Number.NaN, 100], [100, Number.POSITIVE_INFINITY]] as const) expect(pinched(v, 0.5, a, b)).toEqual(v);
  });
});

describe('the keys', () => {
  it('move the visitor: the left arrow goes round the left of the tree, so its near side goes right', () => {
    expect(keyed(far, 'ArrowLeft')!.turn).toBe(KEY_TURN);
    expect(keyed(far, 'ArrowRight')!.turn).toBe(360 - KEY_TURN);
    let v = far;
    for (let i = 0; i < 360 / KEY_TURN; i++) v = keyed(v, 'ArrowLeft')!;
    expect(v.turn).toBe(0);
  });

  it('tilt up and down in the same number of presses from level to the limit', () => {
    expect(keyed(far, 'ArrowUp')!.tilt).toBeCloseTo(TILT_MIN / KEY_TILT_STEPS, 12);
    expect(keyed(far, 'ArrowDown')!.tilt).toBeCloseTo(TILT_MAX / KEY_TILT_STEPS, 12);
    let up = far;
    let down = far;
    for (let i = 0; i < KEY_TILT_STEPS; i++) {
      up = keyed(up, 'ArrowUp')!;
      down = keyed(down, 'ArrowDown')!;
    }
    expect(up.tilt).toBeCloseTo(TILT_MIN, 9);
    expect(down.tilt).toBeCloseTo(TILT_MAX, 9);
    expect(keyed(up, 'ArrowUp')!.tilt).toBe(TILT_MIN);
    expect(keyed(down, 'ArrowDown')!.tilt).toBe(TILT_MAX);
  });

  it('come closer with plus and move away with minus, and go back to the first view with Home or 0', () => {
    expect(keyed(far, '+')!.closer).toBeCloseTo(1 / KEY_CLOSER_STEPS, 12);
    expect(keyed(far, '=')!.closer).toBeCloseTo(1 / KEY_CLOSER_STEPS, 12);
    expect(keyed(near, '-')!.closer).toBeCloseTo(1 - 1 / KEY_CLOSER_STEPS, 12);
    expect(keyed(near, '_')!.closer).toBeCloseTo(1 - 1 / KEY_CLOSER_STEPS, 12);
    expect(keyed(near, '+')!.closer).toBe(1);
    expect(keyed(far, '-')!.closer).toBe(0);
    let v = far;
    for (let i = 0; i < KEY_CLOSER_STEPS; i++) v = keyed(v, '+')!;
    expect(v.closer).toBeCloseTo(1, 9);
    const moved: Stance = { turn: 200, tilt: -6, closer: 0.8 };
    expect(keyed(moved, 'Home')).toEqual(far);
    expect(keyed(moved, '0')).toEqual(far);
  });

  it('leave every other key to the browser', () => {
    for (const k of ['a', 'Enter', 'Tab', ' ', 'Escape', 'PageUp', 'arrowleft', '']) expect(keyed(far, k)).toBeNull();
  });
});

describe('the pointers on the tree', () => {
  const start = (x = 500, y = 400): Gesture => pointerDown(NO_GESTURE, far, 1, x, y);

  it('a pointer that comes down and lifts without leaving the slop is a click and moves nothing', () => {
    let g = start();
    const a = pointerMoved(g, far, 1, 500 + CLICK_SLOP, 400, desk);
    expect(a.view).toBeNull();
    expect(a.gesture).toBe(g);
    g = a.gesture;
    expect(isClick(g, 1)).toBe(true);
    expect(isClick(g, 2)).toBe(false);
    expect(pointerUp(g, 1)).toBe(NO_GESTURE);
  });

  it('a drag begins where the pointer leaves the slop, so the picture does not jump', () => {
    let g = start();
    const out = pointerMoved(g, far, 1, 510, 400, desk);
    expect(out.view).toBeNull();
    expect(out.gesture.dragging).toBe(true);
    expect(isClick(out.gesture, 1)).toBe(false);
    g = out.gesture;
    const on = pointerMoved(g, far, 1, 618, 400, desk);
    expect(on.view).toEqual(dragged(far, 108, 0, desk));
    const more = pointerMoved(on.gesture, on.view!, 1, 618, 454, desk);
    expect(more.view).toEqual(dragged(on.view!, 0, 54, desk));
    expect(pointerUp(more.gesture, 1)).toBe(NO_GESTURE);
  });

  it('a second pointer starts a pinch, which moves the camera closer and turns nothing', () => {
    const v: Stance = { turn: 30, tilt: 4, closer: 0.25 };
    let g = pointerDown(NO_GESTURE, v, 1, 400, 400);
    g = pointerDown(g, v, 2, 500, 400);
    expect(g.pinch).toEqual({ span: 100, closer: 0.25 });
    expect(isClick(g, 1)).toBe(false);
    const wide = pointerMoved(g, v, 2, 600, 400, desk);
    expect(wide.view).toEqual({ turn: 30, tilt: 4, closer: 0.25 + 1 / PINCH_DOUBLINGS });
    // The other finger moving too: the closeness still counts from the start of the pinch.
    const wider = pointerMoved(wide.gesture, wide.view!, 1, 300, 400, desk);
    expect(wider.view!.closer).toBeCloseTo(Math.min(1, 0.25 + Math.log2(3) / PINCH_DOUBLINGS), 12);
    expect(wider.view).toMatchObject({ turn: 30, tilt: 4 });
  });

  it('a third pointer is left alone, and so is a pointer that never came down', () => {
    const v: Stance = { turn: 0, tilt: 0, closer: 0.5 };
    let g = pointerDown(pointerDown(NO_GESTURE, v, 1, 400, 400), v, 2, 500, 400);
    const three = pointerDown(g, v, 3, 900, 900);
    expect(three).toBe(g);
    expect(pointerMoved(g, v, 3, 100, 100, desk)).toEqual({ gesture: g, view: null });
    expect(pointerUp(g, 3)).toBe(g);
    expect(pointerDown(g, v, 1, 0, 0)).toBe(g);
    g = NO_GESTURE;
    expect(pointerMoved(g, v, 9, 1, 1, desk)).toEqual({ gesture: g, view: null });
  });

  it('when one of two fingers lifts, the other carries on as a drag from where it is', () => {
    const v: Stance = { turn: 0, tilt: 0, closer: 0.5 };
    let g = pointerDown(pointerDown(NO_GESTURE, v, 1, 400, 400), v, 2, 500, 400);
    g = pointerUp(g, 1);
    expect(g.fingers).toEqual([{ id: 2, x: 500, y: 400 }]);
    expect(g.pinch).toBeNull();
    expect(isClick(g, 2)).toBe(false);
    const on = pointerMoved(g, v, 2, 520, 400, desk);
    expect(on.view).toEqual(dragged(v, 20, 0, desk));
    expect(pointerUp(on.gesture, 2)).toBe(NO_GESTURE);
  });
});

describe('whatever a gesture gives', () => {
  it('is a view the repair leaves as it is', () => {
    const open = openingView(cat);
    let v: Stance = far;
    const check = (s: Stance): void => {
      const whole = { ...open, ...s };
      expect(repairView(whole, cat)).toEqual(whole);
      v = s;
    };
    for (let i = 0; i < 400; i++) {
      const a = ((i * 37) % 201) - 100;
      const b = ((i * 53) % 151) - 75;
      switch (i % 4) {
        case 0:
          check(dragged(v, a * 7, b * 5, i % 8 === 0 ? phone : desk));
          break;
        case 1:
          check(wheeled(v, a * 6, i % 3, i % 5 === 0));
          break;
        case 2:
          check(pinched(v, v.closer, 80 + Math.abs(a), 80 + Math.abs(b)));
          break;
        default:
          check(keyed(v, ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '-', 'Home'][i % 7]!)!);
      }
    }
  });
});
