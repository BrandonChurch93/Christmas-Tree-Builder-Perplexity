import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { layFieldstone } from '../src/world/rooms/fieldstone';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The head of the fire's opening (Decision (757) 4): the long stones over the mouth in the hue of the breast's own
// family.
describe('the head of the fire\'s opening', () => {
  const plan = roomPlan('living');
  const set = roomSettings.living;
  const light = (r: number, g: number, b: number): number => 0.2126 * r + 0.7152 * g + 0.0722 * b;

  it('marks the long stones over an opening in the layout, and none on a face without one', () => {
    const e = set.stone.relief;
    const hole = { from: 0.21 + e, to: 1.12 + e, head: 0.78 };
    const withHole = layFieldstone(1.39 + 2 * e, 2.6, 13, set.stone.wall, { hole, breaks: [hole.head], firstStretch: 1, courseSeed: 13, corner: { left: true, right: true } });
    const heads = withHole.filter((s) => s.head);
    expect(heads.length).toBe(2);
    // They lie right over the opening's head, in one course, and reach a little past its two sides.
    const lintel = set.stone.wall.coursed!.lintel;
    expect(new Set(heads.map((s) => s.course)).size).toBe(1);
    const xs = heads.flatMap((s) => s.outline.map((p) => p[0])), ys = heads.flatMap((s) => s.outline.map((p) => p[1]));
    expect(Math.min(...ys)).toBeGreaterThan(hole.head - 0.03);
    expect(Math.min(...xs)).toBeGreaterThan(hole.from - lintel[1] - 0.03);
    expect(Math.min(...xs)).toBeLessThan(hole.from);
    expect(Math.max(...xs)).toBeLessThan(hole.to + lintel[1] + 0.03);
    expect(Math.max(...xs)).toBeGreaterThan(hole.to);
    // Each is some three to four stones of the face large: that is why one draw weighs so there.
    const mean = withHole.reduce((a, s) => a + s.area, 0) / withHole.length;
    for (const s of heads) expect(s.area / mean).toBeGreaterThan(2.5);
    expect(layFieldstone(1.39, 2.6, 13, set.stone.wall).filter((s) => s.head).length).toBe(0);
  });

  it('draws them to the hue of the family\'s middle and keeps each one\'s own light, and moves no point (family.head)', () => {
    const family = set.stone.family as { head: number };
    expect(family.head).toBe(1);
    const take = (head: number): { at: Float32Array; nm: Float32Array; cl: Float32Array; low: Float32Array; triangles: number; draws: number } => {
      const was = family.head;
      family.head = head;
      try {
        const room = buildLivingRoom(plan);
        let stones: THREE.Mesh | undefined;
        room.group.traverse((o) => { if (o.name === 'fieldstones') stones = o as THREE.Mesh; });
        const of = (name: string): Float32Array => Float32Array.from(stones!.geometry.getAttribute(name).array as Float32Array);
        const at = of('position'), nm = of('normal'), cl = of('color');
        const triangles = room.triangles, draws = room.drawCalls;
        room.setQuality('low');
        const low = of('color');
        room.dispose();
        return { at, nm, cl, low, triangles, draws };
      } finally {
        family.head = was;
      }
    };
    const on = take(1), off = take(0);
    expect(on.triangles).toBe(off.triangles);
    expect(on.draws).toBe(off.draws);
    expect(on.at.length).toBe(off.at.length);
    let moved = 0;
    for (let i = 0; i < on.at.length; i++) if (on.at[i] !== off.at[i] || on.nm[i] !== off.nm[i]) moved += 1;
    expect(moved).toBe(0);
    // The family's middle: the mean of its tones (the family is not drawn together, so the tones are as set).
    expect(set.stone.family.draw).toBe(0);
    const tones = set.stone.family.tones;
    const middle = [0, 1, 2].map((k) => tones.reduce((a, t) => a + t[k]!, 0) / tones.length);
    const read = (cl: Float32Array, was: Float32Array, at: Float32Array | null): { changed: number; x: [number, number]; y: [number, number] } => {
      let changed = 0;
      const x: [number, number] = [Infinity, -Infinity], y: [number, number] = [Infinity, -Infinity];
      for (let i = 0; i < cl.length; i += 3) {
        const [r, g, b] = [cl[i]!, cl[i + 1]!, cl[i + 2]!], [r0, g0, b0] = [was[i]!, was[i + 1]!, was[i + 2]!];
        if (r === r0 && g === g0 && b === b0) continue;
        changed += 1;
        // The middle's hue, and the light the corner had by its own draw.
        expect(Math.abs(r / g / (middle[0]! / middle[1]!) - 1)).toBeLessThan(1e-4);
        expect(Math.abs(g / b / (middle[1]! / middle[2]!) - 1)).toBeLessThan(1e-4);
        expect(Math.abs(light(r, g, b) / light(r0, g0, b0) - 1)).toBeLessThan(1e-4);
        if (at) { x[0] = Math.min(x[0], at[i]!); x[1] = Math.max(x[1], at[i]!); y[0] = Math.min(y[0], at[i + 1]!); y[1] = Math.max(y[1], at[i + 1]!); }
      }
      return { changed, x, y };
    };
    const high = read(on.cl, off.cl, on.at);
    expect(high.changed).toBeGreaterThan(100);
    // What changed is one band over the mouth: as long as the mouth and a little more, one course high.
    const mouth = plan.boxes.find((b) => b.name === 'firebox')!;
    const lintel = set.stone.wall.coursed!.lintel;
    expect(high.x[1] - high.x[0]).toBeGreaterThan(mouth.size[0]);
    expect(high.x[1] - high.x[0]).toBeLessThan(mouth.size[0] + 2 * lintel[1] + 0.06);
    expect(high.y[1] - high.y[0]).toBeLessThan(set.stone.wall.coursed!.height[1] + 0.06);
    expect(high.y[0]).toBeGreaterThan(mouth.at[1] + mouth.size[1] / 2 - 0.03);
    // The stones' other form takes the same tones, by the same rule.
    expect(read(on.low, off.low, null).changed).toBeGreaterThan(100);
  });
});
