import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLOSED_SAYINGS, CLOSED_WORDS, closedWord, visitorsAddress, visitorsSearch } from '../src/app/doors';
import { shareAddress } from '../src/app/link';

// THE CLOSED WORDS (the lead's decision (661), point 4). In a release build:
// (a) closed: mode=probe with back, mode=autopilot, scene=study with its words, loader, busy, cloth. A closed word is
//     read as if the address did not hold it: the page opens as a visitor's;
// (b), (c), (d) they stay: mode=capture, scene=test, level, start, format, list as it is, the tree's code, still, budget;
// (e) look, smooth and roomPrograms are not closed here: they are closed where they are read;
// (f) a share link carries no look word and none of the closed words.
// A review build closes nothing.

const at = (search: string, hash = ''): { pathname: string; search: string; hash: string } => ({ pathname: '/tree/', search, hash });
/** Where a release build goes from this search; null where it starts as it stands. */
const release = (search: string, hash = ''): string | null => visitorsAddress(at(search, hash), false);

describe('(a) the words closed in a release build, one by one', () => {
  it('mode=probe: the measuring page is a visitor\'s page, and its way back goes with it', () => {
    expect(release('?mode=probe')).toBe('/tree/');
    expect(release('?mode=probe&look=all&back=level%3Dlow')).toBe('/tree/?look=all');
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
    expect(release('?loader=0&look=plain')).toBe('/tree/?look=plain');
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

describe('(b), (c), (d), (e) the words that stay: the release starts where it stands', () => {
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
      '?look=plain',
      '?look=all',
      '?smooth=off',
      '?roomPrograms=none',
    ];
    for (const search of stay) expect([search, release(search, '#d=AbC')]).toEqual([search, null]);
  });
});

describe('a review build closes nothing', () => {
  it('starts where it stands, whatever the address holds', () => {
    for (const search of ['?mode=probe&back=x', '?mode=autopilot', '?scene=study&study=one&design=Ribbed', '?loader=78', '?busy=room:cabin:40', '?cloth=whole'])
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

  it('carries the words that stay, and never the list', () => {
    expect(link('?level=low&start=sharp&still=2&list=whole')).toBe('https://tree.example/?level=low&start=sharp&still=2#d=abc');
    expect(link('?scene=blockout')).toBe('https://tree.example/?scene=blockout#d=abc');
  });

  it('in a review build the page\'s words go with the link as before, but the list', () => {
    expect(link('?look=plain&loader=78&cloth=whole&list=whole', true)).toBe('https://tree.example/?look=plain&loader=78&cloth=whole#d=abc');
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
