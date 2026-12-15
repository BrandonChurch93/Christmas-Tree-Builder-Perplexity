// The ornaments' reader of the look word (decisions (256) point 2 and (336)): it asks core's one call, lookSearch,
// for the search a page reads its look from, and never the address itself. So on the day the constant of the flip
// is turned, a live page with no look word hangs the real ornaments, ?look=plain hangs the stand-ins, and a
// capture, autopilot or probe page reads its address as written.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

const said = vi.hoisted(() => ({ search: '', asked: [] as unknown[][] }));
vi.mock('../src/core/lookSettings', async (original) => ({
  ...(await original<typeof import('../src/core/lookSettings')>()),
  lookSearch: (...given: unknown[]) => { said.asked.push(given); return said.search; },
}));

import { ornamentsFromAddress, realOrnamentsOn, setOrnamentLook } from '../src/world/ornaments/ornamentSettings';

const core = await vi.importActual<typeof import('../src/core/lookSettings')>('../src/core/lookSettings');

afterEach(() => {
  setOrnamentLook(null);
  said.search = '';
  said.asked.length = 0;
  vi.unstubAllGlobals();
});

describe('the ornaments\' reader of the look word', () => {
  it('asks the one call for the search, with nothing of its own, and takes its answer and not the address', () => {
    // The address says nothing; the call says all: the real ornaments hang.
    vi.stubGlobal('location', { search: '' });
    said.search = '?look=all';
    expect(realOrnamentsOn()).toBe(true);
    // The address says all; the call says plain: the stand-ins hang.
    vi.stubGlobal('location', { search: '?look=all' });
    said.search = '?look=plain';
    expect(realOrnamentsOn()).toBe(false);
    said.search = '?level=low&look=fraser,ornaments';
    expect(realOrnamentsOn()).toBe(true);
    // Asked each time, and with no search and no constant of its own: the call's own page and the one constant.
    expect(said.asked).toEqual([[], [], []]);
    // The file names the address nowhere.
    expect(readFileSync('src/world/ornaments/ornamentSettings.ts', 'utf8')).not.toContain('location');
  });

  it('a hand\'s setting stands over the search and does not ask for it; null hands the choice back', () => {
    said.search = '?look=all';
    setOrnamentLook(false);
    expect(realOrnamentsOn()).toBe(false);
    said.search = '';
    setOrnamentLook(true);
    expect(realOrnamentsOn()).toBe(true);
    expect(said.asked).toEqual([]);
    setOrnamentLook(null);
    expect(realOrnamentsOn()).toBe(false);
    expect(said.asked).toEqual([[]]);
  });

  it('by the call as core has it: turned, a live page with no look word hangs the real ornaments; plain, and a capture, autopilot or probe page as written, do not', () => {
    const on = (search: string, opensReal: boolean): boolean => ornamentsFromAddress(core.lookSearch(search, opensReal));
    for (const search of ['', '?', '?level=low', '?look=', '?mode=live&frame=3']) {
      expect(on(search, true), search).toBe(true);
      expect(on(search, false), search).toBe(false);
    }
    for (const search of ['?look=plain', '?look=fraser,room', '?mode=capture&frame=599', '?mode=autopilot', '?mode=probe']) {
      expect(on(search, true), search).toBe(false);
    }
    for (const turned of [true, false]) {
      expect(on('?look=all', turned)).toBe(true);
      expect(on('?mode=capture&look=ornaments', turned)).toBe(true);
    }
  });
});
