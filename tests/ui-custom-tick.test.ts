// The Custom card's tick in its corner: one trial behind a word that is off (decision (786), point 3 (c)).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TICK_CORNER, TICK_WORD, customTickCorner } from '../src/app/release';

const read = (file: string): string => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

describe('the Custom card\'s tick in its corner', () => {
  it('is off where no address asks for it, and one word alone asks for it', () => {
    expect(customTickCorner('')).toBe(false);
    expect(customTickCorner('?mode=live&scene=blockout')).toBe(false);
    expect(customTickCorner('?tick')).toBe(false);
    expect(customTickCorner('?tick=on')).toBe(false);
    expect(customTickCorner(`?mode=capture&${TICK_WORD}=${TICK_CORNER}`)).toBe(true);
  });

  it('is one rule of the style sheet under the word, and the rule that places the name stands as it was', () => {
    const css = read('src/ui/ui.css');
    expect(css).toContain('.tile.custom .ph span{position:absolute;left:.6rem;bottom:.4rem;font-size:.75rem;color:var(--ink)}');
    expect(css.split('html[data-tick="corner"]').length).toBe(2);
    expect(css).toContain('html[data-tick="corner"] .tile.custom .ph .ck{left:auto;right:.4rem;top:.4rem;bottom:auto;color:var(--on-gold)}');
    expect(css.split('data-tick').length).toBe(2);
  });

  it('is put on the page by the page\'s entry alone, once', () => {
    const main = read('src/main.ts');
    expect(main.split('dataset.tick').length).toBe(2);
    expect(main).toContain('if (customTickCorner(location.search)) document.documentElement.dataset.tick = TICK_CORNER;');
  });
});
