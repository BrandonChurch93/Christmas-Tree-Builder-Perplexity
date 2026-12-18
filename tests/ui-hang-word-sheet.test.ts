// The word of hanging on the sheet (decision (1420), 3.a). The phone's first design left the hint out whole; Mend A
// let the first visit's word through; so in the Ornaments step a phone said nothing of the tap that hangs, and
// nothing of the next tap while Move or Copy was armed. That word shows on the sheet now, where the first word shows.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hangWord, hintShows } from '../src/ui/first';

const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');

describe('the word of hanging on the sheet', () => {
  it('is the hint\'s in the Ornaments step and while Move or Copy is armed, and never the keys\'', () => {
    expect(hangWord(true, false)).toBe(true);
    expect(hangWord(false, false)).toBe(false);
    expect(hangWord(true, true)).toBe(false);
    expect(hangWord(false, true)).toBe(false);
  });
  it('is marked on the hint by the page, beside the first visit\'s mark', () => {
    expect(mount).toContain("$('#hint').toggleAttribute('data-hang', hangWord(hang, keys));");
    expect(mount).toContain("$('#hint').toggleAttribute('data-first', first !== null);");
  });
  it('shows on the sheet where the first word shows, in the same dress, and no other hint does', () => {
    expect(css).toContain('[data-layout="sheet"] #hint:not([data-first]):not([data-hang])');
    expect(css).not.toMatch(/\[data-layout="sheet"\] #hint:not\(\[data-first\]\)[,{]/);
    expect(css).toContain('[data-layout="sheet"] #hint[data-hang],[data-layout="sheet"] #hint[data-first]{bottom:calc(var(--sheet-now,var(--sheet-h)) + 1rem)');
    expect(css).toContain('[data-layout="sheet"] #hint[data-hang] .c,[data-layout="sheet"] #hint[data-first] .c{display:none}');
    expect(css).toContain('[data-layout="sheet"] #hint[data-hang] .t,[data-layout="sheet"] #hint[data-first] .t{padding:.5rem .9rem');
  });
  it('is placed by the sheet\'s rows alone: what the wide page wrote on the hint is taken off when a phone is turned upright', () => {
    const place = mount.slice(mount.indexOf('function placeHint(): void {'), mount.indexOf('const w = win().width;', mount.indexOf('function placeHint(): void {')));
    expect(place).toContain("if (layout.layout === 'sheet') {");
    expect(place).toContain("hint.style.left = '';");
    expect(place).toContain("hint.style.visibility = '';");
    expect(place).toContain("hintAt = '';");
    expect(place).toMatch(/hintAt = '';\n\s+\}\n\s+return;/);
  });
  it('rides the sheet without a glide where motion is to be reduced', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion:reduce\)\{[^}]*\[data-layout="sheet"\] #hint\[data-hang\][^}]*\{transition:none\}\}/);
  });
  it('keeps the rule of (1409): no word while a hung ornament is selected and nothing is armed, on the sheet as elsewhere', () => {
    expect(hintShows(true, false, false)).toBe(false);
    expect(hintShows(true, true, false)).toBe(true);
    expect(css).toContain('#hint[data-away]{visibility:hidden}');
    // No row of the sheet may make a hint that is away seen again.
    expect(css).not.toMatch(/\[data-layout="sheet"\] #hint[^{]*\{[^}]*visibility:visible/);
  });
  it('never shows in the film', () => {
    expect(css).toMatch(/#app\.film \.pill\.zoom \.first,#app\.film #hint,[^{]*\{display:none !important\}/);
  });
});
