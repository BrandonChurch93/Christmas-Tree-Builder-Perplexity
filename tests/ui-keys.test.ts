// The picture of the tree as one stop for the keys (ruled Dec 12): with the picture in focus a plain arrow is the
// interface's first (it steps the marker for hanging by keys alone), Shift with an arrow turns and tilts the tree, and
// what the keys do is said once when the picture takes the focus. No browser: a stand-in canvas and window.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { KEY_TURN } from '../src/app/gestures';
import { installGestures, type GestureHost } from '../src/app/input';
import type { View } from '../src/app/view';
import { copy } from '../src/ui/copy';

type Listener = (e: unknown) => void;

function page(takes: (key: string, shift: boolean) => boolean) {
  const attrs = new Map<string, string>();
  const keydown: Listener[] = [];
  const canvas = {
    style: {} as Record<string, string>,
    tabIndex: -1,
    setAttribute: (k: string, v: string) => void attrs.set(k, v),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  };
  const body = {};
  const g = globalThis as unknown as { window?: unknown; document?: unknown };
  g.window = { addEventListener: (name: string, l: Listener) => name === 'keydown' && keydown.push(l), removeEventListener: () => undefined };
  g.document = { body };
  let view = { turn: 0, tilt: 0, closer: 0 } as View;
  const asked: string[] = [];
  // Each wake of the view, with how many keys the interface had been asked by then.
  const woke: number[] = [];
  const host: GestureHost = {
    view: () => view,
    show: (v) => {
      view = v;
    },
    size: () => ({ width: 1440, height: 900 }),
    touch: () => void woke.push(asked.length),
    key: (key, shift) => {
      asked.push(`${shift ? 'Shift+' : ''}${key}`);
      return takes(key, shift);
    },
  };
  installGestures(canvas as unknown as HTMLCanvasElement, host, copy.added.treeLabel, 'tree-keys');
  const press = (key: string, target: unknown, shiftKey = false): boolean => {
    let stopped = false;
    const e = { key, shiftKey, ctrlKey: false, metaKey: false, altKey: false, defaultPrevented: false, target, preventDefault: () => void (stopped = true) };
    for (const l of keydown) l(e);
    return stopped;
  };
  return { attrs, canvas, body, asked, woke, press, turn: () => view.turn };
}

afterEach(() => {
  const g = globalThis as unknown as { window?: unknown; document?: unknown };
  delete g.window;
  delete g.document;
});

/** The interface's answer (src/ui/mount.ts, onTreeKey): it takes the plain arrows, and leaves Shift with an arrow. */
const asTheInterface = (key: string, shift: boolean): boolean => !shift && key.startsWith('Arrow');

describe('the picture of the tree as one stop for the keys', () => {
  it('is one tab stop with a name, takes its own keys, and points at the words that say what they do', () => {
    const p = page(asTheInterface);
    expect(p.canvas.tabIndex).toBe(0);
    expect(p.attrs.get('aria-label')).toBe(copy.added.treeLabel);
    expect(p.attrs.get('role')).toBe('application');
    expect(p.attrs.get('aria-describedby')).toBe('tree-keys');
  });

  it('says its keys once, at the focus, in the words of copy.ts: the name is short and the keys are the description', () => {
    expect(copy.added.treeLabel.length).toBeLessThan(20);
    for (const word of ['arrow keys', 'Enter', 'Shift', 'plus and minus', 'Escape']) expect(copy.added.treeKeys).toContain(word);
    const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
    const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
    expect(mount).toContain('<span id="tree-keys" hidden>${esc(copy.added.treeKeys)}</span>');
    expect(main).toContain("withUi ? 'tree-keys' : undefined");
    // Nothing else speaks the keys: no live region is written at the focus, so they are heard once.
    expect(mount).not.toMatch(/speak\(copy\.added\.treeKeys\)/);
  });

  it('with the picture in focus a plain arrow is the interface\'s and the tree does not turn', () => {
    const p = page(asTheInterface);
    expect(p.press('ArrowLeft', p.canvas)).toBe(true);
    expect(p.asked).toEqual(['ArrowLeft']);
    expect(p.turn()).toBe(0);
  });

  it('a key the marker takes counts as a hand: every key on the picture wakes the view before the interface is asked, by one rule and not by a list of keys', () => {
    // The lead's decision (307), point 3. The wake stills the sway over DRIFT_OUT and it begins again DRIFT_AFTER after
    // the last key (tests/easing.test.ts holds that of the wake; src/main.ts hands the wake to the easer).
    const taken = page(() => true);
    const keys = ['ArrowRight', 'ArrowUp', 'Enter', 'Escape', 'Delete', 'm', 'd'];
    for (const key of keys) expect(taken.press(key, taken.canvas), key).toBe(true);
    expect(taken.asked).toEqual(keys);
    expect(taken.woke).toEqual(keys.map((_, i) => i));
    expect(taken.turn()).toBe(0);
    // A key the interface leaves wakes it as well; a key inside a control does not: it is that control's.
    const left = page(() => false);
    left.press('x', left.canvas);
    expect(left.woke).toEqual([0]);
    left.press('ArrowRight', { tagName: 'BUTTON' });
    expect(left.woke).toEqual([0]);
    expect(readFileSync('src/main.ts', 'utf8').match(/touch: \(\) => e\.touch\(\),/g)?.length).toBe(2);
  });

  it('with the picture in focus Shift with an arrow turns the tree as the arrow did before', () => {
    const p = page(asTheInterface);
    expect(p.press('ArrowLeft', p.canvas, true)).toBe(true);
    expect(p.asked).toEqual(['Shift+ArrowLeft']);
    expect(p.turn()).toBe(KEY_TURN);
    p.press('ArrowRight', p.canvas, true);
    expect(p.turn()).toBe(0);
  });

  it('with nothing in focus an arrow turns the tree as before and the interface is not asked', () => {
    const p = page(asTheInterface);
    expect(p.press('ArrowLeft', p.body)).toBe(true);
    expect(p.asked).toEqual([]);
    expect(p.turn()).toBe(KEY_TURN);
  });

  it('a key inside a control is that control\'s: neither the marker nor the tree moves', () => {
    const p = page(asTheInterface);
    expect(p.press('ArrowLeft', { tagName: 'INPUT' })).toBe(false);
    expect(p.asked).toEqual([]);
    expect(p.turn()).toBe(0);
  });

  it('never holds the keyboard: Tab on the picture is left to the browser, with and without Shift', () => {
    const p = page(asTheInterface);
    expect(p.press('Tab', p.canvas)).toBe(false);
    expect(p.press('Tab', p.canvas, true)).toBe(false);
    expect(p.turn()).toBe(0);
    // The interface's own rule for the tree's keys does not name Tab, so it cannot take it in any of its states.
    const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
    const from = mount.indexOf('function onTreeKey(');
    const rule = mount.slice(from, mount.indexOf('\n  }\n', from));
    expect(rule.length).toBeGreaterThan(1000);
    expect(rule).not.toContain('Tab');
    // A carry that the focus walks away from is put back.
    expect(mount).toContain("app.addEventListener('focusin', onFocusIn)");
    expect(mount).toMatch(/const onFocusIn = \(\): void => putBack\(\);/);
    // So is one that a press on a control of the interface walks away from, in a browser that gives a pressed button
    // no focus. Only a carry by the keys is put back: a move by the pointer lifts nothing until a branch is pressed.
    expect(mount).toContain("app.addEventListener('pointerdown', onPressIn)");
    expect(mount).toMatch(/const onPressIn = \(\): void => putBack\(\);/);
    expect(mount).toMatch(/function putBack\(\): void \{\n\s+if \(!keyCarry\) return;/);
    // The picture is outside the interface, so its focus and a press on it never reach these two.
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    expect(html).toMatch(/<div id="stage"><canvas id="view"><\/canvas><\/div>/);
  });

  it('Move and Duplicate stop waiting at a change of the design or of the step, and say so', () => {
    const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
    const body = (name: string): string => {
      const from = mount.indexOf(name);
      expect(from).toBeGreaterThan(0);
      return mount.slice(from, mount.indexOf('\n  }', from));
    };
    // Letting go is said by the live region, in the words of copy.ts.
    const letGo = body('function letGo(): void {');
    expect(letGo).toContain('if (!armed) return;');
    expect(letGo).toContain('armed = null;');
    expect(letGo).toContain("speak(was === 'move' ? copy.added.moveOff : copy.added.copyOff)");
    expect(copy.added.moveOff).toBe('Move is off.');
    expect(copy.added.copyOff).toBe('Duplicate is off.');
    // Every change of the design comes through the store's one listener; the step changes in setStep; photo mode
    // is opened in two places.
    expect(body('const stop = store.subscribe(')).toContain('letGo();');
    expect(body('function setStep(step: string): void {')).toContain('if (step !== host.view().step) letGo();');
    const opens = mount.split('host.changeView({ photo: true, selected: null });');
    expect(opens.length).toBe(3);
    for (const before of opens.slice(0, 2)) expect(before.trimEnd().endsWith('letGo();')).toBe(true);
    // The move itself and the copy itself let go before they change the design, so neither is said to be off.
    const onPoint = body('function onPoint(at: number)');
    for (const made of ['applyMove(d, armed.from, at, ctx);', 'applyHang(d, at, armed ? armed.like : brush, ctx);']) {
      const at = onPoint.indexOf(made);
      expect(at).toBeGreaterThan(0);
      expect(onPoint.slice(at, onPoint.indexOf('commit(o)', at))).toContain('armed = null;');
    }
    // Turn, zoom, the lights switch, a chip that pages the panel and the sheet's handle change neither: none lets go.
    const act = body('function act(el: HTMLElement): void {');
    for (const name of ['zoom', 'lightsOut', 'sheet', 'family', 'full']) {
      const from = act.indexOf(`case '${name}':`);
      expect(from).toBeGreaterThan(0);
      const arm = act.slice(from, act.indexOf('break;', from));
      expect(arm).not.toContain('letGo');
      expect(arm).not.toContain('armed = null');
      expect(arm).not.toContain('commit(');
    }
  });

  it('draws a hint for the keys while the picture has the keyboard\'s focus (Phase 4, item c)', () => {
    const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
    // The words are short, name the keys, and differ by what Enter does now.
    const h = copy.added.keysHint;
    expect(h.hang).toBe('Arrow keys choose, Enter hangs');
    expect(h.select).toBe('Arrow keys choose, Enter selects');
    expect(h.carry).toBe('Arrow keys carry it, Enter drops it');
    for (const words of Object.values(h)) {
      // At 1194 by 834 a line of 39 letters stood 8 px over the pill of the counts and one of 35 stood 23 px clear.
      expect(words.length).toBeLessThanOrEqual(35);
      expect(words).toMatch(/^Arrow keys .*, Enter /);
      expect(words).not.toMatch(/[.!\u2014]/);
    }
    // The hint is the keys' before the pointer's words, with its own sign, and says so on the element.
    expect(mount).toContain("const byKeys = !keys ? null : armed?.kind === 'move' ? copy.added.keysHint.carry : hang ? copy.added.keysHint.hang : copy.added.keysHint.select;");
    expect(mount).toContain("$('#hint-t').textContent = byKeys ?? waits ??");
    expect(mount).toContain("icon(keys ? 'keys' : hang ? 'click' : 'rotate')");
    expect(mount).toContain("$('#hint').toggleAttribute('data-keys', keys);");
    // When: the picture has the focus, and a key was the last thing done on it, or nothing yet and the focus came by keys.
    const from = mount.indexOf('function keysOn(): boolean {');
    const rule = mount.slice(from, mount.indexOf('\n  }\n', from));
    expect(rule).toContain("if (treeInput === 'pointer' || host.treeFocused?.() !== true) return false;");
    expect(rule).toContain("if (treeInput === 'keys') return true;");
    expect(rule).toContain("matches(':focus-visible')");
    // A key on the picture, a press on it, and the focus coming or going each set it and draw the hint again.
    expect(mount).toMatch(/function onTreeKey\(key: string, shift: boolean\): boolean \{\n\s+\/\/[^\n]+\n\s+treeInput = 'keys';\n\s+if \(!\$\('#hint'\)\.hasAttribute\('data-keys'\)\) drawBars\(\);/);
    expect(mount).toMatch(/function onTree\(x: number, y: number\): boolean \{\n\s+treeInput = 'pointer';/);
    expect(mount).toContain("document.addEventListener('focusin', onAnyFocus);");
    expect(mount).toContain("document.addEventListener('focusout', onAnyFocus);");
    expect(mount).toContain("document.removeEventListener('focusin', onAnyFocus);");
    expect(mount).toContain("document.removeEventListener('focusout', onAnyFocus);");
  });

  it('plus and minus are the tree\'s with the picture in focus, as before', () => {
    const p = page(asTheInterface);
    expect(p.press('+', p.canvas)).toBe(true);
    expect(p.asked).toEqual(['+']);
  });
});
