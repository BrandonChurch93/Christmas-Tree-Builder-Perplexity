// What the check of the deployed address expects at the five sizes (tools/lib/live-sizes.mjs, read by
// tools/live-sizes.mjs), held in Node with no browser: the layout the rule gives for each window, the first design's
// counts and the theme it presses, all read from the config.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { themeDesign } from '../src/scenes/themes';
import { pickLayout } from '../src/ui/layout';
import { expectedAtSizes, inWords, showsTheme, sizesOf, themesToCheck, withoutAddresses } from '../tools/lib/live-sizes.mjs';

const config = raw as unknown as Config;
const want = expectedAtSizes(config, { pickLayout, themeDesign });

describe('what the deployed address must show at the five sizes', () => {
  it('takes the five windows from the config, by the names the build uses', () => {
    expect(sizesOf(config).map((s) => s.name)).toEqual(['desktop', 'laptop', 'tablet-landscape', 'tablet-portrait', 'phone']);
    expect(sizesOf(config).map((s) => [s.width, s.height])).toEqual([config.screens.desktop, config.screens.laptop, config.screens.tabletLandscape, config.screens.tabletPortrait, config.screens.phone]);
    expect(() => sizesOf({ screens: { desktop: [1920, 1080] } })).toThrow('config.screens.laptop');
  });

  it('expects the layout the layout rule gives for each window: the panel at the left on the three wide ones, a sheet on the two upright ones', () => {
    const by = Object.fromEntries(want.sizes.map((s) => [s.name, [s.layout, s.sheet]]));
    expect(by).toEqual({ desktop: ['wide', ''], laptop: ['compact', ''], 'tablet-landscape': ['compact', ''], 'tablet-portrait': ['sheet', 'tablet'], phone: ['sheet', 'phone'] });
    for (const s of want.sizes) {
      const l = pickLayout(s.width, s.height);
      expect([s.layout, s.sheet, s.remPx], s.name).toEqual([l.layout, l.size, l.remPx]);
      expect(s.remPx, s.name).toBeGreaterThan(0);
    }
  });

  it('expects the first design to be the default theme of the config, and the rules hang exactly its counts', () => {
    const row = config.catalogue.themes.find((t) => t.id === config.defaults.theme)!;
    expect(want.first).toEqual({ id: row.id, name: row.name, species: row.species, heightFt: row.heightFt, room: row.room, ornaments: row.ornaments, lights: row.lights });
    expect([want.first.species, want.first.heightFt, want.first.room]).toEqual([config.defaults.species, config.defaults.heightFt, config.defaults.room]);
    // What the page dresses is what the config counts: a check that reads the config can hold the page to it.
    expect(showsTheme(want.dressed.first, want.first)).toBe(true);
  });

  it('presses a theme that differs from the first design in tree, room and both counts, and the rules hang exactly its counts', () => {
    const { first, pressed } = themesToCheck(config);
    expect(pressed.id).not.toBe(first.id);
    expect(pressed.species).not.toBe(first.species);
    expect(pressed.room).not.toBe(first.room);
    expect(pressed.ornaments).not.toBe(first.ornaments);
    expect(pressed.lights).not.toBe(first.lights);
    expect(showsTheme(want.dressed.pressed, want.pressed)).toBe(true);
    // A page that stayed on the first design does not show the pressed theme, and one count off is not the theme.
    expect(showsTheme(want.dressed.first, want.pressed)).toBe(false);
    expect(showsTheme({ ...want.dressed.pressed, ornaments: want.pressed.ornaments + 1 }, want.pressed)).toBe(false);
    expect(showsTheme(null, want.pressed)).toBe(false);
    expect(inWords(want.pressed)).toContain(`${want.pressed.ornaments} ornaments, ${want.pressed.lights} lights`);
  });

  it('refuses a config with no theme to press', () => {
    const one = { ...config, catalogue: { ...config.catalogue, themes: config.catalogue.themes.filter((t) => t.id === config.defaults.theme) } };
    expect(() => themesToCheck(one)).toThrow('no theme');
    expect(() => themesToCheck({ ...config, defaults: { ...config.defaults, theme: 'none such' } })).toThrow('not in the catalogue');
  });

  it('never lets a web address into a line: the token goes, the name of a file stays', () => {
    const said = withoutAddresses('failed request: https://host.example/a/b/assets/index-abc.js?token=SECRET123&x=1 (net::ERR) and https://host.example/site/?token=SECRET123');
    expect(said).not.toContain('SECRET123');
    expect(said).not.toContain('host.example');
    expect(said).toContain('<address>/index-abc.js');
    expect(withoutAddresses('nothing to hide')).toBe('nothing to hide');
  });
});
