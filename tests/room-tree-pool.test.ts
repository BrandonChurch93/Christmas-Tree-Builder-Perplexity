import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan, TREE_CLEARANCE } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The tree's pool on the plaster and the ceiling behind it (Decision (862) points 4 to 6; surfaces.treePool): where
// the wall and the ceiling are nearest the tree's lit body they take more of the tree's own baked light. The same
// light and colour as the even wash, so it goes with the strand, takes no more of the strand's hue, and beside the lamps takes the
// one share the wash takes. A rule of
// the text with no new bake, no new mesh, no uniform and no draw call. No picture is drawn here.
describe('the tree\'s pool on the plaster and the ceiling', () => {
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

  it('stands on, at the values that met the rule named before the run', () => {
    expect(set.surfaces.treePool).toEqual({ on: true, by: 0.19, from: 0.9, to: 1.4, low: 0.4, high: 1.9 });
  });

  it('is two constants on every material of the surface text, and no uniform', () => {
    const room = buildLivingRoom(plan);
    const all = materials(room);
    expect(all.length).toBeGreaterThan(10);
    for (const m of all) {
      expect(m.defines?.TREE_POOL).toBe('vec3(0.1900, 0.9000, 1.4000)');
      expect(m.defines?.TREE_POOL_UP).toBe('vec2(0.4000, 1.9000)');
    }
    expect(text).not.toMatch(/uniform\s+\w+\s+(TREE_POOL|TREE_POOL_UP|uTreePool)\b/);
    room.dispose();
  });

  it('is off by its word: a share of 0, and the even wash then stands whole', () => {
    const word = set.surfaces.treePool as { on: boolean };
    const was = word.on;
    try {
      word.on = false;
      const room = buildLivingRoom(plan);
      for (const m of materials(room)) expect(m.defines?.TREE_POOL).toBe('vec3(0.0000, 0.9000, 1.4000)');
      room.dispose();
    } finally {
      word.on = was;
    }
    expect(text).toContain('if (TREE_POOL.x > 0.0 && (uKind == 0 || uKind == 8)) {');
    expect(text.split('TREE_POOL.x > 0.0').length - 1).toBe(1);
  });

  it('is more of the tree\'s own baked light and nothing else, so it goes with the strand and keeps the wash\'s colour', () => {
    // The pool is a factor on the tree's baked layer before that layer takes the wash's colour and the strand's
    // strength, in the one line where the room's baked light is summed.
    const pool = text.indexOf('if (TREE_POOL.x > 0.0 && (uKind == 0 || uKind == 8)) {');
    const sum = text.indexOf('      + tT * uSheetRange.y * gain.y * uTreeCol * uTree * rakeT\n');
    expect(pool).toBeGreaterThan(0);
    expect(sum).toBeGreaterThan(pool);
    const block = text.slice(pool, sum);
    expect(block).toContain('tT *= 1.0 + TREE_POOL.x * (1.0 - smoothstep(TREE_POOL.y, TREE_POOL.z, toBody)) * (1.0 - underSill);');
    expect(block).not.toContain('uTreeCol');
    expect(block).not.toContain('uStrand');
    // It stands after the ceiling's and the stone's own shares of the tree's light.
    expect(pool).toBeGreaterThan(text.indexOf('tT *= uPlaceKeeps.x * uCeilingTakes.x'));
  });

  it('is counted from the tree\'s lit body, the trunk\'s line between two heights, and is gone at its reach', () => {
    expect(text).toContain('float toBody = length(p - vec3(uTreeAt.x, clamp(p.y, TREE_POOL_UP.x, TREE_POOL_UP.y), uTreeAt.z));');
    const pool = set.surfaces.treePool;
    // The nearest wall stands a clearance from the trunk: inside the reach and past the whole share's edge, so the
    // wall takes a pool and no flat patch.
    expect(TREE_CLEARANCE).toBeGreaterThan(pool.from);
    expect(TREE_CLEARANCE).toBeLessThan(pool.to);
    expect(pool.low).toBeLessThan(pool.high);
    expect(pool.high).toBeLessThan(2.7);
  });

  it('takes the one share of the tree\'s light beside the lamps, as the wash does, and none under the sill\'s board', () => {
    // The pool multiplies the tree's baked layer, which the sum weighs by the tree's gain (gain.y, the one share
    // beside lamps): it names no share of its own.
    const pool = text.indexOf('if (TREE_POOL.x > 0.0 && (uKind == 0 || uKind == 8)) {');
    const block = text.slice(pool, text.indexOf('    lit = eF * eF * uSheetRange.x', pool));
    expect(block).not.toContain('uTreeSeen');
    expect(block).not.toContain('uSheetGain');
    expect(set.baked.beside.tree).toBeLessThan(1);
    // Under the sill's board the wall keeps only a share of the tree's light by its own rule.
    expect(text).toContain('tT *= mix(1.0, UNDER_SHADE.z, underSill);');
  });
});
