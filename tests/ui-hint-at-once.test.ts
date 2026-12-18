// The hint shows and goes in the frame its state changes (decisions (1409) and (1421); a reading of 8:08 AM MT, Dec 18).
// Where the visitor asks for reduced motion the sheet gives every element a transition of .01 ms on all properties.
// Visibility is inherited: so a hint sent away left one level at a time, the hint, then its round ground and its
// words, then the sign, then the sign's path, each a new transition that ends only when frames are drawn. At 1440 by
// 900 on slow frames the whole hint stood under a selected ball for tens of seconds, and then its sign alone.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const css = read('../src/ui/ui.css');
const mount = read('../src/ui/mount.ts');

describe('the hint shows and goes at once', () => {
  it('gives the hint and every part of it no transition, so that none is begun when it is sent away or called back', () => {
    expect(css).toContain('#hint,#hint *{transition:none}');
  });

  it('is what the rule of reduced motion would else begin: a transition of .01 ms on every element and every property', () => {
    expect(css).toContain('@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition-duration:.01ms !important;animation-duration:.01ms !important}}');
    // That rule sets a length alone; with no property to move, nothing is begun.
    expect(css).not.toMatch(/prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after\{[^}]*transition-property/);
  });

  it('stands outside the query of reduced motion, where it holds for every visitor', () => {
    const at = css.indexOf('#hint,#hint *{transition:none}');
    const before = css.slice(0, at);
    // Not inside any block: every brace opened before the row is closed before it.
    expect(before.split('{').length).toBe(before.split('}').length);
    expect(css.slice(css.lastIndexOf('\n', at) + 1, at)).toBe('');
  });

  it('names every part the hint has: it has no ::before and no ::after for a transition to begin on', () => {
    expect(css).not.toMatch(/#hint[^{},]*::?(before|after)\b/);
  });

  it('leaves the sheet its glide of the first word, a more exact row that stands after it', () => {
    const none = css.indexOf('#hint,#hint *{transition:none}');
    const glide = css.search(/\[data-layout="sheet"\] #hint\[data-first\]\{[^}]*transition:bottom \.22s ease\}/);
    expect(none).toBeGreaterThan(0);
    expect(glide).toBeGreaterThan(none);
  });

  it('keeps the way the hint is sent away: hidden, its box kept, and never in the film', () => {
    expect(css).toContain('#hint[data-away]{visibility:hidden}');
    expect(mount).toContain("$('#hint').toggleAttribute('data-away', !host.film && !hintShows(chosen, armed !== null, keys));");
  });
});
