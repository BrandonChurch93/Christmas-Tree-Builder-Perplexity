// A theme's own ornaments (kit/03-METHOD.md, The trimmings: "applying one sets every part and fills the tree by
// rule with that theme's ornaments"). The config gives each theme its tree, lights, trimmings, room and an ornament
// count; this file gives the kinds that count is made of, and hangs them by the fill rule.
// STAND-IN: the kinds below are first values read off the approved theme pictures at a small size
// (S1e, S3, S4, S1-W, S1-R, S1-M). They are set against the full-size pictures when the unit is built (Phase 4).
import { designFromTheme, themeOrnamentCount, type Catalogue, type Defaults, type Design } from '../app/design';
import { fillTree, type Kind } from './placing';
import { aroundFor, treeOf } from './trees';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['themes'] as const;

const kind = (design: string, finish: string, colour: string, size = 'Medium'): Kind => ({ design, finish, colour, size });

/** The ornaments each theme is made of. They take turns over the tree; the fill rule grades their sizes by height. */
export const THEME_KINDS: Readonly<Record<string, readonly Kind[]>> = {
  // Classic's kinds are Large (row 151): the fill then hangs Large on the lower two
  // thirds of the tree and Medium above, and no Small.
  classic: [
    kind('Mercury', 'Mirror', 'Red', 'Large'),
    kind('Matte', 'Satin', 'Champagne', 'Large'),
    kind('Ribbed', 'Mirror', 'Champagne', 'Large'),
    kind('Quilted', 'Glitter', 'Red', 'Large'),
    kind('Teardrop', 'Mirror', 'Champagne', 'Large'),
  ],
  scandi: [
    kind('Heart', 'Satin', 'Red'),
    kind('Straw Star', 'Satin', 'Champagne'),
    kind('Matte', 'Satin', 'Red'),
    kind('Wood Star', 'Satin', 'Champagne'),
    kind('Pine Cone', 'Satin', 'Champagne'),
    kind('Matte', 'Pearl', 'Pearl'),
  ],
  vintage: [
    kind('Reflector', 'Mirror', 'Blush'),
    kind('Stencil', 'Satin', 'Ice Blue'),
    kind('Mercury', 'Mirror', 'Silver'),
    kind('Striped Top', 'Satin', 'Blush'),
    kind('Glass Cone', 'Pearl', 'Ice Blue'),
    kind('Starburst', 'Mirror', 'Silver'),
  ],
  white: [
    kind('Mercury', 'Mirror', 'Silver'),
    kind('Matte', 'Frosted', 'Pearl'),
    kind('Icicle', 'Clear', 'Ice Blue'),
    kind('Ribbed', 'Pearl', 'Pearl'),
    kind('Quilted', 'Glitter', 'Silver'),
    kind('Snow Scene', 'Frosted', 'Ice Blue'),
  ],
  rustic: [
    kind('Pine Cone', 'Satin', 'Champagne'),
    kind('Matte', 'Satin', 'Burgundy'),
    kind('Orange Slice', 'Satin', 'Gold'),
    kind('Wood Star', 'Satin', 'Champagne'),
    kind('Berries', 'Satin', 'Red'),
    kind('Acorn', 'Satin', 'Gold'),
  ],
  retro: [
    kind('Striped Top', 'Satin', 'Red'),
    kind('Reflector', 'Mirror', 'Gold'),
    kind('Stencil', 'Satin', 'Forest'),
    kind('Mercury', 'Mirror', 'Navy'),
    kind('Matte', 'Satin', 'Silver'),
    kind('Glass Cone', 'Mirror', 'Ice Blue'),
  ],
};

/** The kinds a theme hangs. A theme with no list of its own hangs the default theme's. */
export function themeKinds(themeId: string, defaults: Defaults): readonly Kind[] {
  return THEME_KINDS[themeId] ?? THEME_KINDS[defaults.theme] ?? [];
}

/**
 * A theme as a whole design: its tree, lights, trimmings and room from the config, and its ornaments hung by the
 * fill rule to the theme's count, clear of the theme's own strand, base, gifts and garland. The same theme and seed give the
 * same design every time.
 */
export function themeDesign(themeId: string, cat: Catalogue, defaults: Defaults, seed: number): Design {
  const design = designFromTheme(themeId, cat, defaults);
  const tree = treeOf(design.species, design.heightFt, seed);
  const id = cat.themes.some((t) => t.id === themeId) ? themeId : defaults.theme;
  const ornaments = fillTree(tree, aroundFor(design, seed), cat, [], themeKinds(id, defaults), themeOrnamentCount(id, cat), seed);
  return { ...design, ornaments };
}

/** The first view: the default theme, dressed. */
export function firstView(cat: Catalogue, defaults: Defaults, seed: number): Design {
  return themeDesign(defaults.theme, cat, defaults, seed);
}

/**
 * The view the live page opens on (the lead's decision (332), point 4): the first view with its garland off. The
 * ornaments hang where the first view hangs them, clear of the garland's lay, so putting the garland on moves none.
 */
export function visitorsFirstView(cat: Catalogue, defaults: Defaults, seed: number): Design {
  return { ...firstView(cat, defaults, seed), garland: null };
}
