// The three rooms as plans (kit/02-SUBJECT.md, The rooms): where the walls, the openings and the big things
// stand, in metres. A plan is measured from the room's own back left floor corner: x to the right, y up,
// z toward the camera. The tree stands at `tree`; the scene puts the tree at the world's centre.
//
// STAND-IN: sizes and places are read off the approved room pictures (S1e, S3, S4) by eye. Phase 3 and 4 build
// the real sets on these plans and may move things to match the pictures.

import { cos, sin } from '../../core/exact';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = [
  'room-living', 'room-fire', 'window-snow', 'room-cabin', 'room-studio', 'colour-wheel', 'room-switches',
] as const;

/** Every room is about this big (kit/02-SUBJECT.md, Scale). */
export const ROOM_SIZE = { width: 5.5, depth: 4.5, height: 2.7 } as const;
/** Nothing that stands on the floor may come closer to the trunk than this: the widest tree, its base and its gifts. */
export const TREE_CLEARANCE = 1.0;
export const WALL_THICKNESS = 0.1;
/**
 * How far the shell runs on past the room itself, in metres (row 50 of kit/REQUESTS.md). The film's lenses stand
 * where the cut puts them, and some stand outside the room: the farthest 3.52 m past the open front (8.02 m deep,
 * S03 frame 359, in the living room; 7.29 m in the cabin, 6.69 m in the studio), and the farthest outside the left
 * wall's line 1.87 m out (S03 frame 252), as the film builder measured every lens on the plan. So that no lens sees the shell end, the floor, the ceiling and the side walls run on
 * forward past the open front, and the floor, the ceiling and the back wall run on sideways under the left wall's
 * line, each with half a metre to spare. No lens stands outside the right wall's line. The room itself keeps its
 * size: where things stand, the clearance and the open front are measured by ROOM_SIZE as before.
 */
export const SHELL_REACH = { front: 4.1, left: 2.4 } as const;
/** The room's own size and no more: the shell as it stood before row 50. */
export const NO_REACH = { front: 0, left: 0 } as const;

type V3 = [number, number, number];

export interface RoomBox {
  name: string;
  /** Width (x), height (y), depth (z). */
  size: V3;
  /** Its centre. */
  at: V3;
  colour: number;
  /** Lies flat on the floor (a rug, a hearth pad), so the tree and its gifts may stand on it. */
  flat?: boolean;
  /** Gives light of its own, this many times its colour. */
  glow?: number;
  /** Shown only while this switch of the room (0 or 1, in the order of `catalogue.rooms[].switches`) is on. */
  onSwitch?: 0 | 1;
}

export interface RoomOpening {
  name: string;
  wall: 'back' | 'left' | 'right';
  /** Along the wall: x for the back wall, z for a side wall. */
  from: number;
  to: number;
  sill: number;
  head: number;
  /** The colour seen through it. */
  view: number;
}

export interface RoomPlan {
  id: string;
  /** Where the trunk stands: x and z. */
  tree: [number, number];
  /**
   * The room's turn about the trunk, in degrees: the bearing of the hero's line of sight right of square to the back
   * wall. The cameras are placed from the tree and are not turned: the room is. None, or 0, is a room seen square on.
   */
  turn?: number;
  floor: number;
  walls: number;
  ceiling: number;
  openings: RoomOpening[];
  boxes: RoomBox[];
  /** What each of the room's two switches does to the stand-in, in words. */
  switches: [string, string];
  /** How much each switch, while on, lifts the unlit tree: the stand-in for the fire, the stove or the wheel lighting it. */
  treeLift: [number, number];
  standIn: boolean;
}

const NIGHT = 0x1b2c52;

export const ROOM_PLANS: Readonly<Record<string, RoomPlan>> = {
  // S1e, read off the picture in numbers: a corner view of two walls. On the back wall a stone chimney breast with a
  // fire stands between dark bookcases; the tree stands in the corner at the right; the window with blue snowfall
  // is on the right wall; a leather armchair stands under it toward the front, and a rug lies before the tree.
  // The chimney breast is 1.39 m wide, from x 2.69 to 4.08: through the hero's lens and the lens read off S1e the
  // breast's two edges land where S1e has them (0.177 and 0.419 of the picture's width) at 2.61 to 3.99 and at 2.77
  // to 4.18, and this is the middle of the two. The trunk, the room's corner and the window already stood where S1e
  // has them, so nothing else of the room moved. The mantel's ends, the firebox's mouth and the hearth slab's ends
  // are read off S1e the same way, each on its own rows; the bookcases fill the wall to either side, the right one
  // ending where it did; the fire tools keep their place from the slab's right end, and the wood stack lies where
  // S1e's logs lie, before the slab's left end (x 2.31 to 2.70 by the same reading).
  // The hearth slab is low, its top 0.10 m over the floor, as S1e's reads by two ways (straight off the picture's
  // rows through the lens read off S1e, and by spans as shares of the mouth's width). The firebox's foot stands on
  // it, so the mouth is 0.77 m high as S1e's; the mantel and the firebox's head already stood as S1e's. S1e's slab
  // also reaches 0.6 to 0.7 m out from the wall, and its logs lie on its left end. That depth is not taken: the
  // slab's front would stand where gifts may stand (tests/clearance.test.ts). A named difference.
  // Plan change C: the grate stands at the front of the firebox, as S1e's: its front log lies on the mouth's line
  // (it lay 0.13 m behind it), its bars' turned up ends stand 0.07 m before that on the slab, and coals spill before
  // them. The flame, the ember bed and the bake's fire box moved forward with it by the same 0.13 m (shares of the
  // firebox's depth in the settings: grate, flame.sheets, baked.fire). No box of the plan moved: the firebox, the
  // slab, the fire tools and the wood stack stand as they stood.
  // Plan change D: the firebox's two cheeks are splayed to face the fire, as S1e's: each stands 0.25 m in from the
  // mouth's side at the back (33 degrees from square), so the back is 0.41 m wide behind a mouth of 0.91 m. Read off
  // S1e: the line where its back meets its far cheek stands 0.456 of the mouth's width from the near side. The
  // mouth's width and height stay, and no box of the plan moved (the settings hold the splay: firebox.splay).
  // Plan change E: the fire is laid at the near end of a narrower grate, as S1e's reads through its own lens. The
  // grate is 0.51 of the mouth wide (it was 0.62): its far end came in 0.10 m, its near end did not move, so its
  // middle stands 0.05 m toward the near cheek (the settings: grate.wide, grate.off). The logs, the flames that
  // stand on them, the place the fire's light comes from and the bake's fire box and log shades stand 0.14 m toward
  // the near cheek (fireOffMiddle); the front log hangs 0.08 m over the grate's near end, before the mouth's line.
  // The iron stays 0.057 m clear of each cheek's face and no log comes nearer the brick than 0.041 m. Read off S1e
  // as shares of the mouth's breadth through the corner lens: right bar's tip 0.69 (ours 0.75, was 0.84), right
  // front foot 0.74 (0.72, was 0.82), the bed's right end 0.77 (0.84, was 0.95), the front log 0.14 to 0.64 (0.15
  // to 0.65, was 0.31 to 0.80), the flame's middle 0.31 (0.30, was 0.46). No box of the plan moved.
  living: {
    id: 'living',
    tree: [4.5, 1.65],
    // The lens of S1e looks into the corner 47.5 degrees right of square to the back wall (read off the picture).
    turn: 47.5,
    floor: 0x47423d,
    walls: 0x8d8a85,
    ceiling: 0x9a9792,
    openings: [{ name: 'window', wall: 'right', from: 2.2, to: 3.3, sill: 0.55, head: 2.3, view: NIGHT }],
    boxes: [
      { name: 'bookshelf left', size: [2.69, 2.7, 0.4], at: [1.345, 1.35, 0.2], colour: 0x3a3835 },
      { name: 'hearth', size: [1.39, 2.7, 0.52], at: [3.385, 1.35, 0.26], colour: 0x74706b },
      { name: 'firebox', size: [0.91, 0.77, 0.04], at: [3.355, 0.495, 0.54], colour: 0x1c1a19 },
      { name: 'fire', size: [0.6, 0.3, 0.04], at: [3.355, 0.31, 0.57], colour: 0xff8a3c, glow: 5, onSwitch: 0 },
      { name: 'hearth slab', size: [1.47, 0.1, 0.38], at: [3.435, 0.05, 0.71], colour: 0x66625d },
      { name: 'mantel', size: [1.61, 0.15, 0.22], at: [3.375, 1.335, 0.63], colour: 0x5a4c40 },
      // The built right case carries a crown (roomSettings.living.bookcase.joineryRight) that stands 0.06 m
      // over this box and 0.05 m before its front. The box is not the mesh.
      { name: 'bookshelf right', size: [1.37, 2.6, 0.38], at: [4.765, 1.3, 0.19], colour: 0x3a3835 },
      { name: 'armchair', size: [1.2, 0.91, 1.2], at: [4.8, 0.455, 3.45], colour: 0x5d4b3f },
      // The rug's box is square to the room; the built room lays its mesh turned 5 degrees about this middle
      // (roomSettings.living.rug.turn), so the two differ by some centimetres at the corners. The box is not
      // the mesh. It lies where S1e's rug lies, read back onto the floor through the hero lens.
      { name: 'rug', size: [2.54, 0.012, 1.6], at: [3.45, 0.006, 3.55], colour: 0x6b5852, flat: true },
      { name: 'wood stack', size: [0.5, 0.3, 0.35], at: [2.5, 0.15, 1.095], colour: 0x6a4a30 },
      { name: 'fire tools', size: [0.16, 0.7, 0.16], at: [4.05, 0.45, 0.62], colour: 0x1c1b1a },
      { name: 'snowfall', size: [0.02, 1.7, 1.05], at: [5.7, 1.425, 2.75], colour: 0x9fb6de, glow: 0.22, onSwitch: 1 },
    ],
    switches: ['the fire glows in the firebox', 'a pale sheet stands outside the window'],
    treeLift: [0.06, 0],
    standIn: true,
  },
  // S3: pine walls, a wood stove with its flue at the left, the tree in front of a big window on a snowy forest,
  // a second window round the corner at the right, a bench under it.
  cabin: {
    id: 'cabin',
    tree: [3.75, 1.3],
    floor: 0x8a8378,
    walls: 0xa39d92,
    ceiling: 0xa8a297,
    openings: [
      { name: 'forest window', wall: 'back', from: 2.75, to: 4.75, sill: 0.3, head: 2.5, view: 0x2c467a },
      { name: 'corner window', wall: 'right', from: 0.3, to: 2.6, sill: 0.3, head: 2.5, view: 0x2c467a },
    ],
    boxes: [
      { name: 'stove shield', size: [1.2, 1.3, 0.04], at: [1.25, 0.65, 0.02], colour: 0x2a2928 },
      { name: 'stove', size: [0.62, 0.78, 0.5], at: [1.25, 0.44, 0.6], colour: 0x232221 },
      { name: 'stove fire', size: [0.34, 0.2, 0.02], at: [1.25, 0.5, 0.86], colour: 0xff8a3c, glow: 5, onSwitch: 0 },
      { name: 'flue', size: [0.16, 1.87, 0.16], at: [1.25, 1.765, 0.55], colour: 0x232221 },
      { name: 'hearth pad', size: [1.3, 0.03, 1.2], at: [1.25, 0.015, 0.75], colour: 0x2a2928, flat: true },
      { name: 'shelf', size: [0.9, 0.04, 0.2], at: [0.5, 1.15, 0.1], colour: 0x8f887c },
      { name: 'bench', size: [0.9, 0.45, 0.4], at: [4.95, 0.225, 2.3], colour: 0x8f887c },
      { name: 'snowfall', size: [1.9, 2.1, 0.02], at: [3.75, 1.4, -0.2], colour: 0xa9bfe6, glow: 0.22, onSwitch: 1 },
    ],
    switches: ['the fire glows in the stove', 'a pale sheet stands outside the forest window'],
    treeLift: [0.05, 0],
    standIn: true,
  },
  // S4: a black stage with a glossy floor and a turning colour wheel on a stand, left of the tree.
  studio: {
    id: 'studio',
    tree: [3.3, 1.9],
    floor: 0x4a4a50,
    walls: 0x303036,
    ceiling: 0x2a2a30,
    openings: [],
    boxes: [
      { name: 'colour wheel foot', size: [0.3, 0.02, 0.3], at: [2.0, 0.01, 1.75], colour: 0x6f7378, flat: true },
      { name: 'colour wheel pole', size: [0.03, 1.1, 0.03], at: [2.0, 0.56, 1.75], colour: 0x8a8e93 },
      { name: 'colour wheel lamp', size: [0.34, 0.34, 0.06], at: [2.0, 1.25, 1.75], colour: 0x5a5d61 },
      { name: 'colour wheel light', size: [0.26, 0.26, 0.02], at: [2.0, 1.25, 1.79], colour: 0xff5fb0, glow: 4, onSwitch: 0 },
    ],
    switches: ['the colour wheel lamp glows', 'nothing yet: floor reflections arrive with the real floor'],
    treeLift: [0.5, 0],
    standIn: true,
  },
};

/** The plan of a room, or the default room's plan for a name that is not a room. */
export function roomPlan(id: string): RoomPlan {
  return ROOM_PLANS[id] ?? ROOM_PLANS.living!;
}

/** The room's turn about the trunk in radians, and its cosine and sine. */
export function roomTurn(plan: RoomPlan): { angle: number; cos: number; sin: number } {
  const angle = ((plan.turn ?? 0) * Math.PI) / 180;
  return angle === 0 ? { angle: 0, cos: 1, sin: 0 } : { angle, cos: cos(angle), sin: sin(angle) };
}

/** A point of a plan measured from the trunk, before the room's turn: the room's own frame, x right, z to the front. */
export function fromTrunk(plan: RoomPlan, at: Readonly<V3>): V3 {
  return [at[0] - plan.tree[0], at[1], at[2] - plan.tree[1]];
}

/**
 * A point of a plan in world coordinates, where the trunk stands at x 0, z 0 and the room is turned about it so
 * that the hero's line of sight runs straight down the world's z.
 */
export function inWorld(plan: RoomPlan, at: Readonly<V3>): V3 {
  const [x, y, z] = fromTrunk(plan, at);
  const { cos: c, sin: s } = roomTurn(plan);
  return [x * c + z * s, y, z * c - x * s];
}

/** The other way: a point of the world in the plan's own measure, from the room's back left floor corner. */
export function inPlan(plan: RoomPlan, at: Readonly<V3>): V3 {
  const { cos: c, sin: s } = roomTurn(plan);
  return [at[0] * c - at[2] * s + plan.tree[0], at[1], at[0] * s + at[2] * c + plan.tree[1]];
}

export interface WallPiece {
  name: string;
  size: V3;
  at: V3;
}

/**
 * The three walls of a room cut into plain boxes round their openings, the floor and the ceiling, in plan
 * coordinates. There is no front wall: the camera stands there. The pieces are the room's own, by the same names,
 * made longer by the shell's reach: a wall the lens stands behind is left out whole, with all that was added to it.
 */
export function wallPieces(plan: RoomPlan, reach: { front: number; left: number } = SHELL_REACH): WallPiece[] {
  const { width, depth, height } = ROOM_SIZE;
  const t = WALL_THICKNESS;
  const wide = width + reach.left;
  const deep = depth + reach.front;
  const out: WallPiece[] = [
    { name: 'floor', size: [wide, t, deep], at: [width - wide / 2, -t / 2, deep / 2] },
    { name: 'ceiling', size: [wide, t, deep], at: [width - wide / 2, height + t / 2, deep / 2] },
  ];
  // Each wall from where it starts to where it ends, along itself: the back wall from under the left wall's line,
  // the side walls on past the open front.
  const walls: { wall: RoomOpening['wall']; start: number; length: number }[] = [
    { wall: 'back', start: -reach.left, length: width },
    { wall: 'left', start: 0, length: deep },
    { wall: 'right', start: 0, length: deep },
  ];
  for (const { wall, start, length } of walls) {
    // A stretch of wall from a to b along the wall, from y0 to y1.
    const piece = (name: string, a: number, b: number, y0: number, y1: number): void => {
      if (b - a <= 1e-6 || y1 - y0 <= 1e-6) return;
      const mid = (a + b) / 2;
      const y = (y0 + y1) / 2;
      if (wall === 'back') out.push({ name, size: [b - a, y1 - y0, t], at: [mid, y, -t / 2] });
      else out.push({ name, size: [t, y1 - y0, b - a], at: [wall === 'left' ? -t / 2 : width + t / 2, y, mid] });
    };
    const holes = plan.openings.filter((o) => o.wall === wall).sort((p, q) => p.from - q.from);
    let from = start;
    for (const hole of holes) {
      piece(`${wall} wall`, from, hole.from, 0, height);
      piece(`${wall} wall under ${hole.name}`, hole.from, hole.to, 0, hole.sill);
      piece(`${wall} wall over ${hole.name}`, hole.from, hole.to, hole.head, height);
      from = hole.to;
    }
    piece(`${wall} wall`, from, length, 0, height);
  }
  return out;
}
