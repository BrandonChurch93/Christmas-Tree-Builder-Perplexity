// The sheet of a phone and of an upright tablet (decisions (1185), A.4 and (1186), R2 and R4; (1191), B.3): no taller
// than what it holds needs and at most half the window, lowered to a low bar that keeps the row of steps, remembered,
// the tree framed in what is free above it, the chosen step brought into view.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { copy } from '../src/ui/copy';
import { freeArea, pickLayout } from '../src/ui/layout';
import { SHEET_FRAME_STEP, SHEET_KEY, SHEET_MOST, keepSheet, railAim, railEdges, sheetFree, sheetKeptDown, sheetMoved } from '../src/ui/sheet';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const mount = read('../src/ui/mount.ts');
const css = read('../src/ui/ui.css');

const memory = (): Pick<Storage, 'getItem' | 'setItem'> & { all: Map<string, string> } => {
  const all = new Map<string, string>();
  return { all, getItem: (k) => all.get(k) ?? null, setItem: (k, v) => void all.set(k, v) };
};

describe("the sheet's height", () => {
  it('is what the step holds needs, and at most half the window, by the style and by the rule alike', () => {
    expect(SHEET_MOST).toBe(0.5);
    expect(css).toContain('[data-layout="sheet"] #panel{left:0;right:0;top:auto;bottom:0;width:auto;height:auto;max-height:min(var(--sheet-h),50%)');
    expect(css).not.toMatch(/\[data-layout="sheet"\][^{]*#panel\{[^}]*height:var\(--sheet-h\)/);
  });
  it('keeps the safe area at its foot, raised and lowered', () => {
    expect(css).toMatch(/\[data-layout="sheet"\] #panel\{[^}]*padding-bottom:env\(safe-area-inset-bottom,0px\)/);
  });
});

describe('the low bar', () => {
  it('keeps the row of steps and hides only what the step holds', () => {
    expect(css).toContain('[data-layout="sheet"][data-sheet="down"] #content{display:none}');
    // Not seen, said the second way too: a reader that asks for a tile's visibility hears "hidden" (the touch walk does).
    expect(css).toContain('[data-layout="sheet"][data-sheet="down"] #content{visibility:hidden}');
    expect(css).not.toMatch(/\[data-sheet="down"\] #rail\{[^}]*(visibility:hidden|display:none)/);
  });
  it('has a handle a finger high and the sheet wide, with a mark and a word', () => {
    expect(css).toMatch(/\[data-layout="sheet"\]\[data-sheet="down"\] \.grab\{[^}]*width:100%;height:var\(--touch,2\.75rem\)/);
    expect(css).toContain('[data-layout="sheet"][data-sheet="down"] .grab::before{content:attr(data-word)}');
    expect(css).toMatch(/\[data-sheet="down"\] \.grab\{[^}]*font-size:max\(12px,\.75rem\)/);
    expect(copy.added.sheetWord).toBe('Options');
    expect(mount).toContain('data-word="${esc(copy.added.sheetWord)}"');
  });
  it('changes between the handle\'s two shapes at once, under reduced motion too', () => {
    expect(css).toContain('[data-layout="sheet"] .grab,[data-layout="sheet"] .grab::before,[data-layout="sheet"] .grab::after{transition:none !important}');
  });
  it('is raised by a press on a step', () => {
    expect(mount).toMatch(/case 'step':\n\s+\/\/[^\n]*\n\s+if \(sheetDown\) setSheet\(false\);\n\s+setStep\(v\);/);
  });
});

describe('where the sheet was left', () => {
  it('is kept and read again, and nothing kept reads as raised', () => {
    const store = memory();
    expect(sheetKeptDown(store)).toBe(false);
    keepSheet(true, store);
    expect(store.all.get(SHEET_KEY)).toBe('down');
    expect(sheetKeptDown(store)).toBe(true);
    keepSheet(false, store);
    expect(store.all.get(SHEET_KEY)).toBe('up');
    expect(sheetKeptDown(store)).toBe(false);
    expect(sheetKeptDown(null)).toBe(false);
    expect(() => keepSheet(true, null)).not.toThrow();
  });
  it('is no fault where the store throws (a frame of another site)', () => {
    const closed = {
      getItem: (): string | null => {
        throw new Error('closed');
      },
      setItem: (): void => {
        throw new Error('closed');
      },
    };
    expect(sheetKeptDown(closed)).toBe(false);
    expect(() => keepSheet(true, closed)).not.toThrow();
  });
  it('is kept by every lowering and raising, is taken up again by a sheet layout alone, and never in the film', () => {
    expect(mount).toContain('let sheetWish = !host.film && sheetKeptDown();');
    expect(mount).toContain("sheetDown = layout.layout === 'sheet' && sheetWish;");
    expect(mount).toMatch(/sheetDown = down;\n\s+sheetWish = down;\n\s+keepSheet\(down\);/);
  });
});

describe('the tree above the sheet', () => {
  const base = freeArea(390, 844);
  it("is framed down to the sheet's own top, at whatever height the sheet stands", () => {
    expect(sheetFree(base, 600, 844).bottom).toBeCloseTo(600 / 844, 6);
    expect(sheetFree(base, 738, 844).bottom).toBeCloseTo(738 / 844, 6);
    const f = sheetFree(base, 600, 844);
    expect([f.left, f.top, f.right, f.between]).toEqual([base.left, base.top, base.right, base.between]);
  });
  it('never has its foot above its top nor under the window, and keeps the layout\'s own area for what is no number', () => {
    expect(sheetFree(base, -50, 844).bottom).toBe(base.top);
    expect(sheetFree(base, 5000, 844).bottom).toBe(1);
    expect(sheetFree(base, Number.NaN, 844)).toBe(base);
    expect(sheetFree(base, 400, 0)).toBe(base);
  });
  it('raises no error when the handle cannot hold its pointer', () => {
    // MEASURED on 9de22dce: a pointer the browser no longer follows raised "No active pointer with the given id" in the page.
    const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
    expect(mount).toContain("    try {\n      (e.target as HTMLElement).closest<HTMLElement>('#grab')?.setPointerCapture?.(e.pointerId);\n    } catch {");
  });
  it('is framed anew for a top that rose at all, and not for one that fell by less than a line of words', () => {
    expect(sheetMoved(null, 500)).toBe(true);
    expect(sheetMoved(500, 500 + SHEET_FRAME_STEP - 1)).toBe(false);
    expect(sheetMoved(500, 500 + SHEET_FRAME_STEP)).toBe(true);
    // A sheet that rose stands over what was free (MEASURED at 834 by 1194: the tree's box 7 px under the sheet's top).
    expect(sheetMoved(500, 499)).toBe(true);
    expect(sheetMoved(500, 500 - SHEET_FRAME_STEP)).toBe(true);
    // Less than a pixel is the browser's own rounding, not a move.
    expect(sheetMoved(500, 499.6)).toBe(false);
    expect(sheetMoved(500, 500)).toBe(false);
    expect(sheetMoved(500, Number.NaN)).toBe(false);
  });
  it('is told by the page with a sheet raised as with one lowered, and again when the sheet\'s box changes', () => {
    expect(mount).toContain('free = sheetFree(freeArea(w.width, w.height), box.top, w.height);');
    expect(mount).toMatch(/new ResizeObserver\(\(\) => \{\n\s+placeAbove\(\);\n\s+handFree\(\);\n\s+railShow\(\);/);
  });
});

describe('the row of steps on a narrow sheet (decision (1186), R4)', () => {
  it('brings the chosen step to the middle, as far as the ends allow', () => {
    // Seven steps of 70 px in a row 382 wide: 490 in all.
    expect(railAim(0, 70, 382, 490)).toBe(0);
    expect(railAim(210, 70, 382, 490)).toBe(54);
    expect(railAim(420, 70, 382, 490)).toBe(108);
    expect(railAim(140, 70, 382, 382)).toBe(0);
    expect(railAim(Number.NaN, 70, 382, 490)).toBe(0);
  });
  it('says at which edges more waits', () => {
    expect(railEdges(0, 382, 490)).toEqual({ left: false, right: true });
    expect(railEdges(54, 382, 490)).toEqual({ left: true, right: true });
    expect(railEdges(108, 382, 490)).toEqual({ left: true, right: false });
    expect(railEdges(0, 382, 382)).toEqual({ left: false, right: false });
    expect(railEdges(0.5, 382, 382.6)).toEqual({ left: false, right: false });
  });
  it('fades at those edges', () => {
    for (const cls of ['#rail.more-r', '#rail.more-l', '#rail.more-l.more-r']) expect(css).toContain(`[data-layout="sheet"] ${cls}{-webkit-mask-image:`);
    expect(mount).toContain("rail.addEventListener('scroll', railFade, { passive: true });");
  });
});

describe('what a sheet as tall as what it holds must not starve (the touch walk on the merged head, Dec 18)', () => {
  // A sheet whose height is its own (height:auto) gives nothing to share out: a child that takes its height from
  // what is left over stands 0 px high. The Themes previews on a phone did (114 by 0 px in the lead's touch walk).
  const sheetRules = [...css.matchAll(/([^{}]*)\{([^}]*)\}/g)].map((m) => ({ selector: m[1]!.split('*/').pop()!.trim(), body: m[2]! })).filter((r) => r.selector.includes('[data-layout="sheet"]'));
  it('has a sheet of its own height', () => {
    const panel = sheetRules.find((r) => r.selector === '[data-layout="sheet"] #panel' && r.body.includes('max-height'));
    expect(panel?.body).toContain('height:auto;max-height:min(var(--sheet-h),50%)');
  });
  it('gives the Themes previews of a phone their approved shape by themselves', () => {
    const looks = sheetRules.filter((r) => r.selector.includes('[data-size="phone"] .tiles.looks'));
    const of = (end: string): string => looks.find((r) => r.selector.endsWith(end))?.body ?? '';
    expect(of('.tiles.looks')).toContain('flex:none');
    expect(of('.tiles.looks')).toContain('grid-template-columns:repeat(3,minmax(0,1fr))');
    expect(of('.tiles.looks .ph')).toBe('aspect-ratio:114 / 130.7');
    // Nothing of them is a share of the sheet's height.
    for (const r of looks.filter((x) => /\.tiles\.looks( \.tile| \.ph)?$/.test(x.selector))) {
      expect(r.body, r.selector).not.toMatch(/height:100%/);
      expect(r.body, r.selector).not.toMatch(/flex:1 1 0/);
      expect(r.body, r.selector).not.toMatch(/grid-auto-rows:minmax\(0,1fr\)/);
    }
  });
  it('gives the Themes previews of an upright tablet their approved size by themselves', () => {
    // UI-TP1: 271.8 by 339.7 px at 834 px wide. A rem there is 16 * 834 / 760 px; the picture is four wide to five high.
    expect(css).toContain('[data-layout="sheet"][data-size="tablet"] .tiles.looks{--tw:15.48rem}');
    expect(css).toContain('[data-layout="sheet"][data-size="tablet"] .tiles.looks .tile{width:var(--tw)}');
    expect(css).toContain('[data-layout="sheet"] .tiles.portrait .ph{aspect-ratio:4 / 5}');
    const rem = pickLayout(834, 1194).remPx;
    expect(Math.abs(15.48 * rem - 271.8)).toBeLessThan(0.1);
    expect(Math.abs(15.48 * rem * 1.25 - 339.7)).toBeLessThan(0.1);
    // The rule stands after the tablet's rule for every upright tile, so it is the one that holds.
    expect(css.indexOf('[data-size="tablet"] .tiles.looks{--tw:15.48rem}')).toBeGreaterThan(css.indexOf('[data-layout="sheet"][data-size="tablet"] .tiles.portrait{--tw:8.25rem}'));
    // Three stand in sight: three tiles and the two gaps between them are wider than what is left beside a fourth.
    const gap = 0.625 * rem;
    expect(3 * 15.48 * rem + 2 * gap).toBeGreaterThan(834 - 2 * rem - 15.48 * rem);
    expect(2 * 15.48 * rem + 2 * gap + rem).toBeLessThan(834);
  });
  it('lets nothing in a sheet take its height as a share of what the sheet has left', () => {
    // Inside the sheet's body every piece keeps its own height (flex-shrink 0) and none grows from nothing.
    expect(css).toContain('[data-layout="sheet"] .scroll > *,[data-layout="sheet"] .fam > *,[data-layout="sheet"] .fixed > *,[data-layout="sheet"] #content > *{flex-shrink:0}');
    const starved = sheetRules.filter((r) => /(^|;)flex:1 1 0(;|$)/.test(r.body) && !/#content|#rail/.test(r.selector));
    expect(starved.map((r) => r.selector)).toEqual([]);
  });
});
