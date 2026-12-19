// Ruling (1588), point 4. A fault found by reading (answer to (1587)): under a resting mouse the page asked the
// scene again only when one of five fixed hang points moved in the window (land.ts, LAND_PROBES). Near the tree
// all five can lie outside the window, and the tree still turns by itself (the drift, src/app/easing.ts). The key
// stood still: the ring rode off on its old point while the click, which picks anew under the mouse, could take
// another. Now the key also carries the window place of the point the ring stands on, and the view's own turn,
// tilt and closer for the frames where no ring stands.
//
// Ruling (1589), point 2: the test must hold the very case: the answer under a still mouse changes as the tree
// turns, and the ring follows the new answer or goes. It is held below on the scene's own rules (the pick and the
// landing of the click, the tree of the first view, the lens of the nearest view, 1440 by 900), frame by frame
// through one whole swing of the drift. The page's rows are followed by a copy of them (page(), below), and the
// copy is pinned to the page word for word in the last group. No browser: whether the ring keeps under a resting
// mouse with the drift ON is measured by the rooms builder on the lead's cut.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import { defaultOrnament } from '../src/app/design';
import { DRIFT_PERIOD, DRIFT_TURN } from '../src/app/easing';
import { fitKind } from '../src/app/release';
import type { Config } from '../src/core/config';
import { viewCamera, viewTurn } from '../src/scenes/blockout';
import { landingOf } from '../src/scenes/landing';
import { pickAt, placeOf, tapOf, type Sight } from '../src/scenes/pointing';
import { seenRule } from '../src/scenes/seenPlace';
import { keepTap } from '../src/scenes/seenTap';
import { firstView } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { LAND_PROBES, landKey } from '../src/ui/land';

const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
const draw = ((): string => {
  const a = mount.indexOf('function drawLand(');
  return mount.slice(a, mount.indexOf('\n  }\n', a));
})();

/** Near the tree: not one of the watched hang points is in the window. */
const none = LAND_PROBES.map(() => null);
const view = { turn: 0, tilt: 0, closer: 1 };
const on = { x: 700, y: 400 };

describe('the key near the tree, where no watched hang point is in the window', () => {
  const key = landKey(none, 3, 'Ornaments', '', on, view);
  it('stands still while the ring stands still and the view does', () => {
    expect(landKey(LAND_PROBES.map(() => null), 3, 'Ornaments', '', { x: 700, y: 400 }, { turn: 0, tilt: 0, closer: 1 })).toBe(key);
    // Under a tenth of a pixel the ring is not drawn elsewhere (its place is written to one place of decimals).
    expect(landKey(none, 3, 'Ornaments', '', { x: 700.02, y: 400 }, view)).toBe(key);
  });
  it('changes when the point the ring stands on moves in the window, sideways or up and down', () => {
    expect(landKey(none, 3, 'Ornaments', '', { x: 700.2, y: 400 }, view)).not.toBe(key);
    expect(landKey(none, 3, 'Ornaments', '', { x: 700, y: 399.8 }, view)).not.toBe(key);
  });
  it('changes when that point leaves the window, and when a ring comes where none stood', () => {
    expect(landKey(none, 3, 'Ornaments', '', null, view)).not.toBe(key);
    expect(landKey(none, 3, 'Ornaments', '', on, view)).not.toBe(landKey(none, 3, 'Ornaments', '', null, view));
  });
  it('changes with the view itself where no ring stands: a turn, a tilt, a step closer', () => {
    const bare = landKey(none, 3, 'Ornaments', '', null, view);
    expect(landKey(none, 3, 'Ornaments', '', null, { ...view, turn: 0.01 })).not.toBe(bare);
    expect(landKey(none, 3, 'Ornaments', '', null, { ...view, turn: 359.99 })).not.toBe(bare);
    expect(landKey(none, 3, 'Ornaments', '', null, { ...view, tilt: 0.01 })).not.toBe(bare);
    expect(landKey(none, 3, 'Ornaments', '', null, { ...view, closer: 0.999 })).not.toBe(bare);
  });
  it('still changes with the design, the step and the armed tool', () => {
    expect(landKey(none, 4, 'Ornaments', '', on, view)).not.toBe(key);
    expect(landKey(none, 3, 'Room', '', on, view)).not.toBe(key);
    expect(landKey(none, 3, 'Ornaments', 'move12', on, view)).not.toBe(key);
  });
  it('keeps the ring\'s point and a watched point apart: one cannot be read for the other', () => {
    const p = { x: 10, y: 20 };
    expect(landKey([p], 3, 'Ornaments', '', null, null)).not.toBe(landKey([null], 3, 'Ornaments', '', p, null));
  });
});

describe('the drift under a resting mouse', () => {
  // The drift as the page plays it: DRIFT_TURN degrees to each side, once round in DRIFT_PERIOD seconds.
  const turnAt = (s: number): number => DRIFT_TURN * Math.sin((2 * Math.PI * s) / DRIFT_PERIOD);
  it('moves the key within a quarter of a second at its quickest, with no ring and no watched point in sight', () => {
    const at = (s: number): string => landKey(none, 3, 'Ornaments', '', null, { ...view, turn: (turnAt(s) + 360) % 360 });
    expect(at(0.25)).not.toBe(at(0));
    expect(at(12.25)).not.toBe(at(12));
  });
  it('moves the key through the whole swing: no second of it leaves the key as it was', () => {
    const at = (s: number): string => landKey(none, 3, 'Ornaments', '', null, { ...view, turn: (turnAt(s) + 360) % 360 });
    for (let s = 0; s < DRIFT_PERIOD; s += 1) expect(at(s + 1), `second ${s}`).not.toBe(at(s));
  });
  it('is slow enough for the rule: the numbers these rows lean on', () => {
    expect(DRIFT_TURN).toBeGreaterThan(0);
    expect(DRIFT_PERIOD).toBeGreaterThan(0);
  });
});

// ---------- the very case, on the scene's own rules ----------
const config = raw as unknown as Config;
const cat = config.catalogue;
const design = { ...firstView(cat, config.defaults, config.seed), ornaments: [] };
const tree = treeOf(design.species, design.heightFt, config.seed);
const win = { width: 1440, height: 900 };
/** The largest ball of the brush's kind: the one the rooms builder hung. */
const large = cat.ornamentSizes.length - 1;
const kind = { ...fitKind(defaultOrnament(cat), cat), size: cat.ornamentSizes[large]! };
// As the scene picks (src/scenes/blockout.ts, pick): the reach of a tap and the rule of the seen place.
const reach = ((config.screens as unknown as { minTouchPx?: number }).minTouchPx ?? 44) / 2;
const rule = seenRule(cat);
/** The nearest view, level, the tree turned `turn` degrees as the view says it. */
const sight = (turn: number): Sight => ({ tree, ornaments: [], turn: viewTurn({ turn }), camera: viewCamera(tree.height, { tilt: 0, closer: 1 }, win), window: win });
/** The drift at second `s`, as the view carries it: 0 up to but not 360. */
const drift = (s: number): number => (DRIFT_TURN * Math.sin((2 * Math.PI * s) / DRIFT_PERIOD) + 360) % 360;
/** What a click at this place would hang on now: the two calls of the click (the pick, then landingOf). */
function answer(turn: number, x: number, y: number): number | null {
  const s = sight(turn);
  const at = pickAt(s, x, y, reach, rule, large);
  if (at !== null && rule?.lensClear !== undefined) keepTap(tapOf(s, x, y, at));
  return at === null ? null : landingOf(design, at, kind, -1, cat, config.seed);
}
const probesAt = (turn: number): ({ x: number; y: number } | null)[] => LAND_PROBES.map((at) => placeOf(sight(turn), at));
/** The key as it was (four parts), and as it is now. */
const keyWas = (_at: number | null, turn: number): string => landKey(probesAt(turn), 3, 'Ornaments', '');
const keyIs = (at: number | null, turn: number): string => landKey(probesAt(turn), 3, 'Ornaments', '', at === null ? null : placeOf(sight(turn), at), { turn, tilt: 0, closer: 1 });

/**
 * The page's rows for a mouse at x, y (src/ui/mount.ts, drawLand; pinned in 'the page' below): each frame the key
 * is made with the point the ring stands on; when the mouse moved or the key changed the scene is asked, and the
 * key is kept with the new point. It answers the point the ring is drawn on, or null: no ring.
 */
function page(keyOf: (at: number | null, turn: number) => string, x: number, y: number): { frame: (turn: number, moved?: boolean) => number | null; asks: () => number } {
  let landAt: number | null = null;
  let landSeen = '';
  let asks = 0;
  return {
    frame(turn, moved = false) {
      const key = keyOf(landAt, turn);
      if (moved || key !== landSeen) {
        landAt = answer(turn, x, y);
        asks += 1;
        landSeen = keyOf(landAt, turn);
      }
      return landAt;
    },
    asks: () => asks,
  };
}

/** Places beside the hang points in sight, a little off each, where a small turn can take the point out of reach. */
const spots = ((): [number, number][] => {
  const out: [number, number][] = [];
  const s = sight(0);
  for (let at = 0; at < tree.hangCount; at += 1) {
    const p = placeOf(s, at);
    if (p) out.push([Math.round(p.x) + 15, Math.round(p.y)], [Math.round(p.x) - 15, Math.round(p.y)]);
  }
  return out;
})();
/** The answers under a still mouse through one swing, ten readings a second: each change of the answer, in order. */
const story = (x: number, y: number): (number | null)[] => {
  const out: (number | null)[] = [];
  for (let f = 0; f <= DRIFT_PERIOD * 10; f += 1) {
    const a = answer(drift(f / 10), x, y);
    if (out.length === 0 || out[out.length - 1] !== a) out.push(a);
  }
  return out;
};
const stories = spots.map(([x, y]) => ({ x, y, story: story(x, y) }));
/** A still mouse whose place is lost as the tree turns (the rooms builder's job G72rN4: a free point, then none). */
const lost = stories.find((q) => q.story[0] !== null && q.story.includes(null));
/** A still mouse whose answer goes from one point to another. */
const other = stories.find((q) => q.story.some((a, i) => i > 0 && a !== null && q.story[i - 1] !== null && a !== q.story[i - 1]));
const FRAMES = DRIFT_PERIOD * 60;

describe('the very case: a still mouse near the tree while the tree turns by itself', () => {
  it('no watched hang point is in the window there, through the whole swing: the key as it was had nothing to move it', () => {
    for (let f = 0; f <= DRIFT_PERIOD * 10; f += 1) expect(probesAt(drift(f / 10)).every((p) => p === null), `reading ${f}`).toBe(true);
    expect(keyWas(null, drift(3))).toBe(keyWas(null, drift(0)));
  });
  it('the answer under the still mouse does change with the turn: to no place at all, and to another point', () => {
    expect(spots.length).toBeGreaterThan(20);
    expect(lost, 'a place lost as the tree turns').toBeDefined();
    expect(other, 'an answer that goes to another point').toBeDefined();
  });
  it('as it was: the ring stayed on its first answer while the click would have taken another, or nothing', () => {
    for (const q of [lost!, other!]) {
      const was = page(keyWas, q.x, q.y);
      const first = was.frame(drift(0), true);
      let wrong = 0;
      for (let f = 1; f <= FRAMES; f += 1) {
        const turn = drift(f / 60);
        const ring = was.frame(turn);
        expect(ring).toBe(first);
        if (ring !== answer(turn, q.x, q.y)) wrong += 1;
      }
      expect(wrong, `mouse at ${q.x}, ${q.y}`).toBeGreaterThan(0);
      // Asked once, at the mouse's own frame, and never again.
      expect(was.asks()).toBe(1);
    }
  });
  it('now: at every frame of the swing the ring stands on the answer of that frame, and is gone where there is none', () => {
    for (const q of [lost!, other!]) {
      const now = page(keyIs, q.x, q.y);
      now.frame(drift(0), true);
      let gone = 0;
      let moved = 0;
      let last: number | null = now.frame(drift(0));
      for (let f = 1; f <= FRAMES; f += 1) {
        const turn = drift(f / 60);
        const ring = now.frame(turn);
        expect(ring, `mouse at ${q.x}, ${q.y}, frame ${f}`).toBe(answer(turn, q.x, q.y));
        // A ring that is drawn is in the window (the scene places its point).
        if (ring !== null) expect(placeOf(sight(turn), ring), `frame ${f}`).not.toBeNull();
        if (ring === null) gone += 1;
        if (ring !== last) moved += 1;
        last = ring;
      }
      expect(moved, `mouse at ${q.x}, ${q.y}`).toBeGreaterThan(0);
      if (q === lost) expect(gone).toBeGreaterThan(0);
    }
  });
  it('a ring that comes where none stood is followed too: the mouse rests where no place is, and one turns under it', () => {
    // The lost place, begun at the moment it is lost: no ring, no watched point; only the view's own turn tells.
    const q = lost!;
    let from = 0;
    while (answer(drift(from / 60), q.x, q.y) !== null) from += 1;
    const now = page(keyIs, q.x, q.y);
    expect(now.frame(drift(from / 60), true)).toBeNull();
    let came = false;
    for (let f = from + 1; f <= from + FRAMES; f += 1) {
      const turn = drift(f / 60);
      const ring = now.frame(turn);
      expect(ring, `frame ${f}`).toBe(answer(turn, q.x, q.y));
      if (ring !== null) came = true;
    }
    expect(came).toBe(true);
  });
  it('a still view under a still mouse asks the scene once and no more', () => {
    for (const q of [lost!, other!]) {
      const now = page(keyIs, q.x, q.y);
      now.frame(drift(0), true);
      for (let f = 0; f < 120; f += 1) now.frame(drift(0));
      expect(now.asks()).toBe(1);
    }
  });
  it('asks once a frame at most while the tree turns', () => {
    const now = page(keyIs, other!.x, other!.y);
    now.frame(drift(0), true);
    for (let f = 1; f <= FRAMES; f += 1) now.frame(drift(f / 60));
    expect(now.asks()).toBeLessThanOrEqual(FRAMES + 1);
  });
});

describe('the page', () => {
  it('hands the key the place of the point the ring stands on, and the view', () => {
    expect(draw).toContain('const keyNow = (): string => landKey(probes, changes, v.step, tool, landAt === null ? null : host.place?.(landAt) ?? null, v);');
    expect(draw).toContain('const probes = LAND_PROBES.map((at) => host.place?.(at) ?? null);');
    expect(draw).toContain('const v = host.view();');
  });
  it('asks under the mouse again when that key changed, by the same two calls as before', () => {
    expect(draw).toMatch(/const key = keyNow\(\);\n\s+if \(moved \|\| key !== landSeen\) \{\n\s+const at = host\.pick\(landPointer\.x, landPointer\.y\);\n\s+landAt = at === null \? null : landingOf\(/);
    expect(draw.match(/host\.pick\(/g)).toHaveLength(1);
    expect(draw.match(/landingOf\(/g)).toHaveLength(1);
  });
  it('keeps the key of the answer with the NEW point, after the answer: the next frame does not ask twice', () => {
    const asked = draw.indexOf('landAt = at === null ? null : landingOf(');
    const kept = draw.indexOf('landSeen = keyNow();');
    expect(asked).toBeGreaterThan(-1);
    expect(kept).toBeGreaterThan(asked);
    expect(draw).not.toContain('landSeen = key;');
  });
  it('is the copy the very case was followed with: the same rows in the same order, and nothing between them', () => {
    const rows = draw.slice(draw.indexOf('const key = keyNow();'), draw.indexOf('const free = landAt === null'));
    const code = rows.split('\n').map((r) => r.trim()).filter((r) => r !== '' && !r.startsWith('//'));
    expect(code).toEqual([
      'const key = keyNow();',
      'if (moved || key !== landSeen) {',
      'const at = host.pick(landPointer.x, landPointer.y);',
      "landAt = at === null ? null : landingOf(d, at, kind, armed?.kind === 'move' ? armed.from : -1, cat, config.seed);",
      'landSeen = keyNow();',
      '}',
    ]);
  });
  it('decides no place here: the key is words and numbers, and land.ts reads no tree', () => {
    const land = readFileSync(new URL('../src/ui/land.ts', import.meta.url), 'utf8');
    expect(land).not.toMatch(/from '\.\.\/scenes\/placing'/);
    expect(land).not.toMatch(/nearestFit|placeOrnament|moveOrnament/);
  });
});
