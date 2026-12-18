// The sheet of a phone and of an upright tablet (decision (1185), A.4, Mend C): it stands no taller than what it holds
// needs and at most half the window; its grip takes it down to a low bar that keeps the row of steps, and up again;
// where it was left is remembered; the tree is framed in what is free above it at each height; the row of steps
// brings the chosen step into view and says at which edge more of it waits. The rules alone: the page's part is in
// src/ui/mount.ts and src/ui/ui.css.
import type { FreeArea } from './layout';

/** The name the sheet's place is kept under in the browser's own store. */
export const SHEET_KEY = 'ctb.sheet';
/** The most of the window's height a sheet takes, as a share (ui.css, the sheet's max-height, says the same). */
export const SHEET_MOST = 0.5;
/** How far down, in CSS pixels, the sheet's top must have moved before the tree is framed anew: a little more room does not move the tree. */
export const SHEET_FRAME_STEP = 8;

type Store = Pick<Storage, 'getItem' | 'setItem'>;

const storeOf = (): Store | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // A frame of another site, or a browser that keeps nothing: the sheet then opens raised on each visit.
    return null;
  }
};

/** Whether the sheet was left lowered on this browser. False where nothing can be remembered. */
export function sheetKeptDown(store: Store | null = storeOf()): boolean {
  try {
    return store?.getItem(SHEET_KEY) === 'down';
  } catch {
    return false;
  }
}

/** Remembers where the sheet was left, for the next step, the next turn of the phone and the next visit. */
export function keepSheet(down: boolean, store: Store | null = storeOf()): void {
  try {
    store?.setItem(SHEET_KEY, down ? 'down' : 'up');
  } catch {
    /* nothing is kept, and that is no fault */
  }
}

/**
 * What the sheet leaves free to the tree with its top edge at `top` CSS pixels in a window `height` high: the
 * layout's own free area with its foot at the sheet's top. A top that is no number, or a window with no height,
 * leaves the layout's own area; the foot never rises above the area's top, nor falls under the window.
 */
export function sheetFree(base: FreeArea, top: number, height: number): FreeArea {
  if (!Number.isFinite(top) || !Number.isFinite(height) || height <= 0) return base;
  const bottom = Math.min(1, Math.max(base.top, top / height));
  return { ...base, bottom };
}

/**
 * Whether a sheet whose top went from `was` to `now` (CSS pixels; null: not told yet) has moved enough to frame the
 * tree anew. A top that rose by a pixel or more always has: the sheet then stands over what was free, and the tree
 * must stay whole above it. A top that fell by less than SHEET_FRAME_STEP has not: the tree is whole as it stands.
 */
export function sheetMoved(was: number | null, now: number): boolean {
  if (!Number.isFinite(now)) return false;
  return was === null || !Number.isFinite(was) || was - now >= 1 || now - was >= SHEET_FRAME_STEP;
}

/**
 * Where the row of steps is scrolled to so that the chosen step stands in its middle, as far as the row's ends
 * allow: the step's left edge and width within the row, the row's own width and the width of all it holds.
 */
export function railAim(left: number, width: number, clientWidth: number, scrollWidth: number): number {
  if (![left, width, clientWidth, scrollWidth].every(Number.isFinite)) return 0;
  const most = Math.max(0, scrollWidth - clientWidth);
  return Math.min(most, Math.max(0, left + width / 2 - clientWidth / 2));
}

/** At which edges of the row of steps more of it waits: the row fades there. A share of a pixel is no more. */
export function railEdges(scrollLeft: number, clientWidth: number, scrollWidth: number): { left: boolean; right: boolean } {
  if (![scrollLeft, clientWidth, scrollWidth].every(Number.isFinite)) return { left: false, right: false };
  return { left: scrollLeft > 1, right: scrollLeft + clientWidth < scrollWidth - 1 };
}
