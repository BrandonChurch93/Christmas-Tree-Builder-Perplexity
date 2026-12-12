// The film played on the live page (kit/REQUESTS.md, row 26): which frames a run covers, and which frame the page's
// clock asks for. Both are pure rules of the cut and the clock, so the frame shown never drifts: it is counted from
// the clock each time, never added up frame by frame.
import { shotAtFrame, type Timeline } from './timeline';

/** How far a run goes: to the last frame of the shot it starts in, or to the last frame of the film. */
export type RunUpTo = 'shot' | 'film';

/** A run of the film: its first frame, its last frame (shown, not one past it), and the shot it starts in. */
export interface FilmRun {
  from: number;
  to: number;
  shot: string;
}

/** The run that starts at a frame; null for anything that is not a frame of the film. */
export function filmRun(timeline: Timeline, frame: unknown, upTo: RunUpTo = 'shot'): FilmRun | null {
  if (typeof frame !== 'number' || !Number.isInteger(frame) || frame < 0 || frame >= timeline.frames) return null;
  const shot = shotAtFrame(timeline, frame);
  return { from: frame, to: upTo === 'film' ? timeline.frames - 1 : shot.endFrame - 1, shot: shot.code };
}

/**
 * The frame of a run the clock asks for: the run's first frame at the second it started, and one more each
 * 1/fps of a second from there. Null once the last frame has had its whole time, and for a clock that stands before
 * the start. A clock that leapt ahead (a tab left and come back to) asks for the frame of its new time, or ends the run.
 */
export function runFrame(run: FilmRun, started: number, seconds: number, fps: number): number | null {
  const since = seconds - started;
  if (!(since >= 0) || !(fps > 0)) return null;
  // A clock a hair short of a frame's own second still asks for that frame: seconds are not kept to the last digit.
  const frame = run.from + Math.floor(since * fps + 1e-6);
  return frame > run.to ? null : frame;
}
