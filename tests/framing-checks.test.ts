import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { reachAt } from '../src/world/tree/grow';
import { baseEdge, baseProfile, topperBox } from '../src/world/trim/standin';
import { freeArea, pickLayout } from '../src/ui/layout';
import { FREE_TRUNK_AT, HERO_TREE_SHARE, frameTree, heroShare, type Framed } from '../src/scenes/framing';
import { HERO_SHARE, HERO_TRUNK, MACRO_EDGE, dressedShape, framingChecks, framingVerdict, type Framer, type FramingLine } from '../src/scenes/framingChecks';
import { treeOf } from '../src/scenes/trees';

const kit = import.meta.glob('../kit/02-SUBJECT.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const subject = Object.values(kit)[0] ?? '';

const config = raw as unknown as Config;
const cat = config.catalogue;
const byName = (lines: FramingLine[]): Record<string, FramingLine> => Object.fromEntries(lines.map((l) => [l.name, l]));
/** The framing rule with its camera moved: nearer or farther by a factor, sideways by a factor, the picture shifted. */
const moved = (change: (f: Framed, w: number, h: number) => Framed): Framer => (w, h, t) => change(frameTree(w, h, t), w, h);
const farther = (by: number): Framer => moved((f) => ({ ...f, camera: { ...f.camera, position: [f.camera.position[0], f.camera.position[1], f.camera.position[2] * by] } }));
const sideways = (by: number): Framer => moved((f) => ({ ...f, camera: { ...f.camera, position: [f.camera.position[0] * by, f.camera.position[1], f.camera.position[2]] } }));
const shifted = (dx: number, dy: number): Framer => moved((f) => ({ ...f, camera: { ...f.camera, shift: [f.camera.shift[0] + dx, f.camera.shift[1] + dy] } }));

/** Where the trunk stands on the desktop screen, the one wide screen of the config: the middle of its free area (brief 8, ruling 1). */
const WIDE_TRUNK_AT = ((): number => {
  const free = freeArea(1920, 1080);
  return free.left + (free.right - free.left) * FREE_TRUNK_AT;
})();

describe('the framing checks', () => {
  const lines = framingChecks(config);
  const now = byName(lines);

  it('holds the numbers the kit states, read from the kit itself', () => {
    const share = /fills (\d+) to (\d+) percent of the frame height/.exec(subject);
    const trunk = /between (\d+) and (\d+) percent of the frame width/.exec(subject);
    const macro = /at least (\d+) percent of the frame width from every edge/.exec(subject);
    expect(share, 'the hero wide line of kit/02-SUBJECT.md, Framing checks').not.toBeNull();
    expect(trunk).not.toBeNull();
    expect(macro).not.toBeNull();
    expect([...HERO_SHARE]).toEqual([Number(share![1]) / 100, Number(share![2]) / 100]);
    expect([...HERO_TRUNK]).toEqual([Number(trunk![1]) / 100, Number(trunk![2]) / 100]);
    expect(MACRO_EDGE).toBe(Number(macro![1]) / 100);
    // The kit names five checks; the second covers two subjects (the film's interface shots and the wide layout), so six lines.
    expect(subject.split('## Framing checks')[1]!.split('\n## ')[0]!.split('\n').filter((l) => l.startsWith('- ')).length).toBe(5);
  });

  it('gives six lines in the kit\'s order: three measured and inside their limits, three that wait for the film', () => {
    expect(lines.map((l) => l.name)).toEqual(['hero wide', 'panel', 'sheet', 'interface shots', 'macro shots', 'card']);
    expect(lines.map((l) => l.ok)).toEqual([true, true, true, null, null, null]);
    for (const l of lines.slice(3)) expect(l.detail.startsWith('not measured yet: ')).toBe(true);
    expect(now['card']!.detail).toContain(config.card.crops.join(' and '));
    for (const l of lines) expect(l.detail).not.toMatch(/—|!|NaN|Infinity|undefined/);
  });

  it('measures every screen of the config in the check its layout belongs to, and every tree of the catalogue', () => {
    const screens = Object.entries(config.screens as unknown as Record<string, unknown>).filter(([, v]) => Array.isArray(v)) as [string, [number, number]][];
    expect(screens.length).toBe(5);
    for (const [name, [w, h]] of screens) {
      const layout = pickLayout(w, h).layout;
      const said = `${name} ${w} by ${h}`;
      expect(now['hero wide']!.detail.includes(said), said).toBe(layout === 'wide');
      expect(now['panel']!.detail.includes(said), said).toBe(layout !== 'sheet');
      expect(now['sheet']!.detail.includes(said), said).toBe(layout === 'sheet');
    }
    expect(now['hero wide']!.detail).toContain(`${cat.species.length * cat.heightsFt.length} trees`);
    // What the hero wide reads is what the framing rule aims for: with no dressing handed in, the share at which the
    // tallest topper's room and the floor round the tree both fit (heroShare), which is under HERO_TREE_SHARE for
    // both heights (69.8 and 75.1 percent).
    const shares = cat.heightsFt.map((ft) => heroShare(treeOf(cat.species[0]!.id, ft, config.seed).height));
    expect(Math.max(...shares)).toBeLessThan(HERO_TREE_SHARE);
    expect(now['hero wide']!.detail).toContain(`fills ${(Math.min(...shares) * 100).toFixed(1)} to ${(Math.max(...shares) * 100).toFixed(1)} percent of the height`);
    expect(now['hero wide']!.detail).toContain('fills 69.8 to 75.1 percent of the height');
    // Brief 8, ruling 1: the trunk's mark is the middle of the free area of the one wide screen (desktop), not HERO_TRUNK_AT of the window.
    expect(now['hero wide']!.detail).toContain(`stands at ${(WIDE_TRUNK_AT * 100).toFixed(1)} to ${(WIDE_TRUNK_AT * 100).toFixed(1)} percent of the width`);
    // The panel's edge and the sheet's edge are the layout rule's.
    for (const [name, [w, h]] of screens) {
      const free = freeArea(w, h);
      if (pickLayout(w, h).layout === 'sheet') expect(now['sheet']!.detail).toContain(`${name} ${w} by ${h}: the sheet begins at ${(free.bottom * 100).toFixed(1)} percent`);
      else expect(now['panel']!.detail).toContain(`${name} ${w} by ${h}: the panel ends at ${(free.left * 100).toFixed(1)} percent`);
    }
  });

  it('measures a tree as dressed: the tallest topper in its largest size, the widest topper, the widest base, all round', () => {
    for (const s of cat.species) for (const ft of cat.heightsFt) {
      const t = treeOf(s.id, ft, config.seed);
      const pts = dressedShape(t, cat.toppers, cat.topperSizes, cat.bases);
      const top = Math.max(...cat.toppers.flatMap((name) => cat.topperSizes.map((size) => topperBox(t, name, size).top)));
      const half = Math.max(...cat.toppers.flatMap((name) => cat.topperSizes.map((size) => Math.max(topperBox(t, name, size).width, topperBox(t, name, size).depth) / 2)));
      const edge = Math.max(...cat.bases.map((b) => baseEdge(baseProfile(b, t))));
      expect(top).toBeGreaterThan(t.height);
      expect(Math.max(...pts.map((p) => p[1]))).toBeCloseTo(top, 12);
      expect(Math.min(...pts.map((p) => p[1]))).toBe(0);
      const far = (y: number): number => Math.max(...pts.filter((p) => Math.abs(p[1] - y) < 1e-12).map((p) => Math.hypot(p[0], p[2])));
      expect(far(top)).toBeCloseTo(half, 9);
      expect(far(0)).toBeCloseTo(edge, 9);
      expect(edge).toBeGreaterThan(0.3);
      // The outline: the widest ring of the shape is the tree's widest reach, to all sides alike.
      const widest = Math.max(...Array.from({ length: 41 }, (_, i) => reachAt(t, t.lowest + ((t.height - t.lowest) * i) / 40)));
      const reach = Math.max(...pts.filter((p) => p[1] > 0 && p[1] < t.height).map((p) => Math.hypot(p[0], p[2])));
      expect(reach).toBeGreaterThan(0.2);
      expect(reach).toBeGreaterThanOrEqual(widest * 0.9);
      for (const sign of [-1, 1]) {
        expect(Math.max(...pts.map((p) => sign * p[0]))).toBeGreaterThanOrEqual(reach * 0.99);
        expect(Math.max(...pts.map((p) => sign * p[2]))).toBeGreaterThanOrEqual(reach * 0.99);
      }
      // No topper and no base: only the tree, its tip and its foot.
      const bare = dressedShape(t, [], [], []);
      expect(Math.max(...bare.map((p) => p[1]))).toBe(t.height);
    }
  });

  it('fails the hero wide for a tree too small or too large, at the kit\'s limits and not before', () => {
    // Every tree at one share: each frame's camera farther or nearer by its own tree's share over the share asked.
    const at = (share: number): FramingLine[] => framingChecks(config, (w, h, t) => farther(heroShare(t) / share)(w, h, t));
    for (const inside of [0.62, 0.7, 0.78]) expect(byName(at(inside))['hero wide']!.ok, `${inside}`).toBe(true);
    for (const outside of [0.5, 0.619, 0.781, 0.9]) {
      const l = byName(at(outside))['hero wide']!;
      expect(l.ok, `${outside}`).toBe(false);
      expect(l.detail).toContain(`fills ${(outside * 100).toFixed(1)} to ${(outside * 100).toFixed(1)} percent of the height`);
    }
  });

  it('fails the hero wide for a trunk off its mark, at the kit\'s limits and not before', () => {
    // The trunk's distance from the middle of the frame goes with the camera's distance to the side.
    const at = (x: number): FramingLine[] => framingChecks(config, sideways((x - 0.5) / (WIDE_TRUNK_AT - 0.5)));
    for (const inside of [0.55, 0.6, 0.68]) expect(byName(at(inside))['hero wide']!.ok, `${inside}`).toBe(true);
    for (const outside of [0.5, 0.549, 0.681, 0.75]) {
      const l = byName(at(outside))['hero wide']!;
      expect(l.ok, `${outside}`).toBe(false);
      expect(l.detail).toContain(`stands at ${(outside * 100).toFixed(1)} to ${(outside * 100).toFixed(1)} percent of the width`);
    }
  });

  it('fails the panel check for a tree under the panel, and the hero wide with it', () => {
    // The camera moved to the other side of the trunk: the tree stands left of the middle, under the panel.
    const under = byName(framingChecks(config, sideways(-1.5)));
    expect(under['panel']!.ok).toBe(false);
    expect(under['hero wide']!.ok).toBe(false);
    // A sheet has no panel and its camera stands before the trunk, so the same move changes nothing there.
    expect(under['sheet']!.ok).toBe(true);
    // A camera that comes nearer along its own line of sight keeps the trunk on its mark and makes the tree larger,
    // until its boughs reach under the panel.
    const nearer = (by: number): Framer => moved((f) => ({ ...f, camera: { ...f.camera, position: [f.camera.position[0] * by, f.camera.position[1], f.camera.position[2] * by] } }));
    expect(byName(framingChecks(config, nearer(0.4)))['panel']!.ok).toBe(false);
    expect(byName(framingChecks(config, nearer(0.4)))['panel']!.detail).toMatch(/desktop 1920 by 1080: the panel ends at 32\.1 percent of the width and the nearest of any tree stands at (2|3)\d\.\d/);
    expect(byName(framingChecks(config, nearer(0.95)))['panel']!.ok).toBe(true);
  });

  it('fails the sheet check for a tree under the sheet, over the top, past a side or under a pill', () => {
    const cases: [string, Framer][] = [
      ['the base under the sheet', shifted(0, 0.1)],
      ['the topper over the top of the frame', shifted(0, -0.1)],
      ['the tree past the right side', shifted(0.35, 0)],
      ['the tree past the left side', shifted(-0.35, 0)],
      ['the topper under a pill', shifted(0.2, 0)],
      ['a tree too near', farther(0.5)],
    ];
    // A small tree past the right side alone: above the sheet, under the top, and nothing of it under a pill.
    const small: Framer = moved((f) => ({ ...f, camera: { ...f.camera, position: [f.camera.position[0], f.camera.position[1], f.camera.position[2] * 2], shift: [f.camera.shift[0] + 0.45, f.camera.shift[1]] } }));
    const side = byName(framingChecks(config, small))['sheet']!;
    expect(side.ok).toBe(false);
    expect(side.detail.match(/, 0 points under a pill/g)!.length).toBe(2);
    const sides = [...side.detail.matchAll(/the sheet begins at ([\d.]+) percent of the height; the highest of any topper stands at (-?[\d.]+), the lowest of any base at (-?[\d.]+), the sides at (-?[\d.]+) and (-?[\d.]+) percent/g)];
    expect(sides.length).toBe(2);
    for (const m of sides) {
      expect(Number(m[2])).toBeGreaterThan(0);
      expect(Number(m[3])).toBeLessThan(Number(m[1]));
      expect(Number(m[4])).toBeGreaterThan(0);
      expect(Number(m[5])).toBeGreaterThan(100);
    }
    for (const [what, framer] of cases) {
      const l = byName(framingChecks(config, framer));
      expect(l['sheet']!.ok, what).toBe(false);
    }
    // A topper a little over the top of the frame alone: nothing under the sheet, past a side or under a pill.
    const over = byName(framingChecks(config, shifted(0, -0.02)))['sheet']!;
    expect(over.ok).toBe(false);
    expect(over.detail.match(/, 0 points under a pill/g)!.length).toBe(2);
    const tops = [...over.detail.matchAll(/the sheet begins at ([\d.]+) percent of the height; the highest of any topper stands at (-?[\d.]+), the lowest of any base at (-?[\d.]+), the sides at (-?[\d.]+) and (-?[\d.]+) percent/g)];
    expect(tops.length).toBe(2);
    for (const m of tops) {
      expect(Number(m[2])).toBeLessThan(0);
      expect(Number(m[3])).toBeLessThan(Number(m[1]));
      expect(Number(m[4])).toBeGreaterThan(0);
      expect(Number(m[5])).toBeLessThan(100);
    }
    // The picture shifted on the sheet screens alone leaves the other two checks as they were.
    const onlySheet: Framer = (w, h, t) => (pickLayout(w, h).layout === 'sheet' ? shifted(0, 0.1)(w, h, t) : frameTree(w, h, t));
    const l = byName(framingChecks(config, onlySheet));
    expect([l['hero wide']!.ok, l['panel']!.ok, l['sheet']!.ok]).toEqual([true, true, false]);
    // A topper under a pill is counted, not only seen at the sides.
    const pills = (detail: string): number[] => [...detail.matchAll(/, (\d+) points under a pill/g)].map((m) => Number(m[1]));
    for (const dx of [0.2, -0.2]) {
      const counted = pills(byName(framingChecks(config, shifted(dx, 0)))['sheet']!.detail);
      expect(counted.length).toBe(2);
      expect(Math.max(...counted), `${dx}`).toBeGreaterThan(0);
    }
    expect(now['sheet']!.detail.match(/ 0 points under a pill/g)!.length).toBe(2);
  });

  it('never reports what waits for the film as green, whatever the framing', () => {
    for (const framer of [frameTree as Framer, farther(3), sideways(-2), shifted(0.3, 0.3)]) {
      const l = framingChecks(config, framer);
      expect(l.slice(3).map((c) => c.ok)).toEqual([null, null, null]);
    }
  });

  it('adds the lines up: green only when every check was measured and none failed', () => {
    const today = framingVerdict(lines);
    expect(today).toMatchObject({ code: 3, green: false, measured: 3, failed: 0, notMeasured: 3 });
    expect(today.summary).toBe('measure --framing: NOT GREEN YET. 3 of 6 checks measured, all 3 inside their limits; 3 not measured yet (interface shots, macro shots, card).');
    const line = (name: string, ok: boolean | null): FramingLine => ({ name, ok, detail: '' });
    // A failure outranks a wait, and names itself.
    const bad = framingVerdict([line('a', true), line('b', false), line('c', null), line('d', false)]);
    expect(bad).toMatchObject({ code: 1, green: false, measured: 3, failed: 2, notMeasured: 1 });
    expect(bad.summary).toBe('measure --framing FAILED: 2 of 3 measured checks (b, d).');
    // One check not measured keeps it from green, however many are inside their limits.
    expect(framingVerdict([line('a', true), line('b', true), line('c', null)])).toMatchObject({ code: 3, green: false });
    // All measured and none failed: green.
    const good = framingVerdict([line('a', true), line('b', true)]);
    expect(good).toMatchObject({ code: 0, green: true, measured: 2, failed: 0, notMeasured: 0 });
    expect(good.summary).toBe('measure --framing: green, 2 of 2 checks (MEASURED from the config).');
    // Nothing run is no pass, and neither is nothing but waits.
    expect(framingVerdict([])).toMatchObject({ code: 1, green: false });
    expect(framingVerdict([line('a', null)])).toMatchObject({ code: 3, green: false, measured: 0 });
    // A wrong framing shows in the verdict of the real checks.
    expect(framingVerdict(framingChecks(config, farther(2)))).toMatchObject({ code: 1, green: false });
    for (const v of [today, bad, good]) expect(v.summary).not.toMatch(/—|!/);
  });

  it('fails a check whose screens the config no longer names, and never passes on nothing', () => {
    const only = (names: string[]): Config => ({ ...config, screens: Object.fromEntries(Object.entries(config.screens).filter(([k]) => names.includes(k) || k === 'minTouchPx')) } as unknown as Config);
    const noWide = byName(framingChecks(only(['laptop', 'tabletLandscape', 'tabletPortrait', 'phone'])));
    expect(noWide['hero wide']!.ok).toBe(false);
    expect(noWide['hero wide']!.detail).toContain('nothing was measured');
    expect(noWide['panel']!.ok).toBe(true);
    const noSheet = byName(framingChecks(only(['desktop', 'laptop', 'tabletLandscape'])));
    expect(noSheet['sheet']!.ok).toBe(false);
    expect(noSheet['sheet']!.detail).toContain('nothing was measured');
    const noPanel = byName(framingChecks(only(['tabletPortrait', 'phone'])));
    expect(noPanel['panel']!.ok).toBe(false);
    expect(noPanel['hero wide']!.ok).toBe(false);
    expect(noPanel['sheet']!.ok).toBe(true);
    // No tree to measure is not a pass either.
    const noTrees = byName(framingChecks({ ...config, catalogue: { ...cat, heightsFt: [] } } as unknown as Config));
    expect([noTrees['hero wide']!.ok, noTrees['panel']!.ok, noTrees['sheet']!.ok]).toEqual([false, false, false]);
    for (const l of Object.values(noTrees)) expect(l.detail).not.toMatch(/NaN|Infinity/);
  });
});
