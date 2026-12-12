// The loading state of a card (src/ui/busy.ts): which cards wait, how far each has come, and what is said aloud.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { busyFromAddress, busyKey, busyOf, busySaid, busyShare, withBusy, type Busy } from '../src/ui/busy';
import { copy } from '../src/ui/copy';

describe('the loading state of a card', () => {
  const none: Busy = new Map();

  it('names a card as the panel does, by its action and its value', () => {
    expect(busyKey('species', 'noble')).toBe('species:noble');
    expect(busyOf(withBusy(none, 'species', 'noble', 0.4), 'species', 'noble')).toBe(0.4);
    expect(busyOf(withBusy(none, 'species', 'noble', 0.4), 'species', 'fraser')).toBeNull();
    expect(busyOf(withBusy(none, 'species', 'noble', 0.4), undefined, 'noble')).toBeNull();
  });

  it('keeps a share between nothing and all, and takes what is not a number as nothing', () => {
    expect([-1, 0, 0.25, 1, 7, Number.NaN, Number.POSITIVE_INFINITY].map(busyShare)).toEqual([0, 0, 0.25, 1, 1, 0, 0]);
  });

  it('holds more than one card at a time and lets each go by itself, changing no list it was given', () => {
    const one = withBusy(none, 'species', 'noble', 0.2);
    const two = withBusy(one, 'room', 'cabin', 0.7);
    expect([...two.entries()]).toEqual([
      ['species:noble', 0.2],
      ['room:cabin', 0.7],
    ]);
    expect(one.size).toBe(1);
    const left = withBusy(two, 'species', 'noble', null);
    expect([...left.keys()]).toEqual(['room:cabin']);
    expect(two.size).toBe(2);
    expect(withBusy(left, 'species', 'noble', null).size).toBe(1);
  });

  it('speaks once when a card starts and once when it is there, not at every step', () => {
    expect(busySaid(null, 0)).toBe('start');
    expect(busySaid(0, 0.5)).toBeNull();
    expect(busySaid(0.5, 1)).toBeNull();
    expect(busySaid(1, null)).toBe('end');
    expect(busySaid(null, null)).toBeNull();
    expect(copy.added.cardLoading('Noble Fir')).toBe('Loading Noble Fir');
    expect(copy.added.cardReady('Noble Fir')).toBe('Noble Fir is ready');
  });

  it('reads the review address that holds a card as loading, and nothing else', () => {
    expect(busyFromAddress('species:noble:40')).toEqual({ action: 'species', value: 'noble', share: 0.4 });
    expect(busyFromAddress('room:cabin:250')).toEqual({ action: 'room', value: 'cabin', share: 1 });
    for (const bad of [null, '', 'species', 'species:noble', 'species:noble:', 'species:noble:x', ':noble:40', 'a:b:c:d']) expect(busyFromAddress(bad)).toBeNull();
  });

  it('is drawn by the style sheet on a tile and on a chip, by the share the page sets, and tells a screen reader', () => {
    const css = readFileSync('src/ui/ui.css', 'utf8');
    expect(css.includes('.tile.busy .ph::before')).toBe(true);
    expect(css.includes('.chip.busy')).toBe(true);
    expect((css.match(/var\(--load/g) ?? []).length).toBeGreaterThanOrEqual(2);
    const mount = readFileSync('src/ui/mount.ts', 'utf8');
    expect(mount.includes("setAttribute('aria-busy', 'true')")).toBe(true);
    expect(mount.includes("removeAttribute('aria-busy')")).toBe(true);
    expect(mount.includes('id="say"')).toBe(true);
  });
});
