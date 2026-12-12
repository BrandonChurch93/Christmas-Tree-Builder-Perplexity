// The portfolio loop (kit/02-SUBJECT.md, Framing checks, The card): a short picture that plays round and round on the
// card. The tree turns once on the spot before a still camera that looks straight at its trunk, so the frame after
// the last one is the first one again, and the tree stays inside the centred crops the card is cut to.
// Its length is a whole number of bars of the film, the most that fit the seconds the config allows for the card.
// A stand-in: the path is here and is measured, and `npm run animatic -- --loop` draws it.
import * as exact from '../core/exact';
import type { Config } from '../core/config';
import type { FilmCamera } from './cameras';
import { verticalFovDeg } from './lens';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['film-loop'] as const;

/** The lens of the loop, in millimetres, and the shape of the frame it is drawn in. */
export const LOOP_FOCAL_MM = 50;
export const LOOP_ASPECT = 16 / 9;
/** The frame holds the tree and this much of its height again above it, for a topper. */
export const LOOP_TOPPER_ROOM = 0.16;
/** What the frame holds (tree and topper room) as a share of the frame's height. */
export const LOOP_SHARE = 0.84;

export interface Loop {
  bars: number;
  seconds: number;
  fps: number;
  frames: number;
}

/** The loop's length: the most whole bars of the film that fit the card's seconds. Null when no whole bar fits. */
export function loopOf(config: Pick<Config, 'film' | 'card'>): Loop | null {
  const bar = (config.film.beatsPerBar * 60) / config.film.bpm;
  const [least, most] = config.card.seconds;
  const bars = Math.floor(most / bar + 1e-9);
  const seconds = bars * bar;
  const frames = seconds * config.card.fps;
  if (bars < 1 || seconds < least - 1e-9 || Math.abs(frames - Math.round(frames)) > 1e-9) return null;
  return { bars, seconds, fps: config.card.fps, frames: Math.round(frames) };
}

export interface LoopFrame {
  /** The frame inside the loop, from 0: any frame number wraps round to one. */
  frame: number;
  /** The tree's turn in degrees, from 0 up to but not reaching 360. */
  turn: number;
  camera: FilmCamera;
}

/** The loop at a frame, for a tree of a height in metres. Frame `loop.frames` is frame 0 again. */
export function loopFrame(loop: Loop, frame: number, treeHeight: number): LoopFrame {
  const f = ((Math.round(frame) % loop.frames) + loop.frames) % loop.frames;
  const fov = verticalFovDeg(LOOP_FOCAL_MM, LOOP_ASPECT);
  const held = treeHeight * (1 + LOOP_TOPPER_ROOM);
  const back = held / LOOP_SHARE / (2 * exact.tan((fov * Math.PI) / 360));
  const eye = held / 2;
  return {
    frame: f,
    turn: (360 * f) / loop.frames,
    camera: { position: [0, eye, back], target: [0, eye, 0], fov, aperture: 0, focus: back, shift: [0, 0] },
  };
}

/** The centred crop of a shape like '4:3' in a frame of an aspect: its left, right, top and bottom as shares of the frame. */
export function centredCrop(shape: string, aspect: number): { x0: number; x1: number; y0: number; y1: number } | null {
  const [w, h] = shape.split(':').map(Number);
  if (!(w! > 0 && h! > 0)) return null;
  const crop = w! / h!;
  const across = Math.min(1, crop / aspect);
  const down = Math.min(1, aspect / crop);
  return { x0: 0.5 - across / 2, x1: 0.5 + across / 2, y0: 0.5 - down / 2, y1: 0.5 + down / 2 };
}
