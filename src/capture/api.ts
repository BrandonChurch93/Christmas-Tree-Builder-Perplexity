// The frame interface: one object on window, __CTB (kit/05-ARCHITECTURE.md, The frame interface).
// Every helper command and the final render drive the app through it, in capture mode.
import * as THREE from 'three';
import type { Config, FormatName, LevelName, TierName } from '../core/config';
import { lookSettings } from '../core/lookSettings';
import { realRoomOn } from '../world/rooms/roomSettings';
import { DOOR_WORDS, type DoorAnswer } from '../world/ornaments/door';
import { realOrnamentsOn } from '../world/ornaments/ornamentSettings';
import { realTrimOn } from '../world/trim/trimSettings';
import { LEVEL_ORDER, levelAsk, type LevelAsk } from '../scenes/levels';
import type { FrameStats, Renderer } from '../core/renderer';
import type { AppScene } from '../scenes/scene';
import { repairDesign, type Design } from '../app/design';
import { repairView, sameView, type View } from '../app/view';
import { editDesign, type Edit } from '../scenes/edits';
import { placeMarks, type PlaceMarks } from '../scenes/fingerprint';
import { settleDesign } from '../scenes/placing';
import { momentReport, type MomentReport } from '../scenes/playing';
import { themeDesign } from '../scenes/themes';
import { aroundFor, hangLookup, treeOf } from '../scenes/trees';
import shotsFile from '../../cut/shots.json';
import type { ShotsFile } from '../film/cut';
import { buildTimeline, filmOutline, momentAt, shotAtFrame } from '../film/timeline';
import { filmSamples } from '../film/looks';
import { cameraLensPoints } from '../film/cameras';
import { LENS_TAPS, filmLensFromAddress, setFilmBlur } from '../film/lens';
import { filmRun, runFrame, type FilmRun } from '../film/play';
import { createFilmDriver, shownDesign, type FilmFrame } from '../scenes/filmDriver';
import type { InterfaceState } from '../film/interfaceCues';
import { loopFrame, loopOf } from '../film/loop';
import { repairFree } from '../scenes/framing';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['frame-interface'] as const;

export interface StillSpec {
  /** Samples come from this tier unless `samples` is given. Default: final. */
  tier?: TierName;
  samples?: number;
  /** Scene time in seconds. Default 0. */
  time?: number;
  /** Seeds the grain. Default 0. */
  frameIndex?: number;
  /** A fixed camera. Omitted: the scene's own camera at that time. */
  camera?: { position: [number, number, number]; target: [number, number, number]; fov?: number; aperture?: number; focus?: number };
}

export interface DrawResult extends FrameStats {
  /** Time the draw took here, in milliseconds. A measurement only; it never reaches a pixel. */
  ms: number;
  /** A hash of the drawn pixels, for repeatability checks. */
  hash: string;
}

/**
 * What `setFilmInterface` takes: a function that sets the interface to the state of one film frame. `ui` is null in a
 * clean frame, and the function then hides the interface's root; `design` is the design as the frame shows it, what
 * hangs and shines at that frame and not the whole design the shot is going toward (`shownDesign`).
 */
export type FilmInterface = (frame: { ui: InterfaceState | null; design: Design | null; seconds: number }) => void | Promise<void>;

/** A run of the film on the live page (`playFilm`): the frame shown last, its shot's code, the run's first and last frame. */
export interface FilmPlaying {
  frame: number;
  shot: string;
  from: number;
  to: number;
}

export interface CtbApi {
  ready: Promise<void>;
  info(): Record<string, unknown>;
  setFormat(format: FormatName | { width: number; height: number }): { width: number; height: number };
  setDiagnostic(view: 'final' | 'scene' | 'glow'): void;
  setDesign(design: unknown): void;
  /** Shows one of the catalogue's themes, dressed by the fill rule. An id the catalogue does not list shows the default theme. */
  setTheme(id: string): void;
  /** Shows a view: the tree's turn, the camera's tilt and closeness, the open step, the selection, lights out, photo mode. Bad input is repaired, never refused. */
  setView(view: unknown): void;
  /**
   * Frames the tree for a window of a size in CSS pixels, by the framing rule for each layout (src/scenes/framing.ts):
   * right of the panel, or between the pills and the sheet. Null, or anything that is not two numbers of 1 or more,
   * frames it for the first view, which is what a still and the film start from.
   */
  setWindow(size: unknown): void;
  /**
   * The part of the window the interface leaves to the tree just now, as shares of the window from its top left:
   * `{ left, top, right, bottom, between? }`, the `FreeArea` of src/ui/layout.ts. With the sheet lowered to its handle
   * the bottom is the handle's top. The frame glides there (src/scenes/framing.ts, FREE_GLIDE_SECONDS) from `at` in
   * seconds on the app clock (left out: the time of the frame drawn last), and at once under reduced motion. Null, or
   * anything that is not such a part, goes back to the part worked out from the window, the same way. Needs
   * `setWindow`. Hands back the free area the scene now holds, or null.
   */
  setFree(free: unknown, at?: number): { left: number; top: number; right: number; bottom: number; between?: readonly [number, number] } | null;
  /**
   * The box of the whole tree as the camera sees it in the frame drawn last, in CSS pixels of the canvas from its left
   * and its top: `{ left, top, right, bottom }` round the tip of the topper, the crown, the base and the gifts, whatever
   * the tree's turn. It may reach past the canvas where the tree does. Null without `setWindow` and for a scene with no tree.
   */
  treeBox(): { left: number; top: number; right: number; bottom: number } | null;
  /**
   * Sets the quality level ('high', 'medium' or 'low') and hands back what it asks (src/scenes/levels.ts). The scene
   * sheds what it can; the page sizes its canvas by `pixelRatioMax`. The design and the share link never change.
   */
  setLevel(level: unknown): LevelAsk;
  /**
   * Photo mode's framing: the tree framed for a rectangle inside the window, in CSS pixels from its top left, with no
   * panel and no sheet over the picture (src/scenes/framing.ts, `framePhoto`; the rectangle is `photoGuide`'s). Null,
   * or anything that is not four numbers, goes back to the layout's own framing. Needs `setWindow` first.
   */
  setPhotoFrame(rect: unknown): void;
  /**
   * The picture Save image saves: the guide alone, at the frame's own size in pixels (a format of the config by name,
   * or a size), at a time on the app clock. `png` is the picture as a data address. What the page shows is put back.
   */
  photo(format: FormatName | { width: number; height: number }, tier?: TierName, time?: number): Promise<DrawResult & { width: number; height: number; png: string }>;
  /**
   * A change of design that is played, where `setDesign` switches at once: the design is repaired and settled as
   * `setDesign` does it, then handed to the scene with what caused it ('theme', or 'edit' for anything else) and when it
   * was asked for, in seconds on the app clock (left out: the time of the frame drawn last). A frame drawn after it
   * shows the moment of the change at that frame's time. Changes are handed in in order of time.
   */
  play(design: unknown, cause?: string, at?: number): void;
  /** A theme that is played, where `setTheme` switches at once. */
  playTheme(id: string, at?: number): void;
  /**
   * An edit as a control of the app makes it (src/scenes/edits.ts), played: the fields handed in are laid over the
   * design the scene shows or is on its way to, and its ornaments are hung by the rule. On another tree (species,
   * height or both) each goes to where it hung, where `play` reads a whole design's hang points as the new tree's.
   * Reports what became of the ornaments; null when nothing was played (no design to edit, or no fields handed in).
   */
  playEdit(edit: unknown, at?: number): { moved: number; shrunk: number; left: number } | null;
  /** A view that is played, where `setView` switches at once: the room lamps fade when it switches the lights out or on. */
  playView(view: unknown, at?: number): void;
  /** Reduced motion on or off: with it every played change is one cross-fade. Whatever plays ends at once. */
  setReduced(reduced: boolean): void;
  /** What the scene draws at the time of the frame drawn last, in a plain shape, with the lamp setting. Null for a scene that is not built from a design. */
  moment(): (MomentReport & { lamps: number | null }) | null;
  /**
   * Row 99: new words for the door for one ornament alone, in the page that stands (no load of a page for each
   * picture). The words as the search of an address ('?finish=Mirror&colour=Red') or as a record of them; a word
   * left out of a record is a word left out. The answer is the door's own, and `info().door` holds it after: what
   * it drew, or the word it refuses and why. On a scene that is no such door it throws.
   */
  door(words: string | Record<string, unknown>): DoorAnswer;
  still(spec?: StillSpec): Promise<DrawResult>;
  /**
   * One frame as the live app draws it: one sample, and a part that spreads its work over frames does one frame's
   * share (where `still` does it whole). For counting what a live frame costs; the camera as `still` takes it.
   */
  live(spec?: StillSpec): Promise<DrawResult>;
  /**
   * One frame of the film. `interface` says whether the interface is shown over it (see `setFilmInterface`).
   * `samples`, for a proof: a count of samples larger than the tier's and the film's own for that frame (S06's
   * proofs are drawn at 16, the lead's ruling of 2:39 AM MT, Dec 13). It never lowers what the frame is drawn with.
   */
  frame(index: number, tier?: TierName, samples?: number): Promise<DrawResult & { interface: boolean }>;
  /**
   * One frame of the card's loop (src/film/loop.ts): the design shown, its tree turned as the loop turns it, before
   * the loop's still camera. Any whole number wraps round: frame `frames` is frame 0 again.
   */
  loop(index: number, tier?: TierName): Promise<DrawResult & { frame: number; turn: number }>;
  /**
   * Hands in the function that shows the interface in the film's interface shots, or null to take it away. `frame`
   * calls it after the picture is drawn and awaits it; a frame whose result says `interface: true` is taken as a
   * picture of the page (the canvas with the interface over it), any other from the canvas.
   */
  setFilmInterface(show: FilmInterface | null): void;
  film(): Record<string, unknown>;
  /**
   * Holds the page on the film (kit/REQUESTS.md, row 26). With a frame from 0 to the film's last, the page's own loop
   * draws the film from that frame on with the film's cameras, one frame each 1/fps of a second by the page's clock
   * from the first frame the loop draws after the call: to the last frame of that shot, or with 'film' to the last
   * frame of the film. The frame shown is counted from the clock each time, so it never drifts, and a clock that
   * leapt ahead (a tab left and come back to) shows the frame of its new time or ends the run. A second call while
   * one runs replaces it. `null` ends it; so does reaching the end, and so does a still, a photo, a loop frame or a
   * film frame asked for meanwhile. Ended, the visitor has the tree, room, lights, camera and photo frame back as
   * they were: the film never touches the design, the window, the free area or the guide, and the view of before the
   * run is shown again. While it runs a view handed in (`setView`, `playView`) is not taken, since the picture is
   * the film's; a design handed in is kept and shows when the run ends.
   * Hands back what `filmPlaying` does. Throws for a frame outside the film and for a scene that cannot draw it.
   */
  playFilm(frame: number | null, upTo?: 'shot' | 'film'): FilmPlaying | null;
  /** The run of `playFilm` in play: the frame shown last, the shot it belongs to, the run's first and last frame. Null when none plays. */
  filmPlaying(): FilmPlaying | null;
  /** Marks of everything that decides a place (trees, strands, themes, moves, the exact maths), for comparing one machine with another. */
  places(): PlaceMarks;
  filmState(frame: number): Record<string, unknown>;
  /** Where hang point `at` is in the window the scene frames for, in CSS pixels, with its ornament's radius; null when it cannot be shown. */
  place(at: number): { x: number; y: number; r: number } | null;
  /** The hang point under a point of that window, in CSS pixels, or null when the point is not on the tree. */
  pick(x: number, y: number): number | null;
  /** The canvas as a PNG data address. */
  png(): string;
}

declare global {
  interface Window {
    __CTB: CtbApi;
  }
}

export interface ApiParts {
  config: Config;
  canvas: HTMLCanvasElement;
  renderer: Renderer;
  scene: AppScene;
  mode: string;
  level: string;
  /** The search of the page's address, for the film's rate (filmRateFromAddress). Left out: the page's own, or none where there is no page. */
  search?: string;
}

/**
 * The rate the film's frames are drawn at, from the page's address (decision (772), point 3, of Dec 16). The film
 * is a function of time on a grid of `film.fps` frames a second, and that grid does not move. `fps=60`, on a grid
 * of 30, asks two frames to each frame of the grid: `step` 2. Frame n is then drawn at n / 60 seconds, with the
 * film's shutter angle at that rate, and every rule that goes by a frame of the grid reads frame floor(n / 2).
 * `shutter=<degrees>` beside it, for a proof: the shutter angle at the drawn rate in place of the film's own, over
 * 0 and to 360 (twice the film's angle at twice its rate is the film's own shutter time). No `fps`, the grid's own
 * rate, or any rate that is no whole multiple of the grid's from 2 up: step 1 and no shutter of its own, which is
 * the film as it always was; `shutter` alone is not read.
 */
export function filmRateFromAddress(search: string, gridFps: number): { step: number; shutterDegrees: number | null } {
  const words = new URLSearchParams(search);
  const fps = Number(words.get('fps') ?? '');
  const step = Number.isFinite(fps) && fps > gridFps ? fps / gridFps : 1;
  if (!Number.isInteger(step) || step < 2) return { step: 1, shutterDegrees: null };
  const degrees = Number(words.get('shutter') ?? '');
  return { step, shutterDegrees: words.get('shutter') !== null && Number.isFinite(degrees) && degrees > 0 && degrees <= 360 ? degrees : null };
}

function pixelHash(gl: THREE.WebGLRenderer): string {
  const ctx = gl.getContext();
  const w = ctx.drawingBufferWidth;
  const h = ctx.drawingBufferHeight;
  const px = new Uint8Array(w * h * 4);
  gl.setRenderTarget(null);
  ctx.readPixels(0, 0, w, h, ctx.RGBA, ctx.UNSIGNED_BYTE, px);
  let a = 0x811c9dc5;
  let b = 0x01234567;
  for (let i = 0; i < px.length; i++) {
    a = Math.imul(a ^ px[i]!, 0x01000193);
    b = (Math.imul(b, 31) + px[i]! + (i & 0xff)) | 0;
  }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}

export function installApi(parts: ApiParts): CtbApi {
  const { config, canvas, renderer, scene, mode, level } = parts;
  const film = config.film;
  // The rate the film's frames are drawn at: the grid's own, or under the address's word a whole multiple of it.
  const rate = filmRateFromAddress(parts.search ?? (typeof location === 'undefined' ? '' : location.search), film.fps);
  // The film's lens by the address (filmLensFromAddress): `blur` puts one bound over every shot's opening in place of
  // the shot's own in the cut, and `taps` beside it names the most lens points of a frame. No word: each shot's own
  // bound and LENS_TAPS (decisions (784) point 3 and (787) point 4).
  const lens = filmLensFromAddress(parts.search ?? (typeof location === 'undefined' ? '' : location.search));
  setFilmBlur(lens.blur);
  // The cut, on the grid. A cut that does not fit the film fails here, at startup, not in a render.
  const timeline = buildTimeline(shotsFile as unknown as ShotsFile, config);
  // The film on the scene, for a scene that can draw it (the blockout). The test scene keeps its own move.
  const driver = 'film' in scene ? createFilmDriver(config, timeline) : null;
  let formatName: string = 'preview';
  // The window an interface frame of the film set on the scene, with what it was before; null when none is set.
  let filmWindow: { before: { width: number; height: number } | null } | null = null;
  const endFilmWindow = (): void => {
    if (!filmWindow) return;
    scene.setWindow?.(filmWindow.before);
    filmWindow = null;
  };
  // The picture's size in CSS pixels: the canvas as the page lays it out, or the drawn size where there is no layout.
  const pictureSize = (): { width: number; height: number } => {
    const px = (v: unknown): number => (typeof v === 'string' ? parseFloat(v) : NaN);
    const w = canvas.clientWidth || px(canvas.style?.width);
    const h = canvas.clientHeight || px(canvas.style?.height);
    return w >= 1 && h >= 1 ? { width: w, height: h } : { width: renderer.size.width, height: renderer.size.height };
  };
  let design: unknown = null;
  let view: unknown = null;

  // A selection stays only while the design on the tree carries that ornament, so the view is repaired again after a new design.
  const reView = (d: Design): void => {
    if (scene.setView && scene.view) scene.setView(repairView(scene.view, config.catalogue, d));
  };

  // As `setDesign` and `play` both hand a design on: repaired first (bad input is never refused), then its ornaments
  // passed through the placing rule on the design's own tree and what stands round it, so none can touch another or
  // hang in the way of the wire, the trunk, the base, the gifts or the garland.
  const settled = (d: unknown): Design => {
    const cat = config.catalogue;
    const read = repairDesign(d, cat, config.defaults, hangLookup(config.seed));
    return settleDesign(read, treeOf(read.species, read.heightFt, config.seed), aroundFor(read, config.seed), cat).design;
  };
  // A time on the app clock as it was handed in; anything that is no number leaves it to the scene's own time.
  const clock = (at: unknown): number | undefined => (typeof at === 'number' && Number.isFinite(at) ? at : undefined);
  // After a played design the view is repaired again too, without ending a lamp fade: it is handed on only when the
  // repair changed it (a selection whose ornament went), and then as a played view.
  const rePlayView = (d: Design, at: number | undefined): void => {
    if (!scene.view) return;
    const next = repairView(scene.view, config.catalogue, d);
    if (sameView(next, scene.view)) return;
    if (scene.playView) scene.playView(next, at);
    else scene.setView?.(next);
  };
  const playDesign = (next: Design, cause: 'theme' | 'edit', at: number | undefined): void => {
    if (scene.play) {
      scene.play(next, cause, at);
      rePlayView(next, at);
    } else if (scene.setDesign) {
      scene.setDesign(next);
      reView(next);
    }
    design = next;
  };

  const draw = (time: number, shutter: number, samples: number, frameIndex: number): DrawResult => {
    const t0 = performance.now();
    // A film frame or a still: a part that spreads work over the live app's frames does it whole here.
    scene.setWhole?.(true);
    scene.scene.userData.frameKept = true; // The one line lent to the look (decision (747), point 2): this frame is a kept one; the fir's word needlesfar reads the mark and takes it off.
    try {
      const stats = renderer.render(scene, { time, shutter, samples, frameIndex });
      renderer.finish();
      const ms = performance.now() - t0;
      return { ...stats, ms, hash: pixelHash(renderer.gl) };
    } finally {
      scene.setWhole?.(false);
    }
  };

  // Row 39: waits for the light of the room the scene holds, and of any room it builds while it waits. A scene without
  // the call, and a room without it, is not waited for: the loop ends at once and nothing is loaded.
  const roomLight = async (): Promise<void> => {
    for (let wait = scene.ready?.() ?? null; wait; wait = scene.ready?.() ?? null) await wait;
  };
  // The same, or null where there is nothing to wait for now: a call that draws then draws in its own turn, as before.
  const lightWait = (): Promise<void> | null => (scene.ready?.() ? roomLight() : null);
  // Row 92: a still and a loop frame, the maker's captures, are drawn with the room's full set at any level
  // (kit/06-ASSETS.md: a full set for film and High). The scene is told before the wait is asked, so the wait is for
  // the room's swap, and told again when the capture is over, drawn or thrown. A film frame needs no telling: the
  // scene tells its room high while it draws the film. Captures asked together are counted.
  // The photo is left out and must stay out (the lead's ruling of Dec 12, 10:05 PM MT): Save image is the visitor's
  // page at the visitor's level, so at Medium and Low it is drawn with the lighter set and no full set is read on a tap.
  let captures = 0;
  const captured = <A extends unknown[], R>(body: (...args: A) => Promise<R>) => async (...args: A): Promise<R> => {
    captures += 1;
    scene.setCapture?.(true);
    try {
      return await body(...args);
    } finally {
      captures -= 1;
      if (captures === 0) scene.setCapture?.(false);
    }
  };

  let levelNow: LevelName = (LEVEL_ORDER as readonly string[]).includes(level) ? (level as LevelName) : 'high';
  // The function that shows the interface over a film frame; null until the page's interface hands one in.
  let showInterface: FilmInterface | null = null;
  // The film held on the page's own loop (`playFilm`): the run, the second on the page's clock its first frame was
  // drawn at (null until the loop draws one), the frame shown last, and the visitor's view of before it.
  let held: { run: FilmRun; started: number | null; frame: number; view: View | null } | null = null;
  // Ends the run and gives the visitor's view back. The design, the window, the free area and the guide were never touched.
  const endHeld = (): void => {
    if (!held) return;
    const was = held;
    held = null;
    if (scene.film === heldFilm) scene.film = null;
    if (was.view && scene.setView) scene.setView(repairView(was.view, config.catalogue, scene.design));
  };
  // What the scene asks for each frame while a run is held: the film's frame for the clock, or null at its end, when
  // the scene draws the visitor's own picture again in that same frame.
  const heldFilm = (seconds: number): FilmFrame | null => {
    if (!held || !driver) return null;
    if (held.started === null) held.started = seconds;
    const frame = runFrame(held.run, held.started, seconds, film.fps);
    if (frame === null) {
      endHeld();
      return null;
    }
    held.frame = frame;
    return driver(frame / film.fps);
  };
  const playingNow = (): FilmPlaying | null => (held ? { frame: held.frame, shot: shotAtFrame(timeline, held.frame).code, from: held.run.from, to: held.run.to } : null);

  const api: CtbApi = {
    // The scene is ready when the light of its first room is there (row 39); at once for a room that has none to load.
    ready: lightWait() ?? Promise.resolve(),
    info() {
      const ctx = renderer.gl.getContext() as WebGL2RenderingContext;
      return {
        name: config.name,
        mode,
        // The quality level: the scene's own once it has been set, the one the page started with before that.
        level: scene.level ?? levelNow,
        levelAsk: levelAsk(config.levels, scene.level ?? levelNow),
        // The detail the tree itself was last told (row 34): null where the scene has no tree that takes one.
        treeDetail: scene.treeDetail ?? null,
        ornaments: scene.ornaments ?? null,
        // Row 111: whether the wait for the real balls was ended by the balls or by its own end; null with no real ball.
        ballsWait: scene.ballsWait ?? null,
        // Row 99: the door's answer to its last words; null on a scene that is no such door.
        door: scene.door ?? null,
        format: formatName,
        // Whether a function that shows the interface over the film's interface frames is set (`setFilmInterface`).
        filmInterface: showInterface !== null,
        size: renderer.size,
        // The rate the film's frames are drawn at and how many `frame` takes; under fps=60 twice the grid's (filmRateFromAddress).
        fps: film.fps * rate.step,
        frames: film.frames * rate.step,
        ...(lens.blur !== null ? { lens: { blur: lens.blur, taps: lens.taps } } : {}),
        tiers: config.tiers,
        seed: config.seed,
        three: THREE.REVISION,
        graphics: renderer.graphics,
        software: renderer.software,
        smoothOne: renderer.smoothOne,
        maxTextureSize: ctx.getParameter(ctx.MAX_TEXTURE_SIZE),
        max3dTextureSize: ctx.getParameter(ctx.MAX_3D_TEXTURE_SIZE),
        maxSamples: ctx.getParameter(ctx.MAX_SAMPLES),
        halfFloatTargets: !!ctx.getExtension('EXT_color_buffer_half_float') || !!ctx.getExtension('EXT_color_buffer_float'),
        floatTargets: !!ctx.getExtension('EXT_color_buffer_float'),
        standins: scene.standIns,
        counts: scene.counts,
        look: renderer.look,
        // The look switch (?look=fraser, ?look=room, a comma list; src/core/lookSettings.ts): the real parts that
        // are on, each by its name in the address, and the digest of the shade the real tree hands out, which
        // determinism holds against Node's. The room is on while the real room is drawn in place of the stand-in
        // (src/world/rooms/roomSettings.ts). Row 143: the real lights (?look=lights) and the real trimmings
        // (?look=trim, src/world/trim/trimSettings.ts) are told beside them, so that a measure can name every real
        // unit that was on. A PLACE KEPT: the digest is null until the look builder's function from src/world/tree
        // is on main (row 24 of kit/REQUESTS.md).
        lookSwitch: { fraser: lookSettings.fraser.real, room: realRoomOn(), ornaments: realOrnamentsOn(), lights: lookSettings.lights.real, trim: realTrimOn(), shade: null as string | null },
        // What the scene shows, from the first frame on: a scene built from a design opens on one before any is set.
        design: scene.design ?? design,
        // The view the scene shows, repaired; a scene that is not built from a design only keeps what it was given.
        view: scene.view ?? view,
        // The window the scene frames its tree for, in CSS pixels; null is the first view's frame.
        window: scene.window ?? null,
        // The part of the window the interface has said is free, as shares of it; null while the scene works it out from the window.
        free: scene.free ?? null,
        // The room lamps as the scene draws them now, from 0 (out) to 1 (full): the setting of the design, or on its
        // way to or from 0 while they fade after the Lights out switch. Null for a scene without lamps.
        lampLevel: scene.lamps === undefined ? null : Math.min(1, Math.max(0, scene.lamps / 100)),
      };
    },
    door(words) {
      if (!scene.setDoor) throw new Error('this scene is not the door for one ornament (?scene=study&study=one)');
      if (typeof words === 'string') return scene.setDoor(words);
      const search = new URLSearchParams();
      for (const word of DOOR_WORDS) if (typeof words?.[word] === 'string') search.set(word, words[word] as string);
      return scene.setDoor(`?${search.toString()}`);
    },
    setFormat(format) {
      const size = typeof format === 'string' ? config.formats[format] : format;
      if (!size) throw new Error(`unknown format: ${String(format)}`);
      formatName = typeof format === 'string' ? format : `${size.width}x${size.height}`;
      renderer.setSize(size.width, size.height);
      // The canvas covers its own pixels one for one in the window: where the window's pixel ratio is not 1 (the film's
      // page is laid out at one size for every format), its size in CSS pixels is its pixels over that ratio.
      const ratio = window.devicePixelRatio || 1;
      canvas.style.width = `${size.width / ratio}px`;
      canvas.style.height = `${size.height / ratio}px`;
      return { width: size.width, height: size.height };
    },
    setDiagnostic(v) {
      renderer.view = v === 'scene' ? 1 : v === 'glow' ? 2 : 0;
    },
    setDesign(d) {
      // A scene built from a design shows it, repaired and settled. The test scene only keeps it.
      if (scene.setDesign) {
        const fixed = settled(d);
        scene.setDesign(fixed);
        reView(fixed);
        design = fixed;
      } else design = d;
    },
    setTheme(id) {
      const themed = themeDesign(id, config.catalogue, config.defaults, config.seed);
      if (scene.setDesign) {
        scene.setDesign(themed);
        reView(themed);
      }
      design = themed;
    },
    setView(v) {
      // While the film is held on the page the picture is the film's: a view handed in is not taken.
      if (held) return;
      // A scene built from a design shows the view, repaired against the design it shows, so a selection can only
      // name an ornament that is on the tree. The test scene only keeps it.
      if (scene.setView) {
        const shown = repairView(v, config.catalogue, scene.design);
        scene.setView(shown);
        view = shown;
      } else view = v;
    },
    play(d, cause, at) {
      // A scene that is not built from a design only keeps what it is given, as `setDesign` does.
      if (scene.setDesign) playDesign(settled(d), cause === 'theme' ? 'theme' : 'edit', clock(at));
      else design = d;
    },
    playTheme(id, at) {
      playDesign(themeDesign(id, config.catalogue, config.defaults, config.seed), 'theme', clock(at));
    },
    playEdit(e, at) {
      const now = scene.design;
      if (!scene.setDesign || !now || !e || typeof e !== 'object' || Array.isArray(e)) return null;
      const { design: next, ...counts } = editDesign(now, e as Edit, config.catalogue, config.defaults, config.seed);
      playDesign(next, 'edit', clock(at));
      return counts;
    },
    playView(v, at) {
      if (held) return;
      if (scene.setView) {
        const shown = repairView(v, config.catalogue, scene.design);
        if (scene.playView) scene.playView(shown, clock(at));
        else scene.setView(shown);
        view = shown;
      } else view = v;
    },
    setWindow(size) {
      endFilmWindow();
      const s = (typeof size === 'object' && size !== null ? size : {}) as { width?: unknown; height?: unknown };
      const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 1;
      scene.setWindow?.(ok(s.width) && ok(s.height) ? { width: s.width, height: s.height } : null);
    },
    setFree(free, at) {
      scene.setFree?.(repairFree(free), clock(at));
      return scene.free ?? null;
    },
    treeBox() {
      return scene.treeBox?.() ?? null;
    },
    setPhotoFrame(rect) {
      const r = (typeof rect === 'object' && rect !== null ? rect : {}) as { x?: unknown; y?: unknown; width?: unknown; height?: unknown };
      const n = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
      scene.setPhotoFrame?.(n(r.x) && n(r.y) && n(r.width) && n(r.height) && r.width >= 1 && r.height >= 1 ? { x: r.x, y: r.y, width: r.width, height: r.height } : null);
    },
    async photo(format, tier = 'look', time = 0) {
      const light = lightWait();
      if (light) await light;
      endHeld();
      endFilmWindow();
      const size = typeof format === 'string' ? config.formats[format] : format;
      if (!size || !(size.width >= 1 && size.height >= 1)) throw new Error(`unknown photo frame: ${String(format)}`);
      if (!scene.setWindow || !scene.setPhotoFrame) throw new Error('this scene cannot frame a photo');
      // The picture is the guide alone, at the frame's own size: the scene is framed for a window that is the frame,
      // which is the camera the guide shows on the screen. The window, the guide and the size are put back after it.
      const before = { size: renderer.size, window: scene.window ?? null, photo: scene.photoFrame ?? null, css: [canvas.style.width, canvas.style.height] as const };
      renderer.setSize(size.width, size.height);
      scene.setWindow({ width: size.width, height: size.height });
      // Seen from the eye of the window the visitor stands in: an upright window's own, where the picture is taken there.
      scene.setPhotoFrame({ x: 0, y: 0, width: size.width, height: size.height, ...(before.window ? { standing: before.window } : {}) });
      scene.fixedCamera = null;
      if (driver) scene.film = null;
      try {
        const out = draw(clock(time) ?? 0, 0, config.tiers[tier].samples, 0);
        return { ...out, width: size.width, height: size.height, png: canvas.toDataURL('image/png') };
      } finally {
        renderer.setSize(before.size.width, before.size.height);
        canvas.style.width = before.css[0];
        canvas.style.height = before.css[1];
        scene.setWindow(before.window);
        scene.setPhotoFrame(before.photo);
      }
    },
    setLevel(l) {
      if (!(LEVEL_ORDER as readonly unknown[]).includes(l)) throw new Error(`unknown level: ${String(l)}`);
      levelNow = l as LevelName;
      scene.setLevel?.(levelNow);
      return levelAsk(config.levels, levelNow);
    },
    setReduced(reduced) {
      scene.setReduced?.(reduced === true);
    },
    moment() {
      return scene.moment ? { ...momentReport(scene.moment), lamps: scene.lamps ?? null } : null;
    },
    async still(spec = {}) {
      const light = lightWait();
      if (light) await light;
      endHeld();
      endFilmWindow();
      const samples = spec.samples ?? config.tiers[spec.tier ?? 'final'].samples;
      const c = spec.camera;
      scene.fixedCamera = c ? { position: c.position, target: c.target, fov: c.fov ?? 32, aperture: c.aperture ?? 0, focus: c.focus } : null;
      // A still shows the app's own picture, not the film.
      if (driver) scene.film = null;
      const out = draw(spec.time ?? 0, 0, samples, spec.frameIndex ?? 0);
      scene.fixedCamera = null;
      return out;
    },
    async live(spec = {}) {
      const light = lightWait();
      if (light) await light;
      endHeld();
      endFilmWindow();
      const c = spec.camera;
      scene.fixedCamera = c ? { position: c.position, target: c.target, fov: c.fov ?? 32, aperture: c.aperture ?? 0, focus: c.focus } : null;
      if (driver) scene.film = null;
      const t0 = performance.now();
      const stats = renderer.render(scene, { time: spec.time ?? 0, shutter: 0, samples: 1, frameIndex: spec.frameIndex ?? 0 });
      renderer.finish();
      const out = { ...stats, ms: performance.now() - t0, hash: pixelHash(renderer.gl) };
      scene.fixedCamera = null;
      return out;
    },
    async frame(index, tier = 'preview', samples) {
      if (samples !== undefined && !(Number.isInteger(samples) && samples >= 1)) throw new Error(`capture: a frame's samples are a whole number from 1 up, not ${samples}`);
      if (!Number.isInteger(index) || index < 0 || index >= film.frames * rate.step) throw new Error(`frame ${index} is outside 0 to ${film.frames * rate.step - 1}`);
      endHeld();
      scene.fixedCamera = null;
      // A frame of the film: the scene draws what the film says of this time, with the camera of its shot.
      if (driver) scene.film = driver;
      // The rate of the address (filmRateFromAddress): at step 1 every line below is the grid's own, as it always
      // was. At step 2 the frame is drawn at its own time with the shutter of its own rate; the frame of the grid
      // it falls in gives the least samples and the interface's state; and its grain is the grid frame's where it
      // opens with that frame, and a seed no frame of the grid has where it lies between two.
      const drawnFps = film.fps * rate.step;
      const grid = Math.floor(index / rate.step);
      const shutter = (rate.shutterDegrees ?? film.shutterDegrees) / 360 / drawnFps;
      const seconds = index / drawnFps;
      const grain = index % rate.step === 0 ? grid : film.frames * (index % rate.step) + grid;
      // Row 39: a frame in a room whose light is still on its way is not drawn before it is there. The scene is set to
      // the frame's time first, which builds the frame's room; a run or a still asked for meanwhile is ended again.
      if (scene.ready) {
        scene.setTime(seconds);
        if (scene.ready()) {
          await roomLight();
          endHeld();
          scene.fixedCamera = null;
          if (driver) scene.film = driver;
        }
      }
      // A frame the film asks more samples for than this tier's own takes them (LEAST_SAMPLES, src/film/looks.ts).
      const gridSeconds = grid / film.fps;
      // A frame of the final tier takes the lens points its focus blur needs, by the camera of its frame of the grid
      // (cameraLensPoints), so that the blur is a blur and not the scene so many times over. Under the address's
      // `blur` every tier of more than one sample does, for a trial at a smaller cost.
      const lensTier = lens.blur !== null ? config.tiers[tier].samples > 1 : tier === 'final';
      const lensPoints = driver && lensTier ? cameraLensPoints(driver(gridSeconds).camera, lens.taps ?? LENS_TAPS) : 0;
      const out = draw(seconds, shutter, Math.max(filmSamples(config.tiers[tier].samples, grid), samples ?? 0, lensPoints), grain);
      // In an interface shot the scene is told the size of the picture in CSS pixels before the interface is drawn, so
      // the interface can ask where an ornament stands in it (`place`). The window of before comes back with the next
      // clean frame, still, loop frame or photo.
      endFilmWindow();
      if (showInterface && driver?.(gridSeconds).ui && scene.setWindow) {
        filmWindow = { before: scene.window ?? null };
        scene.setWindow(pictureSize());
      }
      // The interface of an interface shot is set from the film's own state of this frame, after the picture is drawn
      // and before the frame is handed back, so nothing of it waits on a timer. A clean frame is told so too, with a
      // null, and the function hides the interface then.
      // At a rate over the grid's the interface is the grid frame's own: its state does not move between two frames of the grid.
      const at = driver ? driver(gridSeconds) : null;
      const ui = at?.ui ?? null;
      if (showInterface) await showInterface({ ui, design: at ? shownDesign(at) : scene.design ?? null, seconds: gridSeconds });
      return { ...out, interface: showInterface !== null && ui !== null };
    },
    setFilmInterface(show) {
      if (show !== null && typeof show !== 'function') throw new Error('setFilmInterface takes a function or null');
      showInterface = show;
    },
    async loop(index, tier = 'preview') {
      const light = lightWait();
      if (light) await light;
      endHeld();
      endFilmWindow();
      const loop = loopOf(config);
      if (!loop) throw new Error('no whole number of bars fits the seconds of the card, so there is no loop');
      if (!Number.isInteger(index)) throw new Error(`loop frame ${index} is not a whole number`);
      if (!scene.setView || !scene.view || !scene.design) throw new Error('this scene is not built from a design and cannot draw the loop');
      // The loop is the app's own picture: the tree of the design shown, turned as the loop turns it, before the loop's still camera.
      const at = loopFrame(loop, index, treeOf(scene.design.species, scene.design.heightFt, config.seed).height);
      const before = scene.view;
      scene.setView(repairView({ ...before, turn: at.turn, tilt: 0, closer: 0 }, config.catalogue, scene.design));
      scene.fixedCamera = { position: at.camera.position, target: at.camera.target, fov: at.camera.fov, aperture: 0, focus: at.camera.focus };
      if (driver) scene.film = null;
      // Every frame is drawn at the scene's time 0, so nothing but the turn moves and the last frame meets the first.
      const out = draw(0, 0, config.tiers[tier].samples, at.frame);
      scene.fixedCamera = null;
      scene.setView(before);
      return { ...out, frame: at.frame, turn: at.turn };
    },
    playFilm(frame, upTo) {
      if (frame === null || frame === undefined) {
        endHeld();
        return null;
      }
      if (!driver) throw new Error('this scene cannot draw the film');
      const run = filmRun(timeline, frame, upTo === 'film' ? 'film' : 'shot');
      if (!run) throw new Error(`frame ${String(frame)} is outside 0 to ${film.frames - 1}`);
      endFilmWindow();
      // A second call while one runs replaces it: the view to give back is still the visitor's, of before the first.
      held = { run, started: null, frame: run.from, view: held ? held.view : scene.view ?? null };
      scene.fixedCamera = null;
      scene.film = heldFilm;
      return playingNow();
    },
    filmPlaying() {
      return playingNow();
    },
    film() {
      // Shots, sections and cue frames are the real cut. The camera each shot will use arrives with the blockout.
      // Under the address's rate (fps=60) `fps` and `frames` are what `frame` draws and takes; the shots, the
      // sections and the cue frames stay on the grid, and `grid` says which: frame n of `frame` falls in the grid's
      // frame floor(n / step). With no such word `grid` is left out and every line is the grid's own.
      const outline = filmOutline(timeline);
      const drawn = rate.step > 1 ? { fps: film.fps * rate.step, frames: film.frames * rate.step, grid: { fps: film.fps, frames: film.frames, step: rate.step, shutterDegrees: rate.shutterDegrees ?? film.shutterDegrees } } : {};
      return { ...outline, ...drawn, loop: loopOf(config), cameras: driver ? 'the 21 film cameras, on the stand-in scene' : 'stand-in: the test move, not the 21 film cameras' };
    },
    places() {
      return placeMarks(config.catalogue, config.defaults, config.seed);
    },
    place(at) {
      return scene.place?.(at) ?? null;
    },
    pick(x, y) {
      return scene.pick?.(x, y) ?? null;
    },
    filmState(frame) {
      const moment = momentAt(timeline, frame);
      endHeld();
      scene.fixedCamera = null;
      if (driver) scene.film = driver;
      scene.setTime(frame / film.fps);
      const cam = scene.camera;
      const drawn = driver ? driver(frame / film.fps) : null;
      return {
        frame,
        time: moment.seconds,
        bar: moment.bar,
        beat: moment.beat,
        beatPhase: moment.beatPhase,
        shot: moment.shot.code,
        shotName: moment.shot.name,
        shotKind: moment.shot.kind,
        room: moment.shot.room,
        section: moment.section,
        shotFrame: moment.shotFrame,
        shotProgress: moment.shotProgress,
        lens: moment.shot.lens,
        // Stand-in: the test scene's own move. The film cameras replace it in the blockout.
        camera: { standIn: !drawn, position: cam.position.toArray(), quaternion: cam.quaternion.toArray(), fov: cam.fov, lens: scene.lens(), ...(drawn ? { target: drawn.camera.target } : {}) },
        // What the light cues have done by this frame (src/film/looks.ts); null on a scene that cannot draw the film.
        look: drawn ? drawn.look : null,
        cues: moment.fired.map((f) => ({ at: f.cue.at, frame: f.cue.frame, do: f.cue.do, expect: f.cue.expect, ageFrames: f.ageFrames })),
        nextCue: moment.next ? { at: moment.next.cue.at, frame: moment.next.cue.frame, do: moment.next.cue.do, inFrames: moment.next.inFrames } : null,
        // What the interface shows in an interface shot, read from the cues. The interface itself is not drawn in the film yet.
        interface: drawn ? drawn.ui : null,
      };
    },
    png() {
      return canvas.toDataURL('image/png');
    },
  };
  // Row 92: the maker's two captures that are not film frames tell the scene so, from their call to their end. Not the photo.
  api.still = captured(api.still);
  api.loop = captured(api.loop);
  window.__CTB = api;
  return api;
}
