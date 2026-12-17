// The film cameras: for any moment of the film, where the camera of its shot stands, what it looks at, its lens and
// its focus (cut/SHOTS.md). A pure function of the time and of the things the shot looks at, so any frame can be asked
// for alone, in any order, and comes out the same on every run. The lens of each shot is read from the timeline
// (cut/shots.json); the moves follow the shot sheet and Film Draft 02.
import * as exact from '../core/exact';
import { apertureDiameterMm, blurShare, boundedAperture, filmBlur, lensSamples, verticalFovDeg } from './lens';
import { type TimedShot, type Timeline, shotAtFrame } from './timeline';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['film-cameras'] as const;

export type V3 = [number, number, number];

export interface FilmCamera {
  position: V3;
  target: V3;
  /** Vertical field of view in degrees, from the shot's focal length at 16:9. */
  fov: number;
  /** Lens opening radius in metres. */
  aperture: number;
  /** The distance in sharp focus, in metres. */
  focus: number;
  /** How far the lens's picture is moved in the frame (src/core/shift.ts). [0, 0] is no shift. */
  shift: [number, number];
}

/** A framing handed in by the scene: where a camera stands for it and how its picture is moved. */
export interface FilmFraming {
  position: V3;
  target: V3;
  shift: [number, number];
}

/** What the cameras look at. The scene works these out from the tree that stands in the shot. */
export interface FilmSubjects {
  /** Floor to the tip of the tree, in metres. */
  treeHeight: number;
  /** The hero wide of the framing rule: the first view. */
  hero: FilmFraming;
  /** The interface framing at the wide layout: the panel at the left, the tree right of centre. */
  panel: FilmFraming;
  /** A twig tip near the lens side of the tree, for the needle and foil macros. */
  twig: V3;
  /** A bulb of the strand, for the bulb macros. */
  bulb: V3;
  /** The first ornament hung, for S06 and the start of S19: its middle. */
  ornament: V3;
  /** Which hang point of the tree that is, so the film hangs it first and S07 puts its tag on it; null when the design hangs no ornament. */
  ornamentAt: number | null;
  /** How far that ornament's near face stands before its middle, toward a lens level with it, in metres: a ball's radius; 0 where S06 looks at a twig. */
  ornamentRadius: number;
  /** What holds that ornament: the place on the stem it hangs from, straight over its middle. S06 keeps it in the frame and sharp. The twig itself where S06 looks at one. */
  stem: V3;
  /** The ball S10 pushes in on. */
  ball: V3;
  /** The level way the lens of S10 stands off that ball, of length 1: straight out from the trunk, or turned toward the room's fire. */
  ballOut: V3;
  /** How far off that ball's middle the push of S10 starts, in metres: S10_PUSH.from, or nearer where the room stands in the lens's way there. */
  ballFrom: number;
  /** Half the width of that ball in metres; 0 where S10 looks at a thing that mirrors nothing. A ball shows the far room half of it behind its glass. */
  ballRadius: number;
  /** How far over that ball's middle the loop on its cap ends, in metres: the upper end of what S10's aim holds whole; 0 with no ball. */
  ballOver: number;
  /** How far the tree reaches from its trunk at its widest, in metres: where its skirt ends. */
  treeReach: number;
  /** Floor to the middle of the topper the design carries, on the trunk line, in metres. */
  starMiddle: number;
  /** How wide the bulb of the bulb macros is drawn, in metres. */
  bulbWidth: number;
  /** The front end of the room's left wall, in metres from the trunk; null where the room has none. */
  leftEnd: V3 | null;
}

const ASPECT = 16 / 9;
const RAD = Math.PI / 180;
/** S10: the push, in metres from the ball's middle: where it starts in a room that leaves the lens the place, and where it ends. */
export const S10_PUSH = { from: 1.2, to: 0.1 } as const;
/** S10: the ball's height over the frame's height from which the focus leaves the room in the ball for the glass's face, and at which it stands on it. */
export const S10_FILLS = { from: 0.9, to: 1.5 } as const;
/** S10: the share of the time from the first cue to the black by which the focus has reached the room in the ball, so the room stands sharp for the rest of it. */
export const S10_PULL_BY = 2 / 3;
/**
 * S10: the ball hangs with its cap and the loop on it, and they stand whole in the frame as long as the ball does;
 * the hook's wire runs on up out of the frame, as M2's does. The aim is on the middle of the three until their
 * height is `from` of the frame's; from there it goes down to the ball's own middle, where it stands when the
 * ball's own height is `to` of the frame's: when the ball alone fills it.
 */
export const S10_WHOLE = { from: 0.94, to: 1 } as const;
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const smooth = (x: number): number => { const k = clamp01(x); return k * k * (3 - 2 * k); };
const easeOut = (x: number): number => 1 - exact.pow(1 - clamp01(x), 3);
const dist = (a: V3, b: V3): number => exact.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The level direction from the trunk out through a point, and the level direction to its right as seen from outside. */
function outOf(p: V3): { out: V3; right: V3 } {
  const n = exact.hypot(p[0], p[2]) || 1;
  const out: V3 = [p[0] / n, 0, p[2] / n];
  return { out, right: [out[2], 0, -out[0]] };
}
const along = (p: V3, d: V3, k: number): V3 => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];

/**
 * S06, by the approved M1 (references/approved/M1.jpg, 2752 by 1536, a circle laid on its ball: the lead's ruling of
 * 2:39 AM MT, Dec 13). Three measures of that picture stand when the push ends:
 * the ball is 0.435 of the frame's width wide, its middle stands 0.735 of the width across, and 0.45 of its height
 * is under the bottom edge.
 */
/** S06: how far the lens stands from the ball's middle, in metres, as the push starts and as it ends. At the end a Small ball (50 mm) is 0.434 of the frame's width wide through the shot's lens of 13.6 degrees. */
export const S06_AWAY: readonly [number, number] = [0.342, 0.272];
/** S06: the ball's width at the push's end, as a share of the frame's width. M1's measure, which S06_AWAY is set to. */
export const S06_WIDE = 0.435;
/** S06: the width of the ball S06_AWAY is set for, in metres: the catalogue's smallest, which M1's ball is. */
export const S06_BALL = 0.05;
/**
 * S06: how many times S06_AWAY the lens stands from the first ball: the ball's own width over the width S06_AWAY
 * is set for (the lead's decision (316) of Dec 14). A design hangs the first ball in the smallest size it has,
 * which need not be the catalogue's smallest; the lens stands back by the ball's width, so the ball is as wide in
 * the frame as M1's whatever its size, and both its sides stand inside the frame. It is 1 for a ball of M1's size,
 * and where S06 looks at a twig (no radius).
 */
export function s06Back(radius: number): number {
  return radius > 0 ? (2 * radius) / S06_BALL : 1;
}
/** S06: where the ball's middle stands across the frame, the whole shot. */
export const S06_ACROSS = 0.735;
/** S06: the share of the ball's height under the bottom edge when the push ends. Before the end it is less. */
export const S06_CUT = 0.45;
/**
 * S06: the least the stem stands from the top edge, as a share of the frame's width: the frame's own line for a
 * macro's subject (MACRO_EDGE of src/scenes/framingChecks.ts, which measures it so). The real ball hangs close
 * under its stem and M1's cut leaves the stem well inside this line. The stand-in hangs 20 mm lower, and M1's cut
 * would put its stem 4.6 percent from the edge: there the stem is held on this line and more of the ball is under
 * the bottom edge.
 */
export const S06_STEM_EDGE = 0.08;

/** A camera on a circle round the trunk. A larger angle is a camera farther to its own right. */
function orbit(angleDeg: number, radius: number, height: number, aim: number): { position: V3; target: V3 } {
  const a = angleDeg * RAD;
  return { position: [exact.sin(a) * radius, height, exact.cos(a) * radius], target: [0, aim, 0] };
}

/** A framing turned round the trunk by an angle, the camera going to its right for a larger one. */
function turned(f: FilmFraming, angleDeg: number): { position: V3; target: V3 } {
  const a = angleDeg * RAD;
  const c = exact.cos(a);
  const s = exact.sin(a);
  const turn = (p: V3): V3 => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
  return { position: turn(f.position), target: turn(f.target) };
}

/** The point looked at, swung round the camera by an angle: below 0 the camera looks to its left. */
function panned(position: V3, target: V3, yawDeg: number): V3 {
  const a = -yawDeg * RAD;
  const dx = target[0] - position[0];
  const dz = target[2] - position[2];
  return [position[0] + dx * exact.cos(a) + dz * exact.sin(a), target[1], position[2] - dx * exact.sin(a) + dz * exact.cos(a)];
}

/** The end card focuses this near, in metres, so nothing of the room is sharp; the title stands in that plane. */
export const CARD_FOCUS = 0.3;
/**
 * The end card lands over this many beats from the first frame of its shot. Until it has landed it does not cover the
 * picture, and what is under it is the photo's print (the cut: "Dissolve from the photo"): through those frames the
 * film keeps the photo's own lens, focus and shift. From the first frame the card is whole the shot has its own lens.
 */
export const CARD_LANDS_BEATS = 1.5;
/** How far the end card has landed, `local` seconds into its shot: 0 to 1, and 1 from the frame it is whole. */
export function cardLanded(local: number, beat: number): number {
  return clamp01(local / (CARD_LANDS_BEATS * beat));
}

/** The whip pans start this far off the tree, in degrees, and land inside this share of a beat. */
export const WHIP_FROM_DEG = -70;
export const WHIP_BEATS = 0.8;

/** A bulb of the bulb macros takes this share of the frame's height, whatever its size, and the lens comes no nearer than this, in metres. */
export const BULB_SHARE = 0.45;
export const BULB_NEAREST = 0.06;

/**
 * S12's arc about the trunk, in degrees from the hero's line toward the camera's right. The lens gives way to the
 * room, not the room to the lens: in the living room's plan the armchair stands to the right of the presents and
 * the hearth's wood stack to the left, and from the lens's 3 m and 0.3 m the chair's box is clear of the tree's
 * outline between about -44.6 and 6.2 degrees and the wood stack's from about -40.4 on. The arc is what is clear
 * of both, 45 of the 50 degrees the cut first asked for. `tests/film-s12-chair.test.ts` holds every frame to it.
 */
export const S12_ARC = { from: -40, to: 5 } as const;

/**
 * The cameras of the light show (shots S13 to S18 of the cut; the lead's decisions (784) and (790) of Dec 16).
 *  - SHOW_ORBIT: L2's orbit, `half` degrees to either side of the front, `away` metres from the trunk, the lens
 *    `up` metres over the floor, aimed at `aim` of the tree's height.
 *  - SHOW_ORNAMENT_AWAY: how far L3's lens stands from the ornament's middle, in metres.
 *  - SHOW_LOW: the part of S12's low arc (S12_ARC) that L5 travels, in degrees.
 *  - SHOW_HOME_IN: how far L6 stands in from the hero wide toward its aim, a share of the way.
 */
export const SHOW_ORBIT = { half: 12.5, away: 2.5, up: 1.2, aim: 0.5 } as const;
export const SHOW_ORNAMENT_AWAY = 0.6;
/** How far the lens of S01 stands from the twig where the cut names no distance, in metres. */
export const S01_AWAY = 0.45;
/** How far under the twig's own place the frame of S01 stands, in metres: a third of its height at 0.45 m, the most that keeps the twig inside the frame's line (MACRO_EDGE). */
export const S01_DOWN = 0.031;
/**
 * How far to the right of the twig's own place the frame of S01 stands, in metres: the two bulbs stand left and
 * right of its middle with the needles dense round them, and the bare stem above them stands off the middle (the
 * lead's decision (825) of Dec 16, point 4).
 */
export const S01_RIGHT = 0.045;
export const SHOW_LOW = { from: -30, to: -10 } as const;
export const SHOW_HOME_IN = 0.05;

/**
 * The lens of S09 stands on the floor in front of the tree, on the hero's line: this far outside the tree's widest
 * reach, in metres, and this high off the floor. It stood 0.5 m outside, beside the stand, and from there the sight
 * line to the star climbed at about 60 degrees, through the twigs that stand round the top of the leader: of the
 * star's face 14 points in 100 were seen on the 7.5 ft tree, and it was 22 pixels tall in a frame 540 high. From
 * here the line climbs at about 35 degrees and passes over them. `tests/film-star.test.ts` holds what is seen.
 */
export const STAR_LENS_OUTSIDE = 2.4;
export const STAR_LENS_UP = 0.2;
/** The lens of S09 stands this far round the trunk from the hero's line, in degrees toward the camera's right: on it, so the star is seen face on and the armchair stands clear of the tree. */
export const STAR_LENS_BEARING = 0;
/**
 * Where the middle of the star stands in the frame of S09: this share of the frame's height below the top edge, in
 * the middle of the width (the lead's ruling of Dec 12, 7:27 AM MT; Film Draft 02 has it about 0.35 down). The lens
 * is 28 mm in the cut list, 39.8 degrees tall, within two degrees of the 38 the draft's own camera has, so the frame
 * holds the room and the tree under the star as the draft's does.
 */
export const STAR_DOWN = 0.34;

/** How far a whip may start off its aim, in degrees below 0: no farther than where the left edge of the frame meets a point of the room. */
function whipFrom(eye: V3, aim: V3, end: V3 | null, fov: number): number {
  if (!end) return WHIP_FROM_DEG;
  const ax = aim[0] - eye[0], az = aim[2] - eye[2];
  const ex = end[0] - eye[0], ez = end[2] - eye[2];
  // The angle from the aim round to the point, to the lens's left, in the level plane.
  const toEnd = exact.atan2(ax * ez - az * ex, ax * ex + az * ez) / RAD;
  const halfWide = exact.atan(exact.tan((fov * RAD) / 2) * ASPECT) / RAD;
  // The point lies to the right of the aim, or behind the lens: nothing limits the whip.
  if (!(toEnd < 0)) return WHIP_FROM_DEG;
  return Math.max(WHIP_FROM_DEG, Math.min(0, toEnd + halfWide));
}

/** The distance at which a tree of a height fills a share of the frame's height through a lens. */
function distanceFor(treeHeight: number, share: number, fov: number): number {
  return treeHeight / share / (2 * exact.tan((fov * RAD) / 2));
}

/** The time of a cue of a shot, in seconds from the start of the shot; the shot's length when it has no such cue. */
function cueAt(shot: TimedShot, index: number, fps: number): number {
  const cue = shot.cues[index];
  return cue ? (cue.frame - shot.startFrame) / fps : shot.frames / fps;
}

/**
 * The camera of one shot, `local` seconds into it. `beat` is the length of a beat in seconds. S20 holds still from
 * its photo cue on, and S21 keeps that place: `timeline` gives both their shots. While its card lands S21 keeps the
 * whole of the photo's camera, and its own lens from the frame the card is whole (CARD_LANDS_BEATS).
 */
export function shotCamera(timeline: Timeline, shot: TimedShot, local: number, s: FilmSubjects): FilmCamera {
  // The opening under the bound on the shot's focus blur (src/film/lens.ts; decisions (784) point 3 and (787) point
  // 4): the share the cut gives the shot, or the address's word `blur` over every shot. A shot with neither keeps the
  // open camera, the same object.
  const cam = openCamera(timeline, shot, local, s);
  const aperture = boundedAperture(cam.aperture, cam.focus, dist(cam.position, cam.target), cam.fov, ASPECT, filmBlur() ?? shot.lens.blur ?? null);
  return aperture === cam.aperture ? cam : { ...cam, aperture };
}

/** The camera of one shot with the opening its lens and stop give, before the film's bound on its focus blur. */
function openCamera(timeline: Timeline, shot: TimedShot, local: number, s: FilmSubjects): FilmCamera {
  const fps = timeline.grid.fps;
  const beat = 60 / timeline.grid.bpm;
  const length = shot.frames / fps;
  const u = clamp01(local / length);
  const fov = shot.lens.verticalFovDeg;
  const aperture = apertureDiameterMm(shot.lens.focalMm, shot.lens.fStop) / 2000;
  const h = s.treeHeight;
  const make = (position: V3, target: V3, focus: number = dist(position, target), shift: [number, number] = [0, 0]): FilmCamera => ({ position, target, fov, aperture, focus: Math.max(0.03, focus), shift });
  /** A macro: the lens `away` metres out from a point, slid `slide` metres to its right, looking `aside` metres to the right of it. */
  const macro = (p: V3, away: number, slide: number, aside: number, lift = 0): FilmCamera => {
    const { out, right } = outOf(p);
    const eye = along(along(p, out, away), right, slide);
    return make([eye[0], eye[1] + lift, eye[2]], along(p, right, slide + aside), away);
  };
  /** How wide the frame is at a distance, in metres. */
  const frameWidth = (away: number): number => 2 * away * exact.tan((fov * RAD) / 2) * ASPECT;

  switch (shot.code) {
    case 'S01': {
      // Slider along the twig, about 6 cm, the lens as far from the needles as the cut says (lens.away): far enough
      // that one whole spray stands in the frame and no sharp needle is broader than a 60th of its width (the
      // lead's decision (800) of Dec 16). The focus lies on the spray from the first frame to the last.
      const away = shot.lens.away ?? S01_AWAY;
      // The frame is narrower than the travel, so the lens turns toward the cluster as it slides: the aim follows a
      // quarter of the way and the cluster drifts across the frame without leaving it.
      const slide = lerp(-0.03, 0.03, smooth(u));
      // The frame stands S01_DOWN under the twig's own place: off a bulb that hides behind the needles above and
      // lights one fan of them flat (the lead's decision (814) of Dec 16, point 3), on the bulb below it.
      const low: V3 = [s.twig[0], s.twig[1] - S01_DOWN, s.twig[2]];
      return macro(along(low, outOf(low).right, S01_RIGHT), away, slide, -slide * SLIDER_HOLD);
    }
    case 'S02': {
      // Crane: from 0.35 m up at the stand to the hero framing, settled by 4.3 (three beats before the end of the shot).
      const e = smooth(local / Math.max(1e-6, length - 2 * beat));
      const low: V3 = [s.hero.position[0] - 0.6, 0.35, s.hero.position[2] * 0.72];
      return make(mix(low, s.hero.position, e), mix([0, h * 0.3, 0], s.hero.target, e), undefined, [lerp(0, s.hero.shift[0], e), lerp(0, s.hero.shift[1], e)]);
    }
    case 'S03': {
      // Rising orbit: a quarter turn to the camera's right, lifting from 1.0 m to 1.6 m, a little looser than the hero wide.
      const e = smooth(u);
      const o = orbit(lerp(-45, 45, e), distanceFor(h, 0.62, fov), lerp(1.0, 1.6, e), h / 2);
      return make(o.position, o.target);
    }
    case 'S04': {
      // Four locked set-ups, one a beat: the bulb on the left third, the right third, the left, the right.
      // The lens stands where the bulb takes one share of the frame's height, so a large bulb is not a wall of light.
      const i = Math.min(3, Math.floor(local / beat + 1e-6));
      // As far off as the cut says (lens.away), for a cluster of bulbs with the needles they light.
      const away = shot.lens.away ?? Math.max(BULB_NEAREST, s.bulbWidth / BULB_SHARE / (2 * exact.tan((fov * RAD) / 2)));
      return macro(s.bulb, away, 0, (i % 2 === 0 ? 1 : -1) * (frameWidth(away) / 6));
    }
    case 'S05': {
      // Dolly: a slow push toward the tree, about a hand's width a beat, from the interface framing.
      const push = (0.1 * local) / beat;
      const d = dist(s.panel.position, s.panel.target);
      return make(mix(s.panel.position, s.panel.target, push / d), s.panel.target, d - push, s.panel.shift);
    }
    case 'S06': {
      // A slow arc of about 20 degrees round the ornament with a push of 7 cm, to where the ball is as wide as M1's.
      // Before a ball wider than M1's the lens stands back by its width over M1's (s06Back), and the push is as
      // much longer.
      const e = smooth(u);
      const back = s06Back(s.ornamentRadius);
      const away = lerp(S06_AWAY[0], S06_AWAY[1], e) * back;
      const a = lerp(-10, 10, e) * RAD;
      const { out, right } = outOf(s.ornament);
      const eye = along(along(s.ornament, out, away * exact.cos(a)), right, away * exact.sin(a));
      // The focus stays on the plane of the ball's middle through the shot (the lead's ruling of 1:03 AM MT, Dec 13,
      // by the approved M1): the lens stands level with the ball's middle and looks straight at it, so that plane is
      // upright and the stem, the hook, the cap and the ball's edge all stand on it.
      // The picture is moved in the frame, as on a view camera, and nothing in it is turned: the ball sits right of
      // centre where M1's does (S06_ACROSS). When the push ends the ball has left by the bottom edge as far as M1's
      // (S06_CUT), and the stem it hangs from stands where that puts it, never nearer the top edge than the frame's
      // own line for a macro's subject (S06_STEM_EDGE: the stand-in's stem). The stem keeps that place in the frame the
      // whole shot: before the end the lens is farther, so the ball is smaller and less of it is under the edge.
      if (s.ornamentAt === null) return make(eye, along(s.ornament, right, -frameWidth(away) * (S06_ACROSS - 0.5)), away);
      const tall = frameWidth(away) / ASPECT;
      const over = s.stem[1] - s.ornament[1];
      const held = Math.min((over + s.ornamentRadius * (1 - 2 * S06_CUT)) / (frameWidth(S06_AWAY[1] * back) / ASPECT), 1 - S06_STEM_EDGE * ASPECT);
      return make(eye, s.ornament, away, [S06_ACROSS - 0.5, 0.5 + (over - held * tall) / tall]);
    }
    case 'S07': {
      // Orbit at chest height through about 40 degrees, from the interface framing.
      const o = turned(s.panel, lerp(-20, 20, smooth(u)));
      return make([o.position[0], 1.25, o.position[2]], o.target, undefined, s.panel.shift);
    }
    case 'S08': {
      // High spiral: from above the top, about 120 degrees round the tree to the camera's right, sinking as it goes.
      const e = smooth(u);
      const o = orbit(lerp(-60, 60, e), lerp(2.75, 2.35, e), lerp(h + 0.25, h * 0.74, e), lerp(h * 0.62, h * 0.42, e));
      return make(o.position, o.target);
    }
    case 'S09': {
      // Locked on the floor in front of the tree, 0.2 m up, looking up it to the star. A small settle as the star seats on its cue.
      const since = local - cueAt(shot, 1, fps);
      const settle = since >= 0 ? 0.02 * exact.exp(-since * 8) : 0;
      // Far enough outside the tree's widest reach that the star is seen over the top branches (STAR_LENS_OUTSIDE).
      // No skirt and no gift lies there before S11.
      const out = s.treeReach + STAR_LENS_OUTSIDE;
      const o = orbit(STAR_LENS_BEARING, out, STAR_LENS_UP - settle, h);
      const eye = o.position;
      const star: V3 = [0, s.starMiddle, 0];
      // The aim is on the trunk, so far below the star that the star's middle stands STAR_DOWN of the frame's height
      // under the top edge, with the tree and the room under it. The focus is on the star.
      const up = exact.atan2(s.starMiddle - eye[1], out) - exact.atan((1 - 2 * STAR_DOWN) * exact.tan((fov * RAD) / 2));
      return make(eye, [0, eye[1] + out * exact.tan(up), 0], dist(eye, star));
    }
    case 'S10': {
      // Dolly: one long push straight at the ball, from 1.2 m on, slowing as it arrives at the beat of black.
      // The lens stands off the ball on the way the subjects name (`ballOut`), level with its middle. It starts
      // where the subjects say (`ballFrom`): at 1.2 m, or nearer where a wall or a thing of the room stands there.
      const arrive = cueAt(shot, 2, fps);
      // It ends as far off as the cut says (lens.away): while the ball's rim is still in the frame (the lead's
      // decision (800) of Dec 16, point 7), so the focus never leaves the room in the ball for the glass's face.
      const to = Math.min(s.ballFrom, shot.lens.away ?? S10_PUSH.to);
      const away = lerp(s.ballFrom, to, easeOut(local / Math.max(1e-6, arrive)));
      // The aim: on the middle of ball, cap and loop while the three stand whole in the frame, then on the ball.
      const r = s.ballRadius;
      const tallAll = (r + s.ballOver) / (2 * away * exact.tan((fov * RAD) / 2));
      // The three's height over the frame's when the ball's own is `to` of it: where the aim has come down.
      const tallBall = (S10_WHOLE.to * (r + s.ballOver)) / Math.max(1e-9, 2 * r);
      const whole = 1 - smooth((tallAll - S10_WHOLE.from) / Math.max(1e-9, tallBall - S10_WHOLE.from));
      const aim: V3 = [s.ball[0], s.ball[1] + ((s.ballOver - r) / 2) * whole, s.ball[2]];
      const cam = make(along(s.ball, s.ballOut, away), aim, away);
      // The focus stays on the ball for the push, then goes to the room in its reflection. A ball is a curved
      // mirror: it shows the far room half its radius behind its glass, so the room in it stands (away - r / 2)
      // from the lens, never metres off as in a flat mirror. (MEASURED at frame 942 of the preview: focused 2.5 m
      // off, the frame stood 41 of 255 away from the same frame with no opening, on average; focused on that
      // image, 5.) While the ball stands whole in the frame the focus is on the image: the room in the ball is
      // sharp, and the cap, the rim and the glass's face lie as near to it as they can, half a radius to either
      // side. As the ball outgrows the frame the focus settles on the glass's own face, its pits and marks, and
      // from the first cue it is pulled through the glass to the room, where it stands for the last third of the bar.
      const image = away - r / 2;
      const fills = smooth((r / (away * exact.tan((fov * RAD) / 2)) - S10_FILLS.from) / (S10_FILLS.to - S10_FILLS.from));
      const pull = smooth((local - cueAt(shot, 1, fps)) / Math.max(1e-6, (arrive - cueAt(shot, 1, fps)) * S10_PULL_BY));
      return { ...cam, focus: lerp(lerp(image, away - r, fills), image, pull * pull) };
    }
    case 'S11': {
      // Dolly: a slow push in on the hero wide.
      const k = lerp(-0.08, 0.05, 0.85 * easeOut(u) + 0.15 * u);
      const eye = mix(s.hero.position, s.hero.target, k);
      return make(eye, s.hero.target, undefined, s.hero.shift);
    }
    case 'S12': {
      // Low orbit, 0.3 m above the floor, through 45 degrees to the camera's right.
      const o = orbit(lerp(S12_ARC.from, S12_ARC.to, 0.6 * smooth(u) + 0.4 * u), 3.0, 0.3, h * 0.55);
      return make(o.position, o.target, dist(o.position, [0, h / 3, 0]));
    }
    case 'S13':
      // The light show, L1. Locked on the hero wide: the whole tree and the room, where the motions read.
      return make(s.hero.position, s.hero.target, undefined, s.hero.shift);
    case 'S14': {
      // L2. A slow orbit of 25 degrees at chest height, the middle of the tree filling the frame.
      const o = orbit(lerp(-SHOW_ORBIT.half, SHOW_ORBIT.half, smooth(u)), SHOW_ORBIT.away, SHOW_ORBIT.up, h * SHOW_ORBIT.aim);
      return make(o.position, o.target);
    }
    case 'S15': {
      // L3. Whip pan to the right that lands on an ornament inside the first beat, then locked: the strand's
      // colour on the ornament's face.
      const { out } = outOf(s.ornament);
      const away = shot.lens.away ?? SHOW_ORNAMENT_AWAY;
      const eye = along(s.ornament, out, away);
      const off = whipFrom(eye, s.ornament, s.leftEnd, fov) * (1 - easeOut(local / (WHIP_BEATS * beat)));
      return make(eye, panned(eye, s.ornament, off), away - s.ornamentRadius);
    }
    case 'S16': {
      // L4. Slider: about 5 cm past the bulb, the lens turning toward it as in S01, as far off as the cut says.
      const away = shot.lens.away ?? Math.max(BULB_NEAREST, s.bulbWidth / BULB_SHARE / (2 * exact.tan((fov * RAD) / 2)));
      const slide = lerp(-0.025, 0.025, smooth(u));
      return macro(s.bulb, away, slide, -slide * SLIDER_HOLD);
    }
    case 'S17': {
      // L5. Whip pan to the right that lands on the tree inside the first beat, then S12's low orbit, 0.3 m above
      // the floor, through SHOW_LOW's part of its arc.
      const o = orbit(lerp(SHOW_LOW.from, SHOW_LOW.to, u), 3.0, 0.3, h * 0.55);
      const off = whipFrom(o.position, o.target, s.leftEnd, fov) * (1 - easeOut(local / (WHIP_BEATS * beat)));
      return make(o.position, panned(o.position, o.target, off), dist(o.position, [0, h / 3, 0]));
    }
    case 'S18': {
      // L6. Locked on the hero wide, a step nearer than L1 (SHOW_HOME_IN), for the hush before the lamps go down.
      const eye = mix(s.hero.position, s.hero.target, SHOW_HOME_IN);
      return make(eye, s.hero.target, undefined, s.hero.shift);
    }
    case 'S19':
    case 'S20':
    case 'S21': {
      // S19 and S20 are one pull back: from 0.5 m off a branch, straight back out of the tree, rising to a high wide.
      // It stops dead on the photo cue of S20 and holds. S21 keeps that place behind the title, with nothing sharp.
      const s19 = timeline.shots.find((x) => x.code === 'S19') ?? shot;
      const s20 = timeline.shots.find((x) => x.code === 'S20') ?? shot;
      const snap = s20.cues.length ? s20.cues[s20.cues.length - 1]!.frame : s20.endFrame;
      const whole = Math.max(1, snap - s19.startFrame) / fps;
      const now = shot.code === 'S21' ? whole : Math.min(whole, (shot.startFrame - s19.startFrame) / fps + local);
      const k = smooth(now / whole);
      const { out } = outOf(s.ornament);
      const near = along(s.ornament, out, 0.5);
      const wide = s.panel.position;
      const high: V3 = [wide[0] * 1.25, wide[1] + 0.75, wide[2] * 1.25];
      // One curve through the three places, so the pull back has no corner at the cut from S19 to S20.
      const eye = mix(mix(near, wide, k), mix(wide, high, k), k);
      const aim = mix(s.ornament, [s.panel.target[0], h * 0.46, 0], smooth(k * 1.6));
      const shift: [number, number] = [s.panel.shift[0] * k, s.panel.shift[1] * k];
      if (shot.code === 'S21') {
        // While the card lands the print is under it, so the camera is the photo's own, whole: the lens of S20 where
        // it stopped, its focus and its shift. S20 holds from its photo on, so its last moment is that camera.
        if (cardLanded(local, beat) < 1 && s20 !== shot) return openCamera(timeline, s20, s20.frames / fps, s);
        // The card whole: the title stands in the plane of focus, in the middle of the frame, so its picture is not moved.
        return make(eye, aim, CARD_FOCUS, [0, 0]);
      }
      // The focus holds on the branch's ornament for the first bar, then follows back to the whole tree.
      const follow = smooth((now - length / 2) / (length / 2));
      return make(eye, aim, lerp(dist(eye, s.ornament), dist(eye, [0, h / 2, 0]), shot.code === 'S19' ? follow : 1), shift);
    }
    default:
      // A shot the sheet has no move for stands at the hero wide, so a longer cut still draws.
      return make(s.hero.position, s.hero.target, undefined, s.hero.shift);
  }
}

/**
 * The lens points a frame of this camera needs for its focus blur to be a blur and not the scene many times over
 * (lensSamples, src/film/lens.ts), no more than `taps`: by the wider of its blur of a far point and of its aim.
 */
export function cameraLensPoints(cam: FilmCamera, taps: number): number {
  return lensSamples(blurShare(cam.aperture, cam.focus, dist(cam.position, cam.target), cam.fov, ASPECT), taps);
}

/** The frame a time falls in, kept inside the film. A time inside a frame's open shutter belongs to that frame. */
export function frameOfTime(timeline: Timeline, seconds: number): number {
  return Math.min(timeline.frames - 1, Math.max(0, Math.floor(seconds * timeline.grid.fps + 1e-6)));
}

/** The film's camera at a time in seconds. The shot is the one the time's frame belongs to. */
export function filmCameraAt(timeline: Timeline, seconds: number, subjects: FilmSubjects): FilmCamera {
  const shot = shotAtFrame(timeline, frameOfTime(timeline, seconds));
  return shotCamera(timeline, shot, Math.max(0, seconds - shot.startFrame / timeline.grid.fps), subjects);
}

/** The vertical field of view of a focal length at the film's frame shape, for a caller that has no timeline. */
export const filmFov = (focalMm: number): number => verticalFovDeg(focalMm, ASPECT);

/** A macro slider keeps its subject in the frame by turning toward it: the aim travels this share less than the lens does. */
export const SLIDER_HOLD = 0.75;

/** The shots that look at one small thing from close by, and the thing each one keeps sharp. */
// S06's subject is what holds the ball (the lead's ruling of 1:03 AM MT, Dec 13, by the approved M1): the stem with
// the hook on it. The ball under it may leave by the bottom edge.
export const MACRO_SUBJECTS: Readonly<Record<string, 'twig' | 'bulb' | 'stem' | 'ball' | 'ornament'>> = {
  S01: 'twig', S04: 'bulb', S06: 'stem', S10: 'ball', S15: 'ornament', S16: 'bulb',
};

/** The shots that open on a whip pan (config film.softTransitions): the aim swings onto the subject inside WHIP_BEATS. */
export const WHIP_SHOTS: readonly string[] = ['S15', 'S17'];

/** How many frames into a shot its whip pan has landed and the framing is the shot's own: 0 for a shot with none. */
export function whipFrames(code: string, grid: { fps: number; bpm: number }): number {
  return WHIP_SHOTS.includes(code) ? Math.ceil((WHIP_BEATS * 60 * grid.fps) / grid.bpm - 1e-9) : 0;
}

/** The focused subject of a macro shot, in metres; null for a shot that is not one. */
export function macroSubject(code: string, subjects: FilmSubjects): V3 | null {
  const which = MACRO_SUBJECTS[code];
  return which ? subjects[which] : null;
}

/**
 * Where a point stands in the frame of a camera: x from the left and y from the top, as shares; null behind the lens.
 * `away` is how far ahead of the lens it is in metres, and `half` the tangent of half the field of view, so a length
 * of `m` metres there is `m / (2 * away * half)` of the frame's height.
 */
export function placeInFilmFrame(camera: Pick<FilmCamera, 'position' | 'target' | 'fov' | 'shift'>, aspect: number, point: V3): { x: number; y: number; away: number; half: number } | null {
  const f: V3 = [camera.target[0] - camera.position[0], camera.target[1] - camera.position[1], camera.target[2] - camera.position[2]];
  const fl = exact.hypot(f[0], f[1], f[2]) || 1;
  f[0] /= fl; f[1] /= fl; f[2] /= fl;
  // Right is ahead crossed with up; up in the frame is right crossed with ahead.
  const r: V3 = [-f[2], 0, f[0]];
  const rl = exact.hypot(r[0], r[2]) || 1;
  r[0] /= rl; r[2] /= rl;
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d: V3 = [point[0] - camera.position[0], point[1] - camera.position[1], point[2] - camera.position[2]];
  const away = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
  if (!(away > 1e-6)) return null;
  const half = exact.tan((camera.fov * Math.PI) / 360);
  return {
    x: 0.5 + camera.shift[0] + (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / (2 * away * half * aspect),
    y: 0.5 + camera.shift[1] - (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / (2 * away * half),
    away,
    half,
  };
}
