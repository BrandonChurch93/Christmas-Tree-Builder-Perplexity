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

// THE SECOND TAKING. Each file is taken from the door twice and entered when the two are the same to the byte
// (tools/ui-tiles.mjs --enter). The 39 files named below are entered on one taking and their second is owed
// (the lead's DECISION (258), Dec 14); the other 7 of the 46 were taken twice to the same bytes.
// owed: ball-mirror-burgundy.be5b29a1.webp
// owed: ball-mirror-gold.7f743bb2.webp
// owed: ball-mirror-champagne.2a820f40.webp
// owed: ball-mirror-silver.cef53437.webp
// owed: ball-mirror-pearl.6068d345.webp
// owed: ball-mirror-forest.3237f5dc.webp
// owed: ball-mirror-navy.aa47148d.webp
// owed: ball-mirror-ice-blue.4a03e5c7.webp
// owed: ball-mirror-blush.5325da73.webp
// owed: ball-satin-burgundy.a794593b.webp
// owed: ball-satin-gold.86b8f618.webp
// owed: ball-satin-champagne.696e645f.webp
// owed: ball-satin-silver.c212bdbf.webp
// owed: ball-satin-pearl.12eb1c98.webp
// owed: ball-satin-forest.8b317709.webp
// owed: ball-satin-navy.87e5200a.webp
// owed: ball-satin-ice-blue.7768bd54.webp
// owed: ball-satin-blush.727eac29.webp
// owed: ball-glitter-burgundy.7d2eb8e6.webp
// owed: ball-glitter-gold.beca52df.webp
// owed: ball-glitter-champagne.1f052f4d.webp
// owed: ball-glitter-silver.da799620.webp
// owed: ball-glitter-pearl.a1c0f707.webp
// owed: ball-glitter-forest.eeedd147.webp
// owed: ball-glitter-navy.004ef508.webp
// owed: ball-glitter-ice-blue.a31facb7.webp
// owed: ball-glitter-blush.18606222.webp
// owed: ball-mercury-burgundy.f6a17f85.webp
// owed: ball-mercury-gold.77741872.webp
// owed: ball-mercury-champagne.de947dc4.webp
// owed: ball-mercury-silver.07d04984.webp
// owed: ball-mercury-pearl.40dfa130.webp
// owed: ball-mercury-forest.23731468.webp
// owed: ball-mercury-navy.5c1407ba.webp
// owed: ball-mercury-ice-blue.b7ed9954.webp
// owed: ball-mercury-blush.2962bd5b.webp
// owed: matte.105292ca.webp
// owed: quilted.2f9faccb.webp
// owed: teardrop.894d36cb.webp
export const TILES: readonly TileRow[] = [
  { design: '', finish: 'Mirror', colour: 'Red', drawn: 'Mirror, Red', file: 'ball-mirror-red.e7ce6305.webp', px: 96, bytes: 2764 },
  { design: '', finish: 'Mirror', colour: 'Burgundy', drawn: 'Mirror, Burgundy', file: 'ball-mirror-burgundy.be5b29a1.webp', px: 96, bytes: 2762 },
  { design: '', finish: 'Mirror', colour: 'Gold', drawn: 'Mirror, Gold', file: 'ball-mirror-gold.7f743bb2.webp', px: 96, bytes: 2890 },
  { design: '', finish: 'Mirror', colour: 'Champagne', drawn: 'Mirror, Champagne', file: 'ball-mirror-champagne.2a820f40.webp', px: 96, bytes: 2898 },
  { design: '', finish: 'Mirror', colour: 'Silver', drawn: 'Mirror, Silver', file: 'ball-mirror-silver.cef53437.webp', px: 96, bytes: 2770 },
  { design: '', finish: 'Mirror', colour: 'Pearl', drawn: 'Mirror, Pearl', file: 'ball-mirror-pearl.6068d345.webp', px: 96, bytes: 2862 },
  { design: '', finish: 'Mirror', colour: 'Forest', drawn: 'Mirror, Forest', file: 'ball-mirror-forest.3237f5dc.webp', px: 96, bytes: 2890 },
  { design: '', finish: 'Mirror', colour: 'Navy', drawn: 'Mirror, Navy', file: 'ball-mirror-navy.aa47148d.webp', px: 96, bytes: 2754 },
  { design: '', finish: 'Mirror', colour: 'Ice Blue', drawn: 'Mirror, Ice Blue', file: 'ball-mirror-ice-blue.4a03e5c7.webp', px: 96, bytes: 2760 },
  { design: '', finish: 'Mirror', colour: 'Blush', drawn: 'Mirror, Blush', file: 'ball-mirror-blush.5325da73.webp', px: 96, bytes: 2830 },
  { design: '', finish: 'Satin', colour: 'Red', drawn: 'Satin, Red', file: 'ball-satin-red.39bb62fd.webp', px: 96, bytes: 2782 },
  { design: '', finish: 'Satin', colour: 'Burgundy', drawn: 'Satin, Burgundy', file: 'ball-satin-burgundy.a794593b.webp', px: 96, bytes: 2794 },
  { design: '', finish: 'Satin', colour: 'Gold', drawn: 'Satin, Gold', file: 'ball-satin-gold.86b8f618.webp', px: 96, bytes: 2988 },
  { design: '', finish: 'Satin', colour: 'Champagne', drawn: 'Satin, Champagne', file: 'ball-satin-champagne.696e645f.webp', px: 96, bytes: 3012 },
  { design: '', finish: 'Satin', colour: 'Silver', drawn: 'Satin, Silver', file: 'ball-satin-silver.c212bdbf.webp', px: 96, bytes: 2824 },
  { design: '', finish: 'Satin', colour: 'Pearl', drawn: 'Satin, Pearl', file: 'ball-satin-pearl.12eb1c98.webp', px: 96, bytes: 2908 },
  { design: '', finish: 'Satin', colour: 'Forest', drawn: 'Satin, Forest', file: 'ball-satin-forest.8b317709.webp', px: 96, bytes: 2938 },
  { design: '', finish: 'Satin', colour: 'Navy', drawn: 'Satin, Navy', file: 'ball-satin-navy.87e5200a.webp', px: 96, bytes: 2782 },
  { design: '', finish: 'Satin', colour: 'Ice Blue', drawn: 'Satin, Ice Blue', file: 'ball-satin-ice-blue.7768bd54.webp', px: 96, bytes: 2890 },
  { design: '', finish: 'Satin', colour: 'Blush', drawn: 'Satin, Blush', file: 'ball-satin-blush.727eac29.webp', px: 96, bytes: 2930 },
  { design: '', finish: 'Glitter', colour: 'Red', drawn: 'Glitter, Red', file: 'ball-glitter-red.250287fd.webp', px: 96, bytes: 3572 },
  { design: '', finish: 'Glitter', colour: 'Burgundy', drawn: 'Glitter, Burgundy', file: 'ball-glitter-burgundy.7d2eb8e6.webp', px: 96, bytes: 3610 },
  { design: '', finish: 'Glitter', colour: 'Gold', drawn: 'Glitter, Gold', file: 'ball-glitter-gold.beca52df.webp', px: 96, bytes: 3772 },
  { design: '', finish: 'Glitter', colour: 'Champagne', drawn: 'Glitter, Champagne', file: 'ball-glitter-champagne.1f052f4d.webp', px: 96, bytes: 3730 },
  { design: '', finish: 'Glitter', colour: 'Silver', drawn: 'Glitter, Silver', file: 'ball-glitter-silver.da799620.webp', px: 96, bytes: 3662 },
  { design: '', finish: 'Glitter', colour: 'Pearl', drawn: 'Glitter, Pearl', file: 'ball-glitter-pearl.a1c0f707.webp', px: 96, bytes: 3666 },
  { design: '', finish: 'Glitter', colour: 'Forest', drawn: 'Glitter, Forest', file: 'ball-glitter-forest.eeedd147.webp', px: 96, bytes: 3714 },
  { design: '', finish: 'Glitter', colour: 'Navy', drawn: 'Glitter, Navy', file: 'ball-glitter-navy.004ef508.webp', px: 96, bytes: 3614 },
  { design: '', finish: 'Glitter', colour: 'Ice Blue', drawn: 'Glitter, Ice Blue', file: 'ball-glitter-ice-blue.a31facb7.webp', px: 96, bytes: 3558 },
  { design: '', finish: 'Glitter', colour: 'Blush', drawn: 'Glitter, Blush', file: 'ball-glitter-blush.18606222.webp', px: 96, bytes: 3722 },
  { design: '', finish: 'Mercury', colour: 'Red', drawn: 'Mercury, Red', file: 'ball-mercury-red.3577741b.webp', px: 96, bytes: 3382 },
  { design: '', finish: 'Mercury', colour: 'Burgundy', drawn: 'Mercury, Burgundy', file: 'ball-mercury-burgundy.f6a17f85.webp', px: 96, bytes: 3438 },
  { design: '', finish: 'Mercury', colour: 'Gold', drawn: 'Mercury, Gold', file: 'ball-mercury-gold.77741872.webp', px: 96, bytes: 3626 },
  { design: '', finish: 'Mercury', colour: 'Champagne', drawn: 'Mercury, Champagne', file: 'ball-mercury-champagne.de947dc4.webp', px: 96, bytes: 3512 },
  { design: '', finish: 'Mercury', colour: 'Silver', drawn: 'Mercury, Silver', file: 'ball-mercury-silver.07d04984.webp', px: 96, bytes: 3402 },
  { design: '', finish: 'Mercury', colour: 'Pearl', drawn: 'Mercury, Pearl', file: 'ball-mercury-pearl.40dfa130.webp', px: 96, bytes: 3470 },
  { design: '', finish: 'Mercury', colour: 'Forest', drawn: 'Mercury, Forest', file: 'ball-mercury-forest.23731468.webp', px: 96, bytes: 3628 },
  { design: '', finish: 'Mercury', colour: 'Navy', drawn: 'Mercury, Navy', file: 'ball-mercury-navy.5c1407ba.webp', px: 96, bytes: 3488 },
  { design: '', finish: 'Mercury', colour: 'Ice Blue', drawn: 'Mercury, Ice Blue', file: 'ball-mercury-ice-blue.b7ed9954.webp', px: 96, bytes: 3400 },
  { design: '', finish: 'Mercury', colour: 'Blush', drawn: 'Mercury, Blush', file: 'ball-mercury-blush.2962bd5b.webp', px: 96, bytes: 3536 },
  { design: 'Mercury', finish: '', colour: '', drawn: 'Mercury, Gold', file: 'mercury.000901ce.webp', px: 256, bytes: 9858 },
  { design: 'Matte', finish: '', colour: '', drawn: 'Satin, Forest', file: 'matte.105292ca.webp', px: 256, bytes: 7124 },
  { design: 'Ribbed', finish: 'Mirror', colour: '', drawn: 'Mirror, Champagne', file: 'ribbed-mirror.e11cee99.webp', px: 256, bytes: 11322 },
  { design: 'Ribbed', finish: 'Satin', colour: '', drawn: 'Satin, Champagne', file: 'ribbed-satin.223bf78d.webp', px: 256, bytes: 10082 },
  { design: 'Quilted', finish: '', colour: '', drawn: 'Mirror, Silver', file: 'quilted.2f9faccb.webp', px: 256, bytes: 13468 },
  { design: 'Teardrop', finish: '', colour: '', drawn: 'Mercury, Burgundy', file: 'teardrop.894d36cb.webp', px: 256, bytes: 7580 },
];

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
