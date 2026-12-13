// The pictures of the real ornaments that stand on the tiles and the finish swatches of the Ornaments step.
// This file is written by tools/ui-tiles.mjs from the files in public/assets/tiles/ and is not edited by hand.
// It is compiled into the page, so the page never fetches a list. While it is empty every tile and every swatch
// keeps its drawn shape (src/ui/ornament-art.ts) and the step's markup is as it was before the pictures.

/** One picture: what it answers for, the look it was drawn in, and its file. */
export interface TileRow {
  /** The design's name as the catalogue has it; '' is the plain ball of a finish swatch. */
  readonly design: string;
  /** The finish the row answers for, as the catalogue names it; '' answers for every finish. */
  readonly finish: string;
  /** The colour the row answers for, by a catalogue colour's name; '' answers for every colour. */
  readonly colour: string;
  /** The look the picture was drawn in, as the ornaments' unit said it (finish, then colour). */
  readonly drawn: string;
  /** The file's name inside public/assets/tiles/: the words, eight hex of the file's own hash, .webp. */
  readonly file: string;
  /** The picture's side in pixels: it is square. */
  readonly px: number;
  /** The file's size in bytes. */
  readonly bytes: number;
}

export const TILES: readonly TileRow[] = [];

/** One picture of a look on its tile of the Themes step: the tree as the page itself draws it in that look. */
export interface LookRow {
  /** The look's id as the catalogue has it (catalogue.themes). */
  readonly look: string;
  /** The file's name inside public/assets/tiles/: `look`, the id, eight hex of the file's own hash, .webp. */
  readonly file: string;
  /** The picture's width and height in pixels: it stands upright, and the tile cuts it to its own shape. */
  readonly width: number;
  readonly height: number;
  /** The file's size in bytes. */
  readonly bytes: number;
}

/** A look with no row keeps its drawn tree (src/ui/art.ts). A row is written only for a look whose units are all real. */
export const LOOK_TILES: readonly LookRow[] = [];
