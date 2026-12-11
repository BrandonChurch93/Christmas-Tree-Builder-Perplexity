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
