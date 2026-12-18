// By touch what a visitor presses is a finger's size (decisions (1186), R5 and (1191), B.6). A control drawn smaller
// than that already takes touches round its middle (controlAt in src/ui/mount.ts), and neighbours share what lies
// between them: so the rule here is that neighbours stand a finger apart, middle to middle.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const css = read('../src/ui/ui.css');
const config = JSON.parse(read('../config/showcase.json')) as { screens: { minTouchPx: number } };
const from = css.indexOf("/* By touch what a visitor presses is a finger's size");
const block = css.slice(from, css.indexOf('}}\n', css.indexOf('@media (pointer:coarse)', from)) + 2);

describe("by touch, a finger's size", () => {
  it('is 44 px, and the page hands it to the style', () => {
    expect(config.screens.minTouchPx).toBe(44);
    expect(read('../src/ui/mount.ts')).toContain("document.documentElement.style.setProperty('--touch', `${config.screens.minTouchPx}px`)");
  });

  it('is asked of touch alone, and never in the film', () => {
    expect(from).toBeGreaterThan(0);
    expect(block).toContain('@media (pointer:coarse){');
    const rules = block.slice(block.indexOf('@media (pointer:coarse){') + '@media (pointer:coarse){'.length).split('}').map((r) => r.trim()).filter(Boolean);
    expect(rules.length).toBe(9);
    for (const rule of rules) for (const selector of rule.slice(0, rule.indexOf('{')).split(',')) expect(selector.trim().startsWith('#app:not(.film)')).toBe(true);
  });

  it('gives the marks in the pills the size itself on every layout, and the pill room for them', () => {
    expect(block).toContain('#app:not(.film) .pill:not(.zoom) .ib{width:var(--touch,2.75rem);height:var(--touch,2.75rem)}');
    expect(block).toContain('#app:not(.film) .pill:not(.zoom):not(.review):not(.stats){height:calc(var(--touch,2.75rem) + .25rem)}');
    // The zoom pill has its own lines (Mend A), on every layout too.
    expect(css).toContain('#app:not(.film) .pill.zoom .ib{width:var(--touch,2.75rem);height:var(--touch,2.75rem)}');
  });

  it('stands the colours and the finishes of a sheet a finger apart, middle to middle, at the size they are drawn', () => {
    // A colour is drawn 1.75rem across and a finish 2.125rem in a sheet: the gap is what is left of a finger's size.
    // One pixel more: where the page is drawn at a scale the sizes are not whole pixels (MEASURED at 834 by 1194: 43).
    expect(css).toContain('.sw button{position:relative;flex:none;width:1.75rem;height:1.75rem;');
    expect(css).toContain('[data-layout="sheet"] .fin button{width:2.125rem;height:2.125rem}');
    expect(block).toContain('#app:not(.film)[data-layout="sheet"] .sw{gap:calc(var(--touch,2.75rem) - 1.75rem + 1px)}');
    expect(block).toContain('#app:not(.film)[data-layout="sheet"] .fin{gap:calc(var(--touch,2.75rem) - 2.125rem + 1px)}');
    // The papers are 2.375rem across: their own gap, or what is left of a finger's size where the page is drawn small.
    expect(css).toContain('.sw.paper button{width:2.375rem;height:2.375rem;');
    expect(block).toContain('#app:not(.film)[data-layout="sheet"] .sw.paper{gap:max(.6rem,calc(var(--touch,2.75rem) - 2.375rem + 1px))}');
    // A switch with its word is a finger's size high (MEASURED at 360 by 640: 43 before).
    expect(block).toContain('#app:not(.film)[data-layout="sheet"] .tg{height:var(--touch,2.75rem)}');
  });

  it("stands the press beside a step's name and the two rows of the motions a finger from what is under them", () => {
    // Surprise me is 2rem high and the row under it 2.125rem with a border: half a rem more between them makes it
    // a finger's size, middle to middle (MEASURED at 390 by 844: 41 px before, the walk of the head says after).
    expect(css).toContain('[data-layout="sheet"] .sec-h{padding:0 1rem;margin-bottom:0;align-items:center;min-height:2rem}');
    expect(block).toContain('#app:not(.film)[data-layout="sheet"] .sec-h{margin-bottom:.5rem}');
    // The motions stand in two rows of 2.125rem: the rows a finger's size apart, middle to middle.
    expect(css).toContain('.seg button{flex:1;height:2.125rem;');
    expect(block).toContain('#app:not(.film)[data-layout="sheet"] .seg.rows{row-gap:calc(var(--touch,2.75rem) - 2.125rem + 1px)}');
  });

  it("gives the photo's frames on a phone the size across", () => {
    expect(block).toContain('#app:not(.film)[data-layout="sheet"][data-size="phone"] #photo .seg.frame button{width:var(--touch,2.75rem)}');
  });
});
