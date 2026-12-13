// The slot for the pictures of the real ornaments on the tiles and finish swatches of the Ornaments step
// (src/ui/tiles.ts): what the list may hold, which row answers, where the picture stands in the markup, and that
// with an empty list no step's markup carries anything of it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { defaultOrnament, familyOf } from '../src/app/design';
import { firstView } from '../src/scenes/themes';
import type { Ctx } from '../src/ui/actions';
import { stepHtml, type PanelState } from '../src/ui/steps';
import { SWATCH_PX, TILE_FILE, TILE_FOLDER, TILE_PX, tilePicture, tileRow } from '../src/ui/tiles';
import { TILES, type TileRow } from '../src/ui/tiles-list';

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
const first = firstView(cat, config.defaults, config.seed);
const brush = defaultOrnament(cat);
const at = (step: string, over: Partial<typeof brush> = {}): PanelState => ({ design: first, step, family: familyOf(over.design ?? brush.design, cat), brush: { ...brush, ...over }, selected: null });
const row = (design: string, finish: string, colour: string, name: string, px = design === '' ? SWATCH_PX : TILE_PX): TileRow => ({ design, finish, colour, drawn: 'Mirror, Gold', file: `${name}.0a1b2c3d.webp`, px, bytes: 1234 });
const designs = cat.ornamentFamilies.flatMap((f) => f.designs);
const colours = cat.colours.map((c) => c[0]!);

describe('the pictures on the tiles', () => {
  it('holds a list whose every row is a thing of the catalogue with a file of the tool\'s own naming, and no row twice', () => {
    const keys = new Set<string>();
    const files = new Set<string>();
    for (const r of TILES) {
      expect(r.design === '' || designs.includes(r.design), r.file).toBe(true);
      expect(r.finish === '' || cat.finishes.includes(r.finish), r.file).toBe(true);
      expect(r.colour === '' || colours.includes(r.colour), r.file).toBe(true);
      expect(r.file).toMatch(TILE_FILE);
      expect(r.px).toBe(r.design === '' ? SWATCH_PX : TILE_PX);
      expect(Number.isInteger(r.bytes) && r.bytes > 0, r.file).toBe(true);
      // The plain ball of a swatch always names its finish: a swatch shows a finish.
      if (r.design === '') expect(r.finish, r.file).not.toBe('');
      keys.add(`${r.design}|${r.finish}|${r.colour}`);
      files.add(r.file);
    }
    expect(keys.size).toBe(TILES.length);
    expect(files.size).toBe(TILES.length);
  });

  it('with an empty list carries nothing of a picture in any step, and the list given by name is the list compiled in', () => {
    for (const step of cat.steps) {
      const html = stepHtml(at(step), ctx, []);
      expect(html).not.toContain('<img');
      expect(html).not.toContain('assets/tiles');
      expect(stepHtml(at(step), ctx)).toBe(stepHtml(at(step), ctx, TILES));
    }
    expect(tilePicture([], { design: 'Ribbed', finish: 'Mirror', colour: 'Gold' })).toBe('');
  });

  it('answers with the most exact row of the design, and never with a row of another finish or colour', () => {
    const alone = row('Ribbed', '', '', 'ribbed');
    const byFinish = row('Ribbed', 'Satin', '', 'ribbed-satin');
    const byColour = row('Ribbed', '', 'Gold', 'ribbed-gold');
    const both = row('Ribbed', 'Satin', 'Gold', 'ribbed-satin-gold');
    const rows = [alone, byFinish, byColour, both, row('Matte', '', '', 'matte')];
    expect(tileRow(rows, { design: 'Ribbed', finish: 'Satin', colour: 'Gold' })).toBe(both);
    expect(tileRow(rows, { design: 'Ribbed', finish: 'Mirror', colour: 'Gold' })).toBe(byColour);
    expect(tileRow(rows, { design: 'Ribbed', finish: 'Satin', colour: 'Red' })).toBe(byFinish);
    expect(tileRow(rows, { design: 'Ribbed', finish: 'Mirror', colour: 'Red' })).toBe(alone);
    // A colour of the visitor's own is no catalogue colour: only a row that names no colour answers.
    expect(tileRow(rows, { design: 'Ribbed', finish: 'Mirror', colour: '#12AB9F' })).toBe(alone);
    expect(tileRow([byColour, both], { design: 'Ribbed', finish: 'Mirror', colour: 'Red' })).toBeNull();
    expect(tileRow(rows, { design: 'Quilted', finish: 'Mirror', colour: 'Gold' })).toBeNull();
    // With the colour and the finish each named alone, the colour is the more exact.
    expect(tileRow([byFinish, byColour], { design: 'Ribbed', finish: 'Satin', colour: 'Gold' })).toBe(byColour);
    // A file not named as the tool names them never reaches the markup.
    expect(tileRow([{ ...alone, file: '../x.webp' }, { ...alone, file: 'a b.0a1b2c3d.webp' }, { ...alone, file: 'x"onerror=.0a1b2c3d.webp' }], { design: 'Ribbed', finish: 'Mirror', colour: 'Gold' })).toBeNull();
  });

  it('lays the picture before the drawn shape in its own tile and swatch, in the Ornaments step only', () => {
    const rows = [row('Ribbed', '', '', 'ribbed'), row('', 'Mirror', 'Gold', 'ball-mirror-gold'), row('', 'Satin', 'Gold', 'ball-satin-gold')];
    const plain = stepHtml(at('Ornaments', { design: 'Ribbed', finish: 'Mirror', colour: 'Gold' }), ctx, []);
    const html = stepHtml(at('Ornaments', { design: 'Ribbed', finish: 'Mirror', colour: 'Gold' }), ctx, rows);
    const imgs = [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
    expect(imgs).toEqual([
      `<img class="pic" src="${TILE_FOLDER}ribbed.0a1b2c3d.webp" alt="" width="256" height="256" loading="lazy" draggable="false">`,
      `<img class="pic" src="${TILE_FOLDER}ball-mirror-gold.0a1b2c3d.webp" alt="" width="96" height="96" loading="lazy" draggable="false">`,
      `<img class="pic" src="${TILE_FOLDER}ball-satin-gold.0a1b2c3d.webp" alt="" width="96" height="96" loading="lazy" draggable="false">`,
    ]);
    // Taking the pictures out again gives the markup of the empty list to the byte: nothing else moved.
    expect(html.replace(/<img [^>]*>/g, '')).toBe(plain);
    // Each stands first inside its own control, straight before the drawn shape it lies over.
    expect(html).toMatch(/data-a="brush-design" data-v="Ribbed"><span class="ph"><img class="pic" [^>]*><svg/);
    expect(html).toMatch(/data-a="brush-finish" data-v="Mirror"><img class="pic" [^>]*ball-mirror-gold[^>]*><svg/);
    expect(html).toMatch(/data-a="brush-finish" data-v="Satin"><img class="pic" [^>]*ball-satin-gold[^>]*><svg/);
    // The swatches follow the brush's colour: in Red, and in a colour of the visitor's own, the Gold pictures are gone.
    for (const colour of ['Red', '#12AB9F']) {
      const other = stepHtml(at('Ornaments', { design: 'Ribbed', finish: 'Mirror', colour }), ctx, rows);
      expect([...other.matchAll(/<img [^>]*>/g)].length).toBe(1);
      expect(other).toContain('ribbed.0a1b2c3d.webp');
    }
    for (const step of cat.steps.filter((s) => s !== 'Ornaments')) expect(stepHtml(at(step), ctx, rows)).toBe(stepHtml(at(step), ctx, []));
  });

  it('keeps the drawn shape seen until the picture stands whole, by the style sheet and the page', () => {
    const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
    expect(css).toContain('img.pic{position:absolute;inset:0;opacity:0}');
    expect(css).toContain('img.pic.in{opacity:1}');
    expect(css).toContain('img.pic.in~svg,img.pic.in~.art{visibility:hidden}');
    const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
    expect(mount).toContain('const pictures = watchPictures(content);');
    expect(mount).toContain('content.innerHTML = html;\n    pictures.drawn();');
    // No picture is asked for before the step's markup is written: nothing of the folder stands in the page's first file.
    expect(readFileSync(new URL('../index.html', import.meta.url), 'utf8')).not.toContain('assets/tiles');
  });
});
