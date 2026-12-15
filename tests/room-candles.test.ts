import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The mantel's four candles (roomSettings.living.candles): a pillar of wax each, of its own size, in a clear glass
// with no lid, and a small flame over the wax. Stand-ins; their light on the stone is a rule in the room's shader.
describe('the mantel\'s candles', () => {
  const set = roomSettings.living.candles;
  const plan = roomPlan('living');
  const mantel = plan.boxes.find((b) => b.name === 'mantel')!;
  const top = mantel.at[1] + mantel.size[1] / 2;
  const meshes = (room: ReturnType<typeof buildLivingRoom>, name: string): THREE.Mesh[] => {
    const found: THREE.Mesh[] = [];
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && !Array.isArray(m) && m.name === name) found.push(o as THREE.Mesh);
    });
    return found;
  };

  it('gives each candle a size of its own, and a glass that is wider and taller than its wax and its flame', () => {
    expect(set.along.length).toBe(4);
    expect(set.sticks.length).toBe(4);
    expect(set.glasses.length).toBe(4);
    for (let i = 0; i < 4; i++) {
      const [thick, tall] = set.sticks[i]!;
      const [wide, high] = set.glasses[i]!;
      expect(wide, `glass ${i}`).toBeGreaterThan(thick);
      // The flame's tip is inside the glass.
      expect(high, `glass ${i}`).toBeGreaterThan(tall + set.wick + set.blaze.tall / 2);
      // The flame's foot is over the wax, not in it.
      expect(set.wick - set.blaze.tall / 2, `flame ${i}`).toBeGreaterThanOrEqual(0);
      expect(set.blaze.wide, `flame ${i}`).toBeLessThan(thick);
    }
    // No two alike in height, as the approved has them.
    expect(new Set(set.sticks.map((s) => s[1])).size).toBe(4);
  });

  it('keeps each pair\'s light by its pair: the reach is under half the way between the pairs', () => {
    // Read at the corner lens on the second strip over the mantel: between the pairs the approved has 0.40 of
    // what it has over the pairs; ours had 0.59 at a reach of 0.24 m and has 0.53 at 0.19 m. A reach of half the way or more would light
    // the stone between the pairs as much as the stone by them.
    const between = (set.along[2]! - set.along[1]!) * mantel.size[0];
    expect(set.reach).toBeGreaterThan(0);
    expect(set.reach).toBeLessThan(between / 2);
    // The wall's stone takes the candles by a reach of its own (onStone.reach, a constant of the room's text):
    // it stands under the same bar, and the text carries the number the settings hold.
    expect(set.onStone.reach).toBeGreaterThan(0);
    expect(set.onStone.reach).toBeLessThan(between / 2);
    // The stone takes no more of a candle than all else does, a turned face keeps less than a face that looks
    // at the flame, and the mortar in its hollow keeps less than the stone.
    expect(set.onStone.share).toBeGreaterThan(0);
    expect(set.onStone.share).toBeLessThanOrEqual(1);
    expect(set.onStone.turned).toBeGreaterThanOrEqual(0);
    expect(set.onStone.turned).toBeLessThanOrEqual(0.3);
    expect(set.onStone.bed).toBeGreaterThan(0);
    expect(set.onStone.bed).toBeLessThan(1);
    const room = buildLivingRoom(plan);
    let reach = -1, colour: number[] = [];
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && !Array.isArray(m) && m.uniforms && m.uniforms.uCandleReach) {
        reach = m.uniforms.uCandleReach.value as number;
        colour = (m.uniforms.uCandleCol!.value as THREE.Vector3).toArray();
      }
    });
    expect(reach).toBe(set.reach);
    const fixed = (v: number) => v.toFixed(4);
    const stone = `vec4(${fixed(set.onStone.turned)}, ${fixed(set.onStone.bed)}, ${fixed(set.onStone.share)}, ${fixed(set.onStone.reach)})`;
    let carried = 0;
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && !Array.isArray(m) && m.uniforms && m.uniforms.uCandleReach) {
        expect(m.defines!.CANDLE_STONE, m.name).toBe(stone);
        carried++;
      }
    });
    expect(carried).toBeGreaterThan(0);
    colour.forEach((c, i) => expect(c).toBeCloseTo(set.colour[i]! * set.strength, 9));
    room.dispose();
  });

  it('tells the wall\'s stone apart inside the one rule: every other kind reads the candles\' own two numbers', () => {
    const text = readFileSync(join(__dirname, '..', 'src', 'world', 'rooms', 'living.ts'), 'utf8');
    // Only the fieldstone (13) and its mortar (19) are told apart.
    expect(text).toContain('bool walled = uKind == 13 || uKind == 19;');
    // All else: a turned face keeps 0.3, the reach is the candles' own, the strength is taken whole.
    expect(text).toContain('float turned = walled ? CANDLE_STONE.x : 0.3;');
    expect(text).toContain('float reach = walled ? CANDLE_STONE.w : uCandleReach;');
    expect(text).toContain('(walled ? CANDLE_STONE.z : 1.0)');
    // The stone's numbers are read nowhere else in the text, and are no uniform.
    expect(text.split('CANDLE_STONE.').length - 1).toBe(4);
    expect(text).not.toMatch(/uniform [a-z0-9]+ CANDLE_STONE/);
  });

  it('stands each pillar on the mantel\'s top and each flame over its own wax', () => {
    const room = buildLivingRoom(plan);
    room.group.updateMatrixWorld(true);
    const wax = meshes(room, 'room wax');
    const flames = meshes(room, 'candle flame');
    expect(wax.length).toBe(4);
    expect(flames.length).toBe(4);
    const lift = room.group.getWorldPosition(new THREE.Vector3()).y;
    for (let i = 0; i < 4; i++) {
      const [thick, tall] = set.sticks[i]!;
      const w = wax[i]!, f = flames[i]!;
      const at = w.getWorldPosition(new THREE.Vector3()), fa = f.getWorldPosition(new THREE.Vector3());
      expect(w.scale.toArray()).toEqual([thick, tall, thick]);
      // The pillar's foot is on the mantel's top; the flame's middle a wick over the pillar's top.
      expect(at.y - tall / 2 - lift).toBeCloseTo(top - (room.group.position.y - lift), 6);
      expect(fa.y - (at.y + tall / 2)).toBeCloseTo(set.wick, 6);
      expect(fa.x).toBeCloseTo(at.x, 6);
      expect(fa.z).toBeCloseTo(at.z, 6);
      expect(f.scale.toArray()).toEqual([set.blaze.wide, set.blaze.tall, set.blaze.wide]);
      // One shape for all four flames.
      expect(f.geometry).toBe(flames[0]!.geometry);
    }
    // The flame's shape: a drop of 6 sides and the two triangles of its glow's square, which alone carry a corner.
    const shape = flames[0]!.geometry;
    const halo = shape.getAttribute('aHalo').array as Float32Array;
    const corners = halo.length / 2;
    let square = 0;
    for (let k = 0; k < corners; k++) if (halo[k * 2] !== 0 || halo[k * 2 + 1] !== 0) square++;
    expect(square).toBe(6);
    expect(corners / 3).toBeLessThanOrEqual(62);
    room.dispose();
  });

  it('draws the four glasses as one mesh of walls with no lid and no floor', () => {
    const room = buildLivingRoom(plan);
    const glass = meshes(room, 'candle glass');
    expect(glass.length).toBe(1);
    const g = glass[0]!.geometry;
    const normal = g.getAttribute('normal').array as Float32Array;
    const up = g.getAttribute('aHalo').array as Float32Array;
    const at = g.getAttribute('position').array as Float32Array;
    // 14 sides, two triangles a side, four glasses.
    expect(at.length / 9).toBe(4 * 28);
    let low = Infinity, high = -Infinity;
    for (let k = 0; k < normal.length / 3; k++) {
      // A wall's normal lies flat: nothing looks up or down, so there is no lid and no floor.
      expect(normal[k * 3 + 1]).toBe(0);
      expect(up[k * 2] === 0 || up[k * 2] === 1).toBe(true);
      low = Math.min(low, at[k * 3 + 1]!);
      high = Math.max(high, at[k * 3 + 1]!);
    }
    expect(high - low).toBeCloseTo(Math.max(...set.glasses.map((s) => s[1])), 5);
    const m = glass[0]!.material as THREE.ShaderMaterial;
    expect(m.transparent).toBe(true);
    expect(m.depthWrite).toBe(false);
    expect(m.side).toBe(THREE.DoubleSide);
    expect((m.uniforms.uLook!.value as THREE.Vector4).toArray()).toEqual([set.glassLook.face, set.glassLook.edge, set.glassLook.strong, set.glassLook.dark]);
    // Seen square on the glass is nearly clear, and it never hides what is in it.
    expect(set.glassLook.face).toBeLessThanOrEqual(0.05);
    expect(set.glassLook.face + set.glassLook.strong).toBeLessThanOrEqual(1);
    expect(room.drawCalls).toBe(54);
    room.dispose();
  });

  it('puts the flames out with the lamps, and keeps the mantel\'s shade on the mantel\'s top', () => {
    const room = buildLivingRoom(plan);
    const flames = meshes(room, 'candle flame');
    room.setLamps(0);
    expect(flames.every((f) => !f.visible)).toBe(true);
    const glow = (meshes(room, 'candle glass')[0]!.material as THREE.ShaderMaterial).uniforms.uBurn as { value: number };
    expect(glow.value).toBe(0);
    room.setLamps(1);
    expect(flames.every((f) => f.visible)).toBe(true);
    expect(glow.value).toBe(1);
    room.dispose();
    const text = readFileSync(join(__dirname, '..', 'src', 'world', 'rooms', 'living.ts'), 'utf8');
    // A candle lights only what stands above the mantel's top, however tall its wax: the cut hangs on the beam.
    expect(text).toContain('smoothstep(-0.03, 0.02, p.y - uBeam.x - 0.5 * uBeam.y)');
    // The wax glows in the candles' own colour, by no facing, and only while the candles burn.
    expect(text).toContain('lit += uWaxCol * (uWaxLit.x + uWaxLit.y * glow) * uCandleLit;');
    // The glow has a peak: a stick's side looks away from its own flame, and the leftmost stick has no candle
    // on the side the page's first view sees. Mid stick it read 64 52 44 of 255 at Dark with no peak, beside
    // its neighbour's 227 red; with the peak 210 161 107. No floor: a stick is brightest by its flame.
    expect(roomSettings.living.candles.waxGlow).toEqual([0, 2, 0.06]);
    // The flame takes no random call and no timer.
    const from = text.indexOf('const CANDLE_VERTEX');
    const shaders = text.slice(from, text.indexOf('const v3 =', from));
    expect(shaders).not.toMatch(/random|Date|performance|setTimeout|setInterval/);
  });
});
