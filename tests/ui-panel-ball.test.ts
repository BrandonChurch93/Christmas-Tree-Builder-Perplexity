// The panel and the brush do not part (decisions (1514), 5 and (1519), 2 to 7).
//
// (a) At every tap that hangs, the ball hung has the size, the finish and the colour the panel marks at that moment.
// (b) A press changes a ball only when the visitor pressed that ball and it has a place in the window.
//
// The page is not mounted here: the repo's tests have no document. `page` below is the page's own order of calls at
// a tap, at a press in the panel and at Undo (src/ui/mount.ts: onPoint, the case 'brush-size' and its three
// fellows, state), with the rules handed in. The rules of the page are src/ui/steps.ts's; the last rows pin that
// mount.ts asks those very rules at those places. THE RULES OF THE 69TH are kept below as they stood, and every row
// is shown to fail on them.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Design } from '../src/app/design';
import { defaultOrnament } from '../src/app/design';
import { fitKind } from '../src/app/release';
import type { Config } from '../src/core/config';
import type { Kind } from '../src/scenes/placing';
import { firstView } from '../src/scenes/themes';
import { applyHang, applyRestyle, type Ctx } from '../src/ui/actions';
import { justHung } from '../src/ui/first';
import { sameKind } from '../src/ui/land';
import { hangKind, panelBall, restyles, shownKind, type PanelState } from '../src/ui/steps';

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');

interface Rules {
  /** Whether a selected ball is not the panel's. */
  apart(pressed: boolean, inWindow: boolean): boolean;
  /** What the panel marks. */
  marks(s: PanelState): Kind;
  /** What a tap hangs. */
  hangs(s: PanelState): Kind;
  /** The ball a press in the panel changes, or null where it sets the brush. */
  changes(s: PanelState): number | null;
  /** Whether the brush takes the kind just hung. */
  brushFollows: boolean;
}

/** The rules of the page: src/ui/steps.ts. */
const NOW: Rules = {
  apart: (pressed, inWindow) => !panelBall(true, pressed, inWindow, false),
  marks: (s) => shownKind(s),
  hangs: (s) => hangKind(s, false),
  changes: (s) => restyles(s, false),
  brushFollows: true,
};

/**
 * The rules of the 69th and of every build before it, as src/ui/mount.ts and src/ui/steps.ts stood (main 72af349a:
 * mount.ts 930 and 1616, steps.ts 171): the panel marks the selected ball's kind, a press changes the selected ball,
 * and the tap hangs the brush.
 */
const BEFORE: Rules = {
  apart: () => false,
  marks: (s) => {
    const o = s.selected === null ? undefined : s.design.ornaments.find((x) => x.at === s.selected);
    if (!o) return s.brush;
    const { at: _at, ...kind } = o;
    return kind;
  },
  hangs: (s) => s.brush,
  changes: (s) => (s.selected !== null && s.design.ornaments.some((o) => o.at === s.selected) ? s.selected : null),
  brushFollows: false,
};

function page(rules: Rules) {
  let d: Design = firstView(cat, config.defaults, config.seed);
  const past: Design[] = [];
  let brush: Kind = fitKind(defaultOrnament(cat), cat);
  let selected: number | null = null;
  let fresh: number | null = null;
  let inWindow = true;
  const state = (): PanelState => ({
    design: d, step: 'Ornaments', family: '', brush, selected,
    apart: selected !== null && rules.apart(justHung(fresh, 'Ornaments', selected) === null, inWindow),
  });
  const kindAt = (at: number): Kind => {
    const { at: _at, ...kind } = d.ornaments.find((o) => o.at === at)!;
    return kind;
  };
  return {
    marks: (): Kind => rules.marks(state()),
    brush: (): Kind => brush,
    kindAt,
    count: (): number => d.ornaments.length,
    selected: (): number | null => selected,
    old: (): number => d.ornaments[0]!.at,
    /** A tap on the tree (onPoint): on a hung ball it is pressed; on a free place a ball is hung, from `from` on. */
    tap(from: number): number {
      if (d.ornaments.some((o) => o.at === from)) {
        fresh = null;
        selected = from;
        return from;
      }
      for (let at = from; at < from + 400; at++) {
        if (d.ornaments.some((o) => o.at === at)) continue;
        const kind = rules.hangs(state());
        const o = applyHang(d, at, kind, ctx) as unknown as { design: Design; at: number };
        if (o.at < 0) continue;
        past.push(d);
        d = o.design;
        if (rules.brushFollows) brush = kind;
        selected = o.at;
        fresh = o.at;
        return o.at;
      }
      throw new Error('no free place');
    },
    /** A press on a size, a colour or a finish in the panel (the case 'brush-size' and its fellows). */
    press(field: 'size' | 'colour' | 'finish', v: string): void {
      const fitted = fitKind({ ...rules.marks(state()), [field]: v } as Kind, cat);
      const change = { [field]: v, finish: fitted.finish } as Partial<Kind>;
      const on = rules.changes(state());
      if (on !== null) {
        past.push(d);
        d = applyRestyle(d, on, change, ctx).design;
      } else brush = { ...brush, ...change };
    },
    /** Undo: the design of before; a selected ball that hangs no longer is selected no longer. */
    undo(): void {
      d = past.pop()!;
      if (selected !== null && !d.ornaments.some((o) => o.at === selected)) selected = null;
    },
    /** The tree is turned so that the selected ball has no place in the window, or turned back. */
    turn(seen: boolean): void {
      inWindow = seen;
    },
  };
}

const PRESSES = [['size', 'Large'], ['colour', cat.colours[3]![0]], ['finish', 'Glitter']] as const;
/** A row holds on the page's rules and fails on the 69th's. */
function row(run: (rules: Rules) => void): void {
  run(NOW);
  expect(() => run(BEFORE), 'the row does not tell the rules of the 69th from the page\'s').toThrow();
}

describe('the ball just hung is not yet the panel\'s ball (decision (1519), 7.i)', () => {
  for (const [field, value] of PRESSES) {
    it(`hang, press ${value}, tap: the first ball stays as it was hung, the second is ${value}, the panel marks ${value} from the press on`, () => {
      row((rules) => {
        const p = page(rules);
        const was = p.marks();
        expect(was[field]).not.toBe(value);
        const first = p.tap(300);
        // Nothing moves in the panel at the hang: it marks the kind just hung.
        expect(sameKind(p.marks(), was)).toBe(true);
        p.press(field, value);
        expect(p.marks()[field]).toBe(value);
        expect(sameKind(p.kindAt(first), was)).toBe(true);
        const marked = p.marks();
        const second = p.tap(first + 40);
        expect(sameKind(p.kindAt(second), marked)).toBe(true);
        expect(p.kindAt(second)[field]).toBe(value);
        expect(sameKind(p.kindAt(first), was)).toBe(true);
        expect(p.marks()[field]).toBe(value);
        // Undo: the second ball is gone, and the panel marks what the next tap hangs (7.iv).
        p.undo();
        const then = p.marks();
        expect(then[field]).toBe(value);
        expect(sameKind(p.kindAt(p.tap(first + 40)), then)).toBe(true);
      });
    });
  }

  it('three red, press the fourth colour, three more: three of the one and three of the other', () => {
    row((rules) => {
      const p = page(rules);
      const red = p.marks().colour;
      const gold = cat.colours[3]![0];
      const hung = [p.tap(300), p.tap(340), p.tap(380)];
      p.press('colour', gold);
      hung.push(p.tap(420), p.tap(460), p.tap(500));
      expect(hung.map((at) => p.kindAt(at).colour)).toEqual([red, red, red, gold, gold, gold]);
    });
  });
});

describe('a ball the visitor pressed is the panel\'s ball (decision (1519), 7.ii)', () => {
  it('press an old ball, press another finish, tap a bough: that ball has the finish, the new ball has its kind, the brush has taken it', () => {
    row((rules) => {
      const p = page(rules);
      const old = p.tap(p.old());
      const kind = p.kindAt(old);
      // The panel marks the pressed ball's kind, which is not the brush's.
      expect(sameKind(p.marks(), kind)).toBe(true);
      expect(sameKind(kind, p.brush())).toBe(false);
      const finish = cat.finishes.find((f) => f !== kind.finish && fitKind({ ...kind, finish: f }, cat).finish === f)!;
      p.press('finish', finish);
      expect(p.kindAt(old).finish).toBe(finish);
      const marked = p.marks();
      expect(sameKind(marked, { ...kind, finish })).toBe(true);
      const next = p.tap(300);
      expect(next).not.toBe(old);
      expect(sameKind(p.kindAt(next), marked)).toBe(true);
      expect(sameKind(p.brush(), marked)).toBe(true);
      // Undo: the new ball is gone; the panel marks what the next tap hangs (7.iv).
      p.undo();
      const then = p.marks();
      expect(sameKind(p.kindAt(p.tap(300)), then)).toBe(true);
    });
  });
});

describe('a chosen ball turned out of the window (decision (1519), 5 and 7.iii)', () => {
  it('the panel marks the brush, a press sets the brush, the ball is untouched; turned back: its kind again', () => {
    row((rules) => {
      const p = page(rules);
      const old = p.tap(p.old());
      const kind = p.kindAt(old);
      const brush = p.brush();
      expect(sameKind(p.marks(), kind)).toBe(true);
      p.turn(false);
      expect(sameKind(p.marks(), brush)).toBe(true);
      p.press('size', 'Large');
      expect(sameKind(p.kindAt(old), kind)).toBe(true);
      expect(p.brush().size).toBe('Large');
      expect(p.marks().size).toBe('Large');
      // It stays chosen: turned back, the panel marks its kind again, and a press changes it.
      p.turn(true);
      expect(p.selected()).toBe(old);
      expect(sameKind(p.marks(), kind)).toBe(true);
      // Out of sight again, a tap hangs what the panel marks there: the brush. Undo: the same holds (7.iv).
      p.turn(false);
      const marked = p.marks();
      const next = p.tap(300);
      expect(sameKind(p.kindAt(next), marked)).toBe(true);
      p.undo();
      const then = p.marks();
      expect(sameKind(p.kindAt(p.tap(300)), then)).toBe(true);
    });
  });
});

describe('the one function: ball or brush from three facts', () => {
  it('is the ball\'s only where one is chosen, the visitor pressed it, and it has a place in the window', () => {
    expect(panelBall(true, true, true, false)).toBe(true);
    expect(panelBall(true, false, true, false)).toBe(false);
    expect(panelBall(true, true, false, false)).toBe(false);
    expect(panelBall(true, false, false, false)).toBe(false);
    for (const pressed of [true, false]) for (const seen of [true, false]) expect(panelBall(false, pressed, seen, false)).toBe(false);
  });

  it('in the film is as it always was: the selected ball is the panel\'s, the tap hangs the brush', () => {
    for (const pressed of [true, false]) for (const seen of [true, false]) expect(panelBall(true, pressed, seen, true)).toBe(true);
    expect(panelBall(false, true, true, true)).toBe(false);
    const d = firstView(cat, config.defaults, config.seed);
    const brush = fitKind(defaultOrnament(cat), cat);
    const at = d.ornaments[0]!.at;
    const s: PanelState = { design: d, step: 'Ornaments', family: '', brush, selected: at };
    expect(hangKind(s, true)).toBe(brush);
    expect(sameKind(hangKind(s, false), brush)).toBe(false);
    expect(restyles({ ...s, apart: true }, true)).toBe(at);
    expect(restyles({ ...s, apart: true }, false)).toBe(null);
    expect(restyles(s, false)).toBe(at);
    expect(restyles({ ...s, selected: null }, false)).toBe(null);
  });
});

describe('the page asks these rules where it hangs, where a press lands, and for the mouse\'s ring', () => {
  it('hangs the kind the panel marks, and the brush takes it; not in the film', () => {
    expect(mount).toContain('const kind = armed ? armed.like : hangKind(state(), !!host.film);');
    expect(mount).toContain('const o = applyHang(d, at, kind, ctx);');
    expect(mount).toContain('if (!host.film) brush = kind;');
    expect(mount).not.toContain('armed ? armed.like : brush');
  });

  it('asks at each press which ball it changes, or the brush', () => {
    expect(mount.split('const on = restyles(state(), !!host.film);').length).toBe(3);
    expect(mount).toContain('if (on !== null) commit(applyRestyle(d, on, change, ctx));');
    expect(mount).toContain('if (on !== null) commit(applyRestyle(d, on, { colour }, ctx), a);');
    expect(mount).not.toContain('applyRestyle(d, view.selected');
  });

  it('knows the three facts: chosen, pressed (the ball just hung is not), in the window (where its ring is drawn)', () => {
    expect(mount).toContain('selected: v.selected, apart: ballApart(v) };');
    expect(mount).toContain('v.selected !== null && !panelBall(true, justHung(fresh, v.step, v.selected) === null, !chosenUnseen, !!host.film);');
    expect(mount).toContain('chosenUnseen = !host.film && !!o && !!host.place && !p;');
    // The panel is drawn anew when the fact changes: it is in the view's mark, and a press on the ball draws it.
    expect(mount).toMatch(/const mark = `[^`]*\|\$\{ballApart\(v\)\}`;/);
    expect(mount).toContain('if (!host.film) drawContent();');
  });

  it('hands the mouse\'s ring the same kind, told apart by what it says', () => {
    expect(mount).toContain("const kind = armed?.kind === 'move' ? null : armed ? armed.like : hangKind(state(), false);");
    expect(mount).toContain('!sameKind(landOf.kind, kind)');
    const a = fitKind(defaultOrnament(cat), cat);
    expect(sameKind(a, { ...a })).toBe(true);
    expect(sameKind(a, { ...a, size: 'Large' })).toBe(false);
    expect(sameKind(a, null)).toBe(false);
    expect(sameKind(null, null)).toBe(true);
  });
});
