// Hanging by keys alone (src/ui/reach.ts): the step of the marker from hang point to hang point, as the lens sees them.
import { describe, expect, it } from 'vitest';
import { boxOf, partOf, startPoint, stepFrom, type Seen } from '../src/ui/reach';

// A small tree as the lens sees it: five rows, narrower toward the top, 40 px between neighbours, rows 60 px apart.
// Row 0 is the top (one point), row 4 the foot (five points). Numbers run row by row from the left.
const rows = [1, 2, 3, 4, 5];
const tree: Seen[] = [];
rows.forEach((n, row) => {
  for (let i = 0; i < n; i += 1) tree.push({ at: tree.length, x: 200 + (i - (n - 1) / 2) * 40, y: 100 + row * 60 });
});
const at = (n: number): Seen => tree[n] as Seen;
const walk = (from: number, ...ways: ('left' | 'right' | 'up' | 'down')[]): (number | null)[] => {
  let p: Seen | null = at(from);
  return ways.map((w) => {
    p = p ? stepFrom(tree, p, w) : null;
    return p ? p.at : null;
  });
};

describe('the marker stepped by the arrow keys', () => {
  it('goes left and right along a row, one hang point at a time, and stops at the edge of the near side', () => {
    // The foot row holds 10, 11, 12, 13, 14.
    expect(walk(10, 'right', 'right', 'right', 'right', 'right')).toEqual([11, 12, 13, 14, null]);
    expect(walk(14, 'left', 'left', 'left', 'left', 'left')).toEqual([13, 12, 11, 10, null]);
  });

  it('never leaves its height on a step left or right, though a nearer hang point is on another row', () => {
    const near: Seen[] = [...tree, { at: 99, x: at(11).x + 6, y: at(11).y - 40 }];
    expect(stepFrom(near, at(10), 'right')?.at).toBe(11);
    expect(stepFrom(near, at(12), 'left')?.at).toBe(11);
  });

  it('goes up and down to the next row, to the one most nearly above or below', () => {
    // From the middle of the foot row straight up the middle of the tree: 12, then one of the two above it, to the top.
    expect(walk(12, 'up')[0]).toBe(7);
    expect(walk(0, 'down', 'down')).toEqual([1, 3]);
    expect(walk(0, 'up')).toEqual([null]);
    expect(walk(12, 'down')).toEqual([null]);
  });

  it('reaches every hang point in sight from every other by the four keys', () => {
    for (const from of tree) {
      const seen = new Set<number>([from.at]);
      const queue: Seen[] = [from];
      while (queue.length > 0) {
        const p = queue.shift() as Seen;
        for (const w of ['left', 'right', 'up', 'down'] as const) {
          const next = stepFrom(tree, p, w);
          if (next && !seen.has(next.at)) {
            seen.add(next.at);
            queue.push(next);
          }
        }
      }
      expect(seen.size).toBe(tree.length);
    }
  });

  it('comes back by the opposite key along a row', () => {
    for (const p of tree) {
      const right = stepFrom(tree, p, 'right');
      if (right) expect(stepFrom(tree, right, 'left')?.at).toBe(p.at);
    }
  });

  it('starts at the hang point nearest the middle of the tree, and at none when none is in sight', () => {
    expect(startPoint(tree)?.at).toBe(4);
    expect(startPoint([])).toBeNull();
    expect(stepFrom([], at(0), 'left')).toBeNull();
    expect(boxOf([])).toBeNull();
  });

  it('names the part of the tree a hang point is on: five heights, three sides', () => {
    const box = boxOf(tree);
    expect(box).toEqual({ left: 120, top: 100, right: 280, bottom: 340 });
    if (!box) return;
    expect(partOf(at(0), box)).toEqual({ height: 0, side: 1 });
    expect(partOf(at(10), box)).toEqual({ height: 4, side: 0 });
    expect(partOf(at(14), box)).toEqual({ height: 4, side: 2 });
    expect(partOf(at(4), box)).toEqual({ height: 2, side: 1 });
  });
});
