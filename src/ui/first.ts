// The first visit's hint, and who may carry a ball (decisions (1171), C and (1185), A.1).
// Pure rules and one small memory; src/ui/mount.ts draws by them.

/** The key the page remembers a visitor's first gesture under. One short word, nothing of the visitor. */
export const FIRST_KEY = 'ctb.gestured';

/**
 * Whether a drag that begins on a hung ornament carries it. Outside the Ornaments step it never does: the drag
 * turns the tree, as a drag beside it would. In the Ornaments step a mouse or a pen carries the ball it begins on;
 * a finger carries it only where that ball is the selected one (a tap selects), so that a finger put down to turn
 * the tree does not move what it happened to land on.
 */
export function mayCarry(step: string, pointer: string, selected: number | null, at: number): boolean {
  if (step !== 'Ornaments') return false;
  if (pointer === 'touch') return selected === at;
  return true;
}

/**
 * What a mouse stands over on the picture (decision (1191), B.2): `ball` where a drag begun there would carry a hung
 * ornament, nothing where it would turn the tree. The pointer's shape tells the visitor which it will be.
 */
export function mouseOver(step: string, at: number | null, hung: boolean, selected: number | null): 'ball' | '' {
  return at !== null && hung && mayCarry(step, 'mouse', selected, at) ? 'ball' : '';
}

/**
 * The ball just hung and not yet chosen by a press of its own, or none (decision (1413), which changes (1185), A.1
 * by this one clause). A hang selects the new ball and leaves the pointer or the finger on it, so the visitor's
 * next drag begins there: it turns the tree, as it would beside the ball, and carries nothing, by mouse or by
 * finger. The ball stays selected, with its ring and its bar, and the bar's Move moves it at once. "Just hung" ends
 * with a press of its own on a hung ball (a click or a tap: the page forgets it then), with the selection passing
 * to another ball or to none, and with leaving the Ornaments step. Decision (1426), 3: the ball that the placing tap
 * of the bar's Move has put down is just hung too, where it stands now: the finger is on it as after a hang, and the
 * first drag begun there turns the tree. A ball carried by a drag and let go is not.
 */
export function justHung(fresh: number | null, step: string, selected: number | null): number | null {
  return fresh !== null && step === 'Ornaments' && selected === fresh ? fresh : null;
}

/**
 * Whether a button of the selected ornament's bar rests (decision (1426), 2, FAULT f). While Move or Copy is armed
 * the next tap on the tree is the gesture, and the bar stands over the tree just above the armed ball: a tap meant
 * for a branch there landed on Remove and the ball was gone (a phone, Dec 18). So while one is armed the two other
 * buttons rest: they take no tap, the tap goes through to the tree, and they are drawn dimmed. The armed button
 * stays live, to let go. By keys all three stay reachable and do what they did (decision (1447), 3): a resting
 * button is marked, not disabled. `action` is the button's own (sel-move, sel-copy, sel-remove). Never in the film.
 */
export function barRests(armed: 'move' | 'copy' | null, action: string, film: boolean): boolean {
  if (film || armed === null) return false;
  return action !== (armed === 'move' ? 'sel-move' : 'sel-copy');
}

/** What the last press of a pointer fell on, for the bar of three: one of its buttons by name, or null; and whether the bar was to be seen then. */
export interface BarDown {
  on: string | null;
  seen: boolean;
}

/**
 * Whether a click on a button of the selected ornament's bar presses it (decision (1524), 3). A tap on a hung ball
 * chooses it when the finger lifts, and the bar comes into sight where it last stood; the browser gives the click
 * of that same tap to what stands under the point by then. So one tap chose a ball and pressed Remove on it, with
 * no bar seen beforehand. The rule: a click made by a pointer presses a button of the bar only if the press that
 * began it fell on that very button while the bar was in sight. A tap that began on the picture never presses the
 * bar, whatever stands under it at its click. The same for Move and Duplicate; by finger, mouse and pen.
 *
 * A click made by no pointer (Enter or Space on the button, a reader's own activation) presses as before.
 * `down` is null where no press was ever heard: then as before too. Never asked in the film.
 */
export function barPress(byPointer: boolean, button: string, down: BarDown | null): boolean {
  if (!byPointer || down === null) return true;
  return down.seen && down.on === button;
}

/**
 * Whether Move or Copy stays armed after its placing tap (decision (1466), 2). A tap that placed the ball lets the
 * tool go: it has done its work. A tap that found no room there does not: the page says so, and the visitor tries
 * a finger's width away without going back to the bar to arm it again. A copy on a tree that carries all it may
 * lets go: no tap could place it. `placedAt` is the hang point the ball took, or below 0 where it found none. To
 * let go without placing: Escape, a tap on the armed button or beside the tree, as before.
 */
export function staysArmed(kind: 'move' | 'copy', placedAt: number, full: boolean): boolean {
  if (placedAt >= 0) return false;
  return !(kind === 'copy' && full);
}

/**
 * Whether the bar of three is away from the selected ornament (decision (1466), 3, which changes (1413) by one
 * clause). A ball just hung keeps its ring and its name; its bar stood over the tree just above it, where the next
 * ball of a row goes, and took the next tap: Remove took off the ball just hung. So the bar does not show until the
 * ball itself is pressed, which is what ends "just hung". By keys nothing changes: a ball hung by keys, or reached
 * by them (`keys`: the keys hold the picture), shows its bar as before. Never in the film.
 */
export function barAway(justHung: boolean, hungByKeys: boolean, keys: boolean, film: boolean): boolean {
  return justHung && !hungByKeys && !keys && !film;
}

/**
 * The press is taught once a visit (decision (1466), 4): under the ring of the first ball that is hung with its bar
 * away stands one line that says a press on an ornament brings Move, Duplicate and Remove. `teachAt` is that ball
 * while the line stands, `taught` whether it has stood. It stands while that ball is selected with its bar away,
 * and never comes back: the next hang, a press on the ball or any other selection ends it.
 */
export function teachNext(teachAt: number | null, taught: boolean, away: boolean, selected: number | null): { teachAt: number | null; taught: boolean } {
  if (teachAt !== null) return away && selected === teachAt ? { teachAt, taught } : { teachAt: null, taught: true };
  return !taught && away && selected !== null ? { teachAt: selected, taught: true } : { teachAt: null, taught };
}

/** The words of the hint until the visitor's first gesture: what a drag and two fingers, or the wheel, do. */
export function firstWords(coarse: boolean, words: { firstTouch: string; firstMouse: string }): string {
  return coarse ? words.firstTouch : words.firstMouse;
}

/**
 * Whether the hint is drawn on the page (decision (1409)). While a hung ornament is selected, nothing is armed and
 * the hint is the pointer's, it is not: the bar of three and the name say then what can be done, and the name would
 * lie over the hint's words low on the tree. While Move or Copy is armed, or the keys hold the hint, it stays: its
 * words are the one place that says what the next tap or key does.
 */
export function hintShows(selected: boolean, armed: boolean, keys: boolean): boolean {
  return !selected || armed || keys;
}

/**
 * Whether the hint's word is a word of hanging, which the sheet shows too (decision (1420), 3.a). The phone's first
 * design left the hint out whole and Mend A let the first visit's word through; so in the Ornaments step a phone
 * said nothing of the tap that hangs, and nothing of the next tap while Move or Copy was armed. `hang` is the
 * Ornaments step or an armed Move or Copy. The keys' hint is not such a word: a sheet is held in the hands.
 */
export function hangWord(hang: boolean, keys: boolean): boolean {
  return hang && !keys;
}

/**
 * Where the word of an armed Move or Copy stands (decision (1423), 5), or null with nothing armed. `ring`: under the
 * ring of the armed ornament, in the name's place: the name is away then, the eye is on that ball, and the place
 * keeps clear of the ring, which the hint's words at the foot did not for a ball low on the tree. `hint`: in the
 * hint, where no ring is drawn (the scene gives the ornament no place, or photo mode), where the keys hold the hint, and in the film,
 * whose marker holds the name and nothing else.
 */
export function armedWordAt(armed: boolean, ring: boolean, keys: boolean, film: boolean): 'ring' | 'hint' | null {
  if (!armed) return null;
  return ring && !keys && !film ? 'ring' : 'hint';
}

/**
 * Whether the name under the ring of a selected ornament is drawn (decision (1409)): on the page not while Move or
 * Copy is armed, when the armed word takes its place (armedWordAt) and the visitor has read the name before the press.
 * In the film always.
 */
export function nameShows(armed: boolean, film: boolean): boolean {
  return film || !armed;
}

/** What the page knows of a press on the picture that met no hang point (row 174, ruling (1680), point 4 (c)). */
export interface NoBranchAsk {
  film: boolean;
  step: string;
  /** Move or Duplicate waited, or an ornament was chosen: that press lets go of it, and says nothing. */
  held: boolean;
  /** The scene's own box of the tree in the window, in CSS pixels; null where the scene gives none. */
  box: { left: number; top: number; right: number; bottom: number } | null;
  /**
   * The scene's own answer whether the press lies over the fir (its outline; ruling (1711), 4): asked only once the
   * step and the hand are right, never in the film. Null, or left out (a host that has no such answer): the box
   * stands in, as before. Nothing of the outline is told here: the scene alone knows where the fir is. With a
   * `reach` in CSS pixels the scene answers whether the fir lies within that reach of the point (ruling (1737), 3).
   */
  fir?: (at: { x: number; y: number }, reach?: number) => boolean | null;
  /**
   * The near band in CSS pixels (ruling (1726), 4 (b)): one least touch size, config's screens.minTouchPx. A press
   * beside the fir within it speaks as one over the fir: it is the reach the scene is asked with. Left out or 0:
   * the scene is asked of the press alone, and beside the fir is silent, as before.
   */
  near?: number;
  x: number;
  y: number;
  /** The pointer of the press: mouse, touch or pen. */
  pointer: string;
}

/**
 * The line for a press on the fir that met no branch, or null: the page says nothing (row 174). Near the tree a
 * click between two twigs hung nothing and the page was silent, so the press looked lost. In the Ornaments step
 * alone, only where nothing was armed or chosen (that press lets go, as before, without a word), and only over
 * the fir or just beside it: a press farther off stays silent, it is how a visitor lets go. Over the fir is the
 * scene's answer (`fir`, its outline): the box round the whole tree reached past the fir at its upper corners, and
 * a press on the wall there was told of a branch. Where the scene gives no answer the box stands in, as before.
 *
 * The near miss (ruling (1726), 4): a ball hangs only within the scene's reach of a seat, so a press a little off
 * the fir's edge hung nothing and was told nothing. A press beside the fir within the near band (`near`) says the
 * line too. The scene is asked once, with the band as its reach (ruling (1737), 3): over the fir and beside it lead
 * to the same line, so one answer is enough, and the page works out nothing of where the fir is.
 *
 * A mouse is told of the white ring, which shows where a click will hang; a finger or a pen has no ring before the
 * tap and is told to tap beside. Never in the film. It decides no place: the scene alone says where a ball goes.
 */
export function noBranchWords(q: NoBranchAsk, words: { noBranch: string; noBranchTouch: string }): string | null {
  if (q.film || q.step !== 'Ornaments' || q.held) return null;
  const near = q.near !== undefined && q.near > 0 && Number.isFinite(q.near) ? q.near : 0;
  const at = { x: q.x, y: q.y };
  const over = (near > 0 ? q.fir?.(at, near) : q.fir?.(at)) ?? (q.box !== null && q.x >= q.box.left && q.x <= q.box.right && q.y >= q.box.top && q.y <= q.box.bottom);
  if (!over) return null;
  return q.pointer === 'mouse' ? words.noBranch : words.noBranchTouch;
}

/** A ball as the scene draws it in the window: its middle and its radius, in CSS pixels. */
export interface DrawnBall {
  x: number;
  y: number;
  r: number;
}

/** What the page knows of a hang before it commits it (row 175, ruling (1771), 5). */
export interface HangAsk {
  film: boolean;
  /**
   * The pointed place in the window, in CSS pixels: the click or the tap, or with the keys the middle of the ball
   * as it would hang on the marker's own place. Null: nothing was pointed at, and the hang is not held to a place.
   */
  pointed: { x: number; y: number } | null;
  /**
   * The ball as the scene would draw it on the place the hang names (the host's placeDrawn). Null: the scene says
   * the window does not show it. Left out: the host has no such answer, and the hang stands as the scene names it.
   */
  ball?: DrawnBall | null;
  /** The band in CSS pixels: how far past its own radius the ball's middle may lie from the pointed place. */
  band: number;
  /** The scene's own answer for that place (the host's outside): it lies outside the free part of the window. */
  outside: boolean;
  /** Whether that ball lies whole in the free part of the window (hangWhole). */
  whole: boolean;
}

/**
 * Whether a ball lies whole in the free part of the window: `out` is the scene's own question of the box
 * (src/scenes/pointing.ts, outOfFree), asked at the ball's four outermost places. No box is told here.
 */
export function hangWhole(ball: DrawnBall, out: (x: number, y: number) => boolean): boolean {
  return !out(ball.x - ball.r, ball.y) && !out(ball.x + ball.r, ball.y) && !out(ball.x, ball.y - ball.r) && !out(ball.x, ball.y + ball.r);
}

/**
 * THE PAGE'S OWN GUARD OF A HANG (row 175, ruling (1771), 5): true where the hang may be committed. Near the tree a
 * click hung its ball hundreds of pixels away, or cut by the window's edge, and the visitor saw nothing of what the
 * click did. Before the commit the page asks the scene where the named ball would be drawn, and refuses the hang
 * where that ball's middle lies farther from the pointed place than its own radius and the band, where the window
 * does not show it, or where it is not whole in the free part. Then nothing hangs and the page says its line; the
 * ring under the mouse takes the same answer, so it stands only where a click would hang.
 *
 * It names no place and moves no ball: the scene alone says where a ball goes, and this only says no. Never in the
 * film, where every hang is the film's own. A host that cannot say where a ball is drawn is not guarded.
 */
export function hangNear(q: HangAsk): boolean {
  if (q.film || q.pointed === null || q.ball === undefined) return true;
  if (q.ball === null || q.outside || !q.whole) return false;
  const dx = q.ball.x - q.pointed.x;
  const dy = q.ball.y - q.pointed.y;
  const reach = q.ball.r + (q.band > 0 && Number.isFinite(q.band) ? q.band : 0);
  return dx * dx + dy * dy <= reach * reach;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

const storeOf = (): Store | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // A frame of another site, or a browser that keeps nothing: the hint then shows once a visit.
    return null;
  }
};

/** Whether this browser has seen a gesture on the tree before. False where nothing can be remembered. */
export function gesturedBefore(store: Store | null = storeOf()): boolean {
  try {
    return store?.getItem(FIRST_KEY) === '1';
  } catch {
    return false;
  }
}

/** Remembers that a gesture was made, so the hint does not come back on the next visit. */
export function rememberGesture(store: Store | null = storeOf()): void {
  try {
    store?.setItem(FIRST_KEY, '1');
  } catch {
    /* nothing is kept, and that is no fault */
  }
}
