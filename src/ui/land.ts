// Where a click of the mouse would hang a ball, shown before the click (decision (1483)). The scene names the hang
// point (src/scenes/landing.ts, landingOf); this file says when the page asks for it and how the answer is drawn.
// Nothing here touches the document: the rules are tested as they stand (tests/ui-land.test.ts).

/** What the page knows as a pointer stands on it. */
export interface LandAsk {
  /** The pointer's kind. Only a mouse is shown the place: a finger and a pen have nothing over the tree to show it to. */
  pointer: string;
  /** The buttons held. Any button down: the tree is being dragged, or a click is under way. */
  buttons: number;
  /** The pointer is over the picture itself, not over a panel, a pill or a button. */
  onPicture: boolean;
  /** Nothing covers the picture: no loading, no photo mode, no question open. */
  clear: boolean;
  /** The film's panel: never. */
  film: boolean;
  /** The step in sight. */
  step: string;
  /** Move or Copy armed from a ball's bar. */
  armed: 'move' | 'copy' | null;
}

/**
 * Whether a click here could hang or move a ball at all, so that the scene is asked where. A ball is chosen to hang
 * in the Ornaments step (the tile in the list) and while Move or Copy is armed, in any step: the same two cases in
 * which a click on the tree hangs (src/ui/mount.ts, onPoint).
 */
export function landAsks(q: LandAsk): boolean {
  if (q.film || q.pointer !== 'mouse' || q.buttons !== 0 || !q.onPicture || !q.clear) return false;
  return q.armed !== null || q.step === 'Ornaments';
}

/** Two ball widths: farther than this from the pointer, the ring alone may not read as the pointer's answer. */
export const LAND_FAR_BALLS = 2;
/** The line begins this far from the pointer's point, in CSS pixels, so the arrow's tip stays bare. */
export const LAND_LINE_GAP = 5;

export interface LandLook {
  /** The ring's box, in CSS pixels from the window's top left. */
  left: number;
  top: number;
  size: number;
  /** The place stands more than two ball widths from the pointer. */
  far: boolean;
  /** The thin line from the pointer to the ring's rim, when the place is far; null when it is near. */
  line: { x: number; y: number; length: number; turn: number } | null;
}

/**
 * The ring round the place and the line to it. The ring is the ball's own outline (its radius and a hair), smaller
 * than the ring of a chosen ball and the keys' ring, which both stand off the ball. The line runs from just off the
 * pointer to the ring's rim and is drawn only when the place is far: near, the ring is at the pointer already.
 */
export function landLook(place: { x: number; y: number; r: number }, pointer: { x: number; y: number }, remPx: number): LandLook {
  const r = Math.max(place.r, 0.3 * remPx) + 1.5;
  const dx = place.x - pointer.x;
  const dy = place.y - pointer.y;
  const d = Math.hypot(dx, dy);
  const far = d > LAND_FAR_BALLS * 2 * Math.max(place.r, 0.3 * remPx);
  const length = d - r - LAND_LINE_GAP;
  const line =
    far && length > 0
      ? { x: pointer.x + (dx / d) * LAND_LINE_GAP, y: pointer.y + (dy / d) * LAND_LINE_GAP, length, turn: Math.atan2(dy, dx) }
      : null;
  return { left: place.x - r, top: place.y - r, size: 2 * r, far, line };
}

/** A few hang points spread over the tree: every turn and every zoom moves the window place of at least one of them. */
export const LAND_PROBES: readonly number[] = [0, 40, 90, 150, 220];

/**
 * What the answer hangs on: when any of it changes, the scene is asked again (a turn, a zoom, a hang, a move, a
 * remove, an undo, another tile, another step, Move or Copy armed or let go). `probes` are the window places of the
 * hang points above, or null for one the lens does not see; `changes` counts the changes of the design and of the
 * chosen ball.
 */
export function landKey(probes: readonly ({ x: number; y: number } | null)[], changes: number, step: string, armed: string): string {
  return `${probes.map((p) => (p ? `${p.x.toFixed(1)},${p.y.toFixed(1)}` : '-')).join(';')}|${changes}|${step}|${armed}`;
}

/** A kind to hang, as far as two are told apart. */
export interface LandKind {
  readonly design: string;
  readonly finish: string;
  readonly colour: string;
  readonly size: string;
}

/**
 * Whether two kinds to hang say the same. Where a ball is chosen its kind is read anew at each asking, so the two
 * are told apart by what they say; told apart by which they are, the scene would be asked on every frame under a
 * resting mouse. null is the kind of an armed Move, which reads none.
 */
export function sameKind(a: LandKind | null, b: LandKind | null): boolean {
  if (a === null || b === null) return a === b;
  return a.design === b.design && a.finish === b.finish && a.colour === b.colour && a.size === b.size;
}
