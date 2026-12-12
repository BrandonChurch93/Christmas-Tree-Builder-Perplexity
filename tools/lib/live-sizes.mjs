// What the deployed page must show at each of the five sizes (tools/live-sizes.mjs), worked out from the config and
// the rules of the build, with no browser: the layout the layout rule gives for each window, the first design's
// counts, and the theme the check presses. Pure: the config and the rules are handed in, so a Node test can hold it.

/** The five sizes, by the names the build uses for them, beside their names in config.screens. */
export const SIZE_KEYS = [
  ['desktop', 'desktop'],
  ['laptop', 'laptop'],
  ['tablet-landscape', 'tabletLandscape'],
  ['tablet-portrait', 'tabletPortrait'],
  ['phone', 'phone'],
];

/** The five windows of the config, in the config's order of size: [{ name, width, height }]. */
export function sizesOf(config) {
  return SIZE_KEYS.map(([name, key]) => {
    const size = config.screens?.[key];
    if (!Array.isArray(size) || !(size[0] >= 1) || !(size[1] >= 1)) throw new Error(`config.screens.${key} is not a size`);
    return { name, width: size[0], height: size[1] };
  });
}

/** What a design counts, as the page's count line counts it: its ornaments and its lights. */
const row = (theme) => ({ id: theme.id, name: theme.name, species: theme.species, heightFt: theme.heightFt, room: theme.room, ornaments: theme.ornaments, lights: theme.lights });

/**
 * The first design (the default theme's row of the catalogue) and the theme the check presses: the first other theme
 * whose tree, room and both counts all differ from the first design's, so a press that changes only some of them shows.
 */
export function themesToCheck(config) {
  const themes = config.catalogue.themes;
  const first = themes.find((t) => t.id === config.defaults.theme);
  if (!first) throw new Error(`the default theme ${config.defaults.theme} is not in the catalogue`);
  const apart = (t) => t.id !== first.id && t.species !== first.species && t.room !== first.room && t.ornaments !== first.ornaments && t.lights !== first.lights;
  const pressed = themes.find(apart);
  if (!pressed) throw new Error('no theme of the catalogue differs from the first design in tree, room and both counts');
  return { first: row(first), pressed: row(pressed) };
}

/**
 * Everything expected, for each size. `pickLayout` is the layout rule (src/ui/layout.ts); `themeDesign` dresses a theme
 * as the page does (src/scenes/themes.ts), so the counts of the config are also held against what the rules hang.
 */
export function expectedAtSizes(config, { pickLayout, themeDesign }) {
  const { first, pressed } = themesToCheck(config);
  const dressed = (id) => {
    const d = themeDesign(id, config.catalogue, config.defaults, config.seed);
    return { species: d.species, heightFt: d.heightFt, room: d.room, ornaments: d.ornaments.length, lights: d.lights };
  };
  return {
    first,
    pressed,
    dressed: { first: dressed(first.id), pressed: dressed(pressed.id) },
    sizes: sizesOf(config).map((s) => {
      const l = pickLayout(s.width, s.height);
      return { ...s, layout: l.layout, sheet: l.size, remPx: l.remPx };
    }),
  };
}

/** True when what a page says of its design is a theme's row: the tree, the room and both counts. */
export function showsTheme(said, theme) {
  return !!said && said.species === theme.species && said.heightFt === theme.heightFt && said.room === theme.room && said.ornaments === theme.ornaments && said.lights === theme.lights;
}

/** A design's facts in a few words, for a line. */
export function inWords(d) {
  return d ? `${d.species} ${d.heightFt} ft, room ${d.room}, ${d.ornaments} ornaments, ${d.lights} lights` : 'nothing';
}

/**
 * Text that may be printed or kept: every web address in it is cut down to its last part, since the deployed address
 * carries a token that must never reach a log, a record or a commit.
 */
export function withoutAddresses(text) {
  return String(text).replace(/https?:\/\/[^\s"'<>)]+/g, (address) => {
    const path = address.split(/[?#]/)[0];
    const last = path.split('/').filter(Boolean).pop() ?? '';
    return `<address>/${/\.[a-z0-9]{2,5}$/i.test(last) ? last : ''}`;
  });
}
