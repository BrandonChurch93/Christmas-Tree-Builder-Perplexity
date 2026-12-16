// A PART OF A SHOT (decision (678) 4 (a)). The rules tools/shot-part.mjs draws by, with no browser in them, so that
// tests/shot-parts.test.ts can try each one at the desk.
//
// A run takes a shot, a first and a last frame, and a cap in seconds for one hold of the browser lock. It draws the
// frames in holds, lets the lock go between two holds, and never draws again a frame that stands whole on the disk.
// Where one frame is longer than the cap, one frame is one hold.
//
// EVERY SECOND FRAME (decision (678) 2, for a preview only): with `every` 2 a drawn frame is held for two frames of
// the film. Every picture is a frame the page draws, to the dot; the motion of that part steps at half the rate.
import { join } from 'node:path';
import { animaticFolder } from './film-look.mjs';

/** The cap of one hold of the lock in seconds, where none is given: the lead's number. */
export const CAP_SECONDS = 300;

/** The folder under out/work/ a shot's frames lie in while its parts are drawn. */
export function partsFolder(look, shot) {
  return join(animaticFolder(look), 'parts', shot);
}

/** A frame's name on the disk, without its ending: the film's own frame number. */
export function frameName(frame) {
  return String(frame).padStart(5, '0');
}

/**
 * The frames a part draws, in order, each with how many frames of the film it stands for: `every`, and fewer for the
 * last where the part ends before that. Throws where the part does not lie in the shot.
 */
export function partFrames({ shot, first, last, every = 1 }) {
  for (const [name, v] of [['first', first], ['last', last], ['every', every]]) {
    if (!Number.isInteger(v)) throw new Error(`--${name} is a whole number`);
  }
  if (every < 1) throw new Error('--every is 1 or more');
  if (first < shot.from || last > shot.to || first > last) {
    throw new Error(`${shot.code} holds the frames ${shot.from} to ${shot.to}: --first ${first} and --last ${last} do not lie in it, the first not after the last`);
  }
  const out = [];
  for (let f = first; f <= last; f += every) out.push({ frame: f, stands: Math.min(every, last - f + 1) });
  return out;
}

/**
 * What a frame's record must say for the frame to be one of this run: the build, the tier, the format, the look,
 * and the words of the lead-in rule where they are not the plain ones (a frame drawn under another rule of the
 * lead-in is another picture where two holds meet, so it is drawn again).
 */
export function wanted({ revision, tier, format, look = null, lead = null }) {
  return { revision: revision ?? null, tier, format, look: look ?? null, lead: lead || null };
}

/**
 * Does a frame stand whole on the disk? Its record is written after its picture, so a record is the mark that the
 * picture was finished; the picture must be there with the bytes the record says, and the record must be of this
 * frame and of this build, tier, format and look. Says why where it does not. How long the picture was held for
 * when it was drawn is no part of it (decision (748), point 4): a picture of frame f is frame f whatever it was
 * held for, so a frame drawn at one in four is not drawn again at one in two.
 */
export function standsWhole(record, bytes, { frame }, want) {
  if (!record) return { whole: false, why: 'no record' };
  if (!(bytes > 0)) return { whole: false, why: 'no picture' };
  if (record.bytes !== bytes) return { whole: false, why: `the picture has ${bytes} bytes, its record says ${record.bytes}` };
  if (record.frame !== frame) return { whole: false, why: `the record is of frame ${record.frame}` };
  for (const k of ['revision', 'tier', 'format', 'look', 'lead']) {
    if ((record[k] ?? null) !== (want[k] ?? null)) return { whole: false, why: `another ${k}: ${record[k] ?? 'none'}, this run ${want[k] ?? 'none'}` };
  }
  return { whole: true, why: '' };
}

/**
 * May one more frame be begun in this hold? The first frame of a hold always (where one frame is longer than the
 * cap, one frame is one hold). After it, only if the hold's seconds so far and the dearest frame of this hold
 * together stay inside the cap.
 */
export function fitsHold({ drawn, elapsed, dearest, cap, known = 0 }) {
  if (drawn === 0) return true;
  return elapsed + Math.max(dearest, known) <= cap;
}

/**
 * What a frame is known to cost before it is drawn: the seconds of the nearest frames that stand, one below and one
 * above, no farther than `reach` frames, the dearer of the two; 0 where none stands so near. `secondsOf` gives a
 * standing frame's seconds, or null. So a hold does not begin a dear frame at the end of a row of cheap ones, where
 * the pass before this one drew its neighbours (decision (748), point 4: no taking over the cap).
 */
export function nearCost(frame, secondsOf, reach = 8) {
  let cost = 0;
  for (const way of [-1, 1]) {
    for (let k = 1; k <= reach; k += 1) {
      const sec = secondsOf(frame + way * k);
      if (sec !== null && sec !== undefined) { cost = Math.max(cost, sec); break; }
    }
  }
  return cost;
}

/**
 * One hold: draws the frames in order while each fits. `now` gives seconds; `draw` draws one frame and resolves
 * when it stands whole on the disk. The hold's clock runs from `began` (the moment the lock was taken), so the
 * opening of the page is inside the cap. `costOf` says what a frame is known to cost before it is drawn (nearCost;
 * 0 where nothing is known). Returns what was drawn, what is left, and the hold's seconds.
 */
export async function runHold({ frames, cap, now, began = now(), draw, factOf = null, lead = null, rule = {}, costOf = null }) {
  const drawn = [];
  const leads = [];
  let dearest = 0;
  let page = null;
  let i = 0;
  for (; i < frames.length; i += 1) {
    // The lead-in (see leadFor, below): a made-frame drawn first and thrown away. It is a frame's cost more.
    const step = factOf && lead ? leadFor(page, factOf(frames[i]), rule) : { lead: null, page: null };
    // A lead-in can only make the far light in a page where its strands do not stand yet: else the next hold's.
    if (step.lead !== null && step.again && drawn.length > 0) break;
    const known = costOf ? costOf(frames[i]) : 0;
    if (!fitsHold({ drawn: drawn.length, elapsed: now() - began, dearest: step.lead !== null ? 2 * dearest : dearest, cap, known: step.lead !== null ? 2 * known : known })) break;
    if (step.lead !== null) {
      const t = now();
      await lead(step.lead, frames[i]);
      const took = now() - t;
      dearest = Math.max(dearest, took);
      leads.push({ before: frames[i].frame, made: step.lead, seconds: took });
    }
    page = step.page;
    const t = now();
    await draw(frames[i]);
    const took = now() - t;
    dearest = Math.max(dearest, took);
    drawn.push({ ...frames[i], seconds: took });
  }
  return { drawn, leads, left: frames.slice(i), seconds: now() - began };
}

/**
 * The shot as its drawn frames cover it: for each frame of the film in the shot, the drawn frame whose picture
 * stands there; and the frames no picture stands for. `records` are those of the frames that stand whole. A picture
 * is held until the next frame that stands and no longer than `hold` frames of the film, itself counted (1: every
 * frame is its own picture); a frame farther than that from the picture before it is missing. What a record says
 * it was held for when drawn is not read. `held`: the frames that show the picture of a frame before them.
 */
export function coverage(shot, records, hold = 1) {
  const stand = new Set(records.map((r) => r.frame));
  const pictures = [];
  const missing = [];
  let last = null;
  for (let f = shot.from; f <= shot.to; f += 1) {
    if (stand.has(f)) last = f;
    if (last !== null && f - last < hold) pictures.push({ frame: f, picture: last });
    else missing.push(f);
  }
  const held = pictures.filter((p) => p.picture !== p.frame).map((p) => p.frame);
  return { whole: missing.length === 0, pictures, missing, held };
}

/**
 * The held frames of a shot as its record tells them (tools/shot-part.mjs --join and tools/animatic.mjs write it):
 * the frames of the film in it less the pictures drawn for it. null where the record does not tell.
 */
export function heldOf(record) {
  if (!record || !Number.isInteger(record.from) || !Number.isInteger(record.to)) return null;
  if (Number.isInteger(record.held)) return record.held;
  const drawn = Number.isInteger(record.drawn) ? record.drawn : Array.isArray(record.frames) ? record.frames.length : null;
  return drawn === null ? null : Math.max(0, record.to - record.from + 1 - drawn);
}

/** The film's line on its held frames: which shots hold how many, or that every frame is its own picture. */
export function heldLine(shots) {
  const unknown = shots.filter((s) => s.held === null).map((s) => s.shot);
  const some = shots.filter((s) => s.held > 0);
  const total = some.reduce((n, s) => n + s.held, 0);
  const said = some.length ? `${total} frames HELD (${some.map((s) => `${s.shot} ${s.held}`).join(', ')}): a stepped film, not the whole one` : 'every frame its own picture';
  return unknown.length ? `${said}; not told for ${unknown.join(', ')}` : said;
}

/** The frames of a list as runs, for a line a person reads: "840-848, 852". */
export function asRuns(frames) {
  const out = [];
  for (let i = 0; i < frames.length; i += 1) {
    let j = i;
    while (j + 1 < frames.length && frames[j + 1] === frames[j] + 1) j += 1;
    out.push(i === j ? `${frames[i]}` : `${frames[i]}-${frames[j]}`);
    i = j;
  }
  return out.join(', ');
}

/** The words the run hands its own child for one hold. */
export function holdWords({ shot, frames, every, cap, tier, format, look = null, factOf = null }) {
  return ['--hold', '--shot', shot, '--frames', frames.map((q) => (factOf ? factWord(q, factOf(q)) : `${q.frame}:${q.stands}`)).join(','), '--every', String(every), '--cap', String(cap), '--tier', tier, '--format', format, ...(look ? ['--look', look] : [])];
}

// ---------------------------------------------------------------------------------------------------------------
// THE LEAD-IN FRAME (decision (683) 2). READ in src/world/lights/pool.ts 547-595: on the real fir the bulbs' far
// light is made with each bulb's level as it is in the frame it is made in, and after that only scaled. It is made
// when a strand comes or goes (640, 665), and not when the motion alone changes (src/scenes/blockout.ts 1063). So a
// frame of twinkle or chase drawn first in a page carries another far light than the same frame in a run. The cure:
// a hold that begins inside twinkle or chase first draws the MADE-FRAME, the frame where its strand came, and throws
// that picture away. Steady and fade light every bulb alike: there the two differ by the rounding of half floats
// alone and no lead-in is taken (fade takes one under a word of its own).
// Where no far light stands (a tree that is not the real fir, src/world/lights/build.ts 1141; the look's fir or
// lights off) there is nothing to lead in.

/** Whether the look words of a page switch the real fir and its real lights on (?look=all, or fraser and lights). */
export function lookHasFarLight(look = null) {
  const words = String(look ?? '').split(',').map((w) => w.trim()).filter(Boolean);
  const on = (w) => (words.includes('all') || words.includes(w)) && !words.includes(`-${w}`);
  return on('fraser') && on('lights');
}

/** The key the scene keeps a strand under (src/scenes/blockout.ts 1036): a strand comes or goes when it changes. */
export function strandKey({ species, heightFt, bulbs, bulb, lightColour, customLight, fine = false }) {
  return `${species}:${heightFt}:${bulbs}:${bulb}:${lightColour}:${customLight}${fine ? ':fine' : ''}`;
}

/**
 * What the film's driver says of the lamps in one frame: `at` is the driver's answer for the frame, `strandBulbs`
 * the scene's own count (src/scenes/trees.ts). Only strands a far light stands on are kept when `anyTree` is off.
 */
export function lampState(frame, at, strandBulbs, { look = null, anyTree = false } = {}) {
  const far = lookHasFarLight(look);
  const keys = [];
  for (const s of at.moment.strands) {
    const n = strandBulbs(s.of);
    // As the scene: a strand of bulbs stands from the frame the driver names it, whatever share of it is shown.
    if (n <= 0) continue;
    if (!anyTree && !(far && s.of.species === 'fraser')) continue;
    keys.push(strandKey({ ...s.of, bulbs: n, fine: at.subject !== null && at.subject !== undefined && s.of.species === 'fraser' }));
  }
  const motion = at.moment.tree.motion;
  return {
    frame,
    key: [...new Set(keys)].sort().join(' + '),
    // t: each bulb at its own level (twinkle, chase). f: fade. u: steady. Fade and steady light every bulb alike.
    kind: motion === 'twinkle' || motion === 'chase' ? 't' : motion === 'fade' ? 'f' : 'u',
    motion,
    lit: at.look.master > 0 && 1 + at.look.lift > 0,
  };
}

/**
 * The made-frame of every frame of a shot drawn from its first frame: the frame where the strands that stand came,
 * or the first lit frame after it. Null where no far light stands. `states` are the shot's frames in order.
 * `returns` names the frames where a set of strands comes back that stood before in the shot and went: a hold that
 * skips the frames between cannot be led in by this rule, and the tool says so. `joined` names the made-frames
 * where a strand comes to strands that stay: a lead-in there is thin by the order the strands are laid in.
 */
export function madeFrames(states) {
  const facts = new Map();
  const seen = new Set();
  const returns = [];
  const joined = [];
  let before = null;
  let stale = true;
  let made = null;
  let madeKind = null;
  for (const s of states) {
    if (s.key !== before) {
      stale = true;
      if (s.key !== '' && seen.has(s.key)) returns.push(s.frame);
      // A strand that comes to strands that stay: in a new page they are laid in the driver's order, in the run in
      // the order they came. The far light's sums then run in another order (rounding).
      const was = new Set(String(before ?? '').split(' + ').filter(Boolean));
      const now = s.key.split(' + ').filter(Boolean);
      if (now.length > 1 && now.some((k) => was.has(k))) joined.push(s.frame);
      seen.add(s.key);
      before = s.key;
    }
    if (s.key === '') { facts.set(s.frame, { frame: s.frame, made: null, kind: s.kind, madeKind: null, key: '' }); continue; }
    if (stale && s.lit) { made = s.frame; madeKind = s.kind; stale = false; }
    facts.set(s.frame, { frame: s.frame, made: stale ? null : made, kind: s.kind, madeKind: stale ? null : madeKind, key: s.key });
  }
  return { facts, returns, joined };
}

/**
 * Before a frame is drawn in a page: whether its made-frame is drawn first and thrown away, and what the page's
 * far light is after the frame. `page` is null in a new page; else { span, at, alike }: the made-frame of the
 * strands that stand in it, the frame its far light was made at, and whether that frame lit every bulb alike.
 * A lead-in asked where the strands stand in the page already (`again`) needs a new page: the hold ends before it.
 * `fade` takes fade as twinkle is taken; `off` takes no lead-in at all.
 */
export function leadFor(page, fact, { fade = false, off = false } = {}) {
  if (fact.made === null) return { lead: null, page: null };
  const strict = fact.kind === 'f';
  const needs = !off && (fact.kind === 't' || (strict && fade));
  const same = page !== null && page.span === fact.made;
  const right = same && (page.at === fact.made || (!strict && page.alike && fact.madeKind !== 't'));
  // `again`: the strands stand in the page already, so drawing the made-frame there would not make the far light anew.
  if (needs && !right && fact.made !== fact.frame) return { lead: fact.made, again: same, page: { span: fact.made, at: fact.made, alike: fact.madeKind !== 't' } };
  // No lead-in: the page keeps the far light it has for these strands, or makes one at this frame where they come.
  return { lead: null, page: same ? page : { span: fact.made, at: fact.frame, alike: fact.kind !== 't' } };
}

/** The frames word of a hold with each frame's facts: frame:stands:made:kind:madeKind ("-" where there is none). */
export function factWord(q, fact) {
  return `${q.frame}:${q.stands}:${fact?.made ?? '-'}:${fact?.kind ?? 'u'}:${fact?.madeKind ?? '-'}`;
}

/** A frames word read back: { frame, stands } and the fact the lead-in rule takes. The old short word still reads. */
export function readFactWord(word) {
  const [frame, stands, made = '-', kind = 'u', madeKind = '-'] = word.split(':');
  const f = Number(frame);
  return { q: { frame: f, stands: Number(stands) }, fact: { frame: f, made: made === '-' ? null : Number(made), kind, madeKind: madeKind === '-' ? null : madeKind } };
}

/**
 * The holds of a list of frames as a reckoning, with no browser: the page taken to open in `opening` seconds and a
 * frame to cost what `cost` says of it (a lead-in costs what its made-frame costs). The same rule as the hold itself
 * (runHold) on a clock the reckoning moves. Returns each hold's frames, its lead-ins and its seconds.
 */
export async function reckonHolds({ frames, cap = CAP_SECONDS, factOf = null, rule = {}, opening = 13, cost = () => 16 }) {
  const holds = [];
  let left = frames;
  while (left.length) {
    let clock = opening;
    const got = await runHold({
      frames: left, cap, now: () => clock, began: 0, factOf, rule,
      draw: async (q) => { clock += cost(q.frame); },
      lead: factOf ? async (made) => { clock += cost(made); } : null,
    });
    if (got.drawn.length === 0) throw new Error(`a hold that draws nothing at frame ${left[0].frame}`);
    holds.push({ frames: got.drawn.map((q) => q.frame), leads: got.leads.map(({ before, made }) => ({ before, made })), seconds: got.seconds });
    left = got.left;
  }
  return holds;
}

/** The words of the lead-in rule as the tool takes them: --no-lead, --lead-fade, --lead-any-tree. */
export function leadRule(words) {
  return { off: words.includes('--no-lead'), fade: words.includes('--lead-fade'), anyTree: words.includes('--lead-any-tree') };
}

/** The same rule as words, for the hold the run starts. */
export function leadWords({ off = false, fade = false, anyTree = false } = {}) {
  return [...(off ? ['--no-lead'] : []), ...(fade ? ['--lead-fade'] : []), ...(anyTree ? ['--lead-any-tree'] : [])];
}
