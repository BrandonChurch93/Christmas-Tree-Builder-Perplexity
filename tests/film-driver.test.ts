import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout, STAR_BURST_FLOOR, TOPPER_GLOW_LEVEL } from '../src/scenes/blockout';
import { cardSize, CARD_WIDTH } from '../src/scenes/endCard';
import { familyOf } from '../src/app/design';
import { BULB_SHARE, S10_FILLS, S10_PULL_BY, S10_PUSH, S10_WHOLE, STAR_DOWN, STAR_LENS_OUTSIDE, WHIP_FROM_DEG, filmCameraAt, placeInFilmFrame } from '../src/film/cameras';
import { BALL_COLOUR, BALL_COLOURS, BALL_FAMILY, BALL_FINISH, goldOf, isFilmBall, BALL_MIRRORS, BALL_PLACE, BALL_SET, BALL_LENS_CLEAR, ballPushFrom, filmBalls, FIRST_COLOUR, FIRST_FINISH, firstSize, ballLensWay, loopOver, ballsOf, createFilmDriver, filmSubjects, ornamentToward, pickBall, seatFirst, setBall, shownDesign } from '../src/scenes/filmDriver';
import { strandBulbs, treeOf } from '../src/scenes/trees';
import { STANDIN_BULB_WIDTH } from '../src/world/lights/standin';
import { ballShape, MAT_WIRE } from '../src/world/ornaments/ballShape';
import { ornamentSettings } from '../src/world/ornaments/ornamentSettings';
import { ornamentCentre, ornamentWidth } from '../src/world/ornaments/standin';
import { hangPoint } from '../src/world/tree/grow';
import { topperBox } from '../src/world/trim/standin';
import { ROOM_SIZE, inPlan, inWorld, roomPlan } from '../src/world/rooms/plan';
import { momentReport } from '../src/scenes/playing';
import { OWN_PICTURE_FACES, STAR_RAYS } from '../src/film/looks';
import { ownFaceShare } from '../src/film/lens';
import { firstView, themeDesign } from '../src/scenes/themes';

const config = raw as unknown as Config;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const fps = config.film.fps;
const marks = config.film.landmarks;
const driver = createFilmDriver(config, tl);
const shot = (code: string) => tl.shots.find((s) => s.code === code)!;

describe('the film on the scene', () => {
  it('gives the same frame on every run, in any order', () => {
    const other = createFilmDriver(config, tl);
    for (const f of [1700, 3, 1330, 650, 3]) {
      const a = driver(f / fps);
      const b = other(f / fps);
      expect(momentReport(b.moment)).toEqual(momentReport(a.moment));
      expect(b.camera).toEqual(a.camera);
      expect(b.look).toEqual(a.look);
    }
  });

  it('shows the bare tree first, then the strand, then the ornaments, the garland and the star', () => {
    const at = (f: number) => driver(f / fps).moment;
    const bare = at(shot('S02').startFrame + 10);
    expect(bare.strands).toEqual([]);
    expect(bare.ornaments).toEqual([]);
    expect(bare.garland).toBeNull();
    expect(bare.topper).toBeNull();
    expect(at(shot('S03').endFrame - 1).strands.length).toBe(1);
    expect(at(shot('S06').cues[1]!.frame).ornaments.length).toBe(1);
    const all = at(shot('S08').startFrame);
    expect(all.ornaments.length).toBeGreaterThan(1);
    expect(all.garland).not.toBeNull();
    expect(all.topper).toBeNull();
    expect(at(shot('S09').cues[1]!.frame).topper).not.toBeNull();
    // The ornaments placed in S07 are the ones on the tree in S11.
    expect(at(shot('S11').startFrame).ornaments).toBe(at(shot('S07').endFrame - 1).ornaments);
  });

  it('keeps the one ornament of S06 among those of S07, and the same list for the same count', () => {
    const one = driver(shot('S06').cues[1]!.frame / fps).moment.ornaments;
    const some = driver((shot('S07').startFrame + 40) / fps).moment.ornaments;
    expect(some).toContain(one[0]);
    expect(driver((shot('S07').startFrame + 40) / fps).moment.ornaments).toBe(some);
  });

  it('sets each shot in its room, on its tree', () => {
    for (const s of tl.shots) {
      const m = driver((s.startFrame + 1) / fps).moment;
      if (s.room) expect(m.room.room).toBe(s.room);
    }
    expect(driver((shot('S16').startFrame + 1) / fps).moment.tree.species).toBe('aluminum');
    expect(driver((shot('S14').endFrame - 1) / fps).moment.tree.species).toBe('aluminum');
  });

  it('draws the star\'s own light by the burst as it lights: (1 + burst) times its glow from the frame it seats to the end of S09, and as it was on every other frame', () => {
    const b = createBlockout(config, firstView(config.catalogue, config.defaults, config.seed));
    b.film = driver;
    // How bright the topper is drawn: its material's colour, one number for the three channels.
    const level = (): number | null => {
      let found: number | null = null;
      b.scene.traverse((o) => {
        if (o.userData.part !== 'topper') return;
        o.traverse((m) => {
          const material = (m as { material?: { color?: { r: number } } }).material;
          if (material?.color) found = material.color.r;
        });
      });
      return found;
    };
    const s09 = shot('S09');
    const lit = s09.cues[1]!.frame;
    // No star on the last frame before S09. From the shot's first frame it comes down (the lead's ruling of Dec 12,
    // 12:48 PM MT) and is drawn before it lights with neither its glow nor the burst: as bright as the garland,
    // which is what hangs on the tree, and never over 1.
    const garlandLevel = (): number | null => {
      let found: number | null = null;
      b.scene.traverse((o) => {
        if (o.userData.part !== 'garland') return;
        o.traverse((m) => {
          const material = (m as { material?: { color?: { r: number } } }).material;
          if (material?.color) found = material.color.r;
        });
      });
      return found;
    };
    b.setTime((s09.startFrame - 1) / fps);
    expect(level()).toBeNull();
    expect(lit).toBeGreaterThan(s09.startFrame);
    for (let f = s09.startFrame; f < lit; f += 1) {
      b.setTime(f / fps);
      expect(b.filmFrame!.look.fx.starBurst, `frame ${f}`).toBe(0);
      expect(level(), `frame ${f}`).not.toBeNull();
      expect(garlandLevel(), `frame ${f}`).not.toBeNull();
      expect(level()!, `frame ${f}`).toBeCloseTo(garlandLevel()!, 12);
      expect(level()!, `frame ${f}`).toBeLessThanOrEqual(1);
    }
    // The glow's own level: the star is drawn at least TOPPER_GLOW_LEVEL bright, and what hangs on the tree is never
    // drawn over 1, so without the burst it is between the two.
    for (let f = lit; f < s09.endFrame; f += 1) {
      b.setTime(f / fps);
      // The draft's burst (film.js line 71): 1.5 on the frame, dying at 5 a second.
      const burst = 1.5 * Math.exp((-5 * (f - lit)) / fps);
      expect(burst, `frame ${f}`).toBeGreaterThan(STAR_BURST_FLOOR);
      expect(b.filmFrame!.look.fx.starBurst, `frame ${f}`).toBeCloseTo(burst, 12);
      const base = level()! / (1 + burst);
      expect(base, `frame ${f}`).toBeGreaterThanOrEqual(TOPPER_GLOW_LEVEL - 1e-12);
      expect(base, `frame ${f}`).toBeLessThanOrEqual(1 + 1e-12);
    }
    // On the frame it lights the star is drawn over twice its glow: 1 + 1.5.
    b.setTime(lit / fps);
    expect(level()!).toBeGreaterThanOrEqual(TOPPER_GLOW_LEVEL * (1 + STAR_RAYS.burst) - 1e-12);
    // After S09 the burst has died or is not on the timeline, and the star is drawn by its glow alone: on the first
    // frame of every later shot that has the star, and at the film's end.
    for (const code of ['S11', 'S12', 'S13', 'S14', 'S17', 'S19', 'S20']) {
      b.setTime(shot(code).startFrame / fps);
      expect(b.filmFrame!.look.fx.starBurst, code).toBeLessThan(STAR_BURST_FLOOR);
      const at = level();
      expect(at, code).not.toBeNull();
      expect(at!, code).toBeGreaterThanOrEqual(TOPPER_GLOW_LEVEL);
      expect(at!, code).toBeLessThanOrEqual(1);
    }
    // And in the app, with no film, the star has no burst.
    b.film = null;
    b.setTime(lit / fps);
    const app = level();
    expect(app).not.toBeNull();
    expect(app!).toBeLessThanOrEqual(1);
  });

  it('is drawn by the blockout: the camera of the shot, the dark, the flash and the title', () => {
    const b = createBlockout(config, firstView(config.catalogue, config.defaults, config.seed));
    b.film = driver;
    const sheet = (part: string) => b.scene.children.find((o) => o.userData.part === part);
    b.setTime(0);
    expect(b.filmFrame!.look.shot).toBe('S01');
    expect(b.camera.position.toArray()).toEqual(driver(0).camera.position);
    expect(b.lens().aperture).toBeGreaterThan(0);
    expect(sheet('dip')).toBeDefined();
    expect(b.counts.bulbs).toBe(0);
    b.setTime(marks.dropFrame / fps);
    expect(sheet('dip')).toBeDefined();
    expect(b.counts.bulbs).toBeGreaterThan(0);
    expect(b.lens().shift).toEqual(driver(marks.dropFrame / fps).camera.shift);
    b.setTime((marks.dropFrame + 100) / fps);
    expect(sheet('dip')).toBeUndefined();
    expect(sheet('title')).toBeUndefined();
    b.setTime((marks.endCardFrame + 40) / fps);
    expect(sheet('title')!.userData).toMatchObject({ standIn: true, kicker: config.name, title: config.film.endTitle, subLine: (shots as unknown as ShotsFile).shots.find((s) => s.code === 'S21')!.card!.subLine });
    // The lamps are held low under the end card, at the approved draft's 0.03 of the design's own setting (film.js, `st.lamp`).
    expect(driver((marks.endCardFrame + 40) / fps).design.lamps).toBeGreaterThan(0);
    expect(b.lamps).toBeCloseTo(driver((marks.endCardFrame + 40) / fps).design.lamps * 0.03, 12);
    // A still's own camera, or no driver, shows the app's picture again.
    b.film = null;
    b.setTime(0);
    expect(b.filmFrame).toBeNull();
    expect(sheet('title')).toBeUndefined();
    expect(b.lens().aperture).toBe(0);
    b.dispose();
  });

  it('keeps the base and the gifts away from S01 through S10 and brings them on the first frame of S11, to stay', () => {
    const codes = tl.shots.map((s) => s.code);
    const before = codes.slice(0, codes.indexOf('S11'));
    expect(before).toEqual(['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S08', 'S09', 'S10']);
    for (const s of tl.shots) {
      const early = before.includes(s.code);
      // The first frame, the middle and the last frame of every shot.
      for (const f of [s.startFrame, s.startFrame + Math.floor(s.frames / 2), s.endFrame - 1]) {
        const fr = driver(f / fps);
        expect(fr.look.base, `${s.code} f${f}`).toBe(!early);
        if (early) expect(fr.moment.base, `${s.code} f${f}`).toBeNull();
        else expect(fr.moment.base, `${s.code} f${f}`).toBe(fr.design);
      }
    }
    // The design of the drop does carry gifts, so the line above says something about them too.
    const drop = driver(shot('S11').startFrame / fps);
    expect(drop.design.gifts).toBeGreaterThan(0);
    expect(driver((shot('S11').startFrame - 1) / fps).moment.base).toBeNull();
  });

  it('draws the tree of S01 to S10 in its stand with no base and no gifts, and the base and the gifts from S11 with no stand', () => {
    const b = createBlockout(config, firstView(config.catalogue, config.defaults, config.seed));
    b.film = driver;
    const parts = (part: string): number => b.scene.children.filter((o) => o.userData.part === part).length;
    for (const code of ['S02', 'S03', 'S07', 'S09']) {
      const s = shot(code);
      b.setTime((s.startFrame + Math.floor(s.frames / 2)) / fps);
      expect([parts('stand'), parts('base'), parts('gifts')], code).toEqual([1, 0, 0]);
    }
    for (const code of ['S11', 'S12', 'S20']) {
      const s = shot(code);
      b.setTime((s.startFrame + Math.floor(s.frames / 2)) / fps);
      expect([parts('stand'), parts('base'), parts('gifts')], code).toEqual([0, 1, 1]);
    }
    b.dispose();
  });

  it('sizes the end card as a share of the frame in the plane it stands in: the whole frame', () => {
    const { width, height } = cardSize(40, 16 / 9, 0.3);
    expect(width).toBeCloseTo(2 * 0.3 * Math.tan((20 * Math.PI) / 180) * (16 / 9) * CARD_WIDTH, 12);
    // The card fills the frame: as wide as the frame is in that plane, and as tall.
    expect(CARD_WIDTH).toBe(1);
    expect(height).toBeCloseTo(2 * 0.3 * Math.tan((20 * Math.PI) / 180), 12);
  });

  it('shows the cabin as the cut asks: the Winter White theme with its blue spruce and cool white strand, edited into the cabin with a dusting of snow and Twinkle', () => {
    const cat = config.catalogue;
    const white = cat.themes.find((t) => t.name === 'Winter White')!;
    for (const code of ['S17', 'S18']) {
      const s = shot(code);
      for (const f of [s.startFrame, s.startFrame + 20, s.endFrame - 1]) {
        const fr = driver(f / fps);
        expect(fr.moment.room.room, code).toBe('cabin');
        expect(fr.design.species, code).toBe('spruce');
        expect(fr.design.lightColour, code).toBe('cool');
        expect(fr.design.motion, code).toBe('twinkle');
        expect(fr.design.lights, code).toBe(white.lights);
        expect(fr.design.bulb, code).toBe(white.bulb);
      }
    }
    const s17 = shot('S17');
    expect(driver(s17.startFrame / fps).design.snow).toBe('light');
    // S18 steps the snow on its cues: none, a dusting, heavy.
    const s18 = shot('S18');
    const seen = new Set<string>();
    for (let f = s18.startFrame; f < s18.endFrame; f++) seen.add(driver(f / fps).design.snow);
    expect([...seen]).toEqual(['none', 'light', 'heavy']);
  });
  it('turns the ball of S10 to the fire: it hangs on the hearth\'s side and the lens pushes in with its back to the hearth', () => {
    const s10 = shot('S10');
    const fr = driver(s10.startFrame / fps);
    const plan = roomPlan(fr.design.room);
    const fire = inWorld(plan, plan.boxes.find((b) => b.name === BALL_MIRRORS)!.at);
    const tree = treeOf(fr.design.species, fr.design.heightFt, config.seed);
    const subjects = filmSubjects(fr.design, config);
    const level = (a: readonly number[], b: readonly number[]): [number, number] => {
      const n = Math.hypot(b[0]! - a[0]!, b[2]! - a[2]!);
      return [(b[0]! - a[0]!) / n, (b[2]! - a[2]!) / n];
    };
    const fit = (p: readonly number[]): number => {
      const out = level([0, 0, 0], p);
      const to = level(p, fire);
      return out[0] * to[0] + out[1] * to[1];
    };
    // Of the gold mirror balls of the theme as the catalogue gives it (its first ball seated) it is the one that
    // hangs nearest the film's place (BALL_PLACE; the lead's decision (125) of 9:36 PM MT, Dec 13), and the film hangs
    // it at the open place nearest that place: on the hearth's side, within 45 degrees of the fire.
    const cat = config.catalogue;
    const theme = themeDesign(fr.look.theme, cat, config.defaults, config.seed);
    const seat = seatFirst(theme, cat, config.seed);
    // The theme's gold is Gold, or Champagne where its gold kinds are asked in it (row 159; the lead's decision (371)
    // of Dec 14): the film finds the same balls both ways, the theme's Ribbed mirror ones, and names neither colour.
    const GOLD = goldOf(theme, cat);
    expect(BALL_COLOURS).toEqual([BALL_COLOUR, 'Champagne']);
    expect(BALL_COLOURS).toContain(GOLD);
    expect(goldOf(seat.design, cat)).toBe(GOLD);
    const golds = ballsOf(seat.design, cat, GOLD, BALL_FINISH, seat.design.ornaments.find((o) => o.at === seat.at) ?? null);
    expect(ballsOf(seat.design, cat, null, BALL_FINISH, seat.design.ornaments.find((o) => o.at === seat.at) ?? null)).toEqual(golds);
    expect(golds.length).toBeGreaterThan(1);
    expect(golds.every((o) => familyOf(o.design, cat) === BALL_FAMILY && o.colour === GOLD && o.finish === BALL_FINISH)).toBe(true);
    expect(golds).toEqual(seat.design.ornaments.filter((o) => o.design === 'Ribbed' && o.finish === BALL_FINISH));
    const farOf = (at: number): number => { const c = ornamentCentre(tree, { at, family: BALL_FAMILY, size: BALL_SET.size }); return Math.hypot(c[0] - BALL_PLACE[0], c[1] - BALL_PLACE[1], c[2] - BALL_PLACE[2]); };
    const picked = [...golds].sort((a, b) => farOf(a.at) - farOf(b.at) || a.at - b.at)[0]!;
    // The film hangs that one ball as its own (the lead's ruling of 2:39 AM MT, Dec 13): a Large Champagne Mirror
    // ball at the open hang place nearest the film's place, under the smooth ball's name (`Mercury`, the lead's ruling of 4:17 AM MT, Dec 13:
    // the theme's gold ball is a `Ribbed` one, and S10's ball must stay smooth when shapes come). It is the one ball of that mark in the film's
    // design, and the lens of S10 looks at it where a ball of its size hangs.
    expect(BALL_SET).toEqual({ design: 'Mercury', colour: 'Champagne', finish: 'Mirror', size: 'Large' });
    expect(familyOf(BALL_SET.design, cat)).toBe(BALL_FAMILY);
    expect(picked.design).toBe('Ribbed');
    const first = fr.design.ornaments.find((o) => o.at === subjects.ornamentAt) ?? null;
    const set = filmBalls(fr.design, cat, first);
    expect(set.length).toBe(1);
    const hung = set[0]!;
    expect(hung).toEqual({ ...picked, ...BALL_SET, at: hung.at });
    for (const o of golds) expect(farOf(o.at), `hang point ${o.at}`).toBeGreaterThanOrEqual(farOf(picked.at));
    expect(farOf(hung.at)).toBeLessThanOrEqual(farOf(picked.at));
    expect(ornamentCentre(tree, { at: hung.at, family: BALL_FAMILY, size: BALL_SET.size })).toEqual(subjects.ball);
    expect(subjects.ballRadius).toBe(ornamentWidth(BALL_SET.size) / 2);
    // The theme fills round it: the same count, every other ornament of the kind the catalogue's theme has it, in
    // the same order, and none but the ball and those that gave way to it at another point.
    expect(fr.design.ornaments.length).toBe(seat.design.ornaments.length);
    fr.design.ornaments.forEach((o, i) => { if (o !== hung) expect({ ...o, at: 0 }).toEqual({ ...seat.design.ornaments[i]!, at: 0 }); });
    const gaveWay = Number(/: (\d+) of the theme gives? way/.exec(setBall(seat.design, cat, config.seed, seat.design.ornaments.find((o) => o.at === seat.at) ?? null).said)?.[1] ?? 0);
    expect(fr.design.ornaments.filter((o, i) => JSON.stringify(o) !== JSON.stringify(seat.design.ornaments[i])).length).toBe(1 + gaveWay);
    // The theme itself is not touched, and hangs no ball of the film's mark: the app's Classic hangs what it hangs.
    const again = themeDesign(fr.look.theme, cat, config.defaults, config.seed);
    expect(again).toEqual(theme);
    expect(again.ornaments.some((o) => isFilmBall(o))).toBe(false);
    expect(again.ornaments.find((o) => o.at === picked.at)).toMatchObject({ colour: GOLD, finish: BALL_FINISH });
    // The film's design keeps the theme's gold: the film's own ball is not read as the theme's.
    expect(goldOf(fr.design, cat)).toBe(GOLD);
    // Every shot of that theme on its own tree holds the same ball at the same point.
    for (const x of tl.shots) {
      const at = driver(x.startFrame / fps);
      if (at.look.theme !== fr.look.theme || at.look.edit || at.design.species !== fr.design.species) continue;
      expect(filmBalls(at.design, cat).map((o) => o.at), x.code).toEqual([hung.at]);
    }
    expect(fit(subjects.ball)).toBeGreaterThan(Math.SQRT1_2);
    // The lens's way is level, of length 1, halfway between straight out from the trunk and the way to the fire.
    const out = level([0, 0, 0], subjects.ball);
    const to = level(subjects.ball, fire);
    expect(subjects.ballOut[1]).toBe(0);
    expect(Math.hypot(subjects.ballOut[0], subjects.ballOut[2])).toBeCloseTo(1, 12);
    expect(subjects.ballOut[0] * out[0] + subjects.ballOut[2] * out[1]).toBeCloseTo(subjects.ballOut[0] * to[0] + subjects.ballOut[2] * to[1], 12);
    // With no fire the way is straight out from the trunk (the test's own sum against the film's exact one: to 12 places).
    const noFire = ballLensWay(subjects.ball, null);
    expect(noFire[1]).toBe(0);
    expect(noFire[0]).toBeCloseTo(out[0], 12);
    expect(noFire[2]).toBeCloseTo(out[1], 12);
    // On every frame of the push the lens stands on that way, level with the ball's middle, looking at it, its back
    // to the fire, and in the room: in no box of the plan, the hearth and the fire among them.
    let before = Infinity;
    const wholeFrames: number[] = [];
    for (let f = s10.startFrame; f < s10.endFrame; f += 1) {
      const c = driver(f / fps).camera;
      const away = Math.hypot(c.position[0] - subjects.ball[0], c.position[1] - subjects.ball[1], c.position[2] - subjects.ball[2]);
      // The aim is on the ball's own upright line: on the middle of ball, cap and hook while the three stand whole
      // in the frame, both ends inside it, and on the ball's middle once the ball alone fills the frame's height.
      expect([c.target[0], c.target[2]], `frame ${f}`).toEqual([subjects.ball[0], subjects.ball[2]]);
      const half = Math.tan((c.fov * Math.PI) / 360);
      const r = subjects.ballRadius;
      const lift = c.target[1] - subjects.ball[1];
      expect(lift, `frame ${f}`).toBeGreaterThanOrEqual(0);
      expect(lift, `frame ${f}`).toBeLessThanOrEqual((subjects.ballOver - r) / 2 + 1e-12);
      if ((r + subjects.ballOver) / (2 * away * half) <= S10_WHOLE.from) {
        const sees = (y: number): number => Math.abs(Math.tan(Math.atan2(y, away) - Math.atan2(lift, away))) / half;
        expect(sees(subjects.ballOver), `frame ${f}: the hook's end`).toBeLessThan(1);
        expect(sees(-r), `frame ${f}: the ball's foot`).toBeLessThan(1);
        wholeFrames.push(f);
      }
      if (r / (away * half) >= 1) expect(c.target, `frame ${f}`).toEqual(subjects.ball);
      expect(c.position[1], `frame ${f}`).toBeCloseTo(subjects.ball[1], 12);
      for (const k of [0, 2]) expect((c.position[k]! - subjects.ball[k]!) / away, `frame ${f}`).toBeCloseTo(subjects.ballOut[k]!, 9);
      expect((c.position[0] - subjects.ball[0]) * (fire[0] - subjects.ball[0]) + (c.position[2] - subjects.ball[2]) * (fire[2] - subjects.ball[2]), `frame ${f}`).toBeGreaterThan(0);
      const m = inPlan(plan, c.position);
      for (const b of plan.boxes) expect(Math.abs(m[0] - b.at[0]) <= b.size[0] / 2 && Math.abs(m[1] - b.at[1]) <= b.size[1] / 2 && Math.abs(m[2] - b.at[2]) <= b.size[2] / 2, `frame ${f} in ${b.name}`).toBe(false);
      expect(m[0] > 0 && m[0] < ROOM_SIZE.width && m[2] > 0, `frame ${f}`).toBe(true);
      // The lens keeps clear of every box and of the back and side walls: BALL_LENS_CLEAR, less a hair for the turn of the plan.
      for (const b of plan.boxes) expect([0, 1, 2].every((k) => Math.abs(m[k]! - b.at[k]!) < b.size[k]! / 2 + BALL_LENS_CLEAR - 1e-9), `frame ${f} near ${b.name}`).toBe(false);
      expect(Math.min(m[0], ROOM_SIZE.width - m[0], m[2]), `frame ${f}`).toBeGreaterThan(BALL_LENS_CLEAR - 1e-9);
      // The push only goes in: from where it starts to 10 cm.
      expect(away, `frame ${f}`).toBeLessThanOrEqual(before + 1e-12);
      before = away;
    }
    // Where the push starts (the gate: the film's ball hangs toward the fire, 1.09 m from it on the 7.5 ft fir with
    // 600 bulbs, so a lens 1.2 m off it would stand in the hearth; MEASURED at 7:41 PM MT, Dec 13, frames 840 to
    // 849). The push starts at S10_PUSH.from in a room that leaves the lens the place, and where a box or a wall
    // stands nearer on the lens's way, BALL_LENS_CLEAR before it and no nearer: one step farther out the lens is
    // within the clear way of a box or a wall.
    expect(subjects.ballFrom).toBe(ballPushFrom(plan, subjects.ball, subjects.ballOut));
    expect(Math.hypot(...driver(s10.startFrame / fps).camera.position.map((v, k) => v - subjects.ball[k]!))).toBeCloseTo(subjects.ballFrom, 9);
    expect(subjects.ballFrom).toBeLessThanOrEqual(S10_PUSH.from);
    expect(subjects.ballFrom).toBeGreaterThan(0.75);
    if (subjects.ballFrom < S10_PUSH.from) {
      const past = inPlan(plan, [0, 1, 2].map((k) => subjects.ball[k]! + subjects.ballOut[k]! * (subjects.ballFrom + 0.001)) as [number, number, number]);
      const near = plan.boxes.filter((b) => [0, 1, 2].every((k) => Math.abs(past[k]! - b.at[k]!) < b.size[k]! / 2 + BALL_LENS_CLEAR));
      expect(near.length > 0 || Math.min(past[0], ROOM_SIZE.width - past[0], past[2]) < BALL_LENS_CLEAR).toBe(true);
    }
    // A ball in the open room is pushed in on from the whole 1.2 m; one against the back wall, from before the wall.
    const mid = inWorld(plan, [ROOM_SIZE.width / 2, 1.6, ROOM_SIZE.depth - 0.2]);
    const front = inWorld(plan, [ROOM_SIZE.width / 2, 1.6, ROOM_SIZE.depth + 0.8]);
    const n = Math.hypot(front[0] - mid[0], front[2] - mid[2]);
    const toFront: [number, number, number] = [(front[0] - mid[0]) / n, 0, (front[2] - mid[2]) / n];
    expect(ballPushFrom(plan, mid, toFront)).toBe(S10_PUSH.from);
    expect(ballPushFrom({ ...plan, boxes: [] }, inWorld(plan, [ROOM_SIZE.width / 2, 1.6, 0.6]), [-toFront[0], 0, -toFront[2]])).toBeCloseTo(0.6 - BALL_LENS_CLEAR, 9);
    expect(before).toBeCloseTo(0.1, 9);
    // The upper end of what the aim holds is the top of the loop on the cap, as the ornaments shape it: the highest
    // corner of wire in the ball's own shape (in radii of the cap over the ball's top). It stands under the stem,
    // so the hook's wire runs on up out of the frame, as M2's does. The three are whole from the first frame on.
    const shape = ballShape(0);
    let top = -Infinity;
    for (let k = 0; k < shape.mat.length; k += 1) if (shape.mat[k] === MAT_WIRE) top = Math.max(top, shape.cap[k * 3 + 1]!);
    const capRadius = ornamentSettings.cap.width[BALL_SET.size]! / 2;
    expect(subjects.ballOver - subjects.ballRadius).toBeCloseTo(top * capRadius, 6);
    expect(subjects.ballOver - subjects.ballRadius).toBeCloseTo(loopOver(BALL_SET.size), 12);
    // 15.5 mm over a Large ball's top, 14.2 mm over a Small one's (its plain cup, 20.5 mm wide, since the dressing's
    // commit 83b7802; 11.4 mm under the crown of 16.5 mm before it). With no look word, as this file runs, the
    // ball is the stand-in's and its top is 20 mm under the hang point, so the loop's top is under it too. The real
    // ball hangs higher (the lead's ruling of 2:39 AM MT, Dec 13): its loop's top under the stem, on a wire of 8 mm
    // on each of the three sizes, which tests/film-first-ball.test.ts holds with its band.
    expect([loopOver('Large'), loopOver('Small')].map((v) => Math.round(v * 1e4) / 10)).toEqual([15.5, 14.2]);
    expect(subjects.ball[1] + subjects.ballOver).toBeLessThan(hangPoint(tree, hung.at).y);
    expect(wholeFrames[0]).toBe(s10.startFrame);
    expect(wholeFrames.length).toBeGreaterThan(20);
    // A room with no fire. The film's design keeps its own ball, the one of its mark, the lens straight out from the
    // trunk. A design with no ball of that mark (the theme as the catalogue gives it) takes its gold mirror ball
    // nearest to the lens in the band, as before.
    expect(roomPlan('studio').boxes.some((b) => b.name === BALL_MIRRORS)).toBe(false);
    const there = filmSubjects({ ...fr.design, room: 'studio' }, config);
    expect(there.ball).toEqual(subjects.ball);
    const straight = level([0, 0, 0], there.ball);
    // The same way to the last figure but one: the driver's sum and this one differ by one step of the last digit at this place.
    expect(there.ballOut[1]).toBe(0);
    expect(there.ballOut[0]).toBeCloseTo(straight[0], 12);
    expect(there.ballOut[2]).toBeCloseTo(straight[1], 12);
    const h = tree.height;
    const studio = { ...seat.design, room: 'studio' };
    const ownFirst = studio.ornaments.find((o) => o.at === filmSubjects(studio, config).ornamentAt) ?? null;
    const near = pickBall(studio, cat, tree, { colour: goldOf(studio, cat), finish: BALL_FINISH, low: h * 0.3, high: h * 0.55, not: ownFirst })!;
    const plain = filmSubjects(studio, config);
    expect(plain.ball).toEqual(ornamentCentre(tree, { at: near.at, family: BALL_FAMILY, size: near.size }));
    const out2 = level([0, 0, 0], plain.ball);
    // As above: the same way to the last figure but one, whichever ball of the design the rule picks.
    expect(plain.ballOut[1]).toBe(0);
    expect(plain.ballOut[0]).toBeCloseTo(out2[0], 12);
    expect(plain.ballOut[2]).toBeCloseTo(out2[1], 12);
  });

  it("keeps S06's focus on the plane of the ball's middle through the shot, a ball of the catalogue's sizes", () => {
    // The lead's ruling of 1:03 AM MT, Dec 13, by the approved M1 (the whole of it is held in tests/film-first-ball.test.ts).
    const s06 = shot('S06');
    const subjects = filmSubjects(driver(s06.startFrame / fps).design, config);
    expect([25, 33.5, 45]).toContain(Math.round(subjects.ornamentRadius * 2000) / 2);
    for (let f = s06.startFrame; f < s06.endFrame; f += 1) {
      const c = driver(f / fps).camera;
      const away = Math.hypot(c.position[0] - subjects.ornament[0], c.position[1] - subjects.ornament[1], c.position[2] - subjects.ornament[2]);
      expect(c.focus, `frame ${f}`).toBeCloseTo(away, 12);
    }
  });

  it('focuses S10 on the room where the ball shows it: half a radius behind its glass, by way of the glass as the ball outgrows the frame', () => {
    const s10 = shot('S10');
    const subjects = filmSubjects(driver(s10.startFrame / fps).design, config);
    const r = subjects.ballRadius;
    // The ball of S10 is a real size of the catalogue's, and the subjects tell half its width.
    expect([25, 33.5, 45]).toContain(Math.round(r * 2000) / 2);
    let nearest = Infinity;
    let whole = 0;
    for (let f = s10.startFrame; f < s10.endFrame; f += 1) {
      const c = driver(f / fps).camera;
      const away = Math.hypot(c.position[0] - subjects.ball[0], c.position[1] - subjects.ball[1], c.position[2] - subjects.ball[2]);
      const image = away - r / 2;
      // Never behind the room's image, never before the glass: nothing of a flat mirror's metres is left.
      expect(c.focus, `frame ${f}`).toBeGreaterThanOrEqual(away - r - 1e-12);
      expect(c.focus, `frame ${f}`).toBeLessThanOrEqual(image + 1e-12);
      // While the ball stands whole in the frame the focus is on the room in it.
      const tall = r / (away * Math.tan((c.fov * Math.PI) / 360));
      if (tall <= S10_FILLS.from) {
        whole += 1;
        expect(c.focus, `frame ${f}`).toBeCloseTo(image, 12);
      }
      nearest = Math.min(nearest, (c.focus - (away - r)) / (r / 2));
    }
    // The ball is whole for a good part of the push, and the frame where it measures as the approved M2's is in it.
    expect(whole).toBeGreaterThan(30);
    // On the way in the focus leaves the image for the glass's face. How far it comes is the ball's size: a Large
    // ball outgrows the frame before the first cue and the focus stands on its glass; a smaller one outgrows it
    // later, when the pull to the room has begun.
    expect(nearest).toBeLessThan(1);
    for (const [half, most] of [[0.045, 0.02], [0.0335, 0.45]] as const) {
      let least = Infinity;
      for (let f = s10.startFrame; f < s10.endFrame; f += 1) {
        const c = filmCameraAt(tl, f / fps, { ...subjects, ballRadius: half });
        const away = Math.hypot(c.position[0] - subjects.ball[0], c.position[1] - subjects.ball[1], c.position[2] - subjects.ball[2]);
        least = Math.min(least, (c.focus - (away - half)) / (half / 2));
      }
      expect(least, `radius ${half}`).toBeLessThan(most);
    }
    // For the last third of the bar before the black the focus stands on the room again: frame 942 is the frame shown.
    const cue = s10.cues[1]!.frame;
    const black = s10.cues[2]!.frame;
    const by = Math.ceil(cue + (black - cue) * S10_PULL_BY);
    expect(by).toBeLessThanOrEqual(942 - 10);
    for (let f = by; f < black; f += 1) {
      const c = driver(f / fps).camera;
      const far = Math.hypot(c.position[0] - subjects.ball[0], c.position[1] - subjects.ball[1], c.position[2] - subjects.ball[2]);
      expect(c.focus, `frame ${f}`).toBeCloseTo(far - r / 2, 12);
    }
  });

  it('asks the ball of S10 a picture of the room wide enough for the lens that stands in it', () => {
    const s10 = shot('S10');
    const fr = driver(s10.startFrame / fps);
    const subjects = filmSubjects(fr.design, config);
    const first = fr.design.ornaments.find((o) => o.at === subjects.ornamentAt) ?? null;
    const tree = treeOf(fr.design.species, fr.design.heightFt, config.seed);
    const ball = filmBalls(fr.design, config.catalogue, first).find((o) => ornamentCentre(tree, { at: o.at, family: BALL_FAMILY, size: o.size }).every((v, k) => v === subjects.ball[k]))!;
    const radius = ornamentWidth(ball.size) / 2;
    const lines = config.formats.preview.height;
    // The measure itself: a lens 10 cm from the middle of a 90 mm ball, 19.16 degrees upright in 540 lines, sees
    // one 929th of a face in a pixel; twice the lines, twice as fine; with the lens on the glass, the pixel's own angle.
    expect(Math.round(1 / ownFaceShare(0.1, 0.045, 19.16, 540))).toBe(929);
    expect(ownFaceShare(0.1, 0.045, 19.16, 1080)).toBeCloseTo(ownFaceShare(0.1, 0.045, 19.16, 540) / 2, 12);
    expect(ownFaceShare(0.045, 0.045, 19.16, 540)).toBeCloseTo(Math.tan((19.16 * Math.PI) / 360) / 540, 12);
    // On every frame of the push, at the preview tier's size, no square of the picture asked is as wide as a pixel.
    let most = 0;
    for (let f = s10.startFrame; f < s10.endFrame; f += 1) {
      const c = driver(f / fps).camera;
      const away = Math.hypot(c.position[0] - subjects.ball[0], c.position[1] - subjects.ball[1], c.position[2] - subjects.ball[2]);
      const needs = 1 / ownFaceShare(away, radius, c.fov, lines);
      expect(needs, `frame ${f}`).toBeLessThanOrEqual(OWN_PICTURE_FACES.S10!);
      most = Math.max(most, needs);
    }
    // And the ask is not for nothing: the ball may be a large one, and the ornaments' own 512 would not hold the
    // mark for it at the end of the push, where the ask does.
    const large = 1 / ownFaceShare(0.1, ornamentWidth('Large') / 2, driver((s10.endFrame - 1) / fps).camera.fov, lines);
    expect(large).toBeGreaterThan(512);
    expect(large).toBeLessThanOrEqual(OWN_PICTURE_FACES.S10!);
    expect(most).toBeLessThanOrEqual(large);
    // No other shot asks one.
    expect(Object.keys(OWN_PICTURE_FACES)).toEqual(['S10']);
  });

  it('finds the ball of S10 by what it is, so it holds when the order of the design changes', () => {
    const cat = config.catalogue;
    const s10 = shot('S10');
    const fr = driver((s10.startFrame + 30) / fps);
    const tree = treeOf(fr.design.species, fr.design.heightFt, config.seed);
    const hangs = (o: { at: number; size: string }) => ornamentCentre(tree, { at: o.at, family: BALL_FAMILY, size: o.size });
    const ball = fr.design.ornaments.find((o) => JSON.stringify(hangs(o)) === JSON.stringify(fr.subject))!;
    expect(ball).toBeDefined();
    expect(familyOf(ball.design, cat)).toBe(BALL_FAMILY);
    // The film's own mark: a Large Champagne Mirror ball (BALL_SET).
    expect({ design: ball.design, colour: ball.colour, finish: ball.finish, size: ball.size }).toEqual(BALL_SET);
    // The same design with its ornaments in another order, and with other ornaments put before them: the same ball.
    const subjects = filmSubjects(fr.design, config);
    expect(subjects.ball).toEqual(fr.subject);
    const turned = { ...fr.design, ornaments: [...fr.design.ornaments].reverse() };
    expect(filmSubjects(turned, config).ball).toEqual(subjects.ball);
    const rotated = { ...fr.design, ornaments: [...fr.design.ornaments.slice(17), ...fr.design.ornaments.slice(0, 17)] };
    expect(filmSubjects(rotated, config).ball).toEqual(subjects.ball);
    // A design with no ball of the film's mark takes a gold mirror ball, the one most toward the fire, as before.
    const plan = roomPlan(fr.design.room);
    const fire = inWorld(plan, plan.boxes.find((b) => b.name === BALL_MIRRORS)!.at);
    const noSet = { ...fr.design, ornaments: fr.design.ornaments.filter((o) => o !== ball) };
    const firstOf = noSet.ornaments.find((o) => o.at === filmSubjects(noSet, config).ornamentAt) ?? null;
    const gold = ornamentToward(ballsOf(noSet, cat, goldOf(noSet, cat), BALL_FINISH, firstOf), tree, fire)!;
    expect([gold.colour, gold.finish]).toEqual([goldOf(noSet, cat), BALL_FINISH]);
    expect(BALL_COLOURS).toContain(gold.colour);
    expect(filmSubjects(noSet, config).ball).toEqual(hangs(gold));
    // A design with no gold ball either takes a ball of another colour before anything that is no ball.
    const noGold = { ...noSet, ornaments: noSet.ornaments.filter((o) => !BALL_COLOURS.includes(o.colour)) };
    expect(ballsOf(noGold, cat).length).toBeGreaterThan(0);
    expect(ballsOf(noGold, cat).every((o) => familyOf(o.design, cat) === BALL_FAMILY)).toBe(true);
    expect(ballsOf(noGold, cat).map(hangs)).toContainEqual(filmSubjects(noGold, config).ball);
    // With no ball at all there is still a subject.
    const none = { ...fr.design, ornaments: fr.design.ornaments.filter((o) => familyOf(o.design, cat) !== BALL_FAMILY) };
    expect(ballsOf(none, cat)).toEqual([]);
    expect(filmSubjects(none, config).ball).toHaveLength(3);
  });

  it('frames each bulb of S04 at one share of the frame height, whatever its size', () => {
    const s04 = shot('S04');
    const beat = 60 / config.film.bpm;
    const tan = Math.tan((s04.lens.verticalFovDeg * Math.PI) / 360);
    const styles: string[] = [];
    for (let i = 0; i < 4; i++) {
      const fr = driver(s04.startFrame / fps + i * beat + 0.1);
      styles.push(fr.design.bulb);
      const width = STANDIN_BULB_WIDTH[fr.design.bulb]!;
      expect(width / (2 * fr.camera.focus * tan), fr.design.bulb).toBeCloseTo(BULB_SHARE, 9);
    }
    expect(styles).toEqual(['micro', 'c9', 'globe', 'bubble']);
  });

  it('puts the lens of S09 on the floor in front of the tree, with the star a third of the way down the frame and the tree and the room under it', () => {
    const s09 = shot('S09');
    const fr = driver(s09.startFrame / fps);
    const tree = treeOf(fr.design.species, fr.design.heightFt, config.seed);
    const [x, y, z] = fr.camera.position;
    expect(Math.hypot(x, z)).toBeCloseTo(tree.reach + STAR_LENS_OUTSIDE, 9);
    expect(y).toBeCloseTo(0.2, 9);
    // The star's middle, as the trim part stands the topper on this tree.
    const box = topperBox(tree, fr.design.topper, fr.design.topperSize);
    const star = placeInFilmFrame(fr.camera, 16 / 9, [0, (box.bottom + box.top) / 2, 0])!;
    expect(star.x).toBeCloseTo(0.5, 9);
    expect(star.y).toBeCloseTo(STAR_DOWN, 6);
    // The aim is on the trunk, and the lens is the draft's field (the lead's ruling of Dec 12, 7:27 AM MT: 28 mm,
    // the star's middle 0.34 down, the room and the tree under it): the middle of the tree stands in the lower
    // half of the frame, and the tips of the lowest branches are under the frame.
    expect(fr.camera.target[0]).toBe(0);
    expect(fr.camera.target[2]).toBe(0);
    const half = placeInFilmFrame(fr.camera, 16 / 9, [0, tree.height / 2, 0])!;
    expect(half.y).toBeGreaterThan(0.5);
    expect(half.y).toBeLessThan(1);
    const low = placeInFilmFrame(fr.camera, 16 / 9, [0, tree.lowest, 0])!;
    expect(low.y).toBeGreaterThan(1);
  });

  it('starts the whip of S17 on the room: the left edge of its first frame is on the left wall, not past its front end', () => {
    const s17 = shot('S17');
    const fr = driver(s17.startFrame / fps);
    const end = inWorld(roomPlan('cabin'), [0, 0, ROOM_SIZE.depth]);
    const at = placeInFilmFrame(fr.camera, 16 / 9, [end[0], fr.camera.position[1], end[2]])!;
    // The front end of the left wall stands at the left edge of the frame, or outside it.
    expect(at.x).toBeLessThanOrEqual(1e-6);
    expect(at.x).toBeGreaterThan(-0.05);
    // The whip still lands on the framing of the shot inside its first beat.
    const landed = driver(s17.startFrame / fps + 60 / config.film.bpm);
    expect(landed.camera.target[0]).toBeCloseTo(0, 6);
    expect(WHIP_FROM_DEG).toBeLessThan(0);
  });
  it('names the ornament S07 picks by its hang point, once it hangs, and no ornament in any other shot', () => {
    const s07 = shot('S07');
    let named = 0;
    for (let f = s07.startFrame; f < s07.endFrame; f += 1) {
      const fr = driver(f / fps);
      const at = fr.ui?.picked?.at ?? null;
      if (at === null) continue;
      named += 1;
      // It is an ornament of the frame's own design, drawn in this frame, and the one S06 hung first.
      expect(fr.design.ornaments.some((o) => o.at === at), `frame ${f}`).toBe(true);
      expect(fr.moment.ornaments.some((o) => o.at === at), `frame ${f}`).toBe(true);
      expect(at).toBe(filmSubjects(fr.design, config).ornamentAt);
    }
    expect(named).toBe(s07.endFrame - s07.startFrame);
    for (const s of tl.shots) {
      if (s.code === 'S07') continue;
      for (const f of [s.startFrame, s.endFrame - 1]) expect(driver(f / fps).ui?.picked?.at ?? null, s.code).toBeNull();
    }
  });
  it('finds the first ornament by what it is, a red glass ball, and S06, the tag of S07 and the pull back of S19 take the same one', () => {
    const cat = config.catalogue;
    const s06 = shot('S06');
    const fr = driver((s06.endFrame - 1) / fps);
    const tree = treeOf(fr.design.species, fr.design.heightFt, config.seed);
    const subjects = filmSubjects(fr.design, config);
    const first = fr.design.ornaments.find((o) => o.at === subjects.ornamentAt)!;
    expect(first).toBeDefined();
    expect(familyOf(first.design, cat)).toBe(BALL_FAMILY);
    expect(first.colour).toBe(FIRST_COLOUR);
    // By rule it is the design's red mirror ball of the smallest size it hangs, seated where S06's lens sees it (tests/film-first-ball.test.ts).
    expect(first.finish).toBe(FIRST_FINISH);
    expect(first.size).toBe(firstSize(fr.design, cat));
    expect(seatFirst(fr.design, cat, config.seed).at).toBe(first.at);
    // It hangs toward the lens side of the tree, and it is the one ornament S06 shows.
    expect(hangPoint(tree, first.at).z).toBeGreaterThan(0);
    // The lens looks at its middle, below its hang point.
    const middle = ornamentCentre(tree, { at: first.at, family: BALL_FAMILY, size: first.size });
    const p = { x: middle[0], y: middle[1], z: middle[2] };
    expect(subjects.ornament).toEqual(middle);
    expect(middle[1]).toBeLessThan(hangPoint(tree, first.at).y);
    expect(fr.moment.ornaments.map((o) => o.at)).toEqual([first.at]);
    // What the macro check holds in S06 is the stem the ball hangs from: the ball may leave by the bottom edge.
    expect(fr.subject).toEqual(subjects.stem);
    // S07 puts its tag on it, on every frame.
    const s07 = shot('S07');
    for (const f of [s07.startFrame, s07.startFrame + 45, s07.endFrame - 1]) expect(driver(f / fps).ui?.picked?.at, `frame ${f}`).toBe(first.at);
    // S19 pulls back from it: its first frame looks at the same hang point, from half a metre.
    const s19 = shot('S19');
    const back = driver(s19.startFrame / fps);
    expect(filmSubjects(back.design, config).ornamentAt).toBe(first.at);
    expect(back.camera.target).toEqual(subjects.ornament);
    expect(Math.hypot(back.camera.position[0] - p.x, back.camera.position[1] - p.y, back.camera.position[2] - p.z)).toBeCloseTo(0.5, 6);
    // The same design with its ornaments in another order, seated as the film seats every design S06's theme shows:
    // the same ornament, nothing moved, and the ball of S10 is another one.
    const turned = { ...fr.design, ornaments: [...fr.design.ornaments].reverse() };
    const rotated = { ...fr.design, ornaments: [...fr.design.ornaments.slice(17), ...fr.design.ornaments.slice(0, 17)] };
    for (const other of [turned, rotated]) {
      const seat = seatFirst(other, cat, config.seed);
      expect(seat.design).toBe(other);
      expect(seat.at).toBe(first.at);
      expect(filmSubjects(other, config).ornamentAt).toBe(first.at);
      expect(filmSubjects(other, config).ornament).toEqual(subjects.ornament);
      expect(filmSubjects(other, config).ball).toEqual(subjects.ball);
    }
    expect(subjects.ball).not.toEqual(subjects.ornament);
    // A design with no red ball takes a ball of another colour; with no ball at all, the nearest other ornament; with none, no hang point.
    const noRed = { ...fr.design, ornaments: fr.design.ornaments.filter((o) => o.colour !== FIRST_COLOUR) };
    const other = noRed.ornaments.find((o) => o.at === filmSubjects(noRed, config).ornamentAt)!;
    expect(familyOf(other.design, cat)).toBe(BALL_FAMILY);
    const noBall = { ...fr.design, ornaments: fr.design.ornaments.filter((o) => familyOf(o.design, cat) !== BALL_FAMILY) };
    expect(noBall.ornaments.some((o) => o.at === filmSubjects(noBall, config).ornamentAt)).toBe(true);
    expect(filmSubjects({ ...fr.design, ornaments: [] }, config).ornamentAt).toBeNull();
  });
});

describe('the design the interface is handed in a film frame', () => {
  const framesOf = (code: string): number[] => {
    const s = shot(code);
    return Array.from({ length: s.endFrame - s.startFrame }, (_, i) => s.startFrame + i);
  };

  it('S05: the lights are counted and no ornament is, because none hangs yet, and the colour is the one in the picture', () => {
    const colours = new Set<string>();
    for (const f of framesOf('S05')) {
      const at = driver(f / fps);
      const shown = shownDesign(at);
      // The whole design has ornaments; the picture has none, so the interface is told of none.
      expect(at.design.ornaments.length, `frame ${f}`).toBeGreaterThan(0);
      expect(at.moment.ornaments.length, `frame ${f}`).toBe(0);
      expect(shown.ornaments.length, `frame ${f}`).toBe(0);
      // The strand is lit whole in every frame of the shot: every bulb is counted.
      expect(shown.lights, `frame ${f}`).toBe(at.design.lights);
      expect(shown.lights, `frame ${f}`).toBeGreaterThan(0);
      // No garland is drawn yet, so none is named.
      expect(at.moment.garland, `frame ${f}`).toBeNull();
      expect(shown.garland, `frame ${f}`).toBeNull();
      colours.add(shown.lightColour);
    }
    // The shot goes through its four colours and the interface is told of each.
    expect(colours.size).toBe(4);
  });

  it('S05: a colour shows as chosen on its cue\'s own frame, though the strand shows it only later', () => {
    const s05 = shot('S05');
    let later = 0;
    for (const cue of s05.cues) {
      const at = driver(cue.frame / fps);
      const shown = shownDesign(at);
      // The cue names a colour of the catalogue, and the interface is told of it on the very frame of the press.
      expect(at.ui?.picked?.index, cue.do).toBe(cue.index);
      expect(at.ui?.picked?.id, cue.do).not.toBeNull();
      expect(shown.lightColour, cue.do).toBe(at.ui!.picked!.id);
      // And it stays chosen until the next cue.
      const next = s05.cues[cue.index + 1]?.frame ?? s05.endFrame;
      for (let f = cue.frame; f < next; f += 1) expect(shownDesign(driver(f / fps)).lightColour, `frame ${f}`).toBe(at.ui!.picked!.id);
      // The picture's strand is the effect: on the frame of a swap it is still lit in the colour before.
      if (cue.index > 0 && at.moment.strands[0]!.of.lightColour !== shown.lightColour) later += 1;
    }
    expect(later).toBeGreaterThan(0);
  });

  it('a bulb shows as chosen on its cue\'s own frame, and the one before it on the frame before', () => {
    // S04 is the shot that picks bulbs, one a beat; the themes of S13 change the bulb too.
    const bulbs = config.catalogue.bulbs;
    const seen = new Set<string>();
    for (const cue of shot('S04').cues) {
      const named = bulbs.find((b) => cue.do.toLowerCase().startsWith(b.id) || cue.do.toLowerCase().startsWith(b.name.toLowerCase().split(' ').pop()!));
      expect(named, cue.do).toBeDefined();
      const shown = shownDesign(driver(cue.frame / fps));
      expect(shown.bulb, cue.do).toBe(named!.id);
      if (cue.index > 0) expect(shownDesign(driver((cue.frame - 1) / fps)).bulb, `the frame before ${cue.do}`).not.toBe(named!.id);
      seen.add(shown.bulb);
    }
    expect(seen.size).toBe(shot('S04').cues.length);
    let changed = 0;
    for (const cue of shot('S13').cues) {
      const at = driver(cue.frame / fps);
      const theme = config.catalogue.themes.find((t) => t.id === at.ui?.picked?.id)!;
      expect(shownDesign(at).bulb, cue.do).toBe(theme.bulb);
      if (cue.index > 0 && shownDesign(driver((cue.frame - 1) / fps)).bulb !== theme.bulb) changed += 1;
    }
    expect(changed).toBeGreaterThan(0);
  });

  it('S13: a theme shows as chosen on its cue\'s own frame: its tree, bulb, colour, count, topper and base, and the theme before it on the frame before', () => {
    const s13 = shot('S13');
    const line = (d: ReturnType<typeof shownDesign>) => [d.species, d.heightFt, d.bulb, d.lightColour, d.lights, d.motion, d.topper, d.base].join('|');
    const lines = new Set<string>();
    for (const cue of s13.cues) {
      const at = driver(cue.frame / fps);
      const theme = config.catalogue.themes.find((t) => t.id === at.ui?.picked?.id);
      // The cue names a theme of the catalogue, and the interface is told of it on the very frame of the press.
      expect(theme, cue.do).toBeDefined();
      expect(theme!.name, cue.do).toBe(cue.do);
      const shown = shownDesign(at);
      const want = [theme!.species, theme!.heightFt, theme!.bulb, theme!.colour, theme!.lights, theme!.motion, theme!.topper, theme!.base].join('|');
      expect(line(shown), cue.do).toBe(want);
      // It stays chosen until the next cue, and the frame before the press still shows the theme before.
      const next = s13.cues[cue.index + 1]?.frame ?? s13.endFrame;
      for (let f = cue.frame; f < next; f += 1) expect(line(shownDesign(driver(f / fps))), `frame ${f}`).toBe(want);
      if (cue.index > 0) expect(line(shownDesign(driver((cue.frame - 1) / fps))), `the frame before ${cue.do}`).not.toBe(want);
      lines.add(want);
    }
    expect(lines.size).toBe(s13.cues.length);
  });

  it('never counts a share of a strand: from the cue\'s own frame the lights are the whole count of the design the cue sets', () => {
    let running = 0;
    let bare = 0;
    for (const code of ['S13', 'S14']) {
      const s = shot(code);
      for (let f = s.startFrame; f < s.endFrame; f += 1) {
        const at = driver(f / fps);
        const shown = shownDesign(at);
        // The scene's own rule (strandBulbs, src/scenes/trees.ts): a tree that carries no strand, whatever its
        // design's light count, has no lit bulb. The look's master is 0 there, no strand is drawn and the count
        // is 0, whole, never a share (kit/02-SUBJECT.md, Aluminum 1965: "No strand of lights").
        if (strandBulbs(at.design) === 0) {
          expect(at.look.master, `${code} frame ${f}`).toBe(0);
          expect(at.moment.strands.length, `${code} frame ${f}`).toBe(0);
          expect(shown.lights, `${code} frame ${f}`).toBe(0);
          bare += 1;
          continue;
        }
        expect(at.moment.strands.length, `${code} frame ${f}`).toBeGreaterThan(0);
        expect(shown.lights, `${code} frame ${f}`).toBe(at.design.lights);
        // The picture's strand runs up under it: frames where less than the whole strand is lit.
        if (at.moment.strands.reduce((sum, x) => sum + (x.to - x.from), 0) < 0.999) running += 1;
      }
      // On the frame of each cue the count is already that of the design the cue sets.
      for (const cue of s.cues) {
        const at = driver(cue.frame / fps);
        expect(shownDesign(at).lights, `${code} ${cue.do}`).toBe(strandBulbs(at.design) === 0 ? 0 : at.design.lights);
      }
    }
    expect(running).toBeGreaterThan(10);
    // The one tree of the two shots that carries no strand comes in on a cue of S14 and stands to the shot's end.
    const first = shot('S14').cues.find((cue) => strandBulbs(driver(cue.frame / fps).design) === 0)!;
    expect(first).toBeDefined();
    expect(strandBulbs(driver((first.frame - 1) / fps).design)).toBeGreaterThan(0);
    expect(bare).toBe(shot('S14').endFrame - first.frame);
    // The themes of S13 do not all carry the same count, so the line does change, at once, on a cue.
    const counts = new Set(shot('S13').cues.map((cue) => shownDesign(driver(cue.frame / fps)).lights));
    expect(counts.size).toBeGreaterThan(1);
  });

  it('S07: the ornaments counted are the ones that hang at that frame, from few to all, with the picked one among them', () => {
    let before = 0;
    const counts = new Set<number>();
    for (const f of framesOf('S07')) {
      const at = driver(f / fps);
      const shown = shownDesign(at);
      expect(shown.ornaments, `frame ${f}`).toBe(at.moment.ornaments);
      expect(shown.ornaments.length, `frame ${f}`).toBeGreaterThanOrEqual(before);
      expect(shown.ornaments.length, `frame ${f}`).toBeLessThanOrEqual(at.design.ornaments.length);
      // The ornament the tag stands on hangs in the design the interface is handed.
      const picked = at.ui?.picked?.at ?? null;
      if (picked !== null) expect(shown.ornaments.some((o) => o.at === picked), `frame ${f}`).toBe(true);
      // The lights are on and whole all through.
      expect(shown.lights, `frame ${f}`).toBe(at.design.lights);
      before = shown.ornaments.length;
      counts.add(before);
    }
    const s07 = shot('S07');
    expect(shownDesign(driver(s07.startFrame / fps)).ornaments.length).toBeLessThan(driver(0).design.ornaments.length / 2);
    expect(shownDesign(driver((s07.endFrame - 1) / fps)).ornaments.length).toBe(driver((s07.endFrame - 1) / fps).design.ornaments.length);
    expect(counts.size).toBeGreaterThan(5);
  });

  it('is the whole design itself, the same object, where the picture shows all of it, and never changes the lamps', () => {
    const s19 = shot('S19');
    const at = driver((s19.startFrame + 10) / fps);
    expect(shownDesign(at)).toBe(at.design);
    for (const s of tl.shots) {
      if (s.kind !== 'interface') continue;
      for (const f of [s.startFrame, Math.floor((s.startFrame + s.endFrame) / 2), s.endFrame - 1]) {
        const frame = driver(f / fps);
        const shown = shownDesign(frame);
        // Lights out is a switch of the view; the design keeps its lamps, as in the app.
        expect(shown.lamps, `${s.code} frame ${f}`).toBe(frame.design.lamps);
        expect(shown.species).toBe(frame.design.species);
        expect(shown.lights).toBeLessThanOrEqual(frame.design.lights);
      }
    }
  });

  it('counts every light as soon as one bulb is on and none while no bulb is on, and takes the colour from the look, not the strand', () => {
    const base = driver(shot('S19').startFrame / fps);
    const half = shownDesign({ design: base.design, look: base.look, moment: { ...base.moment, strands: [{ of: base.design, from: 0, to: 0.5 }] } });
    expect(half.lights).toBe(base.design.lights);
    const first = shownDesign({ design: base.design, look: base.look, moment: { ...base.moment, strands: [{ of: base.design, from: 0, to: 0.0025 }] } });
    expect(first.lights).toBe(base.design.lights);
    const none = shownDesign({ design: base.design, look: base.look, moment: { ...base.moment, strands: [] } });
    expect(none.lights).toBe(0);
    // The strand is still lit whole in the colour before; the look says another is chosen: that one is handed over.
    const chosen = shownDesign({ design: base.design, look: { ...base.look, lightColour: 'cool' }, moment: base.moment });
    expect(base.design.lightColour).not.toBe('cool');
    expect(chosen.lightColour).toBe('cool');
    expect(chosen.lights).toBe(base.design.lights);
  });
});
