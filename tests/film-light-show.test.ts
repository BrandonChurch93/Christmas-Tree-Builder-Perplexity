// The light show (shots S13 to S18 of the cut; the lead's decisions (784), (790) and (794) of Dec 16): the finished
// tree in the living room with the lamps low, and on the strand a colour and a motion a cue. The approved draft has
// no such shots, so they are measured here by the cut's own words and the film's grid.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import { LIGHT_SHOW_SHOTS, type ShotsFile } from '../src/film/cut';
import { MACRO_SUBJECTS, S01_DOWN, S01_RIGHT, SHOW_HOME_IN, WHIP_BEATS, WHIP_SHOTS, placeInFilmFrame, whipFrames } from '../src/film/cameras';
import { SHOT_STEPS } from '../src/film/interfaceCues';
import { SHOW, filmLookAt, showCue } from '../src/film/looks';
import { buildTimeline } from '../src/film/timeline';
import { createFilmDriver, strandDesign } from '../src/scenes/filmDriver';
import { strandBulbs, strandOf } from '../src/scenes/trees';
import { BULB_FLOATS } from '../src/world/lights/strand';

const config = raw as unknown as Config;
const cat = config.catalogue;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const fps = config.film.fps;
const beat = 60 / tl.grid.bpm;
const shot = (code: string) => tl.shots.find((s) => s.code === code)!;
const lookAt = (f: number) => filmLookAt(tl, f / fps, config);
const show = LIGHT_SHOW_SHOTS.map(shot);
/** The frames of the grid a new colour takes to stand alone (SHOW.climb). */
const climb = Math.round(SHOW.climb * fps);

describe('the light show in the cut', () => {
  it('stands on the frames and the bars of the six shots it replaces, in the living room, with no interface', () => {
    expect(LIGHT_SHOW_SHOTS).toEqual(['S13', 'S14', 'S15', 'S16', 'S17', 'S18']);
    expect(show.map((s) => [s.startFrame, s.endFrame])).toEqual([[1200, 1320], [1320, 1440], [1440, 1500], [1500, 1560], [1560, 1620], [1620, 1680]]);
    for (const s of show) {
      expect(s.room, s.code).toBe('living');
      expect(s.kind, s.code).toBe('clean');
      expect(SHOT_STEPS[s.code], s.code).toBeUndefined();
    }
  });

  it('has 18 cues, each naming a colour and a motion of the release in the catalogue\'s own names', () => {
    const cues = show.flatMap((s) => s.cues);
    expect(cues.length).toBe(18);
    expect(show.map((s) => s.cues.length)).toEqual([4, 4, 2, 2, 2, 4]);
    // L3 changes its state on its half bar (the lead's decision (837) of Dec 16, point 3): the rainbow from Chase to Twinkle.
    expect(shot('S15').cues.map((c) => [c.frame, showCue(c.do, cat).colour, showCue(c.do, cat).motion])).toEqual([[1440, 'multi', 'chase'], [1470, 'multi', 'twinkle']]);
    for (const c of cues) {
      const said = showCue(c.do, cat);
      expect(cat.lightColours.some((x) => x.id === said.colour), c.do).toBe(true);
      expect(cat.lightMotions.some((x) => x.id === said.motion), c.do).toBe(true);
      // A custom colour comes with its six digits, and no other set with any.
      expect(said.custom !== null, c.do).toBe(said.colour === 'custom');
    }
    // Both custom colours of the cue sheet, and every colour set and every motion of the catalogue.
    expect([...new Set(cues.map((c) => showCue(c.do, cat).custom).filter(Boolean))].sort()).toEqual(['#1438FF', '#FF2D9A']);
    expect(new Set(cues.map((c) => showCue(c.do, cat).colour)).size).toBe(cat.lightColours.length);
    expect([...new Set(cues.map((c) => showCue(c.do, cat).motion))].sort()).toEqual(['chase', 'fade', 'steady', 'twinkle']);
    // The show ends at home: the theme's own warm white, steady.
    const last = showCue(cues[cues.length - 1]!.do, cat);
    expect([last.colour, last.motion]).toEqual(['warm', 'steady']);
  });

  it('reads a cue\'s words: the colour, the six digits of a custom one, the motion and the pace', () => {
    expect(showCue('Custom #ff2d9a on Chase: a band', cat)).toEqual({ colour: 'custom', custom: '#FF2D9A', motion: 'chase', pace: 1, from: 0 });
    expect(showCue('Multicolor on Chase, twice as fast: up', cat)).toEqual({ colour: 'multi', custom: null, motion: 'chase', pace: 2, from: 0 });
    expect(showCue('Candy Cane on Chase, half as fast, from 0.47 of the strand', cat)).toEqual({ colour: 'candy', custom: null, motion: 'chase', pace: 0.5, from: 0.47 });
    expect(showCue('Nothing of the catalogue', cat)).toEqual({ colour: null, custom: null, motion: null, pace: 1, from: 0 });
  });
});

describe('the strand in the light show', () => {
  it('takes the motion on its cue\'s own frame, and the colour climbs over the one before in 9 frames', () => {
    expect(climb).toBe(9);
    for (const s of show) {
      s.cues.forEach((c, i) => {
        const said = showCue(c.do, cat);
        const end = i + 1 < s.cues.length ? s.cues[i + 1]!.frame : s.endFrame;
        expect(lookAt(c.frame).motion, `${s.code} ${c.at}`).toBe(said.motion);
        // From 9 frames in to the next cue the whole strand is the cue's colour.
        for (let f = c.frame + climb; f < end; f += 1) {
          const strands = lookAt(f).strands;
          expect(strands.length, `frame ${f}`).toBe(1);
          expect([strands[0]!.colour, strands[0]!.custom ?? null, strands[0]!.from, strands[0]!.to], `frame ${f}`).toEqual([said.colour, said.custom, 0, 1]);
        }
        // Across a cut the colour stands whole on the cut's own frame; the show's first climbs in from S12's.
        if (i === 0 && s.code !== 'S13') expect(lookAt(c.frame).strands, `${s.code} ${c.at}`).toEqual(lookAt(c.frame + climb).strands);
      });
    }
  });

  it('shows the new colour under the line and the old one above it while it climbs', () => {
    const s13 = shot('S13');
    const [first, second] = [s13.cues[0]!, s13.cues[1]!];
    // The show's first cue: the theme's warm white still whole on its frame, then the many colours from the bottom.
    expect(lookAt(first.frame).strands).toEqual([{ colour: null, from: 0, to: 1 }]);
    const mid = lookAt(second.frame + 4).strands;
    expect(mid.map((x) => x.colour)).toEqual(['candy', 'multi']);
    expect(mid[0]!.from).toBe(0);
    expect(mid[0]!.to).toBe(mid[1]!.from);
    expect(mid[1]!.to).toBe(1);
    // The line runs a little ahead of the 9 frames (SWAP.over), so it is at the top a frame or two before them.
    for (let f = second.frame + 1; f < second.frame + climb; f += 1) expect(lookAt(f + 1).strands[0]!.to, `frame ${f}`).toBeGreaterThanOrEqual(lookAt(f).strands[0]!.to);
    expect(lookAt(second.frame + 1).strands[0]!.to).toBeLessThan(lookAt(second.frame + 6).strands[0]!.to);
  });

  it('hands the driver the film\'s own custom colour, and the same design where nothing differs', () => {
    const design = createFilmDriver(config, tl)(shot('S14').cues[0]!.frame / fps + 0.5).design;
    expect(strandDesign(design, { colour: null })).toBe(design);
    expect(strandDesign(design, { colour: design.lightColour })).toBe(design);
    const magenta = strandDesign(design, { colour: 'custom', custom: '#FF2D9A' });
    expect([magenta.lightColour, magenta.customLight]).toEqual(['custom', '#FF2D9A']);
    expect(magenta.species).toBe(design.species);
  });

  it('paces each motion by the beats: Chase one run and Fade one breath in two beats, from the cue', () => {
    for (const s of show) {
      s.cues.forEach((c, i) => {
        const said = showCue(c.do, cat);
        const end = i + 1 < s.cues.length ? s.cues[i + 1]!.frame : s.endFrame;
        const whole = said.motion === 'chase' ? SHOW.chaseClock : said.motion === 'fade' ? SHOW.fadeClock : null;
        for (let f = c.frame; f < end; f += 1) {
          const age = (f - c.frame) / fps;
          const clock = lookAt(f).lightClock;
          if (whole !== null) expect(clock, `frame ${f}`).toBeCloseTo((whole * said.pace * age) / (2 * beat), 9);
          else if (said.motion === 'twinkle') expect(clock, `frame ${f}`).toBeCloseTo((SHOW.twinkle * said.pace * f) / fps, 9);
          else expect(clock, `frame ${f}`).toBeCloseTo(f / fps, 9);
        }
      });
    }
    // L5's second cue runs the strand twice as fast.
    expect(showCue(shot('S17').cues[1]!.do, cat).pace).toBe(2);
    // The one bulb's second state runs its Twinkle at half the pace (decision (845), point 8): the cue says so.
    expect(showCue(shot('S16').cues[1]!.do, cat).pace).toBe(0.5);
  });
});

describe('the strand in four states (S04)', () => {
  const s04 = shot('S04');

  it('shows the one bulb of the release in a colour and a motion a cue, whole on its cut', () => {
    expect(s04.cues.map((c) => { const s = showCue(c.do, cat); return `${s.colour} ${s.motion}`; })).toEqual(['warm steady', 'multi twinkle', 'candy chase', 'frost fade']);
    s04.cues.forEach((c, i) => {
      const said = showCue(c.do, cat);
      const end = i + 1 < s04.cues.length ? s04.cues[i + 1]!.frame : s04.endFrame;
      for (let f = c.frame; f < end; f += 1) {
        const look = lookAt(f);
        expect(look.bulb, `frame ${f}`).toBeNull();
        expect(look.motion, `frame ${f}`).toBe(said.motion);
        expect(look.strands, `frame ${f}`).toEqual([{ colour: said.colour, from: 0, to: 1 }]);
      }
    });
    // No frame of the film names another bulb than the design's own.
    for (let f = 0; f < tl.frames; f += 1) expect(lookAt(f).bulb, `frame ${f}`).toBeNull();
  });

  it('lets the band of the Chase cross its bulb inside the beat, the bulb lit in at least half of its frames', () => {
    // The band of the release's Chase is at a half or more of its light within 0.083 of the strand of its middle
    // (lookSettings.lights.motionTrial.chase.wide 0.1: exp(-(d / 0.1)^2) >= 0.5), and one run takes SHOW.chaseClock.
    const cue = s04.cues[2]!;
    const said = showCue(cue.do, cat);
    expect([said.motion, said.pace, said.from]).toEqual(['chase', 0.5, 0.4]);
    const driver = createFilmDriver(config, tl);
    const d = driver(cue.frame / fps).design;
    const strand = strandOf(d.species, d.heightFt, strandBulbs(d), config.seed);
    const subject = driver(cue.frame / fps).subject!;
    let along = -1;
    let best = Infinity;
    for (let i = 0; i < strand.count; i += 1) {
      const gap = Math.hypot(strand.bulbs[i * BULB_FLOATS]! - subject[0], strand.bulbs[i * BULB_FLOATS + 1]! - subject[1], strand.bulbs[i * BULB_FLOATS + 2]! - subject[2]);
      if (gap < best) { best = gap; along = strand.bulbs[i * BULB_FLOATS + 3]!; }
    }
    expect(best).toBeLessThan(1e-6);
    const heads: number[] = [];
    for (let f = cue.frame; f < s04.cues[3]!.frame; f += 1) heads.push(lookAt(f).lightClock! / SHOW.chaseClock);
    expect(heads[0]).toBeCloseTo(0.4, 9);
    expect(heads[0]!).toBeLessThan(along);
    expect(heads[heads.length - 1]!).toBeGreaterThan(along);
    expect(heads.filter((h) => Math.abs(h - along) < 0.083).length).toBeGreaterThanOrEqual(heads.length / 2);
  });

  it('stands as far off as the cut says, the nearest bulb no taller than a fifth of the frame', () => {
    expect(s04.lens.away).toBe(0.5);
    const driver = createFilmDriver(config, tl);
    for (let f = s04.startFrame; f < s04.endFrame; f += 1) {
      const fr = driver(f / fps);
      const away = Math.hypot(...fr.camera.position.map((v, i) => v - fr.subject![i]!));
      expect(away, `frame ${f}`).toBeCloseTo(0.5, 2);
      expect(fr.design.bulb, `frame ${f}`).toBe('micro');
    }
  });
});

describe('the bulbs\' light in the light show', () => {
  it('takes no lift under a custom colour, and none and a share of its light in Cool White, whole from the climb on', () => {
    const cues = LIGHT_SHOW_SHOTS.flatMap((code) => shot(code).cues.map((c) => ({ c, end: shot(code).cues[c.index + 1]?.frame ?? shot(code).endFrame, near: (SHOW.near as Record<string, number>)[code] ?? 1 })));
    let held = 0;
    for (const { c, end, near } of cues) {
      const own = SHOW.hold[showCue(c.do, cat).colour ?? ''];
      for (let f = c.frame + Math.ceil(SHOW.climb * fps); f < end; f += 1) {
        const look = lookAt(f);
        if (own) { expect(look.lift, `frame ${f}`).toBeCloseTo(own.lift, 9); expect(look.master, `frame ${f}`).toBeCloseTo(own.share * near, 9); held += 1; }
        else { expect(look.lift, `frame ${f}`).toBeGreaterThanOrEqual(0.15 - 1e-9); expect(look.master, `frame ${f}`).toBe(near); }
      }
    }
    expect(held).toBeGreaterThan(0);
    expect(SHOW.hold).toEqual({ custom: { lift: 0, share: 1 }, cool: { lift: 0, share: 0.65 } });
  });

  it('gives the ball of L3 twice the strand\'s own light, and no other shot more than its own', () => {
    expect(SHOW.near).toEqual({ S15: 2 });
    const s15 = shot('S15');
    expect(lookAt(s15.startFrame + 22).master).toBe(2);
    expect(lookAt(shot('S16').startFrame + 7).master).toBeLessThanOrEqual(1);
  });
});

describe('the room in the light show', () => {
  it('has the lamps down to a quarter inside a quarter of a second, low through the show, and up again from the last cue', () => {
    const s13 = shot('S13');
    const s18 = shot('S18');
    const home = s18.cues[s18.cues.length - 1]!.frame;
    expect(lookAt(s13.startFrame).lamps).toBe(1);
    for (let f = s13.startFrame + 1; f <= s13.startFrame + Math.round(SHOW.downSeconds * fps); f += 1) expect(lookAt(f).lamps, `frame ${f}`).toBeLessThan(lookAt(f - 1).lamps);
    for (let f = s13.startFrame + Math.ceil(SHOW.downSeconds * fps); f <= home; f += 1) expect(lookAt(f).lamps, `frame ${f}`).toBeCloseTo(SHOW.lamps, 12);
    expect(SHOW.lamps).toBe(0.25);
    for (let f = home + 1; f < s18.endFrame; f += 1) expect(lookAt(f).lamps, `frame ${f}`).toBeGreaterThanOrEqual(lookAt(f - 1).lamps);
    expect(lookAt(s18.endFrame - 1).lamps).toBeGreaterThan(0.99);
  });

  it('keeps the tree whole and lit, the fire burning and no light of the shots that left', () => {
    const s12 = lookAt(shot('S12').startFrame + 5);
    for (const s of show) {
      for (let f = s.startFrame; f < s.endFrame; f += 1) {
        const look = lookAt(f);
        expect(look.room, `frame ${f}`).toBe('living');
        expect([look.theme, look.species, look.snow], `frame ${f}`).toEqual([s12.theme, s12.species, s12.snow]);
        expect(look.roomLight.fire, `frame ${f}`).toBe(s12.roomLight.fire);
        expect(look.fx.glints, `frame ${f}`).toBe(s12.fx.glints);
        expect([look.fx.wipe, look.fx.beamFlare, look.fx.stove, look.fx.snowLevel, look.treeLight.wave, look.flash, look.dark], `frame ${f}`).toEqual([0, 0, 0, 0, 0, 0, 0]);
        expect(look.lift, `frame ${f}`).toBeGreaterThanOrEqual(0);
        expect(look.lift, `frame ${f}`).toBeLessThan(0.5);
      }
    }
  });
});

describe('the cameras of the light show', () => {
  const driver = createFilmDriver(config, tl);
  const at = (f: number) => driver(f / fps);

  it('aims the prologue to the right of its twig and under it, off the bare stem', () => {
    expect([S01_RIGHT, S01_DOWN]).toEqual([0.045, 0.031]);
    const fr = createFilmDriver(config, tl)(shot('S01').startFrame / fps + 2);
    const d = fr.camera.target.map((v, i) => v - fr.subject![i]!);
    expect(d[1]).toBeCloseTo(-S01_DOWN, 6);
    expect(Math.hypot(d[0]!, d[2]!)).toBeCloseTo(S01_RIGHT, 2);
  });

  it('locks L1 on the hero wide and L6 a step nearer on the same aim', () => {
    const [s13, s18] = [shot('S13'), shot('S18')];
    const wide = at(s13.startFrame).camera;
    for (const f of [s13.startFrame + 37, s13.endFrame - 1]) expect(at(f).camera).toEqual(wide);
    const home = at(s18.startFrame).camera;
    expect(at(s18.endFrame - 1).camera).toEqual(home);
    expect(home.target).toEqual(wide.target);
    const far = Math.hypot(...wide.position.map((v, i) => v - wide.target[i]!));
    const near = Math.hypot(...home.position.map((v, i) => v - home.target[i]!));
    expect(near / far).toBeCloseTo(1 - SHOW_HOME_IN, 9);
  });

  it('keeps the subject of each close shot in the frame once its whip has landed', () => {
    expect([MACRO_SUBJECTS.S15, MACRO_SUBJECTS.S16, MACRO_SUBJECTS.S18]).toEqual(['ornament', 'bulb', undefined]);
    expect(WHIP_SHOTS).toEqual(['S15', 'S17']);
    expect(whipFrames('S15', tl.grid)).toBe(Math.ceil(WHIP_BEATS * beat * fps));
    expect(whipFrames('S16', tl.grid)).toBe(0);
    for (const code of ['S15', 'S16']) {
      const s = shot(code);
      for (let f = s.startFrame + whipFrames(code, tl.grid); f < s.endFrame; f += 1) {
        const fr = at(f);
        const p = placeInFilmFrame(fr.camera, 16 / 9, fr.subject!)!;
        expect(Math.min(p.x, 1 - p.x, p.y, 1 - p.y), `frame ${f}`).toBeGreaterThan(0.08);
      }
    }
  });

  it('never jumps the lens inside a shot, the whips among them', () => {
    for (const s of show) {
      for (let f = s.startFrame + 1; f < s.endFrame; f += 1) {
        const [a, b] = [at(f - 1).camera.position, at(f).camera.position];
        expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), `frame ${f}`).toBeLessThan(0.05);
      }
    }
  });
});
