import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The boards' mirror (surfaces.floorMirror, Decisions (362), (369) and (370) point 4): the polished boards give
// back the lit tree as short upright glints and the fire's glow, broken from board to board, by rule and with
// no second drawing of the room. It reads the tree's and the fire's states, so it falls with them. Its numbers
// never change while the page runs, so they are constants of the text and add no row to any program.
describe('the boards\' mirror', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const word = roomSettings.living.surfaces.floorMirror as { on: boolean };
  const NAMES = ['FLOOR_MIRROR', 'FLOOR_LIE', 'FLOOR_BODIES', 'FLOOR_LIGHTS'] as const;
  const read = (on: boolean): Record<string, string>[] => {
    const was = word.on;
    word.on = on;
    try {
      const room = buildLivingRoom(plan);
      const seen = new Set<THREE.ShaderMaterial>();
      room.group.traverse((o) => {
        const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
        if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
      });
      return [...seen].map((m) => m.defines as Record<string, string>);
    } finally {
      word.on = was;
    }
  };

  it('stands on when pushed, at the numbers of the third drawing', () => {
    expect(roomSettings.living.surfaces.floorMirror).toEqual({
      on: true, tree: 0.6, fire: 0.3, soft: 0.05, straight: 0.04, lean: 0.07, uneven: 0.45,
      treeFoot: 0.25, treeTop: 2.15, treeWide: 0.6, fireWide: 0.22,
      streak: { room: 0.09, thin: 0.26, drawn: 0.4, wash: 0.1 },
    });
  });

  it('leaves the floor\'s older gleam where it stood', () => {
    expect(roomSettings.living.surfaces.floorGloss).toBe(0.395);
    expect(roomSettings.living.surfaces.floorGleamNarrow).toBe(16);
  });

  it('is four constants on every material of the surface text, and no uniform', () => {
    const on = read(true);
    expect(on.length).toBeGreaterThan(10);
    for (const defines of on) {
      expect(defines.FLOOR_MIRROR).toBe('vec4(0.6000, 0.3000, 0.0500, 0.0400)');
      expect(defines.FLOOR_LIE).toBe('vec2(0.0700, 0.4500)');
      expect(defines.FLOOR_BODIES).toBe('vec4(0.2500, 2.1500, 0.6000, 0.2200)');
      expect(defines.FLOOR_LIGHTS).toBe('vec4(0.0900, 0.2600, 0.4000, 0.1000)');
    }
    for (const name of NAMES) expect(text).not.toMatch(new RegExp(`uniform\\s+\\w+\\s+${name}\\b`));
    expect(text).not.toMatch(/uniform\s+\w+\s+uFloorMirror/);
  });

  it('is off by its word: no strength, no lean, every board\'s polish the mean', () => {
    for (const defines of read(false)) {
      expect(defines.FLOOR_MIRROR).toBe('vec4(0.0000, 0.0000, 0.0500, 0.0400)');
      expect(defines.FLOOR_LIE).toBe('vec2(0.0000, 0.0000)');
    }
    // The text draws nothing of it where both strengths are 0, and a board's own polish is the mean times one.
    expect(text).toContain('if (uKind == 1 && FLOOR_MIRROR.x + FLOOR_MIRROR.y > 0.0) {');
    expect(text.split('(1.0 + FLOOR_LIE.y * (2.0 * boardOwn.y - 1.0))').length - 1).toBe(3);
  });

  it('falls with the tree and with the fire', () => {
    // The tree's share is times the tree's state and the fire's times the fire's state and its mouth.
    expect(text).toContain('(FLOOR_LIGHTS.w + streaks) * uTree);');
    expect(text).toContain('* mouth * uFire * waver);');
    // The boards alone: no other kind draws it.
    expect(text.split('FLOOR_MIRROR.x + FLOOR_MIRROR.y').length - 1).toBe(1);
  });
});
