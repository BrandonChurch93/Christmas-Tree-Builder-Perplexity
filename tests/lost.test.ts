// A LOST PICTURE (the mend of Dec 29, src/app/lost.ts): a browser that takes the picture's context away gets a hidden
// canvas, no more frames and a clean loading again, twice in a visit at most; a page that comes after starts lighter.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOST_KEY, PAGE_DID_NOT_LOAD, RESTARTS_A_VISIT, RESTART_AFTER_MS, keepRestart, lighterLevel, lostBefore, tabStore, tellDidNotLoad, watchLost, type LostHost, type LostStore } from '../src/app/lost';
import { restWay } from '../src/app/rest';
import { loadConfig } from '../src/core/config';

const text = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/** A tab's store that keeps what it is given. */
function memory(first: Record<string, string> = {}): LostStore & { kept: Record<string, string> } {
  const kept: Record<string, string> = { ...first };
  return { kept, getItem: (key) => (key in kept ? kept[key]! : null), setItem: (key, value) => void (kept[key] = value) };
}
/** A store that takes a value and gives nothing back, as a browser with its storage full or shut. */
const deaf: LostStore = { getItem: () => null, setItem: () => undefined };
/** A store that throws at every call, as a browser that blocks storage. */
const shut: LostStore = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
};

/** A page for the watch: says what was done, in order. */
function page(store: LostStore | null) {
  const heard: Record<string, Array<() => void>> = {};
  const done: string[] = [];
  const timers: Array<{ ms: number; run: () => void }> = [];
  const seen: Array<() => void> = [];
  const state = { lost: false, hidden: false };
  const canvas = { style: { visibility: '' }, addEventListener: (type: string, fn: () => void) => void (heard[type] ??= []).push(fn) };
  const host: LostHost = {
    canvas,
    isLost: () => state.lost,
    store,
    hidden: () => state.hidden,
    onSeen: (fn) => void seen.push(fn),
    after: (ms, run) => void timers.push({ ms, run }),
    reload: () => void done.push('reload'),
    tell: () => void done.push('tell'),
  };
  const fire = (type: string): void => {
    for (const fn of heard[type] ?? []) fn();
  };
  return { host, canvas, done, timers, seen, state, fire, lose: () => fire('webglcontextlost'), restore: () => fire('webglcontextrestored') };
}

describe('a lost picture: the count a visit keeps', () => {
  it('counts no more than the bound, in the tab\'s own store, under its own key', () => {
    const store = memory();
    expect(LOST_KEY).toBe('ctb-lost');
    expect(RESTARTS_A_VISIT).toBe(2);
    expect(lostBefore(store)).toBe(0);
    expect(keepRestart(store)).toBe(true);
    expect(store.kept[LOST_KEY]).toBe('1');
    expect(lostBefore(store)).toBe(1);
    expect(keepRestart(store)).toBe(true);
    expect(lostBefore(store)).toBe(2);
    expect(keepRestart(store)).toBe(false);
    expect(store.kept[LOST_KEY]).toBe('2');
    expect(lostBefore(store)).toBe(2);
  });

  it('leaves the count of a file that did not come alone (index.html keeps that one)', () => {
    const store = memory({ 'ctb-again': '2' });
    expect(lostBefore(store)).toBe(0);
    expect(keepRestart(store)).toBe(true);
    expect(store.kept['ctb-again']).toBe('2');
    expect(text('index.html')).toContain("'ctb-again'");
    expect(text('index.html')).not.toContain(LOST_KEY);
  });

  it('never loads again where the count cannot be kept', () => {
    expect(keepRestart(null)).toBe(false);
    expect(keepRestart(deaf)).toBe(false);
    expect(keepRestart(shut)).toBe(false);
    expect(lostBefore(null)).toBe(0);
    expect(lostBefore(shut)).toBe(0);
  });

  it('reads a count that is no count as none, and one past the bound as the bound', () => {
    for (const odd of ['', 'x', '-1', '1.5', 'NaN']) expect(lostBefore(memory({ [LOST_KEY]: odd })), odd).toBe(0);
    expect(lostBefore(memory({ [LOST_KEY]: '9' }))).toBe(RESTARTS_A_VISIT);
    expect(keepRestart(memory({ [LOST_KEY]: '9' }))).toBe(false);
    const odd = memory({ [LOST_KEY]: 'x' });
    expect(keepRestart(odd)).toBe(true);
    expect(odd.kept[LOST_KEY]).toBe('1');
  });

  it('finds the tab\'s store, and none in a browser that refuses it', () => {
    const store = memory();
    expect(tabStore({ sessionStorage: store })).toBe(store);
    expect(tabStore({})).toBeNull();
    const refuses = Object.defineProperty({}, 'sessionStorage', {
      get() {
        throw new Error('SecurityError');
      },
    }) as { sessionStorage?: LostStore };
    expect(tabStore(refuses)).toBeNull();
  });
});

describe('a lost picture: the page that comes after starts lighter', () => {
  it('steps a level down for each time, and the lowest stays the lowest', () => {
    expect(lighterLevel('high', 0)).toBe('high');
    expect(lighterLevel('high', 1)).toBe('medium');
    expect(lighterLevel('high', 2)).toBe('low');
    expect(lighterLevel('medium', 1)).toBe('low');
    expect(lighterLevel('medium', 2)).toBe('low');
    expect(lighterLevel('low', 1)).toBe('low');
    expect(lighterLevel('high', 9)).toBe('low');
    expect(lighterLevel('high', -1)).toBe('high');
    expect(lighterLevel('high', Number.NaN)).toBe('high');
  });

  it('rests on its own rung, as a page that names its level: no sharper canvas and no finest needles at rest', () => {
    const levels = loadConfig().levels;
    for (const level of ['high', 'medium'] as const) {
      const way = restWay(levels, { level, sharp: false }, { named: true, finest: false, sharp: false, devicePixelRatio: 2 });
      expect(way.map((m) => `${m.level}:${m.sharp}:${m.mark}`), level).toEqual([`${level}:false:rest`, `${level}:false:move`]);
    }
    expect(restWay(levels, { level: 'low', sharp: false }, { named: true, finest: false, sharp: false, devicePixelRatio: 2 }).map((m) => m.mark)).toEqual(['move']);
  });

  it('is wired so in the page: by the count alone, never by a word in the address', () => {
    const main = text('src/main.ts');
    expect(main).toContain("if (lostTimes > 0 && params.get('level') === null) level = lighterLevel(level, lostTimes);");
    expect(main).toContain("let sharp = mode === 'live' && lostTimes === 0 && sharpFromAddress(location.search);");
    expect(main).toContain("const restAs = { named: (named && !finestAsked) || lostTimes > 0, finest: finestWord !== 'off' && lostTimes === 0 };");
    // The visitor's page alone: every other page (the film, the capture, the probe, the test scene) has no watch.
    expect(main).toContain('const lostStore = withUi ? tabStore() : null;');
    expect(main).toContain('const lostTimes = withUi ? lostBefore(lostStore) : 0;');
    expect(main).toMatch(/const lost = withUi\n\s+\? watchLost\(/);
    // The rule's own file reads and writes no address.
    const rule = text('src/app/lost.ts');
    for (const word of ['location', 'search', 'URLSearchParams', 'href']) expect(rule.replace(/\/\/.*$/gm, ''), word).not.toContain(word);
  });

  it('ends the frames, holds the preloader shut and never tells a browser that drew a moment ago that it cannot draw', () => {
    const main = text('src/main.ts');
    const loop = main.slice(main.indexOf('const loop = (now: number) => {'));
    expect(loop.indexOf('if (lost?.gone()) return;')).toBeGreaterThan(0);
    expect(loop.indexOf('if (lost?.gone()) return;')).toBeLessThan(loop.indexOf('renderer.render('));
    const opened = main.slice(main.indexOf('const opened = (ok: boolean): void => {'));
    expect(opened.indexOf('if (lost?.gone()) return;')).toBeGreaterThan(0);
    expect(opened.indexOf('if (lost?.gone()) return;')).toBeLessThan(opened.indexOf('ui?.open('));
    expect(main).toMatch(/if \(lostTimes > 0\) tellDidNotLoad\(\);\n\s+else showCannotDraw\(\);/);
  });
});

describe('a lost picture: the watch', () => {
  it('hides the canvas at the loss and loads the page again when the browser gives the context back', () => {
    const store = memory();
    const p = page(store);
    const watch = watchLost(p.host);
    expect(watch.gone()).toBe(false);
    expect(p.canvas.style.visibility).toBe('');
    p.lose();
    expect(p.canvas.style.visibility).toBe('hidden');
    expect(watch.gone()).toBe(true);
    expect(p.done).toEqual([]);
    expect(p.timers.map((t) => t.ms)).toEqual([RESTART_AFTER_MS]);
    p.restore();
    expect(p.done).toEqual(['reload']);
    expect(store.kept[LOST_KEY]).toBe('1');
    // The ceiling's clock runs out after: nothing is done twice.
    p.timers[0]!.run();
    p.restore();
    expect(p.done).toEqual(['reload']);
    expect(store.kept[LOST_KEY]).toBe('1');
    // Gone for good: a context that came back is not drawn on.
    p.state.lost = false;
    expect(watch.gone()).toBe(true);
    expect(p.canvas.style.visibility).toBe('hidden');
  });

  it('loads the page again at the ceiling where the browser never says the context is back', () => {
    const store = memory();
    const p = page(store);
    watchLost(p.host);
    p.lose();
    expect(RESTART_AFTER_MS).toBeGreaterThanOrEqual(3000);
    expect(RESTART_AFTER_MS).toBeLessThanOrEqual(5000);
    p.timers[0]!.run();
    expect(p.done).toEqual(['reload']);
    expect(store.kept[LOST_KEY]).toBe('1');
  });

  it('hears a loss in the very frame it shows in, before the browser tells of it', () => {
    const p = page(memory());
    const watch = watchLost(p.host);
    p.state.lost = true;
    expect(watch.gone()).toBe(true);
    expect(p.canvas.style.visibility).toBe('hidden');
    expect(p.timers).toHaveLength(1);
    // The browser's own word comes after: the loss is counted once.
    p.lose();
    expect(p.timers).toHaveLength(1);
    expect(p.done).toEqual([]);
  });

  it('does not load a page again that is out of sight: it waits until it is looked at', () => {
    const store = memory();
    const p = page(store);
    watchLost(p.host);
    p.state.hidden = true;
    p.lose();
    p.timers[0]!.run();
    expect(p.done).toEqual([]);
    expect(p.seen).toHaveLength(1);
    expect(store.kept[LOST_KEY]).toBeUndefined();
    p.state.hidden = false;
    p.seen[0]!();
    expect(p.done).toEqual(['reload']);
    expect(store.kept[LOST_KEY]).toBe('1');
  });

  it('does not load a page again that is out of sight when the browser gives the context back there either', () => {
    const store = memory();
    const p = page(store);
    watchLost(p.host);
    p.lose();
    p.state.hidden = true;
    p.restore();
    expect(p.done).toEqual([]);
    expect(p.seen).toHaveLength(1);
    expect(store.kept[LOST_KEY]).toBeUndefined();
    // The clock runs out and the browser says it once more, still out of sight: nothing is done, and one wait stands.
    p.timers[0]!.run();
    p.restore();
    expect(p.done).toEqual([]);
    expect(p.seen).toHaveLength(1);
    expect(store.kept[LOST_KEY]).toBeUndefined();
    // Looked at: loaded again once, and one loading is counted.
    p.state.hidden = false;
    p.seen[0]!();
    expect(p.done).toEqual(['reload']);
    expect(store.kept[LOST_KEY]).toBe('1');
    p.restore();
    p.seen[0]!();
    expect(p.done).toEqual(['reload']);
    expect(store.kept[LOST_KEY]).toBe('1');
  });

  it('loads a page again at once that was out of sight at the loss and is in sight when the context comes back', () => {
    const store = memory();
    const p = page(store);
    watchLost(p.host);
    p.state.hidden = true;
    p.lose();
    p.state.hidden = false;
    p.restore();
    expect(p.done).toEqual(['reload']);
    expect(p.seen).toEqual([]);
    expect(store.kept[LOST_KEY]).toBe('1');
  });

  it('spends none of the visit\'s loadings out of sight: the last one waits too, and the line comes only after it', () => {
    const store = memory({ [LOST_KEY]: '1' });
    const p = page(store);
    watchLost(p.host);
    p.state.hidden = true;
    p.lose();
    p.restore();
    p.timers[0]!.run();
    expect(p.done).toEqual([]);
    expect(store.kept[LOST_KEY]).toBe('1');
    p.state.hidden = false;
    p.seen[0]!();
    expect(p.done).toEqual(['reload']);
    expect(store.kept[LOST_KEY]).toBe('2');
    // The page that comes after has none left: the line, in sight or out of it, with no loading.
    const last = page(store);
    watchLost(last.host);
    last.state.hidden = true;
    last.lose();
    last.restore();
    expect(last.done).toEqual(['tell']);
    expect(last.timers).toEqual([]);
    expect(last.seen).toEqual([]);
    expect(store.kept[LOST_KEY]).toBe('2');
  });

  it('is bounded: two loadings again in a visit, then the line, with no clock and no loading', () => {
    const store = memory();
    const loads: string[][] = [];
    for (let visit = 0; visit < 5; visit += 1) {
      const p = page(store);
      watchLost(p.host);
      p.lose();
      p.restore();
      for (const t of p.timers) t.run();
      loads.push([...p.done]);
      if (visit >= RESTARTS_A_VISIT) {
        expect(p.timers).toEqual([]);
        expect(p.canvas.style.visibility).toBe('hidden');
      }
    }
    expect(loads).toEqual([['reload'], ['reload'], ['tell'], ['tell'], ['tell']]);
    expect(store.kept[LOST_KEY]).toBe('2');
  });

  it('never loads again where the count cannot be kept: the line at once', () => {
    for (const store of [null, shut]) {
      const p = page(store);
      const watch = watchLost(p.host);
      p.lose();
      p.restore();
      for (const t of p.timers) t.run();
      expect(p.done).toEqual(['tell']);
      expect(p.canvas.style.visibility).toBe('hidden');
      expect(watch.gone()).toBe(true);
    }
    // A store that takes the count and gives nothing back: the clock runs, then the line, and no loading.
    const p = page(deaf);
    watchLost(p.host);
    p.lose();
    p.timers[0]!.run();
    expect(p.done).toEqual(['tell']);
  });

  it('leaves a context that was never lost alone', () => {
    const p = page(memory());
    const watch = watchLost(p.host);
    p.restore();
    expect(watch.gone()).toBe(false);
    expect(p.done).toEqual([]);
    expect(p.timers).toEqual([]);
    expect(p.canvas.style.visibility).toBe('');
  });
});

describe('a lost picture: the line with no loading again left', () => {
  it('is the page\'s own line, told as the page\'s first lines tell it', () => {
    expect(PAGE_DID_NOT_LOAD).toBe('The page did not load. Please load it again.');
    expect(text('index.html')).toContain(`note.textContent = '${PAGE_DID_NOT_LOAD}';`);
    const set: Record<string, string> = {};
    let appGone = false;
    const note = { remove: () => undefined, setAttribute: (name: string, value: string) => void (set[name] = value), textContent: '' as string | null };
    const app = { remove: () => void (appGone = true), setAttribute: () => undefined, textContent: null };
    const win: { __ctbTold?: boolean } = {};
    tellDidNotLoad({ getElementById: (id) => (id === 'note' ? note : id === 'app' ? app : null) }, win);
    expect(win.__ctbTold).toBe(true);
    expect(appGone).toBe(true);
    expect(set).toEqual({ 'data-told': '', role: 'alert' });
    expect(note.textContent).toBe(PAGE_DID_NOT_LOAD);
    // A page with neither node is left alone.
    expect(() => tellDidNotLoad({ getElementById: () => null }, {})).not.toThrow();
  });
});
