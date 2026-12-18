// The trim settings. Every tuning value of the real trimmings lives here, in one place, and is typed nowhere else.
// Numbers the kit sets stay in config/showcase.json; the measures other folders read stay in ./standin.ts.
// Lengths are metres unless a line says otherwise; colours are linear light; angles are radians.
import { LOOK_OPENS_REAL, lookSearch } from '../../core/lookSettings';

export type Rgb = readonly [number, number, number];

type Span = readonly [number, number];

/** One gift of the real packing, in the order the gifts are added (see `gifts.pack`). */
export interface PackSlot {
  row: 'back' | 'front' | 'on';
  side?: 1 | -1;
  between?: readonly [number, number];
  on?: number;
  width: Span;
  depth: Span;
  height: Span;
  /** How far it is turned from square to the trunk, least and most; left out, either way by `gifts.pack.lean`. */
  lean?: Span;
}

// The switch. The page draws the stand-in trimmings unless its look says trim or all (?look=trim, ?look=all, or a
// live page with no look word once the flip is turned: trimOnPage below).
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

/**
 * Whether a page asks for the real trimmings (the flip, decision (336)): its look is read through lookSearch of
 * src/core/lookSettings.ts and not from the address itself. So while LOOK_OPENS_REAL says the page opens real, a
 * live page with no look word draws the real trimmings, and ?look=plain names the stand-ins. With no search given
 * it is the page's own; where there is no page (Node) nothing is asked.
 */
export function trimOnPage(search?: string, opensReal: boolean = LOOK_OPENS_REAL): boolean {
  return trimFromAddress(lookSearch(search, opensReal));
}

/** True while the real trimmings are drawn in place of their stand-ins. */
export function realTrimOn(): boolean {
  return asked ?? trimOnPage();
}

// The cloth and the amount of bulbs (kit/REQUESTS.md row 155, decision (464)): past 600 bulbs the cloth takes less
// of the bulbs' light (`cloth.bulbsPast` below). The word that turns it off for a compare: cloth=whole in the
// address, and the cloth takes the bulbs' light whole at every amount, as it did before the row. A test or a tool
// sets it by setClothWhole; null hands the choice back to the page address.
let clothAsked: boolean | null = null;

/** Turns the cloth's lesser share of the bulbs' light off (true) or on (false) by hand; null hands the choice back to the page address. */
export function setClothWhole(whole: boolean | null): void {
  clothAsked = whole;
}

/** Whether an address says cloth=whole. */
export function clothWholeFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('cloth') === 'whole';
}

/**
 * True while the cloth takes the bulbs' light whole at every amount: the hand, or the page's word, read through
 * lookSearch as the look is and not from the address itself. Where there is no page (Node) and no hand, false.
 */
export function clothWhole(): boolean {
  return clothAsked ?? clothWholeFromAddress(lookSearch());
}

// The foot of the fir at the first view (decision (725), points 2 and 3): two cures, and BOTH ARE ON at every level,
// and no address says otherwise. THE CLOTH'S by the lead's decision (737), point 3: the cloth deeper and warmer,
// with the yarn's streaks (`clothDeep` below). THE GIFTS' by his decision (733), point 2: the paper gives back more
// of its light and its creases and end folds are shaded stronger (`gifts.paperLit` below). A test or a tool sets
// each by hand, and so shows the cloth or the paper as it was; null hands the choice back, and it is on. Each is
// read when the piece is built.
let linenAsked: boolean | null = null;
let wrapAsked: boolean | null = null;

/** Turns the cloth's cure on (true) or off (false) by hand; null hands the choice back, and it is on. */
export function setLinenDeep(on: boolean | null): void {
  linenAsked = on;
}

/** True while the cloth is built with its cure: always, but where a hand has said otherwise (a test, a tool that shows the cloth as it was). */
export function linenDeep(): boolean {
  return linenAsked ?? true;
}

/** Turns the gifts' cure on (true) or off (false) by hand; null hands the choice back, and it is on. */
export function setWrapLit(on: boolean | null): void {
  wrapAsked = on;
}

/** True while the gifts are built with their cure: always, but where a hand has said otherwise (a test, a tool that shows the paper as it was). */
export function wrapLit(): boolean {
  return wrapAsked ?? true;
}

// The bows of the gifts in two broad, cupped loops (`gifts.bow.broad` below, the rule in ./giftBow.ts). THE BROAD
// BOW IS THE BOW, by the lead's decision (751), point 3: on for every visitor at every level, and no address says
// otherwise (it sat behind the word bows=broad for one sitting, decision (733), point 4 (a)). A test or a tool sets
// it by hand, and so shows the bow as it was; null hands the choice back, and it is on. It is read when the gifts
// are built.
let bowsAsked: boolean | null = null;

/** Turns the broad bows on (true) or off (false) by hand; null hands the choice back, and they are on. */
export function setBowsBroad(on: boolean | null): void {
  bowsAsked = on;
}

/** True while the gifts' bows are built broad: always, but where a hand has said otherwise (a test, a tool that shows the bow as it was). */
export function bowsBroad(): boolean {
  return bowsAsked ?? true;
}

// The cloth in taller folds that rise to the trunk (`skirt.tall` below, the rule in ./skirt.ts). THE TALLER FOLDS
// ARE THE CLOTH, by the lead's decision (765), point 2: on for every visitor at every level, and no address says
// otherwise (they sat behind the word folds=tall for one sitting, decision (733), point 4 (b)). A test or a tool
// sets it by hand, and so shows the cloth as it was; null hands the choice back, and they are on. It is read when
// the cloth's rule is made.
let foldsAsked: boolean | null = null;

/** Turns the cloth's taller folds on (true) or off (false) by hand; null hands the choice back, and they are on. */
export function setFoldsTall(on: boolean | null): void {
  foldsAsked = on;
}

/** True while the cloth is made with its taller folds: always, but where a hand has said otherwise (a test, a tool that shows the cloth as it was). */
export function foldsTall(): boolean {
  return foldsAsked ?? true;
}

// The boxes' edges crisper and darker (`gifts.paperCrisp` below, read in ./giftPaper.ts): ONE TRIAL by the lead's
// decision (773), point 3 (a), behind a word that is OFF, so no visitor's page changes by it until the lead's
// word: edges=crisp in the address. A test or a tool sets it by hand; null hands the choice back to the page
// address. It is read when the gifts' paper is made.
let edgesAsked: boolean | null = null;

/** Turns the boxes' crisper edges on (true) or off (false) by hand; null hands the choice back to the page address. */
export function setEdgesCrisp(on: boolean | null): void {
  edgesAsked = on;
}

/** Whether an address says edges=crisp. */
export function edgesCrispFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('edges') === 'crisp';
}

/** True while the gifts' paper is made with its crisper edges: the hand, or the page's word. Where there is no page (Node) and no hand, false. */
export function edgesCrisp(): boolean {
  return edgesAsked ?? edgesCrispFromAddress(lookSearch());
}

// The star's holes seen through (`star.through` below, read in ./starMetal.ts): a trial by the lead's decisions
// (886), point 4, and (892), behind the word star=deep, and by decision (941), point 3, TAKEN: it is ON with no
// word. STAR_DEEP_ON is the one line that turns it off again; while it is on, the word star=plain in the address
// gives the star as it was, and star=deep is still read and changes nothing. A test or a tool sets it by hand;
// null hands the choice back to the rule. It is read when the star's metal is made.
/** The star's holes are seen through with no word (decision (941), point 3). This one line turns that off again. */
export const STAR_DEEP_ON = true;

let starDeepAsked: boolean | null = null;

/** Turns the star's holes seen through on (true) or off (false) by hand; null hands the choice back to the rule. */
export function setStarDeep(on: boolean | null): void {
  starDeepAsked = on;
}

/** Whether an address says star=deep. */
export function starDeepFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('star') === 'deep';
}

/** Whether an address says star=plain: the star as it was before decision (941). */
export function starPlainFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('star') === 'plain';
}

/** True while the star's metal is made with its holes seen through: the hand, else the rule (on, unless the address says star=plain). */
export function starDeep(): boolean {
  if (starDeepAsked !== null) return starDeepAsked;
  return STAR_DEEP_ON ? !starPlainFromAddress(lookSearch()) : starDeepFromAddress(lookSearch());
}

// The ribbon's weave (`gifts.ribbonWoven` below, read in ./giftRibbon.ts): a trial by the lead's decisions (934)
// and (952) behind the word ribbon=woven, and by decision (963), points 3 and 4, TAKEN: it is ON with no word.
// RIBBON_WOVEN_ON is the one line that turns it off again; while it is on, the word ribbon=plain in the address
// gives the ribbon as it was, and ribbon=woven is still read and changes nothing. A test or a tool sets it by
// hand; null hands the choice back to the rule. It is read when a ribbon's numbers are made.
/** The ribbon is woven with no word (decision (963), point 4). This one line turns that off again. */
export const RIBBON_WOVEN_ON = true;

let ribbonWovenAsked: boolean | null = null;

/** Turns the ribbon's weave on (true) or off (false) by hand; null hands the choice back to the rule. */
export function setRibbonWoven(on: boolean | null): void {
  ribbonWovenAsked = on;
}

/** Whether an address says ribbon=woven. */
export function ribbonWovenFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('ribbon') === 'woven';
}

/** Whether an address says ribbon=plain: the ribbon as it was before decision (963). */
export function ribbonPlainFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('ribbon') === 'plain';
}

/** True while a ribbon is made woven: the hand, else the rule (on, unless the address says ribbon=plain). */
export function ribbonWoven(): boolean {
  if (ribbonWovenAsked !== null) return ribbonWovenAsked;
  return RIBBON_WOVEN_ON ? !ribbonPlainFromAddress(lookSearch()) : ribbonWovenFromAddress(lookSearch());
}

// The bow's soft side (`gifts.bowSoft` below, read in ./giftRibbon.ts): a trial by the lead's decision (963),
// point 6, behind the word bow=soft, and by decisions (990), point 5, and (991), point 6, TAKEN at share 0.8: it is
// ON with no word. BOW_SOFT_ON is the one line that turns it off again; while it is on, the word bow=plain in the
// address gives the bow as it was, and bow=soft is still read and changes nothing. A test or a tool sets it by
// hand; null hands the choice back to the rule. It is read when a ribbon's numbers are made.
/** The bow has its soft side with no word (decision (990), point 5). This one line turns that off again. */
export const BOW_SOFT_ON = true;

let bowSoftAsked: boolean | null = null;

/** Turns the bow's soft side on (true) or off (false) by hand; null hands the choice back to the rule. */
export function setBowSoft(on: boolean | null): void {
  bowSoftAsked = on;
}

/** Whether an address says bow=soft. */
export function bowSoftFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('bow') === 'soft';
}

/** Whether an address says bow=plain: the bow as it was before decision (990). */
export function bowPlainFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('bow') === 'plain';
}

/** True while a bow is made with its soft side: the hand, else the rule (on, unless the address says bow=plain). */
export function bowSoft(): boolean {
  if (bowSoftAsked !== null) return bowSoftAsked;
  return BOW_SOFT_ON ? !bowPlainFromAddress(lookSearch()) : bowSoftFromAddress(lookSearch());
}

// THE SHEEN OF A GIFT'S RIBBON (`gifts.sheenBroad` and `gifts.sheenLoops` below, read in ./giftRibbon.ts). By the
// lead's decision (1034), point 1, it is ON BY DEFAULT, band and loops together: what the word sheen=loops drew
// as a trial of (1014), point 4, is drawn with no word. Two words stay for comparisons: sheen=off draws a ribbon
// as it was before the sheen, and sheen=broad draws the band's sheen alone and leaves the bows out, the trial of
// (963), point 7. A test or a tool sets either by hand; null hands the choice back to the address. They are read
// when a ribbon's numbers are made.
export const SHEEN_LOOPS_ON = true;
let sheenBroadAsked: boolean | null = null;

/** Turns the band's sheen alone on (true) or the whole sheen off (false) by hand; null hands the choice back to the address. */
export function setSheenBroad(on: boolean | null): void {
  sheenBroadAsked = on;
}

/** Whether an address says sheen=broad. */
export function sheenBroadFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('sheen') === 'broad';
}

/** Whether an address says sheen=off. */
export function sheenOffFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('sheen') === 'off';
}

/** True while the band's sheen alone is asked for: the hand, else the address. Off where neither says it. */
export function sheenBroad(): boolean {
  return sheenBroadAsked ?? sheenBroadFromAddress(lookSearch());
}

let sheenLoopsAsked: boolean | null = null;

/** Turns the sheen on band and bow together on (true) or off (false) by hand; null hands the choice back to the address. */
export function setSheenLoops(on: boolean | null): void {
  sheenLoopsAsked = on;
}

/** Whether an address says sheen=loops. */
export function sheenLoopsFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('sheen') === 'loops';
}

/**
 * True while band and bow are made with the sheen together: its own hand; else off where a hand has spoken for the
 * band alone; else the address, where only sheen=off and sheen=broad turn it off.
 */
export function sheenLoops(): boolean {
  if (sheenLoopsAsked !== null) return sheenLoopsAsked;
  if (sheenBroadAsked !== null) return false;
  const search = lookSearch();
  if (!SHEEN_LOOPS_ON) return sheenLoopsFromAddress(search);
  return !sheenOffFromAddress(search) && !sheenBroadFromAddress(search);
}

// THE ROUNDER LOOP (`gifts.loopRound` below, read in ./giftBow.ts): way A of the lead's decision (1014), point 5,
// ON BY DEFAULT by decision (1034), point 4, after its three reads. A broad loop's steps are as many as before and
// are set closer where its line turns most. The word loop=even stays for comparisons and sets them evenly, as they
// stood. A test or a tool sets it by hand; null hands the choice back to the address. It is read when a bow's
// shape is made.
export const LOOP_ROUND_ON = true;
let loopRoundAsked: boolean | null = null;

/** Turns the rounder loop on (true) or off (false) by hand; null hands the choice back to the address. */
export function setLoopRound(on: boolean | null): void {
  loopRoundAsked = on;
}

/** Whether an address says loop=round. */
export function loopRoundFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('loop') === 'round';
}

/** Whether an address says loop=even. */
export function loopEvenFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('loop') === 'even';
}

/** True while a bow's loops are made with their steps set by the turning: the hand, else the address, where only loop=even turns it off. */
export function loopRound(): boolean {
  if (loopRoundAsked !== null) return loopRoundAsked;
  return LOOP_ROUND_ON ? !loopEvenFromAddress(lookSearch()) : loopRoundFromAddress(lookSearch());
}

// THE CLOTH DRAWN OUT UNDER THE GIFTS (`skirt.seat` below, read in ./skirt.ts): a trial by the lead's decision
// (812), point 5 (b), behind the word seat=cloth, OFF with no word. As it stands the packing puts every gift outside
// the crown's low boughs and the rim is held at the reach, so the boxes stand on the boards before the cloth, or
// astride its rim. With the word the cloth's lying part is drawn out toward the gifts, so each stands whole on it as
// S1e's do; the cloth has as many triangles, and with no gift it is the cloth as it was. A test or a tool sets it by
// hand; null hands the choice back to the address. It is read when the cloth's rule is made.
export const SEAT_CLOTH_ON = false;
let seatClothAsked: boolean | null = null;

/** Turns the cloth drawn out under the gifts on (true) or off (false) by hand; null hands the choice back to the address. */
export function setSeatCloth(on: boolean | null): void {
  seatClothAsked = on;
}

/** Whether an address says seat=cloth. */
export function seatClothFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('seat') === 'cloth';
}

/** Whether an address says seat=boards. */
export function seatBoardsFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('seat') === 'boards';
}

/** True while the cloth is drawn out under the gifts: the hand, else the address, where only seat=cloth turns it on. */
export function seatCloth(): boolean {
  if (seatClothAsked !== null) return seatClothAsked;
  return SEAT_CLOTH_ON ? !seatBoardsFromAddress(lookSearch()) : seatClothFromAddress(lookSearch());
}

// The middle box in a warmer paper (`gifts.paperWarm` below, read in ./realGifts.ts and ./giftPaper.ts): a trial
// by the lead's decision (773), point 3 (b), behind the word box=warm, and by decision (838), point 2, TAKEN AS THE
// PAPER: it is on with no word. The word in the address is still read and changes nothing. A test or a tool turns
// it off or on by hand; null hands the choice back to the rule. It is read when the gifts are built.
let boxAsked: boolean | null = null;

/** Turns the warmer middle box on (true) or off (false) by hand; null hands the choice back to the rule, which is on. */
export function setBoxWarm(on: boolean | null): void {
  boxAsked = on;
}

/** Whether an address says box=warm. */
export function boxWarmFromAddress(search: string): boolean {
  return new URLSearchParams(search).get('box') === 'warm';
}

/** True while the gifts are built with their middle box in a warmer paper: always, unless a hand has turned it off (decision (838), point 2). */
export function boxWarm(): boolean {
  return boxAsked ?? true;
}

export const trimSettings = {
  /** Which trimmings are real today. Every other keeps its stand-in. */
  real: { bases: ['Linen Skirt'] as readonly string[], gifts: true, toppers: ['Gold Star'] as readonly string[], garlands: ['Crystal Beads'] as readonly string[] },
  /**
   * The nearest of a piece's three shapes that a quality level draws (row 106, setQuality): 0 the finest. High and
   * Medium draw every shape; Low leaves the finest out. A shape is still picked by the piece's width in the
   * picture; this is only the finest it may pick. A piece that is told no level draws as at High.
   */
  nearest: { high: 0, medium: 0, low: 1 } as Readonly<Record<'high' | 'medium' | 'low', 0 | 1 | 2>>,
  /**
   * How the room's light and the bulbs' light fall on a trimming that stands on the floor. The lamps and the sky
   * are the fir's own (lookSettings.roomLight), less where the crown's shade hides them.
   * share: how much of the fir's rig a piece on the floor takes. The rig is set for needles, which show a lamp
   * only a part of themselves; a flat cloth that faces it whole takes this share, read off S1e's cloth.
   * lamps: the lamps' own share of the rig, less than the sky's: with the lamps out the foot of S1e's tree keeps
   * more of its light than ours did, so the lamps' part is cut and the sky's part stays.
   * wrap: how far a lamp's light comes round a face that turns from it (0 not at all).
   * shadeLeast: what the crown's shade leaves at its darkest, of the sky and of a lamp.
   * bulbs: the bulbs over a place on the floor. The tree's far light is read at `steps` heights, the first `from`
   * over the place and each `step` higher; a height counts for less by its square over `fall` squared; the sum
   * is drawn `share` strong. A bulb near enough to be read by itself is added whole.
   * lean: by the trunk no bulb hangs straight over a place (the far light is gone 0.42 m from a bulb, and the
   * bulbs hang out along the boughs), so there the line the heights are read along leans out from the trunk:
   * `out` metres out for each metre up within `from` of the trunk, easing to straight up at `to`. Without it the
   * part of the cloth that stands up round the trunk had none of the bulbs' light and read as a black wedge.
   * crown: the shade of the crown on the floor under it, by rule from the tree: `least` is what it leaves of the
   * room's light by the trunk; it eases from `from` metres off the trunk out to `to` times the reach of the
   * lowest boughs (the drip line), where nothing of it is left. The bulbs' light is not shaded by it.
   * fire: the least level the fire's own lamp is drawn at on a piece on the floor while the fire's switch is on,
   * whatever the lamps (row 106, setRoomLight). It is the floor's level at the page's Evening lamps (0.731 by the
   * scene's rule), so from Evening up the picture is as it was, and under it the fire's side of the cloth and of
   * the gifts stays lit, as S1-out shows it. Read only where the scene hands the fire by name.
   * The bulbs' share and the crown's shade are fitted to the approved cloth before the gifts in both states: with
   * the lamps out it keeps about 0.7 of its light, so under the crown most of the light is the bulbs' and the
   * lamps add the lesser part. A gift that stands outside the crown keeps the lamps whole.
   */
  light: {
    share: 0.36,
    lamps: 0.24,
    fire: 0.73,
    wrap: 0.25,
    shadeLeast: [0.35, 0.12] as readonly [number, number],
    bulbs: { from: 0.12, step: 0.16, steps: 4, fall: 0.45, share: 0.75, lean: { out: 1, from: 0.15, to: 0.55 } },
    crown: { least: 0.1, from: 0.2, to: 1.1 },
  },
  /**
   * The linen itself (B1): its colour as linear light, and its weave, made by rule in the cloth's own sheet.
   * colour: B1's hue, a little warmer, at the level where the open lit cloth reads as bright as S1e's does under
   * the room's own lamps (about two thirds of B1's pale cloth under its studio light).
   * pitch: one thread and its gap. shade: how much darker the gap between threads is than a thread's crown.
   * slub: how much one thread differs from the next in brightness, as linen's uneven yarn does.
   * mottle: the low unevenness left when the threads are too small to tell apart, and the size of a patch of it.
   * sheen: the brightening of the cloth seen along its face.
   * told: a thread is told apart while it is wider in the picture than the first number (in pixels); between the
   * two numbers the weave fades to its mean, so it never shimmers.
   */
  cloth: {
    colour: [0.4, 0.365, 0.315] as Rgb,
    pitch: 0.0011,
    shade: 0.3,
    slub: 0.22,
    mottle: 0.05,
    mottleSize: 0.035,
    sheen: 0.1,
    told: [1.1, 2.6] as readonly [number, number],
    /**
     * What the cloth takes of the bulbs' light where the rule of the amount stands at its end (800 bulbs on the
     * first fir; lookSettings.lights.amount). Up to 600 bulbs it takes the light whole and nothing moves; between,
     * a straight line by the far light's own fade, which is the amount's line (clothBulbs in ./realSkirt.ts).
     * Why: past 600 bulbs the rule lowers each bulb but lets the tree's far light fade over 0.7 m and reach 0.8 m
     * where it faded over 0.3 m and was gone at 0.42 m, and the cloth reads that far light over itself. So the
     * cloth rose with the amount while the fir between its bulbs did not. MEASURED at the first view (1440 by 900,
     * High, lit at Evening, time 0, 4 samples, the design the page opens on), in the cloth's box (650,705 to
     * 1020,805), dots of the cloth with red at 250 or over, and the cloth's mean:
     *   600 bulbs:          403   228.2 187.1 144.4      800 bulbs, whole:  4,005   238.4 199.3 157.4
     *   800 bulbs at 0.80:  960   230.5 189.7 147.0      at 0.76:  660   228.3 187.3 144.5
     *   at 0.74:  525   227.2 186.0 143.2      at 0.72:  380   226.0 184.8 141.9      at 0.70:  272   224.9 183.5 140.6
     * Of those taken, 0.72 is the most that holds the hot dots at 450 or under, which is the row's bar, and it
     * holds the mean within 3 of 600's in each of the three.
     */
    bulbsPast: 0.72,
  },
  /**
   * The cloth's cure for the first view (decision (725), point 2; ON at every level by decision (737), point 3;
   * a hand alone gives the cloth as it was, `setLinenDeep(false)`). At the first view
   * (1440 by 900 at 2 dots, High, Evening, 2880 by 1800, one sample, time 0) the open cloth left of the gifts read
   * level 193.2 where S1e's reads 129.3, 8.5 dots in 100 at 245 or over where S1e has none, a spread of 11.6
   * where S1e has 27.9, and with the lamps out it fell 5.6 where S1-out falls 18.1 (MEASURED 6:47 AM MT, Dec 16).
   * colour: the cloth's colour with the word, lower and warmer: the picture's finish undone, S1e's cloth stands
   * to ours as 0.51, 0.40 and 0.30 in red, green and blue; a little is given back for the streaks' own shade.
   * share: how many times the floor's share of the room's light (light.share) the cloth then takes; bulbs: how
   * many times its share of the bulbs' light. So more of its light is the room's, and it falls with the lamps.
   * fire: the least level the fire's lamp is drawn at on the cloth while the fire's switch is on, in place of
   * light.fire: lower, so with the lamps out the cloth falls as S1-out's does and is not held up by the fire.
   * streak: the yarn's streaks (realSkirt.ts). strength: how far a streak's brightness parts from the cloth's;
   * warp: the warp's streaks beside the weft's; wide and long: a streak's width and length in metres; told: a
   * streak is told while it is wider in the picture than the first number (in pixels) and whole from the second;
   * sharp: how sharply a streak parts from its neighbour (0.5 not at all, less is sharper).
   * The numbers were set at the desk from the take of 6:47 (REASONED: the finish undone and done again, the
   * streaks laid by the picture's dots). THE FIRST SITTING (7:50 AM MT, Dec 16; share 1.2, bulbs 0.9, strength
   * 0.6): level 128.1 lit and 118.2 with the lamps out, a fall of 9.9 where the gate asks 12; a spread of 23.9,
   * won by streaks that read as stripes of wood grain, the lead's eye and mine (decision (733), point 3: the gate
   * on the spread is withdrawn, for S1e's spread comes of folds and shade). SO, for the second sitting: the
   * streak's strength 0.3; and, since the tree's bulbs do not go out with the lamps and only the room's light
   * falls (at that place 84 in 100 of the cloth's light is the bulbs', 13 the room's, 3 the fire's: REASONED
   * from the two takes), share 2.0 and bulbs 0.85, for a fall of about 15.6 (REASONED).
   * THE STRENGTH IS 0, by the lead's decision (751), point 4, from the sitting of 8:45 AM MT, Dec 16: at 0.3 the
   * cloth read banded like wood grain, at 0 a smooth cloth with soft folds (level 138.5 and spread 16.4 at 0,
   * 137.6 and 18.8 at 0.3, MEASURED). The streaks' other numbers stay for the day the weave is judged.
   */
  clothDeep: {
    colour: [0.218, 0.154, 0.1] as Rgb,
    share: 2.0,
    bulbs: 0.85,
    fire: 0.3,
    streak: { strength: 0, warp: 0.6, wide: 0.018, long: 0.16, told: [0.9, 1.8] as readonly [number, number], sharp: 0.25 },
  },
  /**
   * The shade a gift lays on the cloth it stands on: dark close under its sides (`close` deep, gone `closeReach`
   * out) and soft further out (`far` deep, gone over `farReach` times the box's height).
   * between: the shade a gift lays on the faces of the gifts beside it and under it, as S1e's boxes darken where
   * they stand close: `deep` on a face turned full toward it (half of it on a face turned neither to nor from it),
   * gone over `reach` times what of it stands over the place; `line` is how deep the close shade is where one
   * gift stands on another.
   */
  contact: { close: 0.92, closeReach: 0.014, far: 0.6, farReach: 0.5, between: { deep: 0.75, reach: 0.7, line: 0.88 } },
  /**
   * The same shade on the room's floor, where a gift stands past the cloth's rim or on no cloth at all: a sheet
   * that darkens what lies under it. `lift` is how far over the floor it lies, `wide` how many reaches of the soft
   * shade it runs past a box's sides before it is gone, `share` how much of the shade the floor takes. rim: the
   * shade of the cloth's own edge on the floor, `deep` at the edge and gone `reach` out, drawn `out` past the edge
   * and `under` inside it, at `spokes` places round.
   */
  floor: { lift: 0.0005, wide: 2.5, share: 1, rim: { deep: 0.35, reach: 0.012, out: 0.06, under: 0.01, spokes: 96 } },
  /**
   * The gifts (S1e): boxes in paper with a satin ribbon both ways and a bow, none like another. packGifts
   * (./standin.ts) says where each stands and how large it is; everything else of a gift comes from this seed and
   * the gift's own number, so adding a gift never changes the ones already there.
   * edge: how round the paper lies over a box's edges: 0.008 m, three strips at the nearest shape, so the edge is
   * round enough to take light (decision (812), point 5 (a); 0.0035 m and two strips before). tone: how far one gift's paper differs from the next.
   * paper: grain is how uneven the paper's fibres make it, fibre a fibre's length and width, patch the size of
   * the paper's broad unevenness, sheen its brightening seen along its face, grey how far the
   * paper answers to how bright the light is and not to its colour (kraft under a warm fire stays a dull brown,
   * S1e), deep the one power every paper's colour is taken at, so that a deep paper and a pale one stand to their
   * catalogue colours alike under the picture's finish (1 would be the colour itself), take the share
   * of the light a matte sheet gives back, crease how
   * dark the line of a fold on its ends is and creaseWide how wide; low and lowReach: how much darker a side is
   * close over the cloth, and how far up that goes. edgeLight and edgeWide: how much paler the paper is where it
   * is drawn over a box's edge, and how far from the edge that reaches, so an edge catches the light and is no
   * razor line. soft and softWide: the few soft creases of a handled sheet, each a little lighter on one side and
   * darker on the other, and how wide one is. softOn: the share of them a top, a long side and an end carry:
   * none, since S1e's and B1's tops and long sides lie smooth and an end shows its folds alone.
   * ribbon: its width as a share range of the box's shorter side, held between `least` and `most`; proud: how far
   * it lies over the paper; tight and sheen: how narrow and how strong the satin's sheen is; pale: how much of
   * the sheen is white; edge: how much darker its woven edges are; body: the share of a plain light the satin gives
   * back dull, so its red is deep in its shade and bright only in its sheen.
   * through: satin is thin, so a face turned from the light takes this share of what falls on its other side.
   * across: how narrow the sheen is across the threads (nothing: as wide as the face). streak, streakWide and
   * streakLong: the satin lies in soft streaks along its threads; how far its face turns aside in one (as a share
   * of its own facing), and a streak's width and length in metres. wide: the share of the room's and the bulbs'
   * one-sided light the satin gives back as sheen (the lamps' own sheen is `sheen`).
   * camber: a drawn band stands a little round from edge to edge; how far its face turns aside at the woven edge,
   * as a share of its own facing, so a soft light runs along its length. Decision (838), point 4: body 0.6 where
   * 0.3 stood and wide 1.5 where 1.1 stood, so a band on a box's side is red and no flat dark band.
   * bow: loop is a loop's length as a share of the box top's longer side, held between the two lengths of `span`;
   * turn: how far the bow is turned off the box's long side; tall: a loop's height as a share of its length;
   * rise: how far its far end stands up, as a share range of its length; lean: how far a loop leans aside;
   * tails: their length as a share range of a loop's, and the range of angles they lie off the loops.
   * roll: how far a loop's band is rolled about its own line at its far end (radians, to either side), so a loop
   * shows its face from the side as S1e's do.
   * full: how much wider the ribbon lies open in a loop than drawn tight round the box, tailFull the same for a tail. uneven: a loop's own
   * length as a share range of the bow's, so the two loops of a bow are unlike. bulge: how far a loop's face rounds
   * across its width (0 flat), which the light reads as a full, soft loop; tails round by a quarter of it.
   * under: how deep a loop's lower run hangs, as a share of its upper run's height. pinch: how narrow the band is
   * gathered at the knot, as a share of its width. knot (shares of the ribbon's width): how high the loops leave
   * it over the bands (lift), how wide it is along the loops, how far it reaches across them, and how tall it is.
   * upper: S1e's bows are heaped, so over the two long loops stand two shorter ones: size is their length as a
   * share range of the bow's, off how far they are turned off the long ones (radians), rise how far their far ends
   * stand up, as a share range of their length, and lift how far over the long loops' roots they leave the knot,
   * as a share of the ribbon's width.
   * satin: the bow's own satin (decision (886), points 2 and 3: the bows read as a hot red, too bright lit and as
   * if lit from within with the lamps out, where S1e's are a deep crimson). A loop stands free and open to the
   * tree's bulbs, where a band lies on a box's side; so on a bow, and on a bow alone, body stands in place of the
   * ribbon's `body`, through in place of its `through`, and wide is the share of the ribbon's `wide` it keeps.
   * The lamps' own sheen is the ribbon's, so the satin still glints.
   * broad: the broad bow, the bow of every page (bowsBroad above): the two long loops alone. full: how
   * much wider than the ribbon a loop lies open, where the box's top leaves it the room; long: the most a loop is
   * long, in widths of the ribbon; tall: a loop's height as a share of its length, in place of `tall`; rise: how
   * far a loop's far end stands up over `rise`, as a share of its length (decision (838), point 4: the loops stand
   * up from the knot, long 2.4, tall 1.3 and rise 0.16 where 2, 1.1 and none stood); roll: the
   * share of a loop's roll it keeps; cup: how far a loop's two edges are tucked in toward its inside, as a share
   * of half its width, and gap: the most of it, as a share of the room between its upper and lower run. tailFull:
   * in place of `tailFull`; tailCup: how far a tail's edges stand up, as a share of half its width; knotCup: how
   * far the knot's edges are tucked in, the same way. across: at each of the three shapes, how many corners a
   * loop, a tail and the knot have across their width: 784 triangles a bow at the first shape, and at the second
   * and third the 144 and 80 of the bow of today.
   * shapes: the three shapes, near to far: steps round a box edge, along a loop, along a tail and over the knot.
   * shapeFrom: the first shape while a gift 0.2 m wide is this many pixels wide in the picture, the second down to the next.
   */
  gifts: {
    seed: 20261210,
    edge: 0.008,
    /**
     * The real packing (row 115, ./packing.ts): three unlike boxes close together before the tree as S1e's foot has
     * them, a wide one, a tall one at its right and a little behind it, a small one at its left; the gifts after
     * them heap on and round those. `heap` is the bearing of the first box from the room's front (+z, where the
     * straight views stand their lens; the gifts do not turn with the tree), in radians, to the right of the trunk;
     * `gap` the air between two boxes; `lean` how far a box is turned from square to the trunk, either way, where
     * its slot does not say; `step` and `turnStep` how finely a seat is sought, in metres and radians.
     * `clear`: a box under the crown keeps its top `over` under the crown's lower edge there; any other stands
     * its near side `side` outside the farthest the crown reaches at or under the height of its top.
     * `tuck`: whether a gift low enough may stand under the crown. Off (the lead's ruling of 7:56 AM MT, Dec 13: no
     * flat boxes under the edge), every gift stands outside the crown's lowest boughs, those within `over` of its
     * lowest needles, as well as outside whatever of the crown is at or under its own top.
     * `needles`: how far needles reach past a twig on a tree whose look gives no needle length.
     * `slots`: the gifts in the order they are added. `row` back stands at the crown's edge, to the `side` of the
     * heap (1 right, -1 left); front stands outside the seam `between` two earlier ones; on stands on the top of
     * gift `on`, which then carries no bow. Each with its width, depth and own height, least and most, and where
     * it says so its own `lean`.
     */
    pack: {
      heap: 0.1,
      gap: 0.03,
      lean: 0.2,
      step: 0.005,
      turnStep: 0.01,
      clear: { over: 0.1, side: 0.05 },
      tuck: false,
      needles: 0.03,
      slots: [
        { row: 'back', side: 1, width: [0.32, 0.36], depth: [0.23, 0.26], height: [0.15, 0.17], lean: [0.45, 0.6] },
        { row: 'back', side: 1, width: [0.27, 0.3], depth: [0.22, 0.25], height: [0.24, 0.27], lean: [-0.25, -0.1] },
        { row: 'back', side: -1, width: [0.22, 0.25], depth: [0.15, 0.17], height: [0.11, 0.13], lean: [-0.05, 0.15] },
        { row: 'on', on: 0, width: [0.15, 0.18], depth: [0.11, 0.13], height: [0.07, 0.09] },
        { row: 'back', side: 1, width: [0.2, 0.24], depth: [0.16, 0.2], height: [0.17, 0.2] },
        { row: 'back', side: -1, width: [0.26, 0.3], depth: [0.2, 0.23], height: [0.14, 0.17] },
        { row: 'front', between: [0, 1], width: [0.16, 0.19], depth: [0.13, 0.16], height: [0.08, 0.1] },
        { row: 'on', on: 5, width: [0.13, 0.16], depth: [0.1, 0.13], height: [0.06, 0.09] },
      ] as readonly PackSlot[],
    },
    tone: 0.07,
    paper: { grain: 0.16, fibre: [0.004, 0.0005] as readonly [number, number], patch: 0.03, sheen: 0.25, grey: 0.45, deep: 0.6, take: 0.5, crease: 0.3, creaseWide: 0.0007, low: 0.3, lowReach: 0.03, edgeLight: 0.22, edgeWide: 0.004, soft: 0.07, softWide: 0.007, softOn: [0, 0, 0] as readonly [number, number, number] },
    /**
     * The gifts' cure for the first view (decision (725), point 3), ON at every level by decision (733), point 2.
     * With it, on the same face: level 79.5 with a spread of 6.9, and with the lamps out 35.9 with 4.0 (MEASURED
     * 7:50 AM MT, Dec 16, the lamps-out still at 1 dot a dot). Before it, at the first view (as
     * the cloth's cure above), on one flat side of a gift clear of edge and ribbon, ours read level 55.2 with a
     * spread of 3.3 where S1e's reads 80.3 with 7.2, and with the lamps out 22.7 with 1.8 where S1-out reads 33.1
     * with 3.1 (MEASURED 6:47 AM MT, Dec 16; the boxes set anew at 7:05).
     * take, crease, creaseWide: in place of the paper's own with the cure: the paper gives back more of its light,
     * and a crease of the folded ends is darker and wider, so the flap that lies over stands out more too.
     * cockle: a handled sheet does not lie dead flat: how far its brightness parts from its own from patch to
     * patch, and a patch's size in metres. It fades to its mean before a patch is too small to be told.
     * The numbers were set at the desk from the take of 6:47 (REASONED: the finish undone and done again) and
     * stood at the sitting of 7:50. The paper's colour is as it was.
     * THE COCKLE FAINTER AND FINER, by the lead's decision (773), point 1: 0.16 and 0.008 m, where it stood at 0.36
     * and 0.02 m and by the lead's eye read as broad soft blotches beside S1e's smooth kraft. It sat once behind the
     * word paper=fine (decision (765), point 4; 11:11 AM MT, Dec 16), and on the same face read level 79.7 with a
     * spread of 4.9, and with the lamps out 35.9 with 2.9 (MEASURED, both at 2 dots a dot).
     */
    paperLit: { take: 0.78, crease: 0.5, creaseWide: 0.0012, cockle: 0.16, cockleSize: 0.008 },
    /**
     * The trial of decision (773), point 3 (a), made only while its word is on (edgesCrisp above) and with the
     * cure: in place of the paper's edgeLight and edgeWide. Where the paper is drawn over a box's edge it is
     * DARKER and not paler, so an edge reads as a dark line as S1e's do. The same text; two numbers alone. No box
     * and no triangle is moved by it.
     * The pair by decision (781), point 2. MEASURED lit at the first view on the upright edge between the middle
     * box's two faces, the line's least level over the mean of the faces beside it, and its breadth in dots at 2
     * dots a dot: the first pair (-0.35 over 0.002 m) 0.77 and 2 dots; -0.60 over 0.008 m 0.48 and 4 dots;
     * -0.78 over 0.008 m 0.28 and 5 dots; -0.78 over 0.012 m 0.27 and 7 dots. S1e's has about 0.31 and 8 dots,
     * on the one edge where its paper laps. The two pairs at -0.78 read as a painted stripe on every edge of every
     * box (with the lamps out 7 of 255); the pair kept is the strongest that did not.
     */
    paperCrisp: { edgeLight: -0.6, edgeWide: 0.008 },
    /**
     * The trial of decision (773), point 3 (b), made only while its word is on (boxWarm above) and with the cure:
     * S1e's three boxes are not of one paper, its middle box is a warmer orange kraft beside two browner ones. So
     * ONE gift, the first that carries another (the wide box in the middle of the first view), wears the pair's
     * paper warmer: `colour` is what its red, green and blue are multiplied by (the three weigh to 0.99 of the
     * level, so the box is no brighter). The paper's text tells that gift by its own tone, to within `told`.
     * The weights by decision (781), point 3: the first (1.14, 0.97, 0.8) left the box's front face at the first
     * view at 113.2 74.1 38.0 where S1e's has 114.9 73.3 46.6: its blue too low. Three tries MEASURED on that
     * face: 1.10, 0.97, 1.0 gave 110.7 74.1 46.3; 1.15, 0.96, 1.0 gave 113.8 73.6 46.3; 1.20, 0.95, 1.0 gave
     * 116.9 73.1 46.3; and 1.17, 0.95, 1.01 gave 115.0 73.0 46.7, the number met. But by the lead's eye and the
     * builder's on the sheet (decision (786), point 1) that box read rosy brown where S1e's is orange kraft, and
     * the first weights read nearest it: the eye outranks the number here, and the first weights stand.
     * Where no gift carries another, none is warmer. No box and no triangle is moved by it.
     */
    paperWarm: { colour: [1.14, 0.97, 0.8] as readonly [number, number, number], told: 0.00001 },
    /**
     * The ribbon woven (the word ribbon=woven, ON by (963); decisions (934) and (952)). MEASURED on the low near frame at
     * 3840 by 2160, lit: the band on a box's top read red 249 of 255 at its median, 91 in 100 of its pixels over
     * 235, where S1e's ribbons read 116 and 2 in 100: one flat signal red with no sheen left along it.
     * hold: the band's lit colour is kept whole up to the first number and bends under the second, which it never
     * reaches, its hue kept. deep: how much deeper the band is at its woven edges than along its middle, so a
     * lighter stripe runs down it. rib: the width of one rib across the band, in metres; lean: how far a rib
     * turns the face along the thread, which breaks the sheen rib by rib; valley: how much deeper the hollow
     * between two ribs is. told: a rib is drawn whole where a pixel is under the first share of a rib and not at
     * all over the second. The first numbers (hold 0.3 and 0.55, deep 0.3, valley 0.14) MEASURED on that frame:
     * the band's red median 217, 0.3 in 100 over 235; by the builder's eye still a bright red and its stripe
     * faint. These numbers are the second, by reason from the first: MEASURED median 188, none over 235, and
     * judged by the lead's eye on the sheet (decision (963), point 3).
     */
    /**
     * The bow's soft side (the word bow=soft, ON by (990); decision (963), point 6). At the low near frame a black line
     * stood where a bow's loop meets the band beneath: MEASURED red 2 to 4 of 255 there, beside a band at 188. It
     * is no gap: a bow's satin gives back `bow.satin.body` of a plain light and its sheen only from the side the
     * light comes from, so a face of the loop turned from the tree had nothing. share: of the one-sided light that
     * falls on the face's far side, this much comes through the thin satin as a soft light, on a bow alone.
     * The second number, by the lead's decisions (990) and (991), point 3: at 0.3 the join stood too dark with
     * the lamps out. At 0.8, MEASURED at 4K near: the join's darkest red at 0.34 of the loop's face above it lit
     * and 0.29 with the lamps out (the bar: a quarter to a half). No share over 0.8 without the lead's word.
     */
    bowSoft: { share: 0.8 },
    /**
     * The broad sheen along a band (decision (963), point 7; on with the loops' by (1034), point 1). The woven ribbon
     * holds its lit colour under a ceiling and deepens to its edges, so the soft light that runs along a satin
     * band's length (S1e) was held flat with the rest. share: by this much more the held colour stands along the
     * band's middle; wide: how far across the band the light reaches, in half widths of the band (at this far from
     * the middle about a third of it is left). On a band alone: a bow keeps its own numbers.
     * The first numbers, by reckoning. MEASURED at 4K near, lit: the band's red median 216, 3.7 in 100 over 235;
     * taken by the lead's eye (1014).
     */
    sheenBroad: { share: 0.55, wide: 1 },
    /**
     * The loops take the light (decision (1014), point 4; ON by default by (1034), point 1). The broad sheen was
     * held to the band, and a bow keeps numbers of its own from before the weave's hold (body 0.09 against the
     * band's 0.6), so with the sheen on a bow stood darker than the band it is tied from. lift: a bow's lit colour
     * is taken this many times over BEFORE the hold, which then keeps it from a hot red as it keeps the band;
     * share: by this much more the held colour stands along the middle of a loop's or a tail's width, as on the
     * band; lit: the lit colour (its greatest part, before the hold) from which the lift is whole; under it the
     * lift falls off evenly to none in the dark, so the hollows keep their dark.
     * The first numbers, by reckoning; not yet judged by the lead's eye.
     */
    sheenLoops: { lift: 2.5, share: 0.55, lit: 0.12 },
    /**
     * The rounder loop (decision (1014), point 5, way A; ON by default by (1034), point 4). A loop's steps were set
     * evenly round it, so where its line turns hardest (its tip, its upper hump, and where its lower run meets
     * the paper) the outline ran in straight pieces. The same steps are set so that each takes an even share of
     * the line's turning. even: the share of the steps that stays evenly set, so a flat run is not left bare;
     * fine: in how many parts a step is read to find the turning. No triangle more.
     * The first numbers. RECKONED, the largest turn at a corner of the middle line, evenly and by the rule: 28 steps
     * 19.9 and 11.1 degrees, 14 steps 38.8 and 22.5, 8 steps 61.9 and 40.1. Taken by the lead's eye (1034).
     */
    loopRound: { even: 0.35, fine: 8 },
    ribbonWoven: { hold: [0.2, 0.37] as readonly [number, number], deep: 0.4, rib: 0.0014, lean: 0.3, valley: 0.22, told: [0.25, 0.5] as readonly [number, number] },
    ribbon: { width: [0.2, 0.26] as readonly [number, number], least: 0.026, most: 0.046, proud: 0.002, tight: 9, sheen: 2.0, pale: 0.2, edge: 0.25, body: 0.6, through: 0.6, across: 2, streak: 0.3, streakWide: 0.006, streakLong: 0.12, wide: 1.5, camber: 0.5 },
    bow: {
      loop: [0.36, 0.44] as readonly [number, number],
      span: [0.05, 0.12] as readonly [number, number],
      turn: 0.35,
      tall: 0.6,
      rise: [0.02, 0.06] as readonly [number, number],
      roll: [0.2, 0.3] as readonly [number, number],
      lean: 0.22,
      tails: [0.9, 1.5] as readonly [number, number],
      tailsOff: [0.75, 1.25] as readonly [number, number],
      under: 0.3,
      pinch: 0.3,
      full: 1.3,
      tailFull: 1,
      upper: { size: [0.55, 0.75] as readonly [number, number], off: [0.5, 0.9] as readonly [number, number], rise: [0.1, 0.16] as readonly [number, number], lift: 0.08 },
      uneven: [0.72, 1] as readonly [number, number],
      bulge: 0.7,
      satin: { body: 0.09, through: 0.15, wide: 0.25, glint: 0.8 },
      knot: { lift: 0.25, wide: 0.6, across: 0.8, tall: 0.6 },
      broad: {
        full: 1.9,
        long: 2.4,
        tall: 1.3,
        rise: 0.16,
        roll: 0.5,
        cup: 0.35,
        gap: 0.4,
        tailFull: 1.25,
        tailCup: 0.25,
        knotCup: 0.3,
        across: [
          [7, 3, 3],
          [3, 2, 2],
          [3, 2, 2],
        ] as readonly (readonly [number, number, number])[],
      },
    },
    shapes: [
      { edge: 3, loop: 28, tail: 10, knot: 8 },
      { edge: 1, loop: 14, tail: 6, knot: 4 },
      { edge: 1, loop: 8, tail: 3, knot: 2 },
    ] as const,
    shapeFrom: [110, 34] as readonly [number, number],
  },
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
    sag: 1.7,
    /**
     * The rim. It lies up to `in` inside the reach, never outside it, in a few large waves (`turns` of them round
     * the cloth). Low waves (`liftTurns`) lift it by up to `wave` over the last `waveFrom` of the cloth. The hem is
     * the cloth turned under twice: `hem` wide, standing `hemRise` proud, `edge` thick at the rim, with a line of
     * stitching along its inner side that is this much darker (`stitch`, as a hollow is).
     * over: where the cloth stands over the profile's cone: from `overWithin` inside the profile's edge, where the
     * cone comes down to nothing, and on out to the rim, the cloth with its thickness, low folds, waves and hem
     * may stand this far over the cone's line (0.002 of cloth, 0.0022 more where one edge laps the other, 0.0028
     * of hem, and the wave, the folds and the rumple in what is left). Nearer the trunk it lies under it.
     */
    rim: { in: 0.1, turns: [2, 3, 5], liftTurns: [3, 5, 8], wave: 0.012, waveFrom: 0.24, hem: 0.016, hemRise: 0.0028, edge: 0.005, stitch: 0.15, over: 0.03, overWithin: 0.03 },
    /**
     * The folds: broad soft pleats that run from the hole toward the rim, where the cone takes up less cloth than
     * the disc has, fewer, wider and lower on their way out. count of them round the cloth, each set off its even place by up to `jitter` of a spacing; half as wide
     * as `width` at the profile's edge and narrower toward the hole by the square root of the distance; as high as
     * `depth`; ending between the two radii of `end`; bent by up to `bend` on its way out; leaning to one side by up
     * to `lean`. cap: no place stands higher on its folds than this, nor than the cone leaves room for. Past the foot of the part that stands up the
     * rule leaves them only the few millimetres the cloth may stand there.
     */
    folds: { count: 9, jitter: 0.4, width: [0.07, 0.14], depth: [0.02, 0.04], end: [0.45, 0.8], bend: 0.3, lean: 0.3, cap: 0.045 },
    /**
     * The taller folds, the cloth of every page (foldsTall above; a hand alone shows the cloth as it was, made with
     * `sag` and the folds' own numbers): the same folds where they are, in the
     * same mesh, under the same cone and flat under the same gifts. sag: in place of `sag`: the cloth hangs lower
     * between the trunk and its foot, so the cone leaves its folds more room. width, depth, cap: in place of the
     * folds' own. calm: the rumple's ridges begin at the first distance from the trunk and are whole at the
     * second, so the part that hangs is folded and not rumpled.
     */
    tall: { sag: 3, width: [0.08, 0.15] as readonly [number, number], depth: [0.06, 0.09] as readonly [number, number], cap: 0.09, calm: [0.3, 0.5] as readonly [number, number] },
    /** The small wrinkles between the folds: how many, how wide, how high, and how long each runs. */
    wrinkles: { count: 10, width: [0.02, 0.045], depth: [0.0012, 0.003], run: [0.12, 0.3] },
    /**
     * The rumple: a cloth laid by hand and not smoothed (S1e). `ridges` broad low ridges lie on it, their middles
     * anywhere from `from` off the trunk to `short` inside the reach, each a straight run `run` long and `width`
     * wide (whole lengths), `depth` high at its middle, turned any way. `ripples` more start at the rim and run in
     * toward the trunk, highest at the rim, so the edge stands in scallops: `rippleRun` long, `rippleWidth` wide,
     * `rippleDepth` high. `lobes`: the turns of the rim's smaller, closer waves, which take `lobeShare` of the
     * rim's `in`; the large waves keep the rest. All of it is pressed under the same line as the folds: the cap,
     * and the room the cone and `rim.over` leave.
     */
    rumple: { ridges: 22, from: 0.3, short: 0.06, run: [0.16, 0.42], width: [0.06, 0.12], depth: [0.008, 0.022], ripples: 17, rippleRun: [0.08, 0.32], rippleWidth: [0.06, 0.2], rippleDepth: [0.005, 0.03], lobes: [7, 9, 13], lobeShare: 0.4 },
    /** Under a gift the cloth lies flat; its folds and waves come back over this distance from the box's side. */
    flat: { ease: 0.05, margin: 0.004 },
    /**
     * The cloth drawn out before the gifts (the word seat=cloth), one broad bow: `before` is how far the rim lies
     * before a gift's corner where the rim's own waves stand full out, `flat` the turn to either side of a corner
     * over which the bow keeps its whole rise, `turn` the turn over which it then falls to nothing, in radians, and
     * `from` where on the lying cloth the drawing begins, as a share of the way from the cloth's foot to its rim.
     * `low`: from `from` to `to` metres from the trunk the drawn cloth comes to lie low, nothing of it more than
     * `cap` over its own thickness, so that a rug it meets is drawn over it.
     */
    seat: {
      before: 0.25,
      flat: 0.1,
      turn: 0.6,
      from: 0,
      low: { from: 0.86, to: 0.98, cap: 0.006 },
      /**
       * The room's free floor (./seatRoom.ts): read at `bearings` even bearings, from `from` metres out by `step`
       * to `far`; the cloth stops `off` short of what stands there, and the bound is made soft over `wide` bearings
       * to either side.
       */
      room: { bearings: 720, from: 0.5, far: 1.7, step: 0.005, off: 0.03, wide: 8 },
      /**
       * The cloth with the lamps out (decision (1066), point 4 (1)), toward the approved S1-out. Three trials of
       * decision (1145), point 6, Dec 17 (sat at 3840 by 2400, software drawing, the living room's first view):
       * S1-out's cloth stays warm on the left (188 122 67) and is cool only right of the trunk and at the near rim
       * (169 134 111, 135 101 73). So the night comes from one side: `side` is the way it comes from on the floor in
       * the room's frame (x to the right of the first view, z toward it), `across` from where to where it comes on,
       * in metres from the trunk along that way. By that share the bulbs' light on the cloth falls to `keep` of what
       * it is from `from` metres from the trunk to `to`, and a cool light `cool` is laid on. `under` is the share of
       * the room's lamps under which the night comes on (0.08 is the lowest named level, Dark): at any level a
       * visitor names there is none of it, and it comes whole with lights out. Only on a cloth drawn out before the
       * gifts (seat=cloth). The way is the living room's by eye; the cabin and the studio are NOT SEEN.
       */
      night: { from: 0.4, to: 0.8, keep: 0.8, cool: [0.02, 0.15, 0.42] as Rgb, under: 0.08, side: [0.94, 0.34] as [number, number], across: [-0.15, 0.55] as [number, number] },
      /**
       * The yarn told from afar (decision (1066), point 4 (2): a weave that holds at 4K own pixels). Where a
       * thread is too narrow in the picture to be told, the yarn's unevenness is drawn in runs of threads: a run
       * is `cell` pixels wide at the least and twice as many threads as the run before it, one run fading into
       * the next, so nothing of it is finer than the picture and nothing swims as the eye comes near. `strength`
       * is its share of the yarn's own unevenness (cloth.slub) where a run is one thread, and it falls by the
       * power `fall` of a run's threads. `along`: it goes out between these two shares of a pixel that the yarn's
       * drift along a thread takes. Only on a cloth drawn out before the gifts (seat=cloth). The numbers are from
       * a model in numpy of the cloth's own rule, BY MODEL: the spread of a flat cloth's levels is 7.2 with its
       * threads told, 5.0 where they cease to be told, 3.1 at the first view at 4K (0.9 without). Not yet sat.
       */
      yarn: { cell: 2, strength: 2.5, fall: 0.25, along: [0.25, 0.5] as readonly [number, number] },
      /**
       * One low ruck over the drawn out part (decision (1066), point 4 (2)), so that it does not lie as a pressed
       * sheet: a single ridge in the bow's flank before the first gift's corner, where the slack of a cloth drawn
       * toward the gifts gathers. `high` its height at its middle and `wide` half its width, `half` half its
       * length, metres; `aside` how far before the first corner its middle lies, as a share of the bow's `turn`
       * past its `flat`; `at` where between the cloth's rim as it lay and the drawn rim; `lean` how far it is
       * turned from lying across the spoke, radians, its end toward the gifts the farther out; `least`: no ruck
       * where the cloth is drawn out less than this at its place. BY RULE, the numbers NOT SAT in a picture.
       */
      ruck: { high: 0.016, wide: 0.045, half: 0.17, aside: 0.25, at: 0.5, lean: 0.45, least: 0.1 },
      /**
       * Soft folds over the drawn out part (the same point): low broad swells that run out toward the drawn rim,
       * as a cloth pulled from one side lies. One runs through each gap between two gifts that stand side by
       * side (midway between the bearings of their middles), and one lies in the bow's other flank, `aside` of
       * the bow's `turn` past the last corner's `flat`, as the ruck lies before the first. `high` and `wide`
       * (half the width) as the ruck's; `at` where a fold's middle lies between the rim as it lay and the drawn
       * rim; `run`: half its length as a share of how far the cloth is drawn out there; `lean`: each is turned so
       * far from its spoke, radians, one this way and the next the other; `least` as the ruck's. BY RULE, NOT SAT.
       */
      soft: { high: 0.007, wide: 0.085, aside: 0.25, at: 0.55, run: 0.45, lean: 0.3, least: 0.1 },
      /**
       * Where the ruck and the soft folds give way: they are gone `hem` from the rim (the hem lies on the floor)
       * and whole `hemEase` farther in; they are gone within `off` of a thing that lies on the room's floor (a
       * rug: the plan's box, which the living room's rug is turned 5 degrees in with 0.07 m of fringe past its
       * ends, both inside the `off`) and whole `offEase` farther off. Under a gift they are pressed as the folds
       * are. With no room told there is neither ruck nor fold: what lies on the floor is then not known.
       */
      relief: { hem: 0.02, hemEase: 0.05, off: 0.18, offEase: 0.12 },
    },
    /** The cut where the skirt closes: one edge lies over the other by `lap`, lifted by `lift`, settling over `ease`. */
    seam: { lap: 0.016, lift: 0.0022, ease: 0.035 },
    /**
     * How dark the bottom of a fold is against open cloth: the share taken for each unit of hollow, the most taken,
     * and how far to either side the cloth is read to tell a hollow: wide, so a hollow is soft and no thin line.
     */
    hollow: { each: 0.7, most: 0.3, reach: 0.04 },
    /** The three shapes, near to far: rings from the hole to the rim, and spokes round. */
    shapes: [
      { rings: 72, spokes: 288 },
      { rings: 44, spokes: 192 },
      { rings: 26, spokes: 120 },
    ] as const,
    /** Which shape is drawn: the first while the cloth is at least this wide in the picture (pixels), the second down to the next number. */
    shapeFrom: [520, 170] as readonly [number, number],
  },
  /**
   * The gold star (P1's first cell, S1e): five points, each face ridged from the middle to its tip, front and back
   * alike, two halves meeting in a seam round the outline; under it a cone sleeve that slips over the fir's leader
   * (S1e), the fixing that shows. Satin brushed brass, no punched dots (S1e's star has them; P1's has not).
   * tall: the star from its lowest tips to its top tip, by the visitor's size. Medium is row 74's.
   * Every other length is a share of `tall`, so the three sizes are one star.
   * inner: how far a valley lies from the middle, as a share of a tip's distance. deep: front to back at the middle.
   * seam: how thick the seam is where the two halves meet. soft: how wide a ridge, a valley and the rolled edge
   * turn from one face to the next.
   * sleeve: its length, its radius at the top and at the foot, how far its foot lies under the leader's tip
   * (`seat`), how far its top stands up inside the star past the lowest valley (`into`), and its rolled lip.
   * sides: how many sides the sleeve has at each of the three shapes; shapeFrom as the gifts' (the star's height
   * in pixels).
   */
  star: {
    tall: { Small: 0.2, Medium: 0.27, Large: 0.355 } as Readonly<Record<string, number>>,
    inner: 0.42,
    deep: 0.3,
    seam: 0.012,
    soft: { ridge: 0.014, valley: 0.005, rim: 0.012 },
    sleeve: { tall: 0.32, top: 0.03, foot: 0.058, seat: 0.2, into: 0.05, lip: 0.012, lipWide: 1.14 },
    sides: [24, 12, 8] as readonly [number, number, number],
    shapeFrom: [160, 40] as readonly [number, number],
    /**
     * The brass: its colour as linear light; how rough it is along the brushing and across it; `satin` the share
     * of the room's wide light it gives back as a face looks at it; `mirror` the share it gives back along the
     * mirrored line, made by rule from the room's own sky and lamps, and `split` how soon that mirrored room
     * turns from its floor's colour to its ceiling's; `coat` the lacquer's share of a lamp, given back uncoloured; `bulbs` its share of the tree's
     * bulbs; `edge` how much brighter it is seen along a face; `lines` how far a brushed line leans the face and
     * `linesIn` how many of them lie in one star's height; `sleeveDark` what the sleeve keeps of the brass.
     * `share`, `far` and `shade`: the star's own share of the fir's rig and of the far bulbs, and what the fir's
     * shade leaves it of the sky and of a lamp, kept apart from the floor's (`light.share`, `light.lamps`,
     * `light.bulbs.share`, `light.shadeLeast`), so that a fit of the cloth's light does not move the star.
     * Variant 3 (decision (168)), so that the faces differ one from the next as S1e's do and none stands as a
     * white panel: the mirrored upper room is no one colour, it is brighter toward each lamp by `side` times that
     * lamp, as narrowly as `sideTight` (the power of the cosine between the mirrored line and the way to the
     * lamp); on the star's faces only, not on the rolled edge and not on the sleeve. `floor`: how many times
     * lighter the mirrored floor is than the room's own lower colour, since under the star stand the lit tree and
     * the floor it lights. `coatCool`: the lacquer's share of a lamp that is bluer than red (the window's cold
     * one); at 0 the lacquer gives none of it back, so no face reads blue at that lamp's mirrored line.
     * mirror 0.38, side 7, sideTight 6 and floor 4.8 are fitted by tries on the close view and the hero, not
     * computed: the display is no plain curve.
     */
    metal: { colour: [0.6, 0.46, 0.28] as Rgb, along: 0.09, across: 0.34, satin: 0.16, mirror: 0.38, split: 0.65, side: 7, sideTight: 6, floor: 4.8, lamps: 2.6, coat: 0.35, coatCool: 0, bulbs: 0.9, edge: 0.35, sleeveDark: 0.8, lines: 0.22, linesIn: 120, share: 0.36, far: 0.5, shade: [0.35, 0.12] as readonly [number, number] },
    /**
     * The punched pattern (S1e's star is pierced tin): `rows` of holes in one star's height, every other row set
     * half a step along; `size` a hole's radius as a share of the step; `press` how far the metal round a hole
     * leans in, which is what catches a lamp as a point; `clear` how many steps from a ridge, a valley or the
     * edge stay whole; `dark` how much darker the inside reads through a hole with the glow off; `points` how
     * bright the glow reads through a hole, times the glow's share (past share 1 by its root, as the faces) and
     * times the face's own share of the glow (`glow.kept` on a face turned from it, 1 on one turned to it); `told` the two grains (steps to one dot of
     * the picture) the pattern fades between, to its own mean, so it never shimmers.
     * rows 50: read by eye off S1e's star, about 40 to 50 rows in its height. At 28 the holes stood as sparse rows of
     * dots along the arms' edges; from 44 they are a close field of points over each face, and at the hero's distance
     * they are under the fade and drawn as their mean.
     * Variant 3 (decision (168)): the rows run along an arm's ridge and are counted from it. Each hole has its
     * own seed, of its place in the rows and of its face, both in the star's own space, so a hole is the same
     * hole at every turn of the tree. By the seed its middle is moved from its place by up to `shake` of a step
     * each way, and its radius is smaller by up to `sizes` of `size`, evenly; so the holes' mean share of the
     * metal is pi * size^2 * (1 - sizes + sizes^2 / 3), which is what the fade draws. By the seed too one hole
     * gives between 1 - `vary` and 1 of the light behind it, and that light falls by `fall` from the star's
     * middle, where its lamp would sit, out to a tip.
     * On a face turned to the glow the glow spills on the metal: no light laid on, but a tint that takes
     * `takes` (of the green, of the blue) off what the metal gives back, `spill` of it at a hole's rim, easing
     * to `between` of it at `reach` steps from the hole's middle and past it.
     * Drawing 1 of the glowing faces (decision (168), point 5; kept by its lines and decision (177)'s floor):
     * such a face is dark metal with pale holes, not a lit panel. `glow.faces` 0.1 (was 0.2) and `points` 0.68
     * (was 0.8), and three things the two numbers alone could not reach (tries h, i, j: with the faces' share
     * low enough for the darkest tenth the mean's red fell under its line, and points high enough to lift it
     * burnt the holes white). `dim`: the tint takes this share of the red too, so the metal between the holes
     * is browner and not only more orange. `halo`: round a hole, out to `reach`, the metal takes this share of
     * the way to what the hole itself shows, so a hole reads as a point of light with a soft rim and the pale
     * part of the face is wider than the holes alone; a blend toward the hole, never light laid on, so no rim
     * is lighter than its hole. With `dim` 0 and `halo` 0 the rule is variant 3's. `reach` 0.5 (was 0.4) and
     * `takes` 0.65, 0.85 (were 0.6, 0.65) are fitted with them.
     * Far off, where the holes are under the fade, their mean would leave a glowing face one flat colour, which
     * at the hero read as an orange panel. There the holes of a glowing face are told in groups: `groups` steps
     * of the punch make one group, in the same rows and with the same shake, each group one soft point of light
     * `groupWide` of its own step in radius (whole to half of that, eased out to it), the mean of the groups the
     * holes' own mean; `grouped` is how far the mean is gathered so (0: not at all, the flat mean). The soft
     * ring round the holes is gathered the same way but can be no more than whole, so a grouped face is a
     * little darker than its flat mean (measured at the hero: 5 and 7 of 255 on the two faces' red). A group
     * fades to the mean by the same two grains of `told`, counted in its own steps, so it never shimmers either,
     * and where a hole is told (the close view) nothing of it is drawn. Only on a face turned to the glow, by
     * the glow's share: with the glow off, and on the other eight faces, the far view is as it was.
     */
    punch: { rows: 50, size: 0.2, shake: 0.16, sizes: 0.5, press: 0.2, clear: 0.25, dark: 0.75, points: 0.68, spill: 1, reach: 0.5, takes: [0.65, 0.85] as readonly [number, number], between: 0.7, dim: 0.2, halo: 0.8, groups: 3, groupWide: 0.35, grouped: 1, vary: 0.6, fall: 0.6, told: [0.25, 0.5] as readonly [number, number] },
    /**
     * The glow (row 106's fifth name), the star's own warm light. At share 1 a face turned to where the glow falls
     * from (`from`, in the room, so the lit faces move as the tree turns) gives back `faces` of the brass's own
     * colour, tinted `tint` of the way to the glow's; a face turned from it keeps `kept` of that; `even` of the
     * glow's colour is added to every face alike, kept small since an even light is what flattens the star; the
     * ridges add `ridges` of the glow's colour. Past share 1 the faces climb by the root of the share and the ridges
     * straight, so in the film's burst the facets still read and the ridges are what burns. Until the scene hands the share by setGlow, what stands over `over` in the one level number is
     * read as the share: the film's burst, and nothing of the steady glow, which one number cannot tell from the
     * room's light.
     * `burn`: what the film's burst adds, by the share over 1 alone, so that at share 1 and under nothing of it is
     * seen: `ridges` of the burning colour along the ridges in a band `wide` times the ridge's soft width, and
     * `core` of it at the star's middle, falling off over `reach` of the star's height; the burning colour is the
     * glow's, `white` of the way to white.
     * `turned`: how straight a face must look to where the glow falls from to take none of it, and all of it
     * (the cosine between the face's own flat way and `from`): so two faces glow and their neighbours do not.
     * Variant 3 (decision (168)): the colour, `from`, `turned` and ridges 0.07 are fitted by tries so that the
     * L arm's lower face and the lower right arm's left face glow at the close view, as on S1e. The aim for a
     * glowing face, read off S1e as mean, lightest tenth and darkest tenth of 255: 172,101,36 / 223,150,81 /
     * 126,56,2 and 171,105,38 / 229,155,78 / 110,56,6. `faces` 0.1 is drawing 1's (see the punch's words):
     * with it both `faces` x `kept` and the holes' points x `kept` are lower on the eight other faces too, each
     * about 0.01 of the wall darker at the hero.
     */
    glow: { colour: [1.0, 0.5, 0.17] as Rgb, faces: 0.1, kept: 0.08, tint: 1, even: 0.01, ridges: 0.07, from: [-0.5, -0.65, 0.57] as Rgb, turned: [0.7, 0.92] as readonly [number, number], over: 1, burn: { ridges: 1.2, wide: 1.8, core: 1.0, reach: 0.12, white: 0.45 } },
    /**
     * THE HOLES SEEN THROUGH (decisions (886) point 4, (892); the word star=deep, ON by (941)). Close, where the holes are
     * told one by one, a hole is drawn as a hole in metal that has a thickness: `thick` of a step of the punch.
     * The eye that looks straight into a hole sees the lit inside, `inside` of the glow through it at the most,
     * rising from nothing to whole as the face turns to the eye between the two numbers of `straight` (the
     * cosine of the turn), whichever way the face is turned to where the glow falls from. Where the eye's line
     * through the front of a hole meets the metal before the back, the hole's wall shows as a crescent: the brass
     * with `wall` of the room's light on it and `wallGlow` of the glow. And the pressed rim shades the metal
     * round a hole by `rim` of its light. Far off, where the holes are drawn as their mean, none of this is drawn.
     * Judged by the lead's eye on drawing two (decision (941), point 2).
     */
    through: { thick: 0.35, inside: 0.6, straight: [0.25, 0.8] as readonly [number, number], wall: 0.45, wallGlow: 0.35, rim: 0.25 },
  },
  /**
   * The crystal beads (G1's second cell, S1-G): round beads of clear cut glass on a pale thread, a big one and a
   * small one by turns, one on every piece the stand-in lays (./standin.ts, 0.017 m apart), so a pair lies on two
   * pieces and no bead touches the next. big and small: a bead across, in metres. G1's big beads are of one size by
   * the eye, so the sizes are even; the seed only rolls each bead about its thread, so no two show the same facets.
   * apart: a new length of garland begins where a piece lies more than this many pieces' steps from the one before.
   * cut: how each of the three shapes is cut, [facets round, rings of corners between the two holes], the big bead's
   * and the small one's; every facet is a flat triangle. The first shape alone is cut as fine as G1 shows a bead
   * (some sixteen facets round); the two lighter ones are for a bead of a few pixels. thread: its half width, and its sides at each shape (none
   * at the lightest). shapeFrom as the gifts': the least width in pixels of a big bead for the first shape and for
   * the second.
   * rest: where a bead stands off its laid piece so that no shoot's middle line runs inside a big bead
   * (./beadRest.ts). `clear` the least way from a big bead's skin to a shoot's middle line; `stride` the step the
   * way off is sought by and `most` the farthest a bead may stand off; `ease` what a bead gives up of its
   * neighbour's way off a metre farther along the garland, and `round` the length along it over which the line
   * turns from level to that; `fair` the times the beads between two that moved are
   * drawn out toward the line of their neighbours; `passes` the most times the beads are eased and read again.
   * `swag` the laid pieces from one rest of the thread to the next at the least (46: 23 big beads from high point
   * to high point, counted on the approved picture of the garlands), 0 for no swags; `slack` the thread's length
   * between two rests by the length of the laid pieces between them (1: the beads as close as they were laid,
   * which hangs near taut, since the way round on the tips is longer than the laid pieces' way; 1.1 hangs about as
   * deep as the approved picture's swags, with a little bare thread between the beads); `deep` the deepest a chain may hang, as the half of
   * its width by the chain's own measure; `soft` how round, in metres, the thread comes to lie on the crown;
   * `least` the fewest pieces of a swag that the lowest boughs hold up half way; `lie` the times each bead of the
   * hung thread comes half way to the middle of its two neighbours, so the thread lies round over a rest and turns
   * no corner there; `even` the most times the beads are set at even steps along the thread after some stood off a
   * shoot, so the bare thread between two beads is nowhere wider than a small bead.
   * `dip`, how Swag's beads hang (./beadDip.ts; Spiral and Cascade read nothing of it): a string that is wound
   * on round the trunk, not a ring, rests twice a round, at the two edges of the tree as the first view shows it,
   * and at its two ends. `first` is where one edge stands about the trunk from the front of the first view (a
   * quarter round), the other half a round on. The pass in front hangs from two rests of one height in one dip;
   * the pass behind takes the whole way up to the next. `deep` is the dip's depth by the way up from one round to
   * the next, and `most` the most it may be by the pass's width across the tree (S1-G: about 0.85 of the way up on
   * the low passes, about 0.3 of the width on the high ones, READ off the picture). `end` the share of a pass
   * under which a rest by an end of the string is left out; `cuts` the cuts a pass is measured by; `even` stands
   * in place of the `even` above (6 left nine steps of the first view's fir wider than a small bead's rule, 12
   * none, MEASURED).
   * `round` the rests a round: 2 as above; with 3 the rests stand a third of a round apart, the first at two
   * thirds of `first` (a sixth of a round from the front, so the front's middle is the middle of a pass), every
   * pass climbs its own share of the way up to the next round and dips.
   * `boughs`, the second drawn variant, the one taken (decision (102)): with `on` the thread is drawn in to the boughs where they fall short of
   * the crown's outline, and nowhere stands farther out than it did. A place on the thread has a bough under it
   * where a shoot passes within `across` of it round the tree and `up` of it in height, no deeper in than `in`;
   * the thread lies `stand` outside the outermost such shoot. A shoot carries the thread only where the thread
   * lies on shoots for `hold` of its way: one tip that points out alone is passed by. A gap between two boughs
   * narrower than `span` the thread spans; where no shoot is found for longer, it runs straight between the
   * places beside it; into a wider hollow it goes by no more than `slope` of the way along it. `fair` is the
   * length of thread over which that line is evened. With these numbers 50 of the hero's 852 beads stand farther
   * than 50 mm from every shoot, 138 on the outline (MEASURED); slope 1 left 42 and drew the thread in at the
   * edges in an S one can see.
   * `cut` is how finely a shoot is read along its length. Off, the thread lies on the outline as the first variant.
   */
  beads: {
    seed: 20261213,
    big: 0.024,
    small: 0.008,
    apart: 1.75,
    cut: { big: [[16, 7], [8, 3], [6, 2]], small: [[8, 3], [5, 1], [4, 1]] } as Readonly<Record<'big' | 'small', readonly (readonly [number, number])[]>>,
    thread: { half: 0.0006, sides: [3, 3, 0] as readonly [number, number, number] },
    shapeFrom: [10, 4.5] as readonly [number, number],
    /**
     * The rests made ahead (./beadAhead.ts, decision (102) point 6): once a garland of beads is built, the rests a
     * next change would ask for are made a part at a time while the page stands. `drapes`: the drapes whose rest is
     * made with the same rows; `rows`: the rows more and less whose rest is made with the same drape. `turn`: the
     * milliseconds of its own work after which a turn of the page takes up no further part (a part is about one
     * millisecond, two at the most; a turn ends at most one part past this).
     */
    ahead: { on: true, drapes: ['Spiral', 'Swag', 'Cascade'] as readonly string[], rows: [-1, 1] as readonly number[], turn: 2 },
    rest: { clear: 0.001, stride: 0.001, most: 0.2, ease: 0.5, round: 0.04, fair: 12, passes: 24, swag: 46, slack: 1.1, deep: 2.5, soft: 0.01, least: 12, even: 6, lie: 2, dip: { first: Math.PI / 2, deep: 0.8, most: 0.3, end: 0.25, cuts: 128, even: 12, round: 2 as 2 | 3, boughs: { on: true, across: 0.015, up: 0.015, stand: 0.013, in: 0.3, hold: 0.1, span: 0.25, slope: 0.5, fair: 0.08, cut: 0.008 } } },
    /**
     * The glass, made by rule: nothing of the picture is read, so a bead costs one plain draw. `colour` the glass's
     * own, as linear light. `body` the share of the room's light, taken from both sides of a facet, that a facet
     * gives to the eye, and `differ` how far one facet stands over or under that as the eye moves round it (a
     * number of the facet and of the eye's line alone, never of the clock). `rim` what the bead's edge adds, where
     * a ball of glass gathers its light, from `rimFrom` of the way out from its middle. `mirror` the share of the
     * room's sky a facet gives back along its mirrored line. `lamps` a lamp's flash on a facet turned to mirror it
     * and `tight` how narrow that flash is; `inner` the share of it a facet on the far side throws back through the
     * bead. `bulbs` the tree's near bulbs mirrored the same way, `bulbsTight` how narrow, and `glow` the share of
     * the bulbs' light that fills the bead. `speck` the share of the facets that split their light to a colour
     * (S1-G's blue and red specks) and `speckDeep` how far from white. `thread` the thread's colour. `share`, `far`
     * and `shade`: the beads' own share of the fir's rig and of the far bulbs, and what the fir's shade leaves them
     * of the sky and of a lamp, kept apart from the floor's and the star's.
     * `see`: the body seen through. The beads are laid over the picture drawn before them, so what stands behind a
     * bead shows in it: the least share of it a facet hides, what the cut adds to that at the most (a facet's own
     * number: the cut breaks the view facet by facet), and the share the rim hides, where the glass gathers the
     * room's light instead.
     * `window`: the white window of G1, a lamp mirrored whole on the one or two facets a bead turns to it. `gain`
     * times the lamp's light at the bead, `most` at the most (over 1: over white), `white` of the way from the
     * lamp's colour to white; `from` the two cosines a facet's turn to the mirrored line eases between, at each of
     * the three shapes (the coarser the cut, the wider a facet).
     */
    glass: {
      colour: [0.93, 0.96, 0.98] as Rgb,
      body: 0.6,
      differ: 0.75,
      rim: 1.4,
      rimFrom: 0.5,
      mirror: 0.8,
      lamps: 1.6,
      tight: 60,
      inner: 0.6,
      bulbs: 2.2,
      bulbsTight: 40,
      glow: 0.5,
      speck: 0.1,
      speckDeep: 0.75,
      thread: [0.78, 0.76, 0.7] as Rgb,
      share: 0.36,
      far: 0.5,
      shade: [0.5, 0.2] as readonly [number, number],
      see: [0.08, 0.34, 0.9] as readonly [number, number, number],
      window: { gain: 4, most: 2.5, white: 0.7, from: [[0.978, 0.989], [0.93, 0.96], [0.88, 0.925]] as readonly (readonly [number, number])[] },
      /**
       * The glass from far. Where a bead is small in the picture its facets are not told apart, and what they
       * carry together lies on the bead as a whole: `from` the big bead's share of the picture's height under
       * which that is whole and over which it is not at all (no metres and no pixels, so every lens and every
       * size of picture agree); `see` the share of what stands behind that the whole bead then hides; `lamps`
       * the lamps' light spread over it; `point` its white point, where the round of the bead mirrors a lamp or
       * a near bulb, by the window's own measure; `tight` how narrow that point is.
       */
      small: { from: [0.026, 0.048] as readonly [number, number], see: 0.85, lamps: 0.35, point: 1, tight: 40 },
      /**
       * The string from far (decision (132) point 4b; S1-G's string as it stands at the first view's distance).
       * Kept with drawing 2 (decision (233)). One rule, by a bead's size on the screen alone: `from` the big bead's
       * share of the picture's height under which the rule is whole and from which it does nothing (0.011 is
       * S1-G's own bead at that distance; the near views, G1's and S1-G's own, stand over the second number), in
       * the page's own picture only, not in a picture a glass ball mirrors. Where it is whole a bead is drawn
       * `broad` times broader about its own middle (which does not move; the thread is not touched), of its
       * facets' flashes (the sky, the lamps, the bulbs, the window) the share `flashes` is kept, the body's light
       * is taken `body` times, the facets stand even beside each other by `even` (1 = no facet darker than the
       * next), of the far glass's white point the share `point` is kept, and the whole is drawn by `tone`.
       * With broad 0, flashes 1, body 1, even 0, point 1 and tone 1, 1, 1 no dot of any picture moves.
       */
      string: { from: [0.011, 0.017] as readonly [number, number], broad: 0.3, flashes: 0.25, body: 0.87, even: 1, point: 0, tone: [1, 0.99, 1.11] as Rgb,
        /**
         * DRAWING 2 (kept, decision (233)): the far bead as glass, by the same one rule. `blot` the dark of the
         * tree standing in the bead: `at` how far from the bead's middle it may lie (in half breadths, along a
         * line of the bead's own, so another place in each bead), `vary` how far it is stretched and sized by the
         * bead's own two numbers (0: round and one size), `wide` the two shares of the half breadth its
         * edge eases between, `tone` what the bead's light is drawn by inside it. `glint` the white of the glass, three
         * small dots at the bead's own places (one across the middle from the blot, two on a second line of the
         * bead's own) and not inside the blot: `at` how far out, `wide` a dot's edge, `gain` how many times
         * lighter. `seam` the small bead between two big ones: `broad` the share of the broadening it takes,
         * `light` the share of its light it keeps. With blot.tone 1, 1, 1, glint.gain 1, seam.broad 1,
         * seam.light 1 and the body 0.82 it is variant 1 to the dot (MEASURED at the first view).
         */
        blot: { at: 0.45, vary: 0.7, wide: [0.18, 0.42] as readonly [number, number], tone: [0.24, 0.22, 0.6] as Rgb },
        glint: { at: 0.8, wide: [0.22, 0.48] as readonly [number, number], gain: 2.2 },
        seam: { broad: 0, light: 0.36 },
      },
    },
  },
} as const;

export type TrimSettings = typeof trimSettings;
