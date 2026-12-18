// Row 168 (kit/REQUESTS.md): the scene's place hands the ball that would hang on to placeOf (row 167), and the two
// hosts of src/main.ts hand it on to the scene. With no second argument the answer is the old one, bit for bit.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf } from '../src/app/design';
import { TILT_MAX, TILT_MIN } from '../src/app/view';
import { createBlockout } from '../src/scenes/blockout';
import type { Placed } from '../src/scenes/pointing';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';

const config = raw as unknown as Config;
const cat = config.catalogue;
const design = firstView(cat, config.defaults, config.seed);
const tree = treeOf(design.species, design.heightFt, config.seed);
const win = { width: 1440, height: 900 };
const taken = new Set(design.ornaments.map((o) => o.at));
const all = Array.from({ length: tree.hangCount }, (_, i) => i);
const VIEWS = [
  { tilt: 0, closer: 0, turn: 0 },
  { tilt: TILT_MAX, closer: 1, turn: 0 },
  { tilt: TILT_MAX, closer: 0.25, turn: 40 },
  { tilt: TILT_MIN, closer: 0.5, turn: -75 },
];
const same = (a: Placed | null, b: Placed | null): boolean =>
  a === null || b === null ? a === b : Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.r, b.r);

describe('row 168: the scene hands the ball that would hang on to its place', () => {
  it('answers a free point as the scene in which that ball hangs answers it, level and tilted', () => {
    const scene = createBlockout(config, design);
    scene.setWindow(win);
    // Twelve free points, spread over the tree, each given a ball copied from the design with another size and place.
    const free = all.filter((i) => !taken.has(i));
    const picked = Array.from({ length: 12 }, (_, k) => free[Math.floor((k * free.length) / 12)]!);
    const sizes = ['Small', 'Medium', 'Large'];
    const balls = picked.map((at, k) => ({ ...design.ornaments[k % design.ornaments.length]!, at, size: sizes[k % 3]! }));
    const dressed = createBlockout(config, { ...design, ornaments: [...design.ornaments, ...balls] });
    dressed.setWindow(win);
    let placed = 0, moved = 0;
    for (const v of VIEWS) {
      scene.setView({ ...scene.view, ...v });
      dressed.setView({ ...dressed.view, ...v });
      for (const b of balls) {
        const would = { family: familyOf(b.design, cat), size: b.size };
        const bare = scene.place!(b.at);
        const as = scene.place!(b.at, would);
        if (bare === null) { expect(as).toBeNull(); continue; }
        if (!same(as, dressed.place!(b.at))) throw new Error(`view ${JSON.stringify(v)}: point ${b.at} as ${b.size} ${would.family} is not where it hangs`);
        if (as) { placed++; if (!same(as, bare)) moved++; }
      }
    }
    expect(placed).toBeGreaterThan(12);
    expect(moved).toBe(placed);
  });

  it('with no second argument answers as before, and does not read it on a taken point', () => {
    const scene = createBlockout(config, design);
    expect(scene.place!(0, { family: 'glass', size: 'Large' })).toBeNull();
    scene.setWindow(win);
    for (const v of VIEWS) {
      scene.setView({ ...scene.view, ...v });
      for (const at of all) expect(same(scene.place!(at, undefined), scene.place!(at))).toBe(true);
      for (const o of design.ornaments) expect(same(scene.place!(o.at, { family: 'shaped', size: 'Large' }), scene.place!(o.at))).toBe(true);
    }
  });

  it('is handed on by both hosts of src/main.ts, and by nothing else there', () => {
    const rows = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8').split('\n').filter((r) => /^\s*place:/.test(r));
    expect(rows.length).toBe(2);
    for (const r of rows) expect(r.trim()).toBe('place: (at: number, would?: { family: string; size: string }) => scene.place?.(at, would) ?? null,');
  });
});
