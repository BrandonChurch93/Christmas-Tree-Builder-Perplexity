// The room settings. Every tuning value of the real rooms lives here, in one place, and is typed nowhere else.
// Numbers the kit sets (levels, tiers) stay in config/showcase.json.
// Lengths are in metres in the plan's own measure (src/world/rooms/plan.ts), colours are linear light.

import { pow } from '../../core/exact';
import { lookOn, lookSearch } from '../../core/lookSettings';
import type { StoneRule } from './fieldstone';
import type { KerbRule } from './kerb';

export type Rgb = readonly [number, number, number];

// The switch. The page draws the stand-in room unless its address says ?look=room or ?look=all.
// A test or a tool sets it by setRoomLook, or by the shared switch of all the real parts, setLook('room', true) of
// src/core/lookSettings.ts: one call there switches the room in Node as the address does on a page. Null here
// leaves the shared switch and the address to decide.
let asked: boolean | null = null;

/** Switches the real room on or off by hand; null hands the choice back to the page address. */
export function setRoomLook(on: boolean | null): void {
  asked = on;
}

/** Whether an address asks for the real room: ?look=room, a comma list that holds room, or ?look=all. */
export function roomFromAddress(search: string): boolean {
  const names = (new URLSearchParams(search).get('look') ?? '').split(',').map((n) => n.trim());
  return names.includes('room') || names.includes('all');
}

/** True while the real room is drawn in place of the stand-in. */
export function realRoomOn(): boolean {
  // The shared switch says yes by itself: while it is on the room is on, whatever this file's own switch holds.
  if (lookOn('room')) return true;
  if (asked !== null) return asked;
  // The page's look is read through the one call of src/core/lookSettings.ts and not from the address itself
  // (decision (256), point 2): so a live page with no look word opens on the real room once the shared constant
  // says the page opens real, and a capture, autopilot or probe page reads its address as written. Where there
  // is no page (Node) the call hands back nothing and the room is off.
  return roomFromAddress(lookSearch());
}

/**
 * Which of the room's surface kinds are drawn by a program of their own. The room's surfaces run one shader text
 * that tells its kind (plaster, boards, books and so on) by a number; handed over as a uniform at the draw, the
 * number leaves every material to run every kind's lines, and in the software browser a picture of the room cost
 * 6.1 to 6.4 s where the stand-ins take 0.44 s (pipeline/rooms/room-cost.md). Written into the text as a
 * constant, a kind's program holds its own lines alone: 1.7 to 1.8 s, the picture the same.
 *   all:  every kind by its own program (the default, roomSettings.living.programs).
 *   six:  the six kinds that weigh most by theirs (OWN_SIX), the rest sharing one program as before.
 *   none: every kind on the one shared program, as the room was shipped before.
 * What a graphics card pays to make twenty programs is not known here, so the other two are kept and are reached
 * by a word in the page's address (?roomPrograms=six, ?roomPrograms=none) or by setRoomPrograms in Node, with no
 * new build. The picture is the same under all three.
 */
export type RoomPrograms = 'all' | 'six' | 'none';
export const ROOM_PROGRAMS: readonly RoomPrograms[] = ['all', 'six', 'none'];
/** The six kinds that cost most in a draw on the shared program, by the settings' own names for them. */
export const OWN_SIX: readonly string[] = ['plaster', 'darkPaint', 'floor', 'book', 'fieldstone', 'linen'];
let programsAsked: RoomPrograms | null = null;

/** Sets which kinds get a program of their own by hand; null hands the choice back to the address and the settings. */
export function setRoomPrograms(which: RoomPrograms | null): void {
  programsAsked = which;
}

/** What an address asks for by ?roomPrograms=: one of the three values, or null where it names none of them. */
export function roomProgramsFromAddress(search: string): RoomPrograms | null {
  const word = new URLSearchParams(search).get('roomPrograms');
  return ROOM_PROGRAMS.find((v) => v === word) ?? null;
}

/** Which kinds get a program of their own as the room is built: by hand, else by the address, else the settings'. */
export function roomPrograms(): RoomPrograms {
  if (programsAsked !== null) return programsAsked;
  const asked = typeof location !== 'undefined' && typeof location.search === 'string' ? roomProgramsFromAddress(location.search) : null;
  return asked ?? roomSettings.living.programs;
}

/** Whether a kind, by its name in the settings, is drawn by a program of its own under one of the three values. */
export function ownProgram(kind: string, which: RoomPrograms = roomPrograms()): boolean {
  return which === 'all' || (which === 'six' && OWN_SIX.includes(kind));
}

/**
 * How the lamps dim the room. A share of 0 to 1 from the visitor's slider gives the level out + (1 - out) * share ^ curve,
 * the rule of roomLevel in src/scenes/blockout.ts, kept here too until the scene hands the share itself.
 */
export const lampsRule = { out: 0.12, curve: 1.4 } as const;
export function lampsLevel(share: number): number {
  return lampsRule.out + (1 - lampsRule.out) * pow(Math.min(1, Math.max(0, share)), lampsRule.curve);
}

export const roomSettings = {
  living: {
    /** Which surface kinds are drawn by a program of their own: all, six or none (RoomPrograms above says what
     * each is and why all is the default). The one constant; the other two are reached by a word. */
    programs: 'all' as RoomPrograms,
    /** The measured materials' files by the page's quality level, in pixels a side: the full set for high (the
     * film is drawn at high), the lighter one for medium and low. The scene tells the room its level by
     * setQuality; until it does the room reads the size each material's own "files" names. A material whose
     * "files" is 0 reads none at any level. */
    materialSets: { high: 1024, medium: 512, low: 512 } as const,
    /** The room goes on past its open front by this much, so a lens that looks that way sees a dark room and not nothing. */
    beyondFront: 4.5,
    /** Past the open front the room has no place on the light sheets. From so far from the back wall on (from,
     * metres) what stands there, the plaster, the floor, the ceiling and the far wall's joinery, is lit by rule at
     * one level, which comes in over so far past that line (ease, metres) so that no line is drawn across the room.
     * Between the open front and "from" nothing is changed. level: the light of each baked layer at that level,
     * red, green and blue, before the page's own weights. They are NOT set by eye. Each is the mean of the shipped
     * sheet over the left wall, the one wall of bare plaster in the room (the back wall stands behind the shelves
     * and the hearth, the right wall behind the drapes and round the window), the fire's with its reach as the page
     * draws it; tests/room-beyond.test.ts reads the sheets and holds these numbers to them. The page weighs them
     * as it weighs the sheets, so with the lamps out the far half goes down with the room. */
    beyond: {
      from: 8.1,
      ease: 0.6,
      level: {
        fire: [0.02031, 0.01879, 0.01725] as Rgb,
        tree: [0.07916, 0.07593, 0.06979] as Rgb,
        lamps: [1.93231, 1.45658, 0.96685] as Rgb,
        window: [0.10334, 0.09992, 0.09656] as Rgb,
      },
      /** The same for the second set of sheets (livingLightNear.ts, bake b24), read when the window is drawn nearer
       * the tree: the same wall, the same sum. The window's layer is 0.72 of the first set's, since the broad drape
       * covers more of the glass; the others are within a part in 200 of it. */
      levelNear: {
        fire: [0.02033, 0.0188, 0.01726] as Rgb,
        tree: [0.07948, 0.07618, 0.07] as Rgb,
        lamps: [1.93866, 1.46079, 0.96918] as Rgb,
        window: [0.07389, 0.07154, 0.06915] as Rgb,
      },
    },
    /** The wall that closes the room behind every lens, seen only in the tree's mirror balls: a cased doorway with
     * a closed door, a skirting board, two framed pictures and a window of the room's own window's make, all one
     * mesh on the wall's face. Places are metres along the wall from the left wall's line and up from the floor.
     * proud: the furthest any of it stands into the room. door: its middle along the wall, its width, its height,
     * the casing's width, and how many panels it has across and up. skirting: its height. pictures: each one's
     * middle (along, up), its size (wide, high), and its picture's two tones, the upper and the lower. window:
     * its middle along the wall; its size, sill and bars are the room's window's. sky: what the pane shows, as
     * the room's own window shows the night's sheet 1.0 m behind its wall's face to an eye 1.2 m up and 2.75 m
     * from that wall (half the room's width): the snow on the ground up to so high in the pane (a share of its
     * height) at so much of the ground's colour, the far trees up to so high, and how far up the night's sky
     * stands over the trees and at the pane's head (0 the sky low down, 1 high up). The casing, the skirting and
     * the window's frame wear the room's dark paint and the door its timber; stile is the width of the door's
     * rails and stiles and sunk the shade of its panels against them. */
    farWall: {
      proud: 0.09,
      door: { at: 1.9, wide: 0.86, high: 2.04, casing: 0.11, panels: [2, 2] as readonly [number, number], stile: 0.11, sunk: 0.8, knob: [0.5, 0.36, 0.14] as Rgb },
      skirting: 0.14,
      pictures: [
        { at: [0.72, 1.55], size: [0.5, 0.66], upper: [0.2, 0.19, 0.16] as Rgb, lower: [0.07, 0.09, 0.06] as Rgb },
        { at: [3.02, 1.5], size: [0.72, 0.5], upper: [0.26, 0.22, 0.17] as Rgb, lower: [0.1, 0.07, 0.05] as Rgb },
      ] as readonly { at: readonly [number, number]; size: readonly [number, number]; upper: Rgb; lower: Rgb }[],
      frame: [0.3, 0.2, 0.08] as Rgb,
      mount: [0.55, 0.52, 0.46] as Rgb,
      window: 4.3,
      sky: { snow: 0.07, snowTone: 0.87, trees: 0.34, foot: 0.13, head: 0.91 },
    },
    /** The firebox: how deep it goes into the stone. Its width and its head are the plan's. splay: how far in from
     * the mouth's side each cheek stands at the back (metres), so the cheeks face the fire and the back is narrower
     * than the mouth. Read off the approved lit picture: the line where the back meets the far cheek stands 0.456
     * of the mouth's width from its near side; a square firebox of this depth has it at 0.71, and 0.25 m puts it at
     * 0.46 (33 degrees from square). */
    firebox: { depth: 0.4, sootFrom: 0.2, splay: 0.25 },
    /** How far the fire stands off the middle of the mouth, metres: the logs, the flames that stand on them and
     * the place the fire's light comes from move together by it. Under 0 is toward the near cheek (the left). The
     * iron and the bed of coals have their own place (grate.off). */
    fireOffMiddle: -0.14,
    /**
     * The firebox's own soot, read off the approved lit picture. back: the back is sooted from the flame's foot up:
     * the share of its tone the brick keeps there, how much higher the soot begins a metre to a side (so the back's
     * low corners still glow), and over what height it comes on, metres. Where it begins at the flame's middle is
     * not set here: it begins at the foot of the flame's tall sheet (flame.sheets). It began where the flame's white
     * body ends, 0.54 m over the hearth stone, and the back beside the flame then stood near twice the approved
     * room's from mid height up (corner lens, a column left of the flame, eight rows from the head down: the
     * approved 0.015 0.048 0.104 0.222 0.279 0.436 0.704 0.561; ours then 0.031 0.073 0.191 0.385 0.454 0.581
     * 0.619 0.647; ours now 0.040 0.048 0.107 0.233 0.352 0.481 0.523 0.600). cheek: the share of the head's soot a cheek takes; a cheek faces the fire and
     * burns clean, and in the picture the far cheek is nearly as bright under the head as at the grate. stain: the
     * stain on the far cheek, in the approved's place and form. It lies beside the back corner from the head down,
     * and from there a tongue of it runs down toward the mouth and narrows. from and to are the two ends of its
     * lower edge, the fire's side, which is the hard one: its foot by the mouth and its head on the corner (along
     * the cheek from the mouth as a share of the cheek's length, up from the hearth stone as a share of the
     * mouth's height). wide: how far the stain reaches from that edge toward the mouth at the corner and over it,
     * metres, that side soft; footWide: the share of that reach at the foot. tone and foot: the share of its tone
     * the brick keeps in the stain at the corner and over it, and at the foot, where the approved's is darkest
     * (0.10 to 0.15 of the clear cheek's light). edge: the hard edge's breadth at its foot and where it meets the
     * corner, metres. In the stain the cheek takes the head's soot whole, as the back does.
     * back.head: under the firebox's head the head's soot lies over the back's own, and the back keeps this share
     * of what its own soot leaves. The darker of the two stood alone there, the back's own 0.12, and the back's top
     * read 0.055 at the hero lens where the approved has 0.037 (0.19 of the far cheek's top against 0.12). A cheek's soot begins where
     * the flame's white body ends (flame.sheets, layers.fire.cheekBody) and not low at the head's own line: beside
     * the body the cheek burns clean. With it the cheek's share came from 0.3 to 0.38, so the cheek's top keeps its
     * light (0.288 at the hero lens, the approved 0.305) while the brick beside the flame gains.
     * Decision (722) point 4, the box by cells (the far cheek at the hero lens, three by three, ours over the
     * approved; the near cheek is hidden there). MEASURED before, lit: 1.17 1.00 0.96 / 1.01 1.33 0.86 / 1.39 0.92
     * 1.22, the stain's tongue lying nearer the mouth than the approved's. So the stain's edge was laid on the
     * approved's (from, to), and it bends: stain.bend is the share of the edge's way up from which it runs nearly
     * level to the corner, and how many times faster it goes along from there. deep: a cheek darkens toward the
     * back as well, from this share of its way in (from) evenly to the tone kept at the corner (tone). MEASURED
     * now, lit: 0.93 0.99 0.96 / 1.12 1.10 0.84 / 1.31 1.17 1.15, the farthest clear cell 17 in 100 where it was
     * 33. NOT REACHED: 15 in 100 in every cell; and with the lamps out the cells are no nearer (the farthest 58
     * where it was 56). The back was not changed: by its cells it is already the darker of the two.
     */
    fireboxSoot: {
      back: { tone: 0.12, rise: 0.5, band: 0.25, head: 0.76 },
      cheek: 0.38,
      stain: { from: [0.02, 0.05] as [number, number], to: [0.99, 0.6] as [number, number], bend: [0.82, 6] as [number, number], wide: 0.2, tone: 0.3, foot: 0.1, footWide: 0.2, edge: [0.015, 0.1] as [number, number] },
      deep: { from: 0.5, tone: 0.78 },
    },
    /**
     * The fieldstone of the hearth. On the walls the stones stand in mortar: a course's height and a stone's
     * length, from and to; the width of a joint; how far a stone's flat front stands off the wall and the mortar
     * under it; the front's planes and its chipped rim; the tones the stones are picked from. The flat ones are
     * the flags on top of the raised hearth stone.
     */
    stone: {
      /** Stones on a wall and flags on the hearth stone: the grid their middles are scattered on, the share left out
       * so neighbours grow, how much wider than tall they run, the joint, and how much of a corner is taken off. */
      wall: { cell: [0.17, 0.125], thin: 0.5, stretch: 1.3, joint: 0.012, corner: 0.018, coursed: { height: [0.11, 0.19], width: [0.1, 0.31], joint: [0.012, 0.017], move: 0.025, arc: 2, lintel: [0.5, 0.14], tall: 0.1 } } as StoneRule,
      /** The hearth stone's flags: about four across its width and two deep, as the approved lit picture shows
       * (three broad flags along the front in view, a fourth behind the wood, smaller ones behind them). They lie as
       * one level floor: the joint is a thin line (in the approved picture the lines that run toward the lens are
       * 1 to 3 of its pixels wide, 0.002 to 0.0065 m by the lens, and in places closed), the corners are angular
       * and the edges wander a little from straight (bend: how far, over what length). */
      flat: { cell: [0.37, 0.19], thin: 0, stretch: 1.2, joint: 0.004, corner: 0.012, bend: [0.008, 0.09] } as StoneRule,
      /** The flags' own look. light: the least and the most light of a flag's own tone (it keeps the hue of the tone
       * it draws). The approved lit picture's three flags in view stand within 0.92 to 1.17 of the light's own
       * fall along the stone, most over least 1.27; ours keep that spread about the middle the two old flags had
       * (0.166 and 0.100). rise: how far a flag's top stands over the joint's fill, the least and the most, so no
       * flag stands far over its neighbour and the joint is filled nearly to the tops. tilt: how far a flag may
       * lean its own way (the wall's stones lean by stone.tilt; flags lie level). edge: a flag's top is flat to its
       * edge, which falls to the joint within these two measures in from the outline (metres). lean: how far the
       * fall's normal leans out at its foot and half way up (the top's is 1 up). foot: the share of
       * its tone a flag keeps at the foot of that fall. fine: the fine grain is about 2 cm wide; it is whole where
       * one pixel of the picture covers this first share of a grain or less by its longer way on the stone, and
       * gone at the second share or more, so a close lens keeps the grain and a far one does not speckle or crawl.
       * cleft: the marks cleft stone has, places where a flake has come off the top, by the approved lit picture's
       * own measure at one pixel (26 marks of 10 pixels or longer on the 0.34 square metres of top it shows;
       * lengths 0.02 to 0.22 m with the middle at 0.05; 1.3 to 4.3 pixels thick whichever way they lie, which on
       * the top is 0.015 to 0.05 m, the long ones wider; 0.26 to 0.59 of the stone's tone, the long ones darker;
       * both sides hard within a pixel or two; 2 of 26 bent; no lit lip). cell: the cell one may lie in (along the
       * stone and across it, metres). share: the share of the cells that hold one; it is 0, so no mark is drawn: in
       * three trials the marks read as stains on a smooth board and not as the approved picture's, and the cleft
       * stays open until the room is judged whole. long: the shortest length,
       * what an even spread adds, and what the few long ones add (metres). turn: how far a flag's own way turns
       * from the stone's length and how far a mark turns from its flag's way (radians, either side). hook: the
       * share of the marks that hook and how far the hook leaves the line (of the half length). wide: the width
       * of the shortest and of the longest mark (metres). tone: the share of its tone the stone keeps on the
       * shortest and on the longest. ends: one end is blunt and the other drawn out, each over this share of the
       * half length. uneven: how much the width varies along a mark, so a narrow one breaks in places. sway: how
       * far the line bends and wavers. */
      flag: {
        light: [0.117, 0.149] as [number, number], rise: [0.004, 0.006] as [number, number], tilt: 0.008,
        edge: [0.002, 0.004] as [number, number], lean: [0.3, 0.15] as [number, number], foot: 0.8, fine: [0.25, 0.5] as [number, number],
        cleft: {
          cell: [0.115, 0.08] as [number, number], share: 0, long: [0.03, 0.02, 0.19] as [number, number, number],
          turn: [0.6, 0.9] as [number, number], hook: [0.08, 0.6] as [number, number], wide: [0.012, 0.028] as [number, number],
          tone: [0.58, 0.28] as [number, number], ends: [0.15, 0.6] as [number, number], uneven: 0.7, sway: 0.5,
        },
      },
      /** How light or dark a stone is beside its tone: the darkest, and how much lighter the lightest. With the
       * lamps out the approved room's stones stand dark grey brown beside tan: of 14 stones' middles the
       * thirteenth is 4.26 times the second; at 0.9 to 1.1 ours stood at 2.84. The eight tones span 2.3 by
       * themselves. */
      shade: [0.7, 0.65] as [number, number],
      /** How far a wall stone's front stands off the wall's face (a flag of the hearth stone: flag.rise). */
      relief: 0.045,
      /** A stone's own share of that: the least, and how much more the most. */
      proud: [0.9, 0.2] as [number, number],
      /** The mortar the wall stones stand in: how far its face stands off the wall's face, so a stone's front
       * stands 0.0285 to 0.0375 m over it and each stone shows a side; and its colour. The approved room's joint is
       * a hollow: rim to rim 0.033 to 0.039 m, its dark floor 0.016 to 0.02 m, a rounded shoulder on each side (one
       * row of the lit picture at one pixel). The bed stood at 0.034, a front 0.0065 to 0.0155 m over it, and the
       * wall read flat.
       * bedLight: the share of the light at its place that the mortar keeps down in the hollow, the room's own and
       * what the stones' sides throw back. Read off three joints on one row of the corner lens, the darkest of each
       * over the fronts beside it: the approved room 0.18, 0.05, 0.16 lit; ours 0.03, 0.02, 0.06 at 0.15, 0.08,
       * 0.06, 0.08 at 0.3 and 0.13, 0.07, 0.08 at 0.45. */
      bed: 0.012,
      bedLight: 0.45,
      mortar: [0.196, 0.177, 0.156] as Rgb,
      /** A wall stone's front, as the approved room's: flat, cleft in broad planes, with a chipped rim.
       * planes: the most planes a front is cleft in (one to so many). least: a stone under this area (square
       * metres) keeps one plane. step: how far one plane lies over the next where they meet, from and to
       * (metres). band: how broad the crease between two planes is. lean: how far a front leans its own way
       * (metres to the metre, either way by half of it). facet: how far a plane leans from the plane beside it,
       * likewise. rim: how far in from the outline the front begins, the least and the most; most points by
       * little, a few by more. chip: the outline's long edges are cut in pieces about so long, and wander: each
       * new point leaves the line by up to so much, either way. foot: the share of its tone a stone keeps where
       * its rim meets the mortar. The rim stood 0.014 to 0.03 m in and the foot at 0.75: a broad ramp. Drawn in
       * by 0.008 to 0.014 m over the deeper bed the fall is a side of 65 to 75 degrees, dark at its foot.
       * knee: the fall is two faces that meet at a knee; how far in from the foot toward the rim the knee lies
       * and how far up from the mortar toward the front: a steep side under it, a rounded shoulder over it.
       * faces: how many faces the fall is drawn in at each level the scene tells the room. Two is the side and
       * the shoulder; one is one face from the foot to the rim, its foot turned twice as far from the front as
       * the face's chord, as an arc is. A room told no level stands as at high.
       * dome: a front is drawn flat and lit as a stone worn round: its normal leans out from the stone's middle
       * by so much (metres to the metre) at half the stone's breadth, less nearer the middle, and never more
       * than half as much again. 0 lights a front flat as before. No point moves and no triangle is added. It
       * holds only with the edge rounded (stone.rounded on) and not for a stone that turns the breast's corner
       * or a flag of the hearth stone. Decision (744) 3, three drawings beside the approved, read inside each
       * stone's box at the hero lens (the spread of the log of the light; ours reduced to the approved's size
       * of dot). The slope across a stone, lit and lamps out: the approved 0.182 and 0.175; flat (ad5000c8)
       * 0.148 and 0.192; at 0.35 with the relief at 2, 0.211 and 0.253, too round; at 0.18 with the relief at
       * 1.4, 0.176 and 0.176; at 0.18 with the relief at 1, 0.165 and 0.177.
       * Decision (753) 3, a fourth drawing: the roundness fades out over the stone's shoulder, all of it at
       * the ring where the flat front ends and none at the rim, so the rim and the fall under it are lit as
       * they stood flat. The slope across a stone stands, 0.165 and 0.177. */
      front: {
        planes: 3, least: 0.012, step: [0.0005, 0.002] as [number, number], band: 0.012, lean: 0.04, facet: 0.08, dome: 0.18,
        rim: [0.008, 0.014] as [number, number], chip: 0.04, wander: 0.002, foot: 0.3, knee: [0.3, 0.72] as [number, number],
        faces: { high: 2, medium: 2, low: 1 } as const,
      },
      /** A wall stone's edge rounded, Decision (362): the faces stay flat and only the edge falls. on: the switch;
       * off, the stones and the mortar stand as they stood before it. Beside the approved lit room at the first
       * view the built breast read as flat pavers with thin dark joints, the approved's as rough stones with
       * rounded, lit edges in pale mortar. in: how far inside the front's rim the front begins to fall, the least
       * and the most, a stone's point by its own measure (metres); with the rim's own 0.008 to 0.014 the fall takes
       * the stone's last 2 to 3 cm. drop: how far the front has fallen at the rim, least and most. Between the two
       * the front is an arc: flat where it begins, and at the rim turned twice as far as its chord, so the rim's
       * normal is worked out from in and drop and is no number of its own. foot: the share of its tone a stone
       * keeps where its side meets the mortar (front.foot is 0.3). bedLight: the share of the light at its place
       * the mortar keeps down in the joint (stone.bedLight is 0.45), so the joint shows the mortar's own tone.
       * relief: how strongly the measured material's normal turns a stone's (stone.map.relief is 1). It stood
       * at 2, so that a flat face was rough under a low light as a cleft rock face is; Decision (744) 3 below
       * put it back to the material's own.
       * bed and mortar, Decision (549): the joints filled further up and the mortar lighter, as the approved room's.
       * bed: how far the mortar's face stands off the wall's face with the word on (stone.bed is 0.012): the
       * stones stand where they stood and only the mortar comes forward between them, so a stone's side shows
       * about half as tall. mortar: the mortar's colour with the word on (stone.mortar is 0.196, 0.177, 0.156).
       * With these two the mortar's share of the room's light, bedLight, went from 0.7 to 0.8.
       * Why: at the hero lens the approved room's mortar is lit, a grey band near the level of the stones beside
       * it with a thin shade line on one side; ours stood at 0.24 of its stones all round each stone, a dark
       * ring. Three reads. The second had the mortar at 0.35, 0.315, 0.28: its greyest tenth of dots stood at
       * 1.03 of the box lit where the approved's stands at 0.83, a pale net by eye. The third, kept, is this
       * colour, darker and a little warmer: the greyest tenth at 0.81 lit (0.83) and 0.65 with the lamps out
       * (0.73).
       * MEASURED there in one box of the breast over the mantel, each dot over the middle of the 41 by 41 about
       * it, the approved first: dots under 0.6, 14.6 in 100, ours 20.9 before and 12.9 now; of them those in a
       * patch 3 dots broad, 8.8, 14.3 and 4.5; under half, 9.9, 15.3 and 7.6; the box's level 0.0697, 0.0610 and
       * 0.0653; ours' mortar over its stones 0.24 before and 0.63 now. With the lamps out: under 0.6, 16.8, 25.7
       * and 19.1; broad, 11.2, 19.5 and 11.5; the level 0.0370, 0.0355 and 0.0398. Not reached: lit, ours now
       * has fewer deep shade lines than the approved (the 1st of the shares 0.256 on 0.148); with the lamps out
       * its darkest dots are darker (the 5th 0.222 on 0.279); the approved's band of mortar is broader than
       * ours, 8 to 12 dots on 3 to 5, and its stones are larger and rounder.
       * Decision (722) 5 moved foot from 0.4 to 0.2, for the shade line at a stone's foot. MEASURED at the hero
       * lens on the line from one stone's middle to its neighbour's, the darkest dot of the line over the two
       * stones' mean, the middle of some thirty joints: the approved 0.27 lit and 0.27 with the lamps out, ours
       * 0.44 and 0.27 before. Across one joint dot by dot the approved falls to a tenth or a fifth of its stones
       * over three to five dots; ours fell to 0.6 of the stone on the side turned from the light and not at all on
       * the side turned to it. At 0.3, the first drawing, the line's number stood (0.43) and the one joint fell to
       * 0.5. The mortar's colour is not moved: lighter it was a pale net by eye (the second read above). The
       * joint's breadth and the stones' roundness are the mesh's and are not moved here.
       * Decision (729) 5, a trial: shade, the hollow at a stone's foot. A stone's side keeps the share deep of
       * every light at the mortar's level and all of it over (metres) higher, by its own height over the wall's
       * face, on every side alike; a constant of the room's text, and with the word off the share is 1. With it,
       * and not without it, the mortar's colour went a fifth paler, from 0.29, 0.25, 0.215: the approved's
       * joint is a pale mortar with a narrow deep shade under each stone (the mortar's face 0.91 of its two
       * stones lit, ours 0.67; the shade line 0.27, ours 0.42). No new triangles: the room at Low stands at
       * 43,771 on a bound of 45,000.
       * Two drawings. The first (deep 0.15, over 0.012, the mortar a quarter paler): the shade line 0.29 lit and
       * 0.17 with the lamps out (the approved 0.27 and 0.27), the mortar's face 0.95 lit; a low stone's foot
       * fell over 5 or 6 dots, a tall stone's over 1 or 2. The second, kept, is less deep, reaches higher up a
       * stone's side and has the mortar a fifth paler: the shade line 0.25 lit and 0.14 with the lamps out, the
       * mortar's face 0.91 lit. Not reached: with the lamps out the line is twice as deep as the approved's (a
       * side turned from the fire has no light to lose), and a front's low end takes some of the shade.
       * Decision (738) granted a third drawing for that cost alone: with the lamps out a side keeps a larger
       * share at the mortar's level (shade.out), deep at the evening setting and above, on the straight line
       * between by the lamps' level. Chosen by a read in numbers on the two lamps out drawings in hand, which
       * told the line at 0.24 for a share of 0.75 and 0.26 for the whole. MEASURED on the third drawing: with
       * the lamps out the shade line 0.26 (the approved 0.27, the join 0.26); lit as the second, the shade
       * line 0.25 and the mortar's face 0.91.
       * Decision (744) 3, the stones' own faces: relief went from 2 to 1 and a front is lit round
       * (front.dome). Why: inside one stone's box at the hero lens the approved's face is smoother than ours
       * at the fine and the middle scale and has a broader fall of light across it. MEASURED there, the
       * spread of the log of the light with ours reduced to the approved's size of dot, the middle of 21
       * approved and 24 of our stones, in the order all, under 3 dots, 3 to 10 dots, broader: lit the
       * approved 0.312, 0.184, 0.117, 0.121; ours at 2, 0.409, 0.262, 0.171, 0.122; at 1.4 with the dome,
       * 0.359, 0.226, 0.153, 0.127; at 1 with the dome, kept, 0.325, 0.200, 0.139, 0.121. With the lamps
       * out the approved 0.287, 0.150, 0.115, 0.133; ours at 2, 0.466, 0.258, 0.208, 0.157; at 1.4, 0.393,
       * 0.220, 0.178, 0.150; at 1, 0.339, 0.198, 0.161, 0.136. Not reached: ours is still rougher at the fine
       * and the middle scale, most with the lamps out. And a cost: on the third drawing the shade line stood
       * at 0.232 lit and 0.215 with the lamps out (0.246 and 0.261 before; the approved 0.265 and 0.266),
       * with the lamps out under the band of 0.22 to 0.30 it was drawn to. Decision (753) 3 granted a fourth
       * drawing, the roundness faded out over the shoulder (front.dome): the shade line 0.234 lit and 0.223
       * with the lamps out, inside the band by 0.003; the mortar's face lit 0.920; inside a stone's box all
       * 0.323 lit and 0.339 with the lamps out. The shoulder gave back 0.008 of the 0.046 lost; where the rest
       * went is not known. */
      rounded: { on: true as boolean, in: [0.012, 0.018] as [number, number], drop: [0.003, 0.006] as [number, number], foot: 0.2, bedLight: 0.8, relief: 1, bed: 0.026, mortar: [0.348, 0.3, 0.258] as Rgb, shade: { deep: 0.22, over: 0.016, out: 0.85 } },
      /** How strongly the fine grain of a stone's surface turns its normal. */
      fine: 0.014,
      /** The wall stones are one warm family, as the approved room's: each takes one of the family's own tones
       * (tones), drawn so far (draw) toward the family's hue, keeping its own light. The flags and the kerb keep
       * the tones further below as they are.
       * Decision (722) 5: the family got tones of its own and is drawn no further together (draw 0.6 to 0).
       * MEASURED at the hero lens over 21 stones of the approved breast and 24 of ours, each stone's mean, the
       * spread as the standard deviation of the logarithm: red over green 0.106 lit and 0.115 with the lamps out
       * in the approved, 0.063 and 0.054 in ours; green over blue 0.182 and 0.228, ours 0.091 and 0.118. So the
       * approved's stones differ in hue about twice as much as ours did. In light the two stood alike (a stone
       * over the light about it, 0.505 and 0.500 lit), so each tone keeps the light of the tone that stood in its
       * place and stone.shade is not moved.
       * The eight are eight of the approved's 21 stones at even steps by red over green, the room's warm light
       * taken out by the share ours puts on its own stones (1.61 in red over green, 1.25 in green over blue); one
       * stone that lies in deep shade, its blue at the picture's floor, is passed over for its neighbour.
       * Two drawings. The first took the eight as read: ours then spread by 0.137 lit and 0.161 with the lamps
       * out in red over green, past the approved, and by 0.191 and 0.212 in green over blue, on it. The second,
       * kept, holds each stone's red over green at 0.69 of its way from the eight's middle. */
      family: {
        draw: 0,
        /** How far a long stone over the fire's opening is drawn from its own draw toward the hue of the family's
         * middle (the mean of the eight tones), keeping its own light: 0 its own draw, 1 the middle's hue. The two
         * long stones are 0.121 and 0.095 square metres where a stone of the breast is 0.029 at the mean, so one
         * draw weighs there as three to four. The left one drew the family's greyest tone (the eighth: red over
         * green 1.15, green over blue 1.25, where the middle has 1.31 and 1.55) and the head read as a slab of
         * another stone. MEASURED at the hero lens, lit, the head's box, red over green and green over blue: 1.83
         * and 1.62 before, 2.13 and 1.88 with this alone, beside our own breast over the mantel at 2.04 and 1.91
         * (the approved's head 2.14 and 2.60). Its level did not move. The stones' length is the layout's and
         * stays for the new bake. */
        head: 1,
        hue: [0.234, 0.157, 0.093] as Rgb,
        tones: [
          [0.238, 0.184, 0.116], [0.247, 0.206, 0.149], [0.187, 0.15, 0.104], [0.166, 0.131, 0.095],
          [0.312, 0.235, 0.138], [0.19, 0.136, 0.08], [0.299, 0.202, 0.107], [0.12, 0.104, 0.083],
        ] as Rgb[],
      },
      /** The colour in the joints of the hearth stone's flags. */
      jointColour: [0.07, 0.058, 0.045] as Rgb,
      /** Soot and ash on the hearth stone before the mouth. darkest: the share of its own tone a stone keeps along
       * the mouth's line (no less than a fifth); reach: how far out it fades to nothing, as a share of the way from
       * the stone's face to the hearth stone's front edge; past: how far past the mouth's two sides, metres; uneven:
       * how much it comes and goes in patches. Set beside the approved lit picture, whose stone before the mouth is
       * darkest at the mouth's line (light 0.09 at 0.04 m out) and brightest 0.2 to 0.3 m out (0.30, 0.28).
       * darkest stood at a fifth while the line was read 0.10 m too far out (boxes laid for a flat top; the flags
       * stand over it). Read by the stone as drawn, a fifth left the line at 0.044 on the picture's 0.093; 0.47
       * brings it to 0.092. */
      ash: { darkest: 0.47, reach: 0.9, past: 0.25, uneven: 0.3 },
      /** The hearth stone's front and its two ends, by the approved lit picture's own measure (its picture's
       * pixels turned to metres by the lens read off it and the floor line under each place, so within a tenth).
       * It shows a face 0.11 to 0.126 m high (ours is the plan's 0.10) in three bands. Uppermost the edge of the
       * top's own flags, four of them along the front, 0.019 to 0.041 m thick, each standing its own way over what
       * lies under it: the shade under an edge is 0.005 to 0.013 m high, and where two flags meet the edge steps by
       * 0.01 to 0.02 m. Under it one course of dark stones in pale mortar: six stones in 1.53 m, 0.07 (at the
       * corner), 0.18, 0.24, 0.175, 0.20 and 0.18 m long and 0.041 to 0.051 m high (one 0.067), their faces flat and
       * nearly flush with the mortar, 0.005 to 0.024 m of mortar between two and 0.005 to 0.025 m over and under.
       * The mortar is about as light as the flags' edge and three times as light as the stones.
       * Measured again for the third trial, in columns at ten places along it: the edge's own face is 0.024 to
       * 0.044 m high, and the dark shade under it 0.006 to 0.041 m, deepest where the edge stands out most; what
       * the eye takes for an edge half the face high is the edge and its shade together. The mortar there is
       * hardly paler than the stones, and blotched.
       * rim: the flags' edge. thick: least and most; over: how far it stands out past the face, least and most.
       * The flags along one face share each of the two among themselves, each flag in a part of its own, so no
       * two edges of a face are alike, and so do they share face, the least and the most of the flag's tone an
       * edge's front keeps. draws: which of a flag's draws set how far out, how thick and what share; the second
       * is chosen so that along the front a thin edge lies between two thick ones. worn: how far an edge's upper
       * corner is worn off, least and most, down its face and in along its top; the strip that is left looks up
       * and out, as it lies. wander: how far the edge leaves its line along a flag, every step metres; uneven: how much
       * the thickness varies; face, side, under: the share of the flag's tone its front, its ends and its
       * underside keep (under is also the share of its tone the mortar keeps in the shade of the edge that
       * stands out furthest; a lesser edge shades it less); shade: the height of the shade under it as a share of
       * how far it stands out, and it fades over as much again (0.72 is the lamp's own slant: it stands 2.1 m
       * over the top and 2.9 m before the face); fall: how much the edge's own top falls
       * outward, metres to the metre (it is a worn shoulder past the flag's flat top, not part of that top); tilt: how
       * far a flag's lower edge falls or climbs from its one end to its other, each way. Two flags' edges meet
       * with no gap: the step from one to the next is the break.
       * bed: the mortar under the stones and, at the least, over them.
       * stones: the course's rule (kerb.ts says each number). The approved lit picture shows 6 stones along its
       * front, 0.175 to 0.24 long where whole, 0.041 to 0.051 high and one of 0.067 that fills the course, with
       * joints of 0.005 to 0.024 between them, not all upright. Ours are of unlike lengths and heights, with a
       * small stone here and there between two large ones: 7 along the front, 2 of them small.
       * relief: how far a stone's face stands over the mortar. flush: the share of a face's stones that lie
       * nearly flush with it, and how far those stand out. edge: how far in its shoulder's two steps lie.
       * lump: how far the face rises and sinks, as a share of its relief. tilt: how far a face leans its own way,
       * end to end and foot to top, as a share of its relief. No stone stands out past the edge over it.
       * foot: the share of its tone a stone keeps where it meets the mortar. light: the least and the most light of
       * a stone's own tone. mottle: how far its darker and its paler patches leave that light; the darker keeps the
       * stone's hue, the paler draws a hue of its own. twoTones: the share of the stones that have two tones and
       * not three. patch: a patch's size along the face and up it. mortar: the mortar's colour, near the stones'
       * own light, so that across the room the stones hardly part from it. grain: the mortar's blotches and its
       * sand, drawn by rule on the page: dark, the share of its tone a blotch takes; blotches, how many to the
       * metre; sand, how far a grain leaves the tone each way; grains, how many to the metre (the sand fades out
       * where a pixel covers half a grain, by the flags' rule fine).
       * lamps: how many times the lamps' light their own turn to the lamp gives the front and the ends take. The
       * sheet holds that light for the top, which looks up; the page weighs each face of the front by its own turn
       * to the lamp that weighs (2.35, 2.2, 3.8), which stands 2.9 m before the face and 2.1 m over the top: at 1
       * an upright face takes 1.27 of the top's by the stones' rule of turn, and 1 is the geometry as it is.
       * 2.7 is a NAMED DEPARTURE from it, fitted to S1e: with the lamps on the approved face stands at 0.0518,
       * 0.0557 and 0.0553 of linear light left under the logs, in the middle and at the right end, ours at 1 at
       * 0.43, 0.61 and 0.46 of that and at 2.7 at 0.82, 1.20 and 0.68 (the second trial's face). With the lamps
       * out it changes nothing. As the face stands since the third trial (darker mortar, lighter stones, the
       * tree's share of baked.besidePlaces) it reads at 2.7: 0.86, 1.07 and 0.78 lit, 0.66, 0.72 and 0.63 with the
       * tree dark beside S1-bare, 0.24, 0.74 and 0.73 with the lamps out beside S1-out.
       * The floor's light thrown back on the face is not drawn; it would give about a tenth of what is missing:
       * with the lamps out the boards before the left end stand at 0.05 of linear light, a face that sees them
       * over half its view and keeps a tenth of what falls on it takes 0.003 from them, and 0.021 is missing. */
      slabFace: {
        rim: { thick: [0.019, 0.041] as [number, number], over: [0.008, 0.024] as [number, number], draws: [11, 37, 13] as [number, number, number], wander: 0.004, step: 0.07, uneven: 0.005, tilt: 0.006, fall: 0.03, face: [0.8, 1.05] as [number, number], side: 0.6, under: 0.25, shade: 0.72, worn: [0.002, 0.008] as [number, number] },
        bed: [0.003, 0.004] as [number, number],
        stones: { long: [0.16, 0.29], small: [0.06, 0.1], smallShare: 0.28, high: [0.03, 0.06], over: 0.024, fills: 0.067, fillsFrom: 1, joint: [0.005, 0.024], slant: 0.02, upright: 0.3, corner: [0.008, 0.024], uneven: 0.009, hump: 0.012, rough: 0.0015 } as KerbRule,
        relief: [0.005, 0.014] as [number, number],
        flush: { share: 0.3, relief: [0.002, 0.003] as [number, number] },
        edge: [0.004, 0.012] as [number, number],
        lump: 0.25,
        tilt: 0.6,
        foot: 0.6,
        light: [0.07, 0.133] as [number, number],
        mottle: 0.45,
        twoTones: 0.4,
        patch: [0.06, 0.03] as [number, number],
        mortar: [0.147, 0.123, 0.098] as Rgb,
        grain: { dark: 0.45, blotches: 60, sand: 0.25, grains: 220 },
        lamps: 2.7,
      },
      /** The measured material of the breast's stones (assets-src/rooms/RECIPE.md; the files lie in
       * public/assets/rooms/): the surface of a real rock face, laid on each wall stone of the chimney. The stones'
       * form, count and joints stay the room's own; the hearth stone's flags and its front keep their own surface.
       * files: the size of the two files read (1024 pixels a side is the full set, for the film and High; 512 the
       * lighter one, for Medium and Low; 0 reads none and the stones are drawn by rule as before). It is the size read
       * until the scene tells the room its level; from then on the size is materialSets' for that level. across: how
       * many metres one repeat of it covers (the collection gives it as 1.5). mean: the colour's mean in linear
       * light, so a stone keeps its own tone and the material moves it about that. light: how much of the
       * material's own light and dark a stone takes (1 all of it). hue: how much of its own change of hue. relief:
       * how strongly its normal turns the stone's (1 as measured). shine: how much more a smooth place shines than
       * a rough one, about the roughness's mean (rough). */
      map: {
        files: 1024 as 0 | 1024 | 512, across: 1.5, mean: [0.2788, 0.2105, 0.1353] as Rgb, light: 0.65, hue: 1, relief: 1,
        shine: 4, rough: 0.5166,
      },
      /** The hearth stone's sheet (Decision (983) point 3), on by its word at High (Decision (993) point 3): a measured cleft rock
       * face in one file (assets-src/rooms/RECIPE.md; public/assets/rooms/living-flag-form-1024.webp), its normal
       * and its tone, laid on the hearth stone's flags, its front's stones and its mortar in place of the rule's
       * own tone, cleft marks and bump. A stone keeps its own colour. It is read at High only; with the word off
       * no file is asked for and nothing is drawn differently. files: the size of the file read (0 reads none).
       * across: how many metres one repeat covers (the collection gives it as 2). near: the metres one repeat
       * covers in the second, finer read, which gives a near lens the grain. tone: how much of the sheet's light
       * and dark a stone takes (1 all of it). nearTone: how much of the finer read's. relief: how strongly the
       * sheet's normal turns the stone's (1 as measured). nearRelief: how strongly the finer read's does.
       * top: the flags' upward faces under the sheet, on by its word (Decision (1004) point 3): the approved top
       * is even sandy flags with thin dark crevices, and under the sheet's broad read it stood as a coarse light
       * and dark mottle. tone: the share of the broad read's light and dark the top takes (the front, the rim and
       * the mortar keep theirs). With the word off nothing is drawn differently. No file, no triangle and no
       * draw call more. The cleft marks (flag.cleft) are not drawn under the sheet: in a fourth trial, at 0.7 of
       * their cells on the sheet's rough face, they read as flat dark stains from near. */
      flagSheet: {
        on: true as boolean, files: 1024 as 0 | 1024, across: 2, near: 0.25, tone: 1, nearTone: 1, relief: 1, nearRelief: 1,
        top: { on: true as boolean, tone: 0.35 },
      },
      tones: [
        [0.238, 0.184, 0.118], [0.264, 0.204, 0.122], [0.218, 0.143, 0.085], [0.158, 0.133, 0.1],
        [0.297, 0.238, 0.155], [0.185, 0.136, 0.089], [0.251, 0.211, 0.155], [0.132, 0.102, 0.07],
      ] as readonly Rgb[],
    },
    /** The armchair, metres: the feet's height, the seat cushion from and to, the arms' width and top, the back's
     * depth, how round its edges are, and where along the back the throw lies (from and to). turn is how far
     * its seat is turned toward the hearth, degrees, 0 not at all; own is its own size along and across when it is
     * turned (the plan's box must hold it: at 45 degrees a 0.84 chair needs 1.19 m). */
    /** shine: how much of the lamps', the fire's and the tree's shine the leather keeps once the bake lights it. */
    /** The form: arm is an arm's width, roll the radius of the roll on its top and rim how round the rim of the roll's front is; back is the back pad's thickness,
     * panel is the flat panel under the roll: how far its front stands behind the chair's front, how far its foot
     * stands over the legs' top, how far each face stands inside the roll's, and how round its edges are;
     * rake how far it leans back a metre of height, round its edges; cushion is the seat cushion's edge and welt its
     * welt's radius; rail is how far the frame's front stands behind the cushion's; leg is a leg's width at its top
     * and at the floor, how far it is set in from the corner and how far a back leg leans. throw[0] is where the
     * cloth's far edge crosses the back's top, from the back's middle; cloth is its thickness, how far its two
     * edges reach out over the seat, the squares it is laid in along and across, how far its folds stand off and how many run across it. ball is how many steps the
     * search for the smallest ball round each of the chair's meshes takes. plump is the seat cushion: how round its two ends
     * are (its front and its back turn over by cushion), how far its top swells at its middle, and how many more
     * rows its flat faces are cut into for that. place is how far the chair's middle stands from the middle of the
     * plan's box, along the plan's x and z; the box must still hold all of it.
     * The form against the approved, at the hero lens 1600 wide, about 3 px either way (approved, the five plain
     * cushions before, now): the near arm's width at its front 40, 60, 44; the seat between the arms 142, 118, 148;
     * the back's top line 507, 543, 510; the chair's left edge 1292, 1322, 1293; the far foot's bottom 805, 797,
     * 793; the near foot's 872, 852, 852.
     * The place is the one that brings the left edge to the approved's and keeps the hero at 229 draws: a place
     * nearer the tree brings the leather's and the throw's balls into one more face each of the ornaments' picture
     * of the room (231). Not reached, and not the form's to reach inside this box: the approved's chair stands
     * nearer the lens (its feet 12 and 20 px lower). Not opened here: the throw's knit (a cable knit there, a
     * zigzag here), the throw's edge, which reads in steps with the lamps out, and the boards under the chair,
     * which read blue where the approved has a warm rug. The light is baked on the box at the plan's own height.
     * The form inside the cooked outline, Dec 16, 2026 (Decision (665) point 6, the builder's 3; the leather's box
     * and the feet stand to the millimetre where bake b23 has them). The cushion: its front was a half roll
     * (0.065 fore and aft, 0.14 high) over a flat rail 0.235 high; beside the approved chair, whose cushion's
     * front is about 0.9 of its rail, seat[0] went from 0.30 to 0.27 (0.17 over 0.185), plump.front is how far
     * the front and the back turn over fore and aft (0.035: a boxed cushion's belly), railRound the rail's
     * rounding (0.03, was 0.012), weltTurn how far a welt turns round a front corner of the cushion (radians)
     * and in how many pieces: the welts ended in the open as dark discs. The throw: cloth.thick 0.016 (was
     * 0.012), lie how far its under face stands off the chair (was its thickness: it floated), turn how far its
     * end lies back over itself on the seat and the room left inside that fold, rim the steps of the round rim
     * that closes its two faces. Its end lay flat on the seat and read as a sheet of paper at the hero lens.
     * Not reached, and not inside this outline: the approved's fat rolled arms with their scroll fronts. */
    armchair: {
      shine: 0.5, turn: 25 as number, own: [0.84, 0.84] as [number, number], foot: 0.085, seat: [0.27, 0.44] as [number, number],
      arm: 0.136, roll: 0.068, rim: 0.022, panel: [0.02, 0.02, 0.016, 0.04] as [number, number, number, number], armTop: 0.62, back: 0.19, rake: 0.2, round: 0.06, cushion: 0.065, plump: { front: 0.035, end: 0.022, crown: 0.02, rows: 2 }, welt: 0.005, weltTurn: [1.4, 3] as [number, number], rail: 0.02, railRound: 0.03,
      leg: { top: 0.055, foot: 0.032, inset: 0.05, lean: 0.02 }, place: [0, -0.047] as [number, number],
      throw: [-0.02, 0.44] as [number, number], cloth: { thick: 0.016, lie: 0.004, onSeat: [0.3, 0.16] as [number, number], along: 44, across: 10, fold: 0.01, folds: 2.5, turn: [0.1, 0.014] as [number, number], rim: 2 },
      /** The throw's knit, a stand-in for cable knit, read in the cloth's own measures (metres up from the hem along
       * its middle line; across in cables, the cloth taken at its mean width). cables: how many lie side by side
       * between the two borders; border and hem: their widths; twist: the length of one whole twist of a cable's
       * two strands; stitch: the length of a stitch; strand: how far a strand swings from the cable's middle and
       * how thick it is, in cables (the two together stay under half, so a cable keeps to its place), and how much
       * lower the strand behind lies; stitches: how dark the wool is between two stitches; ribs: the hem's ribs
       * to a cable; tone: the wool's tone at a furrow's bottom and what it gains at a strand's top; bump: the
       * relief in metres. At the hero lens, 1600 wide, one box on the throw's body: the approved picture L 0.152,
       * p90 over p10 2.94; the old waves 0.270 and 1.72; this 0.167 and 2.70 (lamps out 0.074 and 5.34; 0.111 and
       * 8.13; 0.061 and 7.67). With the relief at 0.006 the lamps out read 17.70, at 0.0015 5.83 with the level
       * at 0.057. Not reached: the approved picture shows every stitch at the hero lens and ours leaves one out
       * under two picture points; with the lamps out ours is greyer (the light's hue, not the knit's); each cable
       * is one twist of two strands where the approved has wider plaits. */
      knit: { cables: 5, border: 0.028, hem: 0.035, twist: 0.1, stitch: 0.008, strand: [0.2, 0.28, 0.45] as [number, number, number], stitches: 0.26, ribs: 6, tone: [0.42, 0.46] as [number, number], bump: 0.003,
        /** finer: the wool's fuzz and a stitch's furrow, for a screen that holds more than the first view's 1600
         * across (Decision (624), cure 1). cells: how many of the fuzz lie in a metre; tone: how deep; furrow: how
         * much darker the narrow line between two stitches lies (about its own mean). The fuzz is read in the
         * room's own places, as the cloth lies still, and a cell is drawn by its own width on the screen, none at
         * two picture points or less, whole at four; at 250 to the metre it stays under two on the whole throw at
         * 1600 across. The furrow comes in as a stitch grows from four picture points long to six; at 1600 across
         * a stitch is 3.8 at the most. */
        finer: { on: true as boolean, cells: 250, tone: 0.4, furrow: 0.4 },
      },
      ball: 200,
      /** The hide, by rule. patch is its soft patches to the metre and how deep their tone is, grain the fine grain
       * to the metre and how deep, crease the folds to the metre across and along the chair's depth, how far
       * one tips the face (metres) and how much darker a fold lies. gleam: how much of a light the hide gives back,
       * how tight, and its share of the tree's (the rule knows the tree as one point; on the back's face, which
       * mirrors that point to the lens, the whole gleam was one pale wash). room: the sheen a low look takes of the
       * lamps' ceiling, the fire and the tree; tip: from which lift of the mirrored line and to which.
       * upright: an upright face's share of the creases and its mottle to the metre. lap: the share of the
       * window's gleam the hide keeps under the arms' tops, where the back and the arms shade it, up to which
       * height (just over the cushion's top, 0.46 m) and from which it keeps all (the arm's roll tops out at 0.62 m).
       * low: the share of its light the chair keeps by the floor, up to which height, and from which it keeps all.
       * The hide takes light and gives none: each share stands under its own source's level.
       * Read at the hero lens, 1600 wide, linear light, the level in four hand boxes (approved, the plain leather
       * before, now), lit: seat top 0.061, 0.039, 0.052; cushion front 0.033, 0.028, 0.030; front under the seat
       * 0.0105, 0.0256, 0.0129; far arm top 0.091, 0.031, 0.042. Lamps out: 0.029, 0.027, 0.024; 0.029, 0.014,
       * 0.0096; 0.0079, 0.0101, 0.0032; 0.023, 0.044, 0.047. Tree dark: 0.060, 0.028, 0.031; 0.017, 0.0135, 0.019;
       * 0.0085, 0.0138, 0.0094; 0.091, 0.021, 0.030.
       * Not reached: the approved's seat is near black with a broad bright shine (its 90th over its 10th 69, ours
       * 4.0; its brightest hundredth 0.36, ours 0.10); the far arm's top lit is half the approved's; with the
       * lamps out the front and the cushion's front are low and the far arm's top is warm and twice as bright
       * where the approved is dark with a blue shine, which is how the chair's box weighs the tree's and the
       * fire's light against the lamps' in the bake, not the hide. A dark oval shows where the near arm meets the
       * back's side in the close lens: the form's, not the hide's. */
      hide: {
        patch: [5, 0.25] as [number, number], grain: [160, 0.06] as [number, number],
        crease: [14, 3.5, 0.01, 0.22] as [number, number, number, number],
        gleam: [0.3, 10, 0.3] as [number, number, number],
        room: [0.72, 0.14, 0.24] as [number, number, number], tip: [0.1, 0.5] as [number, number],
        upright: [0.4, 7] as [number, number], lap: [0.15, 0.47, 0.58] as [number, number, number],
        /** The hide as a measured leather (Decision (665) point 6): Poly Haven's Brown Leather, in the place of
         * the rule's fine grain only. The soft patches (patch) and the long folds (crease) stay the rule's: they
         * are the chair's wear and form, and the material is 0.4 m of even hide. files: the size of the two files read
         * until the scene tells a level (1024 the full set, 512 the lighter one, 0 none: the rule as before);
         * from then on materialSets' for the level. across: the metres one repeat covers, as the collection gives
         * it. mean and rough: the material's own means, printed by the packing script. light: how much of its
         * light and dark the hide takes, hue: how much of its hue, relief: how much of its normal, shine: how
         * much a smoother place gleams more.
         * The fit, Dec 16, 2026, at the hero lens in four hand boxes, as approved, by rule, with the material
         * (measured): lit, seat top 0.0606, 0.0460, 0.0459; cushion front 0.0330, 0.0314, 0.0313; front under
         * the seat 0.0105, 0.0141, 0.0139; the far arm's brightest hundredth 0.281, 0.222, 0.222. Lamps out:
         * 0.0286, 0.0213, 0.0212; 0.0286, 0.0100, 0.0101; 0.0079, 0.0036, 0.0036; 0.237, 0.156, 0.159. The
         * chair's colour (surfaces.leather) and gleam were fitted again by two rules named before the drawing
         * (hue even over both states at the cushion front with its lit level held; the far arm's brightest
         * hundredth over both states): colour 0.0713 0.0441 0.0309 and gleam 0.42 brought the arm to 0.282 but
         * the lit cushion front to 0.0431 and the front under the seat to 0.0193, so the level was not held and
         * the eye read the chair brighter and more orange than the approved. Thrown back: the old colour and
         * gleam stand. About 0.85 of the chair's light is the broad gleam, so the colour has little hold, and
         * the gleam and the level cannot both be met by these two numbers. Not reached: the approved's worn
         * sheen on the seat (spread 69 beside 4.4), the cushion front with lamps out (a third of the approved:
         * the state's light, not the hide's). */
        map: { files: 1024 as 0 | 1024 | 512, across: 0.4, mean: [0.0839, 0.0276, 0.0058] as Rgb, rough: 0.6622, light: 1, hue: 1, relief: 1, shine: 1 },
      },
      low: [0.45, 0.1, 0.42] as [number, number, number],
      /** The chair's shade in the window's gleam on the boards: over how many metres of the way through the chair's
       * own box (from the foot to the arms' top) that gleam goes out, so the shade's edge is soft. The gleam is
       * by rule from the window as one point and had run under the chair with no shade, so the chair seemed to
       * float. At 0.25 the edge read as one straight cut from the near foot toward the rug. */
      shade: 0.6,
    },
    /** windowNearer: the whole window drawn nearer the tree along its wall, behind a word that is off: opening,
     * frame, sashes, bars, panes with their snow, the sill, the rod and both drapes. by: how far, metres. wideLeft,
     * overLeft: the drape between the tree and the window then hangs so far past the window's side and so far over
     * the glass (it covers the frame's upright, as the approved room's does). overRight: the drape past the window
     * then comes so far over the glass (the broader drape, curtain.broad, with this in place of its own over).
     * Why: at the hero lens, 1600 wide, the approved room's glass runs x 1218 to 1427 with the left drape on 1098 to
     * 1213 and the right from 1427 to the frame's edge; ours had the glass from 1267, 49 dots to the right. The
     * numbers are read off the panes' bars at that lens. The plan itself keeps the window of the rule. On since
     * Decision (813), taken on sheet 675: the room reads the second set of baked light, made of the room as drawn
     * with this word on (bake b24, livingLightNear.ts). Set off, the room is the rule's again over the first set. */
    windowNearer: { on: true as boolean, by: 0.21, wideLeft: 0.363, overLeft: 0.111, overRight: 0.225 },
    /** The wall under the window (Decision (813) point 6), with no new bake. A NAMED DEPARTURE from the bake, on the
     * plaster under the sill's board only, between the window's two sides.
     * dark, reach: the shade the sill's board throws on the plaster right under it: so much of the wall's whole
     * light is taken at the board's underside, and so far under it, metres, the wall stands whole again.
     * treeKeeps: the share of the tree's baked light the plaster under the sill keeps, down to the floor. The
     * sheet holds the tree's light there as on a bare wall beside the tree; the approved wall under its window is
     * lower and paler, most of all with the lamps out, where the tree is nearly all the light the wall has. One
     * number, solved once on the lamps out read of the box under the sill at the hero lens against S1-out
     * (0.182), not set by eye; the lit read is told as it lands. feather: over so far past each side of the
     * sill's board, metres, both fade out; the drapes hang over those ends.
     * MEASURED at the hero lens, the box under the sill, linear: lamps out 0.182 on the approved 0.182 (0.276
     * before), lit 0.223 on 0.222 (0.259 before). The first drawing at 0.66 read 0.167 with the lamps out; the
     * straight line between the two gave 0.71. NOT reached: the wall there stays warmer in hue than the
     * approved's, and the approved's second, deeper board under the sill is not built.
     * Both are constants of the walls' text (UNDER_SILL, UNDER_SHADE), no uniform. */
    underSill: { dark: 0.45, reach: 0.1, treeKeeps: 0.71, feather: 0.1 },
    /** The skirting board along the window's wall at the floor, as the approved room has it: one plain board in the
     * window frame's dark paint, so high and so far proud of the wall, metres. It runs from the bookcase's front
     * to the room's open front and stands behind the drapes. It is not in the bake. */
    skirting: { high: 0.15, proud: 0.02 },
    /** strandFollow: how far the room's share of the tree's light takes the lit strand's colour, behind a word that
     * is off (Decision (788), point 3: the film's light show on the fir, lamps out). follow: the power in place of
     * layers.tree.follow (0.3) while the word is on. Why 0.5: the least round power at which the plain wall beside
     * the tree reads bluer than grey under the Frost strand (blue over red above 1); at 0.3 the wall kept red over
     * blue at 1.31 under that strand, so a blue strand laid no blue. The caps stay as they were: no channel above
     * the strand's own strongest, and no strand lights the room more than warm white does. The level by the frame
     * (a fade, a twinkle, a chase) is not here: the room takes the strength it is handed, and the scene hands it. */
    strandFollow: { on: false as boolean, follow: 0.5 },
    /** A drape: how far it hangs past the window's side (wideLeft for the one between the tree and the window), and
     * how far it comes over the glass. */
    /** proud: from and to how far it stands off the wall; it stays under 0.043 m so the gifts keep their reach. */
    /** deep: how far the hang reaches off the wall, as the bake knows it: the bake shades the wall and the cloth's
     * own places as by slices this deep. The drawn cloth stands a share of it (folds.stand, about 0.09 m at the
     * most), so the bake shades the wall as by a cloth 0.2 m deep where the drawn one is about 0.09: named, not
     * mended, to be made one at the next bake. fold: how wide one fold is, in the mean; keep: the reach round
     * the trunk the cloth stays out of (the gifts' 0.966 m and a little more), which thins the folds near the
     * tree. */
    /** folds: how the cloth is laid, by rule from each fold's own number and no chance. stand: the share of the
     * hang's depth the deepest fold stands off the wall. unlike: how far a fold's width leaves the mean, either
     * way. shallow and few: the shallowest fold is so much less deep than the deepest, and most folds stay deep
     * (few is the power on the fold's own number), so two ridges with a near flat fold between read as one
     * broad mass. lean: how far a fold's ridge stands off its middle, either way. toLight: how far the top of
     * the fold's shade stands toward the tree, of a fold's width: the flank that looks at the tree holds its
     * light over the ridge and the flank turned away loses it slowly. wander: each fold has a width, depth and
     * lean at the foot and others at the head; at 1 it goes the whole way from the one to the other, at 0 it
     * runs straight. round, pinch, gather: the fold's own wave is a plain one at the foot (round) and narrower
     * at the rings (pinch), from this share of the height up (gather). steps, rows: the mesh, so many columns a
     * fold and so many rows a drape.
     * Three drawings, the third kept; one set for both drapes, no weave, no bake. At the hero lens, 1600 wide,
     * linear light, approved then before then now. Left drape lit: mean 0.182, 0.185, 0.186; darkest tenth
     * 0.039, 0.097, 0.043; columns least over most 0.16, 0.33, 0.17. Right drape lit: mean 0.115, 0.113, 0.121;
     * darkest tenth 0.016, 0.066, 0.027; lightest tenth 0.235, 0.191, 0.245; columns 0.08, 0.29, 0.11. Left mean
     * with the lamps out 0.161, 0.156, 0.162; with the tree dark 0.135, 0.129, 0.127.
     * Not reached, each standing failed at the question it went to (pipeline/rooms/drape-light.md): the left
     * drape's lightest tenth 0.312 on a bar of over 0.32 (approved 0.359; the lamps' light on the cloth); the
     * grain 0.115 on a bar of over 0.14 (approved 0.189; the thread and the pleats); top over foot 1.22 on a bar
     * of under 0.80 (approved 0.47; the lamps' light on the cloth). No thread, no pleats under the rings, and
     * the approved's deeper gathers in the upper third are not drawn. */
    /** folds.head: the head by the approved room's form, three drawings, the third kept (Decision (162)). on: the
     * switch; off is the cloth and the rings of 1679afe to the last corner, and round, pinch and gather speak
     * only then. No ring is drawn: no approved picture shows one. The cloth sits on the rod and hides it. over:
     * how far the cloth's level top edge stands over the rod's middle, metres (read: a rod and a half); the rod
     * comes down by it, the cloth's top and foot stay where they were. rod: how far the rod's middle lies off
     * the wall with the head on. It lies against the wall because the cloth must hide it inside the depth the
     * bake knows, which by the tree is 0.0335 m; the rod's ball ends sink 0.010 m into the wall, under 3 pixels
     * at the hero lens, at the ball's back. To be made one with the bake at the next bake. clear: the cloth
     * before the rod's front, metres. band: the flat band along the head, metres high (read 0.085 to 0.10 off
     * the approved). flat: the share of its fold's standing and depth the cloth keeps in the band. A constant
     * by hand, fitted to no bar: the band reads flat with small pinches and no picture gives the depth. from:
     * the share of the height from which the pleats begin, read off the approved's bands; they end a band's
     * height under the band. crease: the power on the way down into the crease between two faces at the pleats'
     * top, the same on the form and on what the shade is told. Read and not chosen: under the approved's band
     * the dark takes 0.41 of the width, and by the standing shade 2 gives 0.41 where the plain wave gives 0.56.
     * The pleats keep the folds' own depth, one pleat a fold.
     * panel: the flat panel at the window's end, with its own switch. wide: the share of each drape's width
     * that hangs flat from the rod with no crease, the left drape's first (the right has none). A fold whose
     * middle at the head lies in that share dies out upward from where the pleats begin; the first of them
     * keeps its inner crease, so the last pleat's fold bounds the panel. On the left two folds die, five
     * creases stay and the flat is 0.26 of the width. Kept on: the pale stripe's level lit went from 0.230 to
     * 0.251 (approved 0.283).
     * At the hero lens, 1600 wide, picture numbers, approved then 1679afe then now. Left lit: mean 0.182,
     * 0.186, 0.207; first band 0.079, 0.200, 0.301; top over foot 0.46, 1.22, 1.65. Right lit: mean 0.115,
     * 0.121, 0.145; first band 0.085, 0.123, 0.257. The form is the approved's and its light is not: the
     * approved's head is its darkest part and ours the lightest. Every bar that failed by it stands failed in
     * pipeline/rooms/drape-light.md beside the question it went to, the tree's light by height. No number of
     * the shade was moved to darken the head. */
    /** folds.head.pleats (Decisions (1022) point 3, (1039) point 2, (1043), (1051), (1062) and (1065)), behind
     * two words: the head gathered in pleats from its top edge, as the approved room's. THE PAIR DRAWS AS
     * PUSHED on this branch (on true, both true); with both false the left drape alone is pleated, as ruled on
     * from the third drawing, and the cloth is that head's to the last number; with on false no row moves. With the head as it stood the band lay flat
     * with five creases on the left drape and the top edge was level; the approved's edge rises and falls 4.4
     * pixels at its own size (about 7 to 8 mm) over about 10 to 11 pleats. on: the switch. pitch: a pleat is so
     * broad, metres, the same on both drapes; each drape takes the whole number of pleats nearest to it. dip:
     * how far the top edge falls in a crease under a pleat's top, metres (the tops stay where the cloth's top
     * stood; the rod's top lies 0.035 m under it; 0.0085 read 10.8 mm at the hero lens by the band's scale, over
     * the lead's bar of 6 to 10, since a pleat's standing off the wall shows in the edge too; 0.0055 is the
     * third drawing's). deep: the share of a fold's shade a pleat's crease takes. deepPast: the same on the
     * drape past the window, lighter: that drape's shade goes out of its valley between two fixed shares
     * (cloth.second.crease), a dark band with a flat bottom and steep sides, and a pleat there rises out of its
     * crease inside one column, so at 0.8 its creases read as hard dark slits at the hero lens (drawings 1 and
     * 2). both: pleats on both drapes; set false the left drape alone is pleated and the drape past the window
     * keeps its head as it stood, corner for corner. It stood false first: laid at the left's pitch across
     * its folds, at 0.35 the slits were gone, but each crease there still ended below in a soft slanted tip and
     * the head read as a notched edge, so the lead ruled the right drape's pleats off. It stands true now with
     * the drape past the window laid as the left's pair by four numbers of its own. toFold: each of its broad
     * folds parts into so many pleats toward the head on the fold's own columns, so no column is laid anew, a
     * crease stands on every boundary of two folds and runs on into the fold's own crease, and the pleats are
     * as broad as the fold gives (0.044 to 0.067 m, 1.19 of the left's pitch in the mean; the approved's are
     * broader there too). creasePast: the power on what the shade is told there (the form and the edge's fall
     * keep crease, so the top edge falls alike on both); at 3 that shade's steep step left a crease one column
     * wide whose floor over its face read 0.66 against the left's 0.23, at 1.5 with deepPast 0.7 it reads 0.32
     * at 12 to 18 mm wide against the left's 16. tail: under the band the creases inside a fold do not stop on
     * one row: they keep their column and their width and lose their depth evenly down to the row at 0.875 of
     * the drape's height, and this is what the crease's own corner says on that row, where the crease is gone
     * (what is left of the dark there is at most a tenth of the crease's own at the band's foot). No corner
     * under that row moves, and none on the left drape.
     * crease: the power that narrows the crease between two pleats, on the form, on what the shade is told and
     * on the edge's fall (level tops and a notch at each crease; 2, the head's own, read as a round and even
     * corrugation in the first drawing). In the band each pleat takes a whole number of the cloth's own columns,
     * a crease on a column, and both of the band's rows carry the pleats, so the first row under the edge is
     * creased and no part lies flat; the panel's flat share ends where the band begins. A pleat stands off the wall by the band's own share (flat) of the standing the place has,
     * so the cloth stays inside the depth the bake knows. No column, no triangle, no draw call and no line of
     * the shader's text more: the form and what the shade is told, as the folds have them. */
    /** thread: the linen's thread, drawn, not kept on. on: the switch. mark: a mark across the cloth is so
     * high and so long, and a mark down it as wide and so long, metres. strength: how far a mark goes either
     * way, of the cloth's own tone; it hangs on no light. 0.14 is the strength at which the thread's own
     * measure (0.4287 of it) is level with the approved's at its own size, 0.060. At the hero lens, 1600 wide,
     * a 3 mm mark is under a pixel and the fade takes over half of it: the grain on the left's clear cloth, lit,
     * reads 0.033 (approved 0.046, without thread 0.020; the band was 0.034 to 0.058). Why off: with the lens
     * moved a quarter pixel a frame the marks slide with the cloth at 4 samples and come and go in place at 1
     * sample, which is what the live page draws while a view moves (pipeline/rooms/drape-light.md). */
    /** threadNear (Decisions (951) point 7, (964) point 3, (966) point 3 and (968) point 4), on by its word: the linen's thread for a
     * near lens only. on: the switch. mark: a thread is so broad, and its thick places so long across the cloth
     * and so long down it, metres. The thread is even, a crown and a gap that repeat: at the nearest frame 1.4 mm
     * stands about 3 pixels of a 4K window, where the approved's thread repeats every 2.8 to 3.6 pixels at its
     * own size. strength: how far a thread goes either way, of the cloth's own tone; it hangs on no light.
     * slub: how far one thread's weight rises and falls along its length, of that weight; an unevenness of
     * the thread and no tone of its own. wander: a thread does not lie ruled: its place moves by so much of a
     * thread either way, alike over so many threads beside it, along its length over so far across the cloth
     * and so far down it (metres; the old thread's two lengths); so threads stand a little closer here and
     * wider there, at most 55 parts in 100, and lean a little. tone: each thread's own tone, so much of the
     * thread's weight either way, changing along it at the slub's lengths; it lies on the crown and is nothing
     * in the gap. down: the weight of the threads down the cloth against those across (0.8: the nearest frame looks up the
     * cloth, where the threads across fade first; so weighed, down stands over across there as in the approved). Wander and tone are by
     * the cloth's place alone, nothing by the screen or by time. The fade: a thread is whole where it stands 3 pixels broad on the
     * screen and gone where it stands 2 pixels or less, so no lens far off can shimmer: at the hero lens 1600
     * across a pixel covers about 4 mm of the cloth and at a 4K first view 1.0 mm or more, and the thread is
     * gone at both; at the nearest frame a pixel covers about 0.45 mm. Drawn at High only; a constant of the
     * text and no uniform. The old thread (thread, above) is not touched and stays off. */
    /** hem (Decisions (966) point 7, (968) point 6 and (972) point 5), on by its word: the drapes' foot is sewn and no bare
     * cut. on: the switch. high: the hem's top stands so far over the drape's foot, metres (the approved room: 32
     * pixels of a drape 1157 tall, by our drape 0.068 m). ridge: where the cloth turned up behind ends the face
     * swells over it and takes a little more light: a line that rises over so far above the hem's top and falls
     * away over so far under it, metres. strength: how far the line goes over the cloth's own tone. stitch: one
     * row of stitches under the hem's top, seen near only: a stitch so long with as long a gap, the row so far
     * under the top, so tall, and each a dint so deep, of the cloth's tone. All of it by the cloth's own height
     * and its place along the wall, nothing by the screen or by time. Where the line is narrower than a step
     * and a half of the screen it is drawn so broad and as much weaker, so it adds the same light at every
     * lens and does not flicker; a stitch is whole where it stands 3 steps of the screen long and gone at 2 or
     * less. Drawn at High only; constants of the text and no uniform. */
    /** rod: how thick the rod is and how far off the wall; rings: how many on each drape, and a ring's size. */
    /** iron (Decisions (933) point 6, (938) points 6 to 8 and (948) points 4 to 6), on by its word: at the nearest view by
     * the star the rod and its ends were one black shape, since they wore the room's paint, whose shine is a
     * seventh of an iron's, and each end was a box. on: the rod, its ends and its clips are iron. gleam, power:
     * how strong the room's lights gleam on the iron and how tight, in place of the paint's (surfaces.paintShine);
     * the colour is the paint's own. ball: the radius of the round ball at each end, in place of the box. plate:
     * the radius and the thickness of the round plate on the wall inboard of each ball. collar: how far the
     * collar round the rod stands over the rod and how long it is along it; the rod stands a millimetre off the
     * wall, so the collar sits in its plate and no stem is seen. inboard: how far the clip stands inboard of
     * its ball's middle; at its one mend of form the plate is no broader than the collar and the clip stands
     * where the drape's head meets it, so that the ball stands free. The gleam is drawn at High and Medium; Low keeps the paint's. The ball and the clips
     * are in the rod's one mesh at every level. Off by its word the rod is as it stood, corner for corner. No
     * uniform, no bake, no draw call. */
    /** cloth: the cloth's own rule on top of the fire's and the tree's baked light on the drapes' own places: away,
     * the share a flank turned from the light keeps (one turned to it keeps all); valley, ridge, curve: the
     * fold's shade under any light, by what the mesh says of each place: the deepest fold's valley keeps valley
     * of its light, the top of the shade takes ridge, and curve bends the way between (over 1 the dark is the
     * broader part); near, the window's light by the window: the share the cloth
     * takes of what the bake holds on the drape's flank at the window's edge, and the reach along the wall from
     * that edge, metres, past which it takes none. direct: the share the cloth keeps of the tree's light straight
     * from the bake. rest: the cloth's rest light, the tree's light come round the room (layers.tree.bounce) so
     * many times over, even on the whole drape; the drape past the window takes of it what the bake says comes
     * round to its face against the first's (livingLight.ts, LIVING_TREE_ROUND; no number of it here). The three fitted on both states at once, lit and lamps out, on the
     * left drape's thirds at the hero lens, 1600 wide, from the far edge to the window, light and blue share. The
     * approved: lit 0.135 0.163, 0.138 0.216, 0.272 0.326; lamps out 0.115 0.151, 0.117 0.212, 0.236 0.336. Before
     * (near 0.23, the whole direct light, no rest light): lit 0.182 0.171, 0.115 0.208, 0.207 0.314; lamps out
     * 0.185 0.165, 0.063 0.199, 0.115 0.360. Now: lit 0.176 0.172, 0.144 0.212, 0.272 0.325; lamps out 0.138
     * 0.166, 0.112 0.204, 0.232 0.335. Not reached: the far third, over in both states; lit it is the lamps'
     * light there, which these numbers do not touch. The fire's light come round the room was tried in the rest
     * light and left out: it gave the same in both states and turned the cloth by the window red. tone: one
     * factor on each drape's light, the first drape's and the second's, the same in the three states. It stands
     * beside the head's share and the first drape's rest light by height (living.ts; neither has a number here:
     * the head's share is each row's mean of the fold's shade set to the body's, read off the cloth's own form,
     * and the rest light by height is the bake's tree sheet read down the drape's face). Those two take light
     * from the cloth, and the tone sets each drape's lit mean at the hero lens back on the approved's: first
     * 0.1667 to 0.1819 against 0.1817, second 0.1256 to 0.1153 against 0.1153.
     * second: the drape past the window alone (Decision (813) point 7), read off the approved room and not off the
     * bake, which lays the lamps' light and the rest evenly across that cloth. crease: the fold's shade there is
     * dark whole up to the first share of the way out of the valley and light whole from the second, a dark band
     * with a flat bottom between flat faces; the first drape keeps curve. lamps: the share of the lamps' baked
     * light the cloth takes at its end over the glass and at its far end. far: the share of all its other light
     * it keeps at the far end, whole at the end over the glass. With them the second tone went from 0.94 to 0.9.
     * At the hero lens, 1600 wide, linear, the approved first: the drape's box lit 0.115 and 0.115 (0.140
     * before), lamps out 0.041 and 0.039 (0.055 before); the fold at the glass lit 0.224 and 0.211 (0.295
     * before). Not reached: the third by the glass lit, 0.106 against 0.083. */
    /** broad: the drape past the window hung broader over the glass, behind a word that is off; the opening in the
     * wall and the panes are not touched. over: how far that drape then comes over the glass, metres (in place of
     * the plain over, which the drape between the tree and the window keeps). clear: how far off the wall its cloth
     * then lies at the least, so it hangs before the sill's board (0.05 m into the room) and not through it; its
     * ridges stand where they stood. Why: at the hero lens, 1600 wide, lamps out, the approved room's drape there
     * takes 173 dots from the glass to the frame's edge (0.108 of the width, from x 1427) and ours took 42 (0.026,
     * the glass running to x 1553). 0.435 m sets the cloth's free edge on x 1427 by the panes' bars read at that
     * lens. A private drawing first (Decision (779)): the bake knows the narrow drape, so the broader cloth reads
     * the baked light of the narrow one's face and edge, and the window's light on the boards and the wall is
     * still baked through the glass the cloth now covers. On since Decision (813). With windowNearer on, the drape
     * is drawn broad by that word and comes over the glass by its overRight, and the second bake (b24) is of that
     * very room; this word then changes nothing. With windowNearer off this word alone draws the broader drape
     * over the first bake, as the private drawing did.
     * fold, crease: that drape's own folds (Decision (783) 8). fold: how wide one is, metres, in place of the plain
     * fold: the approved room's drape there shows 4 broad masses parted by 3 deep creases in its 173 dots at the
     * hero lens (creases at x 1489, 1521, 1545), where ours showed 6 narrow ridges; 0.113 m gives 5 folds to the
     * drape and a little over 4 inside the frame. crease: the power that narrows the crease between two faces all
     * the way down, the same that the head's pleats have under the band (head.crease); 1 is the plain wave. */
    curtain: { broad: { on: true as boolean, over: 0.435, clear: 0.056, fold: 0.113, crease: 2 }, wide: 0.34, wideLeft: 0.46, over: 0.04, proud: [0.015, 0.04] as [number, number], deep: 0.2, fold: 0.085, folds: { stand: 0.5, unlike: 0.6, shallow: 0.7, few: 2.5, lean: 0.12, toLight: 0.2, wander: 0.6, round: 1, pinch: 2, gather: 0.5, steps: 10, rows: 8, head: { on: true as boolean, band: 0.09, flat: 0.2, from: 0.7, crease: 2, over: 0.042, rod: 0.015, clear: 0.002, panel: { on: true as boolean, wide: [0.3, 0] as [number, number] }, pleats: { on: true as boolean, both: true as boolean, pitch: 0.047, dip: 0.0055, deep: 0.8, deepPast: 0.7, crease: 3, toFold: 2, creasePast: 1.5, tail: 0.27 } } }, keep: 0.98, rod: [0.014, 0.1] as [number, number], iron: { on: true as boolean, gleam: 0.1, power: 36, ball: 0.024, plate: [0.018, 0.005] as [number, number], collar: [0.004, 0.012] as [number, number], inboard: 0.072 }, cloth: { away: 0.45, valley: 0.04, ridge: 1.25, curve: 1.3, near: [0.32, 0.25] as [number, number], direct: 0.15, rest: 28, tone: [1.07, 0.9] as [number, number], second: { crease: [0.15, 0.5] as [number, number], lamps: [0.5, 1.1] as [number, number], far: 0.3 } }, thread: { on: false as boolean, mark: [0.003, 0.014, 0.05] as [number, number, number], strength: 0.14 }, threadNear: { on: true as boolean, mark: [0.0014, 0.0056, 0.02] as [number, number, number], strength: 0.16, slub: 0.35, wander: [1.1, 6, 0.014, 0.05] as [number, number, number, number], tone: 0.6, down: 0.8 }, hem: { on: true as boolean, high: 0.068, ridge: [0.0015, 0.006] as [number, number], strength: 0.2, stitch: [0.003, 0.004, 0.0012, 0.15] as [number, number, number, number] }, rings: 7, ring: 0.026 },
    /** The baked light sheets: how strongly each layer's sheet is read, and how much a stone's own lean changes
     * what it takes of the fire and the tree (0 is the flat face's light, 1 the full lean). */
    baked: {
      /** The side of the light sheets read at low, in pixels: 512 reads the smaller copy of the set in hand
       * (pack_light.py with twice the shrink: the same bake, the same layout, a quarter of the memory), 0 reads the
       * full sheets at every level. High and medium, and so the film, read the full sheets always. Decision (826). */
      sheetAtLow: 512 as 0 | 512,
      /** The tree's light in the bake: so many small lights spread evenly over the cone's skin from this height to
       * that, so far off the skin (metres), sharing this power between them. The cone itself shades the far side. */
      treeLights: { count: 160, low: 0.3, high: 2.15, out: 0.04, watts: 60 },
      /** The fire's light in the bake: a glowing box that stands where the drawn flame's white body stands, by
       * shares of the plan's firebox, so the drawn fire and its light agree and a move of the plan carries both.
       * across: its middle across the mouth (0 the left side, 1 the right); wide: its width as a share of the
       * mouth's; foot and top: over the hearth stone as shares of the mouth's height; from and to: before the
       * firebox's back as shares of its depth. Its strength is not set here: the bake works it out so that the whole
       * light of the box stays what the fixed box of the bakes before gave (pipeline/rooms/bake_room.py), and a
       * change of these shares moves where the fire's light falls and not how much of it there is. */
      /** Since the fire stands toward the near cheek (plan change E, fireOffMiddle moves this box too) the box's
       * near side is held 0.02 m clear of the splayed cheek's face at its back corner, the rule the iron and the
       * logs stand by: it came in 0.054 m and its far side stayed, so nothing that glows is buried in the brick
       * and the whole light is held. */
      fire: { across: 0.4995, wide: 0.421, foot: 0.11, top: 0.62, from: 0.575, to: 1.025 },
      /** The lamps are baked apart, each at its whole light, and packed into the lamps' sheet by these shares, in
       * the lamps' order: a share is weighed on the table without a new bake. The lamp near the right wall stands
       * 0.6 m from it and burnt out the plaster and the drape beside it; it is weakened here and stays where it is
       * in the room. */
      lampShare: [1, 0.1] as readonly number[],
      /** The half of the room the lens stands in, which is never drawn. In the bake only it is closed: plain walls,
       * floor and ceiling in the room's own colours, so far past the open front (metres), so that the light a
       * real room sends back from there is not lost. It may hold one soft warm lamp of its own, baked apart and
       * packed into the lamps' sheet by its share; 0 leaves it out. */
      unseen: { depth: 4.5, lamp: { at: [2.75, 1.6, 8.1] as [number, number, number], colour: [1, 0.8, 0.57] as Rgb }, share: 0 },
      /** How much of each baked layer the room takes, the same in all three approved states (lit, lights out,
       * bare) but for the tree's layer, which stands at this gain in a room with the lights out. */
      gain: { fire: 1.1, tree: 1.6, lamps: 0.22, window: 1.2 },
      /** Beside lamps that are on the tree's layer weighs less: tree, the share of its gain it keeps with the
       * lamps at the setting lampsAt (a share of the slider: 0.62 is Evening, where the approved pictures with
       * the lamps on stand) or above; from there down to lamps out it runs straight up to the whole gain. */
      beside: { tree: 0.35, lampsAt: 0.62 },
      /** Beside lamps that are on, three places keep less still of the tree's light: of the share above, the
       * ceiling, the stone of the chimney (its breast and cheeks) and the drapes keep these shares of its
       * baked light at the setting lampsAt or above. Each runs straight up to 1 with the lamps
       * out, on the line the share above runs on, so a room with the lamps out does not move by them, and a bare
       * tree's room does not either. Set on the lit room at Evening beside S1e, where the stone shows none of
       * the tree's light and the ceiling less than the bake gives. A NAMED DEPARTURE from the bake, as the share
       * above is: lamps do not take light away, an eye set for a lit room sees less of it.
       * slabFace: the hearth stone's front and its ends keep this share of the tree's baked light beside lamps,
       * on the same line to 1 with the lamps out. It stands ABOVE 1, a NAMED DEPARTURE of its own: the face keeps
       * 1.2 times the room's share. Set by the measure at the right end: the approved pictures with the tree lit
       * and dark (S1e, S1-bare) differ there by 0.0235 of linear light, ours by 0.0227 at 1.2. It is one number
       * for the whole face: the sheet's light for the top, turned to the face, gives the middle 0.0204 and the
       * left end 0.0096 of the tree where the approved pair shows next to none, and that stays open.
       * stone, MEASURED AGAIN with stoneLamps below on the nine boxes over the mantel: the whole of the tree's
       * light there (a share of 1) adds 0.015 to 0.024 to each box, where the approved pair is 0.002 to 0.006
       * darker with the tree lit than with it dark. With both numbers free the squares of the two states fall
       * by one part in forty at a share of 0.26, which is no finding. It stays 0 and stays a departure.
       * boards: the floor's boards keep 2.5 times the room's share of the tree's baked light beside lamps, so the
       * tree's light lies broad on the floor of the lit room as S1e shows it; with the lamps out they keep the
       * whole, as every place does. A named departure from the bake. Known and taken: the floor's front left then
       * stands at 1.55 of the approved. */
      besidePlaces: { ceiling: 0.75, stone: 0, cloth: 0.85, slabFace: 1.2, boards: 2.5 },
      /** What the chimney's stone and its mortar keep of the lamps: the share of the lamps' whole light on them,
       * the sheet's and the fill by rule alike (the breast and the cheeks, the pieces that keep
       * besidePlaces.stone of the tree's; no other place). One rule for one light, one number at every setting
       * of the lamps, with the tree lit or dark, through every lens; with the lamps out there is none of that
       * light, so it does nothing. A NAMED DEPARTURE from the bake: the bake's lamps light the breast evenly
       * where the approved lit room's breast is carried by the mantel's candles and falls away above them. The
       * fill is the STOPGAP the shader names, the lamps' light come back off the ceiling and the walls made by
       * rule: the day that light is baked, and when the lamps' layer is next baked with the lamps' shades in
       * it, this share is measured again toward 1. Set at the corner lens at Evening by strips 40 pixels high
       * over the left candle pair, from the flames up, the sixth to the tenth in the mean: the approved picture
       * 0.048; ours with the share on the sheet alone 0.096 at 1, 0.070 at 0.5 and 0.047 at 0, of which the fill
       * is 0.033, the candles' tail 0.009, and fire, tree and window 0.005. It stood at 0.5 on that mark.
       * MEASURED AGAIN on nine boxes at the same lens: strips 40 pixels high (of 893), the fourth to the sixth
       * over the mantel's top, over the left pair, over the right pair and between them, in the two states with
       * the lamps on. At 0.5 the breast stood at 0.60 of the approved with the tree dark and 0.66 with it lit,
       * and between the pairs, the candles cut, it was darker with the lamps on than with them out. The squares
       * of the nine boxes are least at 0.87 with the tree dark and at 0.80 with it lit, at 0.83 for both: the
       * boxes then stand at 0.93 and 1.01 of the approved in the mean. The tree's share on the stone
       * (besidePlaces.stone) was measured with it and stays 0: any share of it raises the squares of the two
       * states together by more than it takes off, and the approved pair itself is a little darker on the
       * breast with the tree lit than with it dark. STILL A NAMED DEPARTURE, and what it leaves: the lamps'
       * sheet lies heavier on the left of the breast than on the right (over the left pair 1.2 to 1.3 of
       * the approved, over the right pair 0.66 to 0.71), which one share cannot cure, and the old mark over
       * the left pair reads 0.064 where the approved reads 0.048.
       * A FAULT IN THAT MEASURE, found later and not measured out: the right box of the nine ran past the
       * breast's right edge onto the dark shelves. The numbers above that rest on the nine boxes (0.87, 0.80
       * and 0.83; 0.93 and 1.01; 0.66 to 0.71) carry the fault, and the squares were not taken again. With
       * the right box cut to the stone (15 pixels off its 90 on ours, 20 off its 70 on the approved, of
       * 1600) the fourth to the sixth strip stood, on the room as it was before this note: over the right
       * pair at 0.57, 0.66 and 0.62 of the approved with the tree lit and at 0.52, 0.62 and 0.58 with it
       * dark; over the left pair at 1.05, 1.28 and 1.22 and at 0.96, 1.19 and 1.12. Cut one at a time on
       * the same boxes with the tree lit, each of the three lights gives the right less than the left: the
       * lamps' sheet 0.71, 0.60 and 0.68 of the left's; the fill 0.90, 0.77 and 0.82, and the fill is one
       * amount on both, so that is the stones' own tones; the candles 0.53, 0.43 and 0.44, the same strip
       * lying 0.08 to 0.12 m higher over the right pair through this lens. The share stays 0.83. */
      stoneLamps: 0.83,
      /** The bounced light a steep side of the chimney's stones takes. On the baked pieces the sheets stand in the
       * place of the light by rule, and they hold the light of the wall's flat face: a stone's side turned from
       * the fire and the tree takes 0 of both by its turn, so with the lamps out the joints stood black where the
       * approved room's stay seen. The side takes the room's bounced light (layers.fire.bounce,
       * layers.window.bounce and layers.tree.bounce, as plain things take them) by how far it is turned from its
       * wall's face, times this number. A NAMED DEPARTURE in its size: those three were sized for the light by
       * rule on plain things, not for the sheets, and a side needs 8 times them to stand as the approved room's.
       * Read by the breast's and the cheeks' stones' turned faces alone; a front and the mortar take none.
       * Measured at the corner lens across three joints, the darkest of each joint over the fronts beside it,
       * lamps out: the approved room 0.11, 0.06, 0.07; ours 0.01, 0.01, 0.00 at 0 and 0.10, 0.06, 0.04 at 8. */
      sideBounce: 8,
      /** The bounced light of the tree's and the window's layers, weighed apart from the light that comes straight
       * from the source: the pack takes straight plus this many times bounced, and the things lit by rule take
       * the same on their bounced part. 1 and 1 are the bake as it is, and that is where they stand. Any other
       * number is a NAMED DEPARTURE from the bake's physics (more bounce than the plan's colours give), and needs
       * the two masters baked apart (layers tree-direct, window-direct). It was tried to lift the far side of the
       * room with the lamps out and stopped: no pair lifts the right drape and the rug to within a quarter of the
       * approved before the wall beside the tree and the left drape move by more than a tenth
       * (pipeline/rooms/drape-light.md, "The bounce weighed apart"). */
      bounce: { tree: 1, window: 1 },
      /** A NAMED DEPARTURE from the bake's physics: the strand weighs more toward the room than toward the walls.
       * The tree's lights are weighed by where they sit. The room's part is the lights low on the tree that look
       * into the room: round the bearing "toward" (degrees round the trunk: 0 looks at the open front, -90 at the
       * left wall), whole within spread[0] degrees of it and none past spread[1], whole below below[0] metres and
       * none above below[1]. It is baked again by itself (layer tree-room) and weighs "room"; all the other
       * lights weigh "walls". 1 and 1 are the bake as it is. With the lamps out the approved room has the tree's
       * light on the rug, the armchair and the floor, where an even strand fitted on the wall behind it left
       * them dark. Fitted with the lamps out on the nine patches (pipeline/rooms/drape-light.md, "The tree's
       * lights weighed by where they sit"): the pair that keeps the seven near patches inside a tenth and
       * brings the rug nearest. It does not bring the rug or the right drape all the way. */
      treeSides: { toward: -45, spread: [22.5, 45] as readonly number[], below: [0.63, 0.9] as readonly number[], walls: 0.9, room: 3.7 },
      /** STOPGAP, not the lamps' light done: a light made by rule that stands in every state with the lamps on,
       * the tree dark or lit, until a bake holds the light it stands for, and is struck then. A lamp baked
       * throwing at the unseen ceiling was tried (bake b12) and could not lift the ceiling; it is not to be baked.
       * The lamps' light come back off the ceiling and the walls, which the bake's lamps (they
       * throw downward) do not hold: on what looks down (the ceiling, at the back wall, the share of it left toward the front of the room and how far from the back wall that is reached, metres), on what
       * stands upright, on what looks up, and its colour.
       * It stays whole with the tree lit, as the lamps' own layer does. The upright term stood at 0.5 and came to
       * 0.4: at 0.5 the wall beside the breast and the high right wall stood about a fifth over the approved at
       * the hero lens, at 0.4 within 3 percent. What it costs is not the fill's to cure: the breast and the low
       * right wall fall with it, and those are the fire's and the window's light to give.
       * overMantel: on the chimney's stone over the mantel's top only. ceiling: the upright term's part in
       * height falls straight from what it is at the mantel's top (0.81) to this at the ceiling, where in the
       * room it rises to 1. across: on the breast's front that is taken times this at the breast's left edge and
       * this at its right, straight between. The pair is solved, not set by eye: least squares on strips 4 to 7 of
       * both sides over the mantel at the corner lens against S1e, in the scene's own light, with the fall in
       * (0.717 and 2.068). Lit, the left's four strips came from 1.05 to 1.28 of the approved to 0.97 to 1.14 and
       * the right's strips 4 to 6 from 0.57 to 0.66 to 0.65 to 0.75. ITS FAULTS, kept and named: the right's
       * strips 4 to 6 stay short, the right's strip 7 under the ceiling stays over (1.45 to 1.49), and at the hero
       * the breast's upper right reads brighter than its upper left. The right's shape in height is not the
       * fill's to fit further: it waits for the candles' light on the stone and a shade under the ceiling. */
      fillDark: { down: 1.1, front: 0.15, frontAt: 3.2, upright: 0.4, up: 0, tint: [1, 0.76, 0.66] as Rgb, overMantel: { ceiling: 0.5, across: [0.72, 2.07] as [number, number] } },
      /** The same STOPGAP on the plaster of the walls, and struck with it. upright: its level there. foot: its
       * term in height at the floor, running straight to 1 at the ceiling. corner: the share it takes of the
       * room's own corner shade (corner.dark and corner.reach below), counted toward the ceiling and the upright
       * corners and not toward the floor: the approved's walls are not dark at their foot. */
      fillOnPlaster: { upright: 0.65, foot: 0.34, corner: 0.4 },
      /** The plaster walls' fall toward the ceiling (Decisions (265) point 4, (278) point 3 and (283)): their whole
       * light at the ceiling, as a share of what the rest gives (ceiling), and how far under the ceiling the whole
       * stands again, metres, even between (reach). It lies over the corner shade the fill takes. The pair follows
       * the lamps: out with the lamps out, evening at the evening setting and above, each number on the straight
       * line between by the lamps' level (lampsOn). Why two: with the lamps out there is no fill for the corner
       * shade to ease, so the deeper fall works alone there and goes the wrong way.
       * MEASURED at the hero lens. Lit, with fillOnPlaster.corner at 0.4: right of the tree's top the plaster
       * right under the ceiling over the plaster 110 to 140 px under it reads 0.564 (approved 0.60); one box on
       * the wall by the left drape, the red of 255 by thirds from the top, 164.6 174.6 184.1 (approved 167 178
       * 192), its coarse 7.1 and its mean 174.5 141.6 111.3. With the lamps out, the head's pair: the same read
       * 0.425 (approved 0.529), the box's mean 152.4 120.5 85.6 (approved 163.4 126.4 93.7). The far half past
       * the open front takes the same share, so no step is added under the ceiling where the baked room ends. */
      wallFall: { evening: { ceiling: 0.66, reach: 0.75 }, out: { ceiling: 0.79, reach: 0.6 } },
      /** The ceiling's share of two layers. The tree's light on it: so much of it, and spread about this level of
       * the sheet (0 to 1, as stored and squared) by this power, so that under 1 the spot right above the tree's top
       * is less and wider. Of the window's light it keeps this share. */
      ceiling: { tree: 1, pivot: 0.31, power: 0.25, window: 0.3 },
      /** The lamps' baked light on the ceiling (Decisions (466) and (468)). Right over the first lamp, which
       * stands 0.5 m under it, the sheet holds a pool that reaches the sheet's own most (1 at 2.34 m from the left
       * wall and 3.82 m from the back wall), and the picture stood there at the top of what it holds: from a
       * phone with its sheet down, at a tilt of 9 and more, a white band right across the ceiling. knee: the
       * level of the sheet (0 to 1, as stored and squared, by the strongest colour) up to which the light is left
       * as the bake has it, to the last bit. over: how far over the knee it can rise at the most; it climbs
       * toward that ever more slowly and never passes it, and at the knee its slope is the one under it, so no
       * ring stands there. The ceiling of the first views holds 0.019 at the most (the phone) and lies under
       * the knee. A NAMED DEPARTURE from the bake, on the ceiling only; a new bake with the lamp's own shade
       * would strike it. */
      ceilingLamps: { knee: 0.03, over: 0.08 },
      /** How much a stone's own lean changes the fire's and the tree's light on it. */
      rake: 1,
      /** The fire's baked light on the chimney's stone where the fire's place lies in the face's plane or behind
       * it, which is the whole of the breast's front and of the cheeks. No line runs from such a face to the
       * fire: what the sheet holds of the fire there came round by the hearth stone and the room. The lean to
       * the fire (rake) read it as straight light and took it away, from a flat front too: by its floor a flat
       * front under the mantel kept 0 to 0.2 of what the sheet holds, where its sense is that a flat front
       * keeps the whole. At 1 a stone there takes that light by how far it lies as the wall does, as it takes
       * the window's, and a flat front takes it whole; 0 leaves the lean as it stood. A constant of the stones'
       * text (STONE_FIRE_ROUND), no uniform. The sheet holds under the mantel 0.017 to 0.020 of the fire (the
       * texel squared) against 0.007 over it. MEASURED at the hero lens, lit, the level against the breast's
       * over the mantel, then red over green and green over blue, the approved | before | with this: the head
       * of the opening 0.96 2.14 2.60 | 0.79 2.13 1.88 | 1.03 2.47 2.18; the row under the mantel 0.65 1.85
       * 2.17 | 0.78 2.27 1.90 | 1.00 2.71 2.24; the left pier 1.20 2.01 1.95 | 0.67 1.97 1.78 | 1.06 2.45
       * 2.26; the right pier 0.78 2.51 3.41 | 0.62 2.01 1.82 | 0.86 2.43 2.12. NOT reached: ours is redder
       * than the approved there (red over green), and with the lamps out little moves.
       * The same floor stands on the other baked pieces (the boards far from the fire, the back wall beside
       * the chimney) and is not touched here. */
      fireRound: 1,
      /** The fill under the mantel's beam on the breast's front. The fill is made by rule and held no shade of
       * the beam, which stands out before the front and hides from a stone under it the part of the room above
       * the line to the beam's front edge. Of the fill an upright face takes from above the share the lamps'
       * own two levels give (layers.lamps.up against layers.lamps.down, by green: 0.735), and of that share a
       * stone so far under the beam keeps the sine of the angle the edge stands at over it: on the wall's own
       * face 0.52 of the whole fill at 0.08 m under the beam and 0.80 at 0.23 m, and a stone's front, which
       * stands nearer the edge, a little more. No level of its own: 1 is the rule whole, 0 leaves the
       * fill as it stood. A constant of the stones' text (STONE_FILL_UNDER), no uniform. With the lamps out the
       * fill is nothing. MEASURED at the hero lens, lit, the level against the breast's over the mantel, the
       * approved | without | with: the row under the mantel 0.65 | 1.00 | 0.77; the head of the opening 0.96 |
       * 1.03 | 0.97. The lamps' baked light holds the beam's shade by itself (the sheet: 0.006 right under the
       * beam against 0.022 below). */
      fillUnderBeam: 1,
      /** A NAMED DEPARTURE from the bake (Decision (763) 4), because with the lamps out the approved picture holds
       * the stones under the mantel near the breast's own level and the bake holds them about twice as light.
       * On the breast's front from the head of the fire's opening up to the mantel's beam (the head's long
       * stones and the row under the beam; not the piers, not the cheeks, not the breast over the mantel) the
       * stone keeps this share of the tree's baked light: keeps, 1 the bake whole. edge: how far below the
       * opening's head the share comes in (metres), over the joint under the head's course, so no line runs
       * through a stone's front. A constant of the stones' text (STONE_TREE_UNDER), no uniform, one number for
       * every state: beside the lamps the stone keeps none of the tree's baked light (besidePlaces.stone 0), so
       * the lit state does not move.
       * WHY THE BAKE STANDS SO, MEASURED: the tree's sheet holds 0.22 to 0.44 under the mantel against 0.14 to
       * 0.22 high on the breast (the tree stands 1.13 m before the breast and its lights reach to the floor),
       * and with the lamps out nearly all the light on these stones is the tree's.
       * THE SHARE BY A RULE NAMED BEFORE THE RUN: the one share at which the head and the row miss the approved's
       * levels against the breast over the mantel (1.27 and 0.94) by the same part, the head under and the row
       * over. A first number, 0.45, came from each light drawn alone and was wrong, because the picture's levels
       * do not add light for light (it gave the head 0.99 and the row 0.86, read in numbers only). On the
       * straight line between that picture and the bake whole the rule gives 0.53 (the lead's bound for the
       * share is 0.4 to 0.8).
       * MEASURED at the hero lens, lamps out, the level against the breast over the mantel, the approved | the
       * bake whole | with this: the head 1.27 | 2.17 | 1.15; the row under the beam 0.94 | 1.91 | 1.01. The
       * piers are not touched: left 1.04 | 0.81 | 0.81, right 1.20 | 1.35 | 1.35. Lit, both lenses are the same
       * bit for bit as without it. */
      treeUnderBeam: { keeps: 0.53, edge: 0.04 },
      /** The share of the tree's baked light on the chimney's stone that came round the room and not straight
       * from the tree's lights: on the breast's front, on the left cheek, on the right cheek. The straight share
       * has one way and keeps the lean to the tree's place (rake); the share that came round has none, and a
       * stone takes it by how far it lies as the wall does, as the window's light. 0 leaves the lean on the
       * whole, as it stood. A constant of the stones' text (STONE_TREE_ROUND), no uniform, one set of numbers
       * for every state: beside the lamps the stone keeps none of the tree's baked light (besidePlaces.stone
       * 0), so the lit state does not move.
       * THE NUMBERS ARE THE BAKE'S OWN, MEASURED and named before the run: bake b23 holds the tree's light whole
       * and its straight light by itself (the masters tree, tree-direct and the two of the room's share, joined
       * as the sheet joins them). Over each face outside the fire's opening and the mantel, the light that is
       * not straight over the whole: the breast's front 0.26 (over the mantel 0.31, under the beam 0.15, the
       * piers 0.22 and 0.17), the left cheek 1.00 (it faces away from the tree), the right cheek 0.43. One
       * number a face, so over the mantel a little too much keeps the lean and under the beam a little too
       * little. The masters are not in the repository; the sheet the room reads holds the sum alone.
       * WHY HERE: with the lamps out the light on the breast over the mantel is the tree's and not the fire's
       * (the tree's sheet alone gives 0.0257 of the breast's 0.0325 at the hero lens), so the stones' grain
       * there stands under the lean to the tree.
       * MEASURED at the hero lens, lamps out, inside a stone's box on the breast over the mantel, the spread of
       * the log of the light in the order all, under 3 dots, 3 to 10 dots, broader, the slope across the box:
       * the approved 0.287, 0.150, 0.115, 0.133, 0.175; before 0.337, 0.196, 0.156, 0.131, 0.176; with this
       * 0.312, 0.185, 0.137, 0.117, 0.144. Nearer at the fine and the middle scale; FURTHER at the broad scale
       * and in the slope, which stood at the approved's before. The joint's line, the approved 0.266: before
       * 0.224, with this 0.301, over the top of the band it was drawn to (0.22 to 0.30) by 0.001. The left
       * pier's level against the breast, the approved 1.04: before 0.81, with this 0.77. Lit, both lenses are
       * the same bit for bit as without it. Not reached: ours is still rougher than the approved at the fine and
       * the middle scale; what is left is the measured rock's own surface under a light from one side. */
      treeRoundOnStone: { breast: 0.26, cheekLeft: 1, cheekRight: 0.43 },
      /** How much a face of the chimney's stones takes the lamps' light by its own turn to each lamp (0: by how
       * far it lies as the wall does, as before). */
      lampRake: 1,
      /** The fire's baked light keeps its strength to the first distance from the fire (metres), fades to the second, and keeps this share beyond. */
      fireReach: [1.0, 2.4, 0.12] as [number, number, number],
      /** The colour of the fire's baked light; none takes the fire layer's own colour at full red. */
      fireColour: [1, 0.5, 0.2] as Rgb | null,
      /** A tint on the lamps' baked light, which carries the lamps' own colours. */
      lampTint: [1, 1.05, 1.3] as Rgb,
    },
    /** The light layers. A light's colour is what arrives at one metre; a place is in the plan's measure. */
    layers: {
      lamps: {
        lights: [
          { at: [2.35, 2.2, 3.8], colour: [1.5, 1.2, 0.85] as Rgb },
          { at: [4.9, 1.9, 4.3], colour: [0.8, 0.6, 0.38] as Rgb },
        ],
        /** The lamps' light that has bounced round the room: from above and from below. */
        up: [0.5, 0.43, 0.33] as Rgb,
        down: [0.19, 0.155, 0.115] as Rgb,
      },
      fire: {
        /** The share of the room's other light (lamps, window, tree) that reaches into the firebox: 1 leaves it as it was. */
        brickRoom: 0.12,
        /** The share of the fire that burns on while the lamps are out: 1 leaves the fire as it is. */
        lowWithLampsOut: 0.08,
        /** The lamps' setting, as a share of the slider, from which upward the fire is whole: the page's Dark
         * stop. A room at Dark keeps a full fire, as a room at Evening does; under it the fire sinks on a straight
         * line in the lamps' own light to where the low line below stands (lowUpToLamps), so nothing jumps. */
        wholeFromLamps: 0.08,
        /** Under this setting of the lamps (a share of the slider) the fire stays on the line it ran on before
         * the Dark stop was given a full fire: the lamps' light over evening's. It is the level the film holds
         * the lamps at for its lights out (0.03 of evening's 0.62), so the film's low fire is as it was. */
        lowUpToLamps: 0.0186,
        /** The share of the fire's light the firebrick gives back. Set beside the approved lit picture, where the
         * back bricks at the flame's height read 0.21 and ours 0.17 at this value (0.03 at 0.3); the courses still
         * read, so the brick is not burnt out. Set again with the back sooted from the flame's foot (fireboxSoot):
         * the far cheek, which the soot leaves clean, stood at 0.19 at mid height where the approved has 0.27 to
         * 0.41, and stands at 0.31 at 2; the brick beside the flame 0.347 where the approved has 0.359. */
        onBrick: 2,
        /** How fast the fire's light falls off on the firebrick with the way from it: the room's rule has 0.25
         * (metres squared, added to the way squared), which leaves the brick lit nearly evenly from side to side
         * and up to the soot; less lets the brick glow most behind the flame. What the back's nearest brick takes
         * is held. */
        brickSoft: 0.06,
        /** A cheek of the firebox is lit by the flame's white body as it stands now, a line of light from the tall
         * sheet's foot up this share of the sheet's present height (a sheet's white body is its lower half), so the
         * cheek's light falls with the height over the fire as the light of a flame of that height does: a rule,
         * with no tone of its own. With the lamps out the flame is half as high and the cheek darkens sooner. */
        cheekBody: 0.5,
        /** The firebrick stands beside the flame's white body and takes its light from it, where the room takes
         * the whole fire's. white: the share of the body's core colour (flame.core, at the fire's own red) in the
         * light the brick takes. cheek: how much more of it a cheek takes than the line of light tells, since the
         * fire is as broad as the grate and its sides stand nearer a cheek than its middle. MEASURED on the far
         * cheek at the hero lens, the approved against ours before: the face's light 0.469 against 0.343, red over
         * green 2.46 against 3.07, red over blue 17.5 against 46.8 (lamps out 0.064 against 0.025, 4.89 against
         * 5.75, 33.4 against 74.9). NOT reached: across the cheek the approved is level to the mouth and ours
         * falls toward it, and with the lamps out the approved's cheek is lit most at its foot. */
        bodyOnBrick: { white: 0.056, cheek: 1.094 },
        /** How much the firebrick's glow follows the flame: where the tall sheet of the flame is wide at a height,
         * the brick at that height takes so much more of the fire's light at the most, and so much less where the
         * flame is thin. 0 leaves the brick's glow still but for the waver. */
        brickFollow: 0.3,
        /** Where the fire's light comes from: so far above the hearth stone, so far behind the face of the stone. */
        above: 0.26,
        behind: 0.08,
        /** The fire shines into the room through the mouth alone: a place takes its light where the line from it
         * to the fire passes under the mouth's top. lip: how soft that edge is, metres at the stone's face (the
         * flame is not one point). */
        lip: 0.03,
        colour: [1.5, 0.5, 0.12] as Rgb,
        /** The fire's light that has bounced round the room. */
        bounce: [0.012, 0.005, 0.0016] as Rgb,
        /** How much the fire's light wavers, and how fast (turns a second). */
        waver: [0.12, 1.7],
      },
      window: {
        colour: [0.22, 0.36, 0.8] as Rgb,
        /** The night's light that has bounced round the room: it keeps the room's shape with the lamps out. */
        bounce: [0.006, 0.009, 0.018] as Rgb,
      },
      tree: {
        /** The tree's glow, from this height on the trunk line. */
        height: 1.0,
        colour: [0.75, 0.57, 0.42] as Rgb,
        /** The warm white strand's mean colour as the scene hands it (bulb colour ffb469 in the working colour
         * space): the strand the colour above was set under. A strand of this colour lights the room with the
         * colour above. follow: the power the strand's colour against warm white is raised to, a channel; 1 would
         * turn a cool white strand's plaster blue (blue times seven), 0.3 leaves it near neutral. */
        strand: [1, 0.45641102317066595, 0.1412632911304446] as Rgb,
        follow: 0.3,
        /** capLight, capDark, capLightAt, capDarkAt: a cap on how saturated the colour of the tree's light may
         * be where it falls on the room (the walls, the ceiling, the boards, the drapes, the cases, the things
         * by rule), Decisions (875) point 3 and (876) points 2 and 3. Saturation here is how far the colour's
         * weakest channel stands under its strongest, as a share of the strongest, in linear light: 0 a grey,
         * 1 a pure colour. A colour at or under its cap is not touched; a colour over it is drawn toward its
         * own grey of equal light until its saturation is the cap, so the level of light does not move. The
         * cap a colour gets goes by how light it is: L, its grey of equal light over its strongest channel.
         * At or above capLightAt (the L of the film's FF2D9A, 0.4952) it gets capLight; at or under capDarkAt
         * (the L of the film's 1438FF, 0.3789) it gets capDark; between the two a straight line. Both caps at
         * 1 is no cap. Why two: with the lamps out FF2D9A at 0.65 still reads as paint and wants 0.45, and
         * 1438FF at 0.45 goes grey on the warm wall and wants 0.65 (the lead's eye on the sheet of (837)).
         * By this measure the room's colour under Warm White is 0.440 (L 0.797), Cool White 0.105, Frost
         * 0.170, Candy Cane 0.236, Multicolor 0.231, all with L over 0.79, so none is touched; FF2D9A is
         * 0.677, 1438FF 0.776. Not capped: the tree, its bulbs, the needles, the ornaments, the window's glass. */
        capLight: 0.45,
        capDark: 0.65,
        capLightAt: 0.4951,
        capDarkAt: 0.3789,
        /** How much of the tree's glow the things that are not in the baked sheets take (the books, the mantel),
         * by a rule: 1 is the glow as it was. The armchair takes the baked light of its own box instead. */
        onThings: 1,
        /** The tree's glow that has bounced round the room, for the same things: a share of the tree's baked
         * layer, weighed by the tree's gain. Read off the sheet on the one face beside the books that is turned
         * from the tree (the chimney breast's left cheek, 0.010 to 0.014). */
        bounce: 0.01,
        /** The mantel's own share of the tree's light, the rule's point and its bounce together (Decisions (438)
         * point 3 and (537) point 4). A constant of the beam's text (TREE_ON_MANTEL), no uniform. It is the
         * tree's light, so it falls away with the strand. 1 is the tree's light as the rule gives it.
         * What holds now: the beam reads the room's far lights from its own middle (mantel.even, 1: all from the
         * middle), so the share lifts the whole face alike and no longer one end. Before, place by place at 1.94,
         * the face rose 2.8 times from its left end to its right lit and 8.8 times with the lamps out, where the
         * approved room's rises 1.26 and 2.0.
         * MEASURED at 1.15 with the number at 1, the first view at 1440 by 900, High, in 8 columns along the
         * face, each as a share of the approved's own: lit 1.00 1.01 1.03 0.98 0.83 1.08 1.19 1.22, the highest
         * over the lowest 1.28 (the bars: each 0.75 to 1.25, at most 1.5); lamps out 1.24 1.25 1.21 0.97 0.67
         * 0.81 0.90 0.82, the highest over the lowest 1.45 (each 0.75 to 1.25, at most 2.5). Column 5 with the
         * lamps out is under its bar and stays so: the lit rules (Decision (543) point 2). The box of (438) 3 at
         * the hero lens: lit 0.911 of the approved's (0.9 to 1.05), lamps out 0.872 (0.7 to 0.95). */
        onMantel: 1.15,
      },
    },
    /** How dark a corner is where two surfaces meet, and how far from the corner the shade reaches. */
    corner: { dark: 0.5, reach: 0.55 },
    /** The shade the tree lays on the floor round its foot: how dark, and how wide. */
    underTree: { dark: 0.6, reach: 0.75 },
    surfaces: {
      plaster: [0.5, 0.45, 0.38] as Rgb,
      ceiling: [0.4, 0.36, 0.315] as Rgb,
      /** The dark wood floor: its brown, the width of a board, how shiny it is. The brown stood at 0.062, 0.034,
       * 0.02 and is now less red against green at the same light (Decisions (862) point 8 and (890) point 4):
       * read at the hero lens between the gifts and the rug the boards stood at red over green 2.37 lit and 2.49
       * with the lamps out where the approved room has 1.98 and 2.24; they now read 2.19 and 2.25. */
      floor: [0.0581, 0.0351, 0.0206] as Rgb,
      /** How much of the warm room the boards give back when seen low. */
      floorSheen: 0.09,
      /** How much of the lamps, the fire and the tree the floor's sheen gives back. */
      floorSheenOf: [0.6, 0.15, 0.04] as Rgb,
      board: 0.13,
      /** The measured material of the boards (assets-src/rooms/RECIPE.md; the files lie in public/assets/rooms/):
       * the surface of a real wood floor. The boards' width and their seams stay the room's own: each board is cut
       * from the middle of one of the material's planks, at the material's own scale, and moved along its length
       * by its own share, so no two boards show the same wood; where a board ends is the material's to say. files:
       * the size of the two files read (1024 pixels a side the full set, 512 the lighter one; 0 reads none and the
       * boards are drawn by rule as before). ends: 1 where the boards end by the room's own rule, as before the
       * material (for a material with no boards of its own, a veneer), 0 where the material says where they end.
       * planks: how many of the material's planks lie side by side across one repeat. first: where the first seam
       * between two of them lies, as a share of the repeat (0 at its edge). cut: the share of a plank's width a
       * board is cut from. A plank of the material is 0.189 m wide and a board 0.13, so 0.688 is the material's own
       * scale across, and the seam between two planks stays out of the board. Along the board the scale is the
       * material's own. across: the metres one repeat covers, as the collection gives it. mean and rough: the
       * colour's mean in linear light and the roughness's mean, both over the part of each plank a board is cut
       * from, so a board keeps the floor's brown and its shine and the material moves them about that. light, hue,
       * relief, shine: as for the stone; light is 1, all of the material's own light and dark. tone: how far one
       * board's own tone stands from the next's (0.7: from 0.65 to 1.35 of the floor's brown). It is set by a
       * measure beside the approved lit room at the corner lens: down thirteen columns of the near boards the
       * column is cut at its seams and each board's mean light is set against the next board's. The approved
       * room's middle step is 1.18 (a quarter of the steps under 1.09, a quarter over 1.33); ours stood at 1.08
       * at 0.3 and stands at 1.10 at 0.7 (a quarter over 1.24). NOT REACHED, and not by this number alone: the
       * floor's sheen lies on every board alike and thins the step, and a board under 0.65 of the brown would be
       * another wood. It is read again when the floor mirrors the room. seam: the seam
       * between two boards under the material, set beside the approved room's, where a seam is a fine line about
       * three quarters as light as the wood beside it (read at the corner lens down thirteen columns of the near
       * boards, every dip under 0.8 of its surround: the approved room's stand at 0.64 to 0.79, the middle one at
       * 0.73; the rule's seam stood at 0.42 to 0.65, the middle one at 0.52). from: where it starts, as a share of
       * the way from a board's middle to its edge (0.97: the last 2 mm each side, where the rule's took 3.25).
       * dark: how much darker its middle is. dull: how much less it shines. The boards drawn by rule keep their
       * own seam.
       * fine: grain drawn by rule where one pixel of the material covers more than one of the picture (the near
       * boards: a pixel of the full set is 1.66 mm), so the wood does not go soft there; it serves the app and the
       * film alike and needs no larger file. strength: how far a streak moves the wood's light (0.12: 6 parts in
       * 100 either way). across, along: how many streaks lie in a metre across a board and along it, before the
       * finer ones the rule adds (400 and 12: 2.5 mm wide and 8 cm long, down to a quarter of that).
       * colourAtHigh: the size of the colour's file alone at High, and so in the film (2048: a pixel of it is
       * 0.83 mm, so the closest view's near boards keep their grain lines fine); 0 reads the set's. The form's
       * file stays the set's at every level, and Medium and Low read what they read before. */
      boardsMap: {
        files: 1024 as 0 | 1024 | 512, colourAtHigh: 2048 as 0 | 2048, ends: 0 as 0 | 1, planks: 9, first: 0.9993, cut: 0.688, across: 1.7, mean: [0.2065, 0.1105, 0.0512] as Rgb, rough: 0.4693, light: 1, hue: 1,
        relief: 1, shine: 4, tone: 0.7, seam: { from: 0.97, dark: 0.6, dull: 0.5 },
        fine: { strength: 0.12, across: 400, along: 12 },
        /** finer: streaks finer than fine's, for the closest lens (Decision (387) point 3). There one pixel of the
         * material covers nine or ten of the picture's and its own grain lines stand as soft bars. across: how
         * many streaks lie in a metre across a board at the finest (1600: 0.6 mm wide), with a second size at half
         * that count; along: how many in a metre along it; strength: how far a streak moves the wood's light. A
         * size is drawn only where its streak is over two pixels of the picture wide, whole at four, so the first
         * view draws none. Low draws none. Off by its word gives the boards as they stood. */
        finer: { on: true as boolean, across: 1600, along: 30, strength: 0.3 },
        /** edge: the board's eased edge (Decision (862) point 8, the boards at the foot of the tree): a real
         * board's top falls away to the seam, so over its last millimetres its light and its polish fall and
         * each board stands apart from the next. wide: how many metres in from the seam it starts (0.012: at
         * the size the approved room shows it by the gifts, where the dark between two boards is about a fifth
         * of a board with its soft shoulders). dark: the share of the wood's light it takes at the seam. dull:
         * the share of its polish. Drawn only where the edge is over two pixels of the picture wide, whole at
         * four, so the room seen from across draws none; Low draws none. Off by its word gives the boards as
         * they stood. */
        edge: { on: true as boolean, wide: 0.012, dark: 0.3, dull: 0.6 },
        /** lines: the grain that stays a line (Decisions (891) point 3 and (901) point 2, behind this word): long dark
         * lines along each board, the board's own, where the approved room shows its long dark grain and ours
         * stood broad and even. count: how many lie in a metre across a board at the finest (100: 10 mm apart),
         * with a second size at half the count and a third at a quarter. dark: the share of the wood's light a
         * whole line takes. few: a line stands the stronger the further its own number, 0 to 1, lies over this
         * (0: half the lines' dark stands; more leaves fewer lines). stray: how far a line strays from the
         * middle of its step, as a share of the step from one side to the other (0: the lines lie evenly apart,
         * like ruled paper). lasts: how often in a metre along the board a line comes and goes. sway: how many
         * metres the lines of one board sway together from side to side. thin: a line's half width as a share
         * of the way to the next, the least and what the widest adds. dull: the share of the polish a line
         * takes. mean: the mean of all lines by the rule's own arithmetic, given back so the level does not
         * move (tests/room-boards-lines.test.ts works it again). A line's edge is one pixel of the picture
         * soft and a line is never drawn thinner than half a pixel; a size is drawn only where its lines lie
         * over two pixels of the picture apart, whole at four. Low draws none. Off by its word gives the
         * boards as they stood. */
        lines: { on: true as boolean, count: 100, dark: 0.3, few: 0, stray: 0.3, lasts: 1.2, sway: 0.004, thin: [0.06, 0.16] as [number, number], dull: 0.5, mean: 0.0689 },
      },
      /** The gleam of a light on the boards: how strong it is, and how narrow (more is narrower). The two go
       * together: a broader gleam is set weaker, so the middle of the fire's streak does not grow. The box before
       * the hearth that the study views measure is the fire's streak on the boards for 93 parts in 100 (with the
       * gloss at 0 it reads 0.012 of 0.182); the fire's baked sheet and the sheen are 4 and 5 in 100 of it. After
       * the plan moved the hearth and lowered its slab the streak read over its bound with the lamps on (0.182 on
       * 0.160) at the gloss of 0.46. With the lamps on it wants a gloss of 0.40 or less, with the lights out
       * 0.392 or more: the streak is 9.8 times stronger lit than with the lights out, in the approved pictures
       * 8.1 times. 0.395 holds all three states inside a tenth, two of them at the edge. */
      floorGloss: 0.395,
      floorGleamNarrow: 16,
      /** The share of the tree's gleam the boards take. The gleam is made by rule from the tree as one point at
       * layers.tree.height, and one point in a soft polish is one wide pale pool; the real tree is many small
       * lights, mirrored as thin streaks. Fitted once on the boards just before the cloth's rim at the hero lens,
       * 1600 wide, lit and with the lamps out together: the approved 0.107 and 0.108; ours 0.260 and 0.270 at the
       * whole gleam (of which the gleam is 0.235 and 0.238), 0.093 and 0.103 at 0.32, 0.102 and 0.113 at 0.36.
       * Its cost: the boards at the front middle of the hero lens, which the same pool had lit, fall from 1.43 of
       * the approved to 0.71 lit and from 1.29 to 0.41 with the lamps out. The pool's shape is not cured by a
       * share; the streaks need the mirror. */
      floorGleamOfTree: 0.36,
      /** The share of the window's gleam the boards take. The rule knows the window as one point, and the boards
       * gave it back as one wide blue pool before the armchair, too strong and too blue for a lamp lit room. At
       * the hero lens, 1600 wide, the boards before the chair read L 0.046 at blue over red 3.51 with the whole
       * gleam, 0.011 at 1.84 with 0.35, 0.005 at 0.80 with 0.12 (lamps out 0.038 at 4.93, 0.007 at 3.36, 0.002
       * at 1.59); with no gleam they read 0.003 at 0.27, the baked light alone. Not reached: the approved
       * picture's nearest boards read 0.025 at 0.30, warm light the rule does not give at that place; and the
       * boards right under the window lose the same share, read by no lens yet. */
      floorGleamOfWindow: 0.12,
      /** The boards' mirror, Decision (362): beside the broad pool, a polished board gives back by rule what stands
       * along the mirrored line of sight, the tree's lit body and the fire's glow, with no second drawing of the
       * room. on: the switch; off, the boards are as they stood at 5a64a64. tree, fire: how strong each is given
       * back. soft: the polish's softness, the share of the way to a body over which its edge fades. straight: what
       * a board gives back seen straight on (1 seen along the floor). lean: how far a length of a board lies its own
       * way across, as a slope; uneven: how far its polish leaves the mean either way. treeFoot, treeTop, treeWide:
       * the tree's lit body on the trunk's line, metres, widest at the foot. fireWide: the fire's glow, its radius.
       * streak: the tree is many small lights, each drawn out by the polish along the line of sight; room: a
       * streak's room across the tree, metres; thin: its width as a share of that; drawn: how far up and down the
       * tree one light is drawn out, metres; wash: the faint share given back between the streaks. tint: the share of
       * the board's own tone the tree's glints take (Decision (374) point 3); seam: a glint fades out before the
       * board's seam or end over so many metres of the board and over no fewer than so many pixels of the
       * picture, so the cut is no hard line and does not crawl. One step toward the approved's crisper glints
       * (Decision (380) point 5): thin 0.26 to 0.18 and tree 0.5 to 0.7, narrower and stronger by about the same
       * share. Before the gifts at the hero lens the 99th of the light rose from 0.205 to 0.232 (the approved
       * 0.375) and the crawl with one lens at both sizes read 2.92 in 100 (2.93 at the fourth, 2.91 the bar's base).
       * The fire's streak (Decisions (374) point 6 and (402)): the approved boards give the fire back as a narrow
       * bright streak with dark boards beside it, not as one wide pool. pool: the share of the fire's broad gleam
       * (floorGloss, floorGleamNarrow) the boards keep; the lamps', the tree's and the window's gleam are not
       * touched. fireWide, fireTall: the mirror's fire body, metres to each side of the fire's place across and
       * up (a flame is tall, and the polish draws it out along the line of sight). fire: its strength; the board
       * gives back little seen from above, so the number is large beside the tree's. */
      floorMirror: { on: true as boolean, tree: 0.7, fire: 6, pool: 0.28, soft: 0.05, straight: 0.04, lean: 0.07, uneven: 0.45, tint: 0.55, seam: [0.01, 1] as [number, number], treeFoot: 0.25, treeTop: 2.15, treeWide: 1.2, fireWide: 0.075, fireTall: 0.6, streak: { room: 0.09, thin: 0.18, drawn: 0.4, wash: 0.1 } },
      /** The boards' mirror gives back the window wall too (Decision (851) point 5): the pale plaster between the
       * skirting's top and the underside of the sill's board, as a third body beside the tree and the fire. Where
       * the mirrored line of sight meets that wall the boards give back the wall's own light at that place (its
       * baked light read off the sheets there, the lamps' light come round as the plaster takes it, the shade
       * under the sill), by the same polish, lie and softness as the other two bodies. The skirting is dark and
       * gives nothing, so the boards at the wall's foot stay dark. Three bodies hide the wall: the armchair, from
       * the boards before it and under it (its own box, closed to the floor, with an edge as soft as the mirror's
       * own); the tree with its base and gifts, from the boards whose line passes the trunk within the plan's
       * clearance; the case in the wall's corner, before whose front the wall does not start. The glass over the
       * sill is not given back. Drawn where the mirror is drawn (not at Low). on: the switch; off, the boards are
       * as they stood at 124faf9a. share: the share of the wall's light a board gives back beside what the polish
       * gives by its slant; 1 is the polish's own and no fitted share (the rule named before the run: one share
       * for both states by the straight line, which gave 1.05). Why: MEASURED at the hero lens, 1600 wide,
       * linear, on the boards alone between the gifts and the rug (the approved's box 1215,750 to 1300,765, ours
       * 1215,745 to 1300,780, since the rug's corner lies higher in the approved's frame): the approved 0.025 lit
       * and 0.027 with the lamps out, red over green 1.97 and 2.23; ours stood at 0.025 and 0.014, red over green
       * 2.55 and 2.70, and stands at 0.034 and 0.020, 2.37 and 2.49. The approved's boards there carry a grey
       * sheen that is as strong with the lamps out as lit, which is the wall under the sill given back (that
       * wall reads 0.223 lit and 0.182 with the lamps out). NOT REACHED: lit the boards stand over the approved
       * there (the bare boards were at its level already), with the lamps out still under it, and redder in both. */
      floorMirrorWall: { on: true as boolean, share: 1 },
      /** The plaster and the ceiling seen from near (Decision (858) points 4 and 5): at the nearest view by the
       * star they fill over half the frame and stood as two even fills that met in one hard line. on: the
       * switch; off, they are as they stood at 583e9e73. nook: the shade where a wall meets the ceiling, where a
       * side wall meets the back wall and where the case in a side wall's corner meets that wall: the share of
       * its light a place loses right in the nook, and how far out the shade reaches, metres (two hands); it
       * lies on both faces alike. uneven: a broad faint change of tone, its share either way and how many of its
       * patches lie in a metre. tooth: the paint's grain, a fine one and a coarser one under it, each its share
       * either way and its grains in a metre (2.5 mm and 4 mm); each fades out where a pixel covers a quarter to
       * a half of its grain (stone.flag.fine, the mortar's sand's rule), so the tooth stands at a near view in a
       * 4K window and is gone at the first view. Two drawings by the star. The first stood at nook 0.3 and a
       * coarse grain of 0.03 at 160 a metre: at the first view its band at the ceiling read heavier than the
       * approved's, and at the star the coarse grain read as blotches and not as tooth. The second, named before
       * its run, halved the nook and brought the coarse grain to 0.025 at 250 a metre; it stands. MEASURED at the
       * first view, lit and lamps out: the walls' and the ceiling's bodies within 1.5 of 100 of 583e9e73; the
       * strip right under the ceiling 9 to 10 of 100 darker and the ceiling at the wall 9 to 10 of 100 darker,
       * which is the nook's doing. NOT REACHED then: that strip stood under the approved already (0.165 against
       * 0.202 lit) and stood further under it. THE MEND (Decision (862) point 3): wallTop, the share of the
       * nook's shade a wall's top keeps at the ceiling's line, 0: the shade stays on the ceiling and comes off
       * the wall there, since the wall is the darker fill already; the upright nooks keep it on both walls. And
       * the coarse grain's share from 0.025 to 0.015, since it read as suede in blotches about 10 pixels wide.
       * The same text at High, Medium and Low; no uniform, no bake, no mesh, no draw call.
       * relief (Decisions (919) point 6, (928) point 5 and (938) point 3), on by its word: at the nearest view by the
       * star the plaster still read as flat paint, its tooth two tones and nothing on it telling the light's
       * side. on: the tooth is relief; each grain takes the room's near lights by its side (the tree's lit
       * body, the two lamps, the fire, the window), a flank toward them lit more and one from them less, the
       * mean unmoved. fine, coarse: how steep a grain's flank is, rise over run. rake: the most a flank may
       * gain or lose by a light near its own plane, as a multiple of its slope. It draws only where the tooth
       * draws and fades with it, at High and Medium; Low draws none. Off by its word the text is as it stood. No uniform, no bake, no mesh, no
       * draw call. */
      plasterNear: { on: true as boolean, nook: [0.15, 0.2] as [number, number], wallTop: 0, uneven: [0.04, 0.8] as [number, number], tooth: { fine: [0.05, 400] as [number, number], coarse: [0.015, 250] as [number, number] }, relief: { on: true as boolean, fine: 0.05, coarse: 0.025, rake: 2 } },
      /** The tree's pool on the plaster and the ceiling behind it (Decision (862) points 4 to 6): at the first
       * view the approved wall glows warm behind the tree where ours stood one even tone. on: the switch; off,
       * the even wash stands whole. by: how much more of the tree's own baked light the plaster takes nearest
       * the tree's lit body; from, to: whole nearer than from and none past to, metres from that body; low,
       * high: the lit body is the trunk's line between these heights, metres. The same light, colour and weights
       * as the wash, so it goes with the strand, takes no more of the strand's hue, and beside the lamps takes
       * the one share the wash takes (baked.beside.tree). None under the sill's board, where the wall keeps a
       * share only of the tree's light by its own rule. The rule named before the run (Decision (862) 4): no
       * box further from the approved than it stood, the wall by the tree toward the approved and not past
       * it. The first values (by 0.22) put the ceiling over the tree 1.2 of 100 past the approved with the
       * lamps out and lit the wall under the sill, so by came to 0.19 and the sill's wall was left out.
       * At the wash's share beside the lamps the pool is weak lit: the tree's light beside lamps is 0.35 of
       * its light with them out, so the pool that brings the wall right of the tree from 18.8 to 5.3 of 100
       * under the approved with the lamps out brings it only from 13.6 to 10.1 under lit (see beside). No
       * uniform, no bake, no mesh, no draw call.
       * beside (Decision (867) point 3): how far the pool leaves the one share beside the lamps. 0: the pool
       * takes the wash's share (baked.beside.tree, and on the ceiling besidePlaces.ceiling), as it was pushed
       * at eca79f3d, and the picture is that head's pixel for pixel. 1: beside the lamps the pool is as strong
       * as with them out, since a tree's own light on the wall next to it does not fall when a lamp is lit.
       * The pool is the one place on a baked face that takes more of the tree than the wall round it, and no
       * further than to from the trunk's line; every other line keeps the one share. At 1 the wall right of
       * the tree stands 3.7 of 100 under the approved lit (10.1 at 0) and the ceiling over the tree 10.0 (18.9
       * at 0). Under a coloured strand (MEASURED at the hero lens, the wall right of the tree, a magenta and a
       * yellow strand): lit the pool tints the wall softly (magenta, red over green 1.86 with no pool, 1.92
       * with it); with the lamps out the wall reads as painted in the strand's colour with the pool and
       * without it (red over green 4.26 with no pool, 4.09 with it), which is the wash's own colour and no
       * doing of the pool: the pool makes that wall lighter and no more coloured. */
      treePool: { on: true as boolean, by: 0.19, from: 0.9, to: 1.4, low: 0.4, high: 1.9, beside: 1 },
      /** The stone of the hearth: its colour, and the size of a stone across and up. */
      stone: [0.3, 0.26, 0.215] as Rgb,
      stoneSize: [0.3, 0.2],
      mortar: [0.06, 0.052, 0.045] as Rgb,
      /** The firebrick's own colour: an orange brown brick. It stood first at 0.34, 0.25, 0.16, a red brown, and
       * under the fire the near cheek read one deep orange: of its light 0.778 red, 0.212 green, 0.010 blue at
       * the hero lens where the approved has 0.710, 0.256, 0.034. Then at 0.4, 0.37, 0.27, a buff, which gave
       * 0.722, 0.259, 0.019 there but read a pale yellow over the whole opening where the approved is orange.
       * MEASURED on the whole brick of the opening at the hero lens, 1600 wide, the flame's dots left out, the
       * approved against the buff: red over green in light 2.90 against 2.55 lit and 4.48 against 3.86 with the
       * lamps out, red over blue 20.5 against 20.3. So the green comes down and the blue keeps its share: now
       * 2.85 and 4.55, red over blue 18.9. NOT reached: with the lamps out the far cheek alone reads redder than
       * the approved (5.8 to 6.7 where it has 4.3 to 5.4), and the cheek's top stays darker than the approved's. */
      brick: [0.44, 0.34, 0.29] as Rgb,
      /** A firebrick's length and the height of a course, joint and all, in metres. The course stood at 0.07,
       * written in the rule: 11 courses in the mouth's 0.77 m. MEASURED on the approved lit picture at the hero
       * lens, 2752 wide, up the near cheek: the joints lie 29 pixels apart where ours lay 31.2, and 11.65 courses
       * stand between the slab and the firebox's head. At 0.0665 ours has 11.58. The length is not measured (a
       * cheek's bricks are seen aslant) and stays. */
      brickSize: [0.21, 0.0665] as [number, number],
      /** A firebrick's face. tones: a brick's own tone, the least and how much more at the most. burnt: the share
       * of the bricks that came from the kiln burnt, and the tone such a brick keeps. grain: the face's cloudy
       * grain, the least, how much more, and so many to the metre. speckle: how strong the face's fine speckle is
       * (pale specks, and dark ones half as strong) and so many specks to the metre; each brick reads its own
       * place in the noise, so no two carry the same specks, and the speckle fades where a dot of the picture is
       * broader than a speck. end: the share of the bricks that are darker toward one end, and how much darker
       * there. wander: how far a joint wanders off the rule, metres, in drifts so many to the metre.
       * These stood written in the rule (0.7 and 0.6, grain 0.8 and 0.5 at 14, no burnt brick, no pit, no
       * wander) and the cheek read flat and ruled. MEASURED at the hero lens 2752 wide on the near cheek, the
       * approved, ours before, ours now: mean 0.330, 0.308, 0.355; darkest tenth 0.086, 0.143, 0.148; brightest
       * tenth 0.564, 0.442, 0.508; the fine speckle (a pixel over its 9 pixel mean, spread) 0.201, 0.155, 0.245.
       * Pits of 150 to the metre at 0.4 read as blocks and hid the joints: not kept. A brick's own tone spread
       * over 0.65 to 1.3 with an eighth burnt to 0.72 read as a patchwork the approved does not have: not kept
       * either, and the spread is narrower than it stood. NOT reached: the darkest
       * tenth (the approved's stain is broader), the brightest tenth, and which way the light lies along the
       * cheek (the approved's brightens toward the mouth, ours toward the back). The face carried dark pits of
       * 260 to the metre; their noise comes round every 0.192 m where a brick is 0.21 m long, so every face
       * showed one net of flecks. The speckle stands in their place. MEASURED on the far cheek at the hero lens
       * 2752 wide, lit, the approved, with the pits, with the speckle: a dot over the mean of the 3 by 3 round
       * it, spread 0.132, 0.057, 0.073; a course's face over the two beside it, spread 0.260, 0.106, 0.116. NOT
       * reached: the approved's broad soft stains; and the speckle is finer and denser than the approved's. */
      brickFace: {
        tones: [0.86, 0.32] as [number, number],
        burnt: [0.1, 0.8] as [number, number],
        grain: [0.75, 0.55, 14] as [number, number, number],
        speckle: [0.5, 250] as [number, number],
        /** The specks close to (Decision (680) point 3): grains in the clay, each a small round dot. The face is
         * a net of cells, speckle[1] to the metre. share: the share of the cells that hold a grain, over the
         * face as a whole (at most a half: they lie thick in some places and thin in others, by a slow noise of
         * drift turns to the cell). small, large: a grain's least and most radius, most grains near the least.
         * soft: the half breadth of its edge. All three in cells (a cell is 4 mm, so a grain is 1 to 2.6 mm
         * broad). Two grains of three are pale, the third dark and dark times as strong (BRICK_SPECK_DARK), and
         * speckle[0] is how much lighter a pale grain is than the face. Constants of the brick's
         * text (BRICK_SPECKS), no uniform. Before, the speckle was a noise's high and low places (200 to the
         * metre at 0.35), which at the 4K window read as a weave of small squares over every brick; the
         * approved's cheek has single pale grains on a smooth face, a dot or two of its picture broad, which
         * through our nearer lens is 1.5 to 2.5 mm. A first drawing at 2 to 5.4 mm, evenly spread, read as
         * dotted cloth: not kept. In the second round (Decision (698) point 5 (b)) the dark grains, which at a
         * half as strong read as single black dots, were eased to a quarter. MEASURED at the second round's
         * third drawing, hero lens 3840 wide, now over the head before the hearth was taken close to: the far
         * cheek 1.011 lit and 1.011 with the lamps out, the back's brick left of the flame 1.002 and 1.005.
         * NOT REACHED: the approved's grains lie thickest in the cheek's sooted bands and take the soot's dark
         * with them; ours lie thick and thin by a noise that knows nothing of the soot. */
        specks: { share: 0.5, small: 0.13, large: 0.33, soft: 0.1, drift: 0.045, dark: 0.25 },
        end: [0.5, 0.5] as [number, number],
        wander: [0.006, 7] as [number, number],
      },
      /** The firebrick's joints: their tone as a share of the brick's own, how wide of the joint's first width
       * (1 is 10 to 20 mm), and how much its edge stands out of the brick's face in the light. The joint is the
       * brick's own colour set darker, not the stone's dark mortar (that read as a hard grid here). It stood at
       * 0.72 with an edge of 0.003: the edge caught the fire and drew a pale line beside each joint on the back,
       * and on the cheek a joint's row stood at 0.70 of the brick's. The approved room's joints are dark lines.
       * At 0.45 with no lit edge the joint's row stands at 0.41 of the brick's and no pale line is drawn. With
       * the face pitted and paler the joints at 0.45 and 0.6 read thin and weak beside the approved's dark lines:
       * 0.3 and 0.85 then. MEASURED since on the far cheek at the hero lens, a bed joint's light over the face's
       * beside it: the approved 0.76 lit and 0.64 with the lamps out, ours at 0.3 only 0.27 and 0.17; and a bed
       * joint's breadth at half its depth over the course's height, by narrow upright strips at the approved's
       * own size, 0.068 against our 0.117. The approved's joints are shallower than ours were and narrower:
       * 0.65 and 0.5 now (0.80 and 0.066 by the same reads), the edge still unlit. A joint is drawn as its mean
       * over the dot of the picture it falls in, so it does not come and go as the lens moves. round: the radius of
       * a brick's corner where a bed joint and a head joint meet, metres. waver: how much a joint's depth and its
       * breadth waver along its length, shares either way, in places so many to the metre; the tone came from
       * 0.65 to 0.6 with it. MEASURED the same way, the approved, before, now: a bed joint's foot over the face
       * beside it at the tenth, the middle and the nine tenths of all dips 0.40 0.73 0.94, 0.67 0.77 0.93, 0.44
       * 0.76 0.95; the breadth over the course 0.068, 0.066, 0.078. NOT reached: the approved's joints are dark
       * in more places, and in line ours waver little. */
      brickJoint: { tone: 0.6, wide: 0.5, relief: 0, round: 0.008, waver: [0.55, 0.2, 9] as [number, number, number] },
      /** The dark paint: its colour, and its shine (the share of a light it gives back as a gleam, and how tight
       * the gleam is). The two were set together, once, for all the dark paint in the room. The shine stood at
       * 0.08, written in the rule, on a colour of 0.022, 0.023, 0.027: the window's bars, a pace from the tree,
       * gave the tree back as a broad brown gleam and read 0.094 lit and 0.081 with the lamps out (hero lens,
       * 2752 wide, the left stile) where the approved room's bars are near black (0.020, 0.021, and 0.012 with
       * the tree dark). The shine alone at 0.014 cured the bars (0.010, 0.009, 0.002) and showed what it had
       * stood in for: the cupboard's lower door (corner lens) fell from 0.0045 lit, 0.0032 tree dark and 0.0011
       * lamps out to 0.0021, 0.0018 and 0.0004, the approved 0.0056, 0.0067 and 0.0034. So the paint was too
       * dark and its gleam too strong. With the colour 2.5 times lighter: bars 0.021, 0.016 and 0.006; door
       * 0.0062, 0.0054 and 0.0010. Still short: the bars with the tree dark (half), the door with the lamps out
       * (0.29), both the rest light's, not the paint's. */
      darkPaint: [0.055, 0.0575, 0.0675] as Rgb,
      paintShine: [0.014, 30] as readonly [number, number],
      timber: [0.2, 0.11, 0.055] as Rgb,
      leather: [0.075, 0.042, 0.026] as Rgb,
      rug: [0.27, 0.138, 0.091] as Rgb,
      rugBlue: [0.025, 0.03, 0.07] as Rgb,
      frame: [0.012, 0.014, 0.02] as Rgb,
      linen: [0.42, 0.375, 0.325] as Rgb,
      /** The throw over the armchair's back, cream wool (a stand-in). */
      knit: [0.5, 0.44, 0.34] as Rgb,
    },
    /**
     * A bookcase: the thickness of a side and of a shelf board, the height of the cupboard under the shelves, the
     * number of shelves, the share of places left empty, and a book's thickness, its height as a share of the
     * shelf's, its depth, and the colours of the bindings.
     */
    bookcase: {
      side: 0.035,
      board: 0.03,
      cupboard: 0.92,
      /** The cupboard's doors (stand-ins): about how wide one is, how wide its frame is, and the knob's colour.
       * knobRound: how many steps round each of the knob's rounded edges; with 2 a knob is 5 steps a side and 300
       * triangles, where 3 made it 7 a side and 588 (Decision (817): the room's count at High stays inside its
       * bound with the eleventh fold of the drapes; a knob is 28 mm across). */
      door: 0.46,
      rail: 0.055,
      knob: [0.5, 0.33, 0.1] as Rgb,
      knobRound: 2,
      shelves: 4,
      gaps: 0.07,
      thick: [0.018, 0.04],
      tall: [0.55, 0.86],
      deep: [0.13, 0.19],
      colours: [
        [0.16, 0.03, 0.025], [0.1, 0.05, 0.025], [0.22, 0.15, 0.08], [0.03, 0.07, 0.04],
        [0.03, 0.045, 0.09], [0.28, 0.19, 0.1], [0.05, 0.04, 0.035],
        [0.2, 0.065, 0.025], [0.025, 0.04, 0.075], [0.035, 0.06, 0.03],
      ] as readonly Rgb[],
      /** Old bindings fade toward one brown. worn: that brown, as light as the first seven colours are in the
       * mean. toWorn: how far each colour goes toward it (0 keeps the colour, 1 is the brown alone). light: the
       * whole after that, as a share of what it was; at 1 the bindings stand at their own colours, since a
       * spine takes its light as colour and not as gleam. */
      worn: [0.152, 0.086, 0.057] as Rgb,
      /** The left case's own brown (row 138): its bindings fade toward this one, a drab, less red and less blue
       * than the other, so that its shelves stand in the approved pictures' colour under the wall's light it
       * now takes. The right case keeps the brown above. */
      wornLeft: [0.076, 0.085, 0.046] as Rgb,
      toWorn: 0.25,
      light: 1,
      /** A spine's own drawing, by rule. edge: the tone a rounded leather back falls to at its two edges (a cloth
       * back, which is flat, falls half as far). leather: the share of bindings in leather; the rest are cloth.
       * band: a raised band's breadth as a share of the book's height, how much lighter its upper side stands and
       * how much darker its lower. panel: the share of books with a title panel, its foot and its top up the
       * spine, its inset from each edge as a share of the spine's breadth, how far it covers the binding, a gilt
       * rule's breadth up the spine and the lettering's strength. labels: a dark leather label, a red one, and
       * the paper one of a cloth binding. gloss: a spine's own gleam, none on cloth, a little and tight on
       * leather.
       * sheet: the spines from a drawn sheet (Decision (680) point 1), made by pipeline/rooms/spines_sheet.py: 32
       * spines, a row of leather ones and a row of cloth ones, each with its tone (bands, cracks, ink, rubbed joints
       * and heads), its gilt (rules, tools, lettering that spells nothing) and its label. It stands in the place
       * of the rule's bands, panel, lettering and gilt bands; the rounded back, the gleam and each book's own
       * colour stay the rule's. files: the size read until the scene tells the room its level; from then on
       * materialSets' for the level (0: no file, the rule). cells: how many spines across the sheet and up it.
       * inset: the margin about a spine in its cell, as a share of the cell's breadth and height. gold: the
       * colour of the sheet's gilt, paler and lighter than the rule's bands (S1e's lettering on its dark blue
       * spines stands 13 to 18 times over the binding, read in linear light; the rule's gilt stood 2.6 times over
       * ours). gilt: how far it covers the binding. If the file does not come the spines are drawn by rule as
       * before. */
      spine: {
        sheet: { files: 1024 as 0 | 1024 | 512, cells: [16, 2] as [number, number], inset: [0.0625, 0.015625] as [number, number], gold: [0.48, 0.36, 0.18] as Rgb, gilt: 0.85 },
        edge: 0.55,
        leather: 0.6,
        band: { wide: 0.014, light: 0.35, shade: 0.3 },
        panel: { share: 0.6, from: 0.64, to: 0.79, inset: 0.1, over: 0.85, rule: 0.008, letters: 0.3 },
        gloss: { cloth: 0, leather: 0.02, power: 40 },
        labels: [[0.035, 0.022, 0.018], [0.11, 0.02, 0.016], [0.13, 0.09, 0.045]] as readonly Rgb[],
      },
      /** The cupboard doors' shade, by rule: the sunk panel's tone and the raised frame's, the contact shade the
       * frame lays on the panel at its inner edge (its depth there, its reach in metres), and the top rail's own
       * shade under it (its depth, its reach). */
      doorShade: { panel: 0.93, rail: 1.08, contact: 0.4, reach: 0.02, under: 0.25, underReach: 0.06 },
      /** The gilt bands across a spine: one every so many metres up the book, so many metres broad, of this
       * colour, laid over the binding by this share, and on this share of the books only. Before: every 0.091 m,
       * 0.009 m broad, [0.45, 0.3, 0.1] by 0.7, on every book. */
      gilt: { every: 0.13, wide: 0.005, colour: [0.27, 0.18, 0.06] as Rgb, over: 0.5, share: 0.5 },
      /** The left bookcase stands out of the bake (kit/REQUESTS.md row 138). Its paint and its books take the baked
       * light of the left wall beside them, at their own height: the wall is read so far before the case's front
       * (before, metres), and the case takes this share of it (share), since the wall is turned to the window and
       * the tree more squarely than the case's front is. A rule, not the bake's truth: at the next bake the case's
       * own front goes on the sheet and this goes. The gleam stays the rule's. */
      beside: { before: 0.2, share: 1.33 },
      /** The left case's own paint (the right case keeps the room's dark paint until its own row). */
      paint: [0.061, 0.076, 0.077] as Rgb,
      /** The right case's own paint (row 149): warmer than the room's dark paint, less green and much less blue,
       * as the approved room's cupboard beside the tree stands warm where ours stood grey. It is darker than the
       * room's paint because the case now takes the tree's light by its share. */
      paintRight: [0.052, 0.0495, 0.04] as Rgb,
      /** The right case beside the tree (row 149): its books and its paint take the tree's light, the rule's
       * point and its bounce, by this share. A rule, not the bake's truth: at the next bake the case's own front
       * goes on the sheet and this goes. lightRight: the level of the right case's bindings, as light is the left's, the hue kept. */
      besideTree: { share: 2 },
      lightRight: 1,
      /** The light that reaches into a shelf of the right case falls with the way in from the case's front: whole
       * up to `from` metres in (the books' fronts stand before it), down to `share` of it from `to` metres in on
       * (the back panel stands behind it). The rule knew no shade inside a shelf, and a gap between books read as
       * lit paint: the back stood at 16.2 11.6 5.9 of 255 in the top opening at the hero lens where the approved
       * room's has 6.6 7.3 3.3. A rule, not the bake's truth. It stands in the text as a constant. */
      insideRight: { from: 0.06, to: 0.3, share: 0.55 },
      /** The right case's front faces over the cupboard (its two sides' fronts, the shelf boards' fronts, the
       * head): the paint's own value there, by height. 1 at the cupboard's top, rising over `over` metres to
       * `gain` above. Ours stood flat at 19 to 22 of 255 (red, the hero lens) from the head down to the second
       * board and rose only under it toward the cupboard's 35, where the approved room's stile stands near level
       * at 29 to 36 and its boards' fronts at 42, in all three of its states; so the case read as one dark mass
       * and not as joinery round dark openings. boards: the shelf boards' fronts stand lighter than the sides'
       * by this much again (a shelf's edge wears paler than a stile; the approved's board stands at 1.26 times
       * its stile, and the lead's bound is 1.3). A rule, not the bake's truth. Constants of the text. */
      frontRight: { over: 0.81, gain: 1.6, boards: 1.25 },
      /** The right case's joinery as the approved room's stands, measured at the hero lens: its stile reads 9
       * columns of 1600 where ours read 4, its boards' fronts 9 rows where ours read 6, and its head with the
       * crown 43 rows where ours read 13. stile: how broad a face stile is across the front of each side, and
       * stileDeep how thick, metres (the side board behind it keeps its own breadth). lip: how tall a shelf
       * board's front is, a nosing that hangs under the board, and lipDeep how thick. crown: the moulding at the
       * head, stepped forward only: under, how far its lowest band hangs under the head; steps, from the lowest
       * up, each the height its top stands over the case's own top and how far it stands out before the front. */
      joineryRight: {
        stile: 0.068, stileDeep: 0.02, lip: 0.045, lipDeep: 0.012,
        crown: { under: 0.045, steps: [[-0.015, 0.012], [0.02, 0.03], [0.06, 0.05]] as readonly (readonly [number, number])[] },
      },
      /** The right case's head as one moulding (Decision (901) point 5; on at every level by the lead's ruling,
       * Decision (1039) point 1, as its second drawing stood), in place
       * of the crown's three flat steps, whose undersides stood as two black lines along it. From below up: the
       * head board (the crown's lowest band, as it stood), a lower fillet, a hollow, an upper fillet. ease: how
       * broad the face aslant is that eases an arris (the head board's, the fillets', the stiles' inner ones),
       * metres. fillet: how far under the case's top the lower fillet begins, how tall it is and how far it
       * stands before the front. cove: the hollow's height, how far it carries the moulding out, and how many
       * faces draw it (their normals turn smoothly, so it reads as one curve). cap: the upper fillet's height
       * and how far it stands before the hollow's top. bead: a narrow step round the opening, inward of the
       * stiles and under the head: how broad it is and how far its face is set back behind theirs. Both ends
       * are cut square. Off by its word gives the head as it stood, span for span.
       * even (Decision (1022) point 2, drawn behind the same word): the approved crown is evenly dark and tells
       * its steps by fine dark lines, where the rule's light by each face's own turn gave the hollow and every
       * face that looks down 1.25 to 1.4 times the fronts. turn: the share of its own turn a face of the head
       * keeps for the light; the rest it takes as the front beside it does (1 is the rule as it stood, 0 the
       * front's light on every face). line: in each inner corner of the head (under the lower fillet, under the
       * upper fillet at the hollow's top, under the head board's lip) a line of shade so tall, metres, down from
       * the corner, and how much of the paint's value it takes. The bead is no shelf board: it keeps the
       * stile's value and not the boards' lighter one. Constants of the text. turn stood at 0.25 in the first
       * drawing: with the lamps out, when the tree lights the head from below, each eased arris then stood 1.3
       * to 1.4 times its face (MEASURED Dec 17 down 15 bands of columns at the nearest frame), a pale hair along
       * every step; 0.05 since. The bead's underside is no face of the head and keeps its own turn. Open and not
       * called done: the lines between the faces are wider and darker than the approved's, and the paint a warmer
       * brown. */
      mouldedRight: { on: true as boolean, ease: 0.004, fillet: [0.03, 0.012, 0.02] as [number, number, number], cove: [0.05, 0.03, 8] as [number, number, number], cap: [0.028, 0.006] as [number, number], bead: [0.012, 0.008] as [number, number], even: { turn: 0.05, line: [0.003, 0.5] as [number, number] } },
      /** The right case's shelves as they are dressed (the approved room's stand with gaps, leaning books, flat
       * piles and a frame, where ours stood packed book by book), from the lowest shelf up, each from its left
       * end to its right. A piece is: run, upright books up to this share of the shelf's clear breadth; lean, so
       * many books leaning on the run before them; dark, so many upright books in the one dark cloth (the approved
       * room's third shelf holds a row of blue black books that read as dark as the shelf behind them); pile, so many books lying flat, spines to the front; skip,
       * nothing up to this share; frame, the one picture frame. What a shelf does not name stays empty.
       * The stone breast hides the left 0.30 of the case's breadth from the first view (0.40 at the mantel's
       * height), so each shelf's open part and the frame lie right of that.
       * warm: which of the bindings' colours a leaning or a lying book takes (the two reds, the brown and the two
       * tans: the approved room's piles are tan and brown and its leaning book red brown).
       * lean: how far a leaning book leans from upright, degrees. pile: a lying book's length from and to and its
       * breadth into the shelf, metres. frame: its breadth and height, its moulding's breadth, its thickness, how
       * far behind the books' line it stands, how far it leans back (degrees), and the colours of the moulding,
       * the mount and the print. */
      dressRight: {
        shelves: [
          [['run', 0.36], ['lean', 2], ['pile', 4], ['run', 0.9]],
          [['run', 0.3], ['skip', 0.4], ['frame', 0], ['skip', 0.64], ['dark', 3], ['run', 0.78]],
          [['run', 0.74], ['pile', 3]],
          [['run', 0.54], ['lean', 1], ['pile', 3]],
        ] as readonly (readonly (readonly ['run' | 'dark' | 'lean' | 'pile' | 'skip' | 'frame', number])[])[],
        lean: 17,
        warm: [0, 1, 2, 5, 7] as readonly number[],
        dark: [0.03, 0.034, 0.052] as Rgb,
        pile: { long: [0.2, 0.25] as [number, number], deep: 0.15 },
        frame: { wide: 0.17, tall: 0.22, rim: 0.022, thick: 0.018, behind: 0.02, back: 8, wood: [0.06, 0.04, 0.022] as Rgb, mount: [0.3, 0.26, 0.19] as Rgb, print: [0.12, 0.1, 0.075] as Rgb },
      },
      /** The left case's shelves as they are dressed, by the same pieces as the right's (dressRight says what a
       * piece is, and its lean and its piles' measures serve here too): the approved room's
       * left case stands in groups with open shelf between them, three books lying under a run's foot on its two
       * lower shelves and its two upper shelves nearly full, where ours stood packed book by book from end to end.
       * The first view sees the right quarter of the case's breadth only (from about 0.74 on), and that quarter is
       * laid as the approved room's is; the rest is laid in the same manner, since a visitor who turns sees it.
       * warm: which of the bindings' colours a leaning or a lying book takes here (the brown, the two tans, the
       * dark grey and a green: the approved room's left piles are brown, tan and a grey green, and none is red).
       * tone: the share of their own colours the left case's bindings stand at. It is 1, their own colours: at a
       * third down (0.667) the lowest shelf's books hardly parted from the case's back in the first view. */
      dressLeft: {
        shelves: [
          [['run', 0.2], ['lean', 2], ['skip', 0.34], ['pile', 4], ['run', 0.62], ['skip', 0.72], ['pile', 3], ['run', 0.97]],
          [['run', 0.12], ['pile', 3], ['skip', 0.3], ['run', 0.56], ['lean', 1], ['skip', 0.66], ['run', 0.765], ['lean', 1], ['skip', 0.805], ['pile', 3], ['run', 0.985]],
          [['run', 0.3], ['lean', 1], ['pile', 3], ['skip', 0.5], ['run', 0.97]],
          [['pile', 3], ['run', 0.44], ['skip', 0.5], ['run', 0.985]],
        ] as readonly (readonly (readonly ['run' | 'lean' | 'pile' | 'skip', number])[])[],
        warm: [1, 2, 6, 5, 3] as readonly number[],
        tone: 1,
      },
    },
    /** The window's panes, counted in the approved room: so many across, so many rows (half of them in each of
     * the two sashes), and how tall the meeting rail between the sashes is, metres. */
    panes: { across: 4, rows: 4, rail: 0.056 },
    /** The two sashes of the room's own window, measured on the approved room's bars at the hero lens (2752 wide):
     * its bars read 9 to 11 px where a pane's pitch is 110 px across and 176 px down, its meeting rail 21 to 22 px,
     * its lowest rail 26 to 28 px; ours before read 15 to 16 px on a pitch of 129, and 27 to 30 px at the rail.
     * stile: how wide a sash's two upright sides are, metres. top, meeting, bottom: how tall the upper sash's top
     * rail is, each sash's rail where the two meet, and the lower sash's foot rail. bar: how wide a glazing bar's
     * face is and deep: how far it stands off the glass. upper, lower: each sash's back and front, metres behind
     * the wall's inner face; the upper one hangs behind the lower, as a sash window's does. latch: how wide, tall
     * and deep the catch on the lower sash's top rail is.
     * edge: the pale line at a pane's left side, foot and head, the night's light on the glass's rim. Measured on
     * the approved room at the hero lens, 2752 wide: 2 px broad where a bar is 9 to 11, its middle 113, 176, 219
     * lit, 152, 197, 239 with the lamps out and 108, 171, 217 with the tree dark, on a pane of 26, 58, 93. wide:
     * its breadth; deep and proud: how far behind the bars' face it begins and how far before it it ends, metres;
     * colour: its light, at the window's own level, not lit by the room. keeps: the shares of the left line's
     * light that the head's line and the foot's keep (Decision (438) point 1): the approved's line is strong
     * down a pane's left side alone and faint at its head and foot. At 1 and 1 the three lines are one colour,
     * as they were, and the picture is the same to the byte. MEASURED at the first view, lit, 1600 by 893, the
     * line's peak next to a bar over the pane's inside, the approved's three states, ours before and ours now:
     * the head 1.65, 1.84, 2.00 against 8.31 and 1.98; the foot 2.70, 1.77, 2.89 against 4.90 and 2.64; the left
     * side 8.23, 8.40, 8.74 against 7.77 and 7.84. Four reads set the head's share; the foot's stood at the first. */
    sash: {
      edge: { wide: 0.0036, deep: 0.002, proud: 0.0004, colour: [0.128, 0.34, 0.61] as Rgb, keeps: { head: 0.3, foot: 0.45 } },
      stile: 0.03, top: 0.045, meeting: 0.045, bottom: 0.06, bar: 0.018, deep: 0.014,
      upper: [0.07, 0.05] as [number, number], lower: [0.034, 0.012] as [number, number],
      latch: [0.06, 0.012, 0.02] as [number, number, number],
    },
    /** The night outside: the sky high and low, the snow on the ground, and how bright a flake is. The sky stands
     * toward green blue, as the approved room's glass does (its red, green and blue lie as 0.06, 0.26, 0.68 on the
     * glass alone with the tree dark).
     * trees: the far trees' colour, how high their line stands in the view (a share of its height), how soft the
     * line's edge is and how much of their dark shows: in falling snow the line is soft and half gone. firs: the
     * tall firs that stand out of the line as dark masses, each: where it stands across the view (0 its left side,
     * 1 its right), how much taller than the line (a share of the view's height), how wide at its foot (a share of
     * the view's width). The hero lens sees the view from 0.27 to 0.56 across and from 0.26 to 0.83 up, so the
     * first fir stands in the middle of the window there, as the approved room's dark mass does. snow: how much
     * of the snow on the boughs shows in the trees' dark.
     * groundLay: how high the snow on the ground stands at the view's left side and at its right (shares of its
     * height; in the approved room it shows low in the right panes and not in the left), and how soft its edge is.
     * haze: the snow in the air between the glass and the trees, its colour, how much of it lies high in the view
     * and low in it, how uneven it is (0 is even), how many drifts lie across the view and up it, and how soft a
     * drift's edge is (0.5 is as soft as the noise itself), and middle, the noise's level a drift's edge lies
     * round: 0.5 is the noise's own middle, as much drift as dark; over it the drifts are fewer and brighter
     * against a broader dark, as the approved room's night is (its middle lies nearer its dark end than its
     * bright one).
     * Fitted to the approved room's glass with the tree dark, on the glass alone (the panes' own rects, the bars
     * left out), the hero lens: the night's darkest tenth 0.038, its middle 0.066, its brightest tenth 0.113, and
     * the brightest block of 24 pixels over the darkest 5.9. Before: one even fall of blue from the top down,
     * 0.044, 0.080, 0.095 and 3.8.
     * flakes: three sizes, the near ones large and few. For each: how many cells lie in a metre, the share of the
     * cells that hold a flake, a flake's radius as a share of its cell, and its light. Before, 1305 flakes lay in
     * a square metre (cells of 14, 24 and 40 a metre, 0.55 of them filled), each with a hard rim; then 771, round
     * and near alike.
     * flakeForm: no two flakes are alike. unlike: how unlike the flakes of one size are in size and light (0: all
     * alike; at 1 most are small and a few large). long: how long a flake may be against its breadth, each turned
     * its own way. streaks: the share of the flakes caught as short streaks along their fall, and streak: how long
     * such a one is against its breadth.
     * Fitted to the approved room's glass with the tree dark, the hero lens at 2752 pixels wide: 27.8 flakes in
     * 10,000 pixels of glass, a flake's middle size 16 pixels, 6.5 per cent of the glass under flakes, the glass's
     * red, green and blue as 0.056, 0.264, 0.680. Before: 35.6, 25 pixels, 13.7 per cent, 0.096, 0.275, 0.628.
     * MEASURED AGAIN with the panes' pale lines drawn, on rects that keep clear of them and of the bars, the tree
     * dark, the hero lens at 2752: the approved night's darkest tenth 0.0380, its middle 0.0657, its brightest
     * tenth 0.1128, of blocks of 24 pixels the 95th over the 5th 3.37; 27.8 flakes in 10,000 pixels, middle size
     * 16, 56 over 40 pixels, 6.49 per cent of the glass under flakes. Ours stood at 0.0386, 0.0616, 0.0793 and
     * 2.60 (too even, no bright drifts); 26.9 flakes, 18 pixels, 79 over 40 pixels, 7.66 per cent. Now, with
     * fewer and brighter drifts and the two larger sizes of flake a fifth smaller: 0.0372, 0.0705, 0.1109 and
     * 3.58; 25.8 flakes, 17 pixels, 62 over 40 pixels, 6.47 per cent. Not reached: the middle stands 7 per cent
     * over, and where the bright and the dark lie pane by pane is ours, not the approved's.
     * haze.streaks: the haze's finer unevenness, long along the snow's fall: how many streaks lie across the view
     * and up it, and how deep they are as a share of the haze, up and down alike.
     * fineSnow: the fine snow far behind the three sizes, a kind of its own told the same four ways (cells in a
     * metre, the share of them filled, a flake's radius as a share of its cell, its light): many, small and faint.
     * It is not one of the three sizes and is not counted with them. 1822 lie in a square metre.
     * MEASURED on the glass alone, the hero lens, the approved, ours before and ours now: the grain of the night
     * off the flakes (the spread of the light over its local middle) 0.233, 0.072, 0.134; fine faint flakes in
     * 10,000 pixels 30.9, 5.1, 19.0; a flake's length over its breadth 1.36, 1.19, 1.27 (flakeForm.long came from
     * 1.35 to 1.7); the night's middle 0.0651, 0.0706, 0.0671 (the haze's colour came down by 0.92). The darkest
     * tenth 0.0374, 0.0374, 0.0384 and the brightest tenth 0.1073, 0.1109, 0.1020 moved off. In cells of 64 a
     * metre at a radius of 0.2 the fine snow stood in rows: a flake had 0.36 of its cell to stray in. Here it
     * has 0.55. NOT reached: the grain and the fine flakes stand at about three fifths of the approved's, and the
     * fine kind alone, made six times brighter, still shows short runs of three to five flakes on a line.
     * THE WINDOW'S MEND (Decisions (435) point 2 and (440)), at the first view, lit, 1600 by 893, the twelve panes'
     * boxes, the approved, ours before and ours now, all MEASURED: flakes in 10,000 pixels 28.3, 31.3, 27.6; a
     * flake's peak over the night in the middle 8.4, 10.6, 8.5 and at the ninth 15.3, 21.1, 17.5; the grain 0.233,
     * 0.138, 0.173; fine faint flakes in 10,000 pixels 30.9, 16.7, 29.5; the night without flakes 0.0651, 0.0543,
     * 0.0548. What moved: flake from 0.9 to 0.62, the largest size's own light from 1 to 0.9, the three shares
     * down by a twentieth, the fine snow from 0.55 of its cells at a light of 0.15 to 0.9 at 0.19 (1822 in a square
     * metre, from 1114). The streaks' depth did not move: it was tried at 0.9 in read 3, broke the two bounds of
     * the form (no deeper than the drifts, the haze never over the whole night) and stands at 0.5. NOT reached:
     * the grain's bar of 0.18, missed by 0.007 and taken there by the lead's word. The grain in that measure
     * follows the number of fine flakes: brighter fine snow is counted among the flakes and leaves the grain. The
     * cells stay at 45 a metre. */
    outside: {
      skyHigh: [0.0084, 0.042, 0.11] as Rgb,
      skyLow: [0.0126, 0.058, 0.147] as Rgb,
      ground: [0.04, 0.105, 0.21] as Rgb,
      trees: {
        colour: [0.01, 0.03, 0.06] as Rgb, line: 0.5, soft: 0.08, dark: 0.6,
        firs: [[0.4, 0.42, 0.07], [0.29, 0.2, 0.05], [0.53, 0.14, 0.06], [0.72, 0.3, 0.07]] as [number, number, number][],
        snow: 0.5,
      },
      groundLay: { left: 0.18, right: 0.45, soft: 0.025 },
      haze: { colour: [0.0432, 0.1776, 0.3864] as Rgb, high: 0.41, low: 0.17, uneven: 0.85, drifts: [13, 9] as [number, number], edge: 0.3, middle: 0.6, streaks: [60, 9, 0.5] as [number, number, number] },
      flakes: [[8, 0.285, 0.08, 0.7], [15, 0.43, 0.08, 0.85], [28, 0.76, 0.088, 0.9]] as [number, number, number, number][],
      fineSnow: [45, 0.9, 0.14, 0.19] as [number, number, number, number],
      flakeForm: { unlike: 1, long: 1.7, streaks: 0.05, streak: 2.6 },
      flake: 0.62,
      /** How far a flake falls in a second, in metres. */
      fall: 0.35,
      /** The night's fall with height (Decision (265) point 3): its light at the head of the view and at its
       * foot, as shares of what the rest gives, even between. The approved room's panes are lighter in the upper
       * sash than in the lower; ours rose toward the sill, where the snow on the ground lies. MEASURED at the hero
       * lens, lit, in one box on the panes with their bars, the blue of 255 by thirds from the head down: the
       * approved 125 118 104, ours before 115 110 121, ours now 129 112 108; the box's mean stood at 32.0 74.3
       * 115.4 and stands at 32.3 74.9 116.2. Four reads set the two numbers. */
      nightFall: { head: 1.68, sill: 0.19 },
    },
    /** The tree's lights mirrored in the window's glass, by rule (the room is not told where each bulb hangs): so
     * many lights on a cone at the tree's place, from so high (foot) to so high (top), so wide at the foot
     * (radius), each a soft disc of this radius (disc), all in metres. light: a bulb's own light, as a count of
     * the strand's colour at the level the room is told. gives: the share of a light the glass gives back seen
     * straight on; seen aslant it gives back more, by the rule for glass. glass: how far behind the wall's inner
     * face the glass lies. A count of 0 draws none.
     * The approved room's mirrored lights are many small points; ours stood as few broad discs (150 of radius
     * 0.011, the cone's top at 2.0). MEASURED at the first view, the view's own lens, enlarged to the approved
     * picture's 2752 wide, in the panes the armchair does not stand before, warm spots (red over blue, lighter
     * than 0.08 of scene light): the approved 19 spots, a middle breadth of 4.1 px, 0.25 of a hundred of the
     * glass read; ours before 15, 9.8 px, 0.48; ours now 37, 4.4 px, 0.25. The top stands at the 7.5 ft tree's
     * own height, so the points reach over the meeting rail as the approved's do. */
    glassLights: { count: 300, foot: 0.4, top: 2.3, radius: 0.7, disc: 0.005, light: 200, gives: 0.04, glass: 0.055 },
    /** The flames: how bright the core is, and its colours from the core to the edge. The core stood at 1, 0.82,
     * 0.45 and the body read yellow where the approved lit picture's is white at its heart: 1, 0.92, 0.72 now. */
    flame: {
      bright: 6,
      core: [1.0, 0.92, 0.72] as Rgb,
      edge: [1.0, 0.3, 0.04] as Rgb,
      ember: [1.6, 0.35, 0.05] as Rgb,
      /** A flame is white only where it is thick; the thin of a tongue, its flanks and its tip, is orange with the
       * brick seen through it and has no outline of its own. deep: how far inside a tongue its white body begins,
       * metres across, at the evening's breadth. strong: how strong the flame is just outside that body, a share
       * of the body's light; from there it falls evenly to nothing at the tongue's edge. white: how much deeper
       * than its outline the body is white and not yellow, metres. rim: what the body's own rim keeps of its light. */
      thin: { deep: 0.012, strong: 0.25, white: 0.06, rim: 0.6 },
      /** The licks: slim flames that rise out of the fire between and beside its points and part from it. ground:
       * the breadth of ground one lick rises over, metres. long: a lick's length, a share of its sheet's height.
       * slim: its half breadth over its length (a lick shorter than thin.deep over slim, 0.16 m here, is thinner
       * than thin.deep and so never white: it is orange with a yellow heart). rate: how many
       * lives a lick has a second on the app's clock; in each it grows from nothing, climbs and thins to nothing.
       * from, climb: how high over the sheet's foot it is born and how far it climbs in one life, shares of the
       * sheet's height. A long of 0 draws none. */
      licks: { ground: 0.03, long: 0.5, slim: 0.075, rate: 1.2, from: 0.05, climb: 0.55 },
      /** The licks lean: how far out from the flame's middle a lick stands at its sheet's top (a share of the
       * sheet's half width), and how far it sways to a side as it climbs (the same share; the sway changes with
       * the height, so a lick curls). */
      lean: { out: 0.35, sway: 0.5 },
      /** A sheet's outline: gathered at its foot and swelling over the wood. The share of its full breadth it has at
       * its foot, the share of its height at which it has all of it, and the share of its half breadth over which it
       * fades to nothing toward its own side. Read off the approved lit picture at full size: the white body is a
       * sixth as broad one step over its foot as where it is broadest, at 0.35 of the mouth's height, which is a
       * quarter up a tall sheet. */
      form: { foot: 0.1, swell: 0.25, side: 0.2 },
      /** No tongue reaches the firebox's head: the highest may end so far under it (a share of the mouth's height;
       * the approved lit picture's highest tongue ends 0.15 under), and a tongue fades to its point over so much
       * of its sheet's height. */
      reach: { under: 0.12, fade: 0.1 },
      /** How the flame stands in its sheet. broad: the breadth its tongues stand inside, 1 as it was first drawn.
       * cools: the share of its white heat the body loses by the sheet's top, so its points are orange. */
      broad: 1.25,
      cools: 0.35,
      /** How hard the flame's outline is. edge: over what share of a sheet's half breadth a tongue comes on from
       * its side (less is a harder side). It stood written in the rule at 0.3 and the flame read as soft yellow
       * sheets with the brick seen through them; the approved's has a hard outline. */
      sharp: { edge: 0.05 },
      /** fine: how fine across a sheet the noise is that sets where under the head a tongue ends (reach). */
      rise: { fine: 10 },
      /** The flame is a gathering of tongues, each a leaf that stands on the wood; a tongue's own thin edge is its
       * orange (thin above). ground: the breadth of ground one large tongue stands on, and one
       * small one, metres. tall: the tallest large tongue and the tallest small one, shares of the sheet's height.
       * broad: how fast a tongue's half breadth grows down from its point, metres a metre. turns: how late a
       * tongue's side turns in to its point (at 2 evenly from foot to point; over 2 it stands upright longer and
       * turns in near the point). At its foot a tongue is twice broad over turns of its own height broad (0.24
       * here), so a small tongue has the form of a large one. sinks: the least share of its height a tongue sinks to.
       * rate: how fast a tongue grows and sinks, a second, on the app's clock. MEASURED at the hero lens on five
       * moments, lit: a point's breadth half way down its free height over that height 0.40 to 0.63 (the approved's
       * 0.63), and the white body's upper outline in 5 to 7 points where the approved's shows 8. */
      tongues: { ground: [0.042, 0.03] as [number, number], tall: [0.533, 0.249] as [number, number], broad: 0.55, turns: 4.5, sinks: 0.9, rate: 3 },
      /** The flame's sheets as they stand at the evening setting of the lamps, each by shares of the plan's firebox,
       * so a move of the plan carries the fire: how wide of the firebox's width, how high of its height from the
       * slab to its head, where its middle stands across (0 the left side, 1 the right), how high its foot stands
       * over the slab (share of the height), how far it stands before the firebox's back (share of its depth), and
       * its turn. Read off the approved lit picture at full size: the white body of the fire is 0.43 of the mouth
       * wide and 0.52 of it high, its top 0.35 of the height under the head and its foot 0.13 over the slab, and
       * the tongues reach to about a sixth under the head. A sheet's white body is near 0.45 of the sheet wide and
       * its lower half high, so the sheets are larger than the body they make. The two tall sheets overlap, so
       * their bodies read as one whose middle stands within 0.03 m of the fire's own middle. The third is a tongue
       * of the same fire at the logs' right ends, its foot under the logs' top, where the picture's licks up
       * between them; all three stand on the logs and move with the fire. */
      sheets: [
        { wide: 0.54, high: 1.15, across: 0.44, foot: 0.12, before: 0.825, turn: 0, onLogs: true },
        { wide: 0.46, high: 0.95, across: 0.57, foot: 0.12, before: 0.775, turn: 0.35, onLogs: true },
        { wide: 0.16, high: 0.36, across: 0.79, foot: 0.18, before: 0.8125, turn: -0.3, onLogs: true },
      ],
      /** The flame's size at the evening setting of the lamps and above, and with the lamps out, as a share of the
       * sheets' size above. A flame does not grow when the lamps are turned up past evening. lowWide: the share of
       * its evening breadth a sheet keeps with the lamps out, on the same line as its height. The approved lights
       * out picture has one slim flame whose top stands at half the mouth's height: about four fifths as high as
       * the lit body from the same foot, and a sixth to three tenths as broad. low stood at 0.8 and the flame
       * stood 125 rows over the logs at the hero lens 2752 wide where the approved's stands 73 (MEASURED, light
       * over 0.2): 0.6 now and 73 rows, 0.57 tried first and 66. The flame's colour as it stands now is 237, 172,
       * 93 where the approved's is 241, 182, 119, and its white share 0.25 on 0.32. */
      evening: 1,
      low: 0.6,
      lowWide: 0.25,
      /** lowSlim: the share of its sheet's slimming a tongue takes in its own form with the lamps out. At 1 a
       * tongue slims as its sheet does and the low fire is thin needles side by side; at 0 a tongue keeps the
       * evening's form and the low fire is a short cone. lowTall: the share of its sheet's height the tallest
       * tongue of a low fire reaches (tongues.tall's first at the evening). MEASURED with the lamps out at the hero
       * lens 1600 wide, light over 0.2: the flame 46 dots high and 17 broad where the approved's is 46 and 25; its
       * white body's breadth half way down its free height over that height 0.21 (the approved's 0.17). Read
       * before: at 0 and 0.533 it stood 33 high and 0.53; at 1 and 0.533, 26 high in three needles. */
      lowSlim: 0.5,
      lowTall: 0.65,
      /** What the flame keeps of its own brightness with the lamps out, on top of the fire's low share: a low fire
       * is small, not dim. The approved lights out picture has a small flame with a white heart. From the evening
       * setting upward nothing is added. */
      lowGlow: 0.22,
    },
    /**
     * The mantel's candles, stand-ins: a strength of 0 is no candles. Where they stand along the mantel (0 its left
     * end, 1 its right), how far out from its middle, how far their light
     * reaches in metres, its colour on the stone, and the colour of the flame itself.
     * A candle's light does not follow the lamps' level: it stands at every setting as it stood at the evening
     * setting, and is out with the lamps out. wake: the lamps' light, as the room draws it, by which the candles
     * stand whole; under it they come up by a smooth step (the dimmest setting of the lamps is 0.029).
     * strength and reach: 19.5 and 0.19, fitted again once the stone's own share of the lamps stood at 0.83
     * (baked.stoneLamps). They stood at 12.3 and 0.24. Read at the corner lens, 1600 wide, on strips 40 pixels high counted up
     * from the mantel's top, over each pair and between the pairs: the second strip (40 to 80) and the third (80 to
     * 120), where there is stone in both pictures. The approved: 0.350, 0.343 and 0.138 between on the second, 0.171,
     * 0.164 and 0.108 on the third. A shorter, stronger light (32 and 0.15) was tried for the second strip alone and
     * taken back: it brought between the pairs to 0.133 but left the third strip at 0.141, 0.104 and 0.062 and
     * washed the stone behind the flames pale in a low band. Not reached, and not these two numbers' to reach: the
     * breast has too little light of its own over the mantel (with the candles' light off the second strip reads
     * 0.047, 0.030 and 0.033). The fit is made again on both strips together when that is cured. The first strip
     * holds the candles themselves and waits for the greens.
     * THE FIT MADE AGAIN, on the two strips, pairs and between, in the two states with the lamps on, by trials
     * drawn and read (12.3 and 0.24, 17.5 and 0.19, 19.5 and 0.19, 19.5 and 0.20, 21 and 0.18): the squares of
     * the twelve boxes fall from 0.0111 to 0.0077 at 19.5 and 0.19. Lit, ours then reads 0.376, 0.315 and 0.184
     * between on the second strip and 0.191, 0.153 and 0.101 on the third. Not reached: between the pairs the
     * second strip stays over (0.184 on 0.138), the right pair stays under the left where the approved's two
     * are alike, and the first strip behind the right pair's flames is paler than before. A shorter reach takes
     * light off the stone higher up, which the stone's share of the lamps then has to carry.
     */
    candles: {
      strength: 19.5,
      wake: 0.02,
      along: [0.1, 0.27, 0.73, 0.9],
      out: 0.02,
      reach: 0.19,
      colour: [1.0, 0.56, 0.3] as Rgb,
      /** onStone (Decision (527) 6): the stone above the beam under the candles' light, at the first view. The
       * wall's stone and its mortar take the candles by numbers of their own, constants of the room's text; all
       * else (the fir, the beam, the wax, the glass) takes them by strength and reach above, unmoved.
       * share: the stone's share of the strength. reach: the stone's own reach, under half the way between the
       * pairs as the candles' reach is. MEASURED at the first view, window 1440 by 900, by bands of 20 rows up
       * over the left pair: the approved 0.222, 0.170, 0.100, 0.073, 0.061; ours stood 0.370, 0.275, 0.176,
       * 0.104, 0.076 and stands 0.191, 0.160, 0.105, 0.069, 0.053.
       * turned: what a stone's face turned from a candle keeps of its light (all else keeps 0.3, as the stone
       * did): the candles stand low and near the wall, so their light rakes it, and with little kept a stone's
       * own relief models its face.
       * bed: the mortar's share of what the stone takes of a candle, down in its hollow: it takes the stone's
       * share and then this, so 0.225 of a candle's whole light (of the room's light it keeps
       * stone.rounded.bedLight). It stood at 0.2 while the mortar was dark; with the joints filled and the
       * mortar lighter (stone.rounded, Decision (549)) it is 0.45, so the mortar under the candles stands by its
       * stones as it does up the breast (0.60 of them in the box's lowest third, 0.66 in its top third). The
       * stone's own take of a candle (share, reach, turned) is not moved. */
      onStone: { share: 0.5, reach: 0.21, turned: 0.1, bed: 0.45 },
      flame: [1.0, 0.84, 0.55] as Rgb,
      /** The wax of a candle's stick: a cream, so that with the candles out it takes the room's light as a pale
       * thing does. Read mid stick at the hero lens, 2752 wide, on the left pair's tall candle and the right pair's:
       * with the lamps out the approved has 0.060 and 0.144, the old grey brown wax had 0.010 and 0.039, this 0.029
       * and 0.104. Not reached: the wax is not in the bake and takes the tree's light by rule only. */
      wax: [0.8, 0.74, 0.6] as Rgb,
      /** waxGlow: the light a flame sends into its own wax. A floor down the whole stick, wherever the candles
       * burn; the glow at the stick's own top rim; and the reach, metres, over which the glow falls by the same
       * share each time (to 0.37 of itself), so it is whole at the top of the stick and down to the floor half
       * the way down the tallest. waxGlowColour: its colour, deeper than the candles' own, light gone through wax.
       * waxTakes: the share of the candles' light the wax takes on its skin. At nothing: any share lights a
       * stick's foot more than its middle (the three other candles stand nearer the foot than the stick's own
       * flame does), and the approved shows no stick so.
       * waxOfLamps: the share of the lamps' light the wax takes (Decision (604) 1). The approved's stick is the
       * colour of its own flame come through the wax and not the cream a lamp makes of it: its lower stick
       * reads 189 132 82 at Evening, where ours under the lamps' whole light read 172 145 110. What the lamps do
       * not give, the floor does, so the stick holds its light at Dark, where the lamps give next to none.
       * Before all this the glow was a peak that fell slowly (to half at 0.06 m), and the skin took the candles
       * whole: the stick stood one flat bright cream from top to foot and its flame was lost on it.
       * MEASURED at the hero lens, 1600 by 893, in the picture's light made linear, the approved brought to the
       * same width. The leftmost stick every 2 dots down from its top: the approved 0.92 0.87 0.78 0.68 0.57
       * 0.48 0.41 0.36 0.31 0.28 0.26 0.25; before 0.65 0.64 0.62 0.61 0.59 0.58 0.57 0.55 0.54 0.57 0.60 0.62;
       * now 0.95 0.89 0.80 0.70 0.61 0.51 0.43 0.36 0.31 0.29 0.27 0.26. Its lower stick now 189 135 84.
       * The glow was first whole at one distance for all four, the wick's height (drawing 1): a thin stick's rim
       * stands nearer its flame, took twice the glow and stood as a hard white band across its top.
       * Not reached: the approved's sticks are brighter at their sides than down their middle. */
      waxGlow: [0.4, 14, 0.01] as [number, number, number],
      waxGlowColour: [1.0, 0.4, 0.1] as Rgb,
      waxTakes: 0,
      waxOfLamps: 0.4,
      /** waxRound: how the wax takes the window's point and the tree's point (Decisions (609) 4 and (610) 3). A
       * hard thing lit from one side has a half that takes nothing; light passes into wax and comes out round the
       * stick. The first: how far past the stick's side the light still comes (0 no further than on a hard
       * thing, 1 all the way round to the face turned away). The second: the share of that light the wax gives
       * out again. It is a share of those two lights alone, it takes the wax's own colour once more on its way
       * through, and it goes out with them: the wax has no light of its own in it.
       * It stands only while the candles are out (Decision (615) 3). It falls as they come up, by their own step
       * over the first little of the room lamps' light (wake, above), and makes no step of its own: with the
       * lamps lit, at Bright, at Evening and at Dark alike, it is nothing and the lit room is drawn as it was.
       * Read with the lamps out at the hero lens beside the approved, each stick's width in thirds: the bright
       * third over the dim third was 16, 21, 18, 11 where the approved has 4.5, 2.4, 4.7, 3.3; now 4.4, 4.3,
       * 3.9, 2.7. The dim third was 0.12 to 0.27 of the approved's; now 0.73 to 1.21. */
      waxRound: [1.0, 1.0] as [number, number],
      /** sticks: each candle's own radius and height, metres, left to right. glasses: the same for the glass round
       * each. Measured by hand on the approved lit picture at the hero lens, 2752 wide, at 454 pixels a metre (the
       * firebox's mouth, 0.76 m, is 345 pixels there), to about 3 pixels: the wax 35, 34, 27 and 27 pixels wide and
       * 62, 45, 57 and 43 tall; the glass 44, 43, 35 and 37 wide and 97, 80, 82 and 74 tall. */
      sticks: [[0.038, 0.137], [0.037, 0.1], [0.03, 0.125], [0.03, 0.095]] as [number, number][],
      glasses: [[0.048, 0.214], [0.047, 0.176], [0.039, 0.18], [0.041, 0.163]] as [number, number][],
      /** wick: how far the middle of a flame stands over its wax; the candle's light comes from there, and the
       * glow in the wax is counted from there to each stick's own top rim. */
      wick: 0.024,
      /** blaze: the flame itself, a small drop of light. wide: its radius, tall: its height, metres; bright: how
       * bright its heart is drawn; edge: its colour at the rim, where the heart wears the flame's own colour.
       * It stood thinner, taller and dimmer (0.011, 0.038, 2.2, an edge of 1 0.36 0.08, the flame's colour 1 0.78
       * 0.4): a yellow orange sliver. The approved's flame is a white drop: at 3 and 6 dots from its middle
       * the approved reads 252 251 243 and 248 218 173, before 255 235 176 and 249 188 107, now 255 253 247 and
       * 254 225 168. Not reached: the approved's four flames differ in size, ours are four alike. */
      blaze: { wide: 0.013, tall: 0.032, bright: 5, edge: [1.0, 0.46, 0.15] as Rgb },
      /** halo: the glow about a flame: its radius, metres, and how strong it is at the flame (it stood at 0.5,
       * and with the brighter flame inside it the glass about the flame washed out). */
      halo: [0.06, 0.25] as [number, number],
      /** The glass, a clear wall with no lid. face: how much of it shows where it is seen square on; edge: how fast
       * it grows toward the wall seen edge on (a power), strong: how much the edge shows; lip and foot: the shares of
       * its height that are its rim and its thick base; lipShows: how much of the rim shows (the foot shows whole);
       * dark: what the glass keeps of its light with the candles out. And its colour.
       * The rim stood twice as deep and showed whole: a pale bar across the top of each glass, by the candles and
       * with the lamps out. MEASURED at the hero lens, 1600 by 893, the rim's line over the rows just outside it
       * on the left pair: the approved 1.18 and 2.03 times, before 2.63 and 2.23, now 1.37 and 1.27. With the
       * lamps out: the approved 1.18 and 1.24 times, before 7.5 and 10.7, now 1.72 and 1.83. */
      glassLook: { face: 0.01, edge: 4, strong: 0.7, lip: 0.012, lipShows: 0.15, foot: 0.07, dark: 0.2 },
      glassColour: [0.9, 0.8, 0.6] as Rgb,
    },
    /** The mantel, a rough beam (stand-in): how round its edges are, metres; its checks, each from and to along the
     * beam and how far up its face, as shares (none now: they were drawn in the shelves' dark paint and read as
     * blue dashes on the beam's own colour; the beam's checks are drawn by rule now, see hewn). colour: its own, a
     * deep red brown. grain: how much of the floor boards' own material shows as its grain (1: as on the boards).
     * planks: for the beam's front, its top and its ends, which of the material's planks runs along it (counted
     * from 0) and where that plank's own end lies in the material, a share of the repeat measured in the file:
     * the end is kept off the beam. */
    mantel: {
      /** even: how far the beam reads the room's far lights (the lamps' two points, the tree's one, the window's
       * one, and the gleam of each) as from its own middle and not place by place along its length: 0 place by
       * place, 1 all from the middle (Decisions (537) point 4 and (543) point 5). A constant of the beam's text (BEAM_EVEN), no uniform. At 0 the picture
       * is as it was, to the byte. The candles and the fire stay place by place. */
      even: 1,
      colour: [0.2855, 0.1298, 0.0415] as Rgb, grain: 0.5, planks: [[1, 0.2949], [4, 0.3076], [7, 0.0352]] as [number, number][], round: 0.014, checks: [] as [number, number, number][],
      /** The beam's wood (Decisions (527) 8, (537) 6 and (543) 7): a hewn timber, not a planed board. The
       * approved's beam is a deep red brown with dark lines along its length, long dry checks and a dark knot in
       * its face. The colour above stood at 0.26, 0.143, 0.0536: the red is up and the green and the blue are
       * down, so the wood is redder at the same level. grain stood at 1 (the plank's picture as on the boards):
       * at 0.5 its broad figure, loops that read as a sawn board, is weak, and the lines along the beam are
       * drawn by rule instead.
       * checks: dark cracks along the grain, drawn by rule in the beam's text on its front and its top, three
       * lanes across a face. every: the length of a lane's cell, metres (a cell holds one check or none);
       * wide: a check's half breadth at its middle, metres; tone: how dark it is (1 black); share: the share of
       * the cells that hold one.
       * knots: two in the front face, each where along the beam (0 its left end, 1 its right), how far up the
       * face (0 its foot, 1 its top) and the heart's breadth, metres. The larger stands in the clear face left
       * of the greens' sag. knotLook: how dark the heart and the ring round it, and how far the grain parts
       * about a knot (1: by about the heart's breadth).
       * facets: the broadaxe's shallow facets along the beam: one's length, metres, and by how much the tone
       * changes from one to the next.
       * lines: the fine grain, dark lines along the beam's length. per: how many to a metre across the face;
       * along: how fast a line changes along the beam, to a metre; dark: by how much a dark line darkens the
       * wood; from: from which value of the rule's noise (0 to 1) the wood is dark.
       * Close to (Decision (680) point 3): the checks stood 6 mm broad, 0.55 m to a cell and at 0.8, and read as
       * fat soft bars; they are hairlines now, 3.4 mm at their broadest, longer and darker. The lines stood 80
       * to the metre at 0.45, 12 up the face; they are 150 at 0.55, 22 up the face, so the face reads as fine
       * straight grain before the plank's broad waves. That took the beam's front to 0.965 lit and 0.963 with
       * the lamps out; in the second round (Decision (698) point 5) the ground tone (colour) went up by 3.8 in
       * 100 to bring it back, the checks kept. MEASURED at the second round's third drawing, hero lens 3840
       * wide, now over the head before the hearth was taken close to: the beam's front 0.996 lit and 0.992
       * with the lamps out. NOT REACHED: the approved's checks are long dark cracks that wander with the grain, and its knots are
       * small and black with the grain turned about them; our checks are faint at the hero lens, the larger
       * knot still reads as a dark oval, and the plank's own broad waves show through. */
      hewn: {
        checks: { every: 0.78, wide: 0.0017, tone: 0.9, share: 0.62 },
        knots: [[0.35, 0.42, 0.014], [0.8, 0.26, 0.007]] as [number, number, number][],
        knotLook: { heart: 0.85, ring: 0.2, part: 1 },
        /** A dry crack through a knot's heart and on along the grain (Decision (680) point 3): its half breadth
         * at the heart and its reach to a side, in heart's breadths, and how dark it is. knotEdge: rim, from
         * which share of the heart's breadth the heart's dark falls off to its rim (it stood at 0.55 in the
         * rule, and the knot read as a soft smudge; at 0.78 with an even outline it read as a drawn oval);
         * rough, by how much the heart's radius goes in and out round it. */
        knotSplit: { wide: 0.16, reach: 4, tone: 0.8 },
        knotEdge: { rim: 0.7, rough: 0.22 },
        facets: { long: 0.11, tone: 0.07 },
        lines: { per: 150, along: 0.9, dark: 0.55, from: 0.5 },
      },
    },
    /** The garland on the mantel (stand-in): how many sprigs, a sprig's thickness and length, how far it sags out
     * over the beam's front at its middle, how far the tail hangs at the left end and at the right (the right one
     * stays above 1 m, where the tree's rings reach 0.64 m), and its colour. */
    garland: { sprigs: 90, thick: 0.013, long: 0.15, sag: 0.05, tail: [0.42, 0.3] as [number, number], colour: [0.022, 0.045, 0.02] as Rgb },
    /**
     * The mantel's greens where the fir's real needles are on: the fir's own shoots (buildFirShoots in
     * src/world/tree/fraser.ts) laid on the beam in place of the sprigs. A shoot is `long` metres, shortest to
     * longest, and lies across the hero's line of sight, swung from it by up to `swing` degrees to either side, so
     * that its far card is seen from beside and never end on.
     * `edge` shoots make a thin rope along the beam's front edge, more of them toward the left end (`edgeLeft`, the
     * power the share along the beam is raised to). Their feet stand `-inset.edge` before the beam's face and
     * `inset.edgeLift` over its top (lowest, highest; under nothing is below the top edge), so the rope sits on the
     * edge and no stone shows under it. `outward` of them run out to the room and rise by a share of their way from
     * `droop` (least, most; less than nothing droops over the edge), between the pairs from `droopSwag`, where they
     * cross the fringe; the others run back and rise by up to the most.
     * `body` shoots stand behind the rope and make the greens' top line: `top` is that line, metres over the beam's
     * top at shares of the beam's length; where it stands over `low` (the rope's own height) the body is laid, more
     * shoots where it is higher. A body shoot's foot lies `inset.body` behind the front (nearest, farthest); from
     * `inset.behindAt` (from, to, shares of the length; just right of the second candle) it lies `inset.behind`
     * back, behind the candle line; left of `inset.endTo` it lies `inset.end` back, where the mass sits at the left
     * end, made of `inset.endMore` times the shoots its height alone would give, and `inset.endOut` of them run
     * toward the candles, the others out past the beam's end; right of `inset.rightEnd` they all run out past the
     * right end. A shoot's foot stands up to `thick` of the top line's height over the rope, its tip ends `needle`
     * under the line, and where the line stands less than `tall` over the rope the shoots are short and stand, so a
     * low tuft stays narrow between the candles.
     * The line is low before each candle, so the wax stands clear, and thin to the right.
     * `front` shoots hang over the beam's front between the pairs, from `swag.from` to `swag.to` of its length,
     * `swag.off` before its face: they end up to `swag.drop` metres under the beam's top (at the ends, at the
     * middle), each at its own share of that from `swag.least` up, and lean along the beam to either side by up to
     * `swag.lean` degrees, so no run of neighbours hangs alike.
     * `tails` shoots hang at the left and the right end, `drop` metres down from the beam's top (the right no lower
     * than the stand-in's, over the tree). A tail's feet are spread `tailWide` metres across (left, right); its
     * shoots run down it and fan across the line of sight by `tailOpen` degrees at the top (left, right), a third
     * of that at its tip, and `tailDeep` of that along it.
     * `fire`: the greens stand in the tree's own light (the look settings' living room light, read as it stands)
     * with the fire's colour alone scaled by this: the beam lies between the fire and the bough, and the fir's rule
     * has nothing that shades a lamp.
     * `reach`: the share of the room's light that reaches the top of the beam, with the lamps lit and with the
     * lamps out; between the two it runs with the lamps. The fire adds nothing: the beam stands between the fire
     * and the greens. Fitted by measure on the body of the greens over the beam at the hero lens, 1600 wide, green
     * pixels alone (green no less than red and more than blue), the median of their light: the approved has 0.0083
     * lit, 0.0080 with the tree dark and 0.0038 with the lamps out.
     * `open` (Decision (513)): each shoot takes a share of that light by how open it stands to the room. `rest` is
     * the least share, a shoot deep under the mass; a shoot is covered by the shoots whose middles lie over it or
     * before it within `within` metres, and at a cover of `cover` it has lost half of what the rest leaves; `way`
     * is how much of that goes by the shoot's own way, most where it points up and out, none where it points down
     * and back. A share only dims, so `reach` is set for the shoot that stands wholly open.
     * `detail`: the detail each quality level asks of the fir (levelAsk in src/scenes/levels.ts: the level's most
     * triangles over High's), kept here until the scene hands the number itself.
     * `shoot`: the triangles of one shoot alone at each make (full, lighter, thin, far card), the larger of the
     * fir's two models, as tests/room-greens.test.ts measures them; `ruled` is the make each level is counted at.
     */
    greens: {
      edge: 140,
      edgeLeft: 1.2,
      body: 300,
      front: 30,
      tails: [130, 100] as [number, number],
      long: [0.09, 0.17] as [number, number],
      swing: 30,
      lift: 0.003,
      inset: {
        edge: -0.003, edgeLift: [-0.01, 0] as [number, number], body: [0.06, 0.1] as [number, number], end: [0.08, 0.2] as [number, number], endTo: 0.05, endOut: 0, endMore: 3, rightEnd: 0.93,
        behind: [0.15, 0.2] as [number, number], behindAt: [0.295, 0.385] as [number, number],
      },
      outward: 0.85,
      droop: [-0.25, 0.02] as [number, number],
      droopSwag: [-0.6, -0.15] as [number, number],
      top: [
        [0, 0.19], [0.02, 0.19], [0.05, 0.04], [0.15, 0.04], [0.17, 0.07], [0.21, 0.07], [0.23, 0.04], [0.3, 0.04],
        [0.32, 0.12], [0.38, 0.2], [0.43, 0.18], [0.5, 0.155], [0.56, 0.1], [0.64, 0.04], [0.775, 0.04], [0.79, 0.075],
        [0.85, 0.075], [0.865, 0.04], [0.93, 0.04], [0.95, 0.17], [1, 0.17],
      ] as [number, number][],
      low: 0.04,
      thick: 0.35,
      tall: 0.12,
      needle: 0.012,
      swag: { from: 0.36, to: 0.66, off: 0.012, drop: [0.04, 0.08] as [number, number], lean: 40, least: 0.35 },
      drop: [0.5, 0.3] as [number, number],
      tailOpen: [80, 80] as [number, number],
      tailWide: [0.08, 0.09] as [number, number],
      tailDeep: 0.4,
      fire: 0.15,
      reach: { lit: 0.462, out: 0.226 },
      open: { rest: 0.22, within: 0.08, cover: 1.5, way: 0.6 },
      detail: { high: 1, medium: 1200000 / 2600000, low: 450000 / 2600000 },
      shoot: { full: 5016, lighter: 304, thin: 57, far: 4 },
      ruled: { high: 'lighter', medium: 'thin', low: 'far' } as const,
    },
    /**
     * The grate, the logs and the ember bed in the firebox, by the plan's firebox. grate: how wide of the firebox's
     * width, how high its bars stand over the slab (metres). logs: for each, its middle across from the fire's own
     * middle (fireOffMiddle), its height over the bars, how far it lies before the firebox's back, its radius, its
     * length (all metres), and its turn. The logs stand by the fire and not by the iron, so a narrower grate does
     * not shrink them, and a log may hang over the grate's end. bed: how wide of the grate's
     * width, from where to where before the back (shares of the firebox's depth), how thick (metres), how fine its
     * coals are (to the metre), and how bright they glow. Read off the approved lit picture: the logs span a little
     * over half the mouth and their top stands a third of the mouth's height over the slab, with a bed of coals
     * under the grate that reaches before it.
     */
    grate: {
      wide: 0.51,
      /** How far the grate's middle stands off the mouth's middle, metres (under 0: toward the near cheek). */
      off: -0.05,
      up: 0.055,
      /** Where the grate's bars begin before the firebox's back, how long they are, and how high their front
       * ends turn up to hold the front log (all metres). The approved lit picture has the grate at the front of
       * the firebox: its front log lies on the mouth's line and its bars' ends stand on the slab before it. With
       * the firebox 0.4 m deep the front log's middle is on the mouth's line and the bars end 0.07 m before it. */
      from: 0.19,
      deep: 0.28,
      tip: 0.065,
      /** How many bars lie across the grate (seven until Decision (577)). The approved lit picture shows about
       * five ends. */
      bars: 5,
      /** A bar's front end turns up in a curve and leans forward, where an upright post stood on it until Tuesday
       * Dec 15 (Decision (574)): against the coals the seven posts read as a fence, and the approved room's bars
       * sweep forward and up. lean: how far before the bars' end the tip stands. from: how far behind the bars'
       * end the turn begins. thick: the round end's radius. pieces: the straight pieces the curve is drawn in.
       * All metres but the count. The tip's height is grate.tip. Decision (577) and (578): five bars for seven,
       * a heavier end, a higher tip (0.065 for 0.045) and a longer reach, so the ends read as a few heavy hooks
       * in a long sweep and not as a rake. The tips stay on the slab, 0.13 m before the mouth's plane. */
      end: { lean: 0.06, from: 0.02, thick: 0.008, pieces: 4 },
      logs: [
        [0.028, 0.05, 0.4, 0.05, 0.508, 0.16],
        [0.075, 0.05, 0.27, 0.045, 0.4, -0.12],
        [-0.105, 0.14, 0.36, 0.055, 0.22, 0.5],
        [-0.15, 0.035, 0.37, 0.035, 0.14, 0.9],
      ] as [number, number, number, number, number, number][],
      /** The bed's to is over 1: the coals spill before the mouth's line onto the slab, thinning to single
       * coals at their far end, as the approved picture has them before the grate's feet. */
      bed: {
        wide: 1.1, from: 0.425, to: 1.285, thick: 0.03, grain: 200, glow: 1.05,
        /** The bed is a low heap of lumps. cells: the squares across and from back to front. high: how far the
         * heap's crest stands over the bed's own thickness, metres (the bars stand 0.055 over the slab and the
         * logs lie on them). crest: where the crest lies from the bed's back to its front (a share). lumps: how
         * much of its height a corner may lose (0 is a smooth mound). */
        heap: { cells: [16, 10] as [number, number], high: 0.035, crest: 0.45, lumps: 0.7 },
        /** The thinning to single coals begins this far before the mouth's line, metres (a hand). */
        thinFrom: 0.08,
        /** Each coal is one lump (grain: the lumps to the metre). char: the bed's tone, a share of its colour, a
         * dark char. rim: the dark rim's breadth, a share of a lump. from, whole: the levels between which a lump
         * begins to glow and glows whole (a lump's level runs 0 to 1). deep: a lump's length from back to front as a
         * multiple of its breadth (the eye looks along the bed, low). red: the share of the ember's green and blue that
         * a lump keeps at the foot of its glow (a cooler coal is redder).
         * Tuesday Dec 15 (Decisions (580) 6 and (586) 4): the bed read as bright orange grains where the approved
         * room has a darker red bed with small points. MEASURED at the hero lens in the bed before the grate's
         * front rail, scene light, the approved first: lit, the middle 0.126 and ours 0.260, dots over 0.25 26%
         * and 51%; with the lamps out 0.084 and 0.219, 17% and 46%. So a coal now begins to glow at level 0 and
         * none glows whole by this rise (whole stands over 1): most coals are a dull red and only the highest
         * stand out as points. The approved's dull coals keep over half the hot ones' share of green, so red
         * stands near 1. from, whole and red were 0.2, 0.6 and 0.35. The rim was 0.28: at the hero lens a lump
         * is about a dot, a dot falls on a rim or on a middle by chance, and the rim alone held the step from a
         * dot to its neighbour at 0.63 of the bed's mean with the level mended (MEASURED); so it is a hairline. */
        lump: { char: 0.3, rim: 0.05, from: 0, whole: 1.3, deep: 2, red: 0.9 },
        /** A coal's level for its glow. At 200 lumps to the metre a lump is about a dot at the hero lens, and by
         * its own number each dot differed from the next: the step from a dot to its neighbour stood at 0.66 of
         * the bed's mean where the approved has 0.41 (MEASURED). Larger lumps mend the step and leave the bed's
         * front as flat teeth, the heap's own faces (three drawings, coals-bed.md). So the lumps stay, and the
         * level is drawn for a share from a slow noise and for the rest from the lump's own number: neighbours
         * agree, and no lump grows. The slow noise is read through the bed's space, not on the floor's plan: the
         * hero lens sees the heap's upright faces far more than its top (a centimetre up is 3 dots, a centimetre
         * of the top's depth half a dot), and a noise of the plan alone runs down those faces as stripes. Read
         * through the space and pressed flat, the bright coals lie in layers, across the bed from any side, as
         * the approved has them. share: the slow noise's share of the level. spread: how far it is spread about
         * its middle, so that it runs the range a lump's own number does. grain: its turns to the metre along
         * the floor. rise: how many times closer its turns lie upward. A constant of the text (COAL_DRIFT).
         * At 0.9 the bed reads soft, blots where the approved has small hard points. Tried at 0.8, the lump's own
         * number with twice the say (MEASURED at the hero lens): the step stood 0.006 under its bar at the worst
         * of four moments (0.494 lit against 0.50), the bright pieces fell from 6.7 dots to 5.0 where the approved
         * has 11.4, and by eye the bed read no harder. At 0.75 the step passes the bar (0.512). So 0.9 stands,
         * and the lump's own share stays under a quarter (Decision (598) 1). */
        drift: { share: 0.9, spread: 1.8, grain: 55, rise: 1.6 },
        /** With the lamps out the coals keep this share of their evening glow (the bed and the logs' undersides,
         * as drawn; the fire's light sinks further, layers.fire.lowWithLampsOut). */
        low: 0.9,
        /** The coals pulse, each in its own time: how deep a coal sinks at its lowest (a share of its glow; the
         * mean stays where it was, three quarters) and the slow beat's turns in a second; a second beat 2.3 times
         * as fast rides on it. */
        pulse: { deep: 0.5, beat: 0.6 },
      },
      /** A log's shape: how wide the flat face is where it was split (half its angle, radians), how much its bark
       * lumps, how much it tapers, and how much it bends (shares of its radius). */
      split: { cut: 0.5, lumps: 0.1, taper: 0.14, bend: 0.07 },
      /** A log's char: the blocks its cracks check it into (to the metre), its top's tone beside a flame as a
       * multiple of the char's, how dark a crack is, and how much a crack glows on the underside. round: where
       * round the log the top's tone begins and where it is whole; under: where the glow is whole and where it
       * ends (each the lean up of the log's face, -1 straight down to 1 straight up). tint: the top's colour.
       * far: the top's tone at the log's far ends; reach: how far from a flame's foot the top's tone is whole and
       * where it has fallen to far (metres). low: the share of the top's tone that stands with the lamps out.
       * Set beside the approved evening picture (S1e), whose logs take the fire on their tops and are dark on
       * their faces: its front log's top reads 0.34 with its brightest tenth near 0.85, ours 0.30 and 0.78.
       * Decision (722) point 4, the logs charred. MEASURED before on the front log's top, red over green: 5.14
       * lit and 6.54 with the lamps out, where the approved's logs stand at 1.80 to 3.12 and 2.02 to 3.01. So
       * the top's colour has no hue of its own now (tint: three equal numbers, at the level the warm one gave),
       * the char gives up its hue whole (grey 1), less of the top's tone stands with the lamps out (low), and
       * the bark the coals light gives up this share of the coals' hue at their own lightness (pale). The glow
       * in the cracks and on the under side is as it was. MEASURED now: 3.19 lit and 3.53 with the lamps out.
       * NOT REACHED with the lamps out: what colour is left is the fire's own light on the log. */
      char: { blocks: 85, top: 34, crack: 0.4, glow: 1.5, round: [0.3, 0.95], under: [-0.9, -0.3], tint: [1.12, 1.12, 1.12] as Rgb, far: 1, reach: [0, 0.12], low: 0.15,
        /** The logs close to (Decision (680) point 3). warp: the blocks' net is pushed about by a slow noise,
         * by this share of a block and at so many turns to the metre, so the blocks are not all of a size.
         * end: a log's sawn end. colour: its wood; rings: the rings across a radius; deep: how deep a ring's
         * tone goes; char: from which share of the radius the end is charred and where the char is whole;
         * checks: its drying checks, a lane's angle (radians), the share of the lanes that hold one and a
         * check's half breadth at the middle (radii). patches: the cracks stand deep in some places and are
         * all but gone in others, by a slow noise of so many turns to the metre whose mean is a half. A first
         * drawing with a pale end of 7 broad rings read as a target: not kept.
         * Toward rough char (Decision (698) point 5 (d)). long: a block's breadth along the log over its
         * breadth round it, as a share (under 1 it is longer along the log). rough: how far the bark's tone
         * stands from its mean; grit: a fine grain over it; both about that mean. relief: the blocks stand up
         * between their cracks by this depth, metres, and this share of it is a block's own fine roughness, so
         * a log takes its light by lumps and not by lines drawn on a smooth round. An end has no relief.
         * grey (Decision (706) point 5, toward char): how far the bark's own colour is taken toward grey at
         * the same lightness, 1 all the way. Charred bark has no brown of its own; what warmth the log shows
         * then is the coals' light on it. With the heap's measured bark (woodStack.barkMap.fire) the log's
         * blocks are the scan's and not ruled cells.
         * Constants of the log's text (LOG_BLOCKS, LOG_CHAR, LOG_RELIEF, LOG_END, LOG_END_LOOK,
         * LOG_END_CHECKS, LOG_GREY), no uniform.
         * MEASURED at the second round's third drawing, hero lens 3840 wide, now over the head before the
         * hearth was taken close to: the front log 1.023 lit and 0.975 with the lamps out, the upper log 1.003
         * and 0.980, the flame 1.001 and 1.005, the coals 1.000 and 1.000. NOT REACHED: the approved's char is
         * rough black bark with a few glowing checks; ours is rough now and lumped, but warm brown and not
         * black, since the logs' fitted levels hold, and the cracks still close into cells; at the 4K window
         * the fine grain sparkles dot by dot; and the approved shows no log's end to the room at all. */
        warp: [1.1, 30] as [number, number], patches: 14, long: 0.5, rough: 1.4, grit: 0.5, grey: 1, pale: 0.5, relief: [0.004, 0.5] as [number, number],
        end: { colour: [0.32, 0.185, 0.095] as Rgb, rings: 13, deep: 0.16, char: [0.3, 0.95] as [number, number], checks: [0.5, 0.5, 0.05] as [number, number, number] } },
      /** The logs' bark by the coals (Decision (451) point 3): the share of the coals' level that a log's face
       * takes as lit bark where it looks squarely out of the mouth and down at the bed, less as it turns from
       * it and none on a face that looks up or back. A constant of the log's text (LOG_BARK), no uniform. The
       * approved evening picture's logs show bark on the faces that look into the room, lit dull orange by the
       * coals before and under them; ours stood near black there, since the fire's one place of light stands
       * behind those faces. MEASURED at the first view, the view's own lens, 1600 by 893, in one box on the logs,
       * at 0, 0.07, 0.12 and 0.16: lit, the share of the box under 0.005 of scene light 29, 8.5, 5.4, 4.4 of a
       * hundred (the approved 2.1) and its darkest tenth's edge 0.0020, 0.0054, 0.0069, 0.0089 (0.0182); with
       * the lamps out the box's middle 0.0026, 0.0078, 0.0137, 0.0187 (0.0121). 0.12 is the highest of them
       * that keeps the lamps out's middle within a fifth over the approved's. */
      barkLit: 0.12,
    },
    /** fireIrons (Decisions (948) point 7 and (951) point 5), on by default since Decision (959) point 6: at the low frame the
     * stand of fire irons was a flat box on a stick, an 8 sided drum and 6 sided stems on a base whose 12 sides
     * stood on its outline, all one black shape in the room's paint. on: the stand and its irons are turned and
     * wrought iron inside the plan's same box, and every corner wears a mark of its own beside the rod's. gleam,
     * power: how strong the room's lights gleam on these irons and how tight; the fire stands a step from them,
     * so the rod's own 0.10 ran as an orange stripe down each stem, and the gleam is eased until the irons'
     * brightest hundredth at the low frame stands no higher than the paint's did (Decision (954) point 5). Low
     * keeps the paint's. round: how many sides the foot, a stem and the
     * brush have, and how many round and how many rows the top's ball and a small knob; no more than their
     * width on the screen needs, so that the room stays under its bound of triangles at High with the fir's
     * shoots on the mantel (Decision (959) points 2 and 3: they were 32, 12, 24 and 12 by 8). foot: the foot's
     * radius as a share of half the box, the height of its rim, of its shoulder and of its boss, and the
     * boss's radius at its foot, metres. knob: the radius of the ball on the stand's top and of the small
     * ones, at each end of the bar and on each iron's head. peg: the radius of the peg an iron hangs on. pan:
     * the shovel's blade, so wide at its lip and at its back, so high, its sides and its back turned up so far,
     * of plate so thick; socket: its radius at the blade and its length. brush: the head's radius at its foot
     * and at its neck, its height, and the ferrule's height. poker: the point's length, and the spur's length,
     * fall and radius. The names keep their "(stand-in)". */
    fireIrons: {
      on: true as boolean,
      gleam: 0.016,
      power: 36,
      round: { foot: 24, stem: 8, brush: 16, top: [16, 10] as [number, number], knob: [10, 5] as [number, number] },
      foot: [0.9, 0.008, 0.016, 0.03, 0.03] as [number, number, number, number, number],
      knob: [0.012, 0.008] as [number, number],
      peg: 0.003,
      pan: [0.06, 0.05, 0.08, 0.012, 0.002] as [number, number, number, number, number],
      socket: [0.008, 0.04] as [number, number],
      brush: [0.021, 0.009, 0.07, 0.02] as [number, number, number, number],
      poker: [0.04, 0.016, 0.008, 0.003] as [number, number, number, number],
    },
    /**
     * The wood stack (stand-in): split firewood heaped in the plan's box, on the floor at the breast's left
     * corner. Three drawings were made; the third is kept and the question is closed at three. The plan's box is
     * not moved and the heap stays inside it.
     *
     * MEASURED at the hero lens (1600 wide), over the heap's own outline, beside the approved picture's heap:
     * the share of the seen area that is sawn end, long split face and bark 0.35, 0.46, 0.19 against 0.39, 0.47,
     * 0.14 (the picture's by outlines drawn by hand, good to about 0.05); lightness 0.037 against 0.040; its
     * lightest fifth 0.096 against 0.117 with red over green 2.75 against 2.71; red over green of the whole 2.86
     * against 2.73.
     * NOT REACHED, worst first, for the quality hours: (1) the two left logs read as squared beams, sawn and
     * not split, since a quarter in two flats is nearly a square, and each square end carries its ring bands
     * like a target; (2) the heap is lit evenly: no face glows by the fire and the gaps are not black (the
     * darkest three tenths stand at 0.0068 against 0.0037, the spread from the dark tenth to the light tenth at
     * 21 against 36, the long faces at 0.032 under the ends' 0.051), since the fire lights only faces turned to
     * it and the lens sees the faces turned away; (3) the heap is 190 by 108 px against 173 by 104, a tenth too
     * wide; (4) the bark log at the top left is a dark block. With the lamps out the heap stood at 0.003
     * against 0.018 when this was drawn, for no light was touched by it. The picture's heap lies on the slab
     * and ours on the floor, by the plan.
     *
     * turn: the heap's turn on the floor, degrees; its front runs from the box's left side, turned so far.
     * logs: each a share of a round trunk. apex: where its two split faces meet in the heap's front, metres
     * from its low left corner (across, up). radius: how far the bark stands from it. from, span: the turn
     * its section begins at and how far round it goes, degrees (0 looks to the right, 90 up; 180 is a half,
     * 90 a quarter). front: how far its sawn end stands behind the heap's front. length. yaw: its own turn on
     * the floor about its apex at the front end, degrees, over the heap's.
     * step: degrees of bark to one flat (24 since the logs took their uneven form, 60 before: a quarter's
     * bark is a round in four flats and no chamfer; 20 was drawn first and put the room over its bound, see
     * form below). rough: how far the bark stands in or out round the log,
     * as a share of the radius. off: how far the pith lies from the apex, the same. bend: how far a split face
     * bends, the same. near, reach: a place of the heap sees none of the room where a log or the floor stands
     * this near before it, and all of it past this reach (metres).
     * recess: an end set this far behind the foremost end sees none of the room (metres). It stood at 0.09,
     * and the ends set back went near black beside pale foremost ones (their middles 0.004 to 0.096 lit at the
     * hero lens, 3840 wide, where the approved's seven run 0.044 to 0.104); at 0.18 an end set back keeps
     * more of the room and the ends stand nearer one another, as the approved has them.
     * wood, bark, end: the colours of a split face, the bark and a sawn end. ring: the width of one band of an
     * end's rings, metres. wander: how far the rings wander. crack: half the width of an end's one crack. rind:
     * the bark's thickness as seen at a face's edge. ringDepth: how deep a ring's tone goes. heart: how much
     * darker the heart is. tones: how far one log's tone stands from the next. unseen: what a place that sees
     * nothing keeps. torn: how much darker a split face's torn hollows are, and how deep its relief (metres).
     * pale: from which level of its slow noise the bark has a pale patch, and how much lighter the patch is.
     *
     * foot: with the lamps out the fire lit the boards and not the heap, which stands out of the bake: it stood
     * at 0.003 on lit boards against the approved picture's 0.018. A place on the heap now takes at the least
     * the share (share) of the fire's, the tree's and the night's light that the baked boards hold before the
     * heap's foot (out: so far before the box's front, metres). It is a least and not a light added: beside
     * lamps that are on the rule's own light is more and the picture stands (12 pixels of the hero frame move,
     * by one level of 255; the outline's 0.037 does not). Three shares were run: 0.45 gave 0.008, 1 gave 0.027,
     * 0.75 gives 0.017 against 0.018. NOT REACHED: the share is one level on every face, so the heap is lit
     * evenly with the lamps out too and no face is lit by the fire's side; its lightest fifth stands at 0.040
     * against 0.052.
     */
    woodStack: {
      turn: 6,
      logs: [
        { apex: [0, 0.125], radius: 0.125, from: 270, span: 90, front: 0, length: 0.3, yaw: 0 },
        { apex: [0.105, 0.13], radius: 0.095, from: 90, span: 90, front: 0.05, length: 0.25, yaw: 3 },
        { apex: [0.195, 0.115], radius: 0.11, from: 235, span: 70, front: 0.02, length: 0.27, yaw: -3 },
        { apex: [0.18, 0.235], radius: 0.1, from: 240, span: 60, front: 0.075, length: 0.22, yaw: 4 },
        { apex: [0.255, 0.1], radius: 0.1, from: 270, span: 90, front: 0.035, length: 0.26, yaw: 2 },
        { apex: [0.345, 0], radius: 0.07, from: 0, span: 60, front: 0.01, length: 0.28, yaw: 3 },
        { apex: [0.31, 0.2], radius: 0.09, from: 230, span: 80, front: 0.06, length: 0.23, yaw: -2 },
        { apex: [0.36, 0.13], radius: 0.065, from: 270, span: 90, front: 0.03, length: 0.26, yaw: 1 },
      ],
      step: 24, rough: 0.16, off: 0.14, bend: 0.07, near: 0.01, reach: 0.14, recess: 0.18,
      wood: [0.433, 0.259, 0.152] as Rgb, bark: [0.08, 0.066, 0.055] as Rgb, end: [0.437, 0.266, 0.147] as Rgb,
      ring: 0.008, wander: 1.4, crack: 0.0015, rind: 0.007, ringDepth: 0.14, heart: 0.25, tones: 0.35, unseen: 0.03,
      torn: [0.45, 0.008], pale: [0.55, 0.8],
      /** The heap close to (Decision (680) point 3). sawn: an end's checks and saw marks. lane: the end is
       * parted round its pith into lanes of this angle, radians; share: the share of the lanes that hold a
       * check; marks: the saw's marks to the metre; deep: how deep their tone goes.
       * plates: the bark. round, along: its plates to the metre round the log and along it; furrow: a furrow's
       * breadth as a share of a plate; relief: the relief's depth, metres; dark: how dark a furrow is; tones:
       * how far one plate's tone stands from the next; ragged: by how much of a plate the net is pushed about,
       * so no furrow is straight; rough: the share of the relief that is a plate's own fine roughness. A first
       * drawing with plates 17 by 90 mm and a deeper relief read as cobbles: not kept. rings (of sawn): the
       * rings are not all alike, each stands by a share of its own from rings[0] to 1, changing rings[1] times
       * to a ring outward and rings[2] times to a radian round the pith, so they are no even fan about a pith
       * at the log's corner. Constants of the heap's text (CORD_END, CORD_BARK, CORD_BARK_LOOK, CORD_RINGS),
       * no uniform.
       * With it the end's wood went from [0.55, 0.335, 0.185] to the pale of a fresh cut, its rings from 22 mm
       * to 8 mm and from 0.25 deep to 0.14; that took the heap as a whole to 1.085 lit and 1.142 with the
       * lamps out. In the second round (Decision (698) point 5 (a)) the bark went from a light brown
       * [0.15, 0.09, 0.06] to a dark grey brown, its furrows darker, its relief deeper and rough. MEASURED at
       * the second round's third drawing, hero lens 3840 wide, now over the head before the hearth was taken
       * close to: the heap as a whole 1.059 lit and 1.105 with the lamps out; its bark face 0.825 and 0.692.
       * NOT REACHED: the heap within 3 in 100 of its closed level. The bark faces that the hero lens sees
       * hold 0.031 of the heap's light lit and 0.053 with the lamps out, so bark as black as soot would still
       * leave the heap over 1.03; the rise lies in the pale ends, which stay (Decision (699) point 5), and
       * this is the nearest the bark brings it. The logs were still straight prisms then; form, barkMap and
       * endMap below are what came after. */
      sawn: { lane: 0.42, share: 0.3, marks: 380, deep: 0.16, rings: [0.15, 0.4, 1.5] as [number, number, number] },
      plates: { round: 120, along: 7, furrow: 0.13, relief: 0.008, dark: 0.7, tones: 0.4, ragged: 1.1, rough: 0.6 },
      foot: { out: 0.15, share: 0.75 },
      /** The heap from a measured wood (Decision (706) point 5): a form that is no straight prism, one measured
       * bark and one measured end grain. Sources, commands and what they printed: assets-src/rooms/RECIPE.md,
       * "The heap's wood".
       * form: a log is told at so many stations along its length (stations). taper: it is thinner at one end
       * than at the other by a share between these two, each log its own, half taken off the one end and half
       * laid on the other, so a log's radius above is its middle's. swell: between its ends it swells or
       * narrows by up to this share, each station its own. lean: neither end is sawn square, each leans across
       * and up by up to this slope; an end sawn askew takes wood off and adds none, so no log is longer than
       * its length above and the heap stays in the plan's box. wander: how far the line where the two split
       * faces meet moves from station to station, as a share of the radius. knots: how far a corner of the
       * bark stands in or out at a station, the same. tear: how far a split face's bend moves along the log,
       * the same, so the face is laid in uneven steps where the wood let go. All by each log's own numbers,
       * the same on every run. With it the heap is 448 triangles (160 as prisms). It was drawn first at five
       * stations and 20 degrees to a flat, 628 triangles, and the room with the fir's greens then stood at
       * 260,125 triangles at High, 125 over its bound of 260,000; at four stations and 24 degrees it stands
       * 55 under (Decision (718) point 1).
       * barkMap: the bark. files: the size of the files asked for (the stone's sizes; 0 asks for none and
       * the bark is drawn by rule, as it also is until the files have come and if one fails). across: the
       * metres one repeat covers, the scan's own measure. mean, rough: the scan's mean colour in linear light
       * and its mean roughness, as the tool printed them. The scan gives the bark its pattern and not its
       * level: the room reads the scan over its mean and tones the bark colour above by it, so the bark
       * keeps its pinned colour as a whole. light, hue: how much of the scan's light and of its hue is taken
       * (1 is the scan as it is; both stay at 1). relief: how much of the scan's normal tips the face (1 as
       * measured). fire: how much of the scan's light the fire's logs take in place of their ruled bark (1
       * all of it, 0 the rule alone); the logs' own level and warmth stay the grate's (char above).
       * endMap: the sawn end. mid: where the pith lies in the picture, shares from the left and from the
       * foot. round: the radius of the widest round about it that is all wood, a share of the picture's
       * width. reach: the metres on a log's end that this radius is laid to; it is no less than the thickest
       * log's widest reach, so no end reads past the wood. The scan is 45 cm across, so it is read at about
       * 0.8 of its measure. mean: the wood's mean colour in linear light. light, hue: as the bark's; the end
       * colour above is toned by the scan over its mean. edge: an end is darker toward its outline, where
       * the saw tore it and the dust lies: by this share at the outline, over this share of the radius
       * inward. rind: the bark as the saw cut through it, at the end's outline where the log has bark: its
       * breadth as a share of the rule's rind above, and its tone as a share of the end's colour. A cut
       * through bark shows brown inner bark and not the weathered face; with the rule's rind (7 mm of the
       * bark's own dark colour) each end stood in a black outline that the approved's ends do not have.
       * Constants of the text (BARK_MAP, BARK_MEAN, END_MAP, END_MEAN, END_EDGE, LOG_SKIN); two single
       * numbers (uBarkOn, uEndOn) say that the files have come.
       * MEASURED at the fourth drawing (four stations, 24 degrees to a flat), hero lens 3840 wide, lit and
       * with the lamps out. The heap over its closed level by its own outline (its triangles laid through
       * the lens: 0.0347 and 0.0170 then) 0.984 and 0.982; by the box used before (540, 1800, 1040, 2080:
       * 0.0722 and 0.0194 then) 1.052 and 1.045. The outline is the heap's measure and the box is told
       * beside it (Decision (718) point 3). The two part because the box holds ground as well as heap: 0.28
       * of it is ground and that holds two thirds of the box's light when lit; the uneven logs lay bare
       * about 1100 dots of lit floor at the box's right edge and cover as many dark ones (the ground in the
       * box 0.181 for 0.166 lit), which alone lifts the box by 5 in 100 with the heap's own light unmoved.
       * At five stations and 20 degrees, the third drawing, the outline gave 0.988 and 0.982. The ends'
       * middles: the lightest 0.0875 and 0.0404 where the approved's lightest
       * stands at 0.1044 and 0.0497; the mean of eight 0.0552 and 0.0263 (the approved's seven 0.0762 and
       * 0.0386). The head before this stood at 1.171 and 1.168 by its own outline. The fire's front log
       * 0.987 and 0.969 over its fitted level, the upper log 1.005 and 0.978; the brick, the beam, the flame
       * and the coals within 1.1 in 100.
       * NOT REACHED: the heap within 3 in 100 by the box; the fire's logs charred black (their warmth is the
       * coals' light on the bark, a closed fit); the split faces are the rule's still, smooth beside the
       * approved's torn fibre; the heap lies on the floor by the plan and the approved's on the slab. */
      form: { stations: 4, taper: [0.08, 0.24] as [number, number], swell: 0.07, lean: 0.2, wander: 0.07, knots: 0.05, tear: 0.1 },
      barkMap: { files: 1024 as 0 | 1024 | 512, across: 1, mean: [0.0564, 0.0378, 0.0247] as Rgb, rough: 0.7616, light: 1, hue: 1, relief: 1, fire: 1 },
      endMap: {
        files: 1024 as 0 | 1024 | 512,
        mid: [0.5014, 0.5083] as [number, number], round: 0.415, reach: 0.15, mean: [0.6149, 0.4305, 0.1898] as Rgb, light: 1, hue: 1,
        edge: [0.2, 0.25] as [number, number], rind: [0.35, 0.5] as [number, number],
      },
    },
    /**
     * The rug (a stand-in for a worn Persian), drawn by rule in its own measures. Three drawings were made; the
     * third is kept and the rug is closed at three. Its size is the plan's (2.54 by 1.6 m, unknown in S1e, whose
     * rug runs out of the frame).
     *
     * WHERE IT LIES: S1e's rug laid back on the floor through the hero lens has its body's far right corner at
     * the plan's x 4.65, z 2.64 and its far long edge turned 5 degrees from the back wall; its fringe reaches about
     * 7 cm past the short end. The plan's box stands at (3.45, 3.55) for that. In the hero frame (1600 wide) the
     * corner stands at (1233, 775) where S1e's stands at about (1230, 773); before it stood at (1217, 824).
     *
     * turn: degrees the mesh is turned about the box's middle. fringe: the tassels' length past each short end,
     * metres. fringeLies: how high the fringe lies over the floor. tassel: a tassel's pitch (metres) and its
     * slant. white: how far the fringe's cream is greyed to white. knot: a knot's side, metres. bands: from the
     * edge inward, the widths of the pale edge line, the narrow guard, the broad band and the inner guard (S1e's
     * read laid flat: 0.05 to the broad band, 0.17 of band, 0.07 of guard). span: the broad band's figure from
     * middle to middle. cell: the field's cell in knots. wear, blotch: how much the tone drifts in small patches
     * and in slow blotches a hand to a forearm broad. breaks: the share of dark knots worn away where the pile is
     * whole. accents: the share of the cells' corners that hold a small figure. corner: how far a gold zone
     * reaches from the field's corner along and across, metres. kin: a field figure's tone as a share of the
     * ground under it, by channel (tone on tone: a dark red brown on the brick, a dark olive on the gold). rose:
     * the band's dusty pink. cream: the pale of the edge, the worn knots and the fringe. gold: the gold zone's
     * ground. plum: the plum brown of the dark. The field's brick red and the blue black are surfaces.rug and
     * surfaces.rugBlue.
     *
     * THE MEASURES (hero lens, 1600 wide, look=all, each patch laid in the rug's own frame through the lens; L,
     * red over blue, red over green, p90 over p10). The colours are set by their ratio to the boards beside the
     * rug, since ours there are redder than S1e's (red over blue 4.39 against 3.25).
     *   the broad band, lit: S1e 0.062, 2.10, 2.09, 8.31; ours 0.064, 2.22, 2.09, 8.75. Lamps out: S1-out 0.046,
     *   1.70, 2.12, 8.13; ours 0.065, 2.45, 2.15, 8.23.
     *   the field, lit: S1e 0.055, 5.92, 3.28, 5.69; ours 0.051, 8.14, 3.47, 5.40. Lamps out: S1-out 0.035, 4.58,
     *   3.19, 6.77; ours 0.025, 9.14, 3.70, 5.62.
     * Each sample's own red over blue, lit (lowest tenth, middle, highest tenth): the band S1e 0.89, 2.42, 4.51,
     * ours 1.03, 2.17, 4.10; the field S1e 3.70, 7.64, 20.69, ours 4.61, 10.29, 18.20. The mean of a patch does
     * not say how its colour is spread: the second drawing's means stood near S1e's while its band was a violet
     * ribbon (29 in 100 of it bluer than 1.0 against S1e's 15).
     * The dark (under half the patch's middle light), lit: the band S1e 24 in 100, a quarter of it blue; ours 23
     * in 100, 40 in 100 of it blue. The field S1e 18 in 100, redder than its light part and none of it blue; ours
     * 15 in 100, 2 in 100 of it blue.
     *
     * NOT REACHED. Our dark is more joined than S1e reads through the hero lens: the largest joined piece of the
     * band's dark is 38 in 100 of it in ours against 8 in S1e's. The band is paler and thinner than S1e's dense
     * dark border and no lozenge reads as a figure at the hero. The blue black lines read as a clear blue. Laid
     * flat the rug is speckled knot by knot where S1e has figures with soft edges. The gold zone is less red than
     * S1e's (its light part 5.29, 2.36 against 7.56, 2.73). The field is redder than S1e's. The far long edge is
     * a row of pale points. The fringe reads as an edge, not as white tassels; it stands in our chair's shade.
     * Not measured: the tree dark, Medium, Low, any lens but the hero.
     *
     * THE FILE (Decision (645)). file: the size, in pixels along the rug's length, of the colour file read at each
     * level (public/assets/rooms/living-rug-colour-<size>.webp, drawn by pipeline/rooms/rug_chart.py from a chart
     * of 635 by 400 knots of 4 mm); untold is the size read until the scene tells a level; 0 there reads no
     * file. With the file in hand the rug's body is the file and none of the numbers above but its size, its
     * turn and its fringe is read; they draw the rug by rule where the file did not come.
     */
    rug: {
      file: { high: 2048, medium: 1024, low: 512, untold: 1024 as 0 | 1024 },
      turn: 5, fringe: 0.07, fringeLies: 0.004, tassel: [0.016, 0.25] as [number, number], white: 0.5, knot: 0.008,
      /** threads: the fringe as soft threads (Decisions (901) point 3 and (913) point 3, behind this word), in the strip
       * that is there: each tassel three strands gathered at the rug's end, each with its own length, wave and
       * light, thinning and parting toward its tip, where the fringe stood as straight white bars. wide: a
       * strand's half width as a share of a tassel's pitch. waves: how many waves a strand makes in a metre.
       * wave: how far a wave carries a strand's tip, as a share of the pitch. cut: the cover under which nothing
       * is drawn. spread: how far a tassel's outer strands stand from its middle at the rug's end and how much
       * further at their tips, shares of the pitch. edge: the light a strand keeps at its edge against its
       * middle. single: how far the single threads move a strand's light, seen only from very near. lean: how
       * far a tassel leans to either side at its tip, as a share of the pitch (it must stay inside the three
       * tassels the rule reads). even: the least length of a tassel as a share of the fringe. A strand's
       * edge is one pixel of the picture soft; where it covers a pixel in part the pixel takes the rest from
       * the boards' own brown (surfaces.floor). Off by its word gives the fringe as it stood. */
      threads: { on: true as boolean, wide: 0.2, waves: 45, wave: 0.35, cut: 0.06, spread: [0.14, 0.2] as [number, number], edge: 0.55, single: 0.3, lean: 0.5, even: 0.8 },
      bands: [0.012, 0.038, 0.17, 0.07] as [number, number, number, number], span: 0.28, cell: 9, wear: 0.3, blotch: 0.55,
      breaks: 0.1, accents: 0.3, corner: [0.6, 0.45] as [number, number], kin: [0.39, 0.26, 0.15] as Rgb,
      rose: [0.2, 0.142, 0.146] as Rgb, cream: [0.42, 0.36, 0.29] as Rgb, gold: [0.21, 0.137, 0.07] as Rgb, plum: [0.075, 0.042, 0.055] as Rgb,
    },
  },
} as const;

export type RoomSettings = typeof roomSettings;
