// Where a height on the trunk line is drawn for a stance (`scene.lineAt`), which the live gestures ask for to come
// closer at the place under the fingers (Mend B). Held in Node against the camera the scene itself sets for a view.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { loadConfig } from '../src/core/config';
import { TILT_MAX, TILT_MIN } from '../src/app/view';
import { createBlockout, type BlockoutScene } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { photoGuide } from '../src/scenes/framing';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { buildTimeline } from '../src/film/timeline';
import type { ShotsFile } from '../src/film/cut';
import shots from '../cut/shots.json';
import { freeArea } from '../src/ui/layout';

const config = loadConfig();
const first = firstView(config.catalogue, config.defaults, config.seed);
const tree = treeOf(first.species, first.heightFt, config.seed);
const screens = config.screens as unknown as Record<string, [number, number]>;
const sizes = (['desktop', 'laptop', 'tabletLandscape', 'tabletPortrait', 'phone'] as const).map((name) => ({ name, width: screens[name]![0], height: screens[name]![1] }));
const stances = [{ tilt: 0, closer: 0 }, { tilt: 10, closer: 0.5 }, { tilt: TILT_MIN, closer: 1 }, { tilt: TILT_MAX, closer: 1 }, { tilt: TILT_MIN / 2, closer: 0.3 }, { tilt: 0, closer: 1 }];
const heights = [0, 0.5, 1.2, tree.height];

/** The y in the window where the scene's own camera, as it stands, draws a point of the trunk line (three.js's own sums). */
const drawnY = (scene: BlockoutScene, win: { height: number }, h: number): number => {
  scene.camera.updateMatrixWorld(true);
  scene.camera.updateProjectionMatrix();
  const v = new THREE.Vector3(0, h, 0).project(scene.camera);
  // The lens's shift is not in the camera's matrix: the renderer moves the picture by it (scene.lens()).
  return ((1 - v.y) / 2 + (scene.lens().shift?.[1] ?? 0)) * win.height;
};

describe('where a height on the trunk line is drawn for a stance', () => {
  it('is null without a window, for a number that is not finite, and in a frame of the film', () => {
    const scene = createBlockout(config, first);
    scene.setTime(0);
    expect(scene.lineAt({ tilt: 0, closer: 0 }, 1)).toBeNull();
    scene.setWindow({ width: 1440, height: 900 });
    scene.setTime(0);
    expect(scene.lineAt({ tilt: 0, closer: 0 }, 1)).not.toBeNull();
    expect(scene.lineAt({ tilt: Number.NaN, closer: 0 }, 1)).toBeNull();
    expect(scene.lineAt({ tilt: 0, closer: 0 }, Number.POSITIVE_INFINITY)).toBeNull();
    const film = createBlockout(config, first);
    film.setWindow({ width: 1920, height: 1080 });
    film.film = createFilmDriver(config, buildTimeline(shots as unknown as ShotsFile, config));
    film.setTime(60 / config.film.fps);
    expect(film.lineAt({ tilt: 0, closer: 0 }, 1)).toBeNull();
  });

  it('at the five sizes and six stances, is where the scene\'s own camera draws that height once the view is shown', () => {
    for (const s of sizes) {
      const scene = createBlockout(config, first);
      scene.setWindow({ width: s.width, height: s.height });
      scene.setTime(0);
      for (const st of stances) {
        scene.setView({ ...scene.view, ...st });
        scene.setTime(0);
        for (const h of heights) expect(scene.lineAt(st, h)!, `${s.name} tilt ${st.tilt} closer ${st.closer} height ${h}`).toBeCloseTo(drawnY(scene, s, h), 3);
      }
    }
  });

  it('holds for a stance that is not the one shown, and changes nothing: the view, the camera and a glide stay as they were', () => {
    for (const s of [sizes[0]!, sizes[4]!]) {
      const scene = createBlockout(config, first);
      scene.setWindow({ width: s.width, height: s.height });
      scene.setTime(0);
      // Asked first, while the opening view is shown.
      const asked = stances.map((st) => heights.map((h) => scene.lineAt(st, h)!));
      const view = scene.view;
      const box = scene.treeBox();
      const place = scene.camera.position.toArray();
      for (let i = 0; i < 40; i += 1) scene.lineAt(stances[i % stances.length]!, heights[i % heights.length]!);
      expect(scene.view).toBe(view);
      expect(scene.treeBox()).toEqual(box);
      expect(scene.camera.position.toArray()).toEqual(place);
      // Then shown, one by one: the camera draws each height where the call said it would.
      stances.forEach((st, i) => {
        scene.setView({ ...scene.view, ...st });
        scene.setTime(0);
        heights.forEach((h, j) => expect(asked[i]![j]!, `${s.name} stance ${i} height ${h}`).toBeCloseTo(drawnY(scene, s, h), 3));
      });
    }
    // A glide of the free area on its way is read where it stands and is neither ended nor begun again.
    const win = { width: 390, height: 844 };
    const scene = createBlockout(config, first);
    scene.setWindow(win);
    scene.setTime(1);
    scene.setFree({ ...freeArea(win.width, win.height), bottom: 800 / 844 }, 1);
    scene.setTime(1.1);
    const mid = scene.treeBox();
    const y = scene.lineAt({ tilt: 0, closer: 0 }, 1)!;
    expect(y).toBeCloseTo(drawnY(scene, win, 1), 3);
    for (let i = 0; i < 40; i += 1) scene.lineAt(stances[i % stances.length]!, 1);
    scene.setTime(1.1);
    expect(scene.treeBox()).toEqual(mid);
    scene.setTime(5);
    expect(scene.lineAt({ tilt: 0, closer: 0 }, 1)!).not.toBeCloseTo(y, 0);
    expect(scene.lineAt({ tilt: 0, closer: 0 }, 1)!).toBeCloseTo(drawnY(scene, win, 1), 3);
  });

  it('in the three photo guides, is where the camera draws it', () => {
    const win = { width: 1440, height: 900 };
    for (const name of ['hd', 'square', 'tall'] as const) {
      const scene = createBlockout(config, first);
      scene.setWindow(win);
      scene.setPhotoFrame(photoGuide(win, config.formats[name].width / config.formats[name].height));
      scene.setTime(0);
      for (const st of stances) {
        scene.setView({ ...scene.view, ...st });
        scene.setTime(0);
        for (const h of heights) expect(scene.lineAt(st, h)!, `${name} tilt ${st.tilt} closer ${st.closer} height ${h}`).toBeCloseTo(drawnY(scene, win, h), 3);
      }
    }
  });

  it('a higher point lies nearer the top, and coming closer spreads the heights', () => {
    const scene = createBlockout(config, first);
    scene.setWindow({ width: 390, height: 844 });
    scene.setTime(0);
    for (const st of stances) for (let i = 1; i < heights.length; i += 1) expect(scene.lineAt(st, heights[i]!)!).toBeLessThan(scene.lineAt(st, heights[i - 1]!)!);
    const span = (closer: number): number => scene.lineAt({ tilt: 0, closer }, 0.5)! - scene.lineAt({ tilt: 0, closer }, 1.2)!;
    expect(span(1)).toBeGreaterThan(span(0.5));
    expect(span(0.5)).toBeGreaterThan(span(0));
  });
});
