// The view: the part of the screen's state that is not the design (kit/05-ARCHITECTURE.md, The state).
// The screen is a function of the design, the view and time. The view holds how far the tree is turned, where the camera
// stands, the open step, the selected ornament, lights out and photo mode. Like the design it is one plain object, never changed in place.
// A share link and the undo history carry the design only: the view is how a visitor looks at it, not what it is.
import { MAX_HANG_POINT, type Catalogue, type Design } from './design';

export interface View {
  /** The open step, one of the catalogue's eight, by name. */
  readonly step: string;
  /** The hang point of the selected ornament, or null for none. Photo mode shows no selection. */
  readonly selected: number | null;
  /** The room lamps are off. The design keeps its own lamp setting for when they come back on. */
  readonly lightsOut: boolean;
  /** Photo mode: the panel steps aside and a frame guide shows. */
  readonly photo: boolean;
  /** The frame guide of photo mode, one of the catalogue's, kept while photo mode is closed. */
  readonly photoFrame: string;
  /**
   * How far the tree is turned on its stand from the first view, in degrees, from 0 up to but not 360, counted the way
   * the near side of the tree goes to the right. The tree turns, not the room: the camera stays in the open side of the
   * room, so every side of the tree can be reached and the picture never looks out of the room.
   */
  readonly turn: number;
  /** How far the camera looks down on the tree (above 0) or up at it (below 0), in degrees. */
  readonly tilt: number;
  /** How close the camera has come: 0 is the whole tree, 1 is as close as it goes. */
  readonly closer: number;
}

type Draft = { -readonly [K in keyof View]: View[K] };

/**
 * The least and the most the camera tilts, in degrees. First numbers, held low enough that the first view's camera stays
 * under the ceiling: the camera's limits are settled with the camera (Phase 2 work list, item 7).
 */
export const TILT_MIN = -10;
export const TILT_MAX = 15;

/** What a visitor first meets: the first step open, nothing selected, the lamps on, the tree and the camera as the first view has them. */
export function openingView(cat: Catalogue): View {
  return { step: cat.steps[0]!, selected: null, lightsOut: false, photo: false, photoFrame: cat.photoFrames[0]!, turn: 0, tilt: 0, closer: 0 };
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** A name as the list has it: the same name, or the same letters in another case; else the first of the list. */
function named(v: unknown, list: readonly string[]): string {
  if (typeof v === 'string') {
    if (list.includes(v)) return v;
    const low = v.trim().toLowerCase();
    const hit = list.find((n) => n.toLowerCase() === low);
    if (hit) return hit;
  }
  return list[0]!;
}

/** A turn brought into one round: 370 is 10, and 10 the other way is 350. A turn already inside the round is kept to its last digit. */
export function wrapTurn(deg: number): number {
  // Brought round again, a turn inside the round could come back changed in its last digit, so a view repaired twice
  // would not be the view repaired once.
  if (deg >= 0 && deg < 360) return deg + 0;
  const t = ((deg % 360) + 360) % 360;
  // A turn a hair under a whole round the other way can round up to 360 itself; 360 is 0.
  return t >= 360 || t === 0 ? 0 : t;
}

/**
 * Any value made into a view. Bad or old input is repaired, never refused: a step the catalogue does not list opens
 * the first step, a frame guide it does not list is the first one, a turn is brought into one round, tilt and
 * closeness are held inside their limits, and a selection stays only if it is the hang point of an ornament the
 * design carries (with no design given: any hang point a design could name). Photo mode shows no selection.
 */
export function repairView(raw: unknown, cat: Catalogue, design?: Design): View {
  const out: Draft = { ...openingView(cat) };
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return out;
  const r = raw as Record<string, unknown>;
  out.step = named(r.step, cat.steps);
  out.photoFrame = named(r.photoFrame, cat.photoFrames);
  out.lightsOut = r.lightsOut === true;
  out.photo = r.photo === true;
  const turn = num(r.turn);
  if (turn !== null) out.turn = wrapTurn(turn);
  const tilt = num(r.tilt);
  if (tilt !== null) out.tilt = clamp(tilt, TILT_MIN, TILT_MAX) + 0;
  const closer = num(r.closer);
  if (closer !== null) out.closer = clamp(closer, 0, 1) + 0;
  const at = num(r.selected);
  if (at !== null && Number.isInteger(at) && at >= 0 && at <= MAX_HANG_POINT && !out.photo) {
    if (design === undefined || design.ornaments.some((o) => o.at === at)) out.selected = at;
  }
  return out;
}

/** The same view, field by field. */
export function sameView(a: View, b: View): boolean {
  return (
    a.step === b.step &&
    a.selected === b.selected &&
    a.lightsOut === b.lightsOut &&
    a.photo === b.photo &&
    a.photoFrame === b.photoFrame &&
    a.turn === b.turn &&
    a.tilt === b.tilt &&
    a.closer === b.closer
  );
}

/** A view with some of its fields changed, repaired as a whole, so a change can never leave it in a state the screen cannot show. */
export function changeView(view: View, change: Partial<View>, cat: Catalogue, design?: Design): View {
  return repairView({ ...view, ...change }, cat, design);
}

/** The view a design can still show: its selection is dropped when the design no longer carries that ornament. */
export function viewFor(view: View, design: Design, cat: Catalogue): View {
  return repairView(view, cat, design);
}
