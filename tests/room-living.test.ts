import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { inPlan, inWorld, roomPlan, wallPieces, type RoomPlan } from '../src/world/rooms/plan';
import { buildStandInRoom } from '../src/world/rooms/standin';
import { adaptOf, buildLivingRoom, LEVEL_LAMPS_OUT } from '../src/world/rooms/living';
import { STANDIN_SET_COLOURS } from '../src/world/lights/standin';
import { realRoomOn, roomFromAddress, roomSettings, setRoomLook } from '../src/world/rooms/roomSettings';
import livingText from '../src/world/rooms/living.ts?raw';
import settingsText from '../src/world/rooms/roomSettings.ts?raw';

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
    expect(room.triangles).toBeLessThan(config.levels.low.maxTriangles / 10);
    expect(room.drawCalls).toBeLessThan(config.levels.low.maxDrawCalls * 0.5);
    room.dispose();
  });

  it('switches the fire and the snowfall, and dims the lamps; the fire burns as low with the lamps out as the settings say', () => {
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
    expect(room.layers().fire).toBe(1);
    room.setLevel(LEVEL_LAMPS_OUT);
    // The lamps out leave the window and the tree's glow alone; the fire falls to its low share (1 leaves it as it is).
    expect(room.layers()).toEqual({ lamps: 0, fire: low, window: 1, tree: 1 });
    room.setLamps(0.5);
    expect(room.layers().fire).toBeCloseTo(low + (1 - low) * room.layers().lamps, 12);
    room.setLevel(1);
    expect(room.layers().lamps).toBe(1);
    expect(room.layers().fire).toBe(1);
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
    room.setTreeGlow(0.6, cool);
    for (const [i, value] of [0.6763015372, 0.6762735011, 0.7555104824].entries()) expect(drawn()[i]).toBeCloseTo(value, 9);
    room.setTreeGlow(0.6, new THREE.Color(0, 0, 1));
    expect(drawn()[0]).toBe(0);
    expect(drawn()[1]).toBe(0);
    expect(drawn()[2]).toBeCloseTo(0.7555104824, 9);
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

describe('the room weighs its baked layers by the tree\'s glow', () => {
  const uniformsOf = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial['uniforms'] =>
    ((room.group.getObjectByName('floor (stand-in)')!.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
  const colour = new THREE.Color(1, 0.7, 0.4);

  it('holds the three approved states: the tree lit with the lamps on, the tree lit with the lamps out, the tree dark', () => {
    const baked = roomSettings.living.baked;
    // The weights with the tree lit are those the lit and the lights out pictures were tuned at.
    expect(baked.gain).toEqual({ fire: 1.1, tree: 1.6, lamps: 0.12, window: 1.2 });
    // The weights with the tree dark, and the lamps' light off the ceiling and the walls that comes with them.
    expect(baked.gainDark).toEqual({ fire: 1.1, lamps: 0.22, window: 1.2 });
    expect(baked.fillDark).toEqual({ down: 1.1, front: 0.15, frontAt: 3.2, upright: 0.5, up: 0, tint: [1, 0.76, 0.66] });
    const room = buildLivingRoom(roomPlan('living'));
    const u = uniformsOf(room);
    // The tree's own layer keeps one gain.
    expect((u.uSheetGainDark!.value as THREE.Vector4).y).toBe((u.uSheetGain!.value as THREE.Vector4).y);
    // Lit, lamps on: the whole strand at rest, and above it where a shot lifts the bulbs.
    room.setLamps(1);
    room.setTreeGlow(1, colour);
    expect(u.uAdapt!.value).toBe(1);
    room.setTreeGlow(1.4, colour);
    expect(u.uAdapt!.value).toBe(1);
    // Lit, lamps out: the lamps go to nothing and the weights stay those of the lit tree.
    room.setLamps(0);
    room.setTreeGlow(1, colour);
    expect(u.uAdapt!.value).toBe(1);
    expect(u.uLamps!.value).toBe(0);
    // Bare: no strand, or none of it drawn.
    room.setLamps(1);
    room.setTreeGlow(0, colour);
    expect(u.uAdapt!.value).toBe(0);
    expect(u.uLamps!.value).toBe(1);
  });

  it('runs on the same curve as the tree\'s own light between the two ends, so no place dips on the way', () => {
    const room = buildLivingRoom(roomPlan('living'));
    const u = uniformsOf(room);
    for (let i = 0; i <= 100; i++) {
      const strength = i / 100;
      room.setTreeGlow(strength, colour);
      // The tree's light on the room and the weights of the other layers: one number, one curve.
      expect(u.uAdapt!.value).toBe(u.uTree!.value);
      expect(u.uAdapt!.value).toBe(strength);
    }
    // The room's drawing knows the glow by these two names and no third.
    const names = [...new Set([...livingText.matchAll(/uniform [a-z0-9]+ ([^;]+);/g)].flatMap((m) => m[1]!.split(',').map((n) => n.trim())))];
    expect(names).toContain('uTree');
    expect(names).toContain('uAdapt');
    expect(names.filter((n) => /glow|adapt/i.test(n))).toEqual(['uAdapt']);
  });

  it('moves one way between them as the glow grows, and never turns back', () => {
    expect(adaptOf(0)).toBe(0);
    expect(adaptOf(1)).toBe(1);
    expect(adaptOf(-0.5)).toBe(0);
    expect(adaptOf(3)).toBe(1);
    const room = buildLivingRoom(roomPlan('living'));
    const u = uniformsOf(room);
    const { gain, gainDark } = roomSettings.living.baked;
    let last = -1;
    let lastLamps = gainDark.lamps + 1;
    for (let i = 0; i <= 240; i++) {
      const strength = (i / 240) * 1.2;
      room.setTreeGlow(strength, colour);
      const adapt = u.uAdapt!.value as number;
      expect(adapt).toBe(adaptOf(strength));
      expect(adapt).toBeGreaterThanOrEqual(last);
      // The lamps' weight as the room draws it: from the dark tree's down to the lit tree's, never back up.
      const lamps = gainDark.lamps + (gain.lamps - gainDark.lamps) * adapt;
      expect(lamps).toBeLessThanOrEqual(lastLamps);
      expect(lamps).toBeGreaterThanOrEqual(gain.lamps);
      last = adapt;
      lastLamps = lamps;
    }
    expect(last).toBe(1);
    // The room draws these weights and no others: one mix of the two sets by the one value.
    expect(livingText).toContain('vec4 gain = mix(uSheetGainDark, uSheetGain, uAdapt);');
    expect(livingText).not.toMatch(/uSheetGain\.[xyzw]/);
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

  it('says when it is ready: at once for the stand-in and for the real room where nothing loads', async () => {
    await expect(buildStandInRoom(square).ready()).resolves.toBeUndefined();
    await expect(buildLivingRoom(roomPlan('living')).ready()).resolves.toBeUndefined();
  });
});
