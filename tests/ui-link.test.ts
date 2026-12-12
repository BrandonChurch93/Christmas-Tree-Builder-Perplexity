import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import {
  SAVE_KEY,
  codeFromHash,
  encodeDesign,
  firstDesign,
  hashFromCode,
  listsOf,
  startingDesign,
  type Design,
  type DesignStorage,
} from '../src/app/design';
import { createDesignStore } from '../src/app/history';
import { dropLinkOnChange, hashWithoutCode, shareAddress, type LinkPlace } from '../src/app/link';

// A tree opened by a link, as ruled:
// (a) the link's design is shown and the browser's saved copy is not written until the first change;
// (b) at the first change the code leaves the address by replacing the entry, and the changed design is saved;
// (c) the share link always carries the code of the design on the screen.

const cat = config.catalogue;
const defaults = config.defaults;
const L = listsOf(cat);
const first = firstDesign(cat, defaults);
const other = <T>(list: readonly T[], now: T): T => list.find((x) => x !== now) as T;

/** The visitor's own tree, kept in the browser before the link is opened. */
const own: Design = { ...first, species: other(L.species, first.species) };
/** The tree in the link. */
const linked: Design = { ...first, topper: other(L.toppers, first.topper) };
/** One change a visitor makes to the linked tree. */
const change = (d: Design): Design => ({ ...d, lights: d.lights === 0 ? 250 : 0 });

function memory(): DesignStorage & { data: Map<string, string>; writes: number } {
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

/** A page opened at an address, as src/main.ts opens it: the place, the history and the store. */
function open(hash: string, storage: DesignStorage) {
  const place: LinkPlace = { origin: 'https://tree.example', pathname: '/', search: '?scene=blockout', hash };
  const calls: string[] = [];
  const history = {
    state: null,
    entries: 1,
    replaceState(_state: unknown, _unused: string, url: string) {
      calls.push(url);
      const at = url.indexOf('#');
      place.hash = at < 0 ? '' : url.slice(at);
    },
    pushState() {
      history.entries += 1;
    },
  };
  const from = startingDesign({ hash, storage }, cat, defaults);
  const store = createDesignStore(from.design, { catalogue: cat, defaults, storage });
  dropLinkOnChange(store, () => place, history);
  return { place, history, calls, store, source: from.source };
}

describe('a tree opened by a link', () => {
  const ownCode = encodeDesign(own, cat);
  const linkCode = encodeDesign(linked, cat);

  it('the three trees of this test are three different trees', () => {
    expect(new Set([ownCode, linkCode, encodeDesign(first, cat)]).size).toBe(3);
  });

  it('(a) shows the design of the link and does not write the saved copy', () => {
    const storage = memory();
    storage.data.set(SAVE_KEY, ownCode);
    const page = open(hashFromCode(linkCode), storage);
    expect(page.source).toBe('link');
    expect(page.store.code()).toBe(linkCode);
    expect(storage.writes).toBe(0);
    expect(storage.data.get(SAVE_KEY)).toBe(ownCode);
    expect(page.calls).toEqual([]);
    expect(page.place.hash).toBe(hashFromCode(linkCode));
  });

  it('(a) a reload before any change shows the link again, and the saved copy is still the visitor\'s own', () => {
    const storage = memory();
    storage.data.set(SAVE_KEY, ownCode);
    const page = open(hashFromCode(linkCode), storage);
    const again = open(page.place.hash, storage);
    expect(again.store.code()).toBe(linkCode);
    expect(storage.data.get(SAVE_KEY)).toBe(ownCode);
  });

  it('(b) the first change drops the code by replacing the entry, and saves the changed design', () => {
    const storage = memory();
    storage.data.set(SAVE_KEY, ownCode);
    const page = open(hashFromCode(linkCode), storage);
    expect(page.store.change(change)).toBe(true);
    const changed = page.store.code();
    expect(changed).not.toBe(linkCode);
    expect(page.calls).toEqual(['/?scene=blockout']);
    expect(page.history.entries).toBe(1);
    expect(codeFromHash(page.place.hash)).toBe(null);
    expect(storage.data.get(SAVE_KEY)).toBe(changed);
    // A reload: the address has no code now, so the saved design is the one shown.
    const again = open(page.place.hash, storage);
    expect(again.source).toBe('saved');
    expect(again.store.code()).toBe(changed);
  });

  it('(b) the address is replaced once, not at every change, and undo counts as a change', () => {
    const storage = memory();
    const page = open(hashFromCode(linkCode), storage);
    page.store.change(change);
    page.store.change((d) => ({ ...d, species: other(L.species, d.species) }));
    page.store.undo();
    expect(page.calls.length).toBe(1);
    const undone = open(hashFromCode(linkCode), memory());
    undone.store.change(change);
    undone.store.undo();
    expect(undone.store.code()).toBe(linkCode);
    expect(codeFromHash(undone.place.hash)).toBe(null);
  });

  it('(b) a change that changes nothing leaves the address and the saved copy alone', () => {
    const storage = memory();
    storage.data.set(SAVE_KEY, ownCode);
    const page = open(hashFromCode(linkCode), storage);
    expect(page.store.change((d) => ({ ...d }))).toBe(false);
    expect(page.calls).toEqual([]);
    expect(storage.data.get(SAVE_KEY)).toBe(ownCode);
  });

  it('(b) a page with no code in its address is never replaced', () => {
    const page = open('', memory());
    page.store.change(change);
    expect(page.calls).toEqual([]);
  });

  it('(b) a browser that refuses to replace the entry does not stop the change or the save', () => {
    const storage = memory();
    const place: LinkPlace = { origin: 'https://tree.example', pathname: '/', search: '', hash: hashFromCode(linkCode) };
    const store = createDesignStore(linked, { catalogue: cat, defaults, storage });
    dropLinkOnChange(store, () => place, {
      state: null,
      replaceState() {
        throw new Error('refused');
      },
    });
    expect(store.change(change)).toBe(true);
    expect(storage.data.get(SAVE_KEY)).toBe(store.code());
  });

  it('(c) the share link carries the code of the design on the screen, before and after a change', () => {
    const page = open(hashFromCode(linkCode), memory());
    expect(shareAddress(page.place, page.store.code())).toBe(`https://tree.example/?scene=blockout#d=${linkCode}`);
    page.store.change(change);
    const url = shareAddress(page.place, page.store.code());
    expect(codeFromHash(url.slice(url.indexOf('#')))).toBe(page.store.code());
    expect(url.startsWith('https://tree.example/?scene=blockout#d=')).toBe(true);
    // The link opens the changed tree in a browser that holds nothing.
    const there = open(url.slice(url.indexOf('#')), memory());
    expect(there.store.code()).toBe(page.store.code());
  });

  it('the fragment loses its code and keeps what else it holds', () => {
    expect(hashWithoutCode('#d=AbC')).toBe('');
    expect(hashWithoutCode('#x=1&d=AbC')).toBe('#x=1');
    expect(hashWithoutCode('#d=AbC&x=1')).toBe('#x=1');
    expect(hashWithoutCode('#x=1')).toBe('#x=1');
    expect(hashWithoutCode('')).toBe('');
  });

  it('the page is wired to it: main drops the link at a change, and the share button asks for the share address', () => {
    const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
    const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
    expect(main).toContain('dropLinkOnChange(store, () => location, history)');
    expect(mount).toContain('shareAddress(location, store.code())');
    expect(main).not.toContain('pushState');
    expect(mount).not.toContain('pushState');
  });
});
