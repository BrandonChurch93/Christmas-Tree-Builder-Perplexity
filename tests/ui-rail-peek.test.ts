// Ruling (1694), 2. MEASURED at 844 by 390 by finger (hold jA, head 4c4ed88b): the row of steps of a phone on its
// side showed 313 of its 377 px: Lights, Ornaments, Garland, Topper and Base whole, and 1.53 px of the sixth step,
// Room. The fade at the row's edge fell on Base. BY EYE on the still: nothing told a visitor that a sixth step waits.
// THE RULE (src/ui/sheet.ts, railPeek): the row never ends at a step's edge. Where a step is hidden and nothing of
// it tells, each step is given the width at which the first hidden one shows by half. THE GUARD: where every step
// stands whole today (a phone upright, a tablet both ways, a laptop, a desktop) the row stays as it is to the pixel:
// the rule is asked on a phone on its side alone, and answers nothing where all steps fit. No browser is opened.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import { releaseCatalogue } from '../src/app/release';
import type { Config } from '../src/core/config';
import { pickLayout } from '../src/ui/layout';
import { RAIL_PAD_REM, RAIL_PEEK, RAIL_PEEK_LEAST, RAIL_STEP_LEAST, RAIL_STEP_MOST, RAIL_STEP_REM, RAIL_WHOLE_FROM, railPeek } from '../src/ui/sheet';

const config = raw as unknown as Config;
const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const STEPS = releaseCatalogue(config.catalogue, config.defaults).steps.length;

/** What a row shows at a step's width: how many steps whole, and how much of the next, as a share of it. */
const shows = (clientWidth: number, pad: number, step: number): { whole: number; piece: number } => {
  const x = (clientWidth - pad) / step;
  const whole = Math.floor(x + 1e-9);
  return { whole, piece: x - whole };
};
/**
 * The row of a phone on its side in a window, RECKONED from the style sheet's own rows: the panel is
 * min(22.5rem, 40vw less the inset of 1rem) wide, the row lies inside the panel's border of 1 px at each side.
 * At 844 by 390 this gives 313 px, the row's width as the browser measured it.
 */
const lowRow = (w: number, h: number): { clientWidth: number; pad: number; step: number; rem: number } => {
  const rem = pickLayout(w, h).remPx;
  return { clientWidth: Math.min(22.5 * rem, 0.4 * w - rem) - 2, pad: RAIL_PAD_REM * rem, step: RAIL_STEP_REM * rem, rem };
};

describe('the row of steps of a phone on its side: the case that was measured', () => {
  it('the rule\'s numbers are the style sheet\'s: a step 4.4rem wide, the row padded .25rem at each end', () => {
    expect(css).toContain(`[data-low] #rail button{flex:none;width:${RAIL_STEP_REM}rem;height:100%}`);
    expect(css).toMatch(/\[data-low\] #rail\{[^}]*padding:0 \.25rem;/);
    expect(RAIL_PAD_REM).toBe(0.25);
  });
  it('844 by 390 reckons the row the browser measured: 313 px, a step 61.6 px, five whole and a fortieth of the sixth', () => {
    const r = lowRow(844, 390);
    expect(r.rem).toBe(14);
    expect(r.clientWidth).toBeCloseTo(313, 6);
    expect(r.step).toBeCloseTo(61.6, 6);
    const s = shows(r.clientWidth, r.pad, r.step);
    expect(s.whole).toBe(5);
    // 1.53 px of 61.59 by the browser.
    expect(s.piece * r.step).toBeCloseTo(1.5, 1);
  });
  it('the rule makes each step 56.27 px there: five stand whole and half of Room shows', () => {
    const r = lowRow(844, 390);
    const px = railPeek(r.clientWidth, r.pad, r.step, STEPS)!;
    expect(px).toBeCloseTo(56.27, 2);
    const s = shows(r.clientWidth, r.pad, px);
    expect(s.whole).toBe(5);
    expect(s.piece).toBeCloseTo(RAIL_PEEK, 6);
    expect(s.piece * px).toBeCloseTo(28.14, 2);
    // A finger still finds each step, and the row still slides to the sixth.
    expect(px).toBeGreaterThanOrEqual(config.screens.minTouchPx);
    expect(STEPS * px + 2 * r.pad).toBeGreaterThan(r.clientWidth);
  });
  it('the longest name stands clear of its neighbours: Ornaments is 3.7rem wide at the row\'s letters, a step is never under 3.87rem', () => {
    // MEASURED on the stills: 59 px at a rem of 16 (390 by 844), 51.5 px at a rem of 14 (844 by 390).
    expect(RAIL_STEP_LEAST * RAIL_STEP_REM).toBeGreaterThan(59 / 16 + 0.1);
    expect(RAIL_STEP_LEAST * RAIL_STEP_REM * 14).toBeGreaterThan(51.5 + 2);
  });
});

describe('the row of steps: the rule', () => {
  it('answers nothing where every step stands whole: the row stays as it is', () => {
    for (const step of [52.8, 59.3, 61.6, 70.4])
      for (const pad of [3, 3.5, 4])
        for (let n = 1; n <= 8; n += 1) {
          expect(railPeek(n * step + 2 * pad, pad, step, n)).toBeNull();
          expect(railPeek(n * step + 2 * pad + 300, pad, step, n)).toBeNull();
          // Half a pixel short is no hidden step.
          expect(railPeek(n * step + 2 * pad - 0.5, pad, step, n)).toBeNull();
        }
  });
  it('answers nothing where a cut step tells already: the first hidden step shows by a third to two thirds of itself', () => {
    expect(RAIL_PEEK_LEAST).toBe(0.35);
    expect(RAIL_WHOLE_FROM).toBe(0.65);
    for (let i = 0; i <= 30; i += 1) {
      const piece = RAIL_PEEK_LEAST + 0.001 + (i / 30) * (RAIL_WHOLE_FROM - RAIL_PEEK_LEAST - 0.002);
      expect(railPeek(3.5 + (4 + piece) * 61.6, 3.5, 61.6, 6)).toBeNull();
    }
  });
  it('a step cut on its empty margin alone does not tell: 740 by 360 showed 0.88 of Base whole-looking and nothing of Room', () => {
    const r = lowRow(740, 360);
    const s = shows(r.clientWidth, r.pad, r.step);
    expect(s.whole).toBe(4);
    expect(s.piece).toBeCloseTo(0.88, 2);
    // The sign is 1.375rem of a step of 4.4rem, in its middle: it ends at 0.656 of the step.
    expect(0.5 + 1.375 / RAIL_STEP_REM / 2).toBeGreaterThan(RAIL_WHOLE_FROM);
    expect(railPeek(r.clientWidth, r.pad, r.step, STEPS)).not.toBeNull();
  });
  it('acts where the row ends at a step\'s edge, to either side of it', () => {
    // A little of the next step, or the last one cut by so little that it reads whole: both end at an edge.
    expect(railPeek(3.5 + 5.02 * 61.6, 3.5, 61.6, 6)).not.toBeNull();
    expect(railPeek(3.5 + 4.95 * 61.6, 3.5, 61.6, 6)).not.toBeNull();
    expect(railPeek(3.5 + (5 + RAIL_PEEK_LEAST - 0.01) * 61.6, 3.5, 61.6, 6)).not.toBeNull();
    expect(railPeek(3.5 + (4 + RAIL_WHOLE_FROM + 0.01) * 61.6, 3.5, 61.6, 6)).not.toBeNull();
  });
  it('over every row from 2.2 to 5.9 steps wide: an answer shows half of the first hidden step, between the least and the most width', () => {
    let asked = 0;
    let acted = 0;
    let held = 0;
    for (const rem of [12, 13, 13.48, 14]) {
      const step = RAIL_STEP_REM * rem;
      const pad = RAIL_PAD_REM * rem;
      for (let x = 2.2; x <= 5.9; x += 0.013) {
        const clientWidth = pad + x * step;
        const before = shows(clientWidth, pad, step);
        const px = railPeek(clientWidth, pad, step, 6);
        asked += 1;
        const tells = before.piece >= RAIL_PEEK_LEAST && before.piece <= RAIL_WHOLE_FROM;
        // Where the row ends at an edge the rule always has an answer; where a cut step tells it has none.
        expect(px === null).toBe(tells);
        if (px === null) continue;
        acted += 1;
        expect(px).toBeGreaterThanOrEqual(step * RAIL_STEP_LEAST - 1e-9);
        expect(px).toBeLessThanOrEqual(step * RAIL_STEP_MOST + 1e-9);
        expect(px).toBeGreaterThanOrEqual(config.screens.minTouchPx);
        // A row short of its sixth step by a third of a step or less is made to hold all six: nothing is left to slide.
        if (6 * px + 2 * pad <= clientWidth + 0.5) {
          expect(before.whole).toBe(5);
          expect(before.piece).toBeGreaterThan(RAIL_WHOLE_FROM);
          held += 1;
          continue;
        }
        const after = shows(clientWidth, pad, px);
        expect(after.piece).toBeCloseTo(RAIL_PEEK, 6);
        // It keeps the count of whole steps or changes it by one, never more.
        expect(Math.abs(after.whole - Math.round(before.whole + (before.piece > RAIL_WHOLE_FROM ? 1 : 0)))).toBeLessThanOrEqual(1);
      }
    }
    expect(asked).toBeGreaterThan(1000);
    expect(acted).toBeGreaterThan(300);
    expect(held).toBeGreaterThan(20);
  });
  it('a row that overflows by less than its steps can give holds them all, with nothing to slide', () => {
    // Six steps of 61.6 px in a row 4 px too narrow: each 60.93 px, and all six fit.
    const clientWidth = 6 * 61.6 + 7 - 4;
    const px = railPeek(clientWidth, 3.5, 61.6, 6)!;
    expect(px).toBeCloseTo((clientWidth - 7) / 6, 9);
    expect(6 * px + 7).toBeLessThanOrEqual(clientWidth + 1e-9);
  });
  it('takes the narrower width where the names still stand apart, else the wider', () => {
    // 5.02 steps: narrower (5.5 steps in the row) is 0.913 of a step.
    expect(railPeek(3.5 + 5.02 * 61.6, 3.5, 61.6, 6)! / 61.6).toBeCloseTo(5.02 / 5.5, 6);
    // 3.93 steps read as four: narrower (4.5 in the row) would be 0.873 of a step, under the least; wider is 3.93 / 3.5.
    expect(3.93 / 4.5).toBeLessThan(RAIL_STEP_LEAST);
    expect(railPeek(3.5 + 3.93 * 61.6, 3.5, 61.6, 6)! / 61.6).toBeCloseTo(3.93 / 3.5, 6);
  });
  it('answers nothing for what is no row: no width, no step, no steps, a number that is none', () => {
    expect(railPeek(0, 3.5, 61.6, 6)).toBeNull();
    expect(railPeek(-5, 3.5, 61.6, 6)).toBeNull();
    expect(railPeek(313, 3.5, 0, 6)).toBeNull();
    expect(railPeek(313, 3.5, 61.6, 0)).toBeNull();
    expect(railPeek(Number.NaN, 3.5, 61.6, 6)).toBeNull();
    expect(railPeek(313, -1, 61.6, 6)).toBeNull();
    expect(railPeek(3, 3.5, 61.6, 6)).toBeNull();
  });
});

describe('the row of steps: phones on their side, reckoned', () => {
  const phones: [number, number][] = [[568, 320], [640, 360], [667, 375], [736, 414], [740, 360], [780, 360], [800, 360], [812, 375], [844, 390], [851, 393], [896, 414], [915, 412], [926, 428], [932, 430]];
  it('each is a phone on its side by the layout\'s own rule', () => {
    for (const [w, h] of phones) expect(pickLayout(w, h).low).toBe(true);
  });
  it('in each the row either holds a cut step that tells, or the rule gives a width at which half of the first hidden step shows', () => {
    const told: string[] = [];
    for (const [w, h] of phones) {
      const r = lowRow(w, h);
      const px = railPeek(r.clientWidth, r.pad, r.step, STEPS);
      const s = shows(r.clientWidth, r.pad, px ?? r.step);
      told.push(`${w}x${h}: ${px === null ? 'as it is' : `${px.toFixed(2)} for ${r.step.toFixed(2)}`}, ${s.whole} whole and ${s.piece.toFixed(2)}`);
      expect(s.whole).toBeLessThan(STEPS);
      expect(s.piece).toBeGreaterThanOrEqual(RAIL_PEEK_LEAST - 1e-9);
      expect(s.piece).toBeLessThanOrEqual(RAIL_WHOLE_FROM + 1e-9);
      if (px !== null) {
        expect(px).toBeGreaterThanOrEqual(config.screens.minTouchPx);
        expect(px / r.step).toBeGreaterThanOrEqual(RAIL_STEP_LEAST - 1e-9);
        expect(px / r.step).toBeLessThanOrEqual(RAIL_STEP_MOST + 1e-9);
      }
    }
    expect(told).toMatchInlineSnapshot(`
      [
        "568x320: 46.71 for 52.80, 4 whole and 0.50",
        "640x360: 52.85 for 56.95, 4 whole and 0.50",
        "667x375: 55.10 for 59.33, 4 whole and 0.50",
        "736x414: as it is, 4 whole and 0.46",
        "740x360: 50.51 for 56.95, 5 whole and 0.50",
        "780x360: 52.00 for 56.95, 5 whole and 0.50",
        "800x360: 52.00 for 56.95, 5 whole and 0.50",
        "812x375: 54.18 for 59.33, 5 whole and 0.50",
        "844x390: 56.27 for 61.60, 5 whole and 0.50",
        "851x393: 56.27 for 61.60, 5 whole and 0.50",
        "896x414: 56.27 for 61.60, 5 whole and 0.50",
        "915x412: 56.27 for 61.60, 5 whole and 0.50",
        "926x428: 56.27 for 61.60, 5 whole and 0.50",
        "932x430: 56.27 for 61.60, 5 whole and 0.50",
      ]
    `);
  });
});

describe('the row of steps: the guard, where every step stands whole today', () => {
  it('a phone upright, a tablet both ways, a laptop and a desktop are no phone on its side: the rule is not asked there', () => {
    for (const [w, h] of [[390, 844], [360, 800], [430, 932], [768, 1024], [820, 1180], [1024, 768], [1180, 820], [1194, 834], [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]] as const)
      expect(pickLayout(w, h).low ?? false).toBe(false);
    expect(mount).toContain("const px = layout.low && !host.film ? railPeek(rail.clientWidth, RAIL_PAD_REM * layout.remPx, RAIL_STEP_REM * layout.remPx, $$('button[data-a=\"step\"]', rail).length) : null;");
  });
  it('where the rule is not asked or answers nothing the row carries no word of it: the style sheet draws it as before', () => {
    expect(mount).toContain("rail.classList.toggle('peek', px !== null);");
    expect(mount).toContain("if (px === null) rail.style.removeProperty('--rail-step');");
    expect(mount).toContain("else rail.style.setProperty('--rail-step', `${px.toFixed(2)}px`);");
    // The one row of the style sheet that reads the width asks for the word `peek`; no other row names it.
    expect(css).toContain('[data-low] #rail.peek button{width:var(--rail-step,4.4rem)}');
    expect(css.split('--rail-step').length - 1).toBe(1);
    expect(css.split('#rail.peek').length - 1).toBe(1);
    // The rows that draw the steps elsewhere stand as they were.
    expect(css).toContain('[data-low] #rail button{flex:none;width:4.4rem;height:100%}');
    expect(css).toContain('#app:not(.film)[data-layout="sheet"][data-size="phone"] #rail button{flex:1 0 3.6rem;width:auto}');
    expect(css).toContain('[data-layout="sheet"][data-size="tablet"] #rail button{flex:1 1 0;width:auto;max-width:7rem}');
  });
  it('never in the film: the page asks nothing there, and a phone on its side is not told to the film\'s page', () => {
    expect(mount).toContain("app.toggleAttribute('data-low', layout.low === true && !host.film);");
    expect(mount).toMatch(/layout\.low && !host\.film \? railPeek\(/);
  });
  it('the width is set before the chosen step is brought to the row\'s middle, at each showing of the row', () => {
    expect(mount).toMatch(/function railShow\(\): void \{\n\s+railWide\(\);\n\s+if \(layout\.layout === 'sheet' \|\| layout\.low\) \{/);
  });
});
