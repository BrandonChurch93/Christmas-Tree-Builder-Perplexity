// Row 28 of kit/REQUESTS.md: the scene frames the tree in the part of the window the interface says is free (the
// sheet lowered to its handle), glides there, and goes back to the frame of the sheet at rest. Held in Node on the
// real blockout; nothing is drawn.
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/core/config';
import { createBlockout, firstFrame, viewCamera } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { FRAME_MARGIN, FREE_GLIDE_SECONDS, frameBetween, frameTree, glideShare, placeInFrame, repairFree, type FramedCamera } from '../src/scenes/framing';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { photoWholeOf } from '../src/scenes/whole';
import { buildTimeline } from '../src/film/timeline';
import type { ShotsFile } from '../src/film/cut';
import shots from '../cut/shots.json';
import { freeArea, type FreeArea } from '../src/ui/layout';

const config = loadConfig();
const first = firstView(config.catalogue, config.defaults, config.seed);
const tree = treeOf(first.species, first.heightFt, config.seed);
const whole = photoWholeOf(tree, first, first, config.seed);

// MEASURED by the interface builder in the page: where the sheet's top stands at rest and lowered to its handle.
const sizes = [
  { name: 'phone', win: { width: 390, height: 844 }, rest: 436, down: 800 },
  { name: 'upright tablet', win: { width: 834, height: 1194 }, rest: 702, down: 1150 },
];
const lowered = (s: (typeof sizes)[number]): FreeArea => ({ ...freeArea(s.win.width, s.win.height), bottom: s.down / s.win.height });
const lensOf = (c: { fov: number }): number => Math.tan((c.fov * Math.PI) / 360);
const shiftOf = (sc: ReturnType<typeof createBlockout>): [number, number] => [...(sc.lens().shift ?? [0, 0])] as [number, number];

describe('the frame for the free area the interface hands in', () => {
  it('reads the sheet at rest where the interface builder measured it', () => {
    for (const s of sizes) expect(freeArea(s.win.width, s.win.height).bottom * s.win.height, s.name).toBeCloseTo(s.rest, 0);
  });

  it('holds the whole tree inside the free area with the sheet down, larger than at rest, the trunk in its middle', () => {
    for (const s of sizes) {
      const aspect = s.win.width / s.win.height;
      const rest = frameTree(s.win.width, s.win.height, tree.height);
      const free = lowered(s);
      const down = frameTree(s.win.width, s.win.height, tree.height, free);
      const at = (c: FramedCamera, p: [number, number, number]) => placeInFrame(c, aspect, p);
      const sizeOf = (c: FramedCamera): number => at(c, [0, 0, 0]).y - at(c, [0, tree.height, 0]).y;
      // The tree grows when the sheet goes down, from the same place: only the lens and the shift change.
      expect(sizeOf(down.camera), s.name).toBeGreaterThan(sizeOf(rest.camera) * 1.1);
      expect(down.camera.position).toEqual(rest.camera.position);
      expect(down.camera.target).toEqual(rest.camera.target);
      // Topper tip to the farthest gift, inside the free area with the margin. A topper may rise between the pills.
      const top = at(down.camera, [0, tree.height + whole.above, 0]);
      const tip = at(down.camera, [0, tree.height, 0]);
      const front = at(down.camera, [0, 0, whole.floor]);
      expect(top.y, s.name).toBeGreaterThanOrEqual(FRAME_MARGIN - 1e-9);
      expect(tip.y, s.name).toBeGreaterThanOrEqual(free.top - 1e-9);
      expect(front.y, s.name).toBeLessThanOrEqual(free.bottom - FRAME_MARGIN + 1e-9);
      expect(at(down.camera, [-whole.floor, 0, 0]).x, s.name).toBeGreaterThanOrEqual(free.left + FRAME_MARGIN - 1e-9);
      expect(at(down.camera, [whole.floor, 0, 0]).x, s.name).toBeLessThanOrEqual(free.right - FRAME_MARGIN + 1e-9);
      // The trunk rule of a sheet: the trunk stands in the middle of the free area, at rest and lowered.
      expect(at(down.camera, [0, 0, 0]).x).toBeCloseTo((free.left + free.right) / 2, 9);
      expect(tip.x).toBeCloseTo((free.left + free.right) / 2, 9);
      // The scene's own function takes the area, and with none it is the frame of the window as ever.
      expect(firstFrame(tree.height, s.win, null, undefined, free)).toEqual(down.camera);
      expect(firstFrame(tree.height, s.win, null, undefined, null)).toEqual(rest.camera);
      expect(viewCamera(tree.height, { tilt: 0, closer: 0 }, s.win)).toEqual(rest.camera);
      expect(viewCamera(tree.height, { tilt: -6, closer: 0.4 }, s.win, null, undefined, free).fov).toBe(down.camera.fov);
    }
  });

  it('glides the scene to the lowered frame and back to the rest frame, evenly and with no jump', () => {
    for (const s of sizes) {
      const scene = createBlockout(config, first);
      const rest = frameTree(s.win.width, s.win.height, tree.height).camera;
      const down = frameTree(s.win.width, s.win.height, tree.height, lowered(s)).camera;
      scene.setWindow(s.win);
      scene.setTime(1);
      expect(scene.free).toBeNull();
      expect(scene.camera.fov).toBeCloseTo(rest.fov, 9);
      expect(shiftOf(scene)).toEqual(rest.shift);
      scene.setFree(lowered(s), 1);
      expect(scene.free).toEqual(lowered(s));
      // The frame of the call itself is still the rest frame: nothing jumps.
      scene.setTime(1);
      expect(scene.camera.fov).toBeCloseTo(rest.fov, 9);
      // Frame by frame at 60 a second the lens only ever grows longer, by small steps, and the shift goes one way.
      const whole = Math.abs(lensOf(down) - lensOf(rest));
      let last = lensOf(scene.camera);
      let lastShift = shiftOf(scene)[1];
      const steps = Math.round(FREE_GLIDE_SECONDS * 60);
      for (let i = 1; i <= steps; i += 1) {
        scene.setTime(1 + i / 60);
        const now = lensOf(scene.camera);
        expect(now, `${s.name} frame ${i}`).toBeLessThanOrEqual(last + 1e-12);
        expect(last - now, `${s.name} frame ${i}`).toBeLessThan(whole * 0.12);
        expect((shiftOf(scene)[1] - lastShift) * (down.shift[1] - rest.shift[1])).toBeGreaterThanOrEqual(0);
        last = now;
        lastShift = shiftOf(scene)[1];
        // Half way through the time it is half way there.
        if (i * 2 === steps) expect(now).toBeCloseTo((lensOf(rest) + lensOf(down)) / 2, 9);
      }
      expect(steps % 2).toBe(0);
      // At its end it is the lowered frame itself.
      scene.setTime(1 + FREE_GLIDE_SECONDS);
      expect(scene.camera.fov).toBeCloseTo(down.fov, 9);
      expect(shiftOf(scene)).toEqual(down.shift);
      expect(scene.camera.position.toArray()).toEqual(down.position);
      // The sheet comes up: back to the rest frame, the same way. Handing the same area twice starts nothing anew.
      scene.setTime(5);
      scene.setFree(null, 5);
      scene.setFree(null, 5.2);
      scene.setTime(5 + FREE_GLIDE_SECONDS / 2);
      expect(lensOf(scene.camera)).toBeCloseTo((lensOf(rest) + lensOf(down)) / 2, 9);
      scene.setTime(5 + FREE_GLIDE_SECONDS);
      expect(scene.free).toBeNull();
      expect(scene.camera.fov).toBeCloseTo(rest.fov, 9);
      expect(shiftOf(scene)).toEqual(rest.shift);
      expect(scene.camera.position.toArray()).toEqual(rest.position);
      // A sheet turned back half way goes back from where it stands, not from the far end.
      scene.setTime(8);
      scene.setFree(lowered(s), 8);
      scene.setTime(8 + FREE_GLIDE_SECONDS / 2);
      const half = lensOf(scene.camera);
      scene.setFree(null, 8 + FREE_GLIDE_SECONDS / 2);
      scene.setTime(8 + FREE_GLIDE_SECONDS / 2);
      expect(lensOf(scene.camera)).toBeCloseTo(half, 9);
      scene.setTime(8 + FREE_GLIDE_SECONDS * 1.5);
      expect(scene.camera.fov).toBeCloseTo(rest.fov, 9);
      scene.dispose();
    }
  });

  it('goes there at once under reduced motion, and a clock set back never leaves a glide half way', () => {
    const s = sizes[0]!;
    const down = frameTree(s.win.width, s.win.height, tree.height, lowered(s)).camera;
    const scene = createBlockout(config, first);
    scene.setWindow(s.win);
    scene.setReduced(true);
    scene.setTime(2);
    scene.setFree(lowered(s));
    scene.setTime(2);
    expect(scene.camera.fov).toBeCloseTo(down.fov, 9);
    scene.setReduced(false);
    scene.setTime(3);
    scene.setFree(null, 3);
    scene.setTime(0);
    expect(scene.camera.fov).toBeCloseTo(frameTree(s.win.width, s.win.height, tree.height).camera.fov, 9);
    scene.dispose();
  });

  it('moves nothing for a scene that is never told: no window, the film, photo mode', () => {
    const s = sizes[0]!;
    const scene = createBlockout(config, first);
    // No window: the first view, whatever is handed in.
    scene.setTime(0);
    const before = [scene.camera.fov, ...scene.camera.position.toArray()];
    scene.setFree(lowered(s));
    scene.setTime(0);
    expect([scene.camera.fov, ...scene.camera.position.toArray()]).toEqual(before);
    // The film's cameras do not ask for the free area.
    const driver = createFilmDriver(config, buildTimeline(shots as unknown as ShotsFile, config));
    const told = createBlockout(config, first);
    const untold = createBlockout(config, first);
    for (const sc of [told, untold]) {
      sc.setWindow({ width: 1920, height: 1080 });
      sc.film = driver;
    }
    told.setFree({ left: 0.1, top: 0.1, right: 0.9, bottom: 0.7 });
    for (const frame of [0, 270, 990, 1590, 1980]) {
      told.setTime(frame / config.film.fps);
      untold.setTime(frame / config.film.fps);
      expect([told.camera.fov, ...told.camera.position.toArray(), ...shiftOf(told)], `frame ${frame}`).toEqual([untold.camera.fov, ...untold.camera.position.toArray(), ...shiftOf(untold)]);
    }
    // Photo mode's guide is its own frame.
    told.film = null;
    untold.film = null;
    const guide = { x: 0, y: 236, width: 1920, height: 608 };
    told.setPhotoFrame(guide);
    untold.setPhotoFrame(guide);
    told.setTime(100);
    untold.setTime(100);
    expect(told.camera.fov).toBe(untold.camera.fov);
    for (const sc of [scene, told, untold]) sc.dispose();
  });

  it('repairs what is handed in, and blends two frames the straight way', () => {
    expect(repairFree(null)).toBeNull();
    expect(repairFree('down')).toBeNull();
    expect(repairFree({ left: 0, top: 0, right: 1 })).toBeNull();
    expect(repairFree({ left: 0.6, top: 0, right: 0.5, bottom: 1 })).toBeNull();
    expect(repairFree({ left: 0, top: Number.NaN, right: 1, bottom: 1 })).toBeNull();
    expect(repairFree({ left: -1, top: 0.1, right: 2, bottom: 0.9, extra: 1 })).toEqual({ left: 0, top: 0.1, right: 1, bottom: 0.9 });
    expect(repairFree({ left: 0, top: 0.1, right: 1, bottom: 0.9, between: [0.2, 0.6] })).toEqual({ left: 0, top: 0.1, right: 1, bottom: 0.9, between: [0.2, 0.6] });
    expect(repairFree({ left: 0, top: 0.1, right: 1, bottom: 0.9, between: [0.6, 0.2] })).toEqual({ left: 0, top: 0.1, right: 1, bottom: 0.9 });
    expect(glideShare(-1)).toBe(0);
    expect(glideShare(0)).toBe(0);
    expect(glideShare(FREE_GLIDE_SECONDS / 2)).toBeCloseTo(0.5, 12);
    expect(glideShare(FREE_GLIDE_SECONDS)).toBe(1);
    expect(glideShare(99)).toBe(1);
    expect(glideShare(0.1, 0)).toBe(1);
    const a: FramedCamera = { position: [0, 1, 4], target: [0, 1, 0], fov: 40, aperture: 0, focus: 4, shift: [0, 0.2] };
    const b: FramedCamera = { position: [1, 1, 5], target: [1, 1, 0], fov: 30, aperture: 0, focus: 5, shift: [0.1, 0] };
    expect(frameBetween(a, b, 0)).toBe(a);
    expect(frameBetween(a, b, 1)).toBe(b);
    const m = frameBetween(a, b, 0.5);
    expect(m.position).toEqual([0.5, 1, 4.5]);
    expect(m.shift[0]).toBeCloseTo(0.05, 12);
    expect(m.shift[1]).toBeCloseTo(0.1, 12);
    expect(lensOf(m)).toBeCloseTo((lensOf(a) + lensOf(b)) / 2, 12);
  });
});
