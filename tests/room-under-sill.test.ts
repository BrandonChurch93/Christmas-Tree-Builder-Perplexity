import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan, ROOM_SIZE } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The wall under the window's sill (Decision (813) point 6), with no new bake: the plaster under the sill's board
// keeps a share of the tree's baked light, the board throws a short shade on it, and one plain skirting board in the
// frame's paint runs along the window's wall at the floor. Constants of the text, no uniform, no draw call more.
describe('the wall under the window\'s sill', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const set = roomSettings.living;
  const materials = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial[] => {
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    return [...seen];
  };

  it('stands at the numbers of its one solve', () => {
    // treeKeeps was solved once on the lamps out read of the box under the sill at the hero lens (0.182 on the
    // approved 0.182; lit it then read 0.223 on 0.222). Before: 0.276 and 0.259.
    expect(set.underSill).toEqual({ dark: 0.45, reach: 0.1, treeKeeps: 0.71, feather: 0.1 });
    expect(set.skirting).toEqual({ high: 0.15, proud: 0.02 });
  });

  it('is two constants on every material of the surface text, at the drawn window\'s board, and no uniform', () => {
    const room = buildLivingRoom(plan);
    const all = materials(room);
    expect(all.length).toBeGreaterThan(10);
    const o = plan.openings.find((k) => k.wall === 'right')!;
    const by = set.windowNearer.on ? set.windowNearer.by : 0;
    const where = `vec3(${(o.from - by - 0.03).toFixed(4)}, ${(o.to - by + 0.03).toFixed(4)}, ${(o.sill - 0.04).toFixed(4)})`;
    for (const m of all) {
      expect(m.defines?.UNDER_SILL).toBe(where);
      expect(m.defines?.UNDER_SHADE).toBe('vec4(0.4500, 0.1000, 0.7100, 0.1000)');
    }
    expect(text).not.toMatch(/uniform\s+\w+\s+(UNDER_SILL|UNDER_SHADE|uUnderSill|uUnderShade)\b/);
    room.dispose();
  });

  it('follows the window when the word that draws it nearer the tree is set off', () => {
    const word = set.windowNearer as { on: boolean };
    const was = word.on;
    try {
      word.on = false;
      const room = buildLivingRoom(plan);
      const o = plan.openings.find((k) => k.wall === 'right')!;
      expect(materials(room)[0]!.defines?.UNDER_SILL).toBe(`vec3(${(o.from - 0.03).toFixed(4)}, ${(o.to + 0.03).toFixed(4)}, ${(o.sill - 0.04).toFixed(4)})`);
      room.dispose();
    } finally {
      word.on = was;
    }
  });

  it('shades the plaster of the window\'s wall only, under the board only, and takes the tree\'s light alone', () => {
    expect(text).toContain('float underSill = uKind == 0 && an.x > 0.6 && p.x > uRoom.x * 0.5 && p.y < UNDER_SILL.z');
    expect(text).toContain('tT *= mix(1.0, UNDER_SHADE.z, underSill);');
    expect(text).toContain('lit *= mix(1.0, mix(1.0 - UNDER_SHADE.x, 1.0, smoothstep(0.0, UNDER_SHADE.y, UNDER_SILL.z - p.y)), underSill);');
    // The fire's, the lamps' and the window's baked light are not taken under the sill.
    expect(text).not.toMatch(/t[WL] \*= mix\(1\.0, UNDER_SHADE/);
    // The board's shade is a shade and no light, and it ends well over the floor.
    expect(set.underSill.dark).toBeGreaterThan(0);
    expect(set.underSill.dark).toBeLessThan(1);
    expect(set.underSill.treeKeeps).toBeGreaterThan(0);
    expect(set.underSill.treeKeeps).toBeLessThanOrEqual(1);
    const o = plan.openings.find((k) => k.wall === 'right')!;
    expect(set.underSill.reach).toBeLessThan((o.sill - 0.04 - set.skirting.high) / 2);
  });

  it('draws the skirting as one box of the window\'s own paint, from the bookcase\'s front to the open front', () => {
    const room = buildLivingRoom(plan);
    let paint: THREE.Mesh | undefined;
    room.group.traverse((k) => {
      if (k.name === 'window view (stand-in)') for (const c of k.children) if (c.name === 'darkPaint') paint = c as THREE.Mesh;
    });
    expect(paint).toBeDefined();
    const at = paint!.geometry.getAttribute('position');
    const { width, depth } = ROOM_SIZE;
    const bookcase = plan.boxes.find((b) => b.name === 'bookshelf right')!;
    const front = bookcase.at[2] + bookcase.size[2] / 2;
    const found: number[][] = [];
    for (let i = 0; i < at.count; i += 36) {
      const lo = [Infinity, Infinity, Infinity];
      const hi = [-Infinity, -Infinity, -Infinity];
      for (let j = i; j < i + 36; j++) {
        const v = [at.getX(j), at.getY(j), at.getZ(j)];
        for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a]!, v[a]!); hi[a] = Math.max(hi[a]!, v[a]!); }
      }
      if (lo[1]! < 0.001 && hi[2]! - lo[2]! > 2) found.push([...lo, ...hi]);
    }
    expect(found.length).toBe(1);
    const [x0, y0, z0, x1, y1, z1] = found[0]!;
    // The mesh's own places are counted from the tree's foot, as the room's are.
    const [tx, tz] = plan.tree;
    expect(x0).toBeCloseTo(width - set.skirting.proud - tx, 5);
    expect(x1).toBeCloseTo(width - tx, 5);
    expect(y0).toBeCloseTo(0, 5);
    expect(y1).toBeCloseTo(set.skirting.high, 5);
    expect(z0).toBeCloseTo(front - tz, 5);
    expect(z1).toBeCloseTo(depth - tz, 5);
    // Under the sill's board, and behind the drapes, which hang 0.05 m and more into the room.
    const o = plan.openings.find((k) => k.wall === 'right')!;
    expect(set.skirting.high).toBeLessThan(o.sill - 0.04);
    expect(set.skirting.proud).toBeLessThan(0.05);
    room.dispose();
  });
});
