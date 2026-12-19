// The blockout: the scene built from a design, on stand-ins (kit/08-BUILD-ORDER.md, Phase 2).
// Every part it draws is a stand-in from src/world/ and is named in `standIns`. Nothing here is the look.
// One part is not a stand-in: the tree's stand, the look's own, drawn where no base is and only with the fir's look
// switch on (./stand.ts). With the switch off a plain stand-in stand is drawn there instead (./bareStand.ts).
// It draws the tree and the snow on it, the strand's bulbs, the room, the ornaments a design carries, the garland, the
// topper, the base and the gifts. Each is rebuilt only when what it is made from changes. A change of design that is handed in to be
// played is drawn moment by moment, as src/scenes/playing.ts says: the scene is built from a moment, not from a design.
import { LEVEL_ORDER, levelAsk } from './levels';
import * as THREE from 'three';
import type { Config, LevelName } from '../core/config';
import { colourHex, designFromTheme, familyOf, type Design, type Ornament } from '../app/design';
import { TILT_MAX, TILT_MIN, openingView, type View } from '../app/view';
import { verticalFovDeg } from '../film/lens';
import { placeInFilmFrame } from '../film/cameras';
import type { GrownTree } from '../world/tree/grow';
import { buildStandInSnow, type StandInSnow } from '../world/tree/snow-standin';
import { buildTree, topperSeat, type BuiltTree } from '../world/tree/build';
import { buildBulbs, bulbsAreReal, type Bulbs } from '../world/lights/build';
import { setColours } from '../world/lights/standin';
import { ROOM_SIZE, roomPlan } from '../world/rooms/plan';
import { buildStandInRoom, type StandInRoom } from '../world/rooms/standin';
import { buildOrnaments, type BuiltOrnaments } from '../world/ornaments/build';
import type { BallStats } from '../world/ornaments/balls';
import { roomSpace } from '../world/ornaments/roomSpace';
import { buildBase, buildGarland, buildGifts, buildTopper, topperBoxOf, topperIsReal } from '../world/trim/build';
import { baseEdge, baseProfile, type StandInPart } from '../world/trim/standin';
import { packGifts } from './gifts';
import { FLOOR_RADIUS, HERO_EYE, HERO_ASPECT, HERO_FOCAL_MM, HERO_TREE_SHARE, HERO_TRUNK_AT, TOPPER_ROOM, frameBetween, frameFree, framePhoto, frameTree, glideShare, heroRaise, heroShare, repairFree, type FramedCamera, type PhotoRect, type PhotoWhole } from './framing';
import type { FreeArea } from '../ui/layout';
import { firOver, firShapes, type FirShape } from './firOutline';
import { lookTopOf, photoWholeOf, screenBoxOf, wholeRings, type Ring, type ScreenBox } from './whole';
import type { AppScene, SceneLoad, StillCamera, WindowSize } from './scene';
import { hangRise, strandBulbs, strandOf, treeOf } from './trees';
import { advance, ask, partsAt, settledOn, wholeMoment, type Moment, type Play } from './playing';
import { lampsBetween, showing, type ChangeCause } from './transitions';
import { buildEndCard, type EndCard } from './endCard';
import { buildPhotoPrint, type PhotoPrint } from './photoPrint';
import { endCardWords, type ShotsFile } from '../film/cut';
import { FLASH_COLOUR, OWN_PICTURE_FACES } from '../film/looks';
import shotsFile from '../../cut/shots.json';
import { buildSceneStand, standShown, type SceneStand } from './stand';
import { bareStandShown, buildBareStand } from './bareStand';
import { outsideFree, pickAt, pictureDrawn, placeDrawn, placeOf, seatsOf, tapFrom, tapOf, type HangSeat, type PointedOrnament, type Sight, type WouldHang } from './pointing';
import { lensLaid, lensLay } from './seenLens';
import { seenRule } from './seenPlace';
import { keepTap, keepWindow } from './seenTap';
import { hiddenFor, stepInsideLeftWall, wallsOpenedFor } from './walls';
import type { FilmDriver, FilmFrame, HeldFilm } from './filmDriver';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['room-lamps'] as const;
/**
 * The most drawn moments of the live app the scene's `ready` waits for the real balls: four times the twelve faces
 * of their first two pictures of the room, the one every ball shares and the widest ball's own. A frame is one
 * drawn moment and a change of the design or the view one more, so the bound is told in moments and set wide. A
 * page whose balls are not drawn by then opens without them, and the scene says so (`ballsWait`).
 */
export const BALLS_WAIT_FRAMES = 48;

/**
 * What became of the scene's wait for the real balls (row 111). over: null while it runs; 'balls' when the balls
 * ended it (drawn as they will stand, or let go for others); 'end' when it ended by itself after BALLS_WAIT_FRAMES
 * drawn moments with the balls not yet so drawn. moments: the drawn moments it ran for.
 */
export interface BallsWaitTold {
  over: 'balls' | 'end' | null;
  moments: number;
}

const NO_WALLS: readonly string[] = [];
export const BLOCKOUT_STANDINS = ['tree', 'snow', 'bulbs', 'room', 'ornaments', 'garland', 'topper', 'base', 'stand', 'gifts', 'dip', 'flash', 'title', 'print'] as const;

// The first view is the hero framing of the framing rule, and its numbers are stated there, once (src/scenes/framing.ts).
/** The first view's lens: a 28 mm, the hero wide of the cut (cut/shots.json). */
export const FIRST_VIEW_FOCAL_MM = HERO_FOCAL_MM;
/** The first view is framed for this shape of picture. */
export const FIRST_VIEW_ASPECT = HERO_ASPECT;
/** The tree fills this share of the frame height where its topper and its floor let it (heroShare), and its trunk stands this far across the frame (kit/02-SUBJECT.md, Framing checks). */
export const FIRST_VIEW_TREE_SHARE = HERO_TREE_SHARE;
export const FIRST_VIEW_TRUNK_AT = HERO_TRUNK_AT;
/** The camera's eye above the floor, in metres: one for every tree (src/scenes/framing.ts, HERO_EYE). */
export const FIRST_VIEW_EYE = HERO_EYE;

/**
 * Where the first view's camera stands for a tree of a height: level, square to the back wall, the trunk right of
 * centre. `whole` is how far the tree's dressing reaches (its topper, its base and gifts); left out, the tallest topper's room.
 */
export function firstViewCamera(treeHeight: number, whole?: PhotoWhole): StillCamera {
  const fov = verticalFovDeg(FIRST_VIEW_FOCAL_MM, FIRST_VIEW_ASPECT);
  const half = Math.tan((fov * Math.PI) / 360);
  const back = treeHeight / heroShare(treeHeight, whole) / (2 * half);
  const across = (FIRST_VIEW_TRUNK_AT - 0.5) * 2 * back * half * FIRST_VIEW_ASPECT;
  const eye = FIRST_VIEW_EYE;
  return { position: [-across, eye, back], target: [-across, eye, 0], fov, aperture: 0, focus: back };
}

/**
 * The hero frame: the first view's camera with its picture moved in the frame as the first view beside the panel is
 * (heroRaise), so the topper keeps its margin under the top edge and the floor round the tree its margin over the
 * bottom edge from the one eye. The hero wide of the cut, which hands in what its design carries.
 */
export function heroFrame(treeHeight: number, whole?: PhotoWhole): FramedCamera {
  const c = firstViewCamera(treeHeight, whole);
  return { ...c, shift: [0, -heroRaise(treeHeight, c.position[2], whole)] };
}

/** The nearest the camera comes to the trunk line, in metres, when it looks at the height the first view looks at or above it. */
export const VIEW_NEAREST = 0.9;
/** The lowest height a close view looks at, in metres above the floor: the foot of the tree, where the base and the gifts are. */
export const VIEW_AIM_LOW = 0;

/**
 * Equal carry for equal drag, near the level view: a share of the tilt's way carries the point looked at as far up the
 * tree as the same share carries it down, to begin with. The eye is one for every tree in landscape and not near the
 * tree's middle, so the two ways are not of a length. The longer one runs straight and sets the carry; the shorter one
 * starts at the same carry and bends, so that it too comes to its end at the last degree and not before, and is lower
 * at every degree on the way: way = carry * share - (carry - length) * share squared. (The carry is never more than
 * twice the shorter way, so the bend never turns back.)
 *
 * `top` is the highest point looked at, in metres above the floor: the middle of the topper as it is drawn, or the tip
 * of the leader of a tree that carries none (lookTopOf, ./whole). Left out, it is the middle of the room kept for the
 * tallest topper, as for a tree whose topper is not told. The carry is the room's whichever topper is on, so the look
 * down does not move when a topper comes or goes; the way up starts at that carry and bends to end at `top`.
 */
function aimFrom(eye: number, treeHeight: number, view: Pick<View, 'tilt' | 'closer'>, top: number = treeHeight + TOPPER_ROOM / 2): number {
  const room = treeHeight + TOPPER_ROOM / 2 - eye;
  const down = eye - VIEW_AIM_LOW;
  const carry = Math.min(Math.max(room, down), 2 * Math.min(room, down));
  const share = view.tilt < 0 ? view.tilt / TILT_MIN : view.tilt / TILT_MAX;
  const length = view.tilt < 0 ? top - eye : down;
  // A topper drawn low on its leader ends the way up sooner than the room does: the bend still never turns back.
  const lead = view.tilt < 0 ? Math.min(carry, 2 * length) : carry;
  const way = lead * share - (lead - length) * share * share;
  return eye + view.closer * (view.tilt < 0 ? way : -way);
}

function nearestFrom(eye: number, treeHeight: number, aim: number): number {
  return VIEW_NEAREST + (Math.max(0, eye - aim) * FLOOR_RADIUS) / treeHeight;
}

/**
 * The height a view looks at, in metres above the floor. From afar it is the first view's, a little above the middle of
 * the tree, at every tilt. As the camera comes closer the tilt carries the point looked at along the tree, the way a
 * person standing near a tree looks up at its topper and down at its gifts: looking up as far as the tilt goes, the
 * closest view looks at `top`, the middle of the topper as it is drawn (the tip of the leader with none; left out, the
 * middle of the room kept for a topper); looking down as far as it goes, at VIEW_AIM_LOW.
 * So the topper and the base can be reached at every closeness, and the camera nears neither the ceiling nor the floor.
 * `eye` is the height the frame it starts from looks at: the first view's in landscape, and above a sheet the sheet's own.
 */
export function viewAim(treeHeight: number, view: Pick<View, 'tilt' | 'closer'>, eye: number = FIRST_VIEW_EYE, top?: number): number {
  return aimFrom(eye, treeHeight, view, top);
}

/**
 * The nearest the camera comes to the trunk line when it looks at a height. At the first view's height and above it
 * that is VIEW_NEAREST. Below it the tree, its base and its gifts reach farther out, so the camera keeps the distance it
 * has there from the cone that runs from the edge of the floor disc (FLOOR_RADIUS) to the tip of the tree.
 */
export function viewNearest(treeHeight: number, aim: number, eye: number = FIRST_VIEW_EYE): number {
  return nearestFrom(eye, treeHeight, aim);
}

/**
 * Where the camera stands for a view: the first view's camera, lifted on an arc by the view's tilt and brought closer.
 * Coming closer, the point it looks at follows the tilt along the tree (viewAim), the nearest distance follows the
 * height of that point (viewNearest), and the trunk line keeps its place across the picture, so a close view looks at
 * the tree where the interface leaves it free and not past it. The view's turn does not move the camera: it turns the tree.
 *
 * With a window it starts from the camera the framing rule gives that window (src/scenes/framing.ts) in place of the
 * first view's, and keeps that frame's lens and its shift at every tilt and closeness, so the point looked at stays
 * in the middle of the part of the window the interface leaves free. Above a sheet that part shows about as much of
 * the tree as the first view's lens shows on a desktop (tests/view.test.ts), so a close view there needs no narrower
 * lens. With no window it starts from the first view. `top` is the highest point the closest view looks at (viewAim).
 */
export function viewCamera(treeHeight: number, view: Pick<View, 'tilt' | 'closer'>, size: WindowSize | null = null, photo: PhotoRect | null = null, whole?: PhotoWhole, free?: FreeArea | null, top?: number): FramedCamera {
  return viewFrom(firstFrame(treeHeight, size, photo, whole, free), treeHeight, view, top);
}

/**
 * The order the scene's solid things are drawn in, part by part (the lead's decision (375) of Dec 14). The library
 * draws solid things in the order of their materials' numbers, and a number is given when a material is made: so a
 * part built anew was drawn after a part that kept its material (the ornaments keep theirs from one list to the
 * next, row 127; the trimmings keep theirs), where on a page just opened it was drawn before it. Where two solid
 * things pass through each other the later one takes the samples of their seam, so classic, another theme and
 * classic again was not classic to the byte (two pixels at the edge of one ball). The scene says the order itself,
 * in the order it builds its parts on a page just opened, and no number of a material comes into it between two
 * parts: a picture is then what the scene holds, never how it came to hold it.
 */
export const DRAW_ORDER = ['tree', 'snow', 'bulbs', 'room', 'ornaments', 'garland', 'topper', 'base', 'stand', 'gifts'] as const;
export type DrawPart = (typeof DRAW_ORDER)[number];
/** One part's step in the library's own order number (`renderOrder`), under 1: an order a builder gave its mesh still comes first. */
export const DRAW_STEP = 1 / 16;
/** One mesh's step inside a part whose meshes are ordered one by one (the ornaments, whose materials are kept each apart). */
export const DRAW_EACH = DRAW_STEP / 256;
/** The parts whose meshes are ordered one by one, as they stand in the part, and not by their materials' numbers. */
export const DRAW_EACH_OF: readonly DrawPart[] = ['ornaments'];
const drawOrders = new WeakMap<THREE.Object3D, { own: number; set: number }>();
/**
 * The place of a mesh's PART among the scene's parts, for a tie alone (the lead's decision (386)). Where the library's
 * order leaves two meshes even (one material and one depth for solid things, one depth for see-through ones) it lets
 * the meshes' numbers decide, and a number is given when a mesh is made: a strand wound anew alone was then drawn
 * after the base's shade on the floor, which it was drawn before. The scene's sorts (`solidSort`, `seeThroughSort`)
 * are the library's own, word for word, with the part's place asked before the mesh's number: nothing the library
 * orders by depth, by a said order or by a material is moved, and inside one part the meshes' numbers decide as they
 * did (a part is built whole, in one order).
 */
const drawTies = new WeakMap<THREE.Object3D, number>();
/** A mesh's part's place in a tie, from 1 in DRAW_ORDER; 0 for a mesh that is no part's (the scene's own sheets, made first). */
export function drawTie(o: THREE.Object3D): number {
  return drawTies.get(o) ?? 0;
}
interface SortItem { id: number; object: THREE.Object3D; material: { id: number }; materialVariant?: number; groupOrder: number; renderOrder: number; z: number }
const byTie = (a: SortItem, b: SortItem): number => drawTie(a.object) - drawTie(b.object) || a.id - b.id;
/** The library's order for solid things (painterSortStable, three 0.187), the part's place asked before the mesh's number. */
export function solidSort(a: SortItem, b: SortItem): number {
  if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;
  if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
  if (a.material.id !== b.material.id) return a.material.id - b.material.id;
  if (a.materialVariant !== b.materialVariant) return (a.materialVariant ?? 0) - (b.materialVariant ?? 0);
  if (a.z !== b.z) return a.z - b.z;
  return byTie(a, b);
}
/** The library's order for see-through things (reversePainterSortStable), the part's place asked before the mesh's number. */
export function seeThroughSort(a: SortItem, b: SortItem): number {
  if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;
  if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
  if (a.z !== b.z) return b.z - a.z;
  return byTie(a, b);
}
/**
 * Gives every solid mesh of a part its place in the scene's order: the order its builder gave it (0 for most) and
 * the part's step. A mesh with a see-through material keeps its builder's order alone: those are drawn from the back
 * to the front, by the library's rule, and the scene does not change that. Every mesh, solid or not, is told its
 * part's place for a tie (drawTie). Said again at every picture, so a mesh a part adds late, or one whose material
 * changes its kind, has its place.
 */
export function orderPart(root: THREE.Object3D | null | undefined, part: DrawPart): void {
  if (!root) return;
  const rank = DRAW_ORDER.indexOf(part) + 1;
  const step = rank * DRAW_STEP;
  const each = DRAW_EACH_OF.includes(part);
  let i = 0;
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh && !(o as THREE.Points).isPoints && !(o as THREE.Line).isLine) return;
    const was = drawOrders.get(o);
    // A builder that set its mesh's order since the last picture is heard: that is its own order now.
    const own = was && was.set === o.renderOrder ? was.own : o.renderOrder;
    const materials = Array.isArray(m.material) ? m.material : [m.material];
    const solid = materials.every((q) => q && !q.transparent);
    const set = solid ? own + step + (each ? Math.min(i, 255) * DRAW_EACH : 0) : own;
    o.renderOrder = set;
    drawOrders.set(o, { own, set });
    drawTies.set(o, rank);
    i += 1;
  });
}

/**
 * The blend of the flash's sheet, with the material's `blending` at CustomBlending: the picture's colour gains the
 * sheet's colour times the sheet's alpha, as the library's adding blend gives it, and the picture's alpha gains
 * nothing and stays what it was (row 136).
 */
export const FLASH_BLEND = {
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.SrcAlphaFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
} as const;

/**
 * The light the flash adds to the picture, into `into`. The approved draft adds its flash to its finished picture: the
 * look's share of white for the photo, of a warm white for a cue (FLASH_COLOUR, src/film/looks.ts). Here the light is
 * added in the scene, before the film's finish, by the gloss's rule (src/scenes/photoPrint.ts): as much light as shows
 * the draft's value on a black ground. On a lit part of the picture it adds less than the draft does. STAND-IN.
 */
export function flashLight(flash: number, photo: boolean, into: THREE.Color): THREE.Color {
  const colour = photo ? FLASH_COLOUR.photo : FLASH_COLOUR.cue;
  const share = Math.min(1, Math.max(0, flash));
  return into.setRGB((colour[0] * share) / 255, (colour[1] * share) / 255, (colour[2] * share) / 255, THREE.SRGBColorSpace);
}

/**
 * The frame every view of a window starts from, before the visitor's tilt and closeness. In photo mode it is the
 * guide's, with no panel and no sheet; `whole` says how far this tree's topper, base and gifts reach, so the guide
 * holds all of them. Else it is the layout's, in the part of the window the interface leaves free: the part `free`
 * names when the interface has said so (the sheet lowered to its handle), or the part worked out from the window.
 * Beside a panel the layout's frame reads `whole` too: it keeps the room over the tree its topper takes and no more
 * (left out, the tallest topper's), and the floor its gifts cover where that is wider than the floor the rooms keep
 * clear. With no window it is the hero frame of the cut, by the same rule.
 */
export function firstFrame(treeHeight: number, size: WindowSize | null = null, photo: PhotoRect | null = null, whole?: PhotoWhole, free?: FreeArea | null): FramedCamera {
  if (!size) return heroFrame(treeHeight, whole);
  if (photo) return framePhoto(size, photo, treeHeight, whole);
  return frameTree(size.width, size.height, treeHeight, free ?? undefined, whole).camera;
}

/** The visitor's camera stays this far under the ceiling of the room's plan (ROOM_SIZE.height, one for every room), in metres. */
export const VIEW_UNDER_CEILING = 0.1;

/**
 * A view from the frame it starts from: the visitor's tilt and closeness, with that frame's lens and shift kept.
 * `top` is the highest point the closest view looks at (viewAim): the middle of the topper as drawn, or the leader's tip.
 */
export function viewFrom(first: FramedCamera, treeHeight: number, view: Pick<View, 'tilt' | 'closer'>, top?: number): FramedCamera {
  if (view.tilt === 0 && view.closer === 0) return first;
  const back = first.position[2];
  const eye = first.target[1];
  const aim = aimFrom(eye, treeHeight, view, top);
  const tilt = (view.tilt * Math.PI) / 180;
  const rise = Math.sin(tilt);
  // The arc is held under the ceiling: where the camera would pass VIEW_UNDER_CEILING under it, it comes in toward
  // the height it looks at until it stands at that height and no farther. It does not slide along its line of sight
  // to the letter: the trunk line keeps its place across the picture, as when the view comes closer, so the point
  // looked at moves sideways with the camera by the share the cap takes of how far the camera stands aside. No tree of
  // the catalogue reaches the cap from the one eye of landscape; from the sheet's eye the taller tree does, and the cap
  // takes 0.78 percent of the distance at the most. The view above a sheet stands in the middle, so the point does not
  // move sideways there (tests/view.test.ts states both). The least of two distances that both run without a jump,
  // so the view does not jump as the tilt passes it. Looking level or up, the camera is at the aim's height or under it.
  const asked = back + (nearestFrom(eye, treeHeight, aim) - back) * view.closer;
  const dist = rise > 0 ? Math.min(asked, (ROOM_SIZE.height - VIEW_UNDER_CEILING - aim) / rise) : asked;
  // Held in by the cap as when it comes closer: the trunk line keeps its place across the picture.
  const across = first.target[0] * (dist / back);
  return { position: [across, aim + dist * Math.sin(tilt), dist * Math.cos(tilt)], target: [across, aim, 0], fov: first.fov, aperture: 0, focus: dist, shift: first.shift };
}

/** The tree's turn for a view, in radians about the up axis: above 0 the near side of the tree goes to the right. */
export function viewTurn(view: Pick<View, 'turn'>): number {
  return (view.turn * Math.PI) / 180;
}

/** Where a point of the world lands in a camera's frame, as shares of its width and height from the top left. */
export function inFrame(camera: StillCamera, aspect: number, point: readonly [number, number, number]): { x: number; y: number } {
  const cam = new THREE.PerspectiveCamera(camera.fov, aspect, 0.05, 60);
  cam.position.set(...camera.position);
  cam.lookAt(new THREE.Vector3(...camera.target));
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  const p = new THREE.Vector3(...point).project(cam);
  return { x: (p.x + 1) / 2, y: (1 - p.y) / 2 };
}

export interface BlockoutCounts {
  triangles: number;
  meshes: number;
  limbs: number;
  twigs: number;
  hangs: number;
  /** Twigs that carry a cap of snow. */
  snow: number;
  bulbs: number;
  ornaments: number;
  /** Pieces of garland drawn: beads, or lengths of ribbon or tinsel. */
  garland: number;
  gifts: number;
  species: string;
  heightFt: number;
  room: string;
}

export interface BlockoutScene extends AppScene {
  counts: BlockoutCounts;
  /** The design the scene shows or is on its way to: the newest one it was handed. */
  design: Design;
  /** Shows a design at once, with nothing played: what a still needs. */
  setDesign(design: Design): void;
  view: View;
  /** Shows a view at once: the room lamps do not fade. */
  setView(view: View): void;
  window: WindowSize | null;
  /** Frames the tree for a window in CSS pixels, by the framing rule for each layout; null frames it for the first view. */
  setWindow(size: WindowSize | null): void;
  /** The guide of photo mode the tree is framed for; null outside photo mode. */
  readonly photoFrame: PhotoRect | null;
  /** Frames the tree for a rectangle inside the window, with no panel and no sheet (photo mode); null ends it. */
  setPhotoFrame(rect: PhotoRect | null): void;
  /** The part of the window the interface has said is free; null while the scene works it out from the window. */
  readonly free: FreeArea | null;
  /**
   * The part of the window the interface leaves to the tree just now, as shares of the window (the `FreeArea` of
   * src/ui/layout.ts): with the sheet lowered, down to its handle. The frame glides there over FREE_GLIDE_SECONDS from
   * `at` on the app clock (the scene's own time when left out), and at once under reduced motion. Null goes back to
   * the part worked out from the window, the same way. It stays until another is handed in. The film's cameras and
   * photo mode's guide do not ask for it.
   */
  setFree(free: FreeArea | null, at?: number): void;
  /**
   * The box of the whole tree in the window as the camera sees it now, in CSS pixels of the window from its left and
   * its top: the tip of the topper, the crown, the base and the gifts, whatever the tree's turn. In a frame of the
   * film it is counted in the film camera's picture. It may reach past the window; null without a window.
   */
  treeBox(): ScreenBox | null;
  /**
   * The outline of the fir: whether a point of the window, in CSS pixels, lies over the fir as it stands and is turned now: its
   * crown with the leader and its trunk above the stand, a gap between two boughs with them; not the topper, the
   * stand, the skirt or the gifts (./firOutline). Asked at a press; sums only. Null without a window.
   * With `reach`, in CSS pixels: whether the fir lies within that far of the point; left out or 0, as without it.
   */
  firAt(at: { x: number; y: number }, reach?: number): boolean | null;
  /** The outlines firAt answers by, with the turn, the camera and the window they are worked out for. */
  firOutline(): { shapes: FirShape[]; turn: number; camera: Pick<FramedCamera, 'position' | 'target' | 'fov' | 'shift'>; window: WindowSize } | null;
  /**
   * Where a height on the trunk line is drawn for a stance: the y in the window, in CSS pixels from the window's top,
   * of the point `height` metres above the floor on the trunk line, as the scene's own camera would draw it at that
   * tilt and closeness with the frame as it stands now (the window, the free area, the photo guide, the lens and its
   * shift, the step inside the left wall). The stance need not be the one shown: it is asked for views not yet
   * drawn. It is sums only: it draws nothing, walks no scene and changes neither the view nor a glide. It may lie
   * past the window. Null without a window, in a frame of the film or under a fixed camera (there the stance does
   * not rule the picture), for a number that is not finite, and for a point behind the lens.
   */
  lineAt(stance: Pick<View, 'tilt' | 'closer'>, height: number): number | null;
  /**
   * Row 72: where each hang point of the tree that stands sits on it, in the order of `at`: its height as a share of
   * the tree and its bearing round the trunk in the degrees of `view.turn` (src/scenes/pointing.ts). It needs no
   * window and no view changes it; a tree of another species or height has its own list.
   */
  seats(): readonly HangSeat[];
  /** What the scene draws now: the design whole, or the parts of the change in play (src/scenes/playing.ts). */
  readonly moment: Moment;
  /** The lamp setting the room is drawn at now, from 0 to 100: the one asked for, or on its way there while the lamps fade. */
  readonly lamps: number;
  /**
   * A change of design, handed in with what caused it and when it was asked for on the app clock (the scene's own time
   * when left out). It is played by the transition rules. Changes are handed in in order of time.
   */
  play(next: Design, cause: ChangeCause, at?: number): void;
  /** A view handed in with its time on the app clock: when it switches the lights out or on, the room lamps fade from where they stand. */
  playView(next: View, at?: number): void;
  /** Reduced motion on or off. Whatever plays ends at once, on the newest design asked for. */
  setReduced(reduced: boolean): void;
  /** The quality level asked for. The blockout keeps and reports it and tells the tree its ask; its stand-in shapes are drawn alike at every level. */
  readonly level: LevelName;
  setLevel(level: LevelName): void;
  /**
   * Row 92: a capture of the maker's (a still, a loop frame) is on its way, or is over. While one is, and while the
   * film is drawn, a room with `setQuality` is told high whatever the level; `ready` asked after it waits for the
   * room's swap. The visitor's photo is no such capture: it is drawn at the level.
   */
  setCapture(on: boolean): void;
  /** The detail the tree was last told (0 to 1), by a change of level or when it was built; null before any tree was told. */
  readonly treeDetail: number | null;
  /** What the real ornaments drew in the last frame; null while the stand-ins hang. */
  readonly ornaments: BallStats | null;
  /** What became of the wait for the real balls that `ready` hands a page with loads; null where no real ball hangs. */
  readonly ballsWait: BallsWaitTold | null;
  /** The film's driver. While it is set and no still's camera is, the scene draws the film at its time: the moment, the view, the camera and what lies over the picture. */
  film: FilmDriver | HeldFilm | null;
  /**
   * Row 71: the call the app hands in to hear of each load (src/scenes/scene.ts, `SceneLoad`), or null. Today the
   * one load is the wait for a room's light (row 39): a start when a room with that call is built, an end, told by
   * name (row 76), when its light is there, has failed, or the room is let go for another before it came. A load is told only if it is still
   * on its way one step after it was asked, and its start is told then: a room whose ready() is over when it is given
   * back (the stand-in) loads nothing, and nothing is told of it. A room without the call, a species and an ornament
   * family are built in the turn they are asked for, and nothing is told of them.
   */
  loads: ((load: SceneLoad) => void) | null;
  /** The film frame drawn last, or null when the scene drew the app's own picture. */
  readonly filmFrame: FilmFrame | null;
}

/** What hangs on the tree is drawn this much brighter than the twigs; a topper with its glow on is drawn at least this bright. Blockout tuning. */
export const DRESSED_LIFT = 0.12;
export const TOPPER_GLOW_LEVEL = 0.95;

/**
 * The star's own light in the film: as the star lights, a topper with its glow on is drawn (1 + burst) times as
 * bright, the burst being the film look's `fx.starBurst` (the lead's ruling of Dec 12, 7:27 AM MT: by the burst
 * that dies away, not by the strength the rays stand at). A burst under one step in 255 is nothing, so the star
 * is as it was on every frame the burst has died on. STAND-IN: the rays and the streak are the post chain's.
 */
export const STAR_BURST_FLOOR = 1 / 255;

/**
 * Row 106: what the scene tells a trimming besides its level. Each call is made where a part carries the name and
 * left out where it does not, so a stand-in is drawn as it was. In a drawn moment the order is setTurn,
 * setRoomLight, setLevel, setGlow; setQuality is told before them, once after the part is built and again on a
 * change.
 */
export interface TrimCalls {
  /** The tree's turn as drawn now, in radians about the up axis: the view's turn and the tree's own while it changes. */
  setTurn?(turn: number): void;
  /**
   * The room's light apart from the tree's: `lamps` is the visitor's lamps as drawn now, the share the room is told
   * by setLamps (it fades after Lights out); `fire` is the room's first switch, 1 on and 0 off (the fire, the stove,
   * the colour wheel). The flicker is not in it, and the second switch is not handed.
   */
  setRoomLight?(light: { lamps: number; fire: number }): void;
  /** The quality level, as the room is told it: high in a film frame or a capture of the maker's, the scene's level else. Whole inside the call. */
  setQuality?(level: LevelName): void;
  /**
   * A topper's own light: 0 with its glow off, 1 on the page, 1 x (1 + the film's burst) in the film. A part that
   * carries it is told the room's light alone by setLevel; a part that does not is told the one number as before.
   */
  setGlow?(share: number): void;
  /**
   * The share of a garland's length that is drawn, 0 to 1, and the end it is drawn from (setDrawn of the real
   * garland, src/world/trim/realBeads.ts). The film tells it in every drawn moment: the share its look gives while
   * the garland is drawn on (S08: `fx.head` is 'garland' and `fx.headAt` the share), from the top, and 1 at every
   * other time, as the app does. At 1 the garland is whole, as it is when it is never told.
   */
  setDrawn?(share: number, from?: 'top' | 'foot'): void;
}

/**
 * Row 121: what the scene tells the built tree besides its level, where the tree carries the name and not where it
 * does not, so a tree without it is drawn as it was. In a drawn moment setRoomLight is told before setLevel, as a
 * trimming is told (TrimCalls), with the same two shares the trimmings are handed.
 */
export interface TreeCalls {
  /** The room's light apart from the tree's: the visitor's lamps as drawn now and the room's first switch, each a share (TrimCalls.setRoomLight). */
  setRoomLight?(light: { lamps: number; fire: number }): void;
}

/**
 * What the scene hands a room each frame beside `setLevel`, and how it finds a room's pieces (kit/REQUESTS.md rows 30
 * and 31). A room that has a call is called; a room that has not is treated as before, so the stand-in room of today
 * draws what it drew.
 */
export interface RoomCalls {
  /** The app clock in seconds: the same time the bulbs and the film are drawn at. */
  setTime(seconds: number): void;
  /**
   * The tree's glow now. Strength 1 is TREE_GLOW_WHOLE: the first view's strand, whole, drawn at its steady glow, as
   * the app shows its first tree at rest. It follows the strand's amount (row 154, the lead's decision (326) of
   * Dec 14): the bulbs drawn over the first view's count, the plain share since light adds, so a strand of fewer
   * bulbs gives less and one of more gives more than 1, with no cap. It is under the strand's own whole while the
   * strand climbs or leaves, and it is times the film's lift of the bulbs (1 at rest and in the app, above 1 only
   * where a shot lifts them). It is 0 on a tree with no strand and while no bulb is drawn. A bulb's own motion (twinkle, fade, chase) is not in it:
   * the room has the clock. The colour is the mean of the drawn bulbs' colours in the renderer's working (linear)
   * colour space, one object reused each frame: copy it, do not keep it. With strength 0 it is the last colour drawn.
   */
  setTreeGlow(strength: number, colour: THREE.Color): void;
  /** The visitor's lamps as a share from 0 to 1: the setting drawn now, on its way down or up while the lamps fade. */
  setLamps(share: number): void;
  /** The piece or pieces of the room of a plan name ("back wall"), or nothing when the room has none of that name. */
  piece(name: string): THREE.Object3D | readonly THREE.Object3D[] | null | undefined;
  /**
   * Row 39: the room's light is there (its baked sheets are loaded). A room that has the call is waited for before
   * the scene says it is ready and before a film frame is drawn; a room without it is not, and nothing is loaded.
   */
  ready(): Promise<unknown>;
  /**
   * Row 92: the quality level the room draws at. The room reads its full set of materials at high and its lighter set
   * at medium and low. A room just built is told in the same task, before `ready` is asked, so no file of the wrong
   * set is read; the room that stands is told on each change, and `ready` is asked again and waits for the swap, the
   * set in hand staying drawn until then. The room is told high while the scene draws the film or a capture is on its
   * way (`setCapture`), whatever the level (kit/06-ASSETS.md: a full set for film and High), else the scene's level.
   */
  setQuality(level: LevelName): void;
  /**
   * Row 121: the detail number the tree is told by its setDetail (`levelAsk` of the quality level that stands), at
   * the same moments: when a tree is built anew and on a change of level. A room built anew is told the number that
   * stands as well, once after its build, so that no room is left without it.
   */
  setDetail(detail: number): void;
}
/** The room as the scene holds it: today's room, with each of the calls where the room has it. */
export type RoomNow = StandInRoom & Partial<RoomCalls>;
/** The strength of the tree's glow with the first view's whole strand drawn at its steady glow. */
export const TREE_GLOW_WHOLE = 1;
/**
 * How many bulbs the first view's strand has: the count the tree's glow is whole at (row 154). Read from the default
 * theme as the config has it, so it is no value of this file's; 0 where the first view has no strand.
 */
export function firstViewBulbs(config: Pick<Config, 'catalogue' | 'defaults'>): number {
  return strandBulbs(designFromTheme(config.defaults.theme, config.catalogue, config.defaults));
}

/**
 * Where the tree is told its leader ends in the drawing (kit/REQUESTS.md row 117): the foot of the topper's box
 * (topperBoxOf: the real star's or the stand-in's), metres over the tree's foot, or nothing for a moment with no
 * topper, whose leader stands whole. Never under the tree's own seat (topperSeat): the tree cuts where it is told,
 * and under the seat it would leave bulbs and wire standing over a cut leader. A tree with no seat of its own (every
 * tree but the real fir) is handed the box's foot as it is and does nothing with it.
 */
export function topperFootOf(tree: GrownTree, topper: { topper: string; topperSize: string } | null): number | null {
  if (topper === null) return null;
  const foot = topperBoxOf(tree, topper.topper, topper.topperSize).bottom;
  const seat = topperSeat(tree);
  return seat === null ? foot : Math.max(foot, seat);
}

/**
 * Is the strand drawn with its fine shapes (the bulb's rounded glass of twelve sides, its socket, its bent leads)?
 * In a macro shot of the film, the shots that look at one small thing from close by and carry a subject to keep
 * sharp (MACRO_SUBJECTS in src/film/cameras.ts): there a bulb is tens of pixels wide and the whole tree's shape,
 * a glass of five sides, shows its corners. Everywhere else, the app's own views among them, the whole tree's shape.
 */
export function fineBulbs(frame: Pick<FilmFrame, 'subject'> | null): boolean {
  return frame !== null && frame.subject !== null;
}

/**
 * The tree's glow for the strands drawn: each with how many bulbs it has, how many are drawn and their mean colour.
 * `full` is the count the glow is whole at, the first view's (firstViewBulbs): the glow is the bulbs drawn over that
 * count. Two strands that pass each other are one strand: together they count no more bulbs than the larger has.
 * Where no count is given (a first view with no strand) the strand's own count is the whole.
 */
export function treeGlow(strands: readonly { count: number; shown: number; mean: THREE.Color }[], lift: number, into: THREE.Color, full = 0): number {
  let whole = 0;
  let shown = 0;
  let r = 0;
  let g = 0;
  let b = 0;
  for (const s of strands) {
    whole = Math.max(whole, s.count);
    const n = Math.max(0, Math.min(s.count, s.shown));
    shown += n;
    r += s.mean.r * n;
    g += s.mean.g * n;
    b += s.mean.b * n;
  }
  if (whole <= 0 || shown <= 0) return 0;
  into.setRGB(r / shown, g / shown, b / shown);
  return TREE_GLOW_WHOLE * (Math.min(whole, shown) / (full > 0 ? full : whole)) * Math.max(0, 1 + lift);
}

/** The mean of a strand's colours. */
function meanColour(colours: readonly THREE.Color[]): THREE.Color {
  const mean = new THREE.Color(0, 0, 0);
  for (const c of colours) mean.add(c);
  return colours.length ? mean.multiplyScalar(1 / colours.length) : mean.setRGB(1, 1, 1);
}

/**
 * The tree lights as a user set them, in one word: off (no strand), or the count, the type and the colour set, with
 * the custom colour only while that set is chosen. The motion is no part of it: a running mode changes nothing a
 * user set.
 */
export function lightsSet(design: Pick<Design, 'species' | 'lights' | 'bulb' | 'lightColour' | 'customLight'>): string {
  const n = strandBulbs(design);
  if (n <= 0) return 'off';
  return `${n}:${design.bulb}:${design.lightColour}${design.lightColour === 'custom' ? `:${design.customLight.toUpperCase()}` : ''}`;
}

/**
 * What stands at the tree's foot as a user set it, in one word: the base, the count of gifts and, while there are
 * gifts, their paper. The balls' picture of the room shows the cloth and the gifts (decision (295), point 2).
 */
export function footSet(design: Pick<Design, 'base' | 'gifts' | 'paper'>): string {
  return `${design.base}:${design.gifts}${design.gifts > 0 ? `:${design.paper}` : ''}`;
}

/** The lamp setting the room is drawn at: the design's own, or 0 while the view has the lights out. The design keeps its setting. */
export function lampsShown(design: Pick<Design, 'lamps'>, view: Pick<View, 'lightsOut'>): number {
  return view.lightsOut ? 0 : design.lamps;
}

/** How bright the unlit room is drawn for a lamp setting from 0 to 100. Never fully dark. */
export function roomLevel(lamps: number): number {
  const share = Math.min(1, Math.max(0, lamps / 100));
  return 0.12 + 0.88 * Math.pow(share, 1.4);
}

/** The sheet that draws the dip stands this far before the lens, in metres. */
const DIP_AHEAD = 0.1;

const NO_SHIFT: readonly [number, number] = [0, 0];

export function createBlockout(config: Config, first: Design): BlockoutScene {
  const scene = new THREE.Scene();
  scene.name = 'blockout (stand-in)';
  // Decision (386): the renderer that draws this scene sorts by the scene's own two sorts, the library's with the
  // scene's place asked in a tie. A thing of another scene has no such place and is sorted as the library sorts it.
  scene.onBeforeRender = (renderer) => {
    const r = renderer as Partial<Pick<THREE.WebGLRenderer, 'setOpaqueSort' | 'setTransparentSort'>>;
    r.setOpaqueSort?.(solidSort);
    r.setTransparentSort?.(seeThroughSort);
  };
  scene.background = new THREE.Color(0x050608);
  const camera = new THREE.PerspectiveCamera(verticalFovDeg(FIRST_VIEW_FOCAL_MM, FIRST_VIEW_ASPECT), FIRST_VIEW_ASPECT, 0.05, 60);
  const cat = config.catalogue;

  // A tree is grown once for its species and height, then kept: the same tree the placing rule hangs ornaments on.
  const treeFor = (species: string, heightFt: number): GrownTree => treeOf(species, heightFt, config.seed);
  const rise = hangRise(config.seed);

  // The changes of design the scene was handed, and what it draws of them now.
  let play: Play = settledOn(first);
  let moment: Moment = wholeMoment(first);
  let view: View = openingView(cat);
  /** The window the tree is framed for. Null is the first view's frame, which a still and the film start from. */
  let frameFor: WindowSize | null = null;
  // The quality level asked for; the blockout draws every level alike.
  let levelNow: LevelName = 'high';
  // The rectangle of photo mode's guide inside that window; null outside photo mode.
  let photoFor: PhotoRect | null = null;
  // The part of the window the interface has said is free; null is the part worked out from the window.
  let freeFor: FreeArea | null = null;
  // While the frame glides to a new free area: the frame it left, and when on the app clock.
  let freeGlide: { from: FramedCamera; at: number } | null = null;
  // While the room lamps fade after the Lights out switch: the setting they left, and when on the app clock.
  let lampsFrom: { level: number; at: number } | null = null;
  // The tree and everything that hangs on it turn together on the stand. The room, the base and the gifts stay.
  const turned = new THREE.Group();
  turned.name = 'turned with the tree';
  scene.add(turned);
  let tree: GrownTree = treeFor(first.species, first.heightFt);
  let treeMesh: (BuiltTree & TreeCalls) | null = null;
  let treeMeshes = 0;
  // The tree and topper the tree was last told the topper's foot for: a tree built anew is told again.
  let footTold: string | null = null;
  // The strands drawn, by what each is made from: one at rest, two while a new one climbs past an old one.
  const strands = new Map<string, { bulbs: Bulbs; motion: string; mean: THREE.Color }>();
  let room: RoomNow | null = null;
  // The tree's glow handed to the room: its colour is kept from frame to frame.
  const glowColour = new THREE.Color(1, 1, 1);
  // Row 154: the count the tree's glow is whole at, the first view's.
  const glowFull = firstViewBulbs(config);
  // The detail the tree was last told, for `treeDetail`: null until a tree has been told one.
  let detailTold: number | null = null;
  // The dip through dark of a change of room: one black sheet before the lens, as dark as the moment says, in the scene
  // only while the picture is darkened. STAND-IN.
  const dipMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
  // The same sheet is the flash (setTime): its light is added to the picture's colour and the picture's alpha is left
  // as it is (row 136; the lead's decision (210)). The library's own adding blend adds the sheet's alpha as well, so
  // the whole frame's alpha became 1 and a mark kept in it (a far bulb's, read by the halo) was lost in a frame with
  // the flash. These are the sheet's factors while it is the flash (FLASH_BLEND); as the dark it keeps its normal blend.
  Object.assign(dipMaterial, FLASH_BLEND);
  const dip = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dipMaterial);
  dip.name = 'the dip (stand-in)';
  dip.userData = { standIn: true, part: 'dip' };
  dip.renderOrder = 999;
  dip.frustumCulled = false;
  // A part that hangs on the tree or stands by it: what it was made from, and the stand-in drawn for it.
  interface Slot<T extends StandInPart> {
    key: string;
    part: T | null;
    /** What the part is drawn under: the group that turns with the tree, or the scene, which does not. */
    on: THREE.Object3D;
  }
  const slot = <T extends StandInPart>(on: THREE.Object3D): Slot<T> => ({ key: '', part: null, on });
  // The snow lies on the tree that stands, so it turns with it.
  const snow = slot<StandInSnow>(turned);
  const ornaments = slot<BuiltOrnaments>(turned);
  const garland = slot<StandInPart & TrimCalls & { count: number }>(turned);
  const topper = slot<StandInPart & TrimCalls>(turned);
  const base = slot<StandInPart & TrimCalls>(scene);
  // The tree's stand, drawn only where no base is: the look's with the fir's switch on (./stand.ts), a plain
  // stand-in with it off (./bareStand.ts). It stays on the floor while the tree turns.
  const stand = slot<SceneStand>(scene);
  const gifts = slot<StandInPart & TrimCalls & { count: number }>(scene);
  const swap = <T extends StandInPart>(s: Slot<T>, key: string, make: () => T | null): void => {
    if (s.key === key) return;
    if (s.part) {
      s.on.remove(s.part.group);
      s.part.dispose();
    }
    s.part = make();
    if (s.part) s.on.add(s.part.group);
    s.key = key;
  };
  let treeKey = '';
  let roomKey = '';
  // Row 39: the wait for the light of the room held now, or null: the room has no such call, or its light is there.
  // The room is asked once, when it is built. A wait that fails stays, so whoever waits for this room is told.
  let roomWait: Promise<void> | null = null;
  // Row 71: the call the app handed in, and the room whose light the scene waits for now (null: none). A load is
  // told only if it is still on its way one step after it was asked: a room whose ready() is over when it is given
  // back (the stand-in, which loads nothing) is no load, and nothing is told of it, nor of a room let go within that
  // step. `past`: that step is behind it. `told`: the call that stands has heard its start, so it will hear its end.
  // The share is null, since the room's wait says only when it is over.
  // The limit that stays: a wait that is over two or more steps after it was asked, before anything is drawn, is
  // still told a start and an end with nothing between.
  let loads: ((load: SceneLoad) => void) | null = null;
  let loading: { readonly value: string; past: boolean; told: boolean } | null = null;
  const startLoad = (): void => {
    if (!loading || !loading.past || !loads) return;
    loading.told = true;
    loads({ part: 'room', value: loading.value, share: null, done: false, end: null });
  };
  // Row 76: the end is told by name: the light is there, it failed (the room's ready() rejected), or the room was
  // let go for another before it came.
  const endLoad = (end: 'there' | 'failed' | 'let go'): void => {
    if (!loading) return;
    const { value, told } = loading;
    loading = null;
    if (told) loads?.({ part: 'room', value, share: null, done: true, end });
  };
  const waitFor = (built: RoomNow, id: string): void => {
    // The room held before is let go: if its light had not come, its load ends here, and its wait says nothing later.
    endLoad('let go');
    roomWait = null;
    if (!built.ready) return;
    const asked = Promise.resolve(built.ready());
    const wait: Promise<void> = asked.then(() => {
      if (roomWait === wait) roomWait = null;
    });
    // A failure is the waiter's to hear (`ready`); it is not left unheard where nobody waits.
    wait.catch(() => undefined);
    roomWait = wait;
    const load = { value: id, past: false, told: false };
    loading = load;
    // The end is told beside the wait and not in it, come or failed, so nothing the app's call does can reach whoever
    // waits on `ready`; and after the wait's own step, so the scene has no wait left when the app hears of a room that came.
    const over = (end: 'there' | 'failed'): void => {
      if (loading === load) endLoad(end);
    };
    asked.then(() => over('there'), () => over('failed'));
    // One step on, after the end of a wait that was over when it was given back: what is still on its way is a load.
    void Promise.resolve().then(() => {
      if (loading !== load) return;
      load.past = true;
      startLoad();
    });
  };
  // Row 92: the level the room is told. High while the film is drawn or a capture is on its way, else the scene's.
  let capture = false;
  let roomTold: LevelName | null = null;
  const roomSet = (): LevelName => (capture || filmFrame ? 'high' : levelNow);
  // The room that stands is told a change, once, and its `ready` is asked again: the wait is for the swap. The swap is
  // no load of a room, so the app is told nothing; a load still on its way ends as it would have.
  const tellRoom = (): void => {
    if (!room?.setQuality) return;
    const want = roomSet();
    if (roomTold === want) return;
    roomTold = want;
    room.setQuality(want);
    if (!room.ready) return;
    const wait: Promise<void> = Promise.resolve(room.ready()).then(() => {
      if (roomWait === wait) roomWait = null;
    });
    wait.catch(() => undefined);
    roomWait = wait;
  };
  // Row 111 (the lead's word of Dec 13, 7:00 AM MT): the wait for the real balls to be drawn, or null. The live app
  // takes the first picture of the room a face a frame and draws no ball before it is whole, six frames on, so a
  // preloader that waited for the room's light alone lifted on a tree without them. `ready` hands this wait after
  // the room's, to a page that shows loads and to no other: a tool's page hands in no `loads`, nothing draws there
  // but the tool's own call, and that call asks `ready` before it draws, so it would wait for its own frame. The
  // wait is over in the frame the balls are first drawn as they will stand (the shared picture whole, and the
  // widest ball's own where the view takes one), when they are let go for others, and at the latest after
  // BALLS_WAIT_FRAMES drawn moments, so a ball that cannot be drawn keeps no visitor out. `ballsTold` says which.
  let ballsWait: Promise<void> | null = null;
  let endBallsWait: ((by: 'balls' | 'end') => void) | null = null;
  let ballsWaited = 0;
  let ballsTold: BallsWaitTold | null = null;
  const waitForBalls = (drawn: Promise<void> | null): void => {
    endBallsWait?.('balls');
    ballsTold = null;
    if (!drawn) return;
    let over!: () => void;
    const wait = new Promise<void>((done) => { over = done; });
    const told: BallsWaitTold = { over: null, moments: 0 };
    const end = (by: 'balls' | 'end'): void => {
      if (endBallsWait !== end) return;
      endBallsWait = null;
      ballsWait = null;
      told.over = by;
      told.moments = ballsWaited;
      over();
    };
    ballsWait = wait;
    endBallsWait = end;
    ballsWaited = 0;
    ballsTold = told;
    void drawn.then(() => end('balls'));
  };
  // The list of ornaments drawn last, and the tree it was drawn on: the same list on the same tree is not looked at again.
  let hung: readonly Ornament[] | null = null;
  let hungOn = '';
  let time = 0;
  // True while a film frame or a still is drawn (the capture's draws), false for the live app's own frames.
  let whole = false;
  const target = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  let focus = 4;
  let shift: readonly [number, number] = NO_SHIFT;
  // The film: the lens opening of its camera, the lift of its bulbs above their steady glow, the frame drawn last and its title.
  let opening = 0;
  let bulbLift = 0;
  // The film: how strongly its lit strand shines, as a share of its own light (the look's `master`); 1 in the app.
  let bulbMaster = 1;
  // The burst of the star's own light as it lights in the film (STAR_BURST_FLOOR); nothing in the app.
  let starBurst = 0;
  // Where the film has the star as it comes down in S09 (the look's `topperAbove` and `topperTurn`, STAR_FALL): how
  // far over its seat, in metres, and how far turned about the trunk's line, in radians. On its seat in the app.
  let starAbove = 0;
  let starTurn = 0;
  // The clock the film hands the lights (its look's lightClock); null in the app, where the lights take the scene's own.
  let lightsClock: number | null = null;
  // The lights' clock held through the samples of one frame with an open shutter (FrameSource.holdLights); null otherwise.
  let lightsHeld: number | null = null;
  // The share of the garland the film has drawn on, from its top (S08: the look's `fx.headAt` while `fx.head` is
  // 'garland'); 1, the whole garland, in every other shot and in the app.
  let garlandDrawn = 1;
  // The film's glints on the ornaments (the look's `fx.glints`): 0 off the film. Drawn only while
  // ornamentSettings.glints.on is true, which it is not (src/world/ornaments/glints.ts).
  let ballGlints = 0;
  // What of the room the balls' picture shows, as the balls were last told it: the room, its two switches, the
  // lamps, the tree lights as the user set them (the room in the picture stands in their glow) and the base with
  // its gifts (they stand in the picture). A change is
  // told to the balls by name (`stale`), which is what takes the picture anew at a level that takes it once
  // (ornamentSettings.picture.onceAt); a steady frame tells nothing.
  let ballsRoom = '';
  // The tree lights as the design at rest sets them (lightsSet). While a change plays (the colour race, a theme
  // coming on) the last design at rest stands, so the word comes once, when the change has ended.
  let ballsLights = '';
  // The base and the gifts as the design at rest sets them (footSet), held the same way.
  let ballsFoot = '';
  let filmFrame: FilmFrame | null = null;
  let card: EndCard | null = null;
  let print: PhotoPrint | null = null;

  const counts: BlockoutCounts = { triangles: 0, meshes: 0, limbs: 0, twigs: 0, hangs: 0, snow: 0, bulbs: 0, ornaments: 0, garland: 0, gifts: 0, species: '', heightFt: 0, room: '' };

  // The lamp setting drawn now: the one the room and the view ask for, or on its way there after the switch.
  const lampsNow = (): number => {
    const to = lampsShown(moment.room, view);
    return lampsFrom === null ? to : lampsBetween(lampsFrom.level, to, time - lampsFrom.at);
  };

  // Row 106: the quality level each trimming that takes one was last told, so it is told once after its build and on a change.
  const qualityTold = new WeakMap<object, LevelName>();

  const light = (): void => {
    const r = moment.room;
    const level = roomLevel(lampsNow());
    room?.setLevel(level);
    room?.setSwitches(r.switches);
    // Rows 30: the clock, the tree's glow and the lamps, to a room that takes them.
    if (room?.setTime) room.setTime(time);
    if (room?.setLamps) room.setLamps(Math.min(1, Math.max(0, lampsNow() / 100)));
    if (room?.setTreeGlow) {
      const drawn: { count: number; shown: number; mean: THREE.Color }[] = [];
      for (const s of strands.values()) drawn.push({ count: s.bulbs.count, shown: s.bulbs.shown, mean: s.mean });
      room.setTreeGlow(treeGlow(drawn, bulbLift, glowColour, glowFull) * bulbMaster, glowColour);
    }
    // The unlit tree takes the room's level, a little more while its own bulbs are on, and what the room's
    // fire, stove or colour wheel throws on it while that switch is on.
    const lift = roomPlan(r.room).treeLift;
    const thrown = (r.switches[0] ? lift[0] : 0) + (r.switches[1] ? lift[1] : 0);
    let lit = false;
    // Row 91: a real strand lights the needles by its own bulbs (the tree's pool of bulb light), so the tree is not
    // lifted for it: the lift is the stand-in strand's alone.
    let lifted = false;
    for (const s of strands.values()) {
      if (s.bulbs.shown <= 0) continue;
      lit = true;
      if (!s.bulbs.real) lifted = true;
    }
    const treeLevel = Math.min(1, level * 0.9 + (lifted ? 0.22 : 0.04) + thrown);
    // Row 121: the room's light apart from the tree's, the two shares the trimmings are handed below, to a tree
    // that carries the name; then its level, as before.
    const lamps = Math.min(1, Math.max(0, lampsNow() / 100));
    const fire = r.switches[0] ? 1 : 0;
    treeMesh?.setRoomLight?.({ lamps, fire });
    treeMesh?.setLevel(treeLevel);
    // What hangs on the tree is drawn a little brighter than the twigs, so it reads against them.
    const dressed = Math.min(1, treeLevel + DRESSED_LIFT);
    snow.part?.setLevel(dressed);
    // The wait for the real balls ends by itself: a drawn moment of the live app counts, a frame drawn whole does not.
    if (endBallsWait && !whole) {
      if (ballsWaited >= BALLS_WAIT_FRAMES) endBallsWait('end');
      else ballsWaited += 1;
    }
    // Decision (269) point 2: the tree lights join the key by what the design says, never by a value a clock
    // moves: a twinkle, the colour race, the film's lift and the fire are no part of it.
    const rest = advance(play, time, cat);
    // Decision (295) point 2: the cloth and the gifts stand in the picture and a user changes them by hand, so they
    // join the same way: by the design at rest, once, when a played change has ended and they stand in their place.
    if (rest.from === null) { ballsLights = lightsSet(rest.to); ballsFoot = footSet(rest.to); }
    const roomNow = `${r.room}|${r.switches[0] ? 1 : 0}${r.switches[1] ? 1 : 0}|${lampsNow()}|${ballsLights}|${ballsFoot}`;
    if (roomNow !== ballsRoom) {
      // The first word (a scene just opened) is of no change: the balls take their picture at their build.
      if (ballsRoom !== '') ornaments.part?.stale();
      ballsRoom = roomNow;
    }
    ornaments.part?.setLevel(dressed);
    ornaments.part?.setTime(time);
    (ornaments.part as { setGlints?: (strength: number, time: number, lit: number) => void } | null)?.setGlints?.(ballGlints, time, bulbMaster);
    ornaments.part?.setWhole(whole);
    ornaments.part?.setQuality(levelNow);
    // The film's ask for a wider own picture in this shot (OWN_PICTURE_FACES), where the ornaments have the call.
    (ornaments.part as { setOwnFaces?: (faces: number | null) => void } | null)?.setOwnFaces?.(filmFrame ? OWN_PICTURE_FACES[filmFrame.look.shot] ?? null : null);
    ornaments.part?.setBulbs([...strands.values()].map((q) => q.bulbs.mesh));
    // What the lens has taken out of the room stands in a ball's picture all the same.
    (ornaments.part as { setPictureRoom?: (around: ((taking: boolean) => void) | null) => void } | null)?.setPictureRoom?.(wholeRoom);
    ornaments.part?.setSpace(roomSpace(r.room ? roomPlan(r.room) : roomPlan('living')));
    // Row 106: what a trimming is told in a drawn moment before its level, each call where the part carries the
    // name (TrimCalls): the quality once after its build and on a change, then the turn and the room's light.
    const turn = turned.rotation.y;
    const quality = roomSet();
    const tellTrim = (part: (StandInPart & TrimCalls) | null): void => {
      if (!part) return;
      if (part.setQuality && qualityTold.get(part) !== quality) {
        qualityTold.set(part, quality);
        part.setQuality(quality);
      }
      part.setTurn?.(turn);
      part.setRoomLight?.({ lamps, fire });
    };
    tellTrim(garland.part);
    garland.part?.setDrawn?.(garlandDrawn, 'top');
    garland.part?.setLevel(dressed);
    // A topper with its own light apart (setGlow) takes the room's light by its level and its glow by the share:
    // 0 with the glow off, 1 on the page, 1 and the burst in the film. Any other takes both in the one number.
    tellTrim(topper.part);
    if (topper.part?.setGlow) {
      topper.part.setLevel(dressed);
      topper.part.setGlow(moment.topper?.topperGlow ? 1 + starBurst : 0);
    } else topper.part?.setLevel(moment.topper?.topperGlow ? Math.max(dressed, TOPPER_GLOW_LEVEL) * (1 + starBurst) : dressed);
    // What stands on the floor takes the room's level, and a little from the tree while its bulbs are on.
    const floor = Math.min(1, level + (lit ? 0.1 : 0) + thrown);
    tellTrim(base.part);
    base.part?.setLevel(floor);
    stand.part?.setLevel(floor);
    tellTrim(gifts.part);
    gifts.part?.setLevel(floor);
    for (const s of strands.values()) {
      // Row 160: the bulbs are told whether this picture is whole (a still or a film frame) before they are told the time.
      s.bulbs.setWhole?.(whole);
      s.bulbs.setTime(lightsHeld ?? lightsClock ?? time, s.motion, (1 + bulbLift) * bulbMaster);
    }
    // Decision (375): the scene's own order for its solid things, said at every picture (orderPart).
    orderPart(treeMesh?.group, 'tree');
    orderPart(snow.part?.group, 'snow');
    for (const s of strands.values()) orderPart(s.bulbs.mesh, 'bulbs');
    orderPart(room?.group, 'room');
    orderPart(ornaments.part?.group, 'ornaments');
    orderPart(garland.part?.group, 'garland');
    orderPart(topper.part?.group, 'topper');
    orderPart(base.part?.group, 'base');
    orderPart(stand.part?.group, 'stand');
    orderPart(gifts.part?.group, 'gifts');
  };

  // Builds what a moment draws. Each part is rebuilt only when what it is made from changes.
  const draw = (m: Moment): void => {
    moment = m;
    const nextTree = `${m.tree.species}:${m.tree.heightFt}`;
    if (nextTree !== treeKey) {
      if (treeMesh) {
        turned.remove(treeMesh.group);
        treeMesh.dispose();
      }
      tree = treeFor(m.tree.species, m.tree.heightFt);
      treeMesh = buildTree(tree);
      // A tree built anew is told the detail of the quality level that stands, as a change of level tells the tree that stands.
      detailTold = levelAsk(config.levels, levelNow).detail;
      treeMesh.setDetail(detailTold);
      // Row 121: the room that stands is told the same number at the same moment, where it carries the name.
      room?.setDetail?.(detailTold);
      turned.add(treeMesh.group);
      // The tree's meshes are counted on the group the tree part hands back, as its triangles are the part's own
      // number: a tree with real needles is then counted right, whatever its meshes are named.
      treeMeshes = 0;
      treeMesh.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) treeMeshes += 1; });
      treeKey = nextTree;
      footTold = null;
    }
    // The snow of the tree that stands: it comes and goes with its tree, and a change of level alone lays it anew.
    swap(snow, `${treeKey}|${m.tree.snow}`, () => buildStandInSnow(tree, m.tree.snow));
    // The bulbs of each strand the moment draws, cut at its line: the same kept strands the placing rule keeps
    // ornaments clear of. Two shares of one and the same strand are drawn as one.
    const wanted = new Map<string, { of: Design; bulbs: number; from: number; to: number; fine: boolean }>();
    // The fine bulb in the film's close shots (the lead's ruling of 6:10 AM MT, Dec 13; fineBulbs): a real strand is
    // built with its fine shapes for a macro shot and kept under a name of its own, so the shot before and the shot
    // after keep theirs. A stand-in strand has one shape: with the lights' word off nothing here changes.
    const close = fineBulbs(filmFrame);
    for (const s of m.strands) {
      const n = strandBulbs(s.of);
      if (n <= 0) continue;
      const fine = close && bulbsAreReal(treeFor(s.of.species, s.of.heightFt), strandOf(s.of.species, s.of.heightFt, n, config.seed));
      const key = `${s.of.species}:${s.of.heightFt}:${n}:${s.of.bulb}:${s.of.lightColour}:${s.of.customLight}${fine ? ':fine' : ''}`;
      const had = wanted.get(key);
      if (had) {
        had.from = Math.min(had.from, s.from);
        had.to = Math.max(had.to, s.to);
      } else wanted.set(key, { of: s.of, bulbs: n, from: s.from, to: s.to, fine });
    }
    for (const [key, s] of strands) {
      if (wanted.has(key)) continue;
      turned.remove(s.bulbs.mesh);
      s.bulbs.dispose();
      strands.delete(key);
    }
    for (const [key, w] of wanted) {
      let s = strands.get(key);
      if (!s) {
        const colours = setColours(w.of.lightColour, w.of.customLight);
        // Row 91: the strand as the look draws it. With the lights' word off, or on a tree that is not the real fir,
        // buildBulbs hands back the stand-in's points as before. It is given the tree the strand was wound on. Its
        // ask's light is left out as buildTree's is here: needles, wire and sockets then stand in one and the same
        // light, the living room's, which both builders take where none is given. A scene that hands the tree a
        // light hands the strand the same one.
        const wound = treeFor(w.of.species, w.of.heightFt);
        s = { bulbs: buildBulbs(wound, strandOf(w.of.species, w.of.heightFt, w.bulbs, config.seed), w.of.bulb, colours, w.fine ? { fine: true } : {}), motion: w.of.motion, mean: meanColour(colours) };
        turned.add(s.bulbs.mesh);
        strands.set(key, s);
      }
      s.motion = w.of.motion;
      s.bulbs.setShown(w.from, w.to);
    }
    if (m.room.room !== roomKey) {
      if (room) {
        scene.remove(room.group);
        room.dispose();
      }
      room = buildStandInRoom(roomPlan(m.room.room));
      scene.add(room.group);
      roomKey = m.room.room;
      // Row 92: a room just built is told its level here, before its `ready` is asked, where it has the call.
      roomTold = room.setQuality ? roomSet() : null;
      if (roomTold) room.setQuality?.(roomTold);
      // Row 121: a room built anew is told the detail the tree was told, where it carries the name.
      if (detailTold !== null) room.setDetail?.(detailTold);
      waitFor(room, roomKey);
    } else tellRoom();
    if (m.ornaments !== hung || treeKey !== hungOn) {
      const list = m.ornaments;
      swap(ornaments, `${treeKey}|${list.map((o) => `${o.at}:${o.design}:${o.colour}:${o.size}:${o.finish}`).join(',')}`, () =>
        list.length === 0
          ? null
          : buildOrnaments(
              tree,
              list.map((o) => ({ at: o.at, family: familyOf(o.design, cat), design: o.design, size: o.size, colour: colourHex(o.colour, cat), finish: o.finish })),
              roomSpace(roomPlan(m.room.room)),
            ),
      );
      hung = list;
      hungOn = treeKey;
      waitForBalls(ornaments.part?.firstDrawn ?? null);
    }
    // A part that is one piece is one design's or nobody's: the tree stands without it until its turn comes.
    const g = m.garland;
    swap(garland, `${treeKey}|${g ? `${g.garland ?? ''}|${g.drape}|${g.rows}` : 'none'}`, () => (g === null || g.garland === null ? null : buildGarland(tree, g.garland, g.drape, g.rows)));
    const tp = m.topper;
    swap(topper, `${treeKey}|${tp ? `${tp.topper}|${tp.topperSize}` : 'none'}`, () => (tp === null ? null : buildTopper(tree, tp.topper, tp.topperSize)));
    // The tree is told where the topper's sleeve begins, so its leader ends there in the drawing, and that it has
    // none when the moment has none (row 117): once for each tree and topper. In the film the moment has its topper
    // from the first frame of the shot it comes down in, so the leader is short from that frame.
    const footOf = `${treeKey}|${tp ? `${tp.topper}|${tp.topperSize}` : 'none'}`;
    if (footOf !== footTold) {
      treeMesh?.setTopperFoot(topperFootOf(tree, tp));
      footTold = footOf;
    }
    // The topper stands on the trunk's line, so its own group is raised and turned whole, its fixing with it.
    if (topper.part) {
      topper.part.group.position.y = starAbove;
      topper.part.group.rotation.y = starTurn;
    }
    const bs = m.base;
    swap(base, `${treeKey}|${bs ? bs.base : 'none'}`, () => (bs === null ? null : buildBase(tree, bs.base)));
    // A tree with no base stands in its stand: the look's with the fir's look switch on, a plain stand-in with it
    // off, so the trunk never ends bare on the floor. The stand goes when a base comes.
    const standNow = standShown(bs) ? 'look' : bareStandShown(bs) ? 'stand-in' : 'none';
    swap(stand, `${treeKey}|${standNow}`, () => (standNow === 'look' ? buildSceneStand(tree) : standNow === 'stand-in' ? buildBareStand() : null));
    swap(gifts, `${treeKey}|${bs ? `${bs.base}|${bs.gifts}|${bs.paper}` : 'none'}`, () => {
      if (bs === null || bs.gifts <= 0) return null;
      const paper = cat.papers.find((q) => q[0] === bs.paper) ?? cat.papers[0]!;
      // Row 115: the boxes of the scene's one packing are drawn, their true tops; the readers take them as they stand.
      return buildGifts(tree, packGifts(tree, baseEdge(baseProfile(bs.base, tree)), bs.gifts, config.seed).boxes, [paper[1], paper[2]]);
    });
    // The tree's own turn while it changes is added to the view's.
    turned.rotation.y = viewTurn(view) + (m.turn * Math.PI) / 180;
    dipMaterial.opacity = Math.min(1, Math.max(0, m.dark));
    if (dipMaterial.opacity > 0 && dip.parent === null) scene.add(dip);
    if (dipMaterial.opacity <= 0 && dip.parent !== null) scene.remove(dip);
    light();
    const dressing = [snow.part, ornaments.part, garland.part, topper.part, base.part, stand.part, gifts.part];
    let bulbCount = 0;
    let bulbTriangles = 0;
    for (const s of strands.values()) {
      bulbCount += s.bulbs.shown;
      bulbTriangles += s.bulbs.count > 0 ? (s.bulbs.triangles / s.bulbs.count) * s.bulbs.shown : 0;
    }
    counts.triangles = (treeMesh?.triangles ?? 0) + bulbTriangles + (room?.triangles ?? 0) + dressing.reduce((sum, q) => sum + (q?.triangles ?? 0), 0);
    counts.meshes = treeMeshes + strands.size + (dip.parent !== null ? 1 : 0) + (room?.group.children.length ?? 0) + dressing.reduce((sum, q) => sum + (q?.meshes ?? 0), 0);
    counts.limbs = tree.limbCount;
    counts.twigs = tree.twigCount;
    counts.hangs = tree.hangCount;
    counts.snow = snow.part?.count ?? 0;
    counts.bulbs = bulbCount;
    counts.ornaments = ornaments.part?.count ?? 0;
    counts.garland = garland.part?.count ?? 0;
    counts.gifts = gifts.part?.count ?? 0;
    counts.species = m.tree.species;
    counts.heightFt = m.tree.heightFt;
    counts.room = m.room.room;
  };

  // What the rules say is drawn at the scene's time. With reduced motion a change is one cross-fade of two pictures,
  // and one scene cannot draw two pictures at once: the blockout shows the old design up to the half of the fade and
  // the new one after it. STAND-IN for the cross-fade; the moment still carries how far the fade has come.
  const momentNow = (): Moment => {
    const p = advance(play, time, cat);
    if (p.from === null) return wholeMoment(p.to);
    const m = partsAt(p.from, p.to, showing(p.change, time - p.at, p.reduced), rise);
    return m.fade !== null && m.fade < 0.5 ? { ...wholeMoment(p.from), fade: m.fade } : m;
  };

  // The pieces of the room taken out for the film's camera in the frame drawn last. A switch of the room hides its
  // own things; a piece taken out stays out whatever its switch says, and comes back when the lens is inside again.
  let wallsOpen = false;
  // The pieces a room's own call handed over and the scene hid: they need not be the room group's own children.
  let handed: THREE.Object3D[] = [];
  // Every piece the lens took out of this frame that stood drawn before: put back for the length of a ball's picture
  // (wholeRoom). A wall opened for the lens stands in the room all the same: a mirror ball turned to it shows the
  // wall, where it showed the ground colour behind it (hang 345, Dec 13).
  let opened: THREE.Object3D[] = [];
  const takeOut = (piece: THREE.Object3D): void => {
    if (!piece.visible) return;
    piece.visible = false;
    opened.push(piece);
  };
  const wholeRoom = (taking: boolean): void => {
    for (const piece of opened) piece.visible = taking;
  };
  const openWalls = (names: readonly string[]): void => {
    if (!room || (!names.length && !wallsOpen)) return;
    for (const child of room.group.children) child.visible = true;
    for (const piece of handed) piece.visible = true;
    handed = [];
    opened = [];
    room.setSwitches(moment.room.switches);
    for (const n of names) {
      // Row 31: a room that finds its own pieces is asked; a room that does not is searched by the stand-in's name.
      let found: readonly THREE.Object3D[];
      if (room.piece) {
        const got = room.piece(n);
        found = !got ? [] : Array.isArray(got) ? (got as readonly THREE.Object3D[]) : [got as THREE.Object3D];
        for (const piece of found) {
          takeOut(piece);
          handed.push(piece);
        }
      } else {
        const piece = room.group.getObjectByName(`${n} (stand-in)`);
        found = piece ? [piece] : [];
      }
      // A wall is cut into several pieces of one name round its openings: every one of them goes.
      for (const piece of found) if (piece.name) for (const child of room.group.children) if (child.name === piece.name) takeOut(child);
    }
    wallsOpen = names.length > 0;
  };
  // What the tree carries now, for the frame beside a panel and photo mode's: how far its topper, base and gifts reach. Measured again only when one of them changes.
  let wholeKey = '';
  let wholeKept: PhotoWhole | undefined;
  // The highest point the closest view looks at: the middle of the topper as drawn, the leader's tip with none.
  let topKept = 0;
  const wholeNow = (): PhotoWhole => {
    const tp = moment.topper;
    const bs = moment.base;
    // The real star's box is not the stand-in's (topperBoxOf), so which of the two is drawn is part of the key.
    const key = `${treeKey}|${tp ? `${tp.topper}|${tp.topperSize}|${topperIsReal(tp.topper) ? 'real' : 'plain'}` : 'none'}|${bs ? `${bs.base}|${bs.gifts}` : 'none'}`;
    if (key !== wholeKey || !wholeKept) {
      wholeKept = photoWholeOf(tree, tp, bs, config.seed);
      topKept = lookTopOf(tree, tp);
      wholeKey = key;
    }
    return wholeKept;
  };
  // What the frame beside a panel was last made for, on which tree: a topper or a base changed on the same tree by
  // a played design (the page's own edits) glides the frame to its new place, as a change of the free area does. A
  // design that is set (setDesign: a still, a frame of the film, a link) switches at once and forgets it.
  let dressedFor: { tree: string; whole: PhotoWhole } | null = null;
  const firstNow = (): FramedCamera => {
    const whole = wholeNow();
    // The floor moves the frame only past the floor the rooms keep clear (heroEnds).
    const same = (a: PhotoWhole, b: PhotoWhole): boolean => a.above === b.above && Math.max(FLOOR_RADIUS, a.floor) === Math.max(FLOOR_RADIUS, b.floor);
    if (dressedFor && dressedFor.tree === treeKey && !same(dressedFor.whole, whole) && frameFor && !photoFor && !play.reduced) {
      const from = firstWith(dressedFor.whole);
      freeGlide = { from, at: time };
    }
    dressedFor = { tree: treeKey, whole };
    return firstWith(whole);
  };
  // The frame the views start from now: the one the window, the guide and the free area ask for, or on its way there
  // while a glide plays. A clock set back before the glide began ends it.
  const firstWith = (whole: PhotoWhole): FramedCamera => {
    const to = firstFrame(tree.height, frameFor, photoFor, whole, freeFor);
    if (!freeGlide) return to;
    const share = time < freeGlide.at ? 1 : glideShare(time - freeGlide.at);
    if (share >= 1) {
      freeGlide = null;
      return to;
    }
    return frameBetween(freeGlide.from, to, share);
  };
  // The visitor's lens belongs in the room, as the film's does: a view that would stand in the left wall, or nearer its
  // line than the film's lens may, steps to its right until it stands inside, and the lens's shift keeps the tree where
  // the frame put it (stepInsideLeftWall, src/scenes/walls.ts). The lens stays level across and square to the back wall.
  const ownCamera = (): FramedCamera => {
    const first = firstNow();
    return stepInsideLeftWall(roomPlan(moment.room.room), viewFrom(first, tree.height, view, topKept), frameFor ? frameFor.width / frameFor.height : HERO_ASPECT);
  };
  // The whole tree as rings about the trunk, for its box in the window. Measured again only when the tree or what it carries changes.
  let ringsKey = '';
  let ringsKept: Ring[] | null = null;
  const ringsNow = (): Ring[] => {
    const tp = moment.topper;
    const bs = moment.base;
    const key = `${treeKey}|${tp ? `${tp.topper}|${tp.topperSize}` : 'none'}|${bs ? `${bs.base}|${bs.gifts}` : 'none'}`;
    if (key !== ringsKey || !ringsKept) {
      ringsKept = wholeRings(tree, tp, bs, config.seed);
      ringsKey = key;
    }
    return ringsKept;
  };
  // Pointing: what the live view shows, for a place in the window or a pick. Without a window there is nothing to point in.
  // Row 175: the band of the hang's bound in the window is the least touch size itself (config screens.minTouchPx),
  // the one place the page and the tests read it from too; the pick's reach is half of it, as before.
  const hangBand = (config.screens as unknown as { minTouchPx?: number }).minTouchPx ?? 44;
  const pickReach = hangBand / 2;
  const pickRule = seenRule(cat);
  // Row 72: the seats of the hang points of the tree that stands, and the tree they were worked out for.
  let seatsOn: GrownTree | null = null;
  let seatsNow: readonly HangSeat[] = [];
  // Row 169: the design and the finish go with each, for the drawn place alone (placeDrawn); the number reads neither.
  const pointed = (o: Ornament): PointedOrnament => ({ at: o.at, family: familyOf(o.design, cat), size: o.size, design: o.design, finish: o.finish });
  const sightNow = (): Sight | null => {
    if (!frameFor) return null;
    return {
      tree,
      ornaments: moment.ornaments.map(pointed),
      turn: viewTurn(view) + (moment.turn * Math.PI) / 180,
      // In a frame of the film the picture is the film camera's, so a place is counted in that picture.
      camera: api.film && filmFrame ? filmFrame.camera : ownCamera(),
      window: frameFor,
      // Row 170: the part of the window the interface leaves free, the one the frame is made for (firstFrame): what
      // the page handed, else the layout's own. None in a frame of the film or in photo mode, where no panel lies.
      free: (api.film && filmFrame) || photoFor ? null : frameFree(frameFor.width, frameFor.height, freeFor),
      band: hangBand,
    };
  };
  // Row 175: this scene's window for a hang that follows no tap (the keys; ./seenTap.ts, keysTap). Only where it
  // shows that tree with a box told: a frame of the film and photo mode keep the rule of the shoots.
  const dropWindow = keepWindow((asked, at, would) => {
    const sight = sightNow();
    return sight && sight.tree === asked && sight.free ? tapFrom(sight, at, would) : null;
  });
  // The outline of the fir: the camera of the tree's box, and the turn a place of the tree is seen by (sightNow).
  const firSeen = (): { turn: number; camera: Pick<FramedCamera, 'position' | 'target' | 'fov' | 'shift'>; window: WindowSize } | null => {
    if (!frameFor) return null;
    const camera = api.fixedCamera ? { ...api.fixedCamera, shift: [0, 0] as [number, number] } : api.film && filmFrame ? filmFrame.camera : ownCamera();
    return { turn: viewTurn(view) + (moment.turn * Math.PI) / 180, camera, window: frameFor };
  };
  const api: BlockoutScene = {
    scene,
    camera,
    counts,
    standIns: BLOCKOUT_STANDINS,
    fixedCamera: null,
    film: null,
    get filmFrame() {
      return filmFrame;
    },
    get design() {
      const p = advance(play, time, cat);
      return p.next ? p.next.design : p.to;
    },
    setDesign(next: Design) {
      play = settledOn(next, play.reduced);
      // At once: the frame is the new dressing's own from the next picture on, with no glide.
      dressedFor = null;
      draw(wholeMoment(next));
    },
    get view() {
      return view;
    },
    setView(next: View) {
      lampsFrom = null;
      view = next;
      draw(moment);
    },
    get window() {
      return frameFor;
    },
    place(at: number, would?: WouldHang) {
      const sight = sightNow();
      return sight ? placeOf(sight, at, would) : null;
    },
    // Row 169: where the ornament is drawn, beside the number above. The film's interface and the tools keep `place`.
    placeDrawn(at: number, would?: WouldHang) {
      const sight = sightNow();
      return sight ? placeDrawn(sight, at, would) : null;
    },
    // Row 173: whether a free place lies outside the part of the window left free, for the keys' marker and hang.
    outside(at: number, would?: WouldHang) {
      const sight = sightNow();
      return sight ? outsideFree(sight, at, would) : false;
    },
    // The seen place (./seenPlace.ts): a buried free place is passed over while an open one is in reach. The size to
    // be hung is read where the caller says it; where it does not, the smallest is read, which buries the fewest.
    // Where the landing reads the lens (the lead's decision (1490)), the tap and the lens of this pick are kept for
    // the landing that follows it in the same call (./seenTap.ts).
    pick(x: number, y: number, size?: string) {
      const sight = sightNow();
      if (!sight) return null;
      // Row 169, the second step: on the page a hung ornament is picked where it is drawn; a frame of the film keeps the number.
      const at = pickAt(sight, x, y, pickReach, pickRule, Math.max(0, cat.ornamentSizes.indexOf(size ?? '')), !(api.film && filmFrame));
      if (at !== null && pickRule?.lensClear !== undefined) keepTap(tapOf(sight, x, y, at));
      return at;
    },
    seats() {
      // Worked out once for a tree and kept while it stands.
      if (seatsOn !== tree) {
        seatsOn = tree;
        seatsNow = seatsOf(tree);
      }
      return seatsNow;
    },
    get photoFrame() {
      return photoFor;
    },
    setPhotoFrame(rect: PhotoRect | null) {
      const from = rect?.standing;
      const standing = from && from.width >= 1 && from.height >= 1 ? { standing: { width: from.width, height: from.height } } : {};
      photoFor = rect && rect.width >= 1 && rect.height >= 1 ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height, ...standing } : null;
    },
    setWindow(size: WindowSize | null) {
      frameFor = size ? { width: size.width, height: size.height } : null;
    },
    get free() {
      return freeFor;
    },
    setFree(free: FreeArea | null, at: number = time) {
      const next = repairFree(free);
      const same = (a: FreeArea | null, b: FreeArea | null): boolean =>
        a === b || (a !== null && b !== null && a.left === b.left && a.top === b.top && a.right === b.right && a.bottom === b.bottom && a.between?.[0] === b.between?.[0] && a.between?.[1] === b.between?.[1]);
      if (same(freeFor, next)) return;
      // The glide starts from the frame shown now, so a sheet turned back half way goes back from where it is.
      const from = frameFor && !photoFor && !play.reduced ? firstNow() : null;
      freeFor = next;
      // A time ahead of the frame drawn last is taken as that frame's: the scene's clock never stands before a glide's start.
      freeGlide = from ? { from, at: Number.isFinite(at) ? Math.min(at, time) : time } : null;
    },
    lineAt(stance: Pick<View, 'tilt' | 'closer'>, height: number) {
      if (!frameFor || api.fixedCamera || (api.film && filmFrame)) return null;
      if (!Number.isFinite(stance.tilt) || !Number.isFinite(stance.closer) || !Number.isFinite(height)) return null;
      // The frame the views start from now, READ and not set: a glide on its way is read where it stands and is
      // neither begun nor ended here (firstNow does both, for the frame that is drawn).
      const to = firstFrame(tree.height, frameFor, photoFor, wholeNow(), freeFor);
      const share = freeGlide ? (time < freeGlide.at ? 1 : glideShare(time - freeGlide.at)) : 1;
      const first = freeGlide && share < 1 ? frameBetween(freeGlide.from, to, share) : to;
      const aspect = frameFor.width / frameFor.height;
      const seen = stepInsideLeftWall(roomPlan(moment.room.room), viewFrom(first, tree.height, stance, topKept), aspect);
      const at = placeInFilmFrame(seen, aspect, [0, height, 0]);
      return at ? at.y * frameFor.height : null;
    },
    treeBox() {
      if (!frameFor) return null;
      const seen = api.fixedCamera ? { ...api.fixedCamera, shift: [0, 0] as [number, number] } : api.film && filmFrame ? filmFrame.camera : ownCamera();
      return screenBoxOf(ringsNow(), seen, frameFor);
    },
    firOutline() {
      const seen = firSeen();
      return seen ? { shapes: firShapes(tree, seen.turn, seen.camera, seen.window), ...seen } : null;
    },
    firAt(at: { x: number; y: number }, reach?: number) {
      const seen = firSeen();
      return seen ? firOver(tree, seen.turn, seen.camera, seen.window, at, undefined, reach) : null;
    },
    get moment() {
      return moment;
    },
    get lamps() {
      return lampsNow();
    },
    play(next: Design, cause: ChangeCause, at: number = time) {
      play = ask(play, next, cause, at, cat);
      draw(momentNow());
    },
    playView(next: View, at: number = time) {
      if (next.lightsOut !== view.lightsOut) {
        const to = lampsShown(moment.room, view);
        lampsFrom = { level: lampsFrom === null ? to : lampsBetween(lampsFrom.level, to, at - lampsFrom.at), at };
      }
      view = next;
      draw(moment);
    },
    get level() {
      return levelNow;
    },
    setLevel(level: LevelName) {
      // STAND-IN: the stand-in shapes have nothing to shed, so the level is kept and reported and their picture stays.
      // The tree is told the level's ask (`levelAsk`, src/scenes/levels.ts): a tree with real needles keeps fewer close
      // twigs at a lower level; the stand-in tree does nothing with it, so with the look switch off nothing changes.
      if (!LEVEL_ORDER.includes(level)) return;
      levelNow = level;
      if (treeMesh) {
        detailTold = levelAsk(config.levels, level).detail;
        treeMesh.setDetail(detailTold);
        // Row 121: and the room, the same number at the same moment.
        room?.setDetail?.(detailTold);
      }
      tellRoom();
    },
    setCapture(on: boolean) {
      capture = on;
      tellRoom();
    },
    get ornaments() {
      return ornaments.part?.stats ?? null;
    },
    get ballsWait() {
      return ballsTold ? { over: ballsTold.over, moments: ballsTold.over === null ? ballsWaited : ballsTold.moments } : null;
    },
    setWhole(on: boolean) {
      whole = on;
    },
    get treeDetail() {
      return detailTold;
    },
    ready() {
      return roomWait ?? (loads ? ballsWait : null);
    },
    get loads() {
      return loads;
    },
    set loads(call: ((load: SceneLoad) => void) | null) {
      loads = call;
      // A load on its way is told to the call handed in now, so its end does not come without a start. One still
      // within its first step is told when that step is behind it, if it is a load at all.
      if (loading) loading.told = false;
      startLoad();
    },
    setReduced(reduced: boolean) {
      const p = advance(play, time, cat);
      play = settledOn(p.next ? p.next.design : p.to, reduced);
      draw(momentNow());
    },
    holdLights(at: number | null) {
      // The film's lights go by its look's clock (lightClock): the clock of the time held. Without the film, the time itself.
      const f = at !== null && api.film && !api.fixedCamera ? api.film(at) : null;
      lightsHeld = at === null ? null : f ? f.look.lightClock : at;
    },
    setTime(t: number) {
      // Row 169 ((1606), 2c): a picture is drawn at each time set, so the pointers' measuring is counted from here.
      pictureDrawn();
      // The film, when its driver is set and no still's camera is: everything drawn is what the film says of this time.
      const f = api.film && !api.fixedCamera ? api.film(t) : null;
      filmFrame = f;
      if (f) {
        time = f.time;
        bulbLift = f.look.lift;
        bulbMaster = Math.min(1, Math.max(0, f.look.master));
        const burst = f.look.fx.starBurst;
        starBurst = burst >= STAR_BURST_FLOOR ? burst : 0;
        starAbove = f.look.topperAbove;
        starTurn = f.look.topperTurn;
        lightsClock = f.look.lightClock;
        garlandDrawn = f.look.fx.head === 'garland' ? Math.min(1, Math.max(0, f.look.fx.headAt)) : 1;
        ballGlints = f.look.fx.glints;
        view = f.view;
        lampsFrom = null;
        draw(f.moment);
        // The flash is the dip's sheet drawn as light added to the picture. Dark wins where both are asked for. STAND-IN.
        const flash = f.moment.dark > 0 ? 0 : Math.min(1, Math.max(0, f.look.flash));
        if (flash > 0) {
          flashLight(flash, f.look.heldAt !== null, dipMaterial.color);
          dipMaterial.blending = THREE.CustomBlending;
          dipMaterial.opacity = 1;
          if (dip.parent === null) scene.add(dip);
        } else {
          dipMaterial.color.setHex(0x000000);
          dipMaterial.blending = THREE.NormalBlending;
        }
      } else {
        time = t;
        bulbLift = 0;
        bulbMaster = 1;
        starBurst = 0;
        ballGlints = 0;
        starAbove = 0;
        starTurn = 0;
        lightsClock = null;
        garlandDrawn = 1;
        dipMaterial.color.setHex(0x000000);
        dipMaterial.blending = THREE.NormalBlending;
        draw(momentNow());
      }
      // A still's own camera is drawn as it is given. The scene's own camera is the view's, framed for the window.
      let fc: StillCamera;
      opening = 0;
      if (f) {
        fc = f.camera;
        shift = f.camera.shift;
        opening = f.camera.aperture;
      } else if (api.fixedCamera) {
        fc = api.fixedCamera;
        shift = NO_SHIFT;
      } else {
        const own = ownCamera();
        fc = own;
        shift = own.shift;
        // The visitor's own view: the tree's pieces are laid for the lens' reading before a tap asks (./seenLens.ts),
        // once for a tree, never in a frame of the film or under a still's camera.
        if (pickRule?.lensClear !== undefined && tree.hangBefore && !lensLaid(tree)) lensLay(tree);
      }
      camera.position.set(...fc.position);
      target.set(...fc.target);
      camera.fov = fc.fov;
      camera.lookAt(target);
      focus = fc.focus ?? Math.max(0.2, camera.position.distanceTo(target));
      // The print: the held picture of the photo on its paper. Its sheets stand in the plane of focus round the frame
      // the taking lens saw, and the camera widens, rolls and shifts to see that frame where the print puts it. STAND-IN.
      const printed = f ? f.look.print : null;
      if (printed !== null && printed > 0) {
        if (!print) print = buildPhotoPrint();
        if (print.group.parent === null) scene.add(print.group);
        const lens = print.place(camera, frameFor ? frameFor.width / frameFor.height : camera.aspect, focus, shift, printed);
        camera.fov = lens.fov;
        camera.rotateZ(lens.roll);
        shift = lens.shift;
      } else if (print && print.group.parent !== null) scene.remove(print.group);
      // The dip's sheet stands square before the lens, wherever the camera is.
      camera.getWorldDirection(ahead);
      dip.position.copy(camera.position).addScaledVector(ahead, DIP_AHEAD);
      dip.quaternion.copy(camera.quaternion);
      // In the film a wall the lens stands behind is not drawn in that frame (walls.ts). A still camera that is not
      // the film's (the loop's, a still's own) opens the walls it stands behind and keeps every thing of the room.
      // With no such camera, the visitor's own view, all is drawn.
      openWalls(
        f ? hiddenFor(roomPlan(moment.room.room), f.camera.position, f.camera.target, f.subject, moment.room.switches)
          : api.fixedCamera ? wallsOpenedFor(roomPlan(moment.room.room), api.fixedCamera.position) : NO_WALLS,
      );
      // The end card stands in the plane of focus, over the whole frame, while the film shows it.
      const shown = f ? f.look.card : 0;
      if (shown > 0) {
        if (!card) card = buildEndCard(endCardWords(config.name, config.film, shotsFile as unknown as ShotsFile));
        if (card.mesh.parent === null) scene.add(card.mesh);
        camera.updateMatrixWorld(true);
        // Over the print the lens is shifted: the card stands on the middle of the frame all the same.
        card.place(camera, focus, shown, f ? f.look.cardSeconds : 0, shift);
      } else if (card && card.mesh.parent !== null) scene.remove(card.mesh);
    },
    lens() {
      return { aperture: api.fixedCamera ? api.fixedCamera.aperture : opening, focus, shift };
    },
    dispose() {
      dropWindow();
      // Nothing is told once the scene is gone.
      loads = null;
      loading = null;
      endBallsWait?.('balls');
      treeMesh?.dispose();
      for (const s of strands.values()) s.bulbs.dispose();
      strands.clear();
      room?.dispose();
      for (const s of [snow, ornaments, garland, topper, base, stand, gifts]) s.part?.dispose();
      dip.geometry.dispose();
      dipMaterial.dispose();
      card?.dispose();
      print?.dispose();
    },
  };
  draw(moment);
  api.setTime(0);
  return api;
}
