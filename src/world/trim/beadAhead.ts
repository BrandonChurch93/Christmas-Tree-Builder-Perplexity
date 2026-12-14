// The rests made ahead (decision (102), point 6). A rest of the crystal beads (./beadRest.ts) is some tenths of a
// second of work, and it fell whole into the frame of the change that asked for it: a new drape, a row more or
// less. Here, once a garland of beads is built, the rests a next change would ask for are made a part at a time,
// between the page's frames, and laid in the store restedBeads reads. A part is about a millisecond of work, and a
// turn of the page takes up part after part until `beads.ahead.turn` milliseconds are spent (decision (132)). A
// change then finds its rest made. A rest asked for while it is half made is finished at once by restedBeads itself.
// Nothing is worked out another way: it is the same work run to its end (beadRestSteps), so the same places to the
// bit, made ahead or not, and no place depends on when a part ran. The clock is read only to end a turn: how
// many parts a turn held changes no place. Where there is no page (the
// tests, the tools under node) nothing runs by itself: the work is done only when aheadStep is called.
import { laidAsked, restedBeadsStep } from './beadRest';
import { garlandPiece, layNamedGarland } from './standin';
import { trimSettings } from './trimSettings';

/** Asks for `run` to be called once, later, when the page has done what waits before it. */
export type Later = (run: () => void) => void;

let later: Later | null = typeof window !== 'undefined' && typeof window.setTimeout === 'function' ? (run) => void window.setTimeout(run, 0) : null;
/** The time in milliseconds, read to end a turn; with none a turn is one part. */
let clock: (() => number) | null = typeof window !== 'undefined' && typeof performance !== 'undefined' ? () => performance.now() : null;
/** The rests still to make, the next first: each call does one part and says true when its rest is made. */
let waiting: (() => boolean)[] = [];
let asked = false;

/** Another way to be called later, or none (null): the tests step by hand. */
export function setAheadTimer(next: Later | null): void {
  later = next;
}

/** Another clock for the turns, or none (null): a turn is then one part. */
export function setAheadClock(next: (() => number) | null): void {
  clock = next;
}

/** How many rests are still to make ahead. */
export function aheadLeft(): number {
  return waiting.length;
}

/** What is still to make ahead is let go. */
export function aheadNone(): void {
  waiting = [];
}

/** One part of the work. True while more is left. */
export function aheadStep(): boolean {
  const first = waiting[0];
  if (!first) return false;
  if (first()) waiting.shift();
  return waiting.length > 0;
}

/** A turn of the page: parts until the turn's time is spent, at least one. */
const turn = (): void => {
  asked = false;
  const from = clock ? clock() : 0;
  let more = aheadStep();
  while (more && clock && clock() - from < trimSettings.beads.ahead.turn) more = aheadStep();
  if (more) ask();
};

function ask(): void {
  if (asked || !later || waiting.length === 0) return;
  asked = true;
  later(turn);
}

/**
 * A garland of beads was built for `tree`: the rests of the same garland with another drape, and with a row more
 * and a row less, are made ahead from now on. What was still to make for the garland before is let go (a rest half
 * made is kept where it stopped, and finished if it is asked for).
 */
export function restsAhead(tree: Parameters<typeof layNamedGarland>[0], garland: string, drape: string, rows: number): void {
  const A = trimSettings.beads.ahead;
  waiting = [];
  if (!A.on) return;
  const piece = garlandPiece(garland);
  const step = piece.size[0] + piece.gap;
  const wanted: [string, number][] = [];
  for (const other of A.drapes) if (other !== drape) wanted.push([other, rows]);
  for (const by of A.rows) if (rows + by >= 1) wanted.push([drape, rows + by]);
  for (const [itsDrape, itsRows] of wanted) {
    let laid: ReturnType<typeof laidAsked> | null = null;
    waiting.push(() => {
      if (!laid) {
        laid = laidAsked(tree, garland, itsDrape, itsRows);
        return false;
      }
      return restedBeadsStep(tree, laid, step);
    });
  }
  ask();
}
