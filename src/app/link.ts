// A tree opened by a link, and the address after it.
// A link shows the link's design and leaves the browser's saved copy alone. On the first change the code leaves the
// address, by replacing the entry and not by adding one, so a reload gives the changed design that was saved.

import { codeFromHash, hashFromCode } from './design';
import { closedWord } from './doors';
import { LIST_WORD } from './release';
import { REVIEW_BUILD } from './review';

/** The look word (src/core/lookSettings.ts): which parts are real and which are stand-ins. */
const LOOK_WORD = 'look';

/** The name of one word of a search, written `name=value` or `name`, as the page reads it. */
function wordName(word: string): string {
  return [...new URLSearchParams(word).keys()][0] ?? '';
}

/** The fragment without its share code. Other parts of it stay; an empty one is the empty string. */
export function hashWithoutCode(hash: string): string {
  const text = hash.startsWith('#') ? hash.slice(1) : hash;
  const code = codeFromHash(hash);
  if (code === null) return hash;
  const kept = text.split('&').filter((part) => part !== hashFromCode(code).slice(1));
  return kept.length > 0 && kept.some((part) => part !== '') ? `#${kept.join('&')}` : '';
}

/** The little of `location` the link needs. */
export interface LinkPlace {
  origin: string;
  pathname: string;
  search: string;
  hash: string;
}

/** The little of `history` the link needs. */
export interface LinkHistory {
  readonly state: unknown;
  replaceState(state: unknown, unused: string, url: string): void;
}

/**
 * The address a visitor copies: this page, with the code of the design on the screen. The page's own words go with
 * it as they stand, but the word list (src/app/release.ts): a share link never carries it, so what a linked tree
 * holds off the release list falls on the list wherever the link is opened (decision (284), point 4 (d)).
 * In a release build the link carries no look word either, and none of the closed words (src/app/doors.ts): a link
 * handed on opens no stand-in and no review page for whoever gets it (decision (661), point 4 (f)).
 */
export function shareAddress(place: LinkPlace, code: string, review: boolean = REVIEW_BUILD): string {
  const words = place.search
    .replace(/^\?/, '')
    .split('&')
    .filter((w) => w !== '' && w !== LIST_WORD && !w.startsWith(`${LIST_WORD}=`))
    .filter((w) => review || (wordName(w) !== LOOK_WORD && !closedWord(w)));
  return `${place.origin}${place.pathname}${words.length ? `?${words.join('&')}` : ''}${hashFromCode(code)}`;
}

/**
 * Drops the share code from the address at the first change of the design, and at no other time. It replaces the
 * entry, so Back still leaves the page. Returns the way to stop listening. A browser that refuses is left alone.
 */
export function dropLinkOnChange(
  store: { subscribe(listener: () => void): () => void },
  place: () => LinkPlace,
  history: LinkHistory,
): () => void {
  return store.subscribe(() => {
    const at = place();
    if (codeFromHash(at.hash) === null) return;
    try {
      history.replaceState(history.state, '', `${at.pathname}${at.search}${hashWithoutCode(at.hash)}`);
    } catch {
      // The address keeps its code. The changed design is still saved.
    }
  });
}
