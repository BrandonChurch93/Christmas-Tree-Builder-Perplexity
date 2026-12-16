// The slot for a picture of the real ornament on a design tile or a finish swatch of the Ornaments step. A list
// (src/ui/tiles-list.ts) names the pictures that exist. Where it names one for what a tile shows, the picture is laid
// over the drawn shape; where it names none, the markup carries nothing and the drawn shape stands as before.
//
// The picture is never asked for before the step is opened: its <img> is in the step's markup only, and the browser
// holds back those out of view (loading="lazy"). It is not seen until its file stands whole, and a file that fails
// is taken away again, so a slow or a broken fetch shows the drawn shape and never an empty tile (src/ui/ui.css,
// img.pic; `watchPictures` below).
import type { GarlandRow, LookRow, RampGrey, RampRow, RampRule, TileRow, TintRow, TintRule, WaistRow } from './tiles-list';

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

/** The share of a picture under its waist, in hundredths of a per cent: what the cap's showing is cut away by, from the foot. */
export const capUnder = (waist: number, px: number): number => Math.round((1 - waist / px) * 10000) / 100;

/**
 * The markup of the picture for what a tile shows: '' when the list names none. It stands before the drawn shape
 * in the markup and over it on the page. With a tint the picture is turned; with a tint and a waist (a whole row of
 * the picture, over 0 and under its side) the same file stands once more after it, as drawn and shown above the
 * waist alone, so the cap keeps its own colour over the turned body. With no tint the waist does nothing.
 */
export function tilePicture(rows: readonly TileRow[], ask: TileAsk, tint = '', waist = 0): string {
  const r = rows.length ? tileRow(rows, ask) : null;
  if (!r) return '';
  const img = (style: string): string => `<img class="pic" src="${TILE_FOLDER}${r.file}" alt="" width="${r.px}" height="${r.px}" loading="lazy" draggable="false"${style}>`;
  if (!TINT_ID.test(tint)) return img('');
  const cap = Number.isInteger(waist) && waist > 0 && waist < r.px ? img(` style="clip-path:inset(0 0 ${capUnder(waist, r.px)}% 0)"`) : '';
  return img(` style="filter:url(#${tint})"`) + cap;
}

/**
 * The markup of the picture of a garland on its tile of the Garland step: '' when the list names none for it. It
 * stands before the drawn string in the markup and over it on the page.
 */
export function garlandPicture(rows: readonly GarlandRow[], garland: string): string {
  const r = rows.length ? rows.find((x) => x.garland === garland && TILE_FILE.test(x.file)) : undefined;
  return r ? `<img class="pic" src="${TILE_FOLDER}${r.file}" alt="" width="${r.px}" height="${r.px}" loading="lazy" draggable="false">` : '';
}

// THE TINT (src/ui/tiles-list.ts). A design's picture answers for every colour and was drawn in one. Where the
// brush names another, the page multiplies the picture's red, green and blue by three numbers, so the tile shows
// the design in the brush's colour. Nothing is drawn anew and no second file is asked for.

/** The measured rows and the fitted rules, with the colour the rows are told against and that colour's own number. */
export interface Tints {
  readonly rows: readonly TintRow[];
  readonly rules: readonly TintRule[];
  readonly over: string;
  /** Where each picture's cap ends (src/ui/tiles-list.ts, TILE_WAISTS). Not given: every turned picture is turned whole. */
  readonly waists?: readonly WaistRow[];
}

/** The waist of a picture's file by the rows given: 0 where none names it. */
export const waistOf = (tints: Tints, row: TileRow): number => tints.waists?.find((w) => w.file === row.file)?.waist ?? 0;

export type Gains = readonly [number, number, number];

/** A tint's name in the markup: `tint`, then a count. Nothing else of a caller's words goes into a style; the cap's cut is a number the page works out. */
export const TINT_ID = /^tint-[0-9]+$/;
/** A picture is turned only where it is light: the least of its own colour's three numbers is this or over. */
export const TINT_LIGHT = 0.7;
/** A gain is never over this: a channel that the picture hardly holds is not raised out of its grain. */
export const TINT_MOST = 1.5;

const HEX6 = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;
const channels = (hex: string): Gains | null => {
  const m = HEX6.exec(hex);
  return m ? [parseInt(m[1]!, 16) / 255, parseInt(m[2]!, 16) / 255, parseInt(m[3]!, 16) / 255] : null;
};

/**
 * The three numbers of a finish in a colour: 1, 1, 1 for the colour the rows are told against; the measured row for
 * a colour the list names; else the finish's rule from the colour's own number (`hex` of the colour, `overHex` of
 * the colour the rows are told against). Null where neither is known.
 */
export function tintOf(tints: Tints, finish: string, colour: string, hex: string, overHex: string): Gains | null {
  if (colour === tints.over) return [1, 1, 1];
  const row = tints.rows.find((r) => r.finish === finish && r.colour === colour);
  if (row) return row.by;
  const rule = tints.rules.find((r) => r.finish === finish);
  const c = channels(hex);
  const o = channels(overHex);
  if (!rule || !c || !o) return null;
  const most = Math.max(c[0], c[1], c[2]);
  const depth = Math.pow(most / Math.max(o[0], o[1], o[2], 1e-6), rule.q);
  const one = (v: number): number => Math.min(1, Math.pow(most > 0 ? v / most : 1, rule.p) * depth);
  return [one(c[0]), one(c[1]), one(c[2])];
}

/**
 * What a design's picture is multiplied by so that it shows the colour asked, or null where it is left as drawn:
 * a row that names its colour is that colour's own picture; a picture drawn in the colour asked needs nothing; a
 * dark picture (TINT_LIGHT) is not turned, for a multiply cannot give back the light it never held; and with no
 * numbers for the picture's finish nothing is known. `hexOf` gives a colour's number by its name or as it stands.
 */
export function tileGains(tints: Tints, row: TileRow, colour: string, hexOf: (colour: string) => string): Gains | null {
  if (row.colour !== '' || row.design === '') return null;
  const at = row.drawn.indexOf(', ');
  if (at < 0) return null;
  const [finish, drawn] = [row.drawn.slice(0, at), row.drawn.slice(at + 2)];
  if (drawn === colour) return null;
  const overHex = hexOf(tints.over);
  const base = tintOf(tints, finish, drawn, hexOf(drawn), overHex);
  const want = tintOf(tints, finish, colour, hexOf(colour), overHex);
  if (!base || !want || Math.min(base[0], base[1], base[2]) < TINT_LIGHT) return null;
  const gain = (i: 0 | 1 | 2): number => Math.round(Math.min(TINT_MOST, want[i] / base[i]) * 1000) / 1000;
  const gains: Gains = [gain(0), gain(1), gain(2)];
  return gains.every((g) => Math.abs(g - 1) < 0.005) ? null : gains;
}

/**
 * The markup that holds the tints of a step: one filter for each, named as TINT_ID has it, in a picture of no size.
 * '' for none. The multiply is done in the picture's own numbers (sRGB), as the rows were measured.
 */
export function tintFilters(list: readonly Gains[]): string {
  if (!list.length) return '';
  const one = (g: Gains, i: number): string =>
    `<filter id="tint-${i}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values="${g[0]} 0 0 0 0 0 ${g[1]} 0 0 0 0 0 ${g[2]} 0 0 0 0 0 1 0"/></filter>`;
  return `<svg class="tints" width="0" height="0" aria-hidden="true" focusable="false">${list.map(one).join('')}</svg>`;
}

/**
 * THE RAMP, a trial beside the tint (src/ui/tiles-list.ts, RAMP_ON, off). The numbers of it: the three colours of
 * every swatch, the three greys of every design's picture, the rule of each finish for a colour with no swatch,
 * and the waists the caps are kept by.
 */
export interface Ramps {
  readonly rows: readonly RampRow[];
  readonly greys: readonly RampGrey[];
  readonly rules: readonly RampRule[];
  readonly waists?: readonly WaistRow[];
}

/** One ramp: the three greys of a picture, of 1, and the colour each is given, in levels of 255. */
export interface Ramp {
  readonly at: RampGrey['at'];
  readonly stops: RampRow['stops'];
}

/** A ramp's name in the markup is a tint's (TINT_ID); its count starts here, so that no tint of a step bears it. */
export const RAMP_FIRST = 100;
/** How many values a channel's table holds: the greys of 0 to 1 in equal steps. */
export const RAMP_STEPS = 17;
/** Under the dark stop a grey of 0 keeps this share of the dark's colour; over the light, a grey of 1 goes this share of the way to white. */
export const RAMP_ENDS = [0.25, 0.75] as const;

/**
 * The three colours of a finish in a colour: the measured row where the list names the colour; else the finish's
 * rule from the colour's own number (`hex`), a times the colour and b times white at each stop. Null where neither
 * is known.
 */
export function rampStops(ramps: Ramps, finish: string, colour: string, hex: string): Ramp['stops'] | null {
  const row = ramps.rows.find((r) => r.finish === finish && r.colour === colour);
  if (row) return row.stops;
  const rule = ramps.rules.find((r) => r.finish === finish);
  const c = channels(hex);
  if (!rule || !c) return null;
  const stop = (s: 0 | 1 | 2): [number, number, number] => {
    const one = (v: number): number => Math.round(Math.min(255, Math.max(0, rule.a[s] * v * 255 + rule.b[s] * 255)));
    return [one(c[0]), one(c[1]), one(c[2])];
  };
  return [stop(0), stop(1), stop(2)];
}

/**
 * The ramp a design's picture is given so that it shows the finish and the colour asked, or null where it is left
 * as drawn: a row that names its colour is that colour's own picture; a picture drawn in the finish and the colour
 * asked needs nothing; and with no greys for the picture's file, or no colours for what is asked, nothing is known.
 * A dark picture is ramped as a light one is: none of its own colour is kept.
 */
export function tileRamp(ramps: Ramps, row: TileRow, finish: string, colour: string, hexOf: (colour: string) => string): Ramp | null {
  if (row.colour !== '' || row.design === '' || row.drawn === `${finish}, ${colour}`) return null;
  const grey = ramps.greys.find((g) => g.file === row.file);
  const stops = rampStops(ramps, finish, colour, hexOf(colour));
  if (!grey || !stops || !(grey.at[0] > 0 && grey.at[0] < grey.at[1] && grey.at[1] < grey.at[2] && grey.at[2] < 1)) return null;
  return { at: grey.at, stops };
}

/** A ramp's table for one channel (0 red, 1 green, 2 blue): RAMP_STEPS values of 1, to three places, in straight lines between the stops. */
export function rampTable(ramp: Ramp, channel: 0 | 1 | 2): number[] {
  const [dark, mid, light] = [ramp.stops[0][channel], ramp.stops[1][channel], ramp.stops[2][channel]];
  const xs = [0, ramp.at[0], ramp.at[1], ramp.at[2], 1];
  const ys = [dark * RAMP_ENDS[0], dark, mid, light, light + (255 - light) * RAMP_ENDS[1]];
  const out: number[] = [];
  for (let i = 0; i < RAMP_STEPS; i++) {
    const g = i / (RAMP_STEPS - 1);
    let k = 0;
    while (k < 3 && g > xs[k + 1]!) k++;
    const t = (g - xs[k]!) / (xs[k + 1]! - xs[k]!);
    out.push(Math.round(((ys[k]! + (ys[k + 1]! - ys[k]!) * t) / 255) * 1000) / 1000);
  }
  return out;
}

/** The same two ramps: the same greys and the same colours. */
export const sameRamp = (a: Ramp, b: Ramp): boolean => a.at.join() === b.at.join() && a.stops.join() === b.stops.join();

/**
 * The markup that holds the ramps of a step: one filter for each, named as a tint is and counted from `first`, in a
 * picture of no size. '' for none. A filter makes the picture grey (0.2126 red, 0.7152 green, 0.0722 blue, on the
 * picture's own numbers), then gives each grey its colour by the three tables.
 */
export function rampFilters(list: readonly Ramp[], first = RAMP_FIRST): string {
  if (!list.length) return '';
  const grey = '0.2126 0.7152 0.0722 0 0';
  const one = (r: Ramp, i: number): string =>
    `<filter id="tint-${first + i}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values="${grey} ${grey} ${grey} 0 0 0 1 0"/><feComponentTransfer>` +
    (['R', 'G', 'B'] as const).map((n, c) => `<feFunc${n} type="table" tableValues="${rampTable(r, c as 0 | 1 | 2).join(' ')}"/>`).join('') +
    '</feComponentTransfer></filter>';
  return `<svg class="tints" width="0" height="0" aria-hidden="true" focusable="false">${list.map(one).join('')}</svg>`;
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
        else if (kept && kept !== img && !kept.isConnected) {
          // The kept picture takes the style the markup now gives its file (a tint, or none): the colour may have changed.
          const style = img.getAttribute('style');
          if (style === null) kept.removeAttribute('style');
          else kept.setAttribute('style', style);
          img.replaceWith(kept);
        }
      }
    },
    stop(): void {
      root.removeEventListener('load', onLoad, true);
      root.removeEventListener('error', onError, true);
    },
  };
}
