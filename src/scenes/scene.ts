// What every scene gives the frame interface, so the test scene and the blockout stand behind the same door.
import type { LevelName } from '../core/config';
import type { FrameSource } from '../core/renderer';
import type { Design } from '../app/design';
import type { View } from '../app/view';
import type { Moment } from './playing';
import type { ChangeCause } from './transitions';
import type { FilmDriver, FilmFrame, HeldFilm } from './filmDriver';
import type { BallStats } from '../world/ornaments/balls';
import type { DoorAnswer } from '../world/ornaments/door';
import type { WouldHang } from './pointing';

/** A camera for a still: where it stands, what it looks at, its lens. */
export interface StillCamera {
  position: [number, number, number];
  target: [number, number, number];
  /** Vertical field of view in degrees. */
  fov: number;
  aperture: number;
  focus?: number;
}

/** The size of a window, in CSS pixels. */
export interface WindowSize {
  width: number;
  height: number;
}

/**
 * Row 71: one word from the scene about a part it loads. The part and its value name the card as the panel does
 * (species and noble, room and cabin, family and vintage).
 */
export interface SceneLoad {
  /** What is loaded. Today only a room has a wait (row 39); a species or a family is built in the turn it is asked for and is never told. */
  part: 'species' | 'room' | 'family';
  /** Which one, by the id the design has it under. */
  value: string;
  /** How far the load is, from 0 to 1, or null where the part cannot say (the room's wait says only when it is over). */
  share: number | null;
  /**
   * False while it loads; true once, when it is over, whichever end it had (`end`): true exactly when `end` is not
   * null. Nothing is told of that load after.
   */
  done: boolean;
  /**
   * Row 76: which end the load had, by name; null while it loads.
   * - 'there': the part came.
   * - 'failed': its load failed. The scene does not take the part away and does not ask for it again: what was built
   *   of it stands and is drawn as it is without what did not come (for a room, the room without its baked light,
   *   which is the room part's to draw), and whoever waits on `ready` hears why until another is built. The design is
   *   the app's and the scene does not change it: it names the failed part as before, and the same name handed in
   *   again builds nothing anew. Whether the app keeps the name or goes back is the app's to say.
   * - 'let go': the scene dropped the part for another before it came; what comes of it later is told to nobody.
   *
   * The limit today: a room is told 'failed' only if its ready() rejects. The living room's ready() resolves whether
   * its light sheets came or failed (src/world/rooms/living.ts), so a living room whose sheets failed is told
   * 'there' until the room part says otherwise (row 78). And by row 71's rule a part whose load has already failed
   * when it is given back was never a load, so nothing is told of it; `ready` still says why. A failure that comes
   * after the part was given back is told, a start and 'failed', even when it comes before one step has run: the
   * app must never say of it that it is there.
   */
  end: 'there' | 'failed' | 'let go' | null;
}

export interface AppScene extends FrameSource {
  counts: { triangles: number };
  /** The parts of this scene that are stand-ins, by name. */
  standIns: readonly string[];
  /** Camera for stills. Null follows the scene's own camera. */
  fixedCamera: StillCamera | null;
  /** The design the scene shows. Scenes that are not built from a design leave it out. */
  readonly design?: Design;
  /** Shows a design. Scenes that are not built from a design leave it out. */
  setDesign?(design: Design): void;
  /** The view the scene shows. Scenes that are not built from a design leave it out. */
  readonly view?: View;
  /** Shows a view: the tree's turn, the camera, lights out. Scenes that are not built from a design leave it out. */
  setView?(view: View): void;
  /** The window the scene frames its tree for; null is the first view's frame. Scenes that are not built from a design leave it out. */
  readonly window?: WindowSize | null;
  /** Frames the tree for a window by the framing rule for each layout (src/scenes/framing.ts), or for the first view with null. */
  setWindow?(size: WindowSize | null): void;
  /** The part of the window the interface has said is free, as shares of the window; null while the scene works it out from the window. */
  readonly free?: { left: number; top: number; right: number; bottom: number; between?: readonly [number, number] } | null;
  /**
   * Frames the tree in the part of the window the interface leaves free just now (the sheet lowered to its handle),
   * gliding there from `at` on the app clock; null goes back to the part worked out from the window. Needs a window.
   */
  setFree?(free: { left: number; top: number; right: number; bottom: number; between?: readonly [number, number] } | null, at?: number): void;
  /** The box of the whole tree in the window as the camera sees it now, in CSS pixels of the window; null without a window. */
  treeBox?(): { left: number; top: number; right: number; bottom: number } | null;
  /**
   * Whether a point of the window, in CSS pixels, lies over the fir as it is drawn now (its crown, leader and trunk;
   * a gap between two boughs counts): the outline, where treeBox is the box round the whole tree. Null without a window.
   * With `reach`, in CSS pixels: whether the fir lies within that far of the point; left out or 0, as without it.
   */
  firAt?(at: { x: number; y: number }, reach?: number): boolean | null;
  /**
   * Where a height on the trunk line (metres above the floor) is drawn for a stance that need not be the one shown:
   * the y in the window, in CSS pixels from its top. Sums only; it draws and changes nothing. Null without a frame.
   */
  lineAt?(stance: Pick<View, 'tilt' | 'closer'>, height: number): number | null;
  /** The rectangle of photo mode's guide the tree is framed for, in CSS pixels of the window; null outside photo mode. */
  readonly photoFrame?: { x: number; y: number; width: number; height: number; standing?: { width: number; height: number } } | null;
  /**
   * Frames the tree for a rectangle inside the window with no panel and no sheet over the picture (photo mode), by
   * `framePhoto` in src/scenes/framing.ts; null goes back to the framing rule of the layout. Needs a window (`setWindow`).
   */
  setPhotoFrame?(rect: { x: number; y: number; width: number; height: number; standing?: { width: number; height: number } } | null): void;
  /** What the scene draws at its time: a design whole, or the parts of a change in play. */
  readonly moment?: Moment;
  /** The lamp setting the room is drawn at, from 0 to 100: on its way while the lamps fade. */
  readonly lamps?: number;
  /** A change of design played by the transition rules, with what caused it and when it was asked for on the app clock. */
  play?(design: Design, cause: ChangeCause, at?: number): void;
  /** A view handed in with its time on the app clock: the room lamps fade when it switches the lights out or on. */
  playView?(view: View, at?: number): void;
  /** Reduced motion on or off. Whatever plays ends at once. */
  setReduced?(reduced: boolean): void;
  /** The quality level the scene draws at (src/scenes/levels.ts). Left out: the scene knows no levels. */
  readonly level?: LevelName;
  /** The detail the tree was last told (0 to 1); null before any tree was told. Left out: the scene has no such tree. */
  readonly treeDetail?: number | null;
  /** What the real ornaments drew in the last frame, by level, with the draws of their pictures of the room; null while the stand-ins hang. */
  readonly ornaments?: BallStats | null;
  /** Row 111: what became of the scene's wait for the real balls: whether the balls ended it or its own end did (src/scenes/blockout.ts); null where no real ball hangs. Left out: the scene has no such wait. */
  readonly ballsWait?: { over: 'balls' | 'end' | null; moments: number } | null;
  /** Row 99: what the door for one ornament alone answered to the words it was last given (src/world/ornaments/door.ts). Left out: the scene is no such door. */
  readonly door?: DoorAnswer;
  /** Row 99: new words for the door in the page that stands, as the search of an address; its answer. */
  setDoor?(search: string): DoorAnswer;
  /** True while a film frame or a still is drawn, false for the live app's own frames: a part that spreads work over live frames does it whole (src/world/ornaments/balls.ts). */
  setWhole?(on: boolean): void;
  /**
   * Row 92: true from the start of a capture of the maker's (a still, a loop frame) to its end; the visitor's photo
   * is not one. A scene whose room has two sets of materials tells the room high for it, and its `ready` then waits
   * for the room's swap. Left out: nothing to tell.
   */
  setCapture?(on: boolean): void;
  /**
   * Row 39: the wait for the light of the room the scene holds now, or null when there is nothing to wait for (the
   * room has no such call, or its light is there). A room built later is asked again, so a caller asks until null.
   */
  ready?(): Promise<void> | null;
  /**
   * Row 71: the app hands the scene this call, and the scene tells it of each load: once when it starts, again as it
   * moves on when the part can say how far it is, and once when it ends (`SceneLoad`). A load is what is still on
   * its way one step after it was asked for, and its start is told then: a part that is there when it is given back
   * loads nothing, and nothing is told of it. A load on its way when the call is handed in is told at once, so no end
   * comes without its start. Null or left unset: nothing is told. The
   * scene calls it in its own turn (a start, while it builds what it draws): it must not throw.
   */
  loads?: ((load: SceneLoad) => void) | null;
  /**
   * Sets the quality level. A scene sheds only what `levelAsk` names (detail far from the camera, reflections, glow):
   * never the design, an ornament, a light or what a share link shows.
   */
  setLevel?(level: LevelName): void;
  /**
   * Where hang point `at` is in the window, in CSS pixels, with the radius its ornament is drawn at; null when it is
   * on the far side of the tree, outside the window, or no window is set (src/scenes/pointing.ts). Row 168: asked with
   * the ball that `would` hang, a free point answers where that ball would hang and how wide (row 167, placeOf).
   */
  place?(at: number, would?: WouldHang): { x: number; y: number; r: number } | null;
  /**
   * Row 169: where the ornament of hang point `at` is DRAWN in the window, with the radius it is drawn at; null as
   * `place` is. A real ball hangs higher than the number `place` answers, by a lift of its own; this is the place of
   * the ball one sees (placeDrawn, src/scenes/pointing.ts). The ball that `would` hang names its design and finish,
   * which tell a real ball from a stand-in. Wherever nothing is drawn real it is `place`'s answer.
   */
  placeDrawn?(at: number, would?: WouldHang): { x: number; y: number; r: number } | null;
  /**
   * Row 173: true where the free hang point `at` lies outside the part of the window the interface leaves free
   * (outsideFree, src/scenes/pointing.ts): with no ball named, the point's own place, as the pick asks; with the ball
   * that `would` hang, that ball's drawn middle, as the tap asks. False on a taken point, and where no box is told.
   * The keys' marker leaves such a place out, and the keys' hang passes it over (placeOrnament's `out`).
   */
  outside?(at: number, would?: WouldHang): boolean;
  /** The hang point under a point of the window, in CSS pixels, or null when the point is not on the tree (src/scenes/pointing.ts). */
  pick?(x: number, y: number): number | null;
  /**
   * Row 72: where each hang point of the tree that stands sits on it, in the order of `at`: its height as a share of
   * the tree and its bearing round the trunk in the degrees of `view.turn` (src/scenes/pointing.ts, `HangSeat`). The
   * tree's own numbers: no window is needed and no view changes them. A list the caller must not change.
   */
  seats?(): readonly { height: number; bearing: number }[];
  /**
   * The film's driver: while it is set and no still's camera is, the scene draws the film at its time. A driver that
   * answers null for a time (the film held on the live page, at its end) leaves that frame to the scene's own picture.
   * Scenes that cannot draw the film leave it out.
   */
  film?: FilmDriver | HeldFilm | null;
  /** The film frame drawn last, or null when the scene drew its own picture. */
  readonly filmFrame?: FilmFrame | null;
  dispose(): void;
}
