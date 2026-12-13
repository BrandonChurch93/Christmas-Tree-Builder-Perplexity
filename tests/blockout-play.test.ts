import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { firstDesign, type Design } from '../src/app/design';
import { changeView } from '../src/app/view';
import { BLOCKOUT_STANDINS, createBlockout, viewTurn } from '../src/scenes/blockout';
import { ask, momentAt, settledOn, wholeMoment, type Moment } from '../src/scenes/playing';
import { changeLength, COLOUR_RACE_S, CROSS_FADE_S, LAMPS_FADE_S, ROOM_DIP_S, TREE_TURN_S } from '../src/scenes/transitions';
import { themeDesign } from '../src/scenes/themes';
import { hangRise, strandBulbs, strandOf, treeOf } from '../src/scenes/trees';
import { BULB_FLOATS } from '../src/world/lights/strand';

const config = raw as unknown as Config;
const cat = config.catalogue;
const first = firstDesign(cat, config.defaults);
const rise = hangRise(config.seed);
type Scene = ReturnType<typeof createBlockout>;
const turned = (b: Scene): THREE.Object3D => b.scene.children.find((o) => o.name === 'turned with the tree')!;
const parts = (b: Scene, part: string): THREE.Object3D[] => [...b.scene.children, ...turned(b).children].filter((o) => o.userData.part === part);
const bulbs = (b: Scene): THREE.InstancedMesh[] => parts(b, 'bulbs') as THREE.InstancedMesh[];
const there = (m: THREE.InstancedMesh, i: number): boolean => m.instanceMatrix.array[i * 16] === 1;
const shown = (m: THREE.InstancedMesh): number => Array.from({ length: m.count }, (_, i) => i).filter((i) => there(m, i)).length;
/** The sheet that draws the dip: in the scene only while the picture is darkened. */
const sheets = (b: Scene): THREE.Mesh[] => parts(b, 'dip') as THREE.Mesh[];
const dark = (b: Scene): number => (sheets(b)[0] ? (sheets(b)[0]!.material as THREE.MeshBasicMaterial).opacity : 0);
const roomOf = (b: Scene): unknown => parts(b, 'room')[0]!.userData.room;
const level = (b: Scene): number => ((parts(b, 'room')[0]!.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.r;
/** The bulbs a moment draws: of each strand it names, those inside its share of the way up. */
const lit = (m: Moment): number =>
  m.strands.reduce((sum, s) => {
    // A bulb's share along the wire is its fourth number (row 91): on a laid wire it is not (i + 0.5) / n.
    const strand = strandOf(s.of.species, s.of.heightFt, strandBulbs(s.of), config.seed);
    let k = 0;
    for (let i = 0; i < strand.count; i += 1) {
      const along = strand.bulbs[i * BULB_FLOATS + 3]!;
      if (along >= s.from && along < s.to) k += 1;
    }
    return sum + k;
  }, 0);

describe('the blockout playing a change', () => {
  it('races a new colour up the strand: new bulbs below the line, old ones above it, never both at one place', () => {
    const b = createBlockout(config, first);
    const total = strandBulbs(first);
    const cool: Design = { ...first, lightColour: 'cool' };
    b.play(cool, 'edit', 2);
    expect(b.design).toBe(cool);
    const seen: number[] = [];
    for (const share of [0.2, 0.4, 0.6, 0.8]) {
      b.setTime(2 + COLOUR_RACE_S * share);
      const meshes = bulbs(b);
      expect(meshes).toHaveLength(2);
      const fresh = meshes.find((m) => there(m, 0))!;
      const old = meshes.find((m) => there(m, total - 1))!;
      expect(fresh).not.toBe(old);
      for (let i = 0; i < total; i += 1) expect(there(fresh, i), `bulb ${i} at ${share}`).toBe(!there(old, i));
      expect(b.counts.bulbs).toBe(total);
      seen.push(shown(fresh));
    }
    expect(seen[0]).toBeGreaterThan(0);
    for (let i = 1; i < seen.length; i += 1) expect(seen[i]).toBeGreaterThan(seen[i - 1]!);
    expect(seen[3]).toBeLessThan(total);
    // Any time, in any order: an earlier moment drawn after a later one is the same moment.
    b.setTime(2 + COLOUR_RACE_S * 0.4);
    expect(shown(bulbs(b).find((m) => there(m, 0))!)).toBe(seen[1]);
    b.setTime(2 + COLOUR_RACE_S);
    expect(bulbs(b)).toHaveLength(1);
    expect(shown(bulbs(b)[0]!)).toBe(total);
    expect(b.moment).toEqual(wholeMoment(cool));
  });

  it('dips through dark on a change of room, swaps the room at the darkest, and holds the sheet square before the lens', () => {
    const b = createBlockout(config, first);
    const cabin: Design = { ...first, room: 'cabin' };
    expect(BLOCKOUT_STANDINS).toContain('dip');
    b.setTime(1);
    expect([sheets(b).length, dark(b)]).toEqual([0, 0]);
    const meshesAtRest = b.counts.meshes;
    b.play(cabin, 'edit', 1);
    const at = (share: number): number => {
      b.setTime(1 + ROOM_DIP_S * share);
      expect(dark(b)).toBe(b.moment.dark);
      expect(sheets(b).length).toBe(b.moment.dark > 0 ? 1 : 0);
      return dark(b);
    };
    const going = at(0.25);
    expect(roomOf(b)).toBe(first.room);
    expect(going).toBeGreaterThan(0);
    expect(going).toBeLessThan(1);
    expect(b.counts.meshes).toBe(meshesAtRest + 1);
    const sheet = sheets(b)[0]!;
    const mat = sheet.material as THREE.MeshBasicMaterial;
    expect(sheet.userData).toMatchObject({ standIn: true, part: 'dip' });
    expect([mat.transparent, mat.depthTest, mat.depthWrite, sheet.frustumCulled]).toEqual([true, false, false, false]);
    expect(sheet.renderOrder).toBeGreaterThan(0);
    expect(at(0.49)).toBeGreaterThan(going);
    expect(roomOf(b)).toBe(first.room);
    expect(at(0.5)).toBeCloseTo(1, 6);
    expect(at(0.51)).toBeGreaterThan(going);
    expect(roomOf(b)).toBe('cabin');
    // Square before the lens, a tenth of a metre ahead, and wider than the picture there.
    const ahead = new THREE.Vector3();
    b.camera.getWorldDirection(ahead);
    expect(sheets(b)[0]).toBe(sheet);
    const to = sheet.position.clone().sub(b.camera.position);
    expect(to.length()).toBeCloseTo(0.1, 6);
    expect(to.normalize().dot(ahead)).toBeCloseTo(1, 6);
    expect(sheet.quaternion.angleTo(b.camera.quaternion)).toBeCloseTo(0, 6);
    expect(0.1 * Math.tan((b.camera.fov * Math.PI) / 360) * Math.max(1, b.camera.aspect)).toBeLessThan(1);
    expect(at(1)).toBe(0);
    // The sheet is gone again: the scene holds what the new room holds and nothing more.
    expect(b.counts.meshes).toBe(createBlockout(config, cabin).counts.meshes);
    expect(roomOf(b)).toBe('cabin');
    expect(b.moment).toEqual(wholeMoment(cabin));
  });

  it('turns the tree once on a change of species, on top of the view turn, and swaps it while it faces away', () => {
    const bare: Design = { ...first, ornaments: [] };
    const noble: Design = { ...bare, species: 'noble' };
    const b = createBlockout(config, bare);
    b.setView(changeView(b.view, { turn: 40 }, cat));
    const rest = viewTurn(b.view);
    expect(rest).not.toBe(0);
    b.setTime(3);
    expect(turned(b).rotation.y).toBeCloseTo(rest, 9);
    const fraser = parts(b, 'tree')[0];
    b.play(noble, 'edit', 3);
    const at = (share: number): void => {
      b.setTime(3 + TREE_TURN_S * share);
      expect(turned(b).rotation.y).toBeCloseTo(rest + (b.moment.turn * Math.PI) / 180, 9);
      expect(b.moment).toEqual(momentAt(ask(settledOn(bare), noble, 'edit', 3, cat), 3 + TREE_TURN_S * share, cat, rise));
    };
    at(0.25);
    expect(b.moment.turn).toBeGreaterThan(0);
    expect(b.moment.turn).toBeLessThan(180);
    expect(parts(b, 'tree')[0]).toBe(fraser);
    expect(b.counts.bulbs).toBe(strandBulbs(bare));
    at(0.5);
    expect(b.moment.turn).toBeCloseTo(180, 6);
    at(0.75);
    expect(parts(b, 'tree')).toHaveLength(1);
    expect(parts(b, 'tree')[0]).not.toBe(fraser);
    expect([b.counts.species, b.counts.twigs]).toEqual(['noble', treeOf('noble', bare.heightFt, config.seed).twigCount]);
    // The lights race back up the new tree over the second half of the turn.
    expect(b.counts.bulbs).toBeGreaterThan(0);
    expect(b.counts.bulbs).toBeLessThan(strandBulbs(noble));
    expect(bulbs(b)).toHaveLength(1);
    at(1);
    expect(turned(b).rotation.y).toBeCloseTo(rest, 9);
    expect(b.counts.bulbs).toBe(strandBulbs(noble));
    // A tree that carries no strand draws none, whatever colour is asked of it.
    const foil = createBlockout(config, { ...bare, species: 'aluminum' });
    foil.play({ ...bare, species: 'aluminum', lightColour: 'cool' }, 'edit', 0);
    foil.setTime(COLOUR_RACE_S / 2);
    expect([bulbs(foil).length, foil.counts.bulbs]).toEqual([0, 0]);
  });

  it('draws what the rules say at every moment of a theme, in any order of time', () => {
    for (const id of ['scandi', 'vintage', 'white', 'rustic', 'retro']) {
      const theme = themeDesign(id, cat, config.defaults, config.seed);
      const b = createBlockout(config, first);
      const want = ask(settledOn(first), theme, 'theme', 5, cat);
      b.play(theme, 'theme', 5);
      expect(b.design).toBe(theme);
      const length = changeLength(want.change, false);
      for (const share of [0.9, 0.1, 0.55, 0.3, 0.7, 0.45, 1.2, 0]) {
        const t = 5 + length * share;
        b.setTime(t);
        const m = momentAt(want, t, cat, rise);
        const where = `${id} at ${share}`;
        expect(b.moment, where).toEqual(m);
        expect(roomOf(b), where).toBe(m.room.room);
        expect([b.counts.species, b.counts.heightFt, b.counts.room], where).toEqual([m.tree.species, m.tree.heightFt, m.room.room]);
        expect(b.counts.ornaments, where).toBe(m.ornaments.length);
        expect(b.counts.bulbs, where).toBe(lit(m));
        expect(bulbs(b).reduce((sum, mesh) => sum + shown(mesh), 0), where).toBe(lit(m));
        const garland = parts(b, 'garland');
        expect(garland.length, where).toBe(m.garland !== null && m.garland.garland !== null ? 1 : 0);
        if (garland[0]) expect(garland[0].userData, where).toMatchObject({ garland: m.garland!.garland, drape: m.garland!.drape, rows: m.garland!.rows });
        const topper = parts(b, 'topper');
        expect(topper.length, where).toBe(m.topper !== null ? 1 : 0);
        if (topper[0]) expect(topper[0].userData, where).toMatchObject({ topper: m.topper!.topper, size: m.topper!.topperSize });
        const base = parts(b, 'base');
        expect(base.length, where).toBe(m.base !== null ? 1 : 0);
        if (base[0]) expect(base[0].userData.base, where).toBe(m.base!.base);
        expect(parts(b, 'gifts').length, where).toBe(m.base !== null && m.base.gifts > 0 ? 1 : 0);
        expect(dark(b), where).toBe(Math.min(1, Math.max(0, m.dark)));
        expect(turned(b).rotation.y, where).toBeCloseTo((m.turn * Math.PI) / 180, 9);
      }
      b.dispose();
    }
  });

  it('with reduced motion shows the old design whole up to the half of the cross-fade and the new one after it', () => {
    const b = createBlockout(config, first);
    const theme = themeDesign('rustic', cat, config.defaults, config.seed);
    b.setReduced(true);
    b.play(theme, 'theme', 1);
    b.setTime(1 + CROSS_FADE_S * 0.25);
    expect(b.moment.fade).toBeGreaterThan(0);
    expect(b.moment.fade).toBeLessThan(0.5);
    expect(b.moment).toEqual({ ...wholeMoment(first), fade: b.moment.fade });
    expect([roomOf(b), b.counts.species, b.counts.ornaments]).toEqual([first.room, first.species, first.ornaments.length]);
    b.setTime(1 + CROSS_FADE_S * 0.75);
    expect(b.moment.fade).toBeGreaterThanOrEqual(0.5);
    expect(b.moment.fade).toBeLessThan(1);
    expect([b.moment.tree, b.moment.room, b.moment.garland, b.moment.topper, b.moment.base]).toEqual([theme, theme, theme, theme, theme]);
    expect(b.moment.ornaments).toEqual(theme.ornaments);
    expect([roomOf(b), b.counts.species, b.counts.ornaments]).toEqual([theme.room, theme.species, theme.ornaments.length]);
    // Nothing turns and nothing dips on the way.
    for (const share of [0.1, 0.25, 0.5, 0.75, 0.9]) {
      b.setTime(1 + CROSS_FADE_S * share);
      expect([sheets(b).length, dark(b), turned(b).rotation.y]).toEqual([0, 0, 0]);
    }
    b.setTime(1 + CROSS_FADE_S);
    expect(b.moment).toEqual(wholeMoment(theme));
  });

  it('keeps the newest design asked for, switches at once when a design is set, and rests when reduced motion is switched', () => {
    const b = createBlockout(config, first);
    const cabin: Design = { ...first, room: 'cabin' };
    const studio: Design = { ...first, room: 'studio' };
    b.play(cabin, 'edit', 1);
    b.setTime(1 + ROOM_DIP_S * 0.25);
    // Asked for while the dip plays, at the scene's own time: it waits for the end and then plays.
    b.play(studio, 'edit');
    expect(b.design).toBe(studio);
    const want = ask(ask(settledOn(first), cabin, 'edit', 1, cat), studio, 'edit', 1 + ROOM_DIP_S * 0.25, cat);
    const rooms: unknown[] = [];
    for (const share of [0.75, 1.25, 1.75, 2.01]) {
      b.setTime(1 + ROOM_DIP_S * share);
      expect(b.moment, `at ${share}`).toEqual(momentAt(want, 1 + ROOM_DIP_S * share, cat, rise));
      rooms.push(roomOf(b));
    }
    expect(rooms).toEqual(['cabin', 'cabin', 'studio', 'studio']);
    expect(b.moment).toEqual(wholeMoment(studio));
    // A design that is set shows at once, in the middle of a dip too, and stays.
    b.play(cabin, 'edit', 10);
    b.setTime(10 + ROOM_DIP_S * 0.25);
    expect(sheets(b)).toHaveLength(1);
    b.setDesign(first);
    expect(b.moment).toEqual(wholeMoment(first));
    expect([b.design, roomOf(b), sheets(b).length, dark(b)]).toEqual([first, first.room, 0, 0]);
    b.setTime(10 + ROOM_DIP_S * 0.75);
    expect(b.moment).toEqual(wholeMoment(first));
    // Reduced motion switched in the middle of a dip: the scene rests on the newest design asked for.
    b.play(cabin, 'edit', 20);
    b.setTime(20 + ROOM_DIP_S * 0.25);
    b.play(studio, 'edit');
    b.setReduced(true);
    expect(b.moment).toEqual(wholeMoment(studio));
    expect([b.design, roomOf(b), sheets(b).length]).toEqual([studio, 'studio', 0]);
  });

  it('fades the room lamps when the lights go out, from where they stand, and switches at once when a view is set', () => {
    const b = createBlockout(config, first);
    const out = changeView(b.view, { lightsOut: true }, cat);
    const atOnce = createBlockout(config, first);
    atOnce.setView(out);
    atOnce.setTime(0);
    const darkest = level(atOnce);
    b.setTime(4);
    const bright = level(b);
    expect(darkest).toBeLessThan(bright);
    b.playView(out, 4);
    expect(b.view).toBe(out);
    b.setTime(4);
    expect(level(b)).toBeCloseTo(bright, 9);
    b.setTime(4 + LAMPS_FADE_S / 2);
    const half = level(b);
    expect(half).toBeLessThan(bright);
    expect(half).toBeGreaterThan(darkest);
    b.setTime(4 + LAMPS_FADE_S);
    expect(level(b)).toBeCloseTo(darkest, 9);
    // A view that leaves the switch alone leaves the fade alone.
    b.playView(changeView(out, { turn: 30 }, cat), 4 + LAMPS_FADE_S / 4);
    b.setTime(4 + LAMPS_FADE_S / 2);
    expect(level(b)).toBeCloseTo(half, 9);
    // Switched back half way: the lamps come up from where they stand, not from the dark.
    b.playView(changeView(b.view, { lightsOut: false }, cat), 4 + LAMPS_FADE_S / 2);
    b.setTime(4 + LAMPS_FADE_S / 2);
    expect(level(b)).toBeCloseTo(half, 9);
    b.setTime(4 + LAMPS_FADE_S * 1.5);
    expect(level(b)).toBeCloseTo(bright, 9);
    // A view that is set shows at once.
    b.setView(changeView(b.view, { lightsOut: true }, cat));
    b.setTime(4 + LAMPS_FADE_S * 1.5);
    expect(level(b)).toBeCloseTo(darkest, 9);
    // In the middle of a fade too: the fade ends there.
    b.playView(changeView(b.view, { lightsOut: false }, cat), 20);
    b.setTime(20 + LAMPS_FADE_S / 4);
    expect(level(b)).toBeLessThan(bright);
    b.setView(changeView(b.view, { turn: 60 }, cat));
    b.setTime(20 + LAMPS_FADE_S / 4);
    expect(level(b)).toBeCloseTo(bright, 9);
  });
});
