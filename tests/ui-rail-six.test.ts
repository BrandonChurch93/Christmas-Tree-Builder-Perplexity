// Decision (1569), Dec 18. Seen on the live page at 390 by 844: the row of steps at the foot of the sheet showed
// Lights, Ornaments, Garland, Topper and Base whole and the sixth step, Room, cut at the right edge and faded. Cause,
// read: every step was 4.4rem wide whatever the row held, and six of them are wider than a phone (the row was made
// to slide when it held seven and eight). With six, a slide of 40 px hides the name of the last step and gains
// nothing. Now a phone's steps share the row, down to 3.6rem each: six stand whole; seven or more slide as before.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import { releaseCatalogue } from '../src/app/release';
import type { Config } from '../src/core/config';
import { pickLayout } from '../src/ui/layout';
import { railEdges } from '../src/ui/sheet';

const config = raw as unknown as Config;
const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const visitors = releaseCatalogue(config.catalogue, config.defaults);

const RULE = '#app:not(.film)[data-layout="sheet"][data-size="phone"] #rail button{flex:1 0 3.6rem;width:auto}';
/** The least a step is wide on a phone, and the row's own padding left and right together, in rem (the two rules below). */
const LEAST_REM = 3.6;
const PAD_REM = 0.5;
/** The row of `n` steps in a window `w` wide: how wide the row is, how wide all its steps are at their least, and each step's width when they fit. */
function row(n: number, w: number): { room: number; least: number; each: number; rem: number } {
  const rem = pickLayout(w, Math.round(w * 2.16)).remPx;
  const room = w - PAD_REM * rem;
  return { room, least: n * LEAST_REM * rem, each: room / n, rem };
}

describe('the row of steps on a phone', () => {
  it('holds six steps for a visitor: Lights, Ornaments, Garland, Topper, Base and Room', () => {
    expect(visitors.steps).toEqual(['Lights', 'Ornaments', 'Garland', 'Topper', 'Base', 'Room']);
  });
  it('lets the steps share the row, none narrower than 3.6rem, and only on a phone outside the film', () => {
    expect(css).toContain(RULE);
    // The sheet's own rules stand as they were: the padding the sum below counts, and the width a step has elsewhere.
    expect(css).toContain('[data-layout="sheet"] #rail{order:2;flex:none;flex-direction:row;height:3.9rem;padding:0 .25rem;');
    expect(css).toContain('[data-layout="sheet"] #rail button{flex:none;flex-direction:column;justify-content:center;gap:.3rem;width:4.4rem;');
    // After the sheet's rule in the file and more exact, so it wins; a tablet keeps its own.
    expect(css.indexOf(RULE)).toBeGreaterThan(css.indexOf('[data-layout="sheet"] #rail button{flex:none;'));
    expect(css).toContain('[data-layout="sheet"][data-size="tablet"] #rail button{flex:1 1 0;width:auto;max-width:7rem}');
    expect(css).not.toMatch(/#app\.film[^{}]*#rail button\{/);
  });
  it('was cut at 390 wide: six steps of 4.4rem are wider than the row', () => {
    const r = row(6, 390);
    expect(r.rem).toBe(16);
    expect(r.room).toBe(382);
    expect(6 * 4.4 * r.rem).toBeCloseTo(422.4, 6);
    expect(6 * 4.4 * r.rem).toBeGreaterThan(r.room);
  });
  it('shows all six whole at 390 wide: each 63.7 px, wider than a finger needs', () => {
    const r = row(visitors.steps.length, 390);
    expect(r.least).toBeLessThanOrEqual(r.room);
    expect(r.each).toBeCloseTo(63.67, 2);
    expect(r.each).toBeGreaterThanOrEqual(44);
    // Nothing waits past either edge, so the row does not fade (src/ui/mount.ts, railFade).
    expect(railEdges(0, r.room, Math.max(r.room, r.least))).toEqual({ left: false, right: false });
  });
  it('shows all six whole at every phone width from 283 px to the widest phone', () => {
    for (let w = 283; w < 600; w += 1) {
      const r = row(visitors.steps.length, w);
      expect(pickLayout(w, Math.round(w * 2.16)).size, `${w} wide`).toBe('phone');
      expect(r.least, `${w} wide`).toBeLessThanOrEqual(r.room);
      expect(r.each, `${w} wide`).toBeGreaterThanOrEqual(44);
    }
  });
  it('still slides and fades when it holds seven or eight steps, as it was made to', () => {
    for (const n of [7, 8]) {
      const r = row(n, 390);
      expect(r.least).toBeGreaterThan(r.room);
      expect(railEdges(0, r.room, r.least)).toEqual({ left: false, right: true });
    }
  });
});
