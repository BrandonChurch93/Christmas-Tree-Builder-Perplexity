// The motion picker of the Lights step (decision (798), point 5). It seats whatever the list in hand holds: four
// names in one row, as it was; five three over two; six three over three. The chosen name reads as chosen, with the
// gold line of a chosen colour card. In the film the ring lands on a pressed motion as it lands on a picked card.
// The two lists of motion names are the look builder's (decision (801)): no name is added here.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { defaultOrnament, familyOf, type Catalogue } from '../src/app/design';
import { releaseCatalogue } from '../src/app/release';
import { firstView } from '../src/scenes/themes';
import type { Ctx } from '../src/ui/actions';
import { RING_BEARERS, RING_CARDS, RING_FROM, RING_TO, filmRing, filmRingLeft, type FilmUiState } from '../src/ui/film';
import { MOTION_ROW, motionSeats, stepHtml, type PanelState } from '../src/ui/steps';

const config = raw as unknown as Config;
const release = releaseCatalogue(config.catalogue, config.defaults);
const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
const step = (cat: Catalogue, name: string): string => {
  const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
  const brush = defaultOrnament(cat);
  return stepHtml({ design: firstView(cat, config.defaults, config.seed), step: name, family: familyOf(brush.design, cat), brush, selected: null } as PanelState, ctx);
};
const picker = (html: string): string => html.match(/<div class="seg[^"]*" role="group" aria-label="Motion">.*?<\/div>/)?.[0] ?? '';
const names = (html: string): string[] => [...picker(html).matchAll(/data-a="motion" data-v="([^"]*)">([^<]*)</g)].map((m) => `${m[1]}:${m[2]}`);
// Lists made up for this file alone: the names a visitor may come to see, in the order ruled. Nothing offers them.
// They stand on the four names of old, so the release list may grow (it holds Sparkle since f83f67e8) and these stay.
const OLD = ['steady', 'twinkle', 'fade', 'chase'];
const more = (n: number): Catalogue => ({ ...release, lightMotions: [...release.lightMotions.filter((m) => OLD.includes(m.id)), { id: 'sparkle', name: 'Sparkle' }, { id: 'wave', name: 'Wave' }].slice(0, n) });

describe('the motion picker', () => {
  it('seats up to four names in one row and more in rows of three', () => {
    expect(MOTION_ROW).toBe(3);
    expect([1, 2, 3, 4].map(motionSeats)).toEqual(['motion', 'motion', 'motion', 'motion']);
    expect([5, 6, 7, 8].map(motionSeats)).toEqual(['motion rows', 'motion rows', 'motion rows', 'motion rows']);
    expect(css).toContain(`.seg.rows{display:grid;grid-template-columns:repeat(${MOTION_ROW},1fr)}`);
  });

  it('seats whatever the list in hand holds, in the list\'s own order', () => {
    const today = step(release, 'Lights');
    expect(names(today)).toEqual(release.lightMotions.map((m) => `${m.id}:${m.name}`));
    expect(picker(today).startsWith(`<div class="seg ${motionSeats(release.lightMotions.length)}" role="group"`)).toBe(true);
    const five = step(more(5), 'Lights');
    expect(names(five)).toEqual(['steady:Steady', 'twinkle:Twinkle', 'fade:Fade', 'chase:Chase', 'sparkle:Sparkle']);
    expect(picker(five).startsWith('<div class="seg motion rows" role="group"')).toBe(true);
    const six = step(more(6), 'Lights');
    expect(names(six)).toEqual(['steady:Steady', 'twinkle:Twinkle', 'fade:Fade', 'chase:Chase', 'sparkle:Sparkle', 'wave:Wave']);
    expect(picker(six).startsWith('<div class="seg motion rows" role="group"')).toBe(true);
    expect((picker(six).match(/class="on"/g) ?? []).length).toBe(1);
  });

  it('leaves every other picker of segments as it was', () => {
    for (const name of release.steps.filter((s) => s !== 'Lights')) {
      for (const seg of step(release, name).match(/<div class="seg[^"]*"/g) ?? []) expect(seg, name).toBe('<div class="seg"');
    }
    expect(css).toContain('.seg{display:flex;gap:.1875rem;padding:.1875rem;border:1px solid var(--line);border-radius:.5rem}');
    expect(css).toContain('.seg button.on{background:rgba(217,174,106,.18);color:var(--ink);box-shadow:inset 0 0 0 1px rgba(217,174,106,.7)}');
  });

  it('draws the chosen name as a chosen colour card is drawn: the gold line, and a fill that reads', () => {
    expect(css).toContain('.tile .ph::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);');
    expect(css).toContain('.tile.on .ph::after{box-shadow:inset 0 0 0 2px var(--gold)}');
    expect(css).toContain('.seg.motion button{box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}');
    expect(css).toContain('.seg.motion button.on{background:rgba(217,174,106,.28);box-shadow:inset 0 0 0 2px var(--gold)}');
    // The two ends of the film's ring are these two lines.
    expect(RING_FROM).toEqual({ width: 1, colour: [255, 255, 255, 0.08] });
    expect(RING_TO).toEqual({ width: 2, colour: [217, 174, 106, 1] });
  });
});

describe('the film\'s ring on a pressed motion', () => {
  const film = readFileSync(new URL('../src/ui/film.ts', import.meta.url), 'utf8');
  const ui = (id: string, ageSeconds: number, pickedBefore: string | null = null): FilmUiState =>
    ({ shot: 'S05', step: 'light', picked: { index: 0, id, words: id, ageSeconds }, pickedBefore, lightsOut: false, photo: false, pressedFor: null });

  it('is asked for as a card\'s is: the pick names the motion by its id', () => {
    expect(RING_CARDS).toContain('motion');
    expect(RING_BEARERS).toBe('#panel .tile, #panel .seg.motion button');
    expect(filmRing(ui('twinkle', 0), release.steps)).toMatchObject({ id: 'twinkle', width: 1 });
    expect(filmRing(ui('twinkle', 0.08), release.steps)?.id).toBe('twinkle');
    expect(filmRing(ui('twinkle', 0.16), release.steps)).toBeNull();
    expect(filmRingLeft(ui('twinkle', 0.08, 'steady'), release.steps)?.id).toBe('steady');
    expect(filmRingLeft(ui('twinkle', 0.08, 'twinkle'), release.steps)).toBeNull();
  });

  it('is marked on the name that is on and goes back from the name that is left, by the marks a card bears', () => {
    expect(film.split('root.querySelectorAll<HTMLElement>(RING_BEARERS)').length).toBe(3);
    expect(css).toContain('#app.film .seg.motion button.on[data-land]{box-shadow:inset 0 0 0 var(--film-ring-w,2px) var(--film-ring-c,var(--gold))}');
    expect(css).toContain('#app.film .seg.motion button:not(.on)[data-left]{box-shadow:inset 0 0 0 var(--film-left-w,1px) var(--film-left-c,rgba(255,255,255,.08))}');
  });

  it('cannot take a colour for a motion: no light colour and no motion share an id', () => {
    const colours = config.catalogue.lightColours.map((c) => c.id);
    for (const m of [...config.catalogue.lightMotions.map((x) => x.id), 'sparkle', 'wave']) expect(colours.includes(m), m).toBe(false);
  });
});
