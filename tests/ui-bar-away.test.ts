// Decision (1466), 3 to 5, which changes (1413) by one clause. The bar of three stood over a ball just hung, on
// the branches where the next ball of a row goes (390 by 844: 158 by 48 px, 12.8 px above the ring), and took the
// next tap: Move, Duplicate or Remove was pressed where a branch was meant, and Remove took off the ball just hung.
// Now a ball just hung by the pointer keeps its ring and its name, and its bar shows when the ball itself is
// pressed. By keys nothing changes. The press is taught once a visit, in one line under the first such ball.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { copy } from '../src/ui/copy';
import { barAway, justHung, teachNext } from '../src/ui/first';
import { wordFits } from '../src/ui/marker';

// The sheet without its comments: a comment before a row is no part of the row's selector.
const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
const body = (from: string, to = '\n  }\n'): string => {
  const a = mount.indexOf(from);
  expect(a).toBeGreaterThan(-1);
  return mount.slice(a, mount.indexOf(to, a));
};
/** Every declaration block of the sheet whose selector list holds `sel` whole. */
const rules = (sel: string): string[] => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1]!.split(',').some((s) => s.trim() === sel)).map((m) => m[2]!);

describe('whether the bar of three is away from the selected ornament', () => {
  it('is away from a ball just hung by the pointer', () => {
    expect(barAway(true, false, false, false)).toBe(true);
  });
  it('shows on a ball that is not just hung: one pressed itself, or carried and dropped', () => {
    expect(barAway(false, false, false, false)).toBe(false);
  });
  it('shows as before on a ball hung by keys, and on one the keys have reached', () => {
    expect(barAway(true, true, false, false)).toBe(false);
    expect(barAway(true, false, true, false)).toBe(false);
    expect(barAway(true, true, true, false)).toBe(false);
  });
  it('is never away in the film', () => {
    for (const just of [true, false]) for (const byKeys of [true, false]) for (const keys of [true, false]) expect(barAway(just, byKeys, keys, true)).toBe(false);
  });
});

describe('a second tap inside the box where the bar stood (decision (1466), 4, first condition)', () => {
  // The page as the rows below draw it: what takes a tap at a point inside the bar's box over the selected ball.
  const takes = (away: boolean): 'a button of the bar' | 'the tree' => {
    const bare = rules('#marker[data-bare] .mk-bar').join(';');
    const off = away && /pointer-events:none/.test(bare) && /visibility:hidden/.test(bare);
    return off ? 'the tree' : 'a button of the bar';
  };
  it('after a hang by the pointer it is the tree\'s: no button is pressed, and the tap hangs the next ball', () => {
    // First tap: a ball is hung on 7 and selected; it is just hung.
    const just = justHung(7, 'Ornaments', 7);
    expect(just).toBe(7);
    expect(takes(barAway(just !== null, false, false, false))).toBe('the tree');
    // The tree's tap on a free branch hangs: the page asks the picture, and a free hang point goes to onPoint.
    const onTree = body('  function onTree(x: number, y: number)');
    expect(onTree).toContain('const at = host.pick?.(x, y) ?? null;');
    expect(onTree).toContain("return onPoint(at) !== 'idle';");
  });
  it('after a press on the ball itself the bar takes it, as before', () => {
    // A press of its own ends "just hung" (onPoint, the taken branch): the bar is back.
    expect(body('  function onPoint(at: number)')).toContain('      armed = null;\n      fresh = null;\n      selectHung(at);');
    expect(takes(barAway(justHung(null, 'Ornaments', 7) !== null, false, false, false))).toBe('a button of the bar');
  });
  it('no button of the bar is given the pointer back while its bar is away', () => {
    expect(rules('#marker[data-bare] .mk-bar')).toEqual(['visibility:hidden;pointer-events:none']);
    // A hidden bar hides its buttons; none is drawn or made live again under data-bare.
    expect(css).not.toMatch(/\[data-bare\][^{]*\.ib[^{]*\{/);
    expect(css).not.toMatch(/\[data-bare\][^{]*\{[^}]*(visibility:visible|pointer-events:auto)/);
  });
  it('the name under the ring takes no pointer', () => {
    const live = [...css.matchAll(/([^{}]+)\{[^{}]*pointer-events:auto[^{}]*\}/g)].map((m) => m[1]!).join(',');
    expect(live).toContain('#marker .mk-bar');
    expect(live).not.toContain('.mk-tag');
    expect(live).not.toContain('.mk-word');
  });
});

describe('the page keeps the rule', () => {
  const bars = body('  function drawBars(): void {', '  function drawMarker(): void {');
  it('marks the marker wherever the bars are drawn, from the ball just hung and from the keys', () => {
    expect(bars).toContain('    const just = justHung(fresh, v.step, v.selected);\n    if (keys && just !== null) keyHung = just;\n    const away = barAway(just !== null, just !== null && keyHung === just, keys, !!host.film);\n    marker.toggleAttribute(\'data-bare\', away);');
  });
  it('the keys that hold the picture are asked as the hint asks them', () => {
    expect(bars).toContain('    const keys = keysOn();');
    expect(bars.indexOf('const keys = keysOn();')).toBeLessThan(bars.indexOf('const away = barAway('));
  });
  it('has no row of its own in the film', () => {
    expect(css).not.toMatch(/#app\.film[^{]*data-bare/);
    expect(css).not.toMatch(/data-bare[^{]*\.film/);
  });
});

describe('the press is taught once a visit (decision (1466), 4, third condition)', () => {
  it('the line comes under the first ball hung with its bar away', () => {
    expect(teachNext(null, false, true, 7)).toEqual({ teachAt: 7, taught: true });
  });
  it('stands while that ball is selected with its bar away', () => {
    expect(teachNext(7, true, true, 7)).toEqual({ teachAt: 7, taught: true });
  });
  it('goes at the next hang, at a press on the ball, at another selection and at none, and never comes back', () => {
    expect(teachNext(7, true, true, 9)).toEqual({ teachAt: null, taught: true });
    expect(teachNext(7, true, false, 7)).toEqual({ teachAt: null, taught: true });
    expect(teachNext(7, true, false, null)).toEqual({ teachAt: null, taught: true });
    expect(teachNext(null, true, true, 9)).toEqual({ teachAt: null, taught: true });
  });
  it('does not come while the bar shows: by keys, on a ball pressed itself, in the film', () => {
    expect(teachNext(null, false, false, 7)).toEqual({ teachAt: null, taught: false });
    expect(teachNext(null, false, false, null)).toEqual({ teachAt: null, taught: false });
  });
  it('says the press in the words of the pointer in use, and names the change too (decision (1520), 2)', () => {
    expect(copy.added.pressHungTouch).toBe('Tap an ornament to change, move or remove it');
    expect(copy.added.pressHung).toBe('Click an ornament to change, move or remove it');
  });
  it('keeps the line as it stood for a window too narrow for the longer one, short enough for a narrow phone', () => {
    expect(copy.added.pressHungTouchShort).toBe('Tap an ornament to move or remove it');
    expect(copy.added.pressHungShort).toBe('Click an ornament to move or remove it');
    expect(copy.added.pressHungTouchShort.length).toBeLessThanOrEqual(copy.added.moveArmedTouch.length + 8);
    // The longer line differs from it by the one word, and by nothing else.
    expect(copy.added.pressHungTouch.replace('change, ', '')).toBe(copy.added.pressHungTouchShort);
    expect(copy.added.pressHung.replace('change, ', '')).toBe(copy.added.pressHungShort);
  });
  it('holds a word whole in the room with its edge on both sides, or says it does not fit', () => {
    // The rule (src/ui/marker.ts, wordFits): the room is at least the word and half a rem on each side.
    expect(wordFits(320, { left: 0, right: 336 }, 16)).toBe(true);
    expect(wordFits(320, { left: 0, right: 335.9 }, 16)).toBe(false);
    expect(wordFits(320, { left: 492, right: 1440 }, 16)).toBe(true);
    // RECKONED, not measured in a page: by the advances of public/fonts/Satoshi-500.woff2 at 12 px with the .08em
    // spacing, the pill's padding and border, the longer line by touch is 320.3 px wide and the shorter 265.7 px;
    // by mouse 328.9 px. So the longer one stands whole at 390 and at 360, and a 320 px window keeps the shorter.
    for (const [window, long] of [[390, true], [375, true], [360, true], [320, false]] as const) {
      expect(wordFits(320.3, { left: 0, right: window }, 16), `${window}`).toBe(long);
      expect(wordFits(265.7, { left: 0, right: window }, 16), `${window}, the shorter`).toBe(true);
    }
  });
  it('the page measures the longer line in its own type and falls to the shorter where it does not fit', () => {
    const draw = body('  function drawMarker(): void {');
    expect(draw).toContain('if (!wordFits(word.offsetWidth, room, rem)) word.textContent = coarse ? copy.added.pressHungTouchShort : copy.added.pressHungShort;');
    // Measured again when the room's width changes (a turned phone), and the size read after the fall.
    expect(draw).toContain('const key = `${teach}|${rem}|${layout.layout}|${Math.round(room.right - room.left)}`;');
    const fall = draw.indexOf('if (!wordFits(word.offsetWidth, room, rem))');
    expect(draw.indexOf('wordSize = { width: word.offsetWidth, height: word.offsetHeight };', fall)).toBeGreaterThan(fall);
    // No smaller type for it: the word's type is one row of the style sheet, and the page sets no size on it.
    expect(draw).not.toMatch(/word\.style\.(fontSize|font|letterSpacing|transform)/);
    // wordPlace keeps the word in the room by the same rule.
    expect(readFileSync(new URL('../src/ui/marker.ts', import.meta.url), 'utf8')).toContain('const fits = wordFits(word.width, room, rem);');
  });
  it('is drawn under the ring, under the name where the name is drawn, and only with nothing armed', () => {
    const draw = body('  function drawMarker(): void {');
    expect(draw).toContain("const teach = says === null && teachAt === o.at && marker.hasAttribute('data-bare') ? (coarse ? copy.added.pressHungTouch : copy.added.pressHung) : null;");
    expect(draw).toContain('wordDrop = tag.offsetHeight > 0 ? tag.offsetHeight + CLEAR_REM * rem : 0;');
    expect(draw).toContain('const at = wordPlaceBare(p.x, p.y, r, rem, where, wordSize, room, controlBoxes(), wordDrop);');
    // It is kept clear of the corner controls by the armed word's own rule (src/ui/marker.ts, wordPlace).
    // Since ruling (1722), 4 the line's own call (above) carries the name's drop after the controls, so the count of
    // one ending is no longer the proof: the armed word's call is named beside it.
    expect(draw).toContain('const at = wordPlace(p.x, p.y, r, rem, where, barSize, wordSize, room, controlBoxes());');
  });
  it('is not taken away by the drawing of the bars while it stands', () => {
    const bars = body('  function drawBars(): void {', '  function drawMarker(): void {');
    expect(bars).toContain('    ({ teachAt, taught } = teachNext(teachAt, taught, away, v.selected));');
    expect(bars).toContain("if (armedWordAt(armed !== null, true, keys, !!host.film) !== 'ring' && teachAt === null) wordAway();");
    expect(bars.indexOf('teachNext(')).toBeLessThan(bars.indexOf('&& teachAt === null) wordAway();'));
  });
});
