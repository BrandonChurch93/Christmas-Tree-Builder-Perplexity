// The framing rule for each layout (kit/02-SUBJECT.md, Framing checks; Phase 2 work list, item 7).
// Where the camera stands and what its lens is, so that the tree is whole and clear of the interface in any window:
// right of the panel on a wide or a compact window, between the pills and the sheet on an upright tablet or a phone.
// A pure function of the window's size and the tree's height. Nothing here reads the page or draws.
//
// The camera always stands level and square to the back wall, at the same height and, where the window lets it, at the
// same distance as in the first view, so the tree is seen the same way on every screen. What changes is where the
// picture sits in the frame. With the panel at the left the camera steps to the side, as in the first view. Above a
// sheet it cannot step down to the floor, so the lens's picture is moved up in the frame instead (`shift`), the way a
// view camera's lens is shifted: the horizon stays level and upright lines stay upright.
import { verticalFovDeg } from '../film/lens';
import { freeArea, pickLayout, type FreeArea, type LayoutName } from '../ui/layout';
import type { StillCamera } from './scene';

/** The hero wide of the cut and the first view of the app: a 28 mm lens on a 16 by 9 frame (cut/shots.json). */
export const HERO_FOCAL_MM = 28;
export const HERO_ASPECT = 16 / 9;
/** The tree fills this share of the frame's height, and its trunk stands this far across the frame (kit/02-SUBJECT.md, Framing checks). */
export const HERO_TREE_SHARE = 0.7;
export const HERO_TRUNK_AT = 0.6;
/** The camera stands this far above the middle of the tree, so the tree sits a little low and a topper has room above it. */
export const EYE_ABOVE_MIDDLE = 0.107;
/** Room kept above the tip of the leader for the tallest topper in its largest size, in metres (the stand-in Glass Spire stands 0.335 m above it). */
export const TOPPER_ROOM = 0.34;
/** The floor round the trunk that must show with the tree: its base and its gifts (the rooms keep this much clear, `TREE_CLEARANCE`). */
export const FLOOR_RADIUS = 1.0;
/** The air kept between the tree and the edge of the free part of the window, as a share of the frame's width or height. */
export const FRAME_MARGIN = 0.02;
/** The smallest the tree is made to clear a panel, as a share of the frame's height. */
export const LEAST_TREE_SHARE = 0.05;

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
 * The camera that frames a tree of a height in a window. `free` is the part of the window the interface leaves to the
 * tree; left out, it is what the interface at rest leaves (a sheet that is dragged down hands in a larger one).
 *
 * Panel at the left (wide, compact): the hero framing, with the trunk moved to the right just as far as it takes to
 * keep the floor round the tree clear of the panel, and the tree made smaller only when the window is too narrow.
 * Sheet: the trunk in the middle of the free part, the tree as large as fits between the pills and the sheet with
 * its topper and the floor round it in view.
 */
export function frameTree(width: number, height: number, treeHeight: number, free: FreeArea = freeArea(width, height)): Framed {
  const { layout } = pickLayout(width, height);
  const aspect = px(width) / px(height);
  const fov = verticalFovDeg(HERO_FOCAL_MM, HERO_ASPECT);
  const half = Math.tan((fov * Math.PI) / 360);
  const eye = treeHeight / 2 + EYE_ABOVE_MIDDLE;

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
    /** The place of the trunk nearest the hero's that keeps the floor round the tree right of the panel. */
    const trunkFor = (share: number): number => {
      if (at(share, HERO_TRUNK_AT).left >= leftLimit) return HERO_TRUNK_AT;
      let lo = HERO_TRUNK_AT;
      let hi = 1.5;
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (at(share, mid).left >= leftLimit) hi = mid;
        else lo = mid;
      }
      return hi;
    };
    let share = HERO_TREE_SHARE;
    let trunkAt = trunkFor(share);
    if (at(share, trunkAt).right > rightLimit) {
      // Too narrow for the hero's size: the largest tree that stands between the panel and the right edge.
      let lo = LEAST_TREE_SHARE;
      let hi = HERO_TREE_SHARE;
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (at(mid, trunkFor(mid)).right <= rightLimit) lo = mid;
        else hi = mid;
      }
      share = lo;
      trunkAt = trunkFor(share);
    }
    const { back, across } = at(share, trunkAt);
    return { layout, free, camera: { position: [-across, eye, back], target: [-across, eye, 0], fov, aperture: 0, focus: back, shift: [0, 0] } };
  }

  // A sheet: the camera stands where the hero's does, in the middle, and the lens is as long as fits the tree in.
  const back = treeHeight / HERO_TREE_SHARE / (2 * half);
  const up = (treeHeight + TOPPER_ROOM - eye) / back;
  const down = eye / Math.max(0.1, back - FLOOR_RADIUS);
  const side = FLOOR_RADIUS / Math.sqrt(Math.max(0.01, back * back - FLOOR_RADIUS * FLOOR_RADIUS));
  const tall = Math.max(0.05, free.bottom - free.top - 2 * FRAME_MARGIN);
  const wide = Math.max(0.05, free.right - free.left - 2 * FRAME_MARGIN);
  const lens = Math.max((up + down) / (2 * tall), side / (aspect * wide));
  const topAt = free.top + FRAME_MARGIN + (tall - (up + down) / (2 * lens)) / 2;
  const horizon = topAt + up / (2 * lens);
  const middle = (free.left + free.right) / 2;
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
