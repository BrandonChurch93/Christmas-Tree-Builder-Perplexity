// The look settings (quality side). Every tuning value of the look lives here, in one place, so a round of
// tuning changes this file and nothing else. Numbers the kit sets (levels, tiers, sizes of the catalogue)
// stay in config/showcase.json and are read from there.
// Lengths are in metres, colours are linear light (not screen values), angles are in degrees.

export type Rgb = readonly [number, number, number];

export interface TwigLevelRule {
  /** Needles for each metre of shoot. */
  density: number;
  /** A needle is drawn this many times its real width, so far needles hold a pixel. */
  widen: number;
}

/** The real parts that can be switched on while the page draws stand-ins by default. */
export type LookPart = 'fraser';
const LOOK_PARTS: readonly LookPart[] = ['fraser'];
const switchedOn = new Set<LookPart>();

/** Switches a real part on or off. The page does it from its address; a test or a tool does it by this call. */
export function setLook(part: LookPart, on: boolean): void {
  if (on) switchedOn.add(part);
  else switchedOn.delete(part);
}

/** Reads the switches from a page address: ?look=fraser, a comma list, or ?look=all. */
export function lookFromAddress(search: string): void {
  const asked = new URLSearchParams(search).get('look');
  if (!asked) return;
  const names = asked.split(',').map((n) => n.trim());
  for (const part of LOOK_PARTS) if (names.includes('all') || names.includes(part)) switchedOn.add(part);
}

// In a page the address decides. Node has no address, so there every switch stays off until setLook is called.
if (typeof location !== 'undefined' && typeof location.search === 'string') lookFromAddress(location.search);

/** A spray added beside a grown twig: its turn to the side and its lift (degrees), its share of the twig's length. */
export interface FillSpray {
  turn: number;
  lift: number;
  length: number;
  /** Left out: the spray leaves the grown twig. A number: it leaves the spray of that place in the list, near its end. */
  on?: number;
}

export const lookSettings = {
  fraser: {
    /** True: Fraser twigs are drawn as real needles. False, the default: the stand-in blades. Set by ?look=fraser. */
    get real(): boolean {
      return switchedOn.has('fraser');
    },
    /** Twig models made by rule; a twig takes one of them by its number. The seed picks which twigs the rule makes. */
    variants: 3,
    modelSeed: 1,
    /** The length of the main shoot the twig model is made for. A grown twig scales the model to its own length. */
    shootLength: 0.085,
    /** Side shoots of a twig: where they leave the main shoot (share of its length), their angle and length. */
    sideShoots: [
      { at: 0.36, angle: 44, length: 0.66 },
      { at: 0.5, angle: -40, length: 0.58 },
    ],
    /** Needle sizes (kit/02-SUBJECT.md: 12 to 25 mm long, flat, blunt notched tips). */
    needleLength: [0.014, 0.024],
    needleWidth: 0.0023,
    needleThick: 0.0009,
    /** How far a needle is turned about its own length, either way; 0 is every flat top looking the same way. */
    twist: 1.5,
    /** How far a needle leans away from its shoot, at the shoot's base and at its tip. */
    sweep: [62, 44],
    /** How much a needle bows upward along its length, as a share of its length. */
    bow: [0.04, 0.2],
    /** Share of needles that are missing. */
    missing: 0.04,
    stemRadius: [0.0016, 0.001],
    budRadius: 0.002,
    /** The three levels of detail: full needles, lighter needles, far needles. */
    levels: [
      { density: 1050, widen: 1 },
      { density: 560, widen: 1.3 },
      { density: 110, widen: 5.5 },
    ] as readonly TwigLevelRule[],
    /** A twig is drawn in full when a needle is this many pixels wide, and lighter above the second number. */
    fullAbovePx: 5,
    midAbovePx: 1.4,
    /** No more twigs than this are ever drawn in full, nearest first. */
    fullMost: 30,
    /** No more twigs than this are drawn at the lighter level or above it, nearest first. */
    midMost: 500,
    /** Past these distances from the camera, in metres, no twig is drawn in full, and none at the lighter level. */
    fullWithin: 0.5,
    midWithin: 2.6,
    /** The share of those two counts kept when a quality level asks for no detail at all. */
    detailLeast: 0.25,
    /**
     * Sprays added beside every grown twig, so the crown is as full as the approved tree (T1): each turns away from
     * its twig by the first angle (degrees, to the side) and the second (up), and is this share of its length.
     * They fill the picture only: hang points and the strand still follow the grown twigs.
     */
    fill: [
      { turn: 52, lift: 6, length: 0.95 },
      { turn: -48, lift: -8, length: 0.9 },
      { turn: 18, lift: -40, length: 1.05 },
      { turn: -20, lift: 50, length: 1.1 },
      { turn: 30, lift: 62, length: 1.1, on: 3 },
      { turn: -34, lift: 44, length: 1.05, on: 4 },
      { turn: 40, lift: 30, length: 1, on: 3 },
    ] as readonly FillSpray[],
    /** A fill spray is shorter near the trunk line: this share of its length at the trunk, whole at this many metres out. */
    fillNarrow: [0.3, 0.42],
    /**
     * Limbs differ: a patch of the crown (an eighth of the way round, this many metres of height) has all its fill
     * sprays this much shorter or longer, and swept this many degrees more or less upward, than the next patch.
     */
    patchHeight: 0.24,
    patchReach: [0.6, 1.4],
    patchLift: 30,
    colour: {
      top: [0.019, 0.043, 0.017] as Rgb,
      topYoung: [0.03, 0.062, 0.024] as Rgb,
      under: [0.028, 0.058, 0.036] as Rgb,
      band: [0.17, 0.22, 0.2] as Rgb,
      through: [0.045, 0.12, 0.03] as Rgb,
      stem: [0.17, 0.105, 0.055] as Rgb,
      stemDark: [0.07, 0.042, 0.026] as Rgb,
      bud: [0.24, 0.12, 0.05] as Rgb,
    },
    /** The glossy stripe along the top of a needle, and the plain highlight. */
    stripe: 0.05,
    stripePower: 70,
    gloss: 0.2,
    glossPower: 26,
    /** How much of the stripe and the highlight each level of detail keeps: small far needles would sparkle. */
    shine: [1, 0.3, 0.05],
    /** How much of the light behind a needle comes through it. */
    throughShare: 0.45,
    /** How dark the crown is at the trunk, as a share of the light at the outline. */
    innerShade: 0.16,
    /** How much the crown shades its far side from each light (0 none, 1 all), and how much one twig is darker than the next. */
    crownShade: 1,
    twigShade: 0.65,
    /** How bright the stand-in limbs are drawn inside the real crown, as a share of their own colour. */
    limbShade: 0.14,
  },
  /**
   * The light the tree takes from each room until the rooms carry baked probes (kit/03-METHOD.md, The rooms).
   * Places are in metres from the foot of the tree, y up, the first view's camera on the +z side.
   * A light's colour is what arrives at one metre.
   */
  roomLight: {
    living: {
      skyUp: [0.62, 0.54, 0.45] as Rgb,
      skyDown: [0.07, 0.065, 0.07] as Rgb,
      lights: [
        { name: 'fire', at: [-1.9, 0.4, -0.55], colour: [4.2, 1.6, 0.45] as Rgb },
        { name: 'lamps', at: [-1.2, 2.2, 2.6], colour: [4.6, 4.0, 3.2] as Rgb },
        { name: 'window', at: [1.3, 1.6, -1.15], colour: [0.75, 1.15, 2.4] as Rgb },
        { name: 'lamp right', at: [2.2, 1.5, 1.6], colour: [1.5, 1.15, 0.75] as Rgb },
      ],
    },
    /** The study scene (src/world/study): a soft key from the upper left, a cool fill, a light from behind. */
    study: {
      skyUp: [0.42, 0.44, 0.47] as Rgb,
      skyDown: [0.1, 0.1, 0.11] as Rgb,
      lights: [
        { name: 'key', at: [-2.6, 3.6, 3.4], colour: [30, 29, 27] as Rgb },
        { name: 'fill', at: [3.2, 1.6, 3.0], colour: [5, 5.6, 6.4] as Rgb },
        { name: 'behind', at: [0.6, 3.2, -3.2], colour: [7, 7, 7] as Rgb },
        { name: 'none', at: [0, 9, 0], colour: [0, 0, 0] as Rgb },
      ],
    },
  },
} as const;

export type LookSettings = typeof lookSettings;
