import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The plaster's tooth as relief (Decisions (919) point 6, (928) point 5 and (933); surfaces.plasterNear.relief): where
// the tooth draws, a grain's flank toward the room's near lights is lit more and the one from them less. A rule of
// the text behind a word, at High and Medium and not at Low; no uniform, no bake, no mesh, no draw call. No picture
// is drawn here: the pictures and their readings are told in the commit.
describe('the plaster\'s tooth as relief', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const word = roomSettings.living.surfaces.plasterNear.relief as { on: boolean };
  // The word as this head holds it: on, since the lead's eye passed the sheet (Decision (938) point 3).
  const WORD_ON_BY_DEFAULT = true;
  const DEFAULT = WORD_ON_BY_DEFAULT ? '1' : '0';
  const materials = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial[] => {
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    return [...seen];
  };
  const named = (room: ReturnType<typeof buildLivingRoom>, name: string): THREE.ShaderMaterial => {
    const m = materials(room).find((one) => one.name === name);
    if (!m) throw new Error(`the room has no material named ${name}`);
    return m;
  };

  it('stands at the values of its second drawing, its word as the lead ruled it', () => {
    expect(roomSettings.living.surfaces.plasterNear.relief).toEqual({ on: WORD_ON_BY_DEFAULT, fine: 0.05, coarse: 0.025, rake: 2 });
  });

  it('is two constants on every material of the surface text, and no uniform', () => {
    const room = buildLivingRoom(plan);
    const all = materials(room);
    expect(all.length).toBeGreaterThan(10);
    for (const m of all) {
      expect(m.defines?.PLASTER_RELIEF_ON).toBe(DEFAULT);
      expect(m.defines?.PLASTER_RELIEF).toBe('vec3(0.0500, 0.0250, 2.0000)');
    }
    expect(text).not.toMatch(/uniform\s+\w+\s+PLASTER_RELIEF/);
    expect(text).not.toMatch(/uniform\s+\w+\s+uPlasterRelief\b/);
    expect(text).not.toMatch(/uniform\s+\w+\s+uTooth/);
    room.dispose();
  });

  it('stands whole inside its guard, so that off by its word the text is as it stood', () => {
    // Four guarded places: the rule of one light, the number the tooth hands to the light, the tooth, the light.
    expect(text.split('#if PLASTER_RELIEF_ON\n').length - 1).toBe(4);
    // The tooth as it stood is the guard's other branch, to the letter.
    const tooth = text.slice(text.indexOf('        float fineIs = wrapNoise(fineAt), coarseIs = wrapNoise(coarseAt);'));
    const other = tooth.slice(tooth.indexOf('#else\n') + 6, tooth.indexOf('#endif\n'));
    expect(other).toBe('        albedo *= 1.0 + PLASTER_TOOTH.x * fineSeen * (2.0 * wrapNoise(fineAt) - 1.0) + PLASTER_TOOTH.z * coarseSeen * (2.0 * wrapNoise(coarseAt) - 1.0);\n');
    // Every line that names the relief's number or the rule of one light lies between a guard and its end.
    let inside = false;
    for (const line of text.slice(text.indexOf('precision highp float;'), text.indexOf('const OUTSIDE = ')).split('\n')) {
      if (line === '#if PLASTER_RELIEF_ON') inside = true;
      else if (line === '#else' || line === '#endif') inside = false;
      else if (/toothRelief|toothSide|PLASTER_RELIEF\b/.test(line)) expect(inside, line).toBe(true);
    }
  });

  it('takes the five near lights the rule lights hold, and none of its own', () => {
    expect(text.split('toothSide(').length - 1).toBe(6);
    expect(text).toContain('toothSide(vec3(uTreeAt.x, clamp(p.y, TREE_POOL_UP.x, TREE_POOL_UP.y), uTreeAt.z), dot(uTreeCol, weigh) * uTree, 0.5, p, n, along, full);');
    expect(text).toContain('toothSide(uLampAt[0], dot(uLampCol[0], weigh) * uLamps, 0.3, p, n, along, full);');
    expect(text).toContain('toothSide(uLampAt[1], dot(uLampCol[1], weigh) * uLamps, 0.3, p, n, along, full);');
    expect(text).toContain('toothSide(uFireAt, dot(uFireCol, weigh) * uFire, 0.25, p, n, along, full);');
    expect(text).toContain('toothSide(uWinAt, dot(uWinCol, weigh) * uWindow, 0.2, p, n, along, full);');
  });

  it('lights a flank whose height falls toward the light, and leaves the mean where it was', () => {
    // The grain's height is read half a grain toward the light; where it is lower there, the flank faces the light.
    expect(text).toContain('toothRelief = -2.0 * min(steep, PLASTER_RELIEF.z) * (PLASTER_RELIEF.x * fineSeen * (wrapNoise(fineAt + fineStep) - fineIs) + PLASTER_RELIEF.y * coarseSeen * (wrapNoise(coarseAt + coarseStep) - coarseIs));');
    // The step is turned as each grain is turned, so that it lies along the wall toward the light in the grain's own frame.
    expect(text).toContain('vec2 fineStep = 0.5 * vec2(0.799 * lean.x - 0.602 * lean.y, 0.602 * lean.x + 0.799 * lean.y);');
    expect(text).toContain('vec2 coarseStep = 0.5 * vec2(0.921 * lean.x + 0.391 * lean.y, 0.921 * lean.y - 0.391 * lean.x);');
    // It multiplies the plaster's light after the sum of the bake's four lights and the fill, and nowhere else.
    expect(text.split('lit *= 1.0 + toothRelief;').length - 1).toBe(1);
    expect(text.split('toothRelief').length - 1).toBe(3);
  });

  it('is drawn at High and Medium and not at Low, on the wall and the ceiling alone', () => {
    const steps: ['high' | 'medium' | 'low', string][] = [['high', '1'], ['low', '0'], ['medium', '1'], ['low', '0'], ['high', '1']];
    const was = word.on;
    word.on = true;
    try {
      const room = buildLivingRoom(plan);
      const wall = named(room, 'room plaster'), ceiling = named(room, 'room ceiling'), floor = named(room, 'room floor');
      expect(wall.defines?.PLASTER_RELIEF_ON).toBe('1');
      for (const [level, value] of steps) {
        const before = [wall.version, ceiling.version, floor.version];
        const stood = wall.defines?.PLASTER_RELIEF_ON;
        room.setQuality(level);
        expect(wall.defines?.PLASTER_RELIEF_ON, level).toBe(value);
        expect(ceiling.defines?.PLASTER_RELIEF_ON, level).toBe(value);
        // The program is made again only when the word changes.
        expect(wall.version - before[0]!, level).toBe(stood === value ? 0 : 1);
        expect(ceiling.version - before[1]!, level).toBe(stood === value ? 0 : 1);
        expect(floor.defines?.PLASTER_RELIEF_ON, level).toBe('1');
      }
      room.dispose();
    } finally {
      word.on = was;
    }
  });

  it('with its word off no level makes a program again for it', () => {
    const iron = roomSettings.living.curtain.iron as { on: boolean };
    const was = word.on;
    const ironWas = iron.on;
    // Restated when the fire irons went on by default (Decision (959) point 6): they wear the rod's guard, so
    // "the rod's iron off" now takes their word off too.
    const irons = roomSettings.living.fireIrons as { on: boolean };
    const ironsWas = irons.on;
    // Restated again when the drapes' near thread went on by default (Decision (968) point 4): the linen's
    // program is made again on entering or leaving High by the thread's own word
    // (tests/room-drape-thread-near.test.ts holds that rule), so that word is taken off here too.
    const thread = roomSettings.living.curtain.threadNear as { on: boolean };
    const threadWas = thread.on;
    // And again when the drapes' hem went on by default (Decision (972) point 5): the same program, the same change.
    const hem = roomSettings.living.curtain.hem as { on: boolean };
    const hemWas = hem.on;
    hem.on = false;
    // And again when the hearth stone's sheet went on by default (Decision (993) point 3): the stones' program
    // is made again on entering or leaving High by the sheet's own word (tests/room-hearth-sheet.test.ts).
    const flags = roomSettings.living.stone.flagSheet as { on: boolean };
    const flagsWas = flags.on;
    flags.on = false;
    word.on = false;
    iron.on = false;
    irons.on = false;
    thread.on = false;
    try {
      const room = buildLivingRoom(plan);
      const wall = named(room, 'room plaster'), ceiling = named(room, 'room ceiling');
      // What three tests said before the relief went on by default (room-finer, room-boards-finer and
      // room-floor-mirror, Decision (942) point 2): with the relief's word off, and the rod's iron off, a change
      // of level makes no material again but the floor's.
      const others = materials(room).filter((m) => m.name !== 'room floor');
      const made = others.map((m) => m.version);
      for (const level of ['high', 'low', 'medium', 'low'] as const) {
        const before = [wall.version, ceiling.version];
        room.setQuality(level);
        expect(wall.defines?.PLASTER_RELIEF_ON).toBe('0');
        expect(ceiling.defines?.PLASTER_RELIEF_ON).toBe('0');
        expect([wall.version, ceiling.version]).toEqual(before);
        expect(others.map((m) => m.version), level).toEqual(made);
      }
      room.dispose();
    } finally {
      word.on = was;
      iron.on = ironWas;
      irons.on = ironsWas;
      thread.on = threadWas;
      hem.on = hemWas;
      flags.on = flagsWas;
    }
  });

  it('is off with the plaster\'s own word, whatever its own says', () => {
    const near = roomSettings.living.surfaces.plasterNear as { on: boolean };
    const was = [near.on, word.on];
    near.on = false;
    word.on = true;
    try {
      const room = buildLivingRoom(plan);
      for (const m of materials(room)) expect(m.defines?.PLASTER_RELIEF_ON).toBe('0');
      room.dispose();
    } finally {
      near.on = was[0]!;
      word.on = was[1]!;
    }
  });
});
