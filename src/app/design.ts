// The design: one plain object that says everything about a decorated tree (kit/05-ARCHITECTURE.md, The state).
// It enters by the address (a share code after #d=), by a theme, or from the browser's saved copy.
// Bad or old input is repaired, never refused: unknown names fall back to the default, counts are clamped,
// and an ornament whose hang point is gone or taken moves to the nearest free one.
// Every name here is a catalogue name or id; the catalogue itself lives only in config/showcase.json.
import type { Config } from '../core/config';
import { pow } from '../core/exact';

export type Catalogue = Config['catalogue'];
export type Defaults = Config['defaults'];

/** An ornament on the tree. Like the design it belongs to, it is never changed in place: an edit makes a new one. */
export interface Ornament {
  /** The hang point it hangs from: a place in the tree's own list for its species and height. One ornament per point. */
  readonly at: number;
  /** One of the 40 designs, by name. */
  readonly design: string;
  readonly finish: string;
  /** A catalogue colour by name, or a custom colour as #RRGGBB. */
  readonly colour: string;
  readonly size: string;
}

export interface Design {
  readonly species: string;
  readonly heightFt: number;
  readonly snow: string;

  readonly bulb: string;
  /** A colour set id. `custom` uses `customLight`. */
  readonly lightColour: string;
  /** The custom strand colour as #RRGGBB. Kept even while another set is chosen. */
  readonly customLight: string;
  /** Bulbs on the tree. 0 is a tree with no strand. */
  readonly lights: number;
  readonly motion: string;

  /** Kept in order of hang point, so two equal designs are equal field by field. */
  readonly ornaments: readonly Ornament[];

  /** A garland by name, or null for none. */
  readonly garland: string | null;
  readonly drape: string;
  readonly rows: number;

  readonly topper: string;
  readonly topperSize: string;
  readonly topperGlow: boolean;

  readonly base: string;
  readonly gifts: number;
  readonly paper: string;

  readonly room: string;
  /** The room's two switches, in the order the catalogue lists them. */
  readonly switches: readonly [boolean, boolean];
  /** Room lamps from 0 (dark) to 100 (bright). */
  readonly lamps: number;
}

type Draft = { -readonly [K in keyof Design]: Design[K] };

/** What one tree says about its hang points. */
export interface HangInfo {
  /** Hang points on this tree: valid places are 0 to count - 1. */
  count: number;
  /** The free hang point nearest to `at` on the tree itself, or -1 when none is free. Defaults to the nearest by number. */
  nearestFree?: (at: number, taken: ReadonlySet<number>) => number;
}

/**
 * The hang points of the tree of a species and height, once trees exist.
 * Without it, only the form of a hang point is checked (a whole number that a share code can carry).
 */
export type HangLookup = (species: string, heightFt: number) => HangInfo | null | undefined;

/** The largest hang point a share code can carry (15 bits). */
export const MAX_HANG_POINT = 32767;

/** Lamp levels by name, as the approved mock draws them on the Lamps slider (percent of the way to Bright). */
export const LAMP_LEVELS: Readonly<Record<string, number>> = { Dark: 8, Evening: 62, Bright: 100 };

export function lampLevel(name: string): number {
  return LAMP_LEVELS[name] ?? LAMP_LEVELS.Evening!;
}

/** The name shown beside the Lamps slider for a level. */
export function lampName(level: number): string {
  if (level < 25) return 'Dark';
  if (level < 85) return 'Evening';
  return 'Bright';
}

export interface Lists {
  species: string[];
  heights: number[];
  snow: string[];
  bulbs: string[];
  lightColours: string[];
  motions: string[];
  designs: string[];
  finishes: string[];
  colours: string[];
  colourHex: string[];
  sizes: string[];
  garlands: string[];
  drapes: string[];
  toppers: string[];
  topperSizes: string[];
  bases: string[];
  papers: string[];
  rooms: string[];
  themes: string[];
}

const listCache = new WeakMap<object, Lists>();

/** The catalogue as flat lists of names and ids, in catalogue order. A share code stores places in these lists. */
export function listsOf(cat: Catalogue): Lists {
  const hit = listCache.get(cat);
  if (hit) return hit;
  const lists: Lists = {
    species: cat.species.map((s) => s.id),
    heights: [...cat.heightsFt],
    snow: cat.snow.map((s) => s.id),
    bulbs: cat.bulbs.map((b) => b.id),
    lightColours: cat.lightColours.map((c) => c.id),
    motions: cat.lightMotions.map((m) => m.id),
    designs: cat.ornamentFamilies.flatMap((f) => f.designs),
    finishes: [...cat.finishes],
    colours: cat.colours.map((c) => c[0]!),
    colourHex: cat.colours.map((c) => c[1]!.toUpperCase()),
    sizes: [...cat.ornamentSizes],
    garlands: [...cat.garlands],
    drapes: [...cat.garlandDrapes],
    toppers: [...cat.toppers],
    topperSizes: [...cat.topperSizes],
    bases: [...cat.bases],
    papers: cat.papers.map((p) => p[0]!),
    rooms: cat.rooms.map((r) => r.id),
    themes: cat.themes.map((t) => t.id),
  };
  listCache.set(cat, lists);
  return lists;
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const middle = (list: readonly string[]): string => list[Math.floor(list.length / 2)] ?? list[0]!;

/** The hex value of an ornament colour: a catalogue colour's own, or the custom colour itself. */
export function colourHex(colour: string, cat: Catalogue): string {
  const L = listsOf(cat);
  const i = L.colours.indexOf(colour);
  if (i >= 0) return L.colourHex[i]!;
  return HEX.test(colour) ? colour.toUpperCase() : L.colourHex[0]!;
}

/** The family an ornament design belongs to, by id. */
export function familyOf(design: string, cat: Catalogue): string {
  return (cat.ornamentFamilies.find((f) => f.designs.includes(design)) ?? cat.ornamentFamilies[0]!).id;
}

/** The custom light colour a design holds before a visitor has chosen one. */
export function defaultCustomLight(cat: Catalogue): string {
  const L = listsOf(cat);
  const gold = L.colours.indexOf('Gold');
  return L.colourHex[gold >= 0 ? gold : 0]!;
}

/** The ornament a visitor hangs before choosing anything: the first design and finish, the first colour, the middle size. */
export function defaultOrnament(cat: Catalogue): Omit<Ornament, 'at'> {
  const L = listsOf(cat);
  return { design: L.designs[0]!, finish: L.finishes[0]!, colour: L.colours[0]!, size: middle(L.sizes) };
}

/**
 * The whole-tree look of a theme, without its ornaments. A theme gives an ornament count, not a list:
 * its ornaments are hung by the fill rule once the tree's hang points exist.
 */
export function designFromTheme(themeId: string, cat: Catalogue, defaults: Defaults): Design {
  const L = listsOf(cat);
  const theme = cat.themes.find((t) => t.id === themeId) ?? cat.themes.find((t) => t.id === defaults.theme) ?? cat.themes[0]!;
  const room = cat.rooms.find((r) => r.id === theme.room) ?? cat.rooms[0]!;
  return {
    species: theme.species,
    heightFt: theme.heightFt,
    snow: theme.snow,
    bulb: theme.bulb,
    lightColour: theme.colour,
    customLight: defaultCustomLight(cat),
    lights: theme.lights,
    motion: theme.motion,
    ornaments: [],
    garland: theme.garland ?? null,
    drape: theme.drape ?? L.drapes[0]!,
    rows: cat.garlandRows.default,
    topper: theme.topper,
    topperSize: middle(L.topperSizes),
    topperGlow: true,
    base: theme.base,
    gifts: cat.gifts.default,
    paper: L.papers[0]!,
    room: room.id,
    switches: [true, true],
    lamps: lampLevel(room.lamps),
  };
}

/** How many ornaments a theme hangs. */
export function themeOrnamentCount(themeId: string, cat: Catalogue): number {
  return cat.themes.find((t) => t.id === themeId)?.ornaments ?? 0;
}

/** The first view's design, before its ornaments are hung: the default theme. */
export function firstDesign(cat: Catalogue, defaults: Defaults): Design {
  return designFromTheme(defaults.theme, cat, defaults);
}

/**
 * What the page opens on and what Start over gives (the lead's decision (332), point 4): the first view's design
 * without its garland. The garland stays a choice in its own step, its drape and rows as the theme has them, so
 * one press puts it on. The theme itself is not touched: its tile, a capture and the film keep the garland.
 */
export function openingDesign(cat: Catalogue, defaults: Defaults): Design {
  return { ...firstDesign(cat, defaults), garland: null };
}

function nearestByNumber(at: number, taken: ReadonlySet<number>, count: number): number {
  const start = Math.min(Math.max(at, 0), count - 1);
  for (let k = 0; k < count; k += 1) {
    const down = start - k;
    if (down >= 0 && !taken.has(down)) return down;
    const up = start + k;
    if (up < count && !taken.has(up)) return up;
  }
  return -1;
}

/**
 * Makes any input a valid design. Never throws and never refuses: what cannot be read falls back to the default,
 * counts are clamped, and ornaments that cannot stay where they are move to the nearest free hang point.
 * A valid design comes back equal to itself.
 */
export function repairDesign(raw: unknown, cat: Catalogue, defaults: Defaults, hang?: HangLookup): Design {
  const d: Draft = { ...firstDesign(cat, defaults) };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return d;
  const r = raw as Record<string, unknown>;
  const L = listsOf(cat);
  const pick = <T>(value: unknown, list: readonly T[], fallback: T): T => ((list as readonly unknown[]).includes(value) ? (value as T) : fallback);
  const whole = (value: unknown, lo: number, hi: number, fallback: number): number =>
    typeof value === 'number' && Number.isFinite(value) ? Math.min(hi, Math.max(lo, Math.round(value))) : fallback;
  const flag = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback);
  const hex = (value: unknown, fallback: string): string => (typeof value === 'string' && HEX.test(value) ? value.toUpperCase() : fallback);

  d.species = pick(r.species, L.species, d.species);
  d.heightFt = pick(r.heightFt, L.heights, d.heightFt);
  d.snow = pick(r.snow, L.snow, d.snow);
  d.bulb = pick(r.bulb, L.bulbs, d.bulb);
  d.lightColour = pick(r.lightColour, L.lightColours, d.lightColour);
  d.customLight = hex(r.customLight, d.customLight);
  d.lights = whole(r.lights, 0, cat.lightAmount.max, d.lights);
  d.motion = pick(r.motion, L.motions, d.motion);
  d.garland = r.garland === null ? null : pick(r.garland, L.garlands, d.garland);
  d.drape = pick(r.drape, L.drapes, d.drape);
  d.rows = whole(r.rows, cat.garlandRows.min, cat.garlandRows.max, d.rows);
  d.topper = pick(r.topper, L.toppers, d.topper);
  d.topperSize = pick(r.topperSize, L.topperSizes, d.topperSize);
  d.topperGlow = flag(r.topperGlow, d.topperGlow);
  d.base = pick(r.base, L.bases, d.base);
  d.gifts = whole(r.gifts, cat.gifts.min, cat.gifts.max, d.gifts);
  d.paper = pick(r.paper, L.papers, d.paper);
  d.room = pick(r.room, L.rooms, d.room);
  const sw = Array.isArray(r.switches) ? r.switches : [];
  d.switches = [flag(sw[0], true), flag(sw[1], true)];
  const room = cat.rooms.find((x) => x.id === d.room) ?? cat.rooms[0]!;
  d.lamps = whole(r.lamps, 0, 100, lampLevel(room.lamps));

  // Ornaments: one per hang point, inside the tree, no more than the tree may carry, in order of hang point.
  const tree = hang?.(d.species, d.heightFt) ?? undefined;
  const count = tree ? Math.max(0, Math.min(Math.floor(tree.count), MAX_HANG_POINT + 1)) : MAX_HANG_POINT + 1;
  const most = Math.min(cat.ornamentMax, count);
  const fallback = defaultOrnament(cat);
  const taken = new Set<number>();
  const kept: Ornament[] = [];
  const homeless: Ornament[] = [];
  for (const item of Array.isArray(r.ornaments) ? r.ornaments : []) {
    if (kept.length + homeless.length >= most) break;
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const o = item as Record<string, unknown>;
    const colour = typeof o.colour === 'string' && L.colours.includes(o.colour) ? o.colour : hex(o.colour, fallback.colour);
    const fixed: Ornament = {
      at: whole(o.at, 0, MAX_HANG_POINT, 0),
      design: pick(o.design, L.designs, fallback.design),
      finish: pick(o.finish, L.finishes, fallback.finish),
      colour,
      size: pick(o.size, L.sizes, fallback.size),
    };
    const valid = typeof o.at === 'number' && Number.isInteger(o.at) && o.at >= 0 && o.at < count;
    if (valid && !taken.has(fixed.at)) {
      taken.add(fixed.at);
      kept.push(fixed);
    } else homeless.push(fixed);
  }
  // Those with a good place keep it. The rest take the nearest free place, in the order they came.
  for (const o of homeless) {
    const near = tree?.nearestFree ? tree.nearestFree(Math.min(o.at, count - 1), taken) : nearestByNumber(o.at, taken, count);
    if (!Number.isInteger(near) || near < 0 || near >= count || taken.has(near)) continue;
    taken.add(near);
    kept.push({ ...o, at: near });
  }
  kept.sort((a, b) => a.at - b.at);
  d.ornaments = kept;
  return d;
}

// ---------------------------------------------------------------------------------------------------------------------
// The share code: the design packed into bits, most significant first, then written as base64url.
// Version 1, in this order (the widths are in WIDTHS below):
//   version | species | height | snow | bulb | light colour | motion | lights | custom light (24 bits)
//   | garland (0 is none) | drape | rows | topper | topper size | glow | base | gifts | paper
//   | room | switch 1 | switch 2 | lamps | ornament count
//   then for each ornament: hang point | design | finish | size | colour (15 is custom, followed by 24 bits).
// Every name is stored as its place in the catalogue's lists. So a list may grow at its end, up to its width,
// and old links keep working. Reordering a list, or outgrowing a width, needs a new version number.

export const SHARE_VERSION = 1;
const CUSTOM_COLOUR = 15;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Bits each field takes in a share code. */
export const WIDTHS = {
  version: 8,
  species: 3,
  height: 2,
  snow: 2,
  bulb: 4,
  lightColour: 4,
  motion: 3,
  lights: 10,
  rgb: 24,
  garland: 4,
  drape: 2,
  rows: 4,
  topper: 4,
  topperSize: 2,
  flag: 1,
  base: 4,
  gifts: 4,
  paper: 3,
  room: 3,
  lamps: 7,
  count: 8,
  at: 15,
  design: 6,
  finish: 3,
  size: 2,
  colour: 4,
} as const;

/** What in the catalogue no longer fits a share code, in plain words. Empty when everything fits. */
export function shareCodeFits(cat: Catalogue): string[] {
  const L = listsOf(cat);
  const problems: string[] = [];
  const most = (bits: number): number => pow(2, bits);
  const list = (name: string, length: number, bits: number, spare = 0): void => {
    if (length > most(bits) - spare) problems.push(`${name}: ${length} items, a share code holds ${most(bits) - spare}`);
  };
  const upTo = (name: string, value: number, bits: number): void => {
    if (value > most(bits) - 1) problems.push(`${name}: ${value}, a share code holds up to ${most(bits) - 1}`);
  };
  list('species', L.species.length, WIDTHS.species);
  list('heights', L.heights.length, WIDTHS.height);
  list('snow', L.snow.length, WIDTHS.snow);
  list('bulbs', L.bulbs.length, WIDTHS.bulb);
  list('light colours', L.lightColours.length, WIDTHS.lightColour);
  list('light motions', L.motions.length, WIDTHS.motion);
  list('garlands', L.garlands.length, WIDTHS.garland, 1);
  list('drapes', L.drapes.length, WIDTHS.drape);
  list('toppers', L.toppers.length, WIDTHS.topper);
  list('topper sizes', L.topperSizes.length, WIDTHS.topperSize);
  list('bases', L.bases.length, WIDTHS.base);
  list('papers', L.papers.length, WIDTHS.paper);
  list('rooms', L.rooms.length, WIDTHS.room);
  list('ornament designs', L.designs.length, WIDTHS.design);
  list('finishes', L.finishes.length, WIDTHS.finish);
  list('ornament sizes', L.sizes.length, WIDTHS.size);
  list('ornament colours', L.colours.length, WIDTHS.colour, 1);
  upTo('most lights', cat.lightAmount.max, WIDTHS.lights);
  upTo('most garland rows', cat.garlandRows.max, WIDTHS.rows);
  upTo('most gifts', cat.gifts.max, WIDTHS.gifts);
  upTo('most ornaments', cat.ornamentMax, WIDTHS.count);
  if (new Set(L.designs).size !== L.designs.length) problems.push('two ornament designs share a name');
  return problems;
}

class BitWriter {
  private readonly bytes: number[] = [];
  private acc = 0;
  private filled = 0;

  write(value: number, bits: number): void {
    const v = Math.max(0, Math.min(Math.floor(value), pow(2, bits) - 1));
    for (let i = bits - 1; i >= 0; i -= 1) {
      this.acc = (this.acc << 1) | (Math.floor(v / pow(2, i)) & 1);
      this.filled += 1;
      if (this.filled === 8) {
        this.bytes.push(this.acc);
        this.acc = 0;
        this.filled = 0;
      }
    }
  }

  finish(): number[] {
    if (this.filled > 0) this.bytes.push((this.acc << (8 - this.filled)) & 0xff);
    this.acc = 0;
    this.filled = 0;
    return this.bytes;
  }
}

class BitReader {
  private pos = 0;
  /** True once a read ran past the end of the data. */
  over = false;

  constructor(private readonly bytes: readonly number[]) {}

  read(bits: number): number {
    let v = 0;
    for (let i = 0; i < bits; i += 1) {
      const byte = this.bytes[this.pos >> 3];
      let bit = 0;
      if (byte === undefined) this.over = true;
      else bit = (byte >> (7 - (this.pos & 7))) & 1;
      v = v * 2 + bit;
      this.pos += 1;
    }
    return v;
  }
}

function toBase64Url(bytes: readonly number[]): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]!;
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    out += ALPHABET[a >> 2]!;
    out += ALPHABET[((a & 3) << 4) | ((b ?? 0) >> 4)]!;
    if (b !== undefined) out += ALPHABET[((b & 15) << 2) | ((c ?? 0) >> 6)]!;
    if (c !== undefined) out += ALPHABET[c & 63]!;
  }
  return out;
}

function fromBase64Url(text: string): number[] | null {
  if (text.length % 4 === 1) return null;
  const bytes: number[] = [];
  let acc = 0;
  let bits = 0;
  for (const ch of text) {
    const v = ALPHABET.indexOf(ch);
    if (v < 0) return null;
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((acc >> bits) & 0xff);
      acc &= (1 << bits) - 1;
    }
  }
  return bytes;
}

const rgb = (hexColour: string): number => Number.parseInt(hexColour.slice(1), 16);
const hexOf = (value: number): string => `#${value.toString(16).padStart(6, '0').toUpperCase()}`;

/**
 * The share code of a design. The design should have been through `repairDesign`:
 * a name the catalogue does not know is written as the first of its list.
 */
export function encodeDesign(design: Design, cat: Catalogue): string {
  const L = listsOf(cat);
  const W = WIDTHS;
  const place = <T>(list: readonly T[], value: T): number => Math.max(0, list.indexOf(value));
  const w = new BitWriter();
  w.write(SHARE_VERSION, W.version);
  w.write(place(L.species, design.species), W.species);
  w.write(place(L.heights, design.heightFt), W.height);
  w.write(place(L.snow, design.snow), W.snow);
  w.write(place(L.bulbs, design.bulb), W.bulb);
  w.write(place(L.lightColours, design.lightColour), W.lightColour);
  w.write(place(L.motions, design.motion), W.motion);
  w.write(design.lights, W.lights);
  w.write(HEX.test(design.customLight) ? rgb(design.customLight) : 0, W.rgb);
  w.write(design.garland === null ? 0 : place(L.garlands, design.garland) + 1, W.garland);
  w.write(place(L.drapes, design.drape), W.drape);
  w.write(design.rows, W.rows);
  w.write(place(L.toppers, design.topper), W.topper);
  w.write(place(L.topperSizes, design.topperSize), W.topperSize);
  w.write(design.topperGlow ? 1 : 0, W.flag);
  w.write(place(L.bases, design.base), W.base);
  w.write(design.gifts, W.gifts);
  w.write(place(L.papers, design.paper), W.paper);
  w.write(place(L.rooms, design.room), W.room);
  w.write(design.switches[0] ? 1 : 0, W.flag);
  w.write(design.switches[1] ? 1 : 0, W.flag);
  w.write(design.lamps, W.lamps);
  const ornaments = design.ornaments.slice(0, pow(2, W.count) - 1);
  w.write(ornaments.length, W.count);
  for (const o of ornaments) {
    w.write(o.at, W.at);
    w.write(place(L.designs, o.design), W.design);
    w.write(place(L.finishes, o.finish), W.finish);
    w.write(place(L.sizes, o.size), W.size);
    const named = L.colours.indexOf(o.colour);
    if (named >= 0 && named < CUSTOM_COLOUR) w.write(named, W.colour);
    else {
      w.write(CUSTOM_COLOUR, W.colour);
      w.write(HEX.test(o.colour) ? rgb(o.colour) : rgb(L.colourHex[0]!), W.rgb);
    }
  }
  return toBase64Url(w.finish());
}

/**
 * Reads a share code. Null when the text is not a share code this version can read: wrong letters, empty,
 * another version, or cut short before its ornaments begin. Anything else comes back as a valid design:
 * a code cut short among its ornaments keeps the ones it still holds, and every field passes through `repairDesign`.
 */
export function decodeDesign(code: string, cat: Catalogue, defaults: Defaults, hang?: HangLookup): Design | null {
  if (typeof code !== 'string' || code.length === 0 || code.length > 4096) return null;
  const bytes = fromBase64Url(code);
  if (!bytes || bytes.length === 0) return null;
  const r = new BitReader(bytes);
  const W = WIDTHS;
  if (r.read(W.version) !== SHARE_VERSION) return null;
  const L = listsOf(cat);
  const raw: Record<string, unknown> = {};
  raw.species = L.species[r.read(W.species)];
  raw.heightFt = L.heights[r.read(W.height)];
  raw.snow = L.snow[r.read(W.snow)];
  raw.bulb = L.bulbs[r.read(W.bulb)];
  raw.lightColour = L.lightColours[r.read(W.lightColour)];
  raw.motion = L.motions[r.read(W.motion)];
  raw.lights = r.read(W.lights);
  raw.customLight = hexOf(r.read(W.rgb));
  const garland = r.read(W.garland);
  raw.garland = garland === 0 ? null : L.garlands[garland - 1];
  raw.drape = L.drapes[r.read(W.drape)];
  raw.rows = r.read(W.rows);
  raw.topper = L.toppers[r.read(W.topper)];
  raw.topperSize = L.topperSizes[r.read(W.topperSize)];
  raw.topperGlow = r.read(W.flag) === 1;
  raw.base = L.bases[r.read(W.base)];
  raw.gifts = r.read(W.gifts);
  raw.paper = L.papers[r.read(W.paper)];
  raw.room = L.rooms[r.read(W.room)];
  raw.switches = [r.read(W.flag) === 1, r.read(W.flag) === 1];
  raw.lamps = r.read(W.lamps);
  const count = r.read(W.count);
  if (r.over) return null;
  const ornaments: Record<string, unknown>[] = [];
  for (let i = 0; i < count; i += 1) {
    const at = r.read(W.at);
    const design = L.designs[r.read(W.design)];
    const finish = L.finishes[r.read(W.finish)];
    const size = L.sizes[r.read(W.size)];
    const c = r.read(W.colour);
    const colour = c === CUSTOM_COLOUR ? hexOf(r.read(W.rgb)) : L.colours[c];
    if (r.over) break;
    ornaments.push({ at, design, finish, size, colour });
  }
  raw.ornaments = ornaments;
  return repairDesign(raw, cat, defaults, hang);
}

/** True when two designs are the same tree. */
export function sameDesign(a: Design, b: Design, cat: Catalogue): boolean {
  return a === b || encodeDesign(a, cat) === encodeDesign(b, cat);
}

// ---------------------------------------------------------------------------------------------------------------------
// The address and the browser's saved copy.

const HASH_KEY = 'd';

/** The share code in an address fragment such as `#d=AbC`, or null. */
export function codeFromHash(hash: string): string | null {
  const text = hash.startsWith('#') ? hash.slice(1) : hash;
  for (const part of text.split('&')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq) === HASH_KEY && part.length > eq + 1) return part.slice(eq + 1);
  }
  return null;
}

export function hashFromCode(code: string): string {
  return `#${HASH_KEY}=${code}`;
}

/** The little of `localStorage` the app uses. Either call may throw in a browser that blocks storage. */
export interface DesignStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const SAVE_KEY = 'christmas-tree-builder.design';

/** Saves a design in the browser. False when the browser would not keep it. */
export function saveDesign(storage: DesignStorage | null | undefined, design: Design, cat: Catalogue): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_KEY, encodeDesign(design, cat));
    return true;
  } catch {
    return false;
  }
}

/** The design saved in this browser, or null when there is none that can be read. */
export function loadSavedDesign(
  storage: DesignStorage | null | undefined,
  cat: Catalogue,
  defaults: Defaults,
  hang?: HangLookup,
): Design | null {
  if (!storage) return null;
  try {
    const code = storage.getItem(SAVE_KEY);
    return code ? decodeDesign(code, cat, defaults, hang) : null;
  } catch {
    return null;
  }
}

export type DesignSource = 'link' | 'saved' | 'first';

/**
 * The design a visit starts with: the one in the address if there is one, else the one saved in this browser,
 * else the first view. A link that cannot be read is not an error: the visit carries on down the list.
 */
export function startingDesign(
  input: { hash?: string; storage?: DesignStorage | null },
  cat: Catalogue,
  defaults: Defaults,
  hang?: HangLookup,
): { design: Design; source: DesignSource } {
  const code = input.hash ? codeFromHash(input.hash) : null;
  const linked = code ? decodeDesign(code, cat, defaults, hang) : null;
  if (linked) return { design: linked, source: 'link' };
  const saved = loadSavedDesign(input.storage, cat, defaults, hang);
  if (saved) return { design: saved, source: 'saved' };
  return { design: firstDesign(cat, defaults), source: 'first' };
}

// ---------------------------------------------------------------------------------------------------------------------
// Edits. Each returns a new design and leaves the one it was given alone.

/** The ornament on a hang point, if there is one. */
export function ornamentAt(design: Design, at: number): Ornament | undefined {
  return design.ornaments.find((o) => o.at === at);
}

/** True while the tree can take one more ornament. */
export function canHang(design: Design, cat: Catalogue): boolean {
  return design.ornaments.length < cat.ornamentMax;
}

/** Hangs an ornament. One already on that hang point is replaced. A full tree is returned as it was. */
export function hangOrnament(design: Design, ornament: Ornament, cat: Catalogue): Design {
  const others = design.ornaments.filter((o) => o.at !== ornament.at);
  if (others.length >= cat.ornamentMax) return design;
  const ornaments = [...others, { ...ornament }].sort((a, b) => a.at - b.at);
  return { ...design, ornaments };
}

/** Takes the ornament off a hang point. A design with nothing there is returned as it was. */
export function removeOrnament(design: Design, at: number): Design {
  const ornaments = design.ornaments.filter((o) => o.at !== at);
  return ornaments.length === design.ornaments.length ? design : { ...design, ornaments };
}
