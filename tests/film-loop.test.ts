import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import { MACRO_SUBJECTS, placeInFilmFrame, type FilmCamera } from '../src/film/cameras';
import type { ShotsFile } from '../src/film/cut';
import { centredCrop, loopFrame, loopOf, LOOP_ASPECT } from '../src/film/loop';
import { buildTimeline } from '../src/film/timeline';
import { frameTree, placeInFrame } from '../src/scenes/framing';
import { framingChecks, framingVerdict, MACRO_EDGE } from '../src/scenes/framingChecks';

const config = raw as unknown as Config;
const tl = buildTimeline(shots as unknown as ShotsFile, config);

describe('the loop of the card', () => {
  const loop = loopOf(config)!;

  it('is a whole number of bars inside the seconds the config allows', () => {
    const bar = (config.film.beatsPerBar * 60) / config.film.bpm;
    expect(loop.seconds).toBe(loop.bars * bar);
    expect(loop.seconds).toBeGreaterThanOrEqual(config.card.seconds[0]);
    expect(loop.seconds).toBeLessThanOrEqual(config.card.seconds[1]);
    expect(loop.frames).toBe(loop.seconds * config.card.fps);
    expect(Number.isInteger(loop.bars)).toBe(true);
  });

  it('has no loop when no whole bar fits', () => {
    expect(loopOf({ ...config, card: { ...config.card, seconds: [0.5, 1] } } as unknown as Config)).toBeNull();
  });

  it('closes: the frame after the last is the first, and the tree turns once without a jump', () => {
    expect(loopFrame(loop, loop.frames, 2)).toEqual(loopFrame(loop, 0, 2));
    expect(loopFrame(loop, -1, 2)).toEqual(loopFrame(loop, loop.frames - 1, 2));
    const step = 360 / loop.frames;
    for (let f = 0; f < loop.frames; f++) {
      const now = loopFrame(loop, f, 2), next = loopFrame(loop, f + 1, 2);
      expect((next.turn - now.turn + 360) % 360).toBeCloseTo(step, 9);
      expect(next.camera).toEqual(now.camera);
    }
  });

  it('cuts centred crops out of the frame', () => {
    expect(centredCrop('1:1', LOOP_ASPECT)).toEqual({ x0: 0.5 - 9 / 32, x1: 0.5 + 9 / 32, y0: 0, y1: 1 });
    const tall = centredCrop('4:3', 1)!;
    expect(tall.x0).toBe(0);
    expect(tall.y1 - tall.y0).toBeCloseTo(0.75, 12);
    expect(centredCrop('wide', LOOP_ASPECT)).toBeNull();
  });
});

describe('the framing checks on the film', () => {
  it('places a point as the framing rule does for a camera that looks straight ahead', () => {
    const f = frameTree(config.formats.hd.width, config.formats.hd.height, 2.1).camera;
    const cam: FilmCamera = { position: [...f.position], target: [...f.target], fov: f.fov, aperture: 0, focus: 1, shift: [...f.shift] };
    for (const p of [[0, 0, 0], [0.4, 2.1, 0.3], [-0.7, 1, -0.5]] as const) {
      const a = placeInFilmFrame(cam, 16 / 9, [...p])!, b = placeInFrame(f, 16 / 9, p);
      expect(a.x).toBeCloseTo(b.x, 9);
      expect(a.y).toBeCloseTo(b.y, 9);
    }
    expect(placeInFilmFrame(cam, 16 / 9, [0, 1, cam.position[2] + 1])).toBeNull();
  });

  it('wait for the timeline, and are measured on every interface and macro shot once it is handed in', () => {
    const waiting = Object.fromEntries(framingChecks(config).map((l) => [l.name, l.ok]));
    expect(waiting['interface shots']).toBeNull();
    expect(waiting['macro shots']).toBeNull();
    const lines = framingChecks(config, undefined, tl);
    const by = Object.fromEntries(lines.map((l) => [l.name, l]));
    expect(by['interface shots']!.ok).toBe(true);
    expect(by['macro shots']!.ok).toBe(true);
    expect(by['card']!.ok).toBe(true);
    for (const code of ['S05', 'S07', 'S13', 'S14']) expect(by['interface shots']!.detail).toContain(code);
    for (const code of Object.keys(MACRO_SUBJECTS)) expect(by['macro shots']!.detail).toContain(code);
    expect(MACRO_EDGE).toBeGreaterThan(0);
    expect(framingVerdict(lines).green).toBe(true);
  });
});
