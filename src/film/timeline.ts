// The film timeline: for any frame, which shot it is, how far through it, where it sits on the grid and
// which cues have fired (kit/03-METHOD.md, The film). Pure functions of the frame index, so any frame can
// be asked for alone and in any order. Cameras, light cues and the interface state read from here.
import type { Config } from '../core/config';
import { type CutShot, type ShotsFile, gridOf } from './cut';
import { type Grid, framesPerBeat, parsePosition, positionAtFrame, positionFrame, positionSeconds } from './grid';
import { verticalFovDeg } from './lens';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['film-timeline'] as const;

export interface TimedCue {
  /** Place in the shot's own list, from 0. */
  index: number;
  at: string;
  frame: number;
  seconds: number;
  do: string;
  expect: string;
}

export interface TimedShot {
  /** Place in the film, from 0. */
  index: number;
  code: string;
  name: string;
  kind: 'clean' | 'interface';
  /** Catalogue room id, or null for a shot with no room (the end card). */
  room: string | null;
  section: string;
  start: string;
  end: string;
  startFrame: number;
  /** One past the last frame of the shot. */
  endFrame: number;
  frames: number;
  transition: string;
  look: string[];
  /** `blur`: the shot's bound on its focus blur, a share of the frame's width, where the cut names one (CutLens). */
  /** `away`: a close shot's nearness, the lens's distance from its subject in metres, where the cut names one. */
  lens: { focalMm: number; fStop: number; rig: string; verticalFovDeg: number; blur?: number; away?: number };
  cues: TimedCue[];
}

export interface Timeline {
  grid: Grid;
  frames: number;
  seconds: number;
  shots: TimedShot[];
  sections: { id: string; name: string; startFrame: number; endFrame: number }[];
  landmarks: Record<string, number>;
  /** Every frame a cue lands on, in order, without repeats. */
  cueFrames: number[];
}

export interface FiredCue {
  cue: TimedCue;
  /** Frames since the cue landed (0 on its own frame). */
  ageFrames: number;
  ageSeconds: number;
}

export interface FilmMoment {
  frame: number;
  seconds: number;
  bar: number;
  /** Beat inside the bar with its fraction, from 1. */
  beat: number;
  /** 0 on a beat, rising to 1 just before the next. */
  beatPhase: number;
  /** 0 on a bar line, rising to 1 just before the next. */
  barPhase: number;
  shot: TimedShot;
  /** Frames into the shot, from 0. */
  shotFrame: number;
  /** 0 on the shot's first frame, 1 on its last. */
  shotProgress: number;
  section: string;
  /** Cues of this shot that have landed, oldest first. */
  fired: FiredCue[];
  /** The next cue of this shot, and how many frames away it is. Null after the last. */
  next: { cue: TimedCue; inFrames: number } | null;
}

const ASPECT = 16 / 9;

/** Builds the timeline from the shot list. Throws on anything it cannot place, so a bad cut fails loudly. */
export function buildTimeline(file: ShotsFile, config: Pick<Config, 'film' | 'catalogue'>): Timeline {
  const film = config.film;
  const grid = gridOf(film);
  const roomIds = new Map(config.catalogue.rooms.map((r) => [r.name, r.id] as const));
  const frameOf = (text: string, where: string): number => {
    const p = parsePosition(text, grid.beatsPerBar);
    if (!p) throw new Error(`${where}: "${text}" is not a bar.beat position`);
    return positionFrame(p, grid);
  };
  const secondsOf = (text: string): number => positionSeconds(parsePosition(text, grid.beatsPerBar)!, grid);

  const shots: TimedShot[] = file.shots.map((s: CutShot, index) => {
    const startFrame = frameOf(s.start, s.code);
    const endFrame = frameOf(s.end, s.code);
    if (endFrame <= startFrame) throw new Error(`${s.code} has no frames (${s.start} to ${s.end})`);
    let room: string | null = null;
    if (s.room && s.room !== 'None') {
      const id = roomIds.get(s.room);
      if (!id) throw new Error(`${s.code} is set in "${s.room}", which is not a room in the catalogue`);
      room = id;
    }
    if (!s.lens) throw new Error(`${s.code} has no camera plan`);
    return {
      index,
      code: s.code,
      name: s.name,
      kind: s.ui ? 'interface' : 'clean',
      room,
      section: s.section,
      start: s.start,
      end: s.end,
      startFrame,
      endFrame,
      frames: endFrame - startFrame,
      transition: s.transition,
      look: [...s.look],
      lens: { focalMm: s.lens.focalMm, fStop: s.lens.fStop, rig: s.lens.rig, verticalFovDeg: verticalFovDeg(s.lens.focalMm, ASPECT), ...(s.lens.blur !== undefined ? { blur: s.lens.blur } : {}), ...(s.lens.away !== undefined ? { away: s.lens.away } : {}) },
      cues: s.cues.map((c, i) => ({ index: i, at: c.at, frame: frameOf(c.at, `${s.code} cue ${i + 1}`), seconds: secondsOf(c.at), do: c.do, expect: c.expect })),
    };
  });

  for (let i = 0; i < shots.length; i += 1) {
    const expected = i === 0 ? 0 : shots[i - 1]!.endFrame;
    if (shots[i]!.startFrame !== expected) throw new Error(`${shots[i]!.code} starts on frame ${shots[i]!.startFrame}, expected ${expected}`);
  }
  const last = shots[shots.length - 1];
  if (!last || last.endFrame !== film.frames) throw new Error(`the shots end on frame ${last ? last.endFrame : 0}, the film is ${film.frames} frames`);

  const perBar = framesPerBeat(grid) * grid.beatsPerBar;
  const sections = file.sections.map((sec) => ({
    id: sec.id,
    name: sec.name,
    startFrame: Math.round((sec.bars[0]! - 1) * perBar),
    endFrame: Math.round(sec.bars[1]! * perBar),
  }));
  const cueFrames = [...new Set(shots.flatMap((s) => s.cues.map((c) => c.frame)))].sort((a, b) => a - b);
  return { grid, frames: film.frames, seconds: film.seconds, shots, sections, landmarks: { ...film.landmarks }, cueFrames };
}

/** The shot a frame belongs to. Frames are 0 to frames - 1. */
export function shotAtFrame(timeline: Timeline, frame: number): TimedShot {
  if (!Number.isInteger(frame) || frame < 0 || frame >= timeline.frames) throw new Error(`frame ${frame} is outside 0 to ${timeline.frames - 1}`);
  let lo = 0;
  let hi = timeline.shots.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (timeline.shots[mid]!.startFrame <= frame) lo = mid;
    else hi = mid - 1;
  }
  return timeline.shots[lo]!;
}

/** Everything the film knows about one frame, without drawing it. */
export function momentAt(timeline: Timeline, frame: number): FilmMoment {
  const shot = shotAtFrame(timeline, frame);
  const g = timeline.grid;
  const p = positionAtFrame(frame, g);
  const beatPhase = p.beat - Math.floor(p.beat + 1e-9);
  const fired: FiredCue[] = [];
  let next: FilmMoment['next'] = null;
  for (const cue of shot.cues) {
    if (cue.frame <= frame) fired.push({ cue, ageFrames: frame - cue.frame, ageSeconds: (frame - cue.frame) / g.fps });
    else if (!next) next = { cue, inFrames: cue.frame - frame };
  }
  return {
    frame,
    seconds: frame / g.fps,
    bar: p.bar,
    beat: p.beat,
    beatPhase: beatPhase < 1e-9 ? 0 : beatPhase,
    barPhase: (p.beat - 1) / g.beatsPerBar,
    shot,
    shotFrame: frame - shot.startFrame,
    shotProgress: shot.frames > 1 ? (frame - shot.startFrame) / (shot.frames - 1) : 0,
    section: shot.section,
    fired,
    next,
  };
}

/** The outline handed to tools by `__CTB.film()`: plain data, no functions. */
export function filmOutline(timeline: Timeline): Record<string, unknown> {
  return {
    fps: timeline.grid.fps,
    bpm: timeline.grid.bpm,
    beatsPerBar: timeline.grid.beatsPerBar,
    bars: timeline.grid.bars,
    frames: timeline.frames,
    seconds: timeline.seconds,
    shots: timeline.shots.map((s) => ({
      code: s.code,
      name: s.name,
      kind: s.kind,
      room: s.room,
      section: s.section,
      start: s.start,
      end: s.end,
      startFrame: s.startFrame,
      endFrame: s.endFrame,
      lens: s.lens,
      cueFrames: s.cues.map((c) => c.frame),
    })),
    sections: timeline.sections,
    keyFrames: timeline.landmarks,
    cueFrames: timeline.cueFrames,
  };
}
