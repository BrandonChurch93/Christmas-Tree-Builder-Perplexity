// The light cues: for any moment of the film, what its shot's cues have done to the light and to what is on the tree
// (cut/cues.json through the timeline). When a cue lands is always read from the timeline; nothing here types a frame
// or a time of the cut. What a cue does is read from its place in its shot and, where the cue names a thing of the
// catalogue (a colour set, a bulb, a theme, a tree), from its words.
import * as exact from '../core/exact';
import type { Config } from '../core/config';
import { cardLanded, frameOfTime } from './cameras';
import { LIGHT_SHOW_SHOTS } from './cut';
import { type TimedCue, type TimedShot, type Timeline, shotAtFrame } from './timeline';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['film-light-cues'] as const;

type Catalogue = Config['catalogue'];

/** A share of the strand lit in one colour set: from share `from` of the way up to share `to`. */
export interface LookStrand {
  colour: string | null;
  /** The colour itself as #RRGGBB where `colour` is the catalogue's custom set and the film names its own (the light show). */
  custom?: string;
  from: number;
  to: number;
}

export interface FilmLook {
  shot: string;
  /** The room drawn, by catalogue id. */
  room: string;
  /** The theme the tree is dressed in, by catalogue id. */
  theme: string;
  /** Laid over the theme when not null: the tree, its snow, its bulb, its light motion. */
  species: string | null;
  snow: string | null;
  bulb: string | null;
  motion: string | null;
  /**
   * A change of design laid over the theme by the app's own edit rule, when a look of the cut is a design the
   * catalogue can give and no theme holds it: fields of a design by name. Null: the theme as it is.
   */
  edit: Readonly<Record<string, string | number>> | null;
  /** The strand as it is lit. Empty: no bulb is on. A null colour is the theme's own. */
  strands: LookStrand[];
  /**
   * How strongly the lit strand shines, as a share of its own light (the approved draft's `st.master`): 0 until
   * the first bulb lights, 1 from there as a rule; a half on the one frame every light goes out through (S10,
   * RISER); 0 through the beat of black and on the aluminum tree of S14 and S15. Where it is 0, `strands` is empty.
   */
  master: number;
  /**
   * The light colour chosen at this time: the newest cue's, from that cue's own frame, however little of the strand
   * shows it yet. The press is the cause and the strand the effect. Null is the theme's own.
   */
  lightColour: string | null;
  /** The share of the theme's ornaments that hang, from the bottom up. */
  ornaments: number;
  garland: boolean;
  /** The star is drawn: from the first frame of the shot it comes down in (S09), seated or not. */
  topper: boolean;
  /** The star's own glow is on: from the frame it seats and lights, not while it comes down. */
  topperGlow: boolean;
  /**
   * How far over its seat the star stands, in metres (the draft's `st.starY`; STAR_FALL): 0 where it is seated. In S09
   * it comes down from STAR_FALL.from, or from as high as the room has over it where that is less (starFallFrom), is
   * on its seat on the shot's second cue and from there dips under it and springs over it, dying away: under 0 it is
   * under its seat, by STAR_FALL.bounce at the most.
   */
  topperAbove: number;
  /**
   * How far the star is turned about the trunk's line from the way it stands seated, in radians (the draft's
   * `st.starSpin` less its seated 0.34; STAR_FALL): it turns as it comes down and is still on its seat.
   */
  topperTurn: number;
  /**
   * The base and its gifts are drawn. They arrive at S11 with everything else, as S02 ("Nothing on it yet") and S11
   * ("Everything at once: ... skirt and presents") say: from S01 through S10 the tree stands in its stand alone.
   */
  base: boolean;
  /** The room lamps as a share of the design's own setting: 1 is as designed, 0 is lights out. */
  lamps: number;
  /** How dark the whole picture is drawn, 0 to 1: the fade in, the beat of black, the fade out. */
  dark: number;
  /** A white flash over the picture, 0 to 1: the drop, the star, a glint, the photo. */
  flash: number;
  /** A lift of the bulbs above their steady glow, 0 and up: the approved draft's boost less 1 (BOOST, STAR_PULSE). */
  lift: number;
  /** The tree's turn on its stand, in degrees (S14). */
  turn: number;
  /** The time the picture is held at, in seconds, once the photo is taken; null while it runs. */
  heldAt: number | null;
  /**
   * Seconds since the photo was taken, while the picture is drawn as a print (src/scenes/photoPrint.ts): S20 from
   * the frame after the photo to its end, and S21 while its card lands over the print. Null when no print is drawn.
   */
  print: number | null;
  /** The end title, 0 (not shown) to 1 (landed). */
  card: number;
  /** Seconds since the end title began to land: the time its lights, its glint and its rule are drawn at. 0 before. */
  cardSeconds: number;
  /**
   * The clock the lights are drawn at, in seconds of their own motion: the film's, handed to them at the film's call
   * (src/scenes/blockout.ts). It is the film's time, or the time the photo holds it at, but for two motions the cut
   * times to its beats: Fade (`fadeClock`) and Chase (a climb of the band a beat, from the first frame of its shot).
   */
  lightClock: number;
  /**
   * The light a cue lays over the picture that no part draws yet (cut/LIGHT-CUES.md): rays, streaks, sparkles. A
   * value at every frame, 0 where the cue is not on; the drawing is the post chain's, in its own time.
   */
  fx: LookFx;
  /**
   * How strong the room's own standing lights are on this frame, each a multiplier of the light as the room has
   * it: 1 where the approved draft leaves it be. The standing lights are the rooms builder's and the look's to
   * draw; nothing reads these yet (cut/LIGHT-CUES.md).
   */
  roomLight: LookRoomLight;
  /**
   * How strong the light the tree's own bulbs throw is on this frame, with the approved draft's own numbers at every
   * frame. The look draws it in its own time; nothing reads these yet (cut/LIGHT-CUES.md).
   */
  treeLight: LookTreeLight;
}

/** The strengths of the light the tree's bulbs throw. Each is the approved Film Draft 02's own (its film.js, `st`). */
export interface LookTreeLight {
  /**
   * The glow the bulbs lay on the needles and the boughs about them: 1 as the tree has it, more on a pulse (the
   * draft's `st.glowK`, which its tree multiplies the bulbs' glow on the foliage by).
   */
  glow: number;
  /**
   * The soft haze about the bulbs: 0.5 as the draft's state is born, more on a pulse (the draft's `st.haze`, which
   * its tree multiplies the haze round each bulb by). The draft draws no haze on a shot with soft discs.
   */
  haze: number;
  /**
   * The glow in the air round the tree: 0.5 as the draft's state is born, more on a pulse (the draft's `st.aura`,
   * which its rooms multiply the glow about the tree by, with how much of the string is lit).
   */
  aura: number;
  /**
   * How deep each bulb twinkles, as a share of its light: 0.28 as the draft's state is born, deeper on a sparkle
   * pass (the draft's `st.twinkle`, by which its tree dims each bulb on a time of its own).
   */
  twinkle: number;
  /**
   * The sparks on the bulbs: 0 as the draft's state is born, none; more on a sparkle pass (the draft's `st.spark`,
   * by which its tree flares each bulb white for a moment on a time of its own, and swells its glow).
   */
  spark: number;
  /**
   * The band of light that climbs the string on Chase: how far the bulbs follow it, 0 not at all as the draft's
   * state is born, to 1 (the draft's `st.wave`).
   */
  wave: number;
  /** How close the bands stand along the string, in radians over the whole string: 31.4 as the draft's state is born, five bands (the draft's `st.waveK`). */
  waveK: number;
  /** How far the bands have climbed, in radians, a whole turn to a band's length: 0 as the draft's state is born (the draft's `st.waveP`). */
  wavePhase: number;
  /**
   * How wide each bulb's glow stands, as a multiple of the bulb's size: 3 as the draft's state is born, wider with
   * the room's lamps down (the draft's `st.halo`). On a shot whose lens is open the draft takes 1 in its place;
   * that is the drawing's.
   */
  halo: number;
  /**
   * How bright the ornaments stand: 1 as the draft's state is born, dimmer with the room's lamps down (the draft's
   * `st.ornDim`, which its tree multiplies the ornaments' colour by). It is not a light of the bulbs; it stands here
   * with the tree's other values.
   */
  ornDim: number;
  /**
   * The colour wheel's light on the aluminum tree, as a share of the wheel's colour added to the light the tree
   * stands in: 0 where there is no wheel (the draft's `st.wheelAmb`, which its state is not born with and which it
   * reads as 0 where no shot sets it).
   */
  wheelAmb: number;
  /**
   * The silver light the aluminum tree stands in, added alike to the red, the green and the blue of the light on
   * its foil: 0 where the tree is green (the draft's `st.silver`, which its state is not born with and which it
   * reads as 0 where no shot sets it).
   */
  silver: number;
  /**
   * The swell of the one bulb of the close-up as its cut lands: 1 as the draft's state is born, 2 on the cut (the
   * draft's `st.bulbPop`, by which it sizes and brightens that bulb's own glow).
   */
  pop: number;
}

/** The multipliers of the room's standing lights. Each is the approved Film Draft 02's own (its film.js, `st`). */
export interface LookRoomLight {
  /** The shafts of light through the window, the moon's: 1 as the room has them, 0 out (the draft's `st.shaft`). */
  shafts: number;
  /**
   * How hard the tree's light lands on the walls and the floor: 1 as the room has it, more on a pulse (the draft's
   * `st.spill`). The draft lands it on its room times 0.7 and 0.3 of its bulbs' own boost; that is the drawing's.
   */
  spill: number;
  /**
   * How strong the room's fire burns: 1 as the room has it, 0 out (the draft's `st.fireK`, which its rooms multiply
   * the fire's own light and its flicker by).
   */
  fire: number;
}

/** The named values of the light over the picture. Each is the approved Film Draft 02's own (its film.js, `st.fx`). */
export interface LookFx {
  /** S11, the rays of light out of the tree on the drop: their strength, 0 and up (the draft's `fx.burst.a`). */
  burst: number;
  /** S11, the turn of those rays about the tree, in radians (the draft's `fx.burst.rot`). */
  burstTurn: number;
  /**
   * S09, the star's rays and the streak across the lens: their strength once the star is lit, 0 and up (the draft's
   * `st.starLit * fx.star`).
   */
  star: number;
  /** S09, the burst the rays and the streak open with as the star lights, dying away (the draft's `st.starBurst`). */
  starBurst: number;
  /** S09, the turn of the star's rays in radians, by the film's own seconds (the draft's `0.26 + t * 0.22`). */
  starTurn: number;
  /** S07, the share of the ornaments that land with a sparkle, 0 to 1 (the draft's `fx.pops`). */
  pops: number;
  /**
   * S07, the sparkle on the ornaments that landed last: 1 as they land, falling to 0 (the draft's `1 - tau / 0.36`).
   * A group that landed a step earlier has the same line, read that step later.
   */
  pop: number;
  /** S13, the band of light that wipes across the tree on a new theme: its strength (the draft's `a * sin(pi u)`). */
  wipe: number;
  /** S13, where that band stands across the tree, 0 at its left to 1 at its right (the draft's `fx.wipe.u`). */
  wipeAt: number;
  /**
   * The aluminum tree of S14, S15 and S16: the colour wheel's colour as red, green and blue from 0 to 1 (the
   * draft's `st.wheel`); black where the wheel is not in the shot.
   */
  wheel: [number, number, number];
  /** S15, the flare of the wheel's beam as the whip pan lands, over its standing strength of 1 (the draft's `st.beam - 1`). */
  beamFlare: number;
  /** S15, the glow and the streak at the colour wheel, with the streaks at the two spots above (the draft's `fx.wheelFlare`). */
  wheelFlare: number;
  /** The aluminum tree of S14 and S15, the sparkle of the foil needles over the whole tree: its strength (the draft's `fx.foil`). */
  foil: number;
  /** S16, the glints that run along the foil needles of the close-up: their strength (the draft's `fx.foilMacro`). */
  foilMacro: number;
  /**
   * The flare of the fireplace through the lens in the living room: its strength before the fire's own flicker and
   * the tree's cover of the hearth, which the drawing gives it (the draft's `fx.fire`).
   */
  fire: number;
  /**
   * The glints that come and go on the ornaments as the lens or the tree turns: their strength before each
   * ornament's own flash, which the drawing gives it (the draft's `fx.glints`).
   */
  glints: number;
  /** S01 and S02, the dust that drifts in the air before the lens: its strength (the draft's `fx.dust`). */
  dust: number;
  /** S01, the band of firelight that crosses the needles: its strength (the draft's `a * sin(pi u)`). */
  sweep: number;
  /** S01, where that band stands across the frame, 0 before it comes in at the left to 1 gone at the right (the draft's `fx.sweep.u`). */
  sweepAt: number;
  /**
   * The spark that leads a thing up or down the tree as it comes on: 'chase' in S03, at the head of the string of
   * lights as it lights, 'garland' in S08, at the tip of the garland as it is drawn on with a shimmer along the
   * beads behind it; null where there is none (the draft's `fx.head`).
   */
  head: 'chase' | 'garland' | null;
  /**
   * Where that spark stands: the share of the string lit, or of the garland drawn, 0 to 1 (the draft's `st.chase`
   * and `st.garland`, kept between 0 and 1). The draft draws no spark at 0, nor at the garland's end once it is whole.
   */
  headAt: number;
  /**
   * A soft pool of warm light that leaks into the lens from beyond the frame's edge, or in S10 floods its middle:
   * its strength, 0 where there is none (the draft's `fx.leak`, its last number). The draft draws it a little
   * stronger or weaker with the fire's flicker; that is the drawing's.
   */
  leak: number;
  /** Where the pool's middle stands, as shares of the frame's width and height from its top left; it may lie outside the frame. */
  leakAt: readonly [number, number];
  /** The pool's radius, as a share of the frame's height. */
  leakRadius: number;
  /** The pool's colour: red, green, blue from 0 to 1. */
  leakColour: readonly [number, number, number];
  /** S10, the streak that opens across the frame as the lights surge: its strength (the draft's `fx.streaks`, its last number). */
  streak: number;
  /** That streak's length, as a share of the frame's width. */
  streakLength: number;
  /** That streak's thickness, as a share of the frame's height. */
  streakThick: number;
  /**
   * S06 and S19, the glint off the glass of the red ball, with a short streak through it: its strength (the
   * draft's `fx.ballGlint.a`). The draft draws it on the ball's upper left, only while the ball is in the frame.
   */
  ballGlint: number;
  /** That glint's radius, as a share of the frame's height (the draft's `fx.ballGlint.r`, of its 540 px). */
  ballGlintRadius: number;
  /**
   * S04, the star of light on the bulb in the close-up, with a streak through it: 1 as each bulb's cut lands,
   * dying away until the next (the draft's `fx.bulbStar.a`). The draft draws it on the one bulb in the frame.
   */
  bulbStar: number;
  /** That star's radius at its strongest, as a share of the frame's height (the draft's `fx.bulbStar.r`, of its 540 px). */
  bulbStarRadius: number;
  /** That star's colour, one for each bulb: red, green, blue from 0 to 1. */
  bulbStarColour: readonly [number, number, number];
  /**
   * S17, the cabin's stove flaring through the lens: its strength (the draft's `fx.stove`). The draft multiplies it
   * by the stove's own flicker and draws it only while the stove is in the frame; those are the drawing's.
   */
  stove: number;
  /**
   * S18, the sparkle of the snow on the needles: how much snow lies, 0 bare to 1 heavy, eased in as each level
   * lands (the draft's `fx.snow.level`). The draft sparkles only the snow that has landed.
   */
  snowLevel: number;
  /** S18, the burst of sparkle as each level of snow lands: 1 on the cut, dying away (the draft's `fx.snow.burst`). */
  snowBurst: number;
  /** S18, how fast the sparkle shimmers: 1, and slow for the hush on the last beat (the draft's `fx.snow.rate`). */
  snowRate: number;
  /**
   * S18, flakes fall past the twig: on while snow lies on it, so from the frame after the dusting's cut to the shot's
   * end, and off everywhere else (the draft's `st.hero.flakes`, film.js line 142: `flakes: lv > 0`, drawn by its
   * line 180). The flakes themselves, how many, how fast and where, are the snow's own unit's to draw.
   */
  snowFlakes: boolean;
}

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const smooth = (x: number): number => { const k = clamp01(x); return k * k * (3 - 2 * k); };
/** Slow at both ends, as the draft's `easeInOut` (its util.js): 4 u cubed to the middle, then the same turned round. */
const easeInOut = (x: number): number => { const u = clamp01(x); const v = -2 * u + 2; return u < 0.5 ? 4 * u * u * u : 1 - (v * v * v) / 2; };
/** A flare dying away. Below a step of an 8 bit picture it is nothing, so a sheet is not drawn for it. */
const decay = (age: number, rate: number): number => { const v = age >= 0 ? exact.exp(-age * rate) : 0; return v < 1 / 255 ? 0 : v; };
/**
 * The black over the picture, as the approved draft has it (film.js, `st.fade` and `fadeOut`, which are 1 less the
 * dark). S01: the picture fades in over `inSeconds`. S21: the picture fades out from `outFrom` seconds into the shot
 * over `outSeconds`. The draft draws no black thinner than `shown` (its test `< 0.999`), and neither does the
 * timeline.
 *
 * `opens` is the film's own pace in S01, in the place of the draft's `inSeconds` (the lead's decision (800) of
 * Dec 16, point 4: the needles read by 0.5 s and the frame is well lit by 1.0 s): 0.42 of black is left at 0.5 s and
 * none from 0.8 s. `inSeconds` is kept by name and NOT USED by the timeline.
 *
 * S10, the beat where every light goes out, is whole black: 1 less the lamps, so a half on the one frame between
 * and 1 through the beat (RISER). `riser` is the draft's own number for that beat (its `st.fade = lerp(1, 0.22, k)`),
 * kept here by name and NOT USED by the timeline. What was approved is the draft's picture and the kit's line ("one
 * beat of black", kit/01-BRIEF.md), not the draft's number. The draft's 0.22 lets through a picture drawn straight
 * to the screen whose room stands at 0.085, which is 5 of 255 and black to the eye. The same 0.22 over a picture
 * that goes through the screen's curve lets through 21 to 34 of 255, a ball that is seen. Whole black gives the
 * draft's picture whatever stands under it, on the stand-ins and on the look that replaces them.
 */
export const FADES = { inSeconds: 1.6, opens: 0.8, riser: 0.22, outFrom: 2.0, outSeconds: 1.9, shown: 0.001 } as const;
/**
 * S01: the strand that lights the spray (the lead's decision (800) of Dec 16, point 4: "a bulb or two in the frame
 * lighting it"): its colour set, its motion and its share of its own light. The approved draft's S01 is bare of
 * bulbs; with `share` 0 it is so again, for no bulb is drawn at no light.
 */
export const S01_STRAND = { colour: 'warm', motion: 'steady', share: 1 } as const;
/** The dark as it is shown: nothing at or under the draft's own floor (FADES). */
const shownDark = (v: number): number => (v > FADES.shown ? v : 0);
/** A flash as it is shown: nothing under one step of an 8 bit picture. */
const shownFlash = (v: number): number => (v < 1 / 255 ? 0 : v);

/**
 * The rays out of the tree on the drop, S11, as the approved draft has them (film.js, case 'S11'): a strength of
 * `strength` on the drop dying at `rate` a second, and on every beat after the first a pulse added, `pulse` of a
 * height that is `strong` on a beat a cue lands on and `weak` on a beat between, dying at `pulseRate` a second. The
 * rays stand turned by `turn` radians on the drop and turn on at `turnRate` radians a second.
 */
export const BURST = { strength: 0.6, rate: 2.3, pulse: 0.14, strong: 0.55, weak: 0.26, pulseRate: 7, turn: 0.2, turnRate: 0.1 } as const;

/**
 * The star coming down onto the tree in S09, as the approved draft has it (film.js, line 71 and case 'S09'; tree.js
 * line 289, which draws the star `st.starY` over its seat and turned by `st.starSpin`), by the lead's ruling of
 * Dec 12, 12:48 PM MT. With tau the seconds since the star seats (under 0 before it):
 *   before:  the height over the seat is `from * (1 - (1 + tau) * (1 + tau))` metres: `from` on the shot's first
 *            frame, `fallSeconds` before the seat, and faster all the way down, like a thing let go; the turn is
 *            `turn * tau * tau` radians, still as it lands;
 *   after:   the height is `-bounce * exp(-bounceRate * tau) * sin(bounceTurn * tau)`: under the seat first, then
 *            over it, never by more than `bounce`, dying away. It goes on by the film's own seconds through the
 *            shots that follow, as the draft's does, where it is less than a hair.
 * The draft's `1 + tau` is the seconds since its shot began, the seat being one second in (bar 14, beat 3, at two
 * seconds a bar); `fallSeconds` is that one, and the cut's own seat is held to it by a test. The draft's seated
 * turn of 0.34 is not a turn of ours: it faces the draft's flat star to its own lens, which stands
 * atan(0.62 / 1.75) = 0.34 round the trunk; our star stands seated facing the lens of S09 (src/film/cameras.ts).
 * The draft's lean of the star toward the lens (`st.starTilt`, 0.62) is not held: it is how the star stands.
 *
 * The room governs the room (the lead's ruling of Dec 12, 1:10 PM MT): the star never starts above the ceiling. The
 * height it starts at is the smaller of the draft's `from` and the room there is over the seated star's top less
 * `underCeiling` (starFallFrom). The draft's star, 0.55 m over a 2.1 m tree, fits under the draft's own 2.8 m
 * ceiling; under this room's ceiling the 6 ft tree's star has the draft's 0.55 m and the 7.5 ft tree's has 0.24 m.
 * The shape of the fall, the turn and the bounce are the draft's at either height.
 */
export const STAR_FALL = { from: 0.55, fallSeconds: 1, turn: 9, bounce: 0.03, bounceRate: 7, bounceTurn: 28, underCeiling: 0.024 } as const;

/**
 * The height over its seat the star starts its fall at, in metres, where there are `over` metres from the seated
 * star's top to the ceiling of the room it is in: the draft's own, or as high as the room has, less
 * STAR_FALL.underCeiling. Nothing where the seated star stands that near the ceiling: it is then drawn on its seat.
 */
export function starFallFrom(over: number): number {
  return Math.max(0, Math.min(STAR_FALL.from, over - STAR_FALL.underCeiling));
}

/**
 * The star's height over its seat and its turn, `tau` seconds after it seats (under 0: before), falling from `from`
 * metres over its seat. STAR_FALL's sums, word for word.
 */
export function starFall(tau: number, from: number = STAR_FALL.from): { above: number; turn: number } {
  if (tau < 0) return { above: from * (1 - (STAR_FALL.fallSeconds + tau) * (STAR_FALL.fallSeconds + tau)), turn: STAR_FALL.turn * tau * tau };
  return { above: -STAR_FALL.bounce * exact.exp(-STAR_FALL.bounceRate * tau) * exact.sin(STAR_FALL.bounceTurn * tau), turn: 0 };
}

/**
 * The star's rays and its streak across the lens, S09, as the approved draft has them (film.js, line 71 and case
 * 'S09'): from the cue the star seats on they come up to `strength` in `rise` seconds, with a burst of `burst` on
 * that cue dying at `burstRate` a second. The rays stand turned `turn` radians at the film's start and turn on at
 * `turnRate` radians a second of the film.
 */
export const STAR_RAYS = { strength: 1.5, rise: 0.1, burst: 1.5, burstRate: 5, turn: 0.26, turnRate: 0.22 } as const;

/**
 * The flash of the whole frame, where the approved draft's source sets it and nowhere else, with the draft's numbers
 * (film.js, `st.flash`: lines 103, 107, 113 and 120; the photo's is PHOTO_FLASH_RATE). `flare`: the flare from the
 * star that takes the cut from S09 into S10 (cut/shots.json, S10's transition): it comes up to `strength` over the
 * last `seconds` of S09 by the cube of the share of the way (the draft's `easeIn`, util.js) and goes down from it
 * over the first `seconds` of S10 by the draft's `smooth`. `drop`: the drop, S11, `strength` on its first frame dying
 * at `rate` a second. `theme`: each theme of S13 after the first, one a second, `strength` dying at `rate`. A cue the
 * draft draws at its place (the glint on the ball, the wheel's beam, the star's rays, streak and pulse) has its own
 * value in `fx` and no flash of the whole frame. Under one step of an 8 bit picture a flash is nothing (the draft
 * draws none under 0.004).
 */
export const FLASHES = { flare: { strength: 0.85, seconds: 0.14 }, drop: { strength: 0.9, rate: 8 }, theme: { strength: 0.07, rate: 12 } } as const;

/**
 * The lift of the bulbs in S09, as the approved draft has it (film.js line 102,
 * `st.boost = 1 + 0.2 * hit(lt, 0, 6) + 0.9 * bk` with `bk` dying at 4.5 a second from the moment the star lights):
 * `first` on the shot's first frame, dying at `firstRate` a second, and the pulse through the tree, `strength` on
 * the frame the star lights, dying at `rate`. The sum is the draft's whole, no part of it dropped however small,
 * as the lift of every other shot is (BOOST).
 */
export const STAR_PULSE = { first: 0.2, firstRate: 6, strength: 0.9, rate: 4.5 } as const;

/**
 * The star's rays on the shots after the one it seats in, as the approved draft has them (film.js, `star:` in the
 * cases 'S11' to 'S20'): the strength the rays stand at, shot by shot, the star being lit whole by then. S11 adds
 * `s11Drop` on the drop dying at `s11DropRate` a second, and the beat's pulse of BURST whole; S12 adds `s12Beat` on
 * every beat dying at `s12BeatRate` a second; S13 adds `s13Theme` on each of its four themes, a second apart, dying
 * at `s13ThemeRate`; S15 has its own (STUDIO_WIDE.star); S17 adds `s17Hit` at `s17After` seconds into the shot
 * dying at `s17Rate`; S19 goes from `s19From` to `s19To` as the lamps go down (LAMPS_DOWN)
 * and breathes (BREATH), and S20 holds `s20` and breathes. The burst and the turn go on by STAR_RAYS from the
 * frame the star seated.
 */
export const STAR_LATER = { s11: 1, s11Drop: 1.2, s11DropRate: 3.5, s12: 1.1, s12Beat: 0.4, s12BeatRate: 7, s13: 0.8, s13Theme: 0.8, s13ThemeRate: 6, s14: 0.8, s17: 1, s17Hit: 0.6, s17After: 0.2, s17Rate: 4, s19From: 0.8, s19To: 1.5, s20: 1.5 } as const;

/**
 * The flare of the fireplace through the lens, as the approved draft has it (film.js, `fire:` in each case): its
 * strength shot by shot in the living room, and in S19 `s19Lamps` more as the lamps go down (LAMPS_DOWN). The draft
 * multiplies it by the fire's flicker and by how clear of the tree the hearth stands; those are the drawing's.
 */
export const FIRE_FLARE = { by: { S02: 0.9, S03: 0.6, S05: 0.4, S07: 0.5, S11: 1.1, S12: 1.3, S13: 0.5, S14: 0.5, S19: 0.5, S20: 1.3 }, s19Lamps: 0.8 } as const;

/**
 * The glints on the ornaments, as the approved draft has them (film.js, `glints:` in each case): their strength
 * shot by shot. In S14 they stand on the first `s14Trees` trees, a second each, and are gone on the aluminum tree,
 * whose foil sparkles instead. The draft gives each ornament its own flash by the bearing of the lens and the
 * film's seconds; that is the drawing's.
 */
export const GLINTS = { by: { S08: 0.5, S11: 0.7, S12: 1, S13: 0.4, S14: 0.4, S17: 0.6 }, s14Trees: 3 } as const;

/** The dust that drifts in the air in the first two shots, as the approved draft has it (film.js, `dust:`): its strength in each. */
export const DUST = { S01: 1.7, S02: 0.5 } as const;

/**
 * The band of firelight that crosses the needles in S01, as the approved draft has it (film.js, case 'S01' and the
 * line of `fx.sweep`): it comes in at the left `from` seconds into the shot and crosses the frame in `seconds`, at
 * `strength` where it is strongest, half way over, in `colour` (red, green, blue from 0 to 1).
 */
export const SWEEP = { from: 1.5, seconds: 2.1, strength: 0.26, colour: [1, 0.78, 0.5] } as const;

/**
 * The two sparks that lead, as the approved draft has them (film.js, `st.chase`, `st.garland` and `fx.head`): the
 * chase of S03 climbs the string in `chaseSeconds`, running `chaseLead` times as fast as that so it is at the top
 * a little before the bar; the garland of S08 is drawn on in `garlandSeconds`, slow at both ends.
 */
export const HEADS = { chaseSeconds: 2, chaseLead: 1.06, garlandSeconds: 1.85 } as const;

/**
 * The pools of warm light that leak into the lens, as the approved draft has them (film.js, `leak:` in cases
 * 'S01', 'S06' and 'S10'), in the pixels of the draft's own `frame`: where each pool's middle stands, its radius,
 * its colour (red, green, blue from 0 to 1) and its strength. S01's stands off the bottom left, the fire's side.
 * S06's stands off the top right and grows by `seat` as the ball seats `seatAfter` seconds into the shot, dying
 * at `seatRate`. S10's floods the middle of the frame with the riser (RISER).
 */
export const LEAKS = {
  frame: [960, 540],
  S01: { at: [-60, 450], radius: 560, colour: [1, 0.55, 0.22], strength: 0.27 },
  S06: { at: [1040, 60], radius: 460, colour: [1, 0.68, 0.38], strength: 0.1, seat: 0.1, seatAfter: 1, seatRate: 4.5 },
  S10: { at: [480, 290], radius: 820, colour: [1, 0.8, 0.5], strength: 0.3 },
} as const;

/**
 * S10, the bar of the riser, as the approved draft has it (film.js, case 'S10'): from bar `fromBar` the surge
 * rises as the square of the seconds over `seconds`, the light flickers by `flicker` at `flickerRate` radians a
 * second of the film, and the leak and the streak go out over the last `outSeconds` before `outAt` seconds into
 * the shot, where every light goes out.
 */
export const RISER = { fromBar: 16, seconds: 1.5, flicker: 0.1, flickerRate: 31, outAt: 3.5, outSeconds: 2 / 30 } as const;

/**
 * S10, the streak that opens across the frame with the riser, as the approved draft has it (film.js, `streaks:`
 * in case 'S10'), in the pixels of the draft's frame (LEAKS.frame): its middle, its length and thickness before
 * the surge and how much the surge adds to each, its colour and its strength.
 */
export const STREAK = { at: [480, 300], length: 300, lengthMore: 760, thick: 7, thickMore: 9, colour: [1, 0.86, 0.6], strength: 0.5 } as const;

/**
 * The glint off the glass of the red ball, as the approved draft has it (film.js, `ballGlint:` in cases 'S06' and
 * 'S19'), its radius in the pixels of the draft's frame (LEAKS.frame). In S06 it stands at `strength` and grows by
 * `seat` in strength and `radiusSeat` in radius as the ball seats, by the same seat as the leak's (LEAKS.S06,
 * `seatAfter` and `seatRate`). In S19 it starts at `strength` and is gone, smoothly, `over` of the way through
 * the shot, as the lens pulls back from the ball.
 */
export const BALL_GLINT = {
  S06: { strength: 0.3, seat: 0.9, radius: 20, radiusSeat: 46 },
  S19: { strength: 0.45, over: 0.45, radius: 30 },
} as const;

/**
 * S04, the star of light on each bulb as its cut lands, as the approved draft has it (film.js, `bulbStar:` in case
 * 'S04'): a bulb `every` half second, four of them, each star dying at `rate` from its cut, with the colour and
 * the radius (in the pixels of the draft's frame, LEAKS.frame) the draft gives each bulb in turn.
 */
export const BULB_STAR = {
  every: 0.5,
  rate: 7,
  colours: [[1, 0.8, 0.5], [1, 0.3, 0.2], [1, 0.84, 0.56], [1, 0.66, 0.26]],
  radii: [70, 120, 110, 120],
} as const;

/** The cabin's stove flaring through the lens, as the approved draft has it (film.js, `stove:`): its strength in the one shot that has it. */
export const STOVE = { S17: 0.8 } as const;

/**
 * S18, the sparkle of the snow, as the approved draft has it (film.js, `snow:` in case 'S18'): a level `every`
 * half second, bare, then `dusting`, then `heavy`, each eased in over `ease` seconds with a burst of sparkle
 * dying at `burstRate`; the shimmer runs at `rate` and at `hushRate` from `hushAfter` seconds into the shot.
 */
export const SNOW_SPARKLE = { every: 0.5, dusting: 0.45, heavy: 1, ease: 0.1, burstRate: 5, rate: 1, hushRate: 0.3, hushAfter: 1.5 } as const;

/**
 * The shafts of light through the window, as the approved draft has them (film.js, `st.shaft`): their strength
 * shot by shot, as a multiplier of the room's own; 1 on every shot not named. In S19 they rise from `s19From` to
 * `s19To` as the room's lamps go down (LAMPS_DOWN), and at the end of S10 they go out with every light (RISER).
 */
export const SHAFTS = { by: { S02: 1.3, S11: 1.2, S12: 1.2, S17: 1.4, S18: 1.3, S20: 1.6 }, s19From: 1.1, s19To: 1.6 } as const;

/**
 * The width in pixels of a face of the picture of the room a ball takes for itself, in the shots that ask a wider
 * one than the ornaments' own setting (the lead's ruling of Dec 12, 10:08 PM MT). S10's lens stands in its ball: at
 * the end of the push a square of the setting's picture read wider than a pixel of the frame at the preview tier's
 * size (`ownFaceShare`, ./lens.ts; tests/film-driver.test.ts holds the mark). Only the frames drawn whole, the
 * film's capture, take it; the page's balls keep theirs.
 */
export const OWN_PICTURE_FACES: Readonly<Record<string, number>> = { S10: 1024 };

/**
 * The least count of samples a film frame is drawn with, by frame range (both ends in it), where a tier's own count
 * is too few (the lead's ruling of Dec 12, 11:22 PM MT, and decision (647) of Dec 15, 8:44 PM MT). One row, S10
 * from its first frame, for two causes:
 *  - From 840 until the ball outgrows the frame, the room behind the ball stands far out of focus under an open
 *    lens. MEASURED Dec 15 by the film's own driver: the lens is open, 15 mm across, on every frame of S10, and
 *    until frame 883 the focus stands on the room in the ball (0.33 m off at frame 878), where the room behind the
 *    ball lies metres off. MEASURED at frame 878 of the preview's size with the real units: an edge of a pale form
 *    of that room fell in four flat steps over some 30 pixels. REASONED: at the preview tier's four samples each
 *    shape of that room stood four times, one for each point on the lens. MEASURED Dec 15 at frame 878 at 4, 16
 *    and 32 samples: the form's largest step between neighbour columns is 11.9, 8.1 and 4.4 display steps, and
 *    14, 7 and 2 of its 319 columns step by over 4. So 16 samples soften it and do not yet make one soft picture
 *    of it. The bands in the glass do NOT come of the samples (they differ by 0.49 between 4 and 16, by 0.33
 *    between 16 and 32): REASONED Dec 16, they are the floor's boards mirrored in the ball.
 *  - From 886 the focus is pulled through the glass to the room in it: the room stands out of focus, and at the
 *    preview tier's four samples each shape in it stood four times, where the final tier's 32 draw one soft
 *    picture (MEASURED at frame 920 of the preview's size; the ruling of Dec 12).
 * A tier takes the larger of its own count and the row's (`filmSamples`), so the final tier, over every row, is
 * untouched.
 */
export const LEAST_SAMPLES: readonly { shot: string; from: number; to: number; samples: number }[] = [
  { shot: 'S10', from: 840, to: 930, samples: 16 },
];

/**
 * The count of samples a film frame is drawn with at a tier whose own count is `tier`: the larger of that and the
 * frame's row in LEAST_SAMPLES. A tier of one sample keeps one: it looks through the lens's middle alone
 * (lensSample, src/core/sampler.ts), so it draws nothing out of focus and no shape twice.
 */
export function filmSamples(tier: number, frame: number): number {
  if (tier <= 1) return tier;
  let most = tier;
  for (const row of LEAST_SAMPLES) if (frame >= row.from && frame <= row.to) most = Math.max(most, row.samples);
  return most;
}

/**
 * How hard the tree's light lands on the room, as the approved draft has it (film.js, `st.spill`): for each shot
 * that sets it a `base` and what a pulse adds (`more`), the pulse dying at `rate` a second; 1 on every shot not
 * named. S03: the pulse as every bulb comes on, on bar `bar`. S05: a pulse on each colour, one `every` half
 * second. S07: a pulse as each group of ornaments lands, one `every` quarter second and, from bar `fastBar`, one
 * `everyFast` eighth, dying at `rateFast`. S08: a pulse on the shot's first frame and one `second` seconds in.
 * S09: the pulse as the star lights, on bar `bar` beat `beat`. S10: the surge of the riser (RISER). S11: `drop` on
 * the drop dying at `dropRate`, and `pulse` times the beat's pulse of BURST. S12: a pulse on every beat. S13: a
 * pulse on each theme, one a second. S14: a pulse `after` seconds into the second and the third tree, as its
 * lights are back up. S17: a pulse `after` seconds in. S19: from `from` to `to` as the lamps go down (LAMPS_DOWN),
 * times the breath (BREATH). S20: `base` times the breath.
 */
export const SPILL = {
  S03: { base: 1.15, more: 1, rate: 4.5, bar: 6 },
  S05: { base: 1.3, more: 0.8, rate: 7, every: 0.5 },
  S07: { base: 1.1, more: 0.45, rate: 9, every: 0.25, fastBar: 12, everyFast: 0.125, rateFast: 14 },
  S08: { base: 1.1, more: 0.4, rate: 6, second: 1 },
  S09: { base: 1.1, more: 1.1, rate: 4.5, bar: 14, beat: 3 },
  S10: { base: 1.1, more: 0.9 },
  S11: { base: 1.25, drop: 1.7, dropRate: 3.5, pulse: 1.4 },
  S12: { base: 1.3, more: 0.6, rate: 7 },
  S13: { base: 1.3, more: 1, rate: 6 },
  S14: { base: 1.3, more: 0.8, rate: 6, after: 0.5 },
  S17: { base: 1.5, more: 0.8, rate: 4, after: 0.2 },
  S19: { from: 1.1, to: 1.45 },
  S20: { base: 1.45 },
} as const;

/**
 * The glow the bulbs lay on the tree about them, as the approved draft has it (film.js, `st.glowK`): for each shot
 * that sets it a `base` and what the shot's pulse adds (`more`); 1 on every shot not named. The pulse of each shot
 * is the one its spill rides (SPILL: the same bar, rate and step). S10: the surge of the riser. S11: `drop` on the
 * drop and `pulse` times the beat's pulse of BURST. S19: from `from` to `to` as the lamps go down (LAMPS_DOWN),
 * times the breath (BREATH). S20: `base` times the breath.
 */
export const GLOW = {
  S03: { base: 1, more: 0.35 },
  S05: { base: 1, more: 0.2 },
  S09: { base: 1, more: 0.3 },
  S10: { base: 1, more: 0.35 },
  S11: { base: 1, drop: 0.45, pulse: 0.4 },
  S12: { base: 1.05, more: 0.15 },
  S13: { base: 1, more: 0.1 },
  S14: { base: 1, more: 0.2 },
  S17: { base: 1.05, more: 0.2 },
  S19: { from: 1, to: 1.06 },
  S20: { base: 1.06 },
} as const;

/**
 * The soft haze about the bulbs, as the approved draft has it (film.js, `st.haze`): for each shot that sets it a
 * `base` and what the shot's pulse adds (`more`), the pulse being the one its spill rides (SPILL); `born` on every
 * shot not named, the value the draft's state is born with. S11: `drop` on the drop and `pulse` times the beat's
 * pulse of BURST. S19: from `from` to `to` as the lamps go down (LAMPS_DOWN), times the breath (BREATH). S20:
 * `base` times the breath.
 */
export const HAZE = {
  born: 0.5,
  by: {
    S03: { base: 0.6, more: 1 },
    S05: { base: 0.7, more: 0.5 },
    S07: { base: 0.6 },
    S08: { base: 0.6 },
    S09: { base: 0.6, more: 0.9 },
    S11: { base: 0.8, drop: 1.1, pulse: 0.7 },
    S12: { base: 0.9, more: 0.3 },
    S13: { base: 0.7, more: 0.3 },
    S14: { base: 0.7, more: 0.5 },
    S17: { base: 0.9, more: 0.4 },
    S19: { from: 0.6, to: 1.1 },
    S20: { base: 1.1 },
  },
} as const;

/**
 * The glow in the air round the tree, as the approved draft has it (film.js, `st.aura`): for each shot that sets
 * it a `base` and what the shot's pulse adds (`more`), the pulse being the one its spill rides (SPILL); `born` on
 * every shot not named, the value the draft's state is born with. S10: the surge of the riser, and at the shot's
 * end it goes out with every light (RISER). S11: `drop` on the drop and `pulse` times the beat's pulse of BURST.
 * S19: from `from` to `to` as the lamps go down (LAMPS_DOWN), times the breath (BREATH). S20: `base` times the
 * breath.
 */
export const AURA = {
  born: 0.5,
  by: {
    S03: { base: 0.6, more: 0.8 },
    S05: { base: 0.7, more: 0.5 },
    S09: { base: 0.6, more: 0.8 },
    S10: { base: 0.6, more: 0.8 },
    S11: { base: 0.8, drop: 1.3, pulse: 0.7 },
    S12: { base: 0.9 },
    S13: { base: 0.7, more: 0.6 },
    S14: { base: 0.7 },
    S17: { base: 0.9 },
    S19: { from: 0.6, to: 1 },
    S20: { base: 1 },
  },
} as const;

/**
 * How strong the room's fire burns, as the approved draft has it (film.js, `st.fireK`): for each shot that sets it
 * a `base`; `born` on every shot not named, the value the draft's state is born with. S11: `drop` more on the drop,
 * dying at the drop's rate (SPILL). S19: from `from` to `to` as the lamps go down (LAMPS_DOWN). At the end of S10,
 * which sets none before, it goes out with every light (RISER).
 */
export const FIRE = {
  born: 1,
  by: {
    S01: { base: 1.3 },
    S02: { base: 1.2 },
    S11: { base: 1.15, drop: 0.5 },
    S12: { base: 1.2 },
    S19: { from: 1.1, to: 1 },
    S20: { base: 1 },
  },
} as const;

/** S12, the Twinkle of its second bar, as the approved draft has it (film.js, case 'S12', `e2`): in from `at` seconds into the shot, over `over`. */
export const S12_TWINKLE = { at: 2.0, over: 0.2 } as const;

/**
 * How deep each bulb twinkles, as the approved draft has it (film.js, `st.twinkle`): for each shot that sets it a
 * `base`, and `more` times what rides it: in S03 the sparkle pass (BOOST), in S10 the riser's share of its bar, not
 * squared (RISER), in S12 the Twinkle of its second bar (S12_TWINKLE). `born` on every shot not named, the value the
 * draft's state is born with.
 */
export const TWINKLE = {
  born: 0.28,
  by: {
    S03: { base: 0.28, more: 0.4 },
    S04: { base: 0.45 },
    S06: { base: 0.5 },
    S10: { base: 0.5, more: 0.3 },
    S12: { base: 0.28, more: 0.4 },
    S16: { base: 0.85 },
    S17: { base: 0.45 },
    S18: { base: 0.45 },
    S19: { base: 0.2 },
    S20: { base: 0.2 },
  },
} as const;

/**
 * The sparks on the bulbs, as the approved draft has them (film.js, `st.spark`): for each shot that sets it a
 * `base`, and `more` times what rides it, as the twinkle's does (TWINKLE). S18: `hush` from the hush of the snow's
 * sparkle on (SNOW_SPARKLE). `born` on every shot not named, the value the draft's state is born with.
 */
export const SPARK = {
  born: 0,
  by: {
    S03: { base: 0, more: 1.4 },
    S06: { base: 0.22 },
    S10: { base: 0.5, more: 1.5 },
    S11: { base: 0.7 },
    S12: { base: 0, more: 1.6 },
    S16: { base: 1 },
    S17: { base: 1 },
    S18: { base: 0.8, hush: 0.2 },
  },
} as const;

/**
 * The band of light that climbs the string on Chase, as the approved draft has it (film.js, case 'S12', `st.wave`,
 * `st.waveK` and `st.waveP`): in S12 the bulbs follow it by `depth`, in over the shot's first `in` seconds and out
 * over `out` seconds from `outAt`, before Twinkle; `bands` bands stand on the string and each climbs its own length
 * every beat. `born` on every other shot, the values the draft's state is born with.
 */
export const WAVE = {
  born: { wave: 0, waveK: 31.4, wavePhase: 0 },
  S12: { depth: 0.92, in: 0.15, outAt: 1.85, out: 0.15, bands: 5 },
} as const;

/**
 * How wide each bulb's glow stands, as the approved draft has it (film.js, `st.halo`): in S19 from `up` with the
 * room's lamps up to `down` with them down, by the lamps' own going down (LAMPS_DOWN); in S20 `base`. `born` on
 * every shot not named, the value the draft's state is born with.
 */
export const HALO = {
  born: 3,
  by: {
    S19: { down: 3.9, up: 3 },
    S20: { base: 3.9 },
  },
} as const;

/**
 * How bright the ornaments stand, as the approved draft has it (film.js, `st.ornDim`): in S19 from `up` with the
 * room's lamps up to `down` with them down, by the lamps' own going down (LAMPS_DOWN); in S20 `base`. `born` on
 * every shot not named, the value the draft's state is born with.
 */
export const ORN_DIM = {
  born: 1,
  by: {
    S19: { down: 0.62, up: 1 },
    S20: { base: 0.62 },
  },
} as const;

/**
 * The colour wheel's light on the aluminum tree, as the approved draft has it (film.js, `st.wheelAmb`): the share
 * for each shot that sets it; in S14 from the aluminum tree's coming in alone (ALUMINUM_SWAP). `none` on every
 * other frame: the draft's state is not born with the word and it reads it as 0 (film.js, `st.wheelAmb || 0`).
 */
export const WHEEL_AMB = { none: 0, by: { S14: 0.55, S15: 0.6, S16: 0.6 } } as const;

/**
 * The silver light the aluminum tree stands in, as the approved draft has it (film.js, `st.silver`): the value for
 * each shot that sets it; in S14 from the aluminum tree's coming in alone (ALUMINUM_SWAP). `none` on every other
 * frame: the draft's state is not born with the word and it reads it as 0 (film.js, `st.silver || 0`).
 */
export const SILVER = { none: 0, by: { S14: 0.25, S15: 0.55, S16: 0.7 } } as const;

/**
 * The swell of the one bulb of the close-up, S04, as the approved draft has it (film.js, case 'S04', `st.bulbPop`):
 * `more` above the value it is born with as each bulb's cut lands, dying at `rate`, on the beats of the bulb's star
 * (BULB_STAR). `born` on every other shot, the value the draft's state is born with.
 */
export const BULB_POP = { born: 1, S04: { more: 1, rate: 8 } } as const;

/**
 * The lift of the bulbs above their steady glow, as the approved draft has it (film.js, `st.boost`, less the 1 it
 * is born with): for each shot that sets it a `base` and what the shot's pulse adds (`more`); nothing on every
 * shot not named. The pulse of each shot is the one its spill rides (SPILL: the same bar, rate and step). S03: and
 * a sparkle pass of `pass` from bar `passBar` beat `passBeat`, in over `passIn` seconds and out over `passOut`
 * from `passHold` seconds on. S04: `more` as each bulb's cut lands, dying as the star of light on the bulb does
 * (BULB_STAR). S06: `first` on the shot's first frame, `third` and `fourth` at `thirdAfter` and `fourthAfter`
 * seconds, each dying at `rate`, and `seat` as the ball seats (LEAKS.S06, its second and its rate). S07: `more`
 * until the sixteenths start, `moreFast` from there. S09 is STAR_PULSE. S11: `drop` on the drop and `pulse` times
 * the beat's pulse of BURST. S19: `to` times how far down the lamps are (LAMPS_DOWN), 0.3395 at their lowest. The draft multiplies S19's and
 * S20's by the breath of Fade (BREATH); the lift has it not, for the bulbs breathe by their motion (`motion`,
 * `lightClock`), and it is not to be counted twice.
 */
export const BOOST = {
  S03: { more: 0.9, pass: 0.25, passBar: 6, passBeat: 3, passIn: 0.12, passHold: 0.6, passOut: 0.4 },
  S04: { more: 0.3 },
  S05: { more: 0.4 },
  S06: { first: 0.12, seat: 0.22, third: 0.1, thirdAfter: 2, fourth: 0.08, fourthAfter: 3, rate: 6 },
  S07: { more: 0.24, moreFast: 0.12 },
  S08: { more: 0.3 },
  S10: { more: 1.1 },
  S11: { drop: 1.3, pulse: 1 },
  S12: { base: 0.15, more: 0.3 },
  S13: { more: 0.3 },
  S14: { more: 0.5 },
  S17: { base: 0.1, more: 0.6 },
  S19: { to: 0.35 },
  S20: { base: 0.35 },
} as const;

/**
 * A new colour's climb over the old one, as the approved draft has it (film.js, `st.swap`; `tree.js` draws a bulb
 * in the new colour where its place on the string is under the line, in the old colour above it): the line stands
 * `over` times the share of the swap's seconds gone, so it is at the top a little before they are up. S13: each
 * theme after the first over `s13` seconds, the colour of the theme before still lit above the line, so the tree is
 * lit whole on every frame. S05: each colour after the first over `s05` seconds, the same way. S14: on the second
 * and the third tree the lights race back up the new tree over `s14` seconds, by the same sum (film.js,
 * `st.chase`), with nothing lit above the line; the first bulb is lit on the swap's own frame, as the draft's
 * drawing lights it (`tree.js`, `step(aData.x, uChase)`).
 */
export const SWAP = { over: 1.2, s13: 0.36, s05: 0.3, s14: 0.5 } as const;

/**
 * The room's lamps, as the approved draft has them (film.js, `st.lamp`), a share of their own setting. S19: down by
 * `depth` over `seconds` from the shot's first frame. S20 and S21: `held`. At the end of S10 they go out with every
 * light (RISER). Whole on every other frame, the value the draft's state is born with.
 */
export const LAMPS_DOWN = { depth: 0.97, seconds: 1.3, held: 0.03 } as const;

/**
 * The breath of the lights on Fade, as the approved draft has it (film.js, `breath`): `depth` either side of 1, one
 * swell every `seconds` seconds, at its height on bar `fullBar` beat `fullBeat`, eased in over `ease` seconds from
 * bar `fromBar` beat `fromBeat`.
 */
export const BREATH = { depth: 0.16, seconds: 2, fullBar: 30, fullBeat: 3, fromBar: 29, fromBeat: 3, ease: 1.5 } as const;

/**
 * The sparkle an ornament lands with, S07, as the approved draft has it (film.js, case 'S07' and the line of
 * `fx.pops`): `share` of the ornaments sparkle, each for `seconds` from the moment it lands, the sparkle falling in a
 * straight line from 1 to 0.
 */
export const POPS = { share: 1, seconds: 0.36 } as const;

/**
 * The band of light that wipes across the tree on a new theme, S13, as the approved draft has it (film.js, case
 * 'S13' and the line of `fx.wipe`): on every theme after the first the band crosses the tree from left to right in
 * `seconds`, with a strength of `strength` at the middle of its way that rises and falls as the sine of a half turn.
 */
export const WIPE = { seconds: 0.45, strength: 0.26 } as const;

/**
 * The colour wheel of the studio, as the approved draft has it (film.js, `WH` and `wheelCol`): it shows each of its
 * four `colours` for `seconds` of the film, in this order and round again from the film's start, holding the colour
 * for `hold` of that time and easing to the next over the rest.
 */
export const WHEEL = { colours: [[1, 0.22, 0.16], [1, 0.68, 0.16], [0.2, 1, 0.38], [0.25, 0.42, 1]], seconds: 0.5, hold: 0.72 } as const;

/** The wheel's colour at a second of the film: red, green and blue from 0 to 1. The draft's `wheelCol`, sum for sum. */
export function wheelColour(seconds: number): [number, number, number] {
  const p = seconds / WHEEL.seconds + 1e-4;
  const i = Math.floor(p);
  const k = smooth((p - i - WHEEL.hold) / (1 - WHEEL.hold));
  const from = WHEEL.colours[i % WHEEL.colours.length]!;
  const to = WHEEL.colours[(i + 1) % WHEEL.colours.length]!;
  return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k];
}

/**
 * The wide shot of the aluminum tree in the studio, S15, as the approved draft has it (film.js, case 'S15'): the
 * wheel's beam flares by `beamFlare` at `beamAfter` seconds into the shot, as the whip pan lands, dying at `beamRate`
 * a second; the foil sparkles at `foil`, the star's rays stand at `star` and the wheel's own glow at `wheelFlare`.
 */
export const STUDIO_WIDE = { beamFlare: 0.9, beamAfter: 0.2, beamRate: 4, foil: 1.4, star: 1, wheelFlare: 1 } as const;

/**
 * The aluminum tree as it comes in at the end of S14, as the approved draft has it (film.js, case 'S14', `i === 3`):
 * from the swap numbered `swap`, the first tree being 0, the foil sparkles at `foil` in the wheel's colour of the
 * frame, and the ornaments' glints are gone (GLINTS).
 */
export const ALUMINUM_SWAP = { swap: 3, foil: 1 } as const;

/**
 * The close-up of the foil needles, S16, as the approved draft has it (film.js, case 'S16'): glints run along the
 * needles at a strength of `foilMacro`, in the wheel's colour of the frame.
 */
export const FOIL_MACRO = { foilMacro: 1 } as const;

/** How fast the photo's white flash dies away, a second: the approved Film Draft 02's own rate (its film.js). */
export const PHOTO_FLASH_RATE = 9;
/**
 * The flash's colour of 255, as the approved draft adds it to its picture (film.js): white for the photo, a warm white
 * for a cue. The look's `flash` is the share of it that is added.
 */
export const FLASH_COLOUR = { photo: [255, 255, 255], cue: [255, 236, 200] } as const;

/**
 * The stand-in lights' own measures, in seconds of the clock they are handed (src/world/lights/standin.ts,
 * motionLevel): one swell of Fade, which is at its brightest where the clock is a whole number of them, and one climb
 * of the Chase's band, which is at the bottom of the string where the clock is a whole number of them.
 */
export const FADE_SWELL_CLOCK = 4;
export const CHASE_CLIMB_CLOCK = 3;

/**
 * The Fade's clock at a time of the film, in seconds of the lights' own motion. The cut asks for the swell at its
 * brightest on the photo and on the cue before it in the photo's shot (cut/SHOTS.md, S19 and S20), so one swell lasts
 * from that cue to the photo, a bar, and the photo is the clock's 0. Before the first swell that fits whole between
 * the first frame of the Fade (S19) and the photo, the clock waits at that swell's start, the lights at their
 * brightest, so no light drops on the cut into S19. Nothing here types a frame: both times are the timeline's.
 */
export function fadeClock(timeline: Timeline, seconds: number): number {
  const fps = timeline.grid.fps;
  const s20 = timeline.shots.find((x) => x.code === 'S20');
  if (!s20 || s20.cues.length < 2) return seconds;
  const snap = s20.cues[s20.cues.length - 1]!.frame / fps;
  const swell = snap - s20.cues[s20.cues.length - 2]!.frame / fps;
  if (!(swell > 0)) return seconds;
  const from = (timeline.shots.find((x) => x.code === 'S19') ?? s20).startFrame / fps;
  const first = snap - Math.floor((snap - from) / swell + 1e-9) * swell;
  return (FADE_SWELL_CLOCK * (Math.min(snap, Math.max(first, seconds)) - snap)) / swell;
}

/**
 * The light show (LIGHT_SHOW_SHOTS, src/film/cut.ts; the lead's decisions (784), point 4, and (790) of Dec 16): the
 * finished tree of the living room with the room's lamps low, and on the strand the colours and the motions of the
 * release, one look a cue.
 *  - `lamps`: the room's lamps through the show, a share of their own setting; they go down over `downSeconds` as
 *    the show begins and come up over `upSeconds` from its last cue. The fire stays.
 *  - `climb`: a new colour climbs the strand over the one before in this many seconds, 9 frames of the grid, S05's.
 *  - `chaseBeats`, `fadeBeats`: Chase runs the strand once and Fade breathes once in this many beats; `twinkle`:
 *    Twinkle runs at this many times the film's seconds, so that its sparkle reads in a wide.
 *  - `chaseClock`, `fadeClock`: how many seconds of the lights' clock one run of the chase and one breath of the
 *    fade take on the strand of the release, whose motions read (the look word `showmotion`: lookSettings.lights
 *    .motionTrial, chase.seconds and fade.seconds, both 2). The two pairs must stay equal.
 *  - `hold`: what a colour that needs it holds of the bulbs' light, and with it of the glow the room is told (the
 *    lead's decision (810) of Dec 16, points 4 and 5). `lift` stands in the place of the standing lift and its
 *    pulse; `share` is the strand's share of its own light (the look's `master`). A custom colour takes no lift,
 *    so the room is told the app's own strength of 1 and its wall stays a wall in coloured light. Cool White takes
 *    no lift and shines at a share, that the needles keep their own green. Every other colour takes the standing
 *    lift whole.
 *  - `near`: how many times the strand's own light a close shot of the show takes, where the few bulbs in its frame
 *    leave it dark (the lead's decision (825) of Dec 16, point 5): S15, the ball, whose frame is the ball's dark glass.
 *  - `standsAs`: the shot whose standing light the show's shots take (the tables of the approved draft): S12, the
 *    same tree whole in the same room, with its pulse of the bulbs on every beat.
 */
export const SHOW = { lamps: 0.25, downSeconds: 0.25, upSeconds: 0.5, climb: 0.3, chaseBeats: 2, fadeBeats: 2, chaseClock: 2, fadeClock: 2, twinkle: 2, standsAs: 'S12', near: { S15: 2 }, hold: { custom: { lift: 0, share: 1 }, cool: { lift: 0, share: 0.65 } } as Readonly<Record<string, { lift: number; share: number }>> } as const;

/** What a cue of the light show asks of the strand. */
export interface ShowCue {
  /** The colour set, by catalogue id; null is the theme's own. */
  colour: string | null;
  /** The custom colour as #RRGGBB, where the cue names the custom set and its six digits. */
  custom: string | null;
  /** The motion, by catalogue id; null is the theme's own. */
  motion: string | null;
  /** How many times the motion's own pace it runs at: 2 where the cue says twice or double, a half where it says half as fast, 1 else. */
  pace: number;
  /** Where on the strand the Chase's band stands on the cue's own frame, a share of the strand from its foot: the number before "of the strand", 0 else. */
  from: number;
}

/** The strand as the show finds it and leaves it: the theme's own colour, steady. */
const SHOW_HOME: ShowCue = { colour: null, custom: null, motion: null, pace: 1, from: 0 };

/**
 * A cue of the light show, read: the light colour and the motion its words name in the catalogue's own names
 * (namedIn), the six digits after a # for the custom set, the pace, and where the Chase's band starts.
 */
export function showCue(words: string, cat: Pick<Catalogue, 'lightColours' | 'lightMotions'>): ShowCue {
  const colour = namedIn(words, cat.lightColours)?.id ?? null;
  const digits = /#([0-9a-fA-F]{6})\b/.exec(words);
  return {
    colour,
    custom: colour === 'custom' && digits ? `#${digits[1]!.toUpperCase()}` : null,
    motion: namedIn(words, cat.lightMotions)?.id ?? null,
    pace: /\b(twice|double)\b/i.test(words) ? 2 : /\bhalf as fast\b/i.test(words) ? 0.5 : 1,
    from: Number(/\bfrom (0?\.\d+) of the strand\b/i.exec(words)?.[1] ?? 0),
  };
}

/** The Light line of S17 in the cut (cut/SHOTS.md), as far as the strand goes. */
export const CABIN_LIGHT = 'cool white lights twinkle';
/** The theme that carries the tree S17 shows, "a snow-dusted blue spruce", by its name in the catalogue. */
export const CABIN_THEME = 'Winter White';

/**
 * The catalogue entry a cue names: the one whose whole name the cue's words hold, the longest when several do. With
 * `byLastWord` an entry also counts when the words hold the last word of its name (the cut says "C9" for Classic C9);
 * a whole name still wins.
 */
export function namedIn<T extends { id: string; name: string }>(words: string, list: readonly T[], byLastWord = false): T | null {
  const text = words.toLowerCase();
  const said = text.split(/[^a-z0-9]+/);
  let best: T | null = null;
  let bestScore = 0;
  for (const item of list) {
    const name = item.name.toLowerCase();
    const score = text.includes(name) ? 1000 + name.length : byLastWord && said.includes(name.split(' ').pop()!) ? name.length : 0;
    if (score > bestScore) { best = item; bestScore = score; }
  }
  return best;
}

/**
 * The look of one shot, `local` seconds into it. `seconds` is the film's own time when the caller has it, so that the
 * lights' clock is that very number and loses no digit; left out, it is the shot's start and `local`. `overStar`
 * tells, for a look whose room and tree are set, how many metres there are from the seated star's top to the
 * ceiling: the scene's driver gives it, since it knows the design, and it is asked only while the star falls. Left
 * out, the star falls from the draft's own height, as if under no ceiling.
 */
export function shotLook(timeline: Timeline, shot: TimedShot, local: number, config: Pick<Config, 'catalogue' | 'defaults'>, seconds?: number, overStar?: (look: FilmLook) => number): FilmLook {
  const cat: Catalogue = config.catalogue;
  const fps = timeline.grid.fps;
  const beat = 60 / timeline.grid.bpm;
  const length = shot.frames / fps;
  const at = (cue: TimedCue): number => (cue.frame - shot.startFrame) / fps;
  /** The newest cue that has landed, its place in the shot and how long ago it landed. */
  let index = -1;
  for (const cue of shot.cues) if (at(cue) <= local + 1e-9) index = cue.index;
  const cue = index >= 0 ? shot.cues[index]! : null;
  const age = cue ? local - at(cue) : 0;
  const ageOf = (i: number): number => (shot.cues[i] ? local - at(shot.cues[i]!) : -1);
  const gapAfter = (i: number): number => (shot.cues[i] ? (shot.cues[i + 1] ? at(shot.cues[i + 1]!) : length) - at(shot.cues[i]!) : length);

  const look: FilmLook = {
    shot: shot.code,
    room: shot.room ?? config.defaults.room,
    theme: config.defaults.theme,
    species: null,
    snow: null,
    bulb: null,
    motion: null,
    edit: null,
    strands: [{ colour: null, from: 0, to: 1 }],
    master: 1,
    lightColour: null,
    ornaments: 1,
    garland: true,
    topper: true,
    topperGlow: true,
    topperAbove: 0,
    topperTurn: 0,
    base: true,
    lamps: 1,
    dark: 0,
    flash: 0,
    lift: 0,
    turn: 0,
    heldAt: null,
    print: null,
    card: 0,
    cardSeconds: 0,
    lightClock: 0,
    roomLight: { shafts: 1, spill: 1, fire: FIRE.born },
    treeLight: { glow: 1, haze: HAZE.born, aura: AURA.born, twinkle: TWINKLE.born, spark: SPARK.born, wave: WAVE.born.wave, waveK: WAVE.born.waveK, wavePhase: WAVE.born.wavePhase, halo: HALO.born, ornDim: ORN_DIM.born, wheelAmb: WHEEL_AMB.none, silver: SILVER.none, pop: BULB_POP.born },
    fx: { burst: 0, burstTurn: 0, star: 0, starBurst: 0, starTurn: 0, pops: 0, pop: 0, wipe: 0, wipeAt: 0, wheel: [0, 0, 0], beamFlare: 0, wheelFlare: 0, foil: 0, foilMacro: 0, fire: 0, glints: 0, dust: 0, sweep: 0, sweepAt: 0, head: null, headAt: 0, leak: 0, leakAt: [0, 0], leakRadius: 0, leakColour: [0, 0, 0], streak: 0, streakLength: 0, streakThick: 0, ballGlint: 0, ballGlintRadius: 0, bulbStar: 0, bulbStarRadius: 0, bulbStarColour: [0, 0, 0], stove: 0, snowLevel: 0, snowBurst: 0, snowRate: 0, snowFlakes: false },
  };
  const bare = (): void => { look.strands = []; look.master = 0; look.ornaments = 0; look.garland = false; look.topper = false; look.base = false; };
  const lit = (): void => { look.ornaments = 0; look.garland = false; look.topper = false; look.base = false; };
  /** The newest colour racing up the strand from the bottom, the one before it still lit above the line. */
  const race = (now: string | null, before: string | null, share: number): void => {
    const k = clamp01(share);
    look.lightColour = now;
    // A line within the rounding of the sums of the top is at the top.
    look.strands = k >= 1 - 1e-9 || before === now ? [{ colour: now, from: 0, to: 1 }] : k <= 0 ? [{ colour: before, from: 0, to: 1 }] : [{ colour: now, from: 0, to: k }, { colour: before, from: k, to: 1 }];
  };

  /** S11, the pulse of light on the beat (BURST), which the star's rays take whole (STAR_LATER). */
  let beatPulse = 0;
  /** The light show: what the look before and the cue's own hold of the bulbs' light (SHOW.hold), and how far the new one has climbed. */
  let showHold: { before: { lift: number; share: number } | null; now: { lift: number; share: number } | null; line: number } | null = null;
  switch (shot.code) {
    case 'S01':
      // Picture fades in from black at the film's own pace (FADES.opens).
      bare();
      // The strand is on the spray and lit, warm and steady (S01_STRAND): a bulb or two in the frame light the
      // needles (the lead's decision (800) of Dec 16, point 4). Nothing else hangs. S02 cuts to the tree bare.
      look.strands = [{ colour: S01_STRAND.colour, from: 0, to: 1 }];
      look.master = S01_STRAND.share;
      look.motion = S01_STRAND.motion;
      look.dark = shownDark(1 - smooth(local / FADES.opens));
      // Dust in the air, and the band of firelight that crosses the needles (DUST, SWEEP).
      look.fx.dust = DUST.S01;
      look.fx.sweepAt = clamp01((local - SWEEP.from) / SWEEP.seconds);
      look.fx.sweep = SWEEP.strength * exact.sin(Math.PI * look.fx.sweepAt);
      break;
    case 'S02':
      bare();
      look.fx.dust = DUST.S02;
      break;
    case 'S03':
      // The first bulb lights and the chase climbs the string at the draft's rate, a little ahead of the bar, so it
      // is at the top just before the second cue (HEADS); every bulb pulses on that cue; then twinkle.
      lit();
      look.strands = [{ colour: null, from: 0, to: clamp01(Math.max(0.0025, (local / HEADS.chaseSeconds) * HEADS.chaseLead)) }];
      if (ageOf(2) >= 0) look.motion = 'twinkle';
      // The spark at the head of the chase, until the chase is at the top on the second cue (HEADS).
      if (ageOf(1) < 0) {
        look.fx.head = 'chase';
        look.fx.headAt = clamp01((local / HEADS.chaseSeconds) * HEADS.chaseLead);
      }
      break;
    case 'S04':
    {
      // The strand in four states, one a cue (the release has one bulb, Micro; the lead's decision (790), point 6):
      // a colour and a motion by the cue's own words (showCue), whole as its cut lands, each with its flare.
      lit();
      const said = cue ? showCue(cue.do, cat) : SHOW_HOME;
      look.motion = said.motion;
      look.lightColour = said.colour;
      look.strands = [{ colour: said.colour, ...(said.custom ? { custom: said.custom } : {}), from: 0, to: 1 }];
      break;
    }
    case 'S05': {
      // One colour set a cue, racing up the string from the bottom at the draft's rate (SWAP).
      lit();
      const colourOf = (i: number): string | null => (shot.cues[i] ? (namedIn(shot.cues[i]!.do, cat.lightColours)?.id ?? null) : null);
      race(colourOf(index), index > 0 ? colourOf(index - 1) : colourOf(index), index > 0 ? SWAP.over * clamp01(age / SWAP.s05) : 1);
      break;
    }
    case 'S06':
      // The first ornament seats on its cue with a glint off the glass (BALL_GLINT, after the switch).
      lit();
      look.ornaments = ageOf(1) >= 0 ? 1e-6 : 0;
      break;
    case 'S07': {
      // Ornaments pop on: a group every eighth up to the second cue, every sixteenth after it, the last on the third.
      look.garland = false;
      look.topper = false;
      look.base = false;
      const first = Math.max(1, Math.round(gapAfter(0) / (beat / 2)));
      const second = Math.max(1, Math.round(gapAfter(1) / (beat / 4)));
      const landed = ageOf(1) >= 0 ? first + Math.min(second, Math.floor(ageOf(1) / (beat / 4) + 1e-6) + 1) : Math.min(first, Math.floor(Math.max(0, ageOf(0)) / (beat / 2) + 1e-6) + 1);
      look.ornaments = ageOf(2) >= 0 ? 1 : clamp01(landed / (first + second + 1));
      // The sparkle of landing (POPS): the seconds since the last group landed, on the same grid as `landed`. The
      // last group lands on the third cue and nothing lands after it.
      if (ageOf(0) >= 0) {
        const step = ageOf(1) >= 0 ? beat / 4 : beat / 2;
        const onGrid = ageOf(1) >= 0 ? ageOf(1) : ageOf(0);
        const since = ageOf(2) >= 0 ? ageOf(2) : Math.max(0, onGrid - Math.floor(onGrid / step + 1e-6) * step);
        look.fx.pops = POPS.share;
        look.fx.pop = Math.max(0, 1 - since / POPS.seconds);
      }
      break;
    }
    case 'S08':
      look.topper = false;
      look.base = false;
      // The spark at the garland's tip as it is drawn on, and the shimmer behind it (HEADS).
      look.fx.head = 'garland';
      look.fx.headAt = easeInOut(local / HEADS.garlandSeconds);
      break;
    case 'S09':
      // The star comes down from the shot's first frame (STAR_FALL; its height and its turn are given below, with
      // the bounce that goes on after the shot), seats and lights on the second cue, with a pulse through the tree.
      // The flare that takes the cut into S10 comes up over the shot's last frames (FLASHES.flare).
      look.topper = true;
      look.topperGlow = ageOf(1) >= 0;
      look.base = false;
      {
        const way = clamp01((local - (length - FLASHES.flare.seconds)) / FLASHES.flare.seconds);
        look.flash = shownFlash(FLASHES.flare.strength * way * way * way);
      }
      // The draft's sum whole, no part of it dropped however small (the same rule as BOOST).
      look.lift = STAR_PULSE.first * exact.exp(-local * STAR_PULSE.firstRate) + (ageOf(1) >= 0 ? STAR_PULSE.strength * exact.exp(-ageOf(1) * STAR_PULSE.rate) : 0);
      // The star's rays and streak (STAR_RAYS): nothing until the star seats, then up in a tenth of a second.
      if (ageOf(1) >= 0) {
        look.fx.star = STAR_RAYS.strength * smooth(ageOf(1) / STAR_RAYS.rise);
        look.fx.starBurst = STAR_RAYS.burst * exact.exp(-STAR_RAYS.burstRate * ageOf(1));
        look.fx.starTurn = STAR_RAYS.turn + STAR_RAYS.turnRate * (shot.startFrame / fps + local);
      }
      break;
    case 'S10':
      // The lights surge all through the bar of the riser, then every light goes out: one beat of black.
      // The base and the gifts are still to come: they arrive on the drop, with S11. The flare from the star goes
      // down over the shot's first frames (FLASHES.flare).
      look.base = false;
      look.flash = shownFlash(FLASHES.flare.strength * (1 - smooth(local / FLASHES.flare.seconds)));
      // The room's lamps go out with every light at the shot's end (RISER, LAMPS_DOWN).
      look.lamps = 1 - clamp01((local - RISER.outAt + RISER.outSeconds + 1e-6) / RISER.outSeconds);
      // The strand goes out with them, through a half on the one frame between (the draft's `st.master`).
      look.master = look.lamps;
      if (look.master <= 0) look.strands = [];
      // The black comes over the same two frames and is whole through the beat: 1 less the lamps (FADES).
      look.dark = shownDark(1 - look.lamps);
      break;
    case 'S11': {
      // The drop: a flash out of the tree, then a pulse of light on each cue after it.
      look.flash = FLASHES.drop.strength * decay(local, FLASHES.drop.rate);
      // The rays out of the tree (BURST): strongest on the drop, with a pulse on every beat of the grid after the
      // first, a strong one where a cue lands on the beat and a weak one between two cues.
      const beatNow = Math.floor(local / beat + 1e-6);
      const sinceBeat = local - beatNow * beat;
      const onCue = shot.cues.some((c) => Math.abs(at(c) - beatNow * beat) < 1e-6);
      const pulse = beatNow === 0 ? 0 : (onCue ? BURST.strong : BURST.weak) * exact.exp(-sinceBeat * BURST.pulseRate);
      beatPulse = pulse;
      look.fx.burst = BURST.strength * exact.exp(-local * BURST.rate) + BURST.pulse * pulse;
      look.fx.burstTurn = BURST.turn + BURST.turnRate * local;
      break;
    }
    case 'S12':
      // Chase through the first bar, Twinkle from the second cue.
      look.motion = ageOf(1) >= 0 ? 'twinkle' : 'chase';
      break;
    case 'S13':
    case 'S14':
    case 'S15':
    case 'S16':
    case 'S17':
    case 'S18': {
      // The light show (LIGHT_SHOW_SHOTS, SHOW): the finished tree in this room, every ornament on, and one look of
      // the strand a cue, a colour and a motion by the cue's own words (showCue).
      const said = shot.cues.map((c) => showCue(c.do, cat));
      const i = Math.max(0, index);
      const now = said[i] ?? SHOW_HOME;
      // The look before: the cue's before it, and before a shot's first cue the one the shot before leaves on the
      // strand; before the show's first, the theme's own light, which S12 leaves.
      const first = shot.code === LIGHT_SHOW_SHOTS[0];
      const last = shot.code === LIGHT_SHOW_SHOTS[LIGHT_SHOW_SHOTS.length - 1];
      const shotBefore = first ? null : (timeline.shots.find((x) => x.code === LIGHT_SHOW_SHOTS[LIGHT_SHOW_SHOTS.indexOf(shot.code) - 1]) ?? null);
      const left = shotBefore && shotBefore.cues.length ? showCue(shotBefore.cues[shotBefore.cues.length - 1]!.do, cat) : SHOW_HOME;
      const before = i > 0 ? said[i - 1]! : left;
      look.motion = now.motion;
      look.lightColour = now.colour;
      // A new colour climbs the strand from the bottom over the one before, which stays lit above the line (SWAP),
      // in SHOW.climb seconds. Across a cut it stands whole on the cut's own frame; the show's first climbs in.
      const line = i > 0 || first ? clamp01(SWAP.over * clamp01(age / SHOW.climb)) : 1;
      showHold = { before: SHOW.hold[before.colour ?? ''] ?? null, now: SHOW.hold[now.colour ?? ''] ?? null, line };
      const strand = (c: ShowCue, from: number, to: number): LookStrand => ({ colour: c.colour, ...(c.custom ? { custom: c.custom } : {}), from, to });
      const same = before.colour === now.colour && before.custom === now.custom;
      look.strands = line >= 1 - 1e-9 || same ? [strand(now, 0, 1)] : line <= 0 ? [strand(before, 0, 1)] : [strand(now, 0, line), strand(before, line, 1)];
      // The room's lamps: down as the show begins, low through it, and up again from its last cue, for the hush.
      look.lamps = SHOW.lamps;
      if (first) look.lamps = 1 - (1 - SHOW.lamps) * smooth(local / SHOW.downSeconds);
      if (last && shot.cues.length && index === shot.cues.length - 1) look.lamps = SHOW.lamps + (1 - SHOW.lamps) * smooth(age / SHOW.upSeconds);
      break;
    }
    case 'S19':
      // The room lamps go down from the switch, at the draft's depth and pace (LAMPS_DOWN): the one clock every
      // light of the shot follows. The lights breathe on Fade.
      look.lamps = 1 - LAMPS_DOWN.depth * smooth(local / LAMPS_DOWN.seconds);
      look.motion = 'fade';
      break;
    case 'S20':
    case 'S21': {
      // Lights out: the lamps held low (LAMPS_DOWN). The photo is taken on the last cue of S20: a white flash, and
      // the picture holds from there on.
      look.lamps = LAMPS_DOWN.held;
      look.motion = 'fade';
      const s20 = timeline.shots.find((x) => x.code === 'S20') ?? shot;
      const snap = (s20.cues.length ? s20.cues[s20.cues.length - 1]!.frame : s20.endFrame) / fps;
      const now = shot.startFrame / fps + local;
      if (now >= snap) look.heldAt = snap;
      if (shot.code === 'S20') {
        // The flash dies away at the approved draft's own rate, and under it the held picture becomes a print.
        look.flash = decay(now - snap, PHOTO_FLASH_RATE);
        look.print = now > snap ? now - snap : null;
      } else {
        // The card dissolves in from the photo (cut/SHOTS.md, S21): the title lands over the first beat and a half,
        // and until it is whole the print stays under it, its own time running on, so the gloss ends its crossing
        // under the landing title. From the frame the card is whole it covers all, the print is gone and the shot
        // has its own lens with nothing sharp in it (src/film/cameras.ts, CARD_LANDS_BEATS). The picture fades out
        // at the draft's pace, and is black before the film's end (FADES).
        look.room = s20.room ?? config.defaults.room;
        const landed = cardLanded(local, beat);
        look.card = smooth(landed);
        look.print = landed < 1 && now > snap ? now - snap : null;
        look.cardSeconds = Math.max(0, local);
        look.dark = shownDark(smooth((local - FADES.outFrom) / FADES.outSeconds));
      }
      break;
    }
    default:
      break;
  }
  // The standing light of the frame, by the tables of the approved draft, each under its shot's code. A shot of the
  // light show reads them under the code of the shot whose tree it carries on, lit and dressed whole in this room
  // (SHOW.standsAs): its star, its fire, its glints and the bulbs' pulse on every beat.
  const lit0 = LIGHT_SHOW_SHOTS.includes(shot.code) ? SHOW.standsAs : shot.code;
  // The star's rays on the shots after the one it seats in (STAR_LATER), by the film's own seconds.
  {
    const now = shot.startFrame / fps + local;
    const barBeat = (bar: number, b: number): number => ((bar - 1) * 4 + (b - 1)) * beat;
    const breath = 1 + BREATH.depth * exact.cos((2 * Math.PI * (now - barBeat(BREATH.fullBar, BREATH.fullBeat))) / BREATH.seconds) * smooth((now - barBeat(BREATH.fromBar, BREATH.fromBeat)) / BREATH.ease);
    const hitAt = (after: number, rate: number): number => (local < after - 1e-9 ? 0 : exact.exp(-(local - after) * rate));
    /** S19, how far down the room's lamps are, 0 to LAMPS_DOWN.depth (the draft's `D`). */
    const lampsDown = LAMPS_DOWN.depth * smooth(local / LAMPS_DOWN.seconds);
    let strength: number | null = null;
    switch (lit0) {
      case 'S11': strength = STAR_LATER.s11 + STAR_LATER.s11Drop * exact.exp(-local * STAR_LATER.s11DropRate) + beatPulse; break;
      case 'S12': strength = STAR_LATER.s12 + STAR_LATER.s12Beat * exact.exp(-((local / beat + 1e-6) % 1) * beat * STAR_LATER.s12BeatRate); break;
      case 'S13': strength = STAR_LATER.s13 + STAR_LATER.s13Theme * exact.exp(-(local - Math.min(3, Math.floor(local))) * STAR_LATER.s13ThemeRate); break;
      case 'S14': strength = STAR_LATER.s14; break;
      case 'S15': strength = STUDIO_WIDE.star; break;
      case 'S17': strength = STAR_LATER.s17 + STAR_LATER.s17Hit * hitAt(STAR_LATER.s17After, STAR_LATER.s17Rate); break;
      case 'S19': strength = (STAR_LATER.s19From + (STAR_LATER.s19To - STAR_LATER.s19From) * lampsDown) * breath; break;
      case 'S20': strength = STAR_LATER.s20 * breath; break;
      default: break;
    }
    const seat = timeline.shots.find((x) => x.code === 'S09')?.cues[1];
    // The star's height over its seat and its turn (STAR_FALL): coming down in S09, and the bounce from the frame it
    // seats on, in every shot that has the star.
    if (look.topper && seat && (lit0 === 'S09' || now >= seat.frame / fps)) {
      const tau = lit0 === 'S09' ? ageOf(1) : now - seat.frame / fps;
      // Falling, it starts no higher than the room it is in has over it (starFallFrom).
      const fall = starFall(tau, tau < 0 && overStar ? starFallFrom(overStar(look)) : STAR_FALL.from);
      look.topperAbove = fall.above;
      look.topperTurn = fall.turn;
    }
    if (strength !== null && seat) {
      const seated = now - seat.frame / fps;
      look.fx.star = strength * smooth(seated / STAR_RAYS.rise);
      look.fx.starBurst = STAR_RAYS.burst * exact.exp(-STAR_RAYS.burstRate * seated);
      look.fx.starTurn = STAR_RAYS.turn + STAR_RAYS.turnRate * now;
    }
    // The fireplace's flare through the lens (FIRE_FLARE).
    const flare = (FIRE_FLARE.by as Record<string, number>)[lit0];
    if (flare !== undefined) look.fx.fire = lit0 === 'S19' ? flare + FIRE_FLARE.s19Lamps * lampsDown : flare;
    // The pools of warm light that leak into the lens, and the streak of the riser (LEAKS, RISER, STREAK).
    if (lit0 === 'S01' || lit0 === 'S06' || lit0 === 'S10') {
      const pool = LEAKS[lit0];
      look.fx.leakAt = [pool.at[0] / LEAKS.frame[0], pool.at[1] / LEAKS.frame[1]];
      look.fx.leakRadius = pool.radius / LEAKS.frame[1];
      look.fx.leakColour = pool.colour;
      look.fx.leak = pool.strength;
      if (lit0 === 'S06') look.fx.leak = LEAKS.S06.strength + LEAKS.S06.seat * hitAt(LEAKS.S06.seatAfter, LEAKS.S06.seatRate);
      if (lit0 === 'S10') {
        const rise = clamp01((now - barBeat(RISER.fromBar, 1)) / RISER.seconds);
        const surge = rise * rise;
        const flicker = 1 - RISER.flicker + RISER.flicker * exact.sin(now * RISER.flickerRate);
        const out = 1 - clamp01((local - RISER.outAt + RISER.outSeconds + 1e-6) / RISER.outSeconds);
        look.fx.leak = LEAKS.S10.strength * surge * flicker * out;
        look.fx.streak = STREAK.strength * surge * flicker * out;
        look.fx.streakLength = (STREAK.length + STREAK.lengthMore * surge) / LEAKS.frame[0];
        look.fx.streakThick = (STREAK.thick + STREAK.thickMore * surge) / LEAKS.frame[1];
      }
    }
    // The glint off the glass of the red ball (BALL_GLINT).
    if (lit0 === 'S06') {
      const seat = hitAt(LEAKS.S06.seatAfter, LEAKS.S06.seatRate);
      look.fx.ballGlint = BALL_GLINT.S06.strength + BALL_GLINT.S06.seat * seat;
      look.fx.ballGlintRadius = (BALL_GLINT.S06.radius + BALL_GLINT.S06.radiusSeat * seat) / LEAKS.frame[1];
    }
    if (lit0 === 'S19') {
      look.fx.ballGlint = BALL_GLINT.S19.strength * (1 - smooth(local / length / BALL_GLINT.S19.over));
      look.fx.ballGlintRadius = BALL_GLINT.S19.radius / LEAKS.frame[1];
    }
    // The star of light on each bulb of S04 as its cut lands (BULB_STAR).
    if (lit0 === 'S04') {
      const bulb = Math.min(BULB_STAR.radii.length - 1, Math.floor(local / BULB_STAR.every));
      look.fx.bulbStar = exact.exp(-(local - bulb * BULB_STAR.every) * BULB_STAR.rate);
      look.fx.bulbStarRadius = BULB_STAR.radii[bulb]! / LEAKS.frame[1];
      look.fx.bulbStarColour = BULB_STAR.colours[bulb]!;
    }
    // The cabin's stove through the lens (STOVE).
    if (lit0 === 'S17') look.fx.stove = STOVE.S17;
    // The sparkle of the snow in S18 (SNOW_SPARKLE).
    if (lit0 === 'S18') {
      const { every, dusting, heavy, ease, burstRate, rate, hushRate, hushAfter } = SNOW_SPARKLE;
      look.fx.snowLevel = local < every ? 0 : local < 2 * every ? dusting * smooth((local - every) / ease) : dusting + (heavy - dusting) * smooth((local - 2 * every) / ease);
      look.fx.snowBurst = hitAt(every, burstRate) + hitAt(2 * every, burstRate);
      look.fx.snowRate = local < hushAfter ? rate : hushRate;
      // The flakes fall while snow lies (the draft's `flakes: lv > 0`).
      look.fx.snowFlakes = look.fx.snowLevel > 0;
    }
    // The shafts of light through the window (SHAFTS).
    const shafts = (SHAFTS.by as Record<string, number>)[lit0];
    if (shafts !== undefined) look.roomLight.shafts = shafts;
    if (lit0 === 'S19') look.roomLight.shafts = SHAFTS.s19From + (SHAFTS.s19To - SHAFTS.s19From) * lampsDown;
    if (lit0 === 'S10') look.roomLight.shafts = 1 - clamp01((local - RISER.outAt + RISER.outSeconds + 1e-6) / RISER.outSeconds);
    // How hard the tree's light lands on the room (SPILL), by the draft's own sum for each shot.
    {
      const P = SPILL;
      /** A pulse that starts at a second of the film and dies at a rate (the draft's `hit`, on its `t`). */
      const since = (after: number, rate: number): number => (now < after - 1e-9 ? 0 : exact.exp(-(now - after) * rate));
      /** S13 and S14: which of the four themes or trees, one a second. */
      const part = Math.min(3, Math.floor(local));
      let spill: number | null = null;
      /** The shot's own pulse, what `more` multiplies (the draft's k61, kk, bk, s2, pk; in S11 its d0, the drop). */
      let pulse = 0;
      switch (lit0) {
        case 'S03': pulse = since(barBeat(P.S03.bar, 1), P.S03.rate); spill = P.S03.base + P.S03.more * pulse; break;
        case 'S05': pulse = exact.exp(-(local - Math.min(3, Math.floor(local / P.S05.every)) * P.S05.every) * P.S05.rate); spill = P.S05.base + P.S05.more * pulse; break;
        case 'S07': {
          const start = shot.startFrame / fps;
          const fast = barBeat(P.S07.fastBar, 1);
          const last = now < fast ? start + Math.floor((now - start) / P.S07.every) * P.S07.every : fast + Math.floor((now - fast) / P.S07.everyFast) * P.S07.everyFast;
          pulse = exact.exp(-(now - last) * (now < fast ? P.S07.rate : P.S07.rateFast));
          spill = P.S07.base + P.S07.more * pulse;
          break;
        }
        case 'S08': pulse = hitAt(0, P.S08.rate) + hitAt(P.S08.second, P.S08.rate); spill = P.S08.base + P.S08.more * pulse; break;
        case 'S09': { const lit = now - barBeat(P.S09.bar, P.S09.beat); pulse = lit < 0 ? 0 : exact.exp(-lit * P.S09.rate); spill = P.S09.base + P.S09.more * pulse; break; }
        case 'S10': { const rise = clamp01((now - barBeat(RISER.fromBar, 1)) / RISER.seconds); pulse = rise * rise; spill = P.S10.base + P.S10.more * pulse; break; }
        case 'S11': pulse = exact.exp(-local * P.S11.dropRate); spill = P.S11.base + P.S11.drop * pulse + P.S11.pulse * beatPulse; break;
        case 'S12': pulse = exact.exp(-((local / beat + 1e-6) % 1) * beat * P.S12.rate); spill = P.S12.base + P.S12.more * pulse; break;
        case 'S13': pulse = exact.exp(-(local - part) * P.S13.rate); spill = P.S13.base + P.S13.more * pulse; break;
        case 'S14': { const into = local - part; pulse = part > 0 && part < 3 && into >= P.S14.after - 1e-9 ? exact.exp(-(into - P.S14.after) * P.S14.rate) : 0; spill = P.S14.base + P.S14.more * pulse; break; }
        case 'S17': pulse = hitAt(P.S17.after, P.S17.rate); spill = P.S17.base + P.S17.more * pulse; break;
        case 'S19': spill = (P.S19.from + (P.S19.to - P.S19.from) * lampsDown) * breath; break;
        case 'S20': spill = P.S20.base * breath; break;
        default: break;
      }
      if (spill !== null) look.roomLight.spill = spill;
      /** A value of the tree's own light by its table: the draft's sum for the shot, or null where the draft leaves it be. */
      const ofTree = (table: Record<string, { base?: number; more?: number; drop?: number; pulse?: number; from?: number; to?: number }>): number | null => {
        const row = table[lit0];
        if (!row) return null;
        if (lit0 === 'S19') return (row.from! + (row.to! - row.from!) * lampsDown) * breath;
        if (lit0 === 'S20') return row.base! * breath;
        if (lit0 === 'S11') return row.base! + row.drop! * pulse + row.pulse! * beatPulse;
        return row.more === undefined ? row.base! : row.base! + row.more * pulse;
      };
      // The lift of the bulbs (BOOST): the draft's boost less 1. S09's stands as its own case set it (STAR_PULSE).
      {
        const B = BOOST;
        switch (lit0) {
          case 'S03': {
            const pass = now - barBeat(B.S03.passBar, B.S03.passBeat);
            look.lift = B.S03.more * pulse + B.S03.pass * (pass < 0 ? 0 : smooth(pass / B.S03.passIn) * (1 - smooth((pass - B.S03.passHold) / B.S03.passOut)));
            break;
          }
          case 'S04': look.lift = B.S04.more * exact.exp(-(local - Math.min(BULB_STAR.radii.length - 1, Math.floor(local / BULB_STAR.every)) * BULB_STAR.every) * BULB_STAR.rate); break;
          case 'S05': look.lift = B.S05.more * pulse; break;
          case 'S06': look.lift = B.S06.first * hitAt(0, B.S06.rate) + B.S06.seat * hitAt(LEAKS.S06.seatAfter, LEAKS.S06.seatRate) + B.S06.third * hitAt(B.S06.thirdAfter, B.S06.rate) + B.S06.fourth * hitAt(B.S06.fourthAfter, B.S06.rate); break;
          case 'S07': look.lift = (now < barBeat(P.S07.fastBar, 1) ? B.S07.more : B.S07.moreFast) * pulse; break;
          case 'S08': look.lift = B.S08.more * pulse; break;
          case 'S10': look.lift = B.S10.more * pulse; break;
          case 'S11': look.lift = B.S11.drop * pulse + B.S11.pulse * beatPulse; break;
          case 'S12': look.lift = B.S12.base + B.S12.more * pulse; break;
          case 'S13': look.lift = B.S13.more * pulse; break;
          case 'S14': look.lift = B.S14.more * pulse; break;
          case 'S17': look.lift = B.S17.base + B.S17.more * pulse; break;
          case 'S19': look.lift = B.S19.to * lampsDown; break;
          case 'S20': look.lift = B.S20.base; break;
          default: break;
        }
      }
      // The light show holds the bulbs' light under a colour that needs it (SHOW.hold), passing from the look
      // before to the cue's own as the new colour climbs the strand.
      if (showHold) {
        const { before, now: own, line } = showHold;
        look.lift = (before ? before.lift : look.lift) * (1 - line) + (own ? own.lift : look.lift) * line;
        look.master = (before ? before.share : 1) * (1 - line) + (own ? own.share : 1) * line;
        // A close shot that stands dark takes more of the strand's own light (SHOW.near).
        look.master *= (SHOW.near as Record<string, number>)[shot.code] ?? 1;
      }
      // The glow the bulbs lay on the tree about them (GLOW).
      look.treeLight.glow = ofTree(GLOW) ?? 1;
      // The soft haze about the bulbs (HAZE).
      look.treeLight.haze = ofTree(HAZE.by) ?? HAZE.born;
      // The glow in the air round the tree (AURA). At the end of S10 it goes out with every light, as the shafts do.
      look.treeLight.aura = ofTree(AURA.by) ?? AURA.born;
      if (lit0 === 'S10') look.treeLight.aura *= 1 - clamp01((local - RISER.outAt + RISER.outSeconds + 1e-6) / RISER.outSeconds);
      // How strong the room's fire burns (FIRE). At the end of S10 it goes out with every light, as the shafts do.
      {
        const row = (FIRE.by as Record<string, { base?: number; drop?: number; from?: number; to?: number }>)[lit0];
        if (row) look.roomLight.fire = lit0 === 'S19' ? row.from! + (row.to! - row.from!) * lampsDown : row.base! + (row.drop ?? 0) * pulse;
        if (lit0 === 'S10' && local >= RISER.outAt - RISER.outSeconds - 1e-6) look.roomLight.fire = 1 - clamp01((local - RISER.outAt + RISER.outSeconds + 1e-6) / RISER.outSeconds);
      }
      /**
       * What the bulbs' twinkle and their sparks ride: the sparkle pass of S03 (BOOST; the draft's `pass`), the
       * riser's share of its bar in S10, not squared (RISER; its `sk`), the Twinkle of S12's second bar (S12_TWINKLE;
       * its `e2`).
       */
      let rider = 0;
      if (lit0 === 'S03') {
        const pass = now - barBeat(BOOST.S03.passBar, BOOST.S03.passBeat);
        rider = pass < 0 ? 0 : smooth(pass / BOOST.S03.passIn) * (1 - smooth((pass - BOOST.S03.passHold) / BOOST.S03.passOut));
      } else if (lit0 === 'S10') rider = clamp01((now - barBeat(RISER.fromBar, 1)) / RISER.seconds);
      else if (lit0 === 'S12') rider = smooth((local - S12_TWINKLE.at) / S12_TWINKLE.over);
      /** A value by its table: the shot's `base` and `more` times what rides it, or null where the draft leaves it be. */
      const riding = (table: Record<string, { base: number; more?: number }>): number | null => {
        const row = table[lit0];
        return row ? row.base + (row.more ?? 0) * rider : null;
      };
      // How deep each bulb twinkles (TWINKLE).
      look.treeLight.twinkle = riding(TWINKLE.by) ?? TWINKLE.born;
      // The sparks on the bulbs (SPARK). In S18 they fall to the hush with the snow's sparkle (SNOW_SPARKLE).
      look.treeLight.spark = riding(SPARK.by) ?? SPARK.born;
      if (lit0 === 'S18' && local >= SNOW_SPARKLE.hushAfter) look.treeLight.spark = SPARK.by.S18.hush;
      // The band of light that climbs the string in S12 (WAVE).
      if (lit0 === 'S12') {
        const W = WAVE.S12;
        look.treeLight.wave = W.depth * smooth(local / W.in) * (1 - smooth((local - W.outAt) / W.out));
        look.treeLight.waveK = 2 * Math.PI * W.bands;
        look.treeLight.wavePhase = (2 * Math.PI * local) / beat;
      }
      /** A value that goes with the room's lamps in S19, from `up` to `down` as they go down, and stands at `base` in S20; null on every other shot. */
      const byLamps = (table: { S19: { down: number; up: number }; S20: { base: number } }): number | null =>
        lit0 === 'S19' ? table.S19.down + (table.S19.up - table.S19.down) * (1 - lampsDown) : lit0 === 'S20' ? table.S20.base : null;
      // How wide each bulb's glow stands (HALO).
      look.treeLight.halo = byLamps(HALO.by) ?? HALO.born;
      // How bright the ornaments stand (ORN_DIM).
      look.treeLight.ornDim = byLamps(ORN_DIM.by) ?? ORN_DIM.born;
      /** A value of the aluminum tree's by its table: the shot's own, in S14 from the tree's coming in alone (ALUMINUM_SWAP); null on every other frame. */
      const onAluminum = (table: Record<string, number>): number | null => {
        const value = table[lit0];
        return value === undefined || (lit0 === 'S14' && Math.floor(local) < ALUMINUM_SWAP.swap) ? null : value;
      };
      // The colour wheel's light on the aluminum tree (WHEEL_AMB).
      look.treeLight.wheelAmb = onAluminum(WHEEL_AMB.by) ?? WHEEL_AMB.none;
      // The silver light the aluminum tree stands in (SILVER).
      look.treeLight.silver = onAluminum(SILVER.by) ?? SILVER.none;
      // The swell of the bulb in the close-up of S04 as its cut lands (BULB_POP), on the beats of its star (BULB_STAR).
      if (lit0 === 'S04') {
        const bulb = Math.min(BULB_STAR.radii.length - 1, Math.floor(local / BULB_STAR.every));
        look.treeLight.pop = BULB_POP.born + BULB_POP.S04.more * exact.exp(-(local - bulb * BULB_STAR.every) * BULB_POP.S04.rate);
      }
    }
    // The glints on the ornaments (GLINTS).
    const glints = (GLINTS.by as Record<string, number>)[lit0];
    if (glints !== undefined) look.fx.glints = lit0 === 'S14' && Math.floor(local) >= GLINTS.s14Trees ? 0 : glints;
  }
  // The band of S12's own chase is not the show's: there the strand's motion is the cue's.
  if (lit0 !== shot.code) look.treeLight.wave = 0;
  // From the photo on the picture is held, and the light over it and the room's lights with it: the draft asks for its
  // whole state at the photo's own second from there to the film's end (film.js, `tg = SNAP` and `state(tg)`).
  if (look.heldAt !== null && shot.startFrame / fps + local > look.heldAt + 1e-9) {
    const s20 = timeline.shots.find((x) => x.code === 'S20');
    if (s20) {
      const photo = shotLook(timeline, s20, look.heldAt - s20.startFrame / fps, config, look.heldAt);
      look.fx = photo.fx;
      look.roomLight = photo.roomLight;
      look.treeLight = photo.treeLight;
      look.lift = photo.lift;
    }
  }
  // The lights' clock (see `lightClock`): the picture's own time, held from the photo on, but for Fade and Chase.
  const filmNow = look.heldAt ?? seconds ?? shot.startFrame / fps + local;
  look.lightClock = look.motion === 'fade' ? fadeClock(timeline, filmNow) : look.motion === 'chase' ? CHASE_CLIMB_CLOCK * (local / beat) : filmNow;
  // In the light show each motion runs from its own cue at the pace the cue sheet gives it by the beats of the grid
  // (SHOW): Chase one run of the strand, Fade one breath, from its brightest, and Twinkle the film's seconds quickened.
  if ((LIGHT_SHOW_SHOTS.includes(shot.code) || shot.code === 'S04') && cue) {
    const { pace, from } = showCue(cue.do, cat);
    look.lightClock =
      look.motion === 'chase' ? SHOW.chaseClock * (from + (pace * age) / (SHOW.chaseBeats * beat))
      : look.motion === 'fade' ? (SHOW.fadeClock * pace * age) / (SHOW.fadeBeats * beat)
      : look.motion === 'twinkle' ? SHOW.twinkle * pace * filmNow
      : filmNow;
  }
  return look;
}

/** The film's look at a time in seconds. The shot is the one the time's frame belongs to. */
export function filmLookAt(timeline: Timeline, seconds: number, config: Pick<Config, 'catalogue' | 'defaults'>): FilmLook {
  const shot = shotAtFrame(timeline, frameOfTime(timeline, seconds));
  return shotLook(timeline, shot, Math.max(0, seconds - shot.startFrame / timeline.grid.fps), config, seconds);
}
