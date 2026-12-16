// The drapes of a room's window, by rule from the plan and the room's settings: where each hangs and how far its
// folds stand off the wall. The page draws them and the bake shades with them from this one rule.
import { ROOM_SIZE, type RoomPlan } from './plan';

type V3 = [number, number, number];

export interface DrapeSettings {
  /** How far a drape hangs past the window's side; wideLeft is the one between the tree and the window. */
  readonly wide: number;
  readonly wideLeft: number;
  /** How far it comes over the glass. */
  readonly over: number;
  /** From and to how far the cloth stands off the wall where it hangs flat. */
  readonly proud: readonly [number, number];
  /** How far the deepest fold stands off the wall, and how wide one fold is. */
  readonly deep: number;
  readonly fold: number;
  /** The reach round the trunk the cloth stays out of, so the gifts keep theirs. */
  readonly keep: number;
}

export interface Drape {
  readonly wall: 'back' | 'left' | 'right';
  /** Along the wall, from and to; and from how high to how high. */
  readonly from: number;
  readonly to: number;
  readonly bottom: number;
  readonly top: number;
}

/** One drape each side of every window, as far as the wall lets them. */
export function drapesOf(plan: RoomPlan, c: DrapeSettings): Drape[] {
  const list: Drape[] = [];
  for (const o of plan.openings) {
    if (o.name !== 'window') continue;
    const long = o.wall === 'back' ? ROOM_SIZE.width : ROOM_SIZE.depth;
    const top = o.head + 0.2;
    list.push({ wall: o.wall, from: Math.max(0.01, o.from - c.wideLeft), to: o.from + c.over, bottom: 0.015, top });
    list.push({ wall: o.wall, from: o.to - c.over, to: Math.min(long - 0.01, o.to + c.wide), bottom: 0.015, top });
  }
  return list;
}

/** The drape past the window hung broader over the glass, behind a word of its own. */
export interface DrapeBroad {
  readonly on: boolean;
  /** How far that drape then comes over the glass. */
  readonly over: number;
  /** How far off the wall its cloth then lies at the least. */
  readonly clear: number;
  /** How wide one of its folds then is, and the power that narrows its creases all the way down (1: none). */
  readonly fold: number;
  readonly crease: number;
}

/** The drapes as the page draws them: the drapes of the rule, and with the word on the one past the window begins
 * so far over the glass. The first bake and its light sheet keep the drapes of the rule; the second bake, read
 * with the window drawn nearer the tree, holds them as drawn (lightSheet's third word). */
export function drapesDrawn(plan: RoomPlan, c: DrapeSettings, broad: DrapeBroad): Drape[] {
  const hung = drapesOf(plan, c);
  if (!broad.on) return hung;
  return hung.map((d) => {
    const o = plan.openings.find((w) => w.name === 'window' && w.wall === d.wall && d.from === w.to - c.over);
    return o ? { ...d, from: Math.max(o.from + c.over, o.to - broad.over) } : d;
  });
}

/** How far off the wall the folds may stand at a place along it: the deepest fold, less where the trunk is near. */
export function drapeDeep(plan: RoomPlan, c: DrapeSettings, wall: Drape['wall'], along: number): number {
  const [tx, tz] = plan.tree;
  const off = wall === 'right' ? ROOM_SIZE.width - tx : wall === 'left' ? tx : tz;
  const by = along - (wall === 'back' ? tx : tz);
  const room = by * by < c.keep * c.keep ? off - Math.sqrt(c.keep * c.keep - by * by) : c.deep;
  return Math.max(c.proud[1], Math.min(c.deep, room));
}

/** A place on a wall in the plan's measure: so far along, so high, so far into the room. */
export function onWallOf(wall: Drape['wall'], along: number, y: number, into: number): V3 {
  if (wall === 'back') return [along, y, into];
  if (wall === 'left') return [into, y, along];
  return [ROOM_SIZE.width - into, y, along];
}

/** The drapes as plain boxes for the bake: slices along the wall, each as deep as its folds stand. With a third
 * word, the broader drape as drawn, they are the drapes as drawn (the second bake). */
export function drapeBoxes(plan: RoomPlan, c: DrapeSettings, broad?: DrapeBroad): { lo: V3; hi: V3 }[] {
  const boxes: { lo: V3; hi: V3 }[] = [];
  for (const d of broad ? drapesDrawn(plan, c, broad) : drapesOf(plan, c)) {
    const n = Math.max(1, Math.round((d.to - d.from) / 0.05));
    for (let i = 0; i < n; i++) {
      const a0 = d.from + ((d.to - d.from) * i) / n;
      const a1 = d.from + ((d.to - d.from) * (i + 1)) / n;
      const deep = drapeDeep(plan, c, d.wall, (a0 + a1) / 2);
      const p = onWallOf(d.wall, a0, d.bottom, c.proud[0]);
      const q = onWallOf(d.wall, a1, d.top, deep);
      boxes.push({ lo: [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.min(p[2], q[2])], hi: [Math.max(p[0], q[0]), Math.max(p[1], q[1]), Math.max(p[2], q[2])] });
    }
  }
  return boxes;
}
