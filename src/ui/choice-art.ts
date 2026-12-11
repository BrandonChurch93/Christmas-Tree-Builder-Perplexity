// Stand-in pictures on the tiles of the Topper, Garland, Base, Tree and Room steps. The real pictures are made from
// the models; until then each choice is drawn here from its own row of the catalogue, in plain shapes and flat
// colours, so that a visitor can tell one choice from another. No file is read and nothing is fetched. The colours
// are stand-ins too. Named as stand-ins in parts/PARTS.json (ui-panel, ui-sheet).

import { cos, sin } from '../core/exact';

const GROUND = '#1B1713';
const WALL = '#231D17';
const FLOOR = '#15120E';
const TRUNK = '#4A3423';
const GREEN = '#2F6B3F';
const SNOW = '#EEF2F6';
const GOLD = '#E2B45A';
const hi = (o: number): string => `fill="#fff" fill-opacity="${o}"`;
const lo = (o: number): string => `fill="#000" fill-opacity="${o}"`;
const line = (colour: string, w: number, o = 1): string => `fill="none" stroke="${colour}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const n1 = (v: number): number => Math.round(v * 10) / 10;
/** A picture fills its tile: 'slice' cuts what does not fit, 'meet' keeps the whole picture and lets its ground run on past its box. */
const svg = (box: string, inner: string, fit: 'slice' | 'meet' = 'slice'): string => `<svg class="art pic" viewBox="${box}" preserveAspectRatio="xMidYMid ${fit}" aria-hidden="true">${inner}</svg>`;
const square = (inner: string, ground = GROUND): string => svg('0 0 40 40', `<rect width="40" height="40" fill="${ground}"/>${inner}`);
const star = (cx: number, cy: number, outer: number, inner: number, points = 5): string => {
  const out: string[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const a = (Math.PI * i) / points - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    out.push(`${n1(cx + r * cos(a))},${n1(cy + r * sin(a))}`);
  }
  return out.join(' ');
};
const rays = (cx: number, cy: number, count: number, from: number, long: number, short = long): string => {
  const out: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const a = (2 * Math.PI * i) / count - Math.PI / 2;
    const r = i % 2 === 0 ? long : short;
    out.push(`M${n1(cx + from * cos(a))},${n1(cy + from * sin(a))} L${n1(cx + r * cos(a))},${n1(cy + r * sin(a))}`);
  }
  return out.join(' ');
};

// ---- Toppers: each on the tip of a tree.
const TIP = `<polygon points="20,27 31,41 9,41" fill="${GREEN}"/>`;
const flake = (): string => {
  const out: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI * i) / 3 - Math.PI / 2;
    const p = (r: number, turn = 0): string => `${n1(20 + r * cos(a + turn))},${n1(16 + r * sin(a + turn))}`;
    out.push(`M20,16 L${p(12)} M${p(7)} L${p(10.4, 0.3)} M${p(7)} L${p(10.4, -0.3)}`);
  }
  return out.join(' ');
};
const TOPPERS: Readonly<Record<string, string>> = {
  'Gold Star': TIP + `<polygon points="${star(20, 16, 12.5, 5.2)}" fill="${GOLD}"/><polygon points="${star(20, 16, 5.2, 2.2)}" ${hi(0.4)}/>`,
  'Lit Star': TIP + `<circle cx="20" cy="16" r="15" fill="#FFE9B0" fill-opacity=".2"/><path d="${rays(20, 16, 10, 9, 15.5)}" ${line('#FFE9B0', 0.9, 0.8)}/><polygon points="${star(20, 16, 10, 4.4)}" fill="#FFF4D6"/>`,
  Angel: TIP + `<path d="M19,16 Q8,6 6,17 Q10,23 19,20 Z" ${hi(0.9)}/><path d="M21,16 Q32,6 34,17 Q30,23 21,20 Z" ${hi(0.9)}/><polygon points="20,11 27.5,30 12.5,30" fill="#EDE3CF"/><circle cx="20" cy="9.5" r="3.8" fill="#E9C3A0"/><ellipse cx="20" cy="3.8" rx="3.8" ry="1.2" ${line(GOLD, 0.9)}/>`,
  'Velvet Bow': TIP + `<path d="M20,17 L15,31 L18.6,29.4 L20,33 Z" fill="#6E1420"/><path d="M20,17 L25,31 L21.4,29.4 L20,33 Z" fill="#6E1420"/><path d="M20,17 C13,5 3,8 5,17 C4,25 14,25 20,17 Z" fill="#8E1B2A"/><path d="M20,17 C27,5 37,8 35,17 C36,25 26,25 20,17 Z" fill="#8E1B2A"/><rect x="17.4" y="14" width="5.2" height="6" rx="1.6" fill="#B0283A"/>`,
  Snowflake: TIP + `<path d="${flake()}" ${line('#DDE9F5', 1.4)}/><circle cx="20" cy="16" r="1.8" fill="#DDE9F5"/>`,
  'Glass Spire': TIP + `<polygon points="18.5,13 20,0.5 21.5,13" fill="#BFD8E8"/><circle cx="20" cy="15.5" r="3.4" fill="#BFD8E8"/><circle cx="20" cy="22.5" r="5" fill="#9CC6DA"/><rect x="18" y="26.6" width="4" height="3.4" fill="#C9CED6"/><circle cx="18.4" cy="20.8" r="1.2" ${hi(0.8)}/>`,
  'Punched Star': TIP + `<polygon points="${star(20, 16, 12.5, 5.6)}" fill="#AEB6BE"/>` + [0, 1, 2, 3, 4].map((i) => {
    const a = (2 * Math.PI * i) / 5 - Math.PI / 2;
    return [4, 7.4].map((r) => `<circle cx="${n1(20 + r * cos(a))}" cy="${n1(16 + r * sin(a))}" r=".8" ${lo(0.7)}/>`).join('');
  }).join('') + `<circle cx="20" cy="16" r="1.1" ${lo(0.7)}/>`,
  Starburst: TIP + `<path d="${rays(20, 16, 16, 0, 14.5, 9)}" ${line(GOLD, 1.1)}/><circle cx="20" cy="16" r="3" fill="${GOLD}"/>`,
};

// ---- Garlands: two swags across the boughs.
const BOUGH = '#1F2B22';
const along = (y0: number, count: number): readonly (readonly [number, number])[] => {
  const out: [number, number][] = [];
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count;
    out.push([n1(-2 + 44 * t), n1(y0 + 28 * t * (1 - t))]);
  }
  return out;
};
const swag = (y0: number): string => `M-2,${y0} Q20,${y0 + 14} 42,${y0}`;
const both = (draw: (y0: number) => string): string => draw(8) + draw(21);
const GARLANDS: Readonly<Record<string, string>> = {
  'Wood Beads': both((y) => along(y, 8).map(([x, cy], i) => `<circle cx="${x}" cy="${cy}" r="2.7" fill="${i % 2 === 0 ? '#B98A54' : '#8E6A3E'}"/>`).join('')),
  'Crystal Beads': both((y) => `<path d="${swag(y)}" ${line('#DDE9F5', 0.4, 0.6)}/>` + along(y, 11).map(([x, cy]) => `<polygon points="${x},${n1(cy - 2.1)} ${n1(x + 1.7)},${cy} ${x},${n1(cy + 2.1)} ${n1(x - 1.7)},${cy}" fill="#DDE9F5"/>`).join('')),
  Popcorn: both((y) => along(y, 9).map(([x, cy], i) => (i % 3 === 1 ? `<circle cx="${x}" cy="${cy}" r="1.9" fill="#B3261E"/>` : `<circle cx="${n1(x - 1.1)}" cy="${n1(cy + 0.5)}" r="1.6" fill="#F3EAD3"/><circle cx="${n1(x + 1.1)}" cy="${n1(cy + 0.4)}" r="1.5" fill="#F3EAD3"/><circle cx="${x}" cy="${n1(cy - 1.1)}" r="1.5" fill="#FFF8E6"/>`)).join('')),
  Tinsel: both((y) => `<path d="${along(y, 24).map(([x, cy], i) => `M${x},${cy} l${i % 2 === 0 ? -1.2 : 1.2},-3.2 M${x},${cy} l${i % 2 === 0 ? 1 : -1},3.2`).join(' ')}" ${line('#C9CED6', 0.7)}/><path d="${swag(y)}" ${line('#EEF2F6', 0.8)}/>`),
  'Velvet Ribbon': both((y) => `<path d="${swag(y)}" ${line('#8E1B2A', 5.4)}/><path d="${swag(y - 1.3)}" ${line('#fff', 0.7, 0.22)}/>`),
  'Plaid Ribbon': both((y) => `<path d="${swag(y)}" ${line('#B3261E', 5.6)}/><path d="${along(y, 9).map(([x, cy]) => `M${x},${n1(cy - 2.8)} L${x},${n1(cy + 2.8)}`).join(' ')}" ${line('#1F5A3A', 1.3)}/><path d="${swag(y)}" ${line(GOLD, 0.6)}/>`),
};

// ---- Bases: what stands under the tree.
const FOOT = `<polygon points="6,0 34,0 38,9 2,9" fill="${GREEN}"/><rect x="18.4" y="8" width="3.2" height="9" fill="${TRUNK}"/>`;
const folds = `<path d="M20,20 L8,29 M20,20 L14,32 M20,20 L20,33 M20,20 L26,32 M20,20 L32,29" fill="none" stroke="#000" stroke-opacity=".2" stroke-width=".8"/>`;
const gift = (x: number, y: number, w: number, h: number, box: string, ribbon: string): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${box}"/><rect x="${n1(x + w / 2 - 0.9)}" y="${y}" width="1.8" height="${h}" fill="${ribbon}"/><rect x="${x}" y="${n1(y + h / 2 - 0.9)}" width="${w}" height="1.8" fill="${ribbon}"/>`;
const BASES: Readonly<Record<string, string>> = {
  'Linen Skirt': FOOT + `<ellipse cx="20" cy="26" rx="17" ry="8" fill="#E9DFC9"/>${folds}`,
  'Velvet Skirt': FOOT + `<ellipse cx="20" cy="26" rx="17" ry="8" fill="#F2EEE6"/><ellipse cx="20" cy="25.4" rx="15" ry="6.6" fill="#8E1B2A"/>${folds}`,
  'Basket Collar': FOOT + `<path d="M8,15 L32,15 L29,34 L11,34 Z" fill="#B98A54"/><path d="M8.6,19 L31.4,19 M9.2,23 L30.8,23 M9.8,27 L30.2,27 M10.4,31 L29.6,31" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".8"/><path d="M12,15 L13.5,34 M16,15 L16.8,34 M20,15 L20,34 M24,15 L23.2,34 M28,15 L26.5,34" fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".8"/>`,
  'Zinc Collar': FOOT + `<path d="M8,15 L32,15 L29,34 L11,34 Z" fill="#8F99A1"/><path d="M8.4,17.6 L31.6,17.6 M10.6,31.4 L29.4,31.4" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/><path d="M14,18 L15,31" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.4"/>`,
  'Wood Crate': FOOT + `<rect x="7" y="15" width="26" height="19" fill="#8E6A3E"/><path d="M7,21.3 L33,21.3 M7,27.6 L33,27.6" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="1"/><rect x="7" y="15" width="3" height="19" ${lo(0.25)}/><rect x="30" y="15" width="3" height="19" ${lo(0.25)}/>`,
  'Fur and Gifts': FOOT + [4, 9.5, 15, 20, 25, 30.5, 36].map((x, i) => `<circle cx="${x}" cy="${i % 2 === 0 ? 24 : 22.6}" r="4.6" fill="#F6F3EC"/>`).join('') + `<ellipse cx="20" cy="26" rx="17" ry="5" fill="#F6F3EC"/>` + gift(5, 26, 11, 9, '#B3261E', GOLD) + gift(22, 28, 12, 8, '#1F5A3A', '#F2EEE6'),
};

// ---- Tree: the four species and the three depths of snow.
const room = (floorAt: number): string => `<rect x="-90" y="-60" width="240" height="200" fill="${WALL}"/><rect x="-90" y="${floorAt}" width="240" height="120" fill="${FLOOR}"/>`;
const stump = `<rect x="28.4" y="56" width="3.2" height="7" fill="${TRUNK}"/>`;
const tiers = (colour: string, rows: readonly (readonly [number, number, number])[]): string => rows.map(([top, foot, half]) => `<polygon points="30,${top} ${30 - half},${foot} ${30 + half},${foot}" fill="${colour}"/>`).join('');
const SPECIES: Readonly<Record<string, string>> = {
  // Dense and full: wide tiers that close on each other.
  fraser: stump + tiers('#2F6B3F', [[5, 24, 11], [13, 36, 15], [23, 48, 18], [33, 59, 21]]) + `<path d="M22,24 L38,24 M18,36 L42,36 M15,48 L45,48" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1"/>`,
  // Open tiers: the trunk shows between the layers of boughs.
  noble: `<rect x="29.2" y="8" width="1.6" height="54" fill="${TRUNK}"/>` + tiers('#4C7F5F', [[5, 14, 5], [15, 23, 9], [25, 33, 13], [35, 43, 16], [45, 53, 19], [55, 61, 21]]),
  // Silver blue, narrow and sharp: a saw edge down each side.
  spruce: stump + `<polygon points="30,4 34,15 31.6,15 37,26 33.6,26 40,37 36,37 43,48 38.6,48 46,59 14,59 21.4,48 17,48 24,37 20,37 26.4,26 23,26 28.4,15 26,15" fill="#6F9CA3"/><path d="M30,10 L30,56" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1"/>`,
  // A pole with straight branches of foil, each ending in a tuft.
  aluminum: `<rect x="29.3" y="6" width="1.4" height="56" fill="#9AA3AB"/><path d="${[14, 22, 30, 38, 46, 54].map((y, i) => `M30,${y} L${n1(24 - i * 2.8)},${n1(y - 4 - i * 0.8)} M30,${y} L${n1(36 + i * 2.8)},${n1(y - 4 - i * 0.8)} M30,${y + 3} L${n1(26.5 - i * 2)},${n1(y + 2 - i * 0.3)} M30,${y + 3} L${n1(33.5 + i * 2)},${n1(y + 2 - i * 0.3)}`).join(' ')}" ${line('#D3D8DF', 1.5)}/>` + [14, 22, 30, 38, 46, 54].map((y, i) => `<circle cx="${n1(24 - i * 2.8)}" cy="${n1(y - 4 - i * 0.8)}" r="1.6" fill="#EEF2F6"/><circle cx="${n1(36 + i * 2.8)}" cy="${n1(y - 4 - i * 0.8)}" r="1.6" fill="#EEF2F6"/>`).join('') + `<polygon points="${star(30, 6, 4, 1.6, 4)}" fill="#EEF2F6"/>`,
};

const BOUGHS: readonly (readonly [number, number, number])[] = [[2, 13, 9], [8, 22, 14], [15, 31, 19]];
const cap = (top: number, foot: number, half: number, share: number): string => {
  const y = n1(top + (foot - top) * share);
  const w = n1(half * share);
  return `<polygon points="34,${top} ${34 - w},${y} ${n1(34 - w * 0.5)},${n1(y - 1.6)} 34,${n1(y + 0.6)} ${n1(34 + w * 0.5)},${n1(y - 1.6)} ${34 + w},${y}" fill="${SNOW}"/>`;
};
const boughs = BOUGHS.map(([top, foot, half]) => `<polygon points="34,${top} ${34 - half},${foot} ${34 + half},${foot}" fill="${GREEN}"/>`).join('');
const SNOWS: Readonly<Record<string, string>> = {
  none: boughs,
  light: boughs + BOUGHS.map(([top, foot, half]) => cap(top, foot, half, 0.36)).join(''),
  heavy: boughs + BOUGHS.map(([top, foot, half]) => cap(top, foot, half, 0.82)).join('') + `<rect x="-60" y="30" width="190" height="60" fill="${SNOW}" fill-opacity=".85"/>`,
};

// ---- Rooms: what a visitor would see behind the tree. Drawn in the upper part of the tile: the name and the blurb lie over the lower part.
const wide = (wall: string, floor: string, inner: string): string => svg('0 0 92 40', `<rect x="-90" y="-60" width="280" height="200" fill="${wall}"/><g transform="translate(9.2 0) scale(.8)"><rect x="-190" y="29" width="480" height="190" fill="${floor}"/>${inner}</g>`, 'meet');
const ROOMS: Readonly<Record<string, string>> = {
  // A stone hearth with a fire, and snow at the window.
  living: wide('#4A3A2C', '#2A1F17', `<rect x="6" y="6" width="26" height="23" fill="#7A7168"/><rect x="4" y="4.4" width="30" height="2.6" fill="#3A2A1E"/><rect x="11.5" y="13" width="15" height="16" fill="#0F0C0A"/><path d="M14,29 Q13,22 17,19 Q17.5,23 19,21 Q20,16 22.5,22 Q25.5,24 24,29 Z" fill="#E0802E"/><path d="M17,29 Q17,25 19.4,23.4 Q21.5,26 21,29 Z" fill="#FFD27A"/><path d="M6,13.6 L32,13.6 M6,21.3 L11.5,21.3 M26.5,21.3 L32,21.3 M19,6 L19,13" fill="none" stroke="#000" stroke-opacity=".28" stroke-width=".7"/><rect x="62" y="4" width="20" height="19" fill="#2B3F63"/><path d="M72,4 L72,23 M62,13.5 L82,13.5" fill="none" stroke="#E9DFC9" stroke-width="1.1"/><rect x="62" y="4" width="20" height="19" fill="none" stroke="#E9DFC9" stroke-width="1.3"/>` + [[65, 8], [69, 17], [76, 9], [79, 18], [67, 20], [75, 15]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".8" ${hi(0.9)}/>`).join('')),
  // Pine boards, a wood stove, and the forest at blue hour through a wide window.
  cabin: wide('#4A3524', '#241A12', `<path d="M-190,-6 L290,-6 M-190,1 L290,1 M-190,8 L290,8 M-190,15 L290,15 M-190,22 L290,22" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".8"/><rect x="50" y="4" width="34" height="19" fill="#27477E"/><polygon points="55,23 59,9 63,23" fill="#0F2038"/><polygon points="62,23 67,6 72,23" fill="#0F2038"/><polygon points="71,23 75.5,11 80,23" fill="#0F2038"/><rect x="50" y="4" width="34" height="19" fill="none" stroke="#2A1D12" stroke-width="1.6"/><rect x="16" y="-8" width="3.4" height="24" fill="#16161A"/><rect x="9" y="15" width="18" height="12" rx="1.2" fill="#16161A"/><rect x="10.6" y="27" width="2" height="3.4" fill="#16161A"/><rect x="23.4" y="27" width="2" height="3.4" fill="#16161A"/><rect x="13.6" y="18" width="8.8" height="6" rx=".8" fill="#E0802E"/><rect x="15.4" y="19.6" width="5.2" height="2.8" fill="#FFD27A"/>`),
  // A black stage: one lamp from above, the floor that mirrors, and the colour wheel.
  studio: wide('#0B0B0E', '#17171C', `<polygon points="46,-10 30,29 62,29" ${hi(0.07)}/><ellipse cx="46" cy="31" rx="19" ry="3.4" ${hi(0.14)}/><path d="M-190,29 L290,29" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".6"/><path d="M76,5 A7,7 0 0 1 83,12 L76,12 Z" fill="#E0342B"/><path d="M83,12 A7,7 0 0 1 76,19 L76,12 Z" fill="#2F6FD8"/><path d="M76,19 A7,7 0 0 1 69,12 L76,12 Z" fill="#2E9D52"/><path d="M69,12 A7,7 0 0 1 76,5 L76,12 Z" fill="#F0A630"/><circle cx="76" cy="12" r="1.5" fill="#0B0B0E"/>`),
};

/** A topper's tile: that topper on the tip of a tree. A choice with no shape of its own gets no picture, and the tile keeps its plain glow; the same holds for every function below. */
export function topperArt(name: string): string {
  const shape = TOPPERS[name];
  return shape === undefined ? '' : square(shape);
}

/** A garland's tile: two swags of that garland across the boughs. */
export function garlandArt(name: string): string {
  const shape = GARLANDS[name];
  return shape === undefined ? '' : square(shape, BOUGH);
}

/** A base's tile: the foot of the tree standing in that base. */
export function baseArt(name: string): string {
  const shape = BASES[name];
  return shape === undefined ? '' : square(shape);
}

/** A species' tile: the outline of that tree, by the species' id. */
export function speciesArt(id: string): string {
  const shape = SPECIES[id];
  // Drawn in the upper part of the tile: the name and the blurb lie over the lower part.
  return shape === undefined ? '' : svg('0 0 60 80', `<g transform="translate(4.5 1) scale(.85)">${room(62)}${shape}</g>`, 'meet');
}

/** A snow level's tile: three boughs under that much snow, by the level's id. */
export function snowArt(id: string): string {
  const shape = SNOWS[id];
  // Drawn to the right of the tile: the name lies over the lower left.
  return shape === undefined ? '' : svg('0 0 68 40', `<rect x="-60" y="-60" width="190" height="160" fill="${WALL}"/><g transform="translate(11 0)">${shape}</g>`, 'meet');
}

/** A room's tile: the room behind the tree, by the room's id. */
export function roomArt(id: string): string {
  return ROOMS[id] ?? '';
}
