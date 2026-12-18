// THE RELEASE LIST (kit/REQUESTS.md row 145; the lead's decisions (273) and (284)): the list itself, the catalogue
// cut to it, and every door a visitor has to an entry: the panels, the themes, the share link, the saved copy,
// Surprise me, undo and redo, the keys. No door offers or hangs an entry off the list; nothing a link holds is dropped.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { SAVE_KEY, decodeDesign, defaultOrnament, encodeDesign, familyOf, firstDesign, hashFromCode, openingDesign, startingDesign, type Catalogue, type Design, type DesignStorage, type Ornament } from '../src/app/design';
import { createDesignStore, type DesignStore } from '../src/app/history';
import { shareAddress } from '../src/app/link';
import { backAddress, probeAddress } from '../src/app/realUnits';
import { FILM_RELEASE, LIST_WHOLE, LIST_WORD, RELEASE, THEMES_STEP, finishesFor, fitKind, listHeld, releaseCatalogue, releaseFall, themeWhole, type ReleaseList } from '../src/app/release';
import { REVIEW_BUILD, REVIEW_WORD } from '../src/app/review';
import { firstView, visitorsFirstView, themeDesign, themeKinds } from '../src/scenes/themes';
import { applyEdit, applyFill, applyHang, applyRestyle, applyStartOver, applySurprise, applyTheme, type Ctx } from '../src/ui/actions';
import { icon } from '../src/ui/icons';
import { railHtml, stepHtml, type PanelState } from '../src/ui/steps';
import { ornamentSettings } from '../src/world/ornaments/ornamentSettings';
import { NEEDS_WHOLE, WHOLE_WORD, buildKind, buildWords, openWhole, wholeQuery } from '../tools/ui-review-lib.mjs';

const config = raw as unknown as Config;
const whole = config.catalogue;
const defaults = config.defaults;
const cut = releaseCatalogue(whole, defaults);
const ctx: Ctx = { cat: cut, defaults, seed: config.seed };
// ONE HEIGHT (decisions (1528), 5 and (1534), 5): the visitor's list holds 7.5 ft alone and has no Tree step. The
// film's list is the release list as it stood (both heights, seven steps): each row below that pinned two heights,
// seven steps or Tree first now pins the visitor's numbers AND, of the film's list, the numbers it had.
const filmCut = releaseCatalogue(whole, defaults, FILM_RELEASE);
const filmCtx: Ctx = { cat: filmCut, defaults, seed: config.seed };
const root = new URL('..', import.meta.url);
const text = (path: string): string => readFileSync(new URL(path, root), 'utf8');

/** What of a design is off the list, in words; empty when every entry it names is on it. */
function off(d: Design, list: ReleaseList = RELEASE): string[] {
  const bad: string[] = [];
  const say = (ok: boolean, what: string): void => void (ok || bad.push(what));
  say(list.species.includes(d.species), `species ${d.species}`);
  say(list.heightsFt.includes(d.heightFt), `height ${d.heightFt}`);
  say(list.snow.includes(d.snow), `snow ${d.snow}`);
  say(list.bulbs.includes(d.bulb), `bulb ${d.bulb}`);
  say(list.lightColours.includes(d.lightColour), `light colour ${d.lightColour}`);
  say(d.lights === 0 || (d.lights >= list.lightAmount.min && d.lights <= list.lightAmount.max), `lights ${d.lights}`);
  say(list.lightMotions.includes(d.motion), `motion ${d.motion}`);
  say(d.garland === null || list.garlands.includes(d.garland), `garland ${d.garland}`);
  say(list.garlandDrapes.includes(d.drape), `drape ${d.drape}`);
  say(d.rows >= list.garlandRows.min && d.rows <= list.garlandRows.max, `rows ${d.rows}`);
  say(list.toppers.includes(d.topper), `topper ${d.topper}`);
  say(list.topperSizes.includes(d.topperSize), `topper size ${d.topperSize}`);
  say(list.bases.includes(d.base), `base ${d.base}`);
  say(d.gifts >= list.gifts.min && d.gifts <= list.gifts.max, `gifts ${d.gifts}`);
  say(list.papers.includes(d.paper), `paper ${d.paper}`);
  say(list.rooms.includes(d.room), `room ${d.room}`);
  for (const o of d.ornaments) {
    say(list.ornaments.some((r) => r.design === o.design && r.finishes.includes(o.finish)), `ornament ${o.design} in ${o.finish} at ${o.at}`);
    say(list.ornamentSizes.includes(o.size), `ornament size ${o.size}`);
  }
  return bad;
}

function memory(): DesignStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
}

/** The live page's store as src/main.ts makes it: read against the whole catalogue, kept against the cut one. */
function page(hash: string, storage: DesignStorage | null = null): { store: DesignStore; source: string } {
  const from = startingDesign({ hash, storage }, whole, defaults);
  const first = from.source !== 'first' ? from.design : visitorsFirstView(cut, defaults, config.seed);
  return { store: createDesignStore(first, { catalogue: cut, codes: whole, before: (r) => releaseFall(r, whole, cut), defaults, storage }), source: from.source };
}

const first = firstView(whole, defaults, config.seed);
const orn = (at: number, design: string, finish: string, colour = 'Gold', size = 'Small'): Ornament => ({ at, design, finish, colour, size });
/** A tree made before the list, full of entries that are off it. */
const old: Design = {
  ...first,
  species: 'noble',
  snow: 'heavy',
  bulb: 'c9',
  topper: 'Angel',
  base: 'Wood Crate',
  garland: 'Tinsel',
  room: 'cabin',
  ornaments: [
    orn(3, 'Starry Night', 'Glitter', 'Navy', 'Large'),
    orn(9, 'Spire', 'Crackle', '#12AB34', 'Small'),
    orn(14, 'Nutcracker', 'Pearl', 'Red', 'Medium'),
    orn(20, 'Ribbed', 'Glitter', 'Silver', 'Large'),
    orn(27, 'Quilted', 'Glitter', 'Red', 'Medium'),
    orn(31, 'Teardrop', 'Frosted', 'Champagne', 'Small'),
  ],
};

describe('the release list', () => {
  it('names only entries the catalogue holds, and every ornament row lies inside what is built', () => {
    const ids = (list: readonly { id: string }[]): string[] => list.map((x) => x.id);
    const inside = (names: readonly (string | number)[], of: readonly (string | number)[], what: string): void => {
      for (const n of names) expect(of, `${what} ${n}`).toContain(n);
      expect(new Set(names).size, what).toBe(names.length);
    };
    inside(RELEASE.rooms, ids(whole.rooms), 'room');
    inside(RELEASE.species, ids(whole.species), 'species');
    inside(RELEASE.heightsFt, whole.heightsFt, 'height');
    inside(RELEASE.snow, ids(whole.snow), 'snow');
    inside(RELEASE.bulbs, ids(whole.bulbs), 'bulb');
    inside(RELEASE.lightColours, ids(whole.lightColours), 'light colour');
    inside(RELEASE.lightMotions, ids(whole.lightMotions), 'motion');
    inside(RELEASE.ornamentSizes, whole.ornamentSizes, 'ornament size');
    inside(RELEASE.garlands, whole.garlands, 'garland');
    inside(RELEASE.garlandDrapes, whole.garlandDrapes, 'drape');
    inside(RELEASE.toppers, whole.toppers, 'topper');
    inside(RELEASE.topperSizes, whole.topperSizes, 'topper size');
    inside(RELEASE.bases, whole.bases, 'base');
    inside(RELEASE.papers, whole.papers.map((p) => p[0]!), 'paper');
    inside(RELEASE.themes, ids(whole.themes), 'theme');
    for (const range of [[RELEASE.lightAmount, whole.lightAmount], [RELEASE.garlandRows, whole.garlandRows], [RELEASE.gifts, whole.gifts]] as const) {
      expect(range[0].min).toBeGreaterThanOrEqual(range[1].min);
      expect(range[0].max).toBeLessThanOrEqual(range[1].max);
      expect(range[0].min).toBeLessThanOrEqual(range[0].max);
    }
    // The rows as `built` holds them: family, design, the finishes it stands in. That list is read here and not changed.
    expect(RELEASE.ornaments.length).toBeGreaterThan(0);
    for (const row of RELEASE.ornaments) {
      expect(whole.ornamentFamilies.find((f) => f.id === row.family)?.designs, row.design).toContain(row.design);
      const built = ornamentSettings.built.find((b) => b.family === row.family && b.design === row.design);
      expect(built, `${row.family} ${row.design} is built`).toBeDefined();
      expect(row.finishes.length, row.design).toBeGreaterThan(0);
      for (const f of row.finishes) {
        expect(built!.finishes, `${row.design} in ${f}`).toContain(f);
        expect(whole.finishes, f).toContain(f);
      }
    }
    expect(new Set(RELEASE.ornaments.map((r) => r.design)).size).toBe(RELEASE.ornaments.length);
    // As ruled: Ribbed stands in Mirror and Satin only.
    expect(RELEASE.ornaments.find((r) => r.design === 'Ribbed')?.finishes).toEqual(['Mirror', 'Satin']);
  });

  it('cuts the catalogue to the list in the catalogue\'s own order and leaves the whole one as it was', () => {
    const before = JSON.stringify(whole);
    expect(cut.species.map((s) => s.id)).toEqual(['fraser']);
    expect(cut.heightsFt).toEqual([7.5]);
    expect(filmCut.heightsFt).toEqual([6, 7.5]);
    expect(cut.snow.map((s) => s.id)).toEqual(['none']);
    expect(cut.bulbs.map((b) => b.id)).toEqual(['micro']);
    expect(cut.lightColours.map((c) => c.id)).toEqual(['warm', 'cool', 'multi', 'candy', 'frost', 'custom']);
    expect([cut.lightAmount.min, cut.lightAmount.max]).toEqual([50, 800]);
    expect(cut.lightMotions.map((m) => m.id)).toEqual(['steady', 'twinkle', 'fade', 'chase', 'sparkle']);
    expect(cut.ornamentFamilies.map((f) => [f.id, f.designs])).toEqual([['glass', ['Mercury', 'Matte', 'Ribbed', 'Quilted']], ['shaped', ['Teardrop']]]);
    expect(cut.finishes).toEqual(['Mirror', 'Satin', 'Glitter', 'Mercury']);
    expect(cut.colours).toEqual(whole.colours);
    expect(cut.ornamentSizes).toEqual(['Small', 'Medium', 'Large']);
    expect(cut.garlands).toEqual(['Crystal Beads']);
    // Cascade came off by decision (447): the catalogue keeps it, the list does not.
    expect(whole.garlandDrapes).toEqual(['Spiral', 'Swag', 'Cascade']);
    expect(cut.garlandDrapes).toEqual(['Spiral', 'Swag']);
    expect([cut.garlandRows.min, cut.garlandRows.max]).toEqual([2, 9]);
    expect(cut.toppers).toEqual(['Gold Star']);
    expect(cut.topperSizes).toEqual(['Small', 'Medium', 'Large']);
    expect(cut.bases).toEqual(['Linen Skirt']);
    expect([cut.gifts.min, cut.gifts.max]).toEqual([0, 8]);
    expect(cut.papers.map((p) => p[0])).toEqual(['Kraft and red', 'Ivory and gold', 'Forest and champagne', 'Crimson and ivory']);
    expect(cut.rooms.map((r) => r.id)).toEqual(['living']);
    expect(cut.themes.map((t) => t.id)).toEqual(['classic']);
    // One theme whole: its chooser is not drawn, and Themes leaves the row. One tree at one height: Tree leaves it
    // too. The page opens on Lights. The film's list keeps Tree, and opens on it.
    expect(cut.steps).toEqual(['Lights', 'Ornaments', 'Garland', 'Topper', 'Base', 'Room']);
    expect(filmCut.steps).toEqual(['Tree', 'Lights', 'Ornaments', 'Garland', 'Topper', 'Base', 'Room']);
    expect(releaseCatalogue(whole, defaults)).toBe(cut);
    expect(JSON.stringify(whole)).toBe(before);
    // With a design chosen, only its own finishes.
    expect(finishesFor('Ribbed', cut)).toEqual(['Mirror', 'Satin']);
    expect(finishesFor('Teardrop', cut)).toEqual(['Mirror', 'Satin', 'Glitter', 'Mercury']);
    expect(finishesFor('Ribbed', whole)).toEqual(whole.finishes);
  });

  it('opens a fresh page on a first view that names only listed entries, so it falls nowhere', () => {
    expect(off(first)).toEqual([]);
    expect(themeWhole(whole.themes.find((t) => t.id === defaults.theme)!, whole, defaults)).toBe(true);
    for (const k of themeKinds('classic', defaults)) expect(RELEASE.ornaments.some((r) => r.design === k.design && r.finishes.includes(k.finish)), `${k.design} in ${k.finish}`).toBe(true);
    // The first view under the cut catalogue is the first view of the whole one, and the store leaves it as it is.
    expect(firstView(cut, defaults, config.seed)).toEqual(first);
    // The page opens on it with the garland off (see the test after this one), and the store leaves that as it is.
    const opening = visitorsFirstView(cut, defaults, config.seed);
    const { store, source } = page('');
    expect(source).toBe('first');
    expect(store.get()).toEqual(opening);
    expect(store.code()).toBe(encodeDesign(opening, whole));
    expect(off(applyStartOver(ctx).design)).toEqual([]);
    expect(off({ ...first, ornaments: [{ at: 0, ...fitKind(defaultOrnament(cut), cut) }] })).toEqual([]);
  });

  it('opens with the bead string off, at the first view and after Start over, and leaves the theme its garland', () => {
    // The lead's decision (332), point 4. The opening view is the first view with no garland and nothing else moved:
    // every ball hangs where the first view hangs it, the drape and the rows are the theme's, so one press of the
    // garland's tile gives the first view whole.
    const opening = visitorsFirstView(cut, defaults, config.seed);
    expect(first.garland).toBe('Crystal Beads');
    expect(opening.garland).toBeNull();
    expect({ ...opening, garland: first.garland }).toEqual(first);
    expect(applyEdit(opening, { garland: 'Crystal Beads' }, ctx).design).toEqual(first);
    // Start over: the same with nothing hung.
    const over = applyStartOver(ctx).design;
    expect(over).toEqual(openingDesign(cut, defaults));
    expect(over).toEqual({ ...firstDesign(cut, defaults), garland: null });
    expect(over).toEqual({ ...opening, ornaments: [] });
    // The theme is not touched: its tile, a capture and the film keep the string.
    expect(whole.themes.find((t) => t.id === defaults.theme)!.garland).toBe('Crystal Beads');
    expect(themeDesign(defaults.theme, whole, defaults, config.seed).garland).toBe('Crystal Beads');
    expect(applyTheme(defaults.theme, { ...ctx, cat: whole }).design.garland).toBe('Crystal Beads');
    // A link or a saved copy that wears the garland opens with it.
    expect(page(hashFromCode(encodeDesign(first, whole))).store.get().garland).toBe('Crystal Beads');
  });

  it('measures this device with the bead string on, since it measures cost', () => {
    // The lead's decision (332), point 4 (c). Measure this device loads the probe page (mode=probe), which has no
    // interface. Only the live page opens with the garland off, and only with no link and no saved copy: every page
    // with no interface (the probe, a capture, the autopilot, the film) draws the first view whole, string and all.
    expect(probeAddress('https://tree.example/?look=all')).toContain('mode=probe');
    const main = text('src/main.ts');
    expect(main).toContain("const withUi = blockout && mode === 'live';");
    expect(main).toContain('let firstDesign = firstView(cat, config.defaults, config.seed);\n  if (withUi) {');
    expect(main).toContain("firstDesign = from.source !== 'first' ? from.design : visitorsFirstView(cat, config.defaults, config.seed);");
    expect(main.split('visitorsFirstView(').length).toBe(2);
    expect(firstView(whole, defaults, config.seed).garland).toBe('Crystal Beads');
    for (const file of ['src/app/probe.ts', 'src/capture/api.ts', 'src/ui/film.ts', 'src/scenes/filmDriver.ts']) expect(text(file), file).not.toMatch(/visitorsFirstView\(|openingDesign\(/);
  });
});

describe('door (a), the panels', () => {
  const brushes = cut.ornamentFamilies.flatMap((f) => f.designs.map((design) => fitKind({ ...defaultOrnament(cut), design }, cut)));
  const at = (step: string, brush = brushes[0]!, design: Design = first): PanelState => ({ design, step, family: familyOf(brush.design, cut), brush, selected: null });
  const controls = (html: string, a: string): string[] => [...html.matchAll(new RegExp(`data-a="${a}"(?: data-v="([^"]*)")?`, 'g'))].map((m) => m[1] ?? '');
  const unesc = (s: string): string => s.replace(/&amp;/g, '&');

  it('draws the step row without Themes, each step with its own icon', () => {
    const rail = railHtml(cut, 'Lights');
    expect(controls(rail, 'step')).toEqual(['Lights', 'Ornaments', 'Garland', 'Topper', 'Base', 'Room']);
    expect(rail).not.toContain(THEMES_STEP);
    expect(rail).not.toContain('data-v="Tree"');
    for (const [name, art] of [['Lights', 'lights'], ['Ornaments', 'ornaments'], ['Room', 'room']] as const) expect(rail).toContain(`data-v="${name}" aria-current="${name === 'Lights' ? 'page' : 'false'}">${icon(art)}`);
    // The film's row, as this row was: seven, Tree first.
    const filmRail = railHtml(filmCut, 'Tree');
    expect(controls(filmRail, 'step')).toEqual(['Tree', 'Lights', 'Ornaments', 'Garland', 'Topper', 'Base', 'Room']);
    expect(filmRail).not.toContain(THEMES_STEP);
    for (const [name, art] of [['Tree', 'tree'], ['Lights', 'lights'], ['Room', 'room']] as const) expect(filmRail).toContain(`data-v="${name}" aria-current="${name === 'Tree' ? 'page' : 'false'}">${icon(art)}`);
    // The whole row is as it was.
    expect(controls(railHtml(whole, 'Themes'), 'step')).toEqual([...whole.steps]);
    expect(railHtml(whole, 'Themes')).toContain(`data-v="Tree" aria-current="false">${icon('tree')}`);
  });

  it('offers no tile, chip or swatch of an entry off the list in any step, and draws no chooser of one', () => {
    const allowed: Record<string, readonly string[]> = {
      heightFt: cut.heightsFt.map(String),
      lightColour: RELEASE.lightColours,
      motion: RELEASE.lightMotions,
      family: ['glass', 'shaped'],
      'brush-design': RELEASE.ornaments.map((r) => r.design),
      'brush-finish': ['Mirror', 'Satin', 'Glitter', 'Mercury'],
      'brush-colour': whole.colours.map((c) => c[0]!),
      'brush-size': RELEASE.ornamentSizes,
      garland: RELEASE.garlands,
      drape: RELEASE.garlandDrapes,
      topperSize: RELEASE.topperSizes,
      paper: RELEASE.papers,
    };
    // The height is a row of one entry now, and is not drawn in any step.
    const none = ['theme', 'species', 'snow', 'bulb', 'topper', 'base', 'room', 'heightFt'];
    for (const step of cut.steps) {
      for (const brush of step === 'Ornaments' ? brushes : [brushes[0]!]) {
        const html = stepHtml(at(step, brush), { ...ctx });
        expect(html.length, step).toBeGreaterThan(200);
        expect(html).not.toContain('undefined');
        for (const a of none) expect(controls(html, a), `${step}: a chooser of ${a}`).toEqual([]);
        for (const [a, list] of Object.entries(allowed)) for (const v of controls(html, a)) expect(list, `${step}: ${a} ${v}`).toContain(unesc(v));
        // No name of an entry that is off the list stands anywhere in the step.
        for (const name of ['Starry Night', 'Snow Scene', 'Spire', 'Nutcracker', 'Crackle', 'Frosted', 'Noble', 'Cabin', 'Tinsel', 'Angel', 'Wood Crate', 'Candle']) expect(html, `${step}: ${name}`).not.toContain(name);
        if (step === 'Ornaments') {
          expect(controls(html, 'brush-design')).toEqual(['Mercury', 'Matte', 'Ribbed', 'Quilted', 'Teardrop']);
          expect(controls(html, 'brush-finish'), brush.design).toEqual([...finishesFor(brush.design, cut)]);
        }
      }
    }
    // What stays, as ruled: Lights the six colours, the amount and the four motions. Tree has Height alone, and
    // that on the film's list alone: asked for on a visitor's page, the Tree step draws no chooser at all.
    const tree = stepHtml(at('Tree'), filmCtx);
    expect(controls(tree, 'heightFt')).toEqual(['6', '7.5']);
    for (const a of ['species', 'snow']) expect(controls(tree, a), `the film's Tree step: a chooser of ${a}`).toEqual([]);
    for (const a of ['heightFt', 'species', 'snow']) expect(controls(stepHtml(at('Tree'), ctx), a), `a visitor's page: a chooser of ${a}`).toEqual([]);
    const lights = stepHtml(at('Lights'), ctx);
    expect(controls(lights, 'lightColour')).toEqual(['warm', 'cool', 'multi', 'candy', 'frost']);
    expect(controls(lights, 'customLight').length).toBe(1);
    expect(controls(lights, 'lights').length).toBe(1);
    expect(controls(lights, 'motion')).toEqual(['steady', 'twinkle', 'fade', 'chase', 'sparkle']);
    expect(controls(stepHtml(at('Garland'), ctx), 'drape')).toEqual(['Spiral', 'Swag']);
    expect(controls(stepHtml(at('Garland'), ctx), 'rows').length).toBe(1);
    expect(controls(stepHtml(at('Topper'), ctx), 'topperSize')).toEqual(['Small', 'Medium', 'Large']);
    expect(controls(stepHtml(at('Topper'), ctx), 'topperGlow').length).toBe(1);
    expect(controls(stepHtml(at('Base'), ctx), 'gifts').length).toBe(2);
    expect(controls(stepHtml(at('Base'), ctx), 'paper').length).toBe(4);
    // Room: nothing leaves but the room's tile (decision (275)): the slider and both switches stay.
    const room = stepHtml(at('Room'), ctx);
    expect(controls(room, 'lamps').length).toBe(1);
    expect(controls(room, 'switch')).toEqual(['0', '1']);
  });

  it('offers Ribbed in Mirror and Satin only, and every other design in the four', () => {
    const ribbed = stepHtml(at('Ornaments', brushes.find((b) => b.design === 'Ribbed')!), ctx);
    expect(controls(ribbed, 'brush-finish')).toEqual(['Mirror', 'Satin']);
    for (const design of ['Mercury', 'Matte', 'Quilted', 'Teardrop']) expect(controls(stepHtml(at('Ornaments', brushes.find((b) => b.design === design)!), ctx), 'brush-finish'), design).toEqual(['Mirror', 'Satin', 'Glitter', 'Mercury']);
    // The whole catalogue offers every finish with every design, as the approved sheets have it.
    const all = stepHtml({ design: first, step: 'Ornaments', family: 'glass', brush: { ...defaultOrnament(whole), design: 'Ribbed' }, selected: null }, { ...ctx, cat: whole });
    expect(controls(all, 'brush-finish')).toEqual([...whole.finishes]);
  });

  it('shows Ribbed\'s own picture on its tile, in the finish the brush would take with it', () => {
    // Ribbed is built, but not in its show look's finish (Pearl), so its tile has no picture of the show look: it
    // has one for each finish it stands in (decision (273), B.3). The tile asks for the finish the brush would be
    // fitted to on a press: the brush's own where Ribbed stands in it, else Ribbed's first.
    const ribbedPicture = (html: string): string | null => /data-a="brush-design" data-v="Ribbed"[^>]*>(?:(?!<\/button>).)*?<img class="pic" src="[^"]*\/(ribbed[^"]*)"/s.exec(html)?.[1] ?? null;
    const mercury = brushes.find((k) => k.design === 'Mercury')!;
    const shown = (finish: string, cat: Catalogue = cut): string | null => ribbedPicture(stepHtml({ ...at('Ornaments', { ...mercury, finish }), family: 'glass' }, { ...ctx, cat }));
    expect(shown('Mirror')).toMatch(/^ribbed-mirror\.[0-9a-f]{8}\.webp$/);
    expect(shown('Satin')).toMatch(/^ribbed-satin\.[0-9a-f]{8}\.webp$/);
    expect(shown('Glitter')).toBe(shown('Mirror'));
    expect(shown('Mercury')).toBe(shown('Mirror'));
    // The brush on Ribbed itself: the tile shows what hangs.
    const ribbed = brushes.find((k) => k.design === 'Ribbed')!;
    expect(ribbedPicture(stepHtml(at('Ornaments', { ...ribbed, finish: 'Satin' }), ctx))).toBe(shown('Satin'));
    // Under the whole catalogue a brush in a finish Ribbed is not built in keeps the drawn shape: no picture lies.
    expect(shown('Glitter', whole)).toBeNull();
    expect(shown('Satin', whole)).toBe(shown('Satin'));
    // Every other design's tile is its show look's picture, whatever the brush.
    const others = (finish: string): string[] => [...stepHtml({ ...at('Ornaments', { ...mercury, finish }), family: 'glass' }, ctx).matchAll(/<img class="pic" src="[^"]*\/([a-z]+\.[0-9a-f]{8}\.webp)" alt="" width="256"/g)].map((m) => m[1]!);
    expect(others('Mirror').length).toBeGreaterThan(0);
    expect(others('Glitter')).toEqual(others('Mirror'));
  });

  it('keeps Start over within reach on the small layouts, and the one garland\'s tile as on and off', () => {
    // Start over stood in the Themes step on the compact and sheet layouts; with Themes gone it is the first step's last row.
    // With Tree gone too the first step is Lights; on the film's list it is Tree, as it was.
    const lightsStep = stepHtml(at('Lights'), ctx);
    expect(lightsStep).toContain('class="over-row first"');
    expect(controls(lightsStep, 'startOver').length).toBe(1);
    for (const step of cut.steps.slice(1)) expect(controls(stepHtml(at(step), ctx), 'startOver'), step).toEqual([]);
    const tree = stepHtml(at('Tree'), filmCtx);
    expect(tree).toContain('class="over-row first"');
    expect(controls(tree, 'startOver').length).toBe(1);
    for (const step of filmCut.steps.slice(1)) expect(controls(stepHtml(at(step), filmCtx), 'startOver'), step).toEqual([]);
    expect(stepHtml({ ...at('Tree'), family: 'glass', brush: defaultOrnament(whole) }, { ...ctx, cat: whole })).not.toContain('over-row');
    expect(text('src/ui/ui.css')).toContain('.over-row.first');
    // A chooser of one entry is not drawn unless the visitor may have none of that thing ((310), point 4). The garland
    // alone may be none: its one tile stays, a press takes the beads off and a second brings them back, the drape and
    // the rows kept. The topper and the base are always one, so their tiles stay out.
    const worn: Design = { ...first, garland: 'Crystal Beads', drape: 'Spiral', rows: 7 };
    const pressed = (html: string): string[] => [...html.matchAll(/aria-pressed="(true|false)" data-a="garland" data-v="([^"]*)"/g)].map((m) => `${m[2]} ${m[1]}`);
    expect(pressed(stepHtml(at('Garland', brushes[0]!, worn), ctx))).toEqual(['Crystal Beads true']);
    // The press, as src/ui/mount.ts makes it: the tile of the garland worn takes it off, any other puts that one on.
    expect(text('src/ui/mount.ts')).toContain('commit(applyEdit(d, { garland: v === d.garland ? null : v }, ctx));');
    const press = (d: Design, v: string): Design => applyEdit(d, { garland: v === d.garland ? null : v }, ctx).design;
    const bare = press(worn, 'Crystal Beads');
    expect([bare.garland, bare.drape, bare.rows]).toEqual([null, 'Spiral', 7]);
    expect(off(bare)).toEqual([]);
    const html = stepHtml(at('Garland', brushes[0]!, bare), ctx);
    expect(pressed(html)).toEqual(['Crystal Beads false']);
    expect(controls(html, 'drape')).toEqual(['Spiral', 'Swag']);
    expect(controls(html, 'rows').length).toBe(1);
    const back = press(bare, 'Crystal Beads');
    expect([back.garland, back.drape, back.rows]).toEqual(['Crystal Beads', 'Spiral', 7]);
    expect({ ...back, ornaments: [] }).toEqual({ ...worn, ornaments: [] });
    for (const step of ['Topper', 'Base']) for (const a of ['topper', 'base']) expect(controls(stepHtml(at(step), ctx), a), `${step} ${a}`).toEqual([]);
  });
});

describe('door (b), the themes', () => {
  it('keeps a theme only if every entry it names is on the list', () => {
    expect(whole.themes.filter((t) => themeWhole(t, whole, defaults)).map((t) => t.id)).toEqual(['classic']);
    const classic = whole.themes.find((t) => t.id === 'classic')!;
    // One entry off the list is enough: its room, its topper, one ornament it hangs.
    expect(themeWhole({ ...classic, room: 'cabin' }, whole, defaults)).toBe(false);
    expect(themeWhole({ ...classic, topper: 'Angel' }, whole, defaults)).toBe(false);
    expect(themeWhole(classic, whole, defaults, { ...RELEASE, ornaments: RELEASE.ornaments.filter((r) => r.design !== 'Quilted') })).toBe(false);
    expect(themeWhole(classic, whole, defaults, { ...RELEASE, themes: [] })).toBe(false);
    expect(off(applyTheme('classic', ctx).design)).toEqual([]);
    // A theme off the list asked for by name gives the default theme, not itself.
    expect(applyTheme('scandi', ctx).design).toEqual(applyTheme('classic', ctx).design);
  });

  it('offers the Themes step only where more than one theme is whole', () => {
    expect(cut.steps).not.toContain(THEMES_STEP);
    // A list that holds everything keeps every theme and the step.
    const everything: ReleaseList = {
      ...RELEASE,
      rooms: whole.rooms.map((r) => r.id),
      species: whole.species.map((s) => s.id),
      heightsFt: whole.heightsFt,
      snow: whole.snow.map((s) => s.id),
      bulbs: whole.bulbs.map((b) => b.id),
      lightAmount: { min: 0, max: 100000 },
      ornaments: whole.ornamentFamilies.flatMap((f) => f.designs.map((design) => ({ family: f.id, design, finishes: whole.finishes }))),
      garlands: whole.garlands,
      garlandDrapes: whole.garlandDrapes,
      toppers: whole.toppers,
      bases: whole.bases,
      themes: whole.themes.map((t) => t.id),
    };
    const wide = releaseCatalogue(whole, defaults, everything);
    expect(wide.themes.map((t) => t.id)).toEqual(whole.themes.map((t) => t.id));
    expect(wide.steps).toEqual(whole.steps);
  });
});

describe('doors (c) and (d), the share link and the saved copy', () => {
  const code = encodeDesign(old, whole);

  const fallen = (d: Design): void => {
    expect(off(d)).toEqual([]);
    // Nothing is dropped: each ornament keeps its place, its colour and its size.
    expect(d.ornaments.map((o) => [o.at, o.colour, o.size])).toEqual(old.ornaments.map((o) => [o.at, o.colour, o.size]));
    // A design off the list: the first listed design of its own family, else the first listed.
    expect(d.ornaments.map((o) => `${o.design} in ${o.finish}`)).toEqual([
      'Mercury in Glitter', // Starry Night is glass: the first listed glass design; Glitter stands with it and is kept
      'Teardrop in Mirror', // Spire is shaped: Teardrop; Crackle is off the list
      'Mercury in Mirror', // Nutcracker's family has no listed design: the first listed
      'Ribbed in Mirror', // Ribbed does not stand in Glitter: its first listed finish
      'Quilted in Glitter', // on the list: as it was
      'Teardrop in Mirror', // Frosted is off the list
    ]);
    // Everything else falls as it always did: to the first view's entry of that kind.
    expect([d.species, d.snow, d.bulb, d.topper, d.base, d.garland, d.room]).toEqual(['fraser', 'none', 'micro', 'Gold Star', 'Linen Skirt', 'Crystal Beads', 'living']);
  };

  it('opens a link made before the list, with what is off the list fallen on it and nothing dropped', () => {
    expect(off(decodeDesign(code, whole, defaults)!).length).toBeGreaterThan(5);
    const { store, source } = page(hashFromCode(code));
    expect(source).toBe('link');
    fallen(store.get());
    // The link the page then gives is coded against the whole catalogue and opens to the same tree, here and under a longer list.
    const again = page(hashFromCode(store.code()));
    expect(again.store.get()).toEqual(store.get());
    expect(decodeDesign(store.code(), whole, defaults)).toEqual(store.get());
    // The fall is the same done twice.
    expect(releaseFall(releaseFall(old, whole, cut), whole, cut)).toEqual(releaseFall(old, whole, cut));
    for (const junk of [null, 7, 'x', [], {}, { ornaments: 'x' }, { ornaments: [null, 3, [], {}] }]) expect(() => releaseFall(junk, whole, cut)).not.toThrow();
  });

  it('opens the copy saved in the browser the same way, and saves against the whole catalogue', () => {
    const storage = memory();
    storage.data.set(SAVE_KEY, code);
    const { store, source } = page('', storage);
    expect(source).toBe('saved');
    fallen(store.get());
    store.change({ ...store.get(), gifts: 2 });
    expect(decodeDesign(storage.data.get(SAVE_KEY)!, whole, defaults)).toEqual(store.get());
    expect(off(page('', storage).store.get())).toEqual([]);
  });

  it('opens a link that names the drape Cascade, off the list since decision (447), with Swag: the first view\'s drape, the string and its rows kept', () => {
    const asked: Design = { ...first, garland: 'Crystal Beads', drape: 'Cascade', rows: 7 };
    const link = encodeDesign(asked, whole);
    expect(decodeDesign(link, whole, defaults)!.drape).toBe('Cascade');
    const { store, source } = page(hashFromCode(link));
    expect(source).toBe('link');
    expect([store.get().garland, store.get().drape, store.get().rows]).toEqual(['Crystal Beads', 'Swag', 7]);
    expect(off(store.get())).toEqual([]);
    // The copy saved in the browser falls the same way.
    const storage = memory();
    storage.data.set(SAVE_KEY, link);
    const saved = page('', storage);
    expect(saved.source).toBe('saved');
    expect([saved.store.get().garland, saved.store.get().drape, saved.store.get().rows]).toEqual(['Crystal Beads', 'Swag', 7]);
  });

  it('never carries the word list in a share link', () => {
    const place = { origin: 'https://tree.example', pathname: '/', hash: '' };
    expect(shareAddress({ ...place, search: '?list=whole' }, 'abc')).toBe('https://tree.example/#d=abc');
    // Mended by decision (661), point 4 (f): the look word goes with the link in a review build alone (the third
    // word of the call); a release build's link carries none (tests/ui-doors.test.ts). The list goes with neither.
    expect(shareAddress({ ...place, search: '?look=all&list=whole&level=low' }, 'abc', true)).toBe('https://tree.example/?look=all&level=low#d=abc');
    expect(shareAddress({ ...place, search: '?look=all&list=whole&level=low' }, 'abc', false)).toBe('https://tree.example/?level=low#d=abc');
    expect(shareAddress({ ...place, search: '?list' }, 'abc')).toBe('https://tree.example/#d=abc');
    expect(shareAddress({ ...place, search: '?scene=blockout' }, 'abc')).toBe('https://tree.example/?scene=blockout#d=abc');
  });
});

describe('doors (e), (f) and (g): Surprise me, undo and redo, the keys', () => {
  it('surprises with listed entries alone, at every step, over many turns', () => {
    const { store } = page('');
    for (let turn = 1; turn <= 40; turn += 1) {
      for (const step of [...cut.steps, THEMES_STEP]) {
        store.change(applySurprise(store.get(), step, turn, ctx).design);
        expect(off(store.get()), `${step}, turn ${turn}`).toEqual([]);
      }
    }
    expect(store.depth().undo).toBeGreaterThan(40);
  });

  it('undoes and redoes through listed trees alone, whatever was handed to the store', () => {
    const { store } = page(hashFromCode(encodeDesign(old, whole)));
    // A change that names entries off the list (no control makes one) still comes out on the list.
    store.change({ ...store.get(), species: 'noble', topper: 'Angel', ornaments: [...store.get().ornaments, orn(40, 'Snow Scene', 'Clear'), orn(41, 'Ribbed', 'Mercury')] });
    expect(off(store.get())).toEqual([]);
    expect(store.get().ornaments.slice(-2).map((o) => `${o.design} in ${o.finish}`)).toEqual(['Mercury in Mirror', 'Ribbed in Mirror']);
    store.change(applyFill(store.get(), fitKind({ ...defaultOrnament(cut), design: 'Ribbed', finish: 'Glitter' }, cut), ctx).design);
    store.change(applyTheme('classic', ctx).design);
    store.change(applyStartOver(ctx).design);
    const seen: Design[] = [store.get()];
    while (store.undo()) seen.push(store.get());
    while (store.redo()) seen.push(store.get());
    expect(seen.length).toBeGreaterThan(6);
    for (const d of seen) expect(off(d)).toEqual([]);
    store.reset(old);
    expect(off(store.get())).toEqual([]);
  });

  it('hangs by the keys and the pointer only what the panel shows: the ornament to hang next is always fitted', () => {
    // The keys turn the tree, walk the controls shown and hang the ornament to hang next; none names an entry by itself.
    for (const f of whole.ornamentFamilies) {
      for (const design of f.designs) {
        for (const finish of whole.finishes) {
          const k = fitKind({ ...defaultOrnament(cut), design, finish }, cut);
          const listed = RELEASE.ornaments.some((r) => r.design === design);
          if (listed) expect(RELEASE.ornaments.some((r) => r.design === k.design && r.finishes.includes(k.finish)), `${design} in ${finish}`).toBe(true);
          // Under the whole catalogue nothing is fitted.
          expect(fitKind({ ...defaultOrnament(whole), design, finish }, whole).finish).toBe(finish);
        }
      }
    }
    const { store } = page('');
    const brush = fitKind({ ...defaultOrnament(cut), design: 'Ribbed', finish: 'Glitter' }, cut);
    expect(brush.finish).toBe('Mirror');
    const hung = applyHang(store.get(), 5, brush, ctx);
    store.change(hung.design);
    expect(off(store.get())).toEqual([]);
    // A restyle of a hung ornament to a design that does not stand in its finish lands on the list too.
    const glitter = store.get().ornaments.find((o) => o.finish === 'Glitter')!;
    store.change(applyRestyle(store.get(), glitter.at, { design: 'Ribbed' }, ctx).design);
    expect(store.get().ornaments.find((o) => o.at === glitter.at)).toMatchObject({ design: 'Ribbed', finish: 'Mirror' });
    // The interface fits the ornament to hang next where it is made and where it is changed.
    const mount = text('src/ui/mount.ts');
    expect(mount).toContain('let brush: Kind = fitKind(defaultOrnament(cat), cat);');
    expect(mount).toContain('const fitted = fitKind({ ...shownKind(state()), [field]: v } as Kind, cat);');
  });
});

describe('the hand-over and the build word', () => {
  const main = text('src/main.ts');

  it('hands the cut catalogue to the live page alone: the film, capture, autopilot and probe pages keep the whole', () => {
    expect(main).toContain("const list = !withUi ? 'whole' : REVIEW_BUILD ? listHeld(location.search, true) : 'release';");
    expect(main).toContain("const cat = list === 'release' ? releaseCatalogue(whole, config.defaults) : whole;");
    expect(main).toContain("const withUi = blockout && mode === 'live';");
    // The page says which list it holds in one attribute a tool can read: data-list on the body.
    expect(main).toContain('if (withUi) document.body.dataset.list = list;');
    // The scene and the page's own entry are made from the whole config. The film's panel alone is handed the list
    // cut for the release (decision (791)), by the page's entry and not by the film's own file; one word hands it the whole.
    expect(main).toContain('createBlockout(config, firstDesign)');
    expect(main).toContain('installApi({ config, canvas, renderer, scene, mode, level })');
    expect(main).toContain('runProbe({ config, canvas,');
    // By the film's own list (decision (1528), 5.e): the visitor's list has lost a height and the Tree step, the film's has not.
    expect(main).toContain('config: filmPanelWhole(location.search) ? config : { ...config, catalogue: releaseCatalogue(config.catalogue, config.defaults, FILM_RELEASE) },');
    expect(main).toContain('wholeSteps: config.catalogue.steps,');
    for (const file of ['src/ui/film.ts', 'src/app/probe.ts', 'src/capture/api.ts']) expect(text(file), file).not.toContain('/release');
    // The link and the saved copy are read against the whole catalogue, and the store falls them on the list.
    expect(main).toContain('startingDesign({ hash: location.hash, storage }, whole, config.defaults, hang)');
    // A design at a height off the list is switched to the page's height first (heightFall; tests/ui-one-height.test.ts).
    expect(main).toContain('before: cat === whole ? undefined : (raw) => releaseFall(heightFall(raw, whole, cat, config.defaults, config.seed, hang), whole, cat),');
    expect(main).toContain('codes: whole,');
  });

  it('reads the word list=whole in a review build alone: the same address gives the release list without the build word', () => {
    expect([LIST_WORD, LIST_WHOLE]).toEqual(['list', 'whole']);
    expect(listHeld('?list=whole', true)).toBe('whole');
    expect(listHeld('?list=whole', false)).toBe('release');
    expect(listHeld('?look=all&list=whole', true)).toBe('whole');
    expect(listHeld('?look=all&list=whole', false)).toBe('release');
    for (const search of ['', '?list', '?list=', '?list=all', '?list=WHOLE', '?lists=whole', '?look=all']) {
      expect(listHeld(search, true), search).toBe('release');
      expect(listHeld(search, false), search).toBe('release');
    }
    // The way back from the probe carries the word in a review build alone.
    const probe = probeAddress('https://tree.example/?list=whole&look=all');
    expect(backAddress(probe, true)).toBe('https://tree.example/?list=whole&look=all');
    expect(backAddress(probe, false)).toBe('https://tree.example/?look=all');
    expect(backAddress(probeAddress('https://tree.example/?list=all'), true)).toBe('https://tree.example/');
  });

  it('is no review build unless the build\'s own command line says so: no env file of the repository holds the build word', () => {
    expect(REVIEW_WORD).toBe('VITE_CTB_REVIEW');
    // This run was given no build word, so it must read as a build without one. An env file that held the word would make this fail.
    expect(REVIEW_BUILD).toBe(false);
    const names = readdirSync(root).filter((n) => n === '.env' || n.startsWith('.env.'));
    for (const name of names) expect(text(name), `${name} holds the build word`).not.toContain(REVIEW_WORD);
    // Nor do the build's own files: the word comes from the command line of a review build and from nowhere else.
    for (const file of ['package.json', 'vite.config.ts', 'index.html']) expect(text(file), file).not.toContain(REVIEW_WORD);
    expect(text('src/app/review.ts')).toContain("export const REVIEW_BUILD: boolean = import.meta.env.VITE_CTB_REVIEW === '1';");
  });

  it('mounts the two review controls in a review build alone', () => {
    expect(main.match(/mountRealUnits\(/g)?.length).toBe(1);
    expect(main).toContain('if (REVIEW_BUILD) mountRealUnits(ui.root, location);');
    // The interface itself never mounts them.
    expect(text('src/ui/mount.ts')).not.toContain('mountRealUnits');
  });
});

// The classic theme under the cut catalogue is the classic theme: the list changes what is offered, not what a listed tree is.
describe('a listed tree', () => {
  it('is the same tree under the list as under the whole catalogue', () => {
    expect(themeDesign('classic', cut, defaults, config.seed)).toEqual(themeDesign('classic', whole, defaults, config.seed));
    const c: Catalogue = cut;
    expect(c.ornamentMax).toBe(whole.ornamentMax);
  });
});

describe('the tools of the interface and the two lists', () => {
  it('asks a live page for the whole catalogue once, before a design\'s code, and in the page\'s own word', () => {
    expect(WHOLE_WORD).toBe(`${LIST_WORD}=${LIST_WHOLE}`);
    expect(wholeQuery('scene=blockout')).toBe('scene=blockout&list=whole');
    expect(wholeQuery('')).toBe('list=whole');
    expect(wholeQuery('scene=blockout&list=whole&look=all')).toBe('scene=blockout&look=all&list=whole');
    expect(wholeQuery('scene=blockout#d=AB&C')).toBe('scene=blockout&list=whole#d=AB&C');
    expect(listHeld(`?mode=live&${wholeQuery('scene=blockout')}`, true)).toBe('whole');
  });

  it('opens a live page with the word and stops at once where the page holds the release list', async () => {
    const asked: string[] = [];
    const closed: string[] = [];
    const stops: string[] = [];
    /** A page that holds `held`, whatever it is asked. */
    const page = (held: string | null) => async (o: { query?: string; mode?: string }) => {
      asked.push(`${o.mode ?? 'capture'}:${o.query ?? ''}`);
      return { page: { evaluate: async <T,>(_run: () => T): Promise<T> => held as T }, close: async () => void closed.push('closed') };
    };
    const stop = (line: string): void => void stops.push(line);
    // A review build's page holds the whole: the tool goes on.
    await openWhole(page('whole'), { stop })({ query: 'scene=blockout', mode: 'live' });
    expect(asked.at(-1)).toBe('live:scene=blockout&look=plain&list=whole');
    expect(stops).toEqual([]);
    // A build without the word holds the release list whatever is asked: the tool stops, with the line that says why.
    await expect(openWhole(page('release'), { stop })({ query: 'scene=blockout', mode: 'live' })).rejects.toThrow();
    expect(stops).toEqual([NEEDS_WHOLE]);
    expect(NEEDS_WHOLE).toMatch(/^STOPPED: /);
    expect(NEEDS_WHOLE).toContain('VITE_CTB_REVIEW=1');
    expect(closed).toEqual(['closed']);
    // A capture, autopilot or probe page is opened as written and not asked what it holds.
    await openWhole(page(null), { stop })({ query: 'scene=blockout&still=4' });
    await openWhole(page(null), { stop })({ query: 'x', mode: 'probe' });
    expect(asked.slice(-2)).toEqual(['capture:scene=blockout&still=4', 'probe:x']);
    expect(stops.length).toBe(1);
    // The visitor's sitting: no word, and the page must hold the release list.
    await openWhole(page('release'), { whole: false, stop })({ query: 'scene=blockout', mode: 'live' });
    expect(asked.at(-1)).toBe('live:scene=blockout');
    await expect(openWhole(page('whole'), { whole: false, stop })({ query: 'scene=blockout', mode: 'live' })).rejects.toThrow();
    expect(stops.length).toBe(2);
    expect(stops[1]).toMatch(/^STOPPED: /);
  });

  it('tells from a build\'s scripts whether the review controls and the word are in it', () => {
    const controls = 'const h=document.createElement(`div`);h.id=`hud-review`;';
    const word = 'function aC(e,t){return t&&new URLSearchParams(e).get(`list`)===`whole`?`whole`:`release`}';
    expect(buildKind(controls + word)).toEqual({ controls: true, list: true, kind: 'review' });
    expect(buildKind('let u=a?`release`:`whole`;document.body.dataset.list=u;')).toEqual({ controls: false, list: false, kind: 'release' });
    expect(buildKind(controls).kind).toBe('mixed');
    expect(buildKind(word).kind).toBe('mixed');
    expect(buildWords(buildKind(controls + word))).toMatch(/^REVIEW BUILD/);
    expect(buildWords(buildKind(''))).toMatch(/^RELEASE BUILD/);
    expect(buildWords(buildKind(word))).toMatch(/^MIXED, a fault/);
    // The holder the tool looks for is the one the controls are mounted in, and it is made nowhere else in the page.
    expect(text('src/ui/units.ts')).toContain("holder.id = 'hud-review'");
    const made = readdirSync(new URL('src/', root), { recursive: true, encoding: 'utf8' }).filter((n) => /\.(ts|html)$/.test(n) && text(`src/${n}`).includes('hud-review'));
    expect(made).toEqual(['ui/units.ts']);
  });

  it('opens every live page of the interface\'s tools through the one way that names the list', () => {
    // A tool that opens a live page by tools/lib/browser.mjs wraps that call; the visitor's sitting alone asks no word.
    const tools = readdirSync(new URL('tools/', root)).filter((n) => /^ui-.*\.mjs$/.test(n));
    const bare: string[] = [];
    for (const n of tools) {
      const t = text(`tools/${n}`);
      if (!/mode: 'live'/.test(t)) continue;
      if (!/openWhole\(/.test(t) || /import \{[^}]*\bopenCapture\b(?! as)[^}]*\} from '\.\/lib\/browser\.mjs'/.test(t)) bare.push(n);
    }
    expect(bare).toEqual([]);
    expect(text('tools/ui-check.mjs')).toContain("openWhole(openPage, { whole: !process.argv.includes('--release') })");
    expect(text('tools/ui-pass.mjs')).toContain('&${WHOLE_WORD}');
  });
});

describe('the visitor\'s sitting and the first view (decision (415))', () => {
  it('tells the seconds to the first view, judges nothing by them, and waits long enough for the real units', () => {
    const tool = text('tools/ui-check.mjs');
    const from = tool.indexOf('async function releaseSeen() {');
    const walk = tool.slice(from, tool.indexOf('\nasync function ', from + 1));
    expect(walk).toContain('await loaderGone(page, 300000);');
    expect(walk).toContain('tell(`release, ${size}: the first view`, ');
    expect(walk).toContain("cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });");
    // Every other sitting keeps its own wait.
    expect(tool).toContain("const loaderGone = (page, timeout = 120000) => page.waitForFunction(() => !document.getElementById('loader'), null, { timeout });");
    expect(tool.match(/loaderGone\(page, \d+\)/g)).toEqual(['loaderGone(page, 300000)']);
  });

  it('gives a picture and a press three minutes on that page, and tells how long the first picture took', () => {
    // The trial's first run: at the laptop size the first picture did not come within the browser's own 30 s.
    const tool = text('tools/ui-check.mjs');
    const from = tool.indexOf('async function releaseSeen() {');
    const walk = tool.slice(from, tool.indexOf('\nasync function ', from + 1));
    const set = walk.indexOf('page.setDefaultTimeout(180000);');
    expect(set).toBeGreaterThan(-1);
    expect(set).toBeLessThan(walk.indexOf('await loaderGone(page, 300000);'));
    expect(walk).toContain('tell(`release, ${size}: the first picture`, ');
    // No other sitting's limit moves by it.
    expect(tool.match(/setDefaultTimeout\(/g)).toHaveLength(1);
  });
});

