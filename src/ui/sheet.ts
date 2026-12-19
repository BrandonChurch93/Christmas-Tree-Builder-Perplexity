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

/** A step of the row that slides, and the row's own padding at each end, in rem (ui.css, [data-low] #rail). */
export const RAIL_STEP_REM = 4.4;
export const RAIL_PAD_REM = 0.25;
/** So much of the first hidden step, as a share of its width, tells a visitor that the row goes on: its sign is in sight. */
export const RAIL_PEEK_LEAST = 0.35;
/**
 * A step that shows by more than this share of its width reads as whole: neither its sign nor its name is cut (the
 * sign stands in the middle third of a step, the shortest name, Base, in its middle 0.42).
 */
export const RAIL_WHOLE_FROM = 0.65;
/** So much of the first hidden step is shown where the rule acts. */
export const RAIL_PEEK = 0.5;
/** The narrowest and the widest a step is made, as shares of its own width: narrower, the longest name meets its neighbour. */
export const RAIL_STEP_LEAST = 0.88;
export const RAIL_STEP_MOST = 1.25;

/**
 * THE ROW OF STEPS NEVER ENDS AT A STEP'S EDGE (ruling (1694), 2). MEASURED at 844 by 390 by finger (hold jA,
 * 4c4ed88b): the row showed 313 of its 377 px, five steps whole, and 1.53 px of the sixth, Room; the fade at the
 * row's edge fell on the fifth, and nothing told that a sixth waits. Where the row holds all its steps whole the
 * answer is null and nothing is changed. Where a step is hidden and the row would end within a step's edge (the
 * first hidden step shows by less than RAIL_PEEK_LEAST, or the last shown one is cut by so little that it reads
 * whole), the answer is the width, in px, each step is given so that the first hidden step shows by RAIL_PEEK of
 * itself: a little narrower where the names still stand apart, else a little wider. A row that overflows by less
 * than its steps can give is made to hold them all. Null too where a cut step tells already, or no width will do.
 * `clientWidth` is the row's own, its padding in it; `pad` its padding at one end; `step` a step's width as drawn.
 */
export function railPeek(clientWidth: number, pad: number, step: number, steps: number): number | null {
  if (![clientWidth, pad, step, steps].every(Number.isFinite) || clientWidth <= 0 || pad < 0 || step <= 0 || steps < 1) return null;
  // Every step stands whole: the row stays as it is, to the pixel. Half a pixel is no hidden step.
  if (steps * step + 2 * pad <= clientWidth + 0.5) return null;
  const room = clientWidth - pad;
  if (room <= 0) return null;
  const whole = Math.floor(room / step + 1e-9);
  const piece = room / step - whole;
  if (piece >= RAIL_PEEK_LEAST && piece <= RAIL_WHOLE_FROM) return null;
  // The steps that read as whole now.
  const n = piece > RAIL_WHOLE_FROM ? whole + 1 : whole;
  const least = step * RAIL_STEP_LEAST;
  const most = step * RAIL_STEP_MOST;
  // They are all of them: a little narrower and the row holds every step, with nothing to slide.
  if (n >= steps) {
    const all = (clientWidth - 2 * pad) / steps;
    if (all >= least) return all;
  }
  const narrower = n < steps ? room / (n + RAIL_PEEK) : 0;
  if (narrower >= least) return narrower;
  const wider = n >= 2 ? room / (n - 1 + RAIL_PEEK) : 0;
  return wider > 0 && wider <= most ? wider : null;
}

/** At which edges of the row of steps more of it waits: the row fades there. A share of a pixel is no more. */
export function railEdges(scrollLeft: number, clientWidth: number, scrollWidth: number): { left: boolean; right: boolean } {
  if (![scrollLeft, clientWidth, scrollWidth].every(Number.isFinite)) return { left: false, right: false };
  return { left: scrollLeft > 1, right: scrollLeft + clientWidth < scrollWidth - 1 };
}
