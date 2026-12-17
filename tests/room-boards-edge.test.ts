import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The boards at the foot of the tree (Decisions (862) point 8, (875) point 9 and (890) point 4): the board's eased
// edge (surfaces.boardsMap.edge), drawn by its own width on the screen and not at Low; and the floor's colour less
// red at the same light. The tone from board to board was tried at 0.9 and went back to 0.7: by eye at the near
// view the light boards stood as stripes beside the dark, wider than the approved's spread. No picture is drawn here.
describe('the boards\' eased edge and their colour', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const word = roomSettings.living.surfaces.boardsMap.edge as { on: boolean };
  const materials = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial[] => {
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    return [...seen];
  };
  const DRAWN = 'vec3(0.0120, 0.3000, 0.6000)';
  const OFF = 'vec3(0.0120, 0.0000, 0.0000)';
  const seen = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

  it('stands on, at the numbers of its drawing', () => {
    expect(roomSettings.living.surfaces.boardsMap.edge).toEqual({ on: true, wide: 0.012, dark: 0.3, dull: 0.6 });
    expect(roomSettings.living.surfaces.boardsMap.tone).toBe(0.7);
  });

  it('is one constant on every material of the surface text, and no uniform', () => {
    const all = materials(buildLivingRoom(plan));
    expect(all.length).toBeGreaterThan(10);
    for (const m of all) expect(m.defines?.BOARDS_EDGE).toBe(DRAWN);
    expect(text).not.toMatch(/uniform\s+\w+\s+(BOARDS_EDGE|uBoardsEdge)\b/);
  });

  it('is drawn by its own width on the screen: none at two pixels of the picture or less, whole at four, and it turns no face', () => {
    expect(text).toContain('float eased = smoothstep(2.0, 4.0, BOARDS_EDGE.x / max(length(vec2(dFdx(p.x), dFdy(p.x))), 0.0000001)) * (1.0 - smoothstep(0.0, BOARDS_EDGE.x, toSeam.x));');
    // It takes the wood's light and its polish at the seam and nothing else: no normal is read or written in it.
    expect(text).toContain('        albedo *= 1.0 - BOARDS_EDGE.y * eased;\n        gloss *= 1.0 - BOARDS_EDGE.z * eased;\n        sheen *= 1.0 - BOARDS_EDGE.z * eased;\n');
    expect(text.split('BOARDS_EDGE.y * eased').length - 1).toBe(1);
    expect(text.split('BOARDS_EDGE.z * eased').length - 1).toBe(2);
  });

  it('is off by its word: it takes no light and no polish, and the text draws nothing of it', () => {
    const was = word.on;
    word.on = false;
    try {
      for (const m of materials(buildLivingRoom(plan))) expect(m.defines?.BOARDS_EDGE).toBe(OFF);
    } finally {
      word.on = was;
    }
    expect(text).toContain('if (BOARDS_EDGE.y > 0.0) {');
  });

  it('is not drawn at Low, which keeps the boards as they stood, and is drawn at Medium and High', () => {
    const room = buildLivingRoom(plan);
    const all = materials(room);
    const floor = all.find((m) => m.name === 'room floor');
    if (!floor) throw new Error('the room has no floor material');
    const steps: ['high' | 'medium' | 'low', string][] = [['high', DRAWN], ['low', OFF], ['medium', DRAWN], ['low', OFF]];
    for (const [level, value] of steps) {
      room.setQuality(level);
      expect(floor.defines?.BOARDS_EDGE).toBe(value);
    }
  });

  it('has the floor less red against green, by about a tenth, at the light it had', () => {
    // Read at the hero lens between the gifts and the rug the boards stood at red over green 2.37 lit and 2.49 with
    // the lamps out, where the approved room has 1.98 and 2.24. The colour is worked so the lamps-out read comes to
    // the approved's and does not pass under it.
    const was = [0.062, 0.034, 0.02];
    const now = roomSettings.living.surfaces.floor;
    expect(now).toEqual([0.0581, 0.0351, 0.0206]);
    expect(now[0] / now[1]).toBeCloseTo((was[0]! / was[1]!) * 0.9075, 2);
    expect(seen(now)).toBeCloseTo(seen(was), 4);
    // Blue keeps its place against green.
    expect(now[2] / now[1]).toBeCloseTo(was[2]! / was[1]!, 2);
  });
});
