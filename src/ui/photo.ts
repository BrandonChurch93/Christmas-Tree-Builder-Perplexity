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

/** The frame the approved pictures show on a sheet layout (an upright screen): UI-P11. */
export const SHEET_FRAME = 'Tall';

/**
 * What the page remembers of the frame between two openings of photo mode. `picked`: the visitor has chosen a frame
 * in this visit, and that choice stands above the rule from then on. `before`: the frame this rule put aside when it
 * opened photo mode in the sheet's frame, or null when it put none aside.
 */
export interface FrameRule {
  readonly picked: boolean;
  readonly before: string | null;
}

/** The rule as a visit begins: nothing chosen, nothing put aside. */
export const FRAME_RULE_START: FrameRule = { picked: false, before: null };

/**
 * The frame photo mode opens in. On a sheet layout it opens in the frame the approved picture shows there; on the
 * other layouts it opens in the frame the view holds, as before, and a frame this rule put aside on a sheet layout
 * comes back. A frame the visitor chose stands above all of it. A catalogue with no such frame is left alone.
 */
export function frameOnOpen(layoutName: string, now: string, rule: FrameRule, frames: readonly string[]): { frame: string; rule: FrameRule } {
  if (rule.picked || !frames.includes(SHEET_FRAME)) return { frame: now, rule };
  if (layoutName === 'sheet') return now === SHEET_FRAME ? { frame: now, rule } : { frame: SHEET_FRAME, rule: { picked: false, before: now } };
  if (rule.before !== null && now === SHEET_FRAME && frames.includes(rule.before)) return { frame: rule.before, rule: FRAME_RULE_START };
  return { frame: now, rule: FRAME_RULE_START };
}

/** The rule once the visitor has chosen a frame: the choice stands until the visit ends. */
export const FRAME_RULE_PICKED: FrameRule = { picked: true, before: null };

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

/** What the taking of a photo is made of: each is the page's own, so the order below can be read with none of them. */
export interface PhotoTaking<T> {
  /** The shutter and Save held (true) or free again (false). */
  hold(on: boolean): void;
  /** The line that the photo is being made. */
  say(): void;
  /** One paint of the page, so the line and the held shutter are seen before the draw holds the page. */
  paint(): Promise<void>;
  /** The draw of the photo, as it was. */
  draw(): Promise<T>;
  /** The file offered, the flash and the line that it is saved, as they were. */
  saved(shot: T): void;
}

/**
 * The shutter (decision (507), point 4). The photo is drawn inside the press and holds the page while it is (READ in
 * src/capture/api.ts, `photo`; MEASURED at 1440 by 900 at Medium on the software renderer: 89.8 s for Wide), so the
 * page says first that it is being made and paints that once: the line, one paint, the draw, then saved. From the
 * press to the end the shutter takes no second press (false is handed back for one), and it is free again when the
 * draw fails too: the failure goes on to whoever pressed, as before.
 */
export function createShutter<T>(taking: PhotoTaking<T>): () => Promise<boolean> {
  let held = false;
  return async () => {
    if (held) return false;
    held = true;
    taking.hold(true);
    try {
      taking.say();
      await taking.paint();
      taking.saved(await taking.draw());
      return true;
    } finally {
      held = false;
      taking.hold(false);
    }
  };
}
