// A REVIEW CONTROL (row 94 of kit/REQUESTS.md): the address rule of the "Real units" switch. It leaves with the
// last stand-in, when the real units are what every page draws.
//
// The real units are switched on by the address word look=all (src/core/lookSettings.ts). The switch reloads the
// page with that word added, or with it taken off. Every other word of the address is kept as it stands, and so is
// what follows the #. Nothing here reads or writes any saved copy: the address alone says which units are drawn.

/** The address word that switches the real units on, and the value that names every one of them. */
export const UNITS_WORD = 'look';
export const UNITS_ALL = 'all';

/** Whether an address asks for every real unit: its look word names all. `search` is the part from the ? on. */
export function unitsOn(search: string): boolean {
  const asked = new URLSearchParams(search).get(UNITS_WORD);
  return asked !== null && asked.split(',').some((n) => n.trim() === UNITS_ALL);
}

/**
 * The address to load for the switch set to `on`: the same address with look=all added, or with the look word
 * taken off. The other words keep their order and their spelling; a look word that named only some units is
 * replaced by all, or taken off whole.
 */
export function unitsAddress(href: string, on: boolean): string {
  const hashAt = href.indexOf('#');
  const hash = hashAt < 0 ? '' : href.slice(hashAt);
  const rest = hashAt < 0 ? href : href.slice(0, hashAt);
  const askAt = rest.indexOf('?');
  const path = askAt < 0 ? rest : rest.slice(0, askAt);
  const words = (askAt < 0 ? '' : rest.slice(askAt + 1)).split('&').filter((w) => w !== '' && w !== UNITS_WORD && !w.startsWith(`${UNITS_WORD}=`));
  if (on) words.push(`${UNITS_WORD}=${UNITS_ALL}`);
  return `${path}${words.length ? `?${words.join('&')}` : ''}${hash}`;
}
