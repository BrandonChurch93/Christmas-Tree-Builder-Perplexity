// The lights' clock in the film is the film's own (src/film/looks.ts, lightClock): a value at every frame, worked
// out from the cut's beats and handed to the stand-in lights at the film's call of setTime (src/scenes/blockout.ts).
// The lights' own function (src/world/lights/standin.ts, motionLevel) is not changed and is read here as it is: the
// tests ask it how bright a bulb is at the clock the film hands in.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import { LIGHT_SHOW_SHOTS, type ShotsFile } from '../src/film/cut';
import { CHASE_CLIMB_CLOCK, FADE_SWELL_CLOCK, SHOW, filmLookAt, showCue } from '../src/film/looks';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { firstView } from '../src/scenes/themes';
import { motionLevel } from '../src/world/lights/standin';

const config = raw as unknown as Config;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const fps = config.film.fps;
const driver = createFilmDriver(config, tl);
const shot = (code: string) => tl.shots.find((s) => s.code === code)!;
const lookAt = (f: number) => driver(f / fps).look;
/** The frames of the cut's cues, in a shot, whose words hold a phrase. */
const cueFrames = (code: string, words: string): number[] => shot(code).cues.filter((c) => c.do.toLowerCase().includes(words)).map((c) => c.frame);
/** The greatest and the least the lights' function gives for a motion on one bulb, over a long run of its clock in fine steps. */
const range = (motion: string, i: number, along: number): { most: number; least: number } => {
  let most = -Infinity;
  let least = Infinity;
  for (let k = 0; k <= 24000; k += 1) {
    const v = motionLevel(motion, i, along, k / 1000);
    most = Math.max(most, v);
    least = Math.min(least, v);
  }
  return { most, least };
};

describe('the lights\' clock in the film', () => {
  it('has a value at every frame, and is the film\'s own time wherever the lights are not on Fade or Chase, nor on the show\'s Twinkle', () => {
    let plain = 0;
    const moved = new Set<string>();
    // The light show and S04, the release's four states, run each motion from its own cue (SHOW): there Twinkle
    // runs at SHOW.twinkle times the film's seconds, at the pace its cue says (half where the cue says half as fast).
    const paceAt = (code: string, f: number): number => {
      const cue = [...tl.shots.find((x) => x.code === code)!.cues].reverse().find((c) => c.frame <= f);
      return cue ? showCue(cue.do, config.catalogue).pace : 1;
    };
    const show = [...LIGHT_SHOW_SHOTS, 'S04'];
    for (let f = 0; f < tl.frames; f += 1) {
      const l = lookAt(f);
      const code = tl.shots.find((s) => f >= s.startFrame && f < s.startFrame + s.frames)!.code;
      expect(Number.isFinite(l.lightClock), `frame ${f}`).toBe(true);
      if (l.motion === 'fade' || l.motion === 'chase') moved.add(code);
      else if (l.motion === 'twinkle' && show.includes(code)) {
        expect(l.lightClock, `frame ${f}`).toBe(SHOW.twinkle * paceAt(code, f) * (f / fps));
        moved.add(code);
      } else {
        // No digit is lost: the very number the scene's clock had before the film kept a clock for the lights.
        expect(l.lightClock, `frame ${f}`).toBe(f / fps);
        plain += 1;
      }
    }
    // Fade runs from the first frame of S19 to the end, Chase through the first bar of S12, and the show and S04
    // have their motions: every frame of every other shot is plain.
    expect([...moved].sort()).toEqual(['S04', 'S12', ...LIGHT_SHOW_SHOTS, 'S19', 'S20', 'S21'].sort());
    for (const s of tl.shots) if (!moved.has(s.code)) for (const f of [s.startFrame, s.startFrame + s.frames - 1]) expect(lookAt(f).lightClock, `frame ${f}`).toBe(f / fps);
    expect(plain).toBeGreaterThan(tl.frames / 2);
    // The look asked for by a time alone gives the same clock as the driver's.
    for (const f of [0, 270, 1100, 1150, 1700, 1800, 1900, 2000]) expect(filmLookAt(tl, f / fps, config).lightClock).toBe(lookAt(f).lightClock);
  });

  it('brings the Fade to its brightest on the three frames the cut names, one swell a bar', () => {
    // The cut's own words: S19 "the slow swell is at its brightest", S20 "Fade swell at its brightest" and the photo
    // "on the brightest moment of the swell".
    const named = [...cueFrames('S19', 'brightest'), ...cueFrames('S20', 'brightest')];
    expect(named).toEqual([1770, 1830, 1890]);
    expect(named[2]).toBe(config.film.landmarks.photoSnapFrame);
    const { most, least } = range('fade', 0, 0);
    expect(most).toBeGreaterThan(least + 0.5);
    for (const f of named) {
      expect(lookAt(f).motion).toBe('fade');
      // Every bulb alike: the Fade does not tell one bulb from another.
      for (const [i, along] of [[0, 0], [7, 0.4], [399, 1]] as const) expect(motionLevel('fade', i, along, lookAt(f).lightClock), `frame ${f}`).toBeCloseTo(most, 12);
    }
    // The clock's own measure is the function's: a swell of the function is brightest at 0 and again one swell on.
    expect(motionLevel('fade', 0, 0, 0)).toBeCloseTo(most, 12);
    expect(motionLevel('fade', 0, 0, FADE_SWELL_CLOCK)).toBeCloseTo(most, 12);
    expect(motionLevel('fade', 0, 0, FADE_SWELL_CLOCK / 2)).toBeCloseTo(least, 12);
    // One swell a bar: the named frames are a bar apart (60 frames), the clock goes one swell from one to the next,
    // and half way between two of them the lights are at their dimmest.
    const bar = Math.round((60 / tl.grid.bpm) * 4 * fps);
    expect(named[1]! - named[0]!).toBe(bar);
    expect(named[2]! - named[1]!).toBe(bar);
    expect(lookAt(named[1]!).lightClock - lookAt(named[0]!).lightClock).toBeCloseTo(FADE_SWELL_CLOCK, 12);
    expect(lookAt(named[2]!).lightClock - lookAt(named[1]!).lightClock).toBeCloseTo(FADE_SWELL_CLOCK, 12);
    for (const f of [named[0]! + bar / 2, named[1]! + bar / 2]) expect(motionLevel('fade', 0, 0, lookAt(f).lightClock), `frame ${f}`).toBeCloseTo(least, 12);
    // Between the named frames the clock runs evenly and never back.
    for (let f = named[0]!; f < named[2]!; f += 1) expect(lookAt(f + 1).lightClock - lookAt(f).lightClock, `frame ${f}`).toBeCloseTo(FADE_SWELL_CLOCK / bar, 12);
  });

  it('holds the Fade at its brightest from the cut into S19 until the first swell starts, a whole number of swells before the photo', () => {
    const s19 = shot('S19');
    const snap = config.film.landmarks.photoSnapFrame;
    const bar = Math.round((60 / tl.grid.bpm) * 4 * fps);
    // The swells that fit whole between the first frame of S19 and the photo: (1890 - 1680) / 60 = 3.5, so three, and
    // the first starts three bars before the photo, on frame 1710.
    const whole = Math.floor((snap - s19.startFrame) / bar);
    expect(whole).toBe(3);
    const first = snap - whole * bar;
    expect(first).toBe(1710);
    const { most } = range('fade', 0, 0);
    for (let f = s19.startFrame; f <= first; f += 1) {
      expect(lookAt(f).lightClock, `frame ${f}`).toBe(lookAt(first).lightClock);
      expect(motionLevel('fade', 0, 0, lookAt(f).lightClock), `frame ${f}`).toBeCloseTo(most, 12);
    }
    expect(lookAt(first + 1).lightClock).toBeGreaterThan(lookAt(first).lightClock);
  });

  it('stops with the photo: the held picture, the print and the end card keep the clock of the brightest moment', () => {
    const snap = config.film.landmarks.photoSnapFrame;
    const { most } = range('fade', 0, 0);
    for (let f = snap; f < tl.frames; f += 1) {
      expect(lookAt(f).lightClock, `frame ${f}`).toBe(lookAt(snap).lightClock);
      expect(lookAt(f).heldAt, `frame ${f}`).toBe(snap / fps);
    }
    expect(motionLevel('fade', 0, 0, lookAt(tl.frames - 1).lightClock)).toBeCloseTo(most, 12);
    // Inside a frame's open shutter too: a time between two frames after the photo has the photo's clock.
    expect(driver((snap + 3.4) / fps).look.lightClock).toBe(lookAt(snap).lightClock);
  });

  it('sends the Chase\'s band up the string once a beat through the first bar of S12', () => {
    const s12 = shot('S12');
    const beatFrames = (60 / tl.grid.bpm) * fps;
    expect(beatFrames).toBe(15);
    // The cut: "Lights on Chase: a band of light climbs the string every beat", then "Lights switch to Twinkle".
    const [chase] = cueFrames('S12', 'chase');
    const [twinkle] = cueFrames('S12', 'twinkle');
    expect(chase).toBe(s12.startFrame);
    expect(twinkle! - chase!).toBe(4 * beatFrames);
    /** Where the band's head is, as a share of the way up the string: the function's own rule, the clock's part of one climb. */
    const head = (f: number): number => { const c = lookAt(f).lightClock / CHASE_CLIMB_CLOCK; return c - Math.floor(c); };
    /** How far two places on the string's loop are apart: the top meets the bottom, as the function has it. */
    const apart = (a: number, b: number): number => Math.min(Math.abs(a - b), 1 - Math.abs(a - b));
    const { most, least } = range('chase', 0, 0);
    expect(most).toBeGreaterThan(least + 0.5);
    for (let beat = 0; beat < 4; beat += 1) {
      const f = chase! + beat * beatFrames;
      expect(lookAt(f).motion, `frame ${f}`).toBe('chase');
      // On each beat the head is at the bottom of the string: the lowest bulb is as bright as the band gets.
      expect(apart(head(f), 0), `beat ${beat}`).toBeLessThan(1e-9);
      expect(motionLevel('chase', 0, 0, lookAt(f).lightClock), `beat ${beat}`).toBeCloseTo(most, 9);
      // And through the beat it climbs evenly to the top: a fifteenth of the string a frame.
      for (let j = 1; j < beatFrames; j += 1) {
        expect(apart(head(f + j), j / beatFrames), `frame ${f + j}`).toBeLessThan(1e-9);
        // The bulb where the head is, is the bright one; the bulb half the string away is at the function's least.
        expect(motionLevel('chase', 0, j / beatFrames, lookAt(f + j).lightClock)).toBeCloseTo(most, 9);
        expect(motionLevel('chase', 0, (j / beatFrames + 0.5) % 1, lookAt(f + j).lightClock)).toBeCloseTo(least, 9);
      }
    }
    // The function's own measure: its band is at the bottom at 0 and again one climb on, and half way up half way through.
    expect(motionLevel('chase', 0, 0, CHASE_CLIMB_CLOCK)).toBeCloseTo(most, 12);
    expect(motionLevel('chase', 0, 0.5, CHASE_CLIMB_CLOCK / 2)).toBeCloseTo(most, 12);
    // From the Twinkle cue the clock is the film's time again.
    expect(lookAt(twinkle!).motion).toBe('twinkle');
    expect(lookAt(twinkle!).lightClock).toBe(twinkle! / fps);
  });

  it('is handed to the lights by the scene at the film\'s call, and the app keeps its own clock', () => {
    const b = createBlockout(config, firstView(config.catalogue, config.defaults, config.seed));
    /** The colour the scene has given its bulbs: the first shown strand's, bulb by bulb. */
    const bulbs = (): THREE.InstancedMesh => {
      let found: THREE.InstancedMesh | null = null;
      b.scene.traverse((o) => { if (!found && o.userData.part === 'bulbs') found = o as THREE.InstancedMesh; });
      return found!;
    };
    const colour = (i: number): number[] => { const c = new THREE.Color(); bulbs().getColorAt(i, c); return c.toArray(); };
    // The app: no film. Its Fade runs on the scene's own clock, so two seconds on (half a swell of the function) the
    // bulbs are at another level.
    b.film = null;
    b.setTime(0);
    b.setDesign({ ...b.design, motion: 'fade' });
    b.setTime(0);
    const appBright = colour(0);
    b.setTime(FADE_SWELL_CLOCK / 2);
    const appDim = colour(0);
    expect(appDim[0]!).toBeLessThan(appBright[0]! * 0.5);
    b.setTime(FADE_SWELL_CLOCK);
    expect(colour(0)[0]!).toBeCloseTo(appBright[0]!, 6);
    // The film: on the three named frames the bulbs stand at the swell's top, bulb for bulb, and half a bar from one
    // of them they are dimmer by the function's own share, least over most. The top is the bulbs' lift of the frame,
    // which is the approved draft's boost (film.js line 145 and 150): 1.35 in S20, frames 1830 and 1890, and in S19
    // lerp(1.35, 1, lamp) with the lamps at their lowest, 1 - 0.97, on frame 1770. The draft's breath on top of it is
    // the motion's own here and is in neither.
    const boost: Record<number, number> = { 1770: 1.35 + (1 - 1.35) * (1 - 0.97), 1830: 1.35 };
    expect(boost[1770]).toBeCloseTo(1.3395, 12);
    b.film = driver;
    const { most, least } = range('fade', 0, 0);
    b.setTime(1890 / fps);
    const at1890 = [colour(0), colour(5), colour(123)];
    for (const f of [1770, 1830]) {
      b.setTime(f / fps);
      const here = [colour(0), colour(5), colour(123)];
      for (let n = 0; n < 3; n += 1) for (let k = 0; k < 3; k += 1) expect(here[n]![k]!, `frame ${f}`).toBeCloseTo(at1890[n]![k]! * (boost[f]! / 1.35), 6);
    }
    b.setTime(1860 / fps);
    const between = colour(0);
    for (let k = 0; k < 3; k += 1) expect(between[k]!).toBeCloseTo(at1890[0]![k]! * (least / most), 6);
    // The scene's own clock, which the room takes, is still the film's time.
    b.setTime(1770 / fps);
    expect(b.filmFrame!.time).toBe(1770 / fps);
    expect(b.filmFrame!.look.lightClock).not.toBe(1770 / fps);
  });

  it('stands at the frame\'s middle through the samples of a frame with an open shutter (decision (845), point 4)', () => {
    const b = createBlockout(config, firstView(config.catalogue, config.defaults, config.seed));
    b.film = driver;
    /** Every bulb's colour as a share of the strand's whole light, so that the bulbs' lift of the moment falls out. */
    const shares = (): number[] => {
      // The strand of the moment: the film's design may have laid a new one.
      let mesh: THREE.InstancedMesh | null = null;
      b.scene.traverse((o) => { if (!mesh && o.userData.part === 'bulbs') mesh = o as THREE.InstancedMesh; });
      const c = new THREE.Color();
      const out: number[] = [];
      for (let i = 0; i < mesh!.count; i += 1) { mesh!.getColorAt(i, c); out.push(c.r, c.g, c.b); }
      const sum = out.reduce((s, v) => s + v, 0);
      return out.map((v) => v / sum);
    };
    const far = (a: number[], z: number[]): number => a.reduce((m, v, i) => Math.max(m, Math.abs(v - z[i]!)), 0);
    // A frame of L3's Twinkle, L4's and L2's Chase, with the film's shutter of half a frame of 60 a second.
    const shutter = 0.5 / 60;
    for (const frame of [1485, 1507, 1340]) {
      const t = frame / fps;
      // Not held, as the live page draws and as every frame was drawn before: the strand moves with the time, a tenth of a second on.
      b.holdLights!(null);
      b.setTime(t + shutter / 2);
      const middle = shares();
      b.setTime(t + 0.1);
      expect(far(shares(), middle), `frame ${frame} moves`).toBeGreaterThan(1e-6);
      // Held: at every sample's time, and a tenth of a second on (12 shutters), the strand is the one of the frame's middle, bulb for bulb.
      b.holdLights!(t + shutter / 2);
      for (const share of [0.02, 0.31, 0.5, 0.77, 0.98, 12]) {
        b.setTime(t + shutter * share);
        expect(far(shares(), middle), `frame ${frame} at ${share}`).toBeLessThan(1e-9);
        // The camera and all else are the sample's own.
        expect(b.filmFrame!.time).toBe(t + shutter * share);
      }
      // Let go, the strand follows the time again.
      b.holdLights!(null);
      b.setTime(t + 0.1);
      expect(far(shares(), middle), `frame ${frame} let go`).toBeGreaterThan(1e-6);
    }
  });
});
