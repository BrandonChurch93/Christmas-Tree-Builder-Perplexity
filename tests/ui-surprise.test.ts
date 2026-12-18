// SURPRISE ME MOVES SOMETHING (the lead's decision (573), points 3 and 4). On the release list the Tree step holds one
// species, two heights and one snow, and the pick of the height forbade nothing: the first press on a fresh page picked
// the height the tree had, and nothing a visitor sees moved. The rule now: a press changes the design of the open step
// in at least one part whenever the list in hand holds another pick for that step. The pick stays a thing of the seed
// and the press count. The Room step with one room on the list picks another named lamp level (decision (581), 2).
//
// ONE HEIGHT (decisions (1528), 5 and (1534), 5): the visitor's list has since lost the 6 ft height and with it the
// Tree step, so on a visitor's page Surprise me is carried by five steps. The rows on the Tree step keep their
// strength: they are asked of the film's list (FILM_RELEASE: the release list as it stood, both heights, Tree in the
// row), where the flaw was and where the rule still has to hold.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { LAMP_LEVELS, defaultOrnament, familyOf, lampName, sameDesign, type Design } from '../src/app/design';
import { createDesignStore } from '../src/app/history';
import { FILM_RELEASE, fitKind, releaseCatalogue, releaseFall } from '../src/app/release';
import { visitorsFirstView } from '../src/scenes/themes';
import { applyEdit, applyFill, applySurprise, type Ctx } from '../src/ui/actions';
import { stepHtml, type PanelState } from '../src/ui/steps';

const config = raw as unknown as Config;
const whole = config.catalogue;
const defaults = config.defaults;
const cut = releaseCatalogue(whole, defaults);
const ctx: Ctx = { cat: cut, defaults, seed: config.seed };
const all: Ctx = { cat: whole, defaults, seed: config.seed };
/** The film's list: the release list with both heights and the Tree step, as a visitor's page held it before. */
const film = releaseCatalogue(whole, defaults, FILM_RELEASE);
const filmCtx: Ctx = { cat: film, defaults, seed: config.seed };

/** The design a fresh visitor's page opens on. */
const fresh = visitorsFirstView(cut, defaults, config.seed);
const brush = fitKind(defaultOrnament(cut), cut);
const panel = (step: string, design: Design): PanelState => ({ design, step, family: familyOf(brush.design, cut), brush, selected: null });
const carries = (step: string, c: Ctx = ctx): boolean => stepHtml(panel(step, fresh), c).includes('data-a="surprise"');

/** More than one design to press from: the fresh page's, one with the garland on, one with all moved. */
const dressed = applyEdit(fresh, { garland: cut.garlands[0]!, heightFt: cut.heightsFt[0]!, drape: cut.garlandDrapes[0]!, rows: cut.garlandRows.min }, ctx).design;
/** Under the film's list that second design has the tree short too, as it had here before: 6 ft. */
const short = applyEdit(fresh, { garland: film.garlands[0]!, heightFt: film.heightsFt[0]!, drape: film.garlandDrapes[0]!, rows: film.garlandRows.min }, filmCtx).design;
const moved = applyEdit(
  applyFill(fresh, brush, ctx).design,
  { lightColour: cut.lightColours.filter((c) => c.id !== 'custom').at(-1)!.id, lights: cut.lightAmount.min, motion: cut.lightMotions.at(-1)!.id, topperSize: cut.topperSizes.at(-1)!, gifts: cut.gifts.max, paper: cut.papers.at(-1)![0]!, lamps: 20 },
  ctx,
).design;
const FROM: readonly (readonly [string, Design])[] = [['the fresh page', fresh], ['the garland on', dressed], ['all parts moved', moved]];
const FILM_FROM: readonly (readonly [string, Design])[] = [['the fresh page', fresh], ['the garland on, the tree short', short], ['all parts moved', moved]];
const TURNS = 300;
/** The steps of a visitor's page that carry Surprise me. */
const STEPS = ['Lights', 'Garland', 'Topper', 'Base', 'Room'] as const;
/** Each step that carries it, with the list it is asked of: the five of the visitor's page, and Tree of the film's list. */
const ASKED: readonly (readonly [string, Ctx, readonly (readonly [string, Design])[]])[] = [['Tree', filmCtx, FILM_FROM], ...STEPS.map((step) => [step, ctx, FROM] as const)];

describe('Surprise me on the release list', () => {
  it("is carried by five steps of a visitor's page and by six of the film's list, and the Ornaments step has none", () => {
    expect(cut.steps.filter((step) => carries(step))).toEqual(['Lights', 'Garland', 'Topper', 'Base', 'Room']);
    expect(film.steps.filter((step) => carries(step, filmCtx))).toEqual(['Tree', 'Lights', 'Garland', 'Topper', 'Base', 'Room']);
    expect(carries('Ornaments')).toBe(false);
    expect(carries('Ornaments', filmCtx)).toBe(false);
    expect(short.heightFt).toBe(6);
    expect(dressed.heightFt).toBe(7.5);
  });

  it('holds another pick at each of them but Room, and one room with three named lamp levels there', () => {
    // What the list in hand holds at each step: the parts with more than one pick. The visitor's list holds none
    // for the tree (and has no Tree step); the film's list holds the two heights.
    expect([cut.species.length, cut.heightsFt.length, cut.snow.length]).toEqual([1, 1, 1]);
    expect([film.species.length, film.heightsFt.length, film.snow.length]).toEqual([1, 2, 1]);
    expect(cut.bulbs.length).toBe(1);
    expect(cut.lightColours.filter((c) => c.id !== 'custom').length).toBeGreaterThan(1);
    expect(cut.lightMotions.length).toBeGreaterThan(1);
    expect([cut.garlands.length, cut.garlandDrapes.length]).toEqual([1, 2]);
    expect([cut.toppers.length, cut.topperSizes.length]).toEqual([1, 3]);
    expect(cut.bases.length).toBe(1);
    expect(cut.papers.length).toBeGreaterThan(1);
    expect(cut.rooms.length).toBe(1);
    expect(LAMP_LEVELS).toEqual({ Dark: 8, Evening: 62, Bright: 100 });
    expect(Object.entries(LAMP_LEVELS).map(([name, level]) => lampName(level) === name)).toEqual([true, true, true]);
  });

  it('was the flaw: the first press at the Tree step of a fresh page picks the height the tree has, and now moves it', () => {
    expect(fresh.heightFt).toBe(7.5);
    const after = applySurprise(fresh, 'Tree', 1, filmCtx).design;
    expect(after.heightFt).toBe(6);
    expect(sameDesign(after, fresh, film)).toBe(false);
    // On a visitor's page there is no Tree step to press it at; asked all the same, with no other pick the tree stays.
    for (let turn = 1; turn <= 40; turn += 1) expect(applySurprise(fresh, 'Tree', turn, ctx).design.heightFt, `press ${turn}`).toBe(7.5);
  });

  it("changes the design at every press, at each of the five steps of a visitor's page and at Tree of the film's list, over many turns and from more than one design", () => {
    let presses = 0;
    for (const [step, c, from] of ASKED) {
      for (const [name, design] of from) {
        for (let turn = 1; turn <= TURNS; turn += 1) {
          const after = applySurprise(design, step, turn, c).design;
          if (sameDesign(after, design, c.cat)) throw new Error(`${step}, from ${name}, turn ${turn}: the press left the design as it stood`);
          presses += 1;
        }
      }
    }
    expect(presses).toBe(6 * FROM.length * TURNS);
    // A cap of its own (decision (725), point 6): beside the whole suite on a loaded machine the many presses passed the suite's cap.
  }, 90_000);

  it('changes it press after press on one page too, the design of each press handed to the next', () => {
    for (const [step, c] of ASKED) {
      const store = createDesignStore(fresh, { catalogue: c.cat, codes: whole, before: (r) => releaseFall(r, whole, c.cat), defaults, storage: null });
      for (let turn = 1; turn <= TURNS; turn += 1) {
        expect(store.change(applySurprise(store.get(), step, turn, c).design), `${step}, press ${turn}`).toBe(true);
      }
    }
  });

  it('moves only the parts of the open step', () => {
    const KEPT: Record<string, readonly (keyof Design)[]> = {
      Tree: ['bulb', 'lightColour', 'lights', 'motion', 'garland', 'drape', 'rows', 'topper', 'topperSize', 'base', 'gifts', 'paper', 'room', 'lamps'],
      Lights: ['species', 'heightFt', 'snow', 'garland', 'drape', 'rows', 'topper', 'topperSize', 'base', 'gifts', 'paper', 'room', 'lamps'],
      Garland: ['species', 'heightFt', 'snow', 'bulb', 'lightColour', 'lights', 'motion', 'topper', 'topperSize', 'base', 'gifts', 'paper', 'room', 'lamps'],
      Topper: ['species', 'heightFt', 'snow', 'bulb', 'lightColour', 'lights', 'motion', 'garland', 'drape', 'rows', 'base', 'gifts', 'paper', 'room', 'lamps'],
      Base: ['species', 'heightFt', 'snow', 'bulb', 'lightColour', 'lights', 'motion', 'garland', 'drape', 'rows', 'topper', 'topperSize', 'room', 'lamps'],
      Room: ['species', 'heightFt', 'snow', 'bulb', 'lightColour', 'lights', 'motion', 'garland', 'drape', 'rows', 'topper', 'topperSize', 'base', 'gifts', 'paper', 'room'],
    };
    for (const [step, kept] of Object.entries(KEPT)) {
      const [, c, from] = ASKED.find(([name]) => name === step)!;
      for (const [name, design] of from) {
        for (let turn = 1; turn <= 40; turn += 1) {
          const after = applySurprise(design, step, turn, c).design;
          for (const part of kept) expect(after[part], `${step}, from ${name}, turn ${turn}, ${part}`).toEqual(design[part]);
        }
      }
    }
  });

  it('is the same pick for the same press, and the press that already moved something is picked as before', () => {
    for (const c of [ctx, filmCtx]) {
      for (const step of c.cat.steps) {
        for (const [, design] of c === ctx ? FROM : FILM_FROM) {
          const a = applySurprise(design, step, 7, c).design;
          const b = applySurprise(design, step, 7, c).design;
          expect(sameDesign(a, b, c.cat)).toBe(true);
        }
      }
    }
    // The clock and chance are not read: the pick is the seed's and the press count's.
    const code = readFileSync('src/ui/actions.ts', 'utf8');
    const surprise = code.slice(code.indexOf('const pickOf = '), code.indexOf('/** Another room'));
    expect(surprise).not.toMatch(/Date\.|performance\.|Math\.random/);
    expect(surprise).toContain('hash01');
  });

  it('at the Room step, with one room on the list, picks another named lamp level at every press', () => {
    // (581) 2 and 3: from each design, 300 presses: the design after is never the design before, and the name of the
    // lamp level after is never the name before. The room stays, both switches go on.
    const seen = new Set<string>();
    for (const [name, design] of FROM) {
      for (let turn = 1; turn <= TURNS; turn += 1) {
        const after = applySurprise(design, 'Room', turn, ctx).design;
        if (sameDesign(after, design, cut)) throw new Error(`Room, from ${name}, turn ${turn}: the press left the design as it stood`);
        if (lampName(after.lamps) === lampName(design.lamps)) throw new Error(`Room, from ${name}, turn ${turn}: the lamp level's name stayed ${lampName(design.lamps)}`);
        expect(Object.values(LAMP_LEVELS)).toContain(after.lamps);
        expect(after.room).toBe(design.room);
        expect(after.switches).toEqual([true, true]);
        seen.add(`${lampName(design.lamps)} to ${lampName(after.lamps)}`);
      }
    }
    // The fresh page and the garland's design stand at Evening, the third at 20 (Dark): both other names come up from each.
    expect(lampName(fresh.lamps)).toBe('Evening');
    expect(lampName(moved.lamps)).toBe('Dark');
    expect([...seen].sort()).toEqual(['Dark to Bright', 'Dark to Evening', 'Evening to Bright', 'Evening to Dark']);
  });

  it('at the Room step, press after press on one page, never keeps the name of the lamp level', () => {
    let design = fresh;
    const names = new Set<string>();
    for (let turn = 1; turn <= TURNS; turn += 1) {
      const after = applySurprise(design, 'Room', turn, ctx).design;
      expect(lampName(after.lamps), `press ${turn}`).not.toBe(lampName(design.lamps));
      names.add(lampName(after.lamps));
      design = after;
    }
    expect([...names].sort()).toEqual(['Bright', 'Dark', 'Evening']);
  });
});

describe('Surprise me on the whole catalogue', () => {
  it('changes the design at every press at every step that has another pick, Room among them', () => {
    const first = visitorsFirstView(whole, defaults, config.seed);
    for (const step of ['Themes', 'Tree', 'Lights', 'Garland', 'Topper', 'Base', 'Room']) {
      for (let turn = 1; turn <= TURNS; turn += 1) {
        const after = applySurprise(first, step, turn, all).design;
        if (sameDesign(after, first, whole)) throw new Error(`${step}, turn ${turn}: the press left the design as it stood`);
      }
    }
  });
});
