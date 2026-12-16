// The fade at the foot of a list that scrolls is lifted when the list stands at its end, so that the last name
// in it reads whole. Found by the walk of (479) 6 at 1440 by 900: after Shaped was pressed on the Ornaments step
// the list stood at its end and the name of its last tile lay dim in the fade.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIST_END_PX, LIST_FOOT_PX, listAtEnd } from '../src/ui/layout';

const css = readFileSync('src/ui/ui.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const mount = readFileSync('src/ui/mount.ts', 'utf8');

describe('the end of a list that scrolls', () => {
  it('is not reached at the head or in the middle of the list', () => {
    expect(listAtEnd(0, 400, 900)).toBe(false);
    expect(listAtEnd(250, 400, 900)).toBe(false);
    expect(listAtEnd(500 - LIST_FOOT_PX - LIST_END_PX - 1, 400, 900)).toBe(false);
  });

  it('is reached at the foot, and within the share of a pixel a scaled window loses', () => {
    expect(listAtEnd(500, 400, 900)).toBe(true);
    expect(listAtEnd(499.4, 400, 900)).toBe(true);
    expect(listAtEnd(500 - LIST_END_PX, 400, 900)).toBe(true);
    expect(LIST_END_PX).toBeGreaterThan(0);
    expect(LIST_END_PX).toBeLessThanOrEqual(4);
  });

  // (561): the sitting of (551) 4 at 1440 by 900, Medium. Shaped was pressed; the page brought the one tile into sight
  // and no further; the list of 457 px, showing 360, stood at 93 where its end is 97; the fade stayed on over Teardrop.
  it('holds for a list left within its own foot of its end, as the press on Shaped leaves it', () => {
    expect(listAtEnd(93, 360, 457)).toBe(true);
    // The list as it stood before the press, at its head, is not at its end.
    expect(listAtEnd(0, 360, 457)).toBe(false);
    // Any rest inside the foot counts, by a press, a wheel or a key; one pixel more than the foot and the bar does not.
    for (let left = 0; left <= LIST_FOOT_PX + LIST_END_PX; left += 1) expect(listAtEnd(97 - left, 360, 457)).toBe(true);
    expect(listAtEnd(97 - LIST_FOOT_PX - LIST_END_PX - 1, 360, 457)).toBe(false);
    // The foot is the page's own: a quarter rem under the last row at a root of 16 px, and no layout gives it another.
    expect(css).toContain('html{font-size:16px;');
    expect(css).toMatch(/^\.scroll\{[^}]*padding-bottom:\.25rem\}/m);
    expect(LIST_FOOT_PX).toBe(0.25 * 16);
    expect(css.match(/\.scroll\{[^}]*padding/g)?.length).toBe(1);
    // The press itself brings the tile into sight and no further: the rule, not a second move, lifts the fade.
    expect(mount).toContain("if (layout.layout !== 'sheet') first?.scrollIntoView({ block: 'nearest' });");
  });

  it('takes what is not a number as not the end, so a fade is never lifted by a bad reading', () => {
    expect(listAtEnd(Number.NaN, 400, 900)).toBe(false);
    expect(listAtEnd(500, Number.POSITIVE_INFINITY, 900)).toBe(false);
  });

  it('lifts the fade there in the page, and nowhere else', () => {
    // The fade itself stands as it was.
    expect(css).toContain('.scroll-wrap.fade .scroll{-webkit-mask-image:linear-gradient(#000 calc(100% - 3.25rem),rgba(0,0,0,0))');
    // At the end both spellings of the mask are off.
    expect(css).toContain('.scroll-wrap.fade.end .scroll{-webkit-mask-image:none;mask-image:none}');
    // No other rule speaks of the end of a list.
    expect(css.split('.scroll-wrap.fade.end').length - 1).toBe(1);
  });

  it('is read by the panel at every move of the list, and dropped when the list no longer scrolls', () => {
    expect(mount).toContain("w.classList.toggle('end', listAtEnd(s.scrollTop, s.clientHeight, s.scrollHeight));");
    expect(mount).toContain("if (!over) w.classList.remove('end');");
    // It is set in the same reading that moves the bar, which runs once at the fitting and at each scroll.
    const upd = mount.slice(mount.indexOf('const upd = (): void => {'), mount.indexOf('s.onscroll = upd;'));
    expect(upd).toContain('th.style.top');
    expect(upd).toContain("w.classList.toggle('end'");
  });
});
