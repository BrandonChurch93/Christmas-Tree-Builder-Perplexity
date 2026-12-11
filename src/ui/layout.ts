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
}

export const BASE_REM_PX = 16;
/** A window at least this wide for its height is landscape and gets the panel at the left. */
export const LANDSCAPE_MIN_ASPECT = 1.2;
export const WIDE_MIN_WIDTH = 1600;
export const WIDE_MIN_HEIGHT = 820;
/** A sheet at least this wide is a tablet. */
export const TABLET_MIN_WIDTH = 600;

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const px = (v: number): number => (Number.isFinite(v) && v >= 1 ? v : 1);

export function pickLayout(width: number, height: number): Layout {
  const w = px(width);
  const h = px(height);
  let layout: LayoutName;
  let size: SheetSize = '';
  let scale: number;
  if (w / h >= LANDSCAPE_MIN_ASPECT) {
    if (w >= WIDE_MIN_WIDTH && h >= WIDE_MIN_HEIGHT) {
      layout = 'wide';
      scale = clamp(Math.min(w / 1920, h / 1080), 0.86, 1.5);
    } else {
      layout = 'compact';
      scale = clamp(Math.min(w / 1194, h / 834), 0.5, 1.3);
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
  return { layout, size, scale, remPx: BASE_REM_PX * scale };
}

/** A short name for a layout, for data attributes, logs and the review menu. */
export function layoutLabel(l: Pick<Layout, 'layout' | 'size'>): string {
  return l.size ? `${l.layout}-${l.size}` : l.layout;
}
