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
  const NAMES = ['FLOOR_MIRROR', 'FLOOR_LIE', 'FLOOR_EDGE', 'FLOOR_BODIES', 'FLOOR_LIGHTS'] as const;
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

  it('stands on when pushed, at the numbers of the fourth drawing', () => {
    // Decisions (374) point 3 and (377): the tree's glints take the board's tone, lie over twice the width at a
    // lower strength, and fade before a seam over a measure of the board and not of the picture.
    expect(roomSettings.living.surfaces.floorMirror).toEqual({
      on: true, tree: 0.5, fire: 0.3, soft: 0.05, straight: 0.04, lean: 0.07, uneven: 0.45, tint: 0.55, seam: [0.01, 1],
      treeFoot: 0.25, treeTop: 2.15, treeWide: 1.2, fireWide: 0.22,
      streak: { room: 0.09, thin: 0.26, drawn: 0.4, wash: 0.1 },
    });
  });

  it('leaves the floor\'s older gleam where it stood', () => {
    expect(roomSettings.living.surfaces.floorGloss).toBe(0.395);
    expect(roomSettings.living.surfaces.floorGleamNarrow).toBe(16);
  });

  it('is five constants on every material of the surface text, and no uniform', () => {
    const on = read(true);
    expect(on.length).toBeGreaterThan(10);
    for (const defines of on) {
      expect(defines.FLOOR_MIRROR).toBe('vec4(0.5000, 0.3000, 0.0500, 0.0400)');
      expect(defines.FLOOR_LIE).toBe('vec3(0.0700, 0.4500, 0.5500)');
      expect(defines.FLOOR_EDGE).toBe('vec2(0.0100, 1.0000)');
      expect(defines.FLOOR_BODIES).toBe('vec4(0.2500, 2.1500, 1.2000, 0.2200)');
      expect(defines.FLOOR_LIGHTS).toBe('vec4(0.0900, 0.2600, 0.4000, 0.1000)');
    }
    for (const name of NAMES) expect(text).not.toMatch(new RegExp(`uniform\\s+\\w+\\s+${name}\\b`));
    expect(text).not.toMatch(/uniform\s+\w+\s+uFloorMirror/);
  });

  it('is off by its word: no strength, no lean, every board\'s polish the mean', () => {
    for (const defines of read(false)) {
      expect(defines.FLOOR_MIRROR).toBe('vec4(0.0000, 0.0000, 0.0500, 0.0400)');
      expect(defines.FLOOR_LIE).toBe('vec3(0.0000, 0.0000, 0.5500)');
    }
    // The text draws nothing of it where both strengths are 0, and a board's own polish is the mean times one.
    expect(text).toContain('if (uKind == 1 && FLOOR_MIRROR.x + FLOOR_MIRROR.y > 0.0) {');
    expect(text.split('(1.0 + FLOOR_LIE.y * (2.0 * boardOwn.y - 1.0))').length - 1).toBe(3);
  });

  it('falls with the tree and with the fire', () => {
    // The tree's share is times the tree's state and the fire's times the fire's state and its mouth.
    expect(text).toContain('(FLOOR_LIGHTS.w + streaks) * uTree);');
    // The mirror reads the board's face as built and the board's own lean, not the normal the grain has turned;
    // a glint's fade to the seam is told in metres of the board, with a pixel as its least.
    expect(text).toContain('vec3 lie = normalize(vec3(boardFace.x + FLOOR_LIE.x * (2.0 * boardOwn.x - 1.0), boardFace.y, boardFace.z));');
    expect(text).toContain('float inBoard = smoothstep(0.0, 1.0, min(boardIn.y / FLOOR_EDGE.x, boardIn.x / FLOOR_EDGE.y));');
    expect(text).toContain('streaks *= smoothstep(0.0, 0.15, min(fract(column), 1.0 - fract(column)));');
    expect(text).toContain('* mouth * uFire * waver);');
    // The boards alone: no other kind draws it.
    expect(text.split('FLOOR_MIRROR.x + FLOOR_MIRROR.y').length - 1).toBe(1);
  });
});
