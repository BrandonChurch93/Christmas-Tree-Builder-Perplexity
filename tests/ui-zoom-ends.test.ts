// The ends of the zoom (decision (1228), D.2): "Zoom in" at the nearest view and "Zoom out" at the farthest are shown as
// not to be had. The rule is src/app/gestures.ts, `spent`; the page marks the button (src/ui/mount.ts) and the style
// sheet dims it without a change of size or place (src/ui/ui.css).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { KEY_CLOSER_STEPS, keyed, spent } from '../src/app/gestures';

const at = (closer: number) => ({ turn: 30, tilt: -4, closer });

describe('the ends of the zoom', () => {
  it('has nothing closer at the nearest view and nothing farther at the farthest', () => {
    expect(spent(at(1), '+')).toBe(true);
    expect(spent(at(0), '-')).toBe(true);
    expect(spent(at(1), '-')).toBe(false);
    expect(spent(at(0), '+')).toBe(false);
  });

  it('is to be had everywhere between the ends, a hair from an end too', () => {
    for (const closer of [0.001, 0.3, 0.6, 0.999]) {
      expect(spent(at(closer), '+')).toBe(false);
      expect(spent(at(closer), '-')).toBe(false);
    }
  });

  it('says so exactly where a press would change nothing', () => {
    let view = at(0);
    for (let i = 0; i < KEY_CLOSER_STEPS + 2; i++) {
      const next = keyed(view, '+')!;
      expect(spent(view, '+')).toBe(next.closer === view.closer);
      view = next;
    }
    expect(view.closer).toBe(1);
    expect(spent(view, '+')).toBe(true);
    for (let i = 0; i < KEY_CLOSER_STEPS + 2; i++) {
      const next = keyed(view, '-')!;
      expect(spent(view, '-')).toBe(next.closer === view.closer);
      view = next;
    }
    expect(view.closer).toBe(0);
    expect(spent(view, '-')).toBe(true);
  });

  it('is asked of the two keys of the zoom alone', () => {
    for (const key of ['0', 'Home', 'ArrowLeft', 'ArrowUp', '=', '_', '']) expect(spent(at(0), key)).toBe(false);
    for (const key of ['0', 'Home', 'ArrowLeft', 'ArrowUp', '=', '_', '']) expect(spent(at(1), key)).toBe(false);
  });

  it('is marked on the page, never in the film, and a press on a marked button does nothing', () => {
    const mount = readFileSync('src/ui/mount.ts', 'utf8');
    expect(mount).toContain(`if (!host.film && spent(v, b.dataset.v ?? '')) b.setAttribute('aria-disabled', 'true');`);
    expect(mount).toContain(`else b.removeAttribute('aria-disabled');`);
    expect(mount).toMatch(/if \(dimmed\(el\)\) return;\n\s+host\.touch\(\);\n\s+act\(el\);/);
    // No focus goes to a marked button: not by the press itself, not by a touch beside it.
    expect(mount).toContain(`if (dimmed(e.target as Element | null)) e.preventDefault();`);
    expect(mount).toContain(`app.addEventListener('mousedown', onDimDown);`);
    expect(mount).toContain(`!dimmed(el)) el.focus({ preventScroll: true });`);
  });

  it('is dimmed by the rule for what is not to be had, with no size or place of its own', () => {
    const css = readFileSync('src/ui/ui.css', 'utf8');
    expect(css).toContain('button:disabled,button[aria-disabled="true"]{opacity:.38;cursor:default}');
    const rules = [...css.matchAll(/([^{}]*\[aria-disabled="true"\][^{}]*)\{([^}]*)\}/g)].filter((m) => /\.pill\.zoom/.test(m[1]!));
    expect(rules.length).toBe(1);
    expect(rules[0]![1]!.trim().endsWith('.pill.zoom button.ib[aria-disabled="true"]')).toBe(true);
    expect(rules[0]![2]).toBe('background:none !important');
  });
});
