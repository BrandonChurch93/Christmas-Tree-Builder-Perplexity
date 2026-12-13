// The ornament settings. Every tuning value of the real ornaments lives here, in one place, and is typed nowhere else.
// Numbers the kit sets (levels, tiers, the three sizes) stay in config/showcase.json and in ./standin.ts.
// Lengths are metres unless a line says otherwise; colours are linear light.

export type Rgb = readonly [number, number, number];

// The switch. The page draws the stand-in ornaments unless its address says ?look=ornaments or ?look=all.
// A test or a tool sets it by setOrnamentLook; null hands the choice back to the page address.
let asked: boolean | null = null;

/** Switches the real ornaments on or off by hand; null hands the choice back to the page address. */
export function setOrnamentLook(on: boolean | null): void {
  asked = on;
}

/** Whether an address asks for the real ornaments: ?look=ornaments, a comma list that holds ornaments, or ?look=all. */
export function ornamentsFromAddress(search: string): boolean {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return names.includes('ornaments') || names.includes('all');
}

/** True while the real ornaments are drawn in place of their stand-ins. */
export function realOrnamentsOn(): boolean {
  if (asked !== null) return asked;
  return typeof location !== 'undefined' && typeof location.search === 'string' && ornamentsFromAddress(location.search);
}

export const ornamentSettings = {
  /** Which ornaments are real today: the glass family in these finishes. Every other keeps its stand-in. */
  real: { family: 'glass', finishes: ['Mirror'] as readonly string[] },
  /**
   * The three levels of one ball with its hardware, picked by how many pixels its width takes in the picture:
   * the near level from `nearFrom` up, the far level under `midFrom`. Each line is what a level is turned from:
   * the ball's segments round and rings down; the cap's segments round; the loop's steps and sides; the hook's
   * steps, sides and strands (two strands are the twisted pair, one is a single wire as thick as both).
   * reach: how far past the ball's own round its cap, loop and hook may stand (metres), for telling whether any
   * of it is in the picture.
   */
  levels: {
    nearFrom: 150,
    midFrom: 36,
    reach: 0.05,
    shapes: [
      { round: 60, rings: 30, cap: 72, loop: [20, 5], hook: [44, 4, 2] },
      { round: 28, rings: 14, cap: 24, loop: [8, 3], hook: [12, 3, 1] },
      { round: 12, rings: 6, cap: 8, loop: [4, 3], hook: [5, 3, 1] },
    ] as const,
  },
  /**
   * The cap, read off M1, M2 and O1g: a pressed brass cup over the ball's neck. width: how wide it is for each
   * size of ball. In the approved pictures a cap is 0.41 of a Small ball's width (M1) and 0.30 of a Large one's
   * (M2, O1g); here it is 0.33 and 0.25, since the cap, the loop and the hook must stand in the 20 mm the
   * stand-in keeps between the ball's top and its hang point (ORNAMENT_HOOK in ./standin.ts).
   * style: which of the two caps a size wears: the plain cup of M1, rolled at its top and its foot, or the crown
   * of M2 and O1g, whose skirt flares and is crimped into tips.
   * The rest are shares of its radius: how tall the cup stands over the ball's top, the rolled rim's thickness,
   * how far under the ball's top its foot reaches; for the crown, how far its skirt flares, the crimps round it
   * (how many, how deep, and how high the notch between two tips is cut); and the neck of glass inside it.
   */
  cap: {
    width: { Small: 0.0165, Medium: 0.0195, Large: 0.0225 } as Readonly<Record<string, number>>,
    style: { Small: 'plain', Medium: 'crown', Large: 'crown' } as Readonly<Record<string, 'plain' | 'crown'>>,
    tall: 0.72,
    rim: 0.07,
    under: 0.2,
    flare: 1.06,
    crimps: 14,
    crimpDeep: 0.05,
    scallop: 0.26,
    neck: 0.8,
  },
  /** The loop on the cap, shares of the cap's radius: the ring's radius, how far its middle stands over the cap's
   * top, and the wire's radius. */
  loop: { ring: 0.42, over: 0.2, wire: 0.042 },
  /**
   * The hook: two wires twisted, a curl through the loop below and a curl over the twig's stem above. strand: one
   * wire's radius. curl: the radius of each curl, to the pair's middle line. The lower curl runs from `lower[0]`
   * to `lower[1]` degrees about its middle, the upper from `upper[0]` to `upper[1]`. twist: turns of the pair in a
   * metre (M1 shows a turn in about 4 mm). short: the least length from the loop's top to the upper curl's middle;
   * a hook whose stem is nearer stands above it. reach: the farthest stem a hook leans to; past it the hook stands
   * straight up into the needles.
   */
  hook: { strand: 0.0003, curl: 0.0027, lower: [205, 360] as const, upper: [0, 235] as const, twist: 250, short: 0.0058, reach: 0.03 },
  /** The stem of a drawn twig, for the hook to lie over (the fir's own number, src/world/tree/fraser.ts). */
  stem: 0.0017,
  /**
   * The mirror finish: silvered glass under a clear lacquer of the ball's colour.
   * lacquer: what the mirror keeps of each colour of light. The ball's colour is taken as a hue (its strongest
   * part made 1), raised to `power` (under 1 lets a little of the other colours through, so a bright thing shows
   * pale in a red ball as in M1) and weighed by `gain`.
   * glass: the share of light the bare glass face gives back head on; it rises to all of it at a low angle, which
   * is the white of the rim. wave: how far the blown glass's slow waves turn a mirrored line (radians, about) and
   * how many of them lie round the ball. pits: specks where the silver is gone, to a ball: how many cells round,
   * the share of cells that hold one, its size as a share of a cell, and what it keeps of the mirror. dust: the same
   * for dust lying on the upper side, and how much of the room's soft light a speck gives back.
   */
  mirror: {
    lacquer: { power: 0.85, gain: 0.95 },
    glass: 0.04,
    wave: { turn: 0.012, count: 5 },
    pits: { cells: 46, share: 0.05, size: 0.16, keeps: 0.35 },
    dust: { cells: 120, share: 0.1, size: 0.14, gives: 0.5 },
  },
  /** The brass of the cap and the wire: its colour as a mirror, how rough each is (0 a mirror, 1 chalk), and the
   * fine marks of the press round the cap: how many to its height and how far they turn a mirrored line. */
  brass: { colour: [0.86, 0.7, 0.42] as Rgb, capRough: 0.6, wireRough: 0.3, marks: 90, marksTurn: 0.02 },
  /**
   * The picture of the room the mirror shows. One picture is taken from the tree's middle with the tree and all
   * that hangs on it left out, and every ball reads it along its mirrored line as that line meets the room's walls.
   * The ball that is largest in the picture takes a picture of its own from its own middle, with the tree in it,
   * once it is `ownFrom` pixels wide. size: a face's width in pixels, the shared one and the own one. at: how high
   * up the tree the shared one is taken, as a share of the tree's height. near: the nearest thing an own picture
   * shows, metres from the ball's middle. every: seconds of the scene's clock a picture is kept before it is made
   * anew; 0 makes it anew for every frame.
   */
  picture: { size: 256, ownSize: 512, ownFrom: 150, at: 0.45, near: 0.012, far: 30, every: 0.25 },
  /**
   * The tree in the shared picture's place, where a mirrored line runs into the crown: the crown is a cone a little
   * inside the tree's outline (share), a metre of it hides this much (thick), and it shows as this colour times
   * the level the scene hands the ornaments.
   */
  crown: { share: 0.9, thick: 9, colour: [0.012, 0.022, 0.012] as Rgb },
  /**
   * The study of one ball alone (./study.ts), beside O1 and O1g: the grey paper behind it; the studio round it,
   * which the lens does not see and the ball does: a tone overhead, one underfoot and one level with the ball,
   * each running softly into the next, the dark where the lens itself stands (a share kept of the tone, inside
   * `lensWide` degrees of the lens's own line), and the paper from `paperFrom` degrees off the line behind the
   * ball; the soft lamp upper left and the strip to the right (each its middle, its size across and up, and its
   * light), both turned to the ball; the lens (how far off, how far over the ball's middle it looks, its angle).
   */
  study: {
    grey: [0.034, 0.033, 0.04] as Rgb,
    room: { far: 3, over: [0.85, 0.83, 0.79] as Rgb, under: [0.34, 0.33, 0.31] as Rgb, level: [0.17, 0.17, 0.17] as Rgb, lensKeeps: 0.15, lensWide: 26, paperFrom: 62 },
    lamp: { at: [-0.62, 0.55, 0.6] as const, size: [0.85, 0.85] as const, light: [1.7, 1.66, 1.58] as Rgb },
    strip: { at: [0.95, 0.1, 0.45] as const, size: [0.3, 1.1] as const, light: [1.2, 1.17, 1.12] as Rgb },
    lens: { distance: 0.39, over: 0.008, fov: 14 },
  },
} as const;

export type OrnamentSettings = typeof ornamentSettings;
