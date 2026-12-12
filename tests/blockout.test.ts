import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { firstDesign, repairDesign } from '../src/app/design';
import { growTree } from '../src/world/tree/grow';
import { BLOCKOUT_STANDINS, createBlockout, FIRST_VIEW_ASPECT, firstViewCamera, heroFrame, inFrame, roomLevel } from '../src/scenes/blockout';
import { placeInFrame } from '../src/scenes/framing';
import { strandBulbs } from '../src/scenes/trees';
import { layNamedGarland, topperBox } from '../src/world/trim/standin';

const config = raw as unknown as Config;
const cat = config.catalogue;
/** Every part the blockout draws: what stands in the room, and what turns with the tree (the tree and all that hangs on it). */
const drawn = (b: ReturnType<typeof createBlockout>): THREE.Object3D[] => [
  ...b.scene.children,
  ...(b.scene.children.find((o) => o.name === 'turned with the tree')?.children ?? []),
];
const first = firstDesign(cat, config.defaults);

describe('the blockout', () => {
  it('frames the first view by the framing rule, at both heights', () => {
    for (const h of cat.heightsFt) {
      const tree = growTree(first.species, h, config.seed);
      const cam = firstViewCamera(tree.height);
      const top = inFrame(cam, FIRST_VIEW_ASPECT, [0, tree.height, 0]);
      const foot = inFrame(cam, FIRST_VIEW_ASPECT, [0, 0, 0]);
      // The tree fills 62 to 78 percent of the frame height; its trunk line sits at 55 to 68 percent of the width.
      expect(foot.y - top.y, `${h} ft`).toBeGreaterThanOrEqual(0.62);
      expect(foot.y - top.y, `${h} ft`).toBeLessThanOrEqual(0.78);
      expect(top.x, `${h} ft`).toBeGreaterThanOrEqual(0.55);
      expect(top.x, `${h} ft`).toBeLessThanOrEqual(0.68);
      expect(top.x).toBeCloseTo(foot.x, 6);
      // The whole tree is inside the frame, with room above it for a topper.
      expect(top.y).toBeGreaterThan(0.08);
      expect(foot.y).toBeLessThan(0.95);
    }
  });

  it('builds the first design from stand-ins that say so', () => {
    const b = createBlockout(config, first);
    const tree = growTree(first.species, first.heightFt, config.seed);
    expect(b.standIns).toEqual(BLOCKOUT_STANDINS);
    expect(b.counts.limbs).toBe(tree.limbCount);
    expect(b.counts.twigs).toBe(tree.twigCount);
    expect(b.counts.hangs).toBe(tree.hangCount);
    expect(b.counts.bulbs).toBe(first.lights);
    expect(b.counts.room).toBe(first.room);
    expect(b.counts.triangles).toBeLessThan(config.levels.low.maxTriangles);
    // Every mesh is a flagged stand-in or sits inside a flagged group.
    let meshes = 0;
    b.scene.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return;
      meshes += 1;
      let flagged = false;
      for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData.standIn === true) flagged = true;
      expect(flagged, o.name).toBe(true);
    });
    expect(meshes).toBe(b.counts.meshes);
    b.dispose();
  });

  it('follows the design: tree, bulbs and room change with it, and only what changed is rebuilt', () => {
    const b = createBlockout(config, first);
    const treeBefore = drawn(b).find((o) => o.userData.part === 'tree');
    for (const room of cat.rooms) {
      b.setDesign(repairDesign({ ...first, room: room.id }, cat, config.defaults));
      expect(b.counts.room).toBe(room.id);
      expect(drawn(b).filter((o) => o.userData.part === 'room')).toHaveLength(1);
      expect(drawn(b).find((o) => o.userData.part === 'room')!.userData.room).toBe(room.id);
      expect(drawn(b).find((o) => o.userData.part === 'tree')).toBe(treeBefore);
    }
    for (const s of cat.species) {
      for (const h of cat.heightsFt) {
        const d = repairDesign({ ...first, species: s.id, heightFt: h, lights: 250 }, cat, config.defaults);
        b.setDesign(d);
        const tree = growTree(s.id, h, config.seed);
        expect(b.counts.twigs).toBe(tree.twigCount);
        expect(b.counts.bulbs).toBe(s.id === 'aluminum' ? 0 : 250);
        expect(drawn(b).filter((o) => o.userData.part === 'tree')).toHaveLength(1);
        const drawnTree = drawn(b).find((o) => o.userData.part === 'tree')!;
        expect([drawnTree.userData.species, drawnTree.userData.heightFt]).toEqual([s.id, h]);
        const drawnBulbs = drawn(b).filter((o) => o.userData.part === 'bulbs') as THREE.InstancedMesh[];
        expect(drawnBulbs).toHaveLength(s.id === 'aluminum' ? 0 : 1);
        if (drawnBulbs[0]) expect(drawnBulbs[0].count).toBe(250);
      }
    }
    b.setDesign(repairDesign({ ...first, lights: 0 }, cat, config.defaults));
    expect(b.counts.bulbs).toBe(0);
    b.dispose();
  });

  it('draws no strand on the aluminum tree and keeps the design its light count', () => {
    const d = repairDesign({ ...first, species: 'aluminum', lights: 300 }, cat, config.defaults);
    expect(d.lights).toBe(300);
    expect(strandBulbs(d)).toBe(0);
    expect(strandBulbs(first)).toBe(first.lights);
  });

  it('never draws the room fully dark, and draws it brighter as the lamps go up', () => {
    expect(roomLevel(0)).toBeGreaterThan(0);
    expect(roomLevel(100)).toBeCloseTo(1, 6);
    for (let l = 0; l < 100; l += 5) expect(roomLevel(l + 5)).toBeGreaterThan(roomLevel(l));
  });

  it('puts the camera where a still asks, and back on the first view after', () => {
    const b = createBlockout(config, first);
    const home = b.camera.position.toArray();
    b.fixedCamera = { position: [1, 1.5, 2], target: [0, 1, 0], fov: 20, aperture: 0.01, focus: 2 };
    b.setTime(0);
    expect(b.camera.position.toArray()).toEqual([1, 1.5, 2]);
    expect(b.camera.fov).toBe(20);
    // A still's own camera is drawn as it is given: its lens opening and focus, and no shift of the picture.
    expect(b.lens()).toEqual({ aperture: 0.01, focus: 2, shift: [0, 0] });
    b.fixedCamera = null;
    b.setTime(0);
    expect(b.camera.position.toArray()).toEqual(home);
    expect(b.lens().aperture).toBe(0);
    b.dispose();
  });
});

describe('the blockout, dressed', () => {
  const partsOf = (b: ReturnType<typeof createBlockout>, part: string): THREE.Object3D[] => drawn(b).filter((o) => o.userData.part === part);
  const one = (b: ReturnType<typeof createBlockout>, part: string): THREE.Object3D => {
    expect(partsOf(b, part), part).toHaveLength(1);
    return partsOf(b, part)[0]!;
  };
  const ornament = (at: number, family = 0): { at: number; design: string; finish: string; colour: string; size: string } => ({
    at,
    design: cat.ornamentFamilies[family]!.designs[0]!,
    finish: cat.finishes[0]!,
    colour: cat.colours[at % cat.colours.length]![0]!,
    size: cat.ornamentSizes[at % cat.ornamentSizes.length]!,
  });

  it('draws the garland, the topper, the base and the gifts of the first design, and no ornaments before any is hung', () => {
    const b = createBlockout(config, first);
    const tree = growTree(first.species, first.heightFt, config.seed);
    expect(first.ornaments).toHaveLength(0);
    expect(partsOf(b, 'ornaments')).toHaveLength(0);
    expect(b.counts.ornaments).toBe(0);
    expect(one(b, 'garland').userData).toMatchObject({ standIn: true, garland: first.garland, drape: first.drape, rows: first.rows });
    expect(b.counts.garland).toBe(layNamedGarland(tree, first.garland!, first.drape, first.rows).count);
    expect(one(b, 'topper').userData).toMatchObject({ standIn: true, topper: first.topper, size: first.topperSize });
    expect(one(b, 'base').userData).toMatchObject({ standIn: true, base: first.base });
    expect(one(b, 'gifts').userData).toMatchObject({ standIn: true, gifts: first.gifts });
    expect(b.counts.gifts).toBe(first.gifts);
    expect(b.counts.triangles).toBeLessThan(config.levels.low.maxTriangles);
    b.dispose();
  });

  it('keeps the tallest topper inside the first view, at both heights', () => {
    for (const h of cat.heightsFt) {
      const tree = growTree(first.species, h, config.seed);
      for (const t of cat.toppers) {
        // The hero frame, with the move the one eye asks for: without it a 7.5 ft tree's tallest topper would stand 0.013 under the top edge.
        const top = placeInFrame(heroFrame(tree.height), FIRST_VIEW_ASPECT, [0, topperBox(tree, t, 'Large').top, 0]);
        expect(top.y, `${t}, ${h} ft`).toBeGreaterThan(0.03);
      }
    }
  });

  it('follows the design, and rebuilds only the part that changed', () => {
    const b = createBlockout(config, first);
    const show = (change: Record<string, unknown>): void => b.setDesign(repairDesign({ ...b.design, ...change }, cat, config.defaults));
    const now = (): Record<string, THREE.Object3D | undefined> => Object.fromEntries(['tree', 'ornaments', 'garland', 'topper', 'base', 'gifts'].map((p) => [p, partsOf(b, p)[0]]));
    const changed = (before: Record<string, THREE.Object3D | undefined>): string[] => Object.keys(before).filter((p) => now()[p] !== before[p]);

    let before = now();
    show({ ornaments: [ornament(3), ornament(40, 1), ornament(41, 1), ornament(200, 4)] });
    expect(changed(before)).toEqual(['ornaments']);
    expect(b.counts.ornaments).toBe(4);
    expect((one(b, 'ornaments').children as THREE.InstancedMesh[]).map((m) => [m.userData.family, m.count])).toEqual([
      [cat.ornamentFamilies[0]!.id, 1],
      [cat.ornamentFamilies[1]!.id, 2],
      [cat.ornamentFamilies[4]!.id, 1],
      ['pin', 4],
    ]);
    // A new colour or a new size alone redraws the ornaments, and nothing else.
    before = now();
    show({ ornaments: b.design.ornaments.map((o, i) => (i === 0 ? { ...o, colour: cat.colours[5]![0]! } : o)) });
    expect(changed(before)).toEqual(['ornaments']);
    before = now();
    show({ ornaments: b.design.ornaments.map((o, i) => (i === 1 ? { ...o, size: o.size === 'Large' ? 'Small' : 'Large' } : o)) });
    expect(changed(before)).toEqual(['ornaments']);
    expect(b.counts.ornaments).toBe(4);

    before = now();
    show({ garland: cat.garlands[4], drape: 'Spiral', rows: cat.garlandRows.max });
    expect(changed(before)).toEqual(['garland']);
    expect(one(b, 'garland').userData).toMatchObject({ garland: cat.garlands[4], drape: 'Spiral', rows: cat.garlandRows.max });
    const full = b.counts.garland;
    show({ rows: cat.garlandRows.min });
    expect(b.counts.garland).toBeLessThan(full / 2);
    before = now();
    show({ garland: null });
    expect(changed(before)).toEqual(['garland']);
    expect(partsOf(b, 'garland')).toHaveLength(0);
    expect(b.counts.garland).toBe(0);

    before = now();
    show({ topper: cat.toppers[2], topperSize: 'Large' });
    expect(changed(before)).toEqual(['topper']);
    expect(one(b, 'topper').userData).toMatchObject({ topper: cat.toppers[2], size: 'Large' });
    before = now();
    show({ topperGlow: !b.design.topperGlow });
    expect(changed(before)).toEqual([]);
    // In a dark room with no bulbs, a topper with its glow on is still drawn bright, and one with it off is not.
    const level = (part: string): number => ((one(b, part).children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.r;
    const lampsBefore = { lamps: b.design.lamps, lights: b.design.lights, switches: b.design.switches };
    const baseBright = (show({ lamps: 100 }), level('base'));
    show({ lamps: 5, lights: 0, switches: [false, false], topperGlow: true });
    expect(level('topper')).toBeGreaterThanOrEqual(0.95);
    show({ topperGlow: false });
    expect(level('topper')).toBeLessThan(0.6);
    expect(level('topper')).toBeGreaterThan(0);
    expect(level('topper')).toBeCloseTo(level('ornaments'), 9);
    // What stands on the floor dims with the lamps.
    expect(level('base')).toBeLessThan(baseBright * 0.5);
    expect(level('gifts')).toBeCloseTo(level('base'), 9);
    show(lampsBefore);

    before = now();
    show({ paper: cat.papers[2]![0] });
    expect(changed(before)).toEqual(['gifts']);
    before = now();
    show({ gifts: cat.gifts.max });
    expect(changed(before)).toEqual(['gifts']);
    expect(b.counts.gifts).toBe(cat.gifts.max);
    before = now();
    show({ base: cat.bases[3] });
    expect(changed(before)).toEqual(['base', 'gifts']);
    expect(one(b, 'base').userData.base).toBe(cat.bases[3]);
    show({ gifts: 0 });
    expect(partsOf(b, 'gifts')).toHaveLength(0);
    expect(b.counts.gifts).toBe(0);

    before = now();
    show({ lamps: 5, switches: [false, false], room: cat.rooms[1]!.id, lights: 150, motion: 'twinkle' });
    expect(changed(before)).toEqual([]);

    // A new tree takes everything that hangs on it or is fitted to it with it.
    show({ garland: cat.garlands[0], gifts: 3 });
    before = now();
    show({ heightFt: 6 });
    expect(changed(before)).toEqual(['tree', 'ornaments', 'garland', 'topper', 'base', 'gifts']);
    expect(b.counts.ornaments).toBe(4);

    // Every mesh is still a flagged stand-in, and the counts are those of what is drawn.
    let meshes = 0;
    b.scene.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return;
      meshes += 1;
      let flagged = false;
      for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData.standIn === true) flagged = true;
      expect(flagged, o.name).toBe(true);
    });
    expect(meshes).toBe(b.counts.meshes);
    b.dispose();
  });
});

