// The ornament settings. Every tuning value of the real ornaments lives here, in one place, and is typed nowhere else.
// Numbers the kit sets (levels, tiers, the three sizes) stay in config/showcase.json and in ./standin.ts.
// Lengths are metres unless a line says otherwise; colours are linear light.

import { lookSearch } from '../../core/lookSettings';

export type Rgb = readonly [number, number, number];

// The switch. The page draws the stand-in ornaments unless the search it reads its look from says ?look=ornaments
// or ?look=all. That search is core's lookSearch() and never the address itself (decision (256), point 2, and
// (336)): so the day the page opens on the real units, a page with no look word hangs the real ornaments too, and
// ?look=plain hangs the stand-ins. A test or a tool sets it by setOrnamentLook; null hands the choice back.
let asked: boolean | null = null;

/** Switches the real ornaments on or off by hand; null hands the choice back to the search the page reads its look from. */
export function setOrnamentLook(on: boolean | null): void {
  asked = on;
}

/** Whether an address asks for the real ornaments: ?look=ornaments, a comma list that holds ornaments, or ?look=all. */
export function ornamentsFromAddress(search: string): boolean {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return names.includes('ornaments') || names.includes('all');
}

/** True while the real ornaments are drawn in place of their stand-ins. */
export function realOrnamentsOn(): boolean {
  if (asked !== null) return asked;
  return ornamentsFromAddress(lookSearch());
}

// The deal's own word (decision (367), point 3). A theme's ornaments are dealt on the real fir's outer places
// (src/scenes/placing.ts, dealTree) unless the search the page reads its look from says -deal; the word is on
// without being named. A test or a tool sets it by setDealLook; null hands the choice back.
let dealAsked: boolean | null = null;

/** Switches the deal on or off by hand; null hands the choice back to the search the page reads its look from. */
export function setDealLook(on: boolean | null): void {
  dealAsked = on;
}

/** Whether an address leaves the deal on: every address but one whose look word holds -deal. */
export function dealFromAddress(search: string): boolean {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return !names.includes('-deal');
}

/** True while a theme's ornaments are dealt on the outer places of a tree that knows the air before its places. */
export function dealOn(): boolean {
  if (dealAsked !== null) return dealAsked;
  return dealFromAddress(lookSearch());
}

// The balls' gleam has a word of its own (decision (367), point 4). The glass mirrors the lit fir it hangs in, a
// Satin ball carries the strand's bulbs as small points and a small Mirror ball reads the shared picture as finely
// as its width asks (`ballGleam` below; ./balls.ts) unless the search the page reads its look from says -ballgleam;
// the word is on without being named. It is not the look unit's word gleam, which is the needles'. A test or a
// tool sets it by setBallGleamLook; null hands the choice back. The word is read when the glass's drawing is made.
let ballGleamAsked: boolean | null = null;

/** Switches the balls' gleam on or off by hand; null hands the choice back to the search the page reads its look from. */
export function setBallGleamLook(on: boolean | null): void {
  ballGleamAsked = on;
}

/** Whether an address leaves the balls' gleam on: every address but one whose look word holds -ballgleam. */
export function ballGleamFromAddress(search: string): boolean {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return !names.includes('-ballgleam');
}

/** True while the glass is drawn with the balls' gleam. */
export function ballGleamOn(): boolean {
  if (ballGleamAsked !== null) return ballGleamAsked;
  return ballGleamFromAddress(lookSearch());
}

// The glitter's pale colours have a word of their own (decision (367), point 6). A flake lays its warm hue on the
// light it gives back only where the ball's colour is strong; as the colour pales the hue turns to the lacquer's
// own, 1.2 times over white (`glitter.pale` and `glitter.own` below; ./balls.ts), so a silver ball is not a pewter
// and an ice blue is not a grey green. No flake of a pale ball is given a white hue (decision (465), point 3);
// since decision (576) the bright light a flake gives back is itself drawn paler before that hue is laid on it
// (`glitter.whiten` below), so a pale ball's sparkles stand white or in the lacquer's own pale colour. The
// search the page reads its look from takes it off by -flakehue; the word is on without being named. A test or a
// tool sets it by setFlakeHueLook; null hands the choice back. The word is read when the glass's drawing is made.
let flakeHueAsked: boolean | null = null;

/** Switches the pale glitter's own hue (the lacquer's, `glitter.own` times over white) on or off by hand; null hands the choice back to the page's search. */
export function setFlakeHueLook(on: boolean | null): void {
  flakeHueAsked = on;
}

/** Whether an address leaves the pale glitter's own hue (the lacquer's, `glitter.own` times over white) on: every address but one whose look word holds -flakehue. */
export function flakeHueFromAddress(search: string): boolean {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return !names.includes('-flakehue');
}

/** True while a pale glitter ball's flakes are drawn in the lacquer's own hue, `glitter.own` times over white, and not in the flake's warm hue. */
export function flakeHueOn(): boolean {
  if (flakeHueAsked !== null) return flakeHueAsked;
  return flakeHueFromAddress(lookSearch());
}

// The glitter's value has a word of its own (decision (367), point 6, the second step). A lacquer is given by its
// colour's hue alone, so a dark colour's ball stood as light as a bright one's (Burgundy as Red, Pearl as Silver).
// With this word the glitter's lacquer carries the colour's value as well (`glitter.value` below; ./balls.ts,
// lacquerOf), measured from the catalogue's red, which is not moved; the gold keeps the hue it is listed with.
// The search the page reads its look from takes it off by -flakevalue; the word is on without being named. A test
// or a tool sets it by setFlakeValueLook; null hands the choice back. The word is read when a ball is built.
let flakeValueAsked: boolean | null = null;

/** Switches the glitter's value on or off by hand; null hands the choice back to the page's search. */
export function setFlakeValueLook(on: boolean | null): void {
  flakeValueAsked = on;
}

/** Whether an address leaves the glitter's value on: every address but one whose look word holds -flakevalue. */
export function flakeValueFromAddress(search: string): boolean {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return !names.includes('-flakevalue');
}

/** True while a glitter ball's lacquer carries its colour's value. */
export function flakeValueOn(): boolean {
  if (flakeValueAsked !== null) return flakeValueAsked;
  return flakeValueFromAddress(lookSearch());
}

// THE HOOK'S GLINT (decision (923), point 3, of Dec 16; on without being named since decision (937), point 2: the
// search the page reads its look from takes it off by -hookglint, as -flakevalue does; it stands outside the word all). The hook's steel wire is drawn by the room's soft light where it is thin in the picture, so that it
// does not glitter in single pixels; by that it had no bright side at all and read as chalk beside M1's wire, whose
// strands each carry a glint along them. With the word a part of that soft light is taken from the room along the
// MIRRORED ray at a broad blur (`hookGlint` below): the wire has a light side toward the window and the fire, and
// one broad look-up spans too wide a cone to glitter. Taken off, the glass's text and what is handed to it
// are the head's of before it to the byte (tests/world-hook-glint.test.ts). A test or a tool sets it by setHookGlintLook; null
// hands the choice back to the page's search. The word is read when the glass's drawing is made.
let hookGlintAsked: boolean | null = null;

/** Switches the hook's glint on or off by hand; null hands the choice back to the page's search. */
export function setHookGlintLook(on: boolean | null): void {
  hookGlintAsked = on;
}

/** Whether an address leaves the hook's glint on: every address but one whose look word holds -hookglint. */
export function hookGlintFromAddress(search: string): boolean {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return !names.includes('-hookglint');
}

/** True while the hook's steel is drawn with its broad glint. */
export function hookGlintOn(): boolean {
  if (hookGlintAsked !== null) return hookGlintAsked;
  return hookGlintFromAddress(lookSearch());
}

// THE ROUNDER RING (decision (937), point 3, of Dec 16): a trial behind the look word `roundring`, off and outside
// the word all. Near, the brass ring on the cap stood as a polygon of 20 straight steps beside M1's round ring. With
// the word the ring of the nearest make alone is built of `ringRound.loop` steps round by sides (200 triangles
// become 640); the far makes are not touched. Without the word every shape is the head's to the number
// (tests/world-ring-round.test.ts). A test or a tool sets it by setRingRoundLook; null hands the choice back to the
// page's search. The word is read when a ball's shape is made.
// ITS SECOND DRAWING (decision (957), point 4, of Dec 17), behind the value roundring:2, off: the crown's wire on
// the nearest make is `ringRound.wire` of the cap's radius where it is 0.028, 14 wires across the ring where 17.5
// stood (M1's ring is 14 across at the least, MEASURED on its picture). The ring's inner edge stays, since the
// hook rests on it and neither the hook's seat nor the ball may move (decision (958), point 4): its outer edge and
// its top take the growth, twice 0.007 of the cap's radius, 0.13 mm on a Medium ball. The plain cup's ring and the
// far makes are not touched.
// ON WITHOUT BEING NAMED since decision (957), point 5, of Dec 17, with the thicker wire: the search the page reads
// its look from takes it off by -roundring, as -hookglint does, and asks the round ring of the old wire by
// roundring:1; it stands outside the word all. Taken off, every shape is the head's of before it to the number.
let ringRoundAsked: 0 | 1 | 2 | null = null;

/** Sets the rounder ring by hand: 0 off, 1 the round ring, 2 the round ring of the thicker wire; null hands the choice back to the page's search. */
export function setRingRoundLook(drawing: boolean | 0 | 1 | 2 | null): void {
  ringRoundAsked = drawing === true ? 1 : drawing === false ? 0 : drawing;
}

/** Which drawing of the rounder ring an address leaves on: 2, the round ring of the thicker wire, for every address
 * but one whose look word holds -roundring (0, the ring of before) or roundring:1 (1, the round ring of the old wire). */
export function ringRoundFromAddress(search: string): 0 | 1 | 2 {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return names.includes('-roundring') ? 0 : names.includes('roundring:1') ? 1 : 2;
}

/** Which drawing of the rounder ring is built: 0 none. */
export function ringRoundDrawing(): 0 | 1 | 2 {
  if (ringRoundAsked !== null) return ringRoundAsked;
  return ringRoundFromAddress(lookSearch());
}

/** True while the nearest make's ring is built rounder. */
export function ringRoundOn(): boolean {
  return ringRoundDrawing() > 0;
}

// THE AGED BRASS OF THE RING (decision (957), point 6, and (960), point 6b, of Dec 17): a trial behind the look word
// `agedbrass`, off and outside the word all. Near, the crown's ring stood a pale straw with a dark line round its
// inner side where M1's ring is an aged brown brass with a warm line of light and darker hollows (MEASURED on M1:
// the ring's median (114,86,61), in linear light about 1 : 0.55 : 0.28; ours (131,120,94)). The crown's wire was
// the tiles' brass turned toward its own grey beside O1 and, seen wide, a mirror of the room alone. With the word
// (`agedBrass` below) it wears a brown brass taken beside M1, a share of its light is the room's soft light however
// wide it stands, its mirror is narrower so that the window and the fire lie on it as a line, and its inner side,
// turned into the ring, holds a dark. Without the word the glass's text and what is handed to it are the head's to
// the byte (tests/world-aged-brass.test.ts). No shape moves; the plain cup's loop, the hook and the glass are not
// touched. A test or a tool sets it by setAgedBrassLook; null hands the choice back to the page's search. The
// word is read when the glass's drawing is made.
let agedBrassAsked: boolean | null = null;

/** Switches the ring's aged brass on or off by hand; null hands the choice back to the page's search. */
export function setAgedBrassLook(on: boolean | null): void {
  agedBrassAsked = on;
}

/** Whether an address asks the ring's aged brass: its look word holds agedbrass. */
export function agedBrassFromAddress(search: string): boolean {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return names.includes('agedbrass');
}

/** True while the crown's ring is drawn in aged brass. */
export function agedBrassOn(): boolean {
  if (agedBrassAsked !== null) return agedBrassAsked;
  return agedBrassFromAddress(lookSearch());
}

/**
 * The ring's aged brass, the word agedbrass. colour: the wire's colour as a mirror, M1's ratio. rough: what the
 * wire's mirror keeps of its roughness where the wire stands wide, for a line of light; a thin wire has no mirror
 * part, as before. soft: the least share of the wire's light that is the room's soft light, however wide it
 * stands (a thin wire is all soft light, as before); softKeeps: what the wire gives of that soft light. hollow:
 * what the soft light keeps on the wire's inner side, turned into the ring.
 * Drawing 2 (the last): the colour. The first, (0.32, 0.176, 0.09), M1's own ratio as a mirror colour, stood copper
 * in the studio, whose soft light is warm: the ring's median (90,56,31) where M1's is (114,86,61). The colour is
 * taken so that the ring in the studio's light, not the metal by itself, stands at M1's.
 * Drawing 3 (the third and last, decision (967) of Dec 17): the metal's answer to light. Drawings 1 and 2 were each
 * one flat tone. The body is the colour between, (0.45, 0.32, 0.22). sides: the share of the wire's soft light that is
 * the room along the mirrored ray at a broad blur (`blur` halvings sharper than the broadest), as the hook's glint:
 * a bright side toward the lamp, a dark one turned from it; dies: the turns of the wire in a pixel between which
 * that dies out (whole at some five pixels of wire, gone at some three), so the far wire is as it was. With it the
 * soft share falls 0.6 -> 0.3, the mirror 0.5 -> 0.45 of the wire's roughness, the inner side keeps 0.5 -> 0.35,
 * and the soft light is given at 1 -> 1.1.
 */
export const agedBrass = { colour: [0.45, 0.32, 0.22] as Rgb, rough: 0.45, soft: 0.3, softKeeps: 1.1, hollow: 0.35, sides: 0.7, blur: 2, dies: [0.8, 1.2] as const } as const;

// THE CAP AS METAL (decisions (978), points 4 to 6, and (985), point 5, of Dec 17): a trial behind the look word
// `capmetal`, outside the word all (off until decision (1000); see the foot of this note). In the app's nearest view at a 4K frame's pixels the crown's sheet read as
// brown clay: an even matte tone, pale boss blobs with no shaded side, black broad bars, a faint line on its rim, no
// grain. Its outline is sharp there, so no line of its shape is touched. Under the word half the sheet's light is a
// mirror's; the round its top turns over into its side with is rubbed smooth, so the lamp it leans to stands in it
// as a line of light; the bosses turn the sheet further, so each has a side toward the lamps and a side from them;
// the slits are narrower and the grain's cells wider, so they stand in the picture. THE LINE AND THE SIDES ARE THE
// LEAN OF THE SHEET UNDER THE ROOM'S OWN LIGHT, NO PAINT: no light is added or multiplied, so with the lamps out the
// line goes out and under a strand of one colour it takes that colour. A test or a tool sets it by setCapMetalLook;
// null hands the choice back to the page's search. Read when the glass's drawing is made.
// ON WITHOUT BEING NAMED since decision (1000), point 4, of Dec 17, with its fourth drawing's values: the search the
// page reads its look from takes it off by -capmetal, as -roundring and -hookglint do; it stands outside the word
// all. Taken off, the glass's text and what is handed to it are the head's of before it to the byte
// (tests/world-cap-metal.test.ts).
let capMetalAsked: boolean | null = null;

/** Switches the cap's metal on or off by hand; null hands the choice back to the page's search. */
export function setCapMetalLook(on: boolean | null): void {
  capMetalAsked = on;
}

/** Whether an address leaves the cap's metal on: every address but one whose look word holds -capmetal. */
export function capMetalFromAddress(search: string): boolean {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return !names.includes('-capmetal');
}

/** True while the crown's sheet is drawn as metal. */
export function capMetalOn(): boolean {
  if (capMetalAsked !== null) return capMetalAsked;
  return capMetalFromAddress(lookSearch());
}

// THE PITS, NEAR (decision (1021), points 3 and 4, of Dec 17): a trial behind the look word `nearpits`, off and
// outside the word all. Where a new mirror's pits stand broad in the picture they are read beside M2 at the same
// size: there M2's large pits are darker and greyer at the core and the pits cover more of the glass. With the word, and only
// where a pixel spans under nearPits.to of a cell, the values of the pits' own rule are others: the colour the core
// keeps, how wide a pit is drawn about its own middle, how deep a small pit is and the cores' shares. No pit is
// added, moved or taken away, and from nearPits.to on (where the far fade of the pits begins) a pit is as it was.
// A test or a tool sets it by setNearPitsLook; null hands the choice back to the page's search. Read when the
// glass's drawing is made. ON WITHOUT BEING NAMED: the search the page reads its look from takes it off by
// -nearpits, as -capmetal does the cap's metal; it stands outside the word all. Taken off, the glass's text and what
// is handed to it are the head's of before it to the byte (tests/world-near-pits.test.ts).
let nearPitsAsked: boolean | null = null;

/** Switches the near pits on or off by hand; null hands the choice back to the page's search. */
export function setNearPitsLook(on: boolean | null): void {
  nearPitsAsked = on;
}

/** Whether an address leaves the near pits on: every address but one whose look word holds -nearpits. */
export function nearPitsFromAddress(search: string): boolean {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return !names.includes('-nearpits');
}

/** True while a new mirror's pits take their near values where they stand broad. */
export function nearPitsOn(): boolean {
  if (nearPitsAsked !== null) return nearPitsAsked;
  return nearPitsFromAddress(lookSearch());
}

// The room read finely (the word fineroom). CAUSE: every ball but the one with a picture of its own mirrors the
// picture all balls share, 256 pixels a face (picture.size). In a frame of 540 lines a pixel of the film's nearest
// mirror ball (S10's, at the end of its push) sees one square of it; in a frame of 2160 lines a square stands four
// pixels wide and the mirrored room is drawn in blocks. CURE: a frame drawn whole that is over fineRoom.over lines
// high takes the shared picture a second time, fineRoom.faces a face, from the same place and with the tree left out
// in the same way, and a mirror's own sharp read (the mirror and the old silvering's clear share) is of that one, as
// many halvings up as it is wider, so that a line that fell on one square of the shared picture falls on the same
// width of the fine one. Every soft read stays with the shared picture. A frame of fineRoom.over lines or under, and
// the live app at every level, take no second picture and read as they did, to the byte. The choice hangs on the
// frame's height alone, so no frame of a shot differs from the next. On under the word all and by its own name; a
// search with -fineroom takes it off; a search with no look (a test's) leaves it off. A test or a tool sets it by
// setFineRoomLook; null hands the choice back to the page's search. Read when the glass's drawing is made.
let fineRoomAsked: boolean | null = null;

/** Switches the fine room on or off by hand; null hands the choice back to the page's search. */
export function setFineRoomLook(on: boolean | null): void {
  fineRoomAsked = on;
}

/** Whether an address asks for the fine room: the word all or fineroom in its look, and no -fineroom. */
export function fineRoomFromAddress(search: string): boolean {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return (names.includes('all') || names.includes('fineroom')) && !names.includes('-fineroom');
}

/** True while a frame drawn whole, over fineRoom.over lines high, reads its mirrors from a finer picture of the room. */
export function fineRoomOn(): boolean {
  if (fineRoomAsked !== null) return fineRoomAsked;
  return fineRoomFromAddress(lookSearch());
}

/** The fine room's values (the word fineroom): over how many lines of a frame it is taken, and how wide a face of it is. */
export const fineRoom = { over: 1080, faces: 1024 } as const;

// The die's pebbling kept fine (the word finegrain). CAUSE: the pebbling all over a pressed crown is a cloud on a
// square grid, so many cells to the cap's radius (cap.press.grainCells, capMetal.cells), left out where a cell is
// finer than a pixel. In the film's nearest view of a cap (S06, frame 599 of 2040) a cell is some 2 pixels in a frame
// of 540 lines and the pebbling is left out; some 4 in a frame of 1080 and it is faint; some 8.5 in a frame of 2160
// lines, where it stands in full and each cell reads as a square block. CURE: a frame drawn whole that is over
// fineGrain.over lines high has as many more cells to the radius as it is higher, so a cell is as many pixels wide
// as in a frame of fineGrain.over lines, and as faint. One number handed to the drawing; its text is the same. A
// frame of fineGrain.over lines or under, and the live app at every level, are as they were, to the byte. The choice
// hangs on the frame's height alone, so no frame of a shot differs from the next. On under the word all and by its
// own name; a search with -finegrain takes it off; a search with no look (a test's) leaves it off. A test or a tool
// sets it by setFineGrainLook; null hands the choice back to the page's search.
let fineGrainAsked: boolean | null = null;

/** Switches the fine pebbling on or off by hand; null hands the choice back to the page's search. */
export function setFineGrainLook(on: boolean | null): void {
  fineGrainAsked = on;
}

/** Whether an address asks for the fine pebbling: the word all or finegrain in its look, and no -finegrain. */
export function fineGrainFromAddress(search: string): boolean {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return (names.includes('all') || names.includes('finegrain')) && !names.includes('-finegrain');
}

/** True while a frame drawn whole, over fineGrain.over lines high, has its crowns' pebbling as fine in pixels as a frame of that height. */
export function fineGrainOn(): boolean {
  if (fineGrainAsked !== null) return fineGrainAsked;
  return fineGrainFromAddress(lookSearch());
}

/** The fine pebbling's value (the word finegrain): over how many lines of a frame it acts. */
export const fineGrain = { over: 1080 } as const;

/** How many times the cells of a crown's pebbling a frame has (the word finegrain): 1 unless it is drawn whole and is higher than fineGrain.over. */
export function fineGrainTimes(whole: boolean, height: number): number {
  return fineGrainOn() && whole && height > fineGrain.over ? height / fineGrain.over : 1;
}

/**
 * The near pits' values (the word nearpits). from, to: the cells one pixel spans under which a pit is wholly near
 * and from which on it is as it was (the pits' own far fade begins at pits.far[0], so a far pit is untouched).
 * keeps: what a pit's core keeps of the mirror's light, near (pits.keeps far): the same hue, darker, as M2's large
 * pits read at the same size. grow: how much wider a pit is drawn about its own middle, near. pale: how deep a
 * small pit is, near (pits.pale.least far). small, core: the cores' shares of the half width, near (pits.small.core
 * and pits.core far). Drawing 1 (decision (1023), points 2 to 4): the core a dark grey with a third of the red brown
 * left in it, [0.42, 0.3, 0.28] to [0.11, 0.098, 0.096]; the pit 1.15 times as wide; a small pit 0.38 deep for 0.5,
 * so that under the darker core it reads as deep as it did; the cores' shares stand at the far values.
 * Drawing 2 (decision (1040), part 1): the core eased, about half way back to the far core's light, the same grey:
 * [0.22, 0.196, 0.192] for [0.11, 0.098, 0.096] (at 470 px drawing 1's cores read near black, twice as dark as
 * M2's); a small pit 0.42 deep for 0.38 by the same rule, so that it reads as deep as it did. Width, count and
 * edge are drawing 1's. Read on Dec 17, the largest tenth of the pits, darkest over surround: at 470 px 0.45 off,
 * 0.17 drawing 1, 0.31 drawing 2 (M2 0.36 to 0.38); on film frame 942 of 2040 (1884 of 4080), ball 940 px, 0.61,
 * 0.41, 0.51 (M2 0.34).
 */
export const nearPits = { from: 0.22, to: 0.3, keeps: [0.22, 0.196, 0.192] as Rgb, grow: 1.15, pale: 0.42, small: 0.6, core: 0.25 };

/**
 * The cap as metal, the word capmetal; the crown's sheet alone. soft: the share of its light that is the room's soft
 * light (0.85 without the word). rough: its mirror's roughness (0.8 without). roundSoft, roundRough: the same two on
 * the round of its top, rubbed smooth. round: how far the sheet there faces up, from where the smoother metal
 * begins, is full, ends and is gone. far: it dies out between these breadths of a pixel in cap radii, so a small cap
 * does not glitter. turn: how far a boss turns the sheet (0.2 without). slit: a slit's half width in cap radii (0.03
 * without): the dark bar is 2.8 per cent of the radius. grain, cells: how far the pebble grain turns the sheet and
 * its cells to the radius (0.22 and 40 without). Drawing 1 held 0.3 and 24: the cells stood 4.4 pixels broad in the
 * app's nearest view at a 4K frame's pixels and read as a checker of squares; drawing 2 holds 0.2 and 30.
 * Drawings 1 and 2 held soft 0.5, rough 0.5, roundSoft 0.1, roundRough 0.25: the cap's brightest hundredth over its
 * median came to 1.60 (2.51 asked); drawing 3 gives the soft light a smaller share and rubs the round smoother.
 * Drawing 3 held soft 0.35, rough 0.42, grain 0.2: at film frame 599 of 2040 (1198 of 4080) the grain read as
 * hard-edged blotches, its turn swinging the smoother sheet between that room's bright and dark; drawing 4 holds
 * soft 0.45, rough 0.55 and grain 0.06, the round as in drawing 3.
 */
export const capMetal = { soft: 0.45, rough: 0.55, roundSoft: 0.05, roundRough: 0.16, round: [0.1, 0.3, 0.85, 0.97] as const, far: [0.04, 0.12] as const, turn: 0.4, slit: 0.014, grain: 0.06, cells: 30 } as const;

/** The rounder ring (above): the steps round the ring and the sides of its wire on the nearest make; the second drawing's wire, in radii of the cap. */
export const ringRound = { loop: [40, 8] as const, wire: 0.035 } as const;

/**
 * The hook's glint (above). share: how much of the steel's soft light is the room along the mirrored ray. blur: how
 * many steps under the room's softest picture that look-up is taken (0 would be the soft light itself turned about;
 * a small picture of the room, in which a window is a patch and a bulb is nothing).
 * Drawing 2 (the last): dies: the broad glint is whole on a wire that turns `dies[0]` from one pixel to the next
 * (some six pixels wide) and gone at `dies[1]` (some four), so the far wire is as it was. rough: what the steel's
 * mirror part keeps of its roughness with the word, for a narrower bright line along a wide strand; the thin wire
 * has no mirror part. soft: what the wide steel keeps of its share of soft light (steel.soft) with the word, so the
 * room's dark stands in the wire's body between the lights, as in M1 (the lead's eye, (932) 2b). thin: what the
 * soft light of the thin wire keeps, whole on a wide wire and this on a thin one: an even steel grey, the mean of
 * the near wire, where the thin wire was chalk white ((932) 2c).
 */
export const hookGlint = { share: 0.5, blur: 2, dies: [0.5, 0.75] as const, rough: 0.5, soft: 0.3, thin: 0.5 } as const;

// THE STANDING CAP (decision (759), point 2, of Dec 16): the cap's three cures are on for every visitor, with no
// word given. They were tried behind a look word each ((745), point 5) and ruled in by the lead's eye on the fir and
// at the door: capfir (the crown's share of the bulbs' pool on a ball with its own picture, raised), capcrown (a
// dark in the crown's pressed places) and caploop (the crown's ring a little wider, its top where it was, and its
// wire greyer). The numbers are `capCures` below. No address reads these names any more.
// THE CAP AS IT WAS is kept by hand: setCapCure(cure, false) draws the glass's text, what is handed to it and the
// shapes of before the cures, to the byte (tests/world-cap-cures.test.ts holds their sums); null hands the choice
// back, which is on. The choice is read when the glass's drawing and its shapes are made.
export const CAP_CURES = ['capfir', 'capcrown', 'caploop'] as const;
export type CapCure = (typeof CAP_CURES)[number];
const capCureAsked: Record<CapCure, boolean | null> = { capfir: null, capcrown: null, caploop: null };

/** Switches one of the cap's cures off or on by hand (a test, a tool: the cap as it was); null hands the choice back, which is on. */
export function setCapCure(cure: CapCure, on: boolean | null): void {
  capCureAsked[cure] = on;
}

/** True while one of the cap's cures is drawn: always, unless a hand has switched it off. */
export function capCureOn(cure: CapCure): boolean {
  return capCureAsked[cure] ?? true;
}

/**
 * The cap's three cures, standing (above). firPool: what stands for brass.ownPool, the
 * crown's share of the bulbs' pool on a ball with its own picture. crownDark: how much of the light the field
 * between the crown's bosses loses, the bosses' tops keeping theirs; it dies out with the pressing where a cap is
 * too far for it to be drawn. loop: the crown's ring and its middle's height, which together are what they were
 * (0.784 of the cap's radius), so the loop's top and the hook's foot stay; O1's ring is 0.49 of the cap's radius
 * to its outer edge (MEASURED on the tiles, Dec 16), this one 0.49 where it was 0.468. grey: how far the crown's
 * wire is turned from the brass toward its own grey.
 */
export const capCures = {
  firPool: 0.6,
  crownDark: 0.35,
  loop: { ring: 0.462, over: 0.322, grey: 0.3 }
} as const;

export const ornamentSettings = {
  /**
   * What is built today, one list for the fir and the door (the lead's ruling of 10:30 AM MT, Dec 13): each row a
   * design of a family with the finishes it stands in; design null is the family's plain ball, the door's own
   * word for a ball with no design named. An ornament of a tree is drawn real where its family, design and finish
   * stand in a row (./build.ts, isReal), and the door for one ornament alone draws the same rows (./door.ts,
   * kit/REQUESTS.md row 99); every other keeps its stand-in in the fir and is refused at the door. Every colour
   * and size of the catalogue goes with a row. The designs Mercury and Matte are the smooth ball (the lead's word
   * of 4:17 AM): their look is their finish. Ribbed is the ball with its ribs (`ribs` below) and Quilted the ball
   * with its diamonds (`quilt` below). Teardrop is the drop (`drop` below), the first of the shaped family. Starry Night and Snow Scene have a picture that is not built. The design Mercury is not the finish Mercury
   * (`mercury` below: the old silvering), which every row but the ribbed ball's stands in; no ribbed ball in it
   * has been drawn and seen.
   */
  built: [
    { family: 'glass', design: null, finishes: ['Mirror', 'Satin', 'Glitter', 'Mercury'] },
    { family: 'glass', design: 'Mercury', finishes: ['Mirror', 'Satin', 'Glitter', 'Mercury'] },
    { family: 'glass', design: 'Matte', finishes: ['Mirror', 'Satin', 'Glitter', 'Mercury'] },
    { family: 'glass', design: 'Ribbed', finishes: ['Mirror', 'Satin'] },
    { family: 'glass', design: 'Quilted', finishes: ['Mirror', 'Satin', 'Glitter', 'Mercury'] },
    { family: 'shaped', design: 'Teardrop', finishes: ['Mirror', 'Satin', 'Glitter', 'Mercury'] },
  ] as readonly { family: string; design: string | null; finishes: readonly string[] }[],
  /**
   * The ribs of the design Ribbed, read off O2's ribbed ball (REASONED): round lobes that run from the cap to the
   * foot with a narrow crease between each two, as a blown mould leaves them.
   * designs: the designs that wear them. count: lobes round the ball. deep: how far a crease lies inside the
   * ball's round at its waist, a share of the radius; the crests stay on the round, so a ribbed ball is never
   * larger than a smooth one, and the creases grow shallow toward cap and foot as the lobes grow narrow.
   * crease: the share of a lobe's half width, from its crest, that is a plain round; past it the lobe turns over
   * into the crease, so the crease is a soft line and not a cut.
   * fine: a lobe narrower than the first number of pixels is drawn smooth, one wider than the second in full.
   * ends: toward the cap the lobes run out into plain glass between these two heights (shares of the radius from
   * the middle), the quilting's own two; left out, the lobes run to the very top. Toward the foot they run whole
   * in either case, and the creases meet there in a point, as on a moulded ball (the decisions of 6:49 and
   * 7:53 AM MT, Dec 16). Why: a lobe's flank leans as steeply under the cap as at the waist (by these numbers
   * 0.035 * 2 * 20 / pi = 0.446 at every height, 24 degrees), so each crease ran whole into the cap's teeth with
   * hard bright slivers in the gaps. MEASURED at the door (Mirror Gold, 640 px): the run-out moves two bands of
   * the picture and nothing between them; with the foot kept, the band under the cap alone. Which two heights
   * O2's ball has is NOT KNOWN; these are the quilting's.
   * How it is made: the ball's own corners are drawn in by the lobe where the level has enough of them (the near
   * level: 60 round, three to a lobe), and every pixel reads the lobe's own slope for the way it faces. It costs
   * no triangle.
   */
  ribs: { designs: ['Ribbed'] as readonly string[], count: 20, deep: 0.035, crease: 0.85, fine: [1.6, 4] as const, ends: [0.85, 0.96] as readonly [number, number] | undefined },
  /**
   * The quilting of the design Quilted, read off O2's quilted ball (REASONED): diamonds that stand on their
   * points, row over row round the ball, each a low pyramid of four flat faces with its point in its middle and
   * a sharp furrow along each of its sides.
   * designs: the designs that wear it. count: diamonds round the ball in a row; the rows stand half a diamond
   * apart, each row offset by half a diamond, and a diamond is as tall as it is wide wherever it stands, so the
   * diamonds grow small toward cap and foot. deep: how far a furrow lies inside the ball's round at the waist, a
   * share of the radius; the points stay on the round, and the furrows grow shallow as the diamonds grow small.
   * ends: toward cap and foot the quilting runs out into plain glass, between these two heights (shares of the
   * radius from the middle). fine: a diamond narrower than the first number of pixels is drawn smooth, one wider
   * than the second in full.
   * How it is made: as the ribs. The ball's own corners are drawn in where the level has enough of them (the near
   * level: 60 round, four to a diamond), and every pixel reads its face's own slope. It costs no triangle.
   */
  quilt: { designs: ['Quilted'] as readonly string[], count: 15, deep: 0.05, ends: [0.85, 0.96] as const, fine: [3, 8] as const },
  /**
   * The drop of the design Teardrop, read off O3's drop (REASONED): a blown drop, round at its foot, widest under
   * its middle, its shoulder turning in and then running nearly straight up to the cap, with no hollow anywhere.
   * designs: the designs of this shape. wide: its greatest width, in widths of its size. O3's drop is 3.1 of its
   * cap's width across, and the kit gives the shaped ornaments the balls' own caps (kit/02-SUBJECT.md, the table
   * of families): with a Medium ball's cap that is 0.9 of a Medium ball's width, and the other sizes keep the
   * share. The cap's width follows the glass at every size (capWidth in ./balls.ts): a Small drop does not wear
   * the Small ball's wide cup. tall: its height from its foot to its top under the cap, in the same widths (O3: 1.45 of its own
   * width). waist: how far down from its top its widest place lies, a share of that height. turn: the share of
   * the shoulder's height, from the widest place up, over which the glass turns from upright into its straight
   * run. neck: how wide the glass is at its top, in cap radii: the cap's skirt rests on it.
   * How it is made: it is the ball's own corners, each ring moved to the drop's outline (the ball's lower half is
   * the drop's foot, its upper half the shoulder and neck), with the outline's own slope for the way the glass
   * faces. It costs no triangle and no draw more than a ball, wears the ball's cap, loop and hook, and takes every
   * finish the glass has. It hangs by its top where its stand-in's top was, and is shorter than its stand-in
   * (1.3 for 1.5) and wider (0.9 for 0.8), inside the room the placing rule keeps for it (one width across).
   */
  drop: { designs: ['Teardrop'] as readonly string[], wide: 0.9, tall: 1.3, waist: 0.61, turn: 0.54, neck: 0.85 },
  /**
   * The door's picture. plain: the family whose plain ball is drawn when no design is named. size: the size drawn
   * when none is named. ground: the ground when none is named, six digits. fov: the lens, degrees tall, straight
   * on and level with the middle of what is drawn. fill: the share of the frame's shorter side that the longer
   * side of the box round ball, cap and loop takes (no hook is drawn). studio: the layer the door's studio stands
   * on, which the ball's own pictures see and the lens does not. seed: the number the marks of the door's ball are
   * laid by. shown: in the finish Mercury a design whose show look is an approved picture of a ball that is not
   * worn (O2, O3) is laid by a number of its own, one whose worn lacquer is next to none, so that the door shows
   * its picture's wear and not that of O1's fourth tile; in every other finish it keeps the door's one number.
   * glitter: the number the door's ball is laid by in the finish Glitter. The flakes lie in drifts laid by the
   * ball's number (glitter.drift), and under the door's one number a drift turns the flakes of one place off the
   * overhead lamp: a dark branching mark above the middle, the same in all ten colours (MEASURED on the tiles:
   * the darkest block there 0.19 to 0.33 of the upper half's mean, where O1's own ball reads 0.63). This number is
   * of the same quarter as the door's (the loop keeps its turn) and was picked at the desk, REASONED and not yet
   * drawn: of the hundred numbers 3, 7 ... 399 the one whose drifts take the least from the light at their
   * darkest place on the face, by a reckoning of the drifts against the door's three lamps.
   * tilt: how far a drift tilts the Glitter's flakes at the door, in place of glitter.drift.tilt; left out, the
   * door's ball keeps the room's. Half the room's: the door's studio is three lamps in a dim room, and a drift that
   * turns a place off a lamp falls darker there than in any room of the film. REASONED by the same reckoning (the
   * darkest place keeps about twice the light) and not yet drawn.
   * lean, copy: how far a flake leans from the glass at the door and how many halvings down its copy of the
   * studio is read, in place of glitter.lean and glitter.copy; left out, the door's ball keeps the room's. The
   * numbers of the Glitter's first drawing, under which main's first tiles stood: with the room's narrower lean
   * and sharper copy every flake shows the door's dim studio between its three lamps, and the ball's middle falls
   * dark whatever the drifts do (MEASURED at the door with the number and the tilt above: the middle of the band
   * 0.62 to 0.70 of the upper half's mean in Red, Gold and Champagne, where 0.80 is asked). The decision of
   * 6:49 AM MT, Dec 16. They are handed to the door's ball alone and read in the Glitter's branch alone: no ball
   * of a room or of the film is drawn by them.
   */
  door: { plain: 'glass', size: 'Medium', ground: '1C1C1F', fov: 8, fill: 0.8, studio: 1, seed: 7, glitter: 203, tilt: 0.35, lean: 0.3, copy: 6, shown: { Mercury: 80, Teardrop: 44 } as Readonly<Record<string, number>> },
  /**
   * The door's studio, which the ball shows and the lens does not see: a room of the kind O1's and O1g's mirror
   * balls show (read off them by the dressing builder, REASONED; the lead's word of 10:27 AM MT, Dec 13). A dim
   * room with three large soft lamps about the ball: one overhead, one to the left, one to the right; a floor the
   * lamps light most under the ball; the lens on its stand in the middle, small and dark, before a dark wall with
   * a darker doorway. The ball's middle is 0, 0, 0 and the lens looks along -z from +z; metres.
   * box: the room, its low and high corners. The wall at the low z is the paper behind the ball, in the ground's
   * own colour, which the ball shows at its rim.
   * wall: the side walls and the wall behind the lens, at the floor and at the ceiling (they lighten upward, where
   * the overhead lamp spills). ceiling: its tone. floor: `far` away from the ball and `near` more right under it,
   * falling off over `reach` metres.
   * door: the darker doorway in the wall behind the lens: its middle across and its foot over the floor, its
   * width and height, the share of the wall's tone it keeps, and how wide its soft edge is.
   * lamps: each its middle, its size across and up, its light at its hot middle, and `flat` for the one that lies
   * level overhead (the others are turned to the ball). A lamp has a hot middle that falls to its edge (the
   * lead's word of 11:22 AM MT, Dec 13): hot: where on the sheet the middle is (-1 to 1 across and up; across runs
   * toward the lens on the left lamp and away from it on the right), falls: the width of the bell it falls by, in
   * half widths and half heights, low: the share of the light the sheet keeps far from the middle. The side
   * lamps are wide and stand past the ball's own plane, so that the glass is lit to its rim at the left and the
   * right as O1's is. soft: the share of a lamp's half width over which its edge runs out, and the share of its
   * light the edge keeps: 1 is a sheet cut clean at its edge, as the third variant's is (the lead's word of
   * 1:07 PM MT, Dec 13: the first variant's clean edge, the second's fall inside the panel and its reach round
   * the rim, and the room between the lamps dim, not black). A sheet's dimmest place is still brighter than the
   * wall behind it, so every edge of it shows.
   * stand: the lens's stand, at the lens's own distance: the body's width and height about the lens's line, the
   * column's width down to the floor, how far the three feet spread, and its tone (near the doorway's own, so
   * that it is no figure of its own in the glass).
   */
  doorStudio: {
    box: { low: [-2.4, -0.7, -2] as const, high: [2.4, 1.9, 2.6] as const },
    wall: { low: [0.026, 0.0245, 0.023] as Rgb, high: [0.076, 0.0725, 0.067] as Rgb },
    ceiling: [0.076, 0.0725, 0.067] as Rgb,
    floor: { far: [0.026, 0.0245, 0.023] as Rgb, near: [0.1, 0.0965, 0.089] as Rgb, reach: 0.9 },
    door: { at: [0.05, 0] as const, size: [1, 1.15] as const, keeps: 0.3, soft: 0.12 },
    lamps: [
      { name: 'overhead', at: [0.1, 0.62, 0.2] as const, size: [1, 0.8] as const, light: [6.5, 6, 5.36] as Rgb, flat: true, hot: [0, 0.2] as const, falls: [0.34, 0.48] as const, low: 0.05 },
      { name: 'left', at: [-0.9, 0.2, -0.15] as const, size: [2.2, 1] as const, light: [6.5, 6, 5.36] as Rgb, flat: false, hot: [0.7, 0.2] as const, falls: [0.19, 0.42] as const, low: 0.022 },
      { name: 'right', at: [0.9, 0, -0.05] as const, size: [1.9, 1.2] as const, light: [5.2, 4.81, 4.29] as Rgb, flat: false, hot: [-0.65, 0.1] as const, falls: [0.19, 0.42] as const, low: 0.022 },
    ],
    soft: { edge: 0.04, keeps: 1 },
    stand: { body: [0.09, 0.07] as const, column: 0.012, feet: 0.16, tone: [0.008, 0.008, 0.008] as Rgb },
  },
  /**
   * The show look of each design: the finish, colour and size a design is shown in where nothing else is said (a
   * design's tile; the door, for a named design, takes from here every word the address leaves out and tells it
   * back). One row for each of the catalogue's 40 designs, in the catalogue's order, every word as the catalogue
   * spells it. key: the approved picture the row was read from (references/approved/KEYS.md); sheet: what that
   * picture shows of the design, in plain words. Where the picture's colour is none of the catalogue's ten, the
   * nearest is named and `sheet` says so. Read from the pictures by the dressing builder, REASONED; the lead rules.
   */
  show: [
    { design: 'Mercury', finish: 'Mercury', colour: 'Gold', size: 'Medium', key: 'O2', sheet: 'a gold ball of speckled mercury glass' },
    { design: 'Matte', finish: 'Satin', colour: 'Forest', size: 'Medium', key: 'O2', sheet: 'a green ball with a soft sheen' },
    { design: 'Starry Night', finish: 'Satin', colour: 'Navy', size: 'Medium', key: 'O2', sheet: 'a dark blue ball with silver stars and dots' },
    { design: 'Ribbed', finish: 'Pearl', colour: 'Champagne', size: 'Medium', key: 'O2', sheet: 'a pale ribbed ball with a pearly sheen' },
    { design: 'Quilted', finish: 'Mirror', colour: 'Silver', size: 'Medium', key: 'O2', sheet: 'a silver ball of mirrored facets' },
    { design: 'Snow Scene', finish: 'Clear', colour: 'Pearl', size: 'Medium', key: 'O2', sheet: 'a clear ball with a small green tree on snow inside' },
    { design: 'Teardrop', finish: 'Mercury', colour: 'Burgundy', size: 'Medium', key: 'O3', sheet: 'a deep red mirrored drop with fine specks' },
    { design: 'Spire', finish: 'Mirror', colour: 'Gold', size: 'Medium', key: 'O3', sheet: 'a gold mirrored spire' },
    { design: 'Onion', finish: 'Mirror', colour: 'Ice Blue', size: 'Medium', key: 'O3', sheet: 'a teal mirrored onion with gold bands; the catalogue has no teal' },
    { design: 'Icicle', finish: 'Clear', colour: 'Silver', size: 'Medium', key: 'O3', sheet: 'a clear twisted icicle' },
    { design: 'Bell', finish: 'Mercury', colour: 'Silver', size: 'Medium', key: 'O3', sheet: 'a silver bell of speckled mercury glass' },
    { design: 'Acorn', finish: 'Mercury', colour: 'Gold', size: 'Medium', key: 'O3', sheet: 'a copper acorn of speckled mercury glass; the catalogue has no copper' },
    { design: 'Star', finish: 'Satin', colour: 'Champagne', size: 'Medium', key: 'O3', sheet: 'a pale star with a soft sheen and a glitter line along its edge' },
    { design: 'Heart', finish: 'Mirror', colour: 'Red', size: 'Medium', key: 'O3', sheet: 'a red mirrored heart' },
    { design: 'Nutcracker', finish: 'Satin', colour: 'Red', size: 'Medium', key: 'O4', sheet: 'a painted wooden soldier in a red coat and a black hat' },
    { design: 'Reindeer', finish: 'Satin', colour: 'Gold', size: 'Medium', key: 'O4', sheet: 'a standing deer of aged brass' },
    { design: 'Gingerbread', finish: 'Satin', colour: 'Gold', size: 'Medium', key: 'O4', sheet: 'a glazed brown biscuit man with white icing; the catalogue has no brown' },
    { design: 'Santa', finish: 'Glitter', colour: 'Red', size: 'Medium', key: 'O4', sheet: 'a red glass Santa with white glitter trim' },
    { design: 'Snowman', finish: 'Frosted', colour: 'Pearl', size: 'Medium', key: 'O4', sheet: 'a white felt snowman with a red scarf and a black hat' },
    { design: 'Angel', finish: 'Pearl', colour: 'Pearl', size: 'Medium', key: 'O4', sheet: 'a white porcelain angel with gold edges' },
    { design: 'Rocking Horse', finish: 'Satin', colour: 'Burgundy', size: 'Medium', key: 'O4', sheet: 'a cream painted horse with a dark red saddle and rocker' },
    { design: 'Robin', finish: 'Frosted', colour: 'Red', size: 'Medium', key: 'O4', sheet: 'a felt robin with a red breast and a feather tail' },
    { design: 'Pine Cone', finish: 'Frosted', colour: 'Pearl', size: 'Medium', key: 'O5', sheet: 'a brown cone with white tips' },
    { design: 'Orange Slice', finish: 'Clear', colour: 'Gold', size: 'Medium', key: 'O5', sheet: 'a dried slice of orange the light comes through; the catalogue has no orange' },
    { design: 'Cinnamon', finish: 'Satin', colour: 'Red', size: 'Medium', key: 'O5', sheet: 'brown cinnamon sticks tied with red and white twine, a star anise on them' },
    { design: 'Berries', finish: 'Mirror', colour: 'Red', size: 'Medium', key: 'O5', sheet: 'a sprig of glossy red berries with two leaves' },
    { design: 'Wood Star', finish: 'Satin', colour: 'Pearl', size: 'Medium', key: 'O5', sheet: 'a star of pale raw wood' },
    { design: 'Straw Star', finish: 'Satin', colour: 'Champagne', size: 'Medium', key: 'O5', sheet: 'a star of straw bound with red thread' },
    { design: 'Reflector', finish: 'Mirror', colour: 'Blush', size: 'Medium', key: 'O6', sheet: 'a pink mirrored ball with a silver dish pressed into its front' },
    { design: 'Stencil', finish: 'Mirror', colour: 'Ice Blue', size: 'Medium', key: 'O6', sheet: 'a pale blue green mirrored ball with white bands and leaves, worn' },
    { design: 'Starburst', finish: 'Mirror', colour: 'Silver', size: 'Medium', key: 'O6', sheet: 'silver rods from one middle, a coloured bead on each' },
    { design: 'Clip Bird', finish: 'Mercury', colour: 'Silver', size: 'Medium', key: 'O6', sheet: 'a silver glass bird on a clip, with a tail of white fibres' },
    { design: 'Striped Top', finish: 'Mirror', colour: 'Gold', size: 'Medium', key: 'O6', sheet: 'a gold mirrored top with red and green bands' },
    { design: 'Glass Cone', finish: 'Mercury', colour: 'Gold', size: 'Medium', key: 'O6', sheet: 'a pale gold glass cone, its silvering worn' },
    { design: 'Photo Frame', finish: 'Satin', colour: 'Gold', size: 'Medium', key: 'O7', sheet: 'a brushed gold ring round a photograph' },
    { design: 'Year', finish: 'Pearl', colour: 'Pearl', size: 'Medium', key: 'O7', sheet: 'a white glazed disc with a gold rim and the year in gold' },
    { design: 'First Christmas', finish: 'Pearl', colour: 'Pearl', size: 'Medium', key: 'O7', sheet: 'a cream glazed star with stamped letters' },
    { design: 'Tiny Globe', finish: 'Clear', colour: 'Pearl', size: 'Medium', key: 'O7', sheet: 'a clear dome with a cabin and a tree on snow inside' },
    { design: 'Handprint', finish: 'Frosted', colour: 'Pearl', size: 'Medium', key: 'O7', sheet: 'a disc of matt white clay with a hand pressed into it' },
    { design: 'Monogram', finish: 'Satin', colour: 'Gold', size: 'Medium', key: 'O7', sheet: 'a disc of brushed brass with a letter cut into it' },
  ] as readonly { design: string; finish: string; colour: string; size: string; key: string; sheet: string }[],
  /**
   * The three levels of one ball with its hardware, picked by how many pixels its width takes in the picture:
   * the near level from `nearFrom` up, the far level under `midFrom`. Each line is what a level is turned from:
   * the ball's segments round and rings down; the cap's segments round; the loop's steps and sides; the hook's
   * steps, sides and strands (two strands are the twisted pair, one is a single wire as thick as both).
   * reach: how far past the ball's own round its cap, loop and hook may stand (metres), for telling whether any
   * of it is in the picture.
   * The far ball is 20 round and 10 down (decision (771), point 2, of Dec 16; it was 12 and 6): at the first view
   * at laptop size a Medium ball is some 21 pixels wide and a Large 28, both under `midFrom`, and on a pale ball
   * with a bright rim the twelve corners read at plain size. Its cap, loop and hook are as they were.
   */
  levels: {
    nearFrom: 150,
    midFrom: 36,
    reach: 0.05,
    shapes: [
      { round: 60, rings: 30, cap: 72, loop: [20, 5], hook: [44, 8, 2] },
      { round: 28, rings: 14, cap: 28, loop: [8, 3], hook: [12, 3, 1] },
      { round: 20, rings: 10, cap: 8, loop: [4, 3], hook: [5, 3, 1] },
    ] as const,
  },
  /**
   * The cap, read off M1, M2 and O1g: a pressed brass cup over the ball's neck. width: how wide it is for each
   * size of ball. In the approved pictures a cap is 0.41 of a Small ball's width (M1) and 0.30 of a Large one's
   * (M2, O1g). The Small one is M1's: 0.41 of 50 mm. The Medium and the Large stand at 0.29 and 0.25 of theirs.
   * style: which of the two caps a size wears: the plain cup of M1 or the crown of M2 and O1g, whose skirt
   * is cut into pointed tabs.
   * The rest are shares of its radius. For the crown: how tall it stands over the ball's top, the rolled rim's
   * thickness, how far under the ball's top its tabs' tips reach, how far out they lean there (flare), and the
   * neck of glass inside either cap (neck: its radius; neckFoot: how far under the ball's top it runs, so that
   * it meets the glass of every size). roll: the round the crown's flat top turns over into its side with.
   * The crown is read off the tiles O1, O1g and O2 (MEASURED on the door at 384 px, the cap 75 px wide): 0.77
   * to 0.83 of its radius from its tips to its top, its side straight; O1's skirt is cut into nine broad tabs
   * by thin slits that run nearly to the rim, each tab flat, pressed with a motif and ending in a point, and
   * they hang down over a neck of glass. The top stands where the loop holds it (see the loop), so the height
   * comes from below (the lead's order of 2:14 PM MT, Dec 13): the tabs hang `under` below the ball's top and
   * lean out by `flare` to lie on the shoulder. 0.75 from tips to top; more would stand in the glass (a Medium
   * ball's glass lies 0.188 of the cap's radius under its top at 1.12 of that radius, a Large one's 0.160).
   * The tabs are a rule on the sheet where it is drawn and cost no corner (tabs): count, how many round; scallop,
   * how high over the tips the slits run; slit, a slit's half width; tip, the height over which a tab narrows to
   * its point, and point, its half width there; facet, how flat a tab lies (1 a flat leaf, 0 the round wall);
   * dark, what is taken from the sheet in a slit: over the points a slit is the dark inside of the cap, between
   * them the sheet is cut through where the cut is wider than a pixel and a half, and the neck of glass shows.
   * press: the pressing of each tab, a rule as well: a figure of four bosses (a leaf, a smaller one on either
   * side, a bud under it) raised from a field. turn: how far the bosses turn the way the sheet faces; hollow:
   * what the field between them loses to the dark that lies in it, against the bosses' rubbed tops (the mean of
   * a tab is kept); grain: how far the pebbling of the die, which
   * is all over the crown, turns the way the sheet faces and how far it lightens and darkens it, and grainCells, how many pebbles to the cap's radius.
   * A pressing finer than a pixel is left out and its mean kept.
   * cup: the plain cup's own. M1's is squat: 0.38 of its own width from its foot to its top, which is 0.76 of
   * its radius: `tall` over the ball's top and `under` below it, where a ball of 50 mm lies under a cap of
   * 20.5 mm (25 less the root of 25 squared less 10.25 squared is 2.2 mm, 0.215 of 10.25). turn: the round its
   * flat top turns over into the straight side with. foot: how far its foot's edge turns in. loop: the plain
   * cup's loop keeps the wire it was taken with beside M1, and its middle's height (see the loop).
   */
  cap: {
    width: { Small: 0.0205, Medium: 0.0195, Large: 0.0225 } as Readonly<Record<string, number>>,
    style: { Small: 'plain', Medium: 'crown', Large: 'crown' } as Readonly<Record<string, 'plain' | 'crown'>>,
    cup: { tall: 0.545, under: 0.215, turn: 0.15, foot: 0.035, loop: { over: 0.33, wire: 0.042 } },
    tall: 0.57,
    roll: 0.08,
    rim: 0.03,
    under: 0.18,
    flare: 1.12,
    scallop: 0.54,
    tabs: { count: 9, slit: 0.03, tip: 0.17, point: 0.09, facet: 0.7, dark: 0.9 },
    press: { turn: 0.2, hollow: 0.3, grain: 0.22, grainCells: 40 },
    neck: 0.8,
    neckFoot: 0.32,
  },
  /**
   * The loop on the cap, shares of the cap's radius: the ring's radius, how far its middle stands over the cap's
   * top, and the wire's radius. The tiles' loop stands 0.91 to 0.98 of the cap's radius over the cap (MEASURED: O1
   * 0.91, M1 0.95, O2 0.98); this one 0.81, where it stood 0.66. The loop's top is held where it was, 1.382 of the
   * cap's radius over the ball's top (cap.tall and these three together): the film aims by it (loopOver in
   * src/scenes/filmDriver.ts), with or without a look word, so the cap is the lower by as much as the loop is the
   * taller and no ball or lens moves. The crown's wire is O1's, 0.028 where it was 0.042 (the lead's order of
   * 2:14 PM MT, Dec 13): the loop's middle stands the higher by as much as the wire is the thinner, so its top
   * is held, and the place in it where the hook rests (hookFoot) is 0.028 of the cap's radius higher (0.27 mm
   * on a Medium ball, 0.32 on a Large one). The plain cup's loop keeps its own (cap.cup.loop).
   */
  loop: { ring: 0.44, over: 0.344, wire: 0.028 },
  /**
   * The hook: two wires twisted, a curl through the loop below and a curl over the twig's stem above. strand: one
   * wire's radius. curl: the radius of each curl, to the pair's middle line. The lower curl runs from `lower[0]`
   * to `lower[1]` degrees about its middle, the upper from `upper[0]` to `upper[1]`. twist: turns of the pair in a
   * metre (M1 shows a turn in about 4 mm). short: the least length from the loop's top to the upper curl's middle;
   * a hook whose stem is nearer stands above it. reach: the farthest stem a hook leans to; past it the hook stands
   * straight up into the needles. wire: the length of a seated hook's wire (M1's ball hangs close under its twig,
   * the loop's top about a cap's height under the stem): a real ball hangs as far over its stand-in's place as
   * brings its wire to this, and never under it. thin: a wire (this one and the loop's) is drawn by the room's soft light alone
   * where its face turns `thin[1]` or more from one pixel to the next (a wire some six pixels wide or thinner) and
   * as a mirror where it turns `thin[0]` or less (some twenty five wide or more): a thin mirror glitters in single
   * pixels of fire and bulb, as the hook's edge did beside M1.
   */
  hook: { strand: 0.0003, curl: 0.0027, lower: [205, 360] as const, upper: [0, 235] as const, twist: 250, short: 0.0058, reach: 0.03, wire: 0.008, thin: [0.12, 0.5] as const },
  /** The stem of a drawn twig, for the hook to lie over (the fir's own number, src/world/tree/fraser.ts). */
  stem: 0.0017,
  /**
   * The mirror finish: silvered glass under a clear lacquer of the ball's colour.
   * lacquer: what the mirror keeps of each colour of light. The ball's colour is taken as a hue (its strongest
   * part made 1), raised to `power` (under 1 lets a little of the other colours through, so a bright thing shows
   * pale in a red ball as in M1) and weighed by `gain`. hues: a catalogue colour whose lacquer has a hue of its
   * own, not the colour's (linear, strongest part 1). Gold glass: by `power` and `gain` its mirror keeps 0.95,
   * 0.55, 0.15 of red, green and blue, read off O1g and M2 (the lead's step B of 1:03 AM MT, Dec 13). The
   * catalogue's colour stays as it is, for every other finish and for the interface.
   * glass: the share of light the bare glass face gives back head on; it rises to all of it at a low angle, which
   * is the white of the rim. wave: how far the blown glass's slow waves turn a mirrored line (radians, about) and
   * how many of them lie round the ball.
   * Old glass, read off M2 and M1. pits: brown specks where the silver is gone, to a ball: how many cells round,
   * the share of cells that may hold one, a pit's half width at its largest as a share of a cell (`least` of that
   * at the smallest, and most are small: a pit's own chance is raised to `skew`), and what its core keeps of each
   * colour of the mirror. core: the share of its half width that is whole; from there it pales to nothing at its
   * edge (M2's pit is a dark core in a paler fringe). thick: a pit is there where the glass passes its middle by
   * no further than this (cells), and `edge` is the share of that over which it ends: a wide edge drew whole
   * pits as pale smears. rag: how far the outline is pushed in and out (in half widths) by a cloud of so many
   * cells along a half width; fine: the same of a finer cloud (a strong fine cloud drew thorns).
   * dash: the share of the small pits drawn out, and how many times as long as wide at the most and at the least.
   * lay: all of a ball's pits lie nearly one way, as M2's dashes do; `stray` is how far one turns from it (0: all
   * one way), `oval` how many times as long as wide a pit is that is no dash, and a dash takes `gains` of its
   * shape in length and the rest out of its width. pale: M2's small pits are paler than its large: a pit under
   * `from` of the largest width is `least` as deep, one from `to` on wholly deep, and the large are no dashes.
   * small: a small pit is flat across: its core is this share of its half width under `from` of the largest
   * width, and `core` above from `to` on. split: the share of pits
   * a bare line cuts across, and that line's width in half widths. fields: the pits stand in fields with bare
   * places between: a slow cloud, `across` cells to a ball radius, holds none under `from` and all from `to`; of
   * the pits of a bare place the share `bare` stands all the same. far: as a ball grows small all its pits fade:
   * from where a pixel spans the first of these (in cells: a ball about 245 px across in the picture, at 52
   * cells round) to none at the second (about 163 px), so that a far ball does not glitter. (M2, by the sheet's read with its ball 1,075 px
   * across: widths 0.28% to 1.12% of the ball, 0.47% at the middle; core 0.33, 0.19, 0.18 of the glass beside
   * it, the whole place 0.52, 0.39, 0.37; 6.3 places to a per cent of the disc in its thickest field, and 3.4
   * when it is shrunk to a ball 381 px across: a count holds only between two balls of one width.)
   * mottle: the silvering is not even: slow clouds, so many round the ball, take this share of the mirror
   * away (deep) and give this share of the room's soft light in its place (haze). dust: pale specks lying on the
   * shoulder and on the cap's top, as M1 has them: single, each anywhere in its own cell and of its own size.
   * cells: how many cells lie along one ball radius of the upper side laid flat; size: a speck's half width at
   * its largest, as a share of a cell (the smallest is three tenths of it, and most are small); the share of
   * cells that hold one rises from none at the height `from` to `share` at `to` (heights in radii over the
   * ball's middle; the rise is squared, so the dust is thick under the cap and thin a third of the way down);
   * a speck gives back this much of the room's soft light. hairs: a few short hairs among them: one cell of
   * theirs is `every` cells of the specks; the share of those that hold one; a hair's half length from and to,
   * and its half width, as shares of its own cell; how much of a speck's light it gives.
   * Both shares stand at 0 today and no dust is drawn: the one mend of the second step showed no speck at the
   * close lens, so the dust waits for the third step (0.6 and 0.35 were the shares of that mend). The mottling
   * is in, not seen in any pair: nothing is claimed for it until a picture shows where it lies.
   * rim: toward its edge the ball is seen through more lacquer: inside `wide` (the cosine of
   * the angle to the eye) the lacquer's colour deepens by up to `deep` (a power) and what is kept falls to `keeps`.
   * pale (decision (547), the one fault of the balls at the first view): the mirror shows a bright light paler.
   * MEASURED at the first view (1440 by 900, 800 lamps): the brightest third of a Mirror gold stood at saturation
   * .47 where the approved golds' stands at .26 and our Satin's at .32 since satin.pale; the brightest third of a
   * Mirror red at hue 12, an orange, where the approved reds' stands at -4 and the red asked at 355: gold balls
   * with yellow lights and red balls with orange ones, since the light a ball in the fir reads stands near
   * 1, 0.65, 0.37 and the lacquer dyes it again. The darkest and the middle third agreed with the approved. So,
   * as satin.pale does: a share of what the mirror reads (the room and the bulbs) is drawn to its own greatest
   * part before the lacquer colours it, `body` where that greatest part is `from` or less (the scene's light,
   * before the exposure), `sheen` where it is `to` or more, an even step between. The greatest part is kept, so a
   * ball's value stays where it stood and a dark room leaves a dark ball. The old silvering (Mercury) reads the
   * same light and takes the same share; the glitter and the satin are not touched. The step ends at 0.6 and not
   * at the satin's 0.9: a mirror's bright third reads a light near 0.45, and with 0.9 it took a third of the
   * share (the first drawing: the golds' brightest third .39, the reds' hue 9). MEASURED with the word on, the
   * second drawing: the Mirror golds' brightest third .34 and .35, as the Satin's .34, their whole .42 and .44
   * from .54 and .55; the Mirror reds' brightest third hue 6, their whole 5 from 8; no value moved (.62, .60).
   * A setting of the look, not a law of glass. on: the one word: false, the mirror shows its light as it reads
   * it, and the glass's drawing text is the same to the letter as before the word was born. ON by the lead's
   * word on the sheet of the second drawing (decision (552), point 3).
   */
  mirror: {
    lacquer: { power: 0.6, gain: 0.95, hues: [{ of: '#C9A24B', hue: [1, 0.4022, 0.0461] as Rgb }] },
    glass: 0.04,
    wave: { turn: 0.012, count: 5 },
    pits: {
      cells: 52, share: 1, size: 0.46, least: 0.18, skew: 2.2, keeps: [0.42, 0.3, 0.28] as Rgb, core: 0.25, thick: 0.34, edge: 0.03,
      rag: [0.45, 1.5] as readonly [number, number], fine: [0.05, 4] as readonly [number, number],
      dash: [0.5, 3.6, 2.2] as readonly [number, number, number], split: [0.2, 0.35] as readonly [number, number],
      lay: { stray: 0.35, oval: 1.3, gains: 0.25 }, pale: { from: 0.45, to: 0.75, least: 0.5 }, small: { core: 0.6, from: 0.25, to: 0.5 },
      fields: { from: 0.36, to: 0.56, across: 2, bare: 0.12 }, far: [0.3, 0.45] as readonly [number, number],
    },
    mottle: { cells: 7, deep: 0.1, haze: 0.05 },
    dust: { cells: 80, share: 0, size: 0.2, gives: 0.8, from: 0.33, to: 0.92, hairs: { every: 8, share: 0, reach: [0.05, 0.1] as readonly [number, number], thick: 0.012, gives: 0.7 } },
    rim: { wide: 0.5, deep: 1.2, keeps: 0.62 },
    pale: { on: true as boolean, body: 0, sheen: 0.9, from: 0.2, to: 0.6 },
  },
  /**
   * The finish Mercury: antique silvering (kit/02-SUBJECT.md line 64: "mottled, speckled, darker patches"), read
   * off O2's gold ball and O3's red drop by the dressing builder (REASONED; the lead's word of 1:49 PM MT, Dec 13).
   * It is the mirror with its age laid over it: a rule on the glass, with no triangle, no texture and no draw more.
   * One rule gives both pictures: in a pale lacquer it is bright and milky with brown specks (O2), in a deep one
   * dark with pale specks (O3).
   * lacquer: as the mirror's, from the mirror's own hues.
   * thin: an old lacquer of a light colour lies thin and lets the silver through. From the lacquer's brightness
   * `from` to `to` it gains up to `white` of white: the gold is a pale champagne on its lamps. deep: the turn reads
   * how deep the asked colour itself is, not its hue alone: a colour whose own brightness is under the first lies
   * thick whatever its hue (Forest and a deep teal are of a bright hue and deep), one over the second as its
   * lacquer's brightness says (the gold stands over it, and every paler colour of the catalogue).
   * thick: a deep lacquer (under `from`) lies thick: it colours the mirror `over` times over and keeps `keeps` of
   * it, and has `veil` of the milk's veil: the red drop is deeper than a new mirror of its colour, and not milky.
   * milk: old silver is not clear. `soft`: the share of the mirrored room read from a copy halved `copy` times,
   * so a lamp's edge is soft; `veil`: the share of the room's soft light the glass gives over all, in the
   * lacquer's own colour, so that the mirrored dark is a gold and not a black.
   * worn: slow clouds where the silvering is thin, as the mirror's mottle and stronger: so many round the ball,
   * the share of the mirror they take away, the share of the room's soft light they give in its place.
   * spots: places where the silver is gone, at three widths. cells: how many cells across the ball for each;
   * share: the share of cells that hold one where they stand thickest (a slow cloud says where they are many and
   * where none, so they stand in clusters); size: a spot's half width, a share of its cell; the widest are
   * ragged. gives: a spot shows the lacquer lit by the room's soft light, this much of it, coloured `deep` times
   * over: so it is a brown speck on a gold ball's mirrored lamp.
   * chips: places where the lacquer is gone and the silver shows uncoloured: cells across the ball, the share of
   * cells that hold one, its half width, and how much of the uncoloured mirror it gives. They are the white
   * specks of O3's drop.
   * rim: as the mirror's.
   * wall: the silvering stands inside a wall of clear glass, which is the ball's dark edge: it begins where the
   * glass faces the lens by `from` (1 square on, 0 at the outline) and its edge is `soft` wide. It mirrors the
   * room as plain glass does and gives `gives` of the lacquer in the room's soft light. The silvering flakes
   * first along that edge: for `flakes` inside it the spots stand `thick` (1: as thick as in their clusters).
   * bare: the worn lacquer of O1's fourth tile: the lacquer is gone in places and the silver stands bare there,
   * grey and dull: a matte face lit from all its side of the room, as the crown's sheet is. share: the least and
   * the most of a ball's face its one ragged place would take if all the wear lay in it (the pixels inside 0.85
   * of the radius, the place toward the lens): a number of the ball between the two, by the ball's own number,
   * even over the balls; O3's drop has none. main: the share of a ball's wear that lies in that one place; the
   * rest is spread over the whole ball in lesser patches and flecks. silver: the grey of the bare silver. mirror:
   * the share of the soft copy of the room it gives, the rest what falls on a matte face. cells: the cells across the
   * ball of the clouds that tear its edge; torn: how far they move the edge, in the place's half width; tears: how
   * much of the tearing each of its three clouds is, the widest first (the middle one is as wide as a flake); edge:
   * how soft the edge. at: how low and how high on the ball the middle of the place lies (-1 the foot, 1 the top).
   * lesser: the lesser patches, where a slow cloud stands over a height: the cloud's cells across the ball, the
   * height on a ball not worn (over all the cloud reaches: none) and on the most worn, how far the tearing clouds
   * move their edge. flecks: flecks of silver over the whole ball at two widths, in clusters: cells across the
   * ball and the share of cells that hold one on the most worn ball, the wider and the finer; how far the widest
   * spots' clouds push a wider fleck about in its cell, and (ragged) how far the middle spots' clouds, finer than
   * a fleck, push its parts about, the wider and the finer: no fleck is a round dot. flakes: the fine flakes the edges are torn in, silver off
   * the edge and lacquer left inside it: cells across the ball, the share of cells that hold one at the edge, a
   * flake's half width in its cell (the flecks' too), how far from the edge they reach in the place's half width, and how
   * ragged they are, as the flecks.
   * left: islands of lacquer left inside the place: cells across the ball, the share of cells that hold one, an
   * island's half width in its cell, and how bright the lacquer left in the silver is in the light that falls on
   * it. tarnish: the silver is whole `wide` inside its edge (in the place's half width) and darker by `dark` at
   * the edge; a grain of round dark places, `cells` cells across the ball, `grain` deep; slow blotches, `blotches` across the ball, with
   * `blotch` of the edge's tarnish; warm: the colour the tarnish turns the silver.
   */
  mercury: {
    lacquer: { power: 0.6, gain: 0.95 },
    /**
     * A pit of the old silvering, as its looks were approved, round and soft: the share of cells that hold one, its
     * size as a share of a cell (the cells are the mirror's, so many round the ball), and what it keeps of each
     * colour. All three are its own: a change to a new mirror's pits moves none of them.
     */
    pits: { share: 0.8, size: 0.34, keeps: [0.42, 0.27, 0.13] as Rgb },
    thin: { from: 0.4, to: 0.6, white: 0.75, deep: [0.24, 0.36] as readonly [number, number] },
    thick: { over: 1.3, keeps: 0.5, veil: 0.08 },
    milk: { soft: 0.7, copy: 3, veil: 0.9 },
    worn: { cells: 5, deep: 0.5, haze: 0.3 },
    spots: { cells: [70, 30, 12] as readonly [number, number, number], share: [0.7, 0.5, 0.4] as readonly [number, number, number], size: [0.32, 0.34, 0.44] as readonly [number, number, number], gives: 0.65, deep: 1.8 },
    chips: { cells: 40, share: 0.12, size: 0.3, gives: 1.1 },
    rim: { wide: 0.5, deep: 0.4, keeps: 0.85 },
    wall: { from: 0.48, soft: 0.08, gives: 0.18, flakes: 0.25, thick: 1.5 },
    bare: {
      share: [0, 0.23] as readonly [number, number],
      silver: [0.78, 0.73, 0.73] as readonly [number, number, number],
      mirror: 0.35,
      cells: 20,
      torn: 1.2,
      edge: 0.03,
      at: [0, 0.45] as readonly [number, number],
      main: 0.5,
      tears: [0.42, 0.43, 0.15] as readonly [number, number, number],
      lesser: { cells: 8, none: 0.95, most: 0.64, torn: 0.5 },
      flecks: { cells: [30, 64] as readonly [number, number], share: [0.9, 0.8] as readonly [number, number], rag: 0.9, ragged: [1, 0.7] as readonly [number, number] },
      flakes: { cells: 84, share: 0.9, size: 0.5, band: 0.55, ragged: 1 },
      left: { cells: 18, share: 0.45, size: 0.45, bright: 1.2 },
      tarnish: { wide: 0.45, dark: 0.55, grain: 0.6, mean: 0.21, cells: 84, blotch: 0.6, blotches: 9, warm: [1, 0.94, 0.88] as readonly [number, number, number] },
    },
  },
  /**
   * The satin finish, read off O1 and O1g: a lacquer of the ball's colour that scatters. No line of the room shows
   * in it: a lamp is a soft patch, the dark of the room a soft band.
   * lacquer: what the lacquer keeps of each colour of light: the catalogue's colour taken as a hue (its strongest
   * part made 1), raised to `power` and weighed by `gain`, as the mirror's; no colour has a hue of its own here.
   * wide: the gleam about the mirrored line is a bell this wide (radians, its standard width). copy: the gleam is
   * read from a small copy of the picture of the room: the one this many halvings over a face of one pixel (3: a
   * face of eight pixels, some eleven degrees a pixel), which is part of the bell's width.
   * gleam: the share of that gleam the lacquer gives back in its own colour. soft: the share it gives of the soft
   * light that falls on it from all the room, in its own colour. white: the share of the gleam it gives back
   * uncoloured, head on and at the lowest angle (the pale edge of the patches in O1).
   * points (decision (455), with the balls' gleam): the strand's bulbs as small sharp points in the ball, in the
   * bulbs' own light and none of the lacquer's, so that a warm white strand burns white in a Champagne ball (the
   * approved's golds are pale glass with white sparkle; ours stood as smooth caramel, saturation .58 for .32).
   * on: the one word: false, the ball carries its points as before (ballGleam.points and ballGleam.white).
   * It stands off for Release A (decision (473)): the points fall on the rim, since the strand is behind the
   * balls, and at a plain screen they join into a bright ring round the ball.
   * wide: the least width of a point in pixels, round in the picture (the lacquer spreads it; the mirror's own
   * least, lights.least). burns: how many times brighter a bulb's glass is than the picture holds: a point spread
   * wider than the bulb is dimmed only by what is left over that. gain: the share of the bulb's drawn light a
   * point carries. With the strand off there are no points. Most of the points stand near the ball's rim: the
   * strand is in the fir behind the ball, and a bulb a degrees from straight behind shows at cos(a / 2) of the
   * radius.
   * most, apart, through, white and keep (decisions (525) and (532), the second drawing of the points, the word
   * still off): THE POINTS ARE NOT MIRRORED. They are placed by a rule of the look, so that they keep to the
   * body; a lacquered ball lets no light through, and no glass shows the strand so. The reason: a round mirror
   * shows a bulb that stands a degrees from straight behind the ball at cos(a / 2) of its radius, and the strand
   * is all behind and beside the ball, so a true mirror carries it only
   * from 0.64 of the radius to the rim: with the rim faded the points stood as bright arcs at 0.7 of the radius
   * (the first sitting of (525)). So the points are no mirror's: a point stands where the eye's own line, gone on
   * through the ball and leant outward by `through` radians at the rim (in the share of the face's lean), passes
   * the bulb. The bulb straight behind the ball stands in its middle, one 70 degrees off at 0.7 of the radius on
   * its own side. keep: the share of the radius from which a point fades and at which it is gone: none on the
   * outer fifth. most: how many bulbs the Satin's own list holds, the nearest first; apart: the least angle in
   * degrees, seen from the ball's middle, between two bulbs of that list, so that two close together are one
   * point and no blot. The list stands in the row past the places the other glass reads, so no other glass sees
   * one bulb more. burns is 12 where the first drawing had 60: at a plain screen a ball is some 26 pixels wide
   * and a point spread to its least width is dimmed to a third, a soft speck; at twice the pixels it is whole.
   * white: the share of a point drawn to its own greatest part, as the pale draws the sheen: the warm white
   * strand's points stood cream (254, 227, 181 on the screen at the second sitting) where the approved's are
   * white; a coloured set's points keep their hue, paler. At 0.6 the points burnt to white blots and the Matte
   * kind's median saturation fell to .28, under its bar of .30 (the third sitting); it stands at 0.3. A setting
   * of the look, not a law of glass.
   * pale (decisions (485) and (499), the golds at the first view): the satin shows the light it reads paler. The
   * Champagne lacquer is pale already (0.80, 0.71, 0.53), but the light a ball in the fir reads, the warm strand's
   * and the room's, stands near 1, 0.65, 0.37, so the ball stood as smooth caramel (the Matte kind's median
   * saturation .58 where the approved's pale champagne has .32). A share of the wide gleam is drawn to its own
   * greatest part before the lacquer colours it, and the share goes by how bright the gleam is: body where its
   * greatest part is from or less (the scene's light, before the exposure), sheen where it is to or more, an even
   * step between. So the sheen goes pale and the body stays gold; one share for both (0.54, the first drawing)
   * made a pewter of the whole ball. The soft light takes the body's share. The greatest part is kept, so the
   * ball's value stays where it stood, and a dark room leaves a dark gold ball: with the lamps out the gleam is
   * dim all over and the body's share is all there is. A setting of the look, not a law of glass. on: the one
   * word, turned on by the lead's decision (518) on the second drawing's sheet: false, the satin shows its light as
   * it reads it, and the glass's drawing text is the same to the letter as before the word was born.
   */
  satin: {
    lacquer: { power: 0.6, gain: 0.8 }, wide: 0.17, copy: 3, gleam: 0.9, soft: 0.08, white: [0.04, 0.3] as readonly [number, number],
    points: { on: false as boolean, wide: 1.2, burns: 12, gain: 1, most: 40, apart: 14, through: 1.75, white: 0.3, keep: [0.7, 0.8] as readonly [number, number] },
    pale: { on: true as boolean, body: 0.25, sheen: 0.9, from: 0.2, to: 0.9 },
  },
  /**
   * The glitter finish, read off O1 and O1g: the ball's lacquer under a coat of fine flakes, each a small mirror
   * of the ball's colour lying its own way. The flakes stand in a field of the ball's own (kit/03-METHOD.md: a
   * stable sparkle field in object space): no clock, lens or pixel is in where a flake is or how it lies.
   * lacquer: what a flake and the lacquer under it keep of each colour of light, as the satin's.
   * cells: the cells of the field to the ball's radius at the finest, one flake to a cell (140: a flake of a
   * quarter of a millimetre on the Medium ball). pixels: the fewest pixels across a cell: where the finest would
   * be narrower, cells of twice the width are drawn in their place, and so on, `doublings` times at most; past
   * that the flakes run into the wide gleam they make together. lean: how far a flake leans from the glass
   * (radians, the width of the bell). spark: how far one flake's brightness stands from another's (0: all alike;
   * 1: from none to five times the mean, few of them bright). grain: the share of the flakes' light that the
   * drawn flakes carry; the rest is the even gleam of the many that are finer than any drawn (O1's glitter is a
   * fine even grain with few flakes one can tell apart).
   * copy: a flake reads the room from the copy of its picture this many halvings over a face of one pixel. bulb:
   * the bell a lit bulb is in a flake (radians).
   * gives: the share of its light a flake gives back; white: how much of that uncoloured. soft: the share of the
   * room's soft light the lacquer under the flakes gives. thin: the flakes do not lie evenly: a slow cloud of
   * `cells` to the radius takes up to `deep` of them. rim: how far the glass is turned from the lens (1 less the
   * cosine) where the flakes begin to run into their gleam, and where they all have. edge: where (by the same
   * measure) the flakes begin to stand in one another's way, and what they keep of their light at the very edge.
   * hue: the hue a flake lays on the light it gives back, over the lacquer's: a little warm, as O1's glints are.
   * lacquer.hues: a catalogue colour whose flakes have a hue of their own, as the mirror's lacquer has (linear):
   * gold glitter is a copper in O1g, redder than the gold of its mirror. Its strongest part stands over 1: by
   * `power` the gold flakes give back 1.18 times what a red ball's give of the red light, as O1g's ball is the
   * lighter of the two beside O1's (MEASURED, the discs' means in linear light, the reference cut as the door
   * frames its own: O1g 0.333, 0.167, 0.068 and O1 0.285, 0.050, 0.046).
   * drift: the flakes lie in drifts: slow clouds, `cells` of them to the ball's radius, each tilting its flakes
   * one way by about `tilt` radians, with a lesser drift of 2.7 times the count in it. The dark of the room then
   * stands in the ball in ragged places.
   * The third drawing (decision (250), point 4, read off O1 again): the flakes lean less (0.19) and the drifts
   * tilt them more, so the ball has wide bright places and dark ones, several of each, and its brightest ring
   * stands at twice its middle or more (O1: 3.1 times). faces: toward the rim the flakes one sees are those
   * turned to the lens; at the very edge the glass's line is bent to the lens by this share of its length, from
   * edge[0] on, so the rim mirrors the room beside the ball and is no darker than the middle (O1: 0.070 over
   * 0.046). white 0.14: the glints of a red ball are paler (green over red toward O1's 0.17); the gold's hue is
   * set so that its ball stands at O1g's mean. bulb 0.04: a lit bulb stands in fewer flakes and four times as
   * bright in each. glint: the share of a lit bulb's light that a flake gives back uncoloured, off its own clear
   * face: so in the fir a flake that mirrors a bulb is a pale point and not a red one. copy 5: a flake reads a
   * softer room, so a dark place of the ball has a soft edge and is not a cut-out. loose: a few flakes lie loose
   * (`share` of them) and lean `times` as far as the rest: in a dark place one of them finds a lamp and stands
   * alone as a glint, as O1's dark places are sown with them.
   * MEASURED through the door (640 px, final, 32 samples, the eleven kept look words on; Dec 14): the red ball's
   * mean 0.291, 0.051, 0.045 (O1 0.285, 0.050, 0.046), green over red 0.18 (O1 0.17); its brightest ring 2.2
   * times the mean of its three middle rings (the first drawing 1.8, the second 1.2); its rim 0.069 over a middle
   * of 0.056; the gold ball's mean 0.333, 0.167, 0.066 (O1g 0.333, 0.167, 0.068). In the fir at 96 px across
   * (hang 445, preview, 6 samples): 84 points with red over 0.9 and green over 0.5 of full where the second
   * drawing had 30, the palest 254, 216, 200 of 255; none is white.
   * pale (decision (367), point 6; the word -flakehue takes it off): the flake's warm hue stands whole where the
   * lacquer's own saturation (1 less its least part over its greatest, as `lacquerOf` gives it) is pale[1] or
   * more; at pale[0] or less it is the lacquer's own, `own` times over white (the note on own below), and
   * between the two it passes from the one to the other. The catalogue's lacquers stand at: Red 0.93, Burgundy 0.83,
   * Gold 0.78, Navy 0.71, Forest 0.70; Ice Blue 0.36, Blush 0.36, Champagne 0.34; Silver 0.07, Pearl 0.07. The
   * first five stand over pale[1] and are drawn as they were, to the byte. MEASURED through the door before it
   * (640 px, preview): Silver drawn at hue 32 and saturation 0.17 (a pewter), Ice Blue at hue 65 (a grey green),
   * Blush at hue 15 (a copper). own: under pale[0] the flake's hue is the lacquer's own, this many times over
   * white (white alone, a first read, left Ice Blue at hue 165 and Blush at 8 under the door's warm light).
   * value (the word -flakevalue takes it off): the lacquer is weighed by its colour's greatest part over that of
   * the colour `of` (the catalogue's red, which so stands at 1 and is not moved), raised to `power`: Silver
   * 1.18, Ice Blue 1.25, Champagne 1.30, Blush 1.30, Pearl 1.40. A colour with a listed hue of its own (the gold)
   * is not weighed. value.dark (decision (436), point 2): a colour darker than the measure is weighed by the
   * gentler `power` (Burgundy 0.71, Forest 0.64, Navy 0.61), and `white` times what the weight takes off is taken
   * from each part of the lacquer, never under nothing: the flake's white share is not the lacquer's, so a plain
   * weight left it standing and Navy drew near black with grey flakes (at the door hue 253, saturation .09, where
   * the unweighed row read 232 and .155), Forest a little yellow (104 where 116).
   */
  glitter: {
    lacquer: { power: 0.6, gain: 0.9, hues: [{ of: '#C9A24B', hue: [1.32, 0.43, 0.105] as Rgb }] }, cells: 140, pixels: 1.6, doublings: 5, lean: 0.19, spark: 0.9, grain: 0.75,
    copy: 5, bulb: 0.04, glint: 1, loose: { share: 0.08, times: 3.5 }, gives: 0.7, white: 0.14, soft: 0.12, thin: { cells: 3, deep: 0.35 }, drift: { cells: 2.4, tilt: 0.7 }, rim: [0.93, 1], edge: [0.5, 0.8], faces: 0.7, hue: [1, 0.86, 0.74], pale: [0.4, 0.65] as readonly [number, number], own: 1.2, value: { of: '#B3121E', power: 0.5, dark: { power: 0.3, white: 0.25 } },
    /**
     * The glitter shows a bright light paler (fault 3 of the Release A line: the glitter's sparkles are orange where
     * the approved's are white). A lit bulb in a flake comes back uncoloured so that the brightest stand as white
     * points, but the bulb's own light is warm, and so were the points. With the word on, what a flake gives back
     * is drawn to its own greatest part where it is bright, before the lacquer colours it: the law of mirror.pale
     * and satin.pale, on the one finish that had none. sheen: the share drawn where the light is bright; from, to:
     * the light (greatest part) between which the share comes in. on: the one word. It is on since decision
     * (576), after four sittings: red, Silver, Ice Blue and Pearl, the room lit and its lamps out. With it false
     * the glass's drawing text is the same to the letter as before the word was born.
     */
    whiten: { on: true as boolean, sheen: 0.9, from: 0.2, to: 0.6 },
    /**
     * The pale glitter's body (fault 6 of the Release A line: a visitor who asks for Silver is given a brown-grey
     * ball, 33/.41/.50 for the 213/.05/.82 asked). A flake mirrors the room, and the room is warm; on a strong
     * colour that is the ball's own warmth, on a pale one it is the whole of its colour. With the word on, the
     * room's light in a pale ball's flakes, and the soft light on its lacquer, are drawn to their own greatest
     * part at every brightness, by `share` times the ball's paleness (one less the `strong` of `pale` above): a
     * Silver or a Pearl takes the whole share, an Ice Blue about half, a red none. It acts only while the pale
     * glitter's own hue is on (-flakehue takes both off). on: the one word. It ships ON by the lead's decision
     * (585), after four sittings: Silver, Pearl, Ice Blue and Blush with the room lit, the first view as it opens
     * (where no pixel moves, for the balls dealt there are strong colours), and Silver and Ice Blue with the lamps
     * out. With it false the glass's drawing text is the same to the letter as before the word was born.
     */
    body: { on: true as boolean, share: 0.7 },
    /**
     * The pale glitter's ground (a debt of the body's word: every pale glitter ball is dark for its name, value
     * .50 to .53 where .82 to .95 is asked; a visitor who asks for Pearl is given a mid grey). Under its flakes a
     * ball's lacquer gives back a share of the room's soft light (`soft` above); a pale lacquer gives back more
     * of it than a strong one. With the word on that share is raised by `share` times the ball's paleness (one
     * less the `strong` of `pale` above): a Silver or a Pearl takes the whole of it, an Ice Blue about half, a
     * red none. The light is the lacquer's colour, so a Pearl, whose lacquer is the lighter, rises more than a
     * Silver. It acts only while the pale glitter's own hue is on (-flakehue takes it off). on: the one word:
     * false, the glass's drawing text is the same to the letter as before the word was born.
     */
    ground: { on: false as boolean, share: 0.5 },
  },
  /**
   * The lit bulbs in the glass (04-LOOK: every ball mirrors the bulbs near it). The picture every ball shares has
   * no tree in it, so each ball is told the bulbs nearest to it and mirrors each as a round point where its
   * mirrored line passes the bulb. most: how many bulbs a ball is told. reach: the farthest bulb a ball mirrors,
   * metres from its middle; from `fade` of that on a bulb grows dim. gain: a bulb's light in the mirror as a share
   * of the light it is drawn with. least: the least width of a point in pixels: a smaller one is drawn that wide and
   * as much dimmer, so a far ball keeps its points without glittering.
   */
  lights: { most: 8, reach: 0.5, fade: 0.6, gain: 1, least: 1.2 },
  /**
   * What cap, loop and hook take of the strand's bulbs near them, read from the look unit's pool
   * (src/world/lights/pool.ts) on every ball but the one with its own picture, which holds the bulbs in that
   * picture. sheet: the share of a bulb's light the pressed sheet takes whatever way it faces; the rest it takes by
   * how squarely it faces the bulb. wire: the share a wire takes, whatever way it faces (it is thinner than a few
   * pixels, as the strand's own wire). far: the share both take of the far light, which comes from no one way.
   * The metal's own colour is laid over all of it.
   */
  pool: { sheet: 0.3, wire: 0.5, far: 0.3 },
  /**
   * The brass of the cap and the loop, read off M1 and M2: a dull pressed sheet, not a mirror. It is the darker
   * old brass of the tiles (O1, O1g, O2, O3) since the lead's order of 1:07 PM MT, Dec 13, and matte since the
   * lead's order of 2:14 PM: the crown's soft light is what falls on it from all its side of the room (five soft
   * reads, four of them leant `lean` degrees from the way the sheet faces), so its front holds its colour where
   * it faces a dark place; no black patch, and brass again in the fir. The plain cup keeps the brass it was
   * taken in beside M1 on Dec 12 (83b7802), a finish of its own (cup.colour, cup.rough, cup.soft, cup.softKeeps,
   * cup.patina), read the one way it faces as then. ownPool: the share of the bulbs' pool the crown's matte sheet
   * takes on a ball that has its own picture (the hero, the nearest balls): such a ball's brass read none of the
   * pool before, since its picture holds the bulbs, but a bulb in a small soft copy of a picture lights no matte
   * sheet, and the cap stood a dark lid among lit needles. A ball that shares the room's picture takes the pool
   * whole, as before. colour: what it
   * keeps of each colour of light. capRough, wireRough: how rough the sheet and the loop's wire are (0 a mirror,
   * 1 chalk). soft: the share of the sheet's light that is the room's soft light and not a mirrored line. patina:
   * how much darker the sheet's dark patches are, and how many of them lie round the cap. marks: the fine marks of
   * the press round the cap: how many to its height, and how far they turn a mirrored line. wire: what the
   * crown's loop keeps of the brass's colour (the plain cup's loop keeps its own). MEASURED on O1's first two
   * tiles, the loop's pixels at four times the door's size: median (126,108,94) and (119,100,88). At 1 this
   * loop's median would stand near (135,117,82), at 0.6 it stood at (112,97,68).
   * cup: what the side of the plain cup wears beside, as M1's does: fine scratches in sheaves and one scuffed
   * patch. sheaves: how many sheaves lie round the cup; lines: the most hairlines to each side of a sheaf's middle
   * one; gap: how far apart they lie, thick: a line's width, reach: a line's half length from and to (all three in
   * cap radii). bright: a bright line's light as a share of the brass in the room's soft light; dark: what a dark
   * line keeps. scuff: the patch's half size round the cup and up it, in cap radii. hairs: the patch is a knot of
   * dark hairlines: up, how many run up the cup across the patch; across, how many cross them at a slant; lean,
   * how far the upright ones lean at most (radians, both ways together); haze, how much the patch dims the brass
   * under them.
   */
  brass: {
    colour: [0.5, 0.44, 0.27] as Rgb, capRough: 0.8, wireRough: 0.45, soft: 0.85, softKeeps: 0.7, lean: 60, ownPool: 0.2, patina: 0.4, patches: 5, marks: 90, marksTurn: 0.02, wire: 0.75,
    cup: {
      colour: [0.8, 0.62, 0.36] as Rgb, rough: 0.7, soft: 0.44, softKeeps: 0.6, patina: 0.4,
      sheaves: 12, lines: 3, gap: 0.03, thick: 0.007, reach: [0.05, 0.17] as readonly [number, number], bright: 1.7, dark: 0.45,
      scuff: [0.32, 0.24] as readonly [number, number], hairs: { up: 15, across: 4, lean: 0.3, haze: 0.14 },
    },
  },
  /**
   * The steel of the hook's wire (M1 shows it grey beside the brass loop): its colour as a mirror and how rough it
   * is. soft: the share of its light that is the room's soft light and not a mirrored thing (a drawn wire is satin:
   * without it the sides turned to the dark fir go black and the wire reads thinner than it is); softKeeps: how
   * much of that soft light it gives. edge: a wire (this one and the loop's) is never taken as turned farther from
   * the eye than this (the cosine), so its edge does not mirror a whole bulb in one pixel.
   */
  steel: { colour: [0.62, 0.63, 0.65] as Rgb, rough: 0.5, soft: 0.5, softKeeps: 1, edge: 0.4 },
  /**
   * The picture of the room the mirror shows. One picture is taken from the tree's middle with the tree and all
   * that hangs on it left out, and every ball reads it along its mirrored line as that line meets the room's walls.
   * The ball that is largest in the picture takes a picture of its own from its own middle, with the tree in it,
   * once it is `ownFrom` pixels wide. size: a face's width in pixels, the shared one and the own one. at: how high
   * up the tree the shared one is taken, as a share of the tree's height. near: the nearest thing an own picture
   * shows, metres from the ball's middle.
   * A film frame and a still take the pictures they need anew, all six faces, at their own time. The live app
   * takes one face a frame and shows a picture once it is whole; every: seconds of the scene's clock the live app
   * keeps a picture before it begins the next. ownAt: the quality levels at which the live app takes a ball's own
   * picture at all. onceAt: the quality levels at which the live app takes the shared picture once and keeps it:
   * at the build, and anew when the room, the lamps or a switch changes, and at no other time, so that a steady
   * frame takes no face; lowSize: a face's width in pixels of the shared picture at those levels. A film frame and
   * a still are not of the live app: they keep `size` and their six faces a frame at every level.
   */
  /**
   * The film's glints (the look's `fx.glints`, src/film/looks.ts GLINTS): a small four-rayed flash that comes and
   * goes on each real ball as the lens or the tree turns, as the approved draft draws it
   * (references/drafts/film-draft-02/src/film.js 236 to 240, fx.js 9 to 34). WRITTEN, NOT DRAWN: every number
   * below is the draft's, read off its text, and none has been seen in a picture of the built film.
   * on: off. While it is off nothing of it is built and no picture moves (./glints.ts, ./build.ts).
   * phase, turn, rate, spread: what the flash's wave is made of: the ball's own place in it, the lens's turn round
   * the tree, the seconds, the ball's own offset. sharp: the wave's power; floor: under it no flash.
   * at: where the flash stands on the ball, in radii right of and above its middle.
   * reach: the rays' length as a share of the frame's height, at rest and what a full flash adds (5 and 11 of the
   * draft's 540 px). scale: that length times the pixels a metre takes at the ball in a frame 540 high over
   * `one`, held between `least` and `most`. ray: the rays' lean in radians and their width as a share of their length.
   * colour, alpha: the flash's light. faces: a ball that faces the lens by less than `from` has none; `gain` times
   * that facing, at most 1, is its share. dark: the share of a flash kept with the tree's bulbs out.
   */
  glints: {
    on: false as boolean,
    phase: 3, turn: 11, rate: 1.1, spread: 20, sharp: 16, floor: 0.04,
    at: [-0.32, 0.36] as const,
    reach: [5 / 540, 11 / 540] as const,
    scale: { one: 190, least: 0.7, most: 2.2 },
    ray: { lean: 0.2, wide: 0.075 },
    colour: [1, 0.96, 0.88] as Rgb,
    alpha: 0.85,
    faces: { from: 0.12, gain: 2.5 },
    dark: 0.35,
  },
  picture: { size: 256, ownSize: 512, ownFrom: 150, at: 0.45, near: 0.012, far: 30, every: 0.25, ownAt: ['high', 'medium'] as readonly string[], onceAt: ['low'] as readonly string[], lowSize: 128 },
  /**
   * The balls' gleam (decision (367), point 4; the word -ballgleam takes it off), read off S1e's balls beside ours
   * at the first view (MEASURED Dec 14: a Mirror Red of ours had 39 in 100 of its disc under a quarter of its
   * mean, its darkest tenth at 0.006 of its brightest where the approved's stand at 0.05 to 0.09; a Satin ball
   * of ours 3 to 4 bright points where the approved's have 20 to 31). It moves no ball that has a picture of its
   * own (the door's, and the widest in the fir once it takes one): that picture holds the lit fir and its bulbs.
   * fir: the crown in the shared picture's place is the lit fir and not its shade alone: over its own colour
   * times the scene's level it gives back the light of all the bulbs together where the ball hangs (the look
   * unit's far light, read once a pixel) in this colour, the lit needles' own (warm, as the fir stands about its
   * bulbs in the first view). With the strand off it is the shade as before. body: a new mirror's lacquer gives
   * back this share of the soft light that falls on it from the lit fir and the room, in its own colour (the
   * satin's gives 0.08 and the glitter's 0.12 of it); the old silvering does not. most: the bulbs a ball is told,
   * in place of `lights.most`; the low level, which takes its picture once, keeps `lights.most`. points: the
   * share of a bulb's light that a Satin ball carries as a small point where its mirrored line passes the bulb,
   * as a Mirror ball does, over its wide gleam; white: how much of that point is uncoloured (drawn round in
   * the picture instead, a third read, such a point stood as beads along a small Mirror ball's rim: not taken).
   * fine: the most texels of the shared picture a Mirror ball reads to one pixel: a ball narrower than that
   * asks reads a smaller copy of the picture (a ball 44 pixels wide read 12 to a pixel and showed stairs).
   */
  ballGleam: { fir: [0.08, 0.1, 0.035] as Rgb, body: 0.25, most: 16, points: 0.6, white: 0.5, fine: 2 },
  /**
   * The tree in the shared picture's place, where a mirrored line runs into the crown: the crown is a cone a little
   * inside the tree's outline (share), a metre of it hides this much (thick), and it shows as this colour times
   * the level the scene hands the ornaments.
   */
  crown: { share: 0.9, thick: 9, colour: [0.012, 0.022, 0.012] as Rgb },
  /**
   * The study of one ball alone (./study.ts), beside O1 and O1g: the grey paper behind it; the studio round it,
   * which the lens does not see and the ball does: a tone overhead, one underfoot and one level with the ball,
   * each running softly into the next, the dark where the lens itself stands (a share kept of the tone, inside
   * `lensWide` degrees of the lens's own line), and the paper from `paperFrom` degrees off the line behind the
   * ball; the soft lamp upper left and the strip to the right (each its middle, its size across and up, and its
   * light), both turned to the ball; the lens (how far off, how far over the ball's middle it looks, its angle).
   */
  study: {
    grey: [0.034, 0.033, 0.04] as Rgb,
    room: { far: 3, over: [0.85, 0.83, 0.79] as Rgb, under: [0.34, 0.33, 0.31] as Rgb, level: [0.17, 0.17, 0.17] as Rgb, lensKeeps: 0.15, lensWide: 26, paperFrom: 62 },
    lamp: { at: [-0.62, 0.55, 0.6] as const, size: [0.85, 0.85] as const, light: [1.7, 1.66, 1.58] as Rgb },
    strip: { at: [0.95, 0.1, 0.45] as const, size: [0.3, 1.1] as const, light: [1.2, 1.17, 1.12] as Rgb },
    lens: { distance: 0.39, over: 0.008, fov: 14 },
  },
} as const;

export type OrnamentSettings = typeof ornamentSettings;

/**
 * The crown's ring on the nearest make as the shape builds it (ballShape, the loop), in cap radii: its middle's
 * height over the ball's top, its radius, its wire's. The aged brass reads it for the ring's inner side.
 */
export function crownRing(): readonly [number, number, number] {
  const S = ornamentSettings;
  const cure = capCureOn('caploop') ? capCures.loop : null;
  const thick = ringRoundDrawing() === 2;
  return [S.cap.tall + (cure ? cure.over : S.loop.over), (cure ? cure.ring : S.loop.ring) + (thick ? ringRound.wire - S.loop.wire : 0), thick ? ringRound.wire : S.loop.wire];
}
