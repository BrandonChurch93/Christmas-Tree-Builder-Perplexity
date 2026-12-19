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

/**
 * How long a notice that still does not read drawn when its time is up is waited for, in milliseconds, counted from
 * the end of that time by the clock's wait and not by frames: a page that draws no further frame is not left with it.
 */
export const NOTICE_WAIT_MS = 15000;

/** The page's own clock: the next frame and a wait in milliseconds, each with its way to be called off. */
export interface NoticeClock {
  frame(run: () => void): number;
  dropFrame(id: number): void;
  later(run: () => void, ms: number): number;
  dropLater(id: number): void;
  /**
   * Whether the notice reads drawn now: the page's answer from the notice's own opacity. Asked when the notice's time
   * is up, and not before. Left out: the notice is taken as drawn, and all goes as it did before this was asked.
   */
  drawn?(): boolean;
}

/**
 * Waits until the notice has been drawn, lets it stand for its time, then calls `go` once. Returns the way to call
 * the whole wait off, for a notice that is replaced by the next one before it has gone.
 *
 * Two frames do not prove that a notice was seen: a browser that is behind may hold the notice's fade back until long
 * after them, and the time then runs out on a notice nobody saw. So when the time is up the clock is asked whether the
 * notice reads drawn. Yes, as on any machine that keeps up: it goes in that very call, as before. No: it stays, is
 * asked again at each frame, and stands its whole time from the frame at which it first reads drawn; NOTICE_WAIT_MS
 * after the end of its first time it goes whether drawn or not.
 */
export function standThenGo(clock: NoticeClock, ms: number, go: () => void): () => void {
  let frame = 0;
  let timer = 0;
  let bound = 0;
  let waitsOnFrame = false;
  let waitsOnTimer = false;
  let waitsOnBound = false;
  let left = NOTICE_FRAMES;
  const off = (): void => {
    if (waitsOnFrame) clock.dropFrame(frame);
    if (waitsOnTimer) clock.dropLater(timer);
    if (waitsOnBound) clock.dropLater(bound);
    waitsOnFrame = false;
    waitsOnTimer = false;
    waitsOnBound = false;
  };
  /** The notice did not read drawn when its time was up: asked again at each frame, until the bound. */
  const ask = (): void => {
    waitsOnFrame = false;
    if (!clock.drawn?.()) {
      waitsOnFrame = true;
      frame = clock.frame(ask);
      return;
    }
    // Drawn at last: the bound is called off, and the notice stands its whole time from this frame.
    if (waitsOnBound) clock.dropLater(bound);
    waitsOnBound = false;
    waitsOnTimer = true;
    timer = clock.later(() => {
      waitsOnTimer = false;
      go();
    }, ms);
  };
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
      if (!clock.drawn || clock.drawn()) {
        go();
        return;
      }
      waitsOnBound = true;
      bound = clock.later(() => {
        waitsOnBound = false;
        off();
        go();
      }, NOTICE_WAIT_MS);
      waitsOnFrame = true;
      frame = clock.frame(ask);
    }, ms);
  };
  waitsOnFrame = true;
  frame = clock.frame(next);
  return off;
}
