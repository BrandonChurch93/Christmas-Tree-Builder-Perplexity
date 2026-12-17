// The loading state of a card (src/ui/busy.ts): which cards wait, how far each has come, and what is said aloud.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { busyFromAddress, busyKey, busyName, busyOf, busySaid, busyShare, busyStill, withBusy, type Busy, type BusyNames } from '../src/ui/busy';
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

  it('names the waiting card from the lists of the panel, so it is said whichever step is open', () => {
    const names: BusyNames = {
      species: [{ id: 'fraser', name: 'Fraser Fir' }, { id: 'noble', name: 'Noble Fir' }],
      garland: [{ id: 'Bead Strand', name: 'Bead Strand' }],
    };
    expect(busyName(names, 'species', 'noble')).toBe('Noble Fir');
    expect(busyName(names, 'garland', 'Bead Strand')).toBe('Bead Strand');
    // A card the lists do not know is not said by its code.
    expect(busyName(names, 'species', 'cedar')).toBe('');
    expect(busyName(names, 'height', '7.5')).toBe('');
    // The page reads the name from the lists and not from the cards of the open step.
    const mount = readFileSync('src/ui/mount.ts', 'utf8');
    const at = mount.indexOf('loading(action, value, share) {');
    const body = mount.slice(at, mount.indexOf('key: onTreeKey', at));
    expect(at).toBeGreaterThan(0);
    expect(body.includes('busyName(busyNames, action, value)')).toBe(true);
    expect(body.includes('querySelector')).toBe(false);
    expect(body.includes('$$(')).toBe(false);
    for (const action of ['theme', 'species', 'room', 'family']) expect(new RegExp(`\\b${action}: cat\\.`).test(mount)).toBe(true);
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

  it('holds a load the scene cannot measure by its own word, apart from a true nothing, and a measured share takes over from it', () => {
    const wait = withBusy(none, 'room', 'cabin', 'unmeasured');
    expect(busyOf(wait, 'room', 'cabin')).toBe('unmeasured');
    expect(busyOf(withBusy(none, 'room', 'cabin', 0), 'room', 'cabin')).toBe(0);
    expect(busyOf(withBusy(wait, 'room', 'cabin', 0.3), 'room', 'cabin')).toBe(0.3);
    expect(busyOf(withBusy(wait, 'room', 'cabin', null), 'room', 'cabin')).toBeNull();
    // Said as any other load: once at its start and once at its end, never between.
    expect(busySaid(null, 'unmeasured')).toBe('start');
    expect(busySaid('unmeasured', 'unmeasured')).toBeNull();
    expect(busySaid('unmeasured', 0.2)).toBeNull();
    expect(busySaid('unmeasured', null)).toBe('end');
    // The review address takes the word in place of a per cent, and only that word.
    expect(busyFromAddress('room:cabin:unmeasured')).toEqual({ action: 'room', value: 'cabin', share: 'unmeasured' });
    expect(busyFromAddress('room:cabin:0')).toEqual({ action: 'room', value: 'cabin', share: 0 });
    for (const bad of ['room:cabin:Unmeasured', 'room:cabin:unknown', 'room:cabin:null']) expect(busyFromAddress(bad)).toBeNull();
  });

  it('draws a load with no measure as a piece that travels, with no width from a share, and standing where nothing may move', () => {
    const css = readFileSync('src/ui/ui.css', 'utf8');
    const mount = readFileSync('src/ui/mount.ts', 'utf8');
    // The page marks the card by a word and takes the share's width off it.
    const mark = mount.slice(mount.indexOf('function markBusy'), mount.indexOf('function drawContent'));
    expect(mark.includes("el.dataset.load = 'unmeasured'")).toBe(true);
    expect(mark.includes('delete el.dataset.load')).toBe(true);
    expect((mark.match(/removeProperty\('--load'\)/g) ?? []).length).toBe(2);
    // One pass is one named value, read by the tile's piece and by the chip's band; both run evenly and without end.
    expect((css.match(/--load-pass:/g) ?? []).length).toBe(1);
    expect(/--load-pass:1\.2s;/.test(css)).toBe(true);
    const tile = /\.tile\.busy\[data-load="unmeasured"\] \.ph::before\{([^}]*)\}/.exec(css)?.[1] ?? '';
    const chip = /\.chip\.busy\[data-load="unmeasured"\]\{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(tile.includes('animation:load-pass var(--load-pass) linear infinite')).toBe(true);
    expect(chip.includes('animation:load-band var(--load-pass) linear infinite')).toBe(true);
    expect(css.includes('@keyframes load-pass{')).toBe(true);
    expect(css.includes('@keyframes load-band{')).toBe(true);
    // Standing, the piece is the middle third: neither empty nor full. No share is read by either rule.
    expect(tile.includes('left:33.333%;width:33.333%')).toBe(true);
    expect(chip.includes('50% 0/33.333% 100% no-repeat')).toBe(true);
    expect(tile.includes('--load,') || chip.includes('--load,')).toBe(false);
    // Reduced motion only shortens an animation elsewhere in the sheet, which does not stop a loop: this one is
    // stopped by name. The film stops every animation of the interface.
    expect(css.includes('@media (prefers-reduced-motion:reduce){.tile.busy[data-load="unmeasured"] .ph::before,.chip.busy[data-load="unmeasured"]{animation:none !important}}')).toBe(true);
    expect(/#app\.film \*::before[^{]*\{[^}]*animation:none !important/.test(css)).toBe(true);
    // No other loop stands in the interface's sheet, but one: the lit bulbs of the preloader breathe (decision
    // (812), 3 (a)), and the first bulb from the first paint (decision (818), 3), each stopped by name under
    // reduced motion as this one is.
    // And the whole unlit string breathes as one on opacity alone (decision (833), 3), stopped by name likewise.
    expect((css.match(/infinite/g) ?? []).length).toBe(5);
    expect(css.includes('.bulb:not(.on):not(:first-of-type) i{animation:strand-breathe 5.4s ease-in-out infinite}')).toBe(true);
    expect(css.includes('@media (prefers-reduced-motion:reduce){.bulb:not(.on):not(:first-of-type) i{animation:none !important}}')).toBe(true);
    expect(css.includes('.bulb:first-of-type i{animation:bulb-breathe 3.6s ease-in-out infinite}')).toBe(true);
    expect(css.includes('@media (prefers-reduced-motion:reduce){.bulb:first-of-type i{animation:none !important}}')).toBe(true);
    expect(css.includes('.bulb.on i{animation:bulb-breathe 3.6s ease-in-out infinite}')).toBe(true);
    expect(css.includes('@media (prefers-reduced-motion:reduce){.bulb.on i{animation:none !important}}')).toBe(true);
  });

  it('does not say a card is ready when the design holds another: a load the scene let go ends in silence', () => {
    expect(busySaid(0.4, null, true)).toBe('end');
    expect(busySaid(0.4, null, false)).toBeNull();
    expect(busySaid('unmeasured', null, false)).toBeNull();
    // The start is said whatever the design holds: a theme starts the load of a tree before the design has it.
    expect(busySaid(null, 'unmeasured', false)).toBe('start');
    expect(busyStill({ room: 'studio' }, 'room', 'cabin')).toBe(false);
    expect(busyStill({ room: 'cabin' }, 'room', 'cabin')).toBe(true);
    expect(busyStill({ garland: null }, 'garland', 'Bead Strand')).toBe(false);
    // A part the design keeps no single choice of (an ornament family, a theme) cannot be let go by it.
    expect(busyStill({ room: 'cabin' }, 'family', 'vintage')).toBe(true);
    const mount = readFileSync('src/ui/mount.ts', 'utf8');
    const at = mount.indexOf('loading(action, value, share) {');
    const body = mount.slice(at, mount.indexOf('key: onTreeKey', at));
    expect(body.includes('busySaid(before, share, busyStill(held(), action, value))')).toBe(true);
    expect(/const held = \(\): BusyHeld => \{[^}]*species: d\.species[^}]*room: d\.room/.test(mount)).toBe(true);
  });
});
