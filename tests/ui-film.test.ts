// The interface in the film: the rule from the film's state at a frame to what is shown, with no page in it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import { filmInterfaceAt } from '../src/film/interfaceCues';
import { buildTimeline } from '../src/film/timeline';
import { FILM_WINDOW, TAG_IN, filmFit, filmShown, stepNamed, type FilmUiState } from '../src/ui/film';
import { DISPLAY_FAMILY, FACES, UI_FAMILY, fontOf, fontsReady } from '../src/ui/fonts';

const config = raw as unknown as Config;
const steps = config.catalogue.steps;
const state = (more: Partial<FilmUiState>): FilmUiState => ({ shot: 'S05', step: null, picked: null, lightsOut: false, photo: false, pressedFor: null, ...more });
const pick = (ageSeconds: number, at?: number): FilmUiState['picked'] => ({ index: 0, id: null, words: 'Mercury, red, mirror finish', ageSeconds, ...(at === undefined ? {} : { at }) });

describe('the interface in the film', () => {
  it('takes no pixel in a shot with no interface', () => {
    expect(filmShown(null, steps)).toEqual({ shows: 'nothing', step: null, lightsOut: false, tag: null });
  });

  it('opens the panel on the step the shot names, by the catalogue name or a word of it', () => {
    for (const [word, name] of [['light', 'Lights'], ['ornament', 'Ornaments'], ['theme', 'Themes'], ['tree', 'Tree']] as const) {
      expect(steps).toContain(name);
      expect(stepNamed(word, steps)).toBe(name);
      expect(filmShown(state({ step: word }), steps)).toMatchObject({ shows: 'panel', step: name });
      expect(filmShown(state({ step: name }), steps)).toEqual(filmShown(state({ step: word }), steps));
      expect(filmShown(state({ step: name.toUpperCase() }), steps).step).toBe(name);
    }
    for (const name of steps) expect(filmShown(state({ step: name }), steps).step).toBe(name);
  });

  it('says so when a shot opens a step the catalogue does not have', () => {
    expect(() => filmShown(state({ shot: 'S13', step: 'tinsel' }), steps)).toThrow(/S13.*tinsel/);
    expect(stepNamed('', steps)).toBeNull();
  });

  it('puts the tag on the picked ornament on the Ornaments step only, with the words of the pick', () => {
    const s07 = filmShown(state({ shot: 'S07', step: 'ornament', picked: pick(1, 44) }), steps);
    expect(s07.tag).toEqual({ words: 'Mercury, red, mirror finish', at: 44, share: 1 });
    // No hang point named by the film: the scene's selection is asked.
    expect(filmShown(state({ shot: 'S07', step: 'ornament', picked: pick(1) }), steps).tag?.at).toBeNull();
    expect(filmShown(state({ shot: 'S07', step: 'ornament' }), steps).tag).toBeNull();
    expect(filmShown(state({ step: 'light', picked: pick(1, 44) }), steps).tag).toBeNull();
  });

  it('works out what moves from the numbers of the frame alone', () => {
    const tag = (age: number): number => filmShown(state({ step: 'ornament', picked: pick(age, 3) }), steps).tag!.share;
    expect(tag(0)).toBe(0);
    expect(tag(TAG_IN / 2)).toBeCloseTo(0.5, 12);
    expect(tag(TAG_IN)).toBe(1);
    expect(tag(30)).toBe(1);
    // The same frame asked twice, or after any other frame, is the same thing shown.
    const a = state({ shot: 'S07', step: 'ornament', picked: pick(0.05, 9) });
    const first = filmShown(a, steps);
    filmShown(state({ shot: 'S20', pressedFor: 1 }), steps);
    filmShown(null, steps);
    expect(filmShown(a, steps)).toEqual(first);
  });

  it('shows only the control a shot with no panel is about', () => {
    expect(filmShown(state({ shot: 'S19', lightsOut: true }), steps)).toEqual({ shows: 'lightsOut', step: null, lightsOut: true, tag: null });
    expect(filmShown(state({ shot: 'S19', lightsOut: false }), steps).lightsOut).toBe(false);
    expect(filmShown(state({ shot: 'S20', lightsOut: true }), steps)).toEqual({ shows: 'photoButton', step: null, lightsOut: true, tag: null });
  });

  it('draws nothing from the first frame after the photo (row 58)', () => {
    const after = (t: number | null): string => filmShown(state({ shot: 'S20', lightsOut: true, photo: t !== null, pressedFor: t }), steps).shows;
    // Before the photo and on its own frame the camera button stands alone.
    expect(after(null)).toBe('photoButton');
    expect(after(0)).toBe('photoButton');
    // One frame of the film later (30 a second), and for as long as the shot runs, the interface takes no pixel.
    expect(after(1 / 30)).toBe('nothing');
    expect(after(1e-9)).toBe('nothing');
    expect(after(0.9666666666666686)).toBe('nothing');
    expect(filmShown(state({ shot: 'S20', lightsOut: true, photo: true, pressedFor: 1 / 30 }), steps)).toEqual(filmShown(null, steps));
  });

  it('reads the photo from the film\'s own timeline: the button on frame 1890 of S20, nothing from frame 1891', () => {
    const timeline = buildTimeline(shots as never, config);
    const shown = (frame: number): string => filmShown(filmInterfaceAt(timeline, frame / timeline.grid.fps, config.catalogue) as FilmUiState | null, steps).shows;
    const s20 = timeline.shots.find((s) => s.code === 'S20')!;
    const photo = s20.cues[s20.cues.length - 1].frame;
    expect(shown(photo - 1)).toBe('photoButton');
    expect(shown(photo)).toBe('photoButton');
    for (let f = photo + 1; f < s20.endFrame; f += 1) expect(shown(f)).toBe('nothing');
    expect(shown(s20.endFrame)).toBe('nothing');
  });

  it('lays the interface out for 1920 by 1080 and scales it to the capture', () => {
    expect(FILM_WINDOW).toEqual({ width: 1920, height: 1080 });
    for (const name of ['hd', 'preview'] as const) {
      const f = config.formats[name];
      const fit = filmFit(f.width, f.height);
      expect(fit.scale).toBeCloseTo(f.width / 1920, 12);
      expect(fit.left).toBeCloseTo(0, 9);
      expect(fit.top).toBeCloseTo(0, 9);
    }
    expect(filmFit(1920, 1080)).toEqual({ scale: 1, left: 0, top: 0 });
    // A capture of another shape: the whole interface fits, in the middle.
    const sq = filmFit(1080, 1080);
    expect(sq.scale).toBe(1080 / 1920);
    expect(sq.left).toBe(0);
    expect(sq.top).toBeCloseTo((1080 - 1080 * sq.scale) / 2, 9);
  });

  it('keeps no time of its own', () => {
    const src = readFileSync(new URL('../src/ui/film.ts', import.meta.url), 'utf8');
    for (const word of ['setTimeout', 'setInterval', 'requestAnimationFrame', 'Date.now', 'performance.now', 'Math.random']) expect(src.includes(word), word).toBe(false);
  });
});

describe('the typefaces by name', () => {
  it('names the faces the app serves, and the style sheet names the same two', () => {
    const css = readFileSync(new URL('../public/fonts/fonts.css', import.meta.url), 'utf8');
    const served = [...css.matchAll(/font-family:'([^']+)';[^}]*font-weight:(\d+)/g)].map((m) => ({ family: m[1]!, weight: Number(m[2]) }));
    expect(served).toEqual([...FACES]);
    const ui = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
    expect(ui).toContain(`--font-ui:'${UI_FAMILY}'`);
    expect(ui).toContain(`--font-display:'${DISPLAY_FAMILY}'`);
    expect(fontOf({ family: DISPLAY_FAMILY, weight: 400 }, 32)).toBe("400 32px 'Boska'");
  });

  it('fails naming a face that did not load, and resolves at once where there is no font loading', async () => {
    await expect(fontsReady(undefined)).resolves.toBeUndefined();
    const none = { load: async (): Promise<unknown[]> => [], check: (): boolean => false };
    await expect(fontsReady({ fonts: none })).rejects.toThrow(/not loaded: Satoshi 300/);
  });
});

describe('the panel in a film frame', () => {
  it('draws no border on the blurred ground, and draws its line by a layer of its own, so a frame repeats', () => {
    // The fault and its count are in tools/ui-film.mjs --hook: the border of the blurred ground did not repeat.
    const ui = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
    expect(ui).toContain('#app.film #panel{border-color:transparent}');
    expect(ui).toMatch(/#app\.film #panel::after\{[^}]*border:1px solid var\(--line\)/);
    expect(ui).toMatch(/#app\.film,#app\.film \*[^{]*\{transition:none !important;animation:none !important/);
  });
});
