import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LAMP_LEVELS } from '../src/app/design';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { roomLevel } from '../src/scenes/blockout';
import { roomPlan } from '../src/world/rooms/plan';
import { buildTree } from '../src/world/tree/build';
import { buildFraserTwigs, type NeedleLight } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';
import { barkFor } from '../src/world/tree/limbs';
import { fireLamp } from '../src/world/tree/roomLight';

const F = lookSettings.fraser;
const LIVING = lookSettings.roomLight.living;
const STUDY = lookSettings.roomLight.study;
const LEAST = F.fireLeast;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights'] as const) setLook(word, false);
});

const rgb = (v: THREE.Vector3): number[] => v.toArray();
const rig = (light: NeedleLight): number[][] => light.lights.map((l) => [...l.colour]);
const times = (c: readonly number[], by: number): number[] => c.map((x) => x * by);

describe("the room's fire on the fir by name: setRoomLight({ lamps, fire }), row 106", () => {
  it('has the fire as the first lamp of the living room, and its least level is just under what the scene hands the fir at Evening lamps with the fire lit', () => {
    expect(LIVING.lights[0]!.name).toBe('fire');
    const atEvening = roomLevel(LAMP_LEVELS.Evening!) * 0.9 + 0.04 + roomPlan('living').treeLift[0];
    // Just under it and never over: at Evening the fire's lamp is not raised, so the picture there is the earlier one.
    expect(LEAST).toBeLessThanOrEqual(atEvening);
    expect(atEvening - LEAST).toBeLessThan(0.001);
  });

  it('told a level only, hands every lamp its colour as it stood to the last bit, at any level: the earlier picture', () => {
    const colours = LIVING.lights.map((l) => new THREE.Vector3(...l.colour));
    const lamp = fireLamp(LIVING, colours);
    for (const level of [1, 0.94, LEAST, 0.208, 0.148, 0]) {
      lamp.setLevel(level);
      expect(lamp.up()).toBe(1);
      expect(colours.map(rgb)).toEqual(rig(LIVING));
    }
  });

  it("once told, a fire at 0 puts the fire's own lamp out at every level and whatever the lamps, and every other lamp is as it stood", () => {
    const colours = LIVING.lights.map((l) => new THREE.Vector3(...l.colour));
    const lamp = fireLamp(LIVING, colours);
    for (const [lamps, level] of [[1, 0.94], [0.62, 0.598], [0, 0.148], [0, 0]] as const) {
      lamp.setLevel(level);
      lamp.setRoomLight({ lamps, fire: 0 });
      expect(lamp.up()).toBe(0);
      expect(rgb(colours[0]!)).toEqual([0, 0, 0]);
      expect(colours.slice(1).map(rgb)).toEqual(rig(LIVING).slice(1));
    }
    // The order of the two calls does not matter.
    lamp.setLevel(0.5);
    expect(rgb(colours[0]!)).toEqual([0, 0, 0]);
  });

  it('the three cases side by side: never told, told the fire is out, told the fire burns', () => {
    const made = (): { lamp: ReturnType<typeof fireLamp>; colours: THREE.Vector3[] } => {
      const colours = LIVING.lights.map((l) => new THREE.Vector3(...l.colour));
      return { lamp: fireLamp(LIVING, colours), colours };
    };
    for (const level of [1, 0.598, 0.208]) {
      // Never told: the lamp is as the level says, the colour as it stood to the last bit.
      const never = made();
      never.lamp.setLevel(level);
      expect(never.lamp.up()).toBe(1);
      expect(never.colours.map(rgb)).toEqual(rig(LIVING));
      // Told the fire is out: its colour times 0.
      const out = made();
      out.lamp.setLevel(level);
      out.lamp.setRoomLight({ lamps: 0.62, fire: 0 });
      expect(out.lamp.up()).toBe(0);
      expect(rgb(out.colours[0]!)).toEqual([0, 0, 0]);
      // Told the fire burns: as built, the level or the least level, whichever is more.
      const on = made();
      on.lamp.setLevel(level);
      on.lamp.setRoomLight({ lamps: 0.62, fire: 1 });
      expect(on.lamp.up()).toBe(Math.max(1, LEAST / level));
      expect(rgb(on.colours[0]!)).toEqual(times(LIVING.lights[0]!.colour, Math.max(1, LEAST / level)));
      for (const each of [never, out, on]) expect(each.colours.slice(1).map(rgb)).toEqual(rig(LIVING).slice(1));
    }
    // Switched off and on again, the lamp comes back as it was.
    const again = made();
    again.lamp.setLevel(0.8);
    again.lamp.setRoomLight({ lamps: 1, fire: 0 });
    again.lamp.setRoomLight({ lamps: 1, fire: 1 });
    expect(again.colours.map(rgb)).toEqual(rig(LIVING));
  });

  it("with the fire lit keeps the fire's own lamp at its least level under low lamps, and every other lamp as it stood", () => {
    const colours = LIVING.lights.map((l) => new THREE.Vector3(...l.colour));
    const lamp = fireLamp(LIVING, colours);
    lamp.setRoomLight({ lamps: 0, fire: 1 });
    // The lamps out: the scene's level for the fir with the fire lit is 0.208. The fire's lamp times that level is its colour times the least level.
    lamp.setLevel(0.208);
    expect(lamp.up()).toBeCloseTo(LEAST / 0.208, 12);
    rgb(colours[0]!).forEach((c, i) => expect(c * 0.208).toBeCloseTo(LIVING.lights[0]!.colour[i]! * LEAST, 9));
    expect(colours.slice(1).map(rgb)).toEqual(rig(LIVING).slice(1));
    // From the least level up the fire's lamp is at the room's level as before, to the last bit.
    for (const level of [LEAST, 0.8, 1]) {
      lamp.setLevel(level);
      expect(lamp.up()).toBe(1);
      expect(colours.map(rgb)).toEqual(rig(LIVING));
    }
    // The order of the two calls does not matter, the fire is held between 0 and 1, and a fire that is no number is none.
    lamp.setLevel(0.3);
    lamp.setRoomLight({ lamps: 0.4, fire: 7 });
    expect(lamp.up()).toBeCloseTo(LEAST / 0.3, 12);
    // A fire between out and burning: its lamp at that share of the burning fire's.
    lamp.setRoomLight({ lamps: 0.4, fire: 0.5 });
    expect(lamp.up()).toBeCloseTo((0.5 * LEAST) / 0.3, 12);
    lamp.setRoomLight({ lamps: 0.4, fire: Number.NaN });
    expect(lamp.up()).toBe(0);
    lamp.setRoomLight({ lamps: 0.4, fire: -3 });
    expect(lamp.up()).toBe(0);
    // At the level 0 nothing of the room is drawn, and nothing is raised.
    lamp.setRoomLight({ lamps: 0, fire: 1 });
    lamp.setLevel(0);
    expect(lamp.up()).toBe(1);
    expect(colours.map(rgb)).toEqual(rig(LIVING));
  });

  it('leaves a rig that names no fire as it stands', () => {
    const colours = STUDY.lights.map((l) => new THREE.Vector3(...l.colour));
    const lamp = fireLamp(STUDY, colours);
    lamp.setLevel(0.1);
    lamp.setRoomLight({ lamps: 0, fire: 1 });
    expect(lamp.up()).toBe(1);
    expect(colours.map(rgb)).toEqual(rig(STUDY));
  });

  it("raises the fire's lamp on the needles and on the bark alike, changes no code of either drawing, and setLevel sets the level as before", () => {
    setLook('fraser', true);
    const tree = growTree('fraser', 6, config.seed);
    const twigs = buildFraserTwigs(tree, F.modelSeed, LIVING);
    const bark = barkFor(tree, LIVING, twigs.shade);
    const uniforms = bark.material.uniforms;
    const wood = uniforms.uLightColour!.value as THREE.Vector3[];
    const code = bark.material.vertexShader + bark.material.fragmentShader;
    bark.setLevel(0.208);
    expect(uniforms.uLevel!.value).toBe(0.208);
    expect(wood.map(rgb)).toEqual(rig(LIVING));
    bark.setRoomLight({ lamps: 0, fire: 1 });
    expect(rgb(wood[0]!)).toEqual(times(LIVING.lights[0]!.colour, LEAST / 0.208));
    expect(wood.slice(1).map(rgb)).toEqual(rig(LIVING).slice(1));
    expect(uniforms.uLevel!.value).toBe(0.208);
    expect(bark.material.vertexShader + bark.material.fragmentShader).toBe(code);
    bark.setRoomLight({ lamps: 0, fire: 0 });
    expect(rgb(wood[0]!)).toEqual([0, 0, 0]);
    expect(wood.slice(1).map(rgb)).toEqual(rig(LIVING).slice(1));
    // The needles answer the same two calls.
    twigs.setLevel(0.208);
    twigs.setRoomLight({ lamps: 0, fire: 1 });
    twigs.setRoomLight({ lamps: 1, fire: 0 });
    bark.dispose();
    twigs.dispose();
  });

  it('is on the built tree under the one name: the real fir hands it to its needles and its bark, and the stand-in answers and does nothing', () => {
    const tree = growTree('fraser', 6, config.seed);
    const standIn = buildTree(tree);
    expect(() => standIn.setRoomLight({ lamps: 0, fire: 1 })).not.toThrow();
    standIn.dispose();
    setLook('fraser', true);
    const real = buildTree(tree, LIVING);
    const limbs = real.group.getObjectByName('tree limbs') as THREE.Mesh;
    const wood = (limbs.material as THREE.ShaderMaterial).uniforms.uLightColour!.value as THREE.Vector3[];
    real.setLevel(0.208);
    expect(wood.map(rgb)).toEqual(rig(LIVING));
    real.setRoomLight({ lamps: 0, fire: 1 });
    expect(rgb(wood[0]!)).toEqual(times(LIVING.lights[0]!.colour, LEAST / 0.208));
    real.setLevel(1);
    expect(wood.map(rgb)).toEqual(rig(LIVING));
    real.dispose();
  });
});
