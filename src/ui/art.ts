// Stand-in pictures on the tiles. The real pictures of the catalogue are made with the units. Until
// then a card is drawn here from its own row of the catalogue, in plain shapes and flat colours, so that a visitor can
// tell one choice from another. No file is read and nothing is fetched: each picture is a few shapes written out.
// The colours below are stand-ins too, and are named as such in parts/PARTS.json (ui-panel, ui-sheet).

/** The colours of a strand, by the light set's id. The Lights step draws its colour tiles from the same list. */
export const LIGHT_SET: Readonly<Record<string, readonly string[]>> = {
  warm: ['#FFD9A0'],
  cool: ['#DCEBFF'],
  multi: ['#E0342B', '#2E9D52', '#2F6FD8', '#F0A630'],
  candy: ['#E0342B', '#FFF3E0', '#E0342B', '#FFF3E0'],
  frost: ['#BFE3FF', '#EAF6FF'],
};

const ROOM: Readonly<Record<string, readonly [wall: string, floor: string]>> = {
  living: ['#4A3A2C', '#2A1F17'],
  cabin: ['#22334A', '#161E2A'],
  studio: ['#0D0D10', '#060607'],
};
const SPECIES: Readonly<Record<string, string>> = { fraser: '#2F6B3F', noble: '#4C7F5F', spruce: '#6F9CA3', aluminum: '#D3D8DF' };
const GARLAND: Readonly<Record<string, string>> = {
  'Wood Beads': '#B98A54',
  'Crystal Beads': '#DDE9F5',
  Popcorn: '#F3EAD3',
  Tinsel: '#C9CED6',
  'Velvet Ribbon': '#8E1B2A',
  'Plaid Ribbon': '#B3261E',
};
const TOPPER: Readonly<Record<string, string>> = {
  'Gold Star': '#E2B45A',
  'Lit Star': '#FFE9A8',
  Angel: '#F3EFE6',
  'Velvet Bow': '#8E1B2A',
  Snowflake: '#EAF6FF',
  'Glass Spire': '#BFE3FF',
  'Punched Star': '#D8D2C4',
  Starburst: '#C9CED6',
};
const BASE: Readonly<Record<string, string>> = {
  'Linen Skirt': '#D8CBB3',
  'Velvet Skirt': '#7A1F2B',
  'Basket Collar': '#A77B4A',
  'Zinc Collar': '#9AA3AB',
  'Wood Crate': '#7B5A3A',
  'Fur and Gifts': '#F1EEE8',
};
const PLAIN = '#BFB5A3';
const SNOW = '#EEF3F7';

/** What a theme card is drawn from: the theme's own row of the catalogue. */
export interface ThemeRow {
  readonly species: string;
  readonly snow: string;
  readonly room: string;
  readonly lights: number;
  readonly bulb: string;
  readonly colour: string;
  readonly garland: string | null;
  readonly drape: string | null;
  readonly topper: string;
  readonly base: string;
}

// Places for the lights on the tree shape, from the top down. A theme with more lights shows more of them.
const DOTS: readonly (readonly [number, number])[] = [
  [30, 22], [26, 31], [34, 33], [23, 41], [31, 43], [37, 42], [20, 51], [28, 53], [35, 52], [41, 53],
];
/** A picture fills its tile: 'slice' cuts what does not fit, 'meet' keeps the whole picture and lets its ground run on past its box. */
const svg = (box: string, inner: string, fit: 'slice' | 'meet' = 'slice'): string => `<svg class="art pic" viewBox="${box}" preserveAspectRatio="xMidYMid ${fit}" aria-hidden="true">${inner}</svg>`;

/**
 * A theme's card: the room's colour as the ground, a plain tree in the species' colour (white where it is aluminum
 * or under heavy snow, capped with white under light snow), the garland in its drape, a row of lights in the light
 * set's colours, the topper and the base. Two themes with different rows give different pictures.
 */
export function themeArt(t: ThemeRow): string {
  const [wall, floor] = ROOM[t.room] ?? ['#231D17', '#15120E'];
  const tree = t.snow === 'heavy' ? SNOW : (SPECIES[t.species] ?? SPECIES.fraser);
  const base = BASE[t.base] ?? PLAIN;
  const parts: string[] = [
    // The wall and the floor run on past the picture's box, so a tile of another shape is filled with the room.
    `<rect x="-90" y="-60" width="240" height="200" fill="${wall}"/>`,
    `<rect x="-90" y="62" width="240" height="78" fill="${floor}"/>`,
    /Skirt|Fur/.test(t.base) ? `<ellipse cx="30" cy="64" rx="15" ry="3.2" fill="${base}"/>` : `<rect x="23" y="60" width="14" height="6" rx="1" fill="${base}"/>`,
    `<rect x="28.6" y="56" width="2.8" height="6" fill="#4A3423"/>`,
    `<polygon points="30,13 13,60 47,60" fill="${tree}"/>`,
  ];
  if (t.snow === 'light') parts.push(`<polygon points="30,13 25.5,25.5 34.5,25.5" fill="${SNOW}"/>`, `<polygon points="19,43 23,43 21,47" fill="${SNOW}"/>`, `<polygon points="37,43 41,43 39,47" fill="${SNOW}"/>`);
  if (t.garland) {
    const line = GARLAND[t.garland] ?? PLAIN;
    const path =
      t.drape === 'Spiral'
        ? 'M25,27 L36,31 M21,38 L40,44 M17,49 L44,57'
        : t.drape === 'Cascade'
          ? 'M30,16 L22,56 M30,16 L30,58 M30,16 L38,56'
          : 'M24,30 Q30,36 36,30 M20,41 Q30,49 40,41 M16,52 Q30,61 44,52';
    parts.push(`<path d="${path}" fill="none" stroke="${line}" stroke-width="1.3" stroke-linecap="round"/>`);
  }
  const set = LIGHT_SET[t.colour] ?? LIGHT_SET.warm ?? [];
  const candles = t.bulb === 'candle';
  const many = t.lights <= 0 || set.length === 0 ? 0 : candles ? 5 : Math.max(4, Math.min(DOTS.length, Math.round(t.lights / 50) + 1));
  for (let i = 0; i < many; i += 1) {
    const [x, y] = DOTS[i] as readonly [number, number];
    parts.push(`<circle cx="${x}" cy="${y}" r="${candles ? 1.7 : t.bulb === 'c9' ? 1.5 : 1.1}" fill="${set[i % set.length]}"/>`);
  }
  const top = TOPPER[t.topper] ?? PLAIN;
  parts.push(`<polygon points="30,6 31.6,10.4 36,12 31.6,13.6 30,18 28.4,13.6 24,12 28.4,10.4" fill="${top}"/>`);
  return svg('0 0 60 80', parts.join(''), 'meet');
}

const LAMP = '#FFD9A0';
const WIRE = '#3F4A3C';
const glow = (x: number, y: number, r: number): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${LAMP}" opacity=".14"/>`;
const wire = (y: number): string => `<path d="M0,${y} Q20,${y + 3} 40,${y}" fill="none" stroke="${WIRE}" stroke-width="1"/>`;
const socket = `<rect x="18" y="10" width="4" height="4.5" rx=".8" fill="${WIRE}"/>`;

// One plain shape for each kind of bulb, by the bulb's id in the catalogue.
const BULBS: Readonly<Record<string, string>> = {
  micro: wire(10) + glow(20, 16, 7) + `<ellipse cx="20" cy="15.5" rx="1.7" ry="3.2" fill="${LAMP}"/>`,
  c9: wire(8) + socket + glow(20, 23, 14) + `<path d="M20,13.5 C26.5,17 26,28 20,32.5 C14,28 13.5,17 20,13.5 Z" fill="${LAMP}"/>`,
  globe: wire(8) + socket + glow(20, 23, 15) + `<circle cx="20" cy="23" r="8.5" fill="${LAMP}"/>`,
  bubble: wire(34) + glow(20, 18, 12) + `<rect x="18.4" y="7" width="3.2" height="18" rx="1.6" fill="${LAMP}"/><circle cx="20" cy="28" r="5.2" fill="#E0A85C"/>`,
  icicle: wire(8) + glow(20, 20, 13) + `<polygon points="11.5,10 14.5,10 13,21" fill="${LAMP}"/><polygon points="18.5,10 21.5,10 20,31" fill="${LAMP}"/><polygon points="25.5,10 28.5,10 27,25" fill="${LAMP}"/>`,
  candle: wire(34) + glow(20, 11, 9) + `<rect x="17" y="30" width="6" height="3" rx=".6" fill="#8A7A5A"/><rect x="18" y="16" width="4" height="14" fill="#F3EAD3"/><ellipse cx="20" cy="11.5" rx="2" ry="3.8" fill="${LAMP}"/>`,
};

/** A bulb's tile: the shape of that kind of bulb on its wire. A bulb with no shape of its own gets none, and the tile keeps its plain glow. */
export function bulbArt(id: string): string {
  const shape = BULBS[id];
  return shape === undefined ? '' : svg('0 0 40 40', `<rect width="40" height="40" fill="#1B1713"/>${shape}`);
}

/** How many bulbs a colour tile of the Lights step draws on its wire. */
export const STRAND_BULBS = 4;

/**
 * A colour tile of the Lights step: a drawn sign of four lit bulbs on a wire, each in the next colour of the strand's
 * own set. It is a sign and not a picture of the lights themselves. A colour with no set gets none.
 * The shapes carry names of their own (strand-bulb, strand-wire): the preloader's bulbs own the plain name in ui.css.
 */
export function strandArt(id: string): string {
  const set = LIGHT_SET[id];
  if (set === undefined || set.length === 0) return '';
  const y = 17;
  const parts = [`<rect width="94" height="40" fill="#14110E"/>`, `<path class="strand-wire" d="M0,26 Q6,25.6 11.75,25 Q23.5,29 35.25,25 Q47,29 58.75,25 Q70.5,29 82.25,25 Q88,25.6 94,26" fill="none" stroke="${WIRE}" stroke-width="1.1"/>`];
  for (let i = 0; i < STRAND_BULBS; i += 1) {
    const x = 11.75 + 23.5 * i;
    const hex = set[i % set.length] as string;
    parts.push(
      `<circle cx="${x}" cy="${y}" r="10" fill="${hex}" opacity=".13"/><circle cx="${x}" cy="${y}" r="5.5" fill="${hex}" opacity=".2"/>` +
        `<rect x="${x - 1.4}" y="${y + 3.2}" width="2.8" height="5" rx=".7" fill="${WIRE}"/><ellipse class="strand-bulb" cx="${x}" cy="${y}" rx="2.1" ry="3.7" fill="${hex}"/>`,
    );
  }
  return svg('0 0 94 40', parts.join(''));
}
