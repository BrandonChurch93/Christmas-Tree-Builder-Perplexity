// A phone on its side (decision (1237), B): a low landscape window is a layout of its own. The head goes, the steps
// are a row that scrolls, the step's content is one scroll, and by touch what stands in a row stands a finger apart.
// For the live address alone: never in the film's panel.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOW_MAX_HEIGHT, pickLayout } from '../src/ui/layout';

const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');

describe('the panel of a phone on its side', () => {
  it('is marked on the page by the layout rule, and never in the film', () => {
    expect(mount).toContain("app.toggleAttribute('data-low', layout.low === true && !host.film);");
    expect(pickLayout(844, 390).low).toBe(true);
    expect(pickLayout(844, LOW_MAX_HEIGHT).low).toBeUndefined();
  });

  it('gives up its heading, lays the steps in a row that scrolls sideways and the content in one scroll', () => {
    expect(css).toContain('[data-low] .p-head{display:none}');
    expect(css).toMatch(/\[data-low\] #rail\{grid-row:1;flex-direction:row;[^}]*overflow:auto hidden;/);
    expect(css).toMatch(/\[data-low\] #content\{grid-row:2;[^}]*overflow:hidden auto;/);
    expect(css).toContain('[data-low] .scroll-wrap,[data-low] .scroll,[data-low] .fixed{display:contents}');
    // The inner list's own bar goes with its scroll.
    expect(css).toContain('[data-low] .sb{display:none !important}');
    // The row of steps says by its fade that more stands to a side, and the content that more stands below.
    expect(mount).toContain("const e = layout.layout === 'sheet' || layout.low ? railEdges(rail.scrollLeft, rail.clientWidth, rail.scrollWidth) : { left: false, right: false };");
    expect(mount).toContain("const oneList = sheet || app.hasAttribute('data-low');");
  });

  it('keeps each step of the row a finger wide and tall where a rem is at its least', () => {
    // 4.4rem wide and a row 3.9rem high: at the least rem of the layout (12 px) 52.8 by 46.8 px.
    expect(css).toContain('[data-low] #rail button{flex:none;width:4.4rem;height:100%}');
    expect(css).toMatch(/\[data-low\] #rail\{[^}]*height:3\.9rem;/);
    const least = pickLayout(480, 320).remPx;
    expect(least).toBe(12);
    expect(4.4 * least).toBeGreaterThanOrEqual(44);
    expect(3.9 * least).toBeGreaterThanOrEqual(44);
  });

  it('shows the chosen family of ornaments alone, as a sheet does', () => {
    expect(mount).toContain("if (layout.low && !host.film && s.querySelector(':scope > .fam.no-sheet')) w.classList.add('one');");
    expect(css).toContain('.scroll-wrap.one > .scroll > .no-sheet{display:none}');
  });

  it('by touch stands the colours, the finishes and the switches a finger apart, and never in the film', () => {
    const at = css.indexOf('@media (pointer:coarse){#app:not(.film)[data-low] .sw{');
    expect(at).toBeGreaterThan(0);
    const block = css.slice(at, css.indexOf('}}', at) + 2);
    expect(block).toContain('#app:not(.film)[data-low] .sw{flex-wrap:wrap;gap:calc(var(--touch,2.75rem) - 1.6rem + 1px)}');
    expect(block).toContain('#app:not(.film)[data-low] .fin{flex-wrap:wrap;gap:calc(var(--touch,2.75rem) - 2.15rem + 1px)}');
    expect(block).toContain('#app:not(.film)[data-low] .tg{height:var(--touch,2.75rem)}');
    // Every rule of the block names the page outside the film.
    for (const rule of block.replace('@media (pointer:coarse){', '').split('}').filter((r) => r.trim())) expect(rule.trim().startsWith('#app:not(.film)[data-low] ')).toBe(true);
    // The sizes the gaps are reckoned from are the desk layout's own.
    expect(css).toContain('[data-layout="compact"] .sw button{width:1.6rem;height:1.6rem}');
    expect(css).toContain('[data-layout="compact"] .fin button{width:2.15rem;height:2.15rem}');
  });
});
