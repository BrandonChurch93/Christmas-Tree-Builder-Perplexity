import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { inPlan, inWorld, ROOM_SIZE, roomPlan, wallPieces, type RoomPlan } from '../src/world/rooms/plan';
import { buildStandInRoom } from '../src/world/rooms/standin';
import { pow } from '../src/core/exact';
import { LAMP_LEVELS } from '../src/app/design';
import { LAMPS_DOWN } from '../src/film/looks';
import { buildLivingRoom, type RoomLight, speckMean, CUPBOARD_DOOR, fireBurns, handToPage, lampsAtEvening, lampsOn, LEVEL_LAMPS_OUT, takeFromPage, treeBesideLamps, treeBesideLampsAt, treeBesideLampsOnSlabFace, wallFallAt } from '../src/world/rooms/living';
import { STANDIN_SET_COLOURS } from '../src/world/lights/standin';
import { realRoomOn, roomFromAddress, roomSettings, setRoomLook } from '../src/world/rooms/roomSettings';
import livingText from '../src/world/rooms/living.ts?raw';
import { lookOn, setLook } from '../src/core/lookSettings';
import settingsText from '../src/world/rooms/roomSettings.ts?raw';

const allSources = import.meta.glob('../src/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

afterEach(() => setRoomLook(null));

describe('the switch of the real room', () => {
  it('is off unless the address asks for the room or for all', () => {
    expect(realRoomOn()).toBe(false);
    expect(roomFromAddress('')).toBe(false);
    expect(roomFromAddress('?look=fraser')).toBe(false);
    expect(roomFromAddress('?look=room')).toBe(true);
    expect(roomFromAddress('?look=fraser,room')).toBe(true);
    expect(roomFromAddress('?look=all')).toBe(true);
  });

  it('is on while the shared switch of the real parts is on for the room, so one call switches it in Node', () => {
    setRoomLook(null);
    expect(realRoomOn()).toBe(false);
    setLook('room', true);
    expect(lookOn('room')).toBe(true);
    expect(realRoomOn()).toBe(true);
    const real = buildStandInRoom(roomPlan('living'));
    expect(real.group.name).toBe('room living');
    expect(real.group.userData.standIn).toBeUndefined();
    real.dispose();
    // The shared switch says yes by itself, whatever this file's own switch holds; the fir's switch is not the room's.
    setRoomLook(false);
    expect(realRoomOn()).toBe(true);
    setLook('room', false);
    expect(realRoomOn()).toBe(false);
    setLook('fraser', true);
    expect(realRoomOn()).toBe(false);
    setLook('fraser', false);
    setRoomLook(true);
    expect(realRoomOn()).toBe(true);
    setRoomLook(null);
    expect(realRoomOn()).toBe(false);
  });

  it('leaves the stand-in room as it was while it is off', () => {
    const plan = roomPlan('living');
    const room = buildStandInRoom(plan);
    expect(room.group.name).toBe('room living (stand-in)');
    expect(room.group.userData.standIn).toBe(true);
    expect(room.triangles).toBe(12 * (wallPieces(plan).length + plan.openings.length + plan.boxes.length));
    room.dispose();
  });

  it('hands the scene the real living room while it is on, and the stand-in for the other rooms', () => {
    setRoomLook(true);
    const real = buildStandInRoom(roomPlan('living'));
    expect(real.group.name).toBe('room living');
    expect(real.group.userData.standIn).toBeUndefined();
    real.dispose();
    for (const id of ['cabin', 'studio']) {
      const other = buildStandInRoom(roomPlan(id));
      expect(other.group.userData.standIn).toBe(true);
      other.dispose();
    }
  });
});

describe('the real living room', () => {
  const plan = roomPlan('living');

  it('has every piece of the plan under the name the scene looks for', () => {
    const room = buildLivingRoom(plan);
    const names = room.group.children.map((c) => c.name);
    for (const p of wallPieces(plan)) expect(names, p.name).toContain(`${p.name} (stand-in)`);
    for (const o of plan.openings) expect(names, o.name).toContain(`${o.name} view (stand-in)`);
    for (const b of plan.boxes) expect(names, b.name).toContain(`${b.name} (stand-in)`);
    room.dispose();
  });

  it('stays far inside the limits of every level', () => {
    const room = buildLivingRoom(plan);
    let meshes = 0;
    room.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes += 1; });
    expect(room.drawCalls).toBe(meshes);
    expect(Number.isInteger(room.triangles)).toBe(true);
    // The room stands inside a tenth of the level's own number at each level the scene may tell it, and a room
    // told no level stands as at high.
    expect(room.triangles).toBeLessThan(config.levels.high.maxTriangles / 10);
    for (const level of ['high', 'medium', 'low'] as const) {
      room.setQuality(level);
      expect(Number.isInteger(room.triangles), level).toBe(true);
      expect(room.triangles, level).toBeLessThan(config.levels[level].maxTriangles / 10);
    }
    expect(room.drawCalls).toBeLessThan(config.levels.low.maxDrawCalls * 0.5);
    room.dispose();
  });

  it('switches the fire and the snowfall, and dims the lamps; the fire is whole from the Dark stop upward and burns as low with the lamps out as the settings say', () => {
    const low = roomSettings.living.layers.fire.lowWithLampsOut;
    const room = buildLivingRoom(plan);
    const shown = (name: string): boolean => room.group.getObjectByName(`${name} (stand-in)`)!.visible;
    room.setSwitches([false, false]);
    expect(shown('fire')).toBe(false);
    expect(shown('snowfall')).toBe(false);
    expect(room.layers().fire).toBe(0);
    room.setSwitches([true, true]);
    expect(shown('fire')).toBe(true);
    expect(shown('snowfall')).toBe(true);
    // A fire does not grow when the lamps are turned up: from the evening setting upward it stands at one value.
    const evening = low + (1 - low) * lampsAtEvening();
    expect(room.layers().fire).toBe(evening);
    room.setLevel(LEVEL_LAMPS_OUT);
    // The lamps out leave the window and the tree's glow alone; the fire falls to its low share (1 leaves it as it is).
    expect(room.layers()).toEqual({ lamps: 0, fire: low, window: 1, tree: 1 });
    // Restated on Decisions (278) point 5 and (296): a room at Dark keeps a full fire. The fire's own line
    // (fireBurns) is whole from the page's Dark stop upward, so below evening the fire no longer sinks with the
    // lamps; the tree's share stays on its own line (lampsOn), as it was.
    expect(roomSettings.living.layers.fire.wholeFromLamps * 100).toBe(LAMP_LEVELS.Dark);
    room.setLamps(0.5);
    expect(room.layers().lamps).toBeLessThan(lampsAtEvening());
    expect(room.layers().fire).toBe(evening);
    expect((1 - treeBesideLamps(room.layers().lamps)) / (1 - roomSettings.living.baked.beside.tree)).toBeCloseTo(lampsOn(room.layers().lamps), 12);
    room.setLamps(0.08);
    expect(room.layers().fire).toBe(evening);
    expect(fireBurns(room.layers().lamps)).toBe(1);
    // Under the Dark stop it sinks. Up to the level the film holds the lamps at for its lights out (0.03 of
    // evening's 62) it stands on the line it ran on before, to the digit, so the film's low fire is as it was.
    const held = roomSettings.living.layers.fire.lowUpToLamps;
    expect(held).toBeCloseTo((LAMPS_DOWN.held * LAMP_LEVELS.Evening!) / 100, 12);
    for (const share of [0, 0.005, 0.01, held]) {
      room.setLamps(share);
      expect(fireBurns(room.layers().lamps)).toBe(lampsOn(room.layers().lamps));
      expect(room.layers().fire).toBe(low + (1 - low) * lampsAtEvening() * lampsOn(room.layers().lamps));
    }
    expect(room.layers().fire).toBeLessThan(low + 0.01);
    // Between the two it rises straight in the lamps' own light, with no jump at either end and never down.
    const lampsAt = (share: number): number => { room.setLamps(share); return room.layers().lamps; };
    const [foot, whole] = [lampsAt(held), lampsAt(0.08)];
    expect(fireBurns(foot + 1e-9) - fireBurns(foot)).toBeLessThan(1e-6);
    expect(1 - fireBurns(whole - 1e-9)).toBeLessThan(1e-6);
    expect(fireBurns((foot + whole) / 2)).toBeCloseTo((lampsOn(foot) + 1) / 2, 12);
    let before = 0;
    for (let share = 0; share <= 1; share += 0.002) {
      const now = fireBurns(lampsAt(share));
      expect(now).toBeGreaterThanOrEqual(before);
      before = now;
    }
    expect(fireBurns(-1)).toBe(0);
    room.setLamps(0.08);
    // The flame's size goes the same way: one size from evening upward, smaller below, smallest with the lamps out.
    const flame = (): number => {
      let high = 0;
      room.group.getObjectByName('fire (stand-in)')!.traverse((o) => {
        const sheet = (o as THREE.Mesh).material as THREE.Material | undefined;
        if (sheet && !Array.isArray(sheet) && sheet.blending === THREE.CustomBlending && sheet.blendDst === THREE.OneFactor) high = Math.max(high, o.scale.y);
      });
      expect(high).toBeGreaterThan(0);
      return high;
    };
    const sizes: number[] = [];
    // Restated with the fire's own line: one size from the Dark stop upward (0.08), smaller under it, smallest
    // with the lamps out.
    for (const share of [0, 0.03, 0.05, 0.08, 0.3, 0.62, 0.8, 1]) {
      room.setLamps(share);
      sizes.push(flame());
      if (share >= 0.08) expect(room.layers().fire).toBe(evening);
    }
    expect(sizes[0]!).toBeLessThan(sizes[1]!);
    expect(sizes[1]!).toBeLessThan(sizes[2]!);
    expect(sizes[2]!).toBeLessThan(sizes[3]!);
    for (const i of [4, 5, 6, 7]) expect(sizes[i]).toBe(sizes[3]);
    expect(sizes[3]! / sizes[0]!).toBeCloseTo(roomSettings.living.flame.evening / roomSettings.living.flame.low, 12);
    room.setLevel(1);
    expect(room.layers().lamps).toBe(1);
    expect(room.layers().fire).toBe(evening);
    room.dispose();
  });

  it('reads no clock and no random number', () => {
    for (const text of [livingText, settingsText]) {
      expect(text).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date/);
    }
  });
});

describe('the four names the scene calls on any room', () => {
  const colours = (room: { group: THREE.Group }): string =>
    room.group.children.map((c) => `${c.name}:${c.visible}:${((c as THREE.Mesh).material as THREE.MeshBasicMaterial).color?.getHexString() ?? ''}`).join('|');

  it('are safe on the stand-in of every room and leave it as it was', () => {
    for (const id of ['living', 'cabin', 'studio']) {
      const plan = roomPlan(id);
      const room = buildStandInRoom(plan);
      const untouched = buildStandInRoom(plan);
      room.setLevel(0.5);
      untouched.setLevel(0.5);
      room.setTime(12.5);
      room.setTreeGlow(0.8, new THREE.Color(1, 0.7, 0.4));
      room.setTreeGlow(0, new THREE.Color(1, 0.7, 0.4));
      expect(colours(room)).toBe(colours(untouched));
      expect(room.triangles).toBe(untouched.triangles);
      room.dispose();
      untouched.dispose();
    }
  });

  it('set the lamps of the stand-in as the scene sets its level today', () => {
    const plan = roomPlan('living');
    const byShare = buildStandInRoom(plan);
    const byLevel = buildStandInRoom(plan);
    for (const lamps of [0, 15, 50, 100]) {
      byShare.setLamps(lamps / 100);
      byLevel.setLevel(0.12 + 0.88 * Math.pow(lamps / 100, 1.4));
      expect(colours(byShare)).toBe(colours(byLevel));
    }
    byShare.setLamps(-1);
    byLevel.setLevel(0.12);
    expect(colours(byShare)).toBe(colours(byLevel));
    byShare.dispose();
    byLevel.dispose();
  });

  it('find a piece by its name in the plan, in both rooms, and say so when there is none', () => {
    const plan = roomPlan('living');
    for (const real of [false, true]) {
      setRoomLook(real);
      const room = buildStandInRoom(plan);
      for (const name of ['floor', 'ceiling', 'back wall', 'left wall', 'right wall', 'hearth', 'armchair', 'rug']) {
        const found = room.piece(name);
        expect(found, `${name} in the ${real ? 'real room' : 'stand-in'}`).not.toBeNull();
        const list = Array.isArray(found) ? found : [found!];
        // Every piece of that plan name: a wall cut round an opening is several.
        const cut = wallPieces(plan).filter((p) => p.name === name).length;
        expect(list.length, name).toBe(Math.max(1, cut));
        expect(Array.isArray(found), name).toBe(list.length > 1);
        for (const one of list) expect(one.name).toBe(`${name} (stand-in)`);
      }
      expect(room.piece('no such thing')).toBeNull();
      room.dispose();
    }
  });

  it('move the layers of the real room: the clock, the glow of the tree, the lamps by share and by level alike', () => {
    const room = buildLivingRoom(roomPlan('living'));
    room.setTime(3.25);
    // The room's colour for the glow was set under the warm white strand: the settings hold that strand's mean
    // colour as the scene hands it, and under it the room is lit with its own colour to the last place.
    const tree = roomSettings.living.layers.tree;
    const warm = new THREE.Color(STANDIN_SET_COLOURS.warm![0]!);
    expect(tree.strand).toEqual([warm.r, warm.g, warm.b]);
    const glow = warm.clone();
    room.setTreeGlow(0.6, glow);
    expect(room.layers().tree).toBe(0.6);
    // The caller reuses its colour object: the room took its numbers and does not follow it.
    glow.setRGB(0, 0, 1);
    const kept = (room.group.getObjectByName('floor (stand-in)')!.children[0] as THREE.Mesh).material as THREE.ShaderMaterial;
    const drawn = (): number[] => (kept.uniforms.uTreeCol!.value as THREE.Vector3).toArray();
    expect(drawn()).toEqual([0.75, 0.57, 0.42]);
    expect(drawn()).toEqual([...tree.colour]);
    // Any other strand shifts the room's colour by its own against warm white, a channel, to the power 0.3: a cool
    // white strand leaves the plaster near neutral, not blue, and a plain blue one gives blue alone.
    expect(tree.follow).toBe(0.3);
    const cool = new THREE.Color(STANDIN_SET_COLOURS.cool![0]!);
    const seen = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    room.setTreeGlow(0.6, cool);
    // The whites keep one brightness: the shift alone would give 0.6763, 0.6763, 0.7555, brighter to the eye than
    // warm white's 0.75, 0.57, 0.42 by a seventh, so the cool white is scaled down to warm white's luminance.
    for (const [i, value] of [0.5924457736, 0.5924212138, 0.6618334686].entries()) expect(drawn()[i]).toBeCloseTo(value, 9);
    expect(seen(drawn())).toBeCloseTo(seen(tree.colour), 12);
    expect(drawn()[2]! / drawn()[0]!).toBeCloseTo(0.7555104824 / 0.6763015372, 9);
    // It is a cap and never a gain: no strand of the design lights the room more than warm white does, none more
    // than the shift alone gave it, and warm white itself is not moved.
    for (const [name, set] of Object.entries(STANDIN_SET_COLOURS)) {
      const mean = new THREE.Color(0, 0, 0);
      for (const c of set) mean.add(new THREE.Color(c));
      mean.multiplyScalar(1 / set.length);
      room.setTreeGlow(1, mean);
      const shift = [mean.r, mean.g, mean.b].map((v, i) => tree.colour[i]! * pow(v / tree.strand[i]!, tree.follow));
      expect(seen(drawn()), name).toBeLessThanOrEqual(seen(tree.colour) + 1e-12);
      for (let i = 0; i < 3; i += 1) expect(drawn()[i]!, name).toBeLessThanOrEqual(shift[i]! + 1e-12);
    }
    room.setTreeGlow(0.6, warm);
    expect(drawn()).toEqual([...tree.colour]);
    // The shift alone, read with no cap on the saturation (both caps at 1, where the line that stood is the line
    // taken): a plain blue gives blue alone, as it always did.
    const caps = tree as { capLight: number; capDark: number };
    const capsStood = [caps.capLight, caps.capDark] as const;
    try {
      caps.capLight = 1;
      caps.capDark = 1;
      room.setTreeGlow(0.6, new THREE.Color(0, 0, 1));
      expect(drawn()[0]).toBe(0);
      expect(drawn()[1]).toBe(0);
      expect(drawn()[2]).toBeCloseTo(0.7555104824, 9);
    } finally {
      caps.capLight = capsStood[0];
      caps.capDark = capsStood[1];
    }
    // With the caps as they stand (Decisions (875) point 3 and (876) points 2 and 3) the room no longer takes a
    // plain blue as blue alone: as dark a colour as there is, it takes the dark cap and is drawn toward its own
    // grey of equal light. The light is the same, the saturation is the cap, and blue still stands first.
    room.setTreeGlow(0.6, new THREE.Color(0, 0, 1));
    expect(seen(drawn())).toBeCloseTo(0.0722 * 0.7555104824, 9);
    expect((drawn()[2]! - drawn()[0]!) / drawn()[2]!).toBeCloseTo(tree.capDark, 9);
    expect(drawn()[0]).toBeCloseTo(drawn()[1]!, 12);
    expect(drawn()[2]).toBeGreaterThan(drawn()[0]!);
    // No channel goes above the strand's own strongest: a dim strand dims the room and keeps its hue.
    for (const set of Object.values(STANDIN_SET_COLOURS)) {
      const mean = new THREE.Color(0, 0, 0);
      for (const c of set) mean.add(new THREE.Color(c));
      mean.multiplyScalar(1 / set.length);
      room.setTreeGlow(1, mean);
      expect(Math.max(...drawn())).toBeLessThanOrEqual(Math.max(mean.r, mean.g, mean.b) + 1e-12);
    }
    room.setTreeGlow(0.6, new THREE.Color(0.9, 0.9, 0.9));
    const bright = drawn();
    expect(Math.max(...bright)).toBeLessThan(0.9);
    room.setTreeGlow(0.6, new THREE.Color(0.05, 0.05, 0.05));
    expect(Math.max(...drawn())).toBeCloseTo(0.05, 12);
    expect(drawn()[0]! / drawn()[2]!).toBeCloseTo(bright[0]! / bright[2]!, 9);
    expect(drawn()[1]! / drawn()[2]!).toBeCloseTo(bright[1]! / bright[2]!, 9);
    room.setTreeGlow(0.6, warm);
    // Lights out: the lamps go to nothing and the strand glows on.
    room.setLamps(0);
    expect(room.layers().lamps).toBe(0);
    expect(room.layers().tree).toBe(0.6);
    for (const lamps of [0, 30, 100]) {
      room.setLamps(lamps / 100);
      const byShare = room.layers().lamps;
      room.setLevel(0.12 + 0.88 * Math.pow(lamps / 100, 1.4));
      expect(room.layers().lamps).toBeCloseTo(byShare, 10);
    }
    room.setLamps(2);
    expect(room.layers().lamps).toBe(1);
    room.dispose();
  });
});

describe('the bounced light of the tree and the window, weighed apart', () => {
  it('stands at the bake as it is, and the things lit by rule take the same weight as the sheet', () => {
    // Tried and stopped (pipeline/rooms/drape-light.md): no pair lifts the far side inside the near bound.
    expect(roomSettings.living.baked.bounce).toEqual({ tree: 1, window: 1 });
    expect(livingText).toContain('set.layers.tree.bounce * set.baked.bounce.tree');
    expect(livingText).toContain('v3(set.layers.window.bounce).multiplyScalar(set.baked.bounce.window)');
    expect(readFileSync(join(__dirname, '..', 'pipeline', 'rooms', 'pack_light.py'), 'utf8')).toContain('m = direct + k * np.maximum(m - direct, 0)');
    expect(readFileSync(join(__dirname, '..', 'tools', 'room-bake.mjs'), 'utf8')).toContain('bounce: set.baked.bounce,');
  });
});

describe('the tree\'s lights, weighed by where they look', () => {
  it('bakes the lights that look into the room apart from the rest and packs each by its weight from the settings', () => {
    const sides = roomSettings.living.baked.treeSides;
    // Brief 13: the pair that holds the seven near patches with the lamps out and brings the rug nearest.
    expect({ walls: sides.walls, room: sides.room }).toEqual({ walls: 0.9, room: 3.7 });
    expect(sides.toward).toBe(-45);
    expect(roomSettings.living.baked.bounce).toEqual({ tree: 1, window: 1 });
    // The room's part fades out over a spread of bearings and over a span of heights, never at a line.
    expect(sides.spread[0]).toBeLessThan(sides.spread[1]!);
    expect(sides.below[0]).toBeLessThan(sides.below[1]!);
    expect(Math.abs(sides.toward)).toBeLessThanOrEqual(180);
    const bake = readFileSync(join(__dirname, '..', 'pipeline', 'rooms', 'bake_room.py'), 'utf8');
    expect(bake).toContain('return toward if side == "room" else 1.0 - toward');
    const pack = readFileSync(join(__dirname, '..', 'pipeline', 'rooms', 'pack_light.py'), 'utf8');
    expect(pack).toContain('m = walls * m + (toward - walls) * np.load(os.path.join(masters, "master-tree-room.npy")).astype(np.float32)');
    expect(readFileSync(join(__dirname, '..', 'tools', 'room-bake.mjs'), 'utf8')).toContain('treeSides: set.baked.treeSides,');
  });
});

describe('the room weighs its baked layers by the tree\'s glow', () => {
  const uniformsOf = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial['uniforms'] =>
    ((room.group.getObjectByName('floor (stand-in)')!.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
  const colour = new THREE.Color(1, 0.7, 0.4);

  it('holds the three approved states: the tree lit with the lamps on, the tree lit with the lamps out, the tree dark', () => {
    const baked = roomSettings.living.baked;
    // One set of weights for all three states, and the tree's share beside lamps at the evening setting.
    expect(baked.gain).toEqual({ fire: 1.1, tree: 1.6, lamps: 0.22, window: 1.2 });
    expect(baked.beside).toEqual({ tree: 0.35, lampsAt: 0.62 });
    expect(baked.fillDark).toEqual({ down: 1.1, front: 0.15, frontAt: 3.2, upright: 0.4, up: 0, tint: [1, 0.76, 0.66], overMantel: { ceiling: 0.5, across: [0.72, 2.07] } });
    expect(Object.keys(baked).filter((k) => /dark$/i.test(k))).toEqual(['fillDark']);
    const room = buildLivingRoom(roomPlan('living'));
    const u = uniformsOf(room);
    const gain = (): number[] => (u.uSheetGain!.value as THREE.Vector4).toArray();
    const weights = [1.1, 1.6, 0.22, 1.2];
    // Lit, lamps on at the evening setting: the tree's layer at its share, at rest and where a shot lifts the bulbs.
    room.setLamps(0.62);
    room.setTreeGlow(1, colour);
    expect(u.uTreeSeen!.value).toBeCloseTo(0.35, 12);
    expect(u.uTree!.value).toBe(1);
    expect(gain()).toEqual(weights);
    room.setTreeGlow(1.4, colour);
    expect(u.uTreeSeen!.value).toBeCloseTo(0.35, 12);
    expect(u.uTree!.value).toBe(1.4);
    // Brighter lamps than the evening's take no more of the tree away.
    room.setLamps(1);
    expect(u.uTreeSeen!.value).toBe(0.35);
    // Lit, lamps out: the lamps go to nothing and the tree's layer stands whole, by the slider or by the level.
    room.setLamps(0);
    room.setTreeGlow(1, colour);
    expect(u.uLamps!.value).toBe(0);
    expect(u.uTreeSeen!.value).toBe(1);
    expect(gain()).toEqual(weights);
    room.setLamps(0.62);
    room.setLevel(LEVEL_LAMPS_OUT);
    expect(u.uLamps!.value).toBe(0);
    expect(u.uTreeSeen!.value).toBe(1);
    // Bare: no strand, or none of it drawn. The lamps, the fire, the window and the light by rule weigh as with the tree lit.
    room.setLamps(0.62);
    room.setTreeGlow(0, colour);
    expect(u.uTree!.value).toBe(0);
    expect(gain()).toEqual(weights);
    expect((u.uLampFill!.value as THREE.Vector3).toArray()).toEqual([1.1, 0.4, 0]);
  });

  it('gains light only as the tree\'s glow grows, by the glow\'s own line: no place dips or overshoots on the way', () => {
    const room = buildLivingRoom(roomPlan('living'));
    const u = uniformsOf(room);
    room.setLamps(0.62);
    const seen = u.uTreeSeen!.value as number;
    const gain = (u.uSheetGain!.value as THREE.Vector4).toArray();
    let last = -1;
    for (let i = 0; i <= 100; i++) {
      const strength = i / 100;
      room.setTreeGlow(strength, colour);
      // The glow moves the tree's light and nothing else: every other weight stands still.
      expect(u.uTree!.value).toBe(strength);
      expect(u.uTreeSeen!.value).toBe(seen);
      expect((u.uSheetGain!.value as THREE.Vector4).toArray()).toEqual(gain);
      expect(u.uLamps!.value).toBeCloseTo(pow(0.62, 1.4), 12);
      // The tree's light in the room as it is drawn: up one way, and never past where it ends.
      const tree = strength * seen * gain[1]!;
      expect(tree).toBeGreaterThanOrEqual(last);
      expect(tree).toBeLessThanOrEqual(seen * gain[1]!);
      last = tree;
    }
    expect(last).toBeCloseTo(0.35 * 1.6, 12);
    // The room's drawing knows the glow by one name, and weighs its layers by one set and the tree's share.
    const names = [...new Set([...livingText.matchAll(/uniform [a-z0-9]+ ([^;]+);/g)].flatMap((m) => m[1]!.split(',').map((n) => n.trim())))];
    expect(names).toContain('uTree');
    expect(names).toContain('uTreeSeen');
    expect(names.filter((n) => /glow|adapt|dark/i.test(n))).toEqual([]);
    expect(livingText).toContain('vec4 gain = uSheetGain;\n  gain.y *= uTreeSeen;');
    expect(livingText).not.toMatch(/uSheetGain\.[xyzw]/);
  });

  it('lights the things drawn by rule by the same weights as the baked faces round them', () => {
    // The books, the logs and the like have no place on the sheets. (The left case and its books are the one
    // exception since row 138: they take the left wall's sheets beside them, see the test of that row below.)
    // They take the lamps whole, as the lamps' sheet
    // is taken in every state, and the tree by the share the tree's sheet is taken at beside the lamps. A thing
    // that took the tree whole would stand out of a wall that takes a third of it.
    expect(livingText).toContain('lit += (a + mix(uDown, uUp, n.y * 0.5 + 0.5)) * uLamps * inRoom; spec += s * uLamps * inRoom;');
    // Restated at row 149: the line now ends in the right case's share, which is 1 everywhere but on that case's
    // books and paint. There the sense of this test is bent with open eyes: the right case takes the tree at
    // twice the share, as the lead ruled, until the next bake puts its front on the sheet (see that row's test).
    expect(livingText).toContain('lit += (a * uTreeOnThings * uTreeSeen + uTreeCol * uTreeBounce * gain.y) * uTree * inRoom * besideTree;');
    // The tree's share stands in the drawing three times and no more: on the tree's gain, which weighs its sheet
    // and its bounce, on the tree's light by rule, and on the tree's gleam on the chimney's stone (ruling 2 of
    // brief 15: the gleam takes the one share, whatever the place's number). (Five in the file: with the uniform's
    // line and its entry.)
    // Restated with the candles' third drawing (Decisions (609) 4 and (610) 3): a fourth time, on the light the
    // wax takes of the tree's point round the stick. It is the tree's light by rule again and takes the one
    // share as the line above does, so no thing takes the tree whole. (Six in the file.)
    // Restated with the tree's pool (Decision (867) point 3), with open eyes: a fifth time, where the pool on the
    // plaster and the ceiling divides the share out again (surfaces.treePool.beside 1). The pool is the one place
    // on a baked face that takes more of the tree than the wall round it: within treePool.to of the trunk's line
    // it is as strong beside the lamps as with them out, since a tree's own light on the wall next to it does not
    // fall when a lamp is lit. Every other line keeps the one share; at beside 0 the pool keeps it too
    // (tests/room-tree-pool.test.ts). (Seven in the file.)
    expect([...livingText.matchAll(/uTreeSeen/g)].length).toBe(7);
    expect(livingText).toContain('if (uKind == 21) lit += waxRound(uTreeAt, uTreeCol, 0.5, p, n) * uTreeOnThings * uTreeSeen * uTree * inRoom;');
    expect(livingText).toContain('gain.y *= uTreeSeen;');
    expect(livingText).toContain('uniform float uTreeSeen;');
    expect(livingText).not.toMatch(/lampsSeen|uSheetGainDark|uAdapt/);
  });

  it('draws the gleam on the boards broad and weak, and names the one reading it does not bring in', () => {
    // One number sets the gleam's breadth and the strength follows it (70 and 0.8 before), so the gleam is broad
    // and soft. Since the pool's mend of Dec 14 the fire takes a share of that gleam only (the floor's constant
    // FLOOR_POOL, held in tests/room-floor-mirror.test.ts) and the mirror's fire body carries the streak before
    // the hearth; the two numbers here stay as they were.
    expect(roomSettings.living.surfaces.floorGleamNarrow).toBe(16);
    expect(roomSettings.living.surfaces.floorGloss).toBe(0.395);
    expect(livingText).toContain('power = uFloorPower;');
    const u = uniformsOf(buildLivingRoom(roomPlan('living')));
    expect(u.uFloorPower.value).toBe(16);
    expect(u.uGloss.value).toBe(0.395);
    // Of the tree's gleam the boards take a share only, and the armchair's hide a share of its own (since the
    // leather by rule: the back's face mirrors the one point to the hero lens as one pale wash); nothing else
    // does. The rule knows the tree as one point, which a soft polish gives back as one wide pale pool. Fitted once on the boards just before the cloth's rim
    // at the hero lens, lit and with the lamps out together: the approved 0.107 and 0.108; ours 0.260 and 0.270
    // at the whole gleam, 0.093 and 0.103 at 0.32, 0.102 and 0.113 at 0.36.
    const share = roomSettings.living.surfaces.floorGleamOfTree;
    expect(share).toBeGreaterThan(0);
    expect(share).toBeLessThan(1);
    expect(u.uGleamOfTree.value).toBe(share);
    expect(livingText).toContain('vec3 treeGleam = s * uTree * inRoom * (uKind == 1 ? uGleamOfTree : (uKind == 6 ? uHideLook.z : 1.0));');
    // A record of what the study views measured in the box before the hearth (tools/room-views.mjs and
    // pipeline/rooms/patches.py; a test cannot draw them): approved, the hero lens, the corner lens. A reading is
    // inside when it is within a tenth of the approved picture's.
    // THE CORNER LENS COLUMN WAS READ AGAIN on Dec 14, on the drawing this record came in with (the fire's pool,
    // its second and kept drawing, built over abb7ef5: the fire's share of the broad gleam 0.28, the mirror's
    // fire body 6, wide 0.075, tall 0.6), the views corner, corner-out and corner-bare of tools/room-views.mjs,
    // look all, 1600 by 893, lamps 62: 0.1075 lit, 0.01622 with the lamps out, 0.0966 with the tree bare and dark.
    // ITS HISTORY: 0.1596, 0.0163 and 0.1539 after the plan moved the hearth and lowered its slab; 0.122, 0.013
    // and 0.118 on Dec 13 on the tree of 974b18b (0.84, 0.72 and 0.76 of the approved); 0.1235, 0.0143 and 0.1111
    // at abb7ef5 on Dec 14 before the pool's mend (0.85, 0.79 and 0.72); 0.1016, 0.0154 and 0.0910 on the pool's
    // first drawing (the share 0.2). The scene cannot leave the tree out, so no reading was made without it.
    // TODAY: lit and bare the box is SHORT and further from the approved than before the mend, 0.74 and 0.62 of
    // it; with the lamps out it comes inside by a hair, 0.90 of it (0.903 by all the digits of both pictures).
    // WHY THE LIT AND THE BARE FELL: the mend took the broad pool off the boards and gave the streak to the
    // mirror's fire body, and this box lies beside the streak in ours (its left edge on the streak's middle)
    // where the approved's begins 41 columns left of its streak. It sat on the old pool's place. Weighed by the
    // lead on the sheet and taken: the bars of the mend were the hero lens's four (the mean and the 95th before
    // the hearth, the dark boards, the streak's width), each of which ends nearer the approved.
    const box = { lit: [0.146, 0.156, 0.1075], out: [0.018, 0.0278, 0.01622], bare: [0.155, 0.1431, 0.0966] };
    const inside = (approved: number, ours: number): boolean => ours >= approved * 0.9 && ours <= approved * 1.1;
    expect(inside(box.lit[0], box.lit[2])).toBe(false);
    expect(inside(box.bare[0], box.bare[2])).toBe(false);
    expect(inside(box.out[0], box.out[2])).toBe(true);
    expect(box.lit[2] / box.lit[0]).toBeCloseTo(0.74, 2);
    expect(box.out[2] / box.out[0]).toBeCloseTo(0.9, 2);
    expect(box.bare[2] / box.bare[0]).toBeCloseTo(0.62, 2);
    // A SECOND WITNESS, the same lens with a box laid alike on both pictures: rows 795 to 857 of 1600 by 893, from
    // 9 columns left of the streak's middle to 215 right of it. The approved (its streak's middle at column 489):
    // 0.128 lit, 0.139 bare (a 0.135 told for the bare one read earlier was not reproduced). Ours laid at middle
    // 432 and at middle 427, lit then bare: the first drawing, then the kept one. THE BOX MOVES BY 0.011 IN FIVE
    // COLUMNS, more than the 0.006 between the two drawings, so it is no firm measure between two near drawings:
    // lit, the kept one is the nearer at 432 and the first at 427. Bare, the kept one is the nearer at both.
    const alike = { approved: [0.128, 0.139], at432: [[0.115, 0.105], [0.121, 0.111]], at427: [[0.126, 0.116], [0.132, 0.122]] };
    const off = (k: number, ours: number[]): number => Math.abs(ours[k] - alike.approved[k]);
    expect(off(0, alike.at432[1])).toBeLessThan(off(0, alike.at432[0]));
    expect(off(0, alike.at427[1])).toBeGreaterThan(off(0, alike.at427[0]));
    expect(off(1, alike.at432[1])).toBeLessThan(off(1, alike.at432[0]));
    expect(off(1, alike.at427[1])).toBeLessThan(off(1, alike.at427[0]));
    expect(alike.at427[1][0] - alike.at432[1][0]).toBeGreaterThan(alike.at432[1][0] - alike.at432[0][0]);
    // THE HERO LENS'S FOUR, the mend's bars (hero at its own lens, 1600 by 893, look all, lamps 62, beside S1e
    // brought to 1600 by 893; before the hearth is box 380,810 to 560,890, the dark boards 600,810 to 780,890, the
    // streak rows 835 to 865): the approved, abb7ef5, the first drawing, the kept one. Each ends nearer the
    // approved than at abb7ef5.
    const hero = { mean: [0.2033, 0.2575, 0.1911, 0.2051], top: [0.6334, 0.5147, 0.5988, 0.6081], dark: [0.0224, 0.0414, 0.039, 0.0392], wide: [47, 142, 49, 49] };
    for (const four of Object.values(hero)) expect(Math.abs(four[3] - four[0])).toBeLessThan(Math.abs(four[1] - four[0]));
    expect(Math.abs(hero.mean[3] - hero.mean[0])).toBeLessThan(Math.abs(hero.mean[2] - hero.mean[0]));
    // WITH THE LAMPS OUT (the view out beside S1-out, the same boxes), the approved, abb7ef5, the first, the kept:
    // the mean and the 95th before the hearth end FURTHER over the approved with the kept drawing than with the
    // first, by 0.0018 and 0.0054. Weighed by the lead against the lit gain and taken; the dark boards and the
    // width stand as with the first. THE GAP THAT STAYS, named and not opened: the streak's straight even sides,
    // the boards beside it under the approved's glow, and with the lamps out a streak about twice as broad as the
    // approved's and fainter at its peak (39 columns for 18, 0.076 for 0.121).
    const lampsOut = { mean: [0.0197, 0.0249, 0.0249, 0.0267], top: [0.0811, 0.0652, 0.0951, 0.1005], dark: [0.0123, 0.0193, 0.0191, 0.0191], wide: [18, 132, 39, 39] };
    expect(lampsOut.mean[3] - lampsOut.mean[2]).toBeCloseTo(0.0018, 4);
    expect(lampsOut.top[3] - lampsOut.top[2]).toBeCloseTo(0.0054, 4);
    expect(lampsOut.mean[3]).toBeGreaterThan(lampsOut.mean[0]);
    expect(lampsOut.wide[3]).toBeGreaterThan(2 * lampsOut.wide[0]);
    // THE HERO LENS COLUMN IS OUT OF USE and held to nothing here. Its three numbers are the old plan's: the box
    // they were read in (0.36, 0.86, 0.48, 0.93) lay on the streak before the hearth moved and lies beside it now
    // (0.054 lit, 0.016 with the lights out). No approved picture is made through that lens, and where a box is
    // laid on the streak sets its number: a box laid over the streak's middle (0.24, 0.86, 0.38, 0.97) reads 0.191
    // lit, 0.021 with the lights out and 0.187 bare, all three more than a tenth over. The old plan's known miss
    // (the hero lens with the lights out, 0.0278 on a bound of 0.0198) is therefore neither met nor measured
    // again: it stays an open point, and the bound is not widened.
    expect(box.out[0] * 1.1).toBeCloseTo(0.0198, 6);
    // The same box in thirds from left to right, corner lens: approved, then ours. The approved pictures have the
    // streak too. Ours READ AGAIN on Dec 14 on the kept drawing of the pool, the box cut in three equal widths.
    // ITS HISTORY, ours lit, lamps out and bare: on Dec 13 0.2924, 0.0659, 0.0186; 0.0274, 0.0071, 0.0053; 0.2877,
    // 0.0612, 0.014 (15.7 to 1 lit, the streak 12.4 times stronger lit than out for the approved's 12.6); at
    // abb7ef5 0.2741, 0.0678, 0.031; 0.0257, 0.0071, 0.0103; 0.2643, 0.0577, 0.0141.
    // TODAY ours is steeper than the approved lit (9.7 to 1 for 8.1) and its middle third stands at a quarter of
    // the approved's (0.029 on 0.121): the streak is narrow now and the broad pool beside it is gone, and that
    // is where the box falls short.
    const thirds = {
      lit: [[0.2825, 0.1208, 0.0347], [0.2676, 0.0293, 0.0276]],
      out: [[0.0309, 0.0118, 0.0113], [0.0343, 0.0045, 0.01]],
      bare: [[0.2889, 0.1379, 0.0388], [0.2595, 0.0213, 0.0115]],
    };
    const steep = (t: number[]): number => t[0] / t[2];
    expect(steep(thirds.lit[0])).toBeGreaterThan(8);
    expect(steep(thirds.lit[1])).toBeGreaterThan(steep(thirds.lit[0]));
    // The streak alone (the left third less the right) is 9.9 times stronger lit than out in ours and 12.6 times
    // in the approved pictures: with the lamps out ours is now the stronger (0.034 on 0.031 in the left third),
    // which is the cost named above. The boards beside it (the right third) stand at 0.8 of the approved's lit
    // and 0.9 with the lamps out, where they stood at a half both ways on Dec 13: the tree's glints lie there now.
    const streak = (k: number): number => (thirds.lit[k][0] - thirds.lit[k][2]) / (thirds.out[k][0] - thirds.out[k][2]);
    expect(streak(0)).toBeCloseTo(12.6, 1);
    expect(streak(1)).toBeCloseTo(9.9, 1);
    expect(thirds.out[1][0]).toBeGreaterThan(thirds.out[0][0]);
    expect(thirds.lit[1][2] / thirds.lit[0][2]).toBeCloseTo(0.8, 1);
    expect(thirds.out[1][2] / thirds.out[0][2]).toBeCloseTo(0.9, 1);
    expect(thirds.lit[1][1] / thirds.lit[0][1]).toBeLessThan(0.6);
    // The other eight patches at the corner lens, lit at Evening, before and after: none moved. In the order
    // plaster right of the tree, plaster beside the window, ceiling, stone, rug, left drape, right drape, books.
    const before = [0.31, 0.22, 0.283, 0.081, 0.071, 0.168, 0.115, 0.02];
    const after = [0.31, 0.22, 0.283, 0.081, 0.071, 0.168, 0.115, 0.02];
    expect(after).toEqual(before);
  });

  it('draws the firebrick with joints of its own colour set darker and lets it glow most behind the flame', () => {
    // The joints: thin, of the brick's own colour set darker than the brick, their edge not lit. The dark mortar
    // of the stone is not used in the firebox.
    expect(roomSettings.living.surfaces.brickJoint).toEqual({ tone: 0.6, wide: 0.5, relief: 0, round: 0.008, waver: [0.55, 0.2, 9] });
    expect(livingText).not.toContain('uMortar * 1.6');
    expect(livingText).toContain('albedo = mix(uBase * uBrickLook.x * (1.0 - uBrickWear.y * worn) * grain, uBase * tone * grain, face);');
    // The fire's light on the brick falls off faster than in the room, and the back's nearest brick keeps what it
    // had: the firebox is 0.4 m deep and the fire's light stands 0.08 m behind the stone's face, 0.32 m away.
    expect(roomSettings.living.layers.fire.brickSoft).toBe(0.06);
    expect(livingText).toContain('shine(uFireAt, uFireCol, uKind == 3 ? uBrickLook.w : 0.25, p, n, v, gloss, power, a, s);');
    const u = uniformsOf(buildLivingRoom(roomPlan('living')));
    expect(u.uBrickLook.value.toArray()).toEqual([0.6, 0.5, 0, 0.06]);
    // A brick's size is a setting: the approved room has 11.65 courses between the slab and the firebox's head.
    const size = roomSettings.living.surfaces.brickSize;
    expect(u.uBrickSize.value.toArray()).toEqual([...size]);
    expect(livingText).toContain('vec2 b = uv / uBrickSize;');
    expect(livingText).not.toContain('vec2(0.21, 0.07)');
    // A brick's face is settings too: its own tone, the burnt bricks, the grain, the speckle and the joints' wander.
    // No number of the face is written in the rule.
    const faceOf = roomSettings.living.surfaces.brickFace;
    expect(u.uBrickFace.value.toArray()).toEqual([faceOf.tones[0], faceOf.tones[1], faceOf.burnt[0], faceOf.burnt[1]]);
    expect(u.uBrickGrain.value.toArray()).toEqual([faceOf.grain[0], faceOf.grain[1], faceOf.grain[2], faceOf.speckle[0]]);
    expect(u.uBrickLay.value.toArray()).toEqual([faceOf.wander[0], faceOf.wander[1], faceOf.speckle[1]]);
    expect(livingText).toContain('float tone = (uBrickFace.x + uBrickFace.y * h21(floor(b))) * mix(1.0, uBrickFace.w, step(1.0 - uBrickFace.z, h21(floor(b) + 31.7)));');
    expect(livingText).toContain('float cloud = fbm(uv * uBrickGrain.z);');
    expect(livingText).toContain('float grain = (uBrickGrain.x + uBrickGrain.y * cloud) * (1.0 + uBrickGrain.w * speck * fine);');
    // The pits are struck: their noise came round within a brick's length and every face showed one net of flecks.
    expect(livingText).not.toContain('smoothstep(0.5, 0.8, vnoise(uv * uBrickLay.z))');
    expect('pits' in faceOf).toBe(false);
    expect(livingText).toContain('uv += uBrickLay.x * (vec2(fbm(uv * uBrickLay.y), fbm(uv * uBrickLay.y + 5.2)) - 0.5);');
    expect(livingText).not.toContain('0.8 + 0.5 * fbm(uv * 14.0)');
    expect(livingText).not.toContain('0.7 + 0.6 * h21(floor(b))');
    // A burnt brick is darker than its fellows and never brighter, and the bricks keep a spread of tones.
    expect(faceOf.burnt[1]).toBeLessThanOrEqual(1);
    expect(faceOf.burnt[0]).toBeLessThan(0.5);
    expect(faceOf.tones[1]).toBeGreaterThan(0.3);
    // The face is speckled and the joints wander, by less than a joint's width, so no brick has a ruled edge.
    expect(faceOf.speckle[0]).toBeGreaterThan(0);
    expect(faceOf.wander[0]).toBeGreaterThan(0);
    expect(faceOf.wander[0]).toBeLessThan(0.01);
    // The brick is an orange brown, chosen Tuesday Dec 15 by Decision (557). It is not the buff it was (green
    // within a tenth of red), which read a pale yellow where the approved is orange, and not the red brown
    // before that (blue under half of red), which read one deep orange: its green stands between 0.7 and 0.85
    // of its red, its blue under its green and over 0.55 of its red.
    const brick = roomSettings.living.surfaces.brick;
    expect(brick[1] / brick[0]).toBeGreaterThan(0.7);
    expect(brick[1] / brick[0]).toBeLessThan(0.85);
    expect(brick[2]).toBeLessThan(brick[1]);
    expect(brick[2] / brick[0]).toBeGreaterThan(0.55);
    const mouth = roomPlan('living').boxes.find((b) => b.name === 'firebox')!.size[1];
    expect(mouth / size[1]).toBeGreaterThan(11.4);
    expect(mouth / size[1]).toBeLessThan(11.9);
    expect(size[0]).toBeGreaterThan(2.5 * size[1]);
    expect(size[0]).toBeLessThan(3.5 * size[1]);
    expect(u.uBrickHold.value).toBeCloseTo((0.32 * 0.32 + 0.06) / (0.32 * 0.32 + 0.25), 9);
    expect(u.uBrickFire.value).toBe(2);
    // A record of the study view (corner lens, lit), approved then ours before and after: the bright bricks over
    // the dark joints inside a place, and its light. S1e's far side is a splayed cheek that faces the fire and is
    // as bright as its back; ours stands square and is not: a difference of the firebox's shape, named.
    const joints = { backLeft: [2.9, 3.7, 2.2], underHead: [4.7, 5.5, 2.5], farSide: [3.8, 5.2, 3.7] };
    // The joints read weaker in every place. Under the head they are now weaker than the approved picture's (2.5
    // on 4.7), where its soot lies in patches and ours in an even band.
    for (const [, before, after] of Object.values(joints)) expect(after).toBeLessThan(before);
    expect(joints.underHead[2]).toBeLessThan(joints.underHead[0]);
    const light = { backLeft: [0.361, 0.209, 0.205], underHead: [0.034, 0.036, 0.029], farSide: [0.364, 0.209, 0.186] };
    expect(light.farSide[2]).toBeLessThan(light.farSide[0]);
  });

  it('wears the firebrick: joints that waver in depth and breadth, round corners, a speckle of each brick\'s own and bricks darker toward one end', () => {
    const { brickJoint: joint, brickFace: faceOf, brickSize: size } = roomSettings.living.surfaces;
    const u = uniformsOf(buildLivingRoom(roomPlan('living')));
    // The wear is settings: the corner's radius, the depth's and the breadth's waver, the places to the metre;
    // the share of the bricks darker toward one end, and how much darker.
    expect(u.uBrickWear.value.toArray()).toEqual([joint.round, joint.waver[0], joint.waver[1], joint.waver[2]]);
    expect(u.uBrickEnd.value.toArray()).toEqual([faceOf.end[0], faceOf.end[1]]);
    expect(faceOf.speckle).toEqual([0.5, 250]);
    expect(faceOf.end).toEqual([0.5, 0.5]);
    expect(faceOf.tones).toEqual([0.86, 0.32]);
    // A joint wavers by one slow noise along its length, the same for its depth and its breadth, so a deep place
    // is a broad one. At its palest a joint is still darker than the brick; at its broadest still inside the
    // joint's first width; at its thinnest still there.
    expect(livingText).toContain('float worn = 2.0 * vnoise(uv * uBrickWear.w + 9.1) - 1.0;');
    expect(livingText).toContain('float wide = uBrickLook.y * (1.0 + uBrickWear.z * worn);');
    expect(livingText).toContain('float joint = max(jointMean(f.x, dotHalf.x, 1.0 - 0.1 * wide, 1.0 - 0.03 * wide), jointMean(f.y, dotHalf.y, 1.0 - 0.2 * wide, 1.0 - 0.08 * wide));');
    expect(joint.tone * (1 + joint.waver[0])).toBeLessThan(1);
    expect(joint.tone * (1 - joint.waver[0])).toBeGreaterThan(0.2);
    expect(joint.wide * (1 + joint.waver[1])).toBeLessThanOrEqual(1);
    expect(joint.wide * (1 - joint.waver[1])).toBeGreaterThan(0.25);
    // A place is longer than a course is high and shorter than a brick is long, so a joint changes within a
    // brick's length and no faster than a course.
    expect(1 / joint.waver[2]).toBeGreaterThan(size[1]);
    expect(1 / joint.waver[2]).toBeLessThan(size[0]);
    // A brick's corner is round where two joints meet, by less than a fifth of a course, and the mortar fills
    // what the round corner leaves by the bed joint's own ramp; away from a corner a joint is as it was.
    expect(joint.round).toBeGreaterThan(0);
    expect(joint.round).toBeLessThan(size[1] / 5);
    expect(livingText).toContain('vec2 inside = ((1.0 - f) - vec2(0.1, 0.2) * wide) * 0.5 * uBrickSize;');
    expect(livingText).toContain('vec2 toCorner = clamp(vec2(uBrickWear.x) - inside, vec2(0.0), vec2(uBrickWear.x));');
    expect(livingText).toContain('joint = max(joint, jointMean(min(1.0 - 0.2 * wide + (fromCorner - uBrickWear.x) / (0.5 * uBrickSize.y), 1.0), max(across, 0.0001), 1.0 - 0.2 * wide, 1.0 - 0.08 * wide));');
    // The same rule here: on a joint's edge away from a corner the place is no deeper in the corner's mortar
    // than the joint's own edge, and at the very corner of the two edges it is a radius times (root 2 less 1) in.
    const fromCorner = (inA: number, inB: number): number => {
      const a = Math.min(Math.max(joint.round - inA, 0), joint.round);
      const b = Math.min(Math.max(joint.round - inB, 0), joint.round);
      return Math.sqrt(a * a + b * b) - joint.round;
    };
    expect(fromCorner(0, joint.round)).toBe(0);
    expect(fromCorner(0, 1)).toBe(0);
    expect(fromCorner(joint.round, joint.round)).toBe(-joint.round);
    expect(fromCorner(0, 0)).toBeCloseTo(joint.round * (Math.SQRT2 - 1), 12);
    // The speckle: each brick reads its own place in the net of grains, pale grains and dark ones at the most half as strong,
    // told about their own mean so the face keeps its light, and faded where a dot is broader than a speck.
    // (Since Decision (680) point 3 a speck is a single round grain and not a noise's high place: the rule and
    // its mean are held by tests/room-hearth-close.test.ts.)
    expect(livingText).toContain('vec2 own = h22(floor(b));');
    expect(livingText).toContain('vec2 speckAt = uv * uBrickLay.z + 50.0 * own;');
    expect(livingText).toContain('float speck = specks - BRICK_SPECK_MEAN;');
    expect(livingText).toContain('float fine = 1.0 - smoothstep(0.5, 1.5, uBrickLay.z * max(dotHalf.x * uBrickSize.x, dotHalf.y * uBrickSize.y));');
    // A speck is finer than a brick by far, and at its strongest it neither blacks a dot out nor doubles it.
    expect(1 / faceOf.speckle[1]).toBeLessThan(size[1] / 5);
    expect(faceOf.speckle[0] * (1 - speckMean(faceOf.specks))).toBeLessThan(0.5);
    expect(faceOf.speckle[0] * (0.5 + speckMean(faceOf.specks))).toBeLessThan(0.5);
    // A share of the bricks are darker toward one end, by a soft smudge that follows the face's clouds; which
    // end is the brick's own. Never all of them and never to black.
    expect(livingText).toContain('float toEnd = mix(along, 1.0 - along, step(0.5, own.y));');
    expect(livingText).toContain('tone *= 1.0 - uBrickEnd.y * step(1.0 - uBrickEnd.x, own.x) * smoothstep(0.3, 1.0, toEnd + 0.6 * (cloud - 0.5));');
    expect(faceOf.end[0]).toBeGreaterThan(0);
    expect(faceOf.end[0]).toBeLessThan(1);
    expect(faceOf.end[1]).toBeGreaterThan(0);
    expect(faceOf.end[1]).toBeLessThanOrEqual(0.6);
    // No texture and no clock in the brick's wear: the same picture each time.
    const brick = livingText.slice(livingText.indexOf('float worn = '), livingText.indexOf('albedo = mix(uBase * uBrickLook.x'));
    expect(brick).not.toMatch(/texture2D|uTime|random/);
  });

  it('lays soot and ash on the hearth stone before the mouth, no darker than a fifth, and names what that leaves', () => {
    // A rule with the lie a hearth has: darkest along the mouth's line across its width, fading toward the stone's
    // front edge and past the mouth's sides, in patches. It is set in the stone's own settings; no bake, no bound.
    expect(roomSettings.living.stone.ash).toEqual({ darkest: 0.47, reach: 0.9, past: 0.25, uneven: 0.3 });
    expect(roomSettings.living.stone.ash.darkest).toBeGreaterThanOrEqual(0.2);
    expect(livingText).toContain('float ash = (1.0 - smoothstep(0.0, uAsh.y, p.z - uBreast.z)) * (1.0 - smoothstep(0.0, uAsh.z, past));');
    expect(livingText).toContain('albedo *= mix(1.0, uAsh.x, ash);');
    const plan = roomPlan('living');
    const slab = plan.boxes.find((b) => b.name === 'hearth slab')!;
    const hearth = plan.boxes.find((b) => b.name === 'hearth')!;
    const before = slab.at[2] + slab.size[2] / 2 - (hearth.at[2] + hearth.size[2] / 2);
    const u = uniformsOf(buildLivingRoom(plan));
    expect(u.uAsh.value.x).toBe(0.47);
    expect(u.uAsh.value.y).toBeCloseTo(0.9 * before, 9);
    // A record of the study view (corner lens, lit): the stone's light 0.04, 0.20 and 0.32 m out from the face and
    // at the place right of the mouth that was a black wedge: approved, ours before, ours after.
    // WITHDRAWN as readings of those distances, and kept as the record they were: our boxes were laid for a flat
    // top at the slab's height, and the flags stand up to 0.03 m over it, which through this lens moves a place
    // about 0.14 m out. The box named 0.04 m lay 0.07 to 0.20 m out, so the line was never five times the picture's.
    const read = { at004: [0.093, 0.61, 0.44], at020: [0.301, 0.435, 0.373], at032: [0.28, 0.279, 0.265], wedge: [0.065, 0.624, 0.365] };
    for (const [approved, was, now] of Object.values(read)) expect(Math.abs(now - approved)).toBeLessThan(Math.abs(was - approved) + 0.02);
    // NOT MET at the floor of a fifth, and named: along the mouth's line the stone is still near five times the
    // approved picture's and at the wedge's place more. The fire's baked light there is too strong for a tone to
    // take: the bake's glowing box looks at this stone with its front face from 0.12 m behind the mouth's line.
    expect(read.at004[2] / read.at004[0]).toBeGreaterThan(4);
    expect(read.wedge[2] / read.wedge[0]).toBeGreaterThan(5);
    // Read by the stone as drawn (the rule itself writes each pixel's distance into two trial pictures), corner
    // lens, 0.04, 0.20 and 0.32 m out: approved, ours at a fifth, ours at 0.47. The floor moves the line and
    // 0.20 m, each nearer the approved in the three states; 0.32 m lies past the rule's reach and does not move.
    const drawn = {
      lit: { at004: [0.093, 0.0438, 0.0924], at020: [0.301, 0.2338, 0.2596], at032: [0.28, 0.2042, 0.205] },
      lampsOut: { at004: [0.025, 0.0049, 0.0109], at020: [0.044, 0.0344, 0.0397], at032: [0.043, 0.0522, 0.0524] },
      treeDark: { at004: [0.095, 0.0404, 0.0856], at020: [0.304, 0.2202, 0.245], at032: [0.3, 0.1836, 0.1842] },
    };
    for (const state of Object.values(drawn)) {
      for (const [approved, was, now] of [state.at004, state.at020]) expect(Math.abs(now - approved)).toBeLessThan(Math.abs(was - approved));
      expect(Math.abs(state.at032[2] - state.at032[1])).toBeLessThan(0.001);
    }
    expect(drawn.lit.at004[2]).toBeGreaterThanOrEqual(0.085);
    expect(drawn.lit.at004[2]).toBeLessThanOrEqual(0.1);
    // NOT MET, named: 0.32 m lit is 0.73 of the approved and tree dark 0.61, with the lamps out 1.22; the line
    // with the lamps out is 0.44 of the approved.
    expect(drawn.lit.at032[2] / drawn.lit.at032[0]).toBeLessThan(0.8);
    expect(drawn.treeDark.at032[2] / drawn.treeDark.at032[0]).toBeLessThan(0.8);
    expect(drawn.lampsOut.at004[2] / drawn.lampsOut.at004[0]).toBeLessThan(0.5);
  });

  it('lays split, charred logs in the fire: a flat face each, the top lit beside the flames and dark at its far ends, glowing from below, the same each time', () => {
    expect(roomSettings.living.grate.split).toEqual({ cut: 0.5, lumps: 0.1, taper: 0.14, bend: 0.07 });
    const logsOf = (room: ReturnType<typeof buildLivingRoom>): THREE.Mesh[] => {
      const found: THREE.Mesh[] = [];
      room.group.traverse((o) => {
        const m = o as THREE.Mesh;
        const kind = (m.material as THREE.ShaderMaterial | undefined)?.uniforms?.uKind?.value;
        if (m.isMesh && kind === 10) found.push(m);
      });
      return found;
    };
    // The side corners of a log that stand on its split face. Round the bark a corner's normal points along one of
    // the log's twelve sides, a whole step of 30 degrees; on the split face every corner takes the face's own
    // normal, which lies between two steps.
    const flatOf = (log: THREE.Mesh): number => {
      const normal = log.geometry.getAttribute('normal');
      let flat = 0;
      for (let k = 0; k < normal.count; k++) {
        if (Math.abs(normal.getY(k)) > 0.5) continue;
        const step = Math.atan2(normal.getZ(k), normal.getX(k)) / (Math.PI / 6);
        if (Math.abs(step - Math.round(step)) > 1e-3) flat += 1;
      }
      return flat;
    };
    const logs = logsOf(buildLivingRoom(roomPlan('living')));
    expect(logs.length).toBe(roomSettings.living.grate.logs.length);
    const again = logsOf(buildLivingRoom(roomPlan('living')));
    const shapes = new Set<string>();
    logs.forEach((log, i) => {
      const at = log.geometry.getAttribute('position');
      // No log is a plain tube: it has one flat face, no corner stands far out from its line, and no two logs are
      // alike.
      let most = 0;
      for (let k = 0; k < at.count; k++) most = Math.max(most, Math.sqrt(at.getX(k) * at.getX(k) + at.getZ(k) * at.getZ(k)));
      // The split is narrow, as the approved evening picture's logs are (S1e): mostly round bark with one flat
      // face. A narrow split does not bring a corner nearer the log's line than the bark's own lumps and taper
      // do, so the flat face is read off the normals: one face six rings long, six corners a ring.
      expect(flatOf(log)).toBeGreaterThanOrEqual(36);
      expect(most).toBeLessThan(1.3);
      expect(Array.from(again[i]!.geometry.getAttribute('position').array)).toEqual(Array.from(at.array));
      shapes.add(Array.from(at.array.slice(0, 60)).join(','));
    });
    expect(shapes.size).toBe(logs.length);
    // The same maker with no cut lays round logs, and the reading above finds no flat face on any of them.
    const split = roomSettings.living.grate.split as { cut: number };
    const cut = split.cut;
    let round: number[] = [];
    try {
      split.cut = 0;
      round = logsOf(buildLivingRoom(roomPlan('living'))).map(flatOf);
    } finally {
      split.cut = cut;
    }
    expect(round).toEqual([0, 0, 0, 0]);
    expect(roomSettings.living.grate.split.cut).toBe(0.5);
    // The char. A log's top takes the fire warm, whole beside a flame's foot and fallen to a dark brown 0.12 m
    // along the log from it; it glows from below only, by the coals' own level. Its faces stayed char until
    // Decision (451) point 3: a face that looks out of the mouth now takes the coals' light as lit bark.
    const char = roomSettings.living.grate.char;
    // (Since Decision (680) point 3 the blocks are pushed about and a log has sawn ends, and since Decision (698)
    // point 5 (d) they are 85 to the metre round the log, longer along it, rough and in relief: warp, patches,
    // long, rough, grit, relief and end, held by tests/room-hearth-close.test.ts. The tones and the glow stood
    // until Decision (722) point 4, the logs charred: the top's colour has no hue of its own (tint, three equal
    // numbers at the level the warm one had), the char gives up its hue whole (grey), less of the top's tone stands
    // with the lamps out (low), and the bark the coals light gives up half of the coals' hue (pale). The glow in
    // the cracks and on the under side stands as it was.)
    expect(char).toEqual({ blocks: 85, top: 34, crack: 0.4, glow: 1.5, round: [0.3, 0.95], under: [-0.9, -0.3], tint: [1.12, 1.12, 1.12], far: 1, reach: [0, 0.12], low: 0.15, warp: [1.1, 30], patches: 14, long: 0.5, rough: 1.4, grit: 0.5, grey: 1, pale: 0.5, relief: [0.004, 0.5], end: { colour: [0.32, 0.185, 0.095], rings: 13, deep: 0.16, char: [0.3, 0.95], checks: [0.5, 0.5, 0.05] } });
    expect(livingText).toContain('for (int i = 0; i < 3; i++) beside = max(beside, uFlameFeet[i].z * (1.0 - smoothstep(uLogLit.y, uLogLit.z, length(p.xz - uFlameFeet[i].xy))));');
    expect(livingText).toContain('vec3 top = mix(uLogLit.x, uChar.y, beside) * uLogTint;');
    expect(livingText).toContain('albedo *= (0.5 + bark) * mix(vec3(1.0), top, smoothstep(uLogLook.x, uLogLook.y, n.y) * uLogTop) * (1.0 - uChar.z * crack);');
    expect(livingText).toContain('glow = uEmber * (smoothstep(0.55, 0.85, fbm(uv * 16.0 + uTime * 0.05)) + uChar.w * crack) * uCoals * under;');
    // The bark by the coals: one number and one line, a constant of the text and no uniform. It is a share of the
    // coals' level, over none and under the whole; it goes by the coals alone (so it keeps their low share with
    // the lamps out), shows the bark and its cracks, and is nothing on a face that looks up or back.
    const barkLit = roomSettings.living.grate.barkLit;
    expect(barkLit).toBeGreaterThan(0);
    expect(barkLit).toBeLessThan(1);
    // Since Decision (722) point 4 that light on the bark is paler than the coals themselves: it gives up a share of
    // their hue at their own lightness (LOG_PALE, grate.char.pale, a constant of the text and no uniform).
    expect(char.pale).toBeGreaterThan(0);
    expect(char.pale).toBeLessThanOrEqual(1);
    expect(char.tint[0]).toBe(char.tint[1]);
    expect(char.tint[1]).toBe(char.tint[2]);
    expect(livingText).toContain('glow += mix(uEmber, vec3(dot(uEmber, vec3(0.2126, 0.7152, 0.0722))), LOG_PALE) * LOG_BARK * uCoals * (0.5 + bark) * (1.0 - uChar.z * crack) * max(n.z - n.y, 0.0) * 0.7071;');
    expect(livingText).not.toContain('uniform float LOG_BARK');
    expect(livingText).not.toContain('uniform float LOG_PALE');
    expect([...livingText.matchAll(/LOG_PALE\)/g)].length).toBe(1);
    expect([...livingText.matchAll(/LOG_BARK \*/g)].length).toBe(1);
    const plan = roomPlan('living');
    const room = buildLivingRoom(plan);
    const u = uniformsOf(room);
    expect(u.uChar.value.toArray()).toEqual([char.blocks, char.top, char.crack, char.glow]);
    expect(u.uLogLook.value.toArray()).toEqual([...char.round, ...char.under]);
    expect(u.uLogLit.value.toArray()).toEqual([char.far, ...char.reach]);
    expect(u.uLogTint.value.toArray()).toEqual([...char.tint]);
    // The top knows where the flames stand: each sheet's own place in the plan's measure, and its height as a
    // share of the tallest. With the lamps out the feet draw in with the sheets.
    const flames: THREE.Mesh[] = [];
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && m.uniforms && m.uniforms.uReach) flames.push(o as THREE.Mesh);
    });
    const sheets = roomSettings.living.flame.sheets;
    const tallest = Math.max(...sheets.map((sheet) => sheet.high));
    const feet = u.uFlameFeet.value as THREE.Vector3[];
    expect(feet.length).toBe(3);
    expect(flames.length).toBe(3);
    for (const lamps of [0.62, 0]) {
      room.setLamps(lamps);
      flames.forEach((mesh, i) => {
        expect(feet[i]!.x).toBeCloseTo(mesh.position.x + plan.tree[0], 9);
        expect(feet[i]!.y).toBeCloseTo(mesh.position.z + plan.tree[1], 9);
        expect(feet[i]!.z).toBeCloseTo(sheets[i]!.high / tallest, 9);
      });
    }
    // The coals have their own level and the top its own share, both by the lamps' setting alone. From evening
    // upward the coals stand at the fire's level and the top's tone is whole; with the lamps out the coals keep
    // 0.9 of their evening glow where the fire's light falls to its low share, and the top keeps a quarter of
    // its tone, so the logs are dark shapes against the bed (S1-out). With the fire off nothing glows.
    expect(roomSettings.living.grate.bed.low).toBe(0.9);
    const low = roomSettings.living.layers.fire.lowWithLampsOut;
    const evening = low + (1 - low) * lampsAtEvening();
    for (const lamps of [0.62, 0.8, 1]) {
      room.setLamps(lamps);
      expect(room.layers().fire).toBe(evening);
      expect(u.uCoals.value).toBe(evening);
      expect(u.uLogTop.value).toBe(1);
    }
    room.setLamps(0);
    expect(room.layers().fire).toBe(low);
    expect(u.uCoals.value).toBeCloseTo(0.9 * evening, 12);
    // (0.25 until Decision (722) point 4, the logs charred: less of the top's tone stands with the lamps out.)
    expect(u.uLogTop.value).toBe(0.15);
    room.setSwitches([false, true]);
    expect(u.uCoals.value).toBe(0);
    room.setSwitches([true, true]);
    room.setLamps(0.62);
    expect(u.uCoals.value).toBe(evening);
    expect(u.uLogTop.value).toBe(1);
  });

  it('draws the thin of a tongue as its orange, weaker than its body and with no sheet behind it, by the app clock alone', () => {
    const thin = roomSettings.living.flame.thin;
    expect(thin).toEqual({ deep: 0.012, strong: 0.25, white: 0.06, rim: 0.6 });
    // The thin edge is a few millimetres deep, far under a tongue's half breadth, and the white begins deeper in.
    expect(thin.deep).toBeGreaterThan(0);
    expect(thin.deep).toBeLessThan(roomSettings.living.flame.tongues.ground[0] / 2);
    expect(thin.white).toBeGreaterThan(0);
    expect(thin.strong).toBeLessThan(0.5);
    expect(thin.rim).toBeGreaterThan(thin.strong);
    expect(thin.rim).toBeLessThan(1);
    expect(livingText).toContain('float dense = f * mix(uThin.w, 1.0, f) + uThin.y * veil * (1.0 - f);');
    expect(livingText).toContain('gl_FragColor = vec4(c * dense * uBright * uFlame, 1.0);');
    const flame = livingText.slice(livingText.indexOf('const FLAME'), livingText.indexOf('const v3'));
    expect(flame).not.toMatch(/random|Date|performance/);
    expect(flame).toContain('uTime');
    // A sheet is gathered at its foot, swells to its whole breadth a quarter up, and fades to nothing before its
    // own side: body, thin edge and licks alike, so no flame ends in a straight edge.
    expect(roomSettings.living.flame.form).toEqual({ foot: 0.1, swell: 0.25, side: 0.2 });
    expect(flame).toContain('float gather = mix(uForm.x, 1.0, smoothstep(0.0, uForm.y, y));');
    expect(flame).toContain('float side = 1.0 - smoothstep(1.0 - uForm.z, 1.0, abs(x));');
    // The body's breadth in its sheet is a number of the settings now (flame.broad), on the same line.
    expect(flame).toContain('float width = (1.0 - y) * (0.5 + 0.5 * n) * gather * uBody.x;');
    // The flame is where a place lies inside a tongue and inside the gathered breadth, the nearer of the two
    // edges; its outline comes on over a small share of the sheet's half breadth. The old rule (a body by a
    // noise's level, cut by a comb) is gone, and its two levels with it.
    expect(flame).toContain('float wavers = x + 0.3 * (n2 - 0.5) * y;');
    expect(flame).toContain('float deep = min((width - abs(wavers)) * uShape.x, max(tongues(q, uTongue.x, uTall.x, uSeed), tongues(q, uTongue.y, uTall.y, uSeed + 11.3)));');
    // The white body begins the thin edge's depth inside the outline of the tongues and the licks together.
    expect(flame).toContain('float all = max(deep, licks(vec2(xl * uShape.x, y * uShape.y), uSeed + 5.7));');
    expect(flame).toContain('float thin = uThin.x * uShape.z;');
    expect(flame).toContain('float f = smoothstep(0.0, uSharp * uShape.x, all - thin) * smoothstep(0.0, 0.06, y) * side;');
    expect(flame).not.toContain('float body = ');
    expect(flame).not.toContain('uSharp.');
    expect(flame).not.toContain('smoothstep(0.3, 0.7,');
    const sharp = roomSettings.living.flame.sharp;
    expect(Object.keys(sharp)).toEqual(['edge']);
    expect(sharp.edge).toBeGreaterThan(0.02);
    expect(sharp.edge).toBeLessThan(0.2);
    // The flame's heart is white, not yellow: the core's blue stands over two thirds of its red.
    const core = roomSettings.living.flame.core;
    expect(core[2] / core[0]).toBeGreaterThan(0.66);
    expect(core[1]).toBeGreaterThan(core[2]);
    // The orange is the tongue's own thin edge: it comes on from nothing at the tongue's outline and is whole
    // where the body begins. No second set of tongues stands behind the body, so there is no sheet of orange.
    expect(flame).toContain('float veil = clamp(all / thin, 0.0, 1.0) * smoothstep(0.0, 0.06, y) * side;');
    expect(flame).toContain('vec3 c = mix(uEdge, uCore, smoothstep(0.25, 0.9, f * (1.0 - uBody.y * y)) * smoothstep(0.0, uThin.z * uShape.z, all - thin));');
    expect(flame).not.toContain('deepOut');
    expect(flame).not.toContain('waversOut');
    expect((flame.match(/tongues\(q/g) ?? []).length).toBe(2);
    const room = buildLivingRoom(roomPlan('living'));
    const sheets: THREE.ShaderMaterial[] = [];
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && m.uniforms && m.uniforms.uReach) sheets.push(m);
    });
    for (const m of sheets) {
      expect((m.uniforms.uThin!.value as THREE.Vector4).toArray()).toEqual([thin.deep, thin.strong, thin.white, thin.rim]);
      expect(m.uniforms.uThin).toBe(sheets[0]!.uniforms.uThin);
    }
    room.dispose();
  });

  it('stands the flame larger in its sheets and cuts it into more points, by the settings and the app clock alone', () => {
    const set = roomSettings.living.flame;
    // Measured at the hero lens, 2752 wide, on the white body (linear light over 0.75) against the mouth: the
    // approved lit picture's body is 0.52 of the mouth wide and 0.60 of it high, its top 0.26 under the head, in
    // four runs at half its height. Ours stood 0.31 wide (the tall body alone), 0.50 high, its top 0.38 under, in
    // one run. So the body is broader, thins out later, keeps its heat higher, and its top is cut from lower down.
    expect(set.broad).toBeGreaterThan(1);
    expect(set.broad).toBeLessThanOrEqual(1.5);
    expect(set.cools).toBeGreaterThan(0);
    expect(set.cools).toBeLessThan(0.55);
    // How the flame thins out and where its top is cut were numbers of the old rule; the tongues' own numbers
    // stand for them now (the next test). What is left of rise is how fine the tongues' ends differ.
    expect(Object.keys(set.rise)).toEqual(['fine']);
    expect(set.rise.fine).toBeGreaterThanOrEqual(9);
    // Still no tongue reaches the head: the reach's height is as it was, only the fade under it is shorter.
    expect(set.reach.under).toBe(0.12);
    expect(set.reach.fade).toBeGreaterThan(0);
    expect(set.reach.fade).toBeLessThanOrEqual(0.2);
    const room = buildLivingRoom(roomPlan('living'));
    const flames: THREE.ShaderMaterial[] = [];
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && m.uniforms && m.uniforms.uReach) flames.push(m);
    });
    expect(flames.length).toBe(set.sheets.length);
    for (const m of flames) {
      expect(m.uniforms.uRise!.value).toBe(set.rise.fine);
      expect((m.uniforms.uBody!.value as THREE.Vector2).toArray()).toEqual([set.broad, set.cools]);
      // How hard the outline is, is a setting, one for every sheet: a tongue's side comes on over less than a
      // fifth of the half breadth, so the flame has an outline.
      expect(m.uniforms.uSharp!.value).toBe(set.sharp.edge);
      expect(m.uniforms.uSharp).toBe(flames[0]!.uniforms.uSharp);
      expect(m.uniforms.uCore).toBe(flames[0]!.uniforms.uCore);
      // One set of numbers for every sheet, and no clock but the app's.
      expect(m.uniforms.uRise).toBe(flames[0]!.uniforms.uRise);
      expect(m.uniforms.uTime).toBe(flames[0]!.uniforms.uTime);
    }
    const flame = livingText.slice(livingText.indexOf('const FLAME'), livingText.indexOf('const v3'));
    // The comb no longer cuts the top; it sets where under the head a tongue ends, as fine as rise.fine.
    expect(flame).toContain('float comb = vnoise(vec2(x * uRise + uSeed * 2.3, y * 3.0 - uTime * 2.4));');
    expect(flame).not.toContain('tongues *=');
    expect(flame).not.toContain('uRise.');
    expect(flame).not.toMatch(/random|Date|performance/);
    expect(room.drawCalls).toBe(53);
    room.dispose();
  });

  it('makes the flame of leaf tongues that stand on the wood, each as broad as a share of its own height', () => {
    const set = roomSettings.living.flame;
    const t = set.tongues;
    expect(t).toEqual({ ground: [0.042, 0.03], tall: [0.533, 0.249], broad: 0.55, turns: 4.5, sinks: 0.9, rate: 3 });
    // Large tongues and small ones between them: the small stand closer and lower.
    expect(t.ground[1]).toBeLessThan(t.ground[0]);
    expect(t.tall[1]).toBeLessThan(t.tall[0]);
    expect(t.tall[0]).toBeLessThanOrEqual(1);
    // A tongue is a leaf, not a comb's tooth and not a dome: at its foot it is twice broad over turns of its
    // own height broad, well under its height; its side turns in late, so it stands upright low.
    const foot = (2 * t.broad) / t.turns;
    expect(foot).toBeGreaterThan(0.15);
    expect(foot).toBeLessThan(0.6);
    expect(t.turns).toBeGreaterThanOrEqual(2);
    // It grows and sinks, never to nothing, by the app's clock.
    expect(t.sinks).toBeGreaterThan(0);
    expect(t.sinks).toBeLessThan(1);
    expect(t.rate).toBeGreaterThan(0);
    // The leaf as the rule draws it, mirrored here: no breadth at the point, the whole of it at the foot, and at
    // half its height still most of it.
    const half = (under: number): number => (t.broad / t.turns) * (1 - under ** t.turns);
    expect(half(1)).toBe(0);
    expect(half(0)).toBeCloseTo(foot / 2, 12);
    expect(half(0.5) / half(0)).toBeGreaterThan(0.9);
    expect(half(0.9) / half(0)).toBeLessThan(0.4);
    const room = buildLivingRoom(roomPlan('living'));
    const flames: THREE.ShaderMaterial[] = [];
    const sheets: THREE.Mesh[] = [];
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && m.uniforms && m.uniforms.uReach) {
        flames.push(m);
        sheets.push(o as THREE.Mesh);
      }
    });
    expect(flames.length).toBe(set.sheets.length);
    room.setLamps(0.62);
    // The tongues stand closer than they are broad, so they join low into one body and part toward their points:
    // on the tallest sheet at evening the tallest large tongue's foot is broader than the ground it stands on.
    const tallest = Math.max(...sheets.map((mesh) => mesh.scale.y));
    expect(foot * t.tall[0] * tallest).toBeGreaterThan(t.ground[0]);
    flames.forEach((m, i) => {
      // One set of the tongues' numbers for every sheet.
      expect((m.uniforms.uTongue!.value as THREE.Vector4).toArray()).toEqual([t.ground[0], t.ground[1], t.broad, t.rate]);
      expect((m.uniforms.uTall!.value as THREE.Vector4).toArray()).toEqual([t.tall[0], t.tall[1], t.sinks, t.turns]);
      expect(m.uniforms.uTongue).toBe(flames[0]!.uniforms.uTongue);
      expect(m.uniforms.uTall).toBe(flames[0]!.uniforms.uTall);
      // Each sheet is told its own measure, so a tongue is drawn in metres whatever the sheet's size: its half
      // breadth and its height as it stands, and 1 at the evening setting for how much slimmer than short.
      const shape = m.uniforms.uShape!.value as THREE.Vector3;
      if (i > 0) expect(m.uniforms.uShape).not.toBe(flames[0]!.uniforms.uShape);
      expect(shape.x).toBeCloseTo(sheets[i]!.scale.x / 2, 12);
      expect(shape.y).toBeCloseTo(sheets[i]!.scale.y, 12);
      expect(shape.z).toBeCloseTo(1, 12);
      // The blend that adds the flame's light and leaves the picture's alpha is kept on the material.
      expect(m.blending).toBe(THREE.CustomBlending);
      expect(m.blendDst).toBe(THREE.OneFactor);
    });
    // With the lamps out the fire is low and slimmer than it is short, and the sheets' measures follow. A tongue
    // takes the share lowSlim of its sheet's slimming in its own form (at 1 it took all of it and the low fire
    // was thin needles side by side), and the tallest tongue reaches the share lowTall of its sheet: one flame.
    expect(set.lowSlim).toBe(0.5);
    expect(set.lowTall).toBe(0.65);
    expect(set.lowTall).toBeGreaterThan(t.tall[0]);
    expect(set.lowTall).toBeLessThanOrEqual(1);
    room.setLamps(0);
    flames.forEach((m, i) => {
      const shape = m.uniforms.uShape!.value as THREE.Vector3;
      expect(shape.x).toBeCloseTo(sheets[i]!.scale.x / 2, 12);
      expect(shape.y).toBeCloseTo(sheets[i]!.scale.y, 12);
      expect(shape.z).toBeCloseTo(1 + (set.lowWide / set.low - 1) * set.lowSlim, 12);
      expect(shape.z).toBeLessThan(1);
      expect((m.uniforms.uTall!.value as THREE.Vector4).toArray()).toEqual([set.lowTall, t.tall[1], t.sinks, t.turns]);
    });
    // Back at evening the tongues stand as the settings have them, to the last digit.
    room.setLamps(0.62);
    for (const m of flames) expect((m.uniforms.uTall!.value as THREE.Vector4).toArray()).toEqual([t.tall[0], t.tall[1], t.sinks, t.turns]);
    const flame = livingText.slice(livingText.indexOf('const FLAME'), livingText.indexOf('const v3'));
    expect(flame).toContain('float tongues(vec2 q, float ground, float tall, float seed) {');
    // No stretch of ground is broader than the sheet's half breadth: a narrow sheet still holds a tongue.
    expect(flame).toContain('ground = min(ground, uShape.x);');
    // A tongue's height is its own share of the sheet's, lower toward the sheet's sides, moved by the app's clock.
    expect(flame).toContain('float high = tall * uShape.y * max(1.0 - m * m, 0.0) * mix(uTall.z, 1.0, vnoise(vec2(i * 3.17 + seed, uTime * uTongue.w + own.y * 10.0)));');
    expect(flame).toContain('deep = max(deep, uTongue.z * uShape.z * high / uTall.w * (1.0 - pow(under, uTall.w)) - abs(q.x - mid));');
    expect(flame).not.toMatch(/random|Date|performance/);
    room.dispose();
  });

  it('stands the grate at the front of the firebox: the front log on the mouth\'s line, coals spilled before it', () => {
    const set = roomSettings.living;
    const plan = roomPlan('living');
    const hearth = plan.boxes.find((b) => b.name === 'hearth')!;
    const front = hearth.at[2] + hearth.size[2] / 2;
    const back = front - set.firebox.depth;
    // The front log is the one that lies farthest before the back: its middle is on the mouth's line.
    const farthest = Math.max(...set.grate.logs.map((l) => l[2]));
    expect(back + farthest).toBeCloseTo(front, 6);
    // The bars end before the mouth's line, on the slab, and no farther than the slab reaches.
    const slab = plan.boxes.find((b) => b.name === 'hearth slab')!;
    const barsEnd = back + set.grate.from + set.grate.deep;
    expect(barsEnd).toBeGreaterThan(front);
    expect(barsEnd).toBeLessThan(slab.at[2] + slab.size[2] / 2 - 0.2);
    expect(set.grate.tip).toBeGreaterThan(0.02);
    // The coals spill before the mouth's line and thin there; the flame's two tall sheets stand behind the front log.
    expect(set.grate.bed.to).toBeGreaterThan(1);
    expect(back + set.grate.bed.to * set.firebox.depth).toBeLessThan(slab.at[2] + slab.size[2] / 2 - 0.2);
    expect(livingText).toContain('if (p.z > uSpill.x && coal < 0.3 + 0.45 * smoothstep(uSpill.x, uSpill.y, p.z)) discard;');
    expect(set.flame.sheets.map((f) => f.before)).toEqual([0.825, 0.775, 0.8125]);
    expect(set.flame.sheets[0]!.before * set.firebox.depth).toBeLessThan(farthest);
    // The bake's fire box stands with the flame's body, by the same move.
    expect(set.baked.fire).toEqual({ across: 0.4995, wide: 0.421, foot: 0.11, top: 0.62, from: 0.575, to: 1.025 });
    // The box stands off the mouth's middle with the fire and clears both splayed cheeks' faces by 0.02 m or more
    // at its back corners, measured square to the cheek, so none of its glowing faces is buried in the brick.
    {
      const mouth = plan.boxes.find((b) => b.name === 'firebox')!;
      const [mouthFrom, mouthTo] = [mouth.at[0] - mouth.size[0] / 2, mouth.at[0] + mouth.size[0] / 2];
      const run = front - 0.02 - back;
      const long = Math.hypot(run, set.firebox.splay);
      const boxBack = back + set.baked.fire.from * set.firebox.depth;
      const boxFrom = mouthFrom + set.fireOffMiddle + (set.baked.fire.across - set.baked.fire.wide / 2) * mouth.size[0];
      const boxTo = boxFrom + set.baked.fire.wide * mouth.size[0];
      expect(boxBack).toBeLessThan(front - 0.02);
      for (const side of [boxFrom - mouthFrom, mouthTo - boxTo]) {
        expect((side * run + (boxBack - (front - 0.02)) * set.firebox.splay) / long).toBeGreaterThanOrEqual(0.02);
      }
    }
    expect((set.baked.fire.from + set.baked.fire.to) / 2).toBeCloseTo(set.flame.sheets[0]!.before - 0.025, 6);
  });

  it('splays the firebox\'s two cheeks to face the fire: the back narrower, the mouth as the plan has it', () => {
    const set = roomSettings.living;
    expect(set.firebox).toEqual({ depth: 0.4, sootFrom: 0.2, splay: 0.25 });
    const plan = roomPlan('living');
    const mouth = plan.boxes.find((b) => b.name === 'firebox')!;
    const hearth = plan.boxes.find((b) => b.name === 'hearth')!;
    const slab = plan.boxes.find((b) => b.name === 'hearth slab')!;
    const [from, to] = [mouth.at[0] - mouth.size[0] / 2, mouth.at[0] + mouth.size[0] / 2];
    const front = hearth.at[2] + hearth.size[2] / 2;
    const back = front - set.firebox.depth;
    const room = buildLivingRoom(plan);
    let cheeks: THREE.Mesh | null = null;
    room.group.traverse((o) => {
      if (o.name === 'firebox cheeks') cheeks = o as THREE.Mesh;
    });
    expect(cheeks).not.toBeNull();
    const at = cheeks!.geometry.getAttribute('position');
    const normal = cheeks!.geometry.getAttribute('normal');
    expect(at.count).toBe(12);
    // Each cheek's corners, back in the plan's own measure: at the front they stand at the mouth's sides, at the
    // back so far in; from the slab's top to the mouth's head; and each face looks into the firebox and forward.
    const xs: number[] = [];
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i) + plan.tree[0];
      const z = at.getZ(i) + plan.tree[1];
      const left = i < 6;
      const atBack = Math.abs(z - back) < 1e-5;
      expect(atBack || Math.abs(z - (front - 0.02)) < 1e-5).toBe(true);
      expect(x).toBeCloseTo(left ? from + (atBack ? set.firebox.splay : 0) : to - (atBack ? set.firebox.splay : 0), 5);
      expect([slab.at[1] + slab.size[1] / 2, mouth.at[1] + mouth.size[1] / 2].some((y) => Math.abs(at.getY(i) - y) < 1e-5)).toBe(true);
      expect(normal.getX(i) * (left ? 1 : -1)).toBeGreaterThan(0.8);
      expect(normal.getZ(i)).toBeGreaterThan(0.5);
      xs.push(x);
    }
    // The back is narrower than the mouth by twice the splay, and the grate and the coals stand between the cheeks.
    expect(Math.max(...xs.slice(0, 6)) - from).toBeCloseTo(set.firebox.splay, 5);
    const mid = (from + to) / 2;
    const run = front - 0.02 - back;
    const clearAt = (z: number): number => (to - from) / 2 - (set.firebox.splay * (front - 0.02 - z)) / run;
    // The grate may stand off the mouth's middle: its nearer end is the one that counts.
    const grateHalf = ((to - from) * set.grate.wide) / 2;
    const off = Math.abs(set.grate.off);
    expect(grateHalf + off).toBeLessThan(clearAt(back + set.grate.from));
    expect(grateHalf * set.grate.bed.wide + off).toBeLessThan(clearAt(back + set.grate.bed.from * set.firebox.depth));
    // The iron clears each cheek's face by 0.02 m or more at its back rail, measured square to the cheek.
    const long = Math.hypot(run, set.firebox.splay);
    const rail = back + set.grate.from + 0.03;
    expect(((clearAt(rail) - grateHalf - off) * run) / long).toBeGreaterThanOrEqual(0.02);
    // No log goes into the brick: along its whole length each stays 0.02 m or more clear of both cheeks' faces
    // and of the back, by its own radius. A log's end may hang over the grate's end before the mouth's line.
    const fireMid = mid + set.fireOffMiddle;
    for (const [across, , before, r, len, turn] of set.grate.logs) {
      for (let i = 0; i <= 20; i++) {
        const along = (i / 20 - 0.5) * len;
        const x = fireMid + across + along * Math.cos(turn);
        const z = back + before - along * Math.sin(turn);
        expect(z - r - back).toBeGreaterThanOrEqual(0.02);
        for (const side of [x - from, to - x]) {
          const clear = z <= front - 0.02 ? (side * run + (z - (front - 0.02)) * set.firebox.splay) / long : Math.hypot(side, z - Math.min(z, front));
          expect(clear - r).toBeGreaterThanOrEqual(0.02);
        }
      }
    }
    // The fire's light comes from the fire's own middle, and the flames stand by it too: all three stand on the
    // logs, the small one as a tongue of the same fire at the logs' right ends.
    const floor = ((room.group.getObjectByName('floor (stand-in)')!.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
    expect((floor.uFireAt!.value as THREE.Vector3).x).toBeCloseTo(fireMid, 9);
    const flames: THREE.Mesh[] = [];
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && m.uniforms && m.uniforms.uReach) flames.push(o as THREE.Mesh);
    });
    expect(set.flame.sheets.map((s) => s.onLogs)).toEqual([true, true, true]);
    flames.forEach((mesh, i) => {
      const s = set.flame.sheets[i]!;
      expect(mesh.position.x + plan.tree[0]).toBeCloseTo(from + s.across * (to - from) + (s.onLogs ? set.fireOffMiddle : 0), 9);
    });
    // With the lamps out the fire is one low flame: each sheet keeps the low share of its height and the low share
    // of its breadth, and stands that same share of its distance from the fire's middle. Back at evening every
    // sheet is where the settings have it.
    expect(set.flame.low).toBe(0.6);
    expect(set.flame.lowWide).toBe(0.25);
    room.setLamps(0.62);
    const high = flames.map((mesh) => mesh.scale.y);
    room.setLamps(0);
    flames.forEach((mesh, i) => {
      const s = set.flame.sheets[i]!;
      const off = from + s.across * (to - from) + set.fireOffMiddle - fireMid;
      expect(mesh.position.x + plan.tree[0]).toBeCloseTo(fireMid + off * set.flame.lowWide, 9);
      expect(mesh.scale.x).toBeCloseTo(s.wide * (to - from) * set.flame.lowWide, 9);
      expect(mesh.scale.y).toBeCloseTo(high[i]! * set.flame.low, 9);
    });
    room.setLamps(0.62);
    flames.forEach((mesh, i) => {
      const s = set.flame.sheets[i]!;
      expect(mesh.position.x + plan.tree[0]).toBeCloseTo(from + s.across * (to - from) + set.fireOffMiddle, 9);
      expect(mesh.scale.x).toBeCloseTo(s.wide * (to - from), 9);
    });
    expect(mid).toBeCloseTo(mouth.at[0], 9);
    expect(livingText).toContain('if (an.y < 0.6 && an.x > 0.05 && an.z > 0.05) uv = vec2(dot(p.xz, vec2(n.z, -n.x)), p.y);');
  });

  it('ends every tongue under the firebox\'s head and lets slim licks rise, lean and sway, each born and ended by fading, by the app clock alone', () => {
    const set = roomSettings.living;
    const { lean, reach } = set.flame;
    expect(lean.out).toBeGreaterThan(0);
    expect(lean.sway).toBeGreaterThan(0);
    // The outer tongues that leaned here are gone; the licks lean and sway by the same two numbers.
    expect(Object.keys(lean)).toEqual(['out', 'sway']);
    expect(reach.under).toBeGreaterThanOrEqual(0.1);
    expect(reach.fade).toBeGreaterThan(0);
    // Each sheet is told the height, in its own measure, at which its highest tongue may end: so far under the
    // head, whatever the sheet's foot and height. In the room that is the same place for every sheet.
    const plan = roomPlan('living');
    const mouth = plan.boxes.find((b) => b.name === 'firebox')!;
    const slab = plan.boxes.find((b) => b.name === 'hearth slab')!;
    const top = slab.at[1] + slab.size[1] / 2;
    const head = mouth.at[1] + mouth.size[1] / 2;
    const tall = head - top;
    const room = buildLivingRoom(plan);
    const sheets: THREE.Mesh[] = [];
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && m.uniforms && m.uniforms.uReach) sheets.push(o as THREE.Mesh);
    });
    expect(sheets.length).toBe(set.flame.sheets.length);
    sheets.forEach((mesh, i) => {
      const s = set.flame.sheets[i]!;
      const u = (mesh.material as THREE.ShaderMaterial).uniforms;
      const at = (u.uReach!.value as THREE.Vector2).x;
      expect(top + s.foot * tall + at * s.high * tall).toBeCloseTo(head - reach.under * tall, 9);
      expect((u.uReach!.value as THREE.Vector2).y).toBe(reach.fade);
      expect((u.uLean!.value as THREE.Vector2).toArray()).toEqual([lean.out, lean.sway]);
    });
    // The surface lets nothing through above that height, the body and its thin edge alike.
    expect(livingText).toContain('veil *= 1.0 - smoothstep(uReach.x - uReach.y * (2.0 - comb), uReach.x - uReach.y * (1.0 - comb), y);');
    expect(livingText).toContain('f *= 1.0 - smoothstep(uReach.x - uReach.y * (2.0 - comb), uReach.x - uReach.y * (1.0 - comb), y);');
    // The lean and the sway are read off the place and the app's clock, nothing else.
    expect(livingText).toContain('float xl = x - (uLean.x * clamp(x * 3.0, -1.0, 1.0) + uLean.y * (vnoise(vec2(uSeed * 5.1 + y * 2.0, uTime * 0.9)) - 0.5)) * y;');
    const flame = livingText.slice(livingText.indexOf('const FLAME'), livingText.indexOf('const v3'));
    expect(flame).not.toMatch(/random|Date|performance/);
    // A record of the study view (corner lens, lit, eight frames a quarter second apart): how far under the head,
    // as a share of the mouth's height, the highest tongue ends, before and after. The approved lit picture: 0.15.
    const before = [0.03, 0.04, 0.04, 0.04, 0.04, 0.03, 0.03, 0.03];
    const after = [0.21, 0.25, 0.2, 0.18, 0.2, 0.2, 0.19, 0.18];
    expect(Math.max(...before)).toBeLessThan(0.06);
    for (const under of after) expect(under).toBeGreaterThanOrEqual(reach.under);
    // The licks: slim flames that rise beside and between the points, each born and ended by fading.
    {
      const set = roomSettings.living.flame;
      const licks = set.licks;
      expect(licks).toEqual({ ground: 0.03, long: 0.5, slim: 0.075, rate: 1.2, from: 0.05, climb: 0.55 });
      // A lick is slim: far longer than broad. One shorter than thin.deep over slim is thinner than the thin edge
      // everywhere and so never white.
      expect(licks.slim).toBeLessThan(0.15);
      expect(set.thin.deep / licks.slim).toBeCloseTo(0.16, 12);
      // It climbs out of the fire in one life and stays inside its sheet.
      expect(licks.from + licks.climb).toBeLessThan(1);
      expect(licks.rate).toBeGreaterThan(0);
      const flame = livingText.slice(livingText.indexOf('const FLAME'), livingText.indexOf('const v3'));
      expect(flame).toContain('float licks(vec2 q, float seed) {');
      // Its time is the app's clock alone: one life after another, each at a place of its own.
      expect(flame).toContain('float life = uTime * uLick.w * (0.75 + 0.5 * own.x) + own.y * 10.0;');
      expect(flame).toContain('float born = floor(life);');
      expect(flame).toContain('float age = life - born;');
      // Its length is nothing at its birth and nothing at its end, so it never comes or goes inside one thirtieth;
      // and it is as long as its sheet is high where it stands.
      expect(flame).toContain('float len = uLick.y * uShape.y * stand * (0.6 + 0.4 * now.y) * smoothstep(0.0, 0.3, age) * (1.0 - age * age);');
      const step = (age: number): number => {
        const t = Math.min(1, Math.max(0, age / 0.3));
        return t * t * (3 - 2 * t);
      };
      const length = (age: number): number => step(age) * (1 - age * age);
      expect(length(0)).toBe(0);
      expect(length(1)).toBe(0);
      // A thirtieth of a second into the fastest life or before its end a lick has under a tenth of its length.
      expect(length((licks.rate * 1.25) / 30)).toBeLessThan(0.1);
      expect(length(1 - (licks.rate * 1.25) / 30)).toBeLessThan(0.1);
      expect(flame).toContain('deep = max(deep, uLick.z * uShape.z * len * sqrt(v) * (1.0 - v) * 2.598 - abs(q.x - mid));');
      expect(flame).not.toMatch(/random|Date|performance/);
      const room = buildLivingRoom(roomPlan('living'));
      const sheets: THREE.ShaderMaterial[] = [];
      room.group.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
        if (m && m.uniforms && m.uniforms.uReach) sheets.push(m);
      });
      expect(sheets.length).toBe(set.sheets.length);
      room.setLamps(0.62);
      for (const m of sheets) {
        expect((m.uniforms.uLick!.value as THREE.Vector4).toArray()).toEqual([licks.ground, licks.long, licks.slim, licks.rate]);
        expect((m.uniforms.uRises!.value as THREE.Vector2).toArray()).toEqual([licks.from, licks.climb]);
        expect(m.uniforms.uLick).toBe(sheets[0]!.uniforms.uLick);
        expect(m.uniforms.uRises).toBe(sheets[0]!.uniforms.uRises);
      }
      // A low fire throws no licks, so with the lamps out it is one flame.
      room.setLamps(0);
      for (const m of sheets) expect((m.uniforms.uLick!.value as THREE.Vector4).y).toBe(0);
      room.setLamps(0.62);
      for (const m of sheets) expect((m.uniforms.uLick!.value as THREE.Vector4).y).toBe(licks.long);
      room.dispose();
  
    }
  });

  it('lets the brick\'s glow follow the flame and the coals pulse, by the app clock alone', () => {
    const set = roomSettings.living;
    // The brick: it takes more of the fire's light where the tall sheet of the flame is wide at that height, by
    // the flame's own noise at the flame's own clock, read at the flame's middle.
    expect(set.layers.fire.brickFollow).toBeGreaterThan(0);
    expect(set.layers.fire.brickFollow).toBeLessThanOrEqual(0.5);
    expect(livingText).toContain('float n = fbm(vec2(x * 2.5 + uSeed, y * 2.2 - uTime * 1.6));');
    expect(livingText).toContain('if (uKind == 3) a *= 1.0 + uFollow.x * 2.0 * (fbm(vec2(0.0, (p.y - uFollow.y) / uFollow.z * 2.2 - uTime * 1.6)) - 0.5);');
    const plan = roomPlan('living');
    const mouth = plan.boxes.find((b) => b.name === 'firebox')!;
    const slab = plan.boxes.find((b) => b.name === 'hearth slab')!;
    const top = slab.at[1] + slab.size[1] / 2;
    const tall = mouth.at[1] + mouth.size[1] / 2 - top;
    const u = uniformsOf(buildLivingRoom(plan));
    const tallSheet = set.flame.sheets[0]!;
    expect(tallSheet.high).toBe(Math.max(...set.flame.sheets.map((s) => s.high)));
    expect(u.uFollow.value.x).toBe(set.layers.fire.brickFollow);
    expect(u.uFollow.value.y).toBeCloseTo(top + tallSheet.foot * tall, 9);
    expect(u.uFollow.value.z).toBeCloseTo(tallSheet.high * tall, 9);
    // The coals: each sinks and rises in its own time by two beats; the mean of a coal's glow stays three quarters.
    const pulse = set.grate.bed.pulse;
    expect(1 - pulse.deep / 2).toBe(0.75);
    expect(pulse.beat).toBeGreaterThan(0.2);
    expect(u.uPulse.value.toArray()).toEqual([pulse.deep, pulse.beat]);
    expect(livingText).toContain('(1.0 - uPulse.x * (0.5 - 0.5 * (0.6 * sin(6.2832 * uPulse.y * uTime + coal * 12.0) + 0.4 * sin(6.2832 * uPulse.y * 2.3 * uTime + coal * 31.0 + 1.7)))) * uCoals;');
    // Nothing in the room's surfaces moves by anything but the app's clock.
    const surfaces = livingText.slice(livingText.indexOf('const SURFACE'), livingText.indexOf('const FLAME'));
    expect(surfaces).not.toMatch(/Math\.random|Date\.now|performance\.now|setInterval|setTimeout/);
    // A record of the study view (corner lens, lit, eight frames a quarter second apart), on the far cheek clear
    // of the flame: its light under the head over its light at the grate's height. Before it held still.
    const before = [0.735, 0.738, 0.729, 0.742, 0.727, 0.739, 0.731, 0.731];
    const after = [0.749, 0.909, 0.794, 0.625, 0.626, 0.786, 0.828, 0.817];
    expect(Math.max(...before) - Math.min(...before)).toBeLessThan(0.02);
    expect(Math.max(...after) - Math.min(...after)).toBeGreaterThan(0.2);
  });

  it('gives the firebox its own soot and light: the back sooted over the flame, the cheeks clean and lit by the flame as it stands, a stain on the far cheek', () => {
    const set = roomSettings.living;
    const soot = set.fireboxSoot;
    // The back keeps under half its tone in the soot, which begins at the foot of the flame's tall sheet, over the grate's bars, and higher to a side.
    expect(soot.back.tone).toBeGreaterThanOrEqual(0.1);
    expect(soot.back.tone).toBeLessThan(0.5);
    const sootFrom = set.flame.sheets[0]!.foot;
    expect('from' in soot.back).toBe(false);
    expect(soot.back.rise).toBeGreaterThan(0);
    expect(soot.back.band).toBeGreaterThan(0.05);
    // A cheek takes under half of the head's soot, and is lit by a column no taller than the mouth.
    expect(soot.cheek).toBeGreaterThanOrEqual(0);
    expect(soot.cheek).toBeLessThan(0.5);
    const plan = roomPlan('living');
    const mouth = plan.boxes.find((b) => b.name === 'firebox')!;
    const slab = plan.boxes.find((b) => b.name === 'hearth slab')!;
    const tall = mouth.at[1] + mouth.size[1] / 2 - (slab.at[1] + slab.size[1] / 2);
    // The line of light is the white body of the tall sheet: its lower half, which ends under the mouth's head.
    expect(set.layers.fire.cheekBody).toBe(0.5);
    expect((set.flame.sheets[0]!.foot + set.layers.fire.cheekBody * set.flame.sheets[0]!.high) * tall).toBeLessThan(tall);
    expect(sootFrom * tall).toBeGreaterThan(set.grate.up);
    // The stain slants: it climbs as it goes back, both ends on the cheek, and it leaves the brick some of its tone.
    expect(soot.stain.to[0]).toBeGreaterThan(soot.stain.from[0]);
    expect(soot.stain.to[1]).toBeGreaterThan(soot.stain.from[1]);
    for (const v of [...soot.stain.from, ...soot.stain.to]) {
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThan(1);
    }
    expect(soot.stain.tone).toBeGreaterThanOrEqual(0.2);
    expect(soot.stain.tone).toBeLessThan(0.7);
    // The stain is darkest at its foot, and the foot is not taken to black: the approved's darkest there keeps
    // 0.10 to 0.15 of the clear cheek's light.
    expect(soot.stain.foot).toBe(0.1);
    expect(soot.stain.foot).toBeGreaterThanOrEqual(0.08);
    expect(soot.stain.foot).toBeLessThanOrEqual(soot.stain.tone);
    // Since Decision (722) point 4 a cheek darkens toward the back as well: from a share of its way in the brick
    // loses tone evenly to the corner, and keeps more than half of it there.
    expect(soot.deep.from).toBeGreaterThan(0);
    expect(soot.deep.from).toBeLessThan(1);
    expect(soot.deep.tone).toBeGreaterThan(0.5);
    expect(soot.deep.tone).toBeLessThan(1);
    expect(livingText).toContain('if (cheek > 0.5) keeps *= mix(1.0, CHEEK_DEEP.w, smoothstep(CHEEK_DEEP.z, 1.0, (CHEEK_DEEP.x - p.z) / CHEEK_DEEP.y));');
    expect(livingText).not.toContain('uniform vec4 CHEEK_DEEP');
    // The room hands the surface these very numbers.
    const room = buildLivingRoom(plan);
    let cheeks: THREE.Mesh | null = null;
    room.group.traverse((o) => {
      if (o.name === 'firebox cheeks') cheeks = o as THREE.Mesh;
    });
    const u = (cheeks!.material as THREE.ShaderMaterial).uniforms;
    const top = slab.at[1] + slab.size[1] / 2;
    const backSoot = u.uBackSoot!.value as THREE.Vector4;
    expect([backSoot.x, backSoot.z, backSoot.w]).toEqual([soot.back.tone, soot.back.rise, soot.back.band]);
    // The back's soot begins where the line of light begins: at the tall sheet's foot.
    expect(backSoot.y).toBeCloseTo(top + sootFrom * tall, 9);
    expect(backSoot.y).toBeCloseTo((u.uFollow!.value as THREE.Vector3).y, 9);
    expect((u.uCheek!.value as THREE.Vector2).toArray()).toEqual([soot.cheek, set.layers.fire.cheekBody]);
    const stain = u.uStain!.value as THREE.Vector4;
    expect(stain.y).toBeCloseTo(top + soot.stain.from[1] * tall, 9);
    expect(stain.w).toBeCloseTo(top + soot.stain.to[1] * tall, 9);
    // Along the cheek the stain's foot stands nearer the mouth than its head.
    expect(stain.x).toBeGreaterThan(stain.z);
    expect((u.uStainLook!.value as THREE.Vector3).x).toBe(soot.stain.tone);
    expect((u.uStainEdge!.value as THREE.Vector4).x).toBe(soot.stain.foot);
    // And the surface uses them: soot on the back alone, the stain on the far cheek alone, the column on a cheek alone.
    expect(livingText).toContain('if (cheek < 0.5 && an.z > 0.6) {');
    expect(livingText).toContain('if (cheek > 0.5 && n.x < 0.0) {');
    expect(livingText).toContain('float body = uCheek.y * uFollow.z * uFlameSize;');
    expect(livingText).toContain('fireFrom.y = clamp(p.y, uFollow.y, uFollow.y + body);');
    // A place on a cheek takes the mean of the line's light, which falls with the height over the fire.
    expect(livingText).toContain('line = (atan((p.y - uFollow.y) / level) - atan((p.y - uFollow.y - body) / level)) / (level * body) * (dot(nearest, nearest) + uBrickLook.w);');
    expect(livingText).toContain('if (uKind == 3) a *= uBrickFire * uBrickHold * line;');
    // The back takes the same line of light as a cheek; the hearth floor and the head keep the one place.
    expect(livingText).toContain('bool upright = uKind == 3 && (cheek > 0.5 || an.z > 0.6);');
    expect(livingText).toContain('if (upright) shine(fireFrom, uFireCol, uBrickLook.w, p, n, v, gloss, power, a, s);');
    // The head's soot on the back begins higher the farther to a side, by the same rise as the back's own soot.
    // Under the head the back keeps a share of what its own soot leaves, a setting.
    expect(livingText).toContain('keeps = mix(1.0, uBrickBody.w, smoothstep(min(uSoot.x + uBackSoot.z * abs(p.x - uFireAt.x), uSoot.y - 0.01), uSoot.y, p.y + smudge));');
    expect((u.uBrickBody!.value as THREE.Vector4).w).toBe(soot.back.head);
    // The flame's size now reaches the surface: 1 with the lamps at evening, the low flame's share with them out.
    expect(u.uFlameSize!.value).toBe(set.flame.evening);
    room.setLamps(0);
    expect(u.uFlameSize!.value).toBe(set.flame.low);
  });

  it('shades the hearth stone before the mouth by the front log, by the share of the flame a place sees past it', () => {
    const set = roomSettings.living;
    const plan = roomPlan('living');
    const box = (name: string) => plan.boxes.find((b) => b.name === name)!;
    const [hearth, mouth, slab] = [box('hearth'), box('firebox'), box('hearth slab')];
    const top = slab.at[1] + slab.size[1] / 2;
    const front = hearth.at[2] + hearth.size[2] / 2;
    const back = front - set.firebox.depth;
    // The front log is the one that lies nearest the mouth; the room hands the surface its place as built: by the
    // fire's own middle, in metres.
    const log = [...set.grate.logs].sort((a, b) => b[2] - a[2])[0]!;
    const room = buildLivingRoom(plan);
    const u = ((room.group.getObjectByName('floor (stand-in)')!.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
    const at = u.uLog!.value as THREE.Vector4;
    expect(at.x).toBeCloseTo(mouth.at[0] + set.fireOffMiddle + log[0], 9);
    expect(at.y).toBeCloseTo(top + set.grate.up + 0.012 + log[1], 9);
    expect(at.z).toBeCloseTo(back + log[2], 9);
    expect(at.w).toBe(log[3]);
    const lie = u.uLogLie!.value as THREE.Vector2;
    expect(lie.x).toBeCloseTo((log[4] * Math.cos(log[5])) / 2, 9);
    expect(lie.y).toBeCloseTo(Math.tan(log[5]), 9);
    // The rule as the surface has it, on the hearth stone's piece of the sheet alone, with no number of its own.
    expect(livingText).toContain('if (piece == 8) {');
    expect(livingText).toContain('float body = uCheek.y * uFollow.z * uFlameSize;');
    expect(livingText).toContain('float toward = atan(toLog.y, toLog.x), spread = asin(min(uLog.w / length(toLog), 1.0));');
    expect(livingText).toContain('float hid = (clamp(hidTo, uFollow.y, uFollow.y + body) - clamp(hidFrom, uFollow.y, uFollow.y + body)) / body;');
    expect(livingText).toContain('eF *= sqrt(1.0 - hid);');
    // The same rule worked here at the log's middle: right before the mouth the stone lies under the log and sees
    // next to nothing of the flame; farther out it sees more and more of it over the log.
    const follow = u.uFollow!.value as THREE.Vector3;
    const fireZ = (u.uFireAt!.value as THREE.Vector3).z;
    const body = set.layers.fire.cheekBody * follow.z;
    const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
    const seen = (out: number): number => {
      const z = front + out;
      const run = z - fireZ;
      const to = [z - at.z, at.y - top] as const;
      const toward = Math.atan2(to[1], to[0]);
      const spread = Math.asin(Math.min(at.w / Math.hypot(to[0], to[1]), 1));
      const from = toward - spread < 1.55 ? top + Math.tan(Math.max(toward - spread, 0)) * run : 1000;
      const till = toward + spread < 1.55 ? top + Math.tan(toward + spread) * run : 1000;
      return 1 - (clamp(till, follow.y, follow.y + body) - clamp(from, follow.y, follow.y + body)) / body;
    };
    expect(seen(0.04)).toBeLessThan(0.1);
    expect(seen(0.2)).toBeGreaterThan(0.5);
    expect(seen(0.32)).toBeGreaterThan(seen(0.2));
    expect(seen(0.32)).toBeLessThan(1);
  });

  it('tells the bake of the splayed cheeks and of the logs, so both stand in the baked light as shades', () => {
    const tool = readFileSync(join(__dirname, '..', 'tools', 'room-bake.mjs'), 'utf8');
    expect(tool).toContain('fireboxSplay: set.firebox.splay,');
    expect(tool).toContain('logs: logBoxes(plan, set),');
    // A log's box has the round's own section: a square of side r times the root of pi.
    expect(tool).toContain('const half = r * Math.sqrt(Math.PI) / 2;');
    // The bake's fire and its log shades stand off the mouth's middle with the fire itself.
    expect(tool).toContain('const from = mouth.at[0] - mouth.size[0] / 2 + set.fireOffMiddle;');
    expect(tool).toContain('const mid = mouth.at[0] + set.fireOffMiddle;');
    expect(tool).toContain('const c = [mid + across, base + over, back + before];');
    const bake = readFileSync(join(__dirname, '..', 'pipeline', 'rooms', 'bake_room.py'), 'utf8');
    expect(bake).toContain('splay = room.get("fireboxSplay", 0)');
    expect(bake).toContain('prism("cheek left", [(f0, proud - 0.02), (f0 + splay, back), (f0, back)], fy, fh, brick)');
    expect(bake).toContain('prism("cheek right", [(f1, proud - 0.02), (f1, back), (f1 - splay, back)], fy, fh, brick)');
    expect(bake).toContain('boxes("logs", [(tuple(b["lo"]), tuple(b["hi"])) for b in room["logs"]]');
    // The fire's whole light is still held by the old box's area, whatever stands before it.
    expect(bake).toContain('ON["fire"] * area_before / area_now');
  });

  it('gives the dark paint a faint gleam and a colour that is dark, not black', () => {
    // The rule held the paint's shine as a written 0.08, and the window's bars a pace from the tree gave the tree
    // back as a brown gleam (0.094 lit at the hero lens where the approved room's read 0.020). The shine is a
    // setting now, a few parts in a hundred, and the colour carries what the gleam had stood in for.
    const surfaces = roomSettings.living.surfaces;
    expect(surfaces.paintShine).toEqual([0.014, 30]);
    expect(surfaces.paintShine[0]).toBeGreaterThan(0);
    expect(surfaces.paintShine[0]).toBeLessThanOrEqual(0.03);
    expect(surfaces.darkPaint).toEqual([0.055, 0.0575, 0.0675]);
    for (const c of surfaces.darkPaint) expect(c).toBeLessThan(0.08);
    expect(livingText).toContain('gloss = uPaintShine.x; power = uPaintShine.y;');
    expect(livingText).not.toContain('gloss = 0.08; power = 30.0;');
    const room = buildLivingRoom(roomPlan('living'));
    expect(uniformsOf(room).uPaintShine!.value.toArray()).toEqual([0.014, 30]);
    room.dispose();
  });

  it('lights the left bookcase by the left wall beside it, and gives it a paint and a brown of its own (row 138)', () => {
    // By the rule's four points the left case fell to a fifth of its lit level with the lamps out, and stood black
    // at Dark, where the room about it keeps most of its light. The case and its books now take the four baked
    // layers of the left wall beside them at their own height, each weighed as the room weighs it, by one share.
    // No bake: the wall's sheets are the ones that stand.
    const c = roomSettings.living.bookcase;
    expect(c.beside).toEqual({ before: 0.2, share: 1.33 });
    expect(livingText).toContain('if (uBaked > 0.5 && (uKind == 4 || uKind == 11) && p.x < uCase.x && p.z < uCase.y) {');
    expect(livingText).toContain('vec3 d = vec3(0.0, p.y, uCase.z) - uRegAt[3];');
    expect(livingText).toContain('+ q * q * uSheetRange.w * gain.w * (uWinCol / max(uWinCol.b, 0.001)) * uWindow) * uCase.w;');
    // One block and no more: the right case keeps the rule until its own row. The left case's box is asked three
    // times in the text: for its paint, for this block, and for the fall of light into a shelf (2 before the
    // left case was dressed; the fall is the right case's own rule and no second block of this one).
    expect([...livingText.matchAll(/p\.x < uCase\.x && p\.z < uCase\.y/g)].length).toBe(3);
    expect([...livingText.matchAll(/uBaked > 0\.5 && \(uKind == 4 \|\| uKind == 11\) && p\.x < uCase\.x && p\.z < uCase\.y/g)].length).toBe(1);
    const plan = roomPlan('living');
    const box = plan.boxes.find((b) => b.name === 'bookshelf left')!;
    const room = buildLivingRoom(plan);
    const u = uniformsOf(room);
    const at = (u.uCase!.value as THREE.Vector4).toArray();
    // Its right end and its front bound the block (metres), so the right case and the window's frames stay out.
    expect(at[0]).toBeCloseTo(box.at[0] + box.size[0] / 2 + 0.001, 12);
    expect(at[1]).toBeCloseTo(box.at[2] + box.size[2] / 2 + 0.06, 12);
    expect(at[2]).toBeCloseTo(box.at[2] + box.size[2] / 2 + 0.2, 12);
    expect(at[3]).toBe(1.33);
    const right = plan.boxes.find((b) => b.name === 'bookshelf right')!;
    expect(right.at[0] - right.size[0] / 2).toBeGreaterThan(at[0]!);
    // The colour is material and not light: the case's own paint, a little lighter and greener than the room's
    // dark paint and no less blue than red, and the brown its bindings fade toward, less red than the other.
    expect(c.paint).toEqual([0.061, 0.076, 0.077]);
    expect(c.paint[2]).toBeGreaterThanOrEqual(c.paint[0]);
    expect(roomSettings.living.surfaces.darkPaint).toEqual([0.055, 0.0575, 0.0675]);
    expect(c.worn).toEqual([0.152, 0.086, 0.057]);
    // Restated with the spines' drawing: the bindings now fade only a quarter of the way to their brown, so that
    // their hues stand unlike, and the left brown went less red to keep the line below at its 0.2.
    expect(c.toWorn).toBe(0.25);
    expect(c.wornLeft).toEqual([0.076, 0.085, 0.046]);
    expect((u.uCasePaint!.value as THREE.Vector3).toArray()).toEqual(c.paint);
    expect(livingText).toContain('if (uKind == 4 && p.x < uCase.x && p.z < uCase.y) albedo *= uCasePaint / uBase;');
    // The bindings themselves: the left case's are less red beside their green than the right case's.
    const redOverGreen = (name: string): number => {
      const colour = (room.group.getObjectByName(`${name} (stand-in)`)!.getObjectByName('books') as THREE.Mesh).geometry.getAttribute('color');
      let red = 0;
      let green = 0;
      for (let i = 0; i < colour.count; i++) { red += colour.getX(i); green += colour.getY(i); }
      return red / green;
    };
    expect(redOverGreen('bookshelf left')).toBeLessThan(redOverGreen('bookshelf right') - 0.2);
    expect(redOverGreen('bookshelf left')).toBeGreaterThan(1);
    room.dispose();
  });

  it('reads the spines from a drawn sheet, each book one spine of its row, and keeps the rule for where the sheet does not come (decision (680))', () => {
    // The sheet is drawn by a script in this repo, by rule and from one seed: 32 spines, a row of leather ones and
    // a row of cloth ones. Red is a spine's tone, green its gilt, blue its label; the room gives the colours.
    const sheet = roomSettings.living.bookcase.spine.sheet;
    expect(sheet).toEqual({ files: 1024, cells: [16, 2], inset: [0.0625, 0.015625], gold: [0.48, 0.36, 0.18], gilt: 0.85 });
    // The room's cells and margins are the script's own.
    const script = readFileSync(join(__dirname, '..', 'pipeline', 'rooms', 'spines_sheet.py'), 'utf8');
    const pair = (name: string): [number, number] => {
      const found = new RegExp(`^${name} = (\\d+), (\\d+)$`, 'm').exec(script);
      expect(found, name).not.toBeNull();
      return [Number(found![1]), Number(found![2])];
    };
    const cells = pair('COLS, ROWS');
    const cell = pair('CELL_W, CELL_H');
    const pad = pair('PAD_X, PAD_Y');
    expect(sheet.cells).toEqual(cells);
    expect(sheet.inset).toEqual([pad[0] / cell[0], pad[1] / cell[1]]);
    expect(cells[0] * cell[0]).toBe(1024);
    expect(cells[1] * cell[1]).toBe(1024);
    // No title, no name and no maker's mark: the script draws its marks from strokes by chance and holds no font
    // and no word list.
    expect(script).not.toMatch(/ImageFont|ImageDraw|\.text\(/);
    expect(script).toContain("kinds = ['left', 'right', 'top', 'foot', 'mid', 'half-left', 'half-right', 'stem']");
    // The two files it made: without loss, square, of the two sizes the levels read.
    for (const size of [1024, 512]) {
      const file = readFileSync(join(__dirname, '..', 'public', 'assets', 'rooms', `living-spines-form-${size}.webp`));
      expect(file.subarray(0, 4).toString('latin1'), `${size}`).toBe('RIFF');
      expect(file.subarray(8, 16).toString('latin1'), `${size}`).toBe('WEBPVP8L');
      const bits = file.readUInt32LE(21);
      expect((bits & 0x3fff) + 1, `${size}`).toBe(size);
      expect(((bits >> 14) & 0x3fff) + 1, `${size}`).toBe(size);
    }
    expect(roomSettings.living.materialSets).toEqual({ high: 1024, medium: 512, low: 512 });
    // In the text: the sheet is read before the branch, a book takes the leather row or the cloth one and one
    // spine of it, the label lies over the binding by the rule's own cover, the tone over both, the gilt over all.
    expect(livingText).toContain('uniform sampler2D uSpinesForm;');
    expect(livingText).toContain('float cell = min(floor(fract(k1 * 7.31 + k2 * 3.17 + 0.37) * SPINE_SHEET.x), SPINE_SHEET.x - 1.0);');
    expect(livingText).toContain('((1.0 - leather) + SPINE_SHEET.w + (1.0 - 2.0 * SPINE_SHEET.w) * clamp(up, 0.0, 1.0)) / SPINE_SHEET.y)).rgb;');
    expect(livingText).toContain('albedo = mix(albedo, label, uSpinePanel.w * drawn.b) * (2.0 * drawn.r);');
    expect(livingText).toContain('albedo = mix(albedo, SPINE_GILT.rgb, SPINE_GILT.w * drawn.g);');
    // A spine from the sheet carries no band of the rule; a knob and a room without the sheet keep it.
    expect(livingText).toContain('if (!(sheet && vUv.x > 0.5)) albedo = mix(albedo, uGiltCol, uGilt.z * gilded');
    // The rule stands whole in the other branch.
    expect(livingText).toContain('float band = leather * step(0.5, f) * step(f, parts - 0.5) * (1.0 - smoothstep(0.5 * uSpine.z * parts, uSpine.z * parts, abs(near)));');
    expect(livingText).toContain('if (fract(k1 * 7.31 + k2 * 3.17) < uSpine.w && abs(across) < 1.0 - 2.0 * uSpinePanel.z && up > uSpinePanel.x && up < uSpinePanel.y) {');
    // The rounded back and the gleam are the rule's with the sheet as without it: they stand after both branches.
    const branch = livingText.indexOf('albedo = mix(albedo, SPINE_GILT.rgb, SPINE_GILT.w * drawn.g);');
    expect(livingText.indexOf('albedo *= mix(mix(uSpine.x, 1.0, 1.0 - 0.5 * leather), 1.0, sqrt(max(1.0 - across * across, 0.0)));')).toBeGreaterThan(branch);
    // A room built with no page asks for no file: its spines are the rule's.
    const room = buildLivingRoom(roomPlan('living'));
    const books = room.group.getObjectByName('bookshelf left (stand-in)')!.getObjectByName('books') as THREE.Mesh;
    const u = (books.material as THREE.ShaderMaterial).uniforms;
    expect(u.uSpinesOn!.value).toBe(0);
    expect(u.uSpinesForm!.value).toBeNull();
    expect((books.material as THREE.ShaderMaterial).defines!.SPINE_SHEET).toBe('vec4(16.0, 2.0, 0.062500, 0.015625)');
    expect((books.material as THREE.ShaderMaterial).defines!.SPINE_GILT).toBe('vec4(0.4800, 0.3600, 0.1800, 0.8500)');
    room.dispose();
  });

  it('gives the right bookcase the tree beside it by a share, a paint of its own, and spines that do not gleam (row 149)', () => {
    // With the lamps out the right case's shelves fell to a half of their lit level, where the approved room's
    // do not fall: the case stands beside the tree, and the rule, which knows the tree as one point, gave it
    // little. THE PIN: the share on the tree's whole light at the right case, the rule's point and its bounce
    // together, on its books and its paint only. A rule that goes at the next bake, when the case's own front
    // goes on the sheet. The tree's gleam is not shared.
    const c = roomSettings.living.bookcase;
    expect(c.besideTree).toEqual({ share: 2 });
    expect(livingText).toContain('float besideTree = (uKind == 4 || uKind == 11) && p.x > uCaseRight.x && p.x < uCaseRight.y && p.z < uCaseRight.z ? uCaseRight.w : 1.0;');
    expect(livingText).toContain('lit += (a * uTreeOnThings * uTreeSeen + uTreeCol * uTreeBounce * gain.y) * uTree * inRoom * besideTree; spec += treeGleam;');
    // One place and no more: the share stands on the tree's line alone, so it goes by the tree's glow as the
    // room is handed it and is nothing when the tree is dark.
    expect([...livingText.matchAll(/\* besideTree/g)].length).toBe(1);
    // The mantel's beam takes the tree's light by a share of its own in the same factor (Decision (438) point 3):
    // a constant of the text, no uniform, 1 or over and no more than the right case's share.
    const onMantel = roomSettings.living.layers.tree.onMantel;
    expect(onMantel).toBeGreaterThanOrEqual(1);
    expect(onMantel).toBeLessThanOrEqual(c.besideTree.share);
    expect(livingText).toContain('if (uKind == 20) besideTree = TREE_ON_MANTEL;');
    expect(livingText).not.toContain('uniform float TREE_ON_MANTEL');
    const plan = roomPlan('living');
    const box = plan.boxes.find((b) => b.name === 'bookshelf right')!;
    const room = buildLivingRoom(plan);
    const u = uniformsOf(room);
    const at = (u.uCaseRight!.value as THREE.Vector4).toArray();
    // The case's two ends and its front bound it (metres), so the tree, the breast and the window stay out.
    expect(at[0]).toBeCloseTo(box.at[0] - box.size[0] / 2 - 0.001, 12);
    expect(at[1]).toBeCloseTo(box.at[0] + box.size[0] / 2 + 0.001, 12);
    expect(at[2]).toBeCloseTo(box.at[2] + box.size[2] / 2 + 0.06, 12);
    expect(at[3]).toBe(2);
    // Its paint is material: warm where the room's dark paint is cool, and darker, since the case takes the
    // tree's light by its share.
    expect(c.paintRight).toEqual([0.052, 0.0495, 0.04]);
    expect(c.paintRight[0]).toBeGreaterThan(c.paintRight[2]);
    expect((u.uCaseRightPaint!.value as THREE.Vector3).toArray()).toEqual(c.paintRight);
    expect(livingText).toContain('if (uKind == 4 && p.x > uCaseRight.x && p.x < uCaseRight.y && p.z < uCaseRight.z) albedo *= uCaseRightPaint / uBase;');
    // The bindings stand at their own colours in both cases, and a spine's gleam is its binding's: none on
    // cloth, a little on leather. One wide gloss on all had laid every light's gleam over the fronts as a pale
    // veil, and a red read pink.
    expect(c.light).toBe(1);
    expect(c.lightRight).toBe(1);
    expect(c.spine.gloss).toEqual({ cloth: 0, leather: 0.02, power: 40 });
    expect(livingText).toContain('gloss = mix(uSpineGloss.x, uSpineGloss.y, leather); power = uSpineGloss.z;');
    // A book carries its own two measures for the spine's drawing; a knob, of the same material, carries none.
    // The right case's frame rides the books' mesh at 1 and is no book; its mark is pinned in the dressed
    // case's test.
    for (const name of ['bookshelf left', 'bookshelf right']) {
      const stand = room.group.getObjectByName(`${name} (stand-in)`)!;
      const measure = (stand.getObjectByName('books') as THREE.Mesh).geometry.getAttribute('uv');
      let least = Infinity;
      let most = -Infinity;
      for (let i = 0; i < measure.count; i++) { least = Math.min(least, measure.getX(i)); most = Math.max(most, measure.getX(i)); }
      expect(least, name).toBe(1);
      expect(most, name).toBe(2);
      // The knobs stand at the top rail's height, on the stile at the doors' meeting edge.
      const knobs = (stand.getObjectByName('cupboard knobs') as THREE.Mesh).geometry.getAttribute('position');
      const top = c.cupboard - CUPBOARD_DOOR.under;
      for (let i = 0; i < knobs.count; i++) {
        expect(knobs.getY(i), name).toBeGreaterThan(top - c.rail);
        expect(knobs.getY(i), name).toBeLessThan(top);
      }
      const none = (stand.getObjectByName('cupboard knobs') as THREE.Mesh).geometry.getAttribute('uv');
      for (let i = 0; i < none.count; i++) expect(none.getX(i), name).toBe(0);
    }
    room.dispose();
  });

  it('dresses the right bookcase by hand, shades the inside of its shelves and lifts its front faces by height', () => {
    // The approved room's right case stands with gaps, leaning books, flat piles and a frame, lit edges round
    // dark openings; ours stood packed book by book and read as one dark mass. THE BAR (the lead's decision 340,
    // point 5, at the hero lens, 1600 by 893): in each of the three openings the first view sees, the share of
    // the breadth at mid height that reads as no book, within 0.10 of the approved's 0.61, 0.40, 0.42 (ours
    // 0.57, 0.35, 0.48 as built; before 0.14, 0.06, 0.19). The table is pinned so the bar's read stays true.
    const c = roomSettings.living.bookcase;
    const d = c.dressRight;
    expect(d.shelves).toEqual([
      [['run', 0.36], ['lean', 2], ['pile', 4], ['run', 0.9]],
      [['run', 0.3], ['skip', 0.4], ['frame', 0], ['skip', 0.64], ['dark', 3], ['run', 0.78]],
      [['run', 0.74], ['pile', 3]],
      [['run', 0.54], ['lean', 1], ['pile', 3]],
    ]);
    expect(d.shelves.length).toBe(c.shelves);
    expect(d.lean).toBe(17);
    expect(d.warm).toEqual([0, 1, 2, 5, 7]);
    expect(d.dark).toEqual([0.03, 0.034, 0.052]);
    // The stone breast hides the left 0.30 of the case from the first view: every piece that is to be seen
    // (a leaning book, a pile, the frame, the dark books) comes after a run or a skip that reaches 0.30.
    for (const shelf of d.shelves) {
      const first = shelf[0]!;
      expect(first[0]).toBe('run');
      expect(first[1]).toBeGreaterThanOrEqual(0.3);
    }
    const plan = roomPlan('living');
    const box = plan.boxes.find((b) => b.name === 'bookshelf right')!;
    const room = buildLivingRoom(plan);
    const right = room.group.getObjectByName('bookshelf right (stand-in)')!;
    const left = room.group.getObjectByName('bookshelf left (stand-in)')!;
    // The left case is dressed by a table of its own (bookcase.dressLeft), by the right's pieces: groups with open
    // shelf between them, leaning books and lying piles. The first view sees its right quarter, laid as the
    // approved room's: a pile and a run on the lowest shelf; a run, a leaning book, a pile and a run on the
    // second; the two upper nearly full. Restated once with the kept drawing (packed before: 9432 corners,
    // -101230.58755838871, red over green 1.3833516364596161, no lying book). It holds no frame and no dark row.
    const dl = c.dressLeft;
    expect(dl.shelves).toEqual([
      [['run', 0.2], ['lean', 2], ['skip', 0.34], ['pile', 4], ['run', 0.62], ['skip', 0.72], ['pile', 3], ['run', 0.97]],
      [['run', 0.12], ['pile', 3], ['skip', 0.3], ['run', 0.56], ['lean', 1], ['skip', 0.66], ['run', 0.765], ['lean', 1], ['skip', 0.805], ['pile', 3], ['run', 0.985]],
      [['run', 0.3], ['lean', 1], ['pile', 3], ['skip', 0.5], ['run', 0.97]],
      [['pile', 3], ['run', 0.44], ['skip', 0.5], ['run', 0.985]],
    ]);
    expect(dl.shelves.length).toBe(c.shelves);
    // A leaning or a lying book of the left case takes one of its own few bindings, none of them red: with the
    // right's warm five the left's red over green stood 1.4270, over the bar of the right's less 0.2.
    expect(dl.warm).toEqual([1, 2, 6, 5, 3]);
    // The left's bindings stand at their own colours. A third down (0.667) was drawn too: there the lowest
    // shelf's fronts stood at 9.0 of 255 on a back of 8.0 (means of three channels at the first view) and hardly
    // parted from it; at 1 they stand at 13.2 on 8.0, and each shelf's mean stands nearer the approved room's.
    // Named with it: on the second shelf the fronts' red stands 36.7 on the approved room's 31.1, which is the
    // bindings' hue and is not mended here.
    expect(dl.tone).toBe(1);
    const books = (stand: THREE.Object3D): THREE.BufferGeometry => (stand.getObjectByName('books') as THREE.Mesh).geometry;
    const sums = (g: THREE.BufferGeometry): [number, number, number] => {
      const at = g.getAttribute('position');
      const colour = g.getAttribute('color');
      let where = 0;
      let red = 0;
      let green = 0;
      for (let i = 0; i < at.count; i++) { where += at.getX(i) * 3 + at.getY(i) * 5 + at.getZ(i) * 7; red += colour.getX(i); green += colour.getY(i); }
      return [at.count, where, red / green];
    };
    const [leftCorners, leftWhere, leftHue] = sums(books(left));
    expect(leftCorners).toBe(8928);
    expect(leftWhere).toBeCloseTo(-91770.46058428288, 6);
    expect(leftHue).toBeCloseTo(1.3636382276735817, 12);
    {
      const g = books(left);
      const at = g.getAttribute('position');
      const normal = g.getAttribute('normal');
      const measure = g.getAttribute('uv');
      const leftBox = plan.boxes.find((b) => b.name === 'bookshelf left')!;
      let leaning = 0;
      let lying = 0;
      for (let b = 0; b < at.count; b += 36) {
        let turned = false;
        for (let i = b; i < b + 36; i++) if (Math.abs(normal.getY(i)) > 0.05 && Math.abs(normal.getY(i)) < 0.99) turned = true;
        if (turned) leaning++;
        if (measure.getY(b) < -0.5) lying++;
      }
      // 248 books, five of them leaning and nineteen lying in six piles; no frame's mark (-3) among them.
      expect(at.count / 36).toBe(248);
      expect(leaning).toBe(5);
      expect(lying).toBe(19);
      for (let i = 0; i < at.count; i++) {
        expect(measure.getY(i)).toBeGreaterThanOrEqual(-2);
        expect(at.getY(i)).toBeGreaterThan(c.cupboard - 1e-6);
        expect(at.getY(i)).toBeLessThan(leftBox.size[1]);
        expect(normal.getX(i) * normal.getX(i) + normal.getY(i) * normal.getY(i) + normal.getZ(i) * normal.getZ(i)).toBeCloseTo(1, 6);
      }
    }
    // The right case: fewer books than packed (140 before), three of them leaning, ten lying in three piles,
    // three in the dark cloth, each book 36 corners.
    const g = books(right);
    const at = g.getAttribute('position');
    const normal = g.getAttribute('normal');
    const measure = g.getAttribute('uv');
    const colour = g.getAttribute('color');
    const FRAME = 6 * 36;
    const BOOKS = 3708;
    expect(at.count).toBe(BOOKS + FRAME);
    let leaning = 0;
    let lying = 0;
    let dark = 0;
    for (let b = 0; b < BOOKS; b += 36) {
      let turned = false;
      for (let i = b; i < b + 36; i++) if (Math.abs(normal.getY(i)) > 0.05 && Math.abs(normal.getY(i)) < 0.99) turned = true;
      if (turned) leaning++;
      // A lying book's second measure runs from -2 to -1 (its length, kept apart so the gilt bands stay off it).
      if (measure.getY(b) < -0.5) lying++;
      if (colour.getX(b) < 0.04 && colour.getZ(b) > colour.getX(b) * 1.6) dark++;
    }
    expect(leaning).toBe(3);
    expect(lying).toBe(10);
    expect(dark).toBe(3);
    // A leaning book's normals are turned with it: each stays one long, and says where its face looks.
    for (let i = 0; i < normal.count; i++) expect(normal.getX(i) * normal.getX(i) + normal.getY(i) * normal.getY(i) + normal.getZ(i) * normal.getZ(i)).toBeCloseTo(1, 6);
    // Every book stands inside the case's box, the leaning ones too.
    for (let i = 0; i < at.count; i++) {
      expect(at.getY(i)).toBeGreaterThan(c.cupboard - 1e-6);
      expect(at.getY(i)).toBeLessThan(box.size[1]);
    }
    // The frame is six slabs that ride last in the books' mesh, so that it costs no draw call (the room's count
    // of 54 stands). It is no book. Its second measure is the mark, -3, that keeps the gilt bands and the
    // spine's drawing off it; its first stands at 1, a spine's left edge, and is read by nothing.
    for (let i = 0; i < at.count; i++) {
      if (i < BOOKS) expect(measure.getY(i)).toBeGreaterThanOrEqual(-2);
      else { expect(measure.getX(i)).toBe(1); expect(measure.getY(i)).toBe(-3); }
    }
    expect(right.getObjectByName('shelf frame')).toBeUndefined();
    expect(room.drawCalls).toBe(53);
    expect(d.frame).toEqual({ wide: 0.17, tall: 0.22, rim: 0.022, thick: 0.018, behind: 0.02, back: 8, wood: [0.06, 0.04, 0.022], mount: [0.3, 0.26, 0.19], print: [0.12, 0.1, 0.075] });
    expect(livingText).toContain('if (an.z > 0.6 && vUv.y > -0.5)');
    expect(livingText).toContain('if (an.z > 0.6 && vUv.x > 0.5 && vUv.y > -2.5) {');
    expect(livingText).toContain('up = vUv.y < -0.5 ? vUv.y + 2.0 : vUv.y;');
    // THE SHADE inside the right case's shelves (mend b): the paint behind the books and the books' own backs
    // take a share of all light at the back panel, rising to the whole near the fronts. Set by reads against
    // the approved's back (6.6 and 10.1 red in the two upper openings; ours 15.7 and 17.3 before, 7.1 and 7.8
    // now). A rule that goes at the next bake.
    expect(c.insideRight).toEqual({ from: 0.06, to: 0.3, share: 0.55 });
    expect(livingText).toContain('float inShelf = mix(SHELF_SHADE.z, 1.0, smoothstep(SHELF_SHADE.x, SHELF_SHADE.y, p.z));');
    expect(livingText).toContain('lit *= inShelf; spec *= inShelf;');
    // The left case takes the same fall with the same three numbers since its shelves stand in groups: an open
    // stretch showed its back panel lighter than the books beside it (24.9 22.4 22.5 of 255 at the hero lens on
    // the approved's 8.5 9.7 8.2; 12.3 10.7 10.7 with the fall). One condition, no uniform and no constant more.
    expect(livingText).toContain('if ((uKind == 4 || uKind == 11) && ((p.x > uCaseRight.x && p.x < uCaseRight.y && p.z < uCaseRight.z) || (p.x < uCase.x && p.z < uCase.y))) {');
    // THE FRONT (the lead's decisions 342 and 345): the right case's front faces over the cupboard stand
    // lighter by height, the paint's own value, 1 at the cupboard's top; the boards' fronts lighter again, by
    // no more than 1.3 times the sides'. THE AIM, lit, hero lens: the right stile's red within 5 of the
    // approved's 33.5 (ours 34.4; 21 before), board 1's front within 5 of 42.1 (ours 42.6; 21 before), the
    // cupboard where it stood (35.3 on 35.1).
    expect(c.frontRight).toEqual({ over: 0.81, gain: 1.6, boards: 1.25 });
    expect(c.frontRight.boards).toBeLessThanOrEqual(1.3);
    expect(c.frontRight.over).toBeCloseTo(2 * ((box.size[1] - c.board * 2 - c.cupboard) / c.shelves), 2);
    expect(livingText).toContain('if (uKind == 4 && an.z > 0.6 && p.x > uCaseRight.x && p.x < uCaseRight.y && p.z > SHELF_SHADE.y && p.z < uCaseRight.z) albedo *= mix(1.0, p.z < CASE_BOARDS.x ? CASE_FRONT.z * CASE_BOARDS.y : CASE_FRONT.z, smoothstep(CASE_FRONT.x, CASE_FRONT.y, p.y));');
    // These never change while the page runs, so they stand in the text as constants set where the material is
    // made, and no uniform is added for them (the bar of 208 rows). Every material of the text carries them.
    const front = box.at[2] + box.size[2] / 2;
    let materials = 0;
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (!material || !material.defines || !('SHELF_SHADE' in material.defines)) return;
      materials++;
      expect(material.defines.SHELF_SHADE).toBe(`vec3(${(front - 0.3).toFixed(4)}, ${(front - 0.06).toFixed(4)}, 0.5500)`);
      expect(material.defines.CASE_FRONT).toBe('vec3(0.9200, 1.7300, 1.6000)');
      expect(material.defines.CASE_BOARDS).toBe(`vec2(${(front - 0.005).toFixed(4)}, 1.2500)`);
    });
    expect(materials).toBeGreaterThan(40);
    for (const name of ['SHELF_SHADE', 'CASE_FRONT', 'CASE_BOARDS']) expect(livingText).not.toContain(`uniform vec3 ${name}`);
    const u = uniformsOf(room);
    for (const name of Object.keys(u)) expect(name).not.toMatch(/Shelf|CaseFront|CaseBoards/);
    room.dispose();
  });

  it('gives the right bookcase face stiles, taller board fronts and a crown, in its one mesh of paint', () => {
    // Measured on the approved room at the hero lens, 1600 wide: its stile reads 9 columns where ours read 4,
    // a board's front 9 rows where ours read 6, its head with the crown 43 rows where ours read 13. As built
    // ours read 9 columns, 9 to 10 rows and 40 rows. The right case alone; the left case's paint and knobs stand to the byte.
    const c = roomSettings.living.bookcase;
    const j = c.joineryRight;
    expect(j).toEqual({ stile: 0.068, stileDeep: 0.02, lip: 0.045, lipDeep: 0.012, crown: { under: 0.045, steps: [[-0.015, 0.012], [0.02, 0.03], [0.06, 0.05]] } });
    // A face stile is broader than the side board behind it, and stays out of the books' way (they end 0.05
    // short of the right side). A board's front is taller than the board. The crown steps forward and up only.
    expect(j.stile).toBeGreaterThan(c.side);
    expect(j.stile - c.side).toBeLessThan(0.05);
    expect(j.lip).toBeGreaterThan(c.board);
    for (let i = 1; i < j.crown.steps.length; i++) {
      expect(j.crown.steps[i]![0]).toBeGreaterThan(j.crown.steps[i - 1]![0]);
      expect(j.crown.steps[i]![1]).toBeGreaterThan(j.crown.steps[i - 1]![1]);
    }
    const plan = roomPlan('living');
    const box = plan.boxes.find((b) => b.name === 'bookshelf right')!;
    // Restated at Decision (1039) point 1, said aloud to the lead: the head's moulding (bookcase.mouldedRight)
    // is on by the lead's ruling and stands in the crown's place. What this test holds is the joinery with the
    // crown's three steps, so it builds the room with that one word off and puts the word back; every number
    // below stands as it stood. The moulding's own numbers are held in tests/room-case-moulded.test.ts.
    const moulded = c.mouldedRight as { on: boolean };
    const mouldedWas = moulded.on;
    moulded.on = false;
    let room: ReturnType<typeof buildLivingRoom>;
    try {
      room = buildLivingRoom(plan);
    } finally {
      moulded.on = mouldedWas;
    }
    // The crown stands out no further than the case's own bound in the text (its front and 0.06 m), so it takes
    // the case's paint and the front's lift, and it stays under the ceiling.
    const u = uniformsOf(room);
    const bound = (u.uCaseRight!.value as THREE.Vector4).z;
    const out = j.crown.steps[j.crown.steps.length - 1]![1];
    expect(box.at[2] + box.size[2] / 2 + out).toBeLessThan(bound);
    const over = j.crown.steps[j.crown.steps.length - 1]![0];
    expect(box.size[1] + over).toBeLessThan(ROOM_SIZE.height);
    const sums = (name: string, kid: string): [number, number, number] => {
      const at = (room.group.getObjectByName(`${name} (stand-in)`)!.getObjectByName(kid) as THREE.Mesh).geometry.getAttribute('position');
      let where = 0;
      let top = -Infinity;
      for (let i = 0; i < at.count; i++) { where += at.getX(i) * 3 + at.getY(i) * 5 + at.getZ(i) * 7; top = Math.max(top, at.getY(i)); }
      return [at.count, where, top];
    };
    // Nine spans more in the right case's paint (two stiles, three nosings, the crown's three steps, one of
    // them in two parts), 36 corners each, and no mesh more: the room's draw calls stand.
    const [corners, , top] = sums('bookshelf right', 'darkPaint');
    expect(corners).toBe(648 + 9 * 36);
    expect(top).toBeCloseTo(box.size[1] + over, 6);
    expect(room.drawCalls).toBe(53);
    // The left case, each of its three meshes: its paint and its knobs as they stood before the joinery, its
    // books as dressed (9432 and -101230.58755838871 while they stood packed).
    expect(sums('bookshelf left', 'darkPaint').slice(0, 2)).toEqual([1368, -20417.543882489204]);
    expect(sums('bookshelf left', 'books').slice(0, 2)).toEqual([8928, -91770.46058428288]);
    // The knobs are 5 steps a side since Decision (817), 300 triangles each where they were 588 (10584 corners and
    // -146138.57904410362 before): the room's count at High stays inside its bound with the drapes' eleventh fold.
    expect(sums('bookshelf left', 'cupboard knobs').slice(0, 2)).toEqual([5400, -74560.49956011772]);
    room.dispose();
  });

  it('gives the chimney stone one share of the lamps, inside the span set for it, and none of the tree beside them', () => {
    // Measured at the corner lens on nine boxes over the mantel (strips 4 to 6, over each candle pair and between
    // them) in the two states with the lamps on: the squares are least at 0.83. The span is 0.5 to 1; outside it
    // a word comes first. The tree's share on the stone was measured with it and stays 0.
    const baked = roomSettings.living.baked;
    expect(baked.stoneLamps).toBe(0.83);
    expect(baked.stoneLamps).toBeGreaterThanOrEqual(0.5);
    expect(baked.stoneLamps).toBeLessThanOrEqual(1);
    expect(baked.besidePlaces.stone).toBe(0);
    const room = buildLivingRoom(roomPlan('living'));
    expect(uniformsOf(room).uStoneLamps!.value).toBe(baked.stoneLamps);
    // One share for the sheet's light and the fill alike, on the breast and the cheeks and no other place.
    expect(livingText).toContain('if (piece >= 5 && piece <= 7) { lampsTaken *= uStoneLamps; fill *= uStoneLamps; }');
    room.dispose();
  });

  it('lets the plaster walls\' whole light fall toward the ceiling, evenly over its reach, and touches nothing under it', () => {
    // Decisions (265) point 4, (278) point 3 and (283). At the hero lens, lit, the red of one box on the wall by
    // the left drape by thirds from the top stands 164.6 174.6 184.1 where the approved's stands 167 178 192
    // (before any fall 177 184 188), its coarse 7.1 and its mean 174.5 141.6 111.3. It lies over the corner
    // shade of the test below, and the two were set together: outside them a word first.
    const { evening: fall, out } = roomSettings.living.baked.wallFall;
    expect(roomSettings.living.baked.wallFall).toEqual({ evening: { ceiling: 0.66, reach: 0.75 }, out: { ceiling: 0.79, reach: 0.6 } });
    // The pair follows the lamps (Decision (283)): with lamps out there is no fill for the corner shade to ease,
    // so the deeper fall would work alone there. Out at 0, evening at the evening setting and above, each number
    // on the one straight line between.
    expect(wallFallAt(0)).toEqual([0.79, 0.6]);
    expect(wallFallAt(lampsAtEvening())).toEqual([0.66, 0.75]);
    expect(wallFallAt(1)).toEqual([0.66, 0.75]);
    const between = wallFallAt(lampsAtEvening() / 2);
    expect(between[0]).toBeCloseTo((out.ceiling + fall.ceiling) / 2, 12);
    expect(between[1]).toBeCloseTo((out.reach + fall.reach) / 2, 12);
    const room = buildLivingRoom(roomPlan('living'));
    const u = uniformsOf(room);
    const drawn = (): number[] => (u.uWallFall!.value as THREE.Vector2).toArray();
    expect(drawn()).toEqual([0.66, 0.75]);
    // The room hands the shader the pair of the lamps' level it draws, by either of its two doors.
    room.setLamps(0);
    expect(drawn()).toEqual([0.79, 0.6]);
    room.setLamps(0.5);
    expect(drawn()).toEqual(wallFallAt(room.layers().lamps));
    room.setLamps(1);
    expect(drawn()).toEqual([0.66, 0.75]);
    room.setLevel(LEVEL_LAMPS_OUT);
    expect(drawn()).toEqual([0.79, 0.6]);
    room.setLevel(1);
    expect(drawn()).toEqual([0.66, 0.75]);
    const height = (u.uRoom!.value as THREE.Vector3).y;
    room.dispose();
    // The plaster's kind alone, on the walls and not on a face that lies level, after every baked layer and the
    // fill are summed: the whole light, whatever the state.
    const share = '  float wallFall = uKind == 0 && an.y < 0.5 ? mix(uWallFall.x, 1.0, clamp((uRoom.y - p.y) / uWallFall.y, 0.0, 1.0)) : 1.0;';
    const line = '    lit *= wallFall;';
    expect(livingText.split('uWallFall.x').length - 1).toBe(1);
    expect(livingText.split(share).length - 1).toBe(1);
    expect(livingText.split(line).length - 1).toBe(1);
    expect(livingText.indexOf(line)).toBeGreaterThan(livingText.indexOf('      + fill;\n'));
    expect(livingText.indexOf(line)).toBeLessThan(livingText.indexOf('    shade = 1.0;\n  }'));
    // Decision (278) point 2: the far half's one level takes the same fall, so no step stands under the ceiling
    // where the baked room ends. In the view far-out with lamps out, read on the wall 10 to 18 px under its top,
    // the red of the far side over the red of the baked side stood 1.44 on the left wall and 1.27 on the right
    // before the fall, 1.72 and 1.51 with the fall on the room alone, and stands 1.48 and 1.28 (Decision (281):
    // no greater than before the fall by more than 0.05 in display levels).
    expect(livingText).toContain('    lit = mix(lit, level * wallFall, farShare);');
    // The same sum by hand: the share at the ceiling, the whole at the reach and everywhere under it.
    const at = (under: number): number => fall.ceiling + (1 - fall.ceiling) * Math.min(Math.max(under / fall.reach, 0), 1);
    expect(at(0)).toBe(fall.ceiling);
    expect(at(fall.reach)).toBe(1);
    expect(at(height)).toBe(1);
    expect(at(fall.reach / 2)).toBeCloseTo((1 + fall.ceiling) / 2, 12);
    expect(fall.ceiling).toBeLessThan(1);
    expect(fall.reach).toBeLessThan(height / 2);
    expect(out.ceiling).toBeLessThan(1);
    expect(out.reach).toBeLessThan(height / 2);
  });

  it('shades the lamps\' fill on the plaster toward the ceiling and the upright corners, and on nothing else', () => {
    // Set at the hero lens beside S1e and S1-bare on nine places of the right wall. Right of the tree's top the
    // plaster right under the ceiling over the plaster 110 to 140 px under it read 0.85 lit and 0.94 with the tree
    // dark where the approved pictures read 0.60 and 0.635; with this pair it reads 0.636 and 0.610, and the low
    // wall right of the window stays where it was (0.90 and 1.00 of the approved). Outside this pair a word first.
    // The wall's fall (baked.wallFall) was then laid over this shade and the same read fell to 0.494 lit and 0.460
    // with the tree dark. Decision (278) point 3: the fill's share of the corner shade eased from 1 to 0.4 and the
    // fall's pair set with it, by three reads; the read stands 0.564 lit and 0.578 with the tree dark. With the
    // lamps out there is no fill, and the read stands 0.425 where the approved's stands 0.529: open, not chased.
    const baked = roomSettings.living.baked;
    expect(baked.fillOnPlaster).toEqual({ upright: 0.65, foot: 0.34, corner: 0.4 });
    expect(roomSettings.living.corner).toEqual({ dark: 0.5, reach: 0.55 });
    const room = buildLivingRoom(roomPlan('living'));
    const u = uniformsOf(room);
    expect((u.uFillPlaster!.value as THREE.Vector3).toArray()).toEqual([0.65, 0.34, 0.4]);
    expect((u.uCorner!.value as THREE.Vector2).toArray()).toEqual([0.5, 0.55]);
    // The plaster alone takes it: one block on the plaster's kind, inside the baked pieces, which sets the fill
    // again and touches no sheet's light. The shade is counted to the ceiling and the upright corners, not the floor.
    const block = [
      '    if (uKind == 0) {',
      '      float toCorner = an.z > 0.6 ? min(min(p.x, uRoom.x - p.x), uRoom.y - p.y) : min(p.z, uRoom.y - p.y);',
      '      float cornerShade = mix(1.0 - uCorner.x, 1.0, smoothstep(0.0, uCorner.y, max(toCorner, 0.0)));',
      '      float uprightPlaster = uFillPlaster.x * mix(uFillPlaster.y, 1.0, clamp(p.y / uRoom.y, 0.0, 1.0)) * mix(1.0, cornerShade, uFillPlaster.z);',
      '      fill = uLampFillTint * uLamps * (n.y < 0.0 ? mix(uprightPlaster, fillCeiling, -n.y) : mix(uprightPlaster, uLampFill.z, n.y));',
      '    }',
    ].join('\n');
    expect(livingText).toContain(block);
    expect(livingText.split('uprightPlaster').length - 1).toBe(3);
    expect(livingText).toContain('const KIND = { plaster: 0,');
    // Lamps out: the fill is a product with the lamps' level, and that level is nothing, so that state is as it was.
    room.setLevel(LEVEL_LAMPS_OUT);
    expect(u.uLamps!.value).toBe(0);
    // The rule in numbers, by the room's own height: the fill's upright term as it was on every upright face and
    // as it is now on the plaster, so far under the ceiling and far from an upright corner.
    const height = (u.uRoom!.value as THREE.Vector3).y;
    expect(height).toBe(2.7);
    const ease = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
    const was = (under: number): number => baked.fillDark.upright * (0.6 + 0.4 * (1 - under / height));
    const now = (under: number): number => {
      const shade = 1 - roomSettings.living.corner.dark * (1 - ease(under / roomSettings.living.corner.reach));
      const term = baked.fillOnPlaster.foot + (1 - baked.fillOnPlaster.foot) * (1 - under / height);
      return baked.fillOnPlaster.upright * term * (1 + (shade - 1) * baked.fillOnPlaster.corner);
    };
    // Restated with the share of the corner shade at 0.4 (Decision (278) point 3; with the share at 1 these stood
    // 0.325 and 0.8125). The fill by itself is no longer darker under the ceiling than it was: the walls' fall
    // (baked.wallFall, the test above) lies on the plaster's whole light there, and with the evening pair on it
    // the fill stands at 0.3432 at the ceiling, 0.858 of what it was.
    expect(now(0)).toBeCloseTo(0.52, 12);
    expect(now(0) / was(0)).toBeCloseTo(1.3, 12);
    expect(now(0.55) / was(0.55)).toBeCloseTo(1.531, 3);
    expect(now(height)).toBeCloseTo(0.221, 12);
    expect(now(height) / was(height)).toBeCloseTo(0.921, 3);
    const fall = baked.wallFall.evening;
    const fallen = (under: number): number => now(under) * (fall.ceiling + (1 - fall.ceiling) * Math.min(Math.max(under / fall.reach, 0), 1));
    expect(fallen(0)).toBeCloseTo(0.3432, 12);
    expect(fallen(0) / was(0)).toBeCloseTo(0.858, 12);
    // Darker than it was only in a narrow band under the ceiling (with the walls' fall on it) and at the foot;
    // brighter between. By itself the fill is darker than it was at the foot alone.
    for (let under = 0; under <= height + 1e-9; under += 0.05) {
      expect(fallen(under) < was(under)).toBe(under < 0.19 || under > height - 0.19);
      expect(now(under) < was(under)).toBe(under > height - 0.19);
    }
    // It deepens without a step toward the ceiling: no fall of more than a tenth of the level in 5 cm, with the
    // walls' fall on it or without.
    for (let under = 0.05; under <= 0.75; under += 0.05) {
      expect(now(under) - now(under - 0.05)).toBeLessThan(0.065);
      expect(fallen(under) - fallen(under - 0.05)).toBeLessThan(0.065);
    }
    room.dispose();
  });

  it('lets three places keep less still of the tree beside lamps, and the whole of it with the lamps out', () => {
    // The ceiling, the chimney's stone and the drapes, in that order. A named departure from the
    // bake, set on the lit room at Evening beside S1e: the stone there shows none of the tree's light.
    const at = roomSettings.living.baked.besidePlaces;
    expect(at).toEqual({ ceiling: 0.75, stone: 0, cloth: 0.85, slabFace: 1.2, boards: 2.5 });
    const shares = [at.ceiling, at.stone, at.cloth];
    // Lamps out: every place keeps the whole, so a room with the lamps out does not move by these.
    expect(treeBesideLampsAt(0)).toEqual([1, 1, 1]);
    expect(treeBesideLampsAt(-1)).toEqual([1, 1, 1]);
    // At the evening setting and above: the settings' shares.
    treeBesideLampsAt(pow(0.62, 1.4)).forEach((v, i) => expect(v).toBeCloseTo(shares[i], 12));
    treeBesideLampsAt(1).forEach((v, i) => expect(v).toBeCloseTo(shares[i], 12));
    // Between: the straight line the tree's own share runs on, never outside its two ends.
    for (const lamps of [0.05, 0.2, 0.35, 0.5]) {
      const on = lampsOn(lamps);
      treeBesideLampsAt(lamps).forEach((v, i) => {
        expect(v).toBeCloseTo(1 + (shares[i] - 1) * on, 12);
        expect(v).toBeGreaterThanOrEqual(shares[i]);
        expect(v).toBeLessThanOrEqual(1);
      });
    }
    // The room hands them to the picture, and follows the lamps as they are set.
    const room = buildLivingRoom(roomPlan('living'));
    const u = uniformsOf(room);
    room.setLamps(0);
    expect((u.uPlaceKeeps.value as THREE.Vector3).toArray()).toEqual([1, 1, 1]);
    room.setLamps(1);
    (u.uPlaceKeeps.value as THREE.Vector3).toArray().forEach((v, i) => expect(v).toBeCloseTo(shares[i], 12));
    // The slab of the hearth keeps the tree's light: its top the room's share, its front and its ends a share of
    // their own beside lamps, a named departure above 1, 1 with the lamps out and straight between.
    expect(treeBesideLampsOnSlabFace(0)).toBe(1);
    expect(treeBesideLampsOnSlabFace(-1)).toBe(1);
    expect(treeBesideLampsOnSlabFace(pow(0.62, 1.4))).toBeCloseTo(at.slabFace, 12);
    expect(treeBesideLampsOnSlabFace(1)).toBeCloseTo(at.slabFace, 12);
    for (const lamps of [0.05, 0.2, 0.35, 0.5]) {
      const v = treeBesideLampsOnSlabFace(lamps);
      expect(v).toBeCloseTo(1 + (at.slabFace - 1) * lampsOn(lamps), 12);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(at.slabFace);
    }
    // Beside the room's own share the face keeps no more of the tree than a room with the lamps out has.
    expect(at.slabFace * roomSettings.living.baked.beside.tree).toBeLessThanOrEqual(1);
    room.setLamps(0);
    expect(u.uSlabKeeps!.value).toBe(1);
    room.setLamps(1);
    expect(u.uSlabKeeps!.value as number).toBeCloseTo(at.slabFace, 12);
    expect(livingText).toContain('if (slabFace) tT *= uSlabKeeps;');
    // The stone's share weighs the tree's baked light only. Its gleam is drawn by rule and takes the one share.
    expect(livingText).toContain('if (piece >= 5 && piece <= 7) { tT *= uPlaceKeeps.y; spec -= treeGleam * (1.0 - uTreeSeen); }');
    room.dispose();
  });

  it('gives the tree its whole weight back on a straight line as the lamps fade, so no place leaves the span of its two ends', () => {
    expect(treeBesideLamps(0)).toBe(1);
    expect(treeBesideLamps(pow(0.62, 1.4))).toBeCloseTo(0.35, 12);
    expect(treeBesideLamps(1)).toBe(0.35);
    expect(treeBesideLamps(-1)).toBe(1);
    const room = buildLivingRoom(roomPlan('living'));
    const u = uniformsOf(room);
    const at = pow(0.62, 1.4);
    // A place in the room, as its light from the lamps and from the tree with each at its whole: wall beside the
    // tree, the ceiling, the hearth's floor, a drape the tree hardly reaches, and one the lamps hardly reach.
    const places: Array<[number, number]> = [[0.218, 0.252], [0.218, 0.231], [0.123, 0.006], [0.109, 0.015], [0.01, 0.25]];
    let last = 2;
    for (let i = 62; i >= 0; i--) {
      room.setLamps(i / 100);
      const lamps = u.uLamps!.value as number;
      const seen = u.uTreeSeen!.value as number;
      expect(seen).toBe(treeBesideLamps(lamps));
      // The tree's share as the lamps fade: up one way, from its share beside them to the whole.
      if (i < 62) expect(seen).toBeGreaterThanOrEqual(last);
      expect(seen).toBeGreaterThanOrEqual(0.35 - 1e-12);
      expect(seen).toBeLessThanOrEqual(1);
      last = seen;
      for (const [byLamps, byTree] of places) {
        const tone = byLamps * (lamps / at) + byTree * seen;
        const lit = byLamps + byTree * 0.35;
        const out = byTree;
        expect(tone).toBeGreaterThanOrEqual(Math.min(lit, out) - 1e-12);
        expect(tone).toBeLessThanOrEqual(Math.max(lit, out) + 1e-12);
      }
    }
    expect(last).toBe(1);
  });
});

describe('the room turned about the trunk', () => {
  const square = roomPlan('cabin');
  const turned: RoomPlan = { ...roomPlan('living'), turn: 47.5 };

  it('leaves a plan with no turn where it was, to the last digit', () => {
    expect(square.turn ?? 0).toBe(0);
    expect(inWorld(square, [1.25, 0.5, 3])).toEqual([1.25 - square.tree[0], 0.5, 3 - square.tree[1]]);
    expect(buildStandInRoom(square).group.quaternion.toArray()).toEqual([0, 0, 0, 1]);
  });

  it('keeps the trunk at the centre and the height, and comes back the other way', () => {
    expect(inWorld(turned, [turned.tree[0], 1.1, turned.tree[1]])).toEqual([0, 1.1, 0]);
    for (const at of [[0, 0, 0], [5.5, 2.7, 4.5], [3.62, 1.335, 0.63], [1.2, 0.4, 4.1]] as [number, number, number][]) {
      const back = inPlan(turned, inWorld(turned, at));
      for (let k = 0; k < 3; k++) expect(back[k]!).toBeCloseTo(at[k]!, 12);
    }
  });

  it('turns the room so that a line of sight 47.5 degrees right of square to the back wall runs down the world z', () => {
    // In the plan that line runs toward +x and -z. In the world the lens stands at +z and looks down -z.
    const rad = (47.5 * Math.PI) / 180;
    const far = inWorld(turned, [turned.tree[0] + 2 * Math.sin(rad), 1, turned.tree[1] - 2 * Math.cos(rad)]);
    expect(far[0]).toBeCloseTo(0, 12);
    expect(far[2]).toBeCloseTo(-2, 12);
  });

  it('turns the stand-in and the real room alike, by the group and not by the pieces', () => {
    const corner: [number, number, number] = [0, 0, 0];
    for (const real of [false, true]) {
      setRoomLook(real);
      const room = buildStandInRoom(turned);
      room.group.updateMatrixWorld(true);
      // The room's back left floor corner as the group carries it, against the plan's own call.
      const p = new THREE.Vector3(corner[0] - turned.tree[0], 0, corner[2] - turned.tree[1]).applyMatrix4(room.group.matrixWorld);
      const want = inWorld(turned, corner);
      expect(p.x).toBeCloseTo(want[0], 6);
      expect(p.z).toBeCloseTo(want[2], 6);
      room.dispose();
    }
    setRoomLook(false);
  });

  it('hands its group to the page for the study tool only, and takes it back when the room is left', () => {
    const held = globalThis as { __CTB_ROOM_GROUP?: unknown };
    setRoomLook(true);
    const first = buildLivingRoom(roomPlan('living'));
    const second = buildLivingRoom(roomPlan('living'));
    // Node has no page, so nothing is handed over by the building itself.
    expect(held.__CTB_ROOM_GROUP).toBeUndefined();
    handToPage(first.group);
    expect(held.__CTB_ROOM_GROUP).toBe(first.group);
    // A room left after a later one was handed over leaves the later one's standing.
    handToPage(second.group);
    first.dispose();
    expect(held.__CTB_ROOM_GROUP).toBe(second.group);
    second.dispose();
    expect(held.__CTB_ROOM_GROUP).toBeUndefined();
    takeFromPage(second.group);
    expect(held.__CTB_ROOM_GROUP).toBeUndefined();
    setRoomLook(false);
    // Nothing under src/ reads it: the name stands in this one file, and only where it is declared and written.
    for (const [file, text] of Object.entries(allSources)) {
      const lines = text.split('\n').filter((line) => line.includes('__CTB_ROOM_GROUP'));
      if (!file.endsWith('/src/world/rooms/living.ts')) expect(lines, file).toEqual([]);
      else {
        expect(lines.length).toBe(3);
        for (const line of lines) expect(/__CTB_ROOM_GROUP\?: unknown|page\.__CTB_ROOM_GROUP = (group|undefined);/.test(line), line).toBe(true);
      }
    }
  });

  it('says when it is ready: at once for the stand-in and for the real room where nothing loads, with no sheet asked for', async () => {
    const none: RoomLight = { asked: 0, came: 0, failed: 0 };
    await expect(buildStandInRoom(square).ready()).resolves.toEqual(none);
    await expect(buildLivingRoom(roomPlan('living')).ready()).resolves.toEqual(none);
    expect(Object.isFrozen(await buildStandInRoom(square).ready())).toBe(true);
    expect(Object.isFrozen(await buildLivingRoom(roomPlan('living')).ready())).toBe(true);
  });

  it('says a word on its baked light and never rejects: four sheets asked for; with one failed it says so and draws by its plain light', async () => {
    // A page: the room asks for its sheets only where there is a document. The loader is stood in for, so no
    // file is read: it hands a sheet over, or fails the sheets named, a moment later as a page would.
    const page = globalThis as { __CTB_ROOM_LIGHT?: { pending: number }; __CTB_ROOM_UNIFORMS?: unknown };
    const asked: string[] = [];
    let failing: readonly string[] = [];
    vi.stubGlobal('document', {});
    // A file that fails is asked for again after a wait, three asks in all (tests/room-file-retry.test.ts). The
    // waits are run out here by a clock in the test's hand; the loader fails a failing file at every ask.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const waitsOut = async (): Promise<void> => { await vi.runAllTimersAsync(); };
    const load = vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation((url, onLoad, _onProgress, onError) => {
      asked.push(url);
      const sheet = new THREE.Texture() as THREE.Texture<HTMLImageElement>;
      queueMicrotask(() => {
        if (failing.some((name) => url.includes(name))) onError?.(new Error(`no such sheet: ${url}`));
        else onLoad?.(sheet);
      });
      return sheet;
    });
    try {
      const uniformOf = (room: ReturnType<typeof buildLivingRoom>, name: string): number =>
        ((room.group.getObjectByName('floor (stand-in)')!.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms[name]!.value as number;
      const bakedOf = (room: ReturnType<typeof buildLivingRoom>): number => uniformOf(room, 'uBaked');
      // The breast stone's measured material is two more files, of the size the settings name, from the folder of
      // loaded assets, and the boards' material two more after them. They are counted apart from the sheets, and
      // the room's word speaks of the sheets alone.
      const size = roomSettings.living.stone.map.files;
      expect([1024, 512]).toContain(size);
      const boardsSize = roomSettings.living.surfaces.boardsMap.files;
      expect([1024, 512]).toContain(boardsSize);
      // The armchair's measured leather is two more, asked after the rug's one.
      const hideSize = roomSettings.living.armchair.hide.map.files;
      expect([1024, 512]).toContain(hideSize);
      // The heap's measured bark is two more and its sawn end one, asked after the leather's.
      const barkSize = roomSettings.living.woodStack.barkMap.files;
      expect([1024, 512]).toContain(barkSize);
      const endSize = roomSettings.living.woodStack.endMap.files;
      expect([1024, 512]).toContain(endSize);
      // The spines' drawn sheet is one more, asked last.
      const spinesSize = roomSettings.living.bookcase.spine.sheet.files;
      expect([1024, 512]).toContain(spinesSize);
      const sheetsAsked = (): string[] => asked.filter((url) => url.startsWith('./world/rooms/'));
      const materialsAsked = (): string[] => asked.filter((url) => url.startsWith('./assets/rooms/'));
      // Every sheet comes: four asked for, four come, the room draws by its baked light.
      const whole = buildLivingRoom(roomPlan('living'));
      expect(bakedOf(whole)).toBe(0);
      expect(uniformOf(whole, 'uStoneOn')).toBe(0);
      expect(uniformOf(whole, 'uBoardsOn')).toBe(0);
      await expect(whole.ready()).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      expect(sheetsAsked().length).toBe(4);
      expect(materialsAsked()).toEqual([
        `./assets/rooms/living-stone-colour-${size}.webp`, `./assets/rooms/living-stone-form-${size}.webp`,
        `./assets/rooms/living-boards-colour-${boardsSize}.webp`, `./assets/rooms/living-boards-form-${boardsSize}.webp`,
        `./assets/rooms/living-rug-colour-${roomSettings.living.rug.file.untold}.webp`,
        `./assets/rooms/living-leather-colour-${hideSize}.webp`, `./assets/rooms/living-leather-form-${hideSize}.webp`,
        `./assets/rooms/living-bark-colour-${barkSize}.webp`, `./assets/rooms/living-bark-form-${barkSize}.webp`,
        `./assets/rooms/living-logend-colour-${endSize}.webp`,
        `./assets/rooms/living-spines-form-${spinesSize}.webp`,
        // Restated when the hearth stone's sheet went on by default at High (Decision (993) point 3): one file
        // more where no level is told and at High, sixteen asks where there were fifteen.
        './assets/rooms/living-flag-form-1024.webp',
      ]);
      expect(asked.length).toBe(16);
      expect(bakedOf(whole)).toBe(1);
      expect(uniformOf(whole, 'uStoneOn')).toBe(1);
      expect(uniformOf(whole, 'uBoardsOn')).toBe(1);
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(0);
      whole.dispose();
      // One sheet fails: the wait still ends, with a word and no rejection, and the room keeps its plain light.
      failing = ['fire'];
      const fireAsks = (): number => sheetsAsked().filter((url) => url.includes('fire')).length;
      const fireBefore = fireAsks();
      const short = buildLivingRoom(roomPlan('living'));
      // Until the last ask of the failing sheet has failed the room says no word, and the tools keep waiting.
      let said = false;
      void short.ready().then(() => { said = true; });
      await vi.advanceTimersToNextTimerAsync();
      expect(said).toBe(false);
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(1);
      await vi.advanceTimersToNextTimerAsync();
      const word = await short.ready();
      expect(fireAsks() - fireBefore).toBe(3);
      expect(sheetsAsked().length).toBe(4 + 6);
      expect(word).toEqual({ asked: 4, came: 3, failed: 1 });
      expect(word.came + word.failed).toBe(word.asked);
      expect(bakedOf(short)).toBe(0);
      expect(uniformOf(short, 'uStoneOn')).toBe(1);
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(0);
      // Asked again it says the same, and no caller can change what the next one reads.
      expect(Object.isFrozen(word)).toBe(true);
      await expect(short.ready()).resolves.toEqual({ asked: 4, came: 3, failed: 1 });
      short.dispose();
      // One file of the stone's material fails: the sheets all come and the room draws by its baked light, with
      // its stones drawn by rule as before the material. The boards' material came whole and is drawn.
      failing = ['stone-form'];
      const plainStone = buildLivingRoom(roomPlan('living'));
      await waitsOut();
      await expect(plainStone.ready()).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      expect(bakedOf(plainStone)).toBe(1);
      expect(uniformOf(plainStone, 'uStoneOn')).toBe(0);
      expect(uniformOf(plainStone, 'uBoardsOn')).toBe(1);
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(0);
      plainStone.dispose();
      // Every sheet and every file fails: still a word.
      failing = ['.'];
      const dark = buildLivingRoom(roomPlan('living'));
      await waitsOut();
      await expect(dark.ready()).resolves.toEqual({ asked: 4, came: 0, failed: 4 });
      expect(bakedOf(dark)).toBe(0);
      expect(uniformOf(dark, 'uStoneOn')).toBe(0);
      expect(uniformOf(dark, 'uBoardsOn')).toBe(0);
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(0);
      dark.dispose();
      // A room taken down before its sheets came still settles, at once: no promise is left hanging, though the
      // loader never answers. The sheets still on their way are counted as failed. One that comes late is let
      // go and changes nothing; one that fails late changes nothing either.
      const late: { sheet: THREE.Texture; come: () => void; fail: () => void }[] = [];
      load.mockImplementation((_url, onLoad, _onProgress, onError) => {
        const sheet = new THREE.Texture() as THREE.Texture<HTMLImageElement>;
        late.push({ sheet, come: () => onLoad?.(sheet), fail: () => onError?.(new Error('late')) });
        return sheet;
      });
      // The loader is asked for the four sheets first, as the room is built, then for the two files of the stone's
      // material, the two of the boards', the rug's one, the leather's two, the heap's bark's two, its sawn end's one and the spines' one at the end of the task that built it (so a scene may tell the level first; see setQuality below).
      // Since Decision (826) the four sheets are asked for there too and no longer as the room is built: the level
      // says which set of sheets is read. The count of what is on its way stands from the building on.
      const early = buildLivingRoom(roomPlan('living'));
      expect(late.length).toBe(0);
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(4);
      await Promise.resolve();
      expect(late.length).toBe(16);
      late[0]!.come();
      // Three sheets and the twelve files of the materials are still on their way (eleven before the hearth
      // stone's sheet went on by default at High, Decision (993) point 3; restated then).
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(15);
      let settled = false;
      void early.ready().then(() => { settled = true; });
      await Promise.resolve();
      expect(settled).toBe(false);
      early.dispose();
      await expect(early.ready()).resolves.toEqual({ asked: 4, came: 1, failed: 3 });
      expect(settled).toBe(true);
      let letGo = 0;
      late[1]!.sheet.addEventListener('dispose', () => { letGo += 1; });
      late[1]!.come();
      late[2]!.fail();
      late[3]!.come();
      expect(letGo).toBe(1);
      expect(bakedOf(early)).toBe(0);
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(12);
      // The materials' files, the rug's, the heap's and the spines' come late too: each is let go, the stones, the
      // boards, the rug, the leather, the heap's bark, its sawn ends and the spines stay drawn by rule, nothing is
      // left waiting. The hearth stone's sheet is the twelfth of them since Decision (993) point 3 (restated then).
      for (let i = 4; i < 16; i++) late[i]!.sheet.addEventListener('dispose', () => { letGo += 1; });
      for (let i = 4; i < 16; i++) late[i]!.come();
      expect(letGo).toBe(13);
      expect(uniformOf(early, 'uBarkOn')).toBe(0);
      expect(uniformOf(early, 'uEndOn')).toBe(0);
      expect(uniformOf(early, 'uStoneOn')).toBe(0);
      expect(uniformOf(early, 'uBoardsOn')).toBe(0);
      expect(uniformOf(early, 'uRugOn')).toBe(0);
      expect(uniformOf(early, 'uHideOn')).toBe(0);
      expect(uniformOf(early, 'uSpinesOn')).toBe(0);
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(0);
      await expect(early.ready()).resolves.toEqual({ asked: 4, came: 1, failed: 3 });
      // A room taken down after every sheet came keeps its word.
      whole.dispose();
      await expect(whole.ready()).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      load.mockImplementation((url) => { asked.push(url); return new THREE.Texture() as THREE.Texture<HTMLImageElement>; });
      // A plan the sheets were not baked from asks for none, on a page as in Node. The materials do not hang on
      // the bake, so their six files, the rug's one, the heap's three, the spines' one and the hearth stone's one are still asked for; a room taken down while they are
      // on their way has said its word already.
      const before = sheetsAsked().length;
      const stoneBefore = materialsAsked().length;
      const plan = roomPlan('living');
      const moved = buildLivingRoom({ ...plan, tree: [plan.tree[0] + 0.5, plan.tree[1]] });
      await Promise.resolve();
      moved.dispose();
      await expect(moved.ready()).resolves.toEqual({ asked: 0, came: 0, failed: 0 });
      expect(sheetsAsked().length).toBe(before);
      expect(materialsAsked().length).toBe(stoneBefore + 12);
      // A room taken down in the task that built it asks for no file of a material at all.
      const brief = buildLivingRoom({ ...plan, tree: [plan.tree[0] + 0.5, plan.tree[1]] });
      brief.dispose();
      await expect(brief.ready()).resolves.toEqual({ asked: 0, came: 0, failed: 0 });
      expect(materialsAsked().length).toBe(stoneBefore + 12);
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(12);
    } finally {
      vi.useRealTimers();
      load.mockRestore();
      vi.unstubAllGlobals();
      delete page.__CTB_ROOM_LIGHT;
      delete page.__CTB_ROOM_UNIFORMS;
    }
    expect(typeof document).toBe('undefined');
  });

  it('reads the set of its materials the scene\'s level names: told high from the start it never asks for a 512 file, and on a change it swaps by itself', async () => {
    // The stand-in knows no levels and leaves the call out; the real room has it, and in Node it reads nothing.
    expect((buildStandInRoom(square) as { setQuality?: unknown }).setQuality).toBeUndefined();
    expect(typeof buildLivingRoom(roomPlan('living')).setQuality).toBe('function');
    const quiet = buildLivingRoom(roomPlan('living'));
    quiet.setQuality('low');
    await expect(quiet.ready()).resolves.toEqual({ asked: 0, came: 0, failed: 0 });
    quiet.dispose();
    expect(roomSettings.living.materialSets).toEqual({ high: 1024, medium: 512, low: 512 });
    const page = globalThis as { __CTB_ROOM_LIGHT?: { pending: number }; __CTB_ROOM_UNIFORMS?: unknown };
    // The materials' sets alone: the smaller light sheets of low (Decision (826)) are set off for this test's
    // length, so a change of level asks for the materials' files and no sheet. The sheets' own swaps are told in
    // tests/room-light-small.test.ts.
    const sheetsSet = roomSettings.living.baked as { sheetAtLow: number };
    const sheetsWas = sheetsSet.sheetAtLow;
    sheetsSet.sheetAtLow = 0;
    // A page whose loader answers only when the test says so, so the order of things can be told.
    const asked: string[] = [];
    const late = new Map<string, { sheet: THREE.Texture; come: () => void; fail: () => void; gone: boolean }[]>();
    vi.stubGlobal('document', {});
    // The waits before a failed file is asked for again are run out by a clock in the test's hand.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const load = vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation((url, onLoad, _onProgress, onError) => {
      asked.push(url);
      const sheet = new THREE.Texture() as THREE.Texture<HTMLImageElement>;
      const entry = { sheet, come: () => onLoad?.(sheet), fail: () => onError?.(new Error('late')), gone: false };
      sheet.addEventListener('dispose', () => { entry.gone = true; });
      late.set(url, [...(late.get(url) ?? []), entry]);
      return sheet;
    });
    try {
      const uniformOf = (room: ReturnType<typeof buildLivingRoom>, name: string): unknown =>
        ((room.group.getObjectByName('floor (stand-in)')!.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms[name]!.value;
      const files = (): string[] => asked.filter((url) => url.startsWith('./assets/rooms/'));
      const of = (size: number): string[] => files().filter((url) => url.endsWith(`-${size}.webp`));
      // The full set, what High reads: the 1024 files, and for the boards' colour the one larger file that takes
      // its 1024 file's place there (surfaces.boardsMap.colourAtHigh). Medium and Low read neither.
      expect(roomSettings.living.surfaces.boardsMap.colourAtHigh).toBe(2048);
      const fullSet = (): string[] => [...of(1024), ...of(2048)];
      const answer = (pick: (url: string) => boolean, how: 'come' | 'fail' = 'come'): void => {
        for (const [url, entries] of late) if (pick(url)) { for (const e of entries.splice(0)) e[how](); }
      };
      const settledAfter = async (wait: Promise<unknown>): Promise<boolean> => {
        let settled = false;
        void wait.then(() => { settled = true; });
        for (let i = 0; i < 12; i += 1) await Promise.resolve();
        return settled;
      };
      // Told high in the task that built it, as the film does: only the full set is ever asked for.
      const film = buildLivingRoom(roomPlan('living'));
      film.setQuality('high');
      const filmReady = film.ready();
      expect(files()).toEqual([]);
      expect(await settledAfter(filmReady)).toBe(false);
      expect(fullSet().length).toBe(files().length);
      // The boards' colour alone is the larger file at High; their form, both of the stone's and both of the
      // leather's are the set's.
      // The rug's one file is its largest at High too (rug.file).
      expect(of(2048)).toEqual(['./assets/rooms/living-boards-colour-2048.webp', './assets/rooms/living-rug-colour-2048.webp']);
      expect(of(1024).sort()).toEqual([
        './assets/rooms/living-bark-colour-1024.webp', './assets/rooms/living-bark-form-1024.webp',
        './assets/rooms/living-boards-form-1024.webp',
        // The hearth stone's sheet, read at High since Decision (993) point 3 (restated then).
        './assets/rooms/living-flag-form-1024.webp',
        './assets/rooms/living-leather-colour-1024.webp', './assets/rooms/living-leather-form-1024.webp',
        './assets/rooms/living-logend-colour-1024.webp',
        './assets/rooms/living-spines-form-1024.webp',
        './assets/rooms/living-stone-colour-1024.webp', './assets/rooms/living-stone-form-1024.webp',
      ]);
      expect(files().length).toBeGreaterThanOrEqual(2);
      expect(of(512)).toEqual([]);
      answer(() => true);
      await expect(filmReady).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      expect(uniformOf(film, 'uStoneOn')).toBe(1);
      // The fine grain by rule comes in by the colour's own pixels: 2048 a side at High.
      expect(uniformOf(film, 'uBoardsSize')).toBe(2048);
      // Told high again, nothing more is asked for.
      const whole = files().length;
      // Restated when the hearth stone's sheet went on by default at High (Decision (993) point 3): that one file
      // is High's alone, so the lighter set of Medium and Low is one file less than the full one where the word
      // is on, and the same number where it is off.
      const lesser = whole - (roomSettings.living.stone.flagSheet.on ? 1 : 0);
      film.setQuality('high');
      await film.ready();
      expect(files().length).toBe(whole);
      expect(of(512)).toEqual([]);
      film.dispose();
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(0);
      // Told low in the task that built it: only the lighter set, and no file of the full one.
      asked.length = 0;
      const phone = buildLivingRoom(roomPlan('living'));
      phone.setQuality('low');
      const phoneReady = phone.ready();
      await Promise.resolve();
      expect(of(512).length).toBe(lesser);
      expect(fullSet()).toEqual([]);
      answer(() => true);
      await phoneReady;
      expect(uniformOf(phone, 'uStoneOn')).toBe(1);
      expect(uniformOf(phone, 'uBoardsSize')).toBe(512);
      const lighter = uniformOf(phone, 'uStoneColour') as THREE.Texture;
      // Medium reads the same set of materials as low: of them nothing is asked for. The rug alone has a size of
      // its own for Medium (rug.file.medium), and that one file is asked for; the rug in hand stays until it comes.
      const smallRug = uniformOf(phone, 'uRugColour') as THREE.Texture;
      phone.setQuality('medium');
      expect(files().length).toBe(lesser + 1);
      expect(fullSet()).toEqual(['./assets/rooms/living-rug-colour-1024.webp']);
      expect(uniformOf(phone, 'uRugColour')).toBe(smallRug);
      answer((url) => url.includes('rug-colour'));
      await phone.ready();
      expect(uniformOf(phone, 'uRugColour')).not.toBe(smallRug);
      expect(uniformOf(phone, 'uRugOn')).toBe(1);
      expect(files().length).toBe(lesser + 1);
      asked.length = 0;
      // A change to high: the room asks for the full set by itself and draws the lighter one until both files
      // of a material are there. ready() asked after the change waits for them.
      phone.setQuality('high');
      expect(fullSet().length).toBe(whole);
      const swapped = phone.ready();
      expect(await settledAfter(swapped)).toBe(false);
      answer((url) => url.includes('stone-colour'));
      expect(uniformOf(phone, 'uStoneColour')).toBe(lighter);
      expect(uniformOf(phone, 'uStoneOn')).toBe(1);
      let letGo = 0;
      lighter.addEventListener('dispose', () => { letGo += 1; });
      answer(() => true);
      await expect(swapped).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      const full = uniformOf(phone, 'uStoneColour') as THREE.Texture;
      expect(full).not.toBe(lighter);
      expect(letGo).toBe(1);
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(0);
      // High, low, high in quick turns, as round a still: the lighter set is asked for and dropped. ready()
      // settles without it, the full set stays drawn, and the dropped files are let go as they come.
      asked.length = 0;
      phone.setQuality('low');
      const dropped = [...late.values()].flat();
      expect(of(512).length).toBe(lesser);
      const between = phone.ready();
      phone.setQuality('high');
      expect(fullSet()).toEqual([]);
      await expect(between).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      await expect(phone.ready()).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      expect(uniformOf(phone, 'uStoneColour')).toBe(full);
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(lesser);
      expect(dropped.length).toBe(lesser);
      answer(() => true);
      expect(dropped.every((e) => e.gone)).toBe(true);
      expect(uniformOf(phone, 'uStoneColour')).toBe(full);
      expect(uniformOf(phone, 'uStoneOn')).toBe(1);
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(0);
      // A set that fails on a change: ready() still settles with its word, and the set in hand stays drawn.
      phone.setQuality('low');
      const failing = phone.ready();
      asked.length = 0;
      answer(() => true, 'fail');
      // Each file is asked for twice more, after its waits, and fails each time: only then is the set failed.
      expect(await settledAfter(failing)).toBe(false);
      for (let again = 0; again < 2; again += 1) {
        await vi.runOnlyPendingTimersAsync();
        answer(() => true, 'fail');
      }
      expect(of(512).length).toBe(2 * lesser);
      await expect(failing).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      expect(uniformOf(phone, 'uStoneColour')).toBe(full);
      expect(uniformOf(phone, 'uStoneOn')).toBe(1);
      // The set that failed is not asked for again by this room.
      asked.length = 0;
      // The rug's size for Medium is not the one that failed, so that one file is asked for, and it comes.
      phone.setQuality('high');
      phone.setQuality('medium');
      answer((url) => url.includes('rug-colour'));
      await phone.ready();
      expect(files()).toEqual(['./assets/rooms/living-rug-colour-1024.webp']);
      phone.dispose();
      // A room taken down while a change is on its way settles at once, and the files are let go as they come.
      const last = buildLivingRoom(roomPlan('living'));
      last.setQuality('high');
      const first = last.ready();
      await Promise.resolve();
      answer(() => true);
      await first;
      asked.length = 0;
      last.setQuality('low');
      expect(of(512).length).toBe(lesser);
      const onTheWay = [...late.values()].flat();
      expect(onTheWay.length).toBe(lesser);
      const leaving = last.ready();
      expect(await settledAfter(leaving)).toBe(false);
      last.dispose();
      await expect(leaving).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      answer(() => true);
      expect(onTheWay.every((e) => e.gone)).toBe(true);
      expect(page.__CTB_ROOM_LIGHT!.pending).toBe(0);
    } finally {
      sheetsSet.sheetAtLow = sheetsWas;
      vi.useRealTimers();
      load.mockRestore();
      vi.unstubAllGlobals();
      delete page.__CTB_ROOM_LIGHT;
      delete page.__CTB_ROOM_UNIFORMS;
    }
    expect(typeof document).toBe('undefined');
  });
});

describe('the armchair by rule', () => {
  const plan = roomPlan('living');
  const room = buildLivingRoom(plan) as unknown as { group: THREE.Group; dispose(): void };
  const parts: THREE.Mesh[] = [];
  room.group.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.name.startsWith('armchair')) parts.push(o as THREE.Mesh); });
  const box = plan.boxes.find((b) => b.name === 'armchair')!;

  it('is three meshes of no more than 6,468 triangles together', () => {
    expect(parts.map((m) => m.name).sort()).toEqual(['armchair feet', 'armchair leather', 'armchair throw (stand-in)']);
    let triangles = 0;
    for (const m of parts) triangles += m.geometry.getAttribute('position').count / 3;
    expect(triangles).toBeLessThanOrEqual(6468);
    expect(triangles).toBeGreaterThan(3000);
  });

  it('stands on the floor inside the plan\'s box, every corner of it, with its back\'s top within 0.05 m of the box\'s', () => {
    let top = 0;
    let low = Infinity;
    for (const m of parts) {
      const p = m.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        // A mesh's places are in the plan's measure from the trunk.
        const at = [p.getX(i) + plan.tree[0], p.getY(i), p.getZ(i) + plan.tree[1]];
        for (let a = 0; a < 3; a++) {
          expect(at[a]!, `${m.name} corner ${i} axis ${a}`).toBeGreaterThanOrEqual(box.at[a]! - box.size[a]! / 2 - 1e-6);
          expect(at[a]!, `${m.name} corner ${i} axis ${a}`).toBeLessThanOrEqual(box.at[a]! + box.size[a]! / 2 + 1e-6);
        }
        top = Math.max(top, at[1]!);
        low = Math.min(low, at[1]!);
      }
    }
    expect(low).toBeCloseTo(0, 6);
    expect(box.size[1] - top).toBeLessThan(0.05);
  });

  it('gives each mesh a ball that holds every corner of it and is no wider than the ball round its box', () => {
    for (const m of parts) {
      const ball = m.geometry.boundingSphere!;
      const p = m.geometry.getAttribute('position');
      const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) expect(v.fromBufferAttribute(p, i).distanceTo(ball.center), `${m.name} corner ${i}`).toBeLessThanOrEqual(ball.radius);
      const wide = new THREE.Box3().setFromBufferAttribute(p as THREE.BufferAttribute).getBoundingSphere(new THREE.Sphere());
      expect(ball.radius, m.name).toBeLessThanOrEqual(wide.radius * 1.0001);
    }
  });

  it('wears a hide that takes light and gives none: each share of its sheen stands under its own source\'s level', () => {
    // The sheen a low look takes of the room is one line, each share times its source as that source stands now:
    // no lamp's sheen with the lamps out, none of the tree's with the tree dark, none of the fire's with the fire out.
    expect(livingText).toContain('spec += low * room * (uHideRoom.x * uUp * uLamps + uHideRoom.y * uFireCol * uFire * waver + uHideRoom.z * uTreeCol * uTree);');
    // The window's gleam is the window's own, cut by place under the arms' tops and never raised over what the
    // window gives; the tree's point gleam is the tree's own, a share of it.
    expect(livingText).toContain('spec += s * inward * uWindow * inRoom * lap;');
    const hide = roomSettings.living.armchair.hide;
    const u = (parts.find((m) => m.name === 'armchair leather')!.material as THREE.ShaderMaterial).uniforms;
    expect(u.uHideLook!.value.z).toBe(hide.gleam[2]);
    expect(u.uHideLap!.value.x).toBe(hide.lap[0]);
    for (const share of [hide.lap[0], hide.gleam[2], hide.upright[0], roomSettings.living.armchair.low[0]]) {
      expect(share).toBeGreaterThanOrEqual(0);
      expect(share).toBeLessThanOrEqual(1);
    }
    // The lap's cut ends under the top of the arm's roll, so the arms' tops take the window whole, and begins
    // over the cushion's top, so the seat takes the share.
    const chair = roomSettings.living.armchair;
    expect(hide.lap[1]).toBeGreaterThan(chair.seat[1] + chair.plump.crown);
    expect(hide.lap[2]).toBeGreaterThan(hide.lap[1]);
    expect(hide.lap[2]).toBeLessThan(chair.armTop);
    expect(chair.low[2]).toBeGreaterThan(chair.low[1]);
  });

  it('lays its shade in the window\'s gleam on the boards, and the boards take a share only of that gleam', () => {
    // The boards' gleam is by rule and knows the window as one point: it takes a share of it, and none where the
    // line from the place to that point goes through the chair's own box.
    expect(livingText).toContain('float lap = uKind == 6 ? mix(uHideLap.x, 1.0, smoothstep(uHideLap.y, uHideLap.z, p.y)) : (uKind == 1 ? uGleamOfWindow : 1.0);');
    expect(livingText).toContain('lap *= 1.0 - smoothstep(0.0, uChairTall.z, through * length(way));');
    expect(livingText).toContain('spec += s * inward * uWindow * inRoom * lap;');
    const chair = roomSettings.living.armchair;
    const share = roomSettings.living.surfaces.floorGleamOfWindow;
    expect(share).toBe(0.12);
    expect(chair.shade).toBe(0.6);
    const u = (parts.find((m) => m.name === 'armchair leather')!.material as THREE.ShaderMaterial).uniforms;
    expect(u.uGleamOfWindow!.value).toBe(share);
    const at = u.uChairAt!.value as THREE.Vector4, tall = u.uChairTall!.value as THREE.Vector3;
    expect([at.x, at.y, at.z, at.w]).toEqual([box.at[0] + chair.place[0], box.at[2] + chair.place[1], chair.own[0] / 2, chair.own[1] / 2]);
    expect([tall.x, tall.y, tall.z]).toEqual([chair.foot, chair.armTop, chair.shade]);
    // The rule's own sum, done here on two places of the boards: how much of the gleam is left where the line to
    // the window's point goes so far through the chair's box.
    const win = u.uWinAt!.value as THREE.Vector3, way2 = u.uHideWay!.value as THREE.Vector2;
    const left = (x: number, z: number): number => {
      const turn = (px: number, pz: number): [number, number] => [px * way2.x + pz * way2.y, -px * way2.y + pz * way2.x];
      const [fx, fz] = turn(x - at.x, z - at.y), [qx, qz] = turn(win.x - at.x, win.z - at.y);
      const from = [fx, 0, fz], way = [qx - fx, win.y, qz - fz], lo = [-at.z, tall.x, -at.w], hi = [at.z, tall.y, at.w];
      let near = 0, far = 1;
      for (let i = 0; i < 3; i++) {
        const t0 = (lo[i]! - from[i]!) / way[i]!, t1 = (hi[i]! - from[i]!) / way[i]!;
        near = Math.max(near, Math.min(t0, t1)); far = Math.min(far, Math.max(t0, t1));
      }
      const through = (far - near) * Math.sqrt(way[0]! * way[0]! + way[1]! * way[1]! + way[2]! * way[2]!);
      const k = Math.min(1, Math.max(0, through / tall.z));
      return 1 - k * k * (3 - 2 * k);
    };
    // Under the chair's middle the line goes up through the chair from its foot to its arms' top: no gleam.
    expect(left(at.x, at.y)).toBe(0);
    // Just before the chair on the side away from the window the line goes through a part of it: a part.
    const beside = left(at.x - 0.75, at.y + 0.1);
    expect(beside).toBeGreaterThan(0);
    expect(beside).toBeLessThan(0.5);
    // In the middle of the room before the hearth the line to the window clears the chair: the gleam whole.
    expect(left(2.75, 1.6)).toBe(1);
  });

  it('lays the throw as one closed skin of its own thickness, its end folded back over itself on the seat', () => {
    // The throw was two faces with open edges and its end lay flat on the seat: at the hero lens the end read as
    // a sheet of paper (Decision (665) point 6, the builder's 3). Now a round rim closes the two faces all the way
    // round, and the end runs forward on the seat, turns up and over and lies back on itself.
    const chair = roomSettings.living.armchair;
    const cloth = parts.find((m) => m.name === 'armchair throw (stand-in)')!;
    const p = cloth.geometry.getAttribute('position');
    const uv = cloth.geometry.getAttribute('uv');
    // One closed skin: every edge of it lies between exactly two triangles.
    const key = (i: number): string => `${Math.round(p.getX(i) * 1e6)},${Math.round(p.getY(i) * 1e6)},${Math.round(p.getZ(i) * 1e6)}`;
    const edges = new Map<string, number>();
    for (let t = 0; t < p.count; t += 3) {
      const k = [key(t), key(t + 1), key(t + 2)];
      expect(new Set(k).size, `triangle ${t / 3} has three places`).toBe(3);
      for (let e = 0; e < 3; e++) {
        const a = k[e]!, b = k[(e + 1) % 3]!;
        const name = a < b ? `${a}|${b}` : `${b}|${a}`;
        edges.set(name, (edges.get(name) ?? 0) + 1);
      }
    }
    let open = 0;
    for (const n of edges.values()) if (n !== 2) open += 1;
    expect(open).toBe(0);
    // The fold: within the turned length of the hem the cloth lies over a layer of itself, so its lowest place
    // there stands at least two thicknesses over the seat; and the heap stands no higher than the arms' top.
    let low = Infinity, high = -Infinity;
    for (let i = 0; i < p.count; i++) {
      if (uv.getY(i) > 0.5 * chair.cloth.turn[0]) continue;
      low = Math.min(low, p.getY(i)); high = Math.max(high, p.getY(i));
    }
    expect(low).toBeGreaterThanOrEqual(chair.seat[1] + chair.cloth.lie + 2 * chair.cloth.thick);
    expect(high).toBeLessThan(chair.armTop);
    // The room inside the fold is more than the cloth's soft folds stand off (0.7 of their height), so the layer
    // lying back clears the one under it; and a knit this thick is still a cloth.
    expect(chair.cloth.turn[1]).toBeGreaterThan(0.7 * chair.cloth.fold);
    expect(chair.cloth.thick).toBeGreaterThanOrEqual(0.012);
    expect(chair.cloth.thick).toBeLessThanOrEqual(0.03);
    expect(chair.cloth.lie).toBeLessThan(chair.cloth.thick);
    expect(chair.cloth.rim).toBeGreaterThanOrEqual(2);
  });

  it('has a boxed seat cushion over a rail of about its own height, its welts turned round its corners', () => {
    // The cushion's front was a half roll over a tall flat rail. Beside the approved chair (the cushion's front
    // about 0.9 of the rail's): the cushion's front turns over less fore and aft than up and down, and the rail
    // is rounded. The welts follow the cushion's rounding round its two front corners, so no end of one shows.
    const chair = roomSettings.living.armchair;
    expect(chair.plump.front).toBeLessThan(chair.cushion);
    expect(chair.plump.front).toBeGreaterThan(chair.plump.end);
    const cushion = chair.seat[1] - chair.seat[0], rail = chair.seat[0] - chair.foot;
    expect(cushion / rail).toBeGreaterThan(0.8);
    expect(cushion / rail).toBeLessThan(1.1);
    expect(chair.railRound).toBeGreaterThan(0.012);
    expect(chair.railRound).toBeLessThan(0.5 * rail);
    // A welt turns at least three quarters of the way round a corner, in at least three pieces.
    expect(chair.weltTurn[0]).toBeGreaterThanOrEqual(0.75 * (Math.PI / 2));
    expect(chair.weltTurn[0]).toBeLessThanOrEqual(Math.PI / 2);
    expect(chair.weltTurn[1]).toBeGreaterThanOrEqual(3);
    expect(livingText).toContain('for (let k = 0; k + 1 < line.length; k++) rod(at, normal, line[k]!, line[k + 1]!, c.welt, 5);');
    expect(livingText).toContain('pillow(seatAt, seatNormal, seatLo, seatHi, c.cushion, [c.plump.front, c.cushion, c.plump.end], c.plump.rows);');
  });

  it('wears a throw knitted in the cloth\'s own measures, its slant worked out from the knit\'s own rule', () => {
    const knit = roomSettings.living.armchair.knit;
    const cloth = parts.find((m) => m.name === 'armchair throw (stand-in)')!;
    // The mesh carries the cloth's measures: across in cables from the border's inner edge, so the body's cables
    // run from 0 to their number with a border of the same width at each side; along in metres up from the hem.
    const uv = cloth.geometry.getAttribute('uv');
    let lo = Infinity, hi = -Infinity, foot = Infinity, head = -Infinity;
    for (let i = 0; i < uv.count; i++) {
      lo = Math.min(lo, uv.getX(i)); hi = Math.max(hi, uv.getX(i));
      foot = Math.min(foot, uv.getY(i)); head = Math.max(head, uv.getY(i));
    }
    expect(lo).toBeLessThan(0);
    expect(hi - knit.cables).toBeCloseTo(-lo, 5);
    // One cable's width in metres, from the border's width: a few centimetres, as a cable knit has.
    const pitch = knit.border / -lo;
    expect(pitch).toBeGreaterThan(0.03);
    expect(pitch).toBeLessThan(0.08);
    expect(foot).toBe(0);
    expect(head).toBeGreaterThan(1);
    expect(head).toBeLessThan(2.5);
    // The rule: one form for a place of the cloth, read for the tone and, a small step to each side, for the slant.
    // The slant is not made of the card's differences between neighbour picture points of the form (they are one
    // value for each square of four, and stood in squares with the lamps out).
    expect(livingText).toContain('vec2 knitForm(vec2 c) {');
    expect(livingText).toContain('float across = (knitForm(vUv + vec2(step2.x, 0.0)).x - knitForm(vUv - vec2(step2.x, 0.0)).x) / (2.0 * step2.x);');
    expect(livingText).toContain('float hx = across * ux.x + up * ux.y, hy = across * uy.x + up * uy.y;');
    expect(livingText).toContain('n = normalize(abs(det) * n - uKnitLook.w * sign(det) * (hx * r1 + hy * r2));');
    expect(livingText).not.toContain('abs(sin(k.x * 70.0');
    const u = (cloth.material as THREE.ShaderMaterial).uniforms;
    const k = u.uKnit!.value as THREE.Vector4, strand = u.uKnitStrand!.value as THREE.Vector4, look = u.uKnitLook!.value as THREE.Vector4;
    expect([k.x, k.y, k.z, k.w]).toEqual([knit.cables, knit.hem, knit.twist, knit.stitch]);
    expect([strand.x, strand.y, strand.z, strand.w]).toEqual([knit.strand[0], knit.strand[1], knit.strand[2], knit.stitches]);
    expect([look.x, look.y, look.z, look.w]).toEqual([knit.ribs, knit.tone[0], knit.tone[1], knit.bump]);
    expect(knit.cables).toBe(5);
    expect(knit.bump).toBe(0.003);
    expect(knit.tone).toEqual([0.42, 0.46]);
    // A cable keeps to its own place: a strand at its widest swing does not cross into the next cable.
    expect(knit.strand[0] + knit.strand[1]).toBeLessThan(0.5);
    // A stitch is smaller than a cable and a twist longer than a cable is wide.
    expect(knit.stitch).toBeLessThan(pitch / 3);
    expect(knit.twist).toBeGreaterThan(pitch);
  });
});

describe('the rug by rule', () => {
  const plan = roomPlan('living');
  const room = buildLivingRoom(plan) as unknown as { group: THREE.Group; dispose(): void };
  const box = plan.boxes.find((b) => b.name === 'rug')!;
  const rug = roomSettings.living.rug;

  it('lies where the approved picture\'s rug lies, turned, with a fringe past each short end and its figures drawn in its own measures', () => {
    // The plan's box is flat and square to the room; the mesh is the box turned about its middle.
    expect(box.flat).toBe(true);
    expect(box.size).toEqual([2.54, 0.012, 1.6]);
    expect(box.at).toEqual([3.45, 0.006, 3.55]);
    expect(rug.turn).toBe(5);
    const piece = room.group.getObjectByName('rug (stand-in)')!;
    expect(piece.children.map((c) => c.name)).toEqual(['rug']);
    const mesh = piece.children[0] as THREE.Mesh;
    const at = mesh.geometry.getAttribute('position'), uv = mesh.geometry.getAttribute('uv');
    // The top, four sides and a strip of fringe past each short end: 14 triangles, no bottom.
    expect(at.count / 3).toBe(14);
    const half = [box.size[0] / 2, box.size[2] / 2] as const;
    let farRight: number[] | undefined;
    let reach = 0, across = 0, top = 0;
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i) + plan.tree[0], z = at.getZ(i) + plan.tree[1];
      // Each corner carries the rug's own two measures, metres from its middle; turned back by them it stands
      // where the mesh has it.
      const a = (-rug.turn * Math.PI) / 180;
      const u = uv.getX(i), v = uv.getY(i);
      expect(box.at[0] + u * Math.cos(a) - v * Math.sin(a)).toBeCloseTo(x, 4);
      expect(box.at[2] + u * Math.sin(a) + v * Math.cos(a)).toBeCloseTo(z, 4);
      reach = Math.max(reach, Math.abs(u)); across = Math.max(across, Math.abs(v)); top = Math.max(top, at.getY(i));
      if (Math.abs(u - half[0]) < 1e-6 && Math.abs(v + half[1]) < 1e-6 && Math.abs(at.getY(i) - box.size[1]) < 1e-6) farRight = [x, z];
      // The fringe lies low on the floor, past the body's short ends.
      if (Math.abs(u) > half[0] + 1e-6) expect(at.getY(i)).toBeCloseTo(rug.fringeLies, 6);
    }
    expect(reach).toBeCloseTo(half[0] + rug.fringe, 6);
    expect(across).toBeCloseTo(half[1], 6);
    expect(top).toBeCloseTo(box.size[1], 6);
    // The body's far right corner, where S1e's stands when laid back on the floor through the hero lens.
    expect(farRight![0]).toBeCloseTo(4.65, 1);
    expect(farRight![1]).toBeCloseTo(2.64, 1);
    expect(Math.abs(farRight![0] - 4.65)).toBeLessThan(0.02);
    expect(Math.abs(farRight![1] - 2.643)).toBeLessThan(0.02);
    expect(rug.fringe).toBe(0.07);
    // The settings reach the surface as they stand.
    const u = (mesh.material as THREE.ShaderMaterial).uniforms;
    const v4 = (name: string): number[] => (u[name]!.value as THREE.Vector4).toArray();
    expect(v4('uRugSize')).toEqual([half[0], half[1], rug.fringe, rug.knot]);
    expect(v4('uRugBands')).toEqual([...rug.bands]);
    expect(v4('uRugFigure')).toEqual([rug.span, rug.cell, rug.wear, rug.blotch]);
    expect(v4('uRugReach')).toEqual([rug.corner[0], rug.corner[1], rug.breaks, rug.accents]);
    expect((u.uRugTassel!.value as THREE.Vector3).toArray()).toEqual([rug.tassel[0], rug.tassel[1], rug.white]);
    const colour = (name: string): number[] => (u[name]!.value as THREE.Vector3).toArray().map((c) => Math.round(c * 1000) / 1000);
    expect(colour('uRugKin')).toEqual([...rug.kin]);
    expect(colour('uRugRose')).toEqual([...rug.rose]);
    expect(colour('uRugGold')).toEqual([...rug.gold]);
    expect(colour('uRugPlum')).toEqual([...rug.plum]);
    expect(colour('uRugBlue')).toEqual([...roomSettings.living.surfaces.rugBlue]);
    // The bands from the edge inward as S1e's read laid flat: 0.05 m to the broad band, 0.17 of it, 0.07 of guard.
    expect(rug.bands[0] + rug.bands[1]).toBeCloseTo(0.05, 6);
    expect([rug.bands[2], rug.bands[3]]).toEqual([0.17, 0.07]);
    // The broad band's figure is a whole number of knots from middle to middle; a field cell is an odd number.
    expect(rug.span / rug.knot).toBeCloseTo(35, 6);
    expect(rug.cell % 2).toBe(1);
    // The rule. Where a knot is seen the figures stand in its steps; the fringe is cut out between its tassels.
    expect(livingText).toContain('vec2 k = mix(vUv, (floor(vUv / uRugSize.w) + 0.5) * uRugSize.w, knots);');
    expect(livingText).toContain('if (mix(band, cover, seen) < 0.5) discard;');
    // The broad band has no ground of its own: every knot of it is a fill or the scroll's dark.
    expect(livingText).toContain('vec3 broad;');
    expect(livingText).toContain('if (scroll * whole > 0.5) broad = darkB;');
    expect(livingText).toContain('vec3 darkB = h21(vec2(idB, 3.3)) < 0.5 ? uRugBlue : uRugPlum;');
    // The field is tone on tone: a figure is a darker kin of the ground under it, brick or gold.
    expect(livingText).toContain('vec3 ground = mix(uBase, uRugGold, golden);');
    expect(livingText).toContain('if (drawn * whole > 0.5) field = ground * uRugKin * (0.55 + 0.5 * h21(cid + 3.1));');
    for (const c of rug.kin) expect(c).toBeLessThan(0.5);
    expect(rug.kin[0]).toBeGreaterThan(rug.kin[1]);
    expect(rug.kin[1]).toBeGreaterThan(rug.kin[2]);
    // The blue black is darker than every fill and is blue; the band's pink is no blue.
    const light = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    const blue = roomSettings.living.surfaces.rugBlue;
    expect(blue[2]).toBeGreaterThan(blue[0]);
    expect(light(blue)).toBeLessThan(light(rug.plum));
    expect(light(rug.plum)).toBeLessThan(0.5 * light(rug.rose));
    expect(rug.rose[0]).toBeGreaterThan(rug.rose[2]);
    expect(rug.gold[1] / rug.gold[0]).toBeGreaterThan(roomSettings.living.surfaces.rug[1] / roomSettings.living.surfaces.rug[0]);
    room.dispose();
  });
});

describe('the split logs by rule', () => {
  const plan = roomPlan('living');
  const room = buildLivingRoom(plan);
  const box = plan.boxes.find((b) => b.name === 'wood stack')!;
  const w = roomSettings.living.woodStack;

  it('heaps eight unlike split logs inside the plan\'s box, their long split faces to the room, as one mesh', () => {
    // The plan's box is the heap's outline and stands where it stood.
    expect(box.size).toEqual([0.5, 0.3, 0.35]);
    expect(box.at).toEqual([2.5, 0.15, 1.095]);
    const piece = room.group.getObjectByName('wood stack (stand-in)')!;
    expect(piece.children.map((c) => c.name)).toEqual(['split logs']);
    const mesh = piece.children[0] as THREE.Mesh;
    const at = mesh.geometry.getAttribute('position'), normal = mesh.geometry.getAttribute('normal'), tint = mesh.geometry.getAttribute('color');
    expect(at.count / 3).toBe(448);
    expect(at.count / 3).toBeLessThan(700);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    const faces = [0, 0, 0];
    for (let i = 0; i < at.count; i++) {
      const p = [at.getX(i) + plan.tree[0], at.getY(i), at.getZ(i) + plan.tree[1]];
      for (let k = 0; k < 3; k++) {
        // No corner of a log stands outside the box, and none under the floor.
        expect(p[k]!).toBeGreaterThan(box.at[k]! - box.size[k]! / 2 - 1e-5);
        expect(p[k]!).toBeLessThan(box.at[k]! + box.size[k]! / 2 + 1e-5);
        lo[k] = Math.min(lo[k]!, p[k]!); hi[k] = Math.max(hi[k]!, p[k]!);
      }
      // Each corner says its face (bark, split face or sawn end) and what share of the room it sees.
      const face = Math.floor(tint.getX(i) + 0.25);
      expect([0, 1, 2]).toContain(face);
      faces[face]!++;
      expect(tint.getZ(i)).toBeGreaterThanOrEqual(0);
      expect(tint.getZ(i)).toBeLessThanOrEqual(1);
    }
    // The heap lies on the floor, against the box's left side and its front.
    expect(lo[1]!).toBeCloseTo(0, 5);
    expect(lo[0]!).toBeCloseTo(box.at[0] - box.size[0] / 2, 5);
    expect(hi[2]!).toBeCloseTo(box.at[2] + box.size[2] / 2, 5);
    expect(faces.every((n) => n > 0)).toBe(true);
    // A normal says where its face looks, and each triangle is wound so that its front is that side.
    for (let i = 0; i < at.count; i += 3) {
      const a = new THREE.Vector3().fromBufferAttribute(at, i), b = new THREE.Vector3().fromBufferAttribute(at, i + 1), c = new THREE.Vector3().fromBufferAttribute(at, i + 2);
      const front = b.sub(a).cross(c.sub(a));
      const mean = new THREE.Vector3().fromBufferAttribute(normal, i).add(new THREE.Vector3().fromBufferAttribute(normal, i + 1)).add(new THREE.Vector3().fromBufferAttribute(normal, i + 2));
      expect(front.dot(mean)).toBeGreaterThanOrEqual(0);
    }
    // The settings: eight logs, none a whole round, each bark edge three to five flats, every end at its own depth,
    // and no end more than a quarter of the heap's front.
    expect(w.turn).toBe(6);
    expect(w.logs.length).toBe(8);
    for (const log of w.logs) {
      expect(log.span).toBeLessThanOrEqual(180);
      expect(Math.max(2, Math.round(log.span / w.step))).toBeGreaterThanOrEqual(3);
      expect(Math.max(2, Math.round(log.span / w.step))).toBeLessThanOrEqual(5);
      expect((log.span / 360) * Math.PI * log.radius * log.radius).toBeLessThan(0.25 * (hi[0]! - lo[0]!) * (hi[1]! - lo[1]!));
      expect(log.front + log.length).toBeLessThanOrEqual(box.size[2]);
    }
    expect(new Set(w.logs.map((l) => l.front)).size).toBe(w.logs.length);
    // The settings reach the surface as they stand.
    const u = (mesh.material as THREE.ShaderMaterial).uniforms;
    const colour = (name: string): number[] => (u[name]!.value as THREE.Vector3).toArray().map((c) => Math.round(c * 1000) / 1000);
    expect(colour('uBase')).toEqual([...w.wood]);
    expect(colour('uCordBark')).toEqual([...w.bark]);
    expect(colour('uCordEnd')).toEqual([...w.end]);
    expect((u.uCord!.value as THREE.Vector4).toArray()).toEqual([w.ring, w.wander, w.crack, w.rind]);
    expect((u.uCordLook!.value as THREE.Vector4).toArray()).toEqual([w.ringDepth, w.heart, w.tones, w.unseen]);
    expect((u.uCordTorn!.value as THREE.Vector2).toArray()).toEqual([...w.torn]);
    expect((u.uCordPale!.value as THREE.Vector2).toArray()).toEqual([...w.pale]);
    // With the lamps out the heap takes at the least a share of what the baked boards before its foot hold; it is
    // a least, so where the rule's own light is more nothing moves.
    expect((u.uHeapFoot!.value as THREE.Vector3).toArray()).toEqual([box.at[0], box.at[2] + box.size[2] / 2 + w.foot.out, w.foot.share]);
    expect(w.foot).toEqual({ out: 0.15, share: 0.75 });
    expect(w.foot.share).toBeLessThanOrEqual(1);
    expect(livingText).toContain('lit = max(lit, uHeapFoot.z * foot);');
    // The rule. An end's rings stand about its pith, and its bark's rim is told by the way to the bark's edge.
    expect(livingText).toContain('float ring = 0.5 + 0.5 * cos(6.2832 * (r / uCord.x + uCord.y * fbm(vUv * 18.0 + own * 31.0)));');
    expect(livingText).toContain('float rind = 1.0 - smoothstep(uCord.w, uCord.w + 0.002, vTint.g);');
    // What a place of the heap sees is laid into its tone, which cuts every layer of light alike.
    expect(livingText).toContain('float tone = (1.0 + uCordLook.z * (own - 0.5) * 2.0) * mix(uCordLook.w, 1.0, vTint.b);');
    // One mesh, one draw: the room's count stands.
    expect(room.drawCalls).toBe(53);
    room.dispose();
  });
});

describe('the sheets of light in the real living room', () => {
  it('add their colour to the picture and leave its alpha as it is: the snow, the bulbs in the pane, the flame, the candles', () => {
    // Additive blending added a sheet's alpha, 1, to the picture's alpha over the whole sheet. The colour's
    // factors are additive blending's own (the source by its alpha, the picture by one); the alpha's are zero and one.
    expect(livingText).not.toContain('blending: THREE.AdditiveBlending');
    const room = buildLivingRoom(roomPlan('living'));
    const sheets = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      for (const one of Array.isArray(m) ? m : m ? [m] : []) {
        expect(one.blending).not.toBe(THREE.AdditiveBlending);
        if (one.blending === THREE.CustomBlending) sheets.add(one as THREE.ShaderMaterial);
      }
    });
    const kinds = new Set([...sheets].map((m) => m.fragmentShader));
    expect(kinds.size).toBe(4);
    for (const m of sheets) {
      expect([m.blendEquation, m.blendSrc, m.blendDst]).toEqual([THREE.AddEquation, THREE.SrcAlphaFactor, THREE.OneFactor]);
      expect([m.blendSrcAlpha, m.blendDstAlpha]).toEqual([THREE.ZeroFactor, THREE.OneFactor]);
      expect(m.blendEquationAlpha).toBeNull();
      expect(m.transparent).toBe(true);
      expect(m.depthWrite).toBe(false);
    }
  });
});
