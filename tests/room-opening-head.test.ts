import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { layFieldstone } from '../src/world/rooms/fieldstone';
import { roomSettings } from '../src/world/rooms/roomSettings';
import livingText from '../src/world/rooms/living.ts?raw';

// The head of the fire's opening (Decision (757) 4): the long stones over the mouth in the hue of the breast's own
// family, the fire's bounced light on the chimney's stone as the sheet holds it, and the fill shaded under the beam.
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

  it('lets a stone of the chimney take the fire\'s bounced light as the sheet holds it, by a constant and no uniform (baked.fireRound)', () => {
    expect(set.baked.fireRound).toBe(1);
    const lines = livingText.split('\n').filter((l) => l.includes('STONE_FIRE_ROUND') && !l.trim().startsWith('//'));
    expect(lines.length).toBe(2);
    expect(livingText).toContain('float leanF = mix(1.0, clamp((dot(n, lf) * 0.85 + 0.15) / max(dot(face, lf) * 0.85 + 0.15, 0.15), 0.0, 2.5), uRake);');
    expect(livingText).toContain('if (piece >= 5 && piece <= 7) rakeF = mix(rakeF, mix(soft, leanF, clamp(dot(face, lf) * 0.85 / 0.1, 0.0, 1.0)), STONE_FIRE_ROUND);');
    expect(livingText).toContain('STONE_FIRE_ROUND: set.baked.fireRound.toFixed(4)');
    expect(livingText).not.toMatch(/^uniform [a-z0-9]+ [^;\n]*STONE_FIRE_ROUND/m);
    // The line stands after the lean is found and before the lamps' own lean, and the lean itself is as it stood.
    const at = livingText.indexOf('if (piece >= 5 && piece <= 7) rakeF = mix(');
    expect(at).toBeGreaterThan(livingText.indexOf('float rakeF = mix(1.0, clamp((dot(n, lf) * 0.85 + 0.15) / max(dot(face, lf) * 0.85 + 0.15, 0.25), 0.0, 2.5), uRake);'));
    expect(at).toBeGreaterThan(livingText.indexOf('float soft = mix(1.0, 0.55 + 0.45 * max(dot(n, face), 0.0), uRake);'));
    expect(at).toBeLessThan(livingText.indexOf('float lampsRake = soft;'));
    // The rule in numbers: 0.1 is the way from the fire's place in the face's plane (0.15) to the lean's old floor (0.25).
    const rake = (nToFire: number, faceToFire: number, nToFace: number): number => {
      const lean = Math.min(2.5, Math.max(0, (nToFire * 0.85 + 0.15) / Math.max(faceToFire * 0.85 + 0.15, 0.15)));
      const soft = 0.55 + 0.45 * Math.max(nToFace, 0);
      const share = Math.min(1, Math.max(0, (faceToFire * 0.85) / 0.1));
      return soft + (lean - soft) * share;
    };
    // A flat front takes the sheet's light whole wherever the fire stands; before, with the fire in its plane, 0.6 of it.
    for (const d of [-0.5, -0.18, 0, 0.05, 0.1, 0.2, 0.6, 1]) expect(rake(d, d, 1)).toBeCloseTo(1, 10);
    expect(0.15 / 0.25).toBeCloseTo(0.6, 10);
    // From the lean's old floor on the lean rules alone, as it stood.
    expect(rake(0.3, 0.2, 0.9)).toBeCloseTo((0.3 * 0.85 + 0.15) / Math.max(0.2 * 0.85 + 0.15, 0.25), 10);
    expect(0.2 * 0.85 + 0.15).toBeGreaterThan(0.25);
    // With the fire behind the face a stone takes it by how far it lies as the wall does.
    expect(rake(-0.4, -0.18, 0.8)).toBeCloseTo(0.55 + 0.45 * 0.8, 10);
  });

  it('shades the fill under the mantel\'s beam on the breast\'s front by the beam\'s own measure, by a constant and no uniform (baked.fillUnderBeam)', () => {
    expect(set.baked.fillUnderBeam).toBe(1);
    const lines = livingText.split('\n').filter((l) => l.includes('STONE_FILL_UNDER') && !l.trim().startsWith('//'));
    expect(lines.length).toBe(2);
    expect(livingText).toContain('float beamUnder = uBeam.x - 0.5 * uBeam.y - p.y;');
    expect(livingText).toContain('if (piece == 5 && beamUnder > 0.0) {');
    expect(livingText).toContain('float beamOut = max(uBeam.z + 0.5 * uBeam.w - p.z, 0.0);');
    expect(livingText).toContain('float fromAbove = uUp.g / (uUp.g + uDown.g);');
    expect(livingText).toContain('fill *= mix(1.0, 1.0 - fromAbove * (1.0 - beamUnder * inversesqrt(beamUnder * beamUnder + beamOut * beamOut)), STONE_FILL_UNDER);');
    expect(livingText).toContain('STONE_FILL_UNDER: set.baked.fillUnderBeam.toFixed(4)');
    expect(livingText).not.toMatch(/^uniform [a-z0-9]+ [^;\n]*STONE_FILL_UNDER/m);
    // It is the fill alone that is shaded, once, before the stone's share of the lamps is taken.
    expect([...livingText.matchAll(/fill \*= mix\(/g)].length).toBe(1);
    expect(livingText.indexOf('fill *= mix(1.0, 1.0 - fromAbove')).toBeLessThan(livingText.indexOf('if (piece >= 5 && piece <= 7) { lampsTaken *= uStoneLamps; fill *= uStoneLamps; }'));
    // The rule in numbers, on the wall's own face: the beam's overhang is the plan's, the share from above the lamps' two levels'.
    const beam = plan.boxes.find((b) => b.name === 'mantel')!, breast = plan.boxes.find((b) => b.name === 'hearth')!;
    const out = beam.at[2] + beam.size[2] / 2 - (breast.at[2] + breast.size[2] / 2);
    expect(out).toBeCloseTo(0.22, 6);
    const above = set.layers.lamps.up[1] / (set.layers.lamps.up[1] + set.layers.lamps.down[1]);
    expect(above).toBeGreaterThan(0.7);
    expect(above).toBeLessThan(0.77);
    const keeps = (under: number): number => 1 - above * (1 - under / Math.sqrt(under * under + out * out));
    expect(keeps(0.08)).toBeGreaterThan(0.5);
    expect(keeps(0.08)).toBeLessThan(0.54);
    expect(keeps(0.23)).toBeGreaterThan(0.78);
    expect(keeps(0.23)).toBeLessThan(0.82);
    // Right under the beam only what comes from below is left; far under it nearly the whole. It never lightens.
    expect(keeps(1e-9)).toBeCloseTo(1 - above, 6);
    expect(keeps(5)).toBeGreaterThan(0.999);
    for (const u of [0.01, 0.05, 0.2, 0.6]) { expect(keeps(u)).toBeLessThan(1); expect(keeps(u * 1.5)).toBeGreaterThan(keeps(u)); }
  });
});
