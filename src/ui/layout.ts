// Which layout a window gets. The rule and its numbers are the approved mock's own
// (references/drafts/mock/mock.js, setLayout), so the built interface lays out exactly as the screens Brandon approved.
// A pure function of the window size: nothing here reads the page.

/** `wide` and `compact` put the glass panel at the left; `sheet` puts it at the bottom. */
export type LayoutName = 'wide' | 'compact' | 'sheet';
/** Only a sheet has a size: an upright tablet or a phone. */
export type SheetSize = '' | 'tablet' | 'phone';

export interface Layout {
  layout: LayoutName;
  size: SheetSize;
  /** What the interface is scaled by: one rem is BASE_REM_PX times this. */
  scale: number;
  remPx: number;
  /**
   * A landscape window too low for the panel as the mock draws it: a phone held on its side. The panel keeps words
   * that can be read, and for that it is narrower, gives up its heading and scrolls: the steps as a row along its
   * top, the step's content as one list under it (LOW_MAX_HEIGHT). Left out or false: the panel as the mock has it.
   */
  low?: boolean;
}

export const BASE_REM_PX = 16;
/** A window at least this wide for its height is landscape and gets the panel at the left. */
export const LANDSCAPE_MIN_ASPECT = 1.2;
export const WIDE_MIN_WIDTH = 1600;
export const WIDE_MIN_HEIGHT = 820;
/** A sheet at least this wide is a tablet. */
export const TABLET_MIN_WIDTH = 600;
/**
 * A landscape window lower than this is a phone on its side (decision (1237), B: a layout of its own). Not from the
 * mock, which has no such screen: there the panel was scaled to half its size, with words of 6 px. Now one rem is the
 * window's height by LOW_REM_HEIGHT, between LOW_SCALE_MIN and LOW_SCALE_MAX: 14 px in a window 390 px high.
 */
export const LOW_MAX_HEIGHT = 500;
export const LOW_REM_HEIGHT = 445;
export const LOW_SCALE_MIN = 0.75;
export const LOW_SCALE_MAX = 0.875;

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const px = (v: number): number => (Number.isFinite(v) && v >= 1 ? v : 1);

/** The scale the mock's rule gives a landscape window that is not wide. */
const mockCompactScale = (w: number, h: number): number => clamp(Math.min(w / 1194, h / 834), 0.5, 1.3);

export function pickLayout(width: number, height: number): Layout {
  const w = px(width);
  const h = px(height);
  let layout: LayoutName;
  let size: SheetSize = '';
  let scale: number;
  let low = false;
  if (w / h >= LANDSCAPE_MIN_ASPECT) {
    if (w >= WIDE_MIN_WIDTH && h >= WIDE_MIN_HEIGHT) {
      layout = 'wide';
      scale = clamp(Math.min(w / 1920, h / 1080), 0.86, 1.5);
    } else {
      layout = 'compact';
      low = h < LOW_MAX_HEIGHT;
      scale = low ? clamp(h / LOW_REM_HEIGHT, LOW_SCALE_MIN, LOW_SCALE_MAX) : mockCompactScale(w, h);
    }
  } else {
    layout = 'sheet';
    if (w >= TABLET_MIN_WIDTH) {
      size = 'tablet';
      scale = clamp(w / 760, 1, 1.35);
    } else {
      size = 'phone';
      scale = clamp(w / 390, 0.8, 1.15);
    }
  }
  return low ? { layout, size, scale, remPx: BASE_REM_PX * scale, low } : { layout, size, scale, remPx: BASE_REM_PX * scale };
}

/**
 * The mock's own measures, in rem (references/drafts/mock/mock.css): the gap round the panel, the panel's width, the
 * sheet's height at rest and the height of the pills along the top of a sheet layout. The interface is built to these,
 * and the camera frames the tree by them (src/scenes/framing.ts).
 */
export const INSET_REM: Readonly<Record<LayoutName, number>> = { wide: 1.5, compact: 1, sheet: 0.75 };
export const PANEL_REM: Readonly<Record<'wide' | 'compact', number>> = { wide: 37, compact: 27.5 };
export const SHEET_REM: Readonly<Record<'tablet' | 'phone', number>> = { tablet: 28, phone: 25.5 };
export const SHEET_BAR_REM = 2.75;
/**
 * How wide the pills along the top of a sheet layout are, by the mock's markup and measures. At the left one pill of two
 * buttons (undo, redo). At the right the lights out pill (its mark and its switch) and a pill of one button (the
 * camera), 0.625 rem apart. A button is 2.25 rem, a pill is padded 0.3125 rem at each end with a 1 px line round it, and
 * the switch is 2.25 rem with 0.6 rem beside it: 5.125 rem and 9.225 rem before the lines, taken up to the next quarter rem.
 */
export const SHEET_PILLS_REM: Readonly<Record<'left' | 'right', number>> = { left: 5.25, right: 9.5 };
/**
 * In a window too small for the mock's measures the panel never takes more than this share of the width and the sheet
 * at rest never more than this share of the height, so the tree always keeps room. Not from the mock: a rule of the build.
 */
export const PANEL_MAX_SHARE = 0.5;
export const SHEET_MAX_SHARE = 0.6;
/**
 * The panel of a phone on its side (low): narrower than the mock's in rem, and never more than this share of the
 * width with its inset. The tree keeps the frame it had before this layout (freeArea): beside the wider panel it
 * stands a little left of the middle of what is free, clear of the panel.
 */
export const PANEL_LOW_REM = 22.5;
export const PANEL_LOW_MAX_SHARE = 0.4;

/**
 * Where the hint's middle stands, in px from the window's left, or null where it has no room and is not drawn.
 * It stands at `wish` (under the trunk) kept whole between `lo` and `hi`, the ends of the part the panel leaves free
 * less a margin; and where a pill of the picture's corner stands in the hint's own row it is kept clear of it by
 * `gap`: left of the zoom buttons (`pillRight`, their left edge) and right of the counts (`pillLeft`, their right
 * edge). Closer in, the trunk's middle goes to the side and the hint with it, to the corner the zoom buttons stand
 * in: MEASURED by the rooms builder at 1440 by 900, the hint at 1219 to 1423 px under the buttons at 1252 to 1423,
 * its words covered and its round sign cut (decision (1366)).
 */
export function hintMiddle(wish: number, half: number, lo: number, hi: number, pillLeft: number | null, pillRight: number | null, gap: number): number | null {
  const from = Math.max(lo + half, pillLeft === null ? -Infinity : pillLeft + gap + half);
  const to = Math.min(hi - half, pillRight === null ? Infinity : pillRight - gap - half);
  if (!(from <= to)) return null;
  return Math.max(from, Math.min(to, Number.isFinite(wish) ? wish : (from + to) / 2));
}

/** A part of the window, as shares of its width and height from the top left. */
export interface FreeArea {
  left: number;
  top: number;
  right: number;
  bottom: number;
  /**
   * With pills along the top: the part of the width that stays open between them, from its left edge to its right one.
   * What is narrow enough to pass between the pills, a topper, may rise there above `top`. Left out: nothing may.
   */
  between?: readonly [number, number];
}

/**
 * The part of a window the interface at rest leaves to the tree. With the panel at the left: everything right of the
 * panel. With a sheet: everything between the pills along the top and the sheet, and the gap between the pills.
 */
export function freeArea(width: number, height: number): FreeArea {
  const w = px(width);
  const h = px(height);
  const l = pickLayout(w, h);
  if (l.layout === 'sheet') {
    const sheet = Math.min(SHEET_MAX_SHARE, (SHEET_REM[l.size === 'tablet' ? 'tablet' : 'phone'] * l.remPx) / h);
    const top = Math.min(((INSET_REM.sheet + SHEET_BAR_REM) * l.remPx) / h, (1 - sheet) / 2);
    const inset = INSET_REM.sheet * l.remPx;
    const between: [number, number] = [(inset + SHEET_PILLS_REM.left * l.remPx) / w, 1 - (inset + SHEET_PILLS_REM.right * l.remPx) / w];
    return { left: 0, top, right: 1, bottom: 1 - sheet, between };
  }
  // A phone on its side: the scene's frame stays the one it was proven with (tests/scene-lens-inside.test.ts: in so
  // wide and low a window a tree framed beside a wider panel puts the lens too near the room's left wall), the
  // mock's panel at the mock's scale. The panel itself is wider than that (PANEL_LOW_REM); the tree stands clear of it.
  const rem = l.low ? BASE_REM_PX * mockCompactScale(w, h) : l.remPx;
  const left = Math.min(PANEL_MAX_SHARE, ((INSET_REM[l.layout] + PANEL_REM[l.layout]) * rem) / w);
  return { left, top: 0, right: 1, bottom: 1 };
}

/** A short name for a layout, for data attributes, logs and the review menu. */
export function layoutLabel(l: Pick<Layout, 'layout' | 'size'>): string {
  return l.size ? `${l.layout}-${l.size}` : l.layout;
}

/** How near its foot, in CSS pixels, a list counts as standing at its end (a share of a pixel is lost in a scaled window). */
export const LIST_END_PX = 2;
/** The list's own foot under its last row, in CSS pixels: ui.css, .scroll, padding-bottom .25rem at the page's 16 px. */
export const LIST_FOOT_PX = 4;
/**
 * A list that scrolls stands at its end: nothing more lies under its foot. There the fade at the foot is lifted
 * (ui.css, .scroll-wrap.fade.end), so that the last name in the list reads whole. The walk of (479) 6 found the
 * one Shaped tile's name dim at 1440 by 900: the fade stayed on at the end of the list.
 * A list left within its own foot of its end counts as at its end too, for nothing but the empty foot lies under it:
 * the sitting of (551) 4 found the press on Shaped leaving the list at 93 of 97, and so may a wheel or a key ((561) 3).
 */
export function listAtEnd(scrollTop: number, clientHeight: number, scrollHeight: number): boolean {
  if (![scrollTop, clientHeight, scrollHeight].every(Number.isFinite)) return false;
  return scrollTop + clientHeight >= scrollHeight - LIST_FOOT_PX - LIST_END_PX;
}

/** How far a list may stand over its box and still count as fitting: the empty foot under its last row. */
export const LIST_FIT_PX = 6;

/** How far the one list of a sheet (or of a phone on its side) may stand over its box before it counts as holding more below. */
export const MORE_BELOW_PX = 4;

/**
 * The fade at the foot of a content that is one list (a sheet's, or a phone's on its side: ui.css, #content.more):
 * on while more of the list lies under the foot, and lifted where the list has been pushed to its end, as a list's
 * own fade is (listAtEnd). Decision (1545), 2: the phone's sheet holds the Size row under its fold; the fade is the
 * sign that more lies below, and with the list pushed to its end the row reads whole. A list that has not been
 * pushed is judged as it always was, by its length alone: no page at rest changes with this rule.
 */
export function moreBelow(oneList: boolean, scrollTop: number, clientHeight: number, scrollHeight: number): boolean {
  if (!oneList || ![scrollTop, clientHeight, scrollHeight].every(Number.isFinite)) return false;
  return scrollHeight > clientHeight + MORE_BELOW_PX && !(scrollTop > 0 && listAtEnd(scrollTop, clientHeight, scrollHeight));
}

/**
 * A list of several families that does not fit whole shows the chosen family alone (decision (1191), B, R10: at
 * 1440 by 900 and at 1194 by 834 the Ornaments step showed the Glass rows and, under them, the Shaped row cut to a
 * sliver over Finish). The row of family names over the list chooses the family, as it does in a sheet, where the
 * same rule has stood from the first: so the row in sight is whole. Where every family fits (a tall panel, the
 * film's), the list stands as it stood. A family too long for the box by itself still scrolls, and that is then
 * the one clear scroll: its foot fades and the bar at its side says how far.
 * `scrollHeight` is the list's height with every family laid out; `clientHeight` the box it has.
 */
export function familyAlone(scrollHeight: number, clientHeight: number): boolean {
  if (![scrollHeight, clientHeight].every(Number.isFinite) || clientHeight <= 0) return false;
  return scrollHeight > clientHeight + LIST_FIT_PX;
}
