// The light sheet of a room: where each big surface lies on one square sheet, by rule from the plan. The bake
// (pipeline/rooms/bake_room.py) and the page lay the surfaces out with this one function, so no layout is stored.
// A place on the sheet is in metres; the sheet's side is the same for every layer.
import { drapeDeep, drapesOf, onWallOf, type DrapeSettings } from './drapes';
import { ROOM_SIZE, type RoomPlan } from './plan';
import { roomSettings } from './roomSettings';

type V3 = [number, number, number];

/** A flat piece of the room on the sheet: a corner in the plan's measure, its two edges, and where it lies on the sheet. */
export interface LightRegion {
  readonly name: string;
  readonly at: V3;
  readonly u: V3;
  readonly v: V3;
  /** The side the light falls on. */
  readonly facing: V3;
  /** On the sheet, in metres: left, bottom. Its width and height are the lengths of u and v. */
  readonly sheet: [number, number];
  /** Holes (a window, the firebox's mouth), each from and to along u and along v, in metres. */
  readonly holes: [number, number, number, number][];
}

export interface LightSheet {
  /** The side of the square sheet, metres. */
  readonly side: number;
  readonly regions: LightRegion[];
}

/**
 * STOPGAP, struck at the next bake: the armchair's box as the shipped sheets were baked, its height in metres.
 * The bake had the box 0.80 m high; the plan now draws it 0.91 m high (row 124: the chair's back went up), on the
 * same floor and with the same length and width. Until a new bake the sheet and its key read the chair's box no
 * higher than this, so every piece lies where the bake laid it; what of the chair stands over 0.80 m takes the
 * light of the top row of each side's piece. At the next bake, for whatever reason it comes, the box bakes at
 * the plan's height and this constant goes (tests/room-light.test.ts fails on the day the two are equal).
 */
export const CHAIR_BAKED_HEIGHT = 0.8;

/** The gap between two pieces on the sheet, metres: wide enough that one never bleeds into the next. */
export const SHEET_GAP = 0.12;

/** The order of the pieces: the shader finds a piece by this number. */
export const LIGHT_REGIONS = ['floor', 'ceiling', 'back', 'left', 'right', 'breast', 'cheek left', 'cheek right', 'slab', 'chair top', 'chair west', 'chair east', 'chair north', 'chair south', 'drape 1 face', 'drape 1 before', 'drape 1 after', 'drape 2 face', 'drape 2 before', 'drape 2 after'] as const;

/** The number of the first drape's first piece: each drape has three, its face and its two flanks. */
export const DRAPE_REGION = 14;

export function lightSheet(plan: RoomPlan, cloth: DrapeSettings = roomSettings.living.curtain): LightSheet {
  const { width: W, depth: D, height: H } = ROOM_SIZE;
  const box = (name: string): { lo: V3; hi: V3 } | null => {
    const b = plan.boxes.find((x) => x.name === name);
    return b ? { lo: [b.at[0] - b.size[0] / 2, b.at[1] - b.size[1] / 2, b.at[2] - b.size[2] / 2], hi: [b.at[0] + b.size[0] / 2, b.at[1] + b.size[1] / 2, b.at[2] + b.size[2] / 2] } : null;
  };
  const breast = box('hearth') ?? { lo: [0, 0, 0] as V3, hi: [0.5, H, 0.3] as V3 };
  const slab = box('hearth slab') ?? { lo: [breast.lo[0], 0, breast.hi[2]] as V3, hi: [breast.hi[0], 0.1, breast.hi[2] + 0.3] as V3 };
  const mouth = box('firebox');
  // The armchair's box takes the room's light on its top and its four sides, so the chair is lit at its place.
  const chair = box('armchair') ?? { lo: [0.1, 0, D - 0.3] as V3, hi: [0.3, 0.2, D - 0.1] as V3 };
  chair.hi[1] = Math.min(chair.hi[1], chair.lo[1] + CHAIR_BAKED_HEIGHT);
  const cs: V3 = [chair.hi[0] - chair.lo[0], chair.hi[1] - chair.lo[1], chair.hi[2] - chair.lo[2]];
  const hole = (wall: 'back' | 'left' | 'right'): [number, number, number, number][] =>
    plan.openings.filter((o) => o.wall === wall).map((o) => [o.from, o.to, o.sill, o.head]);
  const pieces: Omit<LightRegion, 'sheet'>[] = [
    { name: 'floor', at: [0, 0, 0], u: [W, 0, 0], v: [0, 0, D], facing: [0, 1, 0], holes: [] },
    { name: 'ceiling', at: [0, H, 0], u: [W, 0, 0], v: [0, 0, D], facing: [0, -1, 0], holes: [] },
    { name: 'back', at: [0, 0, 0], u: [W, 0, 0], v: [0, H, 0], facing: [0, 0, 1], holes: hole('back') },
    { name: 'left', at: [0, 0, 0], u: [0, 0, D], v: [0, H, 0], facing: [1, 0, 0], holes: hole('left') },
    { name: 'right', at: [W, 0, 0], u: [0, 0, D], v: [0, H, 0], facing: [-1, 0, 0], holes: hole('right') },
    {
      name: 'breast', at: [breast.lo[0], 0, breast.hi[2]], u: [breast.hi[0] - breast.lo[0], 0, 0], v: [0, breast.hi[1], 0], facing: [0, 0, 1],
      holes: mouth ? [[mouth.lo[0] - breast.lo[0], mouth.hi[0] - breast.lo[0], 0, mouth.hi[1]]] : [],
    },
    { name: 'cheek left', at: [breast.lo[0], 0, 0], u: [0, 0, breast.hi[2]], v: [0, breast.hi[1], 0], facing: [-1, 0, 0], holes: [] },
    { name: 'cheek right', at: [breast.hi[0], 0, 0], u: [0, 0, breast.hi[2]], v: [0, breast.hi[1], 0], facing: [1, 0, 0], holes: [] },
    { name: 'slab', at: [slab.lo[0], slab.hi[1], breast.hi[2]], u: [slab.hi[0] - slab.lo[0], 0, 0], v: [0, 0, slab.hi[2] - breast.hi[2]], facing: [0, 1, 0], holes: [] },
    { name: 'chair top', at: [chair.lo[0], chair.hi[1], chair.lo[2]], u: [cs[0], 0, 0], v: [0, 0, cs[2]], facing: [0, 1, 0], holes: [] },
    { name: 'chair west', at: [chair.lo[0], chair.lo[1], chair.lo[2]], u: [0, 0, cs[2]], v: [0, cs[1], 0], facing: [-1, 0, 0], holes: [] },
    { name: 'chair east', at: [chair.hi[0], chair.lo[1], chair.lo[2]], u: [0, 0, cs[2]], v: [0, cs[1], 0], facing: [1, 0, 0], holes: [] },
    { name: 'chair north', at: [chair.lo[0], chair.lo[1], chair.lo[2]], u: [cs[0], 0, 0], v: [0, cs[1], 0], facing: [0, 0, -1], holes: [] },
    { name: 'chair south', at: [chair.lo[0], chair.lo[1], chair.hi[2]], u: [cs[0], 0, 0], v: [0, cs[1], 0], facing: [0, 0, 1], holes: [] },
  ];
  // The two drapes of the window take the room's light at their own place, as cloth that stands off the wall: the
  // face that looks into the room (it leans where the folds thin toward the tree) and the two flanks at the cloth's
  // ends, one looking back along the wall and one on. A room with fewer drapes keeps the pieces, a hand wide.
  const hung = drapesOf(plan, cloth);
  for (let i = 0; i < 2; i++) {
    const d = hung[i];
    const name = `drape ${i + 1}`;
    if (!d) {
      for (const part of ['face', 'before', 'after']) pieces.push({ name: `${name} ${part}`, at: [0.1 + 0.2 * i, 0.1, 0.1], u: [0.1, 0, 0], v: [0, 0.1, 0], facing: [0, 0, 1], holes: [] });
      continue;
    }
    const tall = d.top - d.bottom;
    const d0 = drapeDeep(plan, cloth, d.wall, d.from);
    const d1 = drapeDeep(plan, cloth, d.wall, d.to);
    const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const a0 = onWallOf(d.wall, d.from, d.bottom, d0);
    const a1 = onWallOf(d.wall, d.to, d.bottom, d1);
    // The face lies a finger clear of the cloth, so that no slice of the bake's cloth pokes through it.
    const f0 = onWallOf(d.wall, d.from, d.bottom, d0 + 0.01);
    const f1 = onWallOf(d.wall, d.to, d.bottom, d1 + 0.01);
    const w0 = onWallOf(d.wall, d.from, d.bottom, cloth.proud[0]);
    const w1 = onWallOf(d.wall, d.to, d.bottom, cloth.proud[0]);
    const along = sub(onWallOf(d.wall, 1, 0, 0), onWallOf(d.wall, 0, 0, 0));
    const into = sub(onWallOf(d.wall, 0, 0, 1), onWallOf(d.wall, 0, 0, 0));
    // The face's own way out: square to its lean, on the room's side.
    const lean = (d1 - d0) / (d.to - d.from);
    const k = 1 / Math.sqrt(1 + lean * lean);
    const out: V3 = [(into[0] - lean * along[0]) * k, 0, (into[2] - lean * along[2]) * k];
    pieces.push({ name: `${name} face`, at: f0, u: sub(f1, f0), v: [0, tall, 0], facing: out, holes: [] });
    pieces.push({ name: `${name} before`, at: w0, u: sub(a0, w0), v: [0, tall, 0], facing: [-along[0], 0, -along[2]], holes: [] });
    pieces.push({ name: `${name} after`, at: w1, u: sub(a1, w1), v: [0, tall, 0], facing: [along[0], 0, along[2]], holes: [] });
  }
  // Laid in rows, left to right, a new row when the next piece would pass the widest row (the floor beside the ceiling).
  const long = (a: V3): number => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
  const widest = 2 * W + 3 * SHEET_GAP;
  const regions: LightRegion[] = [];
  let x = SHEET_GAP, y = SHEET_GAP, row = 0;
  for (const p of pieces) {
    const w = long(p.u), h = long(p.v);
    if (x + w + SHEET_GAP > widest + 1e-9) { x = SHEET_GAP; y += row + SHEET_GAP; row = 0; }
    regions.push({ ...p, sheet: [x, y] });
    x += w + SHEET_GAP;
    row = Math.max(row, h);
  }
  return { side: Math.max(widest, y + row + SHEET_GAP), regions };
}

/** A short key of everything the sheet depends on: the page reads baked light only when its plan has this key. */
/** asBaked false gives the key of the plan as it is drawn, with the chair's box at the plan's own height: the
 * page never reads it, a test does, to say how far the plan stands from the bake. */
export function lightKey(plan: RoomPlan, cloth: DrapeSettings = roomSettings.living.curtain, asBaked = true): string {
  const n = (v: number): string => v.toFixed(3);
  return [
    plan.tree.map(n).join(','),
    ...plan.boxes.filter((b) => !b.flat && b.name !== 'snowfall' && b.name !== 'fire').map((b) => {
      // The chair's box as the sheet reads it (CHAIR_BAKED_HEIGHT): standing on the same floor, no higher than baked.
      const tall = asBaked && b.name === 'armchair' ? Math.min(b.size[1], CHAIR_BAKED_HEIGHT) : b.size[1];
      const size = [b.size[0], tall, b.size[2]];
      const at = [b.at[0], b.at[1] - b.size[1] / 2 + tall / 2, b.at[2]];
      return `${b.name}:${size.map(n).join(',')}@${at.map(n).join(',')}`;
    }),
    ...plan.openings.map((o) => `${o.name}:${o.wall}:${[o.from, o.to, o.sill, o.head].map(n).join(',')}`),
    ...drapesOf(plan, cloth).map((d) => `drape:${d.wall}:${[d.from, d.to, d.bottom, d.top, cloth.proud[0], drapeDeep(plan, cloth, d.wall, d.from), drapeDeep(plan, cloth, d.wall, d.to)].map(n).join(',')}`),
  ].join('|');
}
