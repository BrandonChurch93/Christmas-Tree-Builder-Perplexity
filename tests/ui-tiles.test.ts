// The slot for the pictures of the real ornaments on the tiles and finish swatches of the Ornaments step
// (src/ui/tiles.ts): what the list may hold, which row answers, where the picture stands in the markup, and that
// with an empty list no step's markup carries anything of it.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { defaultOrnament, familyOf } from '../src/app/design';
import { firstView } from '../src/scenes/themes';
import type { Ctx } from '../src/ui/actions';
import { RELEASE } from '../src/app/release';
import { stepHtml, type PanelState } from '../src/ui/steps';
import { PICTURE_AGAIN_MS, SWATCH_PX, TILE_FILE, TILE_FOLDER, TILE_PX, fileFailed, lookPicture, tilePicture, tileRow } from '../src/ui/tiles';
import { GARLAND_TILES, LOOK_TILES, TILES, type LookRow, type TileRow } from '../src/ui/tiles-list';
import { TILE_FILE as TOOL_FILE, checkList, hash8, lookName, slug, tileName, webpSize } from '../tools/ui-tiles-lib.mjs';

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
      // A swatch is the plain ball by finish and catalogue colour: its row names both, so it follows the brush and
      // a colour of the visitor's own finds no row. A design tile shows the design in a look of its own: its row
      // names neither, so no row follows the brush's colour: the page turns the one picture to that colour where
      // it is light (the tint, tests/ui-tints.test.ts). One kind of design goes the other way (decision (273), B.3):
      // a design built in other finishes than its show look's (Ribbed) has no picture of that look. It has a row
      // for each finish of the release list's it stands in and none alone, so its tile follows the brush's finish.
      if (r.design === '') expect([r.finish !== '', r.colour !== ''], r.file).toEqual([true, true]);
      else if (r.finish === '') expect(r.colour, r.file).toBe('');
      else {
        expect(r.colour, r.file).toBe('');
        expect(TILES.some((x) => x.design === r.design && x.finish === ''), r.file).toBe(false);
        expect(RELEASE.ornaments.find((x) => x.design === r.design)?.finishes ?? [], r.file).toContain(r.finish);
        expect(RELEASE.ornaments.find((x) => x.design === r.design)!.finishes.length, r.file).toBeLessThan(cat.finishes.length);
      }
      keys.add(`${r.design}|${r.finish}|${r.colour}`);
      files.add(r.file);
    }
    expect(keys.size).toBe(TILES.length);
    expect(files.size).toBe(TILES.length);
  });

  it('with empty lists carries nothing of a picture in any step, and the list given by name is the list compiled in', () => {
    // The lists are three now (the ornaments', the looks', the garlands'): all three are given empty here.
    for (const step of cat.steps) {
      const html = stepHtml(at(step), ctx, [], [], []);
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

  it('asks once more for a file that failed, after a short wait, and takes it out only when it fails again (R11)', () => {
    // The first failure starts the wait; a failure while it runs changes nothing; a failure after the second asking takes it out.
    expect(fileFailed(undefined)).toBe('wait');
    expect(fileFailed('waiting')).toBe('hold');
    expect(fileFailed('again')).toBe('out');
    // A short wait: long enough for a line that dropped to come back, short enough that the visitor is still on the step.
    expect(PICTURE_AGAIN_MS).toBeGreaterThanOrEqual(1000);
    expect(PICTURE_AGAIN_MS).toBeLessThanOrEqual(5000);
    const tiles = readFileSync(new URL('../src/ui/tiles.ts', import.meta.url), 'utf8');
    const watch = tiles.slice(tiles.indexOf('export function watchPictures('));
    // Only the second failure puts the file on the list that drawn() takes out; the first leaves the picture in place, unseen.
    expect(watch.match(/failed\.add\(/g)?.length).toBe(1);
    expect(watch).toContain("if (act === 'out') {\n      failed.add(src);\n      img.remove();");
    expect(watch).toContain("tries.set(src, 'waiting');");
    expect(watch).toContain('}, PICTURE_AGAIN_MS);');
    // The second asking: the same file, set again on each picture of it that stands in the page and has not come whole.
    expect(watch).toContain("if (again.getAttribute('src') === src && !again.classList.contains('in')) again.src = src;");
    // A file that came whole meanwhile is not asked for again, and nothing is asked after the watch has stopped.
    expect(watch).toContain('if (!watching || stood.has(src)) return;');
  });
});

// A WebP file's head and nothing more: enough for the tool, which reads the head and hashes the bytes.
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

describe('the tool\'s line that sets the list beside the folder', () => {
  it('names a file by its words and its bytes, as the page accepts', () => {
    expect(TOOL_FILE.source).toBe(TILE_FILE.source);
    expect(slug('Starry Night')).toBe('starry-night');
    const bytes = webpHead(256);
    expect(tileName({ design: 'Starry Night', finish: '', colour: '' }, bytes)).toBe(`starry-night.${hash8(bytes)}.webp`);
    expect(tileName({ design: '', finish: 'Mirror', colour: 'Ice Blue' }, bytes)).toBe(`ball-mirror-ice-blue.${hash8(bytes)}.webp`);
    // Every name the catalogue can ask for is one the page accepts.
    for (const d of designs) expect(tileName({ design: d, finish: '', colour: '' }, bytes)).toMatch(TILE_FILE);
    for (const f of cat.finishes) for (const c of colours) expect(tileName({ design: '', finish: f, colour: c }, bytes)).toMatch(TILE_FILE);
    expect(webpSize(bytes)).toEqual({ width: 256, height: 256 });
    expect(webpSize(Buffer.from('this is no picture, whatever its length may be'))).toBeNull();
  });

  it('holds for an empty list beside no folder, and for the list compiled into the page beside public/assets/tiles', () => {
    expect(checkList([], join(tmpdir(), 'ctb-no-such-folder-of-tiles'))).toEqual({ faults: [], rows: 0, files: 0, bytes: 0 });
    expect(checkList(TILES, new URL('../public/assets/tiles', import.meta.url).pathname, LOOK_TILES, GARLAND_TILES).faults).toEqual([]);
  });

  it('finds a file that is missing, changed, of another side or unlisted, and a row that stands twice', () => {
    const folder = mkdtempSync(join(tmpdir(), 'ctb-tiles-'));
    try {
      mkdirSync(folder, { recursive: true });
      const put = (design: string, finish: string, colour: string, side: number, salt = 0): TileRow => {
        const bytes = webpHead(side, salt);
        const file = tileName({ design, finish, colour }, bytes);
        writeFileSync(join(folder, file), bytes);
        return { design, finish, colour, drawn: 'Mirror, Gold', file, px: side, bytes: bytes.length };
      };
      const ribbed = put('Ribbed', '', '', 256, 1);
      const ball = put('', 'Mirror', 'Gold', 96, 2);
      expect(checkList([ribbed, ball], folder)).toEqual({ faults: [], rows: 2, files: 2, bytes: 68 });
      // Unlisted: a file no row names.
      expect(checkList([ribbed], folder).faults).toEqual([`${ball.file} lies in the folder and no row names it`]);
      // Missing: a row whose file is not there.
      const gone = { ...ribbed, design: 'Matte', file: 'matte.00000000.webp' };
      expect(checkList([ribbed, ball, gone], folder).faults).toEqual(['Matte: its file matte.00000000.webp is not in the folder']);
      // Another side, another size in bytes than the row says.
      expect(checkList([{ ...ribbed, px: 512, bytes: 35 }, ball], folder).faults).toEqual([
        `Ribbed: ${ribbed.file} is 34 bytes, the row says 35`,
        `Ribbed: ${ribbed.file} is 256 by 256, the row says 512 square`,
      ]);
      // Changed after it was named: the bytes no longer give the name's hash.
      writeFileSync(join(folder, ball.file), webpHead(96, 3));
      expect(checkList([ribbed, ball], folder).faults).toEqual([`the plain ball, Mirror, Gold: ${ball.file} carries a hash that is not its bytes' (${hash8(webpHead(96, 3))})`]);
      writeFileSync(join(folder, ball.file), webpHead(96, 2));
      // A row twice, and a name the page would not accept.
      expect(checkList([ribbed, ball, ribbed], folder).faults).toEqual(['Ribbed: the row stands twice', `Ribbed: its file ${ribbed.file} is named by another row too`]);
      expect(checkList([ribbed, ball, { ...ribbed, design: 'Matte', file: '../x.webp' }], folder).faults).toEqual(['Matte: its file\'s name "../x.webp" is not as the page accepts']);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});

describe('the pictures of the looks on the Themes step', () => {
  const look = (id: string, name = `look-${id}`): LookRow => ({ look: id, file: `${name}.0a1b2c3d.webp`, width: 384, height: 512, bytes: 4321 });
  const ids = cat.themes.map((t) => t.id);

  it('holds a list whose every row is a look of the catalogue, upright, with a file named for it, and no look twice', () => {
    for (const r of LOOK_TILES) {
      expect(ids, r.file).toContain(r.look);
      expect(r.file).toMatch(TILE_FILE);
      expect(r.file.startsWith(`look-${slug(r.look)}.`), r.file).toBe(true);
      expect(Number.isInteger(r.width) && Number.isInteger(r.height) && r.height > r.width && r.width > 0, r.file).toBe(true);
      expect(Number.isInteger(r.bytes) && r.bytes > 0, r.file).toBe(true);
    }
    expect(new Set(LOOK_TILES.map((r) => r.look)).size).toBe(LOOK_TILES.length);
    expect(new Set([...LOOK_TILES.map((r) => r.file), ...TILES.map((r) => r.file)]).size).toBe(LOOK_TILES.length + TILES.length);
  });

  it('with no row the Themes step is as it was, and the list given by name is the list compiled in', () => {
    const html = stepHtml(at('Themes'), ctx, [], []);
    expect(html).not.toContain('<img');
    expect(html).not.toContain('assets/tiles');
    expect(stepHtml(at('Themes'), ctx)).toBe(stepHtml(at('Themes'), ctx, TILES, LOOK_TILES));
    expect(lookPicture([], 'classic')).toBe('');
  });

  it('lays a picture over the drawn tree of the look a row names, and of no other look and no other step', () => {
    const bare = stepHtml(at('Themes'), ctx, [], []);
    const html = stepHtml(at('Themes'), ctx, [], [look('classic')]);
    const img = `<img class="pic" src="${TILE_FOLDER}look-classic.0a1b2c3d.webp" alt="" width="384" height="512" loading="lazy" draggable="false">`;
    expect(html.split('<img').length - 1).toBe(1);
    // The picture stands first in the tile's picture box, the drawn tree after it, and nothing else has changed.
    expect(html).toContain(`data-a="theme" data-v="classic"><span class="ph">${img}<svg`);
    expect(html.replace(img, '')).toBe(bare);
    for (const step of cat.steps) if (step !== 'Themes') expect(stepHtml(at(step), ctx, [], [look('classic')])).toBe(stepHtml(at(step), ctx, [], []));
    // A row of a look the catalogue does not hold, or with a file's name the page does not accept, puts nothing in.
    expect(stepHtml(at('Themes'), ctx, [], [look('no-such-look')])).toBe(bare);
    expect(lookPicture([{ ...look('classic'), file: '../classic.webp' }], 'classic')).toBe('');
    expect(lookPicture([{ ...look('classic'), file: 'look-classic.0a1b2c3d.webp?x=1' }], 'classic')).toBe('');
  });

  it('names a look\'s file by its id and its bytes, and holds its row to the file in the folder', () => {
    const bytes = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8X'), Buffer.alloc(8), Buffer.from([0x7f, 0x01, 0x00, 0xff, 0x01, 0x00])]);
    expect(webpSize(bytes)).toEqual({ width: 384, height: 512 });
    for (const id of ids) expect(lookName(id, bytes)).toMatch(TILE_FILE);
    const name = lookName('classic', bytes);
    expect(name).toBe(`look-classic.${hash8(bytes)}.webp`);
    const folder = mkdtempSync(join(tmpdir(), 'ctb-looks-'));
    try {
      writeFileSync(join(folder, name), bytes);
      const good: LookRow = { look: 'classic', file: name, width: 384, height: 512, bytes: bytes.length };
      expect(checkList([], folder, [good])).toEqual({ faults: [], rows: 1, files: 1, bytes: bytes.length });
      expect(checkList([], folder, []).faults.join(' | ')).toContain('no row names it');
      expect(checkList([], folder, [{ ...good, width: 256, height: 256 }]).faults.join(' | ')).toContain('384 by 512');
      expect(checkList([], folder, [{ ...good, bytes: 1 }]).faults.join(' | ')).toContain('the row says 1');
      expect(checkList([], folder, [good, good]).faults.join(' | ')).toContain('stands twice');
      expect(checkList([], folder, [{ ...good, look: 'retro' }]).faults.join(' | ')).toContain('not the name of its look');
      expect(checkList([], folder, [{ ...good, file: `look-classic.${'0'.repeat(8)}.webp` }]).faults.join(' | ')).toContain('not in the folder');
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
