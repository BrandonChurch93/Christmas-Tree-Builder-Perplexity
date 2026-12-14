// Decision (252) point 4 a, the scene's side: the scene tells the ornaments by name (`stale`) when the room their
// picture shows has changed: the room, either of its switches, or the lamps. At the low level that word is what
// takes the balls' picture anew (tests/world-balls-once.test.ts), so a steady frame must tell nothing, and a change
// the one level does not carry (the lamps near their top, where the dressed level stands at 1) must be told all
// the same. Decision (269) point 2 adds the tree lights as the user set them (on or off, the colour, the type, the
// count), by what the design says and never by a value a clock moves: a running light mode tells nothing in a
// steady view, and a played change (the colour race) tells once, when it has ended. Decision (280) point 5: the
// lamps' fade after the played switch is begun by the user's hand, so each of its frames is told (the glass follows
// the lamps as they fade); a steady view after the fade's end tells nothing. Decision (295) point 2: the base and
// the gifts stand in the picture and a user changes them by hand, so they join the same way: a change of either
// tells once, a played one when it has ended, and a steady view after it tells nothing.
// The ornaments' door is wrapped here to count the words; the blockout is the real one. Nothing is drawn.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { DRESSED_LIFT, createBlockout, footSet, lightsSet, roomLevel } from '../src/scenes/blockout';
import { COLOUR_RACE_S, LAMPS_FADE_S } from '../src/scenes/transitions';
import { firstView } from '../src/scenes/themes';

const seen = vi.hoisted(() => ({ stale: 0, levels: [] as number[] }));

vi.mock('../src/world/ornaments/build', async (original) => {
  const real = await original<typeof import('../src/world/ornaments/build')>();
  return {
    ...real,
    buildOrnaments: (...args: Parameters<typeof real.buildOrnaments>) => {
      const part = real.buildOrnaments(...args);
      const setLevel = part.setLevel.bind(part);
      return Object.assign(part, {
        stale: () => { seen.stale += 1; },
        setLevel: (level: number) => {
          seen.levels.push(level);
          setLevel(level);
        },
      });
    },
  };
});

const config = raw as unknown as Config;
const first = firstView(config.catalogue, config.defaults, config.seed);

beforeEach(() => {
  seen.stale = 0;
  seen.levels.length = 0;
});

describe('the scene\'s word to the ornaments that the room in their picture has changed', () => {
  it('tells nothing when the scene opens and nothing in a steady frame', () => {
    const scene = createBlockout(config, first);
    for (let f = 1; f <= 120; f += 1) scene.setTime(f / 60);
    expect(seen.stale).toBe(0);
    scene.dispose();
  });

  it('tells a change of the lamps, of each switch, of the room and of the lights going out, once each', () => {
    const scene = createBlockout(config, first);
    let time = 1;
    /** Three frames, and how many words have come since the scene opened. */
    const frames = (): number => {
      for (let f = 0; f < 3; f += 1) scene.setTime((time += 1 / 60));
      return seen.stale;
    };
    expect(frames()).toBe(0);
    let design = { ...first, lamps: first.lamps > 50 ? 30 : 70 };
    scene.setDesign(design);
    expect(frames()).toBe(1);
    design = { ...design, switches: [!design.switches[0], design.switches[1]!] };
    scene.setDesign(design);
    expect(frames()).toBe(2);
    design = { ...design, switches: [design.switches[0]!, !design.switches[1]] };
    scene.setDesign(design);
    expect(frames()).toBe(3);
    design = { ...design, room: config.catalogue.rooms.find((room) => room.id !== design.room)!.id };
    scene.setDesign(design);
    expect(frames()).toBe(4);
    // Lights out, set and not played: the lamps stand at 0 from that frame on.
    scene.setView({ ...scene.view, lightsOut: true });
    expect(frames()).toBe(5);
    // The same design once more is no change.
    scene.setDesign({ ...design });
    expect(frames()).toBe(5);
    scene.dispose();
  });

  it('tells a change of the lamps that the level does not carry: near their top the dressed level stands at 1 for both', () => {
    const scene = createBlockout(config, { ...first, lamps: 97 });
    scene.setTime(1);
    scene.setDesign({ ...first, lamps: 100 });
    scene.setTime(1.1);
    // The level the ornaments were handed did not move, so their own rule (a new level is a new picture) says nothing.
    expect(roomLevel(97) * 0.9 + 0.04 + DRESSED_LIFT).toBeGreaterThan(1);
    expect(seen.levels.length).toBeGreaterThan(1);
    expect(new Set(seen.levels)).toEqual(new Set([1]));
    expect(seen.stale).toBe(1);
    scene.dispose();
  });

  it('tells a change of the tree lights as the user set them, once each: the colour, the type, the count, off and on', () => {
    const scene = createBlockout(config, first);
    let time = 1;
    const frames = (): number => {
      for (let f = 0; f < 3; f += 1) scene.setTime((time += 1 / 60));
      return seen.stale;
    };
    expect(frames()).toBe(0);
    expect(first.lights).toBeGreaterThan(0);
    const cat = config.catalogue;
    // Another colour set.
    let design = { ...first, lightColour: cat.lightColours.find((c) => c.id !== first.lightColour && c.id !== 'custom')!.id };
    scene.setDesign(design);
    expect(frames()).toBe(1);
    // Another type of bulb.
    design = { ...design, bulb: cat.bulbs.find((b) => b.id !== design.bulb)!.id };
    scene.setDesign(design);
    expect(frames()).toBe(2);
    // Another count.
    design = { ...design, lights: Math.round(design.lights / 2) };
    scene.setDesign(design);
    expect(frames()).toBe(3);
    // Off: a tree with no strand. And on again.
    const count = design.lights;
    design = { ...design, lights: 0 };
    scene.setDesign(design);
    expect(frames()).toBe(4);
    design = { ...design, lights: count };
    scene.setDesign(design);
    expect(frames()).toBe(5);
    // The custom colour kept while another set is chosen is nothing the strand shows: no word.
    design = { ...design, customLight: '#3355FF' };
    scene.setDesign(design);
    expect(frames()).toBe(5);
    // The custom set chosen: a word; and each custom colour after it.
    design = { ...design, lightColour: 'custom' };
    scene.setDesign(design);
    expect(frames()).toBe(6);
    design = { ...design, customLight: '#FF5533' };
    scene.setDesign(design);
    expect(frames()).toBe(7);
    // The mode the lights run in is not what the picture shows: no word.
    for (const m of cat.lightMotions) {
      design = { ...design, motion: m.id };
      scene.setDesign(design);
      expect(frames(), m.id).toBe(7);
    }
    scene.dispose();
  });

  it('keys the tree lights on what the design says: no clock, no motion, and the custom colour only while it is chosen', () => {
    const on = { species: first.species, lights: 600, bulb: 'micro', lightColour: 'warm', customLight: '#aabbcc' };
    expect(lightsSet(on)).toBe('600:micro:warm');
    expect(lightsSet({ ...on, customLight: '#112233' })).toBe(lightsSet(on));
    expect(lightsSet({ ...on, lightColour: 'custom' })).toBe('600:micro:custom:#AABBCC');
    expect(lightsSet({ ...on, lights: 0 })).toBe('off');
    expect(lightsSet({ ...on, lights: 0, bulb: 'globe', lightColour: 'cool' })).toBe('off');
    expect(new Set([lightsSet(on), lightsSet({ ...on, bulb: 'globe' }), lightsSet({ ...on, lights: 300 }), lightsSet({ ...on, lightColour: 'cool' })]).size).toBe(4);
  });

  it('tells nothing in a steady view while a light mode runs: twinkle, fade and chase for ten seconds each', () => {
    for (const m of config.catalogue.lightMotions) {
      seen.stale = 0;
      const scene = createBlockout(config, { ...first, motion: m.id });
      for (let f = 1; f <= 600; f += 1) scene.setTime(f / 60);
      expect(seen.stale, m.id).toBe(0);
      // A mode chosen by the page's own edit, played: still nothing, through ten seconds more.
      const next = config.catalogue.lightMotions.find((x) => x.id !== m.id)!.id;
      scene.play!({ ...first, motion: next }, 'edit', 10);
      for (let f = 601; f <= 1200; f += 1) scene.setTime(f / 60);
      expect(seen.stale, `${m.id} to ${next}`).toBe(0);
      scene.dispose();
    }
  });

  it('tells a change of the base, of the count of gifts and of their paper, once each, and nothing in a steady view after', () => {
    const scene = createBlockout(config, first);
    let time = 1;
    const frames = (n = 3): number => {
      for (let f = 0; f < n; f += 1) scene.setTime((time += 1 / 60));
      return seen.stale;
    };
    expect(frames()).toBe(0);
    const cat = config.catalogue;
    expect(first.gifts).toBeGreaterThan(0);
    // Another base under the tree.
    let design = { ...first, base: cat.bases.find((b) => b !== first.base)! };
    scene.setDesign(design);
    expect(frames()).toBe(1);
    // One gift more, and another paper on them.
    design = { ...design, gifts: design.gifts + 1 };
    scene.setDesign(design);
    expect(frames()).toBe(2);
    design = { ...design, paper: cat.papers.find((q) => q[0] !== design.paper)![0] };
    scene.setDesign(design);
    expect(frames()).toBe(3);
    // No gifts: a word. Their paper is then nothing the picture shows: no word for another.
    design = { ...design, gifts: 0 };
    scene.setDesign(design);
    expect(frames()).toBe(4);
    design = { ...design, paper: cat.papers.find((q) => q[0] !== design.paper)![0] };
    scene.setDesign(design);
    expect(frames()).toBe(4);
    // What is not in the picture tells nothing: the topper's size.
    design = { ...design, topperSize: cat.topperSizes.find((t) => t !== design.topperSize)! };
    scene.setDesign(design);
    expect(frames()).toBe(4);
    // Ten seconds of a steady view: no word.
    expect(frames(600)).toBe(4);
    scene.dispose();
  });

  it('keys the foot on what the design says: the base, the count of gifts, and the paper only while there are gifts', () => {
    const foot = { base: 'Linen Skirt', gifts: 4, paper: 'Kraft and red' };
    expect(footSet(foot)).toBe('Linen Skirt:4:Kraft and red');
    expect(footSet({ ...foot, gifts: 0 })).toBe('Linen Skirt:0');
    expect(footSet({ ...foot, gifts: 0, paper: 'Ivory and gold' })).toBe(footSet({ ...foot, gifts: 0 }));
    expect(new Set([footSet(foot), footSet({ ...foot, base: 'Velvet Skirt' }), footSet({ ...foot, gifts: 5 }), footSet({ ...foot, paper: 'Ivory and gold' })]).size).toBe(4);
  });

  it.each(['edit', 'theme'] as const)('tells a played change of the base and the gifts once (%s), and nothing in ten seconds of a steady view after', (cause) => {
    const scene = createBlockout(config, first);
    for (let f = 1; f <= 60; f += 1) scene.setTime(f / 60);
    expect(seen.stale).toBe(0);
    scene.play!({ ...first, base: config.catalogue.bases.find((b) => b !== first.base)!, gifts: first.gifts + 2 }, cause, 1);
    // Ten seconds from the press: one word in all, whatever the change plays.
    // (MEASURED Dec 14: an edit's word comes in frame 1, the cloth is changed at once; a theme's in frame 48.)
    for (let f = 1; f <= 600; f += 1) scene.setTime(1 + f / 60);
    expect(seen.stale).toBe(1);
    for (let f = 601; f <= 1200; f += 1) scene.setTime(1 + f / 60);
    expect(seen.stale).toBe(1);
    scene.dispose();
  });

  it('tells a played change of the colour once, when the race up the strand has ended, and not in any frame of it', () => {
    const scene = createBlockout(config, { ...first, motion: 'twinkle' });
    for (let f = 1; f <= 60; f += 1) scene.setTime(f / 60);
    expect(seen.stale).toBe(0);
    const to = config.catalogue.lightColours.find((c) => c.id !== first.lightColour && c.id !== 'custom')!.id;
    scene.play!({ ...first, motion: 'twinkle', lightColour: to }, 'edit', 1);
    // Every frame of the race: the old strand above the line, the new one below, and no word.
    const race = Math.floor(COLOUR_RACE_S * 60);
    for (let f = 1; f < race; f += 1) {
      scene.setTime(1 + f / 60);
      expect(seen.stale, `frame ${f} of the race`).toBe(0);
    }
    // Ended: one word, and none in the two seconds after.
    for (let f = race; f <= race + 120; f += 1) scene.setTime(1 + f / 60);
    expect(seen.stale).toBe(1);
    scene.dispose();
  });

  it('tells each frame of the lamps\' played fade, and nothing in a steady view after the fade\'s end', () => {
    const scene = createBlockout(config, first);
    for (let f = 1; f <= 60; f += 1) scene.setTime(f / 60);
    expect(seen.stale).toBe(0);
    expect(first.lamps).toBeGreaterThan(0);
    // The page's own pill: the switch is played and the lamps fade for a second.
    scene.playView!({ ...scene.view, lightsOut: true }, 1);
    const fade = Math.round(LAMPS_FADE_S * 60);
    let last = scene.lamps!;
    for (let f = 1; f <= fade; f += 1) {
      const before = seen.stale;
      scene.setTime(1 + f / 60);
      const now = scene.lamps!;
      // A word in a frame whose lamps moved, and only in such a frame: one a frame at most.
      expect(seen.stale - before, `frame ${f} of the fade`).toBe(now === last ? 0 : 1);
      expect(now).toBeLessThanOrEqual(last);
      last = now;
    }
    expect(scene.lamps).toBe(0);
    expect(seen.stale).toBeGreaterThan(1);
    expect(seen.stale).toBeLessThanOrEqual(fade);
    // The fade has ended: ten seconds of a steady view, a running light mode in it, and no word.
    const told = seen.stale;
    for (let f = fade + 1; f <= fade + 600; f += 1) scene.setTime(1 + f / 60);
    expect(seen.stale).toBe(told);
    // Back on, the same: words through the fade, none after.
    scene.playView!({ ...scene.view, lightsOut: false }, 20);
    for (let f = 1; f <= fade; f += 1) scene.setTime(20 + f / 60);
    expect(scene.lamps).toBe(first.lamps);
    const back = seen.stale;
    expect(back).toBeGreaterThan(told + 1);
    for (let f = fade + 1; f <= fade + 600; f += 1) scene.setTime(20 + f / 60);
    expect(seen.stale).toBe(back);
    scene.dispose();
  });
});
