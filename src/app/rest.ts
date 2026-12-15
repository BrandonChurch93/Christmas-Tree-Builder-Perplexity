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
import { LONGEST_FRAME_MS } from '../scenes/levels';

type Levels = Config['levels'];

/** Milliseconds the picture must be quiet, without a break, before it rests. */
export const REST_AFTER_MS = 500;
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
}

export interface StillRule {
  /**
   * The samples to ask this frame with. `now` is the frame's time in milliseconds, `quiet` whether nothing moved
   * between the frame before and this one, `level` the level the page draws at, `ratio` the real pixels to a CSS
   * pixel it is drawn at (1 unless told), `steady` whether the level meter counts this frame (true unless told).
   */
  ask(now: number, quiet: boolean, level: LevelName, ratio?: number, steady?: boolean): number;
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
    ask(now, quiet, level, ratio = 1, steady = true) {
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
        if (lastAsked === 1) {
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
          else {
            // At 1 sample at rest the count is looked at again every TRIAL_FRAMES frames: a page that was slow, or had too few frames, may rest later.
            if (count === 0 || (count === 1 && closed > 2 && (waited += 1) >= TRIAL_FRAMES)) begin();
            asked = count;
          }
        }
      }
      lastAsked = asked;
      return asked;
    },
    force(count) {
      forced = count;
      // What a forced count's frames took says nothing of the rule's own trial: it begins anew at the next rest.
      endRest();
    },
    report() {
      return { asked: lastAsked, resting, limit, movingMiddle: moving.length >= MOVING_NEEDED ? middle(moving) : null, closed: closed > CEILING ? null : closed };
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
  if (page === undefined) {
    if (document.body.dataset.mode !== 'live') page = null;
    else {
      const p: PageStill = { rule: createStillRule(levels, ahead !== undefined ? ahead : stillFromAddress(location.search)), root: null, down: new Set(), came: false, before: null, beforeNow: 0, marked: 0, steady: false };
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
  if (!page) return 1;
  const p = page;
  const root = p.root ?? (p.root = document.getElementById('app'));
  const view = scene.view;
  const drawn = scene.level ?? level;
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
    waits: (scene.ready?.() ?? null) !== null || root?.dataset.state === 'loading' || document.getElementById('loader') !== null,
    level: drawn,
    width: window.innerWidth,
    height: window.innerHeight,
    ratio,
  };
  p.came = false;
  p.steady = steady(p.before, seen);
  const asked = p.rule.ask(now, quiet(p.before, seen, (now - p.beforeNow) / 1000), drawn, ratio, p.steady);
  p.before = seen;
  p.beforeNow = now;
  if (root && asked !== p.marked) {
    root.dataset.samples = String(asked);
    p.marked = asked;
  }
  return asked;
}
