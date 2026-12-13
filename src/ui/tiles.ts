// The slot for a picture of the real ornament on a design tile or a finish swatch of the Ornaments step. A list
// (src/ui/tiles-list.ts) names the pictures that exist. Where it names one for what a tile shows, the picture is laid
// over the drawn shape; where it names none, the markup carries nothing and the drawn shape stands as before.
//
// The picture is never asked for before the step is opened: its <img> is in the step's markup only, and the browser
// holds back those out of view (loading="lazy"). It is not seen until its file stands whole, and a file that fails
// is taken away again, so a slow or a broken fetch shows the drawn shape and never an empty tile (src/ui/ui.css,
// img.pic; `watchPictures` below).
import type { LookRow, TileRow } from './tiles-list';

/** Where the files stand, from the page's own address (public/assets/tiles/). */
export const TILE_FOLDER = './assets/tiles/';
/** A file's name: small letters, digits and hyphens, eight hex of its hash, .webp. Nothing else goes into the markup. */
export const TILE_FILE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.[0-9a-f]{8}\.webp$/;
/** The side of a design tile's picture and of a finish swatch's, in pixels. */
export const TILE_PX = 256;
export const SWATCH_PX = 96;

/** What a tile or a swatch shows now: a design ('' for the plain ball of a swatch), a finish and a colour. */
export interface TileAsk {
  design: string;
  finish: string;
  colour: string;
}

/**
 * The row that answers for what a tile shows, or null. The design must be the row's own. Among the rows of that
 * design the most exact wins: one that names the finish and the colour, then one that names the colour, then one
 * that names the finish, then one that names neither. A row that names another finish or another colour never answers.
 */
export function tileRow(rows: readonly TileRow[], ask: TileAsk): TileRow | null {
  let best: TileRow | null = null;
  let rank = -1;
  for (const r of rows) {
    if (r.design !== ask.design || (r.finish !== '' && r.finish !== ask.finish) || (r.colour !== '' && r.colour !== ask.colour)) continue;
    if (!TILE_FILE.test(r.file)) continue;
    const exact = (r.colour !== '' ? 2 : 0) + (r.finish !== '' ? 1 : 0);
    if (exact > rank) {
      best = r;
      rank = exact;
    }
  }
  return best;
}

/**
 * The markup of the picture for what a tile shows: '' when the list names none. It stands before the drawn shape
 * in the markup and over it on the page.
 */
export function tilePicture(rows: readonly TileRow[], ask: TileAsk): string {
  const r = rows.length ? tileRow(rows, ask) : null;
  return r ? `<img class="pic" src="${TILE_FOLDER}${r.file}" alt="" width="${r.px}" height="${r.px}" loading="lazy" draggable="false">` : '';
}

/**
 * The markup of the picture of a look on its tile of the Themes step: '' when the list names none for that look.
 * It stands before the drawn tree in the markup and over it on the page, cut to the tile's shape by the style.
 */
export function lookPicture(rows: readonly LookRow[], look: string): string {
  const r = rows.length ? rows.find((x) => x.look === look && TILE_FILE.test(x.file)) : undefined;
  return r ? `<img class="pic" src="${TILE_FOLDER}${r.file}" alt="" width="${r.width}" height="${r.height}" loading="lazy" draggable="false">` : '';
}

/** The pictures of a part of the page, watched. */
export interface WatchedPictures {
  /** Call when the part's markup has been written again: a picture that has stood before is shown at once. */
  drawn(): void;
  /** Stops watching. */
  stop(): void;
}

/**
 * Watches the pictures inside `root`. A picture is shown (class `in`) once its file has loaded whole, and the drawn
 * shape under it is hidden then; a picture whose file fails is taken out, and is not asked for again in this visit.
 * The markup of a step is written again at every change. A picture that has stood whole is kept, and when the
 * markup names its file again the kept picture itself is put in the new one's place: it is shown in the same task,
 * with no frame of the drawn shape between and no second fetch, whatever the host says of caching.
 */
export function watchPictures(root: HTMLElement): WatchedPictures {
  const stood = new Map<string, HTMLImageElement>();
  const failed = new Set<string>();
  const picture = (e: Event): HTMLImageElement | null => {
    const t = e.target;
    return t instanceof HTMLImageElement && t.classList.contains('pic') ? t : null;
  };
  const onLoad = (e: Event): void => {
    const img = picture(e);
    if (!img) return;
    if (img.naturalWidth > 0) {
      stood.set(img.getAttribute('src') ?? '', img);
      img.classList.add('in');
    } else onFail(img);
  };
  const onFail = (img: HTMLImageElement): void => {
    failed.add(img.getAttribute('src') ?? '');
    img.remove();
  };
  const onError = (e: Event): void => {
    const img = picture(e);
    if (img) onFail(img);
  };
  // load and error do not rise from an image to what holds it; they are heard on the way down.
  root.addEventListener('load', onLoad, true);
  root.addEventListener('error', onError, true);
  return {
    drawn(): void {
      for (const img of Array.from(root.querySelectorAll<HTMLImageElement>('img.pic'))) {
        const src = img.getAttribute('src') ?? '';
        const kept = stood.get(src);
        if (failed.has(src)) img.remove();
        // The kept picture goes where the markup names its file. One file named twice: the second waits for its own load.
        else if (kept && kept !== img && !kept.isConnected) img.replaceWith(kept);
      }
    },
    stop(): void {
      root.removeEventListener('load', onLoad, true);
      root.removeEventListener('error', onError, true);
    },
  };
}
