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

/** What a frame's record must say for the frame to be one of this run: the build, the tier, the format, the look. */
export function wanted({ revision, tier, format, look = null }) {
  return { revision: revision ?? null, tier, format, look: look ?? null };
}

/**
 * Does a frame stand whole on the disk? Its record is written after its picture, so a record is the mark that the
 * picture was finished; the picture must be there with the bytes the record says, and the record must be of this
 * frame, held for as many frames, and of this build, tier, format and look. Says why where it does not.
 */
export function standsWhole(record, bytes, { frame, stands }, want) {
  if (!record) return { whole: false, why: 'no record' };
  if (!(bytes > 0)) return { whole: false, why: 'no picture' };
  if (record.bytes !== bytes) return { whole: false, why: `the picture has ${bytes} bytes, its record says ${record.bytes}` };
  if (record.frame !== frame) return { whole: false, why: `the record is of frame ${record.frame}` };
  if (record.stands !== stands) return { whole: false, why: `held for ${record.stands}, asked for ${stands}` };
  for (const k of ['revision', 'tier', 'format', 'look']) {
    if ((record[k] ?? null) !== (want[k] ?? null)) return { whole: false, why: `another ${k}: ${record[k] ?? 'none'}, this run ${want[k] ?? 'none'}` };
  }
  return { whole: true, why: '' };
}

/**
 * May one more frame be begun in this hold? The first frame of a hold always (where one frame is longer than the
 * cap, one frame is one hold). After it, only if the hold's seconds so far and the dearest frame of this hold
 * together stay inside the cap.
 */
export function fitsHold({ drawn, elapsed, dearest, cap }) {
  if (drawn === 0) return true;
  return elapsed + dearest <= cap;
}

/**
 * One hold: draws the frames in order while each fits. `now` gives seconds; `draw` draws one frame and resolves
 * when it stands whole on the disk. The hold's clock runs from `began` (the moment the lock was taken), so the
 * opening of the page is inside the cap. Returns what was drawn, what is left, and the hold's seconds.
 */
export async function runHold({ frames, cap, now, began = now(), draw }) {
  const drawn = [];
  let dearest = 0;
  let i = 0;
  for (; i < frames.length; i += 1) {
    if (!fitsHold({ drawn: drawn.length, elapsed: now() - began, dearest, cap })) break;
    const t = now();
    await draw(frames[i]);
    const took = now() - t;
    dearest = Math.max(dearest, took);
    drawn.push({ ...frames[i], seconds: took });
  }
  return { drawn, left: frames.slice(i), seconds: now() - began };
}

/**
 * The shot as its drawn frames cover it: for each frame of the film in the shot, the drawn frame whose picture
 * stands there; and the frames no picture stands for. `records` are those of the frames that stand whole.
 */
export function coverage(shot, records) {
  const by = new Map(records.map((r) => [r.frame, r]));
  const pictures = [];
  const missing = [];
  let f = shot.from;
  while (f <= shot.to) {
    const r = by.get(f);
    if (!r) { missing.push(f); f += 1; continue; }
    const n = Math.max(1, Math.min(r.stands, shot.to - f + 1));
    for (let k = 0; k < n; k += 1) pictures.push({ frame: f + k, picture: f });
    f += n;
  }
  return { whole: missing.length === 0, pictures, missing };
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
export function holdWords({ shot, frames, every, cap, tier, format, look = null }) {
  return ['--hold', '--shot', shot, '--frames', frames.map((q) => `${q.frame}:${q.stands}`).join(','), '--every', String(every), '--cap', String(cap), '--tier', tier, '--format', format, ...(look ? ['--look', look] : [])];
}
