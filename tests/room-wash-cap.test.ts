import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom, capFor, cappedColour, saturationOf } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';
import { STANDIN_SET_COLOURS } from '../src/world/lights/standin';

// A cap on how saturated the colour of the tree's light may be where it falls on the room (layers.tree.capLight and
// capDark; Decisions (875) point 3 and (876) points 2 and 3). With the lamps out under a strand of one strong
// colour the wall, the ceiling and the drapes read as painted in it. The cap a colour gets goes by how light the
// colour is. No picture is drawn here.
describe('a cap on the saturation of the tree\'s light on the room', () => {
  const plan = roomPlan('living');
  const tree = roomSettings.living.layers.tree;
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const seen = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  const light = (c: readonly number[]): number => seen(c) / Math.max(...c);
  const mean = (name: string): THREE.Color => {
    const sum = new THREE.Color(0, 0, 0);
    const set = STANDIN_SET_COLOURS[name]!;
    for (const c of set) sum.add(new THREE.Color(c));
    return sum.multiplyScalar(1 / set.length);
  };
  /** The colour the room draws the tree's light in, as the page hands it: the uniform every surface reads. */
  const drawn = (colour: THREE.Color): number[] => {
    const room = buildLivingRoom(plan);
    room.setTreeGlow!(1, colour);
    let found: THREE.Vector3 | null = null;
    room.group.traverse((o) => {
      const u = ((o as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms?.uTreeCol;
      if (u && !found) found = u.value as THREE.Vector3;
    });
    expect(found).not.toBeNull();
    return [found!.x, found!.y, found!.z];
  };
  const under = <T>(capLight: number, capDark: number, run: () => T): T => {
    const word = tree as { capLight: number; capDark: number };
    const was = [word.capLight, word.capDark] as const;
    try {
      word.capLight = capLight;
      word.capDark = capDark;
      return run();
    } finally {
      word.capLight = was[0];
      word.capDark = was[1];
    }
  };
  /** The colour as it stood before any cap: both caps at 1, where the guarded line that stood is the line taken. */
  const stood = (colour: THREE.Color): number[] => under(1, 1, () => drawn(colour));
  const pink = new THREE.Color(0xff2d9a);
  const blue = new THREE.Color(0x1438ff);
  const design = ['warm', 'cool', 'frost', 'candy', 'multi'];

  it('stands on, at 0.45 for a light colour and 0.65 for a dark one, and is guarded so that with both at 1 the line that stood is the line taken', () => {
    expect(tree.capLight).toBe(0.45);
    expect(tree.capDark).toBe(0.65);
    expect(text).toContain('      if (tree.capLight < 1 || tree.capDark < 1) {\n        const held = cappedColour(r * keep, g * keep, b * keep, capFor(r * keep, g * keep, b * keep, tree));\n        treeColour.value.set(held[0], held[1], held[2]);\n      } else\n      treeColour.value.set(r * keep, g * keep, b * keep);\n');
    // The settings' two caps are read in the text at this one line and nowhere else (two more are words of comments).
    expect(text.split('tree.capLight < 1').length - 1).toBe(1);
    expect(text.split('tree.capLight').length - 1).toBe(3);
    expect(text.split('tree.capDark').length - 1).toBe(1);
    // MEASURED once by hand at the hero lens, lit and lamps out, under Warm White and Custom FF2D9A, on a build with
    // no cap: 0 pixels differ from 6bbe4563. Not drawn here. Here: with both caps at 1 the colour handed to the text
    // is, number for number, the colour under caps far above any of these colours.
    for (const colour of [mean('warm'), mean('frost'), pink, blue]) {
      const at1 = stood(colour);
      expect(under(0.999999, 0.999999, () => drawn(colour))).toEqual(at1);
    }
  });

  it('gives the cap by how light the colour is: the film\'s FF2D9A the light cap, its 1438FF the dark one, a straight line between', () => {
    const pinkLight = light(stood(pink));
    const blueLight = light(stood(blue));
    // The two places of the line are the L of the film's two colours, told to four places and leaning toward each
    // other by less than a part in two thousand so that each of the two gets its own cap whole.
    expect(pinkLight).toBeGreaterThanOrEqual(tree.capLightAt);
    expect(pinkLight - tree.capLightAt).toBeLessThan(0.0005);
    expect(blueLight).toBeLessThanOrEqual(tree.capDarkAt);
    expect(tree.capDarkAt - blueLight).toBeLessThan(0.0005);
    const p = stood(pink);
    const b = stood(blue);
    expect(capFor(p[0]!, p[1]!, p[2]!, tree)).toBe(tree.capLight);
    expect(capFor(b[0]!, b[1]!, b[2]!, tree)).toBe(tree.capDark);
    // A colour as light as the middle of the two takes the middle of the two caps; one lighter or darker than
    // both takes the nearer cap whole. Greys of one strong channel stand in for the colours here.
    const at = (l: number): number => capFor(1, (l - 0.2126) / 0.7152, 0, tree);
    expect(at((tree.capLightAt + tree.capDarkAt) / 2)).toBeCloseTo((tree.capLight + tree.capDark) / 2, 9);
    expect(at(0.9)).toBe(tree.capLight);
    expect(at(0.25)).toBe(tree.capDark);
    expect(capFor(0, 0, 0, tree)).toBe(tree.capLight);
  });

  it('does not touch the strands of the design: Warm White, Cool White, Frost, Candy Cane and Multicolor stand to the number', () => {
    for (const name of design) {
      const was = stood(mean(name));
      expect(saturationOf(was[0]!, was[1]!, was[2]!), name).toBeLessThan(tree.capLight);
      expect(light(was), name).toBeGreaterThan(tree.capLightAt);
      expect(capFor(was[0]!, was[1]!, was[2]!, tree), name).toBe(tree.capLight);
      expect(drawn(mean(name)), name).toEqual(was);
    }
    // Warm White's room colour is the settings' own; its saturation by this measure is 0.44, under the light cap.
    const warm = drawn(mean('warm'));
    for (let i = 0; i < 3; i += 1) expect(warm[i]).toBeCloseTo(tree.colour[i]!, 6);
    expect(saturationOf(tree.colour[0], tree.colour[1], tree.colour[2])).toBeCloseTo(0.44, 6);
    expect(saturationOf(tree.colour[0], tree.colour[1], tree.colour[2])).toBeLessThan(tree.capLight);
  });

  it('draws a colour over its cap toward its own grey of equal light until its saturation is the cap', () => {
    for (const [colour, cap] of [[pink, tree.capLight], [blue, tree.capDark], [new THREE.Color(0xffd21f), tree.capLight], [new THREE.Color(0x1fd655), tree.capLight]] as const) {
      const was = stood(colour);
      expect(saturationOf(was[0]!, was[1]!, was[2]!)).toBeGreaterThan(cap);
      const now = drawn(colour);
      expect(saturationOf(now[0]!, now[1]!, now[2]!)).toBeCloseTo(cap, 6);
      expect(seen(now)).toBeCloseTo(seen(was), 6);
      // The hue keeps its order: the strongest channel stays the strongest and the weakest the weakest.
      expect(now.indexOf(Math.max(...now))).toBe(was.indexOf(Math.max(...was)));
      expect(now.indexOf(Math.min(...now))).toBe(was.indexOf(Math.min(...was)));
    }
  });

  it('is a pure rule: a grey stays a grey, no light stays no light, and a cap of 0 gives the grey of equal light', () => {
    expect(cappedColour(0.4, 0.4, 0.4, 0.2)).toEqual([0.4, 0.4, 0.4]);
    expect(cappedColour(0, 0, 0, 0.2)).toEqual([0, 0, 0]);
    const grey = cappedColour(0.75, 0.24, 0.54, 0);
    for (const v of grey) expect(v).toBeCloseTo(seen([0.75, 0.24, 0.54]), 12);
  });
});
