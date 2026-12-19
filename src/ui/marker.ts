// Where the bar and the name tag of a chosen ornament go.
//
// The bar (Move, Duplicate, Remove) sits over the ornament and the tag under it. The corner controls lie above the
// bar, so a bar that would come under one of them could not be pressed: an ornament near the top of the tree on a
// phone had its Remove under the lights-out control. Only there the bar is turned: it goes under the ornament and
// the tag under the bar. Everywhere else both stay where they always were.
//
// A control may be taller than the turn is long: the zoom pill of a sheet stands upright at the right edge, three
// presses high, and a bar turned under an ornament beside it still had its Remove under the pill. Where the page
// says how much room there is (`room`), a bar that is covered both over and under the ornament is moved sideways,
// by as little as clears the control, and stays inside the room.

/** A box of the window, in CSS pixels. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface MarkerPlace {
  /** True when the bar is turned: under the ornament, not over it. */
  under: boolean;
  /** The bar's foot when it is over the ornament, its head when it is under. */
  barY: number;
  /** The head of the tag. */
  tagY: number;
  /** The bar's middle: the ornament's, but where the bar was moved sideways to clear a control. */
  barX: number;
}

/** The gap between the ring and the bar, and between the ring or the bar and the tag, in rem. */
export const BAR_GAP_REM = 0.8;
export const TAG_GAP_REM = 0.55;
/**
 * How long after the sheet's height has changed the controls' boxes are read anew on every frame, in ms: the zoom
 * pill glides to its place over 0.22 s (src/ui/ui.css), and a box read on the way is not where it comes to stand.
 */
export const ABOVE_GLIDE_MS = 300;
/** How near a control the bar may come before it is turned, in rem: the touch field of a button reaches past the bar. */
export const CLEAR_REM = 0.25;

/**
 * `x`, `y` the middle of the ornament and `r` the ring's radius; `bar` the bar's size; `controls` the boxes of the
 * controls that lie above the bar, the ones not shown left out. `room` is the part of the window the bar may stand
 * in (on a sheet: the picture above the sheet); with none the bar is over the ornament or turned under it and is
 * never moved sideways, as the page always did.
 */
export function markerPlace(
  x: number,
  y: number,
  r: number,
  rem: number,
  bar: { width: number; height: number },
  controls: readonly Box[],
  room?: Box,
): MarkerPlace {
  const foot = y - r - BAR_GAP_REM * rem;
  const head = y + r + BAR_GAP_REM * rem;
  const clear = CLEAR_REM * rem;
  const half = bar.width / 2 + clear;
  // The bar with the touch field round it, its middle at `mid`: over the ornament, or turned under it.
  const span = (under: boolean): { top: number; bottom: number } => (under ? { top: head - clear, bottom: head + bar.height + clear } : { top: foot - bar.height - clear, bottom: foot + clear });
  const across = (c: Box, s: { top: number; bottom: number }): boolean => c.bottom > s.top && c.top < s.bottom;
  const covered = (mid: number, under: boolean): boolean => controls.some((c) => c.right > mid - half && c.left < mid + half && across(c, span(under)));
  const place = (mid: number, under: boolean): MarkerPlace =>
    under ? { under, barY: head, tagY: head + bar.height + TAG_GAP_REM * rem, barX: mid } : { under, barY: foot, tagY: y + r + TAG_GAP_REM * rem, barX: mid };
  if (!room) return place(x, covered(x, false));
  // A visitor's bar is whole in the room: its middle is the ornament's, kept from the room's sides.
  const x0 = room.right - room.left >= 2 * half ? Math.min(Math.max(x, room.left + half), room.right - half) : x;
  const fits = (mid: number, under: boolean): boolean =>
    !covered(mid, under) && mid - half >= room.left - 1e-9 && mid + half <= room.right + 1e-9 && span(under).top >= room.top && span(under).bottom <= room.bottom;
  if (fits(x0, false)) return place(x0, false);
  if (fits(x0, true)) return place(x0, true);
  // Covered both ways, or out of the room: beside each control that is in the way, the nearest place where the bar
  // is clear of them all. Over the ornament before under it where both are as near.
  let best: MarkerPlace | null = null;
  for (const under of [false, true]) {
    for (const c of controls) {
      if (!across(c, span(under))) continue;
      for (const mid of [c.left - half, c.right + half]) {
        if (fits(mid, under) && (best === null || Math.abs(mid - x0) < Math.abs(best.barX - x0) - 1e-9)) best = place(mid, under);
      }
    }
  }
  return best ?? place(x0, covered(x0, false));
}

/** How near the sides and the foot of its room the armed word may come, in rem. */
export const WORD_EDGE_REM = 0.5;

/**
 * Where the word of an armed Move or Copy stands (decision (1423), 5): in the name's place, under the ring or under
 * a bar turned under it (`place`), its middle the ornament's. It is kept whole in `room`, the part of the picture
 * that the panel or the sheet leaves free: moved sideways by as little as that takes, clear of the controls that lie
 * above it (`controls`) where one stands in its row, and where it would reach under the room's foot, or two controls
 * in its row leave it too little between them, it stands over the bar instead, or over the ring where the bar is
 * turned under. `x` is the word's middle and `top` its head.
 */
/**
 * Whether a word of `width` pixels stands whole in `room` with its edge kept on both sides: the rule by which
 * wordPlace keeps it in the room, and by which the line that teaches the press falls back to its shorter form
 * (decision (1520), 2).
 */
export function wordFits(width: number, room: Pick<Box, 'left' | 'right'>, rem: number): boolean {
  return room.right - room.left >= width + 2 * WORD_EDGE_REM * rem;
}

/**
 * The left edge of the room the word by the ring is kept in (ruling (1643), 1). The room began at the left edge of
 * the picture's free box alone, and on a phone held on its side that edge lies under the panel (228 px where the
 * panel ends at 329, at 844 by 390): the line under a first ball hung on the outer left boughs stood 12 px under
 * the panel, its round end and its first letter cut by the panel's edge. So the room begins at the panel's drawn
 * right edge where that lies further right. `panelRight` is null where no panel stands at the left of the picture
 * (a sheet, photo mode, the film): there the free box alone speaks, as before.
 */
export function wordRoomLeft(freeLeft: number, panelRight: number | null): number {
  return panelRight === null || !Number.isFinite(panelRight) ? freeLeft : Math.max(freeLeft, panelRight);
}

/**
 * The middle of a chosen ornament's name for a visitor (ruling (1651), 2). The name stood with its middle on the
 * ornament's and nothing kept it in the picture: under a ball chosen near the panel, on a desk or on a phone held on
 * its side, its round left end and its first letter lay under the panel. Its middle is the ornament's (`x`), moved
 * sideways by as little as keeps the name whole in `room`, the room of the word by the ring, with the word's own edge
 * on both sides. Where the room is too narrow to hold it whole the name stays under its ornament, as before. It is
 * moved sideways only: its head is the marker's (markerPlace, tagY). The film's name is not passed through this.
 */
export function nameMid(x: number, width: number, room: Pick<Box, 'left' | 'right'>, rem: number): number {
  if (!Number.isFinite(width) || width <= 0 || !wordFits(width, room, rem)) return x;
  const half = width / 2 + WORD_EDGE_REM * rem;
  return Math.min(Math.max(x, room.left + half), room.right - half);
}

export function wordPlace(
  x: number,
  y: number,
  r: number,
  rem: number,
  place: MarkerPlace,
  bar: { height: number },
  word: { width: number; height: number },
  room: Box,
  controls: readonly Box[] = [],
): { x: number; top: number } {
  const gap = TAG_GAP_REM * rem;
  const over = place.under ? y - r - gap - word.height : place.barY - bar.height - gap - word.height;
  return wordStand(x, rem, place.tagY, over, word, room, controls);
}

/**
 * Where a word stands by the ring while the bar is away (a ball just hung by the pointer, decision (1466), 3):
 * the name, and the line that teaches the press, which shows only then. Ruling (1722), 4: with the bar away, what
 * stood beyond the bar's empty place stands where the bar would, by the bar's own gap from the ring (BAR_GAP_REM,
 * which is `place.barY`); no new number. So a word that goes over its ball stands with its foot where the bar's foot
 * would be, and where the bar is turned under the ball a word under it stands with its head where the bar's head
 * would be. The places that never lay beyond the bar are as wordPlace gives them: under the ball where the bar is
 * over it, over the ring where the bar is turned under. `drop` is how far under that place the word begins: the
 * line stands under the name by the name's height and its gap. The rest is wordPlace's own rule (wordStand).
 */
export function wordPlaceBare(
  x: number,
  y: number,
  r: number,
  rem: number,
  place: MarkerPlace,
  word: { width: number; height: number },
  room: Box,
  controls: readonly Box[] = [],
  drop = 0,
): { x: number; top: number } {
  const under = (place.under ? place.barY : place.tagY) + drop;
  const over = place.under ? y - r - TAG_GAP_REM * rem - word.height : place.barY - word.height;
  return wordStand(x, rem, under, over, word, room, controls);
}

/**
 * The rule of wordPlace for a word whose two heads are given: `under` its head under the ornament and `over` its head
 * over it. It is wordPlace's own body, taken out word for word so that the line may be stood over the name by the same
 * rule (lineOverName); wordPlace gives it the name's place and the place over the bar, as it always did.
 */
function wordStand(x: number, rem: number, under: number, over: number, word: { width: number; height: number }, room: Box, controls: readonly Box[]): { x: number; top: number } {
  const edge = WORD_EDGE_REM * rem;
  const half = word.width / 2 + edge;
  const fits = wordFits(word.width, room, rem);
  const inRoom = (mid: number): number => (fits ? Math.min(Math.max(mid, room.left + half), room.right - half) : (room.left + room.right) / 2);
  // An ornament turned or zoomed out of the window takes its ring with it, not the word: that stays in the room.
  const inside = (t: number): number => Math.max(room.top + edge, Math.min(t, room.bottom - edge - word.height));
  const meets = (c: Box, mid: number, top: number): boolean => c.bottom > top && c.top < top + word.height && c.right > mid - half && c.left < mid + half;
  const beside = (top: number): number => {
    let mid = inRoom(x);
    for (const c of controls) {
      if (!meets(c, mid, top)) continue;
      // A control in the word's row: the word goes to the side of it that is nearer, where that side holds it whole.
      const left = c.left - half;
      const right = c.right + half;
      const sides = [left, right].filter((m) => fits && m - half >= room.left && m + half <= room.right).sort((a, b) => Math.abs(a - x) - Math.abs(b - x));
      if (sides.length) mid = sides[0]!;
    }
    return mid;
  };
  const top = inside(under + word.height + edge <= room.bottom ? under : over);
  const mid = beside(top);
  if (controls.some((c) => meets(c, mid, top))) {
    // Two controls in its row and too little between them (a low ornament in a low window, between the counts and
    // the zoom pill): the word stands over the bar, or over the ring, where that place is clear of them all.
    const top2 = inside(over);
    const mid2 = beside(top2);
    if (!controls.some((c) => meets(c, mid2, top2))) return { x: mid2, top: top2 };
  }
  return { x: mid, top };
}

/** A chosen ornament's name as it stands for a visitor: its middle, its head, its height, and whether it stands over the ornament. */
export interface NameStand {
  x: number;
  top: number;
  height: number;
  over: boolean;
}

/**
 * Where a chosen ornament's name stands for a visitor (ruling (1656), 4): by the tested rule of the word by the ring
 * (wordPlace), for the name's own size. nameMid kept it whole across only: at 844 by 390 the name of a ball chosen
 * low at the right (drawn at 641.56, 348.52) reached 3.50 px under the window's foot and lay 71.52 px across the zoom
 * buttons. So it is whole across AND down in `room`: under its ornament, or under a bar turned under it, where that
 * place holds it; beside a corner control that stands in its row; and over the bar's place, or over the ring where
 * the bar is turned under, where the room's foot or two controls in its row leave it no room. Its middle is the
 * ornament's wherever that holds it whole. Where the room is too narrow to hold it whole across, or it has no size
 * (a sheet draws no name), it stays under its ornament as before. The film's name is not passed through this.
 *
 * `bare`: the bar is away (a ball just hung by the pointer, ruling (1466), 3). The place over the bar was then a
 * place over nothing: at 844 by 390 the name of the measured ball stood 66.9 px over its ring. So with the bar away
 * the name that goes over its ornament stands where the bar would, and keeps from the ring the gap the bar keeps from
 * it (BAR_GAP_REM; ruling (1711), 3 (5)). Where the bar is turned under the ball the name under it stood under the
 * bar's empty place as well, 66.9 px under the ring in the same sizes: there it stands where the bar would, by the
 * same gap (ruling (1722), 4; wordPlaceBare). Its place under a ball whose bar is over it is as it was.
 */
export function namePlace(
  x: number,
  y: number,
  r: number,
  rem: number,
  place: MarkerPlace,
  bar: { height: number },
  name: { width: number; height: number },
  room: Box,
  controls: readonly Box[] = [],
  bare = false,
): NameStand {
  const sized = Number.isFinite(name.width) && name.width > 0 && Number.isFinite(name.height) && name.height > 0;
  if (!sized || !wordFits(name.width, room, rem)) return { x, top: place.tagY, height: sized ? name.height : 0, over: false };
  const at = bare ? wordPlaceBare(x, y, r, rem, place, name, room, controls) : wordPlace(x, y, r, rem, place, bar, name, room, controls);
  return { x: at.x, top: at.top, height: name.height, over: at.top + name.height <= y };
}

/**
 * The line that teaches the press where the name and the line both stand over the ornament (ruling (1656), 3). The
 * name always stands nearest its ball; the line had the same place over the bar (wordPlace) and would lie on the
 * name. So there the line stands over the name, never on it, with the gap it keeps under the name where both stand
 * under the ball (CLEAR_REM), by the word's own rule across (whole in the room, beside a control in its row). `line`
 * is where wordPlace stood the line and `y` the ornament's middle. null where the line keeps that place: the name is
 * under the ornament, or the line is.
 */
export function lineOverName(x: number, y: number, rem: number, line: { x: number; top: number }, word: { width: number; height: number }, name: NameStand, room: Box, controls: readonly Box[] = []): { x: number; top: number } | null {
  if (!name.over || name.height <= 0 || line.top + word.height > y) return null;
  const top = name.top - CLEAR_REM * rem - word.height;
  return wordStand(x, rem, top, top, word, room, controls);
}

/** How far over the foot of its room the armed word stands on a sheet, in rem: the hint's own distance over the sheet. */
export const WORD_FOOT_REM = 1;

/**
 * The place at the foot of `room` for a word of this size, whatever is chosen: its head `top`, WORD_FOOT_REM over
 * the room's foot, and its middle `mid`, the middle of what the controls in its row leave of the room. null where
 * the room is too low for it or that part too narrow to hold it whole with its edge on both sides.
 */
export function footRow(rem: number, word: { width: number; height: number }, room: Box, controls: readonly Box[] = []): { mid: number; top: number } | null {
  const edge = WORD_EDGE_REM * rem;
  const top = room.bottom - WORD_FOOT_REM * rem - word.height;
  if (top < room.top + edge) return null;
  let left = room.left;
  let right = room.right;
  const middle = (room.left + room.right) / 2;
  for (const c of controls) {
    if (c.bottom <= top || c.top >= top + word.height || c.right <= room.left || c.left >= room.right) continue;
    if ((c.left + c.right) / 2 >= middle) right = Math.min(right, c.left);
    else left = Math.max(left, c.right);
  }
  if (right - left < word.width + 2 * edge) return null;
  return { mid: (left + right) / 2, top };
}

/**
 * Where the word of an armed Move or Copy stands on a sheet (decisions (1499), 3 and (1505), 4): at the foot of the
 * picture, just over the sheet, where the word of hanging stands in the Ornaments step. Under the ring it lay across
 * the fir's whole breadth on a phone and hid the very boughs the next tap aims at; it took no tap, but the visitor
 * could not see where he tapped. The word stands in the middle of what the controls in its row leave of the room
 * (the zoom pill of a sheet stands on the sheet at the right). `top` is its head and `x` its middle.
 *
 * null where that place does not hold it whole, or where the ring or the bar of the armed ornament comes nearer to it
 * than the name's gap (an ornament low in the picture): there the word stands by the ring as before (wordPlace), and
 * the ring is not covered, which decision (1423), 5 forbade the hint's words at the foot.
 */
export function wordFoot(
  x: number,
  y: number,
  r: number,
  rem: number,
  place: MarkerPlace,
  bar: { width: number; height: number },
  word: { width: number; height: number },
  room: Box,
  controls: readonly Box[] = [],
): { x: number; top: number } | null {
  const gap = TAG_GAP_REM * rem;
  const row = footRow(rem, word, room, controls);
  if (row === null) return null;
  const { mid, top } = row;
  const near = (b: Box): boolean => b.bottom + gap > top && b.top - gap < top + word.height && b.right + gap > mid - word.width / 2 && b.left - gap < mid + word.width / 2;
  const barTop = place.under ? place.barY : place.barY - bar.height;
  if (near({ left: x - r, top: y - r, right: x + r, bottom: y + r })) return null;
  if (near({ left: place.barX - bar.width / 2, top: barTop, right: place.barX + bar.width / 2, bottom: barTop + bar.height })) return null;
  return { x: mid, top };
}

/**
 * Where the line that teaches the press stands on a sheet (decision (1574), 4.d): at the foot of the picture, just
 * over the sheet, in the place the hint left when the ball was hung (the hint is away while a ball is chosen) and
 * where the armed word stands (wordFoot). Under the ring it lay across the fir on a phone for as long as the ball
 * stayed chosen. It stands still; nothing glides and no clock takes it away: the next hang or a press ends it as
 * before (teachNext).
 *
 * The bar is away while the line stands (decision (1466), 3), so only the ring can be in its way: null where the
 * ring comes nearer than the name's gap (a ball low in the picture), or where the foot does not hold the line whole;
 * there it stands by the ring as before (wordPlace).
 */
export function teachFoot(x: number, y: number, r: number, rem: number, word: { width: number; height: number }, room: Box, controls: readonly Box[] = []): { x: number; top: number } | null {
  return wordFoot(x, y, r, rem, { under: false, barX: x, barY: y, tagY: y }, { width: 0, height: 0 }, word, room, controls);
}
