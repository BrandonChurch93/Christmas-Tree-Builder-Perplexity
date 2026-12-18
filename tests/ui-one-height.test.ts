// ONE HEIGHT (decisions (1528), 5 and (1534)).
//
// Brandon, 12:14 PM MT, Dec 18: "When you switch the tree's height, there's like a flash where like the whole scene
// has to reload. I don't think anyone's gonna care about the height selection because they're so close anyways. We
// should probably just let them use the bigger one to avoid that ugly part of the screen switching."
//
// The rule. Every visitor has the fir at 7.5 ft. The release list holds that height alone; the Tree step, with
// nothing left to choose, leaves the row as Themes left it: six steps, the page opens on Lights, Start over in the
// first step. A saved copy or a link at 6 ft opens straight at 7.5 ft with no error, its balls fitted as a switch of
// the height fitted them. No press on the page changes the height. The film does not move: its panel is cut by a
// list of its own, the release list as it stood at the PC's pin 47955063 (seven steps, both heights).
//
// THE LIST OF THE 69TH is the film's list, word for word. Rows marked (69th) show the same question asked of a page
// cut by that list and answered the other way: that is the page as the 69th had it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import { SAVE_KEY, defaultOrnament, encodeDesign, hashFromCode, repairDesign, sameDesign, startingDesign, type Design, type DesignStorage } from '../src/app/design';
import { createDesignStore, type DesignStore } from '../src/app/history';
import { FILM_RELEASE, RELEASE, THEMES_STEP, TREE_STEP, heightFall, releaseCatalogue, releaseFall } from '../src/app/release';
import { openingView, repairView } from '../src/app/view';
import type { Config } from '../src/core/config';
import { editDesign } from '../src/scenes/edits';
import { firstView, visitorsFirstView } from '../src/scenes/themes';
import { hangLookup, hangRise, treeOf } from '../src/scenes/trees';
import { applyHang, applyStartOver, applySurprise, type Ctx } from '../src/ui/actions';
import { copy } from '../src/ui/copy';
import { railHtml, stepHtml, type PanelState } from '../src/ui/steps';

const config = raw as unknown as Config;
const whole = config.catalogue;
const defaults = config.defaults;
const seed = config.seed;
/** The catalogue a visitor's page holds. */
const cut = releaseCatalogue(whole, defaults);
/** The catalogue the film's panel holds, which is the one a visitor's page held in the 69th. */
const film = releaseCatalogue(whole, defaults, FILM_RELEASE);
const ctx: Ctx = { cat: cut, defaults, seed };
const filmCtx: Ctx = { cat: film, defaults, seed };
const hang = hangLookup(seed);
const rise = hangRise(seed);
const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
const SIX = ['Lights', 'Ornaments', 'Garland', 'Topper', 'Base', 'Room'];
const SEVEN = ['Tree', ...SIX];

const state = (design: Design, step: string, c: Ctx): PanelState => ({ design, step, family: c.cat.ornamentFamilies[0]!.id, brush: defaultOrnament(c.cat), selected: null });
const html = (design: Design, step: string, c: Ctx): string => stepHtml(state(design, step, c), c);
const count = (text: string, part: string): number => text.split(part).length - 1;

function memory(): DesignStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
}

/** The live page's store as src/main.ts makes it (the rows at the foot pin that it does). */
function page(hash: string, storage: DesignStorage | null, cat = cut, fall = true): { store: DesignStore; source: string } {
  const from = startingDesign({ hash, storage }, whole, defaults, hang);
  const first = from.source !== 'first' ? from.design : visitorsFirstView(cat, defaults, seed);
  const before = (r: unknown): unknown => releaseFall(fall ? heightFall(r, whole, cat, defaults, seed, hang) : r, whole, cat);
  return { store: createDesignStore(first, { catalogue: cat, codes: whole, before, defaults, hang, storage }), source: from.source };
}

/**
 * A tree as a visitor of the 69th could have left it in his browser: the first view switched to 6 ft, then six Blush
 * balls hung from the top of that tree downward, each where it first fits.
 */
function sixFoot(): { design: Design; tops: number[] } {
  let d = editDesign(firstView(film, defaults, seed), { heightFt: 6 }, film, defaults, seed).design;
  const tree = treeOf(d.species, 6, seed);
  const fromTop = Array.from({ length: tree.hangCount }, (_, i) => i).sort((a, b) => rise(d, b) - rise(d, a));
  const kind = { ...defaultOrnament(film), colour: 'Blush' };
  const tops: number[] = [];
  for (const at of fromTop) {
    const o = applyHang(d, at, kind, filmCtx);
    if (!o.added) continue;
    d = o.design;
    tops.push(o.at);
    if (tops.length === 6) break;
  }
  return { design: d, tops };
}
const old = sixFoot();
const risesOf = (d: Design): number[] => d.ornaments.map((o) => rise(d, o.at));
const blush = (d: Design): number[] => d.ornaments.filter((o) => o.colour === 'Blush').map((o) => rise(d, o.at));

describe('(v) the list has one height, the rail six steps, the first step Lights', () => {
  it('the release list holds 7.5 ft alone, and the catalogue cut by it too', () => {
    expect(RELEASE.heightsFt).toEqual([7.5]);
    expect(cut.heightsFt).toEqual([7.5]);
    expect(defaults.heightFt).toBe(7.5);
    expect(whole.heightsFt).toEqual([6, 7.5]);
  });
  it('(69th) the list of the 69th held two', () => {
    expect(film.heightsFt).toEqual([6, 7.5]);
  });
  it('the row has six steps, with no Tree and no Themes, and Lights is the first', () => {
    expect(cut.steps).toEqual(SIX);
    expect(cut.steps).not.toContain(TREE_STEP);
    expect(cut.steps).not.toContain(THEMES_STEP);
    expect(count(railHtml(cut, 'Lights'), 'data-a="step"')).toBe(6);
    expect(railHtml(cut, 'Lights')).not.toContain('data-v="Tree"');
    expect(railHtml(cut, 'Lights')).toContain('class="on" data-a="step" data-v="Lights"');
  });
  it('(69th) the row of the 69th had seven and Tree first', () => {
    expect(film.steps).toEqual(SEVEN);
    expect(count(railHtml(film, 'Tree'), 'data-a="step"')).toBe(7);
    expect(railHtml(film, 'Tree')).toContain('data-v="Tree"');
  });
  it('the page opens on Lights; a saved open step of Tree, or of Themes, opens the first step', () => {
    expect(openingView(cut).step).toBe('Lights');
    expect(repairView({ step: 'Tree' }, cut).step).toBe('Lights');
    expect(repairView({ step: 'Themes' }, cut).step).toBe('Lights');
    expect(repairView({ step: 'Garland' }, cut).step).toBe('Garland');
    expect(main).toContain('if (!cat.steps.includes(scene.view.step)) api.setView({ ...scene.view, step: cat.steps[0]! });');
  });
  it('(69th) under the list of the 69th a saved open step of Tree stayed Tree', () => {
    expect(repairView({ step: 'Tree' }, film).step).toBe('Tree');
  });
  it('one rule for a step that leaves: a step whose every choice has one entry; give Tree a choice and it is back', () => {
    for (const more of [{ heightsFt: [6, 7.5] }, { species: ['fraser', 'noble'] }, { snow: ['none', whole.snow.find((s) => s.id !== 'none')!.id] }]) {
      const back = releaseCatalogue(whole, defaults, { ...RELEASE, ...more });
      expect(back.steps, JSON.stringify(more)).toEqual(SEVEN);
    }
    // Themes leaves by the same rule (one theme left whole by the list; tests/ui-release.test.ts holds it): the
    // whole catalogue, with every theme and both heights, keeps all eight.
    expect(whole.steps).toEqual(['Themes', ...SEVEN]);
  });
  it('no step of the page offers a height, and no word of a step names one', () => {
    const d = visitorsFirstView(cut, defaults, seed);
    for (const step of [...cut.steps, 'Tree']) {
      const text = html(d, step, ctx);
      expect(text, step).not.toContain('data-a="heightFt"');
      expect(text, step).not.toContain(`>${copy.tree.height}<`);
      expect(text, step).not.toMatch(/\b(6|7\.5) ft\b/);
    }
  });
  it('(69th) the Tree step of the 69th offered both', () => {
    const text = html(firstView(film, defaults, seed), 'Tree', filmCtx);
    expect(count(text, 'data-a="heightFt"')).toBe(2);
    expect(text).toContain(copy.panel.height(6));
  });
  it('Start over stands in the first step, Lights, once, and in no other', () => {
    const d = visitorsFirstView(cut, defaults, seed);
    expect(count(html(d, 'Lights', ctx), 'class="over-row first"')).toBe(1);
    expect(count(html(d, 'Lights', ctx), 'data-a="startOver"')).toBe(1);
    for (const step of cut.steps.slice(1)) expect(html(d, step, ctx), step).not.toContain('data-a="startOver"');
  });
  it('(69th) under the list of the 69th it stood in Tree and not in Lights', () => {
    const d = firstView(film, defaults, seed);
    expect(count(html(d, 'Tree', filmCtx), 'class="over-row first"')).toBe(1);
    expect(html(d, 'Lights', filmCtx)).not.toContain('data-a="startOver"');
  });
});

describe('(vi) a link and a saved copy at 6 ft open straight at 7.5 ft', () => {
  it('the copy under test: 6 ft, 78 balls, six of them hung from the top of the 6 ft tree, two at its very top', () => {
    expect(old.design.heightFt).toBe(6);
    expect(old.design.ornaments.length).toBe(78);
    expect(old.tops.length).toBe(6);
    expect(blush(old.design).filter((r) => r === 1).length).toBe(2);
    expect(Math.min(...blush(old.design))).toBeGreaterThan(0.5);
  });
  const doors: [string, () => { store: DesignStore; source: string }, string][] = [
    ['a link', () => page(hashFromCode(encodeDesign(old.design, whole)), null), 'link'],
    ['a saved copy', () => { const m = memory(); m.data.set(SAVE_KEY, encodeDesign(old.design, whole)); return page('', m); }, 'saved'],
  ];
  for (const [name, open, source] of doors) {
    it(`${name}: no error, 7.5 ft from the store's first design on, every ball kept`, () => {
      let got: { store: DesignStore; source: string } | null = null;
      expect(() => (got = open())).not.toThrow();
      const g = got!.store.get();
      expect(got!.source).toBe(source);
      expect(g.heightFt).toBe(7.5);
      expect(g.ornaments.length).toBe(78);
      expect(g.species).toBe(old.design.species);
    });
    it(`${name}: the balls are fitted as a switch of the height fitted them`, () => {
      const g = open().store.get();
      const switched = editDesign(old.design, { heightFt: 7.5 }, whole, defaults, seed);
      expect(switched.left).toBe(0);
      expect(sameDesign(g, repairDesign(releaseFall(switched.design, whole, cut), cut, defaults, hang), whole)).toBe(true);
      // The balls keep their heights on the tree (a design lists its balls by hang point, so they are taken from
      // the lowest up): rank for rank no ball rises or sinks a tenth of the crown, and the two at the very top of
      // the 6 ft tree are at the very top of the 7.5 ft tree.
      const was = risesOf(old.design).sort((a, b) => a - b);
      const now = risesOf(g).sort((a, b) => a - b);
      expect(Math.max(...was.map((r, i) => Math.abs(r - now[i]!)))).toBeLessThan(0.1);
      expect(blush(g).length).toBe(6);
      expect(blush(g).filter((r) => r === 1).length).toBe(2);
      expect(Math.min(...blush(g))).toBeGreaterThan(0.5);
      // Kind for kind the same balls.
      const kinds = (d: Design): string[] => d.ornaments.map((o) => `${o.design} ${o.finish} ${o.colour} ${o.size}`).sort();
      expect(kinds(g)).toEqual(kinds(old.design));
    });
    it(`${name}: (69th's fall alone) without the fall of the height the balls keep the 6 ft tree's numbers and sink`, () => {
      const g = (source === 'link' ? page(hashFromCode(encodeDesign(old.design, whole)), null, cut, false) : (() => { const m = memory(); m.data.set(SAVE_KEY, encodeDesign(old.design, whole)); return page('', m, cut, false); })()).store.get();
      expect(g.heightFt).toBe(7.5);
      expect(blush(g).filter((r) => r === 1).length).toBe(0);
      expect(Math.max(...blush(g))).toBeLessThan(0.5);
    });
    it(`${name}: (69th) the page of the 69th opened it at 6 ft`, () => {
      const g = (source === 'link' ? page(hashFromCode(encodeDesign(old.design, whole)), null, film) : (() => { const m = memory(); m.data.set(SAVE_KEY, encodeDesign(old.design, whole)); return page('', m, film); })()).store.get();
      expect(g.heightFt).toBe(6);
    });
  }
  it('the link the page writes after it says 7.5; the form of a link is unchanged, so the old one still reads', () => {
    const m = memory();
    const { store } = page(hashFromCode(encodeDesign(old.design, whole)), m);
    const code = store.code();
    const back = startingDesign({ hash: hashFromCode(code) }, whole, defaults, hang);
    expect(back.source).toBe('link');
    expect(back.design.heightFt).toBe(7.5);
    expect(sameDesign(back.design, store.get(), whole)).toBe(true);
    // And opened again it is the same tree: the fall does nothing to a design at the page's height.
    expect(sameDesign(page(hashFromCode(code), null).store.get(), store.get(), whole)).toBe(true);
  });
  it('the fall leaves alone a design at the page\'s height, a height no catalogue has, and what is no design', () => {
    const d = visitorsFirstView(cut, defaults, seed);
    expect(heightFall(d, whole, cut, defaults, seed, hang)).toBe(d);
    const odd = { ...d, heightFt: 9 };
    expect(heightFall(odd, whole, cut, defaults, seed, hang)).toBe(odd);
    for (const junk of [null, 7, 'x', [], {}, { heightFt: 'x' }, { heightFt: 6 }, { heightFt: 6, ornaments: 'x' }, { heightFt: 6, ornaments: [null, 3, [], {}] }]) {
      expect(() => heightFall(junk, whole, cut, defaults, seed, hang), JSON.stringify(junk)).not.toThrow();
    }
    // Under the whole catalogue, and under the film's list, both heights are offered: nothing falls.
    expect(heightFall(old.design, whole, whole, defaults, seed, hang)).toBe(old.design);
    expect(heightFall(old.design, whole, film, defaults, seed, hang)).toBe(old.design);
  });
  it('undo after such an opening has nothing to go back to: the 6 ft tree is never in the visit', () => {
    const { store } = page(hashFromCode(encodeDesign(old.design, whole)), null);
    expect(store.undo()).toBe(false);
    expect(store.get().heightFt).toBe(7.5);
  });
});

describe('(vii) no press changes the height', () => {
  it('Surprise me on every step, thirty presses each, leaves 7.5 ft', () => {
    for (const step of [...cut.steps, 'Tree', 'Themes']) {
      let d = visitorsFirstView(cut, defaults, seed);
      for (let turn = 0; turn < 30; turn++) {
        d = applySurprise(d, step, turn, ctx).design;
        expect(d.heightFt, `${step}, press ${turn}`).toBe(7.5);
      }
    }
  });
  it('(69th) under the list of the 69th Surprise me on Tree changed it', () => {
    let d = firstView(film, defaults, seed);
    const seen = new Set<number>();
    for (let turn = 0; turn < 30; turn++) {
      d = applySurprise(d, 'Tree', turn, filmCtx).design;
      seen.add(d.heightFt);
    }
    expect([...seen].sort()).toEqual([6, 7.5]);
  });
  it('Start over leaves 7.5 ft, from the first view and from a tree opened at 6 ft', () => {
    expect(applyStartOver(ctx).design.heightFt).toBe(7.5);
    const { store } = page(hashFromCode(encodeDesign(old.design, whole)), null);
    expect(store.change(applyStartOver(ctx).design)).toBe(true);
    expect(store.get().heightFt).toBe(7.5);
    expect(store.undo()).toBe(true);
    expect(store.get().heightFt).toBe(7.5);
  });
  it('whatever a press hands the store, the store keeps 7.5 ft', () => {
    const { store } = page('', null);
    store.change({ ...store.get(), heightFt: 6 });
    expect(store.get().heightFt).toBe(7.5);
  });
});

describe("(viii) the film's panel as before: seven steps and the height choice", () => {
  it("the film's list is the visitor's list with both heights, and nothing else apart", () => {
    expect(FILM_RELEASE).toEqual({ ...RELEASE, heightsFt: [6, 7.5] });
    expect(FILM_RELEASE).not.toBe(RELEASE);
  });
  it('seven steps, Tree first, and the Tree step offers 6 ft and 7.5 ft', () => {
    expect(film.steps).toEqual(SEVEN);
    expect(film.heightsFt).toEqual([6, 7.5]);
    const text = html(firstView(film, defaults, seed), 'Tree', filmCtx);
    expect(count(text, 'data-a="heightFt"')).toBe(2);
    expect(text).toContain(copy.panel.height(6));
    expect(text).toContain(copy.panel.height(7.5));
  });
  it('each of its other six steps is drawn letter for letter as the visitor\'s, but for Start over in Lights', () => {
    const d = firstView(film, defaults, seed);
    for (const step of SIX) {
      const a = html(d, step, filmCtx);
      const b = html(d, step, ctx);
      if (step === 'Lights') expect(b.replace(/<div class="over-row first">.*?<\/div>/, '')).toBe(a);
      else expect(b, step).toBe(a);
    }
  });
  it("src/main.ts cuts the film's panel by the film's list and the visitor's page by the visitor's", () => {
    expect(main).toContain('config: filmPanelWhole(location.search) ? config : { ...config, catalogue: releaseCatalogue(config.catalogue, config.defaults, FILM_RELEASE) },');
    expect(count(main, 'FILM_RELEASE')).toBe(2); // the import and that one row
    expect(main).toContain('before: cat === whole ? undefined : (raw) => releaseFall(heightFall(raw, whole, cat, config.defaults, config.seed, hang), whole, cat),');
    // The scene is made from the store's design, after the fall: no 6 ft tree is built first.
    expect(main.indexOf('firstDesign = store.get();')).toBeGreaterThan(0);
    expect(main.indexOf('firstDesign = store.get();')).toBeLessThan(main.indexOf('createBlockout(config, firstDesign)'));
  });
});
