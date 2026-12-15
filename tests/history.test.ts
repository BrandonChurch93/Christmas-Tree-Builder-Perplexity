import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import {
  SAVE_KEY,
  decodeDesign,
  defaultOrnament,
  designFromTheme,
  encodeDesign,
  firstDesign,
  hangOrnament,
  listsOf,
  loadSavedDesign,
  type Design,
  type DesignStorage,
  type HangLookup,
} from '../src/app/design';
import { createDesignStore, type ChangeKind, type StoreOptions } from '../src/app/history';
import { stream, type Rng } from '../src/core/random';

const cat = config.catalogue;
const defaults = config.defaults;
const L = listsOf(cat);
const first = firstDesign(cat, defaults);
const base: StoreOptions = { catalogue: cat, defaults };

function memoryStorage(): DesignStorage & { data: Map<string, string>; writes: number } {
  const data = new Map<string, string>();
  const storage = {
    data,
    writes: 0,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      storage.writes += 1;
      data.set(key, value);
    },
  };
  return storage;
}

/** One edit a visitor could make, chosen at random. It always leads to a different design. */
function randomEdit(rng: Rng): (design: Design) => Design {
  const other = <T>(list: readonly T[], now: T): T => {
    const rest = list.filter((item) => item !== now);
    return rng.pick(rest);
  };
  const kind = rng.int(8);
  return (d) => {
    switch (kind) {
      case 0:
        return { ...d, species: other(L.species, d.species) };
      case 1:
        return { ...d, lights: d.lights === 0 ? 250 : d.lights - 50 < 0 ? 0 : d.lights - 50 };
      case 2:
        return { ...d, topper: other(L.toppers, d.topper) };
      case 3:
        return { ...d, garland: d.garland === null ? L.garlands[0]! : null };
      case 4:
        return { ...d, room: other(L.rooms, d.room), switches: [!d.switches[0], d.switches[1]] };
      case 5:
        return { ...d, gifts: d.gifts === cat.gifts.max ? 0 : d.gifts + 1 };
      case 6: {
        const free = Array.from({ length: 400 }, (_, i) => i).filter((at) => !d.ornaments.some((o) => o.at === at));
        return hangOrnament(d, { at: rng.pick(free), ...defaultOrnament(cat), design: rng.pick(L.designs) }, cat);
      }
      default:
        return { ...d, lamps: d.lamps >= 100 ? 5 : d.lamps + 7 > 100 ? 100 : d.lamps + 7 };
    }
  };
}

describe('the design store', () => {
  it('starts from a repaired design with nothing to undo or redo', () => {
    const store = createDesignStore({ ...first, lights: 5000, species: 'palm' }, base);
    expect(store.get()).toEqual({ ...first, lights: cat.lightAmount.max });
    expect(store.canUndo()).toBe(false);
    expect(store.canRedo()).toBe(false);
    expect(store.undo()).toBe(false);
    expect(store.redo()).toBe(false);
    expect(store.depth()).toEqual({ undo: 0, redo: 0 });
    expect(createDesignStore(null, base).get()).toEqual(first);
  });

  it('makes a change, by a new design or by a function of the present one', () => {
    const store = createDesignStore(first, base);
    expect(store.change({ ...first, lights: 300 })).toBe(true);
    expect(store.get().lights).toBe(300);
    expect(store.change((d) => ({ ...d, topper: 'Angel' }))).toBe(true);
    expect(store.get()).toEqual({ ...first, lights: 300, topper: 'Angel' });
    expect(store.depth()).toEqual({ undo: 2, redo: 0 });
  });

  it('repairs a change on the way in', () => {
    const store = createDesignStore(first, base);
    store.change((d) => ({ ...d, lights: 5000, rows: -4, gifts: 99 }));
    expect(store.get()).toEqual({ ...first, lights: cat.lightAmount.max, rows: cat.garlandRows.min, gifts: cat.gifts.max });
    store.change((d) => ({ ...d, ornaments: [{ at: 5, ...defaultOrnament(cat) }, { at: 5, ...defaultOrnament(cat) }] }));
    expect(store.get().ornaments.map((o) => o.at)).toEqual([4, 5]);
  });

  it('skips a change that changes nothing', () => {
    const store = createDesignStore(first, base);
    const heard: ChangeKind[] = [];
    store.subscribe((_, kind) => heard.push(kind));
    expect(store.change({ ...first })).toBe(false);
    expect(store.change((d) => d)).toBe(false);
    // Clamped back to where it already is: still nothing. The first design stands at the most bulbs since row 161
    // (800), so the bound that is tried is the least: a move to it is one change, a move past it none.
    expect(first.lights).toBe(cat.lightAmount.max);
    store.change({ ...first, lights: 0 });
    expect(store.change((d) => ({ ...d, lights: -9000 }))).toBe(false);
    expect(heard).toEqual(['change']);
    expect(store.depth()).toEqual({ undo: 1, redo: 0 });
  });

  it('keeps what could be redone when a change changes nothing', () => {
    const store = createDesignStore(first, base);
    store.change((d) => ({ ...d, lights: 300 }));
    store.undo();
    expect(store.change((d) => ({ ...d }))).toBe(false);
    expect(store.canRedo()).toBe(true);
  });

  it('undoes and redoes back to exactly the same designs', () => {
    const rng = stream(config.seed, 'history-walk');
    const store = createDesignStore(first, base);
    const seen: Design[] = [store.get()];
    const codes: string[] = [store.code()];
    for (let i = 0; i < 60; i += 1) {
      expect(store.change(randomEdit(rng))).toBe(true);
      seen.push(store.get());
      codes.push(store.code());
    }
    expect(store.depth()).toEqual({ undo: 60, redo: 0 });
    for (let i = 59; i >= 0; i -= 1) {
      expect(store.undo()).toBe(true);
      expect(store.get()).toBe(seen[i]);
      expect(store.code()).toBe(codes[i]);
      expect(encodeDesign(store.get(), cat)).toBe(codes[i]);
    }
    expect(store.canUndo()).toBe(false);
    expect(store.get()).toEqual(first);
    for (let i = 1; i <= 60; i += 1) {
      expect(store.redo()).toBe(true);
      expect(store.get()).toBe(seen[i]);
    }
    expect(store.canRedo()).toBe(false);
    // Halfway back, then a new change: what lay ahead is gone.
    for (let i = 0; i < 30; i += 1) store.undo();
    expect(store.depth()).toEqual({ undo: 30, redo: 30 });
    store.change((d) => ({ ...d, paper: L.papers[d.paper === L.papers[0] ? 1 : 0]! }));
    expect(store.depth()).toEqual({ undo: 31, redo: 0 });
    expect(store.redo()).toBe(false);
  });

  it('counts one drag of a slider as one step', () => {
    const store = createDesignStore(first, base);
    // The drag ends away from the first design's own amount (800 since row 161): a drag that ends where it began is
    // no step.
    for (const lights of [790, 770, 730, 680, 600]) store.change((d) => ({ ...d, lights }), { merge: 'lights' });
    store.commit();
    expect(store.get().lights).toBe(600);
    expect(store.depth().undo).toBe(1);
    expect(store.undo()).toBe(true);
    expect(store.get()).toEqual(first);
    expect(store.redo()).toBe(true);
    expect(store.get().lights).toBe(600);
  });

  it('starts a new step for the next drag, for another control and after an undo', () => {
    const store = createDesignStore(first, base);
    store.change((d) => ({ ...d, lights: 500 }), { merge: 'lights' });
    store.change((d) => ({ ...d, lights: 550 }), { merge: 'lights' });
    store.commit();
    store.change((d) => ({ ...d, lights: 600 }), { merge: 'lights' });
    store.change((d) => ({ ...d, lights: 650 }), { merge: 'lights' });
    expect(store.depth().undo).toBe(2);
    // Another control, with no commit in between.
    store.change((d) => ({ ...d, rows: 7 }), { merge: 'rows' });
    store.change((d) => ({ ...d, rows: 8 }), { merge: 'rows' });
    expect(store.depth().undo).toBe(3);
    // A plain change in between breaks a run too.
    store.change((d) => ({ ...d, topper: 'Angel' }));
    store.change((d) => ({ ...d, rows: 9 }), { merge: 'rows' });
    expect(store.depth().undo).toBe(5);
    store.undo();
    expect(store.get().rows).toBe(8);
    store.change((d) => ({ ...d, rows: 3 }), { merge: 'rows' });
    expect(store.depth()).toEqual({ undo: 5, redo: 0 });
    store.undo();
    expect(store.get().rows).toBe(8);
    store.undo();
    expect(store.get().topper).toBe(first.topper);
    store.undo();
    expect(store.get().rows).toBe(first.rows);
    store.undo();
    expect(store.get().lights).toBe(550);
    store.undo();
    expect(store.get()).toEqual(first);
  });

  it('leaves no step behind when a drag comes back to where it began', () => {
    const store = createDesignStore(first, base);
    store.change((d) => ({ ...d, topper: 'Angel' }));
    store.change((d) => ({ ...d, lamps: 80 }), { merge: 'lamps' });
    store.change((d) => ({ ...d, lamps: 90 }), { merge: 'lamps' });
    store.change((d) => ({ ...d, lamps: first.lamps }), { merge: 'lamps' });
    expect(store.depth().undo).toBe(1);
    store.change((d) => ({ ...d, lamps: 20 }), { merge: 'lamps' });
    expect(store.depth().undo).toBe(2);
    store.undo();
    expect(store.get()).toEqual({ ...first, topper: 'Angel' });
  });

  it('forgets the oldest steps beyond its limit', () => {
    const store = createDesignStore(first, { ...base, limit: 5 });
    for (let gifts = 0; gifts <= 8; gifts += 1) if (gifts !== first.gifts) store.change((d) => ({ ...d, gifts }));
    expect(store.depth().undo).toBe(5);
    let undone = 0;
    while (store.undo()) undone += 1;
    expect(undone).toBe(5);
    expect(store.get().gifts).toBe(2);
  });

  it('starts again on reset', () => {
    const store = createDesignStore(first, base);
    store.change((d) => ({ ...d, lights: 300 }));
    store.change((d) => ({ ...d, lights: 200 }));
    store.undo();
    const retro = designFromTheme('retro', cat, defaults);
    const heard: ChangeKind[] = [];
    store.subscribe((_, kind) => heard.push(kind));
    store.reset(retro);
    expect(store.get()).toEqual(retro);
    expect(store.depth()).toEqual({ undo: 0, redo: 0 });
    expect(heard).toEqual(['reset']);
  });

  it('hands out a design nobody can change in place', () => {
    const store = createDesignStore(hangOrnament(first, { at: 3, ...defaultOrnament(cat) }, cat), base);
    const design = store.get() as { -readonly [K in keyof Design]: Design[K] };
    expect(() => {
      design.lights = 1;
    }).toThrow(TypeError);
    expect(() => {
      (design.ornaments as unknown[]).push({});
    }).toThrow(TypeError);
    expect(() => {
      (design.ornaments[0] as { at: number }).at = 9;
    }).toThrow(TypeError);
    expect(() => {
      (design.switches as unknown as boolean[])[0] = false;
    }).toThrow(TypeError);
    expect(store.get().lights).toBe(first.lights);
  });

  it('does not freeze the design it was handed', () => {
    const mine = { ...first, ornaments: [{ at: 3, ...defaultOrnament(cat) }] };
    const store = createDesignStore(mine, base);
    store.change(mine);
    expect(Object.isFrozen(mine)).toBe(false);
    expect(Object.isFrozen(mine.ornaments)).toBe(false);
    expect(Object.isFrozen(mine.ornaments[0])).toBe(false);
  });

  it('keeps ornaments inside the tree when the tree changes', () => {
    // Stand-in trees: the 6 ft tree has 30 hang points, the 7.5 ft tree 60.
    const hang: HangLookup = (_species, heightFt) => ({ count: heightFt < 7 ? 30 : 60 });
    const store = createDesignStore(first, { ...base, hang });
    for (const at of [2, 29, 45, 59]) store.change((d) => hangOrnament(d, { at, ...defaultOrnament(cat) }, cat));
    expect(store.get().ornaments.map((o) => o.at)).toEqual([2, 29, 45, 59]);
    store.change((d) => ({ ...d, heightFt: 6 }));
    expect(store.get().ornaments.map((o) => o.at)).toEqual([2, 27, 28, 29]);
    store.undo();
    expect(store.get().ornaments.map((o) => o.at)).toEqual([2, 29, 45, 59]);
  });
});

describe('listening', () => {
  it('tells every listener what happened and how', () => {
    const store = createDesignStore(first, base);
    const heard: [ChangeKind, number][] = [];
    const stop = store.subscribe((design, kind) => heard.push([kind, design.lights]));
    store.change((d) => ({ ...d, lights: 300 }));
    store.undo();
    store.redo();
    stop();
    store.change((d) => ({ ...d, lights: 100 }));
    expect(heard).toEqual([
      ['change', 300],
      ['undo', first.lights],
      ['redo', 300],
    ]);
  });

  it('still tells the others when one listener fails, then passes the failure on', () => {
    const store = createDesignStore(first, base);
    const heard: string[] = [];
    store.subscribe(() => heard.push('a'));
    store.subscribe(() => {
      throw new Error('listener b failed');
    });
    store.subscribe(() => heard.push('c'));
    expect(() => store.change((d) => ({ ...d, lights: 300 }))).toThrow('listener b failed');
    expect(heard).toEqual(['a', 'c']);
    // The change itself stands and can be undone.
    expect(store.get().lights).toBe(300);
    expect(store.depth().undo).toBe(1);
  });

  it('lets a listener stop listening while it is being told', () => {
    const store = createDesignStore(first, base);
    let once = 0;
    let always = 0;
    const stop = store.subscribe(() => {
      once += 1;
      stop();
    });
    store.subscribe(() => {
      always += 1;
    });
    store.change((d) => ({ ...d, lights: 300 }));
    store.change((d) => ({ ...d, lights: 200 }));
    expect([once, always]).toEqual([1, 2]);
  });
});

describe('saving as you go', () => {
  it('saves after every change, undo, redo and reset', () => {
    const storage = memoryStorage();
    const store = createDesignStore(first, { ...base, storage });
    // Nothing is written until something changes.
    expect(storage.writes).toBe(0);
    expect(store.saved()).toBe(false);
    const saved = (): Design | null => loadSavedDesign(storage, cat, defaults);

    store.change((d) => ({ ...d, lights: 300 }));
    expect(store.saved()).toBe(true);
    expect(saved()).toEqual(store.get());
    store.change((d) => hangOrnament(d, { at: 12, ...defaultOrnament(cat), colour: '#1A2B3C' }, cat));
    expect(saved()).toEqual(store.get());
    store.undo();
    expect(saved()).toEqual({ ...first, lights: 300 });
    store.redo();
    expect(saved()?.ornaments).toHaveLength(1);
    store.reset(designFromTheme('white', cat, defaults));
    expect(saved()).toEqual(designFromTheme('white', cat, defaults));
    expect(storage.writes).toBe(5);
    expect(storage.data.get(SAVE_KEY)).toBe(store.code());
  });

  it('comes back after a reload as the same design', () => {
    const storage = memoryStorage();
    const rng = stream(config.seed, 'history-reload');
    const store = createDesignStore(first, { ...base, storage });
    for (let i = 0; i < 40; i += 1) store.change(randomEdit(rng));
    const reloaded = createDesignStore(loadSavedDesign(storage, cat, defaults), { ...base, storage });
    expect(reloaded.get()).toEqual(store.get());
    expect(reloaded.code()).toBe(store.code());
    expect(decodeDesign(reloaded.code(), cat, defaults)).toEqual(store.get());
  });

  it('carries on when the browser will not save', () => {
    const blocked: DesignStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    const store = createDesignStore(first, { ...base, storage: blocked });
    expect(store.change((d) => ({ ...d, lights: 300 }))).toBe(true);
    expect(store.saved()).toBe(false);
    expect(store.undo()).toBe(true);
    expect(store.get()).toEqual(first);
  });
});
