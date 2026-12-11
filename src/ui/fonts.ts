// The typefaces of the interface, by name, where anything that draws letters can read them: the style sheet names the
// same two (src/ui/ui.css, public/fonts/fonts.css), and a picture drawn on a canvas (the film's end title) reads
// DISPLAY_FAMILY from here so it is lettered in the display face of the interface.
// fontsReady is the promise a page awaits before its first frame, so nothing is drawn in a fallback face.

import raw from '../../config/showcase.json';

/** The face of the controls and the text, as the config names it (`typefaces.interface`). */
export const UI_FAMILY: string = raw.typefaces.interface;
/** The display face (`typefaces.display`): the title of the preloader, the caption of photo mode, the film's end title. */
export const DISPLAY_FAMILY: string = raw.typefaces.display;
/** What stands in when the display face cannot be had, in the order the style sheet names them. */
export const DISPLAY_FALLBACK = "Georgia, 'Times New Roman', serif";

export interface Face {
  family: string;
  weight: number;
}

/** Every face the app serves (public/fonts/fonts.css), all upright. */
export const FACES: readonly Face[] = [
  { family: UI_FAMILY, weight: 300 },
  { family: UI_FAMILY, weight: 400 },
  { family: UI_FAMILY, weight: 500 },
  { family: UI_FAMILY, weight: 700 },
  { family: DISPLAY_FAMILY, weight: 300 },
  { family: DISPLAY_FAMILY, weight: 400 },
];

/** A face as a canvas or document.fonts names it: "400 32px 'Boska'". */
export function fontOf(face: Face, px: number): string {
  return `${face.weight} ${px}px '${face.family}'`;
}

interface FontSet {
  load(font: string): Promise<unknown[]>;
  check(font: string): boolean;
}

let ready: Promise<void> | null = null;

/**
 * Resolves when every face of the app is loaded, and fails naming the first that is not. Asked again it gives the same
 * promise. A page with no font loading at all (a test) resolves at once.
 */
export function fontsReady(doc: { fonts?: FontSet } | undefined = typeof document === 'undefined' ? undefined : (document as unknown as { fonts?: FontSet })): Promise<void> {
  if (ready) return ready;
  const fonts = doc?.fonts;
  if (!fonts) return Promise.resolve();
  ready = Promise.all(FACES.map((f) => fonts.load(fontOf(f, 16)))).then((loaded) => {
    const missing = FACES.filter((f, i) => (loaded[i]?.length ?? 0) === 0 || !fonts.check(fontOf(f, 16)));
    if (missing.length > 0) throw new Error(`fonts: not loaded: ${missing.map((f) => `${f.family} ${f.weight}`).join(', ')}`);
  });
  return ready;
}
