// Where the bar and the name tag of a chosen ornament go.
//
// The bar (Move, Duplicate, Remove) sits over the ornament and the tag under it. The corner controls lie above the
// bar, so a bar that would come under one of them could not be pressed: an ornament near the top of the tree on a
// phone had its Remove under the lights-out control. Only there the bar is turned: it goes under the ornament and
// the tag under the bar. Everywhere else both stay where they always were.

/** A box of the window, in CSS pixels. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface MarkerPlace {
  /** True when the bar is turned: under the ornament, not over it. */
  under: boolean;
  /** The bar's foot when it is over the ornament, its head when it is under. */
  barY: number;
  /** The head of the tag. */
  tagY: number;
}

/** The gap between the ring and the bar, and between the ring or the bar and the tag, in rem. */
export const BAR_GAP_REM = 0.8;
export const TAG_GAP_REM = 0.55;
/** How near a control the bar may come before it is turned, in rem: the touch field of a button reaches past the bar. */
export const CLEAR_REM = 0.25;

/**
 * `x`, `y` the middle of the ornament and `r` the ring's radius; `bar` the bar's size; `controls` the boxes of the
 * controls that lie above the bar, the ones not shown left out.
 */
export function markerPlace(
  x: number,
  y: number,
  r: number,
  rem: number,
  bar: { width: number; height: number },
  controls: readonly Box[],
): MarkerPlace {
  const foot = y - r - BAR_GAP_REM * rem;
  const clear = CLEAR_REM * rem;
  const left = x - bar.width / 2 - clear;
  const right = x + bar.width / 2 + clear;
  const top = foot - bar.height - clear;
  const bottom = foot + clear;
  const covered = controls.some((c) => c.right > left && c.left < right && c.bottom > top && c.top < bottom);
  if (!covered) return { under: false, barY: foot, tagY: y + r + TAG_GAP_REM * rem };
  const head = y + r + BAR_GAP_REM * rem;
  return { under: true, barY: head, tagY: head + bar.height + TAG_GAP_REM * rem };
}
