// THE SHEETS: how often a tap that asks for a hang is answered by the page's line instead of a ball, at a phone and
// at a tablet, at each zoom the sheet's zoom buttons give (the lead's (1779), 7 and (1786), 4 and 6).
//
// THESE ARE PINS OF A COST, NOT OF A RULE. Each number below says how many taps go without a ball today. Row 177 of
// kit/REQUESTS.md (the pick's reach) is meant to MOVE them, downward. A red case here says "the cost moved", not "the
// page is broken": read the SHEET-LINE rows this file prints, and send them to the lead. ONLY THE LEAD'S WORD RE-PINS.
//
// It is also the measure of row 177 on the phone and the tablet, and runs against any join:
//   CTB_SHEET_PINS=0   counts and prints the rows and holds nothing but that it asked something.
//
// HOW IT IS TAKEN, in Node, against the scene itself; the page's own numbers, not drawn pixels. The ask is made as
// the page makes it (src/ui/mount.ts, onTree, onPoint, mayHang): the scene's pick at the tap, then applyHang with
// the page's own "out" (the scene's outside), then the page's guard of row 175 (src/ui/first.ts, hangNear). Taps
// every 40 px over the layout's own free part of a sheet at rest (src/ui/layout.ts, freeArea), which the scene works
// out itself when the page hands no box: in Node there is no sheet to read a top from, so a raised or a lowered
// sheet is NOT counted here. Turns 0 and 120 are summed. The nine zooms are those of the key "+", the zoom buttons'
// own step. The ball is the brush of the first visit's kind: Mercury, Mirror, Red, Medium. The tree is the first
// view's, with its 72 balls; a tap on a hung ball asks no hang.
//
// It runs about 8 seconds (MEASURED in Node on the check machine: one scene built, 36 views, 7,668 taps).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf, type Design, type Ornament } from '../src/app/design';
import { keyed } from '../src/app/gestures';
import { openingView, type View } from '../src/app/view';
import { createBlockout } from '../src/scenes/blockout';
import { outOfFree, type WouldHang } from '../src/scenes/pointing';
import { firstView } from '../src/scenes/themes';
import { applyHang } from '../src/ui/actions';
import { hangNear, hangWhole } from '../src/ui/first';
import { freeArea, pickLayout } from '../src/ui/layout';
import { setLook } from '../src/core/lookSettings';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';

const config = raw as unknown as Config;
const cat = config.catalogue;
const BAND = config.screens.minTouchPx;
const STEP = 40;
const TURNS = [0, 120];
const KIND: Omit<Ornament, 'at'> = { design: 'Mercury', finish: 'Mirror', colour: 'Red', size: 'Medium' };
const PIN = process.env.CTB_SHEET_PINS !== '0';

/** One row by zoom: the zoom's label, the taps that ask a hang, those of them that say the line. */
type Row = readonly [zoom: string, asks: number, line: number];
/**
 * THE PINS, as they stood on agent/trim-c82 (the 81st's cut c9a29c8f with the Move's guard), Dec 19, 2026.
 * `refused` is how many of the lines are the page's own refusal of a place the scene gave (row 175's guard):
 * with the scene's rule of the window joined it is none.
 */
const PINS: Record<string, { layout: string; rows: readonly Row[]; asks: number; line: number; refused: number }> = {
  '390 by 844': {
    layout: 'sheet',
    rows: [['1.0x', 42, 0], ['1.2x', 61, 1], ['1.4x', 72, 1], ['1.7x', 83, 0], ['2.0x', 93, 1], ['2.4x', 112, 1], ['2.8x', 131, 6], ['3.4x', 125, 9], ['4.0x', 63, 14]],
    asks: 782,
    line: 33,
    refused: 0,
  },
  '834 by 1194': {
    layout: 'sheet',
    rows: [['1.0x', 107, 3], ['1.2x', 124, 2], ['1.4x', 164, 4], ['1.7x', 195, 3], ['2.0x', 244, 5], ['2.4x', 263, 18], ['2.8x', 251, 17], ['3.4x', 204, 35], ['4.0x', 86, 44]],
    asks: 1638,
    line: 131,
    refused: 0,
  },
};

const f = (v: number, n = 0): string => v.toFixed(n);
const said: string[] = [];

describe('the sheets: the taps that ask a hang and say the line, by zoom (pins of a cost; row 177 moves them)', () => {
  let design: Design;
  let would: WouldHang;
  let scene: ReturnType<typeof createBlockout>;
  let clock = 0;
  beforeAll(() => {
    setOrnamentLook(true);
    setLook('fraser', true);
    design = firstView(cat, config.defaults, config.seed);
    would = { family: familyOf(KIND.design, cat), size: KIND.size, design: KIND.design, finish: KIND.finish };
    scene = createBlockout(config, design);
  }, 120_000);
  afterAll(() => {
    scene?.dispose();
    setOrnamentLook(null);
    setLook('fraser', false);
    console.log(said.map((l) => 'SHEET-LINE ' + l).join('\n'));
  });

  for (const [name, pin] of Object.entries(PINS)) {
    const [width, height] = name.split(' by ').map(Number) as [number, number];
    it(`${name}: the line by zoom is as pinned`, () => {
      const l = pickLayout(width, height);
      const box = freeArea(width, height);
      const sight = { free: box, window: { width, height } };
      // The page's own context of a hang (src/ui/mount.ts, ctx): the scene's "outside" rides with every ask.
      const ctx = { cat, defaults: config.defaults, seed: config.seed, out: (place: number, w: WouldHang) => scene.outside!(place, w) };
      said.push(`${name}: layout ${l.layout} (${l.size}); the free part from ${f(box.left * width)},${f(box.top * height)} to ${f(box.right * width)},${f(box.bottom * height)}; taps every ${STEP} px; turns ${TURNS.join(' and ')} summed; the ball ${KIND.design}, ${KIND.finish}, ${KIND.colour}, ${KIND.size}; ${design.ornaments.length} balls on the tree`);
      const rows = new Map<string, { asks: number; line: number; refused: number; far: number; cut: number; hang: number }>();
      for (const turn of TURNS) {
        let v: View = { ...openingView(cat), step: 'Ornaments', turn };
        for (let z = 0; z < 9; z += 1) {
          scene.setWindow({ width, height });
          scene.setFree!(null);
          scene.setTime((clock += 2));
          scene.setView(v);
          scene.setTime((clock += 2));
          const zoom = `${f(Math.pow(2, v.closer * 2), 1)}x`;
          const r = rows.get(zoom) ?? { asks: 0, line: 0, refused: 0, far: 0, cut: 0, hang: 0 };
          rows.set(zoom, r);
          for (let y = box.top * height + STEP / 2; y < box.bottom * height; y += STEP) {
            for (let x = box.left * width + STEP / 2; x < box.right * width; x += STEP) {
              const at = scene.pick!(x, y);
              if (at === null || design.ornaments.some((o) => o.at === at)) continue;
              r.asks += 1;
              const to = applyHang(design, at, KIND, ctx).at;
              if (to < 0) { r.line += 1; continue; }
              const ball = scene.placeDrawn!(to, would);
              const whole = ball !== null && hangWhole(ball, (px, py) => outOfFree(sight, px, py));
              if (hangNear({ film: false, pointed: { x, y }, ball, band: BAND, outside: scene.outside!(to, would), whole })) { r.hang += 1; continue; }
              r.line += 1;
              r.refused += 1;
              if (!whole) r.cut += 1;
              if (!ball || Math.hypot(ball.x - x, ball.y - y) > ball.r + BAND) r.far += 1;
            }
          }
          const next = keyed(v, '+');
          if (!next || next.closer === v.closer) break;
          v = { ...v, ...next, turn };
        }
      }
      const got: Row[] = [...rows].map(([zoom, r]) => [zoom, r.asks, r.line] as const);
      const sum = [...rows.values()].reduce((a, r) => ({ asks: a.asks + r.asks, line: a.line + r.line, refused: a.refused + r.refused }), { asks: 0, line: 0, refused: 0 });
      for (const [zoom, r] of rows) said.push(`${name}, ${zoom}: ${r.asks} taps ask a hang, ${r.line} say the line (${r.refused} of them refused by the page: ${r.far} far, ${r.cut} not whole), ${r.hang} hang`);
      said.push(`${name}, SUM: ${sum.line} of ${f(sum.asks)} say the line (${sum.refused} refused by the page); as rows: ${JSON.stringify(got)}`);
      expect(sum.asks).toBeGreaterThan(0);
      if (!PIN) return;
      expect(l.layout).toBe(pin.layout);
      expect(got).toEqual(pin.rows);
      expect([sum.asks, sum.line, sum.refused]).toEqual([pin.asks, pin.line, pin.refused]);
    }, 300_000);
  }
});
