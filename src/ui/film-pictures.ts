// The pictures of the interface in the film (src/ui/film.ts, `show`).
//
// The tiles and swatches of a step carry pictures (img.pic, src/ui/tiles.ts). A visitor's page loads them lazily:
// a picture is asked for when it comes near the window, is shown (class `in`) once its file has loaded whole, and
// is taken out of the page when its file fails; until then the drawn shape stands in its place. That is right for a
// visitor and wrong for a film frame: a frame taken in a fresh page before the pictures stand shows drawn shapes,
// and the same frame asked again shows pictures. (The check of the fiftieth cut: S07 at 1920 by 1080 gave one page
// on its first asking and another on the two after, the scene's picture alike.)
//
// So the film, and the film alone, asks for every picture in its markup at once and waits until each stands whole
// or has failed. The wait hears the pictures' own answers and keeps no time, but for one cap: a file that neither
// comes nor fails must not hold a sitting. A picture the cap has struck is not waited for again in that page.
//
// A picture must be drawn in the very frame that follows and not one later. So each picture is told to be decoded
// with the frame that draws it (the standard's `decoding`, set to `sync`): the frame waits for it, and the picture
// is decoded at the size at which it is drawn, as a visitor's page decodes it.
// It is NOT decoded apart from the drawing (the standard's `decode()`), as it was until the fifty-first cut. That
// left a decoding at the file's full size with the browser, and the frame that followed was drawn from it: sharper
// than the page draws the picture, and only until the browser let that decoding go. (The check of the fifty-first
// cut: S07 at 1920 by 1080 gave one page on its first asking and another a minute later, 24,447 dots apart, all of
// them in the 9 pictures, the markup alike to the byte.)
// Nothing here is called by a visitor's page (tests/ui-film-pictures.test.ts).

/** A picture as the wait needs it: an img of the page, or a made-up one in a test. */
export interface FilmPicture {
  /** `lazy` as the markup writes it; set to `eager` here, which asks for the file at once. */
  loading: string;
  /** False once the watcher has taken the picture out of the page: its file failed. */
  readonly isConnected: boolean;
  /** Holds `in` once the watcher has shown the picture: its file loaded whole. */
  readonly classList: { contains(name: string): boolean };
  /** `auto` unless the markup says otherwise; set to `sync` here: the frame that draws the picture decodes it. */
  decoding: string;
  getAttribute(name: string): string | null;
  addEventListener(type: 'load' | 'error', heard: () => void): void;
  removeEventListener(type: 'load' | 'error', heard: () => void): void;
}

/** The cap, in milliseconds: how long one frame waits at most for pictures that neither come nor fail. */
export const FILM_PICTURES_CAP_MS = 4000;

/**
 * What a wait tells: how many pictures were asked for at once, how many were waited for, and how many the cap
 * struck before their file had answered.
 */
export interface PicturesTold {
  asked: number;
  waited: number;
  late: number;
}

/** Calls `run` after `ms` milliseconds and gives back what calls it off. */
export type Later = (run: () => void, ms: number) => () => void;

const clock: Later = (run, ms) => {
  const id = setTimeout(run, ms);
  return () => clearTimeout(id);
};

/** A picture stands whole (shown) or has failed (taken out): the watcher of src/ui/tiles.ts has said so either way. */
export const pictureSettled = (p: FilmPicture): boolean => !p.isConnected || p.classList.contains('in');

/**
 * Asks for every one of `pictures` at once and resolves when each stands whole or has failed, or when the cap
 * strikes. The watcher hears a picture's answer on its way down to the picture, so by the time the answer is heard
 * here the picture is already shown or taken out. Every picture, a kept one too, is told to be decoded with the
 * frame that draws it; none is decoded here. `givenUp` holds the files the cap has struck in this page: they are
 * not waited for again, so a file that never answers costs one cap and not one cap a frame.
 */
export function picturesStand(pictures: readonly FilmPicture[], givenUp: Set<string> = new Set(), capMs: number = FILM_PICTURES_CAP_MS, later: Later = clock): Promise<PicturesTold> {
  let asked = 0;
  for (const p of pictures) {
    if (p.decoding !== 'sync') p.decoding = 'sync';
    if (p.loading === 'eager') continue;
    p.loading = 'eager';
    asked += 1;
  }
  const file = (p: FilmPicture): string => p.getAttribute('src') ?? '';
  const waits = pictures.filter((p) => !pictureSettled(p) && !givenUp.has(file(p)));
  if (waits.length === 0) return Promise.resolve({ asked, waited: 0, late: 0 });
  return new Promise((resolve) => {
    let over = false;
    let callOff: () => void = () => undefined;
    const done = (): boolean => waits.every(pictureSettled);
    const end = (): void => {
      if (over) return;
      over = true;
      callOff();
      for (const p of waits) {
        p.removeEventListener('load', heard);
        p.removeEventListener('error', heard);
      }
      const late = waits.filter((p) => !pictureSettled(p));
      for (const p of late) givenUp.add(file(p));
      resolve({ asked, waited: waits.length, late: late.length });
    };
    const heard = (): void => {
      if (done()) end();
    };
    for (const p of waits) {
      p.addEventListener('load', heard);
      p.addEventListener('error', heard);
    }
    callOff = later(end, capMs);
  });
}
