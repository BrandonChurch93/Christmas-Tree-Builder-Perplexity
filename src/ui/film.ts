// The interface in the film. The film's interface shots draw the real interface over the picture: for each frame the
// film hands over what the interface shows at that moment (src/film/interfaceCues.ts), the design and the time, and
// `show` sets the whole interface from that frame alone. It is the same panel a visitor sees, drawn by the same mount
// (src/ui/mount.ts), in the wide layout of a window of 1920 by 1080 CSS pixels whatever the size of the capture.
//
// Nothing here keeps time: no timer, no style transition, no animation. What moves is worked out from the numbers of
// the frame (the seconds since a choice was picked, the seconds since the camera button was pressed), so the same
// frame asked twice, or after any other frame, gives the same pixels.
//
// filmShown is the rule from the film's state to what is shown, with no page in it (tests/ui-film.test.ts).
import type { Design } from '../app/design';
import { openingView, type View } from '../app/view';
import type { DesignStore } from '../app/history';
import type { Config } from '../core/config';
import { fontsReady } from './fonts';
import { mountUi, type Ui } from './mount';

/** What the interface shows at a moment of the film, as the film gives it (InterfaceState in src/film/interfaceCues.ts). */
export interface FilmUiState {
  shot: string;
  /** The open step: the catalogue's name for it, or a word of that name ("light" for Lights). Null: no panel. */
  step: string | null;
  /** The choice the newest cue picked. `at` is the hang point of the ornament it picked, when the film names one. */
  picked: { index: number; id: string | null; words: string; ageSeconds: number; at?: number | null } | null;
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
/** Seconds the camera button takes to go in once it is pressed. It stays in for as long as the press runs. */
export const PRESS_IN = 0.08;
/** Seconds the tag takes to come up on an ornament once it is picked. */
export const TAG_IN = 0.2;

export type FilmShows = 'nothing' | 'panel' | 'lightsOut' | 'photoButton';

/** What is drawn for one frame of the film. */
export interface FilmShown {
  shows: FilmShows;
  /** The open step by the catalogue's name, with `panel`. */
  step: string | null;
  lightsOut: boolean;
  /** How far the camera button is pressed in: 0 not at all, 1 fully. */
  press: number;
  /** The tag on the picked ornament: its words, the hang point when the film names it, and how far it has come up (0 to 1). */
  tag: { words: string; at: number | null; share: number } | null;
}

const NOTHING: FilmShown = { shows: 'nothing', step: null, lightsOut: false, press: 0, tag: null };
const share = (seconds: number, over: number): number => (seconds <= 0 ? 0 : seconds >= over ? 1 : seconds / over);

/** The catalogue's step a word names: the same name, the same letters in another case, or a name that holds the word. */
export function stepNamed(word: string, steps: readonly string[]): string | null {
  const low = word.trim().toLowerCase();
  if (low === '') return null;
  return steps.find((s) => s === word) ?? steps.find((s) => s.toLowerCase() === low) ?? steps.find((s) => s.toLowerCase().includes(low)) ?? null;
}

/**
 * The rule. No state: the interface takes no pixel. A step: the panel open on it, and on the Ornaments step the tag
 * on the picked ornament. No step: only the control the shot is about. A step the catalogue does not have is a fault
 * of the cut, and is said out loud rather than drawn as something else.
 */
export function filmShown(ui: FilmUiState | null, steps: readonly string[]): FilmShown {
  if (!ui) return NOTHING;
  if (ui.step !== null) {
    const step = stepNamed(ui.step, steps);
    if (!step) throw new Error(`film interface: shot ${ui.shot} opens the step "${ui.step}", which the catalogue does not have`);
    const tagged = ui.picked !== null && step.toLowerCase().includes('ornament');
    const tag = tagged && ui.picked ? { words: ui.picked.words, at: typeof ui.picked.at === 'number' ? ui.picked.at : null, share: share(ui.picked.ageSeconds, TAG_IN) } : null;
    return { shows: 'panel', step, lightsOut: ui.lightsOut, press: 0, tag };
  }
  if (PHOTO_SHOTS.includes(ui.shot) || ui.pressedFor !== null) {
    return { shows: 'photoButton', step: null, lightsOut: ui.lightsOut, press: ui.pressedFor === null ? 0 : share(ui.pressedFor, PRESS_IN), tag: null };
  }
  return { shows: 'lightsOut', step: null, lightsOut: ui.lightsOut, press: 0, tag: null };
}

/** How much the interface is scaled to fill a capture of this size, and where its top left corner goes. */
export function filmFit(width: number, height: number): { scale: number; left: number; top: number } {
  const scale = Math.min(width / FILM_WINDOW.width, height / FILM_WINDOW.height);
  return { scale, left: (width - FILM_WINDOW.width * scale) / 2, top: (height - FILM_WINDOW.height * scale) / 2 };
}

export interface FilmHost {
  config: Config;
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
    const shown = filmShown(frame.ui, cat.steps);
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
    root.style.setProperty('--film-press', String(shown.press));
    root.style.setProperty('--film-tag', String(shown.tag ? shown.tag.share : 0));
    ui.redraw(shown.tag ? shown.tag.words : null);
    // The frame is taken only once the styles are worked out and every face is in.
    void root.offsetHeight;
    await fontsReady();
  };
}
