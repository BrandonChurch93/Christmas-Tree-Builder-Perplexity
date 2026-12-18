// Decision (1191), B, R10: at 1440 by 900 and at 1194 by 834 the Ornaments step showed the Glass rows and, under
// them, the Shaped row cut to a sliver over Finish. A list of several families that does not fit whole shows the
// chosen family alone, its rows whole; the row of names over the list chooses, as in a sheet.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIST_FIT_PX, familyAlone } from '../src/ui/layout';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const mount = read('../src/ui/mount.ts');
const css = read('../src/ui/ui.css');
const steps = read('../src/ui/steps.ts');

describe('a list of several families that does not fit whole (decision (1191), B, R10)', () => {
  it('shows the chosen family alone where the families together stand over their box', () => {
    expect(familyAlone(430, 333)).toBe(true);
    expect(familyAlone(333 + LIST_FIT_PX + 1, 333)).toBe(true);
  });
  it('leaves the list as it stood where every family fits, the empty foot counted as fitting', () => {
    expect(familyAlone(333, 333)).toBe(false);
    expect(familyAlone(333 + LIST_FIT_PX, 333)).toBe(false);
    expect(familyAlone(200, 333)).toBe(false);
  });
  it('says no for a box that is not laid out or a number that is none', () => {
    expect(familyAlone(430, 0)).toBe(false);
    expect(familyAlone(Number.NaN, 333)).toBe(false);
    expect(familyAlone(430, Number.POSITIVE_INFINITY)).toBe(false);
  });
  it('is asked by the page with every family laid out, never in a sheet and never in the film\'s panel', () => {
    expect(mount).toContain("if (!sheet && !host.film && s.querySelector(':scope > .fam.no-sheet')) {\n        w.classList.remove('one');\n        w.classList.toggle('one', familyAlone(s.scrollHeight, s.clientHeight));\n      }");
    // The fade and the bar of a list that still scrolls are read after it, on what is then in the list.
    expect(mount.indexOf("w.classList.toggle('one'")).toBeLessThan(mount.indexOf('const over = !sheet && s.scrollHeight > s.clientHeight + LIST_FIT_PX;'));
  });
  it('takes out of the list what is not the chosen family, and nothing else', () => {
    expect(css).toContain('.scroll-wrap.one > .scroll > .no-sheet{display:none}');
    expect(css.split('.scroll-wrap.one').length - 1).toBe(1);
    // What the rule finds in the list: the families not chosen and their names. The chosen family never has the mark.
    expect(steps).toContain("const shown = f.id === s.family ? '' : 'no-sheet';");
    expect(steps).toContain("(i === 0 ? '' : sub(f.name, '', 'no-sheet')) +");
  });
});
