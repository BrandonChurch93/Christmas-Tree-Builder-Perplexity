// The tree grower (kit/03-METHOD.md, The tree). A tree is grown by rule from its species numbers and the seed:
// a trunk, whorls of main branches, side branches, twigs, and the hang points under the twigs.
// The same species, height and seed always give the same tree, so a hang point number means the same place
// on every visit. Everything is in metres, y up, with the trunk on the y axis and the floor at y = 0.
//
// STAND-IN: the numbers below are first values read off the approved tree pictures (T1 to T4) and
// kit/02-SUBJECT.md. Phase 3 tunes them against the pictures, and bakes the grown tree at build time.
import * as exact from '../../core/exact';
import { lookOn, lookSettings } from '../../core/lookSettings';
import { countCrossing, layPieces, stemPieces, type Pieces } from './crossing';
import { stream, type Rng } from '../../core/random';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = [
  'fraser-skeleton', 'fraser-twigs', 'fraser-trunk', 'tree-noble', 'tree-spruce', 'tree-aluminum', 'tree-heights',
] as const;

export interface SpeciesRule {
  /**
   * Width of the outline at the height of the lowest whorl, in metres: across[0] + across[1] * tree height.
   * Branches that point upward end higher, where the outline is narrower, so such a tree measures less than this.
   */
  across: readonly [number, number];
  /** Whorls of main branches on a 7.5 ft tree. A shorter tree has fewer, at the same spacing. */
  tiers: number;
  /** Main branches in a whorl, at the bottom and at the top. */
  perTier: readonly [number, number];
  /** How far a branch points above level, in degrees, at the bottom and at the top. */
  lift: readonly [number, number];
  /** Shape of the outline: 1 is a straight cone, less than 1 is fuller. */
  taper: number;
  /** Height of the lowest whorl, as a share of the tree's height. */
  skirt: number;
  /** The bare leader above the top whorl, as a share of the tree's height. */
  leader: number;
  /** How uneven lengths and angles are, 0 to 1. */
  jitter: number;
  /** Sag at the middle of a branch and the upturn at its tip, as shares of its reach. */
  sag: number;
  upturn: number;
  /** Side branches for each metre of main branch. 0 for a tree of plain wire branches. */
  sides: number;
  /** Metres between twigs along a branch, and the length of a twig. */
  twigGap: number;
  twigLen: number;
  // The rest is set only by a real tree's growth (src/core/lookSettings.ts). Left out, a tree grows as it always has.
  /** Branches between one whorl and the next, and their reach as a share of a whorl branch's. */
  between?: number;
  betweenReach?: number;
  /** The widest whorl: its place between the lowest whorl (0) and the tip (1), and the reach of the lowest as a share of it. */
  widest?: readonly [number, number];
  /** How much shorter and longer than the outline a main branch may be, as shares, times the jitter. */
  reachJitter?: readonly [number, number];
  /** How much a twig points above its branch (0.22 when left out). */
  twigUp?: number;
  /** Straight pieces a main branch is drawn in (4 when left out). */
  parts?: number;
  /**
   * The crown's own outline by height, where its twigs end: pairs of a height and a half width, both as shares of
   * the tree's height, from the bottom up. With it the limbs' length by height follows the outline and other code
   * reads the same outline.
   */
  outlineBy?: readonly (readonly [number, number])[];
  /** How far a limb's twigs reach beyond its tip, in metres, and the most of the outline's half width that may take. */
  limbInside?: readonly [number, number];
  /** The lowest a hanging limb's tip sweeps down to, as a share of the tree's height. */
  skirtEdge?: number;
  /** True for a leader that is bare but for short needles close to it. */
  bareLeader?: boolean;
  /** How long each twig of a bare leader is, as a share of a twig's length: short twigs carry short needles, so the leader is thin. */
  leaderTwig?: number;
  /** The share of a bare leader's length that carries no needles: the young bark shows between its twigs. */
  leaderBare?: number;
  /**
   * Only hang points this far out are offered: the distance from the trunk line as a share of the outline's reach
   * at that height (reachAt). A ball must hang where a visitor sees it.
   */
  hangOutside?: number;
  /** Short upright shoots that stand round the foot of the leader, above the top whorl. */
  leaderShoots?: number;
  /** True: a hang point may also sit under the middle of a twig, wherever no hang point of a branch is too near. */
  hangOnTwigs?: boolean;
  /** The shorter branches between whorls grow only below this share of the way up the crown: a fir's top is open. */
  betweenBelow?: number;
  /** How far the upright shoots at the leader's foot lean out, as run over rise. */
  leaderSplay?: number;
  /** Above this share of the height a limb is a long shoot: needles along it, and side twigs this many gaps apart. */
  shootsAbove?: number;
  shootGap?: number;
  /** The share of a long shoot limb's side shoots that grow: fewer, so each one stands clear as on a real top. */
  shootSides?: number;
  /** How many places along each stretch of a long shoot something can hang: their count is not tied to the shoots'. */
  hangAlong?: number;
  /** How the hang points are chosen by what stands before a ball (the look settings tell each field). Only a tree whose limbs fork reads it. */
  pick?: HangPick;
  /** How the limbs' rise grows from the lowest tier to the highest: below 1 the middle tiers rise early, above 1 late. Left out, 1.3. */
  liftCurve?: number;
  /** Where along a long shoot limb its needles begin, as a share of its length. Left out, 0.15. */
  shootFrom?: number;
  /**
   * The lowest limbs hang: below this share of the crown's height a limb points down by up to this many degrees
   * more, each by its own share, and ends short by up to the last share, so the foot of the crown is ragged.
   */
  droop?: readonly [number, number, number];
  /** Where the lowest whorl leaves the trunk, as a share of the tree's height, when that is above the crown's lower edge. Left out, the skirt. */
  rootFrom?: number;
  /**
   * The low limbs bend under their own weight (T1): below this share of the whorls a limb leaves the trunk up to this
   * many degrees steeper and bows out and down to end where a straight limb would, the lowest of them lower still, at
   * the skirt's edge. The power says how fast that fades up the tree; the last number is each limb's own share either way.
   */
  limbHang?: { below: number; power: number; leave: number; stray: number };
  /**
   * A limb that forks at each year's node, as a fir's does, in place of side branches at even steps: at a node the
   * leader goes on and two side shoots leave, and every year's growth is one straight shoot. year is a year's
   * growth of a limb in metres; years the fewest and the most a limb shows; angle the side shoots' angle off the
   * leader in degrees and sway how far it varies; lead and side the length of the next leader and of a side shoot
   * as shares of the shoot before; least the shortest shoot that still forks; up how much each new shoot turns up;
   * green how many years a shoot keeps its needles (older growth is bare wood); deep the most years a side shoot goes on;
   * spread how far a side shoot leaves the flat of its limb, up or down; tilt how much higher or lower a limb's tip ends than its whorl's, as a share of its length.
   * leaderTip is the trunk's thickness at its tip as a share of its foot's; bud the length and the radius of the bud there, in metres.
   * cup is how far every side shoot rises above its limb's own line, so a limb seen end on is a shallow V and not a line.
   * reach is between which two shares a limb is shorter or longer than the outline asks; liftSway how many degrees a limb
   * leaves the trunk above or below its whorl's angle; whorl how far a whorl stands off its even place, as a share of the
   * gap; roll how many degrees a limb's flat is turned about the limb; betweenAt between which two shares of the gap the
   * limbs between two whorls stand; foot makes the lowest limbs longer and slants them down: below which share of the
   * crown, by what share longer and by how many degrees, most at the lowest whorl, and edge is the share of the
   * tree's height the deepest limb's own line reaches; few is the power by which only a few limbs dip far; sway is the share of the limbs' unlike rise the foot keeps,
   * swayBetween the share the limbs between two whorls keep there (left out: all of it), and downBetween the share
   * of the slant down those limbs take (left out: none).
   * topWhorl is the top whorl: the length of its shoots as a share of the tree's height, and between which two angles they rise, in degrees.
   * liftMost is the steepest a limb may rise, in degrees.
   * whorlSpread is the share of the gap between two whorls by which a limb of a whorl may stand above or below it.
   * hangWithin is the share of the crown's reach at its height beyond which no hang point is offered;
   * hangAbove is the share of the tree's height below which none is, so no ball hangs under the crown.
   * betweenTop is the share of the limbs between two whorls that the top of the tree keeps.
   * leaderTwigs is the share of the leader's own twigs it keeps (0 leaves it bare wood up to its bud).
   * underBud is the small twigs that stand just under the leader's bud: how many, how long each is in metres,
   * how far under the bud's foot the first begins in metres (the next ones each as far again), and how far each leans out.
   * upper is the upper part of the crown, where a fir shows few long limbs that rise steeply with the trunk between
   * them: from which share of the crown it begins and by which it is whole, between which two angles a limb rises
   * there (degrees), the share of the limbs between two whorls it keeps, and the share of a limb's length from the
   * trunk that carries no needles and no side shoots; limbs is the share of a whorl's limbs it keeps, and hangFrom
   * the share of the crown's reach from which hang points are offered there, where a visitor sees farther in;
   * hangClear is the least distance from the tree's axis (m) of a point offered so, clear of the trunk.
   * drawIn is how much a limb whose tip is tilted up is drawn in toward the trunk: 1 by all the outline narrows
   * between the height it was measured to end at and the height it ends at, 0 or left out not at all.
   * shootMost is the longest one year's shoot drawn as one twig, in metres (0 or left out: any length).
   * leaderRound is how many times each of the leader's twigs is laid, turned on about the stem (left out: once).
   * youngThick is the share of a limb's thickness a limb of one year keeps (left out: all): a young shoot is thin wood.
   * layers opens the crown into tiers: lines `apart` metres one over the next, counted down from the highest whorl.
   * A limb whose tip would end within `keep` of half the gap round a line ends on the line, out at the outline
   * there; it keeps `loose` of how far it stood off the line and `flat` of its roll, and `level` of it lies along
   * the line. Every other limb ends `back` metres short of the outline at the line over its tip.
   * No shoot ends farther out than the face at its height: the outline at the line over it within `plate` metres
   * under the line (a tip up to `over` above a line is on it), and under that `back` short of the outline, which
   * is the line's own, or `own` of the way to the outline at the shoot's height. A shoot too long is cut by tenths.
   * The youngest shoots of a limb on a line that leave in its plate rise no higher than `lie` of `over` above the
   * line, and one that ends past `near` of the outline grows on toward it, to `reach` times its length at the most.
   * So a tier's edge is a ring of tips with air under it down to the next. Nothing of it where a limb's lower end
   * stands below `from` of the tree's height, all of it from `full` up; `share` is how much of the whole is used
   * (0 none). The outline is the crown's own at each height, so a broader crown moves the tiers' edges with it.
   * boughs is the same opening with the edges broken into fans (the look word `boughs`): each line is a row of
   * fans about `fan` metres wide at the outline, each row turned on from the row under it. A fan's edge stands
   * up to `stray` of the gap over or under its row, leans by up to `lean` of the gap from one side to the other
   * and falls `sag` of the gap from its middle to its sides, so no edge is level and no two fans' edges meet.
   * From `edge` of the way to a fan's side its edge draws in, `notch` metres at the side: air between two fans.
   * The rows themselves rise and fall round the tree: one wave for each pair in `waves` (how many times it goes
   * round the tree, and its size as a share of `wave` metres), each turning once in a climb of `drift` metres
   * (between the two numbers), so slowly that the edges over one another keep their distance. A fan stands where
   * the waves are at its middle, so the fans of a row stand in steps, not on one line. Each fan stands out
   * past the outline or short of it by its own share of the reach there, between the two numbers of `proud`.
   * size is a broader crown that comes lower (the look word `size`): see SizeRule.
   * lap is the boughs laid over one another (the look word `lap`): see LapRule. lapped is the same rule on a
   * tree that grows with it; no settings name it.
   */
  forks?: { year: number; years: readonly number[]; angle: number; sway: number; lead: number; side: number; least: number; up: number; green: number; deep: number; spread: number; tilt: number; cup: number; leaderTip: number; bud: readonly number[]; reach: readonly number[]; liftSway: number; whorl: number; roll: number; betweenAt: readonly number[]; foot: { below: number; longer: number; down: number; edge: number; few: number; sway: number; swayBetween?: number; downBetween?: number }; betweenTop: number; leaderTwigs: number; underBud?: readonly number[]; hangWithin: number; hangAbove: number; layers?: TierRule; boughs?: TierRule & { fan: number; stray: number; lean: number; sag: number; notch: number; edge: number; wave: number; waves: readonly (readonly number[])[]; drift: readonly number[]; proud: readonly number[] }; size?: SizeRule; lap?: LapRule; lapped?: LapRule; topOrder?: TopOrder; whorlSpread: number; liftMost: number; topWhorl: { shoot: number; lift: readonly number[] }; upper?: { from: number; full: number; lift: readonly number[]; between: number; bare: number; limbs: number; hangFrom: number; hangClear: number }; drawIn?: number; shootMost?: number; leaderRound?: number; youngThick?: number };
}

/**
 * A broader crown that comes lower, under the look word `size`. The outline's table is taken `by` times as far out
 * up to the share `upTo` of the height (the leader over that keeps its own), in the growth and for every reader
 * of the outline alike. `reach` is the tree's reach in metres for a height in feet. At the foot each limb has a
 * lower edge of its own further down, the limb that dips most at `edge` of the tree's height (for a height in
 * feet), and its tip falls `droop` of the way to it (all of that at the lowest whorl, less in the whorls over it).
 * The fall begins `clear` metres from the trunk's line and is whole at the tip, and nearer the trunk than that no
 * shoot ends lower than `near` metres over the floor (for a height in feet: the lowest shoot end there without
 * the word), so nothing near the trunk stands lower than without the word. Every shoot is grown: none is left out.
 */
export interface SizeRule { by: number; upTo: number; reach: readonly (readonly [number, number])[]; edge: readonly (readonly [number, number])[]; droop: number; clear: number; near: readonly (readonly [number, number])[] }

/**
 * The boughs laid over one another, as shingles lie (the look word `lap`, a trial on the look word `boughs`).
 * A limb arches: between its foot and its tip, which stay where they are, it stands higher by `arch` of its
 * length at its crest, and the crest is nearer the foot the smaller `crest` is (1: half way out). So the outer
 * part of a bough runs out lower than a straight limb's and its side shoots lean outward with it, over the root
 * part of the bough under it. The youngest shoots still turn up at the tips, and with `lie` 0 those of a row
 * are no longer pressed into the row's plate (the boughs' own `lie`), so a row's top is no level plate. A limb's
 * spray is flatter: its side shoots leave `spread` over or under its flat and `cup` above it, and its flat is
 * rolled by up to `roll` degrees.
 */
/**
 * The top's shoots set in order (the look word `whorl`, a trial), by the measure off T1's top and S1e's: the
 * shoots of the top whorl rise between the two angles of `whorl`, in degrees, and every limb that leaves the trunk
 * above `from` of the tree's height and under the top whorl between the two of `under`. None of them is tilted
 * further by a share of its own, and none is drawn in to a row of the boughs: each is a plain shoot, a whorl's
 * as long as the first share of the tree's height in `long` and any other no longer than the second. It does not
 * sag, and its tip stands higher than a straight shoot's by `turn` of its reach: T1's turn up by 3 to 4 degrees. Between the two shares of the height in `round` the drawing sets a shoot's needles all round its stem,
 * as a young shoot that stands up carries them, and not as a comb.
 */
export interface TopOrder { from: number; whorl: readonly number[]; under: readonly number[]; long: readonly number[]; turn: number; round: readonly number[] }

export interface LapRule { arch: number; crest: number; lie: number; spread: number; cup: number; roll: number }

const SIZED = new WeakMap<object, readonly (readonly [number, number])[]>();
/** The real fir's outline table as the look word `size` has it; the table itself with the word off. */
function sized(table: readonly (readonly [number, number])[]): readonly (readonly [number, number])[] {
  if (!lookOn('size')) return table;
  const rule: SizeRule = lookSettings.fraser.limbForks.size;
  let made = SIZED.get(table);
  if (!made) {
    made = table.map(([at, out]) => [at, at <= rule.upTo ? out * rule.by : out] as const);
    SIZED.set(table, made);
  }
  return made;
}

/**
 * The numbers of a crown opened into tiers: see layers in SpeciesRule. `hold`, where given, eases in how far the
 * face is held back apart from the tiers themselves: nothing is held back on a limb whose lower end stands under
 * the first share of the tree's height, all of it from the second up. Under the first the tips still gather to
 * their lines, and the crown's reach there is as without tiers.
 */
export interface TierRule { share: number; apart: number; keep: number; back: number; from: number; full: number; flat: number; level: number; over: number; plate: number; reach: number; near: number; own: number; lie: number; loose: number; hold?: readonly number[] }

/**
 * The edges of a crown opened into tiers or fans. `over` is the lowest edge at or above a place (a place up to the
 * rule's `over` above an edge is on it), `near` the edge nearest a place in height; each with how far inside the
 * outline the edge stands there.
 */
interface Tiers {
  height: number;
  rule: TierRule;
  over(x: number, z: number, y: number): { line: number; inset: number };
  near(x: number, z: number, y: number): { line: number; inset: number };
}

/** Level tiers: lines `apart` one over the next, counted down from `top`. */
function levelTiers(rule: TierRule, top: number, height: number): Tiers {
  return {
    height,
    rule,
    over: (_x, _z, y) => ({ line: top + Math.ceil((y - top - rule.over) / rule.apart) * rule.apart, inset: 0 }),
    near: (_x, _z, y) => ({ line: top + Math.round((y - top) / rule.apart) * rule.apart, inset: 0 }),
  };
}

/** Rows of fans: see boughs in SpeciesRule. Every number of a fan comes from the tree's own stream, so the same tree has the same fans. */
function fanTiers(rule: NonNullable<NonNullable<SpeciesRule['forks']>['boughs']>, top: number, height: number, outline: (y: number) => number, rng: Rng): Tiers {
  const first = -Math.ceil((height - top) / rule.apart) - 1;
  const last = Math.ceil(top / rule.apart) + 1;
  // The rise and fall of the rows: slow waves round the tree, each drifting with the height.
  const waves = rule.waves.map(([round, share]) => ({ round: round!, size: rule.wave * share!, climb: (rng.range(0, 1) < 0.5 ? -1 : 1) * ((Math.PI * 2) / rng.range(rule.drift[0]!, rule.drift[1]!)), phase: rng.range(0, Math.PI * 2) }));
  const waveAt = (angle: number, y: number): number => waves.reduce((sum, w) => sum + w.size * exact.sin(w.round * angle + w.climb * y + w.phase), 0);
  const rows: { base: number; fans: number; phase: number; stray: number[]; lean: number[]; proud: number[] }[] = [];
  for (let j = first; j <= last; j += 1) {
    const base = top - j * rule.apart;
    const fans = Math.max(3, Math.round((2 * Math.PI * outline(Math.min(Math.max(base, 0), height))) / rule.fan));
    const phase = j * GOLDEN + rng.range(0, Math.PI * 2);
    const stray: number[] = [];
    const lean: number[] = [];
    const proud: number[] = [];
    for (let b = 0; b < fans; b += 1) {
      stray.push(rule.stray * rule.apart * rng.range(-1, 1));
      lean.push(rule.lean * rule.apart * rng.range(-1, 1));
      proud.push(rng.range(rule.proud[0]!, rule.proud[1]!));
    }
    rows.push({ base, fans, phase, stray, lean, proud });
  }
  // The edge of each row at a compass angle, and how far in it stands there.
  const edges = (x: number, z: number): { line: number; inset: number }[] => {
    const angle = exact.atan2(z, x);
    return rows.map((row) => {
      const turns = ((angle - row.phase) / (Math.PI * 2)) * row.fans;
      const fan = Math.floor(turns + 0.5);
      // -1 at one side of the fan, 0 at its middle, 1 at the other side.
      const u = 2 * (turns - fan);
      const b = ((fan % row.fans) + row.fans) % row.fans;
      const side = Math.min(1, Math.max(0, (Math.abs(u) - rule.edge) / Math.max(1 - rule.edge, 1e-6)));
      // A fan stands on the waves where its middle is, so two fans side by side stand a step apart.
      const middle = row.phase + (fan * Math.PI * 2) / row.fans;
      const line = row.base - waveAt(middle, row.base - waveAt(middle, row.base)) + row.stray[b]! + row.lean[b]! * u - rule.sag * rule.apart * u * u;
      return { line, inset: rule.notch * side * side * (3 - 2 * side) - row.proud[b]! * outline(Math.min(Math.max(line, 0), height)) };
    });
  };
  return {
    height,
    rule,
    over: (x, z, y) => {
      let best = { line: Infinity, inset: 0 };
      for (const e of edges(x, z)) if (e.line >= y - rule.over && e.line < best.line) best = e;
      return best.line < Infinity ? best : { line: y, inset: 0 };
    },
    near: (x, z, y) => {
      let best = { line: Infinity, inset: 0 };
      for (const e of edges(x, z)) if (Math.abs(e.line - y) < Math.abs(best.line - y)) best = e;
      return best.line < Infinity ? best : { line: y, inset: 0 };
    },
  };
}

/** The choice of hang points by the free air before a ball: see hangPick in the look settings. */
export interface HangPick {
  on: boolean;
  under: number;
  end: number;
  drop: number;
  out: number;
  rungs: readonly number[];
  widths: readonly number[];
  judge: number;
  /**
   * The second list (hangsInner): a place further in along a shoot, `at` of its length from its base, under the
   * shoots of `least` metres and longer. Without it the tree keeps no second list.
   */
  inner?: { at: number; least: number };
}

export const SPECIES_RULES: Readonly<Record<string, SpeciesRule>> = {
  // Dense and classic: even tiers, full skirt.
  fraser: { across: [0.64, 0.328], tiers: 13, perTier: [7, 5], lift: [-6, 56], taper: 1, skirt: 0.13, leader: 0.07, jitter: 0.5, sag: 0.05, upturn: 0.07, sides: 14, twigGap: 0.036, twigLen: 0.085 },
  // Open tiers with clear gaps, stiff branches.
  noble: { across: [0.68, 0.328], tiers: 10, perTier: [7, 5], lift: [0, 50], taper: 0.95, skirt: 0.14, leader: 0.1, jitter: 0.35, sag: 0.02, upturn: 0.05, sides: 16, twigGap: 0.045, twigLen: 0.11 },
  // Full and conical.
  spruce: { across: [0.66, 0.328], tiers: 12, perTier: [7, 5], lift: [-10, 52], taper: 0.85, skirt: 0.12, leader: 0.08, jitter: 0.45, sag: 0.06, upturn: 0.05, sides: 14, twigGap: 0.04, twigLen: 0.09 },
  // A pole with straight wire branches at a fixed upward angle, each ending in a pom-pom.
  aluminum: { across: [0.66, 0.328], tiers: 16, perTier: [10, 5], lift: [34, 40], taper: 1, skirt: 0.2, leader: 0.05, jitter: 0.05, sag: 0, upturn: 0, sides: 0, twigGap: 0.03, twigLen: 0.055 },
};

/** Floats per record in each list of a grown tree. */
/** True when the real Fraser fir's limbs fork at their nodes over the whole tree (the look settings say so). */
export const fraserForks = (): boolean => lookSettings.fraser.forked;

export const LIMB_FLOATS = 8; // start x y z, end x y z, radius at start, radius at end
export const TWIG_FLOATS = 7; // base x y z, direction x y z (unit length), length
export const HANG_FLOATS = 4; // x y z, clear radius
/** Numbers a hang point in a tree's hangBefore: for each of the three sizes of a ball the shoots before it, then 1 where wood stands there. */
export const HANG_BEFORE_FLOATS = 6;

export interface GrownTree {
  species: string;
  heightFt: number;
  /** Floor to the tip of the leader. */
  height: number;
  /** Half the width across the lowest tier. */
  reach: number;
  /** Heights of the lowest and highest whorl. */
  lowest: number;
  highest: number;
  /** Trunk and branch segments, thick end first. The trunk is the first one. */
  limbs: Float32Array;
  twigs: Float32Array;
  /** Which main limb each twig grew on, counted from the foot of the tree. Not part of the tree's bytes. */
  twigLimb: Uint16Array;
  /** Hang points, from the bottom of the tree to the top. An ornament's `at` is a place in this list. */
  hangs: Float32Array;
  /**
   * What stands before a ball hung at each hang point (HANG_BEFORE_FLOATS numbers a point, in the order of `hangs`):
   * for a Small, a Medium and a Large ball in turn, how many shoots with their needles stand before the ball over
   * its whole width on the level line straight out from the trunk (255 at most), then 1 where wood stands there.
   * Only a tree whose hang points are chosen by it has it. Not part of the tree's bytes.
   */
  hangBefore?: Uint8Array;
  /**
   * A second list of hang places, beside `hangs` and no part of it (HANG_FLOATS numbers a place, as there): each
   * hangs under a shoot further in along it (hangPick.inner: the share of the shoot's length, and the least length
   * of a shoot that has one), where the crown's own rule offers a place, and where no shoot's stem and no limb
   * goes through a Medium ball hung there. A film's lens set across the shoot sees the hook on bare wood.
   * The order: the fewest shoots before a Medium ball first, then the shoot nearest level, then the shoot's place
   * in the twig list. The least gap (HANG_MIN_GAP) is kept among this list's own places, the first in that order
   * staying; the fourth number is half the way to the nearest place of this list (0.12 at most).
   * THE GAP ACROSS THE TWO LISTS IS NOT THIS LIST'S TO KEEP: a place here may stand nearer a place of `hangs`
   * than the least gap, and whoever hangs from both lists keeps it. No rule takes from this list, and no
   * ornament's `at` is a place in it. Only a tree whose hang points are chosen by the free air before a ball
   * has it. Not part of the tree's bytes.
   */
  hangsInner?: Float32Array;
  /** What stands before a ball at each place of hangsInner, as hangBefore tells it for `hangs` (HANG_BEFORE_FLOATS numbers a place). */
  hangInnerBefore?: Uint8Array;
  /** The shoot each place of hangsInner hangs under: its place in the twig list (TWIG_FLOATS numbers a shoot in `twigs`: its base, its direction, its length). */
  hangInnerShoot?: Uint32Array;
  limbCount: number;
  twigCount: number;
  hangCount: number;
  /** True while the numbers behind this tree are stand-ins. */
  standIn: boolean;
}

/** No two hang points are closer than this, so two small ornaments side by side never touch. */
export const HANG_MIN_GAP = 0.085;
/** A hang point sits this far under its twig, where the hook closes. */
export const HANG_DROP = 0.012;
const FEET = 0.3048;
const TALL = 7.5 * FEET;
const RAD = Math.PI / 180;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The lowest branches hang this far below the lowest whorl at most. */
export const SKIRT_DROP = 0.1;

/** A value read off pairs of a place and a value, straight between neighbours and level past either end. */
function readOff(pairs: readonly (readonly [number, number])[], at: number): number {
  let value = pairs[0]![1];
  for (let i = 1; i < pairs.length; i += 1) {
    const a = pairs[i - 1]!;
    const b = pairs[i]!;
    if (at >= a[0]) value = at >= b[0] ? b[1] : lerp(a[1], b[1], (at - a[0]) / (b[0] - a[0]));
  }
  return value;
}

/** How far the outline of a tree reaches from the trunk at a height, in metres. 0 above the tip and below the skirt. */
export function reachAt(tree: Pick<GrownTree, 'species' | 'height' | 'reach' | 'lowest'>, y: number): number {
  const rule = SPECIES_RULES[tree.species] ?? SPECIES_RULES.fraser!;
  if (y < tree.lowest - SKIRT_DROP || y > tree.height) return 0;
  // The real Fraser fir has an outline of its own, read off the approved picture of the tree.
  const own: SpeciesRule['outlineBy'] = tree.species === 'fraser' && lookSettings.fraser.real ? (lookSettings.fraser.growth as SpeciesRule).outlineBy : undefined;
  if (own) return readOff(sized(own), y / tree.height) * tree.height;
  const t = Math.max(0, (y - tree.lowest) / (tree.height - tree.lowest));
  return tree.reach * exact.pow(1 - t, rule.taper);
}

class Lists {
  readonly limbs: number[] = [];
  readonly twigs: number[] = [];
  /** Which main limb each twig grew on, counted from the foot of the tree; the leader's twigs take the last one. */
  readonly twigLimb: number[] = [];
  limbNow = 0;
  /** Hang point candidates: x, y, z. */
  readonly hooks: number[] = [];
  /** More candidates, under the middle of each twig: x, y, z. Offered only by a rule that asks for them. */
  readonly twigHooks: number[] = [];

  limb(a: readonly number[], b: readonly number[], ra: number, rb: number): void {
    this.limbs.push(a[0]!, a[1]!, a[2]!, b[0]!, b[1]!, b[2]!, ra, rb);
  }

  twig(base: readonly number[], dir: readonly number[], length: number): void {
    const n = exact.hypot(dir[0]!, dir[1]!, dir[2]!) || 1;
    this.twigs.push(base[0]!, base[1]!, base[2]!, dir[0]! / n, dir[1]! / n, dir[2]! / n, length);
    this.twigLimb.push(this.limbNow);
  }

  hook(p: readonly number[]): void {
    this.hooks.push(p[0]!, p[1]! - HANG_DROP, p[2]!);
  }
}

type Vec = [number, number, number];
const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a: Vec): Vec => {
  const n = exact.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};

/**
 * A point on a branch that leaves `from` toward the compass direction `out` (level, unit length).
 * `s` runs from 0 at the trunk to 1 at the tip. The branch sags in the middle and turns up at its tip.
 */
function onBranch(from: Vec, out: Vec, reach: number, rise: number, sag: number, upturn: number, s: number): Vec {
  const y = rise * s - sag * reach * 4 * s * (1 - s) + upturn * reach * s * s * s;
  return [from[0] + out[0] * reach * s, from[1] + y, from[2] + out[2] * reach * s];
}

/**
 * A limb that forks at the year's nodes. Its own axis follows the limb's line from node to node; at each node two
 * side shoots leave in the limb's flat plane, and each of them forks in its turn while its shoots stay long enough.
 */
function growForked(lists: Lists, rng: Rng, rule: SpeciesRule, forks: NonNullable<SpeciesRule['forks']>, at: (s: number) => Vec, length: number, thick: number, age = Infinity, lowY = -Infinity, bare = 0, within?: (y: number) => number, tiers?: Tiers, clear = 0, nearY = -Infinity): void {
  // A limb is as many years long as its length asks, and never older than the whorl it grew in: the top whorl is
  // one year's shoots, the next has forked once, the next twice, and so down into the crown.
  const years = Math.max(1, Math.min(age, Math.max(forks.years[0]!, Math.min(forks.years[1]!, Math.round(length / forks.year)))));
  const places = rule.hangAlong ?? 1;
  // One year's growth: a straight shoot with its needles, and something can hang under it.
  // Older growth has shed its needles and is bare wood, as inside a fir's crown.
  const shoot = (a: Vec, b: Vec, wood: number, age: number): void => {
    const d = sub(b, a);
    if (wood > 0) lists.limb(a, b, wood, wood * 0.8);
    if (age > forks.green) return;
    // A shoot longer than shootMost is drawn as shoots of about a twig's length end to end, so a long young shoot
    // of the top is as thickly needled as a short one and not a thin wand.
    const whole = exact.hypot(d[0], d[1], d[2]);
    const pieces = forks.shootMost && whole > forks.shootMost ? Math.max(1, Math.round(whole / rule.twigLen)) : 1;
    for (let p = 0; p < pieces; p += 1) lists.twig([lerp(a[0], b[0], p / pieces), lerp(a[1], b[1], p / pieces), lerp(a[2], b[2], p / pieces)], d, whole / pieces);
    for (let h = 0; h < places; h += 1) {
      // Under a shoot with no wood of its own a thing hangs nearer the node, where the limb is.
      const length = exact.hypot(d[0], d[1], d[2]);
      const w = wood > 0 ? (h + 0.5) / places : Math.min(((h + 0.5) / places) * 0.7, 0.05 / Math.max(length, 0.05));
      lists.twigHooks.push(lerp(a[0], b[0], w), lerp(a[1], b[1], w) - HANG_DROP, lerp(a[2], b[2], w));
    }
  };
  // Only the youngest shoot turns up, at the tip; older growth keeps the slope of the limb it left.
  const turnedUp = (d: Vec, left: number): Vec => (left > 0 ? d : unit([d[0], d[1] + forks.up, d[2]]));
  // The flat of a limb is turned a little about the limb, each limb by its own share, so no two fans lie in one plane.
  const rolled = forks.roll * rule.jitter * rng.range(-1, 1) * RAD;
  // Each limb of a whorl ends a little higher or lower than the next, so a whorl is not a level ring.
  let tilt = forks.tilt * rule.jitter * rng.range(-1, 1) * length;
  // In a crown of tiers a limb whose tip would end near a tier's line ends on it, on the outline there, its flat
  // nearer level. Every other limb ends short of the outline at the line over its tip, and no side shoot of any
  // limb ends farther out than the outline at the line over it: under the tips of a tier there is air down to the
  // next tier's.
  let short = 1;
  let flat = 1;
  // How much of a limb on a line runs level out to its tip: it rises near the trunk and lies along its line.
  let level = 0;
  // Whether the limb ends on a line.
  let lined = false;
  const L = tiers?.rule;
  const layered = L !== undefined && tiers !== undefined && within !== undefined && L.share > 0;
  const wholeAt = (y: number): number => (layered ? L.share * Math.min(1, Math.max(0, (y / tiers.height - L.from) / Math.max(L.full - L.from, 1e-6))) : 0);
  // How far out a shoot may end at a place: to the outline at the line over it (less what the line stands in
  // there) where it ends in the line's own plate, and `back` short of the outline under the plate, down to the
  // next line's plate.
  const heldAt = (y: number): number => (layered && L.hold ? Math.min(1, Math.max(0, (y / tiers.height - L.hold[0]!) / Math.max(L.hold[1]! - L.hold[0]!, 1e-6))) : 1);
  const faceAt = (x: number, y: number, z: number, held: number): number => {
    if (!layered) return Infinity;
    const { line, inset } = tiers.over(x, z, y);
    const edge = within(line);
    return line - y <= L.plate ? edge - inset * held : Math.max(lerp(within(y), lerp(edge, within(y), L.own) - L.back, held), edge * 0.4);
  };
  // A limb tilted down falls only as far as leaves all of it over the crown's lower edge: it stays one straight
  // fall to its tip and does not run level along the edge. The share of the tilt it keeps. This mend is of the
  // boughs' work and stands behind their word: with the word off a limb falls as it did, held at the edge, so the
  // fir is the one every hang point, strand and film frame of the page was fitted to.
  const mended = lookOn('boughs');
  const fallOf = (tilt: number): number => {
    let share = 1;
    if (!mended || tilt >= 0 || lowY === -Infinity) return share;
    for (let i = 1; i <= 8; i += 1) {
      const y = at(i / 8)[1];
      if (y > lowY) share = Math.min(share, (y - lowY) / ((-tilt * i) / 8));
    }
    return share;
  };
  if (layered) {
    const end = at(1);
    const ends = tilt < 0 ? Math.min(end[1], Math.max(end[1] + tilt * fallOf(tilt), lowY)) : end[1] + tilt;
    // A limb counts by its foot where that is the lower end: a limb that leaves the trunk under the tiers is left
    // whole as it was, so the crown under them is not moved.
    const whole = wholeAt(Math.min(ends, at(0)[1]));
    const held = heldAt(Math.min(ends, at(0)[1]));
    if (whole > 0) {
      // How far over the nearest line the tip would end.
      const nearest = tiers.near(end[0], end[2], ends);
      const off = ends - nearest.line;
      const far = Math.max(exact.hypot(end[0], end[2]), 1e-6);
      if (Math.abs(off) <= (L.keep * L.apart) / 2) {
        // It keeps `loose` of how far it stood off the line, so a tier's edge is not ruled.
        tilt -= off * (1 - L.loose) * whole;
        flat = lerp(1, L.flat, whole);
        level = L.level * whole;
        lined = true;
        short = lerp(1, (within(ends - off * (1 - L.loose)) - nearest.inset * held) / far, whole);
      } else {
        short = lerp(1, Math.min(1, Math.max(0.3, (within(tiers.over(end[0], end[2], ends).line) - L.back) / far)), whole * held);
      }
    }
  }
  const roll = rolled * flat;
  const rollC = exact.cos(roll);
  const rollS = exact.sin(roll);
  // The two side shoots at a node, left and right of the shoot that ends there, in the flat of the limb.
  const sides = (b: Vec, dir: Vec, len: number, left: number): void => {
    const level = unit([-dir[2], 0, dir[0]]);
    const over = unit([-dir[0] * dir[1], dir[0] * dir[0] + dir[2] * dir[2], -dir[2] * dir[1]]);
    const flat: Vec = [level[0] * rollC + over[0] * rollS, over[1] * rollS, level[2] * rollC + over[2] * rollS];
    for (const hand of [1, -1]) {
      const angle = (forks.angle + rule.jitter * rng.range(-forks.sway, forks.sway)) * RAD;
      const c = exact.cos(angle);
      const s = exact.sin(angle) * hand;
      // A side shoot leaves a little above or below the flat of its limb, so a limb is not a plate.
      const off = forks.spread * rule.jitter * rng.range(-1, 1);
      grow(b, turnedUp(unit([dir[0] * c + flat[0] * s, dir[1] + flat[1] * s + off + forks.cup, dir[2] * c + flat[2] * s]), left), len * forks.side * (1 + rule.jitter * rng.range(-0.15, 0.15)), left);
    }
  };
  // How many shoots this limb has grown off its nodes.
  let grown = 0;
  // A shoot off a node, and what grew from its own tip in the years after.
  const grow = (a: Vec, aim: Vec, len: number, left: number): void => {
    let dir = aim;
    // The youngest shoot that leaves a line's limb in the line's plate lies in the plate: it turns up no farther
    // than the plate is thick, so the tier's edge is a ring of tips.
    if (layered && lined && left === 0 && L.lie > 0) {
      const line = tiers.over(a[0], a[2], a[1]).line;
      const top = line + L.over * L.lie;
      if (line - a[1] <= L.plate + L.over && a[1] + dir[1] * len > top) {
        const dy = Math.max(0, (top - a[1]) / len);
        const run = Math.sqrt(Math.max(1 - dy * dy, 0.05)) / Math.max(exact.hypot(dir[0], dir[2]), 1e-6);
        dir = [dir[0] * run, dy, dir[2] * run];
      }
    }
    let end = add(a, dir, len);
    // In a crown of tiers no shoot ends farther out than the outline at the line over it: it is as much shorter.
    if (layered) {
      const whole = wholeAt(Math.min(a[1], end[1]));
      if (whole > 0) {
        const held = heldAt(Math.min(a[1], end[1]));
        let fit = 1;
        for (let pass = 0; pass < 10 && exact.hypot(a[0] + dir[0] * len * fit, a[2] + dir[2] * len * fit) > faceAt(a[0] + dir[0] * len * fit, a[1] + dir[1] * len * fit, a[2] + dir[2] * len * fit, held); pass += 1) fit -= 0.1;
        // The youngest shoot of a line's plate that ends near the line's rim grows on to it: a tier's edge is its tips.
        if (fit === 1 && left === 0) {
          for (let pass = 0; pass < 10 && fit + 0.1 <= L.reach + 1e-9; pass += 1) {
            const y = a[1] + dir[1] * len * (fit + 0.1);
            const [x, z] = [a[0] + dir[0] * len * (fit + 0.1), a[2] + dir[2] * len * (fit + 0.1)];
            const far = exact.hypot(x, z);
            const { line, inset } = tiers.over(x, z, y);
            if (line - y > L.plate || far > within(line) - inset * held || far < L.near * within(line)) break;
            fit += 0.1;
          }
        }
        fit = lerp(1, fit, whole);
        // A shoot left too short to be one is not grown.
        if (len * fit < forks.least * 0.5) return;
        end = add(a, dir, len * fit);
      }
    }
    // No shoot of a rolled limb ends below the crown's lower edge: it runs level there.
    let b: Vec = end[1] < lowY && a[1] >= lowY ? [end[0], lowY, end[2]] : end;
    // Near the trunk no shoot ends lower than the lowest that ends there without the look word `size`.
    if (b[1] < nearY && exact.hypot(b[0], b[2]) < clear) b = [b[0], nearY, b[2]];
    shoot(a, b, left > 0 ? thick * 0.3 : 0, left);
    grown += 1;
    if (left <= 0 || len * forks.side < forks.least) return;
    const place = lists.hooks.length;
    const before = grown;
    lists.hook(b);
    grow(b, turnedUp(dir, left - 1), len * forks.lead, left - 1);
    sides(b, dir, len, left - 1);
    // Where a crown of tiers let no shoot grow on from here the shoot's end is a free end: the place stands in
    // along the shoot by the rule's least, as at a limb's tip.
    if (layered && grown === before && rule.pick?.on) {
      const length = exact.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const back = Math.min(rule.pick.end, length);
      for (let i = 0; i < 3; i += 1) lists.hooks[place + i] = lists.hooks[place + i]! + ((a[i]! - b[i]!) / Math.max(length, 1e-9)) * back;
    }
  };
  // A limb tilted up ends where the crown is narrower than where it was measured to end: it is drawn in by as much
  // as the outline narrows between the two heights, so no long limb of the wide part stands out over the part above it.
  const tip = at(1);
  const room = within && forks.drawIn && tilt > 0 ? lerp(1, Math.min(1, within(tip[1] + tilt) / Math.max(within(tip[1]), 1e-6)), forks.drawIn) : 1;
  const foot = at(0);
  const fall = fallOf(tilt);
  // The look word `lap`: the limb arches between its foot and its tip, so its outer part runs out lower.
  const arch = forks.lapped ? forks.lapped.arch * length : 0;
  const crest = forks.lapped ? forks.lapped.crest : 1;
  const on = (w: number): Vec => {
    const p = at(w);
    // No limb is tilted below the crown's lower edge.
    const y = (tilt < 0 ? Math.min(p[1], Math.max(p[1] + tilt * w * fall, lowY)) : p[1] + tilt * w) + (arch > 0 ? arch * exact.sin(Math.PI * exact.pow(w, crest)) : 0);
    // A rising limb on a tier's line climbs early and lies along the line to its tip.
    const rise = tip[1] + tilt - foot[1];
    return [p[0] * room * short, level > 0 && rise > 0 ? lerp(y, foot[1] + rise * (1 - (1 - w) * (1 - w)), level) : y, p[2] * room * short];
  };
  for (let j = 0; j < years; j += 1) {
    const a = on(j / years);
    const b = on((j + 1) / years);
    // Near the trunk a limb of the upper crown is bare wood with no side shoots: the trunk shows between the limbs.
    // The youngest year of a limb always keeps its needles.
    const inner = j + 1 < years && (j + 1) / years <= bare;
    shoot(a, b, lerp(thick, thick * 0.3, j / years) * (years === 1 ? (forks.youngThick ?? 1) : 1), inner ? Infinity : years - 1 - j);
    // The limb's own tip is a free end: a place there stands in along the last shoot by the rule's least, so that a
    // hook's curl has shoot to close over.
    const back = j + 1 === years && rule.pick?.on ? Math.min(rule.pick.end, exact.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])) : 0;
    lists.hook(back > 0 ? add(b, unit(sub(a, b)), back) : b);
    // A side shoot goes on growing for as many years as its node is old, up to the rule's most.
    if (j + 1 < years && !inner) sides(b, unit(sub(b, a)), length / years, Math.min(forks.deep, years - j - 2));
  }
}

function growBranch(
  lists: Lists,
  rng: Rng,
  rule: SpeciesRule,
  from: Vec,
  out: Vec,
  reach: number,
  rise: number,
  thick: number,
  depth: 0 | 1,
  shoot = false,
  drop = 0,
  age = Infinity,
  lowY = -Infinity,
  bare = 0,
  within?: (y: number) => number,
  tiers?: Tiers,
  tipDown = 0,
  tipEdge = -Infinity,
  clear = 0,
  nearY = -Infinity,
): void {
  const straight = rule.sides === 0;
  const sag = depth === 0 ? rule.sag : rule.sag * 0.5;
  const upturn = depth === 0 ? rule.upturn : rule.upturn * 0.5;
  // With a lower edge of its own to fall to, a limb's tip comes down by a share of the way to it.
  const tipFar = exact.hypot(from[0] + out[0] * reach, from[2] + out[2] * reach);
  const tipFall = tipDown > 0 && tipFar > clear ? tipDown * Math.max(0, onBranch(from, out, reach, rise, sag, upturn, 1)[1] - drop - tipEdge) : 0;
  // A limb that bends under its weight bows more the further out it is: `drop` is how far its tip ends below a straight limb's.
  const at = (s: number): Vec => {
    const p = onBranch(from, out, reach, rise, sag, upturn, s);
    if (drop !== 0) p[1] -= drop * exact.pow(s, 1.5);
    // A tip that comes lower falls from `clear` metres off the trunk's line outward: gently at first, most in
    // the middle of that stretch, and the limb runs out at its tip as it left the trunk, so its tip is not bent down.
    if (tipFall > 0) {
      const far = exact.hypot(p[0], p[2]);
      if (far > clear) {
        const u = Math.min(1, (far - clear) / (tipFar - clear));
        p[1] -= tipFall * u * u * (3 - 2 * u);
      }
    }
    return p;
  };
  const length = exact.hypot(reach, rise);
  if (depth === 0) lists.limbNow += 1;
  if (depth === 0 && rule.forks && !shoot) {
    growForked(lists, rng, rule, rule.forks, at, length, thick, age, lowY, bare, within, tiers, clear, nearY);
    return;
  }
  const parts = straight ? 1 : depth === 0 ? (rule.parts ?? 4) : rule.parts ? 3 : 2;
  for (let i = 0; i < parts; i += 1) {
    const s0 = i / parts;
    const s1 = (i + 1) / parts;
    lists.limb(at(s0), at(s1), lerp(thick, thick * 0.25, s0), lerp(thick, thick * 0.25, s1));
  }
  // The level direction across the branch: side branches and twigs lie in a flat spray, as on a fir.
  const across: Vec = [-out[2], 0, out[0]];
  const tangentAt = (s: number): Vec => unit(sub(at(Math.min(1, s + 0.02)), at(Math.max(0, s - 0.02))));

  // Side branches, left and right in turn, shorter toward the tip.
  if (depth === 0 && rule.sides > 0) {
    const count = Math.max(0, Math.round(rule.sides * length * 0.7 * (shoot ? (rule.shootSides ?? 1) : 1)));
    for (let i = 0; i < count; i += 1) {
      const s = lerp(0.22, 0.92, (i + 0.5) / count);
      const side = i % 2 === 0 ? 1 : -1;
      const angle = (48 + rule.jitter * rng.range(-12, 12)) * RAD;
      const t = tangentAt(s);
      const level = unit([t[0] * exact.cos(angle) + across[0] * side * exact.sin(angle), 0, t[2] * exact.cos(angle) + across[2] * side * exact.sin(angle)]);
      const sideReach = Math.max(0.07, (1 - s) * length * 0.55 + 0.05) * (1 + rule.jitter * rng.range(-0.2, 0.2));
      growBranch(lists, rng, rule, at(s), level, sideReach, t[1] * sideReach * 0.6, thick * 0.45, 1, shoot, drop * 0.5 * (sideReach / Math.max(reach, 0.05)));
    }
  }

  // Twigs along the branch, left and right in turn, leaning forward and a little up.
  const first = depth === 0 ? 0.3 : 0.25;
  const twigs = Math.max(1, Math.floor((length * (1 - first)) / (rule.twigGap * (shoot ? (rule.shootGap ?? 1) : 1))));
  // A long shoot carries its needles along its own length: twigs laid end to end from near its foot to its tip.
  if (shoot) {
    const along = Math.max(1, Math.round((length * 0.85) / rule.twigLen));
    for (let i = 0; i < along; i += 1) {
      const s0 = lerp(rule.shootFrom ?? 0.15, 1, i / along);
      const s1 = lerp(rule.shootFrom ?? 0.15, 1, (i + 1) / along);
      const a = at(s0);
      const b = at(s1);
      lists.twig(a, unit(sub(b, a)), exact.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
      // Something can hang under each stretch of a long shoot: under its middle, or at a few places along it.
      const places = rule.hangAlong ?? 1;
      for (let h = 0; h < places; h += 1) {
        const w = (h + 0.5) / places;
        lists.twigHooks.push(lerp(a[0], b[0], w), lerp(a[1], b[1], w) - HANG_DROP, lerp(a[2], b[2], w));
      }
    }
  }
  const feet: number[] = [];
  // A side shoot of a long shoot is one shoot alone.
  for (let i = 0; i < (shoot && depth === 1 ? 0 : twigs); i += 1) {
    const s = lerp(first, 0.97, (i + 0.5) / twigs);
    feet.push(s);
    const side = i % 2 === 0 ? 1 : -1;
    const t = tangentAt(s);
    const lean = straight ? 70 * RAD : (55 + rule.jitter * rng.range(-10, 10)) * RAD;
    const dir: Vec = [t[0] * exact.cos(lean) + across[0] * side * exact.sin(lean), t[1] * exact.cos(lean) + (straight ? rng.range(-0.6, 0.6) : (rule.twigUp ?? 0.22)), t[2] * exact.cos(lean) + across[2] * side * exact.sin(lean)];
    lists.twig(at(s), dir, rule.twigLen * (1 + rule.jitter * rng.range(-0.25, 0.25)));
    const q = lists.twigs.length - TWIG_FLOATS;
    const half = lists.twigs[q + 6]! / 2;
    lists.twigHooks.push(lists.twigs[q]! + lists.twigs[q + 3]! * half, lists.twigs[q + 1]! + lists.twigs[q + 4]! * half - HANG_DROP, lists.twigs[q + 2]! + lists.twigs[q + 5]! * half);
  }
  // The twig at the tip carries the branch on.
  lists.twig(at(1), tangentAt(1), rule.twigLen);
  // On a real tree something can hang under the middle of that last twig too, out where the crown ends.
  if (rule.hangOnTwigs && !straight) {
    const end = at(1);
    const on = tangentAt(1);
    lists.twigHooks.push(end[0] + on[0] * rule.twigLen * 0.55, end[1] + on[1] * rule.twigLen * 0.55 - HANG_DROP, end[2] + on[2] * rule.twigLen * 0.55);
  }

  // Where a person would hang something: under the branch near its end, and along a long main branch.
  // A real tree offers more places along its limbs and one row deeper in.
  const spots = rule.hangOnTwigs ? (depth === 0 ? [0.3, 0.41, 0.52, 0.63, 0.74, 0.85, 0.95] : length >= 0.12 ? [0.35, 0.65, 0.92] : [0.6, 0.92]) : depth === 0 ? [0.34, 0.5, 0.64, 0.78, 0.94] : length >= 0.12 ? [0.55, 0.9] : [0.9];
  // With a real tree's growth a place on a limb is where a twig leaves it, so the hook closes under needles.
  const under = (s: number): number => (rule.hangOnTwigs && !shoot && feet.length > 0 ? feet.reduce((best, f) => (Math.abs(f - s) < Math.abs(best - s) ? f : best), feet[0]!) : s);
  for (const s of spots) if (length * s > 0.06) lists.hook(at(under(s)));
}

/** Thins hang point candidates so none is closer than the gap to one kept before it, and adds each one's clear radius. */
function spaceOut(hooks: readonly number[], gap: number): Float32Array {
  const cell = gap;
  const grid = new Map<string, number[]>();
  const key = (x: number, y: number, z: number): string => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  const kept: number[] = [];
  for (let i = 0; i < hooks.length; i += 3) {
    const x = hooks[i]!;
    const y = hooks[i + 1]!;
    const z = hooks[i + 2]!;
    let free = true;
    for (let dx = -1; dx <= 1 && free; dx += 1)
      for (let dy = -1; dy <= 1 && free; dy += 1)
        for (let dz = -1; dz <= 1 && free; dz += 1) {
          const near = grid.get(key(x + dx * cell, y + dy * cell, z + dz * cell));
          if (!near) continue;
          for (const k of near) {
            if (exact.hypot(kept[k]! - x, kept[k + 1]! - y, kept[k + 2]! - z) < gap) {
              free = false;
              break;
            }
          }
        }
    if (!free) continue;
    const id = key(x, y, z);
    const list = grid.get(id);
    if (list) list.push(kept.length);
    else grid.set(id, [kept.length]);
    kept.push(x, y, z);
  }
  // Bottom of the tree first, then round the trunk, so a number near another is a place near it.
  const order = Array.from({ length: kept.length / 3 }, (_, i) => i * 3);
  const band = 0.12;
  order.sort((a, b) => {
    const ba = Math.floor(kept[a + 1]! / band);
    const bb = Math.floor(kept[b + 1]! / band);
    if (ba !== bb) return ba - bb;
    const aa = exact.atan2(kept[a + 2]!, kept[a]!);
    const ab = exact.atan2(kept[b + 2]!, kept[b]!);
    return aa !== ab ? aa - ab : a - b;
  });
  const out = new Float32Array(order.length * HANG_FLOATS);
  order.forEach((k, i) => {
    let nearest = Infinity;
    for (const j of order) {
      if (j === k) continue;
      const d = exact.hypot(kept[j]! - kept[k]!, kept[j + 1]! - kept[k + 1]!, kept[j + 2]! - kept[k + 2]!);
      if (d < nearest) nearest = d;
    }
    out.set([kept[k]!, kept[k + 1]!, kept[k + 2]!, Math.min(0.12, nearest / 2)], i * HANG_FLOATS);
  });
  return out;
}

/**
 * How many of the pieces stand before a ball hung at a hang point: the ball's middle hangs half its width and the
 * pick's drop under the point, and the line runs level, straight out from the trunk, from the ball's skin to the
 * pick's out, as wide as the ball. `pad` is the reach of a shoot's needles; the counting ends at `stop`.
 */
function shootsBefore(pieces: Pieces, x: number, y: number, z: number, width: number, pick: HangPick, pad: number, stop: number): number {
  const far = exact.hypot(x, z) || 1;
  const ox = x / far;
  const oz = z / far;
  const level = y - (width / 2 + pick.drop);
  return countCrossing(pieces, [x + ox * (width / 2), level, z + oz * (width / 2)], [x + ox * pick.out, level, z + oz * pick.out], width / 2, width / 2, pad, null, stop);
}

/** What stands before a ball of size `size` (0 Small, 1 Medium, 2 Large) hung at hang point `at`, where the tree keeps that mark. */
export function hangBeforeAt(tree: Pick<GrownTree, 'hangBefore' | 'hangCount'>, at: number, size: number): { shoots: number; wood: boolean } | null {
  if (!tree.hangBefore || !Number.isInteger(at) || at < 0 || at >= tree.hangCount || !Number.isInteger(size) || size < 0 || size >= HANG_BEFORE_FLOATS / 2) return null;
  const i = at * HANG_BEFORE_FLOATS + size * 2;
  return { shoots: tree.hangBefore[i]!, wood: tree.hangBefore[i + 1]! === 1 };
}

/**
 * Place `at` of a tree's second list of hang places (hangsInner): where it is, its clear radius among that list's
 * own, its shoot (the shoot's place in the twig list, its base, its direction and its length), and what stands
 * before a Small, a Medium and a Large ball hung there. Null where the tree keeps no such place.
 */
export function innerHangAt(
  tree: Pick<GrownTree, 'hangsInner' | 'hangInnerBefore' | 'hangInnerShoot' | 'twigs'>,
  at: number,
): { x: number; y: number; z: number; clear: number; shoot: number; base: [number, number, number]; way: [number, number, number]; length: number; before: { shoots: number; wood: boolean }[] } | null {
  if (!tree.hangsInner || !tree.hangInnerBefore || !tree.hangInnerShoot || !Number.isInteger(at) || at < 0 || at >= tree.hangInnerShoot.length) return null;
  const i = at * HANG_FLOATS;
  const shoot = tree.hangInnerShoot[at]!;
  const q = shoot * TWIG_FLOATS;
  const before: { shoots: number; wood: boolean }[] = [];
  for (let k = 0; k < HANG_BEFORE_FLOATS / 2; k += 1) before.push({ shoots: tree.hangInnerBefore[at * HANG_BEFORE_FLOATS + k * 2]!, wood: tree.hangInnerBefore[at * HANG_BEFORE_FLOATS + k * 2 + 1]! === 1 });
  return {
    x: tree.hangsInner[i]!,
    y: tree.hangsInner[i + 1]!,
    z: tree.hangsInner[i + 2]!,
    clear: tree.hangsInner[i + 3]!,
    shoot,
    base: [tree.twigs[q]!, tree.twigs[q + 1]!, tree.twigs[q + 2]!],
    way: [tree.twigs[q + 3]!, tree.twigs[q + 4]!, tree.twigs[q + 5]!],
    length: tree.twigs[q + 6]!,
    before,
  };
}

/** Grows the tree of a species and height. The same inputs always give the same tree. */
export function growTree(species: string, heightFt: number, seed: number, forked = fraserForks()): GrownTree {
  const known = species in SPECIES_RULES ? species : 'fraser';
  // The look switch chooses the Fraser fir's growth, here and nowhere else, so Node and the page grow the same tree.
  // A real Fraser fir's limbs fork at their nodes where that is asked for.
  const real: SpeciesRule = forked ? { ...lookSettings.fraser.growth, ...lookSettings.fraser.limbForks.over, between: lookSettings.fraser.limbForks.between, forks: lookSettings.fraser.limbForks, pick: lookSettings.fraser.hangPick } : lookSettings.fraser.growth;
  const plain: SpeciesRule = known === 'fraser' && lookSettings.fraser.real ? real : SPECIES_RULES[known]!;
  // The look word `lap`, on the boughs alone: the limbs arch, their sprays are flatter and the rows' rule is eased.
  const lap = plain.forks?.lap && plain.forks.boughs && known === 'fraser' && lookSettings.fraser.real && lookOn('boughs') && lookOn('lap') ? plain.forks.lap : undefined;
  const bent: SpeciesRule = lap && plain.forks?.boughs
    ? { ...plain, forks: { ...plain.forks, lapped: lap, spread: lap.spread, cup: lap.cup, roll: lap.roll, boughs: { ...plain.forks.boughs, lie: lap.lie } } }
    : plain;
  // The look word `whorl`, a trial: the shoots of the top stand in order (see TopOrder).
  const order = bent.forks?.topOrder && known === 'fraser' && lookSettings.fraser.real && lookOn('whorl') ? bent.forks.topOrder : undefined;
  // The look word `sprig`, a trial: the forked fir grows more, smaller shoots (lookSettings.fraser.sprigTrial).
  const rule: SpeciesRule = bent.forks && known === 'fraser' && lookSettings.fraser.real && lookOn('sprig') ? { ...bent, forks: { ...bent.forks, ...lookSettings.fraser.sprigTrial } } : bent;
  const whole = stream(seed, `tree:${known}:${heightFt}`);
  const height = heightFt * FEET;
  // The look word `size`: the real fir that forks grows broader and comes lower, and carries a reach of its own.
  const big: SizeRule | undefined = rule.forks?.size && known === 'fraser' && lookSettings.fraser.real && lookOn('size') ? rule.forks.size : undefined;
  const reach = big ? readOff(big.reach, heightFt) : (rule.across[0] + rule.across[1] * height) / 2;
  const lowest = rule.skirt * height;
  const highest = height * (1 - rule.leader);
  const tiers = Math.max(3, Math.round((rule.tiers * height) / TALL));
  const lists = new Lists();

  // The trunk: a pole from the floor to the tip.
  const trunk = known === 'aluminum' ? 0.016 : 0.045 * (height / TALL);
  // The leader of a forked tree is thin, and ends in a bud.
  lists.limb([0, 0, 0], [0, height, 0], trunk, trunk * (rule.forks ? rule.forks.leaderTip : 0.18));
  if (rule.forks) lists.limb([0, height - rule.forks.bud[0]!, 0], [0, height, 0], rule.forks.bud[1]!, rule.forks.bud[1]! * 0.5);

  // The outline while growing: a skirt that hangs straight down below the lowest whorl, never less than a hand's width.
  const widest = rule.widest;
  const outline = (y: number, whole = false): number => {
    if (rule.outlineBy) {
      // A limb ends inside the outline by what its twigs reach beyond its tip. A limb that forks ends in its own
      // last shoot, so it runs the whole way out.
      const out = readOff(big ? sized(rule.outlineBy) : rule.outlineBy, y / height) * height;
      const inside = rule.limbInside && !whole ? Math.min(rule.limbInside[0], rule.limbInside[1] * out) : 0;
      return Math.max(0.04, out - inside);
    }
    const t = Math.min(1, Math.max(0, (y - lowest) / (height - lowest)));
    const cone = Math.max(0.05, reach * exact.pow(1 - t, rule.taper));
    // Below its widest whorl a real tree draws in a little toward the foot.
    if (!widest) return cone;
    // A real tree is widest a little way up and draws in toward the foot below that.
    return t < widest[0] ? reach * lerp(widest[1], 1, t / widest[0]) : Math.max(0.05, reach * exact.pow((1 - t) / (1 - widest[0]), rule.taper));
  };
  // The lowest whorl leaves the trunk above the crown's lower edge when its limbs hang down to it.
  const rootLowest = (rule.rootFrom ?? rule.skirt) * height;
  const hang = rule.limbHang;
  const fall = hang ? Math.max(0, rootLowest - (rule.skirtEdge ?? rule.skirt) * height) : 0;
  const gap = (highest - rootLowest) / (tiers - 1);
  // The lines of a crown of tiers are counted down from the highest whorl. The look word `boughs` breaks them into fans.
  const fans = rule.forks?.boughs;
  const level = rule.forks?.layers;
  const lines: Tiers | undefined = fans && fans.share > 0 && lookOn('boughs')
    ? fanTiers(fans, highest, height, (at) => outline(at, true), stream(seed, `tree:${known}:${heightFt}:boughs`))
    : level && level.share > 0 ? levelTiers(level, highest, height) : undefined;
  for (let k = 0; k < tiers; k += 1) {
    // On a forked tree every whorl grows from its own stream, named by the tree's seed and the whorl's number,
    // so a change to the limbs of one whorl leaves the others as they were.
    const rng = rule.forks ? stream(seed, `tree:${known}:${heightFt}:whorl:${k}`) : whole;
    const t = k / (tiers - 1);
    const stray = rule.forks ? rule.forks.whorl : 0.15;
    const y = rootLowest + gap * k + (k > 0 && k < tiers - 1 ? rule.jitter * rng.range(-stray, stray) * gap : 0);
    // The lowest limbs of a forked tree are longer and slant down, most at the lowest whorl.
    const foot = rule.forks && t < rule.forks.foot.below ? 1 - t / rule.forks.foot.below : 0;
    const full = Math.round(lerp(rule.perTier[0], rule.perTier[1], t));
    const turn = k * GOLDEN + rule.jitter * rng.range(-0.2, 0.2);
    const level = lerp(rule.lift[0], rule.lift[1], exact.pow(t, rule.liftCurve ?? 1.3)) * RAD;
    const hangs = rule.droop && t < rule.droop[0] ? 1 - t / rule.droop[0] : 0;
    let lift = level;
    // How far this whorl stands in the upper crown: 0 below it, 1 where it is whole.
    const up = rule.forks?.upper;
    const upper = up ? Math.min(1, Math.max(0, (t - up.from) / Math.max(up.full - up.from, 1e-6))) : 0;
    // The upper crown keeps fewer limbs in a whorl, and never under three.
    const count = up && upper > 0 ? Math.max(3, Math.round(full * lerp(1, up.limbs, upper))) : full;
    // How much of the bend a limb of this whorl has: all of it at the foot, none from `below` up.
    const bend = hang && t < hang.below ? exact.pow(1 - t / hang.below, hang.power) : 0;
    let drop = 0;
    for (let b = 0; b < count; b += 1) {
      const angle = turn + (b / count) * Math.PI * 2 + rule.jitter * rng.range(-0.12, 0.12);
      const out: Vec = [exact.cos(angle), 0, exact.sin(angle)];
      // On a forked tree each limb of a whorl leaves the trunk a little above or below the whorl, by its own share
      // of the gap to the next: the limbs of one year do not end in one ring.
      const yl = rule.forks && k > 0 && k < tiers - 1 ? y + gap * rule.forks.whorlSpread * rng.range(-1, 1) : y;
      // A low limb hangs by its own share, so no two end at one height.
      if (rule.droop && hangs > 0) lift = level - rule.droop[1] * hangs * rng.range(0.45, 1) * RAD;
      // A limb of a forked tree leaves the trunk at its own angle, so a whorl is not a plate.
      // At the foot single limbs dip, each to its own depth: most a little, a few far, so the crown has no level lower edge.
      const dip = rule.forks ? exact.pow(rng.range(0, 1), rule.forks.foot.few) : 0;
      // No limb stands steeper than liftMost: none shoots up beside the leader.
      if (rule.forks) {
        const sway = rng.range(-1, 1);
        lift = Math.min(rule.forks.liftMost * RAD, level + (rule.forks.liftSway * lerp(1, rule.forks.foot.sway, foot) * sway - rule.forks.foot.down * foot * dip) * RAD);
        // In the upper crown every limb rises steeply, each at its own angle between the two the rule names.
        if (up && upper > 0) lift = lerp(lift, lerp(up.lift[0]!, up.lift[1]!, (sway + 1) / 2) * RAD, upper);
        // With the look word `whorl` a shoot of the top rises at its own angle between the two its place asks.
        if (order && yl > order.from * height) lift = lerp((k === tiers - 1 ? order.whorl : order.under)[0]!, (k === tiers - 1 ? order.whorl : order.under)[1]!, (sway + 1) / 2) * RAD;
      }
      const plainShoot = order !== undefined && yl > order.from * height;
      const lowY = rule.forks ? lerp((rule.skirtEdge ?? rule.skirt) * height, rule.forks.foot.edge * height, dip) : -Infinity;
      // The branch ends on the outline of the tree. Its tip is higher than its start by its rise, and the
      // outline is narrower up there, so the reach is found in a few passes.
      // A limb that bends ends where a straight one would, less its fall to the skirt's edge, and leaves the trunk steeper.
      const own = hang && bend > 0 ? 1 + hang.stray * rng.range(-1, 1) : 1;
      const sink = fall * bend * own;
      const whole = rule.forks !== undefined;
      let tipReach = outline(yl, whole);
      for (let pass = 0; pass < 3; pass += 1) tipReach = outline(yl + exact.tan(lift) * tipReach - sink, whole);
      if (rule.forks) tipReach *= (1 + rng.range(rule.forks.reach[0]!, rule.forks.reach[1]!)) * (1 + rule.forks.foot.longer * foot);
      else tipReach *= 1 + rule.jitter * (rule.reachJitter ? rng.range(rule.reachJitter[0], rule.reachJitter[1]) : rng.range(-0.12, 0.08));
      // The top whorl of a forked tree is a ring of long shoots that stand up round the leader, with air between them.
      if (rule.forks && k === tiers - 1) {
        if (!plainShoot) lift = Math.min(Math.max(lift, rule.forks.topWhorl.lift[0]! * RAD), rule.forks.topWhorl.lift[1]! * RAD);
        tipReach = Math.max(tipReach, (order ? order.long[0]! : rule.forks.topWhorl.shoot) * height * exact.cos(lift));
      }
      // A plain shoot of the top is no longer than the measure: the whorl's by its first number, the others by the second.
      if (order && plainShoot) tipReach = Math.min(tipReach, order.long[k === tiers - 1 ? 0 : 1]! * height * exact.cos(lift));
      if (rule.droop && hangs > 0) tipReach *= 1 - rule.droop[2] * hangs * rng.range(0, 1);
      // A hanging limb sweeps down to the skirt's edge and no lower, and its tip does not turn up again.
      if (rule.skirtEdge !== undefined && hangs > 0) lift = Math.max(lift, exact.atan2(rule.skirtEdge * height - y, tipReach));
      // A limb of a forked tree ends no lower than the crown's lower edge.
      if (rule.forks) lift = Math.max(lift, exact.atan2(lowY + sink - yl, tipReach));
      let rise = exact.tan(lift) * tipReach;
      drop = 0;
      if (hang && bend > 0) {
        const leave = lift + hang.leave * bend * own * RAD;
        drop = (exact.tan(leave) - exact.tan(lift)) * tipReach + sink;
        rise = exact.tan(leave) * tipReach;
      }
      const thick = lerp(0.011, 0.004, t) * (known === 'aluminum' ? 0.35 : 1);
      // A hanging limb's tip turns up only a little.
      const bentRule: SpeciesRule = rule.skirtEdge !== undefined && hangs > 0 ? { ...rule, upturn: rule.upturn * (1 - hangs) } : bend > 0 ? { ...rule, upturn: rule.upturn * (1 - 0.3 * bend) } : rule;
      // A plain shoot of the top keeps the angle it was given: it is not tilted further by a share of its own, it
      // does not sag, and it turns up toward its tip only as little as T1's do.
      const limbRule: SpeciesRule = plainShoot && order && bentRule.forks ? { ...bentRule, sag: 0, upturn: order.turn, forks: { ...bentRule.forks, tilt: 0 } } : bentRule;
      // With the look word `size` the limb has a lower edge of its own further down, and its tip falls toward it.
      const edgeY = big && rule.forks ? lerp((rule.skirtEdge ?? rule.skirt) * height, readOff(big.edge, heightFt) * height, dip) : lowY;
      growBranch(lists, rng, limbRule, add([0, yl, 0], out, trunk * 0.5), out, tipReach, rise, thick, 0, !rule.forks && rule.shootsAbove !== undefined && y > rule.shootsAbove * height, drop, tiers - k, lowY, up && k < tiers - 1 ? up.bare * upper : 0, (at) => outline(at, true), k > 0 && k < tiers - 1 && !plainShoot ? lines : undefined, big ? big.droop * foot : 0, edgeY, big ? big.clear : 0, big ? readOff(big.near, heightFt) : -Infinity);
    }
    // Shorter branches between this whorl and the next, as a fir grows them.
    if (rule.between && k < tiers - 1 && t < (rule.betweenBelow ?? 2)) {
      // Toward the top fewer limbs stand between the whorls: the top of a fir is open.
      const between = rule.forks ? Math.max(up && upper > 0 ? 0 : 1, Math.round(rule.between * lerp(1, rule.forks.betweenTop, t) * (up ? lerp(1, up.between, upper) : 1))) : rule.between;
      for (let b = 0; b < between; b += 1) {
        const yb = y + gap * (rule.forks ? rng.range(rule.forks.betweenAt[0]!, rule.forks.betweenAt[1]!) : rng.range(0.3, 0.7));
        if (rule.forks) {
          const sway = rng.range(-1, 1);
          // At the foot a limb between two whorls keeps only a share of its unlike rise, as the whorls' limbs do: none
          // stands up steeply through the tiers over it and leaves a hole where it left the trunk.
          const keeps = rule.forks.foot.swayBetween === undefined ? 1 : lerp(1, rule.forks.foot.swayBetween, foot);
          // And it slants down with them by a share of their slant, so no gap opens between a whorl that dips and
          // the limbs over it that do not.
          const down = (rule.forks.foot.downBetween ?? 0) * rule.forks.foot.down * foot;
          const free = Math.min(rule.forks.liftMost * RAD, level + (rule.forks.liftSway * keeps * sway - down) * RAD);
          lift = Math.max(up && upper > 0 ? lerp(free, lerp(up.lift[0]!, up.lift[1]!, (sway + 1) / 2) * RAD, upper) : free, exact.atan2((rule.skirtEdge ?? rule.skirt) * height + fall * bend - yb, outline(yb, true)));
          // With the look word `whorl` a limb between the two highest whorls is a plain shoot of the top, as theirs are.
          if (order && yb > order.from * height) lift = lerp(order.under[0]!, order.under[1]!, (sway + 1) / 2) * RAD;
        }
        const angle = rng.range(0, Math.PI * 2);
        const out: Vec = [exact.cos(angle), 0, exact.sin(angle)];
        const sink = fall * bend;
        const whole = rule.forks !== undefined;
        let tipReach = outline(yb, whole);
        for (let pass = 0; pass < 3; pass += 1) tipReach = outline(yb + exact.tan(lift) * tipReach - sink, whole);
        // On a forked tree a limb between two whorls reaches the outline as a whorl's limb does.
        tipReach *= (rule.betweenReach ?? 0.6) * (1 + (rule.forks ? rng.range(rule.forks.reach[0]!, rule.forks.reach[1]!) : rule.jitter * rng.range(-0.25, 0.25)));
        // A limb between whorls bends as the whorl under it does.
        const leave = hang && bend > 0 ? lift + hang.leave * bend * RAD : lift;
        const bow = hang && bend > 0 ? (exact.tan(leave) - exact.tan(lift)) * tipReach + sink : 0;
        if (order && rule.forks && yb > order.from * height) tipReach = Math.min(tipReach, order.long[1]! * height * exact.cos(lift));
        const plainBetween = order !== undefined && rule.forks !== undefined && yb > order.from * height;
        growBranch(lists, rng, plainBetween && order && rule.forks ? { ...rule, sag: 0, upturn: order.turn, forks: { ...rule.forks, tilt: 0 } } : rule, add([0, yb, 0], out, trunk * 0.5), out, tipReach, exact.tan(leave) * tipReach, lerp(0.007, 0.003, t), 0, !rule.forks && rule.shootsAbove !== undefined && yb > rule.shootsAbove * height, bow, Math.max(1, tiers - 1 - k), rule.forks ? (rule.skirtEdge ?? rule.skirt) * height : -Infinity, up ? up.bare * upper : 0, (at) => outline(at, true), plainBetween ? undefined : lines, 0, -Infinity, big ? big.clear : 0, big ? readOff(big.near, heightFt) : -Infinity);
      }
    }
  }
  // The leader carries twigs of its own.
  // A fir's leader is clothed to its tip: many short twigs lie close along it, each over the foot of the next.
  // A leader that stands clear is one thin bristly bar: twigs end to end straight up it, to the tip and no further.
  const leaderTwigs = rule.bareLeader ? Math.max(2, Math.ceil((height - highest) / (rule.twigLen * (rule.leaderTwig ?? 1)))) : Math.max(2, Math.round((height - highest) / rule.twigGap / 2));
  // The leader of a forked tree keeps a share of these twigs. The drawing thins their needles, so the pale stem shows between them as on T1.
  const leaderKept = rule.forks ? Math.round(leaderTwigs * rule.forks.leaderTwigs) : leaderTwigs;
  // leaderRound lays each of them so many times at its place, each turned on about the stem, so the leader's
  // needles stand out all round it and not in two rows.
  const round = rule.forks?.leaderRound ?? 1;
  for (let i = 0; i < leaderKept * round; i += 1) {
    const angle = Math.floor(i / round) * GOLDEN + ((i % round) * Math.PI) / round;
    if (rule.bareLeader) lists.twig([0, lerp(highest, height, (Math.floor(i / round) + (rule.leaderBare ?? 0)) / leaderTwigs), 0], [exact.cos(angle) * 0.03, 1, exact.sin(angle) * 0.03], ((height - highest) / leaderTwigs) * (1 - (rule.leaderBare ?? 0)));
    else lists.twig([0, lerp(highest, height, (Math.floor(i / round) + 0.5) / leaderTwigs), 0], [exact.cos(angle), 0.9, exact.sin(angle)], rule.twigLen * 0.8);
  }

  // Small twigs stand just under the bud of a forked tree's leader, as on T1.
  const underBud = rule.forks?.underBud;
  if (rule.forks && underBud) {
    for (let j = 0; j < underBud[0]!; j += 1) {
      const angle = 2 + j * GOLDEN;
      const lean = underBud[3]!;
      lists.twig([0, height - rule.forks.bud[0]! - underBud[2]! * (j + 1) - underBud[1]! * 0.5, 0], unit([exact.cos(angle) * lean, 1, exact.sin(angle) * lean]), underBud[1]!);
    }
  }

  // Short upright shoots round the foot of the leader, each two twigs long, as a fir's top has them.
  for (let j = 0; j < (rule.leaderShoots ?? 0); j += 1) {
    const angle = 1 + j * GOLDEN;
    const out: Vec = [exact.cos(angle), 0, exact.sin(angle)];
    const foot: Vec = [out[0] * 0.015, highest + 0.012 * j, out[2] * 0.015];
    const splay = rule.leaderSplay ?? 0.55;
    const first = unit([out[0] * splay, 1, out[2] * splay]);
    lists.twig(foot, first, rule.twigLen * 0.9);
    lists.twig(add(foot, first, rule.twigLen * 0.72), unit([out[0] * splay * 0.7, 1, out[2] * splay * 0.7]), rule.twigLen * 0.8);
  }

  // With a real tree's growth only the hang points out where a visitor sees them are offered.
  // The hang points of branches come first, so a twig's is kept only where none of theirs is near.
  let hooks: readonly number[] = rule.hangOnTwigs ? lists.hooks.concat(lists.twigHooks) : lists.hooks;
  const shape = { species: known, height, reach, lowest };
  // Whether a place is offered. `within` keeps it inside the smooth outline, as the places on the limbs are kept;
  // without it a place may stand out as far as the tips of the shoots do, and stands clear of the trunk wherever it
  // is, so nothing hangs on the leader.
  const offered = (x: number, y: number, z: number, within: boolean): boolean => {
    const far = exact.hypot(x, z);
    const edge = reachAt(shape, y);
    // A long limb's outer end stands beyond the crown, and the lowest limbs dip under it: a ball hung there
    // would hang in the air beside or below the tree.
    const up = rule.forks?.upper;
    // How far this height stands in the upper crown, by the crown's own lowest and highest places.
    const high = up ? Math.min(1, Math.max(0, ((y - lowest) / (highest - lowest) - up.from) / Math.max(up.full - up.from, 1e-6))) : 0;
    // A point the open upper crown offers farther in stands clear of the trunk by a ball and a little more.
    if (!(far >= lerp(rule.hangOutside!, up ? up.hangFrom : rule.hangOutside!, high) * edge && (!up || far >= rule.hangOutside! * edge || far >= up.hangClear))) return false;
    if (!rule.forks) return true;
    if (y < rule.forks.hangAbove * height) return false;
    return within ? far <= rule.forks.hangWithin * edge : far >= (up ? up.hangClear : 0);
  };
  if (rule.hangOutside !== undefined) {
    const outer: number[] = [];
    for (let i = 0; i < hooks.length; i += 3) if (offered(hooks[i]!, hooks[i + 1]!, hooks[i + 2]!, true)) outer.push(hooks[i]!, hooks[i + 1]!, hooks[i + 2]!);
    hooks = outer;
  }
  // A tree whose limbs fork chooses first the places with the most free air before a ball, the outermost first,
  // and then the places it offered before.
  const pick = rule.forks && rule.hangOutside !== undefined && rule.pick?.on ? rule.pick : undefined;
  let stems: Pieces | undefined;
  if (pick) {
    const twigs = new Float32Array(lists.twigs);
    stems = layPieces(stemPieces(twigs, TWIG_FLOATS), twigs.length / TWIG_FLOATS);
    const needles = lookSettings.fraser.needleLength[1]!;
    const most = pick.rungs[pick.rungs.length - 1]!;
    // Every place under a shoot, and the places on the limbs: x, y, z, how far out by the outline, the rung.
    const found: [number, number, number, number, number][] = [];
    const tryAt = (px: number, py: number, pz: number): void => {
      const x = Math.fround(px);
      const y = Math.fround(py);
      const z = Math.fround(pz);
      if (!offered(x, y, z, false)) return;
      const count = shootsBefore(stems!, x, y, z, pick.widths[pick.judge]!, pick, needles, most + 1);
      const rung = pick.rungs.findIndex((r) => count <= r);
      if (rung >= 0) found.push([x, y, z, exact.hypot(x, z) / Math.max(reachAt(shape, y), 1e-3), rung]);
    };
    for (let q = 0; q < lists.twigs.length; q += TWIG_FLOATS) {
      // A place stands under its shoot at the share of its length the rule names, and never nearer the shoot's free
      // end than the rule's least: the hook's curl needs that much shoot to close over.
      const length = lists.twigs[q + 6]!;
      const along = Math.min(length * pick.under, length - pick.end);
      if (along > 0) tryAt(lists.twigs[q]! + lists.twigs[q + 3]! * along, lists.twigs[q + 1]! + lists.twigs[q + 4]! * along - HANG_DROP, lists.twigs[q + 2]! + lists.twigs[q + 5]! * along);
    }
    for (let i = 0; i < lists.hooks.length; i += 3) tryAt(lists.hooks[i]!, lists.hooks[i + 1]!, lists.hooks[i + 2]!);
    const order = found.map((_, i) => i).sort((a, b) => found[a]![4] - found[b]![4] || found[b]![3] - found[a]![3] || a - b);
    const first: number[] = [];
    for (const i of order) first.push(found[i]![0], found[i]![1], found[i]![2]);
    hooks = first.concat(hooks);
  }
  const hangs = spaceOut(hooks, HANG_MIN_GAP);
  // What stands before a ball at each chosen point, for each size: the mark the tree keeps beside its hang points.
  let hangBefore: Uint8Array | undefined;
  let inner: { places: Float32Array; before: Uint8Array; shoots: Uint32Array } | undefined;
  if (pick && stems) {
    const wood = layPieces(new Float32Array(lists.limbs), lists.limbs.length / LIMB_FLOATS);
    const needles = lookSettings.fraser.needleLength[1]!;
    const n = hangs.length / HANG_FLOATS;
    hangBefore = new Uint8Array(n * HANG_BEFORE_FLOATS);
    for (let i = 0; i < n; i += 1) {
      const x = hangs[i * HANG_FLOATS]!;
      const y = hangs[i * HANG_FLOATS + 1]!;
      const z = hangs[i * HANG_FLOATS + 2]!;
      pick.widths.slice(0, HANG_BEFORE_FLOATS / 2).forEach((width, k) => {
        hangBefore![i * HANG_BEFORE_FLOATS + k * 2] = Math.min(255, shootsBefore(stems!, x, y, z, width, pick, needles, 255));
        hangBefore![i * HANG_BEFORE_FLOATS + k * 2 + 1] = shootsBefore(wood, x, y, z, width, pick, 0, 1);
      });
    }
    // The second list (GrownTree.hangsInner): the places further in along a shoot. It reads the tree as grown and
    // changes nothing of it: the first list above is made already.
    if (pick.inner) {
      const { at, least } = pick.inner;
      const width = pick.widths[pick.judge]!;
      // Each open place: x, y, z, the shoots before a Medium ball, how far its shoot is off level, its shoot.
      const open: [number, number, number, number, number, number][] = [];
      for (let q = 0; q < lists.twigs.length; q += TWIG_FLOATS) {
        const length = lists.twigs[q + 6]!;
        if (length < least) continue;
        const x = Math.fround(lists.twigs[q]! + lists.twigs[q + 3]! * length * at);
        const y = Math.fround(lists.twigs[q + 1]! + lists.twigs[q + 4]! * length * at - HANG_DROP);
        const z = Math.fround(lists.twigs[q + 2]! + lists.twigs[q + 5]! * length * at);
        if (!offered(x, y, z, false)) continue;
        // The ball itself: no stem and no limb goes through a Medium ball hung under the place.
        const middle: [number, number, number] = [x, y - pick.drop - width / 2, z];
        if (countCrossing(stems, middle, middle, width / 2, width / 2, 0, null, 1) > 0 || countCrossing(wood, middle, middle, width / 2, width / 2, 0, null, 1) > 0) continue;
        open.push([x, y, z, Math.min(255, shootsBefore(stems, x, y, z, width, pick, needles, 255)), Math.abs(lists.twigs[q + 4]!), q / TWIG_FLOATS]);
      }
      // The fewest shoots before the ball first, then the shoot nearest level, then the shoot's place in its list.
      open.sort((a, b) => a[3] - b[3] || a[4] - b[4] || a[5] - b[5]);
      const kept: typeof open = [];
      for (const place of open) {
        if (kept.every((k) => exact.hypot(k[0] - place[0], k[1] - place[1], k[2] - place[2]) >= HANG_MIN_GAP)) kept.push(place);
      }
      const places = new Float32Array(kept.length * HANG_FLOATS);
      const before = new Uint8Array(kept.length * HANG_BEFORE_FLOATS);
      const shoots = new Uint32Array(kept.length);
      kept.forEach(([x, y, z, , , shoot], i) => {
        let nearest = Infinity;
        for (const k of kept) {
          const d = k === kept[i] ? Infinity : exact.hypot(k[0] - x, k[1] - y, k[2] - z);
          if (d < nearest) nearest = d;
        }
        places.set([x, y, z, Math.min(0.12, nearest / 2)], i * HANG_FLOATS);
        shoots[i] = shoot;
        pick.widths.slice(0, HANG_BEFORE_FLOATS / 2).forEach((w, k) => {
          before[i * HANG_BEFORE_FLOATS + k * 2] = Math.min(255, shootsBefore(stems!, x, y, z, w, pick, needles, 255));
          before[i * HANG_BEFORE_FLOATS + k * 2 + 1] = shootsBefore(wood, x, y, z, w, pick, 0, 1);
        });
      });
      inner = { places, before, shoots };
    }
  }
  return {
    species: known,
    heightFt,
    height,
    reach,
    lowest,
    highest,
    limbs: new Float32Array(lists.limbs),
    twigs: new Float32Array(lists.twigs),
    twigLimb: new Uint16Array(lists.twigLimb),
    hangs,
    ...(hangBefore ? { hangBefore } : {}),
    ...(inner ? { hangsInner: inner.places, hangInnerBefore: inner.before, hangInnerShoot: inner.shoots } : {}),
    limbCount: lists.limbs.length / LIMB_FLOATS,
    twigCount: lists.twigs.length / TWIG_FLOATS,
    hangCount: hangs.length / HANG_FLOATS,
    standIn: true,
  };
}

/** Every number of a grown tree as bytes, for comparing two trees. */
export function treeBytes(tree: GrownTree): Uint8Array {
  const head = new Float32Array([tree.heightFt, tree.height, tree.reach, tree.lowest, tree.highest, tree.limbCount, tree.twigCount, tree.hangCount]);
  const parts = [head, tree.limbs, tree.twigs, tree.hangs];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.byteLength, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(new Uint8Array(p.buffer, p.byteOffset, p.byteLength), offset);
    offset += p.byteLength;
  }
  return out;
}

/** The place of hang point `at` on the tree. */
export function hangPoint(tree: GrownTree, at: number): { x: number; y: number; z: number; clear: number } {
  const i = at * HANG_FLOATS;
  return { x: tree.hangs[i]!, y: tree.hangs[i + 1]!, z: tree.hangs[i + 2]!, clear: tree.hangs[i + 3]! };
}

/** A shoot passes through a seat when its middle line comes this near it, in metres. */
const HANG_SEAT_ON = 0.0005;

/** A hang point's seat: the place on the shoot over it, the shoot's way, and the shoot's length left past the seat. */
export interface HangSeat {
  x: number;
  y: number;
  z: number;
  /** The way the shoot runs there, from its foot to its free end, of length 1. Null where no shoot passes through the seat. */
  way: [number, number, number] | null;
  /** How much of the shoot is left from the seat to its free end, in metres. Null with no way. */
  left: number | null;
}

/**
 * The seat of hang point `at`: where a hook closes on the tree. Every hang point is set the hook's drop
 * (HANG_DROP) straight under a place on a shoot or a limb, so the seat is that far over it. The shoot is the
 * grown twig that passes through the seat; of two that meet there, the one with more length left. Worked out
 * from the tree's own lists each time it is asked: nothing is stored for it, and a tree's bytes do not move.
 */
export function hangSeat(tree: GrownTree, at: number): HangSeat {
  const p = hangPoint(tree, at);
  const y = p.y + HANG_DROP;
  const t = tree.twigs;
  let gap = Infinity;
  let found = -1;
  let left = 0;
  for (let o = 0; o < t.length; o += TWIG_FLOATS) {
    const length = t[o + 6]!;
    const rx = p.x - t[o]!;
    const ry = y - t[o + 1]!;
    const rz = p.z - t[o + 2]!;
    const along = Math.min(length, Math.max(0, rx * t[o + 3]! + ry * t[o + 4]! + rz * t[o + 5]!));
    const g = exact.hypot(rx - t[o + 3]! * along, ry - t[o + 4]! * along, rz - t[o + 5]! * along);
    if (g < gap - 1e-6 || (g <= gap + 1e-6 && length - along > left)) {
      gap = Math.min(gap, g);
      found = o;
      left = length - along;
    }
  }
  if (found < 0 || gap >= HANG_SEAT_ON) return { x: p.x, y, z: p.z, way: null, left: null };
  return { x: p.x, y, z: p.z, way: [t[found + 3]!, t[found + 4]!, t[found + 5]!], left };
}

/** The free hang point nearest in space to hang point `at`, or -1 when none is free. */
export function nearestFreeHang(tree: GrownTree, at: number, taken: ReadonlySet<number>): number {
  const from = hangPoint(tree, Math.min(Math.max(0, at), tree.hangCount - 1));
  let best = -1;
  let bestDistance = Infinity;
  for (let i = 0; i < tree.hangCount; i += 1) {
    if (taken.has(i)) continue;
    const p = hangPoint(tree, i);
    const d = exact.hypot(p.x - from.x, p.y - from.y, p.z - from.z);
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  }
  return best;
}

/**
 * Whether the trunk comes nearer than `clear` to an upright room (an ornament's room: its place, its top and
 * bottom, its radius). The trunk is the first limb, a pole on the y axis that thins toward the tip, so it is
 * widest at the lowest height it shares with the room, give or take `clear`; there the two are measured level,
 * from the trunk's skin to the room's side. The placing rule decides how much air `clear` asks for; this only
 * measures. A tree with no limbs has no trunk.
 */
export function trunkNear(
  tree: Pick<GrownTree, 'limbs' | 'limbCount'>,
  room: { x: number; z: number; top: number; bottom: number; radius: number },
  clear: number,
): boolean {
  if (tree.limbCount < 1) return false;
  const l = tree.limbs;
  const foot = l[1];
  const tip = l[4];
  const low = Math.max(room.bottom - clear, foot);
  const high = Math.min(room.top + clear, tip);
  if (!(low <= high)) return false;
  const thick = tip > foot ? l[6] + ((l[7] - l[6]) * (low - foot)) / (tip - foot) : l[6];
  return exact.hypot(room.x - l[0], room.z - l[2]) < thick + room.radius + clear;
}
