// THE RELEASE LIST (kit/REQUESTS.md row 145, the lead's decision (273) of Dec 14, 2026). One room and one tree are
// shown with what is real, and no stand-in: a visitor is offered the entries of this list and no other. The list
// lives here and nowhere else; `releaseCatalogue` is the catalogue cut to it, each list in the catalogue's own order,
// and src/main.ts hands that cut catalogue to the live page at the one line where it takes the catalogue. The panels,
// the themes, Surprise me and Start over read the catalogue they are handed, so the one hand-over reaches them all.
//
// A share code and the copy saved in the browser stay coded against the WHOLE catalogue (src/app/history.ts,
// `codes`), so a link made before the list still opens and a link made under it still opens when the list grows.
// A design read from one is then fitted: `releaseFall` for its ornaments, `repairDesign` against the cut catalogue
// for everything else. The film, the capture, the autopilot and the probe pages keep the whole catalogue.
//
// The ornaments are rows as src/world/ornaments/ornamentSettings.ts `built` holds them (family, design, the finishes
// the design stands in). That list is read by a test and not changed here: every row of this list lies inside it.
import type { Catalogue, Defaults, Design, HangLookup } from './design';
import { repairDesign } from './design';
import { editDesign } from '../scenes/edits';
import { themeKinds } from '../scenes/themes';

/** One ornament design of the list: its family, its name, and the finishes it stands in. */
export interface ReleaseRow {
  readonly family: string;
  readonly design: string;
  readonly finishes: readonly string[];
}

/** The list: ids where the catalogue has ids, names where it has names. Every colour of the catalogue goes with it. */
export interface ReleaseList {
  readonly rooms: readonly string[];
  readonly species: readonly string[];
  readonly heightsFt: readonly number[];
  readonly snow: readonly string[];
  readonly bulbs: readonly string[];
  readonly lightAmount: { readonly min: number; readonly max: number };
  readonly lightColours: readonly string[];
  readonly lightMotions: readonly string[];
  readonly ornaments: readonly ReleaseRow[];
  readonly ornamentSizes: readonly string[];
  readonly garlands: readonly string[];
  readonly garlandDrapes: readonly string[];
  readonly garlandRows: { readonly min: number; readonly max: number };
  readonly toppers: readonly string[];
  readonly topperSizes: readonly string[];
  readonly bases: readonly string[];
  readonly gifts: { readonly min: number; readonly max: number };
  readonly papers: readonly string[];
  readonly themes: readonly string[];
}

const FOUR = ['Mirror', 'Satin', 'Glitter', 'Mercury'] as const;

/**
 * The list as ruled (decision (273), B.5). Every other entry of the catalogue is off.
 *
 * ONE HEIGHT (decision (1528), 5; Brandon, Dec 18): a switch of the height built the tree anew and the whole picture
 * flashed, for two heights that stand close. Every visitor has the fir at 7.5 ft. No press on the page builds the
 * tree anew in a visit. The film's panel keeps both heights by a list of its own (FILM_RELEASE).
 */
export const RELEASE: ReleaseList = {
  rooms: ['living'],
  species: ['fraser'],
  heightsFt: [7.5],
  snow: ['none'],
  bulbs: ['micro'],
  lightAmount: { min: 50, max: 800 },
  lightColours: ['warm', 'cool', 'multi', 'candy', 'frost', 'custom'],
  lightMotions: ['steady', 'twinkle', 'fade', 'chase', 'sparkle'],
  ornaments: [
    { family: 'glass', design: 'Mercury', finishes: FOUR },
    { family: 'glass', design: 'Matte', finishes: FOUR },
    { family: 'glass', design: 'Ribbed', finishes: ['Mirror', 'Satin'] },
    { family: 'glass', design: 'Quilted', finishes: FOUR },
    { family: 'shaped', design: 'Teardrop', finishes: FOUR },
  ],
  ornamentSizes: ['Small', 'Medium', 'Large'],
  garlands: ['Crystal Beads'],
  garlandDrapes: ['Spiral', 'Swag'],
  garlandRows: { min: 2, max: 9 },
  toppers: ['Gold Star'],
  topperSizes: ['Small', 'Medium', 'Large'],
  bases: ['Linen Skirt'],
  gifts: { min: 0, max: 8 },
  papers: ['Kraft and red', 'Ivory and gold', 'Forest and champagne', 'Crimson and ivory'],
  themes: ['classic'],
};

/**
 * THE FILM'S LIST (decisions (1528), 5.e and (1534), 2.b). The film does not move: the panel it draws over its
 * interface shots keeps its seven steps and its two heights. This is the release list word for word as it stood at
 * the PC's pin of the film, 47955063 (a test holds it against the list above, the height apart), and src/main.ts
 * cuts the film's panel by it. A visitor's page is never handed it, and a later change to the list above does not
 * reach it: the film changes by the film builder's word alone.
 */
export const FILM_RELEASE: ReleaseList = {
  rooms: ['living'],
  species: ['fraser'],
  heightsFt: [6, 7.5],
  snow: ['none'],
  bulbs: ['micro'],
  lightAmount: { min: 50, max: 800 },
  lightColours: ['warm', 'cool', 'multi', 'candy', 'frost', 'custom'],
  lightMotions: ['steady', 'twinkle', 'fade', 'chase', 'sparkle'],
  ornaments: [
    { family: 'glass', design: 'Mercury', finishes: FOUR },
    { family: 'glass', design: 'Matte', finishes: FOUR },
    { family: 'glass', design: 'Ribbed', finishes: ['Mirror', 'Satin'] },
    { family: 'glass', design: 'Quilted', finishes: FOUR },
    { family: 'shaped', design: 'Teardrop', finishes: FOUR },
  ],
  ornamentSizes: ['Small', 'Medium', 'Large'],
  garlands: ['Crystal Beads'],
  garlandDrapes: ['Spiral', 'Swag'],
  garlandRows: { min: 2, max: 9 },
  toppers: ['Gold Star'],
  topperSizes: ['Small', 'Medium', 'Large'],
  bases: ['Linen Skirt'],
  gifts: { min: 0, max: 8 },
  papers: ['Kraft and red', 'Ivory and gold', 'Forest and champagne', 'Crimson and ivory'],
  themes: ['classic'],
};

/** The address word of a review build that hands the live page the whole catalogue, and its one value (decision (284), point 4). */
export const LIST_WORD = 'list';
export const LIST_WHOLE = 'whole';

/**
 * The film's panel (decision (791)): the panel the film draws over its interface shots is handed the catalogue cut
 * to the release list ALWAYS, as the live page is: seven steps with no Themes, one tree, one bulb. The scene of the
 * capture page keeps the whole catalogue, and the film's design is not touched. One word hands the panel the whole
 * catalogue again: panel=whole in the capture page's address. It is for a tool that pictures a step the release list
 * has not (tools/ui-film.mjs, the Themes step), and for a frame of before beside after; no film address carries it.
 */
export const PANEL_WORD = 'panel';
export const PANEL_WHOLE = 'whole';

/** Whether an address asks for the film's panel on the whole catalogue. Any other word, or none: the release list. */
export function filmPanelWhole(search: string): boolean {
  return new URLSearchParams(search).get(PANEL_WORD) === PANEL_WHOLE;
}

/** Which list a live page holds. It stands on the page's body as `data-list`, so a tool can read it. */
export type ListHeld = 'release' | 'whole';

/**
 * Which list the live page of an address holds: the release list, but the whole catalogue where the address says
 * list=whole AND the build is a review build (src/app/review.ts). In every other build the word is not read: the same
 * address gives the release list. The compare beside the approved sheets needs the whole; a visitor never has it.
 */
export function listHeld(search: string, review: boolean): ListHeld {
  if (!review) return 'release';
  return new URLSearchParams(search).get(LIST_WORD) === LIST_WHOLE ? 'whole' : 'release';
}

/** The step that offers the themes. It leaves the step row where there is no more than one theme to choose. */
export const THEMES_STEP = 'Themes';
/** The step that offers the tree: its species, its height, its snow. */
export const TREE_STEP = 'Tree';

/** The rows a cut catalogue was cut by. A catalogue that was never cut has none: every finish goes with every design. */
const rowsOf = new WeakMap<object, readonly ReleaseRow[]>();
const cuts = new WeakMap<object, Catalogue>();

const within = (range: { min: number; max: number }, to: { min: number; max: number }): { min: number; max: number } => {
  const min = Math.max(range.min, to.min);
  return { min, max: Math.max(min, Math.min(range.max, to.max)) };
};
const held = (value: number, range: { min: number; max: number }): number => Math.min(range.max, Math.max(range.min, value));

/** Whether a theme names only entries of the list: its tree, lights, trimmings and room, and every ornament it hangs. */
export function themeWhole(theme: Catalogue['themes'][number], cat: Catalogue, defaults: Defaults, list: ReleaseList = RELEASE): boolean {
  const t = theme as { garland?: string | null; drape?: string };
  const colours = cat.colours.map((c) => c[0]);
  return (
    list.themes.includes(theme.id) &&
    list.species.includes(theme.species) &&
    list.heightsFt.includes(theme.heightFt) &&
    list.snow.includes(theme.snow) &&
    list.rooms.includes(theme.room) &&
    list.bulbs.includes(theme.bulb) &&
    list.lightColours.includes(theme.colour) &&
    list.lightMotions.includes(theme.motion) &&
    theme.lights >= list.lightAmount.min &&
    theme.lights <= list.lightAmount.max &&
    (t.garland == null || list.garlands.includes(t.garland)) &&
    (t.drape == null || list.garlandDrapes.includes(t.drape)) &&
    list.toppers.includes(theme.topper) &&
    list.bases.includes(theme.base) &&
    themeKinds(theme.id, defaults).every(
      (k) => list.ornaments.some((r) => r.design === k.design && r.finishes.includes(k.finish)) && colours.includes(k.colour) && list.ornamentSizes.includes(k.size),
    )
  );
}

/**
 * The catalogue cut to the list: every list holds the entries on it and no other, in the catalogue's own order. A
 * theme is kept only if every entry it names is on the list (`themeWhole`). The step of the themes leaves the row
 * where no more than one theme is left: a chooser of one is not drawn. The same catalogue gives the same cut
 * catalogue every time it is asked with the list as ruled, so whoever holds it can be told by it.
 */
export function releaseCatalogue(cat: Catalogue, defaults: Defaults, list: ReleaseList = RELEASE): Catalogue {
  const ruled = list === RELEASE;
  const hit = ruled ? cuts.get(cat) : undefined;
  if (hit) return hit;
  const rows = list.ornaments;
  const whole = cat.themes.filter((t) => themeWhole(t, cat, defaults, list));
  // The catalogue is never left with no theme: a design is made from one. The list as ruled keeps the default whole (a test holds it).
  const themes = whole.length ? whole : cat.themes.filter((t) => t.id === defaults.theme);
  const lightAmount = within(cat.lightAmount, list.lightAmount);
  const garlandRows = within(cat.garlandRows, list.garlandRows);
  const gifts = within(cat.gifts, list.gifts);
  const species = cat.species.filter((s) => list.species.includes(s.id));
  const heightsFt = cat.heightsFt.filter((h) => list.heightsFt.includes(h));
  const snow = cat.snow.filter((s) => list.snow.includes(s.id));
  // ONE RULE FOR A STEP THAT LEAVES (decisions (273), B.3, (1528), 5.b and (1534), 2.a): a step whose every choice
  // has no more than one entry has nothing to choose, and is not in the row. Today that is Themes (one theme) and
  // Tree (one species, one height, one snow); a step not named here always stays.
  const choices: Readonly<Record<string, readonly number[]>> = {
    [THEMES_STEP]: [themes.length],
    [TREE_STEP]: [species.length, heightsFt.length, snow.length],
  };
  const stays = (step: string): boolean => (choices[step] ?? [2]).some((n) => n > 1);
  const cut: Catalogue = {
    ...cat,
    species,
    heightsFt,
    snow,
    bulbs: cat.bulbs.filter((b) => list.bulbs.includes(b.id)),
    lightColours: cat.lightColours.filter((c) => list.lightColours.includes(c.id)),
    lightAmount: { ...cat.lightAmount, ...lightAmount, default: held(cat.lightAmount.default, lightAmount) },
    lightMotions: cat.lightMotions.filter((m) => list.lightMotions.includes(m.id)),
    ornamentFamilies: cat.ornamentFamilies
      .map((f) => ({ ...f, designs: f.designs.filter((d) => rows.some((r) => r.family === f.id && r.design === d)) }))
      .filter((f) => f.designs.length > 0),
    finishes: cat.finishes.filter((f) => rows.some((r) => r.finishes.includes(f))),
    ornamentSizes: cat.ornamentSizes.filter((s) => list.ornamentSizes.includes(s)),
    garlands: cat.garlands.filter((g) => list.garlands.includes(g)),
    garlandDrapes: cat.garlandDrapes.filter((d) => list.garlandDrapes.includes(d)),
    garlandRows: { ...cat.garlandRows, ...garlandRows, default: held(cat.garlandRows.default, garlandRows) },
    toppers: cat.toppers.filter((t) => list.toppers.includes(t)),
    topperSizes: cat.topperSizes.filter((s) => list.topperSizes.includes(s)),
    bases: cat.bases.filter((b) => list.bases.includes(b)),
    gifts: { ...cat.gifts, ...gifts, default: held(cat.gifts.default, gifts) },
    papers: cat.papers.filter((p) => list.papers.includes(p[0] ?? '')),
    rooms: cat.rooms.filter((r) => list.rooms.includes(r.id)),
    themes,
    steps: cat.steps.filter(stays),
  };
  rowsOf.set(cut, rows);
  if (ruled) cuts.set(cat, cut);
  return cut;
}

/**
 * The finishes a design is offered in, in the catalogue's order: its own row's under a cut catalogue, every finish
 * of the catalogue under one that was never cut. A design with no row has every finish of the catalogue it is asked of.
 */
export function finishesFor(design: string, cat: Catalogue): readonly string[] {
  const row = rowsOf.get(cat)?.find((r) => r.design === design);
  return row ? cat.finishes.filter((f) => row.finishes.includes(f)) : cat.finishes;
}

/** An ornament kind fitted to its design's finishes: a finish the design does not stand in falls to the design's first. */
export function fitKind<K extends { design: string; finish: string }>(kind: K, cat: Catalogue): K {
  const finishes = finishesFor(kind.design, cat);
  return finishes.includes(kind.finish) || !finishes.length ? kind : { ...kind, finish: finishes[0]! };
}

/**
 * THE FALL (decision (273), B.2). A design read from a link or from the saved copy, before it is repaired against
 * the cut catalogue: an ornament of a design off the list becomes the first listed design of its own family, else
 * the first listed design; its place, colour and size are kept; a finish its design does not stand in falls to that
 * design's first listed finish. Nothing is dropped. `whole` is the catalogue the design was read against (it says
 * which family a design off the list belongs to), `cut` the catalogue the page offers. Whatever is not a design
 * comes back as it is: `repairDesign` deals with it.
 */
export function releaseFall(raw: unknown, whole: Catalogue, cut: Catalogue): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const r = raw as { ornaments?: unknown };
  if (!Array.isArray(r.ornaments)) return raw;
  const first = cut.ornamentFamilies[0]?.designs[0];
  if (first === undefined) return raw;
  const listed = (design: unknown): design is string => typeof design === 'string' && cut.ornamentFamilies.some((f) => f.designs.includes(design));
  const ornaments = r.ornaments.map((item: unknown) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return item;
    const o = item as { design?: unknown; finish?: unknown };
    let design: string;
    if (listed(o.design)) design = o.design;
    else {
      const family = whole.ornamentFamilies.find((f) => typeof o.design === 'string' && f.designs.includes(o.design))?.id;
      design = cut.ornamentFamilies.find((f) => f.id === family)?.designs[0] ?? first;
    }
    const finishes = finishesFor(design, cut);
    const finish = typeof o.finish === 'string' && finishes.includes(o.finish) ? o.finish : finishes[0];
    return design === o.design && finish === o.finish ? item : { ...o, design, finish };
  });
  return { ...r, ornaments };
}

/**
 * THE FALL OF A HEIGHT (decision (1528), 5.c). A design read from a link or from the saved copy that stands at a
 * height the page no longer offers opens at the page's height with no error, and its ornaments are fitted as a
 * switch of the height fitted them (src/scenes/edits.ts, editDesign: each ball goes to the place on the new tree
 * that answers its place on the old). It is asked before `releaseFall`, on the design as it was read: `whole` is
 * the catalogue it was read against, `cut` the catalogue the page offers. The page's height is the default's where
 * the page offers it, else the first it offers. A design at a height the page offers, and whatever is not a design,
 * comes back as it is.
 */
export function heightFall(raw: unknown, whole: Catalogue, cut: Catalogue, defaults: Defaults, seed: number, hang?: HangLookup): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const at = (raw as { heightFt?: unknown }).heightFt;
  if (typeof at !== 'number' || cut.heightsFt.includes(at) || !whole.heightsFt.includes(at)) return raw;
  const to = cut.heightsFt.includes(defaults.heightFt) ? defaults.heightFt : cut.heightsFt[0];
  if (to === undefined) return raw;
  const read: Design = repairDesign(raw, whole, defaults, hang);
  return editDesign(read, { heightFt: to }, whole, defaults, seed).design;
}
