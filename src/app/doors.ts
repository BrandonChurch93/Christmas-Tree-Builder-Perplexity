// THE CLOSED WORDS (the lead's decision (661), point 4). A build made without the build word (src/app/review.ts) is
// the release, and a visitor's page. The address words that were made for review and for our own tools are closed in
// it: a closed word is read as if the address did not hold it, and the page opens as a visitor's.
//
// How: before anything is started, the release goes once to its own address without the closed words (src/main.ts,
// its last lines). So every reader of the address finds a visitor's address, also those that read it before
// src/main.ts runs: the first lines of index.html, the look (src/core/lookSettings.ts) and the settings of the world.
// A review build closes nothing.
//
// CLOSED: mode=probe and its way back (back); mode=autopilot; scene=study and its words (study, and for one ornament
// design, finish, colour, size, ground); loader; busy; cloth.
// THEY STAY: mode=capture, scene=test, level, start, format, still, budget, the tree's code after the #, and list,
// which a release build does not read (src/app/release.ts). The look word, smooth and roomPrograms are not this
// file's: they are closed where they are read.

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

/** A search without its closed words. The others stand as they were written, in their order. */
export function visitorsSearch(search: string): string {
  const kept = search.replace(/^\?/, '').split('&').filter((w) => w !== '' && !closedWord(w));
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
  if (!words.some(closedWord)) return null;
  return `${place.pathname}${visitorsSearch(place.search)}${place.hash}`;
}
