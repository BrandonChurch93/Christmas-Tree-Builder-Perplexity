import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom, grateEnd } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The grate's front (Tuesday Dec 15, Decision (574)): each bar's front end turns up and forward in a curve, where
// an upright post stood on it. Against the coals the seven posts read as a fence; the approved room's bars sweep
// forward and up.
describe('the grate\'s front', () => {
  const set = roomSettings.living;
  const plan = roomPlan('living');
  const hearth = plan.boxes.find((b) => b.name === 'hearth')!;
  const slab = plan.boxes.find((b) => b.name === 'hearth slab')!;
  const mouth = plan.boxes.find((b) => b.name === 'firebox')!;
  const front = hearth.at[2] + hearth.size[2] / 2;
  const back = front - set.firebox.depth;
  const slabTop = slab.at[1] + slab.size[1] / 2;
  const [from, to] = [mouth.at[0] - mouth.size[0] / 2, mouth.at[0] + mouth.size[0] / 2];
  const mid = (from + to) / 2;
  const grateMid = mid + set.grate.off;
  const wide = (to - from) * set.grate.wide;
  const end = set.grate.end;
  const last = set.grate.from + set.grate.deep;
  const bars = Array.from({ length: set.grate.bars }, (_, i) => grateMid - wide / 2 + (wide * (i + 0.5)) / set.grate.bars);

  it('turns up in a curve that leaves the bar level and leans forward to its tip, no piece of it upright', () => {
    expect(end).toEqual({ lean: 0.06, from: 0.02, thick: 0.008, pieces: 4 });
    expect(set.grate.bars).toBe(5);
    expect(set.grate.tip).toBe(0.065);
    // It begins where the level bar ends, at the bar's own middle height, and ends at the tip.
    expect(grateEnd(set.grate, 0)).toEqual([set.grate.up + 0.006, last - end.from]);
    const tip = grateEnd(set.grate, 1);
    expect(tip[0]).toBeCloseTo(set.grate.up + 0.006 + set.grate.tip, 9);
    expect(tip[1]).toBeCloseTo(last + end.lean, 9);
    // Each piece goes forward and up; the first rises less than half as far as it goes forward, and the last
    // still goes forward by more than half its rise, so the tip leans and no post stands.
    const at = Array.from({ length: end.pieces + 1 }, (_, k) => grateEnd(set.grate, k / end.pieces));
    for (let k = 0; k < end.pieces; k++) {
      expect(at[k + 1]![1] - at[k]![1]).toBeGreaterThan(0.005);
      expect(at[k + 1]![0] - at[k]![0]).toBeGreaterThan(0);
    }
    expect((at[1]![0] - at[0]![0]) / (at[1]![1] - at[0]![1])).toBeLessThan(0.5);
    expect((at[end.pieces]![1] - at[end.pieces - 1]![1]) / (at[end.pieces]![0] - at[end.pieces - 1]![0])).toBeGreaterThan(0.5);
    // The tip stands on the slab's side of the mouth and no farther than the slab reaches, as the bars' end does.
    expect(back + tip[1]).toBeGreaterThan(front);
    expect(back + tip[1] + end.thick).toBeLessThan(slab.at[2] + slab.size[2] / 2 - 0.2);
    // Decision (578): the tips stay on the slab. Their middle stands 0.13 m before the mouth's plane, and their
    // outermost iron stays more than 0.2 m short of the slab's front edge (the line above).
    expect(back + tip[1] - front).toBeCloseTo(0.13, 9);
    expect(set.grate.tip).toBeGreaterThan(0.02);
  });

  it('stands through no log and no coal', () => {
    // A log is round about its own line, lumped by a share of its radius (grate.split.lumps). Each bar's curve,
    // read at 13 places, stays clear of every log's line by the log's lumped radius and its own.
    const fireMid = mid + set.fireOffMiddle;
    const base = set.grate.up + 0.012;
    let nearest = Infinity;
    for (const x of bars) {
      for (let k = 0; k <= 12; k++) {
        const [high, before] = grateEnd(set.grate, k / 12);
        for (const [across, over, logBefore, r, len, turn] of set.grate.logs) {
          let least = Infinity;
          for (let i = 0; i <= 40; i++) {
            const along = (i / 40 - 0.5) * len;
            const lx = fireMid + across + along * Math.cos(turn);
            const lz = logBefore - along * Math.sin(turn);
            least = Math.min(least, Math.hypot(x - lx, high - (base + over), before - lz));
          }
          nearest = Math.min(nearest, least - r * (1 + set.grate.split.lumps) - end.thick);
        }
      }
    }
    expect(nearest).toBeGreaterThan(0);
    // The coals: the bed's heap at its highest, with no lump taken off, lies under the curve's underside from
    // where the turn begins to the tip.
    const bed = set.grate.bed;
    const step = (e0: number, e1: number, v: number): number => {
      const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };
    for (let k = 0; k <= 12; k++) {
      const [high, before] = grateEnd(set.grate, k / 12);
      const t = (before / set.firebox.depth - bed.from) / (bed.to - bed.from);
      const heap = t >= 1 ? 0 : 0.002 + bed.thick + bed.heap.high * step(0, bed.heap.crest, t) * (1 - step(bed.heap.crest, 1, t));
      expect(high - end.thick).toBeGreaterThan(heap);
    }
  });

  it('is drawn in the grate\'s one mesh of iron: no draw of its own, and no post left', () => {
    const room = buildLivingRoom(plan);
    const found: THREE.Mesh[] = [];
    room.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.name !== 'darkPaint') return;
      const at = m.geometry.getAttribute('position');
      let inside = true;
      for (let i = 0; i < at.count; i++) {
        const x = at.getX(i) + plan.tree[0];
        const y = at.getY(i);
        const z = at.getZ(i) + plan.tree[1];
        if (x < from || x > to || y < slabTop - 1e-6 || y > slabTop + 0.2 || z < back || z > back + last + end.lean + 0.02) inside = false;
      }
      if (inside) found.push(m);
    });
    expect(found.length).toBe(1);
    const at = found[0]!.geometry.getAttribute('position');
    // Two rails, the level bars and four feet, each a box of 12 triangles; as many ends of so many round pieces,
    // each of six sides: two triangles a side and one at each end.
    expect(at.count / 3).toBe(12 * (2 + set.grate.bars + 4) + set.grate.bars * end.pieces * 6 * 4);
    expect(at.count / 3).toBe(612);
    let top = -Infinity;
    let fore = -Infinity;
    for (let i = 0; i < at.count; i++) {
      top = Math.max(top, at.getY(i) - slabTop);
      fore = Math.max(fore, at.getZ(i) + plan.tree[1] - back);
    }
    // The tips stand as high as the posts stood, within the round's own radius, and before the bars' end.
    expect(top).toBeGreaterThan(set.grate.up + 0.006 + set.grate.tip);
    expect(top).toBeLessThanOrEqual(set.grate.up + 0.006 + set.grate.tip + end.thick + 1e-6);
    expect(fore).toBeGreaterThan(last + end.lean);
    expect(fore).toBeLessThanOrEqual(last + end.lean + end.thick + 1e-6);
    room.dispose();
  });
});
