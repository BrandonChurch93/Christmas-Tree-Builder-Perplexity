// Quality levels as a pure rule (kit/02-SUBJECT.md, Performance and sound in the app; `levels` in the config).
// From the frame times of the probe: the level to start at. From the frame times of a visit: a step down when the
// page falls below `levels.stepDownBelowFps`. And what a level asks of a scene and of the page. A level never changes
// the design, the number of ornaments or what a share link shows: nothing here reads or returns a design.
// The page's loop feeds the frame times in and acts on the answer (src/main.ts); this file draws nothing.
import type { Config, LevelName } from '../core/config';

type Levels = Config['levels'];

/** The levels from the best to the lightest. A visit only ever moves to the right. */
export const LEVEL_ORDER: readonly LevelName[] = ['high', 'medium', 'low'];

/** A frame that took longer than this was not drawn by a page in view (a tab in the background, a pause): it is not counted. */
export const LONGEST_FRAME_MS = 500;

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

/**
 * The level to start at, from the frame times of the probe, drawn at `probed` (the best level, unless said). Null
 * while the probe has fewer than `levels.probeFrames` frames. At or above `stepDownBelowFps` the probed level stays.
 * Below it, the rate a lighter level would reach is taken as the measured one times the triangles it sheds, by the
 * budgets of the config, and the best level that reaches `stepDownBelowFps` so is the one; the lightest if none does.
 * STAND-IN for the share: the look says what a level really sheds (Phase 3), and devices settle it (Phase 5).
 */
export function startLevel(levels: Levels, frameMs: readonly number[], probed: LevelName = 'high'): LevelName | null {
  if (frameMs.length < levels.probeFrames) return null;
  const fps = fpsOf(frameMs.slice(Math.floor(levels.probeFrames * WARM_UP_SHARE)));
  if (fps === null || fps >= levels.stepDownBelowFps) return probed;
  for (let i = LEVEL_ORDER.indexOf(probed) + 1; i < LEVEL_ORDER.length; i++) {
    const l = LEVEL_ORDER[i]!;
    if (fps * (levels[probed].maxTriangles / levels[l].maxTriangles) >= levels.stepDownBelowFps) return l;
  }
  return LEVEL_ORDER[LEVEL_ORDER.length - 1]!;
}

/**
 * The level after a stretch of a visit: one step lighter when the newest `levels.probeFrames` frames ran below
 * `stepDownBelowFps`, the same level otherwise or with fewer frames than that. Never a step back up.
 */
export function stepDown(levels: Levels, level: LevelName, frameMs: readonly number[]): LevelName {
  if (frameMs.length < levels.probeFrames) return level;
  const fps = fpsOf(frameMs.slice(-levels.probeFrames));
  return fps !== null && fps < levels.stepDownBelowFps ? lighter(level) : level;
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

/** The pixel ratio the page draws at on a device: the device's own, capped by the level. */
export function pixelRatioFor(levels: Levels, level: LevelName, devicePixelRatio: number): number {
  const own = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  return Math.min(own, levels[level].pixelRatioMax);
}

/** The watch a live page keeps: it is fed each frame's time and says when the level changes. */
export interface LevelMeter {
  /** The level now; null while the probe runs. */
  readonly level: LevelName | null;
  /** One frame's time in milliseconds. Returns the new level when this frame changed it, null otherwise. */
  push(frameMs: number): LevelName | null;
}

/**
 * A meter that starts with the probe, drawn at `probed`, and then watches the visit. After each change it starts
 * counting again, so one slow stretch is one step.
 */
export function createLevelMeter(levels: Levels, probed: LevelName = 'high'): LevelMeter {
  let level: LevelName | null = null;
  let frames: number[] = [];
  return {
    get level() {
      return level;
    },
    push(ms: number): LevelName | null {
      if (!(Number.isFinite(ms) && ms > 0 && ms <= LONGEST_FRAME_MS)) return null;
      frames.push(ms);
      if (level === null) {
        const start = startLevel(levels, frames, probed);
        if (start === null) return null;
        level = start;
        frames = [];
        return start;
      }
      if (frames.length < levels.probeFrames) return null;
      const next = stepDown(levels, level, frames);
      frames = [];
      if (next === level) return null;
      level = next;
      return next;
    },
  };
}
