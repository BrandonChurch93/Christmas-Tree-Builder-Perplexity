// The trim settings. Every tuning value of the real trimmings lives here, in one place, and is typed nowhere else.
// Numbers the kit sets stay in config/showcase.json; the measures other folders read stay in ./standin.ts.
// Lengths are metres unless a line says otherwise; colours are linear light; angles are radians.

export type Rgb = readonly [number, number, number];

// The switch. The page draws the stand-in trimmings unless its address says ?look=trim or ?look=all.
// A test or a tool sets it by setTrimLook; null hands the choice back to the page address.
let asked: boolean | null = null;

/** Switches the real trimmings on or off by hand; null hands the choice back to the page address. */
export function setTrimLook(on: boolean | null): void {
  asked = on;
}

/** Whether an address asks for the real trimmings: ?look=trim, a comma list that holds trim, or ?look=all. */
export function trimFromAddress(search: string): boolean {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return names.includes('trim') || names.includes('all');
}

/** True while the real trimmings are drawn in place of their stand-ins. */
export function realTrimOn(): boolean {
  if (asked !== null) return asked;
  return typeof location !== 'undefined' && typeof location.search === 'string' && trimFromAddress(location.search);
}

export const trimSettings = {
  /** Which trimmings are real today. Every other keeps its stand-in. */
  real: { bases: ['Linen Skirt'] as readonly string[] },
  /**
   * The linen skirt (B1, S1e): one disc of cloth, cut along one line from its hole to its rim, lying inside the
   * plain shape the stand-in declares for it (baseProfile in ./standin.ts): a cone from the floor at the rim up to
   * the trunk's hole. Its folds come from a height rule.
   */
  skirt: {
    /**
     * The door of the base hands no seed, so the cloth's folds come from this number and are the same under every
     * tree: one cloth.
     */
    seed: 20261210,
    /**
     * How far the cloth reaches from the trunk on the floor: past the foot of the part that stands up (the profile's
     * edge), lying flat. S1e's rim reads about 0.83 m; it is held under the nearest thing that stands on a floor of
     * the three rooms, the living room's hearth slab, whose corner is 0.819 m from the trunk
     * (src/world/rooms/plan.ts), so the cloth runs under nothing.
     */
    reach: 0.8,
    /** How thick the cloth lies on the floor. */
    thick: 0.002,
    /** The hole round the trunk: its radius, and how far the cloth's edge turns down into it. */
    hole: 0.075,
    holeTurn: 0.018,
    /**
     * The tent: the cloth leaves the floor `foot` from the trunk and rises to `collar` under the profile's height
     * at the hole, sagging by `sag` (1 is a straight line, more hangs lower between the two).
     */
    foot: 0.5,
    collar: 0.017,
    sag: 1.25,
    /**
     * The rim. It lies up to `in` inside the reach, never outside it. Low waves lift it by up to `wave` over the
     * last `waveFrom` of the cloth. The hem is `hem` wide and stands `hemRise` proud.
     * over: where the cloth stands over the profile's cone: from `overWithin` inside the profile's edge, where the
     * cone comes down to nothing, and on out to the rim, the cloth with its thickness, low folds, waves and hem
     * may stand this far over the cone's line (0.002 of cloth, 0.0022 more where one edge laps the other, 0.004 of
     * wave, 0.0012 of hem). Nearer the trunk it lies under it.
     */
    rim: { in: 0.02, wave: 0.004, waveFrom: 0.12, hem: 0.012, hemRise: 0.0012, over: 0.01, overWithin: 0.03 },
    /**
     * The folds: pleats that run from the hole toward the rim, where the cone takes up less cloth than the disc
     * has. count of them round the cloth, each set off its even place by up to `jitter` of a spacing; half as wide
     * as `width` at the profile's edge and narrower toward the hole by the square root of the distance; as high as
     * `depth`; ending between the two radii of `end`; bent by up to `bend` on its way out; leaning to one side by up
     * to `lean`. cap: no place stands higher on its folds than this. Past the foot of the part that stands up the
     * rule leaves them only the few millimetres the cloth may stand there.
     */
    folds: { count: 16, jitter: 0.35, width: [0.022, 0.05], depth: [0.006, 0.02], end: [0.3, 0.85], bend: 0.25, lean: 0.35, cap: 0.024 },
    /** The small wrinkles between the folds: how many, how wide, how high, and how long each runs. */
    wrinkles: { count: 26, width: [0.006, 0.014], depth: [0.0012, 0.0036], run: [0.06, 0.2] },
    /** Under a gift the cloth lies flat; its folds and waves come back over this distance from the box's side. */
    flat: { ease: 0.05, margin: 0.004 },
    /** The cut where the skirt closes: one edge lies over the other by `lap`, lifted by `lift`, settling over `ease`. */
    seam: { lap: 0.016, lift: 0.0022, ease: 0.035 },
    /** How dark the bottom of a fold is against open cloth: the share taken for each unit of hollow, and the most taken. */
    hollow: { each: 1.3, most: 0.55, reach: 0.012 },
    /** The three shapes, near to far: rings from the hole to the rim, and spokes round. */
    shapes: [
      { rings: 72, spokes: 288 },
      { rings: 44, spokes: 192 },
      { rings: 26, spokes: 120 },
    ] as const,
  },
} as const;

export type TrimSettings = typeof trimSettings;
