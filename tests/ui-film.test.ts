// The interface in the film: the rule from the film's state at a frame to what is shown, with no page in it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import { filmInterfaceAt } from '../src/film/interfaceCues';
import { buildTimeline } from '../src/film/timeline';
import { FILM_WINDOW, RING_CARDS, RING_FROM, RING_IN, RING_TO, TAG_IN, ease, filmFit, filmRing, filmRingLeft, filmShown, ringAt, ringLeftAt, stepNamed, type FilmUiState } from '../src/ui/film';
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

  it('puts the tag on the picked ornament on the Ornaments step only, and hands the page no words for it', () => {
    const s07 = filmShown(state({ shot: 'S07', step: 'ornament', picked: pick(1, 44) }), steps);
    expect(s07.tag).toEqual({ at: 44, share: 1 });
    // No hang point named by the film: the scene's selection is asked.
    expect(filmShown(state({ shot: 'S07', step: 'ornament', picked: pick(1) }), steps).tag?.at).toBeNull();
    expect(filmShown(state({ shot: 'S07', step: 'ornament' }), steps).tag).toBeNull();
    expect(filmShown(state({ step: 'light', picked: pick(1, 44) }), steps).tag).toBeNull();
  });

  // Decision (1118), point 2: the label under the picked ornament read the cue sheet's line ("Ornaments start popping
  // on, one group per eighth", frame 1300 of 4080 of Preview 07). The label is the ornament's own name, as a visitor's.
  it('writes no cue\'s words on the label of any frame of the film: the rule holds no words and the page takes none', () => {
    const timeline = buildTimeline(shots as never, config);
    const fps = timeline.grid.fps;
    const said = new Set<string>();
    for (const shot of timeline.shots) for (const cue of shot.cues) said.add(cue.do);
    expect(said.has('Pops double to sixteenths')).toBe(true);
    let tagged = 0;
    for (let f = 0; f < timeline.frames; f += 1) {
      const ui = filmInterfaceAt(timeline, f / fps, config.catalogue) as FilmUiState | null;
      const shown = filmShown(ui, steps, steps);
      if (!shown.tag) continue;
      tagged += 1;
      // The cue's line is in what the film gives, and nowhere in what is shown.
      expect(said.has(ui!.picked!.words)).toBe(true);
      expect(Object.keys(shown.tag).sort()).toEqual(['at', 'share']);
      for (const value of Object.values(shown)) expect(typeof value === 'string' && said.has(value)).toBe(false);
      expect(JSON.stringify(shown).includes(ui!.picked!.words)).toBe(false);
    }
    // Every frame of S07, 600 to 719, bears the tag, and no other frame of the film.
    expect(tagged).toBe(120);
    // The page: the film's call hands nothing over, and the label is written from the ornament alone.
    const read = (file: string): string => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    const film = read('src/ui/film.ts');
    const mount = read('src/ui/mount.ts');
    expect(film.split('ui.redraw();').length).toBe(2);
    expect(film.includes('ui.redraw(')).toBe(true);
    expect(/\.words\b/.test(film.replace(/^\s*(\/\/|\*|\/\*).*$/gm, ''))).toBe(false);
    expect(mount.includes('filmTag')).toBe(false);
    expect(mount).toContain('  redraw(): void;');
    expect(mount.split('tag.innerHTML = ').length).toBe(2);
    expect(mount).toContain("tag.innerHTML = `${esc(o.design)} <span>${esc(copy.ornaments.tag(colourName(o.colour, cat), o.finish))}</span>`;");
  });

  it('brings the tag up when the pick changes, at the first cue of S07, and keeps it whole through the later cues of the same ornament', () => {
    const timeline = buildTimeline(shots as never, config);
    const fps = timeline.grid.fps;
    const share = (f: number): number => filmShown(filmInterfaceAt(timeline, f / fps, config.catalogue) as FilmUiState | null, steps).tag!.share;
    const s07 = timeline.shots.find((s) => s.code === 'S07')!;
    expect(s07.cues.map((c) => c.frame).slice(0, 2)).toEqual([600, 660]);
    expect(s07.cues.length).toBe(3);
    // In over TAG_IN from the first cue: 0 on its frame, whole six frames on (0.2 s at 30 a second).
    expect(share(600)).toBe(0);
    expect(share(603)).toBeCloseTo(0.5, 9);
    for (let f = 600; f < 606; f += 1) expect(share(f + 1)).toBeGreaterThan(share(f));
    // Whole from there to the shot's end: it does not go out and come in again at the second cue or the third.
    // Frame 606 is whole itself, not a hair short of it (it came to 0.9999999999999964 before the guard).
    for (let f = 606; f < 720; f += 1) expect(share(f), `frame ${f}`).toBe(1);
    // The guard is a hair wide and no wider: the frame before is not whole.
    expect(share(605)).toBeLessThan(0.9);
    // By the rule alone: a later cue of the shot is whole from its own frame, a first cue comes up.
    const later = (index: number, ageSeconds: number): number => filmShown(state({ shot: 'S07', step: 'ornament', picked: { index, id: null, words: 'x', ageSeconds, at: 3 } }), steps).tag!.share;
    expect(later(1, 0)).toBe(1);
    expect(later(2, 0.05)).toBe(1);
    expect(later(0, 0.05)).toBeCloseTo(0.25, 12);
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

  it('stands the marker\'s two pills on a plain ground with no blur, in a film frame alone (decision (1118))', () => {
    const ui = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
    expect(ui).toContain('#app.film #marker .mk-bar,#app.film #marker .mk-tag{-webkit-backdrop-filter:none;backdrop-filter:none}');
    // The ground, set by eye beside the blurred pill of frame 650 (1300): the colour the blur came to, nearly whole.
    expect(ui).toContain('#app.film #marker .mk-bar{background:rgba(36,36,22,.94)}');
    expect(ui).toContain('#app.film #marker .mk-tag{background:rgba(44,43,27,.94)}');
    // A visitor's pills keep their blurred ground: the two rules of the page are as they were.
    expect(ui).toContain('background:rgba(18,15,12,.72);border:1px solid rgba(240,206,147,.5);\n  -webkit-backdrop-filter:blur(1rem);backdrop-filter:blur(1rem)');
    expect(ui).toContain('background:rgba(18,15,12,.66);border:1px solid var(--line);-webkit-backdrop-filter:blur(.75rem);backdrop-filter:blur(.75rem)}');
    // The film's own rules of the marker: its share, and the three of the pills' plain ground.
    expect((ui.match(/#app\.film #marker/g) ?? []).length).toBe(5);
  });
});

describe('the picked card\'s ring in the film', () => {
  const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
  const film = readFileSync(new URL('../src/ui/film.ts', import.meta.url), 'utf8');
  const card = (id: string | null, ageSeconds: number): FilmUiState['picked'] => ({ index: 0, id, words: 'Winter White', ageSeconds });

  it('takes its two ends and its time from the live page\'s own rules, which stand as they were', () => {
    expect(css).toContain('.tile .ph::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);transition:box-shadow .16s ease}');
    expect(css).toContain('.tile.on .ph::after{box-shadow:inset 0 0 0 2px var(--gold)}');
    expect(css).toContain('--gold:#D9AE6A;');
    expect(RING_IN).toBe(0.16);
    expect(RING_FROM).toEqual({ width: 1, colour: [255, 255, 255, 0.08] });
    expect(RING_TO).toEqual({ width: 2, colour: [0xd9, 0xae, 0x6a, 1] });
  });

  it('follows the page\'s ease', () => {
    // cubic-bezier(.25, .1, .25, 1) at a quarter, a half and three quarters of its time.
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.25)).toBeCloseTo(0.40851, 5);
    expect(ease(0.5)).toBeCloseTo(0.8024, 5);
    expect(ease(0.75)).toBeCloseTo(0.96046, 5);
    for (let i = 1; i <= 100; i += 1) expect(ease(i / 100)).toBeGreaterThan(ease((i - 1) / 100));
  });

  it('is 1 px pale at 0 s, 1.802 px and near gold at 0.08 s, and the page\'s own 2 px gold from 0.16 s on', () => {
    expect(ringAt(0)).toEqual({ width: 1, colour: 'rgba(255,255,255,0.08)' });
    expect(ringAt(0.08)).toEqual({ width: 1.802, colour: 'rgba(217.73,175.56,108.88,0.8182)' });
    // From 0.16 s on there is no ring of the film's: the style sheet's rule for a picked card draws it, as with no landing.
    for (const age of [0.16, 5 / 30, 0.2, 0.6, 1, 100]) expect(ringAt(age), String(age)).toBeNull();
    // At 30 frames a second: the pick's frame and the four after it, wider on each.
    const widths = [0, 1, 2, 3, 4].map((f) => ringAt(f / 30)!.width);
    expect(widths).toEqual([1, 1.314, 1.706, 1.901, 1.983]);
    expect(ringAt(5 / 30)).toBeNull();
  });

  it('lands only on a card the pick names, with the panel open', () => {
    expect(filmRing(state({ shot: 'S13', step: 'theme', picked: card('white', 0) }), steps)).toEqual({ id: 'white', width: 1, colour: 'rgba(255,255,255,0.08)' });
    expect(filmRing(state({ shot: 'S13', step: 'theme', picked: card('white', 0.16) }), steps)).toBeNull();
    expect(filmRing(state({ shot: 'S07', step: 'ornament', picked: card(null, 0) }), steps)).toBeNull();
    expect(filmRing(state({ shot: 'S13', step: 'theme' }), steps)).toBeNull();
    expect(filmRing(state({ shot: 'S19', lightsOut: true, picked: card('white', 0) }), steps)).toBeNull();
    expect(filmRing(state({ shot: 'S20', lightsOut: true, photo: true, pressedFor: 1 / 30, picked: card('white', 0) }), steps)).toBeNull();
    expect(filmRing(null, steps)).toBeNull();
    // The rule from the state to what is shown is the one it was: the ring is beside it, not in it.
    expect(filmShown(state({ shot: 'S13', step: 'theme', picked: card('white', 0) }), steps)).toEqual(filmShown(state({ shot: 'S13', step: 'theme', picked: card('white', 0.6) }), steps));
  });

  it('on the film\'s own timeline lands on the frame of each pick that names a card and the four after it, and on no other frame', () => {
    const timeline = buildTimeline(shots as never, config);
    const fps = timeline.grid.fps;
    const want = new Set<number>();
    const named = (word: string): boolean => [config.catalogue.lightColours, config.catalogue.themes, config.catalogue.species].some((list) => list.some((x) => word.toLowerCase().includes(x.name.toLowerCase())));
    for (const shot of timeline.shots) {
      if (!['S05', 'S07'].includes(shot.code)) continue;
      for (const cue of shot.cues) {
        if (!named(cue.do)) continue;
        // A pick less than five frames before the next one is cut short by it; the last frames of a shot end with it.
        for (let f = cue.frame; f < cue.frame + 5 && f < shot.endFrame; f += 1) want.add(f);
      }
    }
    const got = new Set<number>();
    for (let f = 0; f < timeline.frames; f += 1) if (filmRing(filmInterfaceAt(timeline, f / fps, config.catalogue) as FilmUiState | null, steps)) got.add(f);
    expect(want.size).toBeGreaterThan(0);
    expect([...got].sort((a, b) => a - b)).toEqual([...want].sort((a, b) => a - b));
  });

  it('is set from the frame: a card is marked while its ring lands and no mark or value is left after', () => {
    expect(RING_CARDS).toEqual(['lightColour', 'theme', 'species', 'motion']);
    expect(css).toContain('#app.film .tile.on[data-land] .ph::after{box-shadow:inset 0 0 0 var(--film-ring-w,2px) var(--film-ring-c,var(--gold))}');
    // A second rule bears the mark: a pressed motion's name (decision (798), point 5; tests/ui-motion-picker.test.ts).
    expect((css.match(/data-land/g) ?? []).length).toBe(2);
    expect(film).toContain("for (const el of root.querySelectorAll('[data-land]')) el.removeAttribute('data-land');");
    expect(film).toContain("root.style.removeProperty('--film-ring-w');");
    expect(film).toContain("root.style.removeProperty('--film-ring-c');");
    // The live page has no part in it: the mount and the steps do not know the mark.
    for (const file of ['mount.ts', 'steps.ts']) expect(readFileSync(new URL(`../src/ui/${file}`, import.meta.url), 'utf8').includes('data-land'), file).toBe(false);
  });
});

describe('the card that is left in the film (row 79)', () => {
  const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
  const film = readFileSync(new URL('../src/ui/film.ts', import.meta.url), 'utf8');
  const card = (id: string | null, ageSeconds: number): FilmUiState['picked'] => ({ index: 1, id, words: 'Winter White', ageSeconds });
  const s13 = (id: string | null, age: number, pickedBefore?: string | null): FilmUiState => state({ shot: 'S13', step: 'theme', picked: card(id, age), ...(pickedBefore === undefined ? {} : { pickedBefore }) });

  it('gives its ring back the way the page does: 2 px gold at 0 s, the pale 1 px ring of the style sheet from 0.16 s on', () => {
    expect(ringLeftAt(0)).toEqual({ width: 2, colour: 'rgba(217,174,106,1)' });
    // By hand at 0.08 s: the ease is 0.8024 there, so the width is 2 - 0.8024 and the alpha 1 - 0.92 * 0.8024.
    const k = ease(0.5);
    const alpha = 1 - 0.92 * k;
    const at = ringLeftAt(0.08)!;
    expect(at.width).toBe(Math.round((2 - k) * 1000) / 1000);
    expect(at.width).toBe(1.198);
    const parts = at.colour.match(/[0-9.]+/g)!.map(Number);
    expect(parts[3]).toBeCloseTo(alpha, 4);
    [217, 174, 106].forEach((gold, i) => expect(parts[i]).toBeCloseTo((gold * (1 - k) + 255 * 0.08 * k) / alpha, 2));
    for (const age of [0.16, 5 / 30, 0.2, 0.6, 1, 100]) expect(ringLeftAt(age), String(age)).toBeNull();
    // At 30 frames a second: the pick's frame and the four after it, thinner on each; each is the landing's width turned round.
    const widths = [0, 1, 2, 3, 4].map((f) => ringLeftAt(f / 30)!.width);
    expect(widths).toEqual([2, 1.686, 1.294, 1.099, 1.017]);
    [0, 1, 2, 3, 4].forEach((f) => expect(ringLeftAt(f / 30)!.width + ringAt(f / 30)!.width).toBeCloseTo(3, 9));
    // The landing is what it was.
    expect(ringAt(0.08)).toEqual({ width: 1.802, colour: 'rgba(217.73,175.56,108.88,0.8182)' });
  });

  it('is the card the pick before named, only while another card lands, with the panel open', () => {
    expect(filmRingLeft(s13('white', 0, 'classic'), steps)).toEqual({ id: 'classic', width: 2, colour: 'rgba(217,174,106,1)' });
    expect(filmRingLeft(s13('white', 0.16, 'classic'), steps)).toBeNull();
    // No pick before, or a state from before the field: no card is left.
    expect(filmRingLeft(s13('white', 0, null), steps)).toBeNull();
    expect(filmRingLeft(s13('white', 0), steps)).toBeNull();
    // The same card picked again leaves nothing; a pick that names no card leaves nothing.
    expect(filmRingLeft(s13('white', 0, 'white'), steps)).toBeNull();
    expect(filmRingLeft(s13(null, 0, 'classic'), steps)).toBeNull();
    expect(filmRingLeft(state({ shot: 'S19', lightsOut: true, picked: card('white', 0), pickedBefore: 'classic' }), steps)).toBeNull();
    expect(filmRingLeft(null, steps)).toBeNull();
    // Neither the landing nor what is shown knows of it.
    expect(filmRing(s13('white', 0, 'classic'), steps)).toEqual(filmRing(s13('white', 0), steps));
    expect(filmShown(s13('white', 0, 'classic'), steps)).toEqual(filmShown(s13('white', 0), steps));
  });

  it('on the film\'s own timeline leaves on the frame of each pick after a shot\'s first that names a card, and the four after it', () => {
    const timeline = buildTimeline(shots as never, config);
    const fps = timeline.grid.fps;
    const got: Record<string, string[]> = {};
    for (let f = 0; f < timeline.frames; f += 1) {
      const ui = filmInterfaceAt(timeline, f / fps, config.catalogue) as FilmUiState | null;
      const left = filmRingLeft(ui, steps);
      if (!left) continue;
      // The card that lands on the same frame is another card.
      expect(filmRing(ui, steps)?.id, String(f)).toBe(ui!.picked!.id);
      expect(left.id, String(f)).not.toBe(ui!.picked!.id);
      (got[ui!.shot] ??= []).push(`${f} ${left.id}`);
    }
    const five = (frame: number, id: string): string[] => [0, 1, 2, 3, 4].map((i) => `${frame + i} ${id}`);
    expect(got).toEqual({
      S05: [...five(435, 'warm'), ...five(450, 'cool'), ...five(465, 'multi')],
    });
  });

  it('is set from the frame: the card is marked only while it is not on, beside the picked card, and nothing is left after', () => {
    expect(css).toContain('#app.film .tile:not(.on)[data-left] .ph::after{box-shadow:inset 0 0 0 var(--film-left-w,1px) var(--film-left-c,rgba(255,255,255,.08))}');
    expect((css.match(/data-left/g) ?? []).length).toBe(2);
    expect(film).toContain("for (const el of root.querySelectorAll('[data-left]')) el.removeAttribute('data-left');");
    expect(film).toContain("root.style.removeProperty('--film-left-w');");
    expect(film).toContain("root.style.removeProperty('--film-left-c');");
    expect(film).toContain("el.dataset.a !== on.dataset.a");
    for (const file of ['mount.ts', 'steps.ts']) expect(readFileSync(new URL(`../src/ui/${file}`, import.meta.url), 'utf8').includes('data-left'), file).toBe(false);
  });
});
