// The review build and the whole catalogue, for the interface's own tools (kit/REQUESTS.md row 145; the lead's
// decisions (273) B.4 and (284) point 4).
//
// A build made with VITE_CTB_REVIEW=1 is a review build (src/app/review.ts): it mounts the two review controls and
// reads the address word list=whole, which hands the live page the whole catalogue (src/app/release.ts). A build
// made without the word does neither: its live page holds the release list whatever the address says. The live page
// says which list it holds in one attribute: data-list on its body, `release` or `whole`.
//
// The interface's tools were written against the whole catalogue and the approved sheets show it: they press Themes
// and entries that are off the list. Each opens its live pages through `openWhole`, which says list=whole and then
// reads the attribute: a page that holds the release list stops the tool at once with a line that says so.

/** The address word that asks a review build's live page for the whole catalogue. */
export const WHOLE_WORD = 'list=whole';

/** The line a tool that needs the whole catalogue stops with when its page holds the release list. */
export const NEEDS_WHOLE =
  'STOPPED: this tool needs the whole catalogue and the page holds the release list. The build it was given is not a review build: build with VITE_CTB_REVIEW=1 and name that copy by CTB_DIST. Nothing was read.';

/** A query with list=whole in it, once, and before a design's code where the query ends in one (#d=...). */
export function wholeQuery(query = '') {
  const text = String(query);
  const at = text.indexOf('#');
  const words = (at < 0 ? text : text.slice(0, at)).split('&').filter((w) => w !== '' && w !== 'list' && !w.startsWith('list='));
  return [...words, WHOLE_WORD].join('&') + (at < 0 ? '' : text.slice(at));
}

/**
 * The look word that names the stand-ins whole (src/core/lookSettings.ts, LOOK_PLAIN). THE FLIP (decision (336)):
 * once a live page with no look word opens on the real units, a tool that means the stand-ins says so.
 */
export const PLAIN_WORD = 'look=plain';

/**
 * A query that says its look. One that names a look is left as written; one with no look word, or with an empty
 * one, gets look=plain, once, before a design's code where the query ends in one (#d=...).
 */
export function plainQuery(query = '') {
  const text = String(query);
  const at = text.indexOf('#');
  const words = (at < 0 ? text : text.slice(0, at)).split('&').filter((w) => w !== '');
  if (words.some((w) => w.startsWith('look=') && w.length > 'look='.length)) return text;
  return [...words.filter((w) => w !== 'look' && w !== 'look='), PLAIN_WORD].join('&') + (at < 0 ? '' : text.slice(at));
}

/** The words of an address, in their order: what stands between the ? and the #. */
const wordsOf = (address) => (String(address).split('#')[0].split('?')[1] ?? '').split('&').filter(Boolean);
const isLook = (word) => word === 'look' || word.startsWith('look=');

/**
 * The Real units switch pressed on, read from two addresses: the one the page stood at and the one it loaded.
 * look=all stands last, in the place of any look word the address held, and every other word is kept in its order.
 */
export function unitsPressedOn(from, to) {
  return JSON.stringify(wordsOf(to)) === JSON.stringify([...wordsOf(from).filter((w) => !isLook(w)), 'look=all']);
}

/**
 * The switch pressed off again, read from the address the walk started from (the stand-ins) and the one the page
 * loaded. Every other word is kept; the look word is taken off where a page with no look word opens on the
 * stand-ins, and is look=plain where such a page opens real (THE FLIP, decision (336)). `written` says which.
 */
export function unitsPressedOff(start, back) {
  const look = wordsOf(back).filter(isLook);
  const written = look.length === 0 ? 'taken off' : look.length === 1 && look[0] === PLAIN_WORD ? PLAIN_WORD : look.join('&');
  const rest = (address) => JSON.stringify(wordsOf(address).filter((w) => !isLook(w)));
  const path = (address) => String(address).split('?')[0].split('#')[0];
  const ok = (written === 'taken off' || written === PLAIN_WORD) && rest(back) === rest(start) && path(back) === path(start) && (String(back).split('#')[1] ?? '') === (String(start).split('#')[1] ?? '');
  return { ok, written };
}

/**
 * What a built page holds, read from the text of its scripts: whether the two review controls are in it (the holder
 * they are mounted in, hud-review, is made nowhere else) and whether the address word list is read in it.
 */
export function buildKind(js) {
  const controls = /hud-review/.test(js);
  const list = /\.get\(\s*[`'"]list[`'"]\s*\)/.test(js) || /\.get\(\s*[A-Za-z_$][\w$]*\s*\)\s*===\s*[`'"]whole[`'"]/.test(js);
  return { controls, list, kind: controls && list ? 'review' : !controls && !list ? 'release' : 'mixed' };
}

/** The one line that says what a build is. */
export function buildWords(kind) {
  if (kind.kind === 'review') return 'REVIEW BUILD: the two review controls (Real units, Measure this device) are in it, and it reads the address word list=whole.';
  if (kind.kind === 'release') return 'RELEASE BUILD: the two review controls are not in it, and it does not read the address word list=whole.';
  return `MIXED, a fault: the review controls are ${kind.controls ? '' : 'not '}in it and the address word list=whole is ${kind.list ? '' : 'not '}read in it. Both stand behind one build word.`;
}

/**
 * The way a tool of the interface opens a page: as `open` does (tools/lib/browser.mjs, openCapture), but a live
 * page is asked for the whole catalogue and must hold it. A capture, autopilot or probe page is opened as written:
 * those pages hold the whole catalogue in every build. With `whole` false the live page is opened as a visitor
 * meets it, with no word, and must hold the release list.
 * THE FLIP (decision (336)): the tools were written on the stand-ins, so the live page asked for the whole
 * catalogue also says its look: look=plain where the tool names none (plainQuery). The visitor's page says no
 * look word either: it opens as the build's own lay has it.
 */
export function openWhole(open, { whole = true, stop = (line) => { console.error(line); process.exit(1); } } = {}) {
  return async (options = {}) => {
    if ((options.mode ?? 'capture') !== 'live') return open(options);
    const cap = await open(whole ? { ...options, query: wholeQuery(plainQuery(options.query)) } : options);
    const held = await cap.page.evaluate(() => document.body.dataset.list ?? null);
    if (held !== (whole ? 'whole' : 'release')) {
      await cap.close();
      stop(whole ? NEEDS_WHOLE : `STOPPED: this sitting reads the release list as a visitor meets it and the page holds ${held === null ? 'no list it names' : `the ${held} catalogue`}. Nothing was read.`);
      throw new Error(whole ? NEEDS_WHOLE : 'the page does not hold the release list');
    }
    return cap;
  };
}
