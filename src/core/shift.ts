// A lens shift, as on a view camera: the lens's picture is moved in the frame and nothing in it is turned or bent.
// The renderer draws each sample as a window cut from the lens's whole picture (three.js `setViewOffset`), which is
// how a sample is moved by part of a pixel. A shift moves the same window the other way: to put the point the lens
// looks straight at right of the frame's middle the window goes left, and to put it below the middle the window goes
// up. Used by the framing rule above a sheet (src/scenes/framing.ts), where the camera stays level and the tree
// stands in the upper part of the frame.

/**
 * A shift: the point the lens looks straight at stands this far right of the frame's middle (a share of its width)
 * and this far below it (a share of its height). [0, 0] is no shift.
 */
export type LensShift = readonly [number, number];

/**
 * The top left corner of a sample's window in the lens's picture, in pixels: the sample's own place in its pixel, and
 * the shift when there is one. With no shift it is the sampler's offset, number for number.
 */
export function viewOffset(width: number, height: number, jitter: readonly [number, number], shift?: LensShift): [number, number] {
  if (!shift) return [jitter[0], jitter[1]];
  return [jitter[0] - shift[0] * width, jitter[1] - shift[1] * height];
}
