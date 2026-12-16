import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLOSED_BUT_CAPTURE, CLOSED_SAYINGS, CLOSED_WORDS, closedButCapture, closedWord, visitorsAddress, visitorsSearch } from '../src/app/doors';
import { shareAddress } from '../src/app/link';
import { keptWords, wordNotKept, wordsLost } from '../tools/ui-review-lib.mjs';

// THE CLOSED WORDS (the lead's decisions (661), point 4, and (662), point 4). In a release build:
// (a) closed: mode=probe with back, mode=autopilot, scene=study with its words, loader, busy, cloth. A closed word is
//     read as if the address did not hold it: the page opens as a visitor's;
// (b), (c), (d) they stay: mode=capture, scene=test, level, start, format, list as it is, the tree's code, still, budget;
// (e) look, smooth and roomPrograms are closed by the same going on every address that does not say mode=capture; a
//     capture page keeps all three as written, for the tools (decision (662), point 4 (b));
// (f) a share link carries none of the closed words and none of the three.
// A review build closes nothing.

const at = (search: string, hash = ''): { pathname: string; search: string; hash: string } => ({ pathname: '/tree/', search, hash });
/** Where a release build goes from this search; null where it starts as it stands. */
const release = (search: string, hash = ''): string | null => visitorsAddress(at(search, hash), false);

describe('(a) the words closed in a release build, one by one', () => {
  it('mode=probe: the measuring page is a visitor\'s page, and its way back goes with it', () => {
    expect(release('?mode=probe')).toBe('/tree/');
    expect(release('?mode=probe&level=high&back=level%3Dlow')).toBe('/tree/?level=high');
    // The measuring page took the look as written; the visitor's page that comes in its place takes the release's own.
    expect(release('?mode=probe&look=all&back=level%3Dlow')).toBe('/tree/');
    expect(release('?level=low&mode=probe&back=')).toBe('/tree/?level=low');
    expect(release('?back=level%3Dlow')).toBe('/tree/');
  });

  it('mode=autopilot: a visitor\'s page', () => {
    expect(release('?mode=autopilot')).toBe('/tree/');
    expect(release('?mode=autopilot&level=medium')).toBe('/tree/?level=medium');
  });

  it('scene=study and its words: a visitor\'s page, also where the capture page is asked for', () => {
    expect(release('?scene=study')).toBe('/tree/');
    expect(release('?scene=study&study=tree.tall')).toBe('/tree/');
    expect(release('?mode=capture&scene=study&study=one&design=Ribbed&finish=Mirror&colour=Red&size=Small&ground=1C1C1F')).toBe('/tree/?mode=capture');
    // The study's words alone open nothing; they leave the address as the scene's word does.
    for (const word of ['study=one', 'design=Ribbed', 'finish=Mirror', 'colour=Red', 'size=Small', 'ground=1C1C1F']) expect(release(`?${word}`)).toBe('/tree/');
  });

  it('loader: the preloader is not held', () => {
    expect(release('?loader=78')).toBe('/tree/');
    expect(release('?loader=0&still=2')).toBe('/tree/?still=2');
    expect(release('?loader')).toBe('/tree/');
  });

  it('busy: no card is held as loading', () => {
    expect(release('?busy=room:cabin:40')).toBe('/tree/');
    expect(release('?scene=blockout&busy=species:noble:40')).toBe('/tree/?scene=blockout');
  });

  it('cloth: the skirt keeps its lesser share of the bulbs\' light', () => {
    expect(release('?cloth=whole')).toBe('/tree/');
    expect(release('?cloth=whole&level=high')).toBe('/tree/?level=high');
  });

  it('the list of them is the ruled one and no longer', () => {
    expect([...CLOSED_WORDS].sort()).toEqual(['back', 'busy', 'cloth', 'colour', 'design', 'finish', 'ground', 'loader', 'size', 'study']);
    expect(CLOSED_SAYINGS).toEqual({ mode: ['probe', 'autopilot'], scene: ['study'] });
    expect([...CLOSED_BUT_CAPTURE]).toEqual(['look', 'smooth', 'roomPrograms', 'beads']);
  });

  it('a word is read as the page reads it: its name written another way is the same word', () => {
    expect(closedWord('%6Coader=78')).toBe(true);
    expect(closedWord('mode=pro%62e')).toBe(true);
    expect(closedWord('Loader=78')).toBe(false);
    expect(closedWord('mode=Probe')).toBe(false);
  });

  it('the tree\'s code and every other word stand as written, in their order', () => {
    expect(release('?level=low&loader=78&still=2', '#d=AbC')).toBe('/tree/?level=low&still=2#d=AbC');
    expect(release('?loader=78', '#d=AbC')).toBe('/tree/#d=AbC');
    expect(visitorsSearch('?a=1&busy=x:y:1&b=%20&c')).toBe('?a=1&b=%20&c');
    expect(visitorsSearch('')).toBe('');
    expect(visitorsSearch('?loader=1')).toBe('');
  });

  it('the first mode is the page\'s: a closed one before an open one leaves the open one', () => {
    expect(release('?mode=probe&mode=capture')).toBe('/tree/?mode=capture');
    expect(release('?mode=capture&mode=probe')).toBe('/tree/?mode=capture');
  });
});

describe('(e) look, smooth and roomPrograms: closed on every page but the capture page', () => {
  it('look: a visitor\'s page names no part real or stand-in, whatever the word says', () => {
    expect(release('?look=plain')).toBe('/tree/');
    expect(release('?look=all')).toBe('/tree/');
    expect(release('?look=fraser,-lights&level=low')).toBe('/tree/?level=low');
    expect(release('?look')).toBe('/tree/');
    expect(release('?look=', '#d=AbC')).toBe('/tree/#d=AbC');
    expect(release('?%6Cook=plain')).toBe('/tree/');
  });

  it('smooth: a visitor\'s frame is smoothed as the release has it', () => {
    expect(release('?smooth=off')).toBe('/tree/');
    expect(release('?level=high&smooth=off')).toBe('/tree/?level=high');
  });

  it('roomPrograms: a visitor\'s room is drawn by the release\'s own programs', () => {
    expect(release('?roomPrograms=none')).toBe('/tree/');
    expect(release('?roomPrograms=some&still=2')).toBe('/tree/?still=2');
  });

  it('beads (decision (664), point 5 (b)): a visitor\'s beads are the kept ones, whatever the word says; the capture page keeps it; a link carries it not', () => {
    expect(release('?beads=cut')).toBe('/tree/');
    expect(release('?beads')).toBe('/tree/');
    expect(release('?level=high&beads=cut', '#d=AbC')).toBe('/tree/?level=high#d=AbC');
    expect(release('?mode=live&beads=cut')).toBe('/tree/?mode=live');
    expect(release('?mode=capture&look=all&beads=cut')).toBeNull();
    expect(release('?mode=capture&beads=cut&loader=78')).toBe('/tree/?mode=capture&beads=cut');
    // A review build closes nothing.
    expect(visitorsAddress({ pathname: '/tree/', search: '?beads=cut', hash: '' }, true)).toBeNull();
  });

  it('every page that does not say mode=capture loses all three: the live page, the test scene, a mode that is none', () => {
    expect(release('?mode=live&look=plain&smooth=off&roomPrograms=none')).toBe('/tree/?mode=live');
    expect(release('?scene=test&look=fraser')).toBe('/tree/?scene=test');
    expect(release('?mode=film&look=plain')).toBe('/tree/?mode=film');
    expect(release('?mode=Capture&look=plain')).toBe('/tree/?mode=Capture');
    // A closed mode leaves first; the page that comes is a visitor's and takes none of the three.
    expect(release('?mode=probe&look=fraser&roomPrograms=none')).toBe('/tree/');
    expect(release('?mode=autopilot&smooth=off')).toBe('/tree/');
  });

  it('the capture page keeps all three as written, for the tools', () => {
    for (const search of ['?mode=capture&look=plain', '?mode=capture&scene=test&format=preview&look=fraser', '?look=all&smooth=off&roomPrograms=none&mode=capture', '?mode=capture&format=hd&look='])
      expect([search, release(search)]).toEqual([search, null]);
    // A closed word beside them leaves; the three stay where they stood.
    expect(release('?mode=capture&look=fraser,lights&loader=78&smooth=off')).toBe('/tree/?mode=capture&look=fraser,lights&smooth=off');
    expect(release('?mode=capture&scene=study&study=tree&look=fraser&roomPrograms=none')).toBe('/tree/?mode=capture&look=fraser&roomPrograms=none');
    // The first mode is the page's: capture said after a closed mode is the page's once that has left.
    expect(release('?mode=probe&mode=capture&look=plain')).toBe('/tree/?mode=capture&look=plain');
    // Capture said second after a mode that stays is not the page's mode: the page is not a capture page.
    expect(release('?mode=live&mode=capture&look=plain')).toBe('/tree/?mode=live&mode=capture');
  });

  it('a word is one of the three by its name as the page reads it', () => {
    expect(closedButCapture('look=plain')).toBe(true);
    expect(closedButCapture('room%50rograms=none')).toBe(true);
    expect(closedButCapture('roomprograms=none')).toBe(false);
    expect(closedButCapture('looks=plain')).toBe(false);
  });
});

describe('(b), (c), (d) the words that stay: the release starts where it stands', () => {
  it('goes nowhere for an address with no closed word', () => {
    const stay = [
      '',
      '?',
      '?mode=capture',
      '?mode=capture&format=hd',
      '?scene=test',
      '?scene=test&mode=capture&level=low',
      '?scene=blockout',
      '?mode=live',
      '?mode=film',
      '?level=high',
      '?level=low&start=sharp',
      '?still=2',
      '?budget',
      '?budget=card',
      '?list=whole',
      '?mode=capture&look=plain',
      '?mode=capture&format=hd&look=fraser,room,ornaments&smooth=off&roomPrograms=none',
    ];
    for (const search of stay) expect([search, release(search, '#d=AbC')]).toEqual([search, null]);
  });
});

describe('a review build closes nothing', () => {
  it('starts where it stands, whatever the address holds', () => {
    for (const search of ['?mode=probe&back=x', '?mode=autopilot', '?scene=study&study=one&design=Ribbed', '?loader=78', '?busy=room:cabin:40', '?cloth=whole', '?look=plain', '?smooth=off', '?roomPrograms=none'])
      expect([search, visitorsAddress(at(search), true)]).toEqual([search, null]);
  });
});

describe('(f) the share link of a release build', () => {
  const place = { origin: 'https://tree.example', pathname: '/', hash: '' };
  const link = (search: string, review = false): string => shareAddress({ ...place, search }, 'abc', review);

  it('carries no look word', () => {
    expect(link('?look=plain')).toBe('https://tree.example/#d=abc');
    expect(link('?look=fraser,-lights&level=low')).toBe('https://tree.example/?level=low#d=abc');
    expect(link('?look')).toBe('https://tree.example/#d=abc');
    expect(link('?look=')).toBe('https://tree.example/#d=abc');
    expect(link('?%6Cook=plain')).toBe('https://tree.example/#d=abc');
  });

  it('carries none of the closed words', () => {
    expect(link('?mode=probe&back=level%3Dlow')).toBe('https://tree.example/#d=abc');
    expect(link('?mode=autopilot')).toBe('https://tree.example/#d=abc');
    expect(link('?scene=study&study=one&design=Ribbed&finish=Mirror&colour=Red&size=Small&ground=1C1C1F')).toBe('https://tree.example/#d=abc');
    expect(link('?loader=78')).toBe('https://tree.example/#d=abc');
    expect(link('?busy=room:cabin:40')).toBe('https://tree.example/#d=abc');
    expect(link('?cloth=whole')).toBe('https://tree.example/#d=abc');
  });

  it('carries no smooth and no roomPrograms, also where the address says mode=capture', () => {
    expect(link('?smooth=off')).toBe('https://tree.example/#d=abc');
    expect(link('?roomPrograms=none&level=low')).toBe('https://tree.example/?level=low#d=abc');
    expect(link('?mode=capture&look=plain&smooth=off&roomPrograms=none')).toBe('https://tree.example/?mode=capture#d=abc');
  });

  it('carries no beads, the trial of the cut glass, also where the address says mode=capture', () => {
    expect(link('?beads=cut')).toBe('https://tree.example/#d=abc');
    expect(link('?mode=capture&beads=cut&level=low')).toBe('https://tree.example/?mode=capture&level=low#d=abc');
  });

  it('carries the words that stay, and never the list', () => {
    expect(link('?level=low&start=sharp&still=2&list=whole')).toBe('https://tree.example/?level=low&start=sharp&still=2#d=abc');
    expect(link('?scene=blockout')).toBe('https://tree.example/?scene=blockout#d=abc');
  });

  it('in a review build the page\'s words go with the link as before, but the list', () => {
    expect(link('?look=plain&loader=78&cloth=whole&smooth=off&roomPrograms=none&list=whole', true)).toBe('https://tree.example/?look=plain&loader=78&cloth=whole&smooth=off&roomPrograms=none#d=abc');
  });
});

describe('the page is wired to it', () => {
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  const tail = main.slice(main.indexOf('let createStudy'));

  it('the release goes to the visitor\'s address before anything is started', () => {
    expect(tail).toContain('const visitors = visitorsAddress(location);');
    expect(tail).toContain('if (visitors !== null) location.replace(visitors);');
    // Nothing is started before the doors are read: every start() of the page's last lines stands after them.
    expect(tail.indexOf('start();')).toBeGreaterThan(tail.indexOf('location.replace(visitors)'));
    expect(main.slice(0, main.indexOf('let createStudy'))).not.toMatch(/^start\(\);/m);
  });

  it('the study scene is asked for in a review build alone, so the release\'s script does not ask for it', () => {
    expect(tail).toContain("else if (REVIEW_BUILD && params.get('scene') === 'study') {");
    expect(main.match(/import\('\.\/world\/study\/scene'\)/g)?.length).toBe(2);
  });

  it('the build word decides: the doors read it where no one hands them one', () => {
    const doors = readFileSync(new URL('../src/app/doors.ts', import.meta.url), 'utf8');
    expect(doors).toContain('review: boolean = REVIEW_BUILD');
    const link = readFileSync(new URL('../src/app/link.ts', import.meta.url), 'utf8');
    expect(link).toContain('review: boolean = REVIEW_BUILD');
  });
});

describe('the stop line of the tools that open a page by a closed word (decision (662), point 4 (c))', () => {
  const text = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

  it('tells the sayings an address did not keep', () => {
    expect(wordsLost('?mode=probe&look=all', { mode: 'probe' })).toEqual([]);
    expect(wordsLost('?level=low', { mode: 'probe' })).toEqual(['mode=probe']);
    expect(wordsLost('', { mode: 'probe' })).toEqual(['mode=probe']);
    expect(wordsLost('?mode=capture', { scene: 'study', study: 'one' })).toEqual(['scene=study', 'study=one']);
    expect(wordsLost('?mode=capture&scene=study&study=one&finish=Gold', { scene: 'study', study: 'one' })).toEqual([]);
    expect(wordsLost('?mode=capture', { look: null })).toEqual(['look']);
    expect(wordsLost('?look=', { look: null })).toEqual([]);
  });

  it('what the release goes to from a tool\'s address is what the line is stopped by', () => {
    expect(wordsLost(visitorsSearch('?mode=probe&look=fraser'), { mode: 'probe' })).toEqual(['mode=probe']);
    expect(wordsLost(visitorsSearch('?mode=capture&scene=study&study=one&finish=Gold&colour=Red'), { scene: 'study', study: 'one' })).toEqual(['scene=study', 'study=one']);
  });

  it('stops with one line, the page closed first; a page that kept its word goes on', async () => {
    const said: string[] = [];
    const cap = (search: string): { page: { evaluate: () => Promise<string> }; close: () => Promise<void> } => ({
      page: { evaluate: async () => search },
      close: async () => void said.push('closed'),
    });
    await expect(keptWords(cap('?mode=probe'), { mode: 'probe' }, (line: string) => void said.push(line))).resolves.toBeUndefined();
    expect(said).toEqual([]);
    await expect(keptWords(cap('?level=low'), { mode: 'probe' }, (line: string) => void said.push(line))).rejects.toThrow('did not keep its word');
    expect(said).toEqual(['closed', wordNotKept(['mode=probe'])]);
    expect(wordNotKept(['mode=probe'])).toMatch(/^STOPPED: the page did not keep its word: mode=probe\. .*VITE_CTB_REVIEW=1.*Nothing was read\.$/);
  });

  it('stands in the three tools: the tiles\' door, the probe line of the check, the probe', () => {
    expect(text('tools/ui-tiles.mjs')).toContain("keptWords(cap, { scene: 'study', study: 'one' })");
    expect(text('tools/ui-check.mjs')).toContain("await keptWords(cap, { mode: 'probe' });");
    const probe = text('tools/ui-probe.mjs');
    expect(probe).toContain("'--want', 'review'");
    expect(probe).toContain("wordNotKept(['mode=probe'])");
    expect(probe.indexOf('process.exit(1)')).toBeLessThan(probe.indexOf('await serveDist()'));
  });

  it('stands in three more that open a live page by a look word (decision (664), point 2)', () => {
    // What a release build goes to from such an address holds no look word: the line is stopped by it.
    expect(wordsLost(visitorsSearch('?mode=live&level=high&look=plain'), { look: null })).toEqual(['look']);
    expect(wordsLost(visitorsSearch('?mode=live&scene=blockout&look=fraser,room,ornaments,lights,trim&level=low'), { look: null })).toEqual(['look']);
    expect(wordsLost('?mode=live&level=high&look=plain', { look: null })).toEqual([]);
    const reach = text('tools/ui-marker-reach.mjs');
    expect(reach).toContain('await keptWords({ page, close: () => context.close() }, { look: null });');
    expect(reach.indexOf('look=plain`')).toBeLessThan(reach.indexOf('await keptWords('));
    const pass = text('tools/ui-pass.mjs');
    expect(pass).toContain("const lost = wordsLost(await page.evaluate(() => location.search), { look: null });");
    expect(pass).toContain('console.error(wordNotKept(lost));');
    const views = text('tools/trim-views.mjs');
    expect(views).toContain('await keptWords(live, { look: null });');
    expect(views.indexOf("live = await openCapture({ mode: 'live'")).toBeLessThan(views.indexOf('await keptWords(live'));
  });
});
