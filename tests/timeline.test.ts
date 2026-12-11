import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { ShotsFile } from '../src/film/cut';
import { buildTimeline, filmOutline, momentAt, shotAtFrame } from '../src/film/timeline';

const file = shots as unknown as ShotsFile;
const tl = buildTimeline(file, config);
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

describe('the film timeline', () => {
  it('holds the 21 shots end to end', () => {
    expect(tl.shots.length).toBe(21);
    expect(tl.shots[0]!.startFrame).toBe(0);
    expect(tl.shots[20]!.endFrame).toBe(config.film.frames);
    expect(tl.shots.reduce((sum, s) => sum + s.frames, 0)).toBe(config.film.frames);
  });

  it('gives every frame exactly one shot', () => {
    let previous = -1;
    for (let f = 0; f < tl.frames; f += 1) {
      const s = shotAtFrame(tl, f);
      expect(f >= s.startFrame && f < s.endFrame).toBe(true);
      expect(s.index === previous || s.index === previous + 1).toBe(true);
      previous = s.index;
    }
    expect(previous).toBe(20);
    expect(() => shotAtFrame(tl, tl.frames)).toThrow();
    expect(() => shotAtFrame(tl, -1)).toThrow();
    expect(() => shotAtFrame(tl, 1.5)).toThrow();
  });

  it('puts the landmarks in the right shots', () => {
    const lm = config.film.landmarks;
    expect(shotAtFrame(tl, lm.firstBulbFrame).code).toBe('S03');
    expect(shotAtFrame(tl, lm.grooveFrame).code).toBe('S06');
    expect(shotAtFrame(tl, lm.dropFrame - 1).code).toBe('S10');
    expect(shotAtFrame(tl, lm.dropFrame).code).toBe('S11');
    expect(shotAtFrame(tl, lm.lightsOutFrame).code).toBe('S19');
    expect(shotAtFrame(tl, lm.photoSnapFrame).code).toBe('S20');
    expect(shotAtFrame(tl, lm.endCardFrame).code).toBe('S21');
  });

  it('names rooms by their catalogue id and sorts clean from interface shots', () => {
    expect(tl.shots.find((s) => s.code === 'S15')!.room).toBe('studio');
    expect(tl.shots.find((s) => s.code === 'S17')!.room).toBe('cabin');
    expect(tl.shots.find((s) => s.code === 'S11')!.room).toBe('living');
    expect(tl.shots.find((s) => s.code === 'S21')!.room).toBeNull();
    expect(tl.shots.filter((s) => s.kind === 'interface').map((s) => s.code)).toEqual(['S05', 'S07', 'S13', 'S14', 'S19', 'S20']);
  });

  it('says where a frame sits on the grid and in its shot', () => {
    const drop = momentAt(tl, 960);
    expect(drop.bar).toBe(17);
    expect(drop.beat).toBe(1);
    expect(drop.beatPhase).toBe(0);
    expect(drop.shotFrame).toBe(0);
    expect(drop.shotProgress).toBe(0);
    expect(drop.fired.map((f) => f.cue.at)).toEqual(['17.1']);
    expect(drop.fired[0]!.ageFrames).toBe(0);
    expect(drop.next!.cue.at).toBe('17.3');
    expect(drop.next!.inFrames).toBe(30);

    const lastOfS10 = momentAt(tl, 959);
    expect(lastOfS10.shot.code).toBe('S10');
    expect(lastOfS10.shotProgress).toBe(1);
    expect(lastOfS10.fired.map((f) => f.cue.at)).toEqual(['15.1', '16.1', '16.4']);
    expect(lastOfS10.fired[2]!.ageFrames).toBe(14);
    expect(lastOfS10.next).toBeNull();

    const mid = momentAt(tl, 967);
    expect(mid.beat).toBeCloseTo(1 + 7 / 15, 9);
    expect(mid.beatPhase).toBeCloseTo(7 / 15, 9);
  });

  it('gives the same answer for a frame however it is reached', () => {
    const alone = JSON.stringify(momentAt(tl, 1234));
    for (const f of [0, 2039, 1233, 1235, 7]) momentAt(tl, f);
    expect(JSON.stringify(momentAt(tl, 1234))).toBe(alone);
  });

  it('lists every cue frame once, in order, and hands tools plain data', () => {
    expect(tl.cueFrames.length).toBe(60);
    expect([...tl.cueFrames].sort((a, b) => a - b)).toEqual(tl.cueFrames);
    for (const frame of Object.values(config.film.landmarks)) expect(tl.cueFrames).toContain(frame);
    const outline = filmOutline(tl);
    expect(JSON.parse(JSON.stringify(outline))).toEqual(outline);
    expect((outline.shots as unknown[]).length).toBe(21);
  });

  it('fails loudly on a cut it cannot place', () => {
    const gap = copy(file);
    gap.shots[3]!.start = '7.2';
    expect(() => buildTimeline(gap, config)).toThrow(/S04 starts on frame/);
    const room = copy(file);
    room.shots[0]!.room = 'Forest Clearing';
    expect(() => buildTimeline(room, config)).toThrow(/not a room in the catalogue/);
    const short = copy(file);
    short.shots.pop();
    expect(() => buildTimeline(short, config)).toThrow(/the film is 2040 frames/);
  });
});
