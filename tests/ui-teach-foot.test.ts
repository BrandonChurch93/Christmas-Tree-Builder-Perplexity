// The line that teaches the press ("Tap an ornament to move or remove it") stood under the ring of the first ball
// hung. On a phone that is across the fir, for as long as the ball stays chosen (56 s and more, as the rooms builder
// saw it). Decision (1574), 4.d: on a sheet it stands at the foot of the picture, in the place the hint left when the
// ball was hung and where the armed word stands, clear of the fir; it stands still and no clock takes it away.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { teachNext } from '../src/ui/first';
import { BAR_GAP_REM, CLEAR_REM, footRow, lineOverName, markerPlace, nameMid, namePlace, TAG_GAP_REM, teachFoot, WORD_EDGE_REM, WORD_FOOT_REM, wordFits, wordFoot, wordPlace, wordPlaceBare, wordRoomLeft, type Box } from '../src/ui/marker';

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
    expect(draw).toContain('const at = wordPlaceBare(p.x, p.y, r, rem, where, wordSize, room, controlBoxes(), wordDrop);');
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
    const plainTop = 'tag.style.top = `${where.tagY}px`;';
    expect(draw.split(plainTop).length).toBe(2);
    // The one call of the rule (ruling (1656), 4: namePlace, where nameMid was called), and it is not made in the film.
    const cure = "const nameAt = host.film ? null : namePlace(p.x, p.y, r, rem, where, barSize, nameSize(tag, `${o.design}|${o.colour}|${o.finish}`), nameRoom(), controlBoxes(), marker.hasAttribute('data-bare'));";
    expect(draw.split(cure).length).toBe(2);
    expect(draw.split('namePlace(').length).toBe(2);
    expect(mount).not.toContain('nameMid(');
    expect(draw.indexOf(cure)).toBeGreaterThan(draw.indexOf(plain));
    expect(draw.indexOf(cure)).toBeGreaterThan(draw.indexOf(plainTop));
    // Only under that call's answer, which the film never has, is the name's place set again.
    const moved = draw.slice(draw.indexOf(cure) + cure.length).trimStart();
    expect(moved.startsWith('if (nameAt !== null) {\n      tag.style.left = `${nameAt.x}px`;\n      tag.style.top = `${nameAt.top}px`;\n    }')).toBe(true);
    // No other row of the page sets the name's place, across or down.
    expect(mount.split('tag.style.left').length).toBe(3);
    expect(mount.split('tag.style.top').length).toBe(3);
    // The room is the word's own, read again only when the window, the layout, the rem or what the page shows changes.
    expect(mount).toContain('nameRoomBox = wordRoom();');
    expect(mount).toContain('const key = `${window.innerWidth}|${window.innerHeight}|${app.dataset.layout}|${layout.remPx}|${app.dataset.state}|${app.dataset.ui}|${app.dataset.held}|${aboveAt}`;');
    // The name's size is read once for a name, a rem and a layout, not on every frame.
    expect(mount).toContain('const key = `${name}|${layout.remPx}|${layout.layout}`;');
    expect(mount).toContain('nameBox = { width: tag.offsetWidth, height: tag.offsetHeight };');
  });
});

// Ruling (1656), 3 and 4. A phone held on its side, 844 by 390, by touch, the view nearer (2.0x), as measured on
// c1292e05: the panel ends at 329; the counts stand at 343 to 472.03 by 335.75 to 376 and the zoom buttons at 653.66 to
// 830 by 328.5 to 376; the name ("Mercury Red, mirror finish") is 167.27 by 24.02 px and the line 278.2 by 24.02 px.
// The ball chosen low at the right is DRAWN at 641.56, 348.52 with a ring of 13.26 px (the page's own number for it
// is 641.56, 350.57). Its name stood at 557.91 to 725.18 by 369.48 to 393.50: 3.50 px under the window's foot and
// 71.52 px across the zoom buttons. The bar's height, 48 px, is reckoned from where the line stood, not measured.
describe('the name of a chosen ornament, whole across and down', () => {
  const rem14 = 14;
  const edge = WORD_EDGE_REM * rem14;
  const NAME = { width: 167.27, height: 24.02 };
  const LINE = { width: 278.2, height: 24.02 };
  const BAR14 = { height: 48 };
  const room14: Box = { left: wordRoomLeft(228, 329), top: 0, right: 844, bottom: 390 };
  const counts: Box = { left: 343, top: 335.75, right: 472.03, bottom: 376 };
  const zoomRow: Box = { left: 653.66, top: 328.5, right: 830, bottom: 376 };
  const corner: Box[] = [
    { left: 475.66, top: 14, right: 574.41, bottom: 61.5 },
    { left: 583.16, top: 14, right: 678.5, bottom: 61.5 },
    { left: 687.25, top: 14, right: 830, bottom: 61.5 },
    counts,
    zoomRow,
    { left: 602.69, top: 61.25, right: 732.44, bottom: 89.25 },
    { left: 741.19, top: 61.25, right: 830, bottom: 89.25 },
    { left: 711.52, top: 94.5, right: 830, bottom: 108.14 },
  ];
  // The bar over the ball and the name under it, as the page places them where no control is in the bar's way.
  const placeOf = (x: number, y: number, r: number) => ({ under: false, barX: x, barY: y - r - BAR_GAP_REM * rem14, tagY: y + r + TAG_GAP_REM * rem14 });
  const box = (at: { x: number; top: number }, size: { width: number; height: number }): Box => ({ left: at.x - size.width / 2, top: at.top, right: at.x + size.width / 2, bottom: at.top + size.height });
  const whole = (b: Box): boolean => b.left >= room14.left + edge - 1e-9 && b.right <= room14.right - edge + 1e-9 && b.top >= room14.top + edge - 1e-9 && b.bottom <= room14.bottom - edge + 1e-9;
  const low = { x: 641.56, y: 348.52, r: 13.26 };
  const lineAsBefore2 = (b: { x: number; y: number; r: number }, place: { under: boolean; barX: number; barY: number; tagY: number }) => wordPlace(b.x, b.y, b.r, rem14, { ...place, tagY: place.tagY + drop }, BAR14, LINE, room14, corner);
  const lineAsBefore = (b: { x: number; y: number; r: number }, drop: number) => wordPlace(b.x, b.y, b.r, rem14, { ...placeOf(b.x, b.y, b.r), tagY: placeOf(b.x, b.y, b.r).tagY + drop }, BAR14, LINE, room14, corner);
  const drop = NAME.height + CLEAR_REM * rem14;

  it('the measured case: it stood under the window\'s foot and across the zoom buttons; it stands whole over the bar\'s place', () => {
    const place = placeOf(low.x, low.y, low.r);
    // As it stood on c1292e05: its head at the marker's place, its middle the ball's.
    const was = box({ x: nameMid(low.x, NAME.width, room14, rem14), top: place.tagY }, NAME);
    expect(was.top).toBeCloseTo(369.48, 2);
    expect(was.bottom - room14.bottom).toBeCloseTo(3.5, 1);
    expect(was.right - zoomRow.left).toBeCloseTo(71.53, 1);
    expect(meets(was, zoomRow)).toBe(true);
    const at = namePlace(low.x, low.y, low.r, rem14, place, BAR14, NAME, room14, corner);
    // Over the bar's place, by the name's gap; its middle still the ball's.
    expect(at.over).toBe(true);
    expect(at.x).toBe(low.x);
    expect(at.top).toBeCloseTo(place.barY - BAR14.height - TAG_GAP_REM * rem14 - NAME.height, 9);
    expect(at.top).toBeCloseTo(244.34, 2);
    const is = box(at, NAME);
    expect(whole(is)).toBe(true);
    for (const c of corner) expect(meets(is, c)).toBe(false);
    expect(is.left).toBeGreaterThan(329);
  });

  it('is where it was, to the pixel, where its place under the ball holds it whole and no control stands in its row', () => {
    // The first ball of the same sitting, drawn at 398.27, 282.52 with a ring of 10.67 px: beside the panel as on c1292e05.
    const [x, y, r] = [398.27, 282.52, 10.67];
    const at = namePlace(x, y, r, rem14, placeOf(x, y, r), BAR14, NAME, room14, corner);
    expect(at).toEqual({ x: nameMid(x, NAME.width, room14, rem14), top: placeOf(x, y, r).tagY, height: NAME.height, over: false });
    expect(at.x - NAME.width / 2).toBeCloseTo(329 + edge, 6);
    // A ball in the middle of the picture: dead under it.
    expect(namePlace(560, 200, 12, rem14, placeOf(560, 200, 12), BAR14, NAME, room14, corner)).toEqual({ x: 560, top: placeOf(560, 200, 12).tagY, height: NAME.height, over: false });
  });

  it('stands beside a corner control that is in its row, and over the bar\'s place where two leave it too little', () => {
    // A ball over the counts, its name's row across them: the name goes right of the counts, whole, clear of both.
    const [x, y, r] = [470, 300, 13.26];
    const place = placeOf(x, y, r);
    expect(meets(box({ x, top: place.tagY }, NAME), counts)).toBe(true);
    const at = namePlace(x, y, r, rem14, place, BAR14, NAME, room14, corner);
    expect(at.over).toBe(false);
    expect(at.top).toBe(place.tagY);
    expect(at.x - NAME.width / 2).toBeCloseTo(counts.right + edge, 6);
    for (const c of corner) expect(meets(box(at, NAME), c)).toBe(false);
    // A name 16 px longer has no room between the counts and the zoom buttons: over the bar's place, the ball's middle.
    const longer = { width: NAME.width + 16, height: NAME.height };
    const up = namePlace(x, y, r, rem14, place, BAR14, longer, room14, corner);
    expect(up.over).toBe(true);
    expect(up.x).toBe(x);
    expect(up.top).toBeCloseTo(place.barY - BAR14.height - TAG_GAP_REM * rem14 - longer.height, 9);
    for (const c of corner) expect(meets(box(up, longer), c)).toBe(false);
  });

  it('stays under its ornament where the room is too narrow for it or it has no size (a sheet draws no name)', () => {
    const place = placeOf(340, 200, 12);
    const narrow: Box = { left: 329, top: 0, right: 329 + NAME.width + 2 * edge - 1, bottom: 390 };
    expect(namePlace(340, 200, 12, rem14, place, BAR14, NAME, narrow, corner)).toEqual({ x: 340, top: place.tagY, height: NAME.height, over: false });
    expect(namePlace(340, 200, 12, rem14, place, BAR14, { width: 0, height: 0 }, room14, corner)).toEqual({ x: 340, top: place.tagY, height: 0, over: false });
    expect(namePlace(340, 200, 12, rem14, place, BAR14, { width: Number.NaN, height: 24 }, room14, corner)).toEqual({ x: 340, top: place.tagY, height: 0, over: false });
  });

  it('ruling (1711), 3 (5): with the bar away the name that goes over its ball keeps from the ring the gap the bar keeps, not the bar\'s place besides', () => {
    const place = placeOf(low.x, low.y, low.r);
    const ring = low.y - low.r;
    // The measured case with the bar there: the name over the bar, 66.9 px over the ring.
    const there = namePlace(low.x, low.y, low.r, rem14, place, BAR14, NAME, room14, corner);
    expect(ring - (there.top + NAME.height)).toBeCloseTo(66.9, 1);
    expect(namePlace(low.x, low.y, low.r, rem14, place, BAR14, NAME, room14, corner, false)).toEqual(there);
    // The bar away: the name where the bar would stand, by the bar's own gap from the ring. No new number.
    const bare = namePlace(low.x, low.y, low.r, rem14, place, BAR14, NAME, room14, corner, true);
    expect(bare.over).toBe(true);
    expect(bare.x).toBe(low.x);
    expect(bare.top + NAME.height).toBeCloseTo(place.barY, 9);
    expect(ring - (bare.top + NAME.height)).toBeCloseTo(BAR_GAP_REM * rem14, 9);
    expect(ring - (bare.top + NAME.height)).toBeCloseTo(11.2, 9);
    expect(bare.top).toBeCloseTo(300.04, 2);
    const is = box(bare, NAME);
    expect(whole(is)).toBe(true);
    for (const c of corner) expect(meets(is, c)).toBe(false);
    // The line that teaches the press shows only with the bar away: it stands over the name by its own gap, never on it.
    const up = lineOverName(low.x, low.y, rem14, lineAsBefore(low, drop), LINE, bare, room14, corner)!;
    expect(up).not.toBeNull();
    expect(bare.top - (up.top + LINE.height)).toBeCloseTo(CLEAR_REM * rem14, 9);
    expect(whole(box(up, LINE))).toBe(true);
    // Under a ball whose bar is over it the name is where it was, bar or no bar.
    const mid = { x: 560, y: 200, r: 12 };
    expect(namePlace(mid.x, mid.y, mid.r, rem14, placeOf(mid.x, mid.y, mid.r), BAR14, NAME, room14, corner, true)).toEqual(namePlace(mid.x, mid.y, mid.r, rem14, placeOf(mid.x, mid.y, mid.r), BAR14, NAME, room14, corner));
    // The page says so from the marker itself, the same word by which the bar is hidden and the line is shown.
    expect(draw).toContain("controlBoxes(), marker.hasAttribute('data-bare'));");
    expect(mount).toContain("marker.toggleAttribute('data-bare', away);");
  });

  it('ruling (1722), 4 (2): with the bar away and turned under the ball, the name stands where the bar would, not under its empty place', () => {
    // A ball high at the right, under the corner controls: the bar is turned under it (markerPlace's own answer).
    const high = { x: 700, y: 90, r: 13.26 };
    const turned = markerPlace(high.x, high.y, high.r, rem14, { width: 157, height: BAR14.height }, corner);
    expect(turned.under).toBe(true);
    const ring = high.y + high.r;
    // The bar there: the name under the bar, 66.9 px under the ring.
    const there = namePlace(high.x, high.y, high.r, rem14, turned, BAR14, NAME, room14, corner);
    expect(there.over).toBe(false);
    expect(there.top - ring).toBeCloseTo(66.9, 9);
    expect(there.top).toBeCloseTo(170.16, 9);
    // The bar away: the name's head where the bar's head would be, the bar's gap under the ring. No new number.
    const bare = namePlace(high.x, high.y, high.r, rem14, turned, BAR14, NAME, room14, corner, true);
    expect(bare.over).toBe(false);
    expect(bare.x).toBe(high.x);
    expect(bare.top).toBe(turned.barY);
    expect(bare.top - ring).toBeCloseTo(BAR_GAP_REM * rem14, 9);
    expect(bare.top - ring).toBeCloseTo(11.2, 9);
    expect(bare.top).toBeCloseTo(114.46, 9);
    expect(whole(box(bare, NAME))).toBe(true);
    for (const c of corner) expect(meets(box(bare, NAME), c)).toBe(false);
    // The line follows the name: under it by the name's height and its gap, not under the bar's empty place.
    const line = wordPlaceBare(high.x, high.y, high.r, rem14, turned, LINE, room14, corner, drop);
    expect(line.top - (bare.top + NAME.height)).toBeCloseTo(CLEAR_REM * rem14, 9);
    expect(lineAsBefore2(high, turned).top - line.top).toBeCloseTo(BAR14.height + TAG_GAP_REM * rem14, 9);
    // Where the name goes over the ring instead (no room under), it is over the ring by its own gap, as before.
    const foot = { x: 560, y: 352, r: 13.26 };
    const under = { under: true, barX: foot.x, barY: foot.y + foot.r + BAR_GAP_REM * rem14, tagY: foot.y + foot.r + BAR_GAP_REM * rem14 + BAR14.height + TAG_GAP_REM * rem14 };
    expect(namePlace(foot.x, foot.y, foot.r, rem14, under, BAR14, NAME, room14, [], true)).toEqual(namePlace(foot.x, foot.y, foot.r, rem14, under, BAR14, NAME, room14, []));
    expect(namePlace(foot.x, foot.y, foot.r, rem14, under, BAR14, NAME, room14, [], true).top).toBeCloseTo(foot.y - foot.r - TAG_GAP_REM * rem14 - NAME.height, 9);
  });

  it('ruling (1722), 4 (3): the line that alone goes over the ball stands where the bar would, by the bar\'s gap', () => {
    // 844 by 390: a ball whose name has room under it and whose line, under the name, has none. No control in the way.
    const b = { x: 563, y: 320, r: 13.26 };
    const place = placeOf(b.x, b.y, b.r);
    const name = namePlace(b.x, b.y, b.r, rem14, place, BAR14, NAME, room14, [], true);
    expect(name.over).toBe(false);
    expect(name.top).toBe(place.tagY);
    const ring = b.y - b.r;
    // As it stood: over the bar's empty place, 66.9 px over the ring.
    const was = wordPlace(b.x, b.y, b.r, rem14, { ...place, tagY: place.tagY + drop }, BAR14, LINE, room14, []);
    expect(ring - (was.top + LINE.height)).toBeCloseTo(66.9, 9);
    // Now: its foot where the bar's foot would be, 11.2 px over the ring.
    const at = wordPlaceBare(b.x, b.y, b.r, rem14, place, LINE, room14, [], drop);
    expect(at.x).toBe(b.x);
    expect(at.top + LINE.height).toBeCloseTo(place.barY, 9);
    expect(ring - (at.top + LINE.height)).toBeCloseTo(BAR_GAP_REM * rem14, 9);
    expect(ring - (at.top + LINE.height)).toBeCloseTo(11.2, 9);
    expect(whole(box(at, LINE))).toBe(true);
    // The name is under the ball, so the line keeps that place: it is not stood over a name (lineOverName).
    expect(lineOverName(b.x, b.y, rem14, at, LINE, name, room14, [])).toBeNull();
    // Where the line has room under the name it is where it was: the rule moves nothing that never lay beyond the bar.
    const mid = { x: 560, y: 200, r: 12 };
    expect(wordPlaceBare(mid.x, mid.y, mid.r, rem14, placeOf(mid.x, mid.y, mid.r), LINE, room14, corner, drop)).toEqual({ x: 560, top: placeOf(mid.x, mid.y, mid.r).tagY + drop });
    expect(wordPlaceBare(mid.x, mid.y, mid.r, rem14, placeOf(mid.x, mid.y, mid.r), LINE, room14, corner, drop)).toEqual(lineAsBefore(mid, drop));
    // A phone held upright, 390 by 844 (rem 16, a sheet: no name is drawn, the line by the ring only where the ball
    // is too low for the foot row): a ball at 195, 430 over a sheet whose head is at 462. The line stood 69.1 px over
    // the ring; it stands 12.8 px over it.
    const p = { x: 195, y: 430, r: 11.2 };
    const pl = { under: false, barX: p.x, barY: p.y - p.r - BAR_GAP_REM * rem, tagY: p.y + p.r + TAG_GAP_REM * rem };
    expect(teachFoot(p.x, p.y, p.r, rem, short, room, [top, zoom])).toBeNull();
    const before = wordPlace(p.x, p.y, p.r, rem, pl, BAR, short, room, [top, zoom]);
    const now = wordPlaceBare(p.x, p.y, p.r, rem, pl, short, room, [top, zoom]);
    expect(p.y - p.r - (before.top + short.height)).toBeCloseTo(BAR.height + TAG_GAP_REM * rem + BAR_GAP_REM * rem, 9);
    expect(p.y - p.r - (before.top + short.height)).toBeCloseTo(69.1, 9);
    expect(p.y - p.r - (now.top + short.height)).toBeCloseTo(BAR_GAP_REM * rem, 9);
    expect(p.y - p.r - (now.top + short.height)).toBeCloseTo(12.8, 9);
    // The page asks it so, and the armed word (the bar is there) keeps wordPlace.
    expect(draw).toContain('const at = wordPlaceBare(p.x, p.y, r, rem, where, wordSize, room, controlBoxes(), wordDrop);');
    expect(draw).toContain('const at = wordPlace(p.x, p.y, r, rem, where, barSize, wordSize, room, controlBoxes());');
    expect(draw.split('wordPlaceBare(').length).toBe(2);
  });

  it('the order of (1656), 3: the name nearest its ball; where both stand over it, the line over the name, never on it', () => {
    const place = placeOf(low.x, low.y, low.r);
    const name = namePlace(low.x, low.y, low.r, rem14, place, BAR14, NAME, room14, corner);
    // The line by its own rule goes over the bar's place too: the very place the name now has.
    const line = lineAsBefore(low, drop);
    expect(line.top).toBeCloseTo(name.top, 9);
    expect(meets(box(line, LINE), box(name, NAME))).toBe(true);
    const up = lineOverName(low.x, low.y, rem14, line, LINE, name, room14, corner)!;
    expect(up).not.toBeNull();
    const nameBox = box(name, NAME);
    const lineBox = box(up, LINE);
    expect(meets(lineBox, nameBox)).toBe(false);
    // The line over the name, the name over the bar's place, the bar's place over the ball.
    expect(lineBox.bottom).toBeLessThan(nameBox.top);
    expect(nameBox.bottom).toBeLessThan(place.barY - BAR14.height);
    // The same gap as under the ball, where the line stands under the name.
    expect(nameBox.top - lineBox.bottom).toBeCloseTo(CLEAR_REM * rem14, 9);
    const mid = { x: 560, y: 200, r: 12 };
    const under = namePlace(mid.x, mid.y, mid.r, rem14, placeOf(mid.x, mid.y, mid.r), BAR14, NAME, room14, corner);
    const lineUnder = lineAsBefore(mid, drop);
    expect(lineUnder.top - (under.top + NAME.height)).toBeCloseTo(CLEAR_REM * rem14, 9);
    // Both whole in the window, clear of the panel and of every corner control.
    for (const b of [nameBox, lineBox]) {
      expect(whole(b)).toBe(true);
      expect(b.left).toBeGreaterThan(329);
      for (const c of corner) expect(meets(b, c)).toBe(false);
    }
  });

  it('the line keeps its own place where the name is under the ball, or the line is', () => {
    // Both under the ball: no word of this rule.
    const mid = { x: 560, y: 200, r: 12 };
    const under = namePlace(mid.x, mid.y, mid.r, rem14, placeOf(mid.x, mid.y, mid.r), BAR14, NAME, room14, corner);
    expect(lineOverName(mid.x, mid.y, rem14, lineAsBefore(mid, drop), LINE, under, room14, corner)).toBeNull();
    // The name under the ball and the line over the bar's place (the first ball of the measured sitting): as before.
    const first = { x: 398.27, y: 282.52, r: 10.67 };
    const name = namePlace(first.x, first.y, first.r, rem14, placeOf(first.x, first.y, first.r), BAR14, NAME, room14, corner);
    const line = lineAsBefore(first, drop);
    expect(name.over).toBe(false);
    expect(line.top).toBeLessThan(first.y);
    expect(line.top).toBeCloseTo(180.93, 1);
    expect(lineOverName(first.x, first.y, rem14, line, LINE, name, room14, corner)).toBeNull();
    // The name over and the line under: the line is not moved.
    expect(lineOverName(low.x, low.y, rem14, { x: low.x, top: low.y + 40 }, LINE, { x: low.x, top: 244.34, height: NAME.height, over: true }, room14, corner)).toBeNull();
  });

  it('the page asks it once, under the line\'s own rows, never on a sheet\'s foot row and never in the film', () => {
    const ask = 'const up = low === null && nameAt !== null ? lineOverName(p.x, p.y, rem, at, wordSize, nameAt, room, controlBoxes()) : null;';
    expect(draw.split(ask).length).toBe(2);
    expect(draw.split('lineOverName(').length).toBe(2);
    expect(draw.indexOf(ask)).toBeGreaterThan(draw.indexOf('word.style.top = `${(low ?? at).top}px`;'));
    expect(draw.slice(draw.indexOf(ask) + ask.length).trimStart().startsWith('if (up !== null) {\n        word.style.left = `${up.x}px`;\n        word.style.top = `${up.top}px`;\n      }')).toBe(true);
  });
});
