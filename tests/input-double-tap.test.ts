// The double tap on the picture (Mend B, the lead's ruling (1185) A.6). Two taps soon after one another and near one
// another, neither of which the host did anything with, come closer at the place tapped; the next double tap goes
// back to the whole tree. A tap that hung, picked or let go of something is no half of a double tap, so two quick
// taps that hang two ornaments leave the camera where it is. No browser: a stand-in canvas, window and host.
import { afterEach, describe, expect, it } from 'vitest';
import { DOUBLE_TAP_CLOSER, DOUBLE_TAP_MS, DOUBLE_TAP_PX, doubleTapped, type LineAt } from '../src/app/gestures';
import { installGestures, type GestureHost } from '../src/app/input';
import type { View } from '../src/app/view';

type Listener = (e: unknown) => void;

/** A stand-in for the scene's sum: the trunk line's heights are drawn further apart the closer the view is. */
const lineAt: LineAt = (stance, height) => 600 - (height - 1) * 200 * (1 + stance.closer) + stance.tilt * 12;

/** A page whose host does something with every tap left of `edge` px (an ornament hangs there), and nothing right of it. */
function page(edge = 100, line: LineAt | null = lineAt) {
  const heard: Record<string, Listener[]> = {};
  const canvas = {
    style: {} as Record<string, string>,
    tabIndex: -1,
    setAttribute: () => undefined,
    setPointerCapture: () => undefined,
    addEventListener: (name: string, l: Listener) => void (heard[name] ??= []).push(l),
    removeEventListener: () => undefined,
  };
  const g = globalThis as unknown as { window?: unknown; document?: unknown };
  g.window = { addEventListener: () => undefined, removeEventListener: () => undefined };
  g.document = { body: {} };
  let view = { turn: 30, tilt: 0, closer: 0 } as View;
  const said: string[] = [];
  const host: GestureHost = {
    view: () => view,
    show: (v) => {
      view = v;
    },
    size: () => ({ width: 390, height: 844 }),
    click: (x, y) => {
      said.push(`click ${x},${y}`);
      return x < edge;
    },
    grab: () => false,
    ...(line ? { lineAt: line } : {}),
  };
  installGestures(canvas as unknown as HTMLCanvasElement, host, 'the tree');
  const tap = (x: number, y: number, at: number, id = 1): void => {
    for (const type of ['pointerdown', 'pointerup']) for (const l of heard[type] ?? []) l({ type, pointerId: id, clientX: x, clientY: y, pointerType: 'touch', button: 0, timeStamp: at });
  };
  const send = (type: string, id: number, x: number, y: number, at: number): void => {
    for (const l of heard[type] ?? []) l({ type, pointerId: id, clientX: x, clientY: y, pointerType: 'touch', button: 0, timeStamp: at });
  };
  return { said, tap, send, view: () => view };
}

afterEach(() => {
  const g = globalThis as unknown as { window?: unknown; document?: unknown };
  delete g.window;
  delete g.document;
});

describe('a double tap on the picture', () => {
  it('comes closer at the place tapped, and the next one goes back to the whole tree with the turn it had', () => {
    const p = page();
    p.tap(200, 380, 1000);
    expect(p.view().closer).toBe(0);
    p.tap(204, 384, 1000 + DOUBLE_TAP_MS);
    const want = doubleTapped({ turn: 30, tilt: 0, closer: 0 }, 384, lineAt);
    expect(p.view().closer).toBe(DOUBLE_TAP_CLOSER);
    expect(p.view().tilt).toBe(want.tilt);
    expect(p.view().turn).toBe(30);
    // The place tapped stays under the finger: the height drawn at y 384 before is drawn within a pixel of it after.
    const height = 1 + (600 - 384) / 200;
    expect(Math.abs(lineAt({ tilt: p.view().tilt, closer: p.view().closer }, height)! - 384)).toBeLessThan(1);
    // Both taps were the host's first; it did nothing with either.
    expect(p.said).toEqual(['click 200,380', 'click 204,384']);
    p.tap(200, 380, 3000);
    p.tap(200, 380, 3100);
    expect(p.view()).toMatchObject({ turn: 30, tilt: 0, closer: 0 });
  });

  it('is not one when the second tap comes late, or far from the first, or is a third in a row', () => {
    const late = page();
    late.tap(200, 380, 1000);
    late.tap(200, 380, 1000 + DOUBLE_TAP_MS + 1);
    expect(late.view().closer).toBe(0);
    const far = page();
    far.tap(200, 380, 1000);
    far.tap(200 + DOUBLE_TAP_PX + 1, 380, 1100);
    expect(far.view().closer).toBe(0);
    // Three quick taps: the first two are a double tap, the third stands alone and does not go back.
    const three = page();
    three.tap(200, 380, 1000);
    three.tap(200, 380, 1100);
    three.tap(200, 380, 1200);
    expect(three.view().closer).toBe(DOUBLE_TAP_CLOSER);
  });

  it('is not made of a tap the host did something with: two quick taps that hang two ornaments move no camera', () => {
    const p = page();
    p.tap(50, 380, 1000);
    p.tap(52, 382, 1100);
    expect(p.view()).toMatchObject({ turn: 30, tilt: 0, closer: 0 });
    expect(p.said).toEqual(['click 50,380', 'click 52,382']);
    // Nor of one such tap and one bare one, in either order.
    const mixed = page();
    mixed.tap(90, 380, 1000);
    mixed.tap(110, 380, 1100);
    expect(mixed.view().closer).toBe(0);
    const other = page();
    other.tap(110, 380, 1000);
    other.tap(90, 380, 1100);
    expect(other.view().closer).toBe(0);
  });

  it('is not made across a drag: a tap, a drag and a tap move the camera by the drag alone', () => {
    const p = page();
    p.tap(200, 380, 1000);
    p.send('pointerdown', 2, 200, 380, 1050);
    p.send('pointermove', 2, 220, 380, 1070);
    p.send('pointermove', 2, 240, 380, 1080);
    p.send('pointerup', 2, 240, 380, 1100);
    const turned = p.view().turn;
    expect(turned).not.toBe(30);
    p.tap(200, 380, 1150);
    expect(p.view().closer).toBe(0);
    expect(p.view().turn).toBe(turned);
  });

  it('comes closer at the middle, level as it was, when the scene has no sum for the place', () => {
    const p = page(100, null);
    p.tap(200, 380, 1000);
    p.tap(200, 380, 1100);
    expect(p.view()).toMatchObject({ turn: 30, tilt: 0, closer: DOUBLE_TAP_CLOSER });
  });
});
