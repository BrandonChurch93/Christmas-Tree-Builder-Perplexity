// The window as the page draws it, behind a word that is off: the whole window nearer the tree along its wall,
// with both drapes hung to the approved room's places. The plan itself and the first bake keep the window of the
// rule. With the word on the page reads a second bake, of the room as drawn then (livingLightNear.ts, bake b24),
// which lies beside the first; the word moves no file of the first. A private drawing first (Decision (783)),
// baked on the lead's word (Decision (795) point 6).
import type { DrapeBroad, DrapeSettings } from './drapes';
import type { RoomPlan } from './plan';

export interface WindowNearer {
  readonly on: boolean;
  /** How far the window stands nearer the tree along its wall, metres. */
  readonly by: number;
  /** The drape between the tree and the window: how far it hangs past the window's side and over the glass. */
  readonly wideLeft: number;
  readonly overLeft: number;
  /** The drape past the window: how far it comes over the glass. */
  readonly overRight: number;
}

/** The plan as drawn: with the word on, every opening named window stands so far nearer the wall's beginning. */
export function planDrawn(plan: RoomPlan, near: WindowNearer): RoomPlan {
  if (!near.on) return plan;
  return { ...plan, openings: plan.openings.map((o) => (o.name === 'window' ? { ...o, from: o.from - near.by, to: o.to - near.by } : o)) };
}

/** The cloth's settings as drawn: with the word on, the drape between the tree and the window by its own two. */
export function clothDrawn<T extends DrapeSettings>(c: T, near: WindowNearer): T {
  return near.on ? { ...c, wideLeft: near.wideLeft, over: near.overLeft } : c;
}

/** The broader drape past the window as drawn: with the word on it is on, and comes over the glass by the word's own. */
export function broadDrawn(broad: DrapeBroad, near: WindowNearer): DrapeBroad {
  return near.on ? { ...broad, on: true, over: near.overRight } : broad;
}
