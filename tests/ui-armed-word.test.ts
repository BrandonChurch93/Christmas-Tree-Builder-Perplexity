// The word of an armed Move or Copy stands under the ring (decision (1423), 5). In the hint at the foot its words lay
// across the very ball that was to be moved, where that ball hung low (a picture, 844 by 390, Dec 18), and on the
// sheet there was no word at all. Under the ring, in the name's place, it is where the eye is and clear of the ring.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { armedWordAt } from '../src/ui/first';
import { markerPlace, TAG_GAP_REM, WORD_EDGE_REM, WORD_FOOT_REM, wordFoot, wordPlace, type Box } from '../src/ui/marker';

const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');

const REM = 16;
const BAR = { width: 157, height: 47.5 };
const WORD = { width: 230, height: 24 };
const meets = (a: Box, b: Box): boolean => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const boxOf = (at: { x: number; top: number }): Box => ({ left: at.x - WORD.width / 2, top: at.top, right: at.x + WORD.width / 2, bottom: at.top + WORD.height });
const ringOf = (x: number, y: number, r: number): Box => ({ left: x - r, top: y - r, right: x + r, bottom: y + r });

describe('where the armed word stands', () => {
  it('is under the ring where a ring is drawn, and in the hint where none is, where the keys hold the hint, and in the film', () => {
    expect(armedWordAt(false, true, false, false)).toBe(null);
    expect(armedWordAt(true, true, false, false)).toBe('ring');
    expect(armedWordAt(true, false, false, false)).toBe('hint');
    expect(armedWordAt(true, true, true, false)).toBe('hint');
    expect(armedWordAt(true, true, false, true)).toBe('hint');
  });

  it('takes the name\'s place: under the ring, its middle the ornament\'s, and never on the ring', () => {
    // The ball of the picture: 844 by 390, at 549, 295, the panel to x 330.
    const room: Box = { left: 330, top: 0, right: 844, bottom: 390 };
    const r = 11.2;
    const place = markerPlace(549, 295, r, REM, BAR, [], room);
    const at = wordPlace(549, 295, r, REM, place, BAR, WORD, room);
    expect(at.x).toBe(549);
    expect(at.top).toBe(place.tagY);
    expect(at.top).toBeCloseTo(295 + r + TAG_GAP_REM * REM, 6);
    expect(meets(boxOf(at), ringOf(549, 295, r))).toBe(false);
  });

  it('is kept whole in the room: moved sideways by as little as that takes', () => {
    const room: Box = { left: 0, top: 0, right: 390, bottom: 520 };
    const edge = WORD_EDGE_REM * REM;
    const place = (x: number): ReturnType<typeof markerPlace> => markerPlace(x, 300, 10, REM, BAR, [], room);
    const left = wordPlace(30, 300, 10, REM, place(30), BAR, WORD, room);
    expect(left.x - WORD.width / 2).toBeCloseTo(edge, 6);
    const right = wordPlace(380, 300, 10, REM, place(380), BAR, WORD, room);
    expect(right.x + WORD.width / 2).toBeCloseTo(390 - edge, 6);
    // Sideways only: it is still under the ring, so it cannot lie on it.
    expect(meets(boxOf(left), ringOf(30, 300, 10))).toBe(false);
    expect(meets(boxOf(right), ringOf(380, 300, 10))).toBe(false);
    // A room narrower than the word: its middle is the room's.
    const narrow: Box = { left: 0, top: 0, right: 200, bottom: 520 };
    expect(wordPlace(30, 300, 10, REM, place(30), BAR, WORD, narrow).x).toBe(100);
  });

  it('does not go under the foot of the room, where a sheet or the window\'s edge would cover it: it stands over the bar there', () => {
    // A phone: the sheet's head at 520. A ball just over it.
    const room: Box = { left: 0, top: 0, right: 390, bottom: 520 };
    const r = 10;
    const place = markerPlace(200, 500, r, REM, BAR, [], room);
    expect(place.under).toBe(false);
    const at = wordPlace(200, 500, r, REM, place, BAR, WORD, room);
    const box = boxOf(at);
    expect(box.bottom).toBeLessThanOrEqual(place.barY - BAR.height);
    expect(box.bottom).toBeCloseTo(place.barY - BAR.height - TAG_GAP_REM * REM, 6);
    expect(meets(box, ringOf(200, 500, r))).toBe(false);
    // The last place under the ring that is whole in the room is still taken.
    const y = 520 - WORD_EDGE_REM * REM - WORD.height - TAG_GAP_REM * REM - r;
    const low = markerPlace(200, y, r, REM, BAR, [], room);
    expect(wordPlace(200, y, r, REM, low, BAR, WORD, room).top).toBe(low.tagY);
  });

  it('stands over the ring where the bar is turned under it and there is no room below', () => {
    const room: Box = { left: 0, top: 0, right: 390, bottom: 200 };
    const r = 10;
    const control: Box = { left: 0, top: 0, right: 390, bottom: 60 };
    const place = markerPlace(200, 120, r, REM, BAR, [control]);
    expect(place.under).toBe(true);
    const at = wordPlace(200, 120, r, REM, place, BAR, WORD, room);
    expect(at.top + WORD.height).toBeCloseTo(120 - r - TAG_GAP_REM * REM, 6);
  });

  it('stays in the room when the ornament is turned or zoomed out of the window: the word is never lost with the ring', () => {
    const room: Box = { left: 0, top: 0, right: 390, bottom: 520 };
    const edge = WORD_EDGE_REM * REM;
    for (const [x, y] of [[-300, -200], [200, -400], [900, 250], [200, 1400], [-50, 900]] as const) {
      const at = wordPlace(x, y, 10, REM, markerPlace(x, y, 10, REM, BAR, [], room), BAR, WORD, room);
      const box = boxOf(at);
      expect(box.left).toBeGreaterThanOrEqual(edge - 1e-6);
      expect(box.right).toBeLessThanOrEqual(390 - edge + 1e-6);
      expect(box.top).toBeGreaterThanOrEqual(edge - 1e-6);
      expect(box.bottom).toBeLessThanOrEqual(520 - edge + 1e-6);
    }
  });

  it('goes to the nearer side of a control that stands in its row, where that side holds it whole', () => {
    // The sheet's zoom pill, upright at the right edge.
    const room: Box = { left: 0, top: 0, right: 390, bottom: 520 };
    const pill: Box = { left: 334, top: 360, right: 378, bottom: 508 };
    const r = 10;
    const place = markerPlace(300, 400, r, REM, BAR, [], room);
    const at = wordPlace(300, 400, r, REM, place, BAR, WORD, room, [pill]);
    expect(meets(boxOf(at), pill)).toBe(false);
    expect(at.x + WORD.width / 2).toBeCloseTo(pill.left - WORD_EDGE_REM * REM, 6);
    // A control that is not in the word's row moves nothing.
    const high: Box = { left: 334, top: 20, right: 378, bottom: 64 };
    expect(wordPlace(300, 400, r, REM, place, BAR, WORD, room, [high]).x).toBe(wordPlace(300, 400, r, REM, place, BAR, WORD, room).x);
  });

  it('stands over the bar where two controls in its row leave it too little between them', () => {
    // As measured at 844 by 390 on a low ball (head bfa6690c): the counts' pill at the left and the zoom pill at the
    // right of the word's row, 183.2 px between them, and a word 183 px wide that wants 7 px at each side.
    const rem = 14;
    const word = { width: 183, height: 24 };
    const stats: Box = { left: 344.5, top: 336, right: 470.5, bottom: 376 };
    const zoom: Box = { left: 653.7, top: 328.5, right: 830, bottom: 376 };
    const win: Box = { left: 0, top: 0, right: 844, bottom: 390 };
    const room: Box = { left: 228, top: 0, right: 844, bottom: 390 };
    const x = 548.5;
    const y = 295.3;
    const r = 9.8;
    const place = markerPlace(x, y, r, rem, BAR, [stats, zoom], win);
    const at = wordPlace(x, y, r, rem, place, BAR, word, room, [stats, zoom]);
    const box: Box = { left: at.x - word.width / 2, top: at.top, right: at.x + word.width / 2, bottom: at.top + word.height };
    expect(meets(box, stats)).toBe(false);
    expect(meets(box, zoom)).toBe(false);
    expect(meets(box, ringOf(x, y, r))).toBe(false);
    // Over the bar, a gap above it, its middle the ball's.
    expect(place.under).toBe(false);
    expect(box.bottom).toBeCloseTo(place.barY - BAR.height - TAG_GAP_REM * rem, 6);
    expect(at.x).toBeCloseTo(x, 6);
    // With the zoom pill away the counts' pill alone moves it sideways, in its own row.
    const beside = wordPlace(x, y, r, rem, place, BAR, word, room, [stats]);
    expect(beside.top).toBeCloseTo(place.tagY, 6);
    expect(beside.x - word.width / 2).toBeCloseTo(stats.right + WORD_EDGE_REM * rem, 6);
  });
});

describe('the armed word on a sheet (decisions (1499), 3 and (1505), 4)', () => {
  // A phone held upright, in round numbers (not measured): 390 wide, the sheet's head at 462, the zoom pill standing
  // on the sheet at the right, the word of an armed Move 210 by 24 px.
  const rem = 16;
  const word = { width: 210, height: 24 };
  const room: Box = { left: 0, top: 0, right: 390, bottom: 462 };
  const zoom: Box = { left: 330, top: 315, right: 376, bottom: 450 };
  const top: Box = { left: 12, top: 12, right: 378, bottom: 56 };
  const boxOf = (at: { x: number; top: number }): Box => ({ left: at.x - word.width / 2, top: at.top, right: at.x + word.width / 2, bottom: at.top + word.height });

  it('stands at the foot of the picture, a rem over the sheet, in the middle of what the zoom pill leaves', () => {
    const [x, y, r] = [200, 250, 9];
    const place = markerPlace(x, y, r, rem, BAR, [top, zoom], room);
    const at = wordFoot(x, y, r, rem, place, BAR, word, room, [top, zoom])!;
    expect(at).not.toBeNull();
    expect(at.top).toBe(room.bottom - WORD_FOOT_REM * rem - word.height);
    expect(at.x).toBe((room.left + zoom.left) / 2);
    const box = boxOf(at);
    expect(meets(box, zoom)).toBe(false);
    expect(box.left).toBeGreaterThanOrEqual(room.left + WORD_EDGE_REM * rem);
    expect(box.bottom).toBeLessThanOrEqual(room.bottom);
    // It is not where the name stands: the word under the ring lay at the ball's own height, across the boughs.
    const under = wordPlace(x, y, r, rem, place, BAR, word, room, [top, zoom]);
    expect(at.top - (under.top + word.height)).toBeGreaterThan(100);
  });

  it('stands there wherever on the tree the armed ball hangs, and does not follow it', () => {
    const places = [[120, 150], [200, 250], [280, 330], [60, 380]].map(([x, y]) => wordFoot(x!, y!, 9, rem, markerPlace(x!, y!, 9, rem, BAR, [top, zoom], room), BAR, word, room, [top, zoom]));
    for (const at of places) expect(at).toEqual(places[0]);
    expect(places[0]).not.toBeNull();
  });

  it('with no control in its row it stands in the middle of the room', () => {
    const at = wordFoot(200, 250, 9, rem, markerPlace(200, 250, 9, rem, BAR, [top], room), BAR, word, room, [top])!;
    expect(at.x).toBe(195);
  });

  it('gives way where the armed ball\'s ring comes nearer than the name\'s gap: the ring is not covered, the word stands by it as before', () => {
    const r = 9;
    const footTop = room.bottom - WORD_FOOT_REM * rem - word.height;
    const gap = TAG_GAP_REM * rem;
    // The ring's foot one pixel nearer than the gap: no place at the foot.
    const yNear = footTop - gap - r + 1;
    expect(wordFoot(165, yNear, r, rem, markerPlace(165, yNear, r, rem, BAR, [top, zoom], room), BAR, word, room, [top, zoom])).toBeNull();
    // And one pixel farther: the foot holds it.
    const yFar = footTop - gap - r - 1;
    expect(wordFoot(165, yFar, r, rem, markerPlace(165, yFar, r, rem, BAR, [top, zoom], room), BAR, word, room, [top, zoom])).not.toBeNull();
    // A ring on the word itself.
    expect(wordFoot(165, footTop + 12, r, rem, markerPlace(165, footTop + 12, r, rem, BAR, [top, zoom], room), BAR, word, room, [top, zoom])).toBeNull();
    // A ball as low, but beside the word (under the zoom pill's column): the foot holds it.
    expect(wordFoot(350, footTop + 12, r, rem, { under: false, barY: 300, tagY: footTop + 30, barX: 250 }, BAR, word, room, [top, zoom])).not.toBeNull();
  });

  it('gives way to the bar of the armed ball where that is turned under it and reaches the foot', () => {
    const footTop = room.bottom - WORD_FOOT_REM * rem - word.height;
    const turned = { under: true, barY: footTop - BAR.height + 2, tagY: footTop + 40, barX: 165 };
    expect(wordFoot(165, footTop - 80, 9, rem, turned, BAR, word, room, [top, zoom])).toBeNull();
    const clear = { under: true, barY: footTop - BAR.height - TAG_GAP_REM * rem - 1, tagY: footTop + 40, barX: 165 };
    expect(wordFoot(165, footTop - 80, 9, rem, clear, BAR, word, room, [top, zoom])).not.toBeNull();
  });

  it('gives way where the foot does not hold it whole', () => {
    const place = markerPlace(100, 100, 9, rem, BAR, [], room);
    // Too little between the room's left and the zoom pill.
    const narrow: Box = { left: 0, top: 0, right: 250, bottom: 462 };
    const pill: Box = { left: 200, top: 315, right: 246, bottom: 450 };
    expect(wordFoot(100, 100, 9, rem, place, BAR, word, narrow, [pill])).toBeNull();
    // A room lower than the word and its rem.
    const low: Box = { left: 0, top: 0, right: 390, bottom: 40 };
    expect(wordFoot(100, 10, 9, rem, place, BAR, word, low, [])).toBeNull();
  });

  it('is asked on a sheet only: beside a panel and in a low window the word stands by the ring as it did', () => {
    expect(mount).toContain("const foot = layout.layout === 'sheet' ? wordFoot(p.x, p.y, r, rem, where, barSize, wordSize, room, controlBoxes()) : null;");
    expect(mount).toContain('word.style.left = `${(foot ?? at).x}px`;');
    expect(mount).toContain('word.style.top = `${(foot ?? at).top}px`;');
    expect(mount.split('wordFoot(').length).toBe(2);
  });
});

describe('the armed word on the page', () => {
  it('has an element of its own in the marker, not shown until it is called: the name\'s tag holds the name and nothing else', () => {
    expect(mount).toContain('<div class="mk-tag"></div><div class="mk-word" hidden></div></div>');
    expect(mount.split('tag.innerHTML = ').length).toBe(2);
    expect(mount).not.toMatch(/tag\.textContent\s*=/);
  });

  it('is written where the ring is drawn, never in the film and not while the keys hold the hint, and the hint gives way', () => {
    expect(mount).toContain("const says = armedWordAt(armed !== null, true, keysOn(), !!host.film) === 'ring' ? armedWords() : null;");
    expect(mount).toContain("const at = wordPlace(p.x, p.y, r, rem, where, barSize, wordSize, room, controlBoxes());");
    expect(mount).toContain("$('#hint').toggleAttribute('data-ring', true);");
    expect(css).toContain('#hint[data-ring]{visibility:hidden}');
  });

  it('goes back to the hint when no ring is drawn, when nothing is armed any more and when the keys take the hint', () => {
    const away = mount.slice(mount.indexOf('function wordAway(): void {'), mount.indexOf('function wordAway(): void {') + 220);
    expect(away).toContain("$('.mk-word').hidden = true;");
    expect(away).toContain("$('#hint').removeAttribute('data-ring');");
    expect(mount).toMatch(/marker\.hidden = true;\n\s+\/\/ No ring is drawn: an armed word goes back to the hint\.\n\s+wordAway\(\);/);
    // Decision (1466), 4: the line that teaches the press stands in the same element under the first ball hung;
    // while it stands the drawing of the bars leaves it (tests/ui-bar-away.test.ts). With none, as before.
    expect(mount).toContain("if (armedWordAt(armed !== null, true, keys, !!host.film) !== 'ring' && teachAt === null) wordAway();");
    expect(mount).toContain('if (says === null) wordAway();');
  });

  it('says the same words the hint would say, from one place', () => {
    expect(mount).toContain('const waits = armedWords();');
    expect(mount).toContain("return armed?.kind === 'move' ? (coarse ? copy.added.moveArmedTouch : copy.added.moveArmed) : armed ? (coarse ? copy.added.copyArmedTouch : copy.added.copyArmed) : null;");
  });

  it('wears the name\'s dress, in every layout, the sheet too, where the name itself is not drawn', () => {
    const dress = (sel: string): string => css.slice(css.indexOf(`${sel}{`) + sel.length, css.indexOf('}', css.indexOf(`${sel}{`)) + 1);
    expect(css).toContain('#marker .mk-word{');
    expect(dress('#marker .mk-word')).toBe(dress('#marker .mk-tag'));
    expect(css).toContain('[data-layout="sheet"] #marker .mk-tag{display:none}');
    expect(css).not.toMatch(/\[data-layout="sheet"\][^{]*\.mk-word[^{]*\{[^}]*display:none/);
  });

  it('eats no tap (decision (1499), 2): the interface takes no pointer but where a row gives it back, and no such row names the word', () => {
    // A tap or a click on the word lands on the bough under it, and the armed Move puts the ball there.
    expect(css).toMatch(/(^|\})\s*#app\{pointer-events:none\}/m);
    const live = [...css.matchAll(/([^{}]+)\{[^{}]*pointer-events:auto[^{}]*\}/g)].flatMap((m) => m[1]!.split(',').map((x) => x.trim()));
    expect(live).toContain('#marker .mk-bar');
    for (const sel of live) {
      expect(sel).not.toMatch(/\.mk-word|\.mk-tag/);
      expect(sel).not.toMatch(/#marker$/);
      expect(sel).not.toMatch(/#marker\s*(>\s*)?(\*|div|span)$/);
    }
  });
  it('has no row of its own under the film: there it is never called', () => {
    expect(css).not.toMatch(/#app\.film[^{]*\.mk-word/);
    expect(css).not.toMatch(/#app\.film[^{]*#hint\[data-(ring|hang)\]/);
  });
});
