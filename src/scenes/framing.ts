// The framing rule for each layout (kit/02-SUBJECT.md, Framing checks; Phase 2 work list, item 7).
// Where the camera stands and what its lens is, so that the tree is whole and clear of the interface in any window:
// right of the panel on a wide or a compact window, above the sheet on an upright tablet or a phone, where the tree
// stands under the pills and its topper rises between them.
// A pure function of the window's size and the tree's height. Nothing here reads the page or draws.
//
// The camera always stands level and square to the back wall, so the tree is seen the same way on every screen. What
// changes is how far back it stands and where the picture sits in the frame. With the panel at the left it is the
// hero frame: the camera at the one eye, as near as shows the tree at the hero's share with the topper that is on and
// the floor its dressing covers both inside the frame (heroShare), stepped to the side. Above a sheet, and in photo
// mode, it stands farther back, at its own distance (STAND_TREE_SHARE), with a longer lens; above a sheet it cannot
// step down to the floor, so the lens's picture is moved up in the frame instead (`shift`), the way a view camera's
// lens is shifted: the horizon stays level and upright lines stay upright.
//
// The frame knows no room. Where its camera would stand in the living room's left wall, or nearer than 5 cm to the
// wall's line, the scene steps it to the side and shifts the picture back across (stepInsideLeftWall,
// src/scenes/walls.ts): still level and square to the back wall, and the tree where this file puts it. At the hero's
// share of today no frame of the page comes that near; the rule stays for one that would.
import { verticalFovDeg } from '../film/lens';
import { freeArea, pickLayout, LANDSCAPE_MIN_ASPECT, type FreeArea, type LayoutName } from '../ui/layout';
import { topperBoxOf } from '../world/trim/build';
import { TOPPER_HEIGHT, TOPPER_SHAPES } from '../world/trim/standin';
import type { StillCamera } from './scene';

/**
 * The hero wide of the cut and the first view of the app: the lens of the approved room picture S1e, which sees
 * 57.8 degrees across a 16 by 9 frame. That is 32.6 mm on the 36 mm sensor: 18 / tan(28.9 degrees) = 32.6
 * (kit/REQUESTS.md row 38; cut/shots.json gives S02 and S11, which stand at the hero's place, the same lens).
 */
export const HERO_FOCAL_MM = 32.6;
export const HERO_ASPECT = 16 / 9;
/**
 * The tree's named height, floor to the tip of the leader, fills this share of the frame's height where the frame has
 * the room for it, and its trunk stands this far across the frame (kit/02-SUBJECT.md, Framing checks: 62 to 78 per
 * cent). It was 0.7; the lead's ruling of 10:46 AM MT, Dec 14 raised it, off a read of the first view beside S1e: the
 * fir's own tip and lowest bough stand inside the named height, so at 0.7 the fir took 0.581 of the frame where S1e's
 * takes 0.664, and the room behind it read 0.91 to 0.94 of S1e's. The number is the one at which the three measures
 * of the room taken in that read (the window's height, the curtain rod over the fir's foot, the chimney's width) all
 * come nearest S1e's: nearer the lens the chimney, which is seen more squarely from there, grows past S1e's before the
 * window reaches it. A tree whose topper and floor do not both fit at this share stands smaller (heroShare).
 */
export const HERO_TREE_SHARE = 0.755;
export const HERO_TRUNK_AT = 0.6;
/**
 * Where the camera of a sheet's view and of photo mode stands: as far back as shows the tree at this share of the
 * hero's frame. It is the hero's place as it stood before the share above was raised; the sheet's rule and photo
 * mode's size the tree by their own lenses from there, and neither moved with the hero.
 */
export const STAND_TREE_SHARE = 0.7;
/**
 * The first view beside the panel is the hero frame taken in the free area and not in the window (ruled in brief 8 off
 * the approved pictures UI-D and UI-N): the trunk stands at this share of the free area's width.
 */
export const FREE_TRUNK_AT = 0.5;
/**
 * The top of the topper that is on stands no nearer the top edge than this, as a share of the frame's height: the
 * picture is moved by a lens shift (the camera stays level) when it would, so no topper is cut.
 */
export const HERO_TOP_MARGIN = 0.03;
/** The most the picture is raised, as a share of the frame's height: what the approved pictures show (UI-D, UI-N). */
export const HERO_RAISE_MOST = 0.08;
/**
 * In photo mode the tree fills up to this share of a wide guide's height, from the foot of the trunk to the tip of the
 * leader (kit/REQUESTS.md, row 25): less when its topper, base and gifts would not all stand inside the guide. Read off references/approved/UI-D12.jpg, 3840 by 2160: the guide's corner marks stand at
 * rows 177 and 1910, the tip of the leader at row 265 and the foot of the tree at row 1700, so the tree takes 1435 of
 * the guide's 1733 rows.
 */
export const PHOTO_TREE_SHARE = 0.83;
/**
 * The camera's eye in landscape, in metres above the floor: one eye for every tree, the eye of the approved room
 * picture S1e (ruled by the lead off two stills of the room on the plan, beside S1e). The first view with no sheet,
 * the view beside the panel, photo mode and the film's hero frames take it. A room seen from one height looks the same
 * whatever tree stands in it; the picture is moved in the frame for the tree (heroRaise), and the camera stays level.
 */
export const HERO_EYE = 1.03;
/**
 * Above a sheet (an upright tablet, a phone) the camera stands this far above the middle of the tree instead: the
 * upright views answer to their own approved pictures, and their rule holds its tests at this eye and not at HERO_EYE.
 */
export const EYE_ABOVE_MIDDLE = 0.107;
/** Room kept above the tip of the leader for the tallest topper in its largest size, in metres (the stand-in Glass Spire stands 0.335 m above it). */
export const TOPPER_ROOM = 0.34;
/** The widest topper in its largest size reaches this far to either side of the leader, in metres (the stand-in Velvet Bow is 0.30 m wide). */
export const TOPPER_HALF = 0.15;
/**
 * How far the widest topper reaches to either side of the leader as the toppers are drawn now, in metres (row 108):
 * the widest box the trimmings hand for any topper in any size. With the stand-ins it is TOPPER_HALF, bit for bit;
 * with the real Gold Star drawn its Large size is the widest, 0.187 m.
 */
export function topperHalf(): number {
  let half = 0;
  for (const topper of Object.keys(TOPPER_SHAPES)) for (const size of Object.keys(TOPPER_HEIGHT)) half = Math.max(half, topperBoxOf({ height: 0 }, topper, size).width / 2);
  return half;
}
/** The floor round the trunk that must show with the tree: its base and its gifts (the rooms keep this much clear, `TREE_CLEARANCE`). */
export const FLOOR_RADIUS = 1.0;
/** The air kept between the tree and the edge of the free part of the window, as a share of the frame's width or height. */
export const FRAME_MARGIN = 0.02;
/** The smallest the tree is made to clear a panel, as a share of the frame's height. */
export const LEAST_TREE_SHARE = 0.05;

/**
 * How far a tree's own dressing reaches past its crown, in metres: its topper above the tip of the leader, and its
 * base and gifts from the trunk along the floor.
 */
export interface PhotoWhole {
  above: number;
  floor: number;
}
/** The most a dressing can reach: the room kept for the tallest topper, and the floor the rooms keep clear. */
export const PHOTO_WHOLE_ROOM: PhotoWhole = { above: TOPPER_ROOM, floor: FLOOR_RADIUS };

/** Seconds over which the frame glides to a new free area (the sheet lowered or raised). A first number: no hand has tried it. */
export const FREE_GLIDE_SECONDS = 0.3;

/**
 * A free area handed in from outside, repaired: four shares of the window in order, each inside it, with the gap
 * between the pills kept when it is one. Null for anything that is not a part of the window.
 */
export function repairFree(free: unknown): FreeArea | null {
  if (typeof free !== 'object' || free === null) return null;
  const f = free as { left?: unknown; top?: unknown; right?: unknown; bottom?: unknown; between?: unknown };
  const n = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  if (!n(f.left) || !n(f.top) || !n(f.right) || !n(f.bottom)) return null;
  const in01 = (v: number): number => Math.min(1, Math.max(0, v));
  const left = in01(f.left), top = in01(f.top), right = in01(f.right), bottom = in01(f.bottom);
  if (!(right > left && bottom > top)) return null;
  const b = Array.isArray(f.between) && f.between.length === 2 && n(f.between[0]) && n(f.between[1]) && f.between[1] > f.between[0] ? ([in01(f.between[0]), in01(f.between[1])] as const) : null;
  return b ? { left, top, right, bottom, between: b } : { left, top, right, bottom };
}

/** How far a glide has come after so many seconds, from 0 to 1: slow out of the old frame and slow into the new one. */
export function glideShare(elapsed: number, seconds: number = FREE_GLIDE_SECONDS): number {
  if (!(seconds > 0) || !(elapsed < seconds)) return 1;
  if (!(elapsed > 0)) return 0;
  const k = elapsed / seconds;
  return k * k * (3 - 2 * k);
}

/**
 * The frame a share of the way from one frame to another: the place, the aim, the lens (by how much it shows, not by
 * its angle) and the shift each go the straight way, so the tree grows and moves evenly and never past either frame.
 */
export function frameBetween(from: FramedCamera, to: FramedCamera, share: number): FramedCamera {
  if (!(share > 0)) return from;
  if (!(share < 1)) return to;
  const mix = (a: number, b: number): number => a + (b - a) * share;
  const lens = (c: FramedCamera): number => Math.tan((c.fov * Math.PI) / 360);
  return {
    position: [mix(from.position[0], to.position[0]), mix(from.position[1], to.position[1]), mix(from.position[2], to.position[2])],
    target: [mix(from.target[0], to.target[0]), mix(from.target[1], to.target[1]), mix(from.target[2], to.target[2])],
    fov: (2 * Math.atan(mix(lens(from), lens(to))) * 180) / Math.PI,
    aperture: mix(from.aperture ?? 0, to.aperture ?? 0),
    focus: from.focus === undefined || to.focus === undefined ? to.focus : mix(from.focus, to.focus),
    shift: [mix(from.shift[0], to.shift[0]), mix(from.shift[1], to.shift[1])],
  };
}

/** A camera with its picture moved in the frame. */
export interface FramedCamera extends StillCamera {
  /**
   * How far the lens's picture is moved in the frame: the point the lens looks straight at stands this far right of
   * the frame's middle (a share of its width) and this far below it (a share of its height). [0, 0] is no shift.
   */
  shift: [number, number];
}

export interface Framed {
  layout: LayoutName;
  /** The part of the window the tree is framed in. */
  free: FreeArea;
  camera: FramedCamera;
}

/** Half the hero lens's height at one metre. */
const heroHalf = (): number => Math.tan((verticalFovDeg(HERO_FOCAL_MM, HERO_ASPECT) * Math.PI) / 360);

/**
 * Where the top of a tree's topper and the near edge of the floor its dressing covers show in the hero's frame before
 * any move, as shares of its height from the top, for the camera's distance. `whole` is how far this tree's dressing
 * reaches (the topper over the tip, the base and gifts along the floor); left out, the tallest topper's room. The
 * floor is never taken narrower than FLOOR_RADIUS, so the frame does not move with every gift, and its edge is taken
 * straight before the trunk, the nearest it can stand to the lens.
 */
function heroEnds(treeHeight: number, back: number, whole: PhotoWhole | undefined): { top: number; floor: number } {
  const above = whole && Number.isFinite(whole.above) ? Math.max(0, whole.above) : TOPPER_ROOM;
  const floor = whole && Number.isFinite(whole.floor) ? Math.max(FLOOR_RADIUS, whole.floor) : FLOOR_RADIUS;
  const tall = 2 * back * heroHalf();
  return { top: 0.5 - (treeHeight + above - HERO_EYE) / tall, floor: 0.5 + HERO_EYE / (tall * Math.max(0.02, 1 - floor / back)) };
}

/**
 * The share of the frame's height a tree's named height takes in the hero frame: HERO_TREE_SHARE, or the largest
 * share under it at which the top of the topper keeps HERO_TOP_MARGIN under the top edge while the floor the
 * dressing covers keeps FRAME_MARGIN over the bottom edge (`whole`, as heroEnds reads it), with the picture raised
 * by HERO_RAISE_MOST at the most. From the one eye a short tree has more of the frame under the horizon than over
 * it, so its floor is what stops it; a tall tree under a tall topper is stopped by both.
 */
export function heroShare(treeHeight: number, whole?: PhotoWhole): number {
  const fits = (share: number): boolean => {
    const ends = heroEnds(treeHeight, treeHeight / share / (2 * heroHalf()), whole);
    return ends.floor - ends.top <= 1 - FRAME_MARGIN - HERO_TOP_MARGIN && ends.floor - (1 - FRAME_MARGIN) <= HERO_RAISE_MOST;
  };
  if (fits(HERO_TREE_SHARE)) return HERO_TREE_SHARE;
  let lo = LEAST_TREE_SHARE;
  let hi = HERO_TREE_SHARE;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * How far the hero frame is raised, as a share of the frame's height, for a tree, the camera's distance from it and
 * what the tree carries (`whole`; left out, the tallest topper's room): the hero wide of the cut and the first view
 * beside the panel alike, so every view obeys one rule. The picture stays where the level lens puts it unless an end
 * of the tree would be cut. It is raised (above zero) as far as brings the floor of the dressing FRAME_MARGIN over
 * the bottom edge, never by more than HERO_RAISE_MOST, and lowered (under zero) as far as keeps the top of the
 * topper HERO_TOP_MARGIN under the top edge. Where the two cannot both be had, at a distance nearer than heroShare
 * gives, the topper keeps its margin.
 */
export function heroRaise(treeHeight: number, back: number, whole?: PhotoWhole): number {
  const ends = heroEnds(treeHeight, back, whole);
  return Math.min(ends.top - HERO_TOP_MARGIN, HERO_RAISE_MOST, Math.max(0, ends.floor - (1 - FRAME_MARGIN)));
}

const px = (v: number): number => (Number.isFinite(v) && v >= 1 ? v : 1);

/** Where a point of the world lands in the frame of a level camera that looks square at the back wall, as shares of the frame from the top left. */
export function placeInFrame(camera: FramedCamera, aspect: number, point: readonly [number, number, number]): { x: number; y: number } {
  const half = Math.tan((camera.fov * Math.PI) / 360);
  const away = camera.position[2] - point[2];
  return {
    x: 0.5 + camera.shift[0] + (point[0] - camera.position[0]) / (2 * away * half * aspect),
    y: 0.5 + camera.shift[1] - (point[1] - camera.position[1]) / (2 * away * half),
  };
}

/**
 * The part of the window the frame is made for, as shares of it: what the interface has said (`free`), else the
 * layout's own for a window of this size. frameTree frames by it, and the scene asks its pointer's questions of the
 * same box (row 170), so the frame and the pointer cannot hold two boxes. The scene's own file reads the layout
 * through here and names of src/ui a type and no more (tests/scene-loading.test.ts).
 */
export function frameFree(width: number, height: number, free?: FreeArea | null): FreeArea {
  return free ?? freeArea(width, height);
}

/**
 * The camera that frames a tree of a height in a window. `free` is the part of the window the interface leaves to the
 * tree; left out, it is what the interface at rest leaves (a sheet that is dragged down hands in a larger one).
 * `whole` is how far the tree's dressing reaches: the topper that is on over the tip of the leader, the base and
 * gifts along the floor, in metres; left out, the room of the tallest topper is kept. Only the panel layouts read it:
 * a sheet's view keeps the tallest topper's room.
 *
 * Panel at the left (wide, compact): the hero framing, with the trunk moved to the right just as far as it takes to
 * keep the floor round the tree clear of the panel, and the tree made smaller only when the window is too narrow or
 * its topper and its floor do not both fit the height (heroShare).
 * Sheet: the trunk in the middle of the free part, the tree as large as fits above the sheet with its topper and the
 * floor round it in view. Where the widest topper passes between the pills (`free.between`), the room kept for a
 * topper rises between them to the top of the frame and the tip of the tree itself stays under them, as the approved
 * phone and upright tablet screens show it. Where it does not pass, the topper's room stays under the pills too.
 */
export function frameTree(width: number, height: number, treeHeight: number, free: FreeArea = frameFree(width, height), whole?: PhotoWhole): Framed {
  const { layout } = pickLayout(width, height);
  const aspect = px(width) / px(height);
  const fov = verticalFovDeg(HERO_FOCAL_MM, HERO_ASPECT);
  const half = Math.tan((fov * Math.PI) / 360);
  // In landscape the one eye; above a sheet the eye a little over the tree's middle, as the upright pictures were tuned.
  const eye = layout === 'sheet' ? treeHeight / 2 + EYE_ABOVE_MIDDLE : HERO_EYE;

  if (layout !== 'sheet') {
    const leftLimit = free.left + FRAME_MARGIN;
    const rightLimit = free.right - FRAME_MARGIN;
    /** The camera for a share and a place of the trunk, and where the floor round the tree shows in it. */
    const at = (share: number, trunkAt: number): { back: number; across: number; left: number; right: number } => {
      const back = treeHeight / share / (2 * half);
      const across = (trunkAt - 0.5) * 2 * back * half * aspect;
      const bearing = Math.atan2(across, back);
      const spread = Math.asin(Math.min(1, FLOOR_RADIUS / Math.hypot(back, across)));
      const wide = 2 * half * aspect;
      return { back, across, left: 0.5 + Math.tan(bearing - spread) / wide, right: 0.5 + Math.tan(bearing + spread) / wide };
    };
    /** The place of the trunk nearest the middle of the free area that keeps the floor round the tree right of the panel. */
    const wanted = free.left + (free.right - free.left) * FREE_TRUNK_AT;
    const trunkFor = (share: number): number => {
      if (at(share, wanted).left >= leftLimit) return wanted;
      let lo = wanted;
      let hi = 1.5;
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (at(share, mid).left >= leftLimit) hi = mid;
        else lo = mid;
      }
      return hi;
    };
    // The hero's size for this tree and what stands over its tip (heroShare).
    const most = heroShare(treeHeight, whole);
    let share = most;
    let trunkAt = trunkFor(share);
    if (at(share, trunkAt).right > rightLimit) {
      // Too narrow for the hero's size: the largest tree that stands between the panel and the right edge.
      let lo = Math.min(LEAST_TREE_SHARE, most);
      let hi = most;
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (at(mid, trunkFor(mid)).right <= rightLimit) lo = mid;
        else hi = mid;
      }
      share = lo;
      trunkAt = trunkFor(share);
    }
    const { back, across } = at(share, trunkAt);
    return { layout, free, camera: { position: [-across, eye, back], target: [-across, eye, 0], fov, aperture: 0, focus: back, shift: [0, -heroRaise(treeHeight, back, whole)] } };
  }

  // A sheet: the camera stands in the middle, at its own distance (STAND_TREE_SHARE), and the lens is as long as fits the tree in.
  const back = treeHeight / STAND_TREE_SHARE / (2 * half);
  // How far above and below the horizon the frame must reach, as slopes from the lens: to the top of the topper's room,
  // to the tip of the tree, and down to the nearest of the floor round it. And how far to each side.
  const up = (treeHeight + TOPPER_ROOM - eye) / back;
  const tip = (treeHeight - eye) / back;
  const down = eye / Math.max(0.1, back - FLOOR_RADIUS);
  const side = FLOOR_RADIUS / Math.sqrt(Math.max(0.01, back * back - FLOOR_RADIUS * FLOOR_RADIUS));
  const wide = Math.max(0.05, free.right - free.left - 2 * FRAME_MARGIN);
  const middle = (free.left + free.right) / 2;
  const floorAt = free.bottom - FRAME_MARGIN;
  const span = (top: number): number => Math.max(0.05, floorAt - top);
  // The lens each limit asks for; a longer lens (a smaller number) makes the tree larger.
  // Sides: the floor round the tree inside the free part's width.
  // Under: the topper's room under the pills. Risen: the topper's room up to the top of the frame, the tip of the tree
  // under the pills. Passing: the widest topper just passes between the pills, with the margin at its side.
  const lensSides = side / (aspect * wide);
  const lensUnder = (up + down) / (2 * span(free.top + FRAME_MARGIN));
  const lensRisen = Math.max((up + down) / (2 * span(FRAME_MARGIN)), (tip + down) / (2 * span(free.top)));
  const open = free.between ? Math.min(middle - free.between[0], free.between[1] - middle) - FRAME_MARGIN : 0;
  const lensPassing = open > 0 ? topperHalf() / (2 * aspect * back * open) : Infinity;
  const lens = Math.max(lensSides, lensRisen, Math.min(lensPassing, lensUnder));
  const rises = lens >= lensPassing;
  // The horizon stands between the highest and the lowest place its limits leave it: they are one place where the
  // limits above and below stop the tree, and where the sides or the pills stop it the tree stands in the middle.
  const highest = rises ? Math.max(FRAME_MARGIN + up / (2 * lens), free.top + tip / (2 * lens)) : free.top + FRAME_MARGIN + up / (2 * lens);
  const lowest = floorAt - down / (2 * lens);
  const horizon = (highest + lowest) / 2;
  return {
    layout,
    free,
    camera: {
      position: [0, eye, back],
      target: [0, eye, 0],
      fov: (2 * Math.atan(lens) * 180) / Math.PI,
      aperture: 0,
      focus: back,
      shift: [middle - 0.5, horizon - 0.5],
    },
  };
}

// ---------------------------------------------------------------------------------------------- photo mode

/** A rectangle inside a window, in CSS pixels from the window's top left. */
export interface PhotoRect {
  x: number;
  y: number;
  width: number;
  height: number;
  /**
   * The window the visitor stands in, where the rectangle is drawn in a window of another size: a saved photo is
   * drawn in a window that is the rectangle, and is seen from the eye of the window its guide was shown in.
   */
  standing?: { width: number; height: number };
}

/** What a window keeps clear at its edges (notches, bars), in CSS pixels. */
export interface SafeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * The guide of photo mode: the largest rectangle of a frame's shape (its width over its height, from the config's
 * formats) that fits inside the window's safe area, centred in it.
 */
export function photoGuide(window: { width: number; height: number }, shape: number, safe: SafeInsets = { top: 0, right: 0, bottom: 0, left: 0 }): PhotoRect {
  const w = Math.max(1, px(window.width) - Math.max(0, safe.left) - Math.max(0, safe.right));
  const h = Math.max(1, px(window.height) - Math.max(0, safe.top) - Math.max(0, safe.bottom));
  const s = Number.isFinite(shape) && shape > 0 ? shape : 1;
  const width = Math.min(w, h * s);
  const height = width / s;
  return { x: Math.max(0, safe.left) + (w - width) / 2, y: Math.max(0, safe.top) + (h - height) / 2, width, height };
}

/**
 * The camera of photo mode: the tree framed for a rectangle inside the window, with no panel and no sheet over the
 * picture. The camera stands where the hero's stands, at the same height and distance, so the tree is seen the same
 * way; its lens is as long as the rectangle asks.
 *
 * In a rectangle at least as wide as the shape where the panel layouts begin, the trunk stands at HERO_TRUNK_AT of the
 * width and the tree is as large as the approved pictures draw it (kit/REQUESTS.md, row 25): the whole of it, from the
 * top of its topper down to the floor its base and gifts cover (`whole`), fills the rectangle's height but for the
 * margin, and the crown never takes more than PHOTO_TREE_SHARE of that height. Nothing of the tree is cut by the
 * picture's edge. With no `whole` given, room is kept for the tallest topper and the widest floor, and the tree is
 * smaller for it.
 *
 * In a narrower rectangle, the whole tree with that same room, in the middle of the rectangle and as large as fits.
 *
 * Either way the horizon stands where what is above the eye and what is below it leave equal margins. The window
 * shows more of the room round the rectangle through the same lens: the camera stands where the rectangle's own
 * camera stands, so a picture of the rectangle alone (`framePhoto` for a window that is the rectangle) is the same
 * picture.
 */
export function framePhoto(window: { width: number; height: number }, rect: PhotoRect, treeHeight: number, whole: PhotoWhole = PHOTO_WHOLE_ROOM): FramedCamera {
  const W = px(window.width);
  const H = px(window.height);
  const rw = Math.min(W, Math.max(1, rect.width));
  const rh = Math.min(H, Math.max(1, rect.height));
  const shape = rw / rh;
  // One eye a window: opening photo mode does not move where the visitor stands. In an upright window, where the view
  // stands above a sheet, the photo's eye is that view's; in landscape it is the one eye.
  const from = rect.standing ?? window;
  const eye = pickLayout(from.width, from.height).layout === 'sheet' ? treeHeight / 2 + EYE_ABOVE_MIDDLE : HERO_EYE;
  const lensHalf = heroHalf();
  const back = treeHeight / STAND_TREE_SHARE / (2 * lensHalf);
  // The camera for the rectangle alone: where it stands across, half its lens, and its shift inside the rectangle.
  let across = 0;
  let half: number;
  let up = (treeHeight + TOPPER_ROOM - eye) / back;
  let under = eye / Math.max(0.1, back - FLOOR_RADIUS);
  const room = 1 - 2 * FRAME_MARGIN;
  if (shape >= LANDSCAPE_MIN_ASPECT) {
    // What this tree carries: its topper above the leader, its base and gifts on the floor before the trunk.
    const above = Number.isFinite(whole.above) ? Math.max(0, whole.above) : TOPPER_ROOM;
    const floor = Number.isFinite(whole.floor) ? Math.max(0, whole.floor) : FLOOR_RADIUS;
    up = (treeHeight + above - eye) / back;
    under = eye / Math.max(0.1, back - floor);
    // A longer lens from the hero's place: the crown at its share of the rectangle's height, or the whole tree inside it.
    half = Math.max((lensHalf * STAND_TREE_SHARE) / PHOTO_TREE_SHARE, (up + under) / (2 * room));
    across = (HERO_TRUNK_AT - 0.5) * 2 * back * half * shape;
  } else {
    const side = FLOOR_RADIUS / Math.sqrt(Math.max(0.01, back * back - FLOOR_RADIUS * FLOOR_RADIUS));
    half = Math.max((up + under) / (2 * room), side / (shape * room));
  }
  // The horizon stands where what is above it and what is below it leave equal margins.
  const down = (up - under) / (4 * half);
  // The same camera for the whole window: a wider lens by the heights, and the rectangle's middle as the shift.
  const fov = (2 * Math.atan(half * (H / rh)) * 180) / Math.PI;
  const shiftX = (rect.x + rw / 2) / W - 0.5;
  const shiftY = (rect.y + rh / 2 + down * rh) / H - 0.5;
  return { position: [-across, eye, back], target: [-across, eye, 0], fov, aperture: 0, focus: back, shift: [shiftX, shiftY] };
}
