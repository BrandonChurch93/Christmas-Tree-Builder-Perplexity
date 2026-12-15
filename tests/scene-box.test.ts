// The box of the whole tree in the window, which the interface asks for to keep its words off the tree
// (`__CTB.treeBox()`). Held in Node against the frame functions at the five sizes and in the three photo guides.
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/core/config';
import { createBlockout, viewCamera } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { FRAME_MARGIN, frameTree, photoGuide, placeInFrame } from '../src/scenes/framing';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { crownRings, photoWholeOf, screenBoxOf, wholeRings } from '../src/scenes/whole';
import { placeInFilmFrame } from '../src/film/cameras';
import { buildTimeline } from '../src/film/timeline';
import type { ShotsFile } from '../src/film/cut';
import shots from '../cut/shots.json';
import { TWIG_FLOATS } from '../src/world/tree/grow';
import { freeArea } from '../src/ui/layout';

const config = loadConfig();
const first = firstView(config.catalogue, config.defaults, config.seed);
const tree = treeOf(first.species, first.heightFt, config.seed);
const whole = photoWholeOf(tree, first, first, config.seed);
const screens = config.screens as unknown as Record<string, [number, number]>;
const sizes = (['desktop', 'laptop', 'tabletLandscape', 'tabletPortrait', 'phone'] as const).map((name) => ({ name, width: screens[name]![0], height: screens[name]![1] }));
const guides = (['hd', 'square', 'tall'] as const).map((name) => ({ name, shape: config.formats[name].width / config.formats[name].height }));

describe('the box of the whole tree in the window', () => {
  it('is null without a window', () => {
    const scene = createBlockout(config, first);
    scene.setTime(0);
    expect(scene.treeBox()).toBeNull();
  });

  it('holds the crown at any turn of the tree: every twig tip and limb stands inside its rings', () => {
    const rings = crownRings(tree);
    const widest = (y: number): number => Math.max(...rings.filter((r, i) => i + 1 < rings.length && r.y <= y && rings[i + 1]!.y >= y).map((r) => r.r), 0);
    for (let i = 0; i < tree.twigCount; i += 1) {
      const o = i * TWIG_FLOATS;
      const len = tree.twigs[o + 6]!;
      const x = tree.twigs[o]! + tree.twigs[o + 3]! * len, y = tree.twigs[o + 1]! + tree.twigs[o + 4]! * len, z = tree.twigs[o + 2]! + tree.twigs[o + 5]! * len;
      expect(Math.hypot(x, z), `twig ${i}`).toBeLessThanOrEqual(widest(Math.min(tree.height, Math.max(0, y))) + 1e-9);
    }
    // The widest ring is the tree's own reach and a little for the needles; the last is the tip of the leader.
    expect(Math.max(...rings.map((r) => r.r))).toBeGreaterThanOrEqual(tree.reach);
    expect(Math.max(...rings.map((r) => r.r))).toBeLessThan(tree.reach + 0.25);
    expect(rings[rings.length - 1]).toEqual({ y: tree.height, r: 0 });
  });

  it('at the five sizes, is the frame function\'s tree: topper tip, gifts foot and crown, inside the free area', () => {
    for (const s of sizes) {
      const scene = createBlockout(config, first);
      scene.setWindow({ width: s.width, height: s.height });
      scene.setTime(0);
      const box = scene.treeBox()!;
      const aspect = s.width / s.height;
      // The scene frames beside a panel for what this tree carries (its topper, its base and gifts).
      const cam = frameTree(s.width, s.height, tree.height, undefined, whole).camera;
      const at = (p: [number, number, number]): { x: number; y: number } => {
        const w = placeInFrame(cam, aspect, p);
        return { x: w.x * s.width, y: w.y * s.height };
      };
      const tip = at([0, tree.height + whole.above, 0]);
      const foot = at([0, 0, whole.floor]);
      // Nothing of the tree outside it, and no more than a hundredth of the window's height of air above or below.
      expect(box.top, s.name).toBeLessThanOrEqual(tip.y + 1e-6);
      expect(box.top, s.name).toBeGreaterThan(tip.y - 0.01 * s.height);
      expect(box.bottom, s.name).toBeGreaterThanOrEqual(foot.y - 1e-6);
      expect(box.bottom, s.name).toBeLessThan(foot.y + 0.01 * s.height);
      // The trunk stands in it, and the lowest branches on both sides.
      expect(box.left, s.name).toBeLessThan(at([-tree.reach, tree.lowest, 0]).x);
      expect(box.right, s.name).toBeGreaterThan(at([tree.reach, tree.lowest, 0]).x);
      expect(Math.abs((box.left + box.right) / 2 - tip.x), s.name).toBeLessThan(0.02 * (box.right - box.left));
      // Every place the scene itself says an ornament hangs is inside it.
      for (let h = 0; h < tree.hangCount; h += 1) {
        const p = scene.place!(h);
        if (!p) continue;
        expect(p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom, `${s.name} hang ${h}`).toBe(true);
      }
      const free = freeArea(s.width, s.height);
      expect(box.left, s.name).toBeGreaterThanOrEqual(free.left * s.width);
      expect(box.right, s.name).toBeLessThanOrEqual(free.right * s.width);
      expect(box.bottom, s.name).toBeLessThanOrEqual(free.bottom * s.height);
      expect(box.top, s.name).toBeGreaterThanOrEqual(FRAME_MARGIN * s.height - 1);
    }
  });

  it('in the three photo guides at the five sizes, stands inside the guide: the guide cuts nothing of the tree', () => {
    for (const s of sizes) {
      for (const g of guides) {
        const scene = createBlockout(config, first);
        const win = { width: s.width, height: s.height };
        const rect = photoGuide(win, g.shape);
        scene.setWindow(win);
        scene.setPhotoFrame(rect);
        scene.setTime(0);
        const box = scene.treeBox()!;
        const name = `${s.name} ${g.name}`;
        expect(box.left, name).toBeGreaterThanOrEqual(rect.x);
        expect(box.right, name).toBeLessThanOrEqual(rect.x + rect.width);
        expect(box.top, name).toBeGreaterThanOrEqual(rect.y);
        expect(box.bottom, name).toBeLessThanOrEqual(rect.y + rect.height);
        // And it is the camera the scene frames the guide with.
        const cam = viewCamera(tree.height, scene.view, win, rect, whole);
        expect(box).toEqual(screenBoxOf(wholeRings(tree, first, first, config.seed), cam, win));
      }
    }
  });

  it('follows the sheet down and the film: the frame drawn last is the one it is counted in', () => {
    const win = { width: 390, height: 844 };
    const scene = createBlockout(config, first);
    scene.setWindow(win);
    scene.setTime(0);
    const rest = scene.treeBox()!;
    scene.setFree({ ...freeArea(win.width, win.height), bottom: 800 / 844 }, -1e6);
    scene.setTime(0);
    const down = scene.treeBox()!;
    expect(down.bottom - down.top).toBeGreaterThan((rest.bottom - rest.top) * 1.1);
    expect(down.bottom).toBeLessThanOrEqual(800);
    expect((down.left + down.right) / 2).toBeCloseTo(195, 0);
    // In a frame of the film the picture is the film camera's.
    const timeline = buildTimeline(shots as unknown as ShotsFile, config);
    const film = createBlockout(config, first);
    film.setWindow({ width: 1920, height: 1080 });
    film.film = createFilmDriver(config, timeline);
    film.setTime(60 / config.film.fps);
    const frame = film.filmFrame!;
    const box = film.treeBox()!;
    const at = placeInFilmFrame(frame.camera, 1920 / 1080, [0, 0, 0])!;
    expect(at.x * 1920).toBeGreaterThanOrEqual(box.left);
    expect(at.x * 1920).toBeLessThanOrEqual(box.right);
    expect(at.y * 1080).toBeLessThanOrEqual(box.bottom + 1e-6);
    film.film = null;
    film.setTime(0);
    expect(film.treeBox()).not.toEqual(box);
  });
});
