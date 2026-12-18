// The still (row 93 of kit/REQUESTS.md, way B of row 90). While the picture rests, the live frame is asked with 2 to
// 4 samples in place of 1, and with 1 again in the very frame anything moves. A frame of more samples is the same
// frame drawn that many times a little apart and averaged (src/core/renderer.ts, which is not touched): its edges
// come clean at no cost in memory. The fire, the bulbs, the snow and the sway go on at rest.
//
// Two parts. The rule (`createStillRule`) is pure: it is told each frame's time and whether the picture is quiet,
// and says the samples to ask with. The page's part (`stillSamples`) reads what is quiet from the scene and the
// window, and is the one call of the live frame's ask in src/main.ts.
//
// REST: for REST_AFTER_MS without a break, no pointer is down on the tree and no wheel or key came to it; the view
// turns and tilts under TURN_LIMIT degrees a second (the sway is slower than that); closeness, step, lights out,
// photo mode and the photo frame are unchanged; no cue plays; the lamps are as in the frame before; nothing is waited
// for; the preloader is gone; the level and the window are unchanged.
//
// THE COUNT, by the times between frames: the limit is the middle time of the newest frames asked with 1 sample
// times LIMIT_ROOM, or 1000 over targetFps times LIMIT_ROOM where that is larger (a resting picture may run at the
// target rate), and never over 1000 over stepDownBelowFps. A page slower than 1000 over targetFps times LIMIT_ROOM
// at 1 sample stays at 1. At rest the count starts at 2 and is tried upward, TRIAL_FRAMES frames a trial. A trial
// whose middle time is over the limit, or OVER_IN_A_ROW frames in a row over it, goes one down, and that count is
// closed for this level for the visit. A change of level opens the trials again, and so does a change of the pixel
// ratio the level is drawn at (row 157: the sharp start, and the step from it to the level's own ratio).
//
// THE METER'S QUIET PAGE (row 157, point 2): `pageSteady` says whether the newest frame was drawn with no preloader
// standing, nothing waited for and no cue playing. The level meter counts no other frame (src/main.ts), and the
// still's own count of the meter's first frames counts the same ones.
//
// LOW (row 129): at Low the picture rests as at the other levels, and is asked with 1 sample all the same, so that
// Low need not hold what the renderer makes for a frame of more samples alone. (READ in src/core/renderer.ts as it
// stands since the 36th batch: the buffer the samples are summed in is made by the first frame of more than one
// sample and not before, so a page that only ever asks with 1 never holds it: width by height by 8 bytes saved,
// MEASURED by tools/ui-rest.mjs --check as 10,368,000 bytes at 1440 by 900.)
import type { Config, LevelName } from '../core/config';
import { LONGEST_FRAME_MS, ladder, levelAsk, type Rung } from '../scenes/levels';

type Levels = Config['levels'];

/** Milliseconds the picture must be quiet, without a break, before it rests. */
export const REST_AFTER_MS = 250;
/** The view may turn and tilt this many degrees a second and still rest. */
export const TURN_LIMIT = 1;
/** The room over a frame time that a still may take. */
export const LIMIT_ROOM = 1.1;
/** The most samples a still is asked with, at High and at Medium. */
export const CEILING = 4;
/** The level that never takes a still: its resting picture is asked with 1 sample, as its moving one (row 129). */
export const STILL_NEVER_AT: LevelName = 'low';
/** Frames a count is tried for. Three failed trials are under half of the level meter's 90 frames. */
export const TRIAL_FRAMES = 12;
/** This many frames in a row over the limit end a trial at once. */
export const OVER_IN_A_ROW = 3;
/** The newest frames asked with 1 sample that are kept, and how many of them it takes to say their middle time. */
export const MOVING_KEPT = 30;
export const MOVING_NEEDED = 12;

/** The middle one of a list of times. */
export function middle(times: readonly number[]): number {
  const s = [...times].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

/** What the rule holds, for a test and a tool to read. */
export interface StillReport {
  /** The samples the newest frame was asked with. */
  asked: number;
  /** True from the frame the picture has been quiet for REST_AFTER_MS. */
  resting: boolean;
  /** The time a still frame may take, in milliseconds; null while none is tried. */
  limit: number | null;
  /** The middle time of the newest frames asked with 1 sample; null with fewer than MOVING_NEEDED. */
  movingMiddle: number | null;
  /** The lowest count that is closed for this level; null while none is. */
  closed: number | null;
  /** The review word's count, or the one set while the page runs; null: the rule as it is. */
  forced: number | null;
}

export interface StillRule {
  /**
   * The samples to ask this frame with. `now` is the frame's time in milliseconds, `quiet` whether nothing moved
   * between the frame before and this one, `level` the level the page draws at, `ratio` the real pixels to a CSS
   * pixel it is drawn at (1 unless told), `steady` whether the level meter counts this frame (true unless told).
   * `lent` (decision (850), point 5): a rest of this page is drawn in a finer make than its moving frames. Such a
   * rest is asked with 1, and its frames' times say nothing of the moving frames or of a count.
   */
  ask(now: number, quiet: boolean, level: LevelName, ratio?: number, steady?: boolean, lent?: boolean): number;
  /** Sets the review word while the page runs: 1 to 4 as the address's word, null gives the rule back to itself. */
  force(count: number | null): void;
  report(): StillReport;
}

/**
 * The rule. `forced` is the review word of the address (still=1 to 4): 1 holds the rule off, 2 to 4 ask a resting
 * picture with that count whatever its time, so a count can be looked at on any machine. Not at Low: there a resting
 * picture is asked with 1 whatever the word says (STILL_NEVER_AT).
 */
export function createStillRule(levels: Levels, word: number | null = null): StillRule {
  let forced = word;
  const base = (1000 / levels.targetFps) * LIMIT_ROOM;
  const most = 1000 / levels.stepDownBelowFps;
  let lastNow: number | null = null;
  let lastAsked = 1;
  /** The frame before was a rest in a lent make. */
  let lastLent = false;
  let lastLevel: LevelName | null = null;
  let lastRatio = 1;
  let moving: number[] = [];
  /** Frames with a time that counts since the page opened: the level meter's first 90 are left to it. */
  let counted = 0;
  let quietSince: number | null = null;
  let resting = false;
  /** The count at rest; 0 while the picture does not rest. */
  let count = 0;
  let limit: number | null = null;
  let trial: number[] = [];
  let over = 0;
  /** Frames at rest at 1 sample since the count was last looked at. */
  let waited = 0;
  /** Every count from this one up is closed for this level. */
  let closed = CEILING + 1;

  const endRest = (): void => {
    resting = false;
    count = 0;
    limit = null;
    trial = [];
    over = 0;
    waited = 0;
  };
  const fail = (): void => {
    closed = count;
    count -= 1;
    trial = [];
    over = 0;
  };
  /** A frame asked with `count` samples took `ms`. */
  const timeAt = (ms: number): void => {
    if (limit === null) return;
    trial.push(ms);
    over = ms > limit ? over + 1 : 0;
    if (over >= OVER_IN_A_ROW) return fail();
    if (trial.length < TRIAL_FRAMES) return;
    if (middle(trial) > limit) return fail();
    trial = [];
    over = 0;
    if (count + 1 <= CEILING && count + 1 < closed) count += 1;
  };
  /** The count a rest begins at: 2 where the page is fast enough and 2 is open, else 1. */
  const begin = (): void => {
    waited = 0;
    const mid = moving.length >= MOVING_NEEDED ? middle(moving) : null;
    if (closed <= 2 || counted < levels.probeFrames || mid === null || mid > base) {
      count = 1;
      limit = null;
      return;
    }
    limit = Math.min(Math.max(mid * LIMIT_ROOM, base), most);
    count = 2;
    trial = [];
    over = 0;
  };

  return {
    ask(now, quiet, level, ratio = 1, steady = true, lent = false) {
      const ms = lastNow === null ? null : now - lastNow;
      lastNow = now;
      if (level !== lastLevel || ratio !== lastRatio) {
        // A change of level, or of the ratio it is drawn at: the times before say nothing here, and the closed counts are open again.
        lastLevel = level;
        lastRatio = ratio;
        closed = CEILING + 1;
        moving = [];
        quietSince = null;
        endRest();
      } else if (ms !== null && Number.isFinite(ms) && ms > 0 && ms <= LONGEST_FRAME_MS) {
        if (steady) counted += 1;
        // The time between two frames is the time of the frame before: it belongs to the count that one was asked with.
        if (lastLent) {
          // A rest in a lent make: its time is that make's own.
        } else if (lastAsked === 1) {
          moving.push(ms);
          if (moving.length > MOVING_KEPT) moving.shift();
        } else if (quiet && forced === null && count > 1 && lastAsked === count) timeAt(ms);
      }
      let asked = 1;
      if (!quiet) {
        quietSince = null;
        endRest();
      } else {
        if (quietSince === null) quietSince = now;
        if (now - quietSince >= REST_AFTER_MS) {
          resting = true;
          // Row 129: at Low a resting picture is asked with 1 always, the review word and a count set while the
          // page runs too: Low's memory has no room for what a frame of more samples may need of its own.
          if (level === STILL_NEVER_AT) asked = 1;
          else if (forced !== null) asked = forced;
          else if (lent) asked = 1;
          else {
            // At 1 sample at rest the count is looked at again every TRIAL_FRAMES frames: a page that was slow, or had too few frames, may rest later.
            if (count === 0 || (count === 1 && closed > 2 && (waited += 1) >= TRIAL_FRAMES)) begin();
            asked = count;
          }
        }
      }
      lastAsked = asked;
      lastLent = lent && resting;
      return asked;
    },
    force(count) {
      forced = count;
      // What a forced count's frames took says nothing of the rule's own trial: it begins anew at the next rest.
      endRest();
    },
    report() {
      return { asked: lastAsked, resting, limit, movingMiddle: moving.length >= MOVING_NEEDED ? middle(moving) : null, closed: closed > CEILING ? null : closed, forced };
    },
  };
}

// THE REST'S MAKE (decision (850), points 3 to 6). The rung the level meter picks is the make of the MOVING frames
// alone. A resting frame of a desk page (a fine pointer) is drawn in the finest make this machine draws in
// REST_FLOOR_MS: the makes are tried from the finest down (`restWay`), and one whose frames take longer than the
// floor REST_OVER_IN_A_ROW times one after the other is closed for the visit. The last make of the way is the moving
// frame itself, marked move: it is never closed, so no page holds a dead still. Each frame is marked for the scene
// with one word, finest, rest or move (`scene.userData.frameRest`, set in src/main.ts before the render); the word kept is
// the capture's own and is never written here.

/** The word a live frame is marked with for the scene. */
export type FrameRest = 'finest' | 'rest' | 'move';
// The words, agreed with the look builder (Dec 16, 2026): finest = at rest, and the fir draws High's finest make
// (the caps, the lifted needles) whatever level the scene stands at; rest = at rest in the level's own make;
// move = a moving frame. finest is written only on a desk page that names no level and does not move on Low or
// on High (on High the two words draw one fir, and its rest keeps its count of samples).

/** A make a frame is drawn in: the level, whether at the sharp start's ratio, and the word the scene is told. */
export interface RestMake extends Rung {
  mark: FrameRest;
}

/** The floor of 5 pictures a second: a resting frame may take this long, in milliseconds, and no longer. */
export const REST_FLOOR_MS = 200;
/** This many resting frames over the floor, one after the other, close their make for the visit. */
export const REST_OVER_IN_A_ROW = 2;
/**
 * Decision (857), point 5 (b). A closed make is opened again by a change of place alone (a new window size, another
 * screen). One the floor has closed this many times in one visit stays closed for that visit, whatever the place:
 * no page pays for the same failure at every rest.
 */
export const REST_CLOSED_FOR_GOOD = 2;

/**
 * Whether a rest lends the scene a finer LEVEL than the page moves on (High's rooms, ornaments and count of twigs),
 * beside the density and the mark. Off: the first change of level made one frame of 50 s on the builder's own
 * card (MEASURED once under software drawing, Dec 16, 2026; a visitor's card NOT MEASURED), and point 10 of
 * decision (850) asks for no hitch. The way with it is built and tested (`restWay`, its last word); it waits for
 * the lead's word. Without it a rest lends the density (the sharp rung of the level the page moves on) and the
 * mark, by which the fir draws its own finest make.
 */
export const REST_LENDS_LEVEL: boolean = false;

/** What a page tells of itself for the way of its rest. */
export interface RestAt {
  /** A level is named in the address: the page keeps it at rest too. */
  named: boolean;
  /** The page may draw at the sharp start's ratio (src/app/sharp.ts). */
  sharp: boolean;
  /** The screen's own pixel ratio now. */
  devicePixelRatio: number;
  /** False: the word finest is held off for the visit (the address word finest=off). Left out: it is written. */
  finest?: boolean;
}

/**
 * THE ADDRESS WORD finest (decision (857), point 5 (a)). finest=off, in any build, holds the word finest off for
 * the visit: the page rests in the level's own fir, as it did before the word, so that the two can be set side by
 * side on one machine with no new build. finest=on is for a review build alone (src/main.ts reads it there and
 * nowhere else): the way of a page that names no level, also where the address names one, for a sitting on a
 * machine whose meter cannot count. finest=wait, a review build alone too: as on, and the visit waits for the fir's
 * ready word (`FINEST_WAITS_READY`) whether the rule is on or not. Anything else: null, the rule as it is.
 */
export function finestFromAddress(search: string): 'off' | 'on' | 'wait' | null {
  const asked = new URLSearchParams(search).get('finest');
  return asked === 'off' || asked === 'on' || asked === 'wait' ? asked : null;
}

/**
 * THE FIRST FINEST FRAME OF A VISIT (decision (880), point 2, the first way). High's fir as it is drawn near is not
 * made when the page opens, and made inside a frame it holds that frame for as long as the card needs to compile it
 * (65 to 130 seconds on the software card of the build machine, the look builder's measure). With this rule on, the
 * loop tells the fir once that the visit may rest under finest (`scene.userData.finestWanted = true`), the fir
 * compiles off the frame at its own time, and the word finest stays closed until the fir says it is ready
 * (`scene.userData.finestReady === true`): until then the page rests in the level's own fir, as with finest=off, and
 * no frame waits for a compile. OFF until the fir's side stands; finest=wait turns it on for one visit of a review
 * build.
 */
export const FINEST_WAITS_READY: boolean = false;

/**
 * Whether the word finest may be written in this frame: never where the address holds it off, and where the visit
 * waits for the fir only once the fir has said ready, by the one value true. A word not yet written, or any other
 * value, keeps it closed.
 */
export function finestOpen(held: boolean, waits: boolean, ready: unknown): boolean {
  return !held && (!waits || ready === true);
}

/**
 * THE DOOR OF THE PRELOADER (decisions (880), point 2, the second way, and (892), point 3). With this rule on, and
 * the rule above it on, the preloader does not open as soon as the tree has been drawn: it waits as its last stage,
 * under a line of its own (`copy.loader.finest`), until the fir says its near make is ready, so that the first
 * close look of the visit is already the finest. OFF until the fir's side stands; door=wait turns it on for one
 * visit of a review build.
 */
export const DOOR_WAITS_FINEST: boolean = false;

/**
 * The longest the door waits for the fir, in seconds: past it the door opens and finest stays closed until ready.
 * 30 by reason, not by measure: a visitor who has waited through the whole load is held half a minute more at the
 * most. A visitor's card NOT MEASURED; the software card of the build machine needs 65 to 130 seconds and so
 * always runs into this ceiling.
 */
export const DOOR_CEILING_S = 30;

/**
 * THE ADDRESS WORD door. door=open, in any build, opens the door without the wait: the word of the tools' pages,
 * so that a check on the build machine pays nothing. door=wait, a review build alone (src/main.ts reads it there
 * and nowhere else): the wait for this visit whether the rule is on or not. Anything else: null, the rule as it is.
 */
export function doorFromAddress(search: string): 'open' | 'wait' | null {
  const asked = new URLSearchParams(search).get('door');
  return asked === 'open' || asked === 'wait' ? asked : null;
}

/**
 * Whether the door stays shut for this frame. Only where the rule is on, the loop has told the fir that the visit
 * may rest under finest, and the fir has ANSWERED that it is at work, by the one value false: a fir that never
 * heard the word leaves it unwritten, and for that fir the door does not wait at all. Ready (true) opens it, and so
 * does the ceiling.
 */
export function doorHolds(waits: boolean, wanted: unknown, ready: unknown, waitedMs: number): boolean {
  return waits && wanted === true && ready === false && waitedMs < DOOR_CEILING_S * 1000;
}

/** What the door does in one animation frame: whether its own line stands, whether the fir is now told, whether it opens. */
export interface DoorFrame {
  line: boolean;
  ask: boolean;
  open: boolean;
}

/** How many animation frames the door's own line stands on the screen before the fir is told. */
export const DOOR_LINE_FRAMES = 2;

/**
 * THE DOOR'S ORDER (decision (917)). The fir says false from its own making and compiles its finest paints inside
 * the one frame that follows the word finestWanted; nothing is painted while that frame runs. So the door's own
 * line goes on the screen first and is painted, `DOOR_LINE_FRAMES` animation frames, before `ask` says to set the
 * word; then the door holds while the fir reads false (doorHolds). `waits`: the door's rule for this visit.
 * `wants`: the visit may rest under finest at all. A fir that has not said false at the door's first frame is not
 * waited for: the door opens at once, and `ask` is said with it so that finest comes when it can, as with the door
 * off. Past the ceiling the same. `ask` is said once at the most; a door that does not wait or want says none.
 */
export function createDoor(waits: boolean, wants: boolean): { frame(ready: unknown, now: number): DoorFrame } {
  let since = -1;
  let painted = 0;
  let asked = false;
  let open = !waits || !wants;
  return {
    frame(ready, now) {
      if (open) return { line: false, ask: false, open: true };
      if (since < 0) since = now;
      if (!doorHolds(true, true, ready, now - since)) {
        open = true;
        const ask = !asked;
        asked = true;
        return { line: false, ask, open: true };
      }
      if (asked) return { line: true, ask: false, open: false };
      painted += 1;
      if (painted <= DOOR_LINE_FRAMES) return { line: true, ask: false, open: false };
      asked = true;
      return { line: true, ask: true, open: false };
    },
  };
}

/**
 * The makes a desk page's rest may be drawn in, the finest first; the last is the moving frame itself.
 * A page that names no level: the rungs of the level it moves on, from that level's sharp rung down to the rung
 * it moves on, each marked finest (High's fir by the mark), then the rung it moves on marked rest (the level's own
 * fir); a page that moves on High has no finer fir to ask for and marks its rungs rest. With `lendsLevel`, every
 * rung from High's finest down to the rung it moves on, marked rest.
 * A page that names a level keeps it: its own rung marked rest, then the moving frame. Low named in the address
 * rests as it moves (row 129: Low holds nothing more at rest).
 */
export function restWay(levels: Levels, moving: Rung, at: RestAt, lendsLevel: boolean = REST_LENDS_LEVEL): RestMake[] {
  const last: RestMake = { level: moving.level, sharp: moving.sharp, mark: 'move' };
  if (at.named) return moving.level === STILL_NEVER_AT ? [last] : [{ ...last, mark: 'rest' }, last];
  // Low is the level held for its memory: without the level's lending a page at Low rests as it moves.
  if (!lendsLevel && moving.level === STILL_NEVER_AT) return [last];
  const rungs = lendsLevel ? ladder(levels, 'high', at.devicePixelRatio, true, at.sharp) : ladder(levels, moving.level, at.devicePixelRatio, true, at.sharp).filter((r) => r.level === moving.level);
  let to = rungs.findIndex((r) => r.level === moving.level && r.sharp === moving.sharp);
  if (to < 0) to = rungs.findIndex((r) => r.level === moving.level);
  // High's fir by the mark: only where the scene's level is not lent and the page moves below High.
  const finer = !lendsLevel && moving.level !== 'high' && at.finest !== false;
  const upTo: Rung[] = to < 0 ? [{ level: moving.level, sharp: moving.sharp }] : rungs.slice(0, to + 1);
  const way: RestMake[] = upTo.map((r) => ({ level: r.level, sharp: r.sharp, mark: finer ? ('finest' as const) : ('rest' as const) }));
  if (finer) way.push({ ...last, mark: 'rest' });
  way.push(last);
  return way;
}

const makeKey = (m: RestMake): string => `${m.level}:${m.sharp ? 'sharp' : 'own'}:${m.mark}`;

/** What the rest's rule holds, for a test and a tool to read. */
export interface RestReport {
  /** The make of the newest frame; null before the first. */
  make: RestMake | null;
  /** The makes closed for the visit, as `level:sharp or own:mark`. */
  closed: string[];
  /** The floor in milliseconds; null: no floor (a review build's tool has lifted it). */
  floor: number | null;
}

export interface RestRule {
  /**
   * The time the frame before took, in milliseconds, and the place the page is drawn at (window and screen, as one
   * string): a resting frame over the floor is counted against its make; a change of place opens the makes again,
   * but for one closed REST_CLOSED_FOR_GOOD times in this visit.
   */
  time(ms: number | null, place?: string): void;
  /** The make a rest is drawn in now: the first of the way that is not closed. */
  open(way: readonly RestMake[]): RestMake;
  /** Says the make this frame is drawn in: `open(way)` at rest, the way's last otherwise. */
  pick(resting: boolean, way: readonly RestMake[]): RestMake;
  /** Sets the floor: null lifts it. For a check and a tool. */
  floor(ms: number | null): void;
  report(): RestReport;
}

export function createRestRule(): RestRule {
  let floor: number | null = REST_FLOOR_MS;
  const closed = new Set<string>();
  /** How many times the floor has closed each make in this visit. */
  const times = new Map<string, number>();
  let last: RestMake | null = null;
  /** The frame before was a resting one, and not its make's first. */
  let judged = false;
  let over = 0;
  let lastPlace: string | null = null;
  const open = (way: readonly RestMake[]): RestMake => way.find((m, i) => i === way.length - 1 || !closed.has(makeKey(m)))!;
  return {
    time(ms, place) {
      if (place !== undefined && place !== lastPlace) {
        if (lastPlace !== null) for (const key of [...closed]) if ((times.get(key) ?? 0) < REST_CLOSED_FOR_GOOD) closed.delete(key);
        lastPlace = place;
        over = 0;
        return;
      }
      if (!judged || !last || ms === null || floor === null || !(ms > floor)) {
        over = 0;
        return;
      }
      over += 1;
      if (over >= REST_OVER_IN_A_ROW) {
        const key = makeKey(last);
        closed.add(key);
        times.set(key, (times.get(key) ?? 0) + 1);
        over = 0;
      }
    },
    open,
    pick(resting, way) {
      const make = resting ? open(way) : way[way.length - 1]!;
      const same = last !== null && makeKey(last) === makeKey(make);
      // A make's first frame carries the change itself; the way's last is the moving frame and is never judged.
      judged = resting && same && make !== way[way.length - 1];
      if (!same) over = 0;
      last = make;
      return make;
    },
    floor(ms) {
      floor = ms;
      over = 0;
    },
    report() {
      return { make: last, closed: [...closed].sort(), floor };
    },
  };
}

/** A REVIEW WORD of the address: still=1, 2, 3 or 4 (see `createStillRule`). Anything else: null, the rule as it is. */
export function stillFromAddress(search: string): number | null {
  const asked = new URLSearchParams(search).get('still');
  return asked !== null && /^[1-4]$/.test(asked) ? Number(asked) : null;
}

/** What the page's part needs of the scene: each is a part of the scene's own face (src/scenes/scene.ts). */
export interface StillScene {
  readonly view?: { readonly step: string; readonly lightsOut: boolean; readonly photo: boolean; readonly photoFrame: string; readonly turn: number; readonly tilt: number; readonly closer: number };
  readonly photoFrame?: { x: number; y: number; width: number; height: number } | null;
  readonly moment?: StillMoment;
  readonly lamps?: number;
  /** The level the scene draws at: a level set through the page's entry is seen here too. */
  readonly level?: LevelName;
  ready?(): Promise<unknown> | null;
}

/** The parts of the scene's moment (src/scenes/playing.ts) that differ from one frame to the next while a cue plays. */
export interface StillMoment {
  readonly tree: unknown;
  readonly room: unknown;
  readonly strands: readonly { readonly of: unknown; readonly from: number; readonly to: number }[];
  readonly ornaments: unknown;
  readonly garland: unknown;
  readonly topper: unknown;
  readonly base: unknown;
  readonly come: Readonly<Record<string, number>>;
  readonly turn: number;
  readonly dark: number;
  readonly fade: number | null;
}

/** What one frame shows of everything that can move, but for the fire, the bulbs, the snow and the sway. */
export interface Seen {
  /** A pointer is down on the tree, or a wheel or a key came to it since the frame before. */
  hand: boolean;
  turn: number;
  tilt: number;
  closer: number;
  step: string;
  lightsOut: boolean;
  photo: boolean;
  photoFrame: string;
  guide: readonly [number, number, number, number] | null;
  moment: StillMoment | null;
  lamps: number | null;
  /** Something is waited for, or the preloader still stands. */
  waits: boolean;
  level: LevelName;
  width: number;
  height: number;
  /** The real pixels to a CSS pixel the picture is drawn at; left out, 1. */
  ratio?: number;
}

/** No cue plays between two moments: every part is the same one, and nothing of it is on its way. */
export function sameMoment(a: StillMoment | null, b: StillMoment | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.tree !== b.tree || a.room !== b.room || a.ornaments !== b.ornaments || a.garland !== b.garland || a.topper !== b.topper || a.base !== b.base) return false;
  if (a.turn !== b.turn || a.dark !== b.dark || a.fade !== b.fade || a.strands.length !== b.strands.length) return false;
  for (let i = 0; i < a.strands.length; i += 1) {
    const s = a.strands[i]!;
    const t = b.strands[i]!;
    if (s.of !== t.of || s.from !== t.from || s.to !== t.to) return false;
  }
  if (a.come !== b.come) {
    // The same parts in both, each as far on its way: a part that is in one moment only is a difference too.
    const parts = Object.keys(a.come);
    if (parts.length !== Object.keys(b.come).length) return false;
    for (const part of parts) if (a.come[part] !== b.come[part]) return false;
  }
  return true;
}

/** Whether nothing moved from the frame before to this one, `seconds` later: the list of REST at the head of the file. */
export function quiet(before: Seen | null, now: Seen, seconds: number): boolean {
  if (!before || !(seconds > 0) || now.hand || now.waits) return false;
  const turned = Math.abs(((now.turn - before.turn + 540) % 360) - 180);
  if (turned / seconds >= TURN_LIMIT || Math.abs(now.tilt - before.tilt) / seconds >= TURN_LIMIT) return false;
  if (now.closer !== before.closer || now.step !== before.step || now.lightsOut !== before.lightsOut || now.photo !== before.photo || now.photoFrame !== before.photoFrame) return false;
  const g = now.guide;
  const h = before.guide;
  if ((g === null) !== (h === null) || (g && h && (g[0] !== h[0] || g[1] !== h[1] || g[2] !== h[2] || g[3] !== h[3]))) return false;
  if (!sameMoment(before.moment, now.moment) || now.lamps !== before.lamps) return false;
  return now.level === before.level && now.width === before.width && now.height === before.height && (now.ratio ?? 1) === (before.ratio ?? 1);
}

/**
 * Whether the level meter counts the frame `now` (row 157, point 2): the preloader is gone, nothing is waited for,
 * and no cue plays between the frame before and this one (the lamps as they were too). A hand on the tree, a turn
 * of the view and a resting picture are all counted: they are the visit.
 */
export function steady(before: Seen | null, now: Seen): boolean {
  return before !== null && !now.waits && !before.waits && sameMoment(before.moment, now.moment) && now.lamps === before.lamps;
}

/** The page's part: made on the first frame, for the live page only. */
interface PageStill {
  rule: StillRule;
  root: HTMLElement | null;
  down: Set<number>;
  came: boolean;
  before: Seen | null;
  beforeNow: number;
  marked: number;
  steady: boolean;
  rest: RestRule;
  /** The make of the newest frame; null before the first and on a page with no rest's way. */
  make: RestMake | null;
  /** The newest frame of a desk page was a resting one, in whatever make. */
  rested: boolean;
  /** A phone's or a tablet's word for the newest frame (`stillMark`); a desk page's word is its make's own. */
  said: 'rest' | 'move';
}
let page: PageStill | null | undefined;
/** A count set before the page's rule was made: it is given to the rule at its making, over the address's word. */
let ahead: number | null | undefined;

/**
 * Sets the still's count while the page runs, as the review word of the address would have (row 129): 1 holds the
 * rule off, 2 to 4 ask a resting picture with that count, null gives the rule back to itself. It is the entry of the
 * budget's page (`window.__CTB_BUDGET.still`, src/app/budget.ts): the measure reads its judged frames with 1 and
 * then asks 2, so whatever the renderer makes for a frame of more samples alone is made and counted. At Low the rule asks 1 all the
 * same. Hands back the count it set; a count that is no whole number from 1 to 4 sets nothing and throws.
 */
export function forceStill(count: number | null): number | null {
  if (count !== null && !(Number.isInteger(count) && count >= 1 && count <= CEILING)) throw new Error(`still: a count is a whole number from 1 to ${CEILING} or null, not ${String(count)}`);
  if (page) page.rule.force(count);
  else ahead = count;
  return count;
}

/** Whether the level meter counts the live page's newest frame (`steady`): false before the first frame and on a page that is not live. */
export function pageSteady(): boolean {
  return page ? page.steady : false;
}

/** The samples the live page's newest frame was asked with: 1 on a page that is not the live page, or has drawn none. */
export function stillAsked(): number {
  return page ? page.rule.report().asked : 1;
}

/**
 * The samples the live frame is asked with: the one call of the ask in src/main.ts. On a page that is not the live
 * page it is always 1. The count asked is written on the interface's root as data-samples, for a check to read.
 */
export function stillSamples(now: number, level: LevelName, scene: StillScene, levels: Levels, canvas: HTMLElement, ratio = 1): number {
  return frameOf(now, level, scene, levels, canvas, ratio, null).samples;
}

/** What the loop tells of the page for a frame of a desk page (decision (850)). */
export interface RestPage {
  /** The rung the page moves on: the meter's, or the level named in the address. */
  moving: Rung;
  /** The real pixels to a CSS pixel the moving rung is drawn at. */
  ratio: number;
  at: RestAt;
  /**
   * The meter still takes its first frames: they are moving frames, and no rest begins.
   * NO FAULT, decision (854), point 3: the meter counts no frame longer than LONGEST_FRAME_MS (500 ms), so a card
   * whose every frame takes longer never fills the first frames, is never told a level, and so never rests. It
   * draws its moving frame for the whole visit. That is as ruled for Dec 16, 2026.
   */
  probing: boolean;
  /** The scene stands at a level the rest set: its level and its wait are the rest's own, and break no quiet. */
  own: boolean;
}

/** A frame as the loop draws it: the samples it is asked with and its make. */
export interface RestFrame {
  samples: number;
  make: RestMake;
}

/**
 * The live frame of a desk page: the one call of the loop in src/main.ts where the pointer is a fine one. The make
 * is the moving rung's until the picture rests, and then the finest the rest's rule holds open (`restWay`).
 */
export function restFrame(now: number, scene: StillScene, levels: Levels, canvas: HTMLElement, told: RestPage): RestFrame {
  return frameOf(now, told.moving.level, scene, levels, canvas, told.ratio, told);
}

/**
 * The word of a phone's or a tablet's frame (decisions (1182), B.1 and (1190), A.1). A frame of more samples is a
 * resting one, as before. At a level whose detail is under 1 (Low and Medium) a frame of 1 sample is a resting one
 * too where the still's rule says the page rests: Low never asks more (STILL_NEVER_AT), and Medium asks 1 where its
 * frames were slow, so by the samples alone the fir could not know that such a page rests. At High (detail 1) the
 * word stays the samples' own, as the live page gives it.
 */
export function phoneMark(asked: number, resting: boolean, detail: number): 'rest' | 'move' {
  return asked > 1 || (resting && detail < 1) ? 'rest' : 'move';
}

/** The word of the live page's newest frame where the pointer is a coarse one (`phoneMark`); move on a page that is not live. */
export function stillMark(): 'rest' | 'move' {
  return page ? page.said : 'move';
}

/**
 * Whether the live page's newest frame was a moving one (decision (850), point 4): false for every resting frame
 * of a desk page, in whatever make it was drawn, the moving make too. True where the page has no rest's way.
 */
export function pageMoved(): boolean {
  return !page || !page.rested;
}

/**
 * Whether the time now told to the level meter is a lifted frame's (decision (1190), A.2): the fir says of each frame
 * whether it drew it with the phone's lift (`scene.userData.frameLifted`, written in the render), and the meter does
 * not weigh such a frame, or the lift's heavier resting frames would take the level away and the lift with it; the
 * lift has a guard by time of its own. The loop asks once a frame, before its render, so the word it hands in is the
 * frame before's, whose time is told (`pageSteady`). The frame after a lifted one is left out as well: what a
 * graphics card still owes for a frame can hold up the frame after it, and that time is the lift's too. A word that
 * is not `true` (none written, another build of the fir) is no lift: every frame is weighed as before.
 */
let liftedBefore = false;
export function pageLifted(word: unknown): boolean {
  const lifted = word === true;
  const told = lifted || liftedBefore;
  liftedBefore = lifted;
  return told;
}

/** What the rest's rule holds on the live page, and the samples of the newest frame; null on a page that is not live. */
export function restReport(): (RestReport & { asked: number; resting: boolean }) | null {
  if (!page) return null;
  const still = page.rule.report();
  return { ...page.rest.report(), make: page.make, asked: still.asked, resting: page.rested };
}

/** Sets the floor of the live page's rest (null lifts it): for a check and a tool of a review build. */
export function restFloor(ms: number | null): void {
  page?.rest.floor(ms);
}

function frameOf(now: number, level: LevelName, scene: StillScene, levels: Levels, canvas: HTMLElement, ratio: number, told: RestPage | null): RestFrame {
  const moving: RestMake = { level: told?.moving.level ?? level, sharp: told?.moving.sharp ?? false, mark: 'move' };
  if (page === undefined) {
    if (document.body.dataset.mode !== 'live') page = null;
    else {
      const p: PageStill = { rule: createStillRule(levels, ahead !== undefined ? ahead : stillFromAddress(location.search)), root: null, down: new Set(), came: false, before: null, beforeNow: 0, marked: 0, steady: false, rest: createRestRule(), make: null, rested: false, said: 'move' };
      // A hand on the tree: a pointer down on the picture until it is let go anywhere, a wheel, a key.
      canvas.addEventListener('pointerdown', (e) => p.down.add(e.pointerId), { capture: true, passive: true });
      for (const end of ['pointerup', 'pointercancel'] as const) window.addEventListener(end, (e) => p.down.delete(e.pointerId), { capture: true, passive: true });
      const hand = (): void => {
        p.came = true;
      };
      canvas.addEventListener('wheel', hand, { capture: true, passive: true });
      canvas.addEventListener('keydown', hand, { capture: true, passive: true });
      page = p;
    }
  }
  if (!page) return { samples: 1, make: moving };
  const p = page;
  const root = p.root ?? (p.root = document.getElementById('app'));
  const view = scene.view;
  const drawn = told?.own ? level : (scene.level ?? level);
  const guide = scene.photoFrame ?? null;
  const seen: Seen = {
    hand: p.down.size > 0 || p.came,
    turn: view?.turn ?? 0,
    tilt: view?.tilt ?? 0,
    closer: view?.closer ?? 0,
    step: view?.step ?? '',
    lightsOut: view?.lightsOut ?? false,
    photo: view?.photo ?? false,
    photoFrame: view?.photoFrame ?? '',
    guide: guide ? [guide.x, guide.y, guide.width, guide.height] : null,
    moment: scene.moment ?? null,
    lamps: scene.lamps ?? null,
    waits: (!told?.own && (scene.ready?.() ?? null) !== null) || root?.dataset.state === 'loading' || document.getElementById('loader') !== null,
    level: drawn,
    width: window.innerWidth,
    height: window.innerHeight,
    ratio,
  };
  p.came = false;
  p.steady = steady(p.before, seen);
  const still = quiet(p.before, seen, (now - p.beforeNow) / 1000);
  let asked: number;
  let make: RestMake;
  if (told) {
    // A desk page: the time of the frame before is told to the rest's rule first, then the make is picked.
    // A count of 2 to 4 set by the review word is looked at whatever its time, on any machine: its frames are not
    // held to the floor, and its rest does not wait for the meter's first frames. The same where a review build's
    // tool has lifted the floor.
    const looked = (p.rule.report().forced ?? 1) > 1 || p.rest.report().floor === null;
    const probing = told.probing && !looked;
    p.rest.time(p.before && !looked ? now - p.beforeNow : null, `${seen.width}x${seen.height}@${told.at.devicePixelRatio}`);
    const way = restWay(levels, told.moving, told.at);
    const open = p.rest.open(way);
    // A lent make: a finer density than the page moves at, or High's fir by the word finest.
    const lent = !probing && (open.mark === 'finest' || open.level !== moving.level || open.sharp !== moving.sharp);
    asked = p.rule.ask(now, still, drawn, ratio, p.steady, lent);
    p.rested = p.rule.report().resting && !probing;
    make = p.rest.pick(p.rested, way);
    p.make = make;
  } else {
    // A phone or a tablet, as before (850): a frame asked with more than 1 sample is the resting one.
    asked = p.rule.ask(now, still, drawn, ratio, p.steady);
    make = { ...moving, mark: phoneMark(asked, p.rule.report().resting, levelAsk(levels, level).detail) };
    p.make = null;
    p.rested = false;
    p.said = make.mark === 'rest' ? 'rest' : 'move';
  }
  p.before = seen;
  p.beforeNow = now;
  if (root && asked !== p.marked) {
    root.dataset.samples = String(asked);
    p.marked = asked;
  }
  return { samples: asked, make };
}
