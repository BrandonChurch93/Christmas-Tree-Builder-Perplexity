// THE PHONE'S SIZE ROW (decision (1545), 2).
//
// The rooms builder READ that the phone's sheet had no Size row (the row carried the class no-sheet and the phone's
// sheet drew none of that class), so a visitor on a phone could hang no Large and no Small ball. The lead ruled: the
// Size row stands under the Color row INSIDE THE SHEET'S OWN SCROLL; the sheet's height and the scene's frame do not
// change on any step; the sheet shows that it holds more below; the tablet's and the laptop's Size row stay as they
// are.
//
// How it is built. The row is drawn as it always was (src/ui/steps.ts is not touched: one row for every window and
// for the film). On a phone's sheet the style sheet shows it and takes it OUT OF THE FLOW, under the fold: the sheet
// over it is fitted (the tiles' factor) and laid out as if it were not there. The page puts it where the list ends
// (src/ui/mount.ts, fit). The sign was the fade the sheet's foot always had where its list is longer than the sheet
// (#content.more); with the list pushed to its end the sign is lifted, so the row reads whole (moreBelow).
// Decision (1553), 1, from a still of both forms at 390 by 844: where the row lies under the fold the sign is a small
// ARROW and no fade (with the fade the Color row's dots went dark at their foot). The class is the same one.
//
// What Node cannot tell: where the row stands in a real page, and whether a finger pushes the list. Those are for a
// hold at 390 by 844 ((1553), 2).
// Hold pA (15118607, 390 by 844, finger): the finger pushes the list (65 px by touch events), the row is found whole,
// Large pressed and one Large ball hung; the row's top right without reduced motion, 10 px low with it (mended here).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import { defaultOrnament } from '../src/app/design';
import { FILM_RELEASE, releaseCatalogue } from '../src/app/release';
import type { Config } from '../src/core/config';
import { firstView } from '../src/scenes/themes';
import type { Ctx } from '../src/ui/actions';
import { LIST_END_PX, LIST_FOOT_PX, MORE_BELOW_PX, listAtEnd, moreBelow } from '../src/ui/layout';
import { stepHtml, type PanelState } from '../src/ui/steps';

const config = raw as unknown as Config;
const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const css = read('../src/ui/ui.css');
const mount = read('../src/ui/mount.ts');
const steps = read('../src/ui/steps.ts');
const lines = (text: string, word: string): string[] => text.split('\n').filter((l) => l.includes(word) && !l.trimStart().startsWith('/*') && !l.trimStart().startsWith('//') && /[{;]/.test(l));

/** The Size row as every window draws it, with `on` chosen. */
const ROW = (on: string): string =>
  `<div class="grp no-sheet tab-ok"><p class="sub ">Size</p><div class="seg" role="group" aria-label="Size">${['Small', 'Medium', 'Large']
    .map((n) => `<button type="button" class="${n === on ? 'on' : ''}" aria-pressed="${n === on}" data-a="brush-size" data-v="${n}">${n}</button>`)
    .join('')}</div></div>`;

describe('the row is drawn as it always was, for every window and for the film', () => {
  const html = (c: Ctx, size?: string): string => {
    const brush = { ...defaultOrnament(c.cat), ...(size ? { size } : {}) };
    const s: PanelState = { design: firstView(c.cat, c.defaults, c.seed), step: 'Ornaments', family: c.cat.ornamentFamilies[0]!.id, brush, selected: null };
    return stepHtml(s, c);
  };
  const visitor: Ctx = { cat: releaseCatalogue(config.catalogue, config.defaults), defaults: config.defaults, seed: config.seed };
  const film: Ctx = { cat: releaseCatalogue(config.catalogue, config.defaults, FILM_RELEASE), defaults: config.defaults, seed: config.seed };

  it('the visitor\'s Ornaments step holds one Size row of three sizes, the brush\'s marked, after the Color row', () => {
    const h = html(visitor);
    expect(h.split(ROW('Medium')).length - 1).toBe(1);
    expect(h.split('data-a="brush-size"').length - 1).toBe(3);
    expect(h.indexOf('data-a="brush-colour"')).toBeGreaterThan(0);
    expect(h.indexOf(ROW('Medium'))).toBeGreaterThan(h.lastIndexOf('data-a="brush-colour"'));
    expect(html(visitor, 'Large')).toContain(ROW('Large'));
    expect(html(visitor, 'Small')).toContain(ROW('Small'));
  });

  it('the film\'s panel holds the same row, letter for letter', () => {
    expect(html(film).split(ROW('Medium')).length - 1).toBe(1);
  });

  it('the line of src/ui/steps.ts that draws it is the line of before', () => {
    expect(steps).toContain("`<div class=\"grp no-sheet tab-ok\">${sub(copy.ornaments.size)}${seg('brush-size', copy.ornaments.size, cat.ornamentSizes.map((n) => ({ v: n, name: n })), k.size)}</div>`,");
    expect(steps.split('tab-ok').length - 1).toBe(1);
  });
});

describe('the style sheet: the phone\'s sheet shows the row under its fold; the tablet\'s and the laptop\'s are as they were', () => {
  it('every rule that names no-sheet or tab-ok: the five of before and the phone\'s one', () => {
    expect(lines(css, 'no-sheet')).toEqual([
      '.scroll-wrap.one > .scroll > .no-sheet{display:none}',
      '[data-layout="sheet"] .acts,[data-layout="sheet"] .no-sheet{display:none !important}',
      '[data-layout="sheet"][data-size="tablet"] .no-sheet.tab-ok{display:flex !important}',
      '#app:not(.film)[data-layout="sheet"][data-size="phone"] .grp.no-sheet.tab-ok{display:flex !important;position:absolute;left:0;right:0;top:100%;margin:0;min-height:0;padding:.15rem 1rem .7rem;transition:none}',
      '.fam.no-sheet{display:contents}',
      '[data-layout="sheet"] .fam.no-sheet{display:none !important}',
    ]);
    expect(lines(css, 'tab-ok')).toEqual([
      '[data-layout="sheet"][data-size="tablet"] .no-sheet.tab-ok{display:flex !important}',
      '#app:not(.film)[data-layout="sheet"][data-size="phone"] .grp.no-sheet.tab-ok{display:flex !important;position:absolute;left:0;right:0;top:100%;margin:0;min-height:0;padding:.15rem 1rem .7rem;transition:none}',
    ]);
  });

  it('the tablet\'s row: shown in the sheet\'s flow, by the rule of before alone', () => {
    const tablet = lines(css, 'data-size="tablet"').filter((l) => l.includes('tab-ok'));
    expect(tablet).toEqual(['[data-layout="sheet"][data-size="tablet"] .no-sheet.tab-ok{display:flex !important}']);
    expect(tablet[0]).not.toContain('position');
  });

  it('the laptop\'s row: no rule outside a sheet hides or moves a row of the class (the one that hides is for a family in the list)', () => {
    const outside = lines(css, 'no-sheet').filter((l) => !l.includes('data-layout="sheet"'));
    expect(outside).toEqual(['.scroll-wrap.one > .scroll > .no-sheet{display:none}', '.fam.no-sheet{display:contents}']);
    // The Size row is no child of the list (.scroll): it stands in the fixed part under it.
    expect(steps).toContain('`<div class="scroll-wrap${stack ? \' stack\' : \'\'}"><div class="scroll">${body}</div><div class="sb"><i></i></div></div><div class="fixed">${fixed}</div>${actions}`');
  });

  it('the phone\'s row is out of the flow, under the fold, and its box is the sheet\'s content; never in the film', () => {
    const phone = lines(css, 'data-size="phone"').filter((l) => l.includes('tab-ok') || l.includes('#content{position'));
    expect(phone).toEqual([
      '#app:not(.film)[data-layout="sheet"][data-size="phone"] #content{position:relative}',
      '#app:not(.film)[data-layout="sheet"][data-size="phone"] .grp.no-sheet.tab-ok{display:flex !important;position:absolute;left:0;right:0;top:100%;margin:0;min-height:0;padding:.15rem 1rem .7rem;transition:none}',
    ]);
    for (const l of phone) expect(l.startsWith('#app:not(.film)')).toBe(true);
  });

  it('the sheet\'s height and its list are the rules of before: no row of them is changed', () => {
    expect(css).toContain('[data-layout="sheet"] #content{order:1;flex:1 1 auto;padding:.4rem 0 .7rem;overflow:hidden auto;scrollbar-width:none;justify-content:space-between}');
    expect(css).toContain('[data-layout="sheet"] #content.more{-webkit-mask-image:linear-gradient(#000 calc(100% - 2.75rem),rgba(0,0,0,0));mask-image:linear-gradient(#000 calc(100% - 2.75rem),rgba(0,0,0,0))}');
    expect(css).toContain('[data-layout="sheet"] .grp{display:flex;align-items:center;gap:.75rem;padding:0 1rem;margin-top:.6rem;min-height:2.3rem}');
  });
});

describe('the page: the fitting does not count the row, and puts it where the list ends', () => {
  it('finds the row the style sheet took out of the flow, in a sheet alone', () => {
    expect(mount).toContain("function underFold(): HTMLElement | null {\n    return layout.layout === 'sheet' ? ($$('.grp.tab-ok', content).find((g) => getComputedStyle(g).position === 'absolute') ?? null) : null;\n  }");
  });

  it('the sheet\'s fit (the tiles\' factor) leaves it out, so the sheet over it is as it was', () => {
    expect(mount).toContain("const under = underFold();\n    const flat = (el: Element): Element[] => [...el.children].flatMap((c) => (getComputedStyle(c).display === 'contents' ? flat(c) : [c])).filter((c) => c !== under && c.getClientRects().length);");
  });

  it('after the fit the row is put at the list\'s end, read with the row laid where it adds nothing to the list', () => {
    const at = mount.indexOf("    fitSheet();\n    // The row under the fold starts where the list ends");
    expect(at).toBeGreaterThan(0);
    expect(mount.slice(at, at + 400)).toContain('const under = underFold();\n    if (under) placeUnder(under);');
    expect(mount).toContain("under.style.top = '0';\n    under.style.top = `${content.scrollHeight}px`;");
  });

  // MEASURED at 390 by 844 by finger under reduced motion (hold sA, fb4f6195): the row stood at 369 px where the
  // list ended at 303. The page's .01 ms row gives every element a glide there, so a box is read one frame late:
  // the row's own old place was read and added.
  it('the row takes no glide, so its place is read at once and never its own old one', () => {
    const row = lines(css, 'data-size="phone"').find((l) => l.includes('tab-ok'))!;
    expect(row.endsWith(';transition:none}')).toBe(true);
    // The row that gives every element its .01 ms under reduced motion sets the length alone: no glide stays none.
    expect(css).toContain('@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition-duration:.01ms !important;animation-duration:.01ms !important}}');
  });

  it('the list keeps the place it was pushed to while the row is placed', () => {
    expect(mount).toContain("function placeUnder(under: HTMLElement): void {\n    const at = content.scrollTop;\n    under.style.top = '0';\n    under.style.top = `${content.scrollHeight}px`;\n    if (content.scrollTop !== at) content.scrollTop = at;\n  }");
  });

  it('the row is placed once more a frame later, with the sign, and only while it is still in the page', () => {
    const at = mount.indexOf('    content.onscroll = oneList ? more : null;');
    expect(at).toBeGreaterThan(0);
    expect(mount.slice(at, at + 700)).toContain('if (under)\n      requestAnimationFrame(() => {\n        if (!under.isConnected) return;\n        placeUnder(under);\n        more();\n      });');
  });

  it('the row is placed from the fit (at once and a frame later) and from the watch of the list\'s rows, nowhere else', () => {
    expect(mount.split('placeUnder(under)').length - 1).toBe(2);
    expect(mount.split('placeUnder(row)').length - 1).toBe(1);
    // The rule itself and its three calls.
    expect(mount.split('placeUnder(').length - 1).toBe(4);
    expect(mount.split('under.style.top = ').length - 1).toBe(2);
  });

  // MEASURED at 390 by 844 by finger under reduced motion (hold pA, 15118607): the row stood at 313 px where the
  // list ended at 302.87, on the first drawing and on the third, and a list pushed 65 px stood at 56 after a press
  // on Large. Without reduced motion: 303 for 302.87 both times. The fit's factor reaches the tiles two frames late
  // under the .01 ms row, and the row was placed one frame late. No count of frames now: a row's own box says so.
  it('the row follows the list\'s end whenever a row of the list or the list\'s window changes its box; never in the film', () => {
    expect(mount).toContain(
      "const underWatch = !host.film && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {\n        const row = underFold();\n        if (!row) return;\n        placeUnder(row);\n        moreNow();\n      }) : null;",
    );
    expect(mount.split('new ResizeObserver(').length - 1).toBe(2);
  });

  it('the rows watched are those of this drawing: the last drawing\'s are let go, the row under the fold is not among them', () => {
    const at = mount.indexOf('    moreNow = more;');
    expect(at).toBeGreaterThan(mount.indexOf('    content.onscroll = oneList ? more : null;'));
    expect(mount.slice(at, at + 220)).toContain('moreNow = more;\n    underWatch?.disconnect();\n    if (under && underWatch) for (const row of [content, ...listRows(content, under)]) underWatch.observe(row);');
    expect(mount).toContain("const listRows = (el: Element, under: Element): Element[] =>\n    [...el.children].flatMap((c) => (getComputedStyle(c).display === 'contents' ? listRows(c, under) : [c])).filter((c) => c !== under);");
    // The watch is named where it is made and in the fit alone (once in the fit's own note).
    expect(mount.split('underWatch').length - 1).toBe(5);
  });

  it('the fade follows the list as it is pushed', () => {
    expect(mount).toContain("const more = (): void => void content.classList.toggle('more', moreBelow(oneList, content.scrollTop, content.clientHeight, content.scrollHeight));\n    more();\n    content.onscroll = oneList ? more : null;");
    expect(mount).toContain("const oneList = sheet || app.hasAttribute('data-low');");
  });

  it('a press on a size leaves the list where the visitor pushed it', () => {
    expect(mount).toContain('const sheetTop = same ? content.scrollTop : 0;');
    expect(mount).toContain("if (layout.layout === 'sheet') content.scrollTop = sheetTop;");
  });
});

describe('the sign that more lies below (moreBelow)', () => {
  // A phone's sheet whose list is 300 px high, with the Size row of 53 px under its fold.
  const H = 300, ROW_PX = 53, ALL = H + ROW_PX;

  it('at rest the fade is on: the row lies under the fold', () => {
    expect(moreBelow(true, 0, H, ALL)).toBe(true);
  });

  it('it stays while the list is pushed, and is lifted at the list\'s end, where the row reads whole', () => {
    expect(moreBelow(true, 20, H, ALL)).toBe(true);
    const end = ROW_PX - LIST_FOOT_PX - LIST_END_PX;
    expect(moreBelow(true, end - 1, H, ALL)).toBe(true);
    expect(moreBelow(true, end, H, ALL)).toBe(false);
    expect(moreBelow(true, ROW_PX, H, ALL)).toBe(false);
    // Pushed back up, the sign is there again.
    expect(moreBelow(true, 0, H, ALL)).toBe(true);
  });

  it('a list that has not been pushed is judged as it always was, by its length alone', () => {
    for (let over = -3; over <= 80; over++) {
      const before = H + over > H + 4;
      expect(moreBelow(true, 0, H, H + over), `over by ${over}`).toBe(before);
    }
    expect(MORE_BELOW_PX).toBe(4);
    // Also where the old rule and the list's end would part: over by 5 or 6 px, not pushed, the fade is on as before.
    expect(listAtEnd(0, H, H + 5)).toBe(true);
    expect(moreBelow(true, 0, H, H + 5)).toBe(true);
  });

  it('a sheet whose list fits has no fade, and neither has a content that is no one list', () => {
    expect(moreBelow(true, 0, H, H)).toBe(false);
    expect(moreBelow(true, 0, H, H + 4)).toBe(false);
    expect(moreBelow(false, 0, H, ALL)).toBe(false);
    expect(moreBelow(false, 30, H, ALL)).toBe(false);
  });

  it('numbers that cannot be read give no fade', () => {
    expect(moreBelow(true, Number.NaN, H, ALL)).toBe(false);
    expect(moreBelow(true, 0, Number.NaN, ALL)).toBe(false);
    expect(moreBelow(true, 0, H, Number.POSITIVE_INFINITY)).toBe(false);
  });
});

describe('the sign where a row lies under the fold: a small arrow and no fade (decision (1553), 1)', () => {
  const ARROW =
    '#app:not(.film)[data-layout="sheet"][data-size="phone"] #content.more.fold{-webkit-mask-image:none;mask-image:none;background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 12 6\'%3E%3Cpath d=\'M1 1l5 4 5-4\' fill=\'none\' stroke=\'%23F4ECDD\' stroke-opacity=\'.7\' stroke-width=\'1.5\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:center bottom .15625rem;background-size:.75rem .375rem}';

  it('every rule on the sign: the two fades of before, word for word, and the phone\'s arrow after them', () => {
    expect(lines(css, '#content.more')).toEqual([
      '[data-low] #content.more{-webkit-mask-image:linear-gradient(#000 calc(100% - 2.75rem),rgba(0,0,0,0));mask-image:linear-gradient(#000 calc(100% - 2.75rem),rgba(0,0,0,0))}',
      '[data-layout="sheet"] #content.more{-webkit-mask-image:linear-gradient(#000 calc(100% - 2.75rem),rgba(0,0,0,0));mask-image:linear-gradient(#000 calc(100% - 2.75rem),rgba(0,0,0,0))}',
      ARROW,
    ]);
  });

  it('the arrow takes the fade off, moves no row and is never in the film\'s panel', () => {
    expect(ARROW.startsWith('#app:not(.film)[data-layout="sheet"][data-size="phone"] ')).toBe(true);
    expect(ARROW).toContain('-webkit-mask-image:none;mask-image:none;');
    // A background alone: no padding, no height, no margin, no element of its own.
    const body = ARROW.slice(ARROW.indexOf('{') + 1, -1).replace(/url\("[^"]*"\)/, 'url()');
    expect(body.split(';').map((d) => d.split(':')[0])).toEqual(['-webkit-mask-image', 'mask-image', 'background-image', 'background-repeat', 'background-position', 'background-size']);
    // 12 by 6 px at 16 px a rem, 2.5 px over the foot: inside the 11.2 px (.7rem) under the last row.
    expect(ARROW).toContain('background-position:center bottom .15625rem;background-size:.75rem .375rem');
    expect(0.15625 * 16 + 0.375 * 16).toBeLessThan(0.7 * 16);
  });

  it('the page names the sheet whose row lies under the fold, at every fit; a sheet with no such row keeps its fade', () => {
    expect(mount).toContain("if (under) placeUnder(under);\n    // Where a row lies under the fold, the sign that more lies below is the small arrow, not the fade (ui.css).\n    content.classList.toggle('fold', under !== null);");
    expect(mount.split("'fold'").length - 1).toBe(1);
  });

  it('the sign is lifted at the list\'s end as the fade was: the class is the same one', () => {
    expect(ARROW).toContain('#content.more.fold{');
    expect(moreBelow(true, 0, 303, 359)).toBe(true);
    expect(moreBelow(true, 56, 303, 359)).toBe(false);
  });
});
