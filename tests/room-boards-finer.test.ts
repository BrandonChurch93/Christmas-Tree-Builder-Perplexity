import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The boards' finer streaks (surfaces.boardsMap.finer, Decision (387) point 3). At the closest lens one pixel of
// the boards' material covers nine or ten of the picture's and its own grain stands as soft bars; finer streaks by
// rule cover them. Each size of streak is drawn by its own width on the screen, none at two pixels of the picture
// or less, so the first view and a screen of ratio 1 draw none. Constants of the text, no uniform, and none at Low.
describe('the boards\' finer streaks', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const word = roomSettings.living.surfaces.boardsMap.finer as { on: boolean };
  const materials = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial[] => {
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    return [...seen];
  };
  const DRAWN = 'vec3(1600.0000, 30.0000, 0.3000)';
  const OFF = 'vec3(1600.0000, 30.0000, 0.0000)';

  it('stands on, at the numbers of its one drawing, and leaves the older streaks where they stood', () => {
    expect(roomSettings.living.surfaces.boardsMap.finer).toEqual({ on: true, across: 1600, along: 30, strength: 0.3 });
    expect(roomSettings.living.surfaces.boardsMap.fine).toEqual({ strength: 0.12, across: 400, along: 12 });
  });

  it('is one constant on every material of the surface text, and no uniform', () => {
    const all = materials(buildLivingRoom(plan));
    expect(all.length).toBeGreaterThan(10);
    for (const m of all) expect(m.defines?.BOARDS_FINER).toBe(DRAWN);
    expect(text).not.toMatch(/uniform\s+\w+\s+(BOARDS_FINER|uBoardsFiner)\b/);
  });

  it('draws a streak by its own width on the screen: none at two pixels of the picture or less, whole at four', () => {
    // The width is the streak's own, in pixels of the picture, at half the count and at the count; where the
    // wider of the two is not drawn, nothing of it is read. So a lens further off draws none it cannot hold.
    expect(text).toContain('vec2 wide = vec2(2.0, 1.0) / (BOARDS_FINER.x * max(length(vec2(dFdx(p.x), dFdy(p.x))), 0.0000001));');
    expect(text).toContain('vec2 drawn = under * smoothstep(2.0, 4.0, wide);');
    expect(text).toContain('if (drawn.x > 0.0) {');
    // A streak's place is told inside its own board, so its number stays small and no tile repeats across boards.
    expect(text).toContain('vec2 inside = vec2(fract(p.x / uBoard) * uBoard * BOARDS_FINER.x + 97.0 * boardOwn.x, (along + piece * 5.7) * BOARDS_FINER.y);');
    // The streaks move the wood's light about its mean and are read nowhere else in the text.
    expect(text.split('BOARDS_FINER.z * (drawn.x * (vnoise(').length - 1).toBe(1);
  });

  it('is off by its word: no strength, and the text draws nothing of it', () => {
    const was = word.on;
    word.on = false;
    try {
      for (const m of materials(buildLivingRoom(plan))) expect(m.defines?.BOARDS_FINER).toBe(OFF);
    } finally {
      word.on = was;
    }
    expect(text).toContain('if (BOARDS_FINER.z > 0.0) {');
  });

  it('is not drawn at Low, which keeps the boards as they stood, and is drawn at Medium and High', () => {
    const room = buildLivingRoom(plan);
    const all = materials(room);
    const floor = all.find((m) => m.name === 'room floor');
    if (!floor) throw new Error('the room has no floor material');
    const others = all.filter((m) => m !== floor);
    const made = others.map((m) => m.version);
    const first = floor.version;
    // Restated when the plaster's relief went on by default (Decision (938) point 3): the wall's program and the
    // ceiling's are made again when the level goes to Low or leaves it, by the relief's own word and no other
    // (tests/room-plaster-relief.test.ts holds that rule), so those two count the crossings of Low; every other
    // material stays as it was made. The paint's program counts them likewise where the rod's iron is on by its
    // word (tests/room-rod-iron.test.ts).
    const near = roomSettings.living.surfaces.plasterNear;
    const walls = (m: THREE.ShaderMaterial): boolean =>
      (near.on && near.relief.on && (m.name === 'room plaster' || m.name === 'room ceiling')) || (roomSettings.living.curtain.iron.on && m.name === 'room darkPaint');
    let low = false;
    let crossed = 0;
    // Restated again when the drapes' near thread went on by default (Decision (968) point 4): the linen's program
    // is made again when the level goes to High or leaves it, by the thread's own word and no other
    // (tests/room-drape-thread-near.test.ts holds that rule), so the linen counts the crossings of High. The
    // drapes' hem, on by default since Decision (972) point 5, makes the same program again at the same change.
    // The hearth stone's sheet, on by default since Decision (993) point 3, makes the stones' program again at that
    // change too, by its own word and no other (tests/room-hearth-sheet.test.ts holds that rule).
    const linen = (m: THREE.ShaderMaterial): boolean =>
      ((roomSettings.living.curtain.threadNear.on || roomSettings.living.curtain.hem.on) && m.name === 'room linen') || (roomSettings.living.stone.flagSheet.on && m.name === 'room fieldstone');
    let high = true;
    let crossedHigh = 0;
    const steps: ['high' | 'medium' | 'low', string, number][] = [['high', DRAWN, 0], ['low', OFF, 1], ['medium', DRAWN, 2], ['low', OFF, 3], ['low', OFF, 3]];
    for (const [level, value, remade] of steps) {
      room.setQuality(level);
      if ((level === 'low') !== low) { low = level === 'low'; crossed += 1; }
      if ((level === 'high') !== high) { high = level === 'high'; crossedHigh += 1; }
      expect(floor.defines?.BOARDS_FINER).toBe(value);
      expect(floor.version).toBe(first + remade);
      for (const m of others) expect(m.defines?.BOARDS_FINER).toBe(DRAWN);
      expect(others.map((m) => m.version)).toEqual(made.map((v, i) => v + (walls(others[i]!) ? crossed : 0) + (linen(others[i]!) ? crossedHigh : 0)));
    }
  });
});
