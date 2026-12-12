// The tree's floor in every room plan (the lead's ruling on TREE_CLEARANCE). The one circle round the trunk is
// replaced by what it protected: the base, the gifts and the limbs, each asked of the call that draws it
// (src/scenes/clearance.ts). Every limit here comes from those calls; none is a number read off a run.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { growTree } from '../src/world/tree/grow';
import { ROOM_PLANS, inWorld, type RoomBox, type RoomPlan } from '../src/world/rooms/plan';
import { baseEdge, baseProfile, packGifts } from '../src/world/trim/standin';
import { crownRings } from '../src/scenes/whole';
import { FLOOR_MARGIN, LOW_TOP, crownReach, limbReach, nearestOf, treeNeeds } from '../src/scenes/clearance';

const config = raw as unknown as Config;
const cat = config.catalogue;
const needs = treeNeeds(config);
/** Two lengths that differ by less than this are the same length: a plan may stand exactly on a limit. */
const EPS = 1e-9;

/** A box's footprint on the floor with the trunk at 0, 0: its four corners, each taken through the plan's own call. */
function footprint(plan: RoomPlan, b: RoomBox): [number, number][] {
  const out: [number, number][] = [];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const) {
    const w = inWorld(plan, [b.at[0] + (sx * b.size[0]) / 2, b.at[1], b.at[2] + (sz * b.size[2]) / 2]);
    out.push([w[0], w[2]]);
  }
  return out;
}

/** What stands in a room: every box of its plan that is not flat on the floor and is not the snowfall. */
const standing = (plan: RoomPlan): RoomBox[] => plan.boxes.filter((b) => !b.flat && b.name !== 'snowfall');

describe('what the tree needs of the floor', () => {
  it('is read from the calls: the widest base, where the gifts stand and how far, every crown', () => {
    expect(needs.crowns).toHaveLength(cat.species.length * cat.heightsFt.length);
    let widest = 0;
    let bound = 0;
    let baseTop = 0;
    let giftTop = 0;
    for (const s of cat.species) {
      for (const h of cat.heightsFt) {
        const tree = growTree(s.id, h, config.seed);
        const crown = needs.crowns.find((c) => c.species === s.id && c.heightFt === h)!;
        expect(crown.rings).toEqual(crownRings(tree));
        for (const base of cat.bases) {
          const edge = baseEdge(baseProfile(base, tree));
          widest = Math.max(widest, edge);
          baseTop = Math.max(baseTop, baseProfile(base, tree).height);
          for (const g of packGifts(tree, edge, cat.gifts.max, config.seed)) {
            // Every gift stands inside the bearings and inside the reach, by its middle and so by less than its corners.
            const bearing = Math.atan2(g.x, g.z);
            expect(bearing).toBeGreaterThan(needs.gifts.from);
            expect(bearing).toBeLessThan(needs.gifts.to);
            expect(Math.hypot(g.x, g.z)).toBeLessThan(needs.gifts.reach);
            // No corner stands farther than the middle plus half the gift's diagonal.
            bound = Math.max(bound, Math.hypot(g.x, g.z) + Math.hypot(g.width, g.depth) / 2);
            giftTop = Math.max(giftTop, g.height);
          }
        }
      }
    }
    expect(needs.base).toBe(widest);
    // The two tops that say whether a box hangs clear of the base and of the gifts.
    expect(needs.baseTop).toBe(baseTop);
    expect(needs.gifts.top).toBe(giftTop);
    expect(needs.gifts.reach).toBeLessThanOrEqual(bound + EPS);
    // The gifts stand in front of the tree: the bearings take in the front and do not go all the way round.
    expect(needs.gifts.from).toBeLessThan(0);
    expect(needs.gifts.to).toBeGreaterThan(0);
    expect(needs.gifts.to - needs.gifts.from).toBeLessThan(2 * Math.PI);
    expect(needs.gifts.reach).toBeGreaterThan(needs.base);
  });

  it('measures a footprint from the trunk: all round, and inside the bearings only', () => {
    const quarter = Math.PI / 2;
    // A square 1 m in front of the trunk (+z), 0.4 m wide: nearest at its near side.
    const front: [number, number][] = [[-0.2, 1], [0.2, 1], [0.2, 1.4], [-0.2, 1.4]];
    expect(nearestOf(front, -quarter, quarter).all).toBeCloseTo(1, 12);
    expect(nearestOf(front, -quarter, quarter).inside).toBeCloseTo(1, 12);
    // The same square behind the trunk is as near all round and is not inside the front's bearings at all.
    const behind = front.map(([x, z]) => [x, -z] as [number, number]);
    expect(nearestOf(behind, -quarter, quarter).all).toBeCloseTo(1, 12);
    expect(nearestOf(behind, -quarter, quarter).inside).toBe(Infinity);
    // A long box across the left: nearest all round at 1 m square to it; inside bearings that begin at 45 degrees
    // to the left only from where the bounding bearing crosses it, 1 m times the root of 2 away.
    const left: [number, number][] = [[-1.5, -3], [-1, -3], [-1, 3], [-1.5, 3]];
    expect(nearestOf(left, -Math.PI / 4, quarter).all).toBeCloseTo(1, 12);
    expect(nearestOf(left, -Math.PI / 4, quarter).inside).toBeCloseTo(Math.SQRT2, 12);
    // The trunk inside a footprint: 0.
    expect(nearestOf([[-1, -1], [1, -1], [1, 1], [-1, 1]], -quarter, quarter)).toEqual({ all: 0, inside: 0 });
  });

  it('reads a crown between two heights: nothing under the lowest tips, the widest ring where it spans', () => {
    for (const c of needs.crowns) {
      const widest = Math.max(...c.rings.map((r) => r.r));
      const lowest = Math.min(...c.rings.map((r) => r.y));
      expect(crownReach(c.rings, 0, 100)).toBe(widest);
      if (lowest > 0.002) expect(crownReach(c.rings, 0, lowest - 0.001)).toBe(0);
      expect(limbReach(needs, 0, 100)).toBeGreaterThanOrEqual(widest);
    }
  });
});

describe('every room plan leaves the tree its floor', () => {
  const low: string[] = [];
  for (const plan of Object.values(ROOM_PLANS)) {
    it(`${plan.id}: the base, the gifts and the limbs are clear of everything that stands in it`, () => {
      for (const b of standing(plan)) {
        const what = `${plan.id}, ${b.name}`;
        const near = nearestOf(footprint(plan, b), needs.gifts.from, needs.gifts.to);
        const foot = b.at[1] - b.size[1] / 2;
        const top = b.at[1] + b.size[1] / 2;
        // a. Clear of the widest base, all round: held on a box whose lowest point is under the tallest base's top.
        if (foot < needs.baseTop) expect(near.all, `${what}: the base`).toBeGreaterThanOrEqual(needs.base + FLOOR_MARGIN - EPS);
        // b. Clear of the farthest gift, where the gifts can stand: held on a box whose lowest point is under the
        // tallest gift's top. A box that begins above both hangs clear of them and is held by c alone.
        if (foot < needs.gifts.top) expect(near.inside, `${what}: the gifts`).toBeGreaterThanOrEqual(needs.gifts.reach + FLOOR_MARGIN - EPS);
        if (top > LOW_TOP) {
          // c. Clear of the widest limbs at the heights it spans, needles and all.
          expect(near.all, `${what}: the limbs between ${foot.toFixed(2)} and ${top.toFixed(2)} m`).toBeGreaterThanOrEqual(limbReach(needs, foot, top) - EPS);
        } else {
          // d. A low thing: held by a and b only. Where a tree's lower limbs reach over it, that is listed, not failed.
          for (const c of needs.crowns) {
            const over = crownReach(c.rings, 0, top) - near.all;
            if (over > 0) low.push(`${what} (top ${top.toFixed(2)} m): ${c.species} ${c.heightFt} ft reaches ${over.toFixed(3)} m over it`);
          }
        }
      }
    });
  }

  it('lists the low things a tree reaches over (for Phases 3 and 4; not a failure)', () => {
    console.log(low.length === 0 ? 'clearance, low things under the limbs: none' : `clearance, low things under the limbs:\n${low.join('\n')}`);
    expect(Array.isArray(low)).toBe(true);
  });
});
