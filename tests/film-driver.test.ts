import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout } from '../src/scenes/blockout';
import { cardSize, CARD_WIDTH } from '../src/scenes/endCard';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { momentReport } from '../src/scenes/playing';
import { firstView } from '../src/scenes/themes';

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
    expect(sheet('title')!.userData).toMatchObject({ standIn: true, title: config.film.endTitle });
    expect(b.lamps).toBe(0);
    // A still's own camera, or no driver, shows the app's picture again.
    b.film = null;
    b.setTime(0);
    expect(b.filmFrame).toBeNull();
    expect(sheet('title')).toBeUndefined();
    expect(b.lens().aperture).toBe(0);
    b.dispose();
  });

  it('sizes the title as a share of the frame in the plane it stands in', () => {
    const { width } = cardSize(40, 16 / 9, 0.3);
    expect(width).toBeCloseTo(2 * 0.3 * Math.tan((20 * Math.PI) / 180) * (16 / 9) * CARD_WIDTH, 12);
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
});
