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

/**
 * The sayings of an address a page did not keep. `sayings` holds a word's name and what it must say, or null where
 * the name alone is asked. A release build closes the words made for review and for the tools and goes to its
 * address without them (src/app/doors.ts): a tool that opened a page by such a word then stands on a visitor's page.
 */
export function wordsLost(search, sayings) {
  const held = new URLSearchParams(search);
  return Object.entries(sayings)
    .filter(([name, says]) => (says === null ? !held.has(name) : held.get(name) !== says))
    .map(([name, says]) => (says === null ? name : `${name}=${says}`));
}

/** The line a tool stops with when the page did not keep a word it was opened by (decision (662), point 4 (c)). */
export function wordNotKept(lost) {
  return `STOPPED: the page did not keep its word: ${lost.join(', ')}. A release build closes it and goes to its address without it (src/app/doors.ts). The build this tool was given is not a review build: build with VITE_CTB_REVIEW=1 and name that copy by CTB_DIST. Nothing was read.`;
}

/** Reads the address the opened page stands at, and stops the tool with one line where a saying asked is not in it. */
export async function keptWords(cap, sayings, stop = (line) => { console.error(line); process.exit(1); }) {
  const lost = wordsLost(await cap.page.evaluate(() => location.search), sayings);
  if (!lost.length) return;
  await cap.close();
  stop(wordNotKept(lost));
  throw new Error(wordNotKept(lost));
}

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

/**
 * THE SWAY (decision (399)): a live page left alone for 6 s sways up to 2 degrees to each side, once round in 24 s
 * (src/app/easing.ts), and a hand on it puts the sway out over half a second. A tool that presses a place it read
 * from the page waits first, on the page's own frames and not on the wall, until the view's turn reads the turn it
 * asked on two frames in a row. STEADY_FRAMES is the limit; past it the tool fails loudly.
 */
export const STEADY_FRAMES = 240;
/** How near the asked turn a frame's turn must read, in degrees: a glide lands on its aim, so this is a float's room. */
export const STEADY_DEG = 0.001;

/**
 * The turns read frame by frame, in degrees: the count of frames after which the asked turn had been read on two
 * frames in a row, or 0 where it never was. Round the circle: 359.9995 reads as 0. It is run inside the page too, by
 * its own text, so it names nothing outside itself.
 */
export function steadyAt(turns, asked, within) {
  const near = (t) => Math.abs(((((t - asked) % 360) + 540) % 360) - 180) <= within;
  for (let n = 2; n <= turns.length; n += 1) if (near(turns[n - 1]) && near(turns[n - 2])) return n;
  return 0;
}

/** What a tool says when the view did not come to the asked turn: loud, with what was asked, what was read and where. */
export function steadyFailed(asked, read, frames, doing) {
  return `THE VIEW DID NOT REST ON THE ASKED TURN: asked ${Number(asked).toFixed(3)} degrees, read ${Number(read).toFixed(3)} after ${frames} frames, during ${doing}. A live page left alone sways (src/app/easing.ts); no place was read and nothing was pressed.`;
}

/**
 * Where a press on a hung ornament went, for a line's detail. `by` is 0 at its hang point's place, the pixels from
 * it where a neighbour's ball covers that place, and -1 where the scene picks the ornament nowhere within reach.
 */
export function pressSaid(at, got) {
  if (!got) return `the ornament on ${at} has no place on the picture`;
  const where = got.by === 0 ? 'its hang point' : got.by > 0 ? `${got.by} px from its hang point, which a neighbour covers` : 'its hang point: the scene picks it nowhere within 48 px';
  return `the ornament on ${at} pressed at ${got.x.toFixed(0)}, ${got.y.toFixed(0)}, ${where}`;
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

/**
 * THE NUMBER WHILE THE ROOM'S LIGHT COMES (decisions (819), (827) point 1, (894) and (895)). Between the faces' mark
 * and the light's the number is a COUNT, never a clock: the room tells how many of its loads are in (the event
 * ctb:room-loading, `done` of `of`), and the number may stand as far past the faces' mark as that share of the way
 * to ONE UNDER the light's mark. The light's own mark is never set before the last light sheet has ended; from
 * then on the number travels to it freely.
 * `counts` are the room's words as heard, each with its time; a word that is no whole true count is not counted.
 */
export function roomCountAt(counts, t) {
  let now = null;
  for (const c of counts ?? []) {
    if (!(c.t <= t)) continue;
    if (!Number.isInteger(c.done) || !Number.isInteger(c.of) || c.of < 1 || c.done < 0 || c.done > c.of) continue;
    now = { done: c.done, of: c.of };
  }
  return now;
}

/** The highest number the page may show at time `t` while the light is not whole: the faces' mark with no count told. */
export function roomMost(counts, t, marks) {
  const c = roomCountAt(counts, t);
  return Math.floor(marks.faces + (marks.light - 1 - marks.faces) * (c ? c.done / c.of : 0) + 1e-9);
}

/** What is wrong with the number `n` set at `t`, in words, or null where it keeps the law. `lightIn`: when the last light sheet ended. */
export function numberPastRoom(n, t, counts, marks, lightIn) {
  if (!(n > marks.faces)) return null;
  // The light is whole: the number travels to the light's mark and on, bulb by bulb, and this law has no more to say.
  if (t >= lightIn) return null;
  if (n >= marks.light) return `${n} before the last light sheet ended`;
  const most = roomMost(counts, t, marks);
  if (n <= most) return null;
  const c = roomCountAt(counts, t);
  return `${n} with ${c ? `${c.done} of ${c.of}` : 'nothing'} counted in by the room (${most} at the most)`;
}

/**
 * A PICK'S FRAME IN THE FILM'S OWN CUES (decisions (897), (898)). `stateAt(f)` is what the film's interface shows at
 * frame f, or null for a clean frame (src/film/interfaceCues.ts, filmInterfaceAt). The land hook reads the ring
 * around a pick, so it needs a frame where a cue names a card with the panel open. Best: a pick that TAKES the ring
 * from another card (the frame before shows the interface with another card picked); else the first pick of a card
 * at all, where nothing is left. `kind` says which; null where the cut holds no pick of a card.
 */
export function filmPickFrame(stateAt, frames) {
  let first = null;
  let was = stateAt(0);
  for (let f = 1; f < frames; f++) {
    const now = stateAt(f);
    const id = now && now.step ? (now.picked?.id ?? null) : null;
    const before = was && was.step ? (was.picked?.id ?? null) : null;
    if (id !== null && before !== null && id !== before) return { frame: f, kind: 'takes', shot: now.shot, card: id, left: before };
    if (first === null && id !== null && before === null) first = { frame: f, kind: 'first', shot: now.shot, card: id, left: null };
    was = now;
  }
  return first;
}
