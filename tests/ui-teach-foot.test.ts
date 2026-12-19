// The line that teaches the press ("Tap an ornament to move or remove it") stood under the ring of the first ball
// hung. On a phone that is across the fir, for as long as the ball stays chosen (56 s and more, as the rooms builder
// saw it). Decision (1574), 4.d: on a sheet it stands at the foot of the picture, in the place the hint left when the
// ball was hung and where the armed word stands, clear of the fir; it stands still and no clock takes it away.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { teachNext } from '../src/ui/first';
import { footRow, markerPlace, nameMid, TAG_GAP_REM, teachFoot, WORD_EDGE_REM, WORD_FOOT_REM, wordFits, wordFoot, wordPlace, wordRoomLeft, type Box } from '../src/ui/marker';

const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
const draw = mount.slice(mount.indexOf('  function drawMarker(): void {'), mount.indexOf('  function armedWords(): string | null {'));

// A phone held upright, in round numbers (not measured): 390 wide, the sheet's head at 462, the zoom pill standing on
// the sheet at the right, the short line 284 by 26 px, the long one 345 px.
const rem = 16;
const BAR = { width: 157, height: 47.5 };
const short = { width: 284, height: 26 };
const long = { width: 345, height: 26 };
const room: Box = { left: 0, top: 0, right: 390, bottom: 462 };
const zoom: Box = { left: 330, top: 315, right: 376, bottom: 450 };
const top: Box = { left: 12, top: 12, right: 378, bottom: 56 };
const meets = (a: Box, b: Box): boolean => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const boxOf = (at: { x: number; top: number }, word = short): Box => ({ left: at.x - word.width / 2, top: at.top, right: at.x + word.width / 2, bottom: at.top + word.height });

describe('where the line that teaches the press stands on a sheet', () => {
  it('stands at the foot of the picture, a rem over the sheet, whole, beside the zoom pill', () => {
    const at = teachFoot(200, 250, 11.2, rem, short, room, [top, zoom])!;
    expect(at).not.toBeNull();
    expect(at.top).toBe(room.bottom - WORD_FOOT_REM * rem - short.height);
    expect(at.x).toBe((room.left + zoom.left) / 2);
    const box = boxOf(at);
    expect(meets(box, zoom)).toBe(false);
    expect(meets(box, top)).toBe(false);
    expect(box.left).toBeGreaterThanOrEqual(room.left + WORD_EDGE_REM * rem);
    expect(box.right).toBeLessThanOrEqual(zoom.left - WORD_EDGE_REM * rem);
    expect(box.bottom).toBe(room.bottom - WORD_FOOT_REM * rem);
  });

  it('is not where it was: under the ring it lay at the ball\'s height, across the boughs', () => {
    const [x, y, r] = [200, 250, 11.2];
    const place = markerPlace(x, y, r, rem, BAR, [top, zoom], room);
    const was = wordPlace(x, y, r, rem, place, BAR, short, room, [top, zoom]);
    const at = teachFoot(x, y, r, rem, short, room, [top, zoom])!;
    // The old place began within a ring and a bar of the ball; the new one is more than 100 px under it.
    expect(was.top - y).toBeLessThan(80);
    expect(at.top - (was.top + short.height)).toBeGreaterThan(100);
  });

  it('stands there wherever on the tree the first ball was hung, and does not follow it', () => {
    const places = [[120, 150], [200, 250], [280, 330], [60, 380], [195, 130]].map(([x, y]) => teachFoot(x!, y!, 11.2, rem, short, room, [top, zoom]));
    for (const at of places) expect(at).toEqual(places[0]);
    expect(places[0]).not.toBeNull();
  });

  it('is the place of the armed word: the same row and the same middle for a word of the same size', () => {
    const [x, y, r] = [200, 250, 11.2];
    const armed = wordFoot(x, y, r, rem, markerPlace(x, y, r, rem, BAR, [top, zoom], room), BAR, short, room, [top, zoom]);
    expect(teachFoot(x, y, r, rem, short, room, [top, zoom])).toEqual(armed);
  });

  it('gives way only to the ring of the ball itself, where that hangs so low: there it stands by the ring as before', () => {
    const r = 11.2;
    const footTop = room.bottom - WORD_FOOT_REM * rem - short.height;
    const gap = TAG_GAP_REM * rem;
    expect(teachFoot(165, footTop - gap - r + 1, r, rem, short, room, [top, zoom])).toBeNull();
    expect(teachFoot(165, footTop - gap - r - 1, r, rem, short, room, [top, zoom])).not.toBeNull();
    expect(teachFoot(165, footTop + 12, r, rem, short, room, [top, zoom])).toBeNull();
    // As low, but beside the line (in the zoom pill's column): the foot holds it.
    expect(teachFoot(360, footTop + 12, r, rem, short, room, [top, zoom])).not.toBeNull();
  });

  it('is not turned away by a bar: the bar is away while the line stands', () => {
    // A ball whose bar, were it shown, would be turned under it and reach the foot: the armed word gives way there.
    const footTop = room.bottom - WORD_FOOT_REM * rem - short.height;
    const y = footTop - 80;
    const turned = { under: true, barY: footTop - BAR.height + 2, tagY: footTop + 40, barX: 165 };
    expect(wordFoot(165, y, 11.2, rem, turned, BAR, short, room, [top, zoom])).toBeNull();
    expect(teachFoot(165, y, 11.2, rem, short, room, [top, zoom])).not.toBeNull();
  });

  it('gives way where the foot does not hold it whole', () => {
    const narrow: Box = { left: 0, top: 0, right: 320, bottom: 462 };
    const pill: Box = { left: 262, top: 315, right: 308, bottom: 450 };
    expect(teachFoot(100, 100, 9, rem, short, narrow, [pill])).toBeNull();
    const low: Box = { left: 0, top: 0, right: 390, bottom: 40 };
    expect(teachFoot(100, 10, 9, rem, short, low, [])).toBeNull();
  });
});

describe('which form of the line a sheet takes', () => {
  it('the long form may fit the picture and not the foot beside the zoom pill: then the short form is taken', () => {
    // A wider phone in round numbers: the picture holds the long line, the row beside the pill does not.
    const wide: Box = { left: 0, top: 0, right: 430, bottom: 500 };
    const pill: Box = { left: 356, top: 350, right: 406, bottom: 488 };
    expect(wordFits(long.width, wide, rem)).toBe(true);
    expect(footRow(rem, long, wide, [pill])).toBeNull();
    expect(footRow(rem, short, wide, [pill])).not.toBeNull();
    expect(teachFoot(200, 250, 11.2, rem, short, wide, [pill])).not.toBeNull();
  });

  it('footRow is the row wordFoot stands in: head a rem over the foot, middle of what the controls leave', () => {
    expect(footRow(rem, short, room, [top, zoom])).toEqual({ mid: 165, top: 462 - 16 - 26 });
    expect(footRow(rem, short, room, [top])).toEqual({ mid: 195, top: 462 - 16 - 26 });
    // A control at the left of the row takes from the left.
    expect(footRow(rem, { width: 200, height: 26 }, room, [{ left: 8, top: 400, right: 60, bottom: 450 }, zoom])).toEqual({ mid: 195, top: 420 });
  });

  it('the page asks the foot on a sheet only, and keeps the rows of (1466) and (1520) as they were', () => {
    expect(draw).toContain("if (layout.layout === 'sheet' && footRow(rem, { width: word.offsetWidth, height: word.offsetHeight }, room, controlBoxes()) === null) word.textContent = coarse ? copy.added.pressHungTouchShort : copy.added.pressHungShort;");
    expect(draw).toContain("const low = layout.layout === 'sheet' ? teachFoot(p.x, p.y, r, rem, wordSize, room, controlBoxes()) : null;");
    expect(draw).toContain('word.style.left = `${(low ?? at).x}px`;');
    expect(draw).toContain('word.style.top = `${(low ?? at).top}px`;');
    expect(draw.split('teachFoot(').length).toBe(2);
    // Beside a panel, in a low window and by mouse on a wide page: by the ring, as before.
    expect(draw).toContain('const at = wordPlace(p.x, p.y, r, rem, { ...where, tagY: where.tagY + wordDrop }, barSize, wordSize, room, controlBoxes());');
    expect(draw).toContain('if (!wordFits(word.offsetWidth, room, rem)) word.textContent = coarse ? copy.added.pressHungTouchShort : copy.added.pressHungShort;');
  });

  it('no clock: the line stands until the next hang or a press, as before, and comes once a visit', () => {
    expect(teachNext(null, false, true, 7)).toEqual({ teachAt: 7, taught: true });
    expect(teachNext(7, true, true, 7)).toEqual({ teachAt: 7, taught: true });
    expect(teachNext(7, true, true, 9)).toEqual({ teachAt: null, taught: true });
    expect(teachNext(7, true, false, 7)).toEqual({ teachAt: null, taught: true });
    expect(draw).not.toContain('setTimeout');
  });

  it('never in the film: the film has no sheet word of this kind (the bar is never away there)', () => {
    expect(mount).toContain("const away = barAway(just !== null, just !== null && keyHung === just, keys, !!host.film);");
    expect(draw).toContain("teachAt === o.at && marker.hasAttribute('data-bare')");
  });
});

// Ruling (1643), 1. A phone held on its side, 844 by 390, by touch, as measured on 5d169af3: the panel ends at 329 px,
// the picture's free box begins at 228 px, the line is 278.2 px wide, and a first ball hung on the outer left boughs
// stands at 455.9, 247.3. The line stood from 316.84: 12.16 px under the panel, its first letter cut.
describe('the room of the word by the ring beside a panel', () => {
  const rem14 = 14;
  const line = { width: 278.2, height: 24 };
  const PANEL_RIGHT = 329;
  const FREE_LEFT = 228;
  const ball = { x: 455.9, y: 247.3, r: 9.8 };
  const placeOf = (x: number, y: number, r: number) => ({ under: false, barX: x, barY: y - r - 4, tagY: y + r + 4 });
  const roomFrom = (left: number): Box => ({ left, top: 0, right: 844, bottom: 390 });
  const stand = (x: number, left: number) => wordPlace(x, ball.y, ball.r, rem14, placeOf(x, ball.y, ball.r), { height: 0 }, line, roomFrom(left));

  it('begins at the panel\'s drawn right edge where the free box begins under the panel, and nowhere else', () => {
    expect(wordRoomLeft(FREE_LEFT, PANEL_RIGHT)).toBe(PANEL_RIGHT);
    // A wide page: the free box begins right of the panel, and speaks as before.
    expect(wordRoomLeft(520, 492)).toBe(520);
    // No panel at the left of the picture (a sheet, photo mode, the film): the free box alone.
    expect(wordRoomLeft(FREE_LEFT, null)).toBe(FREE_LEFT);
    expect(wordRoomLeft(FREE_LEFT, Number.NaN)).toBe(FREE_LEFT);
  });

  it('the line stood under the panel in the old room and stands whole beside it in the new, with its edge', () => {
    const was = stand(ball.x, FREE_LEFT);
    expect(was.x - line.width / 2).toBeCloseTo(316.8, 1);
    expect(was.x - line.width / 2).toBeLessThan(PANEL_RIGHT);
    const is = stand(ball.x, wordRoomLeft(FREE_LEFT, PANEL_RIGHT));
    expect(is.x - line.width / 2).toBeCloseTo(PANEL_RIGHT + WORD_EDGE_REM * rem14, 6);
    expect(is.top).toBe(was.top);
    // A ball further right keeps its line dead under it, as before.
    expect(stand(600, wordRoomLeft(FREE_LEFT, PANEL_RIGHT))).toEqual(stand(600, FREE_LEFT));
    expect(stand(600, FREE_LEFT).x).toBe(600);
  });

  it('the page makes that room for both words, from the panel as drawn, not on a sheet and not in the film', () => {
    expect(draw.split('const room = wordRoom();').length).toBe(3);
    expect(draw).not.toContain('left: free.left * w.width');
    expect(mount).toContain("const panel = host.film || layout.layout === 'sheet' ? null : $('#panel').getBoundingClientRect();");
    expect(mount).toContain('return { left: wordRoomLeft(left, panel && panel.width > 0 && panel.left <= left ? panel.right : null), top: 0, right: free.right * w.width, bottom: barRoom().bottom };');
  });
});

// Ruling (1651), 2. At 844 by 390 by touch, the view nearer (2.0x), a ball chosen at 398.27 across had its name
// ("Mercury  Red, mirror finish") with its round left end and the first stroke of its M under the panel, whose right
// edge is drawn at 329: the name's middle was the ball's and nothing kept it in the picture.
describe('the name of a chosen ornament beside a panel', () => {
  const rem14 = 14;
  const edge = WORD_EDGE_REM * rem14;
  const PANEL_RIGHT = 329;
  const room = { left: wordRoomLeft(228, PANEL_RIGHT), right: 830 };
  const NAME = 170;

  it('stands whole beside the panel with the word\'s own edge, moved by as little as that takes', () => {
    // As it stood, with a name 170 px wide (a round number, not measured): its left end under the panel.
    expect(398.27 - NAME / 2).toBeLessThan(PANEL_RIGHT);
    const mid = nameMid(398.27, NAME, room, rem14);
    expect(mid - NAME / 2).toBeCloseTo(PANEL_RIGHT + edge, 6);
    // A ball whose name is clear of the panel keeps it dead under itself, to the pixel.
    expect(nameMid(PANEL_RIGHT + edge + NAME / 2, NAME, room, rem14)).toBe(PANEL_RIGHT + edge + NAME / 2);
    expect(nameMid(600, NAME, room, rem14)).toBe(600);
    // The same at the room's right side.
    expect(nameMid(820, NAME, room, rem14) + NAME / 2).toBeCloseTo(room.right - edge, 6);
  });

  it('stays under its ornament where the room cannot hold it whole, or where it has no width (a sheet draws no name)', () => {
    expect(nameMid(340, NAME, { left: 329, right: 329 + NAME + 2 * edge - 1 }, rem14)).toBe(340);
    expect(nameMid(340, NAME, { left: 329, right: 329 + NAME + 2 * edge }, rem14)).toBe(329 + edge + NAME / 2);
    expect(nameMid(340, 0, room, rem14)).toBe(340);
    expect(nameMid(340, Number.NaN, room, rem14)).toBe(340);
  });

  it('the page moves a visitor\'s name only: the film\'s name stays on its ornament\'s middle, so no film frame changes', () => {
    // The place every name is given first, the film's as the visitor's: the ornament's middle.
    const plain = 'tag.style.left = `${p.x}px`;';
    expect(draw.split(plain).length).toBe(2);
    // The one call of the rule, and it is not made in the film.
    const cure = 'if (!host.film) tag.style.left = `${nameMid(p.x, nameWide(tag, `${o.design}|${o.colour}|${o.finish}`), nameRoom(), rem)}px`;';
    expect(draw.split(cure).length).toBe(2);
    expect(draw.split('nameMid(').length).toBe(2);
    expect(draw.indexOf(cure)).toBeGreaterThan(draw.indexOf(plain));
    // No other row of the page sets the name's place across.
    expect(mount.split('tag.style.left').length).toBe(3);
    // The room is the word's own, read again only when the window, the layout, the rem or what the page shows changes.
    expect(mount).toContain('nameRoomBox = wordRoom();');
    expect(mount).toContain('const key = `${window.innerWidth}|${window.innerHeight}|${app.dataset.layout}|${layout.remPx}|${app.dataset.state}|${app.dataset.ui}|${app.dataset.held}|${aboveAt}`;');
    // The name's width is read once for a name, a rem and a layout, not on every frame.
    expect(mount).toContain('const key = `${name}|${layout.remPx}|${layout.layout}`;');
  });
});
