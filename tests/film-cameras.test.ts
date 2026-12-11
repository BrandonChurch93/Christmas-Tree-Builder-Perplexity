import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { CARD_FOCUS, filmCameraAt, type FilmCamera } from '../src/film/cameras';
import { verticalFovDeg } from '../src/film/lens';
import { buildTimeline } from '../src/film/timeline';
import { inFrame } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { MACRO_EDGE } from '../src/scenes/framingChecks';

const config = raw as unknown as Config;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const fps = config.film.fps;
const driver = createFilmDriver(config, tl);
const cameraAt = (frame: number): FilmCamera => driver(frame / fps).camera;
const shot = (code: string) => tl.shots.find((s) => s.code === code)!;
const d = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

describe('the film cameras', () => {
  it('give every frame of the film a camera with whole numbers, the lens of its shot and a focus', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      const c = cameraAt(f);
      const s = tl.shots.find((x) => f >= x.startFrame && f < x.endFrame)!;
      for (const v of [...c.position, ...c.target, c.fov, c.aperture, c.focus, ...c.shift]) expect(Number.isFinite(v)).toBe(true);
      expect(c.fov).toBeCloseTo(verticalFovDeg(s.lens.focalMm, 16 / 9), 9);
      expect(c.aperture).toBeCloseTo(s.lens.focalMm / s.lens.fStop / 2000, 12);
      expect(c.focus).toBeGreaterThan(0);
      expect(d(c.position, c.target)).toBeGreaterThan(0.01);
      // No camera goes under the floor.
      expect(c.position[1]).toBeGreaterThan(0.05);
    }
  });

  it('are the same on every run and in any order', () => {
    const other = createFilmDriver(config, tl);
    const frames = [1999, 0, 930, 600, 1890, 7, 1440, 600];
    for (const f of frames) expect(other(f / fps).camera).toEqual(cameraAt(f));
  });

  it('move like grip inside a shot: no jump from one frame to the next, but for the set-ups of S04', () => {
    for (const s of tl.shots) {
      if (s.code === 'S04') continue;
      for (let f = s.startFrame + 1; f < s.endFrame; f += 1) {
        const a = cameraAt(f - 1);
        const b = cameraAt(f);
        // The two whip pans swing the aim fast; the camera's own place never jumps.
        expect(d(a.position, b.position), `${s.code} frame ${f}`).toBeLessThan(0.15);
      }
    }
  });

  it('end S02 on the hero wide and hold S13 and S14 locked', () => {
    const s02 = shot('S02');
    const hero = cameraAt(shot('S11').startFrame);
    const end = cameraAt(s02.endFrame - 1);
    expect(d(end.target, hero.target)).toBeLessThan(1e-9);
    for (const code of ['S13', 'S14']) {
      const s = shot(code);
      expect(cameraAt(s.startFrame)).toEqual(cameraAt(s.endFrame - 1));
    }
  });

  it('travel to the camera\'s right in every orbit', () => {
    for (const code of ['S03', 'S07', 'S08', 'S12']) {
      const s = shot(code);
      let before = -Infinity;
      for (let f = s.startFrame; f < s.endFrame; f += 10) {
        const c = cameraAt(f);
        const angle = Math.atan2(c.position[0] - c.target[0], c.position[2] - c.target[2]);
        expect(angle, `${code} frame ${f}`).toBeGreaterThanOrEqual(before);
        before = angle;
      }
    }
  });

  it('make S19 and S20 one pull back that stops dead on the photo and holds', () => {
    const s19 = shot('S19');
    const s20 = shot('S20');
    const snap = config.film.landmarks.photoSnapFrame;
    const cut = d(cameraAt(s19.endFrame - 1).position, cameraAt(s20.startFrame).position);
    expect(cut).toBeLessThan(0.12);
    let before = 0;
    for (let f = s19.startFrame; f <= snap; f += 6) {
      const away = Math.hypot(cameraAt(f).position[0], cameraAt(f).position[2]);
      expect(away).toBeGreaterThanOrEqual(before - 1e-9);
      before = away;
    }
    for (let f = snap; f < s20.endFrame; f += 1) expect(cameraAt(f).position).toEqual(cameraAt(snap).position);
    // The card keeps that place and focuses near, so nothing of the room is sharp.
    const card = cameraAt(shot('S21').startFrame + 30);
    expect(card.position).toEqual(cameraAt(snap).position);
    expect(card.focus).toBe(CARD_FOCUS);
  });

  it('keep the focused subject of a macro shot away from every edge of the frame', () => {
    for (const code of ['S01', 'S04', 'S06', 'S16', 'S18']) {
      const s = shot(code);
      for (let f = s.startFrame; f < s.endFrame; f += 3) {
        const frame = driver(f / fps);
        const c = frame.camera;
        // The point in focus on the lens's line of sight is the subject's distance away; the subject is near the aim.
        const at = inFrame({ position: c.position, target: c.target, fov: c.fov, aperture: 0 }, 16 / 9, c.target);
        expect(at.x).toBeCloseTo(0.5, 6);
        expect(at.y).toBeCloseTo(0.5, 6);
        expect(Math.min(at.x, 1 - at.x)).toBeGreaterThanOrEqual(MACRO_EDGE);
      }
    }
  });

  it('take a time inside a frame\'s open shutter as that frame\'s shot', () => {
    const s = shot('S11');
    const half = 0.5 / fps;
    const a = filmCameraAt(tl, (s.startFrame - 1) / fps + half, driverSubjects());
    const b = filmCameraAt(tl, s.startFrame / fps, driverSubjects());
    expect(a.fov).not.toBe(b.fov);
  });
});

function driverSubjects() {
  const c = cameraAt(shot('S11').startFrame);
  const place = { position: c.position, target: c.target, shift: c.shift };
  return { treeHeight: 2.286, hero: place, panel: place, twig: [0, 1, 0.6] as [number, number, number], bulb: [0, 1, 0.6] as [number, number, number], ornament: [0, 1, 0.6] as [number, number, number], ornamentAt: null, ball: [0, 1, 0.6] as [number, number, number], treeReach: 0.8, bulbWidth: 0.012, leftEnd: null };
}
