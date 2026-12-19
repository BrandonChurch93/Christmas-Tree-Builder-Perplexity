// The fade at the foot of a list that goes on below its window, at the page as it opens. MEASURED at 844 by 390 by
// finger (hold jA, head 4c4ed88b): the Lights step showed 305 of its 586 px and no fade at its foot; after one swipe
// the fade stood. THE CAUSE (read): while the page loads the panel is not drawn (ui.css: display none), so the fade
// reckoned at the first drawing read a list with no box, and it was reckoned again only on a scroll. THE CURE: where
// the panel's box changes (it is drawn when the loading ends) the panel's own watch reckons the fade anew.
// This file holds the rule's answers for those boxes and the rows of src/ui/mount.ts that ask it. No browser.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MORE_BELOW_PX, moreBelow } from '../src/ui/layout';

const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');

describe('the list\'s fade at the open page: what the rule answers for the boxes that were measured', () => {
  it('a list with no box (the panel not drawn while the page loads) has no more below: the fade is off', () => {
    expect(moreBelow(true, 0, 0, 0)).toBe(false);
  });
  it('the same list once the panel is drawn (305 of 586 px, not scrolled) has more below: the fade is wanted', () => {
    expect(moreBelow(true, 0, 305, 586)).toBe(true);
  });
  it('scrolled 240 of 281 px it still has more below; pushed to its end it has none, so the last row reads whole', () => {
    expect(moreBelow(true, 240, 305, 586)).toBe(true);
    expect(moreBelow(true, 281, 305, 586)).toBe(false);
  });
  it('a list that fits has none, and a panel that is not one list never fades', () => {
    expect(moreBelow(true, 0, 305, 305 + MORE_BELOW_PX)).toBe(false);
    expect(moreBelow(false, 0, 305, 586)).toBe(false);
  });
});

describe('the list\'s fade at the open page: the rows that reckon it anew', () => {
  it('the cause stands in the style sheet: while the page loads the panel is not drawn', () => {
    expect(css).toMatch(/#app\[data-state="loading"\] #panel,[^{}]*\{display:none\}/);
  });
  it('the panel\'s own watch reckons the fade anew when the panel\'s box changes; never in the film', () => {
    const at = mount.indexOf("const sheetWatch = !host.film && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {");
    expect(at).toBeGreaterThan(0);
    const end = mount.indexOf('}) : null;', at);
    const body = mount.slice(at, end);
    expect(body).toContain('placeAbove();');
    expect(body).toContain('railShow();');
    expect(body).toMatch(/\n\s+moreNow\(\);\n\s+$/);
    // The panel is what it watches, from the mount on.
    expect(mount).toContain("sheetWatch?.observe($('#panel'));");
  });
  it('no third watch was added for it: the page has the panel\'s and the list\'s rows\' alone', () => {
    expect(mount.split('new ResizeObserver(').length - 1).toBe(2);
  });
  it('what the watch calls is the reckoning of the drawing that stands, and nothing before the first drawing', () => {
    expect(mount).toContain('let moreNow: () => void = () => undefined;');
    const more = mount.indexOf("const more = (): void => void content.classList.toggle('more', moreBelow(oneList, content.scrollTop, content.clientHeight, content.scrollHeight));");
    expect(more).toBeGreaterThan(0);
    expect(mount.indexOf('moreNow = more;', more)).toBeGreaterThan(more);
    expect(mount).toContain("const oneList = sheet || app.hasAttribute('data-low');");
  });
  it('the fade is still reckoned at the drawing and on each scroll, as before', () => {
    expect(mount).toMatch(/more\(\);\n\s+content\.onscroll = oneList \? more : null;/);
  });
});
