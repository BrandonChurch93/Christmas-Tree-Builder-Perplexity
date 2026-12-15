// The pinch that begins on an ornament (the lead's decision (354), point 2). A finger that comes down on a hung
// ornament takes hold of it; when a second finger lands before the first has carried it, the two pinch: the page
// comes closer, nothing is selected, nothing is carried and nothing is set down. An ornament already carried stays
// with its finger, and one pointer alone does what it did. No browser: a stand-in canvas, window and host.
import { afterEach, describe, expect, it } from 'vitest';
import { CLICK_SLOP, pinched } from '../src/app/gestures';
import { installGestures, type GestureHost } from '../src/app/input';
import type { View } from '../src/app/view';

type Listener = (e: unknown) => void;

/** A page whose picture has one thing to take hold of: everything left of `edge` px is an ornament. */
function page(edge = 450) {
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
  let view = { turn: 0, tilt: 0, closer: 0 } as View;
  const said: string[] = [];
  const host: GestureHost = {
    view: () => view,
    show: (v) => {
      view = v;
    },
    size: () => ({ width: 834, height: 1194 }),
    click: (x, y) => void said.push(`click ${x},${y}`),
    grab: (x, y) => {
      const took = x < edge;
      said.push(`grab ${x},${y} ${took ? 'took' : 'bare'}`);
      return took;
    },
    carry: (x, y) => void said.push(`carry ${x},${y}`),
    drop: (x, y) => void said.push(`drop ${x},${y}`),
  };
  installGestures(canvas as unknown as HTMLCanvasElement, host, 'the tree');
  const send = (type: string, id: number, x: number, y: number, pointerType = 'touch'): void => {
    for (const l of heard[type] ?? []) l({ type, pointerId: id, clientX: x, clientY: y, pointerType, button: 0 });
  };
  return { said, send, view: () => view };
}

/** The touch walk's pinch (tools/ui-check.mjs): two fingers 70 px apart part to 110 px in six steps about their middle. */
function pinch(p: ReturnType<typeof page>, x: number, y: number, from = 70, to = 110, steps = 6): void {
  p.send('pointerdown', 1, x, y);
  p.send('pointerdown', 2, x + from, y);
  for (let i = 1; i <= steps; i++) {
    const half = (((to - from) * i) / steps) / 2;
    p.send('pointermove', 1, x - half, y);
    p.send('pointermove', 2, x + from + half, y);
  }
  p.send('pointerup', 1, x - (to - from) / 2, y);
  p.send('pointerup', 2, x + from + (to - from) / 2, y);
}

afterEach(() => {
  const g = globalThis as unknown as { window?: unknown; document?: unknown };
  delete g.window;
  delete g.document;
});

describe('a pinch whose first finger lands on a hung ornament', () => {
  it('comes closer as the same pinch on the bare picture does, and selects, carries and sets down nothing', () => {
    const bare = page();
    pinch(bare, 500, 600);
    const on = page();
    pinch(on, 400, 600);
    const want = pinched({ turn: 0, tilt: 0, closer: 0 }, 0, 70, 110).closer;
    expect(want).toBeGreaterThan(0.3);
    expect(bare.view().closer).toBe(want);
    expect(on.view().closer).toBe(want);
    // The view is the bare pinch's to the byte: no turn and no tilt came of the finger that was let go.
    expect(on.view()).toEqual(bare.view());
    // The host was asked once whether the first finger took hold, and nothing after: no click (nothing is selected,
    // no card opens), no carry and no drop (the design is not touched).
    expect(on.said).toEqual(['grab 400,600 took']);
    expect(bare.said).toEqual(['grab 500,600 bare']);
  });

  it('holds also when the first finger has moved inside the slop before the second lands', () => {
    const p = page();
    p.send('pointerdown', 1, 400, 600);
    p.send('pointermove', 1, 400 - (CLICK_SLOP - 1), 600);
    p.send('pointerdown', 2, 470, 600);
    p.send('pointermove', 1, 380, 600);
    p.send('pointermove', 2, 490, 600);
    p.send('pointerup', 1, 380, 600);
    p.send('pointerup', 2, 490, 600);
    expect(p.view().closer).toBe(pinched({ turn: 0, tilt: 0, closer: 0 }, 0, 70, 110).closer);
    expect(p.view().turn).toBe(0);
    expect(p.said).toEqual(['grab 400,600 took']);
  });

  it('leaves the next press as it was: after the pinch a finger takes hold again, taps and carries', () => {
    const p = page();
    pinch(p, 400, 600);
    p.said.length = 0;
    // A tap on the ornament selects it.
    p.send('pointerdown', 3, 400, 600);
    p.send('pointerup', 3, 400, 600);
    expect(p.said).toEqual(['grab 400,600 took', 'click 400,600']);
    p.said.length = 0;
    // A drag of it carries it and sets it down.
    p.send('pointerdown', 4, 400, 600);
    p.send('pointermove', 4, 380, 600);
    p.send('pointerup', 4, 380, 600);
    expect(p.said).toEqual(['grab 400,600 took', 'carry 380,600', 'drop 380,600']);
  });

  it('does not let go an ornament already carried when the second finger lands: that stays as it was', () => {
    const p = page();
    p.send('pointerdown', 1, 400, 600);
    p.send('pointermove', 1, 380, 600);
    p.send('pointerdown', 2, 470, 600);
    p.send('pointermove', 1, 370, 600);
    p.send('pointermove', 2, 480, 600);
    p.send('pointerup', 2, 480, 600);
    p.send('pointerup', 1, 370, 600);
    // The carried ornament went on with its finger and was set down where that finger lifted; the page came no closer.
    expect(p.said).toEqual(['grab 400,600 took', 'carry 380,600', 'carry 370,600', 'drop 370,600']);
    expect(p.view().closer).toBe(0);
  });

  it('leaves the mouse and one finger alone as they were', () => {
    for (const pointerType of ['mouse', 'touch']) {
      // A press and a lift on an ornament: one click, there.
      const tap = page();
      tap.send('pointerdown', 1, 400, 600, pointerType);
      tap.send('pointerup', 1, 400, 600, pointerType);
      expect(tap.said, pointerType).toEqual(['grab 400,600 took', 'click 400,600']);
      // A drag from an ornament carries it; the tree does not turn.
      const carry = page();
      carry.send('pointerdown', 1, 400, 600, pointerType);
      carry.send('pointermove', 1, 430, 600, pointerType);
      carry.send('pointerup', 1, 430, 600, pointerType);
      expect(carry.said, pointerType).toEqual(['grab 400,600 took', 'carry 430,600', 'drop 430,600']);
      expect(carry.view(), pointerType).toEqual({ turn: 0, tilt: 0, closer: 0 });
      // A drag from the bare picture turns the tree and carries nothing.
      const turn = page();
      turn.send('pointerdown', 1, 500, 600, pointerType);
      turn.send('pointermove', 1, 520, 600, pointerType);
      turn.send('pointermove', 1, 560, 600, pointerType);
      turn.send('pointerup', 1, 560, 600, pointerType);
      expect(turn.said, pointerType).toEqual(['grab 500,600 bare']);
      expect(turn.view().turn, pointerType).not.toBe(0);
      expect(turn.view().closer, pointerType).toBe(0);
    }
  });
});
