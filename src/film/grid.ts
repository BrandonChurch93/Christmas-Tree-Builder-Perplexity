// The film grid: bar.beat positions to seconds and frames (kit/01-BRIEF.md, Timing).
// Until a track exists the grid is constant (film.bpm, film.beatsPerBar). Positions use the cue sheet
// grammar: "11.2" is bar 11 beat 2, "11.2+" is the eighth after it. Once cut/MAP.json exists the same
// positions are read through the map, and only this file learns about it.

export interface Grid {
  bpm: number;
  beatsPerBar: number;
  fps: number;
  bars: number;
}

export interface Position {
  bar: number;
  /** Beat inside the bar, counted from 1. A half (2.5) is the eighth after beat 2. */
  beat: number;
}

const POSITION = /^(\d+)\.(\d+)(\+?)$/;

/** Reads "bar.beat" or "bar.beat+". Returns null for anything else, or a beat the meter does not have. */
export function parsePosition(text: string, beatsPerBar: number): Position | null {
  const m = POSITION.exec(String(text).trim());
  if (!m) return null;
  const bar = Number(m[1]);
  const whole = Number(m[2]);
  if (bar < 1 || whole < 1 || whole > beatsPerBar) return null;
  return { bar, beat: whole + (m[3] ? 0.5 : 0) };
}

export function formatPosition(p: Position): string {
  const whole = Math.floor(p.beat + 1e-9);
  return `${p.bar}.${whole}${p.beat - whole > 0.25 ? '+' : ''}`;
}

export const beatSeconds = (g: Grid): number => 60 / g.bpm;
export const barSeconds = (g: Grid): number => beatSeconds(g) * g.beatsPerBar;
export const framesPerBeat = (g: Grid): number => g.fps * beatSeconds(g);

/** Beats from the start of the film (bar 1 beat 1 is 0). */
export function positionBeats(p: Position, g: Grid): number {
  return (p.bar - 1) * g.beatsPerBar + (p.beat - 1);
}

export function positionSeconds(p: Position, g: Grid): number {
  return positionBeats(p, g) * beatSeconds(g);
}

/** The frame on the hit, or the one before it when the hit falls between frames. Never the one after. */
export function frameAt(seconds: number, fps: number): number {
  return Math.floor(seconds * fps + 1e-6);
}

export function positionFrame(p: Position, g: Grid): number {
  return frameAt(positionSeconds(p, g), g.fps);
}

export const totalSeconds = (g: Grid): number => g.bars * barSeconds(g);
export const totalFrames = (g: Grid): number => frameAt(totalSeconds(g), g.fps);

/** The position a frame falls in: its bar, and the beat with its fraction (1 up to beatsPerBar + 1). */
export function positionAtFrame(frame: number, g: Grid): Position {
  const beats = frame / framesPerBeat(g);
  const bar = Math.floor(beats / g.beatsPerBar + 1e-9) + 1;
  return { bar, beat: beats - (bar - 1) * g.beatsPerBar + 1 };
}

/** How far a frame sits from the nearest whole beat, in frames. */
export function framesOffBeat(frame: number, g: Grid): number {
  const per = framesPerBeat(g);
  const beats = frame / per;
  return Math.abs(beats - Math.round(beats)) * per;
}
