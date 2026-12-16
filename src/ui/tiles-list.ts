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
// (tools/ui-tiles.mjs --enter). The 28 files named below are entered on one taking and their second is owed
// (the lead's DECISION (258), Dec 14); the other 18 of the 46 were taken twice to the same bytes.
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
// owed: ball-mercury-burgundy.f6a17f85.webp
// owed: ball-mercury-gold.77741872.webp
// owed: ball-mercury-champagne.de947dc4.webp
// owed: ball-mercury-silver.07d04984.webp
// owed: ball-mercury-pearl.40dfa130.webp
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
  { design: '', finish: 'Glitter', colour: 'Red', drawn: 'Glitter, Red', file: 'ball-glitter-red.78c62a1e.webp', px: 96, bytes: 3820 },
  { design: '', finish: 'Glitter', colour: 'Burgundy', drawn: 'Glitter, Burgundy', file: 'ball-glitter-burgundy.08981a0e.webp', px: 96, bytes: 3710 },
  { design: '', finish: 'Glitter', colour: 'Gold', drawn: 'Glitter, Gold', file: 'ball-glitter-gold.1685f503.webp', px: 96, bytes: 4018 },
  { design: '', finish: 'Glitter', colour: 'Champagne', drawn: 'Glitter, Champagne', file: 'ball-glitter-champagne.802ea65e.webp', px: 96, bytes: 3898 },
  { design: '', finish: 'Glitter', colour: 'Silver', drawn: 'Glitter, Silver', file: 'ball-glitter-silver.3a01a0c3.webp', px: 96, bytes: 3612 },
  { design: '', finish: 'Glitter', colour: 'Pearl', drawn: 'Glitter, Pearl', file: 'ball-glitter-pearl.2472d270.webp', px: 96, bytes: 3740 },
  { design: '', finish: 'Glitter', colour: 'Forest', drawn: 'Glitter, Forest', file: 'ball-glitter-forest.3c404e9a.webp', px: 96, bytes: 3760 },
  { design: '', finish: 'Glitter', colour: 'Navy', drawn: 'Glitter, Navy', file: 'ball-glitter-navy.3e3471df.webp', px: 96, bytes: 3552 },
  { design: '', finish: 'Glitter', colour: 'Ice Blue', drawn: 'Glitter, Ice Blue', file: 'ball-glitter-ice-blue.00ff40f1.webp', px: 96, bytes: 3856 },
  { design: '', finish: 'Glitter', colour: 'Blush', drawn: 'Glitter, Blush', file: 'ball-glitter-blush.89b9a8d0.webp', px: 96, bytes: 3864 },
  { design: '', finish: 'Mercury', colour: 'Red', drawn: 'Mercury, Red', file: 'ball-mercury-red.3577741b.webp', px: 96, bytes: 3382 },
  { design: '', finish: 'Mercury', colour: 'Burgundy', drawn: 'Mercury, Burgundy', file: 'ball-mercury-burgundy.f6a17f85.webp', px: 96, bytes: 3438 },
  { design: '', finish: 'Mercury', colour: 'Gold', drawn: 'Mercury, Gold', file: 'ball-mercury-gold.77741872.webp', px: 96, bytes: 3626 },
  { design: '', finish: 'Mercury', colour: 'Champagne', drawn: 'Mercury, Champagne', file: 'ball-mercury-champagne.de947dc4.webp', px: 96, bytes: 3512 },
  { design: '', finish: 'Mercury', colour: 'Silver', drawn: 'Mercury, Silver', file: 'ball-mercury-silver.07d04984.webp', px: 96, bytes: 3402 },
  { design: '', finish: 'Mercury', colour: 'Pearl', drawn: 'Mercury, Pearl', file: 'ball-mercury-pearl.40dfa130.webp', px: 96, bytes: 3470 },
  { design: '', finish: 'Mercury', colour: 'Forest', drawn: 'Mercury, Forest', file: 'ball-mercury-forest.aae5911b.webp', px: 96, bytes: 3522 },
  { design: '', finish: 'Mercury', colour: 'Navy', drawn: 'Mercury, Navy', file: 'ball-mercury-navy.41739148.webp', px: 96, bytes: 3488 },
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

/**
 * The picture of a garland on its tile of the Garland step: the string as the page itself draws it on the tree, the
 * tree taken out (tools/ui-tiles.mjs --garland). A garland with no row keeps its drawn string (src/ui/choice-art.ts).
 */
export interface GarlandRow {
  /** The garland's name as the catalogue has it (catalogue.garlands). */
  readonly garland: string;
  /** The file's name inside public/assets/tiles/: `garland`, the name, eight hex of the file's own hash, .webp. */
  readonly file: string;
  /** The picture's side in pixels: it is square. */
  readonly px: number;
  /** The file's size in bytes. */
  readonly bytes: number;
}

export const GARLAND_TILES: readonly GarlandRow[] = [
  { garland: 'Crystal Beads', file: 'garland-crystal-beads.57b692aa.webp', px: 512, bytes: 20916 },
];

/**
 * THE TINT. A design's tile shows the design in the colour the brush names. No design is drawn once for each colour:
 * its one picture is turned to the brush's colour by the page (src/ui/tiles.ts, `tileGains`), by three numbers
 * that its red, green and blue are multiplied by. The numbers are MEASURED off the finish swatches, which are real
 * pictures of the plain ball in every finish and colour of the catalogue (tools/ui-tiles.mjs --tints): a row says
 * how the ball of a finish in a colour stands to the same ball in `TINT_OVER`, as the mean of each channel over the
 * dots that are the ball in both. A tint is no drawing of the ornament in that colour; it is as true as one multiply can be.
 */
export interface TintRow {
  readonly finish: string;
  readonly colour: string;
  /** Red, green, blue: the mean of the ball in this colour over the mean of the ball in TINT_OVER. */
  readonly by: readonly [number, number, number];
}

/**
 * THE TINT IS A SETTING, AND IT IS OFF (the lead's decision (691), point 3). Off: a design's picture is shown as it
 * was drawn, whatever colour the brush names, and the Ornaments step holds nothing of a tint: its markup is that of
 * the pictures alone. On: a light design's picture is turned to the brush's colour by the numbers below. It was set
 * off because the row was mixed: of five designs two are too dark to be turned, Mercury goes wrong at Pearl and at
 * Red, and the cap turns with the ball. It goes on when every design follows the brush and the cap keeps its own
 * colour, and by the lead's word. The numbers and the rules stay here, measured, for that day.
 */
export const TINT_ON: boolean = false;

/** The colour the numbers are told against: the catalogue's lightest. */
export const TINT_OVER = 'Pearl';

export const TINTS: readonly TintRow[] = [
  { finish: 'Mirror', colour: 'Red', by: [0.967, 0.329, 0.387] },
  { finish: 'Mirror', colour: 'Burgundy', by: [0.973, 0.453, 0.568] },
  { finish: 'Mirror', colour: 'Gold', by: [0.993, 0.789, 0.431] },
  { finish: 'Mirror', colour: 'Champagne', by: [1, 0.954, 0.846] },
  { finish: 'Mirror', colour: 'Silver', by: [0.97, 0.992, 1.031] },
  { finish: 'Mirror', colour: 'Forest', by: [0.588, 1.005, 0.802] },
  { finish: 'Mirror', colour: 'Navy', by: [0.587, 0.712, 1.014] },
  { finish: 'Mirror', colour: 'Ice Blue', by: [0.826, 0.952, 1.028] },
  { finish: 'Mirror', colour: 'Blush', by: [0.996, 0.827, 0.873] },
  { finish: 'Satin', colour: 'Red', by: [0.975, 0.307, 0.368] },
  { finish: 'Satin', colour: 'Burgundy', by: [0.981, 0.442, 0.564] },
  { finish: 'Satin', colour: 'Gold', by: [0.997, 0.794, 0.408] },
  { finish: 'Satin', colour: 'Champagne', by: [0.999, 0.958, 0.851] },
  { finish: 'Satin', colour: 'Silver', by: [0.969, 0.994, 1.034] },
  { finish: 'Satin', colour: 'Forest', by: [0.581, 1.011, 0.81] },
  { finish: 'Satin', colour: 'Navy', by: [0.586, 0.718, 1.033] },
  { finish: 'Satin', colour: 'Ice Blue', by: [0.829, 0.956, 1.037] },
  { finish: 'Satin', colour: 'Blush', by: [0.998, 0.832, 0.883] },
  { finish: 'Glitter', colour: 'Red', by: [0.863, 0.317, 0.321] },
  { finish: 'Glitter', colour: 'Burgundy', by: [0.716, 0.281, 0.323] },
  { finish: 'Glitter', colour: 'Gold', by: [0.936, 0.672, 0.425] },
  { finish: 'Glitter', colour: 'Champagne', by: [0.974, 0.897, 0.697] },
  { finish: 'Glitter', colour: 'Silver', by: [0.885, 0.926, 0.994] },
  { finish: 'Glitter', colour: 'Forest', by: [0.367, 0.641, 0.444] },
  { finish: 'Glitter', colour: 'Navy', by: [0.342, 0.398, 0.57] },
  { finish: 'Glitter', colour: 'Ice Blue', by: [0.644, 0.881, 1.02] },
  { finish: 'Glitter', colour: 'Blush', by: [0.974, 0.672, 0.754] },
  { finish: 'Mercury', colour: 'Red', by: [0.72, 0.312, 0.324] },
  { finish: 'Mercury', colour: 'Burgundy', by: [0.723, 0.371, 0.421] },
  { finish: 'Mercury', colour: 'Gold', by: [1.003, 0.91, 0.746] },
  { finish: 'Mercury', colour: 'Champagne', by: [1.001, 0.982, 0.93] },
  { finish: 'Mercury', colour: 'Silver', by: [0.986, 0.997, 1.015] },
  { finish: 'Mercury', colour: 'Forest', by: [0.46, 0.725, 0.569] },
  { finish: 'Mercury', colour: 'Navy', by: [0.461, 0.527, 0.713] },
  { finish: 'Mercury', colour: 'Ice Blue', by: [0.926, 0.98, 1.02] },
  { finish: 'Mercury', colour: 'Blush', by: [1.002, 0.926, 0.948] },
];

/**
 * A colour the catalogue does not name (the visitor's own) has no swatch to be measured off. For it each finish has
 * a rule fitted to its measured rows: a channel c of the colour, M the colour's greatest channel and P the greatest
 * of TINT_OVER's, gives (c / M)^p * (M / P)^q, never over 1. `miss` is the mean it stands off the measured rows by.
 */
export interface TintRule {
  readonly finish: string;
  readonly p: number;
  readonly q: number;
  readonly miss: number;
}

export const TINT_RULES: readonly TintRule[] = [
  { finish: 'Mirror', p: 0.5, q: 0, miss: 0.018 },
  { finish: 'Satin', p: 0.52, q: 0, miss: 0.019 },
  { finish: 'Glitter', p: 0.7, q: 0.44, miss: 0.044 },
  { finish: 'Mercury', p: 0.44, q: 0.32, miss: 0.051 },
];

/**
 * THE CAP STAYS OUT OF THE TINT (the lead's decisions (691), point 4 (a), and (696), point 3). A design's picture
 * holds the ornament's cap and loop over its body, and the cap is metal of its own colour. One number a picture
 * tells where the cap ends: the waist, a row of the picture counted from its top. It is found from the picture's
 * own outline, by the breadth of each row: the loop is the rows narrower than 12 dots, the cap begins at the first
 * row of 12 or more, the rim is the cap's broadest row in its first 14, and the waist is the narrowest row of the 8
 * under the rim. Where a picture is turned and its row stands here, the page shows the same file once more over the
 * turned one, as drawn, above the waist alone (src/ui/tiles.ts, `tilePicture`). A row answers for its file alone:
 * a picture taken anew has a new name and no waist until its own is told. The six below were COMPUTED at the desk
 * from the entered files; a browser's reading of them is not measured. They do nothing while TINT_ON is off.
 */
export interface WaistRow {
  /** The picture's file, as its row of TILES names it. */
  readonly file: string;
  /** The row the cap ends at, counted from the picture's top in the picture's own pixels: more than 0, less than its side. */
  readonly waist: number;
}

export const TILE_WAISTS: readonly WaistRow[] = [
  { file: 'mercury.000901ce.webp', waist: 62 },
  { file: 'matte.105292ca.webp', waist: 62 },
  { file: 'ribbed-mirror.e11cee99.webp', waist: 63 },
  { file: 'ribbed-satin.223bf78d.webp', waist: 63 },
  { file: 'quilted.2f9faccb.webp', waist: 63 },
  { file: 'teardrop.894d36cb.webp', waist: 57 },
];

/**
 * THE RAMP, A TRIAL, AND IT IS OFF (the lead's decision (721), point 6). A third way for a design's tile to answer
 * the brush, beside the tint and the picture left as drawn. On: the page makes the design's picture grey and gives
 * each grey a colour between three colours of the brush's own swatch, its dark, its middle and its light
 * (src/ui/tiles.ts, `tileRamp`). None of the drawing's own colour is left, so a dark drawing follows as a light
 * one does; the cap keeps its colour by the waist above. Off: nothing of it is in the page's markup, and the
 * numbers below do nothing. It goes on by the lead's word alone. While it is on it stands before the tint.
 */
export const RAMP_ON: boolean = false;

/** The three colours of a finish in a colour, MEASURED off its swatch (tools/ui-tiles.mjs --ramps): the dark, the middle, the light, each red, green, blue in levels of 255. */
export interface RampRow {
  readonly finish: string;
  readonly colour: string;
  readonly stops: readonly [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];
}

/** Where a design's picture has its own dark, middle and light, under its waist: three greys, of 1. A row answers for its file alone. */
export interface RampGrey {
  readonly file: string;
  readonly at: readonly [number, number, number];
}

/**
 * The rule of a finish for a colour that has no swatch (a visitor's own): at each stop, `a` times the colour and
 * `b` times white. Fitted to the finish's measured rows; `miss` is the mean it stands off them, in levels of 255.
 */
export interface RampRule {
  readonly finish: string;
  readonly a: readonly [number, number, number];
  readonly b: readonly [number, number, number];
  readonly miss: number;
}

export const RAMPS: readonly RampRow[] = [
  { finish: 'Mirror', colour: 'Red', stops: [[43, 3, 4], [81, 12, 13], [238, 122, 130]] },
  { finish: 'Mirror', colour: 'Burgundy', stops: [[42, 7, 10], [83, 21, 28], [246, 156, 174]] },
  { finish: 'Mirror', colour: 'Gold', stops: [[43, 24, 5], [85, 55, 17], [248, 220, 137]] },
  { finish: 'Mirror', colour: 'Champagne', stops: [[44, 36, 25], [87, 75, 55], [246, 237, 212]] },
  { finish: 'Mirror', colour: 'Silver', stops: [[42, 40, 37], [83, 80, 75], [243, 239, 234]] },
  { finish: 'Mirror', colour: 'Pearl', stops: [[44, 40, 35], [87, 81, 71], [246, 240, 230]] },
  { finish: 'Mirror', colour: 'Forest', stops: [[14, 40, 23], [37, 82, 51], [187, 243, 207]] },
  { finish: 'Mirror', colour: 'Navy', stops: [[14, 19, 35], [35, 45, 73], [195, 213, 242]] },
  { finish: 'Mirror', colour: 'Ice Blue', stops: [[30, 36, 36], [64, 75, 74], [228, 238, 236]] },
  { finish: 'Mirror', colour: 'Blush', stops: [[43, 27, 26], [86, 60, 58], [248, 223, 219]] },
  { finish: 'Satin', colour: 'Red', stops: [[53, 3, 6], [112, 15, 19], [249, 117, 125]] },
  { finish: 'Satin', colour: 'Burgundy', stops: [[53, 9, 14], [113, 30, 39], [252, 153, 172]] },
  { finish: 'Satin', colour: 'Gold', stops: [[54, 32, 7], [115, 76, 25], [252, 219, 131]] },
  { finish: 'Satin', colour: 'Champagne', stops: [[55, 46, 33], [116, 101, 74], [250, 237, 210]] },
  { finish: 'Satin', colour: 'Silver', stops: [[52, 50, 46], [111, 106, 97], [245, 240, 233]] },
  { finish: 'Satin', colour: 'Pearl', stops: [[55, 50, 44], [116, 107, 93], [248, 240, 228]] },
  { finish: 'Satin', colour: 'Forest', stops: [[20, 51, 30], [57, 107, 68], [184, 247, 206]] },
  { finish: 'Satin', colour: 'Navy', stops: [[20, 26, 44], [52, 64, 97], [193, 213, 247]] },
  { finish: 'Satin', colour: 'Ice Blue', stops: [[38, 46, 46], [90, 100, 96], [227, 239, 237]] },
  { finish: 'Satin', colour: 'Blush', stops: [[54, 35, 34], [115, 82, 76], [252, 223, 219]] },
  { finish: 'Glitter', colour: 'Red', stops: [[51, 6, 5], [127, 32, 31], [206, 103, 98]] },
  { finish: 'Glitter', colour: 'Burgundy', stops: [[37, 5, 5], [101, 26, 31], [182, 97, 99]] },
  { finish: 'Glitter', colour: 'Gold', stops: [[59, 29, 9], [137, 90, 47], [222, 172, 117]] },
  { finish: 'Glitter', colour: 'Champagne', stops: [[64, 51, 27], [143, 124, 87], [223, 206, 162]] },
  { finish: 'Glitter', colour: 'Silver', stops: [[54, 54, 54], [130, 129, 126], [209, 210, 211]] },
  { finish: 'Glitter', colour: 'Pearl', stops: [[68, 63, 55], [148, 141, 130], [224, 218, 209]] },
  { finish: 'Glitter', colour: 'Forest', stops: [[9, 27, 11], [42, 84, 48], [116, 168, 124]] },
  { finish: 'Glitter', colour: 'Navy', stops: [[8, 11, 20], [37, 44, 66], [116, 122, 143]] },
  { finish: 'Glitter', colour: 'Ice Blue', stops: [[29, 49, 57], [94, 121, 128], [165, 205, 216]] },
  { finish: 'Glitter', colour: 'Blush', stops: [[64, 29, 31], [142, 92, 94], [226, 167, 175]] },
  { finish: 'Mercury', colour: 'Red', stops: [[35, 3, 3], [117, 25, 26], [194, 126, 119]] },
  { finish: 'Mercury', colour: 'Burgundy', stops: [[35, 5, 6], [115, 38, 44], [206, 134, 138]] },
  { finish: 'Mercury', colour: 'Gold', stops: [[72, 54, 34], [138, 113, 80], [253, 239, 199]] },
  { finish: 'Mercury', colour: 'Champagne', stops: [[73, 64, 49], [137, 125, 106], [253, 247, 229]] },
  { finish: 'Mercury', colour: 'Silver', stops: [[71, 65, 59], [135, 128, 118], [252, 248, 241]] },
  { finish: 'Mercury', colour: 'Pearl', stops: [[73, 66, 57], [137, 129, 117], [253, 248, 239]] },
  { finish: 'Mercury', colour: 'Forest', stops: [[12, 30, 16], [69, 95, 66], [151, 214, 169]] },
  { finish: 'Mercury', colour: 'Navy', stops: [[10, 14, 27], [58, 66, 91], [160, 170, 199]] },
  { finish: 'Mercury', colour: 'Ice Blue', stops: [[61, 63, 60], [125, 125, 117], [245, 248, 244]] },
  { finish: 'Mercury', colour: 'Blush', stops: [[72, 56, 51], [137, 116, 107], [253, 240, 233]] },
];

export const RAMP_GREYS: readonly RampGrey[] = [
  { file: 'mercury.000901ce.webp', at: [0.185, 0.4, 0.952] },
  { file: 'matte.105292ca.webp', at: [0.164, 0.358, 0.911] },
  { file: 'ribbed-mirror.e11cee99.webp', at: [0.142, 0.288, 0.933] },
  { file: 'ribbed-satin.223bf78d.webp', at: [0.183, 0.395, 0.935] },
  { file: 'quilted.2f9faccb.webp', at: [0.146, 0.3, 0.912] },
  { file: 'teardrop.894d36cb.webp', at: [0.03, 0.093, 0.549] },
];

export const RAMP_RULES: readonly RampRule[] = [
  { finish: 'Mirror', a: [0.142, 0.253, 0.354], b: [0.035, 0.1, 0.652], miss: 11.1 },
  { finish: 'Satin', a: [0.172, 0.323, 0.373], b: [0.05, 0.145, 0.643], miss: 13.5 },
  { finish: 'Glitter', a: [0.266, 0.513, 0.555], b: [-0.01, 0.08, 0.363], miss: 7.5 },
  { finish: 'Mercury', a: [0.301, 0.413, 0.524], b: [0.004, 0.165, 0.541], miss: 9.2 },
];
