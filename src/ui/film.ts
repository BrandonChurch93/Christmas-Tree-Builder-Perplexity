// The interface in the film. The film's interface shots draw the real interface over the picture: for each frame the
// film hands over what the interface shows at that moment (src/film/interfaceCues.ts), the design and the time, and
// `show` sets the whole interface from that frame alone. It is the same panel a visitor sees, drawn by the same mount
// (src/ui/mount.ts), in the wide layout of a window of 1920 by 1080 CSS pixels whatever the size of the capture.
//
// Nothing here keeps time: no timer, no style transition, no animation. What moves is worked out from the numbers of
// the frame (the seconds since a choice was picked, whether the camera button has been pressed), so the same
// frame asked twice, or after any other frame, gives the same pixels. The tag comes up on a picked ornament and the
// ring lands on a picked card this way.
//
// The pictures on the tiles and swatches are the one thing a fresh page has not got yet when its first frame is
// asked: a visitor's page loads them lazily. The film asks for all of them at once and waits until each stands whole
// or has failed, so that the first asking of a frame shows what every later asking shows (src/ui/film-pictures.ts,
// which holds the one cap on that wait).
//
// filmShown is the rule from the film's state to what is shown, with no page in it (tests/ui-film.test.ts).
import type { Design } from '../app/design';
import { openingView, type View } from '../app/view';
import type { DesignStore } from '../app/history';
import type { Config } from '../core/config';
import { picturesStand } from './film-pictures';
import { fontsReady } from './fonts';
import { mountUi, type Ui } from './mount';

/** What the interface shows at a moment of the film, as the film gives it (InterfaceState in src/film/interfaceCues.ts). */
export interface FilmUiState {
  shot: string;
  /** The open step: the catalogue's name for it, or a word of that name ("light" for Lights). Null: no panel. */
  step: string | null;
  /**
   * The choice the newest cue picked. `at` is the hang point of the ornament it picked, when the film names one.
   * `words` is the cue sheet's own line for that cue: a note for the makers of the film, never drawn on the page.
   * `index` is the cue's place among the cues of its shot.
   */
  picked: { index: number; id: string | null; words: string; ageSeconds: number; at?: number | null } | null;
  /** The catalogue id the pick before the newest named: the card that is left. Null or absent: no card is left. */
  pickedBefore?: string | null;
  lightsOut: boolean;
  photo: boolean;
  /** Seconds since the camera button was pressed; null before it. */
  pressedFor: number | null;
}

export interface FilmFrame {
  ui: FilmUiState | null;
  design: Design;
  seconds: number;
}

/** The window the interface is laid out in, in CSS pixels: the wide layout at its own size. */
export const FILM_WINDOW = { width: 1920, height: 1080 } as const;
/** The shots with no panel that are about the camera button. Every other shot with no panel is about the lights out switch. */
export const PHOTO_SHOTS: readonly string[] = ['S20'];
/** Seconds the tag takes to come up on an ornament once it is picked. */
export const TAG_IN = 0.2;

export type FilmShows = 'nothing' | 'panel' | 'lightsOut' | 'photoButton';

/** What is drawn for one frame of the film. */
export interface FilmShown {
  shows: FilmShows;
  /** The open step by the catalogue's name, with `panel`. */
  step: string | null;
  lightsOut: boolean;
  /**
   * The tag on the picked ornament: the hang point when the film names it, and how far it has come up (0 to 1). It
   * holds no words: the page writes the ornament's own name on it, as it does for a visitor (src/ui/mount.ts).
   */
  tag: { at: number | null; share: number } | null;
}

const NOTHING: FilmShown = { shows: 'nothing', step: null, lightsOut: false, tag: null };
// The age comes from frame times taken from one another, so the frame that ends a coming in can fall a hair short of
// it (frame 606 of shot 7: 0.19999999999999929 s of 0.2). A share a hair short of whole is a marker a hair short of
// whole, which the browser draws by another path than a whole one; within a billionth of a second it is whole.
const WHOLE_WITHIN = 1e-9;
const share = (seconds: number, over: number): number => (seconds <= 0 ? 0 : seconds >= over - WHOLE_WITHIN ? 1 : seconds / over);

/** The catalogue's step a word names: the same name, the same letters in another case, or a name that holds the word. */
export function stepNamed(word: string, steps: readonly string[]): string | null {
  const low = word.trim().toLowerCase();
  if (low === '') return null;
  return steps.find((s) => s === word) ?? steps.find((s) => s.toLowerCase() === low) ?? steps.find((s) => s.toLowerCase().includes(low)) ?? null;
}

/**
 * The rule. No state: the interface takes no pixel. A step: the panel open on it, and on the Ornaments step the tag
 * on the picked ornament. No step: only the control the shot is about. Once the photo is taken the print stands in
 * the picture and the interface takes no pixel: the film gives the seconds since the camera button was pressed
 * (pressedFor: 0 on the frame of the photo, more on every frame after it), and from the first frame after the photo
 * nothing is drawn. A step the catalogue does not have is a fault of the cut, and is said out loud rather than drawn
 * as something else.
 */
export function filmShown(ui: FilmUiState | null, steps: readonly string[], wholeSteps?: readonly string[]): FilmShown {
  if (!ui) return NOTHING;
  if (ui.pressedFor !== null && ui.pressedFor > 0) return NOTHING;
  if (ui.step !== null) {
    const step = stepNamed(ui.step, steps);
    // A step the panel's list has dropped and the whole catalogue has (the Themes step under the release list,
    // decision (791)): no panel is drawn and the shot does not break. A step neither has is still a fault of the cut.
    if (!step && wholeSteps && stepNamed(ui.step, wholeSteps)) return NOTHING;
    if (!step) throw new Error(`film interface: shot ${ui.shot} opens the step "${ui.step}", which the catalogue does not have`);
    const tagged = ui.picked !== null && step.toLowerCase().includes('ornament');
    // The tag comes up when the pick changes, as on a visitor's page, and then stands. The film picks one ornament in
    // a shot (PICKING_SHOT, src/scenes/filmDriver.ts), so the pick changes at the shot's first cue alone: a later cue
    // of the shot keeps the same ornament, and the tag stands whole through it.
    const tag = tagged && ui.picked ? { at: typeof ui.picked.at === 'number' ? ui.picked.at : null, share: ui.picked.index > 0 ? 1 : share(ui.picked.ageSeconds, TAG_IN) } : null;
    return { shows: 'panel', step, lightsOut: ui.lightsOut, tag };
  }
  if (PHOTO_SHOTS.includes(ui.shot) || ui.pressedFor !== null) return { shows: 'photoButton', step: null, lightsOut: ui.lightsOut, tag: null };
  return { shows: 'lightsOut', step: null, lightsOut: ui.lightsOut, tag: null };
}

/** Seconds the ring of a picked card takes to land: the live page's own time (ui.css, the tile's ring). */
export const RING_IN = 0.16;
/** The ring of a card not picked and of the picked card, as ui.css draws them: the width in CSS pixels, and red, green, blue and alpha. */
export const RING_FROM = { width: 1, colour: [255, 255, 255, 0.08] } as const;
export const RING_TO = { width: 2, colour: [217, 174, 106, 1] } as const;
/** The cards the film's cue can name by id (the lists read in src/film/interfaceCues.ts), by the action their tile holds. */
export const RING_CARDS: readonly string[] = ['lightColour', 'theme', 'species', 'motion'];
/** What can bear the ring in the panel: a card, or a name of the motion picker (decision (798), point 5). */
export const RING_BEARERS = '#panel .tile, #panel .seg.motion button';

/** The live page's `ease`, cubic-bezier(.25, .1, .25, 1): how far a change has come at a share of its time. */
export function ease(part: number): number {
  if (part <= 0) return 0;
  if (part >= 1) return 1;
  const curve = (t: number, a: number, b: number): number => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
  // The curve's own time for this share of the seconds, found by halving: the same answer on every machine.
  let low = 0;
  let high = 1;
  for (let i = 0; i < 52; i += 1) {
    const mid = (low + high) / 2;
    if (curve(mid, 0.25, 0.25) < part) low = mid;
    else high = mid;
  }
  return curve((low + high) / 2, 0.1, 1);
}

/** The ring of the picked card while it lands. */
export interface FilmRing {
  /** The catalogue id of the card. */
  id: string;
  /** The ring's width in CSS pixels. */
  width: number;
  /** The ring's colour, as the style sheet takes it. */
  colour: string;
}

const round = (n: number, places: number): number => Math.round(n * places) / places;

/**
 * The ring at an age: the page's own change from the pale ring to the gold one, drawn from the seconds since the pick.
 * The colours are mixed the way the page mixes them (each colour weighed by its alpha). Null from RING_IN on: the
 * style sheet's own rule draws the ring, and the picture is the one with no landing.
 */
export function ringAt(ageSeconds: number): { width: number; colour: string } | null {
  return ringBetween(RING_FROM, RING_TO, ageSeconds);
}

/**
 * The ring of the card that is left, at an age: the same change run the other way, from the gold ring to the pale
 * one, over the same seconds and by the same ease, as the page does it. Null from RING_IN on: the style sheet's
 * rule for a card not picked draws the pale ring.
 */
export function ringLeftAt(ageSeconds: number): { width: number; colour: string } | null {
  return ringBetween(RING_TO, RING_FROM, ageSeconds);
}

type RingEnd = { readonly width: number; readonly colour: readonly [number, number, number, number] };

function ringBetween(from: RingEnd, to: RingEnd, ageSeconds: number): { width: number; colour: string } | null {
  if (!(ageSeconds < RING_IN)) return null;
  const k = ease(share(ageSeconds, RING_IN));
  const [r0, g0, b0, a0] = from.colour;
  const [r1, g1, b1, a1] = to.colour;
  const alpha = a0 + (a1 - a0) * k;
  const mix = (a: number, b: number): number => round((a * a0 * (1 - k) + b * a1 * k) / alpha, 100);
  return {
    width: round(from.width + (to.width - from.width) * k, 1000),
    colour: `rgba(${mix(r0, r1)},${mix(g0, g1)},${mix(b0, b1)},${round(alpha, 10000)})`,
  };
}

/**
 * The picked card's ring for one frame: only with the panel open, only for a pick that names a card by id, and only
 * while it lands. The tick and the brighter name stand whole from the pick's own frame; only the ring lands.
 */
export function filmRing(ui: FilmUiState | null, steps: readonly string[]): FilmRing | null {
  if (filmShown(ui, steps).shows !== 'panel' || !ui || !ui.picked || ui.picked.id === null) return null;
  const ring = ringAt(ui.picked.ageSeconds);
  return ring ? { id: ui.picked.id, ...ring } : null;
}

/**
 * The ring of the card that is left, for one frame: the card the pick before the newest named, while the newest
 * pick's ring lands on another card. Only with the panel open, only when both picks name a card by id and the two
 * differ. The tick and the brighter name leave on the pick's own frame, as on the page; only the ring goes back.
 */
export function filmRingLeft(ui: FilmUiState | null, steps: readonly string[]): FilmRing | null {
  if (filmShown(ui, steps).shows !== 'panel' || !ui || !ui.picked || ui.picked.id === null) return null;
  const left = ui.pickedBefore ?? null;
  if (left === null || left === ui.picked.id) return null;
  const ring = ringLeftAt(ui.picked.ageSeconds);
  return ring ? { id: left, ...ring } : null;
}

/** How much the interface is scaled to fill a capture of this size, and where its top left corner goes. */
export function filmFit(width: number, height: number): { scale: number; left: number; top: number } {
  const scale = Math.min(width / FILM_WINDOW.width, height / FILM_WINDOW.height);
  return { scale, left: (width - FILM_WINDOW.width * scale) / 2, top: (height - FILM_WINDOW.height * scale) / 2 };
}

export interface FilmHost {
  config: Config;
  /** The steps of the whole catalogue, where `config` holds a list cut from it: a step it has and the list has not draws no panel. */
  wholeSteps?: readonly string[];
  /** Where a hang point is in the page, in CSS pixels (the scene's place), or null. */
  place?(at: number): { x: number; y: number; r: number } | null;
  /** The hang point the scene has selected, when the film does not name one with the pick. */
  selected?(): number | null;
  /** The box of the picture in the page, in CSS pixels. The scene's places are counted from its top left corner. */
  page?(): { left: number; top: number; width: number; height: number };
}

export type FilmShow = (frame: FilmFrame) => Promise<void>;

/** Makes `show`. The interface is mounted the first time a frame asks for it. */
export function createFilmInterface(host: FilmHost): FilmShow {
  const cat = host.config.catalogue;
  let design: Design | null = null;
  let view: View = openingView(cat);
  let ui: Ui | null = null;
  // The files the cap on the pictures' wait has struck in this page: not waited for a second time.
  const givenUp = new Set<string>();
  const page = (): { left: number; top: number; width: number; height: number } => host.page?.() ?? { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };

  // The design of the frame, behind the store's face. The film changes nothing: there is nothing to undo or to keep.
  const store: DesignStore = {
    get: () => design as Design,
    change: () => false,
    commit: () => undefined,
    undo: () => false,
    redo: () => false,
    canUndo: () => false,
    canRedo: () => false,
    reset: () => undefined,
    subscribe: () => () => undefined,
    depth: () => ({ undo: 0, redo: 0 }),
    saved: () => true,
    code: () => '',
  };

  const mount = (): Ui =>
    mountUi({
      config: host.config,
      store,
      view: () => view,
      changeView: () => undefined,
      play: () => undefined,
      touch: () => undefined,
      photo: () => Promise.resolve({ url: '', width: 0, height: 0 }),
      stats: () => ({ fps: 0, level: '', triangles: 0 }),
      // The scene answers in the page's pixels; the interface is laid out in its own window and scaled to the page.
      place: (at) => {
        const p = host.place?.(at) ?? null;
        if (!p) return null;
        const size = page();
        const fit = filmFit(size.width, size.height);
        return { x: (p.x - fit.left) / fit.scale, y: (p.y - fit.top) / fit.scale, r: p.r / fit.scale };
      },
      film: FILM_WINDOW,
    });

  return async (frame) => {
    const shown = filmShown(frame.ui, cat.steps, host.wholeSteps);
    if (shown.shows === 'nothing') {
      // Hidden, and taking no pixel. Nothing is mounted for a film with no interface shot.
      if (ui) ui.root.style.display = 'none';
      return;
    }
    await fontsReady();
    design = frame.design;
    const at = shown.tag ? (shown.tag.at ?? host.selected?.() ?? null) : null;
    view = { ...openingView(cat), step: shown.step ?? view.step, lightsOut: shown.lightsOut, selected: at };
    ui = ui ?? mount();
    const root = ui.root;
    const size = page();
    const fit = filmFit(size.width, size.height);
    root.style.display = '';
    root.style.left = `${size.left + fit.left}px`;
    root.style.top = `${size.top + fit.top}px`;
    root.style.transform = `scale(${fit.scale})`;
    root.dataset.film = shown.shows;
    root.style.setProperty('--film-tag', String(shown.tag ? shown.tag.share : 0));
    ui.redraw();
    // The picked card's ring, set from the frame. No card is marked from RING_IN on, so the frame is the one with no landing.
    const ring = filmRing(frame.ui, cat.steps);
    for (const el of root.querySelectorAll('[data-land]')) el.removeAttribute('data-land');
    if (ring) {
      root.style.setProperty('--film-ring-w', `${ring.width}px`);
      root.style.setProperty('--film-ring-c', ring.colour);
      for (const el of root.querySelectorAll<HTMLElement>(RING_BEARERS)) if (el.classList.contains('on') && el.dataset.v === ring.id && RING_CARDS.includes(el.dataset.a ?? '')) el.setAttribute('data-land', '');
    } else {
      root.style.removeProperty('--film-ring-w');
      root.style.removeProperty('--film-ring-c');
    }
    // The card that is left: its ring goes back over the same frames. It is marked only beside the picked card, in
    // the picked card's own list, and only while it is not the card that is on.
    const left = filmRingLeft(frame.ui, cat.steps);
    for (const el of root.querySelectorAll('[data-left]')) el.removeAttribute('data-left');
    let leaves = false;
    if (left && frame.ui?.picked) {
      const picked = frame.ui.picked.id;
      const tiles = [...root.querySelectorAll<HTMLElement>(RING_BEARERS)].filter((el) => RING_CARDS.includes(el.dataset.a ?? ''));
      const on = tiles.find((el) => el.classList.contains('on') && el.dataset.v === picked);
      for (const el of tiles) {
        if (!on || el.classList.contains('on') || el.dataset.v !== left.id || el.dataset.a !== on.dataset.a) continue;
        el.setAttribute('data-left', '');
        leaves = true;
      }
    }
    if (left && leaves) {
      root.style.setProperty('--film-left-w', `${left.width}px`);
      root.style.setProperty('--film-left-c', left.colour);
    } else {
      root.style.removeProperty('--film-left-w');
      root.style.removeProperty('--film-left-c');
    }
    // Every picture in the markup is asked for at once, and the frame waits until each stands whole or has failed.
    await picturesStand(Array.from(root.querySelectorAll<HTMLImageElement>('img.pic')), givenUp);
    // The frame is taken only once the styles are worked out and every face is in.
    void root.offsetHeight;
    await fontsReady();
  };
}
