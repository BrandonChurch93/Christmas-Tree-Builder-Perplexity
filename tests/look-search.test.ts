// The search a page reads its look from (decision (256), point 2, the flip prepared): one call in core that every
// reader of the look word asks. While the one constant LOOK_OPENS_REAL says no it gives the page's own search, so
// nothing moves. While it says yes, a live page whose address has no look word reads look=all; a capture,
// autopilot or probe page reads its address as written. The word plain names the stand-ins whole: it names no part.
// No test here reads the constant's answer as a fixed one (decision (441), point 5): each follows the constant or
// says which lay it means by the call's second word, so the file stands green before the lead's turn and after it.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOOK_KEPT, LOOK_OPENS_REAL, LOOK_PLAIN, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookFromAddress, lookLeftOut, lookOn, lookSearch, setLook } from '../src/core/lookSettings';

const PARTS = ['fraser', 'room', 'lights'] as const;
/** Searches of every kind a page is opened with. */
const SEARCHES = ['', '?', '?frame=270', '?look=all', '?look=plain', '?mode=probe', '?mode=capture&frame=599', '?look=fraser,lights,-glow&level=low', '?look=', '?budget&level=low'] as const;
const allOff = (): void => {
  for (const word of PARTS) setLook(word, false);
  for (const word of LOOK_TRIALS) setLook(word, LOOK_KEPT.includes(word));
};

afterEach(() => {
  allOff();
  vi.unstubAllGlobals();
});

describe('the search a page reads its look from', () => {
  it('the constant of the flip is one yes or no, and the call with no second word follows it', () => {
    expect(typeof LOOK_OPENS_REAL).toBe('boolean');
    // The lay a bare live page opens on: the stand-ins while it says no, the real units once the lead turns it.
    expect(lookSearch('')).toBe(LOOK_OPENS_REAL ? '?look=all' : '');
    expect(new URLSearchParams(lookSearch('?level=low')).get('look')).toBe(LOOK_OPENS_REAL ? 'all' : null);
    for (const search of SEARCHES) expect(lookSearch(search), search).toBe(lookSearch(search, LOOK_OPENS_REAL));
  });

  it('under the answer no it gives every search back as written', () => {
    for (const search of SEARCHES) expect(lookSearch(search, false), search).toBe(search);
  });

  it('with no search given it takes the page\'s own, and where there is no page it is empty', () => {
    expect(typeof location).toBe('undefined');
    expect(lookSearch()).toBe('');
    expect(lookSearch(undefined, false)).toBe('');
    expect(lookSearch(undefined, true)).toBe('');
    vi.stubGlobal('location', { search: '?level=low' });
    expect(lookSearch(undefined, false)).toBe('?level=low');
    expect(lookSearch(undefined, true)).toBe('?level=low&look=all');
    expect(lookSearch()).toBe(LOOK_OPENS_REAL ? '?level=low&look=all' : '?level=low');
    vi.stubGlobal('location', { search: '?look=plain' });
    expect(lookSearch(undefined, false)).toBe('?look=plain');
    expect(lookSearch(undefined, true)).toBe('?look=plain');
    expect(lookSearch()).toBe('?look=plain');
  });

  it('while the constant says yes a live page with no look word reads look=all, the rest of its search kept', () => {
    expect(lookSearch('', true)).toBe('?look=all');
    expect(lookSearch('?', true)).toBe('?look=all');
    expect(lookSearch('?level=low', true)).toBe('?level=low&look=all');
    expect(lookSearch('?budget&level=low', true)).toBe('?budget&level=low&look=all');
    expect(lookSearch('?mode=live&frame=3', true)).toBe('?mode=live&frame=3&look=all');
    // A look word that is there and empty is no look word.
    expect(new URLSearchParams(lookSearch('?look=&level=low', true)).get('look')).toBe('all');
    expect(new URLSearchParams(lookSearch('?look=&level=low', true)).get('level')).toBe('low');
    expect(new URLSearchParams(lookSearch('?look=&level=low', true)).getAll('look')).toEqual(['all']);
    // Every reader finds the word where it looks for it.
    for (const search of ['', '?', '?level=low', '?budget&level=low', '?scene=test']) expect(new URLSearchParams(lookSearch(search, true)).get('look'), search).toBe('all');
  });

  it('a page that carries a look word reads it as written under either answer of the constant', () => {
    for (const search of ['?look=all', '?look=plain', '?look=fraser', '?look=all,-poolgreen', '?level=low&look=lights,spark:3', '?look=plain&mode=probe']) expect(lookSearch(search, true), search).toBe(search);
  });

  it('a capture, autopilot or probe page reads its address as written under either answer', () => {
    for (const search of ['?mode=capture', '?mode=capture&frame=599', '?mode=autopilot', '?mode=probe', '?mode=probe&level=low', '?frame=12&mode=capture']) expect(lookSearch(search, true), search).toBe(search);
    // A mode that is none of the three is the live page.
    expect(lookSearch('?mode=other', true)).toBe('?mode=other&look=all');
  });

  it('the word plain names no part and no trial: it switches nothing on and nothing off', () => {
    expect(LOOK_PLAIN).toBe('plain');
    expect([...PARTS, ...LOOK_TRIALS] as string[]).not.toContain(LOOK_PLAIN);
    expect(lookAsked([LOOK_PLAIN])).toEqual([]);
    expect(lookLeftOut([LOOK_PLAIN])).toEqual([]);
    allOff();
    lookFromAddress(`?look=${LOOK_PLAIN}`);
    for (const word of PARTS) expect(lookOn(word), word).toBe(false);
    for (const word of LOOK_TRIALS) expect(lookOn(word), word).toBe(LOOK_KEPT.includes(word));
  });

  it('the look\'s own reader takes the call\'s answer: under no, no word and the word plain alike; under yes, the real units', () => {
    allOff();
    lookFromAddress(lookSearch('', false));
    for (const word of PARTS) expect(lookOn(word), word).toBe(false);
    // With no second word the bare page's lay is the constant's.
    allOff();
    lookFromAddress(lookSearch(''));
    for (const word of PARTS) expect(lookOn(word), word).toBe(LOOK_OPENS_REAL);
    allOff();
    lookFromAddress(lookSearch('', true));
    for (const word of PARTS) expect(lookOn(word), word).toBe(true);
    for (const word of LOOK_TRIALS) expect(lookOn(word), word).toBe(LOOK_WITH_ALL.includes(word) || LOOK_KEPT.includes(word));
    allOff();
    lookFromAddress(lookSearch('?look=plain', true));
    for (const word of PARTS) expect(lookOn(word), word).toBe(false);
    for (const word of LOOK_TRIALS) expect(lookOn(word), word).toBe(LOOK_KEPT.includes(word));
    allOff();
    lookFromAddress(lookSearch('?mode=probe', true));
    for (const word of PARTS) expect(lookOn(word), word).toBe(false);
  });
});
