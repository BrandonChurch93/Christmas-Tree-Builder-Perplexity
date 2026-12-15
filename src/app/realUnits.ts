// A REVIEW CONTROL (row 94 of kit/REQUESTS.md): the address rule of the "Real units" switch. It leaves with the
// last stand-in, when the real units are what every page draws.
//
// The real units are switched on by the address word look=all (src/core/lookSettings.ts). The switch reloads the
// page with that word added, or with it taken off. Every other word of the address is kept as it stands, and so is
// what follows the #. Nothing here reads or writes any saved copy: the address alone says which units are drawn.
//
// THE FLIP (decision (336)): whether the units are on is read through lookSearch, the one call every reader of the
// look word asks, so the switch says what the page draws. While LOOK_OPENS_REAL says a page with no look word opens
// real, such a page reads as on, and off is written as look=plain: taking the word off would switch nothing off.

import { codeFromHash, hashFromCode } from './design';
import { LIST_WHOLE, LIST_WORD } from './release';
import { REVIEW_BUILD } from './review';
import { LOOK_OPENS_REAL, LOOK_PLAIN, lookSearch } from '../core/lookSettings';

/** The address word that switches the real units on, and the value that names every one of them. */
export const UNITS_WORD = 'look';
export const UNITS_ALL = 'all';

/**
 * Whether a page draws every real unit: its look, as lookSearch reads it, names all. `search` is the part of the
 * address from the ? on; `opensReal` is the flip's constant unless a test says otherwise.
 */
export function unitsOn(search: string, opensReal: boolean = LOOK_OPENS_REAL): boolean {
  const asked = new URLSearchParams(lookSearch(search, opensReal)).get(UNITS_WORD);
  return asked !== null && asked.split(',').some((n) => n.trim() === UNITS_ALL);
}

/**
 * The address to load for the switch set to `on`: the same address with look=all added; or, for off, with the look
 * word taken off, and look=plain in its place while a page with no look word opens real. The other words keep
 * their order and their spelling; a look word that named only some units is replaced, or taken off whole.
 */
export function unitsAddress(href: string, on: boolean, opensReal: boolean = LOOK_OPENS_REAL): string {
  const { path, words, hash } = split(href);
  const kept = words.filter((w) => !named(w, UNITS_WORD));
  if (on) kept.push(`${UNITS_WORD}=${UNITS_ALL}`);
  else if (opensReal) kept.push(`${UNITS_WORD}=${LOOK_PLAIN}`);
  return join(path, kept, hash);
}

/** An address in its three parts: what stands before the ?, its words in their order and spelling, and the # with what follows. */
function split(href: string): { path: string; words: string[]; hash: string } {
  const hashAt = href.indexOf('#');
  const hash = hashAt < 0 ? '' : href.slice(hashAt);
  const rest = hashAt < 0 ? href : href.slice(0, hashAt);
  const askAt = rest.indexOf('?');
  return { path: askAt < 0 ? rest : rest.slice(0, askAt), words: (askAt < 0 ? '' : rest.slice(askAt + 1)).split('&').filter((w) => w !== ''), hash };
}
const join = (path: string, words: readonly string[], hash: string): string => `${path}${words.length ? `?${words.join('&')}` : ''}${hash}`;
/** Whether a word of an address is the one called `name`, with a value or bare. */
const named = (word: string, name: string): boolean => word === name || word.startsWith(`${name}=`);

// A SECOND REVIEW CONTROL (row 144 of kit/REQUESTS.md): the address rule of "Measure this device". It leaves with
// the last stand-in, as the switch above does.
//
// A press loads the probe page (src/app/probe.ts) with every real unit on: the words mode=probe and look=all are
// added, and every other word is kept as it stands. So that the probe's last screen can offer the way back to the
// page as it was, the look and mode words the address held go with it in one word more, back. The address alone
// carries them: no saved copy is read or written.

/** The address word that names the page's mode, and the value that asks for the probe page. */
export const MODE_WORD = 'mode';
export const MODE_PROBE = 'probe';
/** The word that carries the look and mode words of the page the probe was asked from. */
export const BACK_WORD = 'back';

const carried = (word: string): boolean => named(word, UNITS_WORD) || named(word, MODE_WORD);

/**
 * The address of the probe page asked from `href`: the same address with mode=probe and look=all in place of its
 * own mode and look words, and the back word last, holding those words as they were (empty where it held none).
 */
export function probeAddress(href: string): string {
  const { path, words, hash } = split(href);
  const kept = words.filter((w) => !carried(w) && !named(w, BACK_WORD));
  const were = words.filter(carried).join('&');
  kept.push(`${MODE_WORD}=${MODE_PROBE}`, `${UNITS_WORD}=${UNITS_ALL}`, `${BACK_WORD}=${encodeURIComponent(were)}`);
  return join(path, kept, hash);
}

/**
 * The words the way back may hold, each with the values it may have. The back word comes from an address anyone can
 * write, and so do the other words of a probe page's address: the way back is made of these words alone, each with
 * a value of its own list, and every other word is dropped. The look word's names are the look builder's and change,
 * so its value is held to the form of that word (src/core/lookSettings.ts): lower-case names with a comma between,
 * a minus before a name, a colon and one digit after it. A name the page does not know switches nothing on.
 */
export const BACK_WORDS: Readonly<Record<string, readonly string[] | RegExp>> = {
  [MODE_WORD]: ['live'],
  [UNITS_WORD]: /^-?[a-z]+(:\d)?(,-?[a-z]+(:\d)?)*$/,
  scene: ['blockout', 'test'],
  level: ['high', 'medium', 'low'],
  roomPrograms: ['all', 'six', 'none'],
  smooth: ['off'],
};

/**
 * The words the way back may hold in a review build alone (src/app/review.ts): list=whole, the word that hands the
 * live page the whole catalogue (src/app/release.ts). A build without the build word does not read that word, and
 * its way back does not carry it. A share link never carries it: a link is the page's path and the tree's code.
 */
export const BACK_WORDS_REVIEW: Readonly<Record<string, readonly string[]>> = { [LIST_WORD]: [LIST_WHOLE] };

/** Whether a word of an address is one the way back may hold: a known name, an equals sign, a value of its list. */
function known(word: string, review: boolean): boolean {
  const eq = word.indexOf('=');
  if (eq < 1) return false;
  const name = word.slice(0, eq);
  const has = (words: object): boolean => Object.prototype.hasOwnProperty.call(words, name);
  const values = has(BACK_WORDS) ? BACK_WORDS[name]! : review && has(BACK_WORDS_REVIEW) ? BACK_WORDS_REVIEW[name]! : null;
  if (values === null) return false;
  const value = word.slice(eq + 1);
  return values instanceof RegExp ? values.test(value) : values.includes(value);
}

/** The # part the way back keeps: a tree's share code and nothing else, written anew from the code. */
function knownHash(hash: string): string {
  const code = codeFromHash(hash);
  return code !== null && /^[A-Za-z0-9_-]+$/.test(code) ? hashFromCode(code) : '';
}

/**
 * The way back from a probe page: the page's own path (what stands before the ? of its own address), then a query
 * made from known words alone (BACK_WORDS): the known words of the address but the probe's mode and look words and
 * the back word, then the look and mode words the back word holds, if they are known too. Nothing is taken whole
 * from the back word: it is split into words, and a word that is not look or mode with a value of its list is
 * dropped, so it can name no path, no host and no other word. Null where the address has no back word: the probe
 * page was opened by its own address, and there is no page to go back to.
 */
export function backAddress(href: string, review: boolean = REVIEW_BUILD): string | null {
  const { path, words, hash } = split(href);
  const back = words.find((w) => named(w, BACK_WORD));
  if (back === undefined) return null;
  let were: string[] = [];
  try {
    were = decodeURIComponent(back.slice(BACK_WORD.length + 1)).split('&').filter((w) => carried(w) && known(w, review));
  } catch {
    were = [];
  }
  return join(path, [...words.filter((w) => !carried(w) && !named(w, BACK_WORD) && known(w, review)), ...were], knownHash(hash));
}
