import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { growTree, reachAt, SKIRT_DROP, type GrownTree } from '../src/world/tree/grow';
import { TREE_CLEARANCE } from '../src/world/rooms/plan';
import { GIFT_SIZES, baseEdge, baseProfile, packGifts, topperBox } from '../src/world/trim/standin';
import {
  FIRST_VIEW_ASPECT, FIRST_VIEW_EYE, FIRST_VIEW_FOCAL_MM, FIRST_VIEW_TREE_SHARE, FIRST_VIEW_TRUNK_AT, firstViewCamera, inFrame,
} from '../src/scenes/blockout';
import {
  EYE_ABOVE_MIDDLE, FLOOR_RADIUS, FRAME_MARGIN, FREE_TRUNK_AT, HERO_ASPECT, HERO_EYE, HERO_FOCAL_MM, HERO_RAISE_MOST, HERO_TOP_MARGIN, HERO_TREE_SHARE, HERO_TRUNK_AT, STAND_TREE_SHARE, TOPPER_HALF, TOPPER_ROOM, frameTree, heroRaise, heroShare, placeInFrame,
  type Framed,
} from '../src/scenes/framing';
import { freeArea, pickLayout, PANEL_MAX_SHARE, SHEET_MAX_SHARE } from '../src/ui/layout';

const config = raw as unknown as Config;
const cat = config.catalogue;
const screens = config.screens as unknown as Record<string, [number, number]>;
const trees: GrownTree[] = cat.species.flatMap((s) => cat.heightsFt.map((h) => growTree(s.id, h, config.seed)));
const label = (t: GrownTree, w: number, h: number): string => `${t.species} ${t.heightFt} ft in ${w} by ${h}`;
const EPS = 1e-9;

type P = [number, number, number];
/** The highest point of the tallest topper in its largest size. */
const topperTop = (t: GrownTree): number => Math.max(...cat.toppers.map((name) => topperBox(t, name, 'Large').top));
/** The tree as the frame must hold it: its outline all round at 41 heights, the top of its tallest topper and the foot of its trunk. */
function shape(t: GrownTree, round = 24): P[] {
  const pts: P[] = [[0, topperTop(t), 0], [0, t.height, 0], [0, 0, 0]];
  const lo = t.lowest - SKIRT_DROP;
  for (let i = 0; i <= 40; i++) {
    const y = lo + ((t.height - lo) * i) / 40;
    const r = reachAt(t, y);
    for (let a = 0; a < round; a++) pts.push([r * Math.cos((a / round) * 2 * Math.PI), y, r * Math.sin((a / round) * 2 * Math.PI)]);
  }
  return pts;
}
/** The floor round the trunk that the rooms keep clear for the base and the gifts, as 720 points of its edge. */
const floor: P[] = Array.from({ length: 720 }, (_, a) => [TREE_CLEARANCE * Math.cos((a / 720) * 2 * Math.PI), 0, TREE_CLEARANCE * Math.sin((a / 720) * 2 * Math.PI)]);
const shapes = new Map(trees.map((t) => [t, shape(t)]));
interface Extent { x0: number; x1: number; y0: number; y1: number }
/** The part of the frame some points take: the least and the most of x and y. */
function extentOf(pts: P[], t: GrownTree, w: number, h: number, free?: Parameters<typeof frameTree>[3]): Extent {
  const f = frameTree(w, h, t.height, free);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of pts) {
    const at = placeInFrame(f.camera, w / h, p);
    x0 = Math.min(x0, at.x); x1 = Math.max(x1, at.x); y0 = Math.min(y0, at.y); y1 = Math.max(y1, at.y);
  }
  return { x0, x1, y0, y1 };
}
/** The part of the frame a tree with its topper takes, alone (`tree`) and with the floor round it (the rest). */
function extent(t: GrownTree, w: number, h: number, free?: Parameters<typeof frameTree>[3]): Extent & { tree: Extent } {
  const tree = extentOf(shapes.get(t)!, t, w, h, free);
  const f = extentOf(floor, t, w, h, free);
  return { x0: Math.min(tree.x0, f.x0), x1: Math.max(tree.x1, f.x1), y0: Math.min(tree.y0, f.y0), y1: Math.max(tree.y1, f.y1), tree };
}
/**
 * How a frame holds the top of a tree: where the room kept for its topper begins (`zone`), where its tip stands, how
 * far that room reaches to each side, whether it passes between the pills there, and the air left above the tree
 * (0 where a limit above stops it): to the top of the frame and the pills' lower edge where the topper passes between
 * the pills, to the pills' lower edge where it does not.
 */
function above(f: Framed, w: number, h: number, t: GrownTree): { zone: number; tip: number; left: number; right: number; passes: boolean; air: number } {
  const at = (p: P): { x: number; y: number } => placeInFrame(f.camera, w / h, p);
  const zone = at([0, t.height + TOPPER_ROOM, 0]).y;
  const tip = at([0, t.height, 0]).y;
  const left = at([-TOPPER_HALF, t.height, 0]).x;
  const right = at([TOPPER_HALF, t.height, 0]).x;
  const b = f.free.between;
  const passes = !!b && left >= b[0] + FRAME_MARGIN - 1e-9 && right <= b[1] - FRAME_MARGIN + 1e-9;
  const air = passes ? Math.min(zone - FRAME_MARGIN, tip - f.free.top) : zone - (f.free.top + FRAME_MARGIN);
  return { zone, tip, left, right, passes, air };
}

describe('the part of the window left to the tree', () => {
  it('is what the mock leaves at the five screens', () => {
    const laptop = Math.min(1440 / 1194, 900 / 834);
    const upright = 834 / 760;
    const want: Record<string, [number, number, number, number]> = {
      desktop: [(38.5 * 16) / 1920, 0, 1, 1],
      laptop: [(28.5 * 16 * laptop) / 1440, 0, 1, 1],
      tabletLandscape: [(28.5 * 16) / 1194, 0, 1, 1],
      tabletPortrait: [0, (3.5 * 16 * upright) / 1194, 1, 1 - (28 * 16 * upright) / 1194],
      phone: [0, (3.5 * 16) / 844, 1, 1 - (25.5 * 16) / 844],
    };
    // Between the pills of a sheet layout: 0.75 rem of gap and 5.25 rem of pill at the left, 0.75 and 9.5 at the right.
    const between: Record<string, [number, number]> = {
      tabletPortrait: [(6 * 16 * upright) / 834, 1 - (10.25 * 16 * upright) / 834],
      phone: [(6 * 16) / 390, 1 - (10.25 * 16) / 390],
    };
    for (const [name, [l, t, r, b]] of Object.entries(want)) {
      const [w, h] = screens[name]!;
      const f = freeArea(w, h);
      expect(f.left, name).toBeCloseTo(l, 12);
      expect(f.top, name).toBeCloseTo(t, 12);
      expect(f.right, name).toBeCloseTo(r, 12);
      expect(f.bottom, name).toBeCloseTo(b, 12);
      if (between[name]) {
        expect(f.between![0], name).toBeCloseTo(between[name]![0], 12);
        expect(f.between![1], name).toBeCloseTo(between[name]![1], 12);
      } else expect(f.between, name).toBeUndefined();
    }
  });

  it('always leaves the tree room, in a window of any size', () => {
    for (let w = 200; w <= 4000; w += 190) {
      for (let h = 200; h <= 2400; h += 170) {
        const f = freeArea(w, h);
        const name = `${w} by ${h}`;
        expect(f.right - f.left, name).toBeGreaterThanOrEqual(1 - PANEL_MAX_SHARE - EPS);
        expect(f.bottom - f.top, name).toBeGreaterThanOrEqual((1 - SHEET_MAX_SHARE) / 2 - EPS);
        expect(f.left, name).toBeGreaterThanOrEqual(0);
        expect(f.top, name).toBeGreaterThanOrEqual(0);
        if (pickLayout(w, h).layout === 'sheet') expect([f.left, f.right], name).toEqual([0, 1]);
        else expect([f.top, f.right, f.bottom], name).toEqual([0, 1, 1]);
      }
    }
  });
});

describe('the framing rule', () => {
  it('is the first view, number for number, on the desktop screen', () => {
    expect([HERO_FOCAL_MM, HERO_ASPECT, HERO_TREE_SHARE, HERO_TRUNK_AT, HERO_EYE]).toEqual([
      FIRST_VIEW_FOCAL_MM, FIRST_VIEW_ASPECT, FIRST_VIEW_TREE_SHARE, FIRST_VIEW_TRUNK_AT, FIRST_VIEW_EYE,
    ]);
    // One eye for every tree, S1e's own (ruled off the two stills of the room on the plan).
    expect(HERO_EYE).toBe(1.03);
    const [w, h] = screens.desktop!;
    for (const t of trees) {
      const f = frameTree(w, h, t.height);
      expect(f.layout).toBe('wide');
      // Brief 8, ruling 1: the hero frame is taken in the free area. The camera keeps the hero's height, distance and
      // lens; it stands to the side so that the trunk is at the middle of the free area and not at HERO_TRUNK_AT of the
      // window (the step to the side goes with the trunk's distance from the middle of the frame).
      // The lead's ruling of 10:46 AM MT, Dec 14: the tree's named height takes HERO_TREE_SHARE of the frame where its
      // topper and the floor round it both fit, and less where they do not (heroShare); the picture stays where the
      // level lens puts it unless an end would be cut (heroRaise). With no dressing handed in, the tallest topper's
      // room and the floor the rooms keep clear are held: the 7.5 ft tree then stands at 0.751 and is lowered until
      // that room keeps HERO_TOP_MARGIN, the 6 ft tree at 0.698 and is raised until that floor keeps FRAME_MARGIN.
      const hero = firstViewCamera(t.height);
      const free = freeArea(w, h);
      const by = (free.left + (free.right - free.left) * FREE_TRUNK_AT - 0.5) / (HERO_TRUNK_AT - 0.5);
      const half = Math.tan((hero.fov * Math.PI) / 360);
      const share = heroShare(t.height);
      expect(share, label(t, w, h)).toBeLessThan(HERO_TREE_SHARE);
      expect(share, label(t, w, h)).toBeCloseTo(t.heightFt === 6 ? 0.698 : 0.751, 3);
      const back = t.height / share / (2 * half);
      expect(hero.position[2], label(t, w, h)).toBeCloseTo(back, 9);
      // Where the room's top and the floor's near edge stand before the move, and after it.
      const top = 0.5 - (share * (t.height + TOPPER_ROOM - HERO_EYE)) / t.height;
      const floor = 0.5 + (share * HERO_EYE) / t.height / (1 - FLOOR_RADIUS / back);
      const raise = heroRaise(t.height, back);
      expect(raise, label(t, w, h)).toBeCloseTo(Math.min(top - HERO_TOP_MARGIN, HERO_RAISE_MOST, Math.max(0, floor - (1 - FRAME_MARGIN))), 12);
      expect(raise > 0, label(t, w, h)).toBe(t.heightFt === 6);
      expect(raise, label(t, w, h)).not.toBe(0);
      expect(Math.abs(raise), label(t, w, h)).toBeLessThanOrEqual(HERO_RAISE_MOST);
      expect(top - raise, label(t, w, h)).toBeGreaterThanOrEqual(HERO_TOP_MARGIN - 1e-9);
      expect(floor - raise, label(t, w, h)).toBeLessThanOrEqual(1 - FRAME_MARGIN + 1e-6);
      expect(f.camera.position[0], label(t, w, h)).toBeCloseTo(hero.position[0] * by, 9);
      expect(f.camera.target[0], label(t, w, h)).toBeCloseTo(hero.target[0] * by, 9);
      expect(f.camera.shift[0], label(t, w, h)).toBe(0);
      expect(f.camera.shift[1], label(t, w, h)).toBeCloseTo(-raise, 9);
      expect({ ...f.camera, position: [0, ...f.camera.position.slice(1)], target: [0, ...f.camera.target.slice(1)], shift: [0, 0] }, label(t, w, h)).toEqual({
        ...hero, position: [0, ...hero.position.slice(1)], target: [0, ...hero.target.slice(1)], shift: [0, 0],
      });
    }
  });

  it('keeps room for every topper and the floor the rooms keep clear', () => {
    expect(FLOOR_RADIUS).toBe(TREE_CLEARANCE);
    for (const t of trees) {
      expect(topperTop(t), `${t.species} ${t.heightFt} ft`).toBeLessThanOrEqual(t.height + TOPPER_ROOM);
      expect(t.reach, `${t.species} ${t.heightFt} ft`).toBeLessThan(FLOOR_RADIUS);
      // The widest topper in its largest size, as it stands at turn 0, keeps inside the room kept at each side of the leader.
      expect(Math.max(...cat.toppers.map((name) => topperBox(t, name, 'Large').width)) / 2, `${t.species} ${t.heightFt} ft`).toBeLessThanOrEqual(TOPPER_HALF + EPS);
    }
  });

  it('shows the floor as far as any base and any gift can reach, and not much farther', () => {
    let farthest = 0;
    for (const t of trees) {
      for (const base of cat.bases) {
        const edge = baseEdge(baseProfile(base, t));
        farthest = Math.max(farthest, edge);
        // A gift reaches no farther than its middle plus half its diagonal, at any turn.
        for (let seed = 1; seed <= 60; seed++) {
          for (const g of packGifts(t, edge, GIFT_SIZES, seed)) farthest = Math.max(farthest, Math.hypot(g.x, g.z) + Math.hypot(g.width, g.depth) / 2);
        }
      }
    }
    expect(farthest).toBeLessThanOrEqual(FLOOR_RADIUS);
    expect(farthest).toBeGreaterThan(FLOOR_RADIUS - 0.15);
  });

  it('places a point as the scene camera does, and a shift moves the whole picture', () => {
    for (const t of trees.slice(0, 2)) {
      for (const [w, h] of [[1920, 1080], [1440, 900], [1194, 834]] as const) {
        const f = frameTree(w, h, t.height);
        for (const p of [[0, 0, 0], [0.7, 1.2, 0.4], [-0.9, 2.4, -0.8], [0.2, 0.1, 0.95]] as P[]) {
          const mine = placeInFrame(f.camera, w / h, p);
          const theirs = inFrame(f.camera, w / h, p);
          // The scene camera's own place of a point knows no shift (brief 8: the panel layouts carry the raise as one).
          expect(mine.x - f.camera.shift[0], label(t, w, h)).toBeCloseTo(theirs.x, 9);
          expect(mine.y - f.camera.shift[1], label(t, w, h)).toBeCloseTo(theirs.y, 9);
          const moved = placeInFrame({ ...f.camera, shift: [f.camera.shift[0] + 0.1, f.camera.shift[1] - 0.2] }, w / h, p);
          expect(moved.x - mine.x).toBeCloseTo(0.1, 12);
          expect(moved.y - mine.y).toBeCloseTo(-0.2, 12);
        }
      }
    }
  });

  it('holds the hero wide on wide screens: the tree 62 to 78 percent of the height, the trunk at 55 to 68 percent of the width', () => {
    const wide: [number, number][] = [[1920, 1080], [2560, 1440], [3840, 2160], [2560, 1080], [3440, 1440], [1728, 1117], [1600, 900], [1680, 1050], [1920, 1200], [1620, 1080]];
    // And every wide window of a sweep, down to the squarest shape the wide layout takes.
    for (const shapeOf of [1.2, 1.22, 1.25, 1.3, 1.35, 1.4, 1.5, 1.6, 16 / 9, 2, 2.4, 3, 3.6]) {
      for (let w = 1600; w <= 5200; w += 150) if (pickLayout(w, Math.floor(w / shapeOf)).layout === 'wide') wide.push([w, Math.floor(w / shapeOf)]);
    }
    expect(wide.length).toBeGreaterThan(200);
    for (const [w, h] of wide) {
      expect(pickLayout(w, h).layout, `${w} by ${h}`).toBe('wide');
      for (const t of trees) {
        const f = frameTree(w, h, t.height);
        const tip = placeInFrame(f.camera, w / h, [0, t.height, 0]);
        const foot = placeInFrame(f.camera, w / h, [0, 0, 0]);
        expect(foot.y - tip.y, label(t, w, h)).toBeGreaterThanOrEqual(0.62);
        expect(foot.y - tip.y, label(t, w, h)).toBeLessThanOrEqual(0.78);
        expect(tip.x, label(t, w, h)).toBeGreaterThanOrEqual(0.55);
        expect(tip.x, label(t, w, h)).toBeLessThanOrEqual(0.68);
        expect(tip.x).toBeCloseTo(foot.x, 12);
      }
    }
  });

  it('keeps the tree, its topper and the floor round it right of the panel and inside the frame, in any landscape window', () => {
    const windows: [number, number][] = [screens.desktop!, screens.laptop!, screens.tabletLandscape!];
    for (const shapeOf of [1.2, 1.25, 1.333, 1.5, 1.6, 16 / 9, 2, 2.4]) for (let w = 420; w <= 3900; w += 290) windows.push([w, Math.round(w / shapeOf)]);
    let n = 0;
    for (const [w, h] of windows) {
      if (pickLayout(w, h).layout === 'sheet') continue;
      n++;
      const free = freeArea(w, h);
      for (const t of trees) {
        const e = extent(t, w, h);
        expect(e.x0, label(t, w, h)).toBeGreaterThanOrEqual(free.left + FRAME_MARGIN - 1e-6);
        expect(e.x1, label(t, w, h)).toBeLessThanOrEqual(1 - FRAME_MARGIN + 1e-6);
        // From top to bottom the tree itself is held: its topper under the top edge, the foot of its trunk above the lower one.
        // The floor in front of the trunk is not: in the first view of a 6 ft tree the nearest of it lies under the lower edge.
        expect(e.tree.y0, label(t, w, h)).toBeGreaterThan(0.03);
        expect(e.tree.y1, label(t, w, h)).toBeLessThan(0.93);
        // The trunk never stands left of the middle of the free area (brief 8, ruling 1; it was the hero's place in the
        // window), and the camera never comes nearer than the hero's.
        const f = frameTree(w, h, t.height);
        expect(placeInFrame(f.camera, w / h, [0, 0, 0]).x, label(t, w, h)).toBeGreaterThanOrEqual(free.left + (free.right - free.left) * FREE_TRUNK_AT - EPS);
        expect(f.camera.position[2], label(t, w, h)).toBeGreaterThanOrEqual(firstViewCamera(t.height).position[2] - EPS);
        // The picture is moved up or down, and by the rule's sum (heroRaise): the top of the topper's room, placed
        // without the shift, never comes nearer the top edge than HERO_TOP_MARGIN, and never more than HERO_RAISE_MOST
        // is taken upward.
        const roomTop = placeInFrame({ ...f.camera, shift: [0, 0] }, w / h, [0, t.height + TOPPER_ROOM, 0]).y;
        expect(f.camera.shift[0]).toBe(0);
        expect(f.camera.shift[1], label(t, w, h)).toBeCloseTo(-heroRaise(t.height, f.camera.position[2]), 9);
        expect(-f.camera.shift[1], label(t, w, h)).toBeLessThanOrEqual(Math.min(HERO_RAISE_MOST, roomTop - HERO_TOP_MARGIN) + 1e-9);
      }
    }
    expect(n).toBeGreaterThan(80);
  });

  it('shows the whole tree from topper to base above the sheet and clear of the pills, in any upright window', () => {
    const windows: [number, number][] = [screens.tabletPortrait!, screens.phone!];
    for (const shapeOf of [0.45, 0.5, 0.5625, 0.62, 0.75, 1, 1.19]) for (let w = 320; w <= 1300; w += 140) windows.push([w, Math.round(w / shapeOf)]);
    // And windows so narrow that the pills leave no way through at the trunk's place: there the topper stays under them.
    windows.push([240, 520], [256, 480], [220, 300]);
    let n = 0;
    let rose = 0;
    let stayed = 0;
    for (const [w, h] of windows) {
      if (pickLayout(w, h).layout !== 'sheet') continue;
      n++;
      const free = freeArea(w, h);
      for (const t of trees) {
        const e = extent(t, w, h);
        const f = frameTree(w, h, t.height);
        const a = above(f, w, h, t);
        // Nothing stands under the sheet, past the sides or over the top of the frame.
        expect(e.y0, label(t, w, h)).toBeGreaterThanOrEqual(FRAME_MARGIN - 1e-6);
        expect(e.y1, label(t, w, h)).toBeLessThanOrEqual(free.bottom - FRAME_MARGIN + 1e-6);
        expect(e.x0, label(t, w, h)).toBeGreaterThanOrEqual(FRAME_MARGIN - 1e-6);
        expect(e.x1, label(t, w, h)).toBeLessThanOrEqual(1 - FRAME_MARGIN + 1e-6);
        // Nothing stands under a pill. The tree itself stays under their lower edge; only the room kept for a topper
        // rises above it, and only where the widest topper passes between the pills with the margin at each side.
        expect(a.air, label(t, w, h)).toBeGreaterThanOrEqual(-1e-6);
        expect(a.tip, label(t, w, h)).toBeGreaterThanOrEqual(free.top - 1e-6);
        if (a.zone < free.top + FRAME_MARGIN - 1e-6) expect(a.passes, label(t, w, h)).toBe(true);
        for (const p of shapes.get(t)!) {
          const at = placeInFrame(f.camera, w / h, p);
          if (at.y >= free.top - 1e-6) continue;
          expect(at.x, label(t, w, h)).toBeGreaterThanOrEqual(free.between![0] + FRAME_MARGIN - 1e-6);
          expect(at.x, label(t, w, h)).toBeLessThanOrEqual(free.between![1] - FRAME_MARGIN + 1e-6);
        }
        if (a.passes) rose++;
        else stayed++;
        // As large as the free part lets it be: stopped above and below, or at both sides, or by the pills at the topper's side.
        const tight = (Math.abs(a.air) < 1e-6 && Math.abs(e.y1 - (free.bottom - FRAME_MARGIN)) < 1e-6)
          || (Math.abs(e.x0 - FRAME_MARGIN) < 1e-4 && Math.abs(e.x1 - (1 - FRAME_MARGIN)) < 1e-4)
          || (a.passes && (Math.abs(a.left - (free.between![0] + FRAME_MARGIN)) < 1e-6 || Math.abs(a.right - (free.between![1] - FRAME_MARGIN)) < 1e-6));
        expect(tight, label(t, w, h)).toBe(true);
        // The trunk stands in the middle, upright.
        expect(placeInFrame(f.camera, w / h, [0, 0, 0]).x).toBeCloseTo(0.5, 12);
        expect(placeInFrame(f.camera, w / h, [0, t.height, 0]).x).toBeCloseTo(0.5, 12);
      }
    }
    expect(n).toBeGreaterThan(40);
    expect(rose).toBeGreaterThan(400);
    expect(stayed).toBeGreaterThanOrEqual(24);
  });

  it('lets the topper rise between the pills on the phone and the upright tablet, with the tree larger for it', () => {
    for (const name of ['tabletPortrait', 'phone']) {
      const [w, h] = screens[name]!;
      const free = freeArea(w, h);
      for (const t of trees) {
        const f = frameTree(w, h, t.height);
        const a = above(f, w, h, t);
        const foot = placeInFrame(f.camera, w / h, [0, 0, 0]).y;
        expect(a.passes, label(t, w, h)).toBe(true);
        // The room kept for a topper begins above the pills' lower edge, and the tip of the tree stands under it.
        expect(a.zone, label(t, w, h)).toBeLessThan(free.top);
        expect(a.tip, label(t, w, h)).toBeGreaterThan(free.top);
        // Larger than with the topper's room held under the pills (the same window, with no gap between the pills handed in).
        const under = frameTree(w, h, t.height, { left: free.left, top: free.top, right: free.right, bottom: free.bottom });
        const share = foot - a.tip;
        const before = placeInFrame(under.camera, w / h, [0, 0, 0]).y - placeInFrame(under.camera, w / h, [0, t.height, 0]).y;
        expect(share, label(t, w, h)).toBeGreaterThan(before * 1.1);
        // Measured: 0.335 and 0.365 of the height on the phone (6 ft and 7.5 ft), 0.392 and 0.420 on the upright tablet.
        expect(share, label(t, w, h)).toBeGreaterThan(name === 'phone' ? 0.33 : 0.39);
      }
    }
  });

  it('sees the tree from the same place on every screen: level, square to the back wall, at the hero\'s height', () => {
    for (const [w, h] of Object.values(screens).filter((s) => Array.isArray(s)) as [number, number][]) {
      for (const t of trees) {
        const c = frameTree(w, h, t.height).camera;
        const hero = firstViewCamera(t.height);
        // In landscape the hero's height, the one eye; above a sheet the sheet's own, 0.107 m over the tree's middle.
        expect(c.position[1], label(t, w, h)).toBe(pickLayout(w, h).layout === 'sheet' ? t.height / 2 + EYE_ABOVE_MIDDLE : hero.position[1]);
        expect(c.target[1], label(t, w, h)).toBe(c.position[1]);
        expect(c.target[0], label(t, w, h)).toBe(c.position[0]);
        expect(c.target[2]).toBe(0);
        expect(c.focus).toBe(c.position[2]);
        if (pickLayout(w, h).layout === 'sheet') {
          // A sheet's view stands at its own distance, the hero's as it was before the hero's share was raised.
          expect(c.position[2], label(t, w, h)).toBe(t.height / STAND_TREE_SHARE / (2 * Math.tan((hero.fov * Math.PI) / 360)));
          expect(STAND_TREE_SHARE).toBe(0.7);
          expect(c.position[0]).toBe(0);
          // The lens above a sheet at rest is wider than the hero's and stays under a right angle from top to bottom.
          expect(c.fov, label(t, w, h)).toBeGreaterThan(hero.fov);
          expect(c.fov, label(t, w, h)).toBeLessThan(90);
          expect(c.shift[1], label(t, w, h)).toBeLessThan(0);
        }
      }
    }
  });

  it('makes the tree larger when the sheet is dragged down', () => {
    let sidesStop = 0;
    let clearlyStopped = 0;
    for (const name of ['tabletPortrait', 'phone']) {
      const [w, h] = screens[name]!;
      const rest = freeArea(w, h);
      const down = { ...rest, bottom: 0.92 };
      for (const t of trees) {
        const a = extent(t, w, h);
        const b = extent(t, w, h, down);
        // The least is a 6 ft tree on the phone, where the floor round the tree reaches the sides at 1.16 times the size at rest.
        expect(b.y1 - b.y0, label(t, w, h)).toBeGreaterThan((a.y1 - a.y0) * 1.15);
        expect(b.y1, label(t, w, h)).toBeLessThanOrEqual(down.bottom - FRAME_MARGIN + 1e-6);
        expect(b.y0, label(t, w, h)).toBeGreaterThanOrEqual(FRAME_MARGIN - 1e-6);
        expect(b.x0, label(t, w, h)).toBeGreaterThanOrEqual(FRAME_MARGIN - 1e-6);
        expect(b.x1, label(t, w, h)).toBeLessThanOrEqual(1 - FRAME_MARGIN + 1e-6);
        // Where the sides are what stops it, the tree stands in the middle of the free part, as much air above as below.
        if (Math.abs(b.x0 - FRAME_MARGIN) < 1e-4) {
          sidesStop++;
          const air = above(frameTree(w, h, t.height, down), w, h, t).air;
          expect(air, label(t, w, h)).toBeGreaterThan(0);
          expect(air, label(t, w, h)).toBeCloseTo(down.bottom - FRAME_MARGIN - b.y1, 6);
          if (air > 0.01) clearlyStopped++;
        }
      }
    }
    expect(sidesStop).toBeGreaterThanOrEqual(8);
    expect(clearlyStopped).toBeGreaterThanOrEqual(8);
  });

  it('frames the tree in the part of the window it is handed, wherever that lies', () => {
    const [w, h] = screens.phone!;
    const part = { left: 0.2, top: 0.1, right: 1, bottom: 0.75 };
    for (const t of trees) {
      const f = frameTree(w, h, t.height, part);
      expect(f.free).toEqual(part);
      expect(placeInFrame(f.camera, w / h, [0, 0, 0]).x, label(t, w, h)).toBeCloseTo(0.6, 12);
      const e = extent(t, w, h, part);
      expect(e.x0, label(t, w, h)).toBeGreaterThanOrEqual(part.left + FRAME_MARGIN - 1e-6);
      expect(e.x1, label(t, w, h)).toBeLessThanOrEqual(part.right - FRAME_MARGIN + 1e-6);
      expect(e.y0, label(t, w, h)).toBeGreaterThanOrEqual(part.top + FRAME_MARGIN - 1e-6);
      expect(e.y1, label(t, w, h)).toBeLessThanOrEqual(part.bottom - FRAME_MARGIN + 1e-6);
    }
  });
});
