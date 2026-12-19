// The interface on the page: the panel or the sheet with its eight steps, the pills round the picture, the hint, the
// counts, the selection tag, photo mode, the preloader, the review menu and the question before starting over.
// The markup and the class names are the approved mock's, laid out by ./ui.css; the words are ./copy; what a control
// does is ./actions. The design lives in the store (src/app/history.ts) and the view with the scene: this file draws
// both and hands changes on, and holds nothing of its own but what a visitor is about to hang.
import './ui.css';
import { defaultOrnament, familyOf, type Design } from '../app/design';
import { THEMES_STEP, fitKind } from '../app/release';
import { shareAddress } from '../app/link';
import { CLICK_SLOP, PINCH_DOUBLINGS, keyed, spent } from '../app/gestures';
import type { DesignStore } from '../app/history';
import type { View } from '../app/view';
import type { Config } from '../core/config';
import { pow } from '../core/exact';
import { landingOf } from '../scenes/landing';
import { FREE_RADIUS, outOfFree } from '../scenes/pointing';
import type { Kind } from '../scenes/placing';
import {
  applyHang,
  applyMove,
  applyEdit,
  applyFill,
  applyRemove,
  applyRestyle,
  applyRoom,
  applyStartOver,
  applySurprise,
  applyTheme,
  countsOf,
  hangDrop,
  noStrand,
  noPlaceWords,
  themeOf,
  type Cause,
  type Ctx,
  type Outcome,
  wouldDraw,
} from './actions';
import { copy } from './copy';
import { FRAME_RULE_PICKED, FRAME_RULE_START, SHEET_FRAME, createShutter, crossed, guideOf, insideGuide, frameOnOpen, type CornerMark, type FrameRule } from './photo';
import { icon } from './icons';
import { armedWordAt, barAway, barPress, barRests, type BarDown, firstWords, gesturedBefore, hangNear, hangWhole, hangWord, hintShows, justHung, mayCarry, mouseOver, nameShows, noBranchWords, rememberGesture, staysArmed, teachNext } from './first';
import { LANDSCAPE_MIN_ASPECT, LIST_FIT_PX, familyAlone, freeArea, hintMiddle, layoutLabel, listAtEnd, moreBelow, pickLayout, type FreeArea, type Layout } from './layout';
import { buildStrand, loaderHtml, runOf, type LoadStep } from './loader';
import { amountText, colourName, esc, familyInSight, liveText, brushTakes, panelBall, railHtml, restyles, shownKind, statsHtml, stepHtml, type PanelState } from './steps';
import { amountForBulb, lightStops } from './amount';
import { watchPictures } from './tiles';
import { RAIL_PAD_REM, RAIL_STEP_REM, keepSheet, railAim, railEdges, railPeek, sheetFree, sheetKeptDown, sheetMoved } from './sheet';
import { busyName, busyOf, busySaid, busyStill, withBusy, type Busy, type BusyHeld, type BusyNames, type Share } from './busy';
import { LAND_PROBES, drawnPlace, landAsks, landBall, landKey, landLook, landRing } from './land';
import { boxOf, partOf, startPoint, stepFrom, type Seen, type Way } from './reach';
import { NOTICE_LINK_MS, NOTICE_MS, standThenGo, type NoticeClock } from './notice';
import { ABOVE_GLIDE_MS, CLEAR_REM, footRow, lineOverName, markerPlace, namePlace, teachFoot, wordFits, wordFoot, wordPlace, wordPlaceBare, wordRoomLeft, type Box as ControlBox } from './marker';

// The selection tag sits where the scene says the ornament is in the window, and a click or a drag on the tree asks the
// scene which hang point it met: hang, select, move, copy and remove are wired. Its ring and its buttons are still the
// plain ones of the stand-in.
// The pills and the share link have no stand-in drawn in them; they keep the flag until the finished interface of Phase 4.
export const STAND_IN_FOR = ['ui-pills', 'ui-selection', 'ui-photo-mode', 'ui-share-link'] as const;

export interface UiHost {
  config: Config;
  store: DesignStore;
  /** The view the scene shows, with the stance a gesture aims at. */
  view(): View;
  /** A change of the view, played: the lamps fade when it switches them. */
  changeView(change: Partial<View>): void;
  /** A change of design, played by the scene with what caused it. */
  play(design: Design, cause: Cause): void;
  /** A hand on the interface counts as a hand on the tree: the drift waits. */
  touch(): void;
  /** The picture Save image saves: the guide of the frame alone, at the frame's own size in pixels, as a PNG data address. */
  photo(frame: string): Promise<{ url: string; width: number; height: number }>;
  /** Photo mode's guide, in CSS pixels from the window's top left: the scene frames the tree for it. Null ends it. */
  photoFrame?(rect: { x: number; y: number; width: number; height: number } | null): void;
  /** For the review menu. */
  stats(): { fps: number; level: string; triangles: number };
  /** The picture of the tree takes the keyboard's focus (hanging by keys: Move sends the focus back to the tree). */
  focusTree?(): void;
  /** Whether the picture of the tree has the keyboard's focus now. */
  treeFocused?(): boolean;
  /**
   * Where the selected ornament is in the window, in CSS pixels, or null when the scene cannot say. Asked with the
   * ball that `would` hang on a free point (row 167 of kit/REQUESTS.md), a host that reads it answers that ball's
   * middle and radius; a host that does not answers as if it were not there.
   */
  place?(at: number, would?: { family: string; size: string }): { x: number; y: number; r: number } | null;
  /**
   * Where the ornament of a hang point is DRAWN in the window, in CSS pixels, or null when the scene cannot show it
   * (row 169 of kit/REQUESTS.md): a real ball hangs higher than the number `place` answers. The ball that `would`
   * hang on a free point names its design and finish too, which tell a real ball from a stand-in. The rings that
   * stand on a ball ask it where a host has it, else `place` (src/ui/land.ts, drawnPlace). The film's host has none.
   */
  placeDrawn?(at: number, would?: { family: string; size: string; design?: string | null; finish?: string }): { x: number; y: number; r: number } | null;
  /** The hang point under a point of the window, in CSS pixels, taken or free, or null when the point is not on the tree. */
  pick?(x: number, y: number): number | null;
  /**
   * Row 173 of kit/REQUESTS.md: whether the FREE hang point `at` lies outside the part of the window the interface
   * leaves free, or is not shown in the window at all: the question a tap asks (row 170), answered by the scene. False
   * for a taken place, and where no box is told (a frame of the film, photo mode, no window). With the ball that
   * `would` hang it asks that ball's drawn middle, as the tap does. The keys' marker stands on no place it calls
   * outside (seenPoints), and the keys' hang passes over every such place (ctx.out, src/ui/actions.ts).
   */
  outside?(at: number, would?: { family: string; size: string; design?: string | null; finish?: string }): boolean;
  /**
   * The box of the whole tree in the window, in CSS pixels: topper tip, crown, base and gifts, as the camera sees them
   * at the frame drawn last. Null when the scene cannot say; the look's name in photo mode then goes by an estimate.
   */
  treeBox?(): { left: number; top: number; right: number; bottom: number } | null;
  /**
   * Whether a point of the window, in CSS pixels, lies over the fir as it is drawn now: the scene's own outline
   * (ruling (1711), 4). Null when the scene cannot say, and a host may have none: the box above then stands in. The
   * page asks it at one place, for a press that met no branch (onTree); it keeps no outline of its own.
   */
  firAt?(at: { x: number; y: number }, reach?: number): boolean | null;
  /**
   * The part of the window the interface leaves to the tree, as shares of the window from its top left, handed to the
   * scene when the sheet is lowered (its bottom is then the handle's top). Null: the layout's own area again.
   */
  setFree?(free: { left: number; top: number; right: number; bottom: number; between?: unknown } | null): void;
  /** Whether the page can play the film on its own loop now. Left out: it can when `playFilm` is there. */
  filmCan?(): boolean;
  /** The film on the live page: start at a frame and play that shot, or null to end it and give the view back. */
  playFilm?(frame: number | null): { frame: number; shot: string; from: number; to: number } | null;
  /** What the film on the live page shows now, or null when nothing plays. */
  filmPlaying?(): { frame: number; shot: string; from: number; to: number } | null;
  /**
   * The film (src/ui/film.ts): the interface is laid out for a window of this size whatever the page's, opens with no
   * preloader, listens to no key and no resize, and runs no timer, transition or animation.
   */
  film?: { width: number; height: number };
}

export interface Ui {
  root: HTMLElement;
  /**
   * A step of the loading is done (src/ui/loader.ts): the preloader travels to the mark reached, which is that of the
   * last step done with every step before it. `ok` false: the step could not be done; its mark and the marks after
   * it are never drawn, and a failed light of the room is said in the notice once the page has opened.
   */
  reach(step: LoadStep, ok?: boolean): void;
  /** For review: the preloader is put at this share of the loading at once, from 0 to 100, and held there. */
  progress(percent: number): void;
  /** The door waits for the fir's finest needles (src/app/rest.ts, doorHolds): its own line stands under the number while `on`. */
  waiting(on: boolean): void;
  /**
   * Loading is over: once the preloader has travelled to its mark and stood there for `rest` milliseconds, it fades
   * and the interface opens.
   */
  open(rest?: number): void;
  /** Once a frame: what the view changed without a control (a gesture, a fade) is drawn. */
  frame(): void;
  /** Everything drawn again from the host's design and view, at once: the film's call, once a frame (src/ui/film.ts). */
  redraw(): void;
  /**
   * A card chosen for the first time waits on a load: the card named by its action and its value (species and noble,
   * room and cabin, family and vintage) shows the share loaded, from 0 to 1. `unmeasured`: a load that cannot say how
   * far it is; the card shows a piece that travels, with no width. Null: the load is over, and the card is as before.
   */
  loading(action: string, value: string, share: Share | null): void;
  /**
   * A key pressed with the picture of the tree in focus (hanging by keys alone). True when the interface took it: the
   * arrows step a marker from hang point to hang point, Enter and Space hang or select there, Delete and Backspace
   * remove the selected ornament, Escape leaves the tree. With Shift the arrows are left to turn the tree.
   */
  key(key: string, shift: boolean): boolean;
  /** A click or a tap on the picture, in CSS pixels: hangs, selects, moves or hangs a copy, or lets the selection go. */
  click(x: number, y: number): boolean;
  /** A pointer went down on the picture. True when an ornament hangs there: the drag then moves it. */
  grab(x: number, y: number): boolean;
  /** The ornament taken hold of is carried to the hang point under this point. Nothing is kept until it is dropped. */
  carry(x: number, y: number): void;
  /** The carried ornament is let go: it stays where it was last carried, as one undo step. No point: it goes back. */
  drop(x: number | null, y: number | null): void;
  dispose(): void;
}

const EDIT_NAMES = ['species', 'snow', 'bulb', 'lightColour', 'motion', 'drape', 'topper', 'topperSize', 'base', 'paper'] as const;
const SLIDERS = ['lights', 'rows', 'lamps'] as const;

function shell(withLoader: boolean): string {
  const lo = (id: string, label: string, on: boolean): string =>
    `<button class="pill lo${on ? ' on' : ''}" id="${id}" type="button" role="switch" aria-checked="${on}" aria-label="${esc(copy.added.lightsOutSwitch)}" title="${esc(label)}" data-a="lightsOut">` +
    `<span class="ib">${icon('moon')}</span><span class="txt">${esc(copy.bar.lightsOut)}</span><span class="switch${on ? ' on' : ''}" aria-hidden="true"></span></button>`;
  const undo = `<div class="pill"><button class="ib" type="button" aria-label="${esc(copy.bar.undo)}" title="${esc(copy.bar.undo)}" data-a="undo">${icon('undo')}</button><button class="ib" type="button" aria-label="${esc(copy.bar.redo)}" title="${esc(copy.bar.redo)}" data-a="redo">${icon('redo')}</button></div>`;
  return (
    `<div id="shade" aria-hidden="true"></div>` +
    `<span id="tree-keys" hidden>${esc(copy.added.treeKeys)}</span><div id="cursor" aria-hidden="true" hidden></div><div id="marker" hidden><div class="ring"></div><div class="mk-bar" role="toolbar" aria-label="${esc(copy.ornaments.selected)}">` +
    `<button class="ib" type="button" aria-pressed="false" aria-label="${esc(copy.ornaments.move)}" title="${esc(copy.ornaments.move)}" data-a="sel-move">${icon('move')}</button>` +
    `<button class="ib" type="button" aria-pressed="false" aria-label="${esc(copy.ornaments.duplicate)}" title="${esc(copy.ornaments.duplicate)}" data-a="sel-copy">${icon('copy')}</button>` +
    `<button class="ib" type="button" aria-label="${esc(copy.ornaments.remove)}" title="${esc(copy.ornaments.remove)}" data-a="sel-remove">${icon('trash')}</button></div><div class="mk-tag"></div><div class="mk-word" hidden></div></div>` +
    `<aside id="panel" aria-label="${esc(copy.panel.label)}"><button class="grab" id="grab" type="button" aria-expanded="true" aria-controls="content" aria-label="${esc(copy.added.sheetLower)}" title="${esc(copy.added.sheetLower)}" data-word="${esc(copy.added.sheetWord)}" data-a="sheet"></button><header class="p-head"><h1>${esc(copy.panel.heading)}</h1><p class="meta" id="meta"></p></header>` +
    `<nav id="rail" aria-label="${esc(copy.panel.railLabel)}"></nav><section id="content"></section></aside>` +
    `<div class="hud" id="hud-tl">${undo}</div>` +
    `<div class="hud" id="hud-tr">${undo.replace('class="pill"', 'class="pill only-land"')}${lo('btn-out', copy.bar.lightsOutTurnOff, false)}` +
    `<div class="pill"><button class="ib" type="button" aria-label="${esc(copy.bar.photo)}" title="${esc(copy.bar.photo)}" data-a="photo">${icon('camera')}</button>` +
    `<button class="ib only-land" type="button" aria-label="${esc(copy.bar.share)}" title="${esc(copy.bar.share)}" data-a="share">${icon('share')}</button>` +
    `<button class="ib only-wide" type="button" aria-label="${esc(copy.bar.fullScreen)}" title="${esc(copy.bar.fullScreen)}" data-a="full">${icon('maximize')}</button></div></div>` +
    `<div id="hint" aria-hidden="true"><span class="c"></span><span class="t" id="hint-t"></span></div>` +
    `<div class="hud" id="hud-bl"><div class="pill stats" id="stats" role="status"></div></div>` +
    `<div class="hud" id="hud-br"><div class="pill zoom"><button class="ib first" type="button" aria-label="${esc(copy.added.firstView)}" title="${esc(copy.added.firstView)}" data-a="zoom" data-v="0">${icon('first')}</button>` +
    `<button class="ib" type="button" aria-label="${esc(copy.bar.zoomOut)}" title="${esc(copy.bar.zoomOut)}" data-a="zoom" data-v="-">${icon('minus')}</button>` +
    `<span class="zv" id="zv"></span><button class="ib" type="button" aria-label="${esc(copy.bar.zoomIn)}" title="${esc(copy.bar.zoomIn)}" data-a="zoom" data-v="+">${icon('plus')}</button></div></div>` +
    `<div id="photo"><div class="corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div>` +
    `<button class="pill back" id="btn-back" type="button" aria-label="${esc(copy.photo.backLabel)}" data-a="back"><span class="ib">${icon('back')}</span><span class="txt">${esc(copy.photo.back)}</span></button>` +
    lo('btn-on', copy.bar.lightsOutTurnOn, true) +
    `<div class="cap"><b id="cap-b"></b><span id="cap-s"></span></div><div class="bar"><div class="seg frame" id="frames" role="group" aria-label="${esc(copy.photo.frame)}"></div>` +
    `<button class="shutter" type="button" aria-label="${esc(copy.photo.shutter)}" title="${esc(copy.photo.shutter)}" data-a="save"><i></i></button>` +
    `<div class="bar-r"><button class="ib lg" type="button" aria-label="${esc(copy.photo.save)}" title="${esc(copy.photo.save)}" data-a="save">${icon('download')}</button>` +
    `<button class="ib lg" type="button" aria-label="${esc(copy.photo.copyLink)}" title="${esc(copy.photo.copyLink)}" data-a="share">${icon('link')}</button></div></div></div>` +
    `<div id="flash" aria-hidden="true"></div><div id="toast" role="status" aria-live="polite"></div><div id="say" class="vh" role="status" aria-live="polite"></div>` +
    `<div id="ask" role="dialog" aria-modal="true" aria-labelledby="ask-h" hidden><h2 id="ask-h">${esc(copy.added.startOverTitle)}</h2><p>${esc(copy.added.startOverBody)}</p>` +
    `<div class="acts"><button class="btn sec" type="button" data-a="askNo">${esc(copy.added.startOverCancel)}</button><button class="btn pri" type="button" data-a="askYes">${esc(copy.added.startOverConfirm)}</button></div></div>` +
    `<div id="menu" hidden></div>` +
    (withLoader ? loaderHtml() : '')
  );
}

/** The page for a browser that cannot draw the tree. */
export function showCannotDraw(doc: Document = document): void {
  // The preloader that stands in index.html says the tree is on its way: it goes.
  doc.getElementById('app')?.remove();
  const el = doc.createElement('div');
  el.id = 'app';
  el.dataset.layout = 'compact';
  el.innerHTML = `<div id="nogl" role="alert"><h1>${esc(copy.added.cannotDrawTitle)}</h1><p>${esc(copy.added.cannotDrawBody)}</p></div>`;
  doc.body.appendChild(el);
}

export function mountUi(host: UiHost): Ui {
  const { config, store } = host;
  const cat = config.catalogue;
  // Row 173, ruling (1693): the hang asks the scene whether a place lies outside the free part of the window.
  const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed, out: (place, would) => host.outside?.(place, would) ?? false };
  // The preloader stands in index.html from the first paint (stoodHtml, src/ui/loader.ts). The interface is built
  // round those very nodes: no second preloader is made, and nothing of it moves or is drawn again. The film has no
  // preloader, and a page without the standing one makes its own as before.
  const stood = document.getElementById('app');
  const kept = host.film ? null : (stood?.querySelector<HTMLElement>(':scope > #loader') ?? null);
  if (stood && !kept) stood.remove();
  const app = stood && kept ? stood : document.createElement('div');
  app.id = 'app';
  app.dataset.state = 'loading';
  kept?.remove();
  app.innerHTML = shell(!kept);
  if (kept) app.appendChild(kept);
  document.body.appendChild(app);
  const $ = <T extends HTMLElement = HTMLElement>(sel: string): T => app.querySelector<T>(sel)!;
  const $$ = <T extends HTMLElement = HTMLElement>(sel: string, el: ParentNode = app): T[] => [...el.querySelectorAll<T>(sel)];
  const panel = $('#panel');
  const rail = $('#rail');
  const content = $('#content');
  // The pictures of the real ornaments on the tiles (src/ui/tiles.ts): seen once their files stand whole.
  const pictures = watchPictures(content);
  const marker = $('#marker');
  const toast = $('#toast');
  const ask = $('#ask');
  const menu = $('#menu');
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

  /** The window the interface is laid out in: the page's, or the film's own. */
  const win = (): { width: number; height: number } => host.film ?? { width: innerWidth, height: innerHeight };
  let layout: Layout = pickLayout(win().width, win().height);
  let loading = true;
  // The one value of the preloader. The one begun on the standing preloader before the mount is taken over as it is.
  const run = runOf(kept);
  let opening = false;
  let openTimer = 0;
  let goneTimer = 0;
  let busy: Busy = new Map();
  /** The cards that can wait on a load, by the action and value the panel gives them, each with the name it draws. */
  const plain = (list: readonly string[]): { id: string; name: string }[] => list.map((n) => ({ id: n, name: n }));
  const busyNames: BusyNames = {
    theme: cat.themes,
    species: cat.species,
    room: cat.rooms,
    family: cat.ornamentFamilies,
    garland: plain(cat.garlands),
    topper: plain(cat.toppers),
    base: plain(cat.bases),
  };
  /** What the design holds for each part it keeps one choice of: a load of another value was let go by the scene. */
  const held = (): BusyHeld => {
    const d = store.get();
    return { species: d.species, room: d.room, garland: d.garland, topper: d.topper, base: d.base };
  };
  let cause: Cause = 'edit';
  let turn = 0;
  // Move or Copy pressed on the tag: the next click on the tree moves that ornament there, or hangs one like it.
  let armed: { kind: 'move'; from: number } | { kind: 'copy'; like: Kind } | null = null;
  /** The sheet is lowered to its low bar (the handle and the row of steps), so the picture has the window. Only a sheet layout lowers it. */
  let sheetDown = false;
  /** True while a lowered sheet is being raised: its content was fitted before it went down (see fitSheet). */
  let raised = false;
  /** Where the visitor left the sheet, kept over a turn of the phone and to the next visit (src/ui/sheet.ts). Never in the film. */
  let sheetWish = !host.film && sheetKeptDown();
  /** The kind of pointer that last went down anywhere on the page: a finger carries a ball by another rule than a mouse (src/ui/first.ts). */
  let lastPointer = 'mouse';
  /** A gesture has been made on the tree, in this visit or one before: the first visit's hint is gone. Never in the film. */
  let gestured = !!host.film || gesturedBefore();
  /** A pointer that went down on the picture before the first gesture, and where: past the click slop it is a gesture. */
  let pressed: { id: number; x: number; y: number } | null = null;
  // The ornament a pointer has taken hold of, and where the drag has carried it so far (not kept until it is dropped).
  let carried: { from: number; to: number; design: Design } | null = null;
  /** The ball just hung, until a press of its own, another selection or another step (src/ui/first.ts, justHung). */
  let fresh: number | null = null;
  /** That ball where it was hung by keys, or reached by them since: its bar shows as before (src/ui/first.ts, barAway). */
  let keyHung: number | null = null;
  /** The first ball hung in this visit with its bar away, while the line that teaches the press stands under its ring. */
  let teachAt: number | null = null;
  let taught = false;
  // The ornament to hang next is always one the catalogue in hand offers: a finish its design does not stand in
  // falls to that design's first (src/app/release.ts). Under the whole catalogue every finish goes with every design.
  let brush: Kind = fitKind(defaultOrnament(cat), cat);
  let family = familyOf(brush.design, cat);
  let drawn = '';
  let drawnStep = '';
  /** What was last done on the picture since it took the focus: a key, a press of the pointer or a finger, or nothing yet. */
  let treeInput: 'none' | 'keys' | 'pointer' = 'none';
  /** Whether the picture had the keyboard's focus when the page's focus last moved. */
  let treeHadFocus = false;
  /** Calls off the wait of the notice that stands now (src/ui/notice.ts). */
  let noticeOff: () => void = () => undefined;
  const noticeClock: NoticeClock = {
    frame: (run) => requestAnimationFrame(run),
    dropFrame: (id) => cancelAnimationFrame(id),
    later: (run, ms) => window.setTimeout(run, ms),
    dropLater: (id) => window.clearTimeout(id),
    drawn: () => !!host.film || Number(getComputedStyle(toast).opacity) >= 0.99,
  };
  let askFrom: HTMLElement | null = null;

  const state = (): PanelState => {
    const v = host.view();
    return { design: store.get(), step: v.step, family, brush, selected: v.selected, apart: ballApart(v) };
  };
  /** Whether the selected ornament has no place in the window (drawMarker): no ring shows that it is chosen. */
  let chosenUnseen = false;
  /**
   * Whether an ornament is selected and is not the panel's (src/ui/steps.ts, panelBall): just hung and not pressed,
   * or out of the window. The panel then marks the kind to hang next and a press sets that kind.
   */
  const ballApart = (v: { step: string; selected: number | null }): boolean =>
    v.selected !== null && !panelBall(true, justHung(fresh, v.step, v.selected) === null, !chosenUnseen, !!host.film);

  // ---------- layout ----------
  function setLayout(): void {
    layout = pickLayout(win().width, win().height);
    document.documentElement.style.fontSize = `${layout.remPx}px`;
    document.documentElement.style.setProperty('--touch', `${config.screens.minTouchPx}px`);
    app.dataset.layout = layout.layout;
    app.dataset.size = layout.size;
    // A phone on its side (src/ui/layout.ts, low): the panel without its heading, its parts scrolling. Never in the film.
    app.toggleAttribute('data-low', layout.low === true && !host.film);
    sheetDown = layout.layout === 'sheet' && sheetWish;
    drawSheet();
  }

  // ---------- the first gesture ----------
  // The first visit's hint goes at the first gesture on the picture: a drag past the click slop, two fingers, the
  // wheel, a key that moves the view, or a press of the zoom pill. A tap is no gesture. The page listens on the window,
  // before the picture's own listeners, and takes nothing from them.
  const onPicture = (e: Event): boolean => e.target instanceof HTMLCanvasElement && !e.target.closest('#app');
  function firstGesture(): void {
    if (gestured) return;
    gestured = true;
    pressed = null;
    rememberGesture();
    drawBars();
  }
  // The pointer's shape over the picture (decision (1191), B.2): a hand where a drag turns the tree, the arrows of a
  // move over a ball the drag would carry. One look a frame at most, in the Ornaments step alone, no button down.
  let shapeAt: { el: HTMLCanvasElement; x: number; y: number } | null = null;
  let shapeTick = 0;
  const shapeNow = (): void => {
    shapeTick = 0;
    const w = shapeAt;
    shapeAt = null;
    if (!w) return;
    const v = host.view();
    let over = '';
    if (clear() && v.step === 'Ornaments') {
      const at = host.pick?.(w.x, w.y) ?? null;
      over = mouseOver(v.step, at, at !== null && store.get().ornaments.some((o) => o.at === at), v.selected);
      // A drag begun on the ball just hung turns the tree: the hand there, not the arrows (decision (1413), 3).
      if (at !== null && at === justHung(fresh, v.step, v.selected)) over = '';
    }
    if (over) w.el.dataset.over = over;
    else delete w.el.dataset.over;
    drawLand(true);
  };
  /** What the last press fell on, for the bar of three (src/ui/first.ts, barPress). */
  let barDown: BarDown | null = null;
  /** Whether the bar of three is to be seen: its marker drawn and no longer wholly clear, and the bar not away. */
  const barSeen = (): boolean => !marker.hidden && !marker.hasAttribute('data-bare') && !(Number(getComputedStyle(marker).opacity) <= 0);
  /**
   * Whether a click on `el` is taken: any control but the bar's, always; a button of the bar by barPress. A click
   * made by a pointer counts its presses or names its pointer; one made by a key or by a reader does neither.
   */
  const barTakes = (el: HTMLElement, e: MouseEvent): boolean =>
    !!host.film || !el.closest('#marker .mk-bar') || barPress(e.detail > 0 || !!(e as PointerEvent).pointerType, el.dataset.a ?? '', barDown);
  const onAnyDown = (e: PointerEvent): void => {
    lastPointer = e.pointerType || 'mouse';
    // Any press ends the showing of where a click would hang: a drag may begin, and a finger or a pen has no such ring.
    landOff();
    // Decision (1524), 3: which button of the bar this press fell on, if any, and whether the bar was in sight.
    const onBar = e.target instanceof Element ? e.target.closest<HTMLElement>('#marker .mk-bar [data-a]') : null;
    barDown = { on: onBar?.dataset.a ?? null, seen: onBar !== null && barSeen() };
    if (e.pointerType === 'mouse' && e.button === 0 && onPicture(e)) (e.target as HTMLCanvasElement).dataset.hold = '1';
    if (gestured || !onPicture(e)) return;
    // A second finger on the picture is a pinch at once.
    if (pressed && pressed.id !== e.pointerId) firstGesture();
    else pressed = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onAnyMove = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.buttons === 0 && onPicture(e)) {
      shapeAt = { el: e.target as HTMLCanvasElement, x: e.clientX, y: e.clientY };
      landPointer = { x: e.clientX, y: e.clientY };
      if (!shapeTick) shapeTick = requestAnimationFrame(shapeNow);
    } else if (landPointer) landOff();
    if (!pressed || e.pointerId !== pressed.id) return;
    const dx = e.clientX - pressed.x;
    const dy = e.clientY - pressed.y;
    if (dx * dx + dy * dy > CLICK_SLOP * CLICK_SLOP) firstGesture();
  };
  const onAnyUp = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.target instanceof HTMLCanvasElement) delete e.target.dataset.hold;
    if (pressed && e.pointerId === pressed.id) pressed = null;
    // The mouse let go over the picture: where the next click would hang is drawn anew at the next frame.
    if (e.type === 'pointerup' && e.pointerType === 'mouse' && e.buttons === 0 && onPicture(e)) {
      shapeAt = { el: e.target as HTMLCanvasElement, x: e.clientX, y: e.clientY };
      landPointer = { x: e.clientX, y: e.clientY };
      if (!shapeTick) shapeTick = requestAnimationFrame(shapeNow);
    }
  };
  /** The mouse leaves the picture, for a panel, a button or the window's edge. */
  const onAnyOut = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && onPicture(e)) landOff();
  };
  const onAnyWheel = (e: WheelEvent): void => {
    if (onPicture(e)) firstGesture();
  };

  // What stands just above the sheet (the first visit's hint, the zoom pill) is told how tall the sheet is now.
  let aboveAt = '';
  let abovePx = 0;
  let aboveUntil = 0;
  function placeAbove(): void {
    if (host.film) return;
    const h = win().height;
    const box = $('#panel').getBoundingClientRect();
    // A sheet with no box (the page still loads) says nothing: the style's own height stands until it has one.
    if (layout.layout === 'sheet' && box.height <= 0) return;
    const px = layout.layout === 'sheet' ? Math.max(0, h - box.top) : 0;
    const told = `${px.toFixed(1)}px`;
    if (told === aboveAt) return;
    aboveAt = told;
    abovePx = px;
    // The zoom pill glides to its new place (0.22 s, src/ui/ui.css): its box is read anew until it stands.
    aboveUntil = performance.now() + ABOVE_GLIDE_MS;
    app.style.setProperty('--sheet-now', told);
  }
  function placeAboveSoon(): void {
    placeAbove();
    if (host.film) return;
    requestAnimationFrame(placeAbove);
    window.setTimeout(placeAbove, 400);
  }
  // The sheet is not at its place while the page loads, and its height goes by what it holds and by the window: the
  // sheet's own box says when it has changed (a walk at 390 by 844: told at the mount alone, the pill stood off the window).
  const sheetWatch = !host.film && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
        placeAbove();
        handFree();
        railShow();
        // The list's fade too: while the page loads the panel is not drawn (ui.css, display none), so the fade
        // reckoned at the first drawing read a list with no box and stayed off until the first scroll. MEASURED at
        // 844 by 390 by finger (hold jA, 4c4ed88b): 305 of 586 px of the list shown and no fade at its foot.
        moreNow();
      }) : null;
  // The row under the fold follows the list's end whenever a row of the list, or the list's own window, changes its
  // box (decision (1553), 2). MEASURED at 390 by 844 by finger under reduced motion (hold pA, 15118607): the fit's
  // factor reaches the tiles two frames late there (ui.css, the .01 ms row), so the row placed at the fit and one
  // frame later stood 10 px under the list's end (313 for 302.87) on the first drawing and on the third, and a
  // list pushed to its end lost 9 px at the next press. A row's own box says when it has changed. Never in the film.
  let moreNow: () => void = () => undefined;
  const underWatch = !host.film && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
        const row = underFold();
        if (!row) return;
        placeUnder(row);
        moreNow();
      }) : null;
  /** The rows of the sheet's list that have a box of their own, without the row under the fold. */
  const listRows = (el: Element, under: Element): Element[] =>
    [...el.children].flatMap((c) => (getComputedStyle(c).display === 'contents' ? listRows(c, under) : [c])).filter((c) => c !== under);

  // ---------- the sheet's handle ----------
  // The sheet is lowered by its handle so the picture has the whole window, and raised again: by a drag of the
  // handle, by a tap on it, or by its key. The handle is the only place a drag lowers the sheet from.
  function drawSheet(): void {
    app.dataset.sheet = sheetDown ? 'down' : 'up';
    handFreeSoon();
    placeAboveSoon();
    const grab = app.querySelector<HTMLElement>('#grab');
    if (!grab) return;
    const label = sheetDown ? copy.added.sheetRaise : copy.added.sheetLower;
    grab.setAttribute('aria-expanded', String(!sheetDown));
    grab.setAttribute('aria-label', label);
    grab.title = label;
  }
  // The scene frames the tree in what the interface leaves free. With a sheet that is the window down to the sheet's
  // own top, at whatever height it stands: raised it is as tall as its step needs, lowered it is the low bar
  // (decision (1185), A.4; src/ui/sheet.ts). In a layout with no sheet, or before the sheet has a box, the layout's
  // own area, which the scene works out itself (null). The sheet is read again once it has come to rest, and
  // whenever its box changes; a top that fell by less than a line of words leaves the tree where it is.
  let handed = 'null';
  let handedTop: number | null = null;
  /** The box handed to the scene last; null: the layout's own, which the scene works out itself. */
  let handedFree: FreeArea | null = null;
  function handFree(): void {
    if (!host.setFree || host.film) return;
    let free: FreeArea | null = null;
    if (layout.layout === 'sheet') {
      const w = win();
      const box = $('#panel').getBoundingClientRect();
      if (box.height > 0 && !pull) {
        if (!sheetMoved(handedTop, box.top)) return;
        handedTop = box.top;
        free = sheetFree(freeArea(w.width, w.height), box.top, w.height);
      } else if (handed !== 'null') return;
    } else handedTop = null;
    const mark = JSON.stringify(free);
    if (mark === handed) return;
    handed = mark;
    handedFree = free;
    host.setFree(free);
  }
  function handFreeSoon(): void {
    handFree();
    if (host.film) return;
    requestAnimationFrame(handFree);
    window.setTimeout(handFree, 400);
  }
  function setSheet(down: boolean): void {
    if (sheetDown === down) return;
    sheetDown = down;
    sheetWish = down;
    keepSheet(down);
    drawSheet();
    if (!down) {
      // The sheet comes up with what stood in it when it went down, so the fit it had still holds (see fitSheet).
      raised = true;
      try {
        fit();
      } finally {
        raised = false;
      }
    }
  }
  /** How far, in CSS pixels, the handle is dragged before the sheet goes down or comes up. */
  const SHEET_PULL = 24;
  let pull: { id: number; y: number; moved: boolean } | null = null;
  let pulled = false;
  const onGrabDown = (e: PointerEvent): void => {
    if (!(e.target as HTMLElement | null)?.closest('#grab') || layout.layout !== 'sheet' || pull) return;
    pull = { id: e.pointerId, y: e.clientY, moved: false };
    pulled = false;
    // The pointer stays with the handle until it lifts. One the browser has already let go of cannot be held, and that is no fault.
    try {
      (e.target as HTMLElement).closest<HTMLElement>('#grab')?.setPointerCapture?.(e.pointerId);
    } catch {
      /* not held */
    }
  };
  const onGrabMove = (e: PointerEvent): void => {
    if (!pull || e.pointerId !== pull.id) return;
    const dy = e.clientY - pull.y;
    const panel = $('#panel');
    if (!sheetDown) {
      // The sheet follows the finger down, and goes down for good past the pull.
      panel.style.transform = dy > 0 ? `translateY(${dy.toFixed(1)}px)` : '';
      if (dy > SHEET_PULL) pull.moved = true;
    } else if (dy < -SHEET_PULL) {
      pull.moved = true;
      pulled = true;
      setSheet(false);
    }
  };
  const onGrabUp = (e: PointerEvent): void => {
    if (!pull || e.pointerId !== pull.id) return;
    const dy = e.clientY - pull.y;
    const was = pull;
    pull = null;
    $('#panel').style.transform = '';
    if (e.type === 'pointercancel') return;
    if (!sheetDown && was.moved && dy > SHEET_PULL) {
      pulled = true;
      setSheet(true);
    }
    // A mouse ends its drag with a click and a finger does not: the mark is dropped either way.
    if (pulled) window.setTimeout(() => (pulled = false), 350);
  };

  /** The mock's own fitting: the fade and the bar of a list that scrolls, and the picture rows of a sheet sized to fill it. */
  function fit(): void {
    const sheet = layout.layout === 'sheet';
    for (const w of $$('.scroll-wrap', content)) {
      const s = w.querySelector<HTMLElement>('.scroll');
      if (!s) continue;
      // Several families that do not fit whole: the chosen one alone (decision (1191), B, R10). Measured with all
      // of them laid out, so the answer does not flip with its own effect. Never in the film's panel.
      if (!sheet && !host.film && s.querySelector(':scope > .fam.no-sheet')) {
        w.classList.remove('one');
        w.classList.toggle('one', familyAlone(s.scrollHeight, s.clientHeight));
      }
      // A phone on its side: the content is one list, as a sheet's, so there the chosen family stands alone always.
      if (layout.low && !host.film && s.querySelector(':scope > .fam.no-sheet')) w.classList.add('one');
      const over = !sheet && s.scrollHeight > s.clientHeight + LIST_FIT_PX;
      w.classList.toggle('fade', over);
      if (!over) w.classList.remove('end');
      const th = w.querySelector<HTMLElement>('.sb i');
      if (over && th) {
        const upd = (): void => {
          th.style.height = `${(s.clientHeight / s.scrollHeight) * 100}%`;
          th.style.top = `${(s.scrollTop / s.scrollHeight) * 100}%`;
          // At the list's end the fade at its foot is lifted: the last name reads whole.
          w.classList.toggle('end', listAtEnd(s.scrollTop, s.clientHeight, s.scrollHeight));
        };
        upd();
        s.onscroll = upd;
      }
    }
    fitSheet();
    // The row under the fold starts where the list ends: at the fold, or lower where the list is longer than the
    // sheet (placeUnder).
    const under = underFold();
    if (under) placeUnder(under);
    // Where a row lies under the fold, the sign that more lies below is the small arrow, not the fade (ui.css).
    content.classList.toggle('fold', under !== null);
    // More below the fold: in the sheet, and in the panel of a phone on its side, whose content is one list. The
    // fade is lifted where the list has been pushed to its end, so the last row reads whole (src/ui/layout.ts, moreBelow).
    const oneList = sheet || app.hasAttribute('data-low');
    const more = (): void => void content.classList.toggle('more', moreBelow(oneList, content.scrollTop, content.clientHeight, content.scrollHeight));
    more();
    content.onscroll = oneList ? more : null;
    // Under reduced motion every box is read one frame late (ui.css, the .01 ms row), the list's own rows as the
    // fit has just left them too: the row is placed once more when that frame has been drawn, and the sign with it.
    if (under)
      requestAnimationFrame(() => {
        if (!under.isConnected) return;
        placeUnder(under);
        more();
      });
    // And whenever a row of the list or the list's window changes its box after that (underWatch): the rows of
    // this drawing are watched, those of the last one let go.
    moreNow = more;
    underWatch?.disconnect();
    if (under && underWatch) for (const row of [content, ...listRows(content, under)]) underWatch.observe(row);
    if (sheet) {
      for (const t of $$('.tiles', content)) {
        const on = t.querySelector<HTMLElement>('.tile.on');
        if (!on) {
          t.scrollLeft = 0;
          continue;
        }
        const a = on.getBoundingClientRect();
        const b = t.getBoundingClientRect();
        const x0 = a.left - b.left + t.scrollLeft;
        const x1 = x0 + a.width;
        t.scrollLeft = x1 <= t.clientWidth - 0.4 * layout.remPx ? 0 : Math.max(0, x0 - (t.clientWidth - a.width) / 2);
      }
      const on = rail.querySelector<HTMLElement>('button.on');
      if (on) rail.scrollLeft = Math.max(0, on.offsetLeft - rail.clientWidth / 2 + on.offsetWidth / 2);
    }
  }

  /**
   * The row under the fold of a phone's sheet (decision (1545), 2: the Size row; ui.css takes it out of the flow), or
   * null. The fitting of the sheet does not count it, so the sheet over it is as it was before the row came.
   */
  function underFold(): HTMLElement | null {
    return layout.layout === 'sheet' ? ($$('.grp.tab-ok', content).find((g) => getComputedStyle(g).position === 'absolute') ?? null) : null;
  }

  /**
   * The row under the fold is put where the list ends. The list's length is read with the row laid over the list's
   * head, where it adds nothing to it; the row takes no glide (ui.css), so it is read there at once and never at
   * its own old place. The list keeps the place it was pushed to: a list read shorter for that moment lets go of it.
   */
  function placeUnder(under: HTMLElement): void {
    const at = content.scrollTop;
    under.style.top = '0';
    under.style.top = `${content.scrollHeight}px`;
    if (content.scrollTop !== at) content.scrollTop = at;
  }

  function fitSheet(): void {
    // A sheet that comes up with its fit still on it keeps it. The content is the one that stood there when the
    // sheet went down (anything drawn or fitted since took the factor off: the rows of a lowered sheet have no
    // boxes), and fitted again in that moment the boxes are still read as the old factor left them (MEASURED by
    // touch at 390 by 844 on Ornaments: 81.81 px read with the factor off, where 92 px was then drawn), so the
    // four tiles came up 92 px wide and the fourth was cut at the edge until the next press.
    if (raised && content.style.getPropertyValue('--k')) return;
    content.style.removeProperty('--k');
    if (layout.layout !== 'sheet') return;
    const under = underFold();
    const flat = (el: Element): Element[] => [...el.children].flatMap((c) => (getComputedStyle(c).display === 'contents' ? flat(c) : [c])).filter((c) => c !== under && c.getClientRects().length);
    const rows = $$('.tiles', content).filter((t) => !t.classList.contains('mini') && t.getClientRects().length && getComputedStyle(t).display !== 'grid');
    if (!rows.length) return;
    content.scrollTop = 0;
    content.style.justifyContent = 'flex-start';
    const room = (): number => {
      const cr = content.getBoundingClientRect();
      const pb = parseFloat(getComputedStyle(content).paddingBottom);
      const bottom = Math.max(...flat(content).map((c) => c.getBoundingClientRect().bottom));
      return cr.bottom - pb - bottom;
    };
    const P = rows.reduce((a, r) => a + (r.querySelector('.ph')?.getBoundingClientRect().height ?? 0), 0);
    if (P <= 0) return;
    const solo = !$$('.grp', content).some((g) => !g.classList.contains('bleed') && g.getClientRects().length);
    let k = Math.max(0.82, Math.min(solo ? 2.1 : 1.5, (P + room()) / P));
    const r0 = rows[0]!;
    const n = [...r0.children].filter((c) => c.getClientRects().length).length;
    const cs = getComputedStyle(r0);
    const tw = r0.querySelector('.tile')?.getBoundingClientRect().width ?? 0;
    const kFit = tw > 0 ? (r0.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - (parseFloat(cs.columnGap) || 0) * (n - 1)) / (n * tw) : k;
    if (kFit < k && kFit >= k * 0.88) k = kFit - 0.002;
    content.style.setProperty('--k', k.toFixed(4));
    content.style.justifyContent = '';
  }

  // ---------- drawing ----------
  /** The cards that wait on a load are drawn so (src/ui/busy.ts): the step is drawn from the design, which does not know of it. */
  function markBusy(): void {
    for (const el of $$('[data-a][data-v]', content)) {
      const share = busyOf(busy, el.dataset.a, el.dataset.v);
      el.classList.toggle('busy', share !== null);
      if (share === null) {
        el.removeAttribute('aria-busy');
        el.style.removeProperty('--load');
        delete el.dataset.load;
      } else if (share === 'unmeasured') {
        // No width can say how far it is: the style sheet draws a piece that travels (src/ui/ui.css, --load-pass).
        el.setAttribute('aria-busy', 'true');
        el.style.removeProperty('--load');
        el.dataset.load = 'unmeasured';
      } else {
        el.setAttribute('aria-busy', 'true');
        el.style.setProperty('--load', share.toFixed(3));
        delete el.dataset.load;
      }
    }
  }

  function drawContent(force = false): void {
    const s = state();
    const html = stepHtml(s, ctx);
    if (!force && html === drawn) return;
    const active = document.activeElement as HTMLElement | null;
    const key = active && content.contains(active) ? { a: active.dataset.a, v: active.dataset.v, label: active.getAttribute('aria-label') } : null;
    const same = s.step === drawnStep;
    const top = same ? (content.querySelector('.scroll')?.scrollTop ?? 0) : 0;
    const sheetTop = same ? content.scrollTop : 0;
    // A row that scrolls sideways (the chips, a family's tiles, the colours on the sheet) keeps its place when the
    // step is drawn again, so a press on the sixth tile does not send the row back to its first.
    const rowOf = (el: HTMLElement): string => `${el.className}|${el.dataset.family ?? ''}|${el.getAttribute('aria-label') ?? ''}`;
    // On a sheet a row whose chosen tile changed with this drawing is the exception: it rests with the new choice
    // in its middle, as the fitting leaves it.
    const chosen = (el: HTMLElement): string => el.querySelector<HTMLElement>('.tile.on')?.dataset.v ?? '';
    const rows = same ? $$('*', content).filter((el) => el.scrollLeft > 0).map((el) => ({ row: rowOf(el), left: el.scrollLeft, on: chosen(el) })) : [];
    content.innerHTML = html;
    pictures.drawn();
    drawn = html;
    drawnStep = s.step;
    fit();
    markBusy();
    const scroll = content.querySelector('.scroll');
    if (scroll && layout.layout !== 'sheet') scroll.scrollTop = top;
    if (layout.layout === 'sheet') content.scrollTop = sheetTop;
    if (rows.length) {
      const all = $$('*', content);
      for (const k of rows) {
        const el = all.find((e) => rowOf(e) === k.row);
        if (el && !(layout.layout === 'sheet' && el.classList.contains('tiles') && chosen(el) !== k.on)) el.scrollLeft = k.left;
      }
    }
    if (key?.a) {
      const again = $$('[data-a]', content).find((el) => el.dataset.a === key.a && el.dataset.v === key.v && el.getAttribute('aria-label') === key.label);
      if (again && !(again as HTMLButtonElement).disabled) again.focus({ preventScroll: true });
      else content.querySelector<HTMLElement>(`[data-a="${key.a}"]:not(:disabled)`)?.focus({ preventScroll: true });
    }
  }

  /** While a slider is dragged only its words change: the step is not drawn again, so the drag keeps its thumb. */
  function drawSoft(input: HTMLInputElement): void {
    const min = Number(input.min);
    const max = Number(input.max);
    input.style.setProperty('--pct', `${max > min ? ((Number(input.value) - min) / (max - min)) * 100 : 0}%`);
    input.style.setProperty('--f', String(max > min ? (Number(input.value) - min) / (max - min) : 0));
    const text = liveText(state(), ctx);
    for (const el of $$('[data-em]', content)) {
      const t = text[el.dataset.em ?? ''];
      if (t !== undefined) el.textContent = t;
    }
    drawn = '';
  }

  function drawRail(): void {
    const step = host.view().step;
    if (!rail.firstChild) rail.innerHTML = railHtml(cat, step);
    for (const b of $$<HTMLButtonElement>('button[data-a="step"]', rail)) {
      const on = b.dataset.v === step;
      b.classList.toggle('on', on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
    }
    railShow();
  }
  // A row of steps too long for a narrow sheet (seven steps at 390 wide): the chosen step is brought to its middle,
  // and the row fades at the edge where more of it waits (decision (1186), R4; src/ui/sheet.ts).
  function railFade(): void {
    const e = layout.layout === 'sheet' || layout.low ? railEdges(rail.scrollLeft, rail.clientWidth, rail.scrollWidth) : { left: false, right: false };
    rail.classList.toggle('more-l', e.left);
    rail.classList.toggle('more-r', e.right);
  }
  // Only when the chosen step or the row's own width has changed: a row the visitor has scrolled stays where it was left.
  let railFor = '';
  // A phone on its side: where the row would end at a step's edge, its steps are given the width at which the first
  // hidden one shows by half (sheet.ts, railPeek; ruling (1694), 2). Where every step stands whole, and in every
  // other layout, the row is as the style sheet draws it. Never in the film.
  function railWide(): void {
    const px = layout.low && !host.film ? railPeek(rail.clientWidth, RAIL_PAD_REM * layout.remPx, RAIL_STEP_REM * layout.remPx, $$('button[data-a="step"]', rail).length) : null;
    rail.classList.toggle('peek', px !== null);
    if (px === null) rail.style.removeProperty('--rail-step');
    else rail.style.setProperty('--rail-step', `${px.toFixed(2)}px`);
  }
  function railShow(): void {
    railWide();
    if (layout.layout === 'sheet' || layout.low) {
      const on = rail.querySelector<HTMLElement>('button.on');
      const mark = `${on?.dataset.v ?? ''} ${rail.clientWidth}`;
      if (on && rail.clientWidth > 0 && mark !== railFor) {
        railFor = mark;
        const box = on.getBoundingClientRect();
        rail.scrollLeft = railAim(box.left - rail.getBoundingClientRect().left + rail.scrollLeft, box.width, rail.clientWidth, rail.scrollWidth);
      }
    }
    railFade();
  }

  function drawBars(): void {
    const d = store.get();
    const v = host.view();
    const species = cat.species.find((x) => x.id === d.species)?.name ?? '';
    const room = cat.rooms.find((r) => r.id === d.room)?.name ?? '';
    $('#meta').textContent = copy.panel.meta(species, d.heightFt, room);
    $('#stats').innerHTML = statsHtml(d);
    for (const b of $$<HTMLButtonElement>('[data-a="undo"]')) b.disabled = !store.canUndo();
    for (const b of $$<HTMLButtonElement>('[data-a="redo"]')) b.disabled = !store.canRedo();
    for (const b of $$('[data-a="lightsOut"]')) {
      b.classList.toggle('on', v.lightsOut);
      b.setAttribute('aria-checked', String(v.lightsOut));
      b.title = v.lightsOut ? copy.bar.lightsOutTurnOn : copy.bar.lightsOutTurnOff;
      b.querySelector('.switch')?.classList.toggle('on', v.lightsOut);
    }
    $('#zv').textContent = copy.bar.zoom(pow(2, v.closer * PINCH_DOUBLINGS));
    // "Zoom in" at the nearest view and "Zoom out" at the farthest are not to be had: said and dimmed, never in the film.
    for (const b of $$('.pill.zoom [data-a="zoom"]')) {
      if (!host.film && spent(v, b.dataset.v ?? '')) b.setAttribute('aria-disabled', 'true');
      else b.removeAttribute('aria-disabled');
    }
    const hang = v.step === 'Ornaments' || armed !== null;
    const waits = armedWords();
    // With the picture in the keyboard's focus the hint is the keys': what the arrows and Enter do now.
    const keys = keysOn();
    const byKeys = !keys ? null : armed?.kind === 'move' ? copy.added.keysHint.carry : hang ? copy.added.keysHint.hang : copy.added.keysHint.select;
    // Until the visitor's first gesture the hint says what a drag and two fingers, or the wheel, do, in every layout.
    const first = !gestured && !keys && !waits && !hang ? firstWords(coarse, copy.added) : null;
    $('#hint-t').textContent = byKeys ?? waits ?? first ?? (hang ? (coarse ? copy.added.hangTouch : copy.hint.hang) : copy.hint.rotate);
    $('#hint').toggleAttribute('data-first', first !== null);
    // On the sheet the first word shows, and the word of hanging: what a tap on a branch does now.
    $('#hint').toggleAttribute('data-hang', hangWord(hang, keys));
    $('#hint .c').innerHTML = icon(keys ? 'keys' : hang ? 'click' : 'rotate');
    $('#hint').toggleAttribute('data-keys', keys);
    // No hint on the page while a hung ornament is selected and nothing is armed: the bar and the name speak then.
    const chosen = !v.photo && v.selected !== null && d.ornaments.some((x) => x.at === v.selected);
    $('#hint').toggleAttribute('data-away', !host.film && !hintShows(chosen, armed !== null, keys));
    // Decision (1466), 3: the bar of a ball just hung by the pointer is away until the ball itself is pressed; by
    // keys it shows as before. Under the first such ball of a visit stands the line that teaches the press, once.
    const just = justHung(fresh, v.step, v.selected);
    if (keys && just !== null) keyHung = just;
    const away = barAway(just !== null, just !== null && keyHung === just, keys, !!host.film);
    marker.toggleAttribute('data-bare', away);
    ({ teachAt, taught } = teachNext(teachAt, taught, away, v.selected));
    // The armed word under the ring (drawMarker) goes with what armed it, and with the keys' taking of the hint.
    if (armedWordAt(armed !== null, true, keys, !!host.film) !== 'ring' && teachAt === null) wordAway();
    for (const b of $$('#marker [data-a="sel-move"]')) b.setAttribute('aria-pressed', String(armed?.kind === 'move'));
    for (const b of $$('#marker [data-a="sel-copy"]')) b.setAttribute('aria-pressed', String(armed?.kind === 'copy'));
    // FAULT f, decision (1426), 2: while one is armed the two other buttons rest, and a tap on them is the tree's.
    // By keys they stay reachable and do what they did (decision (1447), 3): they are marked, not disabled.
    for (const b of $$('#marker .mk-bar .ib')) b.toggleAttribute('data-rest', barRests(armed?.kind ?? null, b.dataset.a ?? '', !!host.film));
    marker.toggleAttribute('data-armed', armed !== null && !host.film);
    placeHint();
    // Photo mode.
    const theme = themeOf(d, ctx);
    $('#cap-b').textContent = (theme && cat.themes.find((t) => t.id === theme)?.name) || copy.product.title;
    const n = countsOf(d);
    $('#cap-s').textContent =
      n.unit === 'colourWheel' ? copy.added.captionWheel(species, n.ornaments) : n.unit === 'candles' ? copy.added.captionCandles(species, n.ornaments, n.lights) : copy.photo.caption(species, n.ornaments, n.lights);
    const tall = win().width / win().height < 1;
    const icons = { Wide: 'wide', Square: 'square', Tall: 'tall' } as const;
    $('#frames').innerHTML = cat.photoFrames
      .map((n) => `<button type="button" class="${n === v.photoFrame ? 'on' : ''}" aria-pressed="${n === v.photoFrame}" aria-label="${esc(copy.photo.frameLabel(n))}" data-a="frame" data-v="${esc(n)}">${icon(icons[n as keyof typeof icons] ?? 'square')}<span>${esc(n)}</span></button>`)
      .join('');
    void tall;
  }

  let boxesFor = '';
  let barRem = 0;
  let barSize = { width: 0, height: 0 };
  let boxes: ControlBox[] = [];

  function drawMarker(): void {
    const v = host.view();
    const o = v.selected === null || v.photo ? undefined : store.get().ornaments.find((x) => x.at === v.selected);
    // Where the chosen ball is DRAWN (row 169): the gold ring and the bar over it stand on the ball one sees.
    const p = o && host.place ? drawnPlace(host, o.at) : null;
    chosenUnseen = !host.film && !!o && !!host.place && !p;
    if (!o || !p) {
      marker.classList.remove('show');
      marker.hidden = true;
      // No ring is drawn: an armed word goes back to the hint.
      wordAway();
      return;
    }
    const rem = layout.remPx;
    const r = Math.max(p.r * 1.4, 0.7 * rem);
    $('.ring').style.cssText = `left:${p.x - r}px;top:${p.y - r}px;width:${2 * r}px;height:${2 * r}px`;
    marker.hidden = false;
    const bar = $('.mk-bar');
    // Over the ornament, as always; under it only where a corner control would lie over the bar (src/ui/marker.ts).
    // The bar's size is read once for each size of the rem, not on every frame.
    if (barRem !== rem || barSize.width === 0) {
      barRem = rem;
      barSize = { width: bar.offsetWidth, height: bar.offsetHeight };
    }
    // The film's bar is where it always was; a visitor's is moved sideways where a control covers it both ways.
    const where = markerPlace(p.x, p.y, r, rem, barSize, controlBoxes(), host.film ? undefined : barRoom());
    marker.classList.toggle('under', where.under);
    bar.style.left = `${where.barX}px`;
    bar.style.top = `${where.barY}px`;
    const tag = $('.mk-tag');
    tag.style.left = `${p.x}px`;
    tag.style.top = `${where.tagY}px`;
    // The ornament's own name, in the film as for a visitor: no other words are ever written here.
    tag.innerHTML = `${esc(o.design)} <span>${esc(copy.ornaments.tag(colourName(o.colour, cat), o.finish))}</span>`;
    // While Move or Copy is armed the name gives way on the page: the armed word takes its place (below).
    tag.style.visibility = nameShows(armed !== null, !!host.film) ? '' : 'hidden';
    // Rulings (1651), 2 and (1656), 4: a visitor's name is kept whole in the room of the word by the ring, across and
    // down, by the word's own rule for the name's size (./marker.ts, namePlace): clear of the panel, beside a corner
    // control in its row, over the bar's place where the window's foot leaves it no room. The film's name stays under
    // its ornament, where it always was: no film frame changes.
    // Ruling (1711), 3 (5): with the bar away a name that goes over its ball stands where the bar would, by the bar's gap.
    const nameAt = host.film ? null : namePlace(p.x, p.y, r, rem, where, barSize, nameSize(tag, `${o.design}|${o.colour}|${o.finish}`), nameRoom(), controlBoxes(), marker.hasAttribute('data-bare'));
    if (nameAt !== null) {
      tag.style.left = `${nameAt.x}px`;
      tag.style.top = `${nameAt.top}px`;
    }
    // Decision (1423), 5: where the ring is drawn the word of an armed Move or Copy stands under it, in the name's
    // place and clear of the ring, and the hint gives way to it. Never in the film, and not while the keys hold the hint.
    const says = armedWordAt(armed !== null, true, keysOn(), !!host.film) === 'ring' ? armedWords() : null;
    // Decision (1466), 4: with nothing armed, the line that teaches the press, under the first ball hung with its
    // bar away. The name stays: the line stands under it where the name is drawn, and in its place on a sheet.
    const teach = says === null && teachAt === o.at && marker.hasAttribute('data-bare') ? (coarse ? copy.added.pressHungTouch : copy.added.pressHung) : null;
    if (teach !== null) {
      const word = $('.mk-word');
      const room = wordRoom();
      const key = `${teach}|${rem}|${layout.layout}|${Math.round(room.right - room.left)}`;
      if (wordFor !== key) {
        word.textContent = teach;
        word.hidden = false;
        // Decision (1520), 2: where the room is too narrow to hold the line whole, the line as it stood before; the
        // type is not made smaller.
        if (!wordFits(word.offsetWidth, room, rem)) word.textContent = coarse ? copy.added.pressHungTouchShort : copy.added.pressHungShort;
        // Decision (1574), 4.d: on a sheet the foot of the picture must hold the line too, beside the zoom pill.
        if (layout.layout === 'sheet' && footRow(rem, { width: word.offsetWidth, height: word.offsetHeight }, room, controlBoxes()) === null) word.textContent = coarse ? copy.added.pressHungTouchShort : copy.added.pressHungShort;
        wordFor = key;
        wordSize = { width: word.offsetWidth, height: word.offsetHeight };
        wordDrop = tag.offsetHeight > 0 ? tag.offsetHeight + CLEAR_REM * rem : 0;
      }
      // Ruling (1722), 4: the line shows only with the bar away, so it stands by the bar's gap where the bar would be,
      // not beyond the bar's empty place (./marker.ts, wordPlaceBare); under the name by the name's height and its gap.
      const at = wordPlaceBare(p.x, p.y, r, rem, where, wordSize, room, controlBoxes(), wordDrop);
      // Decision (1574), 4.d: on a sheet the line stands at the foot of the picture, in the place the hint left, clear
      // of the fir it lay across under the ring; by the ring as before only where the ball itself is that low.
      const low = layout.layout === 'sheet' ? teachFoot(p.x, p.y, r, rem, wordSize, room, controlBoxes()) : null;
      word.style.left = `${(low ?? at).x}px`;
      word.style.top = `${(low ?? at).top}px`;
      // Ruling (1656), 3: the name stands nearest its ball; where the name and the line both stand over it, the line
      // stands over the name, never on it (./marker.ts, lineOverName). A sheet draws no name, and the film no line.
      const up = low === null && nameAt !== null ? lineOverName(p.x, p.y, rem, at, wordSize, nameAt, room, controlBoxes()) : null;
      if (up !== null) {
        word.style.left = `${up.x}px`;
        word.style.top = `${up.top}px`;
      }
    } else if (says === null) wordAway();
    else {
      const word = $('.mk-word');
      const key = `${says}|${rem}`;
      if (wordFor !== key) {
        word.textContent = says;
        word.hidden = false;
        wordFor = key;
        wordSize = { width: word.offsetWidth, height: word.offsetHeight };
        $('#hint').toggleAttribute('data-ring', true);
      }
      const room = wordRoom();
      const at = wordPlace(p.x, p.y, r, rem, where, barSize, wordSize, room, controlBoxes());
      // Decisions (1499), 3 and (1505), 4: on a sheet the word stands at the foot of the picture, clear of the boughs
      // the next tap aims at; by the ring as before only where the armed ball itself is that low.
      const foot = layout.layout === 'sheet' ? wordFoot(p.x, p.y, r, rem, where, barSize, wordSize, room, controlBoxes()) : null;
      word.style.left = `${(foot ?? at).x}px`;
      word.style.top = `${(foot ?? at).top}px`;
    }
    marker.classList.add('show');
  }

  /** The word of an armed Move or Copy, for the pointer that is in use; null with nothing armed. */
  function armedWords(): string | null {
    return armed?.kind === 'move' ? (coarse ? copy.added.moveArmedTouch : copy.added.moveArmed) : armed ? (coarse ? copy.added.copyArmedTouch : copy.added.copyArmed) : null;
  }

  // The armed word under the ring: what it says at which size of the rem, and its size, read once for each.
  let wordFor = '';
  let wordSize = { width: 0, height: 0 };
  /** How far under the name's head the teaching line stands: the name's height and a breath, nothing on a sheet. */
  let wordDrop = 0;
  /** The armed word leaves the ring, and the hint is the hint again. */
  function wordAway(): void {
    if (wordFor === '') return;
    wordFor = '';
    $('.mk-word').hidden = true;
    $('#hint').removeAttribute('data-ring');
  }

  /**
   * The room of the word by the ring (the line that teaches the press, the word of an armed Move or Copy): the
   * picture's free box across, begun at the panel's drawn right edge where that lies further right (ruling (1643), 1;
   * ./marker.ts, wordRoomLeft). On a sheet the panel lies under the picture, not beside it, and the film draws no
   * such word: there the free box alone, as before.
   */
  function wordRoom(): ControlBox {
    const w = win();
    const free = freeArea(w.width, w.height);
    const left = free.left * w.width;
    const panel = host.film || layout.layout === 'sheet' ? null : $('#panel').getBoundingClientRect();
    return { left: wordRoomLeft(left, panel && panel.width > 0 && panel.left <= left ? panel.right : null), top: 0, right: free.right * w.width, bottom: barRoom().bottom };
  }

  // The chosen ornament's name: which name at which size of the rem and in which layout, and its size, read once
  // for each; and the room it is kept in, read again only when the window, the layout or what the page shows has
  // changed, not on every frame (as controlBoxes below).
  let nameFor = '';
  let nameBox = { width: 0, height: 0 };
  let nameRoomFor = '';
  let nameRoomBox: ControlBox = { left: 0, top: 0, right: 0, bottom: 0 };
  function nameSize(tag: HTMLElement, name: string): { width: number; height: number } {
    const key = `${name}|${layout.remPx}|${layout.layout}`;
    if (nameFor !== key) {
      nameFor = key;
      nameBox = { width: tag.offsetWidth, height: tag.offsetHeight };
    }
    return nameBox;
  }
  function nameRoom(): ControlBox {
    // The panel's edge is in it by all that moves or hides the panel: the window, the layout, the rem, what the page shows.
    const key = `${window.innerWidth}|${window.innerHeight}|${app.dataset.layout}|${layout.remPx}|${app.dataset.state}|${app.dataset.ui}|${app.dataset.held}|${aboveAt}`;
    if (key !== nameRoomFor) {
      nameRoomFor = key;
      nameRoomBox = wordRoom();
    }
    return nameRoomBox;
  }

  /** Where the bar of a chosen ornament may stand: the window, and on a sheet the picture above the sheet. */
  function barRoom(): ControlBox {
    const w = win();
    return { left: 0, top: 0, right: w.width, bottom: layout.layout === 'sheet' ? w.height - abovePx : w.height };
  }

  /**
   * The boxes of the corner controls that are shown: they lie above the marker. Read again only when the window, the
   * layout or what the page shows has changed, not on every frame.
   */
  function controlBoxes(): ControlBox[] {
    // The sheet's height is in the key: the zoom pill stands on the sheet and moves with it. While it glides there
    // the boxes are kept for no later frame.
    const key = `${window.innerWidth}|${window.innerHeight}|${app.dataset.layout}|${app.dataset.state}|${app.dataset.film}|${app.dataset.ui}|${aboveAt}`;
    if (key === boxesFor) return boxes;
    boxesFor = performance.now() < aboveUntil ? '' : key;
    boxes = [];
    for (const el of app.querySelectorAll<HTMLElement>('.hud > *')) {
      const b = el.getBoundingClientRect();
      if (b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== 'hidden') boxes.push({ left: b.left, top: b.top, right: b.right, bottom: b.bottom });
    }
    return boxes;
  }

  /** The picture takes clicks and drags only when nothing covers it and no question is open. */
  const clear = (): boolean => !loading && !host.view().photo && ask.hidden === true;
  const outcomeOfMove = (design: Design): Outcome => ({ design, cause: 'edit', moved: 0, left: 0, shrunk: 0, added: 0, at: -1 });

  /**
   * A click or a tap on the picture of the tree. Every change it makes is one undo step. True when it did something
   * (it let go, picked, moved or hung, or said there is no room): such a tap is no half of a double tap, which
   * comes closer (src/app/input.ts).
   */
  function onTree(x: number, y: number): boolean {
    treeInput = 'pointer';
    if (!clear()) return false;
    const view = host.view();
    const at = host.pick?.(x, y) ?? null;
    if (at === null) {
      // Beside the tree: Move or Copy lets go first, then the selection.
      const did = armed !== null || view.selected !== null;
      if (armed) armed = null;
      else if (view.selected !== null) host.changeView({ selected: null });
      drawBars();
      // Row 174 (ruling (1680), point 4 (c)): on the fir, with nothing to let go, the press that met no branch is
      // answered at the toast's place. The tap stays a half of a double tap, as before: it did nothing.
      // Ruling (1711), 4: over the fir is the scene's answer (its outline); the box stands in where it gives none.
      // Ruling (1726), 4: a press beside the fir within one least touch size says the line too: the scene is asked
      // with that size as its reach (ruling (1737), 3).
      const none = noBranchWords({ film: !!host.film, step: view.step, held: did, box: host.treeBox?.() ?? null, fir: (p, reach) => host.firAt?.(p, reach) ?? null, near: config.screens.minTouchPx, x, y, pointer: lastPointer }, copy.added);
      if (none !== null) say(none);
      return did;
    }
    // A pointer on the tree ends the stepping by keys: the marker goes.
    keyAt = null;
    keyCarry = null;
    pointedAt = { x, y };
    return onPoint(at) !== 'idle';
  }

  /**
   * The selection goes to the ornament hung on `at`, from the picture: by a tap or a click on it, by the keys'
   * marker, or as it is hung, moved or copied. The family in sight becomes that ornament's, so its marked tile is
   * seen (decision (1314), 4.b). Only here, at the selection's change: a press on a family's name afterwards
   * stands, and nothing in the list calls this. Never in the film's panel.
   */
  function selectHung(at: number): void {
    if (!host.film) family = familyInSight(store.get(), at, family, cat);
    host.changeView({ selected: at });
  }

  /**
   * Row 175, ruling (1771), 5: whether a hang of `kind` on `place` may be committed for a visitor who pointed at
   * `pointed` (src/ui/first.ts, hangNear). The page asks the scene where that ball would be drawn, and whether it
   * lies whole in the free part: the box is the one the scene holds (what was handed, else the layout's own), and
   * the question of the box is the scene's (src/scenes/pointing.ts, outOfFree). The band is the least touch size.
   */
  function mayHang(place: number, kind: Pick<Kind, 'design' | 'size' | 'finish'>, pointed: { x: number; y: number } | null): boolean {
    if (host.film || !host.placeDrawn) return true;
    const would = wouldDraw(kind, ctx);
    const ball = host.placeDrawn(place, would);
    const w = win();
    const sight = { free: handedFree ?? freeArea(w.width, w.height), window: w };
    return hangNear({ film: false, pointed, ball, band: config.screens.minTouchPx, outside: host.outside?.(place, would) ?? false, whole: ball !== null && hangWhole(ball, (x, y) => outOfFree(sight, x, y)) });
  }

  /**
   * The place in the window the visitor pointed at, for the hang that follows at once: the click or the tap, or
   * with the keys the ball as it would hang on the marker's own place. Set just before onPoint, which takes it.
   */
  let pointedAt: { x: number; y: number } | null = null;

  /** What a click on a hang point does, and Enter with the keys' marker on it. Says what came of it. */
  function onPoint(at: number): 'selected' | 'moved' | 'hung' | 'none' | 'idle' {
    // A hang is held to the pointed place (mayHang); taken here, so it serves this press alone.
    const pointed = pointedAt;
    pointedAt = null;
    const view = host.view();
    const d = store.get();
    let did: 'selected' | 'moved' | 'hung' | 'none' | 'idle' = 'idle';
    const taken = d.ornaments.some((o) => o.at === at);
    if (taken) {
      // On an ornament: it is selected, and its tag sits on it. A press of its own: it is just hung no longer.
      armed = null;
      fresh = null;
      selectHung(at);
      drawBars();
      // Pressed, it is the panel's ball from now: the panel marks its kind (decision (1519), 3). Not in the film.
      if (!host.film) drawContent();
      return 'selected';
    }
    if (armed?.kind === 'move') {
      // Kept for the words below: the tool may be let go before they are said.
      const from = armed.from;
      let o = applyMove(d, armed.from, at, ctx);
      // Row 175, ruling (1779), 6: a Move is held to the pointed place by the hang's own rule. Refused, nothing
      // moves: the ball stays where it hung, Move stays armed as with no room, and the page says the same line.
      const carried = d.ornaments.find((x) => x.at === from);
      if (o.at >= 0 && carried && !mayHang(o.at, carried, pointed)) o = { ...o, at: -1 };
      // No room there: the tool stays armed for a tap beside it (src/ui/first.ts, staysArmed).
      if (!staysArmed('move', o.at, false)) armed = null;
      if (o.at >= 0 && commit(o)) {
        selectHung(o.at);
        fresh = o.at;
        did = 'moved';
      } else if (o.at < 0) {
        // The true line: room elsewhere on the tree, or none at all (actions.ts, noPlaceWords; decision (1509), 7).
        say(noPlaceWords(d, null, from, ctx));
        did = 'none';
      }
    } else if (armed || view.step === 'Ornaments') {
      // Decision (1528), 3.a: every tap that hangs, hangs the brush. The brush is the visitor's own: what was last
      // pressed on the panel, part by part, and nothing else moves it (not a hang, not a press on a hung ball).
      const kind = armed ? armed.like : brush;
      let o = applyHang(d, at, armed ? armed.like : brush, ctx);
      // Row 175, ruling (1771), 5: a hang far from the pointed place, or not whole in the free part, is refused
      // before the commit: nothing hangs, the tool stays as with no room, and the page says its line.
      if (o.at >= 0 && !mayHang(o.at, kind, pointed)) o = { ...o, at: -1 };
      if (!armed || !staysArmed('copy', o.at, d.ornaments.length >= cat.ornamentMax)) armed = null;
      if (o.at >= 0 && commit(o)) {
        selectHung(o.at);
        fresh = o.at;
        did = 'hung';
      } else if (o.at < 0) {
        say(noPlaceWords(d, kind, -1, ctx));
        did = 'none';
      }
    } else if (view.selected !== null) host.changeView({ selected: null });
    drawBars();
    return did;
  }

  // ---------- hanging by keys alone (src/ui/reach.ts) ----------
  /** The hang point the keys' marker is on, or null when the tree is not being stepped. */
  let keyAt: number | null = null;
  /** An ornament carried by the arrow keys after Move: where it hung, where it is shown now, and the design shown. */
  let keyCarry: { from: number; to: number; design: Design } | null = null;
  const cursor = $('#cursor');
  const speak = (text: string): void => {
    $('#say').textContent = text;
  };
  /**
   * Every hang point the scene places now: the near side of the tree, as the lens sees it. The scene does not tell
   * how many hang points a tree has, so the numbers are tried until 600 in a row are not placed (today's trees have
   * 286 and 525). The count is the scene's to tell (kit/REQUESTS.md, row 72); on that day this reads it.
   */
  function seenPoints(): Seen[] {
    const out: Seen[] = [];
    if (!host.place) return out;
    for (let at = 0, gap = 0; at < 6000 && gap < 600; at++) {
      const p = host.place(at);
      if (!p) {
        gap += 1;
        continue;
      }
      gap = 0;
      // Row 173: a free place under the panel or the sheet is no place for the marker; a hung ball there stays one.
      if (host.outside?.(at)) continue;
      out.push({ at, x: p.x, y: p.y });
    }
    return out;
  }
  /** Where the marker is, and what hangs there or that it is empty, in the words of src/ui/copy.ts. */
  function wordsAt(points: readonly Seen[], at: number, design: Design): string {
    const k = copy.added.keys;
    const p = points.find((x) => x.at === at);
    const box = boxOf(points);
    const o = design.ornaments.find((x) => x.at === at);
    const what = o ? k.taken(o.design, copy.ornaments.tag(colourName(o.colour, cat), o.finish)) : k.empty;
    if (!p || !box) return what;
    const part = partOf(p, box);
    return k.at(k.heights[part.height], k.sides[part.side], what);
  }
  function drawCursor(): void {
    const v = host.view();
    const p = keyAt === null || v.photo || !host.place || host.treeFocused?.() === false ? null : drawnPlace(host, keyAt);
    if (!p) {
      cursor.hidden = true;
      return;
    }
    const r = Math.max(p.r * 1.4, 0.7 * layout.remPx) + 4;
    cursor.style.cssText = `left:${(p.x - r).toFixed(1)}px;top:${(p.y - r).toFixed(1)}px;width:${(2 * r).toFixed(1)}px;height:${(2 * r).toFixed(1)}px`;
    // The hang point under the marker, for the check lines (tools/ui-check.mjs --keys).
    cursor.dataset.at = String(keyAt);
    cursor.hidden = false;
  }
  // ---------- where a click of the mouse would hang (src/ui/land.ts, decision (1483)) ----------
  /** The mouse over the picture with no button down, or null: no ring is drawn without it. */
  let landPointer: { x: number; y: number } | null = null;
  /** The hang point the click would take, as the scene answered last; null: the click hangs nothing. */
  let landAt: number | null = null;
  /** What the last answer hung on (land.ts, landKey): the scene is asked again only when it changes or the mouse moves. */
  let landSeen = '';
  let landOf: { design: Design; kind: Kind | null; n: number } | null = null;
  /** The ring and its line, made at the first showing: a visit without a mouse never has them. */
  let land: { ring: HTMLElement; line: HTMLElement } | null = null;
  function landOff(): void {
    landPointer = null;
    landAt = null;
    landSeen = '';
    if (land) land.ring.hidden = land.line.hidden = true;
  }
  /**
   * The ring at the place the click would hang or move a ball to, drawn anew or hidden. Called once a frame at most:
   * from the mouse's own frame when it has moved, and from the view's frame, where the scene is asked again only
   * after a turn, a zoom or a change of the design, the tile, the step or the armed tool. A turn is also the tree's
   * own drift under a resting mouse: the ring follows it at every view, as the click will (ruling (1588), point 4).
   */
  function drawLand(moved = false): void {
    if (!landPointer) return;
    const v = host.view();
    let p: { x: number; y: number; r: number } | null = null;
    if (host.place && host.pick && landAsks({ pointer: 'mouse', buttons: 0, onPicture: true, clear: clear(), film: !!host.film, step: v.step, armed: armed?.kind ?? null })) {
      const d = store.get();
      const kind = armed?.kind === 'move' ? null : armed ? armed.like : brush;
      if (!landOf || landOf.design !== d || landOf.kind !== kind) landOf = { design: d, kind, n: (landOf?.n ?? 0) + 1 };
      // The key carries the point the ring stands on and the view's own numbers too (land.ts, landKey; ruling
      // (1588), point 4): near the tree no probe may be in the window while the tree turns by itself.
      const probes = LAND_PROBES.map((at) => host.place?.(at) ?? null);
      const tool = armed ? `${armed.kind}${armed.kind === 'move' ? armed.from : ''}` : '';
      const changes = landOf.n;
      const keyNow = (): string => landKey(probes, changes, v.step, tool, landAt === null ? null : host.place?.(landAt) ?? null, v);
      const key = keyNow();
      if (moved || key !== landSeen) {
        const at = host.pick(landPointer.x, landPointer.y);
        landAt = at === null ? null : landingOf(d, at, kind, armed?.kind === 'move' ? armed.from : -1, cat, config.seed);
        // Kept with the point the ring stands on now, so the next frame does not ask a second time for nothing.
        landSeen = keyNow();
      }
      const free = landAt === null ? null : host.place(landAt);
      // The ring lies on the ball that will hang, not on the twig: down by the ball's own drop and as wide as it
      // (land.ts, landBall; decision (1566)). A carried ball is the one that moves. A point that is taken is the
      // carried ball's own, when a move would leave it where it hangs: the scene gives its middle already.
      const from = armed?.kind === 'move' ? armed.from : -1;
      const will = kind ?? d.ornaments.find((o) => o.at === from) ?? null;
      if (free && will && landAt !== null && !d.ornaments.some((o) => o.at === landAt)) {
        const ball = hangDrop(d, landAt, will, ctx);
        p = landBall(free, FREE_RADIUS, ball.drop, ball.width);
        // Try 2 (decision (1579), row 167): the scene's own place of that ball where the host gives it, which holds
        // under every tilt; the rule above where it gives none or does not read the ball (land.ts, landRing).
        // Row 169 (ruling (1590), point 5): asked for the place the ball is DRAWN at, where the host has that answer.
        p = landRing(free, drawnPlace(host, landAt, wouldDraw(will, ctx)), p);
      } else p = free && landAt !== null ? drawnPlace(host, landAt) : free;
      // Row 175, ruling (1771), 5: the ring takes the hang's own answer. Where a click would be refused no ring
      // stands. A place that holds a ball is a press on that ball, not a hang; a carried ball is a move.
      if (p && kind && landAt !== null && !d.ornaments.some((o) => o.at === landAt) && !mayHang(landAt, kind, landPointer)) p = null;
      // Ruling (1779), 6: the same for a ball that Move carries.
      if (p && !kind && will && landAt !== null && !d.ornaments.some((o) => o.at === landAt) && !mayHang(landAt, will, landPointer)) p = null;
    } else landSeen = '';
    if (!p) {
      if (land) land.ring.hidden = land.line.hidden = true;
      return;
    }
    if (!land) {
      const ring = document.createElement('div');
      ring.id = 'land';
      ring.setAttribute('aria-hidden', 'true');
      const line = document.createElement('div');
      line.id = 'land-line';
      line.setAttribute('aria-hidden', 'true');
      cursor.after(ring, line);
      land = { ring, line };
    }
    const look = landLook(p, landPointer, layout.remPx);
    land.ring.style.cssText = `left:${look.left.toFixed(1)}px;top:${look.top.toFixed(1)}px;width:${look.size.toFixed(1)}px;height:${look.size.toFixed(1)}px`;
    // The hang point and whether it is far from the pointer, for the walks.
    land.ring.dataset.at = String(landAt);
    land.ring.toggleAttribute('data-far', look.far);
    land.ring.hidden = false;
    if (look.line) land.line.style.cssText = `left:${look.line.x.toFixed(1)}px;top:${look.line.y.toFixed(1)}px;width:${look.line.length.toFixed(1)}px;transform:rotate(${look.line.turn.toFixed(4)}rad)`;
    land.line.hidden = !look.line;
  }
  /** A carried ornament goes back where it hung: Escape, or the focus leaving the tree while it is carried. */
  function putBack(): void {
    if (!keyCarry) return;
    const from = keyCarry.from;
    keyCarry = null;
    armed = null;
    host.play(store.get(), 'edit');
    selectHung(from);
    keyAt = from;
    drawBars();
    speak(copy.added.keys.putBack);
  }
  /**
   * Whether the hint is the keys' now: the picture has the focus and the last thing done on it was a key, or nothing
   * has been done on it yet and the browser draws its focus as one that came by the keyboard. A click on the picture
   * gives it the focus too, and then the hint stays the pointer's until a key is pressed.
   */
  function keysOn(): boolean {
    if (treeInput === 'pointer' || host.treeFocused?.() !== true) return false;
    if (treeInput === 'keys') return true;
    try {
      return document.activeElement?.matches(':focus-visible') === true;
    } catch {
      return false;
    }
  }
  // The picture stands outside the interface, so its focus is heard on the page: the hint is drawn again when the
  // focus comes to the picture and when it leaves.
  const onAnyFocus = (): void => {
    const on = host.treeFocused?.() === true;
    if (on === treeHadFocus) return;
    treeHadFocus = on;
    treeInput = 'none';
    drawBars();
  };
  // The keyboard is never held on the tree: Tab is not one of its keys. A carry that the focus walks away from is
  // put back, so nothing is left half moved while the visitor is somewhere else.
  const onFocusIn = (): void => putBack();
  // The same for a press on any control of the interface. Some browsers do not give a pressed button the focus, so
  // the press itself is heard too. The picture is not inside the interface: a press on a branch never comes here.
  const onPressIn = (): void => putBack();
  const WAYS: Readonly<Record<string, Way>> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
  /** How far the tree turns when the marker is at the edge of the near side and is asked to go on, in degrees. */
  const KEY_TURN = 30;
  function onTreeKey(key: string, shift: boolean): boolean {
    // A key on the picture: from here the hint is the keys', also where the focus came by a click.
    treeInput = 'keys';
    if (!$('#hint').hasAttribute('data-keys')) drawBars();
    // A key that moves the view is a gesture: the first visit's hint has done its work.
    if (keyed({ turn: 0, tilt: 0, closer: 0 }, key) !== null) firstGesture();
    if (!clear() || !host.place) return false;
    const k = copy.added.keys;
    const way = shift ? undefined : WAYS[key];
    const enter = key === 'Enter' || key === ' ';
    if (key === 'Escape') {
      // Escape puts a carried ornament back first; then it leaves the tree.
      if (keyCarry) {
        putBack();
        return true;
      }
      if (armed || host.view().selected !== null || keyAt === null) return false;
      keyAt = null;
      drawCursor();
      speak(k.left);
      app.querySelector<HTMLElement>('#rail button.on')?.focus();
      return true;
    }
    if ((key === 'Delete' || key === 'Backspace') && !keyCarry) {
      const sel = host.view().selected;
      if (sel === null) return false;
      act($('#marker [data-a="sel-remove"]'));
      keyAt = sel;
      speak(k.removed);
      return true;
    }
    if (!way && !enter) return false;
    const points = seenPoints();
    const here = keyAt === null ? undefined : points.find((p) => p.at === keyAt);
    if (!here && !keyCarry) {
      // The first key puts the marker on the tree: on the selected ornament when it is in sight, or near the middle.
      const sel = host.view().selected;
      const first = points.find((p) => p.at === sel) ?? startPoint(points);
      if (!first) {
        speak(k.none);
        return true;
      }
      keyAt = first.at;
      drawCursor();
      speak(wordsAt(points, first.at, store.get()));
      return true;
    }
    if (way) {
      const d = keyCarry ? keyCarry.design : store.get();
      // A carried ornament that the tree was turned away from starts again from a hang point in sight.
      let next = here ? stepFrom(points, here, way) : startPoint(points);
      // A carried ornament goes only where it lands on the marker's own hang point: a taken point, and one where the
      // piece does not fit (the rule would hang it on a neighbour), are stepped over, so marker and ornament stay one.
      let landed: ReturnType<typeof applyMove> | null = null;
      if (armed?.kind === 'move') {
        const from = armed.from;
        for (let tries = 0; next && tries < 40; tries += 1) {
          if (next.at === from) break;
          const o = store.get().ornaments.some((x) => x.at === (next as Seen).at) ? null : applyMove(store.get(), from, next.at, ctx);
          if (o && o.at === next.at) {
            landed = o;
            break;
          }
          next = stepFrom(points, next, way);
        }
        if (next && next.at !== from && !landed) next = null;
      }
      if (!next) {
        if ((way === 'left' || way === 'right') && !keyCarry && armed?.kind !== 'move') {
          // The edge of the near side: the tree turns, so the next branches come round. The near side goes right for Left.
          const turn = host.view().turn + (way === 'left' ? KEY_TURN : -KEY_TURN);
          host.changeView({ turn: ((turn % 360) + 360) % 360 });
          speak(k.turned);
        } else speak(k.edge);
        return true;
      }
      keyAt = next.at;
      if (armed?.kind === 'move') {
        // Back on the point it came from, the tree is shown as it was.
        const design = landed ? landed.design : store.get();
        keyCarry = { from: armed.from, to: next.at, design };
        if (host.view().selected !== null) host.changeView({ selected: null });
        host.play(design, 'edit');
      }
      drawCursor();
      speak(wordsAt(points, next.at, keyCarry ? keyCarry.design : d));
      return true;
    }
    // Enter or Space.
    if (keyCarry) {
      const c = keyCarry;
      keyCarry = null;
      armed = null;
      if (c.to !== c.from) commit(outcomeOfMove(c.design));
      selectHung(c.to);
      keyAt = c.to;
      drawBars();
      speak(k.dropped);
      return true;
    }
    if (!here) return true;
    const before = store.get();
    // Row 175: by the keys the pointed place is the ball as it would hang on the marker's own place.
    // With Move armed the ball is the one that moves.
    const mover = armed?.kind === 'move' ? armed.from : -1;
    const drawn = armed?.kind === 'copy' ? armed.like : (before.ornaments.find((o) => o.at === mover) ?? brush);
    pointedAt = host.placeDrawn?.(here.at, wouldDraw(drawn, ctx)) ?? host.place?.(here.at) ?? null;
    const did = onPoint(here.at);
    const after = store.get();
    const hung = after.ornaments.find((o) => o.at === host.view().selected);
    if (did === 'selected' && hung) speak(k.selected(hung.design));
    else if ((did === 'hung' || did === 'moved') && hung) {
      // Where the piece does not fit on the marker's point it hangs on the nearest one where it does, as a click
      // there would; the marker goes with it and the words say so.
      const near = hung.at !== here.at;
      keyAt = hung.at;
      speak(did === 'hung' ? (near ? k.hungNear(hung.design) : k.hung(hung.design)) : k.dropped);
    } else if (did === 'idle' && after === before) speak(k.notHere);
    return true;
  }

  // The hint stands under the tree: under the middle of the scene's box of the tree, which is the trunk, where the
  // scene gives a box, and else in the middle of what the panel leaves free. It is kept whole inside that part.
  let hintAt = '';
  function placeHint(): void {
    if (layout.layout === 'sheet') {
      // The sheet's own rows place the hint. What another layout wrote on it must not stay when a phone is turned
      // upright: a left of the wide page, or "not drawn" for want of room there, would move or hide the sheet's word.
      const hint = $('#hint');
      if (hint.style.left !== '' || hint.style.visibility !== '') {
        hint.style.left = '';
        hint.style.visibility = '';
        hintAt = '';
      }
      return;
    }
    const w = win().width;
    const free = freeArea(w, win().height);
    const box = host.treeBox?.() ?? null;
    let x = ((free.left + free.right) / 2) * w;
    if (box && Number.isFinite(box.left) && Number.isFinite(box.right)) {
      const half = $('#hint').offsetWidth / 2 + layout.remPx;
      x = Math.max(free.left * w + half, Math.min(free.right * w - half, (box.left + box.right) / 2));
    }
    if (!host.film) {
      // On the page the hint stands clear of the pills of the two lower corners where they stand in its row, and is
      // not drawn where that leaves it no room: closer in, the trunk took it under the zoom buttons (decision (1366)).
      const hint = $('#hint');
      const row = hint.getBoundingClientRect();
      const edge = (id: string): DOMRect | null => {
        const r = app.querySelector(`#${id}`)?.getBoundingClientRect();
        return r && r.width > 0 && r.bottom > row.top && r.top < row.bottom ? r : null;
      };
      const at = hintMiddle(x, hint.offsetWidth / 2, free.left * w + layout.remPx, free.right * w - layout.remPx, edge('hud-bl')?.right ?? null, edge('hud-br')?.left ?? null, layout.remPx);
      hint.style.visibility = at === null ? 'hidden' : '';
      if (at !== null) x = at;
    }
    const left = `${x.toFixed(1)}px`;
    if (left === hintAt) return;
    hintAt = left;
    $('#hint').style.left = left;
  }

  let seen = '';
  function drawView(force = false): void {
    const v = host.view();
    if (host.treeBox) placeHint();
    if (v.selected !== null && host.place) drawMarker();
    // Whether the selected ball is the panel's is in the mark: pressed, or gone out of sight or come back, the
    // panel marks another kind.
    const mark = `${v.step}|${v.selected}|${v.lightsOut}|${v.photo}|${v.photoFrame}|${v.closer.toFixed(3)}|${ballApart(v)}`;
    if (keyAt !== null || !cursor.hidden) drawCursor();
    if (landPointer) drawLand();
    if (!force && mark === seen) return;
    seen = mark;
    fresh = justHung(fresh, v.step, v.selected);
    if (!loading) app.dataset.state = v.photo ? 'photo' : v.step.toLowerCase();
    drawRail();
    drawBars();
    drawContent();
    drawMarker();
    drawGuide();
  }

  // Photo mode's guide: the largest rectangle of the chosen frame's shape in what the controls of photo mode leave
  // free (the row of pills above, the bar below, the layout's own inset at the sides), centred there. The four corner
  // marks stand on it and the scene frames the tree for it. Out of photo mode the layout's own framing comes back.
  let guided = '';
  function drawGuide(): void {
    if (host.film) return;
    const v = host.view();
    if (!v.photo || loading) {
      if (guided) host.photoFrame?.(null);
      guided = '';
      return;
    }
    const w = win();
    const back = $('#btn-back').getBoundingClientRect();
    const bar = $('#photo .bar').getBoundingClientRect();
    const edge = Math.max(0, back.left);
    const g = guideOf(config, v.photoFrame, w, { top: back.bottom + edge, right: edge, bottom: w.height - bar.top + edge, left: edge });
    const mark = [g.x, g.y, g.width, g.height].map((n) => n.toFixed(2)).join('|');
    if (mark === guided) return;
    guided = mark;
    const photo = $('#photo');
    photo.style.setProperty('--gx', `${g.x}px`);
    photo.style.setProperty('--gy', `${g.y}px`);
    photo.style.setProperty('--gw', `${g.width}px`);
    photo.style.setProperty('--gh', `${g.height}px`);
    // Where the look's name stands, clear of the tree and its base (the framing rule of src/scenes/framing.ts,
    // `framePhoto`): in a wide guide the tree stands right of the middle and the name keeps to the left of the foot;
    // in a square or tall guide the tree fills the middle and its base the foot, so the name stands at the head.
    host.photoFrame?.(g);
    placeCap(g);
    // The camera eases to the guide: the name is placed again while the tree comes to rest.
    for (const t of capTimers) window.clearTimeout(t);
    capTimers = host.film ? [] : CAP_AGAIN_MS.map((ms) => window.setTimeout(() => guided === mark && host.view().photo && placeCap(g), ms));
  }

  /**
   * The tree's box in the window. The scene's own when it has one; until then an estimate: the box of every hang
   * point the scene places, with room above for a topper and below for the base and the gifts as shares of the
   * crown's height (read off pictures of the stand-in tree: the gifts end 11 to 17 in 100 of it under the lowest
   * ornament, a topper 12 in 100 over the highest).
   */
  const TOPPER_OVER = 0.12;
  const FOOT_UNDER = 0.25;
  /** The base and the gifts stand a little wider than the crown: the estimate's box is this much wider. */
  const BASE_WIDER = 1.15;
  function treeBox(): { left: number; top: number; right: number; bottom: number; from: 'scene' | 'estimate' } | null {
    const real = host.treeBox?.() ?? null;
    if (real && [real.left, real.top, real.right, real.bottom].every(Number.isFinite)) return { ...real, from: 'scene' };
    if (!host.place) return null;
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    let found = 0;
    for (let at = 0, gap = 0; at < 6000 && gap < 600; at++) {
      const p = host.place(at);
      if (!p) {
        gap += 1;
        continue;
      }
      gap = 0;
      found += 1;
      left = Math.min(left, p.x - p.r);
      right = Math.max(right, p.x + p.r);
      top = Math.min(top, p.y - p.r);
      bottom = Math.max(bottom, p.y + p.r);
    }
    if (found < 20) return null;
    const tall = bottom - top;
    const mid = (left + right) / 2;
    const half = ((right - left) / 2) * BASE_WIDER;
    return { left: mid - half, right: mid + half, top: top - tall * TOPPER_OVER, bottom: bottom + tall * FOOT_UNDER, from: 'estimate' };
  }
  const CAP_AGAIN_MS = [250, 600, 1100, 1800, 2800, 4200];
  /** The boxes of the words of the look's name and of the line under it, line by line, where they lie now. */
  function capWords(): DOMRect[] {
    return ['#cap-b', '#cap-s'].flatMap((id) => {
      const range = document.createRange();
      range.selectNodeContents($(id));
      return Array.from(range.getClientRects());
    });
  }
  /** The guide's four corner marks: each one's box and the widths of its lines. */
  function capMarks(photo: HTMLElement): CornerMark[] {
    return Array.from(photo.querySelectorAll<HTMLElement>('.corners i')).map((m) => {
      const r = m.getBoundingClientRect();
      const cs = getComputedStyle(m);
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, widths: [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].map((v) => parseFloat(v) || 0) };
    });
  }
  let capTimers: number[] = [];
  /**
   * Where the look's name stands in photo mode: at the foot left of the guide, as the approved pictures draw it,
   * when its words lie clear of the tree's box there; at the head left when they would not.
   */
  function placeCap(g: { x: number; y: number; width: number; height: number }): void {
    const photo = $('#photo');
    const box = treeBox();
    // In the frame the approved pictures show at this layout (Tall on an upright screen, Wide on one on its side) the
    // name stands where they have it, by the window's edge; in the other frames it stands inside the guide.
    photo.dataset.capAt = host.view().photoFrame === (layout.layout === 'sheet' ? SHEET_FRAME : 'Wide') ? 'window' : 'guide';
    // The guide has the frame's own shape, so its corner marks need not stand where the approved pictures draw
    // theirs. One rule for every window and frame: the name stands inside the guide. Where the approved place would
    // put a word outside it, or a mark's line through the words, the name stands inside the guide by the guide's own
    // foot left mark, as in the other frames.
    if (photo.dataset.capAt === 'window') {
      photo.dataset.cap = 'foot';
      photo.style.setProperty('--cap-down', '0px');
      const words = capWords();
      if (!insideGuide(words, g) || crossed(words, capMarks(photo))) photo.dataset.capAt = 'guide';
    }
    let where: 'foot' | 'head' = 'foot';
    if (!box) where = g.width / g.height >= LANDSCAPE_MIN_ASPECT ? 'foot' : 'head';
    else {
      // The name is laid at the foot as the style sheet draws it there (one line where the guide has the room), and
      // its words are read where they lie: they stay unless they cross the tree's box.
      photo.dataset.cap = 'foot';
      photo.style.setProperty('--cap-down', '0px');
      const words = ['#cap-b', '#cap-s'].map((id) => {
        const range = document.createRange();
        range.selectNodeContents($(id));
        return range.getBoundingClientRect();
      });
      const l = Math.min(...words.map((r) => r.left));
      const r = Math.max(...words.map((r) => r.right));
      const top = Math.min(...words.map((r) => r.top));
      const bottom = Math.max(...words.map((r) => r.bottom));
      if (r > box.left && l < box.right && bottom > box.top && top < box.bottom) {
        // At the approved place the words may touch the foot of the tree's box by a few pixels: there the name
        // steps down clear of it, half a rem at most, and goes to the head only when that is not enough.
        const down = Math.floor(box.bottom - top) + 1;
        if (photo.dataset.capAt === 'window' && down <= layout.remPx / 2) photo.style.setProperty('--cap-down', `${down}px`);
        else where = 'head';
      }
      photo.dataset.capBy = box.from;
    }
    photo.dataset.cap = where;
  }

  /**
   * The short line said once. Its time counts from the frame that drew it (src/ui/notice.ts): where one frame of the
   * scene takes longer than the notice stands, a clock started here would take it away before it was seen.
   */
  function say(text: string, link = ''): void {
    toast.innerHTML = esc(text) + (link ? `<input type="text" readonly value="${esc(link)}" aria-label="${esc(text)}">` : '');
    toast.classList.add('show');
    noticeOff();
    noticeOff = standThenGo(noticeClock, link ? NOTICE_LINK_MS : NOTICE_MS, () => toast.classList.remove('show'));
  }

  // ---------- changes ----------
  function commit(o: Outcome, merge?: string): boolean {
    cause = o.cause;
    const changed = store.change(o.design, merge ? { merge } : undefined);
    cause = 'edit';
    if (o.left > 0) say(copy.added.leftOff(o.left));
    else if (o.shrunk > 0) say(copy.added.madeSmaller(o.shrunk));
    return changed;
  }

  /**
   * Move or Duplicate stops waiting when something else is asked for: a change of the design or of the step. A click
   * on a branch after that hangs what the panel shows, as the hint says again. Turn, zoom, the lights switch, a chip
   * that only pages the panel and the sheet's handle change neither, and leave it waiting. Said, so a reader hears it.
   */
  function letGo(): void {
    if (!armed) return;
    const was = armed.kind;
    armed = null;
    speak(was === 'move' ? copy.added.moveOff : copy.added.copyOff);
  }

  /**
   * The frame photo mode opens in (src/ui/photo.ts, `frameOnOpen`): the sheet's own frame on a sheet layout, the
   * view's frame on the others, and a frame the visitor chose in this visit above both. Read once as photo mode
   * opens: a turn of the screen while it stands open is not followed.
   */
  let frameRule: FrameRule = FRAME_RULE_START;
  function openFrame(): void {
    const next = frameOnOpen(layout.layout, host.view().photoFrame, frameRule, cat.photoFrames);
    frameRule = next.rule;
    if (next.frame !== host.view().photoFrame) host.changeView({ photoFrame: next.frame });
  }

  const stop = store.subscribe((design, kind) => {
    // A change from anywhere else ends a carry by keys: what it showed was made from the design before the change.
    keyCarry = null;
    // The move itself and the copy itself have let go before they change the design: this is every other change.
    letGo();
    host.play(design, kind === 'change' ? cause : kind === 'reset' ? 'theme' : 'edit');
    const active = document.activeElement as HTMLInputElement | null;
    if (active && active.type === 'range' && content.contains(active) && kind === 'change') drawSoft(active);
    else drawContent();
    drawBars();
    drawMarker();
  });

  function setStep(step: string): void {
    if (step !== host.view().step) letGo();
    host.changeView({ step, photo: false });
    drawView();
  }

  async function share(): Promise<void> {
    const url = shareAddress(location, store.code());
    try {
      await navigator.clipboard.writeText(url);
      say(copy.added.linkCopied);
    } catch {
      say(copy.added.linkShown, url);
      toast.querySelector('input')?.select();
    }
  }

  // The shutter and Save: the line that the photo is being made, one paint, the draw, then the file, the flash and
  // the line that it is saved (./photo.ts, `createShutter`). Held from the press to the end: no second press takes.
  const save = createShutter({
    hold: (on) => {
      for (const b of $$('#photo [data-a="save"]')) {
        if (on) b.setAttribute('aria-disabled', 'true');
        else b.removeAttribute('aria-disabled');
      }
    },
    say: () => say(copy.added.photoMaking),
    // A frame's turn, then a task after it: the browser has painted once between the two.
    paint: () => new Promise<void>((done) => requestAnimationFrame(() => setTimeout(done, 0))),
    draw: () => host.photo(host.view().photoFrame),
    saved: (shot) => {
      const a = document.createElement('a');
      a.href = shot.url;
      a.download = copy.added.photoFile(copy.product.name, shot.width, shot.height);
      a.click();
      const flash = $('#flash');
      flash.classList.remove('go');
      void flash.offsetWidth;
      flash.classList.add('go');
      say(copy.added.photoSaved);
    },
  });

  function openAsk(from: HTMLElement | null): void {
    askFrom = from;
    ask.hidden = false;
    ask.querySelector<HTMLElement>('[data-a="askNo"]')?.focus();
  }
  function closeAsk(): void {
    ask.hidden = true;
    askFrom?.focus();
    askFrom = null;
  }

  interface FilmShot {
    code: string;
    name: string;
    startFrame: number;
    endFrame: number;
  }
  let shotList: FilmShot[] | null = null;
  function filmShots(): FilmShot[] {
    if (shotList) return shotList;
    const page = (window as unknown as { __CTB?: { film?: () => { shots?: unknown } } }).__CTB;
    let found: unknown;
    try {
      found = page?.film?.().shots;
    } catch {
      found = null;
    }
    shotList = Array.isArray(found)
      ? found.filter((x): x is FilmShot => !!x && typeof x.code === 'string' && typeof x.name === 'string' && Number.isFinite(x.startFrame) && Number.isFinite(x.endFrame))
      : [];
    return shotList;
  }
  function drawMenu(): void {
    const s = host.stats();
    const d = store.get();
    const r = copy.added.review;
    const depth = store.depth();
    const rows: [string, string][] = [
      [r.frameRate, s.fps.toFixed(1)],
      [r.level, s.level],
      [r.layout, `${layoutLabel(layout)} ${innerWidth}x${innerHeight}`],
      [r.triangles, s.triangles.toLocaleString('en-US')],
      [r.ornaments, String(d.ornaments.length)],
      // The scene draws no strand on a tree that carries none, and the design keeps its count for a tree that does.
      [r.lights, noStrand(d) ? r.lightsNotDrawn(d.lights) : String(countsOf(d).lights)],
      [r.undo, `${depth.undo} / ${depth.redo}`],
    ];
    // The film's shots, read from the page's own outline of the cut. Where the page can play the film on its own loop
    // (the host's playFilm), a press on a shot plays that shot here and the visitor's view comes back at its end or by
    // the button under the list. Where it cannot, the list is only read.
    const shots = filmShots();
    const can = !!host.playFilm && (host.filmCan?.() ?? true);
    const now = can ? (host.filmPlaying?.() ?? null) : null;
    const row = (x: FilmShot): string => {
      const words = esc(r.shotRow(x.code, x.name, x.startFrame, x.endFrame));
      return `<li data-shot="${esc(x.code)}"${now && now.shot === x.code ? ' class="on"' : ''}>${can ? `<button type="button" data-a="filmShot" data-v="${x.startFrame}">${words}</button>` : words}</li>`;
    };
    const list = shots.length ? `<ol id="menu-shots">${shots.map(row).join('')}</ol>` : '';
    const foot = !shots.length
      ? `<p>${esc(r.noShots)}</p>`
      : !can
        ? `<p>${esc(r.jumpWaits)}</p>`
        : now
          ? `<p id="menu-now">${esc(r.shotNow(now.shot, now.frame, now.from, now.to))}</p><button type="button" class="btn sec" data-a="filmEnd">${esc(r.shotEnd)}</button>`
          : `<p id="menu-now">${esc(r.shotPress)}</p>`;
    const head = `<h2>${esc(r.title)}</h2><dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl><h2 class="sh">${esc(r.shots)}</h2>`;
    // The numbers are drawn again each half second. The list and the button under it are drawn again only when they
    // change, so a press that began on one of them ends on the same one, and the list keeps its place while it is read.
    if (!menu.querySelector('#menu-head')) menu.innerHTML = '<div id="menu-head"></div><div id="menu-list"></div><div id="menu-foot"></div>';
    const parts: [string, string][] = [['#menu-head', head], ['#menu-list', list], ['#menu-foot', foot.replace(/frame \d+ of/, 'frame # of')]];
    for (const [id, html] of parts) {
      const el = menu.querySelector<HTMLElement>(id)!;
      if (el.dataset.html === html) continue;
      el.dataset.html = html;
      el.innerHTML = id === '#menu-foot' ? foot : html;
    }
    const said = menu.querySelector('#menu-now');
    if (said && now) said.textContent = r.shotNow(now.shot, now.frame, now.from, now.to);
    // While the page is held on the film the picture is the film's: the interface steps back (the style sheet hides
    // everything but the line that says where the film is and the button that gives the tree back).
    if (now) app.dataset.held = now.shot;
    else delete app.dataset.held;
  }
  /** Closes the review menu. A film it holds the page on ends with it, so the way back is never out of reach. */
  function closeMenu(): void {
    menu.hidden = true;
    if (app.dataset.held !== undefined) {
      try {
        host.playFilm?.(null);
      } catch {
        // Nothing played.
      }
      delete app.dataset.held;
    }
  }

  function act(el: HTMLElement): void {
    const a = el.dataset.a ?? '';
    const v = el.dataset.v ?? '';
    const d = store.get();
    const view = host.view();
    if ((EDIT_NAMES as readonly string[]).includes(a)) {
      // A change between a strand bulb and candles keeps the amount's place between Sparse and Lavish.
      commit(applyEdit(d, a === 'bulb' ? { bulb: v, lights: amountForBulb(cat, d.bulb, v, d.lights) } : { [a]: v }, ctx));
      return;
    }
    switch (a) {
      case 'step':
        // A press on a step in the low bar brings the sheet up with that step (decision (1185), A.4).
        if (sheetDown) setSheet(false);
        setStep(v);
        break;
      case 'sheet':
        // A drag of the handle has done its work already: the press that ends it is not a second one.
        if (pulled) pulled = false;
        else setSheet(!sheetDown);
        break;
      case 'theme':
        commit(applyTheme(v, ctx));
        break;
      case 'heightFt':
        commit(applyEdit(d, { heightFt: Number(v) }, ctx));
        break;
      case 'garland':
        commit(applyEdit(d, { garland: v === d.garland ? null : v }, ctx));
        break;
      case 'topperGlow':
        commit(applyEdit(d, { topperGlow: !d.topperGlow }, ctx));
        break;
      case 'switch': {
        const next: [boolean, boolean] = [d.switches[0], d.switches[1]];
        const i = Number(v) === 1 ? 1 : 0;
        next[i] = !next[i];
        commit(applyEdit(d, { switches: next }, ctx));
        break;
      }
      case 'gifts':
        commit(applyEdit(d, { gifts: d.gifts + Number(v) }, ctx));
        break;
      case 'room':
        commit(applyRoom(d, v, ctx));
        break;
      case 'family': {
        family = v;
        drawContent();
        const first = content.querySelector<HTMLElement>(`[data-family="${v}"] .tile`);
        if (layout.layout !== 'sheet') first?.scrollIntoView({ block: 'nearest' });
        // The chosen chip is in sight in its row.
        content.querySelector<HTMLElement>('[data-a="family"].on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        break;
      }
      case 'brush-design':
      case 'brush-finish':
      case 'brush-colour':
      case 'brush-size': {
        const field = a.slice(6) as keyof Kind;
        // Another design brings its own finishes: the finish is kept where the design stands in it, else it falls to the design's first.
        const fitted = fitKind({ ...shownKind(state()), [field]: v } as Kind, cat);
        const change = { [field]: v, finish: fitted.finish } as Partial<Kind>;
        // Decision (1519), 4: a press changes a ball only when the visitor pressed that ball and it has a place in
        // the window (src/ui/steps.ts, restyles).
        const on = restyles(state(), !!host.film);
        if (on !== null) commit(applyRestyle(d, on, change, ctx));
        // Decision (1528), 3.c: a press always sets that part of the brush, fitted to the brush's own design. In the
        // film a press with an ornament selected leaves the brush, as it always did.
        if (brushTakes(on !== null, !!host.film)) brush = fitKind({ ...brush, [field]: v } as Kind, cat);
        if (on === null) {
          if (field === 'design') family = familyOf(brush.design, cat);
          drawContent();
        }
        break;
      }
      case 'fill': {
        const o = applyFill(d, shownKind(state()), ctx);
        commit(o);
        say(o.added > 0 ? copy.added.fillAdded(o.added) : copy.added.treeFull);
        break;
      }
      case 'surprise':
        turn += 1;
        commit(applySurprise(d, view.step, turn, ctx));
        break;
      case 'next': {
        const next = cat.steps[cat.steps.indexOf(view.step) + 1];
        if (next) setStep(next);
        else {
          letGo();
          host.changeView({ photo: true, selected: null });
          openFrame();
        }
        drawView();
        if (next) content.querySelector<HTMLElement>('[data-a="next"]')?.focus({ preventScroll: true });
        else $('#btn-back').focus();
        break;
      }
      case 'undo':
        store.undo();
        break;
      case 'redo':
        store.redo();
        break;
      case 'lightsOut':
        host.changeView({ lightsOut: !view.lightsOut });
        drawView();
        break;
      case 'photo':
        letGo();
        host.changeView({ photo: true, selected: null });
        openFrame();
        drawView();
        $('#btn-back').focus();
        break;
      case 'back':
        host.changeView({ photo: false });
        drawView();
        app.querySelector<HTMLElement>('#hud-tr [data-a="photo"]')?.focus();
        break;
      case 'frame':
        frameRule = FRAME_RULE_PICKED;
        host.changeView({ photoFrame: v });
        drawView();
        app.querySelector<HTMLElement>(`#frames [data-v="${v}"]`)?.focus();
        break;
      case 'share':
        void share();
        break;
      case 'save':
        void save();
        break;
      case 'full':
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen?.().catch(() => undefined);
        break;
      case 'zoom': {
        firstGesture();
        const next = keyed(view, v);
        if (next) host.changeView(next);
        drawView();
        break;
      }
      case 'startOver':
        openAsk(el);
        break;
      case 'filmShot': {
        // The page holds its loop on the film from this shot's first frame to its last, then the view comes back.
        const frame = Number(v);
        try {
          if (Number.isFinite(frame)) host.playFilm?.(frame);
        } catch {
          // A scene that cannot draw the film: the menu stays as it was.
        }
        drawMenu();
        break;
      }
      case 'filmEnd':
        host.playFilm?.(null);
        drawMenu();
        break;
      case 'askNo':
        closeAsk();
        break;
      case 'askYes':
        closeAsk();
        commit(applyStartOver(ctx));
        // Start over lands on the second step of the whole row (Tree), the first where Themes has left it (Lights
        // where Tree has left too, decision (1528), 5.b).
        setStep(cat.steps.includes(THEMES_STEP) ? (cat.steps[1] ?? cat.steps[0]!) : cat.steps[0]!);
        break;
      case 'sel-remove':
        armed = null;
        if (view.selected !== null) {
          commit(applyRemove(d, view.selected));
          host.changeView({ selected: null });
        }
        drawBars();
        break;
      case 'sel-move':
        // Move waits for the next click on the tree; pressed again it lets go.
        armed = armed?.kind === 'move' || view.selected === null ? null : { kind: 'move', from: view.selected };
        keyCarry = null;
        drawBars();
        // By keys (the marker is on the tree): the focus goes back to the tree, where the arrows carry the ornament.
        if (armed && keyAt !== null) {
          keyAt = armed.from;
          host.focusTree?.();
          // Move was pressed by keys: the hint on the tree is the keys' from the first moment.
          treeInput = 'keys';
          drawBars();
          speak(copy.added.keys.carrying);
        }
        break;
      case 'sel-copy': {
        // Copy arms the next click on the tree with an ornament like this one; pressed again it lets go.
        const now = view.selected === null ? undefined : d.ornaments.find((o) => o.at === view.selected);
        if (armed?.kind === 'copy' || !now) armed = null;
        else {
          const { at: _at, ...like } = now;
          armed = { kind: 'copy', like };
        }
        drawBars();
        break;
      }
      default:
        break;
    }
  }

  // ---------- listeners ----------
  /**
   * The control a touch at a point of the window presses. A control drawn smaller than the least touch size
   * (config, screens.minTouchPx) takes touches over a box of that size round its middle; where two such boxes meet,
   * the control whose drawn edge is nearer takes the touch, so neighbours share the gap between them by halves.
   * The look check measures touch targets by asking this (tools/ui-shots.mjs).
   */
  function controlAt(x: number, y: number): HTMLElement | null {
    const top = document.elementFromPoint(x, y) as HTMLElement | null;
    if (!top || !app.contains(top)) return null;
    const direct = top.closest<HTMLElement>('button, input, [role="switch"]');
    if (direct) return direct;
    const group = top.closest<HTMLElement>('#ask, #photo, #panel, .hud');
    if (!group) return null;
    const half = config.screens.minTouchPx / 2;
    let best: HTMLElement | null = null;
    let near = Infinity;
    for (const el of $$<HTMLElement>('button, input', group)) {
      if ((el as HTMLButtonElement).disabled) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      // What shows of the control: its box cut by every box it scrolls in. A part scrolled out of sight takes no touch.
      let left = r.left;
      let top = r.top;
      let right = r.right;
      let bottom = r.bottom;
      for (let p = el.parentElement; p && p !== app; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (cs.display === 'contents' || (cs.overflowX === 'visible' && cs.overflowY === 'visible')) continue;
        const c = p.getBoundingClientRect();
        left = Math.max(left, c.left);
        top = Math.max(top, c.top);
        right = Math.min(right, c.right);
        bottom = Math.min(bottom, c.bottom);
      }
      if (right - left < 1 || bottom - top < 1) continue;
      const cx = (left + right) / 2;
      const cy = (top + bottom) / 2;
      if (Math.abs(x - cx) > Math.max((right - left) / 2, half) || Math.abs(y - cy) > Math.max((bottom - top) / 2, half)) continue;
      const dx = Math.max(left - x, 0, x - right);
      const dy = Math.max(top - y, 0, y - bottom);
      const d = dx * dx + dy * dy;
      if (d >= near) continue;
      best = el;
      near = d;
    }
    return best;
  }
  (app as HTMLElement & { controlAt?: typeof controlAt }).controlAt = controlAt;

  /** A zoom button shown as not to be had: a press on it does nothing and moves no focus. */
  const dimmed = (el: Element | null): boolean => !!el?.closest('.pill.zoom [aria-disabled="true"]');
  const onDimDown = (e: MouseEvent): void => {
    if (dimmed(e.target as Element | null)) e.preventDefault();
  };
  const onClick = (e: MouseEvent): void => {
    const target = e.target as HTMLElement | null;
    if (!target || !app.contains(target)) return;
    let el = target.closest<HTMLElement>('[data-a]');
    // Decision (1524), 3: a tap that began on the picture never presses the bar, whatever stands under its click.
    if (el && !barTakes(el, e)) return;
    // A touch beside a small control presses it. A key press on a control has no point and is the control's own.
    if (!el && !target.closest('button, input, label') && (e.clientX !== 0 || e.clientY !== 0)) {
      const near = controlAt(e.clientX, e.clientY);
      if (near instanceof HTMLInputElement) {
        // A colour well opens as if it was touched; a slider is the browser's own and is given its size in the style sheet.
        if (near.type === 'color') near.click();
        return;
      }
      el = near?.closest<HTMLElement>('[data-a]') ?? null;
      if (el && !barTakes(el, e)) return;
      if (el && !(el as HTMLButtonElement).disabled && !dimmed(el)) el.focus({ preventScroll: true });
    }
    if (!el || el instanceof HTMLInputElement) return;
    if ((el as HTMLButtonElement).disabled) return;
    // A zoom button shown as not to be had does nothing.
    if (dimmed(el)) return;
    host.touch();
    act(el);
  };
  const onInput = (e: Event): void => {
    const el = e.target as HTMLInputElement | null;
    if (!el || !el.dataset.a) return;
    host.touch();
    const a = el.dataset.a;
    const d = store.get();
    // The amount slider runs over its stops by their place (src/ui/amount.ts); the two others over their own numbers.
    if (a === 'lights') {
      const stops = lightStops(cat, d.bulb);
      const lights = stops[Math.min(stops.length - 1, Math.max(0, Math.round(Number(el.value))))]!;
      el.setAttribute('aria-valuetext', amountText({ bulb: d.bulb, lights }));
      commit(applyEdit(d, { lights }, ctx), a);
    } else if ((SLIDERS as readonly string[]).includes(a)) commit(applyEdit(d, { [a]: Number(el.value) }, ctx), a);
    else if (a === 'customLight') commit(applyEdit(d, { lightColour: 'custom', customLight: el.value.toUpperCase() }, ctx), a);
    else if (a === 'brush-custom') {
      const colour = el.value.toUpperCase();
      const on = restyles(state(), !!host.film);
      if (on !== null) commit(applyRestyle(d, on, { colour }, ctx), a);
      if (brushTakes(on !== null, !!host.film)) brush = { ...brush, colour };
    }
  };
  const onChange = (e: Event): void => {
    const el = e.target as HTMLInputElement | null;
    if (!el || !el.dataset.a) return;
    store.commit();
    if (el.type === 'color') drawContent(true);
  };
  const onKey = (e: KeyboardEvent): void => {
    // A key the tree took for itself (hanging by keys: Escape puts a carried ornament back) is not taken twice.
    if (loading || e.defaultPrevented) return;
    const typing = e.target instanceof HTMLInputElement && e.target.type === 'text';
    if (e.key === 'Escape') {
      if (!ask.hidden) closeAsk();
      else if (!menu.hidden) closeMenu();
      else if (host.view().photo) act($('#btn-back'));
      else if (armed) {
        armed = null;
        drawBars();
      } else if (host.view().selected !== null) host.changeView({ selected: null });
      return;
    }
    if (typing) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) store.redo();
      else store.undo();
      return;
    }
    // The review menu opens with a key, never by a control in the tab order.
    if (e.key === '`' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (menu.hidden) {
        menu.hidden = false;
        drawMenu();
      } else closeMenu();
    }
  };
  let resizeTimer = 0;
  const onResize = (): void => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      setLayout();
      if (loading) {
        buildStrand($('#strand'), layout);
        run.draw();
      }
      drawn = '';
      drawView(true);
    }, 60);
  };
  app.addEventListener('click', onClick);
  app.addEventListener('focusin', onFocusIn);
  document.addEventListener('focusin', onAnyFocus);
  document.addEventListener('focusout', onAnyFocus);
  app.addEventListener('pointerdown', onPressIn);
  app.addEventListener('mousedown', onDimDown);
  rail.addEventListener('scroll', railFade, { passive: true });
  app.addEventListener('pointerdown', onGrabDown);
  app.addEventListener('pointermove', onGrabMove);
  app.addEventListener('pointerup', onGrabUp);
  app.addEventListener('pointercancel', onGrabUp);
  app.addEventListener('input', onInput);
  app.addEventListener('change', onChange);
  // The full screen button says whether the page fills the screen, however it came to (the button, a key, Escape).
  const onFull = (): void => {
    app.querySelector('[data-a="full"]')?.setAttribute('aria-pressed', String(!!document.fullscreenElement));
  };
  if (!host.film) {
    window.addEventListener('pointerdown', onAnyDown, { capture: true, passive: true });
    window.addEventListener('pointermove', onAnyMove, { capture: true, passive: true });
    window.addEventListener('pointerup', onAnyUp, { capture: true, passive: true });
    window.addEventListener('pointercancel', onAnyUp, { capture: true, passive: true });
    window.addEventListener('pointerout', onAnyOut, { capture: true, passive: true });
    window.addEventListener('wheel', onAnyWheel, { capture: true, passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    sheetWatch?.observe($('#panel'));
    document.addEventListener('fullscreenchange', onFull);
    onFull();
    // A browser that says it cannot fill the screen (a phone's) shows no press for it.
    if (document.fullscreenEnabled === false) app.querySelector<HTMLElement>('[data-a="full"]')?.setAttribute('hidden', '');
  }

  setLayout();
  if (host.film) {
    // The film: no preloader, the film's own window, and nothing that moves by itself (src/ui/ui.css, .film).
    loading = false;
    $('#loader').remove();
    app.classList.add('film');
    app.style.width = `${host.film.width}px`;
    app.style.height = `${host.film.height}px`;
  } else {
    buildStrand($('#strand'), layout);
    run.bind($('#loader'));
  }
  void panel;

  return {
    root: app,
    reach(step, ok = true) {
      if (!ok) return run.fail(step);
      // Nothing is mounted before the script is in: a page that made its own preloader here counts that step now.
      if (step !== 'script') run.reach('script');
      run.reach(step);
    },
    progress(p) {
      run.hold(p);
    },
    waiting(on) {
      run.line(on ? copy.loader.finest : null);
    },
    open(rest = 0) {
      if (!loading || opening) return;
      opening = true;
      const fade = (): void => {
        loading = false;
        const loader = $('#loader');
        loader.style.display = 'grid';
        drawView(true);
        loader.classList.add('out');
        goneTimer = window.setTimeout(() => {
          loader.remove();
          // The room's light did not come: the page is open, and the visitor is told once the preloader has gone.
          if (run.failed() === 'light') say(copy.loader.lightFailed);
        }, 950);
      };
      // The opening waits for the travel: the last bulb is lit before the preloader goes.
      run.settled(() => {
        if (rest > 0) openTimer = window.setTimeout(fade, rest);
        else fade();
      });
    },
    frame() {
      if (!loading) drawView();
      if (!menu.hidden) drawMenu();
    },
    redraw() {
      drawn = '';
      drawView(true);
    },
    loading(action, value, share) {
      const before = busyOf(busy, action, value);
      busy = withBusy(busy, action, value, share);
      markBusy();
      // Said once at the start and once at the end, by the card's name from the lists: the card may be on a step
      // that is not open (a theme starts the load of a tree; the visitor walks on while a room loads).
      // An end is said only if the design still holds the card: the scene ends a load it let go the same way.
      const said = busySaid(before, share, busyStill(held(), action, value));
      const name = said ? busyName(busyNames, action, value) : '';
      if (said && name) $('#say').textContent = said === 'start' ? copy.added.cardLoading(name) : copy.added.cardReady(name);
    },
    key: onTreeKey,
    click: onTree,
    grab(x, y) {
      // A press of the pointer or a finger on the picture: the hint is the pointer's again.
      treeInput = 'pointer';
      if ($('#hint').hasAttribute('data-keys')) drawBars();
      if (!clear()) return false;
      const at = host.pick?.(x, y) ?? null;
      if (at === null || !store.get().ornaments.some((o) => o.at === at)) return false;
      // Decision (1185), A.1: outside the Ornaments step a drag turns the tree; in it a finger carries the selected ball alone.
      // Decision (1413): the ball just hung is not carried until a press of its own has chosen it. The drag turns the tree.
      // Decision (1426), 3: so with the ball Move's placing tap has just put down.
      if (at === justHung(fresh, host.view().step, host.view().selected)) return false;
      if (!mayCarry(host.view().step, lastPointer, host.view().selected, at)) return false;
      carried = { from: at, to: at, design: store.get() };
      return true;
    },
    carry(x, y) {
      if (!carried) return;
      const at = host.pick?.(x, y) ?? null;
      if (at === null || at === carried.to) return;
      // Carried over another ornament it stays where it is; over a free hang point it goes there.
      const d = store.get();
      if (at !== carried.from && d.ornaments.some((o) => o.at === at)) return;
      const o = applyMove(d, carried.from, at, ctx);
      if (o.at < 0) return;
      carried = { from: carried.from, to: o.at, design: o.design };
      if (host.view().selected !== null) host.changeView({ selected: null });
      host.play(o.design, 'edit');
    },
    drop(x, y) {
      const c = carried;
      carried = null;
      if (!c) return;
      if (x === null || y === null || c.to === c.from) {
        // Lost, or back where it began: nothing is kept, and the tree is shown as it is.
        host.play(store.get(), 'edit');
        selectHung(c.from);
        return;
      }
      armed = null;
      commit(outcomeOfMove(c.design));
      selectHung(c.to);
      drawBars();
    },
    dispose() {
      noticeOff();
      run.stop();
      window.clearTimeout(openTimer);
      window.clearTimeout(goneTimer);
      for (const t of capTimers) window.clearTimeout(t);
      stop();
      pictures.stop();
      app.removeEventListener('click', onClick);
      app.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusin', onAnyFocus);
      document.removeEventListener('focusout', onAnyFocus);
      app.removeEventListener('pointerdown', onPressIn);
      app.removeEventListener('mousedown', onDimDown);
      app.removeEventListener('pointerdown', onGrabDown);
      app.removeEventListener('pointermove', onGrabMove);
      app.removeEventListener('pointerup', onGrabUp);
      app.removeEventListener('pointercancel', onGrabUp);
      rail.removeEventListener('scroll', railFade);
      app.removeEventListener('input', onInput);
      app.removeEventListener('change', onChange);
      window.removeEventListener('pointerdown', onAnyDown, { capture: true });
      window.removeEventListener('pointermove', onAnyMove, { capture: true });
      window.removeEventListener('pointerup', onAnyUp, { capture: true });
      window.removeEventListener('pointercancel', onAnyUp, { capture: true });
      window.removeEventListener('pointerout', onAnyOut, { capture: true });
      window.removeEventListener('wheel', onAnyWheel, { capture: true });
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      sheetWatch?.disconnect();
      document.removeEventListener('fullscreenchange', onFull);
      app.remove();
    },
  };
}
