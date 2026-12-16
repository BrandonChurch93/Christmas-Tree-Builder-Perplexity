// THE TILES TRUE TO THE CHOICE: a design's tile in the colour the brush names (the tint), and the Garland's tile a
// picture of the real string (src/ui/tiles.ts, src/ui/tiles-list.ts, src/ui/steps.ts, tools/ui-tiles.mjs).
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { colourHex, defaultOrnament, familyOf } from '../src/app/design';
import { firstView } from '../src/scenes/themes';
import type { Ctx } from '../src/ui/actions';
import { stepHtml, type PanelState } from '../src/ui/steps';
import { TILE_FILE, TILE_FOLDER, TINT_ID, TINT_LIGHT, TINT_MOST, capUnder, garlandPicture, tileGains, tilePicture, tintFilters, tintOf, waistOf, type Tints } from '../src/ui/tiles';
import { GARLAND_TILES, LOOK_TILES, TILES, TILE_WAISTS, TINTS, TINT_ON, TINT_OVER, TINT_RULES, type GarlandRow, type TileRow } from '../src/ui/tiles-list';
import { checkList, garlandName, hash8, slug, tintBy, tintFit, tintRule } from '../tools/ui-tiles-lib.mjs';

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
const first = firstView(cat, config.defaults, config.seed);
const brush = defaultOrnament(cat);
const at = (step: string, over: Partial<typeof brush> = {}): PanelState => ({ design: first, step, family: familyOf(over.design ?? brush.design, cat), brush: { ...brush, ...over }, selected: null });
const hexOf = (c: string): string => colourHex(c, cat);
const colours = cat.colours.map((c) => c[0]!);
const design = (name: string, drawn: string, finish = ''): TileRow => ({ design: name, finish, colour: '', drawn, file: `${slug(name)}${finish ? `-${slug(finish)}` : ''}.0a1b2c3d.webp`, px: 256, bytes: 1234 });

// Numbers made for the tests: plain enough to be reckoned by hand.
const made: Tints = {
  over: 'Pearl',
  rows: [
    { finish: 'Mirror', colour: 'Red', by: [0.9, 0.3, 0.4] },
    { finish: 'Mirror', colour: 'Silver', by: [0.8, 0.8, 0.8] },
    { finish: 'Mirror', colour: 'Navy', by: [0.2, 0.3, 0.6] },
    { finish: 'Mirror', colour: 'Gold', by: [1, 0.9, 0.4] },
  ],
  rules: [{ finish: 'Mirror', p: 0.5, q: 0, miss: 0.02 }],
};
const none: Tints = { over: 'Pearl', rows: [], rules: [] };

describe('the tint of a design\'s picture', () => {
  it('tells a finish in a colour by its measured row, the colour the rows are told against by ones, another by the rule', () => {
    expect(tintOf(made, 'Mirror', 'Pearl', hexOf('Pearl'), hexOf('Pearl'))).toEqual([1, 1, 1]);
    expect(tintOf(made, 'Mirror', 'Red', hexOf('Red'), hexOf('Pearl'))).toEqual([0.9, 0.3, 0.4]);
    // A colour of the visitor's own: (c / M)^0.5, the depth 1 with q at 0. #404040 is grey: all three 1.
    expect(tintOf(made, 'Mirror', '#404040', '#404040', hexOf('Pearl'))).toEqual([1, 1, 1]);
    const own = tintOf(made, 'Mirror', '#FF4000', '#FF4000', hexOf('Pearl'))!;
    expect(own[0]).toBe(1);
    expect(own[1]).toBeCloseTo(Math.sqrt(64 / 255), 10);
    expect(own[2]).toBe(0);
    // The tool's own line of the rule gives the same numbers (tools/ui-tiles-lib.mjs, tintRule).
    expect(tintRule('#FF4000', hexOf('Pearl'), 0.5, 0)).toEqual([...own]);
    // With q the depth of the colour counts: a dark grey comes out darker than the colour the rows are told against.
    const deep = tintOf({ ...made, rules: [{ finish: 'Mirror', p: 0.5, q: 1, miss: 0 }] }, 'Mirror', '#404040', '#404040', '#FFFFFF')!;
    expect(deep[0]).toBeCloseTo(64 / 255, 10);
    // No rule for the finish and no row: nothing is known. A number that is no colour: nothing.
    expect(tintOf(made, 'Satin', '#404040', '#404040', hexOf('Pearl'))).toBeNull();
    expect(tintOf(made, 'Mirror', 'mauve', 'mauve', hexOf('Pearl'))).toBeNull();
    expect(tintOf(none, 'Mirror', 'Red', hexOf('Red'), hexOf('Pearl'))).toBeNull();
  });

  it('gives what a light picture is multiplied by, and leaves a dark one, a swatch, a colour\'s own row and the drawn colour alone', () => {
    const silver = design('Quilted', 'Mirror, Silver');
    // Silver to Red: 0.9 / 0.8, 0.3 / 0.8, 0.4 / 0.8, to three places.
    expect(tileGains(made, silver, 'Red', hexOf)).toEqual([1.125, 0.375, 0.5]);
    // Drawn in the colour asked: nothing to do.
    expect(tileGains(made, silver, 'Silver', hexOf)).toBeNull();
    // To the colour the rows are told against: 1 / 0.8.
    expect(tileGains(made, silver, 'Pearl', hexOf)).toEqual([1.25, 1.25, 1.25]);
    // A gain is never over TINT_MOST: Gold's blue is 0.4, and Pearl over it would be 2.5.
    expect(TINT_MOST).toBe(1.5);
    expect(tileGains({ ...made, rows: [...made.rows, { finish: 'Mirror', colour: 'Blush', by: [0.9, 0.8, 0.7] }] }, design('Ribbed', 'Mirror, Blush'), 'Pearl', hexOf)).toEqual([1.111, 1.25, 1.429]);
    // A dark picture is not turned: Navy's least number is under TINT_LIGHT, and Gold's too.
    expect(TINT_LIGHT).toBe(0.7);
    expect(tileGains(made, design('Matte', 'Mirror, Navy'), 'Red', hexOf)).toBeNull();
    expect(tileGains(made, design('Mercury', 'Mirror, Gold'), 'Red', hexOf)).toBeNull();
    // A row that names a colour is that colour's picture; a swatch is never turned; a finish with no numbers is left.
    expect(tileGains(made, { ...silver, colour: 'Silver' }, 'Red', hexOf)).toBeNull();
    expect(tileGains(made, { ...silver, design: '' }, 'Red', hexOf)).toBeNull();
    expect(tileGains(made, design('Quilted', 'Satin, Silver'), 'Red', hexOf)).toBeNull();
    expect(tileGains(none, silver, 'Red', hexOf)).toBeNull();
    expect(tileGains(made, { ...silver, drawn: 'Silver' }, 'Red', hexOf)).toBeNull();
  });

  it('writes one filter for each tint, in a picture of no size, and a picture names its tint by a count alone', () => {
    expect(tintFilters([])).toBe('');
    expect(tintFilters([[1.125, 0.375, 0.5], [1, 1, 0.5]])).toBe(
      '<svg class="tints" width="0" height="0" aria-hidden="true" focusable="false">' +
        '<filter id="tint-0" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values="1.125 0 0 0 0 0 0.375 0 0 0 0 0 0.5 0 0 0 0 0 1 0"/></filter>' +
        '<filter id="tint-1" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 0.5 0 0 0 0 0 1 0"/></filter>' +
        '</svg>',
    );
    const rows = [design('Quilted', 'Mirror, Silver')];
    const ask = { design: 'Quilted', finish: 'Mirror', colour: 'Red' };
    const plain = `<img class="pic" src="${TILE_FOLDER}quilted.0a1b2c3d.webp" alt="" width="256" height="256" loading="lazy" draggable="false">`;
    expect(tilePicture(rows, ask)).toBe(plain);
    expect(tilePicture(rows, ask, 'tint-3')).toBe(plain.replace('>', ' style="filter:url(#tint-3)">'));
    // Nothing but `tint` and a count goes into a style.
    for (const bad of ['tint-', 'tint-1)"><script>', 'x', ' tint-1', 'tint-1 ']) expect(tilePicture(rows, ask, bad)).toBe(plain);
    expect(TINT_ID.test('tint-12')).toBe(true);
  });

  it('turns a design\'s tile to the brush\'s colour in the Ornaments step, each tint written once, and nothing else moves', () => {
    const rows = [design('Quilted', 'Mirror, Silver'), design('Ribbed', 'Mirror, Silver', 'Mirror'), design('Matte', 'Mirror, Navy')];
    const red = at('Ornaments', { design: 'Quilted', finish: 'Mirror', colour: 'Red' });
    const html = stepHtml(red, ctx, rows, [], [], made);
    const imgs = [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
    // Quilted and Ribbed were drawn in Silver and are light: both are turned, by the one tint. Matte is dark: as drawn.
    expect(imgs.filter((i) => i.includes('style="filter:url(#tint-0)"')).map((i) => /src="[^"]*\/([a-z-]+)\./.exec(i)![1]).sort()).toEqual(['quilted', 'ribbed-mirror']);
    expect(imgs.find((i) => i.includes('matte.'))).not.toContain('style');
    expect([...html.matchAll(/<svg class="tints"/g)].length).toBe(1);
    expect([...html.matchAll(/<filter /g)].length).toBe(1);
    expect(html).toContain('values="1.125 0 0 0 0 0 0.375 0 0 0 0 0 0.5 0 0 0 0 0 1 0"');
    // With the tints taken out the markup is that of the same rows with no numbers, to the byte.
    const bare = stepHtml(red, ctx, rows, [], [], none);
    expect(html.replace(/ style="filter:url\(#tint-[0-9]+\)"/g, '').replace(/<svg class="tints".*?<\/svg>/, '')).toBe(bare);
    expect(bare).not.toContain('tint');
    // In the colour the pictures were drawn in nothing is turned, and no filter stands in the step.
    const silver = stepHtml(at('Ornaments', { design: 'Quilted', finish: 'Mirror', colour: 'Silver' }), ctx, rows, [], [], made);
    expect(silver).not.toContain('tint');
    // A colour of the visitor's own goes by the rule: #FF4000 over Silver's 0.8 is 1.25, 0.626, 0.
    const own = stepHtml(at('Ornaments', { design: 'Quilted', finish: 'Mirror', colour: '#FF4000' }), ctx, rows, [], [], made);
    expect(own).toContain('values="1.25 0 0 0 0 0 0.626 0 0 0 0 0 0 0 0 0 0 0 1 0"');
    // No other step holds a tint.
    for (const step of cat.steps.filter((s) => s !== 'Ornaments')) expect(stepHtml(at(step), ctx, rows, [], [], made)).not.toContain('tint');
    // The list given by name is the list compiled in, and the compiled setting says whether its numbers are given.
    const compiled: Tints = { rows: TINTS, rules: TINT_RULES, over: TINT_OVER };
    for (const step of cat.steps) expect(stepHtml(at(step), ctx)).toBe(stepHtml(at(step), ctx, TILES, [], GARLAND_TILES, TINT_ON ? compiled : null));
  });

  it('is a setting, and it is off: every design\'s tile is its picture as drawn, in every colour of the brush, as before the tint', () => {
    // The lead's decision (691), point 3. Off, the five design tiles are main's: the picture's markup as main writes it
    // (src/ui/tiles.ts at main, `tilePicture`), no style on it, and no word of a tint in the step.
    expect(TINT_ON).toBe(false);
    const rows = TILES.filter((r) => r.design !== '');
    const mains = (r: TileRow): string => `<img class="pic" src="${TILE_FOLDER}${r.file}" alt="" width="${r.px}" height="${r.px}" loading="lazy" draggable="false">`;
    const seen = new Set<string>();
    for (const name of new Set(rows.map((r) => r.design))) {
      for (const colour of [...colours, '#FF4000']) {
        const html = stepHtml(at('Ornaments', { design: name, colour }), ctx);
        expect(html).not.toContain('tint');
        expect(html).not.toContain('filter');
        expect(html).toBe(stepHtml(at('Ornaments', { design: name, colour }), ctx, TILES, LOOK_TILES, GARLAND_TILES, null));
        for (const img of [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0])) {
          const row = rows.find((r) => img.includes(`/${r.file}"`) || img.includes(`${TILE_FOLDER}${r.file}"`));
          if (!row) continue;
          expect(img).toBe(mains(row));
          seen.add(row.design);
        }
      }
    }
    expect([...seen].sort()).toEqual(['Matte', 'Mercury', 'Quilted', 'Ribbed', 'Teardrop']);
    // On, the same call turns the light pictures: the numbers are still compiled in and still do their work.
    const on = stepHtml(at('Ornaments', { design: 'Quilted', colour: 'Red' }), ctx, TILES, LOOK_TILES, GARLAND_TILES, { rows: TINTS, rules: TINT_RULES, over: TINT_OVER });
    expect(on).toContain('<svg class="tints"');
    expect([...on.matchAll(/<img [^>]*style="filter:url\(#tint-[0-9]+\)"[^>]*>/g)].length).toBeGreaterThanOrEqual(3);
  });

  it('keeps the cap out of the tint: with a waist the same file stands once more after the turned one, as drawn, above the waist alone', () => {
    // The lead's decisions (691), point 4 (a), and (696), point 3. One number a picture: the row its cap ends at.
    expect(capUnder(64, 256)).toBe(75);
    expect(capUnder(63, 256)).toBe(75.39);
    expect(capUnder(57, 256)).toBe(77.73);
    const quilted = design('Quilted', 'Mirror, Silver');
    const ask = { design: 'Quilted', finish: 'Mirror', colour: 'Red' };
    const plain = `<img class="pic" src="${TILE_FOLDER}quilted.0a1b2c3d.webp" alt="" width="256" height="256" loading="lazy" draggable="false">`;
    const turned = plain.replace('>', ' style="filter:url(#tint-0)">');
    expect(tilePicture([quilted], ask, 'tint-0', 64)).toBe(turned + plain.replace('>', ' style="clip-path:inset(0 0 75% 0)">'));
    expect(tilePicture([quilted], ask, 'tint-0', 63)).toBe(turned + plain.replace('>', ' style="clip-path:inset(0 0 75.39% 0)">'));
    // With no tint the waist does nothing: the picture as drawn, once.
    expect(tilePicture([quilted], ask, '', 64)).toBe(plain);
    expect(tilePicture([quilted], ask, 'x', 64)).toBe(plain);
    // A waist that is no whole row inside the picture: the picture is turned whole, as before the cover.
    for (const bad of [0, -1, 256, 300, 63.5, Number.NaN, Number.POSITIVE_INFINITY]) expect(tilePicture([quilted], ask, 'tint-0', bad)).toBe(turned);
    // A row answers for its file alone.
    const waists = [{ file: 'quilted.0a1b2c3d.webp', waist: 63 }, { file: 'matte.0a1b2c3d.webp', waist: 62 }];
    expect(waistOf({ ...made, waists }, quilted)).toBe(63);
    expect(waistOf(made, quilted)).toBe(0);
    expect(waistOf({ ...made, waists }, design('Ribbed', 'Mirror, Silver', 'Mirror'))).toBe(0);

    // In the step. Quilted and Ribbed are turned by the one tint; Quilted has a waist and Ribbed none; Matte is dark,
    // is not turned, and so shows no cap of its own though its waist is given.
    const rows = [quilted, design('Ribbed', 'Mirror, Silver', 'Mirror'), design('Matte', 'Mirror, Navy')];
    const red = at('Ornaments', { design: 'Quilted', finish: 'Mirror', colour: 'Red' });
    const html = stepHtml(red, ctx, rows, [], [], { ...made, waists });
    const imgs = [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
    expect(imgs.filter((i) => i.includes('quilted.'))).toEqual([turned, plain.replace('>', ' style="clip-path:inset(0 0 75.39% 0)">')]);
    expect(imgs.filter((i) => i.includes('ribbed-mirror.'))).toEqual([turned.replace('quilted.', 'ribbed-mirror.')]);
    expect(imgs.filter((i) => i.includes('matte.'))).toEqual([plain.replace('quilted.', 'matte.')]);
    // The cap's showing stands right after its turned picture, and with the caps taken out the markup is that of the tint with no waists, to the byte.
    expect(html).toContain(turned + plain.replace('>', ' style="clip-path:inset(0 0 75.39% 0)">'));
    expect(html.replace(/<img [^>]* style="clip-path:inset\(0 0 [0-9.]+% 0\)">/g, '')).toBe(stepHtml(red, ctx, rows, [], [], made));
    // In the colour the pictures were drawn in nothing is turned, and with the tint off nothing is: no cap stands alone.
    expect(stepHtml(at('Ornaments', { design: 'Quilted', finish: 'Mirror', colour: 'Silver' }), ctx, rows, [], [], { ...made, waists })).not.toContain('clip-path');
    expect(stepHtml(red, ctx, rows, [], [], null)).not.toContain('clip-path');

    // The compiled list: one waist for each design's picture and for nothing else, a whole row inside the picture.
    const designs = TILES.filter((r) => r.design !== '');
    expect(TILE_WAISTS.map((w) => w.file).sort()).toEqual(designs.map((r) => r.file).sort());
    for (const w of TILE_WAISTS) {
      const row = designs.find((r) => r.file === w.file)!;
      expect(Number.isInteger(w.waist) && w.waist > 0 && w.waist < row.px).toBe(true);
      // The cap is the picture's upper part: between a sixth and a third of its height.
      expect(w.waist / row.px).toBeGreaterThan(1 / 6);
      expect(w.waist / row.px).toBeLessThan(1 / 3);
    }
    // The setting is off, so the page as compiled holds no cap's showing in any step or colour: it stands as today.
    expect(TINT_ON).toBe(false);
    for (const step of cat.steps) expect(stepHtml(at(step), ctx)).not.toContain('clip-path');
    for (const colour of [...colours, '#FF4000']) expect(stepHtml(at('Ornaments', { design: 'Quilted', colour }), ctx)).not.toContain('clip-path');
    // On, with the compiled numbers: every turned picture has its cap right after it, of the same file.
    const on = stepHtml(at('Ornaments', { design: 'Quilted', colour: 'Red' }), ctx, TILES, LOOK_TILES, GARLAND_TILES, { rows: TINTS, rules: TINT_RULES, over: TINT_OVER, waists: TILE_WAISTS });
    const turnedOn = [...on.matchAll(/<img [^>]*style="filter:url\(#tint-[0-9]+\)"[^>]*>/g)].length;
    const pairs = [...on.matchAll(/<img class="pic" src="([^"]+)"[^>]* style="filter:url\(#tint-[0-9]+\)"><img class="pic" src="\1"[^>]* style="clip-path:inset\(0 0 [0-9.]+% 0\)">/g)].length;
    expect(turnedOn).toBeGreaterThanOrEqual(3);
    expect(pairs).toBe(turnedOn);
    expect([...on.matchAll(/clip-path/g)].length).toBe(turnedOn);
    // The compiled waists go to the page only where the setting is on.
    const steps = readFileSync(new URL('../src/ui/steps.ts', import.meta.url), 'utf8');
    expect(steps).toContain('TINT_ON ? { rows: TINTS, rules: TINT_RULES, over: TINT_OVER, waists: TILE_WAISTS } : null');
  });

  it('keeps the tint with the picture when the markup is written again, by the page and the style sheet', () => {
    const tiles = readFileSync(new URL('../src/ui/tiles.ts', import.meta.url), 'utf8');
    expect(tiles).toContain("const style = img.getAttribute('style');");
    expect(tiles).toContain("if (style === null) kept.removeAttribute('style');");
    expect(tiles).toContain("else kept.setAttribute('style', style);\n          img.replaceWith(kept);");
    const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
    expect(css).toContain('svg.tints{position:absolute;width:0;height:0;pointer-events:none}');
  });

  it('holds compiled numbers that are the catalogue\'s finishes and colours, each once, and rules that are the fit of the rows', () => {
    expect(colours).toContain(TINT_OVER);
    const seen = new Set<string>();
    for (const r of TINTS) {
      expect(cat.finishes).toContain(r.finish);
      expect(colours).toContain(r.colour);
      expect(r.colour).not.toBe(TINT_OVER);
      expect(seen.has(`${r.finish}|${r.colour}`)).toBe(false);
      seen.add(`${r.finish}|${r.colour}`);
      for (const v of r.by) {
        expect(v).toBeGreaterThan(0);
        expect(v).toBeLessThan(1.6);
        expect(Math.round(v * 1000) / 1000).toBe(v);
      }
      // A number is measured off two swatches: both are in the list.
      for (const c of [r.colour, TINT_OVER]) expect(TILES.some((t) => t.design === '' && t.finish === r.finish && t.colour === c)).toBe(true);
    }
    // Every swatch of a finish whose swatch in TINT_OVER is in the list has its row, once the numbers are measured.
    if (TINTS.length) {
      for (const t of TILES.filter((x) => x.design === '' && x.colour !== TINT_OVER)) {
        if (TILES.some((x) => x.design === '' && x.finish === t.finish && x.colour === TINT_OVER)) expect(seen.has(`${t.finish}|${t.colour}`)).toBe(true);
      }
    }
    // The rules: one for each finish that has rows, and each is what the tool's fit gives for those rows.
    expect(TINT_RULES.map((r) => r.finish)).toEqual(cat.finishes.filter((f) => TINTS.some((r) => r.finish === f)));
    for (const rule of TINT_RULES) {
      const fit = tintFit(TINTS.filter((r) => r.finish === rule.finish).map((r) => ({ hex: hexOf(r.colour), by: r.by })), hexOf(TINT_OVER))!;
      expect({ p: fit.p, q: fit.q, miss: fit.miss }).toEqual({ p: rule.p, q: rule.q, miss: rule.miss });
    }
  });

  it('measures a ball against another over the dots solid in both, and fits the rule that misses the rows least', () => {
    // Two dots: the first solid in both, the second clear in the one. Only the first counts.
    expect(tintBy([100, 50, 25, 255, 9, 9, 9, 0], [200, 200, 100, 255, 1, 1, 1, 255])).toEqual([0.5, 0.25, 0.25]);
    expect(tintBy([1, 1, 1, 249], [1, 1, 1, 255])).toBeNull();
    expect(tintBy([1, 1, 1, 255], [1, 1, 1, 255, 1, 1, 1, 255])).toBeNull();
    // Rows made by the rule itself are found again with no miss.
    const made2 = ['#B3121E', '#1B2A52', '#C9A24B'].map((hex) => ({ hex, by: tintRule(hex, '#F2EEE6', 0.6, 0.4) }));
    expect(tintFit(made2, '#F2EEE6')).toEqual({ p: 0.6, q: 0.4, miss: 0, worst: 0 });
    expect(tintFit([], '#F2EEE6')).toEqual({ p: 0.2, q: 0, miss: 0, worst: 0 });
  });
});

function webpHead(side: number, salt = 0): Buffer {
  const b = Buffer.alloc(34);
  b.write('RIFF', 0, 'latin1');
  b.writeUInt32LE(26, 4);
  b.write('WEBP', 8, 'latin1');
  b.write('VP8X', 12, 'latin1');
  b.writeUInt32LE(10, 16);
  b.writeUInt8(0x10, 20);
  b.writeUIntLE(side - 1, 24, 3);
  b.writeUIntLE(side - 1, 27, 3);
  b.writeUInt32LE(salt, 30);
  return b;
}

describe('the picture of the real string on the Garland\'s tile', () => {
  it('holds a list whose every row is a garland of the catalogue with a file named for it, and no garland twice', () => {
    const seen = new Set<string>();
    for (const r of GARLAND_TILES) {
      expect(cat.garlands).toContain(r.garland);
      expect(seen.has(r.garland)).toBe(false);
      seen.add(r.garland);
      expect(r.file).toMatch(TILE_FILE);
      expect(r.file.startsWith(`garland-${slug(r.garland)}.`)).toBe(true);
      expect(r.px).toBe(512);
      expect(r.bytes).toBeGreaterThan(0);
    }
    expect(checkList(TILES, new URL('../public/assets/tiles', import.meta.url).pathname, LOOK_TILES, GARLAND_TILES).faults).toEqual([]);
  });

  it('lays the picture over the drawn string of the garland a row names, of no other garland and in no other step', () => {
    const name = cat.garlands[0]!;
    const rows: GarlandRow[] = [{ garland: name, file: `garland-${slug(name)}.0a1b2c3d.webp`, px: 256, bytes: 999 }];
    const img = `<img class="pic" src="${TILE_FOLDER}garland-${slug(name)}.0a1b2c3d.webp" alt="" width="256" height="256" loading="lazy" draggable="false">`;
    expect(garlandPicture(rows, name)).toBe(img);
    expect(garlandPicture(rows, cat.garlands[1]!)).toBe('');
    expect(garlandPicture([], name)).toBe('');
    expect(garlandPicture([{ ...rows[0]!, file: '../x.webp' }], name)).toBe('');
    const plain = stepHtml(at('Garland'), ctx, [], [], []);
    const html = stepHtml(at('Garland'), ctx, [], [], rows);
    expect([...html.matchAll(/<img [^>]*>/g)].map((m) => m[0])).toEqual([img]);
    expect(html.replace(img, '')).toBe(plain);
    expect(html).toContain(`data-a="garland" data-v="${name}"><span class="ph">${img}<svg`);
    for (const step of cat.steps.filter((s) => s !== 'Garland')) expect(stepHtml(at(step), ctx, [], [], rows)).toBe(stepHtml(at(step), ctx, [], [], []));
  });

  it('names a garland\'s file by its name and its bytes, and holds its row to the file in the folder', () => {
    const bytes = webpHead(256, 7);
    const name = garlandName('Crystal Beads', bytes);
    expect(name).toBe(`garland-crystal-beads.${hash8(bytes)}.webp`);
    expect(name).toMatch(TILE_FILE);
    const folder = mkdtempSync(join(tmpdir(), 'ctb-garlands-'));
    try {
      writeFileSync(join(folder, name), bytes);
      const good = { garland: 'Crystal Beads', file: name, px: 256, bytes: bytes.length };
      expect(checkList([], folder, [], [good])).toEqual({ faults: [], rows: 1, files: 1, bytes: bytes.length });
      expect(checkList([], folder, [], []).faults.join(' | ')).toContain('no row names it');
      expect(checkList([], folder, [], [{ ...good, px: 96 }]).faults.join(' | ')).toContain('256 by 256, the row says 96 square');
      expect(checkList([], folder, [], [{ ...good, bytes: 1 }]).faults.join(' | ')).toContain('the row says 1');
      expect(checkList([], folder, [], [good, good]).faults.join(' | ')).toContain('stands twice');
      expect(checkList([], folder, [], [{ ...good, garland: 'Popcorn' }]).faults.join(' | ')).toContain('not the name of its garland');
      expect(checkList([], folder, [], [{ ...good, file: `garland-crystal-beads.${'0'.repeat(8)}.webp` }]).faults.join(' | ')).toContain('not in the folder');
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
