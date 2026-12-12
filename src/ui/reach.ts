// Hanging by keys alone (kit/02-SUBJECT.md, The app; ruled Dec 12): with the tree in focus the arrow keys step a marker
// from hang point to hang point. Left and Right go to the next one round the tree at about the same height, Up and
// Down to the next one above or below. The rule works on what the scene already tells the interface: where each hang
// point on the near side of the tree is in the window (src/scenes/pointing.ts). Nothing here touches the page.

/** A hang point as the lens sees it: its number, and its place in the window in CSS pixels. */
export interface Seen {
  at: number;
  x: number;
  y: number;
}

export type Way = 'left' | 'right' | 'up' | 'down';

/** The box of the hang points in sight. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function boxOf(points: readonly Seen[]): Box | null {
  if (points.length === 0) return null;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const p of points) {
    if (p.x < left) left = p.x;
    if (p.x > right) right = p.x;
    if (p.y < top) top = p.y;
    if (p.y > bottom) bottom = p.y;
  }
  return { left, top, right, bottom };
}

/** "About the same height": within this share of the tree's height in the window, up or down. */
export const SAME_HEIGHT = 0.05;
/** How much a miss across the way of the step counts beside the step itself: much along a row, so the marker keeps its
 * height, and no more than the step itself up and down, so it takes the next row and not one further on. */
const ACROSS_LEVEL = 3;
const ACROSS_UPRIGHT = 1;

/**
 * The hang point a key steps to from `from`, or null when there is none that way (the edge of the near side: the tree
 * is then turned and the key pressed again finds the next). Left and Right keep to a band of about the same height;
 * Up and Down take the nearest one above or below, the one most nearly straight above or below first.
 */
export function stepFrom(points: readonly Seen[], from: Seen, way: Way): Seen | null {
  const box = boxOf(points);
  if (!box) return null;
  const tall = Math.max(1, box.bottom - box.top);
  const level = way === 'left' || way === 'right';
  let best: Seen | null = null;
  let least = Infinity;
  for (const p of points) {
    if (p.at === from.at) continue;
    const dx = p.x - from.x;
    const dy = p.y - from.y;
    const along = way === 'left' ? -dx : way === 'right' ? dx : way === 'up' ? -dy : dy;
    const across = level ? Math.abs(dy) : Math.abs(dx);
    // A step goes somewhere: at least half a pixel that way, and more along the way than across it.
    if (along < 0.5 || across > along * 2) continue;
    if (level && across > tall * SAME_HEIGHT) continue;
    const cost = along + across * (level ? ACROSS_LEVEL : ACROSS_UPRIGHT);
    if (cost < least || (cost === least && best !== null && p.at < best.at)) {
      best = p;
      least = cost;
    }
  }
  return best;
}

/** Where the marker starts when the tree takes the focus: the hang point in sight nearest the middle of the tree. */
export function startPoint(points: readonly Seen[]): Seen | null {
  const box = boxOf(points);
  if (!box) return null;
  const mx = (box.left + box.right) / 2;
  const my = (box.top + box.bottom) / 2;
  let best: Seen | null = null;
  let least = Infinity;
  for (const p of points) {
    const d = (p.x - mx) * (p.x - mx) + (p.y - my) * (p.y - my);
    if (d < least || (d === least && best !== null && p.at < best.at)) {
      best = p;
      least = d;
    }
  }
  return best;
}

/** Which part of the tree a hang point is on as the lens sees it: one of five heights and one of three sides. */
export function partOf(point: Seen, box: Box): { height: 0 | 1 | 2 | 3 | 4; side: 0 | 1 | 2 } {
  const tall = Math.max(1, box.bottom - box.top);
  const wide = Math.max(1, box.right - box.left);
  const h = Math.min(4, Math.max(0, Math.floor(((point.y - box.top) / tall) * 5)));
  const s = Math.min(2, Math.max(0, Math.floor(((point.x - box.left) / wide) * 3)));
  return { height: h as 0 | 1 | 2 | 3 | 4, side: s as 0 | 1 | 2 };
}
