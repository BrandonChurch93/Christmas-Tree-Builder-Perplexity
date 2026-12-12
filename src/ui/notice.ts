// The short line said once at the foot of the picture ("Link copied", "12 ornaments added"): how long it stands.
// Its time is counted from the frame that drew it, not from the press that asked for it. On a slow machine one frame
// of the scene can take longer than the whole time of the notice, and a clock started at the press would take the
// notice away before it was ever drawn. Nothing here touches the page: the clock is handed in.

/** How long a plain notice stands once it has been drawn, in milliseconds. */
export const NOTICE_MS = 3200;
/** How long a notice that shows a link to copy by hand stands once it has been drawn. */
export const NOTICE_LINK_MS = 12000;
/**
 * The frames that must have begun after the notice was put on the page before its time counts. The first begins
 * before the browser draws the notice; when the second begins, the notice has been drawn once.
 */
export const NOTICE_FRAMES = 2;

/** The page's own clock: the next frame and a wait in milliseconds, each with its way to be called off. */
export interface NoticeClock {
  frame(run: () => void): number;
  dropFrame(id: number): void;
  later(run: () => void, ms: number): number;
  dropLater(id: number): void;
}

/**
 * Waits until the notice has been drawn, lets it stand for its time, then calls `go` once. Returns the way to call
 * the whole wait off, for a notice that is replaced by the next one before it has gone.
 */
export function standThenGo(clock: NoticeClock, ms: number, go: () => void): () => void {
  let frame = 0;
  let timer = 0;
  let waitsOnFrame = false;
  let waitsOnTimer = false;
  let left = NOTICE_FRAMES;
  const next = (): void => {
    waitsOnFrame = false;
    left -= 1;
    if (left > 0) {
      waitsOnFrame = true;
      frame = clock.frame(next);
      return;
    }
    waitsOnTimer = true;
    timer = clock.later(() => {
      waitsOnTimer = false;
      go();
    }, ms);
  };
  waitsOnFrame = true;
  frame = clock.frame(next);
  return () => {
    if (waitsOnFrame) clock.dropFrame(frame);
    if (waitsOnTimer) clock.dropLater(timer);
    waitsOnFrame = false;
    waitsOnTimer = false;
  };
}
