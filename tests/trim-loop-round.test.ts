// The rounder loop (decision (1014), point 5, way A), ON BY DEFAULT by decision (1034), point 4; the word loop=even
// sets the steps evenly, as they stood. A loop
// keeps its steps and has them set where its line turns most. Here: the word, the rule on lines whose turning is
// known, and the bows of the gifts with the word (as many corners and triangles as without, the loops alone
// moved). The picture itself is judged in a browser, not here.
import { afterEach, describe, expect, it } from 'vitest';
import { bowShape, evenTurns, placeAt } from '../src/world/trim/giftBow';
import { baseEdge, baseProfile, packGifts } from '../src/world/trim/standin';
import { LOOP_ROUND_ON, loopEvenFromAddress, loopRound, loopRoundFromAddress, setBowsBroad, setLoopRound, trimSettings } from '../src/world/trim/trimSettings';

type P3 = [number, number, number];
const G = trimSettings.gifts;
const R = G.loopRound;
const tree = { lowest: 0.32 };
const gifts = packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 8, 20261210);
const foot = trimSettings.skirt.thick;

/** The angle a line of corners turns at each inner corner, in degrees. */
function turns(P: P3[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < P.length - 1; i += 1) {
    const a = [P[i]![0] - P[i - 1]![0], P[i]![1] - P[i - 1]![1], P[i]![2] - P[i - 1]![2]];
    const b = [P[i + 1]![0] - P[i]![0], P[i + 1]![1] - P[i]![1], P[i + 1]![2] - P[i]![2]];
    const c = (a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!) / (Math.hypot(a[0]!, a[1]!, a[2]!) * Math.hypot(b[0]!, b[1]!, b[2]!));
    out.push((Math.acos(Math.min(1, Math.max(-1, c))) * 180) / Math.PI);
  }
  return out;
}

afterEach(() => {
  setLoopRound(null);
  setBowsBroad(null);
});

describe('the rounder loop: the word', () => {
  it('is on by default where nothing says otherwise: decision (1034), point 4', () => {
    expect(LOOP_ROUND_ON).toBe(true);
    expect(loopRound()).toBe(true);
    setLoopRound(false);
    expect(loopRound()).toBe(false);
  });

  it('keeps a word that sets the steps evenly, said only by loop=even', () => {
    expect(loopEvenFromAddress('?loop=even')).toBe(true);
    expect(loopEvenFromAddress('?scene=blockout&loop=even&look=all')).toBe(true);
    for (const other of ['', '?loop', '?loop=', '?loop=off', '?loop=Even', '?loop=round', '?even=loop', '?look=all']) expect(loopEvenFromAddress(other)).toBe(false);
  });

  it('still knows its own word, said only by loop=round', () => {
    expect(loopRoundFromAddress('?loop=round')).toBe(true);
    expect(loopRoundFromAddress('?scene=blockout&loop=round&look=all')).toBe(true);
    for (const other of ['', '?loop', '?loop=', '?loop=on', '?loop=Round', '?round=loop', '?bow=round', '?look=all']) expect(loopRoundFromAddress(other)).toBe(false);
    setLoopRound(true);
    expect(loopRound()).toBe(true);
  });

  it('keeps its numbers in order: a share of the steps stays even, and a step is read in parts', () => {
    expect(R.even).toBeGreaterThan(0);
    expect(R.even).toBeLessThan(1);
    expect(R.fine).toBeGreaterThanOrEqual(4);
    expect(Number.isInteger(R.fine)).toBe(true);
  });
});

describe('the rounder loop: the rule', () => {
  it('leaves a straight line and a round one evenly set', () => {
    const straight = evenTurns((u) => [u, 2 * u, 0], 10, R.even, R.fine);
    const round = evenTurns((u) => [Math.cos(3 * u), Math.sin(3 * u), 0], 10, R.even, R.fine);
    for (const places of [straight, round]) {
      expect(places.length).toBe(11);
      expect(places[0]).toBe(0);
      expect(places[10]).toBe(1);
      places.forEach((p, i) => expect(p).toBeCloseTo(i / 10, 9));
    }
  });

  it('sets its steps closer where the line turns: a quarter of a ring between two straight runs', () => {
    // Straight to 0.4, a quarter turn to 0.6, straight on.
    const line = (u: number): P3 => {
      if (u < 0.4) return [u - 0.4, 0, 0];
      if (u > 0.6) return [0.2 / (Math.PI / 2), 0.2 / (Math.PI / 2) + (u - 0.6), 0];
      const a = ((u - 0.4) / 0.2) * (Math.PI / 2);
      const r = 0.2 / (Math.PI / 2);
      return [r * Math.sin(a), r * (1 - Math.cos(a)), 0];
    };
    const places = evenTurns(line, 20, R.even, R.fine);
    for (let i = 1; i < places.length; i += 1) expect(places[i]!).toBeGreaterThan(places[i - 1]!);
    const inTurn = places.filter((p) => p > 0.4 && p < 0.6).length;
    // Evenly set, 3 corners stand inside the turn; by the rule far more, and the straight runs still have some.
    expect(inTurn).toBeGreaterThanOrEqual(10);
    expect(places.filter((p) => p > 0 && p <= 0.4).length).toBeGreaterThanOrEqual(2);
    expect(places.filter((p) => p >= 0.6 && p < 1).length).toBeGreaterThanOrEqual(2);
    const even = turns(Array.from({ length: 21 }, (_, i) => line(i / 20)));
    const set = turns(places.map(line));
    expect(Math.max(...set)).toBeLessThan(Math.max(...even) / 2);
  });

  it('reads a place straight between two corners', () => {
    const places = [0, 0.1, 0.5, 1];
    expect(placeAt(places, 0)).toBe(0);
    expect(placeAt(places, 1)).toBe(1);
    expect(placeAt(places, 1 / 3)).toBeCloseTo(0.1, 12);
    expect(placeAt(places, 0.5)).toBeCloseTo(0.3, 12);
    expect(placeAt(places, -1)).toBe(0);
    expect(placeAt(places, 2)).toBe(1);
  });
});

describe('the rounder loop: the bows of the gifts', () => {
  it('has as many corners and triangles as without the word, at each shape, and other places for them', () => {
    for (const level of [0, 1, 2] as const) {
      gifts.forEach((g, i) => {
        setLoopRound(false);
        const off = bowShape(g, i, level, foot);
        setLoopRound(true);
        const on = bowShape(g, i, level, foot);
        expect(on.positions.length).toBe(off.positions.length);
        expect(on.index.length).toBe(off.index.length);
        expect(Array.from(on.index)).toEqual(Array.from(off.index));
        let moved = 0;
        for (let k = 0; k < on.positions.length; k += 1) if (on.positions[k] !== off.positions[k]) moved += 1;
        expect(moved).toBeGreaterThan(0);
        for (const v of on.positions) expect(Number.isFinite(v)).toBe(true);
        for (const v of on.normals) expect(Number.isFinite(v)).toBe(true);
      });
    }
  });

  it('leaves the bow that is not broad as it was, to the byte: its steps stay evenly set', () => {
    setBowsBroad(false);
    for (const level of [0, 1, 2] as const) {
      gifts.forEach((g, i) => {
        setLoopRound(false);
        const off = bowShape(g, i, level, foot);
        setLoopRound(true);
        const on = bowShape(g, i, level, foot);
        expect(Array.from(on.positions)).toEqual(Array.from(off.positions));
        expect(Array.from(on.normals)).toEqual(Array.from(off.normals));
        expect(Array.from(on.band)).toEqual(Array.from(off.band));
      });
    }
  });

  it('stands no higher and reaches no farther than the loop without the word, by more than a hair', () => {
    gifts.forEach((g, i) => {
      setLoopRound(false);
      const off = bowShape(g, i, 0, foot);
      setLoopRound(true);
      const on = bowShape(g, i, 0, foot);
      for (const axis of [0, 1, 2]) {
        let most = -Infinity;
        let mostOn = -Infinity;
        let least = Infinity;
        let leastOn = Infinity;
        for (let k = axis; k < off.positions.length; k += 3) {
          most = Math.max(most, off.positions[k]!);
          least = Math.min(least, off.positions[k]!);
          mostOn = Math.max(mostOn, on.positions[k]!);
          leastOn = Math.min(leastOn, on.positions[k]!);
        }
        expect(mostOn).toBeLessThan(most + 0.003);
        expect(leastOn).toBeGreaterThan(least - 0.003);
      }
    });
  });
});
