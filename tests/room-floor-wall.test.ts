import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan, ROOM_SIZE, TREE_CLEARANCE } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The window wall in the boards' mirror (Decision (851) point 5; surfaces.floorMirrorWall): the polished boards
// give back the pale plaster between the skirting's top and the underside of the sill's board, by the wall's own
// light at the place the mirrored line of sight meets it. A third body beside the tree and the fire, with no new
// bake, no new mesh, no uniform and no draw call. No picture is drawn here.
describe('the window wall in the boards\' mirror', () => {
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
  const block = text.slice(text.indexOf('if (uKind == 1 && FLOOR_MIRROR.x + FLOOR_MIRROR.y > 0.0) {'), text.indexOf('// The floor\'s sheen: seen low, polished boards give back the warm room'));

  it('stands on at a share of 1: what the polish gives by its slant, and no fitted share beside it', () => {
    expect(set.surfaces.floorMirrorWall).toEqual({ on: true, share: 1 });
  });

  it('is two constants on every material of the surface text, and no uniform', () => {
    const room = buildLivingRoom(plan);
    const all = materials(room);
    expect(all.length).toBeGreaterThan(10);
    const corner = plan.boxes.find((b) => b.name === 'bookshelf right')!;
    // The right case stands in the corner of the window wall, so the wall starts at its front and its crown.
    expect(corner.at[0] + corner.size[0] / 2).toBeGreaterThan(ROOM_SIZE.width - set.surfaces.board);
    const from = corner.at[2] + corner.size[2] / 2 + 0.06;
    for (const m of all) {
      expect(m.defines?.FLOOR_WALL).toBe(`vec4(1.0000, ${set.skirting.high.toFixed(4)}, ${TREE_CLEARANCE.toFixed(4)}, ${from.toFixed(4)})`);
      expect(m.defines?.FLOOR_WALL_PAINT).toBe(`vec3(${set.surfaces.plaster.map((c) => c.toFixed(4)).join(', ')})`);
    }
    expect(text).not.toMatch(/uniform\s+\w+\s+(FLOOR_WALL|FLOOR_WALL_PAINT|uFloorWall)\b/);
    room.dispose();
  });

  it('is off by its word: a share of 0, and the text then draws nothing of it', () => {
    const word = set.surfaces.floorMirrorWall as { on: boolean };
    const was = word.on;
    try {
      word.on = false;
      const room = buildLivingRoom(plan);
      for (const m of materials(room)) expect(String(m.defines?.FLOOR_WALL).startsWith('vec4(0.0000, ')).toBe(true);
      room.dispose();
    } finally {
      word.on = was;
    }
    expect(block).toContain('if (uBaked > 0.5 && FLOOR_WALL.x > 0.0 && back.x > 0.0001) {');
    expect(text.split('FLOOR_WALL.x > 0.0').length - 1).toBe(1);
  });

  it('lies inside the mirror\'s own lines, so Low, which draws no mirror, draws none of it', () => {
    // The mirror's strengths are set to nothing on the floor at Low (tests/room-floor-mirror.test.ts); the wall's
    // lines stand inside the same braces and are not reached there.
    expect(block.length).toBeGreaterThan(1000);
    expect(block).toContain('FLOOR_WALL_PAINT');
    expect(text.split('FLOOR_WALL_PAINT').length - 1).toBe(4);
    const room = buildLivingRoom(plan);
    room.setQuality('low');
    const floor = materials(room).find((m) => m.name === 'room floor')!;
    expect(floor.defines?.FLOOR_MIRROR).toBe('vec4(0.0000, 0.0000, 0.0500, 0.0400)');
    room.dispose();
  });

  it('gives back the plaster between the skirting and the sill only, by the wall\'s own light at that place', () => {
    // Where the mirrored line of sight meets the window wall, and how far past the band it lies: under the
    // skirting's top, over the sill's underside, before the case in the corner, past the wall's far end.
    expect(block).toContain('float toWall = (uRoom.x - p.x) / back.x;');
    expect(block).toContain('float pastWall = max(max(FLOOR_WALL.y - atWall.y, atWall.y - UNDER_SILL.z), max(FLOOR_WALL.w - atWall.z, atWall.z - uRegSize[4].x));');
    // The wall's four baked layers, read off the sheets at the wall's own place (the right wall is the fifth
    // baked piece), by the same weights and colours as the wall is drawn with.
    expect(block).toContain('vec2 stWall = (uRegSheet[4] + clamp(vec2(dot(dWall, uRegU[4]), dot(dWall, uRegV[4])), vec2(0.0), uRegSize[4])) / uSheetSide;');
    for (const sheet of ['uSheetFire', 'uSheetTree', 'uSheetLamps', 'uSheetWindow']) expect(block).toContain(`texture2D(${sheet}, stWall).rgb`);
    expect(block).toContain('+ wT * wT * mix(1.0, UNDER_SHADE.z, underWall) * uSheetRange.y * gain.y * uTreeCol * uTree');
    expect(block).toContain('+ wL * wL * uSheetRange.z * gain.z * uSheetLampTint * uLamps');
    expect(block).toContain('+ wW * wW * uSheetRange.w * gain.w * (uWinCol / max(uWinCol.b, 0.001)) * uWindow');
    // The lamps' light come round, as the plaster takes it, and the shade of the sill's board.
    expect(block).toContain('+ uLampFillTint * uLamps * uFillPlaster.x * mix(uFillPlaster.y, 1.0, clamp(wallUp / uRoom.y, 0.0, 1.0)) * mix(1.0, cornerWall, uFillPlaster.z);');
    expect(block).toContain('wall *= mix(1.0, mix(1.0 - UNDER_SHADE.x, 1.0, smoothstep(0.0, UNDER_SHADE.y, UNDER_SILL.z - wallUp)), underWall);');
    // The sill's underside stands over the skirting's top, so there is a band to give back.
    const sill = plan.openings.find((o) => o.wall === 'right')!.sill - 0.04;
    expect(sill).toBeGreaterThan(set.skirting.high + 0.2);
  });

  it('is hidden by the armchair, and by the tree with its base and its gifts', () => {
    expect(text).toContain('float throughChair(vec3 a, vec3 b, float foot) {');
    expect(block).toContain('float pastChair = uChairAt.z > 0.0 ? 1.0 - smoothstep(0.0, softWall, throughChair(p, atWall, 0.0)) : 1.0;');
    expect(block).toContain('float pastTrunk = 1.0 - smoothstep(0.0, 0.3, toTree) * step(toTree, toWall) * (1.0 - smoothstep(-softTree, softTree, length(atTree.xz - uTreeAt.xz) - FLOOR_WALL.z));');
    expect(block).toContain('spec += wall * FLOOR_WALL_PAINT * (FLOOR_WALL.x * gives * inBoard * pastChair * pastTrunk * (1.0 - smoothstep(-softWall, softWall, pastWall)));');
    // The older gleam of the window on the boards keeps its own lines for the chair.
    expect(text).toContain('lap *= 1.0 - smoothstep(0.0, uChairTall.z, through * length(way));');
  });

  it('leaves at the skirting dark the boards within reach of it, by the measure of the hero lens', () => {
    // A board gives back the wall where its mirrored line climbs over the skirting's top before the wall. From
    // an eye 1.03 m up and 5 m off, the line climbs 0.206 m in a metre: the boards nearer the wall than 0.73 m
    // give back the skirting, which is nothing, and the band runs to the sill's underside 2.48 m from the wall.
    const climbs = 1.03 / 5;
    expect(set.skirting.high / climbs).toBeCloseTo(0.728, 2);
    const sill = plan.openings.find((o) => o.wall === 'right')!.sill - 0.04;
    expect(sill / climbs).toBeCloseTo(2.476, 2);
  });
});
