// Where the bar and the name tag of a chosen ornament go.
//
// The bar (Move, Duplicate, Remove) sits over the ornament and the tag under it. The corner controls lie above the
// bar, so a bar that would come under one of them could not be pressed: an ornament near the top of the tree on a
// phone had its Remove under the lights-out control. Only there the bar is turned: it goes under the ornament and
// the tag under the bar. Everywhere else both stay where they always were.
//
// A control may be taller than the turn is long: the zoom pill of a sheet stands upright at the right edge, three
// presses high, and a bar turned under an ornament beside it still had its Remove under the pill. Where the page
// says how much room there is (`room`), a bar that is covered both over and under the ornament is moved sideways,
// by as little as clears the control, and stays inside the room.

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
  /** The bar's middle: the ornament's, but where the bar was moved sideways to clear a control. */
  barX: number;
}

/** The gap between the ring and the bar, and between the ring or the bar and the tag, in rem. */
export const BAR_GAP_REM = 0.8;
export const TAG_GAP_REM = 0.55;
/**
 * How long after the sheet's height has changed the controls' boxes are read anew on every frame, in ms: the zoom
 * pill glides to its place over 0.22 s (src/ui/ui.css), and a box read on the way is not where it comes to stand.
 */
export const ABOVE_GLIDE_MS = 300;
/** How near a control the bar may come before it is turned, in rem: the touch field of a button reaches past the bar. */
export const CLEAR_REM = 0.25;

/**
 * `x`, `y` the middle of the ornament and `r` the ring's radius; `bar` the bar's size; `controls` the boxes of the
 * controls that lie above the bar, the ones not shown left out. `room` is the part of the window the bar may stand
 * in (on a sheet: the picture above the sheet); with none the bar is over the ornament or turned under it and is
 * never moved sideways, as the page always did.
 */
export function markerPlace(
  x: number,
  y: number,
  r: number,
  rem: number,
  bar: { width: number; height: number },
  controls: readonly Box[],
  room?: Box,
): MarkerPlace {
  const foot = y - r - BAR_GAP_REM * rem;
  const head = y + r + BAR_GAP_REM * rem;
  const clear = CLEAR_REM * rem;
  const half = bar.width / 2 + clear;
  // The bar with the touch field round it, its middle at `mid`: over the ornament, or turned under it.
  const span = (under: boolean): { top: number; bottom: number } => (under ? { top: head - clear, bottom: head + bar.height + clear } : { top: foot - bar.height - clear, bottom: foot + clear });
  const across = (c: Box, s: { top: number; bottom: number }): boolean => c.bottom > s.top && c.top < s.bottom;
  const covered = (mid: number, under: boolean): boolean => controls.some((c) => c.right > mid - half && c.left < mid + half && across(c, span(under)));
  const place = (mid: number, under: boolean): MarkerPlace =>
    under ? { under, barY: head, tagY: head + bar.height + TAG_GAP_REM * rem, barX: mid } : { under, barY: foot, tagY: y + r + TAG_GAP_REM * rem, barX: mid };
  if (!room) return place(x, covered(x, false));
  // A visitor's bar is whole in the room: its middle is the ornament's, kept from the room's sides.
  const x0 = room.right - room.left >= 2 * half ? Math.min(Math.max(x, room.left + half), room.right - half) : x;
  const fits = (mid: number, under: boolean): boolean =>
    !covered(mid, under) && mid - half >= room.left - 1e-9 && mid + half <= room.right + 1e-9 && span(under).top >= room.top && span(under).bottom <= room.bottom;
  if (fits(x0, false)) return place(x0, false);
  if (fits(x0, true)) return place(x0, true);
  // Covered both ways, or out of the room: beside each control that is in the way, the nearest place where the bar
  // is clear of them all. Over the ornament before under it where both are as near.
  let best: MarkerPlace | null = null;
  for (const under of [false, true]) {
    for (const c of controls) {
      if (!across(c, span(under))) continue;
      for (const mid of [c.left - half, c.right + half]) {
        if (fits(mid, under) && (best === null || Math.abs(mid - x0) < Math.abs(best.barX - x0) - 1e-9)) best = place(mid, under);
      }
    }
  }
  return best ?? place(x0, covered(x0, false));
}
