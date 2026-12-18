// The film's panel on the release list (decision (791)): the panel the film draws over its interface shots is handed
// the catalogue cut to the release list always: seven steps with no Themes, one tree, one bulb. One word of the
// capture page hands it the whole catalogue: panel=whole. A step the list has dropped draws no panel and breaks no shot.
//
// THE FILM'S OWN LIST (decisions (1528), 5.e and (1534), 2.b): the visitor's list has since lost the 6 ft height and
// with it the Tree step. The film does not move: its panel is cut by FILM_RELEASE, the release list as it stood at
// the PC's pin 47955063, and every row below is asked of that list, with the numbers it always had. The last rows
// hold what the visitor's list would do to shot S14, which is why the film has a list of its own.
import { describe, expect, it } from 'vitest';
import { FILM_RELEASE, PANEL_WHOLE, PANEL_WORD, RELEASE, filmPanelWhole, releaseCatalogue } from '../src/app/release';
import { filmShown, type FilmUiState } from '../src/ui/film';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';

const config = raw as unknown as Config;
const whole = config.catalogue;
const cut = releaseCatalogue(whole, config.defaults, FILM_RELEASE);
/** The visitor's page's catalogue: not the film's. */
const visitors = releaseCatalogue(whole, config.defaults);
const ui = (shot: string, step: string | null): FilmUiState => ({ shot, step, picked: null, lightsOut: false, photo: false, pressedFor: null });

describe('the film\'s panel on the release list', () => {
  it('holds the release list where no address says otherwise, and panel=whole alone says otherwise', () => {
    expect(filmPanelWhole('')).toBe(false);
    expect(filmPanelWhole('?mode=capture&format=hd')).toBe(false);
    expect(filmPanelWhole('?panel=release')).toBe(false);
    expect(filmPanelWhole('?panel')).toBe(false);
    expect(filmPanelWhole(`?mode=capture&${PANEL_WORD}=${PANEL_WHOLE}`)).toBe(true);
  });

  it('is handed seven steps with no Themes, one tree and one bulb, and the same colours and motions', () => {
    expect(whole.steps).toContain('Themes');
    expect(cut.steps).toEqual(whole.steps.filter((x) => x !== 'Themes'));
    expect(cut.steps.length).toBe(7);
    expect(cut.species.map((x) => x.id)).toEqual(FILM_RELEASE.species);
    expect(cut.heightsFt).toEqual([6, 7.5]);
    expect(whole.bulbs.length).toBeGreaterThan(1);
    expect(cut.bulbs.map((b) => b.id)).toEqual(FILM_RELEASE.bulbs);
    expect(cut.lightColours.map((c) => c.id)).toEqual(whole.lightColours.map((c) => c.id));
    expect(cut.lightMotions.map((m) => m.id)).toEqual(whole.lightMotions.map((m) => m.id));
  });

  it('opens the Lights, Ornaments and Tree steps as before', () => {
    for (const [shot, word, step] of [['S05', 'light', 'Lights'], ['S07', 'ornament', 'Ornaments'], ['S14', 'tree', 'Tree']] as const) {
      expect(filmShown(ui(shot, word), cut.steps, whole.steps)).toMatchObject({ shows: 'panel', step });
    }
  });

  it('draws no panel for a step the list has dropped, and still says a step no catalogue has out loud', () => {
    expect(filmShown(ui('S13', 'theme'), whole.steps, whole.steps)).toMatchObject({ shows: 'panel', step: 'Themes' });
    expect(filmShown(ui('S13', 'theme'), cut.steps, whole.steps).shows).toBe('nothing');
    expect(() => filmShown(ui('S13', 'theme'), cut.steps)).toThrow('which the catalogue does not have');
    expect(() => filmShown(ui('S13', 'nowhere'), cut.steps, whole.steps)).toThrow('which the catalogue does not have');
  });

  it("is not cut by the visitor's list: that list has no Tree step, and shot S14 would draw no panel", () => {
    expect(FILM_RELEASE).toEqual({ ...RELEASE, heightsFt: [6, 7.5] });
    expect(visitors.steps).not.toContain('Tree');
    expect(visitors.steps.length).toBe(6);
    expect(filmShown(ui('S14', 'tree'), visitors.steps, whole.steps).shows).toBe('nothing');
    expect(filmShown(ui('S14', 'tree'), cut.steps, whole.steps)).toMatchObject({ shows: 'panel', step: 'Tree' });
  });
});
