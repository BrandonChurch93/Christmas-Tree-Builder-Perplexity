// THE BRUSH IS THE VISITOR'S OWN (decisions (1514), (1519) and (1528), 3).
//
// Brandon, 12:14 PM MT, Dec 18: "when you select an ornament color and then put the ornament on the tree, it always
// defaults back to red for the next ornament."
//
// The rule. The brush is what the visitor last pressed on the panel, part by part (design, finish, colour, size),
// and nothing else moves it.
//   (a) Every tap that hangs, hangs the brush.
//   (b) A press on a hung ball does not move the brush. While that ball's bar shows the panel marks its kind; else
//       the panel marks the brush.
//   (c) A press on the panel always sets that part of the brush; where a pressed ball's bar shows, that ball takes
//       the part too. The ball just hung takes nothing: it is not yet the panel's ball.
//   A chosen ball that has no place in the window is not the panel's either: the panel marks the brush, a press sets
//   the brush, the ball is untouched and stays chosen ((1519), 5).
//
// The page is not mounted here: the repo's tests have no document. `page` below is the page's own order of calls at
// a tap, at a press in the panel, at Undo, Remove and Fill tree (src/ui/mount.ts), with the rules handed in. The
// rules of the page are src/ui/steps.ts's; the last rows pin that mount.ts asks those very rules at those places.
// THE RULES OF THE 69TH are kept below as they stood, and each row marked so is shown to fail on them.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Design } from '../src/app/design';
import { defaultOrnament } from '../src/app/design';
import { finishesFor, fitKind, releaseCatalogue } from '../src/app/release';
import type { Config } from '../src/core/config';
import type { Kind } from '../src/scenes/placing';
import { firstView } from '../src/scenes/themes';
import { applyFill, applyHang, applyRemove, applyRestyle, type Ctx } from '../src/ui/actions';
import { justHung } from '../src/ui/first';
import { brushTakes, panelBall, restyles, shownKind, type PanelState } from '../src/ui/steps';

const config = raw as unknown as Config;
// The catalogue the page holds: cut to the release list.
const cat = releaseCatalogue(config.catalogue, config.defaults);
const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
const same = (a: Kind, b: Kind): boolean => a.design === b.design && a.finish === b.finish && a.colour === b.colour && a.size === b.size;
const BLUSH = 'Blush';
const BLUE = 'Ice Blue';

interface Rules {
  /** Whether a selected ball is not the panel's. */
  apart(pressed: boolean, inWindow: boolean): boolean;
  /** What the panel marks. */
  marks(s: PanelState): Kind;
  /** The ball a press in the panel changes, or null. */
  changes(s: PanelState): number | null;
  /** Whether the press sets its part of the brush. */
  brushTakes(restyled: boolean): boolean;
}

/** The rules of the page: src/ui/steps.ts. */
const NOW: Rules = {
  apart: (pressed, inWindow) => !panelBall(true, pressed, inWindow, false),
  marks: (s) => shownKind(s),
  changes: (s) => restyles(s, false),
  brushTakes: (restyled) => brushTakes(restyled, false),
};

/**
 * The rules of the 69th and of every build before it, as src/ui/mount.ts and src/ui/steps.ts stood (main 72af349a:
 * mount.ts 930 and 1616, steps.ts 171): the panel marks the selected ball's kind, a press changes the selected ball
 * and then leaves the brush, and the tap hangs the brush.
 */
const BEFORE: Rules = {
  apart: () => false,
  marks: (s) => {
    const o = s.selected === null ? undefined : s.design.ornaments.find((x) => x.at === s.selected);
    if (!o) return s.brush;
    const { at: _at, ...kind } = o;
    return kind;
  },
  changes: (s) => (s.selected !== null && s.design.ornaments.some((o) => o.at === s.selected) ? s.selected : null),
  brushTakes: (restyled) => !restyled,
};

function page(rules: Rules) {
  let d: Design = firstView(cat, config.defaults, config.seed);
  const past: Design[] = [];
  let brush: Kind = fitKind(defaultOrnament(cat), cat);
  let selected: number | null = null;
  let fresh: number | null = null;
  let inWindow = true;
  let step = 'Ornaments';
  const state = (): PanelState => ({
    design: d, step, family: '', brush, selected,
    apart: selected !== null && rules.apart(justHung(fresh, step, selected) === null, inWindow),
  });
  const kindAt = (at: number): Kind => {
    const { at: _at, ...kind } = d.ornaments.find((o) => o.at === at)!;
    return kind;
  };
  const p = {
    marks: (): Kind => rules.marks(state()),
    brush: (): Kind => brush,
    kindAt,
    count: (): number => d.ornaments.length,
    selected: (): number | null => selected,
    /** A ball of the first view that `fits`. */
    old: (fits: (k: Kind) => boolean): number => d.ornaments.find((o) => fits(o))!.at,
    /** A tap on a hung ball (onPoint): it is pressed, and its bar shows. */
    pick(at: number): number {
      expect(d.ornaments.some((o) => o.at === at)).toBe(true);
      fresh = null;
      selected = at;
      return at;
    },
    /** A tap on a free bough (onPoint): the brush is hung at the first free place from `from` on that takes it. */
    tap(from: number): number {
      for (let at = from; at < from + 400; at++) {
        if (d.ornaments.some((o) => o.at === at)) continue;
        const o = applyHang(d, at, brush, ctx) as unknown as { design: Design; at: number };
        if (o.at < 0) continue;
        past.push(d);
        d = o.design;
        selected = o.at;
        fresh = o.at;
        return o.at;
      }
      throw new Error('no free place');
    },
    /** A press on a design, a size, a colour or a finish in the panel (the case 'brush-size' and its fellows). */
    press(field: 'design' | 'size' | 'colour' | 'finish', v: string): void {
      const fitted = fitKind({ ...rules.marks(state()), [field]: v } as Kind, cat);
      const on = rules.changes(state());
      if (on !== null) {
        past.push(d);
        d = applyRestyle(d, on, { [field]: v, finish: fitted.finish } as Partial<Kind>, ctx).design;
      }
      if (rules.brushTakes(on !== null)) brush = fitKind({ ...brush, [field]: v } as Kind, cat);
    },
    /** Undo: the design of before; a selected ball that hangs no longer is selected no longer. */
    undo(): void {
      d = past.pop()!;
      if (selected !== null && !d.ornaments.some((o) => o.at === selected)) selected = null;
    },
    /** Remove on the bar of the chosen ball. */
    remove(): void {
      past.push(d);
      d = applyRemove(d, selected!).design;
      selected = null;
    },
    /** Fill tree: it hangs what the panel marks. */
    fill(): number {
      const o = applyFill(d, rules.marks(state()), ctx) as unknown as { design: Design; added: number };
      past.push(d);
      d = o.design;
      return o.added;
    },
    /** Another step of the panel, and back. */
    away(): void {
      step = 'Lights';
      void state();
      step = 'Ornaments';
    },
    /** The tree is turned so that the selected ball has no place in the window, or turned back. */
    turn(seen: boolean): void {
      inWindow = seen;
    },
    /** Three taps on free boughs: the colours hung, and whether the panel marked the brush after each. */
    three(from: number): { at: number[]; colours: string[]; marked: boolean } {
      const at: number[] = [];
      let marked = true;
      for (let i = 0; i < 3; i++) {
        at.push(p.tap(from + i * 40));
        marked &&= same(p.marks(), brush);
      }
      return { at, colours: at.map((a) => kindAt(a).colour), marked };
    },
  };
  return p;
}

/** A row holds on the page's rules and fails on the 69th's. */
function row(run: (rules: Rules) => void): void {
  run(NOW);
  expect(() => run(BEFORE), 'the row does not tell the rules of the 69th from the page\'s').toThrow();
}

describe('a colour chosen once is the colour of every ball hung after (decision (1528), 6.i and 6.ii)', () => {
  it('fresh page, press Blush, three taps: three Blush, the panel marks Blush after each; press Ice Blue, three taps: three blue', () => {
    row((rules) => {
      const p = page(rules);
      expect(p.marks().colour).not.toBe(BLUSH);
      p.press('colour', BLUSH);
      const a = p.three(300);
      expect(a.colours).toEqual([BLUSH, BLUSH, BLUSH]);
      expect(a.marked).toBe(true);
      expect(p.marks().colour).toBe(BLUSH);
      p.press('colour', BLUE);
      expect(p.marks().colour).toBe(BLUE);
      const b = p.three(440);
      expect(b.colours).toEqual([BLUE, BLUE, BLUE]);
      expect(b.marked).toBe(true);
      // The three Blush are Blush still.
      expect(a.at.map((at) => p.kindAt(at).colour)).toEqual([BLUSH, BLUSH, BLUSH]);
    });
  });

  for (const [field, value] of [['colour', BLUSH], ['size', 'Large'], ['finish', 'Glitter']] as const) {
    it(`hang, press ${value}, two taps: the first ball as it was hung, two of ${value}, the panel marks ${value} from the press on`, () => {
      row((rules) => {
        const p = page(rules);
        const was = p.marks();
        expect(was[field]).not.toBe(value);
        const first = p.tap(300);
        // Nothing moves in the panel at the hang: it marks the brush, which is the kind just hung.
        expect(same(p.marks(), was)).toBe(true);
        p.press(field, value);
        expect(p.marks()[field]).toBe(value);
        expect(same(p.kindAt(first), was)).toBe(true);
        const second = p.tap(first + 40);
        expect(p.marks()[field]).toBe(value);
        const third = p.tap(second + 40);
        expect([second, third].map((at) => p.kindAt(at)[field])).toEqual([value, value]);
        expect(same(p.kindAt(first), was)).toBe(true);
        expect(p.marks()[field]).toBe(value);
      });
    });
  }
});

describe('a press on a hung ball does not move the brush (decision (1528), 3.b to 3.d and 6.iii)', () => {
  // This row holds on the rules of the 69th too: there the tap hung the brush as well. It is the row the rule built
  // at c73f3f9b (the brush takes the kind of the ball pressed) would have broken, and it is kept for that.
  it('brush Blush; press an old champagne ball (the first view has no Gold); tap a bough: the new ball is Blush, the brush is Blush, the old ball is untouched', () => {
    for (const rules of [NOW, BEFORE]) {
      const p = page(rules);
      p.press('colour', BLUSH);
      const gold = p.pick(p.old((k) => k.colour === 'Champagne'));
      const kind = p.kindAt(gold);
      // Its bar shows: the panel marks the gold ball's kind.
      expect(same(p.marks(), kind)).toBe(true);
      const next = p.tap(300);
      expect(p.kindAt(next).colour).toBe(BLUSH);
      expect(p.brush().colour).toBe(BLUSH);
      expect(same(p.kindAt(gold), kind)).toBe(true);
      // The bar is gone: the panel marks the brush again.
      expect(same(p.marks(), p.brush())).toBe(true);
    }
  });

  it('press an old ball, press Glitter, tap a bough: that ball is Glitter; the new ball has the brush\'s design, colour and size, with Glitter', () => {
    row((rules) => {
      const p = page(rules);
      p.press('colour', BLUSH);
      const brush = p.brush();
      expect(brush.finish).not.toBe('Glitter');
      expect(finishesFor(brush.design, cat)).toContain('Glitter');
      const old = p.pick(p.old((k) => k.finish !== 'Glitter' && k.colour !== BLUSH && finishesFor(k.design, cat).includes('Glitter')));
      const kind = p.kindAt(old);
      p.press('finish', 'Glitter');
      expect(same(p.kindAt(old), { ...kind, finish: 'Glitter' })).toBe(true);
      // While its bar shows the panel marks that ball.
      expect(same(p.marks(), { ...kind, finish: 'Glitter' })).toBe(true);
      const next = p.tap(300);
      expect(same(p.kindAt(next), { ...brush, finish: 'Glitter' })).toBe(true);
      expect(same(p.brush(), { ...brush, finish: 'Glitter' })).toBe(true);
    });
  });

  it('a part the brush\'s design does not stand in falls to that design\'s first, as a design always did', () => {
    const p = page(NOW);
    const narrow = cat.ornamentFamilies.flatMap((f) => f.designs).find((d) => !finishesFor(d, cat).includes('Glitter'))!;
    p.press('design', narrow);
    p.press('finish', 'Glitter');
    expect(p.brush().design).toBe(narrow);
    expect(p.brush().finish).toBe(finishesFor(narrow, cat)[0]);
  });
});

describe('a chosen ball turned out of the window (decision (1519), 5 and 7.iii)', () => {
  it('the panel marks the brush, a press sets the brush, the ball is untouched; turned back: its kind again', () => {
    row((rules) => {
      const p = page(rules);
      const old = p.pick(p.old((k) => k.colour === 'Champagne'));
      const kind = p.kindAt(old);
      const brush = p.brush();
      expect(same(p.marks(), kind)).toBe(true);
      p.turn(false);
      expect(same(p.marks(), brush)).toBe(true);
      p.press('size', 'Large');
      expect(same(p.kindAt(old), kind)).toBe(true);
      expect(p.brush().size).toBe('Large');
      expect(p.marks().size).toBe('Large');
      // It stays chosen: turned back, the panel marks its kind again.
      p.turn(true);
      expect(p.selected()).toBe(old);
      expect(same(p.marks(), kind)).toBe(true);
    });
  });
});

describe('the brush holds (decision (1528), 6.iv)', () => {
  it('through another step and back, an Undo, a Remove and Fill tree', () => {
    row((rules) => {
      const p = page(rules);
      p.tap(300);
      p.press('colour', BLUSH);
      const brush = p.brush();
      expect(brush.colour).toBe(BLUSH);
      const held = (): void => {
        expect(same(p.brush(), brush)).toBe(true);
      };
      p.away();
      held();
      const a = p.tap(340);
      expect(p.kindAt(a).colour).toBe(BLUSH);
      p.undo();
      held();
      // After Undo the panel marks what the next tap hangs.
      const marked = p.marks();
      const b = p.tap(340);
      expect(same(p.kindAt(b), marked)).toBe(true);
      // An old ball is pressed and removed.
      p.pick(p.old((k) => k.colour === 'Champagne'));
      p.remove();
      held();
      expect(same(p.marks(), brush)).toBe(true);
      // Fill tree hangs what the panel marks, here the brush, and leaves the brush.
      const before = p.count();
      expect(p.fill()).toBeGreaterThan(0);
      expect(p.count()).toBeGreaterThan(before);
      held();
      expect(p.kindAt(p.tap(380)).colour).toBe(BLUSH);
    });
  });

  it('in the page nothing sets the brush but its first value and the two presses of the panel: no hang, Move, Copy, Remove, Undo, step, Start over or Surprise me', () => {
    const sets = [...mount.matchAll(/^.*\bbrush(?:: Kind)? = .*$/gm)].map((m) => m[0].trim());
    expect(sets).toEqual([
      'let brush: Kind = fitKind(defaultOrnament(cat), cat);',
      'if (brushTakes(on !== null, !!host.film)) brush = fitKind({ ...brush, [field]: v } as Kind, cat);',
      'if (brushTakes(on !== null, !!host.film)) brush = { ...brush, colour };',
    ]);
    // An armed Copy hangs its own ball's kind and is let go without a word to the brush.
    expect(mount).toContain("armed = { kind: 'copy', like };");
  });
});

describe('the size is the brush\'s as the colour is (decision (1545), 2: the phone\'s sheet has the Size row now)', () => {
  it('press Small, three taps: three Small; press Large, two taps: two Large; the three Small are Small still', () => {
    const p = page(NOW);
    expect(p.brush().size).toBe('Medium');
    p.press('size', 'Small');
    const small = [p.tap(300), p.tap(340), p.tap(380)];
    expect(small.map((at) => p.kindAt(at).size)).toEqual(['Small', 'Small', 'Small']);
    expect(p.marks().size).toBe('Small');
    p.press('size', 'Large');
    const large = [p.tap(420), p.tap(460)];
    expect(large.map((at) => p.kindAt(at).size)).toEqual(['Large', 'Large']);
    expect(small.map((at) => p.kindAt(at).size)).toEqual(['Small', 'Small', 'Small']);
    expect(p.brush().size).toBe('Large');
    expect(p.marks().size).toBe('Large');
  });

  it('a pressed old ball takes the press: it is Small, the rest of it as it was; the brush is Small and so is the next ball', () => {
    const p = page(NOW);
    const old = p.pick(p.old((k) => k.size === 'Medium'));
    const kind = p.kindAt(old);
    const brush = p.brush();
    p.press('size', 'Small');
    expect(same(p.kindAt(old), { ...kind, size: 'Small' })).toBe(true);
    expect(same(p.brush(), { ...brush, size: 'Small' })).toBe(true);
    const next = p.tap(300);
    expect(same(p.kindAt(next), { ...brush, size: 'Small' })).toBe(true);
    expect(same(p.kindAt(old), { ...kind, size: 'Small' })).toBe(true);
  });

  it('the ball just hung takes nothing; pressed, it takes the press', () => {
    const p = page(NOW);
    const was = p.brush();
    const first = p.tap(300);
    p.press('size', 'Small');
    // Just hung, not pressed: it is as it was hung, and the brush alone took the size.
    expect(same(p.kindAt(first), was)).toBe(true);
    expect(p.brush().size).toBe('Small');
    const second = p.tap(first + 40);
    expect(p.kindAt(second).size).toBe('Small');
    // Pressed by the visitor it is the panel's: the same press now changes it.
    p.pick(first);
    expect(p.kindAt(first).size).toBe('Medium');
    p.press('size', 'Small');
    expect(same(p.kindAt(first), { ...was, size: 'Small' })).toBe(true);
    expect(p.brush().size).toBe('Small');
  });
});

describe('the rules, one by one', () => {
  it('ball or brush from three facts: the ball\'s only where one is chosen, the visitor pressed it, and it has a place in the window', () => {
    expect(panelBall(true, true, true, false)).toBe(true);
    expect(panelBall(true, false, true, false)).toBe(false);
    expect(panelBall(true, true, false, false)).toBe(false);
    expect(panelBall(true, false, false, false)).toBe(false);
    for (const pressed of [true, false]) for (const seen of [true, false]) expect(panelBall(false, pressed, seen, false)).toBe(false);
  });

  it('a press always sets its part of the brush', () => {
    expect(brushTakes(false, false)).toBe(true);
    expect(brushTakes(true, false)).toBe(true);
  });

  it('in the film all is as it always was: the selected ball is the panel\'s, and a press on it leaves the brush', () => {
    for (const pressed of [true, false]) for (const seen of [true, false]) expect(panelBall(true, pressed, seen, true)).toBe(true);
    expect(panelBall(false, true, true, true)).toBe(false);
    expect(brushTakes(true, true)).toBe(false);
    expect(brushTakes(false, true)).toBe(true);
    const d = firstView(cat, config.defaults, config.seed);
    const brush = fitKind(defaultOrnament(cat), cat);
    const at = d.ornaments[0]!.at;
    const s: PanelState = { design: d, step: 'Ornaments', family: '', brush, selected: at };
    expect(restyles({ ...s, apart: true }, true)).toBe(at);
    expect(restyles({ ...s, apart: true }, false)).toBe(null);
    expect(restyles(s, false)).toBe(at);
    expect(restyles({ ...s, selected: null }, false)).toBe(null);
  });
});

describe('the page asks these rules where it hangs, where a press lands, and for the mouse\'s ring', () => {
  it('every tap that hangs, hangs the brush, and the mouse\'s ring is asked with the brush (an armed Copy as before)', () => {
    expect(mount).toContain('const o = applyHang(d, at, armed ? armed.like : brush, ctx);');
    expect(mount).toContain("const kind = armed?.kind === 'move' ? null : armed ? armed.like : brush;");
  });

  it('asks at each press which ball it changes, and sets the brush\'s part beside it', () => {
    expect(mount.split('const on = restyles(state(), !!host.film);').length).toBe(3);
    expect(mount).toContain('if (on !== null) commit(applyRestyle(d, on, change, ctx));');
    expect(mount).toContain('if (on !== null) commit(applyRestyle(d, on, { colour }, ctx), a);');
    expect(mount).not.toContain('applyRestyle(d, view.selected');
    expect(mount.split('if (brushTakes(on !== null, !!host.film)) brush = ').length).toBe(3);
  });

  it('knows the three facts: chosen, pressed (the ball just hung is not), in the window (where its ring is drawn)', () => {
    expect(mount).toContain('selected: v.selected, apart: ballApart(v) };');
    expect(mount).toContain('v.selected !== null && !panelBall(true, justHung(fresh, v.step, v.selected) === null, !chosenUnseen, !!host.film);');
    expect(mount).toContain('chosenUnseen = !host.film && !!o && !!host.place && !p;');
    // The panel is drawn anew when the fact changes: it is in the view's mark, and a press on the ball draws it.
    expect(mount).toMatch(/const mark = `[^`]*\|\$\{ballApart\(v\)\}`;/);
    expect(mount).toContain('if (!host.film) drawContent();');
  });
});
