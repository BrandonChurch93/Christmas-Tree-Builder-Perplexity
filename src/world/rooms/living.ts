// The Fireside Living Room, first real piece: the shell, the dark wood floor, the stone hearth with its brick
// firebox and fire, the window with the night outside, drawn on the plan (./plan.ts) and lit in four layers that the
// app can dim one by one: the lamps, the fire, the window and the tree's glow.
// Surfaces are made by rule in the shader (no pictures to load, the same on every machine). The light is worked out
// for each pixel from the layers' lights with no cast shadows yet: the baked layers replace it (kit/03-METHOD.md).
// Nothing here reads a clock: the time is handed in by setTime.
// The bookcases carry books made by rule and the armchair has its form by rule. The rug is a stand-in drawn by rule in its own measures.
import * as THREE from 'three';
import { piecesOf, turnGroup } from './pieces';
import { drapeDeep, drapesDrawn, drapesOf, onWallOf } from './drapes';
import { broadDrawn, clothDrawn, planDrawn } from './windowDrawn';
import { fromTrunk, ROOM_SIZE, roomTurn, SHELL_REACH, TREE_CLEARANCE, WALL_THICKNESS, wallPieces, type RoomPlan } from './plan';
import { atan2, cos, pow, sin } from '../../core/exact';
import { hash01 } from '../../core/random';
import { lookSettings } from '../../core/lookSettings';
import { buildFirShoots, type FraserTwigs, type NeedleLight } from '../tree/fraser';
import { clip, layFieldstone, polygonArea, type FaceRule } from './fieldstone';
import { layKerbStones } from './kerb';
import { DRAPE_REGION, lightKey, lightSheet, type LightSheet } from './lightSheet';
import { LIVING_LIGHT, LIVING_LIGHT_KEY, LIVING_TREE_ROUND } from './livingLight';
import { LIVING_LIGHT_NEAR, LIVING_LIGHT_NEAR_KEY, LIVING_TREE_ROUND_NEAR } from './livingLightNear';
import { LIVING_LIGHT_SMALL, LIVING_LIGHT_SMALL_SIZE } from './livingLightSmall';
import { LIVING_LIGHT_NEARSMALL, LIVING_LIGHT_NEARSMALL_SIZE } from './livingLightNearSmall';
import { lampsRule, ownProgram, roomPrograms, roomSettings, type Rgb } from './roomSettings';
import type { StandInRoom } from './standin';

/** How far a shelf board's front stands behind the fronts of its case's sides, metres. */
const BOARD_BACK = 0.01;

/** The level the scene hands to setLevel with the lamps out (roomLevel in src/scenes/blockout.ts): the lamps layer is 0 there. */
export const LEVEL_LAMPS_OUT = lampsRule.out;

/**
 * What ready() says of the room's baked light: how many sheets were asked for, how many came and how many failed.
 * came + failed is asked. The room draws by its baked light only when every sheet came (failed is 0 and asked is
 * not); with a sheet failed it draws by its plain light, as it does where no sheet is asked for (asked is 0: the
 * stand-in, Node, a plan the sheets were not baked from). ready() never rejects.
 */
export interface RoomLight {
  readonly asked: number;
  readonly came: number;
  readonly failed: number;
}
/** The word where no sheet is asked for. */
export const NO_ROOM_LIGHT: RoomLight = Object.freeze({ asked: 0, came: 0, failed: 0 });

/**
 * The waits before a file of the room's that failed is asked for again, milliseconds: half a second before the
 * second ask and one and a half before the third. Three asks in all; a host's passing fault is over by then or
 * it is no passing fault.
 */
export const ROOM_FILE_WAITS: readonly number[] = Object.freeze([500, 1500]);
/** What sets a wait going and what ends one before its time. The page's own clock, but for a test. */
export interface RoomFileTimer {
  set(run: () => void, ms: number): unknown;
  clear(wait: unknown): void;
}
const PAGE_TIMER: RoomFileTimer = {
  set: (run, ms) => setTimeout(run, ms),
  clear: (wait) => clearTimeout(wait as ReturnType<typeof setTimeout>),
};
/**
 * Asks for one file of the room's, and asks again when it fails: once more after each of the waits, so three
 * asks in all by ROOM_FILE_WAITS. came is told once, with the file, by the ask that got it; failed is told once,
 * when the last ask has failed. A file that comes at the first ask sets no wait and takes no other path than
 * before. No ask goes out once stopped() says so (the room is gone, a material's turn was dropped): a failure
 * then is the last, and a wait that runs out then asks no more. What comes back ends a wait in hand at once,
 * as a failure, so that nothing hangs on a clock after the room is gone; it does nothing while an ask is on its
 * way (that ask's own answer is still told) and nothing after the end.
 */
export function askRoomFile<T>(
  ask: (came: (file: T) => void, failed: () => void) => void,
  came: (file: T) => void,
  failed: () => void,
  stopped: () => boolean,
  timer: RoomFileTimer = PAGE_TIMER,
  waits: readonly number[] = ROOM_FILE_WAITS,
): () => void {
  let asks = 0;
  let over = false;
  let wait: { id: unknown } | null = null;
  const end = (): void => {
    if (over) return;
    over = true;
    failed();
  };
  const go = (): void => {
    asks += 1;
    let answered = false;
    ask((file) => {
      if (answered || over) return;
      answered = true;
      over = true;
      came(file);
    }, () => {
      if (answered || over) return;
      answered = true;
      if (stopped() || asks > waits.length) {
        end();
        return;
      }
      wait = { id: timer.set(() => {
        wait = null;
        if (stopped()) end();
        else if (!over) go();
      }, waits[asks - 1]!) };
    });
  };
  go();
  return (): void => {
    if (over || !wait) return;
    timer.clear(wait.id);
    wait = null;
    end();
  };
}

/**
 * The event by which the room tells the page of its loads, on window (Decision (820)). Its detail is a
 * RoomLoading. A page that shows a bar for the wait listens for it; nothing in the room waits on who listens.
 */
export const ROOM_LOADING_EVENT = 'ctb:room-loading';
/**
 * How far the room's loads are: of is the number of files the room waits for before its light is ready (its
 * light sheets and the files of its measured materials, as first asked for), done how many of them have
 * settled, come or failed after their last ask. Both whole numbers; of is the same in every event of one room.
 */
export interface RoomLoading {
  readonly done: number;
  readonly of: number;
}
/** Tells the page, where there is one: an event on window. Nothing is told where there is no window. */
function tellPageOfLoads(word: RoomLoading): void {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function' || typeof CustomEvent !== 'function') return;
  window.dispatchEvent(new CustomEvent<RoomLoading>(ROOM_LOADING_EVENT, { detail: word }));
}
/**
 * Counts one room's loads and tells them. add(files) counts files asked for, until begin(); begin() fixes of
 * and tells done 0 once; settle() is called once for each counted file when it has come or failed, and tells
 * done one higher each time. A failed file counts as done, so a bar that follows the count never hangs. A file
 * that settles before begin() is told right after the first word, never before it. end() is the room gone:
 * nothing is told after. A room that waits for no file tells nothing at all. What is told is the count alone:
 * the room's ready() and what it draws do not read it.
 */
export function roomLoads(tell: (word: RoomLoading) => void = tellPageOfLoads): {
  add(files: number): void;
  begin(): void;
  settle(): void;
  end(): void;
  readonly begun: boolean;
} {
  let of = 0;
  let settled = 0;
  let told = 0;
  let begun = false;
  let over = false;
  const say = (): void => {
    while (begun && !over && told < Math.min(settled, of)) {
      told += 1;
      tell(Object.freeze({ done: told, of }));
    }
  };
  return {
    add(files) {
      if (!begun && !over && files > 0) of += Math.floor(files);
    },
    begin() {
      if (begun || over) return;
      begun = true;
      if (of <= 0) return;
      tell(Object.freeze({ done: 0, of }));
      say();
    },
    settle() {
      if (over) return;
      settled += 1;
      say();
    },
    end() {
      over = true;
    },
    get begun() {
      return begun;
    },
  };
}

/** The quality levels a scene may tell a room (setQuality). A room that knows no levels leaves the call out, as
 * the stand-in does. */
export type RoomQuality = 'high' | 'medium' | 'low';

export interface LivingRoom extends StandInRoom {
  /**
   * The quality level the page draws at. The room reads the set of its measured materials that the settings name
   * for the level: the full set for high (the film is drawn at high), the lighter one for medium and low. Told
   * right after the room is built, in the same task, no file of another level is read. On a later change the room
   * reads the other set and swaps by itself; the set in hand stays drawn until both new files are there. ready()
   * asked after a change waits for it and never rejects, also where a change was taken back before its files came.
   */
  setQuality(level: RoomQuality): void;
  /**
   * The tree's detail number as the scene works it out for the level (0 to 1, levelAsk in src/scenes/levels.ts),
   * for what the room draws with the fir's own shoots: the mantel's greens. Once handed it stands in place of the
   * settings' number for the level, whichever of setQuality and setDetail is called first.
   */
  setDetail(detail: number): void;
  /** The layers as they stand: lamps, fire, window, tree. */
  layers(): { lamps: number; fire: number; window: number; tree: number };
  drawCalls: number;
}

/** The hearth stone's front and ends, metres past the slab's box: where the mortar lies, and how far over it the
 * shade of the flags' edge is drawn. */
const KERB_MORTAR = 0.0015;
const KERB_SHADE = 0.001;

const KIND = { plaster: 0, floor: 1, stone: 2, brick: 3, darkPaint: 4, timber: 5, leather: 6, rug: 7, ceiling: 8, log: 10, book: 11, linen: 12, fieldstone: 13, joint: 14, fir: 15, knit: 16, ember: 17, joinery: 18, mortar: 19, beam: 20, wax: 21, cordwood: 22 } as const;
type Kind = keyof typeof KIND;

/** The mean of the firebrick's grains over the face, as the text draws them: a share of the cells hold one round
 * grain, two of three pale (1) and the third dark (-0.5); a grain's radius lies between small and large, most of
 * them near small, and its edge falls over soft to each side of the radius, all in cells. A soft disc's area is pi times (its radius
 * squared and a fifth of soft squared), the edge's curve being the text's own. */
export const speckMean = (g: { share: number; small: number; large: number; soft: number; dark: number }): number => {
  const span = g.large - g.small;
  // The radius is small and span times the square of a number that lies evenly in 0 to 1.
  const radiusSquared = g.small * g.small + (2 * g.small * span) / 3 + (span * span) / 5;
  return g.share * (0.6667 - g.dark * (1 - 0.6667)) * Math.PI * (radiusSquared + (g.soft * g.soft) / 5);
};

/** A grate bar's front end: the middle line of the curve it turns up in, at the share t of its way (0 where the
 * level bar ends, 1 at its tip). Told as [height over the slab's top, distance before the firebox's back], metres.
 * The curve leaves the bar level, passes toward the bars' own end and rises to a tip that stands grate.tip over
 * the bar's middle and end.lean before the bars' end, so the tip leans forward and no part of it is upright. */
export const grateEnd = (grate: { from: number; deep: number; up: number; tip: number; end: { lean: number; from: number } }, t: number): [number, number] => {
  const s = 1 - t;
  const last = grate.from + grate.deep;
  return [grate.up + 0.006 + t * t * grate.tip, s * s * (last - grate.end.from) + 2 * s * t * last + t * t * (last + grate.end.lean)];
};

const NOISE = /* glsl */ `
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h22(vec2 p) { float n = h21(p); return vec2(n, h21(p + n * 17.0 + 3.1)); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { return (0.5 * vnoise(p) + 0.25 * vnoise(p * 2.03 + 7.1) + 0.125 * vnoise(p * 4.1 + 3.3)) / 0.875; }
// A joint's ramp rises from a to b as f nears 1, the joint's middle, and falls again past it. rampSum is the ramp
// summed from 0 to x; jointMean is the ramp's mean over a dot that reaches h to each side of f.
float rampSum(float x, float a, float b) { float c = clamp(x, a, b) - a; return 0.5 * c * c / (b - a) + max(x - b, 0.0); }
float jointMean(float f, float h, float a, float b) {
  float over = max(f + h - 1.0, 0.0);
  return (rampSum(f + h - over, a, b) - rampSum(f - h, a, b) + rampSum(1.0, a, b) - rampSum(1.0 - over, a, b)) / (2.0 * h);
}
`;

const VERTEX = /* glsl */ `
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying vec3 vTint;
// The room is turned about the trunk in the world. The light is worked out in the room's own frame, so the place
// and the normal are turned back into it.
uniform mat3 uTurnBack;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = uTurnBack * w.xyz;
#ifdef USE_COLOR
  vTint = color;
#else
  vTint = vec3(1.0);
#endif
  vN = uTurnBack * normalize(mat3(modelMatrix) * normal);
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const SURFACE = /* glsl */ `
precision highp float;
varying vec3 vP;
varying vec3 vN;
varying vec3 vTint;
varying vec2 vUv;
// The surface's kind. A material that has a program of its own holds it as a constant (ROOM_KIND, set where the
// material is made), so its program keeps that kind's lines alone; one that shares the program takes it at the
// draw. The lines below read it by the one name either way.
#ifdef ROOM_KIND
const int uKind = ROOM_KIND;
#else
uniform int uKind;
#endif
uniform vec3 uBase, uOff, uRoom;
uniform vec3 uFireReach, uSheetFireCol, uSheenOf, uSheetLampTint;
uniform float uTreeOnThings, uTreeBounce, uChairShine, uDrapePiece;
uniform vec4 uHide, uCrease, uKnit, uKnitLook, uKnitStrand;
uniform vec3 uHideLook, uHideRoom, uHideLap, uChairFoot, uChairTall;
uniform vec4 uChairAt;
uniform vec2 uHideWay, uHideTip, uHideSide;
// The painted wood's shine: how much of a light it gives back as a gleam, and how tight the gleam is.
uniform vec2 uPaintShine;
// uBrickSize: a firebrick's length and the height of a course, joint and all, in metres.
uniform vec2 uBrickSize;
// uBrickFace: a brick's own tone (the least, and how much more at the most), the share of the bricks that came
// from the kiln burnt, and the tone such a brick keeps. uBrickGrain: the face's cloudy grain (the least, how much
// more, so many to the metre) and how deep its pits are. uBrickLay: how far a joint wanders off the rule
// (metres), in drifts so many to the metre, and the pits so many to the metre.
uniform vec4 uBrickFace, uBrickGrain;
uniform vec3 uBrickLay;
// uBrickWear: how round a brick's corner is where two joints meet (metres), how much a joint's depth and its
// breadth waver along its length (shares, either way), and in places so many to the metre. uBrickEnd: the share
// of the bricks that are darker toward one end, and how much darker there.
uniform vec4 uBrickWear;
uniform vec2 uBrickEnd;
// The pale line at a pane's edge, in the night's own light.
uniform vec3 uPaneEdge;
uniform vec3 uDrapeAlong, uDrapeFree;
uniform vec2 uCloth, uClothNear, uClothRest, uDrapeGlass, uClothFold, uClothTone;
uniform float uClothRound;
uniform vec4 uThread;
uniform float uLamps, uFire, uWindow, uTree, uTime;
uniform mat3 uTurnBack;
uniform vec3 uLampAt[2];
uniform vec3 uLampCol[2];
uniform vec3 uUp, uDown, uFireAt, uFireCol, uFireBounce, uWinAt, uWinIn, uWinCol, uWinBounce, uTreeAt, uTreeCol;
uniform vec2 uWaver, uStone, uCorner, uUnder, uSoot;
uniform vec3 uMortar, uRugBlue, uRugRose, uRugCream, uRugGold, uRugPlum, uEmber, uGiltCol;
uniform vec4 uGilt;
uniform vec4 uSpine, uSpinePanel;
uniform vec2 uSpineBand, uSpineMark;
uniform vec3 uSpineGloss;
uniform vec3 uSpineLabel[3];
uniform vec4 uDoors[2], uDoorForm, uDoorShade;
uniform vec2 uDoorUnder;
uniform vec2 uSpill;
uniform vec4 uBed;
uniform vec4 uLump;
uniform vec3 uMouthTop;
// The mantel's beam: the middle and the size of its face up the room, and of its top into the room, metres.
uniform vec4 uBeam;
uniform float uBeamGrain;
// For the beam's front, its top and its ends: which of the material's planks runs along it, and from where.
uniform vec2 uBeamPlank[3];
uniform vec4 uRugSize, uRugBands, uRugFigure, uRugReach;
uniform vec3 uRugKin;
uniform vec3 uRugTassel;
// The rug's own file: its colour, knot by knot, laid once over the rug's body. uRugOn: 1 when the file is in hand.
uniform sampler2D uRugColour;
uniform float uRugOn;
// The armchair's hide as a measured leather: its colour and its form (the normal with the roughness), read on the
// three planes of the chair's own frame, in the place of the rule's fine grain only (the soft patches and the long
// folds stay the rule's). uHideOn is 1 once both have come; until then, and if either fails, the hide is drawn
// by rule. HIDE_MAP, HIDE_MEAN and HIDE_SHINE are constants of the text (armchair.hide.map).
uniform sampler2D uHideColour, uHideForm;
uniform float uHideOn;
// The books' spines from a drawn sheet: red a spine's tone (0.5 keeps the binding's colour), green its gilt, blue
// its label. uSpinesOn is 1 once the file has come; until then, and if it fails, the spines are drawn by rule.
// SPINE_SHEET and SPINE_GILT are constants of the text (bookcase.spine.sheet).
uniform sampler2D uSpinesForm;
uniform float uSpinesOn;
// The heap's logs as measured wood: a bark (its colour, and its form: the normal with the roughness) and a sawn
// end (its colour alone). uBarkOn and uEndOn are 1 once the files have come; until then, and if one fails, the
// bark or the ends are drawn by rule. BARK_MAP, BARK_MEAN, END_MAP, END_MEAN, END_EDGE and LOG_SKIN are constants
// of the text (woodStack.barkMap, woodStack.endMap), LOG_GREY and LOG_PALE two more (grate.char.grey, grate.char.pale).
uniform sampler2D uBarkColour, uBarkForm, uEndColour;
uniform float uBarkOn, uEndOn;
uniform vec3 uCordBark;
uniform vec3 uCordEnd;
uniform vec4 uCord;
uniform vec4 uCordLook;
uniform vec2 uCordTorn;
uniform vec2 uCordPale;
uniform vec3 uHeapFoot;
uniform vec4 uCase;
uniform vec3 uCasePaint;
uniform vec4 uCaseRight;
uniform vec3 uCaseRightPaint;
uniform float uBoard, uGloss, uGleamOfTree, uGleamOfWindow, uFloorPower, uBrickFire, uBrickHold, uBrickRoom, uSheen, uFlameSize, uCoals, uLogTop;
uniform vec4 uBrickLook, uBrickBody, uAsh, uChar, uBackSoot, uStain, uLogLook;
uniform vec3 uStainLook, uFollow, uLogTint, uLogLit;
uniform vec4 uStainEdge;
uniform vec3 uFlameFeet[3];
uniform vec4 uLog;
uniform vec2 uLogLie;
uniform vec2 uCheek, uPulse;
// The mantel's candles: where each stands, their colour, and how far their light reaches (0 strength: none).
uniform vec3 uCandleAt[4];
uniform vec3 uCandleCol, uWaxLit, uWaxCol;
uniform float uCandleReach, uCandleLit, uBedLight;
// The baked light: four sheets, one a layer, and where each big surface lies on them (./lightSheet.ts).
uniform sampler2D uSheetFire, uSheetTree, uSheetLamps, uSheetWindow;
uniform float uBoardsKeeps, uBaked, uSheetSide, uRake, uLampRake, uStoneLamps, uStoneBump;
// The measured material of the breast's stones: its colour, and its normal (red, green) and roughness (blue).
// uStoneOn is 1 once both have come. uStoneLook: how much of its light and dark, of its hue, of its normal, and of
// its roughness a stone takes. uStoneMean: the colour's mean and, last, the roughness's.
uniform sampler2D uStoneColour, uStoneForm;
uniform float uStoneOn, uStoneAcross;
uniform vec4 uStoneLook, uStoneMean;
#if FLAG_SHEET_ON
// The hearth stone's sheet (roomSettings stone.flagSheet): a measured cleft face in one file, its normal (red,
// green) and its tone about one half (blue). uFlagOn is 1 once it has come.
uniform sampler2D uFlagForm;
uniform float uFlagOn;
#endif
// The measured material of the floor's boards, held as the stone's is. uBoardsLay: how many of the material's own
// planks lie side by side across one repeat, the metres one repeat covers, how far a board's own tone moves it,
// and where the first seam between two of its planks lies, as a share of the repeat. uBoardsCut: the share of one
// plank's width a board is cut from. uBoardsEnds: 1 where the boards end by the room's own rule, 0 where the material
// says where they end.
uniform sampler2D uBoardsColour, uBoardsForm;
uniform float uBoardsOn, uBoardsCut, uBoardsEnds;
// The seam between two boards under the material: where it starts, as a share of the way from a board's middle to
// its edge; how much darker its middle is; how much less it shines.
uniform vec3 uBoardsSeam;
// Fine grain by rule under the material's own pixels. uBoardsSize: how many pixels a side the colour's file in
// hand has.
// uBoardsFine: how strong the grain is, how many of its streaks lie in a metre across a board, and along it.
uniform float uBoardsSize;
uniform vec3 uBoardsFine;
uniform vec4 uBoardsLay;
uniform vec4 uBoardsLook, uBoardsMean;
uniform vec4 uSheetRange, uSheetGain, uBreast, uFlags;
uniform vec3 uSlab;
uniform float uSlabFace, uSlabKeeps;
uniform vec4 uKerbGrain;
uniform vec2 uKerbMortar;
uniform vec2 uFine;
uniform vec4 uCleft, uCleftWay, uCleftLook;
uniform vec3 uCleftLong, uCleftForm;
uniform float uTreeSeen;
uniform float uSideBounce;
uniform vec3 uPlaceKeeps;
uniform vec2 uLampFillFront;
uniform vec3 uFillOver;
uniform vec3 uFillPlaster;
// uWallFall: the plaster walls' light at the ceiling, a share of what the rest gives, and how far under the
// ceiling the whole stands again, metres.
uniform vec2 uWallFall;
uniform vec2 uFar;
uniform vec3 uFarLevel[4];
uniform vec4 uCeilingTakes;
uniform vec3 uLampFill, uLampFillTint;
uniform vec3 uRegAt[20];
uniform vec3 uRegU[20];
uniform vec3 uRegV[20];
uniform vec3 uRegFacing[20];
uniform vec2 uRegSheet[20];
uniform vec2 uRegSize[20];
// Which piece of the sheet a point lies on, or -1 for a thing the sheet does not hold.
int pieceOf(vec3 p, vec3 n) {
  if (uKind == 1 || uKind == 7) return 0;
  if (uKind == 8) return 1;
  if (uKind == 0) return abs(n.z) > 0.6 ? 2 : (p.x < uRoom.x * 0.5 ? 3 : 4);
  if (uKind == 13 || uKind == 14 || uKind == 2 || uKind == 19) {
    // The hearth stone's flags lean, so a flag's high side stands well over the slab's top (uFlags.z, read off the
    // flags as built). Past the reach of the breast's stones (uFlags.w), and before the mouth (uFlags.x to y),
    // where the breast has none, all of that is the hearth stone; beside the mouth inside that reach only what
    // looks up is, and the foot of the breast's stones stays the breast's.
    if (p.z > uBreast.z + 0.001 && (p.y < uBreast.w + 0.03
      || (p.y < uBreast.w + uFlags.z && (p.z > uBreast.z + uFlags.w || (p.x > uFlags.x && p.x < uFlags.y) || n.y > 0.5)))) return 8;
    if (p.x < uBreast.x - 0.001) return 6;
    if (p.x > uBreast.y + 0.001) return 7;
    return 5;
  }
  return -1;
}
${NOISE}
// The same noise through a space, for what lies in layers: a layer of the grid is the flat noise moved aside.
float vnoise3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  vec2 a = i.xy + i.z * vec2(37.0, 17.0), b = a + vec2(37.0, 17.0);
  return mix(mix(mix(h21(a), h21(a + vec2(1.0, 0.0)), f.x), mix(h21(a + vec2(0.0, 1.0)), h21(a + vec2(1.0, 1.0)), f.x), f.y),
             mix(mix(h21(b), h21(b + vec2(1.0, 0.0)), f.x), mix(h21(b + vec2(0.0, 1.0)), h21(b + vec2(1.0, 1.0)), f.x), f.y), f.z);
}
float fbm3(vec3 p) { return (0.5 * vnoise3(p) + 0.25 * vnoise3(p * 2.03 + 7.1) + 0.125 * vnoise3(p * 4.1 + 3.3)) / 0.875; }
// Stones: the distance to the nearest joint, and two numbers of the stone's own.
vec3 stones(vec2 x) {
  vec2 n = floor(x), f = fract(x);
  float d1 = 8.0, d2 = 8.0; vec2 id = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 r = g + 0.15 + 0.7 * h22(n + g) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = n + g; } else if (d < d2) { d2 = d; }
  }
  return vec3(sqrt(d2) - sqrt(d1), h21(id), h21(id + 9.7));
}
void shine(vec3 at, vec3 col, float soft, vec3 p, vec3 n, vec3 v, float gloss, float power, inout vec3 lit, inout vec3 spec) {
  vec3 d = at - p;
  float r2 = dot(d, d);
  vec3 l = d * inversesqrt(r2);
  vec3 e = col / (r2 + soft);
  lit += e * max(dot(n, l) * 0.85 + 0.15, 0.0);
  spec += e * gloss * pow(max(dot(n, normalize(l + v)), 0.0), power) * step(0.0, dot(n, l)) * 4.0;
}
// What wax takes of one point's light over what a hard thing takes of it (shine, above). Light passes into wax and
// comes out round the stick, so a stick lit from one side has no half that takes nothing: its light falls from
// the face turned to the point to nothing at the face turned away, over the whole round (the first of WAX_ROUND,
// how far past the side the light still comes, 0 none and 1 all the way round), by a share (the second). That
// light has gone through the wax, so it takes the wax's own colour once more (uBase on the wax) and comes out
// deeper than the light on the skin. It is a share of the point's light alone and goes out with it. No face is
// turned for it: the face's own way is weighed by a softer rule, for the wax alone.
// It stands where the candles are out (Decision (615) 3). A burning candle floods its own wax and the faint
// light round the stick is not told beside it; with the lamps out the candles are out and it is what the eye
// finds on the stick. So it falls as the candles come up, by their own step over the first little of the lamps'
// light (the third of WAX_ROUND, the settings' candles.wake): whole with the lamps out, nothing once the candles
// burn whole, and no step of its own between.
vec3 waxRound(vec3 at, vec3 col, float soft, vec3 p, vec3 n) {
  vec3 d = at - p;
  float r2 = dot(d, d);
  float t = dot(n, d * inversesqrt(r2));
  return uBase * col / (r2 + soft) * max(WAX_ROUND.y * clamp((t + WAX_ROUND.x) / (1.0 + WAX_ROUND.x), 0.0, 1.0) - max(t * 0.85 + 0.15, 0.0), 0.0) * (1.0 - smoothstep(0.0, WAX_ROUND.z, uLamps));
}
// The knitted throw's form at a place of the cloth (how many cables across, how many metres up from the hem): how
// high the wool stands there, 0 at a furrow's bottom to 1 at the top of the strand in front, and how far the place
// lies from the middle of the strand it is on. Cables lie side by side along the cloth, each two strands that
// cross over and under like a rope; at the two side edges a border of ridges across the cloth, at the hem ribs
// along it. A strand is round, rising from a level foot to a level top.
// An angular figure's measure about its middle: a square with its corners cut, 1 at its rim.
float rugGem(vec2 c) { c = abs(c); return max(max(c.x, c.y), 0.72 * (c.x + c.y)); }
// A fine cell by rule through the room's space, drawn by its own width on the screen: q is a place in metres,
// cells how many lie in a metre. The width is a cell's over the most metres one picture point covers there, so
// the narrower way of a face seen at a slant. None is drawn at two points or less and a whole one at four, so a
// lens further off or a smaller picture draws none it cannot hold, and where none is drawn nothing is read. The
// grid closes on itself every 128 cells, so its numbers stay small and the cells stay whole far from the room's
// corner. It gives from -1 to 1 about a mean of 0.
float finerCell(vec3 q, float cells) {
  float wide = 1.0 / (cells * max(max(length(dFdx(q)), length(dFdy(q))), 0.0000001));
  float drawn = smoothstep(2.0, 4.0, wide);
  if (drawn <= 0.0) return 0.0;
  vec3 c = q * cells, i = floor(c), f = c - i; f = f * f * (3.0 - 2.0 * f);
  vec3 a = mod(i, 128.0), b = mod(i + 1.0, 128.0);
  vec2 la = vec2(61.0 * h21(vec2(a.z, 7.0))), lb = vec2(61.0 * h21(vec2(b.z, 7.0)));
  float na = mix(mix(h21(a.xy + la), h21(vec2(b.x, a.y) + la), f.x), mix(h21(vec2(a.x, b.y) + la), h21(b.xy + la), f.x), f.y);
  float nb = mix(mix(h21(a.xy + lb), h21(vec2(b.x, a.y) + lb), f.x), mix(h21(vec2(a.x, b.y) + lb), h21(b.xy + lb), f.x), f.y);
  return drawn * (2.0 * mix(na, nb, f.z) - 1.0);
}
vec2 knitForm(vec2 c) {
  float cell = fract(c.x) - 0.5;
  float turn = (c.y / uKnit.z + floor(c.x) * 0.37) * 6.2832;
  float s1 = (cell - uKnitStrand.x * sin(turn)) / uKnitStrand.y, s2 = (cell + uKnitStrand.x * sin(turn)) / uKnitStrand.y;
  float over = 0.5 * uKnitStrand.z * cos(turn);
  float h1 = smoothstep(0.0, 1.0, 1.0 - s1 * s1) * (1.0 - 0.5 * uKnitStrand.z + over);
  float h2 = smoothstep(0.0, 1.0, 1.0 - s2 * s2) * (1.0 - 0.5 * uKnitStrand.z - over);
  float ridge = 0.3 - 0.3 * cos(6.2832 * c.y / (0.8 * uKnit.w));
  float rib = 0.3 - 0.3 * cos(6.2832 * c.x * uKnitLook.x);
  float inBody = step(0.0, c.x) * step(c.x, uKnit.x);
  return vec2(c.y < uKnit.y ? rib : mix(ridge, max(h1, h2), inBody), h1 > h2 ? s1 : s2);
}

// A soft noise of one grain's size that comes round again every 251 grains, so that it keeps its fineness however
// far along a wall the place lies (the plaster's tooth).
float wrapNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  vec2 a = mod(i, 251.0), b = mod(i + 1.0, 251.0);
  return mix(mix(h21(a), h21(vec2(b.x, a.y)), f.x), mix(h21(vec2(a.x, b.y)), h21(b), f.x), f.y);
}
#if PLASTER_RELIEF_ON
// One of the room's near lights in the side the plaster's tooth is lit from (surfaces.plasterNear.relief): by how
// much of its light the wall takes there (as the rule lights fall, by the square of the way and a soft term),
// the part of the line to it that lies along the wall. A light behind the wall gives none.
void toothSide(vec3 at, float level, float soft, vec3 p, vec3 n, inout vec3 along, inout float full) {
  vec3 d = at - p;
  float r2 = dot(d, d);
  vec3 l = d * inversesqrt(r2);
  float facing = dot(n, l);
  if (facing > 0.0) { along += level / (r2 + soft) * (l - n * facing); full += level / (r2 + soft) * facing; }
}
#endif

// How far the straight line from one place to another runs through the armchair's own box, in metres: the box
// turned as the chair is (uChairAt, uChairTall and uHideWay, as the window's gleam on the boards reads them),
// its underside at the height foot.
float throughChair(vec3 a, vec3 b, float foot) {
  vec2 perp = vec2(-uHideWay.y, uHideWay.x);
  vec2 o = a.xz - uChairAt.xy, q = b.xz - uChairAt.xy;
  vec3 from = vec3(dot(o, uHideWay), a.y, dot(o, perp));
  vec3 way = vec3(dot(q, uHideWay), b.y, dot(q, perp)) - from;
  way += step(abs(way), vec3(0.0001)) * 0.0001;
  vec3 lo = vec3(-uChairAt.z, foot, -uChairAt.w), hi = vec3(uChairAt.z, uChairTall.y, uChairAt.w);
  vec3 t0 = (lo - from) / way, t1 = (hi - from) / way;
  vec3 near = min(t0, t1), far = max(t0, t1);
  return (min(min(far.x, far.y), min(far.z, 1.0)) - max(max(near.x, near.y), max(near.z, 0.0))) * length(way);
}

void main() {
  // The room weighs its baked layers by the tree's glow, as an eye does: one set with the tree dark, one with it lit.
  // The layers' weights are the same in every state but for the tree's: beside lamps that are on, the tree's
  // light weighs less in the room than in a room with the lights out (treeBesideLamps).
  vec4 gain = uSheetGain;
  gain.y *= uTreeSeen;
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 p = vP + uOff;
  vec3 an = abs(n);
  vec2 uv = an.y > 0.6 ? p.xz : (an.x > 0.6 ? p.zy : p.xy);
#if CASE_EVEN_ON
  // The right case's head, evenly lit (bookcase.mouldedRight.even; CASE_EVEN, a constant of the text: the head's
  // foot, metres over the floor, just over the bead's underside, which keeps its own turn; how far from the back wall its faces begin; the share of its own turn a face
  // keeps; and behind which depth a front is the bead's). The rule lights a face by its turn, and a hollow and
  // every face that looks down are turned to the tree, so they stood paler than the fronts, where the approved
  // crown is evenly dark. A face of the head, but its two ends and its top, takes the light as the front beside
  // it does and keeps a share of its own turn, so the hollow still reads round. The paint's grain is laid by
  // the face's true turn, above.
  float caseStep = fwidth(p.y);
  bool inCase = uKind == 4 && p.x > uCaseRight.x && p.x < uCaseRight.y && p.z > CASE_EVEN.y && p.z < uCaseRight.z;
  bool inHead = inCase && p.y > CASE_EVEN.x && an.x < 0.5 && n.y < 0.9;
  if (inHead) { n = normalize(mix(vec3(0.0, 0.0, 1.0), n, CASE_EVEN.z)); an = abs(n); }
#endif
  vec3 albedo = uBase;
  vec3 glow = vec3(0.0);
  float gloss = 0.0, power = 24.0, height = 0.0, bump = 0.0, sheen = 0.0, cheek = 0.0;
#if PLASTER_RELIEF_ON
  // How much more or less of its light a place of the plaster takes by the side its tooth's grain turns there.
  float toothRelief = 0.0;
#endif
  // The face as it is built, before a material turns it: the varnish lies smoother than the wood's grain, and
  // the boards' mirror below reads it.
  vec3 boardFace = n;
  // A length of a board's own two numbers, for the boards' mirror below.
  vec2 boardOwn = vec2(0.5);
  // How far this place lies from the board's nearest seam or end: in pixels of the picture, and in metres.
  vec2 boardIn = vec2(1000.0);
  if (uKind == 1) {
    // Boards run toward the open front; each has its own tone, grain and length.
    float bi = floor(p.x / uBoard);
    float gx = abs(fract(p.x / uBoard) - 0.5) * 2.0;
    if (uBoardsOn > 0.5) {
      // The measured material gives the board's surface. A board is cut from the middle of one of the material's
      // own planks, at the material's own scale, with its own move along its length, so the seam between two
      // boards stays the room's own and no two boards show the same wood. Where a board ends is the material's to
      // say, or the room's by the rule the boards had before (uBoardsEnds): then each length of a board is cut
      // from its own place and has its own tone. The board keeps the floor's brown and takes the material's light
      // and dark and its change of hue about the material's mean; the material's normal turns the board's; a
      // smooth place shines more than a rough one.
      float along = p.z + h21(vec2(bi, 3.0)) * 2.0;
      float piece = uBoardsEnds * floor(along / 1.4);
      boardOwn = vec2(h21(vec2(bi, 13.0 + piece)), h21(vec2(bi, 19.0 + piece)));
      vec2 toSeam = vec2((1.0 - gx) * 0.5 * uBoard, uBoardsEnds > 0.5 ? (1.0 - abs(fract(along / 1.4) - 0.5) * 2.0) * 0.7 : 1000.0);
      boardIn = vec2(min(toSeam.x / max(length(vec2(dFdx(p.x), dFdy(p.x))), 0.00001), toSeam.y / max(length(vec2(dFdx(p.z), dFdy(p.z))), 0.00001)), min(toSeam.x, toSeam.y));
      float column = floor(h21(vec2(bi, 7.0 + piece)) * uBoardsLay.x);
      vec2 lie = p.xz / uBoardsLay.y;
      vec2 at = vec2(uBoardsLay.w + (column + 0.5) / uBoardsLay.x + (fract(p.x / uBoard) - 0.5) * uBoardsCut / uBoardsLay.x, lie.y + h21(vec2(bi, 11.0 + piece)));
      // The place on the material jumps from board to board, so how fine it is read is told by the floor's own place.
      vec2 fine = vec2(uBoardsCut * uBoardsLay.y / (uBoardsLay.x * uBoard), 1.0);
      vec2 stepX = dFdx(lie) * fine, stepY = dFdy(lie) * fine;
      vec3 seen = textureGrad(uBoardsColour, at, stepX, stepY).rgb / uBoardsMean.rgb;
      vec3 form = textureGrad(uBoardsForm, at, stepX, stepY).rgb;
      float light = dot(seen * uBoardsMean.rgb, vec3(0.2126, 0.7152, 0.0722)) / dot(uBoardsMean.rgb, vec3(0.2126, 0.7152, 0.0722));
      float seam = max(smoothstep(uBoardsSeam.x, 0.998, gx), uBoardsEnds * smoothstep(0.996, 0.9995, abs(fract(along / 1.4) - 0.5) * 2.0));
      // A place's hue leaves the mean's by no more than twice either way: the material's weakest colour is near
      // nothing in the mean, and a pale chip in it would else come out as a bright speck of that colour.
      vec3 hued = light * clamp(seen / max(light, 0.001), 0.5, 2.0);
      albedo *= (1.0 + uBoardsLay.z * (h21(vec2(bi, 5.0 + piece)) - 0.5)) * mix(vec3(1.0), mix(vec3(light), hued, uBoardsLook.y), uBoardsLook.x) * (1.0 - uBoardsSeam.y * seam);
      // Close to the lens one pixel of the material covers more than one of the picture and the wood goes soft.
      // There, and only there, fine streaks along the board are drawn by rule, each board's own: they come in as a
      // pixel of the material grows from one of the picture's to two. The floor is seen at a slant, so a pixel of
      // the picture covers a long thin patch of it; the wood goes soft across the patch's short side, and that
      // side is the one measured here.
      float spread = dot(stepX, stepX) + dot(stepY, stepY);
      float area = stepX.x * stepY.y - stepX.y * stepY.x;
      float covered = sqrt(max(0.5 * (spread - sqrt(max(spread * spread - 4.0 * area * area, 0.0))), 0.0)) * uBoardsSize;
      float under = smoothstep(1.0, 2.0, 1.0 / max(covered, 0.0001));
      albedo *= 1.0 + uBoardsFine.x * under * (fbm(vec2(p.x * uBoardsFine.y + bi * 17.0, (p.z + piece * 3.1) * uBoardsFine.z)) - 0.5);
      // Closer still the material's own grain lines, one or two of its pixels wide, are drawn as soft bars many
      // pixels of the picture wide. Finer streaks cover them (surfaces.boardsMap.finer; BOARDS_FINER is a constant
      // of the text: how many lie in a metre across a board, how many along, and their strength, 0 when off), in
      // two sizes, the count and half the count. Each size is drawn by its own width on the screen: none where a
      // streak is two pixels of the picture wide or less, whole at four, so a lens further off or a screen of
      // ratio 1 draws none it cannot hold (that nothing then shimmers is reasoned, not measured). A streak's place
      // is told inside its own board.
      if (BOARDS_FINER.z > 0.0) {
        vec2 wide = vec2(2.0, 1.0) / (BOARDS_FINER.x * max(length(vec2(dFdx(p.x), dFdy(p.x))), 0.0000001));
        vec2 drawn = under * smoothstep(2.0, 4.0, wide);
        if (drawn.x > 0.0) {
          vec2 inside = vec2(fract(p.x / uBoard) * uBoard * BOARDS_FINER.x + 97.0 * boardOwn.x, (along + piece * 5.7) * BOARDS_FINER.y);
          albedo *= 1.0 + BOARDS_FINER.z * (drawn.x * (vnoise(inside * vec2(0.5, 1.0) + 31.7) - 0.5) + drawn.y * (vnoise(inside * vec2(1.0, 2.0)) - 0.5));
        }
      }
      vec2 turn = form.xy * 2.0 - 1.0;
      n = normalize(n + uBoardsLook.z * vec3(turn.x, 0.0, turn.y));
      float smoothness = clamp(1.0 + uBoardsLook.w * (uBoardsMean.w - form.b), 0.0, 3.0);
      gloss = uGloss * (1.0 - uBoardsSeam.z * seam) * 0.95 * smoothness * (1.0 + FLOOR_LIE.y * (2.0 * boardOwn.y - 1.0));
      power = uFloorPower;
      sheen = (1.0 - uBoardsSeam.z * seam) * 0.85 * smoothness;
      // The board's eased edge (surfaces.boardsMap.edge; BOARDS_EDGE, a constant of the text: how many metres in
      // from the seam it starts, how much of the wood's light it takes at the seam, how much of its polish). A
      // real board's top falls away to the seam, so its light and its polish fall there and each board stands
      // apart from the next. It is drawn by its own width on the screen: none where the edge is two pixels of the
      // picture wide or less, whole at four, so the room seen from across draws none. (The sunk edge the boards
      // by rule once had was drawn at every width, thinner than a pixel, and came out as bright dots along the
      // seams in the fire's glow; this one turns no face and is not drawn where a pixel cannot hold it.)
      if (BOARDS_EDGE.y > 0.0) {
        float eased = smoothstep(2.0, 4.0, BOARDS_EDGE.x / max(length(vec2(dFdx(p.x), dFdy(p.x))), 0.0000001)) * (1.0 - smoothstep(0.0, BOARDS_EDGE.x, toSeam.x));
        albedo *= 1.0 - BOARDS_EDGE.y * eased;
        gloss *= 1.0 - BOARDS_EDGE.z * eased;
        sheen *= 1.0 - BOARDS_EDGE.z * eased;
      }
      // The grain that stays a line (surfaces.boardsMap.lines; BOARDS_LINES and BOARDS_LINES_LOOK, constants of
      // the text: how many lines lie in a metre across a board at the finest, the share of the wood's light a
      // whole line takes (0 when off), how often in a metre along the board a line comes and goes, and how far
      // the lines of one board sway together; then a line's half width as a share of the way to the next, the
      // least and what the widest adds, the share of the polish a line takes, and the mean of all lines, which is
      // given back so the board's level does not move; BOARDS_LINES_FEW: a line stands the stronger the further
      // its own number lies over its first, and strays from the middle of its step by up to half its second).
      // Long dark lines along the board, each board's own, in three sizes: the count, half and a quarter of it.
      // A line's edge is one pixel of the picture soft and a
      // line is never drawn thinner than half a pixel (its dark is thinned to match), so it stays a line as the
      // lens turns and does not crawl. A size is drawn by how far apart its lines lie on the screen: none at two
      // pixels of the picture or less, whole at four, so a lens further off draws none it cannot hold.
      if (BOARDS_LINES.y > 0.0) {
        float across = max(length(vec2(dFdx(p.x), dFdy(p.x))), 0.0000001);
        float inBoard = fract(p.x / uBoard) * uBoard + BOARDS_LINES.w * (vnoise(vec2(along * 0.9, 61.0 * boardOwn.x)) - 0.5);
        float streak = 0.0;
        float count = BOARDS_LINES.x;
        for (int size = 0; size < 3; size++) {
          float drawn = smoothstep(2.0, 4.0, 1.0 / (count * across));
          if (drawn > 0.0) {
            float t = inBoard * count + 97.0 * boardOwn.x + 13.0 * float(size);
            float i = floor(t);
            vec2 own = vec2(h21(vec2(i, 3.0 + 61.0 * boardOwn.y)), h21(vec2(i + 57.0, 3.0 + 61.0 * boardOwn.y)));
            float thin = (BOARDS_LINES_LOOK.x + BOARDS_LINES_LOOK.y * own.y * own.y) / count;
            float held = max(thin, 0.5 * across);
            float cover = clamp((held - abs(fract(t) - 0.5 - BOARDS_LINES_FEW.y * (fract(own.x * 37.0) - 0.5)) / count) / across + 0.5, 0.0, 1.0) * thin / held;
            float strong = smoothstep(BOARDS_LINES_FEW.x, 1.0, own.x);
            float lasts = smoothstep(0.25, 0.6, vnoise(vec2(along * BOARDS_LINES.z + 31.0 * own.y, i * 7.3 + 97.0 * boardOwn.x)));
            streak += drawn * (strong * lasts * cover - BOARDS_LINES_LOOK.w);
          }
          count *= 0.5;
        }
        albedo *= 1.0 - BOARDS_LINES.y * streak;
        gloss *= 1.0 - BOARDS_LINES_LOOK.z * max(streak, 0.0);
        sheen *= 1.0 - BOARDS_LINES_LOOK.z * max(streak, 0.0);
      }
    } else {
    float along = p.z + h21(vec2(bi, 3.0)) * 2.0;
    float tone = h21(vec2(bi, floor(along / 1.4)));
    boardOwn = vec2(h21(vec2(bi, 13.0 + floor(along / 1.4))), h21(vec2(bi, 19.0 + floor(along / 1.4))));
    vec2 toSeam = vec2((1.0 - gx) * 0.5 * uBoard, (1.0 - abs(fract(along / 1.4) - 0.5) * 2.0) * 0.7);
    boardIn = vec2(min(toSeam.x / max(length(vec2(dFdx(p.x), dFdy(p.x))), 0.00001), toSeam.y / max(length(vec2(dFdx(p.z), dFdy(p.z))), 0.00001)), min(toSeam.x, toSeam.y));
    float grain = fbm(vec2(p.x * 90.0 + tone * 40.0, p.z * 4.0));
    albedo *= 0.55 + 0.75 * tone + 0.5 * (grain - 0.4);
    float gz = abs(fract(along / 1.4) - 0.5) * 2.0;
    float gap = max(smoothstep(0.95, 0.995, gx), smoothstep(0.996, 0.9995, gz));
    albedo *= 1.0 - 0.75 * gap;
    gloss = uGloss * (1.0 - gap) * (0.7 + 0.5 * grain) * (1.0 + FLOOR_LIE.y * (2.0 * boardOwn.y - 1.0));
    // The seam is a dark line and no more. It had a sunk edge once (height = -gap, bump 0.003): the edge is a few
    // millimetres wide, thinner than a pixel from across the room, so the side of it turned to the fire came out
    // as single bright dots along the seams in the fire's glow.
    power = uFloorPower;
    sheen = (1.0 - gap) * (0.55 + 0.6 * grain);
    }
  } else if (uKind == 2) {
    // The joints wander, so no stone has a ruled edge.
    vec2 bent = uv + 0.045 * vec2(fbm(uv * 6.0), fbm(uv * 6.0 + 5.2)) + 0.012 * vec2(fbm(uv * 23.0 + 1.3), fbm(uv * 23.0 + 8.1));
    vec3 s = stones(bent / uStone);
    float face = smoothstep(0.05, 0.13, s.x);
    float rough = fbm(uv * 9.0);
    vec3 st = uBase * (0.6 + 0.75 * s.y) * mix(vec3(1.06, 1.0, 0.92), vec3(0.92, 0.98, 1.06), s.z) * (0.75 + 0.6 * rough);
    albedo = mix(uMortar, st, face);
    height = pow(smoothstep(0.03, 0.5, s.x), 0.55) + 0.4 * rough; bump = 0.022;
  } else if (uKind == 3) {
    // A splayed cheek's courses are measured along the cheek itself, so its bricks are as long as the back's.
    cheek = (an.y < 0.6 && an.x > 0.05 && an.z > 0.05) ? 1.0 : 0.0;
    if (an.y < 0.6 && an.x > 0.05 && an.z > 0.05) uv = vec2(dot(p.xz, vec2(n.z, -n.x)), p.y);
    // The bricks are laid by hand: a joint wanders a little off the rule.
    uv += uBrickLay.x * (vec2(fbm(uv * uBrickLay.y), fbm(uv * uBrickLay.y + 5.2)) - 0.5);
    vec2 b = uv / uBrickSize;
    // How much of a brick one dot of the picture covers, each way, as half its breadth in the joint's measure.
    vec2 dotHalf = max(vec2(length(vec2(dFdx(b.x), dFdy(b.x))), length(vec2(dFdx(b.y), dFdy(b.y)))), vec2(0.0001));
    b.x += 0.5 * mod(floor(b.y), 2.0);
    vec2 f = abs(fract(b) - 0.5) * 2.0;
    // The joints: old firebrick's mortar has taken the brick's own colour, so a joint is the brick's tone set a
    // little back, thin, and its edge hardly catches the light (uBrickLook: the tone's share, how wide of the
    // joint's first width, the edge's relief).
    // A joint is worn unevenly: in places it stands deeper and broader, in others shallow and thin (uBrickWear).
    float worn = 2.0 * vnoise(uv * uBrickWear.w + 9.1) - 1.0;
    float wide = uBrickLook.y * (1.0 + uBrickWear.z * worn);
    // A joint is drawn as its mean over the dot it falls in, so a joint thinner than a dot fades into the brick
    // and does not come and go as the lens moves.
    float joint = max(jointMean(f.x, dotHalf.x, 1.0 - 0.1 * wide, 1.0 - 0.03 * wide), jointMean(f.y, dotHalf.y, 1.0 - 0.2 * wide, 1.0 - 0.08 * wide));
    // A brick's corner is round where a bed joint and a head joint meet: how far a place lies inside the two
    // joints' edges, metres, and from that how far outside a corner of the radius uBrickWear.x (inside a joint
    // it counts as at the joint's edge, so a joint away from a corner is as it was). The mortar fills what the
    // round corner leaves, by the bed joint's own ramp.
    vec2 inside = ((1.0 - f) - vec2(0.1, 0.2) * wide) * 0.5 * uBrickSize;
    vec2 toCorner = clamp(vec2(uBrickWear.x) - inside, vec2(0.0), vec2(uBrickWear.x));
    float fromCorner = length(toCorner);
    float across = dot(toCorner / max(fromCorner, 0.00001), dotHalf * 0.5 * uBrickSize) / (0.5 * uBrickSize.y);
    joint = max(joint, jointMean(min(1.0 - 0.2 * wide + (fromCorner - uBrickWear.x) / (0.5 * uBrickSize.y), 1.0), max(across, 0.0001), 1.0 - 0.2 * wide, 1.0 - 0.08 * wide));
    float face = 1.0 - joint;
    // The face is cloudy, each brick has a tone of its own, and a share of them are burnt darker. A fine pale
    // speckle lies on it, looked up at each brick's own place in the noise, so no two bricks carry the same
    // specks; it fades where a dot of the picture is broader than a speck, so it does not crawl.
    vec2 own = h22(floor(b));
    float cloud = fbm(uv * uBrickGrain.z);
    // The specks are grains in the clay, each a small round dot and not a patch of the noise, whose cells read
    // as a weave of squares close to. The face is a net of cells (uBrickLay.z to the metre); a share of the
    // cells hold one grain each, anywhere in the cell, of a breadth of its own, its edge soft; two grains of
    // three are pale and the third is dark and weaker (BRICK_SPECK_DARK: its strength beside a pale one's;
    // at a half the dark grains read as single black dots) (BRICK_SPECKS: the share of cells with a grain,
    // the least and the most radius and the edge's half breadth, in cells; a constant of the text, the
    // settings' brickFace.specks). Most grains are small and few are large (the radius goes by the square of
    // the grain's own number), and they lie thick in some places and thin in others, by a slow noise read at
    // the grain's own cell, whose mean is a half, so the share stands over the face as a whole. The grains
    // are told about their own mean (BRICK_SPECK_MEAN, reckoned from those four where the material is made),
    // so the face keeps its light.
    vec2 speckAt = uv * uBrickLay.z + 50.0 * own;
    vec2 speckCell = floor(speckAt);
    float specks = 0.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 cell = speckCell + vec2(float(i), float(j));
      vec2 where = h22(cell + 0.37);
      vec2 what = h22(cell + 23.11);
      float radius = mix(BRICK_SPECKS.y, BRICK_SPECKS.z, what.x * what.x);
      float from = length(speckAt - cell - where);
      specks += step(h21(cell + 61.3), BRICK_SPECKS.x * 2.0 * vnoise(cell * BRICK_SPECK_DRIFT + 3.0)) * (what.y < 0.6667 ? 1.0 : -BRICK_SPECK_DARK) * (1.0 - smoothstep(radius - BRICK_SPECKS.w, radius + BRICK_SPECKS.w, from));
    }
    float speck = specks - BRICK_SPECK_MEAN;
    float fine = 1.0 - smoothstep(0.5, 1.5, uBrickLay.z * max(dotHalf.x * uBrickSize.x, dotHalf.y * uBrickSize.y));
    float grain = (uBrickGrain.x + uBrickGrain.y * cloud) * (1.0 + uBrickGrain.w * speck * fine);
    float tone = (uBrickFace.x + uBrickFace.y * h21(floor(b))) * mix(1.0, uBrickFace.w, step(1.0 - uBrickFace.z, h21(floor(b) + 31.7)));
    // A share of the bricks are darker toward one end, by a soft smudge that follows the face's clouds.
    float along = fract(b.x);
    float toEnd = mix(along, 1.0 - along, step(0.5, own.y));
    tone *= 1.0 - uBrickEnd.y * step(1.0 - uBrickEnd.x, own.x) * smoothstep(0.3, 1.0, toEnd + 0.6 * (cloud - 0.5));
    albedo = mix(uBase * uBrickLook.x * (1.0 - uBrickWear.y * worn) * grain, uBase * tone * grain, face);
    height = face; bump = uBrickLook.z;
    // Soot blackens the firebox toward its head: the back and the head wholly, a cheek by a share (uCheek.x),
    // since a cheek faces the fire and burns clean.
    float smudge = 0.06 * fbm(uv * 5.0);
    // A cheek's soot begins where the flame's white body ends: beside the body the cheek burns clean.
    float sooted = smoothstep(mix(uSoot.x, uFollow.y + uCheek.y * uFollow.z, cheek), uSoot.y, p.y + smudge);
    float share = mix(1.0, uCheek.x, cheek);
    float stained = 1.0;
    // The far cheek carries a stain. It lies beside the back corner from the head down, and from there a tongue
    // of it runs down toward the mouth and narrows. Its lower edge, on the fire's side, is hard: under it, by the
    // fire, the brick burns clean. Its side toward the mouth is soft. It is darkest at its foot. In it the cheek
    // takes the head's soot whole, as the back does. (uStain: the hard edge's two ends, its foot by the mouth and
    // its head on the corner, along the cheek and up; uStainLook: the tone kept at the edge's head and over it,
    // how far the stain reaches from the edge toward the mouth there, the cheek's length over its depth;
    // uStainEdge: the tone kept at the foot, the reach's share at the foot, the hard edge's breadth at the foot
    // and where it meets the corner.)
    if (cheek > 0.5 && n.x < 0.0) {
      vec2 q = vec2(p.z * uStainLook.z, p.y);
      vec2 run = uStain.zw - uStain.xy;
      float t = (q.y - uStain.y) / run.y;
      float up = clamp(t, 0.0, 1.0);
      float reach = uStainLook.y * mix(uStainEdge.y, 1.0, up);
      float wob = 0.3 * reach * (fbm(uv * 11.0) - 0.5);
      // Past the edge toward the mouth, metres: the edge's own line runs on behind the corner over its head, so
      // the clean brick under it ends softly there.
      // The edge is not straight to the corner: from a share of its way up it bends and runs nearly level to the
      // corner, as the approved's does (STAIN_BEND: that share, and how many times faster it goes along from
      // there; a constant of the text, fireboxSoot.stain.bend). The stain's reach is told from the bent edge.
      float lies = t + STAIN_BEND.y * max(t - STAIN_BEND.x, 0.0);
      float past = q.x - (uStain.x + run.x * lies) + wob;
      float soft = mix(uStainEdge.z, uStainEdge.w, smoothstep(0.4, 1.0, t));
      float dark = smoothstep(-0.5 * soft, 0.5 * soft, past) * (1.0 - smoothstep(0.65 * reach, 1.35 * reach, q.x - (uStain.x + run.x * clamp(lies, 0.0, 1.0)) + wob));
      share = mix(share, 1.0, dark);
      stained = mix(1.0, mix(uStainEdge.x, uStainLook.x, up), dark);
    }
    float keeps = mix(1.0, 0.1, sooted * share) * stained;
    // A cheek is sooted toward the back as well: from a share of its way in, the brick loses tone evenly to the
    // corner, so the box darkens to the back and its low corner does not stand as bright as its mouth
    // (CHEEK_DEEP: the cheek's front and its run in the room, metres, the share of the way in where the dark
    // begins, the tone kept at the corner; a constant of the text, fireboxSoot.deep).
    if (cheek > 0.5) keeps *= mix(1.0, CHEEK_DEEP.w, smoothstep(CHEEK_DEEP.z, 1.0, (CHEEK_DEEP.x - p.z) / CHEEK_DEEP.y));
    // The back is sooted from the flame's foot up: from the foot of the tall sheet at its middle, higher the farther
    // to a side, so the low corners of the back still glow (uBackSoot: the tone kept, from, the rise to a side, over
    // what height it comes on). Behind the flame the brick is hidden by the flame itself.
    if (cheek < 0.5 && an.z > 0.6) {
      // The head's soot on the back begins higher too the farther to a side, by the same rise: the smoke goes up
      // over the flame, and the back to the flame's sides stays clean to mid height.
      // Under the head the back carries the head's soot over its own: there it keeps a share (uBrickBody.w) of
      // what its own soot leaves.
      keeps = mix(1.0, uBrickBody.w, smoothstep(min(uSoot.x + uBackSoot.z * abs(p.x - uFireAt.x), uSoot.y - 0.01), uSoot.y, p.y + smudge));
      float from = uBackSoot.y + uBackSoot.z * abs(p.x - uFireAt.x);
      keeps *= mix(1.0, uBackSoot.x, smoothstep(from, from + uBackSoot.w, p.y + smudge));
    }
    albedo *= keeps;
  } else if (uKind == 13) {
    // A fieldstone: real relief carries its shape, this is its own tone and its fine surface.
    float rough = fbm(uv * 11.0);
    // The flags of the hearth stone's top: what stands over the slab's top before the breast. Their fine grain is
    // about 2 cm wide. Where one pixel of the picture covers half a grain or more by its longer way on the stone
    // the grain would fall pixel by pixel and crawl as the lens moves, so it fades out between two shares of a
    // grain (uFine) and a close lens keeps it. The walls' stones keep theirs as it was.
    bool flag = p.y > uBreast.w - 0.001 && p.y < uBreast.w + uFlags.z + 0.01 && p.z > uBreast.z - 0.02;
    float covers = flag ? max(length(dFdx(vP)), length(dFdy(vP))) : 0.0;
    vec2 pixelX = dFdx(vP).xz, pixelY = dFdy(vP).xz;
    float fineTone = 1.0 - smoothstep(uFine.x / 47.0, uFine.y / 47.0, covers);
    float fineBump = 1.0 - smoothstep(uFine.x / 60.0, uFine.y / 60.0, covers);
    albedo = vTint * (0.7 + 0.6 * rough) * mix(1.0, 0.85 + 0.3 * fbm(uv * 47.0), fineTone);
    bool bySheet = false;
#if FLAG_SHEET_ON
    // The hearth stone by its sheet: the flags, the front's stones and its mortar take a measured cleft face in
    // place of the rule's own tone, marks and bump. It is laid by the place in the room along the room's three
    // ways, each weighed by how far the surface itself faces that way, as the breast's stones take theirs, and
    // each flag by a shift of its own, so no flake runs on across a joint. It is read twice: at the measured
    // size for the flakes and at a smaller one for the grain a near lens looks for (FLAG_SHEET: the two sizes in
    // metres; FLAG_LOOK: the share of the tone and of the finer tone, the strength of the normal and of the finer
    // one). The steps a pixel covers are the place's own, so a flag's shift does not show as a seam.
    vec3 sheetTurn = vec3(0.0);
    vec3 sheetX = dFdx(vP), sheetY = dFdy(vP);
    bySheet = uFlagOn > 0.5 && vUv.x <= 1.0 && p.y < uBreast.w + uFlags.z + 0.01 && p.z > uBreast.z - 0.02;
    if (bySheet) {
      // A flag's own number is read off its tone, which is one over the whole flag. A stone of the front shades
      // toward its foot, so it has no such number: the front is laid by its place alone.
      float ownAt = floor(vTint.g * 4000.0 + 0.5);
      vec3 shift = flag ? vec3(h21(vec2(ownAt, 5.7)), h21(vec2(ownAt, 8.3)), h21(vec2(ownAt, 2.9))) : vec3(0.0);
      vec3 share = abs(normalize(cross(sheetX, sheetY)));
      share *= share; share *= share; share /= share.x + share.y + share.z;
      vec3 at = p / FLAG_SHEET.x + shift, fineAt = p / FLAG_SHEET.y + shift.yzx;
      vec3 wideX = sheetX / FLAG_SHEET.x, wideY = sheetY / FLAG_SHEET.x, fineX = sheetX / FLAG_SHEET.y, fineY = sheetY / FLAG_SHEET.y;
      vec3 formX = textureGrad(uFlagForm, at.zy, wideX.zy, wideY.zy).rgb, formY = textureGrad(uFlagForm, at.xz, wideX.xz, wideY.xz).rgb, formZ = textureGrad(uFlagForm, at.xy, wideX.xy, wideY.xy).rgb;
      vec3 grainX = textureGrad(uFlagForm, fineAt.zy, fineX.zy, fineY.zy).rgb, grainY = textureGrad(uFlagForm, fineAt.xz, fineX.xz, fineY.xz).rgb, grainZ = textureGrad(uFlagForm, fineAt.xy, fineX.xy, fineY.xy).rgb;
      float wide = 2.0 * (formX.b * share.x + formY.b * share.y + formZ.b * share.z);
      float grain = 2.0 * (grainX.b * share.x + grainY.b * share.y + grainZ.b * share.z);
      // On the flags' upward faces the broad read takes a share of its own (FLAG_TOP; 1 with the top's word
      // off), so the top is not smudged in patches wider than a flag.
      albedo = vTint * mix(1.0, wide, FLAG_LOOK.x * (flag && n.y > 0.5 ? FLAG_TOP : 1.0)) * mix(1.0, grain, FLAG_LOOK.y);
      vec2 turnX = ((formX.xy * 2.0 - 1.0) * FLAG_LOOK.z + (grainX.xy * 2.0 - 1.0) * FLAG_LOOK.w) * share.x;
      vec2 turnY = ((formY.xy * 2.0 - 1.0) * FLAG_LOOK.z + (grainY.xy * 2.0 - 1.0) * FLAG_LOOK.w) * share.y;
      vec2 turnZ = ((formZ.xy * 2.0 - 1.0) * FLAG_LOOK.z + (grainZ.xy * 2.0 - 1.0) * FLAG_LOOK.w) * share.z;
      sheetTurn = vec3(0.0, turnX.y, turnX.x) + vec3(turnY.x, 0.0, turnY.y) + vec3(turnZ.x, turnZ.y, 0.0);
    }
#endif
    // The mortar of the hearth stone's front and ends: what lies no further past the slab's box than the mortar
    // and the edge's shade on it do (uKerbMortar), below the top. It is sandy and blotched: dark blotches about
    // 2 cm wide and a grain of about 4 mm (uKerbGrain: how dark a blotch, how many blotches to a metre, how far the
    // grain leaves the tone each way, how many grains to a metre). The grain fades out where a pixel covers half
    // a grain or more, by the flags' rule, so it does not crawl through a far lens.
    float pastSlab = max(p.z - uSlab.z, max(uSlab.x - p.x, p.x - uSlab.y));
    if (p.y < uBreast.w && p.z > uBreast.z && pastSlab > uKerbMortar.x && pastSlab < uKerbMortar.y) {
      float seen = max(length(dFdx(vP)), length(dFdy(vP)));
      float sand = 1.0 - smoothstep(uFine.x / uKerbGrain.w, uFine.y / uKerbGrain.w, seen);
      albedo *= (1.0 - uKerbGrain.x * (1.0 - smoothstep(0.3, 0.6, fbm(uv * uKerbGrain.y + 3.7))))
        * mix(1.0, 1.0 + uKerbGrain.z * (2.0 * vnoise(uv * uKerbGrain.w) - 1.0), sand);
    }
    if (flag && n.y > 0.5 && !bySheet) {
      // The marks of cleft stone, as the approved lit picture shows them at one pixel: places where a flake has
      // come off the top, each a flat dark patch with a hard outline, about twice as long as wide, most of them
      // small and a few long, the long ones wider and darker, each flag's turned about that flag's own way, some
      // bent, none with a lit lip. Through a low lens across the room each reads as a thin sliver, whichever way it
      // lies. The top itself stays level. In a share of the cells of a grid lies one mark. uCleft: the cell, the
      // share, how far the line sways; uCleftLong: the shortest length, what an even spread adds, what the few long
      // ones add; uCleftWay: how far a flag's way turns, how far a mark turns from its flag's, the share that hook,
      // how far the hook leaves the line; uCleftLook: the width of the shortest and the longest, the tone kept on
      // the shortest and the longest; uCleftForm: the blunt end's and the drawn end's share of the half length, how
      // uneven the width is along the mark.
      vec2 cellAt = floor(p.xz / uCleft.xy);
      // A flag's own number is read off its tone, which is one over the whole flag.
      float own = (h21(vec2(floor(vTint.g * 4000.0 + 0.5), 3.1)) - 0.5) * 2.0 * uCleftWay.x;
      float dark = 0.0;
      // With the share at nothing no mark stands and none is looked for.
      if (uCleft.z > 0.0) for (int i = -1; i <= 1; i++) {
        for (int k = -2; k <= 1; k++) {
          vec2 c = cellAt + vec2(float(i), float(k));
          float h = h21(c + 2.3);
          float h8 = h * h; h8 *= h8; h8 *= h8;
          float halfLong = 0.5 * (uCleftLong.x + uCleftLong.y * h + uCleftLong.z * h8);
          float big = sqrt((uCleftLong.y * h + uCleftLong.z * h8) / max(uCleftLong.y + uCleftLong.z, 0.0001));
          vec2 mid = (c + 0.2 + 0.6 * vec2(h21(c + 1.7), h21(c + 4.1))) * uCleft.xy;
          float turn = own + (h21(c + 9.9) - 0.5) * 2.0 * uCleftWay.y;
          vec2 way = vec2(cos(turn), sin(turn));
          vec2 across = vec2(-way.y, way.x);
          vec2 d = p.xz - mid;
          float run = dot(d, way);
          float along = run / halfLong * (h21(c + 8.1) < 0.5 ? 1.0 : -1.0);
          float ends = smoothstep(-1.0, -1.0 + uCleftForm.x, along) * (1.0 - smoothstep(1.0 - uCleftForm.y, 1.0, along));
          float uneven = 1.0 + uCleftForm.z * (2.0 * vnoise(vec2(run * 90.0, 31.0 * h21(c + 6.7))) - 1.0);
          float halfWide = 0.5 * mix(uCleftLook.x, uCleftLook.y, big) * ends * uneven;
          float hook = step(h21(c + 3.3), uCleftWay.z) * uCleftWay.w * max(along - 0.2, 0.0) * max(along - 0.2, 0.0);
          float off = dot(d, across) + halfLong * (uCleft.w * (h21(c + 5.5) - 0.5) * along * along + hook)
            + uCleft.w * halfWide * (2.0 * vnoise(vec2(run * 45.0, 17.0 * h21(c + 4.7))) - 1.0);
          // Each side is as hard as one pixel of the picture lets it be, by what the pixel covers across the mark;
          // a mark narrower than that fades and does not flicker.
          float pixel = abs(dot(pixelX, across)) + abs(dot(pixelY, across));
          float soft = max(0.5 * pixel, 0.0005);
          float here = step(h21(c + 7.3), uCleft.z) * step(abs(along), 1.0) * min(1.0, 2.0 * halfWide / max(pixel, 0.0001));
          dark = max(dark, here * (1.0 - mix(uCleftLook.z, uCleftLook.w, big)) * smoothstep(-halfWide - soft, -halfWide + soft, off) * (1.0 - smoothstep(halfWide - soft, halfWide + soft, off)));
        }
      }
      albedo *= 1.0 - dark;
    }
    // Soot and ash lie on the hearth stone before the mouth: darkest along the mouth's line across its width,
    // fading toward the stone's front edge and past the mouth's two sides, in uneven patches. uAsh: the stone's
    // tone at the darkest, how far out it reaches, how far past the sides, how uneven.
    if (p.y < uBreast.w + uFlags.z + 0.01 && p.z > uBreast.z - 0.02) {
      float past = max(max(uFlags.x - p.x, p.x - uFlags.y), 0.0);
      float ash = (1.0 - smoothstep(0.0, uAsh.y, p.z - uBreast.z)) * (1.0 - smoothstep(0.0, uAsh.z, past));
      ash = clamp(ash * (1.0 + uAsh.w * (2.0 * fbm(p.xz * 9.0) - 1.0)), 0.0, 1.0);
      albedo *= mix(1.0, uAsh.x, ash);
    }
    height = rough + 0.5 * fineBump * fbm(uv * 60.0); bump = uStoneBump;
    gloss = 0.03; power = 12.0;
#if FLAG_SHEET_ON
    // Under its sheet the hearth stone's normal is the sheet's and the rule's bump is not read.
    if (bySheet) { n = normalize(n + sheetTurn); bump = 0.0; }
#endif
    // A wall stone of the breast carries its own move on the measured material (past 1 both ways; a flag and the
    // hearth stone's front carry none). The material is laid by the place in the room along the room's three
    // ways, each weighed by how far the stone's surface faces that way, so it is not drawn out down a steep side
    // of a stone. The material gives the surface: the stone keeps its own tone and takes the material's light and
    // dark and its change of hue about the material's mean; the material's normal turns the stone's; a smooth
    // place shines a little more than a rough one.
    if (uStoneOn > 0.5 && vUv.x > 1.0) {
      vec3 at = p / uStoneAcross;
      // How the surface itself lies, read off the picture's own neighbours and not off the stone's soft normal: a
      // steep side of a bump is laid from its own side.
      vec3 share = abs(normalize(cross(dFdx(vP), dFdy(vP))));
      share *= share; share *= share; share /= share.x + share.y + share.z;
      vec2 atX = at.zy + vUv, atY = at.xz + vUv, atZ = at.xy + vUv;
      vec3 seen = (texture2D(uStoneColour, atX).rgb * share.x + texture2D(uStoneColour, atY).rgb * share.y + texture2D(uStoneColour, atZ).rgb * share.z) / uStoneMean.rgb;
      vec3 formX = texture2D(uStoneForm, atX).rgb, formY = texture2D(uStoneForm, atY).rgb, formZ = texture2D(uStoneForm, atZ).rgb;
      vec3 form = formX * share.x + formY * share.y + formZ * share.z;
      float light = dot(seen * uStoneMean.rgb, vec3(0.2126, 0.7152, 0.0722)) / dot(uStoneMean.rgb, vec3(0.2126, 0.7152, 0.0722));
      albedo = vTint * mix(vec3(1.0), mix(vec3(light), seen, uStoneLook.y), uStoneLook.x);
      vec2 turnX = (formX.xy * 2.0 - 1.0) * share.x, turnY = (formY.xy * 2.0 - 1.0) * share.y, turnZ = (formZ.xy * 2.0 - 1.0) * share.z;
      n = normalize(n + uStoneLook.z * (vec3(0.0, turnX.y, turnX.x) + vec3(turnY.x, 0.0, turnY.y) + vec3(turnZ.x, turnZ.y, 0.0)));
      gloss *= clamp(1.0 + uStoneLook.w * (uStoneMean.w - form.b), 0.0, 3.0);
      bump = 0.0;
    }
  } else if (uKind == 19) {
    // The mortar the wall stones stand in: sandy and a little blotched, by the rule of the hearth stone's mortar
    // at half its blotches' dark. The sand fades out where a pixel covers half a grain or more.
    float seen = max(length(dFdx(vP)), length(dFdy(vP)));
    float sand = 1.0 - smoothstep(uFine.x / uKerbGrain.w, uFine.y / uKerbGrain.w, seen);
    albedo *= (1.0 - 0.5 * uKerbGrain.x * (1.0 - smoothstep(0.3, 0.6, fbm(uv * uKerbGrain.y + 3.7))))
      * mix(1.0, 1.0 + uKerbGrain.z * (2.0 * vnoise(uv * uKerbGrain.w) - 1.0), sand);
  } else if (uKind == 0 || uKind == 8) {
    albedo *= 0.92 + 0.16 * fbm(uv * 6.0);
    // The plaster seen from near (surfaces.plasterNear; constants of the text). A broad faint change of tone, since
    // no painted wall is one fill (PLASTER_UNEVEN: its share either way, and how many of its patches lie in a
    // metre).
    if (PLASTER_UNEVEN.x > 0.0) albedo *= 1.0 + PLASTER_UNEVEN.x * (2.0 * fbm(uv * PLASTER_UNEVEN.y + 11.3) - 1.0);
    // And the paint's tooth: a fine grain and a coarser one under it, each turned its own way so that neither lies
    // along the wall's lines (PLASTER_TOOTH: the fine grain's share and its grains in a metre, then the coarse
    // one's). Each fades out where a pixel covers a quarter to a half of its grain, as the mortar's sand does, so
    // it is there at a near view and gone at the first view, and never sparkles.
    if (PLASTER_TOOTH.x + PLASTER_TOOTH.z > 0.0) {
      float seen = max(length(dFdx(vP)), length(dFdy(vP)));
      float fineSeen = 1.0 - smoothstep(uFine.x / PLASTER_TOOTH.y, uFine.y / PLASTER_TOOTH.y, seen);
      float coarseSeen = 1.0 - smoothstep(uFine.x / PLASTER_TOOTH.w, uFine.y / PLASTER_TOOTH.w, seen);
      if (coarseSeen > 0.0) {
        vec2 fineAt = vec2(0.799 * uv.x - 0.602 * uv.y, 0.602 * uv.x + 0.799 * uv.y) * PLASTER_TOOTH.y;
        vec2 coarseAt = vec2(0.921 * uv.x + 0.391 * uv.y, 0.921 * uv.y - 0.391 * uv.x) * PLASTER_TOOTH.w + 5.7;
#if PLASTER_RELIEF_ON
        // The tooth is relief (surfaces.plasterNear.relief; PLASTER_RELIEF, a constant of the text: how steep a
        // fine grain's flank is and a coarse one's, rise over run, and the most a flank may gain or lose by a
        // light near its own plane, as a multiple of its slope). A grain has a side toward the light and a side
        // from it, and that is what the eye reads as a surface where tone alone reads as print. The light's side
        // is where the room's near lights stand along the wall, each weighed by what the wall takes of it: the
        // tree's lit body (the trunk's line between the pool's two heights), the two lamps, the fire and the
        // window, at the places, colours and levels the rule lights hold. The grain's height is read half a grain
        // toward that side: where it falls toward the light the flank faces it and is lit more, where it rises,
        // less. The mean does not move. It fades with the tooth, by the pixel's breadth, so it never sparkles.
        float fineIs = wrapNoise(fineAt), coarseIs = wrapNoise(coarseAt);
        albedo *= 1.0 + PLASTER_TOOTH.x * fineSeen * (2.0 * fineIs - 1.0) + PLASTER_TOOTH.z * coarseSeen * (2.0 * coarseIs - 1.0);
        vec3 along = vec3(0.0);
        float full = 0.0;
        vec3 weigh = vec3(0.2126, 0.7152, 0.0722);
        toothSide(vec3(uTreeAt.x, clamp(p.y, TREE_POOL_UP.x, TREE_POOL_UP.y), uTreeAt.z), dot(uTreeCol, weigh) * uTree, 0.5, p, n, along, full);
        toothSide(uLampAt[0], dot(uLampCol[0], weigh) * uLamps, 0.3, p, n, along, full);
        toothSide(uLampAt[1], dot(uLampCol[1], weigh) * uLamps, 0.3, p, n, along, full);
        toothSide(uFireAt, dot(uFireCol, weigh) * uFire, 0.25, p, n, along, full);
        toothSide(uWinAt, dot(uWinCol, weigh) * uWindow, 0.2, p, n, along, full);
        along /= max(full, 0.00001);
        vec2 lean = an.y > 0.6 ? along.xz : (an.x > 0.6 ? along.zy : along.xy);
        float steep = length(lean);
        if (steep > 0.0001) {
          lean /= steep;
          vec2 fineStep = 0.5 * vec2(0.799 * lean.x - 0.602 * lean.y, 0.602 * lean.x + 0.799 * lean.y);
          vec2 coarseStep = 0.5 * vec2(0.921 * lean.x + 0.391 * lean.y, 0.921 * lean.y - 0.391 * lean.x);
          toothRelief = -2.0 * min(steep, PLASTER_RELIEF.z) * (PLASTER_RELIEF.x * fineSeen * (wrapNoise(fineAt + fineStep) - fineIs) + PLASTER_RELIEF.y * coarseSeen * (wrapNoise(coarseAt + coarseStep) - coarseIs));
        }
#else
        albedo *= 1.0 + PLASTER_TOOTH.x * fineSeen * (2.0 * wrapNoise(fineAt) - 1.0) + PLASTER_TOOTH.z * coarseSeen * (2.0 * wrapNoise(coarseAt) - 1.0);
#endif
      }
    }
  } else if (uKind == 4) {
    // A box of the paint's mesh whose corners are marked is the pale line at a pane's edge: the night's light on
    // the glass's rim, drawn at the window's own level and not lit, as the far wall's pane is. The mark
    // is 3 less the share of that light the strip keeps: 2 at a pane's left side, more at its head and foot.
    if (vUv.x > 1.5) { gl_FragColor = vec4(uPaneEdge * uWindow * (3.0 - vUv.x), 1.0); return; }
    albedo *= 0.8 + 0.4 * fbm(uv * vec2(3.0, 40.0)); gloss = uPaintShine.x; power = uPaintShine.y;
#if ROD_IRON_ON
    // The drapes' rod, its two balls and its clips are iron and not paint (curtain.iron; ROD_IRON, a constant of
    // the text: how strong the room's lights gleam on the iron and how tight). Their mesh says so by the second
    // mark of each corner. The colour stays the paint's.
    if (vUv.y > 1.5) { gloss = ROD_IRON.x; power = ROD_IRON.y; }
    // The fire irons on the hearth wear a mark of their own and a gleam eased for the fire a step away
    // (fireIrons; FIRE_IRONS, a constant of the text).
    if (vUv.y > 2.5) { gloss = FIRE_IRONS.x; power = FIRE_IRONS.y; }
#endif
    // A cupboard's door is a raised frame round a sunk panel, and the two stand 12 mm apart: too little for the
    // room's light to tell them. The frame lays a contact shade on the panel along its inner edge, deepest under
    // the top rail, and the panel stands a tone under the frame (uDoors: a case's first door's left edge, a
    // door's pitch, how many doors, the case's front, metres; uDoorForm: the doors' foot and top, the frame's
    // breadth, the gap at a door's side; uDoorShade: the panel's tone, the frame's, the shade's depth at the
    // edge and its reach; uDoorUnder: the top rail's own shade and its reach).
    if (an.z > 0.6 && p.y > uDoorForm.x && p.y < uDoorForm.y) {
      for (int c = 0; c < 2; c++) {
        float u = (p.x - uDoors[c].x) / uDoors[c].y;
        if (p.z < uDoors[c].w + 0.006 || p.z > uDoors[c].w + 0.03 || u < 0.0 || u >= uDoors[c].z) continue;
        float across = fract(u) * uDoors[c].y - uDoorForm.w, wide = uDoors[c].y - 2.0 * uDoorForm.w;
        if (across < 0.0 || across > wide) continue;
        float side = min(across, wide - across) - uDoorForm.z;
        float foot = p.y - uDoorForm.x - uDoorForm.z, head = uDoorForm.y - uDoorForm.z - p.y;
        float inside = min(side, min(foot, head));
        albedo *= inside > 0.0
          ? uDoorShade.x * (1.0 - uDoorShade.z * (1.0 - smoothstep(0.0, uDoorShade.w, inside))) * (1.0 - uDoorUnder.x * (1.0 - smoothstep(0.0, uDoorUnder.y, head)))
          : uDoorShade.y;
      }
    }
  } else if (uKind == 5) {
    float g = fbm(vec2(uv.x * 3.0, uv.y * 70.0));
    albedo *= 0.6 + 0.9 * g; height = g; bump = 0.004; gloss = 0.05;
  } else if (uKind == 20) {
    // The mantel's beam: old timber of its own colour. Its grain is the floor boards' own material, one of its
    // planks run along each face of the beam and fitted to the face's breadth, taken as the boards take it: the
    // material's light and dark and its change of hue about its mean (uBeamGrain: by how much). No file of its
    // own. Until the material is in hand the grain is drawn by rule, as the room's other timber.
    float g = fbm(vec2(uv.x * 3.0, uv.y * 70.0));
    height = g; bump = 0.004; gloss = 0.05;
    // A hewn beam, not a planed board (BEAM_CHECKS, BEAM_KNOT_A, BEAM_KNOT_B, BEAM_KNOT_LOOK and BEAM_FACETS are
    // constants of the text, the settings' mantel.hewn). On its front and its top, measured in metres along the
    // beam and from the face's middle line across it.
    float beamAcross = an.y > 0.6 ? p.z - uBeam.z : p.y - uBeam.x;
    float beamBroad = an.y > 0.6 ? uBeam.w : uBeam.y;
    // A knot stands in the front face: a dark heart, a paler ring round it, and the grain runs round it and
    // not through it (the grain is read a little nearer the knot's own line, so its lines part about the knot).
    // BEAM_KNOT_A and _B: where along the room, how far over the face's middle line, and the heart's breadth,
    // metres. BEAM_KNOT_LOOK: how dark the heart, how dark the ring, how far the grain parts.
    float knots = 1.0, part = 0.0;
    if (an.y <= 0.6 && an.x <= 0.6) {
      for (int k = 0; k < 2; k++) {
        vec3 knot = k == 0 ? BEAM_KNOT_A : BEAM_KNOT_B;
        vec2 q = vec2((p.x - knot.x) * 0.55, beamAcross - knot.y) / knot.z;
        float r2 = dot(q, q);
        // The heart's outline is not a drawn oval: its radius goes in and out round it (BEAM_KNOT_EDGE: from
        // which share of the heart's breadth its dark falls off to its rim, and by how much the radius goes
        // in and out).
        float r = sqrt(r2) * (1.0 + BEAM_KNOT_EDGE.y * (2.0 * vnoise(q * 2.3 + knot.x * 7.0) - 1.0));
        knots *= 1.0 - BEAM_KNOT_LOOK.x * (1.0 - smoothstep(BEAM_KNOT_EDGE.x, 1.0, r)) - BEAM_KNOT_LOOK.y * smoothstep(1.0, 1.35, r) * (1.0 - smoothstep(1.35, 2.8, r));
        // A dry crack runs through a knot's heart and on along the grain to each side, thinning to nothing
        // (BEAM_KNOT_SPLIT: its half breadth at the heart and how far it reaches to a side, in heart's breadths,
        // and how dark it is).
        knots *= 1.0 - BEAM_KNOT_SPLIT.z * (1.0 - smoothstep(0.0, BEAM_KNOT_SPLIT.x * max(1.0 - abs(q.x) / BEAM_KNOT_SPLIT.y, 0.0) + 0.0001, abs(q.y)));
        part += BEAM_KNOT_LOOK.z * knot.z * q.y / (0.5 + r2);
      }
    }
    if (uBoardsOn > 0.5) {
      int face = an.y > 0.6 ? 1 : (an.x > 0.6 ? 2 : 0);
      float across = (beamAcross - part) / beamBroad;
      float run = (an.x > 0.6 ? p.z : p.x) / uBoardsLay.y;
      vec2 plank = face == 1 ? uBeamPlank[1] : (face == 2 ? uBeamPlank[2] : uBeamPlank[0]);
      vec2 lie = vec2(clamp(across, -0.5, 0.5) * uBoardsCut / uBoardsLay.x, run);
      vec2 at = vec2(uBoardsLay.w + (plank.x + 0.5) / uBoardsLay.x + lie.x, lie.y + plank.y);
      vec3 seen = textureGrad(uBoardsColour, at, dFdx(lie), dFdy(lie)).rgb / uBoardsMean.rgb;
      float light = dot(seen * uBoardsMean.rgb, vec3(0.2126, 0.7152, 0.0722)) / dot(uBoardsMean.rgb, vec3(0.2126, 0.7152, 0.0722));
      albedo *= max(mix(vec3(1.0), light * clamp(seen / max(light, 0.001), 0.5, 2.0), uBeamGrain), vec3(0.08));
    } else albedo *= 0.6 + 0.9 * g;
    albedo *= knots;
    if (an.x <= 0.6) {
      // The fine grain: dark lines close together along the beam's length, drawn by rule and not taken from
      // the plank's picture, whose broad figure reads as a sawn board (BEAM_LINES: how many lines to a metre
      // across the face, how fast one changes along the beam, by how much a dark line darkens the wood, and
      // from which value of the rule's noise a line is dark). They drift together a little along the beam and
      // part about a knot as the plank's grain does. Lines too close for the lens to hold (under three picture
      // points apart) go out to the wood's mean tone, so they do not crawl (0.25: the rule's noise is dark over
      // about a quarter of the wood, so the lines leave the wood's level where it was).
      float lineAt = (beamAcross - part) * BEAM_LINES.x + 1.5 * vnoise(vec2(p.x * 1.1, 7.0)) + (an.y > 0.6 ? 31.0 : 0.0);
      float lineNoise = 0.65 * vnoise(vec2(p.x * BEAM_LINES.y, lineAt)) + 0.35 * vnoise(vec2(p.x * BEAM_LINES.y * 2.0 + 9.0, lineAt * 2.3));
      float lineSeen = clamp(0.5 / max(fwidth(beamAcross) * BEAM_LINES.x, 0.00001) - 0.5, 0.0, 1.0);
      albedo *= 1.0 - BEAM_LINES.z * (mix(0.25, smoothstep(BEAM_LINES.w, BEAM_LINES.w + 0.2, lineNoise), lineSeen) - 0.25);
      // The broadaxe left the face in shallow facets: the tone changes a little from one to the next along the
      // beam (BEAM_FACETS: a facet's length, metres, and by how much).
      albedo *= 1.0 + BEAM_FACETS.y * (2.0 * vnoise(vec2(p.x / BEAM_FACETS.x + (an.y > 0.6 ? 17.0 : 0.0), 3.0 * beamAcross / beamBroad)) - 1.0);
      // Dry checks: long thin dark cracks that run along the grain, three lanes of them across a face, each
      // widest at its middle and run out to nothing at both ends, each wandering a little (BEAM_CHECKS: the
      // length of a lane's cell, a check's half breadth, how dark it is, and the share of the cells that hold one).
      float fine = max(fwidth(beamAcross), 0.0002);
      float check = 0.0;
      for (int j = 0; j < 3; j++) {
        float lane = float(j);
        float cell = p.x / BEAM_CHECKS.x + lane * 0.37 + (an.y > 0.6 ? 5.0 : 0.0);
        float ci = floor(cell), cf = cell - ci;
        float h0 = h21(vec2(ci, 3.0 + lane)), h1 = h21(vec2(ci, 13.0 + lane)), h2 = h21(vec2(ci, 23.0 + lane));
        float line = ((lane + 0.5) / 3.0 - 0.5 + (h1 - 0.5) * 0.24) * beamBroad + (vnoise(vec2(p.x * 9.0, lane * 7.0 + ci)) - 0.5) * 0.012;
        float from = 0.04 + 0.3 * h2, to = 0.96 - 0.3 * fract(h2 * 7.3);
        float body = smoothstep(from, from + 0.2, cf) * (1.0 - smoothstep(to - 0.2, to, cf));
        check = max(check, step(h0, BEAM_CHECKS.w) * clamp((BEAM_CHECKS.y * body - abs(beamAcross - line)) / fine + 0.5, 0.0, 1.0) * step(0.001, body));
      }
      albedo *= 1.0 - BEAM_CHECKS.z * check;
    }
  } else if (uKind == 6) {
    // A hide: soft patches where it is pulled and worn, a fine grain, and creases. Each is read on three planes of
    // the chair's own frame (its top, its sides, its front and back) and weighed by how far the face looks each
    // way, so a round arm has no seam and no plane reads its pattern stretched. On a face that looks up the
    // creases are long soft folds that run from the chair's front to its back; on an upright face they are a
    // mottle with no direction, and weaker. A fold lies a little darker and tips the face.
    // uHide: patches to the metre, how deep their tone is, the grain to the metre, how deep its tone is.
    // uCrease: folds to the metre across and along, how far one tips the face (metres), how much darker a fold.
    // uHideSide: an upright face's share of the creases, and its mottle to the metre.
    // uHideWay: the way the chair's depth runs in the room.
    vec2 own = vec2(dot(p.xz, uHideWay), dot(p.xz, vec2(-uHideWay.y, uHideWay.x)));
    vec2 looks = vec2(dot(n.xz, uHideWay), dot(n.xz, vec2(-uHideWay.y, uHideWay.x)));
    vec3 w = vec3(looks.x * looks.x, n.y * n.y, looks.y * looks.y);
    vec2 top = own, side = vec2(own.x, p.y) + 5.3, front = vec2(own.y, p.y) + 11.7;
    float pull = w.y * fbm(top * uHide.x) + w.z * fbm(side * uHide.x) + w.x * fbm(front * uHide.x);
    float grain = w.y * vnoise(top * uHide.z) + w.z * vnoise(side * uHide.z) + w.x * vnoise(front * uHide.z);
    vec2 c = top * uCrease.yx + 2.0 * pull;
    float fold = w.y * (0.65 * vnoise(c) + 0.35 * vnoise(c * 2.03 + 7.1))
      + w.z * (0.65 * vnoise(side * uHideSide.y) + 0.35 * vnoise(side * uHideSide.y * 2.03 + 7.1))
      + w.x * (0.65 * vnoise(front * uHideSide.y) + 0.35 * vnoise(front * uHideSide.y * 2.03 + 7.1));
    float much = mix(uHideSide.x, 1.0, w.y);
    // uHideLook: how much of a light the hide gives back as a gleam, how tight the gleam is, its share of the tree's.
    gloss = uHideLook.x; power = uHideLook.y;
    if (uHideOn > 0.5) {
      // The measured leather stands in the place of the rule's fine grain: its colour over its own mean
      // (HIDE_MEAN.rgb) tones the chair's fitted colour, its normal tips the face and a smoother place gleams
      // more. The soft patches stay the rule's: they are the chair's wear, 0.2 m across, and one repeat of the
      // material is 0.4 m of even hide. HIDE_MAP: the metres one repeat covers, how much of its light and dark,
      // of its hue and of its normal the hide takes. HIDE_SHINE: how much its roughness about its mean
      // (HIDE_MEAN.w) moves the gleam. The long folds stay the rule's: they are the chair's and not the
      // material's.
      vec2 atTop = top / HIDE_MAP.x, atSide = side / HIDE_MAP.x, atFront = front / HIDE_MAP.x;
      vec3 seen = (texture2D(uHideColour, atTop).rgb * w.y + texture2D(uHideColour, atSide).rgb * w.z + texture2D(uHideColour, atFront).rgb * w.x) / HIDE_MEAN.rgb;
      vec3 formTop = texture2D(uHideForm, atTop).rgb, formSide = texture2D(uHideForm, atSide).rgb, formFront = texture2D(uHideForm, atFront).rgb;
      float light = dot(seen * HIDE_MEAN.rgb, vec3(0.2126, 0.7152, 0.0722)) / dot(HIDE_MEAN.rgb, vec3(0.2126, 0.7152, 0.0722));
      albedo *= mix(vec3(1.0), mix(vec3(light), seen, HIDE_MAP.z), HIDE_MAP.y);
      vec2 turnTop = (formTop.xy * 2.0 - 1.0) * w.y, turnSide = (formSide.xy * 2.0 - 1.0) * w.z, turnFront = (formFront.xy * 2.0 - 1.0) * w.x;
      vec2 level = uHideWay * (turnTop.x + turnSide.x) + vec2(-uHideWay.y, uHideWay.x) * (turnTop.y + turnFront.x);
      n = normalize(n + HIDE_MAP.w * vec3(level.x, turnSide.y + turnFront.y, level.y));
      gloss *= clamp(1.0 + HIDE_SHINE * (HIDE_MEAN.w - (formTop.b * w.y + formSide.b * w.z + formFront.b * w.x)), 0.0, 3.0);
    } else {
      albedo *= 1.0 + uHide.w * (2.0 * grain - 1.0);
    }
    albedo *= 1.0 + uHide.y * (2.0 * pull - 1.0);
    albedo *= 1.0 - uCrease.w * much * (1.0 - smoothstep(0.2, 0.55, fold));
    height = much * fold; bump = uCrease.z;
  } else if (uKind == 7) {
    // The rug, a stand-in for a worn Persian, read in its own two measures (vUv: metres from its middle along its
    // length and across it). uRugSize: half its length, half its width, the fringe's length, a knot's side (all
    // metres). uRugBands: the widths of the edge line, the narrow guard, the broad band and the inner guard, from
    // the edge inward. uRugFigure: the broad band's figure from middle to middle (metres), the field's cell in
    // knots, how much the tone drifts in small patches, how much in slow blotches. uRugReach: how far a gold zone
    // reaches from the field's corner along and across (metres), the share of dark knots worn away where the pile
    // is whole, the share of the cells' corners that hold a small figure. uRugKin: a field figure's tone as a
    // share of the ground under it, by channel. uRugTassel: a tassel's pitch (metres), its slant, how far its
    // cream is greyed to white. uBase is the field's brick red; uRugBlue the blue black; uRugRose the band's dusty
    // pink; uRugCream the pale; uRugGold the gold ground; uRugPlum the plum brown.
    vec2 inward = uRugSize.xy - abs(vUv);
    float weave = 0.7 + 0.6 * vnoise(p.xz * 180.0);
    // Where the rug lies in its file: 0 to 1 along its length and across it, and how far that moves in one
    // picture point each way, read here before any branch that only some points take.
    vec2 lies = clamp(vUv / (2.0 * uRugSize.xy) + 0.5, 0.0, 1.0);
    vec2 liesX = dFdx(vUv) / (2.0 * uRugSize.xy), liesY = dFdy(vUv) / (2.0 * uRugSize.xy);
    if (inward.x < -0.0005) {
      // The fringe past a short end: tassels of uneven length, each a little aslant, the floor seen between them.
      float past = -inward.x;
      float at = vUv.y / uRugTassel.x;
      float end = sign(vUv.x) * 9.0;
      // Soft threads (rug.threads; RUG_THREADS, RUG_SPREAD and RUG_UNDER, constants of the text: a strand's half
      // width as a share of a tassel's pitch (0 when off), how many waves a strand makes in a metre, how far a
      // wave carries it as a share of the pitch, and the cover under which nothing is drawn; then how far a
      // tassel's outer strands stand from its middle at the rug's end and how much further at their tips, the
      // light a strand keeps at its edge, and the strength of the single threads; then the boards' own brown;
      // and RUG_LIE: how far a tassel leans at its tip, as a share of the pitch, and the least length of a
      // tassel as a share of the fringe).
      // A tassel is three strands gathered at the rug's end, each with its own length, wave and light, thinning
      // and parting toward its tip. A strand's edge is one pixel of the picture soft and a strand is never drawn
      // thinner than half a pixel (its cover is thinned to match); where it covers a pixel in part, the pixel
      // takes that share of the strand and the rest of the boards' brown, so a tassel has no hard side and a
      // fringe too small for its strands is one soft pale band, thinner toward its ragged end.
      if (RUG_THREADS.x > 0.0) {
        vec2 dots = max(sqrt(liesX * liesX + liesY * liesY) * 2.0 * uRugSize.xy, vec2(0.000001));
        float held = 0.0, shares = 0.0, lightOf = 0.0;
        for (int j = -1; j <= 1; j++) {
          float id = floor(at) + float(j);
          float h1 = h21(vec2(id, 3.5 + end)), h2 = h21(vec2(id, 8.5 + end));
          float len = uRugSize.z * (RUG_LIE.y + (1.0 - RUG_LIE.y) * h1);
          float mid = (id + 0.5) * uRugTassel.x + uRugTassel.x * RUG_LIE.x * (2.0 * h2 - 1.0) * past / uRugSize.z;
          for (int k = 0; k < 3; k++) {
            float hk = h21(vec2(id * 3.0 + float(k), 21.5 + end));
            float lk = len * (0.85 + 0.15 * hk);
            float sk = min(past / lk, 1.0);
            float wave = vnoise(vec2(past * RUG_THREADS.y, id * 5.1 + float(k) * 9.3 + end)) - 0.5;
            float ck = mid + uRugTassel.x * ((float(k) - 1.0) * (RUG_SPREAD.x + RUG_SPREAD.y * sk) + RUG_THREADS.z * wave * sk);
            float wk = uRugTassel.x * RUG_THREADS.x * (1.0 - 0.4 * sk * sk);
            float wide = max(wk, 0.5 * dots.y);
            float off = abs(vUv.y - ck);
            float c = clamp((wide - off) / dots.y + 0.5, 0.0, 1.0) * (wk / wide) * clamp((lk - past) / dots.x + 0.5, 0.0, 1.0);
            float full = 1.0 - clamp(off / wide, 0.0, 1.0);
            lightOf += c * (0.75 + 0.5 * hk) * (RUG_SPREAD.z + (1.0 - RUG_SPREAD.z) * full * (2.0 - full));
            shares += c;
            held += c * (1.0 - held);
          }
        }
        if (held < RUG_THREADS.w) discard;
        float single = 1.0 + RUG_SPREAD.w * smoothstep(2.0, 4.0, 0.0004 / dots.y) * (vnoise(vec2(vUv.y * 2500.0, past * 60.0 + end)) - 0.5);
        vec3 pale = mix(uRugCream, vec3(dot(uRugCream, vec3(0.2126, 0.7152, 0.0722))), uRugTassel.z) * 1.7 * weave * single * lightOf / max(shares, 0.0001);
        albedo = mix(RUG_UNDER, pale, held);
      } else {
      float cover = 0.0, tone = 1.0;
      for (int j = -1; j <= 1; j++) {
        float id = floor(at) + float(j);
        float h1 = h21(vec2(id, 3.5 + end)), h2 = h21(vec2(id, 8.5 + end));
        float len = uRugSize.z * (0.5 + 0.5 * h1);
        float off = abs(vUv.y - (id + 0.5) * uRugTassel.x - uRugTassel.y * (0.3 + 1.4 * h2) * past);
        if (past < len && off < 0.5 * uRugTassel.x * (1.0 - 0.45 * past / len)) { cover = 1.0; tone = 0.8 + 0.4 * h2; }
      }
      // Where a tassel is under two picture points the fringe is one band with a ragged end.
      float seen = step(2.0 * fwidth(vUv.y), uRugTassel.x);
      float band = step(past, uRugSize.z * (0.45 + 0.45 * vnoise(vec2(at * 0.3, 5.5 + end))));
      if (mix(band, cover, seen) < 0.5) discard;
      albedo = mix(uRugCream, vec3(dot(uRugCream, vec3(0.2126, 0.7152, 0.0722))), uRugTassel.z) * 1.7 * tone * weave;
      }
    } else if (uRugOn > 0.5) {
      // The rug from its file (pipeline/rooms/rug_chart.py): the knots' colours with the pile's soft edges in them.
      albedo = textureGrad(uRugColour, lies, liesX, liesY).rgb;
    } else {
      // No file in hand: the rug by rule. Knots: where a knot is seen the figures stand in its steps.
      vec2 knots = clamp(0.5 * uRugSize.w / max(fwidth(vUv), vec2(0.00001)) - 1.0, 0.0, 1.0);
      vec2 k = mix(vUv, (floor(vUv / uRugSize.w) + 0.5) * uRugSize.w, knots);
      vec2 in2 = uRugSize.xy - abs(k);
      float d = min(in2.x, in2.y);
      float t = in2.x < in2.y ? k.y : k.x;
      float side = in2.x < in2.y ? 2.0 * sign(k.x) : sign(k.y);
      float aa = max(0.7 * length(fwidth(vUv)), 0.0015);
      float e1 = uRugBands.x, e2 = e1 + uRugBands.y, e3 = e2 + uRugBands.z, e4 = e3 + uRugBands.w;
      // The knot's own number and its own shake.
      float bk = uRugSize.w;
      vec2 kn = floor(k / bk);
      float shake = h21(kn + 0.37);
      // Worn and mottled: the tone drifts in bands along the rug, in slow blotches a hand to a forearm broad, and
      // in small patches. thin: where the pile is worn thin, the dark is broken and every tone is greyed.
      float worn = max(0.4, 1.0 + uRugFigure.z * (vnoise(vec2(k.x * 7.0, 1.5)) + vnoise(k * 11.0) + 0.7 * vnoise(k * 37.0) - 1.35)
        + uRugFigure.w * (vnoise(k * 3.3 + 5.1) + 0.6 * vnoise(k * 7.9 + 2.3) - 0.8));
      float thin = smoothstep(0.35, 0.7, vnoise(k * 4.3 + 13.0));
      float whole = step(uRugReach.z + 0.45 * thin, h21(kn + 5.5));
      vec3 dusty = mix(uRugRose, uRugCream, 0.5);
      vec3 rust = 0.85 * mix(uBase, uRugRose, 0.3);
      // The edge is a thin pale line along the long sides and a dark one at the short ends, where the fringe
      // begins. The narrow guard is rust and dusty pink knots with small dark dashes.
      float along = fract(t / (4.0 * bk));
      vec3 edge = in2.x < in2.y ? uRugPlum : uRugCream * 0.6;
      vec3 guard = mix(mix(rust, dusty, step(0.5, shake)), uRugPlum, step(0.78, along) * whole);
      // The broad band has no ground: it is filled with dusty pink and rust knots in blocks of two, mirrored
      // about each figure's middle, a few of them plum or blue black. The dark runs through it as one scroll: two
      // lines that cross from edge to edge and so close a lozenge as high as the band at every figure, a spine
      // through the lozenges' middles, a short bar across each, and a small figure in each outer corner. Of
      // three lozenges about one has its dark in blue black, the others in plum brown.
      float span = floor(uRugFigure.x / bk + 0.5);
      float rise = 0.47 * uRugBands.z / bk;
      float u = t / bk, v = (d - e2 - 0.5 * uRugBands.z) / bk;
      float idB = floor(u / span + 0.5) + 7.0 * side;
      float au = abs(fract(u / span + 0.5) - 0.5) * span, av = abs(v);
      float e = au / (0.5 * span) + av / rise;
      float hb = h21(floor(vec2(au, av) / 2.0) + 17.0 * idB + 3.7);
      vec3 darkB = h21(vec2(idB, 3.3)) < 0.5 ? uRugBlue : uRugPlum;
      vec3 broad;
      vec3 slate = mix(2.5 * uRugBlue, uRugRose, 0.4);
      if (e < 0.36) broad = hb < 0.3 ? rust : 1.15 * dusty;
      else if (e < 0.62) broad = hb < 0.5 ? rust : (hb < 0.8 ? uRugRose : (hb < 0.9 ? slate : (hb < 0.96 ? uRugPlum : uRugBlue)));
      else if (e < 1.0) broad = hb < 0.42 ? uRugRose : (hb < 0.86 ? rust : (hb < 0.95 ? slate : uRugPlum));
      else broad = hb < 0.36 ? uRugRose : (hb < 0.84 ? rust : (hb < 0.94 ? slate : uRugPlum));
      float gm = rugGem(vec2(au - 0.5 * span, av - 0.8 * rise));
      float scroll = max(max(step(abs(e - 1.0), 0.07), step(av, 0.6)), max(step(au, 0.6) * step(av, 0.55 * rise), step(gm, 2.6)));
      if (scroll * whole > 0.5) broad = darkB;
      if (gm < 1.0) broad = dusty;
      // The inner guard: two thin pale stripes with small dark dashes, a rust line between them.
      float gy = (d - e3) / uRugBands.w;
      vec3 inner = gy < 0.36 ? mix(dusty, uRugPlum, step(0.78, along) * whole)
        : (gy < 0.64 ? mix(rust, uRugPlum, step(0.8, shake)) : mix(dusty, uRugPlum, step(0.78, fract(along + 0.5)) * whole));
      // The field is tone on tone. Its ground is brick red, with a gold ground in broad zones with stepped edges
      // in its four corners and rust islands in the gold. Its figures are a darker kin of the ground under them
      // (uRugKin, by channel), each cell its own depth: slant lines two knots wide, one way or the other in each
      // cell or none, which join from cell to cell into scrolls, zigzags and lozenges, no two alike. Where four
      // cells meet some hold a small figure: pale, or the other ground's colour, or (few) blue black.
      float cellK = uRugFigure.y;
      vec2 cid = floor(kn / cellK);
      vec2 q = k / bk - cellK * cid;
      vec2 kz = (cid + 0.5) * cellK * bk;
      vec2 fieldHalf = uRugSize.xy - e4;
      vec2 zone = (fieldHalf - abs(kz)) / uRugReach.xy;
      float corner = max(max(zone.x, zone.y), 0.62 * (zone.x + zone.y));
      vec2 isle = kz / (4.0 * cellK * bk);
      float island = step(h21(floor(isle) + 2.2), 0.4) * step(rugGem(fract(isle) - 0.5), 0.32);
      float golden = step(corner, 1.0) * (1.0 - island);
      vec3 ground = mix(uBase, uRugGold, golden);
      float slant = h21(cid + 1.7) < 0.5 ? q.x - q.y : q.x + q.y - cellK;
      float drawn = step(0.1, h21(cid + 8.8)) * step(-0.25, slant) * step(slant, 1.25 + step(0.5, h21(cid + 2.9)));
      vec3 field = ground * (0.72 + 0.3 * shake);
      if (drawn * whole > 0.5) field = ground * uRugKin * (0.55 + 0.5 * h21(cid + 3.1));
      vec2 cc = floor(kn / cellK + 0.5);
      float ga = rugGem(k / bk - cellK * cc), ha = h21(cc + 4.1);
      if (ha < uRugReach.w && ga < 2.2) field = ha < 0.06 * uRugReach.w ? (ga < 0.8 ? dusty * 0.7 : uRugBlue) : (ha < 0.5 * uRugReach.w ? uRugCream * 0.55 : mix(uRugGold, uBase, golden));
      else if (h21(kn + 31.7) < 0.03) field = uRugCream * 0.6;
      vec3 col = mix(edge, guard, smoothstep(e1 - aa, e1 + aa, d));
      col = mix(col, broad, smoothstep(e2 - aa, e2 + aa, d));
      col = mix(col, inner, smoothstep(e3 - aa, e3 + aa, d));
      col = mix(col, field, smoothstep(e4 - aa, e4 + aa, d));
      // A dark line where two bands meet.
      float seam = min(min(abs(d - e2), abs(d - e3)), abs(d - e4));
      col *= 1.0 - 0.4 * (1.0 - smoothstep(0.004, 0.004 + aa, seam));
      col = mix(col, 0.9 * mix(dusty, vec3(dot(dusty, vec3(0.2126, 0.7152, 0.0722))), 0.3), max(0.15 * thin, 0.8 * step(h21(kn + 9.9), 0.06 + 0.22 * thin)));
      albedo = col * worn * weave;
    }
  } else if (uKind == 22) {
    // Split firewood. Each corner says which face it stands on (vTint.r: 0 the bark, 1 a split face, 2 a
    // sawn end, with the log's own number in its fraction), how far the log's outside stands from its pith there
    // (vTint.g, metres; on an end the way from that place to the bark's edge) and what share of the room that
    // place sees past the logs beside it and the floor (vTint.b). vUv is the face's own measure, metres: along
    // the log and round it on the bark, along the log and out from the pith on a split face, across and up from
    // the pith on an end. uBase is the split wood's colour.
    // uCord: the width of one band of an end's rings (metres), how far they wander, half the width of the end's one crack and
    // the bark's thickness seen at a face's edge (metres). uCordLook: how deep a ring's tone goes, how much darker
    // the heart is than the sap wood, how far one log's tone stands from the next, and what a place that sees
    // nothing of the room keeps. uCordTorn: how much darker a split face's torn hollows are, and how deep its
    // relief (metres). uCordPale: from which level of its slow noise the bark has a pale patch, and how much
    // lighter the patch is. The heap casts no shade by any light's rule, so what a place sees is laid into
    // its tone, which cuts every layer of light alike.
    float face = floor(vTint.r + 0.25);
    float own = (vTint.r - face) * 2.0;
    float R = vTint.g;
    float tone = (1.0 + uCordLook.z * (own - 0.5) * 2.0) * mix(uCordLook.w, 1.0, vTint.b);
    if (face > 1.5) {
      // On an end vTint.g is the way to the bark's edge (metres), so the pith's way and it make the log's radius.
      float r = length(vUv);
      R = r + vTint.g;
      float ring = 0.5 + 0.5 * cos(6.2832 * (r / uCord.x + uCord.y * fbm(vUv * 18.0 + own * 31.0)));
      float way = own * 6.2832;
      // A sawn end dries in checks that run out from the pith: the end is parted round the pith into lanes
      // (CORD_END.x: a lane's angle, radians), a share of the lanes (CORD_END.y) hold one check on their middle
      // ray, each of its own reach toward the bark, widest at the pith and run out to nothing at its end
      // (uCord.z: its half breadth at the pith, metres).
      float about = atan(vUv.y, vUv.x) / CORD_END.x + own * 7.0;
      float lane = floor(about);
      float reach = (0.3 + 0.65 * h21(vec2(lane, 3.0 + floor(own * 57.0)))) * R;
      float crack = step(h21(vec2(lane, 11.0 + floor(own * 91.0))), CORD_END.y) * (1.0 - smoothstep(0.0, uCord.z * max(1.0 - r / reach, 0.0) + 0.0001, abs(fract(about) - 0.5) * CORD_END.x * r));
      // The saw left fine straight marks across the end, all one way (CORD_END.z: so many to the metre;
      // CORD_END.w: how deep their tone goes). Rings and marks too fine for the lens to hold go out to the
      // wood's mean, so they do not crawl.
      float sawAt = dot(vUv, vec2(cos(way), sin(way))) * CORD_END.z;
      float saw = (vnoise(vec2(sawAt, own * 13.0)) - 0.5) * (1.0 - smoothstep(0.5, 1.5, fwidth(sawAt)));
      float ringSeen = 1.0 - smoothstep(0.25, 0.5, fwidth(r) / uCord.x);
      // The rings are not all alike: some stand clear and others are all but gone, ring by ring and round each
      // one, so they do not read as the even arcs of a fan about the corner where the pith sits (CORD_RINGS: the
      // least share of a ring's tone that stands, and the turns of that noise to a ring and to a lane). A ring
      // goes out about the wood's mean, so the end's light does not move with it.
      ringSeen *= mix(CORD_RINGS.x, 1.0, vnoise(vec2(r / uCord.x * CORD_RINGS.y + own * 40.0, about * CORD_RINGS.z)));
      float rind = 1.0 - smoothstep(uCord.w, uCord.w + 0.002, vTint.g);
      // The heart is darker, the sap wood under the bark paler, and the saw's tear runs out from the pith in streaks.
      float heart = 1.0 - smoothstep(0.0, 0.45 * R, r);
      float sap = 1.0 - smoothstep(0.1 * R, 0.4 * R, vTint.g);
      float streak = fbm(vUv / max(r, 0.004) * 5.0 + own * 9.0);
      albedo = mix(uCordEnd * (1.0 - uCordLook.x * mix(0.5, ring, ringSeen)) * (1.0 - uCordLook.y * heart) * (1.0 + 0.15 * sap) * (0.75 + 0.5 * streak) * (1.0 + CORD_END.w * saw) * (1.0 - 0.7 * crack), uCordBark, rind) * tone;
      if (uEndOn > 0.5) {
        // The end as a measured one: a sawn end of a real trunk with its rings and its drying checks, read
        // about its own pith, each log turned its own way. END_MAP: where the pith lies in the picture (shares
        // from the left and from the foot), the shares of the picture to a metre, and how much of its light
        // and dark the end takes. END_MEAN: its own mean colour, and how much of its hue the end takes. The
        // rule's rings, saw marks, streaks and checks give way to the trunk's own. An end is darker toward its
        // outline, where the saw tore it and the dust lies (END_EDGE: by how much, within what share of the
        // radius; then the sawn bark's breadth as a share of the rule's rind and its tone as one of the end's).
        vec2 lay = vec2(vUv.x * cos(way) - vUv.y * sin(way), vUv.x * sin(way) + vUv.y * cos(way));
        vec3 wood = texture2D(uEndColour, END_MAP.xy + lay * END_MAP.z).rgb / END_MEAN.rgb;
        float light = dot(wood * END_MEAN.rgb, vec3(0.2126, 0.7152, 0.0722)) / dot(END_MEAN.rgb, vec3(0.2126, 0.7152, 0.0722));
        float rim = 1.0 - smoothstep(0.0, END_EDGE.y * R, vTint.g);
        albedo = mix(uCordEnd * mix(vec3(1.0), mix(vec3(light), wood, END_MEAN.w), END_MAP.w) * (1.0 - uCordLook.y * heart) * (1.0 - END_EDGE.x * rim), uCordEnd * END_EDGE.w, 1.0 - smoothstep(uCord.w * END_EDGE.z, uCord.w * END_EDGE.z + 0.002, vTint.g)) * tone;
      }
    } else if (face > 0.5) {
      float grain = fbm(vec2(vUv.y * 160.0 + own * 9.0, vUv.x * 5.0));
      float fibre = fbm(vec2(vUv.y * 600.0, vUv.x * 14.0 + own * 3.0));
      float heart = 1.0 - smoothstep(0.0, 0.5 * R, vUv.y);
      float rind = smoothstep(R - uCord.w - 0.002, R - uCord.w, vUv.y);
      // A split face is torn, not cut: long shallow steps along the log where the fibres let go.
      float torn = fbm(vec2(vUv.y * 28.0 + own * 5.0, vUv.x * 3.0));
      albedo = mix(uBase * (1.0 - uCordLook.y * heart) * (0.7 + 0.6 * grain) * (0.85 + 0.3 * fibre) * (1.0 - uCordTorn.x * (1.0 - torn)), uCordBark, rind) * tone;
      height = grain * 0.3 + torn; bump = uCordTorn.y;
    } else {
      // Bark: long plates that stand between furrows. The furrows are the edges of a net of cells drawn
      // out along the log, each cell a plate of its own tone, and the net is pushed about a little so no edge
      // is straight (CORD_BARK: the plates to the metre round the log and along it, how broad a furrow is as a
      // share of a plate, and the relief's depth, metres; CORD_BARK_LOOK: how dark a furrow is, how far one
      // plate's tone stands from the next, by how much of a plate the net is pushed about, and the share of
      // the relief that is a plate's own fine roughness). Before, the furrows were the level lines of a noise, which close
      // to read as the figure of a planed board.
      vec2 q = vec2(vUv.y * 110.0 + own * 17.0, vUv.x * 18.0);
      float plate = fbm(q);
      vec3 plates = stones(vec2(vUv.y * CORD_BARK.x, vUv.x * CORD_BARK.y) + own * 17.0 + CORD_BARK_LOOK.z * (vec2(vnoise(q * 1.3), vnoise(q * 1.3 + 9.0)) - 0.5));
      float furrow = 1.0 - smoothstep(0.0, CORD_BARK.z, plates.x);
      float pale = smoothstep(uCordPale.x, uCordPale.x + 0.15, fbm(q * vec2(0.3, 0.5) + own * 5.0));
      albedo = uCordBark * tone * (0.7 + 0.6 * plate) * (1.0 - CORD_BARK_LOOK.x * furrow) * (1.0 + CORD_BARK_LOOK.y * (2.0 * plates.y - 1.0)) * (1.0 + uCordPale.y * pale);
      height = CORD_BARK_LOOK.w * plate + smoothstep(0.0, 2.5 * CORD_BARK.z, plates.x); bump = CORD_BARK.w;
      if (uBarkOn > 0.5) {
        // The bark as a measured one, laid along the log and round it at its own measure, each log from its
        // own place in it. Its light and dark and its hue about its own mean (BARK_MEAN.rgb) tone the heap's
        // bark colour, and its normal tips the face. BARK_MAP: the metres one repeat covers, how much of its
        // light and dark, of its hue and of its normal the bark takes. The rule's plates and furrows give way
        // to it; the pale patches stay the rule's.
        vec2 lies = (vUv + own * vec2(3.7, 6.1)) / BARK_MAP.x;
        vec3 skin = texture2D(uBarkColour, lies).rgb / BARK_MEAN.rgb;
        vec2 tip = texture2D(uBarkForm, lies).rg * 2.0 - 1.0;
        float light = dot(skin * BARK_MEAN.rgb, vec3(0.2126, 0.7152, 0.0722)) / dot(BARK_MEAN.rgb, vec3(0.2126, 0.7152, 0.0722));
        albedo = uCordBark * tone * mix(vec3(1.0), mix(vec3(light), skin, BARK_MAP.z), BARK_MAP.y) * (1.0 + uCordPale.y * pale);
        // The normal's two ways are slopes along the log and round it; they tip the face as a relief would.
        vec2 slope = -tip / max(sqrt(max(1.0 - dot(tip, tip), 0.0)), 0.3);
        vec3 dx = dFdx(vP), dy = dFdy(vP);
        vec2 ux = dFdx(vUv), uy = dFdy(vUv);
        float hx = slope.x * ux.x + slope.y * ux.y, hy = slope.x * uy.x + slope.y * uy.y;
        vec3 r1 = cross(dy, n), r2 = cross(n, dx);
        float det = dot(dx, r1);
        n = normalize(abs(det) * n - BARK_MAP.w * sign(det) * (hx * r1 + hy * r2));
        bump = 0.0;
      }
    }
    gloss = 0.03;
  } else if (uKind == 10) {
    // A log in the fire is charred and checked into small blocks by cracks. Its top, where the faces look up,
    // is bark that takes the fire's light warm, most beside the flames' feet and less along the log with the way
    // from them, so its far ends are a dark brown; round the log the tone falls to the char of its face; and it
    // glows from below only, in patches and in its cracks. uChar: the blocks to the metre, the top's tone beside a
    // flame as a multiple of the char's, how dark a crack is, how much a crack glows. uLogLook: where round the
    // log the top's tone begins and is whole, and where the glow is whole and ends, each by the face's lean up.
    // uLogLit: the top's tone at the far ends, and how far from a flame's foot it is whole and where it has
    // fallen to that (metres). uLogTint: the top's colour. uFlameFeet: where each sheet of the flame stands now
    // and its height as a share of the tallest. uLogTop: the share of the top's tone that stands now (1 with the
    // lamps on). The glow is the coals' own level, not the fire's light (uCoals).
    float bark = fbm(uv * vec2(8.0, 60.0));
    // Char is rough: the bark's own tone stands farther from its mean, and a fine grain lies over its long
    // streaks, both about that mean (LOG_CHAR.y: by how many times; LOG_CHAR.z: the grain's share).
    bark = 0.5 + LOG_CHAR.y * (bark - 0.5) + LOG_CHAR.z * (fbm(uv * 150.0 + 4.0) - 0.5);
    // The blocks are not all of a size and their cracks are not straight: the net is pushed about by a slow
    // noise (LOG_BLOCKS: by how much of a block, and the noise's turns to the metre).
    // And the bark is not checked alike all over: the cracks stand deep in some places and are all but
    // gone in others, by a slow noise whose mean is a half, so the log's tone as a whole stays where it was
    // (LOG_BLOCKS.z: that noise's turns to the metre). Char breaks along the grain: a block is longer along
    // the log than round it (LOG_CHAR.x: the blocks along the log as a share of those round it).
    float edge = stones(uv * uChar.x * vec2(LOG_CHAR.x, 1.0) + LOG_BLOCKS.x * (vec2(vnoise(uv * LOG_BLOCKS.y), vnoise(uv * LOG_BLOCKS.y + 5.0)) - 0.5)).x;
    float crack = 1.0 - smoothstep(0.0, 0.14, edge);
    // The blocks stand up between their cracks, and each is rough: the log takes its light by that relief, so
    // the char reads as lumps and not as lines drawn on a smooth round (LOG_RELIEF: the relief's depth, metres,
    // and the share of it that is a block's own fine roughness).
    height = smoothstep(0.0, 0.35, edge) + LOG_RELIEF.y * fbm(uv * 150.0 + 4.0); bump = LOG_RELIEF.x;
    // The fire's logs take the heap's measured bark, toward char: its light and dark about its own mean, as
    // the scan has them and no stronger, with no hue of its own, in the place of the rule's long streaks
    // (LOG_SKIN: how much of it; 0 leaves the rule). The scan's mean is 1 here, so the log's tone as a whole
    // stays where it was. The blocks, their cracks and their relief stay the rule's.
    if (uBarkOn > 0.5 && LOG_SKIN > 0.0) {
      vec3 skin = texture2D(uBarkColour, uv / BARK_MAP.x).rgb;
      bark = mix(bark, dot(skin, vec3(0.2126, 0.7152, 0.0722)) / dot(BARK_MEAN.rgb, vec3(0.2126, 0.7152, 0.0722)) - 0.5, LOG_SKIN);
    }
    // Char is black, not brown: the log's own colour gives up this share of its hue and keeps its light
    // (LOG_GREY). What warmth the log shows then is the fire's and the coals' on it, not its own.
    albedo = mix(albedo, vec3(dot(albedo, vec3(0.2126, 0.7152, 0.0722))), LOG_GREY);
    crack *= 2.0 * vnoise(uv * LOG_BLOCKS.z + 17.0);
    float under = 1.0 - smoothstep(uLogLook.z, uLogLook.w, n.y);
    float beside = 0.0;
    for (int i = 0; i < 3; i++) beside = max(beside, uFlameFeet[i].z * (1.0 - smoothstep(uLogLit.y, uLogLit.z, length(p.xz - uFlameFeet[i].xy))));
    vec3 top = mix(uLogLit.x, uChar.y, beside) * uLogTint;
    albedo *= (0.5 + bark) * mix(vec3(1.0), top, smoothstep(uLogLook.x, uLogLook.y, n.y) * uLogTop) * (1.0 - uChar.z * crack);
    glow = uEmber * (smoothstep(0.55, 0.85, fbm(uv * 16.0 + uTime * 0.05)) + uChar.w * crack) * uCoals * under;
    // A face that looks out of the mouth has the coals before and under it: it takes their light as lit bark
    // with its cracks, by how squarely it looks out and down at the bed (LOG_BARK: the share of the coals' level
    // a face square to the bed takes; a constant of the text). The wood does not glow there: it is the bed's
    // light on the bark, so it stands at the coals' own level and falls to nothing where a face turns up or back.
    glow += mix(uEmber, vec3(dot(uEmber, vec3(0.2126, 0.7152, 0.0722))), LOG_PALE) * LOG_BARK * uCoals * (0.5 + bark) * (1.0 - uChar.z * crack) * max(n.z - n.y, 0.0) * 0.7071;
    // A sawn end: its two caps say so by their own measure (vUv: across and up from the log's middle line in
    // radii, with 10 added across; a place on the bark holds 0). The end is pale wood with its rings about the
    // middle, charred black from the bark inward by an uneven edge, and it does not glow (LOG_END: the wood's
    // colour; LOG_END_LOOK: the rings across a radius, how deep a ring's tone goes, and from which share of
    // the radius the char begins and where it is whole).
    if (vUv.x > 5.0) {
      vec2 e = vec2(vUv.x - 10.0, vUv.y);
      float r = length(e);
      float ringOf = 0.5 + 0.5 * cos(6.2832 * (r * LOG_END_LOOK.x + 0.6 * fbm(e * 3.0 + 11.0)));
      float ringFine = 1.0 - smoothstep(0.25, 0.5, fwidth(r) * LOG_END_LOOK.x);
      float charred = smoothstep(LOG_END_LOOK.z, LOG_END_LOOK.w, r + 0.6 * (fbm(e * 3.0 + 7.0) - 0.5));
      // It has dried in checks that run out from its middle, as the heap's ends have (LOG_END_CHECKS: a lane's
      // angle, radians, the share of the lanes that hold a check, and a check's half breadth at the middle, radii).
      float aboutEnd = atan(e.y, e.x) / LOG_END_CHECKS.x;
      float laneEnd = floor(aboutEnd);
      float reachEnd = 0.4 + 0.6 * h21(vec2(laneEnd, 3.0));
      float checkEnd = step(h21(vec2(laneEnd, 11.0)), LOG_END_CHECKS.y) * (1.0 - smoothstep(0.0, LOG_END_CHECKS.z * max(1.0 - r / reachEnd, 0.0) + 0.0001, abs(fract(aboutEnd) - 0.5) * LOG_END_CHECKS.x * r));
      albedo = mix(LOG_END * (1.0 - LOG_END_LOOK.y * mix(0.5, ringOf, ringFine)) * (0.8 + 0.4 * fbm(e * 9.0 + 2.0)) * (1.0 - 0.8 * checkEnd), albedo, charred);
      glow *= charred;
      bump = 0.0;
    }
  } else if (uKind == 17) {
    // The ember bed: ash, and coals that glow through it where the noise runs high. They pulse, each coal in its
    // own time, by two beats (uPulse: how deep a coal sinks at its lowest, as a share of its glow, and the slow
    // beat's turns in a second).
    // The bed is lumps: each cell of the stones' rule is one coal with a dark rim, its own level and its own beat
    // (uLump: the char's tone as a share of the bed's colour, the rim's breadth as a share of a cell, and the
    // levels between which a coal begins to glow and glows whole). A coal's level is its own number and, for a
    // lesser share, a slow noise, so the bright ones gather in drifts.
    // On the heap's top a lump is laid by the floor's plan alone, and is uBed.z times as long from back to front as
    // it is wide: the eye looks along the bed, low, and a square lump would read as a dash. On the bed's upright
    // edges the plan is sheared by the height so a lump does not run down the edge as a stripe.
    vec2 plan = n.y > 0.3 ? p.xz : p.xz + p.y * vec2(0.37, 0.61);
    vec3 lump = stones(plan * vec2(uBed.x, uBed.x / uBed.z));
    float coal = 0.6 * lump.y + 0.4 * fbm(p.xz * uBed.x * 0.15);
    // Before the mouth's line the bed thins to single coals on the slab: uSpill holds where the thinning begins
    // (a hand before that line) and the bed's end.
    if (p.z > uSpill.x && coal < 0.3 + 0.45 * smoothstep(uSpill.x, uSpill.y, p.z)) discard;
    float body = smoothstep(0.0, uLump.y, lump.x);
    albedo *= uLump.x * (0.6 + 0.8 * coal);
    // A cooler coal is redder: at the foot of its glow it keeps uBed.w of the ember's green and blue, whole of them when hot.
    // A coal's level for its glow is drawn more from a slow noise and less from its own number: a lump is about
    // a dot at the first view, and by its own number each dot differed from the next. The slow noise is read
    // through the bed's space, pressed flat, so the bright coals lie in layers across the heap's upright faces
    // and do not run down them (COAL_DRIFT: the slow noise's share of the level, how far it is spread about its
    // middle, its turns to the metre along the floor, and how many times closer they lie upward; a constant of
    // the text). The thinning and the beat keep the coal's own level.
    float level = mix(lump.y, clamp(0.5 + (fbm3(vec3(p.x, p.y * COAL_DRIFT.w, p.z) * COAL_DRIFT.z) - 0.5) * COAL_DRIFT.y, 0.0, 1.0), COAL_DRIFT.x);
    float heat = smoothstep(uLump.z, uLump.w, level);
    glow = uEmber * vec3(1.0, mix(uBed.w, 1.0, heat), mix(uBed.w, 1.0, heat)) * uBed.y * body * heat * (1.0 + smoothstep(0.6, 0.8, level)) * (1.0 - uPulse.x * (0.5 - 0.5 * (0.6 * sin(6.2832 * uPulse.y * uTime + coal * 12.0) + 0.4 * sin(6.2832 * uPulse.y * 2.3 * uTime + coal * 31.0 + 1.7)))) * uCoals;
  } else if (uKind == 11) {
    // A book: its own colour, and gilt bands across its spine.
    albedo = vTint * (0.75 + 0.5 * fbm(uv * 30.0));
    // uGilt: a band every so many metres, so broad, laid over by so much, on so large a share of the books.
    float gilded = step(fract(vTint.r * 91.7 + vTint.g * 53.3), uGilt.w);
    // The spine itself, read in the book's own two measures (vUv: 1 and how far across the spine, how far up
    // it; a knob, which shares the material, carries none). A lying book and the shelf's frame: their measure up
    // stands under 0 (a lying book's less 2, the frame's at -3).
    float across = 2.0 * (vUv.x - 1.0) - 1.0, up = vUv.y < -0.5 ? vUv.y + 2.0 : vUv.y;
    float k1 = fract(vTint.g * 71.3 + vTint.b * 113.1), k2 = fract(vTint.b * 157.9 + vTint.r * 31.7);
    float leather = step(k1, uSpine.y);
    // The drawn sheet (SPINE_SHEET: spines across it, rows up it, the margin about a spine as a share of its
    // cell's breadth and height): the lower row holds the leather bindings, the upper the cloth ones, and each
    // book takes one spine of its row by its own colour. It is read before the branch, so every point has it.
    float cell = min(floor(fract(k1 * 7.31 + k2 * 3.17 + 0.37) * SPINE_SHEET.x), SPINE_SHEET.x - 1.0);
    vec3 drawn = texture2D(uSpinesForm, vec2((cell + SPINE_SHEET.z + (1.0 - 2.0 * SPINE_SHEET.z) * clamp(0.5 + 0.5 * across, 0.0, 1.0)) / SPINE_SHEET.x, ((1.0 - leather) + SPINE_SHEET.w + (1.0 - 2.0 * SPINE_SHEET.w) * clamp(up, 0.0, 1.0)) / SPINE_SHEET.y)).rgb;
    bool sheet = uSpinesOn > 0.5;
    // A lying book and the shelf's frame carry no gilt band; a spine from the sheet carries the sheet's own gilt.
    if (an.z > 0.6 && vUv.y > -0.5) {
      if (!(sheet && vUv.x > 0.5)) albedo = mix(albedo, uGiltCol, uGilt.z * gilded * step(1.0 - uGilt.y / uGilt.x, fract(p.y / uGilt.x + vTint.r * 37.0)));
    }
    gloss = 0.06; power = 20.0;
    // By rule, where the sheet has not come: a leather binding has raised bands, each lit on its upper side and
    // shaded on its lower, and a rounded back that darkens to its two edges; a cloth one is flat and plain. Some
    // carry a title panel: a dark or a red leather label between two gilt rules, or a paper one on cloth, with
    // the lettering as one faint band (uSpine: the tone at a rounded back's edge, the share of leather bindings,
    // a band's breadth as a share of the book's height, the share of books with a panel; uSpineBand: a band's
    // light and its shade; uSpinePanel: the panel's foot and top up the spine, its inset from each edge, how far
    // it covers the binding; uSpineMark: a rule's breadth, the lettering's strength).
    if (an.z > 0.6 && vUv.x > 0.5 && vUv.y > -2.5) {
      vec3 label = leather > 0.5 ? (k2 < 0.5 ? uSpineLabel[0] : uSpineLabel[1]) : uSpineLabel[2];
      if (sheet) {
        // From the sheet: the label over the binding as far as the rule's panel covered it, then the tone over
        // both (a band's light and shade, a crack, ink, a rubbed joint or head), then the gilt over all (SPINE_GILT:
        // its colour and how far it covers).
        albedo = mix(albedo, label, uSpinePanel.w * drawn.b) * (2.0 * drawn.r);
        albedo = mix(albedo, SPINE_GILT.rgb, SPINE_GILT.w * drawn.g);
      } else {
        float parts = 5.0 + step(0.5, k2), f = up * parts, near = fract(f + 0.5) - 0.5;
        float band = leather * step(0.5, f) * step(f, parts - 0.5) * (1.0 - smoothstep(0.5 * uSpine.z * parts, uSpine.z * parts, abs(near)));
        albedo *= 1.0 + band * (near > 0.0 ? uSpineBand.x : -uSpineBand.y);
        if (fract(k1 * 7.31 + k2 * 3.17) < uSpine.w && abs(across) < 1.0 - 2.0 * uSpinePanel.z && up > uSpinePanel.x && up < uSpinePanel.y) {
          albedo = mix(albedo, label, uSpinePanel.w);
          float edge = min(up - uSpinePanel.x, uSpinePanel.y - up), mid = abs(up - 0.5 * (uSpinePanel.x + uSpinePanel.y)) / (uSpinePanel.y - uSpinePanel.x);
          float letters = uSpineMark.y * step(mid, 0.2);
          if (leather > 0.5) albedo = mix(albedo, uGiltCol, max(uGilt.z * step(edge, uSpineMark.x), letters));
          else albedo *= 1.0 - letters;
        }
      }
      albedo *= mix(mix(uSpine.x, 1.0, 1.0 - 0.5 * leather), 1.0, sqrt(max(1.0 - across * across, 0.0)));
      // A spine's gleam is its binding's: cloth gives none back, old leather a little and tightly. One wide gloss
      // on all laid every light's gleam over the fronts as a pale veil, and a red read pink (uSpineGloss: cloth's
      // gloss, leather's, and leather's power).
      gloss = mix(uSpineGloss.x, uSpineGloss.y, leather); power = uSpineGloss.z;
    }
  } else if (uKind == 15) {
    // Fir sprigs: dark needles with paler tips.
    albedo *= 0.5 + 1.1 * fbm(uv * vec2(60.0, 14.0));
  } else if (uKind == 12) {
    // Linen: a coarse weave. Its folds are in its shape.
    albedo *= 0.86 + 0.28 * fbm(p.zy * vec2(70.0, 26.0) + p.x * 31.0);
  } else if (uKind == 16) {
    // A knitted throw, a stand-in for cable knit, read in the cloth's own two measures so it follows the cloth
    // where it bends: vUv.x is how many cables across from the border's inner edge, vUv.y how many metres up
    // from the hem (uKnit: how many cables, the hem's height, the length of one whole twist, the length of a
    // stitch; uKnitStrand: how far a strand swings from the cable's middle and how thick it is, in cables, how
    // much lower the strand behind lies, and how dark the wool is between two stitches; uKnitLook: ribs to a
    // cable, the tone at the furrow's bottom, the tone gained at a strand's top, the relief in metres).
    vec2 knit = knitForm(vUv);
    // The stitches are drawn in the wool's tone and not in the relief: small chevrons along a strand. One too
    // small for the lens to hold (under two picture points) is left out and comes in as the lens nears.
    float fine = clamp(0.5 * uKnit.w / max(fwidth(vUv.y), 0.00001) - 1.0, 0.0, 1.0);
    float stitch = 0.5 - 0.5 * cos(6.2832 * (vUv.y / uKnit.w + 1.2 * abs(knit.y)));
    float inBody = step(0.0, vUv.x) * step(vUv.x, uKnit.x) * step(uKnit.y, vUv.y);
    albedo *= (uKnitLook.y + uKnitLook.z * knit.x) * (1.0 - uKnitStrand.w * fine * inBody * stitch);
    // The wool's fuzz and a stitch's furrow (armchair.knit.finer; KNIT_FINER is a constant of the text: the fuzz's
    // cells to the metre and how deep, and how deep the furrow, both 0 when off). The fuzz is read in the room's
    // own places: the cloth lies still. The furrow is the dark between two stitches drawn narrow, less 0.27, its
    // mean where the stitch's older dark lies under it, and comes in as a stitch grows from four picture points
    // long to six. Both move the tone about its mean.
    if (KNIT_FINER.y + KNIT_FINER.z > 0.0) {
      float held = smoothstep(4.0, 6.0, uKnit.w / max(length(vec2(dFdx(vUv.y), dFdy(vUv.y))), 0.00001));
      albedo *= (1.0 + KNIT_FINER.y * finerCell(p, KNIT_FINER.x)) * (1.0 - KNIT_FINER.z * held * inBody * (stitch * stitch * stitch - 0.27));
    }
    // The knit's slant is worked out from its own rule: the form a small step to each side across and along the
    // cloth. The card's differences between neighbour picture points are one value for each square of four, and a
    // slant made of them stood in squares where a point of light fell on the cloth (with the lamps out). Only
    // the cloth's own lie, which is smooth, is still taken from them.
    vec2 step2 = vec2(0.02, 0.02 * uKnit.z);
    float across = (knitForm(vUv + vec2(step2.x, 0.0)).x - knitForm(vUv - vec2(step2.x, 0.0)).x) / (2.0 * step2.x);
    float up = (knitForm(vUv + vec2(0.0, step2.y)).x - knitForm(vUv - vec2(0.0, step2.y)).x) / (2.0 * step2.y);
    vec3 dx = dFdx(vP), dy = dFdy(vP);
    vec2 ux = dFdx(vUv), uy = dFdy(vUv);
    float hx = across * ux.x + up * ux.y, hy = across * uy.x + up * uy.y;
    vec3 r1 = cross(dy, n), r2 = cross(n, dx);
    float det = dot(dx, r1);
    n = normalize(abs(det) * n - uKnitLook.w * sign(det) * (hx * r1 + hy * r2));
  } else if (uKind == 18) {
    // The far wall's joinery and pictures, one mesh in its own colours. A corner whose colour stands over 1.5 is
    // the window's pane: the night outside, 2 added to its colour, drawn at the window's own level and not lit.
    if (vTint.r > 1.5) { gl_FragColor = vec4((vTint - 2.0) * uWindow, 1.0); return; }
    albedo = vTint;
  }
  if (bump > 0.0) {
    vec3 dx = dFdx(vP), dy = dFdy(vP);
    float hx = dFdx(height), hy = dFdy(height);
    vec3 r1 = cross(dy, n), r2 = cross(n, dx);
    float det = dot(dx, r1);
    n = normalize(abs(det) * n - bump * sign(det) * (hx * r1 + hy * r2));
  }
  // The shade of a corner, where two surfaces of the shell meet, and of the tree on the floor round its foot.
  float shade = 1.0;
  if (uKind == 0 || uKind == 1 || uKind == 8) {
    float d = an.y > 0.6 ? min(min(p.x, uRoom.x - p.x), p.z)
      : (an.z > 0.6 ? min(min(p.x, uRoom.x - p.x), min(p.y, uRoom.y - p.y)) : min(p.z, min(p.y, uRoom.y - p.y)));
    shade = mix(1.0 - uCorner.x, 1.0, smoothstep(0.0, uCorner.y, max(d, 0.0)));
  }
  if (uKind == 1 || uKind == 7) shade *= 1.0 - uUnder.x * exp(-dot(vP.xz, vP.xz) / (uUnder.y * uUnder.y));

  vec3 v = normalize(uTurnBack * cameraPosition + uOff - p);
  vec3 lit = vec3(0.0), spec = vec3(0.0);
  // Layer 1, the lamps.
  vec3 a = vec3(0.0), s = vec3(0.0);
  // The plaster and the ceiling lie whole on the baked sheets and have no gloss. Once the sheets have come, what
  // the five rule lights give them is thrown away below (their light is the sheets', their gleam nothing), so
  // they do not run the five. Until the sheets come they run them as every kind does.
  bool ruled = !(uBaked > 0.5 && (uKind == 0 || uKind == 8));
  // The mantel's beam reads the room's far lights, the lamps' two points, the window's one and the tree's one,
  // as from near its own middle and not place by place along its length (BEAM_EVEN, a constant of the text: how
  // far toward the middle, 0 place by place and 1 all from the middle, and where the middle stands along the
  // room). A point at one end of a long beam lights that end many times over the other; the approved room's
  // beam lies level from end to end. Their gleam on the wood is read the same way, with the line to the eye
  // taken from the same place, or the gleam alone would rise along the beam. The candles and the fire are near
  // lights and stay place by place: their pools belong on the wood. At 0 both are the place's own, to the byte.
  vec3 pFar = p, vFar = v;
  if (uKind == 20) { pFar.x = mix(p.x, BEAM_EVEN.y, BEAM_EVEN.x); vFar = normalize(uTurnBack * cameraPosition + uOff - pFar); }
  if (ruled) {
    shine(uLampAt[0], uLampCol[0], 0.3, pFar, n, vFar, gloss, power, a, s);
    shine(uLampAt[1], uLampCol[1], 0.3, pFar, n, vFar, gloss, power, a, s);
  }
  // The firebox stands in its own shadow: of the room's other light it takes a share only.
  float inRoom = (uKind == 3 || uKind == 17) ? uBrickRoom : 1.0;
  lit += (a + mix(uDown, uUp, n.y * 0.5 + 0.5)) * uLamps * inRoom; spec += s * uLamps * inRoom;
  // The wax of a candle takes the lamps' light by a share of its own (the second of WAX_TAKES). Here the light is
  // the lamps' alone. The approved room's stick is the colour of its own flame come through the wax and not the
  // cream a lamp makes of it; what the lamps do not give it, the glow's floor does, below, in every state.
  if (uKind == 21) lit *= WAX_TAKES.y;
  // Layer 2, the fire: it shines out of the firebox's mouth, and wavers.
  a = vec3(0.0); s = vec3(0.0);
  float waver = 1.0 + uWaver.x * (0.6 * sin(6.2832 * uWaver.y * uTime) + 0.4 * sin(6.2832 * uWaver.y * 2.3 * uTime + 1.7));
  float mouth = (uKind == 3 || uKind == 10 || uKind == 17) ? 1.0 : smoothstep(-0.9, 0.2, normalize(p - uFireAt).z);
  // The fire burns behind the stone's face and shines into the room through the mouth alone. A place outside the
  // firebox takes its light only where the line from the place to the fire passes the plane of the stone's face
  // under the mouth's top (uMouthTop: the plane, the top's height, how soft the top's edge is, metres). A place
  // at the plane or behind it is judged by its own height.
  if (!(uKind == 3 || uKind == 10 || uKind == 17)) {
    float share = clamp((uMouthTop.x - uFireAt.z) / max(p.z - uFireAt.z, 0.0001), 0.0, 1.0);
    mouth *= 1.0 - smoothstep(uMouthTop.y - uMouthTop.z, uMouthTop.y + uMouthTop.z, mix(uFireAt.y, p.y, share));
  }
  // The mantel's beam takes none of the fire's own light. Its front and its top look away from the fire. Of its
  // under side the front 0.04 m and the eased edge saw the fire's one place under the mouth's top by 0.025 m,
  // and drew a bright orange line along the beam that the approved room's beam does not show.
  if (uKind == 20) mouth = 0.0;
  // On the firebrick the fire's light falls off faster with the way from it than in the room (uBrickLook.w), so
  // the brick glows most behind the flame; uBrickFire holds what the back's nearest brick takes.
  // A cheek and the back are lit by the flame's white body as it stands now, not by the one place: a line of
  // light from the tall sheet's foot up the share of its present height that is body (uCheek.y; uFlameSize is the
  // flame's size now, 1 at the evening setting). A place takes the mean of the line's light, so the brick's light
  // falls with the height over the fire, faster over a low flame, and with the way from the flame to a side.
  vec3 fireFrom = uFireAt;
  float line = 1.0;
  bool upright = uKind == 3 && (cheek > 0.5 || an.z > 0.6);
  if (upright) {
    float body = uCheek.y * uFollow.z * uFlameSize;
    fireFrom.y = clamp(p.y, uFollow.y, uFollow.y + body);
    vec3 nearest = fireFrom - p;
    vec2 away = uFireAt.xz - p.xz;
    float level = sqrt(dot(away, away) + uBrickLook.w);
    line = (atan((p.y - uFollow.y) / level) - atan((p.y - uFollow.y - body) / level)) / (level * body) * (dot(nearest, nearest) + uBrickLook.w);
  }
  if (upright) shine(fireFrom, uFireCol, uBrickLook.w, p, n, v, gloss, power, a, s);
  else if (ruled) shine(uFireAt, uFireCol, uKind == 3 ? uBrickLook.w : 0.25, p, n, v, gloss, power, a, s);
  if (uKind == 3) a *= uBrickFire * uBrickHold * line;
  // The brick's light is the white body's: the fire's colour with a share of the body's core colour (uBrickBody:
  // green's and blue's gain by it, then how much more of the light a cheek takes).
  if (uKind == 3) a *= vec3(1.0, uBrickBody.xy) * mix(1.0, uBrickBody.z, cheek);
  // The brick's glow follows the flame: it reads the tall sheet's own noise at the flame's middle, by the same
  // clock, so where the flame is wide at a height the brick at that height takes more of its light and where it
  // is thin, less; the light climbs the brick as the flame climbs (uFollow: how much, the sheet's foot, its height).
  if (uKind == 3) a *= 1.0 + uFollow.x * 2.0 * (fbm(vec2(0.0, (p.y - uFollow.y) / uFollow.z * 2.2 - uTime * 1.6)) - 0.5);
  if (uKind == 17) a *= uBrickFire;
  // Of the fire's broad gleam the boards keep a share (FLOOR_POOL, a constant of the text; 1 where the mirror is
  // not drawn): the approved boards give the fire back as a narrow streak with dark boards beside it, which the
  // mirror's fire body carries, not as one wide pool.
  lit += (a * mouth + uFireBounce) * uFire * waver; spec += s * (uKind == 1 ? FLOOR_POOL.x : 1.0) * mouth * uFire * waver;
  // Layer 3, the window: the night shines in.
  a = vec3(0.0); s = vec3(0.0);
  if (ruled) shine(uWinAt, uWinCol, 0.2, pFar, n, vFar, gloss, power, a, s);
  float inward = smoothstep(0.0, 0.5, dot(normalize(pFar - uWinAt), uWinIn));
  // The chair's back and arms stand between the window and its lap: by place, the hide under the arms' tops takes
  // a share only of the window's gleam (uHideLap: the share, up to which height, and from which height all). The
  // arms' tops and the back's top lie open to the window and take it whole.
  float lap = uKind == 6 ? mix(uHideLap.x, 1.0, smoothstep(uHideLap.y, uHideLap.z, p.y)) : (uKind == 1 ? uGleamOfWindow : 1.0);
  // The armchair stands between the window and the boards before it. The baked light has the chair's shade; the
  // boards' gleam is by rule and knows the window as one point, so it takes that point's gleam only where the
  // line from the place to the point clears the chair's own box, as the fire's light is held to the mouth. The
  // box is the chair's own, turned as the chair is (uChairAt: its middle in the room, half its depth, half its
  // width; uChairTall: its foot's height, its arms' top, and over how many metres of the way through the box
  // the gleam goes out, so the shade's edge is soft).
  if (uKind == 1 && uChairAt.z > 0.0) {
    vec2 perp = vec2(-uHideWay.y, uHideWay.x);
    vec2 o = p.xz - uChairAt.xy, q = uWinAt.xz - uChairAt.xy;
    vec3 from = vec3(dot(o, uHideWay), p.y, dot(o, perp));
    vec3 way = vec3(dot(q, uHideWay), uWinAt.y, dot(q, perp)) - from;
    way += step(abs(way), vec3(0.0001)) * 0.0001;
    vec3 lo = vec3(-uChairAt.z, uChairTall.x, -uChairAt.w), hi = vec3(uChairAt.z, uChairTall.y, uChairAt.w);
    vec3 t0 = (lo - from) / way, t1 = (hi - from) / way;
    vec3 near = min(t0, t1), far = max(t0, t1);
    float through = min(min(far.x, far.y), min(far.z, 1.0)) - max(max(near.x, near.y), max(near.z, 0.0));
    lap *= 1.0 - smoothstep(0.0, uChairTall.z, through * length(way));
  }
  lit += (a * inward + uWinBounce) * uWindow * inRoom; spec += s * inward * uWindow * inRoom * lap;
  // The wax takes the window's point round the stick (waxRound).
  if (uKind == 21) lit += waxRound(uWinAt, uWinCol, 0.2, p, n) * inward * uWindow * inRoom;
  // Layer 4, the tree's glow.
  a = vec3(0.0); s = vec3(0.0);
  if (ruled) shine(uTreeAt, uTreeCol, 0.5, pFar, n, vFar, gloss, power, a, s);
  // And its glow that has bounced round the room, as the lamps, the fire and the window have theirs: the share the
  // bake holds on a face turned from the tree, weighed as the tree's sheet is.
  // The boards take a share only of the tree's gleam (uGleamOfTree): the rule knows the tree as one point, and one
  // point in a soft polish is one wide pale pool, where the real tree is many small lights mirrored as thin streaks.
  vec3 treeGleam = s * uTree * inRoom * (uKind == 1 ? uGleamOfTree : (uKind == 6 ? uHideLook.z : 1.0));
  // The right case stands beside the tree, and the rule, which knows the tree as one point, gave its shelves
  // little of the tree's light: with the lamps out they fell to a half where the approved room's do not fall.
  // Its books and its paint take the tree's light, the point's and the bounce's, by a share (uCaseRight.w); the
  // gleam is not shared. A rule and not the bake's truth: at the next bake the case's own front goes on the
  // sheet and this goes. It is the tree's light, so it follows the strand and falls away with it.
  float besideTree = (uKind == 4 || uKind == 11) && p.x > uCaseRight.x && p.x < uCaseRight.y && p.z < uCaseRight.z ? uCaseRight.w : 1.0;
  // The mantel's beam takes the tree's light by a share of its own, in the same factor (TREE_ON_MANTEL, the
  // settings' layers.tree.onMantel, a constant of the text): its face looks into the room, the one point stands
  // well to its right, and the rule gave the face less of the tree than the approved room's beam shows.
  if (uKind == 20) besideTree = TREE_ON_MANTEL;
  lit += (a * uTreeOnThings * uTreeSeen + uTreeCol * uTreeBounce * gain.y) * uTree * inRoom * besideTree; spec += treeGleam;
  // And the tree's point likewise: with the lamps out and the candles out it is the tree that lights a stick.
  if (uKind == 21) lit += waxRound(uTreeAt, uTreeCol, 0.5, p, n) * uTreeOnThings * uTreeSeen * uTree * inRoom;
  // The boards' mirror (surfaces.floorMirror; FLOOR_MIRROR, FLOOR_LIE, FLOOR_POOL, FLOOR_BODIES and FLOOR_LIGHTS are constants
  // set where the material is made). Beside the broad pool above, a polished board gives back what stands along
  // the mirrored line of sight: the tree's lit body, from its foot to its top on the trunk's line and widest at
  // the foot, and the fire's glow in the mouth. The polish is soft, so a body's edge is soft by the way to it
  // (FLOOR_MIRROR.z), and a board gives back more the more aslant it is seen (FLOOR_MIRROR.w seen straight on).
  // The tree is many small lights and a soft polish draws each out along the line of sight, so its body is given
  // back as thin streaks toward the eye and a faint wash between them (FLOOR_LIGHTS: a streak's room across the
  // tree in metres, its width as a share of that, how far up and down the tree one light is drawn out, and the
  // wash's share). A streak thinner than a pixel is drawn a pixel wide and as much fainter. Each length of a
  // board lies a little its own way across (FLOOR_LIE.x), so the mirrored body breaks from board to board; its
  // own polish (FLOOR_LIE.y) is set on its gloss where the board is drawn. No second drawing of the room.
  if (uKind == 1 && FLOOR_MIRROR.x + FLOOR_MIRROR.y > 0.0) {
    vec3 lie = normalize(vec3(boardFace.x + FLOOR_LIE.x * (2.0 * boardOwn.x - 1.0), boardFace.y, boardFace.z));
    vec3 back = reflect(-v, lie);
    float gives = (FLOOR_MIRROR.w + (1.0 - FLOOR_MIRROR.w) * pow(1.0 - clamp(dot(v, lie), 0.0, 1.0), 5.0)) * (1.0 + FLOOR_LIE.y * (2.0 * boardOwn.y - 1.0)) * step(0.0, back.y);
    float level = max(dot(back.xz, back.xz), 0.0001);
    float toTree = max(dot(uTreeAt.xz - p.xz, back.xz) / level, 0.0);
    vec3 atTree = p + back * toTree;
    float wideThere = FLOOR_BODIES.z * clamp((FLOOR_BODIES.y - atTree.y) / (FLOOR_BODIES.y - FLOOR_BODIES.x), 0.0, 1.0);
    float pastTree = max(length(atTree.xz - uTreeAt.xz) - wideThere, max(FLOOR_BODIES.x - atTree.y, atTree.y - FLOOR_BODIES.y));
    float softTree = FLOOR_MIRROR.z * max(toTree, 0.3);
    float column = dot(atTree.xz - uTreeAt.xz, vec2(-back.z, back.x)) * inversesqrt(level) / FLOOR_LIGHTS.x;
    float thin = max(FLOOR_LIGHTS.y, fwidth(column));
    float streaks = 0.0;
    for (int k = 0; k < 2; k++) {
      vec2 own = h22(vec2(floor(column), 31.0 + 26.0 * float(k)));
      float across = (fract(column) - 0.5 - 0.3 * (own.x - 0.5)) / thin;
      float up = (atTree.y - mix(FLOOR_BODIES.x, FLOOR_BODIES.y, own.y)) / FLOOR_LIGHTS.z;
      streaks += exp(-across * across - up * up) * FLOOR_LIGHTS.y / thin;
    }
    // A streak falls to nothing inside its own column, so no hard line stands where one column ends.
    streaks *= smoothstep(0.0, 0.15, min(fract(column), 1.0 - fract(column)));
    // The tree's glints take the board's own tone (FLOOR_LIE.z: the share), as a varnish over wood gives light
    // back warm, and each fades out before the board's seam or end (FLOOR_EDGE: over so many metres of the board,
    // and over no less than so many pixels of the picture), so the cut from board to board is no hard line. The
    // fade is told on the board and not in pixels: an edge a pixel wide is another edge in a larger picture.
    vec3 warm = mix(vec3(1.0), albedo / max(max(albedo.r, albedo.g), max(albedo.b, 0.001)), FLOOR_LIE.z);
    float inBoard = smoothstep(0.0, 1.0, min(boardIn.y / FLOOR_EDGE.x, boardIn.x / FLOOR_EDGE.y));
    spec += uTreeCol * warm * (FLOOR_MIRROR.x * gives * inBoard * (1.0 - smoothstep(-softTree, softTree, pastTree)) * (FLOOR_LIGHTS.w + streaks) * uTree);
    // The fire's body stands upright over the fire's place, FLOOR_BODIES.w wide to each side and FLOOR_POOL.y
    // tall to each side of it (a flame is tall, and a soft polish draws a light out along the line of sight):
    // where the mirrored line of sight crosses the upright sheet through the fire that faces it, how far it
    // passes the body.
    float toFire = max(dot(uFireAt.xz - p.xz, back.xz) / level, 0.0);
    vec3 atFire = p + back * toFire - uFireAt;
    float pastFire = length(vec2(length(atFire.xz), atFire.y * FLOOR_BODIES.w / FLOOR_POOL.y)) - FLOOR_BODIES.w;
    float softFire = FLOOR_MIRROR.z * max(toFire, 0.3);
    spec += uFireCol * (FLOOR_MIRROR.y * gives * (1.0 - smoothstep(-softFire, softFire, pastFire)) * mouth * uFire * waver);
    // The window wall is the third body (surfaces.floorMirrorWall; FLOOR_WALL: its share, the skirting's top, the
    // plan's clearance round the trunk and where the wall starts past the case in its corner;
    // FLOOR_WALL_PAINT: the plaster's own colour; constants of the text): its pale plaster between the skirting's
    // top and the underside of the sill's board. Where the mirrored line of sight meets that wall the boards give
    // back the wall's own light at that place: its baked light read off the sheets there, the lamps' light come
    // round as the plaster takes it, the tree's share and the board's shade under the sill, as the wall itself is
    // drawn. The skirting is dark and gives nothing, so the boards at the wall's foot stay dark; the armchair hides
    // the wall from the boards before it and under it (its box closed to the floor: no wall is seen under a
    // chair), and the tree with its base and gifts from the boards past it; the wall starts at the front of the
    // case that stands in its corner (FLOOR_WALL.w); the glass over the sill is not given back.
    if (uBaked > 0.5 && FLOOR_WALL.x > 0.0 && back.x > 0.0001) {
      float toWall = (uRoom.x - p.x) / back.x;
      vec3 atWall = p + back * toWall;
      float softWall = FLOOR_MIRROR.z * max(toWall, 0.3);
      float pastWall = max(max(FLOOR_WALL.y - atWall.y, atWall.y - UNDER_SILL.z), max(FLOOR_WALL.w - atWall.z, atWall.z - uRegSize[4].x));
      float wallUp = clamp(atWall.y, FLOOR_WALL.y, max(UNDER_SILL.z, FLOOR_WALL.y));
      vec3 dWall = vec3(uRoom.x, wallUp, atWall.z) - uRegAt[4];
      vec2 stWall = (uRegSheet[4] + clamp(vec2(dot(dWall, uRegU[4]), dot(dWall, uRegV[4])), vec2(0.0), uRegSize[4])) / uSheetSide;
      vec3 wF = texture2D(uSheetFire, stWall).rgb, wT = texture2D(uSheetTree, stWall).rgb, wL = texture2D(uSheetLamps, stWall).rgb, wW = texture2D(uSheetWindow, stWall).rgb;
      float underWall = smoothstep(UNDER_SILL.x - UNDER_SHADE.w, UNDER_SILL.x, atWall.z) * (1.0 - smoothstep(UNDER_SILL.y, UNDER_SILL.y + UNDER_SHADE.w, atWall.z));
      float cornerWall = mix(1.0 - uCorner.x, 1.0, smoothstep(0.0, uCorner.y, max(min(atWall.z, uRoom.y - wallUp), 0.0)));
      float reachWall = mix(uFireReach.z, 1.0, 1.0 - smoothstep(uFireReach.x, uFireReach.y, length(vec3(uRoom.x, wallUp, atWall.z) - uFireAt)));
      vec3 wall = wF * wF * uSheetRange.x * gain.x * uSheetFireCol * uFire * waver * reachWall
        + wT * wT * mix(1.0, UNDER_SHADE.z, underWall) * uSheetRange.y * gain.y * uTreeCol * uTree
        + wL * wL * uSheetRange.z * gain.z * uSheetLampTint * uLamps
        + wW * wW * uSheetRange.w * gain.w * (uWinCol / max(uWinCol.b, 0.001)) * uWindow
        + uLampFillTint * uLamps * uFillPlaster.x * mix(uFillPlaster.y, 1.0, clamp(wallUp / uRoom.y, 0.0, 1.0)) * mix(1.0, cornerWall, uFillPlaster.z);
      wall *= mix(1.0, mix(1.0 - UNDER_SHADE.x, 1.0, smoothstep(0.0, UNDER_SHADE.y, UNDER_SILL.z - wallUp)), underWall);
      // A body hides a mirrored line as a body does, at once, where the window's gleam goes out softly over the
      // way through the chair: the edge here is as soft as the mirror's own (softWall), no more.
      float pastChair = uChairAt.z > 0.0 ? 1.0 - smoothstep(0.0, softWall, throughChair(p, atWall, 0.0)) : 1.0;
      // The tree, its base and its gifts stand within the plan's clearance of the trunk (FLOOR_WALL.z, metres): a
      // mirrored line that passes the trunk nearer than that on its way to the wall does not reach the wall.
      float pastTrunk = 1.0 - smoothstep(0.0, 0.3, toTree) * step(toTree, toWall) * (1.0 - smoothstep(-softTree, softTree, length(atTree.xz - uTreeAt.xz) - FLOOR_WALL.z));
      spec += wall * FLOOR_WALL_PAINT * (FLOOR_WALL.x * gives * inBoard * pastChair * pastTrunk * (1.0 - smoothstep(-softWall, softWall, pastWall)));
    }
  }
  // The floor's sheen: seen low, polished boards give back the warm room, the fire and the tree.
  spec += sheen * uSheen * pow(1.0 - clamp(v.y, 0.0, 1.0), 3.0) * (uSheenOf.x * uUp * uLamps + uSheenOf.y * uFireCol * uFire * waver + uSheenOf.z * uTreeCol * uTree);
  // The hide's sheen: seen low, a face of the hide gives back the room above and behind it, the lamps' warm
  // ceiling, the fire and the tree, each by its own state. A fold that tips from the eye shows the room and one
  // that tips to the eye shows the floor (uHideTip: from which lift of the mirrored line the room shows, to which
  // it shows whole), so the sheen breaks along the creases. uHideRoom: the lamps', the fire's and the tree's share.
  if (uKind == 6) {
    float low = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
    float room = smoothstep(uHideTip.x, uHideTip.y, reflect(-v, n).y);
    spec += low * room * (uHideRoom.x * uUp * uLamps + uHideRoom.y * uFireCol * uFire * waver + uHideRoom.z * uTreeCol * uTree);
  }

  // STOPGAP, not the lamps' light done: this light is made by rule, not baked. It stands in every state with the
  // lamps on, the tree dark or lit, until a bake holds the light it stands for. Then it is struck.
  // The lamps' light come back off the ceiling and the walls: so much on what
  // looks down (less toward the front of the room), on what stands upright (more toward the ceiling) and on what
  // looks up. It stays whole with the tree lit, as the lamps do.
  float fillUpright = uLampFill.y * (0.6 + 0.4 * clamp(p.y / uRoom.y, 0.0, 1.0));
  float fillCeiling = uLampFill.x * mix(1.0, uLampFillFront.x, smoothstep(0.0, uLampFillFront.y, p.z));
  vec3 fill = uLampFillTint * uLamps * (n.y < 0.0 ? mix(fillUpright, fillCeiling, -n.y) : mix(fillUpright, uLampFill.z, n.y));
  // The walls' fall toward the ceiling (uWallFall): one on every face that is not a wall's plaster. The baked room
  // takes it below and the far half's one level takes it too, so the two fall alike where they meet.
  float wallFall = uKind == 0 && an.y < 0.5 ? mix(uWallFall.x, 1.0, clamp((uRoom.y - p.y) / uWallFall.y, 0.0, 1.0)) : 1.0;
  int piece = uBaked > 0.5 ? pieceOf(p, n) : -1;
  if (piece >= 0) {
    vec3 d = p - uRegAt[piece];
    vec2 on = clamp(vec2(dot(d, uRegU[piece]), dot(d, uRegV[piece])), vec2(0.0), uRegSize[piece]);
    vec2 st = (uRegSheet[piece] + on) / uSheetSide;
    vec3 eF = texture2D(uSheetFire, st).rgb, eT = texture2D(uSheetTree, st).rgb, eL = texture2D(uSheetLamps, st).rgb, eW = texture2D(uSheetWindow, st).rgb;
    // The front log shades the hearth stone before it. The sheet's cells are too coarse to hold the shade under a
    // log, so it is found here: of the flame's white body, the same line of light the cheek takes, a place on the
    // stone keeps the share it sees past the log, which lies along the mouth (uLog: the middle of its axis and its
    // radius; uLogLie: half its length along the mouth and how far its axis runs back to the metre). The sheet
    // holds the root of the light, so the root of the share is taken.
    if (piece == 8) {
      float run = max(p.z - uFireAt.z, 0.001);
      float body = uCheek.y * uFollow.z * uFlameSize;
      vec2 toLog = vec2(p.z - (uLog.z - (p.x - uLog.x) * uLogLie.y), uLog.y - p.y);
      float toward = atan(toLog.y, toLog.x), spread = asin(min(uLog.w / length(toLog), 1.0));
      float logLow = toward - spread, logHigh = toward + spread;
      float hidFrom = logLow < 1.55 ? p.y + tan(max(logLow, 0.0)) * run : 1000.0;
      float hidTo = logHigh < 1.55 ? p.y + tan(logHigh) * run : 1000.0;
      float hid = (clamp(hidTo, uFollow.y, uFollow.y + body) - clamp(hidFrom, uFollow.y, uFollow.y + body)) / body;
      // Past the log's two ends the stone sees the whole flame; the edge is as soft as the log is thick.
      float crossAt = p.x + (uFireAt.x - p.x) * clamp(toLog.x / run, 0.0, 1.0);
      hid *= 1.0 - smoothstep(uLogLie.x - uLog.w, uLogLie.x + uLog.w, abs(crossAt - uLog.x));
      eF *= sqrt(1.0 - hid);
    }
    // A stone that leans toward the fire or the tree takes more of it than the flat face the sheet holds, one that leans away less.
    vec3 face = uRegFacing[piece];
    vec3 lf = normalize(uFireAt - p), lt = normalize(uTreeAt - p);
    float rakeF = mix(1.0, clamp((dot(n, lf) * 0.85 + 0.15) / max(dot(face, lf) * 0.85 + 0.15, 0.25), 0.0, 2.5), uRake);
    float rakeT = mix(1.0, clamp((dot(n, lt) * 0.85 + 0.15) / max(dot(face, lt) * 0.85 + 0.15, 0.25), 0.0, 2.5), uRake);
    float soft = mix(1.0, 0.55 + 0.45 * max(dot(n, face), 0.0), uRake);
    // On the chimney's stone the fire burns behind the face. No line runs from such a face to the fire, and what
    // the sheet holds of the fire there came round by the hearth stone and the room: it has no one way. The lean
    // to the fire's place read it as light straight from the fire and took it away, from a flat front too, which
    // should take what the sheet holds (the lean's floor, 0.25, stands over what a flat front has from 0.15 down).
    // So where the fire's place lies in the face's plane or behind it a stone takes that light by how far it lies
    // as the wall does, as the window's light, and a flat front takes it whole. From there the lean to the fire
    // comes in, with its floor at what a flat front has in its own plane (0.15), so a flat front still takes the
    // whole; from where the old floor no longer holds the lean rules alone, as it stood. STONE_FIRE_ROUND is a
    // constant of the text (the settings' baked.fireRound): 0 leaves the lean as it stood.
    float leanF = mix(1.0, clamp((dot(n, lf) * 0.85 + 0.15) / max(dot(face, lf) * 0.85 + 0.15, 0.15), 0.0, 2.5), uRake);
    if (piece >= 5 && piece <= 7) rakeF = mix(rakeF, mix(soft, leanF, clamp(dot(face, lf) * 0.85 / 0.1, 0.0, 1.0)), STONE_FIRE_ROUND);
    // The tree's baked light on the chimney's stone is of two kinds, and the bake tells them apart (it holds the
    // tree's straight light by itself too). What came straight from the tree's lights has one way and keeps the
    // lean to the tree's place. What came round the room has no one way, and a stone takes it by how far it lies
    // as the wall does, as the window's light. STONE_TREE_ROUND is a constant of the text (the settings'
    // baked.treeRoundOnStone): the share that came round on the breast's front, on the left cheek and on the
    // right, as the bake has them; 0 leaves the lean as it stood.
    if (piece >= 5 && piece <= 7) rakeT = mix(rakeT, soft, piece == 5 ? STONE_TREE_ROUND.x : (piece == 6 ? STONE_TREE_ROUND.y : STONE_TREE_ROUND.z));
    // The lamps' light on the chimney's stones by a face's own turn too, as the fire's and the tree's: each lamp
    // by its share of the light at the place. A front that lies as the wall does takes the sheet's light as it is.
    float lampsRake = soft;
    if (piece >= 5 && piece <= 7 && uLampRake > 0.0) {
      float sum = 0.0, got = 0.0;
      for (int i = 0; i < 2; i++) {
        vec3 d = uLampAt[i] - p;
        vec3 l = normalize(d);
        float w = max(dot(face, l), 0.0) * (uLampCol[i].r + uLampCol[i].g + uLampCol[i].b) / dot(d, d);
        sum += w;
        got += w * clamp((dot(n, l) * 0.85 + 0.15) / max(dot(face, l) * 0.85 + 0.15, 0.25), 0.0, 2.5);
      }
      if (sum > 0.0) lampsRake = mix(soft, got / sum, uLampRake);
    }
    // The hearth stone's front and its two ends: what lies past the slab's box (uSlab: its two ends and its front)
    // and does not look up. No point of them sees the flame past the top's own edge, so the fire's layer has share
    // 0 there, whichever way a stone's shoulder turns. The sheet holds the lamps' light for the top, which looks
    // up; a face there takes of it by its own turn to the lamp that weighs, as a stone takes the fire by its turn
    // to the fire, and by the share the settings give (uSlabFace).
    bool slabFace = piece == 8 && normalize(vN).y < 0.99 && (p.z > uSlab.z + 0.0005 || p.x < uSlab.x - 0.0005 || p.x > uSlab.y + 0.0005);
    if (slabFace) eF = vec3(0.0);
    vec3 ll = normalize(uLampAt[0] - p);
    float lampsTaken = slabFace ? uSlabFace * clamp((dot(n, ll) * 0.85 + 0.15) / max(ll.y * 0.85 + 0.15, 0.25), 0.0, 2.5) : lampsRake;
    // The fire's light is strong at the hearth and the near floor and fades with the way from the fire.
    float reach = mix(uFireReach.z, 1.0, 1.0 - smoothstep(uFireReach.x, uFireReach.y, length(p - uFireAt)));
    vec3 tT = eT * eT, tW = eW * eW, tL = eL * eL;
    // The plaster under the window's sill, between the window's sides (UNDER_SILL: from, to, the underside of the
    // sill's board; constants of the text): it keeps a share only of the tree's baked light (UNDER_SHADE.z), and
    // the board's shade is laid on its whole light below. Both fade out past the board's ends (UNDER_SHADE.w).
    float underSill = uKind == 0 && an.x > 0.6 && p.x > uRoom.x * 0.5 && p.y < UNDER_SILL.z
      ? smoothstep(UNDER_SILL.x - UNDER_SHADE.w, UNDER_SILL.x, p.z) * (1.0 - smoothstep(UNDER_SILL.y, UNDER_SILL.y + UNDER_SHADE.w, p.z)) : 0.0;
    tT *= mix(1.0, UNDER_SHADE.z, underSill);
    if (piece == 1) {
      // The ceiling: the tree's light on it is spread, less at its strongest right above the tree's top and more
      // away from it, and of the night's blue through the window it keeps a share.
      float most = max(max(tT.r, tT.g), max(tT.b, 0.00001));
      tT *= uPlaceKeeps.x * uCeilingTakes.x * pow(most / uCeilingTakes.y, uCeilingTakes.z - 1.0);
      tW *= uCeilingTakes.w;
      // And the lamps' pool right over the first lamp: over a level of the sheet (CEILING_LAMPS.x, a constant of
      // the text, by the strongest colour so the hue stays) the light climbs ever more slowly toward that level
      // and CEILING_LAMPS.y more and never passes it. Under the level nothing is done to it.
      float mostLamps = max(max(tL.r, tL.g), tL.b), past = mostLamps - CEILING_LAMPS.x;
      if (past > 0.0) tL *= (CEILING_LAMPS.x + CEILING_LAMPS.y * past / (CEILING_LAMPS.y + past)) / mostLamps;
    }
    // Beside lamps that are on the chimney's stone keeps a share only of the tree's baked light (the settings say
    // why). The tree's gleam on it is drawn by rule and takes the tree's one share beside lamps, whatever the
    // place's number.
    if (piece >= 5 && piece <= 7) { tT *= uPlaceKeeps.y; spec -= treeGleam * (1.0 - uTreeSeen); }
    // Of the lamps' whole light, the sheet's and the fill by rule alike, the same stone and its mortar keep one
    // share at every setting (the settings say why).
    // On the chimney's stone over the mantel's top the fill's term in height does not rise with the room's: it
    // falls straight from what it is at the mantel's top to uFillOver.x at the ceiling, and on the breast's front
    // it leans across, from uFillOver.y of itself at the breast's left edge to uFillOver.z at its right. Under the
    // mantel's top nothing moves, and with the lamps out the fill is nothing, so that state is as it was.
    float mantelTop = uBeam.x + 0.5 * uBeam.y;
    if (piece >= 5 && piece <= 7 && p.y > mantelTop) {
      float term = mix(0.6 + 0.4 * mantelTop / uRoom.y, uFillOver.x, clamp((p.y - mantelTop) / (uRoom.y - mantelTop), 0.0, 1.0));
      if (piece == 5) term *= mix(uFillOver.y, uFillOver.z, clamp((p.x - uBreast.x) / (uBreast.y - uBreast.x), 0.0, 1.0));
      float uprightOver = uLampFill.y * term;
      fill = uLampFillTint * uLamps * (n.y < 0.0 ? mix(uprightOver, fillCeiling, -n.y) : mix(uprightOver, uLampFill.z, n.y));
    }
    // Under the mantel's beam the fill is shaded on the breast's front. The beam stands out before the front and
    // hides from a stone under it the part of the room above the line to the beam's front edge. The fill stands
    // for the lamps' light come back off the ceiling and the walls: of it an upright face takes from above the
    // share the settings' own two levels give (uUp against uDown, by green), and of that share a stone so far
    // under the beam keeps the sine of the angle the edge stands at over it. A rule of the beam's own measure,
    // with no level of its own. STONE_FILL_UNDER is a constant of the text (the settings' baked.fillUnderBeam):
    // 0 leaves the fill as it stood. With the lamps out the fill is nothing, so that state is as it was.
    float beamUnder = uBeam.x - 0.5 * uBeam.y - p.y;
    if (piece == 5 && beamUnder > 0.0) {
      float beamOut = max(uBeam.z + 0.5 * uBeam.w - p.z, 0.0);
      float fromAbove = uUp.g / (uUp.g + uDown.g);
      fill *= mix(1.0, 1.0 - fromAbove * (1.0 - beamUnder * inversesqrt(beamUnder * beamUnder + beamOut * beamOut)), STONE_FILL_UNDER);
    }
    // A NAMED DEPARTURE from the bake (Decision (763) 4): on the breast's front from the head of the fire's
    // opening up to the mantel's beam the stone keeps a share of the tree's baked light (STONE_TREE_UNDER.x, the
    // settings' baked.treeUnderBeam.keeps). The bake holds more of the tree there than higher on the breast,
    // rightly by its own measure, and with the lamps out the approved picture holds less. The share comes in over
    // the joint under the head's course (STONE_TREE_UNDER.y, metres, below the opening's head), so no line runs
    // through a stone's front. A constant of the text. Beside the lamps the stone keeps none of the tree's baked
    // light (besidePlaces.stone), so the lit state is as it was.
    if (piece == 5 && beamUnder > 0.0) tT *= mix(1.0, STONE_TREE_UNDER.x, smoothstep(uMouthTop.y - max(STONE_TREE_UNDER.y, 0.001), uMouthTop.y, p.y));
    if (piece >= 5 && piece <= 7) { lampsTaken *= uStoneLamps; fill *= uStoneLamps; }
    // On the plaster the fill takes the shade of the shell's corners. Each baked layer holds that shade by itself,
    // which is why the rule's own is set aside below on every baked piece; the fill is made by rule and held none,
    // so it stood level into every corner and under the ceiling. Its term in height on the plaster runs from
    // uFillPlaster.y at the floor to 1 at the ceiling, at the level uFillPlaster.x, and of the room's corner shade
    // it takes the share uFillPlaster.z, counted toward the ceiling and the upright corners and not toward the
    // floor. With the lamps out the fill is nothing, so that state is as it was.
    if (uKind == 0) {
      float toCorner = an.z > 0.6 ? min(min(p.x, uRoom.x - p.x), uRoom.y - p.y) : min(p.z, uRoom.y - p.y);
      float cornerShade = mix(1.0 - uCorner.x, 1.0, smoothstep(0.0, uCorner.y, max(toCorner, 0.0)));
      float uprightPlaster = uFillPlaster.x * mix(uFillPlaster.y, 1.0, clamp(p.y / uRoom.y, 0.0, 1.0)) * mix(1.0, cornerShade, uFillPlaster.z);
      fill = uLampFillTint * uLamps * (n.y < 0.0 ? mix(uprightPlaster, fillCeiling, -n.y) : mix(uprightPlaster, uLampFill.z, n.y));
    }
    // The hearth stone's front and ends keep a share of their own of the tree's baked light beside lamps.
    if (slabFace) tT *= uSlabKeeps;
    // The boards keep a share of their own of the tree's baked light beside lamps (the settings say why); with the
    // lamps out they keep the whole.
    if (piece == 0 && uKind == 1) tT *= uBoardsKeeps;
    // The tree's pool on the plaster and the ceiling (surfaces.treePool; TREE_POOL and TREE_POOL_UP, constants of
    // the text). The sheet holds the tree's light on the wall behind it as an even wash; a lit tree a metre from
    // a wall lays a pool there, strongest where the wall is nearest its lit body. So within reach of that body
    // (the trunk's line between TREE_POOL_UP.x and TREE_POOL_UP.y, metres up) the plaster takes more of the
    // tree's own baked light: TREE_POOL.x more of it nearer than TREE_POOL.y, none past TREE_POOL.z. It is the
    // same light by the same colour and the same weights as the wash, so it goes when the strand goes, takes no
    // more of the strand's hue than the wash does. Under the sill's board the wall keeps only a share of the
    // tree's light by its own rule (UNDER_SHADE.z), and no pool is laid there.
    // Beside the lamps the wash takes one share of the tree (the tree's gain; on the ceiling its place's too).
    // The pool leaves that share by TREE_POOL_UP.z (surfaces.treePool.beside, Decision (867) point 3): at 0 it
    // takes the share as the wash does; at 1 it is as strong beside the lamps as with them out, for a tree's own
    // light on the wall next to it does not fall when a lamp is lit. It is the one place on a baked face that
    // takes more of the tree than the wall round it, no further than TREE_POOL.z from the trunk's line.
    if (TREE_POOL.x > 0.0 && (uKind == 0 || uKind == 8)) {
      float toBody = length(p - vec3(uTreeAt.x, clamp(p.y, TREE_POOL_UP.x, TREE_POOL_UP.y), uTreeAt.z));
      float pool = TREE_POOL.x * (1.0 - smoothstep(TREE_POOL.y, TREE_POOL.z, toBody)) * (1.0 - underSill);
      if (TREE_POOL_UP.z > 0.0) pool *= mix(1.0, 1.0 / max(uTreeSeen * (uKind == 8 ? uPlaceKeeps.x : 1.0), 0.05), TREE_POOL_UP.z);
      tT *= 1.0 + pool;
    }
    lit = eF * eF * uSheetRange.x * gain.x * uSheetFireCol * uFire * waver * rakeF * reach
      + tT * uSheetRange.y * gain.y * uTreeCol * uTree * rakeT
      + tL * uSheetRange.z * gain.z * uSheetLampTint * uLamps * lampsTaken
      + tW * uSheetRange.w * gain.w * (uWinCol / max(uWinCol.b, 0.001)) * uWindow * soft
      + fill;
#if PLASTER_RELIEF_ON
    // The plaster's tooth as relief: a grain's flank toward the room's near lights takes more, the one from them less.
    lit *= 1.0 + toothRelief;
#endif
    // The plaster of the walls is darker toward the ceiling than the bake and the fill leave it: its whole light
    // falls evenly from its own level, so far under the ceiling, to a share of it at the ceiling (wallFall).
    lit *= wallFall;
    // The shade of the sill's board on the plaster right under it: UNDER_SHADE.x of the light taken at the board's
    // underside, the wall whole again UNDER_SHADE.y under it.
    lit *= mix(1.0, mix(1.0 - UNDER_SHADE.x, 1.0, smoothstep(0.0, UNDER_SHADE.y, UNDER_SILL.z - p.y)), underSill);
    // A steep side of one of the chimney's stones is turned from its wall's face, and the sheets hold the light of
    // that face alone: by the turn the side takes none of the fire or the tree it is turned from. It takes the
    // light that has bounced round the room, the fire's, the night's and the tree's as the settings hold them, by
    // how far it is turned from its wall's face and by the one number the settings give. A front and the mortar
    // lie as the wall does and take none.
    if (piece >= 5 && piece <= 7) lit += uSideBounce * (1.0 - max(dot(n, face), 0.0)) * (uFireBounce * uFire * waver + uWinBounce * uWindow + uTreeCol * uTreeBounce * gain.y * uTree);
    shade = 1.0;
  }
  // A drape is cloth that stands off the wall: it takes the baked light of its own place, its face and the two
  // flanks at its ends, each by how far the cloth faces that way. So a fold's flank turned to the tree is lit by
  // the tree and one turned from it is not, as the bake found it and by no rule of ours.
  if (uBaked > 0.5 && uKind == 12 && uDrapePiece >= 0.0) {
    float along = dot(p, uDrapeAlong);
    bool first = along < uDrapeFree.z;
    // The drape past the window, by the way across it: 0 at its end over the glass, 1 at its far end (DRAPE_SECOND.xy,
    // the drawn cloth's two ends along the wall; constants of the text), eased at both ends.
    float across = first ? 0.0 : smoothstep(DRAPE_SECOND.x, DRAPE_SECOND.y, along);
    vec3 eF = vec3(0.0), eT = vec3(0.0), eL = vec3(0.0), eW = vec3(0.0), eG = vec3(0.0);
    float sum = 0.0;
    vec2 faceSheet = vec2(0.0), faceSize = vec2(1.0);
    float faceUp = 0.0;
    for (int i = 14; i < 20; i++) {
      if ((i < 17) != first) continue;
      float w = max(dot(n, uRegFacing[i]), 0.0);
      w *= w;
      vec3 d = p - uRegAt[i];
      vec2 on = clamp(vec2(dot(d, uRegU[i]), dot(d, uRegV[i])), vec2(0.0), uRegSize[i]);
      vec2 st = (uRegSheet[i] + on) / uSheetSide;
      vec3 f = texture2D(uSheetFire, st).rgb, t = texture2D(uSheetTree, st).rgb, l = texture2D(uSheetLamps, st).rgb, q = texture2D(uSheetWindow, st).rgb;
      eF += w * f * f; eT += w * t * t; eL += w * l * l; sum += w;
      // The window's light is read off the face alone. Only the one flank at the window's edge sees the glass; the
      // flank the bake holds there would paint that light on every fold of the drape.
      if (i == 14 || i == 17) eW = q * q;
      // The face's own place on the sheet, kept for the rest light by height below.
      if (i == 14 || i == 17) { faceSheet = uRegSheet[i]; faceSize = uRegSize[i]; faceUp = on.y; }
      // The flank at the window's edge, each drape's own: the first drape's after, the second's before.
      if (i == 16 || i == 18) eG = q * q;
    }
    float share = 1.0 / max(sum, 0.25);
    // By the window the cloth does see the glass. Within a reach of the window's edge along the wall the cloth
    // takes a share of what that flank holds, most at the edge and none at the reach, and more on a fold that
    // looks toward the window than on one turned from it. Past the reach the face's value stands alone.
    float side = clamp(along, uDrapeGlass.x, uDrapeGlass.y) - along;
    float near = 1.0 - smoothstep(0.0, uClothNear.y, abs(side));
    float toward = 0.5 + 0.5 * dot(n, uDrapeAlong) * sign(side);
    eW += eG * uClothNear.x * near * near * toward;
    eW /= share;
    // The cloth's own rule on top, where the settings ask for it: a flank turned from the fire or the tree keeps a
    // share of their light. At 1 the bake alone speaks.
    vec3 lf = normalize(uFireAt - p), lt = normalize(uTreeAt - p);
    float rakeF = mix(uCloth.x, 1.0, smoothstep(-0.5, 0.5, dot(n, lf)));
    float rakeT = mix(uCloth.x, 1.0, smoothstep(-0.5, 0.5, dot(n, lt)));
    // And a shade that hangs on no light's direction: the bake knows a drape as plain slices and not its folds, so
    // what a fold hides of the room from its own valley is said here. Each corner of the cloth says how far out
    // of its valley it stands (vTint.r: 0 the valley's bottom, 1 the ridge) and how deep its fold is against the
    // deepest (vTint.b). The deepest fold's valley keeps uCloth.y of its light, a ridge takes uClothFold.x, and
    // uClothFold.y bends the way between, so the dark is broader than the valley's bottom alone.
    float cloth = uClothFold.x - (uClothFold.x - uCloth.y) * vTint.b * (1.0 - pow(clamp(vTint.r, 0.0, 1.0), uClothFold.y));
    // The drape past the window goes that way by its own two numbers (DRAPE_SECOND.z, .w): its valley is dark
    // whole up to the first share of the way out of it and its face is light whole from the second, so a crease
    // is a dark band with a flat bottom and steep sides between flat faces, as the approved room's drape there
    // has them, where the bend above gives a slope that runs the whole face.
    if (!first) cloth = uClothFold.x - (uClothFold.x - uCloth.y) * vTint.b * (1.0 - smoothstep(DRAPE_SECOND.z, DRAPE_SECOND.w, clamp(vTint.r, 0.0, 1.0)));
    // The head by height. Where the folds close toward the band the cloth says less depth, so by the line above
    // a row there stands lighter than a row of the body, and the flat band took the ridge's light whole. The
    // approved's head is gathered cloth and ours a flat band that stands in for it, so each row above the body
    // keeps the share (vUv.x, from the cloth's own form) that brings its mean of this shade to the body's mean.
    // In the body the share is 1.
    cloth *= vUv.x;
    // The fire's light fades with the way from the fire on the wall the cloth hangs before (uFireReach, the
    // room's one rule for its baked pieces), and the cloth takes the same fall: without it the head, which the
    // fire sees over the tree's top, stood lighter than the wall beside it.
    float fireFar = mix(uFireReach.z, 1.0, 1.0 - smoothstep(uFireReach.x, uFireReach.y, length(p - uFireAt)));
    // The first drape's rest light by height. The bake holds how the tree's light falls up that drape's own
    // face: read here as ten rows up the face, each the mean of three places across it, and the row at this
    // height (between two rows, by the way between them) over the mean of all ten. So the rest light keeps its
    // mean on the face and takes the bake's fall by height; across the cloth it stays level. The second drape's
    // stays level by height too: the chair hides the tree from its face's foot, so its fall is the chair's.
    float fall = 1.0;
    if (first) {
      float rowAt = clamp(faceUp / faceSize.y * 10.0 - 0.5, 0.0, 9.0), rows = 0.0, here = 0.0;
      for (int j = 0; j < 10; j++) {
        float row = 0.0;
        for (int k = 0; k < 3; k++) {
          vec3 t = texture2D(uSheetTree, (faceSheet + faceSize * vec2((float(k) + 0.5) / 3.0, (float(j) + 0.5) / 10.0)) / uSheetSide).rgb;
          row += dot(t * t, vec3(0.2126, 0.7152, 0.0722));
        }
        rows += row;
        here += row * max(0.0, 1.0 - abs(rowAt - float(j)));
      }
      fall = here * 10.0 / max(rows, 0.000001);
    }
    // The drape past the window, across the cloth. The bake lays the lamps' light and the rest evenly from its one
    // end to the other. The approved room's drape there is lit by its lamps from past its far end and by little else
    // at that end: with the lamps on its far part is the lightest and the part over the glass takes little of them,
    // and with the lamps out the far part goes dark. So the lamps' light on it goes from one share at the glass to
    // another at the far end (DRAPE_SECOND_LIGHT.x, .y), and all its other light keeps at the far end a share only
    // (DRAPE_SECOND_LIGHT.z). Read off the approved room, not off the bake (pipeline/rooms/README.md).
    // The share is laid on the fold's shade, which stands on every light of the cloth, and the lamps' light is
    // told its own share over it, so the lamps come out at their share alone.
    float lampsTake = 1.0;
    if (!first) {
      float farKeeps = mix(1.0, DRAPE_SECOND_LIGHT.z, across);
      lampsTake = mix(DRAPE_SECOND_LIGHT.x, DRAPE_SECOND_LIGHT.y, across) / farKeeps;
      cloth *= farKeeps;
      eL *= lampsTake;
    }
    lit = (eF * uSheetRange.x * gain.x * uSheetFireCol * uFire * waver * rakeF * fireFar
      + eT * uSheetRange.y * gain.y * uTreeCol * uTree * rakeT * uPlaceKeeps.z * uClothRest.x
      + eL * uSheetRange.z * gain.z * uSheetLampTint * uLamps
      + eW * uSheetRange.w * gain.w * (uWinCol / max(uWinCol.b, 0.001)) * uWindow) * share * cloth
      + fill * lampsTake * cloth
      // The cloth's rest light: the tree's light come round the room, the same that things out of the bake take,
      // so many times over (uClothRest.y). It falls evenly on the whole drape, so no fold stands black with the
      // lamps out, and it is weighed beside the lamps as the tree's sheet is. Of the tree's light straight from
      // the bake the cloth keeps a share (uClothRest.x): the bake lays it steeply across the drape, most on the
      // third far from the window, where the approved room shows no such fall.
      // The rest light is the tree's light come round the room, and the bake says how much of that reaches each
      // drape's face: the second drape takes the first's times its own face's share of it (uClothRound, the
      // bake's two numbers as the pack wrote them; no number of ours).
      + uClothRest.y * (first ? 1.0 : uClothRound) * fall * uTreeCol * uTreeBounce * gain.y * uTree * cloth;
    // Each drape's own tone on all its light, the same under every light (uClothTone: the first's, the second's).
    lit *= first ? uClothTone.x : uClothTone.y;
#if DRAPE_HEM_ON
    // The hem (curtain.hem; DRAPE_HEM, a constant of the text: the height of the hem's top over the floor, how far
    // over it the line rises and how far under it the line falls away, metres, and how far the line goes over the
    // cloth's tone; DRAPE_STITCH: a stitch so long with as long a gap, the row so far under the hem's top, so
    // tall, and how deep a stitch's dint is). The foot of a drape is sewn: the cloth is turned up behind and
    // where that turn ends the face swells over it and takes a little more light, sharp at its upper edge and
    // soft under it. It is by the cloth's own height, never by the screen. Where the line is narrower than a
    // step and a half of the screen it is drawn so broad and as much weaker, so the light it adds is the same at
    // every lens and it does not come and go when the lens moves. Near, one row of stitches lies under the
    // line, each a small dint, by the place along the wall as the thread's own lines are: whole where a stitch
    // stands 3 steps of the screen long and gone at 2 or less. Over the line and under the row nothing is touched.
    {
      float over = p.y - DRAPE_HEM.x;
      float stepUp = max(fwidth(p.y), 0.00001);
      float sharp = max(DRAPE_HEM.y, 0.75 * stepUp);
      float soft = max(DRAPE_HEM.z, 0.75 * stepUp);
      float stepOn = max(stepUp, length(vec2(fwidth(p.x), fwidth(p.z))));
      if (over < sharp && over > -soft - DRAPE_STITCH.y - DRAPE_STITCH.z) {
        float line = over > 0.0 ? 1.0 - smoothstep(0.0, sharp, over) : 1.0 - smoothstep(0.0, soft, -over);
        float hem = DRAPE_HEM.w * line * (DRAPE_HEM.y + DRAPE_HEM.z) / (sharp + soft);
        float nearStitch = clamp(DRAPE_STITCH.x / stepOn - 2.0, 0.0, 1.0);
        if (nearStitch > 0.0) {
          float run = fract(along / (2.0 * DRAPE_STITCH.x));
          float sewn = smoothstep(0.0, 0.12, run) * (1.0 - smoothstep(0.5, 0.62, run));
          float row = 1.0 - smoothstep(0.5 * DRAPE_STITCH.z, DRAPE_STITCH.z, abs(over + DRAPE_STITCH.y));
          hem -= DRAPE_STITCH.w * sewn * row * nearStitch;
        }
        lit *= 1.0 + hem;
      }
    }
#endif
#if DRAPE_THREAD_NEAR
    // The thread for a near lens (curtain.threadNear; DRAPE_THREAD, a constant of the text: a thread so broad,
    // its thick places so long across and so long down, metres, and how far it goes either way; DRAPE_SLUB,
    // how far a thread's own weight rises and falls along it). It is the cloth's own tone by its place along
    // the wall and up it, as the old thread below is, and never by the screen. The thread is even: a crown and
    // a gap that repeat, one to a thread, down the cloth and across it, and as much above the cloth's tone as
    // below it, so the cloth's light is not moved on the whole. A slub is one thread's weight along its own
    // length and no tone of its own: each thread is told apart where its crown and its gap meet, where it
    // adds nothing, so no edge stands between two threads. A thread is whole where it stands 3 steps of the
    // screen broad and gone where it stands 2 steps or less: an even thread narrower than that cannot be drawn
    // and would show as false bands that run when the lens moves. Where it is gone the cloth's light is not
    // touched, so a lens far off shows none of it. Across the cloth the step is the cloth's own, over the
    // floor and not along the wall alone: on a fold's flank the place along the wall hardly moves from one
    // step of the screen to the next while the cloth runs away from the lens.
    // No thread lies ruled (the third drawing): its place moves a little (DRAPE_WANDER: by so much of a thread,
    // alike over so many threads beside it, along its length over so far across the cloth and so far down it),
    // and each thread has a tone of its own (DRAPE_TONE, of the thread's weight), laid on its crown and nothing
    // in its gap, where one thread ends and the next begins, so no edge stands between two. DRAPE_DOWN weighs
    // the threads down the cloth against those across. All of it by the cloth's place, none by the screen.
    {
      float nearWeft = clamp(DRAPE_THREAD.x / max(fwidth(p.y), 0.00001) - 2.0, 0.0, 1.0);
      float nearWarp = clamp(DRAPE_THREAD.x / max(length(vec2(fwidth(p.x), fwidth(p.z))), 0.00001) - 2.0, 0.0, 1.0);
      if (nearWeft + nearWarp > 0.0) {
        float runWeft = p.y / DRAPE_THREAD.x;
        float runWarp = along / DRAPE_THREAD.x;
        runWeft += DRAPE_WANDER.x * (2.0 * vnoise(vec2(along / DRAPE_WANDER.z, runWeft / DRAPE_WANDER.y + 11.0)) - 1.0);
        runWarp += DRAPE_WANDER.x * (2.0 * vnoise(vec2(runWarp / DRAPE_WANDER.y + 57.0, p.y / DRAPE_WANDER.w)) - 1.0);
        float crownWeft = abs(fract(runWeft) - 0.5) * 2.0;
        float crownWarp = abs(fract(runWarp) - 0.5) * 2.0;
        crownWeft = 2.0 * crownWeft * crownWeft * (3.0 - 2.0 * crownWeft) - 1.0;
        crownWarp = 2.0 * crownWarp * crownWarp * (3.0 - 2.0 * crownWarp) - 1.0;
        float slubWeft = 1.0 + DRAPE_SLUB * (2.0 * vnoise(vec2(along / DRAPE_THREAD.y, floor(runWeft + 0.25))) - 1.0);
        float slubWarp = 1.0 + DRAPE_SLUB * (2.0 * vnoise(vec2(floor(runWarp + 0.25) + 31.0, p.y / DRAPE_THREAD.z)) - 1.0);
        float toneWeft = DRAPE_TONE * (2.0 * vnoise(vec2(along / DRAPE_THREAD.y + 5.3, floor(runWeft + 0.5) + 71.0)) - 1.0) * (0.5 + 0.5 * crownWeft);
        float toneWarp = DRAPE_TONE * (2.0 * vnoise(vec2(floor(runWarp + 0.5) + 113.0, p.y / DRAPE_THREAD.z + 2.7)) - 1.0) * (0.5 + 0.5 * crownWarp);
        lit *= 1.0 + DRAPE_THREAD.w * ((crownWeft * slubWeft + toneWeft) * nearWeft + DRAPE_DOWN * (crownWarp * slubWarp + toneWarp) * nearWarp);
      }
    }
#endif
    // The thread: the cloth's own tone, under every light alike and by no light's direction. A linen yarn is
    // thick in one place and thin in the next, so the weave takes a little more light here and a little less
    // there: marks that lie across the cloth (uThread.x high, uThread.y long, metres) and marks that run down it
    // (as wide, uThread.z long), each by the cloth's own place along the wall and up it, so it stays with the
    // cloth when the lens moves. uThread.w is how far a mark goes either way; at 0 there is no thread. Where one
    // mark is under half a step of the screen it is gone and at a whole step it is whole, so a far lens does not
    // speckle.
    if (uThread.w > 0.0) {
      float weft = vnoise(vec2(along / uThread.y, p.y / uThread.x));
      float warp = vnoise(vec2(along / uThread.x, p.y / uThread.z) + 31.7);
      float seenWeft = clamp(2.0 * uThread.x / max(fwidth(p.y), 0.00001) - 1.0, 0.0, 1.0);
      float seenWarp = clamp(2.0 * uThread.x / max(fwidth(along), 0.00001) - 1.0, 0.0, 1.0);
      lit *= 1.0 + uThread.w * ((2.0 * weft - 1.0) * seenWeft + (2.0 * warp - 1.0) * seenWarp);
    }
    shade = 1.0;
  }
  // The armchair is not a flat piece of the room: it takes the baked light of its own box, the top and the four
  // sides, each by how far the surface faces that way, at the place straight out from it. What faces down takes a
  // share of the sides.
  if (uBaked > 0.5 && (uKind == 6 || uKind == 16)) {
    vec3 eF = vec3(0.0), eT = vec3(0.0), eL = vec3(0.0), eW = vec3(0.0);
    float under = max(-n.y, 0.0);
    for (int i = 9; i < 14; i++) {
      float w = max(dot(n, uRegFacing[i]), 0.0);
      w = w * w + (i > 9 ? 0.1 * under * under : 0.0);
      vec3 d = p - uRegAt[i];
      vec2 on = clamp(vec2(dot(d, uRegU[i]), dot(d, uRegV[i])), vec2(0.03), uRegSize[i] - vec2(0.03));
      vec2 st = (uRegSheet[i] + on) / uSheetSide;
      vec3 f = texture2D(uSheetFire, st).rgb, t = texture2D(uSheetTree, st).rgb, l = texture2D(uSheetLamps, st).rgb, q = texture2D(uSheetWindow, st).rgb;
      eF += w * f * f; eT += w * t * t; eL += w * l * l; eW += w * q * q;
    }
    lit = eF * uSheetRange.x * gain.x * uSheetFireCol * uFire * waver
      + eT * uSheetRange.y * gain.y * uTreeCol * uTree
      + eL * uSheetRange.z * gain.z * uSheetLampTint * uLamps
      + eW * uSheetRange.w * gain.w * (uWinCol / max(uWinCol.b, 0.001)) * uWindow
      + fill;
    spec *= uChairShine;
    // The chair's own shade, by rule and not in the bake (its box is plain there): what stands low on the chair,
    // under the seat's overhang and by the floor, keeps a share of its light (uChairFoot: the share, up to which height, and from which height all).
    float low = mix(uChairFoot.x, 1.0, smoothstep(uChairFoot.y, uChairFoot.z, p.y));
    lit *= low; spec *= low;
  }
  // The split logs stand on the boards and out of the bake, and by the rule's own light they stood near black
  // on lit boards when the lamps are out. The boards before the heap's foot hold the fire's, the tree's and the
  // night's light as the bake found it (uHeapFoot.xy: that place on the floor), and a place on the heap takes of
  // it the share uHeapFoot.z at the least: where the rule's own light is more, as it is beside lamps that are
  // on, nothing is changed.
  if (uBaked > 0.5 && uKind == 22) {
    vec3 at = vec3(uHeapFoot.x, 0.0, uHeapFoot.y);
    vec3 d = at - uRegAt[0];
    vec2 on = clamp(vec2(dot(d, uRegU[0]), dot(d, uRegV[0])), vec2(0.0), uRegSize[0]);
    vec2 st = (uRegSheet[0] + on) / uSheetSide;
    vec3 f = texture2D(uSheetFire, st).rgb, t = texture2D(uSheetTree, st).rgb, q = texture2D(uSheetWindow, st).rgb;
    float reach = mix(uFireReach.z, 1.0, 1.0 - smoothstep(uFireReach.x, uFireReach.y, length(at - uFireAt)));
    vec3 foot = f * f * uSheetRange.x * gain.x * uSheetFireCol * uFire * waver * reach
      + t * t * uSheetRange.y * gain.y * uTreeCol * uTree
      + q * q * uSheetRange.w * gain.w * (uWinCol / max(uWinCol.b, 0.001)) * uWindow;
    lit = max(lit, uHeapFoot.z * foot);
  }
  // The left bookcase stands out of the bake too. By the rule's four points it fell, with the lamps out, to a
  // fifth of its lit level, where the room about it keeps most of its light: the tree's and the night's. Its paint
  // and its books take the baked light of the left wall beside them at their own height, each layer weighed as the
  // room weighs it (uCase: the case's right end and its front, metres; where on the wall, metres from the back
  // wall; the share of the wall's light the case takes). The gleam stays the rule's.
  // The case's paint is its own colour and not the room's dark paint (uCasePaint), baked light or none.
  if (uKind == 4 && p.x < uCase.x && p.z < uCase.y) albedo *= uCasePaint / uBase;
  // The right case's paint is its own too, a warm dark where the room's is a cool one (uCaseRight: the case's
  // left end, its right end and its front, metres, and its share of the tree's light; row 149).
  if (uKind == 4 && p.x > uCaseRight.x && p.x < uCaseRight.y && p.z < uCaseRight.z) albedo *= uCaseRightPaint / uBase;
  // Its front faces over the cupboard (the sides' fronts, the boards' fronts, the head) stand lighter by height:
  // the paint's own value there, 1 at the cupboard's top and rising to a gain above it (CASE_FRONT, a constant
  // set where the material is made: the cupboard's top, where the rise ends, metres over the floor, and the gain).
  // A shelf board's front stands a little behind the sides' and lighter again (CASE_BOARDS: behind where a front
  // is a board's, and how much lighter).
#if CASE_ROLL
  // The head as one moulding (bookcase.mouldedRight; CASE_ROLL, a constant of the text, 1 or 0): a face aslant
  // takes the front's lift by how far it is turned to the room, so no line breaks the hollow where its faces
  // pass the bound.
  if (uKind == 4 && an.z > 0.0 && p.x > uCaseRight.x && p.x < uCaseRight.y && p.z > SHELF_SHADE.y && p.z < uCaseRight.z) albedo *= mix(1.0, mix(1.0, p.z < CASE_BOARDS.x ? CASE_FRONT.z * CASE_BOARDS.y : CASE_FRONT.z, smoothstep(CASE_FRONT.x, CASE_FRONT.y, p.y)), smoothstep(0.0, 0.6, an.z));
#else
  if (uKind == 4 && an.z > 0.6 && p.x > uCaseRight.x && p.x < uCaseRight.y && p.z > SHELF_SHADE.y && p.z < uCaseRight.z) albedo *= mix(1.0, p.z < CASE_BOARDS.x ? CASE_FRONT.z * CASE_BOARDS.y : CASE_FRONT.z, smoothstep(CASE_FRONT.x, CASE_FRONT.y, p.y));
#endif
#if CASE_EVEN_ON
  // The bead round the opening is no shelf board: its face stands behind the stiles' and before the boards'
  // fronts, and it keeps the stile's value, not the boards' lighter one (CASE_EVEN.w: behind which depth a
  // front is a board's and no longer the bead's).
  if (inCase && an.z > 0.6 && p.z < CASE_BOARDS.x && p.z > CASE_EVEN.w) {
    float riseUp = smoothstep(CASE_FRONT.x, CASE_FRONT.y, p.y);
    albedo *= mix(1.0, CASE_FRONT.z, riseUp) / mix(1.0, CASE_FRONT.z * CASE_BOARDS.y, riseUp);
  }
  // The steps of the head are told by fine dark lines (CASE_LINES: the heights of its three inner corners, under
  // the lower fillet, under the upper fillet at the hollow's top and under the head board's lip; CASE_LINE: how
  // tall the line is, down from the corner, and how much of the paint's value it takes). Whole over the upper
  // half of its height and gone at its foot; a face that lies in the corner's own height, an underside, takes
  // it whole. A line under a step of the screen tall is drawn a step tall and as much weaker.
  if (inHead) {
    float lineTall = max(CASE_LINE.x, caseStep);
    vec3 under = CASE_LINES - p.y;
    vec3 lineOn = step(vec3(-0.0003), under) * (1.0 - smoothstep(vec3(0.5 * lineTall), vec3(lineTall), under));
    albedo *= 1.0 - CASE_LINE.y * max(lineOn.x, max(lineOn.y, lineOn.z)) * CASE_LINE.x / lineTall;
  }
#endif
  if (uBaked > 0.5 && (uKind == 4 || uKind == 11) && p.x < uCase.x && p.z < uCase.y) {
    vec3 d = vec3(0.0, p.y, uCase.z) - uRegAt[3];
    vec2 on = clamp(vec2(dot(d, uRegU[3]), dot(d, uRegV[3])), vec2(0.0), uRegSize[3]);
    vec2 st = (uRegSheet[3] + on) / uSheetSide;
    vec3 f = texture2D(uSheetFire, st).rgb, t = texture2D(uSheetTree, st).rgb, l = texture2D(uSheetLamps, st).rgb, q = texture2D(uSheetWindow, st).rgb;
    lit = (f * f * uSheetRange.x * gain.x * uSheetFireCol * uFire * waver
      + t * t * uSheetRange.y * gain.y * uTreeCol * uTree
      + l * l * uSheetRange.z * gain.z * uSheetLampTint * uLamps
      + q * q * uSheetRange.w * gain.w * (uWinCol / max(uWinCol.b, 0.001)) * uWindow) * uCase.w;
  }
  // The candles on the mantel, by a rule and not in the bake: each lights the stone near it, most just above it,
  // and they are out when the lamps are out. A candle burns as it burns whatever the lamps are set to: its light
  // is one amount (uCandleLit), the one it had at the evening setting, and not a share of the lamps' level.
  if (uCandleReach > 0.0 && uCandleLit > 0.0) {
    // The mantel shades what lies under it: a candle lights only what stands above the mantel's top. A place
    // under it takes exactly nothing of the four and does not run them: the floor, the rug, the chair, the split
    // logs, the hearth stone and the foot of every wall.
    float over = smoothstep(-0.03, 0.02, p.y - uBeam.x - 0.5 * uBeam.y);
    if (over > 0.0) {
      vec3 c = vec3(0.0);
      // The wall's stone and its mortar take the candles by numbers of their own (CANDLE_STONE: what a face turned
      // from a candle keeps, the mortar's share, the stone's share of the strength, the stone's reach); all else
      // takes them whole, by the candles' own reach, and a face turned away keeps 0.3. With little kept on a
      // turned face a stone's own relief models it under the low light.
      bool walled = uKind == 13 || uKind == 19;
      float turned = walled ? CANDLE_STONE.x : 0.3;
      float reach = walled ? CANDLE_STONE.w : uCandleReach;
      for (int i = 0; i < 4; i++) {
        vec3 d = uCandleAt[i] - p;
        float far = length(d);
        float near = 1.0 / (1.0 + (far * far) / (reach * reach));
        c += max(dot(n, d / max(far, 0.001)) * (1.0 - turned) + turned, 0.0) * near * near * over;
      }
      // The mortar lies in a hollow under a light that stands low and near: it keeps its own share of a candle's
      // light (the second of CANDLE_STONE, with the hollow's share of the room's light taken out again below).
      // Wax takes a candle's light on its skin by a share of its own (the first of WAX_TAKES): a stick's side looks
      // away from its own flame, and what the flame gives its wax goes into it and shows as the glow below.
      if (uKind == 21) c *= WAX_TAKES.x;
      lit += c * uCandleCol * uCandleLit * shade * (walled ? CANDLE_STONE.z : 1.0) * (uKind == 19 ? CANDLE_STONE.y / uBedLight : 1.0);
    }
    // Wax is not stone. Its side looks away from its own flame, yet the flame's light goes into the wax and it
    // glows in a colour of its own (uWaxCol): whole where the wax is no further from its flame than the stick's
    // own top rim is (WAX_RIMS, one for each stick: a thin stick's rim stands nearer its flame than a thick
    // one's, and by one distance for all four its top took twice the light and stood as a white band), and
    // from there it falls by the same share over each reach (the third of uWaxLit). Under that a floor (the
    // first of uWaxLit) carries the stick in the same colour wherever the candles burn: it is the flame's,
    // and goes out with it. By no facing.
    if (uKind == 21) {
      float glow = 0.0;
      for (int i = 0; i < 4; i++) {
        glow += exp(-max(length(uCandleAt[i] - p) - WAX_RIMS[i], 0.0) / uWaxLit.z);
      }
      lit += uWaxCol * (uWaxLit.x + uWaxLit.y * glow) * uCandleLit;
    }
  }
  // The mortar lies down in the hollow between the stones and sees a share only of the room (uBedLight).
  if (uKind == 19) { lit *= uBedLight; spec *= uBedLight; }
  // A wall stone's side stands in that hollow too where it meets the mortar: there it keeps a share only of
  // every light, and all of it a little higher (JOINT_SHADE, a constant set where the material is made: how
  // high the mortar stands over the wall's face, over how many metres above it the shade ends, and the share
  // kept at the mortar's level). By the place's own height over the breast's face, so on every side of a stone
  // alike, the side turned to a light too.
  if (uKind == 13) {
    int stands = pieceOf(p, n);
    if (stands >= 5 && stands <= 7) {
      float proud = length(max(vec2(max(uBreast.x - p.x, p.x - uBreast.y), p.z - uBreast.z), 0.0));
      // With the lamps out a side turned from the fire has no light of its own to lose, so the share eases
      // there (JOINT_EASE: the share kept with the lamps out, and the lamps' level at the evening setting):
      // on the straight line between by the lamps' level, as the room's other lamp shares run, with no step.
      float atFoot = mix(JOINT_EASE.x, JOINT_SHADE.z, clamp(uLamps / JOINT_EASE.y, 0.0, 1.0));
      float hollow = mix(atFoot, 1.0, smoothstep(JOINT_SHADE.x, JOINT_SHADE.x + JOINT_SHADE.y, proud));
      lit *= hollow; spec *= hollow;
    }
  }
  // The light that reaches into a shelf of either case falls with the way in from the case's front: whole at
  // the books' fronts, a share of it at the back panel (SHELF_SHADE, a constant set where the material is made:
  // where the fall ends and where it begins, metres from the back wall, and the share). The paint and the books
  // inside a case take it, on every light alike; what stands at the case's front or before it does not. The
  // left case takes it since its shelves stand in groups: an open stretch of shelf showed its back panel lighter
  // than the books beside it, where the approved room's opening is the darkest thing in the case.
  if ((uKind == 4 || uKind == 11) && ((p.x > uCaseRight.x && p.x < uCaseRight.y && p.z < uCaseRight.z) || (p.x < uCase.x && p.z < uCase.y))) {
    float inShelf = mix(SHELF_SHADE.z, 1.0, smoothstep(SHELF_SHADE.x, SHELF_SHADE.y, p.z));
    lit *= inShelf; spec *= inShelf;
  }
  // Past the open front the room has no place on the light sheets. From uFar.x on (metres from the back wall)
  // what stands there takes one level by rule, come in over uFar.y: each baked layer's mean on the room's bare
  // plaster (uFarLevel: fire, tree, lamps, window), weighed as the sheets are, and the lamps' fill. So the far half
  // follows the room in every state. Before uFar.x nothing is changed. The level takes the walls' fall toward the
  // ceiling as the baked room does (wallFall), or a step would stand under the ceiling where the far half begins.
  if (uBaked > 0.5 && p.z > uFar.x) {
    float farShare = smoothstep(uFar.x, uFar.x + uFar.y, p.z);
    vec3 level = uFarLevel[0] * gain.x * uSheetFireCol * uFire * waver
      + uFarLevel[1] * gain.y * uTreeCol * uTree
      + uFarLevel[2] * gain.z * uSheetLampTint * uLamps
      + uFarLevel[3] * gain.w * (uWinCol / max(uWinCol.b, 0.001)) * uWindow
      + fill;
    lit = mix(lit, level * wallFall, farShare);
    spec *= 1.0 - farShare;
  }
  // The nook's shade on the plaster and the ceiling (surfaces.plasterNear; PLASTER_NOOK: the share of its light a
  // place loses right in the nook, how far out the shade reaches, metres, and the share of it a wall's top keeps
  // at the ceiling's line; constants of the text). Where a
  // wall meets the ceiling, where a side wall meets the back wall, and where the case that stands in a side
  // wall's corner meets that wall, each of the two faces hides half the room from the other. The sheets' cells
  // are too coarse to hold that, so the two fills met in one hard line. The shade is deepest in the nook and
  // gone at its reach, on both faces alike, and it lies on the room past the open front as on the baked room, so
  // no step stands where the one ends. NOOK_BACK: where the left case ends and the breast ends along the back
  // wall, and the breast's front; NOOK_CASE: the left case's front and top, the right case's front and top.
  if (uBaked > 0.5 && PLASTER_NOOK.x > 0.0 && (uKind == 8 || (uKind == 0 && an.y < 0.5))) {
    // A wall's top keeps only PLASTER_NOOK.z of the shade at the ceiling's line: the wall is the darker of the two
    // fills there already, so its share deepened the line the shade was to soften. The upright nooks keep it whole.
    float toMeet = uRoom.y - p.y;
    float keeps = PLASTER_NOOK.z;
    if (uKind == 8) {
      float backFront = p.x < NOOK_BACK.x ? NOOK_CASE.x : (p.x < NOOK_BACK.y ? NOOK_BACK.z : NOOK_CASE.z);
      toMeet = min(min(abs(p.x), abs(uRoom.x - p.x)), p.z - backFront);
      keeps = 1.0;
    }
    float inNook = 1.0 - smoothstep(0.0, PLASTER_NOOK.y, max(toMeet, 0.0));
    float nook = keeps * inNook * inNook;
    if (uKind == 0 && an.x > 0.6) {
      vec2 corner = p.x < uRoom.x * 0.5 ? NOOK_CASE.xy : NOOK_CASE.zw;
      float inUpright = 1.0 - smoothstep(0.0, PLASTER_NOOK.y, max(min(p.z, length(max(vec2(p.z - corner.x, p.y - corner.y), 0.0))), 0.0));
      nook = max(nook, inUpright * inUpright);
    }
    lit *= 1.0 - PLASTER_NOOK.x * nook;
  }
  gl_FragColor = vec4((albedo * lit + spec) * shade + glow, 1.0);
}
`;

const OUTSIDE = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec3 uHigh, uLow, uGround, uTrees, uHaze;
// uTreeLine: how high the far trees' line stands, how soft its edge is, how much of their dark shows.
// uHazeLay: how much haze lies high in the view and low in it, and how uneven it is.
uniform vec3 uTreeLine, uHazeLay;
// uFirs: the tall firs that stand out of the far trees' line, each: where it stands across the sheet, how much
// taller than the line it is (a share of the sheet's height), how wide its foot is (a share of the sheet's width).
uniform vec3 uFirs[4];
// uGroundLay: how high the snow on the ground stands at the sheet's left side and at its right, how soft its edge.
// uHazeGrain: how many drifts of the haze lie across the sheet and up it, and how soft a drift's edge is (0.5 is
// as soft as the noise itself, less stands a drift off from the dark beside it).
// uBoughs: how much of the snow on the trees' boughs shows in their dark.
uniform vec3 uGroundLay, uHazeGrain;
// uHazeStreaks: the haze's finer unevenness, long along the snow's fall: how many streaks lie across the sheet
// and up it, and how deep they are (a share of the haze, up and down alike, so the haze's mean does not move).
uniform vec3 uHazeStreaks;
// uHazeMiddle: the noise's level a drift's edge lies round (0.5 is the noise's own middle, as much drift as dark;
// over it the drifts are fewer and the dark between them broader).
uniform float uWindow, uBoughs, uHazeMiddle;
// uNightFall: the night's light at the head of the view and at its foot, as shares of what the rest gives.
uniform vec2 uNightFall;
${NOISE}
void main() {
  float y = vUv.y;
  vec3 c = mix(uLow, uHigh, smoothstep(0.25, 1.0, y));
  // A line of far trees, soft in the falling snow, with a few tall firs standing out of it, then the snow on the
  // ground, which rises to one side.
  float ragged = 0.04 * vnoise(vec2(vUv.x * 70.0, 2.0));
  float ridge = uTreeLine.x + 0.12 * fbm(vec2(vUv.x * 9.0, 1.0)) + ragged;
  for (int i = 0; i < 4; i++) {
    float fir = max(1.0 - abs(vUv.x - uFirs[i].x) / max(uFirs[i].z, 0.001), 0.0);
    ridge = max(ridge, uTreeLine.x + uFirs[i].y * fir + ragged * (1.0 + 2.0 * fir));
  }
  float trees = 1.0 - smoothstep(ridge - uTreeLine.y, ridge + uTreeLine.y, y);
  trees *= 1.0 - uBoughs * fbm(vUv * vec2(26.0, 17.0) + 3.0);
  c = mix(c, uTrees, uTreeLine.z * trees);
  float top = mix(uGroundLay.x, uGroundLay.y, vUv.x) + 0.03 * vnoise(vec2(vUv.x * 5.0, 4.0));
  float ground = 1.0 - smoothstep(top - uGroundLay.z, top + uGroundLay.z, y);
  c = mix(c, uGround * (0.45 + 2.0 * y), ground);
  // The snow in the air between the glass and the far trees is a haze: it lifts the dark toward its own colour,
  // by the share the settings give high in the view and low in it (uHazeLay: more of it high now), in slow uneven
  // drifts that are the fewer part of the view (uHazeMiddle).
  float drift = smoothstep(uHazeMiddle - uHazeGrain.z, uHazeMiddle + uHazeGrain.z, fbm(vUv * uHazeGrain.xy + 9.0));
  float streaks = fbm(vUv * uHazeStreaks.xy + 4.0);
  float haze = mix(uHazeLay.y, uHazeLay.x, y) * (1.0 + uHazeLay.z * (2.0 * drift - 1.0) + uHazeStreaks.z * (2.0 * streaks - 1.0));
  c = mix(c, uHaze, clamp(haze, 0.0, 1.0));
  // The night is lighter at the head of the view than at its foot, evenly between, as the approved room's panes
  // are: the sky's glow stands over the dark of the trees and the ground.
  c *= mix(uNightFall.y, uNightFall.x, y);
  gl_FragColor = vec4(c * uWindow, 1.0);
}
`;

/**
 * A sheet of light is added to the picture and leaves the picture's alpha as it is. The colour is blended as
 * additive blending does it (the sheet's colour by its alpha, added to what is there), so it is the same to the
 * bit; the alpha's own factors are zero and one, where additive blending added the sheet's alpha, 1, over the
 * whole sheet. The snow's flakes, the bulbs' images in the pane, the fire's flame and the candle flames use it.
 */
const ADDS_LIGHT = {
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.SrcAlphaFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
} as const;
const SNOW = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uSize;
uniform float uTime, uFlake, uFall, uWindow;
// Flakes of three sizes, the near ones large and few, the far ones small and many. For each size: how many cells
// lie in a metre, the share of the cells that hold a flake, a flake's radius as a share of its cell, its light.
uniform vec4 uFlakes[3];
// uFineSnow: the fine snow far behind the flakes, a fourth kind told the same four ways: many, small and faint.
uniform vec4 uFineSnow;
// uFlakeForm: how unlike the flakes of one size are (0: all alike), how long a flake may be against its breadth,
// the share of the flakes that fall as short streaks, and how long a streak is against its breadth.
uniform vec4 uFlakeForm;
${NOISE}
float flakes(vec2 at, vec4 kind, float speed, float seed) {
  vec2 q = at * kind.x;
  q.y += uTime * speed * kind.x;
  q.x += 0.3 * sin(q.y * 0.7 + seed);
  vec2 c = floor(q);
  vec2 f = fract(q) - 0.5;
  float own = h21(c + seed * 3.1), other = h21(c + seed * 5.3);
  // No two flakes are alike: most are small and a few large, each is longer one way than the other and turned its
  // own way, and a few are caught as short streaks along their fall.
  float streak = step(h21(c + seed * 9.7), uFlakeForm.z);
  float longer = mix(1.0 + (uFlakeForm.y - 1.0) * other, uFlakeForm.w, streak);
  float turn = mix(6.2832 * h21(c + seed * 1.7), 1.5708 + 0.3 * (other - 0.5), streak);
  float size = min(kind.z * mix(1.0, 0.45 + 1.6 * own * own, uFlakeForm.x), 0.34 / longer);
  // A flake keeps inside its own cell, so none is cut at a cell's side.
  vec2 d = f - (h22(c + seed) - 0.5) * 2.0 * max(0.5 - 1.4 * size * longer, 0.0);
  vec2 e = vec2(cos(turn) * d.x + sin(turn) * d.y, cos(turn) * d.y - sin(turn) * d.x);
  e.x /= longer;
  // A flake is soft: its light falls away from its middle with no hard rim.
  float far = length(e) / size;
  return step(1.0 - kind.y, h21(c + seed * 7.7)) * kind.w * mix(1.0, 0.45 + 0.55 * other, uFlakeForm.x) * exp(-2.5 * far * far);
}
void main() {
  vec2 at = vUv * uSize;
  float f = flakes(at, uFlakes[0], uFall, 1.0) + flakes(at, uFlakes[1], uFall * 0.7, 5.0) + flakes(at, uFlakes[2], uFall * 0.5, 9.0) + flakes(at, uFineSnow, uFall * 0.35, 13.0);
  gl_FragColor = vec4(vec3(0.62, 0.76, 1.0) * f * uFlake * uWindow, 1.0);
}
`;

// The tree's lights mirrored in the window's glass. A light's place is its mirror image behind the glass, so it
// moves in the glass as the eye moves, as a mirrored thing does. Each is drawn where the line from the eye to that
// image passes the glass, as large as the image looks at its true distance, so the bars, the drapes and the tree
// hide it as they hide the glass, and the night's sheets behind the glass do not.
const GLASS_LIGHTS_VERTEX = /* glsl */ `
attribute vec2 corner;
varying vec2 vCorner;
varying float vGives;
// uGlassAt: a point of the glass; uGlassIn: the way from the glass into the room; both in the room's own frame.
// uDisc: a light's radius, metres; the share of light glass gives back seen straight on.
uniform vec3 uGlassAt, uGlassIn;
uniform vec2 uDisc;
void main() {
  vec3 image = (modelMatrix * vec4(position, 1.0)).xyz;
  vec3 glass = (modelMatrix * vec4(uGlassAt, 1.0)).xyz;
  vec3 inward = normalize(mat3(modelMatrix) * uGlassIn);
  vec3 line = image - cameraPosition;
  float share = dot(glass - cameraPosition, inward) / min(dot(line, inward), -0.0001);
  vec3 up = vec3(0.0, 1.0, 0.0);
  vec3 at = cameraPosition + line * share + share * uDisc.x * (corner.x * normalize(cross(up, inward)) + corner.y * up);
  // Glass gives back more of a light the more aslant it is seen.
  float aslant = 1.0 - abs(dot(normalize(line), inward));
  vGives = uDisc.y + (1.0 - uDisc.y) * aslant * aslant * aslant * aslant * aslant;
  vCorner = corner;
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
  // An eye behind the glass sees no mirror image.
  if (share <= 0.0 || share >= 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`;

const GLASS_LIGHTS = /* glsl */ `
precision highp float;
varying vec2 vCorner;
varying float vGives;
uniform vec3 uBulb;
uniform float uTree, uBulbLight;
void main() {
  float soft = exp(-4.0 * dot(vCorner, vCorner));
  gl_FragColor = vec4(uBulb * (uTree * uBulbLight * vGives * soft), 1.0);
}
`;

const FLAME = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime, uFlame, uBright, uSeed;
uniform vec3 uCore, uEdge;
uniform vec4 uThin;
uniform vec2 uLean;
uniform vec3 uForm;
uniform vec2 uReach;
uniform float uRise;
uniform vec2 uBody;
// uSharp: how soft a tongue's edge is, a share of the sheet's half breadth: small, a tongue has a hard outline.
uniform float uSharp;
// uShape: the sheet's half breadth and its height as it stands now, metres, and how much slimmer than short it
// stands now (1 at the evening setting). uTongue: the breadth of the ground a large tongue stands on and a small
// one, metres; how fast a tongue's half breadth grows down from its point, metres a metre; how fast a tongue
// grows and sinks, a second.
// uTall: the tallest large tongue and the tallest small one, shares of the sheet's height; the least share of
// its height a tongue sinks to; how late its side turns in to its point.
uniform vec3 uShape;
uniform vec4 uTongue, uTall;
// uLick: the breadth of ground one lick rises over, metres; a lick's length, a share of the sheet's height; its
// half breadth over its length; how many lives it has a second. uRises: how high over the sheet's foot a lick is
// born and how far it climbs in one life, shares of the sheet's height.
uniform vec4 uLick;
uniform vec2 uRises;
${NOISE}
// The flame is a gathering of tongues that stand on the wood. A tongue is a leaf: broadest at its foot, its sides
// upright low and slanting in to a point. It is as broad as a fixed share of its own height (twice uTongue.z
// over uTall.w at its foot), so a small tongue has the form of a large one. Along the sheet each stretch of ground holds one tongue, tall in the sheet's
// middle and low toward its sides, and each grows and sinks by its own time on the app's clock. Told here: how
// far a place lies inside the nearest tongue, metres across; under 0 it lies outside them all.
float tongues(vec2 q, float ground, float tall, float seed) {
  float deep = -1.0;
  // The ground is laid out from the sheet's middle, and no stretch of it is broader than the sheet's half
  // breadth: a narrow sheet still holds a tongue in its middle.
  ground = min(ground, uShape.x);
  float at = floor(q.x / ground + 0.5);
  for (int k = -2; k <= 2; k++) {
    float i = at + float(k);
    vec2 own = h22(vec2(i * 0.731 + seed, seed * 1.37 + 0.5));
    float mid = (i + 0.6 * (own.x - 0.5)) * ground;
    float m = mid / uShape.x;
    float high = tall * uShape.y * max(1.0 - m * m, 0.0) * mix(uTall.z, 1.0, vnoise(vec2(i * 3.17 + seed, uTime * uTongue.w + own.y * 10.0)));
    // Its half breadth at this height: none at the point, growing fastest there and ever slower toward the foot
    // (uTall.w: at 2 evenly, over 2 the side turns in to the point later and stands upright longer).
    // The height is held at zero from below: a power of a number under zero has no defined answer, and at a
    // sheet's lowest edge the height can be told a hair under it.
    float under = max(q.y, 0.0) / max(high, 0.0001);
    deep = max(deep, uTongue.z * uShape.z * high / uTall.w * (1.0 - pow(under, uTall.w)) - abs(q.x - mid));
  }
  return deep;
}
// The licks: slim flames that rise out of the gathering between and beside its points and part from it. A lick
// is round below and pointed above. It lives one life after another on the app's clock: in each it is born as
// nothing at a place of its own, grows, climbs and thins to nothing again, so none comes or goes at once. Told
// here as for the tongues: how far a place lies inside the nearest lick, metres across.
float licks(vec2 q, float seed) {
  float deep = -1.0;
  float ground = min(uLick.x, uShape.x);
  float at = floor(q.x / ground + 0.5);
  for (int k = -1; k <= 1; k++) {
    float i = at + float(k);
    vec2 own = h22(vec2(i * 0.917 + seed, seed * 2.11 + 3.5));
    float life = uTime * uLick.w * (0.75 + 0.5 * own.x) + own.y * 10.0;
    float born = floor(life);
    float age = life - born;
    vec2 now = h22(vec2(i * 1.37 + seed + born * 0.173, born * 0.611 + seed * 0.7));
    float mid = (i + 0.8 * (now.x - 0.5)) * ground;
    float m = mid / uShape.x;
    // As a tongue is, a lick is tall in the sheet's middle and low toward its sides, in its length and in how
    // high it climbs.
    float stand = max(1.0 - m * m, 0.0);
    float len = uLick.y * uShape.y * stand * (0.6 + 0.4 * now.y) * smoothstep(0.0, 0.3, age) * (1.0 - age * age);
    float v = clamp((q.y - (uRises.x + uRises.y * age) * uShape.y * stand) / max(len, 0.0001), 0.0, 1.0);
    deep = max(deep, uLick.z * uShape.z * len * sqrt(v) * (1.0 - v) * 2.598 - abs(q.x - mid));
  }
  return deep;
}
void main() {
  float x = (vUv.x - 0.5) * 2.0;
  float y = vUv.y;
  // A flame rises out of the wood gathered and swells over it: at its foot a sheet has uForm.x of its breadth, at
  // the share uForm.y of its height all of it. Toward its own side a sheet fades to nothing over the share uForm.z
  // of its half breadth, so no flame ends in a straight edge.
  float gather = mix(uForm.x, 1.0, smoothstep(0.0, uForm.y, y));
  float side = 1.0 - smoothstep(1.0 - uForm.z, 1.0, abs(x));
  // Each sheet reads its own place in the noise, so no two tongues are alike.
  float n = fbm(vec2(x * 2.5 + uSeed, y * 2.2 - uTime * 1.6));
  float n2 = vnoise(vec2(x * 7.0 + 3.0 + uSeed * 1.7, y * 5.0 - uTime * 3.1));
  // Over the swell the flame narrows as it rises and leans by the noise; its tongues stand inside that breadth.
  // uBody: how broad the body is in its sheet, and how much of its white heat it loses by its top. uRise: how
  // fine across the sheet the noise is that sets where under the head a tongue ends.
  float width = (1.0 - y) * (0.5 + 0.5 * n) * gather * uBody.x;
  // The tongues waver sideways by a noise that climbs, more the higher; they stand inside the gathered breadth.
  float wavers = x + 0.3 * (n2 - 0.5) * y;
  vec2 q = vec2(wavers * uShape.x, y * uShape.y);
  float deep = min((width - abs(wavers)) * uShape.x, max(tongues(q, uTongue.x, uTall.x, uSeed), tongues(q, uTongue.y, uTall.y, uSeed + 11.3)));
  // A finer noise that rises with the flame: it sets where under the head a tongue ends (uReach).
  float comb = vnoise(vec2(x * uRise + uSeed * 2.3, y * 3.0 - uTime * 2.4));
  // The licks lean out from the flame's middle as they rise, and sway by a slow noise that changes with the
  // height, so they curl: they are read at the leaned place (uLean: how far out at the sheet's top, how far the
  // sway).
  float xl = x - (uLean.x * clamp(x * 3.0, -1.0, 1.0) + uLean.y * (vnoise(vec2(uSeed * 5.1 + y * 2.0, uTime * 0.9)) - 0.5)) * y;
  float all = max(deep, licks(vec2(xl * uShape.x, y * uShape.y), uSeed + 5.7));
  // A flame is white only where it is thick. uThin: how deep inside a tongue or a lick its white body begins,
  // metres, at the evening's breadth; how strong the flame is just outside that body, a share of the body's
  // light; how much deeper than its outline the body is white, metres; and what the body's own rim keeps of its
  // light. So the thin of a tongue, its flanks and its tip, is a veil: orange, the brick seen through it, coming
  // on from nothing at the tongue's edge with no outline of its own; and a lick, thinner than that everywhere,
  // is never white.
  float thin = uThin.x * uShape.z;
  float f = smoothstep(0.0, uSharp * uShape.x, all - thin) * smoothstep(0.0, 0.06, y) * side;
  float veil = clamp(all / thin, 0.0, 1.0) * smoothstep(0.0, 0.06, y) * side;
  // No tongue reaches the firebox's head: each ends in a point at or under the sheet's height uReach.x, sooner
  // where its comb is low, fading over uReach.y, so the flame's top is ragged and never cut flat.
  veil *= 1.0 - smoothstep(uReach.x - uReach.y * (2.0 - comb), uReach.x - uReach.y * (1.0 - comb), y);
  f *= 1.0 - smoothstep(uReach.x - uReach.y * (2.0 - comb), uReach.x - uReach.y * (1.0 - comb), y);
  // The body is yellow at its outline and white from uThin.z inside it, so the white gives way before a tip ends.
  vec3 c = mix(uEdge, uCore, smoothstep(0.25, 0.9, f * (1.0 - uBody.y * y)) * smoothstep(0.0, uThin.z * uShape.z, all - thin));
  float dense = f * mix(uThin.w, 1.0, f) + uThin.y * veil * (1.0 - f);
  gl_FragColor = vec4(c * dense * uBright * uFlame, 1.0);
}
`;

// A candle's flame and the glass round it are worked out toward the eye, not in the room's frame: how square a
// face is seen is all they need. aHalo is the corner of the square a flame's glow is drawn on (0 0 on the flame's
// own body); on the glass its first number is how far up the wall a point is, 0 the foot and 1 the rim.
const CANDLE_VERTEX = /* glsl */ `
attribute vec2 aHalo;
uniform vec2 uHalo;
varying vec3 vN;
varying vec3 vV;
varying vec2 vHalo;
void main() {
  vHalo = aHalo;
  vec4 at = modelViewMatrix * vec4(position, 1.0);
  // The glow's square stands at the flame's middle and faces the eye.
  if (uHalo.x > 0.0 && dot(aHalo, aHalo) > 0.0) at.xy += aHalo * uHalo.x;
  vN = normalMatrix * normal;
  vV = -at.xyz;
  gl_Position = projectionMatrix * at;
}
`;

// The flame: its heart, seen square on, is the flame's own pale colour, its rim is deeper, and it thins to nothing
// at its outline and toward its foot, where a flame is dark. The glow falls off from the middle of its square.
const CANDLE_FLAME = /* glsl */ `
precision highp float;
uniform vec2 uHalo;
uniform vec3 uHeart, uRim;
varying vec3 vN;
varying vec3 vV;
varying vec2 vHalo;
void main() {
  if (dot(vHalo, vHalo) > 0.0) {
    float away = max(1.0 - length(vHalo), 0.0);
    gl_FragColor = vec4(uRim * uHalo.y * away * away * away, 1.0);
    return;
  }
  float square = abs(dot(normalize(vN), normalize(vV)));
  gl_FragColor = vec4(mix(uRim, uHeart, smoothstep(0.25, 0.8, square)) * smoothstep(0.0, 0.45, square), 1.0);
}
`;

// The glass: clear where it is seen square on, and it shows where its wall is seen edge on, at its rim and at its
// thick foot. The rim is a thin line and shows by a share of its own (the third of uEnds); the foot shows whole.
// With the candles out it keeps a share of that.
const CANDLE_GLASS = /* glsl */ `
precision highp float;
uniform vec3 uGlass;
uniform vec4 uLook;
uniform vec3 uEnds;
uniform float uBurn;
varying vec3 vN;
varying vec3 vV;
varying vec2 vHalo;
void main() {
  float edge = pow(1.0 - min(abs(dot(normalize(vN), normalize(vV))), 1.0), uLook.y);
  float ends = max(uEnds.z * smoothstep(1.0 - uEnds.x, 1.0 - 0.5 * uEnds.x, vHalo.x), 1.0 - smoothstep(0.5 * uEnds.y, uEnds.y, vHalo.x));
  float shown = clamp(uLook.x + uLook.z * max(edge, ends), 0.0, 1.0);
  gl_FragColor = vec4(uGlass * mix(uLook.w, 1.0, uBurn), shown);
}
`;

const v3 = (c: readonly number[]): THREE.Vector3 => new THREE.Vector3(c[0], c[1], c[2]);
/** How bright a colour is to the eye, by the same weights as the renderer's (src/core/renderer.ts, luma). */
const luminance = (r: number, g: number, b: number): number => 0.2126 * r + 0.7152 * g + 0.0722 * b;
/** How saturated a colour of light is: how far its weakest channel stands under its strongest, as a share of the
 * strongest, in linear light (0 a grey, 1 a pure colour). */
export const saturationOf = (r: number, g: number, b: number): number => {
  const most = Math.max(r, g, b);
  return most > 0 ? (most - Math.min(r, g, b)) / most : 0;
};
/** The cap a colour of the tree's light gets, by how light the colour is (layers.tree.capLight and capDark). How
 * light: the colour's grey of equal light over its strongest channel. At or above capLightAt it gets capLight, at
 * or under capDarkAt it gets capDark, and between the two a straight line. */
export function capFor(r: number, g: number, b: number, caps: { capLight: number; capDark: number; capLightAt: number; capDarkAt: number }): number {
  const most = Math.max(r, g, b);
  if (most <= 0) return caps.capLight;
  const light = luminance(r, g, b) / most;
  const share = Math.min(1, Math.max(0, (light - caps.capDarkAt) / (caps.capLightAt - caps.capDarkAt)));
  return caps.capDark + (caps.capLight - caps.capDark) * share;
}
/** A colour of light held to a cap on its saturation (capFor): at or under the cap it is not touched; over
 * it, it is drawn toward its own grey of equal light until its saturation is the cap, so its light does not move. */
export function cappedColour(r: number, g: number, b: number, cap: number): [number, number, number] {
  const most = Math.max(r, g, b);
  const least = Math.min(r, g, b);
  if (most <= 0 || most - least <= cap * most) return [r, g, b];
  const grey = luminance(r, g, b);
  const share = (cap * grey) / (most - least - cap * (most - grey));
  return [grey + share * (r - grey), grey + share * (g - grey), grey + share * (b - grey)];
}

/** The room's group as the page holds it for the study tool, and the same group as this file remembers it, so
 * that a room which is left takes back its own hand-over and never a later room's. Nothing in the app reads what the
 * page holds: it is for tools/room-views.mjs alone. */
const page = globalThis as { __CTB_ROOM_GROUP?: unknown };
let handed: unknown = null;
export function handToPage(group: unknown): void {
  handed = group;
  page.__CTB_ROOM_GROUP = group;
}
export function takeFromPage(group: unknown): void {
  if (handed !== group) return;
  handed = null;
  page.__CTB_ROOM_GROUP = undefined;
}

/** The share of the tree's light the room keeps beside its lamps, for the lamps' light as the room draws it (0 with
 * the lights out, lampsRule's curve of the slider otherwise). The picture with the lights out is exposed for the
 * tree alone, and the two with the lamps on for the lamps, so the tree's layer stands whole in a dark room and at
 * a share of that beside lamps at the evening setting or above. Between the two it runs on a straight line, so as
 * the lamps fade no place in the room can leave the span between its two ends. The lamps, the fire, the window
 * and the light made by rule keep one weight in every state, so as the tree's glow grows the room can only gain
 * light, by the glow's own line. */
export function treeBesideLamps(lamps: number): number {
  return 1 + (roomSettings.living.baked.beside.tree - 1) * lampsOn(lamps);
}

/** Of that share, what the ceiling, the chimney's stone and the drapes keep beside the lamps, in that order: 1 with
 * the lamps out, the settings' shares at the evening setting and above, on the same straight line between. */
export function treeBesideLampsAt(lamps: number): [number, number, number] {
  const at = roomSettings.living.baked.besidePlaces;
  const on = lampsOn(lamps);
  return [1 + (at.ceiling - 1) * on, 1 + (at.stone - 1) * on, 1 + (at.cloth - 1) * on];
}

/** What the hearth stone's front and its ends keep of the tree's baked light beside the lamps, of the share the
 * room keeps: 1 with the lamps out, the settings' share at the evening setting and above, on the same straight
 * line between. */
export function treeBesideLampsOnSlabFace(lamps: number): number {
  return 1 + (roomSettings.living.baked.besidePlaces.slabFace - 1) * lampsOn(lamps);
}

/** The plaster walls' fall toward the ceiling as the room draws it at this level of the lamps: the share at the
 * ceiling and the reach under it, metres. The settings' pair for lamps out at 0, their pair for evening at the
 * evening setting and above, each number on the same straight line between. */
export function wallFallAt(lamps: number): [number, number] {
  const { evening, out } = roomSettings.living.baked.wallFall;
  const on = lampsOn(lamps);
  return [out.ceiling + (evening.ceiling - out.ceiling) * on, out.reach + (evening.reach - out.reach) * on];
}

/** The straight line treeBesideLamps runs on, by itself: 0 with the lamps out, 1 at the evening setting and at
 * every setting above it. */
export function lampsOn(lamps: number): number {
  return Math.min(1, Math.max(0, lamps / lampsAtEvening()));
}

/** A cupboard's doors, the one measure the mesh and the drawing share (metres): a door's foot over the floor, its
 * top under the cupboard's own top, the gap at each side of a door, and the case's margin left and right. */
export const CUPBOARD_DOOR = { foot: 0.1, under: 0.06, gap: 0.005, margin: 0.04 } as const;

/** The doors of a case that stands from lo to hi along the wall: how many, the pitch from door to door, and
 * where the first begins. An even number, each about bookcase.door wide. */
export function cupboardDoors(lo: number, hi: number): { doors: number; wide: number; first: number } {
  const doors = Math.max(2, 2 * Math.round((hi - lo) / (2 * roomSettings.living.bookcase.door)));
  return { doors, wide: (hi - lo - 2 * CUPBOARD_DOOR.margin) / doors, first: lo + CUPBOARD_DOOR.margin };
}

/** The fire's own line, the one place of its law: 0 with the lamps out, 1 from the page's Dark stop
 * (layers.fire.wholeFromLamps) upward. Up to the film's lights out (layers.fire.lowUpToLamps) it is the line the
 * tree's share runs on (lampsOn), as it was; from there it rises straight, in the lamps' own light, to the whole
 * at the Dark stop, so nothing jumps. The fire's value, its flame's size, breadth and licks, its glow, the coals
 * and the logs' tops all run on it from their low state to their evening one, so a room at Dark keeps Evening's
 * fire and a fire does not grow when the lamps are turned up. */
export function fireBurns(lamps: number): number {
  const at = roomSettings.living.layers.fire;
  const whole = pow(at.wholeFromLamps, lampsRule.curve);
  const foot = pow(at.lowUpToLamps, lampsRule.curve);
  if (lamps >= whole) return 1;
  if (lamps <= foot) return lampsOn(lamps);
  return lampsOn(foot) + (1 - lampsOn(foot)) * ((lamps - foot) / (whole - foot));
}

/** The lamps' light as the room draws it at the evening setting. */
export function lampsAtEvening(): number {
  return pow(roomSettings.living.baked.beside.lampsAt, lampsRule.curve);
}

/** The second drape's share of the first's rest light: the tree's light come round the room on its face over the
 * same on the first drape's face, both as the pack measured them on the bake (livingLight.ts). A new bake moves it. */
export function drapeRoundShare(): number {
  const round = roomSettings.living.windowNearer.on ? LIVING_TREE_ROUND_NEAR : LIVING_TREE_ROUND;
  return round['drape 2 face'] / round['drape 1 face'];
}
/** The four files of one set of light sheets, and the light a full texel of each stands for. */
export type SheetFiles = Record<'fire' | 'tree' | 'lamps' | 'window', { readonly file: string; readonly range: number }>;
/** The baked light the room reads: where each piece lies on the sheet, whether the sheets were baked from this very
 * room, and the four files. The first set is the plan of the rule's (livingLight.ts). With the window drawn nearer
 * the tree (windowNearer) it is the second set's, baked of the room as drawn then, the window moved and both drapes
 * as drawn (livingLightNear.ts, bake b24); the two lie side by side and the word alone chooses. */
export function bakedLight(ruled: RoomPlan): { sheet: LightSheet; fits: boolean; files: Record<'fire' | 'tree' | 'lamps' | 'window', { readonly file: string; readonly range: number }> } {
  const near = roomSettings.living.windowNearer;
  if (!near.on) return { sheet: lightSheet(ruled), fits: lightKey(ruled) === LIVING_LIGHT_KEY, files: LIVING_LIGHT };
  const drawn = planDrawn(ruled, near);
  const c = clothDrawn(roomSettings.living.curtain, near);
  const broad = broadDrawn(roomSettings.living.curtain.broad, near);
  return { sheet: lightSheet(drawn, c, broad), fits: lightKey(drawn, c, broad) === LIVING_LIGHT_NEAR_KEY, files: LIVING_LIGHT_NEAR };
}
/** The smaller copy of the set the room reads (bakedLight), which it reads at low: the same bake packed at half the
 * side (livingLightSmall.ts for the first set, livingLightNearSmall.ts for the second), its layout the full set's
 * and its ranges its own. Null where the settings name no smaller side (baked.sheetAtLow 0), or another than the
 * copy's: the full sheets are read at every level then. */
export function bakedLightSmall(): SheetFiles | null {
  const atLow = roomSettings.living.baked.sheetAtLow as number;
  if (!roomSettings.living.windowNearer.on) return atLow === LIVING_LIGHT_SMALL_SIZE ? LIVING_LIGHT_SMALL : null;
  return atLow === LIVING_LIGHT_NEARSMALL_SIZE ? LIVING_LIGHT_NEARSMALL : null;
}
/** What a drape needs for its baked light: that it has places of its own on the sheet, which way its wall runs,
 * the middle between the two drapes along it (the first drape's three places before it, the second's past it), and
 * its folds. No window, no drapes: the cloth keeps the rule. */
function drapeLight(plan: RoomPlan): Record<string, { value: unknown }> {
  // The plan is the plan as drawn; the cloth's settings and the broader drape are taken as drawn too (windowDrawn.ts).
  const near = roomSettings.living.windowNearer;
  const c = clothDrawn(roomSettings.living.curtain, near);
  const broad = broadDrawn(roomSettings.living.curtain.broad, near);
  const over0 = roomSettings.living.curtain.over;
  const hung = drapesOf(plan, c);
  const none = { uDrapePiece: { value: -1 }, uDrapeAlong: { value: new THREE.Vector3(0, 0, 1) }, uDrapeFree: { value: new THREE.Vector3(0, 0, 0) }, uCloth: { value: new THREE.Vector2(1, 1) }, uClothRest: { value: new THREE.Vector2(1, 0) }, uClothRound: { value: 1 }, uClothTone: { value: new THREE.Vector2(1, 1) }, uClothFold: { value: new THREE.Vector2(1, 1) }, uClothNear: { value: new THREE.Vector2(0, 1) }, uDrapeGlass: { value: new THREE.Vector2(0, 1) }, uThread: { value: new THREE.Vector4(1, 1, 1, 0) } };
  if (hung.length === 0) return none;
  const wall = hung[0]!.wall;
  const from = Math.min(...hung.map((d) => d.from));
  const to = Math.max(...hung.map((d) => d.to));
  const a = onWallOf(wall, 0, 0, 0);
  const b = onWallOf(wall, 1, 0, 0);
  // The window the drapes hang by, along the wall. With no window there the cloth takes none of the flank's light.
  const glass = plan.openings.find((o) => o.name === 'window' && o.wall === wall);
  // With the drape past the window hung broader (curtain.broad) the window's far edge for the cloth is where that
  // cloth's own free edge now hangs, as far inside it as the plain drape's edge lies inside the opening's.
  // With the window drawn nearer the tree (windowNearer) the same holds at the other drape's free edge.
  const win = glass && broad.on ? { from: glass.from + c.over - over0, to: Math.max(glass.from + 2 * c.over, glass.to - broad.over + over0) } : glass;
  return {
    uClothNear: { value: win ? new THREE.Vector2(c.cloth.near[0], c.cloth.near[1]) : new THREE.Vector2(0, 1) },
    uDrapeGlass: { value: win ? new THREE.Vector2(win.from, win.to) : new THREE.Vector2(0, 1) },
    uDrapePiece: { value: DRAPE_REGION },
    uDrapeAlong: { value: new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]) },
    uDrapeFree: { value: new THREE.Vector3(from, to, (from + to) / 2) },
    uCloth: { value: new THREE.Vector2(c.cloth.away, c.cloth.valley) },
    uClothRest: { value: new THREE.Vector2(c.cloth.direct, c.cloth.rest) },
    uClothRound: { value: drapeRoundShare() },
    uClothTone: { value: new THREE.Vector2(c.cloth.tone[0], c.cloth.tone[1]) },
    uClothFold: { value: new THREE.Vector2(c.cloth.ridge, c.cloth.curve) },
    uThread: { value: new THREE.Vector4(c.thread.mark[0], c.thread.mark[1], c.thread.mark[2], c.thread.on ? c.thread.strength : 0) },
  };
}


/**
 * The light the mantel's greens stand in: the tree's own (the look settings' living room light, read as it stands),
 * with the fire's colour alone scaled. The beam lies between the fire and the bough.
 */
export function greensLight(): NeedleLight {
  const own = lookSettings.roomLight.living;
  const share = roomSettings.living.greens.fire;
  // The fire is the first of the four there; were it moved, the name's type would stop this line.
  const [fire, lamps, window, right] = own.lights;
  const named: 'fire' = fire.name;
  const light: typeof own = { ...own, lights: [{ ...fire, name: named, colour: [fire.colour[0] * share, fire.colour[1] * share, fire.colour[2] * share] as Rgb }, lamps, window, right] };
  return light;
}

/**
 * The share of its light each of the mantel's greens is drawn in, one number a shoot in the order of `shoots`
 * (seven numbers a shoot, as layGreens hands them), by how open the shoot stands to the room. A shoot is covered
 * by the shoots whose middles lie over it or before it within the settings' `open.within` metres, each counted
 * softly by its distance and by how squarely it lies over or before; a shoot whose own way points up or out to
 * the room takes more. It is had from the records alone, with no chance in it, so neighbours take alike.
 */
export function greensOpen(shoots: Float32Array): Float32Array {
  const O = roomSettings.living.greens.open;
  const n = shoots.length / 7;
  const mid = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) mid[i] = shoots[((i / 3) | 0) * 7 + (i % 3)]! + shoots[((i / 3) | 0) * 7 + 3 + (i % 3)]! * shoots[((i / 3) | 0) * 7 + 6]! * 0.5;
  return Float32Array.from({ length: n }, (_, i) => {
    let cover = 0;
    for (let j = 0; j < n; j++) {
      const dx = mid[j * 3]! - mid[i * 3]!, dy = mid[j * 3 + 1]! - mid[i * 3 + 1]!, dz = mid[j * 3 + 2]! - mid[i * 3 + 2]!;
      const far = dx * dx + dy * dy + dz * dz;
      const near = 1 - far / (O.within * O.within);
      if (near > 0 && dy + dz > 0) cover += near * near * (dy + dz) / Math.sqrt(2 * far);
    }
    const faces = Math.min(1, Math.max(0, 0.5 + 0.5 * (shoots[i * 7 + 4]! + shoots[i * 7 + 5]!) * Math.SQRT1_2));
    return O.rest + (1 - O.rest) * (1 - O.way + O.way * faces) / (1 + cover / O.cover);
  });
}

/**
 * The lay of the mantel's greens for the fir's own shoots: seven numbers a shoot (its foot, its way at unit
 * length, its length in metres) in the room group's frame. `lo` and `hi` are the beam's corners in the plan's
 * measure. In this order: a thin rope along the beam's front edge, a body behind it that stands as high as the
 * settings' top line, a fringe that hangs over the front between the candle pairs, and a tail at each end.
 * A shoot lies across the hero's line of sight, turned from it by no more than the settings say, so that its far
 * card is seen from beside. No shoot ends inside the beam, the stone behind it or a candle's glass.
 */
export function layGreens(plan: RoomPlan, lo: readonly number[], hi: readonly number[]): Float32Array {
  const G = roomSettings.living.greens;
  const C = roomSettings.living.candles;
  const out: number[] = [];
  const rad = Math.PI / 180;
  const wide = hi[0]! - lo[0]!;
  // Across the hero's line of sight, and along it toward the lens, level, in the plan's measure.
  const turn = roomTurn(plan);
  const across = [turn.cos, 0, turn.sin];
  const toLens = [-turn.sin, 0, turn.cos];
  const lengthOf = (h: number): number => G.long[0] + (G.long[1] - G.long[0]) * h;
  // The top line: metres over the beam's top at a share of its length.
  const topAt = (f: number): number => {
    const line = G.top;
    if (f <= line[0]![0]) return line[0]![1];
    for (let i = 1; i < line.length; i++) {
      if (f <= line[i]![0]) {
        const k = (f - line[i - 1]![0]) / (line[i]![0] - line[i - 1]![0] || 1);
        return line[i - 1]![1] + (line[i]![1] - line[i - 1]![1]) * k;
      }
    }
    return line[line.length - 1]![1];
  };
  // The candles' glasses, as rounds on the beam's top.
  const glasses = C.along.map((f, i) => ({ x: lo[0]! + f * wide, z: (lo[2]! + hi[2]!) / 2 + C.out, r: C.glasses[i]![0] + 0.006, top: hi[1]! + C.glasses[i]![1] + 0.006 }));
  // What stands behind and beside the beam: the breast and the two bookcases.
  const solid = plan.boxes.filter((b) => b.name === 'hearth' || b.name === 'bookshelf left' || b.name === 'bookshelf right');
  const blocked = (foot: number[], way: number[], len: number): boolean => {
    for (let k = 1; k <= 6; k++) {
      const at = [foot[0]! + (way[0]! * len * k) / 6, foot[1]! + (way[1]! * len * k) / 6, foot[2]! + (way[2]! * len * k) / 6];
      // The beam, and the stone and the shelves behind and beside it.
      if (at[0]! > lo[0]! - 0.004 && at[0]! < hi[0]! + 0.004 && at[1]! < hi[1]! + 0.001 && at[1]! > lo[1]! - 0.004 && at[2]! < hi[2]! + 0.001) return true;
      for (const b of solid) {
        if (Math.abs(at[0]! - b.at[0]) < b.size[0] / 2 + 0.01 && Math.abs(at[1]! - b.at[1]) < b.size[1] / 2 + 0.01 && Math.abs(at[2]! - b.at[2]) < b.size[2] / 2 + 0.01) return true;
      }
      for (const g of glasses) {
        const dx = at[0]! - g.x;
        const dz = at[2]! - g.z;
        if (at[1]! < g.top && dx * dx + dz * dz < g.r * g.r) return true;
      }
    }
    return false;
  };
  const put = (foot: number[], way: number[], len: number): void => {
    const size = Math.sqrt(way[0]! * way[0]! + way[1]! * way[1]! + way[2]! * way[2]!) || 1;
    out.push(...fromTrunk(plan, [foot[0]!, foot[1]!, foot[2]!]), way[0]! / size, way[1]! / size, way[2]! / size, len);
  };
  // A shoot lying across the line of sight: `side` 1 runs to the right and out to the room, -1 to the left and back;
  // `rise` is the share of its way that goes up.
  const lying = (side: number, rise: number, swing: number): number[] => {
    const flat = Math.sqrt(Math.max(0, 1 - rise * rise));
    const c = cos(swing);
    const s = sin(swing);
    return [side * flat * (across[0]! * c + toLens[0]! * s), rise, side * flat * (across[2]! * c + toLens[2]! * s)];
  };
  // A lying shoot is laid the way it is asked; where that ends in the beam, the stone or a glass it is laid the
  // other way, and where that fails too it stands up (a body shoot) or hangs before the beam's face (a rope shoot).
  const lay = (foot: number[], side: number, rise: number, swing: number, len: number, last = 0.95): void => {
    let way = lying(side, rise, swing);
    if (blocked(foot, way, len)) way = lying(-side, Math.max(rise, 0.05), swing);
    if (blocked(foot, way, len)) way = lying(side, last, swing);
    put(foot, way, len);
  };
  // The rope along the front edge: low and flat, its feet at the edge itself so that it sits on the beam, and
  // thicker toward the left end. Shoots that run out to the room droop over the edge, deeper between the pairs,
  // where they cross the fringe.
  for (let i = 0; i < G.edge; i++) {
    const f = Math.min(1, Math.max(0, pow((i + 0.5) / G.edge, G.edgeLeft) + 0.008 * (hash01(i, 74) - 0.5)));
    const side = hash01(i, 75) < G.outward ? 1 : -1;
    const h = hash01(i, 72);
    const droop = f > G.swag.from && f < G.swag.to ? G.droopSwag : G.droop;
    const rise = side > 0 ? droop[0] + (droop[1] - droop[0]) * h : G.droop[1] * h;
    const swing = (hash01(i, 71) - 0.5) * 2 * G.swing * rad;
    lay([lo[0]! + f * wide, hi[1]! + G.inset.edgeLift[0] + (G.inset.edgeLift[1] - G.inset.edgeLift[0]) * hash01(i, 76), hi[2]! - G.inset.edge + 0.004 * (hash01(i, 77) - 0.5)], side, rise, swing, lengthOf(hash01(i, 73)), -0.9);
  }
  // The body behind the rope: more shoots where the top line stands higher, each rising toward it.
  const steps = 400;
  const weight: number[] = [];
  let all = 0;
  for (let k = 0; k < steps; k++) {
    // The left end is weighted, so its mass is made of more shoots and not of height before the candles.
    all += Math.max(0, topAt((k + 0.5) / steps) - G.low) * ((k + 0.5) / steps < G.inset.endTo ? G.inset.endMore : 1);
    weight.push(all);
  }
  let step = 0;
  for (let i = 0; i < G.body; i++) {
    const want = ((i + 0.5) / G.body) * all;
    while (step < steps - 1 && weight[step]! < want) step += 1;
    const f = (step + hash01(i, 94)) / steps;
    const top = topAt(f);
    // A low tuft is made of short shoots that stand, so it stays narrow between the candles.
    const full = Math.min(1, (top - G.low) / G.tall);
    const len = G.long[0] * (0.8 + 0.2 * full) + (G.long[1] - G.long[0]) * full * hash01(i, 93);
    // At the beam's left end the mass lies over its whole depth; right of the second candle the body starts
    // behind the candle line; elsewhere it lies behind the rope.
    const depth = f < G.inset.endTo ? G.inset.end : f > G.inset.behindAt[0] && f < G.inset.behindAt[1] ? G.inset.behind : G.inset.body;
    const foot = [lo[0]! + f * wide, hi[1]! + G.lift + G.thick * (top - G.low) * hash01(i, 96), hi[2]! - depth[0] - (depth[1] - depth[0]) * hash01(i, 97)];
    // Its tip ends under the top line, more often near it than low.
    const tip = G.low * 0.6 + (top - G.needle - G.low * 0.6) * Math.sqrt(hash01(i, 92));
    const rise = Math.min(0.95, Math.max(-0.1, (hi[1]! + tip - foot[1]!) / len));
    // The mass at the left end leans away from the candles, out past the beam's end; so does the one at the right.
    lay(foot, f > G.inset.rightEnd ? 1 : hash01(i, 95) < (f < G.inset.endTo ? G.inset.endOut : 0.5) ? 1 : -1, rise, (hash01(i, 91) - 0.5) * 2 * G.swing * rad, len);
  }
  // The fringe over the front between the pairs: shoots hung before the beam's face, deepest at the middle. Each
  // leans along the beam to the left or the right by its own angle and ends at its own share of the depth, so no
  // run of neighbours hangs alike.
  for (let i = 0; i < G.front; i++) {
    const f = G.swag.from + (G.swag.to - G.swag.from) * ((i + 0.5) / G.front + (0.9 / G.front) * (hash01(i, 64) - 0.5));
    const off = (2 * (f - G.swag.from)) / (G.swag.to - G.swag.from) - 1;
    const drop = G.swag.drop[0] + (G.swag.drop[1] - G.swag.drop[0]) * (1 - off * off) * (G.swag.least + (1 - G.swag.least) * hash01(i, 62));
    const lean = G.swag.lean * hash01(i, 61) * rad;
    // A shoot hangs from inside the rope: it starts no higher over the beam's top than the rope stands.
    const len = Math.min(lengthOf(hash01(i, 63)), (drop + G.low) / cos(lean));
    const to = hash01(i, 65) < 0.5 ? 1 : -1;
    put([lo[0]! + f * wide, hi[1]! + len * cos(lean) - drop, hi[2]! + G.swag.off + 0.006 * hash01(i, 66)], [to * sin(lean), -cos(lean), 0], len);
  }
  // A tail: shoots down a line beside the beam's end, running down it and fanned across the line of sight, closer
  // to the line toward its tip.
  for (const [e, x] of [[0, lo[0]! - 0.005 - G.tailWide[0] / 2], [1, hi[0]! + 0.005 + G.tailWide[1] / 2]] as const) {
    const n = G.tails[e];
    for (let i = 0; i < n; i++) {
      const t = i / Math.max(1, n - 1);
      const len = lengthOf(t > 0.9 ? 1 : hash01(i, 81 + e));
      const about = i * 2.399963;
      // The last shoots hang straight down, so the tail ends where its drop ends.
      const open = t > 0.9 ? 0 : G.tailOpen[e] * (1 - (2 / 3) * t) * (0.35 + 0.65 * hash01(i, 83 + e)) * rad;
      const foot = [x + G.tailWide[e] * (hash01(i, 85 + e) - 0.5), hi[1]! + G.lift * (1 - t) - t * (G.drop[e] - G.long[1]), hi[2]! - 0.05 + 0.02 * (hash01(i, 87 + e) - 0.5)];
      const fan = (side: number): number[] => [sin(open) * (side * cos(about) * across[0]! + G.tailDeep * sin(about) * toLens[0]!), -cos(open), sin(open) * (side * cos(about) * across[2]! + G.tailDeep * sin(about) * toLens[2]!)];
      // Beside the beam's end no shoot points into the beam: one that would is fanned to the other side, or hangs straight.
      let way = fan(1);
      if (blocked(foot, way, len)) way = fan(-1);
      if (blocked(foot, way, len)) way = [0, -1, 0];
      put(foot, way, len);
    }
  }
  return new Float32Array(out);
}

/**
 * The triangles the room counts for its greens of `shoots` shoots at a quality level: the larger of the ruled make
 * for every shoot and the most the fir's own caps let a close lens draw at that level's detail (`detail` where the
 * scene has handed its own number, else the settings' for the level). At Low every shoot is a far card in every lens.
 */
export function greensTriangles(shoots: number, quality: RoomQuality | null, detail: number | null = null): number {
  const G = roomSettings.living.greens;
  const F = lookSettings.fraser;
  const level = quality ?? 'high';
  const ruled = shoots * G.shoot[G.ruled[level]];
  if (level === 'low') return ruled;
  const keep = F.detailLeast + (1 - F.detailLeast) * Math.min(1, Math.max(0, detail ?? G.detail[level]));
  const full = Math.min(shoots, Math.round(F.fullMost * keep));
  const lighter = Math.min(shoots - full, Math.max(0, Math.round(F.midMost * keep) - full));
  const thin = Math.min(shoots - full - lighter, Math.round(F.thinMost * keep));
  const far = shoots - full - lighter - thin;
  return Math.max(ruled, full * G.shoot.full + lighter * G.shoot.lighter + thin * G.shoot.thin + far * G.shoot.far);
}

/** The real Fireside Living Room on its plan. It answers to the same calls as the stand-in room, and to a few more. */
export function buildLivingRoom(ruled: RoomPlan): LivingRoom {
  const set = roomSettings.living;
  // The plan as drawn: the plan of the rule, and behind a word that is off the window nearer the tree
  // (windowDrawn.ts). The light sheet and its key keep the plan of the rule, as the bake has it.
  const plan = planDrawn(ruled, set.windowNearer);
  const { width, depth, height } = ROOM_SIZE;
  const t = WALL_THICKNESS;
  const far = set.beyondFront;
  const group = new THREE.Group();
  // A study tool may leave a wall out as the film does for a lens outside it (tools/room-views.mjs, the views' hide).
  if (typeof document !== 'undefined') handToPage(group);
  group.name = `room ${plan.id}`;
  group.userData = { part: 'room', room: plan.id };
  turnGroup(group, plan);
  const turned = roomTurn(plan);
  // World to the room's own frame: the turn undone.
  const turnBack = { value: new THREE.Matrix3().set(turned.cos, 0, -turned.sin, 0, 1, 0, turned.sin, 0, turned.cos) };
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const sheet = new THREE.PlaneGeometry(1, 1);
  const round = new THREE.CylinderGeometry(1, 1, 1, 14);
  const geometries: THREE.BufferGeometry[] = [unit, sheet, round];
  /**
   * A split log, one unit long along y and one unit in radius, as a cylinder is, so a size and a turn place it.
   * Bark runs round most of it and one flat face is where it was split; it has lumps, it tapers, it bends a
   * little, and its ends are ragged. Every number comes from the log's own count, so it is the same each time.
   */
  const splitLog = (count: number): THREE.BufferGeometry => {
    const sp = set.grate.split;
    const h = (a: number, b: number): number => {
      const v = sin(count * 127.1 + a * 311.7 + b * 74.7 + 1.3) * 43758.5453;
      return v - Math.floor(v);
    };
    const sides = 12;
    const rings = 7;
    const cutAt = (0.15 + 0.7 * h(90, 1)) * Math.PI;
    const flat = (i: number): boolean => {
      const a = ((i % sides) / sides) * 2 * Math.PI;
      const d = Math.abs(((a - cutAt + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
      return d < sp.cut;
    };
    const point = (i: number, j: number): number[] => {
      const a = ((i % sides) / sides) * 2 * Math.PI;
      const d = ((a - cutAt + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
      const along = j / (rings - 1);
      let r = Math.abs(d) < sp.cut ? cos(sp.cut) / cos(d) : 1 + sp.lumps * (2 * h(i % sides, j) - 1);
      r *= 1 - sp.taper * h(50, j) - (j === 0 || j === rings - 1 ? 0.12 : 0);
      const end = j === 0 ? -1 : j === rings - 1 ? 1 : 0;
      return [
        r * cos(a) + sp.bend * (2 * h(60, j) - 1),
        along - 0.5 + end * 0.04 * (2 * h(i % sides, 70) - 1),
        r * sin(a) + sp.bend * (2 * h(61, j) - 1),
      ];
    };
    const at: number[] = [];
    const normal: number[] = [];
    // A place's own measure: 0 on the bark and the split face; on a sawn end, across and up from the log's
    // middle line in radii, with 10 added across, which is how the text knows an end.
    const own: number[] = [];
    const put = (q: number[], n: number[], end = false): void => {
      at.push(q[0]!, q[1]!, q[2]!);
      normal.push(n[0]!, n[1]!, n[2]!);
      own.push(end ? 10 + q[0]! : 0, end ? q[2]! : 0);
    };
    const out = (i: number): number[] => {
      const a = ((i % sides) / sides) * 2 * Math.PI;
      return [cos(a), 0, sin(a)];
    };
    const cutOut = [cos(cutAt), 0, sin(cutAt)];
    for (let j = 0; j < rings - 1; j++) {
      for (let i = 0; i < sides; i++) {
        // The split face is flat and its edge is sharp; the bark is round.
        const face = flat(i) && flat(i + 1);
        const n0 = face ? cutOut : out(i);
        const n1 = face ? cutOut : out(i + 1);
        const [a, b, c, d] = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)];
        put(a, n0); put(c, n1); put(b, n1);
        put(a, n0); put(d, n0); put(c, n1);
      }
    }
    for (const [j, side] of [[0, -1], [rings - 1, 1]] as const) {
      const mid = [sp.bend * (2 * h(60, j) - 1), side * 0.47, sp.bend * (2 * h(61, j) - 1)];
      for (let i = 0; i < sides; i++) {
        const [a, b] = [point(i, j), point(i + 1, j)];
        if (side > 0) { put(mid, [0, 1, 0], true); put(b, [0, 1, 0], true); put(a, [0, 1, 0], true); } else { put(mid, [0, -1, 0], true); put(a, [0, -1, 0], true); put(b, [0, -1, 0], true); }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(own, 2));
    geometries.push(geometry);
    return geometry;
  };
  const materials: THREE.Material[] = [];
  let triangles = 0;
  let drawCalls = 0;
  // The mantel's greens as the fir's own shoots, where the fir's real needles are on; else nothing, and the stand-in sprigs are drawn.
  let greens: FraserTwigs | null = null;
  // The detail the scene has handed (setDetail), or nothing yet.
  let handedDetail: number | null = null;
  let greenShoots = 0;

  // The layers: one number each, shared by every surface of the room.
  const lamps = { value: 1 };
  const fire = { value: 1 };
  // The flame's size now, as a share of its sheets' size at the evening setting of the lamps.
  const flameSize: { value: number } = { value: set.flame.evening };
  // The coals' own level: the glow of the ember bed and of the logs' undersides. It is the fire's level while the
  // lamps are on; with the lamps out the coals keep a share of their evening glow (coalLow) where the fire's light
  // sinks further.
  const coals = { value: 1 };
  const coalLow = { value: set.grate.bed.low as number };
  // The share of a log's lit top that stands now: the whole with the lamps on, its own low share with them out.
  const logTop = { value: 1 };
  const logTopLow = { value: set.grate.char.low as number };
  // Where each sheet of the flame stands now (across, before the back wall) and its height as a share of the
  // tallest sheet's: a log's top is lit beside the flames' feet.
  const flameFeet = set.flame.sheets.map(() => new THREE.Vector3());
  const windowLight = { value: 1 };
  const treeGlow = { value: 1 };
  const treeSeen = { value: treeBesideLamps(1) };
  // And the three places that keep less still of it beside lamps: the ceiling, the chimney's stone, the drapes.
  const placeKeeps = { value: new THREE.Vector3(1, 1, 1) };
  const slabKeeps = { value: 1 };
  const boardsKeeps = { value: 1 };
  const wallFall = { value: new THREE.Vector2() };
  const seePlaces = (level: number): void => {
    wallFall.value.set(...wallFallAt(level));
    const [ceiling, stone, cloth] = treeBesideLampsAt(level);
    placeKeeps.value.set(ceiling, stone, cloth);
    slabKeeps.value = treeBesideLampsOnSlabFace(level);
    boardsKeeps.value = 1 + (roomSettings.living.baked.besidePlaces.boards - 1) * lampsOn(level);
  };
  seePlaces(1);
  const time = { value: 0 };
  const treeColour = { value: v3(set.layers.tree.colour) };
  // The strand's own colour as the scene hands it, for the lights mirrored in the glass.
  const bulbColour = { value: v3(set.layers.tree.strand) };
  let glassLights: THREE.Mesh | null = null;
  const rug = plan.boxes.find((b) => b.name === 'rug');
  // The armchair's own box in the room, for the shade it lays in the boards' gleam: its middle, half its depth
  // and half its width. No chair in the plan leaves the halves at 0 and the gleam whole.
  const chairBox = plan.boxes.find((b) => b.name === 'armchair');
  const stackBox = plan.boxes.find((b) => b.name === 'wood stack');
  const caseBox = plan.boxes.find((b) => b.name === 'bookshelf left');
  const caseRight = plan.boxes.find((b) => b.name === 'bookshelf right');
  const chairAt = chairBox
    ? new THREE.Vector4(chairBox.at[0] + set.armchair.place[0], chairBox.at[2] + set.armchair.place[1],
      (set.armchair.turn !== 0 ? set.armchair.own[0] : chairBox.size[0]) / 2, (set.armchair.turn !== 0 ? set.armchair.own[1] : chairBox.size[2]) / 2)
    : new THREE.Vector4(0, 0, 0, 0);
  const win = plan.openings.find((o) => o.name === 'window');
  // A place on a wall of the plan: so far along it, so high, so far into the room (less than nothing is outside).
  const onWall = (wall: 'back' | 'left' | 'right', along: number, y: number, inward: number): [number, number, number] =>
    wall === 'back' ? [along, y, inward] : wall === 'left' ? [inward, y, along] : [width - inward, y, along];
  const winAt = win ? onWall(win.wall, (win.from + win.to) / 2, (win.sill + win.head) / 2, 0.05) : [width / 2, 1.5, 0.05];
  const winIn = win ? onWall(win.wall, 0, 0, 1).map((c, i) => c - onWall(win.wall, 0, 0, 0)[i]!) : [0, 0, 1];
  // The firebox is the plan's own box: its width and its head. The fire's light comes from its middle.
  const hearthBox = plan.boxes.find((b) => b.name === 'hearth');
  const fireboxBox = plan.boxes.find((b) => b.name === 'firebox');
  const slabBox = plan.boxes.find((b) => b.name === 'hearth slab');
  const hearthFront = hearthBox ? hearthBox.at[2] + hearthBox.size[2] / 2 : 0.5;
  const slabTop = slabBox ? slabBox.at[1] + slabBox.size[1] / 2 : 0.16;
  const fb = {
    from: fireboxBox ? fireboxBox.at[0] - fireboxBox.size[0] / 2 : 1.27,
    to: fireboxBox ? fireboxBox.at[0] + fireboxBox.size[0] / 2 : 2.03,
    head: fireboxBox ? fireboxBox.at[1] + fireboxBox.size[1] / 2 : 0.86,
    depth: Math.min(set.firebox.depth, hearthFront - 0.08),
    back: hearthFront - Math.min(set.firebox.depth, hearthFront - 0.08),
  };
  const fbMid = (fb.from + fb.to) / 2;
  // The fire's own middle: the mouth's, moved by the settings' measure. The logs, the tall flames and the fire's
  // light stand by it; the iron and the bed of coals stand by the grate's own middle.
  const fireMid = fbMid + set.fireOffMiddle;
  const grateMid = fbMid + set.grate.off;
  const fireAt = [fireMid, slabTop + set.layers.fire.above, hearthFront - set.layers.fire.behind];
  const brickWay = fb.depth - set.layers.fire.behind;
  // A cheek runs from just behind the stone's face to the back, splayed in by the settings' measure.
  const cheekFront = hearthFront - 0.02;
  const cheekRun = cheekFront - fb.back;
  const cheekLong = Math.sqrt(cheekRun * cheekRun + set.firebox.splay * set.firebox.splay);
  // The log that lies nearest the mouth, for the shade it casts on the hearth stone.
  const frontLog = set.grate.logs.reduce((front, log) => (log[2] > front[2] ? log : front));
  // The baked light: read only in a browser, and only when the sheets were baked from this very plan.
  const bakedSet = bakedLight(ruled);
  const lightAt = bakedSet.sheet;
  // The far half's level is the mean of the set the room reads, so it changes with the set.
  const farLevel = set.windowNearer.on ? set.beyond.levelNear : set.beyond.level;
  // The mantel's candles: four along its top, each flame over its own wax.
  const mantelBox = plan.boxes.find((b) => b.name === 'mantel');
  // The hewn beam's marks, constants of the room's text (the settings' mantel.hewn): the checks, the two knots
  // in the front face (where along the room, how far over the face's middle line, the heart's breadth) and the
  // broadaxe's facets.
  const fixed4 = (v: number): string => v.toFixed(4);
  const hewn = set.mantel.hewn;
  const knotWord = ([along, up, wide]: number[]): string =>
    `vec3(${fixed4(mantelBox ? mantelBox.at[0] + (along! - 0.5) * mantelBox.size[0] : 0)}, ${fixed4(mantelBox ? (up! - 0.5) * mantelBox.size[1] : 0)}, ${fixed4(wide!)})`;
  const beamWords = {
    BEAM_CHECKS: `vec4(${fixed4(hewn.checks.every)}, ${fixed4(hewn.checks.wide)}, ${fixed4(hewn.checks.tone)}, ${fixed4(hewn.checks.share)})`,
    BEAM_KNOT_A: knotWord(hewn.knots[0]!),
    BEAM_KNOT_B: knotWord(hewn.knots[1]!),
    BEAM_KNOT_LOOK: `vec3(${fixed4(hewn.knotLook.heart)}, ${fixed4(hewn.knotLook.ring)}, ${fixed4(hewn.knotLook.part)})`,
    BEAM_KNOT_SPLIT: `vec3(${fixed4(hewn.knotSplit.wide)}, ${fixed4(hewn.knotSplit.reach)}, ${fixed4(hewn.knotSplit.tone)})`,
    BEAM_KNOT_EDGE: `vec2(${fixed4(hewn.knotEdge.rim)}, ${fixed4(hewn.knotEdge.rough)})`,
    BEAM_FACETS: `vec2(${fixed4(hewn.facets.long)}, ${fixed4(hewn.facets.tone)})`,
    BEAM_LINES: `vec4(${fixed4(hewn.lines.per)}, ${fixed4(hewn.lines.along)}, ${fixed4(hewn.lines.dark)}, ${fixed4(hewn.lines.from)})`,
  };
  // The hearth close to, constants of the room's text: the firebrick's grains (the settings' brickFace.specks)
  // with their own mean, the heap's sawn ends and bark (woodStack.sawn, woodStack.plates) and the fire's logs'
  // blocks and sawn ends (grate.char.warp, grate.char.end).
  const grains = set.surfaces.brickFace.specks;
  const sawn = set.woodStack.sawn;
  const plates = set.woodStack.plates;
  const logEnd = set.grate.char.end;
  const hearthWords = {
    BRICK_SPECKS: `vec4(${fixed4(grains.share)}, ${fixed4(grains.small)}, ${fixed4(grains.large)}, ${fixed4(grains.soft)})`,
    BRICK_SPECK_MEAN: speckMean(grains).toFixed(5),
    BRICK_SPECK_DRIFT: fixed4(grains.drift),
    CORD_END: `vec4(${fixed4(sawn.lane)}, ${fixed4(sawn.share)}, ${fixed4(sawn.marks)}, ${fixed4(sawn.deep)})`,
    CORD_BARK: `vec4(${fixed4(plates.round)}, ${fixed4(plates.along)}, ${fixed4(plates.furrow)}, ${fixed4(plates.relief)})`,
    CORD_BARK_LOOK: `vec4(${fixed4(plates.dark)}, ${fixed4(plates.tones)}, ${fixed4(plates.ragged)}, ${fixed4(plates.rough)})`,
    CORD_RINGS: `vec3(${fixed4(sawn.rings[0])}, ${fixed4(sawn.rings[1])}, ${fixed4(sawn.rings[2])})`,
    BARK_MAP: `vec4(${fixed4(set.woodStack.barkMap.across)}, ${fixed4(set.woodStack.barkMap.light)}, ${fixed4(set.woodStack.barkMap.hue)}, ${fixed4(set.woodStack.barkMap.relief)})`,
    BARK_MEAN: `vec3(${set.woodStack.barkMap.mean[0].toFixed(5)}, ${set.woodStack.barkMap.mean[1].toFixed(5)}, ${set.woodStack.barkMap.mean[2].toFixed(5)})`,
    END_MAP: `vec4(${fixed4(set.woodStack.endMap.mid[0])}, ${fixed4(set.woodStack.endMap.mid[1])}, ${fixed4(set.woodStack.endMap.round / set.woodStack.endMap.reach)}, ${fixed4(set.woodStack.endMap.light)})`,
    END_MEAN: `vec4(${set.woodStack.endMap.mean[0].toFixed(5)}, ${set.woodStack.endMap.mean[1].toFixed(5)}, ${set.woodStack.endMap.mean[2].toFixed(5)}, ${fixed4(set.woodStack.endMap.hue)})`,
    END_EDGE: `vec4(${fixed4(set.woodStack.endMap.edge[0])}, ${fixed4(set.woodStack.endMap.edge[1])}, ${fixed4(set.woodStack.endMap.rind[0])}, ${fixed4(set.woodStack.endMap.rind[1])})`,
    LOG_SKIN: fixed4(set.woodStack.barkMap.fire),
    LOG_GREY: fixed4(set.grate.char.grey),
    LOG_PALE: fixed4(set.grate.char.pale),
    JOINT_SHADE: `vec3(${fixed4(set.stone.rounded.on ? set.stone.rounded.bed : set.stone.bed)}, ${fixed4(set.stone.rounded.shade.over)}, ${fixed4(set.stone.rounded.on ? set.stone.rounded.shade.deep : 1)})`,
    JOINT_EASE: `vec2(${fixed4(set.stone.rounded.on ? set.stone.rounded.shade.out : 1)}, ${fixed4(lampsAtEvening())})`,
    STAIN_BEND: `vec2(${fixed4(set.fireboxSoot.stain.bend[0])}, ${fixed4(set.fireboxSoot.stain.bend[1])})`,
    CHEEK_DEEP: `vec4(${fixed4(cheekFront)}, ${fixed4(cheekRun)}, ${fixed4(set.fireboxSoot.deep.from)}, ${fixed4(set.fireboxSoot.deep.tone)})`,
    LOG_RELIEF: `vec2(${fixed4(set.grate.char.relief[0])}, ${fixed4(set.grate.char.relief[1])})`,
    LOG_CHAR: `vec3(${fixed4(set.grate.char.long)}, ${fixed4(set.grate.char.rough)}, ${fixed4(set.grate.char.grit)})`,
    BRICK_SPECK_DARK: fixed4(grains.dark),
    LOG_BLOCKS: `vec3(${fixed4(set.grate.char.warp[0])}, ${fixed4(set.grate.char.warp[1])}, ${fixed4(set.grate.char.patches)})`,
    LOG_END: `vec3(${fixed4(logEnd.colour[0])}, ${fixed4(logEnd.colour[1])}, ${fixed4(logEnd.colour[2])})`,
    LOG_END_LOOK: `vec4(${fixed4(logEnd.rings)}, ${fixed4(logEnd.deep)}, ${fixed4(logEnd.char[0])}, ${fixed4(logEnd.char[1])})`,
    LOG_END_CHECKS: `vec3(${fixed4(logEnd.checks[0])}, ${fixed4(logEnd.checks[1])}, ${fixed4(logEnd.checks[2])})`,
  };
  const candleAt = set.candles.along.map((f, i) =>
    mantelBox
      ? new THREE.Vector3(mantelBox.at[0] + (f - 0.5) * mantelBox.size[0], mantelBox.at[1] + mantelBox.size[1] / 2 + set.candles.sticks[i]![1] + set.candles.wick, mantelBox.at[2] + set.candles.out)
      : new THREE.Vector3(0, -10, 0),
  );
  const candleFlames: THREE.Mesh[] = [];
  // The candles' light: the lamps' light at the evening setting, held at every setting. With the lamps out the
  // candles are out; they come up by a smooth step over the first little of the lamps' light (the settings' wake).
  const candleLit = { value: 0 };
  // The same step by itself, 0 to 1: what the glass round a candle shows of its light.
  const candleGlow = { value: 0 };
  const lightCandles = (lampsNow: number): void => {
    const up = Math.min(1, Math.max(0, lampsNow / set.candles.wake));
    candleGlow.value = up * up * (3 - 2 * up);
    candleLit.value = lampsAtEvening() * candleGlow.value;
  };
  lightCandles(lamps.value);
  const longOf = (a: readonly number[]): number => Math.sqrt(a[0]! * a[0]! + a[1]! * a[1]! + a[2]! * a[2]!);
  const unitOf = (a: readonly number[]): number[] => a.map((c) => c / (longOf(a) || 1));
  const breastAt = { x: hearthBox ? hearthBox.at[0] - hearthBox.size[0] / 2 : 0, y: hearthBox ? hearthBox.at[0] + hearthBox.size[0] / 2 : 0 };
  const baked = { value: 0 };
  const sheets: Record<'fire' | 'tree' | 'lamps' | 'window', { value: THREE.Texture | null }> = { fire: { value: null }, tree: { value: null }, lamps: { value: null }, window: { value: null } };
  const textures: THREE.Texture[] = [];
  // Settles when every light sheet has come or has failed; at once where none is asked for. It says how many
  // were asked for, came and failed, and it never rejects: a sheet that fails is counted, not thrown. A room
  // taken down before its sheets came settles then, with the sheets still on their way counted as failed: it
  // will not draw by them, and a sheet that comes later is let go at once.
  let lightSettled: (word: RoomLight) => void = () => {};
  let lightGone: () => void = () => {};
  let gone = false;
  // The waits in hand before a sheet is asked for again: ended when the room goes, so that no ask goes out after.
  const fileWaits: (() => void)[] = [];
  // The count of the room's loads, told to the page (ROOM_LOADING_EVENT): the sheets here and the materials'
  // files as they are first asked for, below. A file asked for later, on a change of level, is not in it.
  const loads = roomLoads();
  // Which set of sheets the room reads: the smaller copy at low, where there is one (bakedLight), else the full
  // set. The ranges go with the set in hand. Decision (826): at low the sheets are a quarter of the memory.
  interface SheetsTurn { files: SheetFiles; dropped: boolean; done: () => void; wait: Promise<void>; waits: (() => void)[] }
  const sheetRange = { value: new THREE.Vector4(bakedSet.files.fire.range, bakedSet.files.tree.range, bakedSet.files.lamps.range, bakedSet.files.window.range) };
  const smallSet = bakedLightSmall();
  const sheetsFor = (): SheetFiles => (quality === 'low' && smallSet ? smallSet : bakedSet.files);
  let sheetsInHand: SheetFiles | null = null;
  let sheetsFailed: SheetFiles | null = null;
  let sheetsComing: SheetsTurn | null = null;
  let askSheets: () => void = () => {};
  let swapSheets: () => Promise<void> = () => Promise.resolve();
  let lightReady: Promise<RoomLight> = Promise.resolve(NO_ROOM_LIGHT);
  if (typeof document !== 'undefined' && bakedSet.fits) {
    lightReady = new Promise<RoomLight>((done) => { lightSettled = done; });
    const word = { asked: 4, came: 0, failed: 0 };
    const settle = (came: boolean): void => {
      if (came) word.came += 1;
      else word.failed += 1;
      if (word.came + word.failed === word.asked) lightSettled(Object.freeze({ ...word }));
    };
    const NAMES = ['fire', 'tree', 'lamps', 'window'] as const;
    const loader = new THREE.TextureLoader();
    let left = 4;
    // A tool that takes pictures waits until nothing is still on its way (tools/room-views.mjs).
    const state = ((globalThis as { __CTB_ROOM_LIGHT?: { pending: number } }).__CTB_ROOM_LIGHT ??= { pending: 0 });
    state.pending += 4;
    loads.add(4);
    let asked = false;
    lightGone = (): void => {
      for (const endWait of fileWaits) endWait();
      if (sheetsComing) {
        sheetsComing.dropped = true;
        for (const endWait of sheetsComing.waits) endWait();
        sheetsComing.done();
        sheetsComing = null;
      }
      // Taken down before the sheets were asked for: nothing is on its way.
      if (!asked) {
        asked = true;
        state.pending -= 4;
      }
      if (word.came + word.failed === word.asked) return;
      word.failed = word.asked - word.came;
      lightSettled(Object.freeze({ ...word }));
    };
    const lay = (t: THREE.Texture): void => {
      t.colorSpace = THREE.NoColorSpace;
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
    };
    const rangesOf = (files: SheetFiles): void => {
      sheetRange.value.set(files.fire.range, files.tree.range, files.lamps.range, files.window.range);
    };
    // The first asks, at the end of the task that built the room, when the scene has told its level: the smaller
    // set at low, the full one else.
    askSheets = (): void => {
      if (asked) return;
      asked = true;
      const first = sheetsFor();
      for (const name of NAMES) {
        // A sheet that fails is asked for again (askRoomFile); it is counted as failed only when its last ask failed.
        fileWaits.push(askRoomFile<THREE.Texture>((came, failed) => { loader.load(`./world/rooms/${first[name].file}`, came, undefined, failed); }, (t) => {
          if (gone) {
            state.pending -= 1;
            loads.settle();
            t.dispose();
            return;
          }
          lay(t);
          textures.push(t);
          sheets[name].value = t;
          left -= 1;
          state.pending -= 1;
          if (left === 0) {
            rangesOf(first);
            sheetsInHand = first;
            baked.value = 1;
          }
          settle(true);
          loads.settle();
          // A level told while they came: the other set is asked for now, and ready() waits for it.
          if (left === 0 && sheetsFor() !== first) mapsWait = Promise.all([mapsWait, swapSheets()]);
        }, () => { state.pending -= 1; if (!gone) settle(false); loads.settle(); }, () => gone));
      }
    };
    // A change of level that asks for the other set: its four are asked for and the set in hand stays drawn until
    // all four are there, then the room swaps and lets the old ones go. A set of which a file failed its last ask
    // is not asked for again; the set in hand stays. A change taken back before the four came drops them.
    swapSheets = (): Promise<void> => {
      if (gone || !sheetsInHand) return Promise.resolve();
      const want = sheetsFor();
      if (sheetsComing) {
        if (sheetsComing.files === want) return sheetsComing.wait;
        sheetsComing.dropped = true;
        for (const endWait of sheetsComing.waits) endWait();
        sheetsComing.done();
        sheetsComing = null;
      }
      if (want === sheetsInHand || want === sheetsFailed) return Promise.resolve();
      let done: () => void = () => {};
      const wait = new Promise<void>((settled) => { done = settled; });
      const turn: SheetsTurn = { files: want, dropped: false, done, wait, waits: [] };
      sheetsComing = turn;
      state.pending += 4;
      const got: Partial<Record<(typeof NAMES)[number], THREE.Texture>> = {};
      let leftNow = 4;
      const settleTurn = (): void => {
        leftNow -= 1;
        state.pending -= 1;
        if (leftNow > 0) return;
        if (gone || turn.dropped) {
          for (const name of NAMES) got[name]?.dispose();
          return;
        }
        sheetsComing = null;
        if (NAMES.every((name) => got[name] !== undefined)) {
          for (const name of NAMES) {
            const old = sheets[name].value;
            if (old) {
              old.dispose();
              const at = textures.indexOf(old);
              if (at >= 0) textures.splice(at, 1);
            }
            const t = got[name] as THREE.Texture;
            textures.push(t);
            sheets[name].value = t;
          }
          rangesOf(want);
          sheetsInHand = want;
        } else {
          for (const name of NAMES) got[name]?.dispose();
          sheetsFailed = want;
        }
        done();
      };
      for (const name of NAMES) {
        turn.waits.push(askRoomFile<THREE.Texture>((came, failed) => { loader.load(`./world/rooms/${want[name].file}`, came, undefined, failed); }, (t) => {
          if (gone || turn.dropped) {
            t.dispose();
            settleTurn();
            return;
          }
          lay(t);
          got[name] = t;
          settleTurn();
        }, settleTurn, () => gone || turn.dropped));
      }
      return wait;
    };
  }
  // A measured material: two files, its colour and its form (the normal with the roughness), read only in a
  // browser. Until both have come, and if either fails, the surface is drawn by rule as before. The room's ready()
  // waits for them as it does for the light sheets, so the first frame is the same on every load. A room taken
  // down before they came waits no longer, and a file that comes later is let go at once. The breast's stones
  // have one, and the floor's boards.
  // Which size is read: the one the settings name for the level the scene told by setQuality, or the full set
  // until it tells one. The files are asked for at the end of the task that built the room, so a scene that tells
  // the level right after building never has a file of another level read. On a later change of level the room
  // asks for the other size and keeps drawing the set in hand until both new files are there, then swaps and
  // lets the old ones go. A change taken back before its files came drops them: they are let go as they come.
  // A file that fails is asked for again, three asks in all (askRoomFile). A size that failed after that is not
  // asked for again; the set in hand, if any, stays drawn.
  interface MapsTurn { size: number; colour: number; dropped: boolean; done: () => void; wait: Promise<void>; waits: (() => void)[] }
  interface Maps {
    name: 'stone' | 'boards' | 'rug' | 'leather' | 'spines' | 'bark' | 'logend' | 'flag';
    files: number;
    maps: readonly ('colour' | 'form')[];
    held: { on: { value: number }; size: { value: number }; colour: { value: THREE.Texture | null }; form: { value: THREE.Texture | null } };
    inHand: number;
    inHandColour: number;
    failed: number;
    failedColour: number;
    coming: MapsTurn | null;
  }
  const laid: Maps[] = [];
  let quality: RoomQuality | null = null;
  const material = (name: Maps['name'], files: number, maps: Maps['maps'] = ['colour', 'form']): Maps['held'] => {
    const held = { on: { value: 0 }, size: { value: 0 }, colour: { value: null as THREE.Texture | null }, form: { value: null as THREE.Texture | null } };
    laid.push({ name, files, maps, held, inHand: 0, inHandColour: 0, failed: 0, failedColour: 0, coming: null });
    return held;
  };
  const ask = (m: Maps): Promise<void> => {
    // The rug has one file, its colour, in a size of its own for each level (rug.file); until a level is told it
    // reads the size named there for that.
    // The hearth stone's sheet has one size and is read at High only (and until a level is told): at Medium and
    // Low it is not asked for.
    const size = m.files <= 0 ? 0 : m.name === 'rug' ? (quality === null ? m.files : set.rug.file[quality]) : m.name === 'flag' ? (quality === null || quality === 'high' ? m.files : 0) : quality === null ? m.files : set.materialSets[quality];
    // The boards' colour alone has a larger file for High (surfaces.boardsMap.colourAtHigh); the form stays the
    // set's, and so does every file of a room that was told no level or another one.
    const colour = size > 0 && m.name === 'boards' && quality === 'high' && set.surfaces.boardsMap.colourAtHigh > 0 ? set.surfaces.boardsMap.colourAtHigh : size;
    if (m.coming) {
      if (m.coming.size === size && m.coming.colour === colour) return m.coming.wait;
      m.coming.dropped = true;
      for (const endWait of m.coming.waits) endWait();
      m.coming.done();
      m.coming = null;
    }
    if (size <= 0 || (size === m.inHand && colour === m.inHandColour) || (size === m.failed && colour === m.failedColour)) return Promise.resolve();
    let done: () => void = () => {};
    const wait = new Promise<void>((settled) => { done = settled; });
    const turn: MapsTurn = { size, colour, dropped: false, done, wait, waits: [] };
    m.coming = turn;
    const state = ((globalThis as { __CTB_ROOM_LIGHT?: { pending: number } }).__CTB_ROOM_LIGHT ??= { pending: 0 });
    state.pending += m.maps.length;
    // The files of the first asks are in the count told to the page; each settles there once, come or failed.
    const counted = !loads.begun;
    loads.add(m.maps.length);
    const loader = new THREE.TextureLoader();
    const got: { colour: THREE.Texture | null; form: THREE.Texture | null } = { colour: null, form: null };
    let left = m.maps.length;
    const settle = (): void => {
      left -= 1;
      state.pending -= 1;
      if (counted) loads.settle();
      if (left > 0) return;
      if (gone || turn.dropped) {
        got.colour?.dispose();
        got.form?.dispose();
        return;
      }
      m.coming = null;
      if (m.maps.every((map) => got[map] !== null)) {
        for (const old of [m.held.colour.value, m.held.form.value]) {
          if (!old) continue;
          old.dispose();
          const at = textures.indexOf(old);
          if (at >= 0) textures.splice(at, 1);
        }
        for (const map of m.maps) textures.push(got[map] as THREE.Texture);
        m.held.colour.value = got.colour;
        m.held.form.value = got.form;
        m.held.on.value = 1;
        m.held.size.value = colour;
        m.inHand = size;
        m.inHandColour = colour;
      } else {
        got.colour?.dispose();
        got.form?.dispose();
        m.failed = size;
        m.failedColour = colour;
      }
      done();
    };
    for (const map of m.maps) {
      // A file that fails is asked for again (askRoomFile); the material is marked failed only when a last ask failed.
      turn.waits.push(askRoomFile<THREE.Texture>((came, failed) => { loader.load(`./assets/rooms/living-${m.name}-${map}-${map === 'colour' ? colour : size}.webp`, came, undefined, failed); }, (t) => {
        if (gone || turn.dropped) {
          t.dispose();
          settle();
          return;
        }
        t.colorSpace = map === 'colour' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        // A material repeats over its surface; the rug's file is laid once and ends at its edge.
        t.wrapS = m.name === 'rug' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
        t.wrapT = m.name === 'rug' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.magFilter = THREE.LinearFilter;
        t.anisotropy = 8;
        got[map] = t;
        settle();
      }, settle, () => gone || turn.dropped));
    }
    return wait;
  };
  const askAll = (): Promise<unknown> => Promise.all(laid.map(ask));
  let mapsBegun = false;
  let mapsWait: Promise<unknown> = Promise.resolve();
  const mapsGone = (): void => {
    for (const m of laid) {
      if (!m.coming) continue;
      m.coming.dropped = true;
      for (const endWait of m.coming.waits) endWait();
      m.coming.done();
      m.coming = null;
    }
  };
  const stoneMaps = material('stone', set.stone.map.files);
  const boardsMaps = material('boards', set.surfaces.boardsMap.files);
  // The rug's file. If it does not come after its asks the rug stays drawn by rule, as it was before the file:
  // one rug, never a hole. A level told later asks for that level's size and the rug in hand stays until it comes.
  const rugMaps = material('rug', set.rug.file.untold, ['colour']);
  // The armchair's hide: a measured leather. If it does not come the hide stays drawn by rule.
  const hideMaps = material('leather', set.armchair.hide.map.files);
  // The heap's logs: a measured bark (the fire's logs take it too) and a measured sawn end, its colour alone.
  // Where a file does not come the bark and the ends stay drawn by rule.
  const barkMaps = material('bark', set.woodStack.barkMap.files);
  const endMaps = material('logend', set.woodStack.endMap.files, ['colour']);
  // The books' spines: one drawn sheet. If it does not come the spines stay drawn by rule.
  const spineMaps = material('spines', set.bookcase.spine.sheet.files, ['form']);
  // The hearth stone's sheet, behind its word: with the word off no file is asked for at any level. If it does
  // not come the hearth stone stays drawn by rule.
  const flagMaps = material('flag', set.stone.flagSheet.on ? set.stone.flagSheet.files : 0, ['form']);
  const flagWord = (drawn: boolean): string => (drawn && set.stone.flagSheet.on ? '1' : '0');
  const flagSheet = `vec2(${set.stone.flagSheet.across.toFixed(4)}, ${set.stone.flagSheet.near.toFixed(4)})`;
  // The top under the sheet, behind a word of its own: the broad read's share on the flags' upward faces. With
  // the word off the share is 1.
  const flagTop = set.stone.flagSheet.on && set.stone.flagSheet.top.on ? set.stone.flagSheet.top.tone.toFixed(4) : '1.0000';
  const flagLook = `vec4(${set.stone.flagSheet.tone.toFixed(4)}, ${set.stone.flagSheet.nearTone.toFixed(4)}, ${set.stone.flagSheet.relief.toFixed(4)}, ${set.stone.flagSheet.nearRelief.toFixed(4)})`;
  if (typeof document !== 'undefined') {
    mapsWait = Promise.resolve().then(() => {
      mapsBegun = true;
      if (gone) return undefined;
      askSheets();
      const asked = askAll();
      // Every file the room waits for is asked for by now: the page is told how many, and then each as it settles.
      loads.begin();
      return asked;
    });
  }
  const shared = {
    uTurnBack: turnBack,
    uOff: { value: new THREE.Vector3(plan.tree[0], 0, plan.tree[1]) },
    uRoom: { value: new THREE.Vector3(width, height, depth) },
    uLamps: lamps, uFire: fire, uWindow: windowLight, uTree: treeGlow, uTime: time,
    uLampAt: { value: set.layers.lamps.lights.map((l) => v3(l.at)) },
    uLampCol: { value: set.layers.lamps.lights.map((l) => v3(l.colour)) },
    uUp: { value: v3(set.layers.lamps.up) },
    uDown: { value: v3(set.layers.lamps.down) },
    uFireAt: { value: v3(fireAt) },
    uFireCol: { value: v3(set.layers.fire.colour) },
    uFireBounce: { value: v3(set.layers.fire.bounce) },
    uWaver: { value: new THREE.Vector2(...set.layers.fire.waver) },
    uWinAt: { value: v3(winAt) },
    uWinIn: { value: v3(winIn) },
    uWinCol: { value: v3(set.layers.window.colour) },
    uWinBounce: { value: v3(set.layers.window.bounce).multiplyScalar(set.baked.bounce.window) },
    uTreeAt: { value: new THREE.Vector3(plan.tree[0], set.layers.tree.height, plan.tree[1]) },
    uTreeCol: treeColour,
    uStone: { value: new THREE.Vector2(...set.surfaces.stoneSize) },
    uSoot: { value: new THREE.Vector2(slabTop + (fb.head - slabTop) * set.firebox.sootFrom, fb.head + 0.04) },
    uCorner: { value: new THREE.Vector2(set.corner.dark, set.corner.reach) },
    uUnder: { value: new THREE.Vector2(set.underTree.dark, set.underTree.reach) },
    uMortar: { value: v3(set.surfaces.mortar) },
    uBedLight: { value: set.stone.rounded.on ? set.stone.rounded.bedLight : set.stone.bedLight },
    uRugBlue: { value: v3(set.surfaces.rugBlue) },
    uRugRose: { value: v3(set.rug.rose) },
    uRugCream: { value: v3(set.rug.cream) },
    uRugGold: { value: v3(set.rug.gold) },
    uRugPlum: { value: v3(set.rug.plum) },
    uRugBands: { value: new THREE.Vector4(...set.rug.bands) },
    uRugFigure: { value: new THREE.Vector4(set.rug.span, set.rug.cell, set.rug.wear, set.rug.blotch) },
    uRugReach: { value: new THREE.Vector4(set.rug.corner[0], set.rug.corner[1], set.rug.breaks, set.rug.accents) },
    uRugKin: { value: v3(set.rug.kin) },
    uRugTassel: { value: new THREE.Vector3(set.rug.tassel[0], set.rug.tassel[1], set.rug.white) },
    uRugColour: rugMaps.colour, uRugOn: rugMaps.on,
    uHideColour: hideMaps.colour, uHideForm: hideMaps.form, uHideOn: hideMaps.on,
    uSpinesForm: spineMaps.form, uSpinesOn: spineMaps.on,
    uBarkColour: barkMaps.colour, uBarkForm: barkMaps.form, uBarkOn: barkMaps.on,
    uEndColour: endMaps.colour, uEndOn: endMaps.on,
    uCordBark: { value: v3(set.woodStack.bark) },
    uCordEnd: { value: v3(set.woodStack.end) },
    uCord: { value: new THREE.Vector4(set.woodStack.ring, set.woodStack.wander, set.woodStack.crack, set.woodStack.rind) },
    uCordLook: { value: new THREE.Vector4(set.woodStack.ringDepth, set.woodStack.heart, set.woodStack.tones, set.woodStack.unseen) },
    uCordTorn: { value: new THREE.Vector2(set.woodStack.torn[0], set.woodStack.torn[1]) },
    uCordPale: { value: new THREE.Vector2(set.woodStack.pale[0], set.woodStack.pale[1]) },
    uHeapFoot: { value: stackBox ? new THREE.Vector3(stackBox.at[0], stackBox.at[2] + stackBox.size[2] / 2 + set.woodStack.foot.out, set.woodStack.foot.share) : new THREE.Vector3() },
    uCase: { value: caseBox ? new THREE.Vector4(caseBox.at[0] + caseBox.size[0] / 2 + 0.001, caseBox.at[2] + caseBox.size[2] / 2 + 0.06, caseBox.at[2] + caseBox.size[2] / 2 + set.bookcase.beside.before, set.bookcase.beside.share) : new THREE.Vector4() },
    uGilt: { value: new THREE.Vector4(set.bookcase.gilt.every, set.bookcase.gilt.wide, set.bookcase.gilt.over, set.bookcase.gilt.share) },
    uGiltCol: { value: v3(set.bookcase.gilt.colour) },
    uCasePaint: { value: v3(set.bookcase.paint) },
    uCaseRight: { value: caseRight ? new THREE.Vector4(caseRight.at[0] - caseRight.size[0] / 2 - 0.001, caseRight.at[0] + caseRight.size[0] / 2 + 0.001, caseRight.at[2] + caseRight.size[2] / 2 + 0.06, set.bookcase.besideTree.share) : new THREE.Vector4(0, 0, 0, 1) },
    uCaseRightPaint: { value: v3(set.bookcase.paintRight) },
    uSpine: { value: new THREE.Vector4(set.bookcase.spine.edge, set.bookcase.spine.leather, set.bookcase.spine.band.wide, set.bookcase.spine.panel.share) },
    uSpineBand: { value: new THREE.Vector2(set.bookcase.spine.band.light, set.bookcase.spine.band.shade) },
    uSpinePanel: { value: new THREE.Vector4(set.bookcase.spine.panel.from, set.bookcase.spine.panel.to, set.bookcase.spine.panel.inset, set.bookcase.spine.panel.over) },
    uSpineMark: { value: new THREE.Vector2(set.bookcase.spine.panel.rule, set.bookcase.spine.panel.letters) },
    uSpineGloss: { value: new THREE.Vector3(set.bookcase.spine.gloss.cloth, set.bookcase.spine.gloss.leather, set.bookcase.spine.gloss.power) },
    uSpineLabel: { value: set.bookcase.spine.labels.map((c) => v3(c)) },
    uDoors: { value: ['bookshelf left', 'bookshelf right'].map((name) => {
      const b = plan.boxes.find((o) => o.name === name);
      if (!b) return new THREE.Vector4(0, 1, 0, 0);
      const d = cupboardDoors(b.at[0] - b.size[0] / 2, b.at[0] + b.size[0] / 2);
      return new THREE.Vector4(d.first, d.wide, d.doors, b.at[2] + b.size[2] / 2);
    }) },
    uDoorForm: { value: new THREE.Vector4(CUPBOARD_DOOR.foot, set.bookcase.cupboard - CUPBOARD_DOOR.under, set.bookcase.rail, CUPBOARD_DOOR.gap) },
    uDoorShade: { value: new THREE.Vector4(set.bookcase.doorShade.panel, set.bookcase.doorShade.rail, set.bookcase.doorShade.contact, set.bookcase.doorShade.reach) },
    uDoorUnder: { value: new THREE.Vector2(set.bookcase.doorShade.under, set.bookcase.doorShade.underReach) },
    uEmber: { value: v3(set.flame.ember) },
    uBed: { value: new THREE.Vector4(set.grate.bed.grain, set.grate.bed.glow, set.grate.bed.lump.deep, set.grate.bed.lump.red) },
    uSpill: { value: new THREE.Vector2(hearthFront + set.grate.bed.thinFrom, fb.back + set.grate.bed.to * fb.depth) },
    uLump: { value: new THREE.Vector4(set.grate.bed.lump.char, set.grate.bed.lump.rim, set.grate.bed.lump.from, set.grate.bed.lump.whole) },
    uMouthTop: { value: new THREE.Vector3(hearthFront, fb.head, set.layers.fire.lip) },
    uBeam: { value: mantelBox ? new THREE.Vector4(mantelBox.at[1], mantelBox.size[1], mantelBox.at[2], mantelBox.size[2]) : new THREE.Vector4(0, 1, 0, 1) },
    uBeamGrain: { value: set.mantel.grain },
    // A plank of the material ends once in each repeat. The run starts so that this end lies half a repeat from
    // the middle of the beam's face, off the beam: no butt joint shows in a beam of one piece.
    uBeamPlank: { value: set.mantel.planks.map(([plank, end], i) => new THREE.Vector2(plank, end + 0.5 - (mantelBox ? mantelBox.at[i === 2 ? 2 : 0] : 0) / set.surfaces.boardsMap.across)) },
    uRugSize: { value: new THREE.Vector4(rug ? rug.size[0] / 2 : 1, rug ? rug.size[2] / 2 : 1, set.rug.fringe, set.rug.knot) },
    uBoard: { value: set.surfaces.board },
    uGloss: { value: set.surfaces.floorGloss },
    uGleamOfTree: { value: set.surfaces.floorGleamOfTree },
    uGleamOfWindow: { value: set.surfaces.floorGleamOfWindow },
    uFloorPower: { value: set.surfaces.floorGleamNarrow },
    uBrickFire: { value: set.layers.fire.onBrick },
    uBrickSize: { value: new THREE.Vector2(set.surfaces.brickSize[0], set.surfaces.brickSize[1]) },
    uBrickFace: { value: new THREE.Vector4(set.surfaces.brickFace.tones[0], set.surfaces.brickFace.tones[1], set.surfaces.brickFace.burnt[0], set.surfaces.brickFace.burnt[1]) },
    uBrickGrain: { value: new THREE.Vector4(set.surfaces.brickFace.grain[0], set.surfaces.brickFace.grain[1], set.surfaces.brickFace.grain[2], set.surfaces.brickFace.speckle[0]) },
    uBrickLay: { value: new THREE.Vector3(set.surfaces.brickFace.wander[0], set.surfaces.brickFace.wander[1], set.surfaces.brickFace.speckle[1]) },
    uBrickWear: { value: new THREE.Vector4(set.surfaces.brickJoint.round, set.surfaces.brickJoint.waver[0], set.surfaces.brickJoint.waver[1], set.surfaces.brickJoint.waver[2]) },
    uBrickEnd: { value: new THREE.Vector2(set.surfaces.brickFace.end[0], set.surfaces.brickFace.end[1]) },
    // The back's nearest brick stands the firebox's depth less the fire's own setback from the fire: there the
    // faster falling light is held at what the room's rule gave.
    uBrickHold: { value: (brickWay * brickWay + set.layers.fire.brickSoft) / (brickWay * brickWay + 0.25) },
    uBrickLook: { value: new THREE.Vector4(set.surfaces.brickJoint.tone, set.surfaces.brickJoint.wide, set.surfaces.brickJoint.relief, set.layers.fire.brickSoft) },
    uBrickRoom: { value: set.layers.fire.brickRoom },
    // The white body's colour on the brick: the fire's colour mixed toward the flame's core colour at the fire's
    // own red, told as green's and blue's gain; then a cheek's share over the line's, and what the back keeps
    // under the head.
    uBrickBody: {
      value: new THREE.Vector4(
        1 + set.layers.fire.bodyOnBrick.white * ((set.flame.core[1] / set.flame.core[0]) * (set.layers.fire.colour[0] / set.layers.fire.colour[1]) - 1),
        1 + set.layers.fire.bodyOnBrick.white * ((set.flame.core[2] / set.flame.core[0]) * (set.layers.fire.colour[0] / set.layers.fire.colour[2]) - 1),
        set.layers.fire.bodyOnBrick.cheek,
        set.fireboxSoot.back.head,
      ),
    },
    // The back's soot begins at the foot of the flame's tall sheet: the brick over a fire is in soot from the fire up.
    uBackSoot: { value: new THREE.Vector4(set.fireboxSoot.back.tone, slabTop + set.flame.sheets[0]!.foot * (fb.head - slabTop), set.fireboxSoot.back.rise, set.fireboxSoot.back.band) },
    uCheek: { value: new THREE.Vector2(set.fireboxSoot.cheek, set.layers.fire.cheekBody) },
    uFlameSize: flameSize,
    uCoals: coals,
    uCoalLow: coalLow,
    uLogTop: logTop,
    uLogTopLow: logTopLow,
    uFlameFeet: { value: flameFeet },
    // The tall sheet of the flame, the first: its foot and its height in the room at the evening setting.
    uFollow: { value: new THREE.Vector3(set.layers.fire.brickFollow, slabTop + set.flame.sheets[0]!.foot * (fb.head - slabTop), set.flame.sheets[0]!.high * (fb.head - slabTop)) },
    uPulse: { value: new THREE.Vector2(set.grate.bed.pulse.deep, set.grate.bed.pulse.beat) },
    // The front log, the one nearest the mouth, as the hearth stone's shade: where it lies on the grate, as built.
    uLog: { value: new THREE.Vector4(fireMid + frontLog[0], slabTop + set.grate.up + 0.012 + frontLog[1], fb.back + frontLog[2], frontLog[3]) },
    uLogLie: { value: new THREE.Vector2((frontLog[4] * cos(frontLog[5])) / 2, sin(frontLog[5]) / cos(frontLog[5])) },
    // The stain's two ends: along the cheek from the mouth (a share of the cheek's length) and up from the hearth
    // stone (a share of the mouth's height), told to the surface by its depth and its height in the room.
    uStain: { value: new THREE.Vector4(
      (cheekFront - set.fireboxSoot.stain.from[0] * cheekRun) * cheekLong / cheekRun, slabTop + set.fireboxSoot.stain.from[1] * (fb.head - slabTop),
      (cheekFront - set.fireboxSoot.stain.to[0] * cheekRun) * cheekLong / cheekRun, slabTop + set.fireboxSoot.stain.to[1] * (fb.head - slabTop)) },
    uStainLook: { value: new THREE.Vector3(set.fireboxSoot.stain.tone, set.fireboxSoot.stain.wide, cheekLong / cheekRun) },
    uStainEdge: { value: new THREE.Vector4(set.fireboxSoot.stain.foot, set.fireboxSoot.stain.footWide, set.fireboxSoot.stain.edge[0], set.fireboxSoot.stain.edge[1]) },
    uCandleAt: { value: candleAt },
    uCandleCol: { value: v3(set.candles.colour).multiplyScalar(set.candles.strength) },
    uCandleReach: { value: set.candles.strength > 0 ? set.candles.reach : 0 },
    uCandleLit: candleLit,
    uWaxLit: { value: v3(set.candles.waxGlow) },
    // The glow's own colour, deeper than the candles': light that has gone through wax. It does not hang on the
    // strength fitted for the stone.
    uWaxCol: { value: v3(set.candles.waxGlowColour) },
    uSheen: { value: set.surfaces.floorSheen },
    uBaked: baked,
    uSheetFire: sheets.fire, uSheetTree: sheets.tree, uSheetLamps: sheets.lamps, uSheetWindow: sheets.window,
    uSheetSide: { value: lightAt.side },
    uRake: { value: set.baked.rake },
    uLampRake: { value: set.baked.lampRake },
    uStoneLamps: { value: set.baked.stoneLamps },
    uSideBounce: { value: set.baked.sideBounce },
    uStoneBump: { value: set.stone.fine },
    uStoneColour: stoneMaps.colour, uStoneForm: stoneMaps.form, uStoneOn: stoneMaps.on, uStoneAcross: { value: set.stone.map.across },
    uFlagForm: flagMaps.form, uFlagOn: flagMaps.on,
    uStoneLook: { value: new THREE.Vector4(set.stone.map.light, set.stone.map.hue, set.stone.rounded.on ? set.stone.rounded.relief : set.stone.map.relief, set.stone.map.shine) },
    uStoneMean: { value: new THREE.Vector4(...set.stone.map.mean, set.stone.map.rough) },
    uBoardsColour: boardsMaps.colour, uBoardsForm: boardsMaps.form, uBoardsOn: boardsMaps.on, uBoardsCut: { value: set.surfaces.boardsMap.cut },
    uBoardsEnds: { value: set.surfaces.boardsMap.ends },
    uBoardsSize: boardsMaps.size,
    uBoardsFine: { value: new THREE.Vector3(set.surfaces.boardsMap.fine.strength, set.surfaces.boardsMap.fine.across, set.surfaces.boardsMap.fine.along) },
    uBoardsSeam: { value: new THREE.Vector3(set.surfaces.boardsMap.seam.from, set.surfaces.boardsMap.seam.dark, set.surfaces.boardsMap.seam.dull) },
    uBoardsLay: { value: new THREE.Vector4(set.surfaces.boardsMap.planks, set.surfaces.boardsMap.across, set.surfaces.boardsMap.tone, set.surfaces.boardsMap.first) },
    uBoardsLook: { value: new THREE.Vector4(set.surfaces.boardsMap.light, set.surfaces.boardsMap.hue, set.surfaces.boardsMap.relief, set.surfaces.boardsMap.shine) },
    uBoardsMean: { value: new THREE.Vector4(...set.surfaces.boardsMap.mean, set.surfaces.boardsMap.rough) },
    uFine: { value: new THREE.Vector2(...set.stone.flag.fine) },
    uCleft: { value: new THREE.Vector4(set.stone.flag.cleft.cell[0], set.stone.flag.cleft.cell[1], set.stone.flag.cleft.share, set.stone.flag.cleft.sway) },
    uCleftLong: { value: new THREE.Vector3(...set.stone.flag.cleft.long) },
    uCleftWay: { value: new THREE.Vector4(set.stone.flag.cleft.turn[0], set.stone.flag.cleft.turn[1], set.stone.flag.cleft.hook[0], set.stone.flag.cleft.hook[1]) },
    uCleftLook: { value: new THREE.Vector4(set.stone.flag.cleft.wide[0], set.stone.flag.cleft.wide[1], set.stone.flag.cleft.tone[0], set.stone.flag.cleft.tone[1]) },
    uCleftForm: { value: new THREE.Vector3(set.stone.flag.cleft.ends[0], set.stone.flag.cleft.ends[1], set.stone.flag.cleft.uneven) },
    uSheenOf: { value: v3(set.surfaces.floorSheenOf) },
    uSheetLampTint: { value: v3(set.baked.lampTint) },
    uTreeOnThings: { value: set.layers.tree.onThings },
    uTreeBounce: { value: set.layers.tree.bounce * set.baked.bounce.tree },
    uChairShine: { value: set.armchair.shine },
    uHide: { value: new THREE.Vector4(set.armchair.hide.patch[0], set.armchair.hide.patch[1], set.armchair.hide.grain[0], set.armchair.hide.grain[1]) },
    uKnit: { value: new THREE.Vector4(set.armchair.knit.cables, set.armchair.knit.hem, set.armchair.knit.twist, set.armchair.knit.stitch) },
    uKnitStrand: { value: new THREE.Vector4(set.armchair.knit.strand[0], set.armchair.knit.strand[1], set.armchair.knit.strand[2], set.armchair.knit.stitches) },
    uKnitLook: { value: new THREE.Vector4(set.armchair.knit.ribs, set.armchair.knit.tone[0], set.armchair.knit.tone[1], set.armchair.knit.bump) },
    uCrease: { value: new THREE.Vector4(set.armchair.hide.crease[0], set.armchair.hide.crease[1], set.armchair.hide.crease[2], set.armchair.hide.crease[3]) },
    uHideLook: { value: new THREE.Vector3(set.armchair.hide.gleam[0], set.armchair.hide.gleam[1], set.armchair.hide.gleam[2]) },
    uHideRoom: { value: new THREE.Vector3(set.armchair.hide.room[0], set.armchair.hide.room[1], set.armchair.hide.room[2]) },
    uHideLap: { value: new THREE.Vector3(set.armchair.hide.lap[0], set.armchair.hide.lap[1], set.armchair.hide.lap[2]) },
    uHideSide: { value: new THREE.Vector2(set.armchair.hide.upright[0], set.armchair.hide.upright[1]) },
    uHideTip: { value: new THREE.Vector2(set.armchair.hide.tip[0], set.armchair.hide.tip[1]) },
    uHideWay: { value: new THREE.Vector2(cos((-set.armchair.turn * Math.PI) / 180), sin((-set.armchair.turn * Math.PI) / 180)) },
    uChairAt: { value: chairAt },
    uChairTall: { value: new THREE.Vector3(set.armchair.foot, set.armchair.armTop, set.armchair.shade) },
    uChairFoot: { value: new THREE.Vector3(set.armchair.low[0], set.armchair.low[1], set.armchair.low[2]) },
    uPaintShine: { value: new THREE.Vector2(set.surfaces.paintShine[0], set.surfaces.paintShine[1]) },
    uPaneEdge: { value: v3(set.sash.edge.colour) },
    ...drapeLight(plan),
    uFireReach: { value: new THREE.Vector3(set.baked.fireReach[0], set.baked.fireReach[1], set.baked.fireReach[2]) },
    uSheetFireCol: { value: set.baked.fireColour ? v3(set.baked.fireColour) : v3(set.layers.fire.colour).divideScalar(Math.max(set.layers.fire.colour[0], 0.001)) },
    uSheetRange: sheetRange,
    uSheetGain: { value: new THREE.Vector4(set.baked.gain.fire, set.baked.gain.tree, set.baked.gain.lamps, set.baked.gain.window) },
    uTreeSeen: treeSeen,
    uPlaceKeeps: placeKeeps,
    uLampFill: { value: new THREE.Vector3(set.baked.fillDark.down, set.baked.fillDark.upright, set.baked.fillDark.up) },
    uFillOver: { value: new THREE.Vector3(set.baked.fillDark.overMantel.ceiling, set.baked.fillDark.overMantel.across[0], set.baked.fillDark.overMantel.across[1]) },
    uFillPlaster: { value: new THREE.Vector3(set.baked.fillOnPlaster.upright, set.baked.fillOnPlaster.foot, set.baked.fillOnPlaster.corner) },
    uWallFall: wallFall,
    uLampFillFront: { value: new THREE.Vector2(set.baked.fillDark.front, set.baked.fillDark.frontAt) },
    uFar: { value: new THREE.Vector2(set.beyond.from, set.beyond.ease) },
    uFarLevel: { value: [v3(farLevel.fire), v3(farLevel.tree), v3(farLevel.lamps), v3(farLevel.window)] },
    uCeilingTakes: { value: new THREE.Vector4(set.baked.ceiling.tree, set.baked.ceiling.pivot, set.baked.ceiling.power, set.baked.ceiling.window) },
    uLampFillTint: { value: v3(set.baked.fillDark.tint) },
    uBreast: { value: new THREE.Vector4(breastAt.x, breastAt.y, hearthFront, slabTop) },
    uSlab: { value: slabBox ? new THREE.Vector3(slabBox.at[0] - slabBox.size[0] / 2, slabBox.at[0] + slabBox.size[0] / 2, slabBox.at[2] + slabBox.size[2] / 2) : new THREE.Vector3(-1000, 1000, 1000) },
    uSlabFace: { value: set.stone.slabFace.lamps },
    uSlabKeeps: slabKeeps,
    uBoardsKeeps: boardsKeeps,
    uKerbGrain: { value: new THREE.Vector4(set.stone.slabFace.grain.dark, set.stone.slabFace.grain.blotches, set.stone.slabFace.grain.sand, set.stone.slabFace.grain.grains) },
    uKerbMortar: { value: new THREE.Vector2(0.0005, KERB_MORTAR + KERB_SHADE + 0.0002) },
    // The mouth's two sides, how high the flags stand over the slab's top and how far the breast's stones stand
    // out of its face: the last two are read off the stones as they are laid, below.
    uFlags: { value: new THREE.Vector4(fb.from + 0.01, fb.to - 0.01, 0.03, 0.1) },
    uChar: { value: new THREE.Vector4(set.grate.char.blocks, set.grate.char.top, set.grate.char.crack, set.grate.char.glow) },
    uLogLook: { value: new THREE.Vector4(set.grate.char.round[0], set.grate.char.round[1], set.grate.char.under[0], set.grate.char.under[1]) },
    uLogTint: { value: v3(set.grate.char.tint) },
    uLogLit: { value: new THREE.Vector3(set.grate.char.far, set.grate.char.reach[0], set.grate.char.reach[1]) },
    // The soot before the mouth reaches a share of the way from the stone's face to the hearth stone's front edge.
    uAsh: { value: new THREE.Vector4(set.stone.ash.darkest, set.stone.ash.reach * (slabBox ? slabBox.at[2] + slabBox.size[2] / 2 - hearthFront : 0.3), set.stone.ash.past, set.stone.ash.uneven) },
    uRegAt: { value: lightAt.regions.map((g) => v3(g.at)) },
    uRegU: { value: lightAt.regions.map((g) => v3(unitOf(g.u))) },
    uRegV: { value: lightAt.regions.map((g) => v3(unitOf(g.v))) },
    uRegFacing: { value: lightAt.regions.map((g) => v3(g.facing)) },
    uRegSheet: { value: lightAt.regions.map((g) => new THREE.Vector2(g.sheet[0], g.sheet[1])) },
    uRegSize: { value: lightAt.regions.map((g) => new THREE.Vector2(longOf(g.u), longOf(g.v))) },
  };
  // A study tool may try a value on the page before it is written into roomSettings.ts (tools/room-views.mjs, --set).
  if (typeof document !== 'undefined') (globalThis as { __CTB_ROOM_UNIFORMS?: unknown }).__CTB_ROOM_UNIFORMS = shared;
  const colourOf: Record<Kind, Rgb> = {
    plaster: set.surfaces.plaster, floor: set.surfaces.floor, stone: set.surfaces.stone, brick: set.surfaces.brick,
    darkPaint: set.surfaces.darkPaint, timber: set.surfaces.timber, leather: set.surfaces.leather, rug: set.surfaces.rug,
    ceiling: set.surfaces.ceiling, log: [0.05, 0.035, 0.025], cordwood: set.woodStack.wood, book: [1, 1, 1], linen: set.surfaces.linen, fieldstone: [1, 1, 1], joint: set.stone.jointColour, mortar: set.stone.rounded.on ? set.stone.rounded.mortar : set.stone.mortar, fir: set.garland.colour, knit: set.surfaces.knit, ember: [0.03, 0.026, 0.022], joinery: [1, 1, 1], beam: set.mantel.colour, wax: set.candles.wax,
  };
  // The right case's front faces by height (bookcase.frontRight), as the text reads it.
  const caseFront = `vec3(${set.bookcase.cupboard.toFixed(4)}, ${(set.bookcase.cupboard + set.bookcase.frontRight.over).toFixed(4)}, ${(caseRight ? set.bookcase.frontRight.gain : 1).toFixed(4)})`;
  const caseBoards = `vec2(${((caseRight ? caseRight.at[2] + caseRight.size[2] / 2 : 0) - BOARD_BACK / 2).toFixed(4)}, ${(caseRight ? set.bookcase.frontRight.boards : 1).toFixed(4)})`;
  // The right case's head evenly lit (bookcase.mouldedRight.even), as the text reads it, with the moulding's word.
  const caseEvenOn = set.bookcase.mouldedRight.on && caseRight ? '1' : '0';
  const caseHigh = caseRight ? caseRight.at[1] + caseRight.size[1] / 2 : 0;
  const caseFore = caseRight ? caseRight.at[2] + caseRight.size[2] / 2 : 0;
  const caseLip = caseHigh - 2 * set.bookcase.board - set.bookcase.joineryRight.crown.under;
  const mouldedSet = set.bookcase.mouldedRight;
  const caseEven = `vec4(${(caseLip - mouldedSet.bead[0] + 0.0005).toFixed(4)}, ${(caseFore - set.bookcase.joineryRight.stileDeep - 0.001).toFixed(4)}, ${mouldedSet.even.turn.toFixed(4)}, ${(caseFore - mouldedSet.bead[1] - 0.001).toFixed(4)})`;
  const caseLines = `vec3(${(caseHigh - mouldedSet.fillet[0]).toFixed(4)}, ${(caseHigh - mouldedSet.fillet[0] + mouldedSet.fillet[1] + mouldedSet.cove[0]).toFixed(4)}, ${caseLip.toFixed(4)})`;
  const caseLine = `vec2(${mouldedSet.even.line[0].toFixed(5)}, ${mouldedSet.even.line[1].toFixed(4)})`;
  // The boards' mirror (surfaces.floorMirror), as the text reads it: the tree's and the fire's strength, the polish's
  // softness and what a board gives back seen straight on; a board's own lie and polish; the two bodies' measures.
  const fm = set.surfaces.floorMirror;
  // The three that carry its strengths, drawn or not drawn: not drawn they are what the word off gives (no
  // strength, no lean, and the whole of the fire's broad gleam kept).
  const mirrorWords = (drawn: boolean): { FLOOR_MIRROR: string; FLOOR_LIE: string; FLOOR_POOL: string } => ({
    FLOOR_MIRROR: `vec4(${(drawn ? fm.tree : 0).toFixed(4)}, ${(drawn ? fm.fire : 0).toFixed(4)}, ${fm.soft.toFixed(4)}, ${fm.straight.toFixed(4)})`,
    FLOOR_LIE: `vec3(${(drawn ? fm.lean : 0).toFixed(4)}, ${(drawn ? fm.uneven : 0).toFixed(4)}, ${fm.tint.toFixed(4)})`,
    FLOOR_POOL: `vec2(${(drawn ? fm.pool : 1).toFixed(4)}, ${fm.fireTall.toFixed(4)})`,
  });
  const floorMirror = mirrorWords(fm.on).FLOOR_MIRROR;
  const floorLie = mirrorWords(fm.on).FLOOR_LIE;
  const floorPool = mirrorWords(fm.on).FLOOR_POOL;
  // The wall under the window's sill (underSill in the settings): the board's two ends along the right wall and its
  // underside. With no window on the right wall nothing is shaded and the tree's light is kept whole.
  const sillOf = plan.openings.find((o) => o.wall === 'right');
  const underSill = sillOf ? `vec3(${(sillOf.from - 0.03).toFixed(4)}, ${(sillOf.to + 0.03).toFixed(4)}, ${(sillOf.sill - 0.04).toFixed(4)})` : 'vec3(0.0, 0.0, -1.0)';
  const underShade = `vec4(${set.underSill.dark.toFixed(4)}, ${set.underSill.reach.toFixed(4)}, ${set.underSill.treeKeeps.toFixed(4)}, ${set.underSill.feather.toFixed(4)})`;
  // The drape past the window (curtain.cloth.second): the drawn cloth's two ends along its wall, the end over the
  // glass first, and its own numbers. With no such drape the far end is set a metre past the room, so nothing is
  // across it.
  const clothAs = clothDrawn(set.curtain, set.windowNearer);
  const past = drapesDrawn(plan, clothAs, broadDrawn(set.curtain.broad, set.windowNearer)).filter((d) => plan.openings.some((o) => o.name === 'window' && o.wall === d.wall && d.to > o.to));
  const second = set.curtain.cloth.second;
  const drapeSecond = `vec4(${(past[0] ? past[0].from : 99).toFixed(4)}, ${(past[0] ? past[0].to : 100).toFixed(4)}, ${second.crease[0].toFixed(4)}, ${second.crease[1].toFixed(4)})`;
  const drapeSecondLight = `vec3(${second.lamps[0].toFixed(4)}, ${second.lamps[1].toFixed(4)}, ${second.far.toFixed(4)})`;
  const floorEdge = `vec2(${fm.seam[0].toFixed(4)}, ${fm.seam[1].toFixed(4)})`;
  // The window wall in the boards' mirror (surfaces.floorMirrorWall): its share, the skirting's top, the plan's
  // clearance round the trunk and where the wall starts along its length, and the plaster's own colour. Off by its word the share is 0 and the text draws nothing of it.
  const fw = set.surfaces.floorMirrorWall;
  // The right case stands in the corner of the window wall where its end comes within a board's width of that
  // wall: the wall is then given back from the case's front on (its box's front and the crown before it, as
  // uCaseRight has it), and from the back wall where no case stands there.
  const wallFrom = caseRight && caseRight.at[0] + caseRight.size[0] / 2 > ROOM_SIZE.width - set.surfaces.board ? caseRight.at[2] + caseRight.size[2] / 2 + 0.06 : 0;
  const floorWall = `vec4(${(fw.on ? fw.share : 0).toFixed(4)}, ${set.skirting.high.toFixed(4)}, ${TREE_CLEARANCE.toFixed(4)}, ${wallFrom.toFixed(4)})`;
  // The plaster seen from near (surfaces.plasterNear): the nook's shade, the broad change of tone and the tooth,
  // with where the back wall's furniture ends and how far it stands out. Off by its word every share is 0.
  const pn = set.surfaces.plasterNear;
  const front = (b: { at: readonly number[]; size: readonly number[] } | undefined): number => (b ? b.at[2]! + b.size[2]! / 2 : 0);
  const top = (b: { at: readonly number[]; size: readonly number[] } | undefined): number => (b ? b.at[1]! + b.size[1]! / 2 : 0);
  // The tree's pool on the plaster and the ceiling (surfaces.treePool). Off by its word the share is 0 and the
  // even wash stands whole.
  const tp = set.surfaces.treePool;
  const treePool = `vec3(${(tp.on ? tp.by : 0).toFixed(4)}, ${tp.from.toFixed(4)}, ${tp.to.toFixed(4)})`;
  const treePoolUp = `vec3(${tp.low.toFixed(4)}, ${tp.high.toFixed(4)}, ${tp.beside.toFixed(4)})`;
  const plasterNook = `vec3(${(pn.on ? pn.nook[0] : 0).toFixed(4)}, ${pn.nook[1].toFixed(4)}, ${pn.wallTop.toFixed(4)})`;
  const plasterUneven = `vec2(${(pn.on ? pn.uneven[0] : 0).toFixed(4)}, ${pn.uneven[1].toFixed(4)})`;
  const plasterTooth = `vec4(${(pn.on ? pn.tooth.fine[0] : 0).toFixed(4)}, ${pn.tooth.fine[1].toFixed(4)}, ${(pn.on ? pn.tooth.coarse[0] : 0).toFixed(4)}, ${pn.tooth.coarse[1].toFixed(4)})`;
  const reliefWord = (drawn: boolean): string => (drawn && pn.on && pn.relief.on ? '1' : '0');
  const ironWord = (drawn: boolean): string => (drawn && (set.curtain.iron.on || set.fireIrons.on) ? '1' : '0');
  const rodIron = `vec2(${set.curtain.iron.gleam.toFixed(4)}, ${set.curtain.iron.power.toFixed(4)})`;
  const fireIrons = `vec2(${set.fireIrons.gleam.toFixed(4)}, ${set.fireIrons.power.toFixed(4)})`;
  const threadWord = (drawn: boolean): string => (drawn && set.curtain.threadNear.on ? '1' : '0');
  const hemWord = (drawn: boolean): string => (drawn && set.curtain.hem.on ? '1' : '0');
  const hemFoot = drapesOf(plan, set.curtain)[0]?.bottom ?? 0;
  const drapeHem = `vec4(${(hemFoot + set.curtain.hem.high).toFixed(4)}, ${set.curtain.hem.ridge[0].toFixed(5)}, ${set.curtain.hem.ridge[1].toFixed(5)}, ${set.curtain.hem.strength.toFixed(4)})`;
  const drapeStitch = `vec4(${set.curtain.hem.stitch[0].toFixed(5)}, ${set.curtain.hem.stitch[1].toFixed(5)}, ${set.curtain.hem.stitch[2].toFixed(5)}, ${set.curtain.hem.stitch[3].toFixed(4)})`;
  const drapeWander = `vec4(${set.curtain.threadNear.wander[0].toFixed(4)}, ${set.curtain.threadNear.wander[1].toFixed(4)}, ${set.curtain.threadNear.wander[2].toFixed(5)}, ${set.curtain.threadNear.wander[3].toFixed(5)})`;
  const drapeThread = `vec4(${set.curtain.threadNear.mark[0].toFixed(5)}, ${set.curtain.threadNear.mark[1].toFixed(5)}, ${set.curtain.threadNear.mark[2].toFixed(5)}, ${set.curtain.threadNear.strength.toFixed(4)})`;
  const plasterRelief = `vec3(${pn.relief.fine.toFixed(4)}, ${pn.relief.coarse.toFixed(4)}, ${pn.relief.rake.toFixed(4)})`;
  const nookBack = `vec3(${(hearthBox ? hearthBox.at[0] - hearthBox.size[0] / 2 : 0).toFixed(4)}, ${(hearthBox ? hearthBox.at[0] + hearthBox.size[0] / 2 : 0).toFixed(4)}, ${front(hearthBox).toFixed(4)})`;
  const nookCase = `vec4(${front(caseBox).toFixed(4)}, ${top(caseBox).toFixed(4)}, ${front(caseRight).toFixed(4)}, ${top(caseRight).toFixed(4)})`;
  const floorWallPaint = `vec3(${set.surfaces.plaster[0].toFixed(4)}, ${set.surfaces.plaster[1].toFixed(4)}, ${set.surfaces.plaster[2].toFixed(4)})`;
  const floorLights = `vec4(${fm.streak.room.toFixed(4)}, ${fm.streak.thin.toFixed(4)}, ${fm.streak.drawn.toFixed(4)}, ${fm.streak.wash.toFixed(4)})`;
  const floorBodies = `vec4(${fm.treeFoot.toFixed(4)}, ${fm.treeTop.toFixed(4)}, ${fm.treeWide.toFixed(4)}, ${fm.fireWide.toFixed(4)})`;
  // The boards' finer streaks (surfaces.boardsMap.finer), as the text reads them, drawn or not drawn: how many in
  // a metre across a board and along it, and their strength (0 when off or not drawn).
  const bf = set.surfaces.boardsMap.finer;
  const finerWord = (drawn: boolean): string => `vec3(${bf.across.toFixed(4)}, ${bf.along.toFixed(4)}, ${(drawn && bf.on ? bf.strength : 0).toFixed(4)})`;
  // The boards' eased edge (surfaces.boardsMap.edge), as the text reads it, drawn or not drawn: its width in from
  // the seam, the light it takes and the polish it takes (0 and 0 when off or not drawn).
  const be = set.surfaces.boardsMap.edge;
  const edgeWord = (drawn: boolean): string => `vec3(${be.wide.toFixed(4)}, ${(drawn && be.on ? be.dark : 0).toFixed(4)}, ${(drawn && be.on ? be.dull : 0).toFixed(4)})`;
  // The grain that stays a line (surfaces.boardsMap.lines), as the text reads it, drawn or not drawn: the count,
  // the dark (0 when off or not drawn), how often a line comes and goes and the sway; and its look, which never
  // changes: the two widths, the polish it takes and the mean given back.
  const bl = set.surfaces.boardsMap.lines;
  const linesWord = (drawn: boolean): string => `vec4(${bl.count.toFixed(4)}, ${(drawn && bl.on ? bl.dark : 0).toFixed(4)}, ${bl.lasts.toFixed(4)}, ${bl.sway.toFixed(4)})`;
  // The fringe's soft threads (rug.threads), as the text reads them: a strand's half width (0 when off), its waves
  // and how far they carry it, the cover under which nothing is drawn; a tassel's spread, the light at a strand's
  // edge and the single threads' strength; the boards' own brown under them; and a tassel's lean and least length.
  const rt = set.rug.threads;
  const rugThreads = `vec4(${(rt.on ? rt.wide : 0).toFixed(4)}, ${rt.waves.toFixed(4)}, ${rt.wave.toFixed(4)}, ${rt.cut.toFixed(4)})`;
  const rugSpread = `vec4(${rt.spread[0].toFixed(4)}, ${rt.spread[1].toFixed(4)}, ${rt.edge.toFixed(4)}, ${rt.single.toFixed(4)})`;
  const rugLie = `vec2(${rt.lean.toFixed(4)}, ${rt.even.toFixed(4)})`;
  const rugUnder = `vec3(${set.surfaces.floor[0].toFixed(4)}, ${set.surfaces.floor[1].toFixed(4)}, ${set.surfaces.floor[2].toFixed(4)})`;
  const linesLook = `vec4(${bl.thin[0].toFixed(4)}, ${bl.thin[1].toFixed(4)}, ${bl.dull.toFixed(4)}, ${bl.mean.toFixed(4)})`;
  // The steps finer than the first view holds (Decision (624)): the wool's fuzz and a stitch's furrow, constants of
  // the text, 0 when off. Each is drawn by its own width on the screen, at every level.
  const kf = set.armchair.knit.finer;
  const hm = set.armchair.hide.map;
  const ss = set.bookcase.spine.sheet;
  const finerWords = {
    KNIT_FINER: `vec3(${kf.cells.toFixed(4)}, ${(kf.on ? kf.tone : 0).toFixed(4)}, ${(kf.on ? kf.furrow : 0).toFixed(4)})`,
    // The measured leather's own numbers (armchair.hide.map): they never change while the page runs.
    HIDE_MAP: `vec4(${hm.across.toFixed(4)}, ${hm.light.toFixed(4)}, ${hm.hue.toFixed(4)}, ${hm.relief.toFixed(4)})`,
    HIDE_MEAN: `vec4(${hm.mean[0].toFixed(5)}, ${hm.mean[1].toFixed(5)}, ${hm.mean[2].toFixed(5)}, ${hm.rough.toFixed(4)})`,
    HIDE_SHINE: hm.shine.toFixed(4),
    // The spines' sheet (bookcase.spine.sheet): its cells, a spine's margin in its cell, the gilt's colour and cover.
    SPINE_SHEET: `vec4(${ss.cells[0].toFixed(1)}, ${ss.cells[1].toFixed(1)}, ${ss.inset[0].toFixed(6)}, ${ss.inset[1].toFixed(6)})`,
    SPINE_GILT: `vec4(${ss.gold[0].toFixed(4)}, ${ss.gold[1].toFixed(4)}, ${ss.gold[2].toFixed(4)}, ${ss.gilt.toFixed(4)})`,
  };
  const made = new Map<Kind, THREE.ShaderMaterial>();
  const programs = roomPrograms();
  // The shade inside the right case's shelves (bookcase.insideRight), as the text reads it: where the fall ends
  // and where it begins, metres from the back wall, and the share left at its end.
  const shelfFront = caseRight ? caseRight.at[2] + caseRight.size[2] / 2 : 0;
  const shelfShade = `vec3(${(shelfFront - set.bookcase.insideRight.to).toFixed(4)}, ${(shelfFront - set.bookcase.insideRight.from).toFixed(4)}, ${(caseRight ? set.bookcase.insideRight.share : 1).toFixed(4)})`;
  const surface = (kind: Kind): THREE.ShaderMaterial => {
    let m = made.get(kind);
    if (!m) {
      m = new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: SURFACE,
        // A kind with a program of its own holds its number in the text (roomSettings.ts, RoomPrograms). The
        // uniform stays in the list either way, for the tools and the tests that read a material's kind.
        // SHELF_SHADE, CASE_FRONT and CASE_BOARDS never change while the page runs, so they are constants of the text and no uniforms.
        // So are the boards' mirror's (FLOOR_MIRROR, FLOOR_LIE, FLOOR_POOL, FLOOR_EDGE, FLOOR_BODIES, FLOOR_LIGHTS) and
        // the boards' finer streaks (BOARDS_FINER), their eased edge (BOARDS_EDGE) and the grain that stays a line
        // (BOARDS_LINES, BOARDS_LINES_LOOK, BOARDS_LINES_FEW).
        // And the fringe's soft threads (RUG_THREADS, RUG_SPREAD, RUG_UNDER, RUG_LIE).
        // And the wool's fuzz and furrow (KNIT_FINER).
        // And the mantel's own share of the tree's light (TREE_ON_MANTEL).
        // And the hewn beam's checks, knots and facets (BEAM_CHECKS, BEAM_KNOT_A, BEAM_KNOT_B, BEAM_KNOT_LOOK, BEAM_FACETS, BEAM_LINES).
        // And how far the beam reads the far lights as from its own middle, and where that middle stands (BEAM_EVEN).
        // And the share of the coals' light a log's face takes as lit bark (LOG_BARK).
        // And the slow noise in a coal's level: its share, spread, turns to the metre and rise (COAL_DRIFT).
        // And the wall stone's own numbers under the candles: what a turned face keeps, the mortar's share, the
        // stone's share of the strength and the stone's reach (CANDLE_STONE).
        // And the wax's own numbers: its skin's share of the candles' light and its share of the lamps'
        // (WAX_TAKES), and how far each stick's top rim stands from its own flame (WAX_RIMS).
        // And the knee of the lamps' pool on the ceiling and how far over it the light can rise (CEILING_LAMPS).
        // And the wall under the window's sill: where it lies (UNDER_SILL) and its shade (UNDER_SHADE).
        // And the window wall in the boards' mirror (FLOOR_WALL, FLOOR_WALL_PAINT).
        // And the plaster seen from near (PLASTER_NOOK, PLASTER_UNEVEN, PLASTER_TOOTH, NOOK_BACK, NOOK_CASE).
        defines: { ...(ownProgram(kind, programs) ? { ROOM_KIND: KIND[kind] } : {}), SHELF_SHADE: shelfShade, CASE_ROLL: set.bookcase.mouldedRight.on ? '1' : '0', CASE_EVEN_ON: caseEvenOn, CASE_EVEN: caseEven, CASE_LINES: caseLines, CASE_LINE: caseLine, CASE_FRONT: caseFront, CASE_BOARDS: caseBoards, FLOOR_MIRROR: floorMirror, FLOOR_WALL: floorWall, FLOOR_WALL_PAINT: floorWallPaint, PLASTER_NOOK: plasterNook, PLASTER_UNEVEN: plasterUneven, PLASTER_TOOTH: plasterTooth, PLASTER_RELIEF_ON: reliefWord(true), PLASTER_RELIEF: plasterRelief, ROD_IRON_ON: ironWord(true), ROD_IRON: rodIron, FIRE_IRONS: fireIrons, DRAPE_THREAD_NEAR: threadWord(true), DRAPE_THREAD: drapeThread, DRAPE_SLUB: set.curtain.threadNear.slub.toFixed(4), DRAPE_WANDER: drapeWander, DRAPE_TONE: set.curtain.threadNear.tone.toFixed(4), DRAPE_DOWN: set.curtain.threadNear.down.toFixed(4), DRAPE_HEM_ON: hemWord(true), FLAG_SHEET_ON: flagWord(true), FLAG_SHEET: flagSheet, FLAG_LOOK: flagLook, FLAG_TOP: flagTop, DRAPE_HEM: drapeHem, DRAPE_STITCH: drapeStitch, NOOK_BACK: nookBack, NOOK_CASE: nookCase, TREE_POOL: treePool, TREE_POOL_UP: treePoolUp, FLOOR_LIE: floorLie, FLOOR_POOL: floorPool, FLOOR_EDGE: floorEdge, FLOOR_BODIES: floorBodies, FLOOR_LIGHTS: floorLights, BOARDS_FINER: finerWord(true), BOARDS_EDGE: edgeWord(true), BOARDS_LINES: linesWord(true), BOARDS_LINES_LOOK: linesLook, BOARDS_LINES_FEW: `vec2(${bl.few.toFixed(4)}, ${bl.stray.toFixed(4)})`, RUG_THREADS: rugThreads, RUG_SPREAD: rugSpread, RUG_UNDER: rugUnder, RUG_LIE: rugLie, ...finerWords, WAX_TAKES: `vec2(${set.candles.waxTakes.toFixed(4)}, ${set.candles.waxOfLamps.toFixed(4)})`, WAX_ROUND: `vec3(${set.candles.waxRound[0].toFixed(4)}, ${set.candles.waxRound[1].toFixed(4)}, ${set.candles.wake.toFixed(4)})`, WAX_RIMS: `vec4(${set.candles.sticks.map((k) => Math.sqrt(k[0] * k[0] + set.candles.wick * set.candles.wick).toFixed(5)).join(', ')})`, CANDLE_STONE: `vec4(${set.candles.onStone.turned.toFixed(4)}, ${set.candles.onStone.bed.toFixed(4)}, ${set.candles.onStone.share.toFixed(4)}, ${set.candles.onStone.reach.toFixed(4)})`, TREE_ON_MANTEL: set.layers.tree.onMantel.toFixed(4), STONE_FIRE_ROUND: set.baked.fireRound.toFixed(4), STONE_FILL_UNDER: set.baked.fillUnderBeam.toFixed(4), STONE_TREE_UNDER: `vec2(${set.baked.treeUnderBeam.keeps.toFixed(4)}, ${set.baked.treeUnderBeam.edge.toFixed(4)})`, STONE_TREE_ROUND: `vec3(${set.baked.treeRoundOnStone.breast.toFixed(4)}, ${set.baked.treeRoundOnStone.cheekLeft.toFixed(4)}, ${set.baked.treeRoundOnStone.cheekRight.toFixed(4)})`, BEAM_EVEN: `vec2(${set.mantel.even.toFixed(4)}, ${(mantelBox ? mantelBox.at[0] : 0).toFixed(4)})`, ...beamWords, ...hearthWords, LOG_BARK: set.grate.barkLit.toFixed(4), COAL_DRIFT: `vec4(${set.grate.bed.drift.share.toFixed(4)}, ${set.grate.bed.drift.spread.toFixed(4)}, ${set.grate.bed.drift.grain.toFixed(4)}, ${set.grate.bed.drift.rise.toFixed(4)})`, CEILING_LAMPS: `vec2(${set.baked.ceilingLamps.knee.toFixed(4)}, ${set.baked.ceilingLamps.over.toFixed(4)})`, UNDER_SILL: underSill, UNDER_SHADE: underShade, DRAPE_SECOND: drapeSecond, DRAPE_SECOND_LIGHT: drapeSecondLight },
        uniforms: { ...shared, uKind: { value: KIND[kind] }, uBase: { value: v3(colourOf[kind]) } },
        vertexColors: kind === 'book' || kind === 'fieldstone' || kind === 'joinery' || kind === 'cordwood' || kind === 'linen',
      });
      m.name = `room ${kind}`;
      made.set(kind, m);
      materials.push(m);
    }
    return m;
  };

  // A piece of the room under the name the plan gives it. The scene finds a piece by that name with the stand-in's
  // mark after it when a wall is taken out for the film's lens (src/scenes/blockout.ts), so the mark stays in the name.
  const piece = (name: string): THREE.Group => {
    const g = new THREE.Group();
    g.name = `${name} (stand-in)`;
    group.add(g);
    return g;
  };
  const add = (to: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, size: readonly number[], at: readonly number[]): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.set(size[0]!, size[1]!, size[2]!);
    mesh.position.set(...fromTrunk(plan, [at[0]!, at[1]!, at[2]!]));
    to.add(mesh);
    triangles += (geometry.index ? geometry.index.count : geometry.getAttribute('position').count) / 3;
    drawCalls += 1;
    return mesh;
  };
  // The boxes of one piece that wear one surface are gathered and drawn as one mesh (flushed once the room is laid out).
  const gathered = new Map<THREE.Object3D, Map<Kind, number[][]>>();
  /** A box from one corner to the other. A marked box carries its mark at every corner for its surface to read. */
  const span = (to: THREE.Object3D, kind: Kind, lo: readonly number[], hi: readonly number[], mark = 0): void => {
    let kinds = gathered.get(to);
    if (!kinds) gathered.set(to, (kinds = new Map()));
    let list = kinds.get(kind);
    if (!list) kinds.set(kind, (list = []));
    list.push([lo[0]!, lo[1]!, lo[2]!, hi[0]!, hi[1]!, hi[2]!, mark]);
  };
  // Corners that are no box (a leaning rod) and wear the surface of a piece's gathered boxes: they are drawn in
  // that same mesh, so they add no draw of their own. The piece must hold a box of that surface.
  const loose = new Map<THREE.Object3D, Map<Kind, { at: number[]; normal: number[] }>>();
  const looseOf = (to: THREE.Object3D, kind: Kind): { at: number[]; normal: number[] } => {
    let kinds = loose.get(to);
    if (!kinds) loose.set(to, (kinds = new Map()));
    let list = kinds.get(kind);
    if (!list) kinds.set(kind, (list = { at: [], normal: [] }));
    return list;
  };
  const box = (to: THREE.Object3D, kind: Kind, size: readonly number[], at: readonly number[]): void =>
    span(to, kind, [at[0]! - size[0]! / 2, at[1]! - size[1]! / 2, at[2]! - size[2]! / 2], [at[0]! + size[0]! / 2, at[1]! + size[1]! / 2, at[2]! + size[2]! / 2]);
  const BOX_FACES: [number[], number[][]][] = [
    [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
    [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
    [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
  ];
  const mesh = (to: THREE.Object3D, name: string, kind: Kind, at: number[], normal: number[], colour?: number[], map?: number[]): THREE.Mesh => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    const uv = new Float32Array((at.length / 3) * 2);
    if (map) uv.set(map);
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (colour) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
    geometries.push(geometry);
    const m = new THREE.Mesh(geometry, surface(kind));
    m.name = name;
    to.add(m);
    triangles += at.length / 9;
    drawCalls += 1;
    return m;
  };
  // A straight round rod from one point of the plan to another, closed at both ends, added to a list of corners.
  const rod = (at: number[], normal: number[], from: readonly number[], to: readonly number[], r: number, sides = 8, ends: readonly [boolean, boolean] = [true, true]): void => {
    const d = [to[0]! - from[0]!, to[1]! - from[1]!, to[2]! - from[2]!];
    const l = Math.sqrt(d[0]! * d[0]! + d[1]! * d[1]! + d[2]! * d[2]!) || 1;
    const ax = [d[0]! / l, d[1]! / l, d[2]! / l];
    const side = Math.abs(ax[1]!) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const cross = (a: number[], b: number[]): number[] => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
    let u = cross(side, ax);
    const ul = Math.sqrt(u[0]! * u[0]! + u[1]! * u[1]! + u[2]! * u[2]!);
    u = [u[0]! / ul, u[1]! / ul, u[2]! / ul];
    const v = cross(ax, u);
    const out = (i: number): number[] => {
      const a = (i / sides) * 2 * Math.PI;
      const c = cos(a);
      const sn = sin(a);
      return [u[0]! * c + v[0]! * sn, u[1]! * c + v[1]! * sn, u[2]! * c + v[2]! * sn];
    };
    const put = (base: readonly number[], o: number[], nm: number[]): void => {
      at.push(...fromTrunk(plan, [base[0]! + o[0]! * r, base[1]! + o[1]! * r, base[2]! + o[2]! * r]));
      normal.push(nm[0]!, nm[1]!, nm[2]!);
    };
    const back = [-ax[0]!, -ax[1]!, -ax[2]!];
    for (let i = 0; i < sides; i++) {
      const a = out(i);
      const b = out(i + 1);
      put(from, a, a); put(from, b, b); put(to, b, b);
      put(from, a, a); put(to, b, b); put(to, a, a);
      // An end buried in another piece is left open where it is asked (ends: the first end, the far end).
      if (ends[1]) { put(to, [0, 0, 0], ax); put(to, a, ax); put(to, b, ax); }
      if (ends[0]) { put(from, [0, 0, 0], back); put(from, b, back); put(from, a, back); }
    }
  };
  // A round ball about a point of the plan, its two poles along a way, added to a list of corners as a rod is.
  const ball = (at: number[], normal: number[], mid: readonly number[], way: readonly number[], r: number, round = 24, rows = 16): void => {
    const l = Math.sqrt(way[0]! * way[0]! + way[1]! * way[1]! + way[2]! * way[2]!) || 1;
    const ax = [way[0]! / l, way[1]! / l, way[2]! / l];
    const side = Math.abs(ax[1]!) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const cross = (a: number[], b: number[]): number[] => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
    let u = cross(side, ax);
    const ul = Math.sqrt(u[0]! * u[0]! + u[1]! * u[1]! + u[2]! * u[2]!);
    u = [u[0]! / ul, u[1]! / ul, u[2]! / ul];
    const v = cross(ax, u);
    const out = (row: number, i: number): number[] => {
      const up = (row / rows) * Math.PI;
      const a = (i / round) * 2 * Math.PI;
      const flat = sin(up);
      const far = -cos(up);
      const c = cos(a);
      const sn = sin(a);
      return [ax[0]! * far + (u[0]! * c + v[0]! * sn) * flat, ax[1]! * far + (u[1]! * c + v[1]! * sn) * flat, ax[2]! * far + (u[2]! * c + v[2]! * sn) * flat];
    };
    const put = (n: number[]): void => {
      at.push(...fromTrunk(plan, [mid[0]! + n[0]! * r, mid[1]! + n[1]! * r, mid[2]! + n[2]! * r]));
      normal.push(n[0]!, n[1]!, n[2]!);
    };
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < round; i++) {
        const a = out(row, i);
        const b = out(row, i + 1);
        const c = out(row + 1, i + 1);
        const d = out(row + 1, i);
        // At a pole a ring is one point, and the piece there is one triangle and not two.
        if (row > 0) { put(a); put(b); put(c); }
        if (row < rows - 1) { put(a); put(c); put(d); }
      }
    }
  };
  // A turned piece about an upright line of the plan, added to a list of corners as a rod is. The profile is
  // read from the foot outward and up: each point is a radius and a height over the foot, and a point on the
  // line itself closes the piece. Where two runs of the profile meet at less than a third of a turn the corner
  // is rounded over; where they meet more sharply it is an edge.
  const lathe = (at: number[], normal: number[], foot: readonly number[], profile: readonly (readonly [number, number])[], sides = 12): void => {
    const lean = profile.slice(1).map((p, k): [number, number] => {
      const dr = p[0] - profile[k]![0];
      const dh = p[1] - profile[k]![1];
      const l = Math.sqrt(dr * dr + dh * dh) || 1;
      return [dh / l, -dr / l];
    });
    const leanAt = (k: number, end: 0 | 1): [number, number] => {
      const own = lean[k]!;
      const next = lean[end === 0 ? k - 1 : k + 1];
      if (!next || own[0] * next[0] + own[1] * next[1] < 0.5) return own;
      const l = Math.sqrt((own[0] + next[0]) * (own[0] + next[0]) + (own[1] + next[1]) * (own[1] + next[1])) || 1;
      return [(own[0] + next[0]) / l, (own[1] + next[1]) / l];
    };
    const put = (p: readonly [number, number], n: readonly [number, number], i: number): void => {
      const a = (i / sides) * 2 * Math.PI;
      const c = cos(a);
      const sn = sin(a);
      at.push(...fromTrunk(plan, [foot[0]! + sn * p[0], foot[1]! + p[1], foot[2]! + c * p[0]]));
      normal.push(sn * n[0], n[1], c * n[0]);
    };
    for (let k = 0; k + 1 < profile.length; k++) {
      const p0 = profile[k]!;
      const p1 = profile[k + 1]!;
      const n0 = leanAt(k, 0);
      const n1 = leanAt(k, 1);
      for (let i = 0; i < sides; i++) {
        if (p0[0] > 1e-9) { put(p0, n0, i); put(p0, n0, i + 1); put(p1, n1, i + 1); }
        if (p1[0] > 1e-9) { put(p0, n0, i); put(p1, n1, i + 1); put(p1, n1, i); }
      }
    }
  };
  // A flat plate of four corners of the plan, given as its face is seen, and so thick behind that face.
  const plate = (at: number[], normal: number[], q: readonly (readonly number[])[], thick: number): void => {
    const less = (a: readonly number[], b: readonly number[]): number[] => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
    const cross = (a: readonly number[], b: readonly number[]): number[] => {
      const c = [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
      const l = Math.sqrt(c[0]! * c[0]! + c[1]! * c[1]! + c[2]! * c[2]!) || 1;
      return [c[0]! / l, c[1]! / l, c[2]! / l];
    };
    const n = cross(less(q[1]!, q[0]!), less(q[3]!, q[0]!));
    const back = q.map((p) => [p[0]! - n[0]! * thick, p[1]! - n[1]! * thick, p[2]! - n[2]! * thick]);
    const three = (a: readonly number[], b: readonly number[], c: readonly number[], nm: readonly number[]): void => {
      for (const p of [a, b, c]) { at.push(...fromTrunk(plan, [p[0]!, p[1]!, p[2]!])); normal.push(nm[0]!, nm[1]!, nm[2]!); }
    };
    const under = [-n[0]!, -n[1]!, -n[2]!];
    three(q[0]!, q[1]!, q[2]!, n); three(q[0]!, q[2]!, q[3]!, n);
    three(back[0]!, back[2]!, back[1]!, under); three(back[0]!, back[3]!, back[2]!, under);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const out = cross(less(q[j]!, q[i]!), n);
      three(q[i]!, back[i]!, back[j]!, out); three(q[i]!, back[j]!, q[j]!, out);
    }
  };
  /** A box with its edges rounded off by r, added to a list of places and normals to be drawn as one mesh. */
  /** round, where it is given, is the rounding along each of the three ways in place of r (an edge then turns
   * over as a part of an oval), and more is how many more rows each flat face is cut into each way. */
  const pillow = (at: number[], normal: number[], lo: readonly number[], hi: readonly number[], r: number, round?: readonly number[], more = 0, edge = 3): void => {
    if (round) {
      const rs = [0, 1, 2].map((a) => Math.min(round[a]!, 0.49 * (hi[a]! - lo[a]!)));
      const knots = (a: number): number[] => {
        const list = [lo[a]!, lo[a]! + 0.35 * rs[a]!, lo[a]! + 0.7 * rs[a]!, lo[a]! + rs[a]!];
        for (let k = 1; k <= more; k++) list.push(lo[a]! + rs[a]! + (k / (more + 1)) * (hi[a]! - lo[a]! - 2 * rs[a]!));
        list.push(hi[a]! - rs[a]!, hi[a]! - 0.7 * rs[a]!, hi[a]! - 0.35 * rs[a]!, hi[a]!);
        return list;
      };
      const point = (p: number[]): { at: number[]; nm: number[] } => {
        const c = p.map((v, a) => Math.min(hi[a]! - rs[a]!, Math.max(lo[a]! + rs[a]!, v)));
        // Measured each way by that way's own rounding, the corner is a ball; laid back it is an oval.
        const d = [(p[0]! - c[0]!) / rs[0]!, (p[1]! - c[1]!) / rs[1]!, (p[2]! - c[2]!) / rs[2]!];
        const l = Math.sqrt(d[0]! * d[0]! + d[1]! * d[1]! + d[2]! * d[2]!) || 1;
        const on = [d[0]! / l, d[1]! / l, d[2]! / l];
        // The oval's normal at that place: each part over its own rounding.
        const n = [on[0]! / rs[0]!, on[1]! / rs[1]!, on[2]! / rs[2]!];
        const nl = Math.sqrt(n[0]! * n[0]! + n[1]! * n[1]! + n[2]! * n[2]!) || 1;
        return { at: [c[0]! + on[0]! * rs[0]!, c[1]! + on[1]! * rs[1]!, c[2]! + on[2]! * rs[2]!], nm: [n[0]! / nl, n[1]! / nl, n[2]! / nl] };
      };
      for (let a = 0; a < 3; a++) {
        const u = (a + 1) % 3;
        const v = (a + 2) % 3;
        const ku = knots(u);
        const kv = knots(v);
        for (const side of [0, 1]) {
          for (let i = 0; i + 1 < ku.length; i++) {
            for (let j = 0; j + 1 < kv.length; j++) {
              const corner = (di: number, dj: number): { at: number[]; nm: number[] } => {
                const p = [0, 0, 0];
                p[a] = side ? hi[a]! : lo[a]!;
                p[u] = ku[i + di]!;
                p[v] = kv[j + dj]!;
                return point(p);
              };
              const quad = side ? [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)] : [corner(0, 0), corner(0, 1), corner(1, 1), corner(1, 0)];
              for (const k of [0, 1, 2, 0, 2, 3]) {
                at.push(...fromTrunk(plan, quad[k]!.at as [number, number, number]));
                normal.push(...quad[k]!.nm);
              }
            }
          }
        }
      }
      return;
    }
    const rr = Math.min(r, 0.49 * (hi[0]! - lo[0]!), 0.49 * (hi[1]! - lo[1]!), 0.49 * (hi[2]! - lo[2]!));
    // A plain pillow's edge is rounded in three steps; a small thing may ask two (edge), the middle one at the half.
    const knots = (a: number): number[] => (edge === 2
      ? [lo[a]!, lo[a]! + 0.5 * rr, lo[a]! + rr, hi[a]! - rr, hi[a]! - 0.5 * rr, hi[a]!]
      : [lo[a]!, lo[a]! + 0.35 * rr, lo[a]! + 0.7 * rr, lo[a]! + rr, hi[a]! - rr, hi[a]! - 0.7 * rr, hi[a]! - 0.35 * rr, hi[a]!]);
    const point = (p: number[]): { at: number[]; nm: number[] } => {
      const c = p.map((v, a) => Math.min(hi[a]! - rr, Math.max(lo[a]! + rr, v)));
      const d = [p[0]! - c[0]!, p[1]! - c[1]!, p[2]! - c[2]!];
      const l = Math.sqrt(d[0]! * d[0]! + d[1]! * d[1]! + d[2]! * d[2]!) || 1;
      const nm = [d[0]! / l, d[1]! / l, d[2]! / l];
      return { at: [c[0]! + nm[0]! * rr, c[1]! + nm[1]! * rr, c[2]! + nm[2]! * rr], nm };
    };
    for (let a = 0; a < 3; a++) {
      const u = (a + 1) % 3;
      const v = (a + 2) % 3;
      const ku = knots(u);
      const kv = knots(v);
      for (const side of [0, 1]) {
        for (let i = 0; i + 1 < ku.length; i++) {
          for (let j = 0; j + 1 < kv.length; j++) {
            const corner = (di: number, dj: number): { at: number[]; nm: number[] } => {
              const p = [0, 0, 0];
              p[a] = side ? hi[a]! : lo[a]!;
              p[u] = ku[i + di]!;
              p[v] = kv[j + dj]!;
              return point(p);
            };
            // u, v, a run round in order, so the face looking out along a is wound u then v; the other side the other way.
            const quad = side ? [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)] : [corner(0, 0), corner(0, 1), corner(1, 1), corner(1, 0)];
            for (const k of [0, 1, 2, 0, 2, 3]) {
              at.push(...fromTrunk(plan, quad[k]!.at as [number, number, number]));
              normal.push(...quad[k]!.nm);
            }
          }
        }
      }
    }
  };
  const flush = (): void => {
    for (const [to, kinds] of gathered) {
      for (const [kind, list] of kinds) {
        const at: number[] = [];
        const normal: number[] = [];
        const marks: number[] = [];
        for (const b of list) {
          for (const [n, corners] of BOX_FACES) {
            for (const i of [0, 1, 2, 0, 2, 3]) {
              const q = corners[i]!;
              at.push(...fromTrunk(plan, [b[0]! + (b[3]! - b[0]!) * q[0]!, b[1]! + (b[4]! - b[1]!) * q[1]!, b[2]! + (b[5]! - b[2]!) * q[2]!]));
              normal.push(...n);
              marks.push(b[6]!, 0);
            }
          }
        }
        const more = loose.get(to)?.get(kind);
        if (more) {
          at.push(...more.at);
          normal.push(...more.normal);
          for (let i = 0; i < more.at.length / 3; i++) marks.push(0, 0);
        }
        mesh(to, kind, kind, at, normal, undefined, list.some((b) => b[6] !== 0) ? marks : undefined);
      }
    }
    gathered.clear();
    loose.clear();
  };

  // Fieldstone laid dry on a face: courses of stones, each of its own size, shape and tone, each a bevelled and
  // bulged lump of real relief with the joint set back round it. One mesh for all the stones of the hearth.
  const stoneAt: number[] = [];
  const stoneNormal: number[] = [];
  const stoneColour: number[] = [];
  // Each wall stone's own move on the measured material, two numbers a point; a flag and the hearth stone's front
  // have none (nothing and nothing).
  const stoneMap: number[] = [];
  const stoneRise = { flat: 0, wall: 0 };
  /** Which of the mesh's corners are the hearth stone's front and ends: from this one up to that one. */
  const kerbRun = { from: 0, to: 0 };
  /** Each wall stone's fall to the joint as one face: the corners it takes the place of in the mesh, from this one
   * up to that one, and its own corners. The mesh with one face to the rim is made of these (stone.front.faces). */
  const stoneFalls: { from: number; to: number; at: number[]; nm: number[]; cl: number[]; map: [number, number] }[] = [];
  type V = readonly [number, number, number];
  const layStones = (o: V, u: V, v: V, n: V, w: number, h: number, seed: number, flat = false, face: FaceRule = {}): void => {
    type Laid = { at: number[]; nm: number[]; cl: number[] };
    const c = set.stone;
    const relief = flat ? c.flag.rise[1] : c.relief;
    const place = (x: number, y: number, z: number): number[] => {
      // How far the stones stand off their face, kept for the room's light: the flags' most and the wall stones' most.
      if (flat) stoneRise.flat = Math.max(stoneRise.flat, z);
      else stoneRise.wall = Math.max(stoneRise.wall, z);
      return fromTrunk(plan, [o[0] + u[0] * x + v[0] * y + n[0] * z, o[1] + u[1] * x + v[1] * y + n[1] * z, o[2] + u[2] * x + v[2] * y + n[2] * z]);
    };
    const lean = (x: number, y: number, z: number): number[] => {
      const l = Math.sqrt(x * x + y * y + z * z) || 1;
      return [(u[0] * x + v[0] * y + n[0] * z) / l, (u[1] * x + v[1] * y + n[1] * z) / l, (u[2] * x + v[2] * y + n[2] * z) / l];
    };
    // The wall stones' tones as one family: the family's own, each drawn so far toward the family's hue, keeping
    // its own light.
    const light = (t: readonly number[]): number => 0.2126 * t[0]! + 0.7152 * t[1]! + 0.0722 * t[2]!;
    const family = c.family.tones.map((t) => t.map((v, k) => v + c.family.draw * ((c.family.hue[k]! * light(t)) / light(c.family.hue) - v)));
    const middle = [0, 1, 2].map((k) => family.reduce((sum, t) => sum + t[k]!, 0) / family.length);
    for (const stone of layFieldstone(w, h, seed, flat ? c.flat : c.wall, face)) {
      const r = (i: number): number => hash01(seed * 977 + stone.id, i, 7);
      const N = stone.outline.length;
      const [cx, cy] = stone.middle;
      // A stone that turns a corner is one stone on both faces: it stands as proud as the face is thick there, and
      // takes its tone by its course, which the two faces share.
      const turns = stone.onRim !== undefined;
      const shared = (i: number): number => hash01((face.courseSeed ?? seed) * 977 + (stone.course ?? 0), i + (stone.outline[0]![0] < w / 2 ? 0 : 50), 8);
      // A flag stands only a little over the joint's fill, each by its own small measure, so the top is one level floor.
      const tall = flat ? c.flag.rise[0] + (c.flag.rise[1] - c.flag.rise[0]) * r(1) : turns ? relief : relief * (c.proud[0] + c.proud[1] * r(1));
      const from = flat ? c.tones : family;
      const drawn = from[Math.floor((turns ? shared(2) : r(2)) * from.length)]!;
      // A long stone over the fire's opening is drawn so far (family.head) from its own draw toward the hue of the
      // family's middle, the mean of its tones, keeping its own light: it is three to four stones large, and one
      // draw at an end of the family weighs there as that many.
      const tone = stone.head && !flat && c.family.head > 0 ? drawn.map((v, k) => v + c.family.head * ((middle[k]! * light(drawn)) / light(middle) - v)) : drawn;
      // A flag takes its light from the flags' own narrow spread and keeps the hue of the tone it drew; a wall
      // stone keeps the wide spread of shades it had.
      const shade = flat
        ? (c.flag.light[0] + (c.flag.light[1] - c.flag.light[0]) * r(3)) / (0.2126 * tone[0] + 0.7152 * tone[1] + 0.0722 * tone[2])
        : c.shade[0] + c.shade[1] * (turns ? shared(3) : r(3));
      const tint = [tone[0] * shade, tone[1] * shade, tone[2] * shade];
      // A flag's top is flat and leans a little its own way.
      const tx = c.flag.tilt * (r(4) - 0.5);
      const ty = c.flag.tilt * (r(5) - 0.5);
      const reach = Math.sqrt(stone.area);
      // A flag's top is flat to its edge: the fall to the joint is a few millimetres wide, the top's own normal
      // begins where the fall ends, and the foot is not dark, so the joint reads as a thin line and not a gap.
      // The fall's normal leans out only a little: drawn upright it is turned from the fire on one side of every
      // joint, takes none of the fire's light there and reads as a black line.
      const levels: [number, number, number, number, number][] = [
        // how far in toward the middle (metres), how high, how much the normal leans out, how much it faces us, how light
        [0, 0, c.flag.lean[0], 1, c.flag.foot], [c.flag.edge[0], 0.6, c.flag.lean[1], 1, (1 + c.flag.foot) / 2], [c.flag.edge[1], 1, 0, 1, 1],
      ];
      const pt = (i: number, level: number): Laid => {
        const q = stone.outline[i % N]!;
        if (stone.onRim?.[i % N]) return { at: place(q[0], q[1], relief), nm: lean(0, 0, 1), cl: tint };
        const [inward, high, outward, facing, light] = levels[level]!;
        const dx = q[0] - cx;
        const dy = q[1] - cy;
        const l = Math.sqrt(dx * dx + dy * dy) || 1;
        const keep = Math.max(0.5, 1 - inward / Math.max(l, 0.3 * reach));
        const x = cx + dx * keep;
        const y = cy + dy * keep;
        const z = high * Math.max(0.3 * tall, tall + (level === 2 ? tx * (x - cx) + ty * (y - cy) : 0));
        return { at: place(x, y, z), nm: lean((dx / l) * outward - (level === 2 ? tx : 0), (dy / l) * outward - (level === 2 ? ty : 0), facing), cl: [tint[0]! * light, tint[1]! * light, tint[2]! * light] };
      };
      // The stone's own move on the measured material, one for the whole stone: the material is laid by the place
      // in the room, along the three ways of the room, and each stone moves it its own way, so no two stones show
      // the same piece of it and nothing of it runs on from one stone into the next. The move is past 1 both ways,
      // by which the surface knows a stone that takes the material.
      const mapAt: [number, number] = [8 + r(12), 8 + r(13)];
      const push = (p: Laid): void => {
        // What was laid before this stone with no place on the material (the hearth stone's front) has none.
        while (stoneMap.length < (stoneAt.length / 3) * 2) stoneMap.push(0);
        stoneAt.push(...p.at);
        stoneNormal.push(...p.nm);
        stoneColour.push(...p.cl);
        if (flat) stoneMap.push(0, 0);
        else stoneMap.push(mapAt[0], mapAt[1]);
      };
      if (flat) {
        const top = { at: place(cx, cy, tall), nm: lean(-tx, -ty, 1), cl: tint };
        for (let i = 0; i < N; i++) {
          for (let level = 0; level < 2; level++) {
            const p0 = pt(i, level), p1 = pt(i + 1, level), q0 = pt(i, level + 1), q1 = pt(i + 1, level + 1);
            push(p0); push(p1); push(q1);
            push(p0); push(q1); push(q0);
          }
          push(pt(i, 2)); push(pt(i + 1, 2)); push(top);
        }
        continue;
      }
      // A wall stone: a flat front, cleft in one to three broad planes with a narrow step between two, and a
      // chipped rim that falls to the mortar over a round shoulder. A front's piece is flat and its normal is its own.
      const f = c.front;
      // The edge rounded (stone.rounded): the front keeps its planes and begins to fall a little inside its rim.
      const round = c.rounded.on && !turns ? c.rounded : null;
      const footAt = c.bed - 0.002;
      // The outline with its long edges cut in pieces, each new point a little off the line, so the rim is chipped.
      const foot: [number, number][] = [];
      const fixed: boolean[] = [];
      for (let i = 0; i < N; i++) {
        const p = stone.outline[i]!, q = stone.outline[(i + 1) % N]!;
        const rimHere = stone.onRim?.[i] === true, rimNext = stone.onRim?.[(i + 1) % N] === true;
        foot.push([p[0], p[1]]);
        fixed.push(rimHere);
        const ex = q[0] - p[0], ey = q[1] - p[1];
        const long = Math.sqrt(ex * ex + ey * ey);
        const parts = Math.min(6, Math.max(1, Math.round(long / f.chip)));
        for (let k = 1; k < parts; k++) {
          const off = rimHere && rimNext ? 0 : f.wander * (2 * r(200 + i * 8 + k) - 1);
          foot.push([p[0] + (ex * k) / parts - (ey / long) * off, p[1] + (ey * k) / parts + (ex / long) * off]);
          fixed.push(rimHere && rimNext);
        }
      }
      // The front's own rim: each point of the outline drawn in by its own measure, most by little and a few by more.
      const rim: [number, number][] = foot.map((q, i) => {
        if (fixed[i]) return [q[0], q[1]];
        const dx = q[0] - cx, dy = q[1] - cy;
        const l = Math.sqrt(dx * dx + dy * dy) || 1;
        const chip = r(300 + i);
        const keep = Math.max(0.5, 1 - (f.rim[0] + (f.rim[1] - f.rim[0]) * chip * chip) / Math.max(l, 0.3 * reach));
        return [cx + dx * keep, cy + dy * keep];
      });
      // The clefts: each a line across the front; past it the front lies lower or higher by a step and leans a
      // little its own way. A stone that turns a corner keeps one plane, so the two faces meet at the corner.
      const clefts: { a: number; b: number; c: number; px: number; py: number; step: number; gx: number; gy: number }[] = [];
      const planes = turns || stone.area < f.least ? 1 : 1 + Math.floor(r(20) * f.planes);
      for (let k = 0; k + 1 < planes; k++) {
        const way = Math.PI * r(21 + 5 * k);
        const px = cx + 0.4 * reach * (r(22 + 5 * k) - 0.5), py = cy + 0.4 * reach * (r(23 + 5 * k) - 0.5);
        const a = cos(way), b = sin(way);
        const step = (r(24 + 5 * k) < 0.5 ? -1 : 1) * (f.step[0] + (f.step[1] - f.step[0]) * r(25 + 5 * k));
        clefts.push({ a, b, c: a * px + b * py, px, py, step, gx: f.facet * (r(26 + 5 * k) - 0.5), gy: f.facet * (r(27 + 5 * k) - 0.5) });
      }
      const leanX = turns ? 0 : f.lean * (r(4) - 0.5), leanY = turns ? 0 : f.lean * (r(5) - 0.5);
      const high = (x: number, y: number): number => {
        let z = tall + leanX * (x - cx) + leanY * (y - cy);
        for (const k of clefts) z += Math.min(1, Math.max(0, (k.a * x + k.b * y - k.c) / f.band + 0.5)) * (k.step + k.gx * (x - k.px) + k.gy * (y - k.py));
        return Math.max(c.bed + 0.004, z);
      };
      // Rounded, the flat front ends at a ring inside the rim: each point of the rim drawn in again by its own
      // measure. A point on the breast's own corner stays where it is. Not rounded, the ring is the rim itself.
      const ring: [number, number][] = !round ? rim : rim.map((q, i) => {
        if (fixed[i]) return [q[0], q[1]];
        const dx = q[0] - cx, dy = q[1] - cy;
        const l = Math.sqrt(dx * dx + dy * dy) || 1;
        const keep = Math.max(0.5, 1 - (round.in[0] + (round.in[1] - round.in[0]) * r(500 + i)) / Math.max(l, 0.3 * reach));
        return [cx + dx * keep, cy + dy * keep];
      });
      // Where a cleft's two lines cross the front's edge a point is set, on the rim and at the foot alike, so the
      // front and the rim's fall share every point and no gap opens between them.
      const lines: [number, number, number][] = [];
      for (const k of clefts) lines.push([k.a, k.b, k.c - f.band / 2], [k.a, k.b, k.c + f.band / 2]);
      for (const [a, b, at] of lines) {
        for (let i = 0; i < ring.length; i++) {
          const p = ring[i]!, q = ring[(i + 1) % ring.length]!;
          const fp = a * p[0] + b * p[1] - at, fq = a * q[0] + b * q[1] - at;
          if (!((fp < 0 && fq > 0) || (fp > 0 && fq < 0))) continue;
          const t = fp / (fp - fq);
          const g = foot[i]!, h = foot[(i + 1) % ring.length]!;
          if (ring !== rim) {
            const m = rim[i]!, n2 = rim[(i + 1) % ring.length]!;
            rim.splice(i + 1, 0, [m[0] + (n2[0] - m[0]) * t, m[1] + (n2[1] - m[1]) * t]);
          }
          ring.splice(i + 1, 0, [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
          foot.splice(i + 1, 0, [g[0] + (h[0] - g[0]) * t, g[1] + (h[1] - g[1]) * t]);
          fixed.splice(i + 1, 0, false);
          i += 1;
        }
      }
      const M = rim.length;
      const footShare = round ? round.foot : f.foot;
      const footTint = [tint[0]! * footShare, tint[1]! * footShare, tint[2]! * footShare];
      // Rounded, the front has fallen at its rim by the point's own measure and looks out there as an arc does that
      // begins flat at the ring: turned twice as far as the chord from the ring to the rim, away from the ring.
      const rimFall: number[] = rim.map((q, i) => {
        if (!round || fixed[i]) return 0;
        const top = high(q[0], q[1]);
        return Math.min(round.drop[0] + (round.drop[1] - round.drop[0]) * r(600 + i), Math.max(0, top - (c.bed + 0.004)));
      });
      const rimOut: [number, number, number][] = rim.map((q, i) => {
        const g = ring[i]!;
        const ox = q[0] - g[0], oy = q[1] - g[1];
        const wide = Math.sqrt(ox * ox + oy * oy);
        if (!round || fixed[i] || wide < 1e-6) return [0, 0, 0];
        // The chord falls by t to the metre; twice its angle falls by 2t over (1 less t squared).
        const t = Math.min(0.9, rimFall[i]! / wide);
        const out = (2 * t) / (1 - t * t);
        return [(ox / wide) * out, (oy / wide) * out, 0];
      });
      // The rim's fall: two faces from each piece of the outline up to the front's rim, a steep side from the
      // mortar to the shoulder's knee and a shorter one that rounds over from the knee to the front. At the rim the
      // shoulder looks as the front does there, at the knee as the two faces do between them, and at the foot as
      // the side itself does.
      // A front is drawn flat and lit as a stone worn round (front.dome): a point's normal leans out from the
      // stone's middle, more the further out it lies, by so much at half the stone's breadth and never more than
      // half as much again. The points stay where they are: no new triangle, and the outline is as it was. A
      // stone that turns the breast's corner and a flag of the hearth stone are lit flat as before, and so is
      // every stone with the edge not rounded (stone.rounded off), which is the mesh as it stood.
      // The roundness fades out over the stone's shoulder (Decision (753) 3): all of it at the ring where the flat
      // front ends, none at the rim, so the rim and the whole fall under it are lit as they stood flat. A point
      // on the breast's own corner has no shoulder and keeps the front's.
      const worn = (x: number, y: number): [number, number] => {
        if (flat || !round || f.dome <= 0) return [0, 0];
        const dx = (x - cx) / (0.5 * reach), dy = (y - cy) / (0.5 * reach);
        const far = Math.sqrt(dx * dx + dy * dy);
        const k = f.dome * (far > 1.5 ? 1.5 / far : 1);
        return [k * dx, k * dy];
      };
      const slope = (x: number, y: number, domed: boolean): [number, number, number] => {
        const e = 0.0004;
        const out = domed ? worn(x, y) : [0, 0];
        const gx = out[0]! - (high(x + e, y) - high(x - e, y)) / (2 * e), gy = out[1]! - (high(x, y + e) - high(x, y - e)) / (2 * e);
        const l = Math.sqrt(gx * gx + gy * gy + 1);
        return [gx / l, gy / l, 1 / l];
      };
      const fall: (typeof stoneFalls)[number] = { from: stoneAt.length / 3, to: 0, at: [], nm: [], cl: [], map: mapAt };
      const pushOne = (p: Laid): void => { fall.at.push(...p.at); fall.nm.push(...p.nm); fall.cl.push(...p.cl); };
      const kneeTone = footShare + (1 - footShare) * f.knee[1];
      const kneeTint = [tint[0]! * kneeTone, tint[1]! * kneeTone, tint[2]! * kneeTone];
      // A face's own normal: across its lower edge and up to the middle of its upper edge, out of the stone.
      const across = (a0: number[], a1: number[], b0: number[], b1: number[]): [number, number, number] => {
        const ex = a1[0]! - a0[0]!, ey = a1[1]! - a0[1]!, ez = a1[2]! - a0[2]!;
        const ux = (b0[0]! + b1[0]!) / 2 - a0[0]!, uy = (b0[1]! + b1[1]!) / 2 - a0[1]!, uz = (b0[2]! + b1[2]!) / 2 - a0[2]!;
        const kx = ey * uz - ez * uy, ky = ez * ux - ex * uz, kz = ex * uy - ey * ux;
        const kl = Math.sqrt(kx * kx + ky * ky + kz * kz) || 1;
        return [kx / kl, ky / kl, kz / kl];
      };
      for (let i = 0; i < M; i++) {
        const j = (i + 1) % M;
        if (fixed[i] && fixed[j]) continue;
        const t0 = [rim[i]![0], rim[i]![1], high(rim[i]![0], rim[i]![1]) - rimFall[i]!];
        const t1 = [rim[j]![0], rim[j]![1], high(rim[j]![0], rim[j]![1]) - rimFall[j]!];
        const f0 = [foot[i]![0], foot[i]![1], fixed[i] ? t0[2]! : footAt];
        const f1 = [foot[j]![0], foot[j]![1], fixed[j] ? t1[2]! : footAt];
        const knee = (q: number[], t: number[]): number[] => [q[0]! + (t[0]! - q[0]!) * f.knee[0], q[1]! + (t[1]! - q[1]!) * f.knee[0], q[2]! + (t[2]! - q[2]!) * f.knee[1]];
        const k0 = knee(f0, t0), k1 = knee(f1, t1);
        const side = across(f0, f1, k0, k1), round = across(k0, k1, t0, t1);
        const low = (q: number[], isFixed: boolean, top: number[]): Laid => {
          if (isFixed) { const a = slope(top[0]!, top[1]!, true); return { at: place(q[0]!, q[1]!, q[2]!), nm: lean(a[0], a[1], a[2]), cl: tint }; }
          return { at: place(q[0]!, q[1]!, q[2]!), nm: lean(side[0], side[1], side[2]), cl: footTint };
        };
        const mid = (q: number[], isFixed: boolean, top: number[]): Laid => {
          if (isFixed) { const a = slope(top[0]!, top[1]!, true); return { at: place(q[0]!, q[1]!, q[2]!), nm: lean(a[0], a[1], a[2]), cl: tint }; }
          return { at: place(q[0]!, q[1]!, q[2]!), nm: lean(side[0] + round[0], side[1] + round[1], side[2] + round[2]), cl: kneeTint };
        };
        const up = (q: number[], at: number): Laid => {
          const a = slope(q[0]!, q[1]!, fixed[at]!);
          const o = rimOut[at]!;
          return { at: place(q[0]!, q[1]!, q[2]!), nm: lean(a[0] + o[0] * a[2], a[1] + o[1] * a[2], a[2]), cl: tint };
        };
        push(low(f0, fixed[i]!, t0)); push(low(f1, fixed[j]!, t1)); push(mid(k1, fixed[j]!, t1));
        push(low(f0, fixed[i]!, t0)); push(mid(k1, fixed[j]!, t1)); push(mid(k0, fixed[i]!, t0));
        push(mid(k0, fixed[i]!, t0)); push(mid(k1, fixed[j]!, t1)); push(up(t1, j));
        push(mid(k0, fixed[i]!, t0)); push(up(t1, j)); push(up(t0, i));
        // The same piece as one face. The shoulder is round and the face is its chord: at the rim it looks as the
        // front does there, at the foot it has turned twice as far from the front as the chord has, as an arc does,
        // and never past lying flat in the wall: the foot stands on the mortar.
        const chord = across(f0, f1, t0, t1);
        const foot1 = (q: number[], isFixed: boolean, top: number[]): Laid => {
          const a = slope(top[0]!, top[1]!, isFixed);
          if (isFixed) return { at: place(q[0]!, q[1]!, q[2]!), nm: lean(a[0], a[1], a[2]), cl: tint };
          const d = 2 * (a[0] * chord[0] + a[1] * chord[1] + a[2] * chord[2]);
          return { at: place(q[0]!, q[1]!, q[2]!), nm: lean(d * chord[0] - a[0], d * chord[1] - a[1], Math.max(d * chord[2] - a[2], 0)), cl: footTint };
        };
        pushOne(foot1(f0, fixed[i]!, t0)); pushOne(foot1(f1, fixed[j]!, t1)); pushOne(up(t1, j));
        pushOne(foot1(f0, fixed[i]!, t0)); pushOne(up(t1, j)); pushOne(up(t0, i));
      }
      fall.to = stoneAt.length / 3;
      stoneFalls.push(fall);
      // Rounded: the arc from the ring out to the rim, one piece to each piece of the rim. At the ring it looks as
      // the front does there; at the rim as the fall's upper edge does, so the two meet with no crease.
      if (round) {
        for (let i = 0; i < M; i++) {
          const j = (i + 1) % M;
          if (fixed[i] && fixed[j]) continue;
          const inner = (at: number): Laid => {
            const q = ring[at]!;
            const a = slope(q[0], q[1], true);
            return { at: place(q[0], q[1], high(q[0], q[1])), nm: lean(a[0], a[1], a[2]), cl: tint };
          };
          const outer = (at: number): Laid => {
            const q = rim[at]!;
            const a = slope(q[0], q[1], fixed[at]!);
            const o = rimOut[at]!;
            return { at: place(q[0], q[1], high(q[0], q[1]) - rimFall[at]!), nm: lean(a[0] + o[0] * a[2], a[1] + o[1] * a[2], a[2]), cl: tint };
          };
          push(outer(i)); push(outer(j)); push(inner(j));
          push(outer(i)); push(inner(j)); push(inner(i));
        }
      }
      // The front: cut along the clefts' lines into its planes and the steps between them, each a flat piece.
      let pieces: [number, number][][] = [ring];
      for (const [a, b, at] of lines) {
        pieces = pieces.flatMap((q) => [clip(q, a, b, at), clip(q, -a, -b, -at)]).filter((q) => q.length >= 3 && Math.abs(polygonArea(q)) > 1e-8);
      }
      for (const piece of pieces) {
        let mx = 0, my = 0;
        for (const q of piece) { mx += q[0]; my += q[1]; }
        mx /= piece.length;
        my /= piece.length;
        const e = 0.0004;
        const gx = -(high(mx + e, my) - high(mx - e, my)) / (2 * e), gy = -(high(mx, my + e) - high(mx, my - e)) / (2 * e);
        // Each point of a piece takes the piece's own lie and the stone's roundness at its place (worn).
        const on = (q: readonly [number, number]): Laid => { const out = worn(q[0], q[1]); return { at: place(q[0], q[1], high(q[0], q[1])), nm: lean(gx + out[0], gy + out[1], 1), cl: tint }; };
        const mid = on([mx, my]);
        for (let i = 0; i < piece.length; i++) { push(on(piece[i]!)); push(on(piece[(i + 1) % piece.length]!)); push(mid); }
      }
    }
  };

  // The hearth stone's front or one of its ends: pale mortar, one course of dark stones in it, and over them
  // the edge of the top's own flags, each standing out its own way with a shade under it. o, u, v, n: the face's
  // foot corner, its length's way, up, and out. edges: the top's flags that lie along this face, each from so far to
  // so far along it, with the flag's own tone, how far its top stands over the slab's and its own number; the first
  // and the last reach round the corner where the face has one.
  // thick: how thick the flag's edge is on this face; face: the share of the flag's tone its edge's face keeps.
  type FlagEdge = { from: number; to: number; id: number; tint: number[]; rise: number; over: number; thick: number; face: number };
  const layKerb = (o: V, u: V, v: V, n: V, w: number, h: number, seed: number, edges: FlagEdge[]): void => {
    const c = set.stone;
    const k = c.slabFace;
    const place = (x: number, y: number, z: number): number[] => fromTrunk(plan, [o[0] + u[0] * x + v[0] * y + n[0] * z, o[1] + u[1] * x + v[1] * y + n[1] * z, o[2] + u[2] * x + v[2] * y + n[2] * z]);
    const lean = (x: number, y: number, z: number): number[] => {
      const l = Math.sqrt(x * x + y * y + z * z) || 1;
      return [(u[0] * x + v[0] * y + n[0] * z) / l, (u[1] * x + v[1] * y + n[1] * z) / l, (u[2] * x + v[2] * y + n[2] * z) / l];
    };
    type P = readonly [number, number, number];
    /** Four corners in the face's own measure, wound so the quad looks the way its normal does. */
    const quad = (a: P, b: P, cc: P, d: P, nm: P, tones: readonly (readonly number[])[]): void => {
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const facing = (e1[1]! * e2[2]! - e1[2]! * e2[1]!) * nm[0] + (e1[2]! * e2[0]! - e1[0]! * e2[2]!) * nm[1] + (e1[0]! * e2[1]! - e1[1]! * e2[0]!) * nm[2];
      const corners = [a, b, cc, d];
      for (const i of facing >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
        stoneAt.push(...place(...corners[i]!));
        stoneNormal.push(...lean(...nm));
        stoneColour.push(...tones[i]!);
      }
    };
    const off = KERB_MORTAR;
    const mortar = k.mortar;
    quad([0, 0, off], [w, 0, off], [w, h, off], [0, h, off], [0, 0, 1], [mortar, mortar, mortar, mortar]);
    // The flags' edge: each flag's own piece, in steps along it, each step standing out and hanging down a little
    // differently, so the edge is a broken line and not a ruled one.
    // worn: how far its upper corner is worn off, down its face and in along its top.
    type Node = { x: number; z: number; foot: number; worn: number };
    const rims = edges.map((e) => {
      const r = (i: number): number => hash01(seed * 977 + e.id, i, 9);
      const thick = e.thick;
      const steps = Math.max(1, Math.round((e.to - e.from) / k.rim.step));
      const fall = k.rim.tilt * (2 * r(2) - 1);
      const nodes: Node[] = [];
      for (let j = 0; j <= steps; j++) {
        const end = j === 0 || j === steps;
        const z = Math.max(0.004, e.over + (end ? 0 : k.rim.wander * (2 * r(20 + j) - 1)));
        nodes.push({
          x: e.from + ((e.to - e.from) * j) / steps,
          z,
          foot: h - Math.min(k.rim.thick[1], Math.max(k.rim.thick[0], thick + fall * ((2 * j) / steps - 1) + k.rim.uneven * (2 * r(60 + j) - 1))),
          worn: Math.min(k.rim.worn[0] + (k.rim.worn[1] - k.rim.worn[0]) * r(140 + j), 0.6 * z, z - 0.003),
        });
      }
      return { e, r, steps, nodes };
    });
    /** The edge over a place along the face: how far it stands out there and how high its foot hangs. */
    const rimAt = (x: number): { z: number; foot: number } => {
      for (const rim of rims) {
        for (let j = 0; j < rim.steps; j++) {
          const [a, b] = [rim.nodes[j]!, rim.nodes[j + 1]!];
          if (x >= a.x && x <= b.x) {
            const t = (x - a.x) / (b.x - a.x || 1);
            return { z: a.z + (b.z - a.z) * t, foot: a.foot + (b.foot - a.foot) * t };
          }
        }
      }
      return { z: 0, foot: h - k.rim.thick[1] };
    };
    /** The lowest the edge hangs between two places along the face. */
    const under = (from: number, to: number): number => {
      let low = Math.min(rimAt(Math.max(0, from)).foot, rimAt(Math.min(w, to)).foot);
      for (const rim of rims) for (const node of rim.nodes) if (node.x > from && node.x < to) low = Math.min(low, node.foot);
      return low;
    };
    /** The least the edge stands out between two places along the face. */
    const least = (from: number, to: number): number => {
      let z = Math.min(rimAt(Math.max(0, from)).z, rimAt(Math.min(w, to)).z);
      for (const rim of rims) for (const node of rim.nodes) if (node.x > from && node.x < to) z = Math.min(z, node.z);
      return z;
    };
    /** The share of its tone a place keeps in the edge's shade: at so far along and so high, standing out so far. */
    const shaded = (x: number, y: number, z: number): number => {
      const rim = rimAt(x);
      const over = rim.z - z;
      if (over <= 0 || y >= rim.foot) return 1;
      const deep = 1 - (1 - k.rim.under) * Math.min(1, over / k.rim.over[1]);
      const t = (rim.foot - y) / (over * k.rim.shade);
      return t <= 1 ? deep : t >= 2 ? 1 : deep + (1 - deep) * (t - 1);
    };
    // The course: each stone a lump over the mortar. Its shoulder climbs from the joint in two steps, its face is
    // uneven and leans its own way, and it is mottled in two or three tones of its own. Every normal is the mesh's
    // own: the mean of the faces that meet at a point, so a shoulder looks where it turns.
    const course = layKerbStones(w, k.bed, under, seed, k.stones);
    // Some lie nearly flush with the mortar: so many as the share says, those whose draws are the least.
    const draws = course.map((st) => hash01(seed * 977 + st.id, 6, 7));
    const flush = draws.map((d, i) => draws.filter((o, j) => o < d || (o === d && j < i)).length < Math.round(course.length * k.flush.share));
    for (const stone of course) {
      const r = (i: number): number => hash01(seed * 977 + stone.id, i, 7);
      const light = k.light[0] + (k.light[1] - k.light[0]) * r(3);
      const toned = (pick: number, to: number): number[] => {
        const tone = c.tones[Math.floor(pick * c.tones.length)]!;
        const share = to / (0.2126 * tone[0] + 0.7152 * tone[1] + 0.0722 * tone[2]);
        return [tone[0] * share, tone[1] * share, tone[2] * share];
      };
      const tint = toned(r(2), light);
      const dark = toned(r(2), light * (1 - k.mottle));
      const pale = toned(r(12), light * (1 + k.mottle));
      const three = r(13) >= k.twoTones;
      // No stone stands out past the edge over it.
      const xs = stone.outline.map((q) => q[0]);
      const proud = flush[stone.id] ? k.flush.relief : k.relief;
      const tall = Math.min(proud[0] + (proud[1] - proud[0]) * r(1), (least(Math.min(...xs), Math.max(...xs)) - off) / (1 + k.lump + k.tilt * 0.5));
      // A stone that hardly stands out has hardly a shade where it meets the mortar.
      const foot = 1 - (1 - k.foot) * Math.min(1, tall / k.relief[0]);
      const tx = k.tilt * (r(4) - 0.5) * (tall / (stone.long / 2));
      const ty = k.tilt * (r(5) - 0.5) * (tall / (stone.high / 2));
      const N = stone.outline.length;
      const cx = stone.outline.reduce((sum, q) => sum + q[0], 0) / N;
      const cy = stone.outline.reduce((sum, q) => sum + q[1], 0) / N;
      const reach = Math.sqrt(stone.long * stone.high);
      /** A soft patchwork over the face, 0 to 1, the same at the same place every time. */
      const patch = (x: number, y: number, of: number): number => {
        const [gx, gy] = [x / k.patch[0], y / k.patch[1]];
        const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
        const [fx, fy] = [gx - ix, gy - iy];
        const [sx, sy] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
        const at = (i: number, j: number): number => hash01(seed * 977 + stone.id, (ix + i) * 131 + (iy + j) * 17 + 1000 * of, 11);
        return (at(0, 0) * (1 - sx) + at(1, 0) * sx) * (1 - sy) + (at(0, 1) * (1 - sx) + at(1, 1) * sx) * sy;
      };
      const step = (lo: number, hi: number, x: number): number => {
        const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo)));
        return t * t * (3 - 2 * t);
      };
      const mottled = (x: number, y: number): number[] => {
        const m = patch(x, y, 1);
        const toDark = 1 - step(three ? 0.38 : 0.45, three ? 0.46 : 0.55, m);
        const toPale = three ? step(0.54, 0.62, m) : 0;
        return [0, 1, 2].map((i) => tint[i]! + (dark[i]! - tint[i]!) * toDark + (pale[i]! - tint[i]!) * toPale);
      };
      // Rings from the outline in: at the joint, two steps of the shoulder, the face half way in, and the middle.
      const rings: [number, number, number][] = [[0, 0, foot], [k.edge[0], 0.6, (1 + foot) / 2], [k.edge[1], 0.92, 1], [-1, 1, 1]];
      type Vert = { at: [number, number, number]; nm: [number, number, number]; cl: number[] };
      const verts: Vert[] = [];
      const vert = (x: number, y: number, up: number, shade: number, face: boolean): number => {
        // A stone's face stands clear of the mortar and of the edge's shade drawn on it, however flush it lies.
        const z = Math.max(up > 0.9 ? KERB_SHADE + 0.0005 : 0, up * Math.max(0.3 * tall, tall * (face ? 1 + k.lump * (2 * patch(x, y, 2) - 1) : 1) + (up > 0.9 ? tx * (x - cx) + ty * (y - cy) : 0)));
        const keep = shade * shaded(x, y, off + z);
        verts.push({ at: [x, y, off + z], nm: [0, 0, 0], cl: mottled(x, y).map((v) => v * keep) });
        return verts.length - 1;
      };
      const ring = rings.map(([inward, up, shade]) => stone.outline.map((q) => {
        const [dx, dy] = [q[0] - cx, q[1] - cy];
        const l = Math.sqrt(dx * dx + dy * dy) || 1;
        const keep = inward < 0 ? 0.5 : Math.max(0.5, 1 - inward / Math.max(l, 0.3 * reach));
        return vert(cx + dx * keep, cy + dy * keep, up, shade, inward < 0);
      }));
      const middle = vert(cx, cy, 1, 1, true);
      const tris: [number, number, number][] = [];
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        for (let level = 0; level + 1 < rings.length; level++) {
          tris.push([ring[level]![i]!, ring[level]![j]!, ring[level + 1]![j]!], [ring[level]![i]!, ring[level + 1]![j]!, ring[level + 1]![i]!]);
        }
        tris.push([ring[rings.length - 1]![i]!, ring[rings.length - 1]![j]!, middle]);
      }
      const cross = (t: readonly [number, number, number]): [number, number, number] => {
        const [a, b, d] = [verts[t[0]]!.at, verts[t[1]]!.at, verts[t[2]]!.at];
        const [e1, e2] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]];
        return [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
      };
      for (const t of tris) {
        const nm = cross(t);
        // Every face of a lump looks out of the wall: one found wound the other way is turned over.
        if (nm[2] < 0) { [t[1], t[2]] = [t[2], t[1]]; nm[0] = -nm[0]; nm[1] = -nm[1]; nm[2] = -nm[2]; }
        for (const i of t) { const v = verts[i]!; v.nm[0] += nm[0]; v.nm[1] += nm[1]; v.nm[2] += nm[2]; }
      }
      for (const t of tris) for (const i of t) {
        const v = verts[i]!;
        stoneAt.push(...place(...v.at));
        stoneNormal.push(...lean(...v.nm));
        stoneColour.push(...v.cl);
      }
    }
    // The edge's own pieces.
    const tri = (a: P, b: P, cc: P, nm: P, tone: readonly number[]): void => {
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const e2 = [cc[0] - a[0], cc[1] - a[1], cc[2] - a[2]];
      const facing = (e1[1]! * e2[2]! - e1[2]! * e2[1]!) * nm[0] + (e1[2]! * e2[0]! - e1[0]! * e2[2]!) * nm[1] + (e1[0]! * e2[1]! - e1[1]! * e2[0]!) * nm[2];
      for (const q of facing >= 0 ? [a, b, cc] : [a, cc, b]) {
        stoneAt.push(...place(...q));
        stoneNormal.push(...lean(...nm));
        stoneColour.push(...tone);
      }
    };
    for (const { e, r, steps, nodes } of rims) {
      const node = (j: number): Node => nodes[j]!;
      // Its top is a shoulder, not a flag's top: from the flag's own edge it falls outward, and its normal says so.
      const inner = -0.002;
      const head = (z: number): number => h + e.rise - k.rim.fall * (z - inner);
      const tone = (share: number): number[] => [e.tint[0]! * share, e.tint[1]! * share, e.tint[2]! * share];
      for (let j = 0; j < steps; j++) {
        const a = node(j);
        const b = node(j + 1);
        const run = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.z - a.z) * (b.z - a.z)) || 1;
        const face = tone(e.face * (0.9 + 0.2 * r(100 + j)));
        // Its face ends under its upper corner, which is worn off: a strip from the face up and in to the top,
        // that looks where it lies, up and out, and so takes the light from above that an upright face does not.
        const [fa, fb]: [P, P] = [[a.x, head(a.z) - a.worn, a.z], [b.x, head(b.z) - b.worn, b.z]];
        const [ta, tb]: [P, P] = [[a.x, head(a.z - a.worn), a.z - a.worn], [b.x, head(b.z - b.worn), b.z - b.worn]];
        quad([a.x, a.foot, a.z], [b.x, b.foot, b.z], fb, fa, [-(b.z - a.z) / run, 0, (b.x - a.x) / run], [face, face, face, face]);
        const [d1, d2] = [[tb[0] - fa[0], tb[1] - fa[1], tb[2] - fa[2]], [ta[0] - fb[0], ta[1] - fb[1], ta[2] - fb[2]]];
        const turn: [number, number, number] = [d1[1]! * d2[2]! - d1[2]! * d2[1]!, d1[2]! * d2[0]! - d1[0]! * d2[2]!, d1[0]! * d2[1]! - d1[1]! * d2[0]!];
        const out = turn[2] < 0 ? -1 : 1;
        quad(fa, fb, tb, ta, [turn[0] * out, turn[1] * out, turn[2] * out], [face, face, face, face]);
        quad([a.x, head(inner), inner], [b.x, head(inner), inner], tb, ta, [0, 1, k.rim.fall], [e.tint, e.tint, e.tint, e.tint]);
        const under = tone(k.rim.under);
        quad([a.x, a.foot, 0], [b.x, b.foot, 0], [b.x, b.foot, b.z], [a.x, a.foot, a.z], [0, -1, 0], [under, under, under, under]);
        // The shade it throws on the mortar under it.
        // The further an edge stands out the darker and the longer its shade; a narrow edge throws next to none.
        const dim = (z: number): number[] => {
          const keep = 1 - (1 - k.rim.under) * Math.min(1, z / k.rim.over[1]);
          return [mortar[0] * keep, mortar[1] * keep, mortar[2] * keep];
        };
        const [da, db] = [dim(a.z), dim(b.z)];
        const [sa, sb] = [a.foot - a.z * k.rim.shade, b.foot - b.z * k.rim.shade];
        const lies = off + KERB_SHADE;
        quad([a.x, sa, lies], [b.x, sb, lies], [b.x, b.foot, lies], [a.x, a.foot, lies], [0, 0, 1], [da, db, db, da]);
        quad([a.x, 2 * sa - a.foot, lies], [b.x, 2 * sb - b.foot, lies], [b.x, sb, lies], [a.x, sa, lies], [0, 0, 1], [mortar, mortar, db, da]);
      }
      // Its two ends look along the face, each its own way, and are cut to the worn corner.
      const side = tone(k.rim.side);
      for (const [at, way] of [[node(0), -1], [node(steps), 1]] as const) {
        quad([at.x, at.foot, 0], [at.x, at.foot, at.z], [at.x, head(at.z) - at.worn, at.z], [at.x, head(0), 0], [way, 0, 0], [side, side, side, side]);
        tri([at.x, head(at.z) - at.worn, at.z], [at.x, head(at.z - at.worn), at.z - at.worn], [at.x, head(0), 0], [way, 0, 0], side);
      }
    }
  };

  // The shell on the plan's own pieces, by the same names. The floor, the ceiling and the side walls go on past the
  // open front by the room's own measure (beyondFront, no less than the shell's reach of row 50, and closed by a
  // front wall behind every lens), and the floor, the ceiling and the back wall go on under the left wall's line by
  // the shell's reach, for the lenses the film sets outside that wall. What is added has no place of its own on the
  // light sheets: it takes the baked light of the nearest edge of the piece it lengthens.
  for (const p of wallPieces(plan, { front: 0, left: SHELL_REACH.left })) {
    const g = piece(p.name);
    if (p.name === 'floor' || p.name === 'ceiling') {
      box(g, p.name === 'floor' ? 'floor' : 'ceiling', [p.size[0], p.size[1], p.size[2] + far], [p.at[0], p.at[1], p.at[2] + far / 2]);
    } else {
      box(g, 'plaster', p.size, p.at);
      if (p.name === 'left wall' || p.name === 'right wall') {
        box(g, 'plaster', [t, height, far], [p.at[0], height / 2, depth + far / 2]);
      }
    }
  }
  span(piece('front wall'), 'plaster', [-SHELL_REACH.left, 0, depth + far], [width, height, depth + far + t]);

  // The far wall's dressing, for the tree's mirror balls: a cased doorway with a closed door, a skirting board, two
  // framed pictures and a window of the room's own window's make, all one mesh in its own colours on the wall's
  // face. No lens of the film or of the first view sees it. Every box is given by where it lies along the wall,
  // how high, and how far it stands into the room; the face against the wall is left out.
  {
    const w = set.farWall;
    const face = depth + far;
    const at: number[] = [];
    const normal: number[] = [];
    const colour: number[] = [];
    /** A corner on the wall: so far along, so high, so far into the room. */
    const quad = (corners: readonly (readonly [number, number, number])[], n: readonly number[], tones: readonly Rgb[]): void => {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const c = corners[i]!;
        at.push(...fromTrunk(plan, [c[0], c[1], face - c[2]]));
        normal.push(n[0]!, n[1]!, n[2]!);
        colour.push(...tones[i]!);
      }
    };
    const block = (x0: number, x1: number, y0: number, y1: number, out: number, tone: Rgb): void => {
      const four = [tone, tone, tone, tone];
      quad([[x1, y0, out], [x0, y0, out], [x0, y1, out], [x1, y1, out]], [0, 0, -1], four);
      quad([[x0, y0, out], [x0, y0, 0], [x0, y1, 0], [x0, y1, out]], [-1, 0, 0], four);
      quad([[x1, y0, 0], [x1, y0, out], [x1, y1, out], [x1, y1, 0]], [1, 0, 0], four);
      quad([[x1, y1, out], [x0, y1, out], [x0, y1, 0], [x1, y1, 0]], [0, 1, 0], four);
      quad([[x1, y0, 0], [x0, y0, 0], [x0, y0, out], [x1, y0, out]], [0, -1, 0], four);
    };
    const paint = set.surfaces.darkPaint;
    const d = w.door;
    const d0 = d.at - d.wide / 2;
    const d1 = d.at + d.wide / 2;
    // The skirting, broken at the doorway.
    block(0, d0 - d.casing, 0, w.skirting, 0.02, paint);
    block(d1 + d.casing, width, 0, w.skirting, 0.02, paint);
    // The casing, the door a little way back in it, its panels and its knob.
    block(d0 - d.casing, d0, 0, d.high + d.casing, 0.035, paint);
    block(d1, d1 + d.casing, 0, d.high + d.casing, 0.035, paint);
    block(d0, d1, d.high, d.high + d.casing, 0.035, paint);
    block(d0, d1, 0, d.high, 0.015, set.surfaces.timber);
    const stile = d.stile;
    const [across, up] = d.panels;
    const pw = (d.wide - stile * (across + 1)) / across;
    const ph = (d.high - stile * (up + 1) - 0.1) / up;
    for (let i = 0; i < across; i++) for (let j = 0; j < up; j++) {
      const x = d0 + stile + i * (pw + stile);
      const y = 0.1 + stile + j * (ph + stile);
      block(x, x + pw, y, y + ph, 0.024, set.surfaces.timber.map((c) => c * d.sunk) as unknown as Rgb);
    }
    block(d1 - 0.09, d1 - 0.045, 0.98, 1.025, 0.07, d.knob);
    // The pictures: a frame, a pale mount, and the picture in two tones.
    for (const p of w.pictures) {
      const [x0, x1, y0, y1] = [p.at[0] - p.size[0] / 2, p.at[0] + p.size[0] / 2, p.at[1] - p.size[1] / 2, p.at[1] + p.size[1] / 2];
      block(x0, x1, y0, y1, 0.03, w.frame);
      block(x0 + 0.04, x1 - 0.04, y0 + 0.04, y1 - 0.04, 0.034, w.mount);
      const [a0, a1, b0, b1] = [x0 + 0.1, x1 - 0.1, y0 + 0.1, y1 - 0.1];
      quad([[a1, b0, 0.038], [a0, b0, 0.038], [a0, b1, 0.038], [a1, b1, 0.038]], [0, 0, -1], [p.lower, p.lower, p.upper, p.upper]);
    }
    // The window, of the room's own window's make: the frame, the sill, the bars of two sashes with the meeting
    // rail between them, and the pane. The pane's corners carry the night's colours with 2 added, which the
    // surface reads as "not lit, at the window's own level": the snow on the ground at its foot, the far trees
    // (the tone the night's own sheet gives them) and the sky over them.
    const o = plan.openings[0];
    if (o) {
      const wide = o.to - o.from;
      const high = o.head - o.sill;
      const [x0, x1] = [w.window - wide / 2, w.window + wide / 2];
      const rim = 0.05;
      const bar = 0.022;
      block(x0, x0 + rim, o.sill, o.head, 0.05, paint);
      block(x1 - rim, x1, o.sill, o.head, 0.05, paint);
      block(x0 + rim, x1 - rim, o.head - rim, o.head, 0.05, paint);
      block(x0 - 0.03, x1 + 0.03, o.sill - 0.04, o.sill + rim, w.proud, paint);
      const { across: cols, rows, rail } = set.panes;
      for (let i = 1; i < cols; i++) block(x0 + (wide * i) / cols - bar / 2, x0 + (wide * i) / cols + bar / 2, o.sill + rim, o.head - rim, 0.03, paint);
      for (let i = 1; i < rows; i++) {
        const half = i * 2 === rows ? rail / 2 : bar / 2;
        block(x0 + rim, x1 - rim, o.sill + (high * i) / rows - half, o.sill + (high * i) / rows + half, i * 2 === rows ? 0.04 : 0.032, paint);
      }
      const night = (c: Rgb): Rgb => [c[0] + 2, c[1] + 2, c[2] + 2];
      const sky = (k: number): Rgb => night([0, 1, 2].map((i) => set.outside.skyLow[i]! + (set.outside.skyHigh[i]! - set.outside.skyLow[i]!) * k) as unknown as Rgb);
      const trees = night([0.012, 0.022, 0.055]);
      const [p0, p1, q0, q1] = [x0 + rim, x1 - rim, o.sill + rim, o.head - rim];
      const snow = night(set.outside.ground.map((c) => c * w.sky.snowTone) as unknown as Rgb);
      const drift = q0 + (q1 - q0) * w.sky.snow;
      const line = q0 + (q1 - q0) * w.sky.trees;
      quad([[p1, q0, 0.005], [p0, q0, 0.005], [p0, drift, 0.005], [p1, drift, 0.005]], [0, 0, -1], [snow, snow, snow, snow]);
      quad([[p1, drift, 0.005], [p0, drift, 0.005], [p0, line, 0.005], [p1, line, 0.005]], [0, 0, -1], [trees, trees, trees, trees]);
      quad([[p1, line, 0.005], [p0, line, 0.005], [p0, q1, 0.005], [p1, q1, 0.005]], [0, 0, -1], [sky(w.sky.foot), sky(w.sky.foot), sky(w.sky.head), sky(w.sky.head)]);
    }
    mesh(piece('far wall dressing'), 'far wall dressing', 'joinery', at, normal, colour);
  }

  // The window: the night outside on a sheet a little way out, the frame and its bars, the falling snow.
  let snow: THREE.Mesh | null = null;
  for (const o of plan.openings) {
    const g = piece(`${o.name} view`);
    const mid = (o.from + o.to) / 2;
    const y = (o.sill + o.head) / 2;
    const w = o.to - o.from;
    const h = o.head - o.sill;
    const long = o.wall === 'back' ? width : depth;
    const turn = o.wall === 'back' ? 0 : o.wall === 'left' ? Math.PI / 2 : -Math.PI / 2;
    /** A box on this wall: from so far along, so high, so far into the room, to the same of its other corner. */
    const on = (kind: Kind, a: readonly [number, number, number], b: readonly [number, number, number], mark = 0): void => {
      const p = onWall(o.wall, a[0], a[1], a[2]);
      const q = onWall(o.wall, b[0], b[1], b[2]);
      span(g, kind, [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.min(p[2], q[2])], [Math.max(p[0], q[0]), Math.max(p[1], q[1]), Math.max(p[2], q[2])], mark);
    };
    const outside = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: OUTSIDE,
      uniforms: {
        uTurnBack: turnBack, uHigh: { value: v3(set.outside.skyHigh) }, uLow: { value: v3(set.outside.skyLow) }, uGround: { value: v3(set.outside.ground) }, uWindow: windowLight,
        uTrees: { value: v3(set.outside.trees.colour) }, uTreeLine: { value: new THREE.Vector3(set.outside.trees.line, set.outside.trees.soft, set.outside.trees.dark) },
        uHaze: { value: v3(set.outside.haze.colour) }, uHazeLay: { value: new THREE.Vector3(set.outside.haze.high, set.outside.haze.low, set.outside.haze.uneven) },
        uFirs: { value: set.outside.trees.firs.map((k) => new THREE.Vector3(...k)) }, uGroundLay: { value: new THREE.Vector3(set.outside.groundLay.left, set.outside.groundLay.right, set.outside.groundLay.soft) },
        uHazeGrain: { value: new THREE.Vector3(set.outside.haze.drifts[0], set.outside.haze.drifts[1], set.outside.haze.edge) }, uBoughs: { value: set.outside.trees.snow }, uHazeMiddle: { value: set.outside.haze.middle },
        uHazeStreaks: { value: new THREE.Vector3(set.outside.haze.streaks[0], set.outside.haze.streaks[1], set.outside.haze.streaks[2]) },
        uNightFall: { value: new THREE.Vector2(set.outside.nightFall.head, set.outside.nightFall.sill) },
      },
    });
    materials.push(outside);
    add(g, sheet, outside, [w + 3.2, h + 1.6, 1], onWall(o.wall, mid, y, -t - 0.9)).rotation.y = turn;
    const rim = 0.05;
    on('darkPaint', [o.from, o.sill, -t], [o.from + rim, o.head, 0]);
    on('darkPaint', [o.to - rim, o.sill, -t], [o.to, o.head, 0]);
    on('darkPaint', [o.from, o.head - rim, -t], [o.to, o.head, 0]);
    on('darkPaint', [o.from - 0.03, o.sill - 0.04, -t], [o.to + 0.03, o.sill + rim, 0.05]);
    // The skirting board along this wall at the floor (skirting in the settings): one plain board in the frame's
    // paint, from the bookcase's front (or the wall's end) to the room's open front.
    if (o.wall === 'right') {
      const caseAt = plan.boxes.find((b) => b.name === 'bookshelf right');
      on('darkPaint', [caseAt ? caseAt.at[2] + caseAt.size[2] / 2 : 0, 0, 0], [long, set.skirting.high, set.skirting.proud]);
    }
    // Two sashes, one over the other, each a frame of its own with so many rows of panes: the upper one hangs
    // behind the lower, their rails meet in the middle of the opening, and the catch sits on the lower one's rail.
    const { across, rows } = set.panes;
    const sash = set.sash;
    const [in0, in1, foot, head] = [o.from + rim, o.to - rim, o.sill + rim, o.head - rim];
    const meet = (foot + head) / 2;
    const sashOf = (lo: number, hi: number, depth: readonly [number, number], low: number, high: number): void => {
      const [back, front] = [-depth[0], -depth[1]];
      on('darkPaint', [in0, lo, back], [in0 + sash.stile, hi, front]);
      on('darkPaint', [in1 - sash.stile, lo, back], [in1, hi, front]);
      on('darkPaint', [in0 + sash.stile, lo, back], [in1 - sash.stile, lo + low, front]);
      on('darkPaint', [in0 + sash.stile, hi - high, back], [in1 - sash.stile, hi, front]);
      const [p0, p1, q0, q1] = [in0 + sash.stile, in1 - sash.stile, lo + low, hi - high];
      for (let i = 1; i < across; i++) {
        const at = p0 + ((p1 - p0) * i) / across;
        on('darkPaint', [at - sash.bar / 2, q0, front - sash.deep], [at + sash.bar / 2, q1, front]);
      }
      // The level bars stand a hair behind the upright ones, so that no two faces lie in one plane where they cross.
      for (let i = 1; i < rows / 2; i++) {
        const at = q0 + ((q1 - q0) * i * 2) / rows;
        on('darkPaint', [p0, at - sash.bar / 2, front - sash.deep], [p1, at + sash.bar / 2, front - 0.002]);
      }
      // Each pane's pale line: a thin strip at the face of the bars along the pane's left side, its foot and its
      // head, as the approved room's panes have it. Marked boxes of the same mesh, so no draw is added.
      // The mark says how much of the line's light a strip keeps: 2 is all of it (the left side), and the foot and
      // the head carry 3 less their share, so the surface reads the share as 3 less the mark.
      const e = sash.edge;
      for (let i = 0; i < across; i++) {
        const left = i === 0 ? p0 : p0 + ((p1 - p0) * i) / across + sash.bar / 2;
        const right = i === across - 1 ? p1 : p0 + ((p1 - p0) * (i + 1)) / across - sash.bar / 2;
        for (let k = 0; k < rows / 2; k++) {
          const low0 = k === 0 ? q0 : q0 + ((q1 - q0) * k * 2) / rows + sash.bar / 2;
          const high0 = k === rows / 2 - 1 ? q1 : q0 + ((q1 - q0) * (k + 1) * 2) / rows - sash.bar / 2;
          on('darkPaint', [left, low0, front - e.deep], [left + e.wide, high0, front + e.proud], 2);
          on('darkPaint', [left + e.wide, low0, front - e.deep], [right, low0 + e.wide, front + e.proud], 3 - e.keeps.foot);
          on('darkPaint', [left + e.wide, high0 - e.wide, front - e.deep], [right, high0, front + e.proud], 3 - e.keeps.head);
        }
      }
    };
    sashOf(meet - sash.meeting / 2, head, sash.upper, sash.meeting, sash.top);
    sashOf(foot, meet + sash.meeting / 2, sash.lower, sash.bottom, sash.meeting);
    const mid0 = (in0 + in1) / 2;
    on('darkPaint', [mid0 - sash.latch[0] / 2, meet + sash.meeting / 2, -sash.lower[1] - sash.latch[2]], [mid0 + sash.latch[0] / 2, meet + sash.meeting / 2 + sash.latch[1], -sash.lower[1]]);
    if (o.name === 'window') {
      // Drapes on a rod with rings, one each side and down to the floor, as far as the wall lets them: the one on
      // the side of the tree is the broader. Stand-ins: cloth in folds laid unlike by rule (each fold its own
      // width, depth and lean, by its number and no chance), a plain wave at the foot and narrower toward the
      // rings, deepest where the trunk is far. A fold stands a share (stand) of the hang's greatest depth off the
      // wall, so a lens that looks at the wall aslant sees into the valleys. The bake knows the hang as slices of
      // the greatest depth and shades the wall as by a cloth that deep; the drawn cloth lies inside them, about
      // half as deep. Named, to be made one at the next bake.
      const top = o.head + 0.2;
      const c = clothDrawn(set.curtain, set.windowNearer);
      const broad = broadDrawn(set.curtain.broad, set.windowNearer);
      const F = c.folds;
      const hung = drapesDrawn(plan, c, broad).filter((d) => d.wall === o.wall && d.to > o.from - 1 && d.from < o.to + 1);
      const cloth: number[] = [];
      const clothNormal: number[] = [];
      const clothSays: number[] = [];
      const clothKeeps: number[] = [];
      const iron: number[] = [];
      const ironNormal: number[] = [];
      const into = onWallOf(o.wall, 0, 0, 1).map((v, i) => v - onWallOf(o.wall, 0, 0, 0)[i]!);
      const along = onWallOf(o.wall, 1, 0, 0).map((v, i) => v - onWallOf(o.wall, 0, 0, 0)[i]!);
      // The head, read off the approved room: the cloth hangs on the rod itself and hides it, with no rings. Its
      // top edge stands over the rod's middle (head.over), so the rod comes down under the cloth's own top and
      // the cloth is no higher than it was. The rod lies against the wall (head.rod) and the cloth's band before
      // it, because the cloth must hide the rod inside the depth the bake knows, which by the tree is little
      // (0.0335 m off the wall). So the rod's ball ends sink 0.010 m into the wall: under 3 pixels at the hero
      // lens, at the ball's back. To be made one with the bake at the next bake.
      const H = F.head;
      const rodY = H.on ? top - H.over : top + 0.03;
      const rodOff = H.on ? H.rod : c.rod[1];
      for (const d of hung) {
        const which = d.from < o.from ? 0 : 1;
        // The drape hung broader has folds of its own width: fewer and broader, as the approved room's.
        const count = Math.max(2, Math.round((d.to - d.from) / (broad.on && which === 1 ? broad.fold : c.fold)));
        // Each fold has its width, depth and lean at the foot and others at the head, by its number, and goes
        // from the one to the other on the way down: no fold runs straight at one width and one dark.
        // How high each row of the cloth stands, as a share of its height: even rows, and with the head two more
        // in the last, one where the band begins and one a band's height under it, where the pleats end.
        const band = H.on ? H.band / (d.top - d.bottom) : 0;
        const heights = Array.from({ length: F.rows + 1 }, (_, row) => row / F.rows);
        if (H.on) heights.splice(F.rows, 1, 1 - 2 * band, 1 - band, 1);
        const rows = heights.length - 1;
        const say = (f: number, salt: number, row: number): number => {
          const h = heights[row]!;
          const s = F.wander * h * h * (3 - 2 * h);
          return hash01(f, which, salt) * (1 - s) + hash01(f, which, salt + 10) * s;
        };
        const starts = Array.from({ length: rows + 1 }, (_, row) => {
          const wide = Array.from({ length: count }, (_, f) => 1 + F.unlike * (2 * say(f, 71, row) - 1));
          const all = wide.reduce((sum, w) => sum + w, 0);
          const at = [d.from];
          for (const w of wide) at.push(at[at.length - 1]! + ((d.to - d.from) * w) / all);
          return at;
        });
        const steps = count * F.steps;
        // The flat panel at the window's end (head.panel: the share of each drape's width, the left drape's first):
        // a fold whose middle at the head lies in that share dies out upward, from where the pleats begin to under
        // the band, and from there up the cloth hangs flat from the rod with no crease. The first fold that dies
        // keeps its inner crease, so the last pleat's fold bounds the panel.
        const flatShare = H.on && H.panel.on ? H.panel.wide[which]! : 0;
        const windowEnd = which === 0 ? 1 : -1;
        const dies = Array.from({ length: count }, (_, f) => {
          const mid = (starts[rows]![f]! + starts[rows]![f + 1]!) / 2;
          return flatShare > 0 && (windowEnd > 0 ? d.to - mid : mid - d.from) < flatShare * (d.to - d.from);
        });
        // On which side of this drape the tree stands, along the wall.
        const toTree = (d.from + d.to) / 2 > (o.wall === 'back' ? plan.tree[0] : plan.tree[1]) ? -1 : 1;
        // A place on the cloth: so far along the wall, so far off it, and how far out of its valley it stands.
        // The head in pleats (head.pleats, behind its own word): in the band the drape carries a whole number of
        // pleats of one width, a crease at each end of the drape and between two pleats. Each pleat takes a whole
        // number of the cloth's own columns, so every crease lies on a column and none is lost between two.
        const P = H.pleats;
        const pleated = H.on && P.on && (P.both || which === 0);
        const pleats = Math.max(1, Math.min(Math.floor(steps / 2), Math.round((d.to - d.from) / P.pitch)));
        // The drape past the window, as the left's pair (the second word, both): each of its broad folds parts
        // into pleats toward the head on the fold's own columns (toFold to a fold), so no column is laid anew and
        // a crease stands on every boundary of two folds, where it runs on into the fold's own crease.
        const paired = pleated && which === 1;
        const power = paired ? P.creasePast : P.crease;
        // The creases inside a fold: the columns where two of its pleats meet.
        const inner = Array.from({ length: Math.max(0, P.toFold - 1) }, (_, p) => Math.round(((p + 1) * F.steps) / P.toFold));
        // How far along the pleats a column stands: its pleat's number and its share of the way through it.
        const gather = (i: number): number => {
          if (paired) {
            const f = Math.min(count - 1, Math.floor(i / F.steps));
            const j = i - f * F.steps;
            const p = Math.min(P.toFold - 1, Math.floor((j * P.toFold) / F.steps));
            const from = Math.round((p * F.steps) / P.toFold);
            const to = Math.round(((p + 1) * F.steps) / P.toFold);
            return f * P.toFold + p + (j - from) / (to - from);
          }
          const p = Math.min(pleats - 1, Math.floor((i * pleats) / steps));
          const from = Math.round((p * steps) / pleats);
          const to = Math.round(((p + 1) * steps) / pleats);
          return p + (i - from) / (to - from);
        };
        const pleat = (i: number): number => 0.5 - 0.5 * cos(gather(i) * 2 * Math.PI);
        const place = (i: number, row: number): [number, number, number, number] => {
          const f = Math.min(count - 1, Math.floor(i / F.steps));
          const t = (i - f * F.steps) / F.steps;
          const inBand = H.on && heights[row]! > 1 - 1.5 * band;
          const a = pleated && !paired && inBand ? d.from + ((d.to - d.from) * gather(i)) / pleats : starts[row]![f]! + (starts[row]![f + 1]! - starts[row]![f]!) * t;
          const ridge = 0.5 + F.lean * (2 * say(f, 73, row) - 1);
          // Most folds are deep and a few near flat (few: the power on the fold's own number), so two ridges with
          // a flat fold between them read as one broad mass.
          const depth = 1 - F.shallow * pow(say(f, 72, row), F.few);
          const u = t < ridge ? (0.5 * t) / ridge : 0.5 + (0.5 * (t - ridge)) / (1 - ridge);
          const g = Math.max(0, (heights[row]! - F.gather) / (1 - F.gather));
          const wave = pow(0.5 - 0.5 * cos(u * 2 * Math.PI), H.on ? F.round : F.round + (F.pinch - F.round) * g * g * (3 - 2 * g));
          const deep = drapeDeep(plan, c, d.wall, a);
          // The pleats under the band: from the height the settings name (head.from) up to a band's height under
          // the band the crease between two faces grows narrower (head.crease: the power on the way down into
          // it), the faces broader, and the fold keeps its own depth. In the band the cloth lies flat before the
          // rod with small pinches: it keeps a share (head.flat) of its fold's standing and of its fold's depth.
          const rise = H.on ? Math.min(1, Math.max(0, (heights[row]! - H.from) / (1 - 2 * band - H.from))) : 0;
          // The drape hung broader keeps a narrow crease between broad faces all the way down: for the crease its
          // rows count as far up the pleats as its own power stands to the head's (broad.crease, the head's own by
          // test: the whole way, so its crease is the head's at every height).
          const n0 = broad.on && which === 1 ? Math.max(rise, Math.min(1, (broad.crease - 1) / Math.max(1e-9, H.crease - 1))) : rise;
          const crease = 1 + (H.crease - 1) * n0 * n0 * (3 - 2 * n0);
          // In the panel: nothing where the fold lives, and where it dies so much as the pleats have come in at
          // this height. The crease that bounds the panel (the first dying fold's corner next to a living one) is
          // left as it is.
          const bound = t === (windowEnd > 0 ? 0 : 1) && f - windowEnd >= 0 && f - windowEnd < count && !dies[f - windowEnd];
          const keep = dies[f] && !bound ? 1 - rise * rise * (3 - 2 * rise) : 1;
          // A pleat in the band: its own wave by its own crease, standing by the band's share; no fold's
          // depth and no dying fold speak there, so no part of the band lies flat.
          const gathered = pleated && inBand;
          const folded = gathered ? 1 - pow(1 - pleat(i), P.crease) : 0;
          const out = gathered ? folded * H.flat : H.on ? (1 - pow(1 - wave, crease)) * (inBand ? H.flat : 1) * keep : wave;
          const flat0 = c.proud[0] + 0.012;
          const most = flat0 + (deep - flat0) * F.stand;
          // The drape hung broader over the glass (curtain.broad) lies before the sill's board; its ridges stay.
          // With the window drawn nearer the tree (windowNearer) the other drape comes over the sill's end too,
          // and lies before it there, coming out to it over a hand's breadth along the wall.
          const k0 = Math.min(1, Math.max(0, (a - (o.from - 0.13)) / 0.1));
          const clear = which === 1 ? (broad.on ? broad.clear : 0) : set.windowNearer.on ? broad.clear * k0 * k0 * (3 - 2 * k0) : 0;
          // By the sill's end the tree is near and the folds may stand little: there the cloth comes out to clear the
          // board all the same, inside the depth the bake knows (deep), and lies flat.
          const reach = set.windowNearer.on && which === 0 ? Math.max(most, Math.min(deep, clear)) : most;
          const flat = clear > 0 ? Math.min(reach, Math.max(flat0, clear)) : flat0;
          const base = inBand ? Math.min(most, Math.max(flat, rodOff + c.rod[0] + H.clear)) : flat;
          // What the shade is told is not the fold's own wave but one whose top stands toward the tree (toLight of
          // a fold's width off its middle): the flank that looks at the tree comes out of the next ridge's shade
          // at once and holds its light over the ridge, and the flank turned away loses it slowly.
          const top = 0.5 + toTree * F.toLight;
          const v = t < top ? (0.5 * t) / top : 0.5 + (0.5 * (t - top)) / (1 - top);
          // The shade is told the head as it is told the folds, by no rule of its own: the narrower crease by the
          // same power, and in the band the share of its depth the cloth keeps there.
          const told = 0.5 - 0.5 * cos(v * 2 * Math.PI);
          const lit = H.on ? 1 - pow(1 - told, crease) : told;
          if (gathered) return [a, base + (Math.max(most, base) - base) * out, paired ? 1 - pow(1 - pleat(i), power) : folded, which === 1 ? P.deepPast : P.deep];
          // Under the band on the paired drape a crease inside a fold does not end at the band's foot: it runs on
          // and dies by its depth, evenly by height, down to the last row but two (the row under the pleats' end),
          // where it is gone. It never dies by what the corner says: that drape's shade is a step, and under a
          // step a floor that rises narrows the dark to a tip (drawings 2 and 3). The corner in the crease and
          // the one on each side of it say the pleat's own wave at the band's foot. As the crease dies the
          // corner in it comes a little out of its valley (tail, what it says on the row where the crease is
          // gone), so that under that row little dark is left on the way to the fold's own ridge; and the
          // corner on each side says what keeps the crease's width at half its dark where it was. The cloth's
          // form is the fold's own there, and every other corner is as with the word off.
          const j = i - f * F.steps;
          const last = rows - 3;
          if (paired && row >= last && i < steps && inner.some((c) => Math.abs(j - c) <= 1)) {
            const k = Math.min(1, Math.max(0, (heights[row]! - heights[last]!) / (1 - band - heights[last]!)));
            const s = P.tail * (1 - k);
            if (inner.includes(j)) return [a, base + (Math.max(most, base) - base) * depth * out, s, P.deepPast * k];
            // The corner beside the crease: where the dark stands at half the crease's own (the step's own two
            // numbers, found by halving), so far along the way from the crease's corner to this one as in the band.
            const C = c.cloth.second.crease;
            const step = (v: number): number => {
              const e = Math.min(1, Math.max(0, (v - C[0]) / (C[1] - C[0])));
              return 1 - e * e * (3 - 2 * e);
            };
            let lo = s;
            let hi = C[1];
            for (let n = 0; n < 30; n++) {
              const mid = (lo + hi) / 2;
              if (step(mid) > 0.5 * step(s)) lo = mid;
              else hi = mid;
            }
            const beside = 1 - pow(1 - pleat(i), power);
            return [a, base + (Math.max(most, base) - base) * depth * out, s + ((lo - s) * beside) / ((C[0] + C[1]) / 2), P.deepPast * k];
          }
          return [a, base + (Math.max(most, base) - base) * depth * out, lit, depth * (inBand ? H.flat : 1) * keep];
        };
        const lean = (i: number, row: number): number[] => {
          const p0 = place(Math.max(0, i - 1), row);
          const p1 = place(Math.min(steps, i + 1), row);
          const da = p1[0] - p0[0];
          const di = p1[1] - p0[1];
          const l = Math.sqrt(da * da + di * di) || 1;
          return [0, 1, 2].map((k) => (into[k]! * da - along[k]! * di) / l);
        };
        // The head's share of the fold's shade, by row (the shader's own rule for that shade, read here on the
        // cloth's corners): each row's mean of the shade over the cloth's own length, the body's mean over the rows where the
        // folds stand whole (up to head.from), and for each row above the body the body's mean over its own.
        const S = c.cloth;
        const rowShade = heights.map((_, row) => {
          let sum = 0;
          let wide = 0;
          for (let i = 0; i < steps; i++) {
            const p0 = place(i, row);
            const p1 = place(i + 1, row);
            const w = Math.sqrt((p1[0] - p0[0]) * (p1[0] - p0[0]) + (p1[1] - p0[1]) * (p1[1] - p0[1]));
            for (let k = 0; k < 4; k++) {
              const t = (k + 0.5) / 4;
              const said = Math.min(1, Math.max(0, p0[2] + (p1[2] - p0[2]) * t));
              // The drape past the window goes out of its valley by its own two numbers (cloth.second.crease), as
              // the shader has it, so its head's share is of its own shade.
              const e = Math.min(1, Math.max(0, (said - S.second.crease[0]) / (S.second.crease[1] - S.second.crease[0])));
              const shade = which === 1 ? 1 - e * e * (3 - 2 * e) : 1 - pow(said, S.curve);
              sum += (w / 4) * (S.ridge - (S.ridge - S.valley) * (p0[3] + (p1[3] - p0[3]) * t) * shade);
            }
            wide += w;
          }
          return sum / wide;
        });
        const body = heights.map((h, row) => ({ h, row })).filter((r) => !H.on || r.h <= H.from);
        let area = 0;
        for (let k = 0; k + 1 < body.length; k++) area += ((body[k + 1]!.h - body[k]!.h) * (rowShade[body[k]!.row]! + rowShade[body[k + 1]!.row]!)) / 2;
        const bodyShade = body.length > 1 ? area / (body[body.length - 1]!.h - body[0]!.h) : rowShade[0]!;
        const headKeeps = heights.map((h, row) => (H.on && h > H.from ? bodyShade / rowShade[row]! : 1));
        const put = (i: number, row: number): void => {
          const q = place(i, row);
          // With the pleats the top edge falls in each crease (head.pleats.dip) by the pleat's own creased form:
          // a pleat's top stays level at the cloth's top and each crease is a notch.
          const y = d.bottom + (d.top - d.bottom) * heights[row]! - (pleated && row === rows ? P.dip * pow(1 - pleat(i), P.crease) : 0);
          cloth.push(...fromTrunk(plan, onWallOf(d.wall, q[0], y, q[1])));
          clothNormal.push(...lean(i, row));
          clothSays.push(q[2], heights[row]!, q[3]);
          clothKeeps.push(headKeeps[row]!, 0);
        };
        for (let row = 0; row < rows; row++) {
          for (let i = 0; i < steps; i++) {
            const order = o.wall === 'left' ? [i + 1, i] : [i, i + 1];
            put(order[0]!, row); put(order[1]!, row); put(order[1]!, row + 1);
            put(order[0]!, row); put(order[1]!, row + 1); put(order[0]!, row + 1);
          }
        }
        // The rings the drape hangs by, each a round of short rods about the rod.
        for (let r = 0; r < (H.on ? 0 : c.rings); r++) {
          const a = d.from + ((d.to - d.from) * (r + 0.5)) / c.rings;
          for (let k = 0; k < 8; k++) {
            const t0 = (k / 8) * 2 * Math.PI;
            const t1 = ((k + 1) / 8) * 2 * Math.PI;
            rod(iron, ironNormal, onWallOf(d.wall, a, rodY - (c.ring - c.rod[0]) + c.ring * sin(t0), rodOff + c.ring * cos(t0)), onWallOf(d.wall, a, rodY - (c.ring - c.rod[0]) + c.ring * sin(t1), rodOff + c.ring * cos(t1)), 0.004, 5);
          }
        }
      }
      if (hung.length > 0) {
        const from = Math.max(0.01, Math.min(...hung.map((d) => d.from)) - 0.08);
        const to = Math.min(long - 0.01, Math.max(...hung.map((d) => d.to)) + 0.08);
        rod(iron, ironNormal, onWallOf(o.wall, from, rodY, rodOff), onWallOf(o.wall, to, rodY, rodOff), c.rod[0], 10);
        for (const a of [from, to]) {
          if (c.iron.on) {
            // The rod's end is a round ball, and inboard of it a clip holds the rod to the wall: a round plate on
            // the wall and a collar round the rod (curtain.iron). The rod stands so near the wall that the collar
            // sits in its plate.
            const clip = a === from ? a + c.iron.inboard : a - c.iron.inboard;
            ball(iron, ironNormal, onWallOf(o.wall, a, rodY, rodOff), along, c.iron.ball);
            rod(iron, ironNormal, onWallOf(o.wall, clip, rodY, 0), onWallOf(o.wall, clip, rodY, c.iron.plate[1]), c.iron.plate[0], 24);
            rod(iron, ironNormal, onWallOf(o.wall, clip - c.iron.collar[1] / 2, rodY, rodOff), onWallOf(o.wall, clip + c.iron.collar[1] / 2, rodY, rodOff), c.rod[0] + c.iron.collar[0], 24);
          } else {
            const lo = onWallOf(o.wall, a - 0.025, rodY - 0.025, rodOff - 0.025);
            const hi = onWallOf(o.wall, a + 0.025, rodY + 0.025, rodOff + 0.025);
            const l = [Math.min(lo[0], hi[0]), Math.min(lo[1], hi[1]), Math.min(lo[2], hi[2])];
            pillow(iron, ironNormal, l, [l[0]! + 0.05, l[1]! + 0.05, l[2]! + 0.05], 0.024);
          }
          on('darkPaint', [a - 0.008, rodY - 0.008, 0], [a + 0.008, rodY + 0.008, rodOff]);
        }
        mesh(g, 'drapes (stand-in)', 'linen', cloth, clothNormal, clothSays, clothKeeps);
        // With the iron's word on every corner of the rod's mesh carries the iron's mark, 2, as its second mark.
        const ironMarks: number[] = [];
        if (c.iron.on) for (let i = 0; i < iron.length / 3; i++) ironMarks.push(0, 2);
        mesh(g, 'drape rod and rings', 'darkPaint', iron, ironNormal, undefined, c.iron.on ? ironMarks : undefined);
      }
      const flakes = new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: SNOW,
        uniforms: { uTurnBack: turnBack, uTime: time, uFlake: { value: set.outside.flake }, uFlakes: { value: set.outside.flakes.map((k) => new THREE.Vector4(...k)) }, uFineSnow: { value: new THREE.Vector4(...set.outside.fineSnow) }, uFlakeForm: { value: new THREE.Vector4(set.outside.flakeForm.unlike, set.outside.flakeForm.long, set.outside.flakeForm.streaks, set.outside.flakeForm.streak) }, uFall: { value: set.outside.fall }, uWindow: windowLight, uSize: { value: new THREE.Vector2(w + 1.2, h + 0.8) } },
        transparent: true,
        ...ADDS_LIGHT,
        depthWrite: false,
      });
      materials.push(flakes);
      snow = add(piece('snowfall'), sheet, flakes, [w + 1.2, h + 0.8, 1], onWall(o.wall, mid, y, -t - 0.3));
      // The study tool tries values on the night and the flakes as it does on the room (tools/room-views.mjs, --set).
      if (typeof document !== 'undefined') (globalThis as { __CTB_ROOM_OUTSIDE?: unknown }).__CTB_ROOM_OUTSIDE = { ...outside.uniforms, ...flakes.uniforms };
      snow.rotation.y = turn;
      // The tree's lights mirrored in the glass, by rule: the room is not told where each bulb hangs, so the
      // lights stand by rule on a cone at the tree's own place, on the side of it that looks at the glass, and
      // each is mirrored in the glass's plane. They take the strand's colour and level as the room is told them
      // and are not drawn while the tree is dark. One mesh, one draw.
      const gm = set.glassLights;
      if (gm.count > 0) {
        const glassAt = onWall(o.wall, mid, y, -gm.glass);
        const inward = onWall(o.wall, 0, 0, 1).map((c, i) => c - onWall(o.wall, 0, 0, 0)[i]!);
        const places: number[] = [];
        const corners: number[] = [];
        const order: number[] = [];
        let kept = 0;
        for (let k = 0; kept < gm.count && k < gm.count * 8; k++) {
          const up = 1 - Math.sqrt(hash01(4177, k, 0));
          const turnAt = 2 * Math.PI * hash01(4177, k, 1);
          const out = gm.radius * (1 - up) * (0.7 + 0.3 * hash01(4177, k, 2));
          const dx = out * cos(turnAt);
          const dz = out * sin(turnAt);
          // The side of the tree that looks away from the glass is hidden from it by the tree.
          if (dx * inward[0]! + dz * inward[2]! > 0.15 * out) continue;
          const bulb = [plan.tree[0] + dx, gm.foot + (gm.top - gm.foot) * up, plan.tree[1] + dz];
          const off = 2 * ((bulb[0]! - glassAt[0]) * inward[0]! + (bulb[1]! - glassAt[1]) * inward[1]! + (bulb[2]! - glassAt[2]) * inward[2]!);
          const image = fromTrunk(plan, [bulb[0]! - off * inward[0]!, bulb[1]! - off * inward[1]!, bulb[2]! - off * inward[2]!]);
          for (const c of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { places.push(...image); corners.push(c[0]!, c[1]!); }
          order.push(kept * 4, kept * 4 + 1, kept * 4 + 2, kept * 4, kept * 4 + 2, kept * 4 + 3);
          kept += 1;
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
        geometry.setAttribute('corner', new THREE.Float32BufferAttribute(corners, 2));
        geometry.setIndex(order);
        geometries.push(geometry);
        const mirrored = new THREE.ShaderMaterial({
          vertexShader: GLASS_LIGHTS_VERTEX,
          fragmentShader: GLASS_LIGHTS,
          uniforms: {
            uGlassAt: { value: v3(fromTrunk(plan, glassAt)) }, uGlassIn: { value: v3(inward) }, uDisc: { value: new THREE.Vector2(gm.disc, gm.gives) },
            uBulb: bulbColour, uTree: treeGlow, uBulbLight: { value: gm.light },
          },
          transparent: true,
          ...ADDS_LIGHT,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        materials.push(mirrored);
        glassLights = new THREE.Mesh(geometry, mirrored);
        glassLights.name = 'tree lights in the glass';
        // The corners are placed by the eye, so the mesh's own bounds say nothing of where it is drawn.
        glassLights.frustumCulled = false;
        glassLights.visible = treeGlow.value > 0;
        g.add(glassLights);
        triangles += kept * 2;
        drawCalls += 1;
      }
    }
  }

  // A bookcase inside a box of the plan: a cupboard below, shelves above, and books made by rule in one mesh.
  const bookcase = (g: THREE.Object3D, lo: [number, number, number], hi: [number, number, number], seed: number, left: boolean): void => {
    const c = set.bookcase;
    const worn = left ? c.wornLeft : c.worn;
    const light = left ? c.light * c.dressLeft.tone : c.lightRight;
    const top = hi[1] - c.board * 2;
    span(g, 'darkPaint', lo, [lo[0] + c.side, hi[1], hi[2]]);
    span(g, 'darkPaint', [hi[0] - c.side, lo[1], lo[2]], hi);
    span(g, 'darkPaint', lo, [hi[0], hi[1], lo[2] + 0.02]);
    span(g, 'darkPaint', [lo[0], top, lo[2]], hi);
    span(g, 'darkPaint', lo, [hi[0], c.cupboard, hi[2]]);
    if (!left) {
      // The right case's joinery (bookcase.joineryRight): a face stile across the front of each side, inward of
      // the side board, and a crown at the head, stepped forward only. All in the case's one mesh of paint.
      const j = c.joineryRight;
      // The head as one moulding (bookcase.mouldedRight, a trial behind its word): with the word off the stiles
      // and the stepped crown stand as they stood, span for span.
      const m = c.mouldedRight;
      const e = m.on ? m.ease : 0;
      span(g, 'darkPaint', [lo[0] + c.side, c.cupboard, hi[2] - j.stileDeep], [lo[0] + j.stile - e, top, hi[2]]);
      span(g, 'darkPaint', [hi[0] - j.stile + e, c.cupboard, hi[2] - j.stileDeep], [hi[0] - c.side, top, hi[2]]);
      const under = top - j.crown.under;
      let from = under;
      if (m.on) {
        const paint = looseOf(g, 'darkPaint');
        // Four corners with a normal at each, turned so that the face looks the way its normals do.
        const face = (q: readonly (readonly number[])[], n: readonly (readonly number[])[]): void => {
          const [a, b, d] = [q[0]!, q[1]!, q[3]!];
          const u = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
          const v = [d[0]! - a[0]!, d[1]! - a[1]!, d[2]! - a[2]!];
          const way = (u[1]! * v[2]! - u[2]! * v[1]!) * n[0]![0]! + (u[2]! * v[0]! - u[0]! * v[2]!) * n[0]![1]! + (u[0]! * v[1]! - u[1]! * v[0]!) * n[0]![2]!;
          for (const i of way >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
            paint.at.push(...fromTrunk(plan, [q[i]![0]!, q[i]![1]!, q[i]![2]!]));
            paint.normal.push(n[i]![0]!, n[i]![1]!, n[i]![2]!);
          }
        };
        const flatFace = (q: readonly (readonly number[])[], n: readonly number[]): void => face(q, [n, n, n, n]);
        // The section from below up, each point its height over the case's top and how far it stands before the
        // front: the back of the head board's lip, its underside, its eased arris, its face; the lower fillet;
        // the hollow, a quarter of an oval in so many faces whose normals turn smoothly; the upper fillet with
        // both its arrises eased. A point's normal is the one of the face it begins, but in the hollow, where
        // each point has its own.
        const [filletUnder, filletTall, filletOut] = m.fillet;
        const [coveTall, coveOut, coveFaces] = m.cove;
        const [capTall, capOut] = m.cap;
        const board = j.crown.steps[0]![1];
        const y0 = from - hi[1];
        const section: [number, number][] = [[top - hi[1], 0], [y0, 0], [y0, board - m.ease], [y0 + m.ease, board], [-filletUnder, board], [-filletUnder, filletOut - m.ease], [-filletUnder + m.ease, filletOut], [-filletUnder + filletTall, filletOut]];
        const coveFrom = section.length - 1;
        const yc = -filletUnder + filletTall;
        for (let k = 1; k <= coveFaces; k++) {
          const t = (Math.PI / 2) * (k / coveFaces);
          section.push([yc + coveTall * sin(t), filletOut + coveOut * (1 - cos(t))]);
        }
        const coveTo = section.length - 1;
        const yCap = yc + coveTall;
        const outCap = filletOut + coveOut + capOut;
        section.push([yCap, outCap - m.ease], [yCap + m.ease, outCap], [yCap + capTall - m.ease, outCap], [yCap + capTall, outCap - m.ease]);
        // A face's normal: the section runs with the room on its right hand.
        const turned = (a: readonly number[], b: readonly number[]): [number, number, number] => {
          const dy = b[0]! - a[0]!;
          const dz = b[1]! - a[1]!;
          const len = Math.sqrt(dy * dy + dz * dz);
          return [0, -dz / len, dy / len];
        };
        const round = (k: number): [number, number, number] => {
          const t = (Math.PI / 2) * ((k - coveFrom) / coveFaces);
          const ny = -sin(t) / coveTall;
          const nz = cos(t) / coveOut;
          const len = Math.sqrt(ny * ny + nz * nz);
          return [0, ny / len, nz / len];
        };
        for (let k = 0; k + 1 < section.length; k++) {
          const a = section[k]!;
          const b = section[k + 1]!;
          const inCove = k >= coveFrom && k < coveTo;
          const na = inCove ? round(k) : turned(a, b);
          const nb = inCove ? round(k + 1) : na;
          face([[lo[0], hi[1] + a[0], hi[2] + a[1]], [hi[0], hi[1] + a[0], hi[2] + a[1]], [hi[0], hi[1] + b[0], hi[2] + b[1]], [lo[0], hi[1] + b[0], hi[2] + b[1]]], [na, na, nb, nb]);
          // Both ends are cut square (the right end stands 0.05 m from the window wall; a return would stand past
          // the case's own bound in the text): the section's area from the front out, face by face.
          if (b[0] > a[0]) for (const [x, nx] of [[lo[0], -1], [hi[0], 1]] as const) flatFace([[x, hi[1] + a[0], hi[2]], [x, hi[1] + a[0], hi[2] + a[1]], [x, hi[1] + b[0], hi[2] + b[1]], [x, hi[1] + b[0], hi[2]]], [nx, 0, 0]);
        }
        // Over the case's top the moulding runs back to the wall: its top and its two ends there.
        const high = hi[1] + yCap + capTall;
        flatFace([[lo[0], high, lo[2]], [hi[0], high, lo[2]], [hi[0], high, hi[2] + outCap - m.ease], [lo[0], high, hi[2] + outCap - m.ease]], [0, 1, 0]);
        for (const [x, nx] of [[lo[0], -1], [hi[0], 1]] as const) flatFace([[x, hi[1], lo[2]], [x, hi[1], hi[2]], [x, high, hi[2]], [x, high, lo[2]]], [nx, 0, 0]);
        // The stiles' inner arrises eased: a narrow face aslant, and the side behind it.
        const r = Math.SQRT1_2;
        for (const [x, way] of [[lo[0] + j.stile, 1], [hi[0] - j.stile, -1]] as const) {
          flatFace([[x - way * m.ease, c.cupboard, hi[2]], [x, c.cupboard, hi[2] - m.ease], [x, top, hi[2] - m.ease], [x - way * m.ease, top, hi[2]]], [way * r, 0, r]);
          flatFace([[x, c.cupboard, hi[2] - m.ease], [x, c.cupboard, hi[2] - j.stileDeep], [x, top, hi[2] - j.stileDeep], [x, top, hi[2] - m.ease]], [way, 0, 0]);
        }
        // The bead round the opening: a narrow step inward of the stiles and under the head, set back.
        const [beadWide, beadBack] = m.bead;
        span(g, 'darkPaint', [lo[0] + j.stile, c.cupboard, hi[2] - j.stileDeep], [lo[0] + j.stile + beadWide, from - beadWide, hi[2] - beadBack]);
        span(g, 'darkPaint', [hi[0] - j.stile - beadWide, c.cupboard, hi[2] - j.stileDeep], [hi[0] - j.stile, from - beadWide, hi[2] - beadBack]);
        span(g, 'darkPaint', [lo[0] + j.stile, from - beadWide, hi[2] - j.stileDeep], [hi[0] - j.stile, top, hi[2] - beadBack]);
      } else {
        for (const [over, out] of j.crown.steps) {
          const to = hi[1] + over;
          // Before the head a band stands on the front alone; over the case's top it runs back to the wall.
          if (from < hi[1]) span(g, 'darkPaint', [lo[0], from, hi[2]], [hi[0], Math.min(to, hi[1]), hi[2] + out]);
          if (to > hi[1]) span(g, 'darkPaint', [lo[0], Math.max(from, hi[1]), lo[2]], [hi[0], to, hi[2] + out]);
          from = to;
        }
      }
    }
    // The cupboard's doors, stand-ins: so many across, each a slab with a raised frame round a sunk panel and a
    // brass knob at its meeting edge.
    const { doors, wide, first } = cupboardDoors(lo[0], hi[0]);
    const knobAt: number[] = [];
    const knobNormal: number[] = [];
    for (let i = 0; i < doors; i++) {
      const x0 = first + i * wide + CUPBOARD_DOOR.gap;
      const x1 = first + (i + 1) * wide - CUPBOARD_DOOR.gap;
      const y0 = lo[1] + CUPBOARD_DOOR.foot;
      const y1 = c.cupboard - CUPBOARD_DOOR.under;
      const z = hi[2];
      span(g, 'darkPaint', [x0, y0, z], [x1, y1, z + 0.012]);
      span(g, 'darkPaint', [x0, y0, z + 0.012], [x0 + c.rail, y1, z + 0.024]);
      span(g, 'darkPaint', [x1 - c.rail, y0, z + 0.012], [x1, y1, z + 0.024]);
      span(g, 'darkPaint', [x0 + c.rail, y0, z + 0.012], [x1 - c.rail, y0 + c.rail, z + 0.024]);
      span(g, 'darkPaint', [x0 + c.rail, y1 - c.rail, z + 0.012], [x1 - c.rail, y1, z + 0.024]);
      const kx = i % 2 === 0 ? x1 - c.rail / 2 : x0 + c.rail / 2;
      pillow(knobAt, knobNormal, [kx - 0.014, y1 - c.rail / 2 - 0.014, z + 0.024], [kx + 0.014, y1 - c.rail / 2 + 0.014, z + 0.046], 0.012, undefined, 0, c.knobRound);
    }
    const brass: number[] = [];
    for (let i = 0; i < knobAt.length; i += 3) brass.push(c.knob[0], c.knob[1], c.knob[2]);
    mesh(g, 'cupboard knobs', 'book', knobAt, knobNormal, brass);
    const pitch = (top - c.cupboard) / c.shelves;
    const at: number[] = [];
    const normal: number[] = [];
    const colour: number[] = [];
    // A book's own two measures on every face: 1 and how far across it, how far up it (the spine's drawing).
    const measure: number[] = [];
    const FACES: [number[], number[][]][] = [
      [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
      [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
      [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
    ];
    // A book from one corner to the other. lean: it leans so far (radians) toward the case's left end, turned
    // about its foot's left edge, and its normals turn with it. flat: it lies, its spine's length along the shelf,
    // so its two measures change places; a lying book's measure up the spine is handed over less 2, which the
    // surface reads back, so that it lays no gilt band across the shelf's height along a lying spine.
    const book = (a: number[], b: number[], tint: readonly number[], lean = 0, flat = false): void => {
      const cs = cos(lean);
      const sn = sin(lean);
      const turned = (x: number, y: number): [number, number] => [x * cs - y * sn, x * sn + y * cs];
      const world = (q: number[]): number[] => {
        const [x, y] = turned((b[0]! - a[0]!) * q[0]!, (b[1]! - a[1]!) * q[1]!);
        return fromTrunk(plan, [a[0]! + x, a[1]! + y, a[2]! + (b[2]! - a[2]!) * q[2]!]);
      };
      for (const [n, corners] of FACES) {
        const [nx, ny] = turned(n[0]!, n[1]!);
        for (const i of [0, 1, 2, 0, 2, 3]) {
          at.push(...world(corners[i]!));
          normal.push(nx, ny, n[2]!);
          colour.push(tint[0]!, tint[1]!, tint[2]!);
          if (flat) measure.push(1 + corners[i]![1]!, corners[i]![0]! - 2);
          else measure.push(1 + corners[i]![0]!, corners[i]![1]!);
        }
      }
    };
    // A binding's colour: one of the palette, faded toward the one worn brown, the whole so light, and each book
    // its own shade of it.
    const bound = (colour: readonly number[], shade: number): number[] => colour.map((v, i) => (v + (worn[i]! - v) * c.toWorn) * light * (0.6 + 0.8 * shade));
    const binding = (pick: number, shade: number): number[] => bound(c.colours[Math.floor(pick * c.colours.length)]!, shade);
    // A leaning or a lying book of a dressed case is one of that case's own few bindings (bookcase.dressRight.warm,
    // bookcase.dressLeft.warm).
    const warmOf = left ? c.dressLeft.warm : c.dressRight.warm;
    const warm = (pick: number, shade: number): number[] => bound(c.colours[warmOf[Math.floor(pick * warmOf.length)]!]!, shade);
    // Both cases' shelves are dressed by hand (bookcase.dressRight, bookcase.dressLeft): runs of upright books,
    // books leaning on a run, flat piles, and in the right case one picture frame, with the rest of a shelf left
    // empty. The left case's table names its own pieces and its own few bindings for a leaning or a lying book;
    // the lean and the piles' measures are the right's.
    const frameAt: number[] = [];
    const frameNormal: number[] = [];
    const frameColour: number[] = [];
    const frameMeasure: number[] = [];
    const dressed = (level: number, floorAt: number): void => {
      const d = c.dressRight;
      const x0 = lo[0] + c.side + 0.008;
      const clear = hi[0] - c.side - 0.05 - x0;
      const lean = (d.lean * Math.PI) / 180;
      let x = x0;
      let k = 0;
      // The upright books of the run before (each one's right face and its height) and where the last leaning
      // book's foot stands, for the next to lean on.
      let stood: [number, number][] = [];
      let leanedAt = -1;
      let leanedThick = 0;
      for (const [what, much] of (left ? c.dressLeft.shelves : d.shelves)[level] ?? []) {
        if (what === 'skip') { x = Math.max(x, x0 + much * clear); stood = []; leanedAt = -1; continue; }
        if (what === 'run' || what === 'dark') {
          if (what === 'run') stood = [];
          for (let n = 0; ; k++, n++) {
            const r = (i: number): number => hash01(seed * 31 + level, k, i);
            const thick = c.thick[0] + (c.thick[1] - c.thick[0]) * r(2);
            if (what === 'dark' ? n >= much : x + thick > x0 + much * clear) break;
            const tall = (pitch - c.board) * (c.tall[0] + (c.tall[1] - c.tall[0]) * r(3));
            const deep = c.deep[0] + (c.deep[1] - c.deep[0]) * r(4);
            const front = hi[2] - 0.03 - 0.02 * r(7);
            book([x, floorAt, front - deep], [x + thick, floorAt + tall, front], what === 'dark' ? d.dark.map((v) => v * (0.8 + 0.4 * r(6))) : binding(r(5), r(6)));
            stood.push([x + thick, tall]);
            x += thick + 0.002;
          }
          leanedAt = -1;
          continue;
        }
        if (what === 'lean') {
          for (let n = 0; n < much; n++, k++) {
            const r = (i: number): number => hash01(seed * 31 + level, k, i);
            const thick = c.thick[0] + (c.thick[1] - c.thick[0]) * r(2);
            const tall = (pitch - c.board) * (c.tall[0] + (c.tall[1] - c.tall[0]) * r(3));
            const deep = c.deep[0] + (c.deep[1] - c.deep[0]) * r(4);
            const front = hi[2] - 0.03 - 0.02 * r(7);
            // The first rests on the run: its upper left edge on a book's face, or its left face on a lower book's
            // upper corner, whichever book of the run it meets first; each further one lies against the one before.
            let foot = leanedAt >= 0 ? leanedAt + leanedThick / cos(lean) : x - 0.002;
            if (leanedAt < 0) for (const [face, high] of stood) foot = Math.max(foot, face + Math.min(tall * sin(lean), (high * sin(lean)) / cos(lean)));
            book([foot, floorAt, front - deep], [foot + thick, floorAt + tall, front], warm(r(5), r(6)), lean);
            leanedAt = foot;
            leanedThick = thick;
            x = foot + thick * cos(lean) + 0.002;
          }
          stood = [];
          continue;
        }
        if (what === 'pile') {
          x += 0.012;
          let y = floorAt;
          let far = x;
          for (let n = 0; n < much; n++, k++) {
            const r = (i: number): number => hash01(seed * 31 + level, k, i);
            const thick = c.thick[0] + (c.thick[1] - c.thick[0]) * r(2);
            const long = d.pile.long[0] + (d.pile.long[1] - d.pile.long[0]) * r(3);
            const from = x + 0.012 * r(4);
            const front = hi[2] - 0.03 - 0.02 * r(7);
            book([from, y, front - d.pile.deep], [from + long, y + thick, front], warm(r(5), r(6)), 0, true);
            y += thick;
            far = Math.max(far, from + long);
          }
          x = far + 0.012;
          stood = [];
          leanedAt = -1;
          continue;
        }
        // The frame: a moulding round a mount with a print on it, leaning back on its foot's back edge.
        const f = d.frame;
        const back = (f.back * Math.PI) / 180;
        const foot = [x, floorAt, hi[2] - 0.03 - f.behind - f.thick];
        const slab = (a: number[], b: number[], tint: readonly number[]): void => {
          for (const [n, corners] of FACES) {
            for (const i of [0, 1, 2, 0, 2, 3]) {
              const q = corners[i]!;
              const y = a[1]! + (b[1]! - a[1]!) * q[1]!;
              const z = a[2]! + (b[2]! - a[2]!) * q[2]!;
              frameAt.push(...fromTrunk(plan, [foot[0]! + a[0]! + (b[0]! - a[0]!) * q[0]!, foot[1]! + y * cos(back) + z * sin(back), foot[2]! + z * cos(back) - y * sin(back)]));
              frameNormal.push(n[0]!, n[1]! * cos(back) + n[2]! * sin(back), n[2]! * cos(back) - n[1]! * sin(back));
              frameColour.push(tint[0]!, tint[1]!, tint[2]!);
              // The frame rides in the books' mesh, so that it costs no draw call. It is no book: its second
              // measure is the mark (-3) that keeps the gilt bands and the spine's drawing off it, and its
              // first stands at a spine's left edge, where a book's would.
              frameMeasure.push(1, -3);
            }
          }
        };
        slab([0, 0, 0], [f.wide, f.rim, f.thick], f.wood);
        slab([0, f.tall - f.rim, 0], [f.wide, f.tall, f.thick], f.wood);
        slab([0, f.rim, 0], [f.rim, f.tall - f.rim, f.thick], f.wood);
        slab([f.wide - f.rim, f.rim, 0], [f.wide, f.tall - f.rim, f.thick], f.wood);
        slab([f.rim, f.rim, 0], [f.wide - f.rim, f.tall - f.rim, f.thick - 0.008], f.mount);
        slab([f.rim + 0.022, f.rim + 0.026, f.thick - 0.008], [f.wide - f.rim - 0.022, f.tall - f.rim - 0.026, f.thick - 0.005], f.print);
        x += f.wide + 0.012;
        stood = [];
        leanedAt = -1;
      }
    };
    for (let level = 0; level < c.shelves; level++) {
      const floorAt = c.cupboard + level * pitch;
      if (level > 0 && left) span(g, 'darkPaint', [lo[0], floorAt - c.board, lo[2]], [hi[0], floorAt, hi[2] - BOARD_BACK]);
      if (!left) {
        // The right case's board ends behind its nosing, which is the taller front the room sees.
        const j = c.joineryRight;
        if (level > 0) {
          span(g, 'darkPaint', [lo[0], floorAt - c.board, lo[2]], [hi[0], floorAt, hi[2] - BOARD_BACK - j.lipDeep]);
          span(g, 'darkPaint', [lo[0], floorAt - j.lip, hi[2] - BOARD_BACK - j.lipDeep], [hi[0], floorAt, hi[2] - BOARD_BACK]);
        }
      }
      dressed(level, floorAt);
    }
    // The frame's slabs come last in the books' mesh, after every book.
    at.push(...frameAt);
    normal.push(...frameNormal);
    colour.push(...frameColour);
    measure.push(...frameMeasure);
    mesh(g, 'books', 'book', at, normal, colour, measure);
  };

  // The things of the plan. The hearth is stone round a brick firebox; the armchair has its form by rule and the rug is a flat mesh with its figures drawn by rule.
  let flames: THREE.Group | null = null;
  // How bright the flame itself is drawn: the fire's own share, and with the lamps down a share more, since a low
  // fire is small and not dim.
  const flameGlow = { value: 1 };
  // The licks and the tongues' height, as they stand now: a low fire throws no licks and its one tongue stands
  // taller in its sheet, so it is one flame.
  const flameThin = { value: new THREE.Vector4(set.flame.thin.deep, set.flame.thin.strong, set.flame.thin.white, set.flame.thin.rim) };
  const flameLick = { value: new THREE.Vector4(set.flame.licks.ground, set.flame.licks.long, set.flame.licks.slim, set.flame.licks.rate) };
  const flameTall = { value: new THREE.Vector4(set.flame.tongues.tall[0], set.flame.tongues.tall[1], set.flame.tongues.sinks, set.flame.tongues.turns) };
  // The flame's sheets, each with its size and where its foot stands: they grow and sink with the lamps.
  const flameSheets: { mesh: THREE.Mesh; wide: number; high: number; foot: number; mid: number; off: number; shape: THREE.Vector3 }[] = [];
  for (const b of plan.boxes) {
    const lo = [b.at[0] - b.size[0] / 2, b.at[1] - b.size[1] / 2, b.at[2] - b.size[2] / 2];
    const hi = [b.at[0] + b.size[0] / 2, b.at[1] + b.size[1] / 2, b.at[2] + b.size[2] / 2];
    if (b.name === 'snowfall') continue;
    const g = piece(b.name);
    if (b.name === 'hearth') {
      const f = fb;
      // The body behind the stones is the mortar they stand in: its face lies a little behind theirs, at the front
      // and on both cheeks, and shows in the joints.
      // With the stones' edge rounded the mortar is filled further up between them (stone.rounded.bed): the stones
      // stand where they stood and only the mortar's face comes forward.
      const bed = set.stone.rounded.on ? set.stone.rounded.bed : set.stone.bed;
      span(g, 'mortar', [lo[0]! - bed, lo[1]!, lo[2]!], [f.from, f.head, hi[2]! + bed]);
      span(g, 'mortar', [f.to, lo[1]!, lo[2]!], [hi[0]! + bed, f.head, hi[2]! + bed]);
      span(g, 'mortar', [lo[0]! - bed, f.head, lo[2]!], [hi[0]! + bed, hi[1]!, hi[2]! + bed]);
      // The firebox: firebrick at the back, on the floor, up both sides and under the head.
      const lining = 0.03;
      span(g, 'brick', [f.from, lo[1]!, lo[2]!], [f.to, f.head, f.back]);
      span(g, 'brick', [f.from, lo[1]!, f.back], [f.to, slabTop, hi[2]!]);
      // Its two cheeks are splayed to face the fire: each runs from the mouth's side at the front to so far in
      // from it at the back, so the back is narrower than the mouth. The mouth's own width and height stay.
      const splay = set.firebox.splay;
      const run = cheekRun;
      const long = cheekLong;
      const cheekAt: number[] = [];
      const cheekNormal: number[] = [];
      for (const [x0, x1, nx] of [[f.from, f.from + splay, run / long], [f.to, f.to - splay, -run / long]] as [number, number, number][]) {
        const a: [number, number, number] = [x0, slabTop, cheekFront];
        const b: [number, number, number] = [x1, slabTop, f.back];
        const c: [number, number, number] = [x1, f.head, f.back];
        const d: [number, number, number] = [x0, f.head, cheekFront];
        for (const q of nx > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) {
          cheekAt.push(...fromTrunk(plan, q));
          cheekNormal.push(nx, 0, splay / long);
        }
      }
      mesh(g, 'firebox cheeks', 'brick', cheekAt, cheekNormal);
      span(g, 'brick', [f.from, f.head - lining, f.back], [f.to, f.head, hi[2]! - 0.02]);
      // The stones: on the face left and right of the firebox and over it, and on each cheek where no bookcase hides it.
      const e = set.stone.relief;
      const front = hi[2]!;
      // With the coursed rule the chimney is one field: the courses run through the piers, over the opening and up
      // the breast, and round the corners on to the cheeks.
      const one = set.stone.wall.coursed !== undefined;
      if (one) {
        layStones([lo[0]! - e, slabTop, front], [1, 0, 0], [0, 1, 0], [0, 0, 1], hi[0]! - lo[0]! + 2 * e, hi[1]! - slabTop, 13, false, {
          hole: { from: f.from - lo[0]! + e, to: f.to - lo[0]! + e, head: f.head - slabTop },
          breaks: [f.head - slabTop], firstStretch: 1, courseSeed: 13, corner: { left: true, right: true },
        });
      } else {
        layStones([lo[0]! - e, slabTop, front], [1, 0, 0], [0, 1, 0], [0, 0, 1], f.from - lo[0]! + e, f.head - slabTop, 11);
        layStones([f.to, slabTop, front], [1, 0, 0], [0, 1, 0], [0, 0, 1], hi[0]! + e - f.to, f.head - slabTop, 12);
        layStones([lo[0]! - e, f.head, front], [1, 0, 0], [0, 1, 0], [0, 0, 1], hi[0]! - lo[0]! + 2 * e, hi[1]! - f.head, 13);
      }
      const hidden = (x: number): number => {
        let z = 0;
        for (const o of plan.boxes) {
          if (!o.name.startsWith('bookshelf')) continue;
          if (Math.abs(o.at[0] - o.size[0] / 2 - x) < 0.06 || Math.abs(o.at[0] + o.size[0] / 2 - x) < 0.06) z = Math.max(z, o.at[2] + o.size[2] / 2 - 0.05);
        }
        return Math.min(z, front - 0.05);
      };
      const zl = hidden(lo[0]!);
      const zr = hidden(hi[0]!);
      if (one) {
        const cheek = { breaks: [slabTop, f.head], firstStretch: 0, courseSeed: 13 };
        layStones([lo[0]!, 0, zl], [0, 0, 1], [0, 1, 0], [-1, 0, 0], front + e - zl, hi[1]!, 14, false, { ...cheek, corner: { right: true } });
        layStones([hi[0]!, 0, front + e], [0, 0, -1], [0, 1, 0], [1, 0, 0], front + e - zr, hi[1]!, 15, false, { ...cheek, corner: { left: true } });
      } else {
        layStones([lo[0]!, 0, zl], [0, 0, 1], [0, 1, 0], [-1, 0, 0], front - zl, hi[1]!, 14);
        layStones([hi[0]!, 0, front], [0, 0, -1], [0, 1, 0], [1, 0, 0], front - zr, hi[1]!, 15);
      }
    } else if (b.name === 'firebox') {
      // The logs lie in the firebox whether the fire burns or not.
      const mid = grateMid;
      const z = fb.back;
      const y = slabTop;
      // An iron grate: two rails on feet, and bars across them. The logs lie on it. Its width is a share of the
      // plan's firebox, so a move of the plan carries it.
      const wide = (fb.to - fb.from) * set.grate.wide;
      const up = set.grate.up;
      // It stands at the front of the firebox: its bars begin so far before the back and their front ends turn up
      // before the front log, which lies on the mouth's line.
      const bars = [z + set.grate.from, z + set.grate.from + set.grate.deep];
      const rails = [bars[0]! + 0.04, bars[1]! - 0.04];
      const end = set.grate.end;
      const iron = looseOf(g, 'darkPaint');
      for (const at of rails) span(g, 'darkPaint', [mid - wide / 2, y + up - 0.015, at - 0.01], [mid + wide / 2, y + up, at + 0.01]);
      for (let i = 0; i < set.grate.bars; i++) {
        const x = mid - wide / 2 + (wide * (i + 0.5)) / set.grate.bars;
        // A bar lies level to where its front end begins to turn, and from there it turns up and forward in a
        // curve of round leaning pieces (grateEnd), as a forged bar does. No post stands upright on it.
        span(g, 'darkPaint', [x - 0.008, y + up, bars[0]!], [x + 0.008, y + up + 0.012, bars[1]! - end.from]);
        for (let k = 0; k < end.pieces; k++) {
          const a = grateEnd(set.grate, k / end.pieces);
          const b = grateEnd(set.grate, (k + 1) / end.pieces);
          rod(iron.at, iron.normal, [x, y + a[0], z + a[1]], [x, y + b[0], z + b[1]], end.thick, 6);
        }
      }
      for (const x of [mid - wide / 2 + 0.03, mid + wide / 2 - 0.03]) for (const at of rails) span(g, 'darkPaint', [x - 0.01, y, at - 0.01], [x + 0.01, y + up, at + 0.01]);
      const base = y + up + 0.012;
      for (const [count, [across, over, before, r, len, turn]] of set.grate.logs.entries()) {
        const log = add(g, splitLog(count), surface('log'), [r, len, r], [fireMid + across, base + over, z + before]);
        log.rotation.z = Math.PI / 2;
        log.rotation.y = turn;
      }
      // The ember bed lies on the firebox's floor under the grate and reaches before it.
      const bed = set.grate.bed;
      // A low heap of lumps, not a plate: a grid over the bed's own footprint whose height falls from under the
      // grate's middle to the slab at its rim, each corner lifted by its own share (bed.heap), each face flat so a
      // lump has sides. The heights come of the corner's place in the grid alone: the same heap every time.
      const heap = bed.heap;
      const [nx, nz] = heap.cells;
      const x0 = mid - (wide * bed.wide) / 2;
      const x1 = mid + (wide * bed.wide) / 2;
      const z0 = z + bed.from * fb.depth;
      const z1 = z + bed.to * fb.depth;
      const lump = (i: number, j: number): number => {
        const v = sin(i * 127.1 + j * 311.7 + 4.7) * 43758.5453;
        return v - Math.floor(v);
      };
      const step = (e0: number, e1: number, v: number): number => {
        const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
        return t * t * (3 - 2 * t);
      };
      const corner = (i: number, j: number): number[] => {
        const u = i / nx;
        const t = j / nz;
        const across = 1 - (2 * u - 1) * (2 * u - 1);
        const along = step(0, heap.crest, t) * (1 - step(heap.crest, 1, t));
        const rim = i === 0 || i === nx || j === 0 || j === nz ? 0 : 1;
        const high = rim * (bed.thick + heap.high * across * along) * (1 - heap.lumps * lump(i, j));
        return [x0 + (x1 - x0) * u, y + 0.002 + high, z0 + (z1 - z0) * t];
      };
      const coalAt: number[] = [];
      const coalNormal: number[] = [];
      const face = (a: number[], b: number[], c: number[]): void => {
        const e = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
        const f = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
        const n = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!];
        const l = Math.sqrt(n[0]! * n[0]! + n[1]! * n[1]! + n[2]! * n[2]!) || 1;
        for (const q of [a, b, c]) {
          coalAt.push(...fromTrunk(plan, [q[0]!, q[1]!, q[2]!]));
          coalNormal.push(n[0]! / l, n[1]! / l, n[2]! / l);
        }
      };
      for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
          const a = corner(i, j);
          const b = corner(i + 1, j);
          const c = corner(i + 1, j + 1);
          const d = corner(i, j + 1);
          // The cut across a square turns from square to square, so no ridge runs one way through the heap.
          if ((i + j) % 2 === 0) { face(a, d, c); face(a, c, b); } else { face(a, d, b); face(b, d, c); }
        }
      }
      mesh(g, 'ember', 'ember', coalAt, coalNormal);
    } else if (b.name === 'fire') {
      // The sheets stand in the plan's firebox by shares of it, so a move of the plan carries the fire.
      const across = fb.to - fb.from;
      const tall = fb.head - slabTop;
      // One set of the flame's own numbers for all its sheets; the page holds them for the study tool alone.
      const flameRise = { value: set.flame.rise.fine };
      const flameBody = { value: new THREE.Vector2(set.flame.broad, set.flame.cools) };
      const flameSharp = { value: set.flame.sharp.edge };
      const flameCore = { value: v3(set.flame.core) };
      const flameEdge = { value: v3(set.flame.edge) };
      const tongues = set.flame.tongues;
      const flameTongue = { value: new THREE.Vector4(tongues.ground[0], tongues.ground[1], tongues.broad, tongues.rate) };
      const licks = set.flame.licks;
      const flameRises = { value: new THREE.Vector2(licks.from, licks.climb) };
      if (typeof document !== 'undefined') (globalThis as { __CTB_ROOM_FLAME?: unknown }).__CTB_ROOM_FLAME = { uRise: flameRise, uBody: flameBody, uSharp: flameSharp, uCore: flameCore, uEdge: flameEdge, uThin: flameThin, uTongue: flameTongue, uTall: flameTall, uLick: flameLick, uRises: flameRises };
      set.flame.sheets.forEach((s, i) => {
        const flame = new THREE.ShaderMaterial({
          vertexShader: VERTEX,
          fragmentShader: FLAME,
          uniforms: { uTurnBack: turnBack, uTime: time, uFlame: flameGlow, uSeed: { value: i * 3.7 }, uBright: { value: set.flame.bright }, uCore: flameCore, uEdge: flameEdge, uThin: flameThin, uLick: flameLick, uRises: flameRises, uSharp: flameSharp, uLean: { value: new THREE.Vector2(set.flame.lean.out, set.flame.lean.sway) }, uForm: { value: new THREE.Vector3(set.flame.form.foot, set.flame.form.swell, set.flame.form.side) }, uReach: { value: new THREE.Vector2((1 - set.flame.reach.under - s.foot) / s.high, set.flame.reach.fade) }, uRise: flameRise, uBody: flameBody, uTongue: flameTongue, uTall: flameTall, uShape: { value: new THREE.Vector3(1, 1, 1) } },
          transparent: true,
          ...ADDS_LIGHT,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        materials.push(flame);
        const wide = s.wide * across;
        const high = s.high * tall;
        const foot = slabTop + s.foot * tall;
        const at = fb.from + s.across * across + (s.onLogs ? set.fireOffMiddle : 0);
        const mesh = add(g, sheet, flame, [wide, high, 1], [at, foot + high / 2, fb.back + s.before * fb.depth]);
        mesh.rotation.y = s.turn;
        // How far the sheet stands from the fire's own middle, and where that middle is in the sheet's own measure.
        flameSheets.push({ mesh, wide, high, foot, mid: mesh.position.x - (at - fireMid), off: at - fireMid, shape: flame.uniforms.uShape!.value as THREE.Vector3 });
      });
      flames = g;
    } else if (b.name === 'armchair') {
      // A club chair inside the plan's box: four legs, a frame, a seat cushion, two rolled arms, a back that leans,
      // and a throw laid over the back. With no turn it fills the box, its back to the wall on the right and its
      // seat open along the room. Turned (a setting, degrees toward the hearth) it is built at its own size about
      // its middle and then turned there, so the plan's box has to be wide enough to hold it turned. Its top is the
      // box's top: the back's pad ends 0.03 m under it and the throw lies on that.
      const c = set.armchair;
      const y = lo[1]!;
      const unit = (v: number[]): number[] => { const vl = Math.sqrt(v[0]! * v[0]! + v[1]! * v[1]! + v[2]! * v[2]!) || 1; return [v[0]! / vl, v[1]! / vl, v[2]! / vl]; };
      const at: number[] = [];
      const normal: number[] = [];
      const feet: number[] = [];
      const feetNormal: number[] = [];
      // Its middle is the box's, moved by a setting; the box still has to hold all of it.
      const mid = [(lo[0]! + hi[0]!) / 2 + c.place[0], (lo[2]! + hi[2]!) / 2 + c.place[1]];
      const half = c.turn !== 0 ? [c.own[0] / 2, c.own[1] / 2] : [(hi[0]! - lo[0]!) / 2, (hi[2]! - lo[2]!) / 2];
      const l = [mid[0]! - half[0]!, y, mid[1]! - half[1]!];
      const h = [mid[0]! + half[0]!, hi[1]!, mid[1]! + half[1]!];
      // Built with its seat open toward the low x of the plan and its back at the high x, then turned.
      const front = l[0]!;
      const rear = h[0]!;
      // Four legs that taper to the floor, set in from the corners; the back pair lean back a little.
      for (const [fx, lean] of [[front + c.leg.inset, 0], [rear - c.leg.inset, c.leg.lean]] as const) {
        for (const fz of [l[2]! + c.leg.inset, h[2]! - c.leg.inset]) {
          const top = [fx, y + c.foot, fz];
          const foot = [fx + lean, y, fz];
          const ring = (m: readonly number[], w: number): number[][] => [[m[0]! - w, m[1]!, m[2]! - w], [m[0]! + w, m[1]!, m[2]! - w], [m[0]! + w, m[1]!, m[2]! + w], [m[0]! - w, m[1]!, m[2]! + w]];
          const up = ring(top, c.leg.top / 2);
          const down = ring(foot, c.leg.foot / 2);
          for (let i = 0; i < 4; i++) {
            const j = (i + 1) % 4;
            // The side's normal looks out from the leg's middle, level.
            const out = [(up[i]![0]! + up[j]![0]!) / 2 - top[0]!, 0, (up[i]![2]! + up[j]![2]!) / 2 - top[2]!];
            const ol = Math.sqrt(out[0]! * out[0]! + out[2]! * out[2]!) || 1;
            for (const q of [up[i]!, up[j]!, down[j]!, up[i]!, down[j]!, down[i]!]) {
              feet.push(...fromTrunk(plan, q as [number, number, number]));
              feetNormal.push(out[0]! / ol, 0, out[2]! / ol);
            }
          }
        }
      }
      // The frame under the seat, between the arms: its front is the rail seen under the cushion.
      pillow(at, normal, [front + c.rail, y + c.foot, l[2]! + 0.08], [rear - 0.06, y + c.seat[0] + 0.02, h[2]! - 0.08], c.railRound);
      // One seat cushion with a welt along the top and the foot of its front. Its front and its back turn over
      // by the cushion's own rounding up and down and by less (plump.front) fore and aft, so the front is a boxed
      // cushion's soft belly and not a roll; its two ends by less still, and its top swells toward its middle.
      const seatBack = rear - c.back - c.rake * (h[1]! - y - c.seat[0]) + 0.03;
      const seatLo = [front, y + c.seat[0], l[2]! + c.arm - 0.008];
      const seatHi = [seatBack, y + c.seat[1], h[2]! - c.arm + 0.008];
      // How far the top stands over the cushion's flat top at a place of the plan: none at its edges.
      const swell = (px: number, pz: number): number => {
        const u = Math.min(1, Math.max(0, (px - seatLo[0]!) / (seatHi[0]! - seatLo[0]!)));
        const w = Math.min(1, Math.max(0, (pz - seatLo[2]!) / (seatHi[2]! - seatLo[2]!)));
        return c.plump.crown * 16 * u * (1 - u) * w * (1 - w);
      };
      const seatAt: number[] = [];
      const seatNormal: number[] = [];
      pillow(seatAt, seatNormal, seatLo, seatHi, c.cushion, [c.plump.front, c.cushion, c.plump.end], c.plump.rows);
      const seatFrom = fromTrunk(plan, [seatLo[0]!, 0, seatLo[2]!]);
      for (let i = 0; i < seatAt.length; i += 3) {
        // Only what looks up is lifted, by as much as it looks up; its normal leans with the swell's slope.
        const up = Math.max(0, seatNormal[i + 1]!);
        if (up === 0) continue;
        const px = seatLo[0]! + seatAt[i]! - seatFrom[0];
        const pz = seatLo[2]! + seatAt[i + 2]! - seatFrom[2];
        const e = 0.004;
        seatAt[i + 1] = seatAt[i + 1]! + up * swell(px, pz);
        const nx = seatNormal[i]! - up * (swell(px + e, pz) - swell(px - e, pz)) / (2 * e);
        const nz = seatNormal[i + 2]! - up * (swell(px, pz + e) - swell(px, pz - e)) / (2 * e);
        const nl = Math.sqrt(nx * nx + up * up + nz * nz) || 1;
        seatNormal[i] = nx / nl; seatNormal[i + 1] = up / nl; seatNormal[i + 2] = nz / nl;
      }
      for (const v of seatAt) at.push(v);
      for (const v of seatNormal) normal.push(v);
      // The two welts lie on the cushion's own rounding, sunk into it but for a third of their thickness, and
      // turn the cushion's two front corners with it to end between the cushion and the arm: no end shows.
      const rounds = [c.plump.front, Math.min(c.cushion, 0.49 * (seatHi[1]! - seatLo[1]!)), c.plump.end];
      const lean = 0.7;
      const flat = Math.sqrt(1 - lean * lean);
      for (const up of [1, -1]) {
        const weltAt = (end: number, turn: number): number[] => {
          const on = [-flat * cos(turn), lean * up, flat * sin(turn) * end];
          const from = [seatLo[0]! + rounds[0]!, up > 0 ? seatHi[1]! - rounds[1]! : seatLo[1]! + rounds[1]!, end > 0 ? seatHi[2]! - rounds[2]! : seatLo[2]! + rounds[2]!];
          const out = unit([on[0]! / rounds[0]!, on[1]! / rounds[1]!, on[2]! / rounds[2]!]);
          return [0, 1, 2].map((a) => from[a]! + on[a]! * rounds[a]! + 0.3 * c.welt * out[a]!);
        };
        const line: number[][] = [];
        for (let k = c.weltTurn[1]; k >= 0; k--) line.push(weltAt(-1, (k / c.weltTurn[1]) * c.weltTurn[0]));
        for (let k = 0; k <= c.weltTurn[1]; k++) line.push(weltAt(1, (k / c.weltTurn[1]) * c.weltTurn[0]));
        for (let k = 0; k + 1 < line.length; k++) rod(at, normal, line[k]!, line[k + 1]!, c.welt, 5);
      }
      // Two arms: a flat panel from the legs up, and on it a roll that runs the arm's length and ends in a round
      // face at the front, a little wider than the panel and a little before it.
      for (const side of [0, 1]) {
        const mid2 = side ? h[2]! - c.roll : l[2]! + c.roll;
        pillow(at, normal, [front + c.panel[0], y + c.foot + c.panel[1], mid2 - c.arm / 2 + c.panel[2]], [rear - 0.03, y + c.armTop - c.roll, mid2 + c.arm / 2 - c.panel[2]], c.panel[3]);
        // The roll: round its length, its front a flat face whose rim turns over into the roll's side.
        const x0 = front + c.panel[0] - 0.006;
        const x1 = rear - 0.05;
        const yc = y + c.armTop - c.roll;
        const turns = 4;
        // Along the roll: how far from its front, how far from its middle line, and the normal's two parts there.
        const line: number[][] = [[0, 0, -1, 0], [0, c.roll - c.rim, -1, 0]];
        for (let k = 1; k <= turns; k++) {
          const a = (k / turns) * (Math.PI / 2);
          line.push([c.rim * (1 - cos(a)), c.roll - c.rim + c.rim * sin(a), -cos(a), sin(a)]);
        }
        line.push([x1 - x0, c.roll, 0, 1], [x1 - x0, 0, 1, 0]);
        const sides = 16;
        for (let k = 0; k + 1 < line.length; k++) {
          const flat = k === 0 ? [-1, 0] : k === line.length - 2 ? [1, 0] : null;
          for (let i = 0; i < sides; i++) {
            const corner = (kk: number, ii: number): void => {
              const a = (ii / sides) * 2 * Math.PI;
              const p = line[kk]!;
              const nx = flat ? flat[0]! : p[2]!;
              const nr = flat ? 0 : p[3]!;
              at.push(...fromTrunk(plan, [x0 + p[0]!, yc + p[1]! * cos(a), mid2 + p[1]! * sin(a)]));
              normal.push(nx, nr * cos(a), nr * sin(a));
            };
            // Wound so the face looks out from the roll.
            for (const [kk, ii] of [[k, i], [k + 1, i], [k + 1, i + 1], [k, i], [k + 1, i + 1], [k, i + 1]] as const) corner(kk, ii);
          }
        }
      }
      // The back, between the arms and over them: a thick pad that leans back, its top inside the plan's box.
      const backAt: number[] = [];
      const backNormal: number[] = [];
      const backTop = h[1]! - 0.03;
      pillow(backAt, backNormal, [rear - c.back, y + c.seat[0], l[2]! + c.arm - 0.02], [rear - 0.005, backTop, h[2]! - c.arm + 0.02], c.round);
      for (let i = 0; i < backAt.length; i += 3) {
        // The lean: the higher, the further back; the top stays where it was built. A normal leans with its face.
        backAt[i] = backAt[i]! - c.rake * (backTop - backAt[i + 1]!);
        const nx = backNormal[i]!;
        const ny = backNormal[i + 1]! - c.rake * nx;
        const nz = backNormal[i + 2]!;
        const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        backNormal[i] = nx / nl; backNormal[i + 1] = ny / nl; backNormal[i + 2] = nz / nl;
      }
      for (const v of backAt) at.push(v);
      for (const v of backNormal) normal.push(v);
      // The throw: one cloth, hung over the back's top on the side nearer the room's front, laid down the back's
      // face slantwise and out onto the seat beside the far arm, where its end is folded back over itself: a
      // thick knit lies in a soft heap and not as a flat sheet. Its two edges are two lines of places; the cloth
      // is laid between them with its thickness, both its faces are drawn and a round rim closes them all the
      // way round.
      const throwAt: number[] = [];
      const throwNormal: number[] = [];
      const face = (hy: number): number => rear - c.back - c.rake * (backTop - hy) - c.cloth.lie;
      const zFar = l[2]! + c.arm + 0.02;
      const zNear = h[2]! - c.arm - 0.01;
      const zMid = (l[2]! + h[2]!) / 2;
      const top = backTop + 0.002;
      const seatTop = y + c.seat[1] + c.cloth.lie;
      // The fold at the end: the cloth runs forward on the seat to its reach, turns up and over in a half ring
      // (its radius the cloth's thickness and half the room left inside the fold) and lies back over itself. The
      // room inside the fold is more than the cloth's own soft folds stand off, so the two layers never meet.
      const ring = c.cloth.thick + 0.5 * c.cloth.turn[1];
      const s45 = Math.SQRT1_2;
      const turned = (reach: number, z: number, zEnd: number): number[][] => {
        const nose = face(seatTop) - reach;
        return [
          [nose + ring + 0.04, seatTop, 0.5 * (z + zEnd)], [nose + ring, seatTop, zEnd], [nose + ring * (1 - s45), seatTop + ring * (1 - s45), zEnd],
          [nose, seatTop + ring, zEnd], [nose + ring * (1 - s45), seatTop + ring * (1 + s45), zEnd], [nose + ring, seatTop + 2 * ring, zEnd],
          [nose + ring + 0.5 * c.cloth.turn[0], seatTop + 2 * ring, zEnd], [nose + ring + c.cloth.turn[0], seatTop + 2 * ring, zEnd],
        ];
      };
      // From behind the back, over its top, down its face, onto the seat, forward to the fold and back to the hem.
      const edgeA: number[][] = [
        [rear + 0.004, top - 0.22, zMid + c.throw[0]], [rear + 0.002, top - 0.05, zMid + c.throw[0]], [rear - 0.5 * c.back, top + 0.001, zMid + c.throw[0]],
        [face(backTop) - 0.004, top - 0.03, zMid + c.throw[0] - 0.02], [face(y + 0.62), y + 0.62, zMid - 0.12], [face(seatTop + 0.03), seatTop + 0.03, zFar + 0.01],
        [face(seatTop) - 0.05, seatTop, zFar], ...turned(c.cloth.onSeat[0], zFar, zFar),
      ];
      const edgeB: number[][] = [
        [rear + 0.004, top - 0.3, zNear - 0.02], [rear + 0.002, top - 0.05, zNear], [rear - 0.5 * c.back, top + 0.001, zNear],
        [face(backTop) - 0.004, top - 0.03, zNear], [face(y + 0.62), y + 0.62, zNear + 0.01], [face(seatTop + 0.03), seatTop + 0.03, zNear - 0.06],
        [face(seatTop) - 0.05, seatTop, zNear - 0.12], ...turned(c.cloth.onSeat[1], zNear - 0.12, zNear - 0.2),
      ];
      const along = (edge: number[][], t: number): number[] => {
        // A smooth line through the edge's places (each place weighed with its neighbours).
        const f = t * (edge.length - 1);
        const i = Math.min(edge.length - 2, Math.floor(f));
        const u = f - i;
        const p0 = edge[Math.max(0, i - 1)]!, p1 = edge[i]!, p2 = edge[i + 1]!, p3 = edge[Math.min(edge.length - 1, i + 2)]!;
        return [0, 1, 2].map((k) => 0.5 * (2 * p1[k]! + (p2[k]! - p0[k]!) * u + (2 * p0[k]! - 5 * p1[k]! + 4 * p2[k]! - p3[k]!) * u * u + (3 * p1[k]! - p0[k]! - 3 * p2[k]! + p3[k]!) * u * u * u));
      };
      const N = c.cloth.along;
      const M = c.cloth.across;
      const place = (i: number, j: number): number[] => {
        const t = i / N;
        const a = along(edgeA, t);
        const b = along(edgeB, t);
        const w = j / M;
        // Soft folds that run down the cloth: it stands off the chair a little more on each, never into it.
        const fold = c.cloth.fold * (0.5 + 0.5 * sin(2 * Math.PI * (c.cloth.folds * w + 0.8 * t)));
        const px = a[0]! + (b[0]! - a[0]!) * w - 0.7 * fold;
        const py = a[1]! + (b[1]! - a[1]!) * w + 0.7 * fold;
        const pz = a[2]! + (b[2]! - a[2]!) * w;
        // Where it lies on the seat it rides the cushion's swell; up the back it does not.
        const onSeat = Math.min(1, Math.max(0, (seatTop + 0.1 - py) / 0.1));
        return [px, py + onSeat * swell(px, pz), pz];
      };
      const sub = (a: number[], b: number[]): number[] => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
      const clothNormal = (i: number, j: number): number[] => {
        const du = sub(place(Math.min(N, i + 1), j), place(Math.max(0, i - 1), j));
        const dv = sub(place(i, Math.min(M, j + 1)), place(i, Math.max(0, j - 1)));
        const n = [du[1]! * dv[2]! - du[2]! * dv[1]!, du[2]! * dv[0]! - du[0]! * dv[2]!, du[0]! * dv[1]! - du[1]! * dv[0]!];
        const nl = Math.sqrt(n[0]! * n[0]! + n[1]! * n[1]! + n[2]! * n[2]!) || 1;
        return [n[0]! / nl, n[1]! / nl, n[2]! / nl];
      };
      // The cloth's outer face looks away from the chair: up over the back and the seat, toward the seat's open
      // side on the back's face. Which way that is by the corners' order is found once, at the top of the back.
      const probe = clothNormal(Math.round(N * 0.3), Math.round(M / 2));
      const sign = probe[1]! >= 0 ? 1 : -1;
      // The cloth's own two measures for its knit: how many metres from the hem along its middle line, and how
      // far across, counted in cables from the border's inner edge. The cloth is taken as wide as it is on the
      // mean, so the cables run whole from end to end and none begins or ends where the cloth narrows.
      const throwMap: number[] = [];
      const gap = (a: number[], b: number[]): number => { const d = sub(a, b); return Math.sqrt(d[0]! * d[0]! + d[1]! * d[1]! + d[2]! * d[2]!); };
      const run: number[] = [0];
      let wide = gap(place(0, 0), place(0, M));
      for (let i = 1; i <= N; i++) {
        run.push(run[i - 1]! + gap(place(i, M / 2), place(i - 1, M / 2)));
        wide += gap(place(i, 0), place(i, M));
      }
      wide /= N + 1;
      const pitch = (wide - 2 * c.knit.border) / c.knit.cables;
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < M; j++) {
          const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const;
          for (const outer of [1, -1]) {
            const order = outer * sign > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
            for (const k of order) {
              const pt = place(q[k]![0], q[k]![1]);
              const nm = clothNormal(q[k]![0], q[k]![1]);
              const o = outer * sign;
              const lift = outer > 0 ? c.cloth.thick : 0;
              throwAt.push(...fromTrunk(plan, [pt[0]! + nm[0]! * sign * lift, pt[1]! + nm[1]! * sign * lift, pt[2]! + nm[2]! * sign * lift]));
              throwNormal.push(nm[0]! * o, nm[1]! * o, nm[2]! * o);
              throwMap.push(((q[k]![1] / M) * wide - c.knit.border) / pitch, run[N]! - run[q[k]![0]]!);
            }
          }
        }
      }
      // The rim: round the cloth's four edges a half ring of its own thickness joins the under face to the outer
      // one, so no edge shows as a sheet's. Each piece is wound to look the way its own places stand out.
      const rimAt = (i: number, j: number, inner: readonly [number, number], k: number): { at: number[]; nm: number[] } => {
        const pt = place(i, j);
        const nm = clothNormal(i, j).map((v) => v * sign);
        // Its first and last places are the two faces' own, to the last bit, so the cloth is one closed skin.
        if (k === 0) return { at: pt, nm: nm.map((v) => -v) };
        if (k === c.cloth.rim) return { at: [0, 1, 2].map((x) => pt[x]! + nm[x]! * c.cloth.thick), nm };
        // Outward along the cloth and square to its normal.
        const out0 = sub(pt, place(inner[0], inner[1]));
        const dot = out0[0]! * nm[0]! + out0[1]! * nm[1]! + out0[2]! * nm[2]!;
        const out = unit([out0[0]! - dot * nm[0]!, out0[1]! - dot * nm[1]!, out0[2]! - dot * nm[2]!]);
        const a = (k / c.cloth.rim) * Math.PI;
        const d = [0, 1, 2].map((x) => -nm[x]! * cos(a) + out[x]! * sin(a));
        const half = 0.5 * c.cloth.thick;
        return { at: [0, 1, 2].map((x) => pt[x]! + nm[x]! * half + d[x]! * half), nm: d };
      };
      const rimPiece = (a: readonly [number, number], b: readonly [number, number], innerA: readonly [number, number], innerB: readonly [number, number]): void => {
        for (let k = 0; k < c.cloth.rim; k++) {
          const q = [rimAt(a[0], a[1], innerA, k), rimAt(b[0], b[1], innerB, k), rimAt(b[0], b[1], innerB, k + 1), rimAt(a[0], a[1], innerA, k + 1)];
          const map = [a, b, b, a];
          const e1 = sub(q[1]!.at, q[0]!.at), e2 = sub(q[2]!.at, q[0]!.at);
          const looks = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
          const mean = [0, 1, 2].map((x) => q[0]!.nm[x]! + q[2]!.nm[x]!);
          const order = looks[0]! * mean[0]! + looks[1]! * mean[1]! + looks[2]! * mean[2]! >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
          for (const o of order) {
            throwAt.push(...fromTrunk(plan, q[o]!.at as [number, number, number]));
            throwNormal.push(q[o]!.nm[0]!, q[o]!.nm[1]!, q[o]!.nm[2]!);
            throwMap.push(((map[o]![1] / M) * wide - c.knit.border) / pitch, run[N]! - run[map[o]![0]]!);
          }
        }
      };
      for (let i = 0; i < N; i++) { rimPiece([i, 0], [i + 1, 0], [i, 1], [i + 1, 1]); rimPiece([i, M], [i + 1, M], [i, M - 1], [i + 1, M - 1]); }
      for (let j = 0; j < M; j++) { rimPiece([0, j], [0, j + 1], [1, j], [1, j + 1]); rimPiece([N, j], [N, j + 1], [N - 1, j], [N - 1, j + 1]); }
      // At each of the four corners the side's rim and the end's meet in a small piece between them.
      for (const [ci, cj] of [[0, 0], [0, M], [N, 0], [N, M]] as const) {
        const side: readonly [number, number] = [ci, cj === 0 ? 1 : M - 1];
        const end: readonly [number, number] = [ci === 0 ? 1 : N - 1, cj];
        for (let k = 0; k < c.cloth.rim; k++) {
          const s0 = rimAt(ci, cj, side, k), s1 = rimAt(ci, cj, side, k + 1), e0 = rimAt(ci, cj, end, k), e1 = rimAt(ci, cj, end, k + 1);
          for (const tri of [[s0, s1, e1], [s0, e1, e0]]) {
            if (gap(tri[0]!.at, tri[1]!.at) < 1e-9 || gap(tri[1]!.at, tri[2]!.at) < 1e-9 || gap(tri[2]!.at, tri[0]!.at) < 1e-9) continue;
            const e1v = sub(tri[1]!.at, tri[0]!.at), e2v = sub(tri[2]!.at, tri[0]!.at);
            const looks = [e1v[1]! * e2v[2]! - e1v[2]! * e2v[1]!, e1v[2]! * e2v[0]! - e1v[0]! * e2v[2]!, e1v[0]! * e2v[1]! - e1v[1]! * e2v[0]!];
            const mean = [0, 1, 2].map((x) => tri[0]!.nm[x]! + tri[1]!.nm[x]! + tri[2]!.nm[x]!);
            for (const o of looks[0]! * mean[0]! + looks[1]! * mean[1]! + looks[2]! * mean[2]! >= 0 ? [0, 1, 2] : [0, 2, 1]) {
              throwAt.push(...fromTrunk(plan, tri[o]!.at as [number, number, number]));
              throwNormal.push(tri[o]!.nm[0]!, tri[o]!.nm[1]!, tri[o]!.nm[2]!);
              throwMap.push(((cj / M) * wide - c.knit.border) / pitch, run[N]! - run[ci]!);
            }
          }
        }
      }
      if (c.turn !== 0) {
        const a = (-c.turn * Math.PI) / 180;
        const ca = cos(a);
        const sa = sin(a);
        const about = fromTrunk(plan, [mid[0]!, 0, mid[1]!]);
        const spin = (list: number[], dx: number, dz: number): void => {
          for (let i = 0; i < list.length; i += 3) {
            const x = list[i]! - dx;
            const z = list[i + 2]! - dz;
            list[i] = dx + x * ca + z * sa;
            list[i + 2] = dz - x * sa + z * ca;
          }
        };
        for (const list of [at, feet, throwAt]) spin(list, about[0], about[2]);
        for (const list of [normal, feetNormal, throwNormal]) spin(list, 0, 0);
      }
      // Each of the chair's meshes carries the smallest ball round it that a short search finds, in place of the
      // ball round its box, which is wider: a lens that does not look at the chair then leaves the mesh out.
      const ball = (m: THREE.Mesh, list: number[]): void => {
        m.geometry.computeBoundingBox();
        const mid3 = m.geometry.boundingBox!.getCenter(new THREE.Vector3());
        const far = (): [number, number] => {
          let most = 0;
          let at3 = 0;
          for (let i = 0; i < list.length; i += 3) {
            const dx = list[i]! - mid3.x, dy = list[i + 1]! - mid3.y, dz = list[i + 2]! - mid3.z;
            const d = dx * dx + dy * dy + dz * dz;
            if (d > most) { most = d; at3 = i; }
          }
          return [Math.sqrt(most), at3];
        };
        // The middle steps toward the farthest corner, each step shorter than the last.
        for (let k = 1; k <= c.ball; k++) {
          const [, i] = far();
          mid3.x += (list[i]! - mid3.x) / (k + 1);
          mid3.y += (list[i + 1]! - mid3.y) / (k + 1);
          mid3.z += (list[i + 2]! - mid3.z) / (k + 1);
        }
        m.geometry.boundingSphere = new THREE.Sphere(mid3, far()[0] * 1.0001);
      };
      ball(mesh(g, 'armchair feet', 'darkPaint', feet, feetNormal), feet);
      ball(mesh(g, 'armchair leather', 'leather', at, normal), at);
      ball(mesh(g, 'armchair throw (stand-in)', 'knit', throwAt, throwNormal, undefined, throwMap), throwAt);
    } else if (b.name.startsWith('bookshelf')) {
      bookcase(g, lo as [number, number, number], hi as [number, number, number], b.name.length, b.name === 'bookshelf left');
    } else if (b.name === 'hearth slab') {
      // The raised hearth stone: flags on its top, one course of stones round its front and its ends.
      span(g, 'joint', lo, hi);
      layStones([lo[0]!, hi[1]!, hi[2]!], [1, 0, 0], [0, 0, -1], [0, 1, 0], hi[0]! - lo[0]!, hi[2]! - lo[2]!, 21, true);
      // The front and the two ends: the top's flags that lie along each give it its edge. A flag at a corner
      // stands out alike on both faces, and its edge on each reaches round to the other's.
      const c = set.stone;
      const [long, deep] = [hi[0]! - lo[0]!, hi[2]! - lo[2]!];
      const flags = layFieldstone(long, deep, 21, c.flat);
      const near = c.flat.joint / 2 + 0.0005;
      const look = (id: number): { tint: number[]; rise: number } => {
        const r = (i: number): number => hash01(21 * 977 + id, i, 7);
        const tone = c.tones[Math.floor(r(2) * c.tones.length)]!;
        const shade = (c.flag.light[0] + (c.flag.light[1] - c.flag.light[0]) * r(3)) / (0.2126 * tone[0] + 0.7152 * tone[1] + 0.0722 * tone[2]);
        return { tint: [tone[0] * shade, tone[1] * shade, tone[2] * shade], rise: c.flag.rise[0] + (c.flag.rise[1] - c.flag.rise[0]) * r(1) };
      };
      // How a flag's edge stands: how far out, how thick, and the share of the flag's tone its face keeps. The
      // flags along one face cover the whole of each rule among themselves, each in a part of its own, so no two
      // edges of a face are alike; a flag at a corner keeps on the end what it has on the front.
      const rim = c.slabFace.rim;
      const stands = new Map<number, { over: number; thick: number; face: number }>();
      const parts = (ids: number[], salt: number): number[] => {
        const draw = ids.map((id) => hash01(21 * 977 + id, salt, 7));
        return draw.map((d, i) => (draw.filter((o, j) => o < d || (o === d && j < i)).length + d) / draw.length);
      };
      const within = (range: readonly [number, number], t: number): number => range[0] + (range[1] - range[0]) * t;
      /** The flags along one edge of the top: how far a point lies from the edge, and how far along the face. */
      const along = (from: (p: readonly [number, number]) => number, at: (p: readonly [number, number]) => number, length: number, corner: [boolean, boolean]): FlagEdge[] => {
        const list: FlagEdge[] = [];
        for (const f of flags) {
          const on = f.outline.filter((p) => from(p) < near).map(at);
          if (on.length >= 2) list.push({ from: Math.min(...on), to: Math.max(...on), id: f.id, ...look(f.id), over: 0, thick: 0, face: 1 });
        }
        list.sort((p, q) => p.from - q.from);
        const fresh = list.map((e) => e.id).filter((id) => !stands.has(id));
        const [overs, thicks, faces] = [parts(fresh, rim.draws[0]), parts(fresh, rim.draws[1]), parts(fresh, rim.draws[2])];
        fresh.forEach((id, i) => stands.set(id, { over: within(rim.over, overs[i]!), thick: within(rim.thick, thicks[i]!), face: within(rim.face, faces[i]!) }));
        for (const e of list) Object.assign(e, stands.get(e.id)!);
        // Two neighbours meet at the joint between them; the first and the last reach the face's ends, and past a corner.
        for (let i = 0; i + 1 < list.length; i++) {
          const mid = (list[i]!.to + list[i + 1]!.from) / 2;
          list[i]!.to = mid;
          list[i + 1]!.from = mid;
        }
        if (list.length) {
          list[0]!.from = corner[0] ? -list[0]!.over : 0;
          list[list.length - 1]!.to = length + (corner[1] ? list[list.length - 1]!.over : 0);
        }
        return list;
      };
      // The front first: its flags share the rules among themselves, and the ends take the corner flags as they stand.
      const front = along((p) => p[1], (p) => p[0], long, [true, true]);
      kerbRun.from = stoneAt.length / 3;
      layKerb([lo[0]!, 0, hi[2]!], [1, 0, 0], [0, 1, 0], [0, 0, 1], long, hi[1]!, 22, front);
      layKerb([lo[0]!, 0, lo[2]!], [0, 0, 1], [0, 1, 0], [-1, 0, 0], deep, hi[1]!, 23, along((p) => p[0], (p) => deep - p[1], deep, [false, true]));
      layKerb([hi[0]!, 0, hi[2]!], [0, 0, -1], [0, 1, 0], [1, 0, 0], deep, hi[1]!, 24, along((p) => long - p[0], (p) => p[1], deep, [true, false]));
      kerbRun.to = stoneAt.length / 3;
    } else {
      const kind: Kind = b.name === 'mantel' ? 'beam' : b.name === 'rug' ? 'rug' : 'darkPaint';
      if (b.name === 'mantel') {
        // A rough beam, a stand-in: its edges eased, and a few dark checks along its face.
        const at: number[] = [];
        const normal: number[] = [];
        if (set.mantel.round > 0) {
          pillow(at, normal, lo, hi, set.mantel.round);
          mesh(g, 'mantel beam', 'beam', at, normal);
        } else span(g, 'beam', lo, hi);
        const long = hi[0]! - lo[0]!;
        set.mantel.checks.forEach(([from, to, up]) => {
          const y = lo[1]! + up * (hi[1]! - lo[1]!);
          span(g, 'darkPaint', [lo[0]! + from * long, y - 0.002, hi[2]! - 0.004], [lo[0]! + to * long, y + 0.002, hi[2]! + 0.0015]);
        });
        // The garland. With the fir's real needles on, its greens are the fir's own shoots, laid here as a bough.
        const gl = set.garland;
        const bough = layGreens(plan, lo, hi);
        greens = buildFirShoots(bough, greensLight(), undefined, greensOpen(bough));
        if (greens) {
          greenShoots = bough.length / 7;
          greens.mesh.name = 'garland';
          g.add(greens.mesh);
          // The handle's one mesh, and one draw for each of the fir's models of a shoot alone at the make in use.
          drawCalls += 1 + lookSettings.fraser.plainVariants;
        }
        // Else the garland is a stand-in: sprigs of fir along the beam's top, sagging toward its middle, with a tail at each end.
        const fir: number[] = [];
        const firNormal: number[] = [];
        const sprig = (x: number, y: number, z: number, turn: number, lean: number, len: number): void => {
          const dx = 0.5 * len * cos(turn) * 0.9;
          const dz = 0.5 * len * sin(turn) * 0.35;
          const dy = 0.5 * len * lean;
          rod(fir, firNormal, [x - dx, y - dy, z - dz], [x + dx, y + dy, z + dz], gl.thick, 6);
        };
        for (let i = 0; i < (greens ? 0 : gl.sprigs); i++) {
          const f = (i + 0.5) / gl.sprigs;
          const sag = gl.sag * 4 * f * (1 - f);
          const j = ((i * 5) % 7) / 6 - 0.5;
          const k = ((i * 3) % 5) / 4 - 0.5;
          sprig(lo[0]! + f * long, hi[1]! + gl.thick * (1.2 + 1.6 * (k + 0.5)) - sag * 0.3, hi[2]! - 0.05 + sag + 0.03 * j, i * 2.4, 0.9 * k, gl.long * (0.75 + 0.5 * (j + 0.5)));
        }
        for (const [x, drop] of [[lo[0]! - 0.015, gl.tail[0]], [hi[0]! + 0.015, gl.tail[1]]] as const) {
          if (fir.length === 0) break;
          const n = Math.max(1, Math.round((3 * drop) / gl.long));
          for (let i = 0; i < n; i++) {
            const j = ((i * 5) % 7) / 6 - 0.5;
            sprig(x + 0.03 * j, hi[1]! - (i + 0.5) * (drop / n), hi[2]! - 0.04 + 0.03 * (((i * 3) % 5) / 4 - 0.5), 1.57 + 3 * j, 2.2 + j, gl.long * 0.8);
          }
        }
        if (fir.length > 0) mesh(g, 'garland', 'fir', fir, firNormal);
      } else if (b.name === 'rug') {
        // The rug: the plan's box turned about its middle (set.rug.turn, its right end toward the back
        // wall), its top and its four sides, and a strip of fringe on the floor past each short end. Each corner
        // carries the rug's own two measures: metres from its middle along its length and across it.
        const r = set.rug;
        const turn = (-r.turn * Math.PI) / 180;
        const ca = cos(turn), sa = sin(turn);
        const hx = b.size[0] / 2, hz = b.size[2] / 2;
        const at: number[] = [], normal: number[] = [], map: number[] = [];
        const face = (n: readonly number[], corners: readonly (readonly number[])[]): void => {
          for (const i of [0, 1, 2, 0, 2, 3]) {
            const [x, y, z] = corners[i] as [number, number, number];
            at.push(...fromTrunk(plan, [b.at[0] + x * ca - z * sa, y, b.at[2] + x * sa + z * ca]));
            normal.push(n[0]! * ca - n[2]! * sa, n[1]!, n[0]! * sa + n[2]! * ca);
            map.push(x, z);
          }
        };
        const top = hi[1]!;
        face([0, 1, 0], [[-hx, top, hz], [hx, top, hz], [hx, top, -hz], [-hx, top, -hz]]);
        face([1, 0, 0], [[hx, 0, -hz], [hx, top, -hz], [hx, top, hz], [hx, 0, hz]]);
        face([-1, 0, 0], [[-hx, 0, hz], [-hx, top, hz], [-hx, top, -hz], [-hx, 0, -hz]]);
        face([0, 0, 1], [[-hx, 0, hz], [hx, 0, hz], [hx, top, hz], [-hx, top, hz]]);
        face([0, 0, -1], [[hx, 0, -hz], [-hx, 0, -hz], [-hx, top, -hz], [hx, top, -hz]]);
        for (const side of [-1, 1]) {
          const a = side * hx, c = side * (hx + r.fringe);
          face([0, 1, 0], [[Math.min(a, c), r.fringeLies, hz], [Math.max(a, c), r.fringeLies, hz], [Math.max(a, c), r.fringeLies, -hz], [Math.min(a, c), r.fringeLies, -hz]]);
        }
        mesh(g, 'rug', 'rug', at, normal, undefined, map);
      } else if (b.name !== 'wood stack' && b.name !== 'fire tools') span(g, kind, lo, hi);
      if (b.name === 'wood stack') {
        // Split firewood heaped on the floor, stand-ins: the plan's box is the heap's outline.
        // Each log is a share of a round trunk, a half or a narrower wedge (the settings say where its apex lies
        // in the box's front, how far its bark stands from it, from which turn and how far round). Its bark is the
        // outside, laid in a few uneven flats, its split faces run from the apex to the bark, its ends are sawn
        // across its length, each at its own lean. A normal says where its face looks: on the bark and on a
        // split face square to the face's two ways at that corner, on an end the end's own.
        const w = set.woodStack;
        const rad = Math.PI / 180;
        type Log = (typeof w.logs)[number];
        /** Whether a point of the box's front (metres from its low left corner) lies in a log's section. */
        const inLog = (log: Log, x: number, y: number): boolean => {
          const [dx, dy] = [x - log.apex[0], y - log.apex[1]];
          if (dx * dx + dy * dy > log.radius * log.radius) return false;
          if (log.span >= 360) return true;
          let turn = atan2(dy, dx) / rad - log.from;
          turn -= 360 * Math.floor(turn / 360);
          return turn <= log.span;
        };
        /** The share of the room a place on a log sees along its face's look: 0 where a log or the floor stands close before it. */
        const sees = (id: number, x: number, y: number, nx: number, ny: number): number => {
          for (let t = w.near; t < w.reach; t += w.near) {
            const [qx, qy] = [x + nx * t, y + ny * t];
            if (qy < 0 || w.logs.some((o, j) => j !== id && inLog(o, qx, qy))) return (t - w.near) / (w.reach - w.near);
          }
          return 1;
        };
        const at: number[] = [], normal: number[] = [], tint: number[] = [], map: number[] = [];
        type Corner = { p: number[]; n: number[]; uv: number[]; tint: number[] };
        const tri = (a: Corner, b2: Corner, c: Corner): void => {
          // Wound so that its front is the side its normal looks from.
          const e1 = [b2.p[0]! - a.p[0]!, b2.p[1]! - a.p[1]!, b2.p[2]! - a.p[2]!];
          const e2 = [c.p[0]! - a.p[0]!, c.p[1]! - a.p[1]!, c.p[2]! - a.p[2]!];
          const f = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
          const mean = [a.n[0]! + b2.n[0]! + c.n[0]!, a.n[1]! + b2.n[1]! + c.n[1]!, a.n[2]! + b2.n[2]! + c.n[2]!];
          const order = f[0]! * mean[0]! + f[1]! * mean[1]! + f[2]! * mean[2]! < 0 ? [a, c, b2] : [a, b2, c];
          for (const q of order) {
            at.push(q.p[0]!, q.p[1]!, q.p[2]!);
            normal.push(q.n[0]!, q.n[1]!, q.n[2]!);
            map.push(q.uv[0]!, q.uv[1]!);
            tint.push(q.tint[0]!, q.tint[1]!, q.tint[2]!);
          }
        };
        w.logs.forEach((log, id) => {
          const whole = log.span >= 360;
          const n = Math.max(2, Math.round(log.span / w.step));
          const h = (i: number, salt: number): number => hash01(id * 131 + 7, i, salt);
          const own = 0.5 * h(1, 41);
          const [cy, sy] = [cos((w.turn + log.yaw) * rad), sin((w.turn + log.yaw) * rad)];
          const [ct, st] = [cos(w.turn * rad), sin(w.turn * rad)];
          // The heap's front is turned on the floor by the heap's turn, and the sections stand along it as the
          // settings lay them, each set back by its own depth. A log's length runs back from there, turned by its
          // own yaw as well about its apex at the front end; its section stands across its length.
          const axis = [sy, 0, cy], side = [cy, 0, -sy];
          const mid = [ct * log.apex[0] - st * log.front - 0.5 * log.length * sy, lo[1]! + log.apex[1], -st * log.apex[0] - ct * log.front - 0.5 * log.length * cy];
          // A split log is no prism (woodStack.form). It is told at a few stations along its length, the first
          // its front end and the last its back end. It is thinner at one end than at the other by its own share (taper), half of it
          // taken off the one end and half laid on the other, so the settings' radius is the log's middle, and it
          // swells and narrows a little between (swell). Neither end is sawn square: each leans its own way
          // across and up (lean, as a slope), and the stations between lie between the two. The line where the
          // two split faces meet wanders from station to station (wander), the bark's corners stand in or out
          // at each station by their own number (knots), and a split face's bend moves along the log (tear),
          // so each face is laid in uneven steps where the wood let go.
          const form = w.form;
          const S = form.stations;
          const leans = [0, 1].map((e) => [form.lean * 2 * (h(30 + e, 67) - 0.5), form.lean * 2 * (h(32 + e, 67) - 0.5)]);
          const taper = form.taper[0] + (form.taper[1] - form.taper[0]) * h(2, 43);
          const thinFront = h(8, 43) < 0.5;
          const turned = (x: number, y: number, z = 0): number[] => [side[0]! * x + axis[0]! * z, y, side[2]! * x + axis[2]! * z];
          // No log is split through its pith: the pith lies a little off the apex where the two split faces meet,
          // and the bark stands round the pith, in and out by a slow wave and by each corner's own number.
          const pith = [log.radius * w.off * 2 * (h(3, 47) - 0.5), log.radius * w.off * 2 * (h(4, 47) - 0.5)];
          const far = (x: number, y: number): number => Math.sqrt((x - pith[0]!) * (x - pith[0]!) + (y - pith[1]!) * (y - pith[1]!));
          const ring: { x: number; y: number; r: number; round: number }[] = [];
          let round = 0;
          for (let k = 0; k <= n; k++) {
            const turn = log.from + (log.span * k) / n;
            const r = log.radius * (1 + w.rough * (0.7 * cos((2 * turn + 360 * h(5, 53)) * rad) + 0.6 * (h(whole ? k % n : k, 37) - 0.5)));
            // Nothing of a log lies under the floor: what would is laid on it.
            const [x, y] = [pith[0]! + r * cos(turn * rad), Math.max(pith[1]! + r * sin(turn * rad), -log.apex[1])];
            if (k > 0) round += Math.sqrt((x - ring[k - 1]!.x) * (x - ring[k - 1]!.x) + (y - ring[k - 1]!.y) * (y - ring[k - 1]!.y));
            ring.push({ x, y, r, round });
          }
          // The bark's look at each corner of the section: square to the line through its two neighbours, outward.
          const look = ring.map((_, k) => {
            const a = ring[whole ? (k - 1 + n) % n : Math.max(k - 1, 0)]!, b2 = ring[whole ? (k + 1) % n : Math.min(k + 1, n)]!;
            const [tx, ty] = [b2.x - a.x, b2.y - a.y];
            const l = Math.sqrt(tx * tx + ty * ty) || 1;
            return [ty / l, -tx / l];
          });
          const seen = ring.map((q, k) => sees(id, log.apex[0] + q.x, log.apex[1] + q.y, look[k]![0]!, look[k]![1]!));
          // The section's outline, in order round it: the apex, the first split face's bend, the bark's corners,
          // the second split face's bend. A whole round has the bark's corners alone.
          type Mark = { x: number; y: number; bark: boolean; out: number[]; sees: number; r: number; own: number };
          const marks: Mark[] = [];
          const bends: Mark[] = [];
          if (!whole) {
            for (const k of [0, n]) {
              const out = k === 0 ? -1 : 1;
              const bend = log.radius * w.bend * 2 * (h(k === 0 ? 6 : 7, 59) - 0.5);
              const l = Math.sqrt(ring[k]!.x * ring[k]!.x + ring[k]!.y * ring[k]!.y) || 1;
              const across = [(-ring[k]!.y / l) * out, (ring[k]!.x / l) * out];
              const at2 = [0.5 * ring[k]!.x + across[0]! * bend, 0.5 * ring[k]!.y + across[1]! * bend];
              bends.push({ x: at2[0]!, y: at2[1]!, bark: false, out: across, sees: sees(id, log.apex[0] + at2[0]!, log.apex[1] + at2[1]!, across[0]!, across[1]!), r: ring[k]!.r, own: k === 0 ? 0 : 1 });
            }
            marks.push({ x: 0, y: 0, bark: false, out: [0, 0], sees: 1, r: log.radius, own: 2 }, bends[0]!);
          }
          ring.forEach((q, k) => marks.push({ x: q.x, y: q.y, bark: true, out: look[k]!, sees: seen[k]!, r: q.r, own: 10 + k }));
          if (!whole) marks.push(bends[1]!);
          // Each mark's place at each station: across and up from the apex as the settings lay it, and along
          // the log. A bark corner moves in or out along its own line from the pith, a bend moves across its
          // face, the apex moves both ways; all are made thinner or thicker about the apex by the station's
          // own measure, and none goes under the floor.
          const grid: number[][][] = [];
          const flat: number[][][] = [];
          for (let j = 0; j < S; j++) {
            const t = j / (S - 1);
            const size = (1 + taper * (0.5 - (thinFront ? 1 - t : t))) * (1 + (j > 0 && j < S - 1 ? form.swell * 2 * (h(40 + j, 61) - 0.5) : 0));
            const rowFlat: number[][] = [];
            for (const m of marks) {
              const move = 2 * (h(50 + m.own * 7 + j, 71) - 0.5) * log.radius;
              let [x, y] = [m.x, m.y];
              if (m.bark) {
                const l = far(m.x, m.y) || 1;
                x += ((m.x - pith[0]!) / l) * form.knots * move; y += ((m.y - pith[1]!) / l) * form.knots * move;
              } else if (m.own === 2) {
                x += form.wander * move; y += form.wander * 2 * (h(90 + j, 73) - 0.5) * log.radius;
              } else {
                x += m.out[0]! * form.tear * move; y += m.out[1]! * form.tear * move;
              }
              x *= size; y = Math.max(y * size, -log.apex[1]);
              rowFlat.push([x, y, 0]);
            }
            flat.push(rowFlat);
          }
          // An end sawn askew takes wood off the log and adds none: its foremost corner stands at the log's own
          // length, the rest behind it, so no log is longer than the settings lay it.
          const slope = (e: number, q: number[]): number => leans[e]![0]! * q[0]! + leans[e]![1]! * q[1]!;
          const cut = [Math.max(...flat[0]!.map((q) => slope(0, q))), Math.min(...flat[S - 1]!.map((q) => slope(1, q)))];
          for (let j = 0; j < S; j++) {
            const t = j / (S - 1);
            const row: number[][] = [];
            for (const q of flat[j]!) {
              const along = (0.5 * log.length + slope(0, q) - cut[0]!) * (1 - t) + (-0.5 * log.length + slope(1, q) - cut[1]!) * t;
              q[2] = along;
              row.push([mid[0]! + axis[0]! * along + side[0]! * q[0]!, mid[1]! + q[1]!, mid[2]! + axis[2]! * along + side[2]! * q[0]!]);
            }
            grid.push(row);
          }
          // A face's look at a mark and a station: square to the face's two ways there (to its neighbours along
          // the log, and to its neighbours round the section within the same face), turned to look outward.
          const M = marks.length;
          const lookAt = (j: number, i: number, lowI: number, highI: number, outward: number[]): number[] => {
            const a = flat[Math.max(j - 1, 0)]![i]!, b2 = flat[Math.min(j + 1, S - 1)]![i]!;
            const c = flat[j]![Math.max(i - 1, lowI)]!, d = flat[j]![Math.min(i + 1, highI)]!;
            const u = [b2[0]! - a[0]!, b2[1]! - a[1]!, b2[2]! - a[2]!], v = [d[0]! - c[0]!, d[1]! - c[1]!, d[2]! - c[2]!];
            let f = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
            const l = Math.sqrt(f[0]! * f[0]! + f[1]! * f[1]! + f[2]! * f[2]!) || 1;
            f = f.map((q) => q / l);
            if (f[0]! * outward[0]! + f[1]! * outward[1]! < 0) f = f.map((q) => -q);
            return turned(f[0]!, f[1]!, f[2]!);
          };
          const firstBark = whole ? 0 : 2, lastBark = firstBark + n;
          for (let j = 0; j + 1 < S; j++) {
            // The bark between two stations.
            for (let i = firstBark; i < lastBark; i++) {
              const corner = (ii: number, jj: number): Corner => ({
                p: grid[jj]![ii]!, n: lookAt(jj, ii, firstBark, lastBark, marks[ii]!.out),
                uv: [(jj / (S - 1)) * log.length, ring[ii - firstBark]!.round], tint: [own, marks[ii]!.r, marks[ii]!.sees],
              });
              tri(corner(i, j), corner(i + 1, j), corner(i + 1, j + 1));
              tri(corner(i, j), corner(i + 1, j + 1), corner(i, j + 1));
            }
            if (whole) continue;
            // The two split faces, each from the apex by its bend out to the bark's first or last corner.
            for (const [face, order, lowI, highI] of [[bends[0]!, [0, 1, 2], 0, 2], [bends[1]!, [0, M - 1, M - 2], M - 2, M - 1]] as [Mark, number[], number, number][]) {
              // What the apex sees along this face's own look.
              const apexSees = sees(id, log.apex[0], log.apex[1], face.out[0]!, face.out[1]!);
              const corner = (o: number, jj: number): Corner => {
                const ii = order[o]!;
                // The apex is the corner of both faces: its look is each face's own there.
                const nn = o === 0
                  ? (() => {
                    const a = flat[Math.max(jj - 1, 0)]![0]!, b2 = flat[Math.min(jj + 1, S - 1)]![0]!, d = flat[jj]![order[1]!]!, c = flat[jj]![0]!;
                    const u = [b2[0]! - a[0]!, b2[1]! - a[1]!, b2[2]! - a[2]!], v = [d[0]! - c[0]!, d[1]! - c[1]!, d[2]! - c[2]!];
                    let f = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
                    const l = Math.sqrt(f[0]! * f[0]! + f[1]! * f[1]! + f[2]! * f[2]!) || 1;
                    f = f.map((q) => q / l);
                    if (f[0]! * face.out[0]! + f[1]! * face.out[1]! < 0) f = f.map((q) => -q);
                    return turned(f[0]!, f[1]!, f[2]!);
                  })()
                  : lookAt(jj, ii, lowI, highI, face.out);
                const q = flat[jj]![ii]!;
                return { p: grid[jj]![ii]!, n: nn, uv: [(jj / (S - 1)) * log.length, o === 2 ? face.r : far(q[0]!, q[1]!)], tint: [1 + own, face.r, o === 0 ? apexSees : o === 1 ? face.sees : sees(id, log.apex[0] + marks[ii]!.x, log.apex[1] + marks[ii]!.y, face.out[0]!, face.out[1]!)] };
              };
              for (const o of [0, 1]) {
                tri(corner(o, j), corner(o + 1, j), corner(o + 1, j + 1));
                tri(corner(o, j), corner(o + 1, j + 1), corner(o, j + 1));
              }
            }
          }
          // The two sawn ends, each a fan about the apex; an end's own measure is taken from the pith, and each
          // corner says how far it stands from the bark's edge: nothing on the bark, the apex's own way to the flat
          // of bark before it. An end set back behind the foremost sees less of the room past the logs beside it.
          // An end looks square off its own leaning plane.
          const back = 1 - Math.min(1, (log.front - Math.min(...w.logs.map((o) => o.front))) / w.recess);
          for (const e of [0, 1]) {
            const j = e === 0 ? 0 : S - 1;
            const lean = leans[e]!;
            const ll = Math.sqrt(1 + lean[0]! * lean[0]! + lean[1]! * lean[1]!);
            const endLook = turned((-lean[0]! / ll) * (e === 0 ? 1 : -1), (-lean[1]! / ll) * (e === 0 ? 1 : -1), (e === 0 ? 1 : -1) / ll);
            const corner = (i: number, edge: number): Corner => {
              const q = flat[j]![i]!;
              return { p: grid[j]![i]!, n: endLook, uv: [q[0]! - pith[0]!, q[1]! - pith[1]!], tint: [2 + own, edge, e === 0 ? back : 1] };
            };
            const edgeOf = (i: number): number => (marks[i]!.bark ? 0 : Math.max(0, log.radius - far(flat[j]![i]![0]!, flat[j]![i]![1]!)));
            const hub = whole ? firstBark : 0;
            for (let i = 1; i + 1 < M; i++) {
              const a = flat[j]![i]!, b2 = flat[j]![i + 1]!, c = flat[j]![hub]!;
              const l = Math.sqrt((b2[0]! - a[0]!) * (b2[0]! - a[0]!) + (b2[1]! - a[1]!) * (b2[1]! - a[1]!)) || 1;
              // Whether this flat of the outline is bark: both its corners stand on the bark.
              const bark = marks[i]!.bark && marks[i + 1]!.bark;
              const way = bark ? Math.abs((a[0]! - c[0]!) * (b2[1]! - c[1]!) - (a[1]! - c[1]!) * (b2[0]! - c[0]!)) / l : log.radius;
              tri(corner(hub, way), corner(i, edgeOf(i)), corner(i + 1, edgeOf(i + 1)));
            }
          }
        });
        // The heap is built about its own front left corner and then set into the plan's box: against the box's
        // left side and its front.
        let [left, front] = [Infinity, -Infinity];
        for (let i = 0; i < at.length; i += 3) { left = Math.min(left, at[i]!); front = Math.max(front, at[i + 2]!); }
        for (let i = 0; i < at.length; i += 3) {
          const q = fromTrunk(plan, [at[i]! - left + lo[0]!, at[i + 1]!, at[i + 2]! - front + hi[2]!]);
          at[i] = q[0]!; at[i + 1] = q[1]!; at[i + 2] = q[2]!;
        }
        mesh(g, 'split logs', 'cordwood', at, normal, tint, map);
      }
      if (b.name === 'fire tools') {
        // A stand with a poker, a shovel and a brush, stand-ins: the plan's box is their outline.
        const mx = (lo[0]! + hi[0]!) / 2;
        const mz = (lo[2]! + hi[2]!) / 2;
        const half = (hi[0]! - lo[0]!) / 2;
        const iron: number[] = [];
        const ironNormal: number[] = [];
        const fi = set.fireIrons;
        if (fi.on) {
          // Turned and wrought iron in the plan's same box (fireIrons): a round foot with a rim, a shoulder and
          // a boss, a stem under a ball, a bar with a ball at each end, and three irons that hang on pegs by a
          // small knob each: a poker with a point and a spur, a shovel that is a pan of plate on a socket, and
          // a brush whose head flares to its foot under a ferrule.
          const [rim, shoulder, boss, bossFoot] = [fi.foot[1], fi.foot[2], fi.foot[3], fi.foot[4]];
          const wide = half * fi.foot[0];
          // No face is made that no lens can see: the foot has no underside, and a rod's end buried in another
          // piece is left open (Decision (959) point 2). The stem's top end under the ball is kept: a lens
          // above the stand sees its rim.
          const [buried, far] = [[false, false], [false, true]] as const;
          lathe(iron, ironNormal, [mx, lo[1]!, mz], [[wide, 0], [wide, rim], [wide - (shoulder - rim) / 2, (rim + shoulder) / 2], [bossFoot, shoulder], [0.012, boss], [0.007, boss + 0.004]], fi.round.foot);
          rod(iron, ironNormal, [mx, lo[1]! + boss, mz], [mx, hi[1]! - 2 * fi.knob[0], mz], 0.007, fi.round.stem, far);
          ball(iron, ironNormal, [mx, hi[1]! - fi.knob[0], mz], [0, 1, 0], fi.knob[0], fi.round.top[0], fi.round.top[1]);
          rod(iron, ironNormal, [lo[0]! + 0.01, hi[1]! - 0.055, mz], [hi[0]! - 0.01, hi[1]! - 0.055, mz], 0.005, fi.round.stem, buried);
          for (const end of [lo[0]! + 0.01, hi[0]! - 0.01]) ball(iron, ironNormal, [end, hi[1]! - 0.055, mz], [1, 0, 0], fi.knob[1], fi.round.knob[0], fi.round.knob[1]);
          [-0.7, 0, 0.7].forEach((f, i) => {
            const x = mx + f * half * 0.8;
            const z = mz + 0.03 + (i === 1 ? 0.02 : 0);
            const head = hi[1]! - 0.66;
            rod(iron, ironNormal, [x, hi[1]! - 0.58, z], [x, hi[1]! - 0.06, z], 0.0045, fi.round.stem, buried);
            rod(iron, ironNormal, [x, hi[1]! - 0.055, mz], [x, hi[1]! - 0.055, z], fi.peg, 8, buried);
            ball(iron, ironNormal, [x, hi[1]! - 0.055, z], [0, 1, 0], fi.knob[1], fi.round.knob[0], fi.round.knob[1]);
            if (i === 0) {
              lathe(iron, ironNormal, [x, hi[1]! - 0.58 - fi.poker[0], z], [[0, 0], [0.0045, fi.poker[0]]], fi.round.stem);
              const spur = hi[1]! - 0.58;
              rod(iron, ironNormal, [x, spur, z], [x - fi.poker[1], spur - fi.poker[2], z], fi.poker[3], 8, far);
            }
            if (i === 1) {
              const [lip, neck, high, up, thick] = fi.pan;
              const top = head + high;
              plate(iron, ironNormal, [[x - lip / 2, head, z], [x + lip / 2, head, z], [x + neck / 2, top, z], [x - neck / 2, top, z]], thick);
              plate(iron, ironNormal, [[x - lip / 2, head, z], [x - neck / 2, top, z], [x - neck / 2, top, z + up], [x - lip / 2, head, z + up]], thick);
              plate(iron, ironNormal, [[x + lip / 2, head, z], [x + lip / 2, head, z + up], [x + neck / 2, top, z + up], [x + neck / 2, top, z]], thick);
              plate(iron, ironNormal, [[x - neck / 2, top, z], [x + neck / 2, top, z], [x + neck / 2, top, z + up], [x - neck / 2, top, z + up]], thick);
              lathe(iron, ironNormal, [x, top - fi.socket[1] / 2, z], [[0, 0], [fi.socket[0], 0], [0.0045, fi.socket[1]]], fi.round.stem);
            }
            if (i === 2) {
              const [low, neckOf, high, ferrule] = fi.brush;
              lathe(iron, ironNormal, [x, head, z], [[0, 0], [low * 0.9, 0], [low, high * 0.08], [(low + neckOf) / 2 + 0.002, high * 0.55], [neckOf, high], [neckOf + 0.0005, high], [neckOf + 0.0005, high + ferrule], [0.0045, high + ferrule + 0.003]], fi.round.brush);
            }
          });
          const marks: number[] = [];
          for (let i = 0; i < iron.length / 3; i++) marks.push(0, 3);
          mesh(g, 'fire irons', 'darkPaint', iron, ironNormal, undefined, marks);
        } else {
          rod(iron, ironNormal, [mx, lo[1]!, mz], [mx, lo[1]! + 0.015, mz], half * 0.9, 12);
          rod(iron, ironNormal, [mx, lo[1]!, mz], [mx, hi[1]!, mz], 0.007, 6);
          rod(iron, ironNormal, [lo[0]! + 0.01, hi[1]! - 0.055, mz], [hi[0]! - 0.01, hi[1]! - 0.055, mz], 0.005, 6);
          [-0.7, 0, 0.7].forEach((f, i) => {
            const x = mx + f * half * 0.8;
            const z = mz + 0.03 + (i === 1 ? 0.02 : 0);
            rod(iron, ironNormal, [x, hi[1]! - 0.58, z], [x, hi[1]! - 0.06, z], 0.0045, 6);
            if (i === 1) span(g, 'darkPaint', [x - 0.03, hi[1]! - 0.66, z - 0.004], [x + 0.03, hi[1]! - 0.58, z + 0.004]);
            if (i === 2) rod(iron, ironNormal, [x, hi[1]! - 0.66, z], [x, hi[1]! - 0.58, z], 0.018, 8);
          });
          mesh(g, 'fire irons', 'darkPaint', iron, ironNormal);
        }
      }
      if (b.name === 'mantel' && set.candles.strength > 0) {
        // Four candles, stand-ins: a pillar of wax each in a clear glass, and a small flame over it. Their light on
        // the stone is a rule in the room's shader, not in the bake.
        const blaze = set.candles.blaze;
        const lit = new THREE.ShaderMaterial({
          vertexShader: CANDLE_VERTEX,
          fragmentShader: CANDLE_FLAME,
          uniforms: { uHalo: { value: new THREE.Vector2(set.candles.halo[0], set.candles.halo[1]) }, uHeart: { value: v3(set.candles.flame).multiplyScalar(blaze.bright) }, uRim: { value: v3(blaze.edge).multiplyScalar(blaze.bright) } },
          transparent: true,
          ...ADDS_LIGHT,
          depthWrite: false,
        });
        lit.name = 'candle flame';
        materials.push(lit);
        const look = set.candles.glassLook;
        const glass = new THREE.ShaderMaterial({
          vertexShader: CANDLE_VERTEX,
          fragmentShader: CANDLE_GLASS,
          uniforms: { uHalo: { value: new THREE.Vector2(0, 0) }, uGlass: { value: v3(set.candles.glassColour) }, uLook: { value: new THREE.Vector4(look.face, look.edge, look.strong, look.dark) }, uEnds: { value: new THREE.Vector3(look.lip, look.foot, look.lipShows) }, uBurn: candleGlow },
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        glass.name = 'candle glass';
        materials.push(glass);
        // The flame: a drop turned about its own axis, one unit tall and one in radius, and with it the square its
        // glow is drawn on, which the shader turns to face the eye.
        const drop = new THREE.LatheGeometry([[0, -0.5], [0.8, -0.3], [1, -0.05], [0.6, 0.2], [0.2, 0.42], [0, 0.5]].map(([r, y]) => new THREE.Vector2(r, y)), 6).toNonIndexed();
        const dropAt = Array.from(drop.getAttribute('position').array as Float32Array);
        const dropNormal = Array.from(drop.getAttribute('normal').array as Float32Array);
        const dropHalo = dropAt.map(() => 0).slice(0, (dropAt.length / 3) * 2);
        drop.dispose();
        for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as [number, number][]) {
          dropAt.push(0, 0, 0);
          dropNormal.push(0, 0, 1);
          dropHalo.push(x, y);
        }
        const flameShape = new THREE.BufferGeometry();
        flameShape.setAttribute('position', new THREE.Float32BufferAttribute(dropAt, 3));
        flameShape.setAttribute('normal', new THREE.Float32BufferAttribute(dropNormal, 3));
        flameShape.setAttribute('aHalo', new THREE.Float32BufferAttribute(dropHalo, 2));
        geometries.push(flameShape);
        const glassAt: number[] = [];
        const glassNormal: number[] = [];
        const glassUp: number[] = [];
        candleAt.forEach((c, i) => {
          const top = hi[1]!;
          const [thick, tall] = set.candles.sticks[i]!;
          add(g, round, surface('wax'), [thick, tall, thick], [c.x, top + tall / 2, c.z]);
          const flameOf = add(g, flameShape, lit, [blaze.wide, blaze.tall, blaze.wide], [c.x, c.y, c.z]);
          candleFlames.push(flameOf);
          // The glass: a wall with no lid and no floor, so the flame is seen through its open top.
          const [wide, high] = set.candles.glasses[i]!;
          const sides = 14;
          const ring = (k: number, up: number): void => {
            const a = (k / sides) * 2 * Math.PI;
            glassAt.push(...fromTrunk(plan, [c.x + wide * cos(a), top + high * up, c.z + wide * sin(a)]));
            glassNormal.push(cos(a), 0, sin(a));
            glassUp.push(up);
          };
          for (let k = 0; k < sides; k++) {
            ring(k, 0); ring(k + 1, 0); ring(k + 1, 1);
            ring(k, 0); ring(k + 1, 1); ring(k, 1);
          }
        });
        const panes = new THREE.BufferGeometry();
        panes.setAttribute('position', new THREE.Float32BufferAttribute(glassAt, 3));
        panes.setAttribute('normal', new THREE.Float32BufferAttribute(glassNormal, 3));
        panes.setAttribute('aHalo', new THREE.Float32BufferAttribute(glassUp.flatMap((up) => [up, 0]), 2));
        geometries.push(panes);
        const glasses = new THREE.Mesh(panes, glass);
        glasses.name = 'candle glass';
        g.add(glasses);
        triangles += glassAt.length / 9;
        drawCalls += 1;
      }
    }
  }
  flush();
  const hearthPiece = group.getObjectByName('hearth (stand-in)');
  // The stones' mesh in its two forms (stone.front.faces): the one with two faces to the rim, and the one with one,
  // made of the first by setting each stone's one face in the place of its two. Both are laid here once; the one
  // not drawn is not sent to the graphics card until a level asks for it.
  let stones: THREE.Mesh | null = null;
  const stoneForms: Record<1 | 2, { geometry: THREE.BufferGeometry | null; kerb: { from: number; to: number }; triangles: number }> = {
    1: { geometry: null, kerb: { from: 0, to: 0 }, triangles: 0 },
    2: { geometry: null, kerb: kerbRun, triangles: stoneAt.length / 9 },
  };
  if (hearthPiece && stoneAt.length) {
    while (stoneMap.length < (stoneAt.length / 3) * 2) stoneMap.push(0);
    const corners = stoneAt.length / 3;
    let fewer = 0;
    for (const q of stoneFalls) fewer += q.to - q.from - q.at.length / 3;
    const n = corners - fewer;
    const at = new Float32Array(n * 3), nm = new Float32Array(n * 3), cl = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    // A corner of the two faces' mesh is at this place in the other: every stone's fall before it is shorter there.
    const one = { from: -1, to: -1 };
    let k = 0, next = 0;
    const copy = (from: number, to: number): void => {
      for (let i = from; i < to; i++, k++) {
        if (i === kerbRun.from) one.from = k;
        if (i === kerbRun.to) one.to = k;
        for (let c = 0; c < 3; c++) { at[k * 3 + c] = stoneAt[i * 3 + c]!; nm[k * 3 + c] = stoneNormal[i * 3 + c]!; cl[k * 3 + c] = stoneColour[i * 3 + c]!; }
        uv[k * 2] = stoneMap[i * 2]!;
        uv[k * 2 + 1] = stoneMap[i * 2 + 1]!;
      }
    };
    for (const q of stoneFalls) {
      copy(next, q.from);
      for (let i = 0; i < q.at.length / 3; i++, k++) {
        for (let c = 0; c < 3; c++) { at[k * 3 + c] = q.at[i * 3 + c]!; nm[k * 3 + c] = q.nm[i * 3 + c]!; cl[k * 3 + c] = q.cl[i * 3 + c]!; }
        uv[k * 2] = q.map[0];
        uv[k * 2 + 1] = q.map[1];
      }
      next = q.to;
    }
    copy(next, corners);
    if (one.from < 0) one.from = k;
    if (one.to < 0) one.to = k;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(at, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(nm, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geometry.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    geometries.push(geometry);
    stoneForms[1] = { geometry, kerb: one, triangles: n / 3 };
    stones = mesh(hearthPiece, 'fieldstones', 'fieldstone', stoneAt, stoneNormal, stoneColour, stoneMap);
    stones.userData = { kerb: kerbRun };
    stoneForms[2].geometry = stones.geometry;
    stoneFalls.length = 0;
  }
  // The form the level in hand asks for is set in the one mesh: no draw more, and the room's count follows it.
  let stoneFaces: 1 | 2 = 2;
  const setStones = (): void => {
    const faces = quality === null ? 2 : set.stone.front.faces[quality];
    const form = stoneForms[faces];
    if (!stones || !form.geometry || faces === stoneFaces) return;
    stoneFaces = faces;
    stones.geometry = form.geometry;
    stones.userData = { kerb: form.kerb };
  };
  shared.uFlags.value.z = stoneRise.flat + 0.005;
  shared.uFlags.value.w = stoneRise.wall + 0.005;

  let fireOn = true;
  // The fire burns low while the lamps are out, as the approved lights out picture has it.
  const fireLow = set.layers.fire.lowWithLampsOut;
  const sizeFlames = (): void => {
    const burn = fireBurns(lamps.value);
    const k = set.flame.low + (set.flame.evening - set.flame.low) * burn;
    flameSize.value = k;
    flameGlow.value = fire.value + (fireOn ? set.flame.lowGlow * (1 - burn) : 0);
    // The coals run from their own low share of the evening's glow to the whole of it on the same line; at the
    // evening setting and above they stand at the fire's own level exactly.
    const fireEvening = fireLow + (1 - fireLow) * lampsAtEvening();
    coals.value = fire.value + (fireOn ? (coalLow.value * fireEvening - fireLow) * (1 - burn) : 0);
    logTop.value = logTopLow.value + (1 - logTopLow.value) * burn;
    // A low fire is slimmer than it is short: the breadth runs from its own low share to the whole on the same line,
    // and the sheets draw together toward the fire's middle by the same share, so the low fire is one flame.
    const broad = set.flame.lowWide + (1 - set.flame.lowWide) * burn;
    // A low fire throws no licks: their length runs from nothing to the whole on the same line.
    flameLick.value.y = set.flame.licks.long * burn;
    // A low fire is slim because its narrow sheet holds few tongues. Of the sheet's slimming a tongue takes the
    // share lowSlim in its own form.
    const slim = 1 + (broad / k - 1) * set.flame.lowSlim;
    // The tallest tongue of a low fire reaches the share lowTall of its sheet's height, on the same line.
    flameTall.value.x = set.flame.tongues.tall[0] + (set.flame.lowTall - set.flame.tongues.tall[0]) * (1 - burn);
    for (const f of flameSheets) {
      f.mesh.scale.set(f.wide * broad, f.high * k, 1);
      // The sheet's own measure for its tongues: its half breadth and height now, and how much slimmer than short.
      f.shape.set((f.wide * broad) / 2, f.high * k, slim);
      f.mesh.position.x = f.mid + f.off * broad;
      f.mesh.position.y = f.foot + (f.high * k) / 2;
    }
    const tallest = Math.max(...flameSheets.map((f) => f.high));
    for (const [i, f] of flameSheets.entries()) {
      // A sheet stands by the trunk, as every piece does; the surfaces read places in the plan's measure.
      flameFeet[i]!.set(f.mesh.position.x + plan.tree[0], f.mesh.position.z + plan.tree[1], f.high / tallest);
    }
  };
  const setFire = (): void => {
    // From the Dark stop upward the fire stands at one value, the one it has at evening; below it sinks to the
    // low fire on its own line (fireBurns).
    fire.value = fireOn ? fireLow + (1 - fireLow) * lampsAtEvening() * fireBurns(lamps.value) : 0;
    sizeFlames();
    for (const c of candleFlames) c.visible = lamps.value > 0;
    lightCandles(lamps.value);
  };
  sizeFlames();
  // The greens take the share of the room's light that reaches the top of the beam: one with the lamps lit, one
  // with them out, and between the two with the lamps. The fire adds nothing there.
  const dimGreens = (): void => {
    greens?.setLevel(set.greens.reach.out + (set.greens.reach.lit - set.greens.reach.out) * lamps.value);
  };
  dimGreens();
  return {
    group,
    get triangles() {
      return triangles - stoneForms[2].triangles + stoneForms[stoneFaces].triangles + greensTriangles(greenShoots, quality, handedDetail);
    },
    drawCalls,
    setSwitches(switches) {
      fireOn = switches[0];
      setFire();
      if (flames) flames.visible = fireOn;
      if (snow?.parent) snow.parent.visible = switches[1];
    },
    setLevel(level) {
      lamps.value = Math.min(1, Math.max(0, (level - LEVEL_LAMPS_OUT) / (1 - LEVEL_LAMPS_OUT)));
      treeSeen.value = treeBesideLamps(lamps.value);
      seePlaces(lamps.value);
      setFire();
      dimGreens();
    },
    setLamps(share) {
      lamps.value = pow(Math.min(1, Math.max(0, share)), lampsRule.curve);
      treeSeen.value = treeBesideLamps(lamps.value);
      seePlaces(lamps.value);
      setFire();
      dimGreens();
    },
    piece(name) {
      return piecesOf(group, name);
    },
    ready() {
      // The wait for the materials is the newest one: a change of level while this waits is waited for too.
      const settled = (): Promise<void> => {
        const seen = mapsWait;
        return seen.then(() => (seen === mapsWait ? undefined : settled()));
      };
      return Promise.all([lightReady, settled()]).then(([word]) => word);
    },
    setQuality(level) {
      quality = level;
      setStones();
      // The fir's own rule picks a shoot's make by its size in the picture, with the level's detail; at Low every shoot is a far card.
      greens?.setDetail(handedDetail ?? set.greens.detail[level]);
      greens?.setAllFar(level === 'low');
      // Low draws the boards as they stood before the mirror and the finer streaks, to the byte (Decisions (380)
      // point 3 and (387) point 3). Their strengths are constants of the text, so the floor's own are set to what
      // the words off give and the floor's program is made again, once, when the level goes to Low or leaves it.
      // No other material moves.
      const floor = made.get('floor');
      const words: Record<string, string> = { ...mirrorWords(fm.on && level !== 'low'), BOARDS_FINER: finerWord(level !== 'low'), BOARDS_EDGE: edgeWord(level !== 'low'), BOARDS_LINES: linesWord(level !== 'low') };
      if (floor?.defines && Object.entries(words).some(([name, value]) => floor.defines?.[name] !== value)) {
        Object.assign(floor.defines, words);
        floor.needsUpdate = true;
      }
      // The plaster's tooth as relief is drawn at High and Medium and not at Low (Decision (933) point 2): Low is
      // the phone's level and takes nothing new in its near view. The word is a constant of the text, so the
      // wall's program and the ceiling's are made again, once, when the level goes to Low or leaves it. With the
      // word off nothing is made again.
      for (const kind of ['plaster', 'ceiling'] as const) {
        const m = made.get(kind);
        if (m?.defines && m.defines.PLASTER_RELIEF_ON !== reliefWord(level !== 'low')) {
          m.defines.PLASTER_RELIEF_ON = reliefWord(level !== 'low');
          m.needsUpdate = true;
        }
      }
      // The iron's gleam on the drapes' rod is drawn at High and Medium and not at Low (Decision (938) point 6):
      // the paint's program is made again, once, when the level goes to Low or leaves it. With the word off
      // nothing is made again.
      const paint = made.get('darkPaint');
      if (paint?.defines && paint.defines.ROD_IRON_ON !== ironWord(level !== 'low')) {
        paint.defines.ROD_IRON_ON = ironWord(level !== 'low');
        paint.needsUpdate = true;
      }
      // The drapes' thread for a near lens is drawn at High only (Decision (951) point 7): the cloth's program
      // is made again, once, when the level goes to High or leaves it. With the word off nothing is made again.
      // The drapes' hem is drawn at High only too, behind its own word: the same program, made again once.
      const linen = made.get('linen');
      if (linen?.defines && (linen.defines.DRAPE_THREAD_NEAR !== threadWord(level === 'high') || linen.defines.DRAPE_HEM_ON !== hemWord(level === 'high'))) {
        linen.defines.DRAPE_THREAD_NEAR = threadWord(level === 'high');
        linen.defines.DRAPE_HEM_ON = hemWord(level === 'high');
        linen.needsUpdate = true;
      }
      // The hearth stone's sheet is read at High only, behind its word: the stones' program is made again, once,
      // when the level goes to High or leaves it. With the word off nothing is made again.
      const stoneText = made.get('fieldstone');
      if (stoneText?.defines && stoneText.defines.FLAG_SHEET_ON !== flagWord(level === 'high')) {
        stoneText.defines.FLAG_SHEET_ON = flagWord(level === 'high');
        stoneText.needsUpdate = true;
      }
      if (mapsBegun && !gone) mapsWait = Promise.all([askAll(), swapSheets()]);
    },
    setDetail(detail) {
      handedDetail = Math.min(1, Math.max(0, detail));
      greens?.setDetail(handedDetail);
    },
    setTime(seconds) {
      time.value = seconds;
    },
    setTreeGlow(strength, colour) {
      treeGlow.value = strength;
      bulbColour.value.set(Math.max(0, colour.r), Math.max(0, colour.g), Math.max(0, colour.b));
      if (glassLights) glassLights.visible = strength > 0;
      // The caller's colour object is reused each frame: its numbers are taken, the object is not kept.
      // The room's own colour for the glow was set beside the approved room under the warm white strand, so the
      // strand's colour is taken against that strand's: warm white gives the room's colour exactly. Any other
      // strand shifts it by how far its bulbs differ from warm white, tempered by a power under 1 (a wall gives
      // back a paler colour than the bulb's), and no channel goes above the strand's own strongest.
      // The whites keep one brightness: a strand whose shifted colour would light the room more than warm white
      // does (a cool white, by its blue) is scaled down to warm white's luminance. It is a cap only: no strand
      // gains by it, so a dim strand still dims the room and a plain colour keeps what it had.
      const tree = set.layers.tree;
      // The power is the settings' own, or strandFollow's while that word is on (a strand's colour followed further).
      const follow = set.strandFollow.on ? set.strandFollow.follow : tree.follow;
      const r = tree.colour[0] * pow(Math.max(0, colour.r) / tree.strand[0], follow);
      const g = tree.colour[1] * pow(Math.max(0, colour.g) / tree.strand[1], follow);
      const b = tree.colour[2] * pow(Math.max(0, colour.b) / tree.strand[2], follow);
      const most = Math.max(r, g, b);
      const hold = most > 0 ? Math.min(1, Math.max(colour.r, colour.g, colour.b) / most) : 1;
      const shifted = luminance(r, g, b);
      const even = shifted > 0 ? luminance(tree.colour[0], tree.colour[1], tree.colour[2]) / shifted : 1;
      const keep = Math.min(hold, even);
      // A cap on how saturated the tree's light may be where it falls on the room (layers.tree.capLight and
      // capDark, Decisions (875) point 3 and (876) point 2): under a strand of one strong colour with the lamps out
      // the tree is nearly all of the room's light, and the wall, the linen and the wood all read as painted in it.
      // With both at 1 there is no cap and the line below is the one that stood. The tree, its bulbs and the
      // window's glass take the strand's own colour elsewhere and are not touched.
      if (tree.capLight < 1 || tree.capDark < 1) {
        const held = cappedColour(r * keep, g * keep, b * keep, capFor(r * keep, g * keep, b * keep, tree));
        treeColour.value.set(held[0], held[1], held[2]);
      } else
      treeColour.value.set(r * keep, g * keep, b * keep);
    },
    layers() {
      return { lamps: lamps.value, fire: fire.value, window: windowLight.value, tree: treeGlow.value };
    },
    dispose() {
      gone = true;
      loads.end();
      lightGone();
      mapsGone();
      takeFromPage(group);
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
      greens?.dispose();
    },
  };
}
