// The sharp start's part of the page (row 157 of kit/REQUESTS.md; the rule is in src/scenes/levels.ts).
// Two small things, both pure of the scene: what the address says of the sharp start, and the watch that tells the
// page its window now lies on a screen of another pixel ratio.

/** The address word that asks a level named in the address at the sharp start, and its one value: start=sharp. */
export const START_WORD = 'start';
export const START_SHARP = 'sharp';

/**
 * Whether the live page starts sharp: at the screen's own pixel ratio up to `levels.sharpStartRatio`. With no level
 * named in the address it does. A level named in the address stays at its own ratio, as before row 157, unless
 * start=sharp stands beside it: that is for drawings and for the measure, and such a page has no meter either way.
 */
export function sharpFromAddress(search: string): boolean {
  const words = new URLSearchParams(search);
  return words.get('level') === null || words.get(START_WORD) === START_SHARP;
}

/** The little of a window the watch needs. */
export interface ScreenWindow {
  readonly devicePixelRatio: number;
  matchMedia(query: string): { addEventListener(type: 'change', heard: () => void): void; removeEventListener(type: 'change', heard: () => void): void };
}

/**
 * THE CANVAS FOLLOWS THE SCREEN (row 157, (h)). A window dragged to a screen of another pixel ratio with its size
 * unchanged gets no resize, so the page would go on drawing at the first screen's ratio. This watches the ratio
 * itself: a media query that holds at the ratio as it is now stops holding when the ratio changes; `changed` is
 * called, and the watch is set anew at the new ratio. Returns the call that ends the watch.
 */
export function followScreen(win: ScreenWindow, changed: () => void): () => void {
  let watched: ReturnType<ScreenWindow['matchMedia']> | null = null;
  let ended = false;
  const heard = (): void => {
    if (ended) return;
    arm();
    changed();
  };
  const arm = (): void => {
    watched?.removeEventListener('change', heard);
    watched = win.matchMedia(`(resolution: ${win.devicePixelRatio || 1}dppx)`);
    watched.addEventListener('change', heard);
  };
  arm();
  return () => {
    ended = true;
    watched?.removeEventListener('change', heard);
    watched = null;
  };
}
