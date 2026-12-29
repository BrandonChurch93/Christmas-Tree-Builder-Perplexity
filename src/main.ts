// Entry. The frame interface in the four modes, over one of two scenes: the scene built from a design
// (the default, also with ?scene=blockout) or, with ?scene=test, the Phase 0 heavy test scene.
// Two review addresses of the interface are in the shipped page and change no design: ?loader=62 holds the
// preloader at that share, and ?busy=species:noble:40 holds one card as loading at 40 per cent (src/ui/busy.ts),
// so each can be pictured (node tools/ui-check.mjs --busy laptop).
import { loadConfig, type Config, type FormatName, type LevelName } from './core/config';
import { Renderer } from './core/renderer';
import { createTestScene } from './scenes/testScene';
import { createBlockout } from './scenes/blockout';
import type { AppScene } from './scenes/scene';
import { firstView, visitorsFirstView } from './scenes/themes';
import { canvasFor, createLevelMeter, type Rung } from './scenes/levels';
import { busyFromAddress } from './ui/busy';
import { frameFormat } from './ui/photo';
import { installApi } from './capture/api';
import { budgetFromAddress } from './app/budget';
import { createEaser, type Easer } from './app/easing';
import { installGestures } from './app/input';
import { copy } from './ui/copy';
import { startingDesign } from './app/design';
import { visitorsAddress } from './app/doors';
import { createDesignStore, type DesignStore } from './app/history';
import { dropLinkOnChange } from './app/link';
import { lighterLevel, lostBefore, tabStore, tellDidNotLoad, watchLost } from './app/lost';
import { changeView } from './app/view';
import { runProbe, showProbeCannotDraw } from './app/probe';
import { FILM_RELEASE, filmPanelWhole, heightFall, listHeld, releaseCatalogue, releaseFall } from './app/release';
import { REVIEW_BUILD } from './app/review';
import { DOOR_WAITS_FINEST, FINEST_WAITS_READY, createDoor, doorFromAddress, finestFromAddress, finestOpen, pageLifted, pageMoved, pageSteady, restFloor, restFrame, restReport, stillMark, stillSamples } from './app/rest';
import { followScreen, sharpFromAddress } from './app/sharp';
import { hangLookup } from './scenes/trees';
import { createFilmInterface, type FilmShow } from './ui/film';
import { fontsReady } from './ui/fonts';
import { ROOM_LOADING, roomCount, standingRun } from './ui/loader';
import { mountUi, showCannotDraw, type Ui } from './ui/mount';
import { mountDrawnAt, mountRealUnits } from './ui/units';

type Mode = 'live' | 'capture' | 'autopilot' | 'probe';

declare global {
  interface Window {
    /** Set by the page's first lines (index.html) where they will load the page again. */
    __ctbAgain?: boolean;
    /** Set by the page's first lines (index.html) where they tell the line that the page did not load. */
    __ctbTold?: boolean;
  }
}

const params = new URLSearchParams(location.search);
const note = document.getElementById('note') as HTMLDivElement;
const canvas = document.getElementById('view') as HTMLCanvasElement;

function say(text: string): void {
  // The page's own line that it did not load (index.html marks the note for it) is neither wiped nor written over.
  if (note.hasAttribute('data-told')) return;
  note.textContent = text;
}

/** A finger is the pointer: a phone, a tablet. A mouse or a trackpad is a fine one. */
function coarsePointer(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}

function pickLevel(config: Config): LevelName {
  const asked = params.get('level');
  if (asked === 'high' || asked === 'medium' || asked === 'low') return asked;
  const coarse = coarsePointer();
  const small = Math.min(screen.width, screen.height) < 600;
  void config;
  return coarse ? (small ? 'low' : 'medium') : 'high';
}

function start(): void {
  if (window.__ctbAgain || window.__ctbTold) return;
  // Above: the page's first lines (index.html) heard that a file of the page did not come. Either they will load the
  // page again in 2 seconds, or they have told the line that it did not load. Nothing is built for a page that is
  // going, and nothing is set undressed behind the line.
  // The script is in: the preloader that stands in the page goes to its first mark (src/ui/loader.ts). One held for
  // review stays where it is held.
  if (params.get('loader') === null) standingRun(document)?.reach('script');
  // Decision (819): the room tells of its loads by an event on window, heard from before the scene is built. From the
  // mark before the room's light toward that light's mark the preloader goes by the files done of the whole: a
  // count, never a clock. With no event it stands on its marks as it did. One held for review hears nothing. Heard
  // after the light has come it changes nothing: the value is past it and never goes back.
  const standing = params.get('loader') === null ? standingRun(document) : null;
  if (standing) {
    window.addEventListener(ROOM_LOADING, (told) => {
      const count = roomCount((told as CustomEvent<unknown>).detail);
      if (count) standing.share('light', count.done, count.of);
    });
  }
  let config: Config;
  try {
    config = loadConfig();
  } catch (err) {
    say(String(err instanceof Error ? err.message : err));
    throw err;
  }
  document.title = config.pageTitle;

  const asked = params.get('mode');
  const mode: Mode = asked === 'capture' || asked === 'autopilot' || asked === 'probe' ? asked : 'live';
  document.body.dataset.mode = mode;
  let level: LevelName = mode === 'capture' ? 'high' : pickLevel(config);

  // The designed scene opens unless the page names the test scene.
  const blockout = params.get('scene') !== 'test';
  // The interface is mounted on the live page of the scene built from a design. Every other page stays as it was.
  const withUi = blockout && mode === 'live';
  // A LOST PICTURE (src/app/lost.ts): how many times this visit's page was loaded again after its picture was lost.
  // Such a page starts lighter, by that count alone and never by a word in the address: a level down for each time
  // where the address names none, with no sharp start and no finer make at rest (further down).
  const lostStore = withUi ? tabStore() : null;
  const lostTimes = withUi ? lostBefore(lostStore) : 0;
  if (lostTimes > 0 && params.get('level') === null) level = lighterLevel(level, lostTimes);
  // A page asked with `budget` in its address counts what it draws and holds (src/app/budget.ts, npm run measure -- --budget).
  // The watch is set before the renderer makes its first texture; every other page pays nothing.
  const budget = budgetFromAddress(location.search, window.WebGL2RenderingContext?.prototype, window);
  let renderer: Renderer;
  try {
    if (withUi && !document.createElement('canvas').getContext('webgl2')) throw new Error('no WebGL2');
    renderer = new Renderer(canvas, { keepBuffer: mode === 'capture' });
  } catch (err) {
    // The probe page says in its own text that nothing could be measured (src/app/probe.ts).
    if (mode === 'probe') return showProbeCannotDraw(config, canvas);
    if (!withUi) throw err;
    canvas.remove();
    // A page loaded again after a lost picture that gets no context drew the tree a moment ago: the browser holds
    // the context back. It is told to load the page again, not that it cannot draw.
    if (lostTimes > 0) tellDidNotLoad();
    else showCannotDraw();
    return;
  }
  budget?.watch(renderer.gl);
  // A LOST PICTURE (src/app/lost.ts), the visitor's page alone: from the loss on the canvas is hidden, nothing more
  // is drawn, the preloader does not open, and the page is loaded again clean, a bounded number of times.
  const lost = withUi
    ? watchLost({
        canvas,
        isLost: () => renderer.gl.getContext().isContextLost(),
        store: lostStore,
        hidden: () => document.visibilityState === 'hidden',
        onSeen: (heard) => {
          const seen = (): void => {
            if (document.visibilityState === 'hidden') return;
            document.removeEventListener('visibilitychange', seen);
            heard();
          };
          document.addEventListener('visibilitychange', seen);
        },
        after: (ms, run) => void window.setTimeout(run, ms),
        reload: () => location.reload(),
        tell: () => tellDidNotLoad(),
      })
    : null;
  // A context lost in the renderer's own making is heard here, before anything is built on it.
  lost?.gone();

  // THE HAND-OVER (row 145, src/app/release.ts): the live page is handed the catalogue cut to the release list, and
  // every other page the whole catalogue (the film, the capture, the autopilot and the probe are not a visitor's
  // door). In a review build alone the address word list=whole hands the live page the whole catalogue, for the
  // compare beside the approved sheets. Which list the page holds stands on its body, where a tool can read it.
  const whole = config.catalogue;
  const list = !withUi ? 'whole' : REVIEW_BUILD ? listHeld(location.search, true) : 'release';
  const cat = list === 'release' ? releaseCatalogue(whole, config.defaults) : whole;
  if (withUi) document.body.dataset.list = list;
  // The design a visitor starts from: the link's, then the one kept in this browser, then the first view.
  let store: DesignStore | null = null;
  let firstDesign = firstView(cat, config.defaults, config.seed);
  if (withUi) {
    const hang = hangLookup(config.seed);
    let storage: Storage | null = null;
    try {
      storage = window.localStorage;
    } catch {
      storage = null;
    }
    // A link and the saved copy are coded against the whole catalogue; what such a design holds off the list falls
    // on the list as the store takes it (`releaseFall`, then the repair against the catalogue the page was handed).
    const from = startingDesign({ hash: location.hash, storage }, whole, config.defaults, hang);
    // With no link and no saved copy the page opens on the first view with its garland off (decision (332), point
    // 4); a page with no interface (capture, autopilot, probe, the film) keeps the first view whole.
    firstDesign = from.source !== 'first' ? from.design : visitorsFirstView(cat, config.defaults, config.seed);
    store = createDesignStore(firstDesign, {
      catalogue: cat,
      codes: whole,
      // A design at a height the page no longer offers opens at the page's height, its balls fitted as a switch of
      // the height fitted them (decision (1528), 5.c; src/app/release.ts, heightFall), before the fall of the rest.
      before: cat === whole ? undefined : (raw) => releaseFall(heightFall(raw, whole, cat, config.defaults, config.seed, hang), whole, cat),
      defaults: config.defaults,
      hang,
      storage,
    });
    firstDesign = store.get();
    // A tree opened by a link: the code leaves the address at the first change, and the changed design is saved.
    dropLinkOnChange(store, () => location, history);
  }
  const scene: AppScene = createStudy ? createStudy(config.seed, params.get('study')) : blockout ? createBlockout(config, firstDesign) : createTestScene(renderer.gl, config.seed);

  // The test scene sheds twigs on lighter devices, in step with the triangle budgets in the config.
  const share = config.levels[level].maxTriangles / config.levels.high.maxTriangles;
  if (!blockout && share < 1) {
    scene.scene.traverse((o) => {
      const m = o as import('three').InstancedMesh;
      if (m.isInstancedMesh && m.count > 1000) m.count = Math.floor(m.count * share);
    });
  }

  const api = installApi({ config, canvas, renderer, scene, mode, level });
  // Every page that takes frames waits for the typefaces before its first one (the capture tools await
  // window.__CTB.ready), so letters drawn on a canvas, like the film's end title, are never in a fallback face.
  api.ready = Promise.all([api.ready, fontsReady()]).then(() => undefined);
  // The level the live page starts at is the scene's from its first frame: the scene itself starts at high, and the
  // meter below hands on only a later step down. Without this a page that starts lower keeps the tree's full detail.
  if (mode === 'live') api.setLevel(level);

  if (mode === 'capture') {
    const f = params.get('format');
    api.setFormat(f && f in config.formats ? (f as FormatName) : 'preview');
    say('');
    // The film's interface shots draw the real interface over the picture (src/ui/film.ts). The film asks for it
    // frame by frame through its hook, where the frame interface has one; tools/ui-film.mjs calls it by hand.
    // The film's panel holds the release list always (decision (791); src/app/release.ts, filmPanelWhole): the
    // scene above keeps the whole catalogue. A step the whole catalogue has and the list has not draws no panel.
    const show = createFilmInterface({
      // By the film's own list (decision (1528), 5.e): the visitor's list has lost a height and the Tree step.
      config: filmPanelWhole(location.search) ? config : { ...config, catalogue: releaseCatalogue(config.catalogue, config.defaults, FILM_RELEASE) },
      wholeSteps: config.catalogue.steps,
      place: (at: number, would?: { family: string; size: string }) => scene.place?.(at, would) ?? null,
      selected: () => scene.view?.selected ?? null,
      page: () => canvas.getBoundingClientRect(),
    });
    const hook = (api as unknown as { setFilmInterface?: (show: FilmShow | null) => void }).setFilmInterface;
    if (typeof hook === 'function') hook.call(api, show);
    (window as unknown as { __CTB_FILM_UI?: FilmShow }).__CTB_FILM_UI = show;
    return;
  }

  // The probe page (?mode=probe, src/app/probe.ts): it times the scene at each level and shows the result as text.
  if (mode === 'probe') {
    runProbe({ config, canvas, renderer, scene, level, ready: api.ready, setLevel: (l) => api.setLevel(l) });
    return;
  }

  // Row 157, the sharp start: a live page that names no level starts at the screen's own pixel ratio, up to
  // `levels.sharpStartRatio`, and falls back to its level's own ratio when the meter finds it slow (src/scenes/levels.ts).
  // A level named in the address keeps its own ratio, unless start=sharp stands beside it (src/app/sharp.ts).
  // A page that comes after a lost picture has no sharp start (src/app/lost.ts).
  let sharp = mode === 'live' && lostTimes === 0 && sharpFromAddress(location.search);
  /** The meter's newest step, for the review line; the meter is made further down. */
  let stepOf: () => { fps: number } | null = () => null;
  /** Whether the page began at the sharp start's ratio: a rest may take that ratio again (decision (850), point 5). */
  const sharpStart = sharp;
  /**
   * What the scene and the canvas stand at: the rung the page moves on (`level`, `sharp`), or at rest a finer make
   * (decision (850): src/app/rest.ts has the rule).
   */
  let drawnAt: Rung = { level, sharp };
  /** The real pixels to a CSS pixel the canvas was last fitted at. */
  let drawnRatio = 1;
  /** Tells the review line what the page draws at (src/ui/units.ts); set where the line is mounted. */
  let tellDrawn: (() => void) | null = null;
  const fit = () => {
    const size = canvasFor(config.levels, drawnAt.level, window.devicePixelRatio || 1, window.innerWidth, window.innerHeight, drawnAt.sharp);
    drawnRatio = size.ratio;
    renderer.setSize(size.width, size.height);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    // The live page frames its tree for the window it is shown in. Every other mode keeps the first view's frame.
    if (mode === 'live') scene.setWindow?.({ width: window.innerWidth, height: window.innerHeight });
    tellDrawn?.();
  };
  fit();
  /** From this frame on the scene and the canvas stand at `to`: the scene is told a new level, the canvas a new size, each only where it differs. */
  const drawAs = (to: Rung): void => {
    if (to.level !== drawnAt.level) api.setLevel(to.level);
    drawnAt = { level: to.level, sharp: to.sharp };
    const size = canvasFor(config.levels, to.level, window.devicePixelRatio || 1, window.innerWidth, window.innerHeight, to.sharp);
    if (size.width !== canvas.width || size.height !== canvas.height) fit();
    else {
      drawnRatio = size.ratio;
      tellDrawn?.();
    }
  };
  window.addEventListener('resize', fit);
  // The canvas follows the screen (row 157, (h)): a window dragged to a screen of another pixel ratio gets no resize.
  if (typeof window.matchMedia === 'function') followScreen(window, fit);

  // On the tree, a drag turns it, the wheel or two fingers move closer, and the keys do the same (src/app/gestures.ts).
  // A view moved by a gesture is played, not set, so a lamp fade that is under way carries on. A gesture moves the aim,
  // and each frame the view shown glides to it; left alone, the tree sways a little (src/app/easing.ts). A visitor who
  // asks for reduced motion gets neither: the view shown is the aim.
  let easer: Easer | null = null;
  if (mode === 'live' && scene.view) {
    const e = createEaser({ view: () => scene.view ?? null, play: (v) => api.playView(v) });
    easer = e;
    installGestures(
      canvas,
      {
        view: () => e.view(),
        show: (v) => e.show(v),
        touch: () => e.touch(),
        size: () => ({ width: window.innerWidth, height: window.innerHeight }),
        // A click on the tree, and a drag that starts on an ornament, are the interface's (src/ui/mount.ts).
        // A key with the picture in focus is the interface's first: the arrows step a marker for hanging by keys.
        key: (k, shift) => ui?.key(k, shift) ?? false,
        click: (x, y) => ui?.click(x, y),
        grab: (x, y) => ui?.grab(x, y) ?? false,
        carry: (x, y) => ui?.carry(x, y),
        drop: (x, y) => ui?.drop(x, y),
        // Mend B: where a height on the trunk line is drawn for a stance, for a pinch, a wheel or a double tap that
        // comes closer at the place under the fingers. Spread in, so that this line stands with and without the
        // member lineAt?() of GestureHost, which is the interface builder's to add (src/app/input.ts).
        ...{ lineAt: (s: { tilt: number; closer: number }, h: number): number | null => scene.lineAt?.(s, h) ?? null },
      },
      copy.added.treeLabel,
      // What the keys do is said once when the picture takes the focus (the words stand in the interface's shell).
      withUi ? 'tree-keys' : undefined,
    );
  }
  const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

  /** The page's own entry (window.__CTB) as the film builder's calls stand on it; each may be missing. */
  interface FilmRun { frame: number; shot: string; from: number; to: number }
  interface PageCalls {
    setFree?(free: unknown, at?: number): unknown;
    treeBox?(): { left: number; top: number; right: number; bottom: number } | null;
    playFilm?(frame: number | null, upTo?: 'shot' | 'film'): FilmRun | null;
    filmPlaying?(): FilmRun | null;
  }
  const page = (): PageCalls => (window as unknown as { __CTB?: PageCalls }).__CTB ?? {};
  let ui: Ui | null = null;
  // True where the door of the preloader stands and waits: there the door tells the fir, not the line below it.
  let doorAsks = false;
  let fps = 0;
  let clock = 0;
  if (withUi && store && easer && scene.view) {
    const e = easer;
    const s = store;
    // The scene opens its view on the first step of the whole catalogue. Where that step has left the row (Themes,
    // under the release list) the page opens on the first step of the row it was handed: Lights (Tree has left too, decision (1528), 5).
    if (!cat.steps.includes(scene.view.step)) api.setView({ ...scene.view, step: cat.steps[0]! });
    const start = scene.view;
    ui = mountUi({
      config: cat === whole ? config : { ...config, catalogue: cat },
      store: s,
      view: () => e.view() ?? start,
      // The stance glides to its aim; the step, the selection, lights out and photo mode are played, so the lamps fade.
      changeView: (change) => {
        const next = changeView(e.view() ?? start, change, cat, s.get());
        e.show(next);
        api.playView({ ...next, turn: scene.view?.turn ?? next.turn, tilt: scene.view?.tilt ?? next.tilt, closer: scene.view?.closer ?? next.closer });
      },
      play: (design, cause) => api.play(design, cause),
      focusTree: () => canvas.focus(),
      treeFocused: () => document.activeElement === canvas,
      touch: () => e.touch(),
      // Save image: the guide alone, at the size of the frame's format, as the scene shows it at this moment. Asked
      // at tier preview (row 93): a saved photo averages the tier's jittered samples, as kit/03-METHOD.md has it.
      photo: async (frame) => {
        const shot = await api.photo(frameFormat(frame), 'preview', clock);
        return { url: shot.png, width: shot.width, height: shot.height };
      },
      photoFrame: (rect) => api.setPhotoFrame(rect),
      stats: () => ({ fps, level, triangles: scene.counts.triangles }),
      // Where a hang point is in the window, and which one is under a point of it (src/scenes/pointing.ts).
      place: (at: number, would?: { family: string; size: string }) => scene.place?.(at, would) ?? null,
      // Row 169 (the lead's word (1590), 2b): where the ornament is DRAWN, beside the number above. Spread in, so it stands before the interface's host names it. The film's host above is not handed it: the film keeps the number ((1590), 2e).
      ...{ placeDrawn: (at: number, would?: { family: string; size: string; design?: string | null; finish?: string }) => scene.placeDrawn?.(at, would) ?? null },
      // Row 173: whether a free place lies outside the part of the window left free (the scene's `outside`). Spread in, as above.
      ...{ outside: (at: number, would?: { family: string; size: string; design?: string | null; finish?: string }) => scene.outside?.(at, would) ?? false },
      pick: (x, y) => scene.pick?.(x, y) ?? null,
      // Three hand-offs to the scene and the film, each by its call on the scene or on the page's own entry
      // (window.__CTB). Where a call is not there yet the interface does without: the tree keeps the framing of the
      // sheet at rest, the review menu only lists the shots, and the look's name goes by an estimate of the tree's box.
      setFree: (free) => {
        const own = (scene as { setFree?: (free: unknown, at?: number) => unknown }).setFree;
        if (typeof own === 'function') own.call(scene, free);
        else page().setFree?.(free);
      },
      treeBox: () => page().treeBox?.() ?? null,
      firAt: (at, reach) => scene.firAt?.(at, reach) ?? null,
      filmCan: () => typeof page().playFilm === 'function',
      playFilm: (frame) => page().playFilm?.(frame) ?? null,
      filmPlaying: () => page().filmPlaying?.() ?? null,
    });
    // The review controls (rows 94 and 144): the Real units switch and Measure this device, on the live page of a
    // review build only (src/app/review.ts). A build without the build word mounts neither and does not hold them.
    if (REVIEW_BUILD) mountRealUnits(ui.root, location);
    // Row 157, point 3: the page says what it draws at, beside the review controls, and follows itself as it steps.
    // A review line, in a review build alone, as the controls are.
    if (REVIEW_BUILD) {
      const say = mountDrawnAt(ui.root);
      tellDrawn = () => say({ level: drawnAt.level, width: canvas.width, height: canvas.height, ratio: drawnRatio, stepped: stepOf()?.fps ?? null });
      tellDrawn();
    }
    // Row 71: the scene tells of each load by this call (src/scenes/scene.ts, `SceneLoad`), and its card shows it
    // (src/ui/busy.ts). The scene names the part as the panel names the card. Its share runs from 0 to 1, as the
    // interface's does (src/ui/busy.ts: "the share loaded, from 0 to 1", kept there by `busyShare`), so it goes in as
    // it is; the interface ends a load by a null share. A load the scene cannot measure is shown at nothing until it ends.
    scene.loads = (load) => ui?.loading(load.part, load.value, load.done ? null : load.share ?? 'unmeasured');
    // For review: ?loader=62 holds the preloader at that share, so it can be pictured beside the approved one.
    const held = params.get('loader');
    const holds = held !== null && Number.isFinite(Number(held));
    // The marks of the preloader (src/ui/loader.ts): the scene is built and the interface mounted; then every face is
    // in; then the room's light; then two frames of the tree. A face that cannot be had does not keep a visitor out:
    // the fallback shows, and the step counts as done.
    if (!holds) ui.reach('built');
    const lettered = fontsReady().catch(() => undefined);
    if (!holds) void lettered.then(() => ui?.reach('faces'));
    // The room's light (row 39): the scene is asked until it has nothing more to wait for. False: the light failed.
    const lit = (async (): Promise<boolean> => {
      try {
        for (let wait = scene.ready?.() ?? null; wait; wait = scene.ready?.() ?? null) await wait;
        return true;
      } catch {
        return false;
      }
    })();
    if (!holds) void lit.then((ok) => ui?.reach('light', ok));
    // The preloader goes once the letters are in, the room's light has come or failed, and the tree has been drawn.
    // Only a light that came gives 100 and Ready; after a failed one the page opens from the mark it stands on.
    // The door (decisions (880) point 2, (892) point 3, (894) point 7; src/app/rest.ts): where the rule is on and
    // the fir has answered that it is at work on its finest needles, the last stage waits for its ready word under
    // a line of its own, up to the ceiling; the number does not reach 100 before. A fir that never answered, a
    // failed light, and the word door=open (the tools' pages) open it at once. THE ORDER (decision (917)): the
    // fir compiles inside the one frame after it is told, and nothing paints meanwhile; so the line is painted
    // first and the door tells the fir itself, two animation frames after (createDoor).
    const doorWord = doorFromAddress(location.search);
    const doorWaits = doorWord !== 'open' && (DOOR_WAITS_FINEST || (REVIEW_BUILD && doorWord === 'wait'));
    let door: ReturnType<typeof createDoor> | null = null;
    const opened = (ok: boolean): void => {
      // The preloader is never opened onto a lost picture (src/app/lost.ts): the page is on its way again.
      if (lost?.gone()) return;
      if (frames < 2) {
        requestAnimationFrame(() => opened(ok));
        return;
      }
      if (doorWaits) {
        door ??= createDoor(true, finestWants);
        const told = scene.scene.userData;
        const at = door.frame(ok ? told.finestReady : undefined, performance.now());
        if (at.ask) told.finestWanted = true;
        ui?.waiting(at.line);
        if (!at.open) {
          requestAnimationFrame(() => opened(ok));
          return;
        }
      }
      if (ok) ui?.reach('frames');
      ui?.open(ok && !calm?.matches ? 350 : 0);
    };
    if (holds) {
      const share = Math.min(100, Math.max(0, Number(held)));
      void lettered.then(() => ui?.progress(share));
    } else {
      doorAsks = doorWaits;
      void Promise.all([lettered, lit]).then(([, ok]) => requestAnimationFrame(() => opened(ok)));
    }
    // For review: ?busy=species:noble:40 holds that card as loading at 40 per cent, so the state can be pictured. The
    // scene reports its own loads by the same call and the same names (row 71, above): today a room whose light is
    // still on its way one step after it was asked for; a species and an ornament family have no wait and report none.
    const waits = busyFromAddress(params.get('busy'));
    if (waits) ui.loading(waits.action, waits.value, waits.share);
    const reduce = (): void => scene.setReduced?.(calm?.matches ?? false);
    reduce();
    calm?.addEventListener?.('change', reduce);
  }

  const label = blockout ? 'Blockout. Stand-in shapes, not the look.' : 'Test scene. Stand-in shapes for measuring, not the look.';
  say(ui ? '' : label);
  let first = -1;
  let mark = -1;
  let frames = 0;
  let counted = 0;
  // The visit is watched (src/scenes/levels.ts): the meter is fed the time of every frame and says when the page has
  // to step to a lighter level. A level named in the address stays as named, and so does every page that is not live.
  // Row 157: the meter counts no frame drawn while the preloader stood, a load was waited for or a cue played
  // (`pageSteady`, src/app/rest.ts, says it of the frame before, whose time this is). A fine pointer has its own bar
  // and gives up its sharpness last.
  const meter =
    mode === 'live' && params.get('level') === null
      ? createLevelMeter(config.levels, level, { sharp, fine: !coarsePointer(), devicePixelRatio: () => window.devicePixelRatio || 1 })
      : null;
  if (meter) {
    stepOf = () => meter.stepped;
    // For a check to read (tools/ui-check.mjs --level): what the meter has counted, and where the page stands by it.
    (window as unknown as { __CTB_METER?: () => unknown }).__CTB_METER = () => ({ counted: meter.counted, bar: meter.bar, level: meter.level, sharp: meter.sharp, stepped: meter.stepped, ratio: drawnRatio });
  }
  // Decision (850). A desk page (a fine pointer) rests in a finer make than it moves in; phones and tablets rest
  // as before. For a check and a tool to read: what the rest's rule holds; a review build may lift its floor.
  const desk = mode === 'live' && !coarsePointer();
  const named = params.get('level') !== null;
  // The address word finest (decision (857), point 5 (a)): off holds the word finest off for the visit, in any
  // build; on, in a review build alone, walks the way of a page that names no level also where one is named.
  const finestWord = finestFromAddress(location.search);
  const finestAsked = REVIEW_BUILD && (finestWord === 'on' || finestWord === 'wait');
  // A page that comes after a lost picture rests as one that names its level: on its own rung, with no finer make
  // and no finest needles (src/app/lost.ts).
  const restAs = { named: (named && !finestAsked) || lostTimes > 0, finest: finestWord !== 'off' && lostTimes === 0 };
  // The first finest frame (decision (880), point 2): where the visit waits for the fir, the fir is told once that
  // the visit may rest under finest, and the word stays closed until the fir says ready (src/app/rest.ts).
  const finestWaits = FINEST_WAITS_READY || (REVIEW_BUILD && finestWord === 'wait');
  const finestWants = desk && finestWaits && restAs.finest && !restAs.named;
  if (finestWants && !doorAsks) scene.scene.userData.finestWanted = true;
  if (mode === 'live') (window as unknown as { __CTB_REST?: unknown }).__CTB_REST = { report: () => ({ ...restReport(), moving: { level, sharp }, drawn: drawnAt, ratio: drawnRatio }), ...(REVIEW_BUILD ? { floor: (ms: number | null) => restFloor(ms) } : {}) };
  let lastFrame = -1;
  const loop = (now: number) => {
    // A lost picture ends the frames for good (src/app/lost.ts): a context the browser gives back is not drawn on.
    if (lost?.gone()) return;
    if (first < 0) first = now;
    if (meter && lastFrame >= 0) {
      // The meter counts moving frames only (point 4): a resting frame, however slow, never steps a visitor down.
      const next = meter.push(now - lastFrame, !pageLifted(scene.scene.userData.frameLifted) && pageSteady() && pageMoved());
      if (next !== null) {
        level = next;
        sharp = meter.sharp;
      }
    }
    lastFrame = now;
    const t = (now - first) / 1000;
    easer?.frame(t, calm?.matches ?? false);
    clock = t;
    // The frame's make: the rung the page moves on, or at rest the finest the rest's rule holds open. The hand's
    // first move is answered in this very frame by the moving make (point 6 (c)).
    const dpr = window.devicePixelRatio || 1;
    const rest = desk
      ? restFrame(now, scene, config.levels, canvas, {
          moving: { level, sharp },
          ratio: canvasFor(config.levels, level, dpr, window.innerWidth, window.innerHeight, sharp).ratio,
          at: { named: restAs.named, finest: finestOpen(!restAs.finest, finestWaits, scene.scene.userData.finestReady), sharp: sharpStart, devicePixelRatio: dpr },
          probing: meter !== null && meter.level === null,
          own: drawnAt.level !== level,
        })
      : null;
    const to: Rung = rest ? rest.make : { level, sharp };
    if (to.level !== drawnAt.level || to.sharp !== drawnAt.sharp) drawAs(to);
    const samples = rest ? rest.samples : stillSamples(now, level, scene, config.levels, canvas, drawnRatio);
    // The mark (point 3): one word a frame, set before the render; the word kept is the capture's own.
    if (mode === 'live') scene.scene.userData.frameRest = rest ? rest.make.mark : stillMark();
    renderer.render(scene, { time: t, shutter: 0, samples, frameIndex: frames });
    frames++;
    budget?.frame(t, scene.ornaments?.frame);
    if (ui) {
      if (mark < 0) mark = now;
      else if (now - mark >= 500) {
        fps = ((frames - counted) * 1000) / (now - mark);
        counted = frames;
        mark = now;
      }
      ui.frame();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// The study scene (?scene=study, src/world/study): one part alone on a dark ground. Loaded only when asked for, and
// in a review build alone: the release's script does not ask for it (decision (661), point 4 (a)).
let createStudy: typeof import('./world/study/scene').createStudy | null = null;
// THE CLOSED WORDS (src/app/doors.ts): a release build whose address holds one goes once to the same address without
// it and starts nothing here; the page that comes is a visitor's. A review build starts where it is.
const visitors = visitorsAddress(location);
if (visitors !== null) location.replace(visitors);
else if (REVIEW_BUILD && params.get('scene') === 'study') {
  void import('./world/study/scene').then((m) => {
    createStudy = m.createStudy;
    start();
  });
} else start();
