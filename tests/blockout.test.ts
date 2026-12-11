import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { firstDesign, repairDesign } from '../src/app/design';
import { growTree } from '../src/world/tree/grow';
import { BLOCKOUT_STANDINS, bulbsDrawn, createBlockout, FIRST_VIEW_ASPECT, firstViewCamera, inFrame, roomLevel } from '../src/scenes/blockout';

const config = raw as unknown as Config;
const cat = config.catalogue;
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
    const treeBefore = b.scene.children.find((o) => o.userData.part === 'tree');
    for (const room of cat.rooms) {
      b.setDesign(repairDesign({ ...first, room: room.id }, cat, config.defaults));
      expect(b.counts.room).toBe(room.id);
      expect(b.scene.children.filter((o) => o.userData.part === 'room')).toHaveLength(1);
      expect(b.scene.children.find((o) => o.userData.part === 'room')!.userData.room).toBe(room.id);
      expect(b.scene.children.find((o) => o.userData.part === 'tree')).toBe(treeBefore);
    }
    for (const s of cat.species) {
      for (const h of cat.heightsFt) {
        const d = repairDesign({ ...first, species: s.id, heightFt: h, lights: 250 }, cat, config.defaults);
        b.setDesign(d);
        const tree = growTree(s.id, h, config.seed);
        expect(b.counts.twigs).toBe(tree.twigCount);
        expect(b.counts.bulbs).toBe(s.id === 'aluminum' ? 0 : 250);
        expect(b.scene.children.filter((o) => o.userData.part === 'tree')).toHaveLength(1);
        const drawnTree = b.scene.children.find((o) => o.userData.part === 'tree')!;
        expect([drawnTree.userData.species, drawnTree.userData.heightFt]).toEqual([s.id, h]);
        const drawnBulbs = b.scene.children.filter((o) => o.userData.part === 'bulbs') as THREE.InstancedMesh[];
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
    expect(bulbsDrawn(d)).toBe(0);
    expect(bulbsDrawn(first)).toBe(first.lights);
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
    expect(b.lens()).toEqual({ aperture: 0.01, focus: 2 });
    b.fixedCamera = null;
    b.setTime(0);
    expect(b.camera.position.toArray()).toEqual(home);
    expect(b.lens().aperture).toBe(0);
    b.dispose();
  });
});
