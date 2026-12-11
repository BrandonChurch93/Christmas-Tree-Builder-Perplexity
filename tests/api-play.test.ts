// The frame interface's played ways in (src/capture/api.ts), held in Node against the rules of src/scenes/playing.ts
// and src/scenes/transitions.ts. The blockout is the real one; nothing is drawn, so the renderer is left out.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import type { Renderer } from '../src/core/renderer';
import { installApi, type CtbApi } from '../src/capture/api';
import { repairDesign, type Design } from '../src/app/design';
import { openingView } from '../src/app/view';
import { createBlockout } from '../src/scenes/blockout';
import { editDesign } from '../src/scenes/edits';
import { settleDesign } from '../src/scenes/placing';
import { ask, momentAt, momentReport, settledOn, type Play } from '../src/scenes/playing';
import type { AppScene } from '../src/scenes/scene';
import { firstView, themeDesign } from '../src/scenes/themes';
import { changeBetween, COLOUR_RACE_S, CROSS_FADE_S, LAMPS_FADE_S, lampsBetween, THEME_S, TREE_TURN_S, type ChangeCause } from '../src/scenes/transitions';
import { aroundFor, hangLookup, hangRise, treeOf } from '../src/scenes/trees';

const config = raw as unknown as Config;
const cat = config.catalogue;
const rise = hangRise(config.seed);
const first = firstView(cat, config.defaults, config.seed);
type Scene = ReturnType<typeof createBlockout>;

/** Nothing is drawn here: the renderer is only what `info()` reads from it. */
const renderer = {
  gl: { getContext: () => ({ getParameter: () => 0, getExtension: () => null }) },
  size: [1, 1],
  graphics: 'none',
  software: true,
  smoothOne: false,
} as unknown as Renderer;

function open(scene: AppScene = createBlockout(config, first)): { api: CtbApi; scene: Scene } {
  (globalThis as { window?: unknown }).window = {};
  const api = installApi({ config, canvas: {} as HTMLCanvasElement, renderer, scene, mode: 'capture', level: 'high' });
  return { api, scene: scene as Scene };
}
/** As the frame interface hands a design on: repaired, then settled on its own tree and what stands round it. */
const settle = (d: unknown): Design => {
  const read = repairDesign(d, cat, config.defaults, hangLookup(config.seed));
  return settleDesign(read, treeOf(read.species, read.heightFt, config.seed), aroundFor(read, config.seed), cat).design;
};
/** What the rules say is drawn at a time, in the plain shape the frame interface reports: with the lights on, the lamps stand at the setting of the room that is drawn. */
const rules = (p: Play, t: number): unknown => {
  const m = momentAt(p, t, cat, rise);
  return { ...momentReport(m), lamps: m.room.lamps };
};
const asked = (to: Design, cause: ChangeCause, at: number): Play => ask(settledOn(first), to, cause, at, cat);

describe('the frame interface playing a change', () => {
  it('plays a design where setDesign switches at once: a frame after it shows the moment of the change at its time', () => {
    const { api, scene } = open();
    const cool = { ...first, lightColour: 'cool' };
    expect(api.moment()).toEqual(rules(settledOn(first), 0));
    api.play(cool, 'edit', 2);
    const half = 2 + COLOUR_RACE_S / 2;
    for (const t of [half, 2.1, 2 + COLOUR_RACE_S * 0.9, half, 1, 2 + COLOUR_RACE_S, 60]) {
      scene.setTime(t);
      expect(api.moment(), `at ${t}`).toEqual(rules(asked(settle(cool), 'edit', 2), t));
    }
    scene.setTime(half);
    const mid = api.moment()!;
    expect(mid.strands.map((s) => s.of.split('|')[3])).toEqual(['cool', first.lightColour]);
    expect(mid.strands[0]!.to).toBeGreaterThan(0.2);
    expect(mid.strands[0]!.to).toBeLessThan(0.8);
    expect(mid.strands[1]!.from).toBe(mid.strands[0]!.to);
    expect(scene.design.lightColour).toBe('cool');
    expect(api.info().design).toEqual(settle(cool));
    // The same design set at once, at the same time on the clock: whole, with nothing in play.
    const still = open();
    still.scene.setTime(half);
    still.api.setDesign(cool);
    expect(still.api.moment()).toEqual(rules(settledOn(settle(cool)), half));
    expect(still.api.moment()!.strands).toHaveLength(1);
    // And a design set at once ends what plays.
    api.setDesign(first);
    expect(api.moment()).toEqual(rules(settledOn(settle(first)), half));
  });

  it('settles a played design as setDesign does, so nothing hangs where the rule would not hang it', () => {
    const { api, scene } = open();
    // Every hang point of the first view's tree wished on at once, on another tree: the repair and the placing rule must both run.
    const tree = treeOf(first.species, first.heightFt, config.seed);
    const kind = { design: first.ornaments[0]!.design, finish: first.ornaments[0]!.finish, colour: first.ornaments[0]!.colour, size: 'Large' };
    const wished = { ...first, heightFt: 6, ornaments: Array.from({ length: tree.hangCount }, (_, at) => ({ ...kind, at })).slice(0, cat.ornamentMax) };
    const fixed = settle(wished);
    expect(fixed.ornaments).not.toEqual(wished.ornaments);
    api.play(wished, 'edit', 0);
    expect(scene.design).toEqual(fixed);
    scene.setTime(60);
    expect(api.moment()).toEqual(rules(settledOn(fixed), 60));
  });

  it('hands on what caused the change: a theme is played as a theme, anything else as an edit', () => {
    // A change of the topper's glow and the gift paper alone shows at once as an edit and is played as a theme.
    const redress = { ...first, topperGlow: !first.topperGlow, paper: cat.papers.find((p) => p[0] !== first.paper)![0] };
    expect(changeBetween(first, settle(redress), 'edit', cat).kind).toBe('plain');
    expect(changeBetween(first, settle(redress), 'theme', cat).kind).toBe('theme');
    const t = 1 + THEME_S / 2;
    for (const [given, cause] of [['theme', 'theme'], ['edit', 'edit'], ['surprise', 'edit'], [undefined, 'edit']] as const) {
      const { api, scene } = open();
      api.play(redress, given, 1);
      scene.setTime(t);
      expect(api.moment(), String(given)).toEqual(rules(asked(settle(redress), cause, 1), t));
    }
    expect(rules(asked(settle(redress), 'theme', 1), t)).not.toEqual(rules(asked(settle(redress), 'edit', 1), t));
    // Each theme of the catalogue, played from the first view.
    for (const theme of cat.themes) {
      const { api, scene } = open();
      api.playTheme(theme.id, 1);
      scene.setTime(t);
      expect(api.moment(), theme.id).toEqual(rules(asked(themeDesign(theme.id, cat, config.defaults, config.seed), 'theme', 1), t));
    }
    // 1950s Vintage stands in another room with its lamps lower: the lamps follow the room that is drawn.
    const vintage = themeDesign('vintage', cat, config.defaults, config.seed);
    expect(vintage.lamps).not.toBe(first.lamps);
    const { api, scene } = open();
    api.playTheme('vintage', 1);
    scene.setTime(1);
    expect(api.moment()!.lamps).toBe(first.lamps);
    scene.setTime(1 + THEME_S);
    expect(api.moment()!.lamps).toBe(vintage.lamps);
  });

  it('keeps the changes asked for in order: one asked for while another plays waits for its end', () => {
    const { api, scene } = open();
    const scandi = themeDesign('scandi', cat, config.defaults, config.seed);
    const retro = themeDesign('retro', cat, config.defaults, config.seed);
    api.playTheme('scandi', 1);
    api.playTheme('retro', 1.3);
    const p = ask(asked(scandi, 'theme', 1), retro, 'theme', 1.3, cat);
    for (const t of [1.2, 1.5, 2.1, 2.6, 9]) {
      scene.setTime(t);
      expect(api.moment(), `at ${t}`).toEqual(rules(p, t));
    }
    expect(scene.design).toEqual(retro);
  });

  it('plays a view where setView switches at once: the room lamps fade from where they stand', () => {
    const { api, scene } = open();
    expect(first.lamps).toBeGreaterThan(0);
    api.playView({ ...openingView(cat), lightsOut: true }, 3);
    scene.setTime(3 + LAMPS_FADE_S / 2);
    const half = lampsBetween(first.lamps, 0, LAMPS_FADE_S / 2);
    expect(api.moment()!.lamps).toBe(half);
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(first.lamps);
    scene.setTime(3 + LAMPS_FADE_S);
    expect(api.moment()!.lamps).toBe(0);
    expect(scene.view.lightsOut).toBe(true);
    // A view that is no view is repaired, never refused: the lights come back on, fading.
    api.playView('not a view', 5);
    expect(scene.view).toEqual(openingView(cat));
    scene.setTime(5 + LAMPS_FADE_S / 4);
    expect(api.moment()!.lamps).toBe(lampsBetween(0, first.lamps, LAMPS_FADE_S / 4));
    // The same view set at once: no fade.
    api.setView({ lightsOut: true });
    expect(api.moment()!.lamps).toBe(0);
  });

  it('repairs the view after a played design without ending a lamp fade, and drops a selection whose ornament went', () => {
    const { api, scene } = open();
    const hungAt = first.ornaments[3]!.at;
    api.setView({ selected: hungAt });
    expect(scene.view.selected).toBe(hungAt);
    api.playView({ ...scene.view, lightsOut: true }, 1);
    const before = scene.view;
    // The ornament stays: the view is left as it stands.
    api.play({ ...first, lightColour: 'cool' }, 'edit', 1.2);
    expect(scene.view).toBe(before);
    // The ornament goes: the selection goes with it, and the lamps go on fading.
    api.play({ ...first, lightColour: 'cool', ornaments: first.ornaments.filter((o) => o.at !== hungAt) }, 'edit', 1.3);
    expect(scene.view.selected).toBeNull();
    expect(scene.view.lightsOut).toBe(true);
    scene.setTime(1.5);
    expect(api.moment()!.lamps).toBe(lampsBetween(first.lamps, 0, 0.5));
  });

  it('switches reduced motion on and off: a played change is then one cross-fade', () => {
    const { api, scene } = open();
    api.setReduced(true);
    api.playTheme('scandi', 0);
    scene.setTime(CROSS_FADE_S / 4);
    expect(api.moment()!.fade).toBeGreaterThan(0);
    expect(api.moment()!.fade).toBeLessThan(0.5);
    expect(api.moment()!.turn).toBe(0);
    scene.setTime(CROSS_FADE_S);
    expect(api.moment()!.fade).toBeNull();
    api.setReduced(false);
    api.playTheme('retro', 2);
    scene.setTime(2 + CROSS_FADE_S / 4);
    expect(api.moment()!.fade).toBeNull();
    // Anything but true is off.
    (api.setReduced as (on: unknown) => void)('yes');
    api.playTheme('scandi', 5);
    scene.setTime(5 + CROSS_FADE_S / 4);
    expect(api.moment()!.fade).toBeNull();
  });

  it('takes a time that is no number as the time of the frame drawn last', () => {
    const cool = { ...first, lightColour: 'cool' };
    for (const at of [undefined, 'soon', Number.NaN, Number.POSITIVE_INFINITY, null]) {
      const { api, scene } = open();
      scene.setTime(4);
      (api.play as (d: unknown, cause?: string, at?: unknown) => void)(cool, 'edit', at);
      scene.setTime(4 + COLOUR_RACE_S / 2);
      expect(api.moment(), String(at)).toEqual(rules(asked(settle(cool), 'edit', 4), 4 + COLOUR_RACE_S / 2));
    }
  });

  it('only keeps what it is given on a scene that is not built from a design', () => {
    const bare = { counts: { triangles: 0 }, standIns: [], fixedCamera: null } as unknown as AppScene;
    const { api } = open(bare);
    const given = { species: 'noble' };
    api.play(given, 'theme', 1);
    expect(api.info().design).toBe(given);
    const shown = { lightsOut: true };
    api.playView(shown, 3);
    expect(api.info().view).toBe(shown);
    api.setReduced(true);
    expect(api.moment()).toBeNull();
    // A theme is a design of the catalogue, so it is kept as one.
    api.playTheme('scandi', 2);
    expect(api.info().design).toEqual(themeDesign('scandi', cat, config.defaults, config.seed));
  });
});

describe('the frame interface playing an edit', () => {
  const edited = (d: Design, edit: Partial<Design>) => editDesign(d, edit, cat, config.defaults, config.seed);

  it("plays a change of tree as the app's own: each ornament where it hung, not by its hang point's number", () => {
    const { api, scene } = open();
    const want = edited(first, { species: 'noble' });
    expect(api.playEdit({ species: 'noble' }, 1)).toEqual({ moved: want.moved, shrunk: want.shrunk, left: want.left });
    expect(api.info().design).toEqual(want.design);
    expect(want.design.ornaments.length + want.left).toBe(first.ornaments.length);
    expect(want.design.ornaments.map((o) => o.at)).not.toEqual(settle({ ...first, species: 'noble' }).ornaments.map((o) => o.at));
    for (const t of [1.2, 1 + TREE_TURN_S / 2 + 0.1, 1 + TREE_TURN_S, 30]) {
      scene.setTime(t);
      expect(api.moment(), `at ${t}`).toEqual(rules(asked(want.design, 'edit', 1), t));
    }
    expect((api.moment() as { tree: string }).tree.startsWith('noble')).toBe(true);
  });

  it('edits the design a playing change is on its way to, and waits its turn behind it', () => {
    const { api, scene } = open();
    const cool = settle({ ...first, lightColour: 'cool' });
    api.play(cool, 'edit', 1);
    const want = edited(cool, { heightFt: 6 }).design;
    api.playEdit({ heightFt: 6 }, 1.2);
    expect(api.info().design).toEqual(want);
    expect(want).toMatchObject({ lightColour: 'cool', heightFt: 6 });
    const p = ask(asked(cool, 'edit', 1), want, 'edit', 1.2, cat);
    for (const t of [1.3, 1 + COLOUR_RACE_S + 0.2, 1 + COLOUR_RACE_S + TREE_TURN_S - 0.1, 20]) {
      scene.setTime(t);
      expect(api.moment(), `at ${t}`).toEqual(rules(p, t));
    }
  });

  it('leaves the ornaments as they hang for an edit of the room, and plays nothing when no fields are handed in', () => {
    const { api } = open();
    expect(api.playEdit({ room: 'cabin' }, 1)).toEqual({ moved: 0, shrunk: 0, left: 0 });
    const shown = api.info().design as Design;
    expect(shown.room).toBe('cabin');
    expect(shown.ornaments).toEqual(first.ornaments);
    for (const none of [null, undefined, 'noble', 7, ['species']]) expect(api.playEdit(none, 2), String(none)).toBeNull();
    expect(api.info().design).toEqual(shown);
  });
});
