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
  const NAMES = ['FLOOR_MIRROR', 'FLOOR_LIE', 'FLOOR_POOL', 'FLOOR_EDGE', 'FLOOR_BODIES', 'FLOOR_LIGHTS'] as const;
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

  it('stands on when pushed, at the numbers of the fourth drawing, the one step after it and the fire\'s streak', () => {
    // Decisions (374) point 3 and (377): the tree's glints take the board's tone, lie over twice the width at a
    // lower strength, and fade before a seam over a measure of the board and not of the picture. Decision (380)
    // point 5, one step: each glint narrower and stronger by about the same share (thin 0.26 to 0.18, tree 0.5
    // to 0.7), so what the boards give back in all stays near what it was. Decisions (374) point 6 and (402), the
    // fire's pool: of the fire's broad gleam the boards keep a share (pool), and the mirror's fire body, narrow
    // and tall (fireWide, fireTall), carries the streak at its own strength (fire).
    expect(roomSettings.living.surfaces.floorMirror).toEqual({
      on: true, tree: 0.7, fire: 6, pool: 0.28, soft: 0.05, straight: 0.04, lean: 0.07, uneven: 0.45, tint: 0.55, seam: [0.01, 1],
      treeFoot: 0.25, treeTop: 2.15, treeWide: 1.2, fireWide: 0.075, fireTall: 0.6,
      streak: { room: 0.09, thin: 0.18, drawn: 0.4, wash: 0.1 },
    });
  });

  it('leaves the floor\'s older gleam where it stood', () => {
    expect(roomSettings.living.surfaces.floorGloss).toBe(0.395);
    expect(roomSettings.living.surfaces.floorGleamNarrow).toBe(16);
  });

  it('is six constants on every material of the surface text, and no uniform', () => {
    const on = read(true);
    expect(on.length).toBeGreaterThan(10);
    for (const defines of on) {
      expect(defines.FLOOR_MIRROR).toBe('vec4(0.7000, 6.0000, 0.0500, 0.0400)');
      expect(defines.FLOOR_LIE).toBe('vec3(0.0700, 0.4500, 0.5500)');
      expect(defines.FLOOR_POOL).toBe('vec2(0.2800, 0.6000)');
      expect(defines.FLOOR_EDGE).toBe('vec2(0.0100, 1.0000)');
      expect(defines.FLOOR_BODIES).toBe('vec4(0.2500, 2.1500, 1.2000, 0.0750)');
      expect(defines.FLOOR_LIGHTS).toBe('vec4(0.0900, 0.1800, 0.4000, 0.1000)');
    }
    for (const name of NAMES) expect(text).not.toMatch(new RegExp(`uniform\\s+\\w+\\s+${name}\\b`));
    expect(text).not.toMatch(/uniform\s+\w+\s+uFloorMirror/);
  });

  it('is off by its word: no strength, no lean, every board\'s polish the mean', () => {
    for (const defines of read(false)) {
      expect(defines.FLOOR_MIRROR).toBe('vec4(0.0000, 0.0000, 0.0500, 0.0400)');
      expect(defines.FLOOR_LIE).toBe('vec3(0.0000, 0.0000, 0.5500)');
      // Off, the boards keep the whole of the fire's broad gleam, as they stood.
      expect(defines.FLOOR_POOL).toBe('vec2(1.0000, 0.6000)');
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
    // The fire's streak (Decisions (374) point 6 and (402)): the boards alone keep a share only of the fire's
    // broad gleam, by the same mouth, fire and waver as before; the mirror's fire body stands upright over the
    // fire's place, so wide and so tall, where the mirrored line of sight crosses the sheet that faces it.
    expect(text).toContain('spec += s * (uKind == 1 ? FLOOR_POOL.x : 1.0) * mouth * uFire * waver;');
    expect(text.split('FLOOR_POOL.x').length - 1).toBe(1);
    expect(text).toContain('float toFire = max(dot(uFireAt.xz - p.xz, back.xz) / level, 0.0);');
    expect(text).toContain('float pastFire = length(vec2(length(atFire.xz), atFire.y * FLOOR_BODIES.w / FLOOR_POOL.y)) - FLOOR_BODIES.w;');
    // The boards alone: no other kind draws it.
    expect(text.split('FLOOR_MIRROR.x + FLOOR_MIRROR.y').length - 1).toBe(1);
  });

  it('is not drawn at Low, which keeps the boards as they stood, and is drawn at Medium and High', () => {
    // Decision (380) point 3: Low stays untouched. The strengths are constants of the text, so the floor's own
    // three are set to what the word off gives and the floor's program alone is made again, once at each crossing.
    const room = buildLivingRoom(plan);
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    const floor = [...seen].find((m) => m.name === 'room floor');
    if (!floor) throw new Error('the room has no floor material');
    const others = [...seen].filter((m) => m !== floor);
    const drawn = { FLOOR_MIRROR: 'vec4(0.7000, 6.0000, 0.0500, 0.0400)', FLOOR_LIE: 'vec3(0.0700, 0.4500, 0.5500)', FLOOR_POOL: 'vec2(0.2800, 0.6000)' };
    const off = { FLOOR_MIRROR: 'vec4(0.0000, 0.0000, 0.0500, 0.0400)', FLOOR_LIE: 'vec3(0.0000, 0.0000, 0.5500)', FLOOR_POOL: 'vec2(1.0000, 0.6000)' };
    // THE LINE THAT HOLDS LOW TO THE BYTE through the pool's mend: where the mirror is not drawn the fire's share
    // of the broad gleam is the whole of it, 1, as before the mend (Low's first view read byte for byte Low of
    // 5a64a64 on both drawings of the pool, Dec 14).
    expect(off.FLOOR_POOL.startsWith('vec2(1.0000,')).toBe(true);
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
    const steps: ['high' | 'medium' | 'low', typeof drawn, number][] = [
      ['high', drawn, 0], ['low', off, 1], ['low', off, 1], ['medium', drawn, 2], ['high', drawn, 2], ['low', off, 3],
    ];
    for (const [level, words, remade] of steps) {
      room.setQuality(level);
      if ((level === 'low') !== low) { low = level === 'low'; crossed += 1; }
      if ((level === 'high') !== high) { high = level === 'high'; crossedHigh += 1; }
      expect(floor.defines).toMatchObject(words);
      expect(floor.version).toBe(first + remade);
      // No other material is touched by the mirror: each keeps the mirror's constants as built, and none is made
      // again but the wall and the ceiling at a crossing of Low, by the relief's word.
      for (const m of others) expect(m.defines).toMatchObject(drawn);
      expect(others.map((m) => m.version)).toEqual(made.map((v, i) => v + (walls(others[i]!) ? crossed : 0) + (linen(others[i]!) ? crossedHigh : 0)));
    }
    // Off by its word it is off at every level; with the boards' finer streaks, their eased edge and the grain
    // that stays a line off by their words too (they also leave Low out, tests/room-boards-finer.test.ts,
    // tests/room-boards-edge.test.ts and tests/room-boards-lines.test.ts) no level makes the floor's program again.
    const was = word.on;
    const finer = roomSettings.living.surfaces.boardsMap.finer as { on: boolean };
    const finerWas = finer.on;
    const edge = roomSettings.living.surfaces.boardsMap.edge as { on: boolean };
    const edgeWas = edge.on;
    const lines = roomSettings.living.surfaces.boardsMap.lines as { on: boolean };
    const linesWas = lines.on;
    lines.on = false;
    word.on = false;
    finer.on = false;
    edge.on = false;
    try {
      const plain = buildLivingRoom(plan);
      let boards: THREE.ShaderMaterial | undefined;
      plain.group.traverse((o) => {
        const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
        if (material && material.name === 'room floor') boards = material;
      });
      if (!boards) throw new Error('the room has no floor material');
      const start = boards.version;
      for (const level of ['high', 'low', 'medium'] as const) {
        plain.setQuality(level);
        expect(boards.defines).toMatchObject(off);
        expect(boards.version).toBe(start);
      }
    } finally {
      word.on = was;
      finer.on = finerWas;
      edge.on = edgeWas;
      lines.on = linesWas;
    }
  });
});
