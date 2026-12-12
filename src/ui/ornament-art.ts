// Stand-in pictures on the tiles of the Ornaments step. The real pictures are made from the ornament models; until
// then each design is drawn here by the shape of its family and by what its own name says, in the brush colour, and
// each finish is drawn on one ball so that an eye can tell it from the next. No file is read and nothing is fetched:
// a picture is a few shapes written out. Named as stand-ins in parts/PARTS.json (ui-panel, ui-sheet).

import { cos, sin } from '../core/exact';

const HEX = /^#[0-9a-fA-F]{6}$/;
const GROUND = '#1B1713';
const BRASS = '#B9A77C';
const SKIN = '#E9C3A0';
const hi = (o: number): string => `fill="#fff" fill-opacity="${o}"`;
const lo = (o: number): string => `fill="#000" fill-opacity="${o}"`;
const lineHi = (o: number, w = 0.8): string => `fill="none" stroke="#fff" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const lineLo = (o: number, w = 0.8): string => `fill="none" stroke="#000" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const n1 = (v: number): number => Math.round(v * 10) / 10;

/** The cap and the loop a glass ball hangs by. */
const CAP = `<circle cx="20" cy="6.2" r="1.7" fill="none" stroke="${BRASS}" stroke-width=".8"/><rect x="17.6" y="8" width="4.8" height="3.6" rx=".8" fill="${BRASS}"/>`;
const ball = (c: string, r = 11): string => `<circle cx="20" cy="23" r="${r}" fill="${c}"/><circle cx="20" cy="23" r="${r}" ${lineHi(0.22, 0.6)}/>`;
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
/** A notch cut into the end of each of `count` rays, so a broad ray ends in a fork. */
const forks = (cx: number, cy: number, count: number, at: number, deep: number): string => {
  const out: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const a = (2 * Math.PI * i) / count - Math.PI / 2;
    const side = 1.9;
    const tip = [cx + (at - deep) * cos(a), cy + (at - deep) * sin(a)];
    const end = [cx + (at + 0.6) * cos(a), cy + (at + 0.6) * sin(a)];
    out.push(`M${n1(tip[0])},${n1(tip[1])} L${n1(end[0] - side * sin(a))},${n1(end[1] + side * cos(a))} L${n1(end[0] + side * sin(a))},${n1(end[1] - side * cos(a))} Z`);
  }
  return out.join(' ');
};
/** A bead on a ring of `count` places, the first at the top. */
const beads = (cx: number, cy: number, count: number, at: number, r: number, fill: string): string => {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const a = (2 * Math.PI * i) / count - Math.PI / 2;
    out += `<circle cx="${n1(cx + at * cos(a))}" cy="${n1(cy + at * sin(a))}" r="${r}" fill="${fill}"/>`;
  }
  return out;
};
const YEAR_PLACEHOLDER = '2026';
/** Lines across a ball of radius r at an angle, each ending on the ball's edge. */
const chords = (r: number, deg: number, offsets: readonly number[]): string => {
  const a = (deg * Math.PI) / 180;
  return offsets
    .map((d) => {
      const half = Math.sqrt(Math.max(0, r * r - d * d));
      const mx = 20 - d * sin(a);
      const my = 23 + d * cos(a);
      return `M${n1(mx - half * cos(a))},${n1(my - half * sin(a))} L${n1(mx + half * cos(a))},${n1(my + half * sin(a))}`;
    })
    .join(' ');
};

type Draw = (c: string) => string;

// Each family has a shape of its own (a glass ball on its cap, a blown shape, a figure, a thing from the woods, an
// old glass piece, a keepsake), and each design in it is drawn by what its name says.
const DESIGNS: Readonly<Record<string, Readonly<Record<string, Draw>>>> = {
  glass: {
    Mercury: (c) => CAP + ball(c) + `<ellipse cx="15" cy="17.5" rx="2.4" ry="3.8" ${hi(0.8)}/><path d="M9.4,25 Q20,29.5 30.6,25 L30,28.4 Q20,33 10,28.4 Z" ${lo(0.3)}/>`,
    Matte: (c) => CAP + ball(c) + `<path d="M9,23 A11,11 0 0 0 31,23 Q20,28 9,23 Z" ${lo(0.16)}/>`,
    'Starry Night': (c) =>
      CAP + ball(c) + [[14, 18, 1.1], [24, 16, 0.8], [27, 24, 1], [19, 23, 0.7], [13, 27, 0.8], [22, 30, 1.1], [17, 14.5, 0.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" ${hi(0.92)}/>`).join(''),
    Ribbed: (c) => CAP + ball(c) + `<path d="M20,12 Q8,23 20,34 M20,12 Q14,23 20,34 M20,12 L20,34 M20,12 Q26,23 20,34 M20,12 Q32,23 20,34" ${lineLo(0.42, 0.9)}/>`,
    Quilted: (c) => CAP + ball(c) + `<path d="${chords(11, 45, [-6, 0, 6])} ${chords(11, 135, [-6, 0, 6])}" ${lineLo(0.4, 0.8)}/>` + [[20, 23], [20, 14.5], [20, 31.5], [11.5, 23], [28.5, 23]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" ${hi(0.75)}/>`).join(''),
    'Snow Scene': (c) =>
      CAP + ball(c) + `<path d="M10.1,27.8 Q20,22.5 29.9,27.8 A11,11 0 0 1 10.1,27.8 Z" ${hi(0.9)}/><polygon points="20,15 24,25.4 16,25.4" ${hi(0.55)}/>` + [[13.5, 19], [26, 17.5], [27.5, 22.5], [15.5, 15]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".7" ${hi(0.9)}/>`).join(''),
  },
  shaped: {
    Teardrop: (c) => `<path d="M20,6 C26,17 29,23 29,27 A9,9 0 0 1 11,27 C11,23 14,17 20,6 Z" fill="${c}"/><path d="M15,24 Q14.5,28 17,31" ${lineHi(0.5, 1.2)}/>`,
    Spire: (c) => `<path d="M20,4 L23.6,14 L21.6,20 L24.4,27 L20,38 L15.6,27 L18.4,20 L16.4,14 Z" fill="${c}"/><path d="M18.4,20 L21.6,20 M16.4,14 L23.6,14 M15.6,27 L24.4,27" ${lineLo(0.4)}/>`,
    Onion: (c) => `<path d="M20,5 C21,12 31,15 31,24 C31,30 26,34 20,34 C14,34 9,30 9,24 C9,15 19,12 20,5 Z" fill="${c}"/><path d="M20,9 Q13,22 20,34 M20,9 Q27,22 20,34" ${lineLo(0.38)}/>`,
    Icicle: (c) => `<polygon points="17,6 23,6 20,38" fill="${c}"/><path d="M17.6,11 L22.2,13.5 M18.2,17 L21.6,19 M18.8,23 L21,24.5 M19.3,29 L20.6,30" ${lineHi(0.6, 0.7)}/>`,
    Bell: (c) => `<path d="M20,7 C27,7 26,20 27.5,25 L32,30 L8,30 L12.5,25 C14,20 13,7 20,7 Z" fill="${c}"/><circle cx="20" cy="32.6" r="2.4" fill="${BRASS}"/><path d="M11,27.4 L29,27.4" ${lineLo(0.4)}/>`,
    Acorn: (c) => `<path d="M11,18 L29,18 C29,28 24,33 20,36 C16,33 11,28 11,18 Z" fill="${c}"/><path d="M9,18.5 A11,8.5 0 0 1 31,18.5 Z" fill="${c}"/><path d="M9,18.5 A11,8.5 0 0 1 31,18.5 Z" ${lo(0.42)}/><path d="M20,10 L20,5.5" ${lineHi(0.55, 1.4)}/>`,
    Star: (c) => `<polygon points="${star(20, 22, 15, 6)}" fill="${c}"/><polygon points="${star(20, 22, 6, 2.6)}" ${hi(0.32)}/>`,
    Heart: (c) => `<path d="M20,35 C6,25 7,12 14.5,11 C18,11 20,13.5 20,16 C20,13.5 22,11 25.5,11 C33,12 34,25 20,35 Z" fill="${c}"/><path d="M12.5,16 Q12,20 14.5,23" ${lineHi(0.5, 1.2)}/>`,
  },
  figures: {
    Nutcracker: (c) => `<rect x="15" y="4" width="10" height="7.5" fill="${c}"/><rect x="15.6" y="11.5" width="8.8" height="7" fill="${SKIN}"/><rect x="12.5" y="18.5" width="15" height="11" fill="${c}"/><rect x="14" y="29.5" width="5" height="7.5" ${hi(0.8)}/><rect x="21" y="29.5" width="5" height="7.5" ${hi(0.8)}/><path d="M12.5,24.5 L27.5,24.5 M20,18.5 L20,24.5" ${lineLo(0.5, 1)}/><rect x="17.2" y="15.4" width="5.6" height="3.1" ${hi(0.9)}/>`,
    Reindeer: (c) => `<path d="M15,14 L11,6 M13,10 L9,9 M25,14 L29,6 M27,10 L31,9" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="20" cy="24" rx="7.5" ry="10" fill="${c}"/><ellipse cx="11.5" cy="17" rx="3" ry="1.8" fill="${c}"/><ellipse cx="28.5" cy="17" rx="3" ry="1.8" fill="${c}"/><circle cx="20" cy="31" r="2.6" fill="#D23B2E"/><circle cx="16.8" cy="22" r="1" ${lo(0.7)}/><circle cx="23.2" cy="22" r="1" ${lo(0.7)}/>`,
    Gingerbread: (c) => `<circle cx="20" cy="10.5" r="5.5" fill="${c}"/><path d="M10,20 L30,20 M20,16 L20,27 M20,27 L14,35 M20,27 L26,35" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/><circle cx="20" cy="20" r="1" ${hi(0.9)}/><circle cx="20" cy="24.5" r="1" ${hi(0.9)}/><path d="M17.6,11.6 Q20,13.6 22.4,11.6" ${lineHi(0.9, 0.8)}/>`,
    Santa: (c) => `<path d="M10.5,18 L22,4.5 L29.5,18 Z" fill="${c}"/><circle cx="22.4" cy="5" r="2.4" ${hi(0.95)}/><circle cx="20" cy="23" r="6.4" fill="${SKIN}"/><path d="M12.6,23.5 Q20,42 27.4,23.5 Q20,29.5 12.6,23.5 Z" ${hi(0.95)}/><rect x="9.5" y="16.6" width="21" height="3.8" rx="1.9" ${hi(0.95)}/>`,
    Snowman: (c) => `<circle cx="20" cy="28.5" r="8.5" fill="#F2EEE6"/><circle cx="20" cy="16" r="6" fill="#F2EEE6"/><rect x="15.5" y="4.5" width="9" height="6.5" fill="${c}"/><rect x="12.5" y="10.4" width="15" height="2" fill="${c}"/><rect x="14" y="20.4" width="12" height="2.8" rx="1.2" fill="${c}"/><circle cx="18" cy="15.4" r=".8" ${lo(0.8)}/><circle cx="22" cy="15.4" r=".8" ${lo(0.8)}/><polygon points="20,17 24.5,18 20,18.8" fill="#E0802E"/>`,
    Angel: (c) => `<ellipse cx="11" cy="20" rx="6.5" ry="3.6" transform="rotate(-24 11 20)" ${hi(0.85)}/><ellipse cx="29" cy="20" rx="6.5" ry="3.6" transform="rotate(24 29 20)" ${hi(0.85)}/><polygon points="20,13 29.5,36 10.5,36" fill="${c}"/><circle cx="20" cy="11.5" r="4.2" fill="${SKIN}"/><ellipse cx="20" cy="5.6" rx="4" ry="1.3" fill="none" stroke="#E2B45A" stroke-width=".9"/>`,
    'Rocking Horse': (c) => `<path d="M6,31 Q20,40 34,31" fill="none" stroke="${BRASS}" stroke-width="2.2" stroke-linecap="round"/><path d="M13,26 L11,33.5 M25,26 L27,33.5" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="19" cy="22.5" rx="9.5" ry="5.5" fill="${c}"/><path d="M23,22 L28,9 L34,13.5 L32,16.5 L29,16 L28,24 Z" fill="${c}"/><path d="M9.5,21 Q5,23 6,29" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><path d="M15,20 L23,20 L22,24 L16,24 Z" ${hi(0.5)}/>`,
    Robin: (c) => `<polygon points="9,22 2,18 3.5,26" fill="${c}"/><ellipse cx="19" cy="23" rx="11" ry="9.5" fill="${c}"/><circle cx="22.5" cy="26" r="6.6" ${hi(0.4)}/><polygon points="29,18.4 35,20.6 29,22.6" fill="#E2B45A"/><circle cx="25" cy="17.8" r="1.1" ${lo(0.85)}/><path d="M16,32.5 L16,36.5 M21,32.5 L21,36.5" ${lineHi(0.6, 0.9)}/>`,
  },
  natural: {
    'Pine Cone': (c) => `<ellipse cx="20" cy="22" rx="9" ry="13" fill="${c}"/><path d="${[13, 17.5, 22, 26.5, 31].map((y) => `M12,${y} q4,3.4 8,0 q4,3.4 8,0`).join(' ')}" ${lineLo(0.45, 0.9)}/><path d="M20,9 L20,5" ${lineHi(0.5, 1.4)}/>`,
    'Orange Slice': (c) => `<circle cx="20" cy="21" r="13" fill="${c}"/><circle cx="20" cy="21" r="10.4" ${hi(0.3)}/><path d="${rays(20, 21, 8, 1.6, 10.2)}" ${lineLo(0.38, 0.8)}/><circle cx="20" cy="21" r="1.5" ${lo(0.35)}/>`,
    Cinnamon: (c) => `<rect x="6" y="15" width="28" height="4.4" rx="2.2" fill="${c}"/><rect x="6" y="20" width="28" height="4.4" rx="2.2" fill="${c}"/><rect x="6" y="25" width="28" height="4.4" rx="2.2" fill="${c}"/><path d="M8,17.2 L32,17.2 M8,22.2 L32,22.2 M8,27.2 L32,27.2" ${lineLo(0.3, 0.7)}/><rect x="18" y="13.6" width="4" height="17.2" ${hi(0.75)}/>`,
    Berries: (c) => `<path d="M20,13 Q10,2 6,12 Q11,17 20,13 Z" fill="#3F7A4B"/><path d="M20,13 Q30,2 34,12 Q29,17 20,13 Z" fill="#3F7A4B"/><circle cx="14.5" cy="24.5" r="6" fill="${c}"/><circle cx="25.5" cy="24.5" r="6" fill="${c}"/><circle cx="20" cy="17.5" r="6" fill="${c}"/><circle cx="12.6" cy="22.6" r="1.3" ${hi(0.7)}/><circle cx="23.6" cy="22.6" r="1.3" ${hi(0.7)}/><circle cx="18.2" cy="15.6" r="1.3" ${hi(0.7)}/>`,
    'Wood Star': (c) => `<polygon points="${star(20, 22, 15, 6.4)}" fill="${c}"/><path d="M11,19.5 Q20,17.5 29,19.5 M12.5,24 Q20,22 27.5,24 M15,28.5 Q20,27 25,28.5" ${lineLo(0.36, 0.7)}/>`,
    // Broad straws laid across one another and bound by a thread, each end cut to a fork: not the thin rays of Starburst.
    'Straw Star': (c) =>
      `<path d="${rays(20, 21, 8, 2, 15.5)}" fill="none" stroke="${c}" stroke-width="3.4"/><path d="${rays(20, 21, 8, 3, 15)}" ${lineHi(0.4, 0.7)}/>` +
      `<path d="${forks(20, 21, 8, 15.5, 2.3)}" fill="${GROUND}"/><circle cx="20" cy="21" r="6.2" fill="none" stroke="#F3E3C0" stroke-width="1"/><circle cx="20" cy="21" r="2" ${lo(0.45)}/>`,
  },
  vintage: {
    Reflector: (c) => CAP + ball(c) + `<circle cx="20" cy="23" r="6.6" ${lo(0.4)}/><path d="${rays(20, 23, 10, 2.6, 6.2)}" ${lineHi(0.75, 0.8)}/><circle cx="20" cy="23" r="2.2" ${hi(0.85)}/>`,
    Stencil: (c) => CAP + ball(c) + `<path d="${chords(11, 0, [-4.2, 4.2])}" ${lineHi(0.8, 0.9)}/>` + [12.5, 17.5, 22.5, 27.5].map((x) => `<polygon points="${star(x, 23, 2.4, 1, 4)}" ${hi(0.85)}/>`).join(''),
    // Thin wires of two lengths with a bead on the end of each long one.
    Starburst: (c) =>
      `<path d="${rays(20, 21, 16, 0, 14, 9)}" fill="none" stroke="${c}" stroke-width="1" stroke-linecap="round"/>${beads(20, 21, 8, 14.6, 1.7, c)}` +
      `<circle cx="20" cy="21" r="3.2" fill="${c}"/><circle cx="19" cy="20" r="1" ${hi(0.7)}/>`,
    'Clip Bird': (c) => `<path d="M11,20 L2,13 M11,21 L1.5,21 M11,22 L3,28" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="19" cy="21" rx="9.5" ry="5.6" fill="${c}"/><circle cx="28.5" cy="16.5" r="4.4" fill="${c}"/><polygon points="32.4,15.4 37.5,16.8 32.4,18.4" fill="${BRASS}"/><circle cx="29.6" cy="15.6" r=".9" ${lo(0.8)}/><rect x="15" y="26.4" width="9" height="2.6" fill="${BRASS}"/><rect x="17.4" y="29" width="4.2" height="6.5" fill="${BRASS}"/>`,
    'Striped Top': (c) => `<path d="M20,5 L22,11 L31,17 Q33,22 20,37 Q7,22 9,17 L18,11 Z" fill="${c}"/><path d="M9.6,18.5 L30.4,18.5 M11.6,23.5 L28.4,23.5 M15.4,28.5 L24.6,28.5" ${lineHi(0.8, 1.5)}/>`,
    'Glass Cone': (c) => `<rect x="17.6" y="5" width="4.8" height="3.6" rx=".8" fill="${BRASS}"/><polygon points="10.5,9.5 29.5,9.5 20,38" fill="${c}"/><path d="M12.2,14.5 L27.8,14.5 M13.9,19.5 L26.1,19.5 M15.6,24.5 L24.4,24.5 M17.2,29.5 L22.8,29.5" ${lineLo(0.42, 0.9)}/><path d="M14.5,11.5 L18.6,27" ${lineHi(0.4, 1)}/>`,
  },
  personal: {
    'Photo Frame': (c) => `<rect x="8.5" y="8" width="23" height="27" rx="2" fill="${c}"/><rect x="12" y="11.5" width="16" height="20" fill="#2B241D"/><circle cx="20" cy="19" r="3.4" ${hi(0.6)}/><path d="M13.5,31.5 Q20,20.5 26.5,31.5 Z" ${hi(0.6)}/>`,
    // A flat disc with its year across the middle. The number is a neutral placeholder (kit/02-SUBJECT.md, O7).
    Year: (c) =>
      `<circle cx="20" cy="21" r="13.5" fill="${c}"/><circle cx="20" cy="21" r="11.3" ${lineHi(0.5, 0.7)}/>` +
      `<text x="20" y="24.4" text-anchor="middle" font-size="9.5" font-weight="700" letter-spacing=".3" ${hi(0.95)}>${YEAR_PLACEHOLDER}</text>`,
    'First Christmas': (c) => `<circle cx="20" cy="23" r="12.5" fill="${c}"/><polygon points="20,9.5 13,5.5 13,13" ${hi(0.85)}/><polygon points="20,9.5 27,5.5 27,13" ${hi(0.85)}/><path d="M20,31 C12.5,25.5 13,18.5 17,18 C19,18 20,19.4 20,20.8 C20,19.4 21,18 23,18 C27,18.5 27.5,25.5 20,31 Z" ${hi(0.9)}/>`,
    'Tiny Globe': (c) => `<polygon points="12,30 28,30 26,36.5 14,36.5" fill="${BRASS}"/><circle cx="20" cy="19.5" r="12" fill="${c}" fill-opacity=".34"/><circle cx="20" cy="19.5" r="12" ${lineHi(0.6, 0.9)}/><polygon points="20,11 25,24 15,24" fill="${c}"/><path d="M10.6,27 Q20,22.5 29.4,27 Z" ${hi(0.9)}/>` + [[13, 15], [26.5, 14], [24, 9.5], [14.5, 21]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".8" ${hi(0.9)}/>`).join(''),
    Handprint: (c) => `<circle cx="20" cy="21" r="14" fill="${c}"/><ellipse cx="20" cy="26" rx="5.6" ry="5" ${hi(0.9)}/><path d="M15.6,23.4 L11.4,19 M17,21.6 L15,13 M20,21 L20,11 M23,21.6 L25,13 M24.6,24.6 L29.4,22" ${lineHi(0.9, 2.6)}/>`,
    Monogram: (c) => `<ellipse cx="20" cy="21" rx="11.5" ry="14.5" fill="${c}"/><ellipse cx="20" cy="21" rx="9" ry="12" ${lineHi(0.55, 0.7)}/><path d="M14.6,27 L14.6,15 L20,23 L25.4,15 L25.4,27" ${lineHi(0.92, 1.8)}/>`,
  },
};

/**
 * A design's tile: the design of that family in the brush colour. A design with no shape of its own gets no picture,
 * and the tile keeps its plain glow.
 */
export function ornamentArt(family: string, design: string, hex: string): string {
  const draw = DESIGNS[family]?.[design];
  if (draw === undefined) return '';
  const c = HEX.test(hex) ? hex : '#C9A24B';
  return `<svg class="art pic" viewBox="0 0 40 40" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="40" height="40" fill="${GROUND}"/><circle cx="20" cy="22" r="17" fill="${c}" fill-opacity=".1"/>${draw(c)}</svg>`;
}

const SPECKS: readonly (readonly [number, number])[] = [
  [5, 9], [8, 5], [12, 8], [16, 4], [19, 9], [4, 14], [9, 13], [14, 14], [20, 14], [6, 19], [11, 18], [17, 19], [21, 18], [8, 22], [13, 21], [18, 22], [4, 17], [15, 10], [10, 16], [16, 17], [12, 12], [7, 11],
];

// What sets one finish apart from the next on the same ball: its highlight, a band of what it reflects, or its grain.
const FINISHES: Readonly<Record<string, Draw>> = {
  Mirror: () => `<path d="M0,13.4 Q12,9.4 24,13.4 L24,24 L0,24 Z" ${lo(0.42)}/><path d="M0,13.4 Q12,9.4 24,13.4" ${lineHi(0.55, 0.7)}/><ellipse cx="8" cy="6.6" rx="2.3" ry="3.3" ${hi(0.96)}/>`,
  Satin: () => `<ellipse cx="9.5" cy="8.5" rx="8" ry="6" ${hi(0.2)}/><ellipse cx="9" cy="8" rx="4.6" ry="3.4" ${hi(0.2)}/><path d="M0,16 Q12,21 24,16 L24,24 L0,24 Z" ${lo(0.2)}/>`,
  Glitter: () => SPECKS.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 0.8 : 0.55}" ${i % 4 === 3 ? lo(0.45) : hi(0.9)}/>`).join(''),
  Mercury: () => `<ellipse cx="16" cy="9" rx="5" ry="3" ${hi(0.34)}/><ellipse cx="8" cy="16" rx="4.6" ry="3.2" ${lo(0.3)}/><ellipse cx="17" cy="18" rx="4" ry="2.6" ${hi(0.3)}/><ellipse cx="12" cy="12.4" rx="2.6" ry="1.8" ${lo(0.28)}/><ellipse cx="7.6" cy="6.6" rx="1.8" ry="2.6" ${hi(0.9)}/>`,
  Crackle: () => `<path d="M2,8 L8,10 L10,5 M8,10 L11,15 L18,13 L21,7 M18,13 L22,18 M11,15 L8,20 L3,18 M8,20 L12,23 M11,15 L15,19 L14,24 M15,19 L20,21" ${lineLo(0.62, 0.8)}/><ellipse cx="8" cy="7" rx="3" ry="2.2" ${hi(0.25)}/>`,
  Frosted: () => `<rect width="24" height="24" ${hi(0.4)}/>` + SPECKS.filter((_, i) => i % 2 === 0).map(([x, y]) => `<circle cx="${x + 1}" cy="${y + 1}" r=".5" ${hi(0.75)}/>`).join(''),
  Pearl: () => `<rect width="24" height="24" ${hi(0.22)}/><ellipse cx="8" cy="8" rx="8" ry="6.5" fill="#FFB7D5" fill-opacity=".42"/><ellipse cx="16" cy="17" rx="8" ry="6" fill="#B7E3FF" fill-opacity=".4"/><ellipse cx="8.4" cy="7.4" rx="2.6" ry="1.9" ${hi(0.7)}/>`,
  Clear: () => `<rect width="24" height="24" fill="${GROUND}" fill-opacity=".8"/><path d="M5.4,9.4 A7.6,7.6 0 0 1 11,4.6" ${lineHi(0.85, 1.3)}/><path d="M18.6,15.5 A7.6,7.6 0 0 1 14,19.2" ${lineHi(0.4, 0.9)}/>`,
};

/**
 * A finish's swatch: one ball in the brush colour, with what sets that finish apart drawn on it. The swatch's round
 * button cuts the picture to a ball. A finish with no mark of its own gets no picture, and the swatch keeps its plain ball.
 */
export function finishArt(finish: string, hex: string): string {
  const draw = FINISHES[finish];
  if (draw === undefined) return '';
  const c = HEX.test(hex) ? hex : '#C9A24B';
  const ring = finish === 'Clear' ? `<circle cx="12" cy="12" r="10.6" fill="none" stroke="${c}" stroke-width="2.8"/>` : '';
  return `<svg class="art pic" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" fill="${c}"/><path d="M24,6 A14,14 0 0 1 6,24 L24,24 Z" ${lo(0.22)}/>${draw(c)}${ring}</svg>`;
}

/** The families and the finishes this file can draw, for the tests. */
export const DRAWN = { families: Object.keys(DESIGNS), finishes: Object.keys(FINISHES) } as const;
