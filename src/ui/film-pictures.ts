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
// A picture that has loaded is then decoded (the standard's `decode`), so that it is drawn in the very frame that
// follows and not one later. The decoding stands under the same cap; where it has once not answered under the cap
// no decoding is asked again in that page, and the wait for the files goes on as before.
// Nothing here is called by a visitor's page (tests/ui-film-pictures.test.ts).

/** A picture as the wait needs it: an img of the page, or a made-up one in a test. */
export interface FilmPicture {
  /** `lazy` as the markup writes it; set to `eager` here, which asks for the file at once. */
  loading: string;
  /** False once the watcher has taken the picture out of the page: its file failed. */
  readonly isConnected: boolean;
  /** Holds `in` once the watcher has shown the picture: its file loaded whole. */
  readonly classList: { contains(name: string): boolean };
  getAttribute(name: string): string | null;
  /** The standard's decode: answers when the picture can be drawn at once, or refuses. A made-up picture may have none. */
  decode?(): Promise<void>;
  addEventListener(type: 'load' | 'error', heard: () => void): void;
  removeEventListener(type: 'load' | 'error', heard: () => void): void;
}

/** The cap, in milliseconds: how long one frame waits at most for pictures that neither come nor fail. */
export const FILM_PICTURES_CAP_MS = 4000;

/** The word kept in `givenUp` once a decoding has not answered under the cap. No file bears this name. */
export const DECODE_GIVEN_UP = '(decode)';

/**
 * What a wait tells: how many pictures were asked for at once, how many were waited for, how many the cap struck
 * before their file had answered, and how many it struck loaded but not yet decoded.
 */
export interface PicturesTold {
  asked: number;
  waited: number;
  late: number;
  undecoded: number;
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
 * here the picture is already shown or taken out, and a shown one is then decoded. `givenUp` holds the files the
 * cap has struck in this page: they are not waited for again, so a file that never answers costs one cap and not
 * one cap a frame; and it holds DECODE_GIVEN_UP once a decoding has not answered, for the same reason.
 */
export function picturesStand(pictures: readonly FilmPicture[], givenUp: Set<string> = new Set(), capMs: number = FILM_PICTURES_CAP_MS, later: Later = clock): Promise<PicturesTold> {
  let asked = 0;
  for (const p of pictures) {
    if (p.loading === 'eager') continue;
    p.loading = 'eager';
    asked += 1;
  }
  const file = (p: FilmPicture): string => p.getAttribute('src') ?? '';
  const waits = pictures.filter((p) => !pictureSettled(p) && !givenUp.has(file(p)));
  if (waits.length === 0) return Promise.resolve({ asked, waited: 0, late: 0, undecoded: 0 });
  return new Promise((resolve) => {
    let over = false;
    let callOff: () => void = () => undefined;
    // The pictures whose decoding was asked, each once, and those of them that have not answered yet.
    const decoding = new Set<FilmPicture>();
    const undecoded = new Set<FilmPicture>();
    const done = (): boolean => waits.every(pictureSettled) && undecoded.size === 0;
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
      if (undecoded.size > 0) givenUp.add(DECODE_GIVEN_UP);
      resolve({ asked, waited: waits.length, late: late.length, undecoded: undecoded.size });
    };
    const heard = (): void => {
      if (!givenUp.has(DECODE_GIVEN_UP)) {
        for (const p of waits) {
          if (decoding.has(p) || !p.decode || !p.isConnected || !p.classList.contains('in')) continue;
          decoding.add(p);
          undecoded.add(p);
          // Decoded or refused, it is an answer: a picture that cannot be decoded is drawn as the page draws it.
          const answered = (): void => {
            undecoded.delete(p);
            if (done()) end();
          };
          void p.decode().then(answered, answered);
        }
      }
      if (done()) end();
    };
    for (const p of waits) {
      p.addEventListener('load', heard);
      p.addEventListener('error', heard);
    }
    callOff = later(end, capMs);
  });
}
