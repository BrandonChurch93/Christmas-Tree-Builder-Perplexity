// Ruling (1730), 6. With the tint off a design's picture is shown as it was drawn, whatever the brush names
// (src/ui/tiles-list.ts, TINT_ON). The drawn shape under the picture is seen until the picture stands whole
// (src/ui/ui.css, img.pic.in), and it took the brush's colour: on a slow line a tile stood red and turned gold when
// its picture came. The drawn shape is now drawn in the colour its picture was made in, which the picture's own row
// names; with the tint on it follows the brush, as before. The finish swatches and the colour swatches are not
// touched. No browser is opened.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { colourHex, defaultOrnament, familyOf } from '../src/app/design';
import { firstView } from '../src/scenes/themes';
import type { Ctx } from '../src/ui/actions';
import { finishArt, ornamentArt } from '../src/ui/ornament-art';
import { stepHtml, type PanelState } from '../src/ui/steps';
import { tileDrawnColour, type Tints } from '../src/ui/tiles';
import { GARLAND_TILES, LOOK_TILES, TILES, TINTS, TINT_ON, TINT_OVER, TINT_RULES, type TileRow } from '../src/ui/tiles-list';

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
const first = firstView(cat, config.defaults, config.seed);
const brush = defaultOrnament(cat);
const at = (over: Partial<typeof brush> = {}): PanelState => ({ design: first, step: 'Ornaments', family: familyOf(over.design ?? brush.design, cat), brush: { ...brush, ...over }, selected: null });
const hexOf = (c: string): string => colourHex(c, cat);
const colours = [...cat.colours.map((c) => c[0]!), '#FF4000'];
const on: Tints = { rows: TINTS, rules: TINT_RULES, over: TINT_OVER };
/** Numbers of a tint with no rows: nothing is turned, and the step is written as it was before this ruling. */
const before: Tints = { rows: [], rules: [], over: TINT_OVER };
const off = (s: PanelState): string => stepHtml(s, ctx, TILES, LOOK_TILES, GARLAND_TILES, null);

/** A design's tile in the step's markup. */
const tileOf = (html: string, design: string): string => {
  const from = html.indexOf(`data-a="brush-design" data-v="${design}">`);
  expect(from, design).toBeGreaterThan(0);
  return html.slice(html.lastIndexOf('<button', from), html.indexOf('</button>', from));
};
/** The drawn shape of a tile: the picture that is no file. */
const shape = (tile: string): string => /<svg class="art pic".*?<\/svg>/.exec(tile)?.[0] ?? '';
const familyIdOf = (design: string): string => cat.ornamentFamilies.find((f) => f.designs.includes(design))!.id;

/** The five designs that have a picture, and the colour each was made in, as the list's rows say it. */
const made: Record<string, string> = { Mercury: 'Gold', Matte: 'Forest', Ribbed: 'Champagne', Quilted: 'Silver', Teardrop: 'Burgundy' };

describe('ruling (1730), 6: the drawn shape under a design\'s picture', () => {
  it('the colour a picture was made in is named by its own row, and the catalogue has that colour', () => {
    const rows = TILES.filter((r) => r.design !== '');
    expect([...new Set(rows.map((r) => r.design))].sort()).toEqual(Object.keys(made).sort());
    for (const r of rows) {
      expect(tileDrawnColour(r), r.file).toBe(made[r.design]);
      expect(cat.colours.some((c) => c[0] === made[r.design]), r.file).toBe(true);
    }
    const row = (over: Partial<TileRow>): TileRow => ({ design: 'Quilted', finish: '', colour: '', drawn: 'Mirror, Silver', file: 'quilted.0a1b2c3d.webp', px: 256, bytes: 1, ...over });
    expect(tileDrawnColour(row({}))).toBe('Silver');
    expect(tileDrawnColour(row({ drawn: 'Mercury, Ice Blue' }))).toBe('Ice Blue');
    // A row that names its colour is that colour's own picture.
    expect(tileDrawnColour(row({ colour: 'Navy' }))).toBe('Navy');
    // A swatch's row is no design's picture; a row that says no colour names none.
    expect(tileDrawnColour(row({ design: '' }))).toBeNull();
    expect(tileDrawnColour(row({ drawn: 'Silver' }))).toBeNull();
    expect(tileDrawnColour(row({ drawn: 'Mirror, ' }))).toBeNull();
  });

  it('with the tint off it does not follow the brush: it is drawn in the colour its picture was made in, in every colour of the brush', () => {
    expect(TINT_ON).toBe(false);
    for (const [design, colour] of Object.entries(made)) {
      const want = ornamentArt(familyIdOf(design), design, hexOf(colour));
      expect(want, design).not.toBe('');
      for (const c of colours) {
        // The step as the page writes it (the setting compiled in), and with no numbers handed: the same.
        for (const html of [stepHtml(at({ colour: c }), ctx), off(at({ colour: c }))]) {
          const tile = tileOf(html, design);
          expect(tile, design).toContain('<img class="pic"');
          expect(shape(tile), `${design} under ${c}`).toBe(want);
          if (hexOf(c) !== hexOf(colour)) expect(shape(tile), `${design} under ${c}`).not.toBe(ornamentArt(familyIdOf(design), design, hexOf(c)));
        }
      }
    }
  });

  it('with the tint on it follows the brush, as before', () => {
    for (const design of Object.keys(made)) {
      const seen = new Set<string>();
      for (const c of colours) {
        const tile = tileOf(stepHtml(at({ colour: c }), ctx, TILES, LOOK_TILES, GARLAND_TILES, on), design);
        expect(shape(tile), `${design} under ${c}`).toBe(ornamentArt(familyIdOf(design), design, hexOf(c)));
        seen.add(shape(tile));
      }
      expect(seen.size, design).toBe(colours.length);
    }
  });

  it('nothing else of the step moves: a design with no picture, the finish swatches and the colour swatches keep the brush\'s colour', () => {
    for (const c of ['Red', 'Navy', 'Pearl', '#FF4000']) {
      const now = off(at({ colour: c }));
      const was = stepHtml(at({ colour: c }), ctx, TILES, LOOK_TILES, GARLAND_TILES, before);
      // The five tiles' drawn shapes put back in the brush's colour, the step is what it was, to the byte.
      let back = now;
      for (const design of Object.keys(made)) {
        const tile = tileOf(back, design);
        const turned = tile.replace(shape(tile), ornamentArt(familyIdOf(design), design, hexOf(c)));
        back = back.replace(tile, turned);
      }
      expect(back, c).toBe(was);
      if (c !== 'Pearl') expect(now, c).not.toBe(was);
      // A design with no picture is its drawn shape alone, in the brush's colour.
      const bare = cat.ornamentFamilies.flatMap((f) => f.designs.map((d) => ({ f: f.id, d }))).filter((x) => !(x.d in made) && ornamentArt(x.f, x.d, hexOf(c)) !== '');
      expect(bare.length).toBeGreaterThan(10);
      for (const x of bare) {
        const tile = tileOf(now, x.d);
        expect(tile, x.d).not.toContain('<img');
        expect(shape(tile), x.d).toBe(ornamentArt(x.f, x.d, hexOf(c)));
      }
      // The finish swatches and the colour swatches: from the finishes' group to the step's end, the same bytes.
      const tail = (html: string): string => html.slice(html.indexOf('<div class="fin" role="group"'));
      expect(tail(now).length).toBeGreaterThan(500);
      expect(tail(now)).toBe(tail(was));
      const k = at({ colour: c }).brush;
      expect(tail(now)).toContain(finishArt(k.finish, hexOf(c)));
    }
    // In the colour a picture was made in nothing differs for that tile.
    const gold = at({ colour: 'Gold' });
    expect(tileOf(off(gold), 'Mercury')).toBe(tileOf(stepHtml(gold, ctx, TILES, LOOK_TILES, GARLAND_TILES, before), 'Mercury'));
  });

  it('no colour is set in the code: the rule reads the picture\'s row and the catalogue', () => {
    const steps = readFileSync(new URL('../src/ui/steps.ts', import.meta.url), 'utf8');
    const rule = steps.slice(steps.indexOf('      const under = (n: string): string => {'), steps.indexOf('      const design = (family: string, n: string): string => {'));
    expect(rule.length).toBeGreaterThan(200);
    expect(rule).toContain('if (tints || !pictures.length) return hex;');
    expect(rule).toContain('const drawn = row ? tileDrawnColour(row) : null;');
    expect(rule).toContain('return drawn !== null && cat.colours.some((c) => c[0] === drawn) ? colourHex(drawn, cat) : hex;');
    expect(rule).not.toMatch(/#[0-9A-Fa-f]{3,8}\b/);
    for (const name of [...Object.keys(made), ...Object.values(made)]) expect(rule, name).not.toContain(`'${name}'`);
  });
});
