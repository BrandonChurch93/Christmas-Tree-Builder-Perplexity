// The first visit's hint, the zoom pill on every layout, the guards of the picture and who may carry a ball
// (decisions (1171), C and (1185), A.1 and A.3).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GUARDED_EVENTS } from '../src/app/input';
import { keyed } from '../src/app/gestures';
import { copy } from '../src/ui/copy';
import { FIRST_KEY, firstWords, gesturedBefore, mayCarry, mouseOver, rememberGesture } from '../src/ui/first';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const mount = read('../src/ui/mount.ts');
const css = read('../src/ui/ui.css');
const input = read('../src/app/input.ts');

describe('who may carry a ball (decision (1185), A.1)', () => {
  const others = ['Themes', 'Tree', 'Lights', 'Garland', 'Topper', 'Base', 'Room'];
  it('(a) outside the Ornaments step a drag never carries a ball, by touch or by mouse', () => {
    for (const step of others) {
      for (const pointer of ['touch', 'mouse', 'pen']) {
        expect(mayCarry(step, pointer, null, 7)).toBe(false);
        expect(mayCarry(step, pointer, 7, 7)).toBe(false);
      }
    }
  });
  it('(b) in the Ornaments step a finger carries a ball only when that ball is the selected one', () => {
    expect(mayCarry('Ornaments', 'touch', null, 7)).toBe(false);
    expect(mayCarry('Ornaments', 'touch', 8, 7)).toBe(false);
    expect(mayCarry('Ornaments', 'touch', 7, 7)).toBe(true);
  });
  it('(c) in the Ornaments step a mouse carries the ball its drag began on, as before', () => {
    expect(mayCarry('Ornaments', 'mouse', null, 7)).toBe(true);
    expect(mayCarry('Ornaments', 'mouse', 8, 7)).toBe(true);
    expect(mayCarry('Ornaments', 'pen', null, 7)).toBe(true);
  });
  it('the page asks the rule before it takes hold, with the kind of the pointer that last went down', () => {
    const from = mount.indexOf('    grab(x, y) {');
    const grab = mount.slice(from, mount.indexOf('\n    },', from));
    expect(grab).toContain('if (!mayCarry(host.view().step, lastPointer, host.view().selected, at)) return false;');
    expect(grab.indexOf('mayCarry(')).toBeLessThan(grab.indexOf('carried = {'));
    expect(mount).toContain("lastPointer = e.pointerType || 'mouse';");
    expect(mount).toContain("window.addEventListener('pointerdown', onAnyDown, { capture: true, passive: true });");
  });
});

describe("the first visit's hint (decision (1171), C.2)", () => {
  it('says what a drag and two fingers do by touch, and what a drag and the wheel do by mouse: only what is true now', () => {
    expect(firstWords(true, copy.added)).toBe('Drag to rotate, pinch to zoom');
    expect(firstWords(false, copy.added)).toBe('Drag to rotate, scroll to zoom');
    for (const words of [copy.added.firstTouch, copy.added.firstMouse]) {
      expect(words.length).toBeLessThanOrEqual(35);
      // No word of a double tap until it is built (decision (1185), A.3).
      expect(words).not.toMatch(/double|twice/i);
    }
  });
  it('is remembered under one short key, and a browser that keeps nothing is no fault', () => {
    const kept = new Map<string, string>();
    const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
    expect(gesturedBefore(store)).toBe(false);
    rememberGesture(store);
    expect(kept.get(FIRST_KEY)).toBe('1');
    expect(gesturedBefore(store)).toBe(true);
    const refused = {
      getItem: (): string => {
        throw new Error('refused');
      },
      setItem: (): void => {
        throw new Error('refused');
      },
    };
    expect(gesturedBefore(refused)).toBe(false);
    expect(() => rememberGesture(refused)).not.toThrow();
    expect(gesturedBefore(null)).toBe(false);
    expect(() => rememberGesture(null)).not.toThrow();
  });
  it('never shows in the film, and goes at the first gesture: a drag past the slop, a second finger, the wheel, a key, the pill', () => {
    expect(mount).toContain('let gestured = !!host.film || gesturedBefore();');
    expect(css).toMatch(/#app\.film \.pill\.zoom \.first,#app\.film #hint,[^{]*\{display:none !important\}/);
    expect(mount).toContain("const first = !gestured && !keys && !waits && !hang ? firstWords(coarse, copy.added) : null;");
    expect(mount).toContain("$('#hint').toggleAttribute('data-first', first !== null);");
    expect(mount).toContain('if (dx * dx + dy * dy > CLICK_SLOP * CLICK_SLOP) firstGesture();');
    expect(mount).toContain('if (pressed && pressed.id !== e.pointerId) firstGesture();');
    expect(mount).toContain('if (onPicture(e)) firstGesture();');
    expect(mount).toContain('if (keyed({ turn: 0, tilt: 0, closer: 0 }, key) !== null) firstGesture();');
    expect(mount).toMatch(/case 'zoom': \{\n\s+firstGesture\(\);/);
  });
  it('gives the three presses of the zoom pill a finger\'s size by touch on every layout, and not in the film', () => {
    expect(css).toContain('@media (pointer:coarse){#app:not(.film):not([data-layout="sheet"]) .pill.zoom{height:calc(var(--touch,2.75rem) + .25rem)}');
    expect(css).toContain('#app:not(.film) .pill.zoom .ib{width:var(--touch,2.75rem);height:var(--touch,2.75rem)}');
    // The wider pill must not cover the hint: by touch on the desk's layout the hint stands over the pill's row.
    expect(css).toContain('#app:not(.film)[data-layout="compact"] #hint{bottom:calc(var(--touch,2.75rem) + 2rem)}}');
  });
  it('shows on the sheet too, above the sheet, and only there until the first gesture', () => {
    expect(css).toContain('[data-layout="sheet"] #hint:not([data-first])');
    expect(css).toContain('[data-layout="sheet"] #hint[data-first]{bottom:calc(var(--sheet-now,var(--sheet-h)) + 1rem)');
    expect(mount).toContain("app.style.setProperty('--sheet-now', told);");
  });
  it('tells the height the sheet stands at under a name of its own: the sheet takes its most from --sheet-h', () => {
    // Told under the sheet's own name, the sheet grew to what it was told and covered the window (a walk, 390 by 844).
    expect(css).toContain('[data-layout="sheet"] #panel{left:0;right:0;top:auto;bottom:0;width:auto;height:auto;max-height:min(var(--sheet-h),50%)');
    expect(mount).not.toContain("setProperty('--sheet-h'");
    // And it is told when the sheet's own box changes: at the mount the page still loads and the sheet has no box.
    expect(mount).toMatch(/new ResizeObserver\(\(\) => \{\n\s+placeAbove\(\);/);
    expect(mount).toContain("sheetWatch?.observe($('#panel'));");
    expect(mount).toContain('sheetWatch?.disconnect();');
    expect(mount).toContain("if (layout.layout === 'sheet' && box.height <= 0) return;");
  });
});

describe('minus, plus and the first view on the page, in every layout (decisions (1171), C.2 and (1185), A.3)', () => {
  it('the pill has the three presses, and the first-view press brings turn, tilt and closeness back together', () => {
    expect(mount).toContain('data-a="zoom" data-v="0">${icon(\'first\')}</button>');
    expect(mount).toContain('data-a="zoom" data-v="-">${icon(\'minus\')}</button>');
    expect(mount).toContain('data-a="zoom" data-v="+">${icon(\'plus\')}</button>');
    expect(keyed({ turn: 123, tilt: -7, closer: 0.6 }, '0')).toEqual({ turn: 0, tilt: 0, closer: 0 });
    expect(copy.added.firstView).toBe('Back to the first view');
  });
  it('no layout hides the pill; on the sheet it stands above the sheet and each press is a whole touch target', () => {
    expect(css).not.toMatch(/\[data-layout="compact"\] \.pill\.zoom[,{]/);
    expect(css).not.toMatch(/\[data-layout="sheet"\] #hud-br[,{][^}]*display:none/);
    expect(css).toContain('[data-layout="sheet"] #hud-br{bottom:calc(var(--sheet-now,var(--sheet-h)) + .75rem)');
    expect(css).toContain('[data-layout="sheet"] .pill.zoom .ib{width:var(--touch,2.75rem);height:var(--touch,2.75rem)}');
  });
});

describe('the picture keeps its touches (decision (1171), C.2)', () => {
  it('by the sheet of styles: no scroll, zoom, selection or callout begins on the canvas', () => {
    expect(css).toMatch(/canvas#view\{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none/);
  });
  it("by script: Safari's pinch of the page and a finger's scroll are called off, and a finger's long press opens no menu", () => {
    expect([...GUARDED_EVENTS]).toEqual(['gesturestart', 'gesturechange', 'gestureend', 'touchmove']);
    expect(input).toContain('for (const name of GUARDED_EVENTS) canvas.addEventListener(name, guard, { passive: false });');
    expect(input).toContain('for (const name of GUARDED_EVENTS) canvas.removeEventListener(name, guard);');
    expect(input).toContain('if (finger && e.cancelable) e.preventDefault();');
    expect(input).toContain("canvas.style.touchAction = 'none';");
  });
});

describe('the pointer says what a drag begun there does (decision (1191), B.2)', () => {
  it('over a hung ball in the Ornaments step it is a ball; over a free place, and in every other step, it is not', () => {
    expect(mouseOver('Ornaments', 7, true, null)).toBe('ball');
    expect(mouseOver('Ornaments', 7, true, 3)).toBe('ball');
    expect(mouseOver('Ornaments', 7, false, null)).toBe('');
    expect(mouseOver('Ornaments', null, false, null)).toBe('');
    for (const step of ['Themes', 'Tree', 'Lights', 'Garland', 'Topper', 'Base', 'Room']) expect(mouseOver(step, 7, true, 7)).toBe('');
  });
  it('the shapes are the style sheet\'s: a hand that turns, a closed hand while it turns, the arrows over a ball', () => {
    expect(css).toContain('canvas#view{cursor:grab}');
    expect(css).toContain('canvas#view[data-hold]{cursor:grabbing}');
    expect(css).toContain('canvas#view[data-over="ball"]{cursor:move}');
    // The ball's shape is written after the held one, so it stands through a carry.
    expect(css.indexOf('canvas#view[data-over="ball"]')).toBeGreaterThan(css.indexOf('canvas#view[data-hold]'));
  });
  it('the page looks once a frame at most, by the mouse alone with no button down, and only in the Ornaments step', () => {
    expect(mount).toContain("if (e.pointerType === 'mouse' && e.buttons === 0 && onPicture(e)) {");
    expect(mount).toContain('if (!shapeTick) shapeTick = requestAnimationFrame(shapeNow);');
    expect(mount).toContain("if (clear() && v.step === 'Ornaments') {");
    expect(mount).toContain('over = mouseOver(v.step, at, at !== null && store.get().ornaments.some((o) => o.at === at), v.selected);');
  });
});

describe('full screen on the laptop too (decision (1191), B.1)', () => {
  it('the compact layout no longer hides the press, the sheet still does, and a browser that cannot fill the screen shows none', () => {
    expect(css).not.toContain('[data-layout="compact"] .only-wide');
    expect(css).toContain('[data-layout="sheet"] .only-land,[data-layout="sheet"] .only-wide');
    expect(mount).toContain("if (document.fullscreenEnabled === false) app.querySelector<HTMLElement>('[data-a=\"full\"]')?.setAttribute('hidden', '');");
  });
});
