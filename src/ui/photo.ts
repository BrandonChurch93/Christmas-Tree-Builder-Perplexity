// Photo mode's frames. The three frames the catalogue names are formats of the config (config/showcase.json,
// `formats`): the guide on the screen has the format's shape, and Save image saves it at the format's own size in
// pixels. The guide itself is the scene's rule (src/scenes/framing.ts, `photoGuide`): the largest rectangle of that
// shape inside what the window keeps clear, centred in it. Nothing here touches the page.
import type { Config, FormatName } from '../core/config';
import { photoGuide, type PhotoRect, type SafeInsets } from '../scenes/framing';

/** The format of the config each frame of the catalogue saves at. */
export const FRAME_FORMAT: Readonly<Record<string, FormatName>> = { Wide: 'hd', Square: 'square', Tall: 'tall' };

/** The format a frame saves at. A frame the catalogue names with no format here is a fault, said out loud. */
export function frameFormat(frame: string): FormatName {
  const format = FRAME_FORMAT[frame];
  if (!format) throw new Error(`photo frame with no format: ${frame}`);
  return format;
}

/** The size in pixels a frame saves at. */
export function frameSize(config: Pick<Config, 'formats'>, frame: string): { width: number; height: number } {
  const size = config.formats[frameFormat(frame)];
  return { width: size.width, height: size.height };
}

/** The guide of a frame in a window, in CSS pixels from its top left, clear of what `safe` keeps at the edges. */
export function guideOf(config: Pick<Config, 'formats'>, frame: string, window: { width: number; height: number }, safe: SafeInsets): PhotoRect {
  const size = frameSize(config, frame);
  return photoGuide(window, size.width / size.height, safe);
}

/** A box in CSS pixels from the window's top left. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** One corner mark of the guide: its box and the widths of its four lines (top, right, bottom, left; 0 is no line). */
export interface CornerMark extends Box {
  widths: readonly number[];
}

/** The lines a corner mark draws, each as a box: only the sides that have a width. */
export function markLines(m: CornerMark): Box[] {
  const [top = 0, right = 0, bottom = 0, left = 0] = m.widths;
  const lines: Box[] = [];
  if (top > 0) lines.push({ left: m.left, top: m.top, right: m.right, bottom: m.top + top });
  if (right > 0) lines.push({ left: m.right - right, top: m.top, right: m.right, bottom: m.bottom });
  if (bottom > 0) lines.push({ left: m.left, top: m.bottom - bottom, right: m.right, bottom: m.bottom });
  if (left > 0) lines.push({ left: m.left, top: m.top, right: m.left + left, bottom: m.bottom });
  return lines;
}

/** True when a line of a corner mark runs through one of the boxes of words. Boxes that only touch do not cross. */
export function crossed(words: readonly Box[], marks: readonly CornerMark[]): boolean {
  const lines = marks.flatMap(markLines);
  return words.some((w) => w.right > w.left && w.bottom > w.top && lines.some((l) => l.right > w.left && l.left < w.right && l.bottom > w.top && l.top < w.bottom));
}

/** True when every box of words lies inside the guide, give or take `slack` pixels. Words with no size are not counted. */
export function insideGuide(words: readonly Box[], guide: PhotoRect, slack = 1): boolean {
  return words
    .filter((w) => w.right > w.left && w.bottom > w.top)
    .every((w) => w.left >= guide.x - slack && w.right <= guide.x + guide.width + slack && w.top >= guide.y - slack && w.bottom <= guide.y + guide.height + slack);
}
