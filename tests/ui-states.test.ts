// The states of the controls (kit/02-SUBJECT.md, The app, Layout and controls): every control has rest, hover, focus,
// pressed, selected and disabled drawn. The style sheet is read as text, so no browser is needed: for every kind of
// control there must be a rule for the pointer over it and a rule for the press, one rule for the focus of them all and
// one for a disabled button. A new kind of control is added to the table here with its rules.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface Rule {
  selectors: string[];
  body: string;
}

const css = readFileSync('src/ui/ui.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules: Rule[] = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
  selectors: (m[1] as string).split(',').map((s) => s.trim()),
  body: (m[2] as string).trim(),
}));

/** The kinds of control the interface draws: a name for the failure line, the selector every rule of the kind holds, and whether one of the kind can be the chosen one. */
const KINDS: { name: string; base: string; selected: string | null }[] = [
  { name: 'a step of the rail', base: '#rail button', selected: '#rail button.on' },
  { name: 'a tile', base: '.tile', selected: '.tile.on' },
  { name: 'a chip', base: '.chip', selected: '.chip.on' },
  { name: 'a segment', base: '.seg button', selected: '.seg button.on' },
  { name: 'a stepper button', base: '.step button', selected: null },
  { name: 'a finish', base: '.fin button', selected: '.fin button.on' },
  { name: 'a colour', base: '.sw button', selected: '.sw button.on' },
  { name: 'the colour picker', base: '.sw .any', selected: '.sw .any.on' },
  { name: 'a switch row', base: '.tg', selected: '.switch.on' },
  { name: 'a slider', base: '.sld input[type="range"]', selected: null },
  { name: 'a button of the foot', base: '.btn', selected: null },
  { name: 'a round button', base: 'button.ib', selected: null },
  { name: 'a pill that is a button', base: 'button.pill', selected: null },
  { name: 'the shutter', base: '.shutter', selected: null },
  { name: "the sheet's own action", base: '.sec-act', selected: null },
  { name: "the sheet's handle", base: '.grab', selected: null },
  { name: 'Start over as a row', base: '.over-row button.quiet', selected: null },
  { name: 'Start over as a tile', base: '.over-tile', selected: null },
  { name: 'a shot of the review menu', base: '#menu ol button', selected: 'li.on button' },
];

const has = (base: string, state: string): boolean =>
  rules.some((r) => r.body !== '' && r.selectors.some((s) => s.includes(base) && s.includes(state)));

describe('the states of the controls', () => {
  it('draws the pointer over every kind of control', () => {
    expect(KINDS.filter((k) => !has(k.base, ':hover')).map((k) => k.name)).toEqual([]);
  });

  it('draws the press on every kind of control', () => {
    expect(KINDS.filter((k) => !has(k.base, ':active')).map((k) => k.name)).toEqual([]);
  });

  it('draws the press over the pointer: no rule for the pointer of a kind stands after the rule for its press', () => {
    // A control pressed with a mouse is under the pointer too. Of two rules of one weight the later is drawn, so a
    // rule for the pointer that stands after the rule for the press of the same control would hide the press.
    const bare = (s: string, state: string): string => s.replace(state, '').replace(':not(:disabled)', '');
    const props = (body: string): string[] => body.split(';').map((d) => d.split(':')[0]?.trim() ?? '').filter(Boolean);
    const hidden: string[] = [];
    rules.forEach((press, at) => {
      for (const s of press.selectors.filter((x) => x.includes(':active'))) {
        for (const later of rules.slice(at + 1)) {
          const same = later.selectors.some((x) => x.includes(':hover') && bare(x, ':hover') === bare(s, ':active'));
          if (same && props(later.body).some((p) => props(press.body).includes(p))) hidden.push(s);
        }
      }
    });
    expect(hidden).toEqual([]);
  });

  it('draws a press that is not the same as the pointer over the control', () => {
    const bare = (s: string, state: string): string => s.replace(state, '').replace(':not(:disabled)', '');
    // A rule of the press counts as the pointer's when a rule for the pointer on the same piece says the same. A
    // control is drawn alike in both only when every rule of its press is such a one (a switch row lights its words
    // in both, and its switch in the press alone).
    const twin = (s: string, body: string): boolean => {
      const over = rules.filter((r) => r.selectors.some((x) => x.includes(':hover') && bare(x, ':hover') === bare(s, ':active')));
      return over.length > 0 && over.every((r) => r.body === body);
    };
    const control = (s: string): string => bare(s.slice(0, s.indexOf(':active')), '');
    const pressed = rules.flatMap((r) => r.selectors.filter((x) => x.includes(':active')).map((s) => ({ s, body: r.body })));
    const same = [...new Set(pressed.map((p) => control(p.s)))].filter((c) => pressed.filter((p) => control(p.s) === c).every((p) => twin(p.s, p.body)));
    expect(same).toEqual([]);
  });

  it('says and draws whether the page fills the screen, on the full screen button', () => {
    const mount = readFileSync('src/ui/mount.ts', 'utf8');
    expect(mount.includes("document.addEventListener('fullscreenchange', onFull)")).toBe(true);
    expect(mount.includes("document.removeEventListener('fullscreenchange', onFull)")).toBe(true);
    expect(mount.includes(`setAttribute('aria-pressed', String(!!document.fullscreenElement))`)).toBe(true);
    expect(rules.some((r) => r.selectors.includes('button.ib[aria-pressed="true"]') && r.body.includes('background:'))).toBe(true);
  });

  it('draws the chosen one of every kind that has one', () => {
    const lacking = KINDS.filter((k) => k.selected !== null && !rules.some((r) => r.selectors.some((s) => s.includes(k.selected as string))));
    expect(lacking.map((k) => k.name)).toEqual([]);
  });

  it('draws the focus of every control by one rule, and of the slider and the handle by their own', () => {
    const all = rules.find((r) => r.selectors.length === 1 && r.selectors[0] === ':focus-visible');
    expect(all?.body.includes('outline:')).toBe(true);
    expect(has('.sld input[type="range"]', ':focus-visible')).toBe(true);
    expect(has('.grab', ':focus-visible')).toBe(true);
  });

  it('draws a disabled button fainter, and it answers neither the pointer nor the press where it would light up', () => {
    const off = rules.find((r) => r.selectors.includes('button:disabled'));
    expect(off?.body.includes('opacity:')).toBe(true);
    expect(off?.selectors.includes('button[aria-disabled="true"]')).toBe(true);
    // Undo, Redo and the two ends of the gift count are the buttons that can be disabled.
    for (const base of ['button.ib', '.step button']) {
      const lit = rules.filter((r) => r.selectors.some((s) => s.includes(base) && (s.includes(':active') || s.includes(':hover'))));
      expect(lit.length).toBeGreaterThan(0);
      for (const r of lit) {
        for (const s of r.selectors.filter((x) => x.includes(base))) {
          const spared = s.includes(':not(:disabled)') || rules.some((q) => q.selectors.some((x) => x.includes(base) && x.includes(':disabled') && x.includes(s.includes(':hover') ? ':hover' : ':active')));
          expect(spared, s).toBe(true);
        }
      }
    }
  });

  it('moves no box under a finger: a press changes a colour or a line, but for the two the approved page moves', () => {
    const moved = rules
      .filter((r) => r.selectors.some((s) => s.includes(':active')))
      .filter((r) => /(^|;)\s*(transform|width|height|min-width|min-height|margin[a-z-]*|padding[a-z-]*|inset|top|left|right|bottom|font-size|border-width|border)\s*:/.test(r.body))
      .map((r) => r.selectors.join(','));
    expect(moved.sort()).toEqual(['.btn:active', '.shutter:active']);
  });

  it('draws the pointer over a control only where a pointer can hover, for the kinds the approved page left bare', () => {
    const block = /@media \(hover:hover\)\{([\s\S]*?)\n\}/.exec(css);
    expect(block).not.toBeNull();
    const inside = block?.[1] ?? '';
    for (const base of ['.step button', '.fin button', '.sw button', '.sw .any', '.tg', 'button.pill', '.shutter', '.sec-act', '.grab', '.sld input[type="range"]']) {
      const mine = rules.filter((r) => r.selectors.some((s) => s.includes(base) && s.includes(':hover')));
      expect(mine.length, base).toBeGreaterThan(0);
      for (const r of mine) expect(inside.includes(r.body), `${base} outside the block`).toBe(true);
    }
  });
});
