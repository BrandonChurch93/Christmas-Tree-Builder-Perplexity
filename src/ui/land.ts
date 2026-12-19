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
/**
 * The clear, in rem: a pointer that stands outside the ring's rim by more than this is tied to the ring by the
 * line (ruling (1590), point 4). Nearer than this the ring is at the pointer already, and the line would be a
 * stub: with the gap above, the shortest line drawn is this less the gap, 7 px at a rem of 16.
 */
export const LAND_LINE_CLEAR_REM = 0.75;

export interface LandLook {
  /** The ring's box, in CSS pixels from the window's top left. */
  left: number;
  top: number;
  size: number;
  /** The place stands more than two ball widths from the pointer. Kept for the walks; the line no longer waits for it. */
  far: boolean;
  /** The thin line from the pointer to the ring's rim, when the pointer stands clear outside the ring; else null. */
  line: { x: number; y: number; length: number; turn: number } | null;
}

/**
 * The ring round the place and the line to it. The ring is the ball's own outline (its radius and a hair), smaller
 * than the ring of a chosen ball and the keys' ring, which both stand off the ball. The line runs from just off the
 * pointer to the ring's rim.
 *
 * When the line is drawn (ruling (1590), point 4): whenever the pointer stands outside the ring's rim by more than
 * the clear, at every view. Until then it waited for two ball widths (decision (1483), 3), which was made at the
 * whole tree, where a ball is some 20 px wide. Near the tree a Large ball is over 230 px wide: the rooms builder's
 * mouse stood 137 and 147 px from the ring's middle, 19 and 29 px outside its rim, with nothing to tie the two
 * (ruling (1589), point 3.b). Every place that had a line keeps it: two ball widths lie outside the rim by more
 * than the clear at every size the ring is drawn at (tests/ui-land-line.test.ts).
 */
export function landLook(place: { x: number; y: number; r: number }, pointer: { x: number; y: number }, remPx: number): LandLook {
  const r = Math.max(place.r, 0.3 * remPx) + 1.5;
  const dx = place.x - pointer.x;
  const dy = place.y - pointer.y;
  const d = Math.hypot(dx, dy);
  const far = d > LAND_FAR_BALLS * 2 * Math.max(place.r, 0.3 * remPx);
  const length = d - r - LAND_LINE_GAP;
  const line =
    d - r > LAND_LINE_CLEAR_REM * remPx && length > 0
      ? { x: pointer.x + (dx / d) * LAND_LINE_GAP, y: pointer.y + (dy / d) * LAND_LINE_GAP, length, turn: Math.atan2(dy, dx) }
      : null;
  return { left: place.x - r, top: place.y - r, size: 2 * r, far, line };
}

/**
 * The ring lies on the ball that will hang, not on the twig it hangs from (decision (1566), Dec 18: at 1440 by 900
 * the ring's middle stood 17.4 to 17.7 px above the middle of the ball that then hung, 0.8 of a ball's width). The
 * scene gives a free hang point as the point itself, drawn at the smallest ball's radius (src/scenes/pointing.ts,
 * FREE_RADIUS); a ball hangs straight below its point, by its hook and half its own height
 * (src/world/ornaments/standin.ts, ornamentCentre). So the ring goes down by that drop and takes that ball's own
 * radius, both at the scale the scene drew the free point at. `drop` and `width` are metres of the world, read by
 * the caller from the world's own rules; nothing here decides where a ball goes, only where the ring is drawn.
 * With the lens level (no tilt) this is the scene's own answer for the ball once hung, at every zoom. With the lens
 * tilted it is near, not exact: the ball's depth from the lens changes as it drops, and this rule does not know the
 * lens. Measured against the scene (tests/ui-land-ball.test.ts): at the whole tree and after one notch of the
 * wheel, tilted all the way, a round ball of any size within 3 px and the tallest shape at Large within 4 px; at
 * the nearest view tilted all the way up it is off by 9 to 17 px. The exact answer there is the scene's to give.
 */
export function landBall(free: { x: number; y: number; r: number }, freeRadius: number, drop: number, width: number): { x: number; y: number; r: number } {
  if (!(free.r > 0 && freeRadius > 0 && drop >= 0 && width > 0)) return free;
  const perMetre = free.r / freeRadius;
  return { x: free.x, y: free.y + drop * perMetre, r: (width / 2) * perMetre };
}

/**
 * Try 2 of the ring on the ball (decisions (1566) and (1579), row 167 of kit/REQUESTS.md): the scene itself places
 * the ball that would hang on a free point (src/scenes/pointing.ts, placeOf asked with the ball), and that answer
 * knows the lens: it is the ring's place under every tilt and at every zoom. `free` is the scene's place of the
 * point asked bare, `would` its place asked with the ball, `rule` the ring by landBall (try 1).
 *
 * The rule of try 1 stands in two cases, so that no place is worse than it was:
 * - `would` is null on a point the scene still places bare: the ball's middle would lie under the window's edge
 *   (ruling (1578), the first null); the click still hangs there, and the ring still says where.
 * - `would` is `free` again, number for number: a host that does not read the ball (the scene's place took one
 *   argument until its owner passes the second on). A hung ball's middle lies below its point by its hook and half
 *   its height, so a place that was read with the ball is never the bare one.
 * Nothing here decides where a ball goes.
 */
export function landRing(free: { x: number; y: number; r: number }, would: { x: number; y: number; r: number } | null, rule: { x: number; y: number; r: number }): { x: number; y: number; r: number } {
  if (!would || !(would.r > 0) || !Number.isFinite(would.x) || !Number.isFinite(would.y)) return rule;
  if (would.x === free.x && would.y === free.y && would.r === free.r) return rule;
  return would;
}

/** The ball that would hang, as the scene's placeDrawn takes it: wouldHang's two, and its design and finish. */
export interface WouldDraw {
  family: string;
  size: string;
  design?: string | null;
  finish?: string;
}

/** A host's two answers to where a hang point's ornament is in the window: the number's place and the drawn one. */
export interface PlaceHost {
  place?(at: number, would?: WouldDraw): { x: number; y: number; r: number } | null;
  placeDrawn?(at: number, would?: WouldDraw): { x: number; y: number; r: number } | null;
}

/**
 * Where the ornament of hang point `at` is DRAWN in the window (ruling (1590), point 5; row 169 of kit/REQUESTS.md).
 * A real ball hangs higher than the number the scene's `place` answers, close under its twig: at the whole tree by
 * 1.5 to 4.2 px and at the nearest view by 41 to 43 px, as the rooms builder measured on drawn pixels (ruling
 * (1589), point 4). So the rings that stand ON a ball ask the scene's second question: the ring under the mouse,
 * the gold ring of the chosen ball with the bar over it, and the keys' ring.
 *
 * A host that has `placeDrawn` is asked it, and its answer stands, a null too: the scene says then that it cannot
 * show the ornament, and the number is not put in its place. A host that has none is asked `place` as before: the
 * film's host (src/ui/film.ts keeps `place`, so no film frame moves) and every host older than row 169. One ask
 * for one place, a frame: a walk over all the hang points keeps asking `place` (the scene keeps a drawn middle
 * once it is found, but the first ask for a place walks the tree's stems).
 * Nothing here decides where a ball goes.
 */
export function drawnPlace(host: PlaceHost, at: number, would?: WouldDraw): { x: number; y: number; r: number } | null {
  if (host.placeDrawn) return host.placeDrawn(at, would);
  return host.place ? host.place(at, would) : null;
}

/** A few hang points spread over the tree: every turn and every zoom moves the window place of at least one of them. */
export const LAND_PROBES: readonly number[] = [0, 40, 90, 150, 220];

/**
 * What the answer hangs on: when any of it changes, the scene is asked again (a turn, a zoom, a hang, a move, a
 * remove, an undo, another tile, another step, Move or Copy armed or let go). `probes` are the window places of the
 * hang points above, or null for one the lens does not see; `changes` counts the changes of the design and of the
 * chosen ball.
 *
 * Ruling (1588), point 4. Near the tree all the probes can lie outside the window, and the tree still turns by
 * itself under a resting mouse (the drift, src/app/easing.ts): the key stood still, the ring rode off on its old
 * point, and the click, which picks anew under the mouse, could take another. So the key also carries:
 * - `on`, the window place of the point the ring stands on, or null where no ring stands. A ring is always in the
 *   window, so a turn that moves the tree moves this.
 * - `view`, the view's own turn, tilt and closer, number for number, for the rest: no ring stands (no free place
 *   under the mouse) and no probe is in the window, and a place may still come under the mouse as the tree turns.
 *   So while the view moves the scene is asked each frame, as it is while the mouse moves; a still view asks nothing.
 */
export function landKey(
  probes: readonly ({ x: number; y: number } | null)[],
  changes: number,
  step: string,
  armed: string,
  on: { x: number; y: number } | null = null,
  view: { turn: number; tilt: number; closer: number } | null = null,
): string {
  const place = (p: { x: number; y: number } | null): string => (p ? `${p.x.toFixed(1)},${p.y.toFixed(1)}` : '-');
  const stands = view ? `${view.turn},${view.tilt},${view.closer}` : '-';
  return `${probes.map(place).join(';')}|${changes}|${step}|${armed}|${place(on)}|${stands}`;
}
