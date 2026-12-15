// Quality levels as a pure rule (kit/02-SUBJECT.md, Performance and sound in the app; `levels` in the config).
// From the frame times of the probe: the level to start at. From the frame times of a visit: a step down when the
// page falls below `levels.stepDownBelowFps`. And what a level asks of a scene and of the page. A level never changes
// the design, the number of ornaments or what a share link shows: nothing here reads or returns a design.
// The page's loop feeds the frame times in and acts on the answer (src/main.ts); this file draws nothing.
//
// THE SHARP START (row 157). A page that names no level starts at its level with the screen's own pixel ratio, up to
// `levels.sharpStartRatio`; the level's own `pixelRatioMax` is what it falls back to. The page's way down is a list of
// rungs (`ladder`): a level, drawn sharp or at its own ratio. A slow stretch is one rung down; never a rung back up.
//   A coarse pointer: its level sharp, its level at its own ratio, then the lighter levels each at its own ratio.
//   A fine pointer gives up its sharpness last: High, then Medium sharp, then Medium at its own ratio, then Low.
// A rung that would draw the same level at the same ratio as the one under it is no rung: at a device ratio of 1 the
// list is the levels as they were, and the start's rule is `startLevel` as it was.
// The bar is `levels.stepDownBelowFps` for a coarse pointer and `levels.stepDownBelowFpsFine` for a fine one.
// A frame fed while the page is not quiet (the preloader stands, a load is waited for, a cue plays) is not counted.
import type { Config, LevelName } from '../core/config';

type Levels = Config['levels'];

/** The levels from the best to the lightest. A visit only ever moves to the right. */
export const LEVEL_ORDER: readonly LevelName[] = ['high', 'medium', 'low'];

/** A frame that took longer than this was not drawn by a page in view (a tab in the background, a pause): it is not counted. */
export const LONGEST_FRAME_MS = 500;
/**
 * So many frames over `LONGEST_FRAME_MS` one after the other, on a quiet page that draws at the sharp start's ratio,
 * are a step down to the next rung (row 157: no device ends worse than before the sharp start). One long frame is
 * a pause, as ever; a hidden page comes back with one.
 */
export const SHARP_LONG_RUN = 5;

/** The first frames of a page are spent compiling and loading; this share of the probe's frames is not counted. */
export const WARM_UP_SHARE = 1 / 3;

/**
 * Frames a second from a list of frame times in milliseconds: by the middle one, so that one long frame does not
 * decide it. Null when no frame counts.
 */
export function fpsOf(frameMs: readonly number[]): number | null {
  const ok = frameMs.filter((ms) => Number.isFinite(ms) && ms > 0 && ms <= LONGEST_FRAME_MS).sort((a, b) => a - b);
  if (!ok.length) return null;
  const mid = ok.length >> 1;
  const median = ok.length % 2 ? ok[mid]! : (ok[mid - 1]! + ok[mid]!) / 2;
  return 1000 / median;
}

/** The next lighter level, or the same one at the lightest. */
export function lighter(level: LevelName): LevelName {
  return LEVEL_ORDER[Math.min(LEVEL_ORDER.length - 1, LEVEL_ORDER.indexOf(level) + 1)]!;
}

/** The frames a second under which the page steps: a fine pointer's bar, or a coarse one's (the bar as it was). */
export function barFor(levels: Levels, fine = false): number {
  return fine ? levels.stepDownBelowFpsFine : levels.stepDownBelowFps;
}

/**
 * The level to start at, from the frame times of the probe, drawn at `probed` (the best level, unless said). Null
 * while the probe has fewer than `levels.probeFrames` frames. At or above the bar (`stepDownBelowFps`, unless said)
 * the probed level stays. Below it, the rate a lighter level would reach is taken as the measured one times the
 * triangles it sheds, by the budgets of the config, and the best level that reaches the bar so is the one; the
 * lightest if none does.
 * STAND-IN for the share: the look says what a level really sheds (Phase 3), and devices settle it (Phase 5).
 */
export function startLevel(levels: Levels, frameMs: readonly number[], probed: LevelName = 'high', bar: number = levels.stepDownBelowFps): LevelName | null {
  if (frameMs.length < levels.probeFrames) return null;
  const fps = fpsOf(frameMs.slice(Math.floor(levels.probeFrames * WARM_UP_SHARE)));
  if (fps === null || fps >= bar) return probed;
  for (let i = LEVEL_ORDER.indexOf(probed) + 1; i < LEVEL_ORDER.length; i++) {
    const l = LEVEL_ORDER[i]!;
    if (fps * (levels[probed].maxTriangles / levels[l].maxTriangles) >= bar) return l;
  }
  return LEVEL_ORDER[LEVEL_ORDER.length - 1]!;
}

/**
 * The level after a stretch of a visit: one step lighter when the newest `levels.probeFrames` frames ran below
 * the bar (`stepDownBelowFps`, unless said), the same level otherwise or with fewer frames than that. Never a step
 * back up.
 */
export function stepDown(levels: Levels, level: LevelName, frameMs: readonly number[], bar: number = levels.stepDownBelowFps): LevelName {
  if (frameMs.length < levels.probeFrames) return level;
  const fps = fpsOf(frameMs.slice(-levels.probeFrames));
  return fps !== null && fps < bar ? lighter(level) : level;
}

/** What a level asks: of the page its pixel ratio, of a scene the rest. Nothing of it names the design. */
export interface LevelAsk {
  level: LevelName;
  /** The most real pixels to a CSS pixel; the page sizes its canvas by it (`pixelRatioFor`). */
  pixelRatioMax: number;
  maxTriangles: number;
  maxDrawCalls: number;
  maxTextureMb: number;
  /**
   * How much of the best level's detail far from the camera a scene keeps, from 0 to 1: needles far away, the size of
   * reflections, the reach of the glow. 1 at the best level. Ornaments, lights and trimmings are never counted in it.
   */
  detail: number;
}

export function levelAsk(levels: Levels, level: LevelName): LevelAsk {
  const l = levels[level];
  return {
    level,
    pixelRatioMax: l.pixelRatioMax,
    maxTriangles: l.maxTriangles,
    maxDrawCalls: l.maxDrawCalls,
    maxTextureMb: l.maxTextureMb,
    detail: Math.min(1, l.maxTriangles / levels.high.maxTriangles),
  };
}

const ratioOf = (devicePixelRatio: number): number => (Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1);

/**
 * The pixel ratio the page draws at on a device: the device's own, capped by the level; at the sharp start (`sharp`)
 * capped by `levels.sharpStartRatio` instead, where that is the larger.
 */
export function pixelRatioFor(levels: Levels, level: LevelName, devicePixelRatio: number, sharp = false): number {
  const own = levels[level].pixelRatioMax;
  return Math.min(ratioOf(devicePixelRatio), sharp ? Math.max(own, levels.sharpStartRatio) : own);
}

/** A canvas: its real pixels, and the real pixels to a CSS pixel it was sized by. */
export interface CanvasSize {
  width: number;
  height: number;
  ratio: number;
}

/**
 * The canvas of a window of `width` by `height` CSS pixels: the window times the ratio of `pixelRatioFor`, each side
 * rounded down, 2 at least. THE CAP: a canvas holds no more real pixels than `levels.maxCanvasPixels`; a window that
 * would pass it is drawn at the ratio that just fits, and never under 1 real pixel to a CSS pixel for the cap's
 * sake, so at a device ratio of 1 the cap moves nothing.
 */
export function canvasFor(levels: Levels, level: LevelName, devicePixelRatio: number, width: number, height: number, sharp = false): CanvasSize {
  let ratio = pixelRatioFor(levels, level, devicePixelRatio, sharp);
  const css = width * height;
  if (ratio > 1 && css > 0 && css * ratio * ratio > levels.maxCanvasPixels) ratio = Math.min(ratio, Math.max(1, Math.sqrt(levels.maxCanvasPixels / css)));
  return { width: Math.max(2, Math.floor(width * ratio)), height: Math.max(2, Math.floor(height * ratio)), ratio };
}

/** A rung of the page's way down: a level, drawn at the sharp start's ratio or at its own. */
export interface Rung {
  level: LevelName;
  sharp: boolean;
}

/**
 * The page's way down from `start` on a screen of this ratio, the first rung being where it starts (the head of the
 * file has the order). Not `sharp`: the levels from `start`, each at its own ratio, as before row 157.
 */
export function ladder(levels: Levels, start: LevelName, devicePixelRatio: number, fine = false, sharp = false): Rung[] {
  const rungs: Rung[] = [];
  const last = LEVEL_ORDER.length - 1;
  for (let i = LEVEL_ORDER.indexOf(start); i <= last; i++) {
    const level = LEVEL_ORDER[i]!;
    const keeps = sharp && (level === start || (fine && i < last));
    if (keeps && pixelRatioFor(levels, level, devicePixelRatio, true) > pixelRatioFor(levels, level, devicePixelRatio)) rungs.push({ level, sharp: true });
    rungs.push({ level, sharp: false });
  }
  return rungs;
}

/** What a live page tells its meter of itself. Nothing told: the meter as before row 157. */
export interface MeterAt {
  /** The page starts at the sharp start's ratio. */
  sharp?: boolean;
  /** The pointer is a fine one (a mouse, a trackpad): its bar and its order. */
  fine?: boolean;
  /** The screen's own pixel ratio now: asked at each finding, for a window may move to another screen. */
  devicePixelRatio?: () => number;
}

/** A step the meter took: from where to where, and the frames a second that caused it. */
export interface MeterStep {
  from: Rung;
  to: Rung;
  fps: number;
}

/** The watch a live page keeps: it is fed each frame's time and says when the level changes. */
export interface LevelMeter {
  /** The level now; null while the probe runs. */
  readonly level: LevelName | null;
  /** Whether the page draws at the sharp start's ratio now. */
  readonly sharp: boolean;
  /** The newest step down; null while there was none. */
  readonly stepped: MeterStep | null;
  /** The frames a second under which it steps. */
  readonly bar: number;
  /** How many frames it has counted since it was made: a frame not counted is not among them. */
  readonly counted: number;
  /**
   * One frame's time in milliseconds, and whether the page was quiet while it was drawn (the head of the file); a
   * frame that was not is not counted and changes nothing. Returns the level when this frame changed the level or
   * the ratio it is drawn at (read `sharp`), null otherwise.
   */
  push(frameMs: number, quiet?: boolean): LevelName | null;
}

/**
 * A meter that starts with the probe, drawn at `probed`, and then watches the visit. After each change it starts
 * counting again, so one slow stretch is one step.
 */
export function createLevelMeter(levels: Levels, probed: LevelName = 'high', at: MeterAt = {}): LevelMeter {
  const fine = at.fine ?? false;
  const bar = barFor(levels, fine);
  let level: LevelName | null = null;
  let sharp = at.sharp ?? false;
  let stepped: MeterStep | null = null;
  let frames: number[] = [];
  /** The frames over `LONGEST_FRAME_MS` that came one after the other on a sharp rung. */
  let long: number[] = [];
  let counted = 0;
  /** The page's way down on the screen as it is now. */
  const rungs = (): Rung[] => ladder(levels, probed, ratioOf(at.devicePixelRatio?.() ?? 1), fine, at.sharp ?? false);
  /** The rung under the one the page stands on; null on the last. A sharp rung this screen has not is its level's own. */
  const under = (from: Rung): Rung | null => {
    const way = rungs();
    let i = way.findIndex((r) => r.level === from.level && r.sharp === from.sharp);
    if (i < 0) i = way.findIndex((r) => r.level === from.level);
    return i < 0 ? null : (way[i + 1] ?? null);
  };
  const step = (to: Rung, fps: number): LevelName => {
    stepped = { from: { level: level ?? probed, sharp }, to, fps };
    level = to.level;
    sharp = to.sharp;
    return to.level;
  };
  return {
    get level() {
      return level;
    },
    get sharp() {
      return sharp;
    },
    get stepped() {
      return stepped;
    },
    get bar() {
      return bar;
    },
    get counted() {
      return counted;
    },
    push(ms: number, quiet = true): LevelName | null {
      if (!quiet || !(Number.isFinite(ms) && ms > 0)) return null;
      if (ms > LONGEST_FRAME_MS) {
        // A frame this long is a pause and is not counted, as before. But on a sharp rung a run of them, one after
        // the other on a quiet page, is the sharp canvas itself being too much for the device: without this the
        // meter would never count its frames there and the page would stay sharper, and slower, than it was before
        // the sharp start. So such a run is one rung down. On a level's own ratio nothing is changed.
        const way = rungs();
        const on: Rung | null = level === null ? (way[0] ?? null) : { level, sharp };
        if (!on || !on.sharp || !way.some((r) => r.level === on.level && r.sharp)) return null;
        long.push(ms);
        if (long.length < SHARP_LONG_RUN) return null;
        const to = level === null ? (way[1] ?? null) : under(on);
        const fps = 1000 / [...long].sort((x, y) => x - y)[long.length >> 1]!;
        long = [];
        frames = [];
        return to ? step(to, fps) : null;
      }
      long = [];
      frames.push(ms);
      counted += 1;
      if (frames.length < levels.probeFrames) return null;
      const stretch = frames;
      frames = [];
      if (level === null) {
        // The probe. With no sharp rung on the way it is the start's rule as it was, which may pass a level by.
        // With one, a slow start is one rung down, as every step after it.
        const fps = fpsOf(stretch.slice(Math.floor(levels.probeFrames * WARM_UP_SHARE)));
        const way = rungs();
        if (fps === null || fps >= bar || !way.some((r) => r.sharp)) {
          const start = startLevel(levels, stretch, probed, bar)!;
          return start === probed ? (level = probed) : step({ level: start, sharp: false }, fps ?? 0);
        }
        return step(way[1]!, fps);
      }
      const fps = fpsOf(stretch);
      if (fps === null || fps >= bar) return null;
      const to = under({ level, sharp });
      return to ? step(to, fps) : null;
    },
  };
}
