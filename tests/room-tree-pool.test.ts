import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan, TREE_CLEARANCE } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The tree's pool on the plaster and the ceiling behind it (Decision (862) points 4 to 6; surfaces.treePool): where
// the wall and the ceiling are nearest the tree's lit body they take more of the tree's own baked light. The same
// light and colour as the even wash, so it goes with the strand and takes no more of the strand's hue. Beside the
// lamps it leaves the wash's one share by its own number, beside (Decision (867) point 3): 1, as strong as with the
// lamps out; 0, the wash's share, as pushed at eca79f3d. A rule of the text with no new bake, no new mesh, no
// uniform and no draw call. No picture is drawn here.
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
    expect(set.surfaces.treePool).toEqual({ on: true, by: 0.19, from: 0.9, to: 1.4, low: 0.4, high: 1.9, beside: 1 });
  });

  it('is two constants on every material of the surface text, and no uniform', () => {
    const room = buildLivingRoom(plan);
    const all = materials(room);
    expect(all.length).toBeGreaterThan(10);
    for (const m of all) {
      expect(m.defines?.TREE_POOL).toBe('vec3(0.1900, 0.9000, 1.4000)');
      expect(m.defines?.TREE_POOL_UP).toBe('vec3(0.4000, 1.9000, 1.0000)');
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
    expect(block).toContain('float pool = TREE_POOL.x * (1.0 - smoothstep(TREE_POOL.y, TREE_POOL.z, toBody)) * (1.0 - underSill);');
    expect(block).toContain('      tT *= 1.0 + pool;\n');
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

  it('leaves the wash\'s one share beside the lamps by its own number, in one guarded line, and lays none under the sill\'s board', () => {
    // Decision (867) point 3: beside the lamps the pool takes the tree at the lamps-out weight (beside 1). It is the
    // one place on a baked face that takes more of the tree than the wall round it, no further than treePool.to
    // from the trunk's line. The share it divides out is the tree's (and on the ceiling its place's too), named once.
    const pool = text.indexOf('if (TREE_POOL.x > 0.0 && (uKind == 0 || uKind == 8)) {');
    const block = text.slice(pool, text.indexOf('    lit = eF * eF * uSheetRange.x', pool));
    expect(block).toContain('      if (TREE_POOL_UP.z > 0.0) pool *= mix(1.0, 1.0 / max(uTreeSeen * (uKind == 8 ? uPlaceKeeps.x : 1.0), 0.05), TREE_POOL_UP.z);\n');
    expect(block.split('uTreeSeen').length - 1).toBe(1);
    expect(block).not.toContain('uSheetGain');
    expect(set.surfaces.treePool.beside).toBeGreaterThanOrEqual(0);
    expect(set.surfaces.treePool.beside).toBeLessThanOrEqual(1);
    expect(set.baked.beside.tree).toBeLessThan(1);
    // Under the sill's board the wall keeps only a share of the tree's light by its own rule.
    expect(text).toContain('tT *= mix(1.0, UNDER_SHADE.z, underSill);');
  });

  it('at beside 0 drops the guarded line, so the pool is the one pushed at eca79f3d', () => {
    // The pin of Decision (867) point 3 (iii), of the second kind: the text is not eca79f3d's to the letter (it
    // holds the guarded line and a third number in TREE_POOL_UP), but at beside 0 that number is 0, the line is
    // not taken, and what is left is that head's arithmetic: tT times 1 plus the pool. MEASURED once by hand at
    // the hero lens, lit and lamps out, on a build with beside 0: 0 pixels differ from eca79f3d's. Not drawn here.
    const pool = set.surfaces.treePool as { beside: number };
    const was = pool.beside;
    try {
      pool.beside = 0;
      const room = buildLivingRoom(plan);
      for (const m of materials(room)) expect(m.defines?.TREE_POOL_UP).toBe('vec3(0.4000, 1.9000, 0.0000)');
    } finally {
      pool.beside = was;
    }
  });
});
