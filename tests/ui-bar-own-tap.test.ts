// A tap that began on the picture never presses the bar of three (decision (1524), 3).
//
// THE CASE, measured twice by the rooms builder on the 69th (lead/c69 639f1d8b, 390 by finger): ball 791 was just
// hung, its ring drawn and its bar away; the bar's box stood where it last stood, unseen and taking no pointer, with
// the middle of Remove at 235,204. Ball 930 hung at 235,202. One tap at 235,204 gave three events: pointerdown on
// the picture, pointerup on the picture, click on the button Remove. The press had chosen ball 930 when the finger
// lifted, the bar came into sight, and the click of the same tap fell on its Remove: the list went 75 to 74.
//
// The repo's tests have no document and no browser, so that a browser gives the click of a tap to what stands under
// the point at the click is NOT shown here: it is the measured fact above, set down in `tap`. What is shown here is
// the page's answer to that order of events (src/ui/first.ts, barPress), on the rule of the 69th and on the rule of
// now, and that src/ui/mount.ts asks the rule at every way a click reaches a button of the bar.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { barAway, barPress, type BarDown } from '../src/ui/first';

const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
const BUTTONS = ['sel-move', 'sel-copy', 'sel-remove'] as const;
type Button = (typeof BUTTONS)[number];

/** Whether a click on a button of the bar presses it. */
type Rule = (byPointer: boolean, button: string, down: BarDown | null) => boolean;
const NOW: Rule = barPress;
/** The 69th and every build before it: a click on a button of the bar pressed it, whatever began the tap. */
const BEFORE: Rule = () => true;

/** A page with balls hung, one of them selected, and the bar of three standing at its last place. */
function page(rule: Rule) {
  let hung = [791, 930];
  let selected: number | null = 791;
  /** Ball 791 was just hung by a finger: its bar is away (src/ui/first.ts, barAway). */
  let bare = barAway(true, false, false, false);
  let armed: 'move' | 'copy' | null = null;
  let down: BarDown | null = null;
  return {
    hung: (): number[] => hung,
    selected: (): number | null => selected,
    bare: (): boolean => bare,
    armed: (): 'move' | 'copy' | null => armed,
    /** The visitor presses ball `at` itself: it is chosen and its bar shows. */
    choose(at: number): void {
      selected = at;
      bare = false;
    },
    /**
     * One tap of a pointer at a point where button `under` of the bar stands and where ball `ball` hangs behind it.
     * The three events in the measured order. `clickOn` is what the browser hands the click to.
     */
    tap(under: Button, ball: number): void {
      // pointerdown: on the button only where the bar is in sight and takes pointers; else on the picture.
      const onButton = !bare;
      down = { on: onButton ? under : null, seen: onButton };
      // pointerup on the picture: the press chooses the ball, and its bar comes into sight at once.
      if (!onButton) this.choose(ball);
      // click: on what stands under the point now, which is the button.
      this.click(true, under);
    },
    /** A click on button `on` of the bar, by a pointer or by a key. */
    click(byPointer: boolean, on: Button): void {
      if (bare || selected === null) return;
      if (!rule(byPointer, on, down)) return;
      if (on === 'sel-remove') {
        hung = hung.filter((at) => at !== selected);
        selected = null;
      } else armed = on === 'sel-move' ? 'move' : 'copy';
    },
  };
}

/** A row holds on the rule of now and fails on the rule of the 69th. */
function row(run: (rule: Rule) => void): void {
  run(NOW);
  expect(() => run(BEFORE), 'the row does not tell the rule of the 69th from the rule of now').toThrow();
}

describe('one tap on a hung ball under the unseen bar (decision (1524), 4.i and 4.ii)', () => {
  it('under the unseen Remove: the tapped ball is chosen, its bar comes, the list stays', () => {
    row((rule) => {
      const p = page(rule);
      expect(p.bare()).toBe(true);
      p.tap('sel-remove', 930);
      expect(p.hung()).toEqual([791, 930]);
      expect(p.selected()).toBe(930);
      expect(p.bare()).toBe(false);
      expect(p.armed()).toBe(null);
    });
  });
  for (const under of ['sel-move', 'sel-copy'] as const) {
    it(`under the unseen ${under === 'sel-move' ? 'Move' : 'Duplicate'}: the tapped ball is chosen and nothing is armed`, () => {
      row((rule) => {
        const p = page(rule);
        p.tap(under, 930);
        expect(p.armed()).toBe(null);
        expect(p.selected()).toBe(930);
        expect(p.hung()).toEqual([791, 930]);
      });
    });
  }
});

describe('the rule, by finger, mouse and pen alike (decision (1524), 3 and 4.iii)', () => {
  it('a click by a pointer presses a button only if its press fell on that very button while the bar was in sight', () => {
    for (const b of BUTTONS) {
      // The press fell on the picture, or on anything that is not the bar.
      expect(barPress(true, b, { on: null, seen: false })).toBe(false);
      // The press fell on the button, yet the bar was not to be seen.
      expect(barPress(true, b, { on: b, seen: false })).toBe(false);
      // The press fell on another button of the bar and the pointer slid here.
      for (const other of BUTTONS) if (other !== b) expect(barPress(true, b, { on: other, seen: true })).toBe(false);
    }
    // Each of these the 69th pressed.
    for (const b of BUTTONS) expect(BEFORE(true, b, { on: null, seen: false })).toBe(true);
  });
  it('the rule does not ask which pointer: the page hands it no such fact', () => {
    expect(barPress.length).toBe(3);
    expect(mount).not.toMatch(/barPress\([^)]*lastPointer/);
    expect(mount).not.toMatch(/barDown = [^;]*pointerType/);
  });
});

describe('control: the bar in sight does what it did (decision (1524), 4.iv)', () => {
  it('a tap on Remove in sight removes; on Move and on Duplicate in sight arms', () => {
    for (const rule of [NOW, BEFORE]) {
      const p = page(rule);
      p.choose(930);
      p.tap('sel-remove', 930);
      expect(p.hung()).toEqual([791]);
      for (const [b, kind] of [['sel-move', 'move'], ['sel-copy', 'copy']] as const) {
        const q = page(rule);
        q.choose(930);
        q.tap(b, 930);
        expect(q.armed()).toBe(kind);
        expect(q.hung()).toEqual([791, 930]);
      }
    }
  });
  it('Enter or Space on a button, and a reader\'s own activation, press as before: no pointer made that click', () => {
    for (const b of BUTTONS) {
      expect(barPress(false, b, null)).toBe(true);
      expect(barPress(false, b, { on: null, seen: false })).toBe(true);
      expect(barPress(true, b, { on: b, seen: true })).toBe(true);
    }
    const p = page(NOW);
    p.choose(930);
    // The last press of a pointer fell on the picture; then the keys press Remove.
    p.click(false, 'sel-remove');
    expect(p.hung()).toEqual([791]);
  });
  it('where no press was ever heard, as before', () => {
    for (const b of BUTTONS) expect(barPress(true, b, null)).toBe(true);
  });
});

describe('the page asks the rule at every way a click reaches the bar', () => {
  const onClick = mount.slice(mount.indexOf('  const onClick = (e: MouseEvent): void => {'), mount.indexOf('  const onInput = '));
  it('hears every press, before any other listener, and notes the button it fell on and whether the bar was seen', () => {
    expect(mount).toContain("const onBar = e.target instanceof Element ? e.target.closest<HTMLElement>('#marker .mk-bar [data-a]') : null;");
    expect(mount).toContain('barDown = { on: onBar?.dataset.a ?? null, seen: onBar !== null && barSeen() };');
    expect(mount).toContain("window.addEventListener('pointerdown', onAnyDown, { capture: true, passive: true });");
    expect(mount).toContain("const barSeen = (): boolean => !marker.hidden && !marker.hasAttribute('data-bare') && !(Number(getComputedStyle(marker).opacity) <= 0);");
  });
  it('asks at the click on a button itself and at the click beside one, before the button is pressed or given the focus', () => {
    expect(onClick.split('if (el && !barTakes(el, e)) return;').length).toBe(3);
    const own = onClick.indexOf("let el = target.closest<HTMLElement>('[data-a]');\n    // Decision (1524), 3: a tap that began on the picture never presses the bar, whatever stands under its click.\n    if (el && !barTakes(el, e)) return;");
    expect(own).toBeGreaterThan(0);
    const beside = onClick.indexOf("el = near?.closest<HTMLElement>('[data-a]') ?? null;\n      if (el && !barTakes(el, e)) return;\n");
    expect(beside).toBeGreaterThan(own);
    expect(onClick.indexOf('el.focus(')).toBeGreaterThan(beside);
    expect(onClick.indexOf('    act(el);')).toBeGreaterThan(beside);
    // act is called from the click at one place only: no way round the asking.
    expect(onClick.match(/\bact\(/g)).toHaveLength(1);
  });
  it('asks of the bar\'s buttons alone, tells a pointer\'s click from a key\'s, and asks nothing in the film', () => {
    expect(mount).toContain("!!host.film || !el.closest('#marker .mk-bar') || barPress(e.detail > 0 || !!(e as PointerEvent).pointerType, el.dataset.a ?? '', barDown);");
  });
});
