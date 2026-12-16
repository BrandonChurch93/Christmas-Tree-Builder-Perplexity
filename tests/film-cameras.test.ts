import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import * as THREE from 'three';
import { viewOffset } from '../src/core/shift';
import { CARD_FOCUS, CARD_LANDS_BEATS, S06_ACROSS, S06_AWAY, S06_BALL, S06_WIDE, filmCameraAt, placeInFilmFrame, s06Back, shotCamera, type FilmCamera } from '../src/film/cameras';
import { endCardWords } from '../src/film/cut';
import { verticalFovDeg } from '../src/film/lens';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout, inFrame } from '../src/scenes/blockout';
import { buildEndCard } from '../src/scenes/endCard';
import { printLens } from '../src/scenes/photoPrint';
import { firstView } from '../src/scenes/themes';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { MACRO_EDGE } from '../src/scenes/framingChecks';
import { ornamentWidth } from '../src/world/ornaments/standin';

const config = raw as unknown as Config;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const fps = config.film.fps;
const driver = createFilmDriver(config, tl);
const cameraAt = (frame: number): FilmCamera => driver(frame / fps).camera;
const shot = (code: string) => tl.shots.find((s) => s.code === code)!;
const d = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
/**
 * The first frame the end card is whole: it lands over CARD_LANDS_BEATS beats from the first frame of S21, so it is
 * whole on the first frame at or after that many beats.
 */
const cardWhole = shot('S21').startFrame + Math.ceil(CARD_LANDS_BEATS * (60 / tl.grid.bpm) * fps);

describe('the film cameras', () => {
  it('give every frame of the film a camera with whole numbers, the lens of its shot and a focus', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      const c = cameraAt(f);
      const s = tl.shots.find((x) => f >= x.startFrame && f < x.endFrame)!;
      for (const v of [...c.position, ...c.target, c.fov, c.aperture, c.focus, ...c.shift]) expect(Number.isFinite(v)).toBe(true);
      // The lens of its shot, but for one stretch: while the end card lands over the print (S21 from its first frame
      // to the frame before the card is whole) the lens is still the photo's, S20's.
      const lens = s.code === 'S21' && f < cardWhole ? shot('S20').lens : s.lens;
      expect(c.fov).toBeCloseTo(verticalFovDeg(lens.focalMm, 16 / 9), 9);
      // The opening is the lens's own, but in a shot the cut bounds the focus blur of (CutLens.blur): no wider there.
      if (lens.blur === undefined) expect(c.aperture).toBeCloseTo(lens.focalMm / lens.fStop / 2000, 12);
      else expect(c.aperture).toBeLessThanOrEqual(lens.focalMm / lens.fStop / 2000);
      expect(c.aperture).toBeGreaterThan(0);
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

  it('end S02 on the hero wide and hold S13 and S18 locked', () => {
    const s02 = shot('S02');
    const hero = cameraAt(shot('S11').startFrame);
    const end = cameraAt(s02.endFrame - 1);
    expect(d(end.target, hero.target)).toBeLessThan(1e-9);
    for (const code of ['S13', 'S18']) {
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
    // The card keeps that place. While it lands the print is under it, so the camera is the photo's own, whole: its
    // place and aim, its lens and opening, its focus and its shift, number for number.
    const s21 = shot('S21');
    expect(cardWhole).toBeGreaterThan(s21.startFrame);
    for (let f = s21.startFrame; f < cardWhole; f += 1) expect(cameraAt(f), `frame ${f}`).toEqual(cameraAt(snap));
    expect(cameraAt(snap).focus).toBeGreaterThan(1);
    // From the frame the card is whole: the same place and aim, the shot's own lens, focused near so nothing of the
    // room is sharp, and no shift, since the title stands on the middle of the frame.
    for (let f = cardWhole; f < s21.endFrame; f += 1) {
      const card = cameraAt(f);
      expect(card.position, `frame ${f}`).toEqual(cameraAt(snap).position);
      expect(card.target, `frame ${f}`).toEqual(cameraAt(snap).target);
      expect(card.focus, `frame ${f}`).toBe(CARD_FOCUS);
      expect(card.shift, `frame ${f}`).toEqual([0, 0]);
      expect(card.fov, `frame ${f}`).toBeCloseTo(verticalFovDeg(s21.lens.focalMm, 16 / 9), 9);
      expect(card.aperture, `frame ${f}`).toBeCloseTo(s21.lens.focalMm / s21.lens.fStop / 2000, 12);
    }
    // The two lenses are not one: the cut gives S20 a 35 mm and S21 an 85 mm, so the change is real and is hidden.
    expect(cameraAt(cardWhole).fov).toBeLessThan(cameraAt(cardWhole - 1).fov / 2);
  });

  it('change from the photo\'s lens to the card\'s own on the first frame the card is whole, where the picture is the same with either', () => {
    const s21 = shot('S21');
    const snap = config.film.landmarks.photoSnapFrame;
    // The card lands over a beat and a half: 1.5 * 0.5 s at 120 beats a minute is 0.75 s, 22.5 frames of 30 a second,
    // so the first frame it is whole is the 23rd after 1920, frame 1943.
    expect(CARD_LANDS_BEATS).toBe(1.5);
    expect(tl.grid.bpm).toBe(120);
    expect(fps).toBe(30);
    expect(s21.startFrame).toBe(1920);
    expect(cardWhole).toBe(1943);
    expect(driver((cardWhole - 1) / fps).look.card).toBeLessThan(1);
    expect(driver(cardWhole / fps).look.card).toBe(1);
    // The print is under the card through the landing, its own time running on from the photo, and gone from then.
    for (let f = s21.startFrame; f < cardWhole; f += 1) expect(driver(f / fps).look.print, `frame ${f}`).toBeCloseTo((f - snap) / fps, 12);
    for (let f = cardWhole; f < s21.endFrame; f += 1) expect(driver(f / fps).look.print, `frame ${f}`).toBeNull();

    const b = createBlockout(config, firstView(config.catalogue, config.defaults, config.seed));
    b.film = driver;
    const part = (name: string): THREE.Object3D | undefined => b.scene.children.find((o) => o.userData.part === name);
    /** Where the card's four corners stand in the frame, for a camera as the renderer sets it with a shift. */
    const cornersOf = (mesh: THREE.Mesh, camera: THREE.PerspectiveCamera, shift: readonly [number, number]): number[][] => {
      const cam = camera.clone();
      const [ox, oy] = viewOffset(1920, 1080, [0, 0], shift);
      cam.aspect = 16 / 9;
      cam.setViewOffset(1920, 1080, ox, oy, 1920, 1080);
      cam.updateMatrixWorld(true);
      mesh.updateMatrixWorld(true);
      return [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]].map(([x, y]) => {
        const p = new THREE.Vector3(x, y, 0).applyMatrix4(mesh.matrixWorld).project(cam);
        return [(p.x + 1) / 2, (1 - p.y) / 2];
      });
    };
    const frameCorners = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const covers = (mesh: THREE.Mesh, camera: THREE.PerspectiveCamera, shift: readonly [number, number], label: string): void => {
      const material = mesh.material as THREE.MeshBasicMaterial;
      // Whole: nothing of what is under it comes through. Drawn after the scene and the print (990 to 992), with no
      // test of depth, so nothing stands before it but the dip's sheet, which is not in this frame.
      expect(material.opacity, label).toBe(1);
      expect(material.blending, label).toBe(THREE.NormalBlending);
      expect(material.depthTest, label).toBe(false);
      expect(mesh.renderOrder, label).toBe(998);
      // Its corners stand on the frame's corners: no strip of the frame is left to what is under it.
      const at = cornersOf(mesh, camera, shift);
      for (let i = 0; i < 4; i += 1) for (let n = 0; n < 2; n += 1) expect(at[i]![n], `${label} corner ${i}`).toBeCloseTo(frameCorners[i]![n]!, 9);
    };

    // The frame before: the card not whole, over the print, through the print's lens. It stands on the frame all the same.
    b.setTime((cardWhole - 1) / fps);
    expect(part('print')).toBeDefined();
    const before = part('title') as THREE.Mesh;
    expect((before.material as THREE.MeshBasicMaterial).opacity).toBeLessThan(1);
    expect(b.lens().shift![0] !== 0 || b.lens().shift![1] !== 0).toBe(true);
    const at = cornersOf(before, b.camera as THREE.PerspectiveCamera, b.lens().shift!);
    for (let i = 0; i < 4; i += 1) for (let n = 0; n < 2; n += 1) expect(at[i]![n], `landing corner ${i}`).toBeCloseTo(frameCorners[i]![n]!, 9);

    // The first frame the card is whole, as the film draws it: S21's own lens, no print, no dark, no flash.
    b.setTime(cardWhole / fps);
    expect(part('print')).toBeUndefined();
    expect(part('dip')).toBeUndefined();
    const whole = part('title') as THREE.Mesh;
    expect(b.lens().shift).toEqual([0, 0]);
    expect(b.camera.fov).toBeCloseTo(verticalFovDeg(s21.lens.focalMm, 16 / 9), 9);
    covers(whole, b.camera as THREE.PerspectiveCamera, [0, 0], 'the card\'s own lens');

    // The same frame had the print's lens been kept: the photo's camera widened, rolled and shifted by the print as
    // it is that long after the photo, and the same card stood before it. It covers that frame as wholly.
    const taken = cameraAt(snap);
    const kept = new THREE.PerspectiveCamera(taken.fov, 16 / 9, 0.05, 100);
    kept.position.set(...taken.position);
    kept.lookAt(new THREE.Vector3(...taken.target));
    const lens = printLens((cardWhole - snap) / fps, 16 / 9, { fov: taken.fov, shift: taken.shift });
    kept.fov = lens.fov;
    kept.rotateZ(lens.roll);
    kept.updateMatrixWorld(true);
    const other = buildEndCard(endCardWords(config.name, config.film, shots as unknown as ShotsFile));
    const look = driver(cardWhole / fps).look;
    other.place(kept, taken.focus, look.card, look.cardSeconds, lens.shift);
    expect(lens.fov).toBeGreaterThan(taken.fov);
    expect(lens.shift[0] !== 0 || lens.shift[1] !== 0).toBe(true);
    covers(other.mesh, kept, lens.shift, 'the print\'s lens');
    // The card's own picture is drawn from the frame's shape and the card's time, and from no lens: the two are one
    // card, with the same words, at the same time. So the frame is the same picture with either lens.
    expect(other.mesh.userData).toEqual(whole.userData);
    expect((other.mesh.material as THREE.MeshBasicMaterial).color.toArray()).toEqual((whole.material as THREE.MeshBasicMaterial).color.toArray());
    other.dispose();
    b.dispose();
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

  it('stand back from S06\'s first ball by its width over M1\'s, so a ball of any size is as wide in the frame as M1\'s and whole from side to side', () => {
    // The lead's decision (316) of Dec 14. The rule holds no size: the lens stands S06_AWAY from a ball of the
    // width that is set for (the catalogue's smallest, M1's), and as many times as far as the ball is wider.
    const cat = config.catalogue;
    expect(S06_BALL).toBe(ornamentWidth(cat.ornamentSizes[0]!));
    for (const size of cat.ornamentSizes) expect(ornamentWidth(size)).toBeGreaterThanOrEqual(S06_BALL);
    expect(s06Back(S06_BALL / 2)).toBe(1);
    expect(s06Back(0)).toBe(1);
    const s = shot('S06');
    const aspect = 16 / 9;
    // A made ball: k times as wide, hung k times as far under its stem. Before a lens k times as far it is the
    // same picture, frame for frame.
    const made = (k: number) => {
      const r = (S06_BALL / 2) * k;
      return { ...driverSubjects(), ornamentAt: 1, ornamentRadius: r, stem: [0, 1 + 0.034 * k, 0.6] as [number, number, number] };
    };
    const read = (k: number, f: number) => {
      const sub = made(k);
      const c = shotCamera(tl, s, (f - s.startFrame) / fps, sub);
      const mid = placeInFilmFrame(c, aspect, sub.ornament)!;
      const stem = placeInFilmFrame(c, aspect, sub.stem)!;
      const wide = sub.ornamentRadius / (2 * mid.away * mid.half) / aspect;
      return { c, mid, stem, wide, far: d(c.position, sub.ornament) };
    };
    const widths = [...new Set([...cat.ornamentSizes.map((size) => ornamentWidth(size)), 2 * S06_BALL])];
    expect(widths.length).toBeGreaterThan(1);
    for (const width of widths) {
      const k = width / S06_BALL;
      expect(s06Back(width / 2)).toBe(k);
      // The push starts S06_AWAY[0] times k from the ball's middle.
      expect(read(k, s.startFrame).far).toBeCloseTo(S06_AWAY[0] * k, 12);
      for (let f = s.startFrame; f < s.endFrame; f += 1) {
        const one = read(1, f);
        const now = read(k, f);
        expect(now.far, `frame ${f}`).toBeCloseTo(one.far * k, 12);
        // The same picture: the ball as wide, its middle and its stem at the same places of the frame.
        expect(now.wide, `frame ${f}`).toBeCloseTo(one.wide, 12);
        expect(now.mid.x, `frame ${f}`).toBeCloseTo(S06_ACROSS, 9);
        expect(now.mid.y, `frame ${f}`).toBeCloseTo(one.mid.y, 9);
        expect(now.stem.y, `frame ${f}`).toBeCloseTo(one.stem.y, 9);
        // Both sides of the ball stand inside the frame, the left one clear of the frame's own line.
        expect(now.mid.x + now.wide, `frame ${f}`).toBeLessThan(1);
        expect(now.mid.x - now.wide, `frame ${f}`).toBeGreaterThanOrEqual(MACRO_EDGE);
        // A ball of M1's size stands where it stood before the rule: the lens is not moved at all.
        if (k === 1) expect(now.c).toEqual(one.c);
      }
      // When the push ends the ball is as wide as M1's, within half a hundredth of the frame's width.
      expect(Math.abs(2 * read(k, s.endFrame - 1).wide - S06_WIDE)).toBeLessThan(0.005);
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
  return { treeHeight: 2.286, hero: place, panel: place, twig: [0, 1, 0.6] as [number, number, number], bulb: [0, 1, 0.6] as [number, number, number], ornament: [0, 1, 0.6] as [number, number, number], ornamentAt: null, ornamentRadius: 0.025, stem: [0, 1.057, 0.6] as [number, number, number], ball: [0, 1, 0.6] as [number, number, number], ballOut: [0, 0, 1] as [number, number, number], ballFrom: 1.2, ballRadius: 0.045, ballOver: 0.073, treeReach: 0.8, starMiddle: 2.341, bulbWidth: 0.012, leftEnd: null };
}
