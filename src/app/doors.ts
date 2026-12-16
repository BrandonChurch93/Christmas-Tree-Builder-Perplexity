// THE CLOSED WORDS (the lead's decisions (661), point 4, and (662), point 4). A build made without the build word
// (src/app/review.ts) is the release, and a visitor's page. The address words that were made for review and for our
// own tools are closed in it: a closed word is read as if the address did not hold it, and the page opens as a
// visitor's.
//
// How: before anything is started, the release goes once to its own address without the closed words (src/main.ts,
// its last lines). So every reader of the address finds a visitor's address, also those that read it before
// src/main.ts runs: the first lines of index.html, the look (src/core/lookSettings.ts) and the settings of the world.
// A review build closes nothing.
//
// CLOSED ON EVERY PAGE: mode=probe and its way back (back); mode=autopilot; scene=study and its words (study, and for
// one ornament design, finish, colour, size, ground); loader; busy; cloth.
// CLOSED ON EVERY PAGE BUT THE CAPTURE PAGE: look, smooth and roomPrograms. They say which parts are real, whether a
// frame is smoothed and which programs the room draws by: a visitor's page takes the release's own of each. A page
// that says mode=capture keeps all three as written, for the film's recorder and the checks.
// And beads (decision (664), point 5 (b)): the trial of the beads' cut glass, ?beads=cut, which is off. Closed and
// kept the same way, so main's look does not move until the lead takes it.
// THEY STAY: mode=capture, scene=test, level, start, format, still, budget, the tree's code after the #, and list,
// which a release build does not read (src/app/release.ts).

import { REVIEW_BUILD } from './review';

/** The words closed whatever they say. */
export const CLOSED_WORDS: readonly string[] = ['loader', 'busy', 'cloth', 'back', 'study', 'design', 'finish', 'colour', 'size', 'ground'];

/** The words closed where they say one of these, and open where they say anything else. */
export const CLOSED_SAYINGS: Readonly<Record<string, readonly string[]>> = { mode: ['probe', 'autopilot'], scene: ['study'] };

/** Whether one word of a search, written `name=value` or `name`, is closed. It is read as the page reads it. */
export function closedWord(word: string): boolean {
  for (const [name, value] of new URLSearchParams(word)) {
    if (CLOSED_WORDS.includes(name)) return true;
    if (CLOSED_SAYINGS[name]?.includes(value)) return true;
  }
  return false;
}

/** The words closed on every page but the capture page, whatever they say. */
export const CLOSED_BUT_CAPTURE: readonly string[] = ['look', 'smooth', 'roomPrograms', 'beads'];

/** Whether one word of a search is one of those a capture page alone keeps. It is read as the page reads it. */
export function closedButCapture(word: string): boolean {
  for (const [name] of new URLSearchParams(word)) if (CLOSED_BUT_CAPTURE.includes(name)) return true;
  return false;
}

/** The words of a search that a release build keeps, as they were written, in their order. */
function visitorsWords(search: string): string[] {
  const kept = search.replace(/^\?/, '').split('&').filter((w) => w !== '' && !closedWord(w));
  // The page's mode is read after the closed modes have left, as the page that comes will read it.
  const capture = new URLSearchParams(kept.join('&')).get('mode') === 'capture';
  return capture ? kept : kept.filter((w) => !closedButCapture(w));
}

/** A search without its closed words. The others stand as they were written, in their order. */
export function visitorsSearch(search: string): string {
  const kept = visitorsWords(search);
  return kept.length ? `?${kept.join('&')}` : '';
}

/** The little of `location` the doors need. */
export interface DoorPlace {
  pathname: string;
  search: string;
  hash: string;
}

/**
 * Where a release build goes in place of an address that holds a closed word: the same page without it, the tree's
 * code kept. Null where the address holds none, and in a review build always: then the page starts where it is.
 */
export function visitorsAddress(place: DoorPlace, review: boolean = REVIEW_BUILD): string | null {
  if (review) return null;
  const words = place.search.replace(/^\?/, '').split('&').filter((w) => w !== '');
  if (visitorsWords(place.search).length === words.length) return null;
  return `${place.pathname}${visitorsSearch(place.search)}${place.hash}`;
}
