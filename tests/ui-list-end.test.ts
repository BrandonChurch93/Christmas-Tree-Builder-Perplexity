// The fade at the foot of a list that scrolls is lifted when the list stands at its end, so that the last name
// in it reads whole. Found by the walk of (479) 6 at 1440 by 900: after Shaped was pressed on the Ornaments step
// the list stood at its end and the name of its last tile lay dim in the fade.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIST_END_PX, listAtEnd } from '../src/ui/layout';

const css = readFileSync('src/ui/ui.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const mount = readFileSync('src/ui/mount.ts', 'utf8');

describe('the end of a list that scrolls', () => {
  it('is not reached at the head or in the middle of the list', () => {
    expect(listAtEnd(0, 400, 900)).toBe(false);
    expect(listAtEnd(250, 400, 900)).toBe(false);
    expect(listAtEnd(500 - LIST_END_PX - 1, 400, 900)).toBe(false);
  });

  it('is reached at the foot, and within the share of a pixel a scaled window loses', () => {
    expect(listAtEnd(500, 400, 900)).toBe(true);
    expect(listAtEnd(499.4, 400, 900)).toBe(true);
    expect(listAtEnd(500 - LIST_END_PX, 400, 900)).toBe(true);
    expect(LIST_END_PX).toBeGreaterThan(0);
    expect(LIST_END_PX).toBeLessThanOrEqual(4);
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
